/* The Hollow Estate · js/hub-roster.js
   Hero rules: hero upgrades (bought on the Blacksmith / Guild Hall pages or the hero page), skill kit, trinkets, dismissing, recruiting.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Equipment & training rows: which building unlocks each, its limit, the action and the label. */
const HERO_UP={weapon:{b:'smith',label:Tx('Weapon'),act:'upWeapon'},armor:{b:'smith',label:Tx('Armour'),act:'upArmor'},
 skill:{b:'guild',label:Tx('Skill training'),act:'upSkill'}};
/** Gold for level lvl+1 of `key`: TUNE.shop.gearPrice (past its end the last step repeats), times a share set by the hero's own level, to 5g
    (`full`: without the old soldier's word). */
const heroUpBase=lvl=>{ const t=TUNE.shop.gearPrice,n=t.length-1; return lvl<=n?t[lvl]:t[n]+(lvl-n)*(t[n]-(t[n-1]||0)); };
const heroUpCost=(h,key,full=false)=>Math.round(heroUpBase(h[key])
 *TUNE.shop.gearLevelMult[clamp(h.level,0,TUNE.shop.gearLevelMult.length-1)]
 *(full?1:visitForge(key,h[key]))/5)*5;
/** Level limit of an upgrade kind (2 + the building's upgrade level, never above TUNE.shop.gearCap when one is set). */
function heroUpMax(key){ const c=TUNE.shop.gearCap; return Math.min(2+G.upgrades[HERO_UP[key].b],c>0?c:Infinity); }
/** "Weapon +2": the name of an upgrade with how far this hero has it (never "level", that is for heroes and houses). */
const heroUpName=(key,n)=>HERO_UP[key].label+(n?` +${n}`:'');
/** The reason under a button that is off only for lack of gold: always what is missing, never the whole price ('' = enough). */
const goldShort=cost=>G.gold<cost?Tx('Need {x}g more',{x:cost-G.gold}):'';
/** Why a hero cannot take the next level of `key` now ('' = can): building down, maxed or too poor. */
function heroUpWhy(h,key){ const U=HERO_UP[key],b=vBuildOf(U.b),cost=heroUpCost(h,key);
 return villageSiteId()===U.b?Tx('The {house} stands next week',{house:b.n})
  :!villageHouses()[U.b]?Tx('Build the {house} ({cost}g)',{house:b.n,cost:villageCost(U.b)}):h[key]>=heroUpMax(key)?Tx('Max level')
  :goldShort(cost); }
/** What the next level of `key` gives a hero: the same heroStats, one level higher. */
function heroUpPreview(h,key){ const st=heroStats(h),n=heroStats({...h,[key]:h[key]+1}),d=hitRange(st),d2=hitRange(n),C=TUNE.combat,s=h.skill;
 return {weapon:Tx('Damage {x}–{x2} → {x3}–{x4}',{x:d[0],x2:d[1],x3:d2[0],x4:d2[1]}),
  armor:`${Tx('HP {maxHp} → {maxHp2}',{maxHp:st.maxHp,maxHp2:n.maxHp})} · ${
    Tx('Dodge {dodge} → {dodge2}',{dodge:st.dodge,dodge2:n.dodge})} · ${Tx('Protection {prot}% → {prot2}%',{prot:st.prot,prot2:n.prot})}`,
  skill:`${Tx('Damage, bleed and blight +{pc}% → +{pc2}%',{pc:s*C.skillPct,pc2:(s+1)*C.skillPct})} · ${
    Tx('Healing +{pc}% → +{pc2}%',{pc:s*C.skillHealPct,pc2:(s+1)*C.skillHealPct})}`}[key]; }
/** Buy the next level of `key` for a hero; refreshes the open page (a village page redraws itself on render). */
function heroUp(id,key,say=null){ const h=heroById(id); if(!h||heroUpWhy(h,key))return; const cost=heroUpCost(h,key);
 G.gold-=cost; keepWounds(h,()=>{ h[key]++; }); SFX.coin(); save();
 SFX[key==='skill'?'slash':'anvil']();
 const page=!!$('#modal-root .vmodal'); spentGold(); if(!page)heroDetail(id);
 toast(`−${gFmt(cost)} · ${say?say({...heroT(h),lvl:h[key]}):''}`); }
