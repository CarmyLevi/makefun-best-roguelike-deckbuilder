// DOM rendering for GLOOMCARDS. The engine owns the rules; this module owns
// everything the player sees: the battlefield with readable intents, the
// fanned hand, the branching map, and the screens between fights.

import { CARDS, effectiveCard } from './cards.js';
import { HEROES, RELICS, POTIONS, effectiveCost, deckGrouped, SKIP_REWARD_GOLD, runSummary, replayCode, forecastDamage, eclipsePhase, ECLIPSE_PHASES } from './engine.js';
import { intentText, ENEMIES } from './enemies.js';
import { NODE_TYPES, nodeById, availableNodes, ACTS, actForFloor } from './mapgen.js';

/** Honest content counts, computed from the data itself for the title. */
export function contentCounts() {
  return {
    cards: Object.values(CARDS).filter((c) => c.rarity !== 'curse').length,
    relics: Object.keys(RELICS).length,
    potions: Object.keys(POTIONS).length,
    foes: Object.keys(ENEMIES).length,
  };
}
import { icon, creatureSvg, heroSvg, STATUS_META, POWER_META } from './art.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function cardHtml(instance, opts = {}) {
  const def = effectiveCard(instance);
  const cost = def.type === 'curse' ? '–' : def.cost;
  const keywords = [];
  if (def.exhaust) keywords.push('Exhaust');
  if (def.ethereal) keywords.push('Ethereal');
  if (def.retain) keywords.push('Retain');
  if (def.innate) keywords.push('Innate');
  if (def.flowCost) keywords.push(`Flow ${def.flowCost}`);
  const hue = def.type === 'attack' ? 8 : def.type === 'skill' ? 205 : def.type === 'power' ? 275 : 120;
  return `
  <div class="card rarity-${def.rarity} type-${def.type} ${opts.playable ? 'playable' : ''} ${opts.selected ? 'selected' : ''} ${opts.small ? 'small' : ''}"
       data-uid="${instance.uid}" ${opts.index != null ? `data-index="${opts.index}"` : ''} role="button" tabindex="0"
       aria-label="${esc(def.name)}: ${esc(def.text)}">
    <div class="card-cost ${opts.free ? 'free' : ''}">${opts.free ? '0' : cost}</div>
    ${def.rarity === 'rare' || def.rarity === 'uncommon' ? `<div class="card-rarity">${def.rarity.toUpperCase()}</div>` : ''}
    <div class="card-name">${esc(def.name)}${instance.upgraded ? '<span class="upgraded">+</span>' : ''}</div>
    <div class="card-art" style="background: radial-gradient(circle at 50% 35%, hsl(${hue} 70% 45% / .85), hsl(${hue} 65% 18%))">${icon(def.icon, opts.small ? 30 : 44)}</div>
    <div class="card-type">${def.type}${def.rarity !== 'starter' && def.rarity !== 'curse' ? ` · ${def.rarity}` : ''}</div>
    <div class="card-text">${esc(def.text)}</div>
    ${keywords.length ? `<div class="card-keywords">${keywords.join(' · ')}</div>` : ''}
    ${opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : ''}
  </div>`;
}

