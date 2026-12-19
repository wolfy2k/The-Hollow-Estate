/* The Hollow Estate — Ještěd · js/scene-props-rooms.js
   Interior curio, rest and boss room canvas props (grave, dining table, confessional, rubble, cot, Steward keys).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Snowdrift grave with a weathered headstone and memorial taper. */
function propGrave(ctx,t,x,y){
  ctx.save();
  // weathered stone headstone with bevel, crack, and ink contour
  const sg2=ctx.createLinearGradient(x-26,0,x+26,0);
  sg2.addColorStop(0,'#8d9db0');sg2.addColorStop(.5,'#5e6e82');sg2.addColorStop(1,'#384556');
  ctx.fillStyle=sg2;
  ctx.beginPath();ctx.moveTo(x-25,y-22);ctx.lineTo(x-25,y-146);
  ctx.arc(x,y-146,25,Math.PI,0);ctx.lineTo(x+25,y-22);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(8,10,14,.9)';ctx.lineWidth=2.4;ctx.stroke();
  // inner carved border and weathered fracture
  ctx.strokeStyle='rgba(24,32,44,.65)';ctx.lineWidth=1.6;
  ctx.strokeRect(x-17,y-136,34,94);
  ctx.beginPath();ctx.moveTo(x-8,y-164);ctx.lineTo(x+4,y-118);ctx.lineTo(x-5,y-82);ctx.stroke();
  ctx.strokeStyle='rgba(220,234,248,.22)';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(x-22,y-144);ctx.arc(x,y-144,22,Math.PI,Math.PI*1.65);ctx.stroke();
  // layered snowdrift mound in front of the base
  const mg=ctx.createLinearGradient(0,y-58,0,y+2);
  mg.addColorStop(0,'#dceaf5');mg.addColorStop(.6,'#98b2c8');mg.addColorStop(1,'#526a82');
  ctx.fillStyle=mg;ctx.beginPath();ctx.ellipse(x,y-2,110,38,0,Math.PI,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(10,16,24,.65)';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='rgba(68,94,122,.42)';
  ctx.beginPath();ctx.ellipse(x-30,y-14,56,15,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='rgba(232,244,252,.72)';
  ctx.beginPath();ctx.ellipse(x,y-168,26,7,0,Math.PI,0);ctx.fill();
  // memorial lantern/candle beside the grave
  ctx.fillStyle='#cfc09e';ctx.strokeStyle='rgba(8,10,14,.8)';ctx.lineWidth=1.5;
  ctx.fillRect(x+44,y-76,11,42);ctx.strokeRect(x+44,y-76,11,42);
  const ff=flameFlicker(t,.4),fl=ctx.createRadialGradient(x+49.5,y-86,2,x+49.5,y-86,32*ff);
  fl.addColorStop(0,`rgba(255,215,120,${.88*Math.min(1,ff)})`);fl.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=fl;
  ctx.beginPath();ctx.arc(x+49.5,y-86,32*ff,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#ffe89c';ctx.beginPath();ctx.ellipse(x+49.5+Math.sin(t*3.1)*.5,y-84,3.5,6.5*ff,0,0,6.283);ctx.fill();
  propGroundMist(ctx,t,x,y,100,7);
  ctx.restore();
}
/* Dining table set for twelve, draped linen and flickering candles. */
function propTable(ctx,t,x,y){
  ctx.save();
  // carved dark oak legs and stretcher
  const wood=ctx.createLinearGradient(x-108,y-94,x+108,y);
  wood.addColorStop(0,'#46311d');wood.addColorStop(.5,'#2d1f12');wood.addColorStop(1,'#181008');
  ctx.fillStyle=wood;ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.2;
  for(const lx of [x-96,x+82]){ctx.fillRect(lx,y-80,14,80);ctx.strokeRect(lx,y-80,14,80);}
  ctx.fillRect(x-86,y-28,172,8);ctx.strokeRect(x-86,y-28,172,8);
  ctx.fillRect(x-110,y-96,220,16);ctx.strokeRect(x-110,y-96,220,16);
  // draped ivory tablecloth with folded overhang pleats
  const cl=ctx.createLinearGradient(0,y-106,0,y-68);
  cl.addColorStop(0,'#dfd3b4');cl.addColorStop(.4,'#b9ab8a');cl.addColorStop(1,'#746a55');
  ctx.fillStyle=cl;
  ctx.beginPath();ctx.moveTo(x-108,y-104);ctx.lineTo(x+108,y-104);ctx.lineTo(x+108,y-74);
  for(let i=4;i>=-4;i--)ctx.quadraticCurveTo(x+i*24+12,y-66,x+i*24,y-76);
  ctx.lineTo(x-108,y-74);ctx.closePath();ctx.fill();ctx.stroke();
  // tarnished pewter plates and flickering taper candles
  for(let i=0;i<4;i++){const cx=x-78+i*52;
   ctx.fillStyle='#96a2b2';ctx.strokeStyle='rgba(8,10,14,.75)';ctx.lineWidth=1.4;
   ctx.beginPath();ctx.ellipse(cx+18,y-106,14,4.2,0,0,6.283);ctx.fill();ctx.stroke();
   ctx.fillStyle='#5c5040';ctx.fillRect(cx-5,y-108,10,4);
   ctx.fillStyle='#ece0be';ctx.fillRect(cx-3,y-134,6,26);ctx.strokeRect(cx-3,y-134,6,26);
   const fl=.88+.16*Math.sin(t*6.5+i*2);
   const cg=ctx.createRadialGradient(cx,y-142,2,cx,y-142,40*fl);
   cg.addColorStop(0,'rgba(255,212,124,.92)');cg.addColorStop(1,'rgba(255,150,50,0)');
   ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
   ctx.beginPath();ctx.arc(cx,y-142,40*fl,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
   ctx.fillStyle='#fff0b8';ctx.beginPath();ctx.ellipse(cx,y-140,2.5,5,0,0,6.283);ctx.fill();}
  ctx.restore();
}
/* Confessional booth with paneled oak, gilt gable, and pleated curtain. */
function propConfessional(ctx,t,x,y){
  ctx.save();
  const oak=ctx.createLinearGradient(x-72,0,x+72,0);
  oak.addColorStop(0,'#3a2714');oak.addColorStop(.5,'#25180b');oak.addColorStop(1,'#140c05');
  ctx.fillStyle=oak;ctx.fillRect(x-70,y-238,140,238);
  ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.6;ctx.strokeRect(x-70,y-238,140,238);
  // recessed timber moldings + gable pediment
  ctx.strokeStyle='#7a5c2c';ctx.lineWidth=3.5;ctx.strokeRect(x-64,y-232,128,226);
  ctx.beginPath();ctx.moveTo(x-74,y-238);ctx.lineTo(x,y-286);ctx.lineTo(x+74,y-238);ctx.closePath();
  ctx.fillStyle='#2e1e0e';ctx.fill();ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.6;ctx.stroke();
  ctx.strokeStyle='#8e6c34';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-64,y-240);ctx.lineTo(x,y-278);ctx.lineTo(x+64,y-240);ctx.stroke();
  // dark booth interior + pleated crimson curtain
  ctx.fillStyle='#060406';ctx.fillRect(x-38,y-216,76,214);
  const sway=Math.sin(t*1.6)*6;
  const cg=ctx.createLinearGradient(x-36,0,x+36,0);
  cg.addColorStop(0,'#2d0912');cg.addColorStop(.3,'#5c1828');cg.addColorStop(.55,'#380d18');
  cg.addColorStop(.8,'#541624');cg.addColorStop(1,'#24070e');
  ctx.fillStyle=cg;ctx.beginPath();
  ctx.moveTo(x-36,y-216);ctx.quadraticCurveTo(x-12+sway,y-114,x-32+sway,y-2);
  ctx.lineTo(x+32+sway,y-2);ctx.quadraticCurveTo(x+12+sway,y-114,x+36,y-216);ctx.closePath();
  ctx.fill();ctx.strokeStyle='rgba(6,4,6,.85)';ctx.lineWidth=2;ctx.stroke();
  // gilt cross finial
  ctx.strokeStyle='#d4b064';ctx.lineWidth=3.2;
  ctx.beginPath();ctx.moveTo(x,y-275);ctx.lineTo(x,y-246);ctx.moveTo(x-10,y-264);ctx.lineTo(x+10,y-264);ctx.stroke();
  ctx.restore();
}
/* Rubble-choked doorway with faceted masonry, broken beam, and snow cap. */
function propRubble(ctx,t,x,y){
  ctx.save();
  // jutting splintered timber beam behind the masonry
  ctx.fillStyle='#352414';ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(x-64,y-36);ctx.lineTo(x+58,y-112);ctx.lineTo(x+66,y-98);ctx.lineTo(x-52,y-22);ctx.closePath();
  ctx.fill();ctx.stroke();
  // faceted stone blocks with directional light bevels and ink contours
  [{dx:-84,dy:0,w:74,h:56,c1:'#4d5c70',c2:'#293342'},{dx:-32,dy:0,w:88,h:88,c1:'#56667c',c2:'#2d3848'},
   {dx:32,dy:0,w:74,h:64,c1:'#445266',c2:'#232c3a'},{dx:-10,dy:-66,w:62,h:54,c1:'#5d6e84',c2:'#313c4e'}].forEach(b=>{
   const sg=ctx.createLinearGradient(x+b.dx,y+b.dy-b.h,x+b.dx+b.w,y+b.dy);
   sg.addColorStop(0,b.c1);sg.addColorStop(1,b.c2);
   ctx.fillStyle=sg;
   ctx.beginPath();ctx.moveTo(x+b.dx,y+b.dy);ctx.lineTo(x+b.dx+b.w*.26,y+b.dy-b.h);
   ctx.lineTo(x+b.dx+b.w*.76,y+b.dy-b.h*.82);ctx.lineTo(x+b.dx+b.w,y+b.dy-b.h*.46);ctx.lineTo(x+b.dx+b.w,y+b.dy);ctx.closePath();
   ctx.fill();ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.2;ctx.stroke();
   ctx.strokeStyle='rgba(210,228,245,.2)';ctx.lineWidth=1.4;
   ctx.beginPath();ctx.moveTo(x+b.dx+b.w*.26,y+b.dy-b.h+2);ctx.lineTo(x+b.dx+b.w*.76,y+b.dy-b.h*.82+2);ctx.stroke(); });
  ctx.fillStyle='rgba(212,232,248,.58)';
  ctx.beginPath();ctx.ellipse(x+18,y-114,22,5.5,.15,Math.PI,0);ctx.fill();
  ctx.beginPath();ctx.ellipse(x+10,y-86,28,5,-.08,Math.PI,0);ctx.fill();
  propDust(ctx,t,x,y-40,90,110,3);
  ctx.restore();
}
/* Servants' rest: a carved wooden cot, rumpled blanket, and bedside candle. */
function propRest(ctx,t,x,y){
  ctx.save();
  const oak=ctx.createLinearGradient(x-106,y-106,x+106,y);
  oak.addColorStop(0,'#4b341e');oak.addColorStop(.5,'#2f2012');oak.addColorStop(1,'#181008');
  ctx.fillStyle=oak;ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.2;
  // headboard, footboard, and side rail
  ctx.fillRect(x-104,y-108,14,108);ctx.strokeRect(x-104,y-108,14,108);
  ctx.fillRect(x+90,y-86,14,86);ctx.strokeRect(x+90,y-86,14,86);
  ctx.fillRect(x-104,y-58,208,16);ctx.strokeRect(x-104,y-58,208,16);
  // mattress, linen pillow, and folded wool blanket
  const mat=ctx.createLinearGradient(0,y-78,0,y-56);
  mat.addColorStop(0,'#6e7e98');mat.addColorStop(1,'#3c495e');
  ctx.fillStyle=mat;ctx.fillRect(x-92,y-76,184,19);ctx.strokeRect(x-92,y-76,184,19);
  const pil=ctx.createLinearGradient(x-92,y-94,x-40,y-74);
  pil.addColorStop(0,'#ede2c6');pil.addColorStop(1,'#a89c80');
  ctx.fillStyle=pil;ctx.beginPath();ctx.roundRect(x-92,y-93,52,19,7);ctx.fill();ctx.stroke();
  const blk=ctx.createLinearGradient(0,y-84,0,y-50);
  blk.addColorStop(0,'#3f5676');blk.addColorStop(.6,'#273850');blk.addColorStop(1,'#182436');
  ctx.fillStyle=blk;ctx.beginPath();ctx.roundRect(x-44,y-82,134,30,6);ctx.fill();ctx.stroke();
  // bedside crate + flickering candle
  ctx.fillStyle='#2a1d11';ctx.fillRect(x+112,y-68,32,68);ctx.strokeRect(x+112,y-68,32,68);
  ctx.fillStyle='#efe2be';ctx.fillRect(x+125,y-102,6,34);ctx.strokeRect(x+125,y-102,6,34);
  const ff=flameFlicker(t,2.2),cg=ctx.createRadialGradient(x+128,y-114,2,x+128,y-114,86*ff);
  cg.addColorStop(0,`rgba(255,204,114,${.85*Math.min(1,ff)})`);cg.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
  ctx.beginPath();ctx.arc(x+128,y-114,86*ff,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#fff0b8';ctx.beginPath();ctx.ellipse(x+128+Math.sin(t*3.4)*.6,y-108,3,6*ff,0,0,6.283);ctx.fill();
  ctx.restore();
}
/* The Steward's ring of keys. */
/** The jailer's / Steward's keys on a standing rack: each swings a little on its hook. */
function propBoss(ctx,t,x,y){ const top=y-176,rm=reducedMotion();
  const bar=(lw,c)=>{ ctx.strokeStyle=c; ctx.lineWidth=lw; ctx.beginPath();
   for(const s of [-1,1]){ ctx.moveTo(x+s*92,y+4); ctx.lineTo(x+s*88,top-12); 
    ctx.moveTo(x+s*112,y+6); ctx.lineTo(x+s*91,y-26); ctx.lineTo(x+s*74,y+6); }
   ctx.moveTo(x-102,top); ctx.lineTo(x+102,top); ctx.moveTo(x-91,y-52); ctx.lineTo(x+91,y-52); ctx.stroke(); };
  ctx.lineCap='round'; ctx.lineJoin='round'; bar(14,'#07090d'); bar(10,'#4a3425');
  ctx.save(); ctx.translate(-1.5,-2); bar(1.4,'rgba(214,170,118,.35)');
  ctx.restore();
  for(let i=0;i<5;i++){ ctx.save(); ctx.translate(x-70+i*35,top+6); ctx.rotate(rm?0:Math.sin(t*1.3+i*1.7)*.05);
   for(const [lw,c] of [[7,'#07090d'],[4,'#b8924a']]){ ctx.strokeStyle=String(c); ctx.lineWidth=Number(lw); ctx.beginPath();
    ctx.moveTo(0,-4); ctx.lineTo(0,6); ctx.moveTo(11,17); ctx.arc(0,17,11,0,6.283); ctx.moveTo(0,28); ctx.lineTo(0,66); ctx.lineTo(12,66);
    ctx.moveTo(0,54); ctx.lineTo(10,54); ctx.stroke(); }
   ctx.restore(); }
}
