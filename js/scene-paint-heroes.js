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
pkHeroRig('warden',{pad:24,
 R:{x:160,gy:635,hipH:270,standUp:15,hx:28,thigh:136,shin:112,ank:38,toe:55,heel:25,stride:200,lift:26,bob:5,
  standX:[-20,-2],lean:.03},
 parts:[{n:'cape',k:'cloth',top:150,span:240,trail:24,flap:7,lift:6},
  {n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'body',k:'rigid'},
  {n:'spade',k:'pend',piv:[128,322],hang:.6,lag:.08},
  {n:'lantern',k:'pend',piv:[253,338]}]});
pkHeroRig('hunter',{pad:44,
 R:{x:132,gy:635,hipH:269,standUp:16,hx:32,thigh:145,shin:100,ank:40,toe:60,heel:25,stride:200,lift:26,bob:5,
  standX:[-10,11],lean:.03},
 parts:[{n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'coat',k:'hang',top:382,span:90,follow:.4,flap:3},
  {n:'body',k:'rigid'},{n:'xbow',k:'rigid'}]});
pkHeroRig('cantor',{pad:36,
 R:{x:200,gy:644,hipH:286,standUp:8,hx:25,thigh:140,shin:122,ank:32,toe:40,heel:25,stride:150,lift:18,bob:3,
  standX:[-25,10],lean:.025},
 parts:[{n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'robe',k:'hang',top:380,span:220,follow:.75,flap:4},
  {n:'body',k:'rigid'},
  {n:'censer',k:'pend',piv:[172,402],hang:.8,lag:.1}]});
