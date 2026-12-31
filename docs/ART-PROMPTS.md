# Prompts for new paintings

Every picture the game needs is painted (only 16 superiors still look like their kind). This file is for the **next** one: what works with Gemini (or Muse), so a new place, foe or person fits the rest.
The exact prompts of the pictures already in the game are in the git history (`git show 19357386:docs/ART-PROMPTS-PEOPLE.md`; also `-PRISONS`, `-SCENES`, `-SUMMIT`, `-GROWTH`, `-WORKSITES`, `-ICON`).
A hero who walks is made from a parts sheet instead: `docs/PARTS-SHEET.md`.

## How to work
1. A new chat for each picture or set. Attach a **style picture**: three or four finished pictures of the same kind from `assets/`, side by side on white. Say that it is only the style, not to be copied.
2. Several pictures of one kind go on **one sheet** ("three separate buildings in one row"): they match each other better than pictures made one by one.
3. Ask for 3-4 variants, keep the one closest to the brushwork of the rest. Correct in the same chat, one thing at a time: "Keep 1 and 3 exactly. Redraw only 2: ...".
4. A second state (empty, lit, another level) is an **edit of the accepted picture**: "Keep everything EXACTLY as it is. Change only this: ...". Levels of a house go as a chain, each from the one before.
5. Save as PNG on white. Cut with `python tools/cutout.py in.png out.webp W H` (`--ground` for a building on its patch of snow, `--canvas` to keep the margins). Bright snow at the edge may be taken for paper: look at the result with `npm run shot -- sprites`.
6. Gemini paints snow whiter than the map: tone pale pixels down (x .76 .86 .97). A building's lit windows: `python tools/winfind.py <picture>`, its line goes into `VWIN` (`js/village-art.js`).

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
Foes stand in a fight, side-on (owner 2026-12-31): the first Krakonoš strode, the first superiors faced the player, and both had to be painted again. Never write "three-quarter" for a foe.
The superiors not painted yet: `docs/ART-PROMPTS-SUPERIORS.md`. Squint at the picture: it must read as a silhouette. Then: `docs/DESIGN-FOES.md`, "A new foe", and `docs/FIGURES.md`.

## A person on the road
Painted like the **heroes** (clear outline, worn colours), never like the foes (black rags, teal glow). One picture each, 640x900, they only stand.
```
Full body from head to feet, facing LEFT in a three-quarter view, standing calmly and waiting, not fighting. An ordinary living human, tired, cold and a little strange: no monster, no skull face, no magic glow. Realistic adult proportions, thick winter clothes, a little snow on shoulders and hat.
[Who]: [age, build, face]. [Clothes]. [What they hold out: the thing they offer]. Strong colour: [one].
```
What made them grim enough: "About half of every figure must be solid black ink shadow, thick rough uneven outlines, hard-edged light, gaunt faces partly hidden in shadow, grim gothic graphic novel, not a children's book."

## A scene (the card of a place, an ending)
Landscape, 1200 wide. "The most important thing is in the middle, nothing important in the top or bottom fifth" (it is cut to a wide strip), one warm light, corners darker than the middle, a colour of stone of its own for each place.

## An icon
One object, straight from the front, about 70 % of the height, on one plain dark colour to the edges, "shown as small as a fingernail: very few details, thick lines, the strongest possible contrast".
