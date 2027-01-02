/* The Hollow Estate · js/combat-flow.js
   Combat turn flow: executeSkill, rounds, turn queue, enemy turns, victory and wipe.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
async function executeSkill(actor,skill,targets){ const C=EXP.combat,s=scene();
 if(!C||actor.dead)return;
 if(actor.side==='hero')tipDone(true);
 C.phase='anim'; C.selSkill=null; s.selTargetUid=null; hint(''); updateHUD();
 if(skill.sweep)targets=validTargets(actor,skill); // whichever foe was tapped
 targets=recSkill(skill,targets);
 spendSkill(actor,skill); actor.homing=null;
 const hostile=skill.to!=='ally'&&skill.to!=='self'&&skill.to!=='allA';
 const kind=skillKind(actor,skill);
 const dir=actor.side==='hero'?1:-1;
 // windup: a hero winds up with what he holds, a foe leans back and crouches
 const posed=strikeBegin(actor,kind,hostile?targets[0]:null),quick=posed&&kind==='projectile'?TUNE.ms.letFly:0; // the shot leaves as he lets fly
 const flourishCol=classFlourish(actor,kind),reach=strikeReach(actor,kind,targets.filter(t=>!t.dead),dir);
 const early=reach?reach.ms-reach.lunge:0; // a foe out of reach: he winds up on the run
 if(posed)strikeTo(actor,1,TUNE.ms.windup-quick); else{ actor.lean=PORTRAIT?0:-dir*.06; actor.crouch=1; }
 if(kind==='support'||kind==='projectile'){ SFX.cast();
  motes(actor.x,cy(actor),20,actor.side==='hero'?'255,215,140':'190,140,255'); }
 await gsleep(TUNE.ms.windup-quick-early);
 actor.lean=PORTRAIT||posed?0:dir*.05; actor.crouch=0;
 const ast=unitStats(actor),fx=skill.fx||{};
 const live=targets.filter(t=>!t.dead);
 // no camera lean: the lunge, recoil and floaters are the motion
 skillOwn(actor,skill,fx); if(fx.hpCost)await gsleep(420); // the price is seen before the blow
 if(quick)await strikeTo(actor,2,quick);
 await skillApproach(actor,skill,live,kind,dir,flourishCol,s,reach);
 strikeTo(actor,2.25,900); // he follows through
 for(const [i,t] of live.entries()){ if(t.dead||actor.dead)continue;
  actor.lastBlow=hostile&&!live.slice(i+1).some(x=>!x.dead); // blowOver
  await skillTarget(actor,skill,t,C,s,ast,fx,hostile,dir);
 }
 actor.lastBlow=false;
 if(fx.moveSelf)shiftUnit(actor,fx.moveSelf);
 if(fx.killCalm&&live.some(t=>t.dead)){ C.heroes.forEach(h=>{ if(!h.dead)h.hero.stress=Math.max(0,h.hero.stress-fx.killCalm); });
  sayOver(actor,Tx('−{sh} stress',{sh:fx.killCalm}),'#bfe3ff',26); }
 if(!hostile&&!fx.heal&&!fx.healP)clog(Tx('{who} uses {skill}.',{...unitT(actor),skill:skill.n}));
 await strikeHome(actor);
 updateHUD(); await gsleep(TUNE.ms.turnEnd);
 endTurn(); }
/** The blow is struck: he takes his weapon down and goes back to his place. Asked for twice (blowOver), he goes once. */
function strikeHome(actor){ return actor.homing||(actor.homing=(async()=>{ const posed=!!actor.act;
 if(!actor.lunging)strikeTo(actor,3,TUNE.ms.turnEnd);
 else if(posed){ actor.lunging=false; await runHome(actor); }
 else{ const x0=actor.x,y0=actor.y; actor.lunging=false;
  await tween(TUNE.ms.lungeReturn,e=>{const ov=e<.8?e:e+.06*Math.sin((e-.8)/.2*Math.PI);
   actor.x=x0+(actor.homeX-x0)*ov;
   actor.y=y0+(actor.homeY-y0)*e-Math.sin(e*Math.PI)*14;}); }
 actor.lean=0; })()); }
