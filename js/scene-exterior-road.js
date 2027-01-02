/* The Hollow Estate · js/scene-exterior-road.js
   Exterior roadside walls, stone distance mileposts, cobbled winter road, tracks,
   undulating rocky snow-cornice shoreline, and mirror-water stream reflections.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
/** Carved Bohemian stone distance milepost beside the road, etched with the stretch Roman numeral. */
function extDrawMilepost(ctx,x,y,k,num){
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); sheetLay(ctx,'milepost|'+num,-20,-50,44,60,g=>milepostArt(g,num)); ctx.restore(); }
function milepostArt(ctx,num){
 ctx.fillStyle='rgba(3,6,12,.52)'; ctx.beginPath(); ctx.ellipse(2,2,20,5.5,0,0,6.283); ctx.fill();
 const mg=ctx.createLinearGradient(-12,-46,13,2); mg.addColorStop(0,'#637b96'); mg.addColorStop(.55,'#314359');
 mg.addColorStop(1,'#141e2c');
 ctx.fillStyle=mg; ctx.strokeStyle='#050811'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(-12,1); ctx.lineTo(-10,-34); ctx.quadraticCurveTo(0,-48,10,-34);
 ctx.lineTo(12,1); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(10,15,24,.72)'; ctx.beginPath(); ctx.roundRect(-7,-29,14,16,3); ctx.fill();
 ctx.fillStyle='rgba(220,234,248,.82)'; ctx.font='700 9.5px Cinzel,serif'; ctx.textAlign='center';
 ctx.fillText(EXT_ROMAN[(Math.max(1,num)-1)%EXT_ROMAN.length],0,-17.5);
 ctx.fillStyle='rgba(222,239,255,.88)'; ctx.beginPath(); ctx.moveTo(-11,-33);
 ctx.quadraticCurveTo(0,-49,11,-33); ctx.quadraticCurveTo(0,-38,-11,-33); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(208,228,248,.74)'; ctx.beginPath(); ctx.ellipse(0,1,16,4.2,0,Math.PI,0); ctx.fill();
}
/** Is a signpost board pointed at, so that the road lights up ahead? */
function extRoadLit(s){ return !!EXP&&!EXP.combat&&!EXP.roadLeg&&!s.transit&&s.walking<.3&&s.hoverDoor!=null; }
/* Layer 5: Near roadside stone walls, estate iron railings, boulders, mileposts & hover trail highlight. */
function extDrawRoadside(ctx,s,camX){
 const walls=extRoadWallCache(),depth=(EXP&&EXP.depth)||0,pool=depth>=10?walls.length:walls.length-1;
 const scroll=camX*.88,step=PORTRAIT?260:320;
 const i0=Math.floor((scroll-220)/step),i1=Math.ceil((scroll+VW+220)/step);
 const baseY=FLOOR-pathUp()-5,k=PORTRAIT?.72:(SHORT?.76:1);
 for(let i=i0;i<=i1;i++){
  const h1=extHash(i*31.7+5.3),h2=extHash(i*13.1+9.7);
  const x=i*step-scroll+(h2-.5)*90;
  if(x<-220||x>VW+220)continue;
  if(h1<.16){ extDrawMilepost(ctx,x,baseY+2,k,Math.max(1,Math.floor(depth/5)+1)); continue; }
  if(h1<.44)continue;
  const idx=depth>=14&&h2>.62?3:Math.floor(h2*pool);
  const spr=walls[idx],w=spr.width/WALL_PX*k,h=spr.height/WALL_PX*k;
  ctx.drawImage(spr,x-w/2,baseY-h*.86,w,h);
 }
 if(extRoadLit(s)){
  const rm=EXP.map&&EXP.map.rooms&&EXP.map.rooms[EXP.room];
  const hasObj=extRoomHasObj(rm);
  const postX=(PORTRAIT?VW*(hasObj?.22:.30):VW*(hasObj?.59:.68))+(s.doorOff||0);
  const by=EFLOOR+4;
  ctx.save(); ctx.globalCompositeOperation='screen';
  const hg=ctx.createLinearGradient(postX,by,VW+40,by);
  hg.addColorStop(0,'rgba(255,214,122,.28)'); hg.addColorStop(.55,'rgba(255,196,96,.12)'); hg.addColorStop(1,'rgba(255,180,76,0)');
  ctx.fillStyle=hg; ctx.fillRect(postX,by-14,VW-postX+40,26);
  ctx.restore();
 }
}
const RAMP_POOL='0:255,206,118:1 .48:255,172,78:.395 1:255,152,60:0';
/* Layer 6: Ground-locked snowy mountain road (1.0x camX) with inked snowbank, cobbles, boot tracks & lantern bounce. */
function extDrawRoad(ctx,s,camX){
 if(PORTRAIT)strip(ctx,'terrace',''+EFLOOR,camX,EFLOOR-44,126,extPaintTerrace); // at walking speed, like all that stands on it
 strip(ctx,'road',''+FLOOR,camX,FLOOR-64,90,extPaintRoad);
 extPartyTrail(ctx,camX);
 if(!STILL.inside)return extRoadPool(ctx);
 // kept: nothing lies above the bank that the light could brighten there. It falls on the road, and on what stands before it (atop)
 const bank=x=>FLOOR-pathUp()-7-extBankH(x+camX);
 for(const [end,mode] of /** @type {[number,GlobalCompositeOperation][]} */([[VH,'screen'],[-VH,'source-atop']])){ ctx.save();
  ctx.beginPath(); ctx.moveTo(-40,end); groundLine(ctx,VW,bank,false); ctx.lineTo(VW+40,end); ctx.closePath(); ctx.clip();
  extRoadPool(ctx,mode); ctx.restore(); }
}
/** The pool of the party's lantern on the road. While the road is kept, it is laid live over the land behind it too. */
function extRoadPool(ctx,mode=/** @type {GlobalCompositeOperation} */('screen')){
 const torchF=clamp((EXP?EXP.torch:100)/100,0,1); ctx.save(); ctx.globalCompositeOperation=mode;
 softGlow(ctx,RAMP_POOL,extSteppedBack()?VW*.5:partyPos(0).x+16,FLOOR+5,VW*.44,VW*.0748,.38*(.26+.74*torchF));
 ctx.restore();
}
/** Height of the snowbank behind the road at world px wx. */
function extBankH(wx){ return 6.5+Math.sin(wx*.013)*5.8+Math.sin(wx*.037)*2.8+Math.cos(wx*.071)*1.4; }
/** A line along the ground from 0 to W px, a point every 20 px: y(x). */
function groundLine(g,W,y,fresh=true){ if(fresh)g.beginPath();
 for(let x=-40;x<=W+40;x+=20)x===-40&&fresh?g.moveTo(x,y(x)):g.lineTo(x,y(x)); }
