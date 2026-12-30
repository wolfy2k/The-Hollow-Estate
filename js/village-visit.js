/* The Hollow Estate · js/village-visit.js
   Visits (owner 2026-12-24): after about every other return somebody waits in the village with a choice of two. Rules and words only;
   the figure on the map, the window and the news are in js/village-visitor.js. Numbers: TUNE.visits. State: G.visit.
   Nothing is forced: whoever got no answer is gone when the week turns. What a visit leaves behind is read where it counts:
   jobPrice / visitJobTake (builders), visitMass, visitForge (Blacksmith, Guild Hall), visitGift (the next recruit), visitHeir,
   visitCheap (the quartermaster: hiring, care, supplies).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- The visitors ----
   n: name (s: a shorter one for the plate on the map) · sure: no turn of his own, he comes the week ok() is true (visitWeek) ·
   came(at): the news · ok(): may they come now · come(): what they bring
   say(now): their words · about(now): what one should know, in plain words · opts(now): the choices {id, t title, fx what it gives
   and costs, one thing a line: ['+' gain, '-' cost, '' to know; the words; a side note], why it cannot be taken,
   run(arg) does it and returns the news, rows() = pick one first (ask = the question): {arg, hero | t+d, btn, why}} */
const VISITORS=/** @type {Record<string,Visitor>} */({
 carpenter:{n:Tx('Master carpenter'),s:Tx('Carpenter'),came:at=>Tx('A master carpenter waits {at}.',{at}),
  ok:()=>!visitData().job&&visitWorkLeft(),
  say:()=>Tx('“I have roofed three abbeys and buried two apprentices. Feed my men, and what you are building stands by nightfall.”'),
  about:()=>villageJobText(),
  opts:()=>{ const T=TUNE.visits.who.carpenter,x=visitGold(T.gold),j=villageJob(),house=j?vWordsOf(j.id).n:''; return [
   {id:'crew',t:Tx('Hire the crew'),fx:[...(j?[['+',j.up?Tx('The {house}: Level {x} at once, not next week',
      {house,x:shownHouseLevel(j.id)+1})
      :Tx('The {house} stands at once, not next week',{house})],['+',Tx('Your builders are free for another job this week')]]
     :[['+',Tx('The next thing you build or upgrade stands at once, not next week')],
      ['+',Tx('Your builders stay free for one more job this week')],
      ['',Tx('You still pay the price of that job')]]),
     visitPays({gold:x})],
    why:visitShort(x),run:()=>{ G.gold-=x; if(villageJob()){ villageJobWeek(); return ''; } visitData().job='now';
     return `−${gFmt(x)} · ${Tx('The crew is ready: the next thing you build or upgrade stands at once')}`; }},
   {id:'advice',t:Tx('Ask for advice'),fx:[['+',Tx('The next thing you build or upgrade costs {n}% less',{n:visitPct(T.cut)})],
     ['',Tx('It still takes a week')],visitFree()],
    run:()=>{ visitData().job='cheap'; return Tx('The next thing you build or upgrade costs {n}% less',{n:visitPct(T.cut)}); }}]; }},
 monk:{n:Tx('Monk'),came:at=>Tx('A monk waits {at}.',{at}),
  ok:()=>G.roster.filter(h=>h.stress>=TUNE.visits.who.monk.stress).length>=2,
  say:()=>Tx('“I say mass for the dead every night. The living might like a turn.”'),
  opts:()=>{ const T=TUNE.visits.who.monk,n=T.stress,b=T.busts,news=()=>Tx('All heroes: −{n} stress',{n}); return [
   {id:'all',t:Tx('A mass for the whole village'),
    fx:[visitCalm(n),['-',Tx('The builders pray too: you cannot start a building or an upgrade this week')]],
    why:villageJob()?Tx('The builders are at work: call them off first'):'',
    run:()=>{ visitStress(-n); visitData().mass=G.week; return news(); }},
   {id:'heroes',t:Tx('A mass for the heroes'),fx:[visitCalm(n),['',Tx('The builders keep working')],visitPays({busts:b})],
    why:G.busts<b?Txn(b-G.busts,'Need {n} more bust','Need {n} more busts'):'',
    run:()=>{ G.busts-=b; visitStress(-n); return `−${b} ♟ · ${news()}`; }}]; }},
 thief:{n:Tx('Storekeeper'),came:at=>Tx('The Supplies house was robbed. The storekeeper waits {at}.',{at}),
  ok:()=>goodsCount(visitHalf())>=TUNE.visits.who.thief.min&&visitSpare().length>0,
  come:()=>{ const goods=visitHalf(); for(const k in goods)G.store[k]-=goods[k]; return {goods}; },
  say:()=>Tx('“Somebody was in the Supplies house last night and left by the road. The snow kept the tracks.”'),
  about:now=>Tx('Stolen: {x}.',{x:visitGoods(now.goods)}),
  opts:now=>{ const c=TUNE.visits.who.thief.crests; return [
   {id:'hunt',t:Tx('Send a hero after the thief'),fx:[['+',Tx('All stolen supplies come back')],['+',costStr({crests:c})],
     ['-',Tx('The hero you send cannot march until next week')]],ask:Tx('Who goes after the thief?'),
    why:visitSpare().length?'':SHORT_WHY,rows:()=>visitSpare().map(h=>({arg:h.id,hero:h,btn:Tx('Send')})),
    run:id=>{ const h=heroById(id); restStart(h,'chase');
     for(const k in now.goods)G.store[k]=Math.min(storeCap(k),(G.store[k]||0)+now.goods[k]);
     G.crests+=c; return `+${c} ◆ · ${Tx('{h} brings back the supplies and rests until next week',heroT(h))}`; }},
   {id:'let',t:Tx('Let the thief go'),
    fx:[['+',Tx('All your heroes can march')],['-',Tx('The stolen supplies are lost')]],
    run:()=>Tx('The snow covers the tracks')}]; }},
 family:{n:Tx('Family on the run'),s:Tx('Family'),came:at=>Tx('A family on the run waits {at}.',{at}),
  ok:()=>!visitData().heir&&G.roster.length<rosterCap(),
  say:()=>Tx('“Whatever came to our village did not come for the cattle.” Four of them, and one dry blanket.'),
  opts:()=>{ const T=TUNE.visits.who.family,x=visitGold(T.gold),f=T.food,miss=f-(G.store.food||0); return [
   {id:'take',t:Tx('Take them in'),fx:[['+',Tx('In {w} weeks their eldest joins your heroes for free',{w:T.weeks})],
      ['+',Tx('Level {l}, with {q} good quirks',{l:visitHeirLevel()+1,q:T.quirks})],
      ['',Tx('They need a free place in the roster'),Tx('now {a} of {b}',{a:G.roster.length,b:rosterCap()})],
      ['-',`${f} ${PROVISIONS.food.n.toLowerCase()}`,Tx('you have {x}',{x:G.store.food||0})]],
    why:miss>0?Txn(miss,'Need {n} more ration','Need {n} more rations'):'',
    run:()=>{ G.store.food-=f; visitData().heir=G.week+T.weeks;
     return `−${f} ${PROVISIONS.food.n.toLowerCase()} · ${Tx('Their eldest joins your heroes in {w} weeks',{w:T.weeks})}`; }},
   {id:'guide',t:Tx('Show them the safe road'),
    fx:[['+',costStr({gold:x})],visitFree()],
    run:()=>{ G.gold+=x; return `+${gFmt(x)} · ${Tx('The family goes on by the safe road')}`; }}]; }},
 merchant:{n:Tx('Merchant'),came:at=>Tx('A merchant with a sledge waits {at}.',{at}),
  ok:()=>Math.max(G.crests,G.busts)>=2,
  come:()=>{ const pool=commonTrinkets().map(t=>t.id).filter(id=>!G.trinkets.includes(id)&&!(G.shopStock||[]).includes(id)),wares=[];
   while(wares.length<TUNE.visits.who.merchant.wares&&pool.length)wares.push(pool.splice(RI(0,pool.length-1),1)[0]); return {wares}; },
  say:()=>Tx('“Silver, bone, saints. I ask no questions and I answer none.”'),
  opts:now=>{ const max=TUNE.visits.who.merchant.max; return [
   {id:'swap',t:Tx('Swap heirlooms'),fx:[['+',Tx('Crests become busts, or busts become crests')],
     ['',Tx('One for one, up to {max}',{max}),Tx('you have {c} ◆ and {b} ♟',{c:G.crests,b:G.busts})]],
    ask:Tx('How many?'),
    why:Math.max(G.crests,G.busts)<2?Tx('Nothing to swap'):'',rows:()=>visitSwaps(max),
    run:arg=>{ const c=arg[0]==='c',n=+arg.slice(1); G.crests+=c?-n:n; G.busts+=c?n:-n;
     return c?`−${n} ◆ · +${n} ♟`:`−${n} ♟ · +${n} ◆`; }},
   ...now.wares.filter(id=>!G.trinkets.includes(id)).map((id,i)=>{ const t=TRINKETS.find(x=>x.id===id),own=visitTrinkets();
    return {id:'ware'+i,t:Tx('Trade for {n}',{n:t.n}),
    fx:[['+',t.d],['-',Tx('One of your trinkets that nobody wears'),Tx('you have {x}',{x:own.length})]],
    ask:Tx('Which trinket do you give?'),why:own.length?'':Tx('No spare trinket'),
    rows:()=>visitTrinkets().map(o=>({arg:o.id,t:o.n,d:o.d,btn:Tx('Give')})),
    run:o=>{ G.trinkets=G.trinkets.filter(x=>x!==o); G.trinkets.push(id); return Tx('{a} for {b}: a fair trade, says the merchant',
     {a:TRINKETS.find(x=>x.id===o).n,b:t.n}); }}; })]; }},
 dice:{n:Tx('Dice player'),came:at=>Tx('A dice player waits {at}.',{at}),
  ok:()=>!!villageHouses().tavern,
  say:()=>Tx('“Your heroes owe me money. We could make it interesting.”'),
  opts:()=>{ const T=TUNE.visits.who.dice,x=visitGold(T.bet),w=visitGold(T.win),d=visitGold(T.debts),n=T.stress; return [
   {id:'bet',t:Tx('Play for it'),fx:[['+',Tx('{p}% chance: you win {x}g',{p:visitPct(T.chance),x:w-x})],
     ['-',Tx('{p}% chance: you lose {x}g',{p:visitPct(1-T.chance),x}),Tx('you have {x}',{x:costStr({gold:G.gold})})]],
    why:visitShort(x),
    run:()=>{ const won=Math.random()<T.chance; G.gold+=won?w-x:-x;
     return won?`+${gFmt(w-x)} · ${Tx('The dice are kind, which is suspicious')}`:`−${gFmt(x)} · ${Tx('The dice are not kind')}`; }},
   {id:'play',t:Tx('Let the heroes play'),fx:[visitCalm(n),visitPays({gold:d})],
    why:visitShort(d),run:()=>{ G.gold-=d; visitStress(-n); return `−${gFmt(d)} · ${Tx('All heroes: −{n} stress',{n})}`; }}]; }},
 soldier:{n:Tx('Old soldier'),came:at=>Tx('An old soldier waits {at}.',{at}),
  ok:()=>!!villageHouses().smith&&visitPupils().some(r=>!r.why),
  say:()=>Tx('“I was the best blade of a regiment that no longer exists. Draw your own conclusions.”'),
  opts:()=>{ const T=TUNE.visits.who.soldier; return [
   {id:'train',t:Tx('Train one hero'),
    fx:[['+',Tx('One hero you choose: +{xp} XP',{xp:T.xp})],['-',Tx('The same hero: +{n} stress',{n:T.stress})]],
    ask:Tx('Who trains?'),
    why:visitPupils().some(r=>!r.why)?'':Tx('Nobody can train now'),rows:visitPupils,
    run:id=>{ const h=heroById(id); h.xp+=T.xp; visitStress(T.stress,[h]);
     return Tx('{h} trains hard: +{xp} XP, +{n} stress',{...heroT(h),xp:T.xp,n:T.stress}); }},
   {id:'smith',t:Tx('A word with the smith'),
    fx:[['+',Tx('Weapons and armour at the Blacksmith cost {n}% less this week',{n:visitPct(T.cut)})],visitFree()],
    run:()=>{ visitData().smith=G.week; return Tx('Weapons and armour cost {n}% less this week',{n:visitPct(T.cut)}); }}]; }},
 widow:{n:Tx('Widow'),came:at=>Tx('A widow waits {at}.',{at}),
  ok:()=>!!visitFallen(),
  come:()=>{ const d=visitFallen()||{}; return {fallen:d.name||'',weapon:Math.max(1,d.weapon==null?+d.level||0:d.weapon)}; },
  say:now=>Tx('“{name} was mine. The letter said snow. It is always snow.”',{name:esc(now.fallen)}),
  opts:now=>{ const T=TUNE.visits.who.widow,x=visitGold(T.gold),name=esc(now.fallen.split(' ')[0]); return [
   {id:'pay',t:Tx('Pay what is owed'),fx:[visitCalm(T.stress),['+',costStr({busts:T.busts})],visitPays({gold:x})],
    why:visitShort(x),
    run:()=>{ G.gold-=x; G.busts+=T.busts; visitStress(-T.stress);
     return `−${gFmt(x)} · +${T.busts} ♟ · ${Tx('All heroes: −{n} stress',{n:T.stress})}`; }},
   {id:'refuse',t:Tx('Turn her away'),fx:[['+',Tx('The next hero you recruit gets {name}’s +{l} weapon',{name,l:now.weapon})],
     ['-',Tx('All heroes: +{n} stress',{n:T.refuse}),visitStressNow(T.refuse)]],
    run:()=>{ visitStress(T.refuse); visitData().gift=now.weapon;
     return `${Tx('All heroes: +{n} stress',{n:T.refuse})} · ${
      Tx('the next hero you recruit gets a +{l} weapon',{l:now.weapon})}`; }}]; }},
 quarter:{n:Tx('Quartermaster'),sure:true,came:at=>Tx('A quartermaster with two laden sledges waits {at}.',{at}),
  ok:()=>{ const L=visitLost(); return L.n>=TUNE.visits.who.quarter.fell&&L.gear>0; },
  come:()=>{ const {gear,level}=visitLost(); return {gear:Math.max(1,gear),level}; },
  say:()=>Tx('“Word of your dead came down the road before you did. I have two full sledges, no regiment and no questions.”'),
  opts:now=>{ const T=TUNE.visits.who.quarter,n=visitPct(T.cut),w=T.weeks,l=visitManLevel(now),g=visitManGear(now); return [
   {id:'stores',t:Tx('Unload the sledges'),
    fx:[['+',Tx('Weapons, armour and skill training cost {n}% less, up to +{g}',{n,g:now.gear}),Tx('what your fallen had on average')],
     ['+',Tx('Recruits, the Tavern, the Abbey, the Sanitarium and supplies for the road cost {n}% less',{n})],
     ['',Txn(w,'For {n} week','For {n} weeks')],visitFree()],
    run:()=>{ visitData().help={until:G.week+w-1,gear:now.gear};
     return Txn(w,'The quartermaster’s stores are open for {n} week','The quartermaster’s stores are open for {n} weeks'); }},
   {id:'man',t:Tx('Take one of the escort'),
    fx:[['+',Tx('A Level {l} hero joins your heroes now',{l:l+1})],
     ...(g?[['+',Tx('With +{g} weapon, armour and skill training',{g})]]:[]),visitFree(),['-',Tx('The sledges drive on')]],
    why:G.roster.length>=rosterCap()?Tx('No free place in the roster'):'',
    run:()=>{ const h=newArrival(l); h.weapon=h.armor=h.skill=g; h.hp=maxHp(h); G.roster.push(h); bookNote('heir',{n:h.name});
     return Tx('{h}, Level {l}, joins your heroes',{...heroT(h),l:shownLevel(h)}); }}]; }}
});

