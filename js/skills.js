/* The Hollow Estate · js/skills.js
   Hero skills: which ones a hero has (opened by level), and the words for every rule of a skill (cards, preview, hero page).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Shown level at which skill slot i (index in CLASSES[cls].skills) opens. */
const skillLevel=i=>TUNE.combat.skillLevels[i]+1;
/** Has the hero reached the level of skill i? */
const skillOpen=(h,i)=>h.level>=TUNE.combat.skillLevels[i];
/** May the hero change the third and the fourth place yet? */
const placesFree=h=>skillOpen(h,3);
/** The places of a hero as skill indices, in the order of the hero page and of the fight: the special, the other one that is always
    carried, then the two chosen ones (Hero.third, Hero.pick; what does not fit gives way to the first that does). The fourth comes at
    Level 3: never more than four. */
function heroPlaces(h){ const c=CLASSES[h.cls],sp=c.special.i,fixed=[0,1,2].find(i=>i!==sp&&i!==c.swap);
 if(!placesFree(h))return [sp,fixed,c.swap];
 const l=[c.swap,3,4,5].filter(i=>skillOpen(h,i)),third=l.includes(h.third)?h.third:c.swap;
 return [sp,fixed,third,l.includes(h.pick)&&h.pick!==third?h.pick:l.find(i=>i!==third)]; }
/** What place p (0-3) can hold: one skill, or the four to choose from, the same list in the same order for both free places
    (some may still be locked). Below Level 3 the fourth place shows only what is still to come. */
function placeChoice(h,p){ const has=heroPlaces(h); if(p<2||p===2&&!placesFree(h))return [has[p]];
 return [CLASSES[h.cls].swap,3,4,5].filter(i=>placesFree(h)||i!==has[2]); }
/** The places once skill i is carried in place p: a skill from the other free place changes places with the one here. */
function placesWith(h,p,i){ const has=heroPlaces(h); if(p>1&&has[5-p]===i)has[5-p]=has[p]; has[p]=i; return has; }
/** Would skill i in place p leave the hero without a single attack? */
const placeHarmless=(h,p,i)=>!placesWith(h,p,i).some(x=>CLASSES[h.cls].skills[x].mult>0);
/** The skills a hero takes into combat. */
function heroSkills(h){ return heroPlaces(h).map(i=>CLASSES[h.cls].skills[i]); }
/** Is this the skill the class is known for? (CLASSES[cls].special) */
const isSpecial=(cls,sk)=>CLASSES[cls].skills[CLASSES[cls].special.i]===sk;
const specialSay=cls=>Tx('Special: {say}',{say:CLASSES[cls].special.say});
/** Skills that open exactly when `h` gains the next level (0-based level h.level+1). */
function skillsAtNext(h){ return CLASSES[h.cls].skills.filter((_,i)=>TUNE.combat.skillLevels[i]===h.level+1); }

/* ---- words: whole phrases, joined only by " · " ---- */
/** How often a skill may be used, in words ('' = every turn). */
function limitText(sk){ return sk.uses?Txn(sk.uses,'once per fight','{n} times per fight')
 :sk.cd?Txn(sk.cd,'rests {n} round','rests {n} rounds'):''; }
/** The state a combo asks for, as [short for a card, whole phrase]. */
function comboWords(k,pct){ const p={pct:Math.round(pct*100)};
 return {mark:[Tx('+{pct}% vs marked',p),Tx('+{pct}% damage to a marked foe',p)],
  stun:[Tx('+{pct}% vs stunned',p),Tx('+{pct}% damage to a stunned or dazed foe',p)],
  low:[Tx('+{pct}% vs hurt',p),Tx('+{pct}% damage to a foe under half HP',p)],
  bleed:[Tx('+{pct}% vs bleeding',p),Tx('+{pct}% damage to a bleeding foe',p)],
  blight:[Tx('+{pct}% vs blighted',p),Tx('+{pct}% damage to a blighted foe',p)]}[k]; }
/** Heal of one use on one target, [low, high]: a roll (fx.heal) or a share of the target's own max HP (fx.healP). */
function healRange(fx,st,max){ if(fx.healP){ const v=Math.round(max*fx.healP*(1+st.healPct/100)); return [v,v]; }
 return [0,1].map(i=>Math.round(fx.heal[i]*(1+st.healPct/100))); }
/** Bleed or blight a skill leaves, {dmg, rounds, chance}: fixed numbers (foes) or a share of the user's mean damage (heroes). */
function dotOf(fx,k,st){ const p=fx[k+'P'],d=p||fx[k]; if(!d)return null;
 const base=p?p[0]*(st.dmg[0]+st.dmg[1])/2:d[0];
 return {dmg:Math.max(1,Math.round(base*(1+st.dmgPct/100))),rounds:d[1],chance:d[2]}; }
