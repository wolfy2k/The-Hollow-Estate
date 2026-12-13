/* The Hollow Estate — Ještěd · js/scene-exterior-camp.js
   Canvas art for Endless Path camps: a snow-bound tent camp with a crackling campfire (the tap target),
   and the camp's signpost dressing (bunting + numbered pennant) so a camp reads differently from a plain crossroads.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** One canvas tent: dark canvas flanks, lit doorway, snow ridge. (x,y) = ground centre, w = half width, h = height. */
function campTent(ctx,x,y,w,h,col,lit){
 const g=ctx.createLinearGradient(x-w,y-h,x+w,y);
 g.addColorStop(0,col[0]); g.addColorStop(.55,col[1]); g.addColorStop(1,col[2]);
 ctx.fillStyle=g; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(x-w,y); ctx.lineTo(x,y-h); ctx.lineTo(x+w,y); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle=lit?'rgba(255,190,96,.78)':'#0a0e16';   // doorway, warm when the fire reaches it
 ctx.beginPath(); ctx.moveTo(x-w*.22,y); ctx.lineTo(x,y-h*.52); ctx.lineTo(x+w*.22,y); ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(8,10,14,.9)'; ctx.lineWidth=1.4; ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.88)';                 // snow along the ridge and shoulders
 ctx.beginPath(); ctx.moveTo(x-w*.34,y-h*.66); ctx.lineTo(x,y-h-1); ctx.lineTo(x+w*.34,y-h*.66);
 ctx.quadraticCurveTo(x,y-h*.62,x-w*.34,y-h*.66); ctx.fill();
 ctx.strokeStyle='#150e08'; ctx.lineWidth=2.4;           // ridge pole tip
 ctx.beginPath(); ctx.moveTo(x,y-h); ctx.lineTo(x,y-h-12); ctx.stroke();
}
/** Camp prop: two tents flanking a stone-ringed campfire with log seats. Fire is the interactive centre. */
function extPropCamp(ctx,t,x,y){
 ctx.save();
 campTent(ctx,x-74,y-2,50,92,['#6b5a44','#3d3224','#1b1510'],true);
 campTent(ctx,x+70,y,38,70,['#4a5668','#2c3644','#141a22'],false);
 for(const lx of [-34,34]){                              // log seats
  ctx.fillStyle='#5a3f25'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.roundRect(x+lx-15,y-9,30,11,5); ctx.fill(); ctx.stroke();
  ctx.fillStyle='rgba(226,240,254,.8)'; ctx.fillRect(x+lx-12,y-10,24,3);
 }
 const fl=.86+.16*(reducedMotion()?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(x,y-24,4,x,y-24,138*fl);
 fg.addColorStop(0,'rgba(255,210,112,.9)'); fg.addColorStop(.45,'rgba(255,128,48,.4)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(x,y-24,138*fl,0,6.283); ctx.fill(); ctx.restore();
 for(let i=0;i<7;i++){                                   // fire ring
  const a=Math.PI*(.1+i*.133),rx=Math.cos(a)*19;
  ctx.fillStyle='#56677c'; ctx.strokeStyle='#070a10'; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.ellipse(x+rx,y-2+Math.sin(a)*3,6.5,4.2,0,0,6.283); ctx.fill(); ctx.stroke();
 }
 ctx.strokeStyle='#2a1a0e'; ctx.lineWidth=5; ctx.lineCap='round';   // crossed logs
 ctx.beginPath(); ctx.moveTo(x-14,y-3); ctx.lineTo(x+13,y-11); ctx.moveTo(x+14,y-3); ctx.lineTo(x-13,y-11); ctx.stroke();
 ctx.fillStyle='#ff8a34'; ctx.beginPath(); ctx.moveTo(x-17,y-8); ctx.quadraticCurveTo(x-2,y-62*fl,x+17,y-8); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#ffe286'; ctx.beginPath(); ctx.moveTo(x-9,y-8); ctx.quadraticCurveTo(x,y-40*fl,x+9,y-8); ctx.closePath(); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,128,16);
}
/** Camp signpost extras: a bunting rope from the post and a numbered pennant, so camps read at a glance. */
function extCampSignDressing(ctx,t,postX,topY,camp){
 ctx.save();
 const sway=reducedMotion()?0:Math.sin(t*1.6)*2.5;
 ctx.strokeStyle='#241810'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.moveTo(postX+8,topY+6); ctx.quadraticCurveTo(postX+34,topY+20+sway,postX+58,topY+8); ctx.stroke();
 const flags=['#a8342c','#d6a23a','#3f7f8c'];
 flags.forEach((c,i)=>{ const fx=postX+18+i*13,fy=topY+14+Math.sin(i*1.1)*3.5+sway*.4;
  ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(fx-4.5,fy); ctx.lineTo(fx+4.5,fy); ctx.lineTo(fx,fy+11); ctx.closePath(); ctx.fill(); });
 const px=postX-4,py=Math.max(topY-30,L.stageTop+8);                            // pennant on a short mast above the post
 ctx.strokeStyle='#150e08'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(postX,topY); ctx.lineTo(postX,py-4); ctx.stroke();
 ctx.fillStyle='#7c2a24'; ctx.strokeStyle='#e8c36a'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.moveTo(postX,py-2); ctx.lineTo(postX+38+sway,py+8); ctx.lineTo(postX,py+22); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#fff1bc'; ctx.font='700 13px Cinzel,serif'; ctx.textAlign='center';
 ctx.fillText(String(camp||''),px+14,py+15);
 ctx.restore();
}
