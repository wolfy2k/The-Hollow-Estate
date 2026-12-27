# Gemini prompts: Estate and Mine map pictures

Both are map-village cut-outs (`assets/v-estate.webp` 640x722, `assets/v-mine.webp` 573x660), painted on white, high 3/4 view.
The estate was repainted on 2026-12-27 as the ruined manor of the title (720x567): **section 4** holds its prompt, section 2 is the old castle, do not use it. Today's `v-mine` is a code-made placeholder (`dev/make_mine_art.py`): a bare wooden
headframe, a forge hut and a dark adit. It looks flatter than the houses, so the Mine is the main job here.
Reference pictures on white, 2x: `.tmp/gemini-refs/estate-today.png`, `.tmp/gemini-refs/mine-today.png`.

## How to work
1. New Gemini chat per picture. Upload the reference(s) named in the prompt, paste the **Common block** then the picture text.
2. Ask for 3-4 variants; pick the one closest to the estate's brushwork. If it drifts, reply with the "fix" lines at the end.
3. Save as `mine-new.png` / `estate-<n>.png` and give them to me. I cut them (`python tools/cutout.py <png> assets/v-mine.webp 573 660`), check
   with `npm run shot -- sprites`, and keep the pit-head / door anchor spots in `village-state.js` in place.

## Common block (paste first, every time)
```
A game asset for a dark-gothic snowy village map: ONE building complex, high 3/4 isometric view (camera looking down about 40 degrees
from the front-right), hand-painted watercolour-and-ink illustration, desaturated blue-grey night palette with a few warm amber
candle/lantern glows, snow on every roof and ledge, icicles, a small irregular patch of snowy ground under the building that fades
out at the edges. Pure flat white background, nothing else on the canvas, no cast shadow on the background, no text, no people,
no watermark, no frame. Subject centred, filling about 90% of the canvas height. Painterly, slightly rough edges, same style as
the attached reference building.
```

## 1. The Drowned Mine (new painting, replaces the placeholder)
Upload BOTH: `estate-today.png` (style reference only) and `mine-today.png` (layout reference).
```
Use the first image only as the painting STYLE reference (brushwork, palette, snow, glowing windows). Use the second image as the
LAYOUT reference and repaint it as a proper painted illustration of an abandoned flooded silver mine: a tall timber headframe with a
big spoked winding wheel at the top, leaning on a dark rocky snow-covered hillside; at the foot of the frame a timber-framed adit
(mine mouth) with a weathered beam lintel, a faint amber lantern glow deep inside and a little pooled black water at its threshold;
a short pair of rails with a rusted ore cart; on the left a low stone-and-timber winding house with a chimney, a snowy slate roof
and two warm lit windows; stacked props, a coil of rope, a few broken barrels and a pile of grey tailings; a thin line of mist
rising from the adit. Keep the same arrangement as the second image: headframe at the back, adit on the right, hut on the left
front. Feels abandoned, drowned and slightly haunted, not cheerful. Same canvas proportions as the second image (portrait, about
573x660).
```
Fix lines: "keep the headframe in the back and the mine mouth lower-right" · "less cartoon, more painterly like the first image" ·
"the hut windows should glow warm amber, everything else stays cold blue".

## 2. The Estate (optional refresh of the existing painting)
Upload `estate-today.png`. Today's picture is good; use these only if you want a variant (keep the file you like best).

**2a. Cleaner / sharper pass (same building)**
```
Redraw the attached estate in the same style and the same composition, but crisper: cleaner roof shingles, clearer stonework on the
towers, sharper window tracery, and a calmer, more even snow patch. Do NOT change the buildings, the tower positions, the courtyard,
the front steps, or the chimney with smoke. Same canvas proportions (640x722).
```
**2b. Haunted version (for later story beats, e.g. after the boss)**
```
Same estate, same composition, same canvas: a haunted state. Most windows dark, only two or three with a cold green-white glow, a few
roof sections collapsed, ivy-like dead vines on the towers, deeper snow drifts against the walls, a faint pale mist along the
ground, the chimney smoke replaced by a thin cold vapour. The courtyard and the front steps stay recognisable.
```
**2c. Night lantern version (lit)**
```
Same estate, same composition and canvas: warmer and more alive. All windows glowing amber, lanterns on posts along the front steps
and the low wall, a torch at the gatehouse corner, light spilling on the snow in front. Buildings unchanged.
```

