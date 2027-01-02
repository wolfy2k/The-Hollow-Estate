/* The Hollow Estate · js/scene-ahead.js
   What the party meets next is made ready before it comes: the finds, camps and shelters behind the boards of the signpost, the
   objects of the rooms next door, the foes that may wait there. One line of jobs, soonest needed first, worked off a few
   milliseconds at a time in the pauses between frames, so no frame ever has to paint a whole object or cut out a whole foe.
   What is still not ready when it must be shown (the party hurried) is finished in view, a small step a frame. What nobody had
   lined up at all is a mistake: the perf suite fails on it (AHEAD.missed).
   Why: docs/PERFORMANCE.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** q: the jobs {key, step}; step(ms) works for about ms and tells whether it is done (or gives the jobs that follow from it, or
 *  null: it waits for the browser). bakes: while a prop is asked what it needs (aheadProp), the sprites it would have to paint;
 *  nest: >0 while a sprite is painted (campPaint); late: how many things were shown before they were ready; missed: those of them
 *  that no job was going to make. share: ms of a slice, kept by aheadPace; beat, busy: how long a frame takes on
 *  average when left alone and after work; did: frames that may still pay for the last work (the browser paints it at the end of the
 *  next one); hush: frames to leave alone now, to know the beat; owed: ms it may still use (a step can take longer than its slice,
 *  then the next frames are left alone); turn: counts the slices. */
const AHEAD={q:/** @type {{key:string,step:(ms:number)=>any}[]} */([]),on:false,nest:0,bakes:/** @type {any[]|null} */(null),late:0,
 share:4,beat:17,busy:17,last:0,did:0,hush:0,owed:0,turn:0,missed:/** @type {string[]} */([])};
/** Something is on stage before it is ready. jobs: the kind of job that would have made it. */
function aheadLate(what,due,jobs){ AHEAD.late++; if(due||AHEAD.q.some(j=>jobs.test(j.key))||AHEAD.missed.length>40)return;
 AHEAD.missed.push(what); }
/** Add a job to the line, unless it stands there already. */
function aheadJob(key,step){ if(!AHEAD.q.some(j=>j.key===key))AHEAD.q.push({key,step}); aheadGo(); }
/** A picture (pic: a function that asks picOf for it) before anything that is painted with it: waited for at most six seconds. */
function picAhead(key,pic){ let t0=0; aheadJob(key,()=>{ const now=performance.now(); t0=t0||now; return !!pic()||now-t0>6000||null; }); }
/** Told of every frame. Do frames after work take longer than frames left alone? Then the next pauses are used less (what is painted
 *  costs time again when the browser puts it on the canvas, and a slow phone is slow at that); if not, more. Averages, for on a
 *  phone that is slow by itself single frames come late all the time, whoever works. */
function aheadPace(now){ const A=AHEAD,ms=now-A.last; A.last=now; if(ms<=0||ms>250)return; const at=clamp(ms,6,120);
 if(!A.did){ A.beat+=(at-A.beat)*.15; if(A.hush)A.hush--; return; }
 A.did--; A.busy+=(at-A.busy)*.15; const least=clamp(A.beat*.15,2.5,6); // less, and a slow phone met everything unprepared
 A.share=A.busy>A.beat*1.08?Math.max(least,A.share*.85):Math.min(8,A.share+.2); }
/** A slice of work right after a frame of the stage (called by its loop), a quarter as much while the party walks or fights.
 *  Not in requestIdleCallback: a busy phone has next to no idle time to give, there one foe took four seconds. */
function aheadFrame(){ const A=AHEAD; if(!A.q.length||A.hush)return;
 A.owed=Math.min(12,A.owed+A.share*aheadPart()); if(A.owed<=0)return;
 if(!_aheadMsg){ _aheadMsg=new MessageChannel(); _aheadMsg.port1.onmessage=()=>{ const t=performance.now(); A.did=2;
  if(++A.turn%20===0)A.hush=4; aheadWork(Math.min(A.owed,A.share)); A.owed-=performance.now()-t; }; }
 _aheadMsg.port2.postMessage(0); }
/** Which part of the slice to use now. All of it while the party stands and reads the signpost; a quarter while it walks or fights,
 *  when a late frame shows; nothing then for foes and the map, unless it walks to a fight. */
function aheadPart(){ const s=scene(),leg=EXP&&EXP.roadLeg,T=/** @type {any} */(leg||s.transit);
 if(!EXP||!T&&!EXP.combat&&!(s.walking>.05))return 1; const to=T&&T.to!=null?EXP.map.rooms[T.to]:null;
 return to&&/battle|boss/.test(to.type)||!/^(figure:assets\/e-|map|mountains|burn)/.test(AHEAD.q[0].key)?.25:0; }
