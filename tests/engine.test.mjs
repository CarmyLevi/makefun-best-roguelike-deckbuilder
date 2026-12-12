// Engine tests for GLOOMCARDS: a greedy bot plays whole runs headlessly.
// Run twice with the same seed and the outcomes must be identical; across
// seeds the bot must sometimes win and sometimes die, which is the balance
// smoke test. Run: node tests/engine.test.mjs

import assert from 'node:assert/strict';
import {
  createRun, enterNode, playCard, endTurn, resolvePending, canPlay, usePotion,
  combatRewards, claimRewardCard, shopBuy, leaveShop, restAction,
  eventChoice, leaveTreasure,
} from '../game/src/engine.js';
import { effectiveCard, CARDS } from '../game/src/cards.js';
import { availableNodes, reachableToBoss, mapStats } from '../game/src/mapgen.js';

function incomingDamage(combat) {
  let total = 0;
  for (const e of combat.enemies) {
    if (e.alive && e.intent?.kind === 'attack') total += e.intent.dmg * (e.intent.hits ?? 1);
    if (e.alive && e.intent?.kind === 'charge') total += e.intent.then?.dmg ?? 0;
  }
  return total;
}

function botCombat(run) {
  const combat = run.combat;
  let guard = 0;
  let actionsThisTurn = 0;
  let lastTurn = combat.turn;
  while (!combat.over && guard++ < 6000) {
    if (combat.turn !== lastTurn) { lastTurn = combat.turn; actionsThisTurn = 0; }
    actionsThisTurn++;
    // A greedy bot can loop 0-cost draw/discard cards forever; a human would
    // stop and end the turn, so the bot does too after 60 actions.
    if (actionsThisTurn > 60 && !combat.pending) { endTurn(run); continue; }
    // Reasonable potion use: heal when hurt, block when a big hit is coming.
    const healSlot = run.potions.indexOf('healing_draught');
    if (healSlot !== -1 && run.hp / run.maxHp < 0.35) { usePotion(run, healSlot); continue; }
    const blockSlot = run.potions.indexOf('block_brew');
    if (blockSlot !== -1 && incomingDamage(combat) > run.hp * 0.6) { usePotion(run, blockSlot); continue; }
    const fireSlot = run.potions.indexOf('fire_flask');
    if (fireSlot !== -1) {
      const target = combat.enemies.findIndex((e) => e.alive && e.hp <= 15);
      if (target !== -1) { usePotion(run, fireSlot, target); continue; }
    }
    if (combat.pending) {
      // Discard like a human: curses first, then the least useful card —
      // never throw away attacks while skills sit in hand.
      const value = (card) => {
        const def = effectiveCard(card);
        if (def.type === 'curse') return -99;
        let v = def.type === 'attack' ? 10 : def.type === 'power' ? 8 : 4;
        for (const fx of def.fx) {
          if (fx[0] === 'dmg') v += fx[1] * (fx[2] ?? 1);
          if (fx[0] === 'draw') v += fx[1] * 2;
          if (fx[0] === 'block') v += fx[1] * 0.4;
        }
        return v;
      };
      const sorted = combat.hand.slice().sort((a, b) => value(a) - value(b));
      resolvePending(run, sorted.slice(0, combat.pending.count).map((c) => c.uid));
      continue;
    }
    const playable = combat.hand
      .map((card, index) => ({ card, index, def: effectiveCard(card) }))
      .filter(({ card }) => canPlay(run, combat, card));
    if (!playable.length) {
      endTurn(run);
      continue;
    }
    const alive = combat.enemies.map((e, i) => ({ e, i })).filter(({ e }) => e.alive);
    const weakest = alive.slice().sort((a, b) => a.e.hp - b.e.hp)[0];
    const incoming = incomingDamage(combat);
    const pick = (pred) => playable.find(pred);
    const attackDamage = (def) => def.fx.reduce((sum, fx) => sum + (fx[0] === 'dmg' ? fx[1] * (fx[2] ?? 1) : fx[0] === 'dmgAll' ? fx[1] : 0), 0);
    let choice =
      // take lethal when it is there
      pick(({ def }) => def.type === 'attack' && attackDamage(def) >= weakest.e.hp) ??
      pick(({ def }) => def.type === 'power') ??
      (incoming > combat.playerBlock + 3 ? pick(({ def }) => def.fx.some((fx) => fx[0] === 'block' || fx[0] === 'doubleBlock')) : null) ??
      pick(({ def }) => def.type === 'attack') ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'energy' || fx[0] === 'draw')) ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'block')) ??
      playable[0];
    const target = choice.def.target === 'enemy' ? weakest.i : null;
    playCard(run, choice.index, target);
  }
  if (!combat.over) {
    console.log('STUCK combat', JSON.stringify({
      floor: run.floor, turn: combat.turn, hp: run.hp, block: combat.playerBlock,
      enemies: combat.enemies.map((e) => ({ name: e.name, hp: e.hp, block: e.block, alive: e.alive, intent: e.intent?.label, toxin: e.statuses.toxin, spines: e.statuses.spines })),
      hand: combat.hand.map((c) => c.id), draw: combat.drawPile.length, discard: combat.discardPile.length,
      deck: run.deck.map((c) => c.id), statuses: combat.statuses,
    }, null, 1));
  }
  assert.ok(combat.over, 'combat terminates');
}

