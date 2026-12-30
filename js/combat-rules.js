/* The Hollow Estate · js/combat-rules.js
   Skill rules inside a fight: limits (rest, uses), combos, dazed, guard, taunt, block, ward, strike back, extra turns.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- limits ---- */
/** Rounds until a resting skill is ready (0 = ready). */
const restLeft=(u,sk)=>(u.cd&&u.cd[sk.key])||0;
/** Uses left in this fight (null = no limit). */
const usesLeft=(u,sk)=>sk.uses?Math.max(0,sk.uses-((u.used&&u.used[sk.key])||0)):null;
const skillReady=(u,sk)=>!restLeft(u,sk)&&usesLeft(u,sk)!==0;
function spendSkill(u,sk){ if(sk.cd)(u.cd=u.cd||{})[sk.key]=sk.cd+1;
 if(sk.uses){ u.used=u.used||{}; u.used[sk.key]=(u.used[sk.key]||0)+1; } }
/** Does the skill hit everyone it can reach at once, whichever of them is tapped? */
const hitsMany=sk=>sk.to==='allE'||sk.to==='allA'||!!sk.sweep;
/* ---- states and combos ---- */
/** Is the unit in a state a combo asks for? A dazed foe (just stunned) still counts as stunned. */
function foeState(t,k){ return k==='mark'?t.mark>0:k==='stun'?!!t.stun||t.dazed>0:k==='low'?t.hp<t.maxHp*TUNE.combat.lowHp:!!t.dots[k]; }
/** Damage multiplier of the skill's combos that this target answers. */
function comboMult(sk,t){ return (sk.vs||[]).reduce((a,[k,b])=>a+(foeState(t,k)?b:0),1); }
/** Would the skill get something extra out of this target now? (the glow on the card and on the foe) */
function comboHot(sk,t){ const fx=sk.fx||{};
 return comboMult(sk,t)>1||!!(fx.detonate&&t.dots.blight)||!!(fx.healIf&&foeState(t,fx.healIf)); }
/** First-time words for what the cards show: the hero's special, a combo in reach, then a resting or counted skill,
 *  then what the belt costs. One per turn. */
function turnTips(u){ const sks=skillsOf(u);
 if(tut('special',Tx('The gold medallion marks what this hero does best. Every hero has one such skill.')))return;
 if(sks.some(sk=>skillReady(u,sk)&&validTargets(u,sk).some(t=>comboHot(sk,t)))&&tut('combo',
  Tx('A card that glows from within is a chance: a foe in reach is in the state that skill waits for, so it does more now.')))return;
 if(sks.some(sk=>restLeft(u,sk)>0||(u.used&&u.used[sk.key]))&&tut('limits',
  Tx('Strong skills rest: the number on the card counts the rounds. A gold 2× means two uses left in this fight.')))return;
 tut('belt',Tx('Back, Fwd and Pass each use up the hero’s turn. Pass also eases {n} stress.',{n:TUNE.combat.passStressHeal})); }
/** Real chance to stun this target now, in %. */
function stunChance(fx,t){ return t.dazed>0?0:clamp(fx.stun-((t.side==='enemy'&&ENEMIES[t.key].stunRes)||0),0,100); }
/** Rounds an effect gets so that it covers that many of the target's OWN turns, whether or not it has acted this round. */
function fxRounds(t,n){ return (n||2)+(EXP.combat.queue.includes(t.uid)?0:1); }
/** The rounds of a bonus or penalty as its skill counts them ("for 3 rounds"): who has acted this round carries one more (fxRounds). */
function roundsLeft(u,b){ const C=EXP&&EXP.combat; if(!C)return b.rounds;
 return Math.max(1,b.rounds-(C.queue.includes(u.uid)||C.phase==='player'&&C.activeUid===u.uid?0:1)); }
function addMod(t,mod,rounds,src){ t.buffs=t.buffs.filter(b=>b.src!==src); t.buffs.push({mod,rounds,src}); }
/** Round start: everything that runs for a number of rounds loses one. */
function tickRound(u){ u.buffs=u.buffs.filter(b=>--b.rounds>0);
 for(const k of ['mark','dazed','taunt','ward'])if(u[k]>0)u[k]--;
 if(u.riposte&&--u.riposte.r<=0)u.riposte=null;
 if(u.guard&&--u.guard.r<=0)u.guard=null;
 for(const k in u.cd||{})if(u.cd[k]>0)u.cd[k]--; }
/* ---- protection ---- */
/** The hero standing guard over `t`, if able to. */
function guardOf(t){ const u=t.guard&&unitByUid(t.guard.by); return u&&!u.dead&&!u.stun?u:null; }
/** Whom a foe's single blow falls on: a taunting hero in reach, else the foe's own choice; a guarded hero's guard steps in.
    Returns {t, guarded}: guarded = the ally the guard stepped in for. */
