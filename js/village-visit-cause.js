/* The Hollow Estate · js/village-visit-cause.js
   Visitors with a reason (owner 2026-12-30): they come because of what happened on the road, not by turn. Added to VISITORS, whose
   fields are told in js/village-visit.js; `about` says why they came. Each deal has a price or a limit, so nobody can farm it:
   Death names the price and gives each hero back once, a lost quest brings the deserter once, a boss brings the pilgrims once.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
Object.assign(VISITORS,/** @type {Record<string,Visitor>} */({
 death:{n:Tx('Death'),sure:true,came:at=>Tx('Death waits {at}. Nobody saw the way they came.',{at}),
  ok:()=>visitDead().length>0&&visitLost().n<TUNE.visits.who.quarter.fell&&visitDeathCan().length>0,
  come:()=>visitDeathAsk(),
  say:now=>now.ask==='gold'?Tx('“I have no use for gold. I only like to watch people count what is left.”')
   :now.ask==='house'?Tx('“Everybody offers me gold. Nobody has ever offered me a house.”')
   :Tx('“A life for a life. I would let you choose, but you would take all week over it.”'),
  about:()=>{ const [a,b]=visitDead().map(d=>esc(d.name));
   return b?Tx('{a} and {b} fell last week.',{a,b}):a?Tx('{name} fell last week.',{name:a}):''; },
  opts:now=>{ const T=TUNE.visits.who.death,D=visitDead(),d=D[0],p=visitDeathPrice(now); return [
   {id:'back',t:D.length>1?Tx('Bring one of them back'):d?Tx('Bring {name} back',{name:esc(d.name)}):Tx('Bring the hero back'),
    fx:[...(D.length>1?[['+',Tx('One of them comes back to life: {a} or {b}',{a:esc(D[0].name),b:esc(D[1].name)}),
       Tx('with their weapon, armour and skill training')]]
      :d?[['+',Tx('{name}, Level {l}, comes back to life',{name:esc(d.name),l:d.level+1}),
       Tx('with their weapon, armour and skill training')]]:[]),p.fx,
     ['-',Tx('They come back with {n} stress and a new bad quirk, and rest until next week',{n:T.stress})],
     ['',Tx('Nobody comes back twice')]],
    why:!d?Tx('Too late'):p.why||(now.ask!=='hero'&&G.roster.length>=rosterCap()?Tx('No free place in the roster'):''),
    ...(D.length>1?{ask:Tx('Who comes back?'),
     rows:()=>D.map(x=>({arg:x.hero.id,hero:x.hero,btn:Tx('Bring back'),after:T.stress}))}:{}),
    run:id=>{ const x=D.find(y=>y.hero.id===id)||d,paid=p.pay(),h=visitRaise(x);
     return `${paid} · ${Tx('{h} opens their eyes and asks what day it is',heroT(h))}`; }},
   {id:'rest',t:Tx('Let the dead rest'),fx:[visitCalm(T.calm),visitFree()],
    run:()=>{ visitStress(-T.calm); return Tx('All heroes: −{n} stress',{n:T.calm}); }}]; }},
 quarter:{n:Tx('Quartermaster'),sure:true,came:at=>Tx('A quartermaster with two laden sledges waits {at}.',{at}),
  ok:()=>{ const L=visitLost(); return L.n>=TUNE.visits.who.quarter.fell&&L.gear>0; },
  come:()=>({gear:Math.max(1,visitLost().gear)}),
  say:()=>Tx('“Word of your dead came down the road before you did. I have two full sledges, no regiment and no questions.”'),
  opts:now=>{ const T=TUNE.visits.who.quarter,n=visitPct(T.cut),w=T.weeks,M=visitMen(); return [
   {id:'stores',t:Tx('Unload the sledges'),
    fx:[['+',Tx('Weapons, armour and skill training cost {n}% less, up to +{g}',{n,g:now.gear}),Tx('what your fallen had on average')],
     ['+',Tx('Recruits, the Tavern, the Abbey, the Sanitarium and supplies for the road cost {n}% less',{n})],
     ['',Txn(w,'For {n} week','For {n} weeks')],visitFree()],
    run:()=>{ visitData().help={until:G.week+w-1,gear:now.gear};
     return Txn(w,'The quartermaster’s stores are open for {n} week','The quartermaster’s stores are open for {n} weeks'); }},
   {id:'men',t:Txn(M.length||T.men,'Take {n} of the escort','Take {n} of the escort'),
    fx:[...M.map(m=>['+',Tx('A Level {l} {cls} joins your heroes now',{l:m.level+1,cls:CLASSES[m.cls].name}),
      Tx('+{w} weapon, +{a} armour, +{s} skill training',{w:m.weapon,a:m.armor,s:m.skill})]),
     visitFree(),['-',Tx('The sledges drive on')]],
    why:M.length?'':Tx('No free place in the roster'),
    run:()=>{ const names=M.map(m=>{ const h=newHero(m.cls,m.level); for(const k of ['weapon','armor','skill'])h[k]=m[k];
      h.hp=maxHp(h); G.roster.push(h); return esc(h.name.split(' ')[0]); });
     return Txn(names.length,'{who} joins your heroes','{n} heroes join you: {who}',{who:names.join(', ')}); }}]; }},
 pilgrims:{n:Tx('Pilgrims'),cause:true,came:at=>Tx('Pilgrims wait {at}. They have heard what you did.',{at}),
  ok:()=>visitSeal()>0,come:()=>{ visitData().thanked=visitSeal(); return {}; },
  say:()=>Tx('“We prayed for thirty years that somebody would go in there. We did not think to pray for somebody to come out.”'),
  about:()=>Tx('They came because you beat a boss.'),
  opts:()=>{ const T=TUNE.visits.who.pilgrims,n=T.heirlooms,x=visitGold(T.gold); return [
   {id:'gifts',t:Tx('Accept their gifts'),fx:[['+',costStr({crests:n,busts:n})],visitFree()],
    run:()=>{ G.crests+=n; G.busts+=n; return `+${n} ◆ · +${n} ♟`; }},
   {id:'feast',t:Tx('Hold a feast for them'),fx:[visitCalm(T.calm),visitPays({gold:x})],why:goldShort(x),
    run:()=>{ G.gold-=x; visitStress(-T.calm); return `−${gFmt(x)} · ${Tx('All heroes: −{n} stress',{n:T.calm})}`; }}]; }},
 deserter:{n:Tx('Deserter'),cause:true,came:at=>Tx('A deserter waits {at}.',{at}),
  ok:()=>!!visitFailed()&&visitPresent(visitFailed()).length>0,
  come:()=>{ const t=visitFailed(),v=visitData(); v.failed=[...(v.failed||[]),t.m]; return {quest:t.m}; },
  say:()=>Tx('“I ran from that place too. The difference between us is that I took notes.”'),
  about:now=>{ const m=MISSIONS.find(x=>x.id===now.quest); return m?Tx('They came because you did not finish {quest}.',{quest:m.n}):''; },
  opts:now=>{ const T=TUNE.visits.who.soldier,D=TUNE.visits.who.deserter,x=visitGold(D.gold),rows=()=>visitClass(now.quest); return [
   {id:'lesson',t:Tx('Pay for the notes'),fx:[['+',Tx('One hero who was there: +{n} XP',{n:T.xp})],visitPays({gold:x}),
     ['-',Tx('That hero: +{n} stress',{n:T.stress})]],
    ask:Tx('Who learns from it?'),rows,why:goldShort(x)||(rows().some(r=>!r.why)?'':Tx('Nobody who was there can learn now')),
    run:id=>{ const h=heroById(id); G.gold-=x; h.xp+=T.xp; h.stress+=T.stress;
     return `−${gFmt(x)} · ${Tx('{h}: +{n} XP, +{s} stress',{...heroT(h),n:T.xp,s:T.stress})}`; }},
   {id:'talk',t:Tx('Drink with the deserter'),fx:[visitCalm(D.calm),visitFree()],
    run:()=>{ visitStress(-D.calm); return Tx('All heroes: −{n} stress',{n:D.calm}); }}]; }},
 hunter:{n:Tx('Hunter'),cause:true,came:at=>Tx('A hunter waits {at}.',{at}),
  ok:()=>{ const v=visitData(),t=visitTrips(TUNE.visits.who.hunter.trips);
   return !v.hunt&&G.week>=(v.hunter||0)&&t.length===TUNE.visits.who.hunter.trips&&t.every(x=>x.from!=null&&!x.best); },
  come:()=>{ visitData().hunter=G.week+TUNE.visits.who.hunter.wait; return {}; },
  say:()=>Tx('“You wear the same snow flat every week. I have money that says you will never see the next fire.”'),
  about:()=>Txn(TUNE.visits.who.hunter.trips,'They came because your last expedition found no new camp.',
   'They came because your last {n} expeditions found no new camp.'),
  opts:()=>{ const T=TUNE.visits.who.hunter,x=visitGold(T.gold),camp=pathBest()+1; return [
   {id:'bet',t:Tx('Take the bet'),
    fx:[['+',visitPrize().length?Tx('Win a trinket and {x}',{x:costStr({crests:T.crests})}):Tx('Win {x}',{x:costStr({crests:T.crests*3})})],
     ['',Txn(T.weeks,'Reach Camp {camp} within {n} week, on an expedition where nobody falls',
      'Reach Camp {camp} within {n} weeks, on an expedition where nobody falls',{camp})],visitPays({gold:x})],
    why:goldShort(x),run:()=>{ G.gold-=x; visitData().hunt={until:G.week+T.weeks-1,camp};
     return `−${gFmt(x)} · ${Tx('The bet is on: Camp {camp}, and nobody falls',{camp})}`; }},
   {id:'game',t:Tx('Share a meal instead'),
    fx:[['+',visitGoods({food:T.goods,bandage:T.goods}),Tx('as far as your shelves have room')],visitFree()],
    run:()=>{ for(const k of ['food','bandage'])G.store[k]=Math.max(G.store[k]||0,Math.min(storeCap(k),(G.store[k]||0)+T.goods));
     return Tx('The hunter leaves some supplies behind'); }}]; }},
 tax:{n:Tx('Tax collector'),cause:true,came:at=>Tx('A tax collector waits {at}.',{at}),
  ok:()=>G.gold>TUNE.visits.who.tax.from&&G.week>=(visitData().tax||0),
  come:()=>{ const T=TUNE.visits.who.tax; visitData().tax=G.week+T.soon; return {price:Math.round(G.gold*T.share/5)*5}; },
  gone:()=>visitStress(TUNE.visits.who.tax.stress),
  say:()=>Tx('“The Emperor has lost a war, a province and his good humour. He hears that you, on the other hand, are doing well.”'),
  about:()=>Tx('They came because the village has more than {x}.',{x:gFmt(TUNE.visits.who.tax.from)}),
  opts:now=>{ const T=TUNE.visits.who.tax,x=now.price; return [
   {id:'pay',t:Tx('Pay the tax'),fx:[['+',Tx('They leave you alone for {n} weeks',{n:T.wait})],visitPays({gold:x})],why:goldShort(x),
    run:()=>{ G.gold-=x; visitData().tax=G.week+T.wait;
     return `−${gFmt(x)} · ${Tx('The village has a receipt with a very large seal')}`; }},
   {id:'refuse',t:Tx('Refuse'),fx:[['+',Tx('You keep your gold')],
     ['-',Tx('All heroes: +{n} stress',{n:T.stress}),visitStressNow(T.stress)],
     ['',Tx('They may be back in {n} weeks',{n:T.soon})]],
    run:()=>{ visitStress(T.stress); return Tx('All heroes: +{n} stress',{n:T.stress}); }}]; }}
}));

