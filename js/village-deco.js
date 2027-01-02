/* The Hollow Estate · js/village-deco.js
   Map village hybrid terrain: seamless hand-painted watercolor snow tile (assets/v-snow.webp) matched to house snow
   skirts, crisp scalloped watercolor snowdrifts, carved snow-rimmed mud & cobble lanes, smooth offscreen nocturnal
   forest canopy shadow mask, and warm amber snow lighting, painted once on a cached canvas.
   Cosmetic only: its own seeded RNG, never the game RNG.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const V_U0=VSIDE+.3; // road coordinate where the gate strip ends
const V_CAMPGAP=VSTYLE.campGap; // cells between two camps
/** The campfire beside the Road Gate [u, v]: on the snow by the road (north of it; west in portrait), short of Camp 1. */
const V_FIRE=[V_U0+1.2,VMID-1.15];
const vCampU=k=>V_U0+VSTYLE.campStart+V_CAMPGAP*(k-1);
/** Mountain-road meander past the gate (0 at the gate threshold so it meets the arch flush), swinging aside for the places. */
const vRoadWave=u=>u<=V_U0+.1?0:Math.min(1,(u-V_U0-.1)/1.8)*(Math.sin((u-V_U0)*.58)*.22+Math.sin((u-V_U0)*1.29)*.07+vRoadSwing(u));
/** Road coordinates (u along the road, v across it) to world cells, and back. */
const vPt=(geo,u,v)=>geo.portrait?[v,u]:[u,v];
const vUV=(geo,x,y)=>geo.portrait?[y,x]:[x,y];
function villageHash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function villageRng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^a>>>15,1|a);
 t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const V_NB=[[1,0],[-1,0],[0,1],[0,-1]];
const V_NB8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
/** Gate-side border cells where the lanes leave the grid for the Road Gate (the root of the lane network). */
function vPathSrc(free,portrait){
 const hh=VGRID/2; let src=(portrait?[[hh-1,VGRID-1],[hh,VGRID-1]]:[[VGRID-1,hh-1],[VGRID-1,hh]]).filter(p=>free(p[0],p[1]));
 if(!src.length){ const edge=[];
  for(let i=0;i<VGRID;i++){ const p=portrait?[i,VGRID-1]:[VGRID-1,i]; if(free(p[0],p[1]))edge.push(p); }
  edge.sort((a,b)=>Math.abs((portrait?a[0]:a[1])-(VGRID-1)/2)-Math.abs((portrait?b[0]:b[1])-(VGRID-1)/2));
  if(edge.length)src=edge.slice(0,2); }
 if(!src.length){ let best=null,bv=-1;
  for(let y=0;y<VGRID;y++)for(let x=0;x<VGRID;x++)if(free(x,y)){ const v=portrait?y:x; if(v>bv){bv=v;best=[x,y];} }
  if(best)src=[best]; }
 return src; }
/** Cheapest lane from a house's door cells (`starts`, each with its own start cost) to the lane network `net`: Dijkstra over
 *  free cells with 8-way steps (a diagonal never cuts a house corner), a cost for every turn (straight lanes, no zigzags) and a
 *  little for hugging a house wall. Returns cell keys door..junction (the junction is already on the network), or null. */
function vLaneTo(starts,net,free,occ){
 const hug=(x,y)=>V_NB8.some(([dx,dy])=>occ.has((x+dx)+','+(y+dy)))?.3:0,best=new Map(),prev=new Map(),open=[];
 for(const st of starts){ const k=st.k+'|8';
  if(st.c<(best.get(k)??1e9)){ best.set(k,st.c); prev.set(k,null); open.push([st.c,st.x,st.y,8,k]); } }
 while(open.length){ let mi=0; for(let i=1;i<open.length;i++)if(open[i][0]<open[mi][0])mi=i;
  const [c,x,y,d,sk]=open.splice(mi,1)[0]; if(c>(best.get(sk)??1e9))continue;
  if(net.has(x+','+y)){ const path=[]; for(let k=sk;k;k=prev.get(k))path.push(k.split('|')[0]); return path.reverse(); }
  for(let nd=0;nd<8;nd++){ const [dx,dy]=V_NB8[nd],nx=x+dx,ny=y+dy; if(!free(nx,ny)||(dx&&dy&&(!free(x+dx,y)||!free(x,y+dy))))continue;
   let turn=0; if(d<8){ const [px,py]=V_NB8[d],dot=(px*dx+py*dy)/(Math.hypot(px,py)*Math.hypot(dx,dy));
    turn=dot>.9?0:dot>.6?.35:dot>-.1?1:3; }
   const nc=c+(dx&&dy?1.42:1)+turn+hug(nx,ny),nk=nx+','+ny+'|'+nd;
   if(nc<(best.get(nk)??1e9)){ best.set(nk,nc); prev.set(nk,sk); open.push([nc,nx,ny,nd,nk]); } } }
 return null; }