## 3. Optional: the wheel-chamber picture (`assets/loc-mine.webp`, 1200x750, landscape)
Painted and in the game (2026-12-27, from the sheet in `docs/ART-PROMPTS-SCENES.md`). Kept for a redo.
```
Landscape illustration (8:5), dark-gothic painting, interior of a flooded silver mine's wheel chamber: a huge wooden winding wheel
standing still in the centre, black glassy water filling the floor and reflecting a few amber lanterns, rotting timber galleries,
stone arches fading into darkness, dripping stalactites, cold blue-grey palette with small warm lantern glows, volumetric mist.
Painterly, no people, no text, no frame, focal point in the centre, edges darker (vignette).
```

## After Gemini
Give me the PNGs and say which prompt each answers. I check anchors (door/adit position vs `VLOC_ART` use in `js/village-state.js`),
cut to the exact canvas size, and swap the file (one line per site in `WORKSITES`/`VLOC_ART`).

## 4. The Estate on the map must be the house of the title (owner 2026-12-27; painted and in the game)
`title.webp` is the look of the Estate: it is the first thing a player sees, and also its card and ending. The map used to show another house (an intact
castle with a spire and a keep). The house on the map, on the title and in the tab icon must stay the same one. Style picture: the house cropped from `title.webp` on the
left, `v-bridewell.webp` and `v-keep.webp` on the right, on white. Cut like the prisons (`docs/ART-PROMPTS-PRISONS.md`), then VWIN `estate` in `js/village-art.js`.
```
Create ONE image (square 1:1, the highest resolution you can make) with ONE building. It is a map picture for my dark gothic game.

THE ATTACHED PICTURE HAS TWO PARTS:
- LEFT, the big night painting: THE HOUSE. This is the Hollow Estate, the ruined manor house from the title of my game. Paint exactly this house, so that a player recognises it at once.
- RIGHT, the two small buildings on white: THE STYLE. Paint the house the same way as these: the same high three-quarter view from above at about 40 degrees, the same black ink outlines, the same cold blue-grey colours, the same kind of small patch of snowy ground.

THE HOUSE, seen from above, with everything that makes it recognisable:
- a long two-storey manor house of crumbling grey-brown plaster and stone, its two wings meeting at an angle, wider than it is tall
- the LEFT wing is a ruin: the roof has fallen in, bare black rafters stick out, the end wall is broken to a jagged point, all its windows are black holes
- in the middle a small entrance porch with columns and a few snowy steps
- the RIGHT wing still stands: a snowy roof with holes, a pointed gable at its end with two tall narrow gothic windows
- three or four square stone chimneys, one with a thin wisp of smoke
- ONLY the right wing is lit: the two tall gothic windows and two ground-floor windows glow amber, every other window is dark
- in front of the house a snowy yard with fallen branches, closed off by a black wrought-iron fence with spikes; in the middle of the fence a double iron gate stands open between two stone pillars
- one big bare crooked tree on each side of the yard

RULES:
- NO towers, NO spire, NO battlements, NO church, NO castle: it is a country manor house, low and broad
- one compact shape, filling about 85% of the width of the picture; big, simple shapes, because it is shown very small
- the snow on the ground is clearly blue-grey, darker than the background, and ends in a crisp irregular edge; nothing is cut off, the whole edge of the snow is in the picture
- pure flat white background, no shadow on the background, no sky, no moon, no hills, no falling snow, no people, no text, no letters, no frame

One house, nothing else in the picture.
```