function statusChips(statuses) {
  const chips = [];
  for (const [id, n] of Object.entries(statuses)) {
    if (!n) continue;
    const meta = STATUS_META[id];
    if (!meta) continue;
    chips.push(`<span class="chip" style="--chip:${meta.color}" title="${esc(meta.label)}: ${esc(meta.desc)}">${icon(meta.icon, 13)} ${n}</span>`);
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp, block = 0, forecast = 0) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  // Forecast overlay: the striped segment is the HP the forecast says you
  // will lose next enemy phase, drawn at the right edge of your HP fill.
  const fcPct = forecast > 0 ? Math.max(0, Math.min(pct, (forecast / maxHp) * 100)) : 0;
  const fc = fcPct > 0 ? `<div class="hpforecast" style="left:${pct - fcPct}%;width:${fcPct}%"></div>` : '';
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>${fc}<span class="hptext">${hp}/${maxHp}${block ? ` <span class="blocktag">${icon('shield', 12)} ${block}</span>` : ''}</span></div>`;
}

function intentHtml(enemy, fc = null) {
  const intent = enemy.intent;
  if (!intent) return '';
  const kindIcon = { attack: 'sword', defend: 'shield', buff: 'flame', debuff: 'eye', summon: 'bubble', charge: 'swirl' }[intent.kind] ?? 'question';
  const danger = intent.kind === 'attack' && (intent.dmg * (intent.hits ?? 1)) >= 15;
  const chargeNext = intent.kind === 'charge' && intent.then ? ` → ${intent.then.dmg}` : '';
  // Per-enemy forecast chip: what THIS enemy will actually do to your HP
  // after Block/Shatter and its own Burn/Toxin tick.
  let chip = '';
  if (fc) {
    if (fc.diesToTick) chip = `<span class="fc-chip dies" title="Dies to its Burn/Toxin tick (${fc.tickDamage}) before it can act">Dies to tick −${fc.tickDamage}</span>`;
    else if (intent.kind === 'attack') chip = fc.damage > 0
      ? `<span class="fc-chip hit" title="Forecast: ${fc.raw} incoming, ${fc.blocked} blocked, ${fc.damage} reaches your HP">→ −${fc.damage} HP${fc.blocked ? ` (${fc.blocked} blocked)` : ''}</span>`
      : `<span class="fc-chip safe" title="Forecast: fully blocked">→ Blocked</span>`;
    else if (intent.kind === 'charge') chip = `<span class="fc-chip charge" title="Charging: hits for ${fc.chargeNext} next turn">→ ${fc.chargeNext} next turn</span>`;
    else chip = `<span class="fc-chip safe" title="Forecast: no HP damage this turn">→ 0 HP</span>`;
  }
  return `<div class="intent kind-${intent.kind} ${danger ? 'danger' : ''}" title="Intent: ${esc(intent.label)}">
    ${icon(kindIcon, 16)}<span>${esc(intentText(intent))}${chargeNext}</span><span class="intent-label">${esc(intent.label)}</span>
  </div>${chip ? `<div class="fc-row">${chip}</div>` : ''}`;
}

function enemyHtml(enemy, index, ui, fc = null) {
  const targetable = ui.targeting != null && enemy.alive;
  const cursor = targetable && ui.targetCursor === index;
  const staged = ui.stagedFloaters?.[`enemy-${index}`];
  return `
  <div class="enemy ${enemy.alive ? '' : 'dead'} ${enemy.boss ? 'boss' : ''} ${enemy.elite ? 'elite' : ''} ${enemy.phase === 2 ? 'phase2' : ''} ${targetable ? 'targetable' : ''} ${cursor ? 'target-cursor' : ''}"
       data-enemy="${index}" role="${targetable ? 'button' : 'img'}" aria-label="${esc(enemy.name)}">
    ${enemy.alive ? intentHtml(enemy, fc) : ''}
    <div class="enemy-art">${creatureSvg(enemy.art, enemy.hue, { phase2: enemy.phase === 2 })}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.phase === 3 ? ' <span class="enraged">PHASE 3</span>' : enemy.phase === 2 ? ' <span class="enraged">PHASE 2</span>' : enemy.enraged ? ' <span class="enraged">ENRAGED</span>' : ''}</div>
    ${hpBar(enemy.hp, enemy.maxHp, enemy.block)}
    ${statusChips(enemy.statuses)}
    <div class="floaters" data-floaters="enemy-${index}">${staged ? `<div class="floater staged ${staged.cls ?? ''}">${esc(staged.text)}</div>` : ''}</div>
  </div>`;
}

function topBar(run, ui) {
  const hero = HEROES[run.heroId];
  const relics = run.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${icon(RELICS[id].icon, 18)}</span>`).join('');
  const potions = run.potions.map((id, i) => id
    ? `<button class="potion" data-potion="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}">${icon(POTIONS[id].icon, 18)}</button>`
    : `<span class="potion empty" title="Empty potion slot">${icon('flask', 18)}</span>`).join('');
  return `
  <header class="topbar">
    <div class="top-left">
      <span class="hero-name">${esc(hero.name)}</span>
      <span class="top-hp">${icon('flame', 15)} ${run.hp}/${run.maxHp}</span>
      <span class="top-gold">${icon('pearl', 15)} ${run.gold}</span>
      <span class="top-floor">${run.floor ? `${actForFloor(run.floor).short} · Floor ${run.floor}/15` : 'The Descent'}${run.loop ? ` · Endless ${run.loop}` : ''}</span>
      <span class="top-seed" title="Run seed">seed ${esc(run.seed)}</span>
    </div>
    <div class="top-right">
      <span class="relics">${relics}</span>
      <span class="potions">${potions}</span>
      <button class="topbtn" data-action="deck" title="View deck (D)">${icon('compass', 16)} Deck ${run.deck.length}</button>
      <button class="topbtn" data-action="mapview" title="View map (M)">${icon('sonar', 16)} Map</button>
      <button class="topbtn" data-action="mute" title="Toggle sound">${icon('bubble', 16)} ${ui.muted ? 'Unmute' : 'Mute'}</button>
      <button class="topbtn" data-action="motion" title="Toggle reduced motion" aria-pressed="${ui.reducedMotion ? 'true' : 'false'}">${ui.reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}</button>
      <button class="topbtn" data-action="help" title="How to play (H)">?</button>
    </div>
  </header>`;
}