/** The road, seen by a camera at cam, 0 to W px across: bank, trodden snow, stones and ruts. */
function extPaintRoad(g,cam,W){
 const far=FLOOR-pathUp(),bankY=far-7,top=dy=>x=>bankY-extBankH(x+cam)+dy;
 const bkG=g.createLinearGradient(0,bankY-18,0,far+8);
 bkG.addColorStop(0,'#547496'); bkG.addColorStop(.38,'#283e58'); bkG.addColorStop(1,'#121f30');
 g.fillStyle=bkG; g.beginPath(); g.moveTo(-40,FLOOR+26); groundLine(g,W,top(0),false); g.lineTo(W+40,FLOOR+26); g.closePath(); g.fill();
 g.strokeStyle='rgba(5,9,17,.76)'; g.lineWidth=2.2; groundLine(g,W,top(-1)); g.stroke();
 g.strokeStyle='rgba(220,238,255,.54)'; g.lineWidth=2.4; groundLine(g,W,top(1.2)); g.stroke();
 extPaintPath(g,cam,W,FLOOR,FLOOR+26);
}
/** The surface of the road for figures standing on the line y, down to y=bot: a trodden bed between a lit far edge and the near bank,
 *  with what lies on it. */
function extPaintPath(g,cam,W,y,bot){
 const far=y-pathUp(),edge=dy=>x=>far+Math.sin((x+cam)*.017)*1.7+Math.sin((x+cam)*.043)*.9+dy;
 const rdG=g.createLinearGradient(0,far,0,y+26);
 rdG.addColorStop(0,'#2b3d55'); rdG.addColorStop(.22,'#40546d'); rdG.addColorStop(.62,'#2c3d53'); rdG.addColorStop(1,'#0f1a29');
 g.fillStyle=rdG; g.beginPath(); g.moveTo(-40,bot); groundLine(g,W,edge(0),false); g.lineTo(W+40,bot); g.closePath(); g.fill();
 g.strokeStyle='rgba(5,9,17,.6)'; g.lineWidth=2.2; groundLine(g,W,edge(0)); g.stroke();
 g.strokeStyle='rgba(206,228,250,.3)'; g.lineWidth=1.2; groundLine(g,W,edge(1.8)); g.stroke();
 extDrawRoadTracks(g,cam,W,y);
}
/* Portrait upper ridge terrace: the road goes on up there under the foes' feet (EFLOOR); signposts and finds stand on its far edge. */
function extPaintTerrace(g,cam,W){
 const ty=EFLOOR+38,y0=EFLOOR-pathUp()-9,tg=g.createLinearGradient(0,y0-6,0,ty+44);
 const top=x=>y0+Math.sin((x+cam)*.020)*4+Math.sin((x+cam)*.052)*2;
 tg.addColorStop(0,'#2e4662'); tg.addColorStop(.32,'#1b2e46');
 tg.addColorStop(.78,'#0f1b2c'); tg.addColorStop(1,'rgba(10,18,30,0)');
 g.fillStyle=tg; g.beginPath(); g.moveTo(-40,ty+44); groundLine(g,W,top,false); g.lineTo(W+40,ty+44); g.closePath(); g.fill();
 g.strokeStyle='rgba(206,230,252,.44)'; g.lineWidth=2.2; groundLine(g,W,top); g.stroke();
 const near=EFLOOR+pathDn()+4,lip=x=>near+Math.sin((x+cam)*.023+2)*2+Math.sin((x+cam)*.061)*1.1;
 g.save(); g.beginPath(); g.moveTo(-40,y0-10); g.lineTo(W+40,y0-10);
 for(let x=W+40;x>=-40;x-=20)g.lineTo(x,lip(x)); g.closePath(); g.clip();
 extPaintPath(g,cam,W,EFLOOR,near+6); g.restore();
 g.strokeStyle='rgba(212,232,252,.5)'; g.lineWidth=2.4; groundLine(g,W,lip); g.stroke(); // the snow heaped along its near side
}
/** Did the party step back for a fight? Only on a lying screen: an upright phone fights where it walks, on the very same picture. */
function extSteppedBack(){ return !PORTRAIT&&!!(EXP&&EXP.combat); }
/** Boot prints the party left behind: locked to the ground, fading with distance. */
function extPartyTrail(ctx,camX){
 const n=Math.max(1,(EXP&&EXP.party?EXP.party.length:4)),stride=52,reach=Math.max(240,VW*.5);
 for(let i=n-1;i>=0;i--){
  const start=(extSteppedBack()?heroPos(i):partyPos(i)).x-L.spacing*.3;
  const k0=Math.floor((camX+start-reach)/stride),k1=Math.ceil((camX+start)/stride);
  for(let k=k0;k<=k1;k++){
   const x=k*stride+i*9+(extHash(k*3.7+i)-.5)*8-camX,d=start-x;
   if(d<0||d>reach)continue;
   const a=.8*(1-d/reach),y=FLOOR-6+i*2.6+((k+i)%2?2.2:-2.2)+(extHash(k*5.1+i)-.5)*2;
   if(STILL.inside)extPrint(ctx,x,y,1.3,`rgba(205,225,247,${a*.22})`,`rgba(4,8,16,${a*.44})`);
   else{ const o=ctx.globalAlpha; ctx.globalAlpha=o*a*.44; sheetDraw(ctx,extPrintSprite(),x-14,y-7,28,14); ctx.globalAlpha=o; } } }
}
/** One boot print, baked as strong as it can be. */
function extPrintSprite(){ return sheetPic('print',28*CAMP_PX,14*CAMP_PX,g=>{ g.scale(CAMP_PX,CAMP_PX);
 extPrint(g,14,7,1.3,'rgba(205,225,247,.5)','rgb(4,8,16)'); }); }
