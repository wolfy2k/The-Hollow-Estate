/* The Hollow Estate · js/village-build.js
   Map village Build mode: raise a building for gold (DESIGN-ECONOMY.md), drag & drop to move (tap-select is the fallback),
   demolish (the charter stays, so raising it again is free).
   Outside Build mode a click on empty ground does nothing.
   In Build mode a click off the grid (the forest) leaves Build mode, unless a house is being placed or moved.
   The Road Gate can be neither moved nor demolished.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _vd=null,_vTap=/** @type {{x:number,y:number,hit:boolean,far:boolean,at:typeof _vAt}|null} */(null);
/** Where the see-through plan stands now ([x, y, does it fit]), null while none is shown. */
let _vAt=/** @type {[number,number,boolean]|null} */(null);
/** What the player used last: 'mouse', 'touch' or 'key'. It decides what a tap on the plan does and what the bar says. */
let _vBy='mouse';
document.addEventListener('pointerdown',e=>{ _vBy=e.pointerType==='mouse'?'mouse':'touch'; },true);
document.addEventListener('keydown',()=>{ _vBy='key'; },true);
/** Build mode's cells of the bottom bar: Done, Add and Demolish; with a plan in hand no Done (it would throw the
 *  plan away), only Cancel. Demolish is always there, disabled until a house is selected;
 *  on the building site it calls the builders off. */
function villageToolsHTML(){ const b=UI.vPlace,sel=!b&&UI.vSel;
 return (b?'':pouchBtn({act:'villageBuild',main:true,art:barIcon('check'),name:Tx('Done')}))
  +(b?pouchBtn({act:'villageCancelPlace',art:barIcon('close'),name:Tx('Cancel')})
   :pouchBtn({act:'villagePlanList',pressed:!!UI.vTray,attrs:`aria-expanded="${!!UI.vTray}"`,art:barIcon('plus'),
     name:Tx('Add'),aria:Tx('Add building')}))
  +pouchBtn({act:'villageDemolishAsk',disabled:!sel,art:barIcon('ruin'),
   name:sel&&sel===villageSiteId()?Tx('Stop work'):Tx('Demolish'),cls:'raze'}); }
/** The one line of Build mode: what a tap does now, or the current first step. */
function villageStatusHTML(){ const b=UI.vPlace&&vBuildOf(UI.vPlace),sel=UI.vSel&&vBuildOf(UI.vSel),h=villageHouses();
 const any=Object.keys(h).length>0,ws=worksStatus(),tour=villageGuideStep();
 return ws||(tour&&tour.t&&!sel?tour.t:(b||sel)&&_vBy==='key'?villageKeyStatus(b||sel)
  :b&&_vBy==='touch'&&_vAt?_vAt[2]?Tx('Tap ✓ to build the {house} here, or another spot',{house:b.n}):Tx('No room here: tap another spot')
  :b?Tx('Tap a free spot for the {house}{kbd}',{house:b.n,kbd:kbd(
   Tx('Esc cancels'))})
  :sel?Tx('{sel} selected: drag it, or tap a free spot',{sel:sel.n})
  :UI.vTray?villageTrayStatus()
  :any&&_vBy==='key'?Tx('Enter on a house takes it in hand')
  :any?Tx('Drag a house to move it'):Tx('Tap ＋ Add to raise a house')); }
/** The same line for somebody who plays with the keys. */
function villageKeyStatus(b){ return _vAt&&!_vAt[2]?Tx('No room here: move the {house} on with the arrows',{house:b.n})
 :UI.vPlace?Tx('Arrows move the {house}, Enter builds it, Esc cancels',{house:b.n})
 :Tx('Arrows move the {house}, Enter sets it down',{house:b.n}); }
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
/** The pictures of the tray, small and ready painted, by file: canvas, or null while it is coming. An <img> made anew with every tap
 *  is unpacked by a phone when the tray shows already, though its file is long there: first empty cells, then the houses. */
const V_THUMB=120,_vThumbs=/** @type {Map<string,HTMLCanvasElement|null>} */(new Map());
/** Paint the ones still missing, while the village is on screen and before anybody opens the tray. */
function villageThumbs(){ if(UI.screen!=='hub'||!G)return;
 for(const {img} of villageTrayPlans())if(!_vThumbs.has(img)){ _vThumbs.set(img,null); void villageThumb(img); } }
