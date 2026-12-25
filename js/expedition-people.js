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
/** Rations given away, in words. */
const peopleFood=n=>['-',Txn(n,'{n} ration','{n} rations')];
/* ---- Who ----
   n: name · say: their words · about(): what they ask, in plain words · weight: how often against the others (1)
   ok(at): may they stand at this stop (at: {map, room, st, foes: foes still ahead, legs: fewest crossroads to the camp})
   opts(): the choices {t title, fx what it gives and costs, as in the village (visitFxHTML), btn, why it cannot be taken,
   run() does it and returns the news} */
const PEOPLE=/** @type {Record<string,Person>} */({
 gambler:{n:Tx('Gambler'),weight:TUNE.wager.weight,
  say:Tx('“You look like people who still have something to lose. Good. Those are the only ones worth playing with.”'),
  ok:at=>at.st>=TUNE.wager.from&&at.foes,
  about:()=>wagerGoal(EXP.map.rooms[EXP.room].wager),opts:()=>[wagerChoice()]},
 charcoal:{n:Tx('Charcoal burner'),say:Tx('“Forty winters I made fire out of trees. Yours is nearly out, dear. Hold it still.”'),
  opts:()=>{ const T=TUNE.people.charcoal,x=peoplePrice(T.gold),full=EXP.torch>=95?Tx('The lantern is full'):'',
    gain=['+',Tx('+{n} light',{n:T.light})],run=pay=>{ pay(); EXP.torch=clamp(EXP.torch+T.light,0,100); SFX.sparkle();
     return Tx('The lantern burns brighter: +{n} light.',{n:T.light}); };
   return [{t:Tx('Buy oil from her can'),fx:[gain,['-',`${x}g`]],btn:Tx('Pay {x}g',{x}),why:full||peopleShort(x),
     run:()=>run(()=>{ EXP.gold-=x; })},
    {t:Tx('Share your bread'),fx:[gain,peopleFood(T.food)],btn:Tx('Give a ration'),why:full||peopleNeeds('food',T.food),
     run:()=>run(()=>{ EXP.prov.food-=T.food; })}]; }},
 wounded:{n:Tx('Wounded traveller'),say:Tx('“I drew the whole road. Every turn of it. Then it bit me.”'),
  opts:()=>{ const T=TUNE.people.wounded,map=['+',Tx('His map: you see the whole way to the next camp, and to the one after it')],
    see=()=>{ EXP.map.guided=stretchOf(EXP.depth||0)+1; roadLook(); };
   return [{t:Tx('Dress his leg'),fx:[map,['-',Txn(T.bandage,'{n} bandage','{n} bandages')]],btn:Tx('Help him'),
     why:peopleNeeds('bandage',T.bandage),run:()=>{ EXP.prov.bandage-=T.bandage; see();
      return Tx('He copies the road onto your map with a shaking hand.'); }},
    {t:Tx('Take the map from him'),fx:[map,['-',Tx('+{n} stress for every hero',{n:T.stress})]],btn:Tx('Take it'),
     run:()=>{ partyHeroes().forEach(h=>addStress(h,T.stress,'the traveller')); see();
      return Tx('He does not even hold on to it. Nobody speaks for a while.'); }}]; }},
 messenger:{n:Tx('Old messenger'),say:Tx('“The next camp, that is all I ask. I would go alone. My legs have asked me not to.”'),
  opts:()=>{ const T=TUNE.people.messenger,x=peoplePrice(T.gold); return [{t:Tx('Take him along'),
   fx:[['+',Tx('{x}g and a crest ◆ when you reach the next camp',{x})],
    ['-',Tx('He is slow: every crossroads until then burns {n} more light',{n:T.light})]],
   btn:Tx('Walk with him'),run:()=>{ EXP.escort={gold:x,light:T.light};
    return Tx('He shoulders his bag and falls in behind the last hero.'); }}]; }},
 smuggler:{n:Tx('Smuggler'),say:Tx('“The road is for people who want to be seen.”'),
  ok:at=>at.legs>=TUNE.people.smuggler.legs,
  opts:()=>{ const x=peoplePrice(TUNE.people.smuggler.gold); return [{t:Tx('Pay for her path'),
   fx:[['+',Tx('A path from here straight to the next camp: one crossroads')],['-',`${x}g`],
    ['',Tx('You may still go the other way')]],btn:Tx('Pay {x}g',{x}),
   why:peopleShort(x),run:()=>{ EXP.gold-=x; openPath(); return Tx('She points between two spruces that look like all the others.'); }}]; }}
});
/* ---- What their offers do ---- */
/** The hero in most need of a surgeon, or undefined when nobody lacks much. */
function worstHurt(){ return partyHeroes().filter(h=>h.hp<maxHp(h)*TUNE.people.surgeon.under)
 .sort((a,b)=>a.hp/maxHp(a)-b.hp/maxHp(b))[0]; }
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
 return what==='boots'?Tx('Old boots. Both left ones.'):gainLoot(what); }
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
   fx:[['+',Tx('+{n} XP for every hero, when you come home',{n:T.xp})],peopleFood(T.food)],btn:Tx('Share a ration and talk'),
   why:!(EXP.wins>0)?Tx('You have won no fight on this expedition yet'):peopleNeeds('food',T.food),
   run:()=>{ EXP.prov.food-=T.food; EXP.winXp=(EXP.winXp||0)+T.xp;
    return Tx('Told aloud, it all makes more sense: +{n} XP for every hero at home.',{n:T.xp}); }}]; }},
 hurdy:{n:Tx('Hurdy-gurdy man'),say:Tx('“I do not see you, but I hear people who have not slept. Sit. It is a short tune.”'),
  opts:()=>{ const T=TUNE.people.hurdy,x=peoplePrice(T.gold),ease=['+',Tx('−{n} stress for every hero',{n:T.stress})];
   const play=()=>partyHeroes().forEach((h,i)=>{ const was=h.stress,pp=partyPos(i); h.stress=Math.max(0,h.stress-T.stress);
     const n=was-h.stress; if(n>0)floater(pp.x,pp.y-L.sprite*pp.scale*.3,Tx('−{n} stress',{n}),'#bcd8ff',24); });
   return [{t:Tx('Let him play'),fx:[ease,['-',Tx('The music carries far: an ambush on the way ahead is likelier')]],btn:Tx('Listen'),
     run:()=>{ play(); if(Math.random()<T.ambush)lureAmbush();
      return Tx('The last note hangs between the trees much too long.'); }},
    {t:Tx('Pay him to play softly'),fx:[ease,['-',`${x}g`]],btn:Tx('Pay {x}g',{x}),why:peopleShort(x),
     run:()=>{ EXP.gold-=x; play(); return Tx('He plays so softly that only you can hear it.'); }}]; }},
 ferry:{n:Tx('Woman with a hook'),say:Tx('“The river keeps what it takes. I ask it nicely. What is in the basket? Wet things.”'),
  opts:()=>{ const x=peoplePrice(TUNE.people.ferry.gold); return [{t:Tx('Buy the basket unseen'),
   fx:[['+',Tx('A crest or a bust, a trinket, gold, or old boots')],['-',`${x}g`]],btn:Tx('Pay {x}g',{x}),why:peopleShort(x),
   run:()=>{ EXP.gold-=x; return openBasket(); }}]; }},
 surgeon:{n:Tx('Barber-surgeon'),say:Tx('“Which of you is dying? No, do not tell me. I like to guess.”'),
  opts:()=>{ const T=TUNE.people.surgeon,x=peoplePrice(T.gold),h=worstHurt(),left=h?maxHp(h)-h.hp:0;
   return [{t:h?Tx('Let him treat {h}',heroT(h)):Tx('Let him treat you'),
   fx:[['+',h?Tx('{h} is healed fully (+{n} HP)',{...heroT(h),n:left}):Tx('The worst wounded hero is healed fully')],['-',`${x}g`],
    ['-',Tx('+{n} stress for the patient',{n:T.stress})]],btn:Tx('Pay {x}g',{x}),
   why:!h?Tx('Nobody is badly hurt'):peopleShort(x),
   run:()=>{ EXP.gold-=x; h.hp=maxHp(h); addStress(h,T.stress,'the surgeon'); SFX.heal();
    return Tx('{h} is whole again, and would rather not talk about it.',heroT(h)); }}]; }},
 soldier:{n:Tx('Stray soldier'),ok:at=>at.foes,
  say:Tx('“I do not beg. I am between wars. For a meal I walk ahead of you a while.”'),
  opts:()=>{ const T=TUNE.people.soldier; return [{t:Tx('Feed him'),
   fx:[['+',Tx('He goes ahead: one foe fewer in your next fight on a signpost')],peopleFood(T.food)],
   btn:Txn(T.food,'Give {n} ration','Give {n} rations'),
   why:EXP.vanguard?Tx('Somebody already walks ahead of you'):peopleNeeds('food',T.food),
   run:()=>{ EXP.prov.food-=T.food; EXP.vanguard=true; return Tx('He eats standing, wipes the bowl with snow and is gone.'); }}]; }}
}));
/* ---- The window ---- */
function personHere(){ const r=EXP&&!EXP.over&&!EXP.combat&&!EXP.roadLeg&&EXP.map.rooms[EXP.room];
 return r&&r.type==='person'&&!r.cleared?r:null; }