function combatHtml(run, ui) {
  const combat = run.combat;
  const hero = HEROES[run.heroId];
  const hand = combat.hand.map((card, i) => {
    const def = effectiveCard(card);
    const playable = !combat.over && !combat.pending && def.type !== 'curse' && combat.energy >= effectiveCost(run, combat, card);
    const free = effectiveCost(run, combat, card) === 0 && def.cost !== 0 && def.cost !== 'X';
    const offset = i - (combat.hand.length - 1) / 2;
    const pendingPicked = combat.pending && ui.pendingSelection?.has(card.uid);
    return `<div class="hand-slot" style="--rot:${offset * 4}deg; --lift:${Math.abs(offset) * 7}px">${cardHtml(card, { playable, free, index: i, selected: ui.selectedUid === card.uid || pendingPicked, keyHint: i < 9 ? String(i + 1) : '' })}</div>`;
  }).join('');
  const relicBar = run.relics.length
    ? `<div class="relic-bar"><label>Relics</label>${run.relics.map((id) => `<span class="relic-chip" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${icon(RELICS[id].icon, 15)} ${esc(RELICS[id].name)}</span>`).join('')}</div>`
    : '';
  const potionBelt = `<div class="potion-belt"><label>Potions</label>${run.potions.map((id, i) => id
    ? `<button class="belt-slot filled" data-potion="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)} (click to use)">${icon(POTIONS[id].icon, 20)}<span>${esc(POTIONS[id].name)}</span></button>`
    : `<span class="belt-slot empty" title="Empty potion slot">${icon('flask', 20)}<span>Empty</span></span>`).join('')}</div>`;
  const phase3 = combat.enemies.some((e) => e.alive && e.phase === 3);
  const bossPhase2 = combat.enemies.some((e) => e.alive && e.boss && e.phase === 2);
  const enragedElite = combat.enemies.find((e) => e.alive && e.elite && e.enraged);
  const phaseBanner = phase3
    ? `<div class="phase-banner phase3">${icon('flame', 18)} PHASE 3 — The crown burns! Crownfire (Burn 3), Shatter the Hull, and Crownfall 30 are coming.</div>`
    : bossPhase2 ? `<div class="phase-banner">${icon('crown', 18)} PHASE 2 — The boss surges with Might + Artifact and a deadlier move table. Read the forecast!</div>`
    : enragedElite ? `<div class="phase-banner">${icon('flame', 18)} ENRAGED — ${esc(enragedElite.name)} fights harder below half HP. Its forecast chips just got bigger.</div>` : '';
  const comboBanner = combat.combo >= 2 ? `<div class="combo-banner" aria-live="polite">${icon('swirl', 16)} COMBO ×${combat.combo}${combat.combo >= 3 ? ' — Abyssal Drum rhythm!' : ''} · ${combat.cardsPlayed} cards this turn</div>` : '';
  // Eclipse bar + damage forecast (v4): the phase that rules this turn, and
  // exactly what the next enemy phase will do to your HP.
  const phase = eclipsePhase(combat);
  const forecast = forecastDamage(run, combat);
  const eclipseBar = `<div class="eclipse-bar" aria-label="Eclipse phase">
    <span class="eclipse-label">${icon('eclipse', 16)} ECLIPSE</span>
    ${ECLIPSE_PHASES.map((p, i) => `<span class="eclipse-phase ${i === phase.index ? 'active' : ''}" title="${esc(p.name)}: ${esc(p.desc)}">${icon(p.icon, 14)} ${esc(p.name)}</span>`).join('<span class="eclipse-arrow">→</span>')}
    <span class="eclipse-desc"><strong>${esc(phase.name)}:</strong> ${esc(phase.desc)} Shifts in ${phase.turnsLeft} turn${phase.turnsLeft === 1 ? '' : 's'} → ${esc(phase.next.name)}</span>
  </div>`;
  const forecastPanel = `<div class="forecast-panel ${forecast.lethal ? 'lethal' : forecast.total >= 15 ? 'heavy' : ''}" aria-live="polite" title="Forecast after Block, Shatter breaks and Burn/Toxin ticks">
    ${icon('eye', 17)} <strong>Forecast: −${forecast.total} HP</strong>
    <span>Enemies −${forecast.enemyTotal}${forecast.blockedTotal ? ` · ${forecast.blockedTotal} blocked` : ''}${forecast.shatterBreaks ? ` · Shatter breaks Block` : ''}${forecast.playerTick ? ` · tick −${forecast.playerTick}` : ''}${forecast.lethal ? ' · LETHAL!' : ''}</span>
  </div>`;
  const tutorial = ui.tutorialStep != null && combat.turn <= 2 ? `<div class="tutorial" role="note"><strong>First dive:</strong> ${[
    'Read the intent bubble and the Forecast above your HP — that is exactly the HP you will lose. Block the big red numbers.',
    'Play cards with keys 1–9 or a tap, then tap a glowing enemy to target. Burn melts Block; Shatter breaks it; the Eclipse shifts every 3 turns.',
    'End Turn (E) when Energy runs out. Win, draft a card, then choose your next room on the map.',
  ][Math.min(ui.tutorialStep, 2)]} <button class="btn small" data-action="tutorial-next">${ui.tutorialStep >= 2 ? 'Got it' : 'Next'}</button> <button class="btn small" data-action="tutorial-skip">Skip</button></div>` : '';
  const stagedPlayer = ui.stagedFloaters?.player;
  const powers = combat.powers.map((p) => `<span class="chip power" title="${esc(POWER_META[p.id]?.label ?? p.id)}">${icon(POWER_META[p.id]?.icon ?? 'lantern', 13)} ${esc(POWER_META[p.id]?.label ?? p.id)}${p.n > 1 ? ` ×${p.n}` : ''}</span>`).join('');
  const pending = combat.pending ? `
    <div class="pending-banner">Choose ${combat.pending.count} card${combat.pending.count > 1 ? 's' : ''} to ${combat.pending.kind === 'exhaust' ? 'exhaust' : 'discard'} — click cards in your hand, then confirm.
      <button class="btn small" data-action="confirm-pending">Confirm</button>
    </div>` : '';
  const flowPips = Array.from({ length: 5 }, (_, i) => `<span class="flow-pip ${i < combat.flow ? 'on' : ''}"></span>`).join('');
  return `
  <section class="combat">
    ${eclipseBar}
    <div class="battlefield">
      <div class="player-side" data-player>
        <div class="player-art">${heroSvg(hero.art)}</div>
        <div class="player-name">${esc(hero.name)}</div>
        ${forecastPanel}
        ${hpBar(run.hp, run.maxHp, combat.playerBlock, forecast.total)}
        ${statusChips(combat.statuses)}
        ${powers ? `<div class="chips">${powers}</div>` : ''}
        <div class="floaters" data-floaters="player">${stagedPlayer ? `<div class="floater staged ${stagedPlayer.cls ?? ''}">${esc(stagedPlayer.text)}</div>` : ''}</div>
      </div>
      <div class="versus">${icon('sword', 30)}</div>
      <div class="enemy-side">${combat.enemies.map((e, i) => enemyHtml(e, i, ui, forecast.perEnemy[i])).join('')}</div>
    </div>
    ${phaseBanner}${comboBanner}${tutorial}
    <div class="status-legend" aria-label="Status glossary"><span>${icon('eclipse', 13)} Eclipse shifts every 3 turns</span><span>${icon('eye', 13)} Forecast = HP you will lose</span><span>${icon('flame', 13)} Burn melts Block</span><span>${icon('fang', 13)} Shatter breaks Block</span><span>${icon('flask', 13)} Toxin ticks</span></div>
    <div class="combat-hud">${relicBar}${potionBelt}</div>
    ${pending}
    <div class="combat-bottom">
      <div class="pile draw-pile" title="Draw pile">${icon('compass', 20)}<span>${combat.drawPile.length}</span><label>Draw</label></div>
      <div class="energy-orb" title="Energy"><span>${combat.energy}</span><label>/${combat.maxEnergy}</label></div>
      <div class="flow-meter" title="Flow: alternate card types to build Flow; Flow cards spend it for bonus effects">
        <label>Flow</label><div class="flow-pips">${flowPips}</div>
      </div>
      <div class="hand">${hand || '<div class="hand-empty">No cards in hand</div>'}</div>
      <button class="btn end-turn" data-action="end-turn" ${combat.over || combat.pending ? 'disabled' : ''}>End Turn<br><small>(E)</small></button>
      <div class="pile discard-pile" title="Discard pile">${icon('ink', 20)}<span>${combat.discardPile.length}</span><label>Discard</label></div>
      <div class="pile exhaust-pile" title="Exhaust pile">${icon('flame', 20)}<span>${combat.exhaustPile.length}</span><label>Exhaust</label></div>
    </div>
    <div class="combat-log" aria-live="polite">${run.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div class="turn-banner">Turn ${combat.turn}${combat.kind === 'elite' ? ' · ELITE' : combat.kind === 'actboss' ? ` · ${actForFloor(run.floor).short} BOSS` : combat.kind === 'boss' ? ' · FINAL BOSS' : ''} · ${esc(phase.name)}</div>
  </section>`;
}

