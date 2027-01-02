/* The Hollow Estate · js/combat.js
   Turn-based rank combat: initiative, skills, status effects, stress, death, victory/wipe.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- combat ---------- */

function rankOf(u){ const C=EXP.combat; if(!C)return 0;
 const arr=u.side==='hero'?C.heroes:C.enemies; return arr.indexOf(u); }
function allUnits(){ const C=EXP.combat; return C?C.heroes.concat(C.enemies):[]; }
function unitByUid(id){ return allUnits().find(u=>u.uid===id); }
function activeUnit(){ const C=EXP.combat; return C?unitByUid(C.activeUid):null; }
function curSkill(){ const u=activeUnit(),C=EXP.combat;
 if(!u||C.selSkill==null)return null; return skillsOf(u)[C.selSkill]; }
function usableSkills(u){ const rank=rankOf(u)+1;
 return skillsOf(u).filter(sk=>sk.from.includes(rank)&&skillReady(u,sk)&&validTargets(u,sk).length); }
/* the enemy's next skill is rolled once and kept, so the telegraph is the truth */
function nextSkillOf(u){ if(replaying())return replaySkill(u); const usable=usableSkills(u);
 if(!usable.length){ u.nextSkill=null; return null; }
 if(!u.nextSkill||!byKey(usable,u.nextSkill))u.nextSkill=pick(foeChoice(u,usable)).key;
 return byKey(usable,u.nextSkill); }
/** Ranks as a short span: [2,3,4] -> "2–4", [1,3] -> "1,3". */
function rankSpan(rs){ const a=[...rs].sort((x,y)=>x-y),run=a.every((r,i)=>!i||r===a[i-1]+1);
 return a.length>1&&run?a[0]+'–'+a[a.length-1]:a.join(','); }
/* Intent plus whom it aims at (`tgt`: hero ranks, or "all"), from the very skill nextSkillOf keeps. */
function intentOf(u){ const it=intentBase(u),sk=!u.stun&&u.nextSkill?byKey(skillsOf(u),u.nextSkill):null;
 if(sk&&it.kind!=='move'){ it.tgt=Array.isArray(sk.to)?rankSpan(sk.to):'all';
  if(Array.isArray(sk.to)){ const lure=validTargets(u,sk).find(t=>t.taunt>0&&!t.stun);
   if(lure){ it.tgt=String(rankOf(lure)+1); it.lured=true; } } }
 return it; }
function intentBase(u){
 if(u.stun)return{label:`★ ${Tx('stunned')}`,short:Tx('Stun'),col:'#ffe9a8',kind:'stun'};
 const chosen=nextSkillOf(u);
 if(!chosen)return{label:`⇤ ${Tx('repositioning')}`,short:Tx('Move'),col:'#bfe3ff',kind:'move'};
 const usable=[chosen];
 const has=f=>usable.some(f);
 if(has(sk=>(sk.to==='allE'||sk.to==='allA')&&sk.mult>0))return{label:`⚔ ${Tx('strikes all')}`,short:Tx('All'),col:'#ffab9e',kind:'aoe'};
 if(has(sk=>sk.stress>=12))return{label:`↯ ${Tx('dread')}`,short:Tx('Dread'),col:'#d8b8ff',kind:'stress'};
 if(has(sk=>sk.fx&&(sk.fx.bleed||sk.fx.blight))){
  const isBleed=!!(chosen.fx&&chosen.fx.bleed&&!chosen.fx.blight);
  return isBleed
   ?{label:`● ${Tx('bleed')}`,short:Tx('Bleed'),col:'#ff6a5c',kind:'bleed'}
   :{label:`☣ ${Tx('blight')}`,short:Tx('Blight'),col:'#9fe86a',kind:'blight'}; }
 if(has(sk=>sk.mult>=1.05))return{label:`⚔ ${Tx('heavy blow')}`,short:Tx('Heavy'),col:'#ff8a7a',kind:'heavy'};
 if(has(sk=>sk.stress))return{label:`↯ ${Tx('unnerving')}`,short:Tx('Dread'),col:'#d8b8ff',kind:'stress'};
 return{label:`⚔ ${Tx('attack')}`,short:Tx('Attack'),col:'#ffab9e',kind:'attack'}; }
