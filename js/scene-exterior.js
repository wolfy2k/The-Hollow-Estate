/* The Hollow Estate — Ještěd · js/scene-exterior.js
   Kingdom Two Crowns-inspired horizontal winter side-scroller for
   "The Ještěd Road": distinct depth-band skies (dusk / live aurora / blizzard),
   prominent Ještěd peak & sweeping beacon, organic conifer glades,
   ground-locked snowy road with boot tracks, soft mirror-water reflections,
   and foreground silhouettes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function extHorY(){
 return PORTRAIT?L.stageTop+(EFLOOR-L.stageTop)*.62
  :L.stageTop+(FLOOR-L.stageTop)*(SHORT?.44:.46);
}
function extWrap(v,p){ return ((v%p)+p)%p; }

/* Gather active warm world light sources (party lantern, signpost, fire/shrine/milestone) for water reflections. */
function extSceneLights(s){
 const out=[],torchF=clamp((EXP?EXP.torch:100)/100,0,1);
 const lp=partyPos(0);
 out.push({x:EXP&&EXP.combat?(PORTRAIT?VW*.5:VW*.32):lp.x+s.facing*(PORTRAIT?26:46),
  r:76+42*torchF,a:.46*(.25+.75*torchF),col:'255,194,102'});
 if(EXP&&!EXP.combat){
  const addProp=(roomId,off)=>{
   const rm=EXP.map&&EXP.map.rooms&&EXP.map.rooms[roomId];
   if(!rm)return;
   const hasObj=extRoomHasObj(rm);
   if((EXP.map.adj[roomId]||[]).length){
    const px=(PORTRAIT?VW*(hasObj?.22:.30):VW*(hasObj?.59:.68))+off;
    if(px>-120&&px<VW+120)out.push({x:px-22,r:60,a:.42,col:'255,204,114'});
   }
   if(rm.type==='milestone'||(rm.type==='rest'&&!rm.cleared)||(rm.type==='curio'&&!rm.cleared&&/Shrine/.test(rm.curio||''))){
    const ox=(PORTRAIT?VW*.78:VW*.87)+off;
    if(ox>-140&&ox<VW+140)out.push({x:ox,r:rm.type==='rest'?94:72,a:rm.type==='rest'?.56:.44,
     col:rm.type==='rest'?'255,148,62':'255,214,122'});
   }
  };
  const ca=extCampAmount(s);
  if(ca.amt>.05)out.push({x:extCampFireX(s),r:130,a:.6*ca.amt,col:'255,150,66'});
  // phone: signpost, shrine, lean-to and carriage stand in the UPPER row; the stream lies under the party,
  // so it only mirrors what stands down here (the party's lantern and the camp fire) plus the moon
  if(PORTRAIT)return out;
  if(s.transit){
   const tr=s.transit,trav=tr.travelled||0;
   if(tr.from!=null&&!tr.leaveRoadObj)addProp(tr.from,(tr.door0||0)-trav);
   if(tr.enterRoom&&tr.to!=null)addProp(tr.to,(tr.dist||0)-trav);
  }else if(s.extRoadObj){
   if(/Shrine/.test(s.extRoadObj.name||''))out.push({x:objectX(),r:68,a:.42,col:'255,210,118'});
  }else{
   addProp(EXP.room,s.doorOff||0);
  }
 }
 return out;
}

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

