// A finished job of the builders (village-job.js) plays a short build on the map: dust over the old picture behind the week's
// scaffolding, the new one rising out of it, then the scaffolding drops away (CSS in css/village.css, "Construction").
// A free house (the first two, a kept charter) plays the same from bare ground.
const VC_MS=5400;   // whole sequence; the CSS timings (rise 1.0-4.3 s, scaffold away 4.3-5.1 s, glow 4.2 s) fit inside
const VC_UP=1000;   // the scaffold goes up in the first second: skipped when it has stood there all week
let _vcTick=0,_vcEnd=0;
/** Is this house being built right now? */
function villageConstructing(id){ const g=UI.vGrow; return !!(g&&g.id===id&&g.start&&performance.now()<g.until); }
const vcDelay=(i,k)=>`animation-delay:calc(${(i*k).toFixed(2)}s - var(--vce))`;
/** Width : height of the house's picture; the scaffold is stretched over it. */
const vcRatio=id=>(vWinTable()[vPicKey(id)]||{ar:1.45}).ar;
const vcMenHTML=id=>[0,1].map(i=>`<span class="vc-man m${i}" style="${vcDelay(i,.28)}">${vcBuilderSVG(id.length+i)}</span>`).join('');
/** The house's pictures: the plain one; the builders' week (scaffold round it); or the finish: old + new pictures and the props. */
function villageHouseArtHTML(id,lit=true){ const job=villageJobAt(id);
 const win=lit?villageWindowsHTML(vPicKey(id),WORKSITES[id]?'ws':''):'';
 if(job)return villageJobArtHTML(id,job);
 if(!villageConstructing(id))
  return `<img src="assets/${vHouseImg(id)}${lit?'':'-dark'}.webp" alt="" decoding="sync" draggable="false">${win}`;
 const g=UI.vGrow,dly=vcDelay,ar=vcRatio(id);
 const img=(n,c)=>`<img class="${c}" src="assets/${n}.webp" alt="" decoding="sync" draggable="false">`;
 const spark=[[30,66],[70,66],[50,40],[62,54],[38,52]]
  .map(([x,y],i)=>`<i class="vc-spark" style="left:${x}%;top:${y}%;${dly(i,.28)}"></i>`).join('');
 const dust=[16,34,66,84].map((x,i)=>`<i class="vc-dust" style="left:${x}%;${dly(i,.37)}"></i>`).join('');
 const fx=`<span class="vc-fx" aria-hidden="true" style="aspect-ratio:${ar}">${vcScaffoldSVG()}${vcMenHTML(id)}${spark}${dust}</span>`
  +`<span class="vc-box" aria-hidden="true" style="aspect-ratio:${ar}"><i class="vc-edge"></i><i class="vc-burst"></i></span>`;
 return (g.from?img(g.from,'vc-old'):'')+img(vHouseImg(id),'vc-new')+win+fx; }
/** Elapsed ms of a running build, for the house's `--vce` (a re-render mid-build carries on, not restarts). */
function villageConstructMs(id){ return villageConstructing(id)?Math.round(performance.now()-UI.vGrow.start):0; }
/** The piece of the map that is this house or worksite. */
const villageHouseEl=id=>$(`.vh[data-house="${id}"],.vws[data-a1="${id}"]`);
/** The class of a piece the builders are on (`vjob`, a new one also `vsite`) or whose finish is playing (`vc`); '' = neither. */
function vJobClass(id){ const j=villageJobAt(id); return j?` vjob${j.up?'':' vsite'}`:villageConstructing(id)?' vc':''; }
/** Where that show is, in ms: the piece's `--vce`. */
const vJobMs=id=>villageJobAt(id)?villageJobMs():villageConstructMs(id);
/** Draw one house or worksite again and leave the rest of the map alone. */
function villageHouseRedraw(id){
 const h=villageHouseEl(id),w=$('#vworld'),at=villageSites()[id]; if(!h||!w)return;
 if(at){ vKeepRedo('house '+id,villageHouseHTML(id,at,+w.dataset.cs)); villageLabelsApart();
  villageGuideMark(); return; } // a new element: the pulse of the first steps goes back on it
 const geo=villageGeo(),p=vPlotSpots(geo).find(q=>worksAt(q.plot)===id);
 if(p)vKeepRedo('house '+id,worksSiteHTML(id,p,geo)); villageLabelsApart(); }
/** Bring a house into view once the map is drawn. */
function villageHouseView(id){ setTimeout(()=>{ villageShow(villageHouseEl(id)); },60); } // check-ok: UI
/** The builders have just been given this house: show it, with a few hammer blows. */
function villageJobShow(id){ villageHouseView(id); villageConstructSound(5); }
/** A house went from picture `was` ('' = a new building) to its new picture: play the build (not with Reduced motion or off the map).
 *  `up` = its scaffold already stands. */
function villageGrowMark(id,was,up=false){
 const now=vHouseImg(id); if(now===was||!$('#vworld'))return false;
 if(document.body.classList.contains('reduce-motion'))return false;
 const t=performance.now()-(up?VC_UP:0); UI.vGrow={id,from:was,start:t,until:t+VC_MS}; closeModal(); villageConstructSound(up?2:0);
 villageHouseView(id);
 clearTimeout(_vcEnd); _vcEnd=setTimeout(villageConstructDone,UI.vGrow.until-performance.now()+80);   // check-ok: UI, not game flow
 return true; }
/** Hammer blows, about two a second, from the `n`-th of eight. */
function villageConstructSound(n=0){ clearInterval(_vcTick);
 _vcTick=setInterval(()=>{ if(++n>8){ clearInterval(_vcTick); return; } SFX.hammer(); },560); }   // check-ok: real-time audio
function villageConstructDone(){ clearInterval(_vcTick); const id=UI.vGrow&&UI.vGrow.id; UI.vGrow=null; if(!$('#vworld'))return;
 SFX.bell(); if(id)villageHouseRedraw(id); }
/** Stop a running build at once (tests, leaving the village). */
function villageConstructStop(){ clearInterval(_vcTick); clearTimeout(_vcEnd); UI.vGrow=null; }