/** Why a hero cannot level up now ('' = can): not enough XP, max level, or away on the road. */
function levelUpWhy(h){ return !xpProgress(h)?Tx('Max level'):!levelReady(h)?Tx('Not enough XP yet')
 :G.expedition&&G.expedition.party.includes(h.id)?Tx('Away on the road'):''; }
/** What the next level gives: HP, damage and stress taken, before → after (heroStats one level higher). */
function levelUpPreview(h){ const st=heroStats(h),n=heroStats({...h,level:h.level+1}),d=hitRange(st),d2=hitRange(n),
  pc=v=>(v>0?'+':v<0?'−':'±')+Math.abs(v);
 return [Tx('HP {maxHp} → {maxHp2}',{maxHp:st.maxHp,maxHp2:n.maxHp}),
   Tx('Damage {x}–{x2} → {x3}–{x4}',{x:d[0],x2:d[1],x3:d2[0],x4:d2[1]}),
  Tx('Stress taken {pc}% → {pc2}%',{pc:pc(-st.stressRes),pc2:pc(-n.stressRes)}),
  ...(()=>{ const sk=skillsAtNext(h).map(x=>x.n); return !sk.length?[]:[`<b class="gold">${sk.length>1
   ?Tx('New skills: {a} and {b}',{a:sk[0],b:sk[1]}):Tx('New skill: {a}',{a:sk[0]})}</b>`]; })(),
  ...(up=>up>0?[Tx('Gear and training cost {pct}% more',{pct:up})]:[])(levelUpDearer(h))]; }
/** How much more (%) the Blacksmith and the Guild Hall ask from a hero one level higher. */
function levelUpDearer(h){ const m=TUNE.shop.gearLevelMult,at=l=>m[clamp(l,0,m.length-1)]; 
 return Math.round((at(h.level+1)/at(h.level)-1)*100); }
/** The Level up button: raise one level (the new HP comes filled), then a short flourish on the hero page. */
function levelUpHero(id){ const h=heroById(id); if(!h||levelUpWhy(h))return;
 keepWounds(h,()=>{ h.level++; });
 if(h.level===maxHeroLevel())bookNote('top',{n:h.name,l:shownLevel(h)});
 SFX.fanfare(); save(); render(); heroDetail(id,'again');
 const head=$('#modal-root .hp-head'); if(head){ void head.offsetWidth; head.classList.add('lvl-flash'); } // again, also twice in a row
 const i=[3,5].find(n=>TUNE.combat.skillLevels[n]===h.level); // a choice of skill: show it
 if(i){ UI.skillAt=3; heroDetail(id,'again'); const kit=$('#modal-root .sk-kit'); if(kit)kit.scrollIntoView({block:'nearest'}); }
 const p={...heroT(h),level:shownLevel(h)};
 toast(i?i===3?Tx('{h} reaches Level {level}: a fourth skill, and two of the four are yours to choose',p)
   :Tx('{h} reaches Level {level}: a master skill joins the choice',p)
  :Tx('{h} reaches Level {level}',p)); }
/** Why skill i cannot go to place p now ('' = it can): the choice is free, any time the hero is in the village and has the level. */
function pickWhy(h,p,i){ return p<2||!placesFree(h)||!placeChoice(h,p).includes(i)||!skillOpen(h,i)?Tx('Not yet')
 :G.expedition&&G.expedition.party.includes(h.id)?Tx('Away on the road'):placeHarmless(h,p,i)?Tx('Would leave no attack'):''; }
/** Carry skill i in the place that is open on the hero page (one from the other free place: the two change places). */
function pickSkill(id,i){ const h=heroById(id),p=h?skillPlaceAt(h):0; if(!h||pickWhy(h,p,+i))return;
 const has=placesWith(h,p,+i); h.third=has[2]; h.pick=has[3]; SFX.click(); save(); heroDetail(id,'again'); }
/* The topbar sits behind the modal: re-render it too so the gold is current. */
function spentGold(){ popRes('gold'); render(); }
function upWeapon(id){ heroUp(id,'weapon',p=>Tx('{h}’s weapon is now +{lvl}',p)); }
function upArmor(id){ heroUp(id,'armor',p=>Tx('{h}’s armour is now +{lvl}',p)); }
function upSkill(id){ heroUp(id,'skill',p=>Tx('{h}’s skill training is now +{lvl}',p)); }
function equipTrinket(id,tid){const h=heroById(id);if(h.trinkets.length>=2)return;SFX.sparkle();keepWounds(h,()=>h.trinkets.push(tid));save();heroDetail(id,'again');const t=TRINKETS.find(x=>x.id===tid);toast(Tx('{h} equips {x}',{...heroT(h),x:t?t.n:Tx('a trinket')}));}
function unequipTrinket(id,tid){const h=heroById(id);SFX.click();keepWounds(h,()=>{h.trinkets=h.trinkets.filter(x=>x!==tid);});save();heroDetail(id,'again');
 const t=TRINKETS.find(x=>x.id===tid);toast(Tx('{h} takes off {x}',{...heroT(h),x:t?t.n:Tx('a trinket')}));}
