/* The Hollow Estate · js/village-yard.js
   What stands in the yard of each village house and tells whose it is: an anvil by the Blacksmith, hives by the Abbey, linen drying
   by the Sanitarium. Painted into the terrain (villageDrawTerrain); placed by villageDecor. Purely cosmetic (no game RNG).
   Classic script (not a module): loaded after village-lands.js. */
'use strict';
/** The things of a house (one of them stands beside it, chosen by where the house stands); a number is a prop kind of vProp. */
const VYARD={smith:['anvil'],guild:['target','dummy'],coach:['hay','trough'],shop:['sled'],tavern:['table'],abbey:['hives'],
 sanitarium:['linen'],graveyard:['spade'],board:['sign']};
/** What else may stand about, in turn: woodyard, barrels, cart, snowman, shrine, boulder, trough. */
const VYARD_ELSE=[1,2,'snowman',5,3,0,'trough'];
const VY_INK='#060a12',VY_SNOW='rgba(222,238,254,.86)',VY_STRAW='#8f7a4a',VY_WOOD='#4f3723';
/** Close, fill and ink the current path. */
function vyFill(c,fill,ink=.016){ c.fillStyle=fill; c.fill(); if(ink){ c.strokeStyle=VY_INK; c.lineWidth=ink; c.stroke(); } }
function vyPoly(c,fill,pts,ink=.016){ c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath();
   vyFill(c,fill,ink); }
function vyBox(c,fill,x,y,w,h,r=.012,ink=.016){ c.beginPath(); c.roundRect(x,y,w,h,r); vyFill(c,fill,ink); }
function vyOval(c,fill,x,y,rx,ry,ink=.016){ c.beginPath(); c.ellipse(x,y,rx,ry,0,0,6.283); vyFill(c,fill,ink); }
function vyLine(c,col,w,pts){ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   c.stroke(); }
/** A wooden post or pole: ink outside, wood inside. */
function vyPole(c,x0,y0,x1,y1,w=.034){ vyLine(c,VY_INK,w+.022,[[x0,y0],[x1,y1]]); vyLine(c,VY_WOOD,w,[[x0,y0],[x1,y1]]); }
/** Snow lying along a top edge from x0 to x1 at height y, drooping a little over it. */
function vySnow(c,x0,x1,y,h=.03){ c.beginPath(); c.moveTo(x0,y+h*.5); c.quadraticCurveTo(x0,y-h,x0+(x1-x0)*.3,y-h);
 c.lineTo(x1-(x1-x0)*.25,y-h*.9); c.quadraticCurveTo(x1,y-h,x1,y+h*.5); c.quadraticCurveTo((x0+x1)/2,y+h*.1,x0,y+h*.5);
   vyFill(c,VY_SNOW,0); }
