/* The Hollow Estate · js/combat-effects.js
   Combat effects: healing, stress and resolve, damage, deaths, projectiles, class flourishes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** After a fight (won or fled): the wounds go to the heroes, and whoever lives goes back to the order they set out in
    (EXP.march; a save from before it keeps the order of the fight). */
function syncHeroesFromCombat(){ const C=EXP.combat; if(!C)return;
 C.heroes.forEach(u=>{ if(!u.dead)u.hero.hp=Math.max(0,Math.round(u.hp)); });
 const at=id=>{ const i=(EXP.march||[]).indexOf(id); return i<0?9:i; };
 EXP.party=C.heroes.filter(u=>!u.dead).map(u=>u.hero.id).sort((a,b)=>at(a)-at(b)); }
function healUnit(u,amt,source){ if(u.dead)return 0;
 const pct=source?unitStats(source).healPct:0;
 const before=u.hp,real=fate('heal',u,()=>Math.round(amt*(1+pct/100)));
 u.hp=Math.min(u.maxHp,u.hp+real);
 if(u.dd&&u.hp>0){u.dd=false;clog(Tx('{who} is pulled back from Death’s Door!',unitT(u)));
  floater(u.x,fy(u,65),Tx('SAVED'),'#8affb0',30); SFX.saved(panAt(u.x));}
 if(u.side==='hero')u.hero.hp=Math.round(u.hp);
 return Math.round(u.hp-before); }
function applyStress(u,amt){ if(u.side!=='hero'||u.dead)return 0;
 const real=addStress(u.hero,amt,'combat',fate('stress',u,()=>stressFelt(u.hero,amt)));
 if(u.hero.hp<=0&&!u.dd){u.dd=true;u.hp=0;}
 if(u.hero.stress>=TUNE.stress.resolve&&!u.hero.resolved)resolveQueue.push(u);
 return real; }
/* resolve checks are queued and played one at a time at the next safe point,
   so events never overwrite each other and every stress source is covered */
const resolveQueue=[];
async function flushResolves(){ while(resolveQueue.length){ const u=resolveQueue.shift(); await checkResolve(u); } }
/** Breaking points reached outside a fight (the dark, traps, curios, hunger): rolled on arriving somewhere and after a won fight. */
async function settleBreaks(){ const exp=EXP;
 for(const [i,h] of partyHeroes().entries()){ if(!h.breaking)continue;
  const u=EXP.combat?EXP.combat.heroes.find(x=>x.hero===h):{...makeHeroUnit(h,i),scale:partyPos(i).scale};
  if(u)await checkResolve(u); if(EXP!==exp)return; } }
async function checkResolve(u){ const h=u.hero,s=scene();
 if(h.resolved||(h.stress<TUNE.stress.resolve&&!h.breaking)||u.dead)return;
 const mood=fate('mood',u,()=>{ const v=Math.random()<TUNE.stress.virtueChance; return [v,pick(v?VIRTUES:AFFLICTIONS).key]; });
 if(!mood)return; const virtue=mood[0],obj=byKey(virtue?VIRTUES:AFFLICTIONS,mood[1]); if(!obj)return;
 h.resolved=true; h.breaking=false;
 const top=maxHp(h); keepWounds(h,()=>{ if(virtue){h.virtue=obj.key;h.affliction=null;h.stress=TUNE.stress.virtueReset;}
  else{h.affliction=obj.key;h.virtue=null;} });
 if(maxHp(h)!==top){ u.maxHp+=maxHp(h)-top; u.hp=h.hp; } // Vigorous: from now on, not from the next fight
 clog(Tx(virtue?'{h} is {mood}! {d}.':'{h} becomes {mood}! {d}.',{...heroTF(h),mood:obj.n,d:obj.d}));
 // the panel and the party's flinch carry it — the camera does not move
 showEvent(Tx(virtue?'{h} rises: {mood}':'{h} breaks: {mood}',{...heroT(h),mood:obj.n}),obj.d,{icon:virtue?'sup':'skull',bad:!virtue});
 if(virtue){SFX.virtue();motes(u.x,cy(u),44,'127,212,201');
  groundRing(u,'127,212,201');}
 else{SFX.sting();SFX.heart();flash('120,20,30',.32);shake(2.4);
  burst(u.x,cy(u),34,'200,80,90',170,.9,3.4);}
 // the party reacts — a flinch, a held breath
 if(EXP.combat)EXP.combat.heroes.forEach(x=>{ if(x===u||x.dead)return;
  x.lean=virtue ? .03 : -.045; setTimeout(()=>{x.lean=0;},900/(pace(scene())||1)); }); // check-ok: speed-scaled
  if(obj.key==='Abusive'&&EXP.combat)EXP.combat.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,TUNE.stress.abusiveBark);});
 updateHUD(); await msgHold(); }
