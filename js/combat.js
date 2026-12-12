/* The Hollow Estate — Ještěd · js/combat.js
   Turn-based rank combat: initiative, skills, status effects, stress, death, victory/wipe.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- combat ---------- */

function rankOf(u){ const C=EXP.combat; if(!C)return 0;
 const arr=u.side==='hero'?C.heroes:C.enemies; return arr.indexOf(u); }
function allUnits(){ const C=EXP.combat; return C?C.heroes.concat(C.enemies):[]; }
function unitByUid(id){ return allUnits().find(u=>u.uid===id); }
function activeUnit(){ const C=EXP.combat; return C?unitByUid(C.activeUid):null; }
function curSkill(){ const u=activeUnit(),C=EXP.combat;
 if(!u||C.selSkill==null)return null; return skillsOf(u)[C.selSkill]; }
function usableSkills(u){ const rank=rankOf(u)+1;
 return skillsOf(u).filter(sk=>sk.from.includes(rank)&&validTargets(u,sk).length); }
/* the enemy's next skill is rolled once and kept, so the telegraph is the truth */
function nextSkillOf(u){ const usable=usableSkills(u);
 if(!usable.length){ u.nextSkill=null; return null; }
 if(!u.nextSkill||!usable.some(s=>s.n===u.nextSkill))u.nextSkill=pick(usable).n;
 return usable.find(s=>s.n===u.nextSkill); }
function intentOf(u){
 if(u.stun)return{label:'★ stunned',col:'#ffe9a8',kind:'stun'};
 const chosen=nextSkillOf(u);
 if(!chosen)return{label:'⇤ repositioning',col:'#bfe3ff',kind:'move'};
 const usable=[chosen];
 const has=f=>usable.some(f);
 if(has(sk=>(sk.to==='allE'||sk.to==='allA')&&sk.mult>0))return{label:'⚔ strikes all',col:'#ffab9e',kind:'aoe'};
 if(has(sk=>sk.stress>=12))return{label:'↯ dread',col:'#d8b8ff',kind:'stress'};
 if(has(sk=>sk.fx&&(sk.fx.bleed||sk.fx.blight)))return{label:'☣ blight/bleed',col:'#9fe86a',kind:'dot'};
 if(has(sk=>sk.mult>=1.05))return{label:'⚔ heavy blow',col:'#ff8a7a',kind:'heavy'};
 if(has(sk=>sk.stress))return{label:'↯ unnerving',col:'#d8b8ff',kind:'stress'};
 return{label:'⚔ attack',col:'#ffab9e',kind:'attack'}; }
function skillsOf(u){ return u.side==='hero'?CLASSES[u.hero.cls].skills:ENEMIES[u.key].skills; }
function unitStats(u){ let base;
 if(u.side==='hero'){ const st=heroStats(u.hero);
  base={dmg:st.dmg,spd:st.spd,dodge:st.dodge,prot:st.prot,crit:st.crit,acc:st.acc,
   dmgPct:st.dmgPct,bleedRes:st.bleedRes,blightRes:st.blightRes,healPct:st.healPct}; }
 else { const e=ENEMIES[u.key],t=EXP.tier;
  base={dmg:[(e.dmg[0]+(t-1)*1.5)*(t===1?.95:1),(e.dmg[1]+(t-1)*2)*(t===1?.95:1)],spd:e.spd,dodge:e.dodge,prot:e.prot,
   crit:e.crit,acc:0,dmgPct:0,bleedRes:30,blightRes:30,healPct:0}; }
 const m={acc:0,crit:0,dmg:0,spd:0,dodge:0,prot:0};
 u.buffs.forEach(b=>{for(const k in b.mod)if(k in m)m[k]+=b.mod[k];});
 base.acc+=m.acc;base.crit+=m.crit;base.dmgPct+=m.dmg;base.spd+=m.spd;
 base.dodge+=m.dodge;base.prot=clamp(base.prot+m.prot,0,85);
 return base; }
function makeEnemyUnit(key,i){ const e=ENEMIES[key],t=EXP.tier;
 const hp=Math.round(e.hp*(e.boss||e.mini?1:1+(t-1)*.38)*R(.92,1.08)); // boss/mini HP is authored, not tier-scaled
 const pos=enemyPos(i);
 return {uid:uid(),side:'enemy',key,name:e.name,img:e.img,hp,maxHp:hp,dispHp:hp,
  buffs:[],dots:{},stun:false,mark:0,dd:false,dead:false,big:!!e.big,small:!!e.small,
  x:pos.x,y:pos.y,homeX:pos.x,homeY:pos.y,scale:pos.scale*R(.94,1.05),alpha:0,phase:R(0,6.28),recoil:0,flash:0,lean:0,deathP:0,
  tint:RI(-14,14)}; }
function makeHeroUnit(h,i){ const pos=heroPos(i),pp=partyPos(i);
 return {uid:uid(),side:'hero',hero:h,name:h.name,img:CLASSES[h.cls].img,
 hp:h.hp,maxHp:maxHp(h),dispHp:h.hp,buffs:[],dots:{},stun:false,mark:0,dd:h.hp<=0,dead:false,
 x:pp.x,y:pp.y,homeX:pos.x,homeY:pos.y,scale:pos.scale,alpha:1,phase:R(0,6.28),recoil:0,flash:0,lean:0,deathP:0}; }
function enemyComposition(room){ const t=EXP.tier;
 if(room.type==='boss')return ['servant','steward','doll','widow'];
 const pool=t===1?['servant','ghoul','hound','doll','servant','leech']
  :t===2?['servant','ghoul','hound','widow','doll','leech','ghoul']
  :['ghoul','hound','widow','doll','leech','servant','widow'];
 const n=t===1?(Math.random()<.45?4:3):RI(3,4);
 let comp=Array.from({length:n},()=>pick(pool));
 if(t>=2&&Math.random()<.3)comp=['revenant',pick(pool),pick(['widow','doll','servant'])];
 const backness={widow:3,doll:2,servant:1,leech:1,ghoul:0,hound:0,revenant:0,steward:1};
 comp.sort((a,b)=>backness[a]-backness[b]);
 return comp; }
