# Dev harness: smoke test and fixtures

Code: `dev/dev-core.js` (seed, helpers), `dev/dev-fixtures.js`, `dev/dev-smoke.js`, `dev/dev-checks.js`, `dev/dev-compare.js`.

## Smoke test
Open `index.html?dev=1&speed=4&seed=1&smoke=1`; wait for `document.title` = `SMOKE PASS 41/41`; details in `window.__smoke`. Covers boot, hub tabs, embark, interior expedition, fight, flee, retreat, victory, summary, save round-trip, corrupt save, and start-from picker + endless scaling, exterior road (signposts, flee from a Foes crossroads falls back, roadside curio canvas clicks, 1-step minimap, Signal Flare, retreat, camp fight budget, reach camp + best persisted, steps-walked bonus, camp-only oil/food/rest + new-best crest), and locations (manor hidden in embark on a new game, camp-3 board + discovery, no board on replayed camps), and quests over time (2 posted at discovery, +1 per 2 expeditions, boss gate, NEW markers, summary announcement, old-save load).

## Fixture URLs
`?dev=1&speed=4&seed=1&fixture=combat&enemies=hound,ghoul&hp=1,.5,.3,1&stress=20,75,120,170` (also `hub[&tab=][&manor=1][&done=N]` (manor discovered, N manor expeditions counted), `embark`, `explore`, `exterior[&start=N][&depth=N][&camp=N (milestone=1 = alias for camp=1; `camp=3` on a new game shows the Frozen Manor board)][&road=curio