/** What the skill does for allies or its user. t = the unit aimed at, if any. */
function boonFacts(sk,st,t){ const fx=sk.fx||{},out=[],mods=(m,r)=>Txn(r,'{x} for {n} round','{x} for {n} rounds',
  {x:modsText(m)});
 if(fx.healP&&!t)out.push(Tx('heals {pct}% of max HP',{pct:Math.round(fx.healP*(100+st.healPct))}));
 else if(fx.heal||fx.healP){ const [x,x2]=healRange(fx,st,t?t.maxHp:0);
  out.push(x===x2?Tx('heals {x} HP',{x}):Tx('heals {x}–{x2}',{x,x2})); }
 if(fx.stressHeal)out.push(Tx('−{stressHeal} stress',{stressHeal:fx.stressHeal}));
 if(fx.cure)out.push(Tx('cures bleeding and blight'));
 if(fx.block)out.push(Txn(fx.block,'halves the next blow taken','halves the next {n} blows taken'));
 if(fx.ward)out.push(Txn(fx.ward,'cannot be killed for {n} round','cannot be killed for {n} rounds'));
 if(fx.guard)out.push(Txn(fx.guard,'takes blows aimed at that ally, {n} round',
  'takes blows aimed at that ally, {n} rounds'));
 if(fx.taunt)out.push(Txn(fx.taunt,'foes in reach must strike here, {n} round',
  'foes in reach must strike here, {n} rounds'));
 if(fx.riposte)out.push(Txn(fx.riposte[1],'strikes back at every blow for {n} round','strikes back at every blow for {n} rounds'));
 if(fx.extra)out.push(Tx('the ally acts again at once'));
 if(fx.refresh)out.push(Tx('all their resting skills are ready'));
 if(fx.buff)out.push(mods(fx.buff,fx.rounds||2));
 if(fx.selfBuff)out.push(sk.to!=='self'?Tx('self: {x}',{x:mods(fx.selfBuff,fx.selfRounds||2)}):mods(fx.selfBuff,fx.selfRounds||2));
 if(fx.selfBlock)out.push(sk.to!=='self'?Txn(fx.selfBlock,'self: next blow halved','self: next {n} blows halved')
  :Txn(fx.selfBlock,'halves the next blow taken','halves the next {n} blows taken'));
 if(fx.selfRiposte)out.push(Txn(fx.selfRiposte[1],'self: strikes back, {n} round','self: strikes back, {n} rounds'));
 return out; }
/** What the skill does to a foe besides plain damage; with a target the chances are the true ones (resistances counted). */
function harmFacts(sk,st,t,tst){ const fx=sk.fx||{},out=[];
 (sk.vs||[]).forEach(([k,b])=>out.push(t&&foeState(t,k)?`<b class="pv-combo">${comboWords(k,b)[1]}</b>`:comboWords(k,b)[1]));
 if(fx.detonate){ const b=t&&t.dots.blight;
  out.push(b?`<b class="pv-combo">${Tx('blight bursts for {n}',{n:Math.round(b.dmg*b.rounds*fx.detonate)})}</b>`
   :Tx('all its blight bursts at once, ×{x}',{x:fx.detonate})); }
 for(const k of ['bleed','blight']){ const d=dotOf(fx,k,st); if(!d)continue;
  const pct=clamp(d.chance-(tst?tst[k+'Res']:30)+TUNE.combat.dotBaseChance,0,100),p={pct,x:d.dmg};
  out.push(k==='bleed'?Txn(d.rounds,'{pct}% bleed: {x} HP a round, {n} round','{pct}% bleed: {x} HP a round, {n} rounds',p)
   :Txn(d.rounds,'{pct}% blight: {x} HP a round, {n} round','{pct}% blight: {x} HP a round, {n} rounds',p)); }
 if(fx.stun)out.push(t&&t.dazed>0?Tx('cannot be stunned yet (dazed)'):Tx('{stun}% stun',{stun:t?stunChance(fx,t):fx.stun}));
 if(fx.mark)out.push(Txn(TUNE.combat.markRounds,'marks the target: it takes +{pct}% damage for {n} round',
  'marks the target: it takes +{pct}% damage for {n} rounds',{pct:Math.round((TUNE.combat.markMult-1)*100)}));
 if(fx.pull)out.push(Txn(fx.pull,'pulls {n} rank forward','pulls {n} ranks forward'));
 if(fx.push)out.push(Txn(fx.push,'pushes {n} rank back','pushes {n} ranks back'));
 if(fx.open)out.push(Tx('a moved foe stands open'));
 if(fx.debuff)out.push(Txn(fx.rounds||2,'{x} for {n} round','{x} for {n} rounds',
  {x:modsText(fx.debuff)}));
 if(fx.healSelf)out.push(Tx('heals {x} HP',{x:fx.healSelf}));
 if(fx.healSelfP)out.push(Tx('heals self {pct}% if the foe bleeds',{pct:Math.round(fx.healSelfP*100)}));
 if(fx.leechAlly)out.push(Tx('{pct}% of damage heals the most hurt ally',{pct:Math.round(fx.leechAlly*100)}));
 if(fx.killCalm)out.push(Tx('a kill calms the party: −{n} stress',{n:fx.killCalm}));
 if(fx.hpCost)out.push(Tx('costs {pct}% of own max HP',{pct:Math.round(fx.hpCost*100)}));
 if(sk.stress)out.push(Tx('+{skillStress} stress to target',{skillStress:stressRoad(skillStress(sk))}));
 return out; }