function layoutCombat(){ const C=EXP.combat; if(!C)return;
 C.heroes.forEach((u,i)=>{const p=heroPos(i);u.homeX=p.x;u.homeY=p.y;u.scale=p.scale;});
 C.enemies.forEach((u,i)=>{const p=enemyPos(i);u.homeX=p.x;u.homeY=p.y;u.scale=p.scale;});
 // spread wide figures by drawn width (needs homeY/scale set above)
 const xs=enemyXs(C.enemies); C.enemies.forEach((u,i)=>{u.homeX=xs[i];}); }
async function enterRoomCombat(){ const s=scene();
 if(EXP.combat||EXP.over||s.busy)return;
 s.busy=true; s.curioChoice=false; hint(''); setDroneIntensity(true); resolveQueue.length=0; guideReset(); // exploration tips are stale once a fight starts
 const room=EXP.map.rooms[EXP.room];
 const heroes=partyHeroes().map(makeHeroUnit);
 // a room the party fled keeps the same enemies, wounds and all: no free rerolls
 const enemies=(room.fled&&room.fled.length?room.fled.map(f=>f.key):enemyComposition(room)).map(makeEnemyUnit);
 if(room.fled&&room.fled.length)enemies.forEach((u,i)=>{ u.hp=Math.min(u.maxHp,room.fled[i].hp); u.dispHp=u.hp; });
 room.fled=null;
 EXP.combat={heroes,enemies,round:0,queue:[],order:[],activeUid:null,phase:'anim',
  selSkill:null,log:[],roomId:EXP.room,provUsed:false,ending:false};
 layoutCombat(); // spread wide enemies before they walk in
 s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0; s.walking=0; s.suppressAuto=-1; s.transit=null; s.corridorA=0;s.bgDip=0;s.lastAction='';
 SFX.stress(); shake(1.8);
 showBanner(room.type==='boss'?'THE HOLLOW STEWARD':'AMBUSH',
  room.type==='boss'?'He has kept this house for a century.':'The dark stands up and walks toward you.',true,1900);
 if(room.type==='boss')narrate(pickNarr('boss'),4200);
 updateHUD();
 // enemies emerge from darkness, heroes take formation
 const starts=enemies.map((u,i)=>{
  if(u.key==='doll')return{x:u.homeX,y:u.homeY};            // fades in, already watching
  if(u.key==='widow'||u.key==='steward')return{x:u.homeX,y:L.stageTop-40-i*30}; // descends
  if(PORTRAIT)return{x:u.homeX+(i%2?VW*.55:-VW*.55),y:u.homeY-30};
  return{x:VW+120+i*80,y:u.homeY};});
 enemies.forEach((u,i)=>{u.x=starts[i].x;u.y=starts[i].y;u.alpha=0;});
 await tween(1150,e=>{ enemies.forEach((u,i)=>{
   const st=clamp(e*1.25-i*.09,0,1),ee=1-Math.pow(1-st,3);
   u.x=starts[i].x+(u.homeX-starts[i].x)*ee;
   u.y=starts[i].y+(u.homeY-starts[i].y)*ee;
   u.alpha=Math.min(1,st*1.7); }); });
 enemies.forEach(u=>{u.x=u.homeX;u.y=u.homeY;u.alpha=1;});
 if(room.type==='boss'){ const st=enemies.find(u=>u.key==='steward');
  if(st){ shake(3); flash('190,150,255',.22); SFX.bell(); SFX.creak();
   (s.rings=s.rings||[]).push({x:st.x,y:st.y-6,t:0,col:'220,180,255'});
   burst(st.x,cy(st),42,'220,180,255',230,.9,3.4);
   updateHUD(); await gsleep(1050); } } // banner, ring and burst carry it — camera holds
 s.busy=false; updateHUD();
 if(!G.seenCombat){G.seenCombat=true;save();}
 tut('combat','Ranks matter: skills only work from — and against — certain ranks (the pips on each card). Tap a skill, read the preview, then tap a glowing target. Keys 1–5, ←/→ and Enter work too.');
 nextRound(); }
function clog(msg){ if(EXP.combat){ EXP.combat.log.push(msg);
  // one clear sentence of what just happened, readable at phone size:
  // the hint strip carries it through the animation and into the next
  // decision, so the player always knows what the last blow did
  scene().lastAction=msg.replace(/<[^>]*>/g,'');
  const tl=$('.turn-status .ts-log'); if(tl)tl.innerHTML=scene().lastAction; // dock status row follows the log
  hint(scene().lastAction); }
 expLog(msg); }
function validTargets(actor,skill){ const C=EXP.combat; if(!actor||!skill)return [];
 const foes=actor.side==='hero'?C.enemies:C.heroes;
 const allies=actor.side==='hero'?C.heroes:C.enemies;
 if(skill.to==='self')return [actor];
 if(skill.to==='ally')return allies.filter(u=>!u.dead);
 if(skill.to==='allE')return foes.filter(u=>!u.dead);
 if(skill.to==='allA')return allies.filter(u=>!u.dead);
 return foes.filter((u,i)=>!u.dead&&skill.to.includes(i+1)); }
function selectSkill(i){ const C=EXP.combat,u=activeUnit(),s=scene();
 if(!u||C.phase!=='player')return;
 const sk=skillsOf(u)[i],reason=skillDisabledReason(u,sk);
 if(reason){ SFX.miss(); hint(reason);
  setPreview(`<span class="pv-name">${sk.n}</span><span class="pv-line" style="color:#ffab9e">${reason}</span>
   <button class="ghost" data-act="closePreview">Close</button>`);
  return; }
 SFX.click();
 C.selSkill=C.selSkill===i?null:i; s.hoverUid=null;
 if(C.selSkill!=null){ const tg=validTargets(u,sk);
  const pref=sk.to==='ally'?[...tg].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0]:tg[0];
  s.selTargetUid=pref?pref.uid:null; } else s.selTargetUid=null;
 hint(C.selSkill==null?'':(sk.to==='self'||sk.to==='allE'||sk.to==='allA'
  ?'Check the preview, then press Use':'Tap a glowing target'));
 if(C.selSkill!=null)tut('preview','The preview strip is your ledger before you commit: damage range, hit and crit chances, and whether the blow may kill. Cancel costs nothing.',5600);
 updateHUD(); }
