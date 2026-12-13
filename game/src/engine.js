// GLOOMCARDS game engine: pure rules, no DOM. The renderer asks the engine
// to act and animates the events it returns, and the tests replay whole runs
// headlessly. A run is fifteen floors in three acts (each ending in a boss),
// with rotating Eclipse tides, a live damage forecast, and Endless loops
// beyond the Drowned Monarch.

import { makeRng } from './rng.js';
import { CARDS, STARTER_DECKS, effectiveCard, rewardPool, RARITY_WEIGHTS, ELITE_RARITY_WEIGHTS } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { generateMap, nodeById, availableNodes } from './mapgen.js';

export const HEROES = {
  diver: {
    id: 'diver', name: 'Mara the Diver', maxHp: 72, art: 'diver', hue: 185,
    blurb: 'A lantern-diver who rides the current. Alternating card types builds Flow, and Flow turns good cards into great ones.',
    trait: 'Flow: play a card of a different type than your last to gain 1 Flow.',
  },
  ink: {
    id: 'ink', name: 'Sef the Inkbound', maxHp: 70, art: 'inkbound', hue: 300,
    blurb: 'A scribe who signed the deep\'s ledger in her own ink. She poisons, discards, and turns a messy hand into a weapon.',
    trait: 'Toxin: enemies take damage each turn equal to their Toxin, then it fades by 1.',
  },
};

export const RELICS = {
  brass_lantern: { name: 'Brass Lantern', icon: 'lantern', text: 'Gain 1 extra Energy on the first turn of each combat.' },
  barnacle_armor: { name: 'Barnacle Armor', icon: 'shell', text: 'Start each combat with 6 Block.' },
  pearl_purse: { name: 'Pearl Purse', icon: 'pearl', text: 'Gain 25% more Pearls from combat.' },
  tide_charm: { name: 'Tide Charm', icon: 'swirl', text: 'Gain 1 Flow at the start of each turn.' },
  inkwell: { name: 'Bottomless Inkwell', icon: 'ink', text: 'At the start of each combat, apply 3 Toxin to ALL enemies.' },
  coral_heart: { name: 'Coral Heart', icon: 'coral', text: 'Heal 3 HP after each combat.' },
  lucky_shell: { name: 'Lucky Shell', icon: 'shell', text: 'Card rewards offer 4 choices instead of 3.' },
  pressure_suit: { name: 'Pressure Suit', icon: 'shield', text: 'Gain 10 Max HP.' },
  golden_pearl: { name: 'Golden Pearl', icon: 'pearl', text: 'Gain 100 Pearls.' },
  echo_shell: { name: 'Echo Shell', icon: 'sonar', text: 'Draw 1 extra card on the first turn of each combat.' },
  spiked_boots: { name: 'Spiked Boots', icon: 'fang', text: 'Start each combat with 2 Spines.' },
  merchants_token: { name: 'Merchant\'s Token', icon: 'pearl', text: 'Shop prices are 20% lower.' },
  phoenix_lamp: { name: 'Phoenix Lamp', icon: 'flame', text: 'The first time you would die, revive at half HP instead.' },
  crown_fragment: { name: 'Crown Fragment', icon: 'crown', text: 'Gain 1 extra Energy each turn.' },
  sharpened_hook: { name: 'Sharpened Hook', icon: 'hook', text: 'Start each combat with 1 Might.' },
  dawn_lantern: { name: 'Dawn Lantern', icon: 'lantern', text: 'The first card you play each combat costs 0 Energy.' },
  scavengers_hook: { name: 'Scavenger\'s Hook', icon: 'hook', text: 'Whenever an enemy dies, draw 1 card.' },
  tidewall_charm: { name: 'Tidewall Charm', icon: 'wave', text: 'Once per combat, half your Block (rounded down) carries into your next turn instead of fading.' },
  wide_belt: { name: 'Wide Potion Belt', icon: 'flask', text: 'Gain 1 extra potion slot (4 slots total).' },
  ember_crown: { name: 'Ember Crown', icon: 'flame', text: 'At the start of each combat, apply 3 Burn to ALL enemies. Burn melts Block.' },
  shatter_lens: { name: 'Shatter Lens', icon: 'eye', text: 'Whenever you apply Shatter, also apply 1 Vulnerable. Shattered Block breaks before damage lands.' },
  abyssal_drum: { name: 'Abyssal Drum', icon: 'sonar', text: 'Every 3rd card you play each combat, gain 1 Energy.' },
  gilded_compass: { name: 'Gilded Compass', icon: 'compass', text: 'Elites pay 40 extra Pearls. Rest sites also grant 10 Pearls.' },
  eclipse_prism: { name: 'Eclipse Prism', icon: 'eclipse', text: 'When the Eclipse shifts, gain 1 Flow and 3 Block.' },
  corona_crown: { name: 'Corona Crown', icon: 'flame', text: 'Burn ticks on enemies deal 2 extra damage.' },
  umbral_veil_relic: { name: 'Umbral Veil', icon: 'veil', text: 'In Umbra, your Skills gain 2 extra Block.' },
  forecast_compass: { name: 'Forecast Compass', icon: 'eye', text: 'At the start of your turn, gain Block equal to half the incoming forecast (max 6).' },
  shatter_prism: { name: 'Shatter Prism', icon: 'fang', text: 'When Shatter breaks an enemy\'s Block, that hit deals 3 extra damage.' },
  cinder_heart: { name: 'Cinder Heart', icon: 'coral', text: 'When Burn ticks on an enemy, heal 1 HP.' },
  crown_seal: { name: 'Crown Seal', icon: 'crown', text: 'Act-boss victories heal 15 extra HP and pay 30 extra Pearls.' },
  deep_lantern: { name: 'Deep Lantern', icon: 'lantern', text: 'In Corona, draw 1 extra card at the start of your turn.' },
};

export const POTIONS = {
  healing_draught: { name: 'Healing Draught', icon: 'drop', text: 'Heal 12 HP.', target: 'self' },
  energy_tonic: { name: 'Energy Tonic', icon: 'bubble', text: 'Gain 2 Energy.', target: 'self' },
  block_brew: { name: 'Block Brew', icon: 'shield', text: 'Gain 12 Block.', target: 'self' },
  might_elixir: { name: 'Might Elixir', icon: 'fang', text: 'Gain 2 Might.', target: 'self' },
  toxin_bomb: { name: 'Toxin Bomb', icon: 'flask', text: 'Apply 8 Toxin to ALL enemies.', target: 'all' },
  swift_current: { name: 'Swift Current', icon: 'wave', text: 'Draw 3 cards.', target: 'self' },
  fire_flask: { name: 'Fire Flask', icon: 'flame', text: 'Deal 15 damage to an enemy.', target: 'enemy' },
  regen_serum: { name: 'Regen Serum', icon: 'coral', text: 'Gain 3 Regen.', target: 'self' },
  surge_flask: { name: 'Surge Flask', icon: 'swirl', text: 'Gain 2 Flow. Draw 1 card.', target: 'self' },
  hex_vial: { name: 'Hex Vial', icon: 'eye', text: 'Apply 2 Vulnerable to ALL enemies.', target: 'all' },
  cinder_flask: { name: 'Cinder Flask', icon: 'flame', text: 'Apply 6 Burn to ALL enemies. Burn melts Block each turn.', target: 'all' },
  shatter_tonic: { name: 'Shatter Tonic', icon: 'fang', text: 'Apply 2 Shatter to ALL enemies. Draw 1 card.', target: 'all' },
  eclipse_draught: { name: 'Eclipse Draught', icon: 'eclipse', text: 'Shift the Eclipse to its next phase. Draw 1 card.', target: 'self' },
  corona_flask: { name: 'Corona Flask', icon: 'flame', text: 'Apply 4 Burn and 2 Toxin to ALL enemies.', target: 'all' },
  forecast_tonic: { name: 'Forecast Tonic', icon: 'eye', text: 'Gain Block equal to the incoming forecast (max 20).', target: 'self' },
};

