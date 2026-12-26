/* The Hollow Estate · js/village-lands.js
   How the Mountain Road looks on the village map as it goes on: the land of each region (TUNE.exterior.regions) between two camps,
   painted into the ground as far as the party has been, and the camps, no two neighbours alike, the furthest one the liveliest.
   Nothing names a region. Purely cosmetic (no game RNG). Pictures: dev/make_lands.py, dev/make_camps.py.
   Classic script (not a module): loaded after village-wilds.js. */
'use strict';
/* ---- The land ---- */
/** The pieces on assets/v-lands.webp: [x, y, w, h], with VLAND_PAD px around each for its own shadow (printed by dev/make_lands.py). */
const VLAND_SHEET={wagon:[0,0,239,264],hut:[239,0,263,239],shed:[502,0,203,221],column:[0,264,156,191],dome:[156,264,378,174],
 cliff:[534,264,193,175],crag:[0,455,246,164],gate:[246,455,148,150],chapel:[394,455,118,149],heap:[512,455,170,106],
 cart:[682,455,99,102],logs:[0,619,142,100],ruin:[142,619,116,100],grave:[258,619,69,93],rocks:[327,619,98,86],stump:[425,619,70,85],
 cordwood:[495,619,101,84],stone1:[596,619,62,79],stone2:[658,619,61,76],boulder:[719,619,81,73],butt:[0,719,68,66],
 barrel:[68,719,74,65]};
const VLAND_PAD=12;
/** What a region shows, one entry of `sets` for each stretch in turn: the landmark in its own clearing at the forest's edge and what
 *  stands with it, as [name, cells right, cells back, width in cells] (the same on the screen whichever way the road runs). A big
 *  piece is used ONCE on the road (owner: repeated it looks cheap); only trees, reeds, pools and small stones come again.
 *  small: what may lie across the road [name, width]; wash: its colour on the snow.
 *  Drawn rather than painted: pool (ice), reeds, dead (a bare tree). */
const VLANDS={
 woods:{wash:'92,74,58',sets:[
   [['logs',-.2,.2,.86],['butt',.55,-.1,.27],['butt',-.75,-.3,.23]],
   [['cordwood',.2,.2,.62],['stump',-.45,-.05,.31]],
   [['hut',.05,.25,1.35],['dead',-.95,.3,.7]]],small:[['butt',.27]]},
 bog:{wash:'62,86,78',sets:[
   [['pool',0,0,1.7],['reeds',-.75,-.2,.34],['dead',.8,.5,.72]],
   [['wagon',-.1,.15,1.05],['pool',.85,-.2,.7],['reeds',-.75,-.1,.32]],
   [['pool',-.55,.2,1],['pool',.55,-.15,.8],['dead',.1,.6,.8]]],small:[['reeds',.3],['dead',.5]]},
 quarry:{wash:'70,80,94',sets:[
   [['heap',-.25,.2,1.05],['cart',.5,-.05,.44]],
   [['crag',0,.3,1.95],['rocks',-.85,.05,.45]],
   [['shed',0,.2,1.1],['boulder',.75,0,.38]]],
  small:[['boulder',.4]]},
 graves:{wash:'66,72,98',sets:[
   [['chapel',.1,.3,.82],['stone1',-.6,0,.24],['grave',-.25,-.35,.25]],
   [['ruin',-.3,.3,.95],['stone2',.5,0,.24]],
   [['gate',0,.2,.95],['stone1',.75,.25,.23],['grave',-.75,.1,.26]]],small:[['grave',.27],['stone1',.23]]},
 ridge:{wash:'84,98,120',sets:[
   [['rocks',-.2,.2,.85],['dead',.6,.35,.7]],
   [['cliff',0,.25,1.5],['dead',.95,.05,.66]]],
  small:[['boulder',.42]]},
 water:{wash:'58,92,112',sets:[
   [['pool',0,0,2],['reeds',-.85,-.1,.34]],
   [['pool',-.1,.05,1.35],['barrel',.75,-.1,.34],['reeds',-.8,.2,.32]]],
  small:[['reeds',.3]]},
 steps:{wash:'74,82,96',sets:[
   [['column',0,.2,.95],['boulder',.7,-.05,.36]],
   [['dead',-.5,.3,.8],['boulder',.1,.1,.55],['dead',.7,.4,.62]]],
  small:[['boulder',.36]]},
 pass:{wash:'70,78,102',sets:[
   [['stone2',-.45,.15,.25],['grave',0,0,.29],['stone1',.45,.2,.25],['dead',.1,.65,.85]],
   [['dead',-.6,.3,.75],['grave',-.1,-.1,.27]]],small:[['grave',.27]]},
 heights:{wash:'112,130,156',sets:[
   [['dome',0,.25,2.4]],
   [['dead',-.3,.35,.7],['boulder',.35,0,.5]]],
  small:[['boulder',.4]]}};
