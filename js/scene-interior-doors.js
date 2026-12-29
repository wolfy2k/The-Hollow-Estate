/* The Hollow Estate · js/scene-interior-doors.js
   Doors built into the estate's walls: a stone doorway with a real passage behind it, two leaves that stand closed (unexplored),
   ajar (visited) or swing open as the party leaves, and the same doorway seen at an angle in a side wall.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const INT_DOOR=new Map();
const INT_RIM=9;
function intDoorSeed(d){ return(d.id==null?5:d.id)%6; }
/** The picture of the leaves came after doors had been painted without it: they are painted again. */
function intLeavesCame(){ INT_DOOR.clear(); INT_SIDE.clear(); stillsAgain(); }
const intLeavesPic=()=>picOf('assets/door.webp',intLeavesCame);
/** Do the leaves turn on their hinges? Those of the estate do. */
const intHinged=()=>!mineOn()&&!prisonOn();
/** Baked doorway of size w×h: `frame` (passage + stone + sill) and `leaves` (closed timber), same canvas box; `rest`: the estate's
 *  whole doorway with its leaves ajar or open. LRU. */
function intDoorParts(w,h,seed){ const rock=mineOn(),bars=prisonOn(),key=(rock?'m':bars?'p':'')+w+'x'+h+':'+seed; let a=INT_DOOR.get(key);
 if(a){ INT_DOOR.delete(key); INT_DOOR.set(key,a); return a; }
 const S=1.5,P=INT_RIM+12,T=Math.ceil(INT_RIM*1.15+18),cw=w+P*2,ch=h+T+14,x=P+w/2,DF=T+h;
 const mk=()=>{ const c=document.createElement('canvas'); c.width=Math.ceil(cw*S); c.height=Math.ceil(ch*S);
  const g=c.getContext('2d'); g.scale(S,S); return{c,g}; };
 const f=mk(),l=mk();
 if(rock)mineDoorArt(f.g,l.g,x,T,w,h,DF,seed);
 else{ intPassage(f.g,x,T,w,h,DF); doorStones(f.g,x,T,w,h,DF,seed,INT_RIM); doorSillArt(f.g,x,w,DF,seed,INT_RIM);
  if(bars)prisonGate(l.g,x,T,w,h,DF); else doorLeaves(l.g,intLeavesPic(),x,T,w,h,DF);
  doorShade(l.g,x,T,w,h,DF); }
 a={frame:f.c,leaves:l.c,S,P,T,cw,ch,w,h,rest:{}}; INT_DOOR.set(key,a);
 if(INT_DOOR.size>18)INT_DOOR.delete(INT_DOOR.keys().next().value);
 return a; }
/** What stands behind an open door: the thickness of the wall, a worn floor and a far arch with a breath of cold light. */
function intPassage(g,x,y,w,h,DF){ const hw=w/2;
 g.save(); doorArch(g,x,hw,y,DF); g.clip();
 const bg=g.createLinearGradient(0,y,0,DF); bg.addColorStop(0,'#05070b'); bg.addColorStop(1,'#0c1017');
 g.fillStyle=bg; g.fillRect(x-hw,y,w,h);
 g.fillStyle='#1d2530'; g.beginPath(); g.moveTo(x-hw,DF); g.lineTo(x+hw,DF); g.lineTo(x+hw*.5,DF-h*.1); g.lineTo(x-hw*.5,DF-h*.1); g.fill();
 for(const sd of [-1,1]){ const jg=g.createLinearGradient(x+sd*hw,0,x+sd*hw*.5,0);
  jg.addColorStop(0,sd<0?'#3a4453':'#28303d'); jg.addColorStop(1,'#0e131b'); g.fillStyle=jg; // the reveal
  g.beginPath(); g.moveTo(x+sd*hw,y); g.lineTo(x+sd*hw*.5,y+h*.16); g.lineTo(x+sd*hw*.5,DF-h*.1); g.lineTo(x+sd*hw,DF); g.fill();
  g.strokeStyle='rgba(4,6,10,.7)'; g.lineWidth=1.1;
  for(let i=1;i<9;i++){ const a=i/9; g.beginPath(); g.moveTo(x+sd*hw,y+h*a); g.lineTo(x+sd*hw*.5,y+h*(.16+.74*a)); g.stroke(); } }
 doorArch(g,x,hw*.5,y+h*.14,DF-h*.1); g.fillStyle='#04060a'; g.fill();
 const cg=g.createRadialGradient(x,DF-h*.3,2,x,DF-h*.3,h*.34);
 cg.addColorStop(0,'rgba(120,160,205,.22)'); cg.addColorStop(1,'rgba(120,160,205,0)'); g.fillStyle=cg; g.fillRect(x-hw,y,w,h);
 g.restore(); }