async function villageThumb(img){ const b=await picOpen(`assets/${img}.webp`); if(!b){ _vThumbs.delete(img); return; }
 const c=document.createElement('canvas'),g=c.getContext('2d'); c.height=V_THUMB; c.width=Math.round(b.width/b.height*V_THUMB);
 c.dataset.img=img; c.setAttribute('aria-hidden','true'); g.imageSmoothingQuality='high'; g.drawImage(b,0,0,c.width,c.height);
 if(b.close)b.close(); _vThumbs.set(img,c); villageTrayArt(); }
/** Put them into the tray on screen, each in the place that holds its name. */
function villageTrayArt(){ $$('#vpop .vplan canvas').forEach(e=>{ const c=_vThumbs.get(e.dataset.img); if(c&&c!==e)e.replaceWith(c); }); }
onCanvasesLost(()=>{ _vThumbs.clear(); villageThumbs(); });
/** Plan tray over the map, three columns on a phone: each plan with its price, what is missing and what it gives. */
function villageTrayHTML(){ return villageTrayPlans().map(p=>{ const no=p.why||(p.short?Tx('{x}g short',{x:p.short}):'');
 const tag=p.built?`✓ ${Tx('Built')}`:p.site?Tx('Ready next week'):`${
  p.c?wasNow(gFmt(p.full),gFmt(p.c)):Tx('Free')}${no?` <small>${no}</small>`:''}`;
 return `<button class="btn-flat vplan${p.built||p.site?' built':''}" ${no||p.built?'disabled':`data-act="villagePick" data-a1="${p.id}"`}>`
  +`<canvas data-img="${p.img}" aria-hidden="true"></canvas><b>${p.n}</b><span class="vplan-t">${tag}</span>`
  +`<span class="vplan-d">${p.d}</span></button>`; })
 .join(''); }
/** The status line while the tray is open: whether there is anything to pick, and if not, what comes first. */
function villageTrayStatus(){ const p=villageTrayPlans()[0]; if(villageJob())return villageJobText();
 if(visitMass())return villageBusyWhy(); if(visitNote('build'))return visitNote('build');
 return p.built||p.why?Tx('Nothing more to raise for now'):!p.short?villageTrayPlans().some(q=>q.c&&!q.built)
   ?Tx('Pick one: the builders do one paid job a week'):Tx('Pick a building to raise')
  :Tx('Not enough gold yet: {x}g more for the {n}',{x:p.short,n:p.n}); }
function villageBarRefresh(){ const b=$('#vdock'),p=$('#vpop'),bar=villageBarHTML(),f=/** @type {HTMLElement} */(document.activeElement);
 const act=b&&b.contains(f)&&f.dataset.act; if(b)b.innerHTML=bar; if(act)vKeyFocus(`#vdock [data-act="${act}"]`);
 if(p){ p.innerHTML=villagePopHTML(); villageTrayArt(); }
 if(_vPage)Object.assign(_vPage,{bar,hud:villageHudHTML()}); // what the next render compares with
 vSelMark(); villageGuideMark(); }
function vSelMark(){ $$('.vh').forEach(h=>h.classList.toggle('sel',h.dataset.house===UI.vSel)); }
/** Leaves Build mode with everything in hand put down (no redraw); true = it was on. */
function villageBuildOff(){ const on=UI.vBuild; UI.vBuild=false; UI.vTray=false; UI.vPlace=null; UI.vSel=null; _vAt=null; return on; }
/** Enters Build mode: windows and the board are put away. `tray` = with the list of buildings open. */
function villageBuildOn(tray){ closeModal(); villageBoardAside(); villageBuildOff(); UI.vBuild=true; UI.vTray=!!tray; render(); }
/** One step back in Build mode (Esc, the phone's Back): the plan in hand, the list, the selection, then Build itself. */
function villageBuildBack(){ if(UI.vPlace)villageCancelPlace(); else if(UI.vTray){ UI.vTray=false; villageBarRefresh(); }
 else if(UI.vSel){ UI.vSel=null; vHideGhost(); villageBarRefresh(); } else villageBuild(); }
function villageBuild(){ SFX.click(); toastHide(); if(villageBuildOff())render(); else villageBuildOn(false);
 if(UI.vBuild&&!villageGuideStep())toast(Object.keys(villageHouses()).length
  ?Tx('Build: drag a house to move it, or tap one to select it.')
  :Tx('Build: tap ＋ Add to raise your first house.')); }
