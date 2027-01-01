/* The Hollow Estate · js/dev-menu.js
   Developer menu: a floating "Dev" pill on every screen opens a drawer with tabs: "Levels" (js/dev-levels.js), then cheats for
   the screen you are on (village: gold, houses, heroes, weeks · an expedition: js/dev-stage.js · combat: win / lose · …).
   Off for players. Three quick taps on the title in the top bar (village or expedition) turn it on and off; so does ?devmenu=1 / =0.
   Ctrl+Shift+D turns it on and opens it, the drawer's "Hide Dev" turns it off. The choice is remembered in localStorage.
   Never shown inside ?fixture= / ?smoke= runs unless asked.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const DEVM_KEY='hollow-dev-menu';
/** tab: the open tab (devTabs); shown: the page on screen, screen and tab. */
const DEVM={open:false,on:false,scr:'',tab:'Levels',shown:'',tick:0,slot:0,taps:/** @type {number[]} */([])};
(function devMenuBoot(){
 const q=new URLSearchParams(location.search),v=q.get('devmenu');
 try{ if(v==='1')localStorage.setItem(DEVM_KEY,'1'); else if(v==='0')localStorage.removeItem(DEVM_KEY);
  DEVM.on=v==='1'||(localStorage.getItem(DEVM_KEY)==='1'&&!/[?&](fixture|smoke|compare)=/.test(location.search)); }catch(e){}
})();
/** Which dev page fits right now: title, village, embark, road, estate (inside any place), combat or summary. */
function devScreen(){
 if(UI.screen==='title'||!G)return 'title';
 if(UI.screen==='hub')return $('#modal-root .vembark')?'embark':'village';
 if(UI.screen==='expedition'&&EXP){ if(EXP.over)return 'summary'; if(EXP.combat)return 'combat';
  return isExterior()?'road':'estate'; }
 return UI.screen; }
/* ---------- the actions, by key (one dispatcher: data-act="devDo" data-a1="<key>") ---------- */
/** After a change: save, redraw whatever screen is up, refresh the drawer. */
function devDone(msg){
 if(G)save();
 if(UI.screen==='expedition')updateHUD(); else { render(); villageRefreshModal(); }
 if(msg)toast('DEV · '+msg); devMenuRender(); }
function devGold(n){ G.gold=n==null?0:Math.max(0,G.gold+n); popRes('gold'); devDone(n==null?'gold set to 0':`+${n} gold`); }
function devRes(k,n){ G[k]=Math.max(0,G[k]+n); popRes(k); devDone(`+${n} ${k}`); }
function devRaiseAll(){
 G.village={houses:JSON.parse(JSON.stringify(VDEFAULT)),grid:VGRID,owned:VBUILD.map(b=>b.id)};
 refreshCoach(); devDone('every house raised (default layout)'); }
function devOwnAll(){ const v=G.village=G.village||{houses:{}}; v.owned=VBUILD.map(b=>b.id);
 devDone('every charter owned: raising a house is free'); }
function devMaxUpgrades(){ UPGRADES.forEach(u=>G.upgrades[u.id]=3); devDone('house upgrades at level 3'); }
function devFillStore(){
 G.store=normalizeStore(Object.fromEntries(Object.keys(PROVISIONS).map(k=>[k,storeCap(k)])));
 devDone('storehouse full'); }
/** One hero whole, calm and rested. */
function devMend(h){ h.stress=0; h.affliction=null; h.virtue=null; h.resolved=false; h.breaking=false;
 h.resting=false; h.restAt=null; h.tavernUsed=false; h.hp=maxHp(h); }
function devHealAll(){ G.roster.forEach(devMend);
 devDone('roster healed, calm and rested'); }
function devLevelAll(){ G.roster.forEach(h=>{ h.level=Math.min(maxHeroLevel(),h.level+1);
  h.xp=Math.max(h.xp,xpForLevel(h.level)); h.hp=maxHp(h); });
 devDone('roster +1 level (max '+(maxHeroLevel()+1)+')'); }
