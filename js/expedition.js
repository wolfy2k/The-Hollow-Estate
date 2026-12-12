/* The Hollow Estate — Ještěd · js/expedition.js
   Expedition logic: map generation, traversal between rooms, curios, loot, retreat, finish.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- expedition logic ---------- */
function genMap(mission){ const n=mission.rooms,rooms=[],edges=new Set();
 const cols=Math.ceil(Math.sqrt(n*1.7));
 for(let i=0;i<n;i++)rooms.push({id:i,x:(i%cols)+R(-.22,.22),y:Math.floor(i/cols)+R(-.22,.22),
  type:'empty',visited:false,scouted:false,cleared:false,curio:null});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const inTree=new Set([0]);
 while(inTree.size<n){ let best=null,bd=1e9;
  for(const a of inTree)for(let b=0;b<n;b++){ if(inTree.has(b))continue;
   const d=dist(rooms[a],rooms[b]); if(d<bd){bd=d;best=[a,b];} }
  edges.add(Math.min(...best)+'-'+Math.max(...best)); inTree.add(best[1]); }
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)
  if(dist(rooms[i],rooms[j])<1.45&&Math.random()<.35)edges.add(i+'-'+j);
 const edgeList=[...edges].map(s=>s.split('-').map(Number));
 const adj=rooms.map(()=>[]); edgeList.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a);});
 const depth=Array(n).fill(-1); depth[0]=0; const q=[0];
 while(q.length){const a=q.shift(); for(const b of adj[a])if(depth[b]<0){depth[b]=depth[a]+1;q.push(b);}}
 const far=depth.indexOf(Math.max(...depth));
 rooms[0].type='entrance'; rooms[0].visited=true; rooms[0].cleared=true;
 if(mission.objective==='boss')rooms[far].type='boss';
 const rest=rooms.filter(r=>r.type==='empty').sort(()=>Math.random()-.5);
 const battleCount=Math.max(2,Math.round(n*.45));
 rest.forEach((r,i)=>{ if(i<battleCount)r.type='battle';
  else if(i<battleCount+2)r.type='curio';
  else if(i===battleCount+2)r.type='treasure';
  else if(i===battleCount+3)r.type='rest'; });
 rooms.forEach(r=>{ if(r.type==='curio')r.curio=pick(CURIOS).n; });
 adj[0].forEach(id=>rooms[id].scouted=true);
 return {rooms,edges:edgeList,adj,depth}; }
function startExpedition(){ const mission=MISSIONS.find(x=>x.id===UI.mission);
 if(UI.screen==='expedition'&&EXP&&!EXP.over)return;
 if(UI.party.length!==4)return;
 if(G.gold<provCost()){ if(typeof narratorModal==='function')narratorModal('The provisions cost more than the estate has in its purse. Trim the pack.','Back'); return; }
 G.last={party:[...UI.party],prov:{...UI.prov},mission:UI.mission};
 G.gold-=provCost(); audio(); startDrone();
 EXP={missionId:mission.id,tier:mission.tier,party:[...UI.party],prov:{...UI.prov},
  torch:100,room:0,map:genMap(mission),loot:[],gold:0,crests:0,busts:0,relics:0,explored:1,
  objectiveDone:false,log:[],over:false,combat:null,turns:0,prevRoom:-1,
  start:Object.fromEntries(UI.party.map(id=>{const h=heroById(id);
   return [id,{stress:Math.round(h.stress),xp:h.xp,level:h.level}];}))};
 EXP.party.forEach(id=>{const h=heroById(id); h.resolved=false;});
 const s=scene(); s.narrSeen={}; s.camX=0;s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0;s.walking=0;s.facing=1;s.enterT=0;s.dark=0;s.corridorA=0;s.bgDip=0;s.wallScroll=0;s.transit=null;
 s.suppressAuto=-1;s.curioChoice=false;s.mapOpen=false;s.ended=false;s.torchBand=null;s.doorRec=0;s.zoomT=1;s.focusXT=VW/2;
 UI.screen='expedition'; save(); render();
 SFX.creak();
 showBanner(mission.n.toUpperCase(),objectiveText(),false,2400);
 narrate(pickNarr(mission.objective==='boss'?'boss':'start'));
 hint('Tap a glowing door to walk · M for map · ←/→ to move');
 tut('doors','Tap a glowing door to walk. M opens the map.'); }
function serializeExp(){ if(!EXP)return null;
 const {combat,...rest}=EXP; return JSON.parse(JSON.stringify(rest)); }
function deserializeExp(e){ EXP=e; EXP.combat=null; return EXP; }
/* Mid-combat reload fairness: at the start of every combatant's turn (before
   damage-over-time ticks) the fight is snapshotted into EXP.combatState —
   additive save-v1 field. Reloading resumes that exact turn: enemy HP,
   statuses, buffs, ranks and turn order intact, instead of refighting the
   room against fresh horrors. A reload mid-animation rolls back only to the
   current turn's start, provisions included, so nothing is duplicated. */
