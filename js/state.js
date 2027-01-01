/* The Hollow Estate · js/state.js
   Campaign state, fresh-game setup, save/load (localStorage), derived hero stats.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== STATE ============================== */
const SAVE_KEY='hollow-estate-campaign';
/** @type {Game} */ let G=null;
/** @type {Expedition} */ let EXP=null;
/** @type {UIState} */
let UI={screen:'title',vBoardOpen:false,selHero:null,party:[],mission:'short',sort:'stress',prov:{food:8,oil:4,bandage:2,antivenom:2,key:1,shovel:1,flare:0}};
/** A skill's index as it stands in a save, or undefined. */
const skillIndex=v=>[0,1,2,3,4,5].includes(v)?v:undefined;
function newHero(cls,level=0){ const female=['warden','witch','pilgrim','nun'].includes(cls)||Math.random()<.4;
 const taken=new Set(G?G.roster.concat(G.coach||[]).map(h=>h.name.split(' ')[0]):[]);
 const names=female?NAMES_F:NAMES_M,free=names.filter(n=>!taken.has(n));
 const name=pick(free.length?free:names)+' '+pick(SURNAMES)[female?1:0];
 // a standing Graveyard (read straight from G: state.js sits below village-state.js) sends recruits in calm and unflawed
 const graves=!!(G&&G.village&&G.village.houses&&G.village.houses.graveyard);
 const h={id:uid(),name,cls,level,xp:xpForLevel(level),hp:0,stress:graves?0:RI(0,15),quirks:[],affliction:null,virtue:null,
  weapon:0,armor:0,skill:0,trinkets:[],resting:false,resolved:false,pick:3};
 if(Math.random()<.6)h.quirks.push(pick(QUIRKS_POS).key);
 if(!graves&&Math.random()<.45)h.quirks.push(pick(QUIRKS_NEG).key);
 h.hp=maxHp(h); return h; }
function freshGame(){ const keep=G; G=/** @type {any} */({roster:[],coach:[]}); // temporary stub so newHero can avoid duplicate names
 const start=[]; ['knight','warden','hunter','cantor'].forEach(c=>{const h=newHero(c);h.stress=0;start.push(h);G.roster.push(h);});
 G=keep;
 // an empty village: only the Road Gate stands; Stagecoach and Supplies are free to raise in Build mode
 return {v:1,gold:490,crests:4,busts:2,week:1,roster:start,graveyard:[],trinkets:[],
  upgrades:{smith:0,guild:0,tavern:0,abbey:0,coach:0,sanitarium:0},missionsDone:0,bossUnlocked:false,campaignWon:false,
  stats:{expeditions:0,goldEarned:0,retreats:0,wipes:0},village:{houses:{},owned:[]},shopStock:rollShopStock([]),store:{},
  coach:[],reliefUsed:{tavern:0,abbey:0,sanitarium:0},expedition:null,seenIntro:false,path:{best:0},
  works:{cleared:[],sites:{}},visit:{seen:[],last:0},book:{weeks:{},read:[],foes:{},known:[]},
  locations:defaultLocations(),quests:defaultQuests()}; }
/** Storehouse limit of a provision: TUNE.shop.storeMult × its pack limit. */
function storeCap(k){ return PROVISIONS[k].max*TUNE.shop.storeMult; }
/** The player's own packs (keepPack): only kinds of expedition the game knows. */
function normalizePacks(p){ return Object.fromEntries(Object.entries(p||{}).filter(([k,v])=>TUNE.shop.packs[k]&&v&&typeof v==='object')); }
/** A clean storehouse: every provision a whole number between 0 and its storehouse limit. */
/** Kept departure maps (G.path.depart): only camp numbers with a map that has rooms. */
function normalizeDepart(d){ const out={}; if(!d||typeof d!=='object')return out;
 for(const k in d){ const n=Math.floor(+k); if(n>=0&&d[k]&&Array.isArray(d[k].rooms))out[n]=d[k]; }
 return out; }
