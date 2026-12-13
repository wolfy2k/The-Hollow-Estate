/* The Hollow Estate — Ještěd · js/scene-bg-fx.js
   Canvas background dressing and atmosphere: corridor trim, seams, fog, vignette, snow.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Corridor wall dressing: portraits and banners in the wall plane (scrolls with wallScroll). */
function bgCorridorDressing(ctx,s,corrA){
 // Corridor wall dressing: portraits and pointed banners hanging on
 // the corridor wall painting (which carries the pilasters, sconces,
 // panelling, wainscot, icicles and cracks itself, so nothing is drawn
 // twice or fights the art). Deliberately NO arches and nothing
 // floor-to-ceiling with a paired frame: a door silhouette is reserved
 // for actual room exits. The dressing is IN the wall plane — its
 // scroll offset is wallScroll, the identical value the corridor
 // painting pans by, so wall and dressing can never drift against
 // each other. It fades with the corridor crossfade (corridorA,
 // driven by walk progress). No doors here: exits belong to rooms —
 // they scroll away with the origin room and approach with the
 // destination room at this same wall velocity, and the corridor
 // between those beats is doorless.
 if(corrA>.01){ const aTop=L.stageTop+10;
  // dressing scales with the actual drawn wall height, and fades in
  // behind the corridor wall itself (corrA^1.6) so portraits/banners
  // never ghost over the room painting at the fade boundaries
  const cJ=corridorJunction(),cWallH=cJ-(L.stageTop-(cJ-L.stageTop)*.18);
  const u=clamp(cWallH/500,.58,1.08);
  const period=clamp(cWallH*.82,240,430),scroll=s.wallScroll;
  ctx.save();ctx.globalAlpha*=Math.pow(corrA,1.6)*.85;
  const k0=Math.floor((scroll-period)/period),k1=Math.ceil((scroll+VW+period)/period);
  for(let k=k0;k<=k1;k++){ const x=k*period-scroll,odd=((k%2)+2)%2===1;
   bgCorridorPortrait(ctx,x,u,aTop,odd);
   bgCorridorBanner(ctx,x,u,aTop,odd);
  }
  ctx.restore(); }
}
/* A dim ancestral portrait high on the corridor wall (rectangular and oval frames alternate). */
function bgCorridorPortrait(ctx,x,u,aTop,odd){
   // portrait, high on the wall; rectangular and oval frames alternate
   const cx=x+112*u,cy2=aTop+78*u,pw=(odd?54:62)*u,ph=84*u;
   ctx.save();ctx.translate(cx,cy2);ctx.rotate(odd?.018:-.014);
   ctx.fillStyle='rgba(10,16,26,.42)';
   if(odd){ ctx.beginPath();ctx.ellipse(0,0,pw/2,ph/2,0,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(201,164,92,.34)';ctx.lineWidth=5*u;ctx.stroke();
    ctx.strokeStyle='rgba(201,164,92,.16)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.ellipse(0,0,pw/2-6*u,ph/2-6*u,0,0,6.283);ctx.stroke(); }
   else{ ctx.fillRect(-pw/2,-ph/2,pw,ph);
    ctx.strokeStyle='rgba(201,164,92,.34)';ctx.lineWidth=5*u;
    ctx.strokeRect(-pw/2,-ph/2,pw,ph);
    ctx.strokeStyle='rgba(201,164,92,.15)';ctx.lineWidth=1.6;
    ctx.strokeRect(-pw/2+6*u,-ph/2+6*u,pw-12*u,ph-12*u); }
   // dim ancestor: dark coat and hair, pale face, a whisper of collar
   ctx.fillStyle='rgba(16,12,20,.55)';
   ctx.beginPath();ctx.moveTo(-19*u,ph/2-8*u);
   ctx.quadraticCurveTo(0,-2*u,19*u,ph/2-8*u);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(205,190,160,.17)';
   ctx.beginPath();ctx.ellipse(0,-13*u,9.5*u,12.5*u,0,0,6.283);ctx.fill();
   ctx.fillStyle='rgba(12,10,16,.5)';
   ctx.beginPath();ctx.ellipse(0,-20*u,10*u,7*u,0,Math.PI,0);ctx.fill();
   ctx.fillStyle='rgba(226,214,188,.20)';
   ctx.beginPath();ctx.moveTo(-5*u,2*u);ctx.lineTo(5*u,2*u);ctx.lineTo(0,13*u);
   ctx.closePath();ctx.fill();
   ctx.restore();
}
/* A banner on a rod with a pointed hem (burgundy and teal alternate by tile). */
function bgCorridorBanner(ctx,x,u,aTop,odd){
   // banner on a rod, pointed notch at the hem, ending far above
   // the floor; burgundy and teal alternate by tile
   const bx=x+286*u,bTop=aTop+18*u,bw=54*u,bh=112*u;
   ctx.strokeStyle='rgba(201,164,92,.4)';ctx.lineWidth=2.6*u;
   ctx.beginPath();ctx.moveTo(bx-38*u,bTop-5*u);ctx.lineTo(bx+38*u,bTop-5*u);ctx.stroke();
   ctx.fillStyle='rgba(201,164,92,.5)';
   ctx.beginPath();ctx.arc(bx-38*u,bTop-5*u,3.4*u,0,6.283);
   ctx.arc(bx+38*u,bTop-5*u,3.4*u,0,6.283);ctx.fill();
   ctx.beginPath();ctx.moveTo(bx-bw/2,bTop);ctx.lineTo(bx+bw/2,bTop);
   ctx.lineTo(bx+bw/2,bTop+bh);ctx.lineTo(bx,bTop+bh-16*u);
   ctx.lineTo(bx-bw/2,bTop+bh);ctx.closePath();
   ctx.fillStyle=odd?'rgba(28,74,78,.42)':'rgba(92,32,42,.42)';ctx.fill();
   ctx.strokeStyle='rgba(201,164,92,.24)';ctx.lineWidth=1.8*u;ctx.stroke();
   ctx.strokeStyle='rgba(232,207,148,.30)';ctx.lineWidth=1.8*u;
   ctx.beginPath();ctx.moveTo(bx,bTop+30*u);ctx.lineTo(bx+13*u,bTop+50*u);
   ctx.lineTo(bx,bTop+70*u);ctx.lineTo(bx-13*u,bTop+50*u);ctx.closePath();ctx.stroke();
}
/* Scrolling stone seams on the floor, feathered at the edges. */
function bgFloorSeams(ctx,s){
 // stone seams fade out toward the edges instead of ruling lines across the scene
 const seamG=ctx.createLinearGradient(0,0,VW,0);
 seamG.addColorStop(0,'rgba(160,190,220,0)');seamG.addColorStop(.25,'rgba(160,190,220,.07)');
 seamG.addColorStop(.75,'rgba(160,190,220,.07)');seamG.addColorStop(1,'rgba(160,190,220,0)');
 ctx.strokeStyle=seamG; ctx.lineWidth=2;
 const seam=190,floorPan=s.camX*PARALLAX.floor,off=-((floorPan%seam)+seam)%seam;
 ctx.beginPath();
 for(let x=off-seam;x<VW+seam;x+=seam){ctx.moveTo(x,FLOOR-14);ctx.lineTo(x-72,FLOOR+168);}
 ctx.moveTo(0,FLOOR-3);ctx.lineTo(VW,FLOOR-3);ctx.moveTo(0,FLOOR+42);ctx.lineTo(VW,FLOOR+42);
 ctx.moveTo(0,FLOOR+108);ctx.lineTo(VW,FLOOR+108);
 ctx.stroke();
}
/* Far fog bands and near foreground wisps. */
function bgFog(ctx,t,s,corrA){
 // drifting fog bands (far plane): slow idle drift, but while walking
 // the scroll term dominates so fog always streams past against travel
 for(let i=0;i<3;i++){ const fy3=L.stageTop+(L.stageBot-L.stageTop)*(.3+i*.24);
  const fx=(((t*(5+i*3)+i*430-s.camX*.22)%(VW+560))+(VW+560))%(VW+560)-280;
  ctx.save();ctx.translate(fx,fy3);ctx.scale(1,.34);
  const fog=ctx.createRadialGradient(0,0,10,0,0,320);
  fog.addColorStop(0,'rgba(170,200,230,.055)');fog.addColorStop(1,'rgba(170,200,230,0)');
  ctx.fillStyle=fog;ctx.beginPath();ctx.arc(0,0,320,0,6.283);ctx.fill();ctx.restore(); }
 // near foreground wisps (fastest plane): low fog streaming past the
 // party's feet while travelling the corridor, quicker than the floor
 // seams they skim over — the closest thing to the camera
 if(corrA>.01){ for(let i=0;i<3;i++){
  const fx2=(((i*470-s.camX*PARALLAX.fore)%(VW+520))+(VW+520))%(VW+520)-260;
  ctx.save();ctx.globalAlpha*=corrA;ctx.translate(fx2,FLOOR+16+i*22);ctx.scale(1,.22);
  const wisp=ctx.createRadialGradient(0,0,8,0,0,240);
  wisp.addColorStop(0,'rgba(185,210,235,.10)');wisp.addColorStop(1,'rgba(185,210,235,0)');
  ctx.fillStyle=wisp;ctx.beginPath();ctx.arc(0,0,240,0,6.283);ctx.fill();ctx.restore(); } }
}
/* Gentle edge falloff (wide, weak, smooth); sprites draw after it. */
function bgEdgeVignette(ctx){
 // Edge falloff: a gentle vignette only. The old landscape fade was
 // near-opaque black at the edge over a narrow band — in a browser
 // (no letterbox to melt into) it read as a dark rectangle with a hard
 // seam down the left of the stage. Now it is wide, weak and smooth,
 // gone well before the first figure, and the painting runs to both
 // edges. (Sprites draw after this, so figures never dim.)
 const edgeW=PORTRAIT?Math.min(170,VW*.38):Math.min(120,VW*.13);
 for(const ex of [0,VW]){ const eg=ctx.createLinearGradient(ex===0?0:VW,0,ex===0?edgeW:VW-edgeW,0);
  if(PORTRAIT){ eg.addColorStop(0,'rgba(3,5,9,.34)');eg.addColorStop(.4,'rgba(3,5,9,.15)');
   eg.addColorStop(.75,'rgba(3,5,9,.045)');eg.addColorStop(1,'rgba(3,5,9,0)'); }
  else{ eg.addColorStop(0,'rgba(2,3,6,.36)');eg.addColorStop(.35,'rgba(2,3,6,.20)');
   eg.addColorStop(.65,'rgba(2,3,6,.09)');eg.addColorStop(.85,'rgba(2,3,6,.03)');
   eg.addColorStop(1,'rgba(2,3,6,0)'); }
  ctx.fillStyle=eg;ctx.fillRect(ex===0?0:VW-edgeW,-240,edgeW,VH+480); }
}
/* Feathered moonlight shafts, scrolling slowly with the far wall. */
function bgMoonlight(ctx,s){
 // moonlight shafts: feathered radial ellipses (no polygon edges at all),
 // scrolling slowly with the far wall while walking
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){
  const sx=(((VW*(.18+i*.3)-s.camX*.14)%(VW+460))+(VW+460))%(VW+460)-230;
  ctx.save();ctx.translate(sx,L.stageTop+(L.stageBot-L.stageTop)*.42);
  ctx.rotate(.42);ctx.scale(1,2.7);
  const shaft=ctx.createRadialGradient(0,0,8,0,0,105);
  shaft.addColorStop(0,'rgba(170,205,245,.055)');shaft.addColorStop(.6,'rgba(170,205,245,.025)');
  shaft.addColorStop(1,'rgba(170,205,245,0)');
  ctx.fillStyle=shaft;ctx.beginPath();ctx.arc(0,0,105,0,6.283);ctx.fill();ctx.restore(); }
 ctx.restore();
}
/* Spawn drifting snow / dust particles. */
function bgSnow(s,dt){
 // drifting snow / dust
 if(!reducedMotion()&&fxRandom()<.3*dt*60&&s.particles.length<420&&(s.frameMs||16)<26)s.particles.push({x:s.focusX+FR(-VW/2,VW/2),y:-8,vx:FR(-16,6),vy:FR(26,64),
  life:FR(3,6),max:6,col:'225,238,255',size:FR(.8,2.4),grav:0,snow:true});
}
