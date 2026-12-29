/* The Hollow Estate · js/skill-show.js
   The preview of a skill on the hero page: the hero uses it once on the small stage of the Archive (js/replay-mini.js), then whoever it
   concerns acts, so that what it leaves behind is seen too. It is a fight written by hand (skillShowRec) and played by js/replay.js: the
   rules, blows and numbers are the game's own, only chance is kind (showFate). Everything comes from the keys of the skill
   (js/data-classes.js), so a new skill has its preview at once.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The foes, rank 1 to 4. The first two have a plain blow (it leaves nothing behind): they strike where somebody has to be hit. */
const SHOW_FOES=['footman','marionette','servant','ghoul'],SHOW_BLOWS=['Icebound Halberd','Painted Fist'];
/** Who stands with the hero: the front two strike rank 1 with their first skill, the first of the back any rank. */
const SHOW_WITH={front:['knight','reaver','hussite'],back:['hunter','witch','cantor']};
/** What chance says here: the skill works. What is not listed is rolled by the rules of the fight. */
const SHOW_LUCK={hit:true,stun:true,door:false,refuse:false,weak:false,mood:null};
function showFate(k,u,fn){ if(k in SHOW_LUCK)return SHOW_LUCK[k]; if(k==='crit')return u.side==='enemy'&&!!u.open;
 let v=fn(); if(k==='bleed'||k==='blight')for(let i=0;i<300&&!v;i++)v=fn(); return v; }

/* ---- the fight ---- */
/** The four on stage: the hero in a rank the skill works from, as he is, but well and with the level that opens it. */
function showParty(h,i){ const sk=CLASSES[h.cls].skills[i],at=sk.from.includes(1)?0:2;
 const level=Math.max(h.level,TUNE.combat.skillLevels[i]),mine={level,weapon:h.weapon,armor:h.armor,skill:h.skill};
 const well={stress:20,affliction:null,virtue:null,resolved:true,breaking:false,resting:false};
 const me={...JSON.parse(JSON.stringify(h)),...well,level,third:undefined,pick:i>2?i:3};
 const names=[...NAMES_M,...NAMES_F].filter(n=>n!==h.name.split(' ')[0]);
 const some=(l,n)=>l.filter(c=>c!==h.cls).slice(0,n).map(cls=>({id:'show-'+cls,cls,xp:0,quirks:[],trinkets:[],pick:3,...mine,...well,
  name:names[cls==='witch'?NAMES_M.length:Object.keys(CLASSES).indexOf(cls)%NAMES_M.length]}));
 const front=some(SHOW_WITH.front,at||1),back=some(SHOW_WITH.back,at?1:2),l=at?[...front,me,...back]:[me,...front,...back];
 l.forEach(x=>{ x.hp=maxHp(x); }); return {l:/** @type {Hero[]} */(l),me:at,friend:at?0:1,far:at?3:2}; }
/** The numbers of the units the skill is used on. */
function showTargets(sk,P){ const to=sk.to; if(to==='self')return [P.me]; if(to==='ally')return [P.friend]; if(to==='allA')return [0,1,2,3];
 if(to==='allE')return [10,11,12,13];
 const ranks=sk.sweep?to:[(sk.fx||{}).pull?Math.max(...to):Math.min(...to)]; return ranks.map(r=>9+r); }
/** Before the skill: what it waits for is there (a marked foe, a wounded friend, somebody at Death's Door). */
function showBefore(sk,C,on,P,mean){ const fx=sk.fx||{},hurt=(u,f)=>{ u.hp=Math.round(u.maxHp*f); if(u.hero)u.hero.hp=u.hp; };
 const dot=(u,k,d)=>{ u.dots[k]={dmg:Math.max(1,Math.round(d)),rounds:3}; },needs=(sk.vs||[]).map(v=>v[0]);
 C.enemies.forEach(u=>{ u.maxHp=u.hp=Math.round(mean*7+20); });
 const ts=allUnits().filter(u=>on.includes(u.no)),foes=ts.filter(u=>u.side==='enemy'),friends=ts.filter(u=>u.side==='hero');
 foes.forEach(u=>{ if(needs.includes('mark'))u.mark=3; if(needs.includes('stun'))u.stun=true; if(needs.includes('low'))hurt(u,.45);
  if(needs.includes('bleed')||fx.healIf==='bleed')dot(u,'bleed',mean*.3); if(fx.detonate)dot(u,'blight',mean*.35);
  if(fx.killCalm)u.hp=Math.max(1,Math.round(mean)); });
 if(fx.healP)friends.forEach(u=>hurt(u,.4)); if(fx.healSelfP)hurt(C.heroes[P.me],.45); if(fx.leechAlly)hurt(C.heroes[P.friend],.3);
 if(fx.cure)friends.forEach(u=>{ dot(u,'bleed',2); dot(u,'blight',2); });
 if(fx.ward)Object.assign(C.heroes[P.friend],{hp:0,dd:true});
 if(fx.stressHeal||fx.killCalm)C.heroes.forEach(u=>{ u.hero.stress=70; }); }