/** Draw a doorway standing on (x,DF); open 0 closed … 1 wide open. */
function intDoorFlat(g,p,x,DF,open){ const ox=x-p.w/2-p.P,oy=DF-p.h-p.T;
 if(open>.01&&intHinged()){ const rests=open===.3||open===1;
  if(rests)g.drawImage(intDoorRest(p,open),ox,oy,p.cw,p.ch); else intDoorSwing(g,p,x,DF,open); return; }
 g.drawImage(p.frame,ox,oy,p.cw,p.ch);
 if(open<=.01){ g.drawImage(p.leaves,ox,oy,p.cw,p.ch); return; }
 const k=Math.cos(open*1.36),hw=p.w/2,S=p.S,half=(p.P+hw)*S,H=p.leaves.height;
 g.save(); intDoorShape(g,x,hw,DF-p.h,DF); g.clip();
 const ajar=open<.5; // ajar: only the right leaf has moved
 g.drawImage(p.leaves,p.P*S,0,hw*S,H,x-hw,oy,hw*(ajar?1:k),p.ch);
 const rw=hw*(ajar?Math.cos(open*2.2):k); g.drawImage(p.leaves,half,0,hw*S,H,x+hw-rw,oy,rw,p.ch);
 g.fillStyle=`rgba(3,4,8,${.5*open})`; if(!ajar)g.fillRect(x-hw,oy,hw*k,p.ch); g.fillRect(x+hw-rw,oy,rw,p.ch);
 g.fillStyle='rgba(255,206,140,.16)'; g.fillRect(x+hw-rw,oy,1.4,p.ch);
 g.restore(); }
/** The estate's leaves were painted for an eye this high and this far away, before an opening of W by H. */
const INT_LEAF={W:1.28,H:2.88,eye:1.9,far:8.5};
/** How far a leaf has turned (radians) when the door is `open` (0..1). The right one (side 1) leads. */
const intLeafTurn=(open,side)=>side>0?1.47*Math.min(1,(open/.92)**.8):1.4*Math.max(0,(open-.22)/.78)**.9;
/** One leaf turned into the passage: upright strips of the shut one, each as small as it is far, darker as they leave the light. */
function intLeaf(g,p,x,DF,side,turn){ const E=INT_LEAF,n=22,hw=p.w/2,k=p.w/E.W,c=Math.cos(turn),s=Math.sin(turn);
 const ey=DF-E.eye*p.h/E.H,oy=DF-p.h-p.T,mid=(p.P+hw)*p.S,sw=hw/n*p.S;
 const far=r=>E.far/(E.far+r/k*s),X=r=>x+side*(hw-r*c)*far(r); // r: how far from the hinge
 for(let i=0;i<n;i++){ const r=hw*i/n,a=X(r),b=X(r+hw/n),f=far(r+hw/n/2),l=Math.min(a,b)-.3,w=Math.abs(a-b)+.6,y=ey+(oy-ey)*f;
  g.drawImage(p.leaves,side>0?mid+(hw-r)*p.S-sw:mid-(hw-r)*p.S,0,sw,p.leaves.height,l,y,w,p.ch*f);
  g.fillStyle=`rgba(3,4,9,${s*((side>0?.2:.46)+.3*i/n)})`; g.fillRect(l,y,w,p.ch*f); }
 const e=X(hw),f=far(hw),y=ey+(DF-p.h-ey)*f; g.fillStyle='rgba(4,6,10,.9)'; g.fillRect(e-(side>0?1.2:.4),y,1.6,p.h*f); // its edge
 g.fillStyle=`rgba(255,206,140,${side>0?.24*s:.08*s})`; g.fillRect(e+(side>0?.4:-1.2),y,1,p.h*f); }
/** The estate's doorway with its leaves on the move. */
function intDoorSwing(g,p,x,DF,open){ g.drawImage(p.frame,x-p.w/2-p.P,DF-p.h-p.T,p.cw,p.ch); g.save();
 intDoorShape(g,x,p.w/2,DF-p.h,DF); g.clip(); for(const side of [-1,1])intLeaf(g,p,x,DF,side,intLeafTurn(open,side)); g.restore(); }
/** ...and at rest, ajar or wide open: painted once. */
function intDoorRest(p,open){ return p.rest[open]||(p.rest[open]=(()=>{ const c=document.createElement('canvas'),q=c.getContext('2d');
 c.width=p.frame.width; c.height=p.frame.height; q.scale(p.S,p.S); intDoorSwing(q,p,p.P+p.w/2,p.T+p.h,open); return c; })()); }
