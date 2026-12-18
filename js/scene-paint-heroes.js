/* The Hollow Estate — Ještěd · js/scene-paint-heroes.js
   Which figures are drawn at runtime: the enemies as painted (still) and the rig specs of the heroes
   (scene-paint-rig.js): joints measured in each painting's pixels and the parts of its traced figure
   (dev/figures.json names them) in draw order. R: x = hips' centre, gy = ground, hipH =
   hip height while walking, standUp = how much higher the hips stand at rest, hx = half the hip spread, thigh, shin,
   ank (ankle above the sole), toe/heel (foot length either side of the ankle), stride (px per step), lift (swing foot),
   bob (hip bob), standX (ankles from their hips at rest: near, far), lean (into the walk, radians).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
pkHeroRig('knight',{pad:24,
 R:{x:250,gy:631,hipH:253,standUp:13,hx:35,thigh:92,shin:138,ank:40,toe:40,heel:22,stride:200,lift:26,bob:5,
  standX:[-35,15],lean:.03},
 parts:[{n:'cape',k:'cloth',top:140,span:300,trail:22,flap:6,lift:6},
  {n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'body',k:'rigid'},
  {n:'tabard',k:'hang',top:300,span:230,follow:.45,flap:3},
  {n:'arm',k:'rigid'},
  {n:'lantern',k:'pend',piv:[95,336]}]});
/* Enemies stand still in their painted pose (the idle sway moves them); each needs assets/fig/e-<key>.js. */
['servant','ghoul','hound','doll','leech'].forEach(k=>pkStill(`assets/e-${k}.webp`,'e-'+k));