function snapshotCombat(queueIds){ const C=EXP&&EXP.combat; if(!C)return;
 const ref=u=>u.side==='hero'?['h',u.hero.id]:['e',C.enemies.indexOf(u)];
 const byUid=id=>unitByUid(id);
 EXP.combatState={v:1,roomId:C.roomId,round:C.round,
  heroes:C.heroes.filter(u=>!u.dead).map(u=>({id:u.hero.id,hp:Math.round(u.hp),dd:!!u.dd,
   dots:JSON.parse(JSON.stringify(u.dots)),buffs:JSON.parse(JSON.stringify(u.buffs)),
   stun:!!u.stun,stunGuard:!!u.stunGuard,mark:u.mark||0})),
  enemies:C.enemies.filter(u=>!u.dead).map(u=>({key:u.key,hp:Math.round(u.hp),maxHp:u.maxHp,
   dots:JSON.parse(JSON.stringify(u.dots)),buffs:JSON.parse(JSON.stringify(u.buffs)),
   stun:!!u.stun,stunGuard:!!u.stunGuard,mark:u.mark||0,phase2:!!u.phase2,tint:u.tint||0})),
  queue:queueIds.map(byUid).filter(u=>u&&!u.dead).map(ref),
  order:(C.order||[]).map(byUid).filter(u=>u&&!u.dead).map(ref)};
 EXP.party=C.heroes.filter(u=>!u.dead).map(u=>u.hero.id); }
function resumeCombat(){ const cs=EXP.combatState; if(!cs)return false;
 const room=EXP.map.rooms[EXP.room];
 if(!room||room.cleared||cs.roomId!==EXP.room||(room.type!=='battle'&&room.type!=='boss'))return false;
 const heroes=cs.heroes.map((s2,i)=>{ const h=heroById(s2.id); if(!h)return null;
  h.hp=s2.dd?0:clamp(s2.hp,1,maxHp(h));
  const u=makeHeroUnit(h,i); u.hp=s2.dd?0:s2.hp; u.dispHp=u.hp; u.dd=!!s2.dd;
  u.dots=s2.dots||{}; u.buffs=s2.buffs||[]; u.stun=!!s2.stun; u.stunGuard=!!s2.stunGuard; u.mark=s2.mark||0;
  u.x=u.homeX; u.y=u.homeY; u.alpha=1; return u; }).filter(Boolean);
 const enemies=cs.enemies.map((s2,i)=>{ const u=makeEnemyUnit(s2.key,i);
  u.hp=clamp(s2.hp,1,s2.maxHp); u.maxHp=s2.maxHp; u.dispHp=u.hp;
  u.dots=s2.dots||{}; u.buffs=s2.buffs||[]; u.stun=!!s2.stun; u.stunGuard=!!s2.stunGuard; u.mark=s2.mark||0;
  u.phase2=!!s2.phase2; u.tint=s2.tint||0; u.x=u.homeX; u.y=u.homeY; u.alpha=1; return u; });
 if(!heroes.length||!enemies.length)return false;
 const resolve=r=>r[0]==='h'?heroes.find(u=>u.hero.id===r[1]):enemies[r[1]];
 EXP.combat={heroes,enemies,round:cs.round||1,
  queue:(cs.queue||[]).map(resolve).filter(Boolean).map(u=>u.uid),
  order:(cs.order||[]).map(resolve).filter(Boolean).map(u=>u.uid),
  activeUid:null,phase:'anim',selSkill:null,log:[],roomId:EXP.room,provUsed:false,ending:false};
 layoutCombat(); EXP.combat.enemies.forEach(u=>{u.x=u.homeX;}); // spread wide enemies from the first frame
 if(!EXP.combat.queue.length)EXP.combat.queue=heroes.concat(enemies).map(u=>u.uid);
 if(!EXP.combat.order.length)EXP.combat.order=[...EXP.combat.queue];
 EXP.party=heroes.map(u=>u.hero.id);
 const s=scene(); s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0; s.suppressAuto=-1; s.transit=null; s.corridorA=0;s.bgDip=0;
 s.zoom=s.zoomT=1;s.focusX=s.focusXT=VW/2;s.focusY=s.focusYT=(L.stageTop+L.stageBot)/2;s.shake=0;s.stageShift=0;
 setDroneIntensity(true);
 showBanner('THE FIGHT RESUMES','Round '+EXP.combat.round+' — exactly where the lantern left it.',true,1900);
 narrate('The house kept your place. It is courteous that way.',3800);
 updateHUD(); advanceQueue(); return true; }
function mission(){ return MISSIONS.find(m=>m.id===EXP.missionId); }
function partyHeroes(){ return EXP.party.map(heroById).filter(Boolean); }
function objectiveText(){ const m=mission();
 if(EXP.objectiveDone)return 'Objective complete — return in triumph, or push deeper for loot.';
 if(m.objective==='explore')return `Explore rooms: ${EXP.explored}/${m.need}`;
 if(m.objective==='gather')return `Relics recovered: ${EXP.relics}/${m.need}`;
 return 'Find and dismiss the Hollow Steward.'; }
function checkObjective(){ const m=mission(); if(EXP.objectiveDone)return;
 if(m.objective==='explore'&&EXP.explored>=m.need)EXP.objectiveDone=true;
 if(m.objective==='gather'&&EXP.relics>=m.need)EXP.objectiveDone=true;
 if(EXP.objectiveDone){ SFX.bell(); scene().celebrate=1.6;
  showBanner('OBJECTIVE COMPLETE','Return in triumph — or let greed decide.',false,2600);
  narrate('The objective is met. The manor, graciously, permits you to leave. Greed, as ever, suggests otherwise.');
  tut('objective','Objective complete. Return in Triumph banks the reward; pushing deeper risks it all for more loot. Wounded or rattled parties should take the win.',5600);
  updateHUD(); } }
