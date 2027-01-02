/* The Hollow Estate · js/expedition-map-land.js
   The country the road map lies in: the snow, spruces and road of the map village seen closer, uncovered by the lantern. What the
   party does not know is plain dark forest: a road it has not seen is not painted at all. Painted once per change, never per
   frame, and ahead in small steps (roadMapAhead), so the map opens at once.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The map in its own px (w, h), lanes by Room.y, px: canvas pixels per map px, cell: map px of one village cell. */
const ROADMAP={w:380,h:322,pad:36,lane:{'-2':50,'-1.5':82,'-1':122,0:170,1:216,2:286},px:2,cell:38,steps:22,stub:9,
 far:[30,48,66,88,112]}; // how wide the lantern lights the country round the party, by light
function campPicCame(){ _roadLand.key=''; if(typeof UI!=='undefined'&&UI.screen==='expedition')renderMinimap(); }
const campPic=()=>picOf('assets/v-camp.webp',campPicCame),mapLandPic=()=>picOf('assets/v-lands.webp',campPicCame);
/** @type {{key:string,cv:HTMLCanvasElement|null,night:HTMLCanvasElement|null,snow:boolean}} */
const _roadLand={key:'',cv:null,night:null,snow:false};
function roadMapCanvas(){ const cv=document.createElement('canvas'),R0=ROADMAP; cv.width=R0.w*R0.px; cv.height=R0.h*R0.px;
 const c=cv.getContext('2d'); c.scale(R0.px,R0.px); return {cv,c}; }
/** A way from stop to stop: leaves and arrives level, with the small bends of a real road (sag: how far it swings out on the way). */
function roadCurve(p,q,seed,sag=0){ const m=(q[0]-p[0])/2,n=ROADMAP.steps;
 return Array.from({length:n+1},(_,i)=>{ const t=i/n,u=1-t,x=u*u*u*p[0]+3*u*u*t*(p[0]+m)+3*u*t*t*(q[0]-m)+t*t*t*q[0];
  const y=(u*u*u+3*u*u*t)*p[1]+(3*u*t*t+t*t*t)*q[1];
  return [x,y+Math.sin(Math.PI*t)*(sag+Math.sin(x*.09+seed)*3.2+Math.sin(x*.21+seed*2)*1.4)]; }); }
/** Snow with its drifts, in village cells. */
function landSnow(c,W,H){ const sn=vSnowReady(),rnd=villageRng(77); c.fillStyle=VSTYLE.snowBase; c.fillRect(0,0,W,H);
 if(sn){ const k=6.4/sn.width; c.save(); c.scale(k,k); c.fillStyle=c.createPattern(sn,'repeat');
  c.fillRect(0,0,W/k,H/k); c.restore(); }
 for(let i=0;i<26;i++){ const x=rnd()*W,y=rnd()*H,w=.5+rnd()*.9,h=.12+rnd()*.2;
  c.fillStyle='rgba(104,128,156,.24)'; c.beginPath(); c.moveTo(x-w,y); c.quadraticCurveTo(x-w*.2,y-h,x+w,y+.04);
  c.quadraticCurveTo(x+w*.1,y+h*.65,x-w,y); c.fill(); } }
