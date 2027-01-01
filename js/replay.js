/* The Hollow Estate · js/replay.js
   A recorded fight (js/record.js) played again on the real stage, opened from the Archive. It is drawn by the very code of a fight: the
   turns follow the record, chance answers from it (fate), and all of it happens to copies of G and EXP. While RP is set nothing is saved.
   Rules and traps: docs/SUBSYSTEMS.md, "Recorded fights".
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const REPLAY_SPEEDS=[1,2,4];
/** Can this record still be played? A foe, class or quest the game no longer has cannot be drawn; a missing skill can (replaySkillOf). */
function replayFits(o){ return !!o&&o.v<=REC_V&&!!o.start&&!!o.end
 &&o.start.foes.every(k=>ENEMIES[k])&&o.start.heroes.every(h=>CLASSES[h.cls])
 &&!!missionById(o.start.exp.missionId)&&o.acts.some(a=>a.r); }

/* ---- the stage, out of copies ---- */
/** The village as a replay sees it: the settings of now, the party of then. */
function replayWorld(o){ const g=JSON.parse(JSON.stringify({...(RP?RP.G:G),book:null,expedition:null})),
  S=JSON.parse(JSON.stringify(o.start));
 g.roster=S.heroes; g.graveyard=[]; g.book={weeks:{},read:[],foes:{},known:[]};
 g.roster.forEach(h=>{ h.trinkets=(h.trinkets||[]).filter(id=>TRINKETS.some(t=>t.id===id)); });
 const e=/** @type {any} */({...S.exp,log:[],loot:[],start:{},combat:null,over:false,combatState:S.st});
 return [g,e]; }
/** The heroes and units as they were at a written state. */
function replayState(st){ st.heroes.forEach(s=>{ const h=heroById(s.id); if(h)Object.assign(h,{stress:s.stress||0,affliction:s.aff||null,
  virtue:s.vir||null,resolved:!!s.done,breaking:false}); });
 EXP.torch=st.torch||0; combatFrom(JSON.parse(JSON.stringify(st)),!!st.roadAmbush); }
/** Play from round r on (0 = as the foes come). Whatever was still moving belongs to the old RP and stops for good (gsleep, tween). */
function replayFrom(r){ RP={...RP,i:0,f:[],act:null,over:false}; const o=RP.rec,s=scene(); if(!RP.mini)closeModal(); resolveQueue.length=0;
 [G,EXP]=replayWorld(o); resetSceneAfterRun(); s.speed=RP.speed*DEV_SPEED;
 Object.assign(s,{particles:[],floaters:[],projectiles:[],slashes:[],rings:[],shake:0,flash:0,hitStop:0,flight:0,winded:false,skip:false,
  hoverUid:null,selTargetUid:null,lanternAt:null,zoom:1,focusX:VW/2,
  torchBand:null,suppressAuto:EXP.room});
 roadPanelsOff(); if(RP.mini){ if(!miniMount()){ replayDrop(); return; } msgReset(); }
 else if(!$('.game-shell')){ UI.screen='expedition'; render(); }else msgReset();
 const at=r>1?o.acts.findIndex(a=>a.r===r):-1; replayState(at<0?o.start.st:o.acts[at].st); RP.i=at+1; EXP.combat.round=at<0?0:r;
 updateHUD(); gsleep(RP.show?250:at<0?900:500).then(()=>at<0?nextRound():advanceQueue()); }

/* ---- the fight asks, the record answers ---- */
/** Is anything left to play after what goes on now? (Then no side can have lost yet.) */
function replayMore(){ return !!RP.rec.acts[RP.i]; }
function replayRound(C){ const a=RP.rec.acts[RP.i]; if(!a){ replayDone(); return true; }
 RP.i++; RP.act=a; RP.f=a.f.slice(); C.round=a.r; return false; }
/** Whose turn is written next; null = the round is over. */
function replayNext(C){ for(;;){ const a=RP.rec.acts[RP.i]; if(!a||a.r)return null; RP.i++; if(C.queue.length)omenFair(C);
  const u=unitByNo(a.u),i=u?C.queue.indexOf(u.uid):-1; if(i>=0)C.queue.splice(i,1);
  if(u&&!u.dead){ RP.act=a; RP.f=a.f.slice(); return u; } RP.lost++; } }
/** The state of the round against the written one: the order is taken from there, and all of it when something has drifted
 *  (the rules have changed since). */