/** A gradient from the lit left side to the dark right side. */
function vyLit(c,x0,x1,a,b){ const g=c.createLinearGradient(x0,0,x1,0); g.addColorStop(0,a); g.addColorStop(1,b); return g; }
/** Each thing with its foot at (0, 0), in cells; [half width of its shadow, how to draw it]. */
const VYARD_WORK={
 anvil:[.36,c=>{ vyPoly(c,'#151b24',[[.06,.02],[.11,-.08],[.19,-.13],[.27,-.08],[.35,.02]]);
  for(const [x,y] of [[.16,-.05],[.23,-.07],[.28,-.02]])vyOval(c,'#36424f',x,y,.022,.013,0);
  vyBox(c,vyLit(c,-.22,0,'#7a5a3b','#35241a'),-.22,-.17,.21,.18,.03); vyOval(c,'#8d6e4c',-.115,-.17,.105,.034);
  vyPoly(c,vyLit(c,-.3,.05,'#76889b','#27313d'),[[-.32,-.37],[-.24,-.39],[.02,-.39],[.02,-.33],[-.06,-.3],[-.07,-.24],[-.02,-.2],[-.21,-.2],
   [-.16,-.24],[-.17,-.3],[-.25,-.32]]); vyLine(c,'rgba(214,230,246,.8)',.014,[[-.25,-.38],[.01,-.38]]); }],
 target:[.27,c=>{ vyPole(c,0,-.5,-.17,0); vyPole(c,.02,-.5,.19,-.01);
  for(const [r,f] of [[.21,VY_STRAW],[.155,'#6b2a24'],[.1,'#c9b98f'],
   [.045,'#6b2a24']])vyOval(c,String(f),0,-.29,+r*.94,+r,r===.21?.018:.008);
  vySnow(c,-.13,.13,-.485,.03);
  for(const [x,y] of [[.03,-.3],[-.07,-.24]]){ vyLine(c,'#20160e',.014,[[x,y],[x+.13,y-.06]]);
   vyLine(c,'#cfd9e4',.022,[[x+.105,y-.05],[x+.14,y-.065]]); } }],
 dummy:[.22,c=>{ vyPole(c,0,0,0,-.4,.04); vyPole(c,-.21,-.34,.21,-.36,.034);
  c.beginPath(); c.moveTo(-.1,-.4); c.quadraticCurveTo(-.14,-.2,-.08,-.13); c.lineTo(.08,-.13); c.quadraticCurveTo(.14,-.2,.1,-.4);
   c.closePath();
  vyFill(c,vyLit(c,-.13,.13,'#a8925c','#57482b')); vyLine(c,'#2c2016',.022,[[-.11,-.24],[.11,-.24]]);
  vyOval(c,'#94804f',0,-.48,.075,.085); vyLine(c,'#2c2016',.018,[[-.06,-.42],[.06,-.42]]); vySnow(c,-.07,.07,-.545,.03);
  vyLine(c,'#c9b377',.012,[[-.07,-.13],[-.09,-.07]]); vyLine(c,'#c9b377',.012,[[.06,-.13],[.09,-.08]]); }],
 hay:[.4,c=>{ for(const [x,y] of [[-.32,-.18],[0,-.18],[-.17,-.35]]){ vyBox(c,vyLit(c,x,x+.31,'#a48e55','#5b4b29'),x,y,.31,.175,.025);
   for(let i=0;i<4;i++)vyLine(c,'rgba(214,190,124,.5)',.009,[[x+.03+i*.07,y+.05+(i%2)*.05],[x+.08+i*.07,y+.04+(i%2)*.05]]);
   for(const q of [.09,.22])vyLine(c,'#3a2c18',.012,[[x+q,y+.005],[x+q,y+.17]]); }
  vySnow(c,-.16,.13,-.35,.035); vySnow(c,.16,.3,-.18,.024); vySnow(c,-.31,-.19,-.18,.024); }],
 trough:[.36,c=>{ for(const x of [-.24,.2])vyPole(c,x,0,x,-.1,.04);
  vyPoly(c,vyLit(c,-.32,.32,'#69482c','#2f2015'),[[-.33,-.2],[.31,-.2],[.27,-.04],[-.29,-.04]]);
  vyPoly(c,'#86a5b8',[[-.33,-.2],[-.29,-.25],[.35,-.25],[.31,-.2]]);
   vyLine(c,'rgba(232,243,252,.75)',.01,[[-.12,-.21],[0,-.235],[.08,-.215]]);
  vySnow(c,-.32,-.08,-.2,.022); }],
 sled:[.4,c=>{ for(const y of [0,-.05]){ c.strokeStyle=y?'#2a1c11':VY_WOOD; c.lineWidth=.03; c.beginPath(); c.moveTo(-.34,y);
   c.lineTo(.26,y); c.quadraticCurveTo(.38,y,.36,y-.13); c.stroke(); }
  for(const x of [-.22,.14])vyPole(c,x,-.01,x,-.1,.026); vyBox(c,vyLit(c,-.32,.28,'#6c4a2d','#33231a'),-.33,-.13,.61,.045);
  for(const [x,y,r] of [[-.2,-.2,.11],[.06,-.2,.115],[-.07,-.31,.1]]){ vyOval(c,vyLit(c,x-r,x+r,'#8b7a60','#453a2c'),x,y,r,r*.78);
   vyLine(c,'#2c2016',.014,[[x-.02,y-r*.7],[x+.03,y-r*.72]]); }
  vySnow(c,-.14,.01,-.375,.025); vyLine(c,'#a3916a',.012,[[-.3,-.13],[-.08,-.24],[.2,-.13]]); }]};
/** One yard thing with its foot at (x, y), s times its size, turned round when `flip`. */
function vYard(c,d){ const [w,draw]=VYARD_WORK[d.n]||VYARD_HOME[d.n]; c.save(); c.translate(d.x,d.y); c.lineJoin='round'; c.lineCap='round';
 vFoot(c,w*.12,.01,w*1.25*d.s,w*.36*d.s,.55); c.scale(d.flip?-d.s:d.s,d.s); draw(c); c.restore(); }
