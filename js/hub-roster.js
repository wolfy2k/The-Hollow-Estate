/* The Hollow Estate — Ještěd · js/hub-roster.js
   Hero rules: hero upgrades (bought on the Blacksmith / Guild Hall pages or the hero page), skill kit, trinkets, dismissing, recruiting.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Equipment & training rows: which building unlocks each, its limit, the action and the label. */
const HERO_UP={weapon:{b:'smith',label:'Weapon',act:'upWeapon'},armor:{b:'smith',label:'Armour',act:'upArmor'},
 skill:{b:'guild',label:'Skill training',act:'upSkill'}};
/** Gold for level lvl+1 of `key`: TUNE.shop.gearPrice (past its end the last step repeats), times a share set by the hero's own level, to 5g. */
const heroUpBase=lvl=>{ const t=TUNE.shop.gearPrice,n=t.length-1; return lvl<=n?t[lvl]:t[n]+(lvl-n)*(t[n]-(t[n-1]||0)); };
const heroUpCost=(h,key)=>Math.round(heroUpBase(h[key])*TUNE.shop.gearLevelMult[clamp(h.level,0,TUNE.shop.gearLevelMult.length-1)]/5)*5;
/** Level limit of an upgrade kind (2 + the building's upgrade level, never above TUNE.shop.gearCap when one is set). */
function heroUpMax(key){ const c=TUNE.shop.gearCap; return Math.min(2+G.upgrades[HERO_UP[key].b],c>0?c:Infinity); }
/** Why a hero cannot take the next level of `key` now ('' = can): building down, maxed or too poor. */
function heroUpWhy(h,key){ const U=HERO_UP[key],b=vBuildOf(U.b),cost=heroUpCost(h,key);
 return !villageHouses()[U.b]?`Build the ${b.n} (${villageCost(U.b)}g)`:h[key]>=heroUpMax(key)?'Max level'
  :G.gold<cost?`Need ${cost}g`:''; }
/** What the next level of `key` gives a hero: the same heroStats, one level higher. */
function heroUpPreview(h,key){ const st=heroStats(h),n=heroStats({...h,[key]:h[key]+1}),pc=v=>(v>=0?'+':'')+v;
 return {weapon:`DMG ${st.dmg[0]}–${st.dmg[1]} → ${n.dmg[0]}–${n.dmg[1]}`,
  armor:`HP ${st.maxHp} → ${n.maxHp} · Dodge ${st.dodge} → ${n.dodge} · PROT ${st.prot}% → ${n.prot}%`,
  skill:`Damage, healing, bleed and blight ${pc(st.dmgPct)}% → ${pc(n.dmgPct)}%`}[key]; }
/** Buy the next level of `key` for a hero; refreshes the open page (a village page redraws itself on render). */
function heroUp(id,key,verb){ const h=heroById(id); if(!h||heroUpWhy(h,key))return; const cost=heroUpCost(h,key);
 G.gold-=cost; h[key]++; if(key==='armor')h.hp=Math.min(maxHp(h),h.hp+3); SFX.coin(); save();
 const page=!!$('#modal-root .vmodal'); spentGold(); if(!page)heroDetail(id);
 toast(`−${cost}g · ${h.name.split(' ')[0]}${verb} ${h[key]}`); }
/** Why a hero cannot level up now ('' = can): not enough XP, max level, or away on the road. */
function levelUpWhy(h){ return !xpProgress(h)?'Max level':!levelReady(h)?'Not enough XP yet'
 :G.expedition&&G.expedition.party.includes(h.id)?'Away on the road':''; }
/** What the next level gives: HP, damage and stress taken, before → after (heroStats one level higher). */
function levelUpPreview(h){ const st=heroStats(h),n=heroStats({...h,level:h.level+1}),pc=v=>(v>0?'+':v<0?'−':'±')+Math.abs(v);
 return [`HP ${st.maxHp} → ${n.maxHp}`,`Damage ${st.dmg[0]}–${st.dmg[1]} → ${n.dmg[0]}–${n.dmg[1]}`,
  `Stress taken ${pc(-st.stressRes)}% → ${pc(-n.stressRes)}%`]; }
/** The Level up button: raise one level (the new HP comes filled), then a short flourish on the hero page. */
function levelUpHero(id){ const h=heroById(id); if(!h||levelUpWhy(h))return;
 const hp0=maxHp(h); h.level++; h.hp=Math.min(maxHp(h),h.hp+maxHp(h)-hp0);
 SFX.fanfare(); save(); render(); heroDetail(id,'again');
 const head=$('#modal-root .hp-head'); if(head)head.classList.add('lvl-flash');
 toast(`${h.name.split(' ')[0]} reaches Level ${shownLevel(h)}`); }