function unitInfo(u){ const st=unitStats(u);
 const sts=[];
 if(u.dd)sts.push('☠ DEATH’S DOOR — next damage may kill; heal to save');
 if(u.dots.bleed)sts.push(`● Bleed ${u.dots.bleed.dmg}/round · ${u.dots.bleed.rounds} rounds left`);
 if(u.dots.blight)sts.push(`☣ Blight ${u.dots.blight.dmg}/round · ${u.dots.blight.rounds} rounds left`);
 if(u.stun)sts.push('★ Stunned — loses the next turn');
 if(u.mark>0)sts.push(`◎ Marked ${u.mark} rounds · +25% damage taken`);
 u.buffs.forEach(b=>sts.push(Object.entries(b.mod).map(([k,v])=>`${v>0?'▲':'▼'} ${v>0?'+':''}${v} ${k.toUpperCase()}`).join(' ')+` · ${b.rounds} rounds`));
 if(u.side==='hero'&&u.hero.affliction){const a=AFFLICTIONS.find(x=>x.n===u.hero.affliction);
  sts.push('✶ '+u.hero.affliction+(a?' — '+a.d:''));}
 if(u.side==='hero'&&u.hero.virtue){const a=VIRTUES.find(x=>x.n===u.hero.virtue);
  sts.push('✦ '+u.hero.virtue+(a?' — '+a.d:''));}
 setPreview(`<span class="pv-name">${esc(u.name)}</span>
  <span class="pv-line">${u.side==='hero'?CLASSES[u.hero.cls].name+' · Resolve '+u.hero.level:ENEMIES[u.key].name} · Rank ${rankOf(u)+1}</span>
  ${u.side==='enemy'?`<span class="pv-line">Intent: <b>${intentOf(u).label}</b></span>`:''}
  ${sts.length?`<span class="pv-line">${sts.join(' · ')}</span>`:''}
  <span class="pv-line">HP <b>${Math.max(0,Math.round(u.hp))}/${u.maxHp}</b>${u.side==='hero'?' · Stress <b>'+Math.round(u.hero.stress)+'/200</b>':''} · DMG ${Math.round(st.dmg[0])}–${Math.round(st.dmg[1])} · Dodge ${st.dodge} · PROT ${st.prot}%</span>
  <button class="ghost" data-act="setPreview" data-a1="">Close</button>`); }
function combatProv(kind){ const C=EXP.combat,u=activeUnit();
 if(!u||u.side!=='hero'||C.provUsed||EXP.prov[kind]<=0||C.phase!=='player')return;
 EXP.prov[kind]--; C.provUsed=true;
 if(kind==='bandage'){delete u.dots.bleed;const a=healUnit(u,RI(2,4),u);
  floater(u.x,fy(u,40),'+'+a+' HP','#8affb0',26);motes(u.x,cy(u),16,'140,255,170');}
 if(kind==='antivenom'){delete u.dots.blight;const a=healUnit(u,RI(2,4),u);
  floater(u.x,fy(u,40),'+'+a+' HP','#8affb0',26);motes(u.x,cy(u),16,'180,255,140');}
 if(kind==='food'){const a=healUnit(u,RI(2,5),u);u.hero.stress=Math.max(0,u.hero.stress-4);
  floater(u.x,fy(u,40),'+'+a+' HP','#8affb0',26);}
 if(kind==='oil'){EXP.torch=clamp(EXP.torch+25,0,100);
  floater(u.x,fy(u,64),'+25 light','#ffd76a',28);motes(u.x,cy(u),26,'255,190,90');}
 if(kind==='oil')SFX.sparkle(); else SFX.heal(); updateHUD(); }
async function moveActive(dir){ const C=EXP.combat,u=activeUnit();
 if(!u||C.phase!=='player')return;
 const arr=C.heroes,i=arr.indexOf(u),j=i+dir; if(j<0||j>=arr.length)return;
 [arr[i],arr[j]]=[arr[j],arr[i]]; layoutCombat();
 clog(esc(u.name)+' repositions to rank '+(j+1)+'.');
 C.phase='anim'; C.selSkill=null; SFX.step(true); updateHUD();
 await gsleep(620); endTurn(); }
async function passTurn(){ const u=activeUnit(); if(!u||EXP.combat.phase!=='player')return;
 clog(esc(u.name)+' holds position, breathing hard.');
 u.hero.stress=Math.max(0,u.hero.stress-3); SFX.click();
 floater(u.x,fy(u,40),'−3 stress','#bfe3ff',22);
 EXP.combat.phase='anim'; EXP.combat.selSkill=null; updateHUD();
 await gsleep(480); endTurn(); }
async function fleeCombat(){ const C=EXP.combat,s=scene();
 if(!C||C.phase!=='player')return;
 C.phase='anim'; C.selSkill=null; hint(''); updateHUD();
 if(Math.random()<.72){ showBanner('FLIGHT','The party breaks for the corridor!',false,1400);
  EXP.combat.heroes.forEach(u=>applyStress(u,6)); SFX.creak(); await flushResolves();
  const heroes=C.heroes;
  await tween(900,e=>{heroes.forEach(u=>{ if(PORTRAIT)u.y=u.homeY+e*(VH-u.homeY)*.7; else u.x=u.homeX-e*VW*.55; u.alpha=1-e*.4;});});
  EXP.map.rooms[C.roomId].fled=C.enemies.filter(u=>!u.dead).map(u=>({key:u.key,hp:Math.max(1,Math.round(u.hp))}));
  syncHeroesFromCombat(); EXP.combat=null; EXP.combatState=null; setDroneIntensity(false);
  s.suppressAuto=EXP.room; s.partyOff=PORTRAIT?-140:-160; s.partyOffT=s.partyOff; s.doorOff=0; s.facing=1; s.enterT=.4; s.transit=null; s.corridorA=0;s.bgDip=0;
  narrate('You flee into the corridor. Whatever waits in that room can wait a little longer.',4200);
  s.busy=true; updateHUD(); await walkIn(); s.busy=false;
  save(); updateHUD(); hint('Tap a door to leave — or face them again'); }
 else { showBanner('NO ESCAPE','The way back is suddenly, impossibly longer.',true,1500);
  C.heroes.forEach(u=>applyStress(u,5)); SFX.stress();
  updateHUD(); await gsleep(950); endTurn(); } }
