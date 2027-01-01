/* The Hollow Estate · js/scene-skillbar.js
   Expedition dock: action bar, combat skill cards and target/retreat preview.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Odds of a curio choice in words: [reward, harm]. A quirk is as often a flaw as a gift (resolveCurio): half of it counts on each side. */
function curioOdds(table){ const odd=table.filter(o=>o[0]==='quirk').reduce((a,o)=>a+o[1]/2,0),good=['loot','lootSmall','heirloom','trinket','heal','stressHeal'];
 const gp=table.filter(o=>good.includes(o[0])).reduce((a,o)=>a+o[1],odd);
 const bp=table.filter(o=>['trap','hurt','stress','disease'].includes(o[0])).reduce((a,o)=>a+o[1],odd);
 const word=p=>p>=.95?Tx('certain'):p>=.7?Tx('likely'):p>=.45?Tx('even odds'):p>=.2?Tx('possible'):p>0?Tx('unlikely'):Tx('none');
 return [word(gp),word(bp)]; }
/** One curio choice as a card: the medallion shows what you reach in with, the two lines what it may bring. */
function curioCard(o){ const [gp,bp]=curioOdds(o.table),fire=o.table[0][0]==='beacon';
 const [good,bad]=fire?beaconWords(o.a1==='true'):[Tx('Reward {gp}',{gp}),Tx('Harm {bp}',{bp})];
 return actCard({...o,cls:'curio-btn '+(o.cls||''),title:`${good} · ${bad}`,
  sub:`<span class="od-good">${good}</span><span class="${fire?o.a1==='true'?'od-good':'od-bad':bp===Tx('none')?'od-good':'od-bad'}">${bad}</span>`}); }
/** A weather cross is no gamble: it always catches, and the choice is who pays for the fire (lightBeacon). */
function beaconWords(oil){ return [Tx('Lights the beacon'),oil?Tx('Lantern keeps its light')
 :beaconPrice()>0?Tx('Lantern −{n} light',{n:beaconPrice()}):Tx('The lantern is out')]; }
const _htmlLast=new WeakMap();
/** Write a piece of the HUD only when it really changes: no parsing and no new layout for nothing, and the rise-in of new buttons
 *  plays once per set, never on a HUD tick. */
function setHTML(el,html){ if(_htmlLast.get(el)===html)return; _htmlLast.set(el,html); el.innerHTML=html; }
/** Fight actions as pouches on the belt (the same belt as the walking dock). At the end of the line Back / Fwd is dim and says why. */
function combatBelt(u,C){ const rank=rankOf(u),items=combatProvs(u,C);
 const p=(art,act,name,title,o={})=>pouchBtn({act,a1:o.a1,title,aria:`${name}${o.n?
   ', '+Tx('{o} left',{o:o.n}):''}. ${title}`,cls:o.cls,attrs:o.attrs||'',art,n:o.n,name});
 const move=(k,dir,name,end,tip,why)=>p(barIcon(k),'moveActive',name,end?why:tip,{a1:dir,cls:end?'off':'',attrs:end?'aria-disabled="true"':''});
 return `<div class="belt fight-belt" data-items="${items.length}" role="group" aria-label="${Tx('Actions')}">${move('back',1,
   Tx('Back'),rank>=C.heroes.length-1,Tx('Move one rank back (uses the turn)'),Tx('Already at the back of the line'))}${move('fwd',-1,
   Tx('Fwd'),rank===0,Tx('Move one rank forward (uses the turn)'),Tx('Already at the front of the line'))}${p(barIcon('pass'),'passTurn',
   Tx('Pass'),Tx('Hold position, −3 stress'))}${p(barIcon('flee'),'askFlee',
   Tx('Flee'),fleeTip(),isBossFight()?{cls:'flee off',attrs:'aria-disabled="true"'}:{cls:'flee'})}${items.map(([k,name,tip])=>p(provIcon(k),'combatProv',name,
   Tx('{tip}. Does not end the turn; one item per turn',{tip}),{a1:k,cls:'prov',n:EXP.prov[k]})).join('')}</div>`; }
