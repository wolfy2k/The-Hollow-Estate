/* The Hollow Estate · js/expedition-summit.js
   The quest kinds of the Summit (any location may use them; data: js/data-summit.js, numbers: TUNE.summit):
   ascent = reach the summit cross (the far room, `peak`), kindle = light beacons (curios with `beacon`), hunt = beat the White
   Alpha in `need` of the rooms that hold it (`alpha`; it runs off until the last), race = explore before the storm (EXP.storm).
   Their progress is EXP.goal (ascent 0/1, beacons lit, alpha beaten); race counts EXP.explored.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The quest kinds handled here. */
const SUMMIT_KINDS=['ascent','kindle','hunt','race'];
function summitKind(m=mission()){ return !!m&&SUMMIT_KINDS.includes(m.objective); }

/* ---- the map ---- */
/** A summit map climbs: the entrance at the foot (bottom of the chart), the way runs up. Then each kind marks its rooms. */
function summitMapRules(m,rooms,depth,far){ const loc=missionLocation(m);
 if(loc&&loc.id==='summit'){ const top=Math.max(...rooms.map(r=>r.y)); rooms.forEach(r=>{ r.y=top-r.y; }); }
 if(m.objective==='ascent'){ const r=rooms[far]; r.peak=true; r.type='empty'; r.curio=null; r.scouted=true; }
 if(m.objective==='kindle'){ const beacon=SUMMIT_CURIOS.find(c=>c.beacon);
  const can=rooms.filter(r=>r.type==='curio'||r.type==='empty').sort((a,b)=>depth[b.id]-depth[a.id]);
  const pickN=spreadPick(can,m.need+1); pickN.forEach(r=>{ r.type='curio'; r.curio=beacon.key; }); }
 if(m.objective==='hunt'){ const bat=rooms.filter(r=>r.type==='battle').sort((a,b)=>depth[a.id]-depth[b.id]);
  spreadPick(bat,m.need+TUNE.summit.huntSpare).forEach(r=>{ r.alpha=true; }); } }
/** n items spread evenly through a sorted list (all of them if there are fewer). */
function spreadPick(list,n){ if(list.length<=n)return list.slice();
 return Array.from({length:n},(_,i)=>list[Math.round(i*(list.length-1)/Math.max(1,n-1))]); }

/* ---- progress ---- */
/** What the party finds at the summit cross (roomFlavor). */
function peakWords(){
 return Tx('An iron cross at the top of the world, hung with offerings and ice. The wind stops to let you read the names.'); }
/** Height of the climb: the deepest room reached, against the depth of the summit cross. */
function ascentHeight(){ const d=EXP.map.depth||[]; return Math.max(0,...EXP.map.rooms.filter(r=>r.visited).map(r=>d[r.id]||0)); }
function ascentTop(){ const d=EXP.map.depth||[],p=EXP.map.rooms.find(r=>r.peak); return p?d[p.id]||1:1; }
/** How bad the weather is on Before the Storm. */
function stormLabel(n=EXP.storm||0){ return n>=TUNE.summit.stormHard?Tx('BLIZZARD'):n>=TUNE.summit.stormHard/2?Tx('snow driving'):
  Tx('wind rising'); }
/** Progress of a summit quest: {cur,need,long,short}; null for the estate's kinds. */
function summitProgress(m){ const k=m.objective,g=EXP.goal||0;
 if(k==='ascent'){ const t=ascentTop(),h=Math.min(ascentHeight(),t-1); // another clearing may lie as high: only the cross is the top
  return {cur:g?t:h,need:t,long:Tx('Climb to the summit cross: height {x}/{t}',{x:g?t:h,t}),short:Tx('Height {x}/{t}',{x:g?t:h,t})}; }
 if(k==='kindle')return {cur:g,need:m.need,long:Tx('Beacons lit: {g}/{need}',{g,need:m.need}),short:
   Tx('Beacons {g}/{need}',{g,need:m.need})};
 if(k==='hunt')return {cur:g,need:m.need,long:Tx('The White Alpha beaten: {g}/{need} — follow its tracks',{g,need:m.need}),short:
   Tx('Alpha {g}/{need}',{g,need:m.need})};
 if(k==='race')return {cur:EXP.explored,need:m.need,
  long:`${Tx('Explore before the storm: {explored}/{need}',{explored:EXP.explored,need:m.need})} · ${stormLabel()}`,
  short:`${EXP.explored}/${m.need} · ${stormLabel()}`}; // whole on a phone: how bad the storm is matters most
 return null; }
/** The summit quest is met. */
function summitDone(m){ const k=m.objective; if(k==='race')return EXP.explored>=m.need;
 return summitKind(m)&&(EXP.goal||0)>=(k==='ascent'?1:m.need); }
/** Map chart icon and name for the summit's marked rooms (null = the plain ones). */
function summitMapMark(r){ if(r.peak)return['✝',Tx('Summit cross')];
 if(alphaWaits(r)&&!r.cleared)return['⚑',Tx('The Alpha’s tracks')];
 if(r.type==='curio'&&findCurio(r.curio).beacon)return['✺',Tx('Weather cross beacon')]; return null; }

/* ---- what happens ---- */
/** A room entered: the summit cross ends the climb. */
function summitEnter(r){ if(!r.peak||EXP.goal)return; EXP.goal=1; SFX.bell();
 showEvent(Tx('The Summit Cross'),Tx('The whole valley below, and the village lights in it.'),{icon:'sign'}); }