/* Resolve one target hit, miss, damage, stress and status. */
async function skillTarget(actor,skill,t,C,s,ast,fx,hostile,dir){
  const tst=unitStats(t);
  await skillSupport(actor,skill,t,fx,s);
  if(!hostile){ if(!fx.heal&&!fx.healP&&!fx.stressHeal)await gsleep(TUNE.ms.turnEnd); return; }
  C.threat=null; // the blow lands: the telegraph has done its job
  const acc=skill.acc+ast.acc;
  const hitChance=clamp(acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax);
  if(!fate('hit',t,()=>!(Math.random()*100>hitChance))){
   const dodged=tst.dodge>=TUNE.combat.dodgeThreshold;
   t.recoil=PORTRAIT?(dodged?(Math.random()<.5?-30:30):0):dir*(dodged?52:34);
   t.lean=dodged?(PORTRAIT?.07:-dir*.08):0;
   if(dodged)burst(t.x,cy(t),14,'190,225,255',150,.5,2.6,60);
   floater(t.x,fy(t,50),dodged?Tx('DODGED'):Tx('MISS'),'#bfe3ff',dodged?32:28); SFX.miss(panAt(t.x));
   setTimeout(()=>{t.lean=0;},380/(pace(scene())||1)); // check-ok: speed-scaled
   clog(Tx('{who}’s {skill} misses {target}.',{...unitT(actor),skill:skill.n,target:esc(t.name)}));
   updateHUD(); await gsleep(500); return; }
  const critChance=skill.crit+ast.crit;
  const open=!!t.open&&actor.side==='hero'&&skill.mult>0,
   crit=fate('crit',t,()=>open||Math.random()*100<critChance); // combat-foes.js omenOpen
  if(open)t.open=false;
  const fed=!fx.healIf||foeState(t,fx.healIf); // before the blow changes anything
  let dmg=0;
  if(skill.mult>0)dmg=blockBlow(t,fate('dmg',t,()=>{ let n=R(ast.dmg[0],ast.dmg[1])*skill.mult*(1+ast.dmgPct/100)*comboMult(skill,t);
   if(t.mark>0)n*=TUNE.combat.markMult;
   n*=1-tst.prot/100;
   if(crit)n*=TUNE.combat.critMult;
   return Math.max(1,Math.round(n)); }));
  // impact: hit-stop, recoil, burst — and a minimal few-px jolt only
  // when the blow earns it (crit, lethal, heavy, or a boss slam);
  // ordinary hits move the victim, not the screen
  await skillImpact(actor,skill,t,tst,C,s,dir,dmg,crit);
  if(skill.stress&&t.side==='hero'&&!t.dead){ const real=applyStress(t,skillStress(skill));
   floater(t.x,fy(t,75),Tx('+{real} stress',{real}),'#d8b8ff',27); SFX.stress(panAt(t.x));
   motes(t.x,cy(t),14,'186,140,255');burst(t.x,cy(t),7,'84,56,132',60,1,18,-30,'smoke');
   clog(Tx('{who}’s nerve frays (+{real} stress).',{...unitT(t),real}));
   await gsleep(420); }
  await skillAfter(actor,t,fx,dmg,fed);
  skillStatus(skill,t,tst,fx,ast);
  if(fx.healSelf&&dmg>0){ const a=healUnit(actor,fx.healSelf,actor);
   floater(actor.x,fy(actor,55),Tx('+{a} HP',{a}),'#9fe86a',24); }
  await strikeBack(t,actor,dmg);
  updateHUD(); await gsleep(TUNE.ms.windup);
}
/** Where he goes to strike and how long it takes him ({x, y, lunge, ms}); null: he strikes from where he stands. */
function strikeReach(actor,kind,live,dir){ const t=live[0],one=kind==='melee'&&live.length===1; if(!t||!one&&kind!=='aoe')return null;
 const lunge=one?TUNE.ms.lunge:TUNE.ms.aoeLunge,face=actor.act&&actor.act.flip?-dir:dir,by=t.x-dir*clamp(L.spacing*.92,64,118);
 let x,y;
 if(one){ x=PORTRAIT?t.x+(actor.x<t.x?-52:52):by;
  y=PORTRAIT?(actor.act?t.y+UH(actor)*.24:(actor.homeY+t.y)/2+(actor.side==='hero'?18:-18)):t.y; } // a posed hero goes right up to it
 else if(actor.act){ x=PORTRAIT?live.reduce((n,f)=>n+f.x,0)/live.length-face*26:by; // up to them, past his own front rank
  y=t.y+(PORTRAIT?UH(actor)*.24:0); }
 else{ x=actor.x+(PORTRAIT?0:dir*clamp(L.spacing*.8,52,104)); y=actor.y+(PORTRAIT?(actor.side==='hero'?-52:52):0); }
 return {x,y,lunge,ms:runMs(actor,x,y,lunge)}; }
