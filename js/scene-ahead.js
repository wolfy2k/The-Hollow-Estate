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
 *  that no job was going to make. share: ms of a pause it may use, kept by aheadPace; beat: the pace of frames left alone;
 *  did: frames that may still pay for its last work (the browser paints it at the end of the next one). */
const AHEAD={q:/** @type {{key:string,step:(ms:number)=>any}[]} */([]),on:false,nest:0,bakes:/** @type {any[]|null} */(null),late:0,
 share:4,beat:17,last:0,did:0,missed:/** @type {string[]} */([])};
/** Something is on stage before it is ready. jobs: the kind of job that would have made it. */
function aheadLate(what,due,jobs){ AHEAD.late++; if(due||AHEAD.q.some(j=>jobs.test(j.key))||AHEAD.missed.length>40)return;
 AHEAD.missed.push(what); }
/** Add a job to the line, unless it stands there already. */
function aheadJob(key,step){ if(!AHEAD.q.some(j=>j.key===key))AHEAD.q.push({key,step}); aheadGo(); }
/** Told of every frame: when one comes late after work was done, the next pauses are used less (what is painted costs time again when
 *  the browser puts it on the canvas, and a slow phone is slow at that); while frames come in time, more. */
function aheadPace(now){ const A=AHEAD,ms=now-A.last; A.last=now; if(ms<=0||ms>250)return;
 if(!A.did){ A.beat=clamp(Math.min(ms,A.beat*1.02),7,40); return; }
 A.did--; A.share=ms>A.beat*1.4?Math.max(1,A.share*.6):Math.min(8,A.share+.3); }
/** Work off the line in the pauses between frames. */
function aheadGo(){ if(AHEAD.on||!AHEAD.q.length)return; AHEAD.on=true; const w=/** @type {any} */(window);
 const go=d=>{ AHEAD.on=false; AHEAD.did=2;
  const end=performance.now()+clamp(d&&d.timeRemaining?d.timeRemaining():4,1,scene().raf?AHEAD.share:16); // no stage yet: nothing moves
  while(AHEAD.q.length&&performance.now()<end&&aheadStep(end-performance.now())); aheadGo(); };
 if(w.requestIdleCallback)w.requestIdleCallback(go,{timeout:80}); else setTimeout(go,16); } // check-ok: not game flow
/** One step of the first job; false: it has to wait. */
function aheadStep(ms){ const j=AHEAD.q[0]; let r=/** @type {any} */(true);
 try{ r=j.step(ms); }catch(e){ console.warn('Hollow Estate:',e); }
 if(r){ AHEAD.q.shift(); if(Array.isArray(r))AHEAD.q.unshift(...r); } return r!==null; }
/** Do all steps of a piece of work (a generator) at once; its result. */
function runSteps(it){ let r; do r=it.next(); while(!r.done); return r.value; }
let _aheadG=/** @type {any} */(null);
/** The job of a prop: run its drawing code once into nowhere to learn which sprites it needs, then paint these step by step. */
function aheadProp(key,draw){ aheadJob('prop:'+key,()=>{ const s=scene(),n=s._lightQ?s._lightQ.length:0,list=AHEAD.bakes=[];
 const g=_aheadG||(_aheadG=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d'));
 g.save(); STILL.inside++;
 try{ draw(g); }finally{ g.restore(); STILL.inside--; AHEAD.bakes=null; if(s._lightQ)s._lightQ.length=n; }
 return list.map(b=>{ b.due=true; return{key:'bake:'+b.key,step:()=>campBakeStep(b)}; }); }); }
/** The party's own figures and the brushwork all objects share: lined up while the party packs, so the first steps are not disturbed. */
function partyAhead(heroes){ if(!_layoutKey)setLayout(innerWidth,innerHeight); // before the first expedition: how tall will they stand?
 heroes.forEach(h=>pressAhead(`assets/h-${h.cls}.webp`,()=>pressFH(L.sprite,true)));
 aheadJob('brush',()=>paintTileStep()); }
/** Line up all that may come next, soonest first. Call it whenever the party arrives somewhere, sets out or has won a fight.
 *  road: the find it will meet on the way; to: the room it walks to. */
function stageAhead(road='',to=-1){ if(!EXP||!EXP.map||UI.screen!=='expedition')return; const ext=isExterior(); AHEAD.q.length=0;
 const leg=EXP.roadLeg,next=leg?[leg.to]:to>=0?[to]:EXP.map.adj[EXP.room]||[];
 const rooms=[EXP.room,...next].map(id=>EXP.map.rooms[id]).filter(Boolean);
 partyAhead(partyHeroes());
 if(road)aheadProp('road:'+road,g=>drawExteriorObject(g,0,EXP.room,0,false,1,road));
 if(ext)aheadProp('scenery',extSceneryAhead);
 const posts=ext||summitOn();
 for(const r of rooms)aheadProp(r.id+r.type+(r.curio||'')+!!r.cleared,g=>{ if(posts)drawSignpost(g,0,r.id,0,false);
  if(ext)drawExteriorObject(g,0,r.id,0,false); else drawRoomObject(g,0,r.id,0,false); });
 if(!ext&&!summitOn())for(const r of rooms){ const back=r.id===EXP.room?intBackId(r.id):EXP.room; intAhead(r.id,back);
  if(PORTRAIT&&!r.cleared&&/battle|boss/.test(r.type))intAhead(r.id,back,true); }
 aheadJob('burn',()=>!!burnField()); if(ext)aheadJob('mountains',extMountainAhead);
 const foes=new Set(rooms.filter(r=>r.id!==EXP.room||!r.cleared).flatMap(foePool));
 for(const k of [...foes].slice(0,PRESS_KEEP-4)){ const {big,small}=ENEMIES[k];
  pressAhead(`assets/e-${k}.webp`,()=>pressFH(UH({side:'enemy',key:k,big,small}),false)); }
 if(ext)EXP.map.rooms.forEach(r=>{ if(r.who&&!r.visited)personPic(r.who); });
 if(ext&&!leg)roadMapAhead(); }
