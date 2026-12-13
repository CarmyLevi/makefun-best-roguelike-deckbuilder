// GLOOMCARDS boot and input. Holds the run and UI state, translates clicks
// and keys into engine calls, and stages the deterministic screenshot scenes
// the ?shot= modes ask for.

import {
  createRun, enterNode, playCard, endTurn, resolvePending, usePotion,
  combatRewards, claimRewardCard, shopBuy, shopRemoveCard, leaveShop,
  restAction, eventChoice, leaveTreasure, gainRelic, gainPotion, startCombat, makeEnemy, effectiveCost, HEROES, continueEndless,
} from './engine.js';
import { effectiveCard } from './cards.js';
import { availableNodes } from './mapgen.js';
import { renderApp, animateEvents } from './render.js';
import { sfx, startMusic, setMuted, isMuted, unlockAudio } from './audio.js';
import { dailySeed } from './rng.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const shotSeed = params.get('seed') ?? '7';

// Meta-progression kept between visits: the best descent so far, and the
// Ascension levels a victory unlocks (hardier enemies, richer rewards).
function loadMeta() {
  try {
    return JSON.parse(localStorage.getItem('gloomcards-meta') ?? '{}');
  } catch {
    return {};
  }
}

function saveMeta(patch) {
  try {
    localStorage.setItem('gloomcards-meta', JSON.stringify({ ...loadMeta(), ...patch }));
  } catch {
    // storage unavailable (private mode): the game still plays
  }
}

const meta = loadMeta();

const state = {
  run: null,
  ui: {
    heroId: 'diver',
    seed: `dive-${Math.floor(Math.random() * 9000 + 1000)}`,
    best: meta.best ?? null,
    ascensionUnlocked: meta.ascensionUnlocked ?? 0,
    ascension: 0,
    reducedMotion: meta.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    tutorialStep: meta.tutorialDone ? null : 0,
    targetCursor: 0,
    muted: false,
    overlay: null,
    message: null,
    selectedUid: null,
    targeting: null,
    potionTargeting: null,
    pendingSelection: new Set(),
    shopRemoving: false,
    restSmithing: false,
    eventPickingCard: null,
    eventChoicePending: null,
    readonly: false,
  },
};

function render(events = []) {
  document.body.classList.toggle('reduced-motion', !!state.ui.reducedMotion);
  renderApp(root, state);
  startBackground();
  if (events.length) animateEvents(root, events, sfx);
  if (state.ui.message) {
    const msg = state.ui.message;
    setTimeout(() => {
      if (state.ui.message === msg) {
        state.ui.message = null;
        renderApp(root, state);
        startBackground();
      }
    }, 3200);
  }
}

function toast(text) {
  state.ui.message = text;
}

function recordRunEnd(run) {
  const best = state.ui.best;
  if (!best || run.floor > best.floor || (run.victory && !best.victory)) {
    state.ui.best = { floor: run.floor, victory: run.victory, heroId: run.heroId, seed: run.seed };
    saveMeta({ best: state.ui.best });
  }
  if (run.victory && run.ascension >= state.ui.ascensionUnlocked && state.ui.ascensionUnlocked < 3) {
    state.ui.ascensionUnlocked = run.ascension + 1;
    saveMeta({ ascensionUnlocked: state.ui.ascensionUnlocked });
  }
}

function afterCombatCheck(events) {
  const run = state.run;
  if (!run?.combat?.over) return false;
  if (run.combat.won) {
    setTimeout(() => {
      combatRewards(run);
      if (run.victory) recordRunEnd(run);
      render();
    }, 1000);
  } else {
    recordRunEnd(run);
    setTimeout(() => render(), 1200);
  }
  return true;
}

function doPlayCard(handIndex, targetIndex = null) {
  const run = state.run;
  const events = playCard(run, handIndex, targetIndex);
  state.ui.selectedUid = null;
  state.ui.targeting = null;
  render(events);
  afterCombatCheck(events);
}

function cardNeedsTarget(instance) {
  return effectiveCard(instance).target === 'enemy';
}

function firstAliveEnemyIndex() {
  return state.run.combat.enemies.findIndex((e) => e.alive);
}

