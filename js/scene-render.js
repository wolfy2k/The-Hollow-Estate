/* The Hollow Estate · js/scene-render.js
   Canvas render loop: backgrounds, sprites, idle motion, particles, floaters, map overlay.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- render loop ---------- */
let _sumAt=0,_sumWide=0;
onCanvasesLost(()=>{ _sumAt=0; });
/** Does the stage rest? Under the summary it is all but dark and nothing happens on it any more: a moment after it opened the last
 *  picture stays, and the whole frame belongs to the village the party comes home to (villageAhead). A phone whose bars come or go
 *  stretches it a little, which nobody sees in the dark; one that is turned gets a new one. */
function stageRests(now){ const el=$('#summary'),cv=$('#game'); if(!EXP.over||!el||el.hidden||!cv){ _sumAt=0; return false; }
 const wide=cv.clientWidth/(cv.clientHeight||1); if(!_sumAt||Math.abs(wide/_sumWide-1)>.25){ _sumAt=now; _sumWide=wide; }
 return now-_sumAt>350; }
function startLoop(){ const s=scene(); if(s.raf)return; s.lastT=performance.now(); stageAhead();
 const step=now=>{ s.raf=requestAnimationFrame(step);
  if(UI.screen!=='expedition'||!EXP){cancelAnimationFrame(s.raf);s.raf=0;aheadGo();return;}
  if(!stageBeat(now))return;
  // never back in time: after a slow start the first frame carries a time from before startLoop (the flash grew and filled the stage red)
  const dt=clamp((now-s.lastT)/1000,0,.05); s.lastT=now; aheadPace(now);
  tweenPump(now); // move first, then draw
  if(stageRests(now)){ aheadWork(12); return; }
  try{ drawScene(now/1000,dt); s._drawErrs=0; }
  catch(e){ s._drawErrs=(s._drawErrs||0)+1;
   if(s._drawErrs>=30){ s._drawErrs=0; fsRelayout();
    if(fsElement())fsBail(Tx('Fullscreen broke the stage here, so the game left it.')); } }
  aheadFrame(); };
 s.raf=requestAnimationFrame(step); }
function toVirtual(cv,clientX,clientY){ const r=cv.getBoundingClientRect(),s=scene();
 const cz=s._camZoom||s.zoom,cx=s._camX!=null?s._camX:s.focusX;
 const fy2=s._camY!=null?s._camY:(s.focusY!=null?s.focusY:(L.stageTop+L.stageBot)/2);
 const k=stageK(cv)*(r.width/cv.clientWidth||1); return {x:((clientX-r.left)/k-VW/2)/cz+cx,
         y:((clientY-r.top)/k-(L.stageTop+L.stageBot)/2)/cz+fy2}; }