/* Embedded weathered road flagstones, snow drifts, roadside stones and wheel ruts along the road. */
function extDrawRoadTracks(ctx,camX,W,y0){ const far=y0-pathUp(),deep=pathUp()+10;
 const tile=116,k0=Math.floor((camX-tile)/tile),k1=Math.ceil((camX+W+tile)/tile);
 for(let k=k0;k<=k1;k++){
  const x=k*tile-camX,h1=extHash(k*19.3),h2=extHash(k*7.9),h3=extHash(k*29.1);
  ctx.fillStyle='rgba(196,222,250,.13)';
  ctx.beginPath(); ctx.ellipse(x+38+h1*44,y0-3+(h2-.5)*14,24+h1*22,3.6,0,0,6.283); ctx.fill();
  ctx.fillStyle='rgba(5,9,16,.42)';
  ctx.beginPath(); ctx.ellipse(x+16+h2*66,y0+8,18+h1*18,2.6,0,0,6.283); ctx.fill();
  for(let c=0;c<5;c++){ // flagstones over the whole breadth, bigger the nearer
   const u=(c*2%5+.3+extHash(k*17+c)*.5)/5,z=.7+.5*u,cx=x+8+c*23+extHash(k*11+c)*14,cy=far+4+u*deep;
   const cw=(11+extHash(k*5+c)*9)*z,ch=(3.2+extHash(k*3+c)*1.8)*z;
   ctx.fillStyle=c%2?'#54687f':'#43566c'; ctx.strokeStyle='rgba(5,8,15,.6)'; ctx.lineWidth=1.2;
   ctx.beginPath(); ctx.roundRect(cx-cw/2,cy-ch/2,cw,ch,1.6); ctx.fill(); ctx.stroke();
   ctx.fillStyle='rgba(216,234,252,.24)'; ctx.fillRect(cx-cw*.32,cy-ch*.36,cw*.64,1);
  }
  if(h1>.42){
   const sx=x+h3*tile,sy=far+1;
   ctx.fillStyle='#3f546e'; ctx.strokeStyle='#050811'; ctx.lineWidth=1.5;
   ctx.beginPath(); ctx.ellipse(sx,sy,8+h1*6,4.8,0,Math.PI,0); ctx.closePath(); ctx.fill(); ctx.stroke();
   ctx.fillStyle='rgba(220,238,255,.76)'; ctx.beginPath(); ctx.ellipse(sx,sy-1.8,5.5+h1*3.5,2.4,0,Math.PI,0); ctx.fill();
  }
 }
 for(const ry of [far+pathUp()*.42,y0+8]){ const rut=dy=>x=>ry+Math.sin((x+camX)*.014)*1.9+Math.cos((x+camX)*.033)*.8+dy;
  ctx.strokeStyle='rgba(5,9,16,.5)'; ctx.lineWidth=2.6; groundLine(ctx,W,rut(0)); ctx.stroke();
  ctx.strokeStyle='rgba(198,226,252,.14)'; ctx.lineWidth=1.1; groundLine(ctx,W,rut(1.8)); ctx.stroke();
 }
}
/** Undulating shoreline height at screen x: breaks up the straight road-to-stream shelf into natural snow coves. */
function extShoreY(wx,base){ return base+Math.sin(wx*.011)*3.6+Math.sin(wx*.029+1.3)*2.2+Math.cos(wx*.067)*1.1; }
/** The stream below the road: top of its bank, of the water, bottom, height of what it mirrors. Null where the screen ends above it. */
function extStream(){ const bankTop=FLOOR+16,waterTop=FLOOR+27,botY=VH+54; if(waterTop>=VH+20)return null;
 return {bankTop,waterTop,botY,refH:Math.min(130,Math.max(48,botY-waterTop))}; }
