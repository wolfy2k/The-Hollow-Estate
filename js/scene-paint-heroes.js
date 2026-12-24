/* The Hollow Estate · js/scene-paint-heroes.js
   The rig specs of the heroes (scene-paint-rig.js), and how large every figure is. A hero is built from a parts sheet
   (docs/PARTS-SHEET.md): his traced figure (assets/fig/<cls>.js) and his spec here.
   R (figure pixels): x = hips' centre, gy = ground, hy = the hips'
   height standing, hx / hxWalk = half the hip spread standing / walking, thigh, shin, ank (ankle above the sole),
   toe/heel (foot length either side of the ankle), standX (ankles from their hips at rest: near, far), lean, reach
   (step length vs the capture), back (the legs' shift back under the body while walking), sway (torso
   rocking), glide (under a long robe: share of the capture's foot lift and roll kept, so no shoe kicks out behind the hem).
   The rest joints must match the "rig" in dev/parts/<cls>-parts.json.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Width and height of every figure's drawing or painting, so the stage can be laid out before any is loaded (`npm run check`
 *  compares them with the files). */
const PK_SIZE={h:{
 alchemist:[355,648],cantor:[369,645],harpooner:[608,632],hunter:[302,639],hussite:[444,638],knight:[475,632],nun:[349,641],
 pilgrim:[464,632],reaver:[507,638],warden:[364,636],witch:[511,633],zealot:[369,634]},
 e:{
 alpha:[704,421],bride:[640,897],cert:[626,900],cook:[589,900],dancer:[327,900],doll:[422,554],footman:[592,900],ghoul:[322,640],
 gnawer:[421,900],herbwife:[518,900],hound:[520,436],hulk:[640,877],knight:[640,797],krakonos:[540,900],leech:[205,422],
 marionette:[395,882],miner:[403,900],mold:[640,830],peddler:[612,900],perkmistr:[767,880],permonik:[427,560],polednice:[524,900],
 ratcatcher:[597,900],revenant:[278,559],servant:[301,619],shade:[491,900],spinner:[346,900],steward:[324,640],vodnik:[640,873],
 warden:[540,900],widow:[246,640],wolf:[640,383]}};
/** Foes drawn from traced outlines like the heroes (assets/fig/e-<key>.js); the others are shown from their paintings. */
const PK_TRACED=new Set(['servant','ghoul','hound','doll','leech']);
/** The heroes' rig specs by class. */
const PK_HEROES=/** @type {Record<string,any>} */({});
const pkHero=(cls,S)=>{ PK_HEROES[cls]=S; pkHeroRig(cls,S); };
/* The knight is assembled from his parts sheet (dev/parts/knight-parts.json, docs/PARTS-SHEET.md): every part complete,
   so the legs move as whole painted plates (bone) and nothing is invented. */
const RUN_ARM={of:'arm_f',amp:.2}; // the far arm and its shield swing this much of the near arm's swing in a run
pkHero('knight',{pad:80,run:1,arm:{piv:[205,118],amp:.35},chest:.5,
 R:{x:250,gy:631,hy:296,hx:34,hxWalk:8,thigh:159,shin:139,ank:34,toe:40,heel:22,standX:[-32,12],lean:.03,reach:.9,sway:2.5},
 parts:[{n:'cape',k:'cloth',top:140,span:300,trail:22,flap:6,lift:6,edge:190,soft:110},
  {n:'shoulder',k:'rigid',chest:1},{n:'crevice',k:'rigid'},
  {n:'arm_f',k:'rigid',chest:1,rs:RUN_ARM},{n:'shield',k:'rigid',chest:1,rs:RUN_ARM},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'tabard',k:'pelvis',top:300,span:230,follow:.35},
  {n:'thigh_n',k:'bone',side:'near',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'skirt',k:'pelvis',top:296,span:110,follow:.4},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'lantern',k:'pend',piv:[104,352],pend:.1,dx:11,flex:.1,elbow:[143,232]},
  {n:'forearm',k:'arm',dx:11,flex:.1,elbow:[143,232]},{n:'arm_n',k:'arm'}]}); // the elbow plate covers the forearm's top
/* The alchemist (dev/parts/alchemist-parts.json): the coat flap with the patch hangs over the near leg, the open coat
   behind the far leg; the raised arm with the flask is cut from the painting (foreshortened, it never moves). The
   trouser thighs are drawn over the wrapped shins, and a flat backing fills the coat behind the swinging arm. */
