/* The Hollow Estate — Ještěd · js/village.js
   Map village (Settings → Village → Map): one continuous world, village + road. Desktop scrolls right, portrait scrolls down.
   8x8 grid of 2x2 houses, the Road Gate in its own strip beside the grid, camps and locations along the road.
   Minimal corner HUD (Roster, Journal, Build); everything else lives on the houses or in modals.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Painted terrain canvas, kept between renders (a render rebuilds the DOM, the terrain only changes with layout/size). */
let _vTer=null;
/** Geometry of the world for this viewport, in cells (road coordinates: see village-deco.js). */
function villageGeo(){
 const best=pathBest(),K=Math.max(3,best+2),portrait=innerWidth<innerHeight*.95;
 const cs=portrait?clamp(Math.floor(innerWidth/10),26,90):clamp(Math.floor(innerHeight/10),24,110);
 const uEnd=vCampU(K)+2.5,len=uEnd+3,WC=portrait?10:len,HC=portrait?len:10;
 const geo={portrait,cs,K,best,uEnd,WC,HC,W:WC*cs,H:HC*cs,spots:[],glows:[],camps:[],locs:[]};
 for(let k=1;k<=K;k++){ const [x,y]=vPt(geo,vCampU(k),5); geo.camps.push({k,x,y}); geo.spots.push([x,y,2]);
  geo.glows.push([x,y+.15,2.3,'255,168,76',k<=best?.3:.1]); }
 const nu=nextUndiscovered();
 LOCATIONS.forEach((l,i)=>{ const disc=locationDiscovered(l.id),camp=locationCamp(l);
  if(!(disc||(nu&&nu.id===l.id))||camp>K)return;
  const [x,y]=vPt(geo,vCampU(camp),5+(i%2?1:-1)*3.1);
  geo.locs.push({l,disc,x,y,bw:3.2,bh:3.6,art:VLOC_ART[l.id]||l.art}); geo.spots.push([x,y,2.6]);
  geo.glows.push([x,y+1,2.4,'255,190,110',disc?.22:.06]); });
 const g=vPt(geo,9.5,5); geo.glows.push([g[0],g[1],2.6,'255,190,100',.22]);
 return geo; }
/** Chimney spots (% across the house) that breathe a little smoke. */
const VSMOKE={smith:30,tavern:46,sanitarium:66,guild:50,shop:40};
function villageHouseHTML(id,pos,cs){ const b=vBuildOf(id),sub=villageSub(id);
 return `<button class="vh${UI.vSel===id?' sel':''}" data-act="villageHouse" data-a1="${id}" data-house="${id}"
  style="left:${(VMARGIN+pos[0])*cs}px;top:${(VMARGIN+pos[1])*cs}px;z-index:${10+pos[1]}" aria-label="${b.n}${sub?', '+sub:''}">
  <img src="assets/${b.img}.webp" alt="" draggable="false">${VSMOKE[id]?`<i class="vsmoke" style="left:${VSMOKE[id]}%"></i>`:''}<span
 class="vl">${b.n}${sub?`<small>${sub}</small>`:''}</span></button>`; }
function villageGateHTML(geo){ const cs=geo.cs,p=geo.portrait;
 return `<button class="vgate" data-act="${UI.vBuild?'villageGateLock':'gotoEmbark'}" aria-label="Road Gate, embark"
  style="left:${(p?4:9)*cs}px;top:${(p?9:4)*cs}px;width:${(p?2:1)*cs}px;height:${(p?1:2)*cs}px;z-index:12">
  ${villageGateSVG(p)}<span class="vl">Road Gate<small>Embark</small></span></button>`; }
function villageCampHTML(c,geo){ const cs=geo.cs,ok=c.k<=geo.best,w=1.7*cs,h=1.28*cs;
 return `<button class="vcamp${ok?'':' dim'}" data-act="villageCamp" data-a1="${c.k}"
 style="left:${c.x*cs-w/2}px;top:${c.y*cs-h*.55}px;width:${w}px;height:${h}px;z-index:11"
  aria-label="Camp ${c.k}${ok?', embark from here':', not reached yet'}">${villageCampSVG()}<span class="vl">Camp ${c.k}</span></button>`; }