function torchBand(){ const t=EXP.torch; return t>=75?4:t>=50?3:t>=25?2:t>0?1:0; } // 4 radiant … 0 pitch black
function torchLabel(){ const t=EXP.torch;
 return t>=75?'Radiant':t>=50?'Bright':t>=25?'Dim':t>0?'Flickering':'Pitch Black'; }
function roomTitle(r){ return {entrance:'The Entrance Hall',battle:'A Room That Objects',curio:'Something Curious',
 treasure:'The Strongroom',rest:'A Servants’ Rest',boss:'The Steward’s Hall',empty:'An Empty Room'}[r.type]||'A Room'; }
function roomFlavor(r){ if(r.cleared&&r.type==='battle')return 'The quiet after violence. It never lasts.';
 const fixed={entrance:'Coats still hang by the door. One of them is warm.',
  battle:'Something in here has been waiting with great patience.',
  curio:'The house leaves its curiosities where the curious will find them.',
  treasure:'Locks upon locks, and the smell of old money.',
  rest:'Beds made with hospital corners. Someone still makes them.',
  boss:'Keys hang in rows, each labelled in a careful hand. One label bears your name.'};
 return fixed[r.type]||pickNarr('room'); }
function expLog(msg){ EXP.log.push(msg); }
function useOil(){ if(EXP.prov.oil<=0||scene().busy)return; EXP.prov.oil--;
 EXP.torch=clamp(EXP.torch+25,0,100); SFX.sparkle();
 const fp=partyPos(0); motes(fp.x+40,fp.y-L.sprite*.5,26,'255,190,90');
 floater(fp.x+40,fp.y-L.sprite-44,'+25 light','255,210,120',26);
 narrate('Oil feeds the lantern. Shadows retreat to a respectful distance.',3000);
 save(); updateHUD(); }
function eatFood(){ if(EXP.prov.food<4||scene().busy)return; EXP.prov.food-=4;
 partyHeroes().forEach((h,i)=>{h.hp=Math.min(maxHp(h),h.hp+RI(3,6));h.stress=Math.max(0,h.stress-5);
  const pp=partyPos(i); floater(pp.x,pp.y-L.sprite*pp.scale-40,'+HP −stress','140,255,170',20);});
 SFX.heal(); narrate('A cold meal, eaten quickly. It helps more than it should.',3000);
 save(); updateHUD(); }
/* ---- traversal motion model -------------------------------------------
   One coherent forward journey: the party holds its staging position
   (screen x never moves backward) and the world streams past against
   the travel direction in physical planes (see PARALLAX): far hall
   slowest, then the wall plane — corridor painting and dressing
   together at one identical velocity — then floor seams at full
   travel, foreground wisps fastest. Every layer monotonic, no layer
   changes speed mid-transition, and the stride phase is locked to
   ground distance so feet never slide against the floor. Doors and
   room objects are part of their room's wall plane: the origin room
   (painting, props, doors, object) scrolls away behind the party at
   wall velocity on departure, the corridor between the beats is
   doorless pure travel, and the destination room scrolls in from
   ahead at the same wall velocity on arrival, its doors settling at
   staging as the party stops (see transitOff/roomPan). Doors never
   stick to the party and never move against their painting.
   Room->corridor->room crossfades are driven by TRAVELLED DISTANCE,
   not time: each runs over a 200px stretch of ground starting 70px
   into the leg (and ending 70px before arrival), which the eased
   stride covers in ~670ms. The corridor leg itself is 1860px over
   5.1s (lengthened from 1240px / 3.4s at the same party pace —
   distance and duration scaled together, so stride speed is
   unchanged and the extra length is pure corridor middle between
   the two fades). The old time-based
   fade (first/last 16% of the clock) ran while the ease-in/out had
   the party barely moving — both paintings ghosted through each
   other almost stationary, the single weirdest part of the old
   transition. At full stride, with the background-only lantern dip
   peaking mid-fade, the blend reads as passing through shadow.
   No camera lean that later eases back, no mid-corridor stop: the
   corridor event fires while the party keeps walking. */
function stepTick(s,last){ const si=Math.floor(s.walkPhase/Math.PI);
 if(si!==last.v){last.v=si;s.stepAlt=!s.stepAlt;SFX.step(s.stepAlt);} }
async function walkTravel(dir,dist,dur,onMid,transit){
 const s=scene(),cam0=s.camX,ph0=s.walkPhase,door0=s.doorOff,wall0=s.wallScroll;
 s.walking=dir; s.facing=dir;
 s.transit=transit?{...transit,dir,dist,p:0,travelled:0,cam0,door0}:null;
 const ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const last={v:Math.floor(ph0/Math.PI)}; let mid=false;
 await tween(dur*(reducedMotion()?.55:1),(e,p)=>{
  const travelled=dist*e; // eased distance: gentle start/stop, never reverse
  s.camX=cam0+dir*travelled;
  if(s.transit){ s.transit.p=p; s.transit.travelled=travelled; }
  // wall plane: corridor painting, dressing, room painting and doors
  // all share this one velocity — doors recede with the origin room,
  // approach with the destination room, absent in between. doorOff
  // always means "where the doors are", landing on exactly 0.
  s.doorOff=s.transit?transitOff(s):door0-dir*travelled*PARALLAX.wall;
  s.wallScroll=wall0+dir*travelled*PARALLAX.wall;
  s.walkPhase=ph0+travelled/26;
  // departure fade over travelled 70..270, arrival over the mirrored
  // stretch (~670ms each at corridor pace, whatever the leg length);
  // the dip peaks at each fade's midpoint (background only, applied
  // in drawBG — the party's light never flickers)
  const fadeIn=(travelled-70)/200,fadeOut=(dist-travelled-70)/200;
  s.corridorA=Math.min(ss(fadeIn),ss(fadeOut));
  s.bgDip=.26*Math.max(Math.sin(Math.PI*clamp(fadeIn,0,1)),
                       Math.sin(Math.PI*clamp(fadeOut,0,1)));
  stepTick(s,last);
  if(!mid&&p>=.5){mid=true; if(onMid)onMid();}
 });
 s.walking=0; s.corridorA=0;s.bgDip=0; }
