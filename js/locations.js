/* The Hollow Estate · js/locations.js
   Discoverable locations: save state, which missions are enterable, and the discovery rule/flow.
   A location's board appears on a camp signpost at its own camp: reaching it discovers the place, and the sign is its door;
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
/** The words of the location the party is in, or of a given mission's (PLACES); the estate's when there is none. @returns {Place} */
function place(m=EXP&&mission()){ const l=missionLocation(m); return PLACES[l&&PLACES[l.id]?l.id:'estate']; }
function availableMissions(){ return MISSIONS.filter(missionAvailable); }
/** Keep the embark selection on an available mission (e.g. a fresh game opens on the Endless Path). */
function ensureMission(){
 const m=MISSIONS.find(x=>x.id===UI.mission);
 if(!missionAvailable(m))UI.mission='exterior';
}
/** First location not yet discovered (for the village teaser), or null. */
function nextUndiscovered(){ return LOCATIONS.find(l=>!locationDiscovered(l.id))||null; }
/** The place that stands at camp c (estate 5, mine 10), or null. */
function locationAtCamp(c){ return c>0?LOCATIONS.find(l=>locationCamp(l)===c)||null:null; }
/** The sign of a camp room: the place at that camp, once discovered (it stays: the sign is the way in), or null. */
function locationBoardOf(room){
 if(!room||room.type!=='milestone')return null;
 const loc=locationAtCamp(room.camp||campAtDepth(room.depth||0)); if(!loc||!locationDiscovered(loc.id))return null;
 return /** @type {any} */({id:'loc:'+loc.id,type:'location',roadName:loc.n.replace(/^The /,''),branchIdx:99,uncharted:false});
}
/** Hint at a camp with a sign ('' without one). */
function boardHint(room){ const b=locationBoardOf(room);
 return b?Tx('The sign to {n} stands here — tap it to go in',{n:locationById(b.id.slice(4)).n}):''; }
/** Standing at camp c (arriving or setting out) discovers the place there. Returns the place when newly found. */
function discoverAtCamp(c){ const l=locationAtCamp(c); if(!l||locationDiscovered(l.id))return null;
 G.locations[l.id]='discovered'; revealInitialQuests(); if(EXP)EXP.foundHere=true; save(); return l; }
/** The fanfare of a discovery (it takes the camp's banner). */
function discoveryFx(l){ SFX.bell(); SFX.fanfare(); showBanner(Tx('DISCOVERED'),`${l.n} · ${
  Tx('its sign stands at this camp')}`,false,4600);
 narrate(l.found,6200); toast(Tx('{place} discovered',{place:l.n})); }
/* ---- Quests over time (location missions are posted on the village notice board, see QUEST_SCHEDULE) ---- */
/** Discovered locations, in LOCATIONS order. G.quests holds one list of posted ids and one clock (sinceReveal) for all of them:
    one notice is posted at a time, an earlier location's first. Missions done are counted per location (questDoneAt). */
function questLocations(g=G){ return g&&g.locations?LOCATIONS.filter(l=>g.locations[l.id]==='discovered'):[]; }
function anyLocationDiscovered(){ return questLocations().length>0; }
/** Reveal order of a location's quests: its own `schedule`, else the estate's QUEST_SCHEDULE. */
function questSchedule(l){ return l.schedule||QUEST_SCHEDULE; }
/** TUNE.quests with a location's `quests` overrides (initial, perReveal, bossEstateDone, ...). */
function questTune(l){ return l.quests?{...TUNE.quests,...l.quests}:TUNE.quests; }
/** Completed missions of a location (the estate keeps its old counter, G.quests.estateDone). */
function questDoneAt(l,q=G.quests){ return l.id==='estate'?q.estateDone:q.done[l.id]||0; }
/** The next notice waiting to be posted by the clock, and whose it is: {l,e}, or null when all are up. */
function nextTimedQuest(q=G.quests){ for(const l of questLocations()){
  const e=questSchedule(l).find(x=>x.how==='timed'&&!q.revealed.includes(x.id)); if(e)return {l,e}; } return null; }
