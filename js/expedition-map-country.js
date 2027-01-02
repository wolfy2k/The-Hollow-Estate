/* The Hollow Estate · js/expedition-map-country.js
   What grows and lies round the ways of the road map in each of the nine lands (LANDS, js/scene-exterior-lands.js), made of the
   pieces of the village map. Only where the lantern has shown it: what nobody knows stays the same dark forest (landNight).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** wood: share of the forest's trees left standing, tree: of which kinds (default: the forest's own), small: their size; wash: colour
 *  on the snow, deep: how strong; put: [piece, how often, width in cells], some: share of places that hold one, one: a piece that stands
 *  only once; lake: ice reaches under the ways. Ids as in TUNE.exterior.regions; none: forest. */
const MAPLANDS=/** @type {Record<string,any>} */({
 bog:{wood:.16,tree:['snag','birch','snag'],wash:'58,84,72',put:[['pool',4,.95],['reeds',5,.3],['pool',2,.6]]},
 quarry:{wood:.07,wash:'64,74,90',put:[['crag',3,.95],['crag',3,.6],['dome',2,.9]]},
 graves:{wood:.16,tree:['birch','snag','young'],wash:'66,72,98',some:.4,put:[['grave',3,.24],['grave',2,.29]],one:['chapel',.6]},
 ridge:{wood:.2,tree:['wind','wind','young'],wash:'78,92,116',put:[['cliff',4,.75],['cliff',2,.5],['dome',2,.7]]},
 water:{wood:.05,tree:['birch','snag'],deep:.2,wash:'52,90,116',lake:true,put:[['reeds',4,.3]],some:.4},
 steps:{wood:.06,wash:'74,82,96',put:[['column',3,.55],['column',3,.38],['crag',2,.5]]},
 pass:{wood:.12,tree:['snag','snag','wind'],deep:.24,wash:'82,62,122',put:[['cliff',5,.85],['cliff',3,.55]]},
 heights:{wood:.3,tree:['young','sapling','sapling'],small:.85,wash:'196,212,232',some:.3,put:[['dome',1,1.2]]}});
/** The land of the stretch on the map. */
const mapLand=V=>MAPLANDS[extLandId(V.here.depth||0)]||null;
/** The colour of the land over the snow. */
function mapWash(c,W,H,land){ const r=villageRng(91); for(let i=0;i<46;i++)vBrush(c,r()*W,r()*H,.9+r()*1.1,land.wash,land.deep||.13); }
/** The frozen lake under the ways, in cells: [x, y, width], each with its own shore. */
function mapLake(c){ for(const [x,y,w] of [[1.1,2.2,2.6],[2.5,6.5,3.6],[3.9,4.2,2.5],[6.6,2.3,3],[6.9,6.2,3],[9,4.2,2.2]])vPool(c,x,y,w); }
/** Does a tree of the forest stand in this land too, and which? roll: 0..1, its own for every place. */
function mapTree(land,roll,k){ if(roll>=land.wood)return null; if(!land.tree)return k;
 const t=land.tree[Math.floor(roll/land.wood*land.tree.length)];
 return t==='birch'?vLoneTree(6+Math.floor(roll*997)%3):t+'-0-'+Math.floor(roll*997)%2; }
/** The pieces that lie on the land of this stretch, clear of each other and of all its ways and stops, known or not: so they stand
 *  still while the map is uncovered (landForest shows those the light has reached). */
function mapPieces(V,W,H,land){ const S=ROADMAP.cell,M=EXP.map,out=[],no=extLevel(V.here.depth||0);
 const all=land.put.flatMap(([n,k,w])=>Array(k).fill([n,w]));
 const cell=([x,y])=>[x/S,y/S],stops=V.rooms.map(r=>cell(V.at(r))),far=(list,x,y)=>Math.min(9,...list.map(p=>Math.hypot(p[0]-x,p[1]-y)));
 const pts=V.rooms.flatMap(a=>(M.adj[a.id]||[]).flatMap(id=>roadCurve(V.at(a),V.at(M.rooms[id]),a.id+id*.7).map(cell)));
 const free=(x,y,r)=>far(pts,x,y)>r+.14&&far(stops,x,y)>r+.42;
 const put=(n,w,x,y,r)=>{ if(free(x,y-(n==='pool'?0:w*.24),n==='pool'?w*.33:w*.5+.1)
  &&!out.some(p=>Math.hypot(p.x-x,(p.y-y)*1.5)<(p.w+w)*.54))
  out.push({n,x,y,w,flip:r()<.5,flat:n==='pool'}); };
 if(land.one){ const [n,w]=land.one,at=/** @type {number[][]} */([]); // the free place nearest to the middle of the picture
  for(let y=1;y<H;y+=.25)for(let x=1;x<W;x+=.25)if(free(x,y-w*.24,w*.5+.1))at.push([Math.hypot(x-W*.4,y-H*.5),x,y]);
  at.sort((a,b)=>a[0]-b[0]); if(at[0])put(n,w,at[0][1],at[0][2],villageRng(no)); }
 for(let j=0;j*.42<H+.3;j++)for(let i=0;i*.55<W+.3;i++){ const r=villageRng(i*6151+j*92821+no*31+13);
  const x=i*.55+(r()-.5)*.4,y=.3+j*.42+(r()-.5)*.3;
  const [n,w]=all[Math.floor(r()*all.length)]; if(r()<(land.some||.72))put(n,w*(.85+r()*.3),x,y,r); }
 return out.sort((a,b)=>a.y-b.y); }