function normalizeStore(s){ const out={};
 for(const k in PROVISIONS)out[k]=clamp(Math.floor(+(s&&s[k])||0),0,storeCap(k));
 return /** @type {Record<string,number>} */(out); }
/** Supplies: TUNE.shop.trinketSlots random trinkets not owned yet (worn ones are in G.trinkets too). */
/** Trinkets that may drop or be sold (the unique ones are quest rewards only). */
function commonTrinkets(){ return TRINKETS.filter(t=>!t.unique); }
function rollShopStock(owned){ const pool=commonTrinkets().map(t=>t.id).filter(id=>!owned.includes(id)),out=[];
 while(out.length<TUNE.shop.trinketSlots&&pool.length)out.push(pool.splice(RI(0,pool.length-1),1)[0]);
 return out; }
let saveCorrupt=false;
let _saveWarned=false; // warn about a failing save only once
function save(){ if(replaying())return; try{ if(G){G.expedition=EXP?serializeExp():null;
  const prev=localStorage.getItem(SAVE_KEY);
  if(prev){ try{JSON.parse(prev);localStorage.setItem(SAVE_KEY+'-backup',prev);}catch(e){} }
  localStorage.setItem(SAVE_KEY,JSON.stringify(G));} }catch(e){ if(!_saveWarned){ _saveWarned=true; console.warn('Hollow Estate: could not save',e); if(typeof narrate==='function'&&UI.screen==='expedition')narrate(Tx('The ledger cannot be written — browser storage is full or blocked. Progress may be lost.'),5000); } } }
/** What is not play: settings and tips already read. */
const ASIDE=['muted','settings','tut','tutDone','seenCombat','seenCurio'];
/** Save from outside the game's own flow (a setting, a tip, leaving for the title). In the middle of a turn, a walk or a deed only what is
 *  not play is written: the rest stays as at the last safe point, so closing the game undoes a deed whole and never by half. */
function saveAside(){ if(replaying()||!G)return; const mid=EXP&&!EXP.over&&(EXP.combat||scene().busy); let g=null;
 if(mid)try{ g=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); }catch(e){}
 if(!g||!g.expedition){ save(); return; }
 for(const k of ASIDE)g[k]=G[k];
 try{ localStorage.setItem(SAVE_KEY,JSON.stringify(g)); }catch(e){} }
/** Worksites (DESIGN-ECONOMY.md 4a): unknown sites dropped, plots marked cleared, unknown plans/stops reset; a missing value is empty. */
function normalizeWorks(w){ const T=TUNE.works,out={cleared:/** @type {number[]} */([]),sites:/** @type {Record<string,WorkSite>} */({})};
 if(!w||typeof w!=='object')return out;
 (Array.isArray(w.cleared)?w.cleared:[]).forEach(p=>{ p=Math.floor(+p);
  if(p>=0&&p<T.plots&&!out.cleared.includes(p))out.cleared.push(p); });
 for(const id in T.sites){ const s=w.sites&&w.sites[id]; if(!s||typeof s!=='object')continue; const plans=Object.keys(T.sites[id].plans);
  s.plot=clamp(Math.floor(+s.plot)||0,0,T.plots-1);
  if(!out.cleared.includes(s.plot))out.cleared.push(s.plot);
  s.plan=plans.includes(s.plan)?s.plan:plans[0]; s.stop=s.stop in T.stops?s.stop:'careful';
  s.weeks=T.weeks.includes(+s.weeks)?+s.weeks:0; s.left=s.left==null?null:Math.max(0,Math.floor(+s.left)||0);
  const t=s.total||{},l=s.last; s.total={gold:+t.gold||0,goods:(+t.goods||0)+(+t.food||0),xp:+t.xp||0}; // food: saves before 2026-12-22
  if(l&&l.food){ l.goods={food:+l.food||0}; delete l.food; }
  s.worked=Math.max(0,Math.floor(+s.worked)||0); out.sites[id]=s; }
 return out; }
