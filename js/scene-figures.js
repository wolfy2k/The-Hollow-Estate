/* The Hollow Estate — Ještěd · js/scene-figures.js
   Canvas figures: sprite bake/cache, idle poses, drawSprite/drawUnit, death dissolve.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
 spriteGround(ctx,w);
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
 spriteBody(ctx,fig,h,dx,dy,dw,dh,sway);
 ctx.restore(); }
/* Ground lantern light pool and contact shadow under a sprite. */
function spriteGround(ctx,w){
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
}
/* Baked sprite with ankle-pivot upper-body sway. */
function spriteBody(ctx,fig,h,dx,dy,dw,dh,sway){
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
}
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
 unitSmoothState(u,dt);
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
 const sway=unitPoseSway(u,t,dt,isActive,isTarget,ph);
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
 unitDrawFigure(ctx,s,C,u,h,t,dt,rm,ph,alpha,rot,sway,y,dim,death,isTarget,isHover,threatened,isActive);
 if(u.dead)return;
 unitQueuePlate(ctx,s,C,u,h,alpha,dim,isTarget,threatened,isActive,pred,t,dt,rm);
}
/* Smooth HP, damage trail, stress, recoil and home position. */
function unitSmoothState(u,dt){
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
}
/* Idle and crouch upper-body sway angle. */
function unitPoseSway(u,t,dt,isActive,isTarget,ph){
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
 return sway;
}
/* Ring, aura, heal glow and sprite draw for a combatant. */
function unitDrawFigure(ctx,s,C,u,h,t,dt,rm,ph,alpha,rot,sway,y,dim,death,isTarget,isHover,threatened,isActive){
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
}
/* Queue the unit nameplate and target/active marker. */
function unitQueuePlate(ctx,s,C,u,h,alpha,dim,isTarget,threatened,isActive,pred,t,dt,rm){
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