function botRun(seed, heroId) {
  const run = createRun(seed, heroId);
  assert.ok(reachableToBoss(run.map), 'map reaches the boss');
  const stats = mapStats(run.map);
  assert.equal(stats.floors, 15, 'map has fifteen floors');
  assert.equal(stats.counts.boss, 1, 'map ends in exactly one boss');
  assert.ok(stats.paths >= 40, 'map branches richly');
  let steps = 0;
  while (!run.over && steps++ < 300) {
    if (run.screen === 'map') {
      const options = availableNodes(run.map);
      assert.ok(options.length > 0, 'map always offers a next room');
      const hpPct = run.hp / run.maxHp;
      const sorted = options.slice().sort((a, b) => {
        const score = (n) => {
          if (n.type === 'boss') return 50;
          if (n.type === 'rest') return hpPct < 0.45 ? 90 : 30;
          if (n.type === 'treasure') return 70;
          if (n.type === 'elite') return hpPct > 0.6 ? 60 : 10;
          if (n.type === 'shop') return run.gold > 120 ? 55 : 25;
          if (n.type === 'event') return 45;
          return 40;
        };
        return score(b) - score(a);
      });
      enterNode(run, sorted[0].id);
    } else if (run.screen === 'combat') {
      botCombat(run);
      if (run.combat.won) combatRewards(run);
    } else if (run.screen === 'reward') {
      const cards = run.rewards.cards;
      const best = cards.slice().sort((a, b) => {
        const rank = { rare: 3, uncommon: 2, common: 1 };
        return rank[CARDS[b].rarity] - rank[CARDS[a].rarity];
      })[0];
      claimRewardCard(run, best ?? null);
    } else if (run.screen === 'shop') {
      const affordable = run.shop.items
        .map((item, i) => ({ item, i }))
        .filter(({ item }) => !item.sold && run.gold >= item.price)
        .sort((a, b) => a.item.price - b.item.price);
      if (affordable.length && run.gold > 130) shopBuy(run, affordable[0].i);
      leaveShop(run);
    } else if (run.screen === 'rest') {
      if (run.hp / run.maxHp < 0.6) restAction(run, 'heal');
      else {
        const target = run.deck.find((c) => !c.upgraded);
        if (target) restAction(run, 'smith', target.uid);
        else restAction(run, 'meditate');
      }
    } else if (run.screen === 'event') {
      const idx = run.event.choices.findIndex((c) => !c.needsCard && (!c.needs || c.needs(run)));
      eventChoice(run, idx === -1 ? run.event.choices.length - 1 : idx);
    } else if (run.screen === 'treasure') {
      leaveTreasure(run);
    } else if (run.screen === 'victory') {
      break;
    } else {
      throw new Error(`unknown screen ${run.screen}`);
    }
  }
  assert.ok(run.over, 'run terminates');
  return {
    victory: run.victory, floor: run.floor, hp: run.hp,
    combatsWon: run.stats.combatsWon, cardsPlayed: run.stats.cardsPlayed,
    deckSize: run.deck.length, relics: run.relics.length,
  };
}

// Determinism: same seed, same hero, identical outcome.
for (const heroId of ['diver', 'ink']) {
  const a = botRun('determinism-42', heroId);
  const b = botRun('determinism-42', heroId);
  assert.deepEqual(a, b, `${heroId} run is deterministic`);
  console.log(`${heroId} determinism ok:`, JSON.stringify(a));
}

// Balance smoke test across seeds.
let wins = 0;
let deepest = 0;
const runs = 16;
for (let i = 0; i < runs; i++) {
  const heroId = i % 2 === 0 ? 'diver' : 'ink';
  const result = botRun(`balance-${i}`, heroId);
  if (result.victory) wins++;
  deepest = Math.max(deepest, result.floor);
  console.log(`seed balance-${i} ${heroId}: floor ${result.floor}, victory=${result.victory}, combats=${result.combatsWon}, deck=${result.deckSize}`);
}
console.log(`bot wins ${wins}/${runs}, deepest floor ${deepest}`);
assert.ok(deepest >= 10, 'bot regularly reaches the late game');
assert.ok(wins >= 1, 'the game is winnable by a greedy bot');
assert.ok(wins <= runs - 2, 'the game is not trivially easy');

console.log('ALL ENGINE TESTS PASSED');