/* ---- angled doorways in the side walls ---- */
const INT_SIDE=new Map();
onCanvasesLost(()=>{ INT_DOOR.clear(); INT_SIDE.clear(); });
/** Map a flat picture (covering heights y0..y1 at the back wall) onto a side wall between depth scales s0..s1.
 *  Returns {c,x,y,w,h} in stage px, at rest. */
function* intOntoSide(flat,g,side,s0,s1,y0,y1,S){ const X=s=>g.C+((side<0?g.xL:g.xR)-g.C)*g.spr(s);
 const xa=X(s0),xb=X(s1),x=Math.min(xa,xb),w=Math.abs(xb-xa);
 const yT=Math.max(-70,g.Hz+(y0-g.Hz)*(y0<g.Hz?s1:s0)),yB=Math.min(VH+70,g.Hz+(y1-g.Hz)*s1);
 const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w*S)); c.height=Math.ceil((yB-yT)*S);
 const q=c.getContext('2d'),n=c.width;
 for(let i=0;i<n;i++){ if(i%60===59)yield; const px=x+(i+.5)/S,sp=(px-g.C)/((side<0?g.xL:g.xR)-g.C),s=1+(sp-1)/g.sig;
  let u=(1/s0-1/s)/(1/s0-1/s1); if(side<0)u=1-u; // the left wall runs away to the right
  const a=g.Hz+(y0-g.Hz)*s,b=g.Hz+(y1-g.Hz)*s;
  q.drawImage(flat,clamp(u,0,.9999)*(flat.width-1),0,1,flat.height,i,(a-yT)*S,1.35,(b-a)*S); }
 return{c,x,y:yT,w,h:yB-yT}; }
function intSideDoor(g,d,open,seed){ const side=d.kind==='back'?-1:1,o=Math.round(open*8)/8;
 const key=`${g.key}|${side}|${o}|${seed}|${d.w}x${d.h}|${d.front?1:0}${mineOn()?'m':prisonOn()?'p':''}`; let a=INT_SIDE.get(key);
 if(a)return a;
 const p=intDoorParts(d.w,d.h,seed),S=1.5,f=document.createElement('canvas');
 f.width=Math.ceil(p.cw*S); f.height=Math.ceil(p.ch*S); const q=f.getContext('2d'); q.scale(S,S);
 intDoorFlat(q,p,p.P+p.w/2,p.T+p.h,o);
 if(d.front)intFrontDoorSnow(q,p,p.P+p.w/2,p.T+p.h);
 const y1=g.J+p.ch-p.T-p.h; a=runSteps(intOntoSide(f,g,side,g.sa,g.sb,y1-p.ch,y1,1.5));
 if(INT_SIDE.size>14)INT_SIDE.clear();
 INT_SIDE.set(key,a); return a; }
/** The estate's front door, standing open: night, pines and moonlit snow beyond it, a drift blown over the sill. */
function intFrontDoorSnow(q,p,x,DF){ const hw=p.w/2,top=DF-p.h,h=p.h,gy=DF-h*.24;
 q.save(); intDoorShape(q,x,hw*.84,top+h*.05,DF); q.clip();
 intFade(q,x-hw,top,p.w,h,0,top,0,gy,[[0,'#0d1c38'],[.6,'#2a4a78'],[1,'#7f9cc2']]);
 for(let i=0;i<7;i++){ const px=x-hw+p.w*(i+.5)/7,ph=h*(.2+.22*extHash(i*3.7)),pw=p.w*.12; q.fillStyle=i%2?'#0b1626':'#13233a';
  for(let k=0;k<3;k++){ const y=gy-ph+ph*k*.28; intPoly(q,[[px,y],[px-pw*(.5+k*.3),y+ph*.44],[px+pw*(.5+k*.3),y+ph*.44]]); q.fill(); } }
 // two swells of snow: the far one lies over the feet of the pines, the near one is lighter
 for(const [y0,a,ph,c0,c1] of /** @type {[number,number,number,string,string][]} */([[gy-h*.03,.022,1,'#5d789c','#7b96b8'],
  [gy+h*.085,.03,3.6,'#8099b9','#b3c6dc']])){ const f=q.createLinearGradient(0,y0-h*a,0,DF); f.addColorStop(0,c0); f.addColorStop(1,c1);
  q.fillStyle=f; q.beginPath(); q.moveTo(x-hw,DF); for(let i=0;i<=16;i++){ const u=i/16;
   q.lineTo(x-hw+p.w*u,y0+h*a*(Math.sin(u*4.4+ph)+.35*Math.sin(u*11+ph))); } q.lineTo(x+hw,DF); q.fill(); }
 q.fillStyle='rgba(236,244,253,.85)'; for(let i=0;i<26;i++)q.fillRect(x-hw+extHash(i*5.1)*p.w,top+extHash(i*2.7)*h,1.6,1.6);
 q.restore(); q.fillStyle='rgba(206,221,238,.94)'; q.beginPath(); q.moveTo(x-hw-6,DF+8);
 q.quadraticCurveTo(x-hw*.2,DF-h*.09,x+hw*.5,DF-h*.045); q.quadraticCurveTo(x+hw,DF-2,x+hw+8,DF+8); q.fill(); }
