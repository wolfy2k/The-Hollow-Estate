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
 // contextual depth of field: the painting stays sharp while travelling
 // and standing in a room; it blurs only when there is something to decide
 // (combat, a curio choice, retreat/map/modal over the scene)
 const modalOpen=!!document.querySelector('#modal-root .modal-wrap');
 const blurTarget=(EXP.combat||s.curioChoice||s.retreatConfirm||s.mapOpen||modalOpen)?1:0;
 s.bgBlur+=(blurTarget-s.bgBlur)*Math.min(1,dt*(reducedMotion()?10:3.4));
 if(Math.abs(blurTarget-s.bgBlur)<.003)s.bgBlur=blurTarget;
 // impact jolt: damped oscillation, peak ≈0.7×amp within ~35ms, gone
 // by ~250ms; s.shake is the live envelope (dev readout / tests)
 s.shakeT=(s.shakeT||9)+realDt;
 const shakeEnv=(s.shakeAmp||0)*Math.exp(-s.shakeT*11);
 s.shake=shakeEnv<.05?0:shakeEnv;
 const shakeOff=s.shake*Math.sin(s.shakeT*48);
 s.flash=Math.max(0,s.flash-dt*2.4);
 s.enterT=Math.min(1,s.enterT+dt*1.4);
 if(s.trapT>0)s.trapT-=dt;
 if(s.recoilT>0)s.recoilT-=dt;
 if(s.celebrate>0)s.celebrate-=dt;
 // reset the clip every frame: the shake-translated clip below would otherwise accumulate
 if(cv._clipSaved)ctx.restore(); ctx.save(); cv._clipSaved=true;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const bgG=ctx.createLinearGradient(0,0,0,v.h);
 bgG.addColorStop(0,'#0a1220');bgG.addColorStop(.6,'#060a12');bgG.addColorStop(1,'#03050a');
 ctx.fillStyle=bgG; ctx.fillRect(0,0,v.w,v.h);
 if(shakeOff)ctx.translate((s.shakeDX||1)*shakeOff,(s.shakeDY||.32)*shakeOff);
 ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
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
 ctx.translate(VW/2,(L.stageTop+L.stageBot)/2); ctx.scale(camZoom,camZoom); ctx.translate(-camX,-camY);
 drawBG(ctx,reducedMotion()?0:t,dt);
 if(EXP.combat)drawCombat(ctx,t,dt); else drawExplore(ctx,t,dt);
 drawEffects(ctx,t,dt);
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
 // warm-centre / cool-edge colour grade over the whole staging band
 const grade=ctx.createRadialGradient(VW/2,(L.stageTop+L.stageBot)/2,Math.min(VW,VH)*.2,
  VW/2,(L.stageTop+L.stageBot)/2,Math.max(VW,VH)*.75);
 grade.addColorStop(0,'rgba(255,180,90,.07)');grade.addColorStop(1,'rgba(24,48,92,.14)');
 ctx.fillStyle=grade;ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480);
}
/* Pre-rendered backdrop version of a hall painting: strongly blurred
   (depth of field), well darker than the raw art, heavily desaturated
   and cooled. Baked once per image/size bucket, so the per-frame cost
   is a plain drawImage — no full-screen blur filter while playing.
   The characters, painted in the same palette and detail as the raw
   background, then read as the only sharp, warm, bright layer. */
function bgBackdrop(img){
 // size the cache against the size the painting is actually drawn at
 // (in portrait that is far wider than the screen), so the upscale —
 // and thus the blur — stays a controlled ~2.2x in every orientation
 const drawnW=Math.max(VW,VH*img.naturalWidth/img.naturalHeight)*1.08;
 const bw=clamp(Math.round(drawnW*.45/64)*64,192,896);
 if(img._bg&&Math.abs(img._bg.width-bw)<=96)return img._bg;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.62) brightness(.70) contrast(.97) blur(1.6px)';
 g.drawImage(img,-6,-6,bw+12,bh+12); // overscan so blur never fades the edges
 g.filter='none';
 g.fillStyle='rgba(22,42,76,.15)'; g.fillRect(0,0,bw,bh); // cool the palette
 img._bg=c; return c; }
/* Sharp version of the painting for traversal: full detail, only gently
   subdued so the outlined, rim-lit figures still read first. Cached the
   same way as the blurred backdrop. */
function bgSharp(img){
 const drawnW=Math.max(VW,VH*img.naturalWidth/img.naturalHeight)*1.08;
 const bw=clamp(Math.round(drawnW/128)*128,640,1664);
 if(img._sharp&&Math.abs(img._sharp.width-bw)<=160)return img._sharp;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.86) brightness(.80) contrast(1.02)';
 g.drawImage(img,0,0,bw,bh);
 g.filter='none';
 g.fillStyle='rgba(22,42,76,.07)'; g.fillRect(0,0,bw,bh);
 img._sharp=c; return c; }
/* The painting scrolls MONOTONICALLY with pan: mirrored copies tile
   seamlessly, so walking one way moves the world the other way for the
   whole journey. (The old triangular ping-pong offset reversed the
   background mid-walk — the party appeared to walk forward, then back.) */
function drawCover(ctx,img,pan,alpha,boost,sharp){ if(!img||!img.complete||!img.naturalWidth)return;
 const aspect=img.naturalWidth/img.naturalHeight;
 const src=sharp?bgSharp(img):bgBackdrop(img);
 let w=Math.max(VW,VH*aspect)*boost,h=w/aspect;
 if(h<VH){h=VH*boost;w=h*aspect;}
 const y=VH-h,focusX=scene().focusX;
 const base=focusX-VW/2-(w-VW)/2+Math.min(300,Math.max(0,(w-VW)/2));
 const left=focusX-VW,right=focusX+VW;
 const k0=Math.floor((left-base+pan)/w);
 ctx.globalAlpha=alpha;
 for(let k=k0;base+k*w-pan<right;k++){
  const x=base+k*w-pan; // 1px overlap so tile seams never show a hairline
  if(((k%2)+2)%2===1){ctx.save();ctx.translate(x+w+.5,y);ctx.scale(-1,1);
   ctx.drawImage(src,0,0,w+1,h+1);ctx.restore();}
  else ctx.drawImage(src,x-.5,y,w+1,h+1); }
 ctx.globalAlpha=1; }
/* Corridor wall, graded to sit in the same light as the room paintings:
   the raw corridor art is a flat, pale teal-grey, so at the room
   paintings' grade the crossfade read as the lights coming up. Darker,
   cooler and less saturated, it matches their median luminance and the
   sconces still glow. Cached like the other backdrop grades. */
function bgCorridor(img){
 const bw=clamp(Math.round(Math.max(VW*1.7,VH*1.9)/128)*128,768,1664);
 if(img._corr&&Math.abs(img._corr.width-bw)<=160)return img._corr;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.66) brightness(.68) contrast(1.05)';
 g.drawImage(img,0,0,bw,bh);
 g.filter='none';
 g.fillStyle='rgba(16,32,62,.20)'; g.fillRect(0,0,bw,bh); // cool the palette
 img._corr=c; return c; }
/* Where the corridor wall meets its floor, in screen space. Fixed per
   layout (never per painting, so it cannot slide mid-corridor when the
   room underneath swaps) and chosen to land on the room paintings'
   own floor horizon: portrait between the two formation lines,
   landscape/desktop a little above the party's ground line, as a wall
   base behind foreground figures should be. The old bottom-anchored
   cover draw put this junction ~170px below the room horizon in
   portrait and below the party's feet in landscape, so every fade
   jumped vertically and the wainscot ran under the floor. */
function corridorJunction(){
 return PORTRAIT?EFLOOR+(FLOOR-EFLOOR)*.62:FLOOR-clamp(VH*.13,44,120); }
/* The corridor painting drawn as architecture, not as a cover image:
   the wall portion (top of frame to the wainscot base, 85.5% of the
   art) is scaled to end exactly at the junction line, and the thin
   stone-floor strip below it is stretched into the foreground, the
   way a floor plane foreshortens toward the viewer. Tiles mirror
   seamlessly and pan by wallScroll — the identical offset the wall
   dressing uses, so the whole wall plane moves as one. */
function drawCorridor(ctx,alpha){ const img=IMG['assets/corridor.webp'];
 if(!img||!img.complete||!img.naturalWidth)return;
 const src=bgCorridor(img),aspect=img.naturalWidth/img.naturalHeight;
 const J=corridorJunction(),topY=L.stageTop-(J-L.stageTop)*.18,wallH=J-topY;
 const tileW=wallH/.855*aspect,focusX=scene().focusX,pan=scene().wallScroll;
 const base=focusX-VW/2-(tileW-VW)/2+Math.min(300,Math.max(0,(tileW-VW)/2));
 const left=focusX-VW,right=focusX+VW,sw=src.width,sh=src.height;
 const k0=Math.floor((left-base+pan)/tileW);
 ctx.globalAlpha=alpha;
 for(let k=k0;base+k*tileW-pan<right;k++){
  const x=base+k*tileW-pan; // 1px overlap so tile seams never show a hairline
  const parts=[[0,0,sw,sh*.855,topY,wallH],[0,sh*.855,sw,sh*.145,J-1,VH+61-J]];
  if(((k%2)+2)%2===1){ctx.save();ctx.translate(x+tileW+.5,0);ctx.scale(-1,1);
   for(const [sx,sy,sw2,sh2,dy,dh] of parts)ctx.drawImage(src,sx,sy,sw2,sh2,0,dy,tileW+1,dh);
   ctx.restore();}
  else for(const [sx,sy,sw2,sh2,dy,dh] of parts)
   ctx.drawImage(src,sx,sy,sw2,sh2,x-.5,dy,tileW+1,dh); }
 ctx.globalAlpha=1; }
function roomHall(room){ return IMG[room.type==='boss'?'assets/boss-hall.webp'
  :['curio','treasure','rest'].includes(room.type)?'assets/deep-hall.webp'
  :EXP.tier>=3?'assets/deep-winter.webp':'assets/hall.webp']||IMG['assets/hall.webp']; }
/* The room painting's own pixels under a screen rect, mapped exactly as
   drawCover places the (sharp, boost 1.08) painting at this pan. Used to
   grade doors into the wall they stand in. Sub-rect drawImage only, so the
   cost is the size of the door, not of the painting. */
function paintingSlice(ctx,roomId,pan,rx,ry,rw,rh){
 const img=roomHall(EXP.map.rooms[roomId]);
 if(!img||!img.complete||!img.naturalWidth)return false;
 const src=bgSharp(img),aspect=img.naturalWidth/img.naturalHeight;
 let w=Math.max(VW,VH*aspect)*1.08,h=w/aspect; if(h<VH){h=VH*1.08;w=h*aspect;}
 const y=VH-h,ya=Math.max(ry,y),yb=Math.min(ry+rh,y+h); if(yb<=ya)return false;
 const base=scene().focusX-VW/2-(w-VW)/2+Math.min(300,Math.max(0,(w-VW)/2));
 const sw=src.width,sh=src.height,g0=(ya-y)/h*sh,gh=(yb-ya)/h*sh;
 let k=Math.floor((rx-base+pan)/w);
 for(let n=0;n<4;n++,k++){ const tx=base+k*w-pan; if(tx>=rx+rw)break;
  const a=Math.max(rx,tx),b=Math.min(rx+rw,tx+w); if(b<=a)continue;
  let f0=(a-tx)/w,f1=(b-tx)/w; const mir=((k%2)+2)%2===1;
  if(mir){ const q=f0; f0=1-f1; f1=1-q; }
  ctx.save(); if(mir){ ctx.translate(a+b,0); ctx.scale(-1,1); }
  ctx.drawImage(src,f0*sw,g0,(f1-f0)*sw,gh,a,ya,b-a,yb-ya); ctx.restore(); }
 return true; }
