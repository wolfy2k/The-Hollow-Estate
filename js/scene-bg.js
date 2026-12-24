/* The Hollow Estate · js/scene-bg.js
   Canvas background entry point (road or estate room) and the light on the floor under the party.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawBG(ctx,t,dt){ if(isExterior())drawExteriorBG(ctx,t,dt); else drawInteriorBG(ctx,t,dt); }
/** How much of a light at height y the floor's shading leaves (for lights drawn over it instead of under it). */
function bgFloorDim(y){ return 1-.4*clamp((y-(PORTRAIT?EFLOOR+34:FLOOR)+80)/80,0,1); }
const RAMP_FLOOR='0:255,196,110:1 .55:255,180,90:.47 1:255,170,80:0',RAMP_LINE='0:255,190,100:1 .55:255,172,82:.357 1:255,170,80:0';
/* Floor shading, light pool and stage spotlight for each formation floor. */
function bgFloorLight(ctx){
 // floor sheen + scrolling stone seams (both formation floors in portrait)
 const floors=PORTRAIT?[EFLOOR+34,FLOOR]:[FLOOR];
 for(const fl of floors){
  // feathered at both ends: a soft floor shadow, never a dark band with a cut edge.
  // The party floor's shading runs on to the bottom of the screen: when the
  // dock compacts (enemy turn, walking) that foreground is painted stage,
  // not an empty black box.
  const fgBot=fl===FLOOR?Math.max(fl+110,VH+40):fl+110;
  const fg=ctx.createLinearGradient(0,fl-80,0,fgBot);
  fg.addColorStop(0,'rgba(6,10,16,0)'); fg.addColorStop(clamp(80/(fgBot-fl+80),0,1),'rgba(4,7,12,.40)');
  fg.addColorStop(clamp(150/(fgBot-fl+80),0,1),'rgba(4,7,12,.30)');
  fg.addColorStop(1,fl===FLOOR?'rgba(5,6,9,.1)':'rgba(4,7,12,0)'); // lighter again below: it shows through the dock
  ctx.fillStyle=fg; ctx.fillRect(-VW,fl-80,VW*3,fgBot-fl+80);
  ctx.save(); ctx.globalCompositeOperation='screen';
  softGlow(ctx,RAMP_FLOOR,VW/2,fl+6,VW*.54,VW*.0864,.17); // warm light pool on the ground where the line stands
  // stage spotlight behind the line itself: a warm lift against the cool,
  // darkened backdrop so figures stand out as one readable group
  softGlow(ctx,RAMP_LINE,VW/2,fl-L.sprite*.40,VW*.56,VW*.3472,.14); ctx.restore();
 }
}
