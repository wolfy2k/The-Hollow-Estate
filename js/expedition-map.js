/* The Hollow Estate · js/expedition-map.js
   The road map panel (M): the trail walked, the crossroads in reach, its buttons.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* 1-step forward-only tree minimap: visited trail + immediate children, overlap-free at any depth. */
function renderExteriorMinimap(mm,s){
 const rooms=EXP.map.rooms,adj=EXP.map.adj[EXP.room]||[];
 const trail=rooms.filter(r=>r.visited).sort((a,b)=>(a.depth||0)-(b.depth||0));
 // keep last 5 visited nodes so the trail stays spacious even at depth 20+
 const shownTrail=trail.slice(-5);
 const kids=adj.map(id=>rooms[id]).filter(Boolean).sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const W=340,H=226,cols=shownTrail.length+1;
 /** @type {Record<number, [number, number]>} */ const pos={};
 shownTrail.forEach((r,i)=>{
  const x=34+(cols>1?(i/(cols-1))*(W-72):0);
  const y=H*.52+Math.sin(i*1.1)*18;
  pos[r.id]=[x,y];
 });
 const curPos=pos[EXP.room]||[W*.65,H*.5];
 const kidX=W-38,kidSpan=kids.length===3?62:52;
 kids.forEach((r,i)=>{
  const off=(i-(kids.length-1)/2)*kidSpan;
  pos[r.id]=[kidX,clamp(H*.5+off,32,H-32)];
 });
 let lines='';
 const edge=(p1,p2,attrs)=>{
  lines+=`<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke-linecap="round" ${attrs}/>`;
 };
 const leg=EXP.roadLeg,onRoad=!!(leg&&!leg.resolved);
 for(let i=1;i<shownTrail.length;i++)edge(pos[shownTrail[i-1].id],pos[shownTrail[i].id],'stroke="#8a7a56" stroke-width="4.5"');
 kids.forEach(r=>{
  const activeLeg=onRoad&&leg.to===r.id;
  edge(curPos,pos[r.id],'stroke="#080706" stroke-width="11"');
  edge(curPos,pos[r.id],activeLeg?'stroke="#ffae5c" stroke-width="6" stroke-dasharray="8 6"'
   :(onRoad?'stroke="#6f5e3e" stroke-width="4.5"':'stroke="#e8c36a" stroke-width="6"'));
 });
 const btns=extMinimapButtons(shownTrail,kids,pos,adj,leg,onRoad,W,H);
 const intro=atLastCamp()?Tx('The last camp of this expedition: the road home starts here.'):onRoad
  ?Tx('Stopped mid-road — finish this encounter to reach the next crossroads.')
  :Tx('Forward only: you see one crossroads ahead. Tap a dashed gold ring or a signpost to march on.');
 mm.innerHTML=`<h3>${Tx('The Mountain Road')} · ${Tx('Crossroads {x}',{x:EXP.depth||0})}</h3><p class="small map-intro">${intro}</p>
  <div class="map-wrap" style="position:relative;width:100%;aspect-ratio:${W}/${H};margin:8px 0 22px">
   <svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;width:100%;height:100%">${lines}</svg>${btns}</div>
  <div class="map-legend">
   <span class="lg"><i class="sw here"></i>${Tx('You')}</span>
   <span class="lg"><i class="sw reach"></i>${Tx('Next crossroads')}</span>
   <span class="lg"><i class="sw">⌂</i>${Tx('Camp')}</span>
   <span class="lg"><i class="sw">?</i>${torchBand()>0?Tx('Uncharted'):Tx('Unseen in the dark')}</span>
  </div>
  ${ladderHTML(EXP.startCamp||0,EXP.camp||0)}
  <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small">${
    Tx('This expedition ends at Camp {last}',{last:runLastCamp()})}</span><button class="ghost" data-act="toggleMap">${
    Tx('Close (M)')}</button></div>`;
}
/* Build minimap node buttons for the visited trail and immediate branches. */
function extMinimapButtons(shownTrail,kids,pos,adj,leg,onRoad,W,H){
 const typeName={entrance:Tx('Village Edge'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:Tx('Stash'),rest:Tx('Lean-To'),milestone:
   Tx('Camp'),empty:Tx('Road')};
 const allShown=shownTrail.concat(kids);
 const btns=allShown.map(r=>{
  const [x,y]=pos[r.id],here=r.id===EXP.room,reach=!onRoad&&adj.includes(r.id);
  const activeDest=onRoad&&leg.to===r.id;
  const unk=signHidden(r),sign=r.visited||r.type==='milestone'?null:extSignInfo(r); // a way ahead reads as its signpost does
  const icon=sign?sign.ic[0]:r.type==='milestone'||r.type==='entrance'?'⌂':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':'·';
  const cls=[here?'here':r.visited?'visited':'scouted',r.cleared&&r.visited&&!here?'cleared':'',
   reach?'reachable':'',r.type==='milestone'?'ms-node':'',unk?'uncharted-node':''].join(' ');
  const lbl=sign?doorName(r.id):r.type==='milestone'?Tx('Camp {x}',{x:(r.camp||'')}):(r.roadName?Tx(r.roadName):typeName[r.type]||Tx('Crossroads'));
  const tag=here?`<span class="here-tag ${x/W<.2?'tag-l':x/W>.8?'tag-r':''}">${onRoad?Tx('EN ROUTE'):
    Tx('YOU ARE HERE')}</span>`:'';
  return `<button class="room-btn ${cls}" style="left:${x/W*100}%;top:${y/H*100}%"
   aria-label="${here?Tx('Current crossroads'):activeDest?Tx('Destination en route'):reach?Tx('March to'):Tx('Visited')}: ${esc(lbl)}"
   ${reach?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${icon}${r.cleared&&r.visited&&!here?'<span class="room-check">✓</span>':''}${tag}</button>`;
 }).join('');
 return btns;
}