export const EVENTS = [
  {
    id: 'shrine', title: 'The Pearl Shrine',
    text: 'A shrine of stacked pearls glows in the gloom. Something old is listening.',
    choices: [
      { label: 'Pray', detail: 'Heal 12 HP.' },
      { label: 'Make an offering', detail: 'Pay 40 Pearls. Gain a Relic.', needs: (r) => r.gold >= 40 },
      { label: 'Leave quietly', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'vault', title: 'The Sunken Vault',
    text: 'A brass vault door, half-buried in silt. The lock is old; the hinges are older.',
    choices: [
      { label: 'Force it open', detail: 'Gain 90 Pearls. Take 8 damage.' },
      { label: 'Pick the lock', detail: '50% gain a Relic, 50% gain a Silt curse.' },
      { label: 'Leave it', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'merchant_ghost', title: 'The Drowned Merchant',
    text: 'A translucent merchant polishes wares nobody living can see. "One bargain, diver. Choose."',
    choices: [
      { label: 'Buy the mystery box', detail: 'Pay 60 Pearls. Gain a random Relic.', needs: (r) => r.gold >= 60 },
      { label: 'Trade a memory', detail: 'Remove a card from your deck. Gain a Potion.', needsCard: true },
      { label: 'Decline', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'spring', title: 'The Deep Spring',
    text: 'Warm water bubbles up from a crack in the trench floor, smelling of rain.',
    choices: [
      { label: 'Drink deeply', detail: 'Heal 30% of your Max HP.' },
      { label: 'Bottle it', detail: 'Gain a random Potion.' },
      { label: 'Dive to the source', detail: 'Gain 6 Max HP. Take 6 damage.' },
    ],
  },
  {
    id: 'forge', title: 'The Forgotten Forge',
    text: 'A forge still burns under the sea, tended by no one. The hammer waits.',
    choices: [
      { label: 'Reforge a card', detail: 'Upgrade a card of your choice.', needsCard: 'upgrade' },
      { label: 'Work the bellows', detail: 'Upgrade 2 random cards. Take 5 damage.' },
      { label: 'Walk away', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'siren', title: 'The Siren\'s Bargain',
    text: '"A song for a song," she sings. "Give me a little of your light, and I will give you power."',
    choices: [
      { label: 'Accept the song', detail: 'Gain a random Rare card. Lose 8 HP.' },
      { label: 'Trade trinkets', detail: 'Gain 2 Potions. Add a Silt curse to your deck.' },
      { label: 'Cover your ears', detail: 'Nothing happens.' },
    ],
  },
];

let uidCounter = 1;
function makeCardInstance(id) {
  return { uid: uidCounter++, id, upgraded: false };
}

export function createRun(seed, heroId = 'diver', ascension = 0) {
  const rng = makeRng(seed);
  const hero = HEROES[heroId];
  const run = {
    seed: String(seed), heroId, rng, ascension: Math.max(0, Math.min(3, ascension)),
    hp: hero.maxHp, maxHp: hero.maxHp, gold: 60,
    deck: STARTER_DECKS[heroId].map(makeCardInstance),
    relics: [], potions: [null, null, null],
    map: generateMap(rng),
    floor: 0, screen: 'map', combat: null, rewards: null, shop: null, event: null,
    removeCount: 0, over: false, victory: false, loop: 0, endlessAvailable: false,
    stats: { combatsWon: 0, elitesWon: 0, actBossesWon: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, turns: 0, potionsUsed: 0, burnsApplied: 0, shatters: 0, maxCombo: 0, flawlessCombats: 0, eclipseShifts: 0 },
    log: [],
    replay: [{ a: 'createRun', seed: String(seed), heroId, ascension: Math.max(0, Math.min(3, ascension)) }],
    combo: 0,
  };
  return run;
}

function record(run, action) {
  run.replay.push(action);
  if (run.replay.length > 4000) run.replay.shift();
}

/** Deterministic run summary + score/grade for the end screen and meta. */
export function runSummary(run) {
  const s = run.stats;
  const score = run.floor * 120 + s.combatsWon * 90 + s.elitesWon * 260 + (s.actBossesWon ?? 0) * 400 + (run.loop ?? 0) * 1000 + (run.victory ? 1500 : 0)
    + Math.max(0, run.hp) * 4 + run.deck.length * 6 + run.relics.length * 70 + Math.floor(s.damageDealt / 3)
    + s.flawlessCombats * 120 + s.maxCombo * 25;
  const grade = run.victory ? (score >= 4200 ? 'S' : score >= 3400 ? 'A' : 'B') : score >= 2600 ? 'B' : score >= 1700 ? 'C' : 'D';
  const achievements = [];
  if (run.victory) achievements.push('Crown Claimed');
  if (s.elitesWon >= 2) achievements.push('Elite Hunter');
  if (s.flawlessCombats >= 1) achievements.push('Untouched');
  if (s.maxCombo >= 6) achievements.push('Combo Diver');
  if (run.deck.length <= 14 && run.floor >= 8) achievements.push('Lean Deck');
  if (run.relics.length >= 5) achievements.push('Relic Hoard');
  if (s.burnsApplied >= 20) achievements.push('Cinderheart');
  if (s.shatters >= 5) achievements.push('Guardbreaker');
  if ((s.actBossesWon ?? 0) >= 2) achievements.push('Act Breaker');
  if ((s.eclipseShifts ?? 0) >= 4) achievements.push('Tide Turner');
  if ((run.loop ?? 0) >= 1) achievements.push('Endless Diver');
  return { score, grade, achievements, floor: run.floor, victory: run.victory, heroId: run.heroId, seed: run.seed, deckSize: run.deck.length, relics: run.relics.length, turns: s.turns, replayActions: run.replay.length };
}

/** Compact deterministic replay code (seed + action list) players can share. */
export function replayCode(run) {
  const payload = JSON.stringify(run.replay);
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) { h ^= payload.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `GC3-${run.seed}-${(h >>> 0).toString(36)}-${run.replay.length}`;
}

function log(run, text) {
  run.log.push(text);
  if (run.log.length > 60) run.log.shift();
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, id, events = []) {
  if (hasRelic(run, id)) return false;
  run.relics.push(id);
  if (id === 'pressure_suit') { run.maxHp += 10; run.hp += 10; }
  if (id === 'golden_pearl') { run.gold += 100; run.stats.goldEarned += 100; }
  if (id === 'wide_belt') run.potions.push(null);
  events.push({ t: 'relic', id });
  log(run, `Gained relic: ${RELICS[id].name}`);
  return true;
}

export function randomRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(run, id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function gainPotion(run, id) {
  const slot = run.potions.indexOf(null);
  if (slot === -1) return false;
  run.potions[slot] = id;
  return true;
}

export function randomPotion(run) {
  return run.rng.pick(Object.keys(POTIONS));
}

// ---- combat ---------------------------------------------------------------

function freshStatuses() {
  // v3 statuses: Burn ticks for damage and melts 2 Block per stack before
  // ticking; Shatter makes the next blocked hit break ALL Block first.
  return { vulnerable: 0, weak: 0, toxin: 0, might: 0, spines: 0, regen: 0, frail: 0, artifact: 0, burn: 0, shatter: 0 };
}

export const STATUS_HELP = {
  burn: 'At the start of its turn, melts 2 Block per stack (3 in Umbra), takes Burn damage, then Burn fades by 1.',
  shatter: 'The next hit that meets Block breaks ALL Block first, then damage lands. Consumes 1 Shatter.',
};

// ---- Eclipse tides (v4) -----------------------------------------------------
// The Eclipse rotates every 3 turns: Gloam Tide -> Umbra -> Corona -> ...
// Cards and relics can shift it early. Every effect below is engine law and
// is mirrored exactly by forecastDamage(), so the forecast never lies.
export const ECLIPSE_PHASES = [
  { id: 'gloam', name: 'Gloam Tide', icon: 'wave', desc: 'Attacks deal +2 damage.' },
  { id: 'umbra', name: 'Umbra', icon: 'eclipse', desc: 'Skills gain +3 Block. Burn melts 3 Block per stack.' },
  { id: 'corona', name: 'Corona', icon: 'flame', desc: 'Burn and Toxin ticks deal +2. Eclipse cards surge.' },
];

export function eclipseIndexForTurn(combat, turn) {
  return ((Math.floor((Math.max(1, turn) - 1) / 3) + (combat.eclipseShift ?? 0)) % 3 + 3) % 3;
}

export function eclipsePhase(combat) {
  const index = eclipseIndexForTurn(combat, combat.turn || 1);
  const turnsLeft = 3 - ((Math.max(1, combat.turn || 1) - 1) % 3);
  return { ...ECLIPSE_PHASES[index], index, turnsLeft, next: ECLIPSE_PHASES[(index + 1) % 3] };
}

function eclipseAtkBonus(combat) {
  return eclipsePhase(combat).index === 0 ? 2 : 0;
}

function burnTickDamage(run, combat, stacks, turn) {
  if (stacks <= 0) return 0;
  const corona = eclipseIndexForTurn(combat, turn) === 2 ? 2 : 0;
  const crown = hasRelic(run, 'corona_crown') ? 2 : 0;
  return stacks + corona + crown;
}

function toxinTickDamage(combat, stacks, turn) {
  if (stacks <= 0) return 0;
  return stacks + (eclipseIndexForTurn(combat, turn) === 2 ? 2 : 0);
}

function shiftEclipse(run, combat, events) {
  combat.eclipseShift = (combat.eclipseShift ?? 0) + 1;
  run.stats.eclipseShifts++;
  const phase = eclipsePhase(combat);
  events.push({ t: 'eclipseShift', phase: phase.id, name: phase.name });
  log(run, `The Eclipse shifts to ${phase.name}.`);
  // Shift payoffs fire on every shift (natural rotation is handled at turn
  // start; card/potion shifts land here immediately).
  if (hasRelic(run, 'eclipse_prism')) {
    gainFlow(run, combat, 1, events);
    gainBlock(run, combat, 3, events);
  }
  const ward = combat.powers.find((p) => p.id === 'eclipseWard');
  if (ward) {
    gainBlock(run, combat, ward.n ?? 4, events);
    drawCards(run, combat, 1, events);
  }
}

/**
 * Live damage forecast: exactly what the next enemy phase (plus your own
 * Burn/Toxin tick at the next turn start) will do to your HP, after Block,
 * Shatter breaks, Might/Weak/Vulnerable, and enemies dying to their own
 * Burn/Toxin ticks before they can act. Charge intents deal 0 this phase
 * and report their next-turn hit separately.
 */
export function forecastDamage(run, combat) {
  const perEnemy = [];
  let simBlock = combat.playerBlock;
  let simShatter = combat.statuses.shatter;
  let enemyTotal = 0;
  let blockedTotal = 0;
  let shatterBreaks = 0;
  const hitAmount = (enemy, dmg) => {
    let amount = dmg + enemy.statuses.might;
    if (enemy.statuses.weak > 0) amount = Math.floor(amount * 0.75);
    if (combat.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
    return Math.max(0, amount);
  };
  combat.enemies.forEach((enemy, index) => {
    if (!enemy.alive) {
      perEnemy.push({ index, name: enemy.name, raw: 0, blocked: 0, damage: 0, diesToTick: false, tickDamage: 0, chargeNext: 0, intentKind: null });
      return;
    }
    const burnTick = burnTickDamage(run, combat, enemy.statuses.burn, combat.turn);
    const toxinTick = toxinTickDamage(combat, enemy.statuses.toxin, combat.turn);
    const tickDamage = burnTick + toxinTick;
    const diesToTick = enemy.hp - burnTick <= 0 || enemy.hp - burnTick - toxinTick <= 0;
    let raw = 0;
    let blocked = 0;
    let damage = 0;
    let chargeNext = 0;
    const intent = enemy.intent;
    if (!diesToTick && intent?.kind === 'attack') {
      const perHit = hitAmount(enemy, intent.dmg);
      raw = perHit * (intent.hits ?? 1);
      for (let h = 0; h < (intent.hits ?? 1); h++) {
        let amount = perHit;
        if (simShatter > 0 && simBlock > 0 && amount > 0) {
          blocked += simBlock;
          simBlock = 0;
          simShatter--;
          shatterBreaks++;
        } else if (simBlock > 0) {
          const b = Math.min(simBlock, amount);
          blocked += b;
          simBlock -= b;
          amount -= b;
        }
        damage += amount;
      }
    } else if (!diesToTick && intent?.kind === 'charge' && intent.then) {
      chargeNext = hitAmount(enemy, intent.then.dmg) * (intent.then.hits ?? 1);
    }
    enemyTotal += damage;
    blockedTotal += blocked;
    perEnemy.push({ index, name: enemy.name, raw, blocked, damage, diesToTick, tickDamage, chargeNext, intentKind: intent?.kind ?? null });
  });
  // Your own Burn/Toxin tick lands at the next turn start, under next
  // turn's Eclipse phase (Corona there adds +2).
  const playerBurnTick = combat.statuses.burn > 0
    ? combat.statuses.burn + (eclipseIndexForTurn(combat, combat.turn + 1) === 2 ? 2 : 0)
    : 0;
  const playerToxinTick = toxinTickDamage(combat, combat.statuses.toxin, combat.turn + 1);
  const playerTick = playerBurnTick + playerToxinTick;
  return {
    perEnemy, enemyTotal, blockedTotal, playerTick, playerBurnTick, playerToxinTick,
    total: enemyTotal + playerTick, blockAfter: simBlock, shatterBreaks,
    lethal: enemyTotal + playerTick >= run.hp,
  };
}

export function makeEnemy(id, rng, floor, ascension = 0, loop = 0) {
  const def = ENEMIES[id];
  // Ascension: each level makes the deep hardier (+15% HP) and richer.
  // Endless loops harden every foe a further +30% HP per loop.
  const hp = Math.round((rng.int(def.hp[0], def.hp[1]) + (floor > 10 && !def.boss ? 4 : 0)) * (1 + 0.15 * ascension + 0.3 * loop));
  const enemy = {
    id, name: def.name, art: def.art, hue: def.hue, elite: !!def.elite, boss: !!def.boss, actBoss: def.actBoss ?? 0,
    hp, maxHp: hp, block: 0, statuses: freshStatuses(), intent: null,
    lastMoves: [], enraged: false, phase: 1, alive: true,
  };
  enemy.intent = rollIntent(enemy, rng);
  return enemy;
}

function moveTable(enemy) {
  const def = ENEMIES[enemy.id];
  if (enemy.phase === 3 && def.phase3Moves) return def.phase3Moves;
  return enemy.enraged && def.enrageMoves ? def.enrageMoves : def.moves;
}

function rollIntent(enemy, rng) {
  if (enemy.pendingMove) {
    const move = enemy.pendingMove;
    enemy.pendingMove = null;
    return { ...move };
  }
  const table = moveTable(enemy);
  let choices = table.map((m) => [m, m.weight ?? 1]);
  const last = enemy.lastMoves[enemy.lastMoves.length - 1];
  const secondLast = enemy.lastMoves[enemy.lastMoves.length - 2];
  if (last && last === secondLast) {
    choices = choices.filter(([m]) => m.label !== last);
    if (!choices.length) choices = table.map((m) => [m, m.weight ?? 1]);
  }
  if (enemy.id === 'broodmother') {
    // do not summon past a full board; the engine caps summons too
  }
  const move = rng.weighted(choices);
  enemy.lastMoves.push(move.label);
  return { ...move };
}

export function startCombat(run, kind) {
  const floor = run.floor;
  const ids = encounterFor(floor, run.rng, kind);
  const combat = {
    kind, turn: 0, energy: 0, maxEnergy: 3 + (hasRelic(run, 'crown_fragment') ? 1 : 0),
    enemies: ids.map((id) => makeEnemy(id, run.rng, floor, run.ascension, run.loop ?? 0)),
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, statuses: freshStatuses(), powers: [],
    flow: 0, lastType: null, cardsPlayed: 0, firstAttackDone: false, eclipseShift: 0, lastEclipseIndex: 0,
    firstCardFreeUsed: false, tidewallUsed: false, hpAtStart: run.hp, combo: 0,
    pending: null, over: false, won: false, events: [],
  };
  // Innate cards are always in the opening hand: park them on top of the pile.
  const innate = combat.drawPile.filter((c) => effectiveCard(c).innate);
  combat.drawPile = combat.drawPile.filter((c) => !effectiveCard(c).innate).concat(innate);
  run.combat = combat;
  run.screen = 'combat';
  const events = combat.events;
  if (hasRelic(run, 'barnacle_armor')) combat.playerBlock += 6;
  if (hasRelic(run, 'spiked_boots')) combat.statuses.spines += 2;
  if (hasRelic(run, 'sharpened_hook')) combat.statuses.might += 1;
  if (hasRelic(run, 'inkwell')) {
    for (const e of combat.enemies) applyStatus(run, combat, e, 'toxin', 3, events);
  }
  if (hasRelic(run, 'ember_crown')) {
    for (const e of combat.enemies) applyStatus(run, combat, e, 'burn', 3, events);
  }
  record(run, { a: 'startCombat', kind, floor: run.floor, enemies: combat.enemies.map((e) => e.id) });
  startPlayerTurn(run, combat, events, true);
  return combat;
}

function drawCards(run, combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ t: 'reshuffle' });
    }
    const card = combat.drawPile.pop();
    if (combat.hand.length >= 10) {
      combat.discardPile.push(card);
      events.push({ t: 'burn', cardId: card.id });
    } else {
      combat.hand.push(card);
      events.push({ t: 'draw', cardId: card.id, uid: card.uid });
    }
  }
}

function startPlayerTurn(run, combat, events, first = false) {
  combat.turn++;
  run.stats.turns++;
  if (!first) {
    // Tidewall Charm: once per combat, half the remaining Block carries over.
    if (hasRelic(run, 'tidewall_charm') && !combat.tidewallUsed && combat.playerBlock > 0) {
      combat.playerBlock = Math.floor(combat.playerBlock / 2);
      combat.tidewallUsed = true;
      events.push({ t: 'tidewall', total: combat.playerBlock });
    } else {
      combat.playerBlock = 0;
    }
  }
  combat.cardsPlayed = 0;
  combat.lastType = null;
  combat.firstAttackDone = false;
  combat.combo = 0;
  // Eclipse rotation: every 3 turns the phase advances. Natural shifts pay
  // the same relic/power rewards as card-driven shifts.
  const phaseNow = eclipsePhase(combat);
  if (!first && phaseNow.index !== combat.lastEclipseIndex) {
    run.stats.eclipseShifts++;
    events.push({ t: 'eclipseShift', phase: phaseNow.id, name: phaseNow.name, natural: true });
    log(run, `The Eclipse shifts to ${phaseNow.name}.`);
    if (hasRelic(run, 'eclipse_prism')) { gainFlow(run, combat, 1, events); gainBlock(run, combat, 3, events); }
    const ward = combat.powers.find((p) => p.id === 'eclipseWard');
    if (ward) { gainBlock(run, combat, ward.n ?? 4, events); drawCards(run, combat, 1, events); }
  }
  combat.lastEclipseIndex = phaseNow.index;
  if (combat.statuses.burn > 0) {
    const meltPer = phaseNow.index === 1 ? 3 : 2;
    const melted = Math.min(combat.playerBlock, combat.statuses.burn * meltPer);
    combat.playerBlock -= melted;
    if (melted > 0) events.push({ t: 'burnMelt', who: 'player', amount: melted, burn: combat.statuses.burn });
    damagePlayer(run, combat, combat.statuses.burn + (phaseNow.index === 2 ? 2 : 0), events, { bypassBlock: true, source: 'burn' });
    combat.statuses.burn--;
    if (combat.over) return;
  }
  if (combat.statuses.toxin > 0) {
    damagePlayer(run, combat, toxinTickDamage(combat, combat.statuses.toxin, combat.turn), events, { bypassBlock: true, source: 'toxin' });
    combat.statuses.toxin--;
    if (combat.over) return;
  }
  const furnace = combat.powers.find((p) => p.id === 'furnace');
  if (furnace && !first) for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'burn', furnace.n ?? 2, events);
  if (combat.statuses.regen > 0) {
    healPlayer(run, combat.statuses.regen, events);
    combat.statuses.regen--;
  }
  combat.energy = combat.maxEnergy;
  const engine = combat.powers.find((p) => p.id === 'engine');
  if (engine) combat.energy += 1;
  if (first && hasRelic(run, 'brass_lantern')) combat.energy += 1;
  if (hasRelic(run, 'tide_charm')) gainFlow(run, combat, 1, events);
  const glow = combat.powers.find((p) => p.id === 'glow');
  if (glow) gainBlock(run, combat, glow.n ?? 2, events);
  const tidecaller = combat.powers.find((p) => p.id === 'tidecaller');
  if (tidecaller) gainFlow(run, combat, tidecaller.n ?? 1, events);
  // Crown of Three Tides: the phase itself pays a small dividend.
  const tritide = combat.powers.find((p) => p.id === 'tritide');
  if (tritide && !first) {
    if (phaseNow.index === 0) gainFlow(run, combat, 1, events);
    else if (phaseNow.index === 1) gainBlock(run, combat, 3, events);
    else for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'burn', 2, events);
  }
  // Forecast Compass: reading the incoming hit is worth a little Block.
  if (hasRelic(run, 'forecast_compass') && !first) {
    const fc = forecastDamage(run, combat);
    const gain = Math.min(6, Math.floor(fc.total / 2));
    if (gain > 0) gainBlock(run, combat, gain, events);
  }
  let draw = 5;
  if (first && hasRelic(run, 'echo_shell')) draw += 1;
  if (hasRelic(run, 'deep_lantern') && phaseNow.index === 2) draw += 1;
  drawCards(run, combat, draw, events);
  events.push({ t: 'turn', turn: combat.turn });
}

function gainFlow(run, combat, n, events) {
  const before = combat.flow;
  combat.flow = Math.min(5, combat.flow + n);
  if (combat.flow > before) {
    events.push({ t: 'flow', flow: combat.flow });
    const mastery = combat.powers.find((p) => p.id === 'mastery');
    if (mastery) {
      const alive = combat.enemies.filter((e) => e.alive);
      if (alive.length) damageEnemy(run, combat, run.rng.pick(alive), mastery.n ?? 2, events, {});
    }
  }
}

function healPlayer(run, n, events) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  if (run.hp > before) events.push({ t: 'heal', amount: run.hp - before });
}

function gainBlock(run, combat, n, events) {
  let amount = n;
  if (combat.statuses.frail > 0) amount = Math.floor(amount * 0.75);
  combat.playerBlock += amount;
  events.push({ t: 'block', who: 'player', amount, total: combat.playerBlock });
}

const DEBUFFS = ['vulnerable', 'weak', 'toxin', 'frail', 'burn', 'shatter'];

function applyStatus(run, combat, target, status, n, events) {
  const holder = target === 'player' ? combat.statuses : target.statuses;
  if (DEBUFFS.includes(status) && holder.artifact > 0) {
    holder.artifact--;
    events.push({ t: 'artifact', who: target === 'player' ? 'player' : target.name, status });
    return;
  }
  holder[status] += n;
  if (status === 'burn' && target !== 'player') run.stats.burnsApplied += n;
  events.push({ t: 'status', who: target === 'player' ? 'player' : target.name, status, n, total: holder[status] });
  // Shatter Lens: every Shatter you place also cracks the guard open.
  if (status === 'shatter' && target !== 'player' && hasRelic(run, 'shatter_lens')) {
    holder.vulnerable += 1;
    events.push({ t: 'status', who: target.name, status: 'vulnerable', n: 1, total: holder.vulnerable, via: 'shatter_lens' });
  }
}

function tickBurnEnemy(run, combat, enemy, events) {
  if (!enemy.alive || enemy.statuses.burn <= 0) return;
  const burn = enemy.statuses.burn;
  // Umbra melts 3 Block per stack; Corona + Corona Crown raise the tick.
  const meltPer = eclipsePhase(combat).index === 1 ? 3 : 2;
  const melted = Math.min(enemy.block, burn * meltPer);
  enemy.block -= melted;
  if (melted > 0) events.push({ t: 'burnMelt', who: enemy.name, index: combat.enemies.indexOf(enemy), amount: melted, burn });
  damageEnemy(run, combat, enemy, burnTickDamage(run, combat, burn, combat.turn), events, { raw: true, bypassBlock: true, noSpines: true, source: 'burn' });
  if (hasRelic(run, 'cinder_heart') && !combat.over) healPlayer(run, 1, events);
  if (enemy.alive) enemy.statuses.burn = Math.max(0, enemy.statuses.burn - 1);
}

function damageEnemy(run, combat, enemy, base, events, opts = {}) {
  if (!enemy.alive) return 0;
  let amount = base;
  if (!opts.raw) {
    amount += combat.statuses.might;
    if (combat.statuses.weak > 0) amount = Math.floor(amount * 0.75);
    if (enemy.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
  }
  amount = Math.max(0, amount);
  let blocked = 0;
  let shattered = 0;
  if (!opts.bypassBlock && enemy.block > 0 && enemy.statuses.shatter > 0 && amount > 0) {
    // Shatter: the guard breaks entirely before damage lands.
    shattered = enemy.block;
    enemy.block = 0;
    enemy.statuses.shatter--;
    run.stats.shatters++;
    // Shatter Prism: a broken guard bites back for 3 extra damage.
    if (hasRelic(run, 'shatter_prism')) amount += 3;
    events.push({ t: 'shatter', who: enemy.name, index: combat.enemies.indexOf(enemy), amount: shattered });
  } else if (!opts.bypassBlock && enemy.block > 0) {
    blocked = Math.min(enemy.block, amount);
    enemy.block -= blocked;
    amount -= blocked;
  }
  enemy.hp -= amount;
  run.stats.damageDealt += amount;
  events.push({ t: 'dmg', who: enemy.name, index: combat.enemies.indexOf(enemy), amount, blocked, shattered, source: opts.source ?? null });
  if (enemy.statuses.spines > 0 && !opts.noSpines) {
    damagePlayer(run, combat, enemy.statuses.spines, events, { bypassBlock: true, source: 'spines' });
  }
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    enemy.hp = 0;
    events.push({ t: 'death', who: enemy.name, index: combat.enemies.indexOf(enemy) });
    log(run, `${enemy.name} destroyed.`);
    checkCombatEnd(run, combat, events);
    // Scavenger's Hook: a kill feeds the hand (only while the fight goes on).
    if (!combat.over && hasRelic(run, 'scavengers_hook')) drawCards(run, combat, 1, events);
  } else if (enemy.boss && ENEMIES[enemy.id].phase3Moves && enemy.phase === 2 && enemy.hp <= enemy.maxHp / 4) {
    // Phase 3 (v3): at a quarter health the crown burns. The Monarch gains
    // Might, Artifact and a burning aura (Burn on the player each turn via
    // his new table), and switches to the desperate phase-3 moves.
    enemy.phase = 3;
    enemy.statuses.might += 1;
    enemy.statuses.artifact += 1;
    enemy.statuses.spines += 1;
    enemy.intent = rollIntent(enemy, run.rng);
    events.push({ t: 'enrage', who: enemy.name, phase: 3 });
    log(run, 'The crown burns — the Drowned Monarch enters Phase 3!');
  } else if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    // Phase 2 for every boss: the Monarch's crown cracks (Might + Artifact,
    // a courtier, Decree of Ruin, a heavier Crownfall); act bosses surge
    // with their own enrage tables (the Ink Sovereign inks a court jelly).
    const def = ENEMIES[enemy.id];
    enemy.enraged = true;
    enemy.phase = 2;
    enemy.statuses.might += def.actBoss ? 1 : 2;
    enemy.statuses.artifact += def.actBoss ? 1 : 2;
    const summonId = def.phase2Summon ?? (def.actBoss ? null : 'drowned_acolyte');
    if (summonId && combat.enemies.filter((e) => e.alive).length < 3) {
      const courtier = makeEnemy(summonId, run.rng, run.floor, run.ascension, run.loop ?? 0);
      combat.enemies.push(courtier);
      events.push({ t: 'summon', who: courtier.name, index: combat.enemies.length - 1 });
    }
    enemy.intent = rollIntent(enemy, run.rng);
    events.push({ t: 'enrage', who: enemy.name, phase: 2 });
    log(run, def.actBoss ? `${enemy.name} enters Phase 2!` : 'The crown cracks — the Drowned Monarch enters Phase 2!');
  } else if (enemy.elite && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    // Elite enrage (v3): every elite fights harder below half health.
    enemy.enraged = true;
    enemy.statuses.might += 1;
    enemy.statuses.artifact += 1;
    enemy.intent = rollIntent(enemy, run.rng);
    events.push({ t: 'enrage', who: enemy.name, phase: 2, elite: true });
    log(run, `${enemy.name} enrages!`);
  }
  return amount;
}

function damagePlayer(run, combat, base, events, opts = {}) {
  if (combat.over) return 0;
  let amount = base;
  if (opts.attacker) {
    amount += opts.attacker.statuses.might;
    if (opts.attacker.statuses.weak > 0) amount = Math.floor(amount * 0.75);
    if (combat.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
  }
  amount = Math.max(0, amount);
  let blocked = 0;
  let shattered = 0;
  if (!opts.bypassBlock && combat.playerBlock > 0 && combat.statuses.shatter > 0 && amount > 0) {
    shattered = combat.playerBlock;
    combat.playerBlock = 0;
    combat.statuses.shatter--;
    events.push({ t: 'shatter', who: 'player', amount: shattered });
  } else if (!opts.bypassBlock && combat.playerBlock > 0) {
    blocked = Math.min(combat.playerBlock, amount);
    combat.playerBlock -= blocked;
    amount -= blocked;
  }
  run.hp -= amount;
  run.stats.damageTaken += amount;
  events.push({ t: 'dmg', who: 'player', amount, blocked, shattered, source: opts.source ?? null });
  if (opts.attacker && combat.statuses.spines > 0) {
    damageEnemy(run, combat, opts.attacker, combat.statuses.spines, events, { raw: true, bypassBlock: true, noSpines: true });
  }
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenix_lamp') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.floor(run.maxHp / 2);
      events.push({ t: 'revive', hp: run.hp });
      log(run, 'The Phoenix Lamp flares — you rise again!');
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
      run.over = true;
      events.push({ t: 'defeat' });
    }
  }
  return amount;
}

function checkCombatEnd(run, combat, events) {
  if (combat.enemies.every((e) => !e.alive) && !combat.over) {
    combat.over = true;
    combat.won = true;
    events.push({ t: 'victory' });
    run.stats.combatsWon++;
    if (combat.kind === 'elite') run.stats.elitesWon++;
    if (combat.kind === 'actboss') run.stats.actBossesWon++;
    if (run.hp >= combat.hpAtStart) { run.stats.flawlessCombats++; events.push({ t: 'flawless' }); }
    if (hasRelic(run, 'coral_heart')) healPlayer(run, 3, events);
  }
}

function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.alive);
}

