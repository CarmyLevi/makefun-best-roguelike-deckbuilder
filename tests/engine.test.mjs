// Engine tests for GLOOMCARDS: a greedy bot plays whole runs headlessly.
// Run twice with the same seed and the outcomes must be identical; across
// seeds the bot must sometimes win and sometimes die, which is the balance
// smoke test. Run: node tests/engine.test.mjs

import assert from 'node:assert/strict';
import {
  createRun, enterNode, playCard, endTurn, resolvePending, canPlay, usePotion,
  combatRewards, claimRewardCard, shopBuy, leaveShop, restAction,
  eventChoice, leaveTreasure, gainRelic, gainPotion, startCombat, makeEnemy,
  effectiveCost, deckGrouped, RELICS, POTIONS, SKIP_REWARD_GOLD, runSummary, replayCode,
} from '../game/src/engine.js';
import { ENEMIES } from '../game/src/enemies.js';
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
    const cinderSlot = run.potions.indexOf('cinder_flask');
    if (cinderSlot !== -1 && combat.enemies.some((e) => e.alive && (e.block >= 6 || e.hp > 25))) { usePotion(run, cinderSlot); continue; }
    const shatterSlot = run.potions.indexOf('shatter_tonic');
    if (shatterSlot !== -1 && combat.enemies.some((e) => e.alive && e.block >= 6)) { usePotion(run, shatterSlot); continue; }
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
    const attackDamage = (def) => def.fx.reduce((sum, fx) => sum + (fx[0] === 'dmg' ? fx[1] * (fx[2] ?? 1) : fx[0] === 'dmgAll' ? fx[1] : fx[0] === 'dmgBreak' ? fx[1] + weakest.e.block : fx[0] === 'detonateBurn' ? weakest.e.statuses.burn * (fx[1] ?? 2) : fx[0] === 'dmgBurn' ? fx[1] + fx[2] * weakest.e.statuses.burn : fx[0] === 'status' && fx[1] === 'burn' ? fx[2] * 2 : 0), 0);
    let choice =
      // take lethal when it is there
      pick(({ def }) => def.type === 'attack' && attackDamage(def) >= weakest.e.hp + weakest.e.block) ??
      // break a guarded enemy before wasting attacks into Block
      (weakest.e.block >= 6 ? pick(({ def }) => def.fx.some((fx) => fx[0] === 'dmgBreak' || (fx[0] === 'status' && (fx[1] === 'shatter' || fx[1] === 'burn')))) : null) ??
      pick(({ def }) => def.type === 'power') ??
      (incoming > combat.playerBlock + 3 ? pick(({ def }) => def.fx.some((fx) => fx[0] === 'block' || fx[0] === 'doubleBlock')) : null) ??
      pick(({ def }) => def.type === 'attack') ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'energy' || fx[0] === 'draw')) ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'block')) ??
      playable[0];
    let target = choice.def.target === 'enemy' ? weakest.i : null;
    if (choice.def.fx.some((fx) => fx[0] === 'dmgBreak')) target = alive.slice().sort((a, b) => b.e.block - a.e.block)[0].i;
    if (choice.def.fx.some((fx) => fx[0] === 'detonateBurn' || fx[0] === 'dmgBurn')) target = alive.slice().sort((a, b) => b.e.statuses.burn - a.e.statuses.burn)[0].i;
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
// Ascension runs terminate too, and hardier enemies show up in the numbers.
{
  const run = createRun('ascension-check', 'diver', 2);
  enterNode(run, availableNodes(run.map)[0].id);
  assert.equal(run.screen, 'combat');
  const enemy = run.combat.enemies[0];
  assert.ok(enemy.maxHp >= 26, 'ascension scales enemy HP up');
  botCombat(run);
  console.log('ascension run ok:', enemy.name, 'maxHp', enemy.maxHp);
}

console.log(`bot wins ${wins}/${runs}, deepest floor ${deepest}`);
assert.ok(deepest >= 10, 'bot regularly reaches the late game');
assert.ok(wins >= 1, 'the game is winnable by a greedy bot');
assert.ok(wins <= runs - 2, 'the game is not trivially easy');

// ---- resubmit-push systems: potions, new enemies, boss phase 2, relics ----

function freshCombat(seed = 'unit-1') {
  const run = createRun(seed, 'diver');
  run.floor = 6;
  const combat = startCombat(run, 'battle');
  return { run, combat };
}

