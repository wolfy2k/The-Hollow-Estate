/* The Hollow Estate · js/village-lands.js
   How the Mountain Road looks on the village map as it goes on: the land of each region (TUNE.exterior.regions) between two camps,
   painted into the ground as far as the party has been, and the camps, no two neighbours alike, the furthest one the liveliest.
   Nothing names a region. Purely cosmetic (no game RNG). Pictures: dev/make_lands.py, dev/make_camps.py.
   Classic script (not a module): loaded after village-wilds.js. */
'use strict';
/* ---- The land ---- */
/** The pieces on assets/v-lands.webp: [x, y, w, h] (printed by dev/make_lands.py). */
const VLAND_SHEET={crag:[0,0,222,140],rocks:[224,0,74,62],boulder:[300,0,57,49],heap:[359,0,146,82],cart:[507,0,75,78],logs:[0,142,118,76],
 butt:[120,142,44,42],chapel:[166,142,94,125],stone1:[262,142,38,55],stone2:[302,142,37,52],grave:[341,142,45,69],ruin:[388,142,92,76]};
/** What a region shows. sets: the big thing in its own clearing at the forest's edge (in turn), as pieces [name, cells right,
 *  cells back, width in cells] (the same on the screen whichever way the road runs); small: what lies by the road [name, width];
 *  wash: its colour on the snow.
 *  Drawn rather than painted: pool (ice), reeds, dead (a bare tree). */
const VLANDS={
 woods:{wash:'92,74,58',sets:[[['logs',-.2,.2,.86],['butt',.55,-.1,.27],['butt',-.75,-.3,.23]],
   [['logs',.35,.1,.8],['dead',-.5,.35,.66]]],
  small:[['butt',.27],['logs',.6]]},
 bog:{wash:'62,86,78',sets:[[['pool',0,0,1.7],['reeds',-.75,-.2,.34],['dead',.8,.5,.72]],[['pool',.1,0,1.2],['reeds',.6,.15,.34]]],
  small:[['reeds',.3],['dead',.5]]},
 quarry:{wash:'70,80,94',sets:[[['crag',0,.3,1.95],['rocks',-.85,.1,.5]],[['heap',-.25,.2,1.05],['cart',.5,-.05,.44]]],
  small:[['rocks',.5],['boulder',.4]]},
 graves:{wash:'66,72,98',sets:[[['chapel',.1,.3,.82],['stone1',-.6,0,.24],['grave',-.25,-.35,.25]],
   [['ruin',-.3,.3,.95],['stone2',.5,0,.24]]],
  small:[['grave',.27],['stone1',.23]]},
 ridge:{wash:'84,98,120',sets:[[['crag',.05,.3,2.1],['dead',.95,.05,.66]],[['rocks',-.2,.2,.95],['dead',.6,.35,.7]]],
  small:[['boulder',.44]]},
 water:{wash:'58,92,112',sets:[[['pool',0,0,2],['reeds',-.85,-.1,.34]]],small:[['reeds',.3]]},
 steps:{wash:'74,82,96',sets:[[['ruin',-.35,.2,.95],['rocks',.55,0,.5]]],small:[['boulder',.4]]},
 pass:{wash:'70,78,102',sets:[[['crag',.1,.3,1.8],['grave',-.7,-.1,.27]]],small:[['grave',.27]]},
 heights:{wash:'112,130,156',sets:[[['crag',-.1,.35,2.2],['rocks',.8,0,.62]],[['rocks',-.1,.25,1.1],['dead',.7,.3,.6]]],
  small:[['boulder',.46]]}};
/** The region of the road between camp k and the next ('' = the fields before the woods: walls and fences, as ever). */
const vLandOf=k=>TUNE.exterior.regions.reduce((id,r)=>r.from<=k?r.id:id,'');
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
   for(const [n,du,dv,w] of L.sets[k%L.sets.length]){ const jx=(r()-.5)*.2,jy=(r()-.5)*.14,q=.9+r()*.22;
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
/** One standing piece of the land, its foot at (x, y). */
function vLandPiece(c,d){ if(d.flat)return;
 if(d.n==='reeds'){ const r=vSpotRng(d.x,d.y); for(let i=0;i<3;i++)vBush(c,d.x+(i-1)*.12,d.y+(i%2)*.05,d.w*(.8+r()*.4),r,true); return; }
 const P=VLAND_SHEET[d.n],im=vLandsReady(); if(!P||!im)return; const h=d.w*P[3]/P[2];
 c.save(); c.translate(d.x,d.y); c.fillStyle='rgba(3,7,14,.34)'; c.beginPath();
   c.ellipse(d.w*.03,-h*.06,d.w*.47,Math.min(.1,d.w*.11),0,0,6.283); c.fill();
 if(d.flip)c.scale(-1,1); c.drawImage(im,P[0],P[1],P[2],P[3],-d.w/2,-h,d.w,h*1.02); c.restore(); }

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