function applyFx(run, combat, card, fxList, targetIndex, events, ctx) {
  const target = targetIndex != null ? combat.enemies[targetIndex] : null;
  const cardType = effectiveCard(card).type;
  // Gloam Tide: card Attacks deal +2 per hit. Umbra: Skills gain +3 Block
  // (Umbral Veil relic adds +2 more). Eclipse-surge ops carry their own
  // phase bonus instead of the generic Gloam bonus.
  const atk = eclipseAtkBonus(combat);
  const skillBlockBonus = () => (eclipsePhase(combat).index === 1 && cardType === 'skill'
    ? 3 + (hasRelic(run, 'umbral_veil_relic') ? 2 : 0) : 0);
  for (const fx of fxList) {
    if (combat.over) break;
    const [op, a, b, c, d] = fx;
    switch (op) {
      case 'dmg': {
        const hits = b ?? 1;
        for (let h = 0; h < hits; h++) if (target?.alive) damageEnemy(run, combat, target, a + atk, events, {});
        break;
      }
      case 'dmgAll':
        for (const e of aliveEnemies(combat)) damageEnemy(run, combat, e, a + atk, events, {});
        break;
      case 'dmgAllX':
        for (let x = 0; x < ctx.xValue; x++) for (const e of aliveEnemies(combat)) damageEnemy(run, combat, e, a + atk, events, {});
        break;
      case 'dmgPlayed': {
        const hits = 1 + (ctx.cardsPlayedBefore ?? 0);
        for (let h = 0; h < hits; h++) if (target?.alive) damageEnemy(run, combat, target, a + atk, events, {});
        break;
      }
      case 'dmgDiscard':
        if (target?.alive) damageEnemy(run, combat, target, a * combat.discardPile.length, events, {});
        break;
      case 'dmgIntent':
        if (target?.alive) damageEnemy(run, combat, target, a + atk + (target.intent?.kind === 'attack' ? b : 0), events, {});
        break;
      case 'dmgBlock':
        if (target?.alive) damageEnemy(run, combat, target, combat.playerBlock, events, { raw: true });
        break;
      case 'dmgFlow':
        if (target?.alive) damageEnemy(run, combat, target, a + atk + b * combat.flow, events, {});
        break;
      case 'dmgEclipse':
        if (target?.alive) damageEnemy(run, combat, target, a + (eclipsePhase(combat).index === c ? b : 0), events, {});
        break;
      case 'dmgAllEclipse':
        for (const e of aliveEnemies(combat)) damageEnemy(run, combat, e, a + (eclipsePhase(combat).index === c ? b : 0), events, {});
        break;
      case 'dmgBurnShatter':
        if (target?.alive) damageEnemy(run, combat, target, a + atk + b * target.statuses.burn + (target.statuses.shatter > 0 ? c : 0), events, {});
        break;
      case 'eclipseShift':
        shiftEclipse(run, combat, events);
        break;
      case 'blockForecast': {
        const fc = forecastDamage(run, combat);
        gainBlock(run, combat, (a ?? 0) + Math.min(b ?? 12, fc.total) + skillBlockBonus(), events);
        break;
      }
      case 'blockEclipse':
        gainBlock(run, combat, a + (eclipsePhase(combat).index === c ? b : 0) + skillBlockBonus(), events);
        break;
      case 'burnEclipse': {
        const n = a + (eclipsePhase(combat).index === 2 ? b : 0);
        if (c === 'all') for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'burn', n, events);
        else if (target?.alive) applyStatus(run, combat, target, 'burn', n, events);
        break;
      }
      case 'statusEclipse': {
        if (eclipsePhase(combat).index === c) {
          if (d === 'all') for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, a, b, events);
          else if (d === 'self') applyStatus(run, combat, 'player', a, b, events);
          else if (target?.alive) applyStatus(run, combat, target, a, b, events);
        }
        break;
      }
      case 'drawIfBlock':
        if (target?.alive && target.block > 0) drawCards(run, combat, a ?? 1, events);
        break;
      case 'cleanseEclipse':
        if (eclipsePhase(combat).index === a) {
          for (const s of DEBUFFS) combat.statuses[s] = 0;
          events.push({ t: 'cleanse' });
        }
        break;
      case 'block': gainBlock(run, combat, a + skillBlockBonus(), events); break;
      case 'blockFlow': gainBlock(run, combat, a * combat.flow + skillBlockBonus(), events); break;
      case 'doubleBlock': combat.playerBlock *= 2; events.push({ t: 'block', who: 'player', amount: 0, total: combat.playerBlock }); break;
      case 'draw': drawCards(run, combat, a, events); break;
      case 'energy': combat.energy += a; events.push({ t: 'energy', energy: combat.energy }); break;
      case 'heal': healPlayer(run, a, events); break;
      case 'gold': run.gold += a; run.stats.goldEarned += a; events.push({ t: 'gold', amount: a }); break;
      case 'flow': gainFlow(run, combat, a, events); break;
      case 'status': {
        const who = c;
        if (who === 'self') applyStatus(run, combat, 'player', a, b, events);
        else if (who === 'all') for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, a, b, events);
        else if (target?.alive) applyStatus(run, combat, target, a, b, events);
        break;
      }
      case 'cleanse':
        for (const s of DEBUFFS) combat.statuses[s] = 0;
        events.push({ t: 'cleanse' });
        break;
      case 'dmgBreak': {
        // Guardbreaker: remove enemy Block, deal damage, gain Block per removed (capped).
        if (target?.alive) {
          const removed = target.block;
          target.block = 0;
          if (removed > 0) events.push({ t: 'shatter', who: target.name, index: combat.enemies.indexOf(target), amount: removed });
          damageEnemy(run, combat, target, a + atk, events, { bypassBlock: true });
          if (removed > 0) gainBlock(run, combat, Math.min(removed, b ?? 6), events);
        }
        break;
      }
      case 'detonateBurn': {
        if (target?.alive) {
          const burn = target.statuses.burn;
          if (burn > 0) {
            target.statuses.burn = 0;
            damageEnemy(run, combat, target, burn * (a ?? 2), events, { raw: true, bypassBlock: true, source: 'burn' });
            events.push({ t: 'detonate', who: target.name, index: combat.enemies.indexOf(target), burn });
          } else damageEnemy(run, combat, target, b ?? 4, events, {});
        }
        break;
      }
      case 'dmgBurn':
        if (target?.alive) damageEnemy(run, combat, target, a + atk + b * target.statuses.burn, events, {});
        break;
      case 'doubleToxin':
        if (target?.alive) { target.statuses.toxin *= 2; events.push({ t: 'status', who: target.name, status: 'toxin', n: target.statuses.toxin, total: target.statuses.toxin }); }
        break;
      case 'siphon': {
        if (target?.alive) {
          const mult = a ?? 1;
          const dealt = damageEnemy(run, combat, target, target.statuses.toxin * mult, events, { raw: true });
          healPlayer(run, dealt, events);
        }
        break;
      }
      case 'power': {
        const base = b ?? (a === 'glow' ? 2 : a === 'mastery' ? 2 : 1);
        const existing = combat.powers.find((p) => p.id === a);
        if (existing) existing.n = (existing.n ?? base) + base;
        else combat.powers.push({ id: a, n: base });
        events.push({ t: 'power', id: a });
        break;
      }
      case 'discard': {
        const count = Math.min(a, combat.hand.length);
        if (count > 0) combat.pending = { kind: 'discard', count, then: fxList.slice(fxList.indexOf(fx) + 1), card, targetIndex, ctx };
        break;
      }
      case 'exhaustChoose': {
        if (combat.hand.length > 0) combat.pending = { kind: 'exhaust', count: 1, then: fxList.slice(fxList.indexOf(fx) + 1), card, targetIndex, ctx };
        break;
      }
      default: break;
    }
    if (combat.pending) break;
  }
}

