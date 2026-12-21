// A house upgrade that brings a new picture plays a short build on the map: scaffolding and dust over the old picture,
// the new one rising out of it, then the scaffolding drops away (CSS in css/village.css, "Construction").
const VC_MS=5400;   // whole sequence; the CSS timings (rise 1.0-4.3 s, scaffold away 4.3-5.1 s, glow 4.2 s) fit inside
let _vcTick=0,_vcEnd=0;
/** Is this house being built right now? */
function villageConstructing(id){ const g=UI.vGrow; return !!(g&&g.id===id&&g.start&&performance.now()<g.until); }
/** The house's pictures: the plain one, or while building: old + new pictures and the build's props (scaffold, builders, dust, sparks). */
function villageHouseArtHTML(id){
 if(!villageConstructing(id))return `<img src="assets/${vHouseImg(id)}.webp" alt="" draggable="false">${villageWindowsHTML(vPicKey(id))}`;
 const g=UI.vGrow,dly=(i,k)=>`animation-delay:calc(${(i*k).toFixed(2)}s - var(--vce))`,ar=(vWinTable()[vPicKey(id)]||{ar:1.45}).ar;
 const img=(n,c)=>`<img class="${c}" src="assets/${n}.webp" alt="" draggable="false">`;
 const spark=[[30,66],[70,66],[50,40],[62,54],[38,52]]
  .map(([x,y],i)=>`<i class="vc-spark" style="left:${x}%;top:${y}%;${dly(i,.28)}"></i>`).join('');
 const dust=[16,34,66,84].map((x,i)=>`<i class="vc-dust" style="left:${x}%;${dly(i,.37)}"></i>`).join('');
 const men=[0,1].map(i=>`<span class="vc-man m${i}" style="${dly(i,.28)}">${vcBuilderSVG(id.length+i)}</span>`).join('');
 const fx=`<span class="vc-fx" aria-hidden="true" style="aspect-ratio:${ar}">${vcScaffoldSVG()}${men}${spark}${dust}</span>`
  +`<span class="vc-box" aria-hidden="true" style="aspect-ratio:${ar}"><i class="vc-edge"></i><i class="vc-burst"></i></span>`;
 return (g.from?img(g.from,'vc-old'):'')+img(vHouseImg(id),'vc-new')+villageWindowsHTML(vPicKey(id))+fx; }
/** Elapsed ms of a running build, for the house's `--vce` (a re-render mid-build carries on, not restarts). */
function villageConstructMs(id){ return villageConstructing(id)?Math.round(performance.now()-UI.vGrow.start):0; }
/** A house went from picture `was` ('' = a new building) to its new picture: play the build (not with Reduced motion or off the map). */
function villageGrowMark(id,was){
 const now=vHouseImg(id); if(now===was||!$('#vworld'))return false;
 if(document.body.classList.contains('reduce-motion'))return false;
 const t=performance.now(); UI.vGrow={id,from:was,start:t,until:t+VC_MS}; closeModal(); villageConstructSound();
 setTimeout(()=>{ const h=$(`.vh[data-house="${id}"]`);   // check-ok: UI
  if(h)h.scrollIntoView({block:'center',inline:'center',behavior:'smooth'}); },60);
 clearTimeout(_vcEnd); _vcEnd=setTimeout(villageConstructDone,VC_MS+80);   // check-ok: UI, not game flow
 return true; }
function villageConstructSound(){ clearInterval(_vcTick); let n=0;
 _vcTick=setInterval(()=>{ if(++n>8){ clearInterval(_vcTick); return; } SFX.hammer(); },560); }   // check-ok: real-time audio
function villageConstructDone(){ clearInterval(_vcTick); UI.vGrow=null; SFX.bell();
 if(UI.screen==='hub'&&!$('#modal-root').innerHTML)render(); }
/** Stop a running build at once (tests, leaving the village). */
function villageConstructStop(){ clearInterval(_vcTick); clearTimeout(_vcEnd); UI.vGrow=null; }
