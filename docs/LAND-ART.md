# Trees and clouds of the road and the Summit

One picture, `assets/land.webp`, drawn by `js/scene-land.js`. Everything else outdoors (sky, moon, mountains, ridges, ground, fog, storms) is drawn in code.

**The owner's rule: gently.** A first version with painted rooms, objects and landscape was taken out again (2026-12-29): it was a different game. The backgrounds
are quiet (flat shapes, fog, few details, much dark) and the heroes are the only thing painted in full. So:
- two flat tones, no outline, no texture; snow is grey, not blue or white;
- trees stand where, as high and as deep in the fog as the drawn ones did before them; clouds are faint;
- one thing at a time: first a picture of it in the real scene beside today's, then the owner's yes, then the game.

## How it is made
`dev/land/trees.webp` and `clouds.webp` are renders of Blender models (the models: `dev/blender/wood.py`, `sky.py` in commit a3fce95).
`python dev/land_art.py` (Pillow, numpy) brings them down to two tones, writes the picture and prints the table `LAND` for `js/scene-land.js`.
Tones and the amount of snow are the numbers in the calls of `tree`, `snowy` and `cloud`.

## In the game
- `landTree(q,names,u,x,y,h,flip)`: one tree on its foot. By the road `extDrawMidForest`, on the Summit `sumShoulderTile` and `sumMistTile`.
- `landClouds(ctx,t,camX,horY,a)`: the drifting clouds of clear nights (table `LAND_CLOUDS`). Storms have their own.
- `landAhead` fetches the picture before all else (`stageAhead`). If it comes late, `landCame` has everything painted again that was painted without it.
