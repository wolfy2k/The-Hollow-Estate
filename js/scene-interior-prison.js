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
const PRISON_PIECES=()=>({cell:prisonCell,guestcell:prisonGuestCell,opencell:prisonOpenCell,keyboard:prisonKeys,warrants:prisonWarrants});
const PRISON_FLOOR_PIECES=()=>({straw:prisonStraw,ballchain:prisonBall,bench:prisonBench});

/* ---- cells ---- */
/** The hole of a cell in the wall: dressed stones round it, dark within, a sleeping shelf on two chains, straw. Returns its box. */
function prisonNiche(q,g,it,pal,light=0){ const H=g.J-g.T,w=it.w*1.02,h=g.U*.6,x=it.x,y=H-h,c=pal.stone,n=6,b=w*.11;
 for(let i=0;i<n;i++)for(const s of [-1,1]){ const v=extHash(it.seed+i*3.7+s),bw=b*(i%2?1.35:1); // jambs, long and short stones
  q.beginPath(); q.rect(s<0?x-w/2-bw:x+w/2,y+h*i/n,bw,h/n); intInk(q,intMix(c,.92+.34*v),1.6); }
 q.beginPath(); q.rect(x-w/2-b*1.7,y-h*.11,w+b*3.4,h*.11); intInk(q,intMix(c,1.18),2); // one long lintel
 q.fillStyle='rgba(235,242,250,.18)'; q.fillRect(x-w/2-b*1.6,y-h*.105,w+b*3.2,1.6);
 q.save(); q.beginPath(); q.rect(x-w/2,y,w,h); q.clip(); q.fillStyle='#05070a'; q.fillRect(x-w/2,y,w,h);
 intFade(q,x-w/2,y+h*.8,w,h*.2+2,0,y+h*.8,0,H,[[0,intMix(c,.16)],[1,intMix(c,.5)]]);
 if(light){ const r=h*.8,f=q.createRadialGradient(x+w*.26,y+h*.62,2,x+w*.26,y+h*.62,r);
  f.addColorStop(0,`rgba(255,186,104,${light})`); f.addColorStop(1,'rgba(255,150,70,0)'); q.fillStyle=f; q.fillRect(x-w/2,y,w,h); }
 const sy=y+h*.7; q.strokeStyle='#4c5563'; q.lineWidth=1.6; q.beginPath(); // the shelf
 for(const f of [-.42,.02]){ q.moveTo(x+w*f,sy); q.lineTo(x+w*(f-.05),sy-h*.2); } q.stroke();
 q.beginPath(); q.rect(x-w*.5,sy,w*.6,h*.045); intInk(q,intMix([92,68,48],.55+light*.6),1.3);
 q.strokeStyle='rgba(170,142,84,.55)'; q.lineWidth=1.3; q.beginPath();
 for(let i=0;i<34;i++){ const a=x-w*.5+extHash(it.seed+i*2.3)*w,b2=H-2-extHash(i*4.1+it.seed)*h*.05;
  q.moveTo(a,b2); q.lineTo(a+(extHash(i*7.7)-.5)*20,b2-extHash(i*1.9)*5); } q.stroke();
 q.restore(); return {x,y,w,h,H}; }
const prisonBarsN=B=>Math.max(4,Math.round(B.w/15)); // spaces between the uprights of a cell
/** Bars before a cell: uprights, two flat rails, and a gate with its lock. from/to = the share of the width they cover. */
function prisonBars(q,B,from=0,to=1,lock=true){ const {x,y,w,h,H}=B,n=prisonBarsN(B),x0=x-w/2+w*from,W=w*(to-from),up=[];
 for(let i=0;i<=n;i++){ const f=i/n; if(f*w<W-1||i===n)up.push([[x0+Math.min(W,f*w),y],[x0+Math.min(W,f*w),H]]); }
 intBars(q,up,3.6,'#3f4856'); for(const f of [.2,.62])intBars(q,[[[x0,y+h*f],[x0+W,y+h*f]]],5.4,'#4a5463');
 for(const f of [.2,.62])for(const p of up){ q.beginPath(); q.arc(p[0][0],y+h*f,1.7,0,6.283); q.fillStyle='#8c97a7'; q.fill(); }
 if(!lock)return; const lx=x+w*.12,ly=y+h*.55,s=Math.max(9,w*.17); q.beginPath(); q.rect(lx,ly,s,s*1.25); intInk(q,'#5d6878',1.8);
 q.fillStyle='rgba(235,242,250,.35)'; q.fillRect(lx+1,ly+1,s-2,1.4); q.fillStyle='#07090d'; q.beginPath();
 q.arc(lx+s/2,ly+s*.5,s*.15,0,6.283); q.rect(lx+s*.43,ly+s*.5,s*.14,s*.4); q.fill(); }
