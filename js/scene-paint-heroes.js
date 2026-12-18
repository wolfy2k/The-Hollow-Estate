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
/* The heroes' runtime rigs are switched off: a rig cut from one standing painting has to invent the paint hidden behind
   moving parts, and that shows. Heroes use their painted sprites and walk frames until each has a parts sheet
   (docs/PARTS-SHEET.md); set a class in PK_RIGGED to draw it from its rig again. */
const PK_RIGGED=new Set();
const pkHero=(cls,S)=>{ if(PK_RIGGED.has(cls))pkHeroRig(cls,S); };
/* The knight is assembled from his parts sheet (dev/parts/knight-parts.json, docs/PARTS-SHEET.md): every part complete,
   so the legs move as whole painted plates (bone) and nothing is invented. */
pkHero('knight',{pad:30,arm:{piv:[205,118],amp:.35},chest:.5,
 R:{x:250,gy:631,hy:296,hx:34,hxWalk:8,thigh:159,shin:139,ank:34,toe:40,heel:22,standX:[-32,12],lean:.03,reach:.7,sway:2.5},
 parts:[{n:'cape',k:'cloth',top:140,span:300,trail:22,flap:6,lift:6,edge:190,soft:110},
  {n:'shoulder',k:'rigid',chest:1},{n:'crevice',k:'rigid'},{n:'arm_f',k:'rigid',chest:1},{n:'shield',k:'rigid',chest:1},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'tabard',k:'pelvis',top:300,span:230,follow:.35},
  {n:'thigh_n',k:'bone',side:'near',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'skirt',k:'pelvis',top:296,span:110,follow:.4},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'lantern',k:'pend',piv:[104,352],pend:.1},
  {n:'arm_n',k:'arm'},{n:'forearm',k:'arm'}]});
pkHero('warden',{pad:30,
 R:{x:160,gy:635,hy:350,hx:28,thigh:134,shin:114,ank:38,toe:55,heel:25,standX:[-20,-2],lean:.03},
 parts:[{n:'cape',k:'cloth',top:150,span:240,trail:24,flap:7,lift:6,edge:150,soft:90},
  {n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'pelvis',k:'pelvis',top:320,span:58},
  {n:'body',k:'rigid'},
  {n:'spade',k:'pend',piv:[128,322],hang:.6,lag:.08},
  {n:'lantern',k:'pend',piv:[253,338]}]});
pkHero('hunter',{pad:48,
 R:{x:132,gy:635,hy:350,hx:32,thigh:140,shin:105,ank:40,toe:60,heel:25,standX:[-10,11],lean:.03},
 parts:[{n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'coat',k:'pelvis',top:382,span:80,follow:.85},
  {n:'body',k:'rigid'},{n:'xbow',k:'rigid'}]});
pkHero('cantor',{pad:40,
 R:{x:200,gy:644,hy:350,hx:25,thigh:135,shin:130,ank:32,toe:40,heel:25,standX:[-25,10],lean:.025},
 parts:[{n:'legF',k:'leg',side:'far'},{n:'legN',k:'leg',side:'near'},
  {n:'robe',k:'pelvis',top:380,span:220,follow:.85},
  {n:'body',k:'rigid'},
  {n:'censer',k:'pend',piv:[172,402],hang:.8,lag:.1}]});
/* Enemies stand still in their painted pose (the idle sway moves them); each needs assets/fig/e-<key>.js. */
['servant','ghoul','hound','doll','leech'].forEach(k=>pkStill(`assets/e-${k}.webp`,'e-'+k));