function foeTarget(targets,u=null,sk=null){ return fateAim(u,()=>foeTargetNow(targets,u,sk)); }
function foeTargetNow(targets,u,sk){ const lure=targets.find(t=>t.taunt>0&&!t.stun);
 let t=lure||targets[0];
 if(!lure&&targets.length>1&&u&&!plainIntent(u))t=foeAim(targets,u,sk);
 else if(!lure&&targets.length>1){ const s=[...targets].sort((a,b)=>((+(b.mark>0))-(+(a.mark>0)))||(a.hp-b.hp));
  t=Math.random()<TUNE.combat.enemyFocusChance?s[0]:pick(s); }
 const g=guardOf(t); return g&&g!==t?{t:g,guarded:t}:{t,guarded:null}; }
/** Damage after a block (one is used up). */
function blockBlow(t,dmg){ if(!(t.block>0)||!(dmg>0))return dmg;
 t.block--; SFX.block(panAt(t.x)); floater(t.x,fy(t,78),Tx('BLOCKED'),'#bfe3ff',25); burst(t.x,cy(t),14,'190,225,255',150,.5,2.6,60);
 return Math.max(1,Math.round(dmg*TUNE.combat.blockMult)); }
/* ---- what a skill does beside damage ---- */
const sayOver=(t,msg,col,size=23)=>floater(t.x,fy(t,50),msg,col,size);
/** What the user pays or gains for using the skill, before it lands. */
function skillOwn(u,sk,fx){
 if(fx.hpCost){ const n=Math.min(u.hp-1,Math.round(u.maxHp*fx.hpCost));
  if(n>0){ u.hp-=n; u.hero.hp=Math.round(u.hp); fxMoment('pay',u); SFX.flame(panAt(u.x));
   sayOver(u,Tx('BURNS {n} HP',{n}),'#ffa05c',27); updateHUD(); } }
 if(fx.selfBlock||fx.selfBuff)SFX.brace(panAt(u.x));
 if(fx.selfBlock)u.block=Math.max(u.block||0,fx.selfBlock);
 if(fx.selfRiposte)u.riposte={m:fx.selfRiposte[0],r:fx.selfRiposte[1]};
 if(fx.selfBuff)addMod(u,fx.selfBuff,fxRounds(u,fx.selfRounds),sk.key+'*'); }
/** Block, ward, guard, taunt, strike back, a cure and an extra turn for an ally or the user. */
function skillBoons(actor,t,fx){ const ring=col=>(scene().rings=scene().rings||[]).push({x:t.x,y:t.y-6,t:0,col});
 if(fx.block||fx.ward||fx.guard||fx.taunt||fx.riposte)SFX.brace(panAt(t.x)); else if(fx.extra)SFX.turn(panAt(t.x));
 if(fx.cure&&(t.dots.bleed||t.dots.blight)){ t.dots={}; SFX.calm(panAt(t.x)); sayOver(t,Tx('CURED'),'#9fe86a'); }
 if(fx.block){ t.block=Math.max(t.block||0,fx.block); sayOver(t,Tx('BLOCK {n}',{n:t.block}),'#bfe3ff'); ring('190,225,255'); }
 if(fx.ward){ t.ward=fx.ward; sayOver(t,Tx('CANNOT DIE'),'#ffe9b8',25); ring('255,235,180'); }
 if(fx.guard&&t!==actor){ allUnits().forEach(x=>{if(x.guard&&x.guard.by===actor.uid)x.guard=null;}); // one ally at a time
  t.guard={by:actor.uid,r:fx.guard}; sayOver(t,Tx('GUARDED'),'#ffd76a',25); ring('255,215,106');
  tut('guard',Tx('The gold line shows who guards whom. Blows aimed at the guarded hero strike the guard instead; '
    +'blows at everyone still hit all.')); }
 if(fx.taunt){ t.taunt=fx.taunt; sayOver(t,Tx('DRAWS BLOWS'),'#ff9a6a',25); ring('255,130,80');
  tut('taunt',Tx('Every single blow that can reach this hero now falls here. Blows at everyone still hit all.')); }
 if(fx.riposte)t.riposte={m:fx.riposte[0],r:fx.riposte[1]};
 if(fx.refresh)t.cd={};
 if(fx.extra)grantTurn(t); }
/** The ally acts again at once: put in front of the queue. Shakes off a stun; bleed and blight do not tick a second time. */
function grantTurn(t){ const C=EXP.combat; t.stun=false; C.queue.unshift(t.uid); C.extra=t.uid;
 sayOver(t,Tx('ACTS AGAIN'),'#ffd76a',28); msgLine(Tx('{who} acts again at once.',unitT(t)));
 tut('extra',Tx('A borrowed turn: that hero acts right now, and still keeps their own turn this round.')); }
