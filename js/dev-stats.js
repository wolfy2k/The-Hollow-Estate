/* The Hollow Estate · js/dev-stats.js
   Numbers on screen for the developer menu: how smoothly the game runs on this very phone, and what each stutter was made of.
   Dev menu -> Performance: "Stats on screen" (remembered), "Copy report" (a text to paste somewhere), "Start over".
   While it is off nothing here runs: the game's functions are wrapped only when it is turned on, and unwrapped again after.
   The report stays on the device until somebody pastes it. How to read it: docs/PERFORMANCE.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const DSTAT_KEY='hollow-dev-stats';
/** raf, last: the clock; deep, own, notes: the game's work since the last frame, drew: was the stage drawn in it; before: the work of
 *  the frame before (a picture painted in one frame is put on the screen at the end of it, so the next one comes late); laf: long
 *  frames as the browser saw them;
 *  tap: the last touch [what, when]. */
const DSTAT={on:false,raf:0,last:0,t0:0,timer:0,deep:0,own:0,drew:false,notes:/** @type {any[]} */([]),before:/** @type {any[]} */([]),
 gaps:/** @type {number[]} */([]),owns:/** @type {number[]} */([]),beat:16.7,places:/** @type {Record<string,any>} */({}),
 work:/** @type {Record<string,number[]>} */({}),slices:/** @type {any[]} */([]),hits:/** @type {any[]} */([]),laf:/** @type {any[]} */([]),
 back:/** @type {Record<string,any>} */({}),cv:/** @type {WeakRef<HTMLCanvasElement>[]} */([]),look:/** @type {any} */(null),
 tap:/** @type {[string,number]} */(['',-1e9])};
/** The game's functions worth a name in the report: how to call the work, from the arguments. */
const DSTAT_WORK=/** @type {Record<string,(a:any[])=>string>} */({
 drawScene:()=>'scene', pressRun:()=>'figures', stillPaint:a=>'painted '+dstatStill(a[0]),
 aheadStep:()=>'ahead '+(AHEAD.q[0]||{key:''}).key,
 campBakeLate:a=>'late '+a[0].key, intRoomArt:a=>'room '+a[0], render:()=>'render', updateHUD:()=>'HUD', renderSkillBar:()=>'skill bar',
 stageAhead:()=>'line up', save:()=>'save', setLayout:()=>'layout', renderVillage:()=>'village', enterRoadAmbush:()=>'ambush',
 arriveExterior:()=>'arrive', moveExteriorTo:()=>'set out', roadMapView:()=>'road map'});
function dstatStill(s){ for(const [n,v] of STILLS)if(v===s)return n; return 'still'; }
/** Which part of the game the numbers belong to; the road by stretches of five crossroads, for it changes on the way. */
function dstatPlace(){ const scr=devScreen(),d=EXP&&EXP.depth||0,at=` ${Math.floor(d/5)*5}-${Math.floor(d/5)*5+4}`;
 if(scr==='combat')return isExterior()?'fight, road'+at:'fight, indoors';
 if(scr!=='road')return scr==='estate'?(scene().busy?'indoors, walking':'indoors, standing'):scr;
 return (EXP.roadLeg||scene().walking>.05?'road, walking':extAtCamp()?'road, camp':'road, standing')+at; }

/* ---------- measuring ---------- */
function dstatWrap(n,name){ const w=/** @type {any} */(window),f=w[n]; if(typeof f!=='function'||DSTAT.back[n])return; DSTAT.back[n]=f;
 w[n]=function(...a){ const D=DSTAT; if(!D.deep)dstatFrame(); const what=name(a),t=performance.now();
  D.deep++; if(what==='scene')D.drew=true;
  try{ return f.apply(this,a); }finally{ const ms=performance.now()-t; if(!--D.deep)D.own+=ms;
   if(ms>1.5||/^(painted|late)/.test(what))D.notes.push([what,ms]);
   const o=D.work[what]||(D.work[what]=[0,0,0]); o[0]++; o[1]+=ms; o[2]=Math.max(o[2],ms); } }; }
function dstatTick(){ DSTAT.raf=requestAnimationFrame(dstatTick); dstatFrame(); }
/** Has a new frame begun? Then the last one is over: close its books. Asked before the first work of a frame, whoever does it, so
 *  no work is booked to the wrong one. */
