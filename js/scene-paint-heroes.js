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
pkHero('knight',{pad:30,arm:{piv:[158,212],amp:0},chest:0,
 R:{x:250,gy:631,hy:296,hx:34,hxWalk:8,thigh:159,shin:139,ank:40,toe:40,heel:22,standX:[-32,12],lean:.03,reach:.7,sway:2.5},
 parts:[{n:'under',k:'rigid'},{n:'cape',k:'cloth',top:140,span:300,trail:22,flap:6,lift:6,edge:190,soft:110},
  {n:'legF0',k:'leg',side:'far',stand:true},{n:'legF',k:'leg',side:'far',stand:false},
  {n:'legN',k:'leg',side:'near'},
  {n:'tabard',k:'pelvis',top:292,span:240,follow:.35},
  {n:'legN',k:'leg',side:'near',below:22}, // the knee and shin again, in front of the tabard
  {n:'pelvis',k:'pelvis',top:292,span:132},
  {n:'body',k:'rigid',chest:1},
  {n:'arm',k:'arm'},
  {n:'lantern',k:'pend',piv:[95,336],pend:.1}]});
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