function handleCardClick(index) {
  const run = state.run;
  const combat = run?.combat;
  if (!combat || combat.over) return;
  const card = combat.hand[index];
  if (!card) return;
  unlockAudio();
  if (combat.pending) {
    if (state.ui.pendingSelection.has(card.uid)) state.ui.pendingSelection.delete(card.uid);
    else if (state.ui.pendingSelection.size < combat.pending.count) state.ui.pendingSelection.add(card.uid);
    render();
    return;
  }
  const def = effectiveCard(card);
  if (def.type === 'curse') { toast('Silt is unplayable. It exhausts at the end of your turn.'); render(); return; }
  if (combat.energy < effectiveCost(run, combat, card)) { toast('Not enough Energy.'); sfx.blocked(); render(); return; }
  if (cardNeedsTarget(card)) {
    if (state.ui.selectedUid === card.uid) {
      doPlayCard(index, state.ui.targetCursor);
    } else {
      state.ui.selectedUid = card.uid;
      state.ui.targeting = index;
      state.ui.targetCursor = firstAliveEnemyIndex();
      sfx.click();
      render();
    }
  } else {
    doPlayCard(index, null);
  }
}

function startRun(heroId, seed) {
  state.run = createRun(seed, heroId, state.ui.ascension);
  state.ui.overlay = null;
  state.ui.selectedUid = null;
  state.ui.targeting = null;
  toast(`The descent begins. Seed ${seed}.`);
  render();
}

const actions = {
  'start-run': () => {
    unlockAudio();
    startMusic();
    const seedInput = root.querySelector('[data-seed]');
    startRun(state.ui.heroId, seedInput?.value?.trim() || state.ui.seed);
  },
  daily: () => {
    unlockAudio();
    startMusic();
    startRun(state.ui.heroId, dailySeed());
  },
  ascension: () => {
    state.ui.ascension = (state.ui.ascension + 1) % (state.ui.ascensionUnlocked + 1);
    sfx.click();
    render();
  },
  'new-run': () => {
    state.run = null;
    state.ui.seed = `dive-${Math.floor(Math.random() * 9000 + 1000)}`;
    render();
  },
  endless: () => {
    if (continueEndless(state.run)) {
      toast(`Endless loop ${state.run.loop}: foes harden, Pearls grow. The descent begins again.`);
      sfx.coin();
    }
    render();
  },
  help: () => { state.ui.overlay = 'help'; render(); },
  deck: () => { if (state.run) { state.ui.overlay = 'deck'; render(); } },
  mapview: () => { if (state.run) { state.ui.overlay = 'map'; render(); } },
  'close-overlay': () => { state.ui.overlay = null; render(); },
  mute: () => {
    state.ui.muted = !state.ui.muted;
    setMuted(state.ui.muted);
    render();
  },
  motion: () => {
    state.ui.reducedMotion = !state.ui.reducedMotion;
    saveMeta({ reducedMotion: state.ui.reducedMotion });
    render();
  },
  'tutorial-next': () => {
    if (state.ui.tutorialStep >= 2) { state.ui.tutorialStep = null; saveMeta({ tutorialDone: true }); }
    else state.ui.tutorialStep++;
    render();
  },
  'tutorial-skip': () => { state.ui.tutorialStep = null; saveMeta({ tutorialDone: true }); render(); },
  'end-turn': () => {
    const events = endTurn(state.run);
    state.ui.selectedUid = null;
    state.ui.targeting = null;
    sfx.turn();
    render(events);
    afterCombatCheck(events);
  },
  'confirm-pending': () => {
    const combat = state.run.combat;
    const uids = [...state.ui.pendingSelection];
    if (uids.length < combat.pending.count) {
      const rest = combat.hand.filter((c) => !uids.includes(c.uid));
      while (uids.length < combat.pending.count && rest.length) uids.push(rest.pop().uid);
    }
    state.ui.pendingSelection.clear();
    const events = resolvePending(state.run, uids);
    render(events);
    afterCombatCheck(events);
  },
  'skip-reward': () => { claimRewardCard(state.run, null); render(); },
  'leave-shop': () => { leaveShop(state.run); state.ui.shopRemoving = false; render(); },
  'shop-remove': () => { state.ui.shopRemoving = true; render(); },
  'cancel-remove': () => { state.ui.shopRemoving = false; render(); },
  'rest-smith': () => { state.ui.restSmithing = true; render(); },
  'cancel-smith': () => { state.ui.restSmithing = false; render(); },
  'cancel-event-card': () => { state.ui.eventPickingCard = null; state.ui.eventChoicePending = null; render(); },
  'leave-treasure': () => { leaveTreasure(state.run); render(); },
};

