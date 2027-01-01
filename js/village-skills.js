/* The Hollow Estate · js/village-skills.js
   Skills on the hero page: the four places of the hero, as in a fight, and under them what the open place can hold: the same four
   skills for both free places. A tap on a place opens it, a tap on a skill carries it there at once
   (the two carried ones change places). The rules (heroPlaces, placeChoice): js/skills.js, pickSkill: js/hub-roster.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The place that is open: the one tapped, else the first the hero can change, else the special. */
const skillPlaceAt=h=>UI.skillAt??(placesFree(h)?2:0);
/** The place in which skill i is seen: the open one if it lists it, else its own, else the fourth. */
function skillPlaceOf(h,i){ const k=heroPlaces(h).indexOf(i),at=skillPlaceAt(h);
 return at>1&&placeChoice(h,at).includes(i)?at:k>=0?k:3; }
/** Open a place. */
function skillPlace(id,p){ if(!anyHero(id))return; SFX.click(); UI.skillAt=+p; heroAgain(id); }
/** The medallion of a skill: the hero's emblem on the special, else what the skill does. */
const skillMed=(h,i)=>{ const c=CLASSES[h.cls];
 return `<span class="sk-coin">${i===c.special.i?emblem(h.cls):barIcon(skillRole(c.skills[i]))}</span>`; };
/** One of the four places. away: nothing can be changed now (on the road, or not hired yet). */
function skillPlaceHTML(h,p,away){ const i=heroPlaces(h)[p],s=i==null?null:CLASSES[h.cls].skills[i],lvl={level:skillLevel(3)};
 const note=p===0?Tx('special'):p===1?Tx('always'):!placesFree(h)?s?Tx('until Level {level}',lvl):Tx('Level {level}',lvl)
  :!heroById(h.id)?Tx('your choice'):away?Tx('away'):`<span class="free">${Tx('change')}${barIcon('unfold')}</span>`;
 return uiBtn({flat:true,act:'skillPlace',a1:h.id,a2:p,pressed:skillPlaceAt(h)===p,cls:'sk-place'+(s?'':' none'),
  label:`${s?skillMed(h,i):`<span class="sk-coin">${barIcon('lock')}</span>`}<b>${s?s.n:Tx('Fourth skill')}</b>${
   s?skillRanksHTML(s):''}<span class="sk-note">${note}</span>`}); }
/** One skill the open place can hold: a tap carries it, the arrow at its end shows it on the stage (js/skill-show.js). */
function skillRowHTML(h,p,i,away,ro=false){ const s=CLASSES[h.cls].skills[i],st=heroStats(h),d=skillDmg(s,st);
 const has=heroPlaces(h),on=has[p]===i,open=skillOpen(h,i),two=p>1&&placesFree(h),other=two&&has[5-p]===i;
 const bar=open&&!on&&!away&&two&&placeHarmless(h,p,i),free=open&&!bar&&!away&&two;
 const tag=!open?`${barIcon('lock')} ${Tx('Level {level}',{level:skillLevel(i)})}`:bar?Tx('would leave no attack')
  :other?`${free?barIcon('swap')+' ':''}${Tx('in the other place')}`:on&&two?Tx('carried here'):'';
 const label=`${skillMed(h,i)}<span class="sk-txt"><span class="sk-head"><b>${s.n}</b>${skillRanksHTML(s)}${
  tag?`<span class="sk-tag">${tag}</span>`:''}</span><span class="hs-rules">${
  [...(d?[Tx('{x} damage',{x:d[0]+'–'+d[1]})]:[]),...skillFacts(s,st)].join(' · ')}</span></span>`;
 return `<div class="sk-row${on?' on':other?' other':''}${open&&!bar?'':' shut'}">${free
  ?uiBtn({flat:true,act:'pickSkill',a1:h.id,a2:i,pressed:on,cls:'sk-pick',label}):`<div class="sk-pick">${label}</div>`}${ro?'':
  uiBtn({flat:true,act:'skillShow',a1:h.id,a2:i,cls:'sk-play',label:barIcon('play'),title:Tx('Preview'),
   aria:Tx('Preview {skill}',{skill:esc(s.n)})})}</div>`; }
/** The skills of the hero page. ro: read-only expedition view (no skill preview stage). */
function heroKitHTML(h,ro=false){ const p=skillPlaceAt(h),free=placesFree(h),mine=!!heroById(h.id);
 const away=ro||!mine||!!(G.expedition&&G.expedition.party.includes(h.id));
 const lvl={level:skillLevel(3)},say=p===0?CLASSES[h.cls].special.say:p===1?Tx('Always carried.')
  :!free?p===2?Tx('From Level {level} another skill may take this place.',lvl):Tx('At Level {level} a fourth skill joins the three.',lvl)
  :!mine?Tx('Two of these four go with the hero. Once hired, the choice is yours.'):away?Tx('Locked until the party returns.')
  :Tx('Two of these four go with the hero. {tap} one to carry it here, free of charge.',{tap:tapVerb()});
 return `<div class="sk-kit"><h3 class="cz hp-h">${Tx('Skills')}</h3>
  <p class="small hp-hint">${Tx('Dots: your ranks 4·3·2·1 › the foes’ ranks 1·2·3·4.')}</p>
  <div class="sk-belt">${[0,1,2,3].map(k=>skillPlaceHTML(h,k,away)).join('')}</div>
  <div class="sk-open"><p class="sk-say">${say}</p>${placeChoice(h,p).map(i=>skillRowHTML(h,p,i,away,ro)).join('')}</div></div>`; }
registerFns({skillPlace});