function mapHtml(run, ui) {
  const available = new Set(availableNodes(run.map).map((n) => n.id));
  const W = 880;
  const H = 640;
  const pos = (node) => ({ x: 60 + node.x * (W - 120), y: H - 40 - ((node.floor - 1) / 14) * (H - 90) });
  // Act bands: three labelled territories, each capped by its boss gate.
  const bandY = (floor) => H - 40 - ((floor - 1) / 14) * (H - 90);
  let bands = '';
  for (const act of ACTS) {
    const top = bandY(act.floors[1]) - 34;
    const bottom = bandY(act.floors[0]) + 30;
    bands += `<rect class="act-band act-${act.act}" x="8" y="${top}" width="${W - 16}" height="${bottom - top}" rx="12"></rect>
      <text class="act-label" x="18" y="${top + 20}">${esc(act.name.toUpperCase())}</text>
      <text class="act-boss-label" x="${W - 18}" y="${top + 20}">BOSS: ${esc(act.boss)}</text>`;
  }
  let paths = bands;
  for (const row of run.map.floors) {
    for (const node of row) {
      for (const nxt of node.next) {
        const target = nodeById(run.map, nxt);
        const a = pos(node);
        const b = pos(target);
        const active = node.id === run.map.currentId;
        paths += `<path d="M${a.x} ${a.y} C ${a.x} ${a.y - 26}, ${b.x} ${b.y + 26}, ${b.x} ${b.y}" class="map-path ${active ? 'active' : ''} ${node.visited ? 'walked' : ''}"/>`;
      }
    }
  }
  let nodes = '';
  let currentLabel = '';
  for (const row of run.map.floors) {
    for (const node of row) {
      const p = pos(node);
      const meta = NODE_TYPES[node.type];
      const isAvailable = available.has(node.id) && !ui.readonly;
      const isCurrent = node.id === run.map.currentId;
      nodes += `<g class="map-node type-${node.type} ${isAvailable ? 'available' : ''} ${isCurrent ? 'current' : ''} ${node.visited ? 'visited' : ''}"
        transform="translate(${p.x},${p.y})" ${isAvailable ? `data-node="${node.id}" role="button" tabindex="0"` : ''}>
        <circle r="${node.type === 'boss' ? 22 : node.type === 'actboss' ? 19 : 15}"></circle>
        ${node.type === 'actboss' || node.type === 'boss' ? `<text class="boss-node-label" y="34">${esc(actForFloor(node.floor).boss)}</text>` : ''}
        <g transform="translate(-9,-9) scale(0.75)"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconPathFor(node.type)}</svg></g>
        <title>Floor ${node.floor}: ${esc(meta.label)}</title>
      </g>`;
      if (isCurrent) currentLabel = `<text class="you-are-here" x="${p.x}" y="${p.y - 24}">YOU ARE HERE</text>`;
    }
  }
  nodes += currentLabel;
  return `
  <section class="map-screen">
    <h2>The Descent — ${run.floor ? actForFloor(run.floor).name : 'Act I — The Shallows'} · Floor ${run.floor || 0} of 15${run.loop ? ` · Endless ${run.loop}` : ''}</h2>
    <p class="map-hint">${ui.readonly ? 'Your road so far. Each act ends at its boss gate; the crown waits at the top.' : 'Choose your next room. Every act ends in a boss fight (Relic + draft + a breather); elites guard relics; rest sites heal or upgrade.'}</p>
    <svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Run map">${paths}${nodes}</svg>
    <div class="map-legend">${Object.entries(NODE_TYPES).map(([type, meta]) => {
      const count = run.map.floors.flat().filter((n) => n.type === type).length;
      return `<span class="legend-item" title="${esc(meta.desc ?? '')}">${icon(meta.icon, 14)} ${esc(meta.label)}${count ? ` ×${count}` : ''}</span>`;
    }).join('')}<span class="legend-item walked-key">— road taken</span><span class="legend-item next-key">— next rooms glow</span></div>
    ${ui.readonly ? '<button class="btn" data-action="close-overlay">Back</button>' : ''}
  </section>`;
}