/** Trampled lanes as one tree rooted at the gate: houses nearest the gate first, each lane leaves from the front door (sides or
 *  back only when blocked) and runs to the nearest point of the lanes already laid, so far houses branch off shared trunks.
 *  net: cell -> next cell towards the gate. chains: per house, every point from the door step to the gate (walker routes);
 *  owners[i]: the house id of chains[i] (a hero coming home heads for the house it waits by).
 *  branches: per house, only its own new stretch (+1 cell into the trunk) for drawing; root = it reaches the gate itself. */
function villagePaths(houses,portrait){
 const occ=new Set(),free=(x,y)=>x>=0&&y>=0&&x<VGRID&&y<VGRID&&!occ.has(x+','+y);
 for(const id in houses){ const [sw,sh]=vSize(id);
  for(let dy=0;dy<sh;dy++)for(let dx=0;dx<sw;dx++)occ.add((houses[id][0]+dx)+','+(houses[id][1]+dy)); }
 const src=vPathSrc(free,portrait),net=new Map(src.map(p=>[p+'',null])),cells=new Set(net.keys());
 const doors=[],chains=[],owners=[],branches=[],aprons=[];
 if(!src.length)return {occ,cells,doors,src,chains,owners,branches,aprons};
 const g=src[0],gd=id=>Math.hypot(houses[id][0]+vSize(id)[0]/2-g[0],houses[id][1]+vSize(id)[1]/2-g[1]);
 for(const id of Object.keys(houses).sort((a,b)=>gd(a)-gd(b)||(a<b?-1:1))){ const [x,y]=houses[id],fx=vDoorX(id),[sw,sh]=vSize(id);
  const starts=(sw===1?[[x,y+1,0],[x-1,y,2.5],[x+1,y,2.5],[x,y-1,6]]
   :[[x,y+2,fx<=.5?0:.24],[x+1,y+2,fx>=.5?0:.24],[x-1,y+1,2.5],[x+2,y+1,2.5],[x-1,y,3],[x+2,y,3],[x,y-1,6],[x+1,y-1,6]])
   .filter(([a,b])=>free(a,b)).map(([a,b,c])=>({x:a,y:b,c,k:a+','+b}));
  const path=starts.length?vLaneTo(starts,net,free,occ):null; if(!path)continue;
  for(let i=0;i<path.length-1;i++){ net.set(path[i],path[i+1]); cells.add(path[i]); }
  const door=path[0],[dx,dy]=door.split(',').map(Number); doors.push(door);
  // meet the house at its painted doorway (VDOOR_X), or its side when there is no way to the front: the lane ends under the picture
  const side=dx<x||dx>=x+sw,back=dy<y,gx=(x+sw*fx-.5).toFixed(2);
  const step=side?(dx<x?x-.3:x+sw-.7).toFixed(2)+','+(y+sh-.9).toFixed(2):gx+','+(back?y-.22:y+sh-.74).toFixed(2);
  if(!back&&!side)aprons.push([VMARGIN+x+sw*fx,VMARGIN+y+sh-.22]);
  const j=path[path.length-1],up=net.get(j);
  branches.push({keys:[step,...path,...(up?[up]:[])],root:!up});
  const ch=[step,...path]; for(let k=up;k;k=net.get(k))ch.push(k); chains.push(ch); owners.push(id); }
 doors.forEach(k=>cells.add(k));
 return {occ,cells,doors,src,chains,owners,branches,aprons}; }
/** The free cells of the village, each with its own fixed rank and dice: the lowest is served first. */
function vFreeCells(P,seed){ const out=[];
 for(let y=0;y<VGRID;y++)for(let x=0;x<VGRID;x++){ const k=x+','+y; if(P.occ.has(k)||P.cells.has(k))continue;
  const rnd=villageRng(villageHash(seed+k)); out.push({x,y,k,r:rnd(),rnd}); }
 return out.sort((a,b)=>a.r-b.r); }
const vNextTo=(c,set,nb=V_NB)=>nb.some(([dx,dy])=>set.has((c.x+dx)+','+(c.y+dy)));
/** The cells for all the lamps a Town has, by the lanes and well apart; never the well's. */
function vLampCells(cand,P,well){ const at=/** @type {number[][]} */([]),out=new Set();
 for(const c of cand)if(at.length<VSTYLE.stage[2].lamps&&c.k!==well&&vNextTo(c,P.cells)&&at.every(l=>Math.hypot(l[0]-c.x,l[1]-c.y)>=2.2)){
  at.push([c.x+.5,c.y+.62]); out.add(c.k); }
 return out; }