/** The best heroes there are: top level, weapon, armour and training. */
function devBest(){ const c=TUNE.shop.gearCap; G.roster.forEach(h=>{ h.level=maxHeroLevel(); h.xp=Math.max(h.xp,xpForLevel(h.level));
  h.weapon=h.armor=h.skill=c; h.hp=maxHp(h); }); devDone(`roster at Level ${maxHeroLevel()+1}, gear +${c}`); }
function devWeary(){ G.roster.forEach(h=>{ h.stress=clamp(h.stress+40,0,200); }); devDone('roster +40 stress'); }
/** What the builders are on stands now. */
function devJobDone(){ const j=villageJob(); if(j)villageJobWeek(true); devDone(j?'the builders are done':'the builders have no job'); }
/** A worksite stands on the first free plot. */
function devSite(id){ const p=worksFreePlots()[0]; if(p==null){ toast('DEV · no free plot'); return; }
 worksRaise(id,p); devDone(WORKSITES[id].n+' stands'); }
/** The Archive: every week is paid for, and every foe is met and known. */
function devBook(){ const b=bookData(); b.read=bookPages(); b.known=Object.keys(ENEMIES);
 b.known.forEach(k=>{ b.foes[k]=b.foes[k]||{w:G.week,n:1}; }); devDone('the Archive is open: every week and every foe'); }
function devXp(n){ G.roster.forEach(h=>{ h.xp+=n; }); devDone(`roster +${n} XP`); }
function devTrinkets(){ G.trinkets=[...new Set([...G.trinkets,...TRINKETS.map(t=>t.id)])]; devDone('every trinket is yours'); }
function devNextWeek(){
 passWeek();
 devDone('week '+G.week+': relief, recruits, shop and worksites rolled'); }
/** This visitor waits in the village ('' = the next one who has a reason to come); what his choice needs may be missing. */
/** What brings a visitor with a reason (from week 4 on, so that there are weeks to look back at): a fallen veteran and the gold for them,
    a boss beaten, a quest given up, the same road for weeks. */
function devVisitCause(k){ if(VISITORS[k].sure||VISITORS[k].cause)G.week=Math.max(G.week,4); const w=G.week-1,W=bookData().weeks;
 const trip=t=>({ev:[],trip:{m:'exterior',how:'camp',who:G.roster.slice(0,4).map(h=>({n:h.name,c:h.cls})),...t}});
 const dead=k==='death'?1:k==='quarter'?3:0; if(dead)G.graveyard=G.graveyard.filter(d=>d.week!==w);
 for(let i=0;i<dead;i++){ const h=newHero(['knight','warden','cantor'][i],4-i); Object.assign(h,{weapon:4,armor:3,skill:3});
  if(!i)h.name='Matěj Kovář'; digGrave(h,'Struck down by the developer.'); G.graveyard[G.graveyard.length-1].week=w; }
 if(k==='death')G.gold=Math.max(G.gold,6400);
 if(k==='pilgrims')W[w]=trip({m:'boss',at:'estate',how:'boss',seal:true});
 if(k==='deserter'){ W[w]=trip({m:'long',at:'estate',how:'back'}); delete visitData().failed; }
 if(k==='hunter')for(let i=0;i<3;i++)W[w-i]=trip({from:0,camp:1});
 if(k==='tax')G.gold=Math.max(G.gold,18000); }
function devVisit(who=''){ const k=who||visitTurn(); if(k){ devVisitCause(k); visitCome(k); }
 devDone(k?'visitor: '+VISITORS[k].n:'nobody has a reason to come'); }
function devRecruits(){ G.coachWeek=-1; refreshCoach();
 devDone(G.coach.length?'fresh recruits at the Stagecoach':'raise the Stagecoach first'); }
