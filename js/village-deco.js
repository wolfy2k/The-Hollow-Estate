/* The Hollow Estate — Ještěd · js/village-deco.js
   Map village terrain: trampled paths (BFS from the gate), deterministic decoration (same layout = same decoration,
   never on a house or a path, regrown whenever a house moves), the forest edge and the road, painted once on a canvas.
   World units are CELLS. Grid cells sit at VMARGIN; the gate strip and road run along "u" (east on desktop, south in portrait).
   Cosmetic only: its own seeded RNG, never the game RNG.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const V_U0=10; // road coordinate where the gate strip ends
const vCampU=k=>V_U0+3+4*(k-1);
/** Road coordinates (u along the road, v across it) to world cells, and back. */
const vPt=(geo,u,v)=>geo.portrait?[v,u]:[u,v];
const vUV=(geo,x,y)=>geo.portrait?[y,x]:[x,y];
function villageHash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function villageRng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^a>>>15,1|a);
 t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const V_NB=[[1,0],[-1,0],[0,1],[0,-1]];
/** Trampled paths: breadth-first from the cells at the gate; every house sends one path from its door. */
function villagePaths(houses,portrait){
 const occ=new Set(),free=(x,y)=>x>=0&&y>=0&&x<VGRID&&y<VGRID&&!occ.has(x+','+y);
 for(const id in houses)for(let i=0;i<4;i++)occ.add((houses[id][0]+i%2)+','+(houses[id][1]+(i>>1)));
 let src=(portrait?[[3,7],[4,7]]:[[7,3],[7,4]]).filter(p=>free(p[0],p[1]));
 for(let n=0;!src.length&&n<VGRID*VGRID;n++){ const x=n%VGRID,y=(n/VGRID)|0;
 if(free(x,y)&&(!src.length||(portrait?y:x)>(portrait?src[0][1]:src[0][0])))src=[[x,y]]; }
 const par=new Map(),dist=new Map(),q=src.slice();
 src.forEach(p=>{ par.set(p+'',null); dist.set(p+'',0); });
 for(let i=0;i<q.length;i++){ const [x,y]=q[i],d=dist.get(x+','+y);
  for(const [dx,dy] of V_NB){ const k=(x+dx)+','+(y+dy); if(free(x+dx,y+dy)&&!par.has(k)){ par.set(k,x+','+y); dist.set(k,d+1);
 q.push([x+dx,y+dy]); } } }
 const cells=new Set(src.map(p=>p[0]+','+p[1])),edges=[],doors=[];
 for(const id in houses){ const [x,y]=houses[id];
  const ring=[[x,y+2],[x+1,y+2],[x-1,y],[x-1,y+1],[x+2,y],[x+2,y+1],[x,y-1],[x+1,y-1]].map(p=>p[0]+','+p[1]).filter(k=>dist.has(k));
  if(!ring.length)continue; let k=ring.reduce((a,b)=>dist.get(b)<dist.get(a)?b:a); doors.push(k);
  while(k&&!cells.has(k)){ cells.add(k); const p=par.get(k); if(p)edges.push([k,p]); k=p; } }
 doors.forEach(k=>cells.add(k));
 return {occ,cells,edges,doors,src}; }
/** Decoration items {t,x,y,...} in cell units (grid-local), by richness; fixed for a given layout. */
function villageDecor(houses,portrait,rich,seed){
 const P=villagePaths(houses,portrait),rnd=villageRng(villageHash(seed)),out=[],used=new Set(),lamps=[],cand=[];
 for(let y=0;y<VGRID;y++)for(let x=0;x<VGRID;x++){ const k=x+','+y; if(!P.occ.has(k)&&!P.cells.has(k))cand.push({x,y,k,r:rnd()}); }
 cand.sort((a,b)=>a.r-b.r);
 const near=(c,set)=>V_NB.some(([dx,dy])=>set.has((c.x+dx)+','+(c.y+dy)));
 const take=(n,ok,mk)=>{ let m=0; for(const c of cand){ if(m>=n)break; if(used.has(c.k)||!ok(c))continue; used.add(c.k); out.push(mk(c));
 m++; } };
 take(Math.min(6,1+(rich/3|0)),c=>near(c,P.cells)&&lamps.every(l=>Math.hypot(l.x-c.x,l.y-c.y)>=2.4),
  c=>{ const l={t:'lamp',x:c.x+.5,y:c.y+.55}; lamps.push(l); return l; });
 take(Math.min(10,rich/2|0),c=>P.occ.has(c.x+','+(c.y+1))||P.occ.has(c.x+','+(c.y-1)),c=>({t:'fence',x:c.x,y:c.y,h:true}));
 take(Math.min(16,3+rich),c=>!near(c,P.cells),c=>({t:'tree',x:c.x+.2+rnd()*.6,y:c.y+.55+rnd()*.35,s:.5+rnd()*.4,k:(rnd()*4)|0}));
 take(4,()=>true,c=>({t:'mound',x:c.x+.5,y:c.y+.6,s:.16+rnd()*.12}));
 return {items:out,paths:P}; }