function syncHeroesFromCombat(){ const C=EXP.combat; if(!C)return;
 C.heroes.forEach(u=>{ if(!u.dead)u.hero.hp=Math.max(u.dd?1:0,Math.round(u.hp)); });
 EXP.party=C.heroes.filter(u=>!u.dead).map(u=>u.hero.id); }
function healUnit(u,amt,source){ if(u.dead)return 0;
 const pct=source?unitStats(source).healPct:0;
 const real=Math.round(amt*(1+pct/100));
 u.hp=Math.min(u.maxHp,u.hp+real);
 if(u.dd&&u.hp>0){u.dd=false;clog(esc(u.name)+' is pulled back from Death’s door!');
  floater(u.x,fy(u,65),'SAVED','#8affb0',30);
  floater(u.x,fy(u,96),pick(BARKS.saved),'#c8ffe0',20,true);}
 if(u.side==='hero')u.hero.hp=Math.round(u.hp);
 return real; }
function applyStress(u,amt){ if(u.side!=='hero'||u.dead)return 0;
 const real=addStress(u.hero,amt,'combat');
 if(u.hero.hp<=0&&!u.dd){u.dd=true;u.hp=0;}
 if(u.hero.stress>=100&&!u.hero.resolved)resolveQueue.push(u);
 return real; }
/* resolve checks are queued and played one at a time at the next safe point,
   so banners never overwrite each other and every stress source is covered */
const resolveQueue=[];
async function flushResolves(){ while(resolveQueue.length){ const u=resolveQueue.shift(); await checkResolve(u); } }
async function checkResolve(u){ const h=u.hero,s=scene();
 if(h.resolved||h.stress<100||u.dead)return;
 h.resolved=true;
 const virtue=Math.random()<.22;
 const obj=virtue?pick(VIRTUES):pick(AFFLICTIONS);
 if(virtue){h.virtue=obj.n;h.affliction=null;h.stress=45;}
 else{h.affliction=obj.n;h.virtue=null;}
 clog(`${esc(h.name)} ${virtue?'is':'becomes'} ${obj.n}! ${obj.d}.`);
 // banner and the party's reaction carry it — the camera does not move
 showBanner((virtue?'✦ ':'✕ ')+obj.n.toUpperCase(),
  h.name+' — '+obj.d, !virtue, 2400);
 narrate(pickNarr(virtue?'virtue':'afflict')+' “'+pick(obj.barks)+'”',4200);
 if(virtue){SFX.virtue();SFX.bell();motes(u.x,cy(u),44,'127,212,201');
  (s.rings=s.rings||[]).push({x:u.x,y:u.y-6,t:0,col:'127,212,201'});}
 else{SFX.sting();SFX.heart();flash('120,20,30',.32);shake(2.4);
  burst(u.x,cy(u),34,'200,80,90',170,.9,3.4);}
 // the party reacts — a flinch, a word, a held breath
 if(EXP.combat)EXP.combat.heroes.forEach(x=>{ if(x===u||x.dead)return;
  x.lean=virtue ? .03 : -.045; setTimeout(()=>{x.lean=0;},900);
  floater(x.x,fy(x,44),virtue?pick(['“Hold on — hold on!”','“There it is. Courage.”','“We stand, then.”'])
   :pick(['“Stay with us!”','“Oh, no. No no no.”','“Breathe. Breathe!”']),
   virtue?'#9fe8d8':'#ffab9e',19,true); });
  if(obj.n==='Abusive'&&EXP.combat)EXP.combat.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,5);});
 updateHUD(); await gsleep(1500); }
async function damageUnit(u,amt,opts={}){ if(u.dead)return;
 const wasDd=u.dd; u.hp-=amt; u.flash=1;
 if(u.side==='hero'){ u.hero.hp=Math.max(0,Math.round(u.hp));
  if(u.hp<=0&&!wasDd){ u.hp=0; u.dd=true;
   showBanner('DEATH’S DOOR',u.name+' teeters on the threshold!',true,1700);
   floater(u.x,fy(u,92),pick(BARKS.dd),'#ffb3a3',21,true);
   narrate(pickNarr('dd'),3400); SFX.death(); flash('160,20,25',.4); shake(2.8);
   applyStress(u,12); }
  else if(u.hp<=0&&wasDd){ const deathChance=opts.dot?25:34;
   if(Math.random()*100<deathChance)await killHero(u,opts.cause||'The manor collects.');
   else{u.hp=0;floater(u.x,fy(u,60),'REFUSES TO DIE','#ff8a7a',24);} } }
 else if(u.hp<=0)await killEnemy(u);
 if(u.key==='steward'&&!u.dead&&!u.phase2&&u.hp<=u.maxHp/2){ u.phase2=true;
  const s=scene();
  showBanner('THE HOUSE RULES CHANGE','“You are, I am afraid, becoming a disturbance.”',true,2300);
  narrate('The Steward straightens his cuffs. Somewhere above, every key in the manor turns at once.',4400);
  SFX.bell(); SFX.creak(); shake(2.6); flash('190,150,255',.24);
  burst(u.x,cy(u),40,'220,180,255',230,.9,3.4);
  (s.rings=s.rings||[]).push({x:u.x,y:u.y-6,t:0,col:'220,180,255'});
  await gsleep(1150); } }
async function killEnemy(u){ u.dead=true;u.hp=0;
 clog(esc(u.name)+' is destroyed.');
 if(ENEMIES[u.key].boss)narrate('The Steward’s keys ring once against the stone, then never again.',4600);
 SFX.death(); burst(u.x,cy(u),46,'200,215,235',240,1,3.8); shake(2.4);
 floater(u.x,fy(u,50),'DESTROYED','#e8f1f8',28);
 await tween(900,(e,p)=>{u.deathP=e;u.deathT=p;});
 const C=EXP.combat; if(C){C.enemies=C.enemies.filter(x=>x!==u);layoutCombat();}
 updateHUD(); }
