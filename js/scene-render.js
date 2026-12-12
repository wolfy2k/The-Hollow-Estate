/* The Hollow Estate — Ještěd · js/scene-render.js
   Canvas render loop: backgrounds, sprites, idle motion, particles, floaters, map overlay.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- render loop ---------- */
function startLoop(){ const s=scene(); if(s.raf)return; s.lastT=performance.now();
 const step=now=>{ s.raf=requestAnimationFrame(step);
  if(UI.screen!=='expedition'||!EXP){cancelAnimationFrame(s.raf);s.raf=0;return;}
  const dt=Math.min(.05,(now-s.lastT)/1000); s.lastT=now;
  try{ drawScene(now/1000,dt); s._drawErrs=0; }
  catch(e){ s._drawErrs=(s._drawErrs||0)+1;
   if(s._drawErrs>=30){ s._drawErrs=0; fsRelayout();
    if(fsElement())fsBailToMaximize('Fullscreen broke the stage here, so the game maximized within this view instead.'); } } };
 s.raf=requestAnimationFrame(step); }
function toVirtual(cv,clientX,clientY){ const r=cv.getBoundingClientRect(),s=scene();
 const cz=s._camZoom||s.zoom,cx=s._camX!=null?s._camX:s.focusX;
 const fy2=s._camY!=null?s._camY:(s.focusY!=null?s.focusY:(L.stageTop+L.stageBot)/2);
 return {x:(clientX-r.left-VW/2)/cz+cx,
         y:(clientY-r.top-(L.stageTop+L.stageBot)/2)/cz+fy2}; }
