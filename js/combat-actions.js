/* The Hollow Estate · js/combat-actions.js
   Combat player actions: select a skill, unit info, provisions, move, pass, flee.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function selectSkill(i){ const C=EXP.combat,u=activeUnit(),s=scene();
 if(!u||C.phase!=='player')return;
 const sk=skillsOf(u)[i]; if(!sk)return;
 const reason=skillDisabledReason(u,sk);
 if(reason){ C.selSkill=null; C.hoverSkill=null; s.selTargetUid=null; s.hoverUid=null;
  SFX.miss(); updateHUD(); srSay(reason);
  setPreview(`<span class="pv-name">${sk.n}</span><span class="pv-line" style="color:#ffab9e">${reason}</span>
   ${uiBtn({label:Tx('Close'),act:'closePreview',flat:true})}`);
  return; }
 SFX.click(); tipDone();
 C.selSkill=C.selSkill===i?null:i; s.hoverUid=null;
 if(C.selSkill!=null){ const tg=validTargets(u,sk);
  const pref=sk.to==='ally'?[...tg].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0]:tg[0];
  s.selTargetUid=pref?pref.uid:null; } else s.selTargetUid=null;
 if(C.selSkill!=null)tut('preview',
   Tx('The strip below foretells the blow. Tap a glowing target to strike.'),'pick');
 updateHUD(); }
function unitInfo(u){ const st=unitStats(u);
 const sts=[],omen=omenNote(u);
 if(u.dd)sts.push(`☠ ${Tx('DEATH’S DOOR — next damage may kill; heal to save')}`);
 if(u.dots.bleed)sts.push(`● ${Tx('Bleed {dmg}/round',{dmg:u.dots.bleed.dmg})} · ${
   Tx('{rounds} rounds left',{rounds:u.dots.bleed.rounds})}`);
 if(u.dots.blight)sts.push(`☣ ${Tx('Blight {dmg}/round',{dmg:u.dots.blight.dmg})} · ${
   Tx('{rounds} rounds left',{rounds:u.dots.blight.rounds})}`);
 if(u.stun)sts.push(`★ ${Tx('Stunned — loses the next turn')}`);
 else if(u.dazed>0)sts.push(`☆ ${Txn(u.dazed,'Dazed: cannot be stunned for {n} round','Dazed: cannot be stunned for {n} rounds')}`);
 if(u.mark>0)sts.push(`◎ ${Tx('Marked {mark} rounds',{mark:u.mark})} · ${
   Tx('+{pct}% damage taken',{pct:Math.round((TUNE.combat.markMult-1)*100)})}`);
 const g=guardOf(u);
 if(g)sts.push(Txn(u.guard.r,'Guarded by {g} for {n} round','Guarded by {g} for {n} rounds',{g:esc(g.name.split(' ')[0])}));
 if(u.taunt>0)sts.push(`‼ ${Txn(u.taunt,'Draws the foes’ blows for {n} round','Draws the foes’ blows for {n} rounds')}`);
 if(u.block>0)sts.push(`½ ${Txn(u.block,'The next blow is halved','The next {n} blows are halved')}`);
 if(u.ward>0)sts.push(`∞ ${Txn(u.ward,'Cannot be killed for {n} round','Cannot be killed for {n} rounds')}`);
 if(u.riposte)sts.push(`⚔ ${Txn(u.riposte.r,'Strikes back for {n} round','Strikes back for {n} rounds')}`);
 u.buffs.forEach(b=>sts.push(`${Object.entries(b.mod).map(([k,v])=>`${v>0?'▲':'▼'} ${v>0?'+':''}${v} ${statName(k).toUpperCase()}`).join(' ')} · ${
   Tx('{rounds} rounds',{rounds:b.rounds})}`));
 if(u.side==='hero'&&u.hero.affliction){const a=byKey(AFFLICTIONS,u.hero.affliction);
  sts.push('✶ '+moodName(u.hero.affliction)+(a?' — '+a.d:''));}
 if(u.side==='hero'&&u.hero.virtue){const a=byKey(VIRTUES,u.hero.virtue);
  sts.push('✦ '+moodName(u.hero.virtue)+(a?' — '+a.d:''));}
 // the card of a figure: as tall as its words, the news first (css .who)
 const foe=u.side==='enemy',hit=hitRange(st),gloss=foe&&ENEMIES[u.key].gloss,p=(cls,t)=>t?`<p class="${cls}">${t}</p>`:'';
 const ways=!foe?'':plainIntent(u)?Tx('Intent: <b>{label}</b>',{label:intentVeil(intentOf(u)).label}):omen?'':foeHabit(u);
 setPreview(`<div class="who">${p('who-h',`<b>${esc(u.name)}</b> ${foe?'':`${CLASSES[u.hero.cls].name} · ${
   Tx('Level {level}',{level:shownLevel(u.hero)})} · `}${Tx('Rank {rankOf}',{rankOf:rankOf(u)+1})}${gloss?` · <i>${gloss}</i>`:''}`)}${
   p('who-a red',omen)}${p('who-a gold',u.open?Tx('Open: the next hit is a sure critical.'):'')}${p('',sts.join(' · '))}${p('',ways)}${
   p('who-s',`${Tx('HP <b>{x}/{maxHp}</b>{x2}',{x:Math.max(0,Math.round(u.hp)),maxHp:u.maxHp,x2:foe?'':` · ${
    Tx('Stress <b>{x}/200</b>',{x:Math.round(u.hero.stress)})}`})} · ${
    Tx('DMG {x}–{x2}',{x:hit[0],x2:hit[1]})} · ${Tx('Dodge {dodge}',{dodge:st.dodge})} · ${
    Tx('PROT {prot}%',{prot:st.prot})}`)}</div>
  ${uiBtn({label:Tx('Close'),act:'setPreview',a1:'',flat:true})}`); }
/** The items that would help this hero right now, as [key, name, effect]; one per turn. The rest is only listed, behind the Bag.
 *  Antivenom also heals a little, so it stands in for a bandage when none is left.
 *  Oil feeds the lantern anywhere (TUNE.torch.oilOnRoad). */
