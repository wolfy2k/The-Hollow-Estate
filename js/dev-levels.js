/* The Hollow Estate · js/dev-levels.js
   Dev menu, the tab "Levels": your own village and heroes walk straight into any quest of any place, or onto the road from any camp,
   from whatever screen you are on. The campaign as it was before the first jump is kept aside (DEVL_KEY): "Undo tests" brings it back,
   "Keep results" lets the tests count. Places, missions and camps are read from the game's tables, so a new one shows up by itself.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html (after js/dev-menu.js). */
'use strict';
const DEVL_KEY='hollow-dev-before';
/** at: the open place ('road' or a location's id);
    team: how the heroes go (DEVL_TEAMS); gate: choose the party at the Road Gate first. */
const DEVL={at:'estate',team:'asis',gate:false};
const DEVL_TEAMS={asis:'As they are',rested:'Healed & calm',fit:'Strong enough'};
/* ---------- the campaign before the tests ---------- */
/** The campaign kept aside, or null: {week, salt, raw: the save as text}. */
function devKept(){ try{ const k=JSON.parse(localStorage.getItem(DEVL_KEY)||'null'); return k&&k.raw?k:null; }catch(e){ return null; } }
/** Keep the campaign as it stands (on the title: as it is saved, an open expedition too), unless a test of this same campaign
    already did. False = the browser has no room for it. */
function devKeep(){ if(UI.screen!=='title')save(); const k=devKept(); if(k&&k.salt===G.salt)return true;
 try{ localStorage.setItem(DEVL_KEY,JSON.stringify({week:G.week,salt:G.salt,raw:localStorage.getItem(SAVE_KEY)})); return true; }
 catch(e){ return false; } }
function devUndo(){ const k=devKept(); if(!k||!devIdle())return;
 confirmModal(`DEV: put the campaign back to Week ${k.week}, as it was before the first test? What happened since is forgotten.`,()=>{
  localStorage.setItem(SAVE_KEY,k.raw); localStorage.removeItem(DEVL_KEY); closeModal(); devLeave(); UI.vReturn=null; continueGame();
  devMenuMount(); toast('DEV · back to Week '+k.week+', before the tests'); },'Put it back'); }
function devKeepResults(){ localStorage.removeItem(DEVL_KEY); devMenuMount(); toast('DEV · the tests count: this is your campaign now'); }
/* ---------- the jump ---------- */
/** Nothing is moving that could finish on the next stage. */
function devIdle(){ const on=UI.screen==='expedition'&&EXP&&!EXP.over,C=on&&EXP.combat;
 const busy=replaying()||(C?C.phase!=='player'||C.ending:on&&scene().busy);
 if(busy)toast('DEV · wait until '+(C?'it is your turn':'the party stands still')); return !busy; }
/** Off the stage, wherever the party was. */
function devLeave(){ UI.gateGo=null; EXP=null; resetSceneAfterRun(); UI.vBoardOpen=false; UI.screen='hub'; }
/** A place is found, as reaching its camp would. */
function devFind(l){ G.locations[l.id]='discovered'; G.path.best=Math.max(G.path.best||0,locationCamp(l)); revealInitialQuests(); }
/** A quest can be entered now. A rescue already won holds somebody again: whoever is still missing, else anybody. */
function devPost(m){ const l=missionLocation(m),q=G.quests; if(!l)return; devFind(l);
 if(!q.revealed.includes(m.id))q.revealed.push(m.id); if(m.id==='boss')G.bossUnlocked=true;
 if(m.objective!=='captive'||q.captives[m.id])return;
 q.cleared=q.cleared.filter(id=>id!==m.id); assignCaptives(q);
 if(!q.captives[m.id]){ const c=pick(q.freed.length?q.freed:HERO_QUEST_CLASSES); q.freed=q.freed.filter(x=>x!==c); q.captives[m.id]=c; } }
/** The four who would go: the party on stage or the one of the Road Gate, gaps filled from the roster (resting and working ones last);
    null = nobody left. */
function devGoers(){ const from=EXP&&!EXP.over?EXP.party:openingParty();
 const ok=id=>{ const h=id&&heroById(id); return h&&heroReady(h)?id:null; };
 const slots=[0,1,2,3].map(i=>ok(from[i])),best=(a,b)=>+heroReady(b)-+heroReady(a)||b.level-a.level;
 const left=[...G.roster].sort(best).map(h=>h.id).filter(id=>!slots.includes(id));
 return slots.map(id=>id||left.shift()||null); }
