/* The Hollow Estate — Ještěd · js/scene-skillbar.js
   Expedition dock: action bar, combat skill cards and target/retreat preview.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Odds of a curio choice in words: [reward, harm]. */
function curioOdds(table){ const good=['loot','lootSmall','heirloom','trinket','heal','stressHeal'];
 const gp=table.filter(o=>good.includes(o[0])).reduce((a,o)=>a+o[1],0);
 const bp=table.filter(o=>['trap','hurt','stress','disease'].includes(o[0])).reduce((a,o)=>a+o[1],0);
 const word=p=>p>=.95?'certain':p>=.7?'likely':p>=.45?'even odds':p>=.2?'possible':'unlikely';
 return [word(gp),word(bp)]; }
/** One curio choice as a card: the medallion shows what you reach in with, the two lines what it may bring. */
function curioCard(o){ const [gp,bp]=curioOdds(o.table);
 return actCard({...o,cls:'curio-btn '+(o.cls||''),title:`reward ${gp} · harm ${bp}`,
  sub:`<span class="od-good">Reward ${gp}</span><span class="od-bad">Harm ${bp}</span>`}); }
const _abLast=new WeakMap();
/** Replace the action bar only when its buttons really change: their rise-in then plays once per new set, never on a HUD tick. */
function setActionBar(bar,html){ if(_abLast.get(bar)===html)return; _abLast.set(bar,html); bar.innerHTML=html; }
/** Fight actions as pouches on the belt (the same belt as the walking dock). At the end of the line Back / Fwd is dim and says why. */
function combatBelt(u,C){ const rank=rankOf(u),items=combatProvs(u,C);
 const p=(icon,act,name,title,o={})=>uiBtn({act,a1:o.a1,title,aria:`${name}${o.n?`, ${o.n} left`:''}. ${title}`,cls:'pouch '+(o.cls||''),
  attrs:o.attrs||'',label:`${icon}<span class="pouch-l">${name}</span>`});
 const move=(k,dir,name,end,tip,why)=>p(barIcon(k),'moveActive',name,end?why:tip,{a1:dir,cls:end?'off':'',attrs:end?'aria-disabled="true"':''});
 return `<div class="belt fight-belt" data-items="${items.length}" role="group" aria-label="Actions">${
  move('back',1,'Back',rank>=C.heroes.length-1,'Move one rank back (uses the turn)','Already at the back of the line')}${
  move('fwd',-1,'Fwd',rank===0,'Move one rank forward (uses the turn)','Already at the front of the line')}${
  p(barIcon('pass'),'passTurn','Pass','Hold position, −3 stress')}${
  p(barIcon('flee'),'askFlee','Flee',fleeTip(),isBossFight()?{cls:'flee off',attrs:'aria-disabled="true"'}:{cls:'flee'})}${
  items.map(([k,name,tip])=>p(`${provIcon(k)}<b class="dock-n">${EXP.prov[k]}</b>`,'combatProv',name,
   `${tip}. Does not end the turn; one item per turn`,{a1:k,cls:'prov',n:EXP.prov[k]})).join('')}</div>`; }
/** What the party can do in this room or at this camp, as choice cards. */
function roomCards(room){ const ext=isExterior(),open=!room.cleared,out=[];
 const go=(art,label,sub)=>out.push(actCard({art,main:true,act:'approachObject',label,sub}));
 if(extAtCamp()){ const gl=restLightGain();
  out.push(actCard({art:'fire',act:'restAtCamp',disabled:room.rested,label:room.rested?'Rested':'Rest by the Fire',
   sub:room.rested?'done at this camp':'heal · calm · '+(gl>0?'+'+gl+' light':'lantern full'),
   title:`Once per camp: heal and calm the party, and relight the lantern (at least ${TUNE.exterior.restTorchFloor} light)`})); }
 if(open&&room.type==='curio')go('search','Investigate',esc(findCurio(room.curio).n));
 if(open&&room.type==='treasure')go('chest',ext?'Loot the Strongbox':'Loot the '+place().strong,ext?'snowbound':place().loot);
 if(open&&room.type==='rest')go('fire',ext?'Rest at Lean-To':'Rest Here','once');
 if(open&&(room.type==='battle'||room.type==='boss'))out.push(actCard({art:'swords',main:true,act:'enterRoomCombat',
  label:room.type==='boss'?'Face '+(mission().foeShort||place().bossFace):'Face Them'}));
 if(EXP.objectiveDone)out.push(actCard({art:'coach',main:true,act:'finishExpedition',a1:'true',label:'Return in Triumph',sub:'objective done'}));
 const home=rideHomeCard(room); if(home)out.push(home);
 return out; }
