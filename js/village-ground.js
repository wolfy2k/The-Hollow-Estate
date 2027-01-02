/* The Hollow Estate · js/village-ground.js
   The painted ground of the map village: snow, road, forest, walls, dusk. It gets longer with every camp, so it is a row of sheets
   along the road and never one big picture: the sheets in view are painted before the map shows, the others in the pauses of the
   page, nearest first. So a map with fifty camps opens as fast as one with five (docs/PERFORMANCE.md).
   What is painted on it: village-deco.js, village-art.js, village-lands.js, village-wall.js.
   Classic script (not a module): loaded before village.js. */
'use strict';
/** The ground, kept between renders: it only changes with layout, size and what stands on it.
 *  {key, cv: the box with the sheets, size, sheets, items, trees, lands, it: the steps of the sheet in work, goal: where the map is
 *  flying to (px, null = nowhere), paths, lamps, well, lost} */
let _vTer=/** @type {any} */(null);
let _vTerJob=/** @type {any} */(null); // the ground being painted ahead, {key, it: its steps} (villageAhead)
/** sheet: px of the page along the road; over: px a sheet runs on under the next one, so no seam shows on a screen of odd density;
 *  near: cells round a sheet in which a thing may still reach into it; most: canvas pixels of all sheets together;
 *  haste: ms of a slice while a bare sheet is in view (the map was dragged or jumped there): the pauses alone would take seconds. */
const VGROUND={sheet:800,over:4,near:3,most:2.4e7,haste:60};
/** All that shapes the terrain of this layout and size. */
function villageTerrainKey(geo){ return [villageSig(),geo.portrait,geo.cs,geo.K,Math.ceil(geo.W),Math.ceil(geo.H),geo.locs.length,
 !!vSnowReady(),worksCleared().join(),villageSiteId(),villageFellKey(),villageWeekKey(),vSkyKey(),
 geo.best>TUNE.exterior.regions[0].from&&!!vLandsReady(),villageStage()===2&&!!vTowerPic(geo.portrait)].join('|'); }
/** Is a picture this ground is painted with still on its way? (villageTerrainKey asks for them.) */
const vGroundComing=()=>['v-snow','v-lands','v-gate','v-gate-port'].some(n=>picComing(`assets/${n}.webp`));
/** Everything that lies or stands on this ground, and its sheets, none of them painted yet. */
function* vGroundPlan(key,geo,houses){ const cv=document.createElement('div'); cv.className='vterrain';
 cv.style.width=geo.W+'px'; cv.style.height=geo.H+'px';
 const deco=villageDecor(houses,geo.portrait,villageRichness(),geo.portrait?'up':'wide'); yield;
 deco.items.push(...villageWeekItems(houses,deco,geo.portrait)); yield;
 const items=deco.items.map(d=>({...d,x:d.x+VMARGIN,y:d.y+VMARGIN,sortY:d.t==='fence'?d.y+VMARGIN+.55:d.y+VMARGIN}));
 const trees=vForestTrees(geo),lands=vLandItems(geo); yield;
 const side=vRoadSideItems(geo),sky=vSkyNow();
 const wood=[...trees,...side,...lands,...items].filter(d=>d.t==='tree'); for(const d of wood)d.k+=sky.tree;
 yield* vTreesAhead(wood.map(d=>d.k));
 const all=[...trees,...side,...lands,...vWallItems(geo,items),...villageFell(geo),...items.filter(d=>!d.flat)];
 const len=geo.portrait?geo.H:geo.W,sheets=/** @type {any[]} */([]);
 for(let a=0;a<len;a+=VGROUND.sheet)sheets.push({a,b:Math.min(len,a+VGROUND.sheet+VGROUND.over),done:false});
 const lamps=items.filter(d=>d.t==='lamp').map(d=>[d.x,d.y,!!d.torch]),
  well=items.filter(d=>d.t==='prop'&&d.k===4).map(d=>[d.x,d.y])[0];
 return {key,cv,geo,houses,size:geo.W+'x'+geo.H,sheets,items,lands,sky,all:all.sort((a,b)=>a.sortY-b.sortY),paths:deco.paths,lamps,well,
  it:null,goal:null,lost:false}; }
/** The sheet to paint next: the one nearest to what the player looks at; null when all are done, or (seen) all that are in view. */
function vGroundNext(T,seen=false){ const V=vMapSeen(),p=T.geo.portrait,s=UI.vScroll||[0,0];
 const now=V?p?V.t:V.l:s[p?1:0],from=(T.goal??now)+T.geo.crop;
 const to=from+(V?p?V.h:V.w:p?innerHeight:innerWidth);
 let best=null,bd=seen?1:1/0; // px between a sheet and the view
 for(const S of T.sheets){ const d=Math.max(0,S.a-to,from-S.b); if(!S.done&&d<bd){ best=S; bd=d; } }
 if(T.goal!=null&&(!best||bd>0)){ T.goal=null; return vGroundNext(T,seen); } return best; } // where it lands is ready
