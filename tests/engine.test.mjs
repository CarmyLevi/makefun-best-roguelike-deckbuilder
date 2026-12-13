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
  forecastDamage, eclipsePhase, ECLIPSE_PHASES, continueEndless,
} from '../game/src/engine.js';
import { ENEMIES } from '../game/src/enemies.js';
import { effectiveCard, CARDS } from '../game/src/cards.js';
import { availableNodes, reachableToBoss, mapStats, actForFloor, ACTS } from '../game/src/mapgen.js';

function incomingDamage(run, combat) {
  // The bot reads the same forecast the player sees (v4).
  return forecastDamage(run, combat).total;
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
    if (blockSlot !== -1 && incomingDamage(run, combat) > run.hp * 0.6) { usePotion(run, blockSlot); continue; }
    const fcTonicSlot = run.potions.indexOf('forecast_tonic');
    if (fcTonicSlot !== -1 && incomingDamage(run, combat) >= 14) { usePotion(run, fcTonicSlot); continue; }
    const coronaSlot = run.potions.indexOf('corona_flask');
    if (coronaSlot !== -1 && combat.enemies.some((e) => e.alive && e.hp > 25)) { usePotion(run, coronaSlot); continue; }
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
    const incoming = incomingDamage(run, combat);
    const pick = (pred) => playable.find(pred);
    const phaseIdx = eclipsePhase(combat).index;
    const attackDamage = (def) => def.fx.reduce((sum, fx) => sum + (fx[0] === 'dmg' ? fx[1] * (fx[2] ?? 1) : fx[0] === 'dmgAll' ? fx[1] : fx[0] === 'dmgBreak' ? fx[1] + weakest.e.block : fx[0] === 'detonateBurn' ? weakest.e.statuses.burn * (fx[1] ?? 2) : fx[0] === 'dmgBurn' ? fx[1] + fx[2] * weakest.e.statuses.burn : fx[0] === 'dmgEclipse' ? fx[1] + (phaseIdx === fx[3] ? fx[2] : 0) : fx[0] === 'dmgAllEclipse' ? fx[1] + (phaseIdx === fx[3] ? fx[2] : 0) : fx[0] === 'dmgBurnShatter' ? fx[1] + fx[2] * weakest.e.statuses.burn + (weakest.e.statuses.shatter > 0 ? fx[3] : 0) : fx[0] === 'status' && fx[1] === 'burn' ? fx[2] * 2 : fx[0] === 'burnEclipse' ? (fx[1] + (phaseIdx === 2 ? fx[2] : 0)) * 2 : 0), 0);
    let choice =
      // take lethal when it is there
      pick(({ def }) => def.type === 'attack' && attackDamage(def) >= weakest.e.hp + weakest.e.block) ??
      // break a guarded enemy before wasting attacks into Block
      (weakest.e.block >= 6 ? pick(({ def }) => def.fx.some((fx) => fx[0] === 'dmgBreak' || (fx[0] === 'status' && (fx[1] === 'shatter' || fx[1] === 'burn')))) : null) ??
      pick(({ def }) => def.type === 'power') ??
      (incoming > combat.playerBlock + 3 ? pick(({ def }) => def.fx.some((fx) => fx[0] === 'block' || fx[0] === 'doubleBlock' || fx[0] === 'blockForecast' || fx[0] === 'blockEclipse')) : null) ??
      pick(({ def }) => def.type === 'attack') ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'energy' || fx[0] === 'draw')) ??
      pick(({ def }) => def.fx.some((fx) => fx[0] === 'block' || fx[0] === 'blockForecast' || fx[0] === 'blockEclipse')) ??
      playable[0];
    let target = choice.def.target === 'enemy' ? weakest.i : null;
    if (choice.def.fx.some((fx) => fx[0] === 'dmgBreak' || fx[0] === 'drawIfBlock')) target = alive.slice().sort((a, b) => b.e.block - a.e.block)[0].i;
    if (choice.def.fx.some((fx) => fx[0] === 'detonateBurn' || fx[0] === 'dmgBurn' || fx[0] === 'dmgBurnShatter')) target = alive.slice().sort((a, b) => b.e.statuses.burn - a.e.statuses.burn)[0].i;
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
  assert.equal(stats.counts.boss, 1, 'map ends in exactly one final boss');
  assert.equal(stats.counts.actboss, 2, 'map has two act-boss gates');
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

