/* The Hollow Estate · js/expedition-people.js
   People met on the Mountain Road (owner 2026-12-25): one at most between two camps, on the calm way, at a turning or among the foes of
   the short way, each with one offer; take it or walk on. Rules, words and the window. Numbers: TUNE.people.
   Their pictures: assets/p-<id>.webp.
   What an offer leaves behind is read where it counts: Expedition.escort (extStepTorch, campRecordArrival), Expedition.vanguard
   (enterRoomCombat), map.guided (roadLook), Room.path (a way to the camp), Expedition.wager (js/expedition-wager.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Gold on the road at the camp level walked: a price grows as what the party earns does. */
function peoplePrice(n){ return Math.round(n*extScale(EXP.depth||0).loot/5)*5; }
const peopleShort=x=>EXP.gold<x?Tx('You carry only {x}g',{x:EXP.gold}):'';
const peopleNeeds=(kind,n)=>(EXP.prov[kind]||0)<n?Tx('Not enough in the pack'):'';
/* What an offer costs, and how much of it there is: gold, rations, bandages. */
const peopleHave=kind=>Tx('you have {n}',{n:EXP.prov[kind]||0});
const peopleStress=n=>['-',Tx('Every hero takes {n} stress',{n})];
const peopleGold=x=>['-',`${x}g`,Tx('you carry {x}g',{x:EXP.gold})];
const peopleFood=n=>['-',Txn(n,'{n} ration','{n} rations'),peopleHave('food')];
/* ---- Who ----
   n: name · say: their words · about(): what they ask, in plain words · weight: how often against the others (1)
   ok(at): may they stand at this stop (at: {map, room, st, foes: foes still ahead, legs: fewest crossroads to the camp})
   opts(): the choices {t what the party does, fx what it gives and costs [+ - or '', words, how much of it there is],
   why it cannot be taken, run() does it and returns the news, alt: something of themselves instead of the price, the worse deal,
   offered only when nothing else can be taken (personOpts)} */
const PEOPLE=/** @type {Record<string,Person>} */({
 gambler:{n:Tx('Gambler'),weight:TUNE.wager.weight,
  say:Tx('“You look like people who still have something to lose. Good. Those are the only ones worth playing with.”'),
  ok:at=>at.st>=TUNE.wager.from&&at.foes&&at.st>(at.map.rooms[0].camp||0), // the first camp's pay is what they can stake
  about:()=>wagerGoal(EXP.map.rooms[EXP.room].wager),opts:()=>[wagerChoice()]},
 charcoal:{n:Tx('Charcoal burner'),say:Tx('“Forty winters I made fire out of trees. Yours is nearly out, dear. Hold it still.”'),
  opts:()=>{ const T=TUNE.people.charcoal,x=peoplePrice(T.gold),full=EXP.torch>=95?Tx('The lantern is full'):'',
    gain=['+',Tx('{n} light',{n:T.light})],run=pay=>{ pay(); EXP.torch=clamp(EXP.torch+T.light,0,100); SFX.sparkle();
     return Tx('The lantern burns brighter: +{n} light.',{n:T.light}); };
   return [{t:Tx('Buy oil from her can'),fx:[gain,peopleGold(x)],why:full||peopleShort(x),
     run:()=>run(()=>{ EXP.gold-=x; })},
    {t:Tx('Share your bread'),fx:[gain,peopleFood(T.food)],why:full||peopleNeeds('food',T.food),
     run:()=>run(()=>{ EXP.prov.food-=T.food; })}]; }},
 wounded:{n:Tx('Wounded traveller'),say:Tx('“I drew the whole road. Every turn of it. Then it bit me.”'),
  opts:()=>{ const T=TUNE.people.wounded,map=['+',Tx('His map: the whole way to the next two camps')],
    see=()=>{ EXP.map.guided=stretchOf(EXP.depth||0)+1; roadLook(); };
   return [{t:Tx('Dress his leg'),fx:[map,['-',Txn(T.bandage,'{n} bandage','{n} bandages'),peopleHave('bandage')]],
     why:peopleNeeds('bandage',T.bandage),run:()=>{ EXP.prov.bandage-=T.bandage; see();
      return Tx('He copies the road onto your map with a shaking hand.'); }},
    {t:Tx('Take the map from him'),fx:[map,peopleStress(T.stress)],
     run:()=>{ partyHeroes().forEach(h=>addStress(h,T.stress,'the traveller')); see();
      return Tx('He does not even hold on to it. Nobody speaks for a while.'); }}]; }},
 messenger:{n:Tx('Old messenger'),say:Tx('“The next camp, that is all I ask. I would go alone. My legs have asked me not to.”'),
  opts:()=>{ const T=TUNE.people.messenger,x=peoplePrice(T.gold); return [{t:Tx('Take him along'),
   fx:[['+',Tx('{x}g and a crest ◆ when you reach the next camp',{x})],
    ['-',Tx('He is slow: every crossroads until then burns {n} more light',{n:T.light})]],
   run:()=>{ EXP.escort={gold:x,light:T.light};
    return Tx('He shoulders his bag and falls in behind the last hero.'); }}]; }},
 smuggler:{n:Tx('Smuggler'),say:Tx('“The road is for people who want to be seen.”'),
  ok:at=>at.legs>=TUNE.people.smuggler.legs,
  opts:()=>{ const T=TUNE.people.smuggler,x=peoplePrice(T.gold),way=['+',Tx('A path from here straight to the next camp: one crossroads')];
   return [{t:Tx('Pay for her path'),fx:[way,peopleGold(x),['',Tx('You may still go the other way')]],
   why:peopleShort(x),run:()=>{ EXP.gold-=x; openPath(); return Tx('She points between two spruces that look like all the others.'); }},
   {alt:true,t:Tx('Carry her load'),fx:[way,peopleStress(T.stress)],run:()=>{ partyHeroes().forEach(h=>addStress(h,T.stress,'the load'));
     openPath(); return Tx('It is heavy, and something in it moves. Nobody asks. The path is where she said.'); }}]; }}
});
/* ---- What their offers do ---- */
/** The hero in most need of a surgeon, or undefined when nobody lacks much. */
function worstHurt(){ return partyHeroes().filter(h=>h.hp<maxHp(h)*TUNE.people.surgeon.under)
 .sort((a,b)=>a.hp/maxHp(a)-b.hp/maxHp(b))[0]; }
