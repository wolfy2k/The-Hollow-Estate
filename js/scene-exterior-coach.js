/* The Hollow Estate — Ještěd · js/scene-exterior-coach.js
   Outdoor object snow base, floating nameplates, spoked wheels and overturned manor coach.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Sculpted multi-lobe snowdrift that melts naturally into the road surface (never a flat oval). */
function extSnowBase(ctx,x,y,rx,ry=15){
 ctx.save();
 const g=ctx.createLinearGradient(0,y-ry*1.4,0,y+7);
 g.addColorStop(0,'#d4e7f8'); g.addColorStop(.48,'#6c8aa8');
 g.addColorStop(.82,'rgba(30,46,66,.85)'); g.addColorStop(1,'rgba(18,30,46,0)');
 ctx.fillStyle=g;
 ctx.beginPath();
 ctx.moveTo(x-rx,y+5);
 ctx.quadraticCurveTo(x-rx*.62,y-ry*.85,x-rx*.22,y-ry*.62);
 ctx.quadraticCurveTo(x+rx*.12,y-ry*1.12,x+rx*.52,y-ry*.58);
 ctx.quadraticCurveTo(x+rx*.82,y-ry*.42,x+rx,y+5);
 ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(226,242,255,.45)'; ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.moveTo(x-rx*.86,y); ctx.quadraticCurveTo(x-rx*.34,y-ry*.82,x+rx*.14,y-ry*.86);
 ctx.quadraticCurveTo(x+rx*.56,y-ry*.64,x+rx*.86,y+1); ctx.stroke();
 ctx.restore();
}
function extObjectLabel(ctx,t,label,x,y,k,isMs,hover,s){
 ctx.save(); ctx.textAlign='center';
 let txt=label;
 if(s&&s.curioChoice){
  const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
  if(hover)txt=hasItem?`Click · Use ${PROVISIONS[curio.item].n}`:'Click · Search Bare-handed';
 }
 let fs=13.5; ctx.font=`700 ${fs}px Cinzel,serif`;
 let tw=ctx.measureText(txt).width;
 if(tw>VW-44){ fs=Math.max(10.5,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`; tw=ctx.measureText(txt).width; }
 const ly=Math.max(L.stageTop+28,y-250*k);
 const lx=clamp(Math.max(x,errandPlateRight()+tw/2+9),tw/2+14,Math.max(tw/2+14,VW-tw/2-14)); // clear of the errand hero's plate
 ctx.fillStyle=hover?'rgba(74,56,24,.95)':isMs?'rgba(42,32,14,.90)':'rgba(4,7,12,.84)';
 ctx.beginPath(); ctx.roundRect(lx-tw/2-9,ly-17,tw+18,24,5); ctx.fill();
 if(s&&s.objectRect){ // the plate is wider than the object: tapping the label itself must work too
  const r=s.objectRect,x0=Math.min(r.x,lx-tw/2-9),y0=Math.min(r.y,ly-17);
  r.w=Math.max(r.x+r.w,lx+tw/2+9)-x0; r.h=Math.max(r.y+r.h,ly+7)-y0; r.x=x0; r.y=y0; }
 ctx.strokeStyle=hover?'#ffd76a':isMs?'#ffd76a':'rgba(201,164,92,.65)'; ctx.lineWidth=hover?2.2:1.5; ctx.stroke();
 ctx.fillStyle=hover?'#fffdf2':isMs?'#fff4cf':'#ffe9b8'; ctx.fillText(txt,lx,ly);
 ctx.fillStyle=hover?'#fff4c2':'#ffd76a'; ctx.font='900 16px Cinzel,serif';
 ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.8)';
 const my=ly+22+Math.sin(t*3)*2.5;
 ctx.strokeText('▼',x,my); ctx.fillText('▼',x,my);
 ctx.restore();
}
/** One boot print pressed into the snow, toes pointing right (the way the party walks): a single sole outline (toe, ball,
    narrow waist, rounded heel) seen at a low angle, with tread bars and a shadow offset under it. `sc` scales it. */
function extPrint(ctx,x,y,sc,fill,shadow){
 const sole=(ox,oy,col,tread)=>{ ctx.save(); ctx.translate(x+ox,y+oy); ctx.rotate(-.06); ctx.scale(sc*.66,sc*.56); ctx.fillStyle=col;
  ctx.beginPath(); ctx.moveTo(-10.5,-1.6);
  ctx.bezierCurveTo(-10.5,-3.6,-6.5,-3.8,-5,-3.2); ctx.bezierCurveTo(-3,-2.8,-1.5,-2.6,0,-3.3);   // heel and arch (top edge)
  ctx.bezierCurveTo(2.5,-4.6,8,-4.6,10,-1.8); ctx.bezierCurveTo(11.2,-.2,10.4,2.2,7.8,3.8);       // ball and toe
  ctx.bezierCurveTo(5,4.8,2,4.4,0,3.1); ctx.bezierCurveTo(-1.5,2,-3,2.2,-5,3);                    // inner arch
  ctx.bezierCurveTo(-7,3.8,-10.5,3.2,-10.5,-1.6); ctx.closePath(); ctx.fill();
  if(tread){ ctx.globalAlpha=.55; ctx.strokeStyle=tread; ctx.lineWidth=.9; ctx.beginPath(); // lugs across the forefoot
   for(const lx of [2.6,5.4,8]){ ctx.moveTo(lx,-3.2); ctx.lineTo(lx,3.2); } ctx.stroke(); }
  ctx.restore(); };
 sole(.9,1.5,shadow); sole(0,0,fill,shadow);
}
/** Roadside find: a trail of footprints in the snow leading on down the road into a pool of warm light, with a small
    "Continue road" tag above it. Stores its tap area in `s.onwardRect`; tapping runs `leaveCurio` (as the bottom-bar button). */
function extOnwardMarker(ctx,t,s){
 const k=clamp(L.sprite/272,.52,1.08),half=clamp(VW*.09,60,96),x=Math.min(VW*(PORTRAIT?.86:.935),VW-half-14);
 const gy=(PORTRAIT?EFLOOR+42:FLOOR)+8,hov=!!s.hoverOnward,ex=x+half;
 ctx.save(); ctx.textAlign='center';
 sceneLight(x+half*.3,gy,half*2+30,70*k+30,ctx.globalAlpha*(hov?1:.85)); // a pool of light out of the darkness
 const gl=ctx.createRadialGradient(ex,gy,3,ex,gy,half*1.5);
 gl.addColorStop(0,`rgba(255,200,100,${hov?.34:.24})`); gl.addColorStop(1,'rgba(255,200,100,0)');
 ctx.fillStyle=gl; ctx.beginPath(); ctx.ellipse(x+half*.4,gy,half*1.9,40,0,0,6.283); ctx.fill();
 for(let i=0;i<8;i++){ const f=1-i*.075,px=x-half+i*half*2/7,py=gy+(i%2?-5:5)*f;
  const w=reducedMotion()?.6:Math.max(0,Math.sin(t*3-i*.8)),a=(hov?.5:.32)+.4*w; // a soft wave runs down the trail
  extPrint(ctx,px,py,f*1.25,`rgba(${hov?'255,236,190':'214,230,246'},${a})`,'rgba(8,12,20,.55)'); }
 ctx.font='700 12px Cinzel,serif'; const txt='Continue road',tw=ctx.measureText(txt).width,ly=gy-26;
 ctx.fillStyle=hov?'rgba(74,56,24,.95)':'rgba(4,7,12,.6)'; ctx.beginPath(); ctx.roundRect(x-tw/2-8,ly-14,tw+16,21,5); ctx.fill();
 ctx.strokeStyle=hov?'#ffd76a':'rgba(201,164,92,.4)'; ctx.lineWidth=hov?2:1; ctx.stroke();
 ctx.fillStyle=hov?'#fffdf2':'rgba(255,233,184,.8)'; ctx.fillText(txt,x,ly);
 const x0=Math.max(0,Math.min(x-half-12,x-tw/2-8)),x1=Math.min(VW,Math.max(ex+14,x+tw/2+8));
 s.onwardRect={x:x0,y:ly-18,w:x1-x0,h:gy+16-(ly-18)};
 ctx.restore();
}
/* Helper: draw a detailed spoked iron-rimmed carriage wheel. */
function extWheel(ctx,cx,cy,r,spokes=10,rot=0){
 ctx.save(); ctx.translate(cx,cy); ctx.rotate(rot);
 ctx.strokeStyle='#12161d'; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.6; ctx.beginPath(); ctx.arc(0,0,r-1,0,6.283); ctx.stroke();
 ctx.strokeStyle='rgba(205,228,248,.32)'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(0,0,r+2.5,-Math.PI*.85,-Math.PI*.15); ctx.stroke();
 ctx.strokeStyle='#2f1f10'; ctx.lineWidth=2.3;
 for(let i=0;i<spokes;i++){
  const a=i*Math.PI*2/spokes;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke();
 }
 ctx.fillStyle='#24180c'; ctx.strokeStyle='#b4904a'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.arc(0,0,r*.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}
/* 1. Overturned Manor Coach: the village carriage body (baked, campCarriageSprite) pitched into the drift on a
   broken front wheel, rear wheel in the air, a dark cracked window, the spilled trunk and the snapped shaft. */
function extPropCoach(ctx,t,x,y){
 extCoachTrunk(ctx,x-108,y-9);
 ctx.save(); ctx.lineCap='round'; // snapped shaft lying in front of the coach
 ctx.strokeStyle='#120c07'; ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(x-148,y+2); ctx.lineTo(x-74,y-18); ctx.stroke();
 ctx.strokeStyle='#4a321d'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(x-147,y); ctx.lineTo(x-75,y-20); ctx.stroke();
 ctx.restore();
 ctx.save(); ctx.translate(x+8,y-4); ctx.rotate(-.3);
 ctx.strokeStyle='#100c08'; ctx.lineWidth=5; ctx.lineCap='round';          // undercarriage: perch and leaf springs
 ctx.beginPath(); ctx.moveTo(-58,-26); ctx.lineTo(60,-26); ctx.stroke();
 ctx.strokeStyle='#2a2b2e'; ctx.lineWidth=2.4;
 for(const sx of [-44,46]){ ctx.beginPath(); ctx.moveTo(sx-20,-31); ctx.quadraticCurveTo(sx,-21,sx+20,-31); ctx.stroke(); }
 const sp=campCarriageSprite(); ctx.drawImage(sp,-130,-172,sp.width/CAMP_PX,sp.height/CAMP_PX);
 ctx.fillStyle='#0a1019'; ctx.strokeStyle='#8a7040'; ctx.lineWidth=2;      // dark, cracked window
 ctx.beginPath(); ctx.roundRect(-22,-98,44,30,4); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(176,214,244,.42)'; ctx.lineWidth=1; ctx.beginPath();
 for(const [ex,ey] of [[-20,-95],[4,-97],[-14,-70],[19,-77]]){ ctx.moveTo(-8,-84); ctx.lineTo(ex,ey); }
 ctx.stroke();
 const cw=extSway(t,.9)*3+extKick(t)*5; // the torn curtain stirs in the draught
 ctx.fillStyle='rgba(92,26,30,.82)'; ctx.beginPath(); ctx.moveTo(10,-97); ctx.lineTo(21,-97); ctx.lineTo(21+cw,-62);
 ctx.lineTo(17+cw*1.3,-68); ctx.lineTo(13+cw,-60); ctx.quadraticCurveTo(12+cw*.5,-80,10,-97); ctx.fill();   // torn curtain
 ctx.fillStyle='#242a34'; ctx.fillRect(55,-102,10,14);                     // the coach lamp, long dark
 ctx.fillStyle='rgba(120,140,160,.3)'; ctx.fillRect(57,-99,6,9);
 extWheel(ctx,46,-24,30,10,extSway(t,1.4)*.6+extSpin(t)); // the wheel in the air rocks on its axle when the wind takes it
 extBrokenWheel(ctx,-44,-24,30);
 ctx.restore();
 extSnowBase(ctx,x,y,118,18); extSpindrift(ctx,t,x,y,110,5); extPuff(ctx,t,x,y,110);
 extGlints(ctx,t,x,y,[[-96,-24,.2],[40,-140,.6],[-104,-24,.85]]);
}
/** A wheel with a smashed arc: rim and spokes missing on one side, splinters at the break. */
function extBrokenWheel(ctx,cx,cy,r){
 ctx.save(); ctx.translate(cx,cy); ctx.lineCap='round';
 const a0=Math.PI*.35,a1=Math.PI*1.75;
 ctx.strokeStyle='#12161d'; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(0,0,r,a0,a1); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.6; ctx.beginPath(); ctx.arc(0,0,r-1,a0,a1); ctx.stroke();
 ctx.strokeStyle='#2f1f10'; ctx.lineWidth=2.3;
 for(let i=0;i<10;i++){ const a=i*Math.PI/5; if(a<a0-.1||a>a1+.1)continue;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke(); }
 ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(.2)*r*.55,Math.sin(.2)*r*.55);
 ctx.lineTo(Math.cos(.28)*r*.62,Math.sin(.28)*r*.5); ctx.stroke();                           // snapped spoke
 ctx.fillStyle='#24180c'; ctx.strokeStyle='#8a7040'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.arc(0,0,r*.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}
/** The spilled luggage trunk: iron-bound lid, brass corners, grain and a cap of snow. */
function extCoachTrunk(ctx,x,y){
 ctx.save(); ctx.translate(x,y); ctx.rotate(.14);
 const tk=ctx.createLinearGradient(-24,-18,24,12); tk.addColorStop(0,'#4d331e'); tk.addColorStop(1,'#1a1009');
 ctx.fillStyle=tk; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.roundRect(-24,-17,48,29,3); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(12,7,3,.5)'; ctx.lineWidth=.9;
 for(const gy of [-10,-2,6]){ ctx.beginPath(); ctx.moveTo(-22,gy); ctx.quadraticCurveTo(0,gy+1.5,22,gy-.5); ctx.stroke(); }
 ctx.strokeStyle='#14171d'; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(-24,-7); ctx.lineTo(24,-7);
 ctx.moveTo(-13,-17); ctx.lineTo(-13,12); ctx.moveTo(13,-17); ctx.lineTo(13,12); ctx.stroke();
 ctx.fillStyle='#8a7040'; for(const [cx0,cy0] of [[-24,-17],[20,-17],[-24,8],[20,8]])ctx.fillRect(cx0,cy0,4,4);
 ctx.fillStyle='#1a1d24'; ctx.fillRect(-3,-9,6,5);
 ctx.fillStyle='rgba(226,238,252,.85)'; ctx.beginPath(); ctx.moveTo(-25,-16);
 ctx.quadraticCurveTo(-6,-23,25,-17); ctx.quadraticCurveTo(4,-14,-25,-16); ctx.fill();
 ctx.restore();
}
