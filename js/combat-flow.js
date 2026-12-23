/* The Hollow Estate · js/combat-flow.js
   Combat turn flow: executeSkill, rounds, turn queue, enemy turns, victory and wipe.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
async function executeSkill(actor,skill,targets){ const C=EXP.combat,s=scene();
 if(!C||actor.dead||C.phase==='anim'&&actor.side==='hero'&&false)return;
 C.phase='anim'; C.selSkill=null; s.selTargetUid=null; hint(''); updateHUD();
 const hostile=skill.to!=='ally'&&skill.to!=='self'&&skill.to!=='allA';
 const kind=skillKind(actor,skill);
 const dir=actor.side==='hero'?1:-1;
 floater(actor.x,fy(actor,65),skill.n,actor.side==='hero'?'#ffe9b8':'#ffab9e',25);
 const flourishCol=classFlourish(actor,kind);
 // windup: lean back and crouch before striking
 actor.lean=PORTRAIT?0:-dir*.06; actor.crouch=1;
 if(kind==='support'||kind==='projectile'){ SFX.cast();
  motes(actor.x,cy(actor),20,actor.side==='hero'?'255,215,140':'190,140,255'); }
 await gsleep(TUNE.ms.windup);
 actor.lean=PORTRAIT?0:dir*.05; actor.crouch=0;
 const ast=unitStats(actor),fx=skill.fx||{};
 const live=targets.filter(t=>!t.dead);
 // no camera lean: the lunge, recoil and floaters are the motion
 await skillApproach(actor,skill,live,kind,dir,flourishCol,s);
 for(const t of live){ if(t.dead)continue;
  await skillTarget(actor,skill,t,C,s,ast,fx,hostile,dir);
 }
 if(fx.moveSelf)shiftUnit(actor,fx.moveSelf);
 if(!hostile&&!fx.heal)clog(Tx('{who} uses {skill}.',{...unitT(actor),skill:skill.n}));
 // return from lunge
 if(actor.lunging){ const x0=actor.x,y0=actor.y; actor.lunging=false;
  await tween(TUNE.ms.lungeReturn,e=>{const ov=e<.8?e:e+.06*Math.sin((e-.8)/.2*Math.PI);
   actor.x=x0+(actor.homeX-x0)*ov;
   actor.y=y0+(actor.homeY-y0)*e-Math.sin(e*Math.PI)*14;}); }
 actor.lean=0;
 updateHUD(); await gsleep(TUNE.ms.turnEnd);
 endTurn(); }
/* Resolve one target hit, miss, damage, stress and status. */
async function skillTarget(actor,skill,t,C,s,ast,fx,hostile,dir){
  const tst=unitStats(t);
  await skillSupport(actor,skill,t,fx,s);
  if(!hostile){ if(!fx.heal&&!fx.stressHeal)await gsleep(TUNE.ms.turnEnd); return; }
  C.threat=null; // the blow lands: the telegraph has done its job
  const acc=skill.acc+ast.acc;
  const hitChance=clamp(acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax);
  if(Math.random()*100>hitChance){
   const dodged=tst.dodge>=TUNE.combat.dodgeThreshold;
   t.recoil=PORTRAIT?(dodged?(Math.random()<.5?-30:30):0):dir*(dodged?52:34);
   t.lean=dodged?(PORTRAIT?.07:-dir*.08):0;
   if(dodged)burst(t.x,cy(t),14,'190,225,255',150,.5,2.6,60);
   floater(t.x,fy(t,50),dodged?Tx('DODGED'):Tx('MISS'),'#bfe3ff',dodged?32:28); SFX.miss();
   setTimeout(()=>{t.lean=0;},380/scene().speed); // check-ok: speed-scaled
   clog(Tx('{who}’s {skill} misses {target}.',{...unitT(actor),skill:skill.n,target:esc(t.name)}));
   updateHUD(); await gsleep(500); return; }
  const critChance=skill.crit+ast.crit;
  const crit=Math.random()*100<critChance;
  let dmg=0;
  if(skill.mult>0){ dmg=R(ast.dmg[0],ast.dmg[1])*skill.mult*(1+ast.dmgPct/100);
   if(t.mark>0)dmg*=TUNE.combat.markMult;
   dmg*=1-tst.prot/100;
   if(crit)dmg*=TUNE.combat.critMult;
   dmg=Math.max(1,Math.round(dmg)); }
  // impact: hit-stop, recoil, burst — and a minimal few-px jolt only
  // when the blow earns it (crit, lethal, heavy, or a boss slam);
  // ordinary hits move the victim, not the screen
  await skillImpact(actor,skill,t,tst,C,s,dir,dmg,crit);
  if(skill.stress&&t.side==='hero'&&!t.dead){ const real=applyStress(t,skillStress(skill));
   floater(t.x,fy(t,75),Tx('+{real} stress',{real}),'#d8b8ff',27); SFX.stress();
   motes(t.x,cy(t),14,'186,140,255');burst(t.x,cy(t),7,'84,56,132',60,1,18,-30,'smoke');
   clog(Tx('{who}’s nerve frays (+{real} stress).',{...unitT(t),real}));
   await gsleep(420); }
  skillStatus(skill,t,tst,fx,ast);
  if(fx.healSelf&&dmg>0){ const a=healUnit(actor,fx.healSelf,actor);
   floater(actor.x,fy(actor,55),Tx('+{a} HP',{a}),'#9fe86a',24); }
  updateHUD(); await gsleep(TUNE.ms.windup);
}
/* Lunge, projectile flight, or support bell animation. */
async function skillApproach(actor,skill,live,kind,dir,flourishCol,s){
 if(kind==='melee'&&live.length===1){ const t=live[0];
  actor.lunging=true; const x0=actor.x,y0=actor.y;
  const x1=PORTRAIT?t.x+(actor.x<t.x?-52:52):t.x-dir*clamp(L.spacing*.92,64,118);
  const y1=PORTRAIT?(actor.homeY+t.y)/2+(actor.side==='hero'?18:-18):t.y;
  SFX.whoosh();
  await tween(TUNE.ms.lunge,e=>{actor.x=x0+(x1-x0)*e;
   actor.y=y0+(y1-y0)*e-Math.sin(e*Math.PI)*(PORTRAIT?26:10);});
  (s.slashes=s.slashes||[]).push({x:t.x-dir*26,y:cy(t),t:0,dir,col:flourishCol});
  SFX.slash();
 } else if(kind==='aoe'){ actor.lunging=true; const x0=actor.x,y0=actor.y;
  SFX.whoosh();
  await tween(TUNE.ms.aoeLunge,e=>{actor.x=x0+(PORTRAIT?0:dir*clamp(L.spacing*.8,52,104))*e;
   actor.y=y0+(PORTRAIT?(actor.side==='hero'?-52:52):0)*e;});
  live.forEach(t=>{(s.slashes=s.slashes||[]).push({x:t.x-dir*26,y:cy(t),t:0,dir,col:flourishCol});});
  SFX.slash();
 } else if(kind==='projectile'&&live.length){
  for(const t of live){ if(!t.dead)await flyProjectile(actor,t,skill); }
 } else if(kind==='support'){
  (s.rings=s.rings||[]).push({x:actor.x,y:actor.y-6,t:0,col:'255,215,140'});
  SFX.bell();
 }
}
/* Apply heal, stress heal and buff effects to a target. */
async function skillSupport(actor,skill,t,fx,s){
  if(fx.heal){ const amt=healUnit(t,RI(fx.heal[0],fx.heal[1]),actor);
   floater(t.x,fy(t,50),Tx('+{amt} HP',{amt}),'#8affb0',32);
   t.glowT=1; (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,col:'140,255,170'});
   motes(t.x,cy(t),30,'140,255,170'); SFX.heal();
   clog(Tx('{who} {skill}: {target} +{amt} HP.',{...unitT(actor),skill:skill.n,target:esc(t.name),amt}));
   if(t.hero&&t.hero.affliction==='Paranoid'&&t!==actor)applyStress(t,4);
   updateHUD(); await gsleep(460); }
  if(fx.stressHeal&&t.side==='hero'){ const sh=Math.min(t.hero.stress,fx.stressHeal);
   t.hero.stress-=sh; t.glowT=Math.max(t.glowT||0,.7);
   if(sh)floater(t.x,fy(t,50),Tx('−{sh} stress',{sh}),'#bfe3ff',26);
   motes(t.x,cy(t),22,'160,220,255'); updateHUD(); await gsleep(360); }
  if(fx.buff){ t.buffs=t.buffs.filter(b=>b.src!==skill.key); t.buffs.push({mod:fx.buff,rounds:fx.rounds||2,src:skill.key});
   floater(t.x,fy(t,50),Object.entries(fx.buff).map(([k,v])=>`+${v} ${k.toUpperCase()}`).join(' '),'#ffe9b8',22);
   (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,col:'255,215,140'}); }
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
   if(crit)flash('255,200,80',t.side==='hero'?.2:.3);
   t.recoil=PORTRAIT?0:dir*(16+dmg*1.5);
   fxImpact(t,skill,PORTRAIT?(actor.x<=t.x?1:-1):dir,crit||heavy||lethal);
   if(crit)burst(t.x,cy(t),18,'255,215,106',300,.75,3.2);
   if(crit||heavy){ (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,
     col:crit?'255,215,106':'255,170,120'});
    burst(t.x,t.y-4,10,'150,138,120',90,.7,5,20,'dust'); } // dust at the feet
   if(crit)SFX.crit(); else SFX.hit();
   const dmgSize=crit?48:clamp(30+dmg*1.1,32,44);
   floater(t.x,fy(t,55),(crit?`${Tx('CRIT')} `:'')+dmg,crit?'#ffd76a':dmg>=TUNE.combat.heavyDmgAbs?'#ffb37a':'#ffffff',dmgSize);
   if(tst.prot>=30&&!crit)floater(t.x,fy(t,88),`⛨ ${Tx('armour holds')}`,'#bfe3ff',19);
   await damageUnit(t,dmg,{cause:Tx('Slain by {who}.',unitT(actor))});
   if(crit){ narrate(pickNarr(actor.side==='hero'?(isExterior()?'extCrit':'crit'):(isExterior()?'extHeroCritTaken':'heroCritTaken')),3000);
    if(actor.side==='hero')floater(actor.x,fy(actor,96),pick(BARKS.crit),'#ffe9b8',21,true);
    if(t.side==='hero'){applyStress(t,TUNE.combat.critHeroStress);
     C.heroes.forEach(x=>{if(x!==t&&!x.dead)applyStress(x,TUNE.combat.critPartyStress);});}
    else C.heroes.forEach(x=>{if(!x.dead)x.hero.stress=Math.max(0,x.hero.stress-TUNE.combat.critKillStressHeal);}); }
   clog(Tx(crit?'{who}’s {skill} CRITS {target} for {dmg}.':'{who}’s {skill} hits {target} for {dmg}.',
    {...unitT(actor),skill:skill.n,target:esc(t.name),dmg}));
   await gsleep(crit?TUNE.ms.hitStopCrit:TUNE.ms.hitStopHit); // hit-stop feel
  } else { fxImpact(t,skill,dir,false); await gsleep(380); }
}
/* Apply bleed, blight, stun, mark, debuff and pull/push. */
function skillStatus(skill,t,tst,fx,ast){ const pw=d=>Math.max(1,Math.round(d*(1+ast.dmgPct/100))); // training strengthens DoTs
  if(!t.dead){
   if(fx.bleed){ if(Math.random()*100<fx.bleed[2]-tst.bleedRes+TUNE.combat.dotBaseChance){
     t.dots.bleed={dmg:pw(fx.bleed[0]),rounds:fx.bleed[1]};
     floater(t.x,fy(t,75),Tx('BLEEDING'),'#ff6a5c',23); }
    else floater(t.x,fy(t,75),`● ${Tx('bleed resisted')}`,'#c9d4e4',19); }
   if(fx.blight){ if(Math.random()*100<fx.blight[2]-tst.blightRes+TUNE.combat.dotBaseChance){
     t.dots.blight={dmg:pw(fx.blight[0]),rounds:fx.blight[1]};
     floater(t.x,fy(t,75),Tx('BLIGHTED'),'#9fe86a',23); }
    else floater(t.x,fy(t,75),`☣ ${Tx('blight resisted')}`,'#c9d4e4',19); }
   if(fx.stun){ if(!t.stunGuard&&Math.random()*100<fx.stun-((t.side==='enemy'&&ENEMIES[t.key].stunRes)||0)){ t.stun=true;
     floater(t.x,fy(t,75),Tx('STUNNED'),'#ffe9a8',27); SFX.bell(); }
    else floater(t.x,fy(t,75),`★ ${Tx('stun resisted')}`,'#c9d4e4',19); }
   if(fx.mark){ t.mark=TUNE.combat.markRounds; floater(t.x,fy(t,75),`◎ ${Tx('MARKED')}`,'#ff9ecf',23); }
   if(fx.debuff){ t.buffs=t.buffs.filter(b=>b.src!==skill.key); t.buffs.push({mod:fx.debuff,rounds:fx.rounds||2,src:skill.key});
    floater(t.x,fy(t,75),Object.entries(fx.debuff).map(([k,v])=>`${v} ${k.toUpperCase()}`).join(' '),'#c9a7e8',21); }
   if(fx.pull){const r0=rankOf(t);shiftUnit(t,-fx.pull);if(rankOf(t)!==r0)floater(t.x,fy(t,75),Tx('DRAGGED'),'#bfe3ff',22);}
   if(fx.push){const r0=rankOf(t);shiftUnit(t,fx.push);if(rankOf(t)!==r0)floater(t.x,fy(t,75),Tx('SHOVED'),'#bfe3ff',22);}
  }
}
async function nextRound(){ const C=EXP.combat; if(!C)return;
 C.round++;
 allUnits().forEach(u=>{u.buffs=u.buffs.filter(b=>--b.rounds>0);
  if(u.mark>0)u.mark--; u.stunGuard=false;});
 if(EXP.torch<=0){C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressDark);});
  narrate(Tx('Pitch black. The dark presses on every mind.'),3600);}
 else if(EXP.torch<TUNE.torch.dim)C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressDim);});
 else if(EXP.torch<TUNE.torch.bright)C.heroes.forEach(u=>{if(!u.dead)applyStress(u,TUNE.torch.roundStressLow);});
 C.order=allUnits().filter(u=>!u.dead)
  .map(u=>({u,init:unitStats(u).spd+R(0,TUNE.combat.initRollMax)}))
  .sort((a,b)=>b.init-a.init).map(x=>x.u.uid);
 C.queue=[...C.order];
 showBanner(Tx('ROUND {round}',{round:C.round}),'',false,900);
 updateHUD(); await gsleep(TUNE.ms.roundBanner);
 advanceQueue(); }