function villagePlanList(){ SFX.click(); toastHide(); UI.vTray=!UI.vTray; UI.vSel=null; vHideGhost(); villageBarRefresh();
 if(UI.vTray)vKeyFocus('.vplan:not([disabled])'); }
function villagePick(id){ if(worksIsSite(id)){ worksPick(id); vKeyFocus('.vplot'); return; }
 if(villageSites()[id])return; const c=villageCost(id); if(c&&villageBusyWhy()){ SFX.deny(); toast(villageBusyWhy()); return; }
 if(G.gold<c){ SFX.deny(); toast(Tx('The {n} costs {c}g; you need {x}g more.',{n:vBuildOf(id).n,c,x:c-G.gold})); return; }
 const s=vFirstSpot(id);
 if(!s){ SFX.deny(); toast(Tx('There is no room left on the grid. Demolish a house first.'));
 return; }
 UI.vTray=false; UI.vPlace=id; UI.vSel=null; _vAt=[s[0],s[1],true]; toastHide(); renderVillage(); vKeyFocus('#vmap'); }
/** The plan in hand after a redraw of the map (a turned phone, another text size): where it stood. */
function vGhostBack(){ const id=UI.vPlace; if(!UI.vBuild||!_vAt||!id||!vBuildOf(id))return; const [x,y]=_vAt;
 vGhost(x,y,vFits(villageSites(),x,y,id),vHouseImg(id),vSize(id)); }
function villageCancelPlace(){ SFX.click(); UI.vPlace=null; _vAt=null; renderVillage(); vKeyFocus('#vdock [data-act="villagePlanList"]'); }
/** A demolished house keeps its charter and its upgrade level (`G.upgrades` is not touched); both messages say so. */
function villageDemolishAsk(){ const id=UI.vSel,b=id&&vBuildOf(id),x=b&&b.up?G.upgrades[b.up]||0:0;
 if(id&&id===villageSiteId())return villageJobStop(); // nothing stands yet, everything comes back
 if(worksIsSite(id))return worksDemolishAsk(id);
 if(!b)return; SFX.click();
 confirmModal(x?Tx('Demolish the {house}? You keep its charter and its upgrades: raise it again for free and it returns at Level {x}.',
  {house:b.n,x:x+1}):Tx('Demolish the {house}? Its charter stays with you, so raising it again costs nothing.',{house:b.n}),()=>{
  if(villageDemolish(id)){ UI.vSel=null; SFX.creak(); SFX.fall(); renderVillage(); toast(
    x?Tx('You demolished the {house}. You keep the charter and Level {x}.',{house:b.n,x:x+1})
     :Tx('You demolished the {house}. You keep the charter.',{house:b.n})); } },Tx('Demolish')); }
function villageGateLock(){ SFX.deny(); toast(Tx('The Road Gate is part of the road. It cannot be moved or demolished.')); }
/** Pointer position as grid cells (0,0 = top-left cell of the build grid). */
function vCell(e){ const w=$('#vworld'); if(!w)return null; const r=w.getBoundingClientRect(),cs=+w.dataset.cs*(UI.vZoom||1);
 return [(e.clientX-r.left)/cs-VMARGIN,(e.clientY-r.top)/cs-VMARGIN]; }
/** The see-through plan on the grid; `sz` is the footprint (`vSize`), required so a 1×1 plan is never drawn at 2×2. */
function vGhost(gx,gy,ok,img,sz){ const g=$('#vghost'),w=$('#vworld'); if(!g||!w)return; const cs=+w.dataset.cs;
 _vAt=[gx,gy,ok]; g.hidden=false; g.className=`vghost ${ok?'ok':'bad'}${sz[0]===1?' v1':''}`; $('.village')?.classList.toggle('vbad',!ok);
 g.style.left=(VMARGIN+gx)*cs+'px'; g.style.top=(VMARGIN+gy)*cs+'px';
 if(img&&g.dataset.img!==img){ g.dataset.img=img; g.innerHTML=`<img src="assets/${img}.webp" alt="">`; } }