/** After it: the turns that show what it is good for. */
function showAfter(sk,P,on){ const fx=sk.fx||{},t=on[0],out=/** @type {FightAct[]} */([]),down=fx.debuff||{};
 const foe=(no,to,saved=-1,miss=false)=>out.push({u:no,s:SHOW_BLOWS[no-10],t:[to],f:[['aim',[to,saved],no],
  .../** @type {any[]} */(miss?[['hit',false,to]]:[])]});
 const strike=(no,to)=>out.push({u:no,s:CLASSES[P.l[no].cls].skills[0].key,t:[to],f:[]});
 if(fx.extra)strike(P.friend,10); if(fx.guard)foe(10,P.me,P.friend); else if(fx.taunt){ foe(10,P.me); foe(11,P.me); }
 else if(fx.ward){ foe(10,P.friend); foe(11,P.friend); }
 else if(fx.block||(fx.buff||{}).prot)foe(10,sk.to==='self'?P.me:P.friend);
 if((fx.buff||{}).dmg)strike(P.friend,10);
 if(fx.open||fx.mark||down.prot)strike(P.far,t);
 if(fx.stun||fx.bleedP||fx.blightP)out.push({u:t,p:1,f:[]}); // it loses the turn, or only suffers
 if(down.acc)foe(10,P.friend,-1,true); if(down.dmg)foe(10,P.friend); return out; }
/** The place: any room, for the small stage does not draw it. */
const showPlace=ids=>({missionId:MISSIONS.find(m=>m.mode!=='exterior').id,mode:'interior',tier:1,locScale:null,
 room:0,depth:0,maxDepth:0,foeDepth:0,
 camp:0,startCamp:0,party:ids,prov:{},torch:100,storm:0,gold:0,lookSeed:0,roadLeg:null,
 map:{rooms:[{id:0,x:0,y:0,type:'battle',depth:1,visited:true,cleared:false,curio:null}],adj:[[]],edges:[],depth:[1]}});
/** Skill i of a hero as a record of js/record.js: the state it finds, its turn, and what follows from it. */
function skillShowRec(h,i){ const P=showParty(h,i),sk=CLASSES[h.cls].skills[i],on=showTargets(sk,P),g=G,exp=EXP;
 const o=/** @type {FightRecord} */({v:REC_V,w:0,n:0,start:{exp:showPlace(P.l.map(x=>x.id)),heroes:P.l,foes:SHOW_FOES,st:null},acts:[],
  end:{how:'show',r:1,fell:[]}});
 try{ [G,EXP]=replayWorld(o); const heroes=G.roster.map(makeHeroUnit),d=heroStats(G.roster[P.me]);
  const mean=(d.dmg[0]+d.dmg[1])/2*(1+d.dmgPct/100);
  const C=EXP.combat=/** @type {any} */({heroes,enemies:SHOW_FOES.map(k=>makeEnemyUnit(k,SHOW_FOES.indexOf(k))),round:0,queue:[],order:[],
   activeUid:null,phase:'anim',selSkill:null,roomId:0,provUsed:false,ending:false,roadAmbush:false});
  C.order=allUnits().map(u=>u.uid); showBefore(sk,C,on,P,mean); o.start.st=recState(C,C.order);
 }finally{ G=g; EXP=exp; }
 o.acts=[{r:1,f:[],st:o.start.st},{u:P.me,s:sk.key,t:on,f:[]},...showAfter(sk,P,on)]; return o; }

/* ---- the page ---- */
/** The skills in the order of the hero page: the two that are always carried, then those to choose from. */
const showOrder=h=>[...heroPlaces({...h,level:0}),3,4,5];
/** The hero's page in the open Roster or Stagecoach, if it is his. */
const showBox=id=>/** @type {HTMLElement|null} */($(`#modal-root :is(.ros,.coach) .ros-detail[data-is="${id}"]`));
/** What scrolls it: the page itself in the Roster, the whole window at the Stagecoach. */
const showRoll=box=>/** @type {HTMLElement} */(box.closest('.coach')?box.closest('.modal'):box);
/** Bring the small stage into view. */
function showSee(box){ const m=showRoll(box); if(m===box){ box.scrollTop=0; return; }
 const r=box.querySelector('.rp-mini').getBoundingClientRect(),q=s=>m.querySelector(s).getBoundingClientRect();
 const up=r.top-q('.win-head').bottom-8,down=r.bottom-q('.foot').top+8; m.scrollTop+=up<0?up:clamp(down,0,up); }