function drawScene(t,dt){ const cv=$('#game'); if(!cv)return;
 const s=scene(),k=stageK(cv),cw=cv.clientWidth/k,ch=cv.clientHeight/k; // k: the small view of a replay
 if(!(cw>=120&&ch>=120&&cw<=12000&&ch<=12000)){
  // Stage collapsed (fullscreen transition / webview quirk): keep the
  // last good frame untouched; if it stays collapsed past ~500ms,
  // recover — leave a broken fullscreen, else re-layout.
  // The game must never sit on a black screen.
  const nowMs=performance.now();
  if(!s._badSizeSince)s._badSizeSince=nowMs;
  else if(nowMs-s._badSizeSince>500){ s._badSizeSince=0;
   if(fsElement())fsBail(Tx('Fullscreen collapsed the stage here, so the game left it.'));
   else fsRelayout(); }
  return; }
 s._badSizeSince=0; stagePace(performance.now());
 const dpr=stageDpr()*k;
 // integer backing size: comparing against a fractional clientWidth*dpr
 // never matched, so the canvas was resized (and cleared) every frame
 const bw2=Math.round(cw*dpr),bh2=Math.round(ch*dpr);
 if(cv.width!==bw2||cv.height!==bh2){cv.width=bw2;cv.height=bh2;}
 setLayout(cw,ch);
 const ctx=cv.getContext('2d',{alpha:false}); // opaque: the page behind the stage need not be blended in
 s.frameMs=(s.frameMs||16)*.92+Math.min(80,dt*1000)*.08; // EMA: heavy scenes shed particles first
 /* hit-stop: on a crit/heavy blow the whole stage holds its breath for
    ~70ms (idle, recoil, particles frozen; the impact jolt still decays
    in real time below). Ordinary hits never trigger it. */
 const realDt=dt;
 if(s.hitStop>0){ s.hitStop-=realDt; dt=0; }
 const v={w:cw,h:ch},mini=replayMini();
 stillFrame(); pressRun(); // the figures, as the last frame wished them
 sceneEase(s,dt);
 sceneBlur(s,dt);
 const shakeOff=sceneJolt(s,realDt);
 sceneTimers(s,dt);
 // reset the clip every frame: the shake-translated clip below would otherwise accumulate
 if(cv._clipSaved)ctx.restore(); ctx.save(); cv._clipSaved=true;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const {camZoom,camX,camY}=sceneCamera(s,dt);
 if(shakeOff||camZoom<1||Math.abs(camX-VW/2)>.5){ // the painted scene does not reach every edge
  const bgG=ctx.createLinearGradient(0,0,0,v.h);
  bgG.addColorStop(0,'#0a1220');bgG.addColorStop(.6,'#060a12');bgG.addColorStop(1,'#03050a');
  ctx.fillStyle=bgG; ctx.fillRect(0,0,v.w,v.h); }
 if(shakeOff)ctx.translate((s.shakeDX||1)*shakeOff,(s.shakeDY||.32)*shakeOff);
 ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
 ctx.translate(VW/2,(L.stageTop+L.stageBot)/2); ctx.scale(camZoom,camZoom); ctx.translate(-camX,-camY);
 if(mini)miniGround(ctx); else drawBG(ctx,reducedMotion()?0:t,dt);
 if(EXP.combat)drawCombat(ctx,t,dt); else drawExplore(ctx,t,dt);
 if(mini){ drawEffects(ctx,t,dt); return; }
 if(isExterior())drawExteriorForeground(ctx,reducedMotion()?0:t,dt); else if(summitOn())drawSummitFront(ctx,t);
 else if(intOn())drawInteriorFront(ctx);
 sceneLantern(ctx,t,s); // before the effects: damage numbers and sparks are never dimmed by the dark
 drawEffects(ctx,t,dt);
 sceneOverlays(ctx,t,dt,realDt,s);
}
/* Lock the combat camera, ease zoom/focus toward their targets, snap them at rest. */
function sceneEase(s,dt){
 // Combat camera is locked: no action lean, no dramatic zoom, no pan —
 // the framing stays exactly as composed and the motion comes from the
 // combatants (idle breathing, lunges, recoils, floaters, banners) plus
 // a minimal damped jolt on crits/heavy blows only (see shake()).
 // Forced here so no presentation path can reintroduce a whip-pan.
 if(EXP.combat){ s.zoom=s.zoomT=1; s.focusX=s.focusXT=VW/2;
  s.focusY=s.focusYT=(L.stageTop+L.stageBot)/2; }
 // state easing
 s.zoom+=(s.zoomT-s.zoom)*Math.min(1,dt*4);
 s.focusX+=(s.focusXT-s.focusX)*Math.min(1,dt*4);
 if(s.focusY==null){s.focusY=s.focusYT=(L.stageTop+L.stageBot)/2;}
 s.focusY+=(s.focusYT-s.focusY)*Math.min(1,dt*4);
 // partyOff is driven explicitly by the walk tweens (stride locked to
 // ground distance); no free-running easing here to fight them
 // snap eased values at rest so the idle scene is rock-steady (no sub-pixel shimmer)
 if(Math.abs(s.zoomT-s.zoom)<.0004)s.zoom=s.zoomT;
 if(Math.abs(s.focusXT-s.focusX)<.05)s.focusX=s.focusXT;
 if(Math.abs(s.focusYT-s.focusY)<.05)s.focusY=s.focusYT;
}
/* Depth of field: the painting blurs only when there is something to decide. */
function sceneBlur(s,dt){
 // contextual depth of field: the painting stays sharp while travelling
 // and standing in a room; it blurs only when there is something to decide
 // (combat, a curio choice, retreat/map/modal over the scene)
 const modalOpen=!!document.querySelector('#modal-root .modal-wrap');
 const fight=EXP.combat&&!s.celebrate; // the light comes back to the room as soon as the last foe is down
 const blurTarget=(fight||s.curioChoice||s.retreatConfirm||s.mapOpen||s.lightOpen||s.lootOpen||modalOpen)?1:0;
 s.bgBlur+=(blurTarget-s.bgBlur)*Math.min(1,dt*(reducedMotion()?10:3.4));
 if(Math.abs(blurTarget-s.bgBlur)<.003)s.bgBlur=blurTarget;
}
/* Impact jolt: damped oscillation envelope; returns the current offset. */
function sceneJolt(s,realDt){
 // impact jolt: damped oscillation, peak ≈0.7×amp within ~35ms, gone
 // by ~250ms; s.shake is the live envelope (dev readout / tests)
 s.shakeT=(s.shakeT||9)+realDt;
 const shakeEnv=(s.shakeAmp||0)*Math.exp(-s.shakeT*11);
 s.shake=shakeEnv<.05?0:shakeEnv;
 const shakeOff=s.shake*Math.sin(s.shakeT*48);
 return shakeOff;
}
/* Count down flash, intro fade, trap and recoil timers. */
function sceneTimers(s,dt){
 if(s.run&&!s.busy)s.run=false; // the party stands still: a hurried way is over (startRun)
 else if(s.busy&&!s.run&&settings().run&&EXP&&!EXP.combat)startRun(s); // Always run (Settings): as if every walk were tapped
 s.flash=Math.max(0,s.flash-dt*2.4);
 if(s.enterT<1){ const here=partyHeroes().every(h=>pressHere(CLASSES[h.cls].img)); // little light until they are painted
  s.enterT=Math.min(1,s.enterT+dt*(here?1.4:.3)); }
 if(s.trapT>0&&(s.trapT-=dt)<=0)s.trapSpots=null;
 if(s.recoilT>0)s.recoilT-=dt;
}
/* Camera framing: stage-band focus, short-landscape fit, composition shift. Returns the effective zoom and focus. */
function sceneCamera(s,dt){
 // the camera focus maps to the centre of the STAGING BAND (between top
 // bar and reference dock), not the screen centre: when the two bars
 // differ in height, screen-centre mapping shifted the whole scene down
 // and the dock cut across the party's feet and rank badges
 /* Short-landscape safe camera: the effective zoom is capped to fit
    the full staging bounds (both plate rows, ground badges) and the
    focus is clamped so those bounds never leave the screen or slide
    under the toolbar. Bounds come from the full rank staging — all
    four ranks per side, living or not — so the framing is identical
    on every frame of the fight and a death cannot reframe the shot. */
 let camZoom=s.zoom,camX=s.focusX,camY=s.focusY;
 /* Composition: the ground line is anchored to the REFERENCE dock so
    it never jumps, but when the live dock compacts (enemy turn, skill
    animation, walking) that left a large empty foreground and the line
    sat too high in the frame. The camera eases the whole scene down
    so the foreground below the floor stays modest (~40px), and eases
    back up when the dock needs the room again (skill cards, preview,
    narrator). Slow ease, one direction per dock change — no jitter,
    no reversal mid-walk. Plates only ever move away from the toolbar.
    In combat the shift instead settles to the reference framing during
    the ambush and then holds still for the whole fight: the dock may
    compact and expand, the scene does not ride with it. */
 // phone exploration: the dock overlays a fixed stage (the fight's), so the scene never eases with its height either
 const shiftTarget=EXP.combat||PORTRAIT?0:clamp((VH-L.dock)-FLOOR-40,0,54);
 const shiftRate=EXP.combat?2.2:(shiftTarget<(s.stageShift||0)?1.35:.95);
 s.stageShift=(s.stageShift||0)+(shiftTarget-(s.stageShift||0))
  *Math.min(1,dt*shiftRate); // slow layout ease only — never an action whip
 if(EXP.combat&&EXP.combat.round>0&&Math.abs(s.stageShift)<2)s.stageShift=0;
 if(Math.abs(shiftTarget-s.stageShift)<.05)s.stageShift=shiftTarget;
 const shellEl=$('.game-shell');
 if(shellEl&&Math.abs((s._shiftVar||0)-s.stageShift)>1){
  s._shiftVar=s.stageShift;
  shellEl.style.setProperty('--stage-shift',s.stageShift.toFixed(1)+'px'); }
 if(SHORT&&EXP.combat){
  const plateW=clamp(L.spacing-8,56,112);
  const xs=[0,1,2,3].flatMap(i=>[heroPos(i).x,enemyPos(i).x]);
  const left=Math.min(...xs)-plateW/2-4,right=Math.max(...xs)+plateW/2+4;
  const top=L.stageTop+2,bottom=FLOOR+22,centreY=(L.stageTop+L.stageBot)/2;
  const dockTop=VH-L.dock;
  const fit=Math.min((VW-8)/(right-left),(dockTop-L.stageTop-2)/(bottom-top));
  camZoom=Math.min(camZoom,Math.max(.6,fit));
  const halfW=(VW/2-4)/camZoom;
  camX=right-halfW<=left+halfW?clamp(camX,right-halfW,left+halfW):(left+right)/2;
  const camYMax=top-(L.stageTop+2-centreY)/camZoom;
  const camYMin=bottom-(dockTop-2-centreY)/camZoom;
  // the composition shift moves the scene down after this clamp, so
  // the allowed focus range moves with it — bounds hold either way
  const sh=s.stageShift/camZoom;
  camY=camYMin<=camYMax?clamp(camY,camYMin+sh,camYMax+sh):camYMax+sh;
 }
 camY-=s.stageShift/camZoom; // composition shift, in screen pixels
 s._camZoom=camZoom;s._camX=camX;s._camY=camY;
 return {camZoom,camX,camY};
}
/** Queue a light hole for this frame's darkness mask (world coords, ellipse rx×ry). Props with their own lamp,
 *  clickable boards/doors and the figures call this while drawing, so they stay readable however dark it gets. */