/** Every step on Before the Storm: the storm rises and eats light; in the blizzard it frays nerves too. */
function summitStormStep(){ if(mission().objective!=='race')return; const T=TUNE.summit,n=EXP.storm=(EXP.storm||0)+1;
 EXP.torch=clamp(EXP.torch-Math.round(n*T.stormDrain),0,100);
 if(n===Math.ceil(T.stormHard/2)){ SFX.gust(); narrate(Tx('The snow begins to drive sideways. The lantern’s flame lies down flat.'),3600); }
 if(n===T.stormHard)SFX.gust();
 if(n===T.stormHard)showEvent(Tx('Blizzard'),
  Tx('The storm has come. Every clearing you walk to now costs stress as well as light.'),{icon:'skull',bad:true});
 if(n>=T.stormHard)partyHeroes().forEach(h=>addStress(h,T.stormStress,'the blizzard')); }
/** The light a beacon lit from the lantern costs now: TUNE.summit.beaconLight, or all that is left. 0 = the lantern is out and has no
 *  fire to give (only oil lights the basket then). */
function beaconPrice(){ return Math.min(TUNE.summit.beaconLight,Math.round(EXP.torch)); }
/** Bare hands have nothing to light this curio with. */
function beaconDead(curio){ return !!curio&&!!curio.beacon&&beaconPrice()<=0; }
/** A beacon lit: from the lantern (beaconPrice) or from oil (costs nothing more). Returns the text to add. */
function lightBeacon(fromLantern){ const m=mission(),L0=beaconPrice(); EXP.goal=(EXP.goal||0)+1;
 if(fromLantern)EXP.torch=Math.max(0,EXP.torch-L0); SFX.sparkle();
 burst(objectX(),L.objFloor-L.sprite*.9,40,'255,196,96',220,1,3.4);
 const n=m.objective==='kindle'?` ${Math.min(EXP.goal,m.need)}/${m.need}`:'';
 floater(objectX(),objTopY(16),Tx('Beacon{n}',{n}),'#ffd278',28);
 return fromLantern?Tx('The lantern gives up {L0} light.',{L0}):Tx('The lantern keeps its light.'); }
/** The White Alpha still leads the foes of this room: a hunt, not yet won. The map, the signposts and the fight all ask here. */
function alphaWaits(r){ return !!r.alpha&&mission().objective==='hunt'&&!summitDone(mission()); }
/** Foes of a room on The Wolf Road that holds the White Alpha: the pack with the Alpha at its head. Null = not such a room. */
function huntComposition(room){ if(!alphaWaits(room))return null;
 const comp=(locationComposition(EXP.tier)||['wolf','wolf','shade']).slice(0,3);
 comp[0]='alpha'; return comp.sort((a,b)=>backOf(a)-backOf(b)); }
/** A fight on The Wolf Road won with the Alpha in it: one beating counted. */
function huntWin(room){ if(!alphaWaits(room))return; room.alpha=false;
 EXP.goal=(EXP.goal||0)+1; const m=mission();
 gainAdd('relic',1,Tx('The Alpha beaten {x}/{need}',{x:Math.min(EXP.goal,m.need),need:m.need})); }
/** The White Alpha at 0 HP before its last beating: it runs for the ridge instead of dying. True when it ran. */
async function alphaEscapes(u){ const C=EXP.combat; if(u.key!=='alpha'||!C)return false;
 if(!fate('away',u,()=>mission().objective==='hunt'&&(EXP.goal||0)+1<mission().need))return false;
 u.dead=true; u.hp=0; clog(Tx('The White Alpha breaks away and runs for the ridge.')); SFX.creak();
 showEvent(Tx('The White Alpha runs for the ridge'),
  Tx('It is gone up the slope, bleeding. It will be waiting higher up.'),{icon:'flee'});
 const x0=u.x; u.lunging=true; await Promise.all([tween(800,e=>{ u.x=x0+e*VW*.5; u.alpha=1-e; }),msgHold()]);
 C.enemies=C.enemies.filter(x=>x!==u); layoutCombat(); updateHUD(); return true; }
/** Krakonoš's turn: the party lands in a new order (never the same one). */
async function shuffleParty(){ const C=EXP.combat; if(!C)return; const was=C.heroes.slice();
 const row=fate('thrown',null,()=>{ for(let k=0;k<8;k++){ C.heroes.sort(()=>Math.random()-.5); if(C.heroes.some((u,i)=>u!==was[i]))break; }
  if(C.heroes.every((u,i)=>u===was[i])&&C.heroes.length>1)C.heroes.push(C.heroes.shift());
  return C.heroes.map(u=>u.no); });
 C.heroes.sort((a,b)=>row.indexOf(a.no)-row.indexOf(b.no));
 SFX.gust(-.3); SFX.fall(-.3); layoutCombat();
 C.heroes.forEach(u=>{ u.recoil=1; floater(u.x,fy(u,70),Tx('THROWN'),'#bfe3ff',20); }); await gsleep(500); }
/** Extra map legend for the marks of the summit's quest kinds. */
function summitLegend(){ const k=mission().objective;
 return k==='ascent'?[['✝',Tx('summit cross')]]:k==='kindle'?[['✺',Tx('beacon')]]:k==='hunt'?[['⚑',Tx('the Alpha’s tracks')]]:[]; }