let _aheadMsg=/** @type {MessageChannel|null} */(null);
function aheadWork(ms){ const end=performance.now()+ms; while(AHEAD.q.length&&performance.now()<end&&aheadStep(end-performance.now())); }
/** No stage yet, so nothing moves: work off the line in the pauses of the page (not while the player waits for the village). */
function aheadGo(){ if(AHEAD.on||!AHEAD.q.length||scene().raf)return; AHEAD.on=true; const w=/** @type {any} */(window);
 const go=idle=>{ AHEAD.on=false; if(!scene().raf&&!VREADY.on)aheadWork(idle?clamp(idle.timeRemaining(),4,16):8); aheadGo(); };
 if(w.requestIdleCallback)w.requestIdleCallback(go,{timeout:80}); else setTimeout(go,16); } // check-ok: not game flow
/** One step of the first job; false: it has to wait. */
function aheadStep(ms){ const j=AHEAD.q[0]; let r=/** @type {any} */(true);
 try{ r=j.step(ms); }catch(e){ console.warn('Hollow Estate:',e); }
 if(r){ AHEAD.q.shift(); if(Array.isArray(r))AHEAD.q.unshift(...r); } return r!==null; }
/** Work off a line of jobs for ms; true: nothing is left of it. */
function lineDone(jobs,ms){ for(const end=performance.now()+ms;jobs.length&&performance.now()<end;){
 const r=jobs[0].step(end-performance.now()); if(r)jobs.shift(); if(Array.isArray(r))jobs.unshift(...r); if(r===null)break; }
 return !jobs.length; }