/* Lunge, projectile flight, or support bell animation. */
async function skillApproach(actor,skill,live,kind,dir,flourishCol,s,reach){
 const face=actor.act&&actor.act.flip?-dir:dir; // the way he cuts
 if(actor.side==='enemy'&&kind!=='support')SFX.foe(actor.key,panAt(actor.x));
 if(kind==='melee'&&reach){ const t=live[0];
  await runUp(actor,reach.x,reach.y,reach.ms,reach.lunge,PORTRAIT?26:actor.act?0:10);
  (s.slashes=s.slashes||[]).push({x:t.x-face*26,y:cy(t),t:0,dir:face,col:flourishCol});
  SFX.slash(panAt(t.x));
 } else if(kind==='aoe'){ if(reach)await runUp(actor,reach.x,reach.y,reach.ms,reach.lunge,0);
  live.forEach(t=>{(s.slashes=s.slashes||[]).push({x:t.x-face*26,y:cy(t),t:0,dir:face,col:flourishCol});});
  SFX.slash(panAt(live.length?live[0].x:actor.x));
 } else if(kind==='projectile'&&live.length){
  await flyVolley(actor,live,skill);
 } else if(kind==='support'){
  strikeTo(actor,2,TUNE.ms.letFly*2); groundRing(actor,'255,215,140');
  SFX.cast(panAt(actor.x));
 }
}
/* Apply heal, stress heal and buff effects to a target. */
async function skillSupport(actor,skill,t,fx,s){
  if(fx.heal||fx.healP){ const [lo,hi]=healRange(fx,unitStats(actor),t.maxHp),amt=healUnit(t,RI(lo,hi));
   if(amt>0)floater(t.x,fy(t,50),Tx('+{amt} HP',{amt}),'#8affb0',32);
   t.glowT=1; groundRing(t,'140,255,170');
   motes(t.x,cy(t),30,'140,255,170'); SFX.heal(panAt(t.x));
   clog(Tx('{who} {skill}: {target} +{amt} HP.',{...unitT(actor),skill:skill.n,target:esc(t.name),amt}));
   if(t.hero&&t.hero.affliction==='Paranoid'&&t!==actor)applyStress(t,4);
   updateHUD(); await gsleep(460); }
  if(fx.stressHeal&&t.side==='hero'){ const sh=Math.min(t.hero.stress,fx.stressHeal);
   t.hero.stress-=sh; t.glowT=Math.max(t.glowT||0,.7);
   if(sh){ SFX.calm(panAt(t.x)); floater(t.x,fy(t,50),Tx('−{sh} stress',{sh}),'#bfe3ff',26); }
   motes(t.x,cy(t),22,'160,220,255'); updateHUD(); await gsleep(360); }
  skillBoons(actor,t,fx);
  if(fx.buff){ SFX.brace(panAt(t.x)); addMod(t,fx.buff,fxRounds(t,fx.rounds),skill.key);
   floater(t.x,fy(t,50),modsText(fx.buff),'#ffe9b8',22);
   groundRing(t,'255,215,140'); }
}
/* Hit feedback, damage application, crit stress and hit-stop. */
async function skillImpact(actor,skill,t,tst,C,s,dir,dmg,crit){
  if(dmg>0){ const heavy=dmg>=TUNE.combat.heavyDmgAbs||dmg>=t.maxHp*TUNE.combat.heavyDmgFrac, lethal=dmg>=t.hp;
   if(crit)shake(3.6,dir,.3);
   else if(lethal)shake(3,dir,.3);
   else if(BOSS_ACTS[actor.key])shake(2.6,dir,.3);
   else if(heavy)shake(2.2,dir,.25);
   if((crit||heavy||lethal)&&!reducedMotion())s.hitStop=crit?.085:.065;
   // a hero taking a hit reddens the screen EDGES; ordinary hits no longer
   // flash the whole screen (only a crit keeps its brief gold flash)
   if(t.side==='hero')vignette(crit?.85:(heavy||lethal)?.65:.5);
   if(crit){ flash('255,200,120',t.side==='hero'?.12:.18,{x:t.x,y:cy(t)}); s.critT=reducedMotion()?0:1; }
   t.recoil=PORTRAIT?0:dir*Math.min(L.spacing*.36,16+dmg*1.5); // a jolt, not a place in the line
   fxImpact(t,skill,PORTRAIT?(actor.x<=t.x?1:-1):dir,crit||heavy||lethal);
   if(crit)burst(t.x,cy(t),18,'255,215,106',300,.75,3.2);
   if(crit||heavy){ groundRing(t,crit?'255,215,106':'255,170,120');
    burst(t.x,t.y-4,10,'150,138,120',90,.7,5,20,'dust'); } // dust at the feet
   if(crit)SFX.crit(panAt(t.x)); else SFX.hit(panAt(t.x));
   const dmgSize=crit?48:clamp(30+dmg*1.1,32,44);
   floater(t.x,fy(t,55),(crit?`${Tx('CRIT')} `:'')+dmg,crit?'#ffd76a':dmg>=TUNE.combat.heavyDmgAbs?'#ffb37a':'#ffffff',dmgSize);
   comboShow(skill,t,lethal);
   clog(Tx(crit?'{who}’s {skill} CRITS {target} for {dmg}.':'{who}’s {skill} hits {target} for {dmg}.',
    {...unitT(actor),skill:skill.n,target:esc(t.name),dmg})); // before the blow lands: "hits for 10", then "is destroyed"
   await damageUnit(t,dmg,{cause:Tx('Slain by {who}.',unitT(actor))});
   if(crit){
    if(t.side==='hero'){applyStress(t,TUNE.combat.critHeroStress);
     C.heroes.forEach(x=>{if(x!==t&&!x.dead)applyStress(x,TUNE.combat.critPartyStress);});}
    else C.heroes.forEach(x=>{if(!x.dead)x.hero.stress=Math.max(0,x.hero.stress-TUNE.combat.critKillStressHeal);}); }
   await gsleep(crit?TUNE.ms.hitStopCrit:TUNE.ms.hitStopHit); // hit-stop feel
  } else { fxImpact(t,skill,dir,false); if(!(skill.stress&&t.side==='hero'))await gsleep(380); } // else the stress is what lands
}
/* Apply bleed, blight, stun, mark, debuff and pull/push. */
function skillStatus(skill,t,tst,fx,ast){
  if(!t.dead){
   for(const k of ['bleed','blight']){ const d=dotOf(fx,k,ast),bleed=k==='bleed'; if(!d)continue; // training strengthens DoTs
    const dot=fate(k,t,()=>Math.random()*100<d.chance-tst[k+'Res']+TUNE.combat.dotBaseChance?{dmg:d.dmg,rounds:d.rounds}:null);
    if(dot){ t.dots[k]={...dot}; SFX[k](panAt(t.x));
     floater(t.x,fy(t,75),bleed?Tx('BLEEDING'):Tx('BLIGHTED'),bleed?'#ff6a5c':'#9fe86a',23); }
    else floater(t.x,fy(t,75),`${bleed?'●':'☣'} ${Tx('resisted')}`,'#c9d4e4',19); }
   if(fx.stun){ if(fate('stun',t,()=>Math.random()*100<stunChance(fx,t))){ t.stun=true;
     floater(t.x,fy(t,75),Tx('STUNNED'),'#ffe9a8',27); SFX.stun(panAt(t.x)); omenBreak(t); }
    else floater(t.x,fy(t,75),`★ ${Tx('resisted')}`,'#c9d4e4',19); }
   if(fx.mark){ t.mark=TUNE.combat.markRounds; SFX.mark(panAt(t.x)); floater(t.x,fy(t,75),`◎ ${Tx('MARKED')}`,'#ff9ecf',23); }
   if(fx.debuff){ SFX.hex(panAt(t.x)); addMod(t,fx.debuff,fxRounds(t,fx.rounds),skill.key);
    floater(t.x,fy(t,75),modsText(fx.debuff),'#c9a7e8',21); }
   if(fx.pull||fx.push)shoveUnit(t,(fx.push||0)-(fx.pull||0),fx.open);
  }
}
/** Drag (n < 0) or shove a unit along its line (the word stands where it is going). A foe a hero has moved is off its feet and
    stands open (combat-foes.js omenOpen). */
