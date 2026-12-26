/* The Hollow Estate · js/village-build.js
   Map village Build mode: raise a building for gold (DESIGN-ECONOMY.md), drag & drop to move (tap-select is the fallback),
   demolish (the charter stays, so raising it again is free).
   Outside Build mode a click on empty ground does nothing.
   In Build mode a click off the grid (the forest) leaves Build mode, unless a house is being placed or moved.
   The Road Gate can be neither moved nor demolished.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _vd=null,_vTap=null,_vArm='';
/** Build mode's cells of the bottom bar: Done, Add / Cancel and Demolish. Demolish is always there, disabled until a house is selected;
 *  on the building site it calls the builders off. */
function villageToolsHTML(){ const b=UI.vPlace,sel=!b&&UI.vSel;
 return pouchBtn({act:'villageBuild',main:true,art:barIcon('check'),name:Tx('Done')})
  +(b?pouchBtn({act:'villageCancelPlace',art:barIcon('close'),name:Tx('Cancel')})
   :pouchBtn({act:'villagePlanList',pressed:!!UI.vTray,attrs:`aria-expanded="${!!UI.vTray}"`,art:barIcon('plus'),
     name:Tx('Add'),aria:Tx('Add building')}))
  +pouchBtn({act:'villageDemolishAsk',disabled:!sel,art:barIcon('ruin'),
   name:sel&&sel===villageSiteId()?Tx('Stop work'):Tx('Demolish'),cls:'raze'}); }
/** The one line of Build mode: what a tap does now, or the current first step. */
function villageStatusHTML(){ const b=UI.vPlace&&vBuildOf(UI.vPlace),sel=UI.vSel&&vBuildOf(UI.vSel),h=villageHouses();
 const any=Object.keys(h).length>0,ws=worksStatus(),tour=villageGuideStep();
 return ws||(tour&&tour.t&&!sel?tour.t:b&&_vArm?Tx('Tap the same spot again to build the {house}',{house:b.n})
  :b?Tx('Tap a free spot for the {house}{kbd}',{house:b.n,kbd:kbd(
   Tx('Esc cancels'))})
  :sel?Tx('{sel} selected: drag it, or tap a free spot',{sel:sel.n})
  :UI.vTray?villageTrayStatus()
  :any?Tx('Drag a house to move it'):Tx('Tap ＋ Add to raise a house')); }
/** The plan tray above the bar (every building). */
function villagePopHTML(){ return UI.vTray&&!UI.vPlace?`<div class="vtray">${villageTrayHTML()}</div>`:''; }
/** Every building in the order of the tray: what the purse can pay for, then what it cannot, then what must wait (the builders are busy,
    a worksite with no free plot), then what already stands; the cheapest first in each. `short` = gold missing, `why` = another reason,
    `site` = the builders are on it. */
function villageTrayPlans(){ const h=villageHouses(),site=villageSiteId(),busy=villageBusyWhy()?Tx('builders busy'):'';
 const rank=p=>p.built?3:p.why?2:p.short?1:0;
 const houses=VBUILD.map(b=>({id:b.id,img:vHouseImg(b.id),n:b.n,d:b.d,c:h[b.id]?b.cost:villageCost(b.id),full:b.cost,
  built:!!h[b.id],site:b.id===site,why:!h[b.id]&&villageCost(b.id)?busy:''}));
 return [...houses,...worksPlans()].map(p=>({site:false,...p,short:p.built||p.why?0:Math.max(0,p.c-G.gold)}))
  .sort((a,b)=>rank(a)-rank(b)||a.c-b.c); }
/** Plan tray over the map, three columns on a phone: each plan with its price, what is missing and what it gives. */
function villageTrayHTML(){ return villageTrayPlans().map(p=>{ const no=p.why||(p.short?Tx('{x}g short',{x:p.short}):'');
 const tag=p.built?`✓ ${Tx('Built')}`:p.site?Tx('Ready next week'):`${
  p.c?wasNow(p.full+'g',p.c+'g'):Tx('Free')}${no?` <small>${no}</small>`:''}`;
 return `<button class="btn-flat vplan${p.built||p.site?' built':''}" ${no||p.built?'disabled':`data-act="villagePick" data-a1="${p.id}"`}>`
  +`<img src="assets/${p.img}.webp" alt=""><b>${p.n}</b><span class="vplan-t">${tag}</span><span class="vplan-d">${p.d}</span></button>`; })
 .join(''); }
