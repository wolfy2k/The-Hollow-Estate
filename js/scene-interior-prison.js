/* The Hollow Estate · js/scene-interior-prison.js
   The prisons, drawn with the estate's perspective model (scene-interior.js): vaulted stone, barred cells, iron gates for doors, straw on
   the floor. Every rescue is walked through these rooms; the stone takes the colour of the place it stands in (PRISON_STONE).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is in a prison (any rescue: place()). */
function prisonOn(){ return intOn()&&place().narr==='prison'; }
/** The stone of each place's prison and its icicles: the toll gaol's limestone, the bridewell's brick, the mine's wet slate... */
const PRISON_STONE=/** @type {Record<string,[number[],number]>} */({toll:[[94,88,76],.5],estate:[[82,76,66],0],bridewell:[[98,68,58],0],
 mine:[[60,76,78],.2],keep:[[60,68,88],.8],summit:[[92,106,126],1.3]});
/** Per room: wall pieces, narrow gaps, pieces on the floor, lamps (as INT_ROOMS), and how light its floor is. */
const PRISON_ROOMS=/** @type {Record<string,{wall:string[],small:string[],near:string[],lit:boolean,guest?:number}>} */({
 gate:{wall:['warrants','slit','cell','pegs'],small:['sconce','keyboard'],near:['bench','bucket'],lit:true},
 cells:{wall:['cell','cell','slit','cell'],small:['chains','sconce'],near:['straw','ballchain','bucket','straw'],lit:true},
 office:{wall:['keyboard','warrants','shelf','slit'],small:['sconce','keyboard'],near:['stool','crate','books'],lit:true},
 goods:{wall:['rack','grille','rack'],small:['sconce','slit'],near:['sacks','crate'],lit:true},
 guard:{wall:['fire','pegs','keyboard','slit'],small:['pegs','sconce'],near:['bench','stool'],lit:true},
 lastcell:{guest:1,wall:['cell','cell','chains','cell','cell','slit','cell','cell'],
  small:['chains','sconce'],near:['ballchain','straw'],lit:true},
 open:{wall:['opencell','slit','chains'],small:['chains'],near:['straw','bucket','straw'],lit:false}});
for(const at in PRISON_STONE)for(const room in PRISON_ROOMS){ const [c,ice]=PRISON_STONE[at];
 INT_ROOMS[at+'-'+room]=PRISON_ROOMS[room];
 INT_PAL[at+'-'+room]={stone:c,wood:[intMix(c,.36),intMix(c,.21),intMix(c,.6)],tile:[intMix(c,.68),intMix(c,.46)],straw:room!=='office',
  ice:room==='guard'?0:ice}; }
/** Which look a room of a prison wears. */
function prisonLook(r){ const l=missionLocation(mission());
 return (l&&PRISON_STONE[l.id]?l.id:'toll')+'-'
  +({entrance:'gate',curio:'office',treasure:'goods',rest:'guard',empty:'open',boss:'lastcell'}[r.type]||'cells'); }
const PRISON_PIECES=()=>({cell:prisonCell,guestcell:prisonGuestCell,opencell:prisonOpenCell,keyboard:prisonKeys,warrants:prisonWarrants,
 chains:prisonChains});
const PRISON_FLOOR_PIECES=()=>({straw:prisonFloor('straw',66),ballchain:prisonFloor('ball',58),bench:prisonFloor('bench',72)});

/* ---- cells ---- */
/** The opening of the painted cell in units; the first PRISON_SHUT of its width are bars that stay, the rest is its gate. */
const PRISON_CELL={W:1.46,H:2.34},PRISON_SHUT=.25;
/** The hole of a cell in the wall (wall px): its middle, top, size and floor. */
function prisonHole(g,it){ const H=g.J-g.T,h=g.U*.6; return{x:it.x,y:H-h,w:it.w*1.02,h,H}; }
/** One layer of the painted cell in its hole; c: the colour of the wall, for the stones round it. */
const cellPic=(q,B,n,c)=>roomPiece(q,'prison',n,B.x,B.H,B.w/PRISON_CELL.W,B.h/PRISON_CELL.H,c);
/** The dark cell itself: walls, a shelf on two chains, straw. light: how much of a candle burns in it. */
function prisonInside(q,B,light=0){ const {x,y,w,h}=B; q.fillStyle='#05070a'; q.fillRect(x-w/2,y,w,h);
 q.save(); q.beginPath(); q.rect(x-w/2,y,w,h); q.clip(); cellPic(q,B,'cell.in');
 if(light){ const r=h*.8,f=q.createRadialGradient(x+w*.3,y+h*.62,2,x+w*.3,y+h*.62,r); q.globalCompositeOperation='screen';
  f.addColorStop(0,`rgba(255,186,104,${light})`); f.addColorStop(1,'rgba(255,150,70,0)'); q.fillStyle=f; q.fillRect(x-w/2,y,w,h); }
 q.restore(); }
/** The gate turned by t (radians) on its hinge at the right edge of the hole. */
function prisonGateTurned(q,B,t,draw){ const x=B.x+B.w/2; q.save(); q.translate(x,B.y);
 q.transform(Math.cos(t),-Math.sin(t)*B.h*.05/B.w,0,1,0,0); q.translate(-x,-B.y); draw(); q.restore(); }
/** The number over a cell door, on an enamel plate. */
function prisonNumber(q,B,n){ const s=Math.max(15,B.w*.24),y=B.y-B.h*.055; q.beginPath(); q.rect(B.x-s/2,y-s*.32,s,s*.64);
 intInk(q,'#c9c2ae',1.4);
 q.fillStyle='#1c1a17'; q.font=`700 ${Math.round(s*.48)}px Cinzel,serif`; q.textAlign='center'; q.textBaseline='middle';
 q.fillText(['I','II','III','IV','V','VI','VII','VIII','IX','XI'][n%10],B.x,y+.5); }