/** Dismiss is confirmed on the hero page itself (no dialog over the dialog): ask, then Yes or Keep. */
function dismissHero(id){ const h=heroById(id); if(!h)return; SFX.click(); UI.heroAsk=id; heroDetail(id,'again');
 const q=$('.hp-dismiss'); if(q)q.scrollIntoView({block:'nearest'}); } // the question is taller than the button it replaces
function dismissNo(id){ UI.heroAsk=null; heroDetail(id,'again'); }
/** Gold a hero is owed severance on dismissal: more for a veteran, so rolling fresh recruits is never free. */
const dismissCost=h=>TUNE.shop.dismissPerLevel*(h.level+1);
function dismissYes(id){ const h=heroById(id); if(!h||h.work||UI.heroAsk!==id||G.gold<dismissCost(h))return; UI.heroAsk=null;
 const cost=dismissCost(h); G.gold-=cost; G.roster=G.roster.filter(x=>x.id!==id); bookNote('left',{n:h.name});
 SFX.creak(); save(); popRes('gold'); render();
 toast(`−${gFmt(cost)} · ${Tx('{h} leaves the village',heroT(h))}`); }
/** Price of shuffling this week's arrivals: rises with every shuffle in the week, resets with the week. */
const shuffleCost=()=>TUNE.shop.shuffleStep*((G.coachRolls||0)+1);
/** Pay to send the coach away and have a fresh set of arrivals roll at once. */
function shuffleCoach(){ const cost=shuffleCost(); if(!(G.village&&G.village.houses&&G.village.houses.coach)||G.gold<cost)return;
 G.gold-=cost; G.coachRolls=(G.coachRolls||0)+1; G.coach=[]; refreshCoach(); SFX.bell(); save(); popRes('gold'); render();
 toast(`−${gFmt(cost)} · ${Tx('New recruits step off the coach')}`); }
function rosterLine(){ const names={};
 G.roster.forEach(h=>{ const n=CLASSES[h.cls].name; names[n]=(names[n]||0)+1; });
 const have=Object.entries(names).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
 const missing=Object.values(CLASSES).map(c=>c.name).filter(n=>!names[n]);
 return Tx('Roster {length}/{rosterCap}{x}.{x2}',{length:G.roster.length,rosterCap:rosterCap(),x:have?': '+have:'',x2:missing.length?` ${
   Tx('No {x} yet.',{x:listOr(missing)})}`:` ${Tx('Every class is represented.')}`}); }
/** Gold to hire an arrival: a Level 1 recruit is free (seatVolunteer: a wipe is never a dead end), a veteran costs per level above it. */
const recruitCost=h=>Math.round(TUNE.shop.recruitPerLevel*h.level*visitCheap());
function recruit(i){ const h=G.coach[i]; if(!h||G.roster.length>=rosterCap()||G.gold<recruitCost(h))return; const cost=recruitCost(h);
 G.coach.splice(i,1); UI.coachHero=(G.coach[i]||G.coach[i-1]||{}).id; UI.coachOpen=false; // the next one off the coach; a phone: the list
 G.gold-=cost; G.roster.push(h); bookNote('hire',{n:h.name,c:h.cls});
 const gift=visitGift(h); seatVolunteer(); SFX.bell(); save(); if(cost)popRes('gold'); render();
 toast(Tx('{cost}{h} joins the roster ({length}/{rosterCap})',{cost:cost?`−${gFmt(cost)} · `:'',...heroT(h),length:G.roster.length,rosterCap:rosterCap()})
  +(gift?' · '+Tx('The widow’s gift: a +{n} weapon',{n:gift}):'')); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({dismissHero, dismissNo, dismissYes, equipTrinket, levelUpHero, recruit, pickSkill, shuffleCoach,
  unequipTrinket, upArmor, upSkill, upWeapon});
