# Parts sheets: animated heroes from separate painted parts

A walk cut from one standing painting has to invent the paint hidden behind every moving part (inner thighs, the space
under a skirt), and that always shows as holes, blocks or dangling pieces. A **parts sheet** gives every body part
complete, so nothing is invented. The technical pipeline is in `docs/FIGURES.md`.

## Status

All 12 heroes are rigged and walk in the game (`docs/FIGURES.md`). Below: which sheet each came from and what was done by hand, for a redo.

- **Knight: done** (from `dev/parts/sheets/knight-muse-2.png`, mail skirt from `knight-muse-1.png`, whose skirt matches
  the painting). Owner: "not bad, tune later".
- **Alchemist: rigged** (from `alchemist-muse-1.png`; raised arm with the flask cut from the painting; head, torso,
  hanging arm and coat flap placed by `parts_auto.py pins`, legs by `legs`).
- **Hunter: re-rigged from `hunter-muse-2.png`** (JPG on white, `trim: 1`; same 15 pieces as sheet 1 in another order,
  head/torso/coat/quiver/sleeve/crossbow placed by `pins`, legs by `legs --force`, rig `ank` 49, `standX` [-18, -5]; the
  dark upper sleeve, part 7, is unused). Walk frames and gaps check clean; waiting for the owner's review. Sheet 1 notes:
  (from `hunter-muse-1.png`; the pack cut from the painting, the crossbow piece's own elbow erased
  behind the full sleeve; Muse gave one forearm on the crossbow and the other apart, which suits arms riding the chest). Waiting for the
  owner's review of the walk. The brief is rewritten (front/back arms, back arm as one piece): a new sheet, or only
  "Redraw only part 5 (Back arm with flask)", can replace the arm cut from the painting.
- **Cantor: rigged** (from `cantor-muse-2.png`, the first robed hero; every part placed by `pins`, legs by `legs`). Only the
  belt and the cloth under the far sleeve, which the sheet lacks, are cut from the painting. Waiting for the owner's
  review of the walk. (`cantor-muse-1.png` split the bell arm in two and drew a plainer stole; no longer used.)
- **Harpooner: re-rigged from `harpooner-muse-2.jpg`** (JPG on white, `trim: 1`; all 14 parts at one scale, ~.75 figure px
  per sheet px; head, torso, front coat, near upper arm, harpoon and lantern placed by `pins`, the rest by hand). Nothing
  is cut from the painting any more: both forearms and the harpoon are the sheet's one piece. The front coat's dark
  opening is erased so the legs show through it, with the back half darkened behind them. The ankle balls under the boot
  cuffs are erased (they showed as circles over the shoes). Only the short skirt over the hips (`tasset`) still comes
  from `harpooner-muse-1.png`, so cut both sheets (`-s1`, `-s2`). Waiting for the owner's review of the walk.
- **Pilgrim: rigged** (from `pilgrim-muse-1.png`, a JPG on white; everything above the legs placed by `pins`, legs by
  hand). The cross staff and its arm are cut from the painting (the sheet's staff is a fifth shorter and its cross
  smaller). The sheet drew each shin with its own front-facing foot (erased under the side-view boot), a cuff on both
  shin and boot, and two nearly equal whole skirts; the darker one matches the painting and is used for both halves.
  Waiting for the owner's review of the walk.
- **Nun: re-rigged from `nun-muse-2.jpg`** (JPG on white, `trim: 1`; 14 parts in the brief's order; head, torso, front robe,
  both arms and censer placed by `pins`, the veil and back robe by hand, legs by `legs`, feet by hand `s` 1.15). The sheet's
  head wears only the wimple, so the hood and its shoulder drape (`mantle`) are cut from the painting and turn with the head,
  over the front arm; the sheet's veil, narrowed and tilted back, trails behind. The sheet painted shoes into the front
  robe's hem: erased, so only the rig's shoes show. Hidden legs are narrowed (`sx` .45 / .75) and `R.glide` .3 keeps the feet
  low and flat, or the trailing shoe kicks out behind the hem. The chains run up inside the fist (censer drawn before the
  arm). Waiting for the owner's review of the walk. (`nun-muse-1.png` had the veil on both head and back part, which showed
  as a double hood; no longer used.)