function drawBG(ctx,t,dt){ const s=scene();
 /* Two backgrounds, crossfaded by walk progress (corridorA is driven
    from the walk tween, not wall-clock, so tap-to-hurry stays in sync):
    the ROOM painting while standing in a room, in combat or at a
    curio; the CORRIDOR wall painting while travelling between rooms.
    Through the departure and arrival beats the room painting scrolls
    at wall-plane velocity, locked to its doors (see roomPan): the
    origin room recedes behind the party, the destination room
    approaches from ahead and settles with them. Mid-walk, under the
    opaque corridor, the room painting underneath swaps from origin
    to destination, so the arrival crossfade reveals the new room —
    no pop at either end. */
 const corrA=clamp(s.corridorA||0,0,1);
 const roomId=(s.transit&&s.transit.p>=.5)?s.transit.to:EXP.room;
 const room0=EXP.map.rooms[roomId];
 const hall=roomHall(room0);
 // sharp while travelling, crossfading to the blurred backdrop for
 // decision states, both at the same scroll offset so the crossfade
 // never shifts the world sideways
 const blurA=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0));
 const rPan=roomPan(s); // painting locked to its doors, wall velocity
 if(corrA<1){ if(blurA<1)drawCover(ctx,hall,rPan,0.96,1.08,true);
  if(blurA>0)drawCover(ctx,hall,rPan,0.96*blurA,1.08); }
 if(corrA>0)drawCorridor(ctx,corrA); // wall plane, horizon-anchored
 ctx.fillStyle='rgba(8,14,24,.18)'; ctx.fillRect(-VW,-240,VW*3,VH+480);
 // room character: a colour wash + silhouette props per room type,
 // fading out with the room painting as the corridor takes over.
 // Every overlay layer feathers to transparent at its edges — no layer may
 // end in a hard-edged rectangle over the painting.
 const room=room0,roomA=1-corrA;
 const wash={entrance:'90,120,170',battle:'150,60,50',curio:'60,150,140',treasure:'200,160,70',
  rest:'220,150,80',boss:'130,90,200',empty:'80,100,140'}[room.type]||'80,100,140';
 const wg=ctx.createLinearGradient(0,0,0,VH);
 wg.addColorStop(0,`rgba(${wash},0)`);
 wg.addColorStop(clamp((L.stageTop+70)/VH,0,1),`rgba(${wash},${.07*roomA})`);
 wg.addColorStop(clamp((L.stageTop+(L.stageBot-L.stageTop)*.6)/VH,0,1),`rgba(${wash},${.025*roomA})`);
 wg.addColorStop(clamp(L.stageBot/VH,0,1),`rgba(0,0,0,${.10*roomA})`);
 wg.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=wg;ctx.fillRect(-VW,-240,VW*3,VH+480);
 ctx.save();ctx.globalAlpha*=roomA;ctx.strokeStyle='rgba(5,8,13,.30)';
 const propY=L.stageTop+(L.stageBot-L.stageTop)*.16;
 // room props belong to the room painting: same pan (rPan), wrapped
 // at the edges, so they scroll away / approach with it and its doors
 const wrapX=(base,period)=>((base%period)+period)%period;
 if(room.type==='curio'||room.type==='treasure'){ // dim portraits, feathered into the wall — no hard rectangle outlines
  for(let i=0;i<4;i++){const fx=wrapX(VW*(.14+i*.24)+((room.id*37+i*53)%40)-rPan,VW+200)-100;
   const pg=ctx.createRadialGradient(fx+27,propY+36,6,fx+27,propY+36,58);
   pg.addColorStop(0,'rgba(10,15,24,.15)');pg.addColorStop(.72,'rgba(10,15,24,.07)');
   pg.addColorStop(1,'rgba(10,15,24,0)');
   ctx.fillStyle=pg;ctx.save();ctx.translate(fx+27,propY+36);ctx.scale(.62,1.15);
   ctx.beginPath();ctx.arc(0,0,54,0,6.283);ctx.fill();ctx.restore();
   ctx.fillStyle='rgba(201,164,92,.05)';
   ctx.beginPath();ctx.ellipse(fx+27,propY+30,13,17,0,0,6.283);ctx.fill();} }
 else if(room.type==='rest'||room.type==='entrance'){ // hanging coats / curtains
  const cg3=ctx.createLinearGradient(0,propY-16,0,propY+58);
  cg3.addColorStop(0,'rgba(5,8,13,.20)');cg3.addColorStop(1,'rgba(5,8,13,.04)');
  ctx.fillStyle=cg3;
  for(let i=0;i<5;i++){const fx=wrapX(VW*(.1+i*.2)-rPan,VW+180)-90;
   ctx.beginPath();ctx.moveTo(fx,propY-16);ctx.lineTo(fx+16,propY+58);ctx.lineTo(fx+32,propY-16);ctx.closePath();ctx.fill();} }
 else if(room.type==='battle'||room.type==='boss'){ // chains from the dark above
  ctx.lineWidth=3;
  for(let i=0;i<4;i++){const fx=wrapX(VW*(.16+i*.23)+((room.id*29+i*41)%36)-rPan,VW+200)-100;
   ctx.beginPath();ctx.moveTo(fx,L.stageTop);
   ctx.quadraticCurveTo(fx+14,propY+40,fx+4,propY+86);ctx.stroke();
   ctx.beginPath();ctx.arc(fx+4,propY+94,7,0,6.283);ctx.stroke();} }
 ctx.restore();
 // floor sheen + scrolling stone seams (both formation floors in portrait)
 const floors=PORTRAIT?[EFLOOR+34,FLOOR]:[FLOOR];
 for(const fl of floors){
  // feathered at both ends: a soft floor shadow, never a dark band with a cut edge.
  // The party floor's shading runs on to the bottom of the screen: when the
  // dock compacts (enemy turn, walking) that foreground is painted stage,
  // not an empty black box.
  const fgBot=fl===FLOOR?Math.max(fl+110,VH+40):fl+110;
  const fg=ctx.createLinearGradient(0,fl-80,0,fgBot);
  fg.addColorStop(0,'rgba(6,10,16,0)'); fg.addColorStop(clamp(80/(fgBot-fl+80),0,1),'rgba(4,7,12,.40)');
  fg.addColorStop(clamp(150/(fgBot-fl+80),0,1),'rgba(4,7,12,.30)');
  fg.addColorStop(1,fl===FLOOR?'rgba(5,6,9,.52)':'rgba(4,7,12,0)');
  ctx.fillStyle=fg; ctx.fillRect(-VW,fl-80,VW*3,fgBot-fl+80);
  // warm light pool on the ground where the line stands
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl+6);ctx.scale(1,.16);
  const pool=ctx.createRadialGradient(0,0,10,0,0,VW*.54);
  pool.addColorStop(0,'rgba(255,196,110,.17)');pool.addColorStop(.55,'rgba(255,180,90,.08)');
  pool.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=pool;ctx.beginPath();ctx.arc(0,0,VW*.54,0,6.283);ctx.fill();ctx.restore();
  // stage spotlight behind the line itself: a warm lift against the cool,
  // darkened backdrop so figures stand out as one readable group
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl-L.sprite*.40);ctx.scale(1,.62);
  const back=ctx.createRadialGradient(0,0,10,0,0,VW*.56);
  back.addColorStop(0,'rgba(255,190,100,.14)');back.addColorStop(.55,'rgba(255,172,82,.05)');
  back.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=back;ctx.beginPath();ctx.arc(0,0,VW*.56,0,6.283);ctx.fill();ctx.restore();
 }
 // Corridor wall dressing: portraits and pointed banners hanging on
 // the corridor wall painting (which carries the pilasters, sconces,
 // panelling, wainscot, icicles and cracks itself, so nothing is drawn
 // twice or fights the art). Deliberately NO arches and nothing
 // floor-to-ceiling with a paired frame: a door silhouette is reserved
 // for actual room exits. The dressing is IN the wall plane — its
 // scroll offset is wallScroll, the identical value the corridor
 // painting pans by, so wall and dressing can never drift against
 // each other. It fades with the corridor crossfade (corridorA,
 // driven by walk progress). No doors here: exits belong to rooms —
 // they scroll away with the origin room and approach with the
 // destination room at this same wall velocity, and the corridor
 // between those beats is doorless.
 if(corrA>.01){ const aTop=L.stageTop+10;
  // dressing scales with the actual drawn wall height, and fades in
  // behind the corridor wall itself (corrA^1.6) so portraits/banners
  // never ghost over the room painting at the fade boundaries
  const cJ=corridorJunction(),cWallH=cJ-(L.stageTop-(cJ-L.stageTop)*.18);
  const u=clamp(cWallH/500,.58,1.08);
  const period=clamp(cWallH*.82,240,430),scroll=s.wallScroll;
  ctx.save();ctx.globalAlpha*=Math.pow(corrA,1.6)*.85;
  const k0=Math.floor((scroll-period)/period),k1=Math.ceil((scroll+VW+period)/period);
  for(let k=k0;k<=k1;k++){ const x=k*period-scroll,odd=((k%2)+2)%2===1;
   // portrait, high on the wall; rectangular and oval frames alternate
   const cx=x+112*u,cy2=aTop+78*u,pw=(odd?54:62)*u,ph=84*u;
   ctx.save();ctx.translate(cx,cy2);ctx.rotate(odd?.018:-.014);
   ctx.fillStyle='rgba(10,16,26,.42)';
   if(odd){ ctx.beginPath();ctx.ellipse(0,0,pw/2,ph/2,0,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(201,164,92,.34)';ctx.lineWidth=5*u;ctx.stroke();
    ctx.strokeStyle='rgba(201,164,92,.16)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.ellipse(0,0,pw/2-6*u,ph/2-6*u,0,0,6.283);ctx.stroke(); }
   else{ ctx.fillRect(-pw/2,-ph/2,pw,ph);
    ctx.strokeStyle='rgba(201,164,92,.34)';ctx.lineWidth=5*u;
    ctx.strokeRect(-pw/2,-ph/2,pw,ph);
    ctx.strokeStyle='rgba(201,164,92,.15)';ctx.lineWidth=1.6;
    ctx.strokeRect(-pw/2+6*u,-ph/2+6*u,pw-12*u,ph-12*u); }
   // dim ancestor: dark coat and hair, pale face, a whisper of collar
   ctx.fillStyle='rgba(16,12,20,.55)';
   ctx.beginPath();ctx.moveTo(-19*u,ph/2-8*u);
   ctx.quadraticCurveTo(0,-2*u,19*u,ph/2-8*u);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(205,190,160,.17)';
   ctx.beginPath();ctx.ellipse(0,-13*u,9.5*u,12.5*u,0,0,6.283);ctx.fill();
   ctx.fillStyle='rgba(12,10,16,.5)';
   ctx.beginPath();ctx.ellipse(0,-20*u,10*u,7*u,0,Math.PI,0);ctx.fill();
   ctx.fillStyle='rgba(226,214,188,.20)';
   ctx.beginPath();ctx.moveTo(-5*u,2*u);ctx.lineTo(5*u,2*u);ctx.lineTo(0,13*u);
   ctx.closePath();ctx.fill();
   ctx.restore();
   // banner on a rod, pointed notch at the hem, ending far above
   // the floor; burgundy and teal alternate by tile
   const bx=x+286*u,bTop=aTop+18*u,bw=54*u,bh=112*u;
   ctx.strokeStyle='rgba(201,164,92,.4)';ctx.lineWidth=2.6*u;
   ctx.beginPath();ctx.moveTo(bx-38*u,bTop-5*u);ctx.lineTo(bx+38*u,bTop-5*u);ctx.stroke();
   ctx.fillStyle='rgba(201,164,92,.5)';
   ctx.beginPath();ctx.arc(bx-38*u,bTop-5*u,3.4*u,0,6.283);
   ctx.arc(bx+38*u,bTop-5*u,3.4*u,0,6.283);ctx.fill();
   ctx.beginPath();ctx.moveTo(bx-bw/2,bTop);ctx.lineTo(bx+bw/2,bTop);
   ctx.lineTo(bx+bw/2,bTop+bh);ctx.lineTo(bx,bTop+bh-16*u);
   ctx.lineTo(bx-bw/2,bTop+bh);ctx.closePath();
   ctx.fillStyle=odd?'rgba(28,74,78,.42)':'rgba(92,32,42,.42)';ctx.fill();
   ctx.strokeStyle='rgba(201,164,92,.24)';ctx.lineWidth=1.8*u;ctx.stroke();
   ctx.strokeStyle='rgba(232,207,148,.30)';ctx.lineWidth=1.8*u;
   ctx.beginPath();ctx.moveTo(bx,bTop+30*u);ctx.lineTo(bx+13*u,bTop+50*u);
   ctx.lineTo(bx,bTop+70*u);ctx.lineTo(bx-13*u,bTop+50*u);ctx.closePath();ctx.stroke();
  }
  ctx.restore(); }
 // stone seams fade out toward the edges instead of ruling lines across the scene
 const seamG=ctx.createLinearGradient(0,0,VW,0);
 seamG.addColorStop(0,'rgba(160,190,220,0)');seamG.addColorStop(.25,'rgba(160,190,220,.07)');
 seamG.addColorStop(.75,'rgba(160,190,220,.07)');seamG.addColorStop(1,'rgba(160,190,220,0)');
 ctx.strokeStyle=seamG; ctx.lineWidth=2;
 const seam=190,floorPan=s.camX*PARALLAX.floor,off=-((floorPan%seam)+seam)%seam;
 ctx.beginPath();
 for(let x=off-seam;x<VW+seam;x+=seam){ctx.moveTo(x,FLOOR-14);ctx.lineTo(x-72,FLOOR+168);}
 ctx.moveTo(0,FLOOR-3);ctx.lineTo(VW,FLOOR-3);ctx.moveTo(0,FLOOR+42);ctx.lineTo(VW,FLOOR+42);
 ctx.moveTo(0,FLOOR+108);ctx.lineTo(VW,FLOOR+108);
 ctx.stroke();
 /* Lantern dip: while either crossfade runs, the BACKGROUND (only the
    background — party and lantern light are untouched; doors and room
    objects scroll and fade with their room painting, drawn after
    this) sinks
    briefly into shadow, as if passing through an unlit stretch. It
    masks the moment both paintings are visible at once, which no
    amount of luminance matching fully hides. Driven by travelled
    distance in walkTravel, so tap-to-hurry stays in sync. */
 if(s.bgDip>0){ ctx.fillStyle=`rgba(2,4,8,${clamp(s.bgDip,0,.4)})`;
  ctx.fillRect(-VW,-240,VW*3,VH+480); }
 // drifting fog bands (far plane): slow idle drift, but while walking
 // the scroll term dominates so fog always streams past against travel
 for(let i=0;i<3;i++){ const fy3=L.stageTop+(L.stageBot-L.stageTop)*(.3+i*.24);
  const fx=(((t*(5+i*3)+i*430-s.camX*.22)%(VW+560))+(VW+560))%(VW+560)-280;
  ctx.save();ctx.translate(fx,fy3);ctx.scale(1,.34);
  const fog=ctx.createRadialGradient(0,0,10,0,0,320);
  fog.addColorStop(0,'rgba(170,200,230,.055)');fog.addColorStop(1,'rgba(170,200,230,0)');
  ctx.fillStyle=fog;ctx.beginPath();ctx.arc(0,0,320,0,6.283);ctx.fill();ctx.restore(); }
 // near foreground wisps (fastest plane): low fog streaming past the
 // party's feet while travelling the corridor, quicker than the floor
 // seams they skim over — the closest thing to the camera
 if(corrA>.01){ for(let i=0;i<3;i++){
  const fx2=(((i*470-s.camX*PARALLAX.fore)%(VW+520))+(VW+520))%(VW+520)-260;
  ctx.save();ctx.globalAlpha*=corrA;ctx.translate(fx2,FLOOR+16+i*22);ctx.scale(1,.22);
  const wisp=ctx.createRadialGradient(0,0,8,0,0,240);
  wisp.addColorStop(0,'rgba(185,210,235,.10)');wisp.addColorStop(1,'rgba(185,210,235,0)');
  ctx.fillStyle=wisp;ctx.beginPath();ctx.arc(0,0,240,0,6.283);ctx.fill();ctx.restore(); } }
 // Edge falloff: a gentle vignette only. The old landscape fade was
 // near-opaque black at the edge over a narrow band — in a browser
 // (no letterbox to melt into) it read as a dark rectangle with a hard
 // seam down the left of the stage. Now it is wide, weak and smooth,
 // gone well before the first figure, and the painting runs to both
 // edges. (Sprites draw after this, so figures never dim.)
 const edgeW=PORTRAIT?Math.min(170,VW*.38):Math.min(120,VW*.13);
 for(const ex of [0,VW]){ const eg=ctx.createLinearGradient(ex===0?0:VW,0,ex===0?edgeW:VW-edgeW,0);
  if(PORTRAIT){ eg.addColorStop(0,'rgba(3,5,9,.34)');eg.addColorStop(.4,'rgba(3,5,9,.15)');
   eg.addColorStop(.75,'rgba(3,5,9,.045)');eg.addColorStop(1,'rgba(3,5,9,0)'); }
  else{ eg.addColorStop(0,'rgba(2,3,6,.36)');eg.addColorStop(.35,'rgba(2,3,6,.20)');
   eg.addColorStop(.65,'rgba(2,3,6,.09)');eg.addColorStop(.85,'rgba(2,3,6,.03)');
   eg.addColorStop(1,'rgba(2,3,6,0)'); }
  ctx.fillStyle=eg;ctx.fillRect(ex===0?0:VW-edgeW,-240,edgeW,VH+480); }
 // moonlight shafts: feathered radial ellipses (no polygon edges at all),
 // scrolling slowly with the far wall while walking
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){
  const sx=(((VW*(.18+i*.3)-s.camX*.14)%(VW+460))+(VW+460))%(VW+460)-230;
  ctx.save();ctx.translate(sx,L.stageTop+(L.stageBot-L.stageTop)*.42);
  ctx.rotate(.42);ctx.scale(1,2.7);
  const shaft=ctx.createRadialGradient(0,0,8,0,0,105);
  shaft.addColorStop(0,'rgba(170,205,245,.055)');shaft.addColorStop(.6,'rgba(170,205,245,.025)');
  shaft.addColorStop(1,'rgba(170,205,245,0)');
  ctx.fillStyle=shaft;ctx.beginPath();ctx.arc(0,0,105,0,6.283);ctx.fill();ctx.restore(); }
 ctx.restore();
 // drifting snow / dust
 if(!reducedMotion()&&Math.random()<.3*dt*60&&s.particles.length<420&&(s.frameMs||16)<26)s.particles.push({x:s.focusX+R(-VW/2,VW/2),y:-8,vx:R(-16,6),vy:R(26,64),
  life:R(3,6),max:6,col:'225,238,255',size:R(.8,2.4),grav:0,snow:true});
}
/* Cached dark silhouette of a sprite, for the ink outline pass.
   Kept small (≤320px tall): it is stamped many times per frame. */