/** A boss mission already won (the estate's ends the campaign; the others are remembered by their first clear). */
function bossWon(m){ return questCleared(m.id); }
/** The location bosses whose first clear is a seal (owner rule 2026-12-21): all three are needed for the final boss at the end
    of the road; only the final boss ends the campaign (G.campaignWon). */
function sealBosses(){ return LOCATIONS.map(l=>MISSIONS.find(m=>l.missions.includes(m.id)&&m.objective==='boss')).filter(Boolean); }
/** Seals held: location bosses beaten at least once. */
function sealsHeld(){ return sealBosses().filter(m=>questCleared(m.id)).length; }
/** The first posted boss mission not won yet, or null. */
function openBoss(){ return availableMissions().find(m=>m.objective==='boss'&&!bossWon(m))||null; }
/** Default `G.quests`: only known quest ids survive; counters are clamped. */
function defaultQuests(saved){
 const all=[...QUEST_SCHEDULE,...LOCATIONS.flatMap(l=>l.schedule||[])],ids=all.map(q=>q.id),
  arr=a=>Array.isArray(a)?a.filter(id=>ids.includes(id)):[];
 const n=v=>Math.max(0,Math.floor(+v||0));
 return {revealed:arr(saved&&saved.revealed),sinceReveal:n(saved&&saved.sinceReveal),estateDone:n(saved&&saved.estateDone),
  done:Object.fromEntries(LOCATIONS.filter(l=>l.id!=='estate').map(l=>[l.id,n(saved&&saved.done&&saved.done[l.id])])),
  seen:arr(saved&&saved.seen),cleared:arr(saved&&saved.cleared),
  freed:Array.isArray(saved&&saved.freed)?saved.freed.filter(c=>HERO_QUEST_CLASSES.includes(c)):[],
  sinceHero:n(saved&&saved.sinceHero),
  heroQuest:saved&&saved.heroQuest&&HERO_QUEST_CLASSES.includes(saved.heroQuest.cls)&&MISSIONS.some(m=>m.id===saved.heroQuest.mission)
   ?{cls:saved.heroQuest.cls,mission:saved.heroQuest.mission}:null};
}
/** Has this location mission been completed before (first-clear rewards are paid once)? */
/** Saves from before hero quests: a locked class already on the roster or in the graveyard counts as freed. */
function migrateFreed(g){ [...g.roster,...(g.graveyard||[])].forEach(h=>{
 if(h&&HERO_QUEST_CLASSES.includes(h.cls)&&!g.quests.freed.includes(h.cls))g.quests.freed.push(h.cls); }); }
function questCleared(id){ return !!(G&&G.quests&&G.quests.cleared.includes(id)); }
/** What the FIRST clear of a location mission pays ({crests,busts}), or null (repeat, or not a location mission). */
function firstClearOf(m){ const l=missionLocation(m); if(!l||questCleared(m.id))return null;
 const t=(l.firstClear||TUNE.quests.firstClear)[m.id],tr=m.objective==='boss'&&TRINKETS.find(x=>x.id===l.bossTrinket);
 return t?{crests:t.crests||0,busts:t.busts||0,trinket:tr&&!G.trinkets.includes(tr.id)?tr.n:'',
  hero:heroOf(m,l)?Tx('a new hero'):''}:null; }
/** What a REPEAT clear pays ({crests,busts,repeat}): the bigger missions give one heirloom again (TUNE.quests.repeatClear), else null. */
function repeatClearOf(m){ const l=missionLocation(m); if(!l||!questCleared(m.id))return null;
 const t=(l.repeatClear||TUNE.quests.repeatClear)[m.id]; return t?{crests:t.crests||0,busts:t.busts||0,repeat:true}:null; }