/** Do all steps of a piece of work (a generator) at once; its result. */
function runSteps(it){ let r; do r=it.next(); while(!r.done); return r.value; }
let _aheadG=/** @type {any} */(null);
/** The job of a prop: run its drawing code once into nowhere to learn which sprites it needs, then paint these step by step. */
function aheadProp(key,draw){ aheadJob('prop:'+key,()=>{ const s=scene(),n=s._lightQ?s._lightQ.length:0,list=AHEAD.bakes=[];
 const g=_aheadG||(_aheadG=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d'));
 g.save(); STILL.inside++;
 try{ draw(g); }finally{ g.restore(); STILL.inside--; AHEAD.bakes=null; if(s._lightQ)s._lightQ.length=n; }
 return list.map(b=>{ b.due=true; return{key:'bake:'+b.key,step:()=>campBakeStep(b)||(b.wide?null:false)}; }); }); }
/** The party's own figures and the brushwork all objects share: lined up while the party packs, so the first steps are not disturbed. */
function partyAhead(heroes){ if(!_layoutKey)setLayout(innerWidth,innerHeight); // before the first expedition: how tall will they stand?
 aheadJob('press',pressWarm); heroes.forEach(h=>pressAhead(`assets/h-${h.cls}.webp`,()=>pressFH(L.sprite*(1+CAMP_TALL),true)));
 aheadJob('brush',()=>paintTileStep()); }
/** Line up all that may come next, soonest first. Call it whenever the party arrives somewhere, sets out or has won a fight.
 *  road: the find it will meet on the way; to: the room it walks to. */
function stageAhead(road='',to=-1){ if(!EXP||!EXP.map||UI.screen!=='expedition')return; const ext=isExterior();
 AHEAD.q.length=0; _departAt='';
 const leg=EXP.roadLeg,next=leg?[leg.to]:to>=0?[to]:EXP.map.adj[EXP.room]||[];
 const rooms=[EXP.room,...next].map(id=>EXP.map.rooms[id]).filter(Boolean);
 if(ext||summitOn())landAhead(); else{ PICS.delete('assets/land.webp'); // 8 MB of trees no room needs
  if(!mineOn()&&!prisonOn())picAhead('leaves',intLeavesPic); }
 inkAhead(); partyAhead(partyHeroes());
 if(road)aheadProp('road:'+road,g=>drawExteriorObject(g,0,EXP.room,0,false,1,road));
 if(ext)aheadProp('scenery',extSceneryAhead);
 const posts=ext||summitOn();
 for(const r of rooms)aheadProp(r.id+r.type+(r.curio||'')+!!r.cleared,g=>{ if(posts)drawSignpost(g,0,r.id,0,false);
  if(ext)drawExteriorObject(g,0,r.id,0,false); else drawRoomObject(g,0,r.id,0,false); });
 if(!ext&&posts)summitAhead(rooms.map(r=>r.id));
 if(!posts)for(const r of rooms){ const back=r.id===EXP.room?intBackId(r.id):intBackAfter(r.id); intAhead(r.id,back);
  if(r.type==='boss'&&prisonOn())freedAhead(r.id,back); }
 aheadJob('burn',()=>!!burnField()); aheadJob('spells',fxAheadStep);
 aheadJob('summary',()=>{ summaryArtAhead(); return true; }); if(ext)extCountryAhead();
 const foes=new Set(rooms.filter(r=>r.id!==EXP.room||!r.cleared).flatMap(foePool));
 if(foeLevel()>=TUNE.superior.from)for(const k of [...foes])if(SUP_ART.includes(k))foes.add(foePic(k,true)); // one may stand out (supRise)
 if(EXP.combatState)for(const e of EXP.combatState.enemies)foes.add(foePic(e.key,e.sup)); // a fight broken off by closing the game
 for(const k of [...foes].slice(0,PRESS_KEEP-4)){ const key=k.replace('-sup',''),{big,small}=ENEMIES[key];
  pressAhead(`assets/e-${k}.webp`,()=>pressFH(UH({side:'enemy',key,big,small,sup:k!==key}),false)); }
 if(ext)EXP.map.rooms.forEach(r=>{ if(r.who&&!r.visited)personPic(r.who); });
 if(ext&&!leg)roadMapAhead(); else if(!ext)planMapAhead(); }
/** Jobs for a stage that is not there yet: `line` lines them up, and each of them sees the game as `there` [G, EXP, screen] for that
 *  moment; so does a job that one of them lines up on the way. They are of no more use once `on` is false. Their keys start with `as`, and
 *  of those lined up on the way with `behind:`, so the game itself can line up its own. */
function aheadBehind(as,there,on,line){ const inside=f=>{ const g=G,exp=EXP,scr=UI.screen; [G,EXP,UI.screen]=there;
  try{ return f(); }finally{ G=g; EXP=exp; UI.screen=scr; } };
 const behind=j=>({key:as+j.key,step:ms=>{ if(!on())return true; const n=AHEAD.q.length,r=inside(()=>j.step(ms));
  for(let i=n;i<AHEAD.q.length;i++)AHEAD.q[i]=behind({key:'behind:'+AHEAD.q[i].key,step:AHEAD.q[i].step});
  return Array.isArray(r)?r.map(behind):r; }});
 const now=AHEAD.q; AHEAD.q=[]; try{ inside(line); }
 finally{ AHEAD.q=[...now,...AHEAD.q.map(behind).filter(j=>!now.some(k=>k.key===j.key))]; } aheadGo(); }
/** While the title shows: get the saved game ready behind it, so Continue opens on a finished picture. Once the title is gone,
 *  startLoop and renderVillage line up their own, and take over what is done. */
function savedAhead(){ const g=load(),exp=g&&g.expedition&&!g.expedition.over?g.expedition:null,press=()=>aheadJob('press',pressWarm);
 if(!g||exp)press(); if(!g)return;
 aheadBehind('',[g,exp,exp?'expedition':'summary'],()=>UI.screen==='title',()=>exp?stageAhead():villageAhead());
 if(!exp)press(); } // Continue opens the village: its ground first, the figures of the road after it
let _departAt='';
/** While the party packs for a quest in a place: the pictures of its rooms, so the first of them is painted with them at once. */
function placeAhead(m){ if(_departAt===m.id)return; _departAt=m.id; AHEAD.q=AHEAD.q.filter(j=>!j.key.startsWith('depart:'));
 const exp=/** @type {any} */({mode:'interior',missionId:m.id,party:[]});
 aheadBehind('depart:',[G,exp,'expedition'],()=>UI.screen==='hub'&&_departAt===m.id,inkAhead); }
/** While the party packs for the road: the camp (0 = the village edge) it sets out from, so the first step finds it painted.
 *  Its map is only drawn when it leaves, so an unknown one is stood in for: the place itself does not hang on it. */
function departAhead(camp){ const kept=(G.path.depart||{})[camp],at=[camp,!!kept,FLOOR,VW].join('|');
 if(at===_departAt)return; _departAt=at;
 const d=kept?kept.rooms[0].depth:campDepthOf(camp,null),type=camp>0?'milestone':'entrance';
 const map=kept||{rooms:[{id:0,x:d,y:0,type,depth:d,camp,visited:true,cleared:true,curio:null}],edges:[],adj:[[]],depth:[d]};
 const exp=/** @type {any} */({mode:'exterior',map,room:0,depth:d,maxDepth:d,camp,startCamp:camp,party:[],prov:{},torch:100,storm:0});
 AHEAD.q=AHEAD.q.filter(j=>!j.key.startsWith('depart:'));
 aheadBehind('depart:',[G,exp,'expedition'],()=>UI.screen==='hub'&&_departAt===at,()=>{ inkAhead(); aheadProp('scenery',extSceneryAhead);
  aheadProp('start',g=>{ drawExteriorObject(g,0,0,0,false); extSnowBase(g,0,0,44,15); }); // and the drift by its signpost
  aheadJob('burn',()=>!!burnField()); extCountryAhead(); }); }