function combatProvs(u,C){ if(C.provUsed)return [];
 const P=EXP.prov,hurt=u.hp<u.maxHp,out=[];
 if(P.bandage>0&&(hurt||u.dots.bleed))out.push(['bandage',Tx('Bandage'),Tx('Heals a little and cures bleeding')]);
 if(P.antivenom>0&&(u.dots.blight||(hurt&&!(P.bandage>0))))out.push(['antivenom',Tx('Antivenom'),Tx('Heals a little and cures blight')]);
 if(P.oil>0&&(!isExterior()||TUNE.torch.oilOnRoad)&&EXP.torch<100)out.push(['oil',Tx('Oil'),
   Tx('Restores {torch} light',{torch:Math.min(TUNE.torch.oilGain,100-Math.round(EXP.torch))})]);
 return out; }
/** Use one item from the belt: free, once per turn, and only if it would help (combatProvs). */
function combatProv(kind){ const C=EXP&&EXP.combat,u=C&&activeUnit();
 if(!u||u.side!=='hero'||C.phase!=='player'||!combatProvs(u,C).some(([k])=>k===kind))return;
 const kb=!!document.activeElement&&!!document.activeElement.closest('#action-bar');
 C.provUsed=true; if(kind!=='oil')EXP.prov[kind]--; // pourOil takes its own
 if(kind==='bandage'){delete u.dots.bleed;const a=healUnit(u,RI(2,4),u);
  floater(u.x,fy(u,40),Tx('+{a} HP',{a}),'#8affb0',26);motes(u.x,cy(u),16,'140,255,170');}
 if(kind==='antivenom'){delete u.dots.blight;const a=healUnit(u,RI(2,4),u);
  floater(u.x,fy(u,40),Tx('+{a} HP',{a}),'#8affb0',26);motes(u.x,cy(u),16,'180,255,140');}
 if(kind==='oil'){const gain=pourOil();
  floater(u.x,fy(u,64),Tx('+{gain} light',{gain}),'#ffd76a',28);motes(u.x,cy(u),26,'255,190,90');}
 if(kind==='oil')SFX.flame(-.2); else SFX[kind==='bandage'?'cloth':'drink'](panAt(u.x)); updateHUD();
 const b=kb&&$('.skill-card:not(.dis)'); if(b)b.focus({preventScroll:true}); } // the pouch is gone: keep the keyboard in the dock