/** The status line while the tray is open: whether there is anything to pick, and if not, what comes first. */
function villageTrayStatus(){ const p=villageTrayPlans()[0]; if(villageJob())return villageJobText();
 if(visitMass())return villageBusyWhy(); if(visitNote('build'))return visitNote('build');
 return p.built||p.why?Tx('Nothing more to raise for now'):!p.short?Tx('Pick a building to raise')
  :Tx('Not enough gold yet: {x}g more for the {n}',{x:p.short,n:p.n}); }
function villageBarRefresh(){ const b=$('#vdock'),p=$('#vpop'); if(b)b.innerHTML=villageBarHTML(); if(p)p.innerHTML=villagePopHTML();
 $$('.vh').forEach(h=>h.classList.toggle('sel',h.dataset.house===UI.vSel)); villageGuideMark(); }
/** Leaves Build mode with everything in hand put down (no redraw); true = it was on. */
function villageBuildOff(){ const on=UI.vBuild; UI.vBuild=false; UI.vTray=false; UI.vPlace=null; UI.vSel=null; _vArm=''; return on; }
/** Enters Build mode: windows and the board are put away. `tray` = with the list of buildings open. */
function villageBuildOn(tray){ closeModal(); villageBoardAside(); villageBuildOff(); UI.vBuild=true; UI.vTray=!!tray; render(); }
/** One step back in Build mode (Esc, the phone's Back): the plan in hand, the list, the selection, then Build itself. */
function villageBuildBack(){ if(UI.vPlace)villageCancelPlace(); else if(UI.vTray){ UI.vTray=false; villageBarRefresh(); }
 else if(UI.vSel){ UI.vSel=null; villageBarRefresh(); } else villageBuild(); }
function villageBuild(){ SFX.click(); toastHide(); if(villageBuildOff())render(); else villageBuildOn(false);
 if(UI.vBuild&&!villageGuideStep())toast(Object.keys(villageHouses()).length
  ?Tx('Build: drag a house to move it, or tap one to select it.')
  :Tx('Build: tap ＋ Add to raise your first house.')); }
function villagePlanList(){ SFX.click(); toastHide(); UI.vTray=!UI.vTray; UI.vSel=null; villageBarRefresh(); }
function villagePick(id){ if(worksIsSite(id))return worksPick(id);
 if(villageSites()[id])return; const c=villageCost(id); if(c&&villageBusyWhy()){ toast(villageBusyWhy()); return; }
 if(G.gold<c){ toast(Tx('The {n} costs {c}g; you need {x}g more.',{n:vBuildOf(id).n,c,x:c-G.gold})); return; }
 const s=vFirstSpot(id);
 if(!s){ toast(Tx('There is no room left on the grid. Demolish a house first.'));
 return; }
 UI.vTray=false; UI.vPlace=id; UI.vSel=null; _vArm=''; toastHide(); renderVillage(); vGhost(s[0],s[1],true,vHouseImg(id),vSize(id)); }
function villageCancelPlace(){ SFX.click(); UI.vPlace=null; _vArm=''; renderVillage(); }
/** A demolished house keeps its charter and its upgrade level (`G.upgrades` is not touched); both messages say so. */
function villageDemolishAsk(){ const id=UI.vSel,b=id&&vBuildOf(id),x=b&&b.up?G.upgrades[b.up]||0:0;
 if(id&&id===villageSiteId())return villageJobStop(); // nothing stands yet, everything comes back
 if(worksIsSite(id))return worksDemolishAsk(id);
 if(!b)return; SFX.click();
 confirmModal(x?Tx('Demolish the {house}? You keep its charter and its upgrades: raise it again for free and it returns at level {x}.',
  {house:b.n,x}):Tx('Demolish the {house}? Its charter stays with you, so raising it again costs nothing.',{house:b.n}),()=>{
  if(villageDemolish(id)){ UI.vSel=null; SFX.bell(); renderVillage(); toast(
    x?Tx('You pulled down the {house}. You keep the charter and level {x}.',{house:b.n,x})
     :Tx('You pulled down the {house}. You keep the charter.',{house:b.n})); } },Tx('Demolish')); }