/** What always stands in the village: lamps, the well, a few trees, yard walls and very few props, {t,x,y,...} in cell units
 *  (grid-local). STATIC (owner): every free cell has its own fixed rank and looks, so another house or upgrade only adds things and
 *  moves nothing that is not in its way. What changes from week to week is in village-weekly.js. */
function villageDecor(houses,portrait,rich,seed){
 const P=villagePaths(houses,portrait),out=[],used=new Set(),lamps=[],cand=vFreeCells(P,seed),S=VSTYLE.stage[villageStage()];
 const near=vNextTo,near8=(c,set)=>vNextTo(c,set,V_NB8),well=vWellCell(houses,portrait,seed,P),spots=vLampCells(cand,P,well);
 const take=(n,ok,mk)=>{ let m=0; for(const c of cand){ if(m>=n)break; if(used.has(c.k)||!ok(c))continue;
  used.add(c.k); out.push(mk(c,c.rnd)); m++; } };
 take(Math.min(villageCap('lamps'),2+(rich/3|0)),c=>spots.has(c.k), // one by one
  c=>{ const l={t:'lamp',x:c.x+.5,y:c.y+.62,torch:villageStage()===0,v:lamps.length%2}; lamps.push(l); return l; });
 take(1,c=>c.k===well,c=>({t:'prop',x:c.x+.5,y:c.y+.64,s:.27,k:4}));
 take(Math.min(3,1+(rich/7|0)),c=>c.x>0&&c.x<VGRID-1&&!P.occ.has(c.x+','+(c.y-1))&&!P.occ.has(c.x+','+(c.y-2))&&near8(c,P.occ),
  (c,rnd)=>({t:'tree',x:c.x+.35+rnd()*.3,y:c.y+.52+rnd()*.24,s:.52+rnd()*.16,k:vLoneTree(rnd()<.68?6+((rnd()*3)|0):(rnd()*6)|0)}));
 take(Math.min(VSTYLE.maxFences,2+(rich/8|0)),c=>c.y>0&&c.y<VGRID-1&&!P.occ.has(c.x+','+(c.y+1))&&near8(c,P.occ) // not behind a roof
  &&out.every(f=>f.t!=='fence'||Math.hypot(f.x-c.x,f.y-c.y)>=3.5),
  (c,rnd)=>({t:'fence',x:c.x,y:c.y,h:true,k:S.fences[(rnd()*S.fences.length)|0]}));
 let pi=0; take(villageCap('props'),c=>c.y<VGRID-1&&(near8(c,P.occ)||near(c,P.cells)), // barrels, a woodyard, a shrine
  (c,rnd)=>({t:'prop',x:c.x+.3+rnd()*.4,y:c.y+.54+rnd()*.2,s:.19+rnd()*.06,k:[2,1,3][(pi++)%3]}));
 return {items:out,paths:P}; }
/** Tells how much open ground (1 = clearing, 0 = forest) a world point has. STATIC: depends only on position and orientation
    (rounded village valley, gate amphitheatre, road corridor, camp & location clearings), never on houses or progress.
    A painting asks about tens of thousands of points, so the open places are looked up once, here, and only the near ones measured.
    `wild`: the land as it always was, without the plots that were cleared. */
function vClearing(geo,wild=false){ const at=(u,v,r)=>[...vPt(geo,u,v),r],camps=/** @type {number[][]} */([]);
 const spots=[at(VE+.5,VMID,2.05),at(V_FIRE[0],V_FIRE[1],1.35),...vLocClear(geo.portrait),
  // cleared plots: the one place the forest changes (with the neck, or a sliver of treeless wood stays beside the road)
  ...vPlotSpots(geo).filter(p=>p.cleared&&!wild).flatMap(p=>[[p.x,p.y,VSTYLE.plotClearR],[...p.neck,VSTYLE.plotNeckR]])];
 const lands=[],land=k=>lands[k]===undefined?lands[k]=vLandSpot(geo.portrait,k)||0:lands[k];
 const camp=k=>camps[k]||(camps[k]=at(vCampU(k),VMID+vRoadWave(vCampU(k)),VSTYLE.campClearR));
 // the open ground of a round place with a wavy rim, if there is more of it than c
 const blob=(c,x,y,p)=>{ const [sx,sy,r]=p,dx=x-sx,dy=y-sy,most=r+.4+.95*(1-c); if(Math.abs(dx)>=most||Math.abs(dy)>=most)return c;
  const d=Math.hypot(dx,dy); if(d>=most)return c; const ang=Math.atan2(dy,dx),rad=r+Math.sin(ang*5+sx)*.22+Math.cos(ang*3-sy)*.18;
  return Math.max(c,1-Math.max(0,d-rad)/.95); };
 return (x,y)=>{ const [u,v]=vUV(geo,x,y),rw=VMID+vRoadWave(u);
  const wob=Math.sin(x*1.55+y*1.15)*.16+Math.cos(x*2.7-y*2.2)*.1;
  const dx=Math.max(Math.abs(x-VMID)-3.58,0),dy=Math.max(Math.abs(y-VMID)-3.58,0);
  let c=1-Math.max(0,Math.hypot(dx,dy)-(1.26+wob))/.64;
  if(u>VE-.4)c=Math.max(c,vWallOpen(geo.portrait,u,v)+wob*.6,1-Math.max(0,Math.abs(v-rw)-VSTYLE.roadHalfClear)/1.05);
  const kc=Math.round((u-(V_U0+VSTYLE.campStart))/V_CAMPGAP)+1;
  for(let k=Math.max(1,kc-1);k<=kc+1&&c<1;k++)c=blob(c,x,y,camp(k));
  for(let k=Math.max(1,kc-1);k<=kc&&c<1;k++){ const s=land(k); if(s)c=blob(c,x,y,at(s[0],s[1],VSTYLE.landClearR)); }
  for(let i=0;i<spots.length&&c<1;i++)c=blob(c,x,y,spots[i]);
  return c; }; }