const EXT_WATER_RIDGE=116; // height of the wood mirrored in the stream
/* Layer 7: the winter stream. Its dark water with the sky and the woods mirrored in it. */
function extDrawWater(ctx,camX,band){ const S=extStream(); if(!S)return; const {bankTop,waterTop,botY,refH}=S;
 const wg=ctx.createLinearGradient(0,waterTop-4,0,botY);
 wg.addColorStop(0,band===1?'#0e2438':'#102036');
 wg.addColorStop(.36,'#0b1628'); wg.addColorStop(.78,'#060d19'); wg.addColorStop(1,'#03070f');
 ctx.fillStyle=wg; ctx.fillRect(-VW,bankTop,VW*3,botY-bankTop);
 const skyRef=ctx.createLinearGradient(0,waterTop,0,waterTop+refH);
 skyRef.addColorStop(0,band===0?'rgba(166,136,144,.22)':band===1?'rgba(74,176,178,.24)':'rgba(72,106,148,.16)');
 skyRef.addColorStop(.55,'rgba(36,64,102,.08)'); skyRef.addColorStop(1,'rgba(8,16,30,0)');
 ctx.fillStyle=skyRef; ctx.fillRect(-VW,waterTop-6,VW*3,refH+6);
 const rTile=extRidgeTile(1,EXT_WATER_RIDGE,band),s1=camX*.30;
 ctx.save(); ctx.translate(0,waterTop+refH*.90); ctx.scale(1,-1); ctx.globalAlpha=.32;
 extRidgeRow(ctx,rTile,s1,0,refH*.90); ctx.restore();
}
/** What moves on the water: reflections of the moon and the lamps, ripples. dim: of bgLayers. */
function extStreamLive(ctx,t,s,camX,moon,lights,dim){ const S=extStream(); if(!S)return; const {waterTop,botY,refH}=S,rm=reducedMotion();
 ctx.save(); ctx.beginPath(); ctx.rect(-40,waterTop-6,VW+80,botY-waterTop+6); ctx.clip();
 extDrawStreamReflections(ctx,t,s,moon,lights,waterTop,botY,refH,rm,dim);
 const rStep=145,k0=Math.floor((camX-rStep)/rStep),k1=Math.ceil((camX+VW+rStep)/rStep);
 for(let k=k0;k<=k1;k++){
  const rx=k*rStep-camX+extHash(k*11.3)*85+(rm?0:Math.sin(t*1.3+k)*3.5);
  const ry=waterTop+10+extHash(k*5.7)*Math.max(20,Math.min(92,botY-waterTop-14)),rw=24+extHash(k*17.1)*44;
  ctx.fillStyle='rgba(190,224,252,.14)'; ctx.fillRect(rx,ry-.5,rw,1); }
 for(let k=k0;k<=k1;k++)if(extHash(k*23.3)>.58){ // a kind at a time: the GPU takes equals together
   const rx=k*rStep-camX+extHash(k*11.3)*85+(rm?0:Math.sin(t*1.3+k)*3.5);
   softGlow(ctx,RAMP_FLAKE,rx+18,waterTop+7+extHash(k*9.1)*12,14+extHash(k*4.3)*12,2.6,.16);
 }
 ctx.restore();
}
const RAMP_FLAKE='0:182,216,246:1 .8:182,216,246:1 1:182,216,246:0';
/** The road's own sprites, made ready ahead: the tower's beam, a boot print, the stream's ice here and in the next region. */
function extSceneryAhead(){ extBeamSprite(); extPrintSprite(); const d=EXP.depth||0;
 for(const n of [d,d+1])extIceTile(Math.min(2,Math.floor(n/4))); }
