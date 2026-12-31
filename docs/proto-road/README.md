# Prototype of the Mountain Road (not part of the game; what came of it: `docs/DESIGN-ROAD.md`)
Kept as the record of how the numbers were found. The road itself was built on 2026-12-25 (`js/expedition-paths.js`); the patch applies only to the game before that (5473b09).
"Today" in this file is the game at 5473b09. `people/`: the painted sheets and the script the ten road portraits were cut with.
Nothing here is loaded by the game or by `npm run sim`. To run it again, work in a scratch folder:
1. Copy `js/` to `<folder>/js` and `tools/sim/` to `<folder>/tools/sim`, then `patch -p1 < docs/proto-road/paths.patch` there (made against main 5473b09).
   Off by default (`TUNE.paths.on` = 0 gives today's road). It also records every step of the road (`w.legs`, `w.trips`).
2. Put the `.mjs` files in the folder and run, from there (4 workers, ~25 campaigns per 15 s):
   `SET='wager.from=999,paths.on=1,exterior.campGap=[5,6]' node lab.mjs 24 p_far,p_one,p_dodge out.json; node compare.mjs out.json`
   - arguments: campaigns per player, players (`P` in lab.mjs), output file. `SET` = TUNE overrides.
   - players: `careless`, `strong` (today's bot); `s_random/s_dodge/s_bold` (strong, other ways of choosing boards); `p_*` (strong, plans over the paths:
     `far` sees all, `two`/`one` that many steps, `light` as far as the lantern shows); `w_light`, `w_rand` (careless on the paths).
   - with a sure prize: add `paths.prize=2,exterior.threat.bonusLoot=[1,3,7]`; fewer fights: `paths.maxFights=2,paths.amb=0.2`; thirstier light: `exterior.torchStep=[13,17]`.
3. `shape.mjs`: how many routes, fights and forks the generated paths have. `road-today.mjs`: today's road from a `legs.json` made by `node lab.mjs 20`;
   `road-boards.mjs`: what each size of fight pays and costs, from `nw.json` (`SET='wager.from=999' node lab.mjs 25 strong,s_bold,s_dodge nw.json`).
4. The long calm way against the short one with foes: `paths.on=2,exterior.campGap=[6,6],paths.amb=0.2,paths.prize=2,exterior.threat.bonusLoot=[1,3,7]`, the lantern
   `exterior.torchStep=[13,17]` (twice today's), milder foes `paths.threat=[0.65,0.27,0.08]`. Players `q_long/q_short/q_plan` (strong), `w_long/w_short/w_plan` (careless).
   `light.mjs out.json`: gold, prizes and oil per stretch with and without fights (its light and health are read after the camp's rest; "oil/trip" in compare.mjs
   counts what is left at the end of a trip too, do not quote it).
5. Side turnings: point 4 with `paths.threat=[0.65,0.27,0.08],paths.det=2,paths.stash=0` (`det=1` only off the calm way, `paths.detPrize` sure crests or busts,
   `paths.detCost` times the light). `q_long` takes every turning, `q_calm`/`w_calm` none. `det.mjs out.json`: how many offered turnings were taken.
6. `node map-sketch.cjs` draws the map sketches (`mapa-a-lucerna.png`, `ruzne-cesty.png` in the folder you run it from) over the real map window.
7. Varied stretches: `wager.from=999,paths.on=3,exterior.campGap=[5,7],paths.amb=0.2,paths.prize=2,exterior.threat.bonusLoot=[1,3,7],exterior.torchStep=[13,17],paths.threat=[0.65,0.27,0.08]`;
   `paths.lean` = share of lean-tos at turnings, `paths.leanShare=0.35` the bigger one, `paths.easy=5` only weak foes before Camp 5. Players `q_eye` (strong) and `w_eye` (careless) see by the
   lantern. `WEEKS=90` runs longer campaigns. `why.mjs out.json`: when the careless player gets where; `shapes-varied.mjs`: how different the stretches are.
