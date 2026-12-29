/* The Hollow Estate · js/scene-exterior-road.js
   Exterior roadside walls, stone distance mileposts, cobbled winter road, tracks,
   undulating rocky snow-cornice shoreline, and mirror-water stream reflections.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
/** A milestone, the number of the stretch on its plate. */
function extDrawMilepost(ctx,x,y,k,num){ roomPiece(ctx,'road','mile',x,y,100*k); ctx.save(); ctx.translate(x,y); ctx.scale(k,k);
 sheetLay(ctx,'milepost|'+num,-10,-32,20,20,g=>{ g.fillStyle='rgba(206,218,234,.85)'; g.font='700 9.5px Cinzel,serif'; g.textAlign='center';
  g.fillText(EXT_ROMAN[(Math.max(1,num)-1)%EXT_ROMAN.length],0,-19.2); }); ctx.restore(); }
/** Is a signpost board pointed at, so that the road lights up ahead? */
function extRoadLit(s){ return !!EXP&&!EXP.combat&&!EXP.roadLeg&&!s.transit&&s.walking<.3&&s.hoverDoor!=null; }
const ROAD_VERGE=['wall','fence','rocks','rails'];
/* Layer 5: Near roadside stone walls, estate iron railings, boulders, mileposts & hover trail highlight. */
function extDrawRoadside(ctx,s,camX){
 const depth=(EXP&&EXP.depth)||0,pool=ROAD_VERGE.length-(depth>=10?0:1);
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
  roomPiece(ctx,'road',ROAD_VERGE[idx],x,baseY+4*k,100*k);
 }
 if(extRoadLit(s)){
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
const RAMP_POOL='0:255,206,118:1 .48:255,172,78:.395 1:255,152,60:0';
/* Layer 6: Ground-locked snowy mountain road (1.0x camX) with inked snowbank, cobbles, boot tracks & lantern bounce. */
function extDrawRoad(ctx,s,camX){
 if(PORTRAIT)strip(ctx,'terrace',''+EFLOOR,camX,EFLOOR-44,126,extPaintTerrace); // at walking speed, like all that stands on it
 strip(ctx,'road',''+FLOOR,camX,FLOOR-64,90,extPaintRoad);
 extPartyTrail(ctx,camX);
 const lp=partyPos(0),torchF=clamp((EXP?EXP.torch:100)/100,0,1);
 ctx.save(); ctx.globalCompositeOperation='screen';
 softGlow(ctx,RAMP_POOL,extSteppedBack()?VW*.5:lp.x+16,FLOOR+5,VW*.44,VW*.0748,.38*(.26+.74*torchF));
 ctx.restore();
}
/** A line along the ground from 0 to W px, a point every 20 px: y(x). */
function groundLine(g,W,y,fresh=true){ if(fresh)g.beginPath();
 for(let x=-40;x<=W+40;x+=20)x===-40&&fresh?g.moveTo(x,y(x)):g.lineTo(x,y(x)); }
const WAY_STEP=1200; // px after which a strip of the sheet 'way' repeats (docs/ROOM-ART.md)
/** A strip of painted ground, seen by a camera at cam, 0 to W px across, its height 0 at y; ky: px per unit upwards. */
function extGround(g,name,cam,W,y,ky=100){ for(let i=Math.floor(cam/WAY_STEP);i*WAY_STEP<cam+W;i++)
 roomPiece(g,'way',name,i*WAY_STEP+600-cam,y,100,ky); }
/** The road, seen by a camera at cam, 0 to W px across: bank, trodden snow, stones and ruts. */
function extPaintRoad(g,cam,W){ extGround(g,'way',cam,W,FLOOR,100*pathUp()/21); }
/** Portrait upper ridge terrace: the road goes on up there under the foes' feet (EFLOOR); signposts stand in the snow before it, which
 *  runs out into the wood below. */
function extPaintTerrace(g,cam,W){ const near=EFLOOR+pathDn()+4,lip=x=>near+Math.sin((x+cam)*.023+2)*2+Math.sin((x+cam)*.061)*1.1;
 const y0=near-8,h=EFLOOR+82-y0,{c,q}=intCanvas(W,h,2); q.translate(0,-y0); // the snow, sunk in the dusk and thinning out downwards
 for(let i=Math.floor(cam/700);i*700<cam+W;i++)roomPiece(q,'snow','slope',i*700+350-cam,y0-20,700/12,48);
 q.globalCompositeOperation='multiply'; intFade(q,0,y0,W,h,0,y0,0,y0+h,[[0,'#8496b4'],[1,'#3f5070']]);
 q.globalCompositeOperation='destination-in'; intFade(q,0,y0,W,h,0,y0,0,y0+h,[[0,'#000'],[.62,'#000'],[1,'rgba(0,0,0,0)']]);
 g.drawImage(c,0,y0,W,h); g.save(); g.beginPath(); g.moveTo(-40,EFLOOR-60); g.lineTo(W+40,EFLOOR-60);
 for(let x=W+40;x>=-40;x-=20)g.lineTo(x,lip(x)); g.closePath(); g.clip(); extGround(g,'way',cam,W,EFLOOR,100*pathUp()/21); g.restore();
 g.strokeStyle='rgba(190,208,232,.42)'; g.lineWidth=2.2; groundLine(g,W,lip); g.stroke(); } // the snow heaped along its near side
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
/** The road's own sprites, made ready ahead: the tower's beam, a boot print. */
function extSceneryAhead(){ extBeamSprite(); extPrintSprite(); }
/** The near bank with its ice and the floes adrift: they lie over everything the water mirrors. */
function extDrawShore(ctx,camX){ const S=extStream(); if(!S)return; const {bankTop}=S;
 strip(ctx,'bank',''+FLOOR,camX,bankTop-14,138,(g,cam,W)=>extPaintShore(g,cam,W,bankTop)); }
/** Floes on the open water, then the bank: a lip of snow over frozen earth and stones, reeds in the ice grown out from it. */
function extPaintShore(g,cam,W,bankTop){ const step=210;
 for(let i=Math.floor((cam-260)/step);i*step<cam+W+260;i++){ const h=extHash(i*7.7); if(h<.22)continue;
  const k=(62+46*extHash(i*3.1))*(i%2?1:-1); roomPiece(g,'way',['floe','floe2','floe3'][extWrap(i,3)],
   i*step+80*extHash(i*5.3)-cam,bankTop+76+34*h,k,Math.abs(k)); }
 extGround(g,'shore',cam,W,bankTop); }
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