/** The road (snow banks, bed, two ruts), the village's own; a turning is only footprints. */
function landWays(c,ways){ const main=ways.filter(w=>!w.turn).map(w=>w.cells),ribs=main.map((p,i)=>vRibbon(p,.2,i*1.7));
 for(const [pad,ox,oy,ink] of [[.05,.028,.038,'rgba(74,96,122,.4)'],[.032,-.022,-.026,'rgba(228,240,252,.56)'],
  [.012,0,0,'rgba(36,49,66,.46)'],[0,0,0,VSTYLE.roadBed]]){ vTraceRibbons(c,ribs,pad,ox,oy); c.fillStyle=ink; c.fill(); }
 for(const p of main){ vStrokePoly(c,p,.2,'rgba(78,74,72,.38)');
  for(const o of [-.07,.07])vStrokePoly(c,p,.03,'rgba(28,36,48,.5)',0,o); }
 c.fillStyle='rgba(38,54,76,.8)';
 for(const w of ways)if(w.turn&&!w.path)for(let i=2;i<w.cells.length-2;i++){
  const a=w.cells[i],b=w.cells[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  for(let k=0;k<2;k++){ const s=(i+k)%2?.05:-.05,t=k/2;
   c.beginPath(); c.ellipse(a[0]+dx*t-dy/l*s,a[1]+dy*t+dx/l*s,.048,.03,Math.atan2(dy,dx),0,6.283); c.fill(); } } }
/** Spruces and a rare birch wherever no known way or stop is, row by row, so the nearer tree covers the farther one. Each place rolls
    its own tree: the forest stands still as the map is uncovered. lit(x,y): is it light enough there to paint any? land: a land of its
    own (MAPLANDS), fewer trees, and what
    lies between them (mapPieces). */
function* landForest(c,W,H,ways,stops,lit,land=null,lies=[]){ const pts=ways.flatMap(w=>w.cells);
 const near=(list,x,y)=>{ let m=9; for(const p of list){ const d=Math.hypot(p[0]-x,p[1]-y); if(d<m)m=d; } return m; };
 const shown=lies.filter(p=>!lit||lit(p.x,p.y,near)),stand=shown.filter(p=>!p.flat); for(const p of shown)if(p.flat)vPool(c,p.x,p.y,p.w);
 const upTo=y=>{ while(stand.length&&stand[0].y<y)vLandPiece(c,stand.shift()); };
 if(land)yield;
 for(let j=0;j*.3<H+1;j++){ const row=/** @type {[number,number,number,string][]} */([]);
  for(let i=0;i*.36<W+.5;i++){ const r=villageRng(i*7919+j*104729+5);
   const x=i*.36-.2+(r()-.5)*.26,y=j*.3-.1+(r()-.5)*.2,s=.62+r()*.26,kind=r()<.05?'':vStandPick(VSTAND.map,r());
   let k=kind?kind+'-1-'+(i+j)%2:vLoneTree(6+i%3); const up=kind?Math.max(1,VSPRUCE[kind].h/150):1; // how much taller than a plain one
   if(land){ k=mapTree(land,r(),k); if(!k||lies.some(p=>Math.hypot(p.x-x,(p.y-y)*1.5)<p.w*.6))continue; }
   if(lit&&!lit(x,y,near))continue;
   if(near(pts,x,y)<.36||near(pts,x,y-.42)<.34||near(pts,x,y-.75*s*up)<.24||near(stops,x,y-.35)<.85)continue;
   row.push([x,y,s*(land&&land.small||1),k]); }
  row.sort((a,b)=>a[1]-b[1]).forEach(t=>{ upTo(t[1]); vDrawTree(c,t[0],t[1],t[2],t[3]); }); upTo(j*.3); yield; } upTo(99); }
/** The country in full light, with the ways and camps the party knows of. */
function* landPaint(V){ const {cv,c}=roadMapCanvas(),S=ROADMAP.cell,W=ROADMAP.w/S,H=ROADMAP.h/S;
 c.scale(S,S); const cells=V.ways.flatMap(w=>w.cells),stops=V.seen.map(r=>V.at(r).map(v=>v/S)),far=ROADMAP.far[torchBand()]/S+.9;
 const [sx,sy]=V.spot.map(v=>v/S),lit=(x,y,near)=>Math.hypot(sx-x,sy-y)<far||near(stops,x,y)<2.1||near(cells,x,y)<1.9;
 const land=mapLand(V); landSnow(c,W,H); if(land)mapWash(c,W,H,land); if(land&&land.lake)mapLake(c); landWays(c,V.ways); yield;
 yield* landForest(c,W,H,V.ways,stops,lit,land,land?mapPieces(V,W,H,land):[]);
 c.fillStyle='rgba(8,14,26,.24)'; c.fillRect(0,0,W,H);
 const camp=campPic(); if(camp)for(const r of V.seen)if(r.type==='milestone'){ const [x,y]=V.at(r);
  c.drawImage(camp,x/S-.72,y/S-.62,1.44,.97); }
 c.setTransform(ROADMAP.px,0,0,ROADMAP.px,0,0); return {cv,c}; }
/** What the light shows of it: along the ways seen, round the stops, wide round the party; what was passed by stays, but fainter. */
function landLight(c,V){ const far=ROADMAP.far[torchBand()],dab=(p,r,a)=>vBrush(c,p[0],p[1],r,'0,0,0',a);
 for(const w of V.ways)w.pts.forEach((p,i)=>{ if(i%2)return;
  if(w.stub)dab(p,26,.42*(1-i/ROADMAP.stub)); else dab(p,w.dim?30:38,w.dim?.2:.36); });
 for(const r of V.seen)if(r!==V.here){ const unseen=!r.known&&!V.trail.includes(r); // the next camp: a faint mark at the end
  dab(V.at(r),unseen?32:46,unseen?.45:V.ahead.has(r)||V.trail.includes(r)?.6:.3); }
 dab(V.spot,far,1); dab(V.spot,far*.8,.7); }
/** Warm light round the party on the snow. */
function landWarmth(c,V){ const far=ROADMAP.far[torchBand()],[x,y]=V.spot;
 if(!torchBand())return;
 c.globalCompositeOperation='source-atop'; vBrush(c,x,y,far*1.15,'255,176,96',.3); c.globalCompositeOperation='source-over'; }
/** The smuggler's path, bought: marked on the map in gold dots over the trees, for nobody else would find it. */
function drawMapPath(c,V){ for(const w of V.ways)if(w.path){ c.save(); c.lineCap='round'; c.beginPath();
  w.pts.slice(2,-2).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.setLineDash([.1,8]); c.strokeStyle='rgba(6,9,14,.75)'; c.lineWidth=6; c.stroke(); c.strokeStyle='#e6c37c'; c.lineWidth=3; c.stroke();
  c.restore(); } }
/** Where the party is: its own lantern, with the light it really has. */
function drawMapLantern(c,V){ const camp=V.here.type==='milestone'&&V.on==null,k=camp?.95:1.25,[x,y]=V.spot;
 c.save(); c.translate(x+(camp?16:0),y+(camp?8:1)); c.scale(k,k);
 c.fillStyle='rgba(4,7,12,.5)'; c.beginPath(); c.ellipse(1,16,13,3.6,0,0,6.283); c.fill();
 lanternBody(c,0,0,clamp(EXP.torch/100,0,1),0,true); c.restore(); }
/** The dark forest without a single road: the same for every map, painted once. */
function* landNight(){ const L=_roadLand,S=ROADMAP.cell,W=ROADMAP.w/S,H=ROADMAP.h/S; if(L.night&&L.snow)return L.night;
 const {cv,c}=roadMapCanvas(); c.scale(S,S); landSnow(c,W,H); yield; yield* landForest(c,W,H,[],[],null);
 c.fillStyle='rgba(6,9,14,.9)'; c.fillRect(0,0,W,H); L.snow=!!vSnowReady(); return L.night=cv; }
/** All that the picture depends on. */
function roadLandKey(V){ return [EXP.map.campSeed,EXP.room,V.on,Math.round(EXP.torch),!!vSnowReady(),!!mapLandPic(),V.trail.length,
 V.seen.map(r=>r.id+':'+(r.known||0)).join()].join('|'); }
/** The whole picture, step by step. */
function* roadLandSteps(V,key){ const lay=(c,cv)=>c.drawImage(cv,0,0,ROADMAP.w,ROADMAP.h);
 const night=yield* landNight(),land=yield* landPaint(V),lit=roadMapCanvas(),out=roadMapCanvas(); landLight(lit.c,V); yield;
 lit.c.globalCompositeOperation='source-in'; lay(lit.c,land.cv); lit.c.globalCompositeOperation='source-over';
 landWarmth(lit.c,V); lay(out.c,night); lay(out.c,lit.cv); drawMapPath(out.c,V); drawMapLantern(out.c,V);
 out.cv.className='rm-land'; out.cv.setAttribute('aria-hidden','true'); _roadLand.key=key; return _roadLand.cv=out.cv; }
/** The picture for the map now; the same one as long as nothing on it has changed. */
function roadLandCanvas(V){ const key=roadLandKey(V);
 return _roadLand.cv&&_roadLand.key===key?_roadLand.cv:runSteps(roadLandSteps(V,key)); }
/** Hang the finished picture in the map's window: a copy, for Safari shows nothing of a canvas that was taken out of the page and put back
 *  unchanged. The copy before it gives its memory back at once. */
let _mapHung=/** @type {HTMLCanvasElement|null} */(null);
function mapHang(box,cv){ const p=/** @type {HTMLCanvasElement} */(cv.cloneNode()); p.getContext('2d').drawImage(cv,0,0);
 if(_mapHung)_mapHung.width=0; box.prepend(_mapHung=p); }
/** Paint the map in the pauses between frames once the party stands somewhere, before anybody opens it (scene-ahead.js). */
function roadMapAhead(){ let it=/** @type {any} */(null),at='';
 campPic(); mapLandPic(); vSnowReady(); // asking fetches them: here before the map's turn comes
 aheadJob('map',ms=>{ if(!EXP||!isExterior()||EXP.over||EXP.combat||EXP.roadLeg||scene().walking)return true;
  roadLook(); const V=roadMapView(),key=roadLandKey(V),end=performance.now()+ms; if(_roadLand.key===key)return true;
  if(at!==key){ at=key; it=roadLandSteps(V,key); }
  do{ if(it.next().done)return true; }while(performance.now()<end); return false; }); }
onCanvasesLost(()=>{ Object.assign(_roadLand,{key:'',cv:null,night:null}); vTreesLost(); });
