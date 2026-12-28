/* The Hollow Estate · js/archive.js
   The archivist's records (G.book): what happened in the village and on the road, week by week, and the foes the parties have met.
   They are kept from the first week, Archive or not; the Archive (js/village-archive.js) sells them to read. Nothing here changes a rule.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The records, repaired once per save (an old save starts with empty ones). */
function bookData(){ const b=G.book; return b&&b.weeks&&b.read&&b.foes&&b.known?b:(G.book=normalizeBook(b)); }
/** @returns {Book} */
function normalizeBook(b){ const o=b&&typeof b==='object'?b:{},out=/** @type {Book} */({weeks:{},read:[],foes:{},known:[]});
 for(const w in o.weeks||{}){ const p=o.weeks[w]; if(!(+w>0)||!p||typeof p!=='object')continue;
  const trip=p.trip&&Array.isArray(p.trip.who)&&missionById(p.trip.m)?{trip:p.trip}:{};
  if(trip.trip&&!Array.isArray(trip.trip.fights))delete trip.trip.fights;
  out.weeks[+w]={ev:Array.isArray(p.ev)?p.ev.filter(n=>n&&n.k):[],...trip}; }
 for(const k in o.foes||{})if(ENEMIES[k])out.foes[k]={w:Math.max(1,+o.foes[k].w||1),n:Math.max(0,+o.foes[k].n||0)};
 out.read=Array.isArray(o.read)?o.read.filter(w=>out.weeks[w]):[]; out.known=Array.isArray(o.known)?o.known.filter(k=>out.foes[k]):[];
 return out; }

/** A quest by its id. */
function missionById(id){ return MISSIONS.find(m=>m.id===id)||null; }

/* ---- what the archivist writes down ---- */
/** The page of the week that is running now. */
function bookWeek(){ const W=bookData().weeks; return W[G.week]||(W[G.week]={ev:[]}); }
/** One thing that happened this week. Ids, keys and names only, never a sentence (the words: BOOK_NOTES, js/village-archive.js). */
function bookNote(k,more={}){ bookWeek().ev.push({k,...more}); }
/** A party has met these foes / has killed one. */
function bookMeet(keys){ const F=bookData().foes; keys.forEach(k=>{ if(!F[k])F[k]={w:G.week,n:0}; }); }
function bookKill(k){ bookMeet([k]); bookData().foes[k].n++; }
/** The expedition that has just ended, before its week turns. `gold` = with the reward, `first` = the first clear of a quest, if
 *  it was one (claimFirstClear). */
function bookTrip(m,success,retreated,first,finds,gold){ const ext=isExterior(),l=missionLocation(m);
 const fell=G.graveyard.filter(d=>d.week===G.week);
 const how=!success&&!retreated?'lost':ext?(EXP.extractedBy==='flare'?'flare':EXP.extractedBy==='retreat'?'foot':'camp')
  :retreated?'back':m.objective==='boss'?'boss':'done';
 const joined=first&&first.hero?G.roster[G.roster.length-1]:null; // a freed hero has just joined the roster
 routeEnd(how); const fights=EXP.fights&&EXP.fights.length?{fights:EXP.fights}:{};
 bookWeek().trip={m:m.id,...fights,...(l?{at:l.id}:{}),how,who:[...partyHeroes(),...fell].map(h=>({n:h.name,c:h.cls})),
  ...(ext?{from:EXP.startCamp||0,camp:EXP.camp||0,...(EXP.newBest?{best:true}:{})}:{}),
  ...(how==='lost'?{}:{gold,crests:EXP.crests,busts:EXP.busts,finds}),
  ...(how==='boss'&&first&&!first.repeat?{seal:true}:{}),...(joined?{freed:{n:joined.name,c:joined.cls}}:{})}; }

/* ---- what the archivist sells ---- */
/** Weeks that are over and written down, the latest first. */
function bookPages(){ return Object.keys(bookData().weeks).map(Number).filter(w=>w<G.week).sort((a,b)=>b-a); }
/** Gold for the page of week w: last week's is cheap, every week further back costs more. */
function pagePrice(w){ const T=TUNE.archive; return T.page+T.pageStep*Math.max(0,G.week-1-w); }
/** Gold for the notes on a foe. */
function foePrice(k){ const T=TUNE.archive,e=ENEMIES[k]; return e.boss?T.boss:e.big?T.big:T.foe; }
/** Has this page, or the notes on this foe, been paid for? */
function bookHas(what,id){ const b=bookData(); return what==='page'?b.read.includes(id):b.known.includes(id); }
/** Pay for a page or for the notes on a foe: read for good. False if it is not for sale or too dear. */
function bookBuy(what,id){ const b=bookData(),page=what==='page',cost=page?pagePrice(id):b.foes[id]?foePrice(id):0;
 const list=/** @type {any[]} */(page?b.read:b.known);
 if((page?!bookPages().includes(id):!b.foes[id])||list.includes(id)||!(villageHouses().archive)||G.gold<cost)return false;
 G.gold-=cost; list.push(id); return true; }
