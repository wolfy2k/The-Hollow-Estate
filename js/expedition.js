/* The Hollow Estate · js/expedition.js
   Expedition logic: map generation, traversal between rooms, curios, loot, retreat, finish.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- expedition logic ---------- */
/** The curio table of a mission's location. */
function curioTable(m){ if(m.objective==='captive')return PRISON_CURIOS; const l=missionLocation(m); return l&&l.curios||CURIOS; }
function genMap(mission){ const n=mission.rooms,/** @type {Room[]} */ rooms=[],edges=new Set();
 const cols=Math.ceil(Math.sqrt(n*1.7));
 for(let i=0;i<n;i++)rooms.push({id:i,x:(i%cols)+R(-.22,.22),y:Math.floor(i/cols)+R(-.22,.22),
  type:'empty',visited:false,scouted:false,cleared:false,curio:null});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // foes never push out what the quest promises: two curios and a stash, or all the weather crosses, a stash and a rest
 const kept=mission.objective==='kindle'?mission.need+3:3,goal=+(bossObjective(mission)||mission.objective==='ascent');
 const least=mission.objective==='hunt'?mission.need+1:1; // the Alpha leads `need` packs: one more without it, or there is nothing to track
 const foeShare=mission.asleep?TUNE.expedition.asleep.rooms:TUNE.expedition.foeRooms;
 const battleCount=Math.max(least,Math.min(n-1-goal-kept,Math.round((n-+bossObjective(mission))*foeShare)));
 // A room has at most maxDoors ways on besides the one back (the entrance has none back). Where a thing stands there is a door less:
 // so only two rooms get them all (wide), and those are given to foes below (one where there is only one room of foes).
 const most=TUNE.expedition.maxDoors,ways=Array(n).fill(0),wide=i=>i>0&&ways[i]>most;
 const fits=(...ids)=>ids.every(i=>ways[i]<(i?most+1:most))
  &&ids.filter(i=>i&&ways[i]===most).length+ways.filter((_w,i)=>wide(i)).length<=Math.min(2,battleCount);
 const join=(a,b)=>{ edges.add(Math.min(a,b)+'-'+Math.max(a,b)); ways[a]++; ways[b]++; };
 const inTree=new Set([0]);
 while(inTree.size<n){ let best=null,bd=1e9;
  for(const a of inTree)if(fits(a))for(let b=0;b<n;b++){ if(inTree.has(b))continue;
   const d=dist(rooms[a],rooms[b]); if(d<bd){bd=d;best=[a,b];} }
  join(best[0],best[1]); inTree.add(best[1]); }
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)
  if(dist(rooms[i],rooms[j])<1.45&&Math.random()<.35&&!edges.has(i+'-'+j)&&fits(i,j))join(i,j);
 const edgeList=[...edges].map(s=>s.split('-').map(Number));
 const adj=rooms.map(()=>[]); edgeList.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a);});
 const depth=Array(n).fill(-1); depth[0]=0; const q=[0];
 while(q.length){const a=q.shift(); for(const b of adj[a])if(depth[b]<0){depth[b]=depth[a]+1;q.push(b);}}
 const deep=depth.map((d,i)=>wide(i)?-1:d),far=deep.indexOf(Math.max(...deep)); // the boss, too, needs the place of a door
 rooms[0].type='entrance'; rooms[0].visited=true; rooms[0].cleared=true;
 if(bossObjective(mission))rooms[far].type='boss';
 if(mission.objective==='ascent')rooms[far].peak=true; // the summit cross stays an empty clearing
 const rest=rooms.filter(r=>r.type==='empty'&&!r.peak).sort(()=>Math.random()-.5).sort((a,b)=>+wide(b.id)-+wide(a.id));
 rest.forEach((r,i)=>{ if(i<battleCount)r.type='battle';
  else if(i<battleCount+2)r.type='curio';
  else if(i===battleCount+2)r.type='treasure';
  else if(i===battleCount+3)r.type='rest'; });
 rooms.forEach(r=>{ if(r.type==='curio')r.curio=pick(curioTable(mission).filter(c=>!c.beacon)).key; });
 summitMapRules(mission,rooms,depth,far);
 return {rooms,edges:edgeList,adj,depth}; }