function visitData(){ if(!G.visit)G.visit={seen:[],last:0}; return G.visit; }
/** Who waits now ({k} = a VISITORS key and what came with them), or null. */
function visitNow(){ return visitData().now||null; }
/** Gold in a visit grows with the road, like the Tavern's prices (reliefMult), to 5g. */
function visitGold(n){ return Math.round(n*reliefMult()/5)*5; }
const visitPct=x=>Math.round(x*100);

/* ---- What a visit leaves behind ---- */
/** A price of paid building work: the master carpenter's advice takes a share off the next job. */
function jobPrice(n,gold=true,cut=visitData().job==='cheap'){ if(!cut)return n; const x=n*(1-TUNE.visits.who.carpenter.cut);
 return gold?Math.round(x/5)*5:Math.ceil(x); }
/** The carpenter's favour for the job that starts now ('now' = it stands at once, 'cheap'), used up. */
function visitJobTake(){ const v=visitData(),j=v.job||''; delete v.job; return j; }
/** The builders are at the monk's mass: no paid work can start this week. */
function visitMass(){ return visitData().mass===G.week; }
/** Share of the Blacksmith's or Guild Hall's price for the step from `lvl`: the old soldier's word or the quartermaster's stores,
 *  whichever is better (they never add up). */
function visitForge(key,lvl=0){ const q=visitHelp(); return Math.min(q&&lvl<q.gear?visitCheap():1,visitSoldier(key)); }
const visitSoldier=key=>key!=='skill'&&visitData().smith===G.week?1-TUNE.visits.who.soldier.cut:1;
/** The quartermaster's stores while they are open ({until, gear}), or null. */
function visitHelp(){ const q=visitData().help; return q&&G.week<=q.until?q:null; }
/** Share of the price of hiring, care and supplies for the road (the quartermaster). */
function visitCheap(){ return visitHelp()?1-TUNE.visits.who.quarter.cut:1; }
/** The widow's gift goes to the hero hired now: the weapon level it brings (0 = there is none). */
function visitGift(h){ const v=visitData(),n=v.gift||0; delete v.gift; if(n<=h.weapon)return 0; h.weapon=n; return n; }
/** Lines about favours still open, by where they count: 'build', 'smith', 'coach', 'heir' ('' = nothing). */
function visitNote(at){ const v=visitData(),T=TUNE.visits.who;
 if(at==='heir')return !v.heir?'':v.heir>G.week
  ?Txn(v.heir-G.week,'The family’s eldest arrives in {n} week.','The family’s eldest arrives in {n} weeks.')
  :Tx('The family’s eldest waits for a free place in the roster.');
 return at==='build'?(v.job==='now'?Tx('The master carpenter is here: the next thing you build or upgrade stands at once.')
   :v.job==='cheap'?Tx('The master carpenter’s advice: the next thing you build or upgrade costs {n}% less.',
    {n:visitPct(T.carpenter.cut)}):'')
  :at==='help'?visitHelpText()
  :at==='smith'?(visitSoldier('weapon')<1?Tx('The old soldier’s word: {n}% off this week.',{n:visitPct(T.soldier.cut)}):'')
  :v.gift?Tx('The widow’s gift waits: the next hero you recruit gets a +{n} weapon.',{n:v.gift}):''; }

