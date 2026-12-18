# Runtime-drawn figures

Heroes and enemies in the expedition scene (exploration, road, camp, combat) are **drawn at runtime from vector art**,
not shown as image files. The vector art is traced from each character's painting, so it looks like the painting,
and heroes walk on a **rig**: legs bend at the knees, cloth trails, lanterns swing. The painted `assets/h-*.webp` /
`assets/e-*.webp` files remain the source of the tracing and are still used as DOM portraits (cards, village).

Done so far: heroes **knight, warden, hunter, cantor**; enemies **servant, ghoul, hound, doll, leech**. Every other
class/enemy still uses its webp (and the old painted walk frames, `docs/WALK-ANIMATION.md`) until it is added here.

## Pipeline

1. **Trace** (dev only, Python): `python dev/trace_figure.py <name>` reads `dev/figures.json` and writes
   `assets/fig/<name>.js` (generated data: do not edit). Needs `pip install numpy scipy pillow opencv-python-headless`.
   - The painting is cut into **parts** (polygons in the painting's pixels; first polygon wins, the last part takes
     the rest). Each part gets its own k-means palette (`k`, default 40) and becomes nested colour layers traced at
     sub-pixel precision.
   - Where parts meet, lighter layers reach a few px into the parts drawn **beneath** (`draw` order), so cuts never
     show a seam; `reach` (default 3) caps it.
   - **Underpainting** for parts that move out from under others: `fill` polygons mark hidden paint to invent
     (only where a part drawn above covers it, so the standing pose stays the painting); `ext` is the direction to
     continue the part's own paint from (`[0,1]` from below, `[-1,0]` from the left, `[1,0]` from the right);
     `template` copies another part warped bone by bone onto this one's joints (the far leg from the near one:
     `{from, src:{h,k,a}, dst:{h,k,a}, tone:[r,g,b], replace}`; `replace` draws the whole limb from the template, e.g.
   a far leg almost hidden in the painting, while a `copy` part keeps the painted one for the standing pose);
   `shade` darkens invented paint (it lies in the shadow of what covered it).
2. **Load**: `index.html` loads `assets/fig/*.js` (they fill `window.FIG`), then `js/scene-paint.js` (decoder and
   renderer), `js/scene-paint-rig.js` (walk rig) and `js/scene-paint-heroes.js` (which figures, and the rig specs).
3. **Draw**: each figure is registered under its old asset key (`assets/h-knight.webp`, `assets/h-knight-w7.webp`,
   `assets/e-ghoul.webp`). `pkInstall(IMG)` (scene-fx.js) makes `IMG[key]` a canvas dressed as a loaded image, drawn
   on first read and pre-drawn at idle, so `drawSprite`, the bake cache, outline, rim light and death dissolve are
   unchanged.

## The walk rig (`js/scene-paint-rig.js`)

The gait is a **real human walk**: `PK_GAIT` is one cycle from the CMU Graphics Lab Motion Capture Database
(mocap.cs.cmu.edu, free for any use; subject 07 trial 01 "walk", both legs averaged, 32 samples). It holds the ankle path
relative to its hip, the hip-joint height (bob and the knee giving as weight lands), the foot roll (heel strike, toe off)
and the torso pitch, all in leg lengths/degrees, so every hero walks by it scaled to his own legs. The stride is measured
on the planted ankle, so feet stay locked to the ground. To re-bake from another capture: parse the BVH, cut cycles at
heel strikes (ankle forward speed falls below a quarter of the walking speed), average, resample to 32.

`WALK_ANIM[cls]` is set by `pkHeroRig`: 4 start frames (frame 0 = standing = the combat sprite), a 16-frame loop of two
steps, 4 stop frames. `walkFrame` (scene-sprites.js) picks the frame from the ground walked, and the rig's stance foot
moves back exactly one `stride` per step, so feet never skate.

Rig spec `R` (painting pixels): `x` hips' centre, `gy` ground, `hy` the hips' height in the painting, `hx` half the hip
spread, `thigh`, `shin`, `ank` (ankle above the sole), `toe`/`heel`, `standX` (ankles from their hips at rest: near,
far), `lean`. Put the hips at the real hip joints (thigh about as long as the shin), not at a skirt's hem. The canvas
padding is computed from how far the feet reach.
Measure joints on a gridded crop of the painting; keep `thigh+shin` about the standing hip-to-ankle distance.

Part kinds: `pelvis` (`top`, `span`, `follow`: the band from belt to legs, skinned to the thighs below so skirts,
trousers, coats and robes stretch with the stride), `rigid` (moves with the hips), `leg` (each outline point skinned to thigh/shin/foot, blended over knee and
ankle), `cloth` (`top`, `span`, `trail`, `flap`, `lift`: trails back while walking), `hang` (`top`, `span`, `follow`,
`flap`: a hem that follows the knees), `pend` (`piv`, `hang`, `lag`: a lantern/censer hanging from a pivot).

## Adding a character

1. Add it to `dev/figures.json` (an enemy: `{"src": "e-x.webp", "parts": [{"name": "body"}]}`; give a small coloured
   detail its own part if the palette loses it, like the hound's eye). Run the tracer.
2. Add `<script src="assets/fig/<name>.js">` to `index.html` (beside the others).
3. Register it in `js/scene-paint-heroes.js`: `pkStill('assets/e-x.webp','e-x')` or `pkHeroRig('<cls>', {...})`.
4. Check: `npm run check`, `npm run smoke`, a fixture shot. To judge art, compare traced vs painting at 2-3x zoom; to
   judge the walk, look at frames 4 (near leg forward), 8, 12 (far leg forward), 16, and fix slivers (paint of one part
   inside another's polygon) by tightening polygons, and holes (hidden paint) with `fill`/`template`.