/** Energy this card would actually cost right now (Dawn Lantern makes the
 * first card of each combat free; an X card then counts as X = 3). */
export function effectiveCost(run, combat, instance) {
  const def = effectiveCard(instance);
  if (hasRelic(run, 'dawn_lantern') && combat && !combat.firstCardFreeUsed) return 0;
  return def.cost === 'X' ? 0 : def.cost;
}

export function canPlay(run, combat, instance) {
  const def = effectiveCard(instance);
  if (combat.over || combat.pending) return false;
  if (def.type === 'curse') return false;
  return combat.energy >= effectiveCost(run, combat, instance);
}

export function playCard(run, handIndex, targetIndex = null) {
  const combat = run.combat;
  const events = [];
  const instance = combat.hand[handIndex];
  if (!instance || !canPlay(run, combat, instance)) return events;
  const def = effectiveCard(instance);
  const ctx = { cardsPlayedBefore: combat.cardsPlayed, xValue: 0 };
  const freeFirst = hasRelic(run, 'dawn_lantern') && !combat.firstCardFreeUsed;
  if (freeFirst) {
    combat.firstCardFreeUsed = true;
    events.push({ t: 'freeFirst', cardId: instance.id });
    if (def.cost === 'X') ctx.xValue = 3;
  } else if (def.cost === 'X') { ctx.xValue = combat.energy; combat.energy = 0; }
  else combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.combo++;
  run.stats.maxCombo = Math.max(run.stats.maxCombo, combat.combo);
  record(run, { a: 'playCard', card: instance.id, up: !!instance.upgraded, target: targetIndex, turn: combat.turn, combo: combat.combo });
  events.push({ t: 'play', cardId: instance.id, uid: instance.uid, type: def.type, combo: combat.combo });
  if (hasRelic(run, 'abyssal_drum') && combat.combo % 3 === 0) {
    combat.energy += 1;
    events.push({ t: 'drum', energy: combat.energy, combo: combat.combo });
  }
  // Flow: alternating types builds the current.
  if (combat.lastType && combat.lastType !== def.type) gainFlow(run, combat, 1, events);
  combat.lastType = def.type;
  combat.cardsPlayed++;
  run.stats.cardsPlayed++;
  ctx.cardsPlayedBefore = combat.cardsPlayed - 1;
  applyFx(run, combat, instance, def.fx, targetIndex, events, ctx);
  // Flow bonus: spend Flow for the printed extra effect.
  if (def.flowCost && combat.flow >= def.flowCost && !combat.pending && !combat.over) {
    combat.flow -= def.flowCost;
    events.push({ t: 'flowSpend', flow: combat.flow });
    applyFx(run, combat, instance, def.flowFx ?? [], targetIndex, events, ctx);
  }
  // Echo Chamber replays the first Attack of the turn.
  const echo = combat.powers.find((p) => p.id === 'echo');
  if (echo && def.type === 'attack' && !combat.firstAttackDone && !combat.pending && !combat.over) {
    events.push({ t: 'echo', cardId: instance.id });
    applyFx(run, combat, instance, def.fx, targetIndex, events, ctx);
  }
  if (def.type === 'attack') combat.firstAttackDone = true;
  if (def.exhaust || def.type === 'power') combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  combat.events.push(...events);
  return events;
}