function toggleKit(id,i){ const h=heroById(id); if(!h||(G.expedition&&G.expedition.party.includes(id)))return;
 const kit=heroKit(h),n=+i,on=kit.includes(n);
 if(on&&kit.length<=1)return; if(!on&&kit.length>=TUNE.combat.kitSize)return;
 h.kit=on?kit.filter(x=>x!==n):[...kit,n].sort((a,b)=>a-b); SFX.click(); save(); heroDetail(id,'again'); }
/* The topbar sits behind the modal: re-render it too so the gold is current. */
function spentGold(){ popRes('gold'); render(); }
function upWeapon(id){ heroUp(id,'weapon','’s weapon reaches level'); }
function upArmor(id){ heroUp(id,'armor','’s armour reaches level'); }
function upSkill(id){ heroUp(id,'skill',' trains to level'); }
function equipTrinket(id,tid){const h=heroById(id);if(h.trinkets.length>=2)return;SFX.sparkle();h.trinkets.push(tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id,'again');const t=TRINKETS.find(x=>x.id===tid);toast(`${h.name.split(' ')[0]} equips ${t?t.n:'a trinket'}`);}
function unequipTrinket(id,tid){const h=heroById(id);SFX.click();h.trinkets=h.trinkets.filter(x=>x!==tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id,'again');}
/** Dismiss is confirmed on the hero page itself (no dialog over the dialog): ask, then Yes or Keep. */
function dismissHero(id){ const h=heroById(id); if(!h)return; SFX.click(); UI.heroAsk=id; heroDetail(id,'again'); }
function dismissNo(id){ UI.heroAsk=null; heroDetail(id,'again'); }
/** Gold a hero is owed severance on dismissal: more for a veteran, so rolling fresh recruits is never free. */
const dismissCost=h=>TUNE.shop.dismissPerLevel*(h.level+1);
function dismissYes(id){ const h=heroById(id); if(!h||h.work||UI.heroAsk!==id||G.gold<dismissCost(h))return; UI.heroAsk=null;
 const cost=dismissCost(h); G.gold-=cost; G.roster=G.roster.filter(x=>x.id!==id); SFX.creak(); save(); popRes('gold'); render();
 toast(`−${cost}g · ${h.name.split(' ')[0]} leaves the village`); }
/** Price of shuffling this week's arrivals: rises with every shuffle in the week, resets with the week. */
const shuffleCost=()=>TUNE.shop.shuffleStep*((G.coachRolls||0)+1);
/** Pay to send the coach away and have a fresh set of arrivals roll at once. */
function shuffleCoach(){ const cost=shuffleCost(); if(!(G.village&&G.village.houses&&G.village.houses.coach)||G.gold<cost)return;
 G.gold-=cost; G.coachRolls=(G.coachRolls||0)+1; G.coach=[]; refreshCoach(); SFX.bell(); save(); popRes('gold'); render();
 toast(`−${cost}g · new arrivals step off the coach`); }
function rosterLine(){ const names={};
 G.roster.forEach(h=>{ const n=CLASSES[h.cls].name; names[n]=(names[n]||0)+1; });
 const have=Object.entries(names).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
 const missing=Object.values(CLASSES).map(c=>c.name).filter(n=>!names[n]);
 return `Roster ${G.roster.length}/${rosterCap()}${have?': '+have:''}.${missing.length?' No '+missing.join(' or ')+' yet.':' Every class is represented.'}`; }
/** Gold to hire an arrival: a Level 1 recruit is free (so a wipe is never a dead end), a veteran costs per level above it. */
const recruitCost=h=>TUNE.shop.recruitPerLevel*h.level;
function recruit(i){ const h=G.coach[i]; if(!h||G.roster.length>=rosterCap()||G.gold<recruitCost(h))return; const cost=recruitCost(h);
 G.coach.splice(i,1); G.gold-=cost; G.roster.push(h); SFX.bell(); save(); if(cost)popRes('gold'); render();
 toast(`${cost?`−${cost}g · `:''}${h.name.split(' ')[0]} joins the roster (${G.roster.length}/${rosterCap()})`); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({dismissHero, dismissNo, dismissYes, equipTrinket, levelUpHero, recruit, shuffleCoach, toggleKit, unequipTrinket, upArmor, upSkill, upWeapon});