function iconPathFor(type) {
  const paths = {
    battle: '<path d="M5 19 L15 9"/><path d="M15 9 L19 3 L21 5 L16 10"/><path d="M4 14 l6 6 M3 21 l2-2"/>',
    elite: '<path d="M12 3 a7 7 0 0 1 7 7 c0 3-1.5 4.5-3 5.5 V19 H8 v-3.5 C6.5 14.5 5 13 5 10 a7 7 0 0 1 7-7 Z"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="11" r="1.4"/>',
    event: '<path d="M9 9 a3 3 0 1 1 4.6 2.3 C12.4 12 12 12.8 12 14.5"/><circle cx="12" cy="18" r="1.2"/>',
    shop: '<circle cx="12" cy="13" r="6"/><path d="M5 20 C8 17 16 17 19 20"/>',
    rest: '<path d="M12 3 C12 3 6 9 6 13.5 a6 6 0 0 0 12 0 C18 9 12 3 12 3 Z"/>',
    treasure: '<rect x="4" y="10" width="16" height="9" rx="1.5"/><path d="M4 10 C4 6 8 4 12 4 C16 4 20 6 20 10"/>',
    boss: '<path d="M4 17 L3 7 L8.5 11 L12 4 L15.5 11 L21 7 L20 17 Z"/><path d="M4 20 h16"/>',
    actboss: '<path d="M4 17 L3 7 L8.5 11 L12 4 L15.5 11 L21 7 L20 17 Z"/><path d="M4 20 h16"/>',
  };
  return paths[type] ?? paths.battle;
}

function rewardHtml(run, ui) {
  const r = run.rewards;
  const cards = r.cards.map((id) => cardHtml({ uid: 0, id, upgraded: false }, {})).join('');
  return `
  <section class="panel-screen">
    <h2>${r.actBoss ? 'Act Boss Defeated!' : 'Victory!'}</h2>
    ${r.actBoss ? `<p class="act-clear">${icon('crown', 16)} ${esc(actForFloor(run.floor).name)} cleared — the next act begins above. You recovered 25% HP.</p>` : ''}
    <p class="reward-line">${icon('pearl', 16)} +${r.gold} Pearls</p>
    ${r.relic || r.potion ? `<div class="reward-extras">
      ${r.relic ? `<span class="reward-extra relic-extra" title="${esc(RELICS[r.relic].text)}">${icon(RELICS[r.relic].icon, 20)} Relic: <strong>${esc(RELICS[r.relic].name)}</strong> — ${esc(RELICS[r.relic].text)}</span>` : ''}
      ${r.potion ? `<span class="reward-extra potion-extra" title="${esc(POTIONS[r.potion].text)}">${icon(POTIONS[r.potion].icon, 20)} Potion: <strong>${esc(POTIONS[r.potion].name)}</strong> — ${esc(POTIONS[r.potion].text)}</span>` : ''}
    </div>` : ''}
    <p>Choose a card to add to your deck, or skip it for Pearls:</p>
    <div class="reward-cards">${r.cards.map((id, i) => `<div class="reward-card" data-reward="${id}" role="button" tabindex="0">${cardHtml({ uid: 1000 + i, id, upgraded: false }, {})}</div>`).join('') || cards}</div>
    <button class="btn" data-action="skip-reward">Skip card · +${SKIP_REWARD_GOLD} Pearls</button>
  </section>`;
}

function shopHtml(run, ui) {
  const items = run.shop.items.map((item, i) => {
    if (item.kind === 'card') {
      return `<div class="shop-item ${item.sold ? 'sold' : ''} ${run.gold < item.price ? 'cant' : ''}" data-shop="${i}" role="button" tabindex="0">
        ${cardHtml({ uid: 2000 + i, id: item.id, upgraded: false }, { small: true })}
        <div class="price">${icon('pearl', 14)} ${item.price}${item.sold ? ' · SOLD' : ''}</div></div>`;
    }
    const def = item.kind === 'relic' ? RELICS[item.id] : POTIONS[item.id];
    return `<div class="shop-item ware ${item.sold ? 'sold' : ''} ${run.gold < item.price ? 'cant' : ''}" data-shop="${i}" role="button" tabindex="0">
      <div class="ware-icon">${icon(def.icon, 40)}</div>
      <div class="ware-name">${esc(def.name)}</div>
      <div class="ware-text">${esc(def.text)}</div>
      <div class="price">${icon('pearl', 14)} ${item.price}${item.sold ? ' · SOLD' : ''}</div></div>`;
  }).join('');
  return `
  <section class="panel-screen">
    <h2>The Merchant's Barge</h2>
    <p>"Pearls for power, diver. Everything must go — the tide is coming in."</p>
    <div class="shop-grid">${items}</div>
    <div class="shop-actions">
      <button class="btn" data-action="shop-remove" ${run.gold < run.shop.removePrice ? 'disabled' : ''}>Remove a card (${run.shop.removePrice} Pearls)</button>
      <button class="btn primary" data-action="leave-shop">Leave shop</button>
    </div>
    ${ui.shopRemoving ? `<div class="deck-picker"><h3>Choose a card to remove</h3><div class="deck-grid">${run.deck.map((c) => `<div class="deck-card" data-remove="${c.uid}" role="button" tabindex="0">${cardHtml(c, { small: true })}</div>`).join('')}</div><button class="btn" data-action="cancel-remove">Cancel</button></div>` : ''}
  </section>`;
}

