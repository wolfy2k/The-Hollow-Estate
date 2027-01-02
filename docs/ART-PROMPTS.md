# Prompts for new paintings

Every picture the game needs is there. This file is for the **next** one: what works with Gemini (or Muse), so a new place, foe or person fits the rest.
The exact prompts of the pictures already in the game are in the git history (`git show 19357386:docs/ART-PROMPTS-PEOPLE.md`; also `-PRISONS`, `-SCENES`, `-SUMMIT`, `-GROWTH`, `-WORKSITES`, `-ICON`;
`git show f658aa1f:docs/ART-PROMPTS-SUPERIORS.md` and `-FOES`, the forty foes of today `git show 268e7655:docs/ART-PROMPTS-FOES.md`).
A hero who walks is made from a parts sheet instead: `docs/PARTS-SHEET.md`.

## How to work
1. A new chat for each picture or set. Attach a **style picture**: three or four finished pictures of the same kind from `assets/`, side by side on white. Say that it is only the style, not to be copied.
2. Several pictures of one kind go on **one sheet** ("three separate buildings in one row"): they match each other better than pictures made one by one.
3. Ask for 3-4 variants, keep the one closest to the brushwork of the rest. Correct in the same chat, one thing at a time: "Keep 1 and 3 exactly. Redraw only 2: ...".
4. A second state (empty, lit, another level) is an **edit of the accepted picture**: "Keep everything EXACTLY as it is. Change only this: ...". Levels of a house go as a chain, each from the one before.
5. Save as PNG on white. Cut with `python tools/cutout.py in.png out.webp W H` (`--ground` for a building on its patch of snow, `--canvas` to keep the margins). Bright snow at the edge may be taken for paper: look at the result with `npm run shot -- sprites` (village pictures) or `python tools/cutout.py --sheet .tmp/x.webp "assets/e-*.webp"`.
6. Gemini paints snow whiter than the map: tone pale pixels down (x .76 .86 .97). A building's lit windows: `python tools/winfind.py <picture>`, its line goes into `VWIN` (`js/village-art.js`); its picture with the lights out: `python tools/lightsout.py <name>`.

## Said in every prompt
```
STYLE: the attached picture shows pictures that are already in my dark gothic game. Use it only as the style reference: the same hand-painted ink-and-watercolour look, black ink outlines, rough brushwork, cold blue-grey night palette, one small warm amber light. Do not copy them. The world is a snowbound old Bohemia between the late Middle Ages and the Thirty Years' War. No top hats, nothing modern.
RULES: pure flat white background, no shadow on the background, no scenery, no falling snow, no text, no letters or numbers, no frame. Nothing touches the edge of the picture. The highest resolution you can make.
```
Fix lines that worked: "Too clean and too much like a cartoon. Rougher ink lines and duller colours, like the attached picture." · "Less photo, less 3D: ink outlines and flat painted shadows." · "Too many details. Fewer, thicker lines."

## A building or place on the map
```
[ONE building / THREE separate buildings in one row, all at the same scale, wide white gaps between them], a high three-quarter view from above at about 40 degrees, the entrance side facing the viewer.
[Name]: [what it is, storeys, walls, roof]. Landmark: [the ONE big thing it is known by]. [One or two amber lights]. [Mood in three words].
Big, simple shapes, because it is shown very small. It stands on its own small irregular patch of snowy ground; the snow is clearly blue-grey, darker than the background, and ends in a crisp edge. No people.
```
A level of a house keeps the camera, the door, the main chimney, the patch of snow and the canvas (`docs/VILLAGE.md`, "Stages and house levels"). The Estate is always the ruined manor of `title.webp`: low and broad, no towers.
Fix lines: "The snow melts into the white background. Paint it darker blue-grey with a crisp edge." · "The view is too low. Look down from higher, so that more of the roof shows."

## A foe
```
A single full-body enemy, portrait 2:3 (an animal: landscape 3:2). [Name], [what it is, from which tale or place]. [Build compared to a man]. [Head and face, and the ONE glowing accent, if any]. [Clothes, fur or hide: how worn or frozen]. [What it holds, in which hand].
Seen from the SIDE, in profile, facing LEFT: chest, knees and toes point left, only one eye is visible, it looks at its opponent and not at us. STANDING STILL with both feet on one ground line, never in mid-step. Lit from the upper left. Complete from head to feet, filling about 85 % of the height. [Mood in three words]. Not [what it must not look like].
```
**A foe is painted on magenta, not on white** (2026-12-31, all forty): white paper leaves white streaks and a pale rim that show on the dark ground. In the RULES above say instead: "pure flat magenta background (#FF00FF). Fully opaque paint, no dry-brush gaps, no smoke or mist, no bright outline."
Ask for **gaunt and slim**: "broad" or "solid" makes them fat. The ground is measured by the cutter, so hot pink works too, but ask for pure #FF00FF.
A boss is the exception to "gaunt": it needs weight. Say it in parts of the body ("massive hunched back, thick heavy arms, huge hands") and give its width as a share of the height.
Foes stand in a fight, side-on (owner 2026-12-31): the first Krakonoš strode, the first superiors faced the player, and both had to be painted again. Never write "three-quarter" for a foe.
Squint at the picture: it must read as a silhouette. What comes after the painting: "After a foe is painted" below.

