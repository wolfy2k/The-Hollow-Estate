/* The Hollow Estate — Ještěd · js/scene-exterior-sky.js
   Exterior sky, aurora, moon, Ještěd mountain pass, distant ridges and mid-ground forest.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Layer 0: Winter sky per depth band, painterly moon, live aurora (band 1) & drifting clouds. */
function extDrawSky(ctx,t,camX,band,horY){
 const skyH=Math.max(160,Math.round(FLOOR+24));
 const sky=extSkyCache(Math.max(320,Math.round(VW)),skyH,band);
 ctx.drawImage(sky,0,-120,VW,skyH+120);
 const rm=reducedMotion();
 // band 1 (High Ridge): live undulating boreal aurora curtains across upper sky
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
 const {mx,my,mr}=extDrawMoon(ctx,camX,band,horY);
 // drifting winter clouds (heavier & faster in band 2 blizzard)
 ctx.save();
 const cloudN=band===2?7:5;
 for(let i=0;i<cloudN;i++){
  const cw=260+i*62,ch=(band===2?26:17)+i*5,span=VW+cw*2;
  const spd=(band===2?16:4.5)+i*1.8;
  const cx=extWrap(i*310-camX*(.028+i*.005)-(rm?0:t*spd),span)-cw;
  const cy=L.stageTop+(horY-L.stageTop)*(.12+i*(band===2?.11:.15));
  const cg=ctx.createRadialGradient(cx,cy,10,cx,cy,cw*.56);
  cg.addColorStop(0,band===2?'rgba(98,126,160,.16)':'rgba(176,208,240,.11)');
  cg.addColorStop(.6,'rgba(98,132,172,.05)'); cg.addColorStop(1,'rgba(80,115,160,0)');
  ctx.save(); ctx.translate(cx,cy); ctx.scale(1,ch/(cw*.56));
  ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(0,0,cw*.56,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.restore();
 return {mx,my,mr};
}
/* Painterly winter moon with soft lunar maria washes. */
function extDrawMoon(ctx,camX,band,horY){
 // luminous painterly winter moon (soft maria washes, never cartoonish circles)
 const moonX=VW*(PORTRAIT?.24:.21)-extWrap(camX*.010,VW*2.6)+VW*.05;
 const mx=extWrap(moonX+VW*.2,VW*1.4)-VW*.2;
 const my=L.stageTop+(horY-L.stageTop)*(PORTRAIT?.24:.22);
 const mr=PORTRAIT?21:SHORT?19:31;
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
 return {mx,my,mr};
}
/* Layer 1: Prominent Bohemian mountain chain & single iconic Ještěd tower rising clear above the treeline. */
function extDrawMountains(ctx,t,camX,band,horY){
 // portrait stacks two rows (road object above, party below): the range and tower belong to the party row only
 const mTop=PORTRAIT?Math.round(EFLOOR+16):Math.round(L.stageTop+(FLOOR-L.stageTop)*(SHORT?.02:.07));
 const mH=Math.max(PORTRAIT?150:185,Math.round(FLOOR-mTop+14));
 if(PORTRAIT){ ctx.save(); ctx.beginPath(); ctx.rect(0,mTop-2,VW,FLOOR-mTop+16); ctx.clip(); }
 const mtn=extMountainCache(mH,band),tw=mtn.tileW;
 // distant pale mountain range (tiled seamlessly behind Ještěd)
 const farScroll=camX*.020;
 for(let k=Math.floor((farScroll-tw)/tw);k<=Math.ceil((farScroll+VW)/tw);k++)
  ctx.drawImage(mtn.far,k*tw-farScroll,mTop,tw,mH);
 // single unique Ještěd peak & tower framed cleanly at camX=0, wrapping only off-screen
 // portrait: the spire stands in the right margin beside the plates, so it is not hidden behind a nameplate
 const startX=VW*(PORTRAIT?.93:.54),margin=mtn.peakX,span=VW+mtn.peakW;
 const jx=extWrap(startX-camX*.032+margin,span)-margin;
 ctx.drawImage(mtn.jested,jx-mtn.peakX,mTop,mtn.peakW,mH);
 // closer dark Bohemian foothill ridge + valley mist (tiled in front of Ještěd's lower flanks)
 const ridgeScroll=camX*.055;
 for(let k=Math.floor((ridgeScroll-tw)/tw);k<=Math.ceil((ridgeScroll+VW)/tw);k++)
  ctx.drawImage(mtn.ridge,k*tw-ridgeScroll,mTop,tw,mH);
 // sweeping beacon from Ještěd's single tower mast (fades smoothly near wrap edges)
 const tipX=jx,tipY=mTop+mtn.tipY,reach=Math.max(VW,VH)*.58;
 const beamA=clamp((VW+margin-tipX)/320,0,1)*clamp((tipX+margin)/160,0,1);
 if(beamA>0&&tipX>-reach&&tipX<VW+reach){
  const ang=reducedMotion()?.20:Math.sin(t*.34)*.46;
  ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=beamA;
  ctx.translate(tipX,tipY); ctx.rotate(ang-.05);
  const bg=ctx.createLinearGradient(0,0,-reach,0);
  bg.addColorStop(0,`rgba(255,234,178,${band===2?.46:.38})`);
  bg.addColorStop(.28,'rgba(190,222,250,.13)'); bg.addColorStop(1,'rgba(150,196,245,0)');
  ctx.fillStyle=bg;
  ctx.beginPath(); ctx.moveTo(0,-1.6); ctx.lineTo(-reach,-reach*.085);
  ctx.lineTo(-reach,reach*.085); ctx.lineTo(0,1.6); ctx.closePath(); ctx.fill();
  const dot=ctx.createRadialGradient(0,0,0,0,0,14);
  dot.addColorStop(0,'rgba(255,246,216,.95)'); dot.addColorStop(1,'rgba(255,212,132,0)');
  ctx.fillStyle=dot; ctx.beginPath(); ctx.arc(0,0,14,0,6.283); ctx.fill();
  ctx.restore();
 }
 if(PORTRAIT)ctx.restore();
}
/* Layers 2 & 3: Seamless tiling distant conifer ridges + diagonal volumetric moonlight shafts. */
function extDrawRidgesAndShafts(ctx,camX,band,horY){
 const rH0=Math.max(88,Math.round((FLOOR-horY)*.86));
 const r0=extRidgeTile(0,rH0,band),s0=camX*.15;
 for(let k=Math.floor(s0/r0.width)-1;k*r0.width-s0<VW;k++)
  ctx.drawImage(r0,k*r0.width-s0,FLOOR-rH0-16,r0.width,rH0);
 const rH1=Math.max(104,Math.round((FLOOR-horY)*1.10));
 const r1=extRidgeTile(1,rH1,band),s1=camX*.30;
 for(let k=Math.floor(s1/r1.width)-1;k*r1.width-s1<VW;k++)
  ctx.drawImage(r1,k*r1.width-s1,FLOOR-rH1-8,r1.width,rH1);
 // diagonal volumetric moonlight shafts slanting through the woodland haze
 ctx.save(); ctx.globalCompositeOperation='screen';
 const span=VW+520;
 for(let i=0;i<4;i++){
  const sx=extWrap(i*380-camX*.34,span)-260;
  ctx.save(); ctx.translate(sx,horY+(FLOOR-horY)*.34); ctx.rotate(.36); ctx.scale(1,3.0);
  const sh=ctx.createRadialGradient(0,0,6,0,0,88);
  sh.addColorStop(0,`rgba(176,214,250,${band===2?.045:.08})`);
  sh.addColorStop(.55,'rgba(148,190,235,.03)'); sh.addColorStop(1,'rgba(140,185,235,0)');
  ctx.fillStyle=sh; ctx.beginPath(); ctx.arc(0,0,88,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.restore();
}
/* Layer 4: Two-tier asymmetric spruce & gnarled birch woodland with fixed world-space groves and clearings. */
function extDrawMidForest(ctx,camX,band){
 const pines=extPineCache(),birches=extBirchCache();
 const baseY=FLOOR-12,scaleRef=PORTRAIT?.62:(SHORT?.66:.88);
 const inCombat=!!(EXP&&EXP.combat);
 // deep inner woodland tier (0.42x parallax — fixed per world index i so trees never resize while scrolling)
 const dScroll=camX*.42,dStep=PORTRAIT?86:94;
 for(let i=Math.floor((dScroll-220)/dStep);i<=Math.ceil((dScroll+VW+220)/dStep);i++){
  const h1=extHash(i*29.3+7.1),h2=extHash(i*13.7+5.3);
  if(h1<.22)continue;
  const grove=.84-.16*Math.cos((i-7)*.45);
  if(grove<.74&&h1<.54)continue; // world-locked forest clearing
  const x=i*dStep-dScroll+(h2-.5)*dStep*.62;
  if(x<-220||x>VW+220)continue;
  const spr=pines[Math.floor(extHash(i*11.9)*pines.length)];
  const treeH=(205+h1*115)*scaleRef*grove,treeW=treeH*spr.width/spr.height;
  ctx.save(); ctx.globalAlpha=inCombat?.46:.58;
  ctx.drawImage(spr,x-treeW/2,baseY-treeH*.94-10,treeW,treeH);
  ctx.restore();
 }
 // layered forest mist separating deep & near woodland
 const midMist=ctx.createLinearGradient(0,baseY-150,0,baseY+12);
 midMist.addColorStop(0,'rgba(122,164,206,0)');
 midMist.addColorStop(.60,`rgba(104,146,192,${band===2?.22:band===1?.18:.15})`);
 midMist.addColorStop(1,'rgba(12,22,36,0)');
 ctx.fillStyle=midMist; ctx.fillRect(-VW,baseY-150,VW*3,162);
 // closer asymmetric spruces & gnarled winter birches (0.60x parallax)
 const scroll=camX*.60,step=PORTRAIT?106:118;
 const i0=Math.floor((scroll-220)/step),i1=Math.ceil((scroll+VW+220)/step);
 for(let i=i0;i<=i1;i++){
  const h1=extHash(i*17.3+3.1),h2=extHash(i*9.7+11.9);
  if(h1<.20)continue;
  const grove=.84-.16*Math.cos((i-6)*.48);
  if(grove<.74&&h1<.58)continue; // world-locked clearing between groves
  const x=i*step-scroll+(h2-.5)*step*.64;
  if(x<-220||x>VW+220)continue;
  const isBirch=h1>.80;
  const spr=isBirch?birches[Math.floor(h2*birches.length)]:pines[Math.floor(extHash(i*23.1)*pines.length)];
  const treeH=(isBirch?220+h2*75:235+h1*135)*scaleRef*grove;
  const treeW=treeH*spr.width/spr.height;
  ctx.save(); ctx.globalAlpha=inCombat?.74:.92;
  ctx.drawImage(spr,x-treeW/2,baseY-treeH*.95,treeW,treeH);
  ctx.restore();
 }
 // low ground mist pooling behind the snowy road verge
 const mist=ctx.createLinearGradient(0,baseY-94,0,baseY+18);
 mist.addColorStop(0,'rgba(128,172,214,0)');
 mist.addColorStop(.56,`rgba(114,158,202,${band===2?.24:.18})`);
 mist.addColorStop(1,'rgba(14,24,38,0)');
 ctx.fillStyle=mist; ctx.fillRect(-VW,baseY-94,VW*3,112);
}