/** Around the stage: the skill's name above, its rules below. */
function skillShowHTML(){ const {id,i}=RP.show,h=anyHero(id,RP.G),sk=CLASSES[h.cls].skills[i];
 const st=heroStats({...h,level:Math.max(h.level,TUNE.combat.skillLevels[i])}),d=skillDmg(sk,st);
 return `<div class="rp-mini rp-show"><div class="arch-top"><div class="arch-name"><h3>${sk.n}</h3>${skillRanksHTML(sk)}</div>
  <span class="arch-nav">${uiBtn({label:barIcon('close'),flat:true,act:'replayClose',cls:'ros-nav',
   aria:Tx('Back to the hero')})}</span></div>
  <canvas id="game" role="img"></canvas><div id="msg"></div><div id="rp-bar"></div>
  <p class="hs-rules">${[...(d?[Tx('{x} damage',{x:d.join('–')})]:[]),...skillFacts(sk,st)].join(' · ')}</p>
  <p class="small">${sk.desc}</p>
  <p class="small">${Tx('In the preview every chance comes true. In a fight the numbers above decide.')}</p></div>`; }
/** The bar under the stage: the skill before, again, the next. */
function skillShowBar(){ const p=RP.paused,b=(art,name,act,a1,aria)=>pouchBtn({art,name,act,a1,aria});
 return `<div class="belt fight-belt rp-bar" role="group" aria-label="${Tx('Preview')}">${
  b(barIcon('back'),Tx('Previous'),'skillShowStep','-1',Tx('Previous skill'))}${
  RP.over?b(barIcon('play'),Tx('Again'),'replayPause',null,Tx('Watch again'))
   :b(barIcon(p?'play':'pause'),p?Tx('Play'):Tx('Pause'),'replayPause',null,p?Tx('Play'):Tx('Pause'))}${
  b(barIcon('fwd'),Tx('Next'),'skillShowStep','1',Tx('Next skill'))}</div>`; }
let _showAsk=0; // the preview asked for last: an older one that is still being made ready does not open
/** Show skill i of a hero on his page. */
async function skillShow(id,i){ const h=anyHero(id,RP?RP.G:G),at=RP&&RP.show?RP.top:0,ask=++_showAsk; if(!h)return;
 SFX.click(); if(RP)replayDrop(); const box=showBox(id); if(!box||UI.screen!=='hub')return;
 const top=box.querySelector('.rp-mini')?at:showRoll(box).scrollTop,real=G,o=skillShowRec(h,i);
 await replayWarm([...replayWorld(o),'expedition'],()=>{ partyAhead(partyHeroes());
  SHOW_FOES.forEach(k=>pressAhead(ENEMIES[k].img,()=>pressFH(MINI.sprite,false))); });
 const now=showBox(id); if(ask!==_showAsk||RP||UI.screen!=='hub'||G!==real||!now)return;
 now.innerHTML=''; RP=/** @type {Replay} */({rec:o,w:0,mini:true,show:{id,i},i:0,f:[],act:null,lost:0,drift:0,
  paused:false,over:false,speed:1,G:real,top});
 replayFrom(0); const b=/** @type {HTMLElement|null} */($('#rp-bar [data-act="replayPause"]')); if(b)b.focus({preventScroll:true}); }
/** The next skill (1) or the one before (-1), round and round. */
function skillShowStep(d){ const {id,i}=RP.show,l=showOrder(anyHero(id,RP.G));
 skillShow(id,l[(l.indexOf(i)+ +d+l.length)%l.length]); }
/** Back on the hero page, at the skill that was seen last, in its place. */
function skillShowBack(show,top){ const h=anyHero(show.id); if(h)UI.skillAt=skillPlaceOf(h,show.i);
 if(heroById(show.id))rosterDialog(); else villageModal('coach');
 const box=showBox(show.id); if(!box)return; showRoll(box).scrollTop=top;
 const b=/** @type {HTMLElement|null} */(box.querySelector(`[data-act="skillShow"][data-a2="${show.i}"]`)); if(!b)return;
 b.focus({preventScroll:true}); b.scrollIntoView({block:'nearest'}); }
registerFns({skillShow,skillShowStep});