function dstatFrame(){ const D=DSTAT,now=Number(document.timeline.currentTime),ms=now-D.last; if(!(ms>0))return;
 if(EVEN.half&&scene().raf&&!D.drew&&ms<40)return; D.last=now; D.drew=false; // a beat left out (stageBeat)
 const own=D.own,notes=D.notes; D.own=0; D.notes=[];
 if(ms<2500&&!document.hidden&&!DEVM.open){ // the drawer of the dev menu is not the game
  const S=dstatSlice(now); S.n++; S.ms+=ms; S.own+=own; if(dstatLate(ms))S.late++;
  const k=dstatPlace(),P=D.places[k]||(D.places[k]={n:0,ms:0,own:0,late:0,hits:0,worst:0,with:{}});
  P.n++; P.ms+=ms; P.own+=own; P.worst=Math.max(P.worst,ms); if(dstatLate(ms))P.late++;
  D.gaps.push(ms); D.owns.push(own); if(D.gaps.length>240){ D.gaps.shift(); D.owns.shift(); }
  if(ms>Math.max(40,D.beat*2.5)){ P.hits++;
   for(const n of new Set([...notes,...D.before].map(x=>x[0].replace(/[|:].*/,''))))P.with[n]=(P.with[n]||0)+1;
   D.hits.push({ms,own,k,d:EXP&&EXP.depth||0,t:now-ms,notes,before:D.before,
    tap:now-D.tap[1]<ms+1000?`${Math.max(0,(now-ms-D.tap[1])/1000).toFixed(1)} s after ${D.tap[0]}`:''});
   if(D.hits.length>60)D.hits.splice(D.hits.reduce((m,h,i)=>h.ms<D.hits[m].ms?i:m,0),1); } }
 D.before=notes; }
/** What a finger or a key touched, by the name of its action: a stutter right after it is the answer to it. */
function dstatTouch(e){ const t=/** @type {HTMLElement} */(e.target),el=t.closest&&t.closest('[data-act]');
 DSTAT.tap=[e.type==='keydown'?'key '+e.key:el?String(/** @type {HTMLElement} */(el).dataset.act):t.id?'#'+t.id:'the page',
  Number(document.timeline.currentTime)]; }
/** Is a frame of ms late? One of 60 a second never is, though a screen that changes between 60 and 120 shows some faster. */
const dstatLate=ms=>ms>Math.max(DSTAT.beat,16.7)*1.5;
/** The half minute the clock is in: does the phone get slower while it warms up? yard: how long the same bit of arithmetic takes. */
function dstatSlice(now){ const D=DSTAT,i=Math.max(0,Math.floor((now-D.t0)/30000));
 return D.slices[i]||(D.slices[i]={n:0,ms:0,own:0,late:0,yard:0,tries:0,step:QUAL.step}); }
function dstatYard(){ let best=99,x=1; for(let r=0;r<3;r++){ const t=performance.now(); for(let i=0;i<150000;i++)x=(x*16807+i)%2147483647;
 best=Math.min(best,performance.now()-t); } return x<0?0:best; }
/** Make every canvas known, so their memory can be told. */
function dstatCanvas(on){ const D=DSTAT;
 if(!on){ if(D.back['#make'])document.createElement=D.back['#make']; delete D.back['#make']; D.cv=[]; return; }
 const make=D.back['#make']=document.createElement; document.querySelectorAll('canvas').forEach(c=>D.cv.push(new WeakRef(c)));
 document.createElement=/** @type {any} */(function(n,...a){ const e=make.call(document,n,...a);
  if(n==='canvas')D.cv.push(new WeakRef(/** @type {any} */(e))); return e; }); }
function dstatMB(){ DSTAT.cv=DSTAT.cv.filter(r=>r.deref());
 return DSTAT.cv.reduce((mb,r)=>{ const c=r.deref(); return c?mb+c.width*c.height*4/1048576:mb; },0); }
function dstatReset(){ Object.assign(DSTAT,{t0:performance.now(),last:Number(document.timeline.currentTime),own:0,notes:[],before:[],
 gaps:[],owns:[],places:{},work:{},slices:[],hits:[],laf:[]}); AHEAD.late=0; AHEAD.missed.length=0; }
