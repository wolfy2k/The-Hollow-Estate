# Living figures

Heroes in the expedition scene (exploration, road, camp, combat) are **animated live by a skeleton**. Each is built from a
**parts sheet**: the hero painted as separate, complete body parts (`docs/PARTS-SHEET.md`), traced to outlines, so every part
moves whole and no hidden paint has to be invented. A part's outlines (up to 110 000 points a hero) are drawn **once**, when he
joins the scene; every frame after that the parts are only moved. Foes stand in their painted pose (five are traced, the others
are shown from their paintings). The painted `assets/h-*.webp` / `assets/e-*.webp` are also the DOM portraits (cards, village).

Done: all 12 heroes (**knight, alchemist, hunter, cantor, harpooner, pilgrim, nun, zealot, reaver, witch, warden, hussite**);
enemies **servant, ghoul, hound, doll, leech**. New characters (enemies next): `docs/PARTS-SHEET.md`.

## Pipeline (a hero)

All dev only (Python: `pip install numpy scipy pillow opencv-python-headless`, on the old Python 3.8 pin
`opencv-python-headless==4.5.4.60`; Node + Playwright: if `require('playwright')` fails, point `NODE_PATH` at an npx
cache's `node_modules`; `fig_walk` falls back to the installed Edge or Chrome, `fig_review --video` to OpenCV without ffmpeg).

1. **Sheet** in `dev/parts/sheets/<cls>-*.png` (made from `dev/parts/<cls>-brief.md`; checklist in PARTS-SHEET.md).
2. **Cut**: `python dev/parts_sheet.py cut dev/parts/sheets/<sheet>.png <cls>-s1` cuts the sheet by its white gaps
   into `dev/parts/<cls>-s1/part-NN.png` and writes a numbered contact sheet `.tmp/parts-<cls>-s1-contact.png`. Chain
   links and loose bits join the nearest part; a part touching the sheet's edge is reported (cut off?). White inside a
   part stays paint unless ink rings it and it is thick (a ring's eye).
3. **Place**: `dev/parts/<cls>-parts.json` names each part (`src`: `<dir>/part-NN.png`, parts of several sheets can
   mix) and puts it on the painting (`assets/h-<cls>.webp`, figure pixels). `dev/parts_auto.py` does most of it:
   - `measure <cls>`: ground, ankles and a first `"rig"` from the painting's outline (hips and leg lengths are guesses
     under clothes; the alchemist's came within ~10 px).
   - `pins <cls> --write`: the visible rigid parts (head, torso, coat panels, a hanging arm) placed by SIFT feature
     matching; it reports inliers (under 8: pin by hand). On the alchemist it beat the hand pins (head, mask, flasks
     and coat patch sit exactly; the hand pins were up to 50 px off). Parts the painting hides or draws in another
     pose (a coat half behind the legs, a foreshortened arm) get no match.
   - `legs <cls>`: thigh, shin and foot pins from each part's own shape (feet scaled to the painting's shoes).
   - `grid <cls> [--crop x0,y0,x1,y1]`: the painting and every part with labelled grids, to read the remaining pins.
   Then build and read the onion skin. The fields:
   - `pin` (points on the part) + `to` (points in the figure): two pins give scale and turn; one pin takes `s` (part px
     to layer px, the layers are `res` = 2 x the figure) and `r` (degrees, clockwise). `sx` narrows a part first.
   - Legs pin to the rig's rest joints by name: `"to": ["near.h", "near.k"]` (hip, knee, ankle `a`), from `"rig"`
     in the same file, which must equal the hero's `R` in `js/scene-paint-heroes.js`.
   - `tone: {"mul": [r, g, b], "sat": s}` recolours (the far leg darker); `nowhite: true` clears white left in cloth
     and lanterns (the sheet seen between tatters or links).
   - `"paint": [[x, y], ...]`: the part is cut from the painting by that polygon, in place (the alchemist's raised arm:
     foreshortened in the painting, drawn long on the sheet; fine for a rigid part that never moves).
   - `"erase": [[x, y], ...]` clears that polygon (figure px) from a placed part (an elbow the painting hides).
   - `s` of a one-pin part is part px to **layer** px (2 x figure): a part that comes out half size wants double `s`.
   - `trim: n` (a part, or the whole file) shaves n part px off the edge: the pale hairline of a sheet saved as JPG.
     `nowhite: [x0, y0, x1, y1]` (part px) clears white only in that box: a pale cloth's torn hem, not its highlights.
   - `draw`: bottom part first. `python dev/parts_sheet.py fit <cls>` can guess placements by matching colours, but
     only for big visible parts; pins are what holds.
4. **Build**: `python dev/parts_sheet.py build <cls>` writes `dev/parts/<cls>/layer-<part>.png` and
   `.tmp/parts-<cls>-assembled.png` (painting | assembled | onion skin). The cut and built folders are not in git.
5. **Trace**: `dev/figures.json` `"<cls>": {"layers": "parts/<cls>", "res": 2, "k": 24, "eps": 2.0, "draw": [...]}`, then
   `python dev/trace_figure.py <cls>` -> `assets/fig/<cls>.js` (each part its own palette and nested colour layers).
   `"solid": {"<name>": {"color", "poly"}}` adds a flat shadow part (the knight's crevice behind the shield).
6. **Rig**: a `pkHero('<cls>', {...})` spec in `js/scene-paint-heroes.js` and the figure's size in `PK_SIZE` there (the stage is
   laid out before a figure is loaded; `npm run check` compares it with the file).
7. **Review** (before anyone sees it; `fig_review <cls> --crop x0,y0,x1,y1 --frames 0,4,15` zooms one region of the
   frames given, figure px): `node dev/fig_walk.cjs <cls>` draws the walk pose by pose, exactly (2x), into
   `.tmp/fig/<cls>/`; `python dev/fig_review.py <cls> [--video]` writes `sheet.png` (all frames on magenta),
   `legs-NN.png` (hips and legs zoomed), `gaps.txt` (see-through holes and loose pieces the standing frame lacks)
   and `walk.mp4` (alone on white, ~1080 px, walking pace then half speed). Also look at the neck and every joint:
   a gap open to the outside (a floating helmet) is not a hole and the checker misses it.

Enemies: `{"src": "e-x.webp", "parts": [{"name": "body"}]}` (a small coloured detail can get its own polygon part, like
the hound's eye), `python dev/trace_figure.py e-x`, its key in `PK_TRACED`, its size in `PK_SIZE`. A foe without outlines needs only
its painting and its size.

## Runtime (`js/scene-puppet.js`)

- **Loading.** `assets/fig/<name>.js` (0.05-0.19 MB gzipped) is loaded when first needed (`pkLoad`): the party while the player packs
  (`figPrepare` in `embarkModal`; on the title when a party is still out), every foe one after another once the road is under
  way (`figFoes`). Until a figure is ready its painting stands in (`drawPainting`).
- **Joining** (`figBuildHero` / `figBuildStill`, generators run by `figPump` a few ms at a time in idle moments, whoever is on
  stage first): each part is drawn from its outlines (`pkFill`, colours brightened by `figBright`), the light of the *whole standing
  figure* (`lightLayers`: lantern side warm, far shoulder moonlit) is laid on every part in the part's own shape, and
  parts plus their ink are packed onto one canvas (`art`, about 1 MB a hero; the ink copies lie `ink` px below). Outlines are then thrown away.
- **Every frame** (`figPosed`, `figLay`): `pkHeroParts` gives each part's place in the pose; first all ink copies, then all parts are
  laid **straight on the stage**, so the outline runs round the whole figure only. A skirt or cloak is bent in as few straight
  strips as show no difference (`figBend`, `BEND.tol` px). 25-80 copies a pose, no filters, no canvas in between: composing the hero
  on a canvas of his own first made the browser wait up to 30 ms a frame. Only a figure that fades, flashes, glows or dies needs one
  picture of the whole (`figPicture`). Never draw outlines, use `ctx.filter` or make a canvas per frame here.
- **Soft shapes**: the halo and the cast shadow of the standing figure are made once; walking and running they follow the pose
  (`figSoftOf`: 16 + 8 phases of the stride on one small sheet, made in idle moments; until then the standing ones serve). Tones (dimmed, Death's Door, a foe's hue) are filtered copies of `art`, made once
  ahead of need (`figFight`); a blow's flash is the figure added to itself.
- Two sizes (`figKind`): 288 px tall on phones, 480 on larger screens (foes 1.25 x), and the light by orientation; a turned
  screen draws the figures again in the background while the old ones stay on show.
- All in all ~10 MB for a party and its foes, ~25 MB more once every foe has been made ready in idle moments. `figRelease` frees the foes when the party is home.

## Poses (`js/scene-paint-rig.js`, `js/scene-poses.js`)

A pose is a small object, any moment of a movement: `{start}`, `{loop}`, `{stop, from}` (a walk, `walkPose` in scene-sprites.js),
`{run}`, `{idle}` (a breath: chest, then head and arms, then whatever hangs), `{hit}` (a flinch, half a second after `damageUnit`, a
trap or a curio's sting), `0` standing. `heroPose` picks among the standing ones; dimmed, targeted or dead a hero keeps the still figure
(also with reduced motion). A new pose: a branch in `pkAct` and its choice in `heroPose`. Nothing may move above the painted
height or past the side pad (`pad` in the spec), or it is cut off.

## The run (`js/scene-paint-run.js`; all 12 heroes)

A spec with `run:1` also runs (`WALK_ANIM[cls].run = {step}`). No capture: `PK_RUN` is a key-pose gait (stance share .3, stride
~1.18 legs, hip bounce, foot roll) moved by the same rig (`pkAct` hands `{run}` to `pkRunAct`), locked to the ground like the walk,
mid-walk only: the walk's start and stop still bracket it. A hurry tap during a walk
(`startRun`, expedition-walk.js) sets `s.run` when any hero of the party can run, for the rest of the way (every part of it) until the
party stands still; the walk's `tween` then plays at `TUNE.expedition.runHurry` of the time (a hero without a run walks at
that pace). The 7x fast-forward (`s.skip`) is for everything but walks: a walk is never fast-forwarded.
Every hero has `run:1` in his `pkHero` spec; the knight's far arm and shield also swing (`rs: RUN_ARM`, a part option of `pkJoint`).
The gait (`PK_RUN`) is shared; look at a new hero's run before shipping.

## The walk rig (`js/scene-paint-rig.js`)

The gait is a **real human walk**: `PK_GAIT`, one cycle from the CMU Graphics Lab Motion Capture Database (subject 07
trial 01, free for any use), ankle path, hip height, foot roll and torso pitch in leg lengths/degrees, so every hero
walks by it scaled to his legs. The stance foot moves back exactly one stride per step, so feet never skate.
The first ~0.6 step leads from the standing pose into the cycle, the last ~0.6 step out of it, from wherever the cycle was.

Settings kept for the knight (owner's feedback): short steps `reach .7` with a straight planted leg (`pkCycle` raises
the hips), hips narrowing to a side view while walking (`hxWalk`), torso rocking (`sway 2.5`), cloth answering each step
late (`delay`), lantern a pendulum, a small arm swing (`arm.amp` .35; larger looked worse), opposite the near leg. Hip joints go under the belt, never at a skirt's hem.

Part kinds: `rigid` (with the hips; `chest: 1` with the chest, which follows the hips' bob a moment late), `bone`
(`side`, `b`: thigh / shin / foot, each whole on its bone), `pelvis` (`top`, `span`, `follow`: a skirt or tabard
stretched between the hips and the thighs; `lead`: a long robe whose front follows the leading thigh;
`band: [x0, x1]`: where its back turns into front, and both steps then spread it alike), `cloth` (`top`,
`span`, `trail`, `flap`, `lift`, `edge`, `soft`: trails back), `arm` (swings about
`S.arm.piv`; with `far: 1` about `S.arm2`, opposite the near arm), `pend` (`piv`, `pend`, `hang`: hangs from the arm, e.g. a lantern).
`R.back` moves the legs back under the body while walking (the warden: painted feet far behind the hips).
**Never shorten `reach` to hide a foot or a gap.** The party shares one ground speed, so a shorter step makes that hero's legs
move faster than the others' (owner's complaint about the nun); `npm run check` fails when a step leaves the party's range.
If `thigh` / `shin` change, rescale `reach` so the step stays the same. Hide the foot with `glide`, `back` or the robe instead.
`R.glide` (0..1) keeps only that share of the foot's lift and roll: a floor-length robe (the nun), where a full step kicks the
trailing shoe out behind the hem.
Joints on top of these: the head turns about its neck (`R.stab`, `R.nod`), `rock: {amp}` rocks a carried arm about the
shoulder, `flex` + `elbow: [x, y]` bends a forearm. Give everything that arm holds (a `pend` too) the same values.
`dx` nudges a part ahead of where it was traced (the knight's lower arm, sword and lantern).
Draw order: far leg (thigh, foot, shin), then the near leg, so the knee plate covers the thigh and the greave the foot.
