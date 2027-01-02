/* The Hollow Estate · js/scene-passes.js
   Canvas exploration, combat and particle/floater render passes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawExplore(ctx,t,dt){ const s=scene(),room=EXP.map.rooms[EXP.room];
 errandHeal(s,dt);
 if(isExterior())exploreExteriorProps(ctx,t,dt,s); else{ intProps(ctx,t,s); drawSleepers(ctx,t); }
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
 if(isExterior())campGather(s,dt); else s.gather=null;
 drawFreed(ctx,t,s);
 exploreParty(ctx,t,s,heroes,rmWalk); // also draws the hand lantern at its bearer's depth (exploreLantern)
 if(isExterior())extCampPartyFire(ctx,t,s);
 // trap spikes
 if(s.trapT>0){ const p=1-Math.abs(s.trapT-.45)/.45,at=s.trapOnErrand?errandFootNow(s):null;
  if(s.trapSpots)for(const q of s.trapSpots)drawTrapSpikes(ctx,q.x-(landShift(s)-s.trapCam),q.y,p,s.trapT); // the land passes on under them
  else if(at)drawTrapSpikes(ctx,at.x,at.y,p,s.trapT); }
}
/** How far the land has slid by under the party, px: out of doors with the camera, in a building the little a room slides. */
function landShift(s){ return isExterior()||summitOn()?s.camX:s.transit?s.transit.pan||0:0; }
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
     drawExteriorObject(ctx,t,tr.to,rem,false,1); drawFoesAhead(ctx,t,tr.to,rem);
    }
   }
  }else if(s.extRoadObj){
   s.doors=[]; s.doorRec=1;
   drawExteriorObject(ctx,t,EXP.room,s.doorOff,true,1);
   if(!s.busy&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio')extOnwardMarker(ctx,t,s); // a way past the find, drawn on the road itself
  }else if(!EXP.roadLeg){
   const recT=approachRecede(s); // party at a curio: signpost recedes (never for the open map, which says to tap it)
   s.doorRec=reducedMotion()?recT:(s.doorRec||0)+(recT-(s.doorRec||0))*Math.min(1,dt*8);
   drawExteriorObject(ctx,t,EXP.room,s.doorOff,true,1); // camp art first: the boards must stay readable on top of tents
   drawSignpost(ctx,t,EXP.room,s.doorOff,true,1); drawFoesAhead(ctx,t,EXP.room,s.doorOff);
  }else{
   s.doors=[]; s.objectRect=null; s.objFoot=null; s.doorLabelBottom=null; s.signBox=null;
  }
}
/** A few small snow puffs kicked up where a hero's foot lands. */
function footPuff(s,x,y,dir=s.facing){ if(intOn()&&(s.transit&&s.transit.dark>.2||fxRandom()<.7))return; for(let k=FRI(2,3);k>0;k--)
 s.particles.push({k:'dust',x:x+FR(-9,9),y:y-2,vx:FR(-14,14)-dir*22,vy:FR(-26,-8),
  life:FR(.3,.55),max:.55,col:'215,230,245',size:FR(1.6,3.2),grav:60}); }
/** Does he look back? He turns with the first step of his own the other way, each rank with his, never standing: a painted figure
 *  is not to be squeezed or spun (owner). stepping: his own walk has begun; on: he is on its last step, which he takes facing on. */
function heroBack(an,s,stepping,on=false){ if(an.back===undefined||!s.walking||stepping)an.back=s.facing<0&&!on;
 return an.back; }