function startExpedition(){ const mission=MISSIONS.find(x=>x.id===UI.mission);
 if(UI.screen==='expedition'&&EXP&&!EXP.over)return;
 const party=/** @type {string[]} */(UI.party.filter(Boolean));
 if(party.length!==4)return;
 UI.prov=fitProv(UI.prov); // never more than the pack limit or what the storehouse holds
 G.party=[...party]; G.last={party:[...party],prov:{...UI.prov},mission:UI.mission};
 for(const k in UI.prov)G.store[k]=Math.max(0,(G.store[k]||0)-(UI.prov[k]||0)); // the pack leaves the storehouse
 audio();
 const isExt=mission.mode==='exterior';
 const sc=isExt?startCampChoice():0; // Endless Path: chosen start camp (0 = village edge)
 const map=isExt?departureMap(sc):genMap(mission),d0=isExt?map.rooms[0].depth||0:0;
 EXP={missionId:mission.id,mode:isExt?'exterior':'interior',tier:isExt?1:mission.tier,locScale:isExt?null:missionScale(mission),
  party:[...party],march:[...party],prov:Object.assign({food:0,oil:0,bandage:0,antivenom:0,key:0,shovel:0,flare:0},UI.prov),
  torch:100,room:0,map,loot:[],gold:0,crests:0,busts:0,relics:0,explored:1,goal:0,storm:0,
  objectiveDone:false,log:[],over:false,combat:null,turns:0,prevRoom:-1,
  depth:d0,maxDepth:d0,foeDepth:d0,startCamp:sc,camp:sc,newBest:false,roadLeg:null,extractedBy:null,
  lookSeed:Math.floor(fxRandom()*997),
  start:Object.fromEntries(party.map(id=>{const h=heroById(id);
   return [id,{stress:Math.round(h.stress),xp:h.xp,level:h.level}];}))};
 const found=sc>0?discoverAtCamp(sc):null; // setting out from a camp is standing there too
 EXP.party.forEach(id=>{const h=heroById(id); h.resolved=false;
  h.breaking=!!h.breaking&&h.stress>=TUNE.stress.resolve;}); // broke on the way home: relief in the village settles it
 const s=scene(); s.errand=null; s.narrSeen={};
 s.camX=0;s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0;s.walking=0;s.facing=1;s.enterT=0;s.dark=0;s.transit=null;
 s.flight=0;s.winded=false;s.boarding=false;
 s.extZ=0;s.extCurve=0;s.extTurn=0;s.extRoadObj=null;s.flareT=0;
 s.suppressAuto=-1;s.curioChoice=false;s.mapOpen=false;s.lightOpen=false;s.lootOpen=false;s.ended=false;s.torchBand=null;s.doorRec=0;s.zoomT=1;s.focusXT=VW/2;
 const te=$('#toast'); if(te)te.className='toast';
 UI.screen='expedition'; routeStop(); save(); render();
 SFX.door();
 showEvent(mission.n,sc>0?Tx('Setting out from Camp {sc}',{sc}):objectiveText(),{icon:'map'});
 narrate(pickNarr(isExt?(sc>0?'extStartCamp':'extStart'):'start'));
 if(found)discoveryFx(found);
 hint(isExt&&boardHint(map.rooms[0])?boardHint(map.rooms[0]):howTo(isExt?Tx('Tap a signpost to march forward{kbd}',{kbd:kbd(`${
   Tx('↑/↓ choose, Enter marches')} · ${Tx('M map')}`)}):(summitOn()?Tx('Tap a signpost to walk on'):
   Tx('Tap a glowing door to walk'))+kbd(`${Tx('←/→ to move')} · ${Tx('M map')}`)));
 tut(isExt?'exterior':'doors',isExt?
   Tx('The road runs forward only. Tap a signpost to march: each one shows the foes or finds ahead.'):(summitOn()?
   Tx('Tap a signpost to walk on.'):Tx('Tap a glowing door to walk.'))+kbd(Tx('M opens the map.'),' ')); }
