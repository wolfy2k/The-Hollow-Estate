/* The Hollow Estate · js/combat-foes.js
   How foes think: which skill and whom (outside bosses' rooms), and their big attacks announced by a shadow: a foe gives up a turn to
   cast it, and strikes on its next turn, in the next round.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Rules (docs/DESIGN-FOES.md): four kinds (FOE_KINDS, js/data-enemies.js), numbers in TUNE.omen. One shadow at a time (Combat.omen),
   only when it has somebody to threaten and never in a boss's room. At least one hero always acts between the shadow and the blow.
   Stunning or killing the foe breaks it; guard and taunt take the blow for the one who is meant. Drawn by js/scene-omens.js. */
/** @type {Record<string,string>} foe key -> kind */
const FOE_KIND={}; for(const k in FOE_KINDS)FOE_KINDS[k].split(' ').forEach(e=>{ FOE_KIND[e]=k; });
/** Camp level the foes of this fight stand at. */
function foeLevel(){ return isExterior()?extLevel(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth):EXP.locScale?EXP.locScale.camp:0; }
const liveHeroes=()=>EXP.combat.heroes.filter(h=>!h.dead);
/** How many of the hero's attacks and aids work from a rank (1 = front). */
const skillsAt=(h,rank)=>skillsOf(h).filter(sk=>sk.from.includes(rank)&&skillReady(h,sk)).length;

/* ---- superiors (TUNE.superior, names in SUPERIORS) ---- */
/** Foe `u` is a superior: its name, picture and HP. Its damage: unitStats, its shadows: omenTurn, its size: UH. */
function supMake(u){ u.sup=true; u.name=SUPERIORS[u.key]; u.img=`assets/e-${foePic(u.key,true)}.webp`;
 u.hp=u.maxHp=u.dispHp=Math.round(u.maxHp*TUNE.superior.hp); }
/** A new fight: maybe one of its ordinary foes is a superior, the likelier the further the camp. */
function supRise(es){ const T=TUNE.superior,lv=foeLevel(),l=es.filter(u=>SUPERIORS[u.key]),[a,b]=T.chance; if(lv<T.from||!l.length)return;
 if(Math.random()<a+(b-a)*clamp(lv/T.full,0,1))supMake(pick(l)); }
/** On its card. */
const supWords=()=>Tx('A superior: +{hp}% HP, +{dmg}% damage, and its shadow falls more often.',
 {hp:Math.round((TUNE.superior.hp-1)*100),dmg:Math.round((TUNE.superior.dmg-1)*100)});
/** The fight was won and a superior is among the dead: the party takes heart. Returns the line for the spoils ('' = there was none). */
function supBeaten(C){ const T=TUNE.superior; if(!C.sup)return '';
 partyHeroes().forEach(h=>{ h.hp=Math.min(maxHp(h),Math.round(h.hp+maxHp(h)*T.heal)); h.stress=Math.max(0,h.stress-T.calm); });
 return Tx('{who} is beaten and the party takes heart: +{heal}% HP, −{calm} stress.',
  {who:SUPERIORS[C.sup],heal:Math.round(T.heal*100),calm:T.calm}); }

/* ---- an ordinary turn ---- */
/** Foes that show what they are up to and think as they always did: everybody in a boss's room, and the White Alpha anywhere. */
const plainIntent=u=>isBossFight()||u.key==='alpha';
/** Would the skill do nothing new to this hero? */
function foeWaste(sk,t){ const fx=sk.fx||{}; return !!((fx.bleed&&t.dots.bleed)||(fx.blight&&t.dots.blight)||(fx.stun&&(t.stun||t.dazed>0))
 ||(fx.mark&&t.mark>0)||(fx.debuff&&t.buffs.some(b=>b.src===sk.key))); }
/** The skills a foe picks from: not the one it used last, and none that would do nothing new, while there is a choice. */
function foeChoice(u,usable){ if(plainIntent(u))return usable; let l=usable.filter(sk=>sk.key!==u.lastSkill); if(!l.length)l=usable;
 const g=l.filter(sk=>validTargets(u,sk).some(t=>!foeWaste(sk,t))); return g.length?g:l; }
/** Whom a single blow goes for: hunters the worst wounded, frighteners the most stressed, the others anybody (a marked hero draws
    them all). Never a hero at Death's Door on purpose. */