/** The number over a cell door, on an enamel plate. */
function prisonNumber(q,B,n){ const s=Math.max(15,B.w*.24),y=B.y-B.h*.055; q.beginPath(); q.rect(B.x-s/2,y-s*.32,s,s*.64);
 intInk(q,'#c9c2ae',1.4);
 q.fillStyle='#1c1a17'; q.font=`700 ${Math.round(s*.48)}px Cinzel,serif`; q.textAlign='center'; q.textBaseline='middle';
 q.fillText(['I','II','III','IV','V','VI','VII','VIII','IX','XI'][n%10],B.x,y+.5); }
/** Somebody's bones on the shelf, or two pale eyes at the back, or nobody. */
function prisonInmate(q,B,seed){ const v=extHash(seed*2.9),{x,y,w,h}=B; if(v>.72)return;
 if(v<.34){ const X=x-w*.18,Y=y+h*.68,r=w*.085,bone=intMix([176,168,146],.62); // sitting, long dead
  intBars(q,[[[X,Y-r*4],[X+r*.4,Y-r*.6]],[[X-r*1.1,Y-r*3.4],[X+r*1.3,Y-r*3.2]],[[X+r*1.2,Y-r*3.2],[X+r*2,Y-r*1.2]],
   [[X+r*.4,Y-r*.5],[X+r*2.6,Y-r*.5],[X+r*2.8,Y+r*2.4]]],2.6,bone);
  for(let i=0;i<3;i++){ q.strokeStyle=bone; q.lineWidth=1.3; q.beginPath(); q.ellipse(X+r*.1,Y-r*(2.8-i*.7),r*.95,r*.3,0,0,Math.PI);
   q.stroke(); }
  q.beginPath(); q.arc(X+r*.35,Y-r*5,r*.95,0,6.283); intInk(q,bone,1.4); q.fillStyle='#07090d';
  for(const s of [-.3,.45]){ q.beginPath(); q.arc(X+r*(.35+s),Y-r*5,r*.24,0,6.283); q.fill(); } return; }
 if(v<.52){ q.fillStyle='rgba(196,226,240,.75)'; for(const s of [-1,1]){ q.beginPath();
   q.ellipse(x+w*.16+s*w*.05,y+h*.42,2.1,1.3,s*.3,0,6.283); q.fill(); } return; }
 q.strokeStyle='rgba(200,208,218,.34)'; q.lineWidth=1.3; q.beginPath(); // days, counted in fives
 for(let i=0;i<14;i++){ const a=x-w*.34+i*w*.045,b=y+h*.3; if(i%5===4){ q.moveTo(a,b+2); q.lineTo(a-w*.19,b+h*.09); }
  else{ q.moveTo(a,b); q.lineTo(a-1,b+h*.1); } } q.stroke(); }
/** Which cell of the last room holds the one the party came for: the piece of wall in plain view, between the party and the key rack. */
function prisonGuestSlot(out,W){ const at=W*(PORTRAIT?.5:.53),big=out.filter(o=>o.big);
 if(big.length)big.reduce((a,b)=>Math.abs(b.x-at)<Math.abs(a.x-at)?b:a).kind='guestcell'; }
function prisonCell(q,g,it,_o,pal){ const B=prisonNiche(q,g,it,pal); prisonInmate(q,B,it.seed); prisonBars(q,B);
 prisonNumber(q,B,it.seed); }
/** A cell whose gate stands open against the wall. */
function prisonOpenCell(q,g,it,_o,pal){ const B=prisonNiche(q,g,it,pal,.06); prisonInmate(q,B,9); prisonBars(q,B,0,.3,false);
 prisonNumber(q,B,it.seed+4);
 const x=B.x+B.w/2,d=B.w*.26; intBars(q,[[[x,B.y],[x+d,B.y+B.h*.05],[x+d,B.H+4],[x,B.H]],
  ...[.33,.66].map(f=>[[x+d*f,B.y+B.h*.05*f],[x+d*f,B.H+4*f]]),
  [[x,B.y+B.h*.6],[x+d,B.y+B.h*.63]]],3.2,'#4a5463'); }