async function moveActive(dir){ const C=EXP.combat,u=activeUnit();
 if(!u||C.phase!=='player')return;
 const arr=C.heroes,i=arr.indexOf(u),j=i+dir;
 if(j<0||j>=arr.length){ SFX.deny(); toast(j<0?Tx('Already at the front of the line'):Tx('Already at the back of the line')); return; }
 tipDone(true); [arr[i],arr[j]]=[arr[j],arr[i]]; layoutCombat();
 clog(Tx('{who} repositions to rank {x}.',{...unitT(u),x:(j+1)}));
 C.phase='anim'; C.selSkill=null; SFX.step(true); updateHUD();
 await gsleep(620); endTurn(); }
async function passTurn(){ const u=activeUnit(); if(!u||EXP.combat.phase!=='player')return;
 tipDone(true);
 clog(Tx('{who} holds position, breathing hard.',unitT(u)));
 const sh=Math.min(u.hero.stress,TUNE.combat.passStressHeal); u.hero.stress-=sh; if(sh)SFX.calm(panAt(u.x)); else SFX.click();
 if(sh)floater(u.x,fy(u,40),Tx('−{sh} stress',{sh}),'#bfe3ff',22);
 EXP.combat.phase='anim'; EXP.combat.selSkill=null; updateHUD();
 await gsleep(480); endTurn(); }
/** Gold a road flight leaves in the snow: fleeGoldDrop of what is carried, at least fleeGoldMin, never more than is carried. */
function fleeGoldLoss(gold){ const T=TUNE.exterior,have=Math.max(0,Math.round(gold));
 return Math.min(have,Math.max(T.fleeGoldMin,Math.round(gold*T.fleeGoldDrop))); }
/** Road flee cost (fleeGoldLoss / TUNE.exterior.fleeTorch): applied now; returns the message suffix. */
function roadFleeCost(){ const T=TUNE.exterior,g=fleeGoldLoss(EXP.gold),l=Math.min(Math.round(EXP.torch),T.fleeTorch);
 EXP.gold-=g; EXP.torch=clamp(EXP.torch-l,0,100);
 return g||l?` ${Tx('Dropped {x} in the snow.',{x:listAnd([g?g+'g':'',l?Tx('{l} light',{l}):''].filter(Boolean))})}`:''; }
/** A boss (a house's master, the captors) cannot be fled from: the door shuts behind the party. */
function isBossFight(){ const C=EXP&&EXP.combat,r=C&&EXP.map.rooms[C.roomId]; return !!(r&&r.type==='boss'); }
/** Flee button tooltip: chance and what a flight costs here. */
function fleeTip(){ const T=TUNE.exterior,pct=Math.round(TUNE.combat.fleeChance*100);
 if(isBossFight())return Tx('No escape: there is no fleeing from this fight');
 const road=isExterior()?` · ${
   Tx('fall back to the last crossroads, dropping {pct}% of carried gold (at least {fleeGoldMin}g) and {fleeTorch} light',{pct:Math.round(T.fleeGoldDrop*100),fleeGoldMin:T.fleeGoldMin,fleeTorch:T.fleeTorch})}`:'';
 return `${Tx('Try to flee: {pct}% chance',{pct})} · ${
   Tx('+{fleeStressOk} stress each{road}',{fleeStressOk:TUNE.combat.fleeStressOk,road})} · ${
   EXP.combat.roadAmbush?Tx('these foes do not follow')
    :Tx('the foes heal {pct}% of their HP',{pct:Math.round(TUNE.combat.fledHeal*100)})} · ${
   Tx('a failed try costs the turn and +{fleeStressFail} stress',{fleeStressFail:TUNE.combat.fleeStressFail})}`; }