function silhouette(img){ if(img._sil)return img._sil;
 const sh=Math.min(img.naturalHeight,320),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas');
 c.width=sw;c.height=sh;
 const g=c.getContext('2d'); g.drawImage(img,0,0,sw,sh);
 g.globalCompositeOperation='source-in'; g.fillStyle='#02040a';
 g.fillRect(0,0,sw,sh);
 img._sil=c; return c; }
/* Brightened/saturated sprite baked once — applying ctx.filter to every
   figure every frame was a frame-cost (and thus flicker) source on phones. */
function brightSprite(img){ if(img._bright)return img._bright;
 const sh=Math.min(img.naturalHeight,720),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas'); c.width=sw; c.height=sh;
 const g=c.getContext('2d');
 g.filter='brightness(1.08) saturate(1.1) contrast(1.05)';
 g.drawImage(img,0,0,sw,sh);
 img._bright=c; return c; }
function drawSprite(ctx,src,x,y,h,o={}){ const img=IMG[src]; if(!img||!img.complete||!img.naturalWidth)return;
 const w=h*img.naturalWidth/img.naturalHeight;
 const alpha=o.alpha!=null?o.alpha:1;
 ctx.save(); ctx.translate(x,y);
 ctx.globalAlpha=alpha;
 // warm pool of lantern light on the ground under the figure
 ctx.save();ctx.globalCompositeOperation='screen';
 ctx.translate(0,6);ctx.scale(1,.30);
 const poolA=.09*(.35+.65*clamp((EXP?EXP.torch:100)/100,0,1));
 const wp=ctx.createRadialGradient(0,0,4,0,0,w*.52);
 wp.addColorStop(0,`rgba(255,192,102,${poolA})`);wp.addColorStop(1,'rgba(255,170,80,0)');
 ctx.fillStyle=wp;ctx.beginPath();ctx.arc(0,0,w*.52,0,6.283);ctx.fill();ctx.restore();
 // strong soft contact shadow anchoring the feet to the ground line
 ctx.save();ctx.translate(0,5);ctx.scale(1,.30);
 const csh=ctx.createRadialGradient(0,0,4,0,0,w*.48);
 csh.addColorStop(0,'rgba(0,0,0,.86)');csh.addColorStop(.65,'rgba(0,0,0,.52)');
 csh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=csh;ctx.beginPath();ctx.arc(0,0,w*.48,0,6.283);ctx.fill();ctx.restore();
 if(o.ring){ ctx.save();ctx.globalAlpha=alpha*(o.ringAlpha!=null?o.ringAlpha:1);
  ctx.strokeStyle=o.ring; ctx.lineWidth=3.5;
  const rx=Math.min(w*.44,L.spacing*.52),ry=Math.max(9,h*.055);
  // shape carries the meaning, not hue alone: valid targets get a dashed
  // ring, the acting combatant a solid double ring
  if(o.ringDash)ctx.setLineDash([8,6]);
  ctx.beginPath();ctx.ellipse(0,5,rx,ry,0,0,6.283);ctx.stroke();
  if(o.ringDouble){ ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(0,5,rx*.78,ry*.72,0,0,6.283);ctx.stroke(); }
  ctx.restore(); }
 /* Feet planted, rest moves. Shadow, light pool and ring above stay
    on the ground line, and so do the feet: idle/gait motion NEVER
    translates the sprite (the old bodyX/bodyY rise-and-shift lifted
    the whole figure off its planted shadow — levitation). Instead
    o.sway rotates only the body ABOVE the ankles about an ankle
    pivot, while the lower band (feet, shins, robe hem) is drawn
    pixel-identical every frame. o.rot remains whole-body rotation
    about the feet for lunges/death falls, where the whole figure
    really does move. Rigid throughout: no scale/squash/skew — a
    person does not grow/shrink. */
 ctx.rotate(o.rot||0);
 if(o.flip)ctx.scale(-1,1);
 // one baked figure (ink outline + halo + rim light pre-rendered):
 // the old path stamped 11 shadowBlur draws per figure per frame,
 // which is what made phone GPUs flicker and show raster-tile blocks
 const fig=figureSprite(img,o),k=h/fig.FH;
 if(o.flash>0)ctx.filter=`brightness(${1+o.flash*1.6}) saturate(${1-o.flash*.5})`;
 else if(o.down)ctx.filter='saturate(.3) brightness(.78)'; // Death's Door: drained of colour
 const dw=fig.c.width*k,dh=fig.c.height*k,dx=-dw/2,dy=-h-fig.pad*k;
 const sway=o.sway||0;
 if(o.death){ ctx.filter='none'; drawDeath(ctx,fig,img,h,dx,dy,dw,dh,o.death.t); ctx.restore(); return; }
 if(!sway){ ctx.drawImage(fig.c,dx,dy,dw,dh); }
 else{ const seamY=-h*.15; // ankle/shin line: below this, nothing moves
  // lower band, static; its top clip edge tilts with the sway so the
  // two halves partition the figure exactly — no gap, no double-draw
  const tilt=Math.tan(sway),x0=dx-4,x1=dx+dw+4,yBot=dy+dh+4;
  ctx.save();ctx.beginPath();
  ctx.moveTo(x0,seamY+x0*tilt);ctx.lineTo(x1,seamY+x1*tilt);
  ctx.lineTo(x1,yBot);ctx.lineTo(x0,yBot);ctx.closePath();ctx.clip();
  ctx.drawImage(fig.c,dx,dy,dw,dh);ctx.restore();
  // upper body rotates about the ankle pivot (0,seamY): displacement
  // is zero at the seam and grows with height, so the head arcs
  // while the feet never leave the ground line
  ctx.save();
  ctx.translate(0,seamY);ctx.rotate(sway);ctx.translate(0,-seamY);
  // clip in image space (under the rotation), so its bottom edge is
  // the same tilted seam line the lower band was clipped against
  ctx.beginPath();ctx.rect(x0,dy-4,dw+8,seamY-dy+4);ctx.clip();
  ctx.drawImage(fig.c,dx,dy,dw,dh);ctx.restore(); }
 ctx.restore(); }
/* Death dissolve, drawn in the figure's own (tilted, sunk) frame, feet at y=0.
   t = linear progress. 0–.13 white flash (~120ms) · .13–.40 crossfade to the cached
   ink silhouette · .35–1 the silhouette dissolves from the head down in ragged
   strips (a moving clip edge) with a faint rim at the edge. */
function drawDeath(ctx,fig,img,h,dx,dy,dw,dh,t){
 const sil=silhouette(img),sw=h*img.naturalWidth/img.naturalHeight;
 const x=clamp((t-.13)/.27,0,1);
 if(x<1){ ctx.save(); ctx.globalAlpha=1-x; ctx.drawImage(fig.c,dx,dy,dw,dh); ctx.restore(); }
 if(t<.13){ ctx.save(); ctx.globalAlpha=1-t/.13; ctx.filter='brightness(8) saturate(0)'; ctx.drawImage(fig.c,dx,dy,dw,dh); ctx.restore(); }
 if(x>0){ const dp=clamp((t-.35)/.65,0,1),N=6,cw=sw/N,sh0=sil.height;
  ctx.save(); ctx.globalAlpha=(t>.9?clamp((1-t)/.1,0,1):1)*x;
  for(let j=0;j<N;j++){ const e=-h+dp*h*1.08+Math.sin(j*2.3+1)*h*.035*dp; // top of what is left of this strip
   if(e>=0)continue; const top=Math.max(e,-h),sy=(top+h)/h*sh0;
   ctx.drawImage(sil,j*sil.width/N,sy,sil.width/N,sh0-sy,-sw/2+j*cw,top,cw+.6,-top); }
  if(dp>0&&dp<1){ const ey=-h+dp*h*1.08; ctx.globalCompositeOperation='screen'; ctx.fillStyle='rgba(190,205,225,.35)'; ctx.fillRect(-sw*.4,ey-1,sw*.8,2); }
  ctx.restore(); } }
/* Baked figure: brightened sprite + 8-direction ink outline + soft halo
   + warm/cool rim passes (or target glow), rendered once per variant.
   Per frame a figure is a single drawImage. */
