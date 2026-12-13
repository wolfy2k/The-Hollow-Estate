/* The Hollow Estate — Ještěd · js/locations.js
   Discoverable locations: save state, which missions are enterable, and the discovery rule/flow.
   A location's board appears on a camp signpost on the first arrival at a new best camp >= its threshold;
   tapping the board = discovery (the party stays at the camp; entering a location happens from the village).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Default `G.locations`: every location hidden, then whatever a saved object marks as discovered. */
function defaultLocations(saved){
 /** @type {Record<string,'hidden'|'discovered'>} */ const out={};
 LOCATIONS.forEach(l=>{ out[l.id]=saved&&saved[l.id]==='discovered'?'discovered':'hidden'; });
 return out;
}
function locationById(id){ return LOCATIONS.find(l=>l.id===id)||null; }
function locationDiscovered(id){ return !!(G&&G.locations&&G.locations[id]==='discovered'); }
/** Camp where a location's board first appears (TUNE.exterior[loc.tune]). */
function locationCamp(loc){ return TUNE.exterior[loc.tune]; }
/** The location a mission belongs to (null = always available, e.g. the Endless Path). */
function missionLocation(m){ return m&&m.mode!=='exterior'?LOCATIONS.find(l=>l.missions.includes(m.id))||null:null; }
/** Is a mission enterable now? The Endless Path always; location missions once their location is discovered. */
function missionAvailable(m){ const l=missionLocation(m); return !!m&&(!l||(locationDiscovered(l.id)&&questRevealed(m.id))); }
function availableMissions(){ return MISSIONS.filter(missionAvailable); }
/** Keep the embark selection on an available mission (e.g. a fresh game opens on the Endless Path). */
function ensureMission(){
 const m=MISSIONS.find(x=>x.id===UI.mission);
 if(!missionAvailable(m))UI.mission='exterior';
}
/** First location not yet discovered (for the village teaser), or null. */
function nextUndiscovered(){ return LOCATIONS.find(l=>!locationDiscovered(l.id))||null; }
/** On a new best camp: hang the first still-hidden location whose threshold is reached on that camp's signpost. */
function offerLocationAtCamp(room,camp){
 const loc=LOCATIONS.find(l=>!locationDiscovered(l.id)&&camp>=locationCamp(l));
 if(loc)room.loc=loc.id;
}
/** The signpost board of this camp room (a pseudo road room the sign renderer draws), or null. */
function locationBoardOf(room){
 if(!room||room.type!=='milestone'||!room.loc||locationDiscovered(room.loc))return null;
 const loc=locationById(room.loc); if(!loc)return null;
 return /** @type {any} */({id:'loc:'+loc.id,type:'location',roadName:loc.n.replace(/^The /,''),branchIdx:99,uncharted:false});
}
/** Tap on a location board: discover it with a banner and fanfare. The party stays at the camp. */
async function discoverLocation(id){
 const s=scene(),loc=locationById(id);
 if(!loc||locationDiscovered(id)||!EXP||s.busy||EXP.combat||EXP.over||s.ended)return;
 G.locations[id]='discovered'; s.hoverDoor=null; revealInitialQuests(); EXP.foundHere=true; save();
 SFX.bell(); SFX.fanfare();
 showBanner('DISCOVERED',loc.n+' — enter it from the village',false,3600);
 narrate(loc.found,6200); toast(loc.n+' discovered');
 hint('The party stays at the camp — '+loc.n+' is now open for expeditions from the village');
 await gsleep(260); SFX.sparkle(); updateHUD();
}
/* ---- Quests over time (manor missions are posted on the village notice board, see QUEST_SCHEDULE) ---- */
/** Default `G.quests`: only known quest ids survive; counters are clamped. */
function defaultQuests(saved){
 const ids=QUEST_SCHEDULE.map(q=>q.id),arr=a=>Array.isArray(a)?a.filter(id=>ids.includes(id)):[];
 const n=v=>Math.max(0,Math.floor(+v||0));
 return {revealed:arr(saved&&saved.revealed),sinceReveal:n(saved&&saved.sinceReveal),manorDone:n(saved&&saved.manorDone),
  seen:arr(saved&&saved.seen)};
}
function questRevealed(id){ return !!(G&&G.quests&&G.quests.revealed.includes(id)); }
/** Quests posted but not yet looked at (the "new" marker on the notice board). */
function unseenQuests(){ return G&&G.quests?G.quests.revealed.filter(id=>!G.quests.seen.includes(id)):[]; }
function markQuestsSeen(){ if(G&&G.quests)G.quests.seen=[...G.quests.revealed]; }
/** Post the initial quests of a discovered manor (once: only while nothing is posted). Returns the posted mission names. */
function revealInitialQuests(g=G){
 const q=g.quests; if(q.revealed.length)return [];
 const ids=QUEST_SCHEDULE.filter(e=>e.how==='start').slice(0,TUNE.quests.initial).map(e=>e.id);
 q.revealed.push(...ids); q.sinceReveal=0;
 return ids.map(id=>MISSIONS.find(m=>m.id===id).n);
}
/** Open the Steward when every other quest is posted and enough manor missions are done. Returns true if just opened. */
function maybeOpenBoss(){
 const q=G.quests,boss=QUEST_SCHEDULE.find(e=>e.how==='boss');
 if(!boss||q.revealed.includes(boss.id)||q.manorDone<TUNE.quests.bossManorDone)return false;
 if(!QUEST_SCHEDULE.every(e=>e===boss||q.revealed.includes(e.id)))return false;
 q.revealed.push(boss.id); G.bossUnlocked=true; return true;
}
/** One finished expedition that counts as a mission (`manor` = a manor mission was completed; `foundHere` = the manor was
    discovered during this very run, which does not count towards the next quest). Posts due quests; returns their names. */
function questExpeditionDone(manor,foundHere=false){
 if(!locationDiscovered('manor'))return [];
 const q=G.quests,out=[]; if(manor)q.manorDone++;
 if(!q.revealed.length)out.push(...revealInitialQuests());
 if(!foundHere)q.sinceReveal++;
 const next=QUEST_SCHEDULE.find(e=>e.how==='timed'&&!q.revealed.includes(e.id));
 if(next&&q.sinceReveal>=TUNE.quests.perReveal){ q.revealed.push(next.id); q.sinceReveal=0; out.push(MISSIONS.find(m=>m.id===next.id).n); }
 if(maybeOpenBoss())out.push(MISSIONS.find(m=>m.id==='boss').n);
 return out;
}