/** Ice along the bank, then the bank itself: they lie over everything the water mirrors. */
function extDrawShore(ctx,camX,band){ const S=extStream(); if(!S)return; const {bankTop,waterTop}=S;
 const ice=extIceTile(band),iw=ice.width/CAMP_PX,ih=ice.height/CAMP_PX;
 for(let x=-24-extWrap(camX-24,iw);x<VW+24;x+=iw)ctx.drawImage(ice,x,waterTop-9,iw,ih);
 strip(ctx,'bank',''+FLOOR,camX,bankTop-12,46,(g,cam,W)=>extPaintBank(g,cam,W,bankTop,waterTop));
}
/** The stream's ice, baked, 1160 px wide and seamless: a shelf grown out from the bank with frozen cracks and blown snow on it,
 *  its broken edge thick and bright over the black water, floes adrift further out, dead reeds standing in it. */
function extIceTile(band){ const W=1160;
 return campBake('ice|'+band,W,126,function*(g){ // in steps: it is as long as three screens
 const edge=x=>40+13*Math.sin(x/W*6.283*3)+9*Math.sin(x/W*6.283*7+1)+4*(extHash((Math.round(x/29)+40)%40)-.5);
  const wrap=f=>{ for(const o of [-W,0,W]){ g.save(); g.translate(o,0); f(); g.restore(); } };
  const slab=(p,a)=>{ intPoly(g,p.map(([x,y])=>[x,y+3.6])); g.fillStyle=`rgba(10,24,42,${a})`; g.fill();
   intPoly(g,p.map(([x,y])=>[x,y+2])); g.fillStyle=`rgba(126,166,200,${a*.75})`; g.fill(); // thickness
   intPoly(g,p); const f=g.createLinearGradient(0,0,0,100); f.addColorStop(0,`rgba(178,204,226,${a*.72})`);
    f.addColorStop(.5,`rgba(98,134,170,${a*.6})`); f.addColorStop(1,`rgba(64,98,136,${a*.5})`); g.fillStyle=f; g.fill();
   g.strokeStyle=`rgba(226,242,255,${a*.7})`; g.lineWidth=1; g.stroke(); };
  const shelf=[[-29,-4]]; for(let x=-29;x<=W+29;x+=29)shelf.push([x,edge(x)*.86]); shelf.push([W+29,-4]); slab(shelf,.66);
  g.save(); intPoly(g,shelf); g.clip(); for(let i=0;i<30;i++)wrap(()=>oilDab(g,extHash(i*2.3)*W,extHash(i*4.1)*44,30+extHash(i)*70,
   3+extHash(i*3)*5,i%3?'226,238,250':'16,34,58',i%3?.42:.5)); yield; // blown snow, black ice
  for(let i=0;i<22;i++)wrap(()=>{ let x=extHash(i*3.7)*W,y=4+extHash(i*5.9)*30,a=(extHash(i*7.3)-.5)*1.2+(i%2?3.14:0);
   g.strokeStyle='rgba(232,244,255,.5)'; g.lineWidth=.6+extHash(i)*.8; g.beginPath(); g.moveTo(x,y); // cracks
   for(let k=0;k<6;k++){ const l=10+extHash(i*11+k)*20; x+=Math.cos(a)*l; y+=Math.sin(a)*l*.36; g.lineTo(x,y);
    if(extHash(i+k*3)>.55){ g.lineTo(x+Math.cos(a+1)*l*.6,y+Math.sin(a+1)*l*.3); g.moveTo(x,y); } a+=(extHash(i*13+k)-.5)*1.3;
    } g.stroke(); }); g.restore(); yield;
  yield* extPackIce(g,W,wrap,slab); yield;
  for(let i=0;i<9;i++){ const cx=(i+extHash(i*4.7))*W/9,cy=edge(cx)-2+extHash(i*2.9)*12; wrap(()=>{ for(let k=0;k<7;
   k++){ const x=cx+(k-3)*3.4+extHash(i*5+k)*3,h=14+extHash(i*7+k)*20,b=(extHash(i+k*3)-.35)*11; // reeds
    g.strokeStyle=k%2?'rgba(120,104,74,.9)':'rgba(50,46,40,.95)'; g.lineWidth=1.1; g.beginPath(); g.moveTo(x,cy);
     g.quadraticCurveTo(x+b*.2,cy-h*.6,x+b,cy-h); g.stroke();
    if(k%3===0){ g.fillStyle='#3c2c1c'; g.beginPath(); g.ellipse(x+b*.92,cy-h+1,1.7,4.4,b*.04,0,6.283); g.fill();
     g.fillStyle='rgba(232,242,252,.85)'; g.fillRect(x+b*.92-1.6,cy-h-4,3,1.8); } } oilDab(g,cx,cy,19,3.4,'226,238,250',.8); }); } },0); }