// Content counts the README promises (v3).
assert.equal(Object.keys(CARDS).length, 62, '62 cards incl. curse');
assert.equal(Object.keys(RELICS).length, 23, '23 relics');
assert.equal(Object.keys(POTIONS).length, 12, '12 potions');
assert.equal(Object.keys(ENEMIES).length, 18, '18 enemy types incl. elites + boss');
for (const id of ['needle_ray', 'barnacle_brute', 'choir_medusa']) assert.ok(ENEMIES[id], `${id} exists`);
assert.ok(ENEMIES.needle_ray.moves.some((m) => m.kind === 'attack' && m.hits >= 3), 'ray is multi-hit');
assert.ok(ENEMIES.barnacle_brute.moves.some((m) => m.kind === 'buff' && !m.all), 'brute buffs itself');
assert.ok(ENEMIES.choir_medusa.moves.some((m) => m.kind === 'summon'), 'medusa summons');
assert.ok(ENEMIES.drowned_monarch.enrageMoves.some((m) => m.label === 'Decree of Ruin'), 'phase 2 has a new intent');

// Potions: heal / energy / block / new surge + hex, all through usePotion.
{
  const { run, combat } = freshCombat();
  run.hp = 40;
  gainPotion(run, 'healing_draught');
  gainPotion(run, 'energy_tonic');
  gainPotion(run, 'block_brew');
  const e0 = combat.energy;
  usePotion(run, run.potions.indexOf('healing_draught'));
  assert.equal(run.hp, 52, 'healing draught heals 12');
  usePotion(run, run.potions.indexOf('energy_tonic'));
  assert.equal(combat.energy, e0 + 2, 'energy tonic grants 2 energy');
  usePotion(run, run.potions.indexOf('block_brew'));
  assert.ok(combat.playerBlock >= 12, 'block brew grants 12 block');
  gainPotion(run, 'surge_flask');
  const handBefore = combat.hand.length;
  usePotion(run, run.potions.indexOf('surge_flask'));
  assert.ok(combat.flow >= 2 && combat.hand.length === handBefore + 1, 'surge flask: +2 Flow, draw 1');
  gainPotion(run, 'hex_vial');
  usePotion(run, run.potions.indexOf('hex_vial'));
  assert.ok(combat.enemies.every((e) => !e.alive || e.statuses.vulnerable >= 2), 'hex vial applies vulnerable to all');
}

// Wide belt: 4th slot works.
{
  const run = createRun('unit-belt', 'diver');
  assert.equal(run.potions.length, 3, 'belt starts at 3 slots');
  gainRelic(run, 'wide_belt');
  assert.equal(run.potions.length, 4, 'wide belt adds a slot');
  for (const id of ['healing_draught', 'energy_tonic', 'block_brew', 'hex_vial']) assert.ok(gainPotion(run, id), 'four potions fit');
  assert.equal(gainPotion(run, 'fire_flask'), false, 'full belt rejects a 5th potion');
}

// Dawn Lantern: first card free, second card pays.
{
  const { run, combat } = freshCombat('unit-dawn');
  gainRelic(run, 'dawn_lantern');
  combat.hand = [{ uid: 1, id: 'tide_slam', upgraded: false }, { uid: 2, id: 'tide_slam', upgraded: false }];
  combat.energy = 3;
  assert.equal(effectiveCost(run, combat, combat.hand[0]), 0, 'first card costs 0 with dawn lantern');
  playCard(run, 0, 0);
  assert.equal(combat.energy, 3, 'free first card spent no energy');
  assert.equal(effectiveCost(run, combat, combat.hand[0]), 2, 'second card pays full cost');
  playCard(run, 0, 0);
  assert.equal(combat.energy, 1, 'second card paid 2 energy');
}

// Scavenger's Hook: kill draws a card.
{
  const { run, combat } = freshCombat('unit-scav');
  gainRelic(run, 'scavengers_hook');
  const dummy = makeEnemy('glass_jelly', run.rng, 6);
  dummy.hp = 3;
  const survivor = makeEnemy('reefback_crab', run.rng, 6);
  combat.enemies = [dummy, survivor];
  combat.hand = [{ uid: 3, id: 'tide_slam', upgraded: false }];
  const handBefore = combat.hand.length;
  playCard(run, 0, 0);
  assert.ok(!dummy.alive, 'dummy died');
  assert.equal(combat.hand.length, handBefore, 'kill drew 1 card (played 1, drew 1)');
}

// Tidewall Charm: half block carries once, then fades normally.
{
  const { run, combat } = freshCombat('unit-tidewall');
  gainRelic(run, 'tidewall_charm');
  // A harmless enemy (defending) so the Block survives to the turn boundary.
  const jelly = makeEnemy('glass_jelly', run.rng, 6);
  jelly.intent = { kind: 'defend', block: 6, label: 'Pulse Away' };
  combat.enemies = [jelly];
  combat.playerBlock = 11;
  endTurn(run);
  assert.equal(combat.playerBlock, 5, 'tidewall carried floor(11/2)=5 block');
  combat.playerBlock = 9;
  endTurn(run);
  assert.equal(combat.playerBlock, 0, 'tidewall only carries once per combat');
}