/* Layer 5: Near roadside stone walls, timber fences, boulders & hover trail highlight (0.88x–1.0x). */
function extDrawRoadside(ctx,s,camX){
 const walls=extRoadWallCache();
 const scroll=camX*.88,step=PORTRAIT?260:320;
 const i0=Math.floor((scroll-220)/step),i1=Math.ceil((scroll+VW+220)/step);
 const vergeY=FLOOR-12,k=PORTRAIT?.72:(SHORT?.76:1);
 for(let i=i0;i<=i1;i++){
  const h1=extHash(i*31.7+5.3),h2=extHash(i*13.1+9.7);
  if(h1<.44)continue;
  const x=i*step-scroll+(h2-.5)*90;
  if(x<-220||x>VW+220)continue;
  const spr=walls[Math.floor(h2*walls.length)];
  const w=spr.width*k,h=spr.height*k;
  ctx.drawImage(spr,x-w/2,vergeY-h*.86,w,h);
 }
 // warm path preview shimmer when hovering a crossroads signpost board
 if(EXP&&!EXP.combat&&!EXP.roadLeg&&!s.transit&&s.walking<.3&&s.hoverDoor!=null){
  const rm=EXP.map&&EXP.map.rooms&&EXP.map.rooms[EXP.room];
  const hasObj=extRoomHasObj(rm);
  const postX=(PORTRAIT?VW*(hasObj?.22:.30):VW*(hasObj?.59:.68))+(s.doorOff||0);
  const by=PORTRAIT?L.doorFloor+8:FLOOR+4;
  ctx.save(); ctx.globalCompositeOperation='screen';
  const hg=ctx.createLinearGradient(postX,by,VW+40,by);
  hg.addColorStop(0,'rgba(255,214,122,.28)'); hg.addColorStop(.55,'rgba(255,196,96,.12)'); hg.addColorStop(1,'rgba(255,180,76,0)');
  ctx.fillStyle=hg; ctx.fillRect(postX,by-14,VW-postX+40,26);
  ctx.restore();
 }
}