function villageGateLock(){ toast(Tx('The Road Gate is part of the road. It cannot be moved or demolished.')); }
/** Pointer position as grid cells (0,0 = top-left cell of the build grid). */
function vCell(e){ const w=$('#vworld'); if(!w)return null; const r=w.getBoundingClientRect(),cs=+w.dataset.cs;
 return [(e.clientX-r.left)/cs-VMARGIN,(e.clientY-r.top)/cs-VMARGIN]; }
/** The see-through plan on the grid; `sz` is the footprint (`vSize`), required so a 1×1 plan is never drawn at 2×2. */
function vGhost(gx,gy,ok,img,sz){ const g=$('#vghost'),w=$('#vworld'); if(!g||!w)return; const cs=+w.dataset.cs;
 g.hidden=false; g.className=Tx('vghost {x}',{x:(ok?Tx('ok'):Tx('bad'))})+(sz[0]===1?' v1':''); $('.village')?.classList.toggle('vbad',!ok);
 g.style.left=(VMARGIN+gx)*cs+'px'; g.style.top=(VMARGIN+gy)*cs+'px';
 if(img&&g.dataset.img!==img){ g.dataset.img=img; g.innerHTML=`<img src="assets/${img}.webp" alt="">`; } }
function vHideGhost(){ const g=$('#vghost'); if(g)g.hidden=true; $('.village')?.classList.remove('vbad','vdragging'); }
/** Top-left cell of a house centred under the pointer. */
const vCentred=(c,sz=[2,2])=>[clamp(Math.round(c[0]-sz[0]/2),0,VGRID-sz[0]),clamp(Math.round(c[1]-sz[1]/2),0,VGRID-sz[1])];
function vPlaceGhost(c,skip){ const id=skip||UI.vPlace,sz=vSize(id),[gx,gy]=vCentred(c,sz);
 vGhost(gx,gy,vFits(villageSites(),gx,gy,id),vHouseImg(id),sz); return [gx,gy]; }
const inWorld=e=>!!(UI.vBuild&&UI.screen==='hub'&&e.target.closest&&e.target.closest('#vworld'));
/** The element under the pointer's position. On touch e.target stays the element the finger went down on (implicit capture). */
const vUnder=e=>document.elementFromPoint(e.clientX,e.clientY)||e.target;
const inWorldAt=e=>!!(UI.vBuild&&UI.screen==='hub'&&vUnder(e).closest('#vworld'));
document.addEventListener('pointerdown',e=>{ if(!inWorld(e))return; const h=e.target.closest('.vh'),c=vCell(e);
 if(h&&!UI.vPlace){ const id=h.dataset.house,p=villageSites()[id];
  _vd={id,ox:c[0]-p[0],oy:c[1]-p[1],sx:e.clientX,sy:e.clientY,on:false,was:UI.vSel===id,gx:p[0],gy:p[1]};
  UI.vSel=id; villageBarRefresh(); }
 else{ _vTap={x:e.clientX,y:e.clientY}; if(UI.vPlace&&vBuildOf(UI.vPlace))vPlaceGhost(c); } });
document.addEventListener('pointermove',e=>{ if(!UI.vBuild||UI.screen!=='hub')return; const c=vCell(e); if(!c)return;
 if(_vd){ if(!_vd.on&&Math.hypot(e.clientX-_vd.sx,e.clientY-_vd.sy)>7){ _vd.on=true; const el=$(`.vh[data-house="${_vd.id}"]`);
 if(el)el.classList.add('dragging'); $('.village')?.classList.add('vdragging'); }
  if(_vd.on){ const sz=vSize(_vd.id);
   _vd.gx=clamp(Math.round(c[0]-_vd.ox),0,VGRID-sz[0]); _vd.gy=clamp(Math.round(c[1]-_vd.oy),0,VGRID-sz[1]);
   vGhost(_vd.gx,_vd.gy,vFits(villageSites(),_vd.gx,_vd.gy,_vd.id),vHouseImg(_vd.id),sz); } }
 else if(UI.vPlace&&vBuildOf(UI.vPlace)&&e.target.closest&&e.target.closest('#vworld'))vPlaceGhost(c); });