/** The map flies to this place (px along the road): its ground comes first, not what lies on the way. */
function vGroundTo(px){ if(_vTer)_vTer.goal=px; vGroundRest(); }
/** Paint one sheet, step by step; it goes on the map when it is finished. */
function* vGroundSheet(T,S){ const geo=T.geo,p=geo.portrait,cs=geo.cs,n=S.b-S.a,cv=document.createElement('canvas');
 const sc=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(VGROUND.most/(geo.W*geo.H))),w=p?geo.W:n,h=p?n:geo.H;
 cv.width=Math.round(w*sc); cv.height=Math.round(h*sc);
 cv.style.cssText=`left:${p?0:S.a}px;top:${p?S.a:0}px;width:${w}px;height:${h}px`;
 const c=cv.getContext('2d'),k=p?cv.height/n:cv.width/n; c.scale((p?sc:k)*cs,(p?k:sc)*cs); c.translate(p?0:-S.a/cs,p?-S.a/cs:0);
 yield* villageDrawTerrain(c,T,S.a/cs,S.b/cs);
 T.cv.appendChild(cv); S.done=true; }
/** The steps to a ground that can be shown: its plan and the sheets in view. The rest follows on its own (vGroundRest). */
function* villageTerrainSteps(key,geo,houses){ const T=yield* vGroundPlan(key,geo,houses);
 for(let S;(S=vGroundNext(T,true));)yield* vGroundSheet(T,S); _vTer=T; }
/** Line up the sheets nobody sees yet. */
function vGroundRest(){ if(_vTer&&!_vTer.lost&&_vTer.sheets.some(s=>!s.done))aheadJob('ground:rest',ms=>{
 const end=performance.now()+(UI.screen==='hub'&&_vTer&&vGroundNext(_vTer,true)?VGROUND.haste:ms);
 do{ const T=_vTer; if(!T||T.lost)return true; if(!T.it){ const S=vGroundNext(T); if(!S)return true; T.it=vGroundSheet(T,S); }
  if(T.it.next().done)T.it=null; }while(performance.now()<end); return false; }); }
/** The ground for this village: reused when nothing that shapes it has changed; what was begun ahead is only finished. In Build mode
 *  (a house raised, moved, a plot cleared) the one on screen stays for a moment and the new one is painted beside the game. */
function villageTerrain(geo,houses){ const key=villageTerrainKey(geo),keep=_vTer&&!_vTer.lost;
 if(!keep||_vTer.key!==key){
  if(keep&&UI.vBuild&&_vTer.cv.isConnected&&_vTer.size===geo.W+'x'+geo.H)return villageGroundLater(key,geo,houses);
  const J=_vTerJob; _vTerJob=null; runSteps(J&&J.key===key?J.it:villageTerrainSteps(key,geo,houses)); }
 vGroundRest(); return _vTer.cv; }
/** Paint this ground in the pauses of the page, then draw the village on it; the old one until then. */
function villageGroundLater(key,geo,houses){ if(!_vTerJob||_vTerJob.key!==key)_vTerJob={key,it:villageTerrainSteps(key,geo,houses)};
 aheadJob('ground',ms=>{ const end=performance.now()+ms; if(UI.screen!=='hub'||!_vTerJob)return true;
  do{ if(_vTerJob.it.next().done){ _vTerJob=null; // drawn by a job of its own: it may line up the next ground
   return [{key:'ground:show',step:()=>{ if(UI.screen==='hub')renderVillage(); return true; }}]; } }while(performance.now()<end);
  return false; }); return _vTer.cv; }
/** Paint the ground of the village before the party is home (scene-ahead.js): while the summary is read, or the title shows. What
 *  the road still had in line is of no use any more. */
function villageAhead(){ AHEAD.q.length=0; aheadJob('village',ms=>{ const end=performance.now()+ms; if(UI.screen==='hub')return true;
 if(!_vTerJob){ vSnowReady(); if(vGroundComing())return null; // all it is painted with, or it is painted twice
  const geo=villageMeasure(),key=villageTerrainKey(geo); if(vGroundComing())return null; villageUnpack(geo);
  if(EXP)villageStrideAhead(partyHeroes(),geo.cs); if(_vTer&&_vTer.key===key&&!_vTer.lost){ vGroundRest(); return true; }
  _vTerJob={key,it:villageTerrainSteps(key,geo,villageSites())}; return false; }
 while(performance.now()<end)if(_vTerJob.it.next().done){ _vTerJob=null; vGroundRest(); return true; }
 return false; }); }
/** Phones drop the pixels of canvases in background tabs, not always with an event, so a long absence counts as a loss too.
 *  (Reading a pixel to check is no option: on file:// the snow tile taints the canvas.) */
const VTER_AWAY=60000;
let _vHidAt=0;
function villageTerrainLost(){ if(_vTer)_vTer.lost=true; _vTerJob=null; vTreesLost(); _vCrown.clear(); }
/** Swap a lost ground for a fresh one, leaving the rest of the map alone. */
function villageTerrainRevive(){ const old=$('.vterrain');
 if(UI.screen==='hub'&&!document.hidden&&old&&_vTer&&_vTer.lost)old.replaceWith(villageTerrain(villageGeo(),villageSites())); }
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ _vHidAt=Date.now(); return; }
 if(_vHidAt&&Date.now()-_vHidAt>VTER_AWAY)villageTerrainLost();
 _vHidAt=0; villageTerrainRevive(); });
onCanvasesLost(()=>{ villageTerrainLost(); villageTerrainRevive(); });