function renderActionBar(){ const bar=$('#action-bar'); if(!bar||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(s.ended){setActionBar(bar,'');return;}
 if(C){ const u=activeUnit();
  if(C.phase==='player'&&u&&u.side==='hero'){
   setActionBar(bar,combatBelt(u,C));
  } else setActionBar(bar,'');
  syncMid(); return; }
 if(s.busy){setActionBar(bar,'');syncMid();return;} // walking/animating: no stale room actions linger
 // exploration actions
 let h='';
 if(s.curioChoice){ const curio=(isExterior()&&EXP.roadLeg&&EXP.roadLeg.curioName)?findCurio(EXP.roadLeg.curioName):findCurio(room.curio);
  const n=curio.item?EXP.prov[curio.item]||0:0;
  h=curioCard({art:'hand',act:'resolveCurio',a1:'false',label:'Bare-handed',table:curio.bare,cls:curio.item?'':'curio-wide'})
   +(curio.item?curioCard({art:curio.item,act:'resolveCurio',a1:'true',label:curio.itemLabel,n,disabled:n<=0,
    table:curio.withItem||curio.bare}):'')
   +uiBtn({act:'leaveCurio',tone:'quiet',cls:'dock-leave',label:'Leave it be'});
 } else if(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj){ // mid-road no supply works: no belt
  h=actCard({art:'search',main:true,act:'approachObject',label:'Investigate',sub:esc(findCurio(s.extRoadObj.name).n)})
   +actCard({art:'sign',act:'leaveCurio',label:'Continue',sub:'pass it by'});
 } else { const cards=roomCards(room);
  h=supplyBelt(room)+cards.join('');
  bar.dataset.cards=String(cards.length); // two cards on a phone: they take the upper row, the belt the lower
 }
 setActionBar(bar,h); syncMid(); }
/** The items that would help this hero right now, as [key, name, effect]; one per turn. The rest is only listed, behind the Bag.
 *  Antivenom also heals a little, so it stands in for a bandage when none is left. Oil feeds the lantern anywhere (TUNE.torch.oilOnRoad). */
function combatProvs(u,C){ if(C.provUsed)return [];
 const P=EXP.prov,hurt=u.hp<u.maxHp,out=[];
 if(P.bandage>0&&(hurt||u.dots.bleed))out.push(['bandage','Bandage','Heals a little and cures bleeding']);
 if(P.antivenom>0&&(u.dots.blight||(hurt&&!(P.bandage>0))))out.push(['antivenom','Antivenom','Heals a little and cures blight']);
 if(P.oil>0&&(!isExterior()||TUNE.torch.oilOnRoad)&&EXP.torch<100)out.push(['oil','Oil','Restores '+Math.min(TUNE.torch.oilGain,100-Math.round(EXP.torch))+' light']);
 return out; }
function pips(ranks,total=4,reverse=false,activeRank=0){ let s='';
 for(let step=0;step<total;step++){ const i=reverse?total-step:step+1;
  const on=ranks.includes(i),cur=i===activeRank;
  if(on)s+=cur?'<span class="pip-cur">●</span>':'●';
  else s+=`<span class="off${cur?' pip-cur':''}">○</span>`; }
 return s; }
/** A heal roll as the healer will really give it (training and trinkets raise it, see healUnit). */
const healShown=(v,ast)=>Math.round(v*(1+ast.healPct/100));
/* Derive compact stat/effect tags and role accent from a skill definition. */
function skillCardMeta(u,sk){ const fx=sk.fx||{},ast=unitStats(u),tags=[];
 const isSup=sk.to==='ally'||sk.to==='self'||sk.to==='allA';
 if(sk.mult>0){ const m=sk.mult*(1+ast.dmgPct/100);
  const lo=Math.max(1,Math.round(ast.dmg[0]*m)),hi=Math.max(lo,Math.round(ast.dmg[1]*m));
  tags.push((sk.to==='allE'?'All ':'')+`${lo}–${hi}`); }
 if(fx.heal)tags.push(`Heal ${healShown(fx.heal[0],ast)}–${healShown(fx.heal[1],ast)}`);
 if(fx.stressHeal)tags.push(`${sk.to==='allA'?'Party ':''}−${fx.stressHeal} Str`);
 if(fx.stun)tags.push(`Stun ${fx.stun}%`);
 if(fx.mark)tags.push('Mark');
 if(fx.pull)tags.push(`Pull ${fx.pull}`);
 if(fx.push)tags.push(`Push ${fx.push}`);
 if(fx.bleed)tags.push('Bleed');
 if(fx.blight)tags.push('Blight');
 if(fx.buff){ const ks=Object.keys(fx.buff).map(k=>k.toUpperCase()).slice(0,2).join('/');
  tags.push(`+${ks}`); }
 if(fx.debuff){ const ks=Object.keys(fx.debuff).map(k=>k.toUpperCase()).slice(0,2).join('/');
  tags.push(`−${ks}`); }
 if(fx.moveSelf)tags.push(fx.moveSelf<0?`Fwd ${-fx.moveSelf}`:`Back ${fx.moveSelf}`);
 const isCtl=!isSup&&!!(fx.stun||fx.mark||fx.pull||fx.push||fx.debuff||!(sk.mult>0));
 const role=isSup?'sup':isCtl?'ctl':'atk';
 return {role,tags:tags.slice(0,2).join(' · ')}; }
function skillDisabledReason(u,skill){ const rank=rankOf(u)+1;
 if(!skill.from.includes(rank))return `${u.name} is in rank ${rank}; ${skill.n} needs rank ${skill.from.join(' or ')}. Move or pick another skill.`;
 if(!validTargets(u,skill).length)return `No valid target in rank ${Array.isArray(skill.to)?skill.to.join('/'):skill.to} right now.`;
 return ''; }
function renderSkillBar(){ const bar=$('#skill-bar'); if(!bar||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null;
 if(!C){bar.innerHTML='';bar.onpointerover=bar.onpointerleave=null;return;}
 C.hoverSkill=null; // the bar is rebuilt below; hover is re-read from the pointer
 if(C.phase!=='player'||!u||u.side!=='hero'){
  bar.onpointerover=bar.onpointerleave=null;
  const it=u&&u.side==='enemy'&&!u.stun?intentVeil(u._intent):null;
  const head=u?esc(u.name)+(it?' — '+esc(it.label)+(it.tgt?(it.tgt==='all'?' · all ranks':' → rank '+it.tgt):''):' acts…'):isExterior()?'The road holds its breath…':place().stirs;
  const hc=it?it.col:u&&u.side==='enemy'?'#ffab9e':'#ffe9b8';
  bar.innerHTML=`<div class="turn-status" title="Tap to hurry"><span class="ts-head"
   style="color:${hc}">${head}</span><span class="ts-log">${scene().lastAction||''}</span></div>`;
  return; }
 const sl=bar.dataset.u===u.uid?bar.scrollLeft:0; bar.dataset.u=u.uid;
 const myRank=rankOf(u)+1,revFrom=true,sks=skillsOf(u);
 bar.style.setProperty('--n',String(sks.length));
 bar.innerHTML=sks.map((sk,i)=>{ const reason=skillDisabledReason(u,sk);
  const meta=skillCardMeta(u,sk);
  const toPips=Array.isArray(sk.to)?pips(sk.to):(sk.to==='self'?'SELF':sk.to==='ally'?'ALLY':sk.to==='allE'?'ALL':'PARTY');
  return `<button class="skill-card role-${meta.role} ${C.selSkill===i?'sel':''} ${reason?'dis':''}" data-act="selectSkill" data-a1="${i}"
    title="${esc(sk.desc||sk.n)}${reason?' — '+esc(reason):''}">
   <span class="sk-med">${barIcon(meta.role)}</span><span class="sk-key">${i+1}</span>
   <span class="sk-name">${sk.n}</span>
   <span class="sk-tags">${meta.tags}</span>
   <span class="sk-pips">${pips(sk.from,4,revFrom,myRank)} › ${toPips}${reason?' ⚠':''}</span>
  </button>`;}).join('');
 bar.scrollLeft=sl;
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
function fxText(sk,t){ const fx=sk.fx||{},parts=[];
 const tst=t?unitStats(t):null;
 if(fx.bleed)parts.push(`${clamp(fx.bleed[2]-(tst?tst.bleedRes:30)+30,0,100)}% bleed ${fx.bleed[0]}×${fx.bleed[1]}`);
 if(fx.blight)parts.push(`${clamp(fx.blight[2]-(tst?tst.blightRes:30)+30,0,100)}% blight ${fx.blight[0]}×${fx.blight[1]}`);
 if(fx.stun)parts.push(t&&t.stunGuard?'stun blocked (guard)':`${fx.stun}% stun`);
 if(fx.mark)parts.push('marks target (+25% dmg taken)');
 if(fx.pull)parts.push(`pulls ${fx.pull} ranks forward`);
 if(fx.push)parts.push(`pushes ${fx.push} ranks back`);
 if(fx.heal)parts.push(`heals ${fx.heal[0]}–${fx.heal[1]}`);
 if(fx.stressHeal)parts.push(`−${fx.stressHeal} stress`);
 if(fx.buff)parts.push('buffs '+Object.entries(fx.buff).map(([k,v])=>`+${v} ${k}`).join(', '));
 if(fx.debuff)parts.push('debuffs '+Object.entries(fx.debuff).map(([k,v])=>`${v} ${k}`).join(', '));
 if(sk.stress)parts.push(`+${skillStress(sk)} stress to target`);
 return parts.join(' · '); }
/* The preview strip docks above the skill bar and never covers combatants;
   while it is up, the action bar, hint and narrator step aside. */
function setPreview(html){ const pv=$('#preview'); if(!pv)return;
 pv.innerHTML=html; syncMid(); }
function targetPreview(actor,skill,t){ const fx=skill.fx||{},ast=unitStats(actor);
 if(skill.mult>0&&t.side!==actor.side){ const tst=unitStats(t);
  const lo=Math.max(1,Math.round(ast.dmg[0]*skill.mult*(1+ast.dmgPct/100)*(t.mark>0?TUNE.combat.markMult:1)*(1-tst.prot/100)));
  const hi=Math.max(lo,Math.round(ast.dmg[1]*skill.mult*(1+ast.dmgPct/100)*(t.mark>0?TUNE.combat.markMult:1)*(1-tst.prot/100)));
  return {dmg:[lo,hi],acc:clamp(skill.acc+ast.acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax),crit:skill.crit+ast.crit,
   text:`${lo}–${hi} dmg (avg ${Math.round((lo+hi)/2)}) · ${clamp(skill.acc+ast.acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax)}% hit`}; }
 if(fx.heal)return {text:`heals ${healShown(fx.heal[0],ast)}–${healShown(fx.heal[1],ast)} HP`};
 if(fx.stressHeal)return {text:`−${fx.stressHeal} stress`};
 return {text:fxText(skill)||'support'}; }
/** Mouse hover, keyboard selection and confirmation share the same visible target. */
function previewTarget(targets){ const s=scene();
 return targets.find(t=>t.uid===s.hoverUid)||targets.find(t=>t.uid===s.selTargetUid)||targets[0]; }
function renderPreview(){ const pv=$('#preview'); if(!pv||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null,s=scene();
 pv.classList.toggle('retreat',!!s.retreatConfirm);
 if(s.retreatConfirm){
  if(isExterior()){
   const keepG=Math.round(EXP.gold*TUNE.exterior.retreatGoldKeep),dropG=EXP.gold-keepG;
   setPreview(`<span class="pv-name">Retreat?</span>
    <span class="pv-line">Keep <b>${keepG}g</b> (drop <b>${dropG}g · 40%</b> in the snow) · keep ◆${EXP.crests} · ♟${EXP.busts}${EXP.loot.length?' · '+EXP.loot.map(lootName).join(', '):''} · party <b>+${TUNE.expedition.retreatStress} stress</b></span>
    <span class="pv-btns"><button class="primary" data-act="confirmRetreat">Retreat</button>
    <button class="ghost" data-act="cancelRetreat">Stay</button></span>`); return;
  }
  const loot=`${EXP.gold} gold · ◆${EXP.crests} · ♟${EXP.busts}${EXP.loot.length?' · '+EXP.loot.map(lootName).join(', '):''}`;
  setPreview(`<span class="pv-name">Retreat?</span>
   <span class="pv-line">Keep <b>${loot}</b> · objective ${EXP.objectiveDone?'<b>complete, but the reward is forfeited — use Return in Triumph</b>':'<b>lost</b>'} · party <b>+${TUNE.expedition.retreatStress} stress</b></span>
   <span class="pv-btns"><button class="primary" data-act="confirmRetreat">Retreat</button>
   <button class="ghost" data-act="cancelRetreat">Stay</button></span>`); return; }
 if(!C||C.phase!=='player'||!u){pv.classList.remove('hover-pv');setPreview('');return;}
 if(C.selSkill==null){
  const hsk=C.hoverSkill!=null?skillsOf(u)[C.hoverSkill]:null;
  if(!hsk){pv.classList.remove('hover-pv');setPreview('');return;}
  pv.classList.add('hover-pv');
  const meta=skillCardMeta(u,hsk),fx=fxText(hsk);
  const stat=meta.tags?`<b>${esc(meta.tags)}</b>${hsk.mult>0?` · ${hsk.acc+unitStats(u).acc} ACC · ${hsk.crit+unitStats(u).crit}% crit`:''}`:'';
  const desc=esc(hsk.desc||'')+(fx?' · '+fx:'');
  setPreview(`<span class="pv-name">${hsk.n}</span><span class="pv-line">${stat}${stat&&desc?' · ':''}<span class="pv-desc">${desc}</span></span>`);
  return; }
 pv.classList.remove('hover-pv');
 const sk=skillsOf(u)[C.selSkill],targets=validTargets(u,sk);
 const hover=previewTarget(targets);
 const instant=sk.to==='self'||sk.to==='allE'||sk.to==='allA';
 let line='';
 if(hover){ const tp=targetPreview(u,sk,hover);
  let kill='';
  if(tp.dmg&&hover.side!==u.side&&!hover.dd){
   if(tp.dmg[0]>=hover.hp)kill=' · <span class="pv-kill">kills if it hits</span>';
   else if(tp.dmg[1]>=hover.hp)kill=' · <span class="pv-kill">may kill</span>'; }
  const short=PORTRAIT;
  const nm=short?(hover.side==='hero'?hover.name.split(' ')[0]:hover.name.replace('Hollow ','').replace('Frost ','').replace('Estate ','').replace('Porcelain ','')):hover.name;
  const tpText=short?tp.text.replace(/ \(avg \d+\)/,'').replace(' dmg',''):tp.text;
  line=`<span class="pv-line">→ <b>${esc(nm)}</b> · HP <b>${Math.max(0,Math.round(hover.hp))}${short?'':'/'+hover.maxHp}</b> · <b>${tpText}</b>${tp.crit!=null?' · crit <b>'+tp.crit+'%</b>':''}${kill}</span>`; }
 const fx=fxText(sk,hover);
 line+=`<span class="pv-line" style="color:#b9c4d6">${esc(sk.desc||'')}${fx?' · '+fx:''}</span>`;
 setPreview(`<span class="pv-name">${sk.n}</span>${line}
  ${instant?`<button class="primary" data-act="confirmSkill">Use</button>`
   :`<button class="ghost" data-act="cancelTargeting">Cancel</button>`}`); }
function cancelTargeting(){ const C=EXP.combat; if(!C)return;
 C.selSkill=null; scene().selTargetUid=null; SFX.click(); hint('Choose a skill'+kbd('(1–4)',' ')); updateHUD(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({cancelTargeting, setPreview});