async function killHero(u,cause){ u.dead=true;u.hp=0;const h=u.hero;
 clog(h.name+' has died.'); narrate(pickNarr('death'),4600);
 showBanner(h.name.toUpperCase()+' HAS DIED','Permadeath. The graveyard keeps the name.',true,2400);
 SFX.death(); flash('120,10,16',.45); shake(3.4);
 burst(u.x,cy(u),40,'255,170,150',200,1.1,3.6);
 G.graveyard.push({name:h.name,cls:h.cls,level:h.level,week:G.week,cause});
 G.roster=G.roster.filter(x=>x.id!==h.id);
 const C=EXP.combat;
 if(C)C.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,14);});
 await tween(1150,(e,p)=>{u.deathP=e;u.deathT=p;});
 if(C){C.heroes=C.heroes.filter(x=>x!==u);layoutCombat();}
 save(); updateHUD(); }
function shiftUnit(u,delta){ const C=EXP.combat;
 const arr=u.side==='hero'?C.heroes:C.enemies;
 const i=arr.indexOf(u); if(i<0)return;
 const j=clamp(i+delta,0,arr.length-1); if(i===j)return;
 arr.splice(i,1);arr.splice(j,0,u); layoutCombat(); }
function skillKind(actor,skill){ const fx=skill.fx||{};
 if(fx.heal||fx.stressHeal||skill.to==='ally'||skill.to==='allA')return 'support';
 if(skill.to==='self')return 'support';
 const n=skill.n;
 if(/Bolt|Shard|Flask|Incendiary|Cloud|Snare|Spit|Stare|Wail|Howl|Gaze|Scream|Bell|Hymn|Dirge|Chastise|Grasp|Whiteout|Heartfreeze|Rules|Service|Chill/.test(n))return 'projectile';
 if(skill.to==='allE')return 'aoe';
 return 'melee'; }
function projKind(skill){ const n=skill.n;
 if(/Bolt|Snare/.test(n))return 'bolt';
 if(/Shard|Grasp|Whiteout|Heartfreeze|Chill/.test(n))return 'ice';
 if(/Flask|Incendiary|Cloud|Spit/.test(n))return 'flask';
 return 'orb'; }
async function flyProjectile(actor,target,skill){ const s=scene();
 const dir=actor.side==='hero'?1:-1;
 const p={x:actor.x+dir*40,y:cy(actor)-UH(actor)*.18,kind:projKind(skill),
  col:actor.side==='hero'?'255,215,106':'200,140,255',ang:0,done:false};
 s.projectiles.push(p);
 const x0=p.x,y0=p.y,x1=target.x,y1=cy(target),arc=clamp(Math.hypot(x1-x0,y1-y0)*.22,36,120);
 SFX.shoot();
 await tween(430,(e)=>{ p.x=x0+(x1-x0)*e;
  p.y=y0+(y1-y0)*e-Math.sin(e*Math.PI)*arc;
  p.ang=Math.atan2((y1-y0)-Math.cos(e*Math.PI)*arc*Math.PI,x1-x0);
  if(Math.random()<.8)s.particles.push({x:p.x,y:p.y,vx:R(-20,20),vy:R(-10,30),
   life:.4,max:.4,col:p.col,size:2.6,grav:0}); });
 p.done=true; }
function classFlourish(actor,kind){ const s=scene();
 const cls=actor.side==='hero'?actor.hero.cls:actor.key;
 const x=actor.x,y=cy(actor);
 const conf={knight:['255,215,106','ring'],warden:['150,230,170','sweep'],witch:['150,220,255','shards'],
  alchemist:['160,240,120','bubbles'],hunter:['255,190,120','sparks'],cantor:['190,225,255','notes'],
  steward:['220,180,255','ring'],widow:['200,180,255','notes'],doll:['255,190,210','sparks'],
  leech:['170,240,140','bubbles'],hound:['255,170,130','sparks'],ghoul:['170,225,255','shards'],
  servant:['255,220,170','sparks'],revenant:['200,215,235','sweep']}[cls]||['255,215,106','sparks'];
 const [col,style]=conf;
 if(style==='ring')(s.rings=s.rings||[]).push({x,y:actor.y-6,t:0,col});
 else if(style==='notes'){ for(let i=0;i<5;i++)
   s.floaters.push({x:x+R(-44,44),y:y-(SHORT?R(-16,14):R(20,80)),text:pick(['♪','♫','♩']),col:'rgb('+col+')',size:RI(17,25),t:-i*.14}); }
 else if(style==='shards')burst(x,y,20,col,240,.65,2.6,120);
 else if(style==='bubbles')motes(x,y+30,22,col);
 else if(style==='sweep')(s.slashes=s.slashes||[]).push({x:x+(actor.side==='hero'?40:-40),y,t:-.25,dir:actor.side==='hero'?1:-1,col});
 else burst(x,y,16,col,190,.6,3,180);
 return col; }