const PRISON_CANDLE=.62; // the light in the last cell
/** The last cell: a candle burns in it, and the one the party came for stands at the bars. out.guest: what it takes to paint it
 *  again in parts when it is opened (js/scene-freed.js). */
function prisonGuestCell(q,g,it0,out,pal){ const it={...it0,w:it0.w*1.12},B=prisonNiche(q,g,it,pal,PRISON_CANDLE),{x,y,w,h}=B;
 out.guest={it,pal,B}; out.flames.push({x:g.xL+x+w*.3,y:g.T+y+h*.67,k:.8*h/150,r:88});
 prisonGuest(q,B); prisonBars(q,B); prisonGuestHands(q,B); prisonNumber(q,B,9); }
/** The one the party came for: rags, ragged hair, two eyes in the light of the candle. */
function prisonGuest(q,{x,w,h,H}){ const k=h/150,X=x-w*.1; q.save(); q.translate(X,H-2); q.scale(k,k);
 const rim='rgba(255,206,140,.75)',cloth=q.createLinearGradient(-24,0,24,0); cloth.addColorStop(0,'#1d1b20');
  cloth.addColorStop(1,'#54453a');
 q.beginPath(); q.moveTo(-19,0); q.quadraticCurveTo(-24,-46,-15,-78); q.quadraticCurveTo(0,-90,15,-78); q.quadraticCurveTo(25,-44,20,0);
  q.closePath();
 intInk(q,cloth,2); q.strokeStyle=rim; q.lineWidth=1.6; q.beginPath(); q.moveTo(15,-77); q.quadraticCurveTo(24,-44,19,-2); q.stroke();
 q.strokeStyle='rgba(8,6,8,.6)'; q.lineWidth=1.4; q.beginPath(); for(const a of [-9,0,8]){ q.moveTo(a*.7,-66);
  q.quadraticCurveTo(a*1.4,-34,a*1.2,-3); } q.stroke();
 q.beginPath(); q.ellipse(0,-94,9.5,11.5,0,0,6.283); const f=q.createLinearGradient(-9,0,10,0); f.addColorStop(0,'#4a3a32');
  f.addColorStop(1,'#d9aa7c');
 intInk(q,f,1.8); q.beginPath(); q.moveTo(-11,-92); q.quadraticCurveTo(-12,-110,1,-108); q.quadraticCurveTo(12,-108,11,-95); // ragged hair
 q.quadraticCurveTo(5,-102,-3,-100); q.quadraticCurveTo(-8,-97,-8,-84); q.closePath(); intInk(q,'#241a16',1.4);
 q.fillStyle='#120c0a'; for(const s of [-3,4]){ q.beginPath(); q.ellipse(s,-94,1.5,1.1,0,0,6.283); q.fill(); }
 for(const s of [-1,1]){ q.strokeStyle=INT_INK; q.lineWidth=9; q.lineCap='round'; q.beginPath(); q.moveTo(s*13,-72); q.lineTo(s*21,-58);
  q.lineTo(s*17,-70); q.stroke();
  q.strokeStyle='#3d332f'; q.lineWidth=6.4; q.stroke(); } q.restore(); }
/** His hands on the bars. */
function prisonGuestHands(q,{x,w,h,H}){ const k=h/150,X=x-w*.1;
 for(const s of [-1,1]){ q.beginPath(); q.ellipse(X+s*17*k,H-73*k,4.4*k,5.2*k,0,0,6.283); intInk(q,s>0?'#dcae80':'#a87f5e',1.5);
  q.strokeStyle='rgba(20,10,6,.7)'; q.lineWidth=1; q.beginPath(); for(const d of [-2,.4,2.6]){ q.moveTo(X+(s*17-4)*k,H-(73+d)*k);
   q.lineTo(X+(s*17+4)*k,H-(73+d)*k); } q.stroke(); } }

