/* The Hollow Estate · js/combat-actions.js
   Combat player actions: select a skill, unit info, provisions, move, pass, flee.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function selectSkill(i){ const C=EXP.combat,u=activeUnit(),s=scene();
 if(!u||C.phase!=='player')return;
 const sk=skillsOf(u)[i]; if(!sk)return;
 const reason=skillDisabledReason(u,sk);
 // said over the stage, not in the strip: Back, Fwd and Pass, often the way out, stay in reach
 if(reason){ C.selSkill=null; C.hoverSkill=null; s.selTargetUid=null; s.hoverUid=null; SFX.miss(); updateHUD(); msgNote(reason); return; }
 SFX.click(); tipDone();
 C.selSkill=C.selSkill===i?null:i; s.hoverUid=null;
 if(C.selSkill!=null){ const tg=validTargets(u,sk);
  const pref=sk.to==='ally'?[...tg].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0]:tg[0];
  s.selTargetUid=pref?pref.uid:null; } else s.selTargetUid=null;
 if(C.selSkill!=null&&skillRole(sk)!=='sup')tut('preview',
   Tx('The strip below foretells the blow. Tap a glowing target to strike.'),'pick');
 updateHUD(); }
function unitInfo(u){ const st=unitStats(u);
 const sts=[],omen=omenNote(u);
 if(u.dd)sts.push(`☠ ${Tx('DEATH’S DOOR — next damage may kill; heal to save')}`);
 if(u.dots.bleed)sts.push(`● ${Tx('Bleed {dmg}/round',{dmg:u.dots.bleed.dmg})} · ${
   Txn(u.dots.bleed.rounds,'{n} round left','{n} rounds left')}`);
 if(u.dots.blight)sts.push(`☣ ${Tx('Blight {dmg}/round',{dmg:u.dots.blight.dmg})} · ${
   Txn(u.dots.blight.rounds,'{n} round left','{n} rounds left')}`);
 if(u.stun)sts.push(`★ ${Tx('Stunned — loses the next turn')}`);
 else if(u.dazed>0)sts.push(`☆ ${Txn(u.dazed,'Dazed: cannot be stunned for {n} round','Dazed: cannot be stunned for {n} rounds')}`);
 if(u.mark>0)sts.push(`◎ ${Txn(u.mark,'Marked for {n} round','Marked for {n} rounds')} · ${
   Tx('+{pct}% damage taken',{pct:Math.round((TUNE.combat.markMult-1)*100)})}`);
 const g=guardOf(u);
 if(g)sts.push(Txn(u.guard.r,'Guarded by {g} for {n} round','Guarded by {g} for {n} rounds',{g:esc(g.name.split(' ')[0])}));
 if(u.taunt>0)sts.push(`‼ ${Txn(u.taunt,'Draws the foes’ blows for {n} round','Draws the foes’ blows for {n} rounds')}`);
 if(u.block>0)sts.push(`½ ${Txn(u.block,'The next blow is halved','The next {n} blows are halved')}`);
 if(u.ward>0)sts.push(`∞ ${Txn(u.ward,'Cannot be killed for {n} round','Cannot be killed for {n} rounds')}`);
 if(u.riposte)sts.push(`⚔ ${Txn(u.riposte.r,'Strikes back for {n} round','Strikes back for {n} rounds')}`);
 u.buffs.forEach(b=>sts.push(Txn(roundsLeft(u,b),'{x} for {n} round','{x} for {n} rounds',
  {x:Object.entries(b.mod).map(([k,v])=>`${v>0?'▲':'▼'} ${modWords(k,v)}`).join(' ')})));
 if(u.side==='hero'&&u.hero.affliction){const a=byKey(AFFLICTIONS,u.hero.affliction);
  sts.push('✶ '+moodName(u.hero.affliction)+(a?' — '+a.d:''));}
 if(u.side==='hero'&&u.hero.virtue){const a=byKey(VIRTUES,u.hero.virtue);
  sts.push('✦ '+moodName(u.hero.virtue)+(a?' — '+a.d:''));}
 // the card of a figure: as tall as its words, the news first (css .who)
 const foe=u.side==='enemy',hit=hitRange(st),gloss=foe&&ENEMIES[u.key].gloss,p=(cls,t)=>t?`<p class="${cls}">${t}</p>`:'';
 const ways=!foe?'':plainIntent(u)?Tx('Intent: <b>{label}</b>',{label:intentVeil(intentOf(u)).label}):omen?'':foeHabit(u);
 setPreview(`<div class="who">${p('who-h',`<b>${esc(u.name)}</b> ${foe?'':`${CLASSES[u.hero.cls].name} · ${
   Tx('Level {level}',{level:shownLevel(u.hero)})} · `}${Tx('Rank {rankOf}',{rankOf:rankOf(u)+1})}${gloss?` · <i>${gloss}</i>`:''}`)}${
   p('who-a red',omen)}${p('who-a gold',u.sup?supWords():'')}${p('who-a gold',u.open?Tx('Open: the next hit is a sure critical.'):'')}${p('',sts.join(' · '))}${p('',ways)}${
   p('who-s',`${Tx('HP <b>{x}/{maxHp}</b>{x2}',{x:Math.max(0,Math.round(u.hp)),maxHp:u.maxHp,x2:foe?'':` · ${
    Tx('Stress <b>{x}/200</b>',{x:Math.round(u.hero.stress)})}`})} · ${
    Tx('Damage {x}–{x2}',{x:hit[0],x2:hit[1]})} · ${Tx('Dodge {dodge}',{dodge:st.dodge})} · ${
    Tx('Protection {prot}%',{prot:st.prot})}`)}</div>
  ${uiBtn({label:Tx('Close'),act:'setPreview',a1:''})}`); }
/** What a bandage or antivenom heals this hero now: a share of their max HP, never more than is missing; nobody's healing bonus counts. */
function cureHeal(u){ return Math.min(u.maxHp-u.hp,Math.max(1,Math.round(u.maxHp*TUNE.combat.cureHeal))); }
/** What it would do for this hero, in words: only what they have is stopped, only what is missing is healed. */
function cureWords(u,kind){ const hp=cureHeal(u),bleed=kind==='bandage';
 if(!u.dots[bleed?'bleed':'blight'])return Tx('Heals {hp} HP',{hp});
 if(hp<=0)return bleed?Tx('Stops bleeding'):Tx('Stops blight');
 return bleed?Tx('Stops bleeding and heals {hp} HP',{hp}):Tx('Stops blight and heals {hp} HP',{hp}); }
