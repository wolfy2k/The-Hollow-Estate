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
 if(active&&interactive)s.objectRect={x:x-90*k,y:y-250*k,w:180*k,h:260*k};
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-110*k,8,x,y-110*k,210*k);
  og.addColorStop(0,`rgba(255,190,100,${.16+.07*pulse})`);og.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-110*k,210*k,0,6.283);ctx.fill();ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=2.4/k; // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,92,18,0,0,6.283);ctx.stroke();}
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
  const cg2=ctx.createLinearGradient(x-72,y-150,x+72,y);
  cg2.addColorStop(0,'#5a4023');cg2.addColorStop(.5,'#3a2a18');cg2.addColorStop(1,'#20150b');
  ctx.fillStyle=cg2;ctx.fillRect(x-72,y-78,144,78);
  ctx.beginPath();ctx.arc(x,y-78,72,Math.PI,0);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*28,y-146+Math.abs(i)*10);ctx.lineTo(x+i*28,y);ctx.stroke();}
  ctx.fillStyle='#1c222c';ctx.fillRect(x-72,y-84,144,12);ctx.fillRect(x-58,y-150,13,150);ctx.fillRect(x+45,y-150,13,150);
  ctx.fillStyle='#c9a45c';ctx.fillRect(x-72,y-86,144,3);ctx.fillRect(x-9,y-96,18,44);
  ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(x,y-62,8,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(190,220,245,.8)';
  for(let i=0;i<6;i++)ctx.fillRect(x-66+i*24,y-146+((i*17)%14),4,22);
}
/* Ancestor's portrait. */
function propPortrait(ctx,x,y){
  ctx.fillStyle='#241a10';ctx.fillRect(x-64,y-252,128,178);
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=7;ctx.strokeRect(x-64,y-252,128,178);
  ctx.fillStyle='#2c3a4a';ctx.fillRect(x-52,y-240,104,154);
  ctx.fillStyle='#cbbfa4';ctx.beginPath();ctx.ellipse(x,y-182,27,36,0,0,6.283);ctx.fill();
  ctx.fillStyle='#10151f';ctx.beginPath();ctx.ellipse(x-10,y-190,5,7,0,0,6.283);ctx.ellipse(x+10,y-190,5,7,0,0,6.283);ctx.fill();
  ctx.fillStyle='#3a4658';ctx.beginPath();ctx.moveTo(x-38,y-86);ctx.quadraticCurveTo(x,y-140,x+38,y-86);ctx.closePath();ctx.fill();
}
/* Snowdrift grave with a headstone and a candle. */
function propGrave(ctx,x,y){
  const mg=ctx.createLinearGradient(0,y-64,0,y);
  mg.addColorStop(0,'#f2f8fc');mg.addColorStop(1,'#9db8cc');
  ctx.fillStyle=mg;
  ctx.beginPath();ctx.ellipse(x,y-4,112,42,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='rgba(120,160,190,.45)';
  ctx.beginPath();ctx.ellipse(x-34,y-18,58,17,0,Math.PI,0);ctx.fill();
  const sg2=ctx.createLinearGradient(x-24,0,x+24,0);
  sg2.addColorStop(0,'#aebccb');sg2.addColorStop(.55,'#7d8ea3');sg2.addColorStop(1,'#55657a');
  ctx.fillStyle=sg2;ctx.fillRect(x-23,y-148,46,112);
  ctx.beginPath();ctx.arc(x,y-148,23,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#3d4c61';ctx.lineWidth=3;ctx.strokeRect(x-23,y-148,46,112);
  ctx.strokeStyle='rgba(40,52,70,.75)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-8,y-162);ctx.lineTo(x+3,y-118);ctx.lineTo(x-5,y-84);ctx.stroke();
  ctx.fillStyle='rgba(230,242,250,.85)';
  ctx.beginPath();ctx.ellipse(x,y-166,27,8,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#d8c9a8';ctx.fillRect(x+44,y-78,12,42);
  ctx.beginPath();ctx.arc(x+50,y-86,12,0,6.283);ctx.fill();
  ctx.strokeStyle='#8a7a58';ctx.lineWidth=2;
  for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(x+50+i*7,y-94);ctx.lineTo(x+50+i*8,y-108);ctx.stroke();}
}
/* Dining table set for twelve, candles flickering. */
function propTable(ctx,t,x,y){
  ctx.fillStyle='#2e2114';ctx.fillRect(x-108,y-92,216,14);
  ctx.fillRect(x-96,y-78,12,78);ctx.fillRect(x+84,y-78,12,78);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-108,y-104,216,12);
  for(let i=0;i<4;i++){const cx=x-78+i*52;
   ctx.fillStyle='#f3e5c0';ctx.fillRect(cx-3,y-132,6,28);
   const fl=.88+.16*Math.sin(t*6.5+i*2);
   const cg=ctx.createRadialGradient(cx,y-140,2,cx,y-140,42*fl);
   cg.addColorStop(0,'rgba(255,210,120,.95)');cg.addColorStop(1,'rgba(255,150,50,0)');
   ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
   ctx.beginPath();ctx.arc(cx,y-140,42*fl,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
   ctx.fillStyle='#d8e2f0';ctx.beginPath();ctx.ellipse(cx+16,y-108,13,4,0,0,6.283);ctx.fill();}
}
/* Confessional with a swaying curtain. */
function propConfessional(ctx,t,x,y){
  ctx.fillStyle='#241708';ctx.fillRect(x-70,y-238,140,238);
  ctx.strokeStyle='#6d5326';ctx.lineWidth=5;ctx.strokeRect(x-70,y-238,140,238);
  ctx.beginPath();ctx.moveTo(x-70,y-238);ctx.lineTo(x,y-282);ctx.lineTo(x+70,y-238);ctx.closePath();
  ctx.fillStyle='#2e1f0c';ctx.fill();ctx.stroke();
  const sway=Math.sin(t*1.6)*7;
  ctx.fillStyle='#4a1420';ctx.beginPath();
  ctx.moveTo(x-34,y-214);ctx.quadraticCurveTo(x+sway,y-120,x-30+sway,y);
  ctx.lineTo(x+30+sway,y);ctx.quadraticCurveTo(x+sway,y-120,x+34,y-214);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x,y-272);ctx.lineTo(x,y-246);ctx.moveTo(x-9,y-262);ctx.lineTo(x+9,y-262);ctx.stroke();
}
/* Rubble-choked doorway. */
function propRubble(ctx,x,y){
  ctx.fillStyle='#39465a';
  [[-80,0,70,54],[-30,0,84,86],[34,0,72,62],[-6,-70,58,52]].forEach(([dx,dy,w,h])=>{
   ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+w*.3,y+dy-h);
   ctx.lineTo(x+dx+w,y+dy-h*.55);ctx.lineTo(x+dx+w,y+dy);ctx.closePath();ctx.fill();});
  ctx.fillStyle='rgba(220,238,250,.75)';
  ctx.beginPath();ctx.ellipse(x,y-88,66,14,0,Math.PI,0);ctx.fill();
}
/* Servants' rest: a cot by a candle. */
function propRest(ctx,x,y){
  ctx.fillStyle='#2e2114';ctx.fillRect(x-104,y-58,208,16);
  ctx.fillRect(x-104,y-104,14,104);ctx.fillRect(x+90,y-84,14,84);
  ctx.fillStyle='#5a6a86';ctx.fillRect(x-96,y-76,192,20);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-96,y-92,52,18);
  ctx.fillStyle='#31435c';ctx.fillRect(x-40,y-80,128,26);
  const cg=ctx.createRadialGradient(x+128,y-120,2,x+128,y-120,90);
  cg.addColorStop(0,'rgba(255,200,110,.8)');cg.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
  ctx.beginPath();ctx.arc(x+128,y-120,90,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#f3e5c0';ctx.fillRect(x+125,y-104,6,34);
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
  const label=room.type==='treasure'?'The Strongroom':room.type==='rest'?'A Servants’ Rest':room.curio;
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
  ctx.fillStyle='rgba(4,7,12,.82)';
  ctx.beginPath();ctx.roundRect(lx2-tw/2-9,ly2-18,tw+18,25,5);ctx.fill();
  ctx.strokeStyle='rgba(201,164,92,.65)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#ffe9b8';ctx.fillText(label,lx2,ly2);
  // pointer under the plate, aimed at the object itself
  ctx.fillStyle='#ffd76a';ctx.font='900 17px Cinzel,serif';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';
  const markY=ly2+24+Math.sin(t*3)*2.5;
  ctx.strokeText('▼',x,markY);ctx.fillText('▼',x,markY); }
}
