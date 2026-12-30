/* The Hollow Estate · js/village-archive.js
   The Archive's words: the weeks of the campaign as the archivist tells them. The records and the prices: js/archive.js, the window:
   js/village-archive-page.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** One of a few ways to say a thing: the same week always says it the same way. */
const bookSay=(w,list)=>list[w%list.length];
const bookFirst=n=>esc(String(n).split(' ')[0]);

/* ---- a week in words ---- */
/** What a visitor and the reeve agreed on: visitor.choice -> words. */
const BOOK_VISITS=/** @type {Record<string,string>} */({
 'carpenter.crew':Tx('A master carpenter came by with a crew. The reeve paid, and they hammered through the night.'),
 'carpenter.advice':Tx('A master carpenter gave advice for nothing. Builders remember such days.'),
 'monk.all':Tx('A monk said mass for the whole village. Not a hammer was lifted that week.'),
 'monk.heroes':Tx('A monk said mass for the heroes, and left with a bust under each arm.'),
 'thief.hunt':Tx('The Supplies house was robbed. A hero followed the tracks and brought everything back.'),
 'thief.let':Tx('The Supplies house was robbed. The tracks were left to the snow.'),
 'family.take':Tx('A family on the run was taken in: four mouths and one dry blanket.'),
 'family.guide':Tx('A family on the run was shown the safe road. They paid for it, which I record.'),
 'merchant.swap':Tx('A merchant with a sledge swapped crests and busts, and asked no questions.'),
 'merchant.ware':Tx('A merchant with a sledge took one trinket and left another.'),
 'dice.bet':Tx('A dice player sat down with the reeve. The sum is left out at the reeve’s request.'),
 'dice.play':Tx('A dice player came to collect. The reeve settled what the heroes owed.'),
 'soldier.train':Tx('An old soldier drilled one of the heroes until the light went.'),
 'soldier.smith':Tx('An old soldier had a word with the smith, and for a week iron was cheap.'),
 'death.back':Tx('Death sat at our board and took all the gold. One grave is empty. I have counted twice.'),
 'death.rest':Tx('Death made the reeve an offer, and was refused. I did not know that could be done.'),
 'kin.take':Tx('An heir came for the sword and stayed for the rest of it. The same nose, the same bad ideas.'),
 'kin.home':Tx('An heir was sent home with our thanks. It is the only kind thing I have written this month.'),
 'pilgrims.gifts':Tx('Pilgrims brought what they had. It was not much, and they were ashamed of it.'),
 'pilgrims.feast':Tx('There was a feast for the pilgrims. Somebody sang.'),
 'deserter.lesson':Tx('A deserter sold his notes. The drawings were poor and the advice was good.'),
 'deserter.talk':Tx('A deserter drank with our heroes. They parted as friends, which is to say quickly.'),
 'hunter.bet':Tx('A hunter bet against us. The reeve shook on it before I could object.'),
 'hunter.game':Tx('A hunter shared a meal with us and kept the bet in his pocket.'),
 'tax.pay':Tx('The Emperor’s collector was paid, and wrote us a receipt longer than this page.'),
 'tax.refuse':Tx('The Emperor’s collector left with nothing. He asked how to spell our name.'),
 'quarter.stores':Tx('A quartermaster unloaded two sledges for us. He had heard who did not come home, and asked half the price.'),
 'quarter.man':Tx('A quartermaster left one of his escort behind with us, and drove on.'),
 'widow.pay':Tx('A widow came for what was owed to her, and was paid.'),
 'widow.refuse':Tx('A widow came for what was owed to her, and was turned away. I write it down all the same.')});
const bookHouse=id=>(vBuildOf(id)||WORKSITES[id]||{n:id}).n;
const BOOK_STAGES=['',Tx('People have begun to call this place a village again.'),
 Tx('A stranger called this place a town, and nobody laughed.')];
/** One note of the village in words. New kind of note (bookNote): add it here. */
const BOOK_NOTES=/** @type {Record<string,(n:any,w:number)=>string>} */({
 house:(n,w)=>bookSay(w,[Tx('A new house stands: {house}.',{house:bookHouse(n.id)}),
  Tx('The builders drove in the last nail of a new house: {house}.',{house:bookHouse(n.id)})]),
 level:n=>Tx('The builders came down from the scaffold: {house}, Level {n}.',{house:bookHouse(n.id),n:n.n}),
 site:n=>Tx('Work has begun beyond the gate: {site}.',{site:bookHouse(n.id)}),
 heir:n=>Tx('The eldest of the family we once took in has come to carry a lantern: {h}.',{h:esc(n.n)}),
 left:n=>Tx('{h} was paid off and left without looking back.',{h:esc(n.n)}),
 top:n=>Tx('{h} reached Level {n}. There is nothing left to teach.',{h:esc(n.n),n:n.l}),
 stage:n=>BOOK_STAGES[n.n]||'',
 visit:n=>BOOK_VISITS[n.who+'.'+String(n.o).replace(/\d+$/,'')]||'',
 home:(n,w)=>bookSay(w,[Tx('Nobody marched. The stores were counted twice and came out different.'),
  Tx('Nobody marched. It was almost a quiet week.')])});