/** How much open ground (1 = clearing, 0 = forest) a world point has: grid clearing, road corridor, camp and location spots. */
function vClear(geo,x,y){ const [u,v]=vUV(geo,x,y);
 let c=1-Math.hypot(Math.max(.6-x,x-9.4,0),Math.max(.6-y,y-9.4,0))/1.1;
 if(u>9&&u<geo.uEnd+1)c=Math.max(c,1-Math.max(0,Math.abs(v-5)-1.25)/.9);
 for(const s of geo.spots)c=Math.max(c,1-Math.max(0,Math.hypot(x-s[0],y-s[1])-s[2])/.9);
 return c; }
function vBrush(c,x,y,r,rgb,a){ const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(.6,`rgba(${rgb},${a*.65})`); g.addColorStop(1,`rgba(${rgb},0)`);
 c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); }
function vGlow(c,x,y,r,rgb,a){ c.globalCompositeOperation='lighter'; vBrush(c,x,y,r,rgb,a); c.globalCompositeOperation='source-over'; }
const V_TONES=['#12262c','#173038','#1b3841','#10222a'];
/** A snow-laden spruce standing at (x,y), about `s` cells tall. */
function vSpruce(c,x,y,s,tone){ const w=.4*s,h=1.1*s;
 c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x+.06*s,y,w*.95,w*.26,0,0,7); c.fill();
 c.fillStyle='#2a2018'; c.fillRect(x-.04*s,y-.16*s,.08*s,.18*s);
 for(let i=0;i<3;i++){ const t=i/3,by=y-.12*s-h*t*.6,tw=w*(1-t*.48),th=h*.5,ty=by-th;
  c.fillStyle=V_TONES[tone%4]; c.beginPath(); c.moveTo(x,ty); c.lineTo(x+tw,by); c.lineTo(x-tw,by); c.fill();
  c.fillStyle='rgba(212,225,240,.8)'; c.beginPath(); c.moveTo(x,ty); c.lineTo(x+tw*.62,ty+th*.55); c.lineTo(x+tw*.2,ty+th*.45);
  c.lineTo(x-tw*.15,ty+th*.62); c.lineTo(x-tw*.6,ty+th*.5); c.fill(); } }
function vLamp(c,x,y){ vGlow(c,x,y-.5,1.5,'255,176,86',.34); c.strokeStyle='#26262c'; c.lineWidth=.07; c.beginPath(); c.moveTo(x,y);
 c.lineTo(x,y-.62); c.stroke();
 c.fillStyle='#ffd48a'; c.fillRect(x-.08,y-.76,.16,.16); c.fillStyle='rgba(214,226,240,.9)'; c.fillRect(x-.1,y-.8,.2,.05); }
function vFence(c,x,y,h){ const a=h?[x+.05,y+.55,x+.95,y+.55]:[x+.5,y+.05,x+.5,y+.95];
 c.strokeStyle='#4d3b2a'; c.lineWidth=.05; c.lineCap='round';
 for(const o of [-.1,.08]){ c.beginPath(); c.moveTo(a[0]+(h?0:o),a[1]+(h?o:0)); c.lineTo(a[2]+(h?0:o),a[3]+(h?o:0)); c.stroke(); }
 for(let i=0;i<3;i++){ const px=a[0]+(a[2]-a[0])*i/2,py=a[1]+(a[3]-a[1])*i/2;
  c.fillStyle='#5a4631'; c.fillRect(px-.035,py-.17,.07,.22); c.fillStyle='rgba(214,226,240,.85)'; c.fillRect(px-.055,py-.2,.11,.045); } }
function vMound(c,x,y,s){ c.fillStyle='rgba(60,76,104,.28)'; c.beginPath(); c.ellipse(x+.04,y+.03,s*1.1,s*.4,0,0,7); c.fill();
 c.fillStyle='rgba(220,230,244,.5)'; c.beginPath(); c.ellipse(x,y,s*1.0,s*.36,0,0,7); c.fill(); }
