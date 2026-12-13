// Enemy roster for GLOOMCARDS (29 foes: 22 regulars, 5 elites, 2 act bosses, the final boss). Each enemy is a small move table: the engine
// rolls the next intent from it (never the same move three times running),
// and the intent is shown to the player before it lands, so every turn is a
// planning problem. Move kinds: attack, defend, buff, debuff, summon, charge.

export const ENEMIES = {
  lantern_eel: {
    name: 'Lantern Eel', hp: [26, 33], art: 'eel', hue: 190,
    moves: [
      { kind: 'attack', dmg: 6, hits: 1, weight: 5, label: 'Snap' },
      { kind: 'attack', dmg: 3, hits: 2, weight: 3, label: 'Double Snap' },
      { kind: 'debuff', status: 'vulnerable', n: 1, weight: 2, label: 'Dazzle' },
    ],
  },
  reefback_crab: {
    name: 'Reefback Crab', hp: [38, 46], art: 'crab', hue: 12,
    moves: [
      { kind: 'attack', dmg: 8, hits: 1, weight: 5, label: 'Claw' },
      { kind: 'defend', block: 10, weight: 3, label: 'Shell Up' },
      { kind: 'attack', dmg: 3, hits: 2, weight: 2, label: 'Pinch Pinch' },
    ],
  },
  glass_jelly: {
    name: 'Glass Jelly', hp: [20, 26], art: 'jelly', hue: 300,
    moves: [
      { kind: 'debuff', status: 'weak', n: 1, weight: 4, label: 'Numbing Sting' },
      { kind: 'attack', dmg: 5, hits: 1, weight: 4, label: 'Drift Slap' },
      { kind: 'defend', block: 6, weight: 2, label: 'Pulse Away' },
    ],
  },
  lantern_angler: {
    name: 'Lantern Angler', hp: [34, 42], art: 'angler', hue: 45,
    moves: [
      { kind: 'debuff', status: 'vulnerable', n: 2, weight: 3, label: 'Hypnotic Lure' },
      { kind: 'attack', dmg: 11, hits: 1, weight: 5, label: 'Chomp' },
      { kind: 'attack', dmg: 6, hits: 1, weight: 2, label: 'Nibble' },
    ],
  },
  spine_urchin: {
    name: 'Spine Urchin', hp: [28, 35], art: 'urchin', hue: 265,
    moves: [
      { kind: 'buff', status: 'spines', n: 3, weight: 3, label: 'Bristle' },
      { kind: 'attack', dmg: 7, hits: 1, weight: 5, label: 'Roll' },
      { kind: 'defend', block: 8, weight: 2, label: 'Curl' },
    ],
  },
  veil_squid: {
    name: 'Veil Squid', hp: [31, 39], art: 'squid', hue: 330,
    moves: [
      { kind: 'attack', dmg: 5, hits: 2, weight: 5, label: 'Tentacle Lash' },
      { kind: 'debuff', status: 'frail', n: 1, weight: 2, label: 'Ink Veil' },
      { kind: 'attack', dmg: 9, hits: 1, weight: 3, label: 'Beak' },
    ],
  },
  rift_moray: {
    name: 'Rift Moray', hp: [42, 50], art: 'moray', hue: 150,
    moves: [
      { kind: 'attack', dmg: 8, hits: 1, weight: 5, label: 'Bite' },
      { kind: 'charge', weight: 2, label: 'Coiling...', then: { kind: 'attack', dmg: 19, hits: 1, label: 'Crush' } },
      { kind: 'defend', block: 7, weight: 2, label: 'Slip Back' },
    ],
  },
  drowned_acolyte: {
    name: 'Drowned Acolyte', hp: [36, 44], art: 'acolyte', hue: 210,
    moves: [
      { kind: 'buff', status: 'might', n: 1, all: true, weight: 3, label: 'Chant' },
      { kind: 'attack', dmg: 9, hits: 1, weight: 5, label: 'Smite' },
      { kind: 'debuff', status: 'weak', n: 1, weight: 2, label: 'Curse' },
    ],
  },
  needle_ray: {
    name: 'Needle Ray', hp: [30, 38], art: 'ray', hue: 175,
    moves: [
      { kind: 'attack', dmg: 3, hits: 3, weight: 5, label: 'Needle Flurry' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 3, label: 'Twin Barbs' },
      { kind: 'debuff', status: 'frail', n: 1, weight: 2, label: 'Raking Pass' },
    ],
  },
  barnacle_brute: {
    name: 'Barnacle Brute', hp: [52, 62], art: 'golem', hue: 95,
    moves: [
      { kind: 'buff', status: 'might', n: 2, weight: 3, label: 'Flex Barnacles' },
      { kind: 'attack', dmg: 13, hits: 1, weight: 5, label: 'Wrecking Fist' },
      { kind: 'buff', status: 'spines', n: 3, weight: 2, label: 'Grow Spines' },
      { kind: 'defend', block: 12, weight: 2, label: 'Root Down' },
    ],
  },
  choir_medusa: {
    name: 'Choir Medusa', hp: [40, 48], art: 'medusa', hue: 315,
    moves: [
      { kind: 'summon', summon: 'glass_jelly', weight: 3, label: 'Sing the Brood Awake' },
      { kind: 'debuff', status: 'weak', n: 2, weight: 3, label: 'Dirge of Weakness' },
      { kind: 'buff', status: 'might', n: 1, all: true, weight: 2, label: 'Choir Crescendo' },
      { kind: 'attack', dmg: 10, hits: 1, weight: 4, label: 'Bell Toll' },
    ],
  },
  hammerhead_warden: {
    name: 'Hammerhead Warden', hp: [92, 104], art: 'shark', hue: 200, elite: true,
    moves: [
      { kind: 'attack', dmg: 14, hits: 1, weight: 4, label: 'Ram' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 3, label: 'Frenzy' },
      { kind: 'defend', block: 14, weight: 2, label: 'Guard the Gate' },
      { kind: 'buff', status: 'might', n: 1, weight: 1, label: 'Blood Scent' },
    ],
  },
  broodmother: {
    name: 'The Broodmother', hp: [104, 118], art: 'jelly', hue: 285, elite: true,
    moves: [
      { kind: 'summon', summon: 'glass_jelly', weight: 3, label: 'Spawn Brood' },
      { kind: 'attack', dmg: 12, hits: 1, weight: 4, label: 'Lash' },
      { kind: 'debuff', status: 'weak', n: 2, weight: 2, label: 'Numbing Cloud' },
      { kind: 'defend', block: 12, weight: 2, label: 'Regenerate Veil' },
    ],
  },
  gilded_mimic: {
    name: 'Gilded Mimic', hp: [80, 92], art: 'mimic', hue: 40, elite: true,
    moves: [
      { kind: 'attack', dmg: 12, hits: 1, weight: 5, label: 'Snap Shut' },
      { kind: 'attack', dmg: 4, hits: 3, weight: 3, label: 'Coin Barrage' },
      { kind: 'defend', block: 10, weight: 2, label: 'Lid Down' },
    ],
  },
  cinder_angler: {
    name: 'Cinder Angler', hp: [36, 44], art: 'angler', hue: 18,
    moves: [
      { kind: 'debuff', status: 'burn', n: 3, weight: 3, label: 'Cinder Lure' },
      { kind: 'attack', dmg: 10, hits: 1, weight: 5, label: 'Ember Chomp' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2, label: 'Searing Nibble' },
    ],
  },
  prism_wraith: {
    name: 'Prism Wraith', hp: [34, 42], art: 'squid', hue: 265,
    moves: [
      { kind: 'buff', status: 'artifact', n: 1, weight: 2, label: 'Refract' },
      { kind: 'defend', block: 11, weight: 3, label: 'Glass Veil' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 4, label: 'Prism Lash' },
      { kind: 'debuff', status: 'shatter', n: 1, weight: 1, label: 'Crack the Hull' },
    ],
  },
  cinder_warden: {
    name: 'Cinder Warden', hp: [98, 110], art: 'golem', hue: 22, elite: true,
    moves: [
      { kind: 'attack', dmg: 13, hits: 1, weight: 4, label: 'Forge Fist' },
      { kind: 'debuff', status: 'burn', n: 4, weight: 2, label: 'Brand' },
      { kind: 'charge', weight: 2, label: 'Stoking the Furnace...', then: { kind: 'attack', dmg: 22, hits: 1, label: 'Furnace Slam' } },
      { kind: 'defend', block: 14, weight: 2, label: 'Slag Wall' },
    ],
    enrageMoves: [
      { kind: 'attack', dmg: 16, hits: 1, weight: 4, label: 'Forge Fist' },
      { kind: 'debuff', status: 'burn', n: 5, weight: 3, label: 'Brand' },
      { kind: 'charge', weight: 3, label: 'Stoking the Furnace...', then: { kind: 'attack', dmg: 26, hits: 1, label: 'Furnace Slam' } },
    ],
  },
  // ---- v4: Eclipse-tide foes, a new elite, and the two act bosses -----------
  silt_shambler: {
    name: 'Silt Shambler', hp: [24, 31], art: 'golem', hue: 80,
    moves: [
      { kind: 'attack', dmg: 6, hits: 1, weight: 5, label: 'Mud Slam' },
      { kind: 'debuff', status: 'frail', n: 1, weight: 2, label: 'Silt Spray' },
      { kind: 'defend', block: 7, weight: 2, label: 'Settle' },
    ],
  },
  coral_lancer: {
    name: 'Coral Lancer', hp: [30, 38], art: 'ray', hue: 350,
    moves: [
      { kind: 'attack', dmg: 8, hits: 1, weight: 5, label: 'Coral Lance' },
      { kind: 'buff', status: 'might', n: 1, weight: 2, label: 'Sharpen Coral' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 3, label: 'Twin Lances' },
    ],
  },
  gloam_ray: {
    name: 'Gloam Ray', hp: [32, 40], art: 'ray', hue: 255,
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, weight: 5, label: 'Gloam Barbs' },
      { kind: 'debuff', status: 'burn', n: 2, weight: 2, label: 'Umbral Sting' },
      { kind: 'attack', dmg: 10, hits: 1, weight: 3, label: 'Eclipse Dive' },
    ],
  },
  tide_witch: {
    name: 'Tide Witch', hp: [34, 42], art: 'acolyte', hue: 180,
    moves: [
      { kind: 'buff', status: 'might', n: 1, all: true, weight: 3, label: 'Tide Blessing' },
      { kind: 'debuff', status: 'weak', n: 1, weight: 3, label: 'Ebb Curse' },
      { kind: 'attack', dmg: 9, hits: 1, weight: 4, label: 'Hex Bolt' },
    ],
  },
  prism_crab: {
    name: 'Prism Crab', hp: [44, 54], art: 'crab', hue: 275,
    moves: [
      { kind: 'defend', block: 13, weight: 3, label: 'Prism Shell' },
      { kind: 'attack', dmg: 11, hits: 1, weight: 5, label: 'Refracted Claw' },
      { kind: 'debuff', status: 'shatter', n: 1, weight: 2, label: 'Crack Hull' },
      { kind: 'buff', status: 'artifact', n: 1, weight: 1, label: 'Polish Prism' },
    ],
  },
  void_eel: {
    name: 'Void Eel', hp: [38, 47], art: 'eel', hue: 290,
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, weight: 5, label: 'Void Flurry' },
      { kind: 'charge', weight: 2, label: 'Coiling in the Dark...', then: { kind: 'attack', dmg: 20, hits: 1, label: 'Void Crush' } },
      { kind: 'debuff', status: 'vulnerable', n: 1, weight: 2, label: 'Gloam Glare' },
    ],
  },
  crown_jelly: {
    name: 'Crown Jelly', hp: [42, 50], art: 'medusa', hue: 45,
    moves: [
      { kind: 'summon', summon: 'glass_jelly', weight: 3, label: 'Crown the Brood' },
      { kind: 'attack', dmg: 10, hits: 1, weight: 4, label: 'Regal Sting' },
      { kind: 'buff', status: 'regen', n: 2, weight: 2, label: 'Gilded Pulse' },
    ],
  },
  forge_golem: {
    name: 'Forge Golem', hp: [54, 64], art: 'golem', hue: 28,
    moves: [
      { kind: 'attack', dmg: 13, hits: 1, weight: 5, label: 'Forge Hammer' },
      { kind: 'debuff', status: 'burn', n: 3, weight: 3, label: 'Ember Brand' },
      { kind: 'defend', block: 11, weight: 2, label: 'Slag Guard' },
      { kind: 'buff', status: 'spines', n: 2, weight: 1, label: 'Molten Spines' },
    ],
  },
  eclipse_warden: {
    name: 'Eclipse Warden', hp: [104, 116], art: 'sovereign', hue: 260, elite: true,
    moves: [
      { kind: 'attack', dmg: 12, hits: 1, weight: 4, label: 'Umbral Blade' },
      { kind: 'debuff', status: 'burn', n: 3, weight: 2, label: 'Corona Brand' },
      { kind: 'charge', weight: 2, label: 'Raising the Eclipse...', then: { kind: 'attack', dmg: 24, hits: 1, label: 'Eclipse Slam' } },
      { kind: 'defend', block: 14, weight: 2, label: 'Umbra Veil' },
      { kind: 'debuff', status: 'shatter', n: 1, weight: 1, label: 'Shatter the Hull' },
    ],
    enrageMoves: [
      { kind: 'attack', dmg: 15, hits: 1, weight: 4, label: 'Umbral Blade' },
      { kind: 'debuff', status: 'burn', n: 4, weight: 3, label: 'Corona Brand' },
      { kind: 'charge', weight: 3, label: 'Raising the Eclipse...', then: { kind: 'attack', dmg: 28, hits: 1, label: 'Eclipse Slam' } },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Tri-Tide Barrage' },
    ],
  },
  reef_leviathan: {
    name: 'Reef Leviathan', hp: [80, 88], art: 'leviathan', hue: 160, boss: true, actBoss: 1,
    moves: [
      { kind: 'attack', dmg: 11, hits: 1, weight: 4, label: 'Reef Ram' },
      { kind: 'attack', dmg: 4, hits: 3, weight: 3, label: 'Coral Barrage' },
      { kind: 'defend', block: 12, weight: 2, label: 'Reef Guard' },
      { kind: 'charge', weight: 2, label: 'Drawing Breath...', then: { kind: 'attack', dmg: 21, hits: 1, label: 'Tidal Slam' } },
    ],
    enrageMoves: [
      { kind: 'attack', dmg: 14, hits: 1, weight: 4, label: 'Reef Ram' },
      { kind: 'attack', dmg: 5, hits: 3, weight: 3, label: 'Coral Barrage' },
      { kind: 'buff', status: 'might', n: 1, weight: 2, label: 'Leviathan Rage' },
      { kind: 'charge', weight: 3, label: 'Drawing Breath...', then: { kind: 'attack', dmg: 24, hits: 1, label: 'Tidal Slam' } },
    ],
  },
  ink_sovereign: {
    name: 'The Ink Sovereign', hp: [120, 132], art: 'sovereign', hue: 300, boss: true, actBoss: 2, phase2Summon: 'glass_jelly',
    moves: [
      { kind: 'attack', dmg: 13, hits: 1, weight: 4, label: 'Sovereign Stroke' },
      { kind: 'debuff', status: 'burn', n: 3, weight: 2, label: 'Corona Decree' },
      { kind: 'summon', summon: 'glass_jelly', weight: 2, label: 'Ink the Court' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 3, label: 'Ink Barrage' },
      { kind: 'charge', weight: 2, label: 'Sealing the Decree...', then: { kind: 'attack', dmg: 26, hits: 1, label: 'Sovereign Fall' } },
    ],
    enrageMoves: [
      { kind: 'attack', dmg: 16, hits: 1, weight: 4, label: 'Sovereign Stroke' },
      { kind: 'debuff', status: 'shatter', n: 1, weight: 2, label: 'Shatter Decree' },
      { kind: 'debuff', status: 'burn', n: 4, weight: 2, label: 'Corona Decree' },
      { kind: 'attack', dmg: 7, hits: 3, weight: 3, label: 'Ink Barrage' },
      { kind: 'charge', weight: 3, label: 'Sealing the Decree...', then: { kind: 'attack', dmg: 29, hits: 1, label: 'Sovereign Fall' } },
    ],
  },
  drowned_monarch: {
    name: 'The Drowned Monarch', hp: [208, 218], art: 'monarch', hue: 230, boss: true,
    moves: [
      { kind: 'attack', dmg: 12, hits: 1, weight: 4, label: 'Scepter Strike' },
      { kind: 'attack', dmg: 5, hits: 3, weight: 3, label: 'Royal Barrage' },
      { kind: 'debuff', status: 'vulnerable', n: 1, weight: 2, label: 'Royal Decree' },
      { kind: 'charge', weight: 2, label: 'Raising the Crown...', then: { kind: 'attack', dmg: 24, hits: 1, label: 'Crownfall' } },
      { kind: 'summon', summon: 'drowned_acolyte', weight: 1, label: 'Summon Court' },
    ],
    enrageMoves: [
      { kind: 'attack', dmg: 15, hits: 1, weight: 4, label: 'Scepter Strike' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 3, label: 'Royal Barrage' },
      { kind: 'buff', status: 'might', n: 1, weight: 2, label: 'Wrath of the Deep' },
      { kind: 'debuff', status: 'vulnerable', n: 2, weight: 2, label: 'Decree of Ruin' },
      { kind: 'summon', summon: 'drowned_acolyte', weight: 2, label: 'Summon the Court' },
      { kind: 'charge', weight: 3, label: 'Raising the Crown...', then: { kind: 'attack', dmg: 28, hits: 1, label: 'Crownfall' } },
    ],
    phase3Moves: [
      { kind: 'attack', dmg: 17, hits: 1, weight: 4, label: 'Scepter Strike' },
      { kind: 'debuff', status: 'burn', n: 3, weight: 3, label: 'Crownfire' },
      { kind: 'debuff', status: 'shatter', n: 1, weight: 2, label: 'Shatter the Hull' },
      { kind: 'attack', dmg: 7, hits: 3, weight: 3, label: 'Royal Barrage' },
      { kind: 'charge', weight: 3, label: 'Raising the Burning Crown...', then: { kind: 'attack', dmg: 30, hits: 1, label: 'Crownfall' } },
    ],
  },
};

