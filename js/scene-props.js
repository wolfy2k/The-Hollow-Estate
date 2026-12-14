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
 sceneLight(x,y-140*k,150*k,190*k,ctx.globalAlpha);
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
/* Strongbox / treasure chest: baked once (campBake, 2x) and drawn at the ground point (x,y). */
function propChest(ctx,x,y){
  const sp=campBake('chest',184,172,g=>{ g.translate(92,160); chestBody(g); chestLid(g); chestIron(g); chestRime(g); });
  const k=1.15; // drawn a little larger: fills the old chest's footprint under its label
  ctx.drawImage(sp,x-92*k,y-160*k,sp.width/CAMP_PX*k,sp.height/CAMP_PX*k); }
/** Point on the lid's crown curve at t (0 = left end, 1 = right end). */
function chestVault(t){ const W=73,y0=-84,yc=-128,u=1-t;
  return [u*u*u*-W+3*u*u*t*-W+3*u*t*t*W+t*t*t*W,u*u*u*y0+3*u*u*t*yc+3*u*t*t*yc+t*t*t*y0]; }
const CHEST_WOOD=['#4a321d','#3f2a18','#52391f','#38261a','#45301b'];
/* Body: five horizontal boards, each its own tone, grain and streaks; damp and dark at the foot. Origin = ground centre. */
function chestBody(g){ const W=70,T=-74;
  g.fillStyle='rgba(2,4,8,.55)'; g.beginPath(); g.ellipse(4,2,86,7,0,0,6.283); g.fill();
  g.save(); g.beginPath(); g.rect(-W,T,W*2,-T); g.clip();
  for(let i=0;i<5;i++){ const by=T+i*(-T/5),bh=-T/5;
   g.fillStyle=CHEST_WOOD[i]; g.fillRect(-W,by,W*2,bh);
   for(let j=0;j<16;j++){ const sx=-W+extHash(i*31+j)*W*2,sl=10+extHash(i*17+j)*34;
    g.fillStyle=`rgba(10,6,2,${.14+.2*extHash(i*7+j)})`; g.fillRect(sx,by+1+extHash(i*13+j)*(bh-3),sl,1); }
   g.fillStyle='rgba(0,0,0,.6)'; g.fillRect(-W,by+bh-1.2,W*2,1.4);
   g.fillStyle='rgba(214,170,120,.12)'; g.fillRect(-W,by,W*2,1); }
  campGrain(g,-W,T,W*2,-T,7,.26,.07);
  const sh=g.createLinearGradient(-W,0,W,0); // lit from the lantern side (left), falling off to the right
  sh.addColorStop(0,'rgba(255,200,140,.1)'); sh.addColorStop(.5,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(0,0,0,.42)');
  g.fillStyle=sh; g.fillRect(-W,T,W*2,-T);
  const ft=g.createLinearGradient(0,T,0,0); ft.addColorStop(0,'rgba(0,0,0,0)'); ft.addColorStop(1,'rgba(4,3,2,.5)');
  g.fillStyle=ft; g.fillRect(-W,T,W*2,-T);
  g.restore();
  g.strokeStyle='rgba(6,8,12,.92)'; g.lineWidth=2.4; g.strokeRect(-W,T,W*2,-T);
}
/* Lid: a barrel vault of curved slats with a highlight along the crown, closing on an overhanging lip. */
function chestLid(g){ const W=73,base=-74,top=-132;
  const vault=()=>{ g.beginPath(); g.moveTo(-W,base); g.lineTo(-W,base-10);
   g.bezierCurveTo(-W,top+4,W,top+4,W,base-10); g.lineTo(W,base); g.closePath(); };
  vault(); g.fillStyle='#3a2716'; g.fill();
  g.save(); vault(); g.clip();
  for(let i=0;i<7;i++){ const sx=-W+i*(W*2/7); g.fillStyle=CHEST_WOOD[(i*3)%5]; g.fillRect(sx+.6,top,W*2/7-1.2,base-top);
   g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(sx+W*2/7-1,top,1.4,base-top); }
  campGrain(g,-W,top,W*2,base-top,19,.24,.08);
  const cv=g.createLinearGradient(0,top+8,0,base); // vault curvature: crown catches the light, flanks fall away
  cv.addColorStop(0,'rgba(255,224,170,.2)'); cv.addColorStop(.35,'rgba(255,224,170,0)'); cv.addColorStop(1,'rgba(0,0,0,.4)');
  g.fillStyle=cv; g.fillRect(-W,top,W*2,base-top);
  const sd=g.createLinearGradient(-W,0,W,0); sd.addColorStop(0,'rgba(0,0,0,0)'); sd.addColorStop(1,'rgba(0,0,0,.4)');
  g.fillStyle=sd; g.fillRect(-W,top,W*2,base-top);
  g.restore();
  vault(); g.strokeStyle='rgba(6,8,12,.92)'; g.lineWidth=2.4; g.stroke();
  const lg=g.createLinearGradient(0,base-7,0,base+1); lg.addColorStop(0,'#2a3040'); lg.addColorStop(1,'#0e1118'); // iron lip
  g.fillStyle=lg; g.fillRect(-W-2,base-7,W*2+4,8);
  g.strokeStyle='rgba(6,8,12,.9)'; g.lineWidth=1.4; g.strokeRect(-W-2,base-7,W*2+4,8);
  g.fillStyle='rgba(190,205,225,.25)'; g.fillRect(-W-1,base-6.5,W*2+2,1.2);
}
/* Iron: straps over the vault and down the body, corner brackets, rivets, ring handles, hasp and a hanging padlock. */
function chestIron(g){ const iron='#181c24',hi='rgba(190,205,225,.22)';
  g.lineCap='butt';
  for(const sx of [-46,46]){ g.strokeStyle=iron; g.lineWidth=11;
   let t=.5+sx/146; for(let k=0;k<20;k++){ const d=chestVault(t)[0]-sx; t-=d/300; } // strap meets the crown at x = sx
   const [,vy]=chestVault(t); g.beginPath(); g.moveTo(sx,0); g.lineTo(sx,vy+3); g.stroke();
   g.strokeStyle=hi; g.lineWidth=1.2; g.beginPath(); g.moveTo(sx-5,-2); g.lineTo(sx-5,-84); g.stroke();
   for(const ry of [-10,-30,-52,-92,vy+8])chestRivet(g,sx,ry); }
  for(const [cx,cy,dx,dy] of [[-70,0,1,-1],[70,0,-1,-1],[-70,-74,1,1],[70,-74,-1,1]]){ // corner brackets
   g.fillStyle=iron; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+dx*16,cy); g.lineTo(cx+dx*16,cy+dy*4);
   g.lineTo(cx+dx*4,cy+dy*4); g.lineTo(cx+dx*4,cy+dy*16); g.lineTo(cx,cy+dy*16); g.closePath(); g.fill();
   chestRivet(g,cx+dx*8,cy+dy*8); }
  for(const sx of [-1,1]){ g.strokeStyle='#0c0e12'; g.lineWidth=3; g.beginPath(); g.arc(sx*74,-42,7,-Math.PI/2,Math.PI/2,sx<0); g.stroke();
   g.strokeStyle='rgba(170,175,185,.35)'; g.lineWidth=1; g.beginPath(); g.arc(sx*74,-42,7,-Math.PI/2,0,sx<0); g.stroke(); }
  const pg=g.createLinearGradient(-14,-90,14,-46);
  pg.addColorStop(0,'#cfae62'); pg.addColorStop(.5,'#9a7634'); pg.addColorStop(1,'#4f3a16');
  g.fillStyle=pg; g.strokeStyle='rgba(8,6,4,.92)'; g.lineWidth=1.6; // shield lockplate on the body
  g.beginPath(); g.moveTo(-14,-72); g.lineTo(14,-72); g.lineTo(14,-52); g.quadraticCurveTo(0,-40,-14,-52); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle='rgba(40,60,48,.35)'; g.beginPath(); g.ellipse(6,-50,6,3,0,0,6.283); g.fill(); // verdigris
  g.fillStyle=iron; g.fillRect(-5,-86,10,26); g.strokeStyle='rgba(6,8,12,.9)'; g.strokeRect(-5,-86,10,26); // hasp from the lid
  g.strokeStyle='#0c0e12'; g.lineWidth=3; g.beginPath(); g.arc(0,-58,6,Math.PI,0); g.stroke();         // padlock shackle
  const lk=g.createLinearGradient(-9,-58,9,-40); lk.addColorStop(0,'#5b6272'); lk.addColorStop(1,'#1a1e26');
  g.fillStyle=lk; g.beginPath(); g.roundRect(-9,-58,18,17,3); g.fill(); g.strokeStyle='rgba(6,8,12,.95)'; g.lineWidth=1.4; g.stroke();
  g.fillStyle='#07080b'; g.beginPath(); g.arc(0,-51,2.2,0,6.283); g.fill(); g.fillRect(-1,-50,2,5);
}
function chestRivet(g,rx,ry){ g.fillStyle='#0b0d11'; g.beginPath(); g.arc(rx,ry,2.1,0,6.283); g.fill();
  g.fillStyle='rgba(200,208,220,.45)'; g.beginPath(); g.arc(rx-.7,ry-.7,.8,0,6.283); g.fill(); }