function skillsOf(u){ return u.side==='hero'?heroSkills(u.hero):ENEMIES[u.key].skills; }
function unitStats(u){ let base;
 if(u.side==='hero'){ const st=heroStats(u.hero);
  base={dmg:st.dmg,spd:st.spd,dodge:st.dodge,prot:st.prot,crit:st.crit,acc:st.acc,
   dmgPct:st.dmgPct,bleedRes:st.bleedRes,blightRes:st.blightRes,healPct:st.healPct}; }
 else { const e=ENEMIES[u.key],t=EXP.tier,fs=foeScaleFor(e),dm=(fs?fs.dmg*foesEased():0)*(u.sup?TUNE.superior.dmg:1);
  base={dmg:dm?[e.dmg[0]*dm,e.dmg[1]*dm]:[(e.dmg[0]+(t-1)*1.5)*(t===1?.95:1),(e.dmg[1]+(t-1)*2)*(t===1?.95:1)],spd:e.spd,dodge:e.dodge,prot:e.prot,
   crit:e.crit,acc:0,dmgPct:0,bleedRes:30,blightRes:30,healPct:0}; }
 const m={acc:0,crit:0,dmg:0,spd:0,dodge:0,prot:0};
 u.buffs.forEach(b=>{for(const k in b.mod)if(k in m)m[k]+=b.mod[k];});
 base.acc+=m.acc;base.crit+=m.crit;base.dmgPct+=m.dmg;base.spd+=m.spd;
 base.dodge+=m.dodge;base.prot=clamp(base.prot+m.prot,0,TUNE.combat.protMax);
 return base; }
/** What a soldier left of the damage of the foes in this fight (Room.eased; an ambush on the way is none of his). */
function foesEased(){ const C=EXP.combat; return C&&!C.roadAmbush&&EXP.map.rooms[C.roomId].eased||1; }
/** Foe scale ({hp,dmg}) for one enemy kind: the road's depth scale, a location mission's scale (roomScale), or null = the mission-tier rules. */
function foeScaleFor(e){
 if(isExterior())return e.boss?null:foeSkilled(extFoeScale(),extLevel(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth));
 const s=roomScale(); return s?foeSkilled(s,s.camp):null; } // a boss like his escort: what makes him one are his own HP and damage
/** How much longer ordinary foes last (TUNE.combat.sturdy). */
function foeSturdy(){ const r=EXP.map.rooms[EXP.room],T=TUNE.combat.sturdy; if(r&&r.type==='boss')return 1;
 return 1+((isExterior()?T.road:T.location)-1)*clamp(foeLevel()/T.fullCamp,0,1); }
function makeEnemyUnit(key,i,mul=1){ const e=ENEMIES[key],t=EXP.tier,fs=foeScaleFor(e);
 // without a scale boss HP is authored; interior minis too; road and location foes scale with their camp
 const sc=fs?fs.hp*mul:e.boss?1:e.mini?1:(1+(t-1)*.38)*mul;
 const hp=Math.round(e.hp*sc*foeSturdy()*R(.92,1.08));
 const pos=enemyPos(i);
 return {uid:uid(),no:10+i,side:'enemy',key,name:e.name,img:e.img,hp,maxHp:hp,dispHp:hp,
  buffs:[],dots:{},stun:false,mark:0,dd:false,dead:false,big:!!e.big,small:!!e.small,
  x:pos.x,y:pos.y,homeX:pos.x,homeY:pos.y,scale:pos.scale*R(.94,1.05),alpha:0,phase:R(0,6.28),recoil:0,flash:0,lean:0,deathP:0,
  tint:RI(-14,14)}; }