const personOptHTML=(o,i)=>`<section class="visit-opt"><h3 class="cz">${o.t}</h3>${visitFxHTML(o.fx)}
  <div class="act">${needText(o.why)}${uiBtn({label:o.btn,act:'personTake',a1:i,disabled:!!o.why})}</div></section>`;
/** Speak to whoever stands here: who, their words, the offer. */
function speakPerson(){ const r=personHere(); if(!r||scene().busy)return; SFX.click(); const P=PEOPLE[r.who],opts=P.opts();
 modal(`<div class="vmodal person-win">${uiHead(P.n)}
  <div class="visit-top"><img class="person-pic" src="${personArt(r.who)}" alt=""><div><p class="vm-about">${P.say}</p>${
   P.about?`<p class="visit-about">${P.about()}</p>`:''}</div></div>
  <div class="visit-opts" style="--n:${opts.length}">${opts.map(personOptHTML).join('')}</div>
  ${uiFoot([{label:Tx('Not today'),act:'closeModal'}])}</div>`); }
/** Take the offer: it is done, a line says what came of it, and they have nothing more to say. */
function personTake(i){ const r=personHere(); if(!r)return; const P=PEOPLE[r.who],o=P.opts()[+i]; closeModal(); if(!o||o.why)return;
 r.cleared=true; const news=o.run(); SFX.coin(); expLog(`${P.n}: ${news}`);
 if(r.who!=='gambler')showEvent(P.n,news,{icon:'traveller',chips:gainTake()});
 save(); updateHUD(); hint(walkOnHint()); }
const personArt=who=>`assets/p-${who}.webp`;
/** What the people met still do for the party, for the Pack. */
function peoplePackHTML(){ const e=EXP.escort,ls=[]; if(e)ls.push(Tx('The old messenger walks with you: {x}g and a crest ◆ at the next '
  +'camp, {n} more light burnt at every crossroads.',{x:e.gold,n:e.light}));
 if(EXP.vanguard)ls.push(Tx('A soldier walks ahead: one foe fewer in your next fight on a signpost.'));
 return ls.length?`<div class="lt-head">${Tx('Company')}</div>${ls.map(t=>`<p class="small">${t}</p>`).join('')}`:''; }
/** The messenger has arrived: he pays. Returns what, or false. */
function escortArrive(){ const e=EXP.escort; if(!e)return false; EXP.escort=null; EXP.gold+=e.gold; EXP.crests++; return e; }
registerFns({speakPerson,personTake});
