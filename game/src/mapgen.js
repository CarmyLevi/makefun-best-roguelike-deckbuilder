// Branching run map for GLOOMCARDS: fifteen floors in three acts, each act
// ending in its own boss, then Endless loops beyond the crown. Every node
// can reach the final boss and every node is reachable, so the road ahead
// is always a real choice between risk and recovery.

export const FLOORS = 15;

export const ACTS = [
  { act: 1, name: 'Act I — The Shallows', short: 'ACT I', floors: [1, 5], boss: 'Reef Leviathan' },
  { act: 2, name: 'Act II — The Ink Court', short: 'ACT II', floors: [6, 10], boss: 'The Ink Sovereign' },
  { act: 3, name: 'Act III — The Sunken Crown', short: 'ACT III', floors: [11, 15], boss: 'The Drowned Monarch' },
];

export function actForFloor(floor) {
  if (!floor || floor <= 5) return ACTS[0];
  if (floor <= 10) return ACTS[1];
  return ACTS[2];
}

export const NODE_TYPES = {
  battle: { label: 'Battle', icon: 'sword', desc: 'Fight for Pearls and a card draft' },
  elite: { label: 'Elite', icon: 'skull', desc: 'Hard fight, drops a Relic' },
  event: { label: '? Event', icon: 'question', desc: 'A story choice with real outcomes' },
  shop: { label: 'Shop', icon: 'pearl', desc: 'Buy cards, Relics, potions; remove a card' },
  rest: { label: 'Rest Site', icon: 'flame', desc: 'Heal, upgrade a card, or gain Max HP' },
  treasure: { label: 'Treasure', icon: 'chest', desc: 'Free Pearls and a Relic' },
  actboss: { label: 'Act Boss', icon: 'crown', desc: 'The boss of this act: win a Relic, a draft and a breather' },
  boss: { label: 'The Drowned Monarch', icon: 'crown', desc: 'The three-phase final boss of Act III' },
};

function nodeTypeFor(floor, rng, index = 0) {
  if (floor === 1) return 'battle';
  if (floor === FLOORS) return 'boss';
  if (floor === 5 || floor === 10) return 'actboss';
  if (floor === 8) return 'treasure';
  if (floor === FLOORS - 1) return 'rest';
  // A rest site is guaranteed before each act boss (floors 4 and 9).
  if ((floor === 4 || floor === 9) && index === 0) return 'rest';
  const weights = [
    ['battle', 46],
    ['event', 18],
    ['rest', floor >= 4 ? 12 : 4],
    ['shop', floor >= 3 ? 10 : 0],
    ['elite', floor >= 5 ? 13 : 0],
    ['treasure', 3],
  ];
  return rng.weighted(weights);
}

export function generateMap(rng) {
  const floors = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    // Act-boss floors (5, 10) and the final boss floor are single gates:
    // every road through the act must face its boss.
    const count = (floor === FLOORS || floor === 5 || floor === 10) ? 1 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${floor}n${i}`,
        floor,
        index: i,
        x: count === 1 ? 0.5 : 0.12 + (0.76 * i) / (count - 1) + (rng.next() - 0.5) * 0.05,
        type: nodeTypeFor(floor, rng, i),
        next: [],
        visited: false,
      });
    }
    floors.push(row);
  }
  // Variety guarantee: every descent offers at least one shop, one event and
  // one elite, so the branching choice is never all battles. Convert the
  // first battle node on an eligible floor (seeded order) when one is missing.
  const allNodes = floors.flat();
  const ensureType = (type, minFloor) => {
    if (allNodes.some((n) => n.type === type)) return;
    const candidates = rng.shuffle(allNodes.filter((n) => n.type === 'battle' && n.floor >= minFloor && n.floor < FLOORS - 1));
    if (candidates.length) candidates[0].type = type;
  };
  ensureType('shop', 3);
  ensureType('event', 2);
  ensureType('elite', 5);
  ensureType('rest', 4);
  // Edges: each node links to the nearest node(s) above; then any node above
  // left without a parent adopts the nearest node below, keeping the whole
  // map connected from floor 1 to the boss.
  for (let f = 0; f < FLOORS - 1; f++) {
    const here = floors[f];
    const above = floors[f + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      const hasParent = here.some((n) => n.next.includes(up.id));
      if (!hasParent) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
    for (const node of here) node.next = [...new Set(node.next)];
  }
  return { floors, currentId: null };
}

export function nodeById(map, id) {
  for (const row of map.floors) {
    const found = row.find((n) => n.id === id);
    if (found) return found;
  }
  return null;
}

export function availableNodes(map) {
  if (!map.currentId) return map.floors[0].slice();
  const current = nodeById(map, map.currentId);
  if (!current) return [];
  return current.next.map((id) => nodeById(map, id)).filter(Boolean);
}

export function mapStats(map) {
  const counts = {};
  let paths = 0;
  for (const row of map.floors) {
    for (const node of row) {
      counts[node.type] = (counts[node.type] ?? 0) + 1;
      paths += node.next.length;
    }
  }
  return { counts, paths, floors: map.floors.length };
}

export function reachableToBoss(map) {
  // Reverse walk from the boss: true when every floor-1 node can reach it.
  const parents = new Map();
  for (const row of map.floors) {
    for (const node of row) {
      for (const nxt of node.next) {
        if (!parents.has(nxt)) parents.set(nxt, []);
        parents.get(nxt).push(node.id);
      }
    }
  }
  const boss = map.floors[FLOORS - 1][0];
  const seen = new Set([boss.id]);
  const queue = [boss.id];
  while (queue.length) {
    const id = queue.pop();
    for (const p of parents.get(id) ?? []) {
      if (!seen.has(p)) {
        seen.add(p);
        queue.push(p);
      }
    }
  }
  return map.floors[0].every((n) => seen.has(n.id));
}