/** Visits (js/village-visit.js): who waits, whose turn it was, and the favours still open. */
function normalizeVisit(v){ const who=TUNE.visits.who,o=v&&typeof v==='object'?v:{};
 const out=/** @type {VisitState} */({seen:[],last:Math.max(0,+o.last||0)});
 out.seen=Array.isArray(o.seen)?o.seen.filter(k=>who[k]):[]; const n=o.now;
 if(n&&who[n.k])out.now={k:n.k,...(n.told?{told:true}:{}),fallen:String(n.fallen||''),weapon:Math.max(1,Math.floor(+n.weapon)||1),
  gear:Math.max(1,Math.floor(+n.gear)||1),
  price:Math.max(0,Math.floor(+n.price)||0),quest:String(n.quest||''),
  ...(n.ask?{ask:String(n.ask),want:String(n.want||'')}:{}),
  goods:Object.fromEntries(Object.entries(n.goods||{}).filter(([k,x])=>PROVISIONS[k]&&+x>0)),
  wares:Array.isArray(n.wares)?n.wares.filter(id=>TRINKETS.some(t=>t.id===id)):[]};
 if(o.job==='now'||o.job==='cheap')out.job=o.job; if(o.came)out.came=String(o.came);
 if(o.help&&+o.help.until>0&&+o.help.gear>0)out.help={until:Math.floor(+o.help.until),gear:Math.floor(+o.help.gear)};
 if(o.hunt&&+o.hunt.until>0&&+o.hunt.camp>0)out.hunt={until:Math.floor(+o.hunt.until),camp:Math.floor(+o.hunt.camp)};
 if(o.bet&&typeof o.bet==='object')out.bet={won:!!o.bet.won,...(o.bet.trinket?{trinket:String(o.bet.trinket)}:{})};
 if(Array.isArray(o.failed)&&o.failed.length)out.failed=o.failed.filter(id=>MISSIONS.some(m=>m.id===id));
 for(const k of ['mass','smith','heir','heirLv','gift','thanked','hunter','tax'])if(+o[k]>0)out[k]=Math.floor(+o[k]);
 return out; }