/* Rime: a lumpy snow cap along the crown, small icicles under the lip, hoarfrost rising from the ground. */
function chestRime(g){
  const cap=[]; for(let i=0;i<=24;i++){ const t=.12+.76*i/24,[px,py]=chestVault(t);
   cap.push([px,py,Math.sin(Math.PI*i/24)*(4.5+2.2*extHash(i*3.3))]); }
  g.fillStyle='rgba(228,240,252,.92)'; g.beginPath();
  cap.forEach(([px,py,th],i)=>i?g.lineTo(px,py-th):g.moveTo(px,py-th));
  for(let i=cap.length-1;i>=0;i--)g.lineTo(cap[i][0],cap[i][1]+(i%5===2?3.5:1.2)); g.closePath(); g.fill();
  g.strokeStyle='rgba(255,255,255,.7)'; g.lineWidth=1; g.beginPath();
  cap.slice(4,13).forEach(([px,py,th],i)=>i?g.lineTo(px,py-th+.8):g.moveTo(px,py-th+.8)); g.stroke();
  g.fillStyle='rgba(214,234,252,.55)';
  for(const [ix,il] of [[-31,4],[22,5],[52,3.5]]){ g.beginPath(); g.moveTo(ix-1.4,-67); g.lineTo(ix+1.4,-67);
   g.lineTo(ix,-67+il); g.closePath(); g.fill(); }
  const fr=g.createLinearGradient(0,-26,0,0); fr.addColorStop(0,'rgba(205,228,248,0)'); fr.addColorStop(1,'rgba(205,228,248,.3)');
  g.fillStyle=fr; g.fillRect(-70,-26,140,26);
}
/* Ancestor's portrait: carved, tarnished gilt frame around a dark oil painting, slashed across the canvas. */
function propPortrait(ctx,x,y){
  ctx.save();
  ctx.fillStyle='rgba(2,4,8,.55)';ctx.fillRect(x-60,y-248,132,184);           // wall shadow
  const fg=ctx.createLinearGradient(x-68,y-256,x+68,y-70);
  fg.addColorStop(0,'#8a6c36');fg.addColorStop(.3,'#c09c58');fg.addColorStop(.62,'#6e5326');fg.addColorStop(1,'#3e2c10');
  ctx.fillStyle=fg;ctx.fillRect(x-68,y-256,136,186);
  ctx.strokeStyle='rgba(6,8,12,.92)';ctx.lineWidth=2.6;ctx.strokeRect(x-68,y-256,136,186);
  ctx.strokeStyle='rgba(30,20,8,.55)';ctx.lineWidth=3;ctx.strokeRect(x-60,y-248,120,170);    // moulding groove
  ctx.strokeStyle='rgba(255,232,170,.3)';ctx.lineWidth=1.2;ctx.strokeRect(x-64,y-252,128,178);
  for(const [cx,cy] of [[x-62,y-250],[x+62,y-250],[x-62,y-76],[x+62,y-76]]){              // carved corner rosettes
   ctx.fillStyle='#d6b468';ctx.beginPath();ctx.arc(cx,cy,6.5,0,6.283);ctx.fill();
   ctx.strokeStyle='rgba(40,26,8,.8)';ctx.lineWidth=1.2;ctx.stroke();
   ctx.fillStyle='#5a4118';ctx.beginPath();ctx.arc(cx,cy,2.4,0,6.283);ctx.fill(); }
  const tn=ctx.createLinearGradient(0,y-110,0,y-70);tn.addColorStop(0,'rgba(20,26,22,0)');tn.addColorStop(1,'rgba(20,26,22,.45)');
  ctx.fillStyle=tn;ctx.fillRect(x-68,y-110,136,40);                                         // tarnish creeping up
  const cv=ctx.createRadialGradient(x-14,y-196,10,x,y-164,96);                               // the oil ground
  cv.addColorStop(0,'#3a3426');cv.addColorStop(.55,'#1d1b15');cv.addColorStop(1,'#0a0a08');
  ctx.fillStyle=cv;ctx.fillRect(x-52,y-240,104,154);
  portraitSitter(ctx,x,y);
  portraitDamage(ctx,x,y);
  ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.5;ctx.strokeRect(x-52,y-240,104,154);
  ctx.restore();
}
/* The painted sitter: dark coat with a chain of office, white stock, a gaunt head lit from the upper left. */
function portraitSitter(ctx,x,y){
  ctx.save();ctx.beginPath();ctx.rect(x-52,y-240,104,154);ctx.clip();
  const coat=ctx.createLinearGradient(x-48,y-150,x+48,y-86);
  coat.addColorStop(0,'#2b2a26');coat.addColorStop(.5,'#16150f');coat.addColorStop(1,'#0a0a08');
  ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(x-50,y-86);ctx.bezierCurveTo(x-46,y-130,x-26,y-146,x,y-148);
  ctx.bezierCurveTo(x+26,y-146,x+46,y-130,x+50,y-86);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(190,150,70,.55)';ctx.lineWidth=1.4;ctx.setLineDash([2,1.6]);          // chain of office
  ctx.beginPath();ctx.moveTo(x-22,y-140);ctx.quadraticCurveTo(x,y-112,x+22,y-140);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(200,160,80,.7)';ctx.beginPath();ctx.arc(x,y-118,3.4,0,6.283);ctx.fill();
  ctx.fillStyle='#b9b09a';ctx.beginPath();ctx.moveTo(x-11,y-150);ctx.quadraticCurveTo(x,y-140,x+11,y-150);  // white stock
  ctx.lineTo(x+6,y-132);ctx.quadraticCurveTo(x,y-128,x-6,y-132);ctx.closePath();ctx.fill();
  const hx=x-2,hy=y-180;
  ctx.fillStyle='#4a3f2e';ctx.beginPath();ctx.moveTo(hx-8,hy+16);ctx.lineTo(hx+8,hy+16);ctx.lineTo(hx+9,y-146);   // neck
  ctx.lineTo(hx-7,y-146);ctx.closePath();ctx.fill();
  const face=ctx.createRadialGradient(hx-8,hy-8,3,hx,hy,30);
  face.addColorStop(0,'#d6c7a4');face.addColorStop(.55,'#9e8d6c');face.addColorStop(1,'#3e3526');
  ctx.fillStyle=face;ctx.beginPath();ctx.ellipse(hx,hy,19.5,26,-.06,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(16,13,8,.55)';ctx.beginPath();ctx.ellipse(hx+11,hy+2,10,24,-.06,0,6.283);ctx.fill();   // shadow side
  ctx.fillStyle='#14110c';ctx.beginPath();ctx.moveTo(hx-20,hy+2);ctx.bezierCurveTo(hx-23,hy-30,hx+18,hy-36,hx+21,hy-2); // hair
  ctx.bezierCurveTo(hx+16,hy-14,hx+8,hy-22,hx-2,hy-21);ctx.bezierCurveTo(hx-12,hy-20,hx-16,hy-12,hx-20,hy+2);ctx.fill();
  for(const ex of [-7,7]){ const eg=ctx.createRadialGradient(hx+ex,hy-3,.5,hx+ex,hy-3,6);           // sunken eyes
   eg.addColorStop(0,'rgba(8,6,4,.95)');eg.addColorStop(1,'rgba(8,6,4,0)');
   ctx.fillStyle=eg;ctx.beginPath();ctx.ellipse(hx+ex,hy-3,6,4.6,0,0,6.283);ctx.fill();
   ctx.fillStyle='rgba(230,236,220,.75)';ctx.beginPath();ctx.arc(hx+ex+.6,hy-3.4,.9,0,6.283);ctx.fill(); }
  ctx.strokeStyle='rgba(230,214,180,.45)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(hx-1,hy);ctx.lineTo(hx-2,hy+9);ctx.stroke(); // nose
  ctx.strokeStyle='rgba(20,14,8,.6)';ctx.beginPath();ctx.moveTo(hx-2,hy+10);ctx.lineTo(hx+3,hy+10);ctx.stroke();
  ctx.beginPath();ctx.moveTo(hx-6,hy+16);ctx.quadraticCurveTo(hx,hy+14.5,hx+6,hy+16);ctx.stroke();             // thin mouth
  ctx.restore();
}
/* Craquelure, a varnish sheen and a knife slash through the canvas with curled edges. */
function portraitDamage(ctx,x,y){
  ctx.save();ctx.beginPath();ctx.rect(x-52,y-240,104,154);ctx.clip();
  ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=.6;
  for(let i=0;i<9;i++){ const sx=x-48+((i*37)%96),sy=y-236+((i*53)%146);
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+6,sy+4);ctx.lineTo(sx+5,sy+11);
   ctx.moveTo(sx+6,sy+4);ctx.lineTo(sx+13,sy+3);ctx.stroke(); }
  const sh=ctx.createLinearGradient(x-52,y-240,x+10,y-150);
  sh.addColorStop(0,'rgba(255,240,210,.1)');sh.addColorStop(1,'rgba(255,240,210,0)');ctx.fillStyle=sh;ctx.fillRect(x-52,y-240,104,154);
  ctx.fillStyle='#030303';ctx.beginPath();ctx.moveTo(x+36,y-232);ctx.quadraticCurveTo(x+12,y-196,x-30,y-150);
  ctx.lineTo(x-26,y-152);ctx.quadraticCurveTo(x+16,y-194,x+40,y-228);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(150,130,96,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+40,y-228);
  ctx.quadraticCurveTo(x+16,y-194,x-26,y-152);ctx.stroke();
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
  if(s.objectRect){ // the plate is wider than the object: tapping the label itself must work too
   const r=s.objectRect,x0=Math.min(r.x,lx2-tw/2-9),y0=Math.min(r.y,ly2-18);
   r.w=Math.max(r.x+r.w,lx2+tw/2+9)-x0;r.h=Math.max(r.y+r.h,ly2+7)-y0;r.x=x0;r.y=y0; }
  ctx.strokeStyle=hover?'#ffd76a':'rgba(201,164,92,.65)';ctx.lineWidth=hover?2.2:1.5;ctx.stroke();
  ctx.fillStyle=hover?'#fffdf2':'#ffe9b8';ctx.fillText(label,lx2,ly2);
  // pointer under the plate, aimed at the object itself
  ctx.fillStyle=hover?'#fff4c2':'#ffd76a';ctx.font='900 17px Cinzel,serif';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';
  const markY=ly2+24+Math.sin(t*3)*2.5;
  ctx.strokeText('▼',x,markY);ctx.fillText('▼',x,markY); }
}
