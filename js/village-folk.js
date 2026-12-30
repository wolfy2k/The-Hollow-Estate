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
 const folk=[...Array(n)].map((_,i)=>{ const c=VWALK_CLOAKS[(i*2+G.week)%VWALK_CLOAKS.length];
  return `<i class="vrecruit" style="left:${3+i*9.5}%;top:${86+(i%2)*4}%;--wk:.9">`
   +`<i class="vwk-flip" style="transform:scaleX(${i===2?-1:1})">${villageWalkerSVG(i%2?'wife':'traveller',c,i*2)}</i></i>`; }).join('');
 return `<span class="vcoachx">${villageHorseHTML()}${folk}<i class="vcoach-lamp"></i><i class="vcoach-lamp vcl2"></i></span>`; }
/** What a house shows of the campaign (inside its button, over the art). */
function villageHouseFolkHTML(id){ return id==='graveyard'?villageGravesHTML():id==='coach'?villageCoachHTML():''; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({villageHero});
