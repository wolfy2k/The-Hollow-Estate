# Dev harness: smoke test, fixtures and headless screenshots

Code: `dev/dev-core.js` (seed, helpers), `dev/dev-fixtures.js`, `dev/dev-smoke.js`, `dev/dev-checks.js`, `dev/dev-compare.js`, `tools/smoke.mjs`, `tools/shot.mjs`.

## Smoke test (`npm run smoke`)
- Full suite: `npm run smoke` (opens `index.html?dev=1&speed=4&seed=1&smoke=1` in headless Chrome/Edge; prints `SMOKE PASS N/N`).
- Targeted suite/step (~1.5 s): `npm run smoke -- <filter>` (e.g. `village`, `campaign`, `road`, `locations`, `controls`, `errand`, `saves`, or any step substring).
- Flags: `npm run smoke -- --steps` lists every step; `--show` keeps a visible window open; `--speed=N` overrides `speed=4`.

## Headless screenshots (`npm run shot`)
- 4-panel Village contact sheet (~2 s, `.tmp/shot-village.webp`): `npm run shot` or `npm run shot -- village`.
- Village sprite cutout contact sheet (`.tmp/shot-sprites.webp`, over `#060b13` + dark checker): `npm run shot -- sprites`.
- Single fixture view: `npm run shot -- "?fixture=village&best=5&manor=1&scroll=far" --size=1280x800 --max=1024 --out=.tmp/road.webp`.

## Fixture URLs (`?dev=1&speed=4&seed=1&fixture=<name>`)
- `village`: `&best=N` (camps reached), `&manor=1&done=N` (manor discovered + expeditions counted), `&up=0..3` (upgrade levels -> richness), `&demolish=abbey,smith`, `&build=1`, `&tray=1`, `&sel=<house>`, `&place=<house>`, `&scroll=home|gate|far|campN|<u-coord>`, `&modal=roster|journal|<house>`, `&freeze=1` (reduce-motion for deterministic shots), `&store=0..1` (storehouse shelves filled to that share; default full).
- `hub`: `&tab=roster|coach|upgrades|relief|graveyard` (opens that page on the map village), `&manor=1&done=N`.
- `embark`, `explore`, `summary`, `curio[&hero=N&curio=N]`, `stash[&hero=N]`.
- `combat`: `&enemies=hound,ghoul&hp=1,.5,.3,1&stress=20,75,120,170`.
- `exterior`: `&start=N&depth=N&camp=N` (`camp=3` on a new game shows the Frozen Manor board), `&road=curio|ambush&curio=<name>`.