function foeAim(ts,u,sk){ const fresh=ts.filter(t=>!foeWaste(sk,t)),l=fresh.length?fresh:ts,ok=l.filter(t=>!t.dd);
 const k=FOE_KIND[u.key],T=TUNE.combat;
 const by=k==='dread'?t=>t.hero.stress:t=>(t.mark>0?2:0)-t.hp/t.maxHp,best=[...ok].sort((a,b)=>by(b)-by(a))[0];
 return best&&Math.random()<(k==='hunt'||k==='dread'?T.foeKindFocus:T.enemyFocusChance)?best:pick(l); }
/** A foe out of its place still hits, weakly, and shuffles towards where it belongs; false = nobody in reach. */
function foeWeakBlow(u){ const ts=validTargets(u,WEAK_BLOW); if(!fate('weak',u,()=>!plainIntent(u)&&ts.length>0))return false;
 const f=foeTarget(ts,u,WEAK_BLOW); shiftUnit(u,Math.min(...skillsOf(u).flatMap(sk=>sk.from))>rankOf(u)+1?1:-1);
 EXP.combat.threat=[f.t.uid]; msgLine(attackText(u,WEAK_BLOW,[f.t],f.guarded)); updateHUD(); u.lastSkill=null;
 executeSkill(u,WEAK_BLOW,[f.t]); return true; }

/* ---- whom a big attack is meant for ---- */
/** The hero who would lose the most by being thrown to the other end of the line: {to, dest}, or null. */
function dragPlan(ok){ const n=liveHeroes().length; let best=null; if(n<3)return null;
 for(const h of ok){ const r=rankOf(h)+1,dest=r<=2?n:1,loss=skillsAt(h,r)-skillsAt(h,dest);
  if(loss>0&&(!best||loss>best.loss))best={to:h.uid,dest,loss}; }
 return best; }
/** The big attack this foe could announce now, or null when it would threaten nobody. A hero at Death's Door is never chosen. */
function omenPlan(u){ const T=TUNE.omen,kind=FOE_KIND[u.key],ok=liveHeroes().filter(h=>!h.dd);
 if(!kind||!ok.length||foeLevel()<T.from[kind])return null;
 if(kind==='wind')return {kind,to:null,dest:0};
 if(kind==='drag'){ const d=dragPlan(ok); return d&&{kind,to:d.to,dest:d.dest}; }
 const by=kind==='hunt'?h=>-h.hp/h.maxHp:h=>h.hero.stress,t=[...ok].sort((a,b)=>by(b)-by(a))[0];
 return (kind==='hunt'?t.hp/t.maxHp<T.huntAt:t.hero.stress>=T.dreadAt)?{kind,to:t.uid,dest:0}:null; }
/** The foe that casts the shadow. */
function omenFoe(o){ return EXP.combat.enemies.find(e=>e.uid===o.by); }
/** Heroes the announced attack would hit if it came now. */
function omenTargets(o){ if(o.kind!=='wind')return liveHeroes().filter(h=>h.uid===o.to);
 const f=omenFoe(o),all=!!f&&WIND_ALL.includes(f.key); return liveHeroes().filter(h=>all||rankOf(h)<2); }
/** The announced attack as a skill (executeSkill). */
function omenSkill(o){ const T=TUNE.omen,f=omenFoe(o),all=!!f&&WIND_ALL.includes(f.key);
 const sk={key:'omen-'+o.kind,n:OMENS[o.kind].n,from:[1,2,3,4],to:/** @type {any} */([1,2,3,4]),acc:T.acc,crit:T.crit};
 if(o.kind==='wind')return {...sk,to:'allE',mult:all?T.windAll:T.windFront};
 if(o.kind==='hunt')return {...sk,mult:T.hunt};
 if(o.kind==='dread')return {...sk,mult:T.dreadDmg,stress:T.dread,look:'orb'};
 return {...sk,mult:T.drag,stress:T.dragStress,fx:o.dest===1?{pull:3}:{push:3}}; }

/* ---- the shadow falls, the blow lands, or it is broken ---- */
/** The panel's line while the shadow falls, as much as the light tells (intentVeil's bands): whom from Dim up, only that something is
    coming in Flickering light, nothing in the dark. */