pkHero('alchemist',{pad:30,run:1,arm:{piv:[86,150],amp:.5},chest:.5,
 R:{x:135,gy:646,hy:330,hx:35,hxWalk:10,thigh:145,shin:131,ank:42,toe:80,heel:30,standX:[-31,0],lean:.03,reach:.9,sway:2.5},
 parts:[{n:'arm_r',k:'rigid',chest:1,rock:{amp:.03}},{n:'coat_b',k:'pelvis',top:312,span:230,follow:.35},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'coat_f',k:'pelvis',top:312,span:220,follow:.4},{n:'backing',k:'rigid',chest:1},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},{n:'arm_n',k:'arm'}]});
/* The cantor (dev/parts/cantor-parts.json): the first robed hero. Both halves of the floor-length robe hang in front of
   the legs and follow the leading thigh at the front and the trailing one at the back (lead), so only the shoes step
   out under the hem. The belt and the cloth under the far sleeve are cut from the painting (not on the sheet); the bell
   arm swings a little about its shoulder (arm2), against the lowered arm, which carries the chained book. */
pkHero('cantor',{pad:30,run:1,arm:{piv:[150,200],amp:.5},arm2:{piv:[245,200],amp:.3},chest:.5,
 R:{x:194,gy:642,hy:320,hx:40,hxWalk:4,thigh:153,shin:137,ank:32,toe:70,heel:26,standX:[-9,-15],lean:.03,reach:.8,sway:2.5},
 parts:[{n:'drape',k:'rigid',chest:1},{n:'arm_r',k:'arm',far:1},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'foot_n',k:'bone',side:'near',b:'foot'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'robe_b',k:'pelvis',top:330,span:280,follow:.5,lead:1,band:[140,240]},
  {n:'robe_f',k:'pelvis',top:330,span:280,follow:.5,lead:1,band:[140,240]},
  {n:'backing',k:'rigid',chest:1},{n:'torso',k:'rigid',chest:1},{n:'waist',k:'rigid',chest:1},
  {n:'stole',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},{n:'arm_n',k:'arm'},{n:'book',k:'pend',piv:[165,400],pend:.1}]});
/* The hunter (dev/parts/hunter-parts.json): both hands on the crossbow, so the arms ride the chest; the pack is cut
   from the painting (not on the sheet) and the long quiver tucks behind it. */
pkHero('hunter',{pad:30,run:1,chest:.5,
 R:{x:141,gy:636,hy:316,hx:40,hxWalk:10,thigh:148,shin:133,ank:49,toe:80,heel:30,standX:[-18,-5],lean:.03,reach:.85,sway:2.5},
 parts:[{n:'quiver',k:'rigid',chest:1},{n:'pack',k:'rigid',chest:1},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'coat_b',k:'cloth',top:300,span:165,trail:22,flap:5,lift:4,edge:160,soft:80},{n:'coat_a',k:'pelvis',top:300,span:160,follow:.4},
  {n:'farm',k:'rigid',chest:1,rock:{amp:.035}},{n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'uarm_n',k:'rigid',chest:1,rock:{amp:.035}},{n:'bow',k:'rigid',chest:1,rock:{amp:.035}}]});
/* The harpooner (dev/parts/harpooner-parts.json): both forearms and the harpoon are one rigid piece that rocks with both
   upper arms and the lantern on its chain; the open coat front hangs before the legs, a darkened back half behind them,
   a short skirt covers the hips, and the knee guards are drawn over the thighs. */
pkHero('harpooner',{pad:30,run:1,chest:.5,
 R:{x:250,gy:629,hy:325,hx:30,hxWalk:10,thigh:134,shin:134,ank:41,toe:60,heel:22,standX:[-44,2],lean:.03,reach:.9,sway:2.5},
 parts:[{n:'uarm_b',k:'rigid',chest:1,rock:{amp:.035}},{n:'coat_b',k:'pelvis',top:300,span:250,follow:.45,lead:1,band:[190,310]},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'thigh_f',k:'bone',side:'far',b:'thigh'},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'thigh_n',k:'bone',side:'near',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'tasset',k:'pelvis',top:300,span:90,follow:.5},{n:'coat_f',k:'pelvis',top:300,span:250,follow:.45,lead:1,band:[190,310]},
  {n:'torso',k:'rigid',chest:1},{n:'uarm_n',k:'rigid',chest:1,rock:{amp:.035}},{n:'head',k:'rigid',chest:1},
  {n:'lantern',k:'pend',piv:[227,300],pend:.1,rock:{amp:.035}},{n:'harpoon',k:'rigid',chest:1,rock:{amp:.035}}]});
