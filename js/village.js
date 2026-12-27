/* The Hollow Estate · js/village.js
   Map village (Settings → Village → Map): one continuous world, village + road. Desktop scrolls right, portrait scrolls down.
   VGRID x VGRID grid of 2x2 houses, the Road Gate in its own strip beside the grid, camps and locations along the road.
   The bottom bar (Roster, Build, Notices, Embark, jumps); everything else lives on the houses or in modals.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _vTer=null; // the painted terrain, kept between renders: it only changes with layout, size and what stands on it
let _vTerJob=/** @type {any} */(null); // the terrain being painted ahead, {key, it: its steps} (villageAhead)
/** Geometry of the world for this viewport, in cells (road coordinates: see village-deco.js). */
function villageGeo(){
 const bw=UI.vBox?UI.vBox[0]:innerWidth,bh=UI.vBox?UI.vBox[1]:innerHeight;
 const best=pathBest(),K=Math.max(3,best+2),portrait=bw<bh*.95,st=$('#vstage');
 // the stage lies between the two bars; in landscape little snow is kept under the grid (`tall`): the bar follows
 const avW=st?st.clientWidth:bw,avH=st?st.clientHeight:bh-108,phone=Math.min(bw,bh)<VSTYLE.compactBelow;
 const m=phone?VSTYLE.compactMargin:VMARGIN,side=VGRID+2*m,tall=VGRID+m+(phone?0:.5);
 const cs=portrait?clamp(avW/side,26,90):clamp(Math.floor(Math.max(240,avH)/tall),24,110);
 // landscape: cs is floored, so stretch the world down to the stage's full height (no bare band under the forest)
 // the world always reaches the far edge of the stage: early on two camps are shorter than a wide screen, so the road runs on into the mist
 const need=(portrait?avH:avW)/cs+VMARGIN-m,uEnd=Math.max(vCampU(K)+2.5,need-3),len=uEnd+3;
 const low=!portrait&&avH<tall*cs-1; // lower than the smallest village (a phone on its side under a browser bar): drag it up and down too
 const WC=portrait?VSIDE:len,HC=portrait?len:Math.max(VSIDE,Math.ceil(avH)/cs+VMARGIN-m);
 const geo={portrait,low,cs,crop:(VMARGIN-m)*cs,K,best,uEnd,WC,HC,W:WC*cs,H:HC*cs,spots:[],glows:[],camps:[],locs:[]};
 for(let k=1;k<=K;k++){ const u=vCampU(k),[x,y]=vPt(geo,u,VMID+vRoadWave(u));
  geo.camps.push({k,x,y}); geo.spots.push([x,y,VSTYLE.campClearR]);
  geo.glows.push([x,y+.12,1.85,k<=best?'255,164,72':'150,180,220',k>best?.08:k>best-2?.32:.17]); }
 const nu=nextUndiscovered();
 LOCATIONS.forEach(l=>{ const disc=locationDiscovered(l.id),camp=locationCamp(l),u=vCampU(camp);
  if(!(disc||(nu&&nu.id===l.id))||camp>K)return;
  const [x,y]=vPt(geo,u,VMID+vRoadWave(u)+l.side*VSTYLE.locSide);
  geo.locs.push({l,disc,x,y,...VLOC_SIZE[l.prison?1:0],art:VLOC_ART[vLocKey(l)]||l.art}); geo.spots.push([x,y,disc?VSTYLE.locClearR:2.05]);
  geo.glows.push([x,y+.8,disc?2.35:1.5,disc?'255,186,102':'255,196,120',disc?.22:.11]); });
 const g=vPt(geo,geo.portrait?VE+.85:VE+.55,VMID),gg=VSTYLE.gateGlow;
 geo.glows.push([g[0],g[1],+gg[2],String(gg[0]),+gg[1]]);
 const f=vPt(geo,V_FIRE[0],V_FIRE[1]); geo.glows.push([f[0],f[1]+.05,1.55,'255,160,70',.34]); // the gate campfire
 return geo; }