function sceneLight(x,y,rx,ry,a=1){ if(a<=.02||rx<=0||ry<=0)return;
 const s=scene(),q=s._lightQ||(s._lightQ=[]); q.push(x,y,rx,ry,Math.min(1,a)); }
/** Grow this frame's figure bounds for a side; each side becomes one soft pool of light, not a spotlight per figure. */
function sceneFigureLight(side,x,footY,h){ const s=scene(),b=s._figB||(s._figB=[NaN,NaN,NaN,NaN,NaN,NaN,NaN,NaN,NaN,NaN,NaN,NaN]),o=side*4;
 if(Number.isNaN(b[o])){ b[o]=x; b[o+1]=x; b[o+2]=footY-h; b[o+3]=footY; return; }
 b[o]=Math.min(b[o],x); b[o+1]=Math.max(b[o+1],x); b[o+2]=Math.min(b[o+2],footY-h); b[o+3]=Math.max(b[o+3],footY); }
function figurePools(mc,s){ const b=s._figB; if(!b)return;
 for(let o=0;o<12;o+=4){ if(Number.isNaN(b[o]))continue;
  const H=b[o+3]-b[o+2]; lightHole(mc,(b[o]+b[o+1])/2,b[o+3]-H*.62,(b[o+1]-b[o])/2+H*.8,H,1,.68); }
 b.fill(NaN); }
