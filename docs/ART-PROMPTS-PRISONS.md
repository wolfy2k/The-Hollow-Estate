# Gemini prompts: the three prisons on the village map

**Painted and in the game (2026-12-27)**, both sheets at the first try: `assets/v-toll|v-bridewell|v-keep.webp` and the same with `-empty`. Cut with `tools/cutout.py --ground ... 640 640`,
then the snow toned down to the estate's (pale pixels x .76 .86 .97), because Gemini paints it whiter than the map. The prompts, **three in one picture**, for a redo:
What the places are: `docs/DESIGN-LOCATIONS.md` ("The prisons").

## How to work
1. New Gemini chat. Upload the style picture (estate, mine and guild hall side by side on white, made from `assets/v-estate|v-mine|v-guild-2.webp`), paste **message 1**.
2. Make 3-4 variants and keep the best sheet. If only one building is wrong, use a fix line in the same chat.
3. In the same chat, with the accepted sheet attached, paste **message 2**: the same three after their prisoner is free.
4. Save as `prisons-lit.png` and `prisons-empty.png`. They are cut into `v-toll|v-bridewell|v-keep.webp` and the same names with `-empty`.

## Message 1: the three prisons
```
Create ONE wide image (landscape 16:9, the highest resolution you can make) with THREE separate buildings side by side in one row. They are map pictures for my dark gothic game.

STYLE: the attached picture shows three buildings that are already in the game. Use it only as the style reference: the same hand-painted ink-and-watercolour look, dark ink outlines, cold blue-grey night palette, thick snow and icicles on the roofs, a few small warm amber lights. Do not copy these buildings and do not use their blue banners. The world is a snowbound old Bohemia between the late Middle Ages and the Thirty Years' War.

RULES FOR EVERY BUILDING:
- the same high three-quarter view as in the attached picture, looking down at about 40 degrees, with the entrance side facing the viewer
- all three at the same scale and about equally large, each a little wider than it is tall
- each stands on its own small irregular patch of snowy ground; the snow is clearly blue-grey, darker than the background, and ends in a crisp edge
- a wide empty white gap between the buildings; nothing touches a neighbour or the edge of the picture
- big, simple shapes and one clear landmark each, because the picture is shown very small
- pure flat white background, no shadow on the background, no scenery behind, no falling snow, no people, no graves, no text, no letters or numbers, no frames or dividing lines

FROM LEFT TO RIGHT:
1. THE TOLL GAOL: a small, squat, heavy stone lock-up beside a mountain toll road. One low storey, very thick walls, a steep snowy slate roof, an iron-bound door and one large barred window with amber light behind the bars. Landmark: a long striped wooden toll barrier, faded red and white, half raised across a short piece of road in front, with a stone counterweight. A lantern on a post and an iron-banded coin chest by the door. Poor, stubborn and a little absurd.
2. THE BRIDEWELL: a grim house of correction, a long two-storey workhouse of dark brick and stone with rows of small, evenly spaced barred windows, most of them dark, a few amber. It stands behind a high wall topped with iron spikes, with a heavy double gate. Landmark: a huge wooden treadwheel, taller than the ground floor, mounted on the outside wall and rimed with ice. A small bell turret on the roof, a heap of broken stones in the yard. Strict, orderly and tireless.
3. THE COLD KEEP: an abandoned mountain garrison tower on a bare outcrop of black rock. A tall, thick, square tower of almost black stone with broken battlements and a partly collapsed low wall around its foot, heavy with ice and deep drifts. All windows are dark except ONE narrow barred slit high up in the tower, glowing amber. Landmark: the black tower with its single light. An iron portcullis at the foot, a torn colourless flag frozen stiff. Silent, forgotten and proud.

Three buildings, three clearly different silhouettes, nothing else in the picture.
```

## Message 2: the same three, empty
```
Edit the attached picture. Keep all three buildings EXACTLY as they are: the same position, size, shape, camera angle, painting style, snow patches and pure white background. Change only this, because the prisoners have been set free:
- every window, lantern and lamp is out: no amber light anywhere, only cold blue-grey
- 1, the toll gaol: the door stands wide open, the toll barrier is raised all the way up
- 2, the bridewell: both halves of the gate stand open, the great wheel has stopped with one plank broken out
- 3, the cold keep: the portcullis is raised, the high slit window is dark, its bars bent outwards
Add nothing else: no people, no text, no footprints on the white background.
```

## Fix lines
- "Buildings 1 and 3 are good, keep them exactly. Redraw only building 2: ..."
- "The snow under the buildings melts into the white background. Paint it darker blue-grey with a crisp edge."
- "The buildings are too close together. Same buildings, wider empty gaps."
- "Too clean and too much like a cartoon. Rougher ink lines and duller colours, like the attached style picture."
- "The view is too low. Look down from higher, as in the attached style picture, so that more of the roof shows."