function dstatOn(on){ const D=DSTAT; if(D.on===on)return; D.on=on;
 try{ if(on)localStorage.setItem(DSTAT_KEY,'1'); else localStorage.removeItem(DSTAT_KEY); }catch(e){}
 let el=$('#dev-stats'); if(el)el.remove(); cancelAnimationFrame(D.raf); clearInterval(D.timer); if(D.look)D.look.disconnect(); D.look=null;
 dstatCanvas(on); dsndOn(on);
 for(const n of ['pointerdown','keydown'])document[on?'addEventListener':'removeEventListener'](n,dstatTouch,true);
 if(!on){ for(const n of Object.keys(D.back))/** @type {any} */(window)[n]=D.back[n]; D.back={}; return; }
 dstatReset(); for(const n of Object.keys(DSTAT_WORK))dstatWrap(n,DSTAT_WORK[n]);
 try{ D.look=new PerformanceObserver(l=>{ D.laf.push(...l.getEntries()); if(D.laf.length>150)D.laf.splice(0,D.laf.length-150); });
  D.look.observe({type:'long-animation-frame'}); }catch(e){ D.look=null; } // Chrome only: elsewhere the report has less to say
 el=document.createElement('pre'); el.id='dev-stats'; el.setAttribute('aria-hidden','true'); document.body.appendChild(el);
 D.timer=window.setInterval(dstatShow,500); D.raf=requestAnimationFrame(dstatTick); }

/* ---------- telling ---------- */
/** What a stutter was made of: the game's own work, the browser's styling and layout, and the rest: painting, the GPU. */
function dstatWhy(h){ const l=DSTAT.laf.find(e=>e.startTime<h.t+h.ms&&e.startTime+e.duration>h.t+h.ms*.3);
 const style=l&&l.styleAndLayoutStart?Math.max(0,l.startTime+l.duration-l.styleAndLayoutStart):0;
 const code=l?Math.max(h.own,l.scripts.reduce((s,x)=>s+x.duration,0)):h.own,rest=Math.max(0,h.ms-code-style);
 return {code,style,rest,main:code>=rest&&code>=style?'game code':style>rest?'page layout':'painting / GPU'}; }
function dstatNotes(list){ const m={}; for(const [n,ms] of list)m[n]=(m[n]||0)+ms;
 return Object.entries(m).filter(([n])=>n!=='scene').sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n,ms])=>`${n} ${ms.toFixed(0)}`).join(', '); }
function dstatShow(){ const el=$('#dev-stats'),D=DSTAT,G2=D.gaps; if(!el||G2.length<5)return; const q=[...G2].sort((a,b)=>a-b);
 const S=dstatSlice(performance.now()); S.step=QUAL.step;
 if(S.tries++%12===0)S.yard=Math.min(S.yard||99,dstatYard()); // the best of a few: single ones land on a slow core
 D.beat=clamp(q[Math.floor(q.length*.2)],6,34); const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const late=G2.filter(dstatLate).length/G2.length*100,h=D.hits.length?D.hits[D.hits.length-1]:null,w=h&&dstatWhy(h);
 const rows=[`${(1000/mean(G2)).toFixed(0)} fps · ${late.toFixed(0)}% late · worst ${q[q.length-1].toFixed(0)} ms`,
  `own work ${mean(D.owns).toFixed(1)} ms of ${D.beat.toFixed(1)}`,
  `${dstatPlace()}${EXP&&UI.screen==='expedition'?` · x${stageDpr().toFixed(2)} · ${scene().particles.length} bits`:''}`,
  `pictures ${dstatMB().toFixed(0)} MB · waiting ${AHEAD.q.length} · late ${AHEAD.late}`];
 if(h&&w)rows.push(`last stutter ${h.ms.toFixed(0)} ms: ${w.main}`,(dstatNotes([...h.notes,...h.before])||'nothing of ours').slice(0,44));
 const s=rows.join('\n'); if(el.textContent!==s)el.textContent=s; }
/** The phone the numbers come from. */
function dstatDevice(){ const n=/** @type {any} */(navigator),gl=PGL.gl,x=gl&&gl.getExtension('WEBGL_debug_renderer_info');
 return [n.userAgent,`${innerWidth}x${innerHeight} of ${screen.width}x${screen.height} @${devicePixelRatio}`
   +(fsApp?' app':'')+(fsOn()?' fullscreen':''),`${n.hardwareConcurrency||'?'} cores`,
  n.deviceMemory?n.deviceMemory+' GB':'',
  'GPU '+(gl?gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER):PGL.off?'off':'not used yet')].filter(Boolean).join(' · '); }
