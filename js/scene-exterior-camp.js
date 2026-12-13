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
/** Stone-ringed campfire with crossed logs, glow and flicker. (x,y) = ground centre, sc = size factor. */
function campFire(ctx,t,x,y,sc){
 ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc);
 const fl=.86+.16*(reducedMotion()?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(0,-24,4,0,-24,138*fl);
 fg.addColorStop(0,'rgba(255,210,112,.9)'); fg.addColorStop(.45,'rgba(255,128,48,.4)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(0,-24,138*fl,0,6.283); ctx.fill(); ctx.restore();
 for(let i=0;i<7;i++){
  const a=Math.PI*(.1+i*.133);
  ctx.fillStyle='#56677c'; ctx.strokeStyle='#070a10'; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.ellipse(Math.cos(a)*19,-2+Math.sin(a)*3,6.5,4.2,0,0,6.283); ctx.fill(); ctx.stroke();
 }
 ctx.strokeStyle='#2a1a0e'; ctx.lineWidth=5; ctx.lineCap='round';
 ctx.beginPath(); ctx.moveTo(-14,-3); ctx.lineTo(13,-11); ctx.moveTo(14,-3); ctx.lineTo(-13,-11); ctx.stroke();
 ctx.fillStyle='#ff8a34'; ctx.beginPath(); ctx.moveTo(-17,-8); ctx.quadraticCurveTo(-2,-62*fl,17,-8); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#ffe286'; ctx.beginPath(); ctx.moveTo(-9,-8); ctx.quadraticCurveTo(0,-40*fl,9,-8); ctx.closePath(); ctx.fill();
 ctx.restore();
}
/** Upright village carriage waiting to take the party home: lit lantern, crest, spoked wheels, empty shafts. */
function campCarriage(ctx,t,x,y){
 ctx.save();
 ctx.fillStyle='#2d1e11'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;                  // shafts pointing back toward the village
 ctx.beginPath(); ctx.moveTo(x-112,y-22); ctx.lineTo(x-58,y-38); ctx.lineTo(x-58,y-30); ctx.lineTo(x-112,y-16); ctx.closePath(); ctx.fill(); ctx.stroke();
 const cg=ctx.createLinearGradient(x-70,y-150,x+70,y-30);
 cg.addColorStop(0,'#5a3c22'); cg.addColorStop(.5,'#33200f'); cg.addColorStop(1,'#170e07');
 ctx.fillStyle=cg; ctx.lineWidth=2.6;
 ctx.beginPath(); ctx.moveTo(x-66,y-30); ctx.quadraticCurveTo(x-76,y-78,x-70,y-122);
 ctx.quadraticCurveTo(x,y-152,x+70,y-122); ctx.quadraticCurveTo(x+76,y-78,x+66,y-30); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#1d1510'; ctx.beginPath(); ctx.moveTo(x-74,y-118); ctx.quadraticCurveTo(x,y-156,x+74,y-118);
 ctx.lineTo(x+70,y-110); ctx.quadraticCurveTo(x,y-142,x-70,y-110); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.9)'; ctx.beginPath(); ctx.moveTo(x-60,y-126); ctx.quadraticCurveTo(x,y-160,x+60,y-126);
 ctx.quadraticCurveTo(x,y-146,x-60,y-126); ctx.fill();                                   // roof snow
 ctx.strokeStyle='rgba(196,158,84,.7)'; ctx.lineWidth=2; ctx.strokeRect(x-32,y-104,64,66); // door panel
 const wg=.78+.2*(reducedMotion()?0:Math.sin(t*3.1));
 ctx.fillStyle=`rgba(255,200,110,${.55*wg})`; ctx.strokeStyle='#c29d52'; ctx.lineWidth=2.2; // warm lit window
 ctx.beginPath(); ctx.roundRect(x-22,y-98,44,30,4); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#b28d46'; ctx.beginPath(); ctx.moveTo(x,y-62); ctx.lineTo(x+8,y-53); ctx.lineTo(x,y-44); ctx.lineTo(x-8,y-53); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#242a34'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6; ctx.fillRect(x+54,y-104,12,18); ctx.strokeRect(x+54,y-104,12,18);
 ctx.save(); ctx.globalCompositeOperation='screen';                                    // coach-lamp glow
 const lg=ctx.createRadialGradient(x+60,y-95,2,x+60,y-95,58*wg); lg.addColorStop(0,'rgba(255,208,118,.7)'); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(x+60,y-95,58*wg,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#242a34'; ctx.fillRect(x+55,y-102,10,14); ctx.fillStyle=`rgba(255,220,134,${.9*wg})`; ctx.fillRect(x+57,y-99,6,9);
 extWheel(ctx,x-44,y-24,30,10); extWheel(ctx,x+46,y-24,30,10);
 ctx.restore(); extSnowBase(ctx,x,y,104,15);
}
/** Camp prop: a waiting village carriage (the tap target) beside a campfire and a snow-laden tent. */
function extPropCamp(ctx,t,x,y){
 ctx.save();
 campTent(ctx,x-196,y-2,44,78,['#6b5a44','#3d3224','#1b1510'],true);
 campFire(ctx,t,x-128,y,.78);
 ctx.fillStyle='#5a3f25'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;                // log seat
 ctx.beginPath(); ctx.roundRect(x-146,y+2,28,10,5); ctx.fill(); ctx.stroke();
 ctx.restore(); extSnowBase(ctx,x-150,y,70,12);
 campCarriage(ctx,t,x,y);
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
/** How "at camp" the scene is (0..1) and the world-space x offset of the camp prop, incl. the walk in/out of a camp. */
function extCampAmount(s){
 if(!EXP||!EXP.map||EXP.combat)return {amt:0,off:0};
 const at=id=>{ const r=EXP.map.rooms[id]; return !!(r&&r.type==='milestone'); };
 const tr=s.transit;
 if(!tr)return at(EXP.room)&&!EXP.roadLeg?{amt:1,off:s.doorOff||0}:{amt:0,off:0};
 const trav=tr.travelled||0,p=clamp(trav/Math.max(1,tr.dist||1),0,1);
 if(tr.enterRoom&&at(tr.to))return {amt:p*p*(3-2*p),off:(tr.dist||0)-trav};
 if(!tr.leaveRoadObj&&at(tr.from))return {amt:1-p*p*(3-2*p),off:(tr.door0||0)-trav};
 return {amt:0,off:0};
}
/** Camp mood over the whole background: golden-hour wash, firelit snow clearing, rising embers.
    Replaces the cold blue moonlit look of a plain crossroads while the party is at (or walking into) a camp. */
function extCampAtmosphere(ctx,t,s){
 const {amt,off}=extCampAmount(s); if(amt<=.01)return;
 const k=clamp(L.sprite/272,.52,1.08),gy=PORTRAIT?EFLOOR+42:FLOOR;
 const fx=(PORTRAIT?VW*.78:VW*.87)+off-128*k,rm=reducedMotion();
 const fl=rm?1:.9+.1*Math.sin(t*7.4)+.05*Math.sin(t*12.1);
 ctx.save();
 const wash=ctx.createLinearGradient(0,L.stageTop,0,gy);                 // dusk-amber grade, strongest at the horizon
 wash.addColorStop(0,`rgba(92,36,30,${.36*amt})`); wash.addColorStop(.7,`rgba(190,92,30,${.34*amt})`); wash.addColorStop(1,`rgba(240,140,50,${.26*amt})`);
 ctx.fillStyle=wash; ctx.fillRect(-VW,-240,VW*3,VH+480);
 ctx.globalCompositeOperation='screen';
 ctx.save(); ctx.translate(fx,gy+4); ctx.scale(1,.2);                     // firelit trampled-snow clearing
 const cl=ctx.createRadialGradient(0,0,10,0,0,330*k);
 cl.addColorStop(0,`rgba(255,196,110,${.7*amt*fl})`); cl.addColorStop(.5,`rgba(255,140,60,${.22*amt})`); cl.addColorStop(1,'rgba(255,120,40,0)');
 ctx.fillStyle=cl; ctx.beginPath(); ctx.arc(0,0,330*k,0,6.283); ctx.fill(); ctx.restore();
 const sky=ctx.createRadialGradient(fx,gy-70*k,10,fx,gy-70*k,360*k);     // warm bloom lifting off the fire into the trees
 sky.addColorStop(0,`rgba(255,160,80,${.42*amt*fl})`); sky.addColorStop(1,'rgba(255,120,50,0)');
 ctx.fillStyle=sky; ctx.fillRect(fx-380*k,gy-440*k,760*k,470*k);
 if(!rm)for(let i=0;i<18;i++){                                             // embers: pure function of time, no allocation
  const ph=(t*.28+extHash(i*5.3))%1,ex=fx+(extHash(i*3.1)-.5)*84*k+Math.sin(t*1.6+i*2)*16*ph*k;
  ctx.fillStyle=`rgba(255,${150+extHash(i)*70|0},70,${(1-ph)*.9*amt})`;
  ctx.beginPath(); ctx.arc(ex,gy-34*k-ph*230*k,(1.1+extHash(i*7.7)*1.5)*(1-ph*.5),0,6.283); ctx.fill();
 }
 ctx.restore();
}
