/* The Hollow Estate · js/dev-stage.js
   Dev menu, what is met on an expedition, on demand: rooms of a place, people and finds of the road, any foes, any light, the shadow of a
   big attack. The lists are read from the game's tables, so what is added there shows up here by itself.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html (after js/dev-menu.js). */
'use strict';
const DEVF_MAX=4; // the ranks of the foes
const DEVF={foes:/** @type {string[]} */([])};
/* ---------- light ---------- */
/** One light of each band: [name, key, light]. */
const DEV_LIGHTS=/** @type {[string,string,number][]} */([['Radiant','lt4',100],['Bright','lt3',TUNE.torch.radiant-10],
 ['Dim','lt2',TUNE.torch.bright-10],['Flickering','lt1',TUNE.torch.dim-10],['Pitch Black','lt0',0]]);
function devSetLight(n){ EXP.torch=n; if(isExterior())roadLook(); devDone('light '+n); }
/* ---------- a place: rooms ---------- */
function devStill(){ if(!scene().busy&&!EXP.combat&&!EXP.roadLeg&&!EXP.over)return true;
 toast('DEV · wait until the party stands still'); return false; }
/** The kinds of rooms the party can be put into: what it says, and which rooms fit. */
const DEV_ROOMS=/** @type {Record<string,[string,(r:Room)=>boolean]>} */({
 boss:['Last room (boss / prisoner)',r=>r.type==='boss'],peak:['Summit cross',r=>!!r.peak],alpha:['White Alpha',r=>alphaWaits(r)],
 beacon:['Weather cross',r=>r.type==='curio'&&!!findCurio(r.curio).beacon],battle:['Foes',r=>r.type==='battle'&&!r.alpha],
 curio:['Curio',r=>r.type==='curio'&&!findCurio(r.curio).beacon],treasure:['Stash',r=>r.type==='treasure'],
 rest:['Rest',r=>r.type==='rest']});
const devRoomLeft=k=>EXP.map.rooms.find(r=>r.id!==EXP.room&&!r.cleared&&!(k==='peak'&&r.visited)&&DEV_ROOMS[k][1](r));
/** Stand in the next room of a kind that is still to be dealt with; what waits there happens, as if the party had walked in. */
async function devRoom(k){ if(!devStill())return; const to=devRoomLeft(k),s=scene(); if(!to)return;
 devMenuClose(); to.parent=EXP.prevRoom=EXP.map.adj[to.id][0]; EXP.room=to.id; EXP.turns++;
 resetSceneAfterRun(); s.curioChoice=false; s.enterT=1; stageAhead();
 if(!to.visited){ to.visited=true; if(foesWait(to))to.owed=true; else EXP.explored++; }
 summitEnter(to); routeStop(); save(); updateHUD(); checkObjective();
 if(foesWait(to))await foesStir(to); else narrate(roomFlavor(to),3800); }
/** The quest's count is full, whatever it counts. A boss or gaolers have to be beaten: their room and "Win now". */
function devObjective(){ const m=mission(); if(EXP.objectiveDone){ toast('DEV · the objective is done already'); return; }
 if(m.objective==='gather')EXP.relics=m.need;
 else if(m.objective==='explore'||m.objective==='race')EXP.explored=Math.max(EXP.explored,m.need);
 else EXP.goal=m.objective==='ascent'?1:m.need;
 checkObjective(); devDone('objective done'); }
/** The storm of a race stands one step before its worst; the next step breaks it. */
function devBlizzard(){ EXP.storm=TUNE.summit.stormHard-1; summitStormStep(); devDone('the blizzard is here'); }
/* ---------- finds and people ---------- */
/** The next stop of the road becomes this, and the party arrives there. */
async function devStop(what){ if(!devRoadReady())return null; const r=EXP.map.rooms[(EXP.map.adj[EXP.room]||[]).find(id=>
  EXP.map.rooms[id].type!=='milestone')]; if(!r){ toast('DEV · the next stop is a camp: travel past it first'); return null; }
 Object.assign(r,{curio:null,who:undefined,fled:null,cleared:false},what);
 if(r.who==='gambler')wagerRoll(r,Math.max(1,stretchOf(r.depth)));
 devMenuClose(); await arriveExterior(r.id); return r; }