function restHtml(run, ui) {
  return `
  <section class="panel-screen">
    <h2>Rest Site</h2>
    <p>A pocket of calm water around a drowned campfire that somehow still burns.</p>
    <div class="choice-row">
      <button class="btn big" data-rest="heal">${icon('flame', 20)} Rest<br><small>Heal ${Math.round(run.maxHp * 0.3)} HP</small></button>
      <button class="btn big" data-action="rest-smith">${icon('anchor', 20)} Smith<br><small>Upgrade a card</small></button>
      <button class="btn big" data-rest="meditate">${icon('bubble', 20)} Meditate<br><small>+4 Max HP</small></button>
    </div>
    ${ui.restSmithing ? `<div class="deck-picker"><h3>Choose a card to upgrade</h3><div class="deck-grid">${run.deck.filter((c) => !c.upgraded).map((c) => `<div class="deck-card" data-smith="${c.uid}" role="button" tabindex="0">${cardHtml(c, { small: true })}</div>`).join('')}</div><button class="btn" data-action="cancel-smith">Cancel</button></div>` : ''}
  </section>`;
}

function eventHtml(run, ui) {
  const event = run.event;
  return `
  <section class="panel-screen">
    <h2>${esc(event.title)}</h2>
    <p class="event-text">${esc(event.text)}</p>
    <div class="choice-col">
      ${event.choices.map((choice, i) => {
        const disabled = choice.needs && !choice.needs(run);
        return `<button class="btn choice" data-event="${i}" ${disabled ? 'disabled' : ''}><strong>${esc(choice.label)}</strong><small>${esc(choice.detail)}</small></button>`;
      }).join('')}
    </div>
    ${ui.eventPickingCard ? `<div class="deck-picker"><h3>Choose a card</h3><div class="deck-grid">${run.deck.filter((c) => ui.eventPickingCard === 'upgrade' ? !c.upgraded : true).map((c) => `<div class="deck-card" data-event-card="${c.uid}" role="button" tabindex="0">${cardHtml(c, { small: true })}</div>`).join('')}</div><button class="btn" data-action="cancel-event-card">Cancel</button></div>` : ''}
  </section>`;
}

function treasureHtml(run) {
  const t = run.treasure;
  return `
  <section class="panel-screen">
    <h2>Treasure!</h2>
    <div class="treasure-art">${icon('chest', 90)}</div>
    <p>${icon('pearl', 16)} +${t.gold} Pearls${t.relic ? `<br>Relic found: <strong>${esc(RELICS[t.relic].name)}</strong> — ${esc(RELICS[t.relic].text)}` : ''}</p>
    <button class="btn primary" data-action="leave-treasure">Continue the descent</button>
  </section>`;
}

function endHtml(run) {
  const s = run.stats;
  const summary = runSummary(run);
  const title = run.victory ? 'The Crown Is Yours' : 'The Deep Claims Another';
  const text = run.victory
    ? 'The Drowned Monarch sinks for the last time. You rise through black water with the Sunken Crown in your hands, and the trench, for once, lets you go.'
    : 'Your lantern gutters out on the trench floor. Somewhere above, the tide keeps its own counsel. The crown waits for the next diver.';
  return `
  <section class="panel-screen end-screen">
    <h2>${title}</h2>
    <div class="end-art">${icon(run.victory ? 'crown' : 'skull', 90)}</div>
    <p>${text}</p>
    <div class="stats-grid">
      <div><span>${run.floor}</span><label>Floors reached</label></div>
      <div><span>${s.combatsWon}</span><label>Combats won</label></div>
      <div><span>${s.elitesWon}</span><label>Elites slain</label></div>
      <div><span>${s.actBossesWon ?? 0}</span><label>Act bosses</label></div>
      <div><span>${s.cardsPlayed}</span><label>Cards played</label></div>
      <div><span>${s.damageDealt}</span><label>Damage dealt</label></div>
      <div><span>${s.goldEarned}</span><label>Pearls earned</label></div>
      <div><span>${run.deck.length}</span><label>Deck size</label></div>
      <div><span>${run.relics.length}</span><label>Relics</label></div>
    </div>
    <div class="run-summary"><span class="grade">Grade ${summary.grade}</span> · Score ${summary.score} · Best combo ×${s.maxCombo} · Flawless ${s.flawlessCombats}
    ${summary.achievements.length ? `<div class="achievements">${summary.achievements.map((a) => `<span class="achievement">${icon('crown', 13)} ${esc(a)}</span>`).join('')}</div>` : ''}
    <div class="replay-line">Replay code: <code>${esc(replayCode(run))}</code> (${summary.replayActions} actions — same seed + actions replay the same descent)</div></div>
    <p class="seed-line">Seed: ${esc(run.seed)} · Hero: ${esc(HEROES[run.heroId].name)}${run.loop ? ` · Endless loop ${run.loop}` : ''}</p>
    ${run.victory ? '<button class="btn primary big" data-action="endless">Continue Endless — harder foes, richer Pearls</button> ' : ''}
    <button class="btn primary big" data-action="new-run">Dive Again</button>
  </section>`;
}