function vBrush(c,x,y,r,rgb,a){ const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(.56,`rgba(${rgb},${a*.52})`); g.addColorStop(1,`rgba(${rgb},0)`);
 c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); }
/** Warm lantern/firelight on pale watercolor snow: source-over amber shifts blue snow to gold, plus a small hot screen core. */
function vGlow(c,x,y,r,rgb,a){
 vBrush(c,x,y,r,rgb,Math.min(.55,a*1.35));
 c.globalCompositeOperation='screen'; vBrush(c,x,y,r*.52,'255,224,156',a*.55); c.globalCompositeOperation='source-over'; }
/** Two passes of Chaikin corner-cutting (keeping endpoints pinned) turn 90-degree BFS steps into sweeping footpaths. */
function vSmoothLine(pts){
 let cur=pts;
 for(let p=0;p<2&&cur.length>2;p++){ const nxt=[cur[0]];
  for(let i=0;i<cur.length-1;i++){ const a=cur[i],b=cur[i+1];
   nxt.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]); }
  nxt.push(cur[cur.length-1]); cur=nxt; }
 return cur; }
/** Scalloped snow-banked ribbon polygon {L,R} around a polyline so roads have crisp watercolor snow lips, not blurry fog. */
function vRibbon(pts,hw,ph){
 const dense=[pts[0]];
 for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.18));
  for(let j=1;j<=n;j++){ const t=j/n; dense.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]); } }
 const L=[],R=[]; let dist=0;
 for(let i=0;i<dense.length;i++){
  const p=dense[i],a=dense[Math.max(0,i-1)],b=dense[Math.min(dense.length-1,i+1)];
  if(i)dist+=Math.hypot(p[0]-a[0],p[1]-a[1]);
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  const wL=hw*(.88+.13*Math.sin(dist*2.9+ph)+.06*Math.sin(dist*6.7+ph*2));
  const wR=hw*(.88+.13*Math.sin(dist*2.5+ph+1.9)+.06*Math.cos(dist*6.1+ph));
  L.push([p[0]+nx*wL,p[1]+ny*wL]); R.push([p[0]-nx*wR,p[1]-ny*wR]); }
 return {L,R,pts:dense}; }
function vTraceRibbons(c,ribs,pad,ox,oy){
 const dx=ox||0,dy=oy||0; c.beginPath();
 for(const r of ribs){ const L=r.L,R=r.R,n=L.length; if(n<2)continue;
  const ex=(p,q)=>{ const vx=p[0]-q[0],vy=p[1]-q[1],l=Math.hypot(vx,vy)||1; return [p[0]+vx/l*pad+dx,p[1]+vy/l*pad+dy]; };
  const cap=(a,b,dir)=>{ const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,vx=a[0]-mx,vy=a[1]-my;
   for(let k=1;k<=4;k++){ const ang=k*Math.PI/5,cs=Math.cos(ang),sn=Math.sin(ang)*dir;
    c.lineTo(mx+vx*cs-vy*sn,my+vy*cs+vx*sn); } };
  const s0=ex(L[0],R[0]),e0=ex(R[0],L[0]); c.moveTo(s0[0],s0[1]);
  for(let i=1;i<n;i++){ const p=ex(L[i],R[i]); c.lineTo(p[0],p[1]); }
  const sn=ex(L[n-1],R[n-1]),en=ex(R[n-1],L[n-1]); cap(sn,en,-1);
  for(let i=n-1;i>=0;i--){ const p=ex(R[i],L[i]); c.lineTo(p[0],p[1]); }
  cap(e0,s0,-1); c.closePath(); } }