function normalizeSave(g){ if(!g||g.v!==1||!Array.isArray(g.roster))return null;
 g.gold=Math.max(0,+g.gold||0); g.crests=Math.max(0,+g.crests||0); g.busts=Math.max(0,+g.busts||0); g.week=Math.max(1,+g.week||1);
 g.graveyard=Array.isArray(g.graveyard)?g.graveyard:[];
 g.trinkets=Array.isArray(g.trinkets)?g.trinkets.filter(id=>TRINKETS.some(t=>t.id===id)):[];
 g.upgrades=Object.assign({smith:0,guild:0,tavern:0,abbey:0,coach:0,sanitarium:0},g.upgrades||{});
 g.reliefUsed=Object.assign({tavern:0,abbey:0,sanitarium:0},g.reliefUsed||{});
 g.shopStock=Array.isArray(g.shopStock)?g.shopStock.filter(id=>TRINKETS.some(t=>t.id===id)):[];
 const preStore=!g.store||typeof g.store!=='object'; // saved before the storehouse: carried food was counted 4 to a meal
 g.store=normalizeStore(g.store); g.packs=normalizePacks(g.packs);
 g.stats=Object.assign({expeditions:0,goldEarned:0,retreats:0,wipes:0},g.stats||{});
 g.path={best:Math.max(0,Math.floor(+(g.path&&g.path.best)||0)),depart:normalizeDepart(g.path&&g.path.depart)};
 g.locations=defaultLocations(g.locations); g.works=normalizeWorks(g.works); g.visit=normalizeVisit(g.visit); g.book=normalizeBook(g.book);
 LOCATIONS.forEach(l=>{ if(l.prison&&locationCamp(l)<=g.path.best)g.locations[l.id]='discovered'; }); // a save older than the prisons
 g.quests=defaultQuests(g.quests); migrateFreed(g); revealInitialQuests(g);
 g.bossUnlocked=g.quests.revealed.includes('boss');
 g.coach=Array.isArray(g.coach)?g.coach.filter(h=>h&&CLASSES[h.cls]):[];
 g.roster=g.roster.filter(h=>h&&CLASSES[h.cls]&&h.id);
 g.roster.concat(g.coach).forEach(h=>{ h.quirks=Array.isArray(h.quirks)?h.quirks:[];
  h.trinkets=Array.isArray(h.trinkets)?h.trinkets:[]; h.level=clamp(+h.level||0,0,maxHeroLevel());
  h.xp=Math.max(+h.xp||0,xpForLevel(h.level)); h.stress=clamp(+h.stress||0,0,200); h.weapon=+h.weapon||0;
  h.armor=+h.armor||0; h.skill=+h.skill||0; delete h.kit;
  h.pick=skillIndex(h.pick)??3; h.third=skillIndex(h.third); // what the class cannot place is put right by heroPlaces
  // hp 0 is Death's Door mid-expedition, not a corrupt value — never resurrect to full
  h.hp=(h.hp==null||isNaN(+h.hp))?maxHp(h):clamp(Math.round(+h.hp),0,maxHp(h)); });
 g.roster.concat(g.coach).forEach(h=>{ if(h.work&&!g.works.sites[h.work])h.work=null; });
 const ex=g.expedition;
 if(ex){
  if(!Array.isArray(ex.party)||!ex.map||!Array.isArray(ex.map.rooms))g.expedition=null;
  else{ // fallen heroes leave the party list; a party of 1–4 survivors is a valid expedition
   ex.party=ex.party.filter(id=>g.roster.some(h=>h.id===id));
   const rooms=ex.map.rooms;
   if(!MISSIONS.some(m=>m.id===ex.missionId)||!Array.isArray(ex.map.adj)||ex.map.adj.length!==rooms.length
     ||!Number.isInteger(ex.room)||!rooms[ex.room]||!ex.prov||typeof ex.prov!=='object')g.expedition=null;
   else{
    ex.torch=clamp(+ex.torch||0,0,100); ex.loot=Array.isArray(ex.loot)?ex.loot:[];
    ex.prov=Object.assign({food:0,oil:0,bandage:0,antivenom:0,key:0,shovel:0,flare:0},ex.prov);
    if(preStore)ex.prov.food=Math.ceil((+ex.prov.food||0)/4); // old food units → rations
    if(ex.block&&(ex.block.done||!rooms[ex.block.to]||!ex.map.adj[ex.room].includes(ex.block.to)))ex.block=null; // cleared: they walk on
    if(ex.mode==='exterior'){
     ex.depth=Math.max(0,+ex.depth||rooms[ex.room].depth||0);
     ex.maxDepth=Math.max(ex.depth,+ex.maxDepth||0);
     ex.startCamp=Math.max(0,Math.floor(+ex.startCamp||0)); ex.camp=Math.max(0,Math.floor(+ex.camp||0));
     rooms.forEach(r=>{ if(r.type==='milestone'&&!(r.camp>0))r.camp=Math.max(1,Math.floor((r.depth||0)/TUNE.exterior.campInterval)); });
     const rl=ex.roadLeg;
     if(rl&&(!Number.isInteger(rl.from)||!Number.isInteger(rl.to)||!rooms[rl.from]||!rooms[rl.to]
       ||!['ambush','curio','blocked'].includes(rl.eventKind)))ex.roadLeg=null;
    }
   }
   if(!ex.party.length)g.expedition=null;
   if(g.expedition){
   const cs=ex.combatState;
   if(cs&&Array.isArray(cs.heroes)){ // who has fallen since the turn began is out of the fight; the others fight on
    const n=cs.heroes.length; cs.heroes=cs.heroes.filter(s2=>g.roster.some(h=>h.id===s2.id)); if(cs.heroes.length<n)cs.omen=null; }
   if(cs&&(!Array.isArray(cs.heroes)||!Array.isArray(cs.enemies)||!cs.enemies.length||!cs.heroes.length
     ||cs.enemies.some(s2=>!ENEMIES[s2.key])))ex.combatState=null;
   } } }
 if(!Array.isArray(g.party)||g.party.length!==4)delete g.party; // the kept line-up of the Road Gate
 // heroes at 0 HP outside an expedition are healed by the village, as after any return
 if(!g.expedition)g.roster.forEach(h=>{ if(h.hp<=0)h.hp=maxHp(h); });
 return g; }