root.addEventListener('click', (event) => {
  unlockAudio();
  const run = state.run;
  const actionEl = event.target.closest('[data-action]');
  if (actionEl && actions[actionEl.dataset.action]) {
    actions[actionEl.dataset.action]();
    return;
  }
  const heroEl = event.target.closest('[data-hero]');
  if (heroEl) {
    state.ui.heroId = heroEl.dataset.hero;
    sfx.click();
    render();
    return;
  }
  if (!run) return;
  const enemyEl = event.target.closest('[data-enemy]');
  if (enemyEl) {
    const enemyIndex = Number(enemyEl.dataset.enemy);
    if (state.ui.potionTargeting != null) {
      const events = usePotion(run, state.ui.potionTargeting, enemyIndex);
      state.ui.potionTargeting = null;
      render(events);
      afterCombatCheck(events);
    } else if (state.ui.targeting != null) {
      doPlayCard(state.ui.targeting, enemyIndex);
    }
    return;
  }
  const potionEl = event.target.closest('[data-potion]');
  if (potionEl && run.combat && !run.combat.over) {
    const slot = Number(potionEl.dataset.potion);
    const id = run.potions[slot];
    if (id === 'fire_flask') {
      state.ui.potionTargeting = slot;
      toast('Choose an enemy for the Fire Flask.');
      render();
    } else {
      const events = usePotion(run, slot, null);
      render(events);
      afterCombatCheck(events);
    }
    return;
  }
  const cardEl = event.target.closest('.hand .card');
  if (cardEl) {
    handleCardClick(Number(cardEl.dataset.index));
    return;
  }
  const nodeEl = event.target.closest('[data-node]');
  if (nodeEl) {
    const result = enterNode(run, nodeEl.dataset.node);
    if (result) {
      sfx.click();
      render(run.combat ? run.combat.events.splice(0) : []);
    }
    return;
  }
  const rewardEl = event.target.closest('[data-reward]');
  if (rewardEl) {
    claimRewardCard(run, rewardEl.dataset.reward);
    sfx.coin();
    render();
    return;
  }
  const shopEl = event.target.closest('[data-shop]');
  if (shopEl) {
    if (shopBuy(run, Number(shopEl.dataset.shop))) sfx.coin();
    else toast('You cannot afford that, or it is sold out.');
    render();
    return;
  }
  const removeEl = event.target.closest('[data-remove]');
  if (removeEl) {
    if (shopRemoveCard(run, Number(removeEl.dataset.remove))) {
      state.ui.shopRemoving = false;
      toast('Card removed from your deck.');
    }
    render();
    return;
  }
  const restEl = event.target.closest('[data-rest]');
  if (restEl) {
    restAction(run, restEl.dataset.rest);
    sfx.heal();
    render();
    return;
  }
  const smithEl = event.target.closest('[data-smith]');
  if (smithEl) {
    restAction(run, 'smith', Number(smithEl.dataset.smith));
    state.ui.restSmithing = false;
    sfx.coin();
    render();
    return;
  }
  const eventEl = event.target.closest('[data-event]');
  if (eventEl) {
    const choiceIndex = Number(eventEl.dataset.event);
    const choice = run.event.choices[choiceIndex];
    if (choice.needsCard) {
      state.ui.eventPickingCard = choice.needsCard === true ? 'any' : choice.needsCard;
      state.ui.eventChoicePending = choiceIndex;
      render();
    } else {
      const result = eventChoice(run, choiceIndex);
      toast(result.text);
      render(result.events ?? []);
    }
    return;
  }
  const eventCardEl = event.target.closest('[data-event-card]');
  if (eventCardEl) {
    const result = eventChoice(run, state.ui.eventChoicePending, Number(eventCardEl.dataset.eventCard));
    state.ui.eventPickingCard = null;
    state.ui.eventChoicePending = null;
    toast(result.text);
    render(result.events ?? []);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.target.matches('input')) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    state.ui.overlay = null;
    state.ui.selectedUid = null;
    state.ui.targeting = null;
    state.ui.potionTargeting = null;
    render();
    return;
  }
  if (key === 'h') { state.ui.overlay = 'help'; render(); return; }
  if (!state.run) return;
  if (key === 'd') { state.ui.overlay = state.ui.overlay === 'deck' ? null : 'deck'; render(); return; }
  if (key === 'm') { state.ui.overlay = state.ui.overlay === 'map' ? null : 'map'; render(); return; }
  if (state.ui.overlay) return;
  if (key === 'e' || key === ' ') {
    event.preventDefault();
    actions['end-turn']();
    return;
  }
  // While a card waits for a target: arrows move the target cursor, Enter fires.
  if (state.ui.targeting != null && state.run.combat) {
    const alive = state.run.combat.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i !== -1);
    if (key === 'arrowright' || key === 'arrowleft') {
      event.preventDefault();
      const pos = alive.indexOf(state.ui.targetCursor);
      const step = key === 'arrowright' ? 1 : -1;
      state.ui.targetCursor = alive[(pos + step + alive.length) % alive.length];
      sfx.click();
      render();
      return;
    }
    if (key === 'enter') {
      event.preventDefault();
      doPlayCard(state.ui.targeting, state.ui.targetCursor);
      return;
    }
  }
  const num = Number(key);
  if (num >= 1 && num <= 9) handleCardClick(num - 1);
});