/** Chimney spots (% across the house) that breathe a little smoke. */
// a level picture may override (key '<id>-<n>'); 0 = none: guild levels 0, 1, 3 draw no chimney,
// sanitarium-3 has painted smoke
const VSMOKE={smith:30,tavern:46,sanitarium:66,guild:0,'guild-2':50,'sanitarium-3':0,shop:40};
/** Sideways the plates are wider than the houses: slide a house's plate the shortest way that clears the gate, camps and neighbours. */
function villageLabelsApart(){ const w=$('#vworld'); if(!w||w.closest('.vport'))return; const cs=+w.dataset.cs,wr=w.getBoundingClientRect();
 const min=villageGeo().crop+3,els=$$('#vworld :is(.vh,.vws) .vl');
 const box=e=>{ const b=e.getBoundingClientRect(); return [b.left-wr.left,b.top-wr.top,b.right-wr.left,b.bottom-wr.top]; };
 els.forEach(e=>{ e.style.translate=''; }); const put=$$('#vworld :is(.vgate,.vcamp,.vloc) .vl').map(box),tries=[];
 for(let x=-1.1;x<=1.101;x+=.1)for(const y of [0,.12,.24,-.12,-.24])tries.push([x*cs,y*cs]);
 tries.sort((a,b)=>Math.hypot(a[0],a[1]*1.6)-Math.hypot(b[0],b[1]*1.6));
 els.map(e=>[e,box(e)]).sort((a,b)=>a[1][0]-b[1][0]).forEach(([e,b])=>{
  const at=([x,y])=>[b[0]+x,b[1]+y,b[2]+x,b[3]+y],ok=t=>{ const q=at(t);
   return q[0]>=min&&!put.some(o=>q[0]<o[2]+3&&q[2]>o[0]-3&&q[1]<o[3]+1&&q[3]>o[1]-1); };
  const t=tries.find(ok)||[0,0]; put.push(at(t)); if(t[0]||t[1])e.style.translate=`${t[0].toFixed(1)}px ${t[1].toFixed(1)}px`; }); }
function villageHouseHTML(id,pos,cs){ const b=vBuildOf(id),sub=villageJobSub(id,villageSub(id)),up=villageUpMark(id);
 const rest=villageRestLine(id),job=villageJobAt(id),site=!!job&&!job.up; // a house on its building site has no smoke, forge or people yet
 const sx=site?0:vSmokeX(id),sm=sx?`<i class="vsmoke" style="left:${sx}%"></i><i class="vsmoke vs2" style="left:${sx}%"></i>`:'';
 const fg=id==='smith'&&!site?'<i class="vforge"></i>':'';
 return `<button class="vh${vSize(id)[0]===1?' v1':''}${UI.vSel===id?' sel':''}${vJobClass(id)}" data-act="villageHouse" data-a1="${id}"
  data-house="${id}"
  style="left:${(VMARGIN+pos[0])*cs}px;top:${(VMARGIN+pos[1])*cs}px;--z:${10+pos[1]};--vce:${vJobMs(id)}ms"
  aria-label="${b.n}${sub.t?', '+sub.t:''}${rest?', '+rest:''}${up?', '+Tx('upgrade ready'):''}">
  <span class="vha">${villageHouseArtHTML(id)}${fg}${sm}${site?'':villageHouseFolkHTML(id)}</span>
  <span class="vl">${villageLabelHTML(up+b.n,sub,rest)}</span></button>`; }
/** Who rests in this house, for its label ('' = nobody): a line of its own, under what can be done there. */
function villageRestLine(id){ const n=restingAt(id).length; return n?Tx('{rest} resting',{rest:n}):''; }
/** A map label: the name, then its subtitle (red when urgent), then who rests there. */
function villageLabelHTML(name,sub,rest=''){
 return `<span>${name}</span>`+(sub.t?`<small${sub.warn?' class="warn"':''}>${sub.t}</small>`:'')
 +(rest?`<small class="rest">☾ ${rest}</small>`:''); }
function villageGateHTML(geo){ const cs=geo.cs,p=geo.portrait,sub=villageSub('gate');
 return `<button class="vgate" data-act="${UI.vBuild?'villageGateLock':'gotoEmbark'}" aria-label="${
   Tx('Road Gate, {x}',{x:sub.t.toLowerCase()})}"
  style="left:${(p?VMID-1:VE)*cs}px;top:${(p?VE+.35:VMID-1)*cs}px;width:${(p?2:1)*cs}px;height:${(p?1.15:2)*cs}px">
  ${villageGateArt(p)}${villageGateDress(p)}<span class="vl">${villageLabelHTML(Tx('Road Gate'),sub)}</span></button>`; }
function villageCampHTML(c,geo){ const cs=geo.cs,ok=c.k<=geo.best,w=1.75*cs,h=1.2*cs;
 return `<button class="vcamp${ok?'':' dim'}" data-act="villageCamp" data-a1="${c.k}"
  style="left:${c.x*cs-w/2}px;top:${c.y*cs-h*.56}px;width:${w}px;height:${h}px;z-index:14"
  aria-label="${ok?Tx('Camp {k}, embark from here',{k:c.k}):Tx('Camp {k}, not reached yet',{k:c.k})}">${
   villageCampArt(c.k,geo.best)}<span class="vl">${Tx('Camp {k}',{k:c.k})}</span></button>`; }