function makeHeroUnit(h,i){ const pos=heroPos(i),pp=partyPos(i);
 return {uid:uid(),no:i,side:'hero',hero:h,name:h.name,img:CLASSES[h.cls].img,
 hp:h.hp,maxHp:maxHp(h),dispHp:h.hp,buffs:[],dots:{},stun:false,mark:0,dd:h.hp<=0,dead:false,
 x:pp.x,y:pp.y,homeX:pos.x,homeY:pos.y,scale:pos.scale,alpha:1,phase:R(0,6.28),recoil:0,flash:0,lean:0,deathP:0}; }
/** Endless Path fight: row of TUNE.exterior.comp for the fight's camp level; Weak/Hard shift the group size by one. */
const BACKNESS={widow:3,doll:2,servant:1,leech:1,steward:1};
/** Sort rank of an enemy kind: 0 = front line. Variants carry their own `back`. */
function backOf(k){ const e=ENEMIES[k]; return e.back!=null?e.back:(BACKNESS[k]||0); }
function extComposition(room){ const T=TUNE.exterior,d=EXP.foeDepth!=null?EXP.foeDepth:(EXP.depth||0);
 const lv=extLevel(d),row=extCompRow(lv),R=extRegion(lv),threat=room.threat||2;
 // from the first region on most foes of a stretch are of its own kind (TUNE.exterior.regions), the rest come from anywhere
 const one=()=>pick(R&&Math.random()<T.regionShare?R.pool:row.pool),heavy=row.revenant*(R?R.heavy:1);
 const n=clamp(RI(row.size[0],row.size[1])+T.threat.foesAdj[threat-1],T.foeMin,T.foeMax);
 const comp=threat!==1&&n>=3&&Math.random()<heavy?[Math.random()<.35?'knight':'revenant',one(),R?one():pick(['widow','doll','servant'])]
  :Array.from({length:n},one);
 return comp.sort((a,b)=>backOf(a)-backOf(b)); }
/** The set-piece group of a boss room: a mission's `foeMix` draws one foe per slot (no repeats), else its fixed `foes`. */
function bossComposition(m){ if(!m.foeMix)return m.foes;
 const out=[]; m.foeMix.forEach(pool=>out.push(pick(pool.filter(k=>!out.includes(k)))));
 return out.sort((a,b)=>backOf(a)-backOf(b)); }
/** Foes of a location with its own pools (LOCATIONS[].foes by tier, `heavy` groups), front line first; null = the estate's pools. */
function locationComposition(t){ const l=missionLocation(mission()); if(!l||!l.foes)return null;
 const pool=l.foes[Math.max(2,t)];
 /** @type {any} */ const H=l.heavy; const comp=H&&Math.random()<H[0]?[pick(H[1]),pick(pool),pick(H[2])]
  :Array.from({length:RI(3,4)},()=>pick(pool));
 return comp.sort((a,b)=>backOf(a)-backOf(b)); }
/** Who haunts the estate, by tier (listed twice: twice as likely). */
function estateFoes(t){ return t===1?['servant','ghoul','hound','doll','servant','leech','cook','wolf','herbwife','cert','miner']
  :t===2?['servant','ghoul','hound','widow','doll','leech','ghoul','footman','gnawer','marionette','bride','mold','peddler','ratcatcher','miner','vodnik','hulk']
  :['ghoul','hound','widow','doll','leech','servant','widow','wolf','gnawer','bride','shade','dancer','footman','mold','polednice','warden','spinner','cert','hulk','ratcatcher']; }
/** Every kind of foe enemyComposition may draw for a room, likeliest first: their figures are made ready ahead (scene-ahead.js). */
function foePool(room){ if(room.fled&&room.fled.length)return room.fled.map(f=>f.key);
 const m=mission(),l=missionLocation(m);
 if(room.type==='boss')return m.foeMix?m.foeMix.flat():m.foes||[]; const heavy=['revenant','knight','widow','doll','servant'];
 if(isExterior()){ const lv=extLevel(room.depth||0),R=extRegion(lv),row=extCompRow(lv); return [...(R?R.pool:[]),...row.pool,...heavy]; }
 const own=/** @type {any} */(l&&l.foes?l:null),H=own&&own.heavy;
 return [...(room.alpha?['alpha']:[]),...(own?[...own.foes[Math.max(2,EXP.tier)],...(H?[...H[1],...H[2]]:[])]:[...estateFoes(EXP.tier),...heavy])]; }