/** The quartermaster's offer as a line ('' = his stores are not open). */
function visitHelpText(){ const q=visitHelp(); return !q?'':Txn(q.until-G.week+1,
 'The quartermaster’s stores: {p}% off gear and training up to +{g}, recruits, care and supplies. This is the last week.',
 'The quartermaster’s stores: {p}% off gear and training up to +{g}, recruits, care and supplies, for {n} more weeks.',
 {p:visitPct(TUNE.visits.who.quarter.cut),g:q.gear}); }

/* ---- Small helpers ---- */
/** Every hero's stress goes up or down; a visit alone never pushes anyone to the breaking point. */
function visitStress(n,hs=G.roster){ const top=TUNE.stress.resolve-1;
 hs.forEach(h=>{ h.stress=n<0?Math.max(0,h.stress+n):Math.max(h.stress,Math.min(top,h.stress+n)); }); }
/** Lines of a choice (fx): calmer heroes, a price with what you have, no price at all. */
/* the most stressed hero it really changes stands for all: before and after ('' = it changes nobody) */
const visitStressNow=n=>{ const top=TUNE.stress.resolve-1,now=h=>Math.round(h.stress);
 const to=h=>n<0?Math.max(0,now(h)+n):Math.max(now(h),Math.min(top,now(h)+n));
 const h=G.roster.filter(x=>to(x)!==now(x)).sort((a,b)=>b.stress-a.stress)[0];
 return h?Tx('{h}: {x}',{...heroT(h),x:fromTo(now(h),to(h),n>0)}):''; };