function vHideGhost(){ const g=$('#vghost'); _vAt=null; if(g)g.hidden=true; $('.village')?.classList.remove('vbad','vdragging'); }
/** Top-left cell of a house centred under the pointer. */
const vCentred=(c,sz=[2,2])=>[clamp(Math.round(c[0]-sz[0]/2),0,VGRID-sz[0]),clamp(Math.round(c[1]-sz[1]/2),0,VGRID-sz[1])];
function vPlaceGhost(c,skip){ const id=skip||UI.vPlace,sz=vSize(id),[gx,gy]=vCentred(c,sz);
 vGhost(gx,gy,vFits(villageSites(),gx,gy,id),vHouseImg(id),sz); return [gx,gy]; }
/** Did the finger go down on the plan itself? Near its middle: a tap a cell away moves it there. */
function vOnPlan(c){ if(!_vAt||!UI.vPlace)return false; const [w,h]=vSize(UI.vPlace);
 return Math.abs(c[0]-_vAt[0]-w/2)<.75&&Math.abs(c[1]-_vAt[1]-h/2)<.75; }
const vOnGrid=c=>c[0]>=0&&c[1]>=0&&c[0]<VGRID&&c[1]<VGRID;
const inWorld=e=>!!(UI.vBuild&&UI.screen==='hub'&&e.target.closest&&e.target.closest('#vworld'));
/** The element under the pointer's position. On touch e.target stays the element the finger went down on (implicit capture). */
const vUnder=e=>document.elementFromPoint(e.clientX,e.clientY)||e.target;
const inWorldAt=e=>!!(UI.vBuild&&UI.screen==='hub'&&vUnder(e).closest('#vworld'));
document.addEventListener('pointerdown',e=>{ if(!inWorld(e)||(_vd||_vTap)&&e.pointerType==='touch'&&!e.isPrimary)return;
 const h=e.target.closest('.vh'),c=vCell(e);
 if(h&&!UI.vPlace){ const id=h.dataset.house,p=villageSites()[id];
  _vd={id,ox:c[0]-p[0],oy:c[1]-p[1],sx:e.clientX,sy:e.clientY,on:false,was:UI.vSel===id,gx:p[0],gy:p[1]};
  UI.vSel=id; villageBarRefresh(); }
 else{ const hit=e.pointerType!=='mouse'&&vOnPlan(c); _vTap={x:e.clientX,y:e.clientY,hit,far:false,at:_vAt};
  if(UI.vPlace&&vBuildOf(UI.vPlace)&&!hit&&vOnGrid(c))vPlaceGhost(c); } });
document.addEventListener('pointermove',e=>{ if(!UI.vBuild||UI.screen!=='hub'||zoomHeld())return; const c=vCell(e); if(!c)return;
 if(_vTap&&Math.hypot(e.clientX-_vTap.x,e.clientY-_vTap.y)>8)_vTap.far=true; // a drag stays one, wherever it ends
 if(_vTap&&_vTap.hit&&!_vTap.far)return; // a finger that trembles on the plan
 if(_vd){ if(!_vd.on&&Math.hypot(e.clientX-_vd.sx,e.clientY-_vd.sy)>7){ _vd.on=true; const el=$(`.vh[data-house="${_vd.id}"]`);
 if(el)el.classList.add('dragging'); $('.village')?.classList.add('vdragging'); }
  if(_vd.on){ const sz=vSize(_vd.id);
   _vd.gx=clamp(Math.round(c[0]-_vd.ox),0,VGRID-sz[0]); _vd.gy=clamp(Math.round(c[1]-_vd.oy),0,VGRID-sz[1]);
   vGhost(_vd.gx,_vd.gy,vFits(villageSites(),_vd.gx,_vd.gy,_vd.id),vHouseImg(_vd.id),sz); } }
 else if(UI.vPlace&&vBuildOf(UI.vPlace)&&e.target.closest&&e.target.closest('#vworld'))vPlaceGhost(c); });
function vDrop(d){ const el=$(`.vh[data-house="${d.id}"]`); if(el)el.classList.remove('dragging'); vHideGhost();
 if(d.on){ _vSwallow=true; const p=villageSites()[d.id];
  if(d.gx===p[0]&&d.gy===p[1])return;
  if(villagePlace(d.id,d.gx,d.gy)){ SFX.click(); renderVillage(); } else { SFX.deny(); toast(Tx('No room there.')); }
 } else if(d.was){ UI.vSel=null; villageBarRefresh(); } }