/** The class a captive mission frees now (the posted hero quest), null for any other mission. */
function heroOf(m,l){ const hq=G.quests.heroQuest; return m.objective==='captive'&&hq&&hq.mission===m.id&&CLASSES[hq.cls]?hq.cls:null; }
/** "+1 ◆ +2 ♟" for a first-clear reward. */
function firstClearText(f){
 return [f.crests?'+'+f.crests+' ◆':'',f.busts?'+'+f.busts+' ♟':'',f.trinket?'✦ '+f.trinket:'',
  f.hero?'✦ '+f.hero:''].filter(Boolean).join(' '); }
/** A location mission was completed: pay its first clear (once) into the run's spoils and remember it. Returns the reward or null. */
function claimFirstClear(m){ const f=firstClearOf(m),r=repeatClearOf(m),l=missionLocation(m); if(!l)return null;
 if(m.objective!=='captive'&&!questCleared(m.id))G.quests.cleared.push(m.id); // every prisoner pays a first clear
 if(r){ EXP.crests+=r.crests; EXP.busts+=r.busts; return r; }
 if(!f)return null;
 EXP.crests+=f.crests; EXP.busts+=f.busts;
 const t=m.objective==='boss'&&TRINKETS.find(x=>x.id===l.bossTrinket);
 if(t&&!G.trinkets.includes(t.id)&&!EXP.loot.includes(t.key)){ EXP.loot.push(t.key); f.trinket=t.n; }
 const cls=heroOf(m,l);
 if(cls){ const h=newHero(cls,1); h.stress=0; G.roster.push(h); f.hero=Tx('{h} joins the roster',heroTF(h));
  G.quests.freed.push(cls); G.quests.heroQuest=null; G.quests.sinceHero=0; }
 return f; }
function questRevealed(id){ if(!(G&&G.quests))return false;
 const m=MISSIONS.find(x=>x.id===id);
 if(m&&m.objective==='captive')return !!G.quests.heroQuest&&G.quests.heroQuest.mission===id; // posted only while open
 return G.quests.revealed.includes(id); }
/** Quests posted but not yet looked at (the "new" marker on the notice board). */
function unseenQuests(){ return G&&G.quests?G.quests.revealed.filter(id=>questRevealed(id)&&!G.quests.seen.includes(id)):[]; }
function markQuestsSeen(){ if(G&&G.quests)G.quests.seen=G.quests.revealed.filter(questRevealed); }
/** Post the initial quests of every discovered location that has nothing posted yet. Returns the posted mission names. */
function revealInitialQuests(g=G){
 const q=g.quests,ids=questLocations(g).filter(l=>!questSchedule(l).some(e=>q.revealed.includes(e.id)))
  .flatMap(l=>questSchedule(l).filter(e=>e.how==='start').slice(0,questTune(l).initial).map(e=>e.id));
 if(!ids.length)return [];
 q.revealed.push(...ids); q.sinceReveal=0;
 return ids.map(id=>MISSIONS.find(m=>m.id===id).n);
}
/** Ids of the missions that free a hero (objective 'captive'). */
function captiveIds(){ return MISSIONS.filter(m=>m.objective==='captive').map(m=>m.id); }
/** Post the next hero quest: a random still-locked class, freed by `prefer` or by a captive mission of a random
    discovered location (one already posted there, if any).
    At most one is open at a time. Returns the mission's name, or null (one is open, nobody is left, no such mission). */
function postHeroQuest(prefer=''){ const q=G.quests; if(q.heroQuest)return null;
 const locked=HERO_QUEST_CLASSES.filter(c=>!q.freed.includes(c)),
  all=questLocations().flatMap(l=>l.missions.filter(id=>captiveIds().includes(id))),posted=all.filter(id=>q.revealed.includes(id)),
  ids=prefer?[prefer]:posted.length?posted:all;
 if(!locked.length||!ids.length)return null;
 q.heroQuest={cls:pick(locked),mission:pick(ids)}; q.sinceHero=0; q.seen=q.seen.filter(id=>id!==q.heroQuest.mission);
 return MISSIONS.find(m=>m.id===q.heroQuest.mission).n; }
