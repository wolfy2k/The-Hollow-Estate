# Prototype of the big attacks (not part of the game; what came of it: `docs/DESIGN-FOES.md`)
Kept as the record of how the numbers were found; the real thing is `js/combat-foes.js` and `js/scene-omens.js`, measured by `npm run sim -- fun`.
The patch fits only the game of 2026-12-24, before the big attacks were built ("today" below means that game); it no longer applies to `js/` and `tools/`.
Nothing here is loaded by the game or by `npm run sim`. To run it again, work on a scratch copy of `js/` and `tools/`:
1. `patch -p0 < docs/proto-fun/sim.patch` in the copy; put `rules-teams.js` there as `js/teams.js`, `rules-omens.js` as `js/omens.js`, `rules-ideas.js` as `js/ideas.js`,
   `measure.mjs` as `tools/fun.mjs` and `measure-to-krakonos.mjs` as `tools/toK.mjs` (the same, but only up to the week Krakonoš falls).
   Everything is off by default (`TUNE.fun.teams`, `TUNE.omen.on`, `TUNE.omen.smart` = 0 gives today's game exactly).
2. `node tools/fun.mjs --seeds=16 --vs="today:;types:omen.smart=1,omen.on=1"`: whole campaigns of the careless and the strong player. `think.mjs`: does answering pay (fix its path).
- **Look:** `look-omen.js` is a canvas overlay loaded before `js/init.js` in a copy of `index.html`; `look-masks.py` (needs `look-masks-arm.py` saved as `masks.py`) bakes the shadow
  shapes from `assets/e-*.webp`; `look-capture.cjs` takes stills and video frames.