function shoveUnit(t,n,open){ const r0=rankOf(t); shiftUnit(t,n); if(rankOf(t)===r0)return;
 t.dragged=true; // he does not walk there (rankStep)
 SFX.drag(panAt(t.x)); floater(t.homeX,fy(t,75),n<0?Tx('DRAGGED'):Tx('SHOVED'),'#bfe3ff',22);
 if(open&&t.side==='enemy')omenOpen(t,true); }
async function nextRound(){ const C=EXP.combat; if(!C)return;
 C.round++; if(recRound(C))return; wagerFail(C.round);
 allUnits().forEach(tickRound);
 if(EXP.torch<=0){C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressDark);});
  SFX.stress(); narrate(Tx('Pitch black. The dark presses on every mind.'),0,true);}
 else if(EXP.torch<TUNE.torch.dim)C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressDim);});
 else if(EXP.torch<TUNE.torch.bright)C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressLow);});
 C.order=allUnits().filter(u=>!u.dead)
  .map(u=>({u,init:unitStats(u).spd+R(0,TUNE.combat.initRollMax)}))
  .sort((a,b)=>b.init-a.init).map(x=>x.u.uid);
 C.queue=[...C.order]; recRolled(C);
 updateHUD(); await gsleep(TUNE.ms.roundBanner);
 advanceQueue(); }
