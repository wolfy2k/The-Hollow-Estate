/* The Hollow Estate · js/record.js
   What is written down of a fight and of the way walked, so that the Archive can play it again: outcomes, never dice
   (docs/SUBSYSTEMS.md, "Recorded fights").
   Every place in a fight that is left to chance asks fate(): in play it rolls and the answer is written down, in a replay the answer
   is read (the preview of a skill makes it up: skill-show.js). Rules only; where the records lie: record-store.js, how they are
   played: replay.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* A record: {v, w, n, start, acts, end}. start = the party, the place and the state before the first round. acts, in order:
     {r, f, st}          a round begins: number, fates, the state once the turn order is known
     {u, f, s, t, i, m, p, x}   a turn of unit no. u (heroes 0-3, foes 10+): skill s at units t; items i; moved m; passed p; tried to flee x
   f = fates: [what, the answer, unit no.]. Keys and numbers only: the words are made again when it is played. */
const REC_V=1;
/** @type {FightRecord|null} the fight being written down now */ let REC=null;
/** @type {Replay|null} the fight being played again now */ let RP=null;
const replaying=()=>!!RP;
/** Are records kept? (Not in the simulator, nor where the browser gives no room: record-store.js.) */
const recOn=()=>!RP&&typeof recStoreOn==='function'&&recStoreOn();
const recAct=()=>REC?REC.acts[REC.acts.length-1]:null;

/* ---- fate ---- */
/** What a replay takes for an answer that was not written down (the rules have changed since): nothing happens. */
const FATE_NONE={hit:false,crit:false,dmg:0,heal:0,stress:0,bleed:null,blight:null,stun:false,refuse:false,door:false,back:0,mood:null,
 weak:false,flee:false,away:false};
/** An answer left to chance: `fn` decides it, or in a replay the record does. k: what is asked, u: about whom.
 *  @template T @param {string} k @param {Unit|null} u @param {()=>T} fn @returns {T} */
function fate(k,u,fn){ if(RP)return fateRead(k,u,fn); const v=fn(); fateNote(k,u,v); return v; }
function fateNote(k,u,v){ const a=recAct(); if(a)a.f.push(u?[k,v,u.no]:[k,v]); }
function fateRead(k,u,fn){ const f=RP.f,i=f.findIndex(e=>e[0]===k&&(!u||e[2]===u.no)); if(i>=0)return f.splice(i,1)[0][1];
 if(RP.show)return showFate(k,u,fn); RP.lost++; return k in FATE_NONE?FATE_NONE[k]:fn(); }
const unitByNo=no=>allUnits().find(u=>u.no===no);
/** Whom a foe's blow falls on: {t, guarded} (foeTarget). */
function fateAim(u,fn){ if(!RP){ const r=fn(); fateNote('aim',u,[r.t.no,r.guarded?r.guarded.no:-1]); return r; }
 const v=fateRead('aim',u,()=>null),t=v&&unitByNo(v[0]); return t?{t,guarded:unitByNo(v[1])||null}:fn(); }
/** The big attack a foe announces now, or null (omenTurn). */
function fateCast(u,fn){ const no=id=>(unitByUid(id)||{no:-1}).no;
 if(!RP){ const p=fn(); if(p)fateNote('cast',u,{...p,to:p.to?no(p.to):null}); return p; }
 if(!RP.f.some(e=>e[0]==='cast'))return null; const v=fateRead('cast',u,()=>null); if(v.to==null)return v;
 const t=unitByNo(v.to); return t?{...v,to:t.uid}:null; }

/* ---- writing a fight down ---- */
/** Copy without what is empty, false or nought: reading it gives the same, and a round costs half the room. A unit's number
 *  stays even as 0. */
function recThin(o){ if(Array.isArray(o))return o.map(recThin); if(!o||typeof o!=='object')return o; const out={};
 const some=v=>v&&(typeof v!=='object'||(Array.isArray(v)?v:Object.keys(v)).length>0);
 for(const k in o){ const v=recThin(o[k]); if(k==='no'||some(v))out[k]=v; } return out; }
/** The whole state of the fight (combatState, as a reload uses it) with what a reload finds in the save: stress, moods, the light. */
function recState(C,ids){ const o=combatState(C,ids),live=C.heroes.filter(u=>!u.dead);
 o.heroes.forEach((s,i)=>{ const u=live[i],h=u.hero;
  Object.assign(s,{stress:h.stress,aff:h.affliction,vir:h.virtue,done:h.resolved}); });
 return {...recThin({...o,torch:EXP.torch}),omen:o.omen}; } // its places may be 0
/** Are two written states the same, but for the turn order? (Keys may stand in another order.) */
function recSame(a,b){ if(!a||!b||typeof a!=='object'||typeof b!=='object')return a===b;
 return [...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>k==='order'||k==='queue'||k==='round'||recSame(a[k],b[k])); }
/** What of the expedition the stage needs to stand there again. */
function recPlace(){ const {combat,log,loot,start,combatState:_c,fights,route,keptMap,lastGain,wager,escort,...e}=/** @type {any} */(EXP);
 return JSON.parse(JSON.stringify(e)); }
/** A fight begins. */
function recStart(C){ REC=null; if(!recOn())return;
 REC={v:REC_V,w:G.week,n:(EXP.fights||[]).length+1,acts:[],start:{exp:recPlace(),heroes:JSON.parse(JSON.stringify(C.heroes.map(u=>u.hero))),
  foes:C.enemies.map(u=>u.key),st:recState(C,[])}}; }