function enemyComposition(room){ const t=EXP.tier;
 if(room.type==='boss')return bossComposition(mission());
 const hunt=huntComposition(room); if(hunt)return hunt;
 if(isExterior())return extComposition(room);
 const own=locationComposition(t); if(own)return own;
 const pool=estateFoes(t);
 const n=t===1?(Math.random()<.45?4:3):RI(3,4);
 let comp=Array.from({length:n},()=>pick(pool));
 if(t>=2&&Math.random()<.3)comp=[Math.random()<.35?'knight':'revenant',pick(pool),pick(['widow','doll','servant'])];
 comp.sort((a,b)=>backOf(a)-backOf(b));
 return comp; }
function layoutCombat(){ const C=EXP.combat; if(!C)return;
 // a new rank is a new size too: he grows into it on the way (unitSmoothState), only the first time he simply has it
 const put=(u,p)=>{ u.homeX=p.x; u.homeY=p.y; if(u.homeScale==null)u.scale=p.scale; u.homeScale=p.scale; };
 C.heroes.forEach((u,i)=>put(u,heroPos(i))); C.enemies.forEach((u,i)=>put(u,enemyPos(i)));
 // spread wide figures by the width they will be drawn at there
 const was=C.enemies.map(u=>u.scale); C.enemies.forEach(u=>{ u.scale=u.homeScale; });
 const xs=enemyXs(C.enemies); C.enemies.forEach((u,i)=>{ u.homeX=xs[i]; u.scale=was[i]; }); }
/** Who stands there, front to back: "Frost Ghoul ×2, Snow Hound". */
function foeNames(units){ /** @type {Map<string,number>} */ const n=new Map(); units.forEach(u=>n.set(u.name,(n.get(u.name)||0)+1));
 return [...n].map(([k,v])=>esc(k)+(v>1?' ×'+v:'')).join(', '); }
/** The opening line of an ordinary fight: the first turn waits until it is read (or tapped away). */
const FIGHT_INTRO=1900;
/** The foes the party fled from: the same wounds, less what they healed, and the same superior. */
function foesKept(enemies,kept){ enemies.forEach((u,i)=>{ if(kept[i].sup)supMake(u);
 u.hp=Math.min(u.maxHp,kept[i].hp+Math.round(u.maxHp*TUNE.combat.fledHeal)); u.dispHp=u.hp; }); }
/** The ranks an ambush finds the party in: below Bright nobody saw it coming and they stand in any order but their own
    (TUNE.exterior.ambushMix); else as they marched. */
function ranksMixed(hs,band=torchBand()){ if(hs.length<2||Math.random()>=TUNE.exterior.ambushMix[band])return hs;
 let out=hs; do{ out=[...hs]; for(let i=out.length-1;i>0;i--){ const j=RI(0,i); [out[i],out[j]]=[out[j],out[i]]; } }
 while(out.every((h,i)=>h===hs[i])); return out; }
/** The heroes of the fight that begins, each still where he walked. */
function heroLine(ambush){ const march=partyHeroes(),line=ambush?ranksMixed(march):march,mixed=line!==march,heroes=line.map(makeHeroUnit);
 if(mixed)heroes.forEach(u=>{ const p=partyPos(march.indexOf(u.hero)); u.x=p.x; u.y=p.y; });
 return {heroes,mixed}; }
/** The foes of a room, as they stand when the party comes. One it fled keeps the same foes and their wounds, less fledHeal of max HP:
 *  no free rerolls, no chip-and-return. */
function foesMade(room,ambush=false){ const kept=ambush?null:room.fled&&room.fled.length?room.fled:room.asleep||null;
 const comp=ambush?enemyComposition({type:'battle'}):kept?kept.map(f=>f.key):enemyComposition(room);
 const hpMul=ambush?1:threatHpMul(room)*(isExterior()&&room.eased||1),enemies=comp.map((k,i)=>makeEnemyUnit(k,i,hpMul));
 if(kept)foesKept(enemies,kept); else if(ambush||room.type!=='boss')supRise(enemies);
 return enemies; }