// ---- animated deep-sea backdrop --------------------------------------------
const bubbles = Array.from({ length: 46 }, () => ({
  x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3.4, speed: 0.008 + Math.random() * 0.03, wobble: Math.random() * 6.28,
}));
let bgRunning = false;

function startBackground() {
  if (bgRunning) return;
  // Reduced motion (OS setting or the in-game Motion toggle): still gradient.
  if (state.ui.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  bgRunning = true;
  const frame = (time) => {
    const canvas = document.getElementById('bg-canvas');
    if (canvas) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const g = canvas.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0a2e44');
      grad.addColorStop(0.55, '#062033');
      grad.addColorStop(1, '#03131f');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      // light rays from the surface
      g.globalAlpha = 0.05;
      g.fillStyle = '#9fdcff';
      for (let i = 0; i < 4; i++) {
        const x = w * (0.18 + i * 0.22) + Math.sin(time / 2600 + i) * 22;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 46, 0);
        g.lineTo(x + 130, h);
        g.lineTo(x + 40, h);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;
      // rising bubbles and drifting motes
      for (const b of bubbles) {
        b.y -= b.speed / 60;
        if (b.y < -0.02) { b.y = 1.02; b.x = Math.random(); }
        const x = (b.x + Math.sin(time / 900 + b.wobble) * 0.006) * w;
        const y = b.y * h;
        g.beginPath();
        g.arc(x, y, b.r, 0, 6.29);
        g.strokeStyle = 'rgba(170,225,255,0.5)';
        g.stroke();
        g.fillStyle = 'rgba(170,225,255,0.08)';
        g.fill();
      }
      // trench floor silhouettes
      g.fillStyle = 'rgba(2,10,18,0.85)';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 40) g.lineTo(x, h - 26 - Math.sin(x / 130) * 16 - Math.sin(x / 47) * 6);
      g.lineTo(w, h);
      g.closePath();
      g.fill();
    }
    // A hidden tab needs no backdrop frames; the loop resumes on return.
    if (!document.hidden) requestAnimationFrame(frame);
    else setTimeout(() => requestAnimationFrame(frame), 400);
  };
  requestAnimationFrame(frame);
}