/** Open a location's boss when every other quest of it is posted and enough of its missions are done. Returns its mission name or ''. */
function maybeOpenBoss(l){
 const q=G.quests,sch=questSchedule(l),boss=sch.find(e=>e.how==='boss');
 if(!boss||q.revealed.includes(boss.id)||questDoneAt(l)<questTune(l).bossEstateDone)return '';
 if(!sch.every(e=>e===boss||q.revealed.includes(e.id)))return '';
 q.revealed.push(boss.id); if(boss.id==='boss')G.bossUnlocked=true;
 return MISSIONS.find(m=>m.id===boss.id).n;
}
/** One finished expedition that counts as a mission (`at` = id of the location whose mission was completed, true = the estate, false =
    the road; `foundHere` = a location was discovered during this very run, which does not count towards the next quest).
    Posts due quests; returns their names. */
function questExpeditionDone(at,foundHere=false){
 if(!anyLocationDiscovered())return [];
 const q=G.quests,out=[]; if(at===true||at==='estate')q.estateDone++; else if(at)q.done[at]=(q.done[at]||0)+1;
 out.push(...revealInitialQuests());
 if(!foundHere)q.sinceReveal++;
 const next=nextTimedQuest();
 if(next&&q.sinceReveal>=questTune(next.l).perReveal){ const id=next.e.id; q.revealed.push(id); q.sinceReveal=0;
  const n=captiveIds().includes(id)?postHeroQuest(id):MISSIONS.find(m=>m.id===id).n; if(n)out.push(n); }
 if(!q.heroQuest&&q.revealed.some(id=>captiveIds().includes(id))&&++q.sinceHero>=TUNE.quests.perReveal){ // the next hero, elsewhere
  const n=postHeroQuest(); if(n)out.push(n); }
 questLocations().forEach(l=>{ const n=maybeOpenBoss(l); if(n)out.push(n); });
 return out;
}
/** A location mission's card line: "Foes ×1.2 · advised Lv 3", the foes against this party (f = its partyFit; none = no number). */
function missionFoeText(m,f){ const r=missionRec(m);
 return [f?Tx('Foes ×{x}',{x:foeMul(f)}):'',r?Tx('advised Lv {x}',{x:(r[0]===r[1]?r[0]:r.join('–'))}):''].filter(Boolean).join(' · '); }
/** A mission whose last room is a set-piece fight (the Steward, a captor group): the far room is a 'boss' room. */
function bossObjective(m){ return m.objective==='boss'||m.objective==='captive'; }
/** Can the stagecoach bring this class? The six HERO_QUEST_CLASSES only after their captive quest freed them. */
function classAvailable(c){ return !HERO_QUEST_CLASSES.includes(c)||!!(G&&G.quests&&G.quests.freed.includes(c)); }
/** Recommended hero level [lo,hi] (as shown to the player) of a location mission, or null. */
function missionRec(m){ const l=missionLocation(m),r=l&&l.rec&&l.rec[m.id]; return r||null; }
/** Embark warning when the party's average shown level is below the mission's recommended minimum:
    {short, long}, or null when it is fine. */
function levelWarnText(m,ids){ const r=missionRec(m),hs=ids.map(id=>heroById(id)).filter(Boolean); if(!r||!hs.length)return null;
 const avg=(hs.reduce((a,h)=>a+shownLevel(h),0)/hs.length).toFixed(1); if(+avg>=r[0])return null;
 return {short:`${Tx('Party level {avg}',{avg})} · ${Tx('advised Level {x}',{x:r[0]})}`,
  long:Tx('Party level {avg} is below the advised Level {x}: a hard fight (weaker heroes earn bonus XP).',{avg,x:r[0]})}; }
/** How a party stands against a location mission: {ratio, label, hp}.
    ratio = foe HP multiplier / what the party's gear and levels can take. */
const FIT_LABELS=[Tx('Comfortable'),Tx('Fair'),Tx('Hard'),
  Tx('Brutal')],FIT_COL=['#9fe8b0','#ffd76a','#ffb07a','#ff8a7a']; // = css .fit-0..3