/* ---- What happened ---- */
/** The last `n` expeditions in the archivist's records, the latest first; none if nobody marched last week. */
function visitTrips(n){ const W=bookData().weeks,out=/** @type {BookTrip[]} */([]); if(!W[G.week-1]||!W[G.week-1].trip)return out;
 for(let w=G.week-1;w>0&&out.length<n;w--)if(W[w]&&W[w].trip)out.push(W[w].trip); return out; }
/** Week of a boss beaten for the first time in the last weeks and not thanked for yet (0 = none). */
function visitSeal(){ const W=bookData().weeks,v=visitData();
 for(let w=G.week-1;w>=G.week-TUNE.visits.who.pilgrims.weeks&&w>(v.thanked||0);w--)if(W[w]&&W[w].trip&&W[w].trip.seal)return w; return 0; }
/** A quest given up or lost in the last weeks that no deserter came for yet, or null. */
function visitFailed(){ const W=bookData().weeks,done=visitData().failed||[];
 for(let w=G.week-1;w>=G.week-TUNE.visits.who.deserter.weeks;w--){ const t=W[w]&&W[w].trip;
  if(t&&t.from==null&&(t.how==='lost'||t.how==='back')&&!done.includes(t.m))return t; } return null; }
/** The names of the heroes who were on trip `t` and still live here. */
const visitPresent=t=>t.who.map(x=>x.n).filter(n=>G.roster.some(h=>h.name===n));
/** Heroes to teach what went wrong on a quest: only those who were there. */
function visitClass(quest){ const W=bookData().weeks,w=Object.keys(W).map(Number).sort((a,b)=>b-a).find(x=>W[x].trip&&W[x].trip.m===quest);
 const names=w?visitPresent(W[w].trip):[]; return visitPupils().filter(r=>names.includes(r.hero.name)); }
