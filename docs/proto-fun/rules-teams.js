'use strict';
/* PROTOTYPE overlay: foe teams. Everything is inert while TUNE.fun.teams is 0. */
TUNE.fun={loc:0, locHp:1.3, teamHp:{bog:.85,march:.92}, wide:0, guardProt:0, pack:0, teams:0, roles:1, comp:1, share:1, from:1, noRepeat:2, eager:.8, bossRoles:0, // share of road groups that are teams, from this camp
 guard:3, guardCd:3, healP:.3, healCd:1, smallHealP:.14, rally:25, rallyCd:3, callHp:.75, packMult:1.3,
 open:0, recover:0, solo:1, hp:1, dmg:1, weight:1, short:0,emptyCut:0,lootMul:1};
const TEAM_SKILLS={
 footman:[{n:'Frozen Shield Wall',from:[1,2,3],to:'ally',role:'guard',fx:{guard:3}}],
 hulk:[{n:'Stands in the Mire',from:[1,2,3],to:'ally',role:'guard',fx:{guard:3}}],
 cook:[{n:'Black Broth',from:[1,2,3,4],to:'ally',role:'heal',fx:{healP:.3}}],
 herbwife:[{n:'Moss Poultice',from:[1,2,3,4],to:'allA',role:'heal',fx:{healP:.14}}],
 permonik:[{n:'Knocks for Help',from:[1,2,3,4],to:'self',role:'call',uses:1,fx:{call:'miner'}}],
 peddler:[{n:'The Bones Get Up',from:[1,2,3,4],to:'self',role:'call',uses:1,fx:{call:'servant'}}],
 knight:[{n:'The Vow Is Sung',from:[1,2,3,4],to:'allA',role:'rally',fx:{buff:{dmg:25},rounds:2}}],
 cert:[{n:'Devil’s Drum',from:[1,2,3,4],to:'allA',role:'rally',fx:{buff:{dmg:25},rounds:2}}],
 warden:[{n:'Horn of the Wood',from:[1,2,3,4],to:'allA',role:'rally',fx:{buff:{dmg:25},rounds:2}}],
 spinner:[{n:'Silver Thread',from:[1,2,3,4],to:[1,2,3,4],acc:95,crit:0,mult:.2,role:'mark',fx:{mark:1}}]};
for(const k in TEAM_SKILLS){ stableKeys(TEAM_SKILLS[k]); }
const PACK=['wolf','hound','ghoul','doll','gnawer'];
/* recipes: slots in order of importance (a group of n takes the first n), then sorted front to back */
const TEAMS=[
 {id:'wall',camp:1,s:[['footman'],['cook'],['servant','gnawer','miner'],['widow','doll']]},
 {id:'wall2',camp:4,s:[['footman','hulk'],['shade','spinner','dancer','widow'],['cook'],['gnawer','ghoul','polednice']]},
 {id:'pack',camp:1,s:[['wolf','hound'],['bride','spinner'],['wolf','hound','ghoul'],['wolf','doll','ghoul']]},
 {id:'knock',camp:1,s:[['miner'],['permonik'],['footman','gnawer','miner'],['ratcatcher','cook']]},
 {id:'march',camp:4,s:[['knight','warden'],['ghoul','cert','polednice'],['widow','cook'],['doll','shade']]},
 {id:'bog',camp:3,s:[['hulk'],['herbwife'],['vodnik','mold'],['bride']]},
 {id:'carnival',camp:3,s:[['cert'],['marionette','marionette'],['dancer'],['doll','hound']]},
 {id:'plague',camp:1,s:[['leech','mold'],['herbwife'],['ratcatcher'],['shade','widow']]},
 {id:'bones',camp:3,s:[['revenant'],['peddler'],['widow','doll'],['servant']]}];
