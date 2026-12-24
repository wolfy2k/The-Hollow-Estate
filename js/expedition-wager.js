/* The Hollow Estate · js/expedition-wager.js
   Wagers by the camp fire: once a trip the party may stake what a camp paid on what comes next (docs/DESIGN-ROAD.md).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* The fire of a camp reached on this trip offers one after the rest (Room.wager), never at the last camp. Taken (Expedition.wager), the
   stake leaves the purse at once, so every way home but one leaves it behind by itself: riding home from the very camp gives it back.
   Every wager is about a fight (owner 2026-12-24: one that can be won by walking round the foes is none): fleeing loses it, and so does
   reaching the next camp without the fight it asks for. Kinds: quick, hard, whole. */
/** After the rest: what this fire offers, if the trip has had no wager yet. */
function wagerRoll(room){ const T=TUNE.wager,c=room.camp||0; if(EXP.wagered||atLastCamp()||c<T.from||c<=(EXP.startCamp||0))return;
 const kind=pick(Object.keys(T.share));
 room.wager={kind,camp:c,stake:Math.round(campPay(c)*T.share[kind]),prize:Math.random()<.5?'crest':'bust',
  n:kind==='whole'?T.hp:T.rounds+Math.floor(c/T.campsPerRound)+(kind==='hard'?T.hardMore:0)};
 tut('wager',Tx('The fire offers a wager: put gold down, do what it asks, and it comes back twice. You may leave it.')); }
/** The offer that can be taken now, or null. */
function wagerOffer(){ const w=extAtCamp()&&!EXP.wagered&&EXP.map.rooms[EXP.room].wager; return w&&EXP.gold>=w.stake?w:null; }
/** What a wager asks for. "Hard" is never said: on a signpost that word is the Fit for this party, the swords are the size of
    the foes. */
function wagerGoal(w){ return {quick:Tx('Win your next fight within {n} rounds.',w),
  hard:Tx('Win a fight marked ⚔⚔⚔ within {n} rounds, before the next camp.',w),
  whole:Tx('Win a fight, then reach the next camp with every hero alive and above {n}% HP.',w)}[w.kind]; }
/** The fine print: what counts and what does not. */
function wagerRule(w){ return {
  quick:Tx('There is always one on the way, unless you walk round it. An ambush counts too. Fleeing loses the wager.'),
  hard:Tx('A signpost on the way will offer one. Fleeing any fight loses the wager.'),
  whole:Tx('HP is counted as you arrive, before the rest. Fleeing loses the wager.')}[w.kind]; }
/** The running wager in the Pack: what it asks, its fine print and the stake. */
function wagerPackHTML(){ const w=EXP.wager; return !w?'':`<div class="lt-head">${Tx('The wager')}</div><p class="small">${wagerGoal(w)} ${
  wagerRule(w)} ${Tx('Your stake: {x}.',{x:gFmt(w.stake)})}</p>`; }
/** Do the rounds of this fight count against the wager? */
function wagerClock(C){ const w=EXP.wager; if(!w||!C||w.kind==='whole')return false;
 return w.kind==='quick'||(!C.roadAmbush&&EXP.map.rooms[C.roomId].threat===3); }
/** The running wager in a few words, over the title of the top bar ('' = none). */
function wagerEye(C){ const w=EXP.wager; if(!w)return '';
 if(wagerClock(C))return Tx('Wager: by round {n}',w);
 return {quick:Tx('Wager: win in {n} rounds',w),hard:Tx('Wager: beat ⚔⚔⚔'),
  whole:w.won?Tx('Wager: HP above {n}%',w):Tx('Wager: win a fight')}[w.kind]; }
/** It is about to be lost: the last round that still wins it, or a hero too hurt (or dead) right now. */
function wagerTight(C){ const w=EXP.wager; if(!w)return false; if(w.kind!=='whole')return wagerClock(C)&&C.round>=w.n;
 const hs=C?C.heroes.filter(u=>!u.dead).map(u=>u.hp/u.maxHp):partyHeroes().map(h=>h.hp/maxHp(h));
 return (hs.length<(w.heroes||0)||hs.some(x=>x<w.n/100)); }
/** The card in the dock, in place of the used rest. */
function wagerCard(w){ return actCard({art:'wager',act:'showWager',label:Tx('A Wager by the Fire'),
 sub:Tx('double or nothing · {x}',{x:gFmt(w.stake)})}); }
function showWager(){ const w=wagerOffer(); if(!w||scene().busy)return; SFX.click();
 const side=(cls,h,sum,note)=>`<div class="cc-side ${cls}">
  <h3>${h}</h3><div class="cc-total">${sum}</div><p class="cc-sum">${note}</p></div>`;
 modal(`${uiHead(Tx('A Wager by the Fire'))}
  <p class="narrator">${Tx('The embers snap. Someone who was not there before has sat down with the party.')}</p>
  <p class="wager-goal">${wagerGoal(w)}</p><p class="small wager-rule">${wagerRule(w)}</p>
  <div class="cc-two">${side('cc-safe',Tx('If you do'),gFmt(2*w.stake),
    w.prize==='crest'?Tx('your stake twice over, and a crest ◆'):Tx('your stake twice over, and a bust ♟'))}${
    side('cc-lose',Tx('If you do not'),Tx('Nothing'),Tx('The stake stays in the fire.'))}</div>
  <p class="small">${Tx('One wager on each expedition. Once you leave this camp, going home loses it too.')}</p>
  ${uiFoot([{label:Tx('Not tonight'),act:'closeModal'},{label:Tx('Put down {x}',{x:gFmt(w.stake)}),act:'takeWager',tone:'primary'}])}`); }
