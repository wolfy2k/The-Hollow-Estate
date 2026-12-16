/* The Hollow Estate — Map village folk: your campaign, shown in the village. Your heroes walk the lanes in their class colours
   (tap = hero page), resting heroes wait by the Tavern or Abbey, afflicted ones by the Sanitarium, every fallen hero gets a cross
   in the graveyard (the newest with a candle), and waiting recruits stand by the hitched coach at the Stagecoach.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-life.js, whose figure parts it reuses. */
'use strict';
/** Heroes on a walk right now (ids), so the same hero is never in two places. */
const _vHeroOut=new Set();
/** A hero free to stroll: not resting, not afflicted (those wait by a house), not already out. */
function villagePickHeroWalker(){
 const free=G.roster.filter(h=>!h.resting&&!h.affliction&&!_vHeroOut.has(h.id));
 return free.length?free[FRI(0,free.length-1)]:null; }
/** Who waits by which house: afflicted heroes by the Sanitarium, resting ones by the Tavern or Abbey (at most 3 a house). */
function villageWaiting(houses){ const at={tavern:[],abbey:[],sanitarium:[]};
 G.roster.forEach(h=>{ let id=h.affliction?'sanitarium':h.resting?(at.tavern.length>at.abbey.length?'abbey':'tavern'):'';
  if(id&&!houses[id])id=h.affliction?'':houses.tavern?'tavern':houses.abbey?'abbey':'';
  if(id&&at[id].length<3)at[id].push(h); });
 return at; }
/** The waiting heroes as standing figures beside their house's door (tap = hero page). */
function villageWaitingHTML(houses,cs){ const at=villageWaiting(houses),out=[];
 for(const id of Object.keys(at)) at[id].forEach((h,j)=>{ const [hx,hy]=houses[id],x=VMARGIN+hx+1.74+j*.27,y=VMARGIN+hy+1.93+(j%2)*.08;
  out.push(`<i class="vwk vhero vidle" data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}`
   +`${h.affliction?' ('+esc(h.affliction)+')':' (resting)'}" style="--wk:.96;opacity:1;transform:translate(${(x*cs).toFixed(1)}px,`
   +`${(y*cs).toFixed(1)}px);z-index:${11+hy};animation-delay:-${(j*1.3).toFixed(1)}s">`
   +`<i class="vwk-flip" style="transform:scaleX(${j%2?1:-1})"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`); });
 return out.join(''); }
/** Tap on a hero figure: their page (not after a drag of the map, which also ends in a click). */
function villageHero(id){ if(_vSwallow||UI.vBuild)return; heroDetail(id); }

/** Free plots inside the graveyard fence, % of the v-graveyard art (filled newest first). */
const VGRAVE_SLOTS=[[50,62],[60,66],[69,58],[45,72],[56,77],[66,71],[76,64],[40,62]];
/** One small cross per fallen hero (the latest eight), named on hover; those who fell on the last expedition have a candle. */
function villageGravesHTML(){ const fallen=G.graveyard.slice(-VGRAVE_SLOTS.length).reverse();
 if(!fallen.length)return '';
 const items=fallen.map((d,i)=>{ const [x,y]=VGRAVE_SLOTS[i],fresh=d.week>=G.week-1;
  return `<i class="vgrave${fresh?' fresh':''}" style="left:${x}%;top:${y}%" title="${esc(d.name)} · fell in week ${d.week}">`
   +'<svg viewBox="0 0 12 18" aria-hidden="true"><path d="M4.6 17V7H1.4V4.4h3.2V1h2.8v3.4h3.2V7H7.4v10Z" fill="#8f97a3"'
   +' stroke="#05080e" stroke-width="1"/><path d="M1.6 4.4h3M7.4 4.4h3M4.6 1h2.8" stroke="#eef3fa" stroke-width="1"/></svg></i>'; });
 return `<span class="vgraves">${items.join('')}</span>`; }
/** Recruits waiting at the Stagecoach: a horse hitched to the coach and up to three travellers with their bundles. */
function villageCoachHTML(){ const n=Math.min(3,G.coach.length); if(!n)return '';
 const horse='<svg class="vhorse" viewBox="0 0 60 44" aria-hidden="true">'
  +'<path d="M13 17C7 18 4 26 6 33" fill="none" stroke="#2a1d14" stroke-width="3.2" stroke-linecap="round"/>'
  +'<path d="M15 27L14 41M19.5 28L20 41M37 27L38 41M41 26L43.5 40" stroke="#3b2a1c" stroke-width="3" stroke-linecap="round"/>'
  +'<path d="M12 16C18 12 34 12 40 15C44 17 45 24 42 27C36 30 20 30 14 28C9 26 8 19 12 16Z" fill="#6a4a32"'
  +' stroke="#05080e" stroke-width="1.3"/><path d="M38 16C40 10 44 6 48 4C51 3 55 5 57.5 9.5C58.4 11.4 57 13.4 55 13'
  +'C53 12.4 51 12.4 50 13.6C48 17 46 21 42 24Z" fill="#6a4a32" stroke="#05080e" stroke-width="1.3"/>'
  +'<path d="M48.6 4.6l1.2-4 2 4.4Z" fill="#6a4a32" stroke="#05080e" stroke-width="1"/>'
  +'<path d="M39.5 14C41.5 9 45 6 48.5 4.4" fill="none" stroke="#2a1d14" stroke-width="2.6" stroke-linecap="round"/>'
  +'<path d="M39 15Q42.6 20 41.4 25" fill="none" stroke="#7a2a20" stroke-width="2"/><circle cx="52.4" cy="7.4" r=".9" fill="#05080e"/>'
  +'<path d="M13 40.5h3M18.5 40.5h3M36.5 40.5h3M42 39.5h3" stroke="#05080e" stroke-width="2"/></svg>';
 const folk=[...Array(n)].map((_,i)=>`<i class="vrecruit" style="left:${-5+i*9}%;--wk:.9">`
  +villageWalkerSVG('traveller',VWALK_CLOAKS[(i*2+G.week)%VWALK_CLOAKS.length],1+i*3)+'</i>').join('');
 return `<span class="vcoachx">${horse}${folk}<i class="vcoach-lamp"></i></span>`; }
/** What a house shows of the campaign (inside its button, over the art). */
function villageHouseFolkHTML(id){ return id==='graveyard'?villageGravesHTML():id==='coach'?villageCoachHTML():''; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({villageHero});