/** What the surgeon does for the hero in most need: for gold all of it, for nothing he only practises. */
function surgeonOpts(h,T){ const x=peoplePrice(T.gold),left=maxHp(h)-h.hp,half=Math.ceil(left*T.practice),who=heroT(h);
 const treat=(n,stress)=>{ h.hp+=n; addStress(h,stress,'the surgeon'); SFX.heal(); };
 return [{t:Tx('Let him treat {h}',who),fx:[['+',Tx('{h} is healed fully (+{n} HP)',{...who,n:left})],peopleGold(x),
   ['-',Tx('The patient takes {n} stress',{n:T.stress})]],why:peopleShort(x),
   run:()=>{ EXP.gold-=x; treat(left,T.stress); return Tx('{h} is whole again, and would rather not talk about it.',who); }},
  {alt:true,t:Tx('Let him practise on {h}',who),fx:[['+',Tx('{h} heals half of the wounds (+{n} HP)',{...who,n:half})],
   ['-',Tx('The patient takes {n} stress',{n:T.practiceStress})]],
   run:()=>{ treat(half,T.practiceStress); return Tx('“Interesting,” he says, far too often.'); }}]; }
/** Nobody to cut: he sells a bandage. */
function surgeonSale(x){ return {t:Tx('Buy a bandage'),fx:[['+',Tx('A bandage for the pack'),peopleHave('bandage')],peopleGold(x)],
 why:EXP.prov.bandage>=PROVISIONS.bandage.max?Tx('No room for more bandages'):peopleShort(x),
 run:()=>{ EXP.gold-=x; EXP.prov.bandage=(EXP.prov.bandage||0)+1; return Tx('He looks you over once more, clearly disappointed.'); }}; }
/** The smuggler's path: one more way on from this stop, straight to the camp the stretch ends at. */
function openPath(){ const M=EXP.map,room=M.rooms[EXP.room],camp=stopsAhead(EXP.room).find(r=>r.type==='milestone');
 if(!camp)return;
 room.path=camp.id; M.adj[EXP.room].push(camp.id); M.edges.push([EXP.room,camp.id]); camp.known=2; }