// Encounter tables by depth: early floors teach one enemy at a time, later
// floors mix pairs and trios whose intents must be read together.
export const ENCOUNTERS = {
  early: [
    ['lantern_eel'], ['glass_jelly'], ['reefback_crab'], ['spine_urchin'],
    ['silt_shambler'], ['coral_lancer'],
    ['lantern_eel', 'glass_jelly'], ['silt_shambler', 'glass_jelly'],
  ],
  mid: [
    ['lantern_angler'], ['veil_squid'], ['rift_moray'], ['drowned_acolyte'],
    ['needle_ray'], ['choir_medusa'], ['cinder_angler'], ['prism_wraith'],
    ['gloam_ray'], ['tide_witch'], ['prism_crab'],
    ['reefback_crab', 'glass_jelly'], ['lantern_eel', 'lantern_eel'],
    ['spine_urchin', 'veil_squid'], ['drowned_acolyte', 'glass_jelly'],
    ['needle_ray', 'glass_jelly'], ['cinder_angler', 'glass_jelly'],
    ['gloam_ray', 'glass_jelly'], ['tide_witch', 'silt_shambler'],
    ['coral_lancer', 'needle_ray'],
  ],
  late: [
    ['rift_moray', 'lantern_angler'], ['veil_squid', 'veil_squid'],
    ['drowned_acolyte', 'reefback_crab'], ['lantern_angler', 'spine_urchin'],
    ['glass_jelly', 'glass_jelly', 'lantern_eel'],
    ['rift_moray', 'drowned_acolyte'],
    ['barnacle_brute'], ['barnacle_brute', 'needle_ray'],
    ['choir_medusa', 'lantern_eel'], ['needle_ray', 'veil_squid', 'glass_jelly'],
    ['cinder_angler', 'prism_wraith'], ['prism_wraith', 'barnacle_brute'],
    ['cinder_angler', 'needle_ray', 'glass_jelly'],
    ['void_eel'], ['forge_golem'], ['crown_jelly'],
    ['gloam_ray', 'prism_crab'], ['void_eel', 'tide_witch'],
    ['forge_golem', 'cinder_angler'], ['crown_jelly', 'gloam_ray'],
    ['prism_crab', 'barnacle_brute'],
  ],
  elite: [['hammerhead_warden'], ['broodmother'], ['gilded_mimic'], ['cinder_warden'], ['eclipse_warden']],
  actboss: { 1: [['reef_leviathan']], 2: [['ink_sovereign']] },
  boss: [['drowned_monarch']],
};

export function encounterFor(floor, rng, kind) {
  if (kind === 'boss') return ENCOUNTERS.boss[0].slice();
  if (kind === 'actboss') return ENCOUNTERS.actboss[floor <= 5 ? 1 : 2][0].slice();
  if (kind === 'elite') return rng.pick(ENCOUNTERS.elite).slice();
  // The first two floors are always a single enemy: a fair first lesson in
  // reading intents before pairs start combining them.
  if (floor <= 2) return rng.pick(ENCOUNTERS.early.filter((e) => e.length === 1)).slice();
  const band = floor <= 4 ? 'early' : floor <= 9 ? 'mid' : 'late';
  return rng.pick(ENCOUNTERS[band]).slice();
}

export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return intent.hits > 1 ? `${intent.dmg}×${intent.hits}` : `${intent.dmg}`;
    case 'defend': return 'Block';
    case 'buff': return 'Buff';
    case 'debuff': return intent.status === 'burn' ? `Burn ${intent.n}` : intent.status === 'shatter' ? 'Shatter!' : 'Debuff';
    case 'summon': return 'Summon';
    case 'charge': return 'Charging!';
    default: return '';
  }
}