/* ---- walls ---- */
/** A board of keys, a hook to each cell; some hooks are bare. */
function prisonKeys(q,g,it){ const w=Math.min(it.w*.82,g.U*.34),h=w*.72,x=it.x,y=g.J-g.T-g.U*.62,n=5; q.fillStyle='rgba(2,3,6,.5)';
 q.fillRect(x-w/2+5,y+6,w,h);
 pBoard(q,x-w/2,y,w,h,[86,60,40],it.seed%9+1,false,2); q.strokeStyle='rgba(206,166,92,.5)'; q.lineWidth=1.3;
  q.strokeRect(x-w/2+4,y+4,w-8,h-8);
 for(let j=0;j<2;j++)for(let i=0;i<n;i++){ const X=x-w/2+w*(i+.75)/(n+.5),Y=y+h*(.16+j*.43),l=h*.27,v=extHash(it.seed+i*3.1+j*7);
  q.fillStyle='#d8c9a4';
  q.fillRect(X-2.5,Y-5,5,3); q.fillStyle='#12151b'; q.beginPath(); q.arc(X,Y,1.7,0,6.283); q.fill(); if(v<.26)continue;
   const c=v>.6?'#c39a52':'#8f9aaa';
  for(const [lw,s] of /** @type {[number,string][]} */([[4.2,INT_INK],[2,c]])){ q.strokeStyle=s; q.lineWidth=lw; q.beginPath();
   q.arc(X,Y+l*.2,l*.2,0,6.283);
   q.moveTo(X,Y+l*.4); q.lineTo(X,Y+l); q.moveTo(X,Y+l*.8); q.lineTo(X+l*.24,Y+l*.8); q.moveTo(X,Y+l); q.lineTo(X+l*.24,Y+l); q.stroke();
    } } }
/** Warrants nailed up one over another, a seal on some. */
function prisonWarrants(q,g,it){ const w=it.w*.84,x=it.x,y=g.J-g.T-g.U*.68;
 for(let i=0;i<5;i++){ const v=extHash(it.seed+i*4.3),pw=w*(.34+.1*v),ph=pw*1.36,X=x-w/2+pw/2+(w-pw)*extHash(it.seed*1.7+i*2.9);
  const Y=y+g.U*(.02+.045*i);
  q.save(); q.translate(X,Y); q.rotate((v-.5)*.22); q.fillStyle='rgba(2,3,6,.5)'; q.fillRect(-pw/2+3,4,pw,ph);
  intPoly(q,[[-pw/2,0],[pw/2,1],[pw/2-1,ph*.94],[pw*.2,ph],[-pw/2+1,ph*.96]]); intInk(q,intMix([188,172,136],.62+.3*v),1.4);
  q.fillStyle='rgba(40,28,18,.72)'; q.fillRect(-pw*.3,ph*.12,pw*.6,2.6);
   for(let j=0;j<6;j++)q.fillRect(-pw*.38,ph*(.26+j*.085),pw*(.5+.26*extHash(j+i*3)),1.1);
  if(v>.4){ q.beginPath(); q.arc(pw*.24,ph*.84,pw*.1,0,6.283); intInk(q,'#7c2328',1.2); }
  q.fillStyle='#2a3039'; q.beginPath(); q.arc(0,4,1.9,0,6.283); q.fill(); q.restore(); } }

/* ---- on the floor ---- */
function prisonStraw(q,x,y,k,sd){ intShadow(q,x,y,66*k);
 for(let i=0;i<120;i++){ const u=extHash(sd+i*2.7)-.5,a=x+u*118*k,h=(1-4*u*u)*17*k,b=y-extHash(i*3.9+sd)*h;
  q.strokeStyle=['#8d7440','#b0935a','#5e4c2a','#d0b478'][i%4]; q.lineWidth=1.5; q.beginPath(); q.moveTo(a,b);
  q.quadraticCurveTo(a+8*k,b-4*k,a+(extHash(i*5.3)-.5)*46*k,b-(extHash(i*1.7)-.25)*11*k); q.stroke(); } }
