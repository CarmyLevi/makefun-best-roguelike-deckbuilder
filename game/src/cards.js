// The card pool for GLOOMCARDS (78 playable cards plus the Silt curse; v3 adds Burn/Shatter lines, v4 adds Eclipse-tide lines).
// Cards are data: a list of ops the engine
// interprets, so balance lives here and rules live in engine.js. Two heroes
// share a common pool and each adds signature cards: Mara the Diver rides
// Flow (alternating card types), Sef the Inkbound stacks Toxin and discards.

export const CARD_TYPES = ['attack', 'skill', 'power'];

export const CARDS = {
  // ---- starter decks -------------------------------------------------------
  harpoon_jab: {
    name: 'Harpoon Jab', hero: 'diver', rarity: 'starter', type: 'attack', cost: 1, target: 'enemy', icon: 'harpoon',
    text: 'Deal 6 damage.', fx: [['dmg', 6]],
    up: { text: 'Deal 9 damage.', fx: [['dmg', 9]] },
  },
  hull_plating: {
    name: 'Hull Plating', hero: 'diver', rarity: 'starter', type: 'skill', cost: 1, target: 'self', icon: 'shield',
    text: 'Gain 5 Block.', fx: [['block', 5]],
    up: { text: 'Gain 8 Block.', fx: [['block', 8]] },
  },
  lantern_flare: {
    name: 'Lantern Flare', hero: 'diver', rarity: 'starter', type: 'skill', cost: 1, target: 'all', icon: 'lantern',
    text: 'Apply 1 Vulnerable to ALL enemies.', fx: [['status', 'vulnerable', 1, 'all']],
    up: { text: 'Apply 2 Vulnerable to ALL enemies.', fx: [['status', 'vulnerable', 2, 'all']] },
  },
  ink_sting: {
    name: 'Ink Sting', hero: 'ink', rarity: 'starter', type: 'attack', cost: 1, target: 'enemy', icon: 'ink',
    text: 'Deal 5 damage. Apply 2 Toxin.', fx: [['dmg', 5], ['status', 'toxin', 2, 'enemy']],
    up: { text: 'Deal 7 damage. Apply 3 Toxin.', fx: [['dmg', 7], ['status', 'toxin', 3, 'enemy']] },
  },
  murk_veil: {
    name: 'Murk Veil', hero: 'ink', rarity: 'starter', type: 'skill', cost: 1, target: 'self', icon: 'veil',
    text: 'Gain 6 Block. Draw 1 card.', fx: [['block', 6], ['draw', 1]],
    up: { text: 'Gain 8 Block. Draw 1 card.', fx: [['block', 8], ['draw', 1]] },
  },
  spill: {
    name: 'Spill', hero: 'ink', rarity: 'starter', type: 'skill', cost: 0, target: 'self', icon: 'drop',
    text: 'Discard 1 card. Draw 2 cards.', fx: [['discard', 1], ['draw', 2]],
    up: { text: 'Discard 1 card. Draw 3 cards.', fx: [['discard', 1], ['draw', 3]] },
  },

  // ---- shared attacks ------------------------------------------------------
  tide_slam: {
    name: 'Tide Slam', hero: 'shared', rarity: 'common', type: 'attack', cost: 2, target: 'enemy', icon: 'wave',
    text: 'Deal 13 damage.', fx: [['dmg', 13]],
    up: { text: 'Deal 18 damage.', fx: [['dmg', 18]] },
  },
  twin_hooks: {
    name: 'Twin Hooks', hero: 'shared', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'hook',
    text: 'Deal 4 damage twice.', fx: [['dmg', 4, 2]],
    up: { text: 'Deal 6 damage twice.', fx: [['dmg', 6, 2]] },
  },
  pressure_wave: {
    name: 'Pressure Wave', hero: 'shared', rarity: 'common', type: 'attack', cost: 1, target: 'all', icon: 'wave',
    text: 'Deal 5 damage to ALL enemies.', fx: [['dmgAll', 5]],
    up: { text: 'Deal 7 damage to ALL enemies.', fx: [['dmgAll', 7]] },
  },
  anchor_drop: {
    name: 'Anchor Drop', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 2, target: 'enemy', icon: 'anchor',
    text: 'Deal 10 damage. Apply 2 Weak.', fx: [['dmg', 10], ['status', 'weak', 2, 'enemy']],
    up: { text: 'Deal 14 damage. Apply 3 Weak.', fx: [['dmg', 14], ['status', 'weak', 3, 'enemy']] },
  },
  riptide: {
    name: 'Riptide', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 1, target: 'enemy', icon: 'swirl',
    text: 'Deal 3 damage. Repeat for each card played this turn.', fx: [['dmgPlayed', 3, 3]],
    up: { text: 'Deal 5 damage. Repeat for each card played this turn.', fx: [['dmgPlayed', 5, 5]] },
  },
  leviathan_bite: {
    name: 'Leviathan Bite', hero: 'shared', rarity: 'rare', type: 'attack', cost: 3, target: 'enemy', icon: 'fang',
    text: 'Deal 26 damage. Exhaust.', exhaust: true, fx: [['dmg', 26]],
    up: { text: 'Deal 34 damage. Exhaust.', fx: [['dmg', 34]] },
  },
  harpoon_volley: {
    name: 'Harpoon Volley', hero: 'shared', rarity: 'rare', type: 'attack', cost: 'X', target: 'all', icon: 'harpoon',
    text: 'Deal 4 damage to ALL enemies X times.', fx: [['dmgAllX', 4]],
    up: { text: 'Deal 6 damage to ALL enemies X times.', fx: [['dmgAllX', 6]] },
  },
  gutting_hook: {
    name: 'Gutting Hook', hero: 'shared', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'hook',
    text: 'Deal 7 damage. If the enemy intends to attack, deal 4 more.', fx: [['dmgIntent', 7, 4]],
    up: { text: 'Deal 9 damage. If the enemy intends to attack, deal 6 more.', fx: [['dmgIntent', 9, 6]] },
  },
  ballast_crush: {
    name: 'Ballast Crush', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 2, target: 'enemy', icon: 'anchor',
    text: 'Deal damage equal to your Block.', fx: [['dmgBlock']],
    up: { cost: 1, text: 'Deal damage equal to your Block.', fx: [['dmgBlock']] },
  },

  // ---- shared skills -------------------------------------------------------
  brace: {
    name: 'Brace for Impact', hero: 'shared', rarity: 'common', type: 'skill', cost: 1, target: 'self', icon: 'shield',
    text: 'Gain 7 Block.', fx: [['block', 7]],
    up: { text: 'Gain 10 Block.', fx: [['block', 10]] },
  },
  deep_breath: {
    name: 'Deep Breath', hero: 'shared', rarity: 'common', type: 'skill', cost: 0, target: 'self', icon: 'bubble',
    text: 'Gain 1 Energy. Exhaust.', exhaust: true, fx: [['energy', 1]],
    up: { text: 'Gain 2 Energy. Exhaust.', fx: [['energy', 2]] },
  },
  chart_course: {
    name: 'Chart a Course', hero: 'shared', rarity: 'common', type: 'skill', cost: 1, target: 'self', icon: 'compass',
    text: 'Draw 2 cards.', fx: [['draw', 2]],
    up: { text: 'Draw 3 cards.', fx: [['draw', 3]] },
  },
  barnacle_wall: {
    name: 'Barnacle Wall', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 2, target: 'self', icon: 'shell',
    text: 'Gain 12 Block. Gain 3 Spines.', fx: [['block', 12], ['status', 'spines', 3, 'self']],
    up: { text: 'Gain 16 Block. Gain 4 Spines.', fx: [['block', 16], ['status', 'spines', 4, 'self']] },
  },
  second_wind: {
    name: 'Second Wind', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'bubble',
    text: 'Heal 6 HP. Exhaust.', exhaust: true, fx: [['heal', 6]],
    up: { text: 'Heal 10 HP. Exhaust.', fx: [['heal', 10]] },
  },
  sonar_ping: {
    name: 'Sonar Ping', hero: 'shared', rarity: 'common', type: 'skill', cost: 0, target: 'all', icon: 'sonar',
    text: 'Apply 1 Weak to ALL enemies.', fx: [['status', 'weak', 1, 'all']],
    up: { text: 'Apply 1 Weak and 1 Vulnerable to ALL enemies.', fx: [['status', 'weak', 1, 'all'], ['status', 'vulnerable', 1, 'all']] },
  },
  salvage: {
    name: 'Salvage', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'pearl',
    text: 'Gain 18 Pearls. Draw 1 card.', fx: [['gold', 18], ['draw', 1]],
    up: { text: 'Gain 28 Pearls. Draw 1 card.', fx: [['gold', 28], ['draw', 1]] },
  },
  iron_skin: {
    name: 'Iron Skin', hero: 'shared', rarity: 'rare', type: 'skill', cost: 2, target: 'self', icon: 'shell',
    text: 'Double your Block.', fx: [['doubleBlock']],
    up: { cost: 1, text: 'Double your Block.', fx: [['doubleBlock']] },
  },
  cleanse: {
    name: 'Clear Water', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'drop',
    text: 'Remove all your debuffs. Gain 4 Block.', fx: [['cleanse'], ['block', 4]],
    up: { cost: 0, text: 'Remove all your debuffs. Gain 4 Block.', fx: [['cleanse'], ['block', 4]] },
  },

  // ---- shared powers -------------------------------------------------------
  bioluminescence: {
    name: 'Bioluminescence', hero: 'shared', rarity: 'uncommon', type: 'power', cost: 1, target: 'self', icon: 'lantern',
    text: 'At the start of your turn, gain 2 Block.', fx: [['power', 'glow']],
    up: { text: 'At the start of your turn, gain 3 Block.', fx: [['power', 'glow', 3]] },
  },
  tidal_engine: {
    name: 'Tidal Engine', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'swirl',
    text: 'Gain 1 extra Energy each turn.', fx: [['power', 'engine']],
    up: { cost: 1, text: 'Gain 1 extra Energy each turn.', fx: [['power', 'engine']] },
  },
  coral_growth: {
    name: 'Coral Growth', hero: 'shared', rarity: 'uncommon', type: 'power', cost: 1, target: 'self', icon: 'coral',
    text: 'Gain 1 Regen.', fx: [['status', 'regen', 1, 'self']],
    up: { text: 'Gain 2 Regen.', fx: [['status', 'regen', 2, 'self']] },
  },
  apex_predator: {
    name: 'Apex Predator', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'fang',
    text: 'Gain 2 Might.', fx: [['status', 'might', 2, 'self']],
    up: { text: 'Gain 3 Might.', fx: [['status', 'might', 3, 'self']] },
  },
  echo_chamber: {
    name: 'Echo Chamber', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'sonar',
    text: 'The first Attack you play each turn is played twice.', fx: [['power', 'echo']],
    up: { cost: 1, text: 'The first Attack you play each turn is played twice.', fx: [['power', 'echo']] },
  },

  // ---- Mara the Diver: Flow -------------------------------------------------
  cross_current: {
    name: 'Cross-Current', hero: 'diver', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'swirl',
    text: 'Deal 5 damage. Flow: deal 5 more.', flowCost: 1, fx: [['dmg', 5]], flowFx: [['dmg', 5]],
    up: { text: 'Deal 7 damage. Flow: deal 7 more.', fx: [['dmg', 7]], flowFx: [['dmg', 7]] },
  },
  undertow: {
    name: 'Undertow', hero: 'diver', rarity: 'common', type: 'skill', cost: 1, target: 'self', icon: 'wave',
    text: 'Gain 4 Block. Flow: draw 2 cards.', flowCost: 1, fx: [['block', 4]], flowFx: [['draw', 2]],
    up: { text: 'Gain 6 Block. Flow: draw 2 cards.', fx: [['block', 6]], flowFx: [['draw', 2]] },
  },
  whirlpool: {
    name: 'Whirlpool', hero: 'diver', rarity: 'uncommon', type: 'attack', cost: 2, target: 'all', icon: 'swirl',
    text: 'Deal 6 damage to ALL. Flow: apply 2 Vulnerable to ALL.', flowCost: 2, fx: [['dmgAll', 6]], flowFx: [['status', 'vulnerable', 2, 'all']],
    up: { text: 'Deal 8 damage to ALL. Flow: apply 2 Vulnerable to ALL.', fx: [['dmgAll', 8]], flowFx: [['status', 'vulnerable', 2, 'all']] },
  },
  perfect_dive: {
    name: 'Perfect Dive', hero: 'diver', rarity: 'rare', type: 'skill', cost: 1, target: 'self', icon: 'compass',
    text: 'Gain Block equal to 4 per Flow. Retain.', retain: true, fx: [['blockFlow', 4]],
    up: { text: 'Gain Block equal to 6 per Flow. Retain.', fx: [['blockFlow', 6]] },
  },
  maelstrom: {
    name: 'Maelstrom', hero: 'diver', rarity: 'rare', type: 'attack', cost: 2, target: 'enemy', icon: 'swirl',
    text: 'Deal 8 damage, plus 4 per Flow.', fx: [['dmgFlow', 8, 4]],
    up: { text: 'Deal 10 damage, plus 5 per Flow.', fx: [['dmgFlow', 10, 5]] },
  },
  slipstream: {
    name: 'Slipstream', hero: 'diver', rarity: 'uncommon', type: 'skill', cost: 0, target: 'self', icon: 'wave',
    text: 'Draw 1 card. Gain 1 Flow.', fx: [['draw', 1], ['flow', 1]],
    up: { text: 'Draw 2 cards. Gain 1 Flow.', fx: [['draw', 2], ['flow', 1]] },
  },
  harpoon_mastery: {
    name: 'Harpoon Mastery', hero: 'diver', rarity: 'uncommon', type: 'power', cost: 1, target: 'self', icon: 'harpoon',
    text: 'Whenever you gain Flow, deal 2 damage to a random enemy.', fx: [['power', 'mastery']],
    up: { text: 'Whenever you gain Flow, deal 3 damage to a random enemy.', fx: [['power', 'mastery', 3]] },
  },

  // ---- Sef the Inkbound: Toxin & discard ------------------------------------
  toxin_lash: {
    name: 'Toxin Lash', hero: 'ink', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'ink',
    text: 'Deal 3 damage. Apply 3 Toxin.', fx: [['dmg', 3], ['status', 'toxin', 3, 'enemy']],
    up: { text: 'Deal 5 damage. Apply 4 Toxin.', fx: [['dmg', 5], ['status', 'toxin', 4, 'enemy']] },
  },
  catalyze: {
    name: 'Catalyze', hero: 'ink', rarity: 'uncommon', type: 'skill', cost: 1, target: 'enemy', icon: 'flask',
    text: 'Double the enemy\'s Toxin.', fx: [['doubleToxin']],
    up: { cost: 0, text: 'Double the enemy\'s Toxin.', fx: [['doubleToxin']] },
  },
  ink_cloud: {
    name: 'Ink Cloud', hero: 'ink', rarity: 'common', type: 'skill', cost: 1, target: 'all', icon: 'ink',
    text: 'Apply 2 Toxin and 1 Weak to ALL enemies.', fx: [['status', 'toxin', 2, 'all'], ['status', 'weak', 1, 'all']],
    up: { text: 'Apply 3 Toxin and 1 Weak to ALL enemies.', fx: [['status', 'toxin', 3, 'all'], ['status', 'weak', 1, 'all']] },
  },
  siphon: {
    name: 'Siphon', hero: 'ink', rarity: 'uncommon', type: 'attack', cost: 1, target: 'enemy', icon: 'drop',
    text: 'Deal damage equal to the enemy\'s Toxin. Heal that much.', fx: [['siphon']],
    up: { text: 'Deal damage equal to twice the enemy\'s Toxin. Heal that much.', fx: [['siphon', 2]] },
  },
  frantic_scribble: {
    name: 'Frantic Scribble', hero: 'ink', rarity: 'common', type: 'skill', cost: 0, target: 'self', icon: 'ink',
    text: 'Discard 2 cards. Draw 3 cards. Exhaust.', exhaust: true, fx: [['discard', 2], ['draw', 3]],
    up: { text: 'Discard 2 cards. Draw 4 cards. Exhaust.', fx: [['discard', 2], ['draw', 4]] },
  },
  living_ink: {
    name: 'Living Ink', hero: 'ink', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'ink',
    text: 'Whenever you discard a card, apply 2 Toxin to ALL enemies.', fx: [['power', 'livingink']],
    up: { cost: 1, text: 'Whenever you discard a card, apply 2 Toxin to ALL enemies.', fx: [['power', 'livingink']] },
  },
  black_tide: {
    name: 'Black Tide', hero: 'ink', rarity: 'rare', type: 'attack', cost: 2, target: 'all', icon: 'wave',
    text: 'Deal 9 damage to ALL. Apply 3 Toxin to ALL.', fx: [['dmgAll', 9], ['status', 'toxin', 3, 'all']],
    up: { text: 'Deal 12 damage to ALL. Apply 4 Toxin to ALL.', fx: [['dmgAll', 12], ['status', 'toxin', 4, 'all']] },
  },
  epiphany: {
    name: 'Epiphany', hero: 'ink', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'bubble',
    text: 'Exhaust a card in your hand. Draw 2 cards.', fx: [['exhaustChoose'], ['draw', 2]],
    up: { text: 'Exhaust a card in your hand. Draw 3 cards.', fx: [['exhaustChoose'], ['draw', 3]] },
  },
  dredge: {
    name: 'Dredge', hero: 'ink', rarity: 'uncommon', type: 'attack', cost: 1, target: 'enemy', icon: 'anchor',
    text: 'Deal 2 damage for each card in your discard pile.', fx: [['dmgDiscard', 2]],
    up: { text: 'Deal 3 damage for each card in your discard pile.', fx: [['dmgDiscard', 3]] },
  },
  tidecaller: {
    name: 'Tidecaller', hero: 'diver', rarity: 'uncommon', type: 'power', cost: 1, target: 'self', icon: 'wave',
    text: 'At the start of your turn, gain 1 Flow.', fx: [['power', 'tidecaller']],
    up: { text: 'At the start of your turn, gain 2 Flow.', fx: [['power', 'tidecaller', 2]] },
  },
  last_light: {
    name: 'Last Light', hero: 'shared', rarity: 'rare', type: 'skill', cost: 2, target: 'self', icon: 'lantern',
    text: 'Gain 8 Block. Draw 2 cards. Gain 1 Energy. Exhaust.', exhaust: true, innate: true,
    fx: [['block', 8], ['draw', 2], ['energy', 1]],
    up: { text: 'Gain 11 Block. Draw 2 cards. Gain 1 Energy. Exhaust.', fx: [['block', 11], ['draw', 2], ['energy', 1]] },
  },

  // ---- deep pool (added for the resubmit push) ------------------------------
  pressure_lance: {
    name: 'Pressure Lance', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 1, target: 'enemy', icon: 'harpoon',
    text: 'Deal 8 damage. If the enemy intends to attack, deal 4 more.', fx: [['dmgIntent', 8, 4]],
    up: { text: 'Deal 11 damage. If the enemy intends to attack, deal 6 more.', fx: [['dmgIntent', 11, 6]] },
  },
  abyssal_guard: {
    name: 'Abyssal Guard', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'shield',
    text: 'Gain 8 Block and 1 Artifact.', fx: [['block', 8], ['status', 'artifact', 1, 'self']],
    up: { text: 'Gain 11 Block and 1 Artifact.', fx: [['block', 11], ['status', 'artifact', 1, 'self']] },
  },
  crown_shard: {
    name: 'Crown Shard', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'crown',
    text: 'Gain 1 Might and 1 Regen.', fx: [['status', 'might', 1, 'self'], ['status', 'regen', 1, 'self']],
    up: { cost: 1, text: 'Gain 1 Might and 1 Regen.', fx: [['status', 'might', 1, 'self'], ['status', 'regen', 1, 'self']] },
  },
  current_rider: {
    name: 'Current Rider', hero: 'diver', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'wave',
    text: 'Deal 4 damage, plus 3 per Flow.', fx: [['dmgFlow', 4, 3]],
    up: { text: 'Deal 6 damage, plus 3 per Flow.', fx: [['dmgFlow', 6, 3]] },
  },
  tidal_reversal: {
    name: 'Tidal Reversal', hero: 'diver', rarity: 'rare', type: 'skill', cost: 1, target: 'self', icon: 'swirl',
    text: 'Gain Block equal to 3 per Flow. Draw 2 cards.', fx: [['blockFlow', 3], ['draw', 2]],
    up: { text: 'Gain Block equal to 4 per Flow. Draw 2 cards.', fx: [['blockFlow', 4], ['draw', 2]] },
  },
  ink_requiem: {
    name: 'Ink Requiem', hero: 'ink', rarity: 'rare', type: 'attack', cost: 2, target: 'all', icon: 'ink',
    text: 'Deal 7 damage to ALL enemies. Apply 2 Toxin to ALL.', fx: [['dmgAll', 7], ['status', 'toxin', 2, 'all']],
    up: { text: 'Deal 10 damage to ALL enemies. Apply 3 Toxin to ALL.', fx: [['dmgAll', 10], ['status', 'toxin', 3, 'all']] },
  },

  // ---- v3: Burn & Shatter (melt Block, break guards, detonate) --------------
  ember_lash: {
    name: 'Ember Lash', hero: 'shared', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'flame',
    text: 'Deal 5 damage. Apply 3 Burn. Burn melts Block.', fx: [['dmg', 5], ['status', 'burn', 3, 'enemy']],
    up: { text: 'Deal 7 damage. Apply 4 Burn.', fx: [['dmg', 7], ['status', 'burn', 4, 'enemy']] },
  },
  melt_guard: {
    name: 'Melt the Guard', hero: 'shared', rarity: 'common', type: 'skill', cost: 1, target: 'all', icon: 'flame',
    text: 'Apply 2 Burn and 1 Shatter to ALL enemies.', fx: [['status', 'burn', 2, 'all'], ['status', 'shatter', 1, 'all']],
    up: { text: 'Apply 3 Burn and 1 Shatter to ALL enemies.', fx: [['status', 'burn', 3, 'all'], ['status', 'shatter', 1, 'all']] },
  },
  guardbreaker: {
    name: 'Guardbreaker', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 2, target: 'enemy', icon: 'anchor',
    text: 'Remove the enemy\'s Block. Deal 9 damage. Gain Block equal to Block removed (max 6).', fx: [['dmgBreak', 9, 6]],
    up: { text: 'Remove the enemy\'s Block. Deal 13 damage. Gain Block equal to Block removed (max 9).', fx: [['dmgBreak', 13, 9]] },
  },
  cinder_tide: {
    name: 'Cinder Tide', hero: 'diver', rarity: 'uncommon', type: 'attack', cost: 1, target: 'enemy', icon: 'swirl',
    text: 'Deal 4 damage, plus 3 per Burn on the enemy. Flow: apply 2 Burn.', flowCost: 1, fx: [['dmgBurn', 4, 3]], flowFx: [['status', 'burn', 2, 'enemy']],
    up: { text: 'Deal 6 damage, plus 3 per Burn. Flow: apply 3 Burn.', fx: [['dmgBurn', 6, 3]], flowFx: [['status', 'burn', 3, 'enemy']] },
  },
  pressure_furnace: {
    name: 'Pressure Furnace', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'flame',
    text: 'At the start of your turn, apply 2 Burn to ALL enemies.', fx: [['power', 'furnace', 2]],
    up: { cost: 1, text: 'At the start of your turn, apply 3 Burn to ALL enemies.', fx: [['power', 'furnace', 3]] },
  },
  venom_bloom: {
    name: 'Venom Bloom', hero: 'ink', rarity: 'uncommon', type: 'skill', cost: 1, target: 'all', icon: 'ink',
    text: 'Apply 2 Toxin and 2 Burn to ALL enemies.', fx: [['status', 'toxin', 2, 'all'], ['status', 'burn', 2, 'all']],
    up: { text: 'Apply 3 Toxin and 3 Burn to ALL enemies.', fx: [['status', 'toxin', 3, 'all'], ['status', 'burn', 3, 'all']] },
  },
  detonate: {
    name: 'Detonate the Deep', hero: 'ink', rarity: 'rare', type: 'attack', cost: 1, target: 'enemy', icon: 'flame',
    text: 'Consume the enemy\'s Burn: deal damage equal to twice its Burn. If it has no Burn, deal 4.', fx: [['detonateBurn', 2, 4]],
    up: { text: 'Consume Burn: deal damage equal to three times its Burn. If none, deal 6.', fx: [['detonateBurn', 3, 6]] },
  },
  sunken_nova: {
    name: 'Sunken Nova', hero: 'shared', rarity: 'rare', type: 'attack', cost: 3, target: 'all', icon: 'crown',
    text: 'Deal 12 damage to ALL enemies. Apply 4 Burn and 1 Shatter to ALL. Exhaust.', exhaust: true, fx: [['dmgAll', 12], ['status', 'burn', 4, 'all'], ['status', 'shatter', 1, 'all']],
    up: { cost: 2, text: 'Deal 15 damage to ALL. Apply 5 Burn and 1 Shatter to ALL. Exhaust.', fx: [['dmgAll', 15], ['status', 'burn', 5, 'all'], ['status', 'shatter', 1, 'all']] },
  },
  // Balance note (v3 pass 2): Burn lines trade raw damage for Block melt, so
  // Ember Lash (5+3 Burn) sits beside Twin Hooks (4x2) without dominating it,
  // and Guardbreaker only outvalues Tide Slam against guarded enemies.

  // ---- v4: Eclipse tides (phase rotates every 3 turns) -----------------------
  // Eclipse phases: 0 Gloam Tide (Attacks +2), 1 Umbra (Skills +3 Block,
  // Burn melts 3/stack), 2 Corona (Burn/Toxin tick +2). Cards below read the
  // current phase, shift it, or cash in the damage forecast.
  gloam_strike: {
    name: 'Gloam Strike', hero: 'shared', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'eclipse',
    text: 'Deal 6 damage. Gloam Tide: deal 4 more.', fx: [['dmgEclipse', 6, 4, 0]],
    up: { text: 'Deal 8 damage. Gloam Tide: deal 5 more.', fx: [['dmgEclipse', 8, 5, 0]] },
  },
  umbral_guard: {
    name: 'Umbral Guard', hero: 'shared', rarity: 'common', type: 'skill', cost: 1, target: 'self', icon: 'eclipse',
    text: 'Gain 6 Block. Umbra: gain 3 more Block.', fx: [['blockEclipse', 6, 3, 1]],
    up: { text: 'Gain 8 Block. Umbra: gain 4 more Block.', fx: [['blockEclipse', 8, 4, 1]] },
  },
  corona_bloom: {
    name: 'Corona Bloom', hero: 'ink', rarity: 'uncommon', type: 'skill', cost: 1, target: 'all', icon: 'flame',
    text: 'Apply 2 Toxin and 2 Burn to ALL enemies. Corona: apply 2 more Burn.', fx: [['status', 'toxin', 2, 'all'], ['burnEclipse', 2, 2, 'all']],
    up: { text: 'Apply 3 Toxin and 3 Burn to ALL. Corona: apply 2 more Burn.', fx: [['status', 'toxin', 3, 'all'], ['burnEclipse', 3, 2, 'all']] },
  },
  tide_turn: {
    name: 'Turn the Tide', hero: 'diver', rarity: 'uncommon', type: 'skill', cost: 0, target: 'self', icon: 'swirl',
    text: 'Shift the Eclipse to its next phase. Draw 1 card.', fx: [['eclipseShift'], ['draw', 1]],
    up: { text: 'Shift the Eclipse to its next phase. Draw 2 cards.', fx: [['eclipseShift'], ['draw', 2]] },
  },
  cinder_break: {
    name: 'Cinder Break', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 2, target: 'enemy', icon: 'flame',
    text: 'Deal 7 damage, plus 3 per Burn on the enemy. If it is Shattered, deal 5 more.', fx: [['dmgBurnShatter', 7, 3, 5]],
    up: { text: 'Deal 9 damage, plus 3 per Burn. If Shattered, deal 7 more.', fx: [['dmgBurnShatter', 9, 3, 7]] },
  },
  forecast_wall: {
    name: 'Tidewall Forecast', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'eye',
    text: 'Gain Block equal to the incoming forecast (max 12), plus 3.', fx: [['blockForecast', 3, 12]],
    up: { text: 'Gain Block equal to the incoming forecast (max 16), plus 5.', fx: [['blockForecast', 5, 16]] },
  },
  eclipse_nova: {
    name: 'Eclipse Nova', hero: 'shared', rarity: 'rare', type: 'attack', cost: 3, target: 'all', icon: 'eclipse',
    text: 'Deal 10 damage to ALL enemies. Apply 3 Burn and 1 Shatter to ALL. Corona: deal 6 more. Exhaust.', exhaust: true, fx: [['dmgAllEclipse', 10, 6, 2], ['status', 'burn', 3, 'all'], ['status', 'shatter', 1, 'all']],
    up: { cost: 2, text: 'Deal 12 damage to ALL. Apply 3 Burn and 1 Shatter to ALL. Corona: deal 6 more. Exhaust.', fx: [['dmgAllEclipse', 12, 6, 2], ['status', 'burn', 3, 'all'], ['status', 'shatter', 1, 'all']] },
  },
  umbral_engine: {
    name: 'Umbral Engine', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'eclipse',
    text: 'Whenever the Eclipse shifts, gain 4 Block and draw 1 card.', fx: [['power', 'eclipseWard', 4]],
    up: { cost: 1, text: 'Whenever the Eclipse shifts, gain 6 Block and draw 1 card.', fx: [['power', 'eclipseWard', 6]] },
  },
  gloam_volley: {
    name: 'Gloam Volley', hero: 'diver', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'harpoon',
    text: 'Deal 3 damage twice. Flow: shift the Eclipse.', flowCost: 1, fx: [['dmg', 3, 2]], flowFx: [['eclipseShift']],
    up: { text: 'Deal 4 damage twice. Flow: shift the Eclipse.', fx: [['dmg', 4, 2]], flowFx: [['eclipseShift']] },
  },
  corona_lash: {
    name: 'Corona Lash', hero: 'ink', rarity: 'common', type: 'attack', cost: 1, target: 'enemy', icon: 'flame',
    text: 'Deal 4 damage. Apply 2 Burn. Corona: apply 2 Toxin.', fx: [['dmg', 4], ['status', 'burn', 2, 'enemy'], ['statusEclipse', 'toxin', 2, 2, 'enemy']],
    up: { text: 'Deal 6 damage. Apply 3 Burn. Corona: apply 3 Toxin.', fx: [['dmg', 6], ['status', 'burn', 3, 'enemy'], ['statusEclipse', 'toxin', 3, 2, 'enemy']] },
  },
  prism_shatter: {
    name: 'Prism Shatter', hero: 'shared', rarity: 'uncommon', type: 'skill', cost: 1, target: 'enemy', icon: 'eye',
    text: 'Apply 1 Shatter and 2 Burn. If the enemy has Block, draw 1 card.', fx: [['status', 'shatter', 1, 'enemy'], ['status', 'burn', 2, 'enemy'], ['drawIfBlock', 1]],
    up: { text: 'Apply 2 Shatter and 3 Burn. If the enemy has Block, draw 1 card.', fx: [['status', 'shatter', 2, 'enemy'], ['status', 'burn', 3, 'enemy'], ['drawIfBlock', 1]] },
  },
  perfect_eclipse: {
    name: 'Perfect Eclipse', hero: 'diver', rarity: 'rare', type: 'skill', cost: 1, target: 'self', icon: 'compass',
    text: 'Gain Block equal to 4 per Flow. Shift the Eclipse. Retain.', retain: true, fx: [['blockFlow', 4], ['eclipseShift']],
    up: { text: 'Gain Block equal to 6 per Flow. Shift the Eclipse. Retain.', fx: [['blockFlow', 6], ['eclipseShift']] },
  },
  corona_detonation: {
    name: 'Corona Detonation', hero: 'ink', rarity: 'rare', type: 'attack', cost: 2, target: 'enemy', icon: 'flame',
    text: 'Consume Burn: deal damage equal to three times its Burn (4 if none). Corona: apply 3 Toxin to ALL.', fx: [['detonateBurn', 3, 4], ['statusEclipse', 'toxin', 3, 2, 'all']],
    up: { text: 'Consume Burn: deal four times its Burn (6 if none). Corona: apply 4 Toxin to ALL.', fx: [['detonateBurn', 4, 6], ['statusEclipse', 'toxin', 4, 2, 'all']] },
  },
  read_the_deep: {
    name: 'Read the Deep', hero: 'shared', rarity: 'common', type: 'skill', cost: 0, target: 'self', icon: 'sonar',
    text: 'Draw 1 card. Gain Block equal to the incoming forecast (max 6).', fx: [['draw', 1], ['blockForecast', 0, 6]],
    up: { text: 'Draw 2 cards. Gain Block equal to the incoming forecast (max 8).', fx: [['draw', 2], ['blockForecast', 0, 8]] },
  },
  gloam_slam: {
    name: 'Gloam Slam', hero: 'shared', rarity: 'uncommon', type: 'attack', cost: 2, target: 'enemy', icon: 'anchor',
    text: 'Deal 11 damage. Gloam Tide: apply 2 Vulnerable.', fx: [['dmg', 11], ['statusEclipse', 'vulnerable', 2, 0, 'enemy']],
    up: { text: 'Deal 14 damage. Gloam Tide: apply 3 Vulnerable.', fx: [['dmg', 14], ['statusEclipse', 'vulnerable', 3, 0, 'enemy']] },
  },
  umbra_veil: {
    name: 'Umbra Veil', hero: 'ink', rarity: 'uncommon', type: 'skill', cost: 1, target: 'self', icon: 'veil',
    text: 'Gain 7 Block. Draw 1 card. Umbra: gain 3 more Block and remove your debuffs.', fx: [['blockEclipse', 7, 3, 1], ['draw', 1], ['cleanseEclipse', 1]],
    up: { text: 'Gain 9 Block. Draw 1 card. Umbra: gain 4 more Block and remove your debuffs.', fx: [['blockEclipse', 9, 4, 1], ['draw', 1], ['cleanseEclipse', 1]] },
  },
  crown_three_tides: {
    name: 'Crown of Three Tides', hero: 'shared', rarity: 'rare', type: 'power', cost: 2, target: 'self', icon: 'crown',
    text: 'At turn start: Gloam gain 1 Flow, Umbra gain 3 Block, Corona apply 2 Burn to ALL.', fx: [['power', 'tritide']],
    up: { cost: 1, text: 'At turn start: Gloam gain 1 Flow, Umbra gain 3 Block, Corona apply 2 Burn to ALL.', fx: [['power', 'tritide']] },
  },
  // Balance note (v4): Eclipse surges are phase-locked (one turn in three),
  // so a surged common sits beside a plain uncommon without replacing it;
  // forecast Block is capped so reading a 30-damage Crownfall never
  // trivialises it, it only rewards playing the forecast card that turn.

  // ---- curses (gained from events, never offered as rewards) ----------------
  silt: {
    name: 'Silt', hero: 'shared', rarity: 'curse', type: 'curse', cost: 0, target: 'self', icon: 'drop',
    text: 'Unplayable. Ethereal.', ethereal: true, fx: [],
  },
};

export const STARTER_DECKS = {
  diver: ['harpoon_jab', 'harpoon_jab', 'harpoon_jab', 'harpoon_jab', 'harpoon_jab',
    'hull_plating', 'hull_plating', 'hull_plating', 'hull_plating', 'lantern_flare'],
  ink: ['ink_sting', 'ink_sting', 'ink_sting', 'ink_sting', 'ink_sting',
    'murk_veil', 'murk_veil', 'murk_veil', 'murk_veil', 'spill'],
};

export function cardDef(id) {
  const def = CARDS[id];
  if (!def) throw new Error(`unknown card ${id}`);
  return def;
}

export function effectiveCard(instance) {
  const def = cardDef(instance.id);
  if (!instance.upgraded || !def.up) return def;
  return { ...def, ...def.up };
}

export function rewardPool(heroId) {
  return Object.keys(CARDS).filter((id) => {
    const c = CARDS[id];
    return c.rarity !== 'starter' && c.rarity !== 'curse' && (c.hero === 'shared' || c.hero === heroId);
  });
}

export const RARITY_WEIGHTS = [['common', 62], ['uncommon', 28], ['rare', 10]];
export const ELITE_RARITY_WEIGHTS = [['common', 40], ['uncommon', 40], ['rare', 20]];