const FIGCACHE={};
function figureSprite(img,o){ // LRU: a hit re-inserts the entry at the young end
 const tintQ=o.tint?Math.round(o.tint/7)*7:0;
 const key=[img.src,o.rimWarm||'',o.rimCool||'',o.rimDX||0,o.rimDY||0,o.glow||'',tintQ,o.dim?'dim':''].join('|');
 if(FIGCACHE[key]){ const hit=FIGCACHE[key]; delete FIGCACHE[key]; FIGCACHE[key]=hit; return hit; }
 const FH=600,pad=o.glow?104:56,aspect=img.naturalWidth/img.naturalHeight;
 const FW=Math.round(FH*aspect);
 const c=document.createElement('canvas');c.width=FW+pad*2;c.height=FH+pad*2;
 const g=c.getContext('2d'),x0=pad,y0=pad,sil=silhouette(img);
 g.save();g.globalAlpha=.45;g.shadowColor='rgba(0,0,0,.9)';
 g.shadowBlur=44;g.shadowOffsetY=12;
 g.drawImage(sil,x0-FW*.045,y0-FH*.028+6,FW*1.09,FH*1.056);g.restore();
 g.save();g.globalAlpha=.75; // thinner, softer ink line: the figure sits in the light, not on a sticker
 for(let i=0;i<8;i++){const a=i*Math.PI/4;
  g.drawImage(sil,x0+Math.cos(a)*5,y0+Math.sin(a)*5,FW,FH);}
 g.restore();
 const spr=brightSprite(img);
 if(tintQ)g.filter=`hue-rotate(${tintQ}deg)`;
 if(o.dim){ // non-targets: darkened and drained at FULL alpha (not a faded ghost) — brightness .42, saturate .35
  g.filter=(tintQ?`hue-rotate(${tintQ}deg) `:'')+'brightness(.42) saturate(.35)';
  g.drawImage(spr,x0,y0,FW,FH); }
 else if(o.glow){g.shadowColor=o.glow;g.shadowBlur=84;
  g.drawImage(spr,x0,y0,FW,FH);g.drawImage(spr,x0,y0,FW,FH);}
 else{ // warm lantern rim on one edge, cool moonlight on the other:
  // the second draw covers the first, leaving both rims peeking out
  const dx=(o.rimDX||0)*2.6,dy=(o.rimDY||0)*2.6;
  g.shadowBlur=16;
  g.shadowColor=o.rimWarm||'rgba(255,186,92,.7)';
  g.shadowOffsetX=dx;g.shadowOffsetY=dy;g.drawImage(spr,x0,y0,FW,FH);
  g.shadowColor=o.rimCool||'rgba(140,205,255,.5)';
  g.shadowOffsetX=-dx;g.shadowOffsetY=-dy;g.drawImage(spr,x0,y0,FW,FH); }
 const fig={c,FH,pad}; FIGCACHE[key]=fig;
 const keys=Object.keys(FIGCACHE);
 if(keys.length>90)delete FIGCACHE[keys[0]];
 return fig; }
function unitDrawPos(u){ return {x:u.x+(u.recoil||0),y:u.y}; }
/* Plate metrics follow the Text-size setting through L.name: HP/stress
   numbers scale with it (bars grow to hold them), chip height likewise.
   The plate WIDTH is not touched — text shrinks to fit instead. */
let _pm=null;
function plateMetrics(){ if(_pm&&_pm.nm===L.name)return _pm; // memoised per Text-size/layout, no per-frame allocation
 const fs=clamp(L.name*.86,10,15),hpH=Math.round(fs*1.2),cfs=clamp(L.name*.78,10,13.5);
 return _pm={nm:L.name,fs,hpH,stH:hpH-2,cfs,chipH:Math.round(cfs*1.4)}; }
/* Slim bars with the numbers inside them — the whole plate stays compact
   enough to live above the sprite's head. Returns the height used.
   o.pred = {lo,hi}: predicted damage drawn on the bar (solid = minimum,
   hatched pulsing = up to maximum, plus a KILL / DD tag). The pale strip
   between the live bar and u.trailHp is the damage trail. */
function drawBars(ctx,u,x,y,w,o){ o=o||{}; const pm=plateMetrics(),H=pm.hpH,frac=clamp(u.dispHp/u.maxHp,0,1);
 ctx.fillStyle='rgba(0,0,0,.85)'; ctx.fillRect(x-w/2,y,w,H);
 const bx=x-w/2+1,bw=w-2;
 ctx.fillStyle='rgba(96,44,50,.62)'; ctx.fillRect(bx,y+1,bw,H-2); // visible empty track, like the stress bar
 // damage trail: the HP just lost, pale, held then drained (drawUnit moves trailHp)
 const tf=u.trailHp!=null?clamp(u.trailHp/u.maxHp,0,1):frac;
 if(tf>frac+.002){ ctx.fillStyle='rgba(246,230,206,.88)'; ctx.fillRect(bx+bw*frac,y+1,bw*(tf-frac),H-2); }
 // HP thresholds at a glance: steady red, amber when hurt, bright alarm when critical
 ctx.fillStyle=u.dd?'#ff2e2e':frac>.5?'#c93a3a':frac>.25?'#e07a2e':'#ff4030';
 ctx.fillRect(bx,y+1,bw*frac,H-2);
 ctx.fillStyle='rgba(0,0,0,.65)';
 for(let q=1;q<4;q++)ctx.fillRect(x-w/2+(w*q/4)-.5,y+1,1,H-2); // quarter ticks: read HP without colour
 if(frac<=.25&&!u.dead){ctx.fillStyle='rgba(255,90,60,.55)';ctx.fillRect(bx,y+1,bw*frac,3);}
 // predicted damage on the target: solid = least it will do, hatched = up to the most
 let tag='';
 const pr=o.pred;
 if(pr&&u.hp>0){ const f0=clamp(u.hp/u.maxHp,0,1),f1=clamp((u.hp-pr.lo)/u.maxHp,0,1),f2=clamp((u.hp-pr.hi)/u.maxHp,0,1);
  ctx.fillStyle='#ffe9b0'; ctx.fillRect(bx+bw*f1,y+1,bw*(f0-f1),H-2);
  const hx=bx+bw*f2,hw=bw*(f1-f2);
  if(hw>.5){ const pa=o.rm?.75:.6+.3*Math.sin((o.t||0)*5.5);
   ctx.save();ctx.beginPath();ctx.rect(hx,y+1,hw,H-2);ctx.clip();
   ctx.fillStyle=`rgba(255,233,176,${pa*.5})`;ctx.fillRect(hx,y+1,hw,H-2);
   ctx.strokeStyle=`rgba(60,22,10,${pa})`;ctx.lineWidth=1.5;ctx.beginPath();
   for(let hh=hx-H;hh<hx+hw;hh+=5){ctx.moveTo(hh,y+H);ctx.lineTo(hh+H,y);}ctx.stroke();ctx.restore(); }
  if(u.side==='hero'){ if(!u.dd&&pr.hi>=u.hp)tag='DD'; }
  else if(pr.hi>=u.hp)tag=pr.lo>=u.hp?'KILL':'KILL?'; }
 ctx.strokeStyle=frac<=.25?'rgba(255,120,90,.8)':'rgba(232,207,148,.35)';ctx.lineWidth=1;ctx.strokeRect(x-w/2+.5,y+.5,w-1,H-1);
 // numbers: font from the Text-size setting, shrunk only if the plate is too narrow
 const hpTxt=Math.max(0,Math.round(u.hp))+'/'+u.maxHp,lt=tag||(w>=84?'Health':'HP');
 let f=pm.fs; ctx.font=`700 ${f}px "Crimson Pro",serif`;
 const tw=ctx.measureText(hpTxt).width+ctx.measureText(lt).width+10;
 if(tw>w-2){ f=Math.max(8.5,f*(w-2)/tw); ctx.font=`700 ${f}px "Crimson Pro",serif`; }
 const ty=y+H/2+f*.34;
 ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#fff';ctx.textAlign='left';
 if(tag){ const tgw=ctx.measureText(tag).width+6;
  ctx.fillStyle='rgba(164,35,42,.96)';ctx.fillRect(x-w/2+1,y+1,tgw,H-2);ctx.fillStyle='#fff'; }
 if(tag)ctx.fillText(tag,x-w/2+4,ty); else{ctx.fillStyle='#ffd3cf';ctx.strokeText(lt,x-w/2+3,ty);ctx.fillText(lt,x-w/2+3,ty);ctx.fillStyle='#fff';} // label tinted like its bar, number stays white
 ctx.textAlign='right';
 ctx.strokeText(hpTxt,x+w/2-3,ty);ctx.fillText(hpTxt,x+w/2-3,ty);
 if(u.side!=='hero')return H;
 const sf=clamp((u.dispStress!=null?u.dispStress:u.hero.stress)/200,0,1),y2=y+H+3,SH=pm.stH;
 ctx.fillStyle='rgba(0,0,0,.85)'; ctx.fillRect(x-w/2,y2,w,SH);
 ctx.fillStyle='rgba(58,66,92,.78)'; ctx.fillRect(bx,y2+1,bw,SH-2); // a visible empty track, so 20/200 reads as "a little"
 ctx.fillStyle=u.hero.stress>=150?'#ff4030':u.hero.stress>=100?'#ff8a3a':u.hero.stress>=60?'#ffd76a':'#9db8ff';
 ctx.fillRect(bx,y2+1,bw*sf,SH-2);
 ctx.save();ctx.beginPath();ctx.rect(bx,y2+1,bw*sf,SH-2);ctx.clip();
 ctx.strokeStyle='rgba(10,14,20,.55)';ctx.lineWidth=1.6;ctx.beginPath();
 for(let sx=x-w/2-SH;sx<x+w/2;sx+=6){ctx.moveTo(sx,y2+SH);ctx.lineTo(sx+SH-1,y2);}ctx.stroke();ctx.restore(); // hatched: stress ≠ HP
 // resolve-test tick at 100/200
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(x-.75,y2-.5,1.5,SH+1);
 // same layout as the HP row: a word on the left, "value/200" on the right, both at the HP font size
 const stNum=Math.round(u.hero.stress)+'/200',stLbl=w>=84?'Stress':'Str.'; let f2=f;
 ctx.font=`700 ${f2}px "Crimson Pro",serif`;
 const sw2=ctx.measureText(stNum).width+ctx.measureText(stLbl).width+10; if(sw2>w-2){ f2=Math.max(8.5,f2*(w-2)/sw2); ctx.font=`700 ${f2}px "Crimson Pro",serif`; }
 ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.8)';
 const sty=y2+SH/2+f2*.34;
 ctx.textAlign='left';ctx.fillStyle='#c9d6ff';
 ctx.strokeText(stLbl,x-w/2+3,sty);ctx.fillText(stLbl,x-w/2+3,sty);
 ctx.textAlign='right';ctx.fillStyle='#fff';
 ctx.strokeText(stNum,x+w/2-3,sty);ctx.fillText(stNum,x+w/2-3,sty);
 return H+3+SH; }
/* the intent chip's own glyph per kind (⚔ attack, ⚔+ heavy, ⚔⚔ all, ↯ dread,
   ☣ blight/bleed, ⇤ moving); label colours come from intentOf */
const INTENT_GLYPH={attack:'⚔',heavy:'⚔+',aoe:'⚔⚔',stress:'↯',dot:'☣',move:'⇤'};
/* The enemy's intent for the plate. Outside the anim phase this may call
   intentOf (it rolls the next skill once and keeps it — exactly what the
   telegraph always did), memoised so it is not recomputed every frame.
   DURING anim it NEVER calls intentOf: the acting enemy has already
   cleared nextSkill, so intentOf would re-roll the next skill. It reads
   the cache instead (set here, and by enemyAct). */
function intentCached(u,C){ if(C.phase==='anim')return u._intent||null;
 const key=C.round+'|'+C.activeUid+'|'+C.heroes.length+'|'+C.enemies.indexOf(u)+'|'+(u.stun?1:0)+'|'+u.nextSkill;
 if(!u._intent||u._intentKey!==key){ u._intent=intentOf(u); u._intentKey=key; }
 return u._intent; }
/* Statuses as small glyph chips on the plate — full names live in the
   tap-to-inspect preview, never as text stacked over the body. The intent
   chip (filled, [glyph,col,true]) is always leftmost; at most 3 chips,
   then "+n". */
function statusChips(u){ const chips=[],C=EXP&&EXP.combat;
 if(u.side==='enemy'&&C&&!u.stun&&!u.dead){
  const it=intentCached(u,C); if(it)chips.push([INTENT_GLYPH[it.kind]||it.label.split(' ')[0],it.col,true]); }
 if(u.dd)chips.push(['☠ DD','#ff5040']);
 if(u.dots&&u.dots.bleed)chips.push(['●'+u.dots.bleed.rounds,'#ff6a5c']);
 if(u.dots&&u.dots.blight)chips.push(['☣'+u.dots.blight.rounds,'#9fe86a']);
 if(u.stun)chips.push(['★','#ffe9a8']);
 if(u.mark>0)chips.push(['◎'+u.mark,'#ff9ecf']);
 const buffR=(u.buffs||[]).filter(b=>Object.values(b.mod).some(v=>v>0));
 const debuffR=(u.buffs||[]).filter(b=>Object.values(b.mod).some(v=>v<0));
 if(debuffR.length)chips.push(['▼'+Math.max(...debuffR.map(b=>b.rounds)),'#c9a7e8']);
 if(buffR.length)chips.push(['▲'+Math.max(...buffR.map(b=>b.rounds)),'#ffe9b8']);
 if(u.side==='hero'&&u.hero.affliction)chips.push(['✶','#ffab9e']);
 if(u.side==='hero'&&u.hero.virtue)chips.push(['✦','#7fd4c9']);
 if(chips.length>3)return chips.slice(0,3).concat([['+'+(chips.length-3),'#d8e2f0']]);
 return chips; }
/* One compact plate — name, bars, status chips — drawn entirely above the
   sprite's head with clearance, sized to the rank spacing so neighbouring
   plates never collide. o.headY is the top of the sprite. o.reserve keeps
   the chip row's height even when empty (combat), so plates hold still as
   statuses come and go; the plate rect is cached on the unit (u._plate)
   for plate-aware floaters. */