/* Party hero figures and exploration nameplates. */
function exploreParty(ctx,t,s,heroes,rmWalk){
 /* The errand hero (one hero walking up to a curio) is drawn from errandPose(); in portrait he can have two parts while
    he straddles the screen edge. Upper-row parts draw first (behind the party), front-row parts last (in front). */
 const er=s.errand,camp=campGathered(),items=[],show=/** @type {any[]} */([]),plates=/** @type {any[]} */([]);
 heroes.forEach((h,i)=>{
  if(er&&er.id===h.id)errandPose(i,er.u,er.dir).parts.forEach(p=>items.push({h,i,p,moving:er.dir!==0}));
  else items.push({h,i,p:null,moving:false}); });
 const order=it=>it.p&&!it.p.front?-1:it.p?1:0;
 const lampOrd=er&&heroes[0]&&er.id===heroes[0].id?(errandMainPart(errandPose(0,er.u,er.dir)).front?1:-1):0;
 items.sort((a,b)=>order(a)-order(b)).forEach(({h,i,p,moving})=>{
  if(!s.heroAnim[h.id])s.heroAnim[h.id]={phase:FR(0,6.28)};
  const rim=figureRim(i),ph=s.heroAnim[h.id].phase,pos=campHeroPos(i,heroes.length),mine=!!p;
  const man=!mine&&camp?camp.men[i]:null,cw=man?rankGait(campGait(camp,i,heroes.length),i):null; // his own way to / from the camp fire
  const g=mine?(er&&er.gait)||null:man?cw:s.walking!==0?rankGait(s.gait,i):null; // the walk he is on: {d, D} px
  if(g&&g.by)pos.x-=s.facing*g.by;
  if(p){ pos.x=p.x; pos.y=p.y; pos.scale=p.sc; pos.flip=p.flip; }
  const walking=man?!!cw:s.walking!==0||moving,doorA=mine?1:intWalkPose(pos); // lost in an estate doorway
  let sprH=Math.min(L.sprite*pos.scale,pos.y-L.stageTop-88);
  if(s.sizing)sprH=pkLerp(s.sizing.h*pos.scale,sprH,s.sizing.u); // just out of a fight
  sceneFigureLight(p&&!(PORTRAIT&&p.front)?2:0,pos.x,pos.y,sprH); // errand hero: own pool, so no box spans him and the party
  /* Walking: the rig's walk (walkPose: step off, loop, come to rest, all locked to the ground walked), so a planted foot
     never slides. Where the press cannot pose him he keeps the rigid gait: upper-body lean and a weight roll over the ankles. */
  const gait=(cw?gaitPhase(cw.d):s.walkPhase)+ph*.2+i*1.93,A=pressOn()?WALK_ANIM[h.cls]:null,anim=!!A;
  const stride=Math.floor(gait/Math.PI),an=s.heroAnim[h.id]; // a snow puff at each hero's own footfall, never for the fallen or an empty slot
  const step=anim?an.puff:an.stride!==undefined&&an.stride!==stride; an.puff=false;
  if(walking&&!rmWalk&&step){ footPuff(s,pos.x,pos.y);
   if(!s.walking){ s.stepAlt=!s.stepAlt; SFX.step(s.stepAlt); } } // the march itself sounds in stepTick
  an.stride=stride;
  const lift=.5-.5*Math.cos(gait*2); // lift: 0 at footfall, 1 mid-stance (the rigid gait)
  const gaitLean=anim?0:(PORTRAIT?.012:.032)*s.facing*(rmWalk?.3:1)
   +(rmWalk?0:Math.sin(gait)*.013+(1-lift)*.005*s.facing);
  /* standing: the same breathing/sway idle as combat (feet planted,
     phases spread by rank so nobody breathes in unison), cross-blended
     with the gait by standBlend */
  const idle=idlePose(t,ph+i*1.93,h.cls,{
   afflicted:!!h.affliction,dd:h.hp<=maxHp(h)*.18,
   facing:PORTRAIT?0:s.facing});
  const b=mine?(moving?0:1):man?man.rest:s.standBlend, mix=(g,v)=>g+(v-g)*b;
  const sway=mix(gaitLean,idle.sway);
  const cx=PK_NL[h.cls]||h.cls,{legs,on}=homeStep(g); // on his last step home he steps backwards
  const turned=heroBack(an,s,!!man||mine||!!g&&g.d>0,on||mine); // who is on an errand: errandPose
  const pose=standPose(an,h,t,s,g,cx)||(legs&&A?walkPose(an,A,legs,mine||g.alone?0:i):null);
  let x=pos.x,alpha=doorA; if(doorA<=.01)return;
  if((s.recoilHero===h.id||s.recoilHero==='all')&&s.recoilT>0)x-=Math.sin(s.recoilT*14)*9;
  show.push([x,pos.y,sprH,cx===h.cls?CLASSES[h.cls].img:`assets/h-${cx}.webp`,
   {flip:turned||pos.flip,sway,alpha,...rim,pose,slot:'h'+h.id,over:order({p})>lampOrd}]);
  // (no floor ring while walking: in a fight a ring means "acting / targetable")
  // compact plate above the head, anchored to the standing position (not
  // the walk bob); invisible while walking
  if(s.explorePlateA*(man?man.rest:1)>.02&&!moving)plates.push({x:pos.x,headY:pos.y-sprH,
   label:h.name.split(' ')[0],unit:{side:'hero',hero:h,hp:h.hp,dispHp:h.hp,maxHp:maxHp(h)},
   chips:statusChips({side:'hero',hero:h,dots:{},buffs:[],stun:false,mark:0}),
   accent:s.hoverPlate===h.id?'rgba(232,163,61,.85)':null,alpha:s.explorePlateA*(man?man.rest:1)});
 });
 // equals together: the ground under all, the figures (lantern at its bearer's layer), the plates
 drawSprites(ctx,show,()=>exploreLantern(ctx,t,s)); explorePlates(ctx,s,plates);
}
/** Draw exploration hero nameplates and cache their hit boxes on scene.heroPlates. */
function explorePlates(ctx,s,plates){ s.heroPlates=[];
 for(const p of plates){ const r=drawPlate(ctx,p); s.heroPlates.push({id:p.unit.hero.id,x:r.x-r.w/2,y:r.top,w:r.w,h:r.bot-r.top}); } }
