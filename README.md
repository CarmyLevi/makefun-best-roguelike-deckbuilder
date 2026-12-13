# makefun-best-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/CarmyLevi/makefun-best-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/CarmyLevi/makefun-best-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**GLOOMCARDS — The Sunken Crown** is a complete roguelike deckbuilder for
the browser. Descend **three acts** of drowned rooms on a branching map —
Act I: The Shallows, Act II: The Ink Court, Act III: The Sunken Crown —
each ending in its own boss gate. Fight deep-sea creatures whose intents
and exact damage forecast you can read before they strike, draft cards
after every victory, buy relics and potions, rest, upgrade, take the
crown from the Drowned Monarch, then keep diving in **Endless** — or join
his court forever.

Two heroes, two ways to play: **Mara the Diver** builds Flow by alternating
card types and spends it on bonus effects; **Sef the Inkbound** stacks
Toxin, discards for value, and turns a messy hand into a weapon. The pool
holds **78 cards, 31 relics, 15 potions, 29 foes** (22 regulars, 5 elites,
2 act bosses and the three-phase final boss), 6 story events, a shop and
rest sites. Every run is seeded: share a seed (and its replay code) and
race the same descent.

**v4 — Eclipse tides, damage forecast, 3 acts + Endless.** Every 3 turns
the **Eclipse** rotates — **Gloam Tide** (Attacks +2), **Umbra** (Skills
+3 Block, Burn melts 3 per stack), **Corona** (Burn/Toxin tick +2) — and
17 new cards read, shift and cash in the phase (Gloam Strike, Turn the
Tide, Cinder Break's Burn+Shatter scaling, Eclipse Nova, the Crown of
Three Tides). Above your HP bar a live **damage forecast** shows exactly
the HP you will lose next enemy phase — per-enemy chips included — after
Block, Shatter breaks, Might/Weak/Vulnerable and enemies dying to their
own Burn/Toxin ticks; charging foes forecast next turn's hit. Forecast
cards (Tidewall Forecast, Read the Deep), 8 new relics (Eclipse Prism,
Forecast Compass, Corona Crown, Shatter Prism…), 3 new potions (Eclipse
Draught, Corona Flask, Forecast Tonic) and 11 new foes (elite Eclipse
Warden, Gloam Ray, Forge Golem…) make the forecast a weapon, not just a
warning. Act bosses — the **Reef Leviathan** and the **Ink Sovereign** —
gate floors 5 and 10 with Phase 2 surges and pay a Relic, a draft and
25% healing; beating the Monarch unlocks **Endless** loops on fresh,
hardier maps.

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
- **Intents & Forecast** — the bubble above each enemy shows its next move
  and its forecast chip; the panel above your HP is the exact HP you will
  lose. Plan Block around it, ride the Eclipse phase, and beware Crownfall

## How it is built

- `game/src/engine.js` — pure rules, no DOM: combat, Flow, statuses,
  Eclipse tides, the damage forecast, rewards, shop, rest sites, events,
  act bosses, Endless loops and the full run loop. Node-testable.
- `game/src/cards.js` — the 78-card pool as data: costs, ops, upgrades.
- `game/src/enemies.js` — 29 foe move tables (multi-hit, self-buff,
  summon, charge, Burn/Shatter, enrage and boss-phase patterns) and
  encounter bands by depth, including the two act bosses.
- `game/src/mapgen.js` — the branching fifteen-floor map in 3 labelled
  acts (battle, elite, event, shop, rest, treasure, act-boss gates at
  floors 5/10, final boss), always connected, always varied.
- `game/src/render.js` — every screen: battlefield with Eclipse bar,
  forecast panel and per-enemy forecast chips, relic bar and potion belt,
  fanned hand, the 3-act map with boss gates and legend, card-draft
  rewards with rarity frames, shop, events, a deck viewer grouped by card
  type, and floating damage numbers.
- `game/src/art.js` — all SVG artwork: icons, heroes, creatures.
- `game/src/audio.js` — WebAudio-synthesized effects and the ambient loop.
- `game/src/main.js` — boot, input, backdrop, screenshot staging.
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored library.

```sh
node tests/engine.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The engine tests replay whole seeded runs with a forecast-reading greedy
bot: the same seed must produce the identical outcome twice, and across
sixteen seeds the bot wins some runs and loses others — the balance
smoke test (v4 adds a 24-seed balance sim). Focused unit checks cover
the potion belt, the Dawn Lantern / Scavenger's Hook / Tidewall Charm /
Wide Belt relic rules, the boss Phase 2 trigger, the skip-for-Pearls
draft, the map's node-type guarantees, v3's Burn melt + Shatter break,
Guardbreaker/Detonate, Ember Crown / Shatter Lens / Abyssal Drum, boss
Phase 3, elite enrage, deterministic replay codes + run summaries, and
v4's Eclipse rotation and phase bonuses, the forecast's exact match
against a real enemy phase (Block, Shatter, tick deaths, charges),
forecast cards/potions/relics, act-boss gates and Phase 2, act-boss
rewards that continue the run, and Endless loops. Screenshots in
`screenshots/` are real browser renders of the `?shot=` scenes listed in
`shots.json`: the Corona cover fight (elite Eclipse Warden charging
Eclipse Slam, Forge Golem through Shattered Block, a Gloam Ray dying to
its Burn tick, forecast panel + chips, Eclipse bar, combo ×5, full relic
bar, new potion belt, new-card hand) (1-combat), the 3-act map with
boss gates and road taken (2-map), an act-boss Eclipse draft (Eclipse
Nova / Cinder Break / Tidewall Forecast + Eclipse Prism) (3-reward), and
the Monarch's Phase 3 under a forecast Crownfall (4-boss).

---

<sub>Entered on [make.fun](https://make.fun/?ref=7e9rrhk8&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