// Boss phase 2 at <=50% HP: phase flag, artifact, summon, enrage table.
{
  const run = createRun('unit-boss', 'diver');
  run.floor = 15;
  const combat = startCombat(run, 'boss');
  const boss = combat.enemies[0];
  boss.hp = Math.floor(boss.maxHp / 2) + 5;
  combat.hand = [{ uid: 4, id: 'leviathan_bite', upgraded: false }];
  combat.energy = 3;
  const enemiesBefore = combat.enemies.length;
  playCard(run, 0, 0);
  assert.equal(boss.phase, 2, 'boss entered phase 2 at half HP');
  assert.ok(boss.enraged && boss.statuses.artifact >= 2 && boss.statuses.might >= 2, 'phase 2 grants might + artifact');
  assert.equal(combat.enemies.length, enemiesBefore + 1, 'phase 2 summoned a courtier');
  assert.ok(ENEMIES.drowned_monarch.enrageMoves.some((m) => m.label === boss.intent.label), 'phase 2 intent comes from the enrage table');
}

// Skip-for-gold + deck grouping.
{
  const run = createRun('unit-skip', 'diver');
  run.rewards = { gold: 20, cards: ['brace'], relic: null, potion: null, boss: false };
  const goldBefore = run.gold;
  const deckBefore = run.deck.length;
  claimRewardCard(run, null);
  assert.equal(run.gold, goldBefore + SKIP_REWARD_GOLD, 'skipping pays 15 pearls');
  assert.equal(run.deck.length, deckBefore, 'skip adds no card');
  const groups = deckGrouped(run);
  assert.ok(groups.attack.length && groups.skill.length, 'deck groups attacks and skills');
  const total = Object.values(groups).flat().reduce((s, e) => s + e.count, 0);
  assert.equal(total, run.deck.length, 'grouped counts cover the whole deck');
}

// Map guarantees: shop, event, elite, rest appear on every seed.
for (let i = 0; i < 8; i++) {
  const run = createRun(`map-guarantee-${i}`, 'diver');
  const types = new Set(run.map.floors.flat().map((n) => n.type));
  for (const t of ['shop', 'event', 'elite', 'rest', 'boss']) assert.ok(types.has(t), `seed ${i} map has a ${t} node`);
}

// ---- v3: Burn/Shatter, Phase 3, elite enrage, relics, replay/summary ----

// Burn melts Block then ticks; Shatter breaks all Block before damage.
{
  const { run, combat } = freshCombat('v3-burn');
  const brute = makeEnemy('barnacle_brute', run.rng, 8);
  brute.block = 12; brute.statuses.burn = 5; brute.statuses.shatter = 1; brute.hp = 50;
  brute.intent = { kind: 'defend', block: 6, label: 'Root Down' };
  combat.enemies = [brute];
  combat.hand = [{ uid: 501, id: 'ember_lash', upgraded: false }];
  combat.energy = 3;
  const hpBefore = brute.hp;
  playCard(run, 0, 0); // shatter breaks 12 block, 5 dmg lands, +3 burn (5->8)
  assert.equal(brute.block, 0, 'shatter broke all block');
  assert.equal(brute.hp, hpBefore - 5, 'damage landed after shatter');
  assert.equal(brute.statuses.burn, 8, 'ember lash added burn');
  assert.equal(brute.statuses.shatter, 0, 'shatter consumed');
  endTurn(run); // burn ticks 8 (block 0 after melt), burn ->7, then defend
  assert.ok(brute.hp <= hpBefore - 5 - 8, 'burn ticked for its stacks');
  assert.equal(brute.statuses.burn, 7, 'burn faded by 1');
}

// Guardbreaker converts removed Block; Detonate consumes Burn.
{
  const { run, combat } = freshCombat('v3-break');
  const e = makeEnemy('reefback_crab', run.rng, 8);
  e.block = 10; e.hp = 40; e.statuses.burn = 6;
  combat.enemies = [e];
  combat.hand = [{ uid: 502, id: 'guardbreaker', upgraded: false }, { uid: 503, id: 'detonate', upgraded: false }];
  combat.energy = 5; combat.playerBlock = 0;
  playCard(run, 0, 0);
  assert.equal(e.block, 0, 'guardbreaker removed block');
  assert.equal(combat.playerBlock, 6, 'guardbreaker gained capped block');
  const hp = e.hp;
  playCard(run, 0, 0);
  assert.equal(e.hp, hp - 12, 'detonate dealt 2x burn');
  assert.equal(e.statuses.burn, 0, 'detonate consumed burn');
}