function vStrokePoly(c,pts,w,col,dx,dy){ if(pts.length<2)return;
 const ox=dx||0,oy=dy||0; c.strokeStyle=col; c.lineWidth=w; c.lineCap='round'; c.lineJoin='round';
 c.beginPath(); c.moveTo(pts[0][0]+ox,pts[0][1]+oy);
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]+ox,pts[i][1]+oy);
 c.stroke(); }
/** Inked-watercolor grey fieldstone cobbles (matching v-gate.webp) with mortar ink and moonlit bevel inside the roadbed. */
function vCobbles(c,lines,rnd,dense,ok){
 c.strokeStyle='rgba(20,30,44,.52)'; c.lineWidth=.013;
 for(const pts of lines)for(let i=0;i<pts.length-1;i++){
  const a=pts[i],b=pts[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len*(dense?8.8:5.4)));
  for(let j=0;j<n;j++){ if(!dense&&rnd()<.18)continue;
   const t=(j+rnd()*.8)/n,px=a[0]+(b[0]-a[0])*t+(rnd()-.5)*.33,py=a[1]+(b[1]-a[1])*t+(rnd()-.5)*.28;
   const w=.064+rnd()*.056,h=.044+rnd()*.035,cols=VSTYLE.cobbles,tilt=(rnd()-.5)*.55,col=cols[(rnd()*cols.length)|0];
   if(ok&&!ok(px,py))continue; c.save(); c.translate(px,py); c.rotate(tilt); c.fillStyle=col;
   c.beginPath(); c.roundRect(-w*.5,-h*.5,w,h,.016); c.fill(); c.stroke();
   c.fillStyle='rgba(224,238,252,.24)'; c.fillRect(-w*.34,-h*.38,w*.68,h*.22);
   c.restore(); } } }
/** Crisp snow-rimmed mud & cobble village lanes, door aprons, location spurs and meandering Mountain Road. */
function vDrawPaths(c,geo,P,rnd,sky,a,b){
 const pt=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 const tail=last=>{ const [u,v]=vUV(geo,last[0],last[1]);
  return Math.abs(v-VMID)>.7?[vPt(geo,VE+.12,v),vPt(geo,VE+.32,clamp(v,VMID-.45,VMID+.45)),vPt(geo,VSIDE+.05,VMID)]
   :[vPt(geo,VE+.3,clamp(v,VMID-.4,VMID+.4)),vPt(geo,VSIDE+.05,VMID)]; };
 const lanes=(P.branches||[]).map(b=>{ const pts=b.keys.map(pt); return vSmoothLine(b.root?[...pts,...tail(pts[pts.length-1])]:pts); });
 if(!lanes.length)P.src.forEach(s=>{ const p=pt(s+''); lanes.push(vSmoothLine([p,...tail(p)])); });
 const road=[]; for(let u=VE+.4;u<=geo.uEnd;u+=.3)road.push(vPt(geo,u,VMID+vRoadWave(u)));
 const spurs=geo.locs.map(o=>vLocWays(geo.portrait).find(w=>w.id===o.l.id).pts);
 const aprons=(P.aprons||[]).map(([ax,ay],i)=>vRibbon([[ax-.28,ay+.04],[ax+.28,ay+.04]],.21,3.1+i));
 vLaneWear(c,lanes);
 const ribs=[...aprons,...lanes.map((l,i)=>vRibbon(l,VSTYLE.laneHW,i*1.7)),
  ...spurs.map((s,i)=>vRibbon(s,VSTYLE.spurHW,4+i*2.1)),vRibbon(road,VSTYLE.roadHW,9.3)];
 vTraceRibbons(c,ribs,.05,.028,.038); c.fillStyle='rgba(74,96,122,.4)'; c.fill();
 vTraceRibbons(c,ribs,.032,-.022,-.026); c.fillStyle='rgba(228,240,252,.56)'; c.fill();
 vTraceRibbons(c,ribs,.012,0,0); c.fillStyle='rgba(36,49,66,.46)'; c.fill();
 vTraceRibbons(c,ribs,0,0,0); c.fillStyle=VSTYLE.roadBed; c.fill();
 c.save(); vTraceRibbons(c,ribs,0,0,0); c.clip();
 vTraceRibbons(c,ribs,-.045,.03,.04); c.fillStyle=VSTYLE.roadInner; c.fill();
 for(const l of [...lanes,...spurs])vStrokePoly(c,l,.21,'rgba(78,74,72,.34)');
 vStrokePoly(c,road,.36,'rgba(78,74,72,.4)');
 vLaneSurface(c,geo,lanes,P);
 vCobbles(c,[[vPt(geo,VE+.05,VMID),vPt(geo,VSIDE+.45,VMID)]],villageRng(villageHash('gatecobbles')),true);
 (P.aprons||[]).forEach(([ax,ay])=>vCobbles(c,[[[ax-.28,ay],[ax+.28,ay]]],rnd,true));
 P.doors.forEach(k=>{ const [x,y]=pt(k); vCobbles(c,[[[x-.22,y],[x+.22,y]]],rnd,true); });
 for(const l of lanes)for(const off of [-.085,.085])
  vStrokePoly(c,l,.032,'rgba(34,42,54,.32)',off*.6,off);
 for(const off of [-.15,.15]){
  const rut=[]; for(let u=VE+.55;u<=geo.uEnd;u+=.3)rut.push(vPt(geo,u,VMID+vRoadWave(u)+off));
  vStrokePoly(c,rut,.052,'rgba(36,43,54,.5)'); vStrokePoly(c,rut,.02,'rgba(214,228,244,.44)',-.018,-.018); }
 for(const sp of spurs)for(const off of [-.1,.1])
  vStrokePoly(c,sp,.038,'rgba(36,43,54,.38)',geo.portrait?off:0,geo.portrait?0:off);
 c.fillStyle='rgba(204,220,238,.6)';
 const clumps=(r,g)=>{ for(let i=1;i<r.L.length-1;i+=2)if(g()<.44){
  const p=g()<.5?r.L[i]:r.R[i];
  c.beginPath(); c.ellipse(p[0]+(g()-.5)*.08,p[1]+(g()-.5)*.08,.08+g()*.09,.04+g()*.04,g()*3,0,6.283); c.fill(); } };
 for(const r of ribs.slice(0,-1))clumps(r,rnd);
 clumps(ribs[ribs.length-1],villageRng(villageHash('roadclumps')));
 vSkyLanes(c,sky,[...lanes.map(l=>[l,VSTYLE.laneHW]),...spurs.map(l=>[l,VSTYLE.spurHW]),[road,VSTYLE.roadHW]],a,b,geo.portrait);
 c.restore(); vSkyBanks(c,sky,ribs,a,b,geo.portrait); }