export function resolvePending(run, uids) {
  const combat = run.combat;
  const events = [];
  if (!combat?.pending) return events;
  const pending = combat.pending;
  combat.pending = null;
  const chosen = combat.hand.filter((c) => uids.includes(c.uid)).slice(0, pending.count);
  for (const card of chosen) {
    combat.hand.splice(combat.hand.indexOf(card), 1);
    if (pending.kind === 'exhaust') {
      combat.exhaustPile.push(card);
      events.push({ t: 'exhaust', cardId: card.id, uid: card.uid });
    } else {
      combat.discardPile.push(card);
      events.push({ t: 'discard', cardId: card.id, uid: card.uid });
      const living = combat.powers.find((p) => p.id === 'livingink');
      if (living) for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'toxin', 2, events);
    }
  }
  if (pending.then?.length) applyFx(run, combat, pending.card, pending.then, pending.targetIndex, events, pending.ctx);
  combat.events.push(...events);
  return events;
}

export function usePotion(run, slot, targetIndex = null) {
  const combat = run.combat;
  const events = [];
  const id = run.potions[slot];
  if (!id || !combat || combat.over) return events;
  run.potions[slot] = null;
  run.stats.potionsUsed++;
  record(run, { a: 'usePotion', id, target: targetIndex });
  events.push({ t: 'potion', id });
  switch (id) {
    case 'healing_draught': healPlayer(run, 12, events); break;
    case 'energy_tonic': combat.energy += 2; events.push({ t: 'energy', energy: combat.energy }); break;
    case 'block_brew': gainBlock(run, combat, 12, events); break;
    case 'might_elixir': applyStatus(run, combat, 'player', 'might', 2, events); break;
    case 'toxin_bomb': for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'toxin', 8, events); break;
    case 'swift_current': drawCards(run, combat, 3, events); break;
    case 'fire_flask': {
      const target = combat.enemies[targetIndex] ?? aliveEnemies(combat)[0];
      if (target) damageEnemy(run, combat, target, 15, events, { raw: true });
      break;
    }
    case 'regen_serum': applyStatus(run, combat, 'player', 'regen', 3, events); break;
    case 'surge_flask': gainFlow(run, combat, 2, events); drawCards(run, combat, 1, events); break;
    case 'hex_vial': for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'vulnerable', 2, events); break;
    case 'cinder_flask': for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'burn', 6, events); break;
    case 'shatter_tonic': for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, 'shatter', 2, events); drawCards(run, combat, 1, events); break;
    case 'eclipse_draught': shiftEclipse(run, combat, events); drawCards(run, combat, 1, events); break;
    case 'corona_flask': for (const e of aliveEnemies(combat)) { applyStatus(run, combat, e, 'burn', 4, events); applyStatus(run, combat, e, 'toxin', 2, events); } break;
    case 'forecast_tonic': gainBlock(run, combat, Math.min(20, forecastDamage(run, combat).total), events); break;
    default: break;
  }
  combat.events.push(...events);
  return events;
}