async function executeSkill(actor,skill,targets){ const C=EXP.combat,s=scene();
 if(!C||actor.dead||C.phase==='anim'&&actor.side==='hero'&&false)return;
 C.phase='anim'; C.selSkill=null; s.selTargetUid=null; hint(''); updateHUD();
 const hostile=skill.to!=='ally'&&skill.to!=='self'&&skill.to!=='allA';
 const kind=skillKind(actor,skill);
 const dir=actor.side==='hero'?1:-1;
 floater(actor.x,fy(actor,65),skill.n,actor.side==='hero'?'#ffe9b8':'#ffab9e',25);
 const flourishCol=classFlourish(actor,kind);
 // windup: lean back and crouch before striking
 actor.lean=PORTRAIT?0:-dir*.06; actor.crouch=1;
 if(kind==='support'||kind==='projectile'){ SFX.cast();
  motes(actor.x,cy(actor),20,actor.side==='hero'?'255,215,140':'190,140,255'); }
 await gsleep(300);
 actor.lean=PORTRAIT?0:dir*.05; actor.crouch=0;
 const ast=unitStats(actor),fx=skill.fx||{};
 const live=targets.filter(t=>!t.dead);
 // no camera lean: the lunge, recoil and floaters are the motion
 if(kind==='melee'&&live.length===1){ const t=live[0];
  actor.lunging=true; const x0=actor.x,y0=actor.y;
  const x1=PORTRAIT?t.x+(actor.x<t.x?-52:52):t.x-dir*clamp(L.spacing*.92,64,118);
  const y1=PORTRAIT?(actor.homeY+t.y)/2+(actor.side==='hero'?18:-18):t.y;
  SFX.whoosh();
  await tween(270,e=>{actor.x=x0+(x1-x0)*e;
   actor.y=y0+(y1-y0)*e-Math.sin(e*Math.PI)*(PORTRAIT?26:10);});
  (s.slashes=s.slashes||[]).push({x:t.x-dir*26,y:cy(t),t:0,dir,col:flourishCol});
  SFX.slash();
 } else if(kind==='aoe'){ actor.lunging=true; const x0=actor.x,y0=actor.y;
  SFX.whoosh();
  await tween(250,e=>{actor.x=x0+(PORTRAIT?0:dir*clamp(L.spacing*.8,52,104))*e;
   actor.y=y0+(PORTRAIT?(actor.side==='hero'?-52:52):0)*e;});
  live.forEach(t=>{(s.slashes=s.slashes||[]).push({x:t.x-dir*26,y:cy(t),t:0,dir,col:flourishCol});});
  SFX.slash();
 } else if(kind==='projectile'&&live.length){
  for(const t of live){ if(!t.dead)await flyProjectile(actor,t,skill); }
 } else if(kind==='support'){
  (s.rings=s.rings||[]).push({x:actor.x,y:actor.y-6,t:0,col:'255,215,140'});
  SFX.bell();
 }
 for(const t of live){ if(t.dead)continue;
  const tst=unitStats(t);
  if(fx.heal){ const amt=healUnit(t,RI(fx.heal[0],fx.heal[1]),actor);
   floater(t.x,fy(t,50),'+'+amt+' HP','#8affb0',32);
   t.glowT=1; (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,col:'140,255,170'});
   motes(t.x,cy(t),30,'140,255,170'); SFX.heal();
   clog(`${esc(actor.name)} ${skill.n}: ${esc(t.name)} +${amt} HP.`);
   if(t.hero&&t.hero.affliction==='Paranoid'&&t!==actor)applyStress(t,4);
   updateHUD(); await gsleep(460); }
  if(fx.stressHeal&&t.side==='hero'){ t.hero.stress=Math.max(0,t.hero.stress-fx.stressHeal);
   t.glowT=Math.max(t.glowT||0,.7);
   floater(t.x,fy(t,50),'−'+fx.stressHeal+' stress','#bfe3ff',26);
   motes(t.x,cy(t),22,'160,220,255'); updateHUD(); await gsleep(360); }
  if(fx.buff){ t.buffs=t.buffs.filter(b=>b.src!==skill.n); t.buffs.push({mod:fx.buff,rounds:fx.rounds||2,src:skill.n});
   floater(t.x,fy(t,50),Object.entries(fx.buff).map(([k,v])=>`+${v} ${k.toUpperCase()}`).join(' '),'#ffe9b8',22);
   (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,col:'255,215,140'}); }
  if(!hostile){ if(!fx.heal&&!fx.stressHeal)await gsleep(240); continue; }
  C.threat=null; // the blow lands: the telegraph has done its job
  const acc=skill.acc+ast.acc+(EXP.torch<25&&actor.side==='enemy'?5:0);
  const hitChance=clamp(acc-tst.dodge,5,97);
  if(Math.random()*100>hitChance){
   const dodged=tst.dodge>=12;
   t.recoil=PORTRAIT?(dodged?(Math.random()<.5?-30:30):0):dir*(dodged?52:34);
   t.lean=dodged?(PORTRAIT?.07:-dir*.08):0;
   if(dodged)burst(t.x,cy(t),14,'190,225,255',150,.5,2.6,60);
   floater(t.x,fy(t,50),dodged?'DODGED':'MISS','#bfe3ff',dodged?32:28); SFX.miss();
   setTimeout(()=>{t.lean=0;},380);
   clog(`${esc(actor.name)}’s ${skill.n} misses ${esc(t.name)}.`);
   updateHUD(); await gsleep(500); continue; }
  const critChance=skill.crit+ast.crit+(EXP.torch<25&&actor.side==='hero'?4:0);
  const crit=Math.random()*100<critChance;
  let dmg=0;
  if(skill.mult>0){ dmg=R(ast.dmg[0],ast.dmg[1])*skill.mult*(1+ast.dmgPct/100);
   if(t.mark>0)dmg*=1.25;
   if(actor.side==='enemy'&&EXP.torch<25)dmg*=1.2;
   if(actor.side==='enemy'&&EXP.torch>=75)dmg*=.9;
   dmg*=1-tst.prot/100;
   if(crit)dmg*=1.5;
   dmg=Math.max(1,Math.round(dmg)); }
  // impact: hit-stop, recoil, burst — and a minimal few-px jolt only
  // when the blow earns it (crit, lethal, heavy, or a boss slam);
  // ordinary hits move the victim, not the screen
  if(dmg>0){ const heavy=dmg>=14||dmg>=t.maxHp*.28, lethal=dmg>=t.hp;
   if(crit)shake(3.6,dir,.3);
   else if(lethal)shake(3,dir,.3);
   else if(actor.key==='steward')shake(2.6,dir,.3);
   else if(heavy)shake(2.2,dir,.25);
   if((crit||heavy||lethal)&&!reducedMotion())s.hitStop=crit?.085:.065;
   // a hero taking a hit reddens the screen EDGES; ordinary hits no longer
   // flash the whole screen (only a crit keeps its brief gold flash)
   if(t.side==='hero')vignette(crit?.85:(heavy||lethal)?.65:.5);
   if(crit)flash('255,200,80',t.side==='hero'?.2:.3);
   t.recoil=PORTRAIT?0:dir*(16+dmg*1.5);
   burst(t.x,cy(t),crit?44:26,crit?'255,215,106':'255,110,80',crit?300:220,.75,3.6);
   if(crit||heavy){ (s.rings=s.rings||[]).push({x:t.x,y:t.y-6,t:0,
     col:crit?'255,215,106':'255,170,120'});
    burst(t.x,t.y-4,10,'205,185,150',90,.5,2.6,150); } // dust at the feet
   if(crit)SFX.crit(); else SFX.hit();
   const dmgSize=crit?48:clamp(30+dmg*1.1,32,44);
   floater(t.x,fy(t,55),(crit?'CRIT ':'')+dmg,crit?'#ffd76a':dmg>=14?'#ffb37a':'#ffffff',dmgSize);
   if(tst.prot>=30&&!crit)floater(t.x,fy(t,88),'⛨ armour holds','#bfe3ff',19);
   await damageUnit(t,dmg,{cause:'Slain by '+actor.name+'.'});
   if(crit){ narrate(pickNarr(actor.side==='hero'?'crit':'heroCritTaken'),3000);
    if(actor.side==='hero')floater(actor.x,fy(actor,96),pick(BARKS.crit),'#ffe9b8',21,true);
    if(t.side==='hero'){applyStress(t,7);
     C.heroes.forEach(x=>{if(x!==t&&!x.dead)applyStress(x,2);});}
    else C.heroes.forEach(x=>{if(!x.dead)x.hero.stress=Math.max(0,x.hero.stress-2);}); }
   clog(`${esc(actor.name)}’s ${skill.n} ${crit?'CRITS':'hits'} ${esc(t.name)} for ${dmg}.`);
   await gsleep(crit?620:470); // hit-stop feel
  } else { burst(t.x,cy(t),20,'190,140,255',150,.7,3.2); await gsleep(380); }
  if(skill.stress&&t.side==='hero'&&!t.dead){ const real=applyStress(t,skill.stress);
   floater(t.x,fy(t,75),'+'+real+' stress','#d8b8ff',27); SFX.stress();
   burst(t.x,cy(t),18,'170,130,230',130,.8,3);
   clog(`${esc(t.name)}’s nerve frays (+${real} stress).`);
   await gsleep(420); }
  if(!t.dead){
   if(fx.bleed){ if(Math.random()*100<fx.bleed[2]-tst.bleedRes+30){
     t.dots.bleed={dmg:fx.bleed[0],rounds:fx.bleed[1]};
     floater(t.x,fy(t,75),'BLEEDING','#ff6a5c',23); }
    else floater(t.x,fy(t,75),'● bleed resisted','#c9d4e4',19); }
   if(fx.blight){ if(Math.random()*100<fx.blight[2]-tst.blightRes+30){
     t.dots.blight={dmg:fx.blight[0],rounds:fx.blight[1]};
     floater(t.x,fy(t,75),'BLIGHTED','#9fe86a',23); }
    else floater(t.x,fy(t,75),'☣ blight resisted','#c9d4e4',19); }
   if(fx.stun){ if(!t.stunGuard&&Math.random()*100<fx.stun-((t.side==='enemy'&&ENEMIES[t.key].stunRes)||0)){ t.stun=true;
     floater(t.x,fy(t,75),'STUNNED','#ffe9a8',27); SFX.bell(); }
    else floater(t.x,fy(t,75),'★ stun resisted','#c9d4e4',19); }
   if(fx.mark){ t.mark=3; floater(t.x,fy(t,75),'◎ MARKED','#ff9ecf',23); }
   if(fx.debuff){ t.buffs=t.buffs.filter(b=>b.src!==skill.n); t.buffs.push({mod:fx.debuff,rounds:fx.rounds||2,src:skill.n});
    floater(t.x,fy(t,75),Object.entries(fx.debuff).map(([k,v])=>`${v} ${k.toUpperCase()}`).join(' '),'#c9a7e8',21); }
   if(fx.pull){shiftUnit(t,-fx.pull);floater(t.x,fy(t,75),'DRAGGED','#bfe3ff',22);}
   if(fx.push){shiftUnit(t,fx.push);floater(t.x,fy(t,75),'SHOVED','#bfe3ff',22);}
  }
  if(fx.healSelf&&dmg>0){ const a=healUnit(actor,fx.healSelf,actor);
   floater(actor.x,fy(actor,55),'+'+a+' HP','#9fe86a',24); }
  updateHUD(); await gsleep(300);
 }
 if(fx.moveSelf)shiftUnit(actor,fx.moveSelf);
 if(!hostile&&!fx.heal)clog(`${esc(actor.name)} uses ${skill.n}.`);
 // return from lunge
 if(actor.lunging){ const x0=actor.x,y0=actor.y; actor.lunging=false;
  await tween(380,e=>{const ov=e<.8?e:e+.06*Math.sin((e-.8)/.2*Math.PI);
   actor.x=x0+(actor.homeX-x0)*ov;
   actor.y=y0+(actor.homeY-y0)*e-Math.sin(e*Math.PI)*14;}); }
 actor.lean=0;
 updateHUD(); await gsleep(240);
 endTurn(); }