/** Do foes wait in the open there, by a signpost? Then the party sees them from afar (scene-foes-ahead.js); a boss makes his entrance. */
const foesInSight=r=>!!r&&r.type==='battle'&&!r.cleared&&(isExterior()||summitOn());
/** The party sets out for room `id`: whoever waits there is made now, so that he can come into view with the land. */
function foesAwait(id){ const s=scene(),r=EXP.map.rooms[id],d=EXP.foeDepth; s.foesAhead=null; if(!foesInSight(r))return;
 if(isExterior()&&r.depth!=null)EXP.foeDepth=r.depth; // as strong as arriveExterior would have them
 s.foesAhead={id,exp:EXP,enemies:foesMade(r),heroes:[]}; EXP.foeDepth=d; omenWarm(s.foesAhead.enemies); }
/** The party is there: if it did not walk up (a game opened again), they stand there all the same. */
function foesStand(id){ const A=scene().foesAhead; if(!A||A.exp!==EXP||A.id!==id)foesAwait(id); }
/** Those the party has seen standing in this room; null: nobody yet. */
function foesSeen(room){ const s=scene(),A=s.foesAhead; s.foesAhead=null;
 if(room.asleep&&_sleepers.has(room))return _sleepers.get(room).enemies;
 return A&&A.exp===EXP&&A.id===EXP.room&&foesInSight(room)?A.enemies:null; }
/** A fed soldier went before them (expedition-people.js): foes made before the party got there lose the HP he took from them. */
function foesTire(enemies,k){ enemies.forEach(u=>{ u.maxHp=Math.round(u.maxHp*k); u.hp=u.dispHp=clamp(Math.round(u.hp*k),1,u.maxHp); }); }
/** They come out of the dark, from ahead. */
async function foesCome(enemies){
 const starts=enemies.map((u,i)=>{
  if(u.key==='doll')return{x:u.homeX,y:u.homeY};            // fades in, already watching
  if(u.key==='widow')return{x:u.homeX,y:L.stageTop-40-i*30}; // descends
  if(PORTRAIT)return{x:u.homeX+(i%2?VW*.55:-VW*.55),y:u.homeY-30};
  return{x:VW+120+i*80,y:u.homeY};});
 enemies.forEach((u,i)=>{u.x=starts[i].x;u.y=starts[i].y;u.alpha=0;});
 await tween(1150,e=>{ enemies.forEach((u,i)=>{
   const st=clamp(e*1.25-i*.09,0,1),ee=1-Math.pow(1-st,3);
   u.x=starts[i].x+(u.homeX-starts[i].x)*ee;
   u.y=starts[i].y+(u.homeY-starts[i].y)*ee;
   u.alpha=Math.min(1,st*1.7); }); });
 enemies.forEach(u=>{u.x=u.homeX;u.y=u.homeY;u.alpha=1;}); }
/** The party has seen them stand here all the way: they only take their places (a wide window may shift them a little). */
async function foesReady(enemies){ const from=enemies.map(u=>u.x); enemies.forEach(u=>{ u.alpha=1; u.plateA=0; });
 await tween(500,e=>{ enemies.forEach((u,i)=>{ u.x=from[i]+(u.homeX-from[i])*e; u.y=u.homeY; }); }); }