/** The items that would help this hero right now, as [key, name, effect]; one per turn. The rest is only listed, behind the Bag.
 *  Antivenom also heals a little, so it stands in for a bandage when none is left.
 *  Oil feeds the lantern anywhere (TUNE.torch.oilOnRoad). */
function combatProvs(u,C){ if(C.provUsed)return [];
 const P=EXP.prov,hurt=u.hp<u.maxHp,out=[];
 if(P.bandage>0&&(hurt||u.dots.bleed))out.push(['bandage',Tx('Bandage'),cureWords(u,'bandage')]);
 if(P.antivenom>0&&(u.dots.blight||(hurt&&!(P.bandage>0))))out.push(['antivenom',Tx('Antivenom'),cureWords(u,'antivenom')]);
 if(P.oil>0&&(!isExterior()||TUNE.torch.oilOnRoad)&&EXP.torch<100)out.push(['oil',Tx('Oil'),
   Tx('Restores {torch} light',{torch:Math.min(TUNE.torch.oilGain,100-Math.round(EXP.torch))})]);
 return out; }
/** Use one item from the belt: free, once per turn, and only if it would help (combatProvs). */
function combatProv(kind){ const C=EXP&&EXP.combat,u=C&&activeUnit();
 if(!u||u.side!=='hero'||C.phase!=='player'||!combatProvs(u,C).some(([k])=>k===kind))return;
 const kb=!!document.activeElement&&!!document.activeElement.closest('#action-bar');
 C.provUsed=true; recDeed('i',kind); if(kind!=='oil')EXP.prov[kind]--; // pourOil takes its own
 if(kind==='bandage'||kind==='antivenom'){ const bleed=kind==='bandage'; delete u.dots[bleed?'bleed':'blight'];
  const a=healUnit(u,cureHeal(u)); if(a>0)floater(u.x,fy(u,40),Tx('+{a} HP',{a}),'#8affb0',26);
  motes(u.x,cy(u),16,bleed?'140,255,170':'180,255,140'); }
 if(kind==='oil'){const gain=pourOil();
  floater(u.x,fy(u,64),Tx('+{gain} light',{gain}),'#ffd76a',28);motes(u.x,cy(u),26,'255,190,90');}
 if(kind==='oil')SFX.flame(-.2); else SFX[kind==='bandage'?'cloth':'drink'](panAt(u.x)); updateHUD();
 const b=kb&&$('.skill-card:not(.dis)'); if(b)b.focus({preventScroll:true}); } // the pouch is gone: keep the keyboard in the dock