// Content counts the README promises (v4).
assert.equal(Object.keys(CARDS).length, 79, '79 cards incl. curse (78 playable)');
assert.equal(Object.values(CARDS).filter((c) => c.rarity !== 'curse').length, 78, '78 playable cards');
assert.equal(Object.keys(RELICS).length, 31, '31 relics');
assert.equal(Object.keys(POTIONS).length, 15, '15 potions');
assert.equal(Object.keys(ENEMIES).length, 29, '29 foes incl. 5 elites, 2 act bosses + final boss');
assert.equal(Object.values(ENEMIES).filter((e) => e.elite).length, 5, '5 elites');
assert.equal(Object.values(ENEMIES).filter((e) => e.actBoss).length, 2, '2 act bosses');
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
  playCard(run, 0, 0); // shatter breaks 12 block, 5+2 Gloam dmg lands, +3 burn (5->8)
  assert.equal(brute.block, 0, 'shatter broke all block');
  assert.equal(brute.hp, hpBefore - 7, 'damage landed after shatter (Gloam +2)');
  assert.equal(brute.statuses.burn, 8, 'ember lash added burn');
  assert.equal(brute.statuses.shatter, 0, 'shatter consumed');
  endTurn(run); // burn ticks 8 (block 0 after melt), burn ->7, then defend
  assert.ok(brute.hp <= hpBefore - 7 - 8, 'burn ticked for its stacks');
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

// ---- v4: Eclipse tides, forecast, 3 acts + endless -------------------------

// Eclipse rotates every 3 turns; Gloam +2 attacks, Umbra +3 skill Block
// and 3/stack Burn melt, Corona +2 ticks. Shifts pay relic/power rewards.
{
  const { run, combat } = freshCombat('v4-eclipse');
  assert.equal(eclipsePhase(combat).index, 0, 'turn 1 is Gloam Tide');
  assert.equal(eclipsePhase(combat).turnsLeft, 3, 'Gloam lasts 3 turns');
  const e = makeEnemy('reefback_crab', run.rng, 8);
  e.hp = 60; e.intent = { kind: 'defend', block: 6, label: 'Shell Up' };
  combat.enemies = [e];
  combat.hand = [{ uid: 801, id: 'gloam_strike', upgraded: false }, { uid: 802, id: 'tide_turn', upgraded: false }, { uid: 803, id: 'umbral_guard', upgraded: false }];
  combat.energy = 5;
  playCard(run, 0, 0); // Gloam Strike in Gloam: 6+4=10
  assert.equal(e.hp, 50, 'gloam strike surges in Gloam (6+4)');
  playCard(run, 0, null); // Turn the Tide -> Umbra, draw 1
  assert.equal(eclipsePhase(combat).index, 1, 'tide_turn shifted to Umbra');
  assert.ok(run.stats.eclipseShifts >= 1, 'shift counted');
  combat.playerBlock = 0;
  playCard(run, 0, null); // Umbral Guard in Umbra: 6+3 surge +3 Umbra skill bonus
  assert.equal(combat.playerBlock, 12, 'umbral guard: 6+3+3 in Umbra');
  // Umbra Burn melt: 5 Burn melts 15 Block (3/stack), tick 5 (no Corona yet)
  const brute = makeEnemy('barnacle_brute', run.rng, 8);
  brute.hp = 60; brute.block = 20; brute.statuses.burn = 5;
  brute.intent = { kind: 'defend', block: 6, label: 'Root Down' };
  combat.enemies = [brute];
  const meltEvents = endTurn(run);
  assert.equal(brute.hp, 55, 'burn ticked 5 in Umbra');
  assert.ok(meltEvents.some((e) => e.t === 'burnMelt' && e.amount === 15), 'umbra melts 3/stack (5 burn = 15)');
  assert.equal(brute.block, 6, 'block fades at enemy turn, then defend +6');
  // Corona tick +2 (turn 7+): set turn 7 with a fresh burn
  const run2 = createRun('v4-corona', 'diver');
  run2.floor = 8;
  const c2 = startCombat(run2, 'battle');
  c2.turn = 7; c2.lastEclipseIndex = 2;
  const victim = makeEnemy('reefback_crab', run2.rng, 8);
  victim.hp = 40; victim.statuses.burn = 4; victim.statuses.toxin = 3;
  victim.intent = { kind: 'defend', block: 6, label: 'Shell Up' };
  c2.enemies = [victim];
  endTurn(run2); // burn 4+2=6, toxin 3+2=5
  assert.equal(victim.hp, 29, 'corona ticks: burn 6 + toxin 5');
  assert.equal(eclipsePhase(c2).index, 2, 'turn 8 still Corona');
  console.log('v4 eclipse ok:', ECLIPSE_PHASES.map((p) => p.name).join(' -> '));
}