/** An iron ball, its chain, and the shackle nobody is in. */
function prisonBall(q,x,y,k){ intShadow(q,x,y,52*k); const r=15*k,f=q.createRadialGradient(x-20*k-r*.4,y-r*1.4,1,x-20*k,y-r,r*1.1);
 f.addColorStop(0,'#8791a0');
 f.addColorStop(.4,'#3b434f'); f.addColorStop(1,'#101318'); q.beginPath(); q.arc(x-20*k,y-r,r,0,6.283); intInk(q,f,1.8);
 for(let i=0;i<9;i++){ q.beginPath(); q.ellipse(x-4*k+i*6*k,y-3*k-Math.sin(i*.9)*2.4*k,4.4*k,i%2?1.5*k:2.8*k,.2,0,6.283);
  q.strokeStyle=INT_INK; q.lineWidth=3.2*k; q.stroke(); q.strokeStyle='#737e8e'; q.lineWidth=1.4*k; q.stroke(); }
 q.beginPath(); q.arc(x+57*k,y-8*k,8*k,.6,5.9); q.strokeStyle=INT_INK; q.lineWidth=6*k; q.stroke(); q.strokeStyle='#68727f';
  q.lineWidth=3.4*k; q.stroke(); }
function prisonBench(q,x,y,k){ const oak=[96,68,46]; intShadow(q,x,y,72*k); q.save(); q.translate(x,y); q.scale(k,k);
 for(const a of [-46,40])pBoard(q,a,-32,8,32,oak,a+60,true,1.7); pBoard(q,-60,-40,120,9,oak,4,false,1.8);
 // a tin cup
 q.beginPath(); q.rect(-34,-53,13,13); intInk(q,'#7c8593',1.4); q.beginPath(); q.arc(-20,-47,4,-1.5,1.5); q.strokeStyle='#5d6675';
  q.lineWidth=2; q.stroke();
 q.beginPath(); q.ellipse(16,-43,13,3.4,0,0,6.283); intInk(q,'#8a7a5c',1.4); q.restore(); }

/* ---- doors ---- */
/** The leaves of a prison door: a barred gate on a lock rail, sheet iron below (doorShade lays the same shadow over it). */
function prisonGate(l,x,T,w,h,DF){ const hw=w/2,py=DF-h*.3; l.save(); intDoorShape(l,x,hw,T,DF); l.clip();
 const f=l.createLinearGradient(x-hw,0,x+hw,0); f.addColorStop(0,'#525c6b'); f.addColorStop(.5,'#39414d'); f.addColorStop(1,'#1b2028');
 l.fillStyle='rgba(4,6,10,.42)'; l.fillRect(x-hw,T,w,h); l.fillStyle=f; l.fillRect(x-hw,py,w,DF-py); l.strokeStyle=INT_INK; l.lineWidth=1.8;
 for(const s of [-1,1])l.strokeRect(s<0?x-hw+3:x+2,py+3,hw-5,DF-py-6);
 for(const s of [-1,1])for(let i=0;i<4;i++)for(const b of [py+7,DF-8]){ l.fillStyle='#8c97a7'; l.beginPath();
  l.arc(x+s*hw*(.14+.24*i),b,1.5,0,6.283); l.fill(); }
 const n=Math.max(2,Math.round(hw/11)); for(const s of [-1,1])for(let i=0;i<=n;i++){ const X=x+s*(2+(hw-4)*i/n);
  intBars(l,[[[X,T-4],[X,py]]],3.4,'#4a5463'); }
 for(const y of [T+h*.24,py-3])intBars(l,[[[x-hw,y],[x+hw,y]]],5,'#596475');
 const s=Math.max(8,w*.13); l.beginPath(); l.rect(x+3,DF-h*.46,s,s*1.3); intInk(l,'#7a8696',1.7); l.fillStyle='#07090d'; l.beginPath();
 l.arc(x+3+s/2,DF-h*.46+s*.5,s*.16,0,6.283); l.rect(x+3+s*.43,DF-h*.46+s*.5,s*.14,s*.45); l.fill(); l.restore(); }