async function advanceQueue(){ const C=EXP.combat; if(!C)return;
 if(checkCombatEnd())return;
 for(let u=turnNext(C);u;u=turnNext(C)){ const id=u.uid;
  const again=C.extra===id; C.extra=null; // a borrowed turn: bleed and blight do not tick twice
  C.activeUid=id; C.provUsed=false; C.selSkill=null; scene().selTargetUid=null;
  // step forward highlight
  layoutCombat();
  snapshotCombat([id,...C.queue],again); save(); recTurn(u); // reload resumes this exact turn
  updateHUD();
  // DoT ticks animate
  let died=false;
  for(const kind of ['bleed','blight']){ const d=u.dots[kind]; if(!d||again)continue;
   clog(Tx(kind==='bleed'?'{who} suffers {dmg} bleed damage.':'{who} suffers {dmg} blight damage.',{...unitT(u),dmg:d.dmg}));
   if(kind==='bleed'){SFX.bleed(panAt(u.x));burst(u.x,cy(u),22,'158,16,20',170,.8,3.2,520,'blood');
    fxStain('blood',u.x,u.y+12,UH(u)*.2);}
   else{SFX.blight(panAt(u.x));motes(u.x,cy(u),14,'150,230,100');burst(u.x,cy(u),9,'104,160,62',50,1.1,17,-40,'smoke');
    fxAura('poison',u,1,.6);}
   floater(u.x,fy(u,55),d.dmg+' '+(kind==='bleed'?Tx('BLEED'):Tx('BLIGHT')),
    kind==='bleed'?'#ff6a5c':'#9fe86a',30);
   u.flash=1; u.recoil=(u.side==='hero'?-1:1)*12;
   await damageUnit(u,d.dmg,{dot:true,cause:Tx(kind==='bleed'?'Claimed by bleed.':'Claimed by blight.')});
   d.rounds--; if(d.rounds<=0)delete u.dots[kind];
   updateHUD(); await gsleep(TUNE.ms.dotTick); await msgHold();
   if(checkCombatEnd())return;
   if(u.dead){died=true;break;} }
  if(died)continue;
  if(u.stun){ u.stun=false;u.dazed=TUNE.combat.dazedRounds;
   floater(u.x,fy(u,60),Tx('STUNNED'),'#ffe9a8',30); SFX.stun(panAt(u.x));
   clog(Tx('{who} is stunned and loses the turn.',unitT(u)));
   updateHUD(); await gsleep(TUNE.ms.stunSkip); continue; }
  if(u.side==='hero'){
   const aff=byKey(AFFLICTIONS,u.hero.affliction);
   if(aff&&fate('refuse',u,()=>Math.random()<aff.refuse)){
    showEvent(Tx('{h} refuses to act',heroT(u.hero)),'“'+pick(aff.barks)+'”',{icon:'stop',bad:true,ms:TUNE.ms.refuseHold});
    clog(Tx('{who} ({aff}) refuses to act!',{...unitT(u),aff:aff.n}));
    if(aff.key==='Abusive')C.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,TUNE.stress.abusiveRefuse);});
    SFX.stress(); updateHUD(); await msgHold(); continue; }
   if(C.omen)C.omen.acts++; // this hero may answer the shadow
   C.phase='player'; save(); SFX.turn(panAt(u.x));
   srSay(Tx('{x}’s turn',{x:u.name})); // on screen the gold frame and ring say it
   updateHUD(); if(replaying())replayHero(u); else turnTips(u); return;
  } else {
   C.phase='anim'; updateHUD(); await gsleep(280);
   enemyAct(u); return; } }
 nextRound(); }