/** Every class counts as freed: the Stagecoach may bring all of them, and an open rescue is off the board. */
function devHeroes(){ const q=G.quests; q.freed=[...HERO_QUEST_CLASSES]; q.captives={}; G.coachWeek=-1; refreshCoach();
 devDone('all 12 heroes discovered'+(coachStands()?', fresh recruits at the Stagecoach':'')); }
/** The classes nobody on the roster has yet. */
const devMissing=()=>Object.keys(CLASSES).filter(c=>!G.roster.some(h=>h.cls===c));
/** Hire a Level 1 hero of each of these classes for nothing, room or not; a prisoner's class counts as freed then. */
function devHire(list){ const q=G.quests;
 for(const c of list){ G.roster.push(newHero(c)); if(classAvailable(c))continue; q.freed.push(c);
  for(const id in q.captives)if(q.captives[id]===c)delete q.captives[id];
  assignCaptives(q); }
 if(list.length)SFX.bell();
 devDone(list.length?`${list.map(c=>CLASSES[c].name).join(', ')} hired (${G.roster.length}/${rosterCap()})`:'nobody is missing'); }
function devHireHTML(){ const m=devMissing(); if(!m.length)return '';
 const who=m.map(c=>devTile({pic:'pt-'+c,label:CLASSES[c].name,act:'devDo',a1:'hire_'+c})).join('');
 return devPart('Hire a new hero (free)',`<div class="dev-tiles">${who}</div>${
  m.length>1?`<div class="dev-row">${devChip('All '+m.length,'hireAll')}</div>`:''}`); }
function devCamps(n){ G.path.best=Math.max(0,(G.path.best||0)+n); devDone('furthest camp: '+G.path.best); }
/** Title screen: a fresh campaign with the old rich test village (every house, 1200g, full storehouse). */
function devQuickStart(){
 const go=()=>{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); newGame(); closeModal();
  G.gold=1200; G.trinkets=['t2','t6']; devRaiseAll(); devFillStore(); };
 if(load())confirmModal('DEV: replace the saved campaign with a fresh, fully built village?',go,'Replace it'); else go(); }
/* ---------- expedition (road + estate) ---------- */
function devPartyHeal(){
 partyHeroes().forEach(h=>{ h.hp=maxHp(h); h.stress=0; h.affliction=null; h.resolved=false; h.breaking=false; });
 const C=EXP.combat;
 if(C)C.heroes.forEach(u=>{ if(u.dead)return; u.hp=u.maxHp; u.dispHp=u.hp; u.trailHp=u.hp; u.dd=false; u.dispStress=0; });
 devDone('party healed and calm'); }
function devPack(){ Object.keys(PROVISIONS).forEach(k=>EXP.prov[k]=(EXP.prov[k]||0)+2); devDone('+2 of every provision in the pack'); }
function devPackGold(){ EXP.gold+=250; devDone('+250 gold carried'); }
function devReveal(){ EXP.map.rooms.forEach(r=>{ r.scouted=true; }); devDone('map revealed'); }
function devEnd(ok){ if(EXP.combat){ EXP.combat=null; EXP.combatState=null; }
 finishExpedition(ok); devMenuRender(); toast('DEV · expedition ended '+(ok?'(success)':'(failed: spoils lost)')); }
/** Exterior: hop into the next crossroads without walking (marked cleared: no fight, no find). */
function devHop(nextId){
 const nxt=EXP.map.rooms[nextId];
 nxt.visited=true; nxt.cleared=true; nxt.parent=EXP.room;
 EXP.prevRoom=EXP.room; EXP.room=nextId; EXP.turns++; EXP.explored++;
 EXP.depth=nxt.depth||(EXP.depth||0)+1; EXP.maxDepth=Math.max(EXP.maxDepth||0,EXP.depth); EXP.foeDepth=EXP.depth;
 if(!nxt.expanded)expandCrossroads(nextId); }