/** What happened at home that week, a line each. */
function bookVillageLines(w,p){ const hired=p.ev.filter(n=>n.k==='hire').map(n=>`${esc(n.n)} (${CLASSES[n.c].name})`),out=[];
 if(w===1)out.push(Tx('The village stood empty for thirty winters. It has now elected a reeve, because nobody else raised a hand.'));
 if(hired.length)out.push(Tx('Stepped off the coach and stayed: {x}.',{x:listAnd(hired)}));
 p.ev.forEach(n=>{ if(BOOK_NOTES[n.k])out.push(BOOK_NOTES[n.k](n,w)); });
 return out.filter(Boolean); }
/** Where the expedition went (a quest's place, else the road). */
const bookPlace=t=>t.at?(locationById(t.at)||{n:''}).n:missionById(t.m).n;
/** Who set out and what for. */
function bookOutText(w,t){ const who=listAnd(t.who.map(h=>bookFirst(h.n))),n=t.from;
 if(t.at){ const p={who,place:bookPlace(t),quest:missionById(t.m).n};
  return bookSay(w,[Tx('{who} set out. The place: {place}. The errand: “{quest}”.',p),
   Tx('The gate was opened for {who}. Written on their order: “{quest}”, {place}.',p)]); }
 return n?bookSay(w,[Tx('{who} took the Mountain Road up from Camp {n}.',{who,n}),
  Tx('{who} went back to Camp {n} and on from there.',{who,n})])
  :bookSay(w,[Tx('{who} went out by the Road Gate with the first light.',{who}),Tx('The Road Gate was opened for {who}.',{who})]); }
/** How it ended. */
function bookEndText(w,t){ const n=t.camp; return ({
 lost:()=>bookSay(w,[Tx('Nobody came back. What I know of it I have from the snow.'),
  Tx('Nobody came back. The bell was rung once for each of them.')]),
 flare:()=>Tx('A red light went up over the trees, and the carriage brought them home.'),
 foot:()=>bookSay(w,[Tx('They came back on foot, short of breath, and said little.'),
  Tx('They turned back between two fires and left some of the gold in the snow.')]),
 camp:()=>n?bookSay(w,[Tx('They rode home from Camp {n} in good order. The village took it for good news.',{n}),
  Tx('They turned home at Camp {n}, tired and laden.',{n})]):Tx('They came home the way they went.'),
 back:()=>bookSay(w,[Tx('They came back without finishing it. The place is still there. So are they.'),
  Tx('They gave it up and came home. Nobody asked twice.')]),
 done:()=>bookSay(w,[Tx('It was done, and they came home.'),Tx('They did what they were sent for, which is rarer than it sounds.')]),
 boss:()=>t.seal?Tx('The master of the place has fallen. The village keeps the seal.')
  :Tx('The master of the place was put down once more.')}[t.how]||(()=>''))(); }
/** The same in two or three words, for the list. */
function bookEndWord(t){ return ({lost:Tx('Nobody came back'),flare:Tx('Home by Signal Flare'),foot:Tx('Retreated'),
 back:Tx('Gave up the quest'), done:Tx('Quest done'),boss:t.seal?Tx('A seal won'):Tx('Boss beaten again'),
 camp:t.camp?Tx('Home from Camp {n}',{n:t.camp}):Tx('Came home')})[t.how]||''; }
/** The expedition of the week as the archivist tells it. */
function bookRoadText(w,p){ const t=p.trip; if(!t)return ''; const road=[bookOutText(w,t),bookEndText(w,t)];
 if(t.best)road.push(Tx('No party of ours had ever stood at Camp {n} before.',{n:t.camp}));
 p.ev.filter(n=>n.k==='found').forEach(n=>{ const l=locationById(n.id);
  if(l)road.push(Tx('They found a new way off the road: {place}.',{place:l.n})); });
 if(t.freed)road.push(Tx('They did not come back alone: {h} ({cls}) had been a prisoner there.',
  {h:esc(t.freed.n),cls:CLASSES[t.freed.c].name}));
 if((t.finds||[]).length)road.push(Tx('Among the things they carried: {x}.',{x:listAnd(t.finds.map(lootName))}));
 return road.join(' '); }
