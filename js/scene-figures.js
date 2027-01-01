/* The Hollow Estate · js/scene-figures.js
   Canvas figures: idle sway, drawUnit (a combatant with his ring, glow and plate).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
 reaver:{rate:2.10,sway:.015}, hussite:{rate:1.95,sway:.013},
 pilgrim:{rate:1.75,sway:.017}, nun:{rate:1.50,sway:.017},
 zealot:{rate:2.15,sway:.018}, harpooner:{rate:2.00,sway:.016},
 servant:{rate:1.65,sway:.018}, ghoul:{rate:2.50,sway:.019},
 hound:{rate:3.60,sway:.009}, widow:{rate:1.55,sway:.020},
 doll:{rate:1.30,sway:.008}, revenant:{rate:1.70,sway:.016},
 leech:{rate:2.10,sway:.022}, steward:{rate:1.60,sway:.010}, perkmistr:{rate:1.30,sway:.008}, permonik:{rate:2.60,sway:.020},
 krakonos:{rate:1.20,sway:.010}, alpha:{rate:3.40,sway:.009},
 // the people of the road (scene-exterior-people.js)
 gambler:{rate:2.20,sway:.018}, charcoal:{rate:1.60,sway:.014},
 wounded:{rate:2.40,sway:.020}, messenger:{rate:1.55,sway:.016},
 smuggler:{rate:2.10,sway:.015}, scribe:{rate:2.60,sway:.014},
 hurdy:{rate:1.70,sway:.020}, ferry:{rate:1.65,sway:.013},
 surgeon:{rate:1.80,sway:.012}, soldier:{rate:1.90,sway:.014}};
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
 /* hurt: a slow sag forward (no buzzing: a fast rotation of a thin halberd or staff reads as a render glitch) */
 if(st.dot)rot+=.010*damp;                        // bleeding / blighted
 if(st.dd)rot+=.018*damp;                         // Death's Door: slumps further, breathes harder (above)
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
 if(!u.dead)sceneFigureLight(u.side==='hero'?0:1,u.x,u.y,h); // combatants (and their plates/intents) stay readable in the dark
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
   const pk=[C.round,C.activeUid,C.selSkill,Math.round(u.hp),u.mark,u.buffs.length,u.stun,u.dazed,Object.keys(u.dots).join()].join('|');
   if(!u._pred||u._pred.k!==pk){ const tp=targetPreview(act,sk,u); u._pred=tp.dmg?{k:pk,lo:tp.dmg[0],hi:tp.dmg[1]}:{k:pk}; }
   if(u._pred.lo!=null)pred=u._pred; } }
 /* death: the figure flares, then burns away from the head down (drawDeath) with a small tilt and sink, ash and sparks
    lifting off the seam. u.deathT is the linear 0..1 of the (unchanged) 900/1150ms tween. Reduced motion: plain fade. */
 let death=null;
 if(u.dead){ const p=u.deathP||0,dt2=u.deathT!=null?u.deathT:p;
  if(rm)alpha=1-p;
  else{ alpha=1; rot=u._leanD+(u.side==='hero'?-1:1)*p*.25; y=u.y+p*14;
   const col=u.side==='hero'?'255,158,84':'176,222,255'; death={t:dt2,col};
   if(dt2>.14&&dt2<.95){ const im=IMG[u.img],dw=im&&im.naturalWidth?h*im.naturalWidth/im.naturalHeight:h*.6;
    u._dAcc=(u._dAcc||0)+dt*70;
    while(u._dAcc>=1){ u._dAcc--; const x=u.x+FR(-.34,.34)*dw,sy=u.y-h*(1-clamp((dt2-.12)/.8+FR(-.22,.12),0,1));
     s.particles.push(fxRandom()<.5?{k:'mote',x,y:sy,vx:FR(-14,26),vy:FR(-70,-24),life:.8,max:.8,col,size:FR(2,3.6),grav:-26}
      :{k:'dust',x,y:sy,vx:FR(-10,30),vy:FR(-34,6),life:1,max:1,col:'46,42,50',size:FR(3,6),grav:-14}); } } } }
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
 u.hurt=Math.max(0,(u.hurt||0)-dt*2); // the flinch: half a second
 if(u.homeX==null||ranksWait(u)||!u.lunging&&u.side==='hero'&&rankStep(u,dt))return;
 const k=Math.min(1,dt*5.5); // his plate and his size go to a new rank with him
 u.plateX=(u.plateX==null?u.homeX:u.plateX)+(u.homeX-(u.plateX==null?u.homeX:u.plateX))*k;
 if(u.homeScale!=null)u.scale+=(u.homeScale-u.scale)*k;
 if(!u.lunging){ u.x+=(u.homeX-u.x)*k; u.y+=(u.homeY-u.y)*k; }
}
/** Somebody fell: the others close the gap once whoever struck is on his way back. Until then they would walk into the blow. */
function ranksWait(u){ const C=EXP.combat; if(!C||C.closing!==u.side)return false;
 if((u.side==='hero'?C.enemies:C.heroes).some(x=>x.lunging))return true;
 C.closing=null; return false; }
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
/** Phones: how far a hero in an outer rank steps in while he strikes, so that a raised staff stays on the screen. */
function strikeRoom(u,h){ if(!PORTRAIT||!u.act||u.side!=='hero'||u.lunging||u.coming)return 0; const im=IMG[u.img];
 const half=h*(im&&im.naturalWidth?im.naturalWidth/im.naturalHeight:.5)*.68+4;
 return clamp(half-u.x,0,26)-clamp(u.x+half-VW,0,26); }