function devRoadReady(){ const s=scene();
 if(s.busy||EXP.combat||EXP.roadLeg||EXP.over){ toast('DEV · wait until the party stands at a crossroads'); return false; }
 return true; }
/** Exterior: jump to the next camp (every crossroads between is skipped), then arrive there for real. */
async function devNextCamp(){ if(!devRoadReady())return;
 if(atLastCamp()){ toast('DEV · the run ends at this camp: ride home'); return; }
 const target=campDepthOf(stretchOf(EXP.depth||0)+1);
 for(let g=0;g<400&&(EXP.depth||0)<target-1;g++){ const n=(EXP.map.adj[EXP.room]||[])[0]; if(n==null)break; devHop(n); }
 const last=(EXP.map.adj[EXP.room]||[])[0]; if(last==null)return;
 devMenuClose(); await arriveExterior(last); devMenuRender(); }
/** Exterior: arrive at the next crossroads now (its fight or find still happens). */
async function devStep(){ if(!devRoadReady())return;
 const n=(EXP.map.adj[EXP.room]||[])[0]; if(n==null)return;
 devMenuClose(); await arriveExterior(n); devMenuRender(); }
/** Exterior: an ambush on the road ahead, right now. */
function devAmbush(){ if(!devRoadReady())return;
 const to=(EXP.map.adj[EXP.room]||[])[0]; if(to==null)return;
 EXP.roadLeg={from:EXP.room,to,branchIdx:1,splitP:.52,eventKind:'ambush',resolved:false};
 devMenuClose(); enterRoadAmbush(EXP.roadLeg); }
/** Estate: the room you stand in turns into a fight (the enemies a fled room would keep). */
function devFightHere(){ const s=scene();
 if(s.busy||EXP.combat){ toast('DEV · wait until the party stands still'); return; }
 const room=EXP.map.rooms[EXP.room]; room.type='battle'; room.cleared=false;
 room.fled=enemyComposition(room).map(key=>({key,hp:9999}));
 devMenuClose(); enterRoomCombat(); }
/* ---------- party lineup (road + estate): pick any 4 of the 12 classes ---------- */
function devSlot(i){ DEVM.slot=Number(i)||0; devMenuRender(); }
/** Put class `cls` into the picked rank. Already in the party: the two ranks swap. Otherwise the hero in that rank
    is replaced (in the roster too) by a fresh hero of that class at the same level, XP and stress. */
function devSetClass(cls){ const s=scene();
 if(s.busy||EXP.combat||EXP.roadLeg||EXP.over){ toast('DEV · wait until the party stands still'); return; }
 const hs=partyHeroes(),i=Math.min(DEVM.slot,hs.length-1),old=hs[i]; if(!old||!CLASSES[cls])return;
 const j=hs.findIndex(h=>h.cls===cls);
 if(j===i)return;
 if(j>=0){ [EXP.party[i],EXP.party[j]]=[EXP.party[j],EXP.party[i]]; EXP.march=[...EXP.party];
  devDone(`ranks ${i+1} and ${j+1} swapped`); return; }
 const nh=newHero(cls,old.level); nh.xp=old.xp; nh.stress=old.stress; nh.hp=maxHp(nh);
 const k=G.roster.findIndex(h=>h.id===old.id); if(k>=0)G.roster[k]=nh; else G.roster.push(nh);
 EXP.party[i]=nh.id; EXP.march=[...EXP.party]; devDone(`rank ${i+1}: ${CLASSES[cls].name}`); }
function devLineupHTML(){ const hs=partyHeroes(),slot=Math.min(DEVM.slot,hs.length-1),inParty=new Set(hs.map(h=>h.cls));
 const ranks=hs.map((h,i)=>devTile({pic:'pt-'+h.cls,label:`${i+1} · Lv ${shownLevel(h)}`,act:'devSlot',a1:i,on:i===slot}));
 const classes=Object.keys(CLASSES).map(c=>devTile({pic:'pt-'+c,label:CLASSES[c].name,act:'devSetClass',a1:c,on:inParty.has(c)}));
 return devPart('Lineup · pick a rank, then who stands there',`<div class="dev-tiles">${ranks.join('')}</div>
  <div class="dev-tiles dev-from">${classes.join('')}</div>`); }
