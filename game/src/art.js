// All artwork for GLOOMCARDS is inline SVG drawn by code: card icons, the
// two heroes, and the deep-sea creatures. No image files ship with the game,
// so every screenshot is a render of this code and nothing else.

const ICON_PATHS = {
  harpoon: '<path d="M4 20 L16 8"/><path d="M16 8 L20 4 L19 10 L14 11 Z"/><path d="M7 15 l3 3"/>',
  shield: '<path d="M12 3 L19 5 V11 C19 16 16 19 12 21 C8 19 5 16 5 11 V5 Z"/>',
  lantern: '<path d="M9 3 h6"/><path d="M10 3 v3 h4 V3"/><rect x="8" y="6" width="8" height="11" rx="2"/><path d="M12 9 c1.6 1.8 1.6 3.4 0 5 c-1.6-1.6-1.6-3.2 0-5 Z"/><path d="M9 21 h6"/>',
  ink: '<path d="M12 3 C12 3 6 10 6 14 a6 6 0 0 0 12 0 C18 10 12 3 12 3 Z"/><path d="M9.5 14.5 a2.5 2.5 0 0 0 2.5 2.5"/>',
  veil: '<path d="M4 18 C4 10 8 4 12 4 C16 4 20 10 20 18"/><path d="M8 18 C8 12 10 9 12 9 C14 9 16 12 16 18"/><path d="M4 21 h16"/>',
  drop: '<path d="M12 3 C12 3 6.5 9.5 6.5 14 a5.5 5.5 0 0 0 11 0 C17.5 9.5 12 3 12 3 Z"/>',
  wave: '<path d="M2 9 C5 6 8 6 11 9 C14 12 17 12 20 9"/><path d="M2 15 C5 12 8 12 11 15 C14 18 17 18 20 15"/>',
  hook: '<path d="M14 3 v8 a5 5 0 1 1 -10 0"/><path d="M14 3 l3 3 M14 3 l-3 3"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7 v13"/><path d="M5 13 a7 7 0 0 0 14 0"/><path d="M5 13 l-2-1 M5 13 l1-3 M19 13 l2-1 M19 13 l-1-3"/><path d="M8 10 h8"/>',
  swirl: '<path d="M12 12 m-1.5 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a6 6 0 1 1 12 0 a8.5 8.5 0 1 1 -17 0"/>',
  fang: '<path d="M6 3 C6 10 8 16 12 21 C16 16 18 10 18 3 C15 5 9 5 6 3 Z"/>',
  bubble: '<circle cx="9" cy="14" r="5"/><circle cx="17" cy="8" r="3.5"/><circle cx="18" cy="17" r="2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15 9 L13 13 L9 15 L11 11 Z"/>',
  shell: '<path d="M4 18 C4 10 8 5 12 5 C16 5 20 10 20 18 Z"/><path d="M12 5 v13 M7.5 7 L9 18 M16.5 7 L15 18"/>',
  sonar: '<circle cx="7" cy="17" r="1.6"/><path d="M7 12 a5 5 0 0 1 5 5"/><path d="M7 7 a10 10 0 0 1 10 10"/><path d="M7 2 a15 15 0 0 1 15 15"/>',
  pearl: '<circle cx="12" cy="13" r="6"/><path d="M9.5 10.5 a3 3 0 0 1 2-2"/><path d="M5 20 C8 17 16 17 19 20"/>',
  coral: '<path d="M12 21 V11"/><path d="M12 14 C9 13 7 11 7 7"/><path d="M12 12 C15 11 17 9 17 5"/><path d="M7 7 c-1-1-1-2.5 0-3.5 M17 5 c1-1 1-2.5 0-3.5"/>',
  flask: '<path d="M10 3 h4"/><path d="M11 3 v5 L6.5 17 a2.4 2.4 0 0 0 2.1 3.5 h6.8 a2.4 2.4 0 0 0 2.1-3.5 L13 8 V3"/><path d="M8.5 14 h7"/>',
  sword: '<path d="M5 19 L15 9"/><path d="M15 9 L19 3 L21 5 L16 10"/><path d="M4 14 l6 6 M3 21 l2-2"/>',
  skull: '<path d="M12 3 a7 7 0 0 1 7 7 c0 3-1.5 4.5-3 5.5 V19 H8 v-3.5 C6.5 14.5 5 13 5 10 a7 7 0 0 1 7-7 Z"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="11" r="1.4"/><path d="M11 19 v-2 M13 19 v-2"/>',
  question: '<path d="M9 9 a3 3 0 1 1 4.6 2.3 C12.4 12 12 12.8 12 14.5"/><circle cx="12" cy="18" r="1.2"/>',
  flame: '<path d="M12 3 C12 3 6 9 6 13.5 a6 6 0 0 0 12 0 C18 9 12 3 12 3 Z"/><path d="M12 21 a3.2 3.2 0 0 1 -3-3.4 C9 15 12 12.5 12 12.5 C12 12.5 15 15 15 17.6 A3.2 3.2 0 0 1 12 21 Z"/>',
  chest: '<rect x="4" y="10" width="16" height="9" rx="1.5"/><path d="M4 10 C4 6 8 4 12 4 C16 4 20 6 20 10"/><rect x="10.5" y="12" width="3" height="4" rx="1"/>',
  crown: '<path d="M4 17 L3 7 L8.5 11 L12 4 L15.5 11 L21 7 L20 17 Z"/><path d="M4 20 h16"/>',
  eye: '<path d="M2.5 12 C5.5 6.5 9 4 12 4 C15 4 18.5 6.5 21.5 12 C18.5 17.5 15 20 12 20 C9 20 5.5 17.5 2.5 12 Z"/><circle cx="12" cy="12" r="3.2"/>',
  eclipse: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5 a7.5 7.5 0 0 1 0 15 a9 9 0 0 1 0-15 Z"/><path d="M12 1.5 v2 M12 20.5 v2 M1.5 12 h2 M20.5 12 h2 M4.5 4.5 l1.4 1.4 M18.1 18.1 l1.4 1.4 M19.5 4.5 l-1.4 1.4 M5.9 18.1 l-1.4 1.4"/>',
};