async function moveActive(dir){ const C=EXP.combat,u=activeUnit();
 if(!u||C.phase!=='player')return;
 const arr=C.heroes,i=arr.indexOf(u),j=i+dir;
 if(j<0||j>=arr.length){ SFX.deny(); toast(j<0?Tx('Already at the front of the line'):Tx('Already at the back of the line')); return; }
 recDeed('m',dir); tipDone(true); [arr[i],arr[j]]=[arr[j],arr[i]]; layoutCombat();
 clog(Tx('{who} repositions to rank {x}.',{...unitT(u),x:(j+1)}));
 C.phase='anim'; C.selSkill=null; SFX.step(true); updateHUD();
 await gsleep(620); endTurn(); }
async function passTurn(){ const u=activeUnit(); if(!u||EXP.combat.phase!=='player')return;
 recDeed('p',1); tipDone(true);
 clog(Tx('{who} holds position, breathing hard.',unitT(u)));
 const sh=Math.min(u.hero.stress,TUNE.combat.passStressHeal); u.hero.stress-=sh; if(sh)SFX.calm(panAt(u.x)); else SFX.click();
 if(sh)floater(u.x,fy(u,40),Tx('−{sh} stress',{sh}),'#bfe3ff',22);
 EXP.combat.phase='anim'; EXP.combat.selSkill=null; updateHUD();
 await gsleep(480); endTurn(); }
/** Gold a flight leaves behind: fleeGoldDrop of what is carried, at least fleeGoldMin, never more than is carried. */
function fleeGoldLoss(gold){ const T=TUNE.exterior,have=Math.max(0,Math.round(gold));
 return Math.min(have,Math.max(T.fleeGoldMin,Math.round(gold*T.fleeGoldDrop))); }
/** What a flight costs besides stress, the same on the road and off it (fleeGoldLoss, TUNE.exterior.fleeTorch): applied now;
 *  returns the message suffix. */
function fleeCost(){ const T=TUNE.exterior,g=fleeGoldLoss(EXP.gold),l=Math.min(Math.round(EXP.torch),T.fleeTorch);
 EXP.gold-=g; EXP.torch=clamp(EXP.torch-l,0,100);
 return g||l?` ${Tx('Dropped {x} on the run.',{x:listAnd([g?gFmt(g):'',l?Tx('{l} light',{l}):''].filter(Boolean))})}`:''; }
/** The room the party falls back to from fight C: the one it came from (on the road the last signpost); null: there is none. */
function fleeBack(C){ const r=EXP.map.rooms[C.roomId]; if(isExterior())return r.parent>=0?r.parent:null;
 return EXP.map.adj[r.id].includes(EXP.prevRoom)?EXP.prevRoom:null; }
/** One text of three: on the road, up the summit, in a building. */
function byPlace(road,summit,house){ return isExterior()?road:place().narr==='summit'?summit:house; }
/** A boss (a house's master, the captors) cannot be fled from: the door shuts behind the party. */
function isBossFight(){ const C=EXP&&EXP.combat,r=C&&EXP.map.rooms[C.roomId]; return !!(r&&r.type==='boss'); }
/** Flee button tooltip: chance and what a flight costs here. */
function fleeTip(){ const T=TUNE.exterior,B=TUNE.combat,pct=v=>Math.round(v*100);
 if(isBossFight())return Tx('No escape: there is no fleeing from this fight');
 return [Tx('Try to flee: {pct}% chance',{pct:pct(B.fleeChance)}),
  byPlace(Tx('fall back to the last crossroads'),Tx('fall back to the clearing you came from'),Tx('fall back to the room you came from')),
  Tx('drop {pct}% of carried gold (at least {fleeGoldMin}g) and {fleeTorch} light',
   {pct:pct(T.fleeGoldDrop),fleeGoldMin:T.fleeGoldMin,fleeTorch:T.fleeTorch}),
  Tx('+{fleeStressOk} stress each',{fleeStressOk:stressRoad(B.fleeStressOk)}),
  EXP.combat.roadAmbush?Tx('these foes do not follow'):Tx('the foes hold their ground and heal {pct}% of their HP',{pct:pct(B.fledHeal)}),
  Tx('a failed try costs the turn and +{fleeStressFail} stress',{fleeStressFail:stressRoad(B.fleeStressFail)})].join(' · '); }