function villageLocHTML(o,geo){ const cs=geo.cs,{l,disc}=o,w=(disc?o.bw:1.58)*cs,h=(disc?o.bh:2.12)*cs,open=disc&&prisonEmpty(l);
 const n=disc?destMissions(l.id).length:0,sub=open?Tx('cells empty'):disc?Txn(n,'{n} quest','{n} quests'):Tx('rumour');
 return `<button class="vloc${disc?'':' rumour'}" data-act="${disc?'villageLoc':'villageRumour'}" data-a1="${l.id}"
  style="left:${o.x*cs-w/2}px;top:${o.y*cs-h/2}px;width:${w}px;height:${h}px;z-index:14"
  aria-label="${open?Tx('{x}, its cells empty',{x:esc(l.n)}):disc?Tx('{x}, embark',{x:esc(l.n)}):Tx('Rumour of a place beyond the road')}">
  ${disc?`<img src="assets/${o.art}.webp" alt="" draggable="false">${open?'':villageWindowsHTML(vLocKey(l),'loc')}`:villageRumourArt()}
  <span class="vl">${disc?esc(l.n):'? ? ?'}<small>${sub}</small></span></button>`; }
/** Over the map: the plan tray in Build mode, and the first steps. */
function villageHudHTML(){
 return `<div class="vhud">${UI.vBuild?`<div class="vpop" id="vpop">${villagePopHTML()}</div>`:''}${villageGuideHTML()}</div>`; }
/** The bottom bar, the twin of the road's belt: everything that is not a house, under the thumb. In Build mode its tools take over. */
const vWinBtn=(act,o)=>pouchBtn({act,attrs:'data-win',pressed:barWin()===act,...o}); // its window closes with the same button
function villageBarHTML(){ const port=(UI.vBox?UI.vBox[0]:innerWidth)<(UI.vBox?UI.vBox[1]:innerHeight)*.95;
 const jump=(to,icon,name,aria)=>pouchBtn({act:'villageJump',a1:to,art:barIcon(icon),name,aria,title:aria,cls:'vjump'});
 const seam='<i class="belt-seam"></i>',jumps=jump('home',port?'north':'back',Tx('Village'),Tx('Village'))
  +(pathBest()?jump('far',port?'south':'fwd',Tx('Camp {k}',{k:pathBest()}),Tx('Furthest camp')):'');
 // the jumps only move the map: while a window is open their place belongs to Close (barMark), so no button beside it ever shifts
 const slot=`<span class="vslot" style="--n:${pathBest()?2:1}"><span class="vjumps">${jumps}</span>${
  pouchBtn({act:'villageClose',art:barIcon('close'),name:Tx('Close'),cls:'vclose'})}</span>`;
 const box=(h,name)=>`<div class="belt" role="group" aria-label="${name}">${h}${seam}${slot}</div>`;
 if(UI.vBuild)return `<div class="vstatus">${villageStatusHTML()}</div>${box(villageToolsHTML(),Tx('Build'))}`;
 const gate=villageSub('gate'),news=unseenQuests().length+(visitNow()?1:0),ready=G.roster.filter(heroReady).length;
 return box(vWinBtn('villageRoster',{art:barIcon('roster')+vLevelsBadge(),name:Tx('Roster'),
   n:`${G.roster.length}<span class="of">/${rosterCap()}</span>`,aria:`${Tx('Roster')} ${G.roster.length}/${rosterCap()}`})
  +pouchBtn({act:'villageBuild',art:barIcon('hammer')+vBuildBadge(),name:Tx('Build')})
  +(villageHouses().board?pouchBtn({act:'villageToggleBoard',art:barIcon('notice'),name:Tx('Notices'),n:news||null,pressed:!!UI.vBoardOpen,
   aria:Tx('Notice Board')+(news?', '+Tx('{news} new!',{news}):''),title:Tx('Notice Board')}):'')
  +vWinBtn('gotoEmbark',{main:true,art:barIcon('trail'),name:Tx('Embark'),n:gate.warn?`${ready}/4`:null,cls:gate.warn?'warn':'',
   aria:Tx('Road Gate, {x}',{x:gate.t.toLowerCase()}),title:Tx('Road Gate')}),Tx('Village')); }
/** Gold ↑N beside the Roster's icon while N heroes can level up. */
function vLevelsBadge(){ const n=G.roster.filter(h=>levelReady(h)&&!levelUpWhy(h)).length;
 return n?`<span class="vlvl" title="${Txn(n,'{n} hero ready to level up','{n} heroes ready to level up')}">↑${n}</span>`:''; }
/** All that shapes the terrain of this layout and size. */
function villageTerrainKey(geo){ return [villageSig(),geo.portrait,geo.cs,geo.K,Math.ceil(geo.W),Math.ceil(geo.H),geo.locs.length,
 !!vSnowReady(),worksCleared().join(),villageSiteId(),villageFellKey(),villageWeekKey(),
 geo.best>TUNE.exterior.regions[0].from&&!!vLandsReady(),villageStage()===2&&!!vTowerPic(geo.portrait)].join('|'); }
