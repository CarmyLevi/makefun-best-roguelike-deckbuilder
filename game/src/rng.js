// Seeded randomness for GLOOMCARDS. Every shuffle, map, reward and enemy
// decision draws from one stream, so a run seed fully determines a run and
// the engine tests can replay identical runs twice.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let state = hashSeed(seed) || 1;
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    weighted(entries) {
      // entries: [[value, weight], ...]
      let total = 0;
      for (const [, w] of entries) total += w;
      let roll = next() * total;
      for (const [value, w] of entries) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return entries[entries.length - 1][0];
    },
    get state() {
      return state;
    },
  };
}

export function dailySeed(date = new Date()) {
  return `daily-${date.getUTCFullYear()}-${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
}

// A named sub-stream: fork('map') always yields the same sequence for the
// same parent seed, whatever order the parent was drawn in. The run uses one
// stream today; forks keep future systems (events, shop) from reshuffling
// the whole run when they change.
export function forkRng(seed, label) {
  return makeRng(`${seed}::${label}`);
}
