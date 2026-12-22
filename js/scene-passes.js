/* The Hollow Estate · js/scene-passes.js
   Canvas exploration, combat and particle/floater render passes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawExplore(ctx,t,dt){ const s=scene(),room=EXP.map.rooms[EXP.room];
 errandHeal(s,dt);
 if(isExterior())exploreExteriorProps(ctx,t,dt,s); else intProps(ctx,t,s);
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
 const sit=isExterior()?campSitBlend(s,dt):0;
 exploreParty(ctx,t,s,heroes,rmWalk,sit);
 // hand lantern on the front hero's belt, on the side they face. It hangs
 // and sways like something carried — a slow, small pendulum (a couple
 // of px, ~2 degrees) rather than bouncing — and its halo and flame
 // track torch level with the scene glow. Reduced motion: still.
 exploreLantern(ctx,t,s,sit);
 if(isExterior())extCampPartyFire(ctx,t,s);
 // trap spikes
 if(s.trapT>0){ const p=1-Math.abs(s.trapT-.45)/.45,at=s.trapOnErrand?errandFootNow(s):null;
  drawTrapSpikes(ctx,at?at.x:s.trapX,at?at.y:(s.trapY||FLOOR),p,s.trapT); }
}
/** Iron spikes bursting through the snow: a dark split in the ground, staggered shaded spikes, flung ice and a red flash ring. */
function drawTrapSpikes(ctx,tx,ty,p,left){
 const q=clamp(p,0,1); if(q<=.01)return;
 ctx.save();
 ctx.fillStyle='rgba(6,4,6,'+(.7*q)+')'; ctx.beginPath(); ctx.ellipse(tx,ty+8,74*q,11*q,0,0,6.283); ctx.fill();   // split ground
 ctx.strokeStyle='rgba(255,70,50,'+(.5*q)+')'; ctx.lineWidth=2.4;
 ctx.beginPath(); ctx.ellipse(tx,ty+8,40+60*(1-q),8+10*(1-q),0,0,6.283); ctx.stroke();
 const n=9;
 for(let i=0;i<n;i++){ const f=i/(n-1)-.5,x=tx+f*132,ph=clamp(q*1.5-Math.abs(f)*.5,0,1);
  const hgt=(20+extHash(i*3.7)*12)*ph,w=6+extHash(i)*2.5;
  if(hgt<2)continue; const y0=ty+8-Math.abs(f)*6,lean=(extHash(i*5.1)-.5)*6;
  const g=ctx.createLinearGradient(x-w,0,x+w,0); g.addColorStop(0,'#e8f0f8'); g.addColorStop(.45,'#9aa8b8'); g.addColorStop(1,'#323a46');
  ctx.fillStyle=g; ctx.strokeStyle='#07080b'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(x-w,y0); ctx.lineTo(x+lean,y0-hgt); ctx.lineTo(x+w,y0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle='rgba(150,20,20,'+(.55*ph)+')'; ctx.beginPath(); ctx.moveTo(x+lean*.8-1.6,y0-hgt*.8);
  ctx.lineTo(x+lean,y0-hgt); ctx.lineTo(x+lean*.8+1.8,y0-hgt*.8); ctx.fill();
  // snow heaped round each base
  ctx.fillStyle='rgba(228,240,252,.92)'; ctx.beginPath(); ctx.ellipse(x,y0+1,w+4,3.2,0,Math.PI,0); ctx.fill(); }
 for(let i=0;i<10;i++){ const a=extHash(i*2.3)*6.283,r=(18+extHash(i*4.1)*60)*q,h2=Math.sin(Math.min(1,q)*Math.PI)*(8+extHash(i)*12);
  ctx.fillStyle='rgba(214,234,250,'+(.8*Math.min(1,left*2))+')'; ctx.beginPath();
  ctx.ellipse(tx+Math.cos(a)*r,ty+4-h2*Math.abs(Math.sin(a))-4,2.4,1.6,a,0,6.283); ctx.fill(); }            // flung ice
 ctx.restore();
}
/* Exterior signpost and roadside object pass during transit or standing. */
function exploreExteriorProps(ctx,t,dt,s){
  s.onwardRect=null;
  if(s.transit){
   const tr=s.transit,trav=tr.travelled||0,rem=(tr.dist||0)-trav;
   s.doors=[]; s.objectRect=null; s.objFoot=null; s.doorLabelBottom=null; s.doorRec=0;
   // departing landmark scrolls cleanly off-screen to the left at exact 1.0x road speed
   const depOff=(tr.door0||0)-trav;
   // once the party has walked past it, the old post dissolves (a short leg must not leave it hanging at the screen edge
   // while the next crossroads arrives): full strength until it is level with the party, gone by the screen's left edge
   const depA=tr.part?extPartFade(tr):PORTRAIT?1:clamp((VW*.68+depOff-VW*.1)/(VW*.3),0,1);
   if(depOff>-VW-240&&depA>0){
    if(tr.leaveRoadObj){
     drawExteriorObject(ctx,t,tr.from,depOff,false,depA,tr.leaveRoadObj);
    }else if(tr.from!=null){
     drawSignpost(ctx,t,tr.from,depOff,false,depA);
     drawExteriorObject(ctx,t,tr.from,depOff,false,depA);
    }
   }
   // approaching roadside find or destination crossroads scrolls cleanly in from the right
   if(rem<VW+240){
    if(tr.enterRoadObj){
     drawExteriorObject(ctx,t,tr.from,rem,false,1,tr.enterRoadObj);
    }else if(tr.enterRoom&&tr.to!=null){
     drawSignpost(ctx,t,tr.to,rem,false,1);
     drawExteriorObject(ctx,t,tr.to,rem,false,1);
    }
   }
  }else if(s.extRoadObj){
   s.doors=[]; s.doorRec=1;
   drawExteriorObject(ctx,t,EXP.room,s.doorOff,true,1);
   if(!s.busy&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio')extOnwardMarker(ctx,t,s); // a way past the find, drawn on the road itself
  }else{
   const recT=Math.max(s.mapOpen?1:0,approachRecede(s)); // party at a curio: signpost recedes
   s.doorRec=reducedMotion()?recT:(s.doorRec||0)+(recT-(s.doorRec||0))*Math.min(1,dt*8);
   drawExteriorObject(ctx,t,EXP.room,s.doorOff,true,1); // camp art first: the boards must stay readable on top of tents
   drawSignpost(ctx,t,EXP.room,s.doorOff,true,1);
  }
}
/** A few small snow puffs kicked up where a hero's foot lands. */
function footPuff(s,x,y){ if(intOn()&&(s.transit&&s.transit.dark>.2||fxRandom()<.7))return; for(let k=FRI(2,3);k>0;k--)
 s.particles.push({x:x+FR(-9,9),y:y-2,vx:FR(-14,14)-s.facing*22,vy:FR(-26,-8),
  life:FR(.3,.55),max:.55,col:'215,230,245',size:FR(1.6,3.2),grav:60}); }
/* Party hero figures and exploration nameplates. */
function exploreParty(ctx,t,s,heroes,rmWalk,sit=0){
 /* The errand hero (one hero walking up to a curio) is drawn from errandPose(); in portrait he can have two parts while
    he straddles the screen edge. Upper-row parts draw first (behind the party), front-row parts last (in front). */
 const er=s.errand,items=[];
 heroes.forEach((h,i)=>{
  if(er&&er.id===h.id)errandPose(i,er.u,er.dir).parts.forEach(p=>items.push({h,i,p,moving:er.dir!==0}));
  else items.push({h,i,p:null,moving:false}); });
 const order=it=>it.p&&!it.p.front?-1:it.p?1:0;
 const rim={rimWarm:'rgba(255,190,96,.7)',rimCool:'rgba(140,205,255,.5)',rimDX:PORTRAIT?0:7,rimDY:PORTRAIT?7:0};
 if(s.walking===0&&!er)warmFigures(heroes.map(h=>PK_NL[h.cls]||h.cls),{...rim,fh:heroFH()}); // bake the walk cycles while idle
 items.sort((a,b)=>order(a)-order(b)).forEach(({h,i,p,moving})=>{
  if(!s.heroAnim[h.id])s.heroAnim[h.id]={phase:FR(0,6.28)};
  const ph=s.heroAnim[h.id].phase,pos=campHeroPos(i,heroes.length,sit),mine=!!p;
  if(p){ pos.x=p.x; pos.y=p.y; pos.scale=p.sc; pos.flip=p.flip; }
  const walking=s.walking!==0||moving,doorA=mine?1:intWalkPose(pos); // lost in an estate doorway
  const sprH=Math.min(L.sprite*pos.scale,pos.y-L.stageTop-88);
  sceneFigureLight(p&&!(PORTRAIT&&p.front)?2:0,pos.x,pos.y,sprH); // errand hero: own pool, so no box spans him and the party
  /* Walking: the hand-drawn walk animation (heroWalk / walkFrame: start, loop, stop, all locked to the ground
     walked), so a planted foot never slides. A class without frames keeps the old rigid gait: upper-body lean and a
     weight roll over the ankles. */
  const gait=s.walkPhase+ph*.2+i*1.93,anim=!!WALK_ANIM[h.cls];
  const stride=Math.floor(gait/Math.PI),an=s.heroAnim[h.id]; // a snow puff at each hero's own footfall, never for the fallen or an empty slot
  const step=anim?an.puff:an.stride!==undefined&&an.stride!==stride; an.puff=false;
  if(walking&&!rmWalk&&step)footPuff(s,pos.x,pos.y);
  an.stride=stride;
  const lift=.5-.5*Math.cos(gait*2); // lift: 0 at footfall, 1 mid-stance (the rigid gait of a class without frames)
  const gaitLean=anim?0:(PORTRAIT?.012:.032)*s.facing*(rmWalk?.3:1)
   +(rmWalk?0:Math.sin(gait)*.013+(1-lift)*.005*s.facing);
  /* standing: the same breathing/sway idle as combat (feet planted,
     phases spread by rank so nobody breathes in unison), cross-blended
     with the gait by standBlend */
  const idle=idlePose(t,ph+i*1.93,h.cls,{
   afflicted:!!h.affliction,dd:h.hp<=maxHp(h)*.18,
   facing:PORTRAIT?0:s.facing});
  const b=(mine?(moving?0:1):s.standBlend)*(1-clamp(sit*(1-sit)*5,0,1)), mix=(g,v)=>g+(v-g)*b; // striding while crossing to the camp fire
  const sway=mix(gaitLean,idle.sway);
  const cw=campWalk(i,heroes.length,pos,sit); // his own way to / from the camp fire
  const g=mine?(er&&er.gait)||null:s.walking!==0?s.gait||null:cw; // the walk he is on: {d, D} px
  const cx=PK_NL[h.cls]||h.cls,layers=standPose(an,h,t,s,g,rim,cx)||heroWalk(an,h,g,mine||cw?0:i,rim,cx);
  if(cw)pos.flip=cw.flip;
  let x=pos.x,alpha=doorA; if(doorA<=.01)return;
  if(s.recoilHero===h.id&&s.recoilT>0)x-=Math.sin(s.recoilT*14)*9;
  const celeb=s.celebrate>0?Math.abs(Math.sin(t*7+ph))*-14:0; // a jump for joy: feet leave on purpose
  const baseY=pos.y+celeb; // otherwise feet stay on the ground line
  drawSprite(ctx,cx===h.cls?CLASSES[h.cls].img:`assets/h-${cx}.webp`,x,baseY,sprH,
   {flip:(s.facing<0&&!PORTRAIT)||pos.flip,sway,alpha,...rim,layers,slot:'hero'+h.id});
  // (no floor ring while walking: in a fight a ring means "acting / targetable")
  // compact plate above the head, anchored to the standing position (not
  // the walk bob); invisible while walking
  if(s.explorePlateA>.02&&!moving)drawPlate(ctx,{x:pos.x,headY:pos.y-sprH,
   label:h.name.split(' ')[0],
   unit:{side:'hero',hero:h,hp:h.hp,dispHp:h.hp,maxHp:maxHp(h)},
   chips:statusChips({side:'hero',hero:h,dots:{},buffs:[],stun:false,mark:0}),
   alpha:s.explorePlateA});
 });
}
/* The carried hand lantern: halo, and the lamp hanging on its chain from the lead hero's belt, swinging with the walk. */
function exploreLantern(ctx,t,s,sit=0){
 if(sit>.98)return; // at camp the lantern stands by the fire instead
 const hs=partyHeroes(),fp=campHeroPos(0,hs.length,sit),er=s.errand,lead=!!(er&&hs[0]&&er.id===hs[0].id);
 if(lead){ const m=errandMainPart(errandPose(0,er.u,er.dir)); fp.x=m.x; fp.y=m.y; fp.scale=m.sc; fp.flip=m.flip; } // the light goes with its bearer
 const face=fp.flip?-1:s.facing,doorA=lead?1:intWalkPose(fp);
 ctx.save(); ctx.globalAlpha*=(1-sit)*doorA;
 const rmL=reducedMotion(),torchL=clamp(EXP.torch/100,0,1),walk=s.walking&&!rmL;
 const sp=L.sprite*(lead?fp.scale:1),K=clamp(sp/190,.3,1.25); // the lantern keeps its size next to the hero (phones: tiny heroes)
 const ang=rmL?0:walk?face*.07+Math.sin(s.walkPhase-.7)*.15:Math.sin(t*.8+.5)*.035; // trails the stride, hangs and sways at rest
 const bob=rmL?0:walk?Math.sin(s.walkPhase*2-.7)*1.4:Math.sin(t*1.15)*1.2;
 const hx=fp.x+(PORTRAIT?(fp.flip?-1:1):face)*sp*.085,hy=fp.y-sp*.55+bob; // the belt
 const d=(LANT_CHAIN+LANT_DROP)*K,lx=hx-Math.sin(ang)*d,ly=hy+Math.cos(ang)*d; // the glass centre
 const haloR=(62+26*torchL)*(.45+.44*K),haloA=.36*(.16+.84*torchL);
 const lg=ctx.createRadialGradient(lx,ly,4,lx,ly,haloR);
 lg.addColorStop(0,`rgba(255,200,100,${haloA})`);
 lg.addColorStop(.35,`rgba(255,160,60,${haloA*.38})`);
 lg.addColorStop(1,'rgba(255,140,40,0)');
 ctx.globalCompositeOperation='screen';ctx.fillStyle=lg;
 ctx.beginPath();ctx.arc(lx,ly,haloR,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
 ctx.save();ctx.translate(hx,hy);ctx.rotate(ang);ctx.scale(K,K);
 lanternHang(ctx,torchL,t,rmL);
 ctx.restore();
 s.lanternAt={x:lx,y:ly}; // oil animation anchor
 ctx.restore();
}
function drawCombat(ctx,t,dt){ const C=EXP.combat;
 // rank badges on the floor: numbered diamonds, front rank brightest,
 // with a chevron pointing toward the opposing line
 const targeting=C.phase==='player'&&C.selSkill!=null;
 const tgts=targeting?validTargets(activeUnit(),curSkill()):[];
 const badge=(u,i,hero)=>{ const x=u.homeX+(compactCombatRanks()?L.spacing*.4:0),y=combatBadgeY(u);
  const front=i===0, col=hero?'232,207,148':'255,150,130';
  const isT=tgts.includes(u),isA=C.activeUid===u.uid;
  if(isT||isA){ ctx.save();ctx.strokeStyle=isT?'rgba(255,255,255,.95)':'rgba(255,215,106,.95)';
   ctx.lineWidth=2; if(isT)ctx.setLineDash([4,3]);
   ctx.beginPath();ctx.arc(x,y,12,0,6.283);ctx.stroke();ctx.restore(); }
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  const d=front?13.5:11.5;
  ctx.fillStyle='rgba(4,7,12,.86)';ctx.fillRect(-d/2-2.2,-d/2-2.2,d+4.4,d+4.4);
  ctx.fillStyle=front?`rgba(${col},.96)`:'rgba(10,14,20,.94)';
  ctx.fillRect(-d/2,-d/2,d,d);
  ctx.strokeStyle=`rgba(${col},${front?1:.78})`;ctx.lineWidth=1.5;ctx.strokeRect(-d/2,-d/2,d,d);
  ctx.restore();
  ctx.font='900 12.5px Cinzel,serif';ctx.textAlign='center';
  if(!front){ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(String(i+1),x,y+4.3);}
  ctx.fillStyle=front?'#140d04':'#fff4d6';ctx.fillText(String(i+1),x,y+4.3);
  ctx.font='900 10.5px Cinzel,serif';ctx.fillStyle=`rgba(${col},.92)`;
  const dir=PORTRAIT?(hero?'▲':'▼'):(hero?'▶':'◀');
  const cx=PORTRAIT?x+17:(hero?x+17:x-17);
  if(front){ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(dir,cx,y+3.8);ctx.fillText(dir,cx,y+3.8);} };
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
  if(f.size<22){ const tw=ctx.measureText(f.text).width,ph=f.size*1.15; // small tags and barks sit on a dark pill so they read over any art
   ctx.fillStyle='rgba(8,10,16,.66)'; ctx.beginPath(); ctx.roundRect(-tw/2-7,-ph*.82,tw+14,ph,ph/2); ctx.fill(); }
  ctx.lineWidth=f.quiet?4:5;ctx.strokeStyle='rgba(0,0,0,.85)';
  ctx.strokeText(f.text,0,0);ctx.fillStyle=f.col;ctx.fillText(f.text,0,0);
  ctx.restore(); });
}