/* Layer 6: Ground-locked horizontal snowy mountain road (1.0x camX) with boot tracks & lantern bounce. */
function extDrawRoad(ctx,s,camX){
 // portrait upper ridge terrace under EFLOOR so signpost & props stand on solid drifted snow
 if(PORTRAIT){
  const ty=EFLOOR+38;
  const tg=ctx.createLinearGradient(0,ty-22,0,ty+44);
  tg.addColorStop(0,'#2e4662'); tg.addColorStop(.32,'#1b2e46');
  tg.addColorStop(.78,'#0f1b2c'); tg.addColorStop(1,'rgba(10,18,30,0)');
  ctx.fillStyle=tg;
  ctx.beginPath(); ctx.moveTo(-40,ty+44);
  for(let x=-40;x<=VW+60;x+=24){
   const wx=x+camX*.75,dy=Math.sin(wx*.020)*4+Math.sin(wx*.052)*2;
   ctx.lineTo(x,ty-14+dy);
  }
  ctx.lineTo(VW+60,ty+44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(206,230,252,.42)'; ctx.lineWidth=2.2;
  ctx.beginPath();
  for(let x=-40;x<=VW+60;x+=24){
   const wx=x+camX*.75,dy=Math.sin(wx*.020)*4+Math.sin(wx*.052)*2;
   x===-40?ctx.moveTo(x,ty-14+dy):ctx.lineTo(x,ty-14+dy);
  }
  ctx.stroke();
 }
 // sculpted northern snowbank verge along the back edge of the road
 const bankY=FLOOR-16;
 const bkG=ctx.createLinearGradient(0,bankY-14,0,FLOOR+12);
 bkG.addColorStop(0,'#466484'); bkG.addColorStop(.42,'#263b54'); bkG.addColorStop(1,'#142234');
 ctx.fillStyle=bkG;
 ctx.beginPath(); ctx.moveTo(-VW,FLOOR+26);
 for(let x=-60;x<=VW+80;x+=26){
  const wx=x+camX;
  const h=6+Math.sin(wx*.013)*5.2+Math.sin(wx*.034)*2.4;
  ctx.lineTo(x,bankY-h);
 }
 ctx.lineTo(VW+80,FLOOR+26); ctx.closePath(); ctx.fill();
 // crisp moonlit snow crest on the northern bank
 ctx.strokeStyle='rgba(210,232,254,.44)'; ctx.lineWidth=2.4;
 ctx.beginPath();
 for(let x=-60;x<=VW+80;x+=26){
  const wx=x+camX,h=6+Math.sin(wx*.013)*5.2+Math.sin(wx*.034)*2.4;
  x===-60?ctx.moveTo(x,bankY-h):ctx.lineTo(x,bankY-h);
 }
 ctx.stroke();
 // main packed winter road surface (FLOOR-6 .. FLOOR+24)
 const rdG=ctx.createLinearGradient(0,FLOOR-7,0,FLOOR+24);
 rdG.addColorStop(0,'#21354d'); rdG.addColorStop(.35,'#192a3f');
 rdG.addColorStop(.78,'#121f31'); rdG.addColorStop(1,'#0b1320');
 ctx.fillStyle=rdG; ctx.fillRect(-VW,FLOOR-6,VW*3,30);
 // ground-locked packed snow patches, boot tracks, pebbles & frost glints (exact 1.0x camX)
 const tile=132,k0=Math.floor((camX-tile)/tile),k1=Math.ceil((camX+VW+tile)/tile);
 for(let k=k0;k<=k1;k++){
  const x=k*tile-camX,h1=extHash(k*19.3),h2=extHash(k*7.9);
  ctx.fillStyle='rgba(188,218,248,.11)';
  ctx.beginPath(); ctx.ellipse(x+40+h1*46,FLOOR+3+(h2-.5)*9,26+h1*22,3.4,0,0,6.283); ctx.fill();
  ctx.fillStyle='rgba(5,9,16,.38)';
  ctx.beginPath(); ctx.ellipse(x+16+h2*70,FLOOR+11,18+h1*18,2.5,0,0,6.283); ctx.fill();
  // boot footprints along the road behind the lead hero
  for(let f=0;f<3;f++){
   const fx=x+14+f*42+h1*8,fy=FLOOR+4+(f%2===0?-2.5:3.5);
   ctx.fillStyle='rgba(6,11,20,.30)';
   ctx.beginPath(); ctx.ellipse(fx,fy,4.2,1.6,0,0,6.283); ctx.fill();
  }
  if(h1>.46){
   const sx=x+h2*tile,sy=FLOOR-9;
   ctx.fillStyle='#3b4f67'; ctx.beginPath(); ctx.ellipse(sx,sy,7+h1*5,4.2,0,Math.PI,0); ctx.fill();
   ctx.fillStyle='rgba(214,234,254,.68)'; ctx.beginPath(); ctx.ellipse(sx,sy-1.6,5+h1*3,2.2,0,Math.PI,0); ctx.fill();
  }
 }
 // wheel ruts with faint shadowed trough & moonlit rim
 for(const ry of [FLOOR+1,FLOOR+12]){
  ctx.strokeStyle='rgba(5,9,16,.44)'; ctx.lineWidth=2.5;
  ctx.beginPath();
  for(let x=-40;x<=VW+40;x+=34){
   const dy=Math.sin((x+camX)*.012)*1.5;
   x===-40?ctx.moveTo(x,ry+dy):ctx.lineTo(x,ry+dy);
  }
  ctx.stroke();
  ctx.strokeStyle='rgba(190,220,248,.10)'; ctx.lineWidth=1;
  ctx.beginPath();
  for(let x=-40;x<=VW+40;x+=34){
   const dy=Math.sin((x+camX)*.012)*1.5+1.8;
   x===-40?ctx.moveTo(x,ry+dy):ctx.lineTo(x,ry+dy);
  }
  ctx.stroke();
 }
 // warm lantern light bounce pooled onto the snow around the party's boots
 const lp=partyPos(0),torchF=clamp((EXP?EXP.torch:100)/100,0,1);
 ctx.save(); ctx.globalCompositeOperation='screen';
 ctx.translate(EXP&&EXP.combat?VW*.5:lp.x-10,FLOOR+5); ctx.scale(1,.16);
 const pool=ctx.createRadialGradient(0,0,12,0,0,VW*.42);
 pool.addColorStop(0,`rgba(255,204,116,${.32*(.30+.70*torchF)})`);
 pool.addColorStop(.52,`rgba(255,174,80,${.12*(.30+.70*torchF)})`);
 pool.addColorStop(1,'rgba(255,156,64,0)');
 ctx.fillStyle=pool; ctx.beginPath(); ctx.arc(0,0,VW*.42,0,6.283); ctx.fill();
 ctx.restore();
}

/* Layer 7: Soft Kingdom Two Crowns mirror-water reflections (zero blocky bars — smooth rippled silhouettes & liquid gold). */
function extDrawFrozenStream(ctx,t,s,camX,moon,lights,band){
 const bankTop=FLOOR+17,waterTop=FLOOR+26,botY=VH+54;
 if(waterTop>=VH+20)return;
 const rm=reducedMotion();
 // snowy undercut southern bank + shoreline shadow
 const bg=ctx.createLinearGradient(0,bankTop,0,waterTop+5);
 bg.addColorStop(0,'#82a6c8'); bg.addColorStop(.38,'#426080');
 bg.addColorStop(.72,'#142234'); bg.addColorStop(1,'#08101c');
 ctx.fillStyle=bg; ctx.fillRect(-VW,bankTop,VW*3,waterTop-bankTop+5);
 // moonlit overhanging snow lip along the water edge (1.0x road-locked, kept subtle so combat rank badges pop cleanly)
 ctx.fillStyle='rgba(206,228,250,.56)';
 ctx.beginPath(); ctx.moveTo(-VW,bankTop);
 for(let x=-40;x<=VW+60;x+=20){
  const wy=bankTop+3.8+Math.sin((x+camX)*.022)*1.9+Math.sin((x+camX)*.058)*1.0;
  ctx.lineTo(x,wy);
 }
 ctx.lineTo(VW+60,bankTop-2); ctx.closePath(); ctx.fill();
 // deep dark mirror-water base
 const wg=ctx.createLinearGradient(0,waterTop,0,botY);
 wg.addColorStop(0,band===1?'#0e2438':'#102036');
 wg.addColorStop(.36,'#0b1628'); wg.addColorStop(.78,'#060d19'); wg.addColorStop(1,'#03070f');
 ctx.fillStyle=wg; ctx.fillRect(-VW,waterTop,VW*3,botY-waterTop);
 ctx.save();
 ctx.beginPath(); ctx.rect(-VW,waterTop,VW*3,botY-waterTop); ctx.clip();
 const refH=Math.min(130,Math.max(48,botY-waterTop));
 // reflected sky tint (warm dusk rose in band 0, aurora teal in band 1, slate in band 2)
 const skyRef=ctx.createLinearGradient(0,waterTop,0,waterTop+refH);
 skyRef.addColorStop(0,band===0?'rgba(166,136,144,.22)':band===1?'rgba(74,176,178,.24)':'rgba(72,106,148,.16)');
 skyRef.addColorStop(.55,'rgba(36,64,102,.08)'); skyRef.addColorStop(1,'rgba(8,16,30,0)');
 ctx.fillStyle=skyRef; ctx.fillRect(-VW,waterTop,VW*3,refH);
 // inverted forest treeline silhouette softly mirrored in water
 const rTile=extRidgeTile(1,116,band),s1=camX*.30;
 ctx.save(); ctx.translate(0,waterTop+refH*.90); ctx.scale(1,-1); ctx.globalAlpha=.32;
 for(let k=Math.floor(s1/rTile.width)-1;k*rTile.width-s1<VW;k++)
  ctx.drawImage(rTile,k*rTile.width-s1,0,rTile.width,refH*.90);
 ctx.restore();
 // soft feathered dark reflection silhouettes under party figures (organic, no barcode stripes!)
 if(EXP&&!PORTRAIT){
  const cnt=EXP.combat?EXP.combat.heroes.length:partyHeroes().length;
  for(let i=0;i<cnt;i++){
   const px=(EXP.combat?heroPos(i).x:partyPos(i).x)+(rm?0:Math.sin(t*1.6+i*1.7)*2.2);
   ctx.save(); ctx.translate(px,waterTop+refH*.36); ctx.scale(1,1.65);
   const sg=ctx.createRadialGradient(0,0,2,0,0,28);
   sg.addColorStop(0,'rgba(2,5,11,.46)'); sg.addColorStop(.55,'rgba(2,5,11,.20)'); sg.addColorStop(1,'rgba(2,5,11,0)');
   ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,28,0,6.283); ctx.fill();
   ctx.restore();
  }
 }
 // shimmering moon & warm lantern liquid-light reflections
 ctx.save(); ctx.globalCompositeOperation='screen';
 // soft moon column
 const mCol=ctx.createRadialGradient(moon.mx,waterTop+refH*.22,4,moon.mx,waterTop+refH*.38,moon.mr*2.8);
 mCol.addColorStop(0,'rgba(216,238,255,.32)'); mCol.addColorStop(.45,'rgba(148,192,238,.12)'); mCol.addColorStop(1,'rgba(110,160,215,0)');
 ctx.fillStyle=mCol; ctx.fillRect(moon.mx-moon.mr*3,waterTop,moon.mr*6,refH*1.3);
 for(let i=0;i<5;i++){
  const ry=waterTop+5+i*11,rw=Math.max(10,moon.mr*1.3-i*3.2)+Math.sin((rm?0:t*1.5)+i*2.1)*5;
  const rx=moon.mx+Math.sin((rm?0:t*1.1)+i*1.9)*5;
  const wg2=ctx.createLinearGradient(rx-rw,ry,rx+rw,ry);
  wg2.addColorStop(0,'rgba(216,238,255,0)'); wg2.addColorStop(.5,`rgba(222,242,255,${.26-i*.04})`); wg2.addColorStop(1,'rgba(216,238,255,0)');
  ctx.strokeStyle=wg2; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(rx-rw,ry); ctx.lineTo(rx+rw,ry); ctx.stroke();
 }
 // soft liquid-gold lantern / milestone / campfire reflections
 for(const lt of lights){
  const sway=rm?0:Math.sin(t*1.9+lt.x*.018)*2.5;
  ctx.save(); ctx.translate(lt.x+sway,waterTop+refH*.26); ctx.scale(1.15,.82);
  const lg=ctx.createRadialGradient(0,0,4,0,0,lt.r*1.15);
  lg.addColorStop(0,`rgba(${lt.col},${Math.min(.68,lt.a*1.15)})`);
  lg.addColorStop(.46,`rgba(${lt.col},${lt.a*.36})`); lg.addColorStop(1,`rgba(${lt.col},0)`);
  ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(0,0,lt.r*1.15,0,6.283); ctx.fill();
  ctx.restore();
  // delicate tapered horizontal shimmer threads (feathered at ends, never hard rectangles)
  for(let j=0;j<4;j++){
   const ry=waterTop+5+j*11,hw=Math.max(12,lt.r*.52-j*8)+Math.sin((rm?0:t*2.4)+j*2.3+lt.x*.02)*6;
   const rx=lt.x+Math.sin((rm?0:t*1.6)+j*1.7)*4;
   const sg=ctx.createLinearGradient(rx-hw,ry,rx+hw,ry);
   sg.addColorStop(0,`rgba(${lt.col},0)`);
   sg.addColorStop(.5,`rgba(${lt.col},${lt.a*(.58-j*.11)})`);
   sg.addColorStop(1,`rgba(${lt.col},0)`);
   ctx.strokeStyle=sg; ctx.lineWidth=1.7;
   ctx.beginPath(); ctx.moveTo(rx-hw,ry); ctx.lineTo(rx+hw,ry); ctx.stroke();
  }
 }
 // crimson reflection wash when Signal Flare fires
 if((s.flareT||0)>0){
  const fp=clamp(1-s.flareT/1.35,0,1),fi=Math.sin(fp*Math.PI);
  const fg=ctx.createLinearGradient(0,waterTop,0,botY);
  fg.addColorStop(0,`rgba(255,120,74,${.56*fi})`); fg.addColorStop(1,'rgba(220,50,36,0)');
  ctx.fillStyle=fg; ctx.fillRect(-VW,waterTop,VW*3,botY-waterTop);
 }
 ctx.restore();
 // thin crystalline ice shelf along the top shoreline + subtle horizontal water ripples
 ctx.strokeStyle='rgba(212,236,255,.32)'; ctx.lineWidth=1.5;
 ctx.beginPath(); ctx.moveTo(-VW,waterTop+1); ctx.lineTo(VW*3,waterTop+1); ctx.stroke();
 const rStep=145,k0=Math.floor((camX-rStep)/rStep),k1=Math.ceil((camX+VW+rStep)/rStep);
 ctx.strokeStyle='rgba(190,224,252,.13)'; ctx.lineWidth=1.0;
 for(let k=k0;k<=k1;k++){
  const rx=k*rStep-camX+extHash(k*11.3)*85+(rm?0:Math.sin(t*1.3+k)*3.5);
  const ry=waterTop+8+extHash(k*5.7)*Math.max(20,Math.min(95,botY-waterTop-14));
  const rw=26+extHash(k*17.1)*44;
  ctx.beginPath(); ctx.moveTo(rx,ry); ctx.lineTo(rx+rw,ry); ctx.stroke();
 }
 ctx.restore();
}