function drawScene(t,dt){ const cv=$('#game'); if(!cv)return;
 const s=scene(),cw=cv.clientWidth,ch=cv.clientHeight;
 if(!(cw>=120&&ch>=120&&cw<=12000&&ch<=12000)){
  // Stage collapsed (fullscreen transition / webview quirk): keep the
  // last good frame untouched; if it stays collapsed past ~500ms,
  // recover — exit a broken fullscreen into maximize, else re-layout.
  // The game must never sit on a black screen.
  const nowMs=performance.now();
  if(!s._badSizeSince)s._badSizeSince=nowMs;
  else if(nowMs-s._badSizeSince>500){ s._badSizeSince=0;
   if(fsElement())fsBailToMaximize('Fullscreen collapsed the stage here, so the game maximized within this view instead.');
   else if(fsMaximized){ fsMaximized=false; document.body.classList.remove('maximized');
    syncFsButtons(); fsRelayout(); }
   else fsRelayout(); }
  return; }
 s._badSizeSince=0;
 // 1.5 cap everywhere: at DPR 2 the many full-screen passes made phone
 // GPUs drop/partially update raster tiles — visible as flicker blocks
 const dpr=Math.min(1.5,devicePixelRatio||1);
 // integer backing size: comparing against a fractional clientWidth*dpr
 // never matched, so the canvas was resized (and cleared) every frame
 const bw2=Math.round(cw*dpr),bh2=Math.round(ch*dpr);
 if(cv.width!==bw2||cv.height!==bh2){cv.width=bw2;cv.height=bh2;}
 setLayout(cw,ch);
 const ctx=cv.getContext('2d');
 s.frameMs=(s.frameMs||16)*.92+Math.min(80,dt*1000)*.08; // EMA: heavy scenes shed particles first
 /* hit-stop: on a crit/heavy blow the whole stage holds its breath for
    ~70ms (idle, recoil, particles frozen; the impact jolt still decays
    in real time below). Ordinary hits never trigger it. */
 const realDt=dt;
 if(s.hitStop>0){ s.hitStop-=realDt; dt=0; }
 const v={w:cv.clientWidth,h:cv.clientHeight};
 sceneEase(s,dt);
 sceneBlur(s,dt);
 const shakeOff=sceneJolt(s,realDt);
 sceneTimers(s,dt);
 // reset the clip every frame: the shake-translated clip below would otherwise accumulate
 if(cv._clipSaved)ctx.restore(); ctx.save(); cv._clipSaved=true;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const bgG=ctx.createLinearGradient(0,0,0,v.h);
 bgG.addColorStop(0,'#0a1220');bgG.addColorStop(.6,'#060a12');bgG.addColorStop(1,'#03050a');
 ctx.fillStyle=bgG; ctx.fillRect(0,0,v.w,v.h);
 if(shakeOff)ctx.translate((s.shakeDX||1)*shakeOff,(s.shakeDY||.32)*shakeOff);
 ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
 const {camZoom,camX,camY}=sceneCamera(s,dt);
 ctx.translate(VW/2,(L.stageTop+L.stageBot)/2); ctx.scale(camZoom,camZoom); ctx.translate(-camX,-camY);
 drawBG(ctx,reducedMotion()?0:t,dt);
 if(EXP.combat)drawCombat(ctx,t,dt); else drawExplore(ctx,t,dt);
 if(isExterior())drawExteriorForeground(ctx,reducedMotion()?0:t,dt);
 drawEffects(ctx,t,dt);
 sceneLantern(ctx,t,s);
 sceneOverlays(ctx,t,dt,realDt,s);
 sceneGrade(ctx,s);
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
 const blurTarget=(EXP.combat||s.curioChoice||s.retreatConfirm||s.mapOpen||modalOpen)?1:0;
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
/* Count down flash, intro fade, trap, recoil and celebration timers. */
function sceneTimers(s,dt){
 s.flash=Math.max(0,s.flash-dt*2.4);
 s.enterT=Math.min(1,s.enterT+dt*1.4);
 if(s.trapT>0)s.trapT-=dt;
 if(s.recoilT>0)s.recoilT-=dt;
 if(s.celebrate>0)s.celebrate-=dt;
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
 const shiftTarget=EXP.combat?0:clamp((VH-L.dock)-FLOOR-40,0,54);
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
/* Lantern darkness (light follows the party) and the warm glow whose size tracks the torch. */
function sceneLantern(ctx,t,s){
 // lantern darkness: light follows party
 const lp=partyPos(0);
 const lx=EXP.combat?(PORTRAIT?VW*.5:VW*.3):lp.x-40,ly=(EXP.combat?FLOOR:lp.y)-L.sprite*.55;
 // capped so silhouettes stay traceable even as the torch dies
 // eases in continuously from a full lantern (was zero above ~85, so the first drop did nothing, then a kink)
 const darkA=.80*Math.pow(clamp(1-EXP.torch/100,0,1),1.1);
 const darkR=Math.max(VW,VH)*.78;
 if(darkA>0){ const g=ctx.createRadialGradient(lx,ly,60,lx,ly,darkR);
  g.addColorStop(0,'rgba(2,4,8,0)'); g.addColorStop(.35,`rgba(2,4,8,${darkA*.22})`);
  g.addColorStop(.65,`rgba(2,4,8,${darkA*.58})`); g.addColorStop(.88,`rgba(2,4,8,${darkA*.88})`);
  g.addColorStop(1,`rgba(2,4,8,${darkA})`);
  ctx.fillStyle=g; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); }
 // lantern glow: a warm pool, not a spotlight. Centre alpha and halo
 // radius both track torch level (RADIANT soft, DIM clearly smaller and
 // fainter, near-darkness a faint ember) so the meaning reads by size
 // and intensity, never hue alone. Breathing is slow and smooth — no
 // flicker — and stills entirely under reduced motion.
 const torchF=clamp(EXP.torch/100,0,1);
 const breathe=reducedMotion()?1:1+Math.sin(t*.9)*.012+Math.sin(t*1.7+1.7)*.006;
 const glowR=Math.max(130,L.sprite*1.05)*(.55+.45*torchF)*breathe;
 const glowA=.13*(.18+.82*torchF)*breathe;
 const lg=ctx.createRadialGradient(lx,ly,10,lx,ly,glowR);
 lg.addColorStop(0,`rgba(255,176,66,${glowA})`);
 lg.addColorStop(.45,`rgba(255,160,60,${glowA*.42})`);
 lg.addColorStop(1,'rgba(255,140,40,0)');
 ctx.globalCompositeOperation='screen'; ctx.fillStyle=lg;
 ctx.fillRect(lx-glowR,ly-glowR,glowR*2,glowR*2); ctx.globalCompositeOperation='source-over';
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
 if(s.flash>0){ctx.fillStyle=`rgba(${s.flashCol},${s.flash})`;
  ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);}
 // a hero was hit: blood-red edges, clear centre (never the whole screen)
 if(s.vig>0){ s.vig=Math.max(0,s.vig-realDt*1.9);
  const vr=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.30,VW/2,VH/2,Math.max(VW,VH)*.68);
  vr.addColorStop(0,'rgba(150,12,18,0)'); vr.addColorStop(1,`rgba(150,12,18,${Math.min(.6,s.vig*.6)})`);
  ctx.fillStyle=vr; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); }
 if(s.enterT<1){ctx.fillStyle=`rgba(2,4,8,${(1-s.enterT)*.9})`;
  ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);}
 if(s.dark>0){ctx.fillStyle=`rgba(2,4,8,${s.dark})`;
  ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);}
 if(EXP.torch<30){ const fa=(30-EXP.torch)/30*.5;
  for(const [fx2,fy2] of [[0,0],[VW,0],[0,VH],[VW,VH]]){
   const fg2=ctx.createRadialGradient(fx2,fy2,10,fx2,fy2,Math.min(VW,VH)*.55);
   fg2.addColorStop(0,`rgba(190,225,250,${fa})`);fg2.addColorStop(1,'rgba(190,225,250,0)');
   ctx.fillStyle=fg2;ctx.fillRect(-240,-240,VW+480,VH+480);} }
}
/* Warm-centre / cool-edge colour grade over the staging band. */
function sceneGrade(ctx,s){
 // warm-centre / cool-edge colour grade over the whole staging band
 const grade=ctx.createRadialGradient(VW/2,(L.stageTop+L.stageBot)/2,Math.min(VW,VH)*.2,
  VW/2,(L.stageTop+L.stageBot)/2,Math.max(VW,VH)*.75);
 grade.addColorStop(0,'rgba(255,180,90,.07)');grade.addColorStop(1,'rgba(24,48,92,.14)');
 ctx.fillStyle=grade;ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);
}
