# makefun-best-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/CarmyLevi/makefun-best-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/CarmyLevi/makefun-best-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**GLOOMCARDS — The Sunken Crown** is a complete roguelike deckbuilder for
the browser. Descend fifteen floors of drowned rooms on a branching map:
fight deep-sea creatures whose intents you can read before they strike,
draft cards after every victory, buy relics and potions, rest, upgrade, and
take the crown from the Drowned Monarch — or join his court forever.

Two heroes, two ways to play: **Mara the Diver** builds Flow by alternating
card types and spends it on bonus effects; **Sef the Inkbound** stacks
Toxin, discards for value, and turns a messy hand into a weapon. The pool
holds 61 cards, 23 relics, 12 potions, 18 enemy types, 4 elites, 6 story
events, a shop, rest sites and a three-phase boss. Every run is seeded:
share a seed (and its replay code) and race the same descent.

**v3 — Burn & Shatter.** New statuses change how you read a guarded enemy:
**Burn** melts 2 Block per stack at turn start, then burns and fades;
**Shatter** makes the next blocked hit break ALL Block first. Eight new
cards (Ember Lash, Melt the Guard, Guardbreaker, Cinder Tide, Pressure
Furnace, Venom Bloom, Detonate the Deep, Sunken Nova), four relics (Ember
Crown, Shatter Lens, Abyssal Drum, Gilded Compass), two potions (Cinder
Flask, Shatter Tonic) and three enemies (Cinder Angler, Prism Wraith,
elite Cinder Warden) build whole new lines: melt a guard, shatter it,
detonate the burn. Elites enrage below half health, and at a quarter
health the Monarch's crown burns into **Phase 3** — Crownfire, Shatter
the Hull and a 30-damage Crownfall. A combo meter tracks cards played
this turn, the end screen grades your run (score, achievements, replay
code), a three-step first-dive tutorial teaches intents in-game, and a
Motion toggle plus `prefers-reduced-motion` support, bigger touch
targets, focus outlines and an aria-live combat log keep it playable
everywhere.

Combat depth to plan around: a potion belt (3 slots, 4 with the Wide
Potion Belt relic) holding heals, energy surges, block brews and worse;
a relic bar whose rules are real engine law — the Dawn Lantern makes your
first card each combat free, the Scavenger's Hook draws on every kill,
the Tidewall Charm carries half your Block over once per combat. The
deep keeps adding teeth: Needle Rays strike three times, Barnacle Brutes
buff themselves behind Block and Spines, and Choir Medusas summon the
brood. At half health the Drowned Monarch's crown cracks: Phase 2 grants
Might and Artifact, summons a courtier, and unlocks the Decree of Ruin
and a heavier Crownfall. The fifteen-floor map always offers a shop, an
event, an elite and a rest site among its branching rooms, and skipping a
card draft pays 15 Pearls instead. Win once and the deep pushes back:
three Ascension levels make enemies hardier and rewards richer, and your
best descent is remembered between visits.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no libraries: `game/index.html` plus its ES
modules run offline in any desktop browser. All art is inline SVG drawn by
code; all sound is synthesized with WebAudio.

- **Play a card** — click it, then click a target if it needs one
- **Keys** — 1–9 play cards, E ends the turn, D deck, M map, H help
- **Intents** — the bubble above each enemy shows its next move; plan Block
  around the big numbers, and beware the Monarch's Crownfall

## How it is built

- `game/src/engine.js` — pure rules, no DOM: combat, Flow, statuses,
  rewards, shop, rest sites, events and the full run loop. Node-testable.
- `game/src/cards.js` — the 61-card pool as data: costs, ops, upgrades.
- `game/src/enemies.js` — 18 enemy move tables (multi-hit, self-buff,
  summon, charge, Burn/Shatter and enrage/phase-3 patterns) and encounter
  bands by depth.
- `game/src/mapgen.js` — the branching fifteen-floor map (battle, elite,
  event, shop, rest, treasure, boss), always connected, always varied.
- `game/src/render.js` — every screen: battlefield with relic bar and
  potion belt, fanned hand, branching map with legend, card-draft rewards
  with rarity frames, shop, events, a deck viewer grouped by card type,
  and floating damage numbers.
- `game/src/art.js` — all SVG artwork: icons, heroes, creatures.
- `game/src/audio.js` — WebAudio-synthesized effects and the ambient loop.
- `game/src/main.js` — boot, input, backdrop, screenshot staging.
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored library.

```sh
node tests/engine.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The engine tests replay whole seeded runs with a greedy bot: the same seed
must produce the identical outcome twice, and across sixteen seeds the bot
wins some runs and loses others — the balance smoke test (v3 adds a
24-seed balance sim). Focused unit checks cover the potion belt, the Dawn
Lantern / Scavenger's Hook / Tidewall Charm / Wide Belt relic rules, the
boss Phase 2 trigger, the skip-for-Pearls draft, the map's node-type
guarantees, and v3's Burn melt + Shatter break, Guardbreaker/Detonate,
Ember Crown / Shatter Lens / Abyssal Drum, boss Phase 3, elite enrage,
and deterministic replay codes + run summaries. Screenshots in
`screenshots/` are real browser renders of the `?shot=` scenes listed in
`shots.json`: the Burn/Shatter cover fight (Cinder Angler, guarded
Barnacle Brute, Prism Wraith, combo ×4, relic bar, potion belt, status
legend) (1-combat), the branching map with legend and road taken (2-map),
a v3 card draft (Sunken Nova / Guardbreaker / Cinder Tide + Shatter Lens)
(3-reward), and the Monarch's Phase 3 under Crownfall 30 (4-boss).

---

<sub>Entered on [make.fun](https://make.fun/?ref=7e9rrhk8&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