function villageLocHTML(o,geo){ const cs=geo.cs,{l,disc}=o,w=(disc?o.bw:1.7)*cs,h=(disc?o.bh:1.7)*cs,n=disc?destMissions(l.id).length:0;
 return `<button class="vloc${disc?'':' rumour'}" data-act="${disc?'villageLoc':'villageRumour'}" data-a1="${l.id}"
  style="left:${o.x*cs-w/2}px;top:${o.y*cs-h/2}px;width:${w}px;height:${h}px;z-index:11"
 aria-label="${disc?esc(l.n)+', embark':'Rumour of a place beyond the road'}">
  ${disc?`<img src="assets/${o.art}.webp" alt="" draggable="false">`:villageRumourSVG()}
  <span class="vl">${disc?esc(l.n):'? ? ?'}<small>${disc?n+' quest'+(n===1?'':'s'):'rumour'}</small></span></button>`; }
function villageHudHTML(){ const up=unseenQuests().length;
 return `<div class="vhud"><button class="vbtn vtl" data-act="villageRoster">Roster <span
 class="vsub">${G.roster.length}/${rosterCap()}</span></button>
  <div class="vres" aria-label="Resources"><span class="coin">● <b>${G.gold}</b></span><span class="crest">◆
 <b>${G.crests}</b></span><span class="bust">♟ <b>${G.busts}</b></span></div>
  <button class="vbtn vtr" data-act="villageJournal">Journal${up?` <span class="tab-badge">${up}</span>`:''}</button>
  <button class="vbtn vbl${UI.vBuild?' on':''}" data-act="villageBuild" aria-pressed="${!!UI.vBuild}">${UI.vBuild?'Done':'Build'}</button>
  <div class="vbr"><button class="vbtn" data-act="showSettings" aria-label="Settings">⚙︎</button>
   <button class="vbtn" data-act="villageJump" data-a1="home" aria-label="Village" title="Village">⌂</button>
   <button class="vbtn" data-act="villageJump" data-a1="far" aria-label="Furthest camp" title="Furthest camp">★</button></div>
  ${UI.vBuild?`<div class="vbar" id="vbar">${villageBarHTML()}</div>`:''}</div>`; }
/** The terrain canvas for this layout and size: reused when nothing that shapes it has changed. */
function villageTerrain(geo,houses){ const sig=villageSig(),key=[sig,geo.portrait,geo.cs,geo.K,geo.locs.length].join('|');
 if(_vTer&&_vTer.key===key)return _vTer.cv;
 const cv=document.createElement('canvas'); cv.className='vterrain';
 villageDrawTerrain(cv,geo,{houses,deco:villageDecor(houses,geo.portrait,villageRichness(),sig+geo.portrait)});
 _vTer={key,cv}; return cv; }
