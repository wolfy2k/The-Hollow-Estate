/* The Hollow Estate · js/scene-exterior-sky.js
   Exterior sky, aurora, moon, the mountain pass, distant ridges and mid-ground forest.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const RAMP_CLOUD='0:176,208,240:1 .6:98,132,172:.45 1:80,115,160:0',RAMP_STORM='0:98,126,160:1 .6:98,132,172:.31 1:80,115,160:0';
const RAMP_SHAFT='0:176,214,250:1 .55:148,190,235:.375 1:140,185,235:0',RAMP_BEACON='0:255,246,216:1 1:255,212,132:0';
const extSkyH=()=>Math.max(160,Math.round(FLOOR+24)),extSky=band=>extSkyCache(Math.max(320,Math.round(VW)),extSkyH(),band);
/* Layer 0: Winter sky per depth band and the painterly moon (what moves in it: extSkyLive). */
function extDrawSky(ctx,camX,band,horY){
 ctx.drawImage(extSky(band),0,-120,VW,extSkyH()+120);
 const {mx,my,mr}=extMoonAt(camX,horY),R0=mr*5.6+2;
 still(ctx,'moon',mr+'|'+band,mx-R0,my-R0,R0*2,R0*2,g=>extDrawMoon(g,mx,my,mr,band),true);
}
/** Where the moon stands and its radius: it drifts with the walk. */
function extMoonAt(camX,horY){
 const moonX=VW*(PORTRAIT?.24:.21)-extWrap(camX*.010,VW*2.6)+VW*.05;
 return {mx:extWrap(moonX+VW*.2,VW*1.4)-VW*.2,my:L.stageTop+(horY-L.stageTop)*(PORTRAIT?.24:.22),mr:PORTRAIT?21:SHORT?19:31}; }