/** Paint it, step by step. */
function* villageTerrainSteps(key,geo,houses){ const cv=document.createElement('canvas'); cv.className='vterrain';
 const deco=villageDecor(houses,geo.portrait,villageRichness(),geo.portrait?'up':'wide');
 deco.items.push(...villageWeekItems(houses,deco,geo.portrait)); yield;
 yield* villageDrawTerrain(cv,geo,{houses,deco});
 _vTer={key,cv,size:geo.W+'x'+geo.H,paths:deco.paths,lamps:deco.items.filter(d=>d.t==='lamp').map(d=>[d.x+VMARGIN,d.y+VMARGIN,!!d.torch]),
  well:deco.items.filter(d=>d.t==='prop'&&d.k===4).map(d=>[d.x+VMARGIN,d.y+VMARGIN])[0]}; }
/** The terrain canvas: reused when nothing that shapes it has changed; what was begun ahead is only finished. In Build mode (a house
 *  raised, moved, a plot cleared) the one on screen stays for a moment and the new one is painted beside the game. */
function villageTerrain(geo,houses){ const key=villageTerrainKey(geo); if(_vTer&&_vTer.key===key&&!_vTer.lost)return _vTer.cv;
 if(UI.vBuild&&_vTer&&!_vTer.lost&&_vTer.cv.isConnected&&_vTer.size===geo.W+'x'+geo.H)return villageGroundLater(key,geo,houses);
 const J=_vTerJob; _vTerJob=null; runSteps(J&&J.key===key?J.it:villageTerrainSteps(key,geo,houses)); return _vTer.cv; }
/** Paint this ground in the pauses of the page, then draw the village on it; the old one until then. */
function villageGroundLater(key,geo,houses){ if(!_vTerJob||_vTerJob.key!==key)_vTerJob={key,it:villageTerrainSteps(key,geo,houses)};
 aheadJob('ground',ms=>{ const end=performance.now()+ms; if(UI.screen!=='hub'||!_vTerJob)return true;
  do{ if(_vTerJob.it.next().done){ _vTerJob=null; // drawn by a job of its own: it may line up the next ground
   return [{key:'ground:show',step:()=>{ if(UI.screen==='hub')renderVillage(); return true; }}]; } }while(performance.now()<end);
  return false; }); return _vTer.cv; }
/** Paint the ground of the village before the party is home (scene-ahead.js): while the summary is read, or the title shows. What
 *  the road still had in line is of no use any more. */
function villageAhead(){ AHEAD.q.length=0; aheadJob('village',ms=>{ const end=performance.now()+ms; if(UI.screen==='hub')return true;
 if(!_vTerJob){ if(!vSnowReady())return null; const geo=villageMeasure(),key=villageTerrainKey(geo);
  if(EXP)villageStrideAhead(partyHeroes(),geo.cs); if(_vTer&&_vTer.key===key&&!_vTer.lost)return true;
  _vTerJob={key,it:villageTerrainSteps(key,geo,villageSites())}; return false; }
 while(performance.now()<end)if(_vTerJob.it.next().done){ _vTerJob=null; return true; }
 return false; }); }
/** The village's layout while something else is on screen: its bars are put on the page unseen, for the room they leave. */
function villageMeasure(){ const t=document.createElement('div'); t.innerHTML=villageShellHTML();
 const el=/** @type {HTMLElement} */(t.firstElementChild);
 el.style.visibility='hidden'; el.inert=true; document.body.appendChild(el); try{ return villageGeo(); }finally{ el.remove(); } }
/** The village screen without its map, in its parts: the two bars and the stage between them. */
function villageShell(){ const bw=UI.vBox?UI.vBox[0]:innerWidth,bh=UI.vBox?UI.vBox[1]:innerHeight;
 return {box:UI.vBox?` style="width:${bw}px;height:${bh}px;right:auto;bottom:auto"`:'',
  cls:`village${bw<bh*.95?' vport':''}${UI.vBuild?' vbuild':''}${UI.vPlace?' vplacing':''}`,top:topbar(),bar:villageBarHTML()}; }
function villageShellHTML(S=villageShell()){ return `<div class="${S.cls}"${S.box}>${S.top}<div class="vstage" id="vstage"></div>`
  +`<div class="vdock" id="vdock">${S.bar}</div></div>`; }
/** Phones drop the pixels of canvases in background tabs, not always with an event, so a long absence counts as a loss too.
 *  (Reading a pixel to check is no option: on file:// the snow tile taints the canvas.) */
const VTER_AWAY=60000;
let _vHidAt=0;
function villageTerrainLost(){ if(_vTer)_vTer.lost=true; _vTerJob=null; }
/** Swap a lost ground for a fresh one, leaving the rest of the map alone. */
function villageTerrainRevive(){ const old=$('.vterrain');
 if(UI.screen==='hub'&&!document.hidden&&old&&_vTer&&_vTer.lost)old.replaceWith(villageTerrain(villageGeo(),villageSites())); }
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ _vHidAt=Date.now(); return; }
 if(_vHidAt&&Date.now()-_vHidAt>VTER_AWAY)villageTerrainLost();
 _vHidAt=0; villageTerrainRevive(); });