/* Ring, aura, heal glow and sprite draw for a combatant. */
function unitDrawFigure(ctx,s,C,u,h,t,dt,rm,ph,alpha,rot,sway,y,dim,death,isTarget,isHover,threatened,isActive){
 const ring=isTarget?(u.side==='hero'?'rgba(110,255,190,.95)':'rgba(255,90,60,.95)')
  :isHover&&!isActive?(u.side==='hero'?'rgba(110,255,190,.95)':'rgba(255,90,60,.95)')
  :threatened?'rgba(255,72,56,.95)':isActive?'rgba(255,200,90,.95)':u.dd&&!u.dead?'rgba(255,60,50,.6)':null;
 // the selected target (the one Enter/Use would hit; every target of an all-target skill) gets a solid double ring
 const sk=C&&C.selSkill!=null?curSkill():null,aoe=!!sk&&hitsMany(sk);
 const hot=isTarget&&!!sk&&(aoe||s.selTargetUid===u.uid||s.hoverUid===u.uid);
 const ringPulse=hot?1:isTarget?.82+.18*Math.sin(t*3.4):isHover&&!isActive?.4:threatened?(rm?1:.55+.45*Math.abs(Math.sin(t*4.6))):1;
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
 if(u.rimRank==null)u.rimRank=Math.max(0,(u.side==='hero'?C.heroes:C.enemies).indexOf(u));
 ctx.save();
 const o={
  alpha,rot,sway:u.dead?0:sway, // idle/crouch move the upper body; feet stay planted
  flash:u.flash,ring,ringAlpha:ringPulse,
  ringDash:(isTarget&&!hot)||threatened||(isHover&&!isActive),death,ringDouble:hot||(isActive&&!isTarget&&!threatened),
  flip:!!(u.act&&u.act.flip||u.flee&&u.flee.flip),tint:u.tint||0,down:!!u.dd,dim,sup:!!u.sup&&!SUP_ART.includes(u.key),
  // the lantern hangs between the lines: its light falls on the front ranks (their rank as the fight began, so a
  // change of places never bakes a figure anew); the dim variant has no light, so it shares one cache entry
  ...(dim?{rimWarm:null,rimCool:null,rimDX:0,rimDY:0}:figureRim(u.rimRank,u.side!=='hero')),
  spot:death?null:fxSpot(u.x,y,h,!!(u.act&&u.act.flip||u.flee&&u.flee.flip)), // a spell or a flying flask lights whoever is near
  glow:isTarget?(u.side==='hero'?'rgba(110,255,190,.8)':'rgba(255,70,45,.85)'):isActive?'rgba(255,190,80,.75)':null};
 // a hero breathes and flinches part by part; the fallen keep the still figure
 const pose=u.dead||u.side!=='hero'?null:u.flee&&u.flee.pose||!u.act&&u.going&&u.going.pose||heroPose(u,u.hero.cls,t,{hurt:u.hurt,stun:u.stun,dd:u.dd,afflicted:!!u.hero.affliction,
  act:u.act,rank:C.heroes.indexOf(u),spent:!!C.lost||heroSpent(u.hero,u.hp)});
 const out=isActive&&u.side==='hero'&&C.phase==='player'&&!PORTRAIT?14:strikeRoom(u,h);
 const step=u.stepD=(u.stepD||0)+(out-(u.stepD||0))*Math.min(1,dt*14);
 drawSprite(ctx,u.img,u.x+(u.recoil||0)+step,y,h,Object.assign(o,{pose,slot:u.hero?'h'+u.hero.id:'u'+u.uid}));
 ctx.restore();
}
/* Queue the unit nameplate and target/active marker. */
/** The short name on a plate. */
function unitLabel(u){ return u.side==='hero'?u.name.split(' ')[0]:u.sup?u.name:{servant:Tx('Servant'),ghoul:Tx('Ghoul'),hound:Tx('Hound'),
 widow:Tx('Widow'),
 doll:Tx('Doll'),revenant:Tx('Revenant'),leech:Tx('Leech'),steward:Tx('Steward'),perkmistr:Tx('Perkmistr')}[u.key]||u.name; }