/* Main Kingdom Two Crowns horizontal background pass (called from drawBG when isExterior()). */
function drawExteriorBG(ctx,t,dt){
 const s=scene(),camX=s.camX||0,horY=extHorY();
 const band=Math.min(2,Math.floor(((EXP&&EXP.depth)||0)/4));
 const moon=extDrawSky(ctx,t,camX,band,horY);
 extDrawMountains(ctx,t,camX,band,horY);
 extDrawRidgesAndShafts(ctx,camX,band,horY);
 extDrawMidForest(ctx,camX,band);
 extDrawRoadside(ctx,s,camX);
 extDrawRoad(ctx,s,camX);
 extDrawFrozenStream(ctx,t,s,camX,moon,extSceneLights(s),band);
 extCampAtmosphere(ctx,t,s,dt);
 const blurA=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0));
 if(blurA>0){ ctx.fillStyle=`rgba(6,12,22,${.28*blurA})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 if(s.bgDip>0){ ctx.fillStyle=`rgba(2,4,8,${clamp(s.bgDip,0,.4)})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgEdgeVignette(ctx);
 // stronger diagonal blizzard flakes in deeper bands
 bgSnow(s,dt);
 if(band>=1&&!reducedMotion()&&fxRandom()<(band===2?.85:.35)*dt*60&&s.particles.length<440&&(s.frameMs||16)<26){
  s.particles.push({x:s.focusX+FR(-VW*.4,VW*.65),y:-8,vx:FR(band===2?-125:-55,band===2?-55:-18),
   vy:FR(band===2?78:42,band===2?148:88),life:FR(2.2,4.6),max:4.6,col:'232,242,255',size:FR(1.0,2.8),grav:0,snow:true});
 }
}