/* Walk back to staging after investigating an object: a deliberate leg
   facing the way they walk, world streaming the other way — never a
   silent slide backward. */
async function returnWalk(dur=850){ const s=scene();
 if(s.partyOff===0&&s.doorOff===0)return;
 const off0=s.partyOff,door0=s.doorOff,cam0=s.camX,camDelta=s.approachCam||0,wall0=s.wallScroll;
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 const dist=Math.abs(off0)*(PORTRAIT?.22:1)+Math.abs(camDelta)+110;
 s.walking=-1; s.facing=-1;
 await tween(dur*(reducedMotion()?.55:1),e=>{
  s.partyOff=off0*(1-e); s.partyOffT=s.partyOff;
  s.doorOff=door0*(1-e);
  s.wallScroll=wall0-(s.doorOff-door0); // wall plane stays in lockstep
  s.camX=cam0-camDelta*e;
  s.walkPhase=ph0+dist*e/26;
  stepTick(s,last);
 });
 s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0; s.walking=0; }
/* Enter staging from off to the left (after a fight): walk in facing
   forward, plates hidden until they stand still. */
async function walkIn(){ const s=scene(),off0=s.partyOff;
 if(!off0)return;
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 s.walking=1; s.facing=1;
 await tween(780*(reducedMotion()?.55:1),e=>{
  s.partyOff=off0*(1-e); s.partyOffT=s.partyOff;
  s.walkPhase=ph0+(Math.abs(off0)*(PORTRAIT?.22:1)+150)*e/26;
  stepTick(s,last);
 });
 s.partyOff=0; s.partyOffT=0; s.walking=0; }
async function corridorEvent(id,wasVisited){ const s=scene();
 EXP.torch=clamp(EXP.torch-RI(6,9),0,100);
 if(EXP.torch<45)tut('torch','The lantern is fading. Darkness makes horrors crueller — and loot richer. Burn Oil from the action bar (or in combat, free once per turn) to push the light back up.');
 if(EXP.torch<=0)partyHeroes().forEach(h=>addStress(h,4,'the dark'));
 const roll=Math.random();
 if(!wasVisited&&roll<.15){ // trap — telegraphed a breath before it springs
  const heroes=partyHeroes(),idx=RI(0,heroes.length-1),h=heroes[idx],dmg=RI(3,7);
  const wp=partyPos(idx);
  floater(wp.x,wp.y-L.sprite-30,'⚠ something glints in the frost…','#ffd76a',21);
  SFX.creak(); await gsleep(620);
  const tp=partyPos(idx); s.trapX=tp.x; s.trapY=tp.y; s.trapT=.9; s.recoilHero=h.id; s.recoilT=.7;
  SFX.trap(); flash('255,60,40',.3); shake(3.6);
  h.hp=Math.max(1,h.hp-dmg); addStress(h,6,'a trap');
  floater(s.trapX,s.trapY-L.sprite-42,'TRAP! −'+dmg+' HP','#ff8a7a',30);
  burst(s.trapX,s.trapY-22,26,'255,120,90',220,.6,3.4);
  narrate(`A frost-rimed snare snaps shut on ${h.name}. The corridor approves of itself.`,3600);
  expLog(`Trap: ${esc(h.name)} takes ${dmg}.`);
 } else if(roll<.25){ // hunger
  if(EXP.prov.food>=4){ EXP.prov.food-=4;
   narrate('Hunger. The party eats in silence, listening to the house listen back.',3400);
   partyHeroes().forEach((h,i)=>{const pp=partyPos(i);motes(pp.x,pp.y-L.sprite*.55,8,'255,220,160');});
  } else { partyHeroes().forEach(h=>{h.hp=Math.max(1,h.hp-3);addStress(h,8,'hunger');});
   SFX.stress(); flash('120,90,200',.22);
   narrate('Hunger gnaws. No food remains. Everyone suffers.',3600); }
 } else if(!wasVisited&&roll<.44){ // scout
  EXP.map.adj[id].forEach(n=>EXP.map.rooms[n].scouted=true);
  SFX.sparkle(); narrate('Scouted! The way ahead is briefly, mercifully clear.',3200);
 }
 updateHUD(); }