/* The pilgrim (dev/parts/pilgrim-parts.json): the mantle is used twice, its long cape trailing behind everything and
   its shoulder cape over the arms; the cross staff and the arm holding it are cut from the painting (rigid with the
   chest), the censer swings from the lowered hand. Skirt and apron hang in front of the legs and follow the leading
   thigh (lead), a darker skirt behind them fills the hem. */
pkHero('pilgrim',{pad:30,run:1,arm:{piv:[138,170],amp:.5},chest:.5,
 R:{x:202,gy:629,hy:316,hx:10,thigh:149,shin:134,ank:35,toe:60,heel:26,standX:[-42,46],lean:.03,reach:.8,sway:2.5},
 parts:[{n:'cape',k:'cloth',top:150,span:290,trail:20,flap:6,lift:6,edge:230,soft:120},{n:'staff',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'skirt_b',k:'pelvis',top:300,span:280,follow:.4,lead:1,band:[150,262]},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'foot_n',k:'bone',side:'near',b:'foot'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'skirt_f',k:'pelvis',top:300,span:280,follow:.4,lead:1,band:[150,262]},
  {n:'apron',k:'pelvis',top:300,span:280,follow:.4,lead:1,band:[150,262]},
  {n:'torso',k:'rigid',chest:1},{n:'censer',k:'pend',piv:[128,366],pend:.1},{n:'arm_n',k:'arm'},
  {n:'capelet',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1}]});
/* The Hourglass Nun (dev/parts/nun-parts.json): the staff and the arm holding it are one rigid piece, the veil trails
   behind everything, the hood and shoulder drape (mantle, cut from the painting) turn with the head over the arm, both
   halves of the long robe follow the leading thigh (lead), so only the
   shoes show under the hem; the censer swings from the lowered hand. */
pkHero('nun',{pad:30,run:1,arm:{piv:[88,190],amp:.5},chest:.5,
 R:{x:150,gy:639,hy:318,hx:10,hxWalk:4,thigh:154,shin:135,ank:40,toe:60,heel:22,
  standX:[-62,30],lean:.03,reach:.778,back:-8,glide:.3,sway:2.5},
 parts:[{n:'veil',k:'cloth',top:110,span:300,trail:16,flap:5,lift:5,edge:150,soft:80},
  {n:'arm_b',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'robe_b',k:'pelvis',top:320,span:300,follow:.4,lead:1,band:[100,200]},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'foot_n',k:'bone',side:'near',b:'foot'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'robe_f',k:'pelvis',top:320,span:300,follow:.4,lead:1,band:[100,200]},
  {n:'torso',k:'rigid',chest:1},{n:'censer',k:'pend',piv:[92,412],pend:.1},{n:'arm_n',k:'arm'},
  {n:'head',k:'rigid',chest:1,neck:[165,190]},{n:'mantle',k:'rigid',chest:1,head:1,neck:[165,190]}]});
/* The Antler Reaver (dev/parts/reaver-parts.json): both hands hold the axe, so forearms and axe are one rigid piece, the
   fur cape trails behind everything, the leather skirt hangs over the thighs and follows the leading one; the skull
   trophy swings from the belt. */
pkHero('reaver',{pad:30,run:1,chest:.5,
 R:{x:200,gy:636,hy:330,hx:52,hxWalk:12,thigh:150,shin:136,ank:45,toe:60,heel:24,standX:[-6,18],lean:.03,reach:.9,sway:2.5},
 parts:[{n:'cape',k:'cloth',top:150,span:370,trail:20,flap:6,lift:6,edge:200,soft:120},{n:'uarm_b',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'thigh_f',k:'bone',side:'far',b:'thigh'},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'thigh_n',k:'bone',side:'near',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'skirt',k:'pelvis',top:330,span:190,follow:.4},{n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'uarm_n',k:'rigid',chest:1,rock:{amp:.035}},{n:'axe',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'trophy',k:'pend',piv:[279,352],pend:.1}]});