/** The music brings somebody: the stretch's ambush now waits at one of the next calm stops, if there is one. */
function lureAmbush(){ const M=EXP.map,at=EXP.depth||0;
 const calm=stopsAhead(EXP.room).filter(r=>r.depth>at&&!r.turning&&r.type!=='battle'&&r.type!=='milestone');
 if(calm.length){ M.ambush=M.ambush||{}; M.ambush[stretchOf(at)]=pick(calm).depth; } }
/** What the river gave back. */
function openBasket(){ const what=['heirloom','trinket','loot','boots'][weightedIndex(TUNE.people.ferry.odds)];
 if(what==='boots')return Tx('Old boots. Both left ones.');
 expLog(gainLoot(what)); return Tx('Wet and cold, but yours now.'); }
/** Lay one person out on a stretch: somebody not met on this trip yet, whose offer makes sense where they stand. The places are tried in a
    drawn order: the calm way, a turning (nobody can tell who, until there), the short way among the foes. */
function placePerson(map,cur,ways,st){ const P=TUNE.people; map.met=map.met||[]; if(st<P.from||Math.random()>=P.chance)return;
 const order=Object.keys(P.where).map(k=>({k,at:Math.random()**(1/P.where[k])})).sort((a,b)=>b.at-a.at).map(o=>o.k);
 for(const k of order)if({calm:personOnCalm,turning:personAtTurning,foes:personAmongFoes}[k](map,cur,ways,st))return; }
/** An empty stop of the calm way, rather early. */
function personOnCalm(map,_cur,{calm},st){
 const free=calm.filter(r=>r&&r.type==='empty').map(r=>({r,at:r.x+Math.random()*2})).sort((a,b)=>a.at-b.at);
 return free.some(o=>personMoveIn(map,o.r,st)); }
/** The end of a turning: rather in place of a lean-to than of a stash. */
function personAtTurning(map,_cur,{turns},st){
 return turns.slice().sort((a,b)=>+(b.type==='rest')-+(a.type==='rest')).some(r=>personMoveIn(map,r,st)); }
/** One more stop on the short way: before, between or behind its foes. It stays the shorter one, and a turning there keeps its place. */
function personAmongFoes(map,cur,{calm,foes,stop,link},st){ const n=calm.length-1,d0=cur.depth||0,way=[cur,...foes];
 if(!foes.length||foes.length+2>=n||map.rooms.some(r=>r.turning&&r.y===LANE.shortTurn&&r.depth>d0))return false;
 const camp=map.rooms.find(r=>r.type==='milestone'&&r.depth===d0+n+1);
 const gaps=way.map((a,i)=>[a,way[i+1]||camp]).filter(([a,b])=>b.x-a.x>=2);
 if(!gaps.length)return false; const [a,b]=pick(gaps),r=stop(Math.round((a.x+b.x)/2)-d0,LANE.short,'empty'),on=map.adj[a.id];
 on[on.indexOf(b.id)]=r.id; map.edges=map.edges.filter(e=>e[0]!==a.id||e[1]!==b.id); map.edges.push([a.id,r.id]); link(r,b);
 personMoveIn(map,r,st); return true; }
/** Somebody takes this stop, if there is anybody whose offer makes sense here. */
function personMoveIn(map,room,st){
 const at={map,room,st,foes:stopsAhead(room.id,map).some(r=>r.type==='battle'),legs:legsToCamp(room.id,map)[0]};
 const who=Object.keys(PEOPLE).filter(k=>!map.met.includes(k)&&(!PEOPLE[k].ok||PEOPLE[k].ok(at))); if(!who.length)return false;
 let x=Math.random()*who.reduce((a,k)=>a+(PEOPLE[k].weight||1),0);
 const k=who.find(id=>(x-=PEOPLE[id].weight||1)<0)||who[0];
 Object.assign(room,{type:'person',who:k,curio:null}); map.met.push(k); if(k==='gambler')wagerRoll(room,st); return true; }