function serializeExp(){ if(!EXP)return null;
 const {combat,...rest}=EXP; return JSON.parse(JSON.stringify(rest)); }
function deserializeExp(e){ EXP=e; EXP.combat=null; return EXP; }
/* Mid-combat reload fairness: at the start of every combatant's turn (before
   damage-over-time ticks) the fight is snapshotted into EXP.combatState —
   additive save-v1 field. Reloading resumes that exact turn: enemy HP,
   statuses, buffs, ranks and turn order intact, instead of refighting the
   room against fresh horrors. A reload mid-animation rolls back only to the
   current turn's start, provisions included, so nothing is duplicated. What is saved in the middle of a turn goes
   through saveAside (state.js); a hero's death is kept at once (killHero). */
function snapshotCombat(queueIds,extra=false){ const C=EXP&&EXP.combat; if(!C)return;
 EXP.combatState={...combatState(C,queueIds,extra),rec:recMark()};
 EXP.party=C.heroes.filter(u=>!u.dead).map(u=>u.hero.id); }
/** The fight as plain data. */
function combatState(C,queueIds,extra=false){
 const ref=u=>u.side==='hero'?['h',u.hero.id]:['e',C.enemies.indexOf(u)];
 const byUid=id=>unitByUid(id);
 return {v:1,roomId:C.roomId,round:C.round,roadAmbush:!!C.roadAmbush,extra,omen:omenSave(C),sup:C.sup||null,
  heroes:C.heroes.filter(u=>!u.dead).map(u=>({id:u.hero.id,hp:Math.round(u.hp),maxHp:u.maxHp,dd:!!u.dd,
   dots:JSON.parse(JSON.stringify(u.dots)),buffs:JSON.parse(JSON.stringify(u.buffs)),
   stun:!!u.stun,mark:u.mark||0,breaks:resolveQueue.includes(u),rules:ruleState(u)})), // breaks: at the breaking point, not yet told
  enemies:C.enemies.filter(u=>!u.dead).map(u=>({key:u.key,hp:Math.round(u.hp),maxHp:u.maxHp,
   dots:JSON.parse(JSON.stringify(u.dots)),buffs:JSON.parse(JSON.stringify(u.buffs)),
   stun:!!u.stun,mark:u.mark||0,rules:ruleState(u),phase2:!!u.phase2,sup:!!u.sup,tint:u.tint||0})),
  queue:queueIds.map(byUid).filter(u=>u&&!u.dead).map(ref),
  order:(C.order||[]).map(byUid).filter(u=>u&&!u.dead).map(ref)}; }
/** Set the fight up again from its plain data (a reload, a replay); false = nobody is left of one side. */
function combatFrom(cs,roadAmbush){
 const heroes=cs.heroes.map((s2,i)=>{ const h=heroById(s2.id); if(!h)return null;
  h.hp=s2.dd?0:clamp(s2.hp,1,s2.maxHp||maxHp(h));
  const u=makeHeroUnit(h,i); if(s2.maxHp)u.maxHp=s2.maxHp; u.hp=s2.dd?0:s2.hp; u.dispHp=u.hp; u.dd=!!s2.dd;
  u.dots=s2.dots||{}; u.buffs=s2.buffs||[]; u.stun=!!s2.stun; u.mark=s2.mark||0;
  u.x=u.homeX; u.y=u.homeY; u.alpha=1; return u; }).filter(Boolean);
 const enemies=cs.enemies.map((s2,i)=>{ const u=makeEnemyUnit(s2.key,i); if(s2.sup)supMake(u);
  u.hp=clamp(s2.hp,1,s2.maxHp); u.maxHp=s2.maxHp; u.dispHp=u.hp;
  u.dots=s2.dots||{}; u.buffs=s2.buffs||[]; u.stun=!!s2.stun; u.mark=s2.mark||0;
  u.phase2=!!s2.phase2; u.tint=s2.tint||0; u.x=u.homeX; u.y=u.homeY; u.alpha=1; return u; });
 if(!heroes.length||!enemies.length)return false;
 restoreRules(heroes,cs.heroes); restoreRules(enemies,cs.enemies);
 const resolve=r=>r[0]==='h'?heroes.find(u=>u.hero.id===r[1]):enemies[r[1]];
 EXP.combat={heroes,enemies,round:cs.round||0,
  queue:(cs.queue||[]).map(resolve).filter(Boolean).map(u=>u.uid),
  order:(cs.order||[]).map(resolve).filter(Boolean).map(u=>u.uid),
  activeUid:null,phase:'anim',selSkill:null,roomId:EXP.room,provUsed:false,ending:false,roadAmbush,sup:cs.sup||null,
  omen:omenLoad(cs.omen,heroes,enemies),omenSeen:true};
 layoutCombat(); omenWarm(enemies); EXP.combat.enemies.forEach(u=>{u.x=u.homeX;}); // spread wide enemies from the first frame
 if(!cs.queue||cs.queue.length&&!EXP.combat.queue.length)EXP.combat.queue=heroes.concat(enemies).map(u=>u.uid);
 if(!EXP.combat.order.length)EXP.combat.order=[...EXP.combat.queue];
 if(cs.extra)EXP.combat.extra=EXP.combat.queue[0];
 resolveQueue.length=0; heroes.forEach(u=>{ if((cs.heroes.find(s2=>s2.id===u.hero.id)||{}).breaks)resolveQueue.push(u); });
 EXP.party=heroes.map(u=>u.hero.id); return true; }