/** A round begins; true = the record a replay reads is at its end. */
function recRound(C){ if(RP)return replayRound(C); if(REC)REC.acts.push({r:C.round,f:[]}); return false; }
/** The order of the round is known: its state is written down, or set right in a replay. */
function recRolled(C){ if(RP)replaySync(C); else if(REC){ recAct().st=recState(C,C.queue); recKeep(); } }
/** Somebody's turn begins. */
function recTurn(u){ if(RP||!REC)return; REC.acts.push({u:u.no,f:[]}); recKeep(); }
/** The skill used and at whom; in a replay: whom it was used at. */
function recSkill(sk,ts){ if(RP){ const a=RP.act,l=a&&a.t?a.t.map(unitByNo).filter(Boolean):[]; return l.length?l:ts; }
 const a=recAct(); if(a){ a.s=sk.key; a.t=ts.map(t=>t.no); } return ts; }
/** An item, a step, a pass, an attempt to flee. */
function recDeed(k,v){ const a=recAct(); if(RP||!a)return; if(k==='i')(a.i=a.i||[]).push(v); else a[k]=v; }
/** The fight is over: how = won | fled | lost. A line about it goes with the expedition, for the page of its week. */
function recEnd(how){ const R=REC,C=EXP.combat; REC=null; if(!R||!R.start||!C)return;
 const live=C.heroes.filter(u=>!u.dead),fell=R.start.heroes.filter(h=>!live.some(u=>u.hero.id===h.id)).map(h=>h.name);
 const left=live.reduce((a,u)=>a+u.hp,0)/Math.max(1,R.start.st.heroes.reduce((a,u)=>a+u.maxHp,0));
 R.end={how,r:C.round,fell}; recPut(recKey(R.w,R.n),R);
 (EXP.fights=EXP.fights||[]).push({n:R.n,how,r:C.round,foes:R.start.foes,left:Math.round(left*100),...(fell.length?{fell}:{}),
  ...(isBossFight()?{boss:true}:{}),...(C.roadAmbush?{road:true}:{})}); routeNote('fight',{n:R.n}); }
/** The part written so far goes to the store at every turn, so a closed game loses nothing. */
function recKeep(){ if(REC&&!REC.wait)recPut(recKey(REC.w,REC.n),REC); }
/** Where the record stands, for the snapshot of the turn (snapshotCombat). */
function recMark(){ return REC?{n:REC.n,len:(REC.wait||0)+REC.acts.length}:null; }
/** The game was closed in a fight and goes on from the start of a turn: so does the record, cut back to that turn. */
function recResume(mark){ REC=null; if(!mark||!recOn())return;
 const R=REC=/** @type {FightRecord} */({v:REC_V,w:G.week,n:mark.n,acts:[],wait:mark.len});
 recGet(recKey(R.w,R.n)).then(o=>{ if(!o||!o.start||o.acts.length<mark.len){ if(REC===R)REC=null; return; }
  R.start=o.start; R.acts.unshift(...o.acts.slice(0,mark.len)); delete R.wait; recKeep(); }); }

/* ---- the way walked ---- */
/** The party has come to a place: its room, the light, how everybody is, the gold. */
function routeStop(){ if(!recOn()||!EXP||EXP.over)return; recKey(0,0); // the campaign's id is in the save from the first step
 (EXP.route=EXP.route||[]).push({r:EXP.room,l:Math.round(EXP.torch),g:EXP.gold,
  h:partyHeroes().map(h=>[h.name,h.hp,maxHp(h),Math.round(h.stress)]),e:[]}); }
/** Something happened there, or on the way from there: k = fight | find | chest | rest | camp | person | flare. */
function routeNote(k,more={}){ const R=EXP&&EXP.route; if(!R||!R.length||RP)return;
 R[R.length-1].e.push({k,...more,...(EXP.roadLeg?{way:EXP.roadLeg.to}:{})}); }
/** How deep the camps lie, from the one they set out from to the first they did not reach. */
function routeCamps(){ const a=EXP.startCamp||0,n=stretchOf(EXP.maxDepth||EXP.depth||0)-a+2;
 return Array.from({length:n},(_,i)=>campDepthOf(a+i)); }
/** The expedition is over: its way goes to the store with the shape of the land it led through. */
function routeEnd(how){ if(!recOn()||!EXP.route)return; const on=new Set(EXP.route.map(s=>s.r));
 const near=new Set([...on].flatMap(id=>[id,...(EXP.map.adj[id]||[])]));
 const rooms=EXP.map.rooms.filter(r=>near.has(r.id)).map(r=>recThin({
  no:r.id,peak:r.peak,x:r.x,y:r.y,type:r.type,depth:r.depth,branch:r.branchIdx,camp:r.camp,
  threat:r.threat,curio:r.curio,who:r.who,on:on.has(r.id),to:(EXP.map.adj[r.id]||[]).filter(id=>near.has(id))}));
 recPut(recKey(G.week,0),{v:REC_V,w:G.week,n:0,m:EXP.missionId,how,from:EXP.startCamp||0,rooms,...(isExterior()?{d:routeCamps()}:{}),
  g:EXP.gold,stops:EXP.route}); }
