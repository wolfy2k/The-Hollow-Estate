/* The Hollow Estate — Ještěd · js/scene-props.js
   Canvas doors and room objects (curios) for the exploration scene.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawRoomObject(ctx,t,roomId,off,interactive,alpha=1){ const s=scene();
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 if(interactive)s.objectRect=null;
 const active=(room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared;
 if(!active&&room.type!=='boss')return;
 if(alpha<=.01)return; // furniture scrolls/fades with its room only
 if(off==null)off=s.doorOff;
 const x=(room.type==='boss'?(PORTRAIT?VW*.5:VW*.8):(PORTRAIT?VW*.5:VW*.765))+off,y=L.objFloor;
 if(x<-240||x>VW+240)return;
 ctx.save();ctx.globalAlpha*=alpha;
 const k=clamp(L.sprite/272,.52,1.18);
 const clickOk=interactive&&(active||(room.type==='boss'&&!room.cleared));
 if(clickOk){
  let lyTop=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)lyTop=Math.max(lyTop,s.doorLabelBottom+26);
  const ry=Math.min(y-250*k,lyTop-22);
  s.objectRect={x:x-100*k,y:ry,w:200*k,h:(y+14)-ry};
 }
 const hover=clickOk&&!!s.hoverObj;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-110*k,8,x,y-110*k,(hover?230:210)*k);
  og.addColorStop(0,`rgba(255,190,100,${(hover?.32:.16)+.07*pulse})`);og.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-110*k,(hover?230:210)*k,0,6.283);ctx.fill();ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=hover?'#ffd76a':`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=(hover?3.4:2.4)/k; // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,hover?98:92,hover?20:18,0,0,6.283);ctx.stroke();}
 // soft ground shadow (a gradient, not shadowBlur on every shape)
 ctx.save();ctx.translate(x,y+8);ctx.scale(1,.16);
 const osh=ctx.createRadialGradient(0,0,8,0,0,120);
 osh.addColorStop(0,'rgba(0,0,0,.7)');osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh;ctx.beginPath();ctx.arc(0,0,120,0,6.283);ctx.fill();ctx.restore();
 const kind=room.type==='treasure'?'chest':room.type==='rest'?'rest':room.type==='boss'?'boss':
  /Strongbox/.test(room.curio)?'chest':/Portrait/.test(room.curio)?'portrait':
  /Grave/.test(room.curio)?'grave':/Table/.test(room.curio)?'table':
  /Confessional/.test(room.curio)?'confessional':/Rubble/.test(room.curio)?'rubble':'chest';
 if(kind==='chest'){
  propChest(ctx,x,y);
 }
 else if(kind==='portrait'){
  propPortrait(ctx,x,y);
 }
 else if(kind==='grave'){
  propGrave(ctx,x,y);
 }
 else if(kind==='table'){
  propTable(ctx,t,x,y);
 }
 else if(kind==='confessional'){
  propConfessional(ctx,t,x,y);
 }
 else if(kind==='rubble'){
  propRubble(ctx,x,y);
 }
 else if(kind==='rest'){
  propRest(ctx,x,y);
 }
 else if(kind==='boss'){
  propBoss(ctx,t,x,y);
 }
 propGrade(ctx,room,x,y);
 ctx.restore();
 objectLabel(ctx,t,s,room,x,y,k,active,interactive);
 ctx.restore();
}
/* Strongbox / treasure chest. */
function propChest(ctx,x,y){
  ctx.save();
  // domed lid + body with layered wood shading and ink contour
  const cg2=ctx.createLinearGradient(x-72,y-148,x+72,y);
  cg2.addColorStop(0,'#634627');cg2.addColorStop(.45,'#3d2a16');cg2.addColorStop(1,'#1a1007');
  ctx.fillStyle=cg2;
  ctx.beginPath();ctx.moveTo(x-72,y);ctx.lineTo(x-72,y-78);
  ctx.arc(x,y-78,72,Math.PI,0);ctx.lineTo(x+72,y);ctx.closePath();ctx.fill();
  // vertical plank seams + subtle lid curvature shade
  ctx.strokeStyle='rgba(8,6,4,.65)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*28,y-144+Math.abs(i)*10);ctx.lineTo(x+i*28,y);ctx.stroke();}
  const lidSh=ctx.createLinearGradient(0,y-150,0,y-78);
  lidSh.addColorStop(0,'rgba(255,220,160,.16)');lidSh.addColorStop(.6,'rgba(0,0,0,0)');lidSh.addColorStop(1,'rgba(0,0,0,.38)');
  ctx.fillStyle=lidSh;ctx.beginPath();ctx.arc(x,y-78,72,Math.PI,0);ctx.fill();
  // wrought-iron straps with beveled metallic highlight + rivets
  const ig=ctx.createLinearGradient(x-72,0,x+72,0);
  ig.addColorStop(0,'#2b323e');ig.addColorStop(.5,'#191e27');ig.addColorStop(1,'#10141c');
  ctx.fillStyle=ig;ctx.fillRect(x-72,y-84,144,12);
  ctx.fillRect(x-58,y-142,13,142);ctx.fillRect(x+45,y-142,13,142);
  ctx.fillStyle='rgba(190,205,225,.2)';ctx.fillRect(x-71,y-84,142,2);
  ctx.fillStyle='#556074';
  for(const rx of [x-51.5,x+51.5])for(const ry of [y-120,y-96,y-58,y-22]){
   ctx.beginPath();ctx.arc(rx,ry,2,0,6.283);ctx.fill();}
  // brass lockplate and keyhole
  const bg=ctx.createLinearGradient(x-12,y-98,x+12,y-50);
  bg.addColorStop(0,'#e8c878');bg.addColorStop(.5,'#b58d42');bg.addColorStop(1,'#6d501d');
  ctx.fillStyle=bg;ctx.strokeStyle='rgba(8,6,4,.9)';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.roundRect(x-11,y-96,22,42,4);ctx.fill();ctx.stroke();
  ctx.fillStyle='#100c08';ctx.beginPath();ctx.arc(x,y-76,3.5,0,6.283);ctx.fill();
  ctx.fillRect(x-1.8,y-75,3.6,10);
  // outer ink contour + organic frost clusters along crown
  ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(x-72,y);ctx.lineTo(x-72,y-78);
  ctx.arc(x,y-78,72,Math.PI,0);ctx.lineTo(x+72,y);ctx.closePath();ctx.stroke();
  ctx.fillStyle='rgba(205,228,246,.42)';
  ctx.beginPath();ctx.ellipse(x-30,y-142,20,4.5,-.22,0,6.283);
  ctx.ellipse(x+26,y-143,18,4,.2,0,6.283);ctx.fill();
  ctx.restore();
}
/* Ancestor's portrait. */
function propPortrait(ctx,x,y){
  ctx.save();
  // wall shadow + ornate stepped gilt frame
  ctx.fillStyle='rgba(2,4,8,.55)';ctx.fillRect(x-60,y-248,132,184);
  const fg=ctx.createLinearGradient(x-68,y-256,x+68,y-70);
  fg.addColorStop(0,'#9c7a3c');fg.addColorStop(.35,'#d4b064');fg.addColorStop(.7,'#7d5e28');fg.addColorStop(1,'#4d3714');
  ctx.fillStyle=fg;ctx.fillRect(x-68,y-256,136,186);
  ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.6;ctx.strokeRect(x-68,y-256,136,186);
  ctx.strokeStyle='rgba(255,232,170,.35)';ctx.lineWidth=1.5;ctx.strokeRect(x-63,y-251,126,176);
  // recessed dark oil-painting canvas
  const cv=ctx.createRadialGradient(x,y-178,12,x,y-164,86);
  cv.addColorStop(0,'#2c3848');cv.addColorStop(.7,'#171f2b');cv.addColorStop(1,'#0b0f16');
  ctx.fillStyle=cv;ctx.fillRect(x-52,y-240,104,154);
  ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.5;ctx.strokeRect(x-52,y-240,104,154);
  // painted coat, collar, and gaunt face
  const coat=ctx.createLinearGradient(x-42,y-140,x+42,y-86);
  coat.addColorStop(0,'#2e3748');coat.addColorStop(.5,'#1d2430');coat.addColorStop(1,'#10141c');
  ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(x-42,y-86);ctx.quadraticCurveTo(x,y-146,x+42,y-86);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c4b9a0';ctx.beginPath();ctx.moveTo(x-12,y-146);ctx.lineTo(x,y-126);ctx.lineTo(x+12,y-146);ctx.closePath();ctx.fill();
  const face=ctx.createRadialGradient(x-6,y-190,4,x,y-182,34);
  face.addColorStop(0,'#dfd3b8');face.addColorStop(.7,'#b0a284');face.addColorStop(1,'#6d624d');
  ctx.fillStyle=face;ctx.beginPath();ctx.ellipse(x,y-182,25,34,0,0,6.283);ctx.fill();
  ctx.strokeStyle='rgba(10,12,16,.7)';ctx.lineWidth=1.6;ctx.stroke();
  // hollow shadowed eye sockets + gaunt mouth
  ctx.fillStyle='#0d1118';
  ctx.beginPath();ctx.ellipse(x-9.5,y-189,5.2,6.5,0,0,6.283);ctx.ellipse(x+9.5,y-189,5.2,6.5,0,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(220,235,255,.35)';
  ctx.beginPath();ctx.arc(x-9,y-190,1.2,0,6.283);ctx.arc(x+10,y-190,1.2,0,6.283);ctx.fill();
  ctx.strokeStyle='rgba(20,16,12,.7)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(x-8,y-164);ctx.quadraticCurveTo(x,y-167,x+8,y-164);ctx.stroke();
  ctx.restore();
}
/* Snowdrift grave with a weathered headstone and memorial taper. */
function propGrave(ctx,x,y){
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
  const fl=ctx.createRadialGradient(x+49.5,y-86,2,x+49.5,y-86,32);
  fl.addColorStop(0,'rgba(255,215,120,.88)');fl.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=fl;
  ctx.beginPath();ctx.arc(x+49.5,y-86,32,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#ffe89c';ctx.beginPath();ctx.ellipse(x+49.5,y-84,3.5,6.5,0,0,6.283);ctx.fill();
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
function propRubble(ctx,x,y){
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
  ctx.restore();
}
/* Servants' rest: a carved wooden cot, rumpled blanket, and bedside candle. */
function propRest(ctx,x,y){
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
  const cg=ctx.createRadialGradient(x+128,y-114,2,x+128,y-114,86);
  cg.addColorStop(0,'rgba(255,204,114,.85)');cg.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
  ctx.beginPath();ctx.arc(x+128,y-114,86,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#fff0b8';ctx.beginPath();ctx.ellipse(x+128,y-108,3,6,0,0,6.283);ctx.fill();
  ctx.restore();
}
/* The Steward's ring of keys. */
function propBoss(ctx,t,x,y){
  ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=4;
  for(let i=0;i<5;i++){const kx=x-70+i*36,ky=y-300+Math.sin(t*2+i)*4;
   ctx.beginPath();ctx.arc(kx,ky,11,0,6.283);ctx.stroke();
   ctx.beginPath();ctx.moveTo(kx,ky+11);ctx.lineTo(kx,ky+44);ctx.lineTo(kx+12,ky+44);
   ctx.moveTo(kx,ky+32);ctx.lineTo(kx+10,ky+32);ctx.stroke();}
}
/* Grade the prop into the room: dusk vignette and the lantern's warm light. */
function propGrade(ctx,room,x,y){
 // grade the prop into the room: a soft dusk vignette over its body and the
 // lantern's warm light on the side the party stands (feathered, no edges)
 if(room.type!=='boss'){ const cxp=x,cyp=y-96;
  const pv=ctx.createRadialGradient(cxp,cyp,10,cxp,cyp,150);
  pv.addColorStop(0,'rgba(4,8,14,.20)');pv.addColorStop(.7,'rgba(4,8,14,.10)');pv.addColorStop(1,'rgba(4,8,14,0)');
  ctx.fillStyle=pv;ctx.fillRect(cxp-150,cyp-150,300,300);
  ctx.save();ctx.globalCompositeOperation='screen';
  const lx0=x-76,pl=ctx.createRadialGradient(lx0,cyp,6,lx0,cyp,130);
  pl.addColorStop(0,'rgba(255,196,120,.16)');pl.addColorStop(1,'rgba(255,196,120,0)');
  ctx.fillStyle=pl;ctx.fillRect(lx0-130,cyp-130,260,260);ctx.restore(); }
}
/* Name plate above the interactive object, measured to fit and kept clear of the door plaques. */
function objectLabel(ctx,t,s,room,x,y,k,active,interactive){
 if(active&&interactive){ ctx.textAlign='center';
  const hover=!!s.hoverObj;
  let label=room.type==='treasure'?'The Strongroom':room.type==='rest'?'A Servants’ Rest':room.curio;
  if(s.curioChoice&&hover){
   const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
   label=hasItem?`Click · Use ${PROVISIONS[curio.item].n}`:'Click · Search Bare-handed';
  }
  // measured to fit the screen, and kept clear of the door plaques above
  let fs=14.5; ctx.font=`700 ${fs}px Cinzel,serif`;
  let tw=ctx.measureText(label).width;
  if(tw>VW-44){ fs=Math.max(11,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`;
   tw=ctx.measureText(label).width; }
  let ly2=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)ly2=Math.max(ly2,s.doorLabelBottom+26);
  let lx2=clamp(x,tw/2+12,Math.max(tw/2+12,VW-tw/2-12));
  // when the party has walked up to the object in landscape, the front
  // hero's stat plate would cover the label — slide it clear to the right
  if(!PORTRAIT){ const frontRight=partyPos(0).x+clamp(L.spacing-8,56,112)/2+6;
   lx2=clamp(Math.max(lx2,frontRight+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); }
  ctx.fillStyle=hover?'rgba(74,56,24,.95)':'rgba(4,7,12,.82)';
  ctx.beginPath();ctx.roundRect(lx2-tw/2-9,ly2-18,tw+18,25,5);ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':'rgba(201,164,92,.65)';ctx.lineWidth=hover?2.2:1.5;ctx.stroke();
  ctx.fillStyle=hover?'#fffdf2':'#ffe9b8';ctx.fillText(label,lx2,ly2);
  // pointer under the plate, aimed at the object itself
  ctx.fillStyle=hover?'#fff4c2':'#ffd76a';ctx.font='900 17px Cinzel,serif';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';
  const markY=ly2+24+Math.sin(t*3)*2.5;
  ctx.strokeText('▼',x,markY);ctx.fillText('▼',x,markY); }
}