/* Foreground pass drawn IN FRONT OF heroes: organic parallax trunks, reeds, spindrift, flare. */
function drawExteriorForeground(ctx,t,dt){
 const s=scene(),rm=reducedMotion(),camX=s.camX||0,walkA=clamp(s.walking||0,0,1);
 const band=Math.min(2,Math.floor(((EXP&&EXP.depth)||0)/4));
 const sway=rm?0:Math.sin(t*.85)*3,bough=extBoughSprite(),bs=PORTRAIT?.58:1;
 const topY=L.stageTop-84;
 ctx.save();
 // subtle upper corner overhanging spruce boughs
 ctx.fillStyle='#040810';
 ctx.fillRect(-20,topY-120,bough.width*bs+20,126);
 ctx.fillRect(VW-bough.width*bs,topY-120,bough.width*bs+20,126);
 ctx.drawImage(bough,-6+sway,topY+4,bough.width*bs,bough.height*bs);
 ctx.save(); ctx.translate(VW+6-sway,topY+4); ctx.scale(-1,1);
 ctx.drawImage(bough,0,0,bough.width*bs,bough.height*bs); ctx.restore();
 // fast horizontal organic foreground pine trunk silhouettes (1.38x camX) while marching
 // only on a real road leg: walking up to a roadside find or a crossroads object is a short step, not a march past the trees
 // Only trunks that stand BETWEEN the two places: off-screen right when the leg starts, off-screen left when it ends,
 // so they slide in from ahead and out behind, and never pop in on departure or vanish on arrival.
 const tr=s.transit;
 if(walkA>.02&&tr&&tr.cam0!=null){
  const fScroll=camX*1.38,period=PORTRAIT?740:960;
  const wMin=tr.cam0*1.38+VW+130,wMax=(tr.cam0+(tr.dist||0))*1.38-130;
  const k0=Math.floor((fScroll-140)/period),k1=Math.ceil((fScroll+VW+140)/period);
  for(let k=k0;k<=k1;k++){
   const wx=k*period+extHash(k*13.7)*220,tx=wx-fScroll;
   if(wx<wMin||wx>wMax||tx<-120||tx>VW+120)continue;
   const tw=clamp((PORTRAIT?24:40)+extHash(k*7.3)*22,22,62);
   const lean=(extHash(k*5.1)-.5)*28;
   ctx.globalAlpha=walkA*.56;
   ctx.fillStyle='#04070e';
   ctx.beginPath();
   ctx.moveTo(tx-tw*.62,VH+200); ctx.lineTo(tx-tw*.36+lean,-220);
   ctx.lineTo(tx+tw*.36+lean,-220); ctx.lineTo(tx+tw*.62,VH+200); ctx.closePath(); ctx.fill();
   for(let b=0;b<3;b++){
    const by=L.stageTop+90+b*135+extHash(k*9+b)*45,side=(k+b)%2===0?-1:1;
    const bx=tx+lean*(1-by/VH),bl=28+extHash(k*17+b)*32;
    ctx.beginPath(); ctx.moveTo(bx,by-9); ctx.lineTo(bx+side*bl,by-22);
    ctx.lineTo(bx+side*(bl*.72),by-4); ctx.lineTo(bx,by+10); ctx.closePath(); ctx.fill();
   }
  }
 }
 // low foreground frosted reed silhouettes along the bottom stream bank (1.24x camX)
 if(!PORTRAIT&&FLOOR+44<VH){
  const rScroll=camX*1.24,rStep=165;
  const i0=Math.floor((rScroll-100)/rStep),i1=Math.ceil((rScroll+VW+100)/rStep);
  ctx.globalAlpha=.86; ctx.strokeStyle='#050912'; ctx.lineWidth=2.3; ctx.lineCap='round';
  for(let i=i0;i<=i1;i++){
   if(extHash(i*19.1)<.46)continue;
   const bx=i*rStep-rScroll+extHash(i*7.7)*80,by=VH+8;
   for(let b=-2;b<=2;b++){
    const bh=26+extHash(i*11+b*3)*34,lean=b*8+(rm?0:Math.sin(t*1.4+i+b)*3);
    ctx.beginPath(); ctx.moveTo(bx+b*5,by); ctx.quadraticCurveTo(bx+b*6+lean*.5,by-bh*.55,bx+b*5+lean,by-bh); ctx.stroke();
   }
  }
 }
 ctx.restore();
 // ground-skimming spindrift snow gusts (intensifies in band 2 storm)
 if(!rm){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const gusts=band===2?5:3;
  for(let i=0;i<gusts;i++){
   const fx=extWrap(i*370-t*(56+band*38+i*20+walkA*90)-camX*1.12,VW+520)-260;
   ctx.save(); ctx.translate(fx,FLOOR+1+i*10); ctx.scale(1,.13);
   const sg=ctx.createRadialGradient(0,0,6,0,0,215);
   sg.addColorStop(0,`rgba(214,234,254,${band===2?.16:.11})`); sg.addColorStop(1,'rgba(210,232,252,0)');
   ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,215,0,6.283); ctx.fill(); ctx.restore();
  }
  ctx.restore();
 }
 if((s.flareT||0)>0)extDrawFlare(ctx,s,dt);
}

