/* The Hollow Estate — Map village folk: your campaign, shown in the village. Your heroes walk the lanes in their class colours
   (tap = hero page), resting heroes wait by the Tavern or Abbey, afflicted ones by the Sanitarium, every fallen hero gets a cross
   in the graveyard (the newest with a candle), and waiting recruits stand by the hitched coach at the Stagecoach.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-life.js, whose figure parts it reuses. */
'use strict';
/** One look per hero class (side view, faces right, 34x54 box like the villagers): drawn behind the cloak, the cloak colour,
 *  and drawn in front of it (head gear, what the hero carries). */
const VHERO_ART={
 knight:{back:'',c:'#5b6574',front:vwkHead('#9aa4b0')+'<path d="M16.5 10h6" stroke="#05080e" stroke-width="1.6"/>'
  +'<path d="M15 4.4V1" stroke="#a8423a" stroke-width="2.4" stroke-linecap="round"/>'+vwkLamp(28,35)},
 warden:{back:'<path d="M5 34L21 4" stroke="#4a3622" stroke-width="1.8"/>'
  +'<path d="M2 32l4-4 3.4 3.6-4 4Z" fill="#8d96a2" stroke="#05080e" stroke-width="1"/>',c:'#2f4a3a',
  front:vwkHead('#2f4a3a')+'<ellipse cx="15" cy="6.6" rx="10.5" ry="2.2" fill="#1d1a16" stroke="#05080e" stroke-width="1.1"/>'
  +'<rect x="10" y="0.6" width="10" height="6" rx="1.6" fill="#1d1a16" stroke="#05080e" stroke-width="1.1"/>'},
 witch:{back:'',c:'#4f7299',front:vwkHead('#4f7299')+'<path d="M8 9L12.5-5L22 9Z" fill="#26344f" stroke="#05080e" stroke-width="1.1"/>'
  +'<path d="M28 10V51" stroke="#6b4a2c" stroke-width="1.8"/><circle cx="28" cy="7" r="5.4" fill="rgba(170,220,255,.38)"/>'
  +'<path d="M28 2.6l2.6 4.4-2.6 4.4-2.6-4.4Z" fill="#cdeeff" stroke="#05080e" stroke-width="1"/>'},
 alchemist:{back:'',c:'#4e4232',front:vwkHead('#4e4232')
  +'<path d="M20 9.6l9.5 3.4-9.5 3.4Z" fill="#c9b48a" stroke="#05080e" stroke-width="1"/>'
  +'<ellipse cx="15" cy="5.8" rx="8.6" ry="2" fill="#1d1a16" stroke="#05080e" stroke-width="1"/>'
  +'<circle cx="27" cy="34" r="6" fill="rgba(140,230,110,.3)"/>'
  +'<circle cx="27" cy="34.6" r="3.4" fill="#7fd46a" stroke="#05080e" stroke-width="1"/>'
   +'<rect x="25.9" y="29" width="2.2" height="3" fill="#cfc6b0"/>'},
 hunter:{back:'<path d="M5 15Q-3 30 5 45" fill="none" stroke="#6b4a2c" stroke-width="1.7"/>'
  +'<path d="M5 15V45" stroke="#cfc6b0" stroke-width=".6"/>',
  c:'#5e5446',front:'<path d="M9 8.6l1-6.6 3.6 4.6ZM17 6l3.4-4.6 1 6.8Z" fill="#5e5446" stroke="#05080e" stroke-width="1"/>'
   +vwkHead('#5e5446')
  +'<path d="M9 20q6 4 12 0" fill="none" stroke="#a39c90" stroke-width="2.4"/>'},
 cantor:{back:'',c:'#7a2a30',front:vwkHead('#7a2a30')+'<path d="M10 18.4h10" stroke="#e8dcc0" stroke-width="2"/>'
  +'<rect x="20.5" y="25.5" width="8.5" height="6.5" rx="1" fill="#3a2418" stroke="#05080e" stroke-width="1"/>'
  +'<path d="M24.7 25.5v6.5" stroke="#c9a45c" stroke-width="1"/>'}};
/** One of your heroes as a small figure: the class look, plus a faint warm ring at the feet that tells heroes from villagers. */
function villageHeroSVG(cls){ const a=VHERO_ART[cls]||VHERO_ART.knight;
 const robe=cls==='witch'||cls==='cantor'?`<path d="M15 15C9 17 6 31 3 48h24C24 31 21 17 15 15Z" fill="${a.c}" ${VWK_INK}/>`:vwkCloak(a.c);
 return `<svg viewBox="0 0 34 54" aria-hidden="true"><ellipse cx="15" cy="51" rx="11" ry="2.8" fill="rgba(255,206,120,.42)"/>`
  +`${a.back}${robe}${a.front}${vwkFeet}</svg>`; }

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