Object.assign(PEOPLE,/** @type {Record<string,Person>} */({
 scribe:{n:Tx('Scribe'),say:Tx('“My ink is frozen, my fingers too. But a story would keep. What did you meet back there?”'),
  opts:()=>{ const T=TUNE.people.scribe; return [{t:Tx('Tell him of your fights'),
   fx:[['+',Tx('{n} XP for every hero, when you come home',{n:T.xp})],peopleFood(T.food)],
   why:!(EXP.wins>0)?Tx('You have won no fight on this expedition yet'):peopleNeeds('food',T.food),
   run:()=>{ EXP.prov.food-=T.food; EXP.winXp=(EXP.winXp||0)+T.xp;
    return Tx('Told aloud, it all makes more sense: +{n} XP for every hero at home.',{n:T.xp}); }},
   {alt:true,t:Tx('Tell him what you fear'),
    fx:[['+',Tx('{n} XP for every hero, when you come home',{n:T.xp})],peopleStress(T.stress)],
    run:()=>{ partyHeroes().forEach(h=>addStress(h,T.stress,'the telling')); EXP.winXp=(EXP.winXp||0)+T.xp;
     return Tx('He writes it all down and does not look up once.'); }}]; }},
 hurdy:{n:Tx('Hurdy-gurdy man'),say:Tx('“I do not see you, but I hear people who have not slept. Sit. It is a short tune.”'),
  opts:()=>{ const T=TUNE.people.hurdy,x=peoplePrice(T.gold),ease=['+',Tx('Every hero sheds {n} stress',{n:T.stress})];
   const play=()=>partyHeroes().forEach((h,i)=>{ const was=h.stress,pp=partyPos(i); h.stress=Math.max(0,h.stress-T.stress);
     const n=was-h.stress; if(n>0)floater(pp.x,pp.y-L.sprite*pp.scale*.3,Tx('−{n} stress',{n}),'#bcd8ff',24); });
   return [{t:Tx('Let him play'),fx:[ease,['-',Tx('The music carries far: an ambush on the way ahead is likelier')]],
     run:()=>{ play(); if(Math.random()<T.ambush)lureAmbush();
      return Tx('The last note hangs between the trees much too long.'); }},
    {t:Tx('Pay him to play softly'),fx:[ease,peopleGold(x)],why:peopleShort(x),
     run:()=>{ EXP.gold-=x; play(); return Tx('He plays so softly that only you can hear it.'); }}]; }},
 ferry:{n:Tx('Woman with a hook'),say:Tx('“The river keeps what it takes. I ask it nicely. What is in the basket? Wet things.”'),
  opts:()=>{ const T=TUNE.people.ferry,x=peoplePrice(T.gold),basket=['+',Tx('A crest or a bust, a trinket, gold, or old boots')];
   const h=partyHeroes().slice().sort((a,b)=>b.hp-a.hp)[0],n=Math.min(h.hp-1,Math.round(maxHp(h)*T.hurt));
   return [{t:Tx('Buy the basket unseen'),fx:[basket,peopleGold(x)],why:peopleShort(x),
   run:()=>{ EXP.gold-=x; return openBasket(); }},
   {alt:true,t:Tx('Help her pull'),
    fx:[basket,['-',Tx('{h} loses {n} HP to the ice',{...heroT(h),n})]],why:n<1?Tx('Nobody has the strength'):'',
    run:()=>{ h.hp-=n; return openBasket(); }}]; }},
 surgeon:{n:Tx('Barber-surgeon'),say:Tx('“Which of you is dying? No, do not tell me. I like to guess.”'),
  opts:()=>{ const T=TUNE.people.surgeon,h=worstHurt(); return h?surgeonOpts(h,T):[surgeonSale(peoplePrice(T.bandage))]; }},
 soldier:{n:Tx('Stray soldier'),ok:at=>at.foes,
  say:Tx('“I do not beg. I am between wars. For a meal I walk ahead of you a while.”'),
  opts:()=>{ const T=TUNE.people.soldier; return [{t:Tx('Feed him'),
   fx:[['+',Tx('He goes ahead: one foe fewer in your next fight on a signpost')],peopleFood(T.food)],
   why:EXP.vanguard?Tx('Somebody already walks ahead of you'):peopleNeeds('food',T.food),
   run:()=>{ EXP.prov.food-=T.food; EXP.vanguard=true; return Tx('He eats standing, wipes the bowl with snow and is gone.'); }},
   {alt:true,t:Tx('Share your light'),fx:[['+',Tx('He goes ahead: one foe fewer in your next fight on a signpost')],
     ['-',Tx('{n} light',{n:T.light}),Tx('you have {n}',{n:Math.round(EXP.torch)})]],
    why:EXP.vanguard?Tx('Somebody already walks ahead of you'):EXP.torch<T.light?Tx('The lantern is too low to share'):'',
    run:()=>{ EXP.torch-=T.light; EXP.vanguard=true; return Tx('He lights his stub of a candle from yours and goes ahead.'); }}]; }}
}));
/* ---- The window ---- */
function personHere(){ const r=EXP&&!EXP.over&&!EXP.combat&&!EXP.roadLeg&&EXP.map.rooms[EXP.room];
 return r&&r.type==='person'&&!r.cleared?r:null; }