onCanvasesLost(()=>{ villageTerrainLost(); villageTerrainRevive(); });
/** Live flicker over the painted lamps (the lamp itself is baked into the terrain; this is only its breathing light). */
function villageLampGlows(cs){ return (_vTer?_vTer.lamps:[]).map(([x,y,t],i)=>`<i class="vlamp-glow${t?' torch':''}" style="left:${x*cs}px;`
 +`top:${(y-.71)*cs}px;animation-duration:${(2.3+(i*.37)%1.1).toFixed(2)}s;animation-delay:-${((i*.61)%2).toFixed(2)}s"></i>`).join(''); }
/** An empty map of this size on the stage, with the snow and the panels over it. */
function villageStage0(geo,st,vil){ const cs=geo.cs;
 vil.style.setProperty('--cs',cs+'px'); vil.style.setProperty('--vcrop',geo.crop+'px'); vil.classList.toggle('vlow',geo.low);
 st.innerHTML=`<div class="vmap" id="vmap"><div class="vworld" id="vworld" data-cs="${cs}" style="width:${geo.W}px;height:${geo.H}px">
  <div class="vghost" id="vghost" hidden></div></div></div><div class="vfade"></div>${villageSnowHTML()}<div class="vhud"></div>
  <div class="vboard-panel" id="vboard-panel" hidden></div>`; }
/** Where the player had scrolled the map to, and the listeners that remember it. */
function villageScrolls(geo,vil){
 const m=$('#vmap'); if(UI.vScroll){ m.scrollLeft=geo.portrait?0:UI.vScroll[0]; m.scrollTop=geo.portrait||geo.low?UI.vScroll[1]:0; }
 else if(geo.low)m.scrollTop=(m.scrollHeight-m.clientHeight)/2;
 const edge=()=>{ UI.vScroll=[geo.portrait?0:m.scrollLeft,geo.portrait||geo.low?m.scrollTop:0];
  const end=geo.portrait?m.scrollTop+m.clientHeight>=m.scrollHeight-8:m.scrollLeft+m.clientWidth>=m.scrollWidth-8;
  vil.classList.toggle('vend',end); };
 m.addEventListener('scroll',edge,{passive:true}); edge();
 m.addEventListener('wheel',e=>{ if(geo.portrait||e.ctrlKey)return;
  e.preventDefault(); m.scrollLeft+=e.deltaY+e.deltaX; },{passive:false}); }
/** All that lies on the ground of the map, from back to front: [name, html] (kept by js/village-keep.js). */
function villagePieces(geo,sites,waiting){ const cs=geo.cs,m=VMARGIN*cs,g=VGRID*cs;
 return [['lamps',villageLampGlows(cs)],['mist',villageMistHTML(geo)],['fire',villageFireHTML(geo)],
  ['fell',villageFellHTML(geo)],['waiting',waiting],
  ['feast',villageFeastHTML(geo)],['visit',visitHTML(geo)],['defs',villageFigureDefs()],
  ['grid',UI.vBuild?`<div class="vgrid" style="left:${m}px;top:${m}px;width:${g}px;height:${g}px"></div>`:''],
  ...Object.keys(sites).map(id=>['house '+id,villageHouseHTML(id,sites[id],cs)]),['gate',villageGateHTML(geo)],
  ...geo.camps.map(c=>['camp '+c.k,villageCampHTML(c,geo)]),...geo.locs.map(o=>['place '+o.l.id,villageLocHTML(o,geo)]),
  ...worksPieces(geo)]; }
/** Draw the village. What is on screen already and has not changed stays as it is, people on their way included. */
function renderVillage(){
 if(seatVolunteer())save();
 document.body.classList.add('bg-village');
 const P=vKeepBars(villageShell()),geo=villageGeo(),sites=villageSites(),st=$('#vstage'),vil=st.parentElement;
 const g=[geo.cs,geo.crop,geo.W,geo.H,geo.low,geo.portrait].join(),fresh=P.geo!==g;
 if(fresh){ villageStage0(geo,st,vil); Object.assign(P,{geo:g,hud:'',life:'',pieces:new Map()}); }
 const cv=villageTerrain(geo,sites),old=$('.vterrain'),ground=old!==cv;
 if(ground){ if(old)old.remove(); $('#vworld').prepend(cv); }
 const waiting=villageWaitingHTML(villageHouses(),geo.cs),life=vLifeKey(waiting),anew=ground||P.life!==life;
 if(anew)vLifeOff(); const drawn=vKeepPieces(villagePieces(geo,sites,waiting));
 const hud=villageHudHTML(); if(P.hud!==hud){ $('.vhud').outerHTML=hud; P.hud=hud; villageTrayArt(); } villageThumbs();
 if(fresh)villageScrolls(geo,vil);
 vSelMark(); if(drawn)villageLabelsApart(); vGhostBack(); villageRefreshModal(); villageBoardRender(); villageVictoryCheck();
 villageSealCheck(); villageFirstHint();
 if(anew){ villageWalkers(geo); P.life=vLifeKey(waiting); // a house moved, so did the lanes: people fade in on them
  if(UI.vBuild)$$('#vworld > .vwk').forEach(e=>e.classList.add('vcame')); }
 else villageFireRelease(geo); villageSounds(); villageGuideMark(); villageJobNews(); }
