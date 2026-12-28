/* The Hollow Estate · js/expedition-map.js
   The road map panel (M): the stretch between two camps, as far as the lantern has shown it (roadLook, js/expedition-paths.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** What the map draws now: the stretch's rooms with their place, the way walked, what lies ahead (at the run's last camp: the
    stretch behind), the ways the party knows of and the spot where it stands. */
function roadMapView(){
 const M=EXP.map,R0=ROADMAP,st=Math.max(EXP.startCamp||0,stretchOf(EXP.depth||0)-(atLastCamp()?1:0));
 const d0=campDepthOf(st),d1=campDepthOf(st+1),here=M.rooms[EXP.room],trail=roadTrail(d0);
 const ahead=new Set(stopsAhead(EXP.room)),next=M.adj[EXP.room]||[],leg=EXP.roadLeg,on=leg&&!leg.resolved?leg.to:null;
 const rooms=M.rooms.filter(r=>r.depth>=d0&&r.depth<=d1);
 const at=r=>[R0.pad+(r.x-d0)/(d1-d0)*(R0.w-2*R0.pad),r.type==='milestone'||r.type==='entrance'?R0.lane[0]
  :R0.lane[r.y]??R0.lane[0]+((r.branchIdx??1)-1)*70]; // a run saved on the older road has no lanes
 const seen=rooms.filter(r=>trail.includes(r)||!!r.known||r.type==='milestone');
 const ways=roadMapWays({M,rooms,trail,ahead,at,here}),now=ways.find(w=>w.a===here&&w.b.id===on);
 return {rooms,trail,ahead,next,on,at,seen,ways,here,spot:now?now.pts[now.stub?6:11]:at(here)}; }
/** The ways the party knows of: walked, seen, or only that one leads on out of the light (stub: its beginning). */
function roadMapWays({M,rooms,trail,ahead,at,here}){ const out=[],S=ROADMAP.cell;
 for(const a of rooms)for(const id of M.adj[a.id]||[]){ const b=M.rooms[id],i=trail.indexOf(a),walked=i>=0&&trail[i+1]===b;
  const seen=walked||!!((a.known||i>=0)&&b.known),stub=!seen&&(a===here||(ahead.has(a)&&a.known===2)); if(!seen&&!stub)continue;
  const path=a.path===b.id,all=roadCurve(at(a),at(b),a.id+b.id*.7,path?at(a)[1]<ROADMAP.lane[0]?46:-46:0),pts=stub?all.slice(0,ROADMAP.stub):all;
  out.push({a,b,stub,path,turn:path||!!(a.turning||b.turning),dim:!walked&&a!==here&&!ahead.has(a),pts,cells:pts.map(p=>[p[0]/S,p[1]/S])}); }
 return out; }
/** The stops: a way on is a button, and reads as its signpost does. Camps and the party's own place are in the picture. */
function roadMapStops(V){ const {trail,ahead,next,on,at,here}=V;
 return V.seen.map(r=>{ const [x,y]=at(r),me=r===here,walked=trail.includes(r),go=!EXP.combat&&on==null&&next.includes(r.id),camp=r.type==='milestone'||r.type==='entrance';
  if(go&&signHidden(r))return ''; // Pitch Black: that ways lead on, not where
  const sign=walked||camp?null:extSignInfo(r);
  const icon=camp?'':sign?sign.ic:{battle:'⚔',curio:'✦',treasure:'◆',rest:'☾',person:'♙'}[r.type]||'·';
  const lbl=r.type==='milestone'?Tx('Camp {x}',{x:r.camp||''}):sign?doorName(r.id):exteriorRoomTitle(r);
  const say=me?Tx('You are here'):r.id===on?Tx('Destination en route'):go?Tx('March to'):walked?Tx('Visited')
   :ahead.has(r)?Tx('Further on'):Tx('Passed by');
  const cls=(me?'here':walked?'walked':go||r.id===on?'reach':ahead.has(r)?'':'past')+(camp?' camp':'');
  return `<button class="room-btn road-stop ${cls}" data-ic="${icon}" style="left:${x/ROADMAP.w*100}%;top:${y/ROADMAP.h*100}%${
    sign&&go?`;color:${sign.col}`:''}" aria-label="${say}: ${esc(lbl)}" ${go?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${
    me||!icon?'':wayMark(icon)}</button>`; }).join(''); }
/** The icons a map uses, each with its word. */
function mapLegend(list){ return list.map(([ic,t])=>`<span class="lgi">${wayMark(ic)} ${t}</span>`).join(' '); }
function renderExteriorMinimap(mm,_s){
 const V=roadMapView(),band=torchBand();
 const intro=EXP.combat?Tx('Nobody walks away from a fight. The ways on open again when it is over.')
  :atLastCamp()?Tx('The last camp of this expedition: the road home starts here.')
  :V.on!=null?Tx('Stopped mid-road — finish this encounter to reach the next crossroads.')
  :band===0?Tx('Too dark to see where the ways lead. Oil brings them back.')
  :band<4?Tx('Forward only. More light shows more of the road; tap a gold ring or a signpost to march on.')
  :Tx('Forward only. Tap a gold ring or a signpost to march on.');
 mm.innerHTML=`${uiHead(Tx('The Mountain Road'),{x:'toggleMap',tip:Tx('Close (M)')})}
  <p class="small map-intro road-intro">${intro}</p>
  <div class="map-wrap road-map">${roadMapStops(V)}</div>
  <div class="map-legend">
   <span class="lg"><i class="sw here"></i>${Tx('Your lantern')}</span>
   <span class="lg"><i class="sw reach"></i>${Tx('Ways on')}</span>
   <span class="lg"><i class="sw turn"></i>${Tx('Turning')}</span>
   <span class="lg lg-icons">${mapLegend([['⚔',Tx('foes')],['✦',Tx('curio')],['◆',Tx('stash')],['☾',Tx('lean-to')],['♙',Tx('somebody')],
    ['·',Tx('quiet track')],...(band===1?[['✧',Tx('something glints')]]:[])])}</span>
  </div>
  ${ladderHTML(EXP.startCamp||0,EXP.camp||0)}`;
 mm.querySelector('.road-map').prepend(roadLandCanvas(V));
}
