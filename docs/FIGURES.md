# Runtime-drawn figures

Heroes in the expedition scene (exploration, road, camp, combat) are **drawn at runtime from vector art**
traced from paintings. Foes are shown as painted; only the Frost Ghoul is still traced, in his painted pose. Heroes walk on a **rig** built from a **parts sheet**: the
hero painted as separate, complete body parts (`docs/PARTS-SHEET.md`), so every part moves whole and no hidden paint
has to be invented. The painted `assets/h-*.webp` / `assets/e-*.webp` stay as DOM portraits (cards, village); the framed busts use small copies,
`assets/pt-*.webp`: run `python dev/make_portraits.py` after a new or repainted hero.

Done: all 12 heroes (**knight, alchemist, hunter, cantor, harpooner, pilgrim, nun, zealot, reaver, witch, warden, hussite**);
enemy **ghoul** (servant, hound, doll and leech were traced too, until their new paintings of 2026-12-31: like all other foes they are shown as painted, `assets/e-<key>.webp`). The painted walk frames (`assets/h-<cls>-w*.webp`) are gone:
the rig draws every walk. A new hero: `docs/PARTS-SHEET.md`.

## Pipeline (a hero)

All dev only (Python: `pip install numpy scipy pillow opencv-python-headless`, on the old Python 3.8 pin
`opencv-python-headless==4.5.4.60`; Node + Playwright: if `require('playwright')` fails, point `NODE_PATH` at an npx
cache's `node_modules`; `fig_walk` falls back to the installed Edge or Chrome, `fig_review --video` to OpenCV without ffmpeg).

1. **Sheet** in `dev/parts/sheets/<cls>-*` (PNG or JPG; made from `dev/parts/<cls>-brief.md`; checklist in PARTS-SHEET.md).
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
6. **Rig**: a `pkHero('<cls>', {...})` spec in `js/scene-paint-heroes.js`, the class in `PK_RIGGED`, the script tag
   in `index.html` beside the others.
7. **Review** (before anyone sees it; `fig_review <cls> --crop x0,y0,x1,y1 --frames 0,4,15` zooms one region of the
   frames given, figure px): `node dev/fig_walk.cjs <cls>` renders every walk frame (2x) into
   `.tmp/fig/<cls>/`; `python dev/fig_review.py <cls> [--video]` writes `sheet.png` (all frames on magenta),
   `legs-NN.png` (hips and legs zoomed), `gaps.txt` (see-through holes and loose pieces the standing frame lacks)
   and `walk.mp4` (alone on white, ~1080 px, walking pace then half speed). Also look at the neck and every joint:
   a gap open to the outside (a floating helmet) is not a hole and the checker misses it.

A foe is no longer traced: its picture `assets/e-<key>.webp` is enough (`docs/ART-PROMPTS.md`, "After a foe is painted"). A repainted **Ghoul** would not show on the stage until he is traced again, or until `pkStill`, `assets/fig/e-ghoul.js`, its tag in `index.html` and his entry in `dev/figures.json` are gone. How he was traced: `{"src": "e-x.webp", "parts": [{"name": "body"}]}` (a small coloured detail can get its own polygon part), `python dev/trace_figure.py e-x`, `pkStill('assets/e-x.webp','e-x')`.

## Runtime

`index.html` loads `assets/fig/heads.js` (`window.FIG` with the size and part order of every figure; written by `tools/figheads.mjs` inside
`npm run check`). The outlines, `assets/fig/<name>.js`, are about 3 MB, stand there as `<script type="figure">` (a browser does not fetch that) and are fetched after
the title by `figFetch(F)`; a new figure needs such a tag, `check` says so. Until `figHere(F)` a figure is not drawn; if its file never comes, the painting is
shown instead (`figGone`). A dev session has them all from the start. Then come `js/scene-paint.js` (decoder, renderer, registry),
`js/scene-paint-rig.js` (walk rig) and `js/scene-paint-heroes.js` (which figures, rig specs). Each figure is
registered under its old asset key (`assets/h-knight.webp`, `h-knight_nl.webp` = without his lantern, `assets/e-ghoul.webp`);
`pkInstall(IMG)` (scene-fx.js) makes `IMG[key]` a canvas dressed as a loaded image, drawn on first read: for portraits, and for the figure on stage where there is no WebGL2.

On stage nothing is baked: `drawSprite` asks the **figure press** (`js/scene-press.js`, GPU half `js/scene-press-gl.js`). The parts of a figure are drawn once from their
vectors into one small texture; each pose only moves the corners of a mesh by the rig's own maps (`pkHeroMaps`), and one shader adds outline, painted light (lantern side
warm, far shoulder moonlit), rim and the shadow's shape. All figures of a frame lie on one sheet, each at its own place for as long as it is on stage (`pressLay`); only
places whose figure changed are wiped and pressed again, and one that merely breathes every 45 ms (`PRESS_BREATH`). Why, and what it saves: `docs/PERFORMANCE.md`.