function replaySync(C){ const st=RP.act.st;
 if(!recSame(recState(C,[]),st)){ RP.drift++; replayState(st); C=EXP.combat; C.round=RP.act.r; }
 const uid=x=>x[0]==='h'?(C.heroes.find(u=>u.hero.id===x[1])||{uid:''}).uid:(C.enemies[x[1]]||{uid:''}).uid;
 C.order=st.order.map(uid).filter(Boolean); C.queue=st.queue.map(uid).filter(Boolean); }
/** The skill of a turn; one the game no longer has is shown as a plain blow, or as a plain aid to a friend. */
function replaySkillOf(u,a){ const sk=byKey(skillsOf(u),a.s); if(sk||a.s===WEAK_BLOW.key)return sk||null;
 const t=a.t&&unitByNo(a.t[0]); return t&&t.side===u.side?{...WEAK_BLOW,key:a.s,to:'ally',mult:0,fx:{}}:{...WEAK_BLOW,key:a.s}; }
/** What a foe is about to do (nextSkillOf): the skill of this turn, or while it waits that of its next. */
function replaySkill(u){ const now=RP.act&&RP.act.u===u.no&&EXP.combat.activeUid===u.uid,own=a=>!!a.s&&!a.s.startsWith('omen-');
 if(now)return own(RP.act)?replaySkillOf(u,RP.act):null;
 const a=RP.rec.acts.slice(RP.i).find(x=>x.u===u.no&&own(x)); return a?replaySkillOf(u,a):usableSkills(u)[0]||null; }
/** A hero's turn: the items, then the deed, each a moment after it is named. */
async function replayHero(u){ const a=RP.act,who=`<b>${esc(u.name.split(' ')[0])}</b>`;
 for(const k of a.i||[]){ EXP.combat.provUsed=false; await gsleep(450);
  for(const p in EXP.prov)EXP.prov[p]=p===k?1:0; // what was used was there, and nothing that would have been offered instead
  combatProv(k); }
 const sk=a.s?replaySkillOf(u,a):null; if(sk)msgLine(Tx('{who} uses {skill}',{who,skill:sk.n}));
 await gsleep(650); if(sk)executeSkill(u,sk,validTargets(u,sk)); else if(a.m)moveActive(a.m); else if(a.x)fleeCombat();
 else if(a.p)passTurn(); else endTurn(); }

/* ---- opening, closing, the end ---- */
/** Have the figures ready first (at most 2.5 s): a replay must not begin with a jerk. Only what the small view draws (miniAhead): the
 *  place, which Enlarge needs, is lined up once it plays (startLoop). */
function replayWarm(there,line){ let on=true; aheadBehind('rp:',there,()=>on,line);
 return new Promise(r=>{ const t0=performance.now(); (function chk(){
  if(AHEAD.q.some(j=>j.key.startsWith('rp:'))&&performance.now()-t0<2500){
  setTimeout(chk,60); return; } on=false; r(); })(); }); } // check-ok: the village is on screen, no game flow
/** Play fight n of week w. */
async function replayOpen(w,n){ if(RP||UI.screen!=='hub')return; const b=/** @type {any} */(document.activeElement); SFX.click();
 const o=await recGet(recKey(+w,+n)); if(RP||UI.screen!=='hub')return;
 if(!replayFits(o)){ SFX.deny(); toast(Tx('This page has faded: the fight cannot be shown any more.')); return; }
 if(b&&b.dataset&&b.dataset.act==='replayOpen')b.setAttribute('aria-busy','true');
 const real=G,run=()=>({rec:o,w:+w,mini:true,i:0,f:[],act:null,lost:0,drift:0,paused:false,over:false,speed:2,G:real});
 RP=run(); const there=replayWorld(o); RP=null;
 await replayWarm([...there,'expedition'],()=>miniAhead(EXP.combatState.enemies)); if(RP||UI.screen!=='hub'||G!==real)return;
 if(!miniPage(+w))return; // meanwhile the reader has turned the page
 RP=run(); replayFrom(0); }
/** From the page to the whole screen, with the place it happened in: the same round again. */
function replayBig(){ if(!replayMini()||!EXP.combat)return; const r=RP.over?0:EXP.combat.round; RP={...RP,mini:false,paused:false};
 replayFrom(r); }
/** Back to the page it was opened from. The village was never touched. */
function replayClose(){ if(!RP)return; const small=RP.mini,top=RP.top||0,show=RP.show; SFX.click(); if(!small)closeModal(); replayDrop();
 if(show)return skillShowBack(show,top);
 if(!small)render(); archiveDialog();
 const page=$('#modal-root .ros-detail'); if(page)page.scrollTop=top; }