async function damageUnit(u,amt,opts={}){ if(u.dead)return;
 const wasDd=u.dd; u.hp-=amt; u.flash=1; u.hurt=1;
 if(u.side==='hero'){ u.hero.hp=Math.max(0,Math.round(u.hp));
  if(u.hp<=0&&!wasDd){ u.hp=0; u.dd=true;
   showEvent(Tx('{h} is at Death’s Door',heroT(u.hero)),
    Tx('Each further hit: {n}% to die. Heal to save.',{n:TUNE.stress.ddDeathHit}),{icon:'skull',bad:true});
   clog(Tx('{h} is at Death’s Door',heroT(u.hero))+'.');
   SFX.sting(panAt(u.x)); SFX.heart(); flash('160,20,25',.4); shake(2.8);
   applyStress(u,TUNE.stress.ddEntry); } // the fight waits for it once the attacker is back in line (endTurn)
  else if(u.hp<=0&&wasDd){ const deathChance=opts.dot?TUNE.stress.ddDeathDot:TUNE.stress.ddDeathHit;
   if(!(u.ward>0)&&fate('door',u,()=>Math.random()*100<deathChance))
    await killHero(u,opts.cause||(isExterior()?Tx('The winter collects.'):place().collects));
   else{u.hp=0;floater(u.x,fy(u,60),u.ward>0?Tx('THE SONG HOLDS'):Tx('REFUSES TO DIE'),'#ff8a7a',24);} } }
 else if(u.hp<=0)await killEnemy(u);
 if(BOSS_ACTS[u.key]&&!u.dead&&!u.phase2&&u.hp<=u.maxHp/2)await bossTurn(u); }
/** A location boss at half HP: event, story line, bell, burst; the Perkmistr also blows the lantern down. */
async function bossTurn(u){ const s=scene(),A=BOSS_ACTS[u.key],back=blowOver(); u.phase2=true;
 const dims=!!A.torch&&EXP.torch>A.torch,throws=!!A.shuffle&&EXP.combat.heroes.length>1; // what he does goes before what he says
 showEvent(A.turn,dims?Tx('Light falls to {n}.',{n:A.torch})+(EXP.prov.oil>0?' '+Tx('Oil relights it.'):'')
  :throws?Tx('Your party is thrown out of order.'):A.line,{icon:'skull',bad:true}); narrate(A.say,0,true);
 SFX.roar(.3); SFX.toll(); shake(2.6); flash(A.flash,.24);
 burst(u.x,cy(u),40,A.col,230,.9,3.4); groundRing(u,A.col);
 if(dims){ EXP.torch=A.torch; updateHUD(); }
 if(A.shuffle)await shuffleParty();
 await Promise.all([back,msgHold()]); }
/** The last target of a blow falls, or a boss rises to his second half: whoever struck steps back meanwhile. He used to stand frozen in
 *  mid-blow for as long as the words on the screen were read. */
function blowOver(){ const C=EXP.combat,a=C&&[...C.heroes,...C.enemies].find(x=>x.lastBlow&&!x.dead);
 return a?gsleep(TUNE.ms.blowOver).then(()=>strikeHome(a)):Promise.resolve(); }
async function killEnemy(u){ if(await alphaEscapes(u))return; u.dead=true;u.hp=0; bookKill(u.key); omenBreak(u);
 clog(Tx('{who} is destroyed.',unitT(u)));
 const boss=BOSS_ACTS[u.key]; if(boss)showEvent(Tx('{who} falls',unitT(u)),boss.dies,{icon:'skull'});
 if(boss)SFX.death(panAt(u.x)); else SFX.fall(panAt(u.x)); burst(u.x,cy(u),46,'200,215,235',240,1,3.8); shake(2.4);
 await Promise.all([tween(900,(e,p)=>{u.deathP=e;u.deathT=p;}),blowOver(),boss&&msgHold()]);
 const C=EXP.combat; if(C){C.enemies=C.enemies.filter(x=>x!==u);C.closing=u.side;layoutCombat();}
 updateHUD(); }
/** From the roster to the graveyard. The hero lies there whole for a week: Death may sell them back (js/village-visit-cause.js). */
function digGrave(h,cause,at=undefined){ const {name,cls,level,weapon,armor,skill}=h;
 G.graveyard.push({name,cls,level,weapon,armor,skill,week:G.week,cause,at,hero:JSON.parse(JSON.stringify(h))});
 G.roster=G.roster.filter(x=>x.id!==h.id); }
async function killHero(u,cause){ u.dead=true;u.hp=0;const h=u.hero; if(EXP.combat)EXP.combat.lost=true;
 clog(Tx('{h} has died.',heroTF(h)));
 showEvent(Tx('{h} has died',heroTF(h)),pickNarr(isExterior()?'extDeath':'death'),{icon:'skull',bad:true});
 SFX.death(panAt(u.x)); SFX.toll(); flash('120,10,16',.45); shake(3.4);
 burst(u.x,cy(u),40,'255,170,150',200,1.1,3.6);
 digGrave(h,cause,fellAt());
 const C=EXP.combat;
 if(C)C.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,TUNE.stress.heroDeathParty);});
 await Promise.all([tween(1150,(e,p)=>{u.deathP=e;u.deathT=p;}),blowOver(),msgHold()]);
 if(C){C.heroes=C.heroes.filter(x=>x!==u);C.closing=u.side;layoutCombat();omenLost(u);}
 // the grave is dug: closing the game now takes back nothing, and the others fight on from here
 if(C&&C.heroes.length){ recKeep(); snapshotCombat([...C.queue]); }
 save(); updateHUD(); }