/** The same four, newcomers where the roster has too few. */
function devTeam(){ return devGoers().map((id,i)=>{ if(id)return id;
 const h=newHero(['knight','warden','hunter','cantor'][i]); h.stress=0; G.roster.push(h); return h.id; }); }
/** Heroes who march: up from their beds and works; `rested` and `fit` whole and calm; `fit` raised until the game calls the quest Fair
    (or there is nothing left to raise). */
function devReady(ids,m,camp){ const hs=ids.map(heroById);
 for(const h of hs){ h.resting=false; h.restAt=null; h.work=null; if(h.hp<=0)h.hp=maxHp(h); if(DEVL.team!=='asis')devMend(h); }
 if(DEVL.team!=='fit')return;
 const top={level:maxHeroLevel(),weapon:TUNE.shop.gearCap,armor:TUNE.shop.gearCap,skill:TUNE.shop.gearCap},rec=missionRec(m);
 const fair=()=>{ const f=m.mode==='exterior'?roadFitAt(ids,camp):partyFit(m,ids); return !f||FIT_LABELS.indexOf(f.label)<2; };
 for(const h of hs)if(rec)h.level=Math.max(h.level,rec[0]-1);
 for(let n=0;n<40&&!fair();n++)for(const h of hs){ // the weakest side of each hero first
  const k=Object.keys(top).filter(x=>h[x]<top[x]).sort((a,b)=>h[a]-h[b])[0]; if(k)h[k]++; }
 for(const h of hs){ h.xp=Math.max(h.xp,xpForLevel(h.level)); h.hp=maxHp(h); } }
/** At least the usual pack for this trip lies in the storehouse. */
function devStock(m){ const p=suggestedProv(m); for(const k in p)G.store[k]=Math.max(G.store[k]||0,p[k]); }
/** THE jump: a mission's id, or 'exterior' from camp `camp`. */
function devGo(id,camp){ const m=MISSIONS.find(x=>x.id===id),c=Math.max(0,+camp||0); if(!m||!devIdle())return;
 if(!G){ if(!(G=load()))return; muted=!!G.muted; applySettings(); audio(); } // from the title: the saved campaign
 if(!devKeep()){ toast('DEV · no room to keep your campaign safe: nothing was started'); return; }
 const ids=devTeam(); if(EXP&&!EXP.over)returnPack(); // what the party carried goes home first
 devLeave(); closeModal(); devPost(m); devStock(m);
 if(m.mode==='exterior')G.path.best=Math.max(G.path.best||0,c);
 devReady(ids,m,c); DEVM.open=false;
 if(DEVL.gate){ G.party=ids; G.last=null; if(m.mode==='exterior'){ gotoEmbark(); UI.mission=m.id; pickStart(c); }else embarkQuest(m.id); }
 else { UI.party=[...ids]; UI.mission=m.id; UI.startCamp=c; UI.prov=suggestedPack(); startExpedition(); }
 save(); devMenuMount(); }
/* ---------- the tab ---------- */
const devShort=l=>l.n.replace(/^The /,'');
/** The places in the order of the road. */
const devPlaces=()=>[...LOCATIONS].sort((a,b)=>locationCamp(a)-locationCamp(b));
/** Camps worth starting from: the edge, the first camp of every region and of every place, and your best. */
function devStarts(){ const X=TUNE.exterior,best=G?pathBest():0;
 return [...new Set([0,1,best,...X.regions.map(r=>r.from),...LOCATIONS.map(locationCamp)])].sort((a,b)=>a-b); }
/** How hard it is for these heroes as they are now, and that they will be raised ('' = not four, or no campaign yet). */
function devFitTag(ids,m,camp){ if(ids.length!==4)return ''; const f=m.mode==='exterior'?roadFitAt(ids,camp):partyFit(m,ids);
 const i=f?FIT_LABELS.indexOf(f.label):0;
 return f?`<em class="fit-${i}">${f.label}${DEVL.team==='fit'&&i>1?' · will be raised':''}</em>`:''; }
/** One way to go, the whole line is the button. */
const devRow=(name,note,tag,a1,a2='')=>`<div class="dev-line" tabindex="0" role="button" data-act="devGo" data-a1="${a1}" data-a2="${a2}">
  <b>${name}</b><small>${note}</small>${tag}</div>`;
