/* The Hollow Estate — Ještěd · js/scene-paint-heroes.js
   Which figures are drawn at runtime: the enemies as painted (still) and the rig specs of the heroes
   (scene-paint-rig.js). A hero is drawn from its rig once it has a parts sheet (docs/PARTS-SHEET.md): its traced
   figure (assets/fig/<cls>.js) and its spec here. R (figure pixels): x = hips' centre, gy = ground, hy = the hips'
   height standing, hx / hxWalk = half the hip spread standing / walking, thigh, shin, ank (ankle above the sole),
   toe/heel (foot length either side of the ankle), standX (ankles from their hips at rest: near, far), lean, reach
   (step length vs the capture), sway (torso rocking). The rest joints must match the "rig" in dev/parts/<cls>-parts.json.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Heroes drawn from their rig; every other class uses its painted sprite and walk frames (assets/h-<cls>-w*.webp). */
const PK_RIGGED=new Set(['knight','alchemist','cantor','hunter','harpooner']);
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
/* The alchemist (dev/parts/alchemist-parts.json): the coat flap with the patch hangs over the near leg, the open coat
   behind the far leg; the raised arm with the flask is cut from the painting (foreshortened, it never moves). The
   trouser thighs are drawn over the wrapped shins, and a flat backing fills the coat behind the swinging arm. */
pkHero('alchemist',{pad:30,arm:{piv:[86,150],amp:.3},chest:.5,
 R:{x:135,gy:646,hy:330,hx:35,hxWalk:10,thigh:145,shin:131,ank:42,toe:80,heel:30,standX:[-31,0],lean:.03,reach:.7,sway:2.5},
 parts:[{n:'arm_r',k:'rigid',chest:1},{n:'coat_b',k:'pelvis',top:312,span:230,follow:.35},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'coat_f',k:'pelvis',top:312,span:220,follow:.4},{n:'backing',k:'rigid',chest:1},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},{n:'arm_n',k:'arm'}]});
/* The cantor (dev/parts/cantor-parts.json): the first robed hero. Both halves of the floor-length robe hang in front of
   the legs and follow the leading thigh at the front and the trailing one at the back (lead), so only the shoes step
   out under the hem. The belt and the cloth under the far sleeve are cut from the painting (not on the sheet); the bell
   arm swings a little about its shoulder (arm2), against the lowered arm, which carries the chained book. */
pkHero('cantor',{pad:30,arm:{piv:[150,200],amp:.3},arm2:{piv:[245,200],amp:.2},chest:.5,
 R:{x:194,gy:642,hy:320,hx:40,hxWalk:4,thigh:153,shin:137,ank:32,toe:70,heel:26,standX:[-9,-15],lean:.03,reach:.7,sway:2.5},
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
pkHero('hunter',{pad:30,chest:.5,
 R:{x:141,gy:636,hy:316,hx:40,hxWalk:10,thigh:148,shin:133,ank:41,toe:80,heel:30,standX:[-27,-10],lean:.03,reach:.75,sway:2.5},
 parts:[{n:'quiver',k:'rigid',chest:1},{n:'pack',k:'rigid',chest:1},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'shin_f',k:'bone',side:'far',b:'shin'},
  {n:'thigh_f',k:'bone',side:'far',b:'thigh'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'shin_n',k:'bone',side:'near',b:'shin'},{n:'thigh_n',k:'bone',side:'near',b:'thigh'},
  {n:'coat_b',k:'cloth',top:300,span:165,trail:22,flap:5,lift:4,edge:160,soft:80},{n:'coat_a',k:'pelvis',top:300,span:160,follow:.4},
  {n:'farm',k:'rigid',chest:1},{n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},
  {n:'uarm_n',k:'rigid',chest:1},{n:'bow',k:'rigid',chest:1}]});
/* The harpooner (dev/parts/harpooner-parts.json): both hands hold the harpoon, so arms and harpoon are one rigid piece
   cut from the painting (the sheet's forearms are posed differently); the lantern swings from the low hand, the coat
   hangs in front and back halves with a short skirt over the hips, and the knee guards are drawn over the thighs. */
pkHero('harpooner',{pad:30,chest:.5,
 R:{x:250,gy:629,hy:325,hx:30,hxWalk:10,thigh:130,shin:135,ank:39,toe:45,heel:18,standX:[-44,2],lean:.03,reach:.7,sway:2.5},
 parts:[{n:'coat_b',k:'pelvis',top:300,span:250,follow:.35},
  {n:'foot_f',k:'bone',side:'far',b:'foot'},{n:'thigh_f',k:'bone',side:'far',b:'thigh'},
  {n:'shin_f',k:'bone',side:'far',b:'shin'},{n:'foot_n',k:'bone',side:'near',b:'foot'},
  {n:'thigh_n',k:'bone',side:'near',b:'thigh'},{n:'shin_n',k:'bone',side:'near',b:'shin'},
  {n:'tasset',k:'pelvis',top:300,span:90,follow:.5},{n:'coat_f',k:'pelvis',top:300,span:250,follow:.4},
  {n:'torso',k:'rigid',chest:1},{n:'head',k:'rigid',chest:1},{n:'arms',k:'rigid',chest:1},
  {n:'lantern',k:'pend',piv:[210,313],pend:.1}]});
/* Enemies stand still in their painted pose (the idle sway moves them); each needs assets/fig/e-<key>.js. */
['servant','ghoul','hound','doll','leech'].forEach(k=>pkStill(`assets/e-${k}.webp`,'e-'+k));