/* ---------- combat ---------- */
function devCombatReady(){ const C=EXP.combat;
 if(!C||C.ending){ toast('DEV · no fight to change'); return null; }
 if(C.phase!=='player'){ toast('DEV · wait for your turn'); return null; }
 return C; }
async function devWin(){ const C=devCombatReady(); if(!C)return;
 devMenuClose(); await Promise.all(C.enemies.filter(u=>!u.dead).map(killEnemy)); checkCombatEnd(); }
async function devKillOne(){ const C=devCombatReady(); if(!C)return;
 const u=C.enemies.find(x=>!x.dead); if(!u)return; await killEnemy(u); if(!checkCombatEnd())devMenuRender(); }
/** The party falls for real (graveyard, as a wipe would leave it). */
function devLose(){ const C=devCombatReady(); if(!C)return;
 confirmModal('DEV: the whole party dies (they go to the graveyard). Lose the fight?',()=>{
  C.heroes.filter(u=>!u.dead).forEach(u=>{ const h=u.hero; u.dead=true; u.hp=0;
   digGrave(h,'Struck down by the developer.'); });
  EXP.party=[]; devMenuClose(); combatWipe(); },'Lose the fight'); }
function devFoes1(){ const C=devCombatReady(); if(!C)return;
 C.enemies.forEach(u=>{ if(!u.dead){ u.hp=1; u.dispHp=1; u.trailHp=1; } }); devDone('every foe at 1 HP'); }
async function devStress(){ const C=devCombatReady(); if(!C)return;
 C.heroes.forEach(u=>applyStress(u,40)); devMenuClose(); updateHUD(); await flushResolves(); }
/* ---------- general ---------- */
function devSpeed(v){ scene().speed=v; devDone('animation speed ×'+v); }
function devWipeSave(){ confirmModal('DEV: delete the saved campaign and go back to the title screen?',()=>{
 localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); localStorage.removeItem(DEVL_KEY);
 G=null; EXP=null; closeModal(); UI.screen='title'; $('#summary')&&($('#summary').hidden=true); render(); devMenuRender(); },'Delete it'); }
function devShow(){ DEVM.on=true; try{ localStorage.setItem(DEVM_KEY,'1'); }catch(e){} }
function devHide(){ dstatOn(false); devBugClose(); try{ localStorage.removeItem(DEVM_KEY); }catch(e){}
 DEVM.on=false; DEVM.open=false; devMenuMount();
 toast('Dev menu hidden · bring it back with three taps on the title'); }
/** Hear one theme wherever you are ('' = the music of the place again). */
const devMusic=k=>{ if(k==='win'||k==='warn')musicSting(k); else { MUS.force=k; delete MUS.at[k]; MUS.place=''; soundTick(); } };
const DEV_ACTS={
 ...Object.fromEntries(['',...Object.keys(THEMES)].map(k=>['mus_'+k,()=>devMusic(k)])),
 ...Object.fromEntries(Object.keys(CLASSES).map(c=>['hire_'+c,()=>devHire([c])])), hireAll:()=>devHire(devMissing()), heroes:devHeroes,
 quick:devQuickStart, g100:()=>devGold(100), g1000:()=>devGold(1000), g0:()=>devGold(null),
 cr10:()=>devRes('crests',10), bu10:()=>devRes('busts',10), raise:devRaiseAll, own:devOwnAll, upg:devMaxUpgrades,
 store:devFillStore, heal:devHealAll, lvl:devLevelAll, xp2:()=>devXp(2), xp5:()=>devXp(5),
 trink:devTrinkets, week:devNextWeek, visit:()=>devVisit(), coach:devRecruits, best:devBest, weary:devWeary, job:devJobDone, book:devBook,
 ...Object.fromEntries(Object.keys(VISITORS).map(k=>['visit_'+k,()=>devVisit(k)])),
 ...Object.fromEntries(Object.keys(WORKSITES).map(k=>['site_'+k,()=>devSite(k)])),
 camp1:()=>devCamps(1), camp5:()=>devCamps(5), phealth:devPartyHeal, pack:devPack, pgold:devPackGold, reveal:devReveal,
 endOk:()=>devEnd(true), endBad:()=>devEnd(false), nextCamp:devNextCamp, step:devStep, ambush:devAmbush, fight:devFightHere,
 win:devWin, kill1:devKillOne, lose:devLose, foes1:devFoes1, stress:devStress,
 sp1:()=>devSpeed(1), sp2:()=>devSpeed(2), sp4:()=>devSpeed(4), wipe:devWipeSave, hide:devHide};
