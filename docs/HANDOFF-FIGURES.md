# Handoff: runtime-drawn heroes from a parts sheet (start here)

Branch `claude/keen-curie-q0ak3z`. Read `CLAUDE.md`, then `docs/PARTS-SHEET.md` (the plan) and `docs/FIGURES.md`
(the pipeline). This note is only what those don't say.

## State

- **Enemies** servant, ghoul, hound, doll, leech: drawn at runtime from vectors traced from their paintings
  (`assets/fig/e-*.js`, `pkStill` in `js/scene-paint-heroes.js`). Done, owner happy.
- **Heroes**: back on their painted sprites and old walk frames. The runtime rig is in the code but switched off
  (`PK_RIGGED` is empty in `js/scene-paint-heroes.js`). The knight/warden/hunter/cantor specs there are the old,
  cut-from-one-painting ones; replace the knight's when his parts sheet arrives.
- **Waiting on the owner:** a knight parts sheet from Muse AI, made from `dev/parts/knight-brief.md` +
  `dev/parts/knight-reference-white.png` (15 complete parts on white). Next step = turn that sheet into the knight.

## Lessons (why the first approach failed; don't repeat)

- Cutting one standing painting into parts means inventing paint wherever a part moves (inner thighs, space under the
  skirt, behind the sword). Every patch (`fill`, `template`, `under`, `shade`, `copy` in `dev/figures.json`) showed as
  blocks, holes or dangling pieces. With a parts sheet none of those patches should be needed.
- The owner judges on a white background and spots every flaw. Before showing anything, render all walk frames on
  magenta and inspect zoomed crops of hips/legs; also run the gap checker (new see-through pockets vs the rest pose).
- Owner's motion feedback, all fixed in the rig and worth keeping: real gait (CMU mocap `PK_GAIT`), the knight takes
  short steps (`reach .7`) but with a straight planted leg (`pkCycle` raises the hips), hips narrow to a side view
  while walking (`hxWalk`), torso rocks (`sway 2.5`), cloth answers each step late (`delay`), lantern is a pendulum,
  12 frames a step (`PK_WALK.loop 24`). Hip joints go up under the belt, never at the skirt's hem.
- Arm swing and chest lag exist (`S.arm.amp`, `S.chest`) but were off for the knight because they uncovered missing
  paint; with complete parts they can be switched on.

## Tools (dev only, outside the game)

- `python dev/trace_figure.py <name>` (numpy, scipy, pillow, opencv-python-headless): painting -> `assets/fig/<name>.js`.
- Preview, white-background video and gap-checker scripts lived in the old session's scratchpad (gone); rebuild them:
  Playwright page loading `assets/fig/*.js` + `js/scene-paint*.js`, `pkImage('assets/h-knight-w<f>.webp')` per frame,
  frames -> `ffmpeg` (normal speed then half speed). Show the owner videos on white, knight alone, ~1080 px.
- Verify: `npm run check`, `npm run smoke` (71/71). Push only when the owner says so.
