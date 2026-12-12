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
function drawExplore(ctx,t,dt){ const s=scene(),room=EXP.map.rooms[EXP.room];
 exploreProps(ctx,t,dt,s);
 if(s.walking!==0&&Math.random()<.5*dt*60){ const pp=partyPos(RI(0,3));
  s.particles.push({x:pp.x+R(-16,16),y:pp.y-2,vx:R(-24,24)-s.facing*26,vy:R(-34,-12),
   life:R(.35,.7),max:.7,col:'215,230,245',size:R(2,4.4),grav:60}); }
 const heroes=partyHeroes();
 // stat plates belong to standing still: while the party walks they fade
 // out entirely, so no name/bar overlay travels with the characters
 const plateTarget=s.walking!==0?0:1;
 s.explorePlateA=s.explorePlateA==null?plateTarget
  :s.explorePlateA+(plateTarget-s.explorePlateA)*Math.min(1,dt*(plateTarget?5:11));
 if(Math.abs(plateTarget-s.explorePlateA)<.01)s.explorePlateA=plateTarget;
 const rmWalk=reducedMotion();
 // standing idle ⇄ walking gait cross-blend, so stopping/starting
 // never pops the pose
 const standT=s.walking!==0?0:1;
 s.standBlend=s.standBlend==null?standT
  :s.standBlend+(standT-s.standBlend)*Math.min(1,dt*4.5);
 if(Math.abs(standT-s.standBlend)<.01)s.standBlend=standT;
 exploreParty(ctx,t,s,heroes,rmWalk);
 // hand lantern in front hero's hand, on the side they face. It hangs
 // and sways like something carried — a slow, small pendulum (a couple
 // of px, ~2 degrees) rather than bouncing — and its halo and flame
 // track torch level with the scene glow. Reduced motion: still.
 exploreLantern(ctx,t,s);
 // trap spikes
 if(s.trapT>0){ const p=1-Math.abs(s.trapT-.45)/.45,ty=s.trapY||FLOOR;
  ctx.fillStyle='#c9d6e4';
  for(let i=0;i<7;i++){const x=s.trapX-60+i*20,hgt=48*p;
   ctx.beginPath();ctx.moveTo(x,ty+7);ctx.lineTo(x+7,ty+7-hgt);ctx.lineTo(x+14,ty+7);ctx.closePath();ctx.fill();} }
}
/* Doors and room object in transit or standing. */
function exploreProps(ctx,t,dt,s){
 if(s.transit){ // mid-walk: doors are part of their room's wall, so
  // they are world-anchored, never glued to the party. On departure
  // the origin room's doors/object recede opposite the travel
  // direction at wall-plane velocity (transitOff), locked to their
  // painting (roomPan), fading as the corridor takes over — the party
  // leaves them behind. The corridor itself is pure travel: no doors
  // or objects at all while it is established. On arrival the
  // destination room's doors/object approach from ahead at the same
  // wall velocity and come to rest at staging (offset 0) exactly as
  // the party stops. Alpha is exactly the room painting's visibility
  // (1-corridorA), so there is no pop at either fade boundary; the
  // origin/destination swap happens at p=.5, where corridorA is 1
  // and roomA is 0, so it is invisible. Mid-corridor frames therefore
  // contain zero door silhouettes.
  const roomA=1-clamp(s.corridorA||0,0,1);
  s.doors=[]; s.objectRect=null; s.doorLabelBottom=null; s.doorRec=0;
  if(roomA>.01){ const roomId=s.transit.p<.5?s.transit.from:s.transit.to;
   const off=transitOff(s);
   drawDoors(ctx,t,roomId,off,false,roomA);
   drawRoomObject(ctx,t,roomId,off,false,roomA); }
 }else{ // doors recede while the party stands at a curio, or the map is open
  const recT=Math.max(s.mapOpen?1:0,clamp(-s.doorOff/(PORTRAIT?36:75),0,1));
  s.doorRec=reducedMotion()?recT:(s.doorRec||0)+(recT-(s.doorRec||0))*Math.min(1,dt*8);
  drawDoors(ctx,t,EXP.room,s.doorOff,true);
  drawRoomObject(ctx,t,EXP.room,s.doorOff,true); }
}
/* Party hero figures and exploration nameplates. */
function exploreParty(ctx,t,s,heroes,rmWalk){
 heroes.forEach((h,i)=>{ if(!s.heroAnim[h.id])s.heroAnim[h.id]={phase:R(0,6.28)};
  const ph=s.heroAnim[h.id].phase,pos=partyPos(i);
  const walking=s.walking!==0;
  const sprH=Math.min(L.sprite*pos.scale,pos.y-L.stageTop-88);
  /* Walking, not hopping — and not stretching or levitating either.
     The figure is rigid and never translates vertically or fore-aft:
     baseY stays on the ground line (shadow and ring planted with it)
     and the feet band is drawn pixel-identical, standing or walking.
     The life is upper-body rotation over the ankles: a slight forward
     lean, a once-per-stride side-to-side weight roll, and a small
     pitch settle at each footfall (walkPhase multiple of pi, where
     stepTick sounds) recovering mid-stance. Phases are spread
     deterministically by rank (plus a little per-hero variation) so
     the four never move in unison. Reduced motion: near-static. */
  const gait=s.walkPhase+ph*.2+i*1.93;
  const lift=.5-.5*Math.cos(gait*2); // 0 at footfall, 1 mid-stance
  const gaitLean=(PORTRAIT?.012:.032)*s.facing*(rmWalk?.3:1)
   +(rmWalk?0:Math.sin(gait)*.013+(1-lift)*.005*s.facing);
  /* standing: the same breathing/sway idle as combat (feet planted,
     phases spread by rank so nobody breathes in unison), cross-blended
     with the gait by standBlend */
  const idle=idlePose(t,ph+i*1.93,h.cls,{
   afflicted:!!h.affliction,dd:h.hp<=maxHp(h)*.18,
   facing:PORTRAIT?0:s.facing});
  const b=s.standBlend, mix=(g,v)=>g+(v-g)*b;
  const sway=mix(gaitLean,idle.sway);
  let x=pos.x,alpha=1;
  if(s.recoilHero===h.id&&s.recoilT>0)x-=Math.sin(s.recoilT*14)*9;
  const celeb=s.celebrate>0?Math.abs(Math.sin(t*7+ph))*-14:0; // a jump for joy: feet leave on purpose
  const baseY=pos.y+celeb; // otherwise feet stay on the ground line
  drawSprite(ctx,CLASSES[h.cls].img,x,baseY,sprH,
   {flip:s.facing<0&&!PORTRAIT,sway,alpha,
    rimWarm:'rgba(255,190,96,.7)',rimCool:'rgba(140,205,255,.5)',
    rimDX:PORTRAIT?0:7,rimDY:PORTRAIT?7:0,
    ring:i===0?'rgba(255,190,90,.35)':null});
  // compact plate above the head, anchored to the standing position (not
  // the walk bob); invisible while walking
  if(s.explorePlateA>.02)drawPlate(ctx,{x:pos.x,headY:pos.y-sprH,
   label:h.name.split(' ')[0],
   unit:{side:'hero',hero:h,hp:h.hp,dispHp:h.hp,maxHp:maxHp(h)},
   chips:statusChips({side:'hero',hero:h,dots:{},buffs:[],stun:false,mark:0}),
   alpha:s.explorePlateA});
 });
}
/* Carried hand lantern halo and swinging lamp. */
function exploreLantern(ctx,t,s){
 const fp=partyPos(0),rmL=reducedMotion(),torchL=clamp(EXP.torch/100,0,1);
 const sway=rmL?0:s.walking?Math.sin(s.walkPhase-.7):Math.sin(t*.8+.5);
 const bobL=rmL?0:s.walking?Math.sin(s.walkPhase*2-.7)*1.2:Math.sin(t*1.15)*2.2;
 const lx=fp.x+s.facing*(PORTRAIT?34:52)+sway*(s.walking?2:2.2),
       ly=fp.y-L.sprite*.48+bobL;
 const haloR=62+26*torchL,haloA=.36*(.16+.84*torchL);
 const lg=ctx.createRadialGradient(lx,ly,4,lx,ly,haloR);
 lg.addColorStop(0,`rgba(255,200,100,${haloA})`);
 lg.addColorStop(.35,`rgba(255,160,60,${haloA*.38})`);
 lg.addColorStop(1,'rgba(255,140,40,0)');
 ctx.globalCompositeOperation='screen';ctx.fillStyle=lg;
 ctx.beginPath();ctx.arc(lx,ly,haloR,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
 ctx.save();ctx.translate(lx,ly-26);ctx.rotate(sway*(s.walking?.035:.03));ctx.translate(-lx,-(ly-26));
 ctx.strokeStyle='rgba(232,207,148,.85)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(lx,ly-20,6,Math.PI,0);ctx.stroke();
 ctx.beginPath();ctx.moveTo(lx,ly-26);ctx.lineTo(lx,ly-14);ctx.stroke();
 ctx.fillStyle='rgba(36,23,8,.92)';ctx.beginPath();
 ctx.moveTo(lx-9,ly-14);ctx.lineTo(lx+9,ly-14);ctx.lineTo(lx+6.5,ly+15);ctx.lineTo(lx-6.5,ly+15);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=1.6;ctx.stroke();
 // flame: bright and pale at RADIANT, deep ember-orange as torch dies
 ctx.fillStyle=`rgba(255,${Math.round(150+57*torchL)},${Math.round(60+62*torchL)},${.5+.5*torchL})`;
 ctx.fillRect(lx-4.5,ly-9,9,19);
 ctx.strokeStyle='rgba(15,10,4,.9)';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(lx,ly-9);ctx.lineTo(lx,ly+10);ctx.stroke();
 ctx.restore();
}
function drawCombat(ctx,t,dt){ const C=EXP.combat;
 // rank badges on the floor: numbered diamonds, front rank brightest,
 // with a chevron pointing toward the opposing line
 const targeting=C.phase==='player'&&C.selSkill!=null;
 const tgts=targeting?validTargets(activeUnit(),curSkill()):[];
 const badge=(u,i,hero)=>{ const x=u.homeX,y=Math.min(L.stageBot-12,u.homeY+19);
  const front=i===0, col=hero?'232,207,148':'255,150,130';
  const isT=tgts.includes(u),isA=C.activeUid===u.uid;
  if(isT||isA){ ctx.save();ctx.strokeStyle=isT?'rgba(255,255,255,.95)':'rgba(255,215,106,.95)';
   ctx.lineWidth=2; if(isT)ctx.setLineDash([5,4]);
   ctx.beginPath();ctx.arc(x,y,13,0,6.283);ctx.stroke();ctx.restore(); }
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  ctx.fillStyle=front?`rgba(${col},.92)`:`rgba(10,14,20,.78)`;
  const d=front?14:12; ctx.fillRect(-d/2,-d/2,d,d);
  ctx.strokeStyle=`rgba(${col},${front?1:.65})`;ctx.lineWidth=1.4;ctx.strokeRect(-d/2,-d/2,d,d);
  ctx.restore();
  ctx.font='900 12.5px Cinzel,serif';ctx.textAlign='center';
  ctx.fillStyle=front?'#1a1206':'#f3e5c0';ctx.fillText(String(i+1),x,y+4.3);
  ctx.font='700 10px Cinzel,serif';ctx.fillStyle=`rgba(${col},.75)`;
  const dir=PORTRAIT?(hero?'▲':'▼'):(hero?'▶':'◀');
  if(front)ctx.fillText(dir,x+17,y+3.5); };
 C.heroes.forEach((u,i)=>badge(u,i,true));
 C.enemies.forEach((u,i)=>badge(u,i,false));
 // draw back ranks first
 [...C.heroes].reverse().forEach(u=>drawUnit(ctx,u,t,dt));
 [...C.enemies].reverse().forEach(u=>drawUnit(ctx,u,t,dt));
 // plates last, so a later sprite can never paint over an earlier unit's bars
 const pq=scene()._plateQ||[]; scene()._plateQ=[]; pq.forEach(f=>f());
}
function drawEffects(ctx,t,dt){ const s=scene();
 fxProjectiles(ctx,s);
 // particles
 s.particles=s.particles.filter(p=>p.life>0);
 s.particles.forEach(p=>{ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=(p.grav||0)*dt;
  if(p.snow)p.x+=Math.sin(t*1.8+p.max*7)*22*dt;
  const a=clamp(p.life/p.max,0,1)*(p.snow?.75:.95);
  ctx.fillStyle=`rgba(${p.col},${a})`;
  ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,6.283);ctx.fill(); });
 if(s.particles.length>520)s.particles.splice(0,s.particles.length-520);
 // slash arcs
 (s.slashes||[]).forEach(sl=>{ sl.t+=dt*3.2;
  ctx.save();ctx.translate(sl.x,sl.y);ctx.scale(sl.dir,1);
  ctx.strokeStyle=`rgba(${sl.col||'255,240,210'},${clamp(1-sl.t,0,1)})`;ctx.lineWidth=7-sl.t*4;
  ctx.shadowColor=`rgba(${sl.col||'255,200,90'},.9)`;ctx.shadowBlur=16;
  ctx.beginPath();ctx.arc(0,0,86,-1.15+sl.t*1.5,-.25+sl.t*1.5);ctx.stroke();
  ctx.strokeStyle=`rgba(255,160,80,${clamp(.8-sl.t,0,1)})`;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,64,-1.3+sl.t*1.5,-.4+sl.t*1.5);ctx.stroke();
  ctx.restore(); });
 s.slashes=(s.slashes||[]).filter(sl=>sl.t<1);
 // rings
 (s.rings||[]).forEach(r=>{ r.t+=dt*1.9;
  ctx.strokeStyle=`rgba(${r.col},${clamp(1-r.t,0,1)})`;ctx.lineWidth=4;
  ctx.beginPath();ctx.ellipse(r.x,r.y,30+r.t*130,(30+r.t*130)*.34,0,0,6.283);ctx.stroke(); });
 s.rings=(s.rings||[]).filter(r=>r.t<1);
 fxFloaters(ctx,dt,s);
}
/* Active combat projectiles. */
function fxProjectiles(ctx,s){
 // projectiles
 s.projectiles=s.projectiles.filter(p=>!p.done);
 s.projectiles.forEach(p=>{ const x=p.x,y=p.y;
  ctx.save();ctx.translate(x,y);ctx.rotate(p.ang||0);
  if(p.kind==='bolt'){ctx.strokeStyle='#e8dcc0';ctx.lineWidth=3.5;
   ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(16,0);ctx.stroke();
   ctx.fillStyle='#ffd76a';ctx.beginPath();ctx.moveTo(16,-5);ctx.lineTo(28,0);ctx.lineTo(16,5);ctx.closePath();ctx.fill();}
  else if(p.kind==='ice'){ctx.fillStyle='#bfe9ff';ctx.shadowColor='#7fd4ff';ctx.shadowBlur=18;
   ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(-8,-9);ctx.lineTo(-18,0);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();}
  else if(p.kind==='flask'){ctx.fillStyle='#9fe86a';ctx.shadowColor='#9fe86a';ctx.shadowBlur=16;
   ctx.beginPath();ctx.arc(0,0,11,0,6.283);ctx.fill();
   ctx.fillStyle='#eaffd0';ctx.beginPath();ctx.arc(-3,-3,4,0,6.283);ctx.fill();}
  else{ctx.fillStyle=p.col||'#ffd76a';ctx.shadowColor=p.col||'#ffd76a';ctx.shadowBlur=18;
   ctx.beginPath();ctx.arc(0,0,9,0,6.283);ctx.fill();}
  ctx.restore(); });
}
/* Damage, heal and bark floating text. */
function fxFloaters(ctx,dt,s){
 // floaters
 s.floaters=s.floaters.filter(f=>f.t<(f.life||1.35));
 s.floaters.forEach(f=>{ f.t+=dt; if(f.t<0)return; const p=f.t/(f.life||1.35);
  const scale=p<.18?.6+p*2.6:1.07-Math.max(0,p-.18)*.12;
  ctx.font=`900 ${f.size}px Cinzel,serif`;
  // keep the whole floater on screen in SCREEN space (the camera zoom
  // used to carry edge floaters off-screen and top ones under the
  // toolbar even though their world coords looked clamped), and in
  // short landscape rise only a little so floaters never climb from
  // the torso zone back into the plate row
  const half=ctx.measureText(f.text).width*scale/2+8;
  const cz=s._camZoom||s.zoom,cx=s._camX!=null?s._camX:s.focusX;
  const cy3=s._camY!=null?s._camY:s.focusY,centreY=(L.stageTop+L.stageBot)/2;
  const fxLo=cx-(VW/2-half*cz-4)/cz,fxHi=cx+(VW/2-half*cz-4)/cz;
  const fx=fxLo<=fxHi?clamp(f.x,fxLo,fxHi):cx;
  const fyLo=cy3+(L.stageTop+f.size*scale*cz+6-centreY)/cz;
  const fy2=Math.max(fyLo+(f.floorOff||0),f.y-p*(SHORT?18:56));
  ctx.save();ctx.translate(fx,fy2);ctx.scale(scale,scale);
  ctx.textAlign='center';
  ctx.globalAlpha=(p>.72?1-(p-.72)/.28:1)*(f.quiet?.78:1); // barks are quieter
  ctx.lineWidth=f.quiet?4:5;ctx.strokeStyle='rgba(0,0,0,.85)';
  ctx.strokeText(f.text,0,0);ctx.fillStyle=f.col;ctx.fillText(f.text,0,0);
  ctx.restore(); });
}