async function advanceQueue(){ const C=EXP.combat; if(!C)return;
 if(checkCombatEnd())return;
 while(C.queue.length){ const id=C.queue.shift(),u=unitByUid(id);
  if(!u||u.dead)continue;
  C.activeUid=id; C.provUsed=false; C.selSkill=null; scene().selTargetUid=null;
  // step forward highlight
  layoutCombat();
  snapshotCombat([id,...C.queue]); save(); // reload resumes this exact turn
  updateHUD();
  // DoT ticks animate
  let died=false;
  for(const kind of ['bleed','blight']){ const d=u.dots[kind]; if(!d)continue;
   clog(Tx(kind==='bleed'?'{who} suffers {dmg} bleed damage.':'{who} suffers {dmg} blight damage.',{...unitT(u),dmg:d.dmg}));
   if(kind==='bleed'){SFX.hit();burst(u.x,cy(u),22,'158,16,20',170,.8,3.2,520,'blood');}
   else{SFX.cast();motes(u.x,cy(u),14,'150,230,100');burst(u.x,cy(u),9,'104,160,62',50,1.1,17,-40,'smoke');}
   floater(u.x,fy(u,55),d.dmg+' '+(kind==='bleed'?Tx('BLEED'):Tx('BLIGHT')),
    kind==='bleed'?'#ff6a5c':'#9fe86a',30);
   u.flash=1; u.recoil=(u.side==='hero'?-1:1)*12;
   await damageUnit(u,d.dmg,{dot:true,cause:Tx(kind==='bleed'?'Claimed by bleed.':'Claimed by blight.')});
   d.rounds--; if(d.rounds<=0)delete u.dots[kind];
   updateHUD(); await gsleep(TUNE.ms.dotTick);
   if(checkCombatEnd())return;
   if(u.dead){died=true;break;} }
  if(died)continue;
  if(u.stun){ u.stun=false;u.stunGuard=true;
   floater(u.x,fy(u,60),Tx('STUNNED'),'#ffe9a8',30); SFX.bell();
   clog(Tx('{who} is stunned and loses the turn.',unitT(u)));
   updateHUD(); await gsleep(TUNE.ms.stunSkip); continue; }
  if(u.side==='hero'){
   const aff=byKey(AFFLICTIONS,u.hero.affliction);
   if(aff&&Math.random()<aff.refuse){
    showBanner(Tx('{x} REFUSES',{x:u.name.toUpperCase()}),'“'+pick(aff.barks)+'”',true,1500);
    clog(Tx('{who} ({aff}) refuses to act!',{...unitT(u),aff:aff.n}));
    if(aff.key==='Abusive')C.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,TUNE.stress.abusiveRefuse);});
    SFX.stress(); updateHUD(); await gsleep(1150); continue; }
   C.phase='player'; save();
   showBanner(Tx('{x}’S TURN',{x:u.name.toUpperCase()}),
    `${CLASSES[u.hero.cls].name} · ${Tx('rank {x}',{x:(rankOf(u)+1)})} · ${Tx('HP {x}',{x:Math.max(0,Math.round(u.hp))})} · ${
      Tx('stress {x}',{x:Math.round(u.hero.stress)})}`,false,1250);
   hint(scene().lastAction||Tx('Choose a skill{kbd}, then tap a glowing target',{kbd:kbd('(1–4)',' ')}));
   updateHUD(); return;
  } else {
   C.phase='anim'; updateHUD(); await gsleep(280);
   enemyAct(u); return; } }
 nextRound(); }