// Forecast: Block, Shatter break, Might/Weak/Vulnerable, tick deaths, charge.
{
  const { run, combat } = freshCombat('v4-forecast');
  combat.turn = 8; combat.lastEclipseIndex = 2; // Corona
  const ray = makeEnemy('gloam_ray', run.rng, 9);
  ray.hp = 6; ray.statuses.burn = 5; // tick 7 in Corona -> dies before acting
  ray.intent = { kind: 'attack', dmg: 4, hits: 3, label: 'Gloam Barbs' };
  const golem = makeEnemy('forge_golem', run.rng, 9);
  golem.hp = 50; golem.statuses.might = 2;
  golem.intent = { kind: 'attack', dmg: 13, hits: 1, label: 'Forge Hammer' };
  const warden = makeEnemy('eclipse_warden', run.rng, 9);
  warden.hp = 80;
  warden.intent = { kind: 'charge', label: 'Raising the Eclipse...', then: { kind: 'attack', dmg: 28, hits: 1, label: 'Eclipse Slam' } };
  combat.enemies = [ray, golem, warden];
  combat.playerBlock = 9;
  combat.statuses.shatter = 1;
  combat.statuses.burn = 2;
  run.hp = 60;
  const fc = forecastDamage(run, combat);
  assert.equal(fc.perEnemy[0].diesToTick, true, 'ray dies to corona burn tick');
  assert.equal(fc.perEnemy[0].damage, 0, 'dead-to-tick enemy deals 0');
  assert.equal(fc.perEnemy[1].damage, 15, 'golem 13+2 might through shattered block');
  assert.equal(fc.perEnemy[1].blocked, 9, 'shatter break counts block as blocked');
  assert.equal(fc.shatterBreaks, 1, 'one shatter break forecast');
  assert.equal(fc.perEnemy[2].damage, 0, 'charge deals 0 this phase');
  assert.equal(fc.perEnemy[2].chargeNext, 28, 'charge forecasts next-turn hit');
  assert.equal(fc.playerTick, 4, 'player burn 2 ticks 4 in next-turn Corona');
  assert.equal(fc.total, 19, 'forecast total = 15 + 4');
  assert.equal(fc.lethal, false, 'not lethal at 60 HP');
  // The forecast must match reality: play the enemy phase and compare HP.
  combat.hand = [];
  const hpBefore = run.hp;
  endTurn(run);
  assert.equal(hpBefore - run.hp, fc.total, 'actual HP loss equals forecast total');
  assert.ok(!ray.alive, 'ray really died to its tick');
  console.log('v4 forecast ok:', JSON.stringify({ total: fc.total, perEnemy: fc.perEnemy.map((p) => p.damage) }));
}