/** What this person offers now: something of the party's own instead of the price only when nothing else can be taken. */
function personOpts(who){ const all=PEOPLE[who].opts(),main=all.filter(o=>!o.alt); return main.some(o=>!o.why)?main:all; }
/** Speak to whoever stands here: a low sheet with their words and the offer; they themselves stay in sight above it (beside it when the
    screen is wide). Their line on the message panel goes, and a second tap of the same finger takes nothing. */
function speakPerson(){ const r=personHere(); if(!r||scene().busy)return; SFX.click(); const P=PEOPLE[r.who],opts=personOpts(r.who);
 MSG.line=null; msgSync();
 modal(`<div class="vmodal person-win">${uiHead(P.n)}<p class="person-say">${P.say}</p>${
   P.about?`<p class="person-ask">${P.about()}</p>`:''}
  <div class="offers" style="--n:${opts.length}">${opts.map((o,i)=>uiOffer({...o,act:'personTake',a1:i,
   brief:!!o.why&&opts.some(x=>x.alt&&!x.why)})).join('')}</div>
  ${uiFoot([{label:Tx('Walk on'),act:'closeModal',flat:true}])}</div>`); tapHold($('#modal-root .modal-wrap')); }
/** Take the offer: it is done, a line says what came of it, and they have nothing more to say. */
function personTake(i){ const r=personHere(); if(!r)return; const P=PEOPLE[r.who],o=personOpts(r.who)[+i];
 closeModal(); if(!o||o.why)return;
 r.cleared=true; const news=o.run(); SFX.coin(); expLog(`${P.n}: ${news}`);
 if(r.who!=='gambler')showEvent(P.n,news,{icon:'traveller',chips:gainTake(),now:true});
 save(); updateHUD(); hint(walkOnHint()); }
/** What the people met still do for the party, for the Pack. */
function peoplePackHTML(){ const e=EXP.escort,ls=[]; if(e)ls.push(Tx('The old messenger walks with you: {x}g and a crest ◆ at the next '
  +'camp, {n} more light burnt at every crossroads.',{x:e.gold,n:e.light}));
 if(EXP.vanguard)ls.push(Tx('A soldier walks ahead: one foe fewer in your next fight on a signpost. '
  +'The word on the boards already reckons with him.'));
 return ls.length?`<div class="lt-head">${Tx('Company')}</div>${ls.map(t=>`<p class="small">${t}</p>`).join('')}`:''; }
/** Will the fed soldier have been at this foes board first? Not where the party fled: the same foes wait there. */
function soldierAt(r){ return !!EXP.vanguard&&!(r.fled&&r.fled.length); }
/** What the people met change about a way on, for its board (a tag nailed to it, in words: t, ic = an icon
    before them) and its spoken name (say). Foes only where the
    light shows how many they are. What the party cannot know (the music may have drawn an ambush) is never told. */
function peopleNotes(r){ const out=[],e=EXP.escort; if(!isExterior())return out;
 if(r.type==='battle'&&!r.cleared&&boardLight(r)>=2){
  // the Fit word reckons with him already, so the tag must not read as something still to take off; Dim light shows no Fit word
  if(soldierAt(r)){ const t=boardLight(r)>=3?Tx('soldier included'):Tx('soldier ahead'); out.push({who:'soldier',t,col:'#9fe8b0',say:t}); }
  if(wagerWants(r))out.push({who:'gambler',ic:'wager',t:Tx('wager'),col:'#ffd76a',say:Tx('counts for the wager')}); }
 if(r.type==='milestone'&&e)out.push({who:'messenger',t:Tx('messenger: {x} extra',{x:gFmt(e.gold)}),col:'#ffd76a',
  say:Tx('the messenger pays {x} extra and a crest',{x:gFmt(e.gold)})});
 return out; }
/** The messenger has arrived: he pays. Returns what, or false. */
function escortArrive(){ const e=EXP.escort; if(!e)return false; EXP.escort=null; EXP.gold+=e.gold; EXP.crests++; return e; }
registerFns({speakPerson,personTake});