/** Fit of heroes hs against foes at scale s ({hp,dmg} multipliers); w = the room's own weight (setPieceWeight, 1 = a normal room). */
function fitAgainst(s,hs,w=1){ const F=TUNE.locations.fit,avg=f=>hs.reduce((a,h)=>a+f(h),0)/hs.length,
  cap=F.base+F.perGear*avg(h=>(h.weapon+h.armor)/2)+F.perLevel*(avg(shownLevel)-1),
  ratio=Math.pow(s.hp*s.dmg*w,F.exp)/cap,i=F.bands.findIndex(b=>ratio<b);
 return {ratio,hp:s.hp,dmg:s.dmg,label:FIT_LABELS[i<0?3:i]}; }
/** Fit of the party as it stands now (fitAgainst, then harder for lost HP, stress and fallen heroes; null = nobody left). */
function fitNow(s,ids,w=1){ const hs=ids.map(id=>heroById(id)).filter(Boolean); if(!hs.length)return null;
 const F=TUNE.locations.fit,f=fitAgainst(s,hs,w),sum=g=>hs.reduce((a,h)=>a+g(h),0),hp=Math.max(.05,sum(h=>Math.max(0,h.hp))/sum(maxHp)),
  ratio=f.ratio*Math.pow(hp,-F.wornHp)*(1+F.wornStress*sum(h=>h.stress)/hs.length/100)*Math.pow(4/hs.length,F.wornSize),
  i=F.bands.findIndex(b=>ratio<b);
 return {...f,ratio,label:FIT_LABELS[i<0?3:i]}; }
/** The number a player reads as "Foes ×N": always against the party (1 = an even match, the middle of Fair), never against the
    start of the game. The Fit word is the same number in words. */
function foeMul(f){ return f.ratio.toFixed(1); }
/** "Foes ×1.2 · Hard". */
function foeFitText(f){ return `${Tx('Foes ×{x}',{x:foeMul(f)})} · ${f.label}`; }
/** What the number means, for tooltips. */
function foeMulNote(){ return Tx('Foe strength against this party: ×1 is an even match, more is harder'); }
/** Fit of heroes ids against a normal Foes board on the road beyond camp c: fresh (embark), or `now` = with their wounds and stress,
    like the signposts. Null = nobody. */
function roadFitAt(ids,c,now=false){ const hs=ids.map(id=>heroById(id)).filter(Boolean),row=extCompRow(c); if(!hs.length)return null;
 const s=extScaleAt(c),w=TUNE.locations.fit.road[1]*(row.size[0]+row.size[1])/8; return now?fitNow(s,ids,w):fitAgainst(s,hs,w); }
/** Gold multiple from a FRESH-party Fit (gear and level, not wounds): ratio / payAt within payMin..payMax. */
function fitPay(f){ const F=TUNE.locations.fit; return f?clamp(Math.pow(f.ratio/F.payAt,F.payExp),F.payMin,F.payMax):1; }
/** A won fight's gold multiple in room r (easy fights pay less, hard ones more). */
function fightPay(r){ const hs=(EXP&&EXP.party||[]).map(id=>heroById(id)).filter(Boolean); if(!hs.length)return 1;
 return fitPay(isExterior()?fitAgainst(extScale(r.depth||0),hs,roadBoardWeight(r))
  :r.type==='boss'?partyFit(mission(),EXP.party):EXP.locScale?fitAgainst(EXP.locScale,hs):null); }
/** Gold multiple where the party is now (finds, curios): a Foes board at its road depth, or a normal room of its location. */
function areaPay(){ return !EXP?1:isExterior()?fightPay({threat:2,depth:EXP.depth||0}):fightPay({type:'battle'}); }
/** Road gold multiple for heroes ids around camp c (a normal Foes board there): the embark start picker. */
function roadPayAtCamp(ids,c){ return fitPay(roadFitAt(ids,c)); }
/** Gold multiple of a location mission's normal rooms for heroes ids (null: not a location mission). */
function missionPay(m,ids){ const s=missionScale(m),hs=ids.map(id=>heroById(id)).filter(Boolean);
 return s&&hs.length?fitPay(fitAgainst(s,hs)):null; }