async function nextRound(){ const C=EXP.combat; if(!C)return;
 C.round++;
 allUnits().forEach(u=>{u.buffs=u.buffs.filter(b=>--b.rounds>0);
  if(u.mark>0)u.mark--; u.stunGuard=false;});
 if(EXP.torch<=0){C.heroes.forEach(u=>{if(!u.dead)applyStress(u,4);});
  narrate('Pitch black. The dark presses on every mind.',3600);}
 else if(EXP.torch<25)C.heroes.forEach(u=>{if(!u.dead)applyStress(u,2);});
 C.order=allUnits().filter(u=>!u.dead)
  .map(u=>({u,init:unitStats(u).spd+R(0,6)}))
  .sort((a,b)=>b.init-a.init).map(x=>x.u.uid);
 C.queue=[...C.order];
 showBanner('ROUND '+C.round,'',false,900);
 updateHUD(); await gsleep(450);
 advanceQueue(); }
async function advanceQueue(){ const C=EXP.combat; if(!C)return;
 if(checkCombatEnd())return;
 while(C.queue.length){ const id=C.queue.shift(),u=unitByUid(id);
  if(!u||u.dead)continue;
  C.activeUid=id; C.provUsed=false; C.selSkill=null; scene().selTargetUid=null;
  // step forward highlight
  layoutCombat();
  snapshotCombat([id,...C.queue]); save(); // reload resumes this exact turn
  updateHUD();
  // DoT ticks animate
  let died=false;
  for(const kind of ['bleed','blight']){ const d=u.dots[kind]; if(!d)continue;
   clog(`${esc(u.name)} suffers ${d.dmg} ${kind} damage.`);
   if(kind==='bleed'){SFX.hit();burst(u.x,cy(u),26,'255,70,55',170,.8,3.6);}
   else{SFX.cast();motes(u.x,cy(u),26,'150,230,100');}
   floater(u.x,fy(u,55),d.dmg+' '+(kind==='bleed'?'BLEED':'BLIGHT'),
    kind==='bleed'?'#ff6a5c':'#9fe86a',30);
   u.flash=1; u.recoil=(u.side==='hero'?-1:1)*12;
   await damageUnit(u,d.dmg,{dot:true,cause:'Claimed by '+kind+'.'});
   d.rounds--; if(d.rounds<=0)delete u.dots[kind];
   updateHUD(); await gsleep(680);
   if(checkCombatEnd())return;
   if(u.dead){died=true;break;} }
  if(died)continue;
  if(u.stun){ u.stun=false;u.stunGuard=true;
   floater(u.x,fy(u,60),'STUNNED','#ffe9a8',30); SFX.bell();
   clog(esc(u.name)+' is stunned and loses the turn.');
   updateHUD(); await gsleep(780); continue; }
  if(u.side==='hero'){
   const aff=AFFLICTIONS.find(a=>a.n===u.hero.affliction);
   if(aff&&Math.random()<aff.refuse){
    showBanner(u.name.toUpperCase()+' REFUSES','“'+pick(aff.barks)+'”',true,1500);
    clog(`${esc(u.name)} (${aff.n}) refuses to act!`);
    if(aff.n==='Abusive')C.heroes.forEach(x=>{if(x!==u&&!x.dead)applyStress(x,4);});
    SFX.stress(); updateHUD(); await gsleep(1150); continue; }
   C.phase='player'; save();
   showBanner(u.name.toUpperCase()+'’S TURN',
    CLASSES[u.hero.cls].name+' · rank '+(rankOf(u)+1)+' · HP '+Math.max(0,Math.round(u.hp))+' · stress '+Math.round(u.hero.stress),false,1250);
   hint(scene().lastAction||'Choose a skill (1–5), then tap a glowing target');
   updateHUD(); return;
  } else {
   C.phase='anim'; updateHUD(); await gsleep(280);
   enemyAct(u); return; } }
 nextRound(); }