function omenSay(o,band=torchBand()){ const f=omenFoe(o),t=omenTargets(o)[0]; if(!f||band<1)return '';
 const p={who:`<b class="foe">${esc(f.name)}</b>`,target:t?`<b>${esc(t.name.split(' ')[0])}</b>`:''};
 if(band<2)return Tx('Behind {who} something moves that is not {who}.',p);
 return {wind:Tx('{who} draws back. Something heavy is coming.',p),hunt:Tx('{who} has chosen {target}. The shadow is already there.',p),
  dread:Tx('{who} casts no shadow. Something stands behind {target}.',p),
  drag:Tx('Something cold closes round {target}’s ankle.',p)}[o.kind]; }
/** Take the shadow away: how = 'strike' (the blow falls), 'broken' (the party stopped it: the lantern swells), 'gone' (nobody left to
    mean). What is left of it fades on stage (Combat.omenGone). */
function omenEnd(how){ const C=EXP.combat; if(!C||!C.omen)return; C.omenGone={...C.omen,how,off:0}; C.omen=null; }
/** The party stopped the attack of foe `u`: stunned, it stands open; dead, it only loses its shadow. */
function omenBreak(u){ const C=EXP.combat; if(!C||!C.omen||C.omen.by!==u.uid)return; omenEnd('broken'); u.omenRest=true;
 clog(Tx('The shadow of {who} breaks.',unitT(u))); if(!u.dead)omenOpen(u); }
/** A big attack spoiled by a stun, or caught by a guard or a taunt, leaves the foe open, and so does a hero's drag or shove
    (`moved`): the next blow that lands on it is a sure crit (skillTarget). */
function omenOpen(u,moved){ u.open=true; SFX.open(panAt(u.x));
 floater(u.homeX,fy(u,5),Tx('OPEN'),'#ffd76a',27); // on the body: STUNNED stands over the head
 clog(Tx('{who} stands open: the next hit is a sure critical.',unitT(u)));
 tut('open',moved?Tx('A foe dragged or shoved out of its place stands open (the gold sign): the next hit on it is a sure critical.')
  :Tx('You spoiled its big attack, so the foe stands open (the gold sign): the next hit on it is a sure critical.')); }
/** The hero it was meant for has died: it looks for another, who gets a turn's warning too, or fades. */
function omenLost(u){ const C=EXP.combat,o=C&&C.omen; if(!o||o.to!==u.uid)return;
 const f=omenFoe(o),p=f&&omenPlan(f);
 if(p&&p.to){ Object.assign(o,{to:p.to,dest:p.dest,acts:0}); const say=omenSay(o); if(say)msgLine(say); }else omenEnd('gone'); }
/** This foe's turn, if a shadow has anything to do with it: true = the turn is taken. */
function omenTurn(u){ const C=EXP.combat,o=C.omen; if(o&&o.by===u.uid)return omenStrike(u,o);
 const rest=u.omenRest; u.omenRest=false;
 const chance=u.sup?TUNE.superior.omen:TUNE.omen.chance;
 const p=fateCast(u,()=>o||rest||isBossFight()||!FOE_KIND[u.key]||Math.random()>=chance?null:omenPlan(u)); if(!p)return false;
 omenCast(u,p); return true; }
async function omenCast(u,p){ const C=EXP.combat,first=!C.omenSeen,band=torchBand(); C.omenSeen=true;
 C.omen={by:u.uid,...p,acts:0,age:0,fast:!first}; C.omenGone=null; u.nextSkill=null;
 const say=omenSay(C.omen,band); if(say){ msgLine(say); clog(say.replace(/<[^>]*>/g,'')); }
 if(band>1)tut('omen',Tx('A shadow is a warning: next round that foe strikes hard. '
   +'Stun or kill it to stop it, or tap whoever wears the red sign to see what else helps.'));
 SFX.omen(panAt(u.x)); updateHUD(); await gsleep(first?TUNE.ms.omenFirst:TUNE.ms.omen); endTurn(); }
function omenStrike(u,o){ const C=EXP.combat; let ts=omenTargets(o); if(!ts.length){ omenEnd('gone'); return false; }
 const sk=omenSkill(o); let saved=null; u.omenRest=true; u.nextSkill=null;
 if(o.kind!=='wind'){ const lure=liveHeroes().find(h=>h.taunt>0&&!h.stun),t=lure||ts[0],g=guardOf(t);
  saved=g&&g!==t?t:lure&&lure!==ts[0]?ts[0]:null; ts=[g&&g!==t?g:t]; }
 omenHit(u,sk,ts,saved,C); return true; }
