/* The Hollow Estate — Map village folk: your campaign, shown in the village. Your heroes walk the lanes in their class colours
   (tap = hero page), resting heroes wait by the house they rest in, afflicted ones by the Sanitarium, every fallen hero gets a cross
   in the graveyard (the newest with a candle), and waiting recruits stand by the hitched draft horse at the Stagecoach.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-life.js, whose figure parts it reuses. */
'use strict';
/** Heroes on a walk right now (ids), so the same hero is never in two places. */
const _vHeroOut=new Set();
/** A hero free to stroll: not resting, not afflicted (those wait by a house), not already out. */
function villagePickHeroWalker(){
 const free=G.roster.filter(h=>heroReady(h)&&!h.affliction&&!_vHeroOut.has(h.id));
 return free.length?free[FRI(0,free.length-1)]:null; }
/** Who waits by which house: resting heroes by the house they rest in, afflicted ones by the Sanitarium, those whose place is
    not a house (the chase, old saves) by the Tavern (at most 3 a house). */
function villageWaiting(houses){ const at={tavern:[],abbey:[],sanitarium:[]};
 G.roster.forEach(h=>{ const rest=h.resting?h.restAt||'':'';
  let id=houses[rest]?rest:h.affliction?'sanitarium':h.resting?'tavern':'';
  if(id&&!houses[id])id=h.affliction?'':houses.tavern?'tavern':houses.abbey?'abbey':'';
  if(id&&at[id].length<3)at[id].push(h); });
 return at; }
/** Waiting heroes flanking their house's front courtyard clear of the nameplate (tap = hero page). */
function villageWaitingHTML(houses,cs){ const at=villageWaiting(houses),offs=[-.84,.84,-1.06],out=[];
 for(const id of Object.keys(at)) at[id].forEach((h,j)=>{
  const [hx,hy]=houses[id],off=offs[j]||.84,x=VMARGIN+hx+1+off,y=VMARGIN+hy+1.88+(j%2)*.05;
  const gl=villageHeroLight(h.cls),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'';
  out.push(`<i class="vwk vhero vidle" data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}`
   +`${h.affliction?' ('+esc(moodName(h.affliction))+')':` (${restWord(h)})`}"`
   +` style="--wk:.98;opacity:1;transform:translate(${(x*cs).toFixed(1)}px,`
   +`${(y*cs).toFixed(1)}px);z-index:${12+hy};animation-delay:-${(j*1.3).toFixed(1)}s">`
   +`${glow}<i class="vwk-flip" style="transform:scaleX(${off<0?1:-1})"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`); });
 return out.join(''); }
/** No walking figures: reduced motion from the OS or the game's own setting. */
function villageStill(){ return reducedMotion()||document.body.classList.contains('reduce-motion'); }
/** The party just back from the road (hero ids still on the roster), handed over once. */
function villageTakeReturn(){ const ids=(UI.vReturn||[]).filter(id=>G.roster.some(h=>h.id===id)); UI.vReturn=null; return ids; }
/** Tap on a hero figure: their page (not after a drag of the map, which also ends in a click). */
function villageHero(id){ if(_vSwallow||UI.vBuild)return; heroDetail(id); }

/** Free plots inside the graveyard fence, % of the v-graveyard art (filled newest first). */
const VGRAVE_SLOTS=[[50,62],[60,66],[69,58],[45,72],[56,77],[66,71],[76,64],[40,62]];
/** A carved gothic cross; `fresh` = with a votive candle at its foot. */
function vCrossSVG(fresh){ return '<svg viewBox="0 0 14 20" aria-hidden="true">'
 +'<ellipse cx="7" cy="18.4" rx="5.2" ry="1.4" fill="rgba(214,230,248,.75)"/>'
 +'<path d="M5.4 18V7.6H1.8V4.8h3.6V1.2h3.2v3.6h3.6v2.8H8.6V18Z" fill="#8d97a5" stroke="#080d16" stroke-width="1.1"/>'
 +'<path d="M2 4.8h3.4M8.6 4.8h3.4M5.4 1.2h3.2" stroke="#eef4fc" stroke-width="1.1"/>'
 +(fresh?'<rect x="9.6" y="14.6" width="1.8" height="3.2" fill="#f0e2c4" stroke="#080d16" stroke-width=".5"/>'
  +'<circle cx="10.5" cy="13.8" r="1" fill="#ffc45c"/>':'')+'</svg>'; }
/** What a cross says on hover. */
const vCrossTitle=d=>`${esc(d.name)} · ${Tx('fell in week {n}',{n:d.week})}`;
/** One carved gothic cross per fallen hero (latest eight), named on hover; recent fallen have a lit votive candle. */
function villageGravesHTML(){ const fallen=G.graveyard.slice(-VGRAVE_SLOTS.length).reverse();
 if(!fallen.length)return '';
 const items=fallen.map((d,i)=>{ const [x,y]=VGRAVE_SLOTS[i],fresh=d.week>=G.week-1;
  return `<i class="vgrave${fresh?' fresh':''}" style="left:${x}%;top:${y}%" title="${vCrossTitle(d)}">${vCrossSVG(fresh)}</i>`; });
 return `<span class="vgraves">${items.join('')}${villageMournersHTML()}</span>`; }

