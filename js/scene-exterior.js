/* The Hollow Estate · js/scene-exterior.js
   Kingdom Two Crowns-inspired horizontal winter side-scroller for
   "The Mountain Road": distinct depth-band skies (dusk / live aurora / blizzard),
   prominent main peak & sweeping beacon, organic conifer glades,
   ground-locked snowy road with boot tracks, soft mirror-water reflections,
   and foreground silhouettes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function extHorY(){
 return PORTRAIT?L.stageTop+(EFLOOR-L.stageTop)*.62
  :L.stageTop+(FLOOR-L.stageTop)*(SHORT?.44:.46);
}
/** The region of the road: its first, second or third stretch of country. */
const extBand=depth=>Math.min(2,Math.floor((depth||0)/4));
function extWrap(v,p){ return ((v%p)+p)%p; }
/* Gather active warm world light sources (party lantern, signpost, fire/shrine/milestone) for water reflections. */
function extSceneLights(s){
 const out=[],torchF=clamp((EXP?EXP.torch:100)/100,0,1);
 const lp=partyPos(0);
 out.push({x:EXP&&EXP.combat?(PORTRAIT?VW*.5:VW*.32):lp.x+s.facing*(PORTRAIT?-26:46),
  r:76+42*torchF,a:.46*(.25+.75*torchF),col:'255,194,102'});
 if(EXP&&!EXP.combat){
  const addProp=(roomId,off,al=1)=>{
   const rm=EXP.map&&EXP.map.rooms&&EXP.map.rooms[roomId];
   if(!rm||al<=0)return;
   if((EXP.map.adj[roomId]||[]).length||rm.type==='milestone'){
    const px=extPostX(rm)+off;
    if(px>-120&&px<VW+120)out.push({x:px-22,r:60,a:.42*al*signpostLight(rm),col:'255,204,114'});
   }
   if(rm.type==='milestone'||(rm.type==='rest'&&!rm.cleared)||(rm.type==='curio'&&!rm.cleared&&/Shrine/.test(rm.curio||''))){
    const ox=(PORTRAIT?VW*.78:VW*.87)+off;
    if(ox>-140&&ox<VW+140)out.push({x:ox,r:rm.type==='rest'?94:72,a:(rm.type==='rest'?.56:.44)*al,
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
   if(tr.from!=null&&!tr.leaveRoadObj)addProp(tr.from,(tr.door0||0)-trav,tr.part?extPartFade(tr):1);
   if(tr.enterRoom&&tr.to!=null)addProp(tr.to,(tr.dist||0)-trav);
  }else if(s.extRoadObj){
   if(/Shrine/.test(s.extRoadObj.name||''))out.push({x:objectX(),r:68,a:.42,col:'255,210,118'});
  }else{
   addProp(EXP.room,s.doorOff||0);
  }
 }
 return out;
}
/* Main Kingdom Two Crowns horizontal background pass (called from drawBG when isExterior()). While the party stands, all that does
   not move is kept in three stills (bgLayers), and only the live lights between them are drawn. */
function drawExteriorBG(ctx,t,dt){
 const s=scene(),camX=s.camX||0,horY=extHorY(),band=extBand(EXP&&EXP.depth);
 const camp=extCampAmount(s),my=bgBleed(s).y;
 const B=bgLayers(ctx,'road',extRoadKey(s,camX,band,camp),.28,camp.amt>.01?g=>extCampWash(g,s,camp):null,true);
 B.layer('sky',-my,FLOOR+24+my,g=>extDrawSky(g,camX,band,horY),()=>extSkyLive(ctx,t,camX,band,horY),Math.round(horY)+24);
 const M=extMountainAt(camX,band),pk=Math.min(M.mTop,M.jTop)-2; B.layer('peaks',pk,FLOOR-pk+18,g=>extDrawMountains(g,camX,band));
 extDrawBeam(ctx,t,camX,band,B.dim);
 const top=Math.max(L.stageTop-24,Math.round(Math.min(horY-150,FLOOR-340)));
 B.layer('land',top,VH+my-top,[g=>{ extDrawRidgesAndShafts(g,camX,band,horY); extDrawMidForest(g,camX,band); },
  g=>extDrawRoadside(g,s,camX),g=>{ extDrawRoad(g,s,camX); extDrawWater(g,camX,band); }]);
 extStreamLive(ctx,t,s,camX,extMoonAt(camX,horY),extSceneLights(s),B.dim);
 B.layer('shore',FLOOR+2,152,g=>extDrawShore(g,camX,band));
 B.wash(); extCampAtmosphere(ctx,t,s,dt,camp,B.dim); B.veil();
 // stronger diagonal blizzard flakes in deeper bands
 bgSnow(s,dt);
 if(band>=1&&!reducedMotion()&&fxRandom()<(band===2?.85:.35)*dt*60*snowShare(s)&&s.particles.length<440){
  s.particles.push({x:s.focusX+FR(-VW*.4,VW*.65),y:-8,vx:FR(band===2?-125:-55,band===2?-55:-18),
   vy:FR(band===2?78:42,band===2?148:88),life:FR(2.2,4.6),max:4.6,col:'232,242,255',size:FR(1.0,2.8),grav:0,snow:true});
 }
}
/** All that the resting road picture depends on. Nothing in it is another in a fight, or the fight would begin with painting it anew. */
function extRoadKey(s,camX,band,camp){
 return [stageKey(),camX.toFixed(2),band,(EXP&&EXP.depth)||0,extSteppedBack()?1:0,EXP.party.length,s.partyOff.toFixed(1),
  Math.round(EXP.torch),extRoadLit(s)?s.doorOff:'-',s.transit?1:0,camp.camp,camp.amt.toFixed(2)].join('|'); }
const RAMP_DRIFT='0:214,234,254:1 1:210,232,252:0';
/* Foreground pass drawn IN FRONT OF heroes: organic parallax trunks, reeds, spindrift, flare. */
function drawExteriorForeground(ctx,t,dt){
 const s=scene(),rm=reducedMotion(),camX=s.camX||0,walkA=clamp(s.walking||0,0,1);
 const band=extBand(EXP&&EXP.depth);
 const sway=rm?0:Math.sin(t*.85)*3,bough=extBoughSprite(),bs=PORTRAIT?.58:1;
 const topY=Math.min(L.stageTop-84,-4); // they hang from the screen's edge: under a tall top bar their flat upper end would show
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
 extDrawForegroundTrunks(ctx,s,camX,walkA);
 // low foreground frosted reed silhouettes along the bottom stream bank (1.24x camX)
 if(!PORTRAIT&&FLOOR+44<VH){
  const rScroll=camX*1.24,rStep=165;
  const i0=Math.floor((rScroll-100)/rStep),i1=Math.ceil((rScroll+VW+100)/rStep);
  ctx.globalAlpha=.86;
  for(let i=i0;i<=i1;i++){
   if(extHash(i*19.1)<.46)continue;
   const bx=i*rStep-rScroll+extHash(i*7.7)*80,by=VH+8;
   for(let b=-2;b<=2;b++){
    const bh=26+extHash(i*11+b*3)*34,wind=rm?0:Math.sin(t*1.4+i+b)*3;
    ctx.save(); ctx.transform(1,0,-wind/43,bh/43,bx+b*5,by); sheetLay(ctx,'reed|'+b,-26,-46,52,48,g=>extReed(g,b)); ctx.restore();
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
   softGlow(ctx,RAMP_DRIFT,fx,FLOOR+1+i*10,215,28,band===2?.16:.11);
  }
  ctx.restore();
 }
 if((s.flareT||0)>0)extDrawFlare(ctx,s,dt);
}
/** One blade of a clump by the near bank, the b-th of five (-2..2), 43 high from its root at (0,0); the wind leans it over. */
function extReed(g,b){ g.strokeStyle='#050912'; g.lineWidth=2.3; g.lineCap='round';
 g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(b*5,-43*.55,b*8,-43); g.stroke(); }
/* Fast-scrolling foreground pine trunk silhouettes while marching between crossroads. */
function extDrawForegroundTrunks(ctx,s,camX,walkA){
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