function unitQueuePlate(ctx,s,C,u,h,alpha,dim,isTarget,threatened,isActive,pred,t,dt,rm){
 // Compact plate entirely above the sprite, anchored to the rank (home)
 // position: it never covers the body, and it stays put — fading back —
 // while the combatant lunges, instead of travelling as an overlay.
 const plateX=u.plateX!=null?u.plateX:u.x;
 const plateHeadY=(u.homeY!=null?u.homeY:u.y)
  -(u.side==='enemy'?Math.max(h,L.sprite*.9):PORTRAIT?L.sprite:h);
 const distHome=Math.hypot(u.x-plateX,u.y-(u.homeY!=null?u.homeY:u.y));
 const plateTarget=clamp(alpha*(dim?.72:1),0,1)*(u.lunging?.15:1)*clamp(1.2-distHome/300,0,1);
 u.plateA=u.plateA==null?plateTarget:u.plateA+(plateTarget-u.plateA)*Math.min(1,dt*9);
 if(Math.abs(plateTarget-u.plateA)<.01)u.plateA=plateTarget;
 if(replayMini()){ (s._plateQ=s._plateQ||[]).push(()=>miniPlate(ctx,u,plateX,plateHeadY,threatened?'#ff5a4a':isActive?'#ffd76a':''));
  return; }
 (s._plateQ=s._plateQ||[]).push(()=>{ if(u.plateA>.02){
  const label=unitLabel(u)+(u.dd?'  ☠':'');
  const hovPl=u.side==='hero'&&u.hero&&s.hoverPlate===u.hero.id&&C.selSkill==null;
  const accent=isTarget?(u.side==='hero'?'#6effbe':'#ff7a5c'):threatened?'#ff5a4a':isActive?'#ffd76a':u.dd?'#ff5040'
   :hovPl?'rgba(232,163,61,.85)':null;
  const lowHp=u.side==='hero'&&(u.dd||(u.hp>0&&u.hp/u.maxHp<=.25));
  const hiStr=u.side==='hero'&&u.hero&&(u.hero.stress>=100||!!u.hero.affliction);
  const danger=lowHp?'hp':hiStr?(u.hero.stress>=150?'panic':'stress'):null;
  const hotT=isTarget&&C.selSkill!=null&&(hitsMany(curSkill())||s.hoverUid===u.uid||s.selTargetUid===u.uid);
  const plate=drawPlate(ctx,{x:plateX,headY:plateHeadY,label,
   labelCol:u.dd?'#ff7a6a':lowHp?'#ff9b8a':u.sup?'#f2ae4e':null,unit:u,chips:statusChips(u),accent,danger,
   accentW:isActive?2.8:hotT?3.2:isTarget||threatened?2.2:1.8,alpha:u.plateA,
   reserve:true,pred,t,rm,dx:rm?0:Math.sin(t*70)*(u.flash||0)*3}); // plate shakes with its victim
  const marker=isTarget?(u.side==='hero'?'#6effbe':'#ff7a5c'):threatened?'#ff5a4a'
   :(isActive&&u.side==='hero'&&C.phase==='player')?'#ffd76a':null;
  if(marker){ const hot=hotT;
   ctx.save();ctx.globalAlpha=u.plateA;ctx.fillStyle=marker;
   ctx.font=`900 ${hot?17:14}px Cinzel,serif`;ctx.textAlign='center';
   ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';
   const mx=plate.x+plate.w/2-1,my=plate.top+8+Math.sin(t*3.2+(u.phase||0))*2;
   const glyph=isTarget||threatened?'▼':'◆'; // shape, not just colour: target vs acting
   inkText(ctx,glyph,mx,my);
   const sk=isTarget&&u.side==='enemy'?curSkill():null;
   if(sk&&comboHot(sk,u)){ const m=comboMult(sk,u),txt=m>1?`+${Math.round((m-1)*100)}%`:'✦'; // this foe answers the skill's combo
    ctx.font=`800 ${Math.max(13,L.name)}px "Crimson Pro",serif`; ctx.fillStyle='#ffd76a';
    const ty=plate.top-5-L.name<L.stageTop?plate.bot+L.name+2:plate.top-5; // under the plate where the top bar leaves no room
    inkText(ctx,txt,plate.x,ty); }
   ctx.restore(); } } });
}