/** Somebody's bones on the shelf, or two pale eyes at the back, or days counted on the wall, or nobody. */
function prisonInmate(q,B,seed){ const v=extHash(seed*2.9),{x,y,w,h}=B; if(v>.72)return;
 if(v<.34){ cellPic(q,B,'cell.bones'); return; }
 if(v<.52){ q.fillStyle='rgba(196,226,240,.75)'; for(const s of [-1,1]){ q.beginPath();
   q.ellipse(x+w*.16+s*w*.05,y+h*.42,2.1,1.3,s*.3,0,6.283); q.fill(); } return; }
 q.strokeStyle='rgba(200,208,218,.34)'; q.lineWidth=1.3; q.beginPath(); // days, counted in fives
 for(let i=0;i<14;i++){ const a=x-w*.34+i*w*.045,b=y+h*.3; if(i%5===4){ q.moveTo(a,b+2); q.lineTo(a-w*.19,b+h*.09); }
  else{ q.moveTo(a,b); q.lineTo(a-1,b+h*.1); } } q.stroke(); }
/** Which cell of the last room holds the one the party came for: the piece of wall in plain view, between the party and the key rack. */
function prisonGuestSlot(out,W){ const at=W*(PORTRAIT?.5:.53),big=out.filter(o=>o.big);
 if(big.length)big.reduce((a,b)=>Math.abs(b.x-at)<Math.abs(a.x-at)?b:a).kind='guestcell'; }
function prisonCell(q,g,it,_o,pal){ const B=prisonHole(g,it); prisonInside(q,B); prisonInmate(q,B,it.seed);
 for(const n of ['cell.bars','cell.gate'])cellPic(q,B,n); cellPic(q,B,'cell',pal.stone); prisonNumber(q,B,it.seed); }
/** A cell whose gate stands open against the wall. */
function prisonOpenCell(q,g,it,_o,pal){ const B=prisonHole(g,it); prisonInside(q,B,.06); prisonInmate(q,B,9); cellPic(q,B,'cell.bars');
 cellPic(q,B,'cell',pal.stone); prisonNumber(q,B,it.seed+4); prisonGateTurned(q,B,FREED_SWING,()=>cellPic(q,B,'cell.gate')); }
const PRISON_CANDLE=.62; // the light in the last cell
/** The last cell: a candle burns in it, and the one the party came for stands at the bars. out.guest: what it takes to paint it
 *  again in parts when it is opened (js/scene-freed.js). */
function prisonGuestCell(q,g,it,out,pal){ const B=prisonHole(g,{...it,w:it.w*1.12}),{x,y,w,h}=B; prisonInside(q,B,PRISON_CANDLE);
 out.guest={pal,B}; out.flames.push({x:g.xL+x+w*.3,y:g.T+y+h*.67,k:.8*h/150,r:88});
 for(const n of ['cell.guest','cell.bars','cell.gate','cell.hands'])cellPic(q,B,n); cellPic(q,B,'cell',pal.stone); prisonNumber(q,B,9); }

/* ---- walls ---- */
/** A picture that hangs on the wall, k px per unit, its nail (z units over its foot) at y. */
function prisonHung(q,name,x,y,z,k){ q.save(); q.shadowColor='rgba(2,3,6,.75)'; q.shadowBlur=9; q.shadowOffsetX=5; q.shadowOffsetY=5;
 roomPiece(q,'prison',name,x,y+z*k,k); q.restore(); }
const prisonHeight=(g,u)=>g.J-g.T-g.U*u;
/** A board of keys, a hook to each cell; some hooks are bare. */
function prisonKeys(q,g,it){ prisonHung(q,Math.round(it.seed)%2?'keys':'keys2',it.x,prisonHeight(g,.63),2.04,
 Math.min(it.w*.86,g.U*.36)/1.38); }
/** Warrants nailed up one over another, a seal on some. */
function prisonWarrants(q,g,it){ prisonHung(q,'warrants',it.x,prisonHeight(g,.69),2.05,Math.min(it.w*.88,g.U*.38)/1.24); }
/** Iron rings and manacles: someone was kept here. */
function prisonChains(q,g,it){ prisonHung(q,'chains',it.x,prisonHeight(g,.64),2,Math.min(it.w*1.1,g.U*.25)/.75); }

/* ---- on the floor ---- */
/** Straw; an iron ball and the shackle nobody is in; a bench. r: half the width of its shadow. */
const prisonFloor=(name,r)=>(q,x,y,k,sd=0)=>{ intShadow(q,x,y-2*k,r*k*1.1);
 roomPiece(q,'prison',name,x,y,(extHash(sd*1.7+5)>.5?100:-100)*k,100*k); };

/* ---- what stands in its rooms ---- */
/** The stocks: a beam with three holes between two posts, a frozen turnip that missed. */
function propStocks(ctx,t,x,y){ ctx.fillStyle='rgba(6,5,6,.78)'; // dark behind the three holes
 for(const [a,r] of [[-52,12],[0,20],[52,12]]){ ctx.beginPath(); ctx.arc(x+a,y-91,r,0,6.283); ctx.fill(); }
 propPic(ctx,'prison','stocks',x,y); propDust(ctx,t,x,y-60,90,90,2); }
/** The gaoler's desk: a tall sloping one, his ledger open on it, a candle. */
function propLedger(ctx,t,x,y){ propPic(ctx,'prison','ledger',x,y); pFlame(ctx,t,x+70,y-171,1,2.1,86); }