/** What the party can do in this room or at this camp, as choice cards. */
function roomCards(room){ const ext=isExterior(),open=!room.cleared,out=[];
 const go=(art,label,sub)=>out.push(actCard({art,main:true,act:'approachObject',label,sub}));
 if(extAtCamp()){ const gl=restLightGain();
  out.push(actCard({art:'fire',act:'restAtCamp',disabled:room.rested,
   label:room.rested?Tx('Rested'):Tx('Rest by the fire'),
   sub:room.rested?Tx('done at this camp'):`${Tx('heal')} · ${Tx('calm')}${gl>0?` · ${Tx('+{gl} light',{gl})}`:''}`,
   title:Tx('Once per camp: heal and calm the party, and bring the light up a little (to at least {restTorchFloor}, still Dim)',
    {restTorchFloor:TUNE.exterior.restTorchFloor})})); }
 if(open&&room.type==='person')out.push(actCard({art:'traveller',main:true,act:'speakPerson',label:Tx('Speak'),sub:PEOPLE[room.who].n}));
 if(open&&room.type==='curio')go('search',Tx('Investigate'),esc(findCurio(room.curio).n));
 if(open&&room.type==='treasure')go('chest',ext?Tx('Loot the stash'):
   Tx('Loot the {strong}',{strong:place().strong}),ext?Tx('snowbound'):place().loot);
 if(open&&room.type==='rest')go('fire',ext?Tx('Rest at the lean-to'):Tx('Rest here'),ext?Tx('heals a little, gives no light'):Tx('once'));
 if(open&&(room.type==='battle'||room.type==='boss'))out.push(actCard({art:'swords',main:true,act:'enterRoomCombat',
  label:room.type==='boss'?Tx('Face {x}',{x:(mission().foeShort||place().bossFace)}):Tx('Face them')}));
 if(EXP.objectiveDone)out.push(actCard({art:'coach',main:true,act:'finishExpedition',a1:'true',label:Tx('Return in triumph'),sub:
   Tx('objective done')}));
 const home=rideHomeCard(room); if(home)out.push(home);
 return out; }