/* ---- what stands in its rooms ---- */
/** The stocks: a beam with three holes between two posts, a stool behind it, a frozen turnip that missed. */
function propStocks(ctx,t,x,y){ roomPropBake(ctx,'stocks',270,190,x,y,g=>{ const oak=[98,70,46]; g.fillStyle='rgba(2,3,6,.6)';
 g.beginPath(); g.ellipse(2,4,120,10,0,0,6.283); g.fill();
  for(const s of [-1,1]){ pBoard(g,s*88-9,-168,18,170,oak,s+4,true,2.2); intPoly(g,[[s*88-12,-168],[s*88,-182],[s*88+12,-168]]);
   intInk(g,intMix(oak,1.1),2);
   g.save(); g.translate(s*88,-30); g.rotate(s*.55); pBoard(g,-6,0,12,38,intShade(oak,.8),s+8,true,1.8); g.restore(); }
  pBoard(g,-82,-118,164,30,oak,11,false,2.2); pBoard(g,-82,-87,164,30,intShade(oak,.9),13,false,2.2);
  for(const [a,r] of [[-52,9],[0,17],[52,9]]){ g.beginPath(); g.arc(a,-87.5,r,0,6.283); intInk(g,'#07090d',2.2);
   g.strokeStyle='rgba(255,214,160,.3)'; g.lineWidth=1.4;
   g.beginPath(); g.arc(a,-87.5,r+2,2.6,4.4); g.stroke(); }
  for(const s of [-1,1]){ g.fillStyle='#49525f'; g.fillRect(s*74-5,-121,10,68); g.strokeStyle=INT_INK; g.lineWidth=1.6;
   g.strokeRect(s*74-5,-121,10,68); }
  g.beginPath(); g.rect(70,-98,14,17); intInk(g,'#7a8696',1.8); g.beginPath(); g.arc(77,-98,6,Math.PI,0); g.strokeStyle='#aeb8c6';
   g.lineWidth=2.6; g.stroke();
  prisonStraw(g,6,4,1,5); g.beginPath(); g.arc(-40,-6,7,0,6.283); intInk(g,'#b7a7a0',1.5); sumSnow(g,-60,40,-120,5,3); });
   propDust(ctx,t,x,y-60,90,90,2); }
/** The gaoler's desk: a tall sloping one, his ledger open on it, a candle, a stamp. */
function propLedger(ctx,t,x,y){ roomPropBake(ctx,'ledger',240,200,x,y,g=>{ const oak=[92,62,42]; g.fillStyle='rgba(2,3,6,.6)';
 g.beginPath(); g.ellipse(2,4,104,9,0,0,6.283); g.fill();
  for(const a of [-74,60])pBoard(g,a,-96,14,98,oak,a+90,true,2); pBoard(g,-66,-34,132,10,intShade(oak,.8),6,false,1.8);
   pBoard(g,-80,-112,160,24,oak,9,false,2.2);
  for(const a of [-40,26]){ g.strokeStyle='rgba(8,5,3,.8)'; g.lineWidth=1.6; g.strokeRect(a-24,-107,56,14); g.beginPath();
   g.arc(a+4,-100,2.6,0,6.283); intInk(g,'#c19a52',1); }
  intPoly(g,[[-88,-112],[88,-112],[74,-138],[-74,-138]]); intInk(g,intMix(oak,.95),2);
  for(const s of [-1,1]){ g.beginPath(); g.moveTo(0,-118); g.quadraticCurveTo(s*24,-128,s*52,-117); g.lineTo(s*46,-142);
   g.quadraticCurveTo(s*22,-152,0,-141); g.closePath();
   sumLit(g,-50,-150,50,-114,['#f0e4c2','#c4b48c','#7c6e50'],.8); g.strokeStyle='rgba(50,34,22,.6)'; g.lineWidth=1.1; g.beginPath();
   for(let i=0;i<5;i++){ g.moveTo(s*7,-123-i*4); g.quadraticCurveTo(s*24,-131-i*4,s*(44-i),-122-i*4); } g.stroke(); }
  g.beginPath(); g.moveTo(3,-118); g.lineTo(7,-104); g.lineTo(11,-108); g.lineTo(9,-120); intInk(g,'#8a2a2e',1); g.beginPath();
   g.rect(-72,-134,9,14); intInk(g,'#6b4630',1.4);
  g.beginPath(); g.ellipse(66,-130,9,3,0,0,6.283); intInk(g,'#8f9aa8',1.4); pCandle(g,66,-131,7,24,4);
  for(let i=0;i<4;i++){ const c=[[84,42,44],[46,60,72],[86,72,42],[50,70,52]][i];
   g.beginPath(); g.rect(-50+i*3,-41-i*7,54-i*4,7); intInk(g,intMix(c,.95),1.3); } });
 pFlame(ctx,t,x+66,y-158,1,2.1,86); }
