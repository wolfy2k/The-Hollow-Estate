'use strict';
/* PROTOTYPE: smarter foes and four kinds of announced big attacks ("omens"). Inert while TUNE.omen.on / smart are 0. Never in a boss room. */
TUNE.omen={on:0,smart:0,chance:.4, windFront:1.25,windAll:.75,hunt:2,dread:28,dreadDmg:.4,drag:1,dragStress:8, huntAt:.75,dreadAt:35,
 hp:1,locHp:1,ramp:0,dmg:1,recover:0,maxOne:1};
const OKIND={}; for(const [k,l] of Object.entries({wind:'hulk miner revenant knight warden footman polednice cook mold',hunt:'wolf hound gnawer doll cert ghoul leech',
 dread:'widow shade bride spinner dancer permonik',drag:'vodnik marionette peddler ratcatcher herbwife'}))for(const e of l.split(' '))OKIND[e]=k;
const WINDALL=['miner','mold','cook','polednice'];
const oBoss=()=>{ const C=EXP&&EXP.combat,r=EXP&&EXP.map&&EXP.map.rooms[C?C.roomId:EXP.room]; return !!(r&&r.type==='boss'&&!(C&&C.roadAmbush)); };
const omenOn=()=>!!TUNE.omen.on&&!oBoss(), smartOn=()=>!!TUNE.omen.smart&&!oBoss();
const liveH=()=>EXP.combat.heroes.filter(h=>!h.dead), oStat=(k,n)=>{ const C=EXP.combat; C.om=C.om||{}; const s=C.om[k]=C.om[k]||{cast:0,land:0,stun:0,killed:0,guard:0}; s[n]++; };
/** How many of the hero's skills work from a rank (1-based). */
const worksFrom=(h,r)=>skillsOf(h).filter(s=>s.from.includes(r)&&skillReady(h,s)).length;
function dragPlan(){ const n=liveH().length; let best=null; if(n<3)return null;
 for(const h of liveH()){ const r=rankOf(h)+1,to=r<=2?n:1,loss=worksFrom(h,r)-worksFrom(h,to); if(!h.dd&&loss>=1&&(!best||loss>best.loss))best={t:h,to,loss}; } return best; }
/** Whom would this foe's big attack threaten now? null = no point in one. */
function omenPlan(u){ const k=OKIND[u.key],T=TUNE.omen,hs=liveH(),ok=hs.filter(h=>!h.dd); if(!k||!ok.length)return null;
 if(k==='wind')return {kind:k,all:WINDALL.includes(u.key)};
 if(k==='hunt'){ const t=[...ok].sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]; return t.hp/t.maxHp<T.huntAt?{kind:k,uid:t.uid}:null; }
 if(k==='dread'){ const t=[...ok].sort((a,b)=>b.hero.stress-a.hero.stress)[0]; return t.hero.stress>=T.dreadAt?{kind:k,uid:t.uid}:null; }
 const d=dragPlan(); return d?{kind:k,uid:d.t.uid,to:d.to}:null; }
function omenTargets(o){ return o.kind==='wind'?liveH().filter((h,i)=>o.all||rankOf(h)<2):[unitByUid(o.uid)].filter(h=>h&&!h.dead); }
function omenSkill(u,o){ const T=TUNE.omen,b={n:'Omen',key:'Omen '+o.kind,from:[1,2,3,4],acc:112,crit:4};
 if(o.kind==='wind')return {...b,to:'allE',mult:o.all?T.windAll:T.windFront};
 if(o.kind==='hunt')return {...b,to:[1,2,3,4],mult:T.hunt};
 if(o.kind==='dread')return {...b,to:[1,2,3,4],mult:T.dreadDmg,stress:T.dread};
 return {...b,to:[1,2,3,4],mult:T.drag,stress:T.dragStress,fx:o.to===1?{pull:3}:{push:3}}; }
/* ---- smarter ordinary turns ---- */
const wasted=(sk,t)=>{ const fx=sk.fx||{}; return !!(fx.bleed&&t.dots.bleed||fx.blight&&t.dots.blight||fx.stun&&(t.stun||t.dazed>0)||fx.mark&&t.mark>0||fx.debuff&&t.buffs.some(b=>b.src===sk.key)); };
const o_next=nextSkillOf; nextSkillOf=function(u){ if(!smartOn()||u.side!=='enemy')return o_next(u);
 const us=usableSkills(u); if(!us.length){ u.nextSkill=null; return null; }
 if(!u.nextSkill||!byKey(us,u.nextSkill)){ let l=us.filter(s=>s.key!==u.lastSkill); if(!l.length)l=us; const g=l.filter(s=>validTargets(u,s).some(t=>!wasted(s,t))); u.nextSkill=pick(g.length?g:l).key; }
 return byKey(us,u.nextSkill); };