/** The minor things by the road, in turn, so that two neighbours are never the same: a dry-stone wall, a tree, a boulder ... */
const VMINOR=['wall','spruce','boulder','bare','grass','rail','spruce','bush','post','bare','wall','boulder','spruce','grass'];
/** What stands by the road all the way (static): one or two, seldom three minor things between two camps, on both sides in turn.
 *  Quiet and small on purpose; the landmarks are in village-lands.js. */
function vRoadSideItems(geo){ const out=[]; let n=0;
 for(let s=0;vCampU(s)<geo.uEnd-1.2;s++){ const r=villageRng(villageHash('minor'+s)),sg=r()<.5?-1:1,many=1+(r()<.7?1:0)+(r()<.2?1:0);
  const land=vLandSpot(geo.portrait,s);
  for(let i=0;i<many;i++){ const g=i===1?-sg:sg,u=vCampU(s)+V_CAMPGAP*([.38,.62,.55][i]+(r()-.5)*.1);
   const v=VMID+vRoadWave(u)+g*((g>0&&!geo.portrait?1.05:1.2)+r()*(g>0&&!geo.portrait?.2:.5)); // below, clear of the crowns in front
   const [x,y]=vPt(geo,u,v),b=r(),k=r(); let m=VMINOR[n%VMINOR.length];
   if(u<V_U0+.8||u>geo.uEnd-1.2||vNearSpot(geo,x,y,u))continue;
   if(land&&Math.hypot(land[0]-u,land[1]-v)<1.5)continue;
   if(geo.portrait&&(m==='wall'||m==='rail'))m='boulder'; // a wall is drawn across: beside an upright road it would block it
   n++;
   if(m==='wall'||m==='rail')out.push({t:'fence',x:x-.5,y:y-.5,h:true,k:m==='wall'?0:2,sortY:y});
   else if(m==='boulder'||m==='post')out.push({t:'prop',x,y,s:.17+b*.06,k:m==='post'?3:0,sortY:y});
   else if(m==='bush'||m==='grass')out.push({t:'bush',x,y,s:.26+b*.08,k:m==='grass'?1:0,sortY:y});
   else out.push({t:'tree',x,y,s:.44+b*.22,k:vLoneTree(m==='bare'?6+((k*3)|0):(k*6)|0),sortY:y}); } }
 return out; }
/** Is a point inside a camp or location clearing (static, independent of progress and discovery)? */
function vNearSpot(geo,x,y,u){ const fp=vPt(geo,V_FIRE[0],V_FIRE[1]); if(Math.hypot(x-fp[0],y-fp[1])<1.3)return true;
 const kc=Math.round((u-(V_U0+2.9))/V_CAMPGAP)+1;
 for(let k=Math.max(1,kc-1);k<=kc+1;k++){ const cu=vCampU(k),p=vPt(geo,cu,VMID+vRoadWave(cu));
  if(Math.hypot(x-p[0],y-p[1])<1.5)return true; }
 return vNearWay(geo.portrait,x,y,.75)||vLocSpots(geo.portrait).some(p=>Math.hypot(x-p[0],y-p[1])<2.5); }