/* ---------- the drawer: its parts ---------- */
/** What is on now: the band of light, the speed, the forced music. */
function devIsOn(k){ if(/^lt\d$/.test(k))return UI.screen==='expedition'&&!!EXP&&torchBand()===+k[2];
 if(/^sp\d$/.test(k))return scene().speed===+k[2]; return k.startsWith('mus_')?(MUS.force||'')===k.slice(4):null; }
const devChip=(label,key)=>uiBtn({label,act:'devDo',a1:key,size:'chip',pressed:devIsOn(key),
 tone:['lose','endBad','wipe'].includes(key)?'danger':''});
/** A picture with a word under it: a place, a hero, a foe, somebody on the road. */
function devTile({pic,label,act,a1,a2=null,on=false,fit=false}){
 const cls=`dev-tile${on?' picked':''}${fit?' whole':''}${pic.startsWith('pt-')?' face':''}`;
 return `<div class="${cls}" tabindex="0" role="button" aria-pressed="${on}" data-act="${act}"
  data-a1="${a1}"${a2==null?'':` data-a2="${a2}"`}><img src="assets/${pic}.webp" alt="" loading="lazy"><span>${label}</span></div>`; }
const devPart=(t,body)=>`<section class="dev-sec"><h3>${t}</h3>${body}</section>`;
/** A section of plain buttons: [[label, key], ...]. */
const devSec=(t,items)=>items.length?devPart(t,`<div class="dev-row">${items.map(([label,key])=>devChip(label,key)).join('')}</div>`):'';
/* ---------- the drawer: its tabs ---------- */
function devVillageTab(){ const w=Object.keys(WORKSITES).filter(k=>!worksData().sites[k]);
 return devSec('Treasury',[['+100 gold','g100'],['+1000 gold','g1000'],['Gold 0','g0'],['+10 crests','cr10'],['+10 busts','bu10']])
 +devSec('Houses',[['Raise all houses','raise'],['Own all charters','own'],['Max upgrades','upg'],['Finish the builders’ job','job']])
 +devSec('Goods',[['Fill storehouse','store'],['All trinkets','trink'],['Read the whole Archive','book']])
 +devSec('Raise a worksite',w.map(k=>[WORKSITES[k].n,'site_'+k])); }
function devHeroesTab(){ return devSec('Everybody',[['Heal & calm all','heal'],['+40 stress','weary'],['+2 XP','xp2'],['+5 XP','xp5'],
  ['+1 level','lvl'],['Best level & gear','best']])
 +devSec('Newcomers',[['New recruits','coach'],['Discover all heroes','heroes']])+devHireHTML(); }
function devWorldTab(){ return devSec('Time & road',[['Next week','week'],['Unlock next camp','camp1'],['Unlock +5 camps','camp5']])
 +devPlacesHTML()
 +devSec('A visitor waits',[['Whose turn it is','visit'],...Object.keys(VISITORS).map(k=>[VISITORS[k].n,'visit_'+k])]); }