/** Live aurora curtains (band 1) and clouds drifting across the sky (heavier and faster in the blizzard). */
function extSkyLive(ctx,t,camX,band,horY){
 const rm=reducedMotion();
 if(band===1){
  ctx.save(); ctx.globalCompositeOperation='screen';
  for(let r=0;r<3;r++){
   const ph=rm?r*1.7:(t*(.22+r*.07)+r*1.9);
   const oy=L.stageTop+(horY-L.stageTop)*(.12+r*.14);
   const ag=ctx.createLinearGradient(0,oy-24,0,oy+96);
   const c1=r===1?'116,162,248':'68,224,192';
   ag.addColorStop(0,`rgba(${c1},0)`);
   ag.addColorStop(.38,`rgba(${c1},${r===0?.20:.14})`);
   ag.addColorStop(.78,`rgba(136,184,244,${r===0?.08:.05})`);
   ag.addColorStop(1,`rgba(${c1},0)`);
   ctx.fillStyle=ag; ctx.beginPath();
   ctx.moveTo(-40,oy+40);
   for(let x=-40;x<=VW+80;x+=48){
    const wv=Math.sin(x*.0045+ph-camX*.0006)*22+Math.cos(x*.009-ph*.7)*11;
    ctx.lineTo(x,oy+wv);
   }
   for(let x=VW+80;x>=-40;x-=48){
    const wv=Math.sin(x*.0045+ph-camX*.0006)*22+Math.cos(x*.009-ph*.7)*11;
    ctx.lineTo(x,oy+wv+52+r*14);
   }
   ctx.closePath(); ctx.fill();
  }
  ctx.restore();
 }
 const cloudN=band===2?7:5;
 for(let i=0;i<cloudN;i++){
  const cw=260+i*62,ch=(band===2?26:17)+i*5,span=VW+cw*2;
  const spd=(band===2?16:4.5)+i*1.8;
  const cx=extWrap(i*310-camX*(.028+i*.005)-(rm?0:t*spd),span)-cw;
  const cy=L.stageTop+(horY-L.stageTop)*(.12+i*(band===2?.11:.15));
  softGlow(ctx,band===2?RAMP_STORM:RAMP_CLOUD,cx,cy,cw*.56,ch,band===2?.16:.11);
 }
}
/* Painterly winter moon with soft lunar maria washes. */
function extDrawMoon(ctx,mx,my,mr,band){
 // luminous painterly winter moon (soft maria washes, never cartoonish circles)
 ctx.save(); ctx.globalCompositeOperation='screen';
 const h1=ctx.createRadialGradient(mx,my,mr*.3,mx,my,mr*(band===2?4.0:5.6));
 h1.addColorStop(0,`rgba(228,242,255,${band===2?.24:.36})`);
 h1.addColorStop(.32,`rgba(156,198,238,${band===2?.10:.16})`);
 h1.addColorStop(1,'rgba(110,158,210,0)');
 ctx.fillStyle=h1; ctx.beginPath(); ctx.arc(mx,my,mr*5.6,0,6.283); ctx.fill();
 ctx.restore();
 const md=ctx.createRadialGradient(mx-mr*.28,my-mr*.28,mr*.08,mx,my,mr);
 md.addColorStop(0,'#fbfdff'); md.addColorStop(.62,'#dcebfa'); md.addColorStop(.88,'#a9c4e0'); md.addColorStop(1,'#7e9ec2');
 ctx.fillStyle=md; ctx.beginPath(); ctx.arc(mx,my,mr,0,6.283); ctx.fill();
 ctx.save(); ctx.beginPath(); ctx.arc(mx,my,mr,0,6.283); ctx.clip();
 // soft mottled lunar maria washes
 for(const [dx,dy,rx,ry,rot,a] of [[.26,-.12,.42,.26,-.4,.16],[-.22,.24,.36,.22,.3,.14],[.08,.36,.32,.16,-.2,.12]]){
  ctx.save(); ctx.translate(mx+mr*dx,my+mr*dy); ctx.rotate(rot); ctx.scale(1,ry/rx);
  const mg=ctx.createRadialGradient(0,0,1,0,0,mr*rx);
  mg.addColorStop(0,`rgba(96,126,162,${a})`); mg.addColorStop(1,'rgba(96,126,162,0)');
  ctx.fillStyle=mg; ctx.beginPath(); ctx.arc(0,0,mr*rx,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.restore();
}
/** The tower's searchlight, baked pointing left: brightest on its axis, soft at its sides, drowned by the night with distance. */
function extBeamSprite(){ return campBake('towerbeam',400,120,g=>{ g.globalCompositeOperation='lighter'; const n=34;
 for(let i=-n;i<=n;i++){ const u=i/n,k=Math.exp(-u*u*5.5)*(1-Math.abs(u)),y=60+u*58; if(k<.003)continue;
  const q=g.createLinearGradient(400,0,0,0); for(const [a,c,v] of /** @type {[number,string,number][]} */([[0,'255,238,190',.2],[.12,
   '255,232,184',.11],
   [.34,'214,226,240',.05],[.7,'176,208,244',.016],[1,'160,200,245',0]]))q.addColorStop(a,`rgba(${c},${(v*k).toFixed(4)})`);
  g.fillStyle=q; g.beginPath(); g.moveTo(400,60+u*1.2); g.lineTo(0,y-3.4); g.lineTo(0,y+3.4); g.closePath(); g.fill(); } },0); }
const extMountainTop=()=>PORTRAIT?Math.round(EFLOOR+16):Math.round(L.stageTop+(FLOOR-L.stageTop)*(SHORT?.02:.07));
const extMountainH=()=>Math.max(PORTRAIT?150:185,Math.round(FLOOR-extMountainTop()+14));
/** The heights the two wooded ridges are drawn at. */
const extRidgeH=horY=>[Math.max(88,Math.round((FLOOR-horY)*.86)),Math.max(104,Math.round((FLOOR-horY)*1.10))];
/** Paint what stands far away, here and in the next region, before the party walks into it: a job of scene-ahead.js, one picture a
 *  frame. They are made of hundreds of small shapes each, quickly said by the game and slowly drawn by the browser. */
function extCountryAhead(){ let it=/** @type {any} */(null);
 aheadJob('mountains',()=>it&&it.next().done||(it=it||extCountrySteps(),null)); }
function* extCountrySteps(){ const d=EXP.depth||0; extWood(); yield; extRoadWallCache(); yield;
 for(const band of new Set([extBand(d),extBand(d+1)])){ extSky(band); yield; const mH=extMountainH(),[h0,h1]=extRidgeH(extHorY());
  if(!extLike(EXT_MTN,'m'+band,mH)){ yield* extMountainSteps(mH,band); yield; }
  for(const [layer,h] of [[0,h0],[1,h1],[1,EXT_WATER_RIDGE]]){ extRidgeTile(layer,h,band); yield; } } }
/** Where the mountain chain and its tower stand: mTop, mH the chain's box, jx, jTop, jSc the main peak, tipX, tipY its beacon.
 *  Upright, the beacon keeps just below the bank the signpost stands on (extPaintTerrace, down to EFLOOR+82), and the tower
 *  is small enough to be seen whole between two wooded hills. */
function extMountainAt(camX,band){
 const depth=(EXP&&EXP.depth)||0,climb=clamp(depth/24,0,1),jSc=PORTRAIT?.66+climb*.2:.93+climb*.34;
 const mTop=extMountainTop(),mH=extMountainH(),mtn=extMountainCache(mH,band);
 const startX=VW*(PORTRAIT?.93:.54+climb*.08),margin=mtn.peakX*jSc,span=VW+mtn.peakW*jSc;
 const jx=extWrap(startX-camX*.026+margin,span)-margin,tip=mtn.tipY*jSc*mH/mtn.h;
 const jTop=PORTRAIT?EFLOOR+94-tip:mTop+mH-mH*jSc+climb*34;
 return {depth,climb,jSc,mTop,mH,mtn,margin,jx,jTop,tipX:jx,tipY:jTop+tip}; }
/* Layer 1: Prominent Bohemian mountain chain & iconic tower looming larger as the party climbs higher. */
function extDrawMountains(ctx,camX,band){
 const {depth,jSc,mTop,mH,mtn,jx,jTop}=extMountainAt(camX,band),tw=mtn.tileW;
 ctx.save(); if(PORTRAIT){ ctx.beginPath(); ctx.rect(-40,mTop-2,VW+80,FLOOR-mTop+16); ctx.clip(); }
 if(depth<5&&!PORTRAIT){
  const vg=ctx.createRadialGradient(VW*.06,FLOOR-24,6,VW*.06,FLOOR-24,VW*.26);
  vg.addColorStop(0,`rgba(255,168,84,${(.16*(1-depth/5)).toFixed(3)})`); vg.addColorStop(1,'rgba(255,140,60,0)');
  ctx.save(); ctx.globalCompositeOperation='screen'; ctx.fillStyle=vg;
  ctx.fillRect(0,mTop,VW*.35,mH); ctx.restore();
 }
 const farScroll=camX*.020;
 for(let k=Math.floor((farScroll-24)/tw);k*tw-farScroll<VW+24;k++)
  ctx.drawImage(mtn.far,k*tw-farScroll,mTop,tw,mH);
 extDrawPeak(ctx,mtn,jx,jTop,jSc,mH);
 const ridgeScroll=camX*.055;
 for(let k=Math.floor((ridgeScroll-24)/tw);k*tw-ridgeScroll<VW+24;k++)
  ctx.drawImage(mtn.ridge,k*tw-ridgeScroll,mTop,tw,mH);
 ctx.restore();
}
/** The searchlight sweeping from the tower on the main peak, behind the wooded ridges. Never clipped: upright, it passes behind the
 *  signpost's bank and comes out in the sky above it. */
function extDrawBeam(ctx,t,camX,band,dim){
 const {climb,jSc,margin,tipX,tipY}=extMountainAt(camX,band),reach=Math.max(VW,VH)*(.56+climb*.14);
 const beamA=clamp((VW+margin-tipX)/320,0,1)*clamp((tipX+margin)/160,0,1)*dim(tipX,L.stageTop+60);
 if(!(beamA>0&&tipX>-reach&&tipX<VW+reach))return;
 const ang=reducedMotion()?.20:Math.sin(t*.34)*.46,hh=reach*.17;
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.translate(tipX,tipY); ctx.rotate(ang-.05);
 ctx.globalAlpha=beamA*(band===2?1:.72+climb*.2); ctx.drawImage(extBeamSprite(),-reach,-hh,reach,hh*2);
 ctx.globalAlpha=1; softGlow(ctx,RAMP_BEACON,0,0,15*jSc,15*jSc,beamA*.96);
 ctx.restore();
}
/* Layers 2 & 3: Seamless tiling distant conifer ridges + diagonal volumetric moonlight shafts. */
function extDrawRidgesAndShafts(ctx,camX,band,horY){
 const [rH0,rH1]=extRidgeH(horY),r0=extRidgeTile(0,rH0,band),s0=camX*.15;
 for(let k=Math.floor((s0-24)/r0.width);k*r0.width-s0<VW+24;k++)
  ctx.drawImage(r0,k*r0.width-s0,FLOOR-rH0-16,r0.width,rH0);
 const r1=extRidgeTile(1,rH1,band),s1=camX*.30;
 for(let k=Math.floor((s1-24)/r1.width);k*r1.width-s1<VW+24;k++)
  ctx.drawImage(r1,k*r1.width-s1,FLOOR-rH1-8,r1.width,rH1);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const span=VW+520;
 for(let i=0;i<4;i++){
  const sx=extWrap(i*380-camX*.34,span)-260;
  ctx.save(); ctx.translate(sx,horY+(FLOOR-horY)*.34); ctx.rotate(.36);
  softGlow(ctx,RAMP_SHAFT,0,0,88,264,band===2?.045:.08); ctx.restore();
 }
 ctx.restore();
}
/* Layer 4: Two-tier asymmetric spruce & gnarled birch woodland thinning toward alpine timberline with depth. */
function extDrawMidForest(ctx,camX,band){
 const {c:wood,pines,birches}=extWood(); // all on one canvas: a forest is one job for the GPU
 const climb=clamp(((EXP&&EXP.depth)||0)/22,0,1),altSc=1-climb*.17,skipCut=.20+climb*.14;
 const baseY=FLOOR-12,scaleRef=(PORTRAIT?.62:(SHORT?.66:.88))*altSc;
 const dScroll=camX*.42,dStep=PORTRAIT?86:94;
 for(let i=Math.floor((dScroll-220)/dStep);i<=Math.ceil((dScroll+VW+220)/dStep);i++){
  const h1=extHash(i*29.3+7.1),h2=extHash(i*13.7+5.3);
  if(h1<skipCut)continue;
  const grove=.84-.16*Math.cos((i-7)*.45);
  if(grove<.74&&h1<.56)continue;
  const x=i*dStep-dScroll+(h2-.5)*dStep*.62;
  if(x<-220||x>VW+220)continue;
  const spr=pines[Math.floor(extHash(i*11.9)*pines.length)];
  const treeH=(205+h1*115)*scaleRef*grove,treeW=treeH*spr.w/spr.h;
  ctx.save(); ctx.globalAlpha=.58;
  ctx.drawImage(wood,spr.x,spr.y,spr.w,spr.h,x-treeW/2,baseY-treeH*.94-10,treeW,treeH);
  ctx.restore();
 }
 const midMist=ctx.createLinearGradient(0,baseY-150,0,baseY+12);
 midMist.addColorStop(0,'rgba(122,164,206,0)');
 midMist.addColorStop(.60,`rgba(104,146,192,${band===2?.22:band===1?.18:.15})`);
 midMist.addColorStop(1,'rgba(12,22,36,0)');
 ctx.fillStyle=midMist; ctx.fillRect(-VW,baseY-150,VW*3,162);
 const scroll=camX*.60,step=PORTRAIT?106:118,birchCut=band===1?.66:.78;
 const i0=Math.floor((scroll-220)/step),i1=Math.ceil((scroll+VW+220)/step);
 for(let i=i0;i<=i1;i++){
  const h1=extHash(i*17.3+3.1),h2=extHash(i*9.7+11.9);
  if(h1<skipCut-.02)continue;
  const grove=.84-.16*Math.cos((i-6)*.48);
  if(grove<.74&&h1<.58)continue;
  const x=i*step-scroll+(h2-.5)*step*.64;
  if(x<-220||x>VW+220)continue;
  const isBirch=h1>birchCut;
  const spr=isBirch?birches[Math.floor(h2*birches.length)]:pines[Math.floor(extHash(i*23.1)*pines.length)];
  const treeH=(isBirch?220+h2*75:235+h1*135)*scaleRef*grove;
  const treeW=treeH*spr.w/spr.h;
  ctx.save(); ctx.globalAlpha=.94;
  ctx.drawImage(wood,spr.x,spr.y,spr.w,spr.h,x-treeW/2,baseY-treeH*.95,treeW,treeH);
  ctx.restore();
 }
 const mist=ctx.createLinearGradient(0,baseY-94,0,baseY+18);
 mist.addColorStop(0,'rgba(128,172,214,0)');
 mist.addColorStop(.56,`rgba(114,158,202,${band===2?.24:.18})`);
 mist.addColorStop(1,'rgba(14,24,38,0)');
 ctx.fillStyle=mist; ctx.fillRect(-VW,baseY-94,VW*3,112);
}