const visitCalm=n=>['+',Tx('All heroes: −{n} stress',{n}),visitStressNow(-n)];
const visitPays=c=>['-',costStr(c),Tx('you have {x}',{x:costStr(Object.fromEntries(Object.keys(c).map(k=>[k,G[k]])))})];
const visitFree=()=>['',Tx('It costs you nothing')];
const visitGoods=g=>Object.keys(g).map(k=>provCount(k,g[k]).toLowerCase()).join(', ');
/** Half of every shelf, rounded down: what a thief takes. */
function visitHalf(){ const out=/** @type {Record<string,number>} */({});
 for(const k in G.store){ const n=Math.floor((G.store[k]||0)/2); if(n)out[k]=n; } return out; }
/** Heroes who can be spared for the week (four must stay ready to march). */
const visitSpare=()=>G.roster.filter(h=>heroReady(h)&&!restLeavesShort(h));
/** Trinkets in the chest that nobody wears. */
const visitTrinkets=()=>TRINKETS.filter(t=>G.trinkets.includes(t.id)&&!G.roster.some(h=>h.trinkets.includes(t.id)));
/** The latest fallen hero of the last weeks, for the widow. */
function visitFallen(){ const d=G.graveyard[G.graveyard.length-1]; return d&&d.week>=G.week-TUNE.visits.who.widow.weeks?d:null; }
/** Who fell last week: how many, their mean gear and their mean level (0-based). Sending bare recruits to die earns nothing. */
function visitLost(){ const d=G.graveyard.filter(x=>x.week===G.week-1),mean=f=>d.length?d.reduce((a,x)=>a+(f(x)||0),0)/d.length:0;
 return {n:d.length,gear:Math.round(mean(x=>(+x.weapon||0)+(+x.armor||0)+(+x.skill||0))/3),level:Math.round(mean(x=>+x.level))}; }