/** Seamless watercolor snow sheet + crisp scalloped drift shelves + house snow-skirt grounding. */
function vPaintSnow(c,geo,houses){ const clear=vClearing(geo);
 c.fillStyle=VSTYLE.snowBase; c.fillRect(0,0,geo.WC,geo.HC);
 const sn=vSnowReady();
 if(sn){ const pat=c.createPattern(sn,'repeat');
  for(const [sc,al,ox,oy] of [[6.4,1,0,0],[10.9,.24,3.1,1.7]]){
   c.save(); c.globalAlpha=al; c.translate(ox,oy); c.scale(sc/sn.width,sc/sn.height);
   c.fillStyle=pat; c.fillRect(-ox*sn.width/sc,-oy*sn.height/sc,geo.WC*sn.width/sc,geo.HC*sn.height/sc);
   c.restore(); } }
 for(let i=0;i*1.35<geo.WC;i++)for(let j=0;j*1.35<geo.HC;j++){
  const r=villageRng(villageHash('d'+i+','+j)); if(r()>.22)continue;
  const x=(i+r())*1.35,y=(j+r())*1.35,w=.62+r()*.95,h=.15+r()*.22; if(clear(x,y)<.42)continue;
  c.fillStyle='rgba(104,128,156,.24)'; c.beginPath(); c.moveTo(x-w,y);
  c.quadraticCurveTo(x-w*.2,y-h,x+w,y+.04); c.quadraticCurveTo(x+w*.1,y+h*.65,x-w,y); c.fill();
  c.strokeStyle='rgba(230,242,254,.58)'; c.lineWidth=.024; c.beginPath();
  c.moveTo(x-w*.88,y-.01); c.quadraticCurveTo(x-w*.18,y-h*.95,x+w*.85,y+.02); c.stroke(); }
 for(const id in houses){ const [sw,sh]=vSize(id),sx=sw/2,sy=sh/2;
  const hx=VMARGIN+houses[id][0]+sx,hy=VMARGIN+houses[id][1]+sy*1.28;
  c.fillStyle='rgba(196,216,238,.42)'; c.beginPath(); c.ellipse(hx,hy+.26*sx,1.18*sx,.56*sx,0,0,6.283); c.fill();
  c.fillStyle='rgba(22,36,54,.34)'; c.beginPath(); c.ellipse(hx+.04*sx,hy+.24*sx,.98*sx,.46*sx,0,0,6.283); c.fill(); } }
/** Smooth bilinear forest-canopy shadow mask: darkens strictly beneath the perimeter spruce woods (zero halo on open snow).
 *  The dark begins a step inside the wood (VSTYLE.forestDark): the first trees stand on snow.
 *  Only from a to b along the road (cells), and two points more on either side, so that two sheets meet without a line. */
function* vPaintForestMask(c,geo,a,b){ const clear=vClearing(geo),p=geo.portrait,[deep,open]=VSTYLE.forestDark;
 const res=8,mw=Math.max(16,Math.round(geo.WC*res)),mh=Math.max(16,Math.round(geo.HC*res));
 const lo=Math.max(0,Math.floor(a*res)-2),hi=Math.min(p?mh:mw,Math.ceil(b*res)+2),x0=p?0:lo,y0=p?lo:0,w=p?mw:hi-lo,h=p?hi-lo:mh;
 const mc=document.createElement('canvas'); mc.width=w; mc.height=h;
 const mg=mc.getContext('2d'),id=mg.createImageData(w,h),d=id.data;
 for(let py=y0;py<y0+h;py++,yield)for(let px=x0;px<x0+w;px++){
  const x=(px+.5)/res,y=(py+.5)/res,wob=Math.sin(x*2.7+y*2.1)*.055+Math.cos(x*4.9-y*3.7)*.04;
  const cl=clamp((clear(x,y)+wob*1.6-deep)/(open-deep),0,1),s=cl*cl*(3-2*cl),sh=1-s;
  const k=((py-y0)*w+px-x0)*4;
  d[k]=Math.round(9+20*s); d[k+1]=Math.round(18+32*s); d[k+2]=Math.round(32+48*s);
  d[k+3]=Math.round(246*Math.pow(sh,1.2)); }
 mg.putImageData(id,0,0);
 const kx=geo.WC/mw,ky=geo.HC/mh; c.drawImage(mc,x0*kx,y0*ky,w*kx,h*ky); }