/** The walk of the hero of rank i: those behind set off a little later (.15 of a step each) and stand still until then: by is how far
 *  each stays behind the row (px), made up for on the way. After a fight the ranks close up, so they have a little further to go. */
function rankGait(g,i){ if(!g||g.alone)return g||null; const D=g.D+(g.gap||0)*i,off=Math.min(i*.15*gaitStepPx(),D*.4),at=g.d/g.D*D;
 const d=Math.max(0,at-off)*D/(D-off); return {...g,d,D,by:reducedMotion()?0:at-d}; }
/* The hand lantern: halo, and the lamp hanging on its chain from the lead hero's belt, swinging with the walk. At a camp fire he sets
   it down on the snow before him (camp.lamp 0..1), and takes it up again to leave. */
function exploreLantern(ctx,t,s){
 const hs=partyHeroes(),camp=campGathered(),man=camp&&camp.men[0],fp=campHeroPos(0,hs.length),er=s.errand;
 const lead=!!(er&&hs[0]&&er.id===hs[0].id);
 if(lead){ const m=errandMainPart(errandPose(0,er.u,er.dir)); fp.x=m.x; fp.y=m.y; fp.scale=m.sc; fp.flip=m.flip; } // the light goes with its bearer
 const face=fp.flip?-1:s.facing,doorA=lead?1:intWalkPose(fp);
 ctx.save(); ctx.globalAlpha*=doorA;
 const rmL=reducedMotion(),torchL=clamp(EXP.torch/100,0,1),cw=man?campGait(camp,0,hs.length):null,walk=(man?cw:s.walking)&&!rmL;
 const ph=cw?gaitPhase(cw.d):s.walkPhase,down=man?pkSmooth(camp.lamp):0;
 const sp=L.sprite*(lead?fp.scale:1),K=clamp(sp/190,.3,1.25); // the lantern keeps its size next to the hero (phones: tiny heroes)
 const ang=(rmL?0:walk?face*.07+Math.sin(ph-.7)*.15:Math.sin(t*.8+.5)*.035)*(1-down); // trails the stride, hangs and sways at rest
 const bob=rmL?0:walk?Math.sin(ph*2-.7)*1.4:Math.sin(t*1.15)*1.2;
 const an=hs[0]&&s.heroAnim[hs[0].id],side=lead||man||!an?face:an.back?-1:1,hx=fp.x+side*sp*.085,hy=fp.y-sp*.55+bob; // the belt
 const drop=LANT_CHAIN+LANT_DROP,d=drop*K; let lx=hx-Math.sin(ang)*d,ly=hy+Math.cos(ang)*d,k=K; // the glass centre
 if(down>0){ k=pkLerp(K,1.22,down); lx=pkLerp(lx,fp.x+face*sp*CAMP_LAMP_AT,down); ly=pkLerp(ly,fp.y+5-15*k,down); }
 const haloR=(62+26*torchL)*(.45+.44*K),haloA=.36*(.16+.84*torchL);
 ctx.globalCompositeOperation='screen';
 softGlow(ctx,'0:255,200,100:1 .06:255,200,100:1 .39:255,160,60:.38 1:255,140,40:0',lx,ly,haloR,haloR,haloA);
 ctx.globalCompositeOperation='source-over';
 ctx.save();ctx.translate(lx,ly);ctx.rotate(ang);ctx.scale(k,k);
 if(down<1){ ctx.save(); ctx.globalAlpha*=1-down; ctx.translate(0,-drop); lanternChain(ctx); ctx.restore(); }
 lanternBody(ctx,0,0,torchL,t,rmL);
 ctx.restore();
 s.lanternAt={x:lx,y:ly}; // oil animation anchor
 ctx.restore();
}
/** A rank's mark on the floor at x,y: its number in a diamond, the front rank bright and pointing at the foe. */
function rankBadge(ctx,x,y,i,hero,col){ const front=i===0;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  const d=front?13.5:11.5;
  ctx.fillStyle='rgba(4,7,12,.86)';ctx.fillRect(-d/2-2.2,-d/2-2.2,d+4.4,d+4.4);
  ctx.fillStyle=front?`rgba(${col},.96)`:'rgba(10,14,20,.94)';
  ctx.fillRect(-d/2,-d/2,d,d);
  ctx.strokeStyle=`rgba(${col},${front?1:.78})`;ctx.lineWidth=1.5;ctx.strokeRect(-d/2,-d/2,d,d);
  ctx.restore();
  ctx.font='900 12.5px Cinzel,serif';ctx.textAlign='center';
  ctx.lineJoin='round';if(!front){ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(String(i+1),x,y+4.3);}
  ctx.fillStyle=front?'#140d04':'#fff4d6';ctx.fillText(String(i+1),x,y+4.3);
  ctx.font='900 10.5px Cinzel,serif';ctx.fillStyle=`rgba(${col},.92)`;
  const dir=PORTRAIT?(hero?'▲':'▼'):(hero?'▶':'◀');
  const cx=PORTRAIT?x+17:(hero?x+17:x-17);
  if(front){ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.85)';inkText(ctx,dir,cx,y+3.8);}
}
function drawCombat(ctx,t,dt){ drawHeldPost(ctx,t,dt);
 const C=EXP.combat,s=scene(),omen=drawOmen(ctx,C,t,dt); // the shadow of an announced attack, behind everyone
 fxCritDark(ctx,s,dt); fxBack(ctx,s); // the light of the effects on wall and floor (scene-fx-aura.js)
 // rank badges on the floor: numbered diamonds, front rank brightest,
 // with a chevron pointing toward the opposing line
 const targeting=C.phase==='player'&&C.selSkill!=null;
 const tgts=targeting?validTargets(activeUnit(),curSkill()):[];
 const badge=(u,i,hero)=>{ const x=u.homeX+(compactCombatRanks()?L.spacing*.4:0),y=combatBadgeY(u);
  const col=hero?'232,207,148':'255,150,130';
  const isT=tgts.includes(u),isA=C.activeUid===u.uid;
  if(isT||isA){ ctx.save();ctx.strokeStyle=isT?'rgba(255,255,255,.95)':'rgba(255,215,106,.95)';
   ctx.lineWidth=2; if(isT)ctx.setLineDash([4,3]);
   ctx.beginPath();ctx.arc(x,y,12,0,6.283);ctx.stroke();ctx.restore(); }
  ctx.globalAlpha=1-clamp((s.celebrate||s.flight||0)*5,0,1); // the fight is over: its marks leave the floor
  still(ctx,`badge|${hero?1:0}|${i}`,PORTRAIT?'tall':'wide',x-28,y-15,56,30,g=>rankBadge(g,x,y,i,hero,col)); ctx.globalAlpha=1; };
 if(!replayMini()){ C.heroes.forEach((u,i)=>badge(u,i,true)); C.enemies.forEach((u,i)=>badge(u,i,false)); }
 drawGuardLinks(ctx,C,t,reducedMotion());
 // draw back ranks first; a hero who strikes comes in front of everyone, or his weapon would be lost behind them
 const order=[...[...C.heroes].reverse(),...[...C.enemies].reverse()];
 order.filter(u=>!u.act).concat(order.filter(u=>u.act)).forEach(u=>drawUnit(ctx,u,t,dt));
 // plates last, so a later sprite can never paint over an earlier unit's bars
 const pq=scene()._plateQ||[]; scene()._plateQ=[]; pq.forEach(f=>f());
 drawOpenSigns(ctx,C); drawOmenSigns(ctx,omen,t); omenGlow(ctx,C,omen);
}
function drawEffects(ctx,t,dt){ const s=scene();
 fxRings(ctx,s,dt); fxAuras(ctx,s,dt); fxProjectiles(ctx,s,t,dt); fxSlashes(ctx,s,dt); fxImpacts(ctx,s,dt); fxMoments(ctx,s,dt);
 fxParticles(ctx,s,t,dt); // scene-fx-draw.js
 fxFloaters(ctx,dt,s);
}
/* Damage, heal and state floating text. */
function fxFloaters(ctx,dt,s){
 // floaters: advance before pruning so a finished floater never sets negative globalAlpha (Canvas2D ignores <0, leaving 1)
 s.floaters.forEach(f=>{ f.t+=dt; });
 s.floaters=s.floaters.filter(f=>f.t<(f.life||1.35));
 s.floaters.forEach(f=>{ if(f.t<0)return; const p=f.t/(f.life||1.35);
  const alpha=clamp(p>.72?1-(p-.72)/.28:1,0,1); if(alpha<=0)return;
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
  ctx.globalAlpha=alpha;
  if(f.size<22&&!f.note){ const tw=ctx.measureText(f.text).width,ph=f.size*1.15; // small tags sit on a dark pill so they read over any art
   ctx.fillStyle='rgba(8,10,16,.66)'; ctx.beginPath(); ctx.roundRect(-tw/2-7,-ph*.82,tw+14,ph,ph/2); ctx.fill(); }
  ctx.lineWidth=f.note?2.5:f.quiet?4:5;ctx.strokeStyle='rgba(0,0,0,.85)';
  ctx.fillStyle=f.col;inkText(ctx,f.text,0,0);
  ctx.restore(); });
}
