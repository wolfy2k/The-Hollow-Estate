/* The Hollow Estate · js/village-ready.js
   The village is shown when all of it is there, never house by house: which picture files its map needs, the order in which the game
   fetches its pictures, and the lantern the player sees who is faster than the connection.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The dev harness drives its own boot and draws at once: no lantern, no waves. */
const VREADY_DEV=/[?&](seed|fixture|smoke|compare)=/.test(location.search);
/** patience: ms without a single new file until the village is shown as it is; slice: ms of a frame for painting its ground;
 *  (slices of 45 ms took three times as long as all at once); on: the lantern is up;
 *  tried: the road was waited for once; then: what waits for the village (whenVillage). */
const VREADY={patience:8000,slice:150,on:false,tried:false,then:/** @type {(()=>void)[]} */([])};
/** The files of IMG the map shows: its own pieces name them, so a new piece needs nothing here. */
function villagePictures(geo){ const html=villagePieces(geo,villageSites(),'').map(p=>p[1]).join('');
 return [...new Set(html.match(/assets\/[\w-]+\.webp/g)||[])].filter(src=>IMG[src]&&!PAINTERS[src]); }
/** Unpack them beside the game, so the frame that shows the map has them ready. */
function villageUnpack(geo){ return Promise.all(villagePictures(geo).map(src=>imgFetch(src).then(()=>IMG[src].decode()).catch(()=>{}))); }
/** Boot: fetch the game's pictures, first what lies behind Continue, then the windows of the village and its heroes, then the rest. */
function picturesAhead(){ if(VREADY_DEV){ imgQuiet=imgAll(); return; }
 const of=re=>[...IMG_LEFT].filter(src=>re.test(src)),saved=load(),road=!!(saved&&saved.expedition&&!saved.expedition.over);
 let map=of(/v-(gate|camp|rumour)/); // a new campaign's; a saved one also asks for what its ground is painted with
 if(saved){ const g=G; G=saved; try{ const geo=villageMeasure(); villageTerrainKey(geo); map=villagePictures(geo); }
  catch(e){ console.warn('Hollow Estate:',e); } finally{ G=g; } }
 const foes=of(/\/[eh]-/),windows=of(/\/(pt-|place-|hall-s)/),figures=Object.keys(PAINTERS);
 const own=(saved?road?saved.roster.filter(h=>saved.expedition.party.includes(h.id)):saved.roster:[]).map(h=>CLASSES[h.cls].img);
 imgQuiet=imgWaves([...(road?[own,[...foes,...figures],map]:[map]),windows,own,figures,of(/\/(v|loc)-/),foes]); }
/** Draw the village, or the lantern until its pictures are there (render, js/hub.js). */
function villageArrive(){ if(VREADY.on)return;
 if(VREADY_DEV||$('#vworld')||!IMG_LEFT.size&&!vGroundComing())return renderVillage();
 const geo=villageMeasure(),need=villagePictures(geo); villageTerrainKey(geo); // asks for what the ground is painted with
 const left=()=>need.filter(src=>IMG_LEFT.has(src)).length+(vGroundComing()?1:0);
 if(left())villageWait(geo,need.length+1,left); else renderVillage(); }
/** Do this once the village is on screen. */
function whenVillage(f){ if(VREADY.on)VREADY.then.push(f); else f(); }
/** The party on the road and the foes it stands before must be there when the road opens, painted too: on a slow phone a foe struck
 *  before it could be seen. True: the lantern is up, `then` is called once they are here (or do not come). */
function roadWait(then){ const X=G.expedition; if(VREADY_DEV||!X||X.over||VREADY.tried)return false;
 const need=[...X.party.map(heroById).filter(Boolean).map(h=>CLASSES[h.cls].img),
  ...(X.combatState?X.combatState.enemies:[]).map(e=>`assets/e-${foePic(e.key,e.sup)}.webp`)];
 const paint=AHEAD.q.filter(j=>j.key==='press'||need.includes(j.key.slice(7))); // what savedAhead has not come to yet
 const left=()=>need.filter(src=>!lookHere(src)).length; if(!left()&&!paint.length)return false; need.forEach(lookFetch);
 waitLit(need.length+1,left,()=>lineDone(paint,VREADY.slice),()=>{ VREADY.tried=true; then(); }); return true; }
/** The lantern until the pictures of the map are here; then its ground is painted behind it. */
function villageWait(geo,all,left){ let ground=/** @type {any} */(null),unpacked=false; void villageUnpack(geo);
 waitLit(all,left,()=>{ if(UI.screen!=='hub')return true;
  if(!ground){ const key=villageTerrainKey(geo),J=_vTerJob; if(_vTer&&_vTer.key===key&&!_vTer.lost)ground={next:()=>({done:true})};
   else ground=J&&J.key===key?J.it:villageTerrainSteps(key,geo,villageSites()); _vTerJob=null;
   void villageUnpack(geo).then(()=>{ unpacked=true; }); }
  for(const end=performance.now()+VREADY.slice;performance.now()<end;)if(ground.next().done)return unpacked;
  return false; },()=>{ if(UI.screen==='hub')renderVillage(); }); }
/** The lantern over the screen, filling as the files arrive: left() of `all` are missing. When none is (or none came for too long),
 *  work() does its part a frame until it says true, then show() draws what was waited for. */
function waitLit(all,left,work,show){ const el=document.createElement('div'),still=reducedMotion(),D=Math.min(3,window.devicePixelRatio||1);
 el.id='boot'; el.className=still?'still':''; el.setAttribute('aria-hidden','true');
 el.innerHTML='<canvas></canvas><i class="boot-bar"><b></b></i>'; document.body.appendChild(el);
 const cv=el.querySelector('canvas'),bar=el.querySelector('b'); cv.width=cv.height=280*D;
 let lit=0,was=-1,since=performance.now(); VREADY.on=true; $('#app').inert=true;
 const wait=now=>{ const n=left(),late=now-since>VREADY.patience;
  if(n!==was){ was=n; since=now; bar.style.transform=`scaleX(${1-n/all})`; }
  lit+=(1-n/all-lit)*(still?1:.09); lanternWait(cv,D,lit,now/1000,still); return n?late:work()||late; };
 requestAnimationFrame(function step(now){ let done=true; try{ done=wait(now); }catch(e){ console.error(e); }
  if(!done){ requestAnimationFrame(step); return; }
  VREADY.on=false; $('#app').inert=false; try{ show(); }finally{ el.remove(); VREADY.then.splice(0).forEach(f=>f()); } }); }