## Standing poses (`js/scene-poses.js`)

A standing hero is posed live by the same rig: `{idle:0..1}` (one breath: chest, then head and arms, then whatever hangs) and `{hit:0..1}` (a flinch, half a second
after `damageUnit`, a trap or a curio's sting). The motion is `pkAct` / `pkJolt` in `scene-paint-rig.js`, shared by all heroes; `heroPose` says which pose and how far.
The hero page of the village shows the same breath, 1.7 times as deep (`HERO_BREATH`, `{idle, deep}`), for the figure is small there (`js/village-hero.js`).
A won fight is `{win:0..1}` or, for who is badly hurt, afflicted or has just lost a companion, `{spent:0..1}` (`js/scene-paint-win.js`, `partyWins` in `scene-poses.js`): the strain
goes out of them, then each salutes with what he holds or plants his staff (`PK_WIN`: one line per hero). **Feet stay on the ground: no hopping, no glitter** (the owner found the
old jump cheap). `leaveFight` lets the party walk on from the places it fought in.
A hero's own turn is `{strike:0..1, part}` (`js/scene-paint-strike.js`): wound up at a third, the blow lands (or the shot leaves) at two thirds, at rest at the end. `PK_BODY` is what
the body does (swing, thrust, aim, toss, cast, call), `PK_STRIKE` one line per hero for his hands and where his shot leaves from (`tip`). The fight moves it (`strikeBegin`, `strikeTo`
in `scene-poses.js`, called from `executeSkill`), so the blow always falls with the damage and a turn takes as long as it did. Who strikes is drawn in front of everyone; on an upright
screen he steps right up to the foe and turns to face it. Foes are single paintings and still lean and lunge.
**A weapon in two hands** (`hold` in the spec, `pkHoldMaps`): the pose moves the weapon and each arm bends after it, the hands always on the shaft. Forearms painted in one piece with the
weapon make the whole arm turn with it (the owner saw it at once on the warden: "looks weird"), so they are cut off first: `dev/parts/<name>-split.json` + `python dev/split_part.py <name>`,
**after** every `trace_figure.py` of that hero (tracing undoes it). Only the warden has it; the others' swings are small enough without. The same file rounds off the stumps under a joint (`trim`): a flat end shows as soon as the arm bends. Look at a new pose **large**, several frames of the
swing: a shoulder off its place does not show in a small contact sheet.
**A flight** (`partyFlees`, `flightEnds` in `scene-poses.js`, called from `fleeCombat`): they turn their backs and run (`u.flee`, the `{run}` below), the rear rank first, into
the dark (`s.dark`); they come running to the last signpost or into the room before from the side of the foes, turn round and get their breath back (`s.winded`: `{spent}` for all). A flight that fails
has no animation, only its message (owner). Nobody ever slides or sinks away facing the foe.
**Legs under a strike** (`{strike, part, on:{go|run, part, w}}`): the walk's or the run's legs take over from the strike's by w (0..1), so a hero can wind up on the run and take his weapon down on the way home
(`js/scene-footwork.js`, `docs/SUBSYSTEMS.md`: a hero's feet in a fight).
With reduced motion, or without WebGL2, the hero keeps his still figure. A new pose: a branch in `pkAct` and its choice in `heroPose`; no frames, no counts, nothing to
bake. Little may move above the painted height (a raised staff or blade: up to ~30 figure px, inside the halo's room) and nothing past the side pad (`pad` in the spec), or it is cut off.

## The run (`js/scene-paint-run.js`; all 12 heroes)

A spec with `run:1` can run (`WALK_ANIM[cls].run = {step}`); the pose is drawn live like the walk. No capture: `PK_RUN` is a key-pose gait (stance share .3, stride ~1.18 legs, hip bounce,
foot roll) drawn by the same rig (`pkAct` hands `{run}` to `pkRunAct`). Its steps are locked to the ground like the walk's,
mid-walk only: the walk's start and stop still bracket it. A hurry tap during a walk
(`startRun`, expedition-walk.js) sets `s.run` when any hero of the party can run, for the rest of the way (every part of it) until the
party stands still; the walk's `tween` then plays at `TUNE.expedition.runHurry` of the time (a hero without a run walks his frames at
that pace). The 7x fast-forward (`s.skip`) is for everything but walks: a walk is never fast-forwarded.
Every hero has `run:1` in his `pkHero` spec; the knight's far arm and shield also swing (`rs: RUN_ARM`, a part option of `pkJoint`).
The gait (`PK_RUN`) is shared; review a new hero's run on a contact sheet before shipping.

## The walk rig (`js/scene-paint-rig.js`)

The gait is a **real human walk**: `PK_GAIT`, one cycle from the CMU Graphics Lab Motion Capture Database (subject 07
trial 01, free for any use), ankle path, hip height, foot roll and torso pitch in leg lengths/degrees, so every hero
walks by it scaled to his legs. The stance foot moves back exactly one stride per step, so feet never skate.
Frames for the review (the game poses in between them too): 4 start (frame 0 = standing = the combat sprite), a 24-frame loop of two steps, 4 stop (`PK_WALK`).

Settings kept for the knight (owner's feedback): `reach .9` with a straight planted leg (`pkCycle` raises
the hips), hips narrowing to a side view while walking (`hxWalk`), torso rocking (`sway 2.5`), cloth answering each step
late (`delay`), lantern a pendulum, a small arm swing (`arm.amp` .35; larger looked worse), opposite the near leg. Hip joints go under the belt, never at a skirt's hem.

Part kinds: `rigid` (with the hips; `chest: 1` with the chest, which follows the hips' bob a moment late), `bone`
(`side`, `b`: thigh / shin / foot, each whole on its bone), `pelvis` (`top`, `span`, `follow`: a skirt or tabard
stretched between the hips and the thighs; `lead`: a long robe whose front follows the leading thigh;
`band: [x0, x1]`: where its back turns into front, and both steps then spread it alike), `cloth` (`top`,
`span`, `trail`, `flap`, `lift`, `edge`, `soft`: trails back), `arm` (swings about
`S.arm.piv`; with `far: 1` about `S.arm2`, opposite the near arm), `pend` (`piv`, `pend`, `hang`: hangs from the arm, e.g. a lantern), `hold` (`hand`, `b`: an arm that bends after a weapon held in both hands, the warden's).
`R.back` moves the legs back under the body while walking (the warden: painted feet far behind the hips).
**Never shorten `reach` to hide a foot or a gap.** The party shares one ground speed, so a shorter step makes that hero's legs
move faster than the others' (owner's complaint about the nun); `npm run check` fails when a step leaves the party's range.
If `thigh` / `shin` change, rescale `reach` so the step stays the same. Hide the foot with `glide`, `back` or the robe instead.
`R.glide` (0..1) keeps only that share of the foot's lift and roll: a floor-length robe (the nun), where a full step kicks the
trailing shoe out behind the hem.
Joints on top of these: the head turns about its neck (`R.stab`, `R.nod`), `rock: {amp}` rocks a carried arm about the
shoulder, `flex` + `elbow: [x, y]` bends a forearm. Give everything that arm holds (a `pend` too) the same values.
`dx` nudges a part ahead of where it was traced (the knight's lower arm, sword and lantern).
Draw order in armour or knee guards (cloth legs and robes: `docs/PARTS-SHEET.md`): far leg (thigh, foot, shin), then the near leg, so the knee plate covers the thigh and the greave the foot.
