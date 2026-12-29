/* The Hollow Estate · js/dev-menu.js
   Developer menu: a floating "Dev" pill on every screen opens a drawer: on top "Go to a level" (js/dev-levels.js), then cheats for
   the screen you are on (village: gold, houses, heroes, weeks · an expedition: js/dev-stage.js · combat: win / lose · …).
   Off for players. Three quick taps on the title in the top bar (village or expedition) turn it on and off; so does ?devmenu=1 / =0.
   Ctrl+Shift+D turns it on and opens it, the drawer's "Hide Dev" turns it off. The choice is remembered in localStorage.
   Never shown inside ?fixture= / ?smoke= runs unless asked.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const DEVM_KEY='hollow-dev-menu';
/** show: the folded sections opened by hand. */
const DEVM={open:false,on:false,scr:'',show:/** @type {string[]} */([]),tick:0,slot:0,taps:/** @type {number[]} */([])};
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
function devVisit(who=''){ const k=who||visitTurn(); if(k)visitCome(k);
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
function devHireSec(){ const m=devMissing(),all=m.length>1?[['All '+m.length,'hireAll']]:[];
 return m.length?[['Hire a new hero (free)',[...all,...m.map(c=>[CLASSES[c].name,'hire_'+c])]]]:[]; }
function devCamps(n){ G.path.best=Math.max(0,(G.path.best||0)+n); devDone('furthest camp: '+G.path.best); }
/** Title screen: a fresh campaign with the old rich test village (every house, 1200g, full storehouse). */
function devQuickStart(){
 const go=()=>{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); newGame(); closeModal();
  G.gold=1200; G.trinkets=['t2','t6']; devRaiseAll(); devFillStore(); };
 if(load())confirmModal('DEV: replace the saved campaign with a fresh, fully built village?',go); else go(); }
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
 if(j>=0){ [EXP.party[i],EXP.party[j]]=[EXP.party[j],EXP.party[i]]; devDone(`ranks ${i+1} and ${j+1} swapped`); return; }
 const nh=newHero(cls,old.level); nh.xp=old.xp; nh.stress=old.stress; nh.hp=maxHp(nh);
 const k=G.roster.findIndex(h=>h.id===old.id); if(k>=0)G.roster[k]=nh; else G.roster.push(nh);
 EXP.party[i]=nh.id; devDone(`rank ${i+1}: ${CLASSES[cls].name}`); }
function devLineupHTML(){ const hs=partyHeroes(),slot=Math.min(DEVM.slot,hs.length-1),inParty=new Set(hs.map(h=>h.cls));
 const ranks=hs.map((h,i)=>uiBtn({label:`${i+1} · ${CLASSES[h.cls].name}`,act:'devSlot',a1:i,size:'bar',pressed:i===slot}));
 const classes=Object.keys(CLASSES).map(c=>uiBtn({label:CLASSES[c].name,act:'devSetClass',a1:c,size:'bar',
  pressed:inParty.has(c)}));
 return devFold('Lineup · pick a rank, then a class',`<div class="dev-row">${ranks.join('')}</div>
  <div class="dev-row dev-classes">${classes.join('')}</div>`); }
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
   G.graveyard.push({name:h.name,cls:h.cls,level:h.level,weapon:h.weapon,week:G.week,cause:'Struck down by the developer.'});
   G.roster=G.roster.filter(x=>x.id!==h.id); });
  EXP.party=[]; devMenuClose(); combatWipe(); }); }
function devFoes1(){ const C=devCombatReady(); if(!C)return;
 C.enemies.forEach(u=>{ if(!u.dead){ u.hp=1; u.dispHp=1; u.trailHp=1; } }); devDone('every foe at 1 HP'); }
async function devStress(){ const C=devCombatReady(); if(!C)return;
 C.heroes.forEach(u=>applyStress(u,40)); devMenuClose(); updateHUD(); await flushResolves(); }