export function icon(name, size = 20) {
  const path = ICON_PATHS[name] ?? ICON_PATHS.pearl;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// Creature portraits: layered silhouettes with a glowing eye, tinted per
// enemy. Drawn big and simple so intents and HP stay readable at a glance.
export function creatureSvg(art, hue, opts = {}) {
  const body = `hsl(${hue} 55% 42%)`;
  const dark = `hsl(${hue} 60% 26%)`;
  const glow = `hsl(${(hue + 60) % 360} 95% 72%)`;
  const eye = `<circle cx="50" cy="46" r="5" fill="${glow}"/><circle cx="50" cy="46" r="2.2" fill="#0a1420"/>`;
  const shapes = {
    eel: `<path d="M15 70 C25 40 45 25 62 30 C78 35 82 52 70 60 C58 68 45 60 50 48" fill="none" stroke="${body}" stroke-width="13" stroke-linecap="round"/><path d="M62 30 l14-8-3 13z" fill="${dark}"/><circle cx="66" cy="34" r="4.5" fill="${glow}"/><circle cx="66" cy="34" r="2" fill="#0a1420"/><path d="M74 44 l7 3-7 3z" fill="${glow}"/>`,
    crab: `<ellipse cx="50" cy="58" rx="26" ry="17" fill="${body}"/><path d="M26 52 C14 44 10 32 16 24 C22 32 26 40 28 46Z" fill="${dark}"/><path d="M74 52 C86 44 90 32 84 24 C78 32 74 40 72 46Z" fill="${dark}"/><path d="M30 72 l-8 10 M42 74 l-4 11 M58 74 l4 11 M70 72 l8 10" stroke="${dark}" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="52" r="4" fill="${glow}"/><circle cx="58" cy="52" r="4" fill="${glow}"/><circle cx="42" cy="52" r="1.8" fill="#0a1420"/><circle cx="58" cy="52" r="1.8" fill="#0a1420"/><path d="M42 64 q8 5 16 0" stroke="${dark}" stroke-width="3" fill="none"/>`,
    jelly: `<path d="M26 46 C26 28 37 16 50 16 C63 16 74 28 74 46 C66 40 60 46 50 40 C40 46 34 40 26 46Z" fill="${body}" opacity="0.92"/><path d="M34 48 C32 60 38 68 34 80 M46 50 C44 62 50 70 46 82 M58 50 C56 62 62 70 58 82 M68 48 C66 58 71 66 68 76" stroke="${body}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"/><circle cx="43" cy="34" r="3.6" fill="${glow}"/><circle cx="57" cy="34" r="3.6" fill="${glow}"/><circle cx="43" cy="34" r="1.6" fill="#0a1420"/><circle cx="57" cy="34" r="1.6" fill="#0a1420"/>`,
    angler: `<ellipse cx="48" cy="58" rx="28" ry="20" fill="${body}"/><path d="M70 52 l16-6-4 12 4 12-16-6z" fill="${dark}"/><path d="M40 40 C44 26 56 20 66 24" stroke="${dark}" stroke-width="4" fill="none"/><circle cx="68" cy="25" r="6" fill="${glow}"/><circle cx="68" cy="25" r="2.4" fill="#0a1420"/><path d="M28 62 l6-6 4 7 5-7 4 7 5-6" stroke="#eaf6ff" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="38" cy="52" r="3.4" fill="${glow}"/>`,
    urchin: `<circle cx="50" cy="56" r="20" fill="${dark}"/>${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const x1 = 50 + Math.cos(a) * 18; const y1 = 56 + Math.sin(a) * 18; const x2 = 50 + Math.cos(a) * 32; const y2 = 56 + Math.sin(a) * 32; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${body}" stroke-width="3.4" stroke-linecap="round"/>`; }).join('')}<circle cx="44" cy="52" r="3.4" fill="${glow}"/><circle cx="56" cy="52" r="3.4" fill="${glow}"/><circle cx="44" cy="52" r="1.5" fill="#0a1420"/><circle cx="56" cy="52" r="1.5" fill="#0a1420"/>`,
    squid: `<path d="M34 44 C34 26 42 16 50 16 C58 16 66 26 66 44 C60 50 40 50 34 44Z" fill="${body}"/><path d="M36 50 C30 62 34 72 28 84 M45 52 C42 64 47 74 43 86 M55 52 C52 64 57 74 53 86 M64 50 C58 62 62 72 56 84" stroke="${body}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="43" cy="36" r="4" fill="${glow}"/><circle cx="57" cy="36" r="4" fill="${glow}"/><circle cx="43" cy="36" r="1.8" fill="#0a1420"/><circle cx="57" cy="36" r="1.8" fill="#0a1420"/>`,
    moray: `<path d="M20 76 C20 52 34 38 52 34 C70 30 82 40 80 52 C78 64 64 66 56 58" fill="none" stroke="${body}" stroke-width="14" stroke-linecap="round"/><path d="M80 52 l10 4-10 6z" fill="${dark}"/><path d="M74 56 l4 5 3-6" stroke="#eaf6ff" stroke-width="2.6" fill="none"/><circle cx="70" cy="44" r="4" fill="${glow}"/><circle cx="70" cy="44" r="1.8" fill="#0a1420"/>`,
    acolyte: `<path d="M50 14 C62 14 68 26 66 40 L74 82 L26 82 L34 40 C32 26 38 14 50 14Z" fill="${dark}"/><path d="M50 20 C58 20 62 28 61 38 C55 44 45 44 39 38 C38 28 42 20 50 20Z" fill="${body}"/><circle cx="45" cy="32" r="2.8" fill="${glow}"/><circle cx="55" cy="32" r="2.8" fill="${glow}"/><path d="M50 50 v22 M42 60 h16" stroke="${glow}" stroke-width="3" stroke-linecap="round"/>`,
    ray: `<path d="M50 22 C70 30 88 48 92 66 C76 60 64 66 50 60 C36 66 24 60 8 66 C12 48 30 30 50 22Z" fill="${body}"/><path d="M50 60 C52 72 58 80 66 88" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M66 88 l8-2-4 7z" fill="${glow}"/><circle cx="42" cy="42" r="4" fill="${glow}"/><circle cx="58" cy="42" r="4" fill="${glow}"/><circle cx="42" cy="42" r="1.8" fill="#0a1420"/><circle cx="58" cy="42" r="1.8" fill="#0a1420"/><path d="M24 52 l-8 4 M76 52 l8 4" stroke="${glow}" stroke-width="3" stroke-linecap="round"/>`,
    golem: `<path d="M30 86 L34 52 L28 36 L42 26 L58 26 L72 36 L66 52 L70 86Z" fill="${dark}"/><circle cx="36" cy="44" r="6" fill="${body}"/><circle cx="64" cy="44" r="6" fill="${body}"/><circle cx="50" cy="34" r="5" fill="${body}"/><circle cx="44" cy="48" r="3.4" fill="${glow}"/><circle cx="56" cy="48" r="3.4" fill="${glow}"/><path d="M40 62 h20 M34 74 h32" stroke="${body}" stroke-width="4" stroke-linecap="round"/><path d="M28 36 l-8-8 M72 36 l8-8" stroke="${body}" stroke-width="5" stroke-linecap="round"/>`,
    medusa: `<path d="M28 42 C28 24 38 12 50 12 C62 12 72 24 72 42 C64 36 58 42 50 36 C42 42 36 36 28 42Z" fill="${body}"/><path d="M36 14 l4-7 5 6 5-7 5 7 5-6 4 7" stroke="${glow}" stroke-width="3.4" fill="none" stroke-linejoin="round"/><path d="M32 46 C28 58 34 66 30 80 M44 48 C42 60 47 68 44 84 M56 48 C54 60 59 68 56 84 M68 46 C64 58 70 66 66 80" stroke="${body}" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="43" cy="30" r="3.6" fill="${glow}"/><circle cx="57" cy="30" r="3.6" fill="${glow}"/><circle cx="50" cy="56" r="5" fill="${glow}" opacity="0.9"/>`,
    shark: `<path d="M14 56 C30 40 52 34 72 40 L88 30 L84 48 C88 54 84 62 76 64 C58 76 32 74 14 56Z" fill="${body}"/><path d="M14 56 L4 44 L8 58 L4 72Z" fill="${dark}"/><path d="M46 40 L56 26 L60 42Z" fill="${dark}"/><path d="M70 52 l5 6 4-7 5 6" stroke="#eaf6ff" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="66" cy="46" r="3.6" fill="${glow}"/><circle cx="66" cy="46" r="1.6" fill="#0a1420"/>`,
    mimic: `<rect x="24" y="38" width="52" height="38" rx="6" fill="${dark}"/><path d="M24 44 C24 28 36 20 50 20 C64 20 76 28 76 44Z" fill="${body}"/><path d="M28 44 l6 7 6-7 6 7 6-7 6 7 6-7 6 7" stroke="#ffe9a8" stroke-width="3.4" fill="none" stroke-linejoin="round"/><circle cx="42" cy="34" r="3.4" fill="${glow}"/><circle cx="58" cy="34" r="3.4" fill="${glow}"/><rect x="45" y="56" width="10" height="12" rx="2" fill="#ffe9a8"/>`,
    monarch: `<path d="M50 30 C64 30 72 42 70 56 L78 86 L22 86 L30 56 C28 42 36 30 50 30Z" fill="${dark}"/><path d="M36 30 L32 12 L44 22 L50 8 L56 22 L68 12 L64 30Z" fill="#f4c95d"/><path d="M50 34 C58 34 62 42 61 50 C55 56 45 56 39 50 C38 42 42 34 50 34Z" fill="${body}"/><circle cx="45" cy="45" r="3" fill="${glow}"/><circle cx="55" cy="45" r="3" fill="${glow}"/><path d="M74 50 l8-16 M82 34 l-3 8" stroke="#f4c95d" stroke-width="4" stroke-linecap="round"/><circle cx="83" cy="32" r="4" fill="${glow}"/><path d="M38 66 h24" stroke="#f4c95d" stroke-width="3.4" stroke-linecap="round"/>`,
    leviathan: `<path d="M12 62 C26 38 50 28 72 34 L90 22 L84 42 C88 50 84 60 74 62 C56 74 30 76 12 62Z" fill="${body}"/><path d="M12 62 L3 48 L7 62 L3 76Z" fill="${dark}"/><path d="M34 36 L42 18 L48 34Z M52 33 L62 16 L66 34Z" fill="${dark}"/><path d="M68 50 l5 7 4-8 5 7" stroke="#eaf6ff" stroke-width="3.2" fill="none" stroke-linejoin="round"/><circle cx="64" cy="43" r="4" fill="${glow}"/><circle cx="64" cy="43" r="1.8" fill="#0a1420"/><path d="M22 66 C34 72 52 72 66 64" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="52" r="4" fill="${glow}" opacity="0.7"/><circle cx="42" cy="58" r="3" fill="${glow}" opacity="0.7"/>`,
    sovereign: `<path d="M34 42 C34 24 42 14 50 14 C58 14 66 24 66 42 C60 48 40 48 34 42Z" fill="${dark}"/><path d="M38 16 L34 5 L44 12 L50 3 L56 12 L66 5 L62 16Z" fill="#f4c95d"/><path d="M36 48 C28 60 34 72 26 86 M45 50 C42 64 47 74 42 88 M55 50 C52 64 57 74 53 88 M64 48 C58 60 64 72 56 86" stroke="${body}" stroke-width="5.4" fill="none" stroke-linecap="round"/><circle cx="43" cy="32" r="4" fill="${glow}"/><circle cx="57" cy="32" r="4" fill="${glow}"/><circle cx="43" cy="32" r="1.8" fill="#0a1420"/><circle cx="57" cy="32" r="1.8" fill="#0a1420"/><circle cx="50" cy="58" r="6" fill="${glow}"/><path d="M50 52 v-8" stroke="#f4c95d" stroke-width="3.4" stroke-linecap="round"/><circle cx="50" cy="50" r="44" fill="none" stroke="${glow}" stroke-width="1.6" stroke-dasharray="3 6" opacity="0.55"/>`,
  };
  const phase2 = opts.phase2 && art === 'monarch'
    ? `<circle cx="50" cy="52" r="46" fill="none" stroke="#ff6b6b" stroke-width="2.4" stroke-dasharray="6 5" opacity="0.9"/><path d="M14 84 C26 74 36 82 50 74 C64 82 74 74 86 84" stroke="#ff6b6b" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="50" cy="10" r="4.5" fill="#ff6b6b"/><path d="M22 70 C28 60 24 52 30 44 M78 70 C72 60 76 52 70 44" stroke="#ff9d5c" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : '';
  return `<svg class="creature" viewBox="0 0 100 100" aria-hidden="true">${phase2}${shapes[art] ?? shapes.jelly}</svg>`;
}

export function heroSvg(art) {
  if (art === 'inkbound') {
    return `<svg class="creature hero-art" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 12 C62 12 68 24 66 38 L74 84 L26 84 L34 38 C32 24 38 12 50 12Z" fill="#3b2450"/>
      <path d="M50 18 C58 18 62 26 61 36 C55 42 45 42 39 36 C38 26 42 18 50 18Z" fill="#cdb4e8"/>
      <circle cx="45" cy="30" r="2.8" fill="#2a1240"/><circle cx="55" cy="30" r="2.8" fill="#2a1240"/>
      <path d="M30 60 C40 52 60 52 70 60" stroke="#8a5fc0" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="62" r="5" fill="#b388ff"/>
      <path d="M70 44 C80 40 84 48 80 56" stroke="#2a1240" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="creature hero-art" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="34" r="17" fill="#b08a4a"/>
    <circle cx="50" cy="34" r="12.5" fill="#17384a"/>
    <circle cx="45" cy="32" r="2.6" fill="#aee9ff"/><circle cx="55" cy="32" r="2.6" fill="#aee9ff"/>
    <path d="M34 52 C40 46 60 46 66 52 L70 84 L30 84Z" fill="#1d4e5f"/>
    <path d="M50 52 v32" stroke="#b08a4a" stroke-width="4"/>
    <path d="M68 56 l10-14" stroke="#b08a4a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="80" cy="40" r="5" fill="#ffd97a"/>
    <path d="M30 58 l-8 10" stroke="#1d4e5f" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