function devQuestRows(ids){ const road=MISSIONS.find(m=>m.mode==='exterior');
 if(DEVL.at==='road')return devStarts().map(c=>{ const l=locationAtCamp(c),note=l?devShort(l):c&&G&&c===pathBest()?'your best':'';
  return devRow(c?'Camp '+c:'Village edge',note,devFitTag(ids,road,c),'exterior',c); }).join('');
 const kind=m=>m.objective==='boss'?'boss · ':m.objective==='captive'?'rescue · ':'';
 const note=m=>`${kind(m)}${m.rooms} rooms${missionRec(m)?` · Level ${recSpan(missionRec(m))}`:''}${questCleared(m.id)?' · ✓':''}`;
 return locationById(DEVL.at).missions.map(id=>MISSIONS.find(m=>m.id===id))
  .map(m=>devRow(m.n,note(m),devFitTag(ids,m,0),m.id)).join(''); }
/** While a campaign is kept aside: on every tab, so that nobody plays on in earnest without knowing. */
function devKeptHTML(){ const k=devKept(); return k?`<div class="dev-kept"><span>Testing · Week ${k.week} is kept</span>${
  devChip('Undo tests','undo')}${G?devChip('Keep results','keep'):''}</div>`:''; }
function devLevelsHTML(){ if(!G&&!localStorage.getItem(SAVE_KEY))return '<p class="dev-info">No campaign yet: start one first.</p>';
 const place=(id,label,pic)=>devTile({pic,label,act:'devLevel',a1:'at',a2:id,on:DEVL.at===id});
 const ids=G?devGoers().filter(Boolean):[];
 const team=Object.entries(DEVL_TEAMS).map(([k,label])=>({label,act:'devLevel',a1:'team',a2:k,size:'chip',pressed:DEVL.team===k}));
 return `<section class="dev-sec dev-levels"><div class="dev-tiles dev-places">${place('road','Road','v-camp')}${
   devPlaces().map(l=>place(l.id,devShort(l),l.art)).join('')}</div></section>
  ${devPart('My heroes go…',uiPick(team,'How the heroes go'))}
  ${devPart('Tap to go',`<div class="dev-lines${DEVL.at==='road'?' two':''}">${devQuestRows(ids)}</div>`)}
  ${devPart('Who goes',`${ids.length?`<div class="dev-who">${ids.map(id=>{ const h=heroById(id);
    return `<span>${portraitHTML(h.cls)}<small>${esc(h.name.split(' ')[0])} · ${shownLevel(h)}</small></span>`; }).join('')}</div>`:''}
   <div class="dev-row">${
    uiBtn({label:'Let me choose at the Road Gate first',act:'devLevel',a1:'gate',size:'chip',pressed:DEVL.gate})}</div>`)}`; }
/** A choice in the tab: k = at | team | gate. */
function devLevel(k,v){ if(k==='gate')DEVL.gate=!DEVL.gate; else DEVL[k]=v; devMenuRender(); }
/* ---------- places and quests of the campaign (village page) ---------- */
function devFindPlace(id){ const l=locationById(id); devFind(l); devDone(l.n+' is discovered, its first quests posted'); }
function devFindAll(){ LOCATIONS.forEach(devFind); devDone('every place is discovered'); }
/** Every quest of the discovered places is on the board, bosses too. */
function devPostAll(){ const ls=questLocations(),q=G.quests;
 for(const l of ls)for(const e of questSchedule(l))if(!q.revealed.includes(e.id))q.revealed.push(e.id);
 G.bossUnlocked=q.revealed.includes('boss'); assignCaptives(q);
 devDone(ls.length?'every quest of the discovered places is posted':'discover a place first'); }
/** A boss counts as beaten: his seal is held, and the village tells of it. */
function devSeal(id){ const m=MISSIONS.find(x=>x.id===id); devPost(m); if(!questCleared(id))G.quests.cleared.push(id); devMenuClose();
 devDone(`sealed: ${m.n} (${sealsHeld()}/${sealBosses().length})`); }
function devPlacesHTML(){ const hid=devPlaces().filter(l=>!locationDiscovered(l.id)),open=sealBosses().filter(m=>!questCleared(m.id));
 return devSec('Discover',[...hid.map(l=>[devShort(l),'find_'+l.id]),...(hid.length>1?[['All places','findAll']]:[])])
  +devSec('Quests',[['Post every quest','postAll'],...open.map(m=>['Seal won: '+devShort(missionLocation(m)),'seal_'+m.id])]); }
Object.assign(DEV_ACTS,{undo:devUndo, keep:devKeepResults, findAll:devFindAll, postAll:devPostAll,
 ...Object.fromEntries(LOCATIONS.map(l=>['find_'+l.id,()=>devFindPlace(l.id)])),
 ...Object.fromEntries(sealBosses().map(m=>['seal_'+m.id,()=>devSeal(m.id)]))});
registerFns({devGo, devLevel});