async function endTurn(){ const C=EXP.combat; if(!C)return;
 C.activeUid=null; C.phase='anim'; C.threat=null; updateHUD();
 await flushResolves(); if(!EXP.combat)return;
 if(checkCombatEnd())return;
 advanceQueue(); }
async function enemyAct(u){ const C=EXP.combat; if(!C||u.dead){endTurn();return;}
 const skill=nextSkillOf(u);
 if(!skill){ const r0=rankOf(u),rank=r0+1,froms=skillsOf(u).flatMap(sk=>sk.from);
  shiftUnit(u,froms.length&&rank<Math.min(...froms)?1:-1);
  const moved=rankOf(u)!==r0; // a lone foe or one at the end of its row cannot shift
  floater(u.x,fy(u,50),moved?Tx('scrabbles into position'):Tx('finds no opening'),'#bfe3ff',21);
  clog(Tx(moved?'{who} scrabbles into position, out of place.':'{who} finds no opening and falls back on its guard.',unitT(u)));
  updateHUD(); setTimeout(endTurn,620/scene().speed); return; } // check-ok: already speed-scaled
 // telegraph: name the kind of threat before it lands
 const intent=intentOf(u); u._intent=intent; // cached for the render loop (it must not call intentOf mid-action)
 // the target is chosen BEFORE the lean (same RNG draws, same order) so the
 // stage can mark who is threatened while the enemy winds up
 let targets=validTargets(u,skill);
 if(skill.to!=='allA'&&skill.to!=='allE'&&targets.length>1){
  targets.sort((a,b)=>((+(b.mark>0))-(+(a.mark>0)))||(a.hp-b.hp));
  targets=[Math.random()<TUNE.combat.enemyFocusChance?targets[0]:pick(targets)]; }
 C.threat=targets.filter(t=>t.side==='hero').map(t=>t.uid);
 if(!PORTRAIT)floater(u.x,fy(u,86),intent.label,intent.col,23); // phones: the plate chip + threat ring carry it
 u.lean=PORTRAIT?0:.05; updateHUD(); await gsleep(360); u.lean=0;
 if(u.dead||!EXP.combat){ C.threat=null; return; }
 u.nextSkill=null; executeSkill(u,skill,targets); }