function renderActionBar(){ const bar=$('#action-bar'); if(!bar||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(s.ended){setHTML(bar,'');return;}
 if(replaying()){ setHTML(bar,replayBarHTML()); syncMid(); return; }
 if(C){ const u=activeUnit();
  if(C.phase==='player'&&u&&u.side==='hero'){
   setHTML(bar,combatBelt(u,C));
  } else setHTML(bar,'');
  syncMid(); return; }
 if(s.busy){setHTML(bar,'');syncMid();return;} // walking/animating: no stale room actions linger
 // exploration actions
 let h='';
 if(blockHere())h=blockCards();
 else if(s.curioChoice){
  const curio=(isExterior()&&EXP.roadLeg&&EXP.roadLeg.curioName)?findCurio(EXP.roadLeg.curioName):findCurio(room.curio);
  const n=curio.item?EXP.prov[curio.item]||0:0;
  h=curioCard({art:'hand',act:'resolveCurio',a1:'false',label:Tx('Bare-handed'),table:curio.bare,disabled:beaconDead(curio),
    cls:curio.item?'':'curio-wide'})
   +(curio.item?curioCard({art:curio.item,act:'resolveCurio',a1:'true',label:curio.itemLabel,n,disabled:n<=0,
    table:curio.withItem||curio.bare}):'')
   +uiBtn({act:'leaveCurio',flat:true,cls:'dock-leave',label:Tx('Leave it be')});
 } else if(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj){ // mid-road no supply works: no belt
  h=actCard({art:'search',main:true,act:'approachObject',label:Tx('Investigate'),sub:esc(findCurio(s.extRoadObj.name).n)})
   +actCard({art:'sign',act:'leaveCurio',label:Tx('Continue'),sub:Tx('pass it by')});
 } else { const cards=roomCards(room);
  h=supplyBelt(room)+cards.join('');
  wayGuard(room,h.includes('goWay')); // on a phone the cards (what to do here) stand above the belt, which never moves
 }
 setHTML(bar,h); syncMid(); }
function skillDisabledReason(u,skill){ const rank=rankOf(u)+1;
 if(!skill.from.includes(rank))return Tx('{who} is in rank {rank}; {skill} needs rank {x}. Move or pick another skill.',{...unitT(u),rank,skill:skill.n,x:listOr(skill.from)});
 const rest=restLeft(u,skill); 
 if(rest)return Txn(rest,'{skill} is resting: ready next round.','{skill} is resting: ready in {n} rounds.',{skill:skill.n});
 if(usesLeft(u,skill)===0)return Tx('{skill} is spent for this fight.',{skill:skill.n});
 if(!validTargets(u,skill).length)return Tx('No valid target in rank {x} right now.',{x:Array.isArray(skill.to)?skill.to.join('/'):skill.to});
 return ''; }
/** One card of the skill bar. A limit is always in sight: the uses left (2×), a number in the medallion while the skill rests. The
    card pulses (in step with itself when the bar is drawn again) while a foe in reach would answer its combo. */
function skillCardHTML(u,sk,i,sel){ const reason=skillDisabledReason(u,sk),st=unitStats(u),role=skillRole(sk);
 const rest=restLeft(u,sk),left=usesLeft(u,sk),sp=!!u.hero&&isSpecial(u.hero.cls,sk);
 const d=skillDmg(sk,st),many=sk.to==='allE'?`${Tx('All')} `:sk.sweep?`${Tx('Each')} `:'';
 const tags=[...(d?[`${many}${d[0]}–${d[1]}`]:[]),...skillTags(sk,st)];
 const hot=!reason&&skillRole(sk)!=='sup'&&validTargets(u,sk).some(t=>comboHot(sk,t));
 const line=rest?Txn(rest,'Ready next round','Ready in {n} rounds'):left===0?Tx('Spent this fight'):tags.slice(0,2).join(' · ');
 const uses=left?`<span class="sk-uses" title="${limitText(sk)}">${left}×</span>`:'';
 const cls=[`role-${role}`,sel&&'sel',reason&&'dis',rest&&'rest',hot&&'hot',sp&&'special'].filter(Boolean).join(' ');
 return `<button class="btn-flat skill-card ${cls}"${hot?` style="--beat:-${Math.round(performance.now()%2400)}ms"`:''}
    data-act="selectSkill" data-a1="${i}"
    title="${esc([...(sp?[specialSay(u.hero.cls)]:[]),sk.desc,...skillFacts(sk,st)].join(' · ').replace(/<[^>]*>/g,''))}${
     reason?' — '+esc(reason):''}">
   <span class="sk-med">${rest?`<b>${rest}</b>`:sp?emblem(u.hero.cls):barIcon(role)}</span><span class="sk-key">${i+1}</span>
   <span class="sk-name">${sk.n}</span>
   <span class="sk-tags">${line}</span>
   <span class="sk-ranks">${skillRanksHTML(sk,rankOf(u)+1)}${uses}</span>
  </button>`; }
function renderSkillBar(){ const bar=$('#skill-bar'); if(!bar||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null;
 if(!C){setHTML(bar,'');bar.onpointerover=bar.onpointerleave=null;return;}
 C.hoverSkill=null; // the bar is rebuilt below; hover is re-read from the pointer
 if(C.phase!=='player'||!u||u.side!=='hero'||replaying()){
  bar.onpointerover=bar.onpointerleave=null;
  setHTML(bar,'');
  return; }
 const sl=bar.dataset.u===u.uid?bar.scrollLeft:0; bar.dataset.u=u.uid;
 const sks=skillsOf(u);
 bar.style.setProperty('--n',String(sks.length));
 bar.dataset.n=String(sks.length);
 setHTML(bar,sks.map((sk,i)=>skillCardHTML(u,sk,i,C.selSkill===i)).join(''));
 if(sl)bar.scrollLeft=sl;
 const sel=bar.querySelector('.sel');
 if(sel&&bar.scrollWidth>bar.clientWidth+2){ const l=sel.offsetLeft-bar.offsetLeft,r=l+sel.offsetWidth;
  if(l<bar.scrollLeft+4||r>bar.scrollLeft+bar.clientWidth-4)
   bar.scrollTo({left:clamp(l-(bar.clientWidth-sel.offsetWidth)/2,0,bar.scrollWidth),behavior:reducedMotion()?'auto':'smooth'}); }
 /* hover preview (mouse only): highlight valid targets and show a lightweight summary in #preview */
 bar.onpointerover=e=>{ const C2=EXP&&EXP.combat; if(!C2||e.pointerType!=='mouse')return;
  const b=e.target.closest&&e.target.closest('.skill-card:not(.dis)');
  const next=b?+b.dataset.a1:null;
  if(C2.hoverSkill!==next){ C2.hoverSkill=next; if(C2.selSkill==null)renderPreview(); } };
 bar.onpointerleave=()=>{ const C2=EXP&&EXP.combat; if(!C2||C2.hoverSkill==null)return;
  C2.hoverSkill=null; if(C2.selSkill==null)renderPreview(); }; }
/** All rules of a skill in one line; against a target the chances are the true ones. */
const fxText=(u,sk,t)=>skillFacts(sk,unitStats(u),t).join(' · ');
/* The preview strip docks above the skill bar and never covers combatants;
   while it is up, the action bar steps aside. */
function syncMid(){ const pv=$('#preview'),ab=$('#action-bar'); if(!pv)return;
 pv.classList.toggle('on',!!pv.innerHTML); ab.classList.toggle('on',!pv.innerHTML&&!!ab.innerHTML); msgSync(); }
function setPreview(html){ const pv=$('#preview'); if(!pv)return;
 pv.innerHTML=html; syncMid(); }
function targetPreview(actor,skill,t){ const fx=skill.fx||{},ast=unitStats(actor);
 if(skill.mult>0&&t.side!==actor.side){ const tst=unitStats(t);
  const m=skill.mult*(1+ast.dmgPct/100)*comboMult(skill,t)*(t.mark>0?TUNE.combat.markMult:1)*(1-tst.prot/100);
  const lo=Math.max(1,Math.round(ast.dmg[0]*m)),hi=Math.max(lo,Math.round(ast.dmg[1]*m));
  const acc=clamp(skill.acc+ast.acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax);
  return {dmg:[lo,hi],acc,crit:t.open&&actor.side==='hero'?100:skill.crit+ast.crit,
   text:`${Tx('{lo}–{hi} damage (avg {x})',{lo,hi,x:Math.round((lo+hi)/2)})} · ${Tx('{hitMax}% hit',{hitMax:acc})}`}; }
 if(fx.heal||fx.healP)return {text:boonFacts(skill,ast,t)[0]};
 return {text:''}; }
/** Mouse hover, keyboard selection and confirmation share the same visible target. */
function previewTarget(targets){ const s=scene();
 return targets.find(t=>t.uid===s.hoverUid)||targets.find(t=>t.uid===s.selTargetUid)||targets[0]; }
/** "Retreat?" in the dock: what it keeps and costs, beside the two answers (the same foot as every window that asks something). */
function retreatAsk(){ const X=TUNE.exterior,out=isExterior(),all=EXP.gold,keep=out?Math.round(all*X.retreatGoldKeep):all,g=n=>`<b>${gFmt(n)}</b>`;
 const kept=!all?'':keep<all?Tx('Keep {keep} of {all}',{keep:g(keep),all:gFmt(all)}):Tx('Keep {keep}',{keep:g(keep)});
 const lost=out?(EXP.wager?Tx('Wager lost'):''):EXP.objectiveDone?Tx('Reward lost'):Tx('Quest lost');
 const stress=Tx('+{retreatStress} stress',{retreatStress:stressRoad(TUNE.expedition.retreatStress)});
 const l1=kept||lost||Tx('Nothing gathered yet'),l2=[kept&&lost,stress].filter(Boolean).join(' · ');
 const fl=keep<all&&provState(EXP.map.rooms[EXP.room]).flare;
 const flare=fl&&!fl.off?`<span class="gold">${Tx('A Signal Flare keeps all {all}',{all:gFmt(all)})}</span>`:'';
 return uiFoot([{label:Tx('Stay'),act:'cancelRetreat'},{label:Tx('Retreat'),act:'confirmRetreat',tone:'primary'}],
  {info:`<span>${l1}</span><span>${l2}</span>${flare}`}); }
/** Whom the chosen skill is aimed at and what it does there. On a phone only what the plate above the foe does not say already:
 *  no HP, the foe by the short name of its plate, no crit beside a blow that kills anyway. */
function aimLine(u,sk,t,whom){ const tp=targetPreview(u,sk,t),short=PORTRAIT||SHORT,foe=t.side!=='hero',D=foe&&!t.dd&&tp.dmg;
 const kill=D?(D[0]>=t.hp?Tx('kills if it hits'):D[1]>=t.hp?Tx('may kill'):''):'';
 const nm=!short?t.name:foe?plateName(t.name,clamp(L.spacing-8,56,112),t.side).label:t.name.split(' ')[0];
 const parts=[whom?`<b>${whom}</b>`:'',`<b>${esc(nm)}</b>`];
 if(!short||!foe)parts.push(Tx('HP <b>{x}{x2}</b>',{x:Math.max(0,Math.round(t.hp)),x2:short?'':'/'+t.maxHp}));
 if(short&&tp.dmg)parts.push(`<b>${Tx('{x} damage',{x:tp.dmg[0]+'–'+tp.dmg[1]})}</b>`,`<b>${Tx('{hitMax}% hit',{hitMax:tp.acc})}</b>`);
 else if(tp.text)parts.push(`<b>${tp.text}</b>`);
 if(tp.crit!=null&&!(short&&D&&D[0]>=t.hp))parts.push(Tx('crit <b>{crit}%</b>',{crit:tp.crit}));
 if(kill)parts.push(`<span class="pv-kill">${kill}</span>`);
 return `<span class="pv-line">→ ${parts.filter(Boolean).join(' · ')}</span>`; }
/** The two lines of an aimed skill are read whole: where they do not fit the strip (a narrow phone, large text), their type gets
 *  smaller step by step, down to 9 px. Side by side, the first leaves the second its share. */
function fitPreview(){ const pv=$('#preview'),[line]=/** @type {HTMLElement[]} */([...pv.querySelectorAll('.pv-line:not(.pv-rules)')]),
  [rules]=/** @type {HTMLElement[]} */([...pv.querySelectorAll('.pv-rules')]);
 const fit=(el,tight)=>{ let f=parseFloat(getComputedStyle(el).fontSize);
  while(tight(f)&&f>9){ f=Math.max(9,f-.5); el.style.fontSize=f+'px'; } };
 if(line)fit(line,()=>line.scrollWidth>line.clientWidth+1||SHORT&&line.offsetWidth>pv.clientWidth*.52);
 if(!rules||getComputedStyle(rules).whiteSpace==='nowrap')return;
 const under=line&&rules.offsetTop>line.offsetTop+4?line.offsetHeight:0,room=pv.clientHeight-under-2;
 fit(rules,f=>{ rules.style.webkitLineClamp=String(Math.max(1,Math.floor(room/(f*1.16))));
  return rules.scrollHeight>rules.clientHeight+2; }); }
function renderPreview(){ const pv=$('#preview'); if(!pv||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null,s=scene();
 pv.classList.toggle('retreat',!!s.retreatConfirm);
 if(s.retreatConfirm){ setPreview(retreatAsk()); return; }
 if(!C||C.phase!=='player'||!u){pv.classList.remove('hover-pv');setPreview('');return;}
 if(C.selSkill==null){
  const hsk=C.hoverSkill!=null?skillsOf(u)[C.hoverSkill]:null;
  if(!hsk){pv.classList.remove('hover-pv');setPreview('');return;}
  pv.classList.add('hover-pv');
  const st=unitStats(u),d=skillDmg(hsk,st);
  const stat=d?`<b>${Tx('{x} damage',{x:d[0]+'–'+d[1]})}</b> · ${Tx('{x} accuracy',{x:hsk.acc+st.acc})} · ${
    Tx('{x}% crit',{x:hsk.crit+st.crit})}`:'';
  const desc=fxText(u,hsk)||esc(hsk.desc||'');
  setPreview(`<span class="pv-name">${hsk.n}</span><span class="pv-line">${stat}${stat&&desc?' · ':''}<span class="pv-desc">${desc}</span></span>`);
  return; }
 pv.classList.remove('hover-pv');
 const sk=skillsOf(u)[C.selSkill],targets=validTargets(u,sk);
 const hover=previewTarget(targets);
 const many=hitsMany(sk),instant=sk.to==='self'||many;
 const whom=!many?'':sk.to==='allA'?Tx('Whole party'):sk.to==='allE'?Tx('All foes'):Tx('All in reach');
 const line=hover&&sk.to!=='self'?aimLine(u,sk,hover,whom):'';
 const said=line&&hover?targetPreview(u,sk,hover).text:''; // the heal stands beside the name already
 const rules=skillFacts(sk,unitStats(u),hover).filter(f=>f!==said).join(' · ')||esc(sk.desc||'');
 const long=rules.replace(/<[^>]*>/g,'').length>84;
 setPreview(`<span class="pv-name">${sk.n}</span>${line}<span class="pv-line pv-rules ${long?'long':''}">${rules}</span>
  ${instant?uiBtn({label:Tx('Use'),act:'confirmSkill',flat:true,tone:'primary'})
   :uiBtn({label:Tx('Cancel'),act:'cancelTargeting'})}`); fitPreview(); }
function cancelTargeting(){ const C=EXP.combat; if(!C)return;
 C.selSkill=null; scene().selTargetUid=null; SFX.click(); updateHUD(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({cancelTargeting, setPreview});