function renderVillage(){
 if(G.roster.length+G.coach.length<4){ refreshCoach(); save(); } startAmbient(); UI.pop={};
 document.body.classList.remove('bg-hub'); document.body.classList.add('bg-village');
 const geo=villageGeo(),houses=villageHouses(),cs=geo.cs;
 $('#app').innerHTML=`<div class="village${geo.portrait?' vport':''}${UI.vBuild?' vbuild':''}${UI.vPlace?' vplacing':''}"
 style="--cs:${cs}px">
  <div class="vmap" id="vmap"><div class="vworld" id="vworld" data-cs="${cs}" style="width:${geo.W}px;height:${geo.H}px">
   ${UI.vBuild?`<div class="vgrid" style="left:${VMARGIN*cs}px;top:${VMARGIN*cs}px;width:${VGRID*cs}px;height:${VGRID*cs}px"></div>`:''}
   ${Object.keys(houses).map(id=>villageHouseHTML(id,houses[id],cs)).join('')}${villageGateHTML(geo)}
   ${geo.camps.map(c=>villageCampHTML(c,geo)).join('')}${geo.locs.map(o=>villageLocHTML(o,geo)).join('')}
   <div class="vghost" id="vghost" hidden></div></div></div><div class="vfade"></div>${villageHudHTML()}</div>`;
 $('#vworld').prepend(villageTerrain(geo,houses));
 const m=$('#vmap'); if(UI.vScroll){ m.scrollLeft=UI.vScroll[0]; m.scrollTop=UI.vScroll[1]; }
 const edge=()=>{ UI.vScroll=[m.scrollLeft,m.scrollTop];
  const end=geo.portrait?m.scrollTop+m.clientHeight>=m.scrollHeight-8:m.scrollLeft+m.clientWidth>=m.scrollWidth-8;
  m.parentElement.classList.toggle('vend',end); };
 m.addEventListener('scroll',edge,{passive:true}); edge();
 m.addEventListener('wheel',e=>{ if(geo.portrait||e.ctrlKey)return; e.preventDefault(); m.scrollLeft+=e.deltaY+e.deltaX; },{passive:false});
 villageRefreshModal(); villageFirstHint(); }
/** One-time tip on first visit (saved with the settings). */
function villageFirstHint(){ const st=settings(); if(st.vHint||$('#modal-root .modal'))return; st.vHint=true;
 try{ localStorage.setItem('hollow-estate-settings',JSON.stringify(st)); }catch(e){}
 toast('Tap a house to open it. Drag the map to travel along the road.'); }
/** A re-render rebuilds the map, so an open village page (house, roster, journal) is redrawn to match the new state. */
function villageRefreshModal(){ const m=$('#modal-root .vmodal'); if(!m)return; const k=m.dataset.vh;
 if(k==='journal')villageJournal(true); else if(k==='roster')villageRoster(true);
 else if(villageHouses()[k])villageModal(k); else closeModal(); }
function villageNotBuilt(id){ const b=vBuildOf(id); toast(`The ${b?b.n:'house'} is not built. Open Build and raise it from its plan.`); }
/** Classic hub tab (checklist buttons, other screens) mapped onto the house that owns that page. */
function villageTab(t,place){ SFX.click();
 const id={coach:'coach',graveyard:'graveyard',relief:{Abbey:'abbey',Sanitarium:'sanitarium'}[place]||'tavern',
  upgrades:{'Guild Hall':'guild',Tavern:'tavern',Abbey:'abbey','Stagecoach Network':'coach'}[place]||'smith'}[t];
 if(t==='roster')return villageRoster(); if(!id){ closeModal(); return; }
 if(!villageHouses()[id])return villageNotBuilt(id); UI.place=place||vBuildOf(id).n; villageModal(id); }
function villagePage(id){ const b=vBuildOf(id),u=b.up?UPGRADES.find(x=>x.id===b.up):null,up=u?upgradeCard(u):'';
 if(b.tab==='coach')return hubCoach()+up; if(b.tab==='relief')return hubRelief()+up; if(b.tab==='upgrades')return up;
 if(b.tab==='graveyard')return hubGraveyard();
 return `<p class="narrator">“Lamp oil, rope and tinned meat. Whatever the road needs, we have counted it twice.”</p>
  <div class="row" style="margin-top:14px"><button class="primary" data-act="embarkProv">Pack provisions</button></div>`; }
function villageModal(id){ const b=vBuildOf(id);
 modal(`<div class="vmodal" data-vh="${id}"><div class="vm-head"><img class="vm-art" src="assets/${b.img}.webp"
 alt=""><h2>${b.n}</h2></div>${villagePage(id)}</div>`); }
function villageHouse(id){ if(_vSwallow||UI.vBuild)return; if(!villageHouses()[id])return; SFX.click(); UI.place=vBuildOf(id).n;
 villageModal(id); }