const teamsOn=()=>!!TUNE.fun.teams;
const bossRoom=()=>{ const C=EXP&&EXP.combat,r=C&&EXP.map.rooms[C.roomId]; return !!(r&&r.type==='boss'); };
const teamSk=u=>teamsOn()&&TUNE.fun.roles&&u.side==='enemy'&&TEAM_SKILLS[u.key]&&(TUNE.fun.bossRoles||!bossRoom())?TEAM_SKILLS[u.key]:null;
const _skillsOf=skillsOf; skillsOf=function(u){ const t=teamSk(u); return t?_skillsOf(u).concat(t):_skillsOf(u); };
const foesAlive=()=>EXP.combat.enemies.filter(x=>!x.dead);
const VALUE={cook:5,herbwife:5,permonik:4,peddler:4,bride:4,spinner:4,shade:3,widow:3,dancer:3,polednice:2,cert:2};
function roleReady(u,sk){ const T=TUNE.fun;
 if(sk.role==='guard'&&T.wide)return !(u.wall>0)&&foesAlive().some(x=>rankOf(x)>rankOf(u));
 if(sk.role==='guard')return !foesAlive().some(x=>x.guard&&x.guard.by===u.uid&&guardOf(x)===u)&&foesAlive().some(x=>rankOf(x)>rankOf(u)&&!guardOf(x));
 if(sk.role==='heal')return foesAlive().some(x=>x.hp<x.maxHp*.7);
 if(sk.role==='call')return (u.acts||0)>0&&foesAlive().length<4;
 if(sk.role==='rally')return foesAlive().length>1;
 if(sk.role==='mark')return !EXP.combat.heroes.some(h=>!h.dead&&h.mark>0);
 return true; }
for(const k in TEAM_SKILLS)for(const sk of TEAM_SKILLS[k]){ const T=TUNE.fun; // cooldowns read live
 Object.defineProperty(sk,'cd',{get(){return {guard:TUNE.fun.guardCd,heal:TUNE.fun.healCd,rally:TUNE.fun.rallyCd,mark:2}[sk.role]||0;}});
 if(sk.fx.healP)Object.defineProperty(sk.fx,'healP',{get(){return sk.to==='allA'?TUNE.fun.smallHealP:TUNE.fun.healP;}});
 if(sk.fx.guard)Object.defineProperty(sk.fx,'guard',{get(){return TUNE.fun.guard;}});
 if(sk.fx.buff)Object.defineProperty(sk.fx,'buff',{get(){return {dmg:TUNE.fun.rally};}}); }
const _usable=usableSkills; usableSkills=function(u){ const r=_usable(u); return teamsOn()&&u.side==='enemy'?r.filter(sk=>!sk.role||roleReady(u,sk)):r; };
const _next=nextSkillOf; nextSkillOf=function(u){ if(!teamSk(u))return _next(u);
 const us=usableSkills(u); if(us.length&&(!u.nextSkill||!byKey(us,u.nextSkill))){ const t=us.filter(s=>s.role);
  if(t.length&&Math.random()<TUNE.fun.eager)u.nextSkill=t[0].key; }
 return _next(u); };
const _valid=validTargets; validTargets=function(a,sk){ let r=_valid(a,sk); if(!teamsOn()||!a||a.side!=='enemy'||!sk)return r;
 if(sk.role==='guard'&&TUNE.fun.wide)return [a];
 if(sk.role==='guard')r=r.filter(x=>rankOf(x)>rankOf(a)&&!guardOf(x));
 if(sk.role==='heal'&&sk.to==='ally')r=r.filter(x=>x.hp<x.maxHp*.7);
 if(TUNE.fun.roles&&PACK.includes(a.key)&&!bossRoom()&&Array.isArray(sk.to)&&sk.mult>0)for(const h of EXP.combat.heroes)if(!h.dead&&h.mark>0&&!r.includes(h))r.push(h); // the pack leaps at the marked
 return r; };
/* a foe's guard holds only while he stands in front of the one he covers */
const _guardOf=guardOf; guardOf=function(t){
 if(TUNE.fun.wide&&t.side==='enemy'){ const g=t.guard&&t.guard.by&&_guardOf(t); if(g&&rankOf(g)<rankOf(t))return g;
  return foesAlive().find(x=>x!==t&&x.wall>0&&!x.stun&&rankOf(x)<rankOf(t))||null; } const g=_guardOf(t); return g&&t.side==='enemy'&&rankOf(g)>rankOf(t)?null:g; };
