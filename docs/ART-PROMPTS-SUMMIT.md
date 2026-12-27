# Image prompts: enemies of the Summit (Muse AI or any image generator)

The summit has two new foes. Today both are code-made placeholders built from older paintings (`dev/make_summit_art.py`):
- `assets/e-krakonos.webp` (boss, 540x900): the antlered warden repainted storm-grey, with a hat and beard laid on top. It reads as
  Krakonoš at game size, but the hat and beard are flatter than the painting under them. **The main job.**
- `assets/e-alpha.webp` (704x421): the road wolf repainted frost-white. It already looks right; a new painting is optional.

Reference pictures on white, at 2x scale, are in `.tmp/muse-refs/` (made from the game's own sprites):
`e-warden.png`, `e-wolf.png`, `e-perkmistr.png` (style), `e-krakonos.png`, `e-alpha.png` (today's placeholders).

## How to work
1. Use a new generation for each enemy. If the tool takes a reference image, upload the **style** reference named in the prompt
   (and the placeholder as a layout reference, if it takes two).
2. Paste the **Common block**, then the enemy text. Put the **Negative block** in the negative-prompt field, if the tool has one;
   otherwise add it at the end as "Avoid: ...".
3. Ask for 3–4 variants and pick the one whose brushwork is closest to the references. If one drifts, regenerate with the fix lines.
4. Save the image as a PNG on a **white** background (for example `krakonos-new.png`) and give it to me. I cut it out with
   `python tools/cutout.py krakonos-new.png assets/e-krakonos.webp 540 900`, check it with a fight fixture, and tune its
   on-screen size (`maxW`, `tall` in `js/data-summit.js`) if needed.

Sizes: ask for a portrait canvas (2:3, e.g. 1024x1536) for an upright figure, or landscape (3:2) for the wolf. The figure must fit
completely inside the frame, with space around it. Nothing may touch the edges.

## Common block (paste first, every time)
```
A single full-body enemy character for a dark gothic turn-based RPG set in a snowbound Bohemian mountain range at night.
Hand-painted digital illustration, dark-fantasy style: dense ink linework, rough painterly brushwork, high detail on the
silhouette, ragged edges on cloth and fur. Desaturated cold palette (slate blue, grey, frost white, near-black) with at most one
small glowing accent. Lit from the upper left. Full body from head to feet (or nose to tail), standing on nothing, facing LEFT
in a three-quarter view, as if facing the player's party across a battlefield. Pure flat white background, nothing else on the
canvas: no ground, no cast shadow, no scenery, no snowfall around it, no text, no frame, no watermark. Centred, filling about 85%
of the canvas height, completely inside the frame.
```

## Negative block
```
background scenery, ground, floor, shadow on the ground, falling snow, vignette, frame, border, text, logo, watermark, signature,
cropped limbs, cut-off feet, cut-off tail, multiple characters, cute, chibi, cartoon, anime, 3D render, plastic, photo, bright
saturated colours, gore
```

## 1. Krakonoš, old lord of the mountains (boss) — replaces the placeholder
Style reference: `e-warden.png` (also `e-perkmistr.png`, the other location boss). Layout reference: `e-krakonos.png`.
Canvas: portrait 2:3.
```
Krakonoš, the giant spirit-lord of the Bohemian mountains from Czech folklore, appearing as a towering, gaunt old man. A wide-
brimmed, battered dark felt hat with a drooping brim, snow lying on the brim and in the dent of the crown, a frayed dark-red band.
A very long, wild white beard down to his belt, in wind-tossed locks with frost on it. Under the hat brim only a shadowed face: a
hooked nose, deep wrinkles, and two cold pale-blue glowing eyes, his one glowing accent. A heavy, ragged storm-grey cloak and
coat, layered and torn into long tatters that blow to the right as if a gale were behind him, hung with icicles and rime. A tall,
gnarled, thorny walking staff of mountain pine in his right hand (the hand nearest the viewer, held out to the left), its top
twisted like a root. Big worn boots. He stands slightly hunched but huge, patient and menacing, a mountain storm in the shape of
an old man. Not a skeleton, no antlers, no armour.
```
Fix lines: "the beard must be long and white, down to the belt" · "keep the wide hat, no antlers, no horns" ·
"he must face LEFT" · "less cartoon, more like the attached painting's brushwork" · "only the eyes glow, nothing else".

## 2. The White Alpha, leader of the ridge pack — optional repaint
Style and layout reference: `e-wolf.png` (the road's wolf, which the Alpha must outrank). Today's look: `e-alpha.png`.
Canvas: landscape 3:2.
```
The White Alpha, a huge pale wolf that leads a pack of mountain wolves: bigger and heavier than an ordinary wolf, with a thick
ruff of frost-white fur standing up along the neck and shoulders, ice clotted in the fur and icicles hanging from the belly and
jaw. Grey-white coat shading to blue-slate in the folds, a dark muzzle with bared teeth, an old scar across the snout and a torn
ear. Ice-blue glowing eyes, its one glowing accent. Head low, shoulders high, stalking towards the LEFT, mid-stride, about to
spring, the tail held out straight behind. Lean but massive, battle-worn.
```
Fix lines: "the whole wolf in frame, including the tail and all four feet" · "white and pale grey fur, not brown" ·
"facing LEFT, side three-quarter view like the attached wolf".

## Template for any later enemy
Copy this, fill the brackets, and paste it after the Common block.
```
[Name], [one line: what it is, from which tale or place]. [Body: size and build compared to a man, posture]. [Head and face:
what can be seen, and the ONE glowing accent if any]. [Clothes, fur or hide: materials, how worn or frozen, how they move in the
wind]. [What it holds or carries, and in which hand]. [Pose: facing LEFT, what it is about to do]. [Mood in three words].
Not [what it must not look like, e.g. "not a skeleton", "no armour"].
```
Checklist before generating: faces LEFT · the whole body is in frame · white background · one glowing accent at most · a cold
palette · it reads as a silhouette at thumbnail size (try squinting at it).

## Also optional: the map peak and the location card
The peak is **painted and in the game (2026-12-27)**; the location card is still a capture of a code-drawn room (without the Common block's white background).

**Map peak** (`assets/v-summit.webp`; cut by hand, for a redo: `cutout.py` takes bright snow for paper and punches holes in it, so only the white that touches
the edge of the picture goes, and the clouds are made see-through; then the snow toned down as in
`docs/ART-PROMPTS-PRISONS.md`). Upload the style picture (estate, mine and cold keep side by side on white), then:
```
Create ONE image (portrait 4:5, the highest resolution you can make) with ONE small mountain peak. It is a map picture for my dark gothic game.

STYLE: the attached picture shows three places that are already in the game. Use it only as the style reference: the same hand-painted ink-and-watercolour look, dark ink outlines, cold blue-grey night palette, thick snow and icicles, a few small warm amber lights. Do not copy these buildings. The world is a snowbound old Bohemia between the late Middle Ages and the Thirty Years' War.

THE SUMMIT: the haunted peak of Krakonos, the old lord of the mountains. A steep, crooked crag of dark, almost black granite, its top leaning slightly like a hunched old man in a cloak, but it must stay a real mountain: only a hint, no face. Heavy snow lies on every ledge, long icicles hang under the overhangs, and the wind blows a thin plume of snow off the top.
- at the very top: a tall weathered wooden cross, thick with ice, and beside it one dead spruce split by lightning
- a narrow path climbs from the lower left front in three clear zigzags with rough stone steps, marked by tall wooden poles, up to the cross
- halfway up on a ledge: a tiny stone hermit's hut with a snowy roof and ONE amber window
- at the foot, front left, where the path begins: a small wooden wayside shrine with an amber lantern
- a few crooked snowy spruces and boulders round the foot
- one thin ring of pale cloud round the upper third, painted with soft but clear edges, not hiding the path

RULES:
- the same high three-quarter view as in the attached picture, looking down at about 40 degrees, as if the mountain were a small model on a table
- a little taller than it is wide, one compact shape, filling about 85% of the height of the picture
- it stands on its own small irregular patch of snowy ground; the snow is clearly blue-grey, darker than the background, and ends in a crisp edge
- big, simple shapes, because the picture is shown very small; the lowest part in the middle is only snow and rock, a name plate will cover it
- pure flat white background, no shadow on the background, no sky, no other mountains behind, no falling snow, no people, no animals, no text, no letters or numbers, no frame

One mountain, nothing else in the picture.
```
Fix lines: "Too big and realistic. A small, compact model of a peak, seen from above, like the buildings in the attached picture." ·
"The snow melts into the white background. Paint it darker blue-grey with a crisp edge." · "Make the path and the cross clearer and larger, everything else simpler."
Then measure the lit spots with `python tools/winfind.py assets/v-summit.webp` and update `summit` in `VWIN` (`js/village-art.js`).

**Location card** (`assets/loc-summit.webp`, 1200x750, landscape, full scene, no cutout):
```
Night on the bare summit of a Bohemian mountain above the forest line: crags crusted with snow, a line of waymark posts going up into
drifting cloud, a full moon. In the middle, Krakonoš, the old lord of the mountains, stands on the path with his staff, his
grey beard and broad hat white with rime, eyes glowing pale blue. Wind tearing snow off the ridges. Cold, lonely, huge.
```
Make `assets/loc-summit-end.webp` from the same picture without him (the end screen after he is beaten).