function decayStatuses(statuses) {
  for (const s of ['vulnerable', 'weak', 'frail']) {
    if (statuses[s] > 0) statuses[s]--;
  }
}

export function endTurn(run) {
  const combat = run.combat;
  const events = [];
  if (!combat || combat.over || combat.pending) return events;
  // End of player turn: discard hand (Retain stays, Ethereal exhausts).
  const kept = [];
  for (const card of combat.hand) {
    const def = effectiveCard(card);
    if (def.ethereal) { combat.exhaustPile.push(card); events.push({ t: 'exhaust', cardId: card.id, uid: card.uid }); }
    else if (def.retain) kept.push(card);
    else combat.discardPile.push(card);
  }
  combat.hand = kept;
  decayStatuses(combat.statuses);
  record(run, { a: 'endTurn', turn: combat.turn });
  events.push({ t: 'enemyTurn' });
  // Enemy phase.
  for (const enemy of combat.enemies) {
    if (combat.over) break;
    if (!enemy.alive) continue;
    // Burn melts Block before it fades, then ticks (v3). Block otherwise
    // clears at the enemy's own turn as before.
    tickBurnEnemy(run, combat, enemy, events);
    if (!enemy.alive) continue;
    enemy.block = 0;
    if (enemy.statuses.toxin > 0) {
      damageEnemy(run, combat, enemy, toxinTickDamage(combat, enemy.statuses.toxin, combat.turn), events, { raw: true, bypassBlock: true, noSpines: true });
      enemy.statuses.toxin--;
      if (!enemy.alive) continue;
    }
    if (enemy.statuses.regen > 0) {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.statuses.regen);
      enemy.statuses.regen--;
    }
    const move = enemy.intent;
    events.push({ t: 'enemyAct', who: enemy.name, index: combat.enemies.indexOf(enemy), move: move.kind, label: move.label });
    switch (move.kind) {
      case 'attack':
        for (let h = 0; h < (move.hits ?? 1); h++) {
          if (combat.over || !enemy.alive) break;
          damagePlayer(run, combat, move.dmg, events, { attacker: enemy });
        }
        break;
      case 'defend':
        enemy.block += move.block;
        events.push({ t: 'block', who: enemy.name, amount: move.block, total: enemy.block });
        break;
      case 'buff':
        if (move.all) for (const e of aliveEnemies(combat)) applyStatus(run, combat, e, move.status, move.n, events);
        else applyStatus(run, combat, enemy, move.status, move.n, events);
        break;
      case 'debuff':
        applyStatus(run, combat, 'player', move.status, move.n, events);
        break;
      case 'summon':
        if (aliveEnemies(combat).length < 4) {
          const summoned = makeEnemy(move.summon, run.rng, run.floor, run.ascension, run.loop ?? 0);
          combat.enemies.push(summoned);
          events.push({ t: 'summon', who: summoned.name, index: combat.enemies.length - 1 });
        }
        break;
      case 'charge':
        enemy.pendingMove = move.then;
        events.push({ t: 'charge', who: enemy.name });
        break;
      default: break;
    }
    decayStatuses(enemy.statuses);
    if (enemy.alive) enemy.intent = rollIntent(enemy, run.rng);
  }
  if (!combat.over) startPlayerTurn(run, combat, events);
  combat.events.push(...events);
  return events;
}