/* The frost witch (dev/parts/witch-parts.json): both halves of the long robe hang in front of the legs and follow the
   leading thigh (lead), so only the shoes step out under the hem; the staff arm rides the chest, the lowered arm swings. */
pkHero('witch',{pad:30,run:1,arm:{piv:[209,160],amp:.5},chest:.5,
 R:{x:272,gy:631,hy:318,hx:10,hxWalk:4,thigh:150,shin:135,ank:34,toe:60,heel:22,standX:[-20,20],lean:.03,reach:.8,sway:2.5},
 parts:[{n:'arm_b',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'robe_b',k:'pelvis',top:320,span:300,follow:.3,lead:1,band:[220,330]},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'foot_n',k:'bone',side:'near',b:'foot'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'torso',k:'rigid',chest:1},{n:'robe_f',k:'pelvis',top:320,span:300,follow:.3,lead:1,band:[220,330]},
  {n:'head',k:'rigid',chest:1},{n:'arm_n',k:'arm'}]});
/* The Grave Warden (dev/parts/warden-parts.json): both hands hold the halberd, so arms and halberd ride the chest; the
   short coat skirt hangs over the hips and follows the thighs, the cape trails, the spade and the lantern swing from the
   belt. */
pkHero('warden',{pad:30,run:1,chest:.5,
 R:{x:195,gy:633,hy:318,hx:30,hxWalk:10,thigh:145,shin:110,ank:60,toe:50,heel:32,standX:[-62,-46],back:28,
  lean:.03,reach:.9,sway:2.5},
 parts:[{n:'cape',k:'cloth',top:125,span:300,trail:20,flap:6,lift:6,edge:200,soft:110},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'skirt',k:'pelvis',top:283,span:165,follow:.4},{n:'spade',k:'pend',piv:[114,306],pend:.06},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},{n:'uarm_n',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'halberd',k:'rigid',chest:1,rock:{amp:.035}},{n:'lantern',k:'pend',piv:[247,326],pend:.1}]});
/* The Hussite Flailman (dev/parts/hussite-parts.json): both arms hold something (flail, pavise), so they ride the chest;
   the flail's chain swings from the handle's end, the gambeson skirt hangs over the hips and follows the thighs, the
   keg sits at the belt. */
pkHero('hussite',{pad:30,run:1,chest:.5,
 R:{x:207,gy:636,hy:335,hx:38,hxWalk:10,thigh:135,shin:122,ank:44,toe:60,heel:30,standX:[-24,2],lean:.03,reach:.85,sway:2.5},
 parts:[{n:'arm_b',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'skirt',k:'pelvis',top:300,span:165,follow:.4},{n:'chain',k:'pend',piv:[229,436],pend:.1,rock:{amp:.035}},
  {n:'keg',k:'rigid',chest:1},{n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'arm_u',k:'rigid',chest:1,rock:{amp:.035}},{n:'arm_f',k:'rigid',chest:1,rock:{amp:.035}}]});
/* The Ember Zealot (dev/parts/zealot-parts.json): the staff and the arm holding it are one rigid piece, both halves of
   the long robe hang in front of the legs and follow the leading thigh (lead), so only the shoes step out under the hem;
   the lowered arm swings. */
pkHero('zealot',{pad:30,run:1,arm:{piv:[70,180],amp:.5},chest:.5,
 R:{x:152,gy:631,hy:318,hx:10,hxWalk:4,thigh:150,shin:135,ank:34,toe:60,heel:22,standX:[-6,6],lean:.03,reach:.8,sway:2.5},
 parts:[{n:'arm_b',k:'rigid',chest:1,rock:{amp:.035}},
  {n:'robe_b',k:'pelvis',top:320,span:300,follow:.3,lead:1,band:[100,200]},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_f',k:'bone',side:'far',b:'foot'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'foot_n',k:'bone',side:'near',b:'foot'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'robe_f',k:'pelvis',top:320,span:300,follow:.3,lead:1,band:[100,200]},
  {n:'backing',k:'rigid',chest:1},{n:'torso',k:'rigid',chest:1},{n:'cowl',k:'rigid',chest:1,head:1},{n:'head',k:'rigid',chest:1},
  {n:'arm_n',k:'arm'}]});
