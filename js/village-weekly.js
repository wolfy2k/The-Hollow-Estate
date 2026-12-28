/* The Hollow Estate · js/village-weekly.js
   What is different in the village from one week to the next (owner: lamps, walls and trees are static, a few things come and go):
   one little tale told over some weeks (a snowman, a fallen tree, a scarecrow that comes nearer, a broken cart), now and then
   something for one week only (crows, tracks, candles), and what your last expedition left behind (village-mood.js). At most a few
   things at a time; nothing can be tapped and nothing says what it means. Painted into the terrain, purely cosmetic (no game RNG).
   Classic script (not a module): loaded after village-lands.js. */
'use strict';
/** The tales and how many weeks each takes; a week without one follows it. */
const VWEEK_TALES=[['snowman',3],['fallen',3],['scarecrow',4],['cart',2]];
/** For one week only, each once in six weeks. */
const VWEEK_ONCE=['tracks','crows','fort','linen','drifts','candles'];
/** Dev: show exactly these ('name' or 'name:phase'); null = by the calendar. */
let _vWeekForce=/** @type {string[]|null} */(null);
/** A list in an order of its own for each round (and campaign). */
function vWeekDeal(list,what,round){ const r=villageRng(villageHash([what,round,G.salt||0].join())),a=[...list];
 for(let i=a.length-1;i>0;i--){ const j=(r()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
/** What the village shows in week w, as 'name' or 'name:phase'. Never the same two weeks running: a tale moves on, and what is there
 *  for a week does not come again the next. */
function villageWeekPlan(w=G.week){ if(_vWeekForce)return _vWeekForce; const out=[],m=villageMood();
 if(m.grief)out.push('earth'); if(m.fled)out.push('stakes'); if(m.ash)out.push('ash');
 if(w<2)return out;
 const long=VWEEK_TALES.reduce((a,t)=>a+ +t[1]+1,0),round=Math.floor((w-2)/long); let i=(w-2)%long,tale='';
 for(const [n,l] of vWeekDeal(VWEEK_TALES,'tales',round)){ if(i<l){ tale=n+':'+(i+1); break; } i-=l+1; if(i<0)break; }
 if(tale)out.push(tale); if(out.length>1)return out; // enough to look at
 const at=w%VWEEK_ONCE.length,turn=Math.floor(w/VWEEK_ONCE.length),deal=vWeekDeal(VWEEK_ONCE,'once',turn);
 if(deal[0]===vWeekDeal(VWEEK_ONCE,'once',turn-1).pop())deal.push(deal.shift());
 if(!out.length||villageHash('also'+w+(G.salt||0))%5<2)out.push(deal[at]);
 return out; }
/** What of it shapes the terrain (villageTerrainKey). */
const villageWeekKey=()=>villageWeekPlan().join();

/* ---- Where it stands ---- */
/** The things of this week as items for villageDrawTerrain (grid cells), in cells where nothing static stands. */
function villageWeekItems(houses,deco,portrait){ const out=[],P=deco.paths,ids=Object.keys(houses); if(!ids.length)return out;
 const taken=new Set(deco.items.map(d=>Math.floor(d.x)+','+Math.floor(d.y))),cells=[],salt=G.salt||0;
 for(let y=0;y<VGRID-1;y++)for(let x=0;x<VGRID;x++){ const k=x+','+y; // not behind the trees or a roof, nor under a name plate
  if(!P.occ.has(k)&&!P.cells.has(k)&&!taken.has(k)&&!P.occ.has(x+','+(y+1))&&!P.occ.has(x+','+(y-1))
   &&(portrait||x<VGRID-1||Math.abs(y-VGRID/2)>1))cells.push({x,y,k}); }
 const mid=id=>[houses[id][0]+vSize(id)[0]/2,houses[id][1]+vSize(id)[1]/2],far=c=>Math.min(...ids.map(id=>Math.hypot(mid(id)[0]-c.x-.5,
   mid(id)[1]-c.y-.5)));
 const lane=c=>V_NB.some(([dx,dy])=>P.cells.has((c.x+dx)+','+(c.y+dy))),free=k=>cells.some(c=>c.k===k);
 const pick=(n,ok)=>{ const L=cells.filter(ok); return L.sort((a,
   b)=>villageHash(n+salt+a.k)-villageHash(n+salt+b.k))[0]; };
 const put=(n,c,p=0,dx=.5)=>{ if(!c)return; const i=cells.indexOf(c); if(i>=0)cells.splice(i,1);
  out.push({t:'week',n,p,x:c.x+dx,y:c.y+.68,flip:villageHash(n+salt+c.k)%2>0}); };
 for(const it of villageWeekPlan()){ const [n,ph]=it.split(':'),p=+ph||1;
  if(n==='tracks')out.push({t:'week',n,x:0,y:0,flat:true,pts:vWeekTracks(mid(ids[villageHash(n+G.week+salt)%ids.length]),portrait)});
  else if(n==='drifts')out.push({t:'week',n,x:0,y:0,flat:true,at:[...ids.flatMap(id=>
   vWeekDrifts(houses[id][0],houses[id][1],vSize(id)[0],vSize(id)[1])),
   ...P.aprons.flatMap(([x,y])=>[[x-.36,y+.02,.26],[x+.36,y+.02,.26],[x-.4,y+.2,.2],[x+.4,y+.2,.2]])]});
  else if(n==='ash'){ const [x,y]=vPt({portrait},V_FIRE[0],V_FIRE[1]); out.push({t:'week',n,x:x-VMARGIN,y:y-VMARGIN,flat:true}); }
  else if(n==='stakes')for(const [u,v] of portrait?[[1.95,.8],[1.95,-.8]]:[[.75,.88],[1.7,.95]]){ const [x,y]=vPt({portrait},V_U0+u,VMID+v);
   out.push({t:'week',n,x:x-VMARGIN,y:y-VMARGIN,flip:v<0||u>1.6}); }
  else if(n==='crows'){ const f=deco.items.find(d=>d.t==='fence'); if(f)out.push({t:'week',n,x:f.x+.5,y:f.y+.58,p:[.185,.27,.155][f.k%3]});
   else put(n,pick(n,()=>true)); }
  else if(n==='scarecrow')put(n,vWeekNearer(cells,far,p,ids.map(mid)),p);
  else if(n==='fallen'){ const two=c=>free((c.x+1)+','+c.y);
   put(n,pick(n,c=>two(c)&&(lane(c)||lane({x:c.x+1,y:c.y})))||pick(n,two),p,1); }
  else if(n==='earth'){ const g=houses.graveyard;
   const by=c=>g?Math.hypot(c.x-.5-g[0],c.y-.5-g[1]):-far(c); // as near the graves as there is room
   put(n,cells.slice().sort((a,b)=>by(a)-by(b))[0]); }
  else if(n==='candles')put(n,pick(n,c=>far(c)>1.9&&!lane(c))||pick(n,c=>!lane(c))||cells[0]);
  else put(n,pick(n,n==='cart'?lane:c=>far(c)<2.6&&!lane(c))||pick(n,()=>true),p); }
 return out; }
/** The scarecrow in its p-th week: from the edge of the wood straight towards the nearest house, each time a cell or two closer. */
function vWeekNearer(cells,far,p,mids){ const edge=cells.filter(c=>c.x===0||c.y===0||c.x===VGRID-1);
 const from=(edge.length?edge:cells).slice().sort((a,b)=>far(b)-far(a)||villageHash('crow'+a.k)-villageHash('crow'+b.k))[0];
   if(!from)return null;
 const to=mids.slice().sort((a,b)=>Math.hypot(a[0]-from.x,a[1]-from.y)-Math.hypot(b[0]-from.x,b[1]-from.y))[0],been=new Set();
 // a full village has few free places: every step nearer than the last, and enough nearer ones left for the steps to come
 const below=c=>new Set(cells.map(o=>Math.round(far(o)*10)).filter(d=>d<Math.round(far(c)*10))).size;
 let at=from; for(let i=0;i<p;i++){ const t=[0,.34,.6,.8][i],x=from.x+(to[0]-.5-from.x)*t,y=from.y+(to[1]-.5-from.y)*t;
  const left=cells.filter(c=>!been.has(c.k)),near=left.filter(c=>(!i||far(c)<far(at)-.05)&&below(c)>=3-i);
  const next=(near.length?near:left).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]; if(!next)break;
  at=next; been.add(at.k); }
 return at; }
/** Out of the wood on the near side, once around the house whose middle is given, and back beside its own track. */
function vWeekTracks(at,portrait){ const [x,y]=at,s=x<VGRID/2?-1:1,up=y<VGRID/2?-1:1;
 // sideways the wall stands on the right: there the animal comes along its foot, from the wood above or below
 const wall=!portrait&&s>0,far=up<0?-1.4:VGRID+.4;
 const out=wall?[[VGRID-.25,far]]:[[s<0?-1.4:VGRID+.4,y+up*1.9],[x+s*2.3,y+up*1.5]];
 for(let i=0;i<=9;i++){ const a=(i/10+.02)*6.283,tx=x+s*Math.cos(a)*1.42;
  out.push([portrait?tx:Math.min(tx,VGRID+.1),y+up*Math.sin(a)*1.38+.25]); }
 const back=wall?[[VGRID+.1,y+up*1.7],[VGRID+.05,far]]:[[x+s*2.4,y+up*.9],[s<0?-1.4:VGRID+.4,y+up*1.1]];
 return vSmoothLine([...out,...back]); }
/** Snow blown against a house: [x, y, half width], banked up at the foot of its walls (the picture of the house hides the inner half). */
const vWeekDrifts=(x,y,w,h)=>[[0,.7,.62],[-.2,.79,.4],[.16,.86,.5],[1,.71,.6],[1.1,.8,.38],[.86,.87,.48],[.5,.9,.4]]
 .map(([a,b,r])=>[a*w+x+VMARGIN,b*h+y+VMARGIN,r*(w>1?1:.6)]);

/* ---- The pictures ---- */
const VY_INK='#060a12',VY_SNOW='rgba(222,238,254,.86)',VY_WOOD='#4f3723';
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
/** A wheel seen from the side (or lying, when ry is small). */
function vyWheel(c,x,y,r,ry=r){ c.beginPath(); c.ellipse(x,y,r,ry,0,0,6.283); c.strokeStyle=VY_INK; c.lineWidth=.05; c.stroke();
   c.strokeStyle='#5a3f28'; c.lineWidth=.026; c.stroke();
 for(let a=0;a<4;a++)vyLine(c,'#3b2a1c',.018,[[x+Math.cos(a*.785)*r,y+Math.sin(a*.785)*ry],[x-Math.cos(a*.785)*r,y-Math.sin(a*.785)*ry]]);
 vyOval(c,'#5a3f28',x,y,r*.2,ry*.2,.01); }
/** The end of a sawn log. */
function vyLog(c,x,y,r){ vyOval(c,'#b08254',x,y,r,r*.94,.013); vyOval(c,'rgba(86,54,28,.75)',x+r*.05,y,r*.5,r*.46,0);
   vyOval(c,'#b98d60',x+r*.05,y,r*.32,r*.29,0); }
/** Each thing with its foot at (0, 0), in cells: [half width of its shadow, how to draw it in its p-th week]. */
const VWEEK_ART={
 snowman:[.2,(c,p)=>{ if(p===3){ vyOval(c,vyLit(c,-.2,.2,'#e3edf7','#8fa3ba'),0,-.05,.2,.085,.012);
   vyOval(c,vyLit(c,-.1,.14,'#e3edf7','#93a7bd'),.05,-.11,.09,.06,.01);
   vyLine(c,'#2a1c11',.016,[[-.1,-.08],[-.17,-.26]]); vyLine(c,'#2a1c11',.016,[[-.14,-.18],[-.2,-.22]]);
   vyLine(c,'#2a1c11',.016,[[.12,-.09],[.25,-.17]]); return; }
  if(p===2)c.transform(1,0,-.2,1,0,0);
  for(const [y,r] of [[-.09,.135],[-.27,.1],[-.41,.07]])vyOval(c,vyLit(c,-r,+r,'#e3edf7','#8fa3ba'),0,+y,+r,+r*.92,.012);
  vyLine(c,'#2a1c11',.016,[[-.08,-.29],[-.21,-.36]]); vyLine(c,'#2a1c11',.016,[[-.17,-.34],[-.2,-.4]]);
   vyLine(c,'#2a1c11',.016,[[.08,-.28],[.2,-.23]]);
  for(const x of [-.024,.03])vyOval(c,'#0d1218',x,-.425,.01,.012,0); vyPoly(c,'#a65d2c',[[0,-.41],[.075,-.395],[.002,-.39]],.008);
  for(const y of [-.24,-.29])vyOval(c,'#0d1218',.01,y,.011,.011,0);
  if(p===2){ vyPoly(c,'#2b3440',[[-.07,-.46],[-.052,-.56],[.066,-.54],[.066,-.44]]); vySnow(c,-.045,.06,-.555,.02); } }],
 fallen:[.6,(c,p)=>{ if(p===3){ for(const x of [-.36,.36])vyPole(c,x,0,x,-.42,.034);
   for(let r=0;r<4;r++)for(let i=0;i<7-(r%2);i++)vyLog(c,-.295+i*.098+(r%2)*.049,-.052-r*.088,.05); vySnow(c,-.33,.33,-.375,.045); return; }
  if(p===2){ for(const x of [-.34,.02]){ vyPole(c,x-.08,0,x+.08,-.27,.03); vyPole(c,x+.08,0,x-.08,-.27,.03); }
   vyLine(c,VY_INK,.125,[[-.5,-.24],[.2,-.24]]); vyLine(c,'#5b4029',.1,[[-.5,-.24],[.2,-.24]]);
   vyLine(c,'rgba(222,238,254,.7)',.022,[[-.46,-.285],[.16,-.285]]); vyLog(c,.21,-.24,.055);
   vyLine(c,'#aebccb',.03,[[-.2,-.36],[-.12,-.17]]); vyLine(c,'#3b2a1c',.034,[[-.225,-.42],[-.2,-.36]]);
   for(const [x,y] of [[.38,-.055],[.49,-.05],[.435,-.14]])vyLog(c,+x,+y,.055);
   for(const x of [-.05,.1,.24])vyLine(c,'rgba(196,160,108,.7)',.014,[[x-.1,.03],[x-.04,.035]]); return; }
  vyPoly(c,vyLit(c,-.72,-.56,'#6a4b31','#2f2015'),[[-.72,.01],[-.71,-.14],[-.68,-.1],[-.65,-.19],[-.62,-.11],[-.58,-.16],[-.56,.01]]);
  vyPole(c,-.5,-.1,.1,-.11,.06); vyPoly(c,'#c9a878',[[-.5,-.14],[-.58,-.12],[-.53,-.1],[-.59,-.07],[-.5,-.06]],.01);
  for(let i=6;i>=0;i--){ const x=-.34+i*.135,h=.23*(1-i/7.6);
   vyPoly(c,i%2?'#142a3d':'#193349',[[x,-.11-h],[x+.12,-.11-h*.5],[x+.27,-.115],[x+.12,-.09+h*.24],[x,-.1+h*.42],[x+.045,-.11]],.013);
   vyLine(c,'rgba(222,238,254,.72)',.02,[[x+.01,-.115-h],[x+.12,-.12-h*.5],[x+.2,-.12-h*.2]]); } }],
 scarecrow:[.2,c=>{ c.rotate(-.05); vyPole(c,0,.01,0,-.6,.036); vyPole(c,-.25,-.4,.25,-.43,.03);
  vyPoly(c,vyLit(c,-.14,.14,'#4b4240','#1c191d'),[[-.24,-.45],[.24,-.48],[.25,-.38],[.11,-.36],[.14,-.12],[.09,-.16],[.06,-.09],
   [.01,-.15],[-.05,-.08],[-.08,-.15],[-.14,-.11],[-.11,-.35],[-.25,-.35]]);
  for(const [x,g] of [[-.25,-1],[.25,1]])for(const d of [-.03,0,.03])vyLine(c,'#b39c62',.011,[[x,-.4-.01*g],[x+.06*g,-.4+d-.01*g]]);
  vyLine(c,'#8b7650',.016,[[-.105,-.27],[.115,-.28]]); vyOval(c,'#8f8060',0,-.53,.062,.07);
   vyLine(c,'#1b140c',.011,[[-.03,-.545],[-.012,-.53]]); vyLine(c,'#1b140c',.011,[[.03,-.545],[.012,-.53]]);
  vyPoly(c,'#15171d',[[-.14,-.575],[-.06,-.595],[-.035,-.72],[.04,-.7],[.055,-.6],[.13,-.585],[.1,-.565],[-.1,-.56]]);
   vySnow(c,-.12,-.03,-.59,.018); }],
 cart:[.42,(c,p)=>{ const box=()=>{ vyPoly(c,vyLit(c,-.34,.3,'#6d4c30','#2d1f15'),[[-.36,-.36],[.28,-.36],[.24,-.16],[-.31,-.16]]);
   for(const x of [-.2,-.03,.13])vyLine(c,'rgba(16,10,6,.6)',.011,[[x,-.35],[x*.95,-.17]]); vySnow(c,-.35,.27,-.36,.034);
   vyPole(c,.26,-.2,.56,-.1,.028); };
  if(p===2){ for(const [x,y] of [[-.22,-.06],[-.1,-.055],[.14,-.06],[-.16,-.14],[.14,-.14]])vyLog(c,+x,+y,.056); box();
   vyWheel(c,.4,-.15,.15,.16); return; }
  c.save(); c.rotate(.2); vyWheel(c,-.18,-.12,.15); box(); c.restore(); vyWheel(c,.02,.06,.17,.07);
  for(const [x,y] of [[.42,.04],[.5,0],[.36,.09]])vyOval(c,'#8a6a3c',+x,+y,.04,.034,.012); }]};
/** One thing of the week, painted where it stands. */
function vWeekThing(c,d){ c.save(); c.lineJoin='round'; c.lineCap='round'; if(d.pts){ vWeekPaws(c,d.pts,d.x,d.y); c.restore(); return; }
 if(d.at){ for(const [x,y,r] of [...d.at].sort((a,b)=>a[1]-b[1]))vWeekMound(c,x,y,r); c.restore(); return; }
 const [w,draw]=VWEEK_ART[d.n]||VWEEK_MORE[d.n]; c.translate(d.x,d.y); if(w)vFoot(c,w*.12,.01,w*1.25,w*.36,.55); if(d.flip)c.scale(-1,1);
 draw(c,d.p||0);
   c.restore(); }
/** The rest of them, drawn the same way. */
const VWEEK_MORE={
 fort:[.46,c=>{ for(let r=0;r<3;r++)for(let i=0;i<8;i++){ const a=3.5+(i+(r%2)*.5)*.32,x=Math.cos(a)*.42,y=Math.sin(a)*.2+.1-r*.095;
   if(r===2&&i%2)continue;
   vyBox(c,vyLit(c,x-.07,x+.07,'#e6f0fa','#98acc3'),x-.065,y-.09,.13,.1,.025,.011); }
  vyPole(c,.33,-.12,.36,-.5,.018); vyPoly(c,'#7c2f28',[[.36,-.5],[.52,-.46],[.47,-.43],[.53,-.38],[.352,-.39]],.012);
  for(const [x,y] of [[-.1,.08],[0,.09],[-.05,.02]])vyOval(c,vyLit(c,x-.05,x+.05,'#eef5fc','#9fb2c8'),+x,+y,.046,.043,.01); }],
 linen:[.44,c=>{ for(const x of [-.4,.4])vyPole(c,x,0,x,-.52,.032); vyLine(c,'#a3916a',.011,[[-.4,-.48],[-.13,-.45],[.13,-.45],[.4,-.48]]);
  for(const [x,w,h,a,b] of [[-.33,.2,.29,'#dde4ec','#93a2b4'],[-.08,.15,.22,'#cfd7e0','#8594a7'],
   [.12,.2,.31,'#d8dfe8','#8a99ac']]){ const l=+x,r=l+ +w,q=+h;
   c.beginPath(); c.moveTo(l,-.46); c.lineTo(r,-.46); c.quadraticCurveTo(r+.012,-.46+q*.6,r-.01,-.46+q);
   c.quadraticCurveTo((l+r)/2,-.44+q*.93,l+.012,-.455+q);
   c.quadraticCurveTo(l-.012,-.46+q*.5,l,-.46); c.closePath(); vyFill(c,vyLit(c,l,r,String(a),String(b)),.012);
   vyLine(c,'rgba(70,86,106,.4)',.01,[[l+ +w*.55,-.44],[l+ +w*.5,-.49+q]]); }
  vyOval(c,'rgba(122,52,44,.5)',.23,-.27,.035,.028,0); for(const x of [-.4,.4])vySnow(c,x-.03,x+.03,-.525,.02); }],
 earth:[.34,c=>{ c.beginPath(); c.moveTo(-.3,.02); c.quadraticCurveTo(-.2,-.17,-.03,-.18); c.quadraticCurveTo(.16,-.15,.29,.02);
   c.closePath();
  vyFill(c,vyLit(c,-.3,.29,'#57483b','#241c17')); for(const [x,y] of [[-.15,-.05],[.06,-.04],[.16,-.02],
   [-.03,-.09]])vyOval(c,'#6d5b4a',x,y,.024,.014,0);
  c.beginPath(); c.moveTo(-.24,-.06); c.quadraticCurveTo(-.15,-.19,-.03,-.195); c.quadraticCurveTo(.08,-.18,.13,-.11);
   c.quadraticCurveTo(-.04,-.13,-.24,-.06);
  vyFill(c,VY_SNOW,0); vyPole(c,.07,-.12,.19,-.5,.026); vyPole(c,.135,-.51,.245,-.48,.026); }],
 candles:[.4,c=>{ vGlow(c,0,-.02,.95,'255,184,96',.4); const L=[]; for(let i=0;i<9;i++){ const a=i*.698+.3;
   L.push([Math.cos(a)*.42,Math.sin(a)*.2]); }
  for(const [x,y] of L.sort((a,b)=>a[1]-b[1])){ vyBox(c,'#d9cdb0',x-.02,y-.085,.04,.09,.01,.011);
   vyOval(c,'rgba(255,176,72,.45)',x,y-.115,.045,.055,0);
   vyOval(c,'#ffe7a8',x,y-.115,.013,.026,0); } }],
 crows:[0,(c,lift)=>{ const crow=(x,y,g)=>{ vyPoly(c,'#0a0d13',[[x-.075*g,y-.02],[x-.03*g,y-.085],[x+.03*g,y-.12],[x+.055*g,y-.115],
   [x+.09*g,y-.1],[x+.055*g,y-.09],[x+.04*g,y-.05],
    [x+.005*g,y-.018],[x-.03*g,y-.022],[x-.1*g,y+.012]],.008); vyLine(c,'#0a0d13',.01,[[x,y-.02],[x+.004,y+.004]]);
   vyLine(c,'rgba(140,166,196,.6)',.009,[[x-.025*g,y-.075],[x+.025*g,y-.106]]); };
  [[-.33,1],[-.2,1],[-.03,-1],[.12,1],[.3,-1]].forEach(([x,g])=>crow(+x,-lift,+g)); crow(-.42,.14,1); crow(.2,.2,-1); }],
 stakes:[.42,c=>{ for(const x of [-.3,-.12,.06,.24]){ vyPole(c,x-.1,.01,x+.1,-.36,.036); vyPole(c,x+.1,.02,x-.1,-.35,.036);
   for(const g of [-1,1])vyPoly(c,'#c2a277',[[x+.1*g-.022,-.35],[x+.13*g,-.44],[x+.1*g+.024,-.36]],.011); }
  vyPole(c,-.44,-.17,.4,-.19,.05); vyPoly(c,'#654932',[[-.36,-.12],[.02,-.27],[.045,-.21],[-.335,-.06]],.014);
   vySnow(c,-.4,.36,-.2,.022); }],
 ash:[0,c=>{ vFoot(c,0,.02,1.05,.58,.52,'16,17,22'); vFoot(c,.04,.03,.62,.34,.5,'8,8,11');
  for(const [a,b,x,y] of [[-.7,-.1,-.42,-.17],[-.5,.24,-.2,.3],[.32,.26,.62,.17],[.4,-.24,.66,-.14]])vyLine(c,'#0b0b0e',.045,[[a,b],[x,y]]);
  for(const [x,y] of [[-.56,.08],[.5,.04],[.12,.36],[-.12,-.3]])vyOval(c,'rgba(150,152,160,.5)',+x,+y,.09,.035,0); }]};
/** A heap of blown snow, r cells to each side: bright on top, blue at the foot. */
function vWeekMound(c,x,y,r){ vFoot(c,x+r*.12,y+r*.1,r*1.2,r*.3,.2); const g=c.createLinearGradient(0,y-r*.42,0,y+r*.14);
 g.addColorStop(0,'rgba(240,247,254,.97)'); g.addColorStop(.5,'rgba(206,221,238,.9)'); g.addColorStop(1,'rgba(168,188,212,0)');
   c.fillStyle=g;
 c.beginPath(); c.moveTo(x-r,y+r*.1); c.bezierCurveTo(x-r*.7,y-r*.2,x-r*.4,y-r*.46,x-r*.02,y-r*.4);
   c.bezierCurveTo(x+r*.5,y-r*.34,x+r*.6,y-r*.05,x+r,y+r*.1);
 c.quadraticCurveTo(x,y+r*.24,x-r,y+r*.1); c.fill(); }
/** Paw prints along a line, left and right in turn. */
function vWeekPaws(c,pts,ox,oy){ let left=0,i=0; for(let n=1;n<pts.length;n++){ const [ax,ay]=pts[n-1],
   [bx,by]=pts[n],l=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/l,uy=(by-ay)/l;
  for(let t=left;t<l;t+=.17){ const g=i++%2?1:-1,x=ox+ax+ux*t-uy*.05*g,y=oy+ay+uy*t+ux*.05*g;
   vyOval(c,'rgba(232,243,254,.5)',x+.008,y+.014,.043,.034,0);
   vyOval(c,'rgba(22,34,54,.8)',x,y,.036,.028,0); vyOval(c,'rgba(22,34,54,.7)',x+ux*.045,y+uy*.045,.022,.018,0); left=t+.17-l; } } }
/** What hangs on the Road Gate this week: black cloth when somebody fell, a green wreath for a beaten boss. In the pixels of the
 *  gate's own picture. */
function villageGateDress(portrait){ const m=villageMood(),P=portrait; if(!m.grief&&m.joy<2)return '';
 const svg=h=>`<svg class="vgate-art vgate-dress" viewBox="0 0 ${P?'520 374':'340 520'}" aria-hidden="true">${h}</svg>`;
 if(m.grief)return svg(P?
  '<path d="M166 112Q214 158 260 118Q306 158 354 112L350 128Q306 182 260 138Q214 182 170 128Z '
   +'M166 112l-8 78 14-9 10 12 2-70z M354 112l8 78-14-9'
   +'-10 12-2-70z" '
   +'fill="#14151b" stroke="#04060a" stroke-width="3"/>'
   +'<path d="M190 140q22 14 44 2M286 142q22 12 44-2M168 130l-2 46M352 130l2 46" '
   +'stroke="#3d4350" stroke-width="3" fill="none"/>'
  :'<path d="M102 410Q132 424 164 410L168 496 156 486 146 502 134 488 122 503 112 488 99 497Z" '
   +'fill="#14151b" stroke="#04060a" stroke-width="3"/>'
   +'<path d="M116 420l-2 62M134 424l0 60M151 421l3 60" '
    +'stroke="#3d4350" stroke-width="3" fill="none"/>');
 const [x,y,r]=P?[260,112,25]:[134,446,24],leaf=Array.from({length:14},(_,i)=>{ const a=i*.449,q=r+(i%2?4:-3);
  return `<ellipse cx="${(x+Math.cos(a)*q).toFixed(1)}" cy="${(y+Math.sin(a)*q).toFixed(1)}" rx="9" ry="5" `
   +`transform="rotate(${(a*57.3+60).toFixed(0)} ${
   (x+Math.cos(a)*q).toFixed(1)} ${(y+Math.sin(a)*q).toFixed(1)})" fill="${i%3?'#2f5138':'#456f4c'}"/>`; }).join('');
 return svg(`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0a120d" stroke-width="17"/>`
  +`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#223c2a" stroke-width="12"/>${leaf}`
  +`<path d="M${x-3} ${y+r}l-13 30 9-3 4 8 6-34zM${x+3} ${y+r}l13 30-9-3-4 8-6-34z" `
   +`fill="#8c2f28" stroke="#1a0808" stroke-width="2"/>`
  +`<circle cx="${x}" cy="${y+r}" r="6.5" fill="#a63c32" stroke="#1a0808" stroke-width="2"/>`
  +`<path d="M${x-r} ${y-r*.55}q${r*.9} -${r*.95} ${r*1.9} -2" stroke="#e4effa" `
   +`stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`); }