### Fix lines (paste in the same chat)
- Looks at the player → `Same picture, but turn it fully into profile, facing left, only one eye visible. Change nothing else.`
- Walks or attacks → `Same picture, but it stands still, both feet on one ground line, weight even. Change nothing else.`
- Figures touch → `Same picture, but with a wide empty gap between the figures. Change nothing else.`
- One figure is wrong → `Same picture, but change only the third figure from the left: ... Keep the others exactly as they are.`
- Too clean or too smooth → `Same picture, but with rougher black ink lines and brushwork, exactly like the attached picture. Darker and less colourful.`
- Too dark → `Same picture, but lighten the dark clothes a little so that folds and details can be read. Change nothing else.`
- Smoke, ground or a shadow → `Same picture on a pure flat magenta background (#FF00FF), with no smoke, no ground and no shadow.`

## A superior
All 24 have a picture of their own (`SUP_ART`). Two on one sheet came out clean and large enough (2027-01-01).
Attach the picture of its kind (`assets/e-<key>.webp`). Several at once: one row, with wide gaps.
```
The attached picture is an ordinary enemy from my dark gothic game. Paint a NEW picture: its superior, "[Name]", [who it is among its kind]. It must be recognised at once as the same kind of creature, only older, stronger and more important.
[Then the description, pose and rules as for a foe.] Only the one small glow described, no other bright colour, no neon.
```

## The camp and the finds in ink
The objects are first drawn by code (`js/scene-props*.js`, `js/scene-exterior-*.js`, `js/scene-camp-art.js`), then painted over in ink (2027-01-01), so the picture fits the flames, swings and labels.
A sheet of the code's objects on magenta (five or six, wide gaps) is picture 1, some heroes are picture 2, the prompt is `dev/ink-props/prompt.txt`. Gemini keeps every position. Straight thin posts come out like pencils: ask for "rough hewn logs, crooked, all different".
Save the sheet to `dev/ink-props/out/`, say in `dev/ink-props/layout.json` where each object stands on it, then `python dev/make_ink_props.py` writes `assets/ink-<group>.webp` and `js/data-ink.js`. Compare with `?ink=0`.

**The signposts** (2027-01-01) are one sheet of loose parts (post, two boards, strap, bracket, lamp), once under snow for the Summit and once bare for the road (owner: no snow on the road's signs). `python dev/make_ink_sign.py <bare sheet> <snowy sheet> <camp sheet>` (the last for the flag on a camp's post) cuts them into `assets/ink-sign.webp` (road) and `assets/ink-trail.webp` (Summit: the same oak, grey), tints a board for each kind of road and writes their lines into `js/data-ink.js` (run it again after `make_ink_props.py`, which writes that file anew).
To change one thing in a finished picture open it in Gemini's own editor (tap the picture) and say what goes and "CHANGE NOTHING ELSE": every part stayed within a pixel.
Gemini answered the code's sheet and a style picture four times with an error; words alone (each part, its place on the sheet, its proportions, "flat side view", the style lines of `dev/ink-props/prompt.txt`) worked at once.

**The party's lantern** (2027-01-01) is the signpost's lamp in old brass: the same script makes `assets/ink-lantern.webp` (`BRASS` its tones, `LANTERN` its size). Glass, light gauge and flame stay drawn by code.

**The camp fire's flames** (2027-01-01) needed no prompt either: `python dev/make_fire.py` draws a flip-book of 20 pictures that closes in a loop (`assets/ink-fire.webp`), flat ink tones cut from a field of heat, so each picture follows from the one before. `FIRE_BOOK` and `inkFire` in `js/scene-camp-art.js` show it, for the camp, the lean-to and the Summit's two fires (`sumFire`).