let __actor=null;
const _foeTarget=foeTarget; foeTarget=function(ts){ if(teamsOn()&&TUNE.fun.roles&&__actor&&PACK.includes(__actor.key)&&!bossRoom()){ const lure=ts.find(t=>t.taunt>0&&!t.stun),m=ts.find(t=>t.mark>0);
  if(!lure&&m){ const g=guardOf(m); return g&&g!==m?{t:g,guarded:m}:{t:m,guarded:null}; } }
 return _foeTarget(ts); };
const _enemyAct=enemyAct; enemyAct=async function(u){ if(!teamsOn())return _enemyAct(u);
 const C=EXP.combat; if(!C||u.dead)return _enemyAct(u);
 const sk=nextSkillOf(u); u.acts=(u.acts||0)+1; __actor=u;
 if(!sk||!sk.role||sk.role==='mark')return _enemyAct(u);
 const ts=validTargets(u,sk); let t=ts;
 if(sk.to==='ally')t=[[...ts].sort((a,b)=>sk.role==='heal'?a.hp/a.maxHp-b.hp/b.maxHp:(VALUE[b.key]||0)-(VALUE[a.key]||0))[0]];
 if(sk.role==='guard'&&TUNE.fun.wide){ u.wall=TUNE.fun.guard; spendSkill(u,sk); u.nextSkill=null; C.roleUse=C.roleUse||{}; C.roleUse.guard=(C.roleUse.guard||0)+1; await gsleep(300); return endTurn(); }
 u.nextSkill=null; C.roleUse=C.roleUse||{}; C.roleUse[sk.role]=(C.roleUse[sk.role]||0)+1;
 if(sk.role==='call'){ const e=makeEnemyUnit(sk.fx.call,C.enemies.length,(C.hpMul||1)*TUNE.fun.callHp); e.alpha=1; C.enemies.push(e); C.enemies.sort((a,b)=>backOf(a.key)-backOf(b.key)); layoutCombat(); }
 return executeSkill(u,sk,t); };
/* a hero's single blow at a guarded foe lands on the guard; hooks and chains (pull) reach round him */
const _exec=executeSkill; executeSkill=async function(a,sk,ts){
 if(teamsOn()&&a.side==='hero'&&Array.isArray(sk.to)&&!sk.sweep&&ts.length===1&&!(sk.fx&&sk.fx.pull)){ const g=guardOf(ts[0]);
  if(g&&g!==ts[0]){ EXP.combat.intercepts=(EXP.combat.intercepts||0)+1; ts=[g]; } }
 return _exec(a,sk,ts); };
const _intentBase=intentBase; intentBase=function(u){ const it=_intentBase(u); if(!teamsOn()||u.stun||!u.nextSkill)return it;
 const sk=skillsOf(u).find(s=>s.key===u.nextSkill); if(sk&&sk.role&&sk.role!=='mark')return {label:sk.role,short:sk.role,col:'#fff',kind:sk.role}; return it; };
const _tick=tickRound; tickRound=function(u){ _tick(u); if(u.wall>0)u.wall--; };
const _combo=comboMult; comboMult=function(sk,t){ let m=_combo(sk,t); if(teamsOn()&&TUNE.fun.roles&&TUNE.fun.pack&&t.side==='hero'&&t.mark>0&&__actor&&PACK.includes(__actor.key)&&!bossRoom())m*=1+TUNE.fun.pack; return m; };
const _unitStats=unitStats; unitStats=function(u){ const s=_unitStats(u); if(u.wall>0&&!u.stun)s.prot=clamp(s.prot+TUNE.fun.guardProt,0,TUNE.combat.protMax); if(teamsOn()&&u.side==='enemy'&&u.team&&TUNE.fun.dmg!==1)s.dmg=s.dmg.map(x=>x*TUNE.fun.dmg); return s; };
const _make=makeEnemyUnit; makeEnemyUnit=function(k,i,mul=1){ const team=teamsOn()&&EXP.isTeam,u=_make(k,i,team?mul*(TUNE.fun.teamHp[EXP.isTeam]||1)*(isExterior()?TUNE.fun.hp:TUNE.fun.locHp):mul); u.team=!!team; return u; };
var only=null; const _extComp=extComposition; extComposition=function(room){ EXP.isTeam=''; if(!teamsOn())return _extComp(room);
 const T=TUNE.exterior,lv=extLevel(EXP.foeDepth!=null?EXP.foeDepth:(EXP.depth||0)); if(lv<TUNE.fun.from||Math.random()>=TUNE.fun.share)return _extComp(room);
 if(!TUNE.fun.comp){ EXP.isTeam='random'; return _extComp(room); }
 const row=extCompRow(lv),n=clamp(RI(row.size[0],row.size[1])+T.threat.foesAdj[(room.threat||2)-1],T.foeMin,T.foeMax);
 const last=G.__teams=G.__teams||[]; const can=TEAMS.filter(t=>t.camp<=lv&&(!only||only.includes(t.id))&&!last.includes(t.id)),t=pick(can);
 last.push(t.id); while(last.length>TUNE.fun.noRepeat)last.shift(); EXP.isTeam=t.id;
 const need=t.id==='knock'||t.id==='bones'?Math.min(n,3):n; // a caller comes one short: the place is for whoever answers
 return t.s.slice(0,need).map(p=>pick(p)).sort((a,b)=>backOf(a)-backOf(b)); };