/** Draft horse tied by the stable fence + waiting recruits on the snowy apron beside the stagecoach (clear of the nameplate). */
function villageCoachHTML(){ const n=Math.min(3,G.coach.length); if(!n)return '';
 const horse='<span class="vhorse">'+vfAlive('<svg viewBox="0 0 68 54" aria-hidden="true">'
  +'<ellipse cx="34" cy="47.5" rx="22" ry="4.6" fill="rgba(8,15,26,.46)"/>'
  +'<path d="M13 24C7 25 4.5 33 7 40" fill="none" stroke="#1e1510" stroke-width="3.6" stroke-linecap="round"/>'
  +'<path d="M18 32L16.5 46M23.5 33L23 47.5M41 33L41.5 47.5M46 31.5L48.5 46" stroke="#121824" stroke-width="4.4" stroke-linecap="round"/>'
  +'<path d="M18 32L16.5 46M23.5 33L23 47.5M41 33L41.5 47.5M46 31.5L48.5 46" stroke="#3c2618" stroke-width="2.6" stroke-linecap="round"/>'
  +'<path d="M15.2 46h3.2M21.6 47.5h3.2M40.2 47.5h3.2M47.2 46h3.2" stroke="#0d121a" stroke-width="2.2" stroke-linecap="round"/>'
  +'<path d="M14 23C19 18 36 18.2 44 21.6C49 23.8 50 30.8 46 34.4C39 37.4 22 37.2 15.6 34.6C10.4 32.4 9.8 25.8 14 23Z"'
  +' fill="#6b442b" stroke="#121824" stroke-width="1.3"/>'
  +'<path d="M15 31.5C22 36.2 38 36.2 45.4 32.6C38 34.4 23 34.4 15 31.5Z" fill="rgba(6,10,18,.34)"/>'
  +'<path d="M21 19.6Q30 18.4 37.4 20.4L36.2 29.8Q28.6 31 20.4 29.2Z" fill="#6d2928" stroke="#121824" stroke-width="1"/>'
  +'<path d="M21.4 27.8Q28.6 29.4 35.8 28.2" fill="none" stroke="#c8a258" stroke-width="1.1"/>'
  +'<path d="M41.6 22.4C44.4 15.4 48.6 10.6 53.2 9.2C56.8 8.2 61.2 11.2 63.6 16.4C64.4 18.4 62.6 20.4 60.4 19.8'
  +'C58.2 19 56.2 18.8 54.8 20.4C52.4 24.4 49.8 28.8 45.4 31.6Z" fill="#754b30" stroke="#121824" stroke-width="1.3"/>'
  +'<path d="M43 20C45.4 14 49.4 10.4 53.4 9.2" fill="none" stroke="#1f1611" stroke-width="3" stroke-linecap="round"/>'
  +'<path d="M53.4 9.4l1.2-4.2 2.4 4.4ZM55.8 9.8l1.6-3.6 1.4 4Z" fill="#5a3822" stroke="#121824" stroke-width="1"/>'
  +'<path d="M41.8 20.8Q46.4 26.4 44.8 32.4" fill="none" stroke="#2c1d13" stroke-width="2.8" stroke-linecap="round"/>'
  +'<circle cx="44.2" cy="26.6" r="1.3" fill="#c8a258"/><path d="M8 27L43.6 27.4" stroke="#3a2718" stroke-width="1.4"/>'
  +'<path d="M54.2 11.4L61.8 17.6M57.6 10.8L56.4 18.8" stroke="#2b1d13" stroke-width="1"/>'
  +'<circle cx="58.2" cy="13.4" r="1" fill="#090d14"/>'
  +'<path d="M16 20.4q8-1.4 16-.4" fill="none" stroke="#eef5fd" stroke-width="1" opacity=".65"/>'
  +'<circle class="vbreath" cx="65" cy="19.4" r="2.2" fill="#e8f1fb"/></svg>',68,54)+'</span>';
 const folk=[...Array(n)].map((_,i)=>{ const c=VWALK_CLOAKS[(i*2+G.week)%VWALK_CLOAKS.length];
  return `<i class="vrecruit" style="left:${3+i*9.5}%;top:${86+(i%2)*4}%;--wk:.9">`
   +`<i class="vwk-flip" style="transform:scaleX(${i===2?-1:1})">${villageWalkerSVG(i%2?'wife':'traveller',c,i*2)}</i></i>`; }).join('');
 return `<span class="vcoachx">${horse}${folk}<i class="vcoach-lamp"></i><i class="vcoach-lamp vcl2"></i></span>`; }
/** What a house shows of the campaign (inside its button, over the art). */
function villageHouseFolkHTML(id){ return id==='graveyard'?villageGravesHTML():id==='coach'?villageCoachHTML():''; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({villageHero});