function resumeCombat(){ const cs=EXP.combatState; if(!cs)return false;
 const room=EXP.map.rooms[EXP.room];
 const isRoadAmbush=!!(cs.roadAmbush&&isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='ambush');
 if(!isRoadAmbush&&(!room||room.cleared||cs.roomId!==EXP.room||(room.type!=='battle'&&room.type!=='boss')))return false;
 if(!combatFrom(cs,isRoadAmbush))return false; recResume(cs.rec);
 const s=scene(); s.errand=null;
 s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0; s.suppressAuto=-1; s.transit=null; s.dark=0;s.flight=0;s.winded=false;
 s.zoom=s.zoomT=1;s.focusX=s.focusXT=VW/2;s.focusY=s.focusYT=(L.stageTop+L.stageBot)/2;s.shake=0;s.stageShift=0;
 showEvent(Tx('The fight resumes'),isExterior()?Tx('The road kept your place, exactly where you left it.'):place().resume,{icon:'swords'});
 updateHUD(); advanceQueue(); return true; }
function mission(){ return MISSIONS.find(m=>m.id===EXP.missionId); }
function partyHeroes(){ return EXP.party.map(heroById).filter(Boolean); }
function objectiveText(){ const m=mission();
 if(isExterior())return `${crossroadsText()} · ${
   Txn(runLastCamp()-(EXP.camp||0),'{n} camp ahead, up to {sum}. Ride home from any of them.',
    '{n} camps ahead, up to {sum}. Ride home from any of them.',{sum:gFmt(runPay(EXP.camp||0,runLastCamp()))})}`;
 if(EXP.objectiveDone)return Tx('Objective complete — return in triumph, or push deeper for more spoils.');
 const sp=summitProgress(m); if(sp)return sp.long;
 if(m.objective==='explore')return Tx('Explore rooms: {explored}/{need}',{explored:EXP.explored,need:m.need});
 if(m.objective==='gather')return Tx('Relics recovered: {relics}/{need}',{relics:EXP.relics,need:m.need});
 return m.objective==='captive'?Tx('Find {foeShort} and free the prisoner.',{foeShort:m.foeShort}):place().bossTask; }
/** Is the objective done now? fought: a fight was just won for it, and the party has already taken that in. */
function checkObjective(fought=false){ const m=mission(); if(EXP.objectiveDone||isExterior())return;
 if(m.objective==='explore'&&EXP.explored>=m.need)EXP.objectiveDone=true;
 if(m.objective==='gather'&&EXP.relics>=m.need)EXP.objectiveDone=true;
 if(summitDone(m))EXP.objectiveDone=true;
 if(EXP.objectiveDone){ SFX.fanfare(); if(!fought)partyWins();
  showEvent(Tx('Objective complete'),Tx('Return in triumph — or let greed decide.'),{icon:'sign'}); narrate(place().doneLine);
  tut('objective',Tx('<b>Return in triumph</b> banks the reward; pushing deeper risks it all for more spoils. Wounded or '
    +'rattled parties should return while they can.'));
  updateHUD(); } }