/* ---- drawing and tapping ---- */
function intDoorOpen(d,r,s){ const tr=s.transit,by=tr&&(tr.arrived?tr.came:tr.door); // by: the one they walk through
 if(by&&by.id===d.id&&by.kind===d.kind)return Math.max(r&&r.visited?.3:0,clamp(tr.swing||0,0,1));
 if(d.kind==='back'||d.front)return 1; // you just came through it
 return r&&r.visited?.3:0; }
/** The doorways of the room on stage as they stand now: d the slot, r its room, open, hover, B its box on the screen. Lights
 *  them in the dark and offers them as taps. */
function intDoorsNow(s,g,P,st){ const live=!s.transit&&!EXP.combat,fight=!!EXP.combat,out=/** @type {any[]} */([]);
 s.doors=[]; s.doorLabelBottom=null; s.signBox=null;
 const recT=live?approachRecede(s):0;
 s.doorRec=reducedMotion()?recT:(s.doorRec||0)+(recT-(s.doorRec||0))*Math.min(1,.13);
 for(const d of intDoors(st.room,st.back)){ const r=d.id==null?null:EXP.map.rooms[d.id];
  const open=fight&&d.kind!=='back'?0:intDoorOpen(d,r,s),hover=live&&r&&s.hoverDoor===d.id,o={d,r,open,hover,B:null,seed:intDoorSeed(d)};
  out.push(o); const B=o.B=intDoorBox(g,o,P); if(!live||!r)continue;
  sceneLight(B.x,B.y+B.h*.5,Math.max(44,B.w*.9),B.h*.75,1);
  if(doorsLive(s)){ const tw=Math.max(d.kind==='back'?64:46,B.w+(d.kind==='wall'?14:6)),x0=clamp(B.x-tw/2,0,VW-tw);
   s.doors.push({id:d.id,x:x0,y:B.y-44,w:tw,h:B.h+54}); }
  if(d.kind==='wall')s.doorLabelBottom=Math.max(s.doorLabelBottom||0,B.y-16);
  if(d.kind==='back'&&PORTRAIT)s.doorLabelBottom=Math.max(s.doorLabelBottom||0,intBackSignY(g,d)+32); } // the object's name: under both
 return out; }
/** The live light of the doorways: under the leaves of the unexplored, all around the one pointed at. In the estate it goes out as
 *  the leaves begin to turn.
 *  lit(x,y): how much of a light there shows (where the floor's shading is under it already). */
function intDoorsGlow(ctx,t,doors,lit=null){ const gp=reducedMotion()?.5:.5+.5*Math.sin(t*2.1); ctx.save();
 const base=ctx.globalAlpha,shut=o=>o.hover||!intHinged()?1:clamp(1-o.open*8,0,1);
 for(const o of doors)if((o.r&&!o.r.visited||o.hover)&&shut(o)>0){ ctx.globalAlpha=(lit?lit(o.B.x,o.B.y+o.B.h):base)*shut(o);
  intDoorGlow(ctx,o.B,o.hover,gp*(EXP.combat?.4:1)); }
 ctx.restore(); }
/** Signs above the doors: over the furniture and the dimming, below the heroes. */
function intDoorSigns(ctx){ const s=scene(); if(s.transit||EXP.combat)return;
 const g=intGeo(),P=intPan(s),st=intStage(s),rec=clamp(Math.max(s.doorRec||0,freedRoom()),0,1);
 if(rec>.6)return; for(const d of intDoors(st.room,st.back)){ if(d.id==null)continue;
  const r=EXP.map.rooms[d.id],hover=s.hoverDoor===d.id; ctx.save(); ctx.textAlign='center';
  if(d.kind==='back')intBackSign(ctx,g,d,r,hover,1-rec*1.6);
  else{ const at=intDoorAt(d,P),sc=d.kind==='wall'?1:g.spr(1);
   const w=d.kind==='wall'?Math.min(Math.max(58,d.w+16),d.step-5):96; // signs never touch
   const top=d.kind==='wall'?g.J-d.h:g.Hz+(g.J-d.h-g.Hz)*g.sa;
   doorPlaque(ctx,r,doorSight(r),Math.min(at.x*sc,VW-w/2-3),top-9,w,hover,rec); }
  ctx.restore(); } }