/** The quartermaster's man: a level below the fallen, his gear a step below theirs. */
const visitManLevel=now=>Math.max(0,now.level-1),visitManGear=now=>Math.max(0,now.gear-1);
/** Is there any paid work left for the builders? */
function visitWorkLeft(){ const h=villageHouses(),W=worksData().sites;
 return villagePlans().some(b=>!villageOwned(b.id)&&b.cost>0)||UPGRADES.some(u=>h[u.id]&&G.upgrades[u.id]<upMax(u))
  ||Object.keys(TUNE.works.sites).some(id=>!W[id])&&worksFreePlots().length>0; }
const visitShort=n=>G.gold<n?Tx('Need {x}g more',{x:n-G.gold}):'';
/** The level the family's eldest would come with (0-based): one below your best hero. */
const visitHeirLevel=()=>Math.max(0,G.roster.reduce((a,h)=>Math.max(a,h.level),0)-1);

/** The merchant's rates: 6, 4 or 2 of what you have, both ways. */
function visitSwaps(max){ return ['crests','busts'].flatMap(k=>[max,max-2,max-4].filter(n=>n>0&&n<=G[k]).map(n=>k==='crests'
 ?{arg:'c'+n,t:Tx('Give {n} ◆, get {n} ♟',{n}),d:visitPurse(-n),btn:Tx('Swap')}
 :{arg:'b'+n,t:Tx('Give {n} ♟, get {n} ◆',{n}),d:visitPurse(n),btn:Tx('Swap')})); }