// Forecast cards + new potions/relics.
{
  const { run, combat } = freshCombat('v4-fc-cards');
  const golem = makeEnemy('forge_golem', run.rng, 9);
  golem.hp = 60; golem.intent = { kind: 'attack', dmg: 16, hits: 1, label: 'Forge Hammer' };
  combat.enemies = [golem];
  combat.playerBlock = 0;
  combat.hand = [{ uid: 901, id: 'forecast_wall', upgraded: false }, { uid: 902, id: 'cinder_break', upgraded: false }];
  combat.energy = 5;
  playCard(run, 0, null); // forecast 16 -> block min(12,16)+3 = 15 (Gloam: no skill bonus)
  assert.equal(combat.playerBlock, 15, 'forecast wall: capped forecast + 3');
  golem.statuses.burn = 4; golem.statuses.shatter = 1; golem.block = 10;
  const hp = golem.hp;
  playCard(run, 0, 0); // cinder break: 7+2 gloam +3*4 burn +5 shattered = 26, shatter breaks block
  assert.equal(golem.hp, hp - 26, 'cinder break scales with burn + shatter');
  assert.equal(golem.block, 0, 'shatter broke golem block');
  gainPotion(run, 'forecast_tonic'); gainPotion(run, 'eclipse_draught'); gainPotion(run, 'corona_flask');
  combat.playerBlock = 0;
  usePotion(run, run.potions.indexOf('forecast_tonic'));
  assert.equal(combat.playerBlock, 16, 'forecast tonic blocks the full forecast');
  const shiftsBefore = run.stats.eclipseShifts;
  usePotion(run, run.potions.indexOf('eclipse_draught'));
  assert.equal(run.stats.eclipseShifts, shiftsBefore + 1, 'eclipse draught shifts');
  usePotion(run, run.potions.indexOf('corona_flask'));
  assert.ok(golem.statuses.burn >= 4 && golem.statuses.toxin >= 2, 'corona flask applies burn+toxin');
  // Shatter Prism + Corona Crown + Forecast Compass
  const run3 = createRun('v4-relics', 'diver');
  gainRelic(run3, 'shatter_prism'); gainRelic(run3, 'corona_crown'); gainRelic(run3, 'forecast_compass'); gainRelic(run3, 'eclipse_prism');
  run3.floor = 9;
  const c3 = startCombat(run3, 'battle');
  const target = makeEnemy('prism_crab', run3.rng, 9);
  target.hp = 50; target.block = 10; target.statuses.shatter = 1; target.statuses.burn = 3;
  target.intent = { kind: 'attack', dmg: 20, hits: 1, label: 'Refracted Claw' };
  target.pendingMove = { kind: 'attack', dmg: 20, hits: 1, label: 'Refracted Claw' };
  c3.enemies = [target];
  c3.hand = [{ uid: 903, id: 'ember_lash', upgraded: false }];
  c3.energy = 3; c3.turn = 1; c3.lastEclipseIndex = 0;
  playCard(run3, 0, 0); // 5+2 gloam +3 prism = 10 after shatter break
  assert.equal(target.hp, 40, 'shatter prism adds 3 on break');
  endTurn(run3); // burn tick 6+2 crown = 8 (turn 1, no corona); compass blocks next turn
  assert.equal(target.hp, 32, 'corona crown: burn tick +2');
  assert.equal(c3.playerBlock, 6, 'forecast compass: half of forecast 20, capped 6');
  console.log('v4 forecast cards/relics ok');
}