function extDrawFlare(ctx,s,dt){
 s.flareT=Math.max(0,s.flareT-dt);
 const p=clamp(1-s.flareT/1.35,0,1),lp=partyPos(0),inten=Math.sin(p*Math.PI);
 const fx=lp.x+(VW*.62-lp.x)*p,fy=FLOOR-L.sprite*.7-(FLOOR-L.stageTop-40)*Math.pow(p,.78);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const skyG=ctx.createRadialGradient(fx,fy,8,fx,fy,Math.max(VW,VH)*.55);
 skyG.addColorStop(0,`rgba(255,220,160,${.75*inten})`);
 skyG.addColorStop(.28,`rgba(255,96,64,${.38*inten})`); skyG.addColorStop(1,'rgba(220,48,36,0)');
 ctx.fillStyle=skyG; ctx.fillRect(-VW,-240,VW*3,VH+480);
 ctx.strokeStyle=`rgba(255,165,110,${.6*inten})`; ctx.lineWidth=3;
 ctx.beginPath(); ctx.moveTo(lp.x,FLOOR-L.sprite*.6); ctx.quadraticCurveTo((lp.x+fx)/2,fy+60,fx,fy); ctx.stroke();
 ctx.fillStyle='#fff6dc'; ctx.beginPath(); ctx.arc(fx,fy,6+inten*5,0,6.283); ctx.fill();
 ctx.restore();
}