async function endTurn(){ const C=EXP.combat; if(!C)return;
 C.activeUid=null; C.phase='anim'; C.threat=null; updateHUD();
 await flushResolves(); if(!EXP.combat)return;
 if(checkCombatEnd())return;
 advanceQueue(); }
async function enemyAct(u){ const C=EXP.combat; if(!C||u.dead){endTurn();return;}
 const skill=nextSkillOf(u);
 if(!skill){ shiftUnit(u,-1);
  floater(u.x,fy(u,50),'scrabbles forward','#bfe3ff',21);
  clog(esc(u.name)+' scrabbles forward, out of position.');
  updateHUD(); setTimeout(endTurn,620/scene().speed); return; }
 // telegraph: name the kind of threat before it lands
 const intent=intentOf(u); u._intent=intent; // cached for the render loop (it must not call intentOf mid-action)
 // the target is chosen BEFORE the lean (same RNG draws, same order) so the
 // stage can mark who is threatened while the enemy winds up
 let targets=validTargets(u,skill);
 if(skill.to!=='allA'&&skill.to!=='allE'&&targets.length>1){
  targets.sort((a,b)=>((+(b.mark>0))-(+(a.mark>0)))||(a.hp-b.hp));
  targets=[Math.random()<.65?targets[0]:pick(targets)]; }
 C.threat=targets.filter(t=>t.side==='hero').map(t=>t.uid);
 if(!PORTRAIT)floater(u.x,fy(u,86),intent.label,intent.col,23); // phones: the plate chip + threat ring carry it
 u.lean=PORTRAIT?0:.05; updateHUD(); await gsleep(360); u.lean=0;
 if(u.dead||!EXP.combat){ C.threat=null; return; }
 u.nextSkill=null; executeSkill(u,skill,targets); }
function checkCombatEnd(){ const C=EXP.combat; if(!C)return true;
 if(C.enemies.filter(u=>!u.dead).length===0){combatVictory();return true;}
 if(C.heroes.filter(u=>!u.dead).length===0){combatWipe();return true;}
 return false; }
async function combatVictory(){ const C=EXP.combat,s=scene(); setDroneIntensity(false);
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 const room=EXP.map.rooms[C.roomId]; room.cleared=true;
 syncHeroesFromCombat();
 showBanner('VICTORY','The room is yours. For now.',false,2100);
 narrate(pickNarr('victory'),4200); SFX.bell(); s.celebrate=1.8;
 C.heroes.forEach(u=>motes(u.x,cy(u),22,'255,220,150'));
 partyHeroes().forEach(h=>h.stress=Math.max(0,h.stress-2));
 updateHUD(); await gsleep(1150);
 let msg=gainLoot('loot');
 if(Math.random()<.4){await gsleep(420);msg+=' '+gainLoot('heirloom');}
 if(Math.random()<.3){await gsleep(420);msg+=' '+gainLoot('trinket');}
 if(mission().objective==='gather'&&Math.random()<.5){EXP.relics++;
  floater(objectX(),objTopY(16),'Relic '+EXP.relics+'/'+mission().need,'#7fd4c9',28);
  msg+=' A relic pried from cold fingers.';}
 clog('Victory. Spoils: '+msg);
 await gsleep(1050);
 const wasBoss=room.type==='boss';
 EXP.combat=null; EXP.combatState=null; s.partyOff=-120; s.partyOffT=s.partyOff; s.doorOff=0; s.facing=1; s.transit=null; s.corridorA=0;s.bgDip=0;
 save(); s.busy=true; updateHUD(); await walkIn(); s.busy=false; updateHUD();
 if(wasBoss){EXP.objectiveDone=true;finishExpedition(true);return;}
 checkObjective();
 if(!EXP.objectiveDone)hint('Tap a door to walk on'); }
async function combatWipe(){ const C=EXP.combat,s=scene(); setDroneIntensity(false);
 if(!C||C.ending)return; C.ending=true; C.phase='anim'; hint('');
 showBanner('THE PARTY IS LOST','',true,2600); SFX.death();
 await tween(1600,e=>{s.dark=e*.88;});
 EXP.combat=null; EXP.combatState=null; s.dark=0;
 finishExpedition(false); }