// ---- screenshot staging -----------------------------------------------------
function stageShot(mode, seed) {
  document.body.classList.add('shot');
  const run = createRun(seed, 'diver');
  state.run = run;
  const addCard = (id, upgraded = false) => run.deck.push({ uid: 9000 + run.deck.length, id, upgraded });
  if (mode === 'map') {
    run.floor = 11;
    // Walk a plausible road through both act-boss gates into Act III, so
    // the map shot shows all three act bands and the road taken.
    let current = run.map.floors[0][1];
    current.visited = true;
    run.map.currentId = current.id;
    for (let f = 1; f < 11; f++) {
      const nexts = availableNodes(run.map);
      current = nexts[Math.min(1, nexts.length - 1)];
      current.visited = true;
      run.map.currentId = current.id;
    }
    run.floor = 11;
    run.hp = 58;
    run.gold = 214;
    gainRelic(run, 'brass_lantern');
    gainRelic(run, 'tide_charm');
    gainRelic(run, 'dawn_lantern');
    gainRelic(run, 'eclipse_prism');
    gainRelic(run, 'crown_seal');
    gainRelic(run, 'wide_belt');
    gainPotion(run, 'healing_draught');
    gainPotion(run, 'forecast_tonic');
    addCard('cross_current', true);
    addCard('eclipse_nova');
    addCard('forecast_wall');
    addCard('cinder_break');
    addCard('abyssal_guard');
    run.screen = 'map';
    render();
    return;
  }
  if (mode === 'reward') {
    addCard('cross_current', true);
    addCard('whirlpool');
    addCard('ember_lash');
    gainRelic(run, 'brass_lantern');
    gainRelic(run, 'ember_crown');
    gainPotion(run, 'cinder_flask');
    run.floor = 10;
    run.hp = 52;
    run.gold = 186;
    run.rewards = { gold: 94, cards: ['eclipse_nova', 'cinder_break', 'forecast_wall'], relic: 'eclipse_prism', potion: 'forecast_tonic', boss: false, actBoss: true };
    run.screen = 'reward';
    render();
    return;
  }
  // combat and boss share staging: a rich mid-fight board
  addCard('cross_current', true);
  addCard('whirlpool');
  addCard('riptide');
  addCard('brace');
  addCard('perfect_dive');
  addCard('tidal_reversal');
  addCard('abyssal_guard');
  addCard('current_rider');
  gainRelic(run, 'brass_lantern');
  gainRelic(run, 'tide_charm');
  gainRelic(run, 'dawn_lantern');
  gainRelic(run, 'ember_crown');
  gainRelic(run, 'shatter_lens');
  gainRelic(run, 'abyssal_drum');
  gainRelic(run, 'eclipse_prism');
  gainRelic(run, 'forecast_compass');
  gainRelic(run, 'corona_crown');
  gainRelic(run, 'wide_belt');
  gainPotion(run, 'healing_draught');
  gainPotion(run, 'eclipse_draught');
  gainPotion(run, 'forecast_tonic');
  gainPotion(run, 'corona_flask');
  run.floor = mode === 'boss' ? 15 : 9;
  const kind = mode === 'boss' ? 'boss' : 'battle';
  const combat = startCombat(run, kind);
  combat.firstCardFreeUsed = true; // the Dawn Lantern free card was already spent
  combat.powers.push({ id: 'glow', n: 2 }, { id: 'furnace', n: 2 }, { id: 'tritide', n: 1 });
  combat.statuses.might = 1;
  state.ui.tutorialStep = null;
  if (mode === 'boss') {
    combat.turn = 8; // Corona (turns 7-9): Burn ticks +2 under the forecast
    combat.lastEclipseIndex = 2;
    combat.flow = 4;
    combat.combo = 3;
    combat.cardsPlayed = 3;
    combat.energy = 2;
    combat.playerBlock = 14;
    combat.statuses.burn = 2;
    run.hp = 31;
    const boss = combat.enemies[0];
    boss.hp = 48;
    boss.enraged = true;
    boss.phase = 3;
    boss.block = 0;
    boss.statuses.might = 4;
    boss.statuses.artifact = 1;
    boss.statuses.spines = 2;
    boss.statuses.vulnerable = 2;
    boss.statuses.burn = 5;
    boss.statuses.shatter = 1;
    boss.intent = { kind: 'charge', label: 'Raising the Burning Crown...', then: { kind: 'attack', dmg: 30, hits: 1, label: 'Crownfall' } };
    boss.pendingMove = boss.intent.then;
    const acolyte = makeEnemy('drowned_acolyte', run.rng, 15);
    acolyte.hp = 24;
    acolyte.statuses.burn = 3;
    acolyte.intent = { kind: 'buff', status: 'might', n: 1, all: true, label: 'Chant' };
    combat.enemies.push(acolyte);
    state.ui.stagedFloaters = {
      'enemy-0': { text: 'SHATTER!', cls: 'big' },
      player: { text: 'Block 14', cls: 'blocknum' },
    };
    run.log.push('The crown burns — the Drowned Monarch enters Phase 3!');
    run.log.push('Forecast: Crownfall 30 next turn. Corona Burn ticks 9 — Eclipse Nova ends it now.');
    const wanted = ['eclipse_nova', 'cinder_break', 'forecast_wall', 'corona_detonation', 'perfect_eclipse'];
    combat.hand = wanted.map((id, i) => ({ uid: 8000 + i, id, upgraded: id === 'cinder_break' }));
  } else {
    combat.turn = 8; // Corona: the Eclipse bar, forecast and ticks all sing
    combat.lastEclipseIndex = 2;
    combat.flow = 3;
    combat.combo = 5;
    combat.cardsPlayed = 5;
    combat.energy = 3;
    combat.playerBlock = 9;
    combat.statuses.shatter = 1;
    combat.statuses.burn = 2;
    run.hp = 47;
    // Cover fight (Act II, elite): the Eclipse Warden charges Eclipse Slam
    // 28 while a Forge Golem hammers through your Shattered Block and a
    // Gloam Ray dies to its Corona Burn tick — forecast chips, Eclipse bar,
    // combo, full relic bar, new potions and a new-card hand, all readable.
    const ray = makeEnemy('gloam_ray', run.rng, 9);
    ray.hp = 6;
    ray.statuses.burn = 5;
    ray.statuses.vulnerable = 2;
    ray.intent = { kind: 'attack', dmg: 4, hits: 3, label: 'Gloam Barbs' };
    const warden = makeEnemy('eclipse_warden', run.rng, 9);
    warden.hp = 58;
    warden.enraged = true;
    warden.phase = 2;
    warden.block = 14;
    warden.statuses.might = 2;
    warden.statuses.burn = 6;
    warden.statuses.shatter = 1;
    warden.intent = { kind: 'charge', label: 'Raising the Eclipse...', then: { kind: 'attack', dmg: 28, hits: 1, label: 'Eclipse Slam' } };
    warden.pendingMove = warden.intent.then;
    const golem = makeEnemy('forge_golem', run.rng, 9);
    golem.hp = 44;
    golem.block = 8;
    golem.statuses.spines = 2;
    golem.statuses.toxin = 3;
    golem.intent = { kind: 'attack', dmg: 13, hits: 1, label: 'Forge Hammer' };
    combat.enemies = [ray, warden, golem];
    combat.kind = 'elite';
    state.ui.stagedFloaters = {
      'enemy-1': { text: 'SHATTER -14', cls: 'big' },
      'enemy-0': { text: 'Burn tick!', cls: 'big' },
      player: { text: 'Forecast -17', cls: 'blocked' },
    };
    run.log.push('Corona: Burn ticks +2. The Ray dies to its tick before it acts.');
    run.log.push('Forecast −17: Shatter breaks your 9 Block, then Forge Hammer lands.');
    const wanted = ['eclipse_nova', 'cinder_break', 'forecast_wall', 'corona_bloom', 'gloam_strike'];
    combat.hand = wanted.map((id, i) => ({ uid: 8000 + i, id, upgraded: id === 'gloam_strike' }));
  }
  combat.discardPile = [{ uid: 8100, id: 'harpoon_jab', upgraded: false }, { uid: 8101, id: 'hull_plating', upgraded: false }, { uid: 8102, id: 'current_rider', upgraded: false }];
  combat.events.length = 0;
  render();
}

if (shotMode) stageShot(shotMode, shotSeed);
else render();
