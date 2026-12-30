/* The Hollow Estate · js/village-visit-cause.js
   Visitors with a reason (owner 2026-12-30): they come because of what happened on the road, not by turn. Added to VISITORS, whose
   fields are told in js/village-visit.js; `about` says why they came. Each deal has a price or a limit, so nobody can farm it:
   Death takes everything and gives each hero back once, a lost quest brings the deserter once, a boss brings the pilgrims once.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
Object.assign(VISITORS,/** @type {Record<string,Visitor>} */({
 death:{n:Tx('Death'),sure:true,came:at=>Tx('Death waits {at}. Nobody saw the way they came.',{at}),
  ok:()=>{ const d=visitDead(); return !!d&&visitLost().n<TUNE.visits.who.quarter.fell&&G.gold>=visitDeathMin(); },
  come:()=>({fallen:visitDead().hero.id,price:G.gold}),
  say:()=>Tx('“I was going to keep this one. But I have never been offered a whole village’s gold, and I am curious.”'),
  about:now=>{ const d=visitDead(now.fallen); return d?Tx('{name} fell last week.',{name:esc(d.name)}):''; },
  opts:now=>{ const T=TUNE.visits.who.death,d=visitDead(now.fallen),x=now.price; return [
   {id:'back',t:d?Tx('Buy {name} back',{name:esc(d.name)}):Tx('Buy the hero back'),
    fx:[...(d?[['+',Tx('{name}, Level {l}, comes back to life',{name:esc(d.name),l:d.level+1}),
       Tx('with their weapon, armour and skill training')]]:[]),visitPays({gold:x}),
     ['-',Tx('They come back with {n} stress and a new bad quirk, and rest until next week',{n:T.stress})],
     ['',Tx('Nobody comes back twice, and the next one costs at least {x}',{x:gFmt(visitDeathMin()*2)})]],
    why:!d?Tx('Too late'):G.roster.length>=rosterCap()?Tx('No free place in the roster'):visitShort(x),
    run:()=>{ const h=visitRaise(d); G.gold-=x; visitData().back=(visitData().back||0)+1;
     return `−${gFmt(x)} · ${Tx('{h} opens their eyes and asks what day it is',heroT(h))}`; }},
   {id:'rest',t:Tx('Let the dead rest'),fx:[visitCalm(T.calm),visitFree()],
    run:()=>{ visitStress(-T.calm); return Tx('All heroes: −{n} stress',{n:T.calm}); }}]; }},
 kin:{n:Tx('Heir'),sure:true,came:at=>Tx('Somebody waits {at}, with the eyes of the one you lost.',{at}),
  ok:()=>!!visitDead()&&visitLost().n<TUNE.visits.who.quarter.fell,come:()=>({fallen:visitDead().hero.id}),
  say:now=>{ const d=visitDead(now.fallen),name=d?esc(d.name.split(' ')[0]):'';
   return Tx('“{name} taught me everything except when to run. I would like to see where that leads.”',{name}); },
  about:now=>{ const d=visitDead(now.fallen); return d?Tx('{name} fell last week.',{name:esc(d.name)}):''; },
  opts:now=>{ const T=TUNE.visits.who.kin,d=visitDead(now.fallen),g=k=>Math.max(0,(d[k]||0)-T.gear); return !d?[]:[
   {id:'take',t:Tx('Take them in'),
    fx:[['+',Tx('A Level {l} {cls} joins your heroes now',{l:Math.max(0,d.level-T.level)+1,cls:CLASSES[d.cls].name})],
     ['+',Tx('With +{w} weapon, +{a} armour and +{s} skill training',{w:g('weapon'),a:g('armor'),s:g('skill')}),
      Tx('a step below what {name} had',{name:esc(d.name.split(' ')[0])})],visitPays({gold:T.gold})],
    why:G.roster.length>=rosterCap()?Tx('No free place in the roster'):visitShort(T.gold),
    run:()=>{ const h=newHero(d.cls,Math.max(0,d.level-T.level)); for(const k of ['weapon','armor','skill'])h[k]=g(k);
     h.hp=maxHp(h); G.gold-=T.gold; G.roster.push(h);
     return `−${gFmt(T.gold)} · ${Tx('{h}, Level {l}, joins your heroes',{...heroT(h),l:shownLevel(h)})}`; }},
   {id:'home',t:Tx('Send them home'),fx:[['+',Tx('All heroes: −{n} stress',{n:T.calm}),visitStressNow(-T.calm)],visitFree()],
    run:()=>{ visitStress(-T.calm); return Tx('All heroes: −{n} stress',{n:T.calm}); }}]; }},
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
    run:()=>{ const h=newArrival(l); h.weapon=h.armor=h.skill=g; h.hp=maxHp(h); G.roster.push(h);
     return Tx('{h}, Level {l}, joins your heroes',{...heroT(h),l:shownLevel(h)}); }}]; }},
 pilgrims:{n:Tx('Pilgrims'),cause:true,came:at=>Tx('Pilgrims wait {at}. They have heard what you did.',{at}),
  ok:()=>visitSeal()>0,come:()=>{ visitData().thanked=visitSeal(); return {}; },
  say:()=>Tx('“We prayed for thirty years that somebody would go in there. We did not think to pray for somebody to come out.”'),
  about:()=>Tx('They came because you beat a boss.'),
  opts:()=>{ const T=TUNE.visits.who.pilgrims,n=T.heirlooms,x=visitGold(T.gold); return [
   {id:'gifts',t:Tx('Accept their gifts'),fx:[['+',costStr({crests:n,busts:n})],visitFree()],
    run:()=>{ G.crests+=n; G.busts+=n; return `+${n} ◆ · +${n} ♟`; }},
   {id:'feast',t:Tx('Hold a feast for them'),fx:[visitCalm(T.calm),visitPays({gold:x})],why:visitShort(x),
    run:()=>{ G.gold-=x; visitStress(-T.calm); return `−${gFmt(x)} · ${Tx('All heroes: −{n} stress',{n:T.calm})}`; }}]; }},
 deserter:{n:Tx('Deserter'),cause:true,came:at=>Tx('A deserter waits {at}.',{at}),
  ok:()=>!!visitFailed()&&visitPresent(visitFailed()).length>0,
  come:()=>{ const t=visitFailed(),v=visitData(); v.failed=[...(v.failed||[]),t.m]; return {quest:t.m}; },
  say:()=>Tx('“I ran from that place too. The difference between us is that I took notes.”'),
  about:now=>{ const m=MISSIONS.find(x=>x.id===now.quest); return m?Tx('They came because you did not finish {quest}.',{quest:m.n}):''; },
  opts:now=>{ const T=TUNE.visits.who.soldier,D=TUNE.visits.who.deserter,x=visitGold(D.gold),rows=()=>visitClass(now.quest); return [
   {id:'lesson',t:Tx('Pay for the notes'),fx:[['+',Tx('One hero who was there: +{n} XP',{n:T.xp})],visitPays({gold:x}),
     ['-',Tx('That hero: +{n} stress',{n:T.stress})]],
    ask:Tx('Who learns from it?'),rows,why:visitShort(x)||(rows().some(r=>!r.why)?'':Tx('Nobody who was there can learn now')),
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
    why:visitShort(x),run:()=>{ G.gold-=x; visitData().hunt={until:G.week+T.weeks-1,camp};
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
   {id:'pay',t:Tx('Pay the tax'),fx:[['+',Tx('They leave you alone for {n} weeks',{n:T.wait})],visitPays({gold:x})],why:visitShort(x),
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
/** The best hero who fell last week and may come back (or the one with this id), as the graveyard keeps them for that week; null = nobody.
 *  Green recruits are not worth Death's trouble, and nobody returns twice.
 *  The heir takes the place of the same hero when Death does not come. */
function visitDead(id=''){ const lv=TUNE.visits.who.death.level;
 return G.graveyard.filter(d=>d.week===G.week-1&&d.hero&&(id?d.hero.id===id:d.level>=lv&&!d.hero.back))
 .sort((a,b)=>b.level-a.level||b.weapon+b.armor+b.skill-a.weapon-a.armor-a.skill)[0]||null; }
/** Below this Death does not come; twice as much after every return. */
const visitDeathMin=()=>TUNE.visits.who.death.min*2**(visitData().back||0);
/** Out of the grave and into the roster: marked, shaken, and never again. */
function visitRaise(d){ const T=TUNE.visits.who.death,h=/** @type {Hero} */(d.hero),bad=QUIRKS_NEG.filter(q=>!h.quirks.includes(q.key));
 G.graveyard=G.graveyard.filter(x=>x!==d); if(bad.length)h.quirks=[...h.quirks,pick(bad).key];
 Object.assign(h,{back:true,stress:T.stress,affliction:null,virtue:null,resolved:false,breaking:false,trinkets:[],work:null,
  tavernUsed:false});
 h.hp=maxHp(h); G.roster.push(h); restStart(h,'grave'); return h; }

/* ---- After three or more fell: the quartermaster ---- */
/** Who fell last week: how many, their mean gear and their mean level (0-based). Sending bare recruits to die earns nothing. */
function visitLost(){ const d=G.graveyard.filter(x=>x.week===G.week-1),mean=f=>d.length?d.reduce((a,x)=>a+(f(x)||0),0)/d.length:0;
 return {n:d.length,gear:Math.round(mean(x=>(+x.weapon||0)+(+x.armor||0)+(+x.skill||0))/3),level:Math.round(mean(x=>+x.level))}; }
/** The quartermaster's man: a level below the fallen, his gear a step below theirs. */
const visitManLevel=now=>Math.max(0,now.level-1),visitManGear=now=>Math.max(0,now.gear-1);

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