/** The region of the road between camp k and the next ('' = the fields before the woods: walls and fences, as ever). */
const vLandOf=k=>TUNE.exterior.regions.reduce((id,r)=>r.from<=k?r.id:id,'');
/** The set of the stretch after camp k; past the end of a region's list only its quiet last one comes again. */
function vLandSet(k){ const R=TUNE.exterior.regions.filter(r=>r.from<=k).pop(),S=VLANDS[R.id].sets;
 return S[Math.min(k-R.from,S.length-1)]; }
/** The sheet; null while it is still coming (then the ground is painted again: villageTerrainKey). */
const vLandsReady=()=>picOf('assets/v-lands.webp',vSnowCame);
/** The big place of the stretch after camp k: [u, v, side] on the side of the road where nothing else is (null = no room).
 *  STATIC, like a location's clearing: the forest is open there whether or not anybody has been so far. */
function vLandSpot(portrait,k){ if(!vLandOf(k))return null; const g={portrait},u=vCampU(k)+V_CAMPGAP/2,first=villageHash('land'+k)%2?1:-1;
 for(const sg of [first,-first]){ const v=VMID+vRoadWave(u)+sg*VSTYLE.landSide,[x,y]=vPt(g,u,v);
  const others=[...vLocSpots(portrait),...vPlotBase(portrait).map(p=>[p.x,p.y])];
  if(!others.some(p=>Math.hypot(p[0]-x,p[1]-y)<VSTYLE.landFree))return [u,v,sg]; }
 return null; }
/** Everything of the land that is there: whole stretches between camps the party has already walked. `flat` lies on the snow. */
function vLandItems(geo){ const out=[],taken=vRoadSideItems(geo).map(d=>[d.x+(d.t==='fence'?.5:0),d.y+(d.t==='fence'?.5:0),.55]);
 const add=(n,u,v,w,r)=>{ const [x,y]=vPt(geo,u,v); out.push({t:n==='dead'?'tree':'land',n,x,y,w,s:w,k:6+((r()*3)|0),
  flip:r()<.5,flat:n==='pool',sortY:y}); };
 for(let k=1;k<geo.best;k++){ const L=VLANDS[vLandOf(k)]; if(!L)continue;
   const r=villageRng(villageHash('lands'+k)),at=vLandSpot(geo.portrait,k);
  if(at){ const [px,py]=vPt(geo,at[0],at[1]),mir=r()<.5?-1:1;
   for(const [n,du,dv,w] of vLandSet(k)){ const jx=(r()-.5)*.2,jy=(r()-.5)*.14,q=.9+r()*.22;
    add(n,...vUV(geo,px+du*mir+jx,py-dv*.8+jy),w*q,r); } }
  if(r()<VSTYLE.landBare)continue; // one small thing across the road, or nothing: the snow needs room
  const [n,w]=L.small[(r()*L.small.length)|0],sg=at?-at[2]:r()<.5?-1:1,off=.8+w*.3+r()*.5;
  for(let i=0;i<4;i++){ const u=vCampU(k)+V_CAMPGAP/2+(r()-.5)*1.2,v=VMID+vRoadWave(u)+sg*off,[x,y]=vPt(geo,u,v);
   if(u>vCampU(k+1)-1.3&&LOCATIONS.some((l,j)=>locationCamp(l)===k+1&&(j%2?1:-1)===sg))continue; // the lane to a location
   if(!taken.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]+w*.4)){ add(n,u,v,w,r); break; } } }
 return out; }
/** The colour of the land on the snow of the stretches that have been walked, and the ice that lies flat on it. */
function vPaintLands(c,geo,items){
 for(let k=1;k<geo.best;k++){ const L=VLANDS[vLandOf(k)]; if(!L)continue; const r=villageRng(villageHash('wash'+k));
  for(let i=0;i<7;i++){ const u=vCampU(k)+(i+.5)/7*V_CAMPGAP,[x,y]=vPt(geo,u,VMID+vRoadWave(u)+(r()-.5)*2.6);
    vBrush(c,x,y,1.1+r()*.9,L.wash,.17); } }
 for(const d of items)if(d.flat)vPool(c,d.x,d.y,d.w); }