/** One-time tip on first visit (saved with the settings). */
function villageFirstHint(){ const st=settings(); if(st.vHint||villageGuideStep()||$('#modal-root .modal'))return; st.vHint=true;
 try{ localStorage.setItem('hollow-estate-settings',JSON.stringify(st)); }catch(e){}
 toast(Tx('Tap a house to open it. Drag the map to travel along the road.')); }
/** A re-render rebuilds the map, so an open village page (house, roster, journal) is redrawn to match the new state. */
function villageRefreshModal(){ const m=$('#modal-root .vmodal'); if(!m)return; const k=m.dataset.vh;
 if(k==='seal'||k==='victory')return; // shown once: a redraw (a turned phone) must not close it unread
 if(k==='roster')villageRoster(true);
 else if(k==='embark')embarkModal();
 else if(k==='visit')visitNow()?visitModal():closeModal();
 else if(k==='site')villageSiteId()?villageJobPage(villageSiteId()):closeModal();
 else if(k.startsWith('ws:'))worksData().sites[k.slice(3)]?worksModal(k.slice(3)):closeModal();
 else if(villageHouses()[k])villageModal(k); else closeModal(); }
function villageNotBuilt(id){ SFX.deny();
 if(id&&id===villageSiteId()){ toast(villageJobText()); return; } const b=vBuildOf(id),c=b?villageCost(id):0;
 toast(c?Tx('You have not raised the {house} yet. It is in Build ({c}g).',{house:b.n,c})
  :Tx('You have not raised the {house} yet. It is in Build, for free.',{house:b?b.n:Tx('house')})); }
/** A village page by its old tab name (checklist buttons, Recruit) mapped onto the house that owns that page. */
function villageTab(t,place){ SFX.click(); if(t==='roster')return villageRoster();
 const named=place&&(VBUILD.find(b=>b.n===place)||UPGRADES.find(u=>u.n===place));
 const id=vBuildOf(t)?t:t==='relief'||t==='upgrades'?(named?named.id:t==='relief'?'tavern':'smith'):null;
 if(!id){ closeModal(); return; }
 if(!villageHouses()[id])return villageNotBuilt(id); UI.place=place||vBuildOf(id).n;
 if(id==='board'){ villageOpenBoard(); return; }
 villageModal(id); }
function villageModal(id){ const b=vBuildOf(id);
 modal(`<div class="vmodal" data-vh="${id}">${
   uiHead(b.n,{art:vHouseImg(id)})}
  ${b.about?`<p class="vm-about">${b.about}</p>`:''}${villagePage(id)}</div>`); villageGuideMark(); }
function villageHouse(id){ if(_vSwallow||UI.vBuild)return;
 if(id===villageSiteId()){ SFX.click(); villageJobPage(id); return; } if(!villageHouses()[id])return; SFX.click();
 UI.pgIdle=null; UI.place=vBuildOf(id).n;
 if(id==='board'){ villageToggleBoard(); return; }
 villageModal(id); }
function villageRoster(again){ if(!again){ SFX.click(); UI.rosOpen=false; } // a redraw keeps the phone on the hero page
 rosterDialog(); }
/** Floating Notice Board panel (styled like the road's Map/Lantern window): notices first, then what the village needs. */
function villageBoardRender(){ const el=$('#vboard-panel'); if(!el)return;
 $('#vdock [data-act="villageToggleBoard"]')?.setAttribute('aria-pressed',String(!!UI.vBoardOpen));
 // no board, or no room for it (the screen was turned or made narrow)
 if(!UI.vBoardOpen||!villageHouses().board||!boardBeside()&&(UI.vBuild||$('#modal-root .modal')))UI.vBoardOpen=false;
 barMark();
 document.body.classList.toggle('board-beside',!!UI.vBoardOpen&&boardBeside());
 if(!UI.vBoardOpen){ el.hidden=true; el.innerHTML=''; return; }
 el.hidden=false;
 const done=G.missionsDone;
 el.innerHTML=`${uiHead(Tx('Notice Board'),{x:'villageToggleBoard'})}<p class="small">${VSTAGE_LABEL[villageStage()]} · ${
   Tx('Week {week}',{week:G.week})} · ${Txn(done,'{n} expedition completed','{n} expeditions completed')}</p>
  ${[villageJob()?villageJobText():visitMass()?villageBusyWhy()+'.':'',visitNote('build'),visitNote('smith'),
   visitNote('coach'),visitNote('heir')]
   .filter(Boolean).map(t=>`<p class="small">${t}</p>`).join('')}<p class="narrator vb-quote">“${hubNarratorLine()}”</p>${
   villageBoardHTML(noticeBoardHTML(UI.vBoardNew||[]))}`; }