/** Trinkets nobody owns that a bet can be paid with. */
const visitPrize=()=>commonTrinkets().filter(t=>!G.trinkets.includes(t.id));

/* ---- Death ---- */
/** The heroes who fell last week and may come back, the best first, as the graveyard keeps them for that week.
 *  Green recruits are not worth Death's trouble, and nobody returns twice. */
function visitDead(){ const lv=TUNE.visits.who.death.level;
 return G.graveyard.filter(d=>d.week===G.week-1&&d.hero&&d.level>=lv&&!d.hero.back)
 .sort((a,b)=>b.level-a.level||b.weapon+b.armor+b.skill-a.weapon-a.armor-a.skill); }
/** The house Death wants: the most upgraded one (of equals the dearest). Never the Stagecoach: without it nobody new would come. */
const visitDeathHouse=()=>VBUILD.filter(b=>b.up&&b.id!=='coach'&&villageOwned(b.id))
 .sort((a,b)=>G.upgrades[b.up]-G.upgrades[a.up]||b.cost-a.cost)[0];
/** The hero Death wants: the least of those who are nearly as good as the best of the dead. */
function visitDeathHero(){ const d=visitDead()[0],sum=h=>h.weapon+h.armor+h.skill;
 return d?G.roster.filter(h=>h.level>=d.level-TUNE.visits.who.death.under).sort((a,b)=>a.level-b.level||sum(a)-sum(b))[0]:undefined; }