// 3 acts: act-boss gates, phase 2, rewards continue the run; endless loops.
{
  assert.equal(ACTS.length, 3, 'three acts');
  assert.equal(actForFloor(5).act, 1, 'floor 5 is Act I');
  assert.equal(actForFloor(6).act, 2, 'floor 6 is Act II');
  assert.equal(actForFloor(15).act, 3, 'floor 15 is Act III');
  const run = createRun('v4-acts', 'diver');
  const actBossFloors = run.map.floors.filter((row) => row.some((n) => n.type === 'actboss')).map((row) => row[0].floor);
  assert.deepEqual(actBossFloors, [5, 10], 'act bosses gate floors 5 and 10');
  assert.ok(run.map.floors[4].length === 1 && run.map.floors[9].length === 1, 'act-boss floors are single gates');
  // Act I boss fight: phase 2 at half HP, rewards pay relic+draft+heal, run continues.
  run.floor = 5;
  const combat = startCombat(run, 'actboss');
  assert.equal(combat.enemies[0].id, 'reef_leviathan', 'act I boss is the Reef Leviathan');
  const boss = combat.enemies[0];
  boss.hp = Math.floor(boss.maxHp / 2) + 4;
  combat.hand = [{ uid: 1001, id: 'tide_slam', upgraded: false }];
  combat.energy = 3;
  playCard(run, 0, 0);
  assert.equal(boss.phase, 2, 'act boss enters phase 2 at half HP');
  assert.ok(ENEMIES.reef_leviathan.enrageMoves.some((m) => m.label === boss.intent.label), 'act boss phase-2 intent from enrage table');
  boss.hp = 2;
  combat.hand = [{ uid: 1002, id: 'tide_slam', upgraded: false }];
  combat.energy = 3;
  run.hp = 30;
  playCard(run, 0, 0);
  assert.ok(combat.won, 'act boss defeated');
  const rewards = combatRewards(run);
  assert.equal(rewards.actBoss, true, 'act-boss rewards flagged');
  assert.ok(rewards.relic, 'act boss pays a relic');
  assert.ok(rewards.cards.length >= 3, 'act boss pays a card draft');
  assert.equal(run.screen, 'reward', 'run continues to reward, not victory');
  assert.equal(run.victory, false, 'act boss is not the final victory');
  assert.ok(run.hp > 30, 'act-boss victory heals 25%');
  claimRewardCard(run, rewards.cards[0]);
  assert.equal(run.screen, 'map', 'back to the map for Act II');
  // Act II boss identity + endless after the crown.
  run.floor = 10;
  const c2 = startCombat(run, 'actboss');
  assert.equal(c2.enemies[0].id, 'ink_sovereign', 'act II boss is the Ink Sovereign');
  const runE = createRun('v4-endless', 'diver');
  runE.victory = true; runE.over = true; runE.endlessAvailable = true; runE.hp = 20;
  assert.equal(continueEndless(runE), true, 'endless continues after victory');
  assert.equal(runE.loop, 1, 'endless loop 1');
  assert.equal(runE.screen, 'map', 'endless returns to a fresh map');
  assert.ok(runE.hp > 20, 'endless heals half');
  assert.ok(reachableToBoss(runE.map), 'endless map reaches its boss');
  const loopEnemy = makeEnemy('lantern_eel', runE.rng, 1, 0, 1);
  const baseEnemy = makeEnemy('lantern_eel', createRun('v4-endless-base', 'diver').rng, 1, 0, 0);
  assert.ok(loopEnemy.maxHp >= baseEnemy.maxHp, 'endless foes are hardier');
  assert.equal(continueEndless(createRun('v4-noendless', 'diver')), false, 'no endless without victory');
  console.log('v4 acts/endless ok');
}

// Balance sim: v4 bot win-rate band across 24 fresh seeds (reported, loose assert).
{
  let w = 0; const N = 24;
  for (let i = 0; i < N; i++) { const r = botRun(`v4-bal-${i}`, i % 2 ? 'ink' : 'diver'); if (r.victory) w++; }
  console.log(`v4 balance sim: bot wins ${w}/${N}`);
  assert.ok(w >= 1 && w <= N - 2, 'v4 balance: winnable but not trivial');
}

// Balance sim: v3 bot win-rate band across 24 fresh seeds (reported, loose assert).
{
  let w = 0; const N = 24;
  for (let i = 0; i < N; i++) { const r = botRun(`v3-bal-${i}`, i % 2 ? 'ink' : 'diver'); if (r.victory) w++; }
  console.log(`v3 balance sim: bot wins ${w}/${N}`);
  assert.ok(w >= 1 && w <= N - 2, 'v3 balance: winnable but not trivial');
}

console.log('ALL ENGINE TESTS PASSED');