/** On the road the next stop, in a place this very room. */
function devFindCurio(key){ if(isExterior()){ devStop({type:'curio',curio:key}); return; }
 if(!devStill())return; const r=EXP.map.rooms[EXP.room]; Object.assign(r,{type:'curio',curio:key,cleared:false});
 devMenuClose(); scene().curioChoice=false; stageAhead(); devDone('here: '+findCurio(key).n); }
/* ---------- any foes ---------- */
function devFoe(k){ const F=DEVF.foes; if(k==='')F.length=0; else if(F.length<DEVF_MAX)F.push(k); else toast('DEV · four foes at most');
 devMenuRender(); }
/** They stand here (in a place) or at the next stop (on the road). */
function devFoesFight(){ const keys=[...DEVF.foes].sort((a,b)=>backOf(a)-backOf(b)); if(!keys.length)return;
 const fled=keys.map(key=>({key,hp:9999}));
 if(isExterior()){ devStop({type:'battle',threat:2,fled}); return; }
 if(!devStill())return; Object.assign(EXP.map.rooms[EXP.room],{type:'battle',cleared:false,fled});
 devMenuClose(); enterRoomCombat(); }
function devFoesHTML(){ const F=DEVF.foes,b=(label,act,a1,o={})=>uiBtn({label,act,a1,size:'bar',...o});
 const go=F.length?b(`Fight: ${F.map(k=>ENEMIES[k].name).join(', ')}`,'devDo','foesGo',{tone:'primary'})+b('Clear','devFoe','')
  :'<span class="dev-info">Pick up to four, bosses too.</span>';
 return devFold('Fight any foes',`<div class="dev-row">${go}</div>
  <div class="dev-row dev-classes">${Object.keys(ENEMIES).map(k=>b(ENEMIES[k].name,'devFoe',k,{pressed:F.includes(k)})).join('')}</div>`); }
/** A foe casts its shadow now: the first one here that has a big attack, meant for whom the game would choose, else for the front. */
function devOmen(){ const C=devCombatReady(); if(!C)return; const u=C.enemies.find(e=>!e.dead&&FOE_KIND[e.key]),h=liveHeroes();
 if(!u||C.omen){ toast(u?'DEV · a shadow lies there already':'DEV · nobody here has a big attack'); return; }
 const kind=FOE_KIND[u.key],wind=kind==='wind',p=omenPlan(u)||{kind,to:wind?null:h[0].uid,dest:kind==='drag'?h.length:0};
 C.omen={by:u.uid,...p,acts:0,age:0,fast:false}; C.omenGone=null; u.nextSkill=null; const say=omenSay(C.omen); if(say)msgLine(say);
 devDone(u.name+' casts its shadow'); }
/* ---------- the sections ---------- */
const devCurioList=()=>isExterior()?EXT_CURIOS:curioTable(mission());
/** What can be met here: [title, [[label, key]…], folded]. */
function devStageSecs(scr){ const light=['Light',DEV_LIGHTS.map(([n,k])=>[n,k])];
 const finds=[scr==='road'?'Find at the next stop':'Curio in this room',
  devCurioList().map(c=>[c.n,'curio_'+c.key]),true];
 if(scr==='road')return [light,['Meet at the next stop',Object.keys(PEOPLE).map(k=>[PEOPLE[k].n,'meet_'+k]),true],finds];
 const m=mission(),rooms=Object.keys(DEV_ROOMS).filter(devRoomLeft).map(k=>[DEV_ROOMS[k][0],'room_'+k]);
 return [['Go to the next…',rooms],['Quest',[...(bossObjective(m)?[]:[['Objective done','obj']]),['Reveal map','reveal'],
  ['Fight in this room','fight'],...(m.objective==='race'?[['Blizzard now','storm']]:[])]],light,finds]; }
Object.assign(DEV_ACTS,{obj:devObjective, storm:devBlizzard, foesGo:devFoesFight, omen:devOmen,
 ...Object.fromEntries(DEV_LIGHTS.map(([,k,n])=>[k,()=>devSetLight(n)])),
 ...Object.fromEntries(Object.keys(DEV_ROOMS).map(k=>['room_'+k,()=>devRoom(k)])),
 ...Object.fromEntries(Object.keys(PEOPLE).map(k=>['meet_'+k,()=>devStop({type:'person',who:k})])),
 ...Object.fromEntries([...EXT_CURIOS,...CURIOS,...PRISON_CURIOS,...LOCATIONS.flatMap(l=>l.curios||[])]
  .map(c=>['curio_'+c.key,()=>devFindCurio(c.key)]))});
registerFns({devFoe});