function load(){ saveCorrupt=false;
 try{ const raw=localStorage.getItem(SAVE_KEY); if(!raw)return null;
  const g=normalizeSave(JSON.parse(raw)); if(g)return g; throw new Error('bad save'); }
 catch(e){ saveCorrupt=true;
  try{ const bak=localStorage.getItem(SAVE_KEY+'-backup');
   if(bak)return normalizeSave(JSON.parse(bak)); }catch(e2){}
  return null; } }
/** Ready to march: not resting at a house and not working at a worksite. */
function heroReady(h){ return !h.resting&&!h.work; }
function heroById(id){ return G.roster.find(h=>h.id===id); }
/** A hero whose page can be open: one of yours, or an arrival still waiting at the Stagecoach. */
function anyHero(id,g=G){ return g.roster.concat(g.coach||[]).find(h=>h.id===id); }
/** Gives hero h the quirk q (an entry of QUIRKS_POS / QUIRKS_NEG) unless they have it or are full on that side. True when added. */
function addQuirk(h,q){ const side=QUIRKS_POS.includes(q)?QUIRKS_POS:QUIRKS_NEG;
 if(h.quirks.includes(q.key)||h.quirks.filter(k=>byKey(side,k)).length>=TUNE.expedition.quirkCap)return false;
 keepWounds(h,()=>h.quirks.push(q.key)); return true; }
function quirkObj(k){ return byKey(QUIRKS_POS,k)||byKey(QUIRKS_NEG,k); }
/** On-screen names of what a save holds by key: a quirk, an affliction or virtue, a trinket found on this run (EXP.loot). */
const quirkName=k=>(quirkObj(k)||{n:k}).n, moodName=k=>(byKey(AFFLICTIONS,k)||byKey(VIRTUES,k)||{n:k}).n;
const lootName=k=>(byKey(TRINKETS,k)||{n:k}).n;
function modsOf(h){ const m={acc:0,crit:0,dmg:0,spd:0,dodge:0,prot:0,stressRes:0,bleedRes:0,blightRes:0,hpPct:0,healPct:0};
 const add=mod=>{ if(mod)for(const k in mod)m[k]=(m[k]||0)+mod[k]; };
 (h.quirks||[]).forEach(n=>{const q=quirkObj(n); if(q)add(q.mod)});
 if(h.affliction){const a=byKey(AFFLICTIONS,h.affliction); if(a)add(a.mod);}
 if(h.virtue){const a=byKey(VIRTUES,h.virtue); if(a)add(a.mod);}
 (h.trinkets||[]).forEach(id=>{const t=TRINKETS.find(x=>x.id===id); if(t)add(t.mod);});
 return m; }
/** Level as players see it: 1-4 (h.level is 0-3 in the save and stat formulas). */
function shownLevel(h){ return h.level+1; }
/** Highest h.level (0-based): one less than the entries of TUNE.expedition.xpLevels (shown Level = this + 1). */
function maxHeroLevel(){ return TUNE.expedition.xpLevels.length-1; }
/** Total XP a hero needs for `level` (0..maxHeroLevel); the curve is TUNE.expedition.xpLevels. */
function xpForLevel(level){ const L=TUNE.expedition.xpLevels; return L[clamp(level,0,L.length-1)]; }
/** Level a total of `xp` reaches (0..maxHeroLevel). */
function levelForXp(xp){ const L=TUNE.expedition.xpLevels; let l=0; while(l<L.length-1&&xp>=L[l+1])l++; return l; }
/** The level a hero's XP has earned, raised by the player or not: putting a level up off is no way to learn from the veterans. */
function earnedLevel(h){ return Math.max(h.level,levelForXp(h.xp)); }
/** Enough XP for the next level: the player raises it with the Level up button on the hero page (levelUpHero). */
function levelReady(h){ return levelForXp(h.xp)>h.level; }
/** XP inside the current level: `have` of `need` towards the next one, or null at max level. */
function xpProgress(h){ if(h.level>=TUNE.expedition.xpLevels.length-1)return null;
 const a=xpForLevel(h.level),b=xpForLevel(h.level+1); return {have:clamp(h.xp-a,0,b-a),need:b-a}; }