function checkCombatEnd(){ const C=EXP.combat; if(!C)return true;
 if(C.enemies.filter(u=>!u.dead).length===0){combatVictory();return true;}
 if(C.heroes.filter(u=>!u.dead).length===0){combatWipe();return true;}
 return false; }
async function combatVictory(){ const C=EXP.combat,s=scene(),exp=EXP; setDroneIntensity(false);
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 await flushResolves(); await settleBreaks(); if(EXP!==exp||EXP.combat!==C)return; // a bleed can end the fight before endTurn does this
 const wasRoadAmbush=!!C.roadAmbush;
 const room=EXP.map.rooms[C.roomId]; if(!wasRoadAmbush){ room.cleared=true; huntWin(room); }
 EXP.wins=(EXP.wins||0)+1; // XP on a flare or retreat counts these
 syncHeroesFromCombat();
 showBanner(wasRoadAmbush?Tx('ROAD CLEARED'):Tx('VICTORY'),
  wasRoadAmbush?Tx('The ambush breaks. The track lies open.'):(isExterior()?Tx('The crossroads is yours. For now.'):
    Tx('The room is yours. For now.')),false,2100);
 narrate(pickNarr(isExterior()?'extVictory':'victory'),4200); SFX.bell(); s.celebrate=1.8;
 C.heroes.forEach(u=>motes(u.x,cy(u),22,'255,220,150'));
 partyHeroes().forEach(h=>h.stress=Math.max(0,h.stress-TUNE.expedition.victoryStressHeal));
 updateHUD(); await gsleep(1150);
 const pay=fightPay(wasRoadAmbush?{type:'battle',threat:2,depth:EXP.foeDepth!=null?EXP.foeDepth:EXP.depth}:room);
 EXP.winXp=(EXP.winXp||0)+TUNE.expedition.xpPerWin*pay; // XP on return: an easy fight for this party teaches little
 let msg=gainLoot('loot',0,pay,'fight');
 if(!wasRoadAmbush&&isExterior())for(let k=0;k<TUNE.exterior.threat.bonusLoot[(room.threat||2)-1];k++){
  await gsleep(420);msg+=' '+gainLoot('lootSmall',0,pay,'fight');}
 if(Math.abs(pay-1)>.05)msg+=` ${Tx(pay<1?'(an easy fight for this party: gold ×{x})':'(a hard fight for this party: gold ×{x})',{x:pay.toFixed(2)})}`;
 const heirloomP=TUNE.expedition.victoryHeirloomChance*(EXP.locScale?TUNE.locations.heirloomMult:1);
 if(Math.random()<heirloomP){await gsleep(420);msg+=' '+gainLoot('heirloom');}
 if(Math.random()<TUNE.expedition.victoryTrinketChance){await gsleep(420);msg+=' '+gainLoot('trinket');}
 if(mission().objective==='gather'&&Math.random()<TUNE.expedition.victoryRelicChance){EXP.relics++;
  floater(objectX(),objTopY(16),Tx('Relic {x}/{need}',{x:Math.min(EXP.relics,mission().need),need:mission().need}),'#7fd4c9',28);
  msg+=` ${Tx('A relic pried from cold fingers.')}`;}
 clog(Tx('Victory. Spoils: {msg}',{msg}));
 await gsleep(1050);
 const wasBoss=!wasRoadAmbush&&room.type==='boss';
 EXP.combat=null; EXP.combatState=null; s.partyOff=-120; s.partyOffT=s.partyOff; s.doorOff=0; s.facing=1; s.transit=null;
 save(); s.busy=true; updateHUD(); await walkIn(); s.busy=false; if(EXP!==exp)return; updateHUD();
 if(wasRoadAmbush&&EXP.roadLeg){ await resumeExteriorLeg(); return; }
 if(wasBoss){EXP.objectiveDone=true;finishExpedition(true);return;}
 checkObjective();
 if(!EXP.objectiveDone)hint(walkOnHint()); }
async function combatWipe(){ const C=EXP.combat,s=scene(); setDroneIntensity(false);
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 showBanner(Tx('THE PARTY IS LOST'),'',true,2600); SFX.death();
 await tween(1600,e=>{s.dark=e*.88;});
 EXP.combat=null; EXP.combatState=null; s.dark=0;
 finishExpedition(false); }