// ---- rewards, shop, rest, events -------------------------------------------

export function rollCardRewards(run, elite = false) {
  const pool = rewardPool(run.heroId);
  const weights = elite ? ELITE_RARITY_WEIGHTS : RARITY_WEIGHTS;
  const count = hasRelic(run, 'lucky_shell') ? 4 : 3;
  const choices = [];
  let guard = 0;
  while (choices.length < count && guard++ < 60) {
    const rarity = run.rng.weighted(weights);
    const candidates = pool.filter((id) => CARDS[id].rarity === rarity && !choices.includes(id));
    if (candidates.length) choices.push(run.rng.pick(candidates));
  }
  return choices;
}

export function combatRewards(run) {
  const combat = run.combat;
  const elite = combat.kind === 'elite';
  const boss = combat.kind === 'boss';
  const actBoss = combat.kind === 'actboss';
  let gold = boss ? 150 : actBoss ? run.rng.int(80, 100) : elite ? run.rng.int(35, 55) : run.rng.int(14, 26) + run.floor;
  gold = Math.round(gold * (1 + 0.1 * run.ascension + 0.2 * (run.loop ?? 0)));
  if (hasRelic(run, 'pearl_purse')) gold = Math.round(gold * 1.25);
  if (elite && hasRelic(run, 'gilded_compass')) gold += 40;
  if (actBoss && hasRelic(run, 'crown_seal')) gold += 30;
  run.gold += gold;
  run.stats.goldEarned += gold;
  const rewards = { gold, cards: boss ? [] : rollCardRewards(run, elite || actBoss), relic: null, potion: null, boss, actBoss };
  if (elite || actBoss) rewards.relic = randomRelic(run);
  if (run.rng.chance(0.4) && run.potions.includes(null)) rewards.potion = randomPotion(run);
  if (actBoss) {
    // An act boss pays in recovery too: the next act starts harder.
    healPlayer(run, Math.round(run.maxHp * 0.25) + (hasRelic(run, 'crown_seal') ? 15 : 0), []);
    rewards.healed = true;
  }
  run.rewards = rewards;
  run.screen = boss ? 'victory' : 'reward';
  if (boss) { run.victory = true; run.over = true; run.endlessAvailable = true; }
  return rewards;
}

/** Endless: after the crown, dive again on a fresh map with hardier foes. */
export function continueEndless(run) {
  if (!run.victory) return false;
  run.loop = (run.loop ?? 0) + 1;
  run.victory = false;
  run.over = false;
  run.endlessAvailable = false;
  run.combat = null;
  run.rewards = null;
  run.map = generateMap(run.rng);
  run.floor = 0;
  run.screen = 'map';
  healPlayer(run, Math.round(run.maxHp * 0.5), []);
  record(run, { a: 'continueEndless', loop: run.loop });
  log(run, `Endless loop ${run.loop}: the deep hardens and the descent begins again.`);
  return true;
}

export const SKIP_REWARD_GOLD = 15;

export function claimRewardCard(run, cardId) {
  if (cardId) {
    run.deck.push(makeCardInstance(cardId));
    log(run, `Added ${CARDS[cardId].name} to the deck.`);
  } else if (run.rewards) {
    // Skipping the card draft pays out in Pearls instead.
    run.gold += SKIP_REWARD_GOLD;
    run.stats.goldEarned += SKIP_REWARD_GOLD;
    log(run, `Skipped the card draft for ${SKIP_REWARD_GOLD} Pearls.`);
  }
  if (run.rewards?.relic) gainRelic(run, run.rewards.relic);
  if (run.rewards?.potion) gainPotion(run, run.rewards.potion);
  run.rewards = null;
  run.combat = null;
  run.screen = 'map';
}