/** Open the board: notices unseen until now are marked NEW while it stays open and count as read from here on
    (a full render, so the house label drops its NEW count too). */
function villageOpenBoard(){ if(!boardBeside()){ closeModal(); villageBuildOff(); }
 UI.vBoardOpen=true; UI.vBoardNew=unseenQuests(); markQuestsSeen(); save(); render(); }
/** One window at a time over the bar: its own button closes it, any other button of the bar puts it away first. */
function villageBarClick(e){ const b=e.target.closest&&e.target.closest(':is(#vdock,.topbar) [data-act]'),w=barWin();
 if(!b||b.dataset.act==='villageClose')return; const board=b.dataset.act==='villageToggleBoard';
 if(w===b.dataset.act){ SFX.click(); closeWindow(); e.stopPropagation(); e.preventDefault(); return; }
 if(b.closest('.topbar')){ UI.vBoardBack=null; return; } // help and Settings take the place of the open window themselves
 if(w&&!(board&&w!=='gotoEmbark'&&boardBeside()))closeModal();
 if(!board)villageBoardAside(); }
document.addEventListener('click',villageBarClick,true);
/** On a phone a window takes the place of the board it was opened from. Remember the board as it was left: closing that window by hand
 *  leads back to it (closeWindow), so its list can be worked through; anything else (the bar, building, embarking) forgets it. */
document.addEventListener('click',e=>{ const t=/** @type {HTMLElement} */(e.target),b=t.closest&&/** @type {HTMLElement|null} */(
  t.closest('#vboard-panel [data-act]')); if(!b||boardBeside()||b.dataset.act==='villageToggleBoard')return;
 UI.vBoardBack={top:$('#vboard-panel').scrollTop,act:b.dataset.act,a1:b.dataset.a1}; },true);
function villageBoardBack(at){ if(UI.screen!=='hub'||UI.vBuild||boardBeside()||$('#modal-root .modal')||!villageHouses().board)return;
 UI.vBoardOpen=true; villageBoardRender(); const p=$('#vboard-panel'); p.scrollTop=at.top;
 const b=[...p.querySelectorAll('[data-act]')].find(x=>x.dataset.act===at.act&&x.dataset.a1===at.a1); if(b)b.focus({preventScroll:true}); }
/** Room for the Notice Board beside a window or Build mode (a computer): it then stays open until the player closes it. */
function boardBeside(){ return innerWidth>=1200&&innerWidth>innerHeight; }
/** One thing at a time in the village: a window (modal), the Notice Board or Build mode. Called by modal() for every window,
    so the board never stays under one (only beside it, boardBeside) and Build never goes on behind it. */
function villageAlone(ask){ villageBoardAside(); if(!ask&&villageBuildOff())render(); }
/** The phone's Back in the village with no window open: the board or one step of Build mode; false = nothing was open. */
function villageBack(){ if(UI.vBoardOpen){ SFX.click(); villageShutBoard(); return true; }
 if(UI.vBuild){ villageBuildBack(); return true; } return false; }
/** Makes room for something else: the board closes unless it can stay beside it. */
function villageBoardAside(){ if(!boardBeside())villageShutBoard(); }
/** Close in the bottom bar: the open window, or the board where it fills the screen like one. */
function villageClose(){ SFX.click(); if(barWin())closeWindow(); else villageShutBoard(); }
function villageShutBoard(){ if(UI.vBoardOpen){ UI.vBoardOpen=false; villageBoardRender(); } }
function villageToggleBoard(){ SFX.click(); if(UI.vBoardOpen){ UI.vBoardOpen=false; villageBoardRender(); } else villageOpenBoard(); }
function villageVictoryCheck(){ if(!G||!G.campaignWon||G.seenVictory||$('#modal-root .modal'))return;
 G.seenVictory=true; save();
 modal(`<div class="vmodal" data-vh="victory">${uiHead(Tx('The Village Sleeps'))}<div class="tale">
  <img class="ending-art" src="assets/title.webp" alt="${Tx('The Hollow Estate beneath the mountain, quiet at last')}">
  <p class="narrator" style="margin:8px 0">${
    Tx('“The village, for the first time in thirty winters, sleeps with both eyes shut.”')}</p>${campaignRecapHTML()}
</div>
  ${uiFoot([{label:Tx('Continue in Village'),act:'closeModal'},
   {label:Tx('Begin a New Campaign'),act:'confirmNewCampaign',tone:'primary'}])}</div>`,'',true); }