async function moveToRoom(id){ const s=scene();
 if(s.busy||EXP.combat||EXP.over||s.ended)return;
 if(!EXP.map.adj[EXP.room].includes(id))return;
 s.busy=true; s.curioChoice=false; s.retreatConfirm=false; hint('Walking the corridor… tap to hurry');
 // if they were up at a curio, they first walk back to staging facing
 // that way — the forward leg then starts clean, never drifting back
 if(s.partyOff!==0||s.doorOff!==0)await returnWalk();
 const from=EXP.map.rooms[EXP.room],to=EXP.map.rooms[id];
 const dir=to.x<from.x-.35?-1:1;
 const wasVisited=to.visited;
 s.zoomT=1; s.focusXT=VW/2; // camera holds still; the world does the moving
 SFX.creak(); updateHUD();
 // corridor leg: 1860px in 5.1s (was 1240px / 3.4s) — same pace,
 // half again as much corridor; torch/event cost is per transition
 // (corridorEvent, mid-walk), so the longer walk changes no balance
 await walkTravel(dir,1860,5100,()=>{ corridorEvent(id,wasVisited); },
  {from:EXP.room,to:id});
 // arrive: destination doors/object have scrolled in from ahead with
 // the room painting and settled at staging (doorOff exactly 0, pan
 // exactly camX*far), so switching the room here (and making those
 // doors interactive) is invisible — no pop, no residual motion
 EXP.prevRoom=EXP.room; EXP.room=id; EXP.turns++;
 s.transit=null; s.corridorA=0;s.bgDip=0;
 s.doorOff=0; s.partyOff=0; s.partyOffT=0; s.approachCam=0;
 s.dark=0; s.enterT=1; s.zoomT=1; s.focusXT=VW/2;
 if(!wasVisited){ to.visited=true; EXP.explored++;
  EXP.map.adj[id].forEach(n=>{ if(Math.random()<.4)EXP.map.rooms[n].scouted=true; }); }
 s.busy=false; save(); updateHUD(); checkObjective();
 if(to.type==='boss'&&!to.cleared){ narrate(roomFlavor(to),4200); await gsleep(900); enterRoomCombat(); }
 else if(to.type==='battle'&&!to.cleared){ await gsleep(420); enterRoomCombat(); }
 else { narrate(roomFlavor(to),3800);
  if((to.type==='curio'||to.type==='treasure'||to.type==='rest')&&!to.cleared)
   hint('Tap the glowing object to investigate');
  else hint('Tap a door to walk on'); } }
function addStress(h,amt,why){ const st=heroStats(h);
 const real=Math.round(amt*(1-st.stressRes/100));
 h.stress=clamp(h.stress+real,0,200);
 if(h.stress>=200){ h.stress=170; h.hp=0;
  expLog(`${esc(h.name)}’s heart gives out!`); SFX.death(); }
 return real; }
function gainLoot(kind,x){ x=x||objectX(); const t=EXP.tier,dark=EXP.torch<25?1.5:1,s=scene();
 s.lootPop=true; setTimeout(()=>{if(EXP&&UI.screen==='expedition')updateHUD();},30);
 if(kind==='loot'){ const g=Math.round(RI(55,115)*t*dark); EXP.gold+=g; SFX.coin();
  floater(x,objTopY(8),'+'+g+' gold','#ffd76a',32); burst(x,L.objFloor-L.sprite*.5,30,'255,215,106',200,.8,3.4);
  return `+${g} gold.`; }
 if(kind==='lootSmall'){ const g=Math.round(RI(25,60)*dark); EXP.gold+=g; SFX.coin();
  floater(x,objTopY(8),'+'+g+' gold','#ffd76a',28); return `+${g} gold.`; }
 if(kind==='heirloom'){ if(Math.random()<.5){const n=RI(1,2);EXP.crests+=n;
   floater(x,objTopY(8),'◆ +'+n+' crests','#7fd4c9',28); return '+crests.';}
  const n=RI(1,2);EXP.busts+=n; floater(x,objTopY(8),'♟ +'+n+' busts','#c9a7e8',28); return '+busts.'; }
 if(kind==='trinket'){ const unowned=TRINKETS.filter(x2=>!G.trinkets.includes(x2.id)&&!EXP.loot.includes(x2.n));
  if(unowned.length&&EXP.loot.length<8){ const tr=pick(unowned); EXP.loot.push(tr.n);
   SFX.sparkle(); floater(x,objTopY(8),'✦ '+tr.n,'#7fd4c9',26);
   burst(x,L.objFloor-L.sprite*.5,36,'127,212,201',190,.9,3.2);
   return `Trinket found: ${tr.n} (${tr.d}).`; }
  const g=RI(60,120); EXP.gold+=g; floater(x,objTopY(8),'+'+g+' gold','#ffd76a',28);
  return `+${g} gold.`; }
 return ''; }