function drawPlate(ctx,o){ const w=clamp(L.spacing-8,56,112),pm=plateMetrics();
 let ns=L.name; ctx.font=`700 ${ns}px Cinzel,serif`;
 const tw=ctx.measureText(o.label).width;
 if(tw>w-12){ns=Math.max(10,ns*(w-12)/tw);ctx.font=`700 ${ns}px Cinzel,serif`;}
 const barsH=o.unit.side==='hero'?pm.hpH+3+pm.stH:pm.hpH;
 const chipsH=(o.chips&&o.chips.length)||o.reserve?pm.chipH+3:0;
 const hgt=4+ns+3+barsH+chipsH+4, bottom=o.headY-13;
 const top=Math.max(L.stageTop+3,bottom-hgt); // never slide under the top bar
 // a plate never leaves the screen, even for an edge-rank figure
 const px=clamp(o.x,w/2+4,Math.max(w/2+4,VW-w/2-4))+(o.dx||0);
 ctx.save(); ctx.globalAlpha*=o.alpha!=null?o.alpha:1;
 ctx.fillStyle='rgba(4,7,12,.80)';
 ctx.beginPath();ctx.roundRect(px-w/2,top,w,hgt,6);ctx.fill();
 ctx.strokeStyle=o.accent||'rgba(201,164,92,.38)';ctx.lineWidth=o.accentW||(o.accent?1.8:1);ctx.stroke();
 ctx.textAlign='center';ctx.fillStyle=o.labelCol||'#f3e5c0';
 ctx.fillText(o.label,px,top+4+ns*.92);
 drawBars(ctx,o.unit,px,top+4+ns+3,w-10,o);
 if(o.chips&&o.chips.length){ const gap=3,cy2=top+4+ns+3+barsH+3,CH=pm.chipH;
  // chip widths measured from their glyphs (●12 is wider than ★), and
  // the row shrinks as one if it would outgrow the plate
  ctx.textAlign='center'; let cfs=pm.cfs; ctx.font=`700 ${cfs}px "Crimson Pro",serif`;
  let widths=o.chips.map(([glyph])=>Math.max(CH+4,ctx.measureText(glyph).width+8));
  let total=widths.reduce((a,b)=>a+b,0)+(o.chips.length-1)*gap;
  if(total>w-8){ cfs=Math.max(8.5,cfs*(w-8)/total);
   ctx.font=`700 ${cfs}px "Crimson Pro",serif`;
   widths=o.chips.map(([glyph])=>Math.max(CH,ctx.measureText(glyph).width+7));
   total=widths.reduce((a,b)=>a+b,0)+(o.chips.length-1)*gap; }
  let cx=px-total/2;
  o.chips.forEach(([glyph,col,intent],i)=>{ const cw=widths[i];
   // the intent chip is FILLED with its colour; status chips stay outlined
   ctx.fillStyle=intent?'rgba(30,12,12,.92)':'rgba(255,255,255,.07)';
   ctx.beginPath();ctx.roundRect(cx,cy2,cw,CH,4);ctx.fill();
   if(intent){ ctx.save();ctx.globalAlpha*=.3;ctx.fillStyle=col;ctx.fill();ctx.restore(); }
   ctx.strokeStyle=col;ctx.lineWidth=intent?1.6:1;ctx.stroke();
   ctx.fillStyle=intent?'#fff':col;ctx.fillText(glyph,cx+cw/2,cy2+CH/2+cfs*.34);
   cx+=cw+gap; }); }
 ctx.restore();
 const rect={top,w,x:px,bot:top+hgt};
 if(o.reserve)o.unit._plate=rect;
 return rect; }
/* Idle life for a baked sprite — FEET PLANTED, REST MOVES. A person
   does not grow and shrink (no scale/squash/skew, sprite at natural
   size every frame), and a standing person does not levitate either:
   the previous whole-figure rise/shift translations lifted the feet
   off the planted contact shadow and read as floating. So idle is
   rotation ONLY, applied in drawSprite to the body above the ankles
   about an ankle pivot — feet, shins and robe hem are pixel-identical
   every frame, the head arcs side to side. Breathing reads as a
   small lean synced to the breath (chest opening, weight settling
   over planted feet), never a lift. Two incommensurate frequencies
   per figure plus desynced phases keep it from reading as a
   metronome, and nobody moves in unison. Status reads in the body:
   stunned slumps (tilt) and barely moves, bleeding/blighted
   shudders now and then, death's door breathes hard and sways, the
   afflicted cannot settle. The acting combatant stands readier
   (lean in); a valid target tenses (lean back). Enemy flavour is
   timing and rotation only (the doll's head-tilt twitch, the
   ghoul's hunch jerk, the leech's rolling undulation).
   Reduced motion: a static pose (the stunned slump tilt remains, as
   information). bodyX/bodyY are returned as 0 for callers' sake:
   idle never translates the figure. */
/* Amplitude is calm and subtle: sway roughly doubled from the old
   rotation-about-feet values to compensate for the removed
   translations and the shorter ankle-pivot lever, so at a ~300px
   sprite the head still arcs ~8-10px laterally peak-to-peak
   (period ~3s) — perceptible when watching a figure, never a
   rocking puppet, feet exactly still. */
const IDLE_POSE={ // rate: breath tempo · sway: rad about the ankles
 knight:{rate:1.90,sway:.015}, warden:{rate:2.05,sway:.016},
 witch:{rate:1.80,sway:.018}, alchemist:{rate:2.30,sway:.016},
 hunter:{rate:2.20,sway:.016}, cantor:{rate:1.85,sway:.016},
 servant:{rate:1.65,sway:.018}, ghoul:{rate:2.50,sway:.019},
 hound:{rate:3.60,sway:.009}, widow:{rate:1.55,sway:.020},
 doll:{rate:1.30,sway:.008}, revenant:{rate:1.70,sway:.016},
 leech:{rate:2.10,sway:.022}, steward:{rate:1.60,sway:.010}};
function idlePulse(t,ph,period,width){ // brief 0->1->0 envelope, once per period
 const p=((t+ph*2.39)%period+period)%period/period;
 return p<width?Math.sin(p/width*Math.PI):0; }
function idlePose(t,ph,kind,st){ st=st||{};
 const prof=IDLE_POSE[kind]||{rate:1.95,sway:.016};
 if(reducedMotion()){ const r=st.stun?.06:0; return{rot:r,sway:r,bodyX:0,bodyY:0}; }
 let rate=prof.rate,sway=prof.sway;
 if(st.dd){rate*=1.55;sway*=1.55;}              // laboured breathing
 else if(st.afflicted){rate*=1.25;sway*=1.4;}   // restless
 if(st.active)rate*=1.15;                       // ready stance
 if(st.stun)sway*=.2;                           // slumped stillness
 const damp=st.damp!=null?st.damp:1;
 let breath=(Math.sin(t*rate+ph)+.35*Math.sin(t*rate*2.17+ph*1.3))/1.35;
 breath=Math.sign(breath)*Math.pow(Math.abs(breath),.8); // dwell at full inhale/exhale
 /* weight sway about the ankles at a slower, unrelated tempo, plus a
    lean synced to the breath — the upper body moves, feet do not */
 let rot=(Math.sin(t*rate*.53+ph*1.7)+.4*Math.sin(t*rate*.31+ph*.6))/1.4*sway*damp
  +breath*sway*.28*damp;
 if(kind==='doll'){ const tw=idlePulse(t,ph,4.2,.07)*(st.stun?.15:1); // unnatural head-tilt twitch
  rot+=tw*.028; }
 else if(kind==='ghoul'){ const tw=idlePulse(t,ph,3.6,.08)*(st.stun?.15:1); // feral hunch jerk
  rot+=tw*.020; }
 else if(kind==='leech'){ // rolling undulation: bend-like rock, base planted
  rot+=Math.sin(t*rate*1.35+ph)*.007*damp; }
 if(st.dot){ const sh=idlePulse(t,ph,3.7,.09);    // pain shudder
  rot+=sh*Math.sin(t*34+ph)*.012; }
 if(st.dd)rot+=Math.sin(t*13+ph)*.0015;           // tremble
 if(st.afflicted)rot+=(Math.sin(t*2.3+ph*2)*.007+Math.sin(t*1.9+ph)*.004)*damp;
 if(st.stun)rot+=.06;                             // rigid slump: tilt only, no sink
 const facing=st.facing||0;
 if(st.active){ // alert ready stance: lean in, quicker breath — no bob
  rot+=facing*.020+Math.sin(t*3.4+ph)*.003*damp; }
 if(st.target){ rot-=facing*.013;                 // flinch-ready tension: lean back
  rot+=Math.sin(t*17+ph)*.002; }
 return{rot,sway:rot,bodyX:0,bodyY:0}; }