// Ember Crown + Shatter Lens + Abyssal Drum + new potions.
{
  const { run, combat } = freshCombat('v3-relics');
  // freshCombat already started; verify via a new combat with relics owned first
  const run2 = createRun('v3-relics2', 'diver');
  gainRelic(run2, 'ember_crown'); gainRelic(run2, 'shatter_lens'); gainRelic(run2, 'abyssal_drum');
  run2.floor = 6;
  const c2 = startCombat(run2, 'battle');
  assert.ok(c2.enemies.every((e) => e.statuses.burn >= 3), 'ember crown burns all at start');
  gainPotion(run2, 'cinder_flask'); gainPotion(run2, 'shatter_tonic');
  usePotion(run2, run2.potions.indexOf('cinder_flask'));
  assert.ok(c2.enemies.every((e) => !e.alive || e.statuses.burn >= 9), 'cinder flask adds 6 burn');
  usePotion(run2, run2.potions.indexOf('shatter_tonic'));
  assert.ok(c2.enemies.every((e) => !e.alive || (e.statuses.shatter >= 2 && e.statuses.vulnerable >= 1)), 'shatter tonic + lens adds vulnerable');
  c2.hand = [{ uid: 601, id: 'brace', upgraded: false }, { uid: 602, id: 'brace', upgraded: false }, { uid: 603, id: 'brace', upgraded: false }];
  c2.energy = 3; c2.combo = 0;
  playCard(run2, 0, null); playCard(run2, 0, null);
  const eBefore = c2.energy;
  playCard(run2, 0, null);
  assert.equal(c2.energy, eBefore, 'drum: 3rd card cost 1 but refunded 1 energy');
  assert.ok(run2.stats.maxCombo >= 3, 'combo tracked');
}

// Boss Phase 3 at <=25% and elite enrage at <=50%.
{
  const run = createRun('v3-boss3', 'diver');
  run.floor = 15;
  const combat = startCombat(run, 'boss');
  const boss = combat.enemies[0];
  boss.enraged = true; boss.phase = 2; boss.hp = Math.floor(boss.maxHp / 4) + 10;
  combat.hand = [{ uid: 701, id: 'leviathan_bite', upgraded: false }];
  combat.energy = 3;
  playCard(run, 0, 0);
  assert.equal(boss.phase, 3, 'boss entered phase 3 at quarter HP');
  assert.ok(ENEMIES.drowned_monarch.phase3Moves.some((m) => m.label === boss.intent.label), 'phase 3 intent from phase3 table');
  const runE = createRun('v3-elite', 'diver');
  runE.floor = 10;
  const cE = startCombat(runE, 'elite');
  const elite = cE.enemies[0];
  elite.hp = Math.floor(elite.maxHp / 2) + 5;
  cE.hand = [{ uid: 702, id: 'tide_slam', upgraded: false }];
  cE.energy = 3;
  playCard(runE, 0, 0);
  assert.ok(elite.enraged, 'elite enraged below half HP');
}

// Replay log + summary are deterministic for the same seed/actions.
{
  const a = botRun('v3-replay', 'diver');
  const runA = createRun('v3-replay-det', 'diver');
  enterNode(runA, availableNodes(runA.map)[0].id);
  const codeA = replayCode(runA);
  const runB = createRun('v3-replay-det', 'diver');
  enterNode(runB, availableNodes(runB.map)[0].id);
  assert.equal(replayCode(runB), codeA, 'replay code deterministic');
  const sum = runSummary(runA);
  assert.ok(sum.score > 0 && ['S', 'A', 'B', 'C', 'D'].includes(sum.grade), 'summary has score+grade');
  assert.ok(runA.replay.length >= 2, 'replay recorded actions');
  console.log('v3 replay/summary ok:', codeA, JSON.stringify(sum));
}

// Balance sim: v3 bot win-rate band across 24 fresh seeds (reported, loose assert).
{
  let w = 0; const N = 24;
  for (let i = 0; i < N; i++) { const r = botRun(`v3-bal-${i}`, i % 2 ? 'ink' : 'diver'); if (r.victory) w++; }
  console.log(`v3 balance sim: bot wins ${w}/${N}`);
  assert.ok(w >= 1 && w <= N - 2, 'v3 balance: winnable but not trivial');
}

console.log('ALL ENGINE TESTS PASSED');