/** Trampled snow along segments: soft dark stamps (wobbling a little), then a lighter packed core. */
function vTrail(c,lines,rnd,r,a){
 for(const [col,k,al] of [['66,80,112',1,a],['150,164,190',.5,a*.6]])
  for(const [p,q] of lines){ const n=Math.max(2,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/(.1*k+.04)));
   for(let i=0;i<=n;i++){ const t=i/n; vBrush(c,p[0]+(q[0]-p[0])*t+(rnd()-.5)*.07,p[1]+(q[1]-p[1])*t+(rnd()-.5)*.07,r*k,col,al); } } }
/** Paths on the grid and from the gate into the road; the road itself with ruts. */
function vDrawPaths(c,geo,P,rnd){
 const pt=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 const g=geo.portrait?[5,9.9]:[9.9,5];
 vTrail(c,[...P.edges.map(e=>[pt(e[0]),pt(e[1])]),...P.src.map(s=>[pt(s+''),g])],rnd,.42,.3);
 P.doors.forEach(k=>{ const [x,y]=pt(k); vBrush(c,x,y,.55,'82,96,126',.3); });
 const a=vPt(geo,9.8,5),b=vPt(geo,geo.uEnd,5);
 vTrail(c,[[a,b]],rnd,.78,.22);
 c.lineCap='round'; c.strokeStyle='rgba(50,60,84,.4)'; c.lineWidth=.05;
 for(const o of [-.2,.2]){ const ra=vPt(geo,9.8,5+o),rb=vPt(geo,geo.uEnd,5+o);
  c.beginPath(); c.moveTo(ra[0],ra[1]); c.lineTo(rb[0],rb[1]); c.stroke(); } }
/** Everything painted once: ground, snow clearing, forest, paths, decoration, light pools. */
function villageDrawTerrain(cv,geo,V){
 const sc=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2.4e7/(geo.W*geo.H)));
 cv.width=Math.round(geo.W*sc); cv.height=Math.round(geo.H*sc); cv.style.width=geo.W+'px'; cv.style.height=geo.H+'px';
 const c=cv.getContext('2d'),rnd=villageRng(villageHash('terrain'+geo.portrait));
 c.scale(sc*geo.cs,sc*geo.cs);
 const g=c.createLinearGradient(0,0,geo.WC,geo.HC); g.addColorStop(0,'#16202f'); g.addColorStop(1,'#0f1824'); c.fillStyle=g;
 c.fillRect(0,0,geo.WC,geo.HC);
 for(let y=0;y<geo.HC;y+=.5)for(let x=0;x<geo.WC;x+=.5){ const cl=vClear(geo,x+rnd()*.3,y+rnd()*.3);
  if(cl>.2)vBrush(c,x+rnd()*.4,y+rnd()*.4,.85,'160,180,208',.3*cl); }
 for(let i=0;i<geo.WC*geo.HC*.7;i++){ const x=rnd()*geo.WC,y=rnd()*geo.HC;
  if(vClear(geo,x,y)>.55)vBrush(c,x,y,.2+rnd()*.5,rnd()<.6?'214,226,242':'104,122,150',.1+rnd()*.1); }
 vDrawPaths(c,geo,V.deco.paths,rnd);
 const trees=[]; for(let y=.2;y<geo.HC+.4;y+=.62)for(let x=.2;x<geo.WC+.4;x+=.62){ const px=x+rnd()*.5,py=y+rnd()*.5,cl=vClear(geo,px,py);
  if(cl<.1||(cl<.32&&rnd()<.45))trees.push({x:px,y:py,s:(cl<.1?.8:.5)+rnd()*.5,k:(rnd()*4)|0}); }
 const items=V.deco.items.map(d=>({...d,x:d.x+VMARGIN,y:d.y+VMARGIN}));
 [...trees.map(t=>({t:'tree',...t})),...items].sort((a,b)=>a.y-b.y).forEach(d=>{
  if(d.t==='tree')vSpruce(c,d.x,d.y,d.s,d.k); else if(d.t==='lamp')vLamp(c,d.x,d.y);
  else if(d.t==='fence')vFence(c,d.x,d.y,d.h); else vMound(c,d.x,d.y,d.s); });
 for(const s of geo.glows)vGlow(c,s[0],s[1],s[2],s[3],s[4]);
 for(const id in V.houses)vGlow(c,VMARGIN+V.houses[id][0]+1,VMARGIN+V.houses[id][1]+1.5,1.9,'255,176,88',.2);
 const fg=geo.portrait?c.createLinearGradient(0,geo.HC-4,0,geo.HC):c.createLinearGradient(geo.WC-4,0,geo.WC,0);
 fg.addColorStop(0,'rgba(8,12,18,0)'); fg.addColorStop(1,'rgba(8,12,18,.96)'); c.fillStyle=fg; c.fillRect(0,0,geo.WC,geo.HC); }