/** Light band 4 radiant … 0 pitch black (thresholds: TUNE.torch). */
function torchBand(t=EXP.torch){ const B=TUNE.torch; return t>=B.radiant?4:t>=B.bright?3:t>=B.dim?2:t>0?1:0; }
const LIGHT_BANDS=[Tx('Pitch Black'),Tx('Flickering'),Tx('Dim'),Tx('Bright'),Tx('Radiant')];
/** Lowest light value of each band (index = band). */
function torchBandFloor(band){ const B=TUNE.torch; return [0,1,B.dim,B.bright,B.radiant][band]; }
function torchLabel(band=torchBand()){ return LIGHT_BANDS[band]; }
/** What a light band does, most important first: [text, 'good'|'bad'|'none', short text for narrow bars] (read from TUNE). */
function torchEffects(band=torchBand()){ const B=TUNE.torch,ext=isExterior(),sum=!ext&&place().narr==='summit',signs=ext||sum;
 /** @type {(t:string,k:string,s?:string)=>[string,string,string]} */ const e=(t,k,s)=>[t,k,s||t];
 const see=TUNE.exterior.paths.sight[band],walk=stressRoad(B.walkStress[band]);
 const round=stressRoad([B.roundStressDark,B.roundStressDim,B.roundStressLow,0,0][band]);
 const per=ext?Tx('+{walk} stress per crossroads',{walk}):sum?Tx('+{walk} stress per clearing',{walk}):Tx('+{walk} stress per room',{walk});
 const st=[...(walk?[e(per,'bad',Tx('+{walk} stress',{walk}))]:[]),...(round?[e(
   Tx('+{round} stress per fight round',{round}),'bad')]:[])];
 if(ext&&band>2)return [e(Tx('The map shows {n} crossroads ahead',{n:see}),band===4?'good':'none',Tx('Sees {n} ahead',{n:see}))];
 if(band===4)return [e(sum?Tx('Clearings ahead in plain view'):Tx('Rooms ahead in plain view'),'good',
  Tx('Clear view'))];
 if(band===3)return [e(Tx('No effect'),'none')];
 if(band===2)return [...st,e(ext?Tx('Only the next signpost, without your chances or the pay')
  :sum?Tx('Fewer clearings scouted'):Tx('Fewer rooms scouted'),'bad',
  ext?Tx('Signposts dim'):Tx('Less scouting'))];
 if(band===1)return [...st,e(Tx('Foes’ shadows do not say whom they mean'),'bad',Tx('Shadows unclear')),
  e(signs?Tx('Signposts: only foes, finds, tracks'):
   Tx('Doors: only foes, finds, rooms'),'bad',signs?Tx('Signposts: kind only'):Tx('Doors: kind only'))];
 return [...st,e(Tx('No shadow warns of a big attack'),'bad',Tx('No shadows')),
  e(ext?Tx('Signposts unseen'):sum?Tx('Signposts unseen, no scouting'):Tx('Doors unseen, no scouting'),'bad',signs?
   Tx('Signposts unseen'):Tx('Doors unseen')),
  ...(ext||place().narr==='summit'?[e(Tx('Wisps lead astray ({pct}%)',{pct:Math.round(B.strayChance*100)}),'bad',Tx('Wisps'))]:[])]; }
function roomTitle(r){ if(isExterior())return exteriorRoomTitle(r);
 return r.peak?Tx('The Summit Cross'):place().rooms[r.type]||Tx('A Room'); }
function roomFlavor(r){ if(isExterior())return exteriorRoomFlavor(r);
 if(r.slept)return Tx('They sleep on. Nobody breathes until the next door.');
 if(r.cleared&&r.type==='battle')return Tx('The quiet after violence. It never lasts.');
 return r.peak?peakWords():place().flavor[r.type]||pickNarr('room'); }
function expLog(msg){ EXP.log.push(msg); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({startExpedition});