/** Embark start picker: the road's gold multiple for heroes ids from camp c, and the camp where an easy road pays in full. */
function startPayHTML(c,ids){ if(!ids.length)return '';
 const p=roadPayAtCamp(ids,c); if(Math.abs(p-1)<=.05)return `<p class="small sp-note">${Tx('Gold ×1: this road suits this party.')}</p>`;
 if(p>1)return `<p class="small sp-note fit-1">${Tx('Gold ×{x}: a hard road for this party pays more.',{x:p.toFixed(2)})}</p>`;
 let full=c; while(full<c+40&&roadPayAtCamp(ids,full)<.95)full++;
 return `<p class="small sp-note fit-2">${
   Tx('Gold ×{x} here: the road below this party pays less (fights, finds and the road bonus)',{x:p.toFixed(2)})} · ${
   Tx('full pay from about Camp {full}.',{full})}</p>`; }
/** Embark chip when a location mission is below the party: its gold multiple ('' otherwise). */
function missionPayChip(m,ids){ const p=missionPay(m,ids); if(p==null||p>=.95)return '';
 return `<span class="eb-chip fit-2" title="${Tx('This mission is below this party: its gold (fights and finds) pays less')}">${
   Tx('Gold ×{x}',{x:p.toFixed(2)})}</span>`; }
/** How much harder a boss or captors room is than a normal room: its foes' HP x mean damage (mean of each foeMix pool). */
function setPieceWeight(m){ const F=TUNE.locations.fit,d=k=>{ const e=ENEMIES[k]; return e?e.hp*(e.dmg[0]+e.dmg[1])/2:0; },
  pools=m.foeMix||(m.foes||[]).map(k=>[k]),raw=pools.reduce((a,p)=>a+p.reduce((b,k)=>b+d(k),0)/p.length,0);
 return Math.pow(raw/F.setRef,F.setExp); }
/** The shares of its location's scale a set piece takes: {hp,dmg} in the fight, `fit` in the Fit word. */
function bossShares(m){ const T=TUNE.locations,b=T.bossShare; return m.objective==='boss'&&T.bossOwn[m.id]||{hp:b,dmg:b,fit:b}; }
function partyFit(m,ids){ const s=missionScale(m),hs=ids.map(id=>heroById(id)).filter(Boolean); if(!s||!hs.length)return null;
 if(!bossObjective(m))return fitAgainst(s,hs);
 const b=bossShares(m),sh=(v,k)=>1+(v-1)*k; // set pieces take a share of the scale (foeScaleFor); hp, dmg = the real multipliers
 return {...fitAgainst({hp:sh(s.hp,b.fit),dmg:sh(s.dmg,b.fit)},hs,setPieceWeight(m)),hp:sh(s.hp,b.hp),dmg:sh(s.dmg,b.dmg)}; }
/** Is a hero of `level0` (0-based) so far below the roster's best that they learn from the veterans (road and locations alike)? */
function learnsFromVets(level0){ return G.roster.reduce((a,h)=>Math.max(a,h.level),0)-level0>=TUNE.quests.catchUpGap; }
/** Extra XP of a hero who set out at `level0`: a laggard on a trip that taught something (`xp`), or below a completed (`won`)
 *  location mission's advised level. Paid once, even when both apply. */
function catchUpXp(m,level0,won,xp){ const r=missionRec(m);
 return (won&&r&&level0+1<r[0])||(xp>0&&learnsFromVets(level0))?TUNE.quests.catchUpXp:0; }
/** The card line about the first clear: what it pays, or that it is done (repeats pay gold only). */
function questClearHTML(m){ const f=firstClearOf(m),l=missionLocation(m);
 return f?`<p class="small gold">${Tx('First clear: {firstClearText}',{firstClearText:firstClearText(f)})}</p>`
  :l?`<p class="small tealc">✓ ${
    Tx('Cleared — repeats pay gold')}${repeatClearOf(m)?' '+firstClearText(repeatClearOf(m)):''}</p>`:''; }
