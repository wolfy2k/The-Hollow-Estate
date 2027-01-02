# Pictures made with Blender: trees, clouds, the estate's doors

Blender is a workshop tool only: a model is rendered, brought down to the look of the game, and the game shows the picture.

**Trees and clouds of the road and the Summit**: one picture, `assets/land.webp`, drawn by `js/scene-land.js`. **The two leaves of the estate's doors**:
`assets/door.webp`, drawn by `js/scene-doors.js`. Everything else outdoors (sky, moon, mountains, ridges, ground, fog, storms) is drawn in code.

**The owner's rule: gently.** A first version with painted rooms, objects and landscape was taken out again (2026-12-29): it was a different game. The backgrounds
are quiet (flat shapes, fog, few details, much dark) and the heroes are the only thing painted in full. So:
- two flat tones, no outline, no texture; snow is grey, not blue or white (so is the drift at the foot of signs, coaches and finds, `extSnowBase`, which has the ink line of the bank beside it);
- trees stand where, as high and as deep in the fog as the drawn ones did before them; clouds are faint;
- where the drawn thing already has its own style, keep the hand and vary it: Blender trees and a Blender wall were turned down for the village map, the game's own
  trees in more kinds were taken (`docs/VILLAGE.md`, "The forest");
- the small things of the village (lamps, torches, fire baskets, well, fences, the horse at the Stagecoach): never cut out of the game's own paintings (such a
  set was turned down). Shown both, the owner took the improved drawings over the Blender ones: `docs/VILLAGE.md`, "The small things";
- one thing at a time: first a picture of it in the real scene beside today's, then the owner's yes, then the game.

## The nine lands of the road
Until 2027-01 the road had three looks, the last from crossroads 8 on, while its foes changed through nine regions. The owner found it "much the same for a
long time" and, shown trials, chose all nine (`LANDS`, `js/scene-exterior-lands.js`): woods, bog, quarries, graves, wolf ridge, dead water, giants' steps,
haunted pass, heights. They keep the rule above: dark flat shapes, a grey line of snow, one mist; the sky, road and stream are those of the whole road.
- A land is data: how high the far ridges stand, its mist, rows of things far and near. Its pieces are painted once onto one sheet, ahead (`landSheetSteps`).
- **It never appears at once.** It begins on the leg into its camp: what enters the picture ahead is of the new land (`landSpan`), hills and mist follow over
  `LAND_TURN` px (`landShare`). Nothing in it may hide the tower, which grows up to the heights (`extMountainAt`).
- **The road map** shows the same land round the known ways (`MAPLANDS`, `js/expedition-map-country.js`), from the pieces of the village map: fewer trees, rocks,
  ice, graves. What nobody knows stays the same dark forest in every land, and a piece never moves while the map is uncovered (`mapPieces`).
- Before Camp 3 stand the old glades (`extForestFar`, `extForestNear`).

## Trees and clouds
`dev/land/trees.webp` and `clouds.webp` are renders of Blender models (the models: `dev/blender/wood.py`, `sky.py` in commit a3fce95).
`python dev/land_art.py` (Pillow, numpy) brings them down to two tones, writes the picture and prints the table `LAND` for `js/scene-land.js`.
Tones and the amount of snow are the numbers in the calls of `tree`, `snowy` and `cloud`.

In the game:
- `landTree(q,names,u,x,y,h,flip,lean)`: one tree on its foot. By the road `extForestFar`, `extForestNear` and `landRow`, on the Summit `sumShoulderTile` and `sumMistTile`.
- **The near trees of the road lean with the wind** (owner, 2027-01-02: "moving a little"): `treeLean`, the one wind of the road (below), so they bow when the
  signs swing. A few pixels at the top, the foot stays, birches a little more; the gust runs through the wood with the wind. Dead trees of the bog and the graves too
  (`wind` in `LANDS`). Trees behind the mist and all with reduced motion stand still.
- So the near trees are drawn live (`extLandTrees`) between two kept pictures: far things and mist (`extDrawLand`), and what stands before the trees with the road (`extLandNear`).
- `landClouds(ctx,t,camX,horY,a)`: the drifting clouds of clear nights (table `LAND_CLOUDS`). Storms have their own.
- `landAhead` fetches the picture before all else (`stageAhead`). If it comes late, `landCame` has everything painted again that was painted without it.

## The weather of the road
**By land, so by camp** (owner, 2027-01-02: it should progress): `air` in `LANDS`, read by `extAir`: how strong the wind is, how much it snows, which sky. Calm and clear up to Camp 8,
northern lights from the quarries (9), a storm sky from the giants' steps (19), the full blizzard on the heights. Before, it went by crossroads from the village: a
blizzard from the eighth on, between Camp 1 and 2, and the same for the rest of the road. What is heard (`road`, `pass`) follows the sky. Looks and sound only.

**One wind** (owner, 2027-01-02): falling snow, drifts, clouds, smoke, trees, signs and reeds read it (`windTick`, `windNow`, `extGust`; `js/scene-exterior-life.js`). Before, each had a
direction of its own: the blizzard drove left while the trees leant right. Looks only.
- How strong: weak in the glades and the bog, strongest in the haunted pass and on the heights.
- Where to: mostly left, against the party; on some stretches right (`WIND_TURNS`), always the same ones. It turns slowly, through a moment of calm.
- What travels with it reads how far it has blown (`go`), never time × speed: that would jump when the wind turns.
- Wind and snow come and go slowly; the sky is another on arrival. The Summit has its own weather, always to the left (`summitWind`): its signpost's lantern and the
  spruces behind the trail (`sumShoulderTrees`) read it through `windNow`, so they sway harder the higher up. Spruces buried in rime stand stiff, and so do those in the cloud behind.

## The estate's doors
Only the two wooden leaves are a picture. The stone, the passage, the size, the place and the light under a shut door are drawn as before. Prisons and the mine have
their own leaves, drawn in code (`prisonGate`, `mineDoorArt`); those of all three places turn on their hinges in the same way.
- `dev/door/leaves.webp` is the render (the model: `dev/blender/door.py` in commit a3fce95). `python dev/door_art.py` makes `assets/door.webp` of it: boards of one
  dark brown each, dark iron, a breath of frost at the foot. The tones are the constants at its top. The picture fills the opening of the doorway.
- `doorLeaves` paints the shut leaves, `intLeaf` one leaf turned on its hinge (upright strips, smaller the further they are), `intLeafTurn` says how far: the right one leads.
- Ajar and wide open are painted once (`intDoorRest`), only a door on the move is drawn in every frame. The light under a door goes out as its leaves begin to turn.
- `stageAhead` fetches the picture before the rooms (`picAhead`). If it comes late, `intLeavesCame` has the doors painted again; until then they are plain dark timber.