const LOC_TEAMS={estate:['wall','wall2','carnival','bones','plague'],mine:['knock','bog','plague','wall'],summit:['pack','march','wall','wall2']};
const _comp=enemyComposition; enemyComposition=function(room){ if(isExterior()||!teamsOn())return _comp(room); EXP.isTeam='';
 if(!TUNE.fun.loc||!TUNE.fun.comp||room.type==='boss'||huntComposition(room))return _comp(room);
 const l=missionLocation(mission()); only=LOC_TEAMS[l?l.id:'estate']||null;
 const last=G.__teams=G.__teams||[],t=pick(TEAMS.filter(t=>only.includes(t.id)&&!last.includes(t.id))); only=null;
 last.push(t.id); while(last.length>2)last.shift(); EXP.isTeam=t.id;
 const n=RI(3,4); return t.s.slice(0,t.id==='knock'||t.id==='bones'?3:n).map(p=>pick(p)).sort((a,b)=>backOf(a)-backOf(b)); };
const _weight=roadBoardWeight; roadBoardWeight=function(r){ return _weight(r)*(teamsOn()?TUNE.fun.weight:1); };

/* opening stance, HP at the start of the fight, and the breather after a won road fight */
const _enter=nextRound; nextRound=async function(){ const C=EXP&&EXP.combat;
 if(C&&C.round===0&&teamsOn()){ C.heroes.forEach(u=>{u.hp0=u.hp;}); const r=EXP.map.rooms[C.roomId]; C.hpMul=C.roadAmbush?1:threatHpMul(r);
  if(TUNE.fun.open&&!bossRoom())for(const g of C.enemies){ const sk=(teamSk(g)||[]).find(x=>x.role==='guard'); if(!sk||!usableSkills(g).includes(sk))continue;
   if(TUNE.fun.wide){ g.wall=TUNE.fun.guard+1; (g.cd=g.cd||{})[sk.key]=TUNE.fun.guardCd+1; C.roleUse=C.roleUse||{}; C.roleUse.guard=(C.roleUse.guard||0)+1; continue; }
   const t=validTargets(g,sk).sort((a,b)=>(VALUE[b.key]||0)-(VALUE[a.key]||0))[0]; if(t){ t.guard={by:g.uid,r:TUNE.fun.guard}; (g.cd=g.cd||{})[sk.key]=TUNE.fun.guardCd+1; C.roleUse=C.roleUse||{}; C.roleUse.guard=(C.roleUse.guard||0)+1; } } }
 return _enter(); };
const _victory=combatVictory; combatVictory=async function(){ const C=EXP.combat;
 if(teamsOn()&&TUNE.fun.recover&&C&&!C.ending&&(isExterior()||TUNE.fun.loc&&!bossRoom()))C.heroes.forEach(u=>{ if(u.dead)return; u.rawHp=u.hp; const m=(u.hp0||u.hp)-u.hp; if(m>0){ u.hp=Math.round(u.hp+m*TUNE.fun.recover); u.dd=false; } });
 return _victory(); };