function price(run, base) {
  return Math.round(base * (hasRelic(run, 'merchants_token') ? 0.8 : 1));
}

export function openShop(run) {
  const pool = rewardPool(run.heroId);
  const cards = run.rng.shuffle(pool).slice(0, 4).map((id) => ({
    kind: 'card', id, price: price(run, CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55), sold: false,
  }));
  const relics = [];
  for (let i = 0; i < 2; i++) {
    const id = randomRelic(run);
    if (id && !relics.some((r) => r.id === id)) relics.push({ kind: 'relic', id, price: price(run, 165), sold: false });
  }
  const potions = [0, 1].map(() => ({ kind: 'potion', id: randomPotion(run), price: price(run, 50), sold: false }));
  run.shop = { items: [...cards, ...relics, ...potions], removePrice: price(run, 75 + run.removeCount * 25) };
  run.screen = 'shop';
  return run.shop;
}

export function shopBuy(run, itemIndex) {
  const item = run.shop.items[itemIndex];
  if (!item || item.sold || run.gold < item.price) return false;
  if (item.kind === 'potion' && !run.potions.includes(null)) return false;
  run.gold -= item.price;
  item.sold = true;
  if (item.kind === 'card') run.deck.push(makeCardInstance(item.id));
  if (item.kind === 'relic') gainRelic(run, item.id);
  if (item.kind === 'potion') gainPotion(run, item.id);
  return true;
}

export function shopRemoveCard(run, uid) {
  if (run.gold < run.shop.removePrice) return false;
  const idx = run.deck.findIndex((c) => c.uid === uid);
  if (idx === -1) return false;
  run.gold -= run.shop.removePrice;
  run.deck.splice(idx, 1);
  run.removeCount++;
  run.shop.removePrice = price(run, 75 + run.removeCount * 25);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = 'map';
}

export function restAction(run, action, cardUid = null) {
  record(run, { a: 'rest', action, cardUid });
  if (hasRelic(run, 'gilded_compass')) { run.gold += 10; run.stats.goldEarned += 10; }
  if (action === 'heal') {
    healPlayer(run, Math.round(run.maxHp * 0.3), []);
  } else if (action === 'smith' && cardUid != null) {
    const card = run.deck.find((c) => c.uid === cardUid);
    if (card && !card.upgraded) card.upgraded = true;
  } else if (action === 'meditate') {
    run.maxHp += 4;
    run.hp += 4;
  }
  run.screen = 'map';
}

export function openEvent(run) {
  run.event = run.rng.pick(EVENTS);
  run.screen = 'event';
  return run.event;
}

export function eventChoice(run, choiceIndex, cardUid = null) {
  const event = run.event;
  const choice = event.choices[choiceIndex];
  const events = [];
  const result = { text: 'You move on into the dark.' };
  switch (event.id) {
    case 'shrine':
      if (choiceIndex === 0) { healPlayer(run, 12, events); result.text = 'Warmth spreads through your suit. Healed 12 HP.'; }
      if (choiceIndex === 1 && run.gold >= 40) { run.gold -= 40; const r = randomRelic(run); if (r) { gainRelic(run, r, events); result.text = `The shrine accepts. Gained ${RELICS[r].name}.`; } }
      break;
    case 'vault':
      if (choiceIndex === 0) { run.gold += 90; run.stats.goldEarned += 90; run.hp = Math.max(1, run.hp - 8); result.text = 'The door screams open. +90 Pearls, -8 HP.'; }
      if (choiceIndex === 1) {
        if (run.rng.chance(0.5)) { const r = randomRelic(run); if (r) { gainRelic(run, r, events); result.text = `Click. Gained ${RELICS[r].name}.`; } }
        else { run.deck.push(makeCardInstance('silt')); result.text = 'The lock spits silt into your pack. A Silt curse joins your deck.'; }
      }
      break;
    case 'merchant_ghost':
      if (choiceIndex === 0 && run.gold >= 60) { run.gold -= 60; const r = randomRelic(run); if (r) { gainRelic(run, r, events); result.text = `The box held ${RELICS[r].name}.`; } }
      if (choiceIndex === 1 && cardUid != null) {
        const idx = run.deck.findIndex((c) => c.uid === cardUid);
        if (idx !== -1) { run.deck.splice(idx, 1); gainPotion(run, randomPotion(run)); result.text = 'The merchant pockets your memory and hands you a potion.'; }
      }
      break;
    case 'spring':
      if (choiceIndex === 0) { healPlayer(run, Math.round(run.maxHp * 0.3), events); result.text = 'The water tastes like rain. Healed.'; }
      if (choiceIndex === 1) { gainPotion(run, randomPotion(run)); result.text = 'You fill a flask with spring water.'; }
      if (choiceIndex === 2) { run.maxHp += 6; run.hp = Math.max(1, run.hp - 6); result.text = 'The source scalds and strengthens you. +6 Max HP, -6 HP.'; }
      break;
    case 'forge':
      if (choiceIndex === 0 && cardUid != null) {
        const card = run.deck.find((c) => c.uid === cardUid);
        if (card) { card.upgraded = true; result.text = `${CARDS[card.id].name} reforged and upgraded.`; }
      }
      if (choiceIndex === 1) {
        const candidates = run.rng.shuffle(run.deck.filter((c) => !c.upgraded)).slice(0, 2);
        for (const c of candidates) c.upgraded = true;
        run.hp = Math.max(1, run.hp - 5);
        result.text = `Two cards upgraded. The heat costs 5 HP.`;
      }
      break;
    case 'siren':
      if (choiceIndex === 0) {
        const rares = rewardPool(run.heroId).filter((id) => CARDS[id].rarity === 'rare');
        const card = run.rng.pick(rares);
        run.deck.push(makeCardInstance(card));
        run.hp = Math.max(1, run.hp - 8);
        result.text = `Her song settles into your deck: ${CARDS[card].name}. -8 HP.`;
      }
      if (choiceIndex === 1) {
        gainPotion(run, randomPotion(run));
        gainPotion(run, randomPotion(run));
        run.deck.push(makeCardInstance('silt'));
        result.text = 'Two potions, and a little silt in your pack.';
      }
      break;
    default: break;
  }
  result.events = events;
  run.event = null;
  run.screen = 'map';
  return result;
}

export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return null;
  const available = availableNodes(run.map).some((n) => n.id === nodeId);
  if (!available) return null;
  run.map.currentId = nodeId;
  node.visited = true;
  run.floor = node.floor;
  record(run, { a: 'enterNode', nodeId, type: node.type, floor: node.floor });
  log(run, `Floor ${node.floor}: ${node.type}`);
  switch (node.type) {
    case 'battle': return startCombat(run, 'battle');
    case 'elite': return startCombat(run, 'elite');
    case 'actboss': return startCombat(run, 'actboss');
    case 'boss': return startCombat(run, 'boss');
    case 'shop': return openShop(run);
    case 'rest': run.screen = 'rest'; return run;
    case 'event': return openEvent(run);
    case 'treasure': {
      const relic = randomRelic(run);
      const gold = run.rng.int(30, 60);
      run.gold += gold;
      run.stats.goldEarned += gold;
      if (relic) gainRelic(run, relic);
      run.treasure = { relic, gold };
      run.screen = 'treasure';
      return run;
    }
    default: return run;
  }
}

export function leaveTreasure(run) {
  run.treasure = null;
  run.screen = 'map';
}

/** The deck grouped for the deck viewer: attacks, skills, powers, curses,
 * each group sorted by rarity then name, with per-card counts. */
export function deckGrouped(run) {
  const groups = { attack: [], skill: [], power: [], curse: [] };
  const byKey = new Map();
  for (const card of run.deck) {
    const key = card.id + (card.upgraded ? '+' : '');
    if (!byKey.has(key)) byKey.set(key, { card, count: 0 });
    byKey.get(key).count++;
  }
  const rarityRank = { rare: 0, uncommon: 1, common: 2, starter: 3, curse: 4 };
  for (const { card, count } of byKey.values()) {
    const def = effectiveCard(card);
    (groups[def.type] ?? groups.skill).push({ card, count, def });
  }
  for (const list of Object.values(groups)) {
    list.sort((a, b) => (rarityRank[a.def.rarity] - rarityRank[b.def.rarity]) || a.def.name.localeCompare(b.def.name));
  }
  return groups;
}

export function deckSummary(run) {
  const counts = {};
  for (const card of run.deck) {
    const key = card.id + (card.upgraded ? '+' : '');
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