/** A hole in the dark: clear in the middle, dark again at rx,ry; inner: how far out it stays (almost) clear. */
function lightHole(mc,x,y,rx,ry,a,inner){ softGlow(mc,`0:0,0,0:1 ${inner}:0,0,0:.92 1:0,0,0:0`,x,y,rx,ry,a); }
/* The dark closes in as the torch burns: an offscreen veil with holes for the lantern (its reach shrinks
   with the light), the figures and every queued light. Radiant ≈ open night; Pitch Black = only the party,
   lamps and the boards you can pick stay lit. A fight keeps it lighter so both sides stay readable.
   The colour grade is laid on the same veil, so both cost one full-screen pass together. */
function sceneDarkness(ctx,s,lx,ly,torchF){
 const q=s._lightQ||(s._lightQ=[]),combat=!!EXP.combat,ext=isExterior();
 if(!veilMoved(s,[lx,ly,torchF*400,...q],ctx)){ q.length=0; if(s._figB)s._figB.fill(NaN); veilLay(ctx,s._darkCv); return; }
 const base=ext?(combat?.11:.19):0,darkA=base+(combat?.54:.74)*Math.pow(1-torchF,.85),dark=darkA>=.01;
 // the veil is only a flat tint with soft holes: it is made at a third of the size (a ninth of the pixels to fill
 // and blend every frame, which a phone feels) and smoothed back up when it is laid over the scene
 const cv=ctx.canvas,m=s._darkCv||(s._darkCv=document.createElement('canvas')),ds=1/3;
 const mw=Math.ceil(cv.width*ds),mh=Math.ceil(cv.height*ds);
 if(m.width!==mw||m.height!==mh){ m.width=mw; m.height=mh; }
 const mc=m.getContext('2d'),T=ctx.getTransform();
 mc.setTransform(1,0,0,1,0,0); mc.globalCompositeOperation='copy'; mc.globalAlpha=1;
 mc.fillStyle=dark?`rgba(${ext?'3,6,14':'2,4,9'},${darkA})`:'rgba(0,0,0,0)'; mc.fillRect(0,0,mw,mh);
 mc.setTransform(T.a*ds,0,0,T.d*ds,T.e*ds,T.f*ds);
 if(dark){ mc.globalCompositeOperation='destination-out';
  const r=L.sprite*(combat?1.1:.85)+Math.max(VW,VH)*(ext?.62:.8)*Math.pow(torchF,1.2);
  lightHole(mc,lx,ly,r,r*.78,1,.32);
  figurePools(mc,s);
  for(let i=0;i<q.length;i+=5)lightHole(mc,q[i],q[i+1],q[i+2],q[i+3],q[i+4],.62); }
 else if(s._figB)s._figB.fill(NaN);
 q.length=0; mc.globalCompositeOperation='source-over'; sceneGrade(mc,s);
 veilLay(ctx,m);
}
function veilLay(ctx,m){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='low';
 ctx.drawImage(m,0,0,ctx.canvas.width,ctx.canvas.height); ctx.restore(); }