function drawUnit(ctx,u,t,dt){ const s=scene();
 if(u.dispHp==null)u.dispHp=u.hp;
 u.dispHp+=(u.hp-u.dispHp)*Math.min(1,dt*7);
 if(Math.abs(u.hp-u.dispHp)<.05)u.dispHp=u.hp;
 /* damage trail: the lost HP stays as a pale strip for .35s (clock stops in
    hit-stop with everything else), then drains. Heals and reduced motion
    just snap it to the live value. */
 if(u.trailHp==null){u.trailHp=u.hp;u._hpPrev=u.hp;}
 if(u.hp<u._hpPrev-.01)u.trailHold=.35;
 u._hpPrev=u.hp;
 if(u.hp>=u.trailHp||reducedMotion())u.trailHp=u.hp;
 else if(u.trailHold>0)u.trailHold-=dt;
 else{ u.trailHp+=(u.hp-u.trailHp)*Math.min(1,dt*3.4); if(u.trailHp-u.hp<.05)u.trailHp=u.hp; }
 if(u.side==='hero'){ if(u.dispStress==null)u.dispStress=u.hero.stress;
  u.dispStress+=(u.hero.stress-u.dispStress)*Math.min(1,dt*7);
  if(Math.abs(u.hero.stress-u.dispStress)<.05)u.dispStress=u.hero.stress; }
 u.recoil=(u.recoil||0)*Math.pow(.0001,dt*2.4);
 u.flash=Math.max(0,(u.flash||0)-dt*5);
 if(u.homeX!=null&&!u.lunging){u.x+=(u.homeX-u.x)*Math.min(1,dt*5.5);
  u.y+=(u.homeY-u.y)*Math.min(1,dt*5.5);}
 const ph=u.phase||0, rm=reducedMotion();
 const C=EXP.combat;
 const isActive=C&&C.activeUid===u.uid;
 const targets=C&&C.phase==='player'&&C.selSkill!=null?validTargets(activeUnit(),curSkill()):[];
 const isTarget=targets.includes(u);
 /* skill-card hover (mouse): that skill's valid targets, ringed faintly, before it is picked */
 const hovAct=C&&C.phase==='player'&&C.selSkill==null&&C.hoverSkill!=null&&!u.dead?activeUnit():null;
 const hovSk=hovAct&&hovAct.side==='hero'?skillsOf(hovAct)[C.hoverSkill]:null;
 const isHover=!!hovSk&&!isTarget&&validTargets(hovAct,hovSk).includes(u);
 const h=UH(u);
 /* idle sway rotates the upper body over planted feet (pose.sway);
    damped while lunging so it never fights the attack motion.
    Windup lean/crouch ease in and out instead of popping — the
    crouch is an upper-body pitch, never a sink into the floor. */
 const pose=u.dead?{rot:0,sway:0,bodyX:0,bodyY:0}
  :idlePose(t,ph,u.side==='hero'?u.hero.cls:u.key,{
   stun:!!u.stun,dd:!!u.dd,
   dot:!!(u.dots&&(u.dots.bleed||u.dots.blight)),
   afflicted:u.side==='hero'&&!!u.hero.affliction,
   active:isActive&&!u.lunging,target:isTarget,
   facing:PORTRAIT?0:(u.side==='hero'?1:-1),
   damp:u.lunging?.35:1});
 u._leanD=(u._leanD||0)+((u.lean||0)-(u._leanD||0))*Math.min(1,dt*11);
 u._crouchD=(u._crouchD||0)+((u.crouch||0)-(u._crouchD||0))*Math.min(1,dt*11);
 const crouchPitch=(u._crouchD||0)*.04*(Math.sign(u._leanD)||(u.side==='hero'?-1:1));
 const sway=pose.sway+crouchPitch;
 let alpha=u.alpha!=null?u.alpha:1,rot=u._leanD,y=u.y,dim=false;
 /* while targeting, everyone who cannot be chosen steps back into the
    dark — a cached darkened figure variant at full alpha (not a faded
    ghost); valid targets stay lit with their dashed ring and ▼ marker,
    so the choice reads by brightness and shape, never hue alone */
 if(C&&C.phase==='player'&&C.selSkill!=null&&!isTarget&&!isActive)dim=true;
 // threat telegraph: the hero the winding-up enemy has chosen
 const threatened=u.side==='hero'&&!u.dead&&!!(C&&C.threat&&C.threat.includes(u.uid));
 // predicted damage for the bar (cached: targetPreview is not free)
 let pred=null;
 if(isTarget&&!u.dead){ const sk=curSkill(),act=activeUnit();
  if(sk&&act&&sk.mult>0&&u.side!==act.side){
   const pk=C.round+'|'+C.activeUid+'|'+C.selSkill+'|'+Math.round(u.hp)+'|'+u.mark+'|'+u.buffs.length;
   if(!u._pred||u._pred.k!==pk){ const tp=targetPreview(act,sk,u); u._pred=tp.dmg?{k:pk,lo:tp.dmg[0],hi:tp.dmg[1]}:{k:pk}; }
   if(u._pred.lo!=null)pred=u._pred; } }
 /* death is a dissolve: white flash, crossfade to the ink silhouette with a small
    tilt and sink, then it dissolves from the head down with motes along the edge.
    u.deathT is the linear 0..1 of the (unchanged) 900/1150ms tween. Reduced motion: plain fade. */
 let death=null;
 if(u.dead){ const p=u.deathP||0,dt2=u.deathT!=null?u.deathT:p;
  if(rm)alpha=1-p;
  else{ alpha=1; rot=u._leanD+(u.side==='hero'?-1:1)*p*.25; y=u.y+p*14;
   death={t:dt2};
   if(dt2>.35){ const im=IMG[u.img],dw=im&&im.naturalWidth?h*im.naturalWidth/im.naturalHeight:h*.6;
    u._dAcc=(u._dAcc||0)+dt*36;
    if(u._dAcc>=1){ u._dAcc=0; burst(u.x+R(-.3,.3)*dw,y-h+(dt2-.35)/.65*h,2,u.side==='hero'?'255,170,150':'200,215,235',46,.65,2.6,-40); } } } }
 const ring=isTarget?(u.side==='hero'?'rgba(110,255,190,.95)':'rgba(255,90,60,.95)')
  :isHover&&!isActive?(u.side==='hero'?'rgba(110,255,190,.95)':'rgba(255,90,60,.95)')
  :threatened?'rgba(255,72,56,.95)':isActive?'rgba(255,200,90,.95)':u.dd&&!u.dead?'rgba(255,60,50,.6)':null;
 const ringPulse=isTarget?.82+.18*Math.sin(t*3.4):isHover&&!isActive?.4:threatened?(rm?1:.55+.45*Math.abs(Math.sin(t*4.6))):1;
 if(isActive&&!u.dead){ // spotlight pool so the acting combatant reads instantly
  ctx.save();ctx.globalCompositeOperation='screen';
  const sp=ctx.createRadialGradient(u.x,u.y-h*.45,8,u.x,u.y-h*.45,h*.95);
  sp.addColorStop(0,u.side==='hero'?'rgba(255,205,110,.13)':'rgba(255,110,90,.11)');
  sp.addColorStop(1,'rgba(255,205,110,0)');
  ctx.fillStyle=sp;ctx.beginPath();ctx.ellipse(u.x,u.y-h*.42,h*.62,h*.95,0,0,6.283);ctx.fill();
  ctx.restore(); }
 if(u.glowT>0){ u.glowT-=dt; ctx.save();ctx.globalCompositeOperation='screen';
  const gg=ctx.createRadialGradient(u.x,cy(u),6,u.x,cy(u),h*.7);
  gg.addColorStop(0,`rgba(140,255,170,${.34*clamp(u.glowT,0,1)})`);gg.addColorStop(1,'rgba(140,255,170,0)');
  ctx.fillStyle=gg;ctx.beginPath();ctx.arc(u.x,cy(u),h*.7,0,6.283);ctx.fill();ctx.restore(); }
 const celeb=(s.celebrate>0&&u.side==='hero'&&!u.dead&&!rm)?Math.abs(Math.sin(t*7+ph))*-13:0;
 ctx.save();
 drawSprite(ctx,u.img,u.x+(u.recoil||0)+(isActive&&u.side==='hero'&&C.phase==='player'&&!PORTRAIT?14:0),y+celeb,h,{flip:u.side==='enemy'&&u.key==='hound',
  alpha,rot,sway:u.dead?0:sway, // idle/crouch move the upper body; feet stay planted
  flash:u.flash,ring,ringAlpha:ringPulse,
  ringDash:isTarget||threatened||(isHover&&!isActive),death,ringDouble:isActive&&!isTarget&&!threatened,
  tint:u.tint||0,down:!!u.dd,dim,
  // heroes: strong warm lantern rim; enemies: stronger cool rim, so the
  // two lines separate from the backdrop and from each other
  // (the dim variant has no rim at all, so it shares one cache entry)
  rimWarm:dim?null:u.side==='hero'?'rgba(255,190,96,.7)':'rgba(255,178,92,.45)',
  rimCool:dim?null:u.side==='hero'?'rgba(140,205,255,.5)':'rgba(150,215,255,.7)',
  // warm edge faces the lantern between the lines (portrait: from below)
  rimDX:dim?0:PORTRAIT?0:(u.side==='hero'?7:-7),
  rimDY:dim?0:PORTRAIT?7:0,
  glow:isTarget?(u.side==='hero'?'rgba(110,255,190,.8)':'rgba(255,70,45,.85)'):isActive?'rgba(255,190,80,.75)':null});
 ctx.restore();
 if(u.dead)return;
 // Compact plate entirely above the sprite, anchored to the rank (home)
 // position: it never covers the body, and it stays put — fading back —
 // while the combatant lunges, instead of travelling as an overlay.
 const plateX=u.homeX!=null?u.homeX:u.x;
 const plateHeadY=(u.homeY!=null?u.homeY:u.y)-(u.side==='enemy'?Math.max(h,L.sprite*.9):h);
 const distHome=Math.hypot(u.x-plateX,u.y-(u.homeY!=null?u.homeY:u.y));
 const plateTarget=clamp(alpha*(dim?.72:1),0,1)*(u.lunging?.15:1)*clamp(1.2-distHome/300,0,1);
 u.plateA=u.plateA==null?plateTarget:u.plateA+(plateTarget-u.plateA)*Math.min(1,dt*9);
 if(Math.abs(plateTarget-u.plateA)<.01)u.plateA=plateTarget;
 (s._plateQ=s._plateQ||[]).push(()=>{ if(u.plateA>.02){
  const label=(u.side==='hero'?u.name.split(' ')[0]:({servant:'Servant',ghoul:'Ghoul',hound:'Hound',widow:'Widow',doll:'Doll',revenant:'Revenant',leech:'Leech',steward:'Steward'}[u.key]||u.name))+(u.dd?'  ☠':'');
  const accent=isTarget?(u.side==='hero'?'#6effbe':'#ff7a5c'):threatened?'#ff5a4a':isActive?'#ffd76a':u.dd?'#ff5040':null;
  const plate=drawPlate(ctx,{x:plateX,headY:plateHeadY,label,
   labelCol:u.dd?'#ff7a6a':'#f3e5c0',unit:u,chips:statusChips(u),accent,
   accentW:isActive?2.8:isTarget||threatened?2.2:1.8,alpha:u.plateA,
   reserve:true,pred,t,rm,dx:rm?0:Math.sin(t*70)*(u.flash||0)*3}); // plate shakes with its victim
  const marker=isTarget?(u.side==='hero'?'#6effbe':'#ff7a5c'):threatened?'#ff5a4a'
   :(isActive&&u.side==='hero'&&C.phase==='player')?'#ffd76a':null;
  if(marker){ const hot=isTarget&&(s.hoverUid===u.uid||s.selTargetUid===u.uid);
   ctx.save();ctx.globalAlpha=u.plateA;ctx.fillStyle=marker;
   ctx.font=`900 ${hot?17:14}px Cinzel,serif`;ctx.textAlign='center';
   ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';
   const mx=plate.x+plate.w/2-1,my=plate.top+8+Math.sin(t*3.2+(u.phase||0))*2;
   const glyph=isTarget||threatened?'▼':'◆'; // shape, not just colour: target vs acting
   ctx.strokeText(glyph,mx,my);ctx.fillText(glyph,mx,my);
   ctx.restore(); } } });
}
function drawExplore(ctx,t,dt){ const s=scene(),room=EXP.map.rooms[EXP.room];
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
 // hand lantern in front hero's hand, on the side they face. It hangs
 // and sways like something carried — a slow, small pendulum (a couple
 // of px, ~2 degrees) rather than bouncing — and its halo and flame
 // track torch level with the scene glow. Reduced motion: still.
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
 // trap spikes
 if(s.trapT>0){ const p=1-Math.abs(s.trapT-.45)/.45,ty=s.trapY||FLOOR;
  ctx.fillStyle='#c9d6e4';
  for(let i=0;i<7;i++){const x=s.trapX-60+i*20,hgt=48*p;
   ctx.beginPath();ctx.moveTo(x,ty+7);ctx.lineTo(x+7,ty+7-hgt);ctx.lineTo(x+14,ty+7);ctx.closePath();ctx.fill();} }
}
function doorSpots(roomId){ if(roomId==null)roomId=EXP.room;
 const adj=EXP.map.adj[roomId],cur=EXP.map.rooms[roomId];
 return adj.map(id=>{ const r=EXP.map.rooms[id];
  return {id,left:r.x<cur.x-.35,dy:r.y-cur.y}; }); }
/* Door layout: one ordered row of exits (left-hand rooms first, then
   right-hand), spread across the full stage width and biased toward the
   side most exits lead to. The old half-width zones crammed three doors
   into ~55px each on a phone — frames merged and the name plaques were
   clamped narrower than their own text. Now every door is the same size,
   frames keep a guaranteed gap, and each plaque is measured to fit
   inside its door's width on one shared baseline above the arches.
   A curio object stands in front of the row, as furniture would. */
function doorLayout(roomId){ const spots=doorSpots(roomId);
 if(!spots.length)return [];
 const left=spots.filter(d=>d.left).sort((a,b)=>a.dy-b.dy);
 const right=spots.filter(d=>!d.left).sort((a,b)=>a.dy-b.dy);
 const ordered=[...left,...right],n=ordered.length;
 const margin=PORTRAIT?14:20;
 // portrait: the party stands below, so doors own the full width;
 // landscape: the party owns the left half, doors live right of them
 const z0=PORTRAIT?margin:VW*.52,z1=VW-margin,avail=z1-z0;
 const ideal=PORTRAIT?148:clamp(VW*.12,150,205);
 const rowW=Math.min(avail,n*ideal);
 /* A room with a live object (curio/strongroom/rest) keeps a clear gap in
    the door row where the object stands, so doors are laid out BESIDE it
    (left-hand exits left of it, right-hand ones right) instead of behind
    it. If the gap would squeeze doors too small it shrinks, then is dropped
    (phones): the old behind-the-object layout, with doors receding anyway. */
 const rm=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let slots=null;
 if((rm.type==='curio'||rm.type==='treasure'||rm.type==='rest')&&!rm.cleared){
  const ox=PORTRAIT?VW*.5:VW*.765,kO=clamp(L.sprite/272,.52,1.18),minOK=PORTRAIT?88:110;
  for(const f of [1,.6]){ const gw=(224*kO+16)*f,wL=ox-gw/2-z0,wR=z1-(ox+gw/2); if(wL<=0||wR<=0)continue;
   const nL=n<2?(wL>=wR?1:0):clamp(Math.round(n*wL/(wL+wR)),1,n-1),nR=n-nL;
   const sL=nL?Math.min(ideal,wL/nL):1e9,sR=nR?Math.min(ideal,wR/nR):1e9;
   if(Math.min(sL,sR)<minOK)continue;
   slots=ordered.map((d,i)=>{ const lf=i<nL,ww=lf?wL:wR,nn=lf?nL:nR,sl=lf?sL:sR,j=lf?i:i-nL;
    return {x:(lf?z0:ox+gw/2)+(ww-nn*sl)/2+sl*(j+.5),sp:sl}; });
   break; } }
 const spacing=slots?Math.min(...slots.map(q=>q.sp)):rowW/n;
 const bias=(right.length-left.length)/n;
 const rowCx=(z0+z1)/2+bias*Math.min(44,Math.max(0,avail/2-rowW/2)); // a hint of direction, never a lopsided row
 const x0=rowCx-rowW/2;
 // Clear air between frames: stone surround (+4 a side) plus a visible
 // strip of painting, so neighbouring doors read as separate doors in
 // a wall, never one continuous bank of timber. (The old spacing-16
 // width left a 4px seam and thresholds touching edge to edge.)
 const gap=clamp(spacing*(PORTRAIT?.13:.15),10,PORTRAIT?20:26);
 const w=Math.max(38,Math.min(PORTRAIT?112:148,spacing-8-gap));
 const maxH=L.doorFloor-L.stageTop-54;
 const h=clamp(Math.min(L.sprite*1.22,w*2.5),104,Math.max(104,maxH));
 return ordered.map((d,i)=>({...d,x:slots?slots[i].x:x0+spacing*(i+.5),w,h,spacing:slots?slots[i].sp:spacing,idx:i})); }
/* Doors belong to a room's wall, never to the party or the corridor.
   Standing in a room, off is doorOff (0, or shifted with the painting
   by a curio approach within the room) and alpha is 1. During
   corridor travel the caller passes the world-anchored transitOff —
   receding with the origin room on departure, approaching with the
   destination room on arrival, at wall-plane velocity locked to the
   painting — and alpha = the room painting's visibility, so the
   whole door (leaves, frame, threshold, plaque, badge, halo) scrolls
   and fades with its room and is simply not drawn once the corridor
   is established. Transit doors are not tappable. */