/** A change to the most HP a hero can have (a trinket, armour, a quirk): the wounds stay as they are, so who was whole stays whole. */
function keepWounds(h,change){ const miss=Math.max(0,maxHp(h)-h.hp),down=h.hp<=0; change(); h.hp=down?0:clamp(maxHp(h)-miss,1,maxHp(h)); }
/** Harm outside a fight never kills, and does not lift a hero who is already down either. */
function hurtHero(h,n){ const was=h.hp; h.hp=Math.max(Math.min(1,was),was-n); return was-h.hp; }
function maxHp(h){ const c=CLASSES[h.cls],m=modsOf(h);
 return Math.round((c.hp+h.level*4+h.armor*3)*(1+m.hpPct/100)); }
function heroStats(h){ const c=CLASSES[h.cls],m=modsOf(h);
 return {maxHp:maxHp(h),dmg:[c.dmg[0]+h.weapon+h.level, c.dmg[1]+h.weapon*2+h.level*2],
  spd:c.spd+m.spd,dodge:c.dodge+m.dodge+h.armor*2,prot:clamp(c.prot+m.prot+h.armor*5,0,80),
  crit:c.crit+m.crit,acc:m.acc,dmgPct:m.dmg+h.skill*TUNE.combat.skillPct,stressRes:Math.min(TUNE.stress.maxRes,m.stressRes+h.level*TUNE.stress.levelRes),
  bleedRes:Math.min(TUNE.combat.dotResMax,20+m.bleedRes),
  blightRes:Math.min(TUNE.combat.dotResMax,20+m.blightRes),healPct:m.healPct+h.skill*TUNE.combat.skillHealPct}; }
function rosterCap(){ return 10+G.upgrades.coach*2; }
/** Is a Stagecoach standing? (read straight from G: state.js sits below village-state.js) */
function coachStands(){ return !!(G.village&&G.village.houses&&G.village.houses.coach); }
/** A Stagecoach arrival of `level` (0-based), of any class it may bring now. */
function newArrival(level){ return newHero(pick(Object.keys(CLASSES).filter(classAvailable)),level); }
/** The volunteer's seat: with fewer than four ready heroes a free Level 1 always waits at a standing Stagecoach, however many were
    hired, so a party of four (and so the next week) is never out of reach. True when one took the seat now. */
function seatVolunteer(){ if(!coachStands()||G.roster.filter(heroReady).length>=4||G.coach.some(h=>h.level===0))return false;
 G.coach.push(newArrival(0)); return true; }
/** Weekly arrivals at the Stagecoach, the last seat a Level 1 volunteer; without a standing Stagecoach nobody comes. */
function refreshCoach(){ const n=3+G.upgrades.coach;
 if(!coachStands()){G.coach=[];return;}
 if(G.coachWeek!==G.week){ G.coach=[]; G.coachRolls=0; } // a new week rolls fresh arrivals and resets the shuffle price
 G.coachWeek=G.week; // this week's arrivals are rolled: rebuilding the Stagecoach does not roll them again
 while(G.coach.length<n)G.coach.push(newArrival(G.coach.length<n-1?arrivalLevel():0)); }
/** A Stagecoach arrival's level (0-based): each Stagecoach upgrade lets veterans come, up to TUNE.shop.recruitMaxLevel and never
    above the roster's best - 1; half arrive a level lower. Unupgraded: Level 2 at most, and only after 4 missions. */
function arrivalLevel(){ const u=G.upgrades.coach||0; if(!u)return G.missionsDone>=4&&Math.random()<.4?1:0;
 const best=G.roster.reduce((a,h)=>Math.max(a,h.level),0),cap=Math.max(1,Math.min(TUNE.shop.recruitMaxLevel[u],best-1));
 return Math.max(0,cap-(Math.random()<.5?1:0)); }