/** The heirlooms before and after a swap (n crests more, n busts fewer). */
const visitPurse=n=>`◆ ${fromTo(G.crests,G.crests+n,n<0)} · ♟ ${fromTo(G.busts,G.busts-n,n>0)}`;
/** Heroes the old soldier can train: home, below the last level, and calm enough for the drill. */
function visitPupils(){ const n=TUNE.visits.who.soldier.stress;
 return G.roster.filter(h=>heroReady(h)&&xpProgress(h)).map(h=>({arg:h.id,hero:h,btn:Tx('Train'),
  after:h.stress+n,xp:TUNE.visits.who.soldier.xp,why:h.stress+n>=TUNE.stress.resolve?Tx('Too strained'):''})); }

/* ---- The weeks ---- */
/** Somebody comes: they wait until the week turns. */
function visitCome(k){ const v=visitData(),V=VISITORS[k]; v.now={k,...(V.come?V.come():{})};
 if(!V.sure)v.seen=v.seen.filter(x=>x!==k).concat(k); v.last=G.week; }
/** Whose turn it is: somebody who has not been here since the others were, and has a reason to come ('' = nobody). */
function visitTurn(){ const v=visitData(),can=Object.keys(VISITORS).filter(k=>!VISITORS[k].sure&&VISITORS[k].ok());
 let pool=can.filter(k=>!v.seen.includes(k));
 for(const keep of [3,1])if(!pool.length){ v.seen=v.seen.slice(-keep);
  pool=can.filter(k=>!v.seen.includes(k)); } return pool.length?pick(pool):''; }