function titleHtml(ui) {
  const counts = contentCounts();
  const heroes = Object.values(HEROES).map((hero) => `
    <div class="hero-card ${ui.heroId === hero.id ? 'selected' : ''}" data-hero="${hero.id}" role="button" tabindex="0">
      <div class="hero-art">${heroSvg(hero.art)}</div>
      <h3>${esc(hero.name)}</h3>
      <p>${esc(hero.blurb)}</p>
      <p class="hero-trait">${esc(hero.trait)}</p>
      <p class="hero-hp">${icon('flame', 14)} ${hero.maxHp} HP</p>
    </div>`).join('');
  return `
  <section class="title-screen">
    <h1 class="game-title">GLOOMCARDS</h1>
    <p class="game-subtitle">The Sunken Crown · a roguelike deckbuilder</p>
    <p class="title-blurb">Descend three acts of drowned rooms under a rotating Eclipse. Build a deck from the trench's strange gifts, read the damage forecast before every enemy strikes, break each act's boss, and take the crown from the Drowned Monarch — then dive Endless, or join his court forever.</p>
    <p class="content-counts">${icon('eclipse', 15)} ${counts.cards} cards · ${counts.relics} relics · ${counts.foes} foes · ${counts.potions} potions · 3 Acts + Endless · Eclipse tides &amp; damage forecast</p>
    <div class="hero-row">${heroes}</div>
    <div class="title-actions">
      <label class="seed-label">Seed <input class="seed-input" data-seed value="${esc(ui.seed)}" maxlength="24"></label>
      <button class="btn primary big" data-action="start-run">Begin the Descent</button>
      <button class="btn" data-action="daily">Daily Dive</button>
      ${ui.ascensionUnlocked > 0 ? `<button class="btn" data-action="ascension" title="Ascension: enemies gain +15% HP per level, rewards +10%">Ascension ${ui.ascension}</button>` : ''}
      <button class="btn" data-action="help">How to Play</button>
    </div>
    ${ui.best ? `<p class="best-line">Best descent: ${ui.best.victory ? 'the Crown claimed' : `Floor ${ui.best.floor}`} with ${esc(HEROES[ui.best.heroId]?.name ?? '')} (seed ${esc(ui.best.seed)})${ui.ascensionUnlocked > 0 ? ` · Ascension ${ui.ascensionUnlocked} unlocked` : ''}</p>` : ''}
    <p class="controls-hint">Mouse: click a card, then click a target. Keyboard: 1–9 play cards, arrows choose a target, Enter confirms, E ends the turn, D views your deck, M the map.</p>
  </section>`;
}

function deckOverlayHtml(run) {
  const groups = deckGrouped(run);
  const titles = { attack: 'Attacks', skill: 'Skills', power: 'Powers', curse: 'Curses' };
  const withPreview = ({ card, count }) => {
    const def = CARDS[card.id];
    const preview = !card.upgraded && def.up ? `<div class="upgrade-preview">Upgrade: ${esc(def.up.text)}</div>` : '';
    return `<div class="deck-entry">${cardHtml(card, { small: true })}${count > 1 ? `<span class="deck-count">×${count}</span>` : ''}${preview}</div>`;
  };
  const sections = Object.entries(groups)
    .filter(([, list]) => list.length)
    .map(([type, list]) => `<h3 class="deck-group-title">${titles[type]} (${list.reduce((s, e) => s + e.count, 0)})</h3><div class="deck-grid">${list.map(withPreview).join('')}</div>`)
    .join('');
  const relicLine = run.relics.length
    ? `<p class="deck-relics">${run.relics.map((id) => `<span class="relic-chip" title="${esc(RELICS[id].text)}">${icon(RELICS[id].icon, 14)} ${esc(RELICS[id].name)}</span>`).join('')}</p>`
    : '';
  return `
  <div class="overlay">
    <div class="overlay-panel wide">
      <h2>Your Deck (${run.deck.length} cards)</h2>
      ${relicLine}
      ${sections}
      <button class="btn" data-action="close-overlay">Close (Esc)</button>
    </div>
  </div>`;
}

function helpOverlayHtml() {
  return `
  <div class="overlay">
    <div class="overlay-panel">
      <h2>How to Play</h2>
      <ul class="help-list">
        <li><strong>Goal:</strong> clear 3 acts (15 floors) — Reef Leviathan, the Ink Sovereign, then the Drowned Monarch — and keep diving in Endless.</li>
        <li><strong>Combat:</strong> each turn you draw 5 cards and gain 3 Energy. Click a card to play it; attacks need a target — click the enemy.</li>
        <li><strong>Intents &amp; Forecast:</strong> the bubble above each enemy shows its next move; the Forecast above your HP (and each enemy's chip) is exactly the HP you will lose after Block, Shatter and Burn/Toxin ticks. A charging enemy shows next turn's hit.</li>
        <li><strong>Eclipse:</strong> every 3 turns the phase shifts — Gloam Tide (Attacks +2), Umbra (Skills +3 Block, Burn melts 3/stack), Corona (Burn/Toxin tick +2). Cards can shift it early.</li>
        <li><strong>Block</strong> absorbs damage but fades at the start of your next turn.</li>
        <li><strong>Flow (Mara):</strong> alternating card types builds Flow. Cards marked Flow spend it for bonus effects.</li>
        <li><strong>Toxin (Sef):</strong> poisoned enemies take damage each turn. Stack it, double it, siphon it.</li>
        <li><strong>Burn:</strong> melts 2 Block per stack at turn start, then burns for its stacks and fades by 1. Detonate it for burst.</li>
        <li><strong>Shatter:</strong> the next blocked hit breaks ALL Block first. Guardbreaker removes Block and turns it into your Block.</li>
        <li><strong>Combos &amp; phases:</strong> cards played this turn build a combo (Abyssal Drum pays Energy every 3rd). Elites enrage below half HP; every boss has Phase 2 at half HP, and the Monarch adds Phase 3 at a quarter.</li>
        <li><strong>The map:</strong> each act ends in a boss gate that pays a Relic, a draft and 25% healing. Elites drop Relics. Rest sites heal or upgrade. Shops sell cards, relics and potions. Win, then Continue Endless on a harder fresh map.</li>
        <li><strong>Keys &amp; touch:</strong> 1–9 play a card, arrows + Enter target, E end turn, D deck, M map, H help, Esc close. On touch, tap a card then tap a glowing enemy. Motion toggle respects reduced-motion.</li>
      </ul>
      <button class="btn" data-action="close-overlay">Close (Esc)</button>
    </div>
  </div>`;
}

