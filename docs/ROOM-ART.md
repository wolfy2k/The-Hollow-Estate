# Room art: the painted things of every place

The strongbox, doors, furniture and curios of the estate, the prisons and the mine, the finds and camps of the Mountain Road, what stands on the
Summit, and the landscape of both (trees, ground, ice, clouds), and what
the rooms themselves are built of (stone, plaster, brick, oak, floors, windows, stairs, rock) are **modelled in Blender, painted over by a script and shown as pictures**.
The game stays 2D: no 3D engine, nothing to install, it runs from `file://`. Blender is a workshop tool only.

| What | Where |
|---|---|
| Models, one function per thing | `dev/blender/chest.py`, `door.py`, `furniture.py`, `prison.py`, `mine.py`, `road.py`, `summit.py`, `wood.py` (trees, rocks, strips of ground), `sky.py` (clouds), `walls.py` (walls, floors, openings) (shared kit: `kit.py`) |
| The painted look (brush clumps, bands of light, ink, hatching, snow; `mist` for clouds) | `dev/blender/paint.py` |
| Render, paint, lay on sheets | `dev/blender/build.py` (`SHEETS`: which picture lies on which sheet, how large) |
| The sheets | `assets/r-<sheet>.webp` |
| Where each thing lies on its sheet (written by `build.py`, never by hand) | `js/data-room-art.js` (`ROOM_ART`) |
| Setting them into the scene, turning lid and leaves | `js/scene-room-art.js`; walls and floors: `js/scene-room-walls.js` |

Each place loads **only its own sheets** (`roomSheets()`), those of the last place are let go:

| Place | Sheets | Drawn by |
|---|---|---|
| everywhere | `chest` | `propChest` |
| estate | `rooms` `door` `curios` `finds`, the room itself: `stone` `oak` | `ROOM_WALL`, `ROOM_FLOOR`; `scene-props.js`, `scene-props-rooms.js` |
| prisons | the estate's without `oak`, and `prison` | `scene-interior-prison.js` |
| mine | `rooms` `mine` `minefinds`, the room itself: `rock` | `scene-interior-mine-decor.js`, `scene-props-mine.js` |
| road | `road` `camp` `sign`, the land: `wood` `way` `sky` (and `snow` on an upright phone) | `ROAD_FINDS` in `scene-exterior-finds.js`, `scene-exterior-camp.js`, `scene-exterior-props.js` (signpost), `scene-exterior-trees.js`, `-road.js`, `-sky.js` |
| summit | `summit` `sign`, the land: `rime` `snow` `sky` | `scene-props-summit.js`, waymarks and trees in `scene-interior-summit-ground.js`, the slope in `-snow.js` |

Still drawn in code, on purpose: the painted sitters inside the frames, the far mountains and hills, stars,
moon and northern lights, water, the Summit's trail, and everything that is alive (flames, smoke, mist, frost glints).

## Commands
```
python -m venv ~/bpy && ~/bpy/bin/pip install bpy==5.3.1 numpy scipy pillow opencv-python-headless OpenEXR   # Python 3.13
~/bpy/bin/python dev/blender/build.py render <dir> [<sheet>|<piece> ...]   # no names: everything, about two hours on four cores
~/bpy/bin/python dev/blender/build.py pack <dir> [<sheet> ...]             # seconds: paints, writes the sheets and the table
```
`<dir>/<model>/` keeps the clean renders (`.exr`, big, not in git: use `.tmp/room-art`). `pack` needs **all** pieces of the sheets it is asked for, so render a
sheet once whole, then only what you change. `SPP` = samples (24 is enough, the painting hides noise), `THREADS` = cores.
Look at the result with `npm run shot -- "?fixture=explore"` (or `stash`), then `npm run verify`.

## Change or add a thing
1. A function in the place's model file: 1 unit = 100 px of the stage, floor `z` 0, the wall at `y` > 0, the viewer in front at `y` < 0. Its last line returns the window
   `(x0,x1,z0,z1)` it is rendered in. Add it to `PIECES`, and its name to its sheet in `SHEETS` (`build.py`). Two variants (`v` 0 and 1) keep a room from repeating itself.