/** A seal the player was not told of (the summary says it, returnToVillage marks it; the game was closed on it): one modal per seal. */
function villageSealCheck(){ if(!G||$('#modal-root .modal'))return;
 const n=sealsHeld(),seen=G.sealsSeen||0; if(n<=seen)return;
 G.sealsSeen=seen+1; save(); const bosses=sealBosses(),all=bosses.length;
 const m=G.quests.cleared.map(id=>bosses.find(x=>x.id===id)).filter(Boolean)[seen],P=place(m); // in the order they were beaten
 modal(`<div class="vmodal" data-vh="seal">${uiHead(P.endTitle)}<div class="tale">
  <img class="ending-art" src="assets/${P.endArt}.webp" alt="${P.endAlt}">
  <p class="narrator" style="margin:8px 0">“${P.hubWon}”</p>
  <p class="gold">✠ ${Tx('Seal {x} of {all}',{x:seen+1,all})}</p><p class="small">${seen+1<all?
    Tx('{x} still to win, further up the Mountain Road.',{x:all-seen-1})
   :Tx('Every seal is yours. The road goes on, and for now nothing on it outranks you.')}</p>
</div>
  ${uiFoot([{label:Tx('Continue'),act:'closeModal',tone:'primary'}])}</div>`,'',true); }
function villageCamp(k){ if(_vSwallow)return;
 if(k>pathBest()){ toast(Tx('You have not reached Camp {k} yet — walk the road to find it.',{k})); return; }
 embarkTo('road'); UI.startCamp=k; render(); }
function villageLoc(id){ if(!_vSwallow)vLocOpen(id); }
function villageRumour(id){ if(_vSwallow)return; const l=locationById(id); if(l)toast(l.rumour); }
/** Quick jump: the village or the furthest camp, centred (on a low stage the road stays in its middle). */
function villageJump(to){ const m=$('#vmap'); if(!m)return; SFX.click(); const geo=villageGeo(),cs=geo.cs;
 const c=to==='far'&&geo.best>0?geo.camps[geo.best-1]:null,x=c?c.x*cs:0,y=c?c.y*cs:0;
 const left=geo.portrait?0:Math.max(0,x-geo.crop-m.clientWidth/2),mid=(m.scrollHeight-m.clientHeight)/2;
 const top=geo.portrait?Math.max(0,y-geo.crop-m.clientHeight/2+44):geo.low?mid:0;
 m.scrollTo({left,top,behavior:reducedMotion()?'auto':'smooth'}); }
/** Bring a piece of the map into view. A piece wholly in sight moves nothing, and an upright phone never moves sideways: not
 *  scrollIntoView, which centres it anyway and drags everything around the map along. */
function villageShow(el){ const m=$('#vmap'); if(!el||!m)return; const a=m.getBoundingClientRect(),q=el.getBoundingClientRect();
 const off=(lo,hi,from,to)=>lo>=from&&hi<=to?0:(lo+hi-from-to)/2;
 const left=villageGeo().portrait?0:off(q.left,q.right,a.left,a.right),top=off(q.top,q.bottom,a.top,a.bottom);
 if(left||top)m.scrollBy({left,top,behavior:reducedMotion()?'auto':'smooth'}); }
/* Mouse: drag the empty map to pan it (touch scrolls natively). A pan or a drop swallows the click that follows. */
let _vSwallow=false,_vPan=null,_vRz=0;
document.addEventListener('pointerdown',e=>{ _vSwallow=false; const m=e.target.closest&&e.target.closest('#vmap');
 if(!m||e.pointerType!=='mouse'||e.button!==0||(UI.vBuild&&(UI.vPlace||e.target.closest('.vh'))))return;
 const v=m.closest('.village').classList,port=v.contains('vport');
 _vPan={x:e.clientX,y:e.clientY,l:m.scrollLeft,t:m.scrollTop,m,port,low:v.contains('vlow'),on:false}; });
document.addEventListener('pointermove',e=>{ if(!_vPan)return; const dx=e.clientX-_vPan.x,dy=e.clientY-_vPan.y;
 if(!_vPan.on&&(_vPan.low?Math.hypot(dx,dy):Math.abs(_vPan.port?dy:dx))>5){
  _vPan.on=true; _vSwallow=true; _vPan.m.classList.add('panning'); }
 if(_vPan.on){ if(_vPan.port||_vPan.low)_vPan.m.scrollTop=_vPan.t-dy; if(!_vPan.port)_vPan.m.scrollLeft=_vPan.l-dx; } });
document.addEventListener('pointerup',()=>{ if(_vPan){ _vPan.m.classList.remove('panning'); _vPan=null; } });
document.addEventListener('click',e=>{ if(_vSwallow){ _vSwallow=false; e.stopPropagation(); e.preventDefault(); } },true);
window.addEventListener('resize',()=>{ if(UI.screen!=='hub'||!$('#vmap'))return; cancelAnimationFrame(_vRz);
 _vRz=requestAnimationFrame(renderVillage); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&UI.screen==='hub'&&!UI.vBuild&&!$('#modal-root').innerHTML&&UI.vBoardOpen){
 e.preventDefault(); UI.vBoardOpen=false; villageBoardRender(); } });
registerFns({villageHouse,villageCamp,villageClose,villageLoc,villageRumour,villageRoster,villageToggleBoard,villageJump});