**The furniture of the rooms** (2027-01-01: sacks, crate, coffer, books, two coat stands) is one sheet of eight loose things on magenta, made from words alone: each thing in order, "flat side view, all at the same scale, two rows", the style lines of `dev/ink-props/prompt.txt`, "dark and quiet, they stand in the background".
`python dev/make_ink_kit.py kit <sheet>` cuts it into `assets/ink-kit.webp`, darker than the finds (`DARK`, `DULL`), and writes the `kit-` lines of `js/data-ink.js` (run it again after `make_ink_props.py`). Strongroom, entrance hall, a prison's goods and office and the mine's ore vault use it (`INT_KIT`, `js/scene-interior-rooms.js`).

**The estate's living rooms** (2027-01-01) came the same way from two sheets: the wall (dresser, tall clock, the Steward's key banner, two peg rails; one row) and the floor (toppled chair, broken table, empty frame, armchair and chest of drawers under dust sheets; two rows; the sixth, a covered candelabrum, looked like a ghost and is not used).
`python dev/make_ink_kit.py hall <wall> <floor>` writes `assets/ink-hall.webp` and the `hall-` lines. Servants' room, gallery, Steward's room, empty room, a prison's guardroom and gate use it. The burning hearths have the camp fire's flames (`intFlames`, `inkFire`).

**The Drowned Mine's things** (2027-01-01) came the same way from two sheets: the chapel (the saint carved in limewood, the guild's banner, the board of the dead miners' lamps, the votives; one row) and the mine (two tool rails, cart, barrel, timbers, silver: heap, shelf row, loose bars with a box; two rows of four).
`python dev/make_ink_kit.py pit <chapel> <mine>` writes `assets/ink-pit.webp` and the `pit-` lines. The saint stands once in her chapel, on a very wide screen twice. The ore veins are drawn by the code (`mineSeam`), the brazier burns with the camp fire's flames (`inkFire`). While the party packs for a quest the pictures of its place are fetched (`placeAhead`), so the first room is painted with them at once.

**What came down** (2027-01-01) is one sheet of six: a dead end's fallen masonry and the mine's broken timber frame, the mine office's tally board; below them three low heaps (dressed stone under snow, plaster with bricks and laths, mine rock with a bucket). "Every stone rests on others, nothing floats" did it.
`python dev/make_ink_kit.py fall <sheet>` writes `assets/ink-fall.webp` and the `fall-` lines; the estate, the prisons and the mine load it, for any of their rooms may be a dead end (`intRuin`, `mineCaveIn`). The arch and the dark behind it stay drawn by code.

**The blocked ways** (2027-01-01) needed no prompt: `python dev/make_ink_block.py` builds the snow slide and the rubble in five stages (whole to dug through) from the painted rubble and the cairn's boulder, draws the snow itself, and writes the `block-` lines of `js/data-ink.js` (run it again after `make_ink_props.py`).

## An old foe painted again
The owner wants **the originals, only better painted** (2026-12-31). New designs, lighter colours and soft light were turned down: "I preferred the original ones, they looked darker, more gothic". So attach the old pictures (five in a row, not ten: each comes out about twice as big) and say what stays:
```
These are characters from my dark gothic game. Paint them again as the same characters in much higher quality.
KEEP: every character, its face, clothes, weapons and size compared to the others, the order from left to right, and all the colours. Keep the DARKNESS: near-black clothes and bodies in deep shadow, pale faces, hands and metal coming out of the dark, ragged torn edges, heavy black ink. Do not make anything lighter, cleaner, prettier or more colourful. No comic-book look.
IMPROVE: sharp fine lines instead of blur, real texture in cloth, skin, metal and fur, well-drawn hands and faces.
CHANGE only this: [1. name: what is wrong and what it should be]
CANVAS: wide landscape 16:9, the highest resolution you can. Exactly FIVE separate figures in one row, all in profile facing LEFT, every one whole, with a wide gap between them. Then the background as for a foe.
```
Too light or too different → `Too different. Go back to the attached picture: the same figures, the same darkness, the same colours. Only sharper and with finer detail.`

### The style of today is Muse's (owner, 2026-12-31)
"I like Muse's figures. But I want them to be adjusted." The Perkmistr, the Steward, Krakonoš and the Revenant were painted a third time: Muse's figures, only stronger (the sheet: `git show d7803d5b:dev/foe-presence-sheet-2.webp`).
Attach the pictures that are **in the game now** as the model. A prompt that pointed at the pictures from before Muse brought back copies of them. The Steward's arm hangs down: stretched forward the owner did not like it.