async function enterRoomCombat(opts){ const s=scene();
 if(EXP.combat||EXP.over||s.busy)return;
 roadPanelsOff(); // a map opened on the way would cover the fight, and a phone has no Map button there to close it
 s.busy=true; s.curioChoice=false; lookWhole(); narrRelease(); hint(''); resolveQueue.length=0; guideReset(); // the road's words are stale once a fight starts
 const roadAmbush=!!(opts&&opts.roadAmbush);
 const room=EXP.map.rooms[EXP.room],{heroes,mixed}=heroLine(roadAmbush);
 const seen=roadAmbush?null:foesSeen(room),enemies=seen||foesMade(room,roadAmbush);
 const ahead=!roadAmbush&&isExterior()&&!!EXP.vanguard&&!room.eased;
 if(ahead){ room.eased=foesEase(room,roadBoardFit(room,true).ratio); EXP.vanguard=false; foesTire(enemies,room.eased); }
 if(!roadAmbush)room.fled=room.asleep=null;
 bookMeet(enemies.map(u=>u.key)); EXP.fought=true; // the trip now counts (see tripWasIdle)
 EXP.combat={heroes,enemies,round:0,queue:[],order:[],activeUid:null,phase:'anim',
  selSkill:null,roomId:EXP.room,provUsed:false,ending:false,roadAmbush,sup:(enemies.find(u=>u.sup)||{key:null}).key};
 recStart(EXP.combat); layoutCombat(); omenWarm(enemies); snapshotCombat([]); save(); // closed right here, the same foes wait
 s.errand=null; s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0; s.walking=0; s.run=false;
 s.suppressAuto=-1; s.transit=null;
 SFX.fight(!roadAmbush&&room.type==='boss'); shake(1.8);
 if(roadAmbush){
  showEvent(Tx('Roadside ambush'),mixed?Tx('Nobody saw them coming in the dark: your ranks are mixed up.')
   :pickNarr('extAmbush'),{icon:'swords',bad:true,ms:FIGHT_INTRO});
 }else if(opts&&opts.opening)showEvent(opts.opening[0],opts.opening[1],{icon:'swords',bad:true,ms:FIGHT_INTRO}); // those who slept
 else{ const boss=room.type==='boss'; // no ambush: these foes hold their ground after a flight
  showEvent(boss?(mission().foeName||place().bossBanner):byPlace(Tx('Foes ahead'),Tx('Foes in the clearing'),Tx('Foes in the room')),
   boss?(mission().foeLine||place().bossLine):(isExterior()?[Tx('A small skirmish ahead.'),
     Tx('Something waits beside the crossroads.'),Tx('A hard fight waits at the crossroads.')][(room.threat||2)-1]
     +(ahead?' '+Tx('The soldier was here before you: the foes are hurt and weary.'):''):
     foeNames(enemies)),{icon:boss?'skull':'swords',bad:true,ms:boss?0:FIGHT_INTRO});
  if(boss&&!mission().foeName)narrate(pickNarr('boss'),0,true);
 }
 updateHUD();
 await (seen?foesReady(enemies):foesCome(enemies));
 if(room.type==='boss'){ const st=enemies.find(u=>BOSS_ACTS[u.key]),act=st&&BOSS_ACTS[st.key];
  if(st){ shake(3); flash(act.flash,.22); SFX.roar(.3);
   groundRing(st,act.col);
   burst(st.x,cy(st),42,act.col,230,.9,3.4);
   updateHUD(); await gsleep(1050); } } // event, ring and burst carry it — camera holds
 s.busy=false; updateHUD();
 if(!G.seenCombat){G.seenCombat=true;saveAside();}
 tut('combat',Tx('The dots on a skill are ranks: gold where it works from, red where it hits.{kbd}',
   {kbd:kbd(Tx('Keys 1–4, ←/→ and Enter work too.'),' ')}));
 await msgHold(); await pressWait(enemies); if(EXP&&EXP.combat)nextRound(); } // no EXP: the player left for the title meanwhile
/** One sentence of what just happened: said to screen readers and kept in the expedition's log. */
function clog(msg){ if(EXP.combat)srSay(msg); expLog(msg); }
function validTargets(actor,skill){ const C=EXP.combat; if(!actor||!skill)return [];
 const foes=actor.side==='hero'?C.enemies:C.heroes;
 const allies=actor.side==='hero'?C.heroes:C.enemies;
 if(skill.to==='self')return [actor];
 if(skill.to==='ally')return allies.filter(u=>!u.dead&&!(u===actor&&skill.fx&&(skill.fx.guard||skill.fx.extra)));
 if(skill.to==='allE')return foes.filter(u=>!u.dead);
 if(skill.to==='allA')return allies.filter(u=>!u.dead);
 return foes.filter((u,i)=>!u.dead&&skill.to.includes(i+1)); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({enterRoomCombat});
