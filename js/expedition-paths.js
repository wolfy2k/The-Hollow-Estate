/* The Hollow Estate · js/expedition-paths.js
   The Mountain Road between two camps: the whole stretch is laid out at once, in one of four layouts (LAYOUTS): a long way,
   short ones with foes, where they cross and the turnings off them; how far the lantern shows them (docs/RULES.md 15).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Room.y is the lane a stop lies on (the map draws it, the signpost orders its boards by it); Room.x its place along the stretch. */
const LANE={calmTurn:-2,wide:-1.5,calm:-1,mid:0,short:1,shortTurn:2};
/** Where the one group of foes on the short way may stand, by the number of calm stops of the stretch: fewer stops than the calm way has.
    A stretch begun by an older save may be shorter than today's 4-6. @type {Record<number,number[]>} */
const FOES_AT={2:[2],3:[2,3],4:[2,3],5:[2,3,4],6:[2,3,4,5],7:[2,3,4,5]};
/** Index drawn from a list of weights that add up to 1. */
function weightedIndex(ws){ let r=Math.random(); const i=ws.findIndex(w=>(r-=w)<0); return i<0?ws.length-1:i; }
/** Lay out the stretch from this room to the next camp, in one of the layouts below. Every way ends at the camp. */
function layStretch(map,cur){
 const P=TUNE.exterior.paths,d0=cur.depth||0,st=stretchOf(d0,map),end=campDepthOf(st+1,map),n=end-d0-1,lay=layoutFor(map,st,n);
 const names=EXT_ROAD_NAMES.filter(x=>x!==cur.roadName).sort(()=>Math.random()-.5);
 /** @type {(d:number,lane:number,type:string,more?:any)=>any} */ const stop=(d,lane,type,more)=>{ const id=map.rooms.length;
  const r={id,x:d0+d,y:lane,type,depth:d0+Math.floor(d),roadName:names[id%names.length],expanded:true,branchIdx:1+lane/2,parent:cur.id,
   visited:false,scouted:true,cleared:false,curio:type==='curio'?pick(EXT_CURIOS).key:null,...more};
  map.rooms.push(r); map.adj.push([]); map.depth.push(r.depth); return r; };
 const link=(a,b)=>{ map.adj[a.id].push(b.id); map.edges.push([a.id,b.id]); };
 let find=Math.random()<.5; map.layout=lay;
 const quiet=(d,lane)=>{ const r=stop(d,lane,find?'curio':'empty'); find=Math.random()<P.alternate?!find:find; return r; };
 const foe=(d,lane,odds)=>stop(d,lane,'battle',{threat:1+weightedIndex(odds)});
 const camp=stop(n+1,LANE.mid,'milestone',{roadName:'Old Village Post-Road',camp:st+1,cleared:true,expanded:false});
 const W=LAYOUTS[lay]({P,n,cur,camp,quiet,foe,link}),{calm,foes}=W;
 link(cur,calm[1]||camp); for(let d=1;d<=n;d++)link(calm[d],calm[d+1]||camp);
 if(foes[0]){ link(W.fork||cur,foes[0]); link(foes[0],camp); }
 W.more?.(); const turns=addTurnings(calm,foes,n,stop,link,d0,camp,W);
 wagerHardBoard([...calm,...foes].filter(Boolean)); placePerson(map,cur,{calm,foes,turns,fork:W.fork||cur,stop,link},st);
}
/** Which layout this stretch has (paths.layouts: how often each): never the one before it again on the same trip; foes on every way only
    from Camp bothFrom on. The rest of a stretch begun by an older save may be too short for anything but two ways. */
function layoutFor(map,st,n){ const P=TUNE.exterior.paths; if(n<4)return 'two';
 const can=Object.keys(P.layouts).filter(k=>P.layouts[k]&&k!==map.layout&&(k!=='both'||st>=P.bothFrom)); if(!can.length)return 'two';
 const all=can.reduce((a,k)=>a+P.layouts[k],0); return can[weightedIndex(can.map(k=>P.layouts[k]/all))]; }
/** The layouts. calm = the long way from 1 to n, foes = the group on the short way, fork = where the short way leaves (else the camp
    behind), more = other links; turnLane = where a turning off the long way lies, turnFrom = its first stop that may have one. */
const LAYOUTS={
 /** A long way without foes, a short one with a fight, crossings between them. */
 two:({P,n,quiet,foe,link})=>{ const calm=longWay(n,quiet),at=n>1?[pick(FOES_AT[Math.min(n,7)])]:[];
  const foes=at.map(d=>foe(d,LANE.short,P.threat)); return {calm,foes,more:()=>crossWays(calm,foes,at,n,link)}; },
 /** One road first, then the same choice: the party makes it knowing how it fares. */
 late:({P,n,quiet,foe})=>{ const k=n>4?2:1,calm=longWay(n,quiet,d=>d>k?LANE.calm:LANE.mid);
  return {calm,foes:[foe(k+2,LANE.short,P.threat)],fork:calm[k],turnFrom:k}; },
 /** Three ways from the camp: no foes, a smaller group with a stop behind it, Hard foes and straight on. */
 three:({P,n,cur,camp,quiet,foe,link})=>{ const a=foe(2,LANE.mid,P.small),b=quiet(4,LANE.mid);
  return {calm:longWay(n,quiet),foes:[foe(3,LANE.short,[0,0,1])],more:()=>{ link(cur,a); link(a,b); link(b,camp); }}; },
 /** Foes on both ways: a smaller group on the long one, which swings wide, Hard foes on the short one. */
 both:({P,n,quiet,foe})=>{ const at=RI(2,n-1),lane=d=>d>1&&d<n?LANE.wide:LANE.calm;
  const calm=longWay(n,(d,l)=>d===at?foe(d,l,P.small):quiet(d,l),lane);
  return {calm,foes:[foe(RI(2,3),LANE.short,[0,0,1])],turnLane:LANE.mid}; }
};
/** The stops of the long way, 1 to n. */
function longWay(n,stop,lane=_d=>LANE.calm){ const calm=[]; for(let d=1;d<=n;d++)calm[d]=stop(d,lane(d)); return calm; }
/** Where one can change from one way to the other: some of the possible places, at least one. */
function crossWays(calm,foes,at,n,link){ const all=[];
 at.forEach((d,i)=>{ if(d<n)all.push([foes[i],calm[d+1]]); if(d>2)all.push([calm[d-2],foes[i]]); });
 const some=all.filter(()=>Math.random()<TUNE.exterior.paths.cross); if(!some.length&&all.length)some.push(pick(all));
 some.forEach(([a,b])=>link(a,b)); }