/** A frozen pool w cells wide: a dark hole in the snow with milky ice, cracks and a lit edge of snow. */
function vPool(c,x,y,w){ const r=villageRng(villageHash('pool'+x.toFixed(1)+y.toFixed(1))),n=11,pts=[];
 for(let i=0;i<n;i++){ const a=i/n*6.283,q=.82+r()*.3; pts.push([Math.cos(a)*w*.5*q,Math.sin(a)*w*.23*q]); }
 const trace=(k,dy)=>{ c.beginPath(); for(let i=0;i<=n;i++){ const p=pts[i%n],q=pts[(i+1)%n],mx=(p[0]+q[0])/2*k,my=(p[1]+q[1])/2*k+dy;
  if(i)c.quadraticCurveTo(p[0]*k,p[1]*k+dy,mx,my); else c.moveTo(mx,my); } c.closePath(); };
 c.save(); c.translate(x,y);
 trace(1.1,.012); c.fillStyle='rgba(232,243,254,.62)'; c.fill(); trace(1.02,-.012); c.fillStyle='rgba(14,24,38,.9)'; c.fill();
 trace(.97,.012); c.save(); c.clip(); const g=c.createLinearGradient(0,-w*.24,0,w*.24);
 g.addColorStop(0,'#1d3345'); g.addColorStop(.5,'#3d6076'); g.addColorStop(1,'#7f9fb2'); c.fillStyle=g; c.fillRect(-w,-w,2*w,2*w);
 c.fillStyle='rgba(214,234,246,.3)'; for(let i=0;i<4;i++){ c.beginPath();
   c.ellipse((r()-.5)*w*.7,(r()-.4)*w*.3,w*(.08+r()*.12),w*.022,-.12,0,6.283); c.fill(); }
 c.strokeStyle='rgba(226,241,250,.6)'; c.lineWidth=.011;
 for(let i=0;i<3;i++){ let px=(r()-.5)*w*.5,py=(r()-.5)*w*.2; const a=r()*6.283; c.beginPath(); c.moveTo(px,py);
  for(let j=0;j<4;j++){ px+=Math.cos(a+(r()-.5)*1.2)*w*.11; py+=Math.sin(a+(r()-.5)*1.2)*w*.05; c.lineTo(px,py); } c.stroke(); }
 c.restore(); c.restore(); }
/** One standing piece of the land, its foot at (x, y); its shadow is a part of the picture. */
function vLandPiece(c,d){ if(d.flat)return;
 if(d.n==='reeds'){ const r=vSpotRng(d.x,d.y); for(let i=0;i<3;i++)vBush(c,d.x+(i-1)*.12,d.y+(i%2)*.05,d.w*(.8+r()*.4),r,true); return; }
 const P=VLAND_SHEET[d.n],im=vLandsReady(); if(!P||!im)return; const q=d.w/(P[2]-2*VLAND_PAD); // cells a pixel
 c.save(); c.translate(d.x,d.y); if(d.flip)c.scale(-1,1);
 c.drawImage(im,P[0],P[1],P[2],P[3],-P[2]*q/2,-(P[3]-VLAND_PAD)*q,P[2]*q,P[3]*q); c.restore(); }

/* ---- The camps ---- */
/** What stands in camp 1, 2, 3 ... (then again), '<' = the other way round: neighbours never look alike. */
const VCAMP_LOOK=['chest','sacks<','tents','chest<','coach','sacks','tents<','coach<'];
/** A camp. Nobody has been there yet: cold. The furthest one is the liveliest: a tall fire, a banner, a man on watch. The fires of
 *  those left behind burn low. */
function villageCampArt(k,best){ const look=VCAMP_LOOK[(k-1)%VCAMP_LOOK.length],n=look.replace('<',''),cold=k>best;
 const art=`<img class="vcamp-art" src="assets/v-camp-${n}${cold?'-cold':''}.webp" alt="" draggable="false">`,cls=look===n?'':' flip';
 if(cold)return `<span class="vcamp-in${cls}">${art}</span>`;
 const last=k===best,near=best-k<3,fire='<img class="vcamp-fire" src="assets/v-camp-fire.webp" alt="" draggable="false">';
 const flag=last?'<i class="vcamp-flag"><i></i></i>':'',smoke=near?'<i class="vsmoke vcs"></i>':'';
 return `<span class="vcamp-in${cls}${last?' last':near?'':' low'}">${flag}${art}<i class="vcamp-glow"></i>${fire}${smoke}</span>`
  +(last?`<i class="vcamp-watch${cls}">${villageWalkerSVG('watch',VWALK_CLOAKS[5],1)}</i>`:''); }