/** Must the veil be painted again? Only when a light or a figure moved by more than a pixel; what merely flickers or breathes shows
 *  on such soft holes no more often than every 90 ms. */
const VEIL={at:-1e9,was:/** @type {number[]} */([])};
onCanvasesLost(()=>{ VEIL.at=-1e9; });
function veilMoved(s,lights,ctx){ const at=performance.now(),T=ctx.getTransform(),cv=ctx.canvas,w=VEIL.was;
 const now=[T.a,T.e,T.f,cv.width,cv.height,EXP.combat?1:0,EXP.room,...lights,...(s._figB||[])];
 if(at-VEIL.at<=90&&w.length===now.length&&s._darkCv&&now.every((v,i)=>Math.abs(v-w[i])<=1.2||v!==v&&w[i]!==w[i]))return false;
 VEIL.was=now; VEIL.at=at; return true; }
/** Warm centre, cool edge: the colour grade over the whole staging band. */
function sceneGrade(ctx,s){ const x=VW/2,y=(L.stageTop+L.stageBot)/2;
 const g=ctx.createRadialGradient(x,y,Math.min(VW,VH)*.2,x,y,Math.max(VW,VH)*.75);
 g.addColorStop(0,'rgba(255,180,90,.07)'); g.addColorStop(1,'rgba(24,48,92,.14)');
 ctx.fillStyle=g; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); }