/** A flight always costs something, so the Flee button asks first and names it. */
function askFlee(){ const C=EXP&&EXP.combat; if(!C||C.phase!=='player')return;
 if(isBossFight()){ SFX.deny(); msgNote(Tx('The way back is cut off. No fleeing from this one.')); return; }
 const T=TUNE.exterior,B=TUNE.combat,pct=v=>Math.round(v*100),p={pct:pct(B.fleeChance)}; SFX.click();
 confirmModal([byPlace(Tx('Flee? {pct}% chance. On success you fall back to the last crossroads.',p),
   Tx('Flee? {pct}% chance. On success you fall back to the clearing you came from.',p),
   Tx('Flee? {pct}% chance. On success you fall back to the room you came from.',p)),
  Tx('You drop {pct2}% of carried gold (at least {fleeGoldMin}g) and {fleeTorch} light, and every hero takes +{stress} stress.',
   {pct2:pct(T.fleeGoldDrop),fleeGoldMin:T.fleeGoldMin,fleeTorch:T.fleeTorch,stress:stressRoad(B.fleeStressOk)}),
  C.roadAmbush?'':Tx('The foes hold their ground and heal {pct}% of their HP.',{pct:pct(B.fledHeal)}),
  Tx('A failed try costs the turn and +{stress} stress.',{stress:stressRoad(B.fleeStressFail)})].filter(Boolean).join(' '),fleeCombat,Tx('Flee')); }
async function fleeCombat(){ const C=EXP.combat,s=scene(),exp=EXP;
 if(!C||C.phase!=='player'||isBossFight())return;
 C.phase='anim'; C.selSkill=null; hint(''); updateHUD(); recDeed('x',1);
 if(fate('flee',null,()=>Math.random()<TUNE.combat.fleeChance)){
  const wasRoad=!!C.roadAmbush,ext=isExterior(),lost=fleeCost(); // never free: gold and light are left behind
  const head=wasRoad?Tx('You break back toward the crossroads!'):Tx('You fall back from the foes!');
  guideReset(); showEvent(Tx('Flight'),head+lost,{icon:'flee'}); wagerFail(); // a tip about fighting is stale now
  EXP.combat.heroes.forEach(u=>applyStress(u,TUNE.combat.fleeStressOk)); await flushResolves(); if(EXP!==exp)return;
  SFX.run(-.4); await partyFlees(); if(EXP!==exp)return;
  if(replaying())return replayDone(); recEnd('fled');
  if(wasRoad){
   if(EXP.roadLeg){ EXP.room=EXP.roadLeg.from; forgetAmbush(EXP.map,EXP.map.rooms[EXP.roadLeg.to].depth||0); }
   EXP.roadLeg=null; s.extRoadObj=null; s.extCurve=0;
  }else{
   const room=EXP.map.rooms[C.roomId];
   room.fled=C.enemies.filter(u=>!u.dead).map(u=>({key:u.key,hp:Math.max(1,Math.round(u.hp)),sup:!!u.sup}));
   // the foes hold their ground, on the road and off it: a flight falls back to where the party came from, never past them
   const back=fleeBack(C); if(back!=null){ if(ext)fallBackToSignpost(back); else fallBackToRoom(back); }
  }
  syncHeroesFromCombat(); EXP.combat=null; EXP.combatState=null;
  s.suppressAuto=ext?-1:EXP.room; s.doorOff=0; s.transit=null;
  s.busy=true; stageAhead(); updateHUD(); await flightEnds(C.roomId); s.busy=false; if(EXP!==exp)return;
  save(); updateHUD(); hint(walkOnHint()); }
 else { const n=Math.max(...C.heroes.map(u=>applyStress(u,TUNE.combat.fleeStressFail))); SFX.stress();
  showEvent(Tx('No escape'),Tx('Turn lost, +{n} stress for all.',{n}),{icon:'flee',bad:true,ms:TUNE.ms.refuseHold});
  updateHUD(); await gsleep(TUNE.ms.fleeFail); endTurn(); } }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({askFlee, combatProv, fleeCombat, moveActive, passTurn, selectSkill});