/** Broken pack ice on the open water: a few big plates, each cracked into pieces that drifted a little apart, with crumbs of ice
 *  and grey slush between them, so the floes read as one sheet that broke up and never as a row of copies. */
function* extPackIce(g,W,wrap,slab){
 for(let i=0;i<9;i++)wrap(()=>oilDab(g,extHash(i*4.9)*W,58+extHash(i*2.7)*50,70+extHash(i)*90,2.5+extHash(i*3)*3,'150,186,214',.2));
  // slush
 for(const [cx,cy,R,sd] of [[96,74,74,1],[318,100,96,2],[520,68,50,3],[708,92,108,4],[905,72,58,5],[1062,104,82,6]]){
  yield; const ox=(extHash(sd*3)-.5)*R*.5,n=11,rim=Array.from({length:n},(_,k)=>{ const a=k/n*6.283,q=.72+.36*extHash(sd*13+k);
   return [Math.cos(a)*R*q,Math.sin(a)*R*.2*q]; });
  for(let k=0;k<n;){ const m=Math.min(n-k,2+Math.floor(extHash(sd*7+k)*3)),p=[[ox,0]]; for(let j=0;j<=m;j++)p.push(rim[(k+j)%n]);
   const mid=rim[(k+(m>>1))%n],d=.05+.13*extHash(sd*5+k),sx=cx+mid[0]*d,sy=cy+mid[1]*d*1.4; k+=m;
   if(extHash(sd*17+k)<.14)continue; // a piece that sank
   wrap(()=>{ slab(p.map(([x,y])=>[sx+x*.96,sy+y*.96]),.68-cy*.0026); oilDab(g,sx+mid[0]*.55,sy+mid[1]*.5,R*.26,R*.045,'238,246,253',
    .55); }); } }
 for(let i=0;i<26;i++){ const x=extHash(i*8.7)*W,y=58+extHash(i*5.3)*58,r=2+extHash(i*2.1)*7; // crumbs
  wrap(()=>slab([[x-r,y],[x-r*.2,y-r*.32],[x+r,y-r*.1],[x+r*.5,y+r*.3]],.5)); } }