2. In `js/scene-room-art.js` a row in `ROOM_WALL` (stands against the wall: how much of its place and of the wall's height it takes) or `ROOM_FLOOR`
   (stands free: half width of its shadow). `turn` / not `one` = it may be shown the other way round.
3. Its key in a room's list: `INT_ROOMS` (`js/scene-interior-rooms.js`), `PRISON_ROOMS`.
4. A **find or curio** instead: `propPic(ctx,sheet,name,x,y)` on its ground point; on the road a row in `ROAD_FINDS` (snow over its foot, glints, what moves).
   A part that swings (key, bell, bucket, curtain) is a layer of its own, `<piece>.<layer>`, hung on its hook with `propPart`. What changes when it was used
   (box open, beacon lit, load dug out) is a layer too, laid over the same body. Its left edge for the errand hero comes from the sheet (`picFoot`).

## What makes it look like the rest of the game
- **Light is the same on everything** (`light()`): a warm lantern from the left, cold window light from the right. Do not light a thing on its own.
- **Few bands of light, ink round every shape.** `paint.py` draws ink where the object number changes, so parts that should have a line between them must be separate
  objects. Numbers from `GOLD` on are small treasure: thin ink, rich colour. Numbers in `RESERVED` (`kit.py`) mean something to `paint.py`: snow, passage, gold.
- **Dark and dull colours.** The painting lifts and hardens them: a red that looks right in Blender is pink in the room. Start a third darker than you want it.
- Edges are hewn, boards differ, things lean a little. A clean box looks like a computer drew it.
- Outdoors every piece gets **snow over its foot** in the game (`extSnowBase`), or it stands on the snow like a cut-out. `tone` in `SHEETS` cools what stands
  further back (fence, wall, milestone). Things too thin for the light, needles above all, come out black: make them paler and thicker.
- Straw, hay and needles take a number from `HAIR` on (`kit.py`): a bundle gets ink only round it. Inked blade by blade it is a black heap.
- `lohi` in `SHEETS` (`build.py`) is the span of light pressed into bands. It is **pinned**: measured anew per layer, the lid would change colour when it opens.

## The land
- **Trees** (`fir`, `birch`, `tall`…) are a handful of different ones; the game picks by place (`extHash`), turns every other round and stamps a whole far wood
  out of small tinted copies (`treeStamp`). A new tree = one line in `PIECES`, its name in `FIRS`, `BIRCHES`, `RIMED` or `SNOW_GHOSTS`.
- **Ground** (`way`, `shore`, `slope`) is a strip that repeats every 12 units. Everything in it must repeat too: noise through `around()`, single stones through
  `twice()`. It is rendered one unit longer (`wrap` in `SHEETS`), the two ends run into one another. The camera is far away and level, the ground itself lies tilted
  (`LIE`), so nothing changes its angle along the strip. Its light is a sun (`low()`): a lamp would be brighter in the middle and the seam would show.
- Thin snow on ground or ice gets no ink round it: such ground takes a number from `GROUND` on (`kit.py`). `fade` lets the upper edge of a strip thin out.
- **Clouds** (`sky.py`) are real vapour, painted by `mist`. The game lets them drift (`skyClouds`, `skyStorm`); a moonless storm is the same sheet, only denser.
- The pictures are neutral moonlight. Dusk, storm and depth come from the game: multiplied over the ground, laid over the trees, the region's wash over all.

## Walls and floors
- **Grey stuff, coloured by the room**: stone, plaster, panelling, boards, curtains and the runner are grey pictures; `wallWash` (or `tint` of `roomPiece`) lays the room's
  colour from `INT_PAL` over them. A new room or prison needs a row of colours, no picture. The number behind each `wallWash` is how much brighter the colour must be
  to come out as it stands in the palette.
- **Walls** are strips (`WALL_STRIPS`: after how many units they repeat); `at` lets each room begin elsewhere in the strip.
- **Floors** (`FLOORS`) are pictures from straight above, modelled upright like a wall. `floorLay` lays them down row by row in the room's perspective. Their size is a
  whole number of cells, so they need no `wrap`; `tiles` must keep one cell per flag, the two tones are laid over it by `intTiles`.
- **Openings** (`window`, `slit`) are only the stone, lead and bars; the hole is cut by the code, so the night behind keeps moving.
- Light on strips is `flat()` (suns): a lamp would show where the strip begins again.

## What moves is never a row of frames
A strip of frames would be ten times the download and could not follow the camera. Instead a few still layers are moved in true perspective:
- **Strongbox** (`chestLidArt`): body, lid from outside, lid from inside. The lid turns on its hinge in 3D, its three corners are projected and the picture is laid on them.
  `lidU` 0..1 is the opening, `chestLidTurn` its weight (heaved up, falls back, rebounds). `full` fades to `bare` while the light of the gold goes out.
- **Doors** (`roomLeaf`): frame and two leaves; a turning leaf is drawn in narrow upright strips, each as high as its distance makes it. Closed and ajar are kept as
  pictures (`roomDoorRest`), only a door that is just moving is drawn anew. The line of light under a door shows only while it is shut.
- **Fires**: the hearth is a picture, the flames are the road camp's (`campFireArt`), candles `pFlame`.

## Bounds
- Memory: the sheets of one place unpacked are 10 MB (summit) to 24 MB (mine). `BUDGET.memory` in `dev/dev-perf.js` is measured with a fight in every place
  (`perf finds`); only a sheet of its own keeps a new place from weighing on the others. Before adding much, make something smaller (`to` in `SHEETS` = px per
  unit on the sheet).
- A place waits for its pictures (`roomPicsAhead`, six seconds at most), and a sheet that comes later still has everything painted again (`roomPicCame`),
  also what is only half painted at that moment (`stillsAgain`, `ROOM_ERA`).
- On `file://` a canvas with a picture on it cannot be read back: a test that measures pixels uses their outlines (`DEV.outlines()`).
- The left edge of every find is in `FOOT_EXT` / `FOOT_ROOM` (`js/scene-errand.js`), the hero stops there; the `errand` suite measures it. So snow over a foot
  must not reach further out than the thing itself.
- `check` fails when a picture on a sheet is named nowhere in the code.
- Not for heroes, foes or village houses: their paintings are the game's look (`docs/FIGURES.md`, `docs/VILLAGE.md`).