/** What Death can ask of this village: gold only of the rich, a house or a hero only where there is one. */
const visitDeathCan=()=>[G.gold>=TUNE.visits.who.death.gold?'gold':'',visitDeathHouse()?'house':'',visitDeathHero()?'hero':'']
 .filter(Boolean);
/** Death names one price on arrival, and it stays: which house, which hero, how much. */
function visitDeathAsk(){ const T=TUNE.visits.who.death,ask=pick(visitDeathCan());
 return ask==='gold'?{ask,price:Math.max(T.gold,Math.round(G.gold*T.share/5)*5)}
  :{ask,want:ask==='house'?visitDeathHouse().id:visitDeathHero().id}; }
/** The price named: how the offer says it, why it cannot be paid, and paying it (returns the news). */
function visitDeathPrice(now){
 if(now.ask==='gold'){ const x=now.price;
  return {fx:visitPays({gold:x}),why:goldShort(x),pay:()=>{ G.gold-=x; return `−${gFmt(x)}`; }}; }
 if(now.ask==='house'){ const b=vBuildOf(now.want),x=G.upgrades[b.up];
  return {fx:['-',Tx('Death takes the {house}',{house:b.n}),x?Tx('with its charter and all its upgrades'):Tx('with its charter')],
   why:villageOwned(b.id)?'':Tx('Too late'),
   pay:()=>{ villageDemolish(b.id); const v=villageData(); v.owned=v.owned.filter(id=>id!==b.id); G.upgrades[b.up]=0;
    return Tx('The {house} is gone',{house:b.n}); }}; }
 const h=heroById(now.want);
 return {fx:['-',h?Tx('Death takes {name}, Level {l}, for good',{name:esc(h.name),l:shownLevel(h)})
   :Tx('Death takes another hero for good')],
  why:h?'':Tx('Too late'),
  pay:()=>{ digGrave(h,Tx('Went with Death in another’s place')); const g=G.graveyard[G.graveyard.length-1]; g.given=true; delete g.hero;
   return Tx('{h} goes with Death',heroT(h)); }}; }