function shiftUnit(u,delta){ const C=EXP.combat;
 const arr=u.side==='hero'?C.heroes:C.enemies;
 const i=arr.indexOf(u); if(i<0)return;
 const j=clamp(i+delta,0,arr.length-1); if(i===j)return;
 arr.splice(i,1);arr.splice(j,0,u); layoutCombat(); }
/* The data says it: a skill with a `look` (FXSHOT) is thrown, called or stared from where the figure stands; any other blow is
   struck on the spot, so whoever strikes it goes up to them. */
function skillKind(actor,skill){ const fx=skill.fx||{};
 if(fx.heal||['ally','allA','self'].includes(skill.to))return 'support';
 if(skill.look)return 'projectile';
 return skill.sweep||skill.to==='allE'?'aoe':'melee'; }
/** One throw, cry or cloud at everybody it is meant for: they fly together, a breath apart (one after another each blow landed and
 *  nothing came of it until the last had flown). What sounds as one is heard once. */
async function flyVolley(actor,targets,skill){ const once=['wave','cloud','orb'].includes(skill.look);
 await Promise.all(targets.filter(t=>!t.dead).map(async(t,i)=>{ if(i)await gsleep(TUNE.ms.volley*i);
  await flyProjectile(actor,t,skill,once&&i>0); })); }
async function flyProjectile(actor,target,skill,quiet=false){ const s=scene();
 const dir=actor.side==='hero'?1:-1;
 const tip=strikeTip(actor),p={x:tip?tip.x:actor.x+dir*40,y:tip?tip.y:cy(actor)-UH(actor)*.18,kind:skill.look||'orb',
  el:skillElem(skill),x0:0,y0:0,e:0,col:actor.side==='hero'?'255,215,106':'200,140,255',ang:0,done:false};
 s.projectiles.push(p);
 const x0=p.x0=p.x,y0=p.y0=p.y,x1=target.x,y1=cy(target),arc=clamp(Math.hypot(x1-x0,y1-y0)*.22,36,120)*(p.kind==='thread'?.3:1);
 if(!quiet)SFX.shoot(p.kind,panAt(x0));
 await tween(TUNE.ms.proj,(e)=>{ p.e=e; p.x=x0+(x1-x0)*e;
  p.y=y0+(y1-y0)*e-Math.sin(e*Math.PI)*arc;
  p.ang=Math.atan2((y1-y0)-Math.cos(e*Math.PI)*arc*Math.PI,x1-x0); }); // its trail: fxProjectiles
 p.done=true; }
function classFlourish(actor,kind){ const s=scene();
 const cls=actor.side==='hero'?actor.hero.cls:actor.key;
 const x=actor.x,y=cy(actor),face=(actor.side==='hero')===!(actor.act&&actor.act.flip)?1:-1;
 const conf={knight:['255,215,106','ring'],warden:['150,230,170','sweep'],witch:['150,220,255','shards'],
  alchemist:['160,240,120','bubbles'],hunter:['255,190,120','sparks'],cantor:['190,225,255','notes'],
  reaver:['190,230,220','sweep'],hussite:['230,90,70','ring'],pilgrim:['235,225,200','bubbles'],nun:['255,70,80','shards'],
  zealot:['255,130,60','sparks'],harpooner:['255,190,110','sweep'],
  steward:['220,180,255','ring'],perkmistr:['150,225,235','ring'],permonik:['255,200,120','sparks'],
  krakonos:['200,225,255','shards'],alpha:['220,240,255','sparks'],
  widow:['200,180,255','notes'],doll:['255,190,210','sparks'],
  leech:['170,240,140','bubbles'],hound:['255,170,130','sparks'],ghoul:['170,225,255','shards'],
  servant:['255,220,170','sparks'],revenant:['200,215,235','sweep']}[cls]||['255,215,106','sparks'];
 const [col,style]=conf;
 if(style==='ring')groundRing(actor,col);
 else if(style==='notes'){ for(let i=0;i<5;i++)
   s.floaters.push({x:x+R(-44,44),y:y-(SHORT?R(-16,14):R(20,80)),text:pick(['♪','♫','♩']),
    col:'rgb('+col+')',size:RI(17,25),t:-i*.14,note:true}); }
 else if(style==='shards')burst(x,y,20,col,240,.65,3.4,120,'ice');
 else if(style==='bubbles')motes(x,y+30,22,col);
 else if(style==='sweep')(s.slashes=s.slashes||[]).push({x:x+face*40,y,t:-.25,dir:face,col});
 else burst(x,y,16,col,190,.6,3,180);
 return col; }