/** The quieter half of them, drawn the same way. */
const VYARD_HOME={
 table:[.38,c=>{ for(const x of [-.29,.27]){ vyPole(c,x-.05,0,x-.04,-.12,.02); vyPole(c,x+.05,0,x+.04,-.12,.02);
   vyOval(c,'#6b4a2e',x,-.13,.085,.03);
   vySnow(c,x-.06,x+.06,-.14,.018); }
  c.beginPath(); c.moveTo(-.12,-.31); c.quadraticCurveTo(-.17,-.15,-.12,.01); c.lineTo(.12,.01); c.quadraticCurveTo(.17,-.15,.12,-.31);
   c.closePath();
  vyFill(c,vyLit(c,-.15,.15,'#83603d','#2f1f14')); for(const y of [-.24,-.07])vyLine(c,'#2b3440',.022,[[-.14,y],[.14,y]]);
  vyOval(c,'#93714b',0,-.31,.125,.042); vyBox(c,'#a9b6c4',-.065,-.39,.05,.07,.01,.011); vyBox(c,'#8a98a8',.02,-.375,.05,.07,.01,.011); }],
 hives:[.38,c=>{ vyBox(c,vyLit(c,-.36,.36,'#68472c','#30211a'),-.36,-.12,.72,.04); for(const x of [-.28,.28])vyPole(c,x,0,x,-.09,.03);
  for(const [x,h] of [[-.17,.29],[.17,.26]]){ const y=-.12; c.beginPath(); c.moveTo(x-.13,y);
   c.bezierCurveTo(x-.145,y-h*.7,x-.07,y-h,x,y-h);
   c.bezierCurveTo(x+.07,y-h,x+.145,y-h*.7,x+.13,y); c.closePath(); vyFill(c,vyLit(c,x-.13,x+.13,'#b89c5e','#5f4d2a'));
   for(let i=1;i<5;i++){ const w=.13*Math.sqrt(1-Math.pow(i/5.6,2));
   vyLine(c,'rgba(52,38,18,.62)',.011,[[x-w,y-h*i/5.4],[x+w,y-h*i/5.4]]); }
   vyOval(c,'#120c07',x,y-.025,.03,.024,0); vySnow(c,x-.085,x+.085,y-h+.035,.04); } }],
 linen:[.44,c=>{ for(const x of [-.4,.4])vyPole(c,x,0,x,-.52,.032); vyLine(c,'#a3916a',.011,[[-.4,-.48],[-.13,-.45],[.13,-.45],[.4,-.48]]);
  for(const [x,w,h,a,b] of [[-.33,.2,.29,'#dde4ec','#93a2b4'],[-.08,.15,.22,'#cfd7e0','#8594a7'],
   [.12,.2,.31,'#d8dfe8','#8a99ac']]){ const l=+x,r=l+ +w,q=+h;
   c.beginPath(); c.moveTo(l,-.46); c.lineTo(r,-.46); c.quadraticCurveTo(r+.012,-.46+q*.6,r-.01,-.46+q);
   c.quadraticCurveTo((l+r)/2,-.44+q*.93,l+.012,-.455+q);
   c.quadraticCurveTo(l-.012,-.46+q*.5,l,-.46); c.closePath(); vyFill(c,vyLit(c,l,r,String(a),String(b)),.012);
   vyLine(c,'rgba(70,86,106,.4)',.01,[[l+ +w*.55,-.44],[l+ +w*.5,-.49+q]]); }
  vyOval(c,'rgba(122,52,44,.5)',.23,-.27,.035,.028,0); for(const x of [-.4,.4])vySnow(c,x-.03,x+.03,-.525,.02); }],
 spade:[.34,c=>{ c.beginPath(); c.moveTo(-.3,.02); c.quadraticCurveTo(-.2,-.17,-.03,-.18); c.quadraticCurveTo(.16,-.15,.29,.02);
   c.closePath();
  vyFill(c,vyLit(c,-.3,.29,'#57483b','#241c17')); for(const [x,y] of [[-.15,-.05],[.06,-.04],[.16,-.02],
   [-.03,-.09]])vyOval(c,'#6d5b4a',x,y,.024,.014,0);
  c.beginPath(); c.moveTo(-.24,-.06); c.quadraticCurveTo(-.15,-.19,-.03,-.195); c.quadraticCurveTo(.08,-.18,.13,-.11);
   c.quadraticCurveTo(-.04,-.13,-.24,-.06);
  vyFill(c,VY_SNOW,0); vyPole(c,.07,-.12,.19,-.5,.026); vyPole(c,.135,-.51,.245,-.48,.026); }],
 sign:[.2,c=>{ vyPole(c,0,0,.015,-.6,.044); const arm=(y,g,l)=>{ vyPoly(c,vyLit(c,-l,l,'#735135','#3b2a1c'),[[-.05*g,y],[l*g,y+.01],
   [(l+.06)*g,y+.045],
    [l*g,y+.08],[-.05*g,y+.075]]); vyLine(c,'rgba(20,12,6,.6)',.011,[[.02*g,y+.04],[(l-.05)*g,y+.045]]);
   vySnow(c,Math.min(-.04*g,l*g),Math.max(-.04*g,l*g),y,.022); };
  arm(-.54,1,.23); arm(-.42,-1,.2); arm(-.3,1,.15); vySnow(c,-.02,.05,-.605,.025); }],
 snowman:[.2,c=>{ for(const [y,r] of [[-.09,.135],[-.27,.1],[-.41,.07]])vyOval(c,vyLit(c,-r,+r,'#e3edf7','#8fa3ba'),0,+y,+r,+r*.92,.012);
  vyLine(c,'#2a1c11',.016,[[-.08,-.29],[-.21,-.36]]); vyLine(c,'#2a1c11',.016,[[-.17,-.34],[-.2,-.4]]);
   vyLine(c,'#2a1c11',.016,[[.08,-.28],[.2,-.23]]);
  for(const x of [-.024,.03])vyOval(c,'#0d1218',x,-.425,.01,.012,0); vyPoly(c,'#a65d2c',[[.0,-.41],[.075,-.395],[.002,-.39]],.008);
  for(const y of [-.24,-.29])vyOval(c,'#0d1218',.01,y,.011,.011,0);
  vyPoly(c,'#2b3440',[[-.07,-.46],[-.052,-.56],[.066,-.54],[.066,-.44]]); vySnow(c,-.045,.06,-.555,.02); }]};
