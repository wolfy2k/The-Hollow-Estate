# Room art: the estate's painted things

The strongbox, the timber doors and the estate's furniture are **modelled in Blender, painted over by a script and shown as pictures**.
The game stays 2D: no 3D engine, nothing to install, it runs from `file://`. Blender is a workshop tool only.

| What | Where |
|---|---|
| Models, one function per thing | `dev/blender/furniture.py`, `chest.py`, `door.py` (shared kit: `kit.py`) |
| The painted look (brush clumps, bands of light, ink, hatching, snow) | `dev/blender/paint.py` |
| Render, paint, lay on sheets | `dev/blender/build.py` |
| The sheets | `assets/r-chest.webp`, `r-door.webp`, `r-rooms.webp` (about 380 KB) |
| Where each thing lies on its sheet (written by `build.py`, never by hand) | `js/data-room-art.js` (`ROOM_ART`) |
| Setting them into rooms, turning lid and leaves | `js/scene-room-art.js` |

Used by the estate, the prisons and the mine (shelves, racks, grilles, fires, pegs, crates, rubble), the strongbox also by the road's stash and the
summit's weather hut. Prison gates and mine doorways are still drawn in code, and so are windows, stairs, portraits, trophies and all curios but the strongbox.

## Commands
```
python -m venv ~/bpy && ~/bpy/bin/pip install bpy==5.3.1 numpy scipy pillow opencv-python-headless OpenEXR   # Python 3.13
~/bpy/bin/python dev/blender/build.py render <dir> [chest|door|<furniture name> ...]   # no names: everything, about a quarter of an hour
~/bpy/bin/python dev/blender/build.py pack <dir>                                       # seconds: paints, writes the sheets and the table
```
`<dir>` keeps the clean renders (`.exr`, big, not in git: use `.tmp/room-art`). `pack` needs **all** of them there, so render everything once, then only what
you change. `SPP` = samples (24 is enough, the painting hides noise), `THREADS` = cores.
Look at the result with `npm run shot -- "?fixture=explore"` (or `stash`), then `npm run verify`.

## Change or add a thing
1. A function in `furniture.py`: 1 unit = 100 px of the stage, floor `z` 0, the wall at `y` > 0, the viewer in front at `y` < 0. Its last line returns the window
   `(x0,x1,z0,z1)` it is rendered in. Add it to `PIECES`, and its name to `NAMES` in `build.py`. Two variants (`v` 0 and 1) keep a room from repeating itself.
2. In `js/scene-room-art.js` a row in `ROOM_WALL` (stands against the wall: how much of its place and of the wall's height it takes) or `ROOM_FLOOR`
   (stands free: half width of its shadow). `turn` / not `one` = it may be shown the other way round.
3. Its key in a room's list: `INT_ROOMS` (`js/scene-interior-rooms.js`), `PRISON_ROOMS`.

## What makes it look like the rest of the game
- **Light is the same on everything** (`light()`): a warm lantern from the left, cold window light from the right. Do not light a thing on its own.
- **Few bands of light, ink round every shape.** `paint.py` draws ink where the object number changes, so parts that should have a line between them must be separate
  objects. Numbers from `GOLD` on are small treasure: thin ink, rich colour. Numbers in `RESERVED` (`kit.py`) mean something to `paint.py`: snow, passage, gold.
- **Dark and dull colours.** The painting lifts and hardens them: a red that looks right in Blender is pink in the room. Start a third darker than you want it.
- Edges are hewn, boards differ, things lean a little. A clean box looks like a computer drew it.
- `lohi` in `SHEETS` (`build.py`) is the span of light pressed into bands. It is **pinned**: measured anew per layer, the lid would change colour when it opens.

## What moves is never a row of frames
A strip of frames would be ten times the download and could not follow the camera. Instead a few still layers are moved in true perspective:
- **Strongbox** (`chestLidArt`): body, lid from outside, lid from inside. The lid turns on its hinge in 3D, its three corners are projected and the picture is laid on them.
  `lidU` 0..1 is the opening, `chestLidTurn` its weight (heaved up, falls back, rebounds). `full` fades to `bare` while the light of the gold goes out.
- **Doors** (`roomLeaf`): frame and two leaves; a turning leaf is drawn in narrow upright strips, each as high as its distance makes it. Closed and ajar are kept as
  pictures (`roomDoorRest`), only a door that is just moving is drawn anew. The line of light under a door shows only while it is shut.
- **Fires**: the hearth is a picture, the flames are the road camp's (`campFlames`).

## Bounds
- Memory: all three sheets unpacked are about 10 MB; `BUDGET.memory` in `dev/dev-perf.js` has 2 MB to spare with them. Before adding much, make something smaller
  (`to` in `SHEETS` = px per unit on the sheet).
- A room waits for its pictures (`intAhead`, six seconds at most), and a sheet that comes later still has everything painted again (`roomPicCame`).
- On `file://` a canvas with a picture on it cannot be read back: a test that measures pixels uses the outline from `ROOM_ART` (`dev/dev-errand.js`).
- The strongbox's left edge is in `FOOT_EXT` / `FOOT_ROOM` (`js/scene-errand.js`), the hero stops there; the `errand` suite measures it.
- Not for heroes, foes or village houses: their paintings are the game's look (`docs/FIGURES.md`, `docs/VILLAGE.md`).