/** Draw a doorway (o from intDoorsNow) at pan P. */
function intDoorDraw(ctx,g,o,P){ const {d,open,seed}=o;
 if(d.kind!=='wall'){ const [a,x,w]=intAngled(g,o,P); ctx.drawImage(a.c,x,a.y,w,a.h); return; }
 const p=intDoorParts(d.w,d.h,seed),x=d.x-P*g.wf; intDoorFlat(ctx,p,x,g.J,open); if(d.front&&open>.5)intFrontDoorSnow(ctx,p,x,g.J); }
/** A door of a side wall: its picture, and its left edge and width at pan P. */
function intAngled(g,{d,open,seed},P){ const side=d.kind==='back'?-1:1,a=intSideDoor(g,d,open,seed),m=intSideMap(g,P,side);
 return [a,a.x*m.a+m.b,a.w*m.a]; }
/** Where a doorway lies on the screen: x its middle, y its top. */
function intDoorBox(g,o,P){ const d=o.d; if(d.kind==='wall')return{x:d.x-P*g.wf,y:g.J-d.h,w:d.w,h:d.h,kind:d.kind};
 const [a,x,w]=intAngled(g,o,P); return{x:x+w/2,y:a.y+a.h*.1,w,h:a.h*.86,kind:d.kind}; }
const RAMP_SILL='0:255,184,96:1 1:255,150,60:0',RAMP_DOORWAY='0:255,196,110:1 1:255,170,80:0';
/** Unexplored: light under and between the leaves. Pointed at: the whole doorway warms. */
function intDoorGlow(ctx,B,hover,gp){ const DF=B.y+B.h,flat=B.kind==='wall'; ctx.save(); ctx.globalCompositeOperation='screen';
 if(flat){ ctx.fillStyle=`rgba(255,186,96,${.45+.2*gp})`;
  ctx.fillRect(B.x-.9,B.y+B.h*.3,1.8,B.h*.68); ctx.fillRect(B.x-B.w*.46,DF-2.6,B.w*.92,2.6); }
 softGlow(ctx,RAMP_SILL,B.x,DF+4,B.w*.8,B.w*.24,(hover?.5:.3)+.1*gp);
 if(hover){ ctx.beginPath(); ctx.rect(B.x-B.h*.62,B.y-B.h*.2,B.h*1.24,B.h*1.4); ctx.clip();
  softGlow(ctx,RAMP_DOORWAY,B.x,B.y+B.h*.5,B.h*.62,B.h*.62,.3); }
 ctx.restore(); if(!hover)return;
 if(flat){ intDoorShape(ctx,B.x,B.w/2+INT_RIM,B.y-INT_RIM,DF); ctx.strokeStyle='#ffd76a'; ctx.lineWidth=2.4; ctx.stroke(); } }
/** Top of the sign over the way back. */
function intBackSignY(g,d){ return Math.max(g.top+3,g.Hz+(g.J-d.h-g.Hz)*g.sb-(PORTRAIT?44:50)); }
/** "◀ Back" over the name of the room it leads to. */
function intBackSign(ctx,g,d,r,hover,a){ if(a<=.02)return;
 const names={entrance:Tx('Entrance'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:place().strong,rest:
   Tx('Rest'),boss:place().bossRoom,empty:Tx('Empty')};
 const n=names[r.type]||Tx('Room'),y=intBackSignY(g,d);
 ctx.globalAlpha*=clamp(a,0,1); ctx.font='700 13px Cinzel,serif'; const w1=ctx.measureText(`◀ ${Tx('Back')}`).width;
 ctx.font='700 11px Cinzel,serif'; const w=Math.max(w1,ctx.measureText(n).width)+16,x=Math.max(w/2+5,(14+g.xL)/2);
 tagPlate(ctx,x-w/2,y,w,36,hover);
 ctx.fillStyle=hover?'#fff':'#e8dcc0'; ctx.font='700 13px Cinzel,serif'; ctx.fillText(`◀ ${Tx('Back')}`,x,y+15);
 ctx.fillStyle=hover?'#ffe9b8':'#b9a67c'; ctx.font='700 11px Cinzel,serif'; ctx.fillText(n,x,y+29); }