function villageRoster(again){ if(!again)SFX.click(); modal(`<div class="vmodal" data-vh="roster"><h2>Roster</h2>${hubRoster()}</div>`); }
function villageJournal(again){ if(!again)SFX.click();
 const won=G.campaignWon?`<div class="panel" style="margin:10px 0;text-align:center"><h3 style="color:var(--gold2)">The Steward Is
 Dismissed</h3>
  ${campaignRecapHTML()}<div class="row" style="justify-content:center;margin-top:12px"><button class="primary"
 data-act="confirmNewCampaign">Begin a New Campaign</button></div></div>`:'';
 modal(`<div class="vmodal" data-vh="journal"><h2>Journal</h2><p class="narrator" style="margin:8px
 0">“${hubNarratorLine()}”</p>${won}${noticeBoardHTML()}${marchChecklist()}
  <div class="row" style="margin-top:14px">
   <span class="small">Expeditions completed: <b style="color:#fff">${G.missionsDone}</b> · Week ${G.week}</span><span
 class="spacer"></span>
   <button class="quiet" data-act="resetCampaign">Abandon Campaign</button></div></div>`); }
function villageCamp(k){ if(_vSwallow)return; if(k>pathBest()){ toast(`Camp ${k} is not reached yet. Walk the road to find it.`); return; }
 embarkTo('road'); UI.startCamp=k; render(); }
function villageLoc(id){ if(!_vSwallow)embarkTo(id); }
function villageRumour(id){ if(_vSwallow)return; const l=locationById(id); if(l)toast(l.rumour); }
/** Quick jump: the village (⌂) or the furthest camp (★), centred. */
function villageJump(to){ const m=$('#vmap'); if(!m)return; SFX.click(); const geo=villageGeo(),cs=geo.cs;
 const c=to==='far'&&geo.best>0?geo.camps[geo.best-1]:null,x=c?c.x*cs:0,y=c?c.y*cs:0;
 const left=geo.portrait?0:Math.max(0,x-m.clientWidth/2),top=geo.portrait?Math.max(0,y-m.clientHeight/2+44):0;
 m.scrollTo({left,top,behavior:reducedMotion()?'auto':'smooth'}); }
/* Mouse: drag the empty map to pan it (touch scrolls natively). A pan or a drop swallows the click that follows. */
let _vSwallow=false,_vPan=null,_vRz=0;
document.addEventListener('pointerdown',e=>{ _vSwallow=false; const m=e.target.closest&&e.target.closest('#vmap');
 if(!m||e.pointerType!=='mouse'||e.button!==0||(UI.vBuild&&(UI.vPlace||e.target.closest('.vh'))))return;
 _vPan={x:e.clientX,y:e.clientY,l:m.scrollLeft,t:m.scrollTop,m,on:false}; });
document.addEventListener('pointermove',e=>{ if(!_vPan)return; const dx=e.clientX-_vPan.x,dy=e.clientY-_vPan.y;
 if(!_vPan.on&&Math.hypot(dx,dy)>6){ _vPan.on=true; _vSwallow=true; _vPan.m.classList.add('panning'); }
 if(_vPan.on){ _vPan.m.scrollLeft=_vPan.l-dx; _vPan.m.scrollTop=_vPan.t-dy; } });
document.addEventListener('pointerup',()=>{ if(_vPan){ _vPan.m.classList.remove('panning'); _vPan=null; } });
document.addEventListener('click',e=>{ if(_vSwallow){ _vSwallow=false; e.stopPropagation(); e.preventDefault(); } },true);
window.addEventListener('resize',()=>{ if(UI.screen!=='hub'||!villageOn()||!$('#vmap'))return; cancelAnimationFrame(_vRz);
 _vRz=requestAnimationFrame(renderVillage); });
registerFns({villageHouse,villageCamp,villageLoc,villageRumour,villageRoster,villageJournal,villageJump});