function vDrop(d){ const el=$(`.vh[data-house="${d.id}"]`); if(el)el.classList.remove('dragging'); vHideGhost();
 if(d.on){ _vSwallow=true; const p=villageSites()[d.id];
  if(d.gx===p[0]&&d.gy===p[1])return;
  if(villagePlace(d.id,d.gx,d.gy)){ SFX.click(); renderVillage(); } else toast(Tx('No room there.'));
 } else if(d.was){ UI.vSel=null; villageBarRefresh(); } }
/** A tap on empty ground: place the plan being placed (touch: second tap on the same spot), or move the selected house there.
    `drop`: the plan was dragged here and released, which builds at once (touch included). */
function vTapGround(e,c,drop){ const id=UI.vPlace||UI.vSel,sz=id?vSize(id):[2,2],[gx,gy]=vCentred(c,sz),h=villageSites(),key=gx+','+gy;
 if(UI.vPlace){ if(!drop&&e.pointerType!=='mouse'&&_vArm!==key){ _vArm=key; villageBarRefresh(); return; } // the dock says it
  if(!vFits(h,gx,gy,UI.vPlace)){ toast(Tx('No room there.')); return; }
  const id=UI.vPlace,cost=villageCost(id),n=vBuildOf(id).n; if(!villageRaise(id,gx,gy)){ toast(villageBusyWhy()
    ||Tx('Need {cost}g more ({cost2}g).',{cost:cost-G.gold,cost2:cost})); return; }
  UI.vPlace=null; _vArm=''; const now=villageDoneNow(); if(cost){ if(!now)villageJobShow(id); SFX.coin(); popRes('gold'); }
  else if(!villageGrowMark(id,''))SFX.bell();
  render();
  toast(now||cost?now||villageStartText(id,cost):Tx('You raised the {n}.',{n}));
  villageGrowthCheck(); return; }
 if(UI.vSel&&vFits(h,gx,gy,UI.vSel)&&(h[UI.vSel][0]!==gx||h[UI.vSel][1]!==gy)){ villagePlace(UI.vSel,gx,gy); SFX.click(); renderVillage();
 } }
document.addEventListener('pointerup',e=>{ if(!UI.vBuild||UI.screen!=='hub')return;
 if(_vd){ const d=_vd; _vd=null; // releasing outside the map cancels the move
  if(!inWorldAt(e)){ d.on=false; d.was=false; } vDrop(d); return; }
 const t=_vTap; _vTap=null; if(!t||!inWorld(e))return;
 const moved=Math.hypot(e.clientX-t.x,e.clientY-t.y)>8;
 if(worksGround(e,moved))return;
 if(moved&&UI.vPlace){ _vSwallow=true; const c=vCell(e);
  if(c&&inWorldAt(e)&&!vUnder(e).closest('.vgate,.vcamp,.vloc')
   &&c[0]>=0&&c[1]>=0&&c[0]<VGRID&&c[1]<VGRID)vTapGround(e,c,true);
  else vHideGhost(); return; } // drag & drop a new plan; dropping on gate/camp/forest cancels
 if(moved||e.target.closest('.vgate,.vcamp,.vloc,.vws,.vplot'))return; const c=vCell(e); if(!c)return;
 if(c[0]<0||c[1]<0||c[0]>=VGRID||c[1]>=VGRID){ // a tap off the grid (forest) leaves Build mode, but never with a house in hand
  if(!UI.vPlace&&!UI.vSel){ villageBuild(); return; }
  _vArm=''; villageBarRefresh(); toast(Tx('Houses stand on the grid: tap a free spot inside it.')); return; }
 vTapGround(e,c); });
document.addEventListener('pointercancel',()=>{ if(_vd){ const d=_vd; _vd=null; d.on=false; d.was=false; vDrop(d); } _vTap=null; });
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||!UI.vBuild||UI.screen!=='hub'||$('#modal-root').innerHTML)return;
 villageBuildBack(); });
registerFns({villageBuild,villagePlanList,villagePick,villageCancelPlace,villageDemolishAsk,villageGateLock});
