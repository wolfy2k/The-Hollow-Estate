/* The Hollow Estate — Ještěd · js/scene-exterior-road.js
   Exterior roadside walls, packed winter road, tracks and mirror-water stream reflections.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
 extDrawRoadTerrace(ctx,camX);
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
 extDrawRoadTracks(ctx,camX);
 extPartyTrail(ctx,camX);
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
/* Portrait upper ridge terrace under EFLOOR so signpost and props stand on solid snow. */
function extDrawRoadTerrace(ctx,camX){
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
}
/** Boot prints the party left behind: every hero has his own line of alternating prints, locked to the ground (so they
    scroll with the road), starting at his feet and fading with distance. Behind the lead hero there is one line, behind the
    next two, and so on: the trail gets denser the more heroes have passed. Cosmetic: jitter is `extHash`, never RNG. */
function extPartyTrail(ctx,camX){
 const n=Math.max(1,(EXP&&EXP.party?EXP.party.length:4)),stride=52,reach=Math.max(240,VW*.5);
 for(let i=n-1;i>=0;i--){ // rear heroes first so the front ones' prints sit on top
  const start=(EXP&&EXP.combat?heroPos(i):partyPos(i)).x-L.spacing*.3;
  const k0=Math.floor((camX+start-reach)/stride),k1=Math.ceil((camX+start)/stride);
  for(let k=k0;k<=k1;k++){
   const x=k*stride+i*9+(extHash(k*3.7+i)-.5)*8-camX,d=start-x;
   if(d<0||d>reach)continue;
   const a=.8*(1-d/reach),y=FLOOR+1+i*2.6+((k+i)%2?2.2:-2.2)+(extHash(k*5.1+i)-.5)*2;
   extPrint(ctx,x,y,1.3,`rgba(205,225,247,${a*.2})`,`rgba(4,8,16,${a*.4})`); } }
}
/* Packed snow patches, boot footprints, stones and wheel ruts along the road. */
function extDrawRoadTracks(ctx,camX){
 // ground-locked packed snow patches, boot tracks, pebbles & frost glints (exact 1.0x camX)
 const tile=132,k0=Math.floor((camX-tile)/tile),k1=Math.ceil((camX+VW+tile)/tile);
 for(let k=k0;k<=k1;k++){
  const x=k*tile-camX,h1=extHash(k*19.3),h2=extHash(k*7.9);
  ctx.fillStyle='rgba(188,218,248,.11)';
  ctx.beginPath(); ctx.ellipse(x+40+h1*46,FLOOR+3+(h2-.5)*9,26+h1*22,3.4,0,0,6.283); ctx.fill();
  ctx.fillStyle='rgba(5,9,16,.38)';
  ctx.beginPath(); ctx.ellipse(x+16+h2*70,FLOOR+11,18+h1*18,2.5,0,0,6.283); ctx.fill();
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
 extDrawStreamReflections(ctx,t,s,moon,lights,waterTop,botY,refH,rm);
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
/* Party silhouettes, moon column, liquid-gold light reflections and flare wash. */
function extDrawStreamReflections(ctx,t,s,moon,lights,waterTop,botY,refH,rm){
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
}