const RAMP_LANTERN='0:255,184,76:1 .45:255,160,60:.44 1:255,140,40:0';
/* Lantern darkness (light follows the party) and the warm glow whose size tracks the torch. */
function sceneLantern(ctx,t,s){
 const lp=partyPos(0),ext=isExterior();
 const la=!EXP.combat&&s.lanternAt; // the light is the lantern's own glass, wherever the bearer carries it
 const lx=EXP.combat?(PORTRAIT?VW*.5:VW*.3):la?la.x:lp.x+(ext?(PORTRAIT?-16:28):(PORTRAIT?40:-40));
 const ly=la?la.y:(EXP.combat?FLOOR:lp.y)-L.sprite*(ext?.48:.55);
 const torchF=clamp(EXP.torch/100,0,1);
 sceneDarkness(ctx,s,lx,ly,torchF);
 const breathe=reducedMotion()?1:1+Math.sin(t*.9)*.012+Math.sin(t*1.7+1.7)*.006;
 const glowR=Math.max(130,L.sprite*(ext?1.18:1.05))*(.55+.45*torchF)*breathe;
 ctx.globalCompositeOperation='screen';
 softGlow(ctx,RAMP_LANTERN,lx,ly,glowR,glowR,(ext?.19:.13)*(.18+.82*torchF)*breathe); ctx.globalCompositeOperation='source-over';
}
/* Full-stage overlays: Death's Door heartbeat, flash, hit vignette, intro fade, darkness, frost. */
function sceneOverlays(ctx,t,dt,realDt,s){
 // death's door heartbeat vignette
 const C=EXP.combat;
 if(C&&C.heroes.some(u=>u.dd&&!u.dead)){ const pulse=.5+.5*Math.sin(t*5.2);
  const vg=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.32,VW/2,VH/2,Math.max(VW,VH)*.72);
  vg.addColorStop(0,'rgba(140,10,16,0)'); vg.addColorStop(1,`rgba(140,10,16,${.28+.3*pulse})`);
  ctx.fillStyle=vg; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);
  s.heartT-=dt; if(s.heartT<=0){s.heartT=1.21; SFX.heart();} }
 if(s.flash>0){ const at=s.flashAt,R=Math.max(VW,VH),x=at?at.x:VW/2,y=at?at.y:VH/2;
  const fg=ctx.createRadialGradient(x,y,at?0:R*.12,x,y,at?R*.5:R*.7),k=at?[1.5,.5,.06]:[.35,.6,1.1];
  k.forEach((v,i)=>fg.addColorStop([0,.4,1][i],`rgba(${s.flashCol},${Math.min(.9,s.flash*v)})`));
  ctx.save(); if(at)ctx.globalCompositeOperation='screen'; ctx.fillStyle=fg; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); ctx.restore(); }
 // a hero was hit: blood-red edges, clear centre (never the whole screen)
 if(s.vig>0){ s.vig=Math.max(0,s.vig-realDt*1.9);
  const vr=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.30,VW/2,VH/2,Math.max(VW,VH)*.68);
  vr.addColorStop(0,'rgba(150,12,18,0)'); vr.addColorStop(1,`rgba(150,12,18,${Math.min(.6,s.vig*.6)})`);
  ctx.fillStyle=vr; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); }
 if(s.enterT<1){ctx.fillStyle=`rgba(2,4,8,${(1-s.enterT)*.9})`;
  ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);}
 if(s.dark>0){ctx.fillStyle=`rgba(2,4,8,${s.dark})`;
  ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);}
 if(EXP.torch<30){ const fa=(30-EXP.torch)/30*.14; // faint rime only: a bright frost used to wash out the dark
  for(const [fx2,fy2] of [[0,0],[VW,0],[0,VH],[VW,VH]]){
   const fg2=ctx.createRadialGradient(fx2,fy2,10,fx2,fy2,Math.min(VW,VH)*.55);
   fg2.addColorStop(0,`rgba(190,225,250,${fa})`);fg2.addColorStop(1,'rgba(190,225,250,0)');
   ctx.fillStyle=fg2;ctx.fillRect(-240,-240,VW+480,VH+480);} }
}