function devFightTab(){ return devSec('This fight',[['Win now','win'],['Kill one foe','kill1'],['Foes to 1 HP','foes1'],
  ['Lose (party dies)','lose']])
 +devSec('Test',[['A foe casts its shadow','omen'],['Heal & calm party','phealth'],['+40 stress (resolve test)','stress']])
 +devLightHTML(); }
function devPartyTab(){ return devSec('Party',[['Heal & calm party','phealth'],['+2 of each provision','pack'],
  ['+250 gold carried','pgold']])
 +devLineupHTML(); }
function devToolsTab(){ return (UI.screen==='expedition'?devSec('Animation speed',[['×1','sp1'],['×2','sp2'],['×4','sp4']]):'')
 +devSec('Performance',DSTAT.on?[['Stats off','stats'],['Copy report','statsCopy'],['Start over','statsNew'],['Test tone','sndTone']]
  :[['Stats on screen','stats']])
 +devSec('Music',[['As the place','mus_'],...Object.keys(THEMES).map(k=>[k,'mus_'+k])])
 +devSec('Dev menu',[...(G?[['Delete save','wipe']]:[]),['Hide Dev','hide']]); }
/** The tabs of a screen: [name, its page]. "Levels" and "Tools" are everywhere. @returns {[string,()=>string][]} */
function devTabs(scr){ const inside=EXP&&EXP.party.length>0;
 const own=/** @type {[string,()=>string][]} */(scr==='title'?[['Start',()=>devSec('Start',[['Quick start: built village','quick']])]]
  :scr==='village'||scr==='embark'?[['Village',devVillageTab],['Heroes',devHeroesTab],['World',devWorldTab]]
  :scr==='combat'?[['Fight',devFightTab]]
  :scr==='road'||scr==='estate'?[['Here',()=>devHereHTML(scr)],...(inside?[['Party',devPartyTab],['Foes',devFoesHTML]]:[])]:[]);
 return [['Levels',devLevelsHTML],...own,['Tools',devToolsTab]]; }
/** The open tab here; one this screen lacks gives way to the screen's own first one. */
function devTabNow(scr){ const t=devTabs(scr); return t.find(x=>x[0]===DEVM.tab)||t[1]; }
function devTab(name){ DEVM.tab=name; devMenuRender(); }
const DEV_TITLES={title:'Title',village:'Village',embark:'Road Gate',road:'Mountain Road',combat:'Combat',summary:'Summary'};
function devMenuHTML(scr){ const now=devTabNow(scr),on=EXP&&UI.screen==='expedition';
 const tabs=devTabs(scr).map(([n])=>({label:n,act:'devTab',a1:n,size:'sm',pressed:n===now[0]}));
 return `<header class="dev-head"><div class="dev-top"><b>${DEV_TITLES[scr]||devShort(missionLocation(mission()))}</b>${
  G?`<span class="dev-info">Week ${G.week} · ${G.gold}g · ◆${G.crests} · ♟${G.busts} · ${
   on?`light ${Math.round(EXP.torch)}`:`camp ${G.path.best||0}`}</span>`:''}${uiX('devToggle')}</div>
  ${devKeptHTML()}${uiPick(tabs,'Dev menu','dev-tabs')}</header>
  <div class="dev-scroll">${now[1]()}</div>`; }
/** Draw the open page anew; the same page keeps its place and the button that was in focus. */
function devMenuRender(){ const p=$('#dev-panel'); if(!p||!DEVM.open)return; DEVM.scr=devScreen();
 const old=p.querySelector('.dev-scroll'),key=DEVM.scr+devTabNow(DEVM.scr)[0],top=old&&DEVM.shown===key?old.scrollTop:0;
 const f=/** @type {HTMLElement} */(document.activeElement),was=p.contains(f)?JSON.stringify(f.dataset):'';
 p.innerHTML=devMenuHTML(DEVM.scr); DEVM.shown=key; p.querySelector('.dev-scroll').scrollTop=top;
 const again=was&&/** @type {HTMLElement[]} */([...p.querySelectorAll('[data-act]')]).find(e=>JSON.stringify(e.dataset)===was);
 if(again)again.focus({preventScroll:true}); }