async function approachObject(){ const s=scene(),room=EXP.map.rooms[EXP.room];
 if(s.busy||EXP.combat||s.curioChoice)return;
 if(!((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared))return;
 s.busy=true; s.facing=1; hint(''); updateHUD();
 // party steps toward the object while the room streams past: in
 // portrait the party barely translates (it already spans the width —
 // shifting it pushed the 4th hero and plate off-screen), the object
 // and doors come to meet them instead. Doors are in the room wall,
 // so their shift is exactly the painting's shift (-camDelta*far,
 // since the standing painting pans at camX*far): doors, object and
 // painting move as one background, never with the party.
 const camDelta=PORTRAIT?120:250,doorDelta=-camDelta*PARALLAX.far;
 // landscape: stop SHORT of the object. The object itself slides left by
 // doorDelta during the walk, so aim at where it will END, minus its half
 // width and the front hero's half width (the old fixed 118px ran the
 // knight into the table). Clamped to the old travel range.
 const kO=clamp(L.sprite/272,.52,1.18),stopGap=108*kO+L.sprite*.2+28;
 const offT=PORTRAIT?27:clamp(objectX()+doorDelta-stopGap-VW*.445,60,260);
 const off0=s.partyOff,door0=s.doorOff,cam0=s.camX,ph0=s.walkPhase,wall0=s.wallScroll;
 const last={v:Math.floor(ph0/Math.PI)};
 const dist=camDelta+Math.abs(offT-off0)*(PORTRAIT?.22:1);
 s.approachCam=camDelta; s.walking=1;
 await tween(1300*(reducedMotion()?.55:1),e=>{
  s.partyOff=off0+(offT-off0)*e; s.partyOffT=s.partyOff;
  s.doorOff=door0+doorDelta*e;
  s.wallScroll=wall0-(s.doorOff-door0); // keep wall bookkeeping in step
  s.camX=cam0+camDelta*e;
  s.walkPhase=ph0+dist*e/26;
  stepTick(s,last);
 });
 s.walking=0; s.busy=false;
 if(room.type==='curio'){ s.curioChoice=true; updateHUD();
  const curio=CURIOS.find(c=>c.n===room.curio)||CURIOS[0];
  narrate(curio.d,5200);
  hint(G.seenCurio?'Choose how to investigate':'Curios reward the prepared — the right provision makes them safe');
  if(!G.seenCurio){G.seenCurio=true;save();}
  tut('curio','Curios are gambles with the odds written plainly. The right provision — a key, a shovel — turns most of them safe. Leaving one be is also a choice, and often a wise one.');
  return; }
 if(room.type==='treasure')openTreasure();
 if(room.type==='rest')restRoom(); }
async function leaveCurio(){ const s=scene(); if(s.busy)return;
 s.curioChoice=false; s.busy=true; hint(''); updateHUD();
 await returnWalk();
 s.busy=false; updateHUD(); hint('Tap a door to walk on'); }
async function resolveCurio(useItem){ const s=scene(),room=EXP.map.rooms[EXP.room];
 const curio=CURIOS.find(c=>c.n===room.curio)||CURIOS[0];
 if(s.busy)return;
 if(useItem&&curio.item){ if(EXP.prov[curio.item]<=0)return; EXP.prov[curio.item]--; }
 s.curioChoice=false; s.busy=true; hint(''); updateHUD();
 // interaction animation: crouch + sparkle / creak
 SFX.creak(); burst(objectX(),L.objFloor-L.sprite*.5,22,'255,220,160',130,.7,3);
 await gsleep(650);
 room.cleared=true;
 const table=useItem&&curio.withItem?curio.withItem:curio.bare;
 /** @type {any[][]} */ const outcomes=table; // rows are [kind, weight, ...]
 let roll=Math.random(),outcome=outcomes[outcomes.length-1];
 for(const o of outcomes){ if(roll<o[1]){outcome=o;break;} roll-=o[1]; }
 const [kind,,text]=outcome; let extra='';
 const heroes=partyHeroes(),hi=RI(0,heroes.length-1),h=heroes[hi];
 const hpos=partyPos(hi),hx=hpos.x,hy=hpos.y-L.sprite*hpos.scale-42;
 if(kind==='loot'||kind==='lootSmall'||kind==='heirloom')extra=gainLoot(kind);
 else if(kind==='trap'||kind==='hurt'){ const d=RI(4,9); h.hp=Math.max(1,h.hp-d); addStress(h,8,'a trap');
  s.trapX=objectX()-56;s.trapY=L.objFloor;s.trapT=.9;s.recoilHero=h.id;s.recoilT=.7;
  SFX.trap();flash('255,60,40',.3);shake(3.6);
  floater(hx,hy,'−'+d+' HP','#ff8a7a',32);
  extra=`${h.name} takes ${d} damage.`; }
 else if(kind==='stress'){ const real=addStress(h,RI(12,20),'a curio');
  SFX.stress(); floater(hx,hy,'+'+real+' stress','#d8b8ff',28);
  burst(hx,hy+96,20,'160,120,220',120,.8,3);
  extra=`${h.name} is shaken.`; }
 else if(kind==='stressHeal'){ h.stress=Math.max(0,h.stress-18);
  SFX.heal(); floater(hx,hy,'−18 stress','#bfe3ff',28);
  motes(hx,hy+96,22,'160,220,255'); extra=`${h.name} breathes easier.`; }
 else if(kind==='heal'){ heroes.forEach((x,i)=>{x.hp=Math.min(maxHp(x),x.hp+RI(2,5));
   const pp=partyPos(i); motes(pp.x,pp.y-L.sprite*.55,12,'140,255,170');});
  SFX.heal(); const fp0=partyPos(0); floater(fp0.x-40,fp0.y-L.sprite-48,'Party recovers','#8affb0',28);
  extra='The party recovers a little health.'; }
 else if(kind==='disease'){ addStress(h,10,'the cold');
  if(!h.quirks.includes('Frail'))h.quirks.push('Frail');
  SFX.stress(); floater(hx,hy,'Frail','#ffab9e',30);
  extra=`${h.name} gains the flaw: Frail.`; }
 else if(kind==='quirk'){ const q=Math.random()<.5?pick(QUIRKS_POS):pick(QUIRKS_NEG);
  if(!h.quirks.includes(q.n))h.quirks.push(q.n);
  SFX.sparkle(); floater(hx,hy,q.n,QUIRKS_POS.includes(q)?'#7fd4c9':'#ffab9e',28);
  extra=`${h.name} gains: ${q.n} (${q.d}).`; }
 if(mission().objective==='gather'){ EXP.relics++;
  floater(objectX(),objTopY(16),'Relic '+EXP.relics+'/'+mission().need,'#7fd4c9',28);
  extra+=` A family relic recovered.`; }
 narrate(text+(extra?' '+extra:''),5600);
 expLog(`${curio.n}: ${text} ${extra}`);
 await gsleep(900);
 await returnWalk();
 s.busy=false; save(); updateHUD(); checkObjective();
 hint('Tap a door to walk on'); }
async function openTreasure(){ const s=scene(),room=EXP.map.rooms[EXP.room];
 s.busy=true; updateHUD(); SFX.creak();
 burst(objectX(),L.objFloor-L.sprite*.5,34,'255,215,106',210,.9,3.6); SFX.sparkle();
 await gsleep(600); room.cleared=true;
 let msg=gainLoot('loot'); await gsleep(380);
 msg+=' '+gainLoot('heirloom');
 if(Math.random()<.55){await gsleep(380); msg+=' '+gainLoot('trinket');}
 if(mission().objective==='gather'){ EXP.relics++;
  floater(objectX(),objTopY(16),'Relic '+EXP.relics+'/'+mission().need,'#7fd4c9',28);
  msg+=' A family relic recovered.'; }
 narrate('The strongroom yields its hoard. '+msg,5200);
 expLog('Strongroom: '+msg);
 await gsleep(800); await returnWalk(); s.busy=false;
 save(); updateHUD(); checkObjective(); hint('Tap a door to walk on'); }
async function restRoom(){ const s=scene(),room=EXP.map.rooms[EXP.room];
 s.busy=true; updateHUD(); room.cleared=true;
 partyHeroes().forEach((h,i)=>{ h.hp=Math.min(maxHp(h),h.hp+RI(4,8));
  h.stress=Math.max(0,h.stress-12);
  const pp=partyPos(i);
  motes(pp.x,pp.y-L.sprite*.55,18,'255,220,170');
  floater(pp.x,pp.y-L.sprite*pp.scale-42,'+HP −12 stress','#ffe9b8',21); });
 EXP.torch=clamp(EXP.torch+15,0,100);
 SFX.heal(); narrate('A stolen rest among made beds. Wounds dressed, nerves mended, lantern trimmed.',5200);
 await gsleep(1100); await returnWalk(); s.busy=false;
 save(); updateHUD(); hint('Tap a door to walk on'); }
function retreat(){ if(EXP.over||scene().busy||EXP.combat)return;
 partyHeroes().forEach(h=>addStress(h,10,'retreat'));
 finishExpedition(false,true); }
function finishExpedition(success,retreated=false){ if(EXP.over)return; EXP.over=true;
 const s=scene(); s.ended=true; s.busy=false; hint('');
 const m=mission(),survivors=partyHeroes();
 let reward=0;
 if(success){ reward=m.reward; G.missionsDone++;
  if(G.missionsDone>=3)G.bossUnlocked=true;
  if(m.objective==='boss')G.campaignWon=true; }
 const totalGold=EXP.gold+reward;
 G.gold+=totalGold; G.crests+=EXP.crests; G.busts+=EXP.busts;
 G.stats=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 G.stats.expeditions++; G.stats.goldEarned+=totalGold;
 if(retreated)G.stats.retreats++; if(!success&&!retreated)G.stats.wipes++;
 EXP.combatState=null;
 const newTrinkets=[];
 EXP.loot.forEach(name=>{ const t=TRINKETS.find(x=>x.n===name);
  if(t&&!G.trinkets.includes(t.id)){G.trinkets.push(t.id);newTrinkets.push(t.n);} });
 const notes=[]; const heroRows=[];
 survivors.forEach(h=>{ const st0=(EXP.start&&EXP.start[h.id])||{stress:Math.round(h.stress),xp:h.xp,level:h.level};
  const xpGain=success?3:2;
  const gained=[]; // quirks earned on this return, shown as chips on the hero's row
  h.xp+=xpGain;
  const newLevel=clamp(Math.floor(h.xp/4),0,3);
  if(newLevel>h.level){h.level=newLevel;notes.push(`${esc(h.name)} reaches Resolve ${newLevel}.`);}
  h.hp=maxHp(h);
  if(Math.random()<.4){ const q=Math.random()<.55?pick(QUIRKS_POS):pick(QUIRKS_NEG);
   if(!h.quirks.includes(q.n)){h.quirks.push(q.n);gained.push(q.n);} }
  if(h.stress<100&&h.affliction&&Math.random()<.3){notes.push(`${esc(h.name)} shakes off ${h.affliction}.`);h.affliction=null;}
  h.virtue=null;
  // summary row: bust, XP, a small stress bar with the change coloured, new quirks as chips
  const s1=Math.round(h.stress),d=s1-st0.stress,dc=d<0?'down':d>=50?'up hi':d>0?'up':'';
  heroRows.push(`<div class="sum-hero">${portraitHTML(h.cls)}
   <div class="sh-main"><div class="sh-top"><b class="hname">${esc(h.name)}</b><span class="small">${CLASSES[h.cls].name} · +${xpGain} XP${newLevel>st0.level?' · <b class="gold">Resolve '+newLevel+'</b>':''}</span></div>
    <div class="sh-stress"><div class="bar stressbar${s1>=100?' hot':''}" role="img" aria-label="Stress ${s1} of 200"><i style="width:${clamp(s1/2,0,100)}%"></i></div>
     <span class="sh-delta ${dc}">${st0.stress} → ${s1} (${d>0?'+':''}${d})</span></div>
    <div>${h.affliction?`<span class="tag aff">${h.affliction}</span>`:''}${gained.map(n=>{const pos=QUIRKS_POS.some(x=>x.n===n);return `<span class="tag ${pos?'pos':'neg'}" title="${(quirkObj(n)||{}).d||''}">${pos?'+':'−'} ${n}</span>`;}).join('')}</div></div></div>`); });
 G.roster.forEach(h=>h.resting=false);
 G.reliefUsed={tavern:0,abbey:0}; G.week++; refreshCoach();
 const wasBoss=m.objective==='boss'&&success;
 const lootCrests=EXP.crests,lootBusts=EXP.busts,dead=G.graveyard.length;
 save();
 const sum=$('#summary');
 const title=wasBoss?'THE STEWARD IS DISMISSED':success?'EXPEDITION COMPLETE':retreated?'A PRUDENT RETREAT':'THE PARTY IS LOST';
 const line=wasBoss?'The keys fall silent, one by one, like a household finally allowed to sleep. Above the ridge, Ještěd’s light burns on — and for the first time in thirty winters, the manor’s windows answer with honest darkness.'
  :success?pickNarr('victory'):retreated?pickNarr('retreat')
  :'No lantern returns from the manor tonight. The village lights another, and the stagecoach — punctual as grief — brings fresh hopefuls. The campaign endures.';
 if(success)SFX.bell(); else SFX.stress();
 if(sum){ sum.hidden=false;
  sum.innerHTML=`<div class="sum-box">${wasBoss?`<img class="ending-art" src="assets/title.webp" alt="The manor beneath Ještěd, its windows dark at last">`:''}<h2>${title}</h2>
   <p class="narrator" style="margin:14px 0">“${line}”</p>
   ${wasBoss?campaignRecapHTML():''}
   <p><span class="gold">+${totalGold} gold</span> <span class="small">(${EXP.gold} found${reward?' + '+reward+' objective reward':''})</span> · ◆ +${lootCrests} crests · ♟ +${lootBusts} busts${EXP.relics?' · ✦ '+EXP.relics+' relics':''}</p>
   <p class="small" style="margin-top:4px">${EXP.explored} room${EXP.explored===1?'':'s'} explored · ${EXP.turns} corridor${EXP.turns===1?'':'s'} walked · torch ${Math.round(EXP.torch)}% on return</p>
   <div class="sum-heroes">${heroRows.join('')}</div>
   ${newTrinkets.length?`<p style="margin-top:6px">✦ Trinket: ${newTrinkets.join(', ')}</p>`:''}
   ${dead?`<p class="small" style="margin-top:8px">Graves in the churchyard: ${dead}</p>`:''}
   ${notes.length?`<p class="small" style="margin-top:8px">${notes.join('<br>')}</p>`:''}
   <div class="row sum-actions" style="justify-content:center;margin-top:18px">
   <button class="primary" style="font-size:16px;padding:13px 30px" data-act="returnToVillage">${wasBoss?'Rule the Quiet Estate':'Return to the Village'}</button>
   ${wasBoss?`<button style="font-size:15px;padding:13px 24px" data-act="confirmNewCampaign">Begin a New Campaign</button>`:''}
   </div>
   ${wasBoss?'<p class="small" style="margin-top:10px">The estate is yours to keep ruling — or to inherit all over again, with fresh hopefuls and the same old house.</p>':''}
   </div>`; }
 updateHUD(); }
/* Campaign-complete recap: presentation of data the campaign already keeps. */
function campaignRecapHTML(){ const st=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 const fallen=G.graveyard;
 return `<h3 class="cz" style="color:var(--gold2);margin-top:6px">The Estate Ledger, Closed</h3>
  <div class="stat-grid">
   <div class="stat"><b>${G.missionsDone}</b><span>expeditions completed</span></div>
   <div class="stat"><b>${Math.max(st.expeditions||0,G.missionsDone)}</b><span>expeditions undertaken</span></div>
   <div class="stat"><b>${G.week-1}</b><span>weeks of winter</span></div>
   ${st.goldEarned?`<div class="stat"><b>${st.goldEarned.toLocaleString('en-GB')}</b><span>gold wrested from the manor</span></div>`:''}
   <div class="stat"><b>${fallen.length}</b><span>heroes lost</span></div>
   <div class="stat"><b>${G.roster.length}</b><span>heroes standing</span></div>
  </div>
  ${fallen.length?`<p class="small" style="margin-top:12px">Remembered in the churchyard:</p>
   <div class="fallen-list">${fallen.map(d=>`<div class="row"><span>† <b style="color:#fff">${esc(d.name)}</b> <span class="small">${CLASSES[d.cls].name}</span></span><span class="small">week ${d.week}</span></div>`).join('')}</div>`
   :'<p class="small" style="margin-top:12px">Not one grave dug. The sexton is furious, and quietly proud.</p>'}`; }
function confirmNewCampaign(){ confirmModal('Begin a new campaign? This estate, its heroes and its graves will be forgotten — the manor, however, will remember everything.',()=>{
 localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup');
 G=null; EXP=null; closeModal(); newGame(); }); }
function returnToVillage(){ EXP=null; const s=scene();
 s.ended=false;s.busy=false;s.dark=0;s.zoomT=1;s.focusXT=VW/2;s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0;s.walking=0; s.transit=null; s.corridorA=0;s.bgDip=0;
 stopWind(); setDroneIntensity(false); save(); UI.screen='hub'; UI.hubTab='estate'; render(); window.scrollTo(0,0); }