/** The record is at its end: how it went, and once more or back. */
async function replayDone(){ if(!RP||RP.over)return; RP.over=true; const e=RP.rec.end,C=EXP.combat;
 C.phase='anim'; C.activeUid=null; C.threat=null; hint('');
 updateHUD(); if(RP.show)return;
 if(e.how==='won'){ SFX.win(); partyWins(); await gsleep(TUNE.ms.win); }
 const end={won:Tx('The foes are beaten'),fled:Tx('The party got away'),lost:Tx('The party is lost')}[e.how];
 const how=Txn(e.r,'It took {n} round.','It took {n} rounds.')+(e.fell.length?' '+Tx('Fallen: {x}.',{x:listAnd(e.fell.map(esc))}):'');
 if(RP.mini){ MSG.line={kind:'line',tone:'',ms:Infinity,html:`<p><b>${end}.</b> ${how}</p>`}; msgSync(); return; }
 modal(`${uiHead(end,{x:'replayClose'})}<p>${how}</p>
  ${uiFoot([{label:Tx('Watch again'),act:'replayStep',a1:'0'},{label:Tx('To the Archive'),act:'replayClose',tone:'primary'}])}`); }

/* ---- the bar and the keys ---- */
/** The dock of a replay: one row in place of the skills. */
function replayBarHTML(){ const p=RP.paused||RP.over,again=RP.over,cell=(art,name,act,a1,aria)=>pouchBtn({art,name,act,a1,aria});
 return `<div class="belt fight-belt rp-bar" role="group" aria-label="${Tx('Replay')}">${
  cell(barIcon('back'),Tx('Previous'),'replayStep','-1',Tx('One round back'))}${
  cell(barIcon(p?'play':'pause'),again?Tx('Again'):p?Tx('Play'):Tx('Pause'),'replayPause',null,
   again?Tx('Watch again'):p?Tx('Play'):Tx('Pause'))}${
  cell(barIcon('fwd'),Tx('Next'),'replayStep','1',Tx('Next round'))}${
  cell(`<b class="rp-x">×${RP.speed}</b>`,Tx('Speed'),'replaySpeed',null,Tx('Speed ×{n}, change it',{n:RP.speed}))}${
  RP.mini?cell(barIcon('fullscreen'),Tx('Enlarge'),'replayBig',null,Tx('Watch it on the whole screen'))
  :cell(barIcon('close'),Tx('Close'),'replayClose',null,Tx('To the Archive'))}</div>`; }
function replayPause(on){ if(!RP)return; if(RP.over){ replayStep(0); return; } RP.paused=typeof on==='boolean'?on:!RP.paused; SFX.click();
 setPreview(''); updateHUD(); }
function replaySpeed(){ if(!RP)return; RP.speed=REPLAY_SPEEDS[(REPLAY_SPEEDS.indexOf(RP.speed)+1)%REPLAY_SPEEDS.length];
 scene().speed=RP.speed*DEV_SPEED; SFX.click(); updateHUD(); }
/** One round back (-1) or on (1); 0 = from the beginning. After the last round comes the end. */
function replayStep(d){ if(!RP||!EXP.combat)return; SFX.page(); d=+d; const r=d?Math.max(0,EXP.combat.round+d):0; if(!d)RP.paused=false;
 if(d>0&&!RP.rec.acts.some(a=>a.r===r)){ RP.i=RP.rec.acts.length; RP.paused=false; RP={...RP}; replayDone(); return; }
 replayFrom(r); }
/** A tap on a figure stops the fight and tells its state, a tap beside it stops or goes on. */
function replayTap(e){ const cv=$('#game'),p=toVirtual(cv,e.clientX,e.clientY),u=EXP.combat&&pickUnit(p,allUnits());
 audio(); if(RP.over)return;
 if(!u){ replayPause(); return; } replayPause(true);
 if(RP.mini)msgNote(replayUnitText(u)); else unitInfo(u); }
/** A figure of the small view in one line. */
function replayUnitText(u){ const o={h:`<b>${esc(u.name)}</b>`,x:Math.max(0,Math.round(u.hp)),maxHp:u.maxHp};
 return u.side==='hero'?Tx('{h}: {x} of {maxHp} HP, stress {s}',{...o,s:Math.round(u.hero.stress)}):Tx('{h}: {x} of {maxHp} HP',o); }
function replayKey(e){ const step=d=>RP.show?skillShowStep(d):replayStep(d);
 const go={' ':()=>replayPause(),ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),
  Escape:()=>replayClose()}[e.key];
 if(go){ e.preventDefault(); go(); } return !!go; }
registerFns({replayOpen,replayClose,replayStep,replayPause,replaySpeed,replayBig});