/** Every rule of a skill, one phrase each. st = the user's stats (unitStats / heroStats), t = the unit aimed at. */
function skillFacts(sk,st,t){ const hostile=!['self','ally','allA'].includes(sk.to);
 return [...(sk.sweep?[Tx('hits every rank it reaches at once')]:[]),
  ...(hostile?harmFacts(sk,st,t,t?unitStats(t):null):[]),...boonFacts(sk,st,t),
  ...(limitText(sk)?[limitText(sk)]:[])]; }
/** The same rules in a word or two each, most telling first (the card on the skill bar shows two). */
function skillTags(sk,st){ const fx=sk.fx||{},tags=[],p=v=>Math.round(v*100);
 if(fx.healP)tags.push(Tx('Heal {pct}%',{pct:Math.round(fx.healP*(100+st.healPct))}));
 if(fx.heal){ const [x,x2]=healRange(fx,st,0); tags.push(Tx('Heal {x}–{x2}',{x,x2})); }
 if(fx.extra)tags.push(Tx('Acts again')); if(fx.guard)tags.push(Tx('Guards'));
 if(fx.taunt)tags.push(Tx('Draws blows')); if(fx.riposte||fx.selfRiposte)tags.push(Tx('Strikes back'));
 if(fx.ward)tags.push(Tx('Cannot die'));
 if(fx.block)tags.push(Tx('Block {n}',{n:fx.block}));
 if(fx.stressHeal)tags.push(Tx('−{stressHeal} stress',{stressHeal:fx.stressHeal}));
 if(sk.vs)tags.push(comboWords(...sk.vs[0])[0]);
 if(fx.detonate)tags.push(Tx('Bursts blight')); if(fx.mark)tags.push(Tx('Mark'));
 if(fx.stun)tags.push(Tx('Stun {stun}%',{stun:fx.stun}));
 if(fx.pull)tags.push(Tx('Pull {pull}',{pull:fx.pull})); if(fx.push)tags.push(Tx('Push {push}',{push:fx.push}));
 if(fx.bleed||fx.bleedP)tags.push(Tx('Bleed')); if(fx.blight||fx.blightP)tags.push(Tx('Blight'));
 if(fx.leechAlly)tags.push(Tx('Heals ally')); if(fx.healSelfP)tags.push(Tx('Heals self {pct}%',{pct:p(fx.healSelfP)}));
 for(const m of [fx.buff,fx.debuff])if(m)Object.entries(m).slice(0,1)
  .forEach(([k,v])=>tags.push(modWords(k,v)));
 if(fx.hpCost)tags.push(Tx('Costs HP'));
 return tags; }
/** Damage range of a hit of strength `mult` with the damage bonus counted in: the one "Damage" a player reads (st.dmg is the raw base). */
function hitRange(st,mult=1){ const m=mult*(1+st.dmgPct/100),lo=Math.max(1,Math.round(st.dmg[0]*m));
 return [lo,Math.max(lo,Math.round(st.dmg[1]*m))]; }
/** Damage range of a skill before the target's own numbers, or null. */
function skillDmg(sk,st){ return sk.mult>0?hitRange(st,sk.mult):null; }
/** 'sup' (allies), 'ctl' (weakens, moves, stops) or 'atk': the medallion and colour of a skill. */
function skillRole(sk){ const fx=sk.fx||{}; if(['self','ally','allA'].includes(sk.to))return 'sup';
 return fx.stun||fx.mark||fx.pull||fx.push||fx.debuff||!(sk.mult>0)?'ctl':'atk'; }