/** What ran in the stutters of a place, the most frequent first: the list of the worst leaves out most of the small ones. */
const dstatWith=P=>Object.entries(P.with).filter(([n])=>n!=='scene').sort((a,b)=>b[1]-a[1]).slice(0,5)
 .map(([n,k])=>`${n} ${k}`).join(', ')||'-';
function dstatReport(){ const D=DSTAT,sec=v=>(v/1000).toFixed(0),mem=/** @type {any} */(performance).memory;
 const line=(...a)=>a.map(v=>typeof v==='number'?v.toFixed(0):v).join(' | ');
 const when=gameBuilt(),out=[`THE HOLLOW ESTATE, version ${gameVersion()}${when?` (${when})`:''}, performance report, ${
  sec(performance.now()-D.t0)} s measured`,dstatDevice(),
  `a frame every ${D.beat.toFixed(1)} ms when smooth · stage x${stageDpr().toFixed(2)} (step ${QUAL.step}, best allowed ${
   QUAL.best}, in vain ${QUAL.vain}${QUAL.off?', given up':''}) · reduced motion ${
   reducedMotion()?'yes':'no'}`,
  `pictures ${dstatMB().toFixed(0)} MB${mem?` · script memory ${(mem.usedJSHeapSize/1048576).toFixed(0)} MB`:''} · figures ${PATLAS.size}`
   +` · sprites ${CAMP_BAKE.size} · stills ${STILLS.size} · sheet ${SHEET.pics.size} (full ${SHEET.wipes}x)`
   +` · waiting ${AHEAD.q.length} · late ${AHEAD.late}`,
  AHEAD.missed.length?'not lined up: '+AHEAD.missed.join(', '):'',
  'WHERE | seconds | fps | late frames | stutters | worst ms | own work ms | in how many of its stutters what ran'];
 for(const [k,P] of Object.entries(D.places).sort((a,b)=>b[1].ms-a[1].ms))
  out.push(line(k,sec(P.ms),P.n/P.ms*1000,(P.late/P.n*100).toFixed(0)+'%',P.hits,P.worst,(P.own/P.n).toFixed(1),dstatWith(P)));
 out.push('','EVERY HALF MINUTE | fps | late frames | own work ms | the same sum takes ms | sharpness step');
 D.slices.forEach((S,i)=>{ if(S.n)out.push(line(`${i*30} s`,S.n/S.ms*1000,(S.late/S.n*100).toFixed(0)+'%',(S.own/S.n).toFixed(1),
  S.yard.toFixed(2),S.step)); });
 out.push('','WORST STUTTERS (ms: game code + page layout + painting / GPU)');
 for(const h of [...D.hits].sort((a,b)=>b.ms-a.ms).slice(0,16)){ const w=dstatWhy(h);
  out.push(line(`${h.ms.toFixed(0)}: ${w.code.toFixed(0)} + ${w.style.toFixed(0)} + ${w.rest.toFixed(0)}`,
   `at ${sec(Math.max(0,h.t-D.t0))} s, ${h.k}, depth ${h.d}${h.tap?', '+h.tap:''}`,
   dstatNotes(h.notes)||'-','frame before: '+(dstatNotes(h.before)||'-'))); }
 out.push('','MOST WORK | times | ms in all | longest');
 for(const [n,[c,ms,max]] of Object.entries(D.work).sort((a,b)=>b[1][1]-a[1][1]).slice(0,14))out.push(line(n,c,ms,max.toFixed(1)));
 return [...out,...dsndReport()].join('\n'); }
/** Put the report on the clipboard; where the browser forbids that, show it to be copied by hand. */
function dstatCopy(){ if(!DSTAT.on){ toast('DEV · turn the stats on first, then play a while'); return; } const s=dstatReport();
 const byHand=()=>modal(`<h2>Performance report</h2><textarea class="dev-report" readonly rows="12">${esc(s)}</textarea>
  ${uiFoot([{label:'Close',act:'closeModal'}])}`);
 if(!navigator.clipboard){ byHand(); return; }
 navigator.clipboard.writeText(s).then(()=>toast('DEV · report copied, paste it anywhere'),byHand); }
Object.assign(DEV_ACTS,{stats:()=>{ dstatOn(!DSTAT.on); devMenuRender(); }, statsCopy:dstatCopy,
 statsNew:()=>{ dstatReset(); dsndReset(); toast('DEV · measuring from now on'); }});
window.addEventListener('load',()=>{ try{ if(DEVM.on&&localStorage.getItem(DSTAT_KEY)==='1')dstatOn(true); }catch(e){} });