/* Sculpted overhanging snow cornice, undercut stone bank & shoreline rocks along the water edge. */
function extPaintBank(g,cam,W,bankTop,waterTop){
 const shore=(o,base)=>x=>extShoreY(x+cam+o,base);
 const band=(y0,y1)=>{ g.beginPath(); groundLine(g,W,y0); for(let x=W+40-(W+80)%20;x>=-40;x-=20)g.lineTo(x,y1(x)); g.closePath(); };
 const bg=g.createLinearGradient(0,bankTop-3,0,waterTop+8);
 bg.addColorStop(0,'#132032'); bg.addColorStop(.3,'#5d7fa2'); bg.addColorStop(.68,'#263b54'); bg.addColorStop(1,'#08101c');
 g.fillStyle=bg; g.strokeStyle='#050811'; g.lineWidth=1.9; band(shore(40,bankTop),shore(0,waterTop)); g.fill(); g.stroke();
 g.fillStyle='rgba(216,236,254,.68)'; band(shore(40,bankTop),shore(0,bankTop+5.2)); g.fill();
 const bStep=210,b0=Math.floor((cam-bStep)/bStep),b1=Math.ceil((cam+W+bStep)/bStep);
 for(let b=b0;b<=b1;b++){ // rocks breaking the bank's silhouette
  const h1=extHash(b*17.7),h2=extHash(b*31.1); if(h1<.36)continue;
  const bx=b*bStep-cam+h2*130,by=extShoreY(bx+cam,waterTop)-1,rw=13+h1*14,rh=7+h2*6;
  g.fillStyle='#24354a'; g.strokeStyle='#050811'; g.lineWidth=1.8;
  g.beginPath(); g.moveTo(bx-rw,by+2); g.lineTo(bx-rw*.6,by-rh); g.lineTo(bx+rw*.3,by-rh*.85);
  g.lineTo(bx+rw,by+2); g.closePath(); g.fill(); g.stroke();
  g.fillStyle='rgba(222,239,255,.78)'; g.beginPath(); g.moveTo(bx-rw*.58,by-rh);
  g.lineTo(bx+rw*.28,by-rh*.85); g.quadraticCurveTo(bx-rw*.1,by-rh*.35,bx-rw*.58,by-rh); g.fill();
 }
}
const RAMP_SHADE='0:2,5,11:1 .55:2,5,11:.435 1:2,5,11:0',RAMP_MOONCOL='0:216,238,255:1 .45:148,192,238:.375 1:110,160,215:0';
const RAMP_MOONLINE='0:222,242,255:1 1:216,238,255:0';
/* Party silhouettes, moon column, liquid-gold light reflections and flare wash. */
function extDrawStreamReflections(ctx,t,s,moon,lights,waterTop,botY,refH,rm,dim){
 if(EXP&&!PORTRAIT){
  const cnt=EXP.combat?EXP.combat.heroes.length:partyHeroes().length;
  for(let i=0;i<cnt;i++)
   softGlow(ctx,RAMP_SHADE,(EXP.combat?heroPos(i).x:partyPos(i).x)+(rm?0:Math.sin(t*1.6+i*1.7)*2.2),waterTop+refH*.36,28,46.2,.46);
 }
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha=dim(moon.mx,waterTop+refH*.5);
 softGlow(ctx,RAMP_MOONCOL,moon.mx,waterTop+refH*.32,moon.mr*2.8,moon.mr*2.8,.32);
 for(let i=0;i<5;i++){
  const rw=Math.max(10,moon.mr*1.3-i*3.2)+Math.sin((rm?0:t*1.5)+i*2.1)*5;
  softLine(ctx,RAMP_MOONLINE,moon.mx+Math.sin((rm?0:t*1.1)+i*1.9)*5,waterTop+5+i*11,rw,1.6,.26-i*.04);
 }
 for(const lt of lights){
  const sway=rm?0:Math.sin(t*1.9+lt.x*.018)*2.5,c=lt.col,a=Math.min(.68,lt.a*1.15),q=Math.min(1,lt.a*.36/a).toFixed(2);
  ctx.globalAlpha=dim(lt.x,waterTop+refH*.5);
  softGlow(ctx,`0:${c}:1 .46:${c}:${q} 1:${c}:0`,lt.x+sway,waterTop+refH*.26,lt.r*1.3225,lt.r*.943,a);
  for(let j=0;j<4;j++){
   const hw=Math.max(12,lt.r*.52-j*8)+Math.sin((rm?0:t*2.4)+j*2.3+lt.x*.02)*6;
   softLine(ctx,`0:${c}:1 1:${c}:0`,lt.x+Math.sin((rm?0:t*1.6)+j*1.7)*4,waterTop+5+j*11,hw,1.7,lt.a*(.58-j*.11));
  }
 }
 if((s.flareT||0)>0){
  const fp=clamp(1-s.flareT/1.35,0,1),fi=Math.sin(fp*Math.PI);
  const fg=ctx.createLinearGradient(0,waterTop,0,botY);
  fg.addColorStop(0,`rgba(255,120,74,${.56*fi})`); fg.addColorStop(1,'rgba(220,50,36,0)');
  ctx.fillStyle=fg; ctx.fillRect(-VW,waterTop,VW*3,botY-waterTop);
 }
 ctx.restore();
}
