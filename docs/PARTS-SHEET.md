# Parts sheets: animated heroes from separate painted parts

A walk cut from one standing painting has to invent the paint hidden behind every moving part (inner thighs, the space
under a skirt), and that always shows as holes, blocks or dangling pieces. A **parts sheet** gives every body part
complete, so nothing is invented. The technical pipeline is in `docs/FIGURES.md`.

## The twelve heroes: what each was made from

All are rigged and walk in the game. The numbers of every part are in `dev/parts/<class>-parts.json`, the flat dark backings (`solid`) in `dev/figures.json`; here only what a redo has to know. A sheet saved as JPG on white wants `trim: 1`.

| Hero | Sheet in `dev/parts/sheets/` | By hand, not from the sheet |
|---|---|---|
| Knight | `knight-muse-2.png`, mail skirt from `-1` | nothing |
| Alchemist | `alchemist-muse-1.png` | the raised arm with the flask is cut from the painting |
| Hunter | `hunter-muse-2.png` | the pack is cut from the painting; the dark upper sleeve (part 7) is not used |
| Cantor | `cantor-muse-2.png` | belt and the cloth under the far sleeve are cut from the painting |
| Harpooner | `harpooner-muse-2.jpg`, short skirt (`tasset`) from `-1.png`: cut both | the coat's dark opening and the ankle balls under the cuffs are erased |
| Pilgrim | `pilgrim-muse-1.png` | staff and its arm are cut from the painting; the front-facing foot on each shin is erased; one skirt serves as both halves |
| Nun | `nun-muse-2.jpg` | hood and shoulder drape (`mantle`) are cut from the painting; the shoes painted into the hem are erased; hidden legs are narrowed, `R.glide` .3 keeps the feet low |
| Reaver | `reaver-muse-1.jpg` | both feet to one scale (`s` .92) |
| Witch | `witch-muse-1.jpg` | near thigh (part 7) came as a whole leg: crop `witch-s1/part-07.png` to its top 215 px after every cut; no `nowhite` (it ate the white fur) |
| Zealot | `zealot-muse-1.jpg` | a flat `backing` fills the gap between the swinging arm and the torso |
| Hussite | `hussite-muse-1.jpg` | foot pins moved down to the real ankle (tall boots) |
| Warden | `warden-muse-1.png` | both hands follow the halberd (`hold`): run `python dev/split_part.py warden` after every trace; `R.back` brings the legs under the body |

`cantor-muse-1.png`, `hunter-muse-1.png` and `nun-muse-1.png` are older tries, no longer used. The two briefs kept as templates are `dev/parts/knight-brief.md` (armour) and `nun-brief.md` (a robe); the other ten:
`git show 19357386:dev/parts/<class>-brief.md`. Long robes are split into front and back halves with plain legs under them; a weapon held in both hands is one piece with both forearms.

## Steps for a hero

1. **Brief**: copy `dev/parts/knight-brief.md` to `<class>-brief.md` and change the part table (e.g. the warden: hat
   with head, red cape, halberd arm, lantern and spade on the belt; the cantor: robe in front/back halves, chained
   book on the belt). Reference: `python dev/parts_sheet.py ref <class>` writes `assets/h-<class>.webp` at 2x on white as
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
  far. For the cantor both halves then go **in front of the legs** (nun, witch and zealot keep the back half behind them; `pelvis` with `lead`: the robe's front follows the leading thigh,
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