/** Turnings: one stop off a way with a stash or a lean-to, back on the same way at its next stop (on the short way: behind the foes, then
    the camp). At most one on each way. */
function addTurnings(calm,foes,n,stop,link,d0,camp,/** @type {any} */ W){
 const {turnFrom=1,turnLane=LANE.calmTurn}=W,P=TUNE.exterior.paths,free=[];
 if(n>1){ const k=RI(turnFrom,n-1); free.push([calm[k],calm[k+1],turnLane]); }
 if(foes[0])free.push([foes.at(-1),camp,LANE.shortTurn]);
 return free.sort(()=>Math.random()-.5).slice(0,weightedIndex(P.turnings)).map(([a,b,lane])=>{
  const t=stop((a.x+b.x)/2-d0,lane,Math.random()<P.leanTo?'rest':'treasure',{turning:true,depth:a.depth}); 
  link(a,t); link(t,b); return t; }); }
/** Every stop that can still be reached from a room, up to and with the next camp. */
function stopsAhead(id,map=EXP.map){ const seen=new Set(),todo=[...(map.adj[id]||[])];
 for(const i of todo){ if(seen.has(i))continue; seen.add(i); if(map.rooms[i].type!=='milestone')todo.push(...map.adj[i]); }
 return [...seen].map(i=>map.rooms[i]); }
/** Fewest and most crossroads from a room to the next camp. @returns {[number,number]} */
function legsToCamp(id,map=EXP.map){ const on=i=>(map.adj[i]||[]).filter(j=>map.rooms[j].x>map.rooms[i].x);
 const go=i=>{ if(map.rooms[i].type==='milestone')return [1,1]; const v=on(i).map(go);
  return v.length?[1+Math.min(...v.map(x=>x[0])),1+Math.max(...v.map(x=>x[1]))]:[1,1]; };
 const v=on(id).map(go); return v.length?[Math.min(...v.map(x=>x[0])),Math.max(...v.map(x=>x[1]))]:[0,0]; }
/** The light shows a piece of the road, and what was seen once stays on the map (Room.known: 1 = its kind, 2 = all): Radiant and Bright
    as far as paths.sight, Dim the next stops, Flickering only what kind they are, Pitch Black nothing. */
function roadLook(){ if(!isExterior()||EXP.over)return; const at=EXP.map.rooms[EXP.room],band=torchBand(),next=EXP.map.adj[EXP.room]||[];
 if(!at)return; if(EXP.map.guided>=stretchOf(at.depth||0))for(const r of stopsAhead(EXP.room))r.known=2; // the wounded traveller's map
 if(!band)return; const far=TUNE.exterior.paths.sight[band],how=band===1?1:2;
 for(const r of stopsAhead(EXP.room))if(next.includes(r.id)||(far>0&&r.x<=at.x+far))r.known=Math.max(r.known||0,how); }
/** The light a board of the road is read in: a stop seen before is remembered, whatever the lantern does now. */
function boardLight(r){ return Math.max(torchBand(),r&&r.known||0); }
/** The way the party has come since the last camp: rooms, oldest first. */
function roadTrail(base,map=EXP.map){ const out=[]; let r=map.rooms[EXP.room];
 while(r&&(r.depth||0)>=base&&!out.includes(r)){ out.unshift(r); r=map.rooms[r.parent??-1]; } return out; }
/** What befalls the party between two crossroads, in the light of this walk (TUNE.exterior.events): one roll, one thing at most.
    An ambush never beside foes on a signpost, into a turning or a camp, and once a stretch (map.ambush: the stop where a lured one
    waits, -1 once it has struck); a trap never beside foes. What may not happen here leaves a quiet walk. */
function roadEvent(map,to,from,band=torchBand()){ const E=TUNE.exterior.events,st=stretchOf(to.depth||0,map),A=map.ambush=map.ambush||{};
 const foes=to.type==='battle'||from.type==='battle',calm=!foes&&!to.turning&&to.type!=='milestone';
 if(calm&&A[st]>0&&A[st]===to.depth){ A[st]=-1; return 'ambush'; }
 let u=Math.random();
 for(const k of /** @type {RoadEvent[]} */(['ambush','curio','blocked','trap'])){ if((u-=E[k][band])>=0)continue;
  if(k==='ambush'){ if(!calm||A[st])return null; A[st]=-1; }
  return k==='trap'&&foes?null:k; }
 return null; }
/** After fleeing a roadside ambush: it was a random event, not a board promise, so the stretch may bring another at the normal
    odds. Foes on a signpost board are never rolled again: they keep their crossroads. */
function forgetAmbush(map,depth){ if(map.ambush)delete map.ambush[stretchOf(depth,map)]; }