/** Out of the grave and into the roster: marked, shaken, and never again. */
function visitRaise(d){ const T=TUNE.visits.who.death,h=/** @type {Hero} */(d.hero),bad=QUIRKS_NEG.filter(q=>!h.quirks.includes(q.key));
 G.graveyard=G.graveyard.filter(x=>x!==d); if(bad.length)h.quirks=[...h.quirks,pick(bad).key];
 Object.assign(h,{back:true,stress:T.stress,affliction:null,virtue:null,resolved:false,breaking:false,trinkets:[],work:null,
  tavernUsed:false});
 h.hp=maxHp(h); G.roster.push(h); restStart(h,'grave'); return h; }

/* ---- After three or more fell: the quartermaster ---- */
/** Who fell last week: how many and their mean gear. Sending bare recruits to die earns nothing, nor does a life Death was paid with. */
function visitLost(){ const d=G.graveyard.filter(x=>x.week===G.week-1&&!x.given),mean=f=>d.length?d.reduce((a,x)=>a+(f(x)||0),0)/d.length:0;
 return {n:d.length,gear:Math.round(mean(x=>(+x.weapon||0)+(+x.armor||0)+(+x.skill||0))/3)}; }
/** The men he can spare for the best of the fallen, as far as there is room: the same classes, a level and a step of gear below them. */
function visitMen(){ const T=TUNE.visits.who.quarter,less=n=>Math.max(0,(+n||0)-T.less),sum=d=>less(d.weapon)+less(d.armor)+less(d.skill);
 return G.graveyard.filter(d=>d.week===G.week-1&&!d.given&&d.level>0).sort((a,b)=>b.level-a.level||sum(b)-sum(a))
  .slice(0,Math.max(0,Math.min(T.men,rosterCap()-G.roster.length)))
  .map(d=>({cls:d.cls,level:less(d.level),weapon:less(d.weapon),armor:less(d.armor),skill:less(d.skill)})); }

/* ---- The hunter's bet ---- */
/** The week turns: is the bet won or lost? The village tells it once (visitNews). */
function visitHunt(){ const v=visitData(),b=v.hunt,t=visitTrips(1)[0]; if(!b)return;
 if(t&&t.from!=null&&(t.camp||0)>=b.camp&&!G.graveyard.some(d=>d.week===G.week-1)){ const T=TUNE.visits.who.hunter,all=visitPrize();
  const won=all.length?pick(all):null; if(won)G.trinkets.push(won.id); G.crests+=won?T.crests:T.crests*3;
  v.bet={won:true,...(won?{trinket:won.id}:{})}; delete v.hunt; }
 else if(G.week>b.until){ v.bet={won:false}; delete v.hunt; } }
/** The news of a bet that is over. */
function visitBetText(b){ const T=TUNE.visits.who.hunter,t=TRINKETS.find(x=>x.id===b.trinket);
 return !b.won?Tx('The hunter keeps your stake: the bet is lost.')
  :t?Tx('You won the hunter’s bet: {trinket} and {x}.',{trinket:t.n,x:costStr({crests:T.crests})})
  :Tx('You won the hunter’s bet: {x}.',{x:costStr({crests:T.crests*3})}); }
/** The bet while it is open, as a line for the Notice Board. */
function visitBetNote(){ const b=visitData().hunt; return !b?'':Txn(b.until-G.week+1,
 'The hunter’s bet: reach Camp {camp} this week on an expedition where nobody falls.',
 'The hunter’s bet: reach Camp {camp} within {n} weeks on an expedition where nobody falls.',{camp:b.camp}); }