export const STATUS_META = {
  vulnerable: { label: 'Vulnerable', icon: 'fang', color: '#ff7a7a', desc: 'Takes 50% more damage from attacks.' },
  weak: { label: 'Weak', icon: 'wave', color: '#ffd97a', desc: 'Deals 25% less attack damage.' },
  toxin: { label: 'Toxin', icon: 'flask', color: '#8dff6a', desc: 'Takes this much damage at the start of its turn, then fades by 1.' },
  might: { label: 'Might', icon: 'sword', color: '#ff9d5c', desc: 'Attacks deal this much extra damage.' },
  spines: { label: 'Spines', icon: 'shell', color: '#7ae0ff', desc: 'Attackers take this much damage back.' },
  regen: { label: 'Regen', icon: 'coral', color: '#7affb0', desc: 'Heals this much at the start of its turn, then fades by 1.' },
  frail: { label: 'Frail', icon: 'veil', color: '#c9a7ff', desc: 'Gains 25% less Block.' },
  artifact: { label: 'Artifact', icon: 'pearl', color: '#ffe9a8', desc: 'Negates the next debuff.' },
  burn: { label: 'Burn', icon: 'flame', color: '#ff9d5c', desc: 'Melts 2 Block per stack (3 in Umbra), takes Burn damage at turn start (+2 in Corona), then fades by 1.' },
  shatter: { label: 'Shatter', icon: 'fang', color: '#ffd97a', desc: 'The next blocked hit breaks ALL Block first. Consumes 1 Shatter.' },
};

export const POWER_META = {
  glow: { label: 'Bioluminescence', icon: 'lantern' },
  engine: { label: 'Tidal Engine', icon: 'swirl' },
  echo: { label: 'Echo Chamber', icon: 'sonar' },
  mastery: { label: 'Harpoon Mastery', icon: 'harpoon' },
  livingink: { label: 'Living Ink', icon: 'ink' },
  tidecaller: { label: 'Tidecaller', icon: 'wave' },
  furnace: { label: 'Pressure Furnace', icon: 'flame' },
  eclipseWard: { label: 'Umbral Engine', icon: 'eclipse' },
  tritide: { label: 'Crown of Three Tides', icon: 'crown' },
};