function drawDoors(ctx,t,roomId,off,interactive,alpha=1){ const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; }
 if(alpha<=.01)return; // corridor established: no door silhouettes at all
 const layout=doorLayout(roomId);
 // doors recede (dimmer, no plaques) while the curio moment or the map owns the stage
 const rec=interactive?clamp(s.doorRec||0,0,1):0,rmo=reducedMotion(),pan=roomPan(s);
 if(interactive&&layout.length)s.doorLabelBottom=L.doorFloor-layout[0].h-11;
 for(const d of layout){
  const r=EXP.map.rooms[d.id],known=r.visited||r.scouted;
  const {w,h}=d,x=d.x+off,DF=L.doorFloor,y=DF-h,hover=interactive&&s.hoverDoor===d.id;
  if(x+w/2<-30||x-w/2>VW+30)continue;
  // tap target is the door plus its plaque, widened into the gap but
  // never across the midpoint to the next door, so neighbouring exits
  // can't steal each other's taps
  if(interactive){ const tapW=Math.min(d.spacing-4,w+22);
   s.doors.push({id:d.id,x:x-tapW/2,y:y-38,w:tapW,h:h+44}); }
  ctx.save();ctx.globalAlpha*=alpha*(1-.65*rec); // whole door fades with its room
  // unexplored exits glow softly (a slow pulse; still under reduced motion);
  // visited doors are plain wall with a dark edge, gold is for hover/new
  const fresh=!r.visited,gp=rmo?.5:.5+.5*Math.sin(t*2.1+d.id*1.7);
  // doors are interactive: a warm halo keeps them sharp and inviting
  // against the blurred, darkened backdrop (it fades with the door)
  ctx.save();ctx.globalCompositeOperation='screen';
  const dg=ctx.createRadialGradient(x,y+h*.45,8,x,y+h*.45,Math.max(w,h)*.62);
  dg.addColorStop(0,`rgba(255,186,96,${hover?.30:fresh?.13+.08*gp:.10})`);dg.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=dg;ctx.beginPath();ctx.arc(x,y+h*.45,Math.max(w,h)*.62,0,6.283);ctx.fill();ctx.restore();
  // stone surround
  const arch=(hw,top)=>{ctx.beginPath();
   ctx.moveTo(x-hw,DF);ctx.lineTo(x-hw,top+hw*.92);
   ctx.quadraticCurveTo(x-hw,top,x,top);
   ctx.quadraticCurveTo(x+hw,top,x+hw,top+hw*.92);
   ctx.lineTo(x+hw,DF);ctx.closePath();};
  arch(w/2+4,y-5);
  const sg=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
  sg.addColorStop(0,'#2b3648');sg.addColorStop(.5,'#46536b');sg.addColorStop(1,'#232d3e');
  ctx.fillStyle=sg;ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':fresh?`rgba(232,196,110,${.42+.3*gp})`:'rgba(14,10,6,.9)';
  ctx.lineWidth=hover?3.5:2.4;ctx.stroke();
  // carved stone: voussoir seams radiate round the arch, mortar courses run down the jambs,
  // and a keystone sits proud at the crown (gothic arch, not a flat frame)
  { const hw=w/2+4,top=y-5,ink='rgba(8,10,14,.5)';
   ctx.save(); ctx.strokeStyle=ink; ctx.lineWidth=1.2;
   for(let k=1;k<6;k++){ const a=Math.PI*(k/6),cx0=x-Math.cos(a)*hw,cy0=top+hw*.92-Math.sin(a)*hw*.92;
    const ix=x-Math.cos(a)*(hw-4),iy=top+hw*.92-Math.sin(a)*(hw-4)*.92;
    ctx.beginPath();ctx.moveTo(cx0,cy0);ctx.lineTo(ix,iy);ctx.stroke(); }
   for(let cy1=DF-18;cy1>top+hw*.92;cy1-=24+((d.id*5)%7)){ ctx.beginPath();
    ctx.moveTo(x-hw,cy1);ctx.lineTo(x-hw+4,cy1);ctx.moveTo(x+hw-4,cy1);ctx.lineTo(x+hw,cy1);ctx.stroke(); }
   const kw=Math.max(9,w*.16);
   ctx.fillStyle='#55627a';ctx.strokeStyle='rgba(8,10,14,.75)';ctx.lineWidth=1.3;
   ctx.beginPath();ctx.moveTo(x-kw/2,top-6);ctx.lineTo(x+kw/2,top-6);ctx.lineTo(x+kw*.38,top+9);ctx.lineTo(x-kw*.38,top+9);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='rgba(226,238,250,.28)';ctx.fillRect(x-kw/2+1,top-6,kw-2,2.2); // snow on the keystone
   ctx.restore(); }
  // dark opening
  arch(w/2,y);
  const g=ctx.createLinearGradient(0,y,0,DF);
  g.addColorStop(0,hover?'#16233a':'#070d16');g.addColorStop(1,'#02040a');
  ctx.fillStyle=g;ctx.fill();
  // twin door leaves, ajar, with a slit of lantern light between them
  ctx.save(); arch(w/2,y); ctx.clip();
  const leaf=(dir)=>{ const lx=dir<0?x-w/2:x+3,lw=w/2-3;
   const lg=ctx.createLinearGradient(lx,0,lx+lw,0);
   lg.addColorStop(0,dir<0?'#3a2a18':'#2c1f12');lg.addColorStop(1,dir<0?'#241708':'#1a1106');
   ctx.fillStyle=lg;ctx.fillRect(lx,y+6,lw,h);
   // planks: each board its own tone, dark seams between
   for(let i=0;i<4;i++){ const sh=((d.id*7+i*13+(dir<0?0:5))%5);
    ctx.fillStyle=sh<2?'rgba(0,0,0,.16)':sh>3?'rgba(210,160,100,.07)':'rgba(0,0,0,.03)';
    ctx.fillRect(lx+lw*i/4,y+6,lw/4,h); }
   ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=2;
   for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(lx+lw*i/4,y+10);ctx.lineTo(lx+lw*i/4,DF);ctx.stroke();}
   ctx.strokeStyle='rgba(190,150,100,.20)';ctx.lineWidth=1.2;
   for(let i=0;i<5;i++){const gx=lx+lw*(.14+i*.18)+((d.id*17+i*29)%7);
    ctx.beginPath();ctx.moveTo(gx,y+18);
    ctx.bezierCurveTo(gx+3,y+h*.35,gx-3,y+h*.65,gx+2,DF-8);ctx.stroke();}
   const frost=ctx.createLinearGradient(0,DF-h*.34,0,DF);
   frost.addColorStop(0,'rgba(200,228,250,0)');frost.addColorStop(1,'rgba(200,228,250,.30)');
   ctx.fillStyle=frost;ctx.fillRect(lx,DF-h*.34,lw,h*.34);
   ctx.fillStyle='rgba(255,220,170,.10)';ctx.fillRect(dir<0?lx+lw-7:lx,y+14,5,h-24);
   // wrought-iron bands with rivets and tapered strap hinges, not flat bars
   const hx=dir<0?lx:lx+lw; // hinge side (outer edge)
   for(const by of [y+h*.26,y+h*.72]){
    ctx.fillStyle='#161a22';ctx.fillRect(lx+1,by,lw-2,8);
    ctx.fillStyle='rgba(170,180,200,.16)';ctx.fillRect(lx+1,by,lw-2,1.4);
    ctx.fillStyle='#3a4050';
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(lx+lw*(.18+i*.32),by+4.2,1.5,0,6.283);ctx.fill();}
    ctx.fillStyle='#161a22';ctx.beginPath(); // strap hinge: wide at the pin, tapering inward
    ctx.moveTo(hx,by-3);ctx.lineTo(hx+(dir<0?1:-1)*lw*.78,by+2.5);ctx.lineTo(hx+(dir<0?1:-1)*lw*.78,by+5.5);ctx.lineTo(hx,by+11);ctx.closePath();ctx.fill(); }
   // iron ring pull on a boss plate (cold iron, warming under the cursor)
   const rx=dir<0?x-12:x+12,ry=DF-h*.42;
   ctx.fillStyle='#262a32';ctx.beginPath();ctx.arc(rx,ry,4.2,0,6.283);ctx.fill();
   ctx.strokeStyle=hover?'#d9b36a':'#7d7a6e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(rx,ry+5.5,5,0,6.283);ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.arc(rx-1.2,ry-1.2,1.2,0,6.283);ctx.fill(); };
  leaf(-1); leaf(1);
  ctx.fillStyle=`rgba(255,190,90,${.5+.06*Math.sin(t*1.9+d.id)})`;
  ctx.fillRect(x-2.5,y+26,5,h-30);
  const spill=ctx.createRadialGradient(x,DF,4,x,DF,w*.9);
  spill.addColorStop(0,`rgba(255,180,80,${hover?.30:.16})`);spill.addColorStop(1,'rgba(255,160,60,0)');
  ctx.fillStyle=spill;ctx.fillRect(x-w,y,w*2,h);
  ctx.restore();
  // grade into the wall: the room painting's own pixels through the arch
  // (soft-light, so the door takes the wall's tone), a vertical shade, and
  // the lantern's edge light on the side the party stands
  ctx.save(); arch(w/2+4,y-5); ctx.clip();
  const ga=ctx.globalAlpha;
  // (no painting overlay on the leaves: blending the wall's pixels in made the wood look see-through)
  ctx.globalAlpha=ga;
  const vs=ctx.createLinearGradient(0,y-5,0,DF);
  vs.addColorStop(0,'rgba(3,6,10,.36)');vs.addColorStop(.55,'rgba(3,6,10,.04)');vs.addColorStop(1,'rgba(3,6,10,.16)');
  ctx.fillStyle=vs;ctx.fillRect(x-w/2-4,y-5,w+8,h+5);
  ctx.globalCompositeOperation='screen';
  const ex=x-w/2-4,ew=Math.max(14,w*.3),el=ctx.createLinearGradient(ex,0,ex+ew,0);
  el.addColorStop(0,'rgba(255,196,120,.26)');el.addColorStop(1,'rgba(255,196,120,0)');
  ctx.fillStyle=el;ctx.fillRect(ex,y-5,ew,h+5);
  ctx.restore();
  // threshold step, kept inside the frame gap so sills stay separate
  ctx.fillStyle='#39465a';ctx.fillRect(x-w/2-4,DF,w+8,9);
  ctx.fillStyle='rgba(220,238,250,.55)';ctx.fillRect(x-w/2-4,DF,w+8,3);
  // winter on the door: snow settled along the crown of the arch, and rime creeping
  // up the stone from the sill (replaces the evenly spaced "fang" icicles)
  { const hw=w/2+4,top=y-5;
   ctx.save();ctx.lineCap='round';
   ctx.strokeStyle='rgba(232,243,252,.5)';ctx.lineWidth=3.2;
   ctx.beginPath();ctx.moveTo(x-hw*.72,top+hw*.5);ctx.quadraticCurveTo(x-hw*.5,top-2.5,x,top-2.5);
   ctx.quadraticCurveTo(x+hw*.5,top-2.5,x+hw*.72,top+hw*.5);ctx.stroke();
   const rg=ctx.createLinearGradient(0,DF-h*.2,0,DF);
   rg.addColorStop(0,'rgba(215,236,252,0)');rg.addColorStop(1,'rgba(215,236,252,.34)');
   ctx.fillStyle=rg;ctx.fillRect(x-hw,DF-h*.2,hw-w/2+3,h*.2);ctx.fillRect(x+w/2-3,DF-h*.2,hw-w/2+3,h*.2);
   ctx.strokeStyle='rgba(225,240,255,.42)';ctx.lineWidth=1.1;
   for(let i=0;i<5;i++){ const sx=(i%2?x+w/2+1:x-w/2-1)+((i*7+d.id*3)%5-2),sy=DF-6-((i*11+d.id*5)%Math.max(8,Math.floor(h*.16)));
    ctx.beginPath();ctx.moveTo(sx-2,sy+1.5);ctx.lineTo(sx+2,sy-1.5);ctx.moveTo(sx-2,sy-1.5);ctx.lineTo(sx+2,sy+1.5);ctx.stroke(); }
   ctx.restore(); }
  // Plaque above the arch: measured text, pill never wider than the door,
  // every plaque on the same baseline. Full name when it fits at a
  // readable size, short form next, then a measured font shrink — the
  // text is never clamped into a pill narrower than itself.
  const icon=!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const label=!known?'Unexplored':{entrance:'Entrance',battle:'Battle',curio:'Curio',treasure:'Strongroom',rest:'Rest',boss:'The Steward',empty:'Empty'}[r.type]||'Room';
  const short=!known?'Unknown':{entrance:'Exit',battle:'Battle',curio:'Curio',treasure:'Chest',rest:'Rest',boss:'Steward',empty:'Empty'}[r.type]||'Room';
  const fitPlaque=(txt,base)=>{ ctx.font=`700 ${base}px Cinzel,serif`;
   const mw=ctx.measureText(txt).width;
   if(mw+16<=w)return{txt,fs:base,tw:mw+16};
   const fs=base*(w-16)/mw;
   return fs>=10.5?{txt,fs,tw:w}:null; };
  let plaque=fitPlaque(icon+' '+label,13.5)||fitPlaque(icon+' '+short,13)
   ||fitPlaque(short,12.5);
  if(!plaque){ // extreme crowding (5+ exits on a narrow phone): icon only
   ctx.font='700 13px Cinzel,serif';
   plaque={txt:icon,fs:13,tw:Math.min(w,ctx.measureText(icon).width+18)}; }
  ctx.font=`700 ${plaque.fs}px Cinzel,serif`;ctx.textAlign='center';
  ctx.save(); // plaque+badge share the door's room alpha (set above)
  ctx.globalAlpha=ctx.globalAlpha/(1-.65*rec)*clamp(1-rec*1.8,0,1); // receded doors carry no plaque
  if(ctx.globalAlpha>.02){
  const py=Math.max(L.stageTop+3,y-34);
  ctx.fillStyle=hover?'rgba(74,58,30,.96)':'rgba(5,8,13,.82)';
  ctx.beginPath();ctx.roundRect(x-plaque.tw/2,py,plaque.tw,23,6);ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':'rgba(201,164,92,.65)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=hover?'#fff':'#e8dcc0';ctx.fillText(plaque.txt,x,py+16);
  if(r.cleared&&r.visited){ // cleared badge: a pale disc with a dark tick,
   // readable by shape and brightness alone, never by hue
   ctx.fillStyle='#eef4e8';ctx.beginPath();ctx.arc(x+w/2-9,y+17,9,0,6.283);ctx.fill();
   ctx.strokeStyle='rgba(10,14,20,.85)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#14240f';ctx.font='900 12px Cinzel,serif';
   ctx.fillText('✓',x+w/2-9,y+21.5);} }
  ctx.restore();
  if(hover&&rec<.5){ctx.fillStyle='#ffd76a';ctx.font='900 20px Cinzel,serif';
   // direction arrow sits in the gap between frames, not on the next door
   const ao=Math.min(w/2+16,Math.max(w/2+7,d.spacing/2-1));
   ctx.fillText(d.left?'◀':'▶',x+(d.left?-ao:ao),DF-h*.45+Math.sin(t*3.4)*3);}
  ctx.restore(); }
}
function drawRoomObject(ctx,t,roomId,off,interactive,alpha=1){ const s=scene();
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 if(interactive)s.objectRect=null;
 const active=(room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared;
 if(!active&&room.type!=='boss')return;
 if(alpha<=.01)return; // furniture scrolls/fades with its room only
 if(off==null)off=s.doorOff;
 const x=(room.type==='boss'?(PORTRAIT?VW*.5:VW*.8):(PORTRAIT?VW*.5:VW*.765))+off,y=L.objFloor;
 if(x<-240||x>VW+240)return;
 ctx.save();ctx.globalAlpha*=alpha;
 const k=clamp(L.sprite/272,.52,1.18);
 if(active&&interactive)s.objectRect={x:x-90*k,y:y-250*k,w:180*k,h:260*k};
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-110*k,8,x,y-110*k,210*k);
  og.addColorStop(0,`rgba(255,190,100,${.16+.07*pulse})`);og.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-110*k,210*k,0,6.283);ctx.fill();ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=2.4/k; // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,92,18,0,0,6.283);ctx.stroke();}
 // soft ground shadow (a gradient, not shadowBlur on every shape)
 ctx.save();ctx.translate(x,y+8);ctx.scale(1,.16);
 const osh=ctx.createRadialGradient(0,0,8,0,0,120);
 osh.addColorStop(0,'rgba(0,0,0,.7)');osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh;ctx.beginPath();ctx.arc(0,0,120,0,6.283);ctx.fill();ctx.restore();
 const kind=room.type==='treasure'?'chest':room.type==='rest'?'rest':room.type==='boss'?'boss':
  /Strongbox/.test(room.curio)?'chest':/Portrait/.test(room.curio)?'portrait':
  /Grave/.test(room.curio)?'grave':/Table/.test(room.curio)?'table':
  /Confessional/.test(room.curio)?'confessional':/Rubble/.test(room.curio)?'rubble':'chest';
 if(kind==='chest'){ const cg2=ctx.createLinearGradient(x-72,y-150,x+72,y);
  cg2.addColorStop(0,'#5a4023');cg2.addColorStop(.5,'#3a2a18');cg2.addColorStop(1,'#20150b');
  ctx.fillStyle=cg2;ctx.fillRect(x-72,y-78,144,78);
  ctx.beginPath();ctx.arc(x,y-78,72,Math.PI,0);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*28,y-146+Math.abs(i)*10);ctx.lineTo(x+i*28,y);ctx.stroke();}
  ctx.fillStyle='#1c222c';ctx.fillRect(x-72,y-84,144,12);ctx.fillRect(x-58,y-150,13,150);ctx.fillRect(x+45,y-150,13,150);
  ctx.fillStyle='#c9a45c';ctx.fillRect(x-72,y-86,144,3);ctx.fillRect(x-9,y-96,18,44);
  ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(x,y-62,8,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(190,220,245,.8)';
  for(let i=0;i<6;i++)ctx.fillRect(x-66+i*24,y-146+((i*17)%14),4,22); }
 else if(kind==='portrait'){ ctx.fillStyle='#241a10';ctx.fillRect(x-64,y-252,128,178);
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=7;ctx.strokeRect(x-64,y-252,128,178);
  ctx.fillStyle='#2c3a4a';ctx.fillRect(x-52,y-240,104,154);
  ctx.fillStyle='#cbbfa4';ctx.beginPath();ctx.ellipse(x,y-182,27,36,0,0,6.283);ctx.fill();
  ctx.fillStyle='#10151f';ctx.beginPath();ctx.ellipse(x-10,y-190,5,7,0,0,6.283);ctx.ellipse(x+10,y-190,5,7,0,0,6.283);ctx.fill();
  ctx.fillStyle='#3a4658';ctx.beginPath();ctx.moveTo(x-38,y-86);ctx.quadraticCurveTo(x,y-140,x+38,y-86);ctx.closePath();ctx.fill(); }
 else if(kind==='grave'){ const mg=ctx.createLinearGradient(0,y-64,0,y);
  mg.addColorStop(0,'#f2f8fc');mg.addColorStop(1,'#9db8cc');
  ctx.fillStyle=mg;
  ctx.beginPath();ctx.ellipse(x,y-4,112,42,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='rgba(120,160,190,.45)';
  ctx.beginPath();ctx.ellipse(x-34,y-18,58,17,0,Math.PI,0);ctx.fill();
  const sg2=ctx.createLinearGradient(x-24,0,x+24,0);
  sg2.addColorStop(0,'#aebccb');sg2.addColorStop(.55,'#7d8ea3');sg2.addColorStop(1,'#55657a');
  ctx.fillStyle=sg2;ctx.fillRect(x-23,y-148,46,112);
  ctx.beginPath();ctx.arc(x,y-148,23,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#3d4c61';ctx.lineWidth=3;ctx.strokeRect(x-23,y-148,46,112);
  ctx.strokeStyle='rgba(40,52,70,.75)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-8,y-162);ctx.lineTo(x+3,y-118);ctx.lineTo(x-5,y-84);ctx.stroke();
  ctx.fillStyle='rgba(230,242,250,.85)';
  ctx.beginPath();ctx.ellipse(x,y-166,27,8,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#d8c9a8';ctx.fillRect(x+44,y-78,12,42);
  ctx.beginPath();ctx.arc(x+50,y-86,12,0,6.283);ctx.fill();
  ctx.strokeStyle='#8a7a58';ctx.lineWidth=2;
  for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(x+50+i*7,y-94);ctx.lineTo(x+50+i*8,y-108);ctx.stroke();} }
 else if(kind==='table'){ ctx.fillStyle='#2e2114';ctx.fillRect(x-108,y-92,216,14);
  ctx.fillRect(x-96,y-78,12,78);ctx.fillRect(x+84,y-78,12,78);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-108,y-104,216,12);
  for(let i=0;i<4;i++){const cx=x-78+i*52;
   ctx.fillStyle='#f3e5c0';ctx.fillRect(cx-3,y-132,6,28);
   const fl=.88+.16*Math.sin(t*6.5+i*2);
   const cg=ctx.createRadialGradient(cx,y-140,2,cx,y-140,42*fl);
   cg.addColorStop(0,'rgba(255,210,120,.95)');cg.addColorStop(1,'rgba(255,150,50,0)');
   ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
   ctx.beginPath();ctx.arc(cx,y-140,42*fl,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
   ctx.fillStyle='#d8e2f0';ctx.beginPath();ctx.ellipse(cx+16,y-108,13,4,0,0,6.283);ctx.fill();} }
 else if(kind==='confessional'){ ctx.fillStyle='#241708';ctx.fillRect(x-70,y-238,140,238);
  ctx.strokeStyle='#6d5326';ctx.lineWidth=5;ctx.strokeRect(x-70,y-238,140,238);
  ctx.beginPath();ctx.moveTo(x-70,y-238);ctx.lineTo(x,y-282);ctx.lineTo(x+70,y-238);ctx.closePath();
  ctx.fillStyle='#2e1f0c';ctx.fill();ctx.stroke();
  const sway=Math.sin(t*1.6)*7;
  ctx.fillStyle='#4a1420';ctx.beginPath();
  ctx.moveTo(x-34,y-214);ctx.quadraticCurveTo(x+sway,y-120,x-30+sway,y);
  ctx.lineTo(x+30+sway,y);ctx.quadraticCurveTo(x+sway,y-120,x+34,y-214);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x,y-272);ctx.lineTo(x,y-246);ctx.moveTo(x-9,y-262);ctx.lineTo(x+9,y-262);ctx.stroke(); }
 else if(kind==='rubble'){ ctx.fillStyle='#39465a';
  [[-80,0,70,54],[-30,0,84,86],[34,0,72,62],[-6,-70,58,52]].forEach(([dx,dy,w,h])=>{
   ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+w*.3,y+dy-h);
   ctx.lineTo(x+dx+w,y+dy-h*.55);ctx.lineTo(x+dx+w,y+dy);ctx.closePath();ctx.fill();});
  ctx.fillStyle='rgba(220,238,250,.75)';
  ctx.beginPath();ctx.ellipse(x,y-88,66,14,0,Math.PI,0);ctx.fill(); }
 else if(kind==='rest'){ ctx.fillStyle='#2e2114';ctx.fillRect(x-104,y-58,208,16);
  ctx.fillRect(x-104,y-104,14,104);ctx.fillRect(x+90,y-84,14,84);
  ctx.fillStyle='#5a6a86';ctx.fillRect(x-96,y-76,192,20);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-96,y-92,52,18);
  ctx.fillStyle='#31435c';ctx.fillRect(x-40,y-80,128,26);
  const cg=ctx.createRadialGradient(x+128,y-120,2,x+128,y-120,90);
  cg.addColorStop(0,'rgba(255,200,110,.8)');cg.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
  ctx.beginPath();ctx.arc(x+128,y-120,90,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#f3e5c0';ctx.fillRect(x+125,y-104,6,34); }
 else if(kind==='boss'){ ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=4;
  for(let i=0;i<5;i++){const kx=x-70+i*36,ky=y-300+Math.sin(t*2+i)*4;
   ctx.beginPath();ctx.arc(kx,ky,11,0,6.283);ctx.stroke();
   ctx.beginPath();ctx.moveTo(kx,ky+11);ctx.lineTo(kx,ky+44);ctx.lineTo(kx+12,ky+44);
   ctx.moveTo(kx,ky+32);ctx.lineTo(kx+10,ky+32);ctx.stroke();} }
 // grade the prop into the room: a soft dusk vignette over its body and the
 // lantern's warm light on the side the party stands (feathered, no edges)
 if(room.type!=='boss'){ const cxp=x,cyp=y-96;
  const pv=ctx.createRadialGradient(cxp,cyp,10,cxp,cyp,150);
  pv.addColorStop(0,'rgba(4,8,14,.20)');pv.addColorStop(.7,'rgba(4,8,14,.10)');pv.addColorStop(1,'rgba(4,8,14,0)');
  ctx.fillStyle=pv;ctx.fillRect(cxp-150,cyp-150,300,300);
  ctx.save();ctx.globalCompositeOperation='screen';
  const lx0=x-76,pl=ctx.createRadialGradient(lx0,cyp,6,lx0,cyp,130);
  pl.addColorStop(0,'rgba(255,196,120,.16)');pl.addColorStop(1,'rgba(255,196,120,0)');
  ctx.fillStyle=pl;ctx.fillRect(lx0-130,cyp-130,260,260);ctx.restore(); }
 ctx.restore();
 if(active&&interactive){ ctx.textAlign='center';
  const label=room.type==='treasure'?'The Strongroom':room.type==='rest'?'A Servants’ Rest':room.curio;
  // measured to fit the screen, and kept clear of the door plaques above
  let fs=14.5; ctx.font=`700 ${fs}px Cinzel,serif`;
  let tw=ctx.measureText(label).width;
  if(tw>VW-44){ fs=Math.max(11,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`;
   tw=ctx.measureText(label).width; }
  let ly2=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)ly2=Math.max(ly2,s.doorLabelBottom+26);
  let lx2=clamp(x,tw/2+12,Math.max(tw/2+12,VW-tw/2-12));
  // when the party has walked up to the object in landscape, the front
  // hero's stat plate would cover the label — slide it clear to the right
  if(!PORTRAIT){ const frontRight=partyPos(0).x+clamp(L.spacing-8,56,112)/2+6;
   lx2=clamp(Math.max(lx2,frontRight+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); }
  ctx.fillStyle='rgba(4,7,12,.82)';
  ctx.beginPath();ctx.roundRect(lx2-tw/2-9,ly2-18,tw+18,25,5);ctx.fill();
  ctx.strokeStyle='rgba(201,164,92,.65)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#ffe9b8';ctx.fillText(label,lx2,ly2);
  // pointer under the plate, aimed at the object itself
  ctx.fillStyle='#ffd76a';ctx.font='900 17px Cinzel,serif';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';
  const markY=ly2+24+Math.sin(t*3)*2.5;
  ctx.strokeText('▼',x,markY);ctx.fillText('▼',x,markY); }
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