let o_act=null,o_sk=null;
const o_foeTarget=foeTarget; foeTarget=function(ts){ if(!smartOn()||!o_act)return o_foeTarget(ts);
 let t=ts.find(x=>x.taunt>0&&!x.stun); if(!t){ const fresh=ts.filter(x=>!wasted(o_sk,x)),l=fresh.length?fresh:ts,ok=l.filter(x=>!x.dd),k=OKIND[o_act.key]; // never picks a hero at Death's Door on purpose
  const best=!ok.length?null:k==='dread'?[...ok].sort((a,b)=>b.hero.stress-a.hero.stress)[0]:[...ok].sort((a,b)=>((+(b.mark>0))-(+(a.mark>0)))||(a.hp/a.maxHp-b.hp/b.maxHp))[0];
  const p=k==='hunt'||k==='dread'?.6:TUNE.combat.enemyFocusChance; t=best&&Math.random()<p?best:pick(l); }
 const g=guardOf(t); return g&&g!==t?{t:g,guarded:t}:{t,guarded:null}; };
const WEAK={n:'Weak Blow',key:'Weak Blow',from:[1,2,3,4],to:[1,2],acc:86,crit:0,mult:.55};
/* ---- a foe's turn ---- */
const o_enemyAct=enemyAct; enemyAct=async function(u){ const C=EXP.combat; if(!C||u.dead||(!omenOn()&&!smartOn()))return o_enemyAct(u);
 if(u.omen){ const o=u.omen,sk=omenSkill(u,o); u.omen=null; let ts=omenTargets(o); if(ts.length){ if(o.kind!=='wind'){ const lure=liveH().find(h=>h.taunt>0&&!h.stun),t=lure||ts[0],g=guardOf(t); if(lure||g&&g!==t){ oStat(o.kind,'guard'); if(TUNE.idea&&TUNE.idea.open){ u.open=1; C.opened=(C.opened||0)+1; } } ts=[g||t]; }
   oStat(o.kind,'land'); u.rest=1; return executeSkill(u,sk,ts); } }
 if(omenOn()&&!u.rest&&OKIND[u.key]&&!(TUNE.omen.maxOne&&C.enemies.some(e=>e.omen&&!e.dead))&&Math.random()<TUNE.omen.chance){ const o=omenPlan(u);
  if(o){ u.omen={...o,acts:0}; oStat(o.kind,'cast'); await gsleep(400); return endTurn(); } }
 u.rest=0; o_act=u; const sk=nextSkillOf(u); o_sk=sk; u.lastSkill=sk&&sk.key;
 if(!sk&&smartOn()){ const ts=validTargets(u,WEAK); if(ts.length){ const r=foeTargetWeak(ts); shiftUnit(u,Math.min(...skillsOf(u).flatMap(s=>s.from))>rankOf(u)+1?1:-1); return executeSkill(u,WEAK,[r]); } }
 return o_enemyAct(u); };
function foeTargetWeak(ts){ o_sk=WEAK; return foeTarget(ts).t; }
/* ---- fairness: at least one hero acts between the shadow and the blow; a stunned foe loses its omen ---- */
const o_adv=advanceQueue; advanceQueue=async function(){ const C=EXP.combat; if(C&&omenOn()){
  for(const e of C.enemies)if(e.omen&&e.stun&&!e.dead){ oStat(e.omen.kind,'stun'); e.omen=null; }
  const u=unitByUid(C.queue[0]); if(u&&u.omen&&!u.omen.acts){ const i=C.queue.findIndex(id=>{ const x=unitByUid(id); return x&&x.side==='hero'&&!x.dead; }); if(i>0){ C.queue.splice(i+1,0,u.uid); C.queue.shift(); } }
  const h=unitByUid(C.queue[0]); if(h&&h.side==='hero'&&!h.dead)C.enemies.forEach(e=>{ if(e.omen)e.omen.acts++; }); }
 return o_adv(); };
const o_kill=killEnemy; killEnemy=async function(u){ if(u.omen&&EXP.combat)oStat(u.omen.kind,'killed'); return o_kill(u); };
/* ---- sturdier foes, and the breather after a won fight ---- */
const o_make=makeEnemyUnit; makeEnemyUnit=function(k,i,mul=1){ const T=TUNE.omen; return o_make(k,i,oBoss()?mul:mul*(1+((isExterior()?T.hp:T.locHp)-1)*(T.ramp?clamp((isExterior()?extLevel(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth):EXP.locScale?EXP.locScale.camp:0)/T.ramp,0,1):1))); };
const o_nr=nextRound; nextRound=async function(){ const C=EXP&&EXP.combat; if(C&&C.round===0)C.heroes.forEach(u=>{u.oHp0=u.hp;}); return o_nr(); };
const o_vic=combatVictory; combatVictory=async function(){ const C=EXP.combat; if(TUNE.omen.recover&&C&&!C.ending&&!oBoss())C.heroes.forEach(u=>{ if(u.dead)return; u.rawHp=u.hp; const m=(u.oHp0||u.hp)-u.hp; if(m>0){ u.hp=Math.round(u.hp+m*TUNE.omen.recover); u.dd=false; } }); return o_vic(); };