/** A flight always costs something (on the road also gold and light), so the Flee button asks first and names it. */
function askFlee(){ const C=EXP&&EXP.combat; if(!C||C.phase!=='player')return;
 if(isBossFight()){ SFX.deny(); msgNote(Tx('The way back is cut off. No fleeing from this one.')); return; }
 const T=TUNE.exterior,B=TUNE.combat,pct=v=>Math.round(v*100); SFX.click();
 const failed=Tx('A failed try costs the turn and +{stress} stress.',{stress:B.fleeStressFail});
 if(!isExterior()){ confirmModal(`${Tx('Flee? {pct}% chance. On success you fall back, every hero takes +{stress} stress and the foes '
   +'heal {heal}% of their HP.',{pct:pct(B.fleeChance),stress:B.fleeStressOk,heal:pct(B.fledHeal)})} ${failed}`,fleeCombat); return; }
 const foes=C.roadAmbush?'':` ${Tx('The foes hold the crossroads and heal {pct}% of their HP.',{pct:pct(B.fledHeal)})}`;
 confirmModal(`${Tx('Flee? {pct}% chance. On success you fall back to the last crossroads, drop {pct2}% of carried gold (at least '
   +'{fleeGoldMin}g) and {fleeTorch} light, and every hero takes +{stress} stress.',{pct:pct(B.fleeChance),
   pct2:pct(T.fleeGoldDrop),fleeGoldMin:T.fleeGoldMin,fleeTorch:T.fleeTorch,stress:B.fleeStressOk})}${foes} ${failed}`,fleeCombat); }
async function fleeCombat(){ const C=EXP.combat,s=scene();
 if(!C||C.phase!=='player'||isBossFight())return;
 C.phase='anim'; C.selSkill=null; hint(''); updateHUD();
 if(Math.random()<TUNE.combat.fleeChance){
  const wasRoad=!!C.roadAmbush,ext=isExterior(); // ext && !wasRoad: a Foes crossroads on the road (the foes keep holding it)
  const lost=ext?roadFleeCost():''; // on the road a flight is never free: gold and light are left in the snow
  const head=wasRoad?Tx('You break back toward the crossroads!'):Tx('You fall back from the foes!');
  showEvent(Tx('Flight'),head+lost,{icon:'flee'}); wagerFail();
  EXP.combat.heroes.forEach(u=>applyStress(u,TUNE.combat.fleeStressOk)); SFX.run(-.4); await flushResolves();
  const heroes=C.heroes;
  await tween(TUNE.ms.fleeRun,e=>{heroes.forEach(u=>{ if(PORTRAIT)u.y=u.homeY+e*(VH-u.homeY)*.7; else u.x=u.homeX-e*VW*.55; u.alpha=1-e*.4;});});
  if(wasRoad){
   if(EXP.roadLeg){ EXP.room=EXP.roadLeg.from; rerollAmbush(EXP.map,EXP.map.rooms[EXP.roadLeg.to].depth||0); }
   EXP.roadLeg=null; s.extRoadObj=null; s.extCurve=0;
  }else{
   const room=EXP.map.rooms[C.roomId];
   room.fled=C.enemies.filter(u=>!u.dead).map(u=>({key:u.key,hp:Math.max(1,Math.round(u.hp))}));
   // the road: the foes keep their crossroads, so a flight falls back to the previous signpost (never past them)
   if(ext&&room.parent>=0)fallBackToSignpost(room.parent);
  }
  syncHeroesFromCombat(); EXP.combat=null; EXP.combatState=null;
  s.suppressAuto=wasRoad||ext?-1:EXP.room; s.partyOff=PORTRAIT?-140:-160; s.partyOffT=s.partyOff;
  s.doorOff=0; s.facing=1; s.enterT=.4; s.transit=null;
  s.busy=true; stageAhead(); updateHUD(); await walkIn(); s.busy=false;
  save(); updateHUD(); }
 else { const n=Math.max(...C.heroes.map(u=>applyStress(u,TUNE.combat.fleeStressFail))); SFX.stress();
  showEvent(Tx('No escape'),Tx('Turn lost, +{n} stress for all.',{n}),{icon:'flee',bad:true,ms:TUNE.ms.refuseHold});
  updateHUD(); await gsleep(TUNE.ms.fleeFail); endTurn(); } }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({askFlee, combatProv, fleeCombat, moveActive, passTurn, selectSkill});
