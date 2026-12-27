/* The Hollow Estate · js/village-ways.js
   Map village: how the places lie off the Mountain Road. Each has its own way in (short, winding, a switchback), its own
   clearing in the forest, and the road itself swings aside for it.
   STATIC: the same in every campaign and at every stage, like the forest that is cut to it.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Each place in road cells seen from its camp: `at` = [along the road, out from its middle], `by` = the bends of the way there
 *  after the camp (every way leaves from the camp's own fire: owner, 2026-12-27), `r` = the open ground round it,
 *  `swing` = how far the road bends away from it. */
const VLOC_WAY={
 toll:{at:[1.1,3.05],by:[[.1,1.1],[.4,1.8]],r:1.45,swing:0.6}, // by the road, where a toll is taken
 estate:{at:[1.9,3.75],by:[[-.1,1.1],[-.9,1.6],[-.6,2.9]],r:1.6,swing:1.3}, // a long drive
 bridewell:{at:[1.6,3.9],by:[[.1,1],[.6,1.35],[.5,1.95],[-.8,2.15],[-1.2,2.9]],r:1.1,swing:1.35}, // round behind the trees
 mine:{at:[1.75,3.4],by:[[.2,1.15],[-.7,1.5],[-1,2.6],[-.5,3.9]],r:1.45,swing:1.25}, // the ore road, wide bends
 keep:{at:[1.9,3.45],by:[[0,1],[-.9,1.1],[-1.15,1.75],[-.3,2],[-.35,2.6],[-1.1,2.85],[-.7,3.9]],r:1.1,swing:1.35}, // a climb in zigzags
 summit:{at:[1.95,3.7],by:[[-.1,1],[-1,1.1],[-1.3,1.7],[-.45,1.95],[-.45,2.5],[-1.1,2.75],[-.6,3.4]],r:1.35,swing:1.3}};
const _vWays=new Map();
/** Every place on the map: {id, x, y, r, foot, pts} in world cells; foot = the lower edge of its picture,
 *  pts = the smooth line of its way, from its camp to its door. */
function vLocWays(portrait){ if(_vWays.has(portrait))return _vWays.get(portrait);
 const g={portrait},out=LOCATIONS.map(l=>{ const W=VLOC_WAY[l.id],u0=vCampU(locationCamp(l)),size=vLocSize(l);
  const most=portrait?VMID-(VMARGIN-VSTYLE.compactMargin)-size.bw/2-.1:9; // upright, a picture must fit between the road and the edge
  const [x,y]=vPt(g,u0+W.at[0],VMID+l.side*Math.min(W.at[1],most)),left=portrait&&l.side<0?1:-1; // the painted doors look left
  const line=[vPt(g,u0,VMID+vRoadWave(u0)),...W.by.map(([du,s])=>vPt(g,u0+du,VMID+l.side*Math.min(s,most+.6)))];
  return {id:l.id,x,y,r:W.r,foot:y+size.bh/2,pts:
   vSmoothLine([...line,[x+left*size.bw*.42,y+size.bh*.3],[x+left*.35,y+size.bh*.27]])}; });
 _vWays.set(portrait,out); return out; }
/** Static location spots [x, y]: a location's clearing exists whether or not it is discovered yet. */
const vLocSpots=portrait=>vLocWays(portrait).map(w=>[w.x,w.y]);
/** The open ground of the places, for vClearing: round each (more in front of it, or treetops would stick out under its name;
 *  behind it the trees stand close)
 *  and a narrow cut along its way. */
function vLocClear(portrait){ return vLocWays(portrait).flatMap(w=>[[w.x,w.y+.55,w.r],[w.x-.5,w.foot+.85,.55],[w.x+.5,w.foot+.85,.55],
 ...w.pts.filter((p,i)=>i%2===0).map(p=>[p[0],p[1]+.24,.16])]); }
/** Is a point (world cells) nearer than d to a way? */
const vNearWay=(portrait,x,y,d)=>vLocWays(portrait).some(w=>w.pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<d));
/** How far the Mountain Road leans aside at u: away from the places, so that there is a wood between it and them. */
let _vSwing=/** @type {number[][]|null} */(null);
function vRoadSwing(u){ let s=0;
 if(!_vSwing)_vSwing=LOCATIONS.map(l=>{ const W=VLOC_WAY[l.id];
  return [vCampU(locationCamp(l))+W.at[0]*.6,-l.side*W.swing]; });
 for(const [at,by] of _vSwing){ const d=Math.abs(u-at)/2.7; if(d<2.6)s+=by*Math.exp(-d*d); }
 return s; }