/** Whose turn it is now: the next one alive in the queue (a replay follows what is written); null = the round is over. */
function turnNext(C){ if(replaying())return replayNext(C);
 while(C.queue.length){ omenFair(C); const u=unitByUid(C.queue.shift()); if(u&&!u.dead)return u; }
 return null; }
async function endTurn(){ const C=EXP.combat; if(!C)return;
 C.phase='anim'; await msgHold(); if(!EXP||EXP.combat!==C)return; // Death's Door is read before anyone else acts
 C.activeUid=null; C.threat=null; updateHUD();
 await flushResolves(); if(!EXP.combat)return;
 if(checkCombatEnd())return;
 advanceQueue(); }
async function enemyAct(u){ const C=EXP.combat; if(!C||u.dead){endTurn();return;}
 if(replaying()&&RP.act.p){endTurn();return;} // it only suffers (skill-show.js)
 if(omenTurn(u))return; // it casts a shadow, or strikes with the attack it announced (combat-foes.js)
 const skill=nextSkillOf(u);
 if(!skill&&foeWeakBlow(u))return;
 if(!skill){ const r0=rankOf(u),rank=r0+1,froms=skillsOf(u).flatMap(sk=>sk.from);
  shiftUnit(u,froms.length&&rank<Math.min(...froms)?1:-1);
  const moved=rankOf(u)!==r0; // a lone foe or one at the end of its row cannot shift
  const said=Tx(moved?'{who} scrabbles into position, out of place.':'{who} finds no opening and falls back on its guard.',unitT(u));
  clog(said); msgLine(said);
  updateHUD(); await gsleep(620); endTurn(); return; }
 // telegraph: name the kind of threat before it lands
 const intent=intentOf(u); u._intent=intent; // cached for the render loop (it must not call intentOf mid-action)
 // the target is chosen BEFORE the lean (same RNG draws, same order) so the
 // stage can mark who is threatened while the enemy winds up
 let targets=validTargets(u,skill);
 let saved=null;
 if(skill.to!=='allA'&&skill.to!=='allE'){ const f=foeTarget(targets,u,skill); targets=[f.t]; saved=f.guarded; }
 C.threat=targets.filter(t=>t.side==='hero').map(t=>t.uid);
 msgLine(attackText(u,skill,targets,saved)); if(saved)sayOver(targets[0],Tx('STEPS IN'),'#ffd76a',25);
 u.lean=PORTRAIT?0:.05; updateHUD(); await gsleep(360); u.lean=0;
 if(u.dead||!EXP.combat){ C.threat=null; return; }
 u.nextSkill=null; u.lastSkill=skill.key; executeSkill(u,skill,targets); }
/** The panel's line for an enemy's action: who, whom and what else it may do. */
function attackText(u,skill,targets,saved){ const fx=skill.fx||{},all=skill.to==='allE',t=targets[0];
 const p={who:`<b class="foe">${esc(u.name)}</b>`,skill:skill.n,
  target:t?`<b>${t.hero?esc(t.name.split(' ')[0]):esc(t.name)}</b>`:''};
 if(!t||t.side!=='hero')return Tx('{who} uses {skill}',p);
 if(saved)return Tx('{who} attacks {ally}, but {target} steps in',{...p,ally:`<b>${esc(saved.name.split(' ')[0])}</b>`});
 const may=fx.bleed?Tx('may bleed'):fx.blight?Tx('may blight'):fx.stun?Tx('may stun'):skill.stress?Tx('frays nerves')
  :fx.pull||fx.push?Tx('may drag'):fx.mark?Tx('may mark'):'';
 if(all)return may?Tx('{who} attacks everyone, {may}',{...p,may}):Tx('{who} attacks everyone',p);
 return may?Tx('{who} attacks {target}, {may}',{...p,may}):Tx('{who} attacks {target}',p); }
function checkCombatEnd(){ const C=EXP.combat; if(!C)return true; if(replaying()&&replayMore())return false;
 if(C.enemies.filter(u=>!u.dead).length===0){combatVictory();return true;}
 if(C.heroes.filter(u=>!u.dead).length===0){combatWipe();return true;}
 return false; }