- **Reaver: rigged** (from `reaver-muse-1.jpg`, a JPG on white, `trim: 1`; head, torso, skirt, cape and the near upper arm
  placed by `pins`, legs by `legs`, the back upper arm and skull trophy by hand). Both forearms and the axe are one rigid
  piece (the sheet's own). The sheet's feet came out at two scales: both are set to `s` .92 by hand. The skirt is drawn
  over the thighs (the trousers are wider than the painting's hip). First pass: waiting for the owner's review of the walk.
- **Witch: rigged** (from `witch-muse-1.jpg`, a JPG on white; head, torso, both robe halves and both arms placed by
  `pins`, legs by `legs`, feet by hand `s` 1.38 since the shoes hide under the robe). Part 7 (near thigh) came out as a
  whole leg with a shoe: cropped to its top 215 px in `witch-s1/part-07.png` (re-crop after a re-cut). The staff arm
  is one rigid piece with the chest; both robes go in front of the legs (`lead`) and **no `nowhite`** (it ate the
  white fur strips and left holes). The torso is drawn under the front robe, whose dark waist hides the torso's
  lower end. Waiting for the owner's review of the walk (`.tmp/fig/witch/walk.mp4`).
- **Zealot: rigged** (from `zealot-muse-1.jpg`, a JPG on white, `trim: 1`; head, cowl, torso, both robe halves and both arms
  placed by `pins`, the back robe by hand, legs by hand to the rig's joints). The staff arm is the sheet's one-piece
  back arm. Both robe halves hang in front of the legs like the nun's; a flat `backing` solid fills the gap that opens
  between the swinging arm and the torso. First pass: waiting for the owner's review of the walk.
- **Hussite: rigged** (from `hussite-muse-1.jpg`, a JPG on white, `trim: 1`; all 14 parts cut cleanly in the brief's order;
  head, torso, skirt, both arms, chain, keg placed by `pins`, legs by `legs` with the foot pin moved down to the real ankle
  since the sheet's boots are tall: rig `ank` 44, `hy` 335, `hx` 38). Arms ride the chest, the chain swings from the
  handle's end. First pass: waiting for the owner's review of the walk (`.tmp/fig/hussite/walk.mp4`).
- All 12 heroes are rigged. A new character (hero or enemy) follows the steps below; the old briefs
  (`dev/parts/<class>-brief.md` + `-reference-white.png`) are templates, e.g. long robes are split into front and back
  halves with plain legs under them, and a weapon held in both hands is one piece with both forearms.

## Steps for a hero

1. **Brief**: copy `dev/parts/knight-brief.md` to `<class>-brief.md` and change the part table (e.g. the warden: hat
   with head, red cape, halberd arm, lantern and spade on the belt; the cantor: robe in front/back halves, censer on
   its chain). Reference: `python dev/parts_sheet.py ref <class>` writes `assets/h-<class>.webp` at 2x on white as
   `dev/parts/<class>-reference-white.png`. Write the table from the painting, not from memory (see "Writing the
   brief" below).
2. **Owner: make the sheet** in Muse (or Gemini) from the brief and the reference: "Create the image described in the
   brief." Try 2-3 times, keep the best, upload it. A bad part is redone alone: "Redraw only part N (<name>) from the
   brief, complete, on white." Parts of two sheets can be mixed.
3. **Check the sheet** against the list below, then cut, place, build, trace, rig (FIGURES.md).
4. **Review every frame on magenta yourself**, legs, hips and neck first, then show the owner the white-background
   video. The owner spots every flaw; find them first.

## Writing the brief

Muse follows the table literally and cannot judge what the rig needs. The first alchemist sheet failed on exactly
this: its raised upper sleeve came out as a shapeless blob lying on its side, and the whole flask arm had to be cut
from the painting.

- **Front and back arm, read from the painting.** The front arm is the one drawn over the body; the back arm comes
  from the far shoulder. In most robed heroes the *lowered* arm is the front one and the arm holding a prop up is the
  back one. Never write "slightly darker" on an arm: that tells Muse to paint it as the hidden one.
- **The back arm is where sheets go wrong.** It is half hidden in the painting, so say which shoulder it starts at,
  where the elbow sits and which way the forearm points, and ask for its **shoulder end complete and rounded**. A back
  arm holding a prop up (flask, bell, staff) is **one piece**, bent as painted: that is how the rig uses it anyway.
- **Two-piece arms** (upper arm + forearm with a weapon): give each piece's direction and ask for the rounded elbow on
  both, so they overlap at the joint.
- **Belt gear**: list everything that hangs from the belt with the torso, and write "no coat below the belt" rather
  than "nothing below the belt" (that contradicts the hanging tubes and pouches).
- **Lengths of skirts and robes** as painted (mid-thigh, knee, mid-shin, ground), and where props hang (the harpooner's
  lantern hangs from the hand, not the belt).
- Each brief states the exact piece count, a row layout (legs in the bottom row) and a size rule (a foot no longer
  than the head, a shin as wide as its thigh's bottom), and forbids laying a part on its side.

## Sheet checklist

- [ ] All parts present, none touching another, plain white or transparent background, nothing cut off at the edge.
- [ ] Every part complete: nothing missing where it was hidden in the reference.
- [ ] Same style, colours and lighting as the reference; no new armour pieces or design changes (the knight's second
      sheet redrew the mail skirt as square scales: that part was taken from the first sheet).
- [ ] Legs straight; thigh, shin and foot separate; the thigh starts at the hip joint and is not wider than the
      painting's (the first knight thighs were round buckets).
- [ ] Far-side parts may come out tinted (the knight's far leg was blue): fixed with `tone`, no redo needed.

## Lessons from the knight

- The cutter must keep white highlights (bright steel, a rim's bevel) as paint; only white ringed by ink and thick
  enough to be an opening (a ring's eye) is background. Cloth and lanterns get `nowhite`.
- Parts of an AI sheet are not to one scale: place each by pins on the painting, legs on the rig's joints.
- A narrow crevice that opens while walking (between hip and shield) gets a flat dark `solid` shadow behind it rather
  than parts moved around, which only moves the gap.
- Thighs: owner wants them full width as painted (narrowing them to 75 % read as too thin).
- Cloth legs (alchemist): draw the trouser thigh **over** the shin (foot, shin, thigh) and pin its bottom a little below
  the knee, so the trouser bunches over the shin's cuff instead of the cuff reading as a boot top.
- Arms and weapon all rigid with the chest (harpooner): nothing moves against the torso, so a `paint` cut keeps the
  painted pose exactly. Keep the polygon tight to the glove where it lies over the coat: painted coat inside it stays
  put while the coat moves and shows as a straight edge.
- Boots with knee guards (harpooner): draw the shin **over** the thigh (knight order) and pin it at the guard's centre.
- A coat open at the front: the flap that covers the near leg in the painting goes in front of the legs, the other half
  behind them. A swinging arm opens a gap to the coat behind it: a flat dark `solid` backing fills it.
- A closed knee-length coat (hunter): a thigh swinging back pokes out past the coat's back edge (slivers between the
  ragged hem's tatters). Make the back half `cloth` that trails (`trail` ~20, `edge` at the body's middle), not a
  `pelvis` that only follows the thighs.
- A part Muse drew with an extra bit the painting hides (the crossbow piece's elbow): `"erase": [[x, y], ...]`.

## Lessons from the cantor (robes)

- Muse reads "front and back half" of a robe as **forward and rear** (maroon front, dark trailing back), not near and
  far. Both halves then go **in front of the legs** (`pelvis` with `lead`: the robe's front follows the leading thigh,
  its back the trailing one), so only the shoes step out under the hem. `follow .3` keeps a heavy robe calm; `.4` flared
  the hem up like a bell.
- Slippers under a robe: draw the shin **before** the shoe (shin, foot, thigh), so the shoe covers the stocking's cut end.
- A painting cut rigid with the chest (stole, far chest) meets a sheet part with a seam: end the cut on an ink line (the
  collar), cover the torso part's hem with it, and `tone` the sheet part to the painting's colours (the sheet's maroon
  robe was twice as bright).
- The sheet's torso may end above the robe's waist: narrow the robe (`sx`) and pin it taller, so its top runs under the
  torso. A dark `solid` backing hides the robe behind the swinging arm.
- Legs that only fill a robe can be narrowed (`sx` .5 thigh, .75 shin) so no knee pushes out of its front, and `band` lets
  both steps spread the robe alike (with it, `follow .5` suits the second sheet's narrower robe).

## Lessons from the pilgrim

- A mantle drawn as one piece (shoulder cape + long cape) is used twice: whole behind everything as trailing `cloth`,
  and again over the arms with all but the shoulder cape erased. The erase polygon must cover the **whole** canvas below
  it, or a still copy of the cape's tail stays behind the moving one.
- A skirt with `lead` pulsed wide on one step and narrow on the next: the hips narrow from the painting's spread while
  walking. Give the rig the walking hip spread at rest too (`hx: 10`, the feet set apart by `standX`) and the skirt a
  `band` as wide as the robe's middle.
- JPG sheets: `"trim": 1` removes the pale hairline. Do not use plain `nowhite` on cream cloth (it bites holes in the
  highlights); give it a box around the torn hem.