function takeWager(){ const w=wagerOffer(); closeModal(); if(!w)return;
 EXP.wager={...w,room:EXP.room,heroes:partyHeroes().length}; EXP.wagered=true; EXP.gold-=w.stake; delete EXP.map.rooms[EXP.room].wager;
 wagerHardBoard((EXP.map.adj[EXP.room]||[]).map(i=>EXP.map.rooms[i]));
 SFX.coin(); showEvent(Tx('The wager stands'),wagerGoal(w),{icon:'wager'}); wagerWarn(); save(); updateHUD(); }
/** The wager is decided: pays or not, and returns what wagerShow needs. */
function wagerSettle(won){ const w=EXP.wager; if(!w)return null; EXP.wager=null;
 if(won){ EXP.gold+=2*w.stake; if(w.prize==='crest')EXP.crests++; else EXP.busts++; }
 return {won,w}; }
/** Say how it ended: the stake comes back doubled with an heirloom, or it is gone. */
function wagerShow(r){ if(!r)return; const x=gFmt(r.w.stake); expLog(r.won?Tx('The wager is won.'):Tx('The wager is lost.'));
 if(!r.won){ SFX.creak(); showEvent(Tx('The wager is lost'),Tx('{x} stay in the fire.',{x}),{icon:'wager',bad:true}); return; }
 gainAdd('gold',2*r.w.stake); gainAdd(r.w.prize,1); SFX.coin();
 showEvent(Tx('The wager is won'),Tx('Your {x} and as much again.',{x}),{icon:'wager',chips:gainTake()}); }
/** Every wager ends at the next camp (campRecordArrival): only a whole party that has won a fight on the way can win one there. */
function wagerArrive(c){ const w=EXP.wager; if(!w||c<=w.camp)return null; const hs=partyHeroes();
 return wagerSettle(w.kind==='whole'&&!!w.won&&hs.length===w.heroes&&hs.every(h=>h.hp>=maxHp(h)*w.n/100)); }
/** The party fled, or the fight the wager is about drags on (round r begins): lost. */
function wagerFail(r=0){ const w=EXP.wager; if(w&&(!r||(wagerClock(EXP.combat)&&r>w.n)))wagerShow(wagerSettle(false)); }
/** A fight is won (threat: of its board, 0 = an ambush). True = that wins the wager; its gain joins the spoils of the fight. */
function wagerWin(threat){ const w=EXP.wager; if(!w)return false; w.won=true;
 if(w.kind==='whole'||(w.kind==='hard'&&threat<3))return false; const r=wagerSettle(true);
 gainAdd('gold',2*r.w.stake); gainAdd(r.w.prize,1); expLog(Tx('The wager is won.')); return true; }
/** While a "hard" wager runs, every crossroads with foes has a Hard board: raises the hardest of these rooms. */
function wagerHardBoard(rooms){ const f=rooms.filter(r=>r.type==='battle'&&!r.cleared);
 if(!EXP||!EXP.wager||EXP.wager.kind!=='hard'||!f.length)return;
 f.sort((a,b)=>(b.threat||2)-(a.threat||2))[0].threat=3; }
/** A wager that still needs a fight stands at the last foes on a signpost before the camp (every stretch has some:
    planStretchFights). */
function wagerLastFoes(){ const w=EXP.wager,map=EXP.map;
 let d=(EXP.depth||0)+1; if(!w||(w.won&&w.kind!=='hard')||!isFightDepth(map,d))return false;
 while(!campAtDepth(++d,map))if(isFightDepth(map,d))return false;
 return true; }
/** Say so: who waits for easier foes must not lose without knowing. */
function wagerWarn(){ if(wagerLastFoes())showEvent(Tx('The wager needs this fight'),EXP.wager.kind==='hard'
 ?Tx('No other fight marked ⚔⚔⚔ stands on a signpost before the camp.')
 :Tx('No other foes stand on a signpost before the camp.'),{icon:'wager'}); }
/** The stake a ride home from this very camp gives back (0 = none runs, or the party has left the camp). */
function wagerBack(){ const w=EXP.wager; return w&&w.room===EXP.room&&extAtCamp()?w.stake:0; }
/** The trip ends with an open wager: returns a line for the summary ('' = none, or the stake came back). */
function wagerLeave(){ const w=EXP.wager,b=wagerBack(); if(!w)return ''; EXP.wager=null; EXP.gold+=b;
 return b?'':Tx('The wager was left undecided: {x} stay in the fire.',{x:gFmt(w.stake)}); }
registerFns({showWager,takeWager});
