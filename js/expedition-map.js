/* The Hollow Estate · js/expedition-map.js
   The road map panel (M): the stretch between two camps, as far as the lantern has shown it (roadLook, js/expedition-paths.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const ROADMAP={w:380,h:300,pad:30,lane:{'-2':44,'-1':112,0:158,1:204,2:272}};
/** What the map draws now: the stretch's rooms with their place, the way walked, what lies ahead (at the run's last camp: the
    stretch behind). */
function roadMapView(){
 const M=EXP.map,R0=ROADMAP,st=Math.max(EXP.startCamp||0,stretchOf(EXP.depth||0)-(atLastCamp()?1:0));
 const d0=campDepthOf(st),d1=campDepthOf(st+1);
 const trail=roadTrail(d0),ahead=new Set(stopsAhead(EXP.room)),next=M.adj[EXP.room]||[],leg=EXP.roadLeg,on=leg&&!leg.resolved?leg.to:null;
 const rooms=M.rooms.filter(r=>r.depth>=d0&&r.depth<=d1&&r.id!=null);
 const at=r=>[R0.pad+(r.x-d0)/(d1-d0)*(R0.w-2*R0.pad),r.type==='milestone'||r.type==='entrance'?R0.lane[0]
  :R0.lane[r.y]??R0.h/2+((r.branchIdx??1)-1)*70]; // a run saved on the older road has no lanes
 const shown=r=>trail.includes(r)||!!r.known||r.type==='milestone';
 return {M,rooms,trail,ahead,next,on,at,shown,here:M.rooms[EXP.room]}; }
/** The ways: walked, ahead (brighter the nearer), passed by; a way that leads out of the light fades away. */
function roadMapLines(V){ const {M,trail,ahead,next,on,at,here}=V; let defs='',out='';
 for(const a of V.rooms)for(const id of M.adj[a.id]||[]){ const b=M.rooms[id],i=trail.indexOf(a),walked=i>=0&&trail[i+1]===b,out0=a===here;
  const live=out0||(ahead.has(a)&&a.known===2),seen=a.known||trail.includes(a);
  if(!walked&&!live&&!(seen&&b.known))continue;
  const [x1,y1]=at(a),[x2,y2]=at(b),m=(x2-x1)/2,lit=out0?!!b.known||torchBand()>0:!!b.known;
  const op=walked?1:out0?.95:live?(next.includes(a.id)?.62:.45):.17;
  let ink=walked?'#8a7a56':'#e8c36a';
  if(!walked&&!lit){ if(!live)continue; const g=`rm${a.id}-${id}`; ink=`url(#${g})`;
   defs+=`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0">
    <stop offset=".15" stop-color="#e8c36a" stop-opacity=".7"/><stop offset=".7" stop-color="#e8c36a" stop-opacity="0"/></linearGradient>`; }
  const active=on!=null&&out0&&id===on,turn=a.turning||b.turning,dash=turn&&!walked?'1 7':active?'8 7':'none';
  const col=active?'#ffae5c':ink,soft=on!=null&&out0&&!active?.35:op;
  out+=`<path d="M${x1} ${y1}C${x1+m} ${y1} ${x2-m} ${y2} ${x2} ${y2}" fill="none" stroke="${col}"
   stroke-opacity="${soft}" stroke-dasharray="${dash}"
   stroke-width="${out0||walked?4.5:3}" stroke-linecap="round"/>`; }
 return `<svg viewBox="0 0 ${ROADMAP.w} ${ROADMAP.h}" aria-hidden="true"><defs>${defs}</defs>${out}</svg>`; }
/** The stops: a way on is a button, and reads as its signpost does. */
function roadMapStops(V){ const {trail,ahead,next,on,at,here}=V;
 return V.rooms.filter(V.shown).map(r=>{ const [x,y]=at(r),me=r===here,walked=trail.includes(r),go=on==null&&next.includes(r.id);
  if(go&&signHidden(r))return ''; // Pitch Black: that ways lead on, not where
  const sign=walked||r.type==='milestone'?null:extSignInfo(r);
  const icon=sign?sign.ic:{milestone:'⌂',entrance:'⌂',battle:'⚔',curio:'✦',treasure:'◆',rest:'☾'}[r.type]||'·';
  const lbl=r.type==='milestone'?Tx('Camp {x}',{x:r.camp||''}):sign?doorName(r.id):exteriorRoomTitle(r);
  const say=me?Tx('You are here'):r.id===on?Tx('Destination en route'):go?Tx('March to'):walked?Tx('Visited')
   :ahead.has(r)?Tx('Further on'):Tx('Passed by');
  const cls=me?'here':walked?'walked':go||r.id===on?'reach':!r.known?'far':ahead.has(r)?'':'past';
  return `<button class="room-btn road-stop ${cls}" data-n="${icon.length}" style="left:${x/ROADMAP.w*100}%;top:${y/ROADMAP.h*100}%"
   aria-label="${say}: ${esc(lbl)}" ${go?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${icon}</button>`; }).join(''); }
function renderExteriorMinimap(mm,_s){
 const V=roadMapView(),band=torchBand();
 const intro=atLastCamp()?Tx('The last camp of this expedition: the road home starts here.')
  :V.on!=null?Tx('Stopped mid-road — finish this encounter to reach the next crossroads.')
  :band===0?Tx('Too dark to see where the ways lead. Oil brings them back.')
  :band<4?Tx('Forward only. More light shows more of the road; tap a gold ring or a signpost to march on.')
  :Tx('Forward only. Tap a gold ring or a signpost to march on.');
 mm.innerHTML=`${uiHead(Tx('The Mountain Road'),{x:'toggleMap',tip:Tx('Close (M)')})}
  <p class="small map-intro">${intro}</p>
  <div class="map-wrap road-map">${roadMapLines(V)}${roadMapStops(V)}</div>
  <div class="map-legend">
   <span class="lg"><i class="sw here"></i>${Tx('You')}</span>
   <span class="lg"><i class="sw reach"></i>${Tx('Ways on')}</span>
   <span class="lg"><i class="sw turn"></i>${Tx('Turning')}</span>
   <span class="lg lg-icons">⚔ ${Tx('foes')} · ✦ ${Tx('curio')} · ◆ ${Tx('stash')} · ☾ ${Tx('lean-to')} · ⌂ ${Tx('camp')}${
     band===1?` · ✧ ${Tx('something glints')}`:''}</span>
  </div>
  ${ladderHTML(EXP.startCamp||0,EXP.camp||0)}
  <p class="small">${Tx('Crossroads {x}',{x:EXP.depth||0})} · ${Tx('This expedition ends at Camp {last}',{last:runLastCamp()})}</p>`;
}
