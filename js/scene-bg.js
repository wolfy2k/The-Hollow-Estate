/* The Hollow Estate · js/scene-bg.js
   Canvas background entry point (road or estate room) and the light on the floor under the party.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawBG(ctx,t,dt){ if(isExterior())drawExteriorBG(ctx,t,dt); else drawInteriorBG(ctx,t,dt); }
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
  // warm light pool on the ground where the line stands
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl+6);ctx.scale(1,.16);
  const pool=ctx.createRadialGradient(0,0,10,0,0,VW*.54);
  pool.addColorStop(0,'rgba(255,196,110,.17)');pool.addColorStop(.55,'rgba(255,180,90,.08)');
  pool.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=pool;ctx.beginPath();ctx.arc(0,0,VW*.54,0,6.283);ctx.fill();ctx.restore();
  // stage spotlight behind the line itself: a warm lift against the cool,
  // darkened backdrop so figures stand out as one readable group
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl-L.sprite*.40);ctx.scale(1,.62);
  const back=ctx.createRadialGradient(0,0,10,0,0,VW*.56);
  back.addColorStop(0,'rgba(255,190,100,.14)');back.addColorStop(.55,'rgba(255,172,82,.05)');
  back.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=back;ctx.beginPath();ctx.arc(0,0,VW*.56,0,6.283);ctx.fill();ctx.restore();
 }
}