export function renderApp(root, state) {
  const { run, ui } = state;
  let html = '<canvas id="bg-canvas" aria-hidden="true"></canvas>';
  if (!run) {
    html += titleHtml(ui);
  } else {
    html += topBar(run, ui);
    if (run.over) html += endHtml(run);
    else if (run.screen === 'combat') html += combatHtml(run, ui);
    else if (run.screen === 'reward') html += rewardHtml(run, ui);
    else if (run.screen === 'shop') html += shopHtml(run, ui);
    else if (run.screen === 'rest') html += restHtml(run, ui);
    else if (run.screen === 'event') html += eventHtml(run, ui);
    else if (run.screen === 'treasure') html += treasureHtml(run);
    else html += mapHtml(run, ui);
  }
  if (ui.message) html += `<div class="toast">${esc(ui.message)}</div>`;
  if (ui.overlay === 'deck' && run) html += deckOverlayHtml(run);
  if (ui.overlay === 'map' && run) html += `<div class="overlay"><div class="overlay-panel wide">${mapHtml(run, { ...ui, readonly: true })}</div></div>`;
  if (ui.overlay === 'help') html += helpOverlayHtml();
  root.innerHTML = html;
}

export function animateEvents(root, events, sfx) {
  let delay = 0;
  for (const event of events) {
    const at = delay;
    if (event.t === 'dmg') {
      delay += 90;
      setTimeout(() => {
        const holder = root.querySelector(`[data-floaters="${event.who === 'player' ? 'player' : `enemy-${event.index}`}"]`);
        if (holder) {
          const el = document.createElement('div');
          el.className = `floater ${event.amount === 0 ? 'blocked' : ''} ${event.amount >= 15 ? 'big' : ''}`;
          el.textContent = event.amount === 0 ? 'Blocked' : `-${event.amount}`;
          el.style.left = `${30 + Math.random() * 40}%`;
          holder.appendChild(el);
          setTimeout(() => el.remove(), 1100);
        }
        const card = event.who === 'player' ? root.querySelector('[data-player]') : root.querySelector(`[data-enemy="${event.index}"]`);
        if (card) {
          card.classList.remove('hit');
          void card.offsetWidth;
          card.classList.add('hit');
          if (event.who === 'player' && event.amount >= 12) {
            root.classList.remove('shake');
            void root.offsetWidth;
            root.classList.add('shake');
          }
        }
        if (event.amount === 0) sfx.blocked();
        else if (event.amount >= 15) sfx.bigHit();
        else sfx.hit();
      }, at);
    } else if (event.t === 'heal') {
      setTimeout(() => {
        const holder = root.querySelector('[data-floaters="player"]');
        if (holder) {
          const el = document.createElement('div');
          el.className = 'floater heal';
          el.textContent = `+${event.amount}`;
          holder.appendChild(el);
          setTimeout(() => el.remove(), 1100);
        }
        sfx.heal();
      }, at);
    } else if (event.t === 'play') setTimeout(() => sfx.playCard(), at);
    else if (event.t === 'block') setTimeout(() => sfx.block(), at);
    else if (event.t === 'death') setTimeout(() => sfx.death(), at);
    else if (event.t === 'flow' || event.t === 'flowSpend') setTimeout(() => sfx.flow(), at);
    else if (event.t === 'draw') setTimeout(() => sfx.draw(), at);
    else if (event.t === 'gold') setTimeout(() => sfx.coin(), at);
    else if (event.t === 'potion') setTimeout(() => sfx.potion(), at);
    else if (event.t === 'victory') setTimeout(() => sfx.victory(), at);
    else if (event.t === 'defeat') setTimeout(() => sfx.defeat(), at);
    else if (event.t === 'status' && event.status === 'toxin') setTimeout(() => sfx.poison(), at);
    else if (event.t === 'status' && event.status === 'burn') setTimeout(() => sfx.poison(), at);
    else if (event.t === 'shatter' || event.t === 'detonate' || event.t === 'burnMelt') {
      delay += 80;
      setTimeout(() => {
        const holder = root.querySelector(`[data-floaters="${event.who === 'player' ? 'player' : `enemy-${event.index}`}"]`);
        if (holder) {
          const el = document.createElement('div');
          el.className = 'floater big';
          el.textContent = event.t === 'shatter' ? `SHATTER -${event.amount} Block` : event.t === 'detonate' ? 'DETONATE!' : `Burn melts ${event.amount}`;
          holder.appendChild(el);
          setTimeout(() => el.remove(), 1200);
        }
        sfx.bigHit();
      }, at);
    } else if (event.t === 'drum' || event.t === 'flawless' || event.t === 'eclipseShift') setTimeout(() => sfx.flow(), at);
    else if (event.t === 'charge') setTimeout(() => sfx.charge(), at);
    else if (event.t === 'enrage') setTimeout(() => sfx.enrage(), at);
  }
}