async function combatVictory(){ const C=EXP.combat,s=scene(),exp=EXP;
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 await flushResolves(); await settleBreaks(); if(EXP!==exp||EXP.combat!==C)return; // a bleed can end the fight before endTurn does this
 if(replaying())return replayDone(); recEnd('won');
 const wasRoadAmbush=!!C.roadAmbush;
 const room=EXP.map.rooms[C.roomId]; if(!wasRoadAmbush){ room.cleared=true; huntWin(room);
  if(room.owed){ room.owed=false; EXP.explored++; } } // entered, but not explored while its foes stood
 EXP.wins=(EXP.wins||0)+1; // XP on a flare or retreat counts these
 syncHeroesFromCombat();
 C.activeUid=null; C.selSkill=null; C.threat=null; s.selTargetUid=null; // nobody's turn any more: rings and frames go
 guideReset(); SFX.win(); const won=partyWins(); // a tip about fighting is stale now, and would hide the spoils
 partyHeroes().forEach(h=>h.stress=Math.max(0,h.stress-TUNE.expedition.victoryStressHeal));
 updateHUD(); await gsleep(TUNE.ms.winSpoils);
 const heart=supBeaten(C);
 const lesson=fightLesson(wasRoadAmbush?{type:'battle',threat:2,depth:EXP.foeDepth!=null?EXP.foeDepth:EXP.depth}:room);
 EXP.winXp=(EXP.winXp||0)+TUNE.expedition.xpPerWin*lesson; // XP on return: an easy fight for this party teaches little
 victorySpoils(room,wasRoadAmbush,lesson,heart); updateHUD();
 await won;
 const wasBoss=!wasRoadAmbush&&room.type==='boss'; if(wasBoss)EXP.objectiveDone=true; // saved: closing the game now loses nothing
 const held=wasBoss&&heroOf(mission()),freed=held?freedHero(held):null;
 leaveFight(); EXP.combat=null; EXP.combatState=null; s.doorOff=0; s.facing=1; s.transit=null;
 save(); s.busy=true; stageAhead(); updateHUD(); await (freed?freePrisoner(freed):walkIn());
 s.busy=false; if(EXP!==exp)return; if(wasBoss)return finishExpedition(true); updateHUD();
 if(wasRoadAmbush&&EXP.roadLeg){ await resumeExteriorLeg(); return; }
 checkObjective(true);
 if(!EXP.objectiveDone)hint(walkOnHint()); }
/** Everything a won fight gives, rolled together and shown as one total. */
function victorySpoils(room,ambush,lesson,heart=''){
 let msg=gainLoot('loot',0,'fight');
 if(!ambush&&isExterior()&&room.threat===3)msg+=sureHeirlooms(TUNE.exterior.paths.hardHeirlooms);
 const more=!ambush&&isExterior()?TUNE.exterior.threat.bonusLoot[(room.threat||2)-1]+(heart?TUNE.superior.loot:0):0;
 for(let k=0;k<more;k++)msg+=' '+gainLoot('lootSmall',0,'fight');
 if(lesson<.5)msg+=` ${Tx('(an easy fight for this party: it taught them little)')}`;
 if(Math.random()<TUNE.expedition.victoryHeirloomChance*(EXP.locScale?TUNE.locations.heirloomMult:1))msg+=' '+gainLoot('heirloom',0);
 if(Math.random()<TUNE.expedition.victoryTrinketChance)msg+=' '+gainLoot('trinket',0);
 if(mission().objective==='gather'&&Math.random()<TUNE.expedition.victoryRelicChance){ gainRelic();
  msg+=` ${Tx('A relic pried from cold fingers.')}`; }
 if(heart)msg+=' '+heart;
 expLog(Tx('Victory. Spoils: {msg}',{msg})); const bet=wagerWin(ambush||!isExterior()?0:room.threat||2);
 showGain(bet?Tx('Victory, and the wager is won'):ambush?Tx('Road cleared'):Tx('Victory'),gainTake(),{story:heart}); }
async function combatWipe(){ const C=EXP.combat,s=scene();
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 showEvent(Tx('The party is lost'),'',{icon:'skull',bad:true}); SFX.death();
 await tween(1600,e=>{s.dark=e*.88;});
 if(replaying())return replayDone(); recEnd('lost');
 EXP.combat=null; EXP.combatState=null; s.dark=0;
 finishExpedition(false); }