/** Build (or remove) the floating pill + drawer; they live on <body>, outside #app, so screen renders never wipe them. */
function devMenuMount(){
 let root=$('#dev-root');
 if(!DEVM.on){ if(root)root.remove(); return; }
 if(!root){ root=document.createElement('div'); root.id='dev-root'; document.body.appendChild(root); }
 root.innerHTML=`<div id="dev-fabs">${devBugButton()}${
  uiBtn({label:'Dev',act:'devToggle',size:'bar',round:true,id:'dev-fab',pressed:DEVM.open,cls:devKept()?'dev-testing':'',
   aria:'Developer menu',title:'Developer menu (Ctrl+Shift+D)'})}</div>`
  +`<aside id="dev-panel" class="dev-panel" aria-label="Developer menu"${DEVM.open?'':' hidden'}></aside>`;
 devPlace(); devMenuRender(); }
function devToggle(){ DEVM.open=!DEVM.open; devMenuMount(); }
function devMenuClose(){ if(DEVM.open){ DEVM.open=false; devMenuMount(); } }
function devDo(key){ const f=DEV_ACTS[key]; if(f)f(); }
document.addEventListener('keydown',e=>{
 if(!(e.ctrlKey&&e.shiftKey&&(e.key==='D'||e.key==='d')))return;
 e.preventDefault(); if(!DEVM.on)devShow();
 devToggle(); });
/* The secret way in and out: three taps on the title in the top bar, all within a second. */
document.addEventListener('click',e=>{ const t=/** @type {HTMLElement} */(e.target);
 if(!t.closest||!t.closest('.topbar .brand,#hud-title')){ DEVM.taps=[]; return; }
 DEVM.taps=[...DEVM.taps.filter(x=>e.timeStamp-x<1000),e.timeStamp]; if(DEVM.taps.length<3)return;
 DEVM.taps=[]; if(DEVM.on){ devHide(); return; }
 devShow(); devMenuMount(); toast('Dev menu on · three taps on the title hide it'); });
/* While open, follow the game: a fight starting or ending switches the drawer to that screen's page. */
/** Place the buttons top right, under the top bar, and under whatever else reaches that corner there: a window's head (its close cross
 *  stays free), a row of choices below it, the road's message. Sets --dev-x / --dev-y (px from right / top). */
function devPlace(){ const r=$('#dev-root'),fabs=$('#dev-fabs'); if(!r||!fabs)return;
 const bar=$('.topbar')||$('#topbar'),x=10,left=innerWidth-x-fabs.offsetWidth,h=fabs.offsetHeight;
 const under=bar?bar.getBoundingClientRect().bottom:0; let y=under?under+8:10;
 for(const el of $$('.win-head,.title-fs,.btn-group,#msg.show')){ const q=el.getBoundingClientRect();
  // only what sits near the top: a long page of choices further down does not push them after it
  if(!el.closest('#dev-bug,#dev-root')&&q.height&&q.right>left&&q.top<under+150&&q.top<y+h&&q.bottom>y)y=q.bottom+6; }
 r.style.setProperty('--dev-x',x+'px'); r.style.setProperty('--dev-y',Math.round(y)+'px'); }
DEVM.tick=window.setInterval(()=>{ devPlace(); if(DEVM.open&&devScreen()!==DEVM.scr)devMenuRender(); },400);
 // check-ok (real-time UI poll)
/* controls reachable via data-act (see core.js registerFns) */
registerFns({devDo, devToggle, devSlot, devSetClass, devTab});