### The same figures in the heroes' ink (since 2026-12-31, sheet by sheet)
In a fight Muse's figures looked out of place (owner): all blue-green, no black ink lines, detail that blurs when small. So Gemini draws them again. Attach first five heroes in a row (`assets/h-*.webp`, on white), then a sheet of five foes as they are in the game (on magenta), and say:
picture 1 is only the style; keep every figure, pose, outline, face and weapon of picture 2; change lines (strong black ink), shapes (fewer, bigger), light (clear steps) and colour (each material its own dull colour, each figure one dark colour of its own;
who wears ice keeps it, icy blue); a wide gap, no weapon or gown over another figure; no pink or purple. Cut with `--ink`.
Done: all forty foes (sheets 1 to 8).
**A figure from a sheet is small** (five or six on one picture: 170 to 410 px each, blurred in a fight). So each was drawn once more alone: its cut picture enlarged on magenta (756 x 1344, a beast 1344 x 1008), a new chat with "Create image" for each, shape 9:16 (beast 4:3), resolution 2K:
```
Redraw this game character as a sharp, high-resolution picture. The attached picture is a small, blurred enlargement of finished art; your picture is the same drawing at full quality.
KEEP exactly: the figure, its pose, its side view facing LEFT, its outline and proportions, its face, clothes, weapons, everything it holds or wears, and all its colours. Add nothing, leave nothing out, make nobody prettier, cleaner, more muscular or friendlier.
STYLE: grim gothic graphic novel in ink: strong rough black ink outlines, large solid black ink shadows, hard-edged light in clear steps, dull worn colours painted flat. No photo, no 3D, no smooth gradients.
SHARPER: crisp clean ink lines, readable face, hands and weapon.
PICTURE: only this one figure, whole, same place and size in the picture as in the attached one, same picture shape, highest resolution. Nothing touches the edge. Perfectly flat pure magenta background (#FF00FF). No ground, no shadow on the background, no glow, no white outline, no text. No magenta, pink or purple on the figure.
```
It comes back 1530 x 2720 with the same pose, face and colours, all 23 at the first try. Its frost is already in the picture: no line in `FROST`.

## After a foe is painted
1. Two figures that touch are parted by hand first. Then cut the sheet, one row, keys from left to right: `python dev/make_foes_chroma.py <sheet> ghoul,steward,wolf-sup` writes `assets/e-<key>.webp`, at most 720 x 900 px. Magenta mixed into the paint (veils, beards) is taken out (`despill`; a foe with nothing warm on it belongs in `COLD`, a cold lamp in `LAMP`; finished pictures: `--despill key,key`). An inked sheet from Gemini: `--ink` (cleans only the edge, so red and violet cloth stay; `FROST` gives cold back to a frozen foe). A superior's key ends in `-sup`; the first part of it goes into `SUP_ART` (`js/data-enemies.js`).
2. `python dev/make_shades.py <key> ...` (`<key>-sup` for a superior), its numbers into `SHADES` (`js/scene-omens.js`); a four-legged one also needs `BEASTS` in the script and its eye in `SHADE_EYE`, measured on the shade, not on the painting. The Servant has no shade.
3. Its head for the small portraits (turn order, Archive): `FOE_FACE` (`js/data-enemies.js`), measured on the new picture. The test says only when it is missing, not when it is old.
4. A wider picture makes a foe smaller on the stage: `maxW` in `js/data-enemies.js`; `tall` sets the height.
5. Commit the pictures, look at each large on a dark ground (holes, white specks, fringe), then in a fight: `npm run shot -- "?fixture=combat&enemies=ghoul,ghoul,widow,widow&sup=1"`. `npm run smoke -- foes` says what is missing. A new kind of foe: `docs/DESIGN-FOES.md`, "A new foe".

## A person on the road
Painted like the **heroes** (clear outline, worn colours), never like the foes (black rags, teal glow). One picture each, they only stand. In the game it is about 650 px high for a grown person (603 to 674 today; `PERSON_PX`, `js/scene-exterior-people.js`, turns px into size): cut the painting down to that.
```
Full body from head to feet, facing LEFT in a three-quarter view, standing calmly and waiting, not fighting. An ordinary living human, tired, cold and a little strange: no monster, no skull face, no magic glow. Realistic adult proportions, thick winter clothes, a little snow on shoulders and hat.
[Who]: [age, build, face]. [Clothes]. [What they hold out: the thing they offer]. Strong colour: [one].
```
What made them grim enough: "About half of every figure must be solid black ink shadow, thick rough uneven outlines, hard-edged light, gaunt faces partly hidden in shadow, grim gothic graphic novel, not a children's book."

## A scene (the card of a place, an ending)
Landscape, 1200 wide. "The most important thing is in the middle, nothing important in the top or bottom fifth" (it is cut to a wide strip), one warm light, corners darker than the middle, a colour of stone of its own for each place.

## An icon
One object, straight from the front, about 70 % of the height, on one plain dark colour to the edges, "shown as small as a fingernail: very few details, thick lines, the strongest possible contrast".
