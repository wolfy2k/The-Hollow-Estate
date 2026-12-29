/* The Hollow Estate · js/scene-interior-mine-decor.js
   What stands in the chambers of the Drowned Mine: pieces on the rock face (side drifts, ore, lagging, tools, bullion, the saint's
   altar, pumps, the wheel slot, a cave-in) and pieces on the floor. Painted pictures (docs/ROOM-ART.md), set like the estate's
   furniture (scene-room-art.js); flames, glints and the turning wheel are drawn live.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** @type {Record<string,WallPiece>} */
const MINE_WALL={sprags:{n:['sprags'],W:.98,H:2.31,w:1,h:.56,turn:true},
 oreface:{n:['oreface','oreface.ore'],W:1.62,H:3.09,w:1.16,h:.8},
 sidedrift:{n:['sidedrift'],W:1.84,H:2.5,w:1.1,h:.66,hole:true,lit:[[.08,1.36,.42,170]]},
 lagging:{n:['lagging'],W:1.65,H:2.47,w:1.08,h:.62},tools:{n:['tools'],W:1.48,H:2.45,w:1.02,h:.61,turn:true},
 tallies:{n:['tallies'],W:1.4,H:2.78,w:.92,h:.7},
 bullion:{n:['bullion'],W:1.58,H:2.42,w:1.04,h:.6,
  gl:[[0,1.7,.4],[-.3,.7,.3]]},
 altar:{n:['altar'],W:1.56,H:2.66,w:1.04,h:.67,hole:true,
  lit:[[-.6,.95,.72,120],[-.45,.86,.72,120],[.46,.9,.72,120],[.61,.98,.72,120]]},
 votives:{n:['votives'],W:.89,H:2.7,w:.84,h:.68},pump:{n:['pump'],W:1.55,H:3.55,w:1.02,h:.92},
 cavein:{n:['cavein'],W:2.8,H:2.54,w:1.24,h:.66,hole:true,lit:[[-.62,.24,.6,130]]}};
for(const k in MINE_WALL)MINE_WALL[k].of='mine';
const MINE_PIECES=()=>({...roomKinds(MINE_WALL,roomWall),oreface:mineOreFace,lamp:mineLamp,crystals:mineCluster,
 wheelslot:mineWheelSlot,post:minePost});
const MINE_FLOOR=/** @type {typeof ROOM_FLOOR} */({cartnear:{n:['cartnear'],of:'mine',r:78},timbers:{n:['timbers'],of:'mine',r:84},
 spoil:{n:['spoil'],of:'mine',r:92},ingots:{n:['ingots'],of:'mine',r:70}});
const MINE_FLOOR_PIECES=()=>roomKinds(MINE_FLOOR,roomFloor);
/** Pit prop beside a doorway, from the floor to the roof. */
function minePost(q,g,it){ const H=g.J-g.T; roomPiece(q,'mine','post',it.x,H,clamp(g.U*.05,9,20)/.21,g.U*.925/3.56); }
/** The ore face: broken rock of the wall's own colour, the ore in it bright. */
function mineOreFace(q,g,it,out,pal){ const {kx,ky,y}=roomWallAt(g,it,'oreface',MINE_WALL.oreface),k=extHash(it.seed*1.3+2)>.5?-kx:kx;
 q.save(); q.shadowColor='rgba(2,3,6,.8)'; q.shadowBlur=20; roomPiece(q,'mine','oreface',it.x,y,k,ky,pal.rock); q.restore();
 roomPiece(q,'mine','oreface.ore',it.x,y,k,ky);
 for(const [a,b,r] of [[.1,1.95,.42],[-.36,2.22,.24],[.42,2.36,.2]])out.glints.push({x:g.xL+it.x+a*k,y:g.T+y-b*ky,r:r*kx}); }
/** Miner's lamp on a hook (its flame is drawn live). */
function mineLamp(q,g,it,out){ const k=clamp(g.U/390,.6,1.15),x=it.x,y=g.J-g.T-g.U*.5; out.flames.push({x:g.xL+x,y:g.T+y-1*k,k,r:176});
 roomPiece(q,'mine','lamp',x,y,k*82); }
/** A clump of crystals grown out of a crack. */
function mineCluster(q,g,it,out){ const r=it.w*.5,x=it.x,y=g.J-g.T-g.U*(.3+.25*extHash(it.seed));
 roomPiece(q,'mine','crystals',x,y,r*2.1*(extHash(it.seed*1.7)>.5?1:-1)); out.glints.push({x:g.xL+x,y:g.T+y-r*.4,r:r*1.3}); }
/** Masonry slot for the great wheel (the wheel itself turns live: mineWheel); one lamp always burns beside it. */
function mineWheelSlot(q,g,it,out){ const H=g.J-g.T,R0=it.w/2,k=R0/1.56,x=it.x; out.wheel={x:g.xL+x,y:g.T+H-R0*.78,r:R0};
 q.fillStyle='#07090d'; q.fillRect(x-1.7*k,H-3.2*k,3.4*k,3.2*k);
 roomPiece(q,'mine','slot',x,H,k,Math.min(k,g.U*.925/3.46)); mineLamp(q,g,{x:x+R0*1.12},out); }