/** Build the plan in hand here: the gold is paid now. */
function villageBuildAt(id,gx,gy){ if(!vFits(villageSites(),gx,gy,id)){ SFX.deny(); toast(Tx('No room there.')); return; }
 const cost=villageCost(id),n=vBuildOf(id).n; if(!villageRaise(id,gx,gy)){ SFX.deny(); toast(villageBusyWhy()
   ||Tx('Need {cost}g more ({cost2}g).',{cost:cost-G.gold,cost2:cost})); return; }
 UI.vPlace=null; _vAt=null; const now=villageDoneNow(); if(cost){ if(!now)villageJobShow(id); SFX.coin(); popRes('gold'); }
 else if(!villageGrowMark(id,''))SFX.bell();
 render();
 toast(now||cost?now||villageStartText(id,cost):Tx('You raised the {n}.',{n}));
 villageGrowthCheck(); }
/** A tap on empty ground: build the plan being placed (touch: a tap on the plan builds, one beside it moves it there), or move the
    selected house there. Only a tap pays: a drag never comes here (vDragEnd). */
function vTapGround(e,c,hit){ const id=UI.vPlace||UI.vSel,sz=id?vSize(id):[2,2],[gx,gy]=vCentred(c,sz),h=villageSites();
 if(UI.vPlace){ if(hit&&_vAt)villageBuildAt(UI.vPlace,_vAt[0],_vAt[1]);
  else if(e.pointerType!=='mouse')villageBarRefresh(); // the plan stands there already; the bar says what a tap on it does
  else villageBuildAt(UI.vPlace,gx,gy); return; }
 if(UI.vSel&&vFits(h,gx,gy,UI.vSel)&&(h[UI.vSel][0]!==gx||h[UI.vSel][1]!==gy)){ villagePlace(UI.vSel,gx,gy); SFX.click(); renderVillage();
 } }
/** The end of a drag with a plan in hand: it stays where it was let go and nothing is paid; off the grid it goes back to where it was. */
function vDragEnd(e,t){ _vSwallow=true; if(!vBuildOf(UI.vPlace))return; const c=vCell(e);
 if(c&&inWorldAt(e)&&!vUnder(e).closest('.vgate,.vcamp,.vloc')&&vOnGrid(c))vPlaceGhost(c); else{ _vAt=t.at; vGhostBack(); }
 villageBarRefresh(); }
document.addEventListener('pointerup',e=>{ if(!UI.vBuild||UI.screen!=='hub')return;
 if(_vd){ const d=_vd; _vd=null; // releasing outside the map cancels the move
  if(!inWorldAt(e)){ d.on=false; d.was=false; } vDrop(d); return; }
 const t=_vTap; _vTap=null; if(!t)return;
 const moved=t.far||Math.hypot(e.clientX-t.x,e.clientY-t.y)>8;
 if(!inWorld(e)){ if(moved&&UI.vPlace)vDragEnd(e,t); return; } // a mouse let go outside the map
 if(worksGround(e,moved))return;
 if(moved&&UI.vPlace){ vDragEnd(e,t); return; }
 if(moved||e.target.closest('.vgate,.vcamp,.vloc,.vws,.vplot'))return; const c=vCell(e); if(!c)return;
 if(!vOnGrid(c)){ // a tap off the grid (forest) leaves Build mode, but never with a house in hand
  if(!UI.vPlace&&!UI.vSel){ villageBuild(); return; }
  SFX.deny(); toast(Tx('Houses stand on the grid: tap a free spot inside it.')); return; }
 vTapGround(e,c,t.hit); });
/** Nothing is pressed any more: the browser took the touch over, or a second finger came down to zoom (the plan in hand goes back). */
function vPressOff(){ if(_vd){ const d=_vd; _vd=null; d.on=false; d.was=false; vDrop(d); }
 if(_vTap&&UI.vPlace&&zoomHeld()){ _vAt=_vTap.at; vGhostBack(); } _vTap=null; }
document.addEventListener('pointercancel',vPressOff);
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||!UI.vBuild||UI.screen!=='hub'||$('#modal-root').innerHTML)return;
 villageBuildBack(); if(document.activeElement===document.body)
  vKeyFocus(`#vdock [data-act="${UI.vBuild?'villagePlanList':'villageBuild'}"]`); });
registerFns({villageBuild,villagePlanList,villagePick,villageCancelPlace,villageDemolishAsk,villageGateLock});