/** A foe's state has just made this blow worse: show it and say it (called with the damage number, before the damage is taken). */
function comboShow(sk,t,lethal){ const k=(sk.vs||[]).map(v=>v[0]).find(v=>foeState(t,v)); if(!k)return;
 const w={stun:[Tx('SHATTERED'),'#cdf0ff'],mark:[Tx('MARK HIT'),'#ff9ecf'],bleed:[Tx('TORN OPEN'),'#ff8a7a'],
  low:[lethal?Tx('REAPED'):Tx('CUT DEEP'),'#ff8f6a']}[k];
 fxMoment(k,t); if(w)sayOver(t,w[0],w[1],28); }
/** After a hit: blight bursts, the striker or an ally is healed. `fed` = the healIf state held before the blow. */
async function skillAfter(actor,t,fx,dmg,fed){
 const b=t.dots.blight;
 if(fx.detonate&&b&&!t.dead){ const n=Math.round(b.dmg*b.rounds*fx.detonate); delete t.dots.blight;
  floater(t.x,fy(t,85),Tx('BURST {n}',{n}),'#c8ff8a',36); burst(t.x,cy(t),40,'160,240,120',280,.8,3.6);
  SFX.blight(panAt(t.x)); SFX.crit(panAt(t.x));
  clog(Tx('The blight on {target} bursts for {n}.',{target:esc(t.name),n}));
  await damageUnit(t,n,{cause:Tx('Claimed by blight.')}); updateHUD(); await gsleep(TUNE.ms.hitStopHit); }
 if(fx.healSelfP&&fed&&dmg>0&&!actor.dead){ const a=healUnit(actor,actor.maxHp*fx.healSelfP);
  if(a){ fxMoment('drain',t,actor,'225,40,44'); SFX.bleed(panAt(actor.x)); await gsleep(520); actor.glowT=1;
   sayOver(actor,Tx('FEEDS +{a} HP',{a}),'#9fe86a',28); updateHUD(); } }
 if(fx.leechAlly&&dmg>0){ const h=EXP.combat.heroes.filter(x=>!x.dead).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];
  const a=h?healUnit(h,dmg*fx.leechAlly):0;
  if(a){ fxMoment('drain',t,h,'120,235,160'); SFX.heal(panAt(h.x)); await gsleep(520); h.glowT=1;
   sayOver(h,Tx('+{a} HP',{a}),'#8affb0',28); motes(h.x,cy(h),18,'140,255,170'); } } }
/** A hero set to strike back answers a blow that hurt. */
async function strikeBack(t,foe,dmg){ if(!t.riposte||!(dmg>0)||t.dead||t.stun||foe.dead||t.side===foe.side)return;
 const a=unitStats(t),n=fate('back',t,()=>Math.max(1,
  Math.round(R(a.dmg[0],a.dmg[1])*t.riposte.m*(1+a.dmgPct/100)*(1-unitStats(foe).prot/100))));
 sayOver(t,Tx('STRIKES BACK'),'#ffd76a',24);
 const posed=strikeBegin(t,'melee',foe); if(posed){ await strikeTo(t,1,TUNE.ms.letFly); await strikeTo(t,2,TUNE.ms.letFly);
  strikeTo(t,3,TUNE.ms.lungeReturn); }
 SFX.slash(panAt(foe.x)); SFX.hit(panAt(foe.x)); burst(foe.x,cy(foe),24,'255,190,110',210,.7,3.2);
 floater(foe.x,fy(foe,55),String(n),'#ffffff',34);
 clog(Tx('{who} strikes back for {n}.',{...unitT(t),n}));
 await damageUnit(foe,n); updateHUD(); await gsleep(TUNE.ms.hitStopHit-(posed?TUNE.ms.letFly*2:0)); }
/** The extra fields of a unit that a reload must bring back (snapshotCombat / resumeCombat); guard is kept by hero id. */
function ruleState(u){ const g=u.guard&&unitByUid(u.guard.by);
 return JSON.parse(JSON.stringify({no:u.no,cd:u.cd||{},used:u.used||{},block:u.block||0,ward:u.ward||0,taunt:u.taunt||0,dazed:u.dazed||0,
  omenRest:!!u.omenRest,open:!!u.open,lastSkill:u.lastSkill||null,
  riposte:u.riposte||null,guard:g&&g.hero?{id:g.hero.id,r:u.guard.r}:null})); }
function restoreRules(units,states){ units.forEach((u,i)=>{ const s=states[i]&&states[i].rules; if(!s)return;
  const {guard,...rest}=s; Object.assign(u,rest);
  const g=guard&&units.find(x=>x.hero&&x.hero.id===guard.id); u.guard=g?{by:g.uid,r:guard.r}:null; }); }