/** Road coordinate where the unknown begins: a little past the furthest camp reached. */
const vWildU=geo=>Math.max(vCampU(geo.best)+.95,V_U0+2);
/** Dusk baked into the terrain (under houses and HUD): dark world edges across the scroll axis and the start edge,
 *  plus a slow fall of light along the road away from the village. Colours match the road-end fade. */
function vPaintDusk(c,geo){
 const D=VSTYLE.dusk,b=D.edgePx/geo.cs,W=geo.WC,H=geo.HC,col=a=>`rgba(6,10,17,${a})`;
 const band=(x0,y0,x1,y1)=>{ const g=c.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,col(D.edge)); g.addColorStop(.45,col(D.edge*.35)); g.addColorStop(1,col(0)); return g; };
 const sides=geo.portrait?[[0,0,b,0],[W,0,W-b,0],[0,0,0,b]]:[[0,0,0,b],[0,H,0,H-b],[0,0,b,0]];
 for(const s of sides){ c.fillStyle=band(s[0],s[1],s[2],s[3]); c.fillRect(0,0,W,H); }
 const r0=VGRID*.55,L=geo.portrait?H:W,g=geo.portrait?c.createLinearGradient(0,VMID,0,L):c.createLinearGradient(VMID,0,L,0);
 const f=Math.min(1,D.farCells/Math.max(1,L-VMID-r0)),o=r0/Math.max(1,L-VMID);
 g.addColorStop(0,col(0)); g.addColorStop(Math.min(.99,o),col(0)); g.addColorStop(Math.min(1,o+f*(1-o)),col(D.far));
 g.addColorStop(1,col(D.far)); c.fillStyle=g; c.fillRect(0,0,W,H);
 const u=vWildU(geo),v=u+D.wildCells,n=geo.portrait?c.createLinearGradient(0,u,0,v):c.createLinearGradient(u,0,v,0);
 n.addColorStop(0,col(0)); n.addColorStop(1,col(D.wild)); c.fillStyle=n; c.fillRect(0,0,W,H); }
/** Everything painted once, in steps: watercolor snow, cobble roads, smooth forest shadow, warm light, Y-sorted forest & props.
 *  Onto one sheet of the ground T (village-ground.js): what lies from a to b along the road, in cells. */
function* villageDrawTerrain(c,T,a,b){ const geo=T.geo,near=VGROUND.near,at=(x,y)=>{ const u=geo.portrait?y:x; return u>a-near&&u<b+near; };
 vPaintSnow(c,geo,T.houses); vSkyGround(c,geo,T.sky,a,b); yield;
 if(T.well)vWellTrail(c,T.paths,T.well); vDrawPaths(c,geo,T.paths,villageRng(villageHash('terrain'+geo.portrait)),T.sky,a,b);
 if(T.well&&villageGrowth()>=VSETT.square)vWellSquare(c,T.well[0],T.well[1]); vSkyDrifts(c,T,a,b); yield;
 yield* vPaintForestMask(c,geo,a,b); yield;
 for(const s of geo.glows)if(at(s[0],s[1]))vGlow(c,s[0],s[1],s[2],s[3],s[4]);
 const lg=VSTYLE.lampGlow; // the light of the houses lies over the ground: villageHouseGlow
 for(const d of T.items)if(d.t==='lamp')vGlow(c,d.x,d.y-.05,lg[2],String(lg[0]),+lg[1]);
 for(const d of T.items)if(d.flat)vWeekThing(c,d);
 vPaintLands(c,geo,T.lands); yield; let n=0; const W=vSkyBetween(c,T,a,b);
 for(const d of T.all){ if(/^(tree|bush|fence|prop|land)$/.test(d.t)&&!at(d.x,d.y))continue;
  if(++n%16===0)yield; W.before(d);
  if(d.t==='tree')vDrawTree(c,d.x,d.y,d.s,d.k); else if(d.t==='lamp')vLight(c,d,T.sky.kind==='wind'?T.sky.way:0);
  else if(d.t==='week')vWeekThing(c,d);
  else if(d.t==='wall')vWallPiece(c,d);
  else if(d.t==='bush')vBush(c,d.x,d.y,d.s,vSpotRng(d.x,d.y),!!d.k);
  else if(d.t==='fence')vFence(c,d.x,d.y,d.k); else if(d.t==='land')vLandPiece(c,d); else if(d.t==='grave')vGraveCross(c,d.x,d.y,d.fresh);
  else vProp(c,d.x,d.y,d.s,d.k); W.after(d); }
 vPaintDusk(c,geo);
 const fg=geo.portrait?c.createLinearGradient(0,geo.HC-4.2,0,geo.HC):c.createLinearGradient(geo.WC-4.2,0,geo.WC,0);
 fg.addColorStop(0,'rgba(6,10,17,0)'); fg.addColorStop(1,'rgba(6,10,17,.96)'); c.fillStyle=fg; c.fillRect(0,0,geo.WC,geo.HC); }