/* ---------- general ---------- */
function devSpeed(v){ scene().speed=v; devDone('animation speed ×'+v); }
function devWipeSave(){ confirmModal('DEV: delete the saved campaign and go back to the title screen?',()=>{
 localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); localStorage.removeItem(DEVL_KEY);
 G=null; EXP=null; closeModal(); UI.screen='title'; $('#summary')&&($('#summary').hidden=true); render(); devMenuRender(); }); }
function devShow(){ DEVM.on=true; try{ localStorage.setItem(DEVM_KEY,'1'); }catch(e){} }
function devHide(){ dstatOn(false); try{ localStorage.removeItem(DEVM_KEY); }catch(e){} DEVM.on=false; DEVM.open=false; devMenuMount();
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
/* ---------- the drawer ---------- */
const DEV_CAMPAIGN=[
 ['Treasury',[['+100 gold','g100'],['+1000 gold','g1000'],['Gold 0','g0'],['+10 crests','cr10'],['+10 busts','bu10']]],
 ['Village',[['Raise all houses','raise'],['Own all charters','own'],['Max upgrades','upg'],['Fill storehouse','store'],
  ['All trinkets','trink'],['Finish the builders’ job','job'],['Read the whole Archive','book']]],
 ['Heroes',[['Heal & calm all','heal'],['+2 XP','xp2'],['+5 XP','xp5'],['+1 level','lvl'],['Best level & gear','best'],
  ['+40 stress','weary'],['New recruits','coach'],['Discover all heroes','heroes']]],
 ['Time & road',[['Next week','week'],['Unlock next camp','camp1'],['Unlock +5 camps','camp5']]],
 ['A visitor waits',[['Whose turn it is','visit'],...Object.keys(VISITORS).map(k=>[VISITORS[k].n,'visit_'+k])],true]];
const DEV_PARTY=['Party',[['Heal & calm party','phealth'],['+2 of each provision','pack'],['+250 gold carried','pgold']]];
/** The worksites not built yet. */
function devSitesSec(){ const w=Object.keys(WORKSITES).filter(k=>!worksData().sites[k]);
 return w.length?[['Raise a worksite',w.map(k=>[WORKSITES[k].n,'site_'+k])]]:[]; }
const DEV_END=['End the expedition',[['Success','endOk'],['Failure (spoils lost)','endBad']]];
/** Sections of the dev drawer for a screen: [title, [[label, key], ...], folded] each. */
function devSections(scr){
 if(scr==='title')return [['Start',[['Quick start: built village','quick']]]];
 if(scr==='village'||scr==='embark')return [...DEV_CAMPAIGN.slice(0,3),...devHireSec(),
  ...DEV_CAMPAIGN.slice(3),devPlacesSec(),...devSitesSec()];
 if(scr==='combat')return [['Fight',[['Win now','win'],['Kill one foe','kill1'],['Foes to 1 HP','foes1'],['Lose (party dies)','lose'],
   ['A foe casts its shadow','omen']]],['Party',[['Heal & calm party','phealth'],['+40 stress (resolve test)','stress']]],
  devStageSecs('road')[0]];
 if(scr==='road')return [['Road',[['Travel to next camp','nextCamp'],['Next crossroads','step'],['Ambush now','ambush']]],
  DEV_PARTY,...devStageSecs(scr),DEV_END];
 if(scr==='estate'){ const [rooms,...more]=devStageSecs(scr); return [rooms,DEV_PARTY,...more,DEV_END]; }
 return [];
}
const DEV_TITLES={title:'Title',village:'Village',embark:'Road Gate',road:'Mountain Road',combat:'Combat',summary:'Summary'};
/** A long section: only its name until it is tapped. */
function devFold(t,body){ const open=DEVM.show.includes(t);
 const name=uiBtn({label:`${open?'▾':'▸'} ${t}`,act:'devShut',a1:t,size:'sm',flat:true,attrs:`aria-expanded="${open}"`});
 return `<section class="dev-sec"><h3>${name}</h3>
  <div class="dev-body"${open?'':' hidden'}>${body}</div></section>`; }
function devShut(t){ const S=DEVM.show,i=S.indexOf(t); if(i<0)S.push(t); else S.splice(i,1); devMenuRender(); }
function devSec(t,items,folded=false){ if(!items.length)return '';
 const row=`<div class="dev-row">${items.map(([label,key])=>uiBtn({label,act:'devDo',a1:key,size:'bar',
  tone:key==='lose'||key==='endBad'?'danger':''})).join('')}</div>`;
 return folded?devFold(t,row):`<section class="dev-sec"><h3>${t}</h3>${row}</section>`; }
function devMenuHTML(scr){ const sec=devSec;
 const general=[];
 if(UI.screen==='expedition')general.push(['Speed ×1','sp1'],['Speed ×2','sp2'],['Speed ×4','sp4']);
 if(G)general.push(['Delete save','wipe']); general.push(['Hide Dev','hide']);
 const page=devSections(scr),lineup=(scr==='road'||scr==='estate')&&EXP&&EXP.party.length>0;
 const x=uiX('devToggle');
 return `<div class="dev-head"><b>DEV · ${DEV_TITLES[scr]||devShort(missionLocation(mission()))}</b>${x}</div>
  ${G?`<p class="dev-info">Week ${G.week} · ${G.gold}g · ◆${G.crests} · ♟${G.busts} · best camp ${G.path.best||0}${
   EXP&&UI.screen==='expedition'?` · depth ${EXP.depth||0} · light ${Math.round(EXP.torch)}`:''}</p>`:''}
  ${devLevelsHTML()}${page.map(([t,it,f])=>sec(t,it,f)).join('')}${lineup?devLineupHTML()+devFoesHTML():''}
  ${sec('Music',[['As the place','mus_'],...Object.keys(THEMES).map(k=>[k,'mus_'+k])],true)}
  ${sec('Performance',DSTAT.on?[['Stats off','stats'],['Copy report','statsCopy'],['Start over','statsNew'],
   ['Test tone','sndTone']]:[['Stats on screen','stats']])}
  ${sec('General',general)}`; }
function devMenuRender(){ const p=$('#dev-panel'); if(!p||!DEVM.open)return;
 DEVM.scr=devScreen(); p.innerHTML=devMenuHTML(DEVM.scr); }
/** Build (or remove) the floating pill + drawer; they live on <body>, outside #app, so screen renders never wipe them. */
function devMenuMount(){
 let root=$('#dev-root');
 if(!DEVM.on){ if(root)root.remove(); return; }
 if(!root){ root=document.createElement('div'); root.id='dev-root'; document.body.appendChild(root); }
 root.innerHTML=uiBtn({label:'Dev',act:'devToggle',size:'bar',round:true,id:'dev-fab',pressed:DEVM.open,
  aria:'Developer menu',title:'Developer menu (Ctrl+Shift+D)'})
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
/** Place the pill bottom right, above whatever owns the bottom edge (the village bar, the expedition dock and the message on it,
    the Road Gate bar). Sets --dev-x / --dev-y (px from right / bottom). */
function devPlace(){ const r=$('#dev-root'),fab=$('#dev-fab'); if(!r||!fab)return;
 const dk=$('#vdock')||(UI.screen==='expedition'&&$('#dock')),m=$('#msg.show.low'),x=10;
 const y=dk?innerHeight-(m||dk).getBoundingClientRect().top+10:20;
 r.style.setProperty('--dev-x',Math.round(x)+'px'); r.style.setProperty('--dev-y',Math.round(y)+'px'); }
DEVM.tick=window.setInterval(()=>{ devPlace(); if(DEVM.open&&devScreen()!==DEVM.scr)devMenuRender(); },400);
 // check-ok (real-time UI poll)
devMenuMount();
/* controls reachable via data-act (see core.js registerFns) */
registerFns({devDo, devToggle, devSlot, devSetClass, devShut});