/** The week turns (passWeek): whoever got no answer has gone, the family's eldest may arrive, and about every other week, never two
 *  weeks in a row, somebody new waits. After a disaster on the road it is always the quartermaster. */
function visitWeek(){ const v=visitData(),T=TUNE.visits; delete v.now; visitHeir(); if(v.help&&!visitHelp())delete v.help;
 const sure=Object.keys(VISITORS).find(k=>VISITORS[k].sure&&VISITORS[k].ok()); if(sure)return visitCome(sure);
 if(G.week<T.from||(v.last&&G.week-v.last<2)||Math.random()>=T.chance)return;
 const k=visitTurn(); if(k)visitCome(k); }
/** The family keeps its word: their eldest joins as soon as the weeks are up and there is a free place. */
function visitHeir(){ const v=visitData(); if(!v.heir||G.week<v.heir||G.roster.length>=rosterCap())return;
 const h=newArrival(visitHeirLevel()),good=QUIRKS_POS.map(q=>q.key); h.quirks=[]; h.stress=0;
 while(h.quirks.length<TUNE.visits.who.family.quirks)h.quirks.push(good.splice(RI(0,good.length-1),1)[0]);
 h.hp=maxHp(h); G.roster.push(h); bookNote('heir',{n:h.name}); delete v.heir; v.came=h.id; }
/** The choices of whoever waits now. */
function visitOpts(){ const now=visitNow(); return now?VISITORS[now.k].opts(now):[]; }
/** Take a choice (`arg` = the picked row, where there are rows): the visitor leaves. The news, or null when it cannot be taken. */
function visitDo(id,arg){ const o=visitOpts().find(x=>x.id===id); if(!o||o.why)return null;
 if(o.rows&&!o.rows().some(r=>r.arg===arg&&!r.why))return null;
 const text=o.run(arg); bookNote('visit',{who:visitData().now.k,o:id}); delete visitData().now; return text; }