/** The cell and thing of every house's yard: beside it or in front, fixed by the house's own place (another house changes nothing
 *  unless it takes the cell). `free(cell)` = nothing there yet. */
function villageYards(houses,cells,lanes,free){ const out=[];
 const crossed=c=>V_NB8.filter(([dx,dy])=>lanes.has((c.x+dx)+','+(c.y+dy))).length>>1; // rather away from the lanes
 for(const id of Object.keys(houses)){ const L=VYARD[id]; if(!L)continue; const [hx,hy]=houses[id],[sw,sh]=vSize(id),seed=id+hx+','+hy;
  const beside=c=>c.x>=hx-1&&c.x<=hx+sw&&c.y>=hy&&c.y<=hy+sh&&c.y<VGRID-1&&free(c)&&!out.some(o=>o.cell===c);
  const cell=cells.filter(beside).sort((a,b)=>crossed(a)-crossed(b)||villageHash(seed+a.k)-villageHash(seed+b.k))[0]; if(!cell)continue;
  const r=villageRng(villageHash('yard'+seed)),n=L[(r()*L.length)|0];
  out.push({cell,item:{t:'yard',n,x:cell.x+.42+r()*.16,y:cell.y+.6+r()*.14,s:.9,flip:n!=='sign'&&r()<.5}}); }
 return out; }
/** A fire basket on three legs: every other light of the Hamlet, whose torches (vTorch) it stands as high as. */
function vBrazier(c,x,y){ vFoot(c,x+.02,y+.01,.27,.085,.55); c.save(); c.translate(x-.055,y); c.lineCap='round'; c.lineJoin='round';
 for(const [a,b] of [[-.15,0],[.15,-.01],[.02,.03]])vyLine(c,VY_INK,.034,[[a,b],[a*.3,-.56]]);
 vyLine(c,'#3a4757',.012,[[-.15,0],[-.045,-.56]]); vyLine(c,VY_INK,.02,[[-.1,-.2],[.1,-.2]]);
 vGlow(c,0,-.72,.62,'255,166,76',VSTYLE.torchGlow);
 const fg=c.createRadialGradient(0,-.7,0,0,-.7,.17); fg.addColorStop(0,'#fff4c8'); fg.addColorStop(.5,'#ffa23c');
   fg.addColorStop(1,'#b84c16');
 c.fillStyle=fg; c.beginPath(); c.moveTo(-.12,-.64); c.quadraticCurveTo(-.13,-.76,-.06,-.82); c.quadraticCurveTo(-.05,-.75,-.01,-.76);
 c.quadraticCurveTo(0,-.85,.05,-.89); c.quadraticCurveTo(.05,-.8,.09,-.78); c.quadraticCurveTo(.14,-.72,.12,-.64); c.closePath(); c.fill();
 vyPoly(c,'#1c2531',[[-.14,-.66],[.14,-.66],[.08,-.54],[-.08,-.54]]); vyLine(c,'#ff9a3a',.012,[[-.07,-.62],[-.05,-.57]]);
 vyLine(c,'#ff9a3a',.012,[[0,-.62],[0,-.57]]); vyLine(c,'#ff9a3a',.012,[[.07,-.62],[.05,-.57]]); c.restore(); }
/** A light by the lane: torches and fire baskets in turn in the Hamlet, later street lamps with the arm to either side. */
function vLight(c,d){ if(d.torch)return (d.v?vBrazier:vTorch)(c,d.x,d.y); if(!d.v)return vLamp(c,d.x,d.y);
 c.save(); c.translate(2*d.x,0); c.scale(-1,1); vLamp(c,d.x,d.y); c.restore(); }