/** The telegraph and the blow, as in enemyAct. */
async function omenHit(u,sk,ts,saved,C){ C.threat=ts.map(t=>t.uid);
 const name=t=>`<b>${esc(t.name.split(' ')[0])}</b>`,p={who:`<b class="foe">${esc(u.name)}</b>`,target:name(ts[0])};
 msgLine(ts.length>1?Tx('{who} strikes with all its weight',p)
  :saved?Tx('{who} comes for {ally}, but {target} steps in',{...p,ally:name(saved)})
  :Tx('{who} comes for {target}',p));
 if(saved)sayOver(ts[0],Tx('STEPS IN'),'#ffd76a',25);
 u.lean=PORTRAIT?0:.05; updateHUD(); await gsleep(TUNE.ms.omenBlow); u.lean=0;
 if(u.dead||EXP.combat!==C){ C.threat=null; return; }
 omenEnd('strike'); if(saved)omenOpen(u); executeSkill(u,sk,ts); }
/** Nobody strikes before a hero could answer: a foe that is up again before any hero has acted since its shadow goes after the next one. */
function omenFair(C){ const o=C.omen; if(!o||o.acts||C.queue[0]!==o.by)return;
 const i=C.queue.findIndex(id=>{ const h=unitByUid(id); return !!h&&h.side==='hero'&&!h.dead&&!h.stun; });
 if(i<1)return;
 const hero=C.queue[i]; C.queue.splice(i+1,0,o.by); C.queue.shift();
 const k=C.order.indexOf(o.by); if(k>=0){ C.order.splice(k,1); C.order.splice(C.order.indexOf(hero)+1,0,o.by); } }
/** For a reload in the middle of a fight (snapshotCombat / resumeCombat): units by place, not by uid. */
function omenSave(C){ const o=C.omen; return o?{kind:o.kind,dest:o.dest,acts:o.acts,by:C.enemies.findIndex(e=>e.uid===o.by),
 to:o.to?C.heroes.findIndex(h=>h.uid===o.to):-1}:null; }
function omenLoad(s,heroes,enemies){ if(!s||!enemies[s.by]||(s.kind!=='wind'&&!heroes[s.to])||!OMENS[s.kind])return null;
 return {by:enemies[s.by].uid,kind:s.kind,to:s.to>=0?heroes[s.to].uid:null,dest:s.dest,acts:s.acts,age:99,fast:true}; }

/* ---- what a tap on a figure says ---- */
/** The habit of a foe that can make a big attack ('' = none). */
function foeHabit(u){ const all=WIND_ALL.includes(u.key); return {
 wind:all?Tx('Now and then it draws back for a blow at the whole party.')
  :Tx('Now and then it draws back for a heavy blow at the front two.'),
 hunt:Tx('Goes for the wounded, wherever they stand.'),dread:Tx('Goes for whoever is close to breaking.'),
 drag:Tx('Likes to throw the party out of order.')}[FOE_KIND[u.key]]||''; }
/** The announced attack, as far as it concerns this unit: the foe that casts it, or a hero it means; '' = not at all, or too dark. */
function omenNote(u){ const o=EXP.combat&&EXP.combat.omen,f=o&&omenFoe(o),band=torchBand(); if(!f||band<1)return '';
 if(u.uid===o.by)return Tx('It strikes hard next round. Stun or kill it to stop it.');
 if(band<2||!omenTargets(o).includes(u))return ''; const p={who:esc(f.name)};
 // what is coming, then what helps: no guard catches a heavy blow, it hits whoever stands there
 return {wind:WIND_ALL.includes(f.key)?Tx('{who} strikes the whole party next round. Heal and block, or stop it.',p)
   :Tx('{who} strikes the front two next round. Step back or block, or stop it.',p),
  hunt:Tx('{who} leaps at this hero next round. Heal them, or let a guard catch it.',p),
  dread:Tx('{who} frightens this hero next round: +{n} stress. Calm them, or let a guard catch it.',
   {...p,n:stressRoad(Math.round(TUNE.omen.dread*TUNE.stress.enemyMult))}),
  drag:Tx('{who} drags this hero to rank {n} next round. A guard can catch it.',
   {...p,n:Math.min(o.dest,liveHeroes().length)})}[o.kind]; }
