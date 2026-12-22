/* The Hollow Estate — Ještěd · js/scene-props.js
   Canvas doors and room objects (curios) for the exploration scene.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawRoomObject(ctx,t,roomId,off,interactive){ const s=scene();
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 if(interactive){ s.objectRect=null; s.objFoot=null; }
 const isObj=room.type==='curio'||room.type==='treasure'||room.type==='rest',active=isObj&&!room.cleared,spent=isObj&&!!room.cleared;
 if(!active&&!spent&&room.type!=='boss')return; // a finished object stays, spent: no halo, label or tap
 if(off==null)off=s.doorOff;
 const x=roomObjX(room.type)+off,y=L.objFloor;
 if(x<-240||x>VW+240)return;
 ctx.save();
 const k=clamp(L.sprite/272,.52,1.18);
 sceneLight(x,y-140*k,150*k,190*k,ctx.globalAlpha);
 const clickOk=interactive&&(active||(room.type==='boss'&&!room.cleared));
 if(clickOk){
  let lyTop=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)lyTop=Math.max(lyTop,s.doorLabelBottom+26);
  const ry=Math.min(y-250*k,lyTop-22);
  s.objectRect={x:x-100*k,y:ry,w:200*k,h:(y+14)-ry};
  if(FOOT_ROOM[roomPropKind(room)]!=null)setObjFoot(x,y,k,FOOT_ROOM[roomPropKind(room)]);
 }
 const hover=clickOk&&!!s.hoverObj;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-110*k,8,x,y-110*k,(hover?230:210)*k);
  og.addColorStop(0,`rgba(255,190,100,${(hover?.32:.16)+.07*pulse})`);og.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-110*k,(hover?230:210)*k,0,6.283);ctx.fill();ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=hover?'#ffd76a':`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=(hover?3.4:2.4)/k;
 // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,hover?98:92,hover?20:18,0,0,6.283);ctx.stroke();}
 // soft ground shadow (a gradient, not shadowBlur on every shape)
 ctx.save();ctx.translate(x,y+8);ctx.scale(1,.16);
 const osh=ctx.createRadialGradient(0,0,8,0,0,120);
 osh.addColorStop(0,'rgba(0,0,0,.7)');osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh;ctx.beginPath();ctx.arc(0,0,120,0,6.283);ctx.fill();ctx.restore();
 drawRoomPropKind(ctx,t,room,x,y,spent);
 propGrade(ctx,room,x,y);
 ctx.restore();
 objectLabel(ctx,t,s,room,x,y,k,active,interactive);
 ctx.restore();
}
/* Select and draw the room object prop for this room or curio. */
function roomPropKind(room){
 return room.type==='treasure'?'chest':room.type==='rest'?(mineOn()?'brazier':summitOn()?'shelterfire':'rest'):room.type==='boss'?'boss':
  /Strongbox/.test(room.curio)?'chest':/Portrait/.test(room.curio)?'portrait':
  /Grave/.test(room.curio)?'grave':/Table/.test(room.curio)?'table':
  /Ore Cart/.test(room.curio)?'orecart':/Barbara/.test(room.curio)?'barbara':/Canary/.test(room.curio)?'canary':
  /Winch/.test(room.curio)?'winch':/Powder/.test(room.curio)?'powder':/Vein/.test(room.curio)?'silvervein':
  /Beacon/.test(room.curio)?'beacon':/Sledge|Pilgrim/.test(room.curio)?'sledge':/Cairn/.test(room.curio)?'stonecairn':
  /Herbs/.test(room.curio)?'herbs':/Iron Box/.test(room.curio)?'ironbox':/Echo|Hay Rack/.test(room.curio)?'echostone':
  /Shrine|Waterfall/.test(room.curio)?'shrine':
  /Confessional/.test(room.curio)?'confessional':/Rubble/.test(room.curio)?'rubble':'chest'; }
function drawRoomPropKind(ctx,t,room,x,y,spent=false){
 const kind=roomPropKind(room);
 if(kind==='chest'){
  propChest(ctx,x,y,t,spent);
 }
 else if(kind==='portrait'){
  propPortrait(ctx,t,x,y);
 }
 else if(kind==='grave'){
  propGrave(ctx,t,x,y);
 }
 else if(kind==='table'){
  propTable(ctx,t,x,y);
 }
 else if(kind==='confessional'){
  propConfessional(ctx,t,x,y);
 }
 else if(kind==='rubble'){
  propRubble(ctx,t,x,y);
 }
 else if(kind==='rest'){
  propRest(ctx,t,x,y);
 }
 else if(kind==='boss'){
  if(mineOn())propShiftBell(ctx,t,x,y); else if(summitOn())propSeat(ctx,t,x,y); else propBoss(ctx,t,x,y);
 }
 else{ const f={orecart:propOreCart,barbara:propBarbara,canary:propCanary,winch:propWinch,powder:propPowder,silvervein:propSilverVein,
   brazier:propBrazier,beacon:propBeacon,sledge:propSledge,stonecairn:propCairn,herbs:propHerbs,ironbox:propIronBox,
   echostone:propEchoStone,shrine:propShrine,shelterfire:propShelterFire}[kind]; if(f)f(ctx,t,x,y,spent); }
}
/* Strongbox / treasure chest: baked once (campBake, 2x) and drawn at the ground point (x,y). */
function propChest(ctx,x,y,t=0,spent=false){
  const k=1.15,u=spent?1:scene().lidU||0; // drawn a little larger: fills the old chest's footprint under its label
  if(u>0){ chestOpen(ctx,x,y,k,u,spent?scene().lidGlow||0:1); return; } // spent: open and empty, the light fading out
  const sp=campBake('chest',184,172,g=>{ g.translate(92,160); chestArt(g); });
  ctx.drawImage(sp,x-92*k,y-160*k,sp.width/CAMP_PX*k,sp.height/CAMP_PX*k); chestGlint(ctx,t,x,y,k); }
function chestArt(g){ chestBody(g); chestLid(g); chestIron(g); chestRime(g); }
/** The strongbox mid-opening (u 0..1): the same art cut at the lip into body and lid; the lid lifts and foreshortens while
    the dark inside fills the gap and gold light spills out over the rim. */
function chestOpen(ctx,x,y,k,u,gl=1){
  const half=(yMin,yMax)=>campBake('chest'+yMin,184,172,g=>{ g.translate(92,160); g.beginPath(); g.rect(-100,yMin,200,yMax-yMin);
   g.clip(); chestArt(g); });
  const lo=half(-74,30),up=half(-170,-74),w=lo.width/CAMP_PX*k,h=lo.height/CAMP_PX*k,ox=x-92*k,oy=y-160*k;
  const e=sstep(u),lift=e*(u<1?30:28)*k,hy=y-74*k;
  ctx.drawImage(lo,ox,oy,w,h);
  ctx.fillStyle='#090604'; ctx.beginPath(); ctx.moveTo(x-66*k,hy); ctx.lineTo(x+66*k,hy); ctx.lineTo(x+60*k,hy-lift);
  ctx.lineTo(x-60*k,hy-lift);
  ctx.closePath(); ctx.fill();
  const glow=(a,r)=>{ ctx.save(); ctx.globalCompositeOperation='screen'; const gg=ctx.createRadialGradient(x,hy-lift*.3,2,x,hy-lift*.3,r*k);
   gg.addColorStop(0,`rgba(255,214,120,${a*e*gl})`); gg.addColorStop(1,'rgba(255,170,60,0)'); ctx.fillStyle=gg;
   ctx.beginPath(); ctx.arc(x,hy-lift*.3,r*k,0,6.283); ctx.fill(); ctx.restore(); };
  glow(.85,110);
  ctx.save(); ctx.translate(x,hy-lift); ctx.scale(1,1-.22*e); ctx.translate(-x,-hy); ctx.drawImage(up,ox,oy,w,h); ctx.restore();
  glow(.3,70); }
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
function propPortrait(ctx,t,x,y){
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
  portraitSitter(ctx,t,x,y);
  portraitDamage(ctx,x,y);
  ctx.strokeStyle='rgba(6,8,12,.9)';ctx.lineWidth=2.5;ctx.strokeRect(x-52,y-240,104,154);
  ctx.restore();
}
/** True for ~0.18 s every ~9 s: the sitter's lids close. Never while motion is reduced. */
function portraitBlink(t){ return !reducedMotion()&&((t+3.1)%9)<.18; }
/* The painted sitter: dark coat with a chain of office, white stock, a gaunt head lit from the upper left. */
function portraitSitter(ctx,t,x,y){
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
   const gz=reducedMotion()?0:Math.sin(t*.45)*.9; // the gaze drifts
   ctx.fillStyle='rgba(230,236,220,.75)';ctx.beginPath();ctx.arc(hx+ex+.6+gz,hy-3.4,.9,0,6.283);ctx.fill();
   if(portraitBlink(t)){ ctx.fillStyle='#8f7f5e';ctx.beginPath();ctx.ellipse(hx+ex,hy-3,6.4,3.6,0,0,6.283);ctx.fill(); } }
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
  let label=room.type==='curio'?findCurio(room.curio).n:place().rooms[room.type];
  if(s.curioChoice&&hover){
   const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
   label=hasItem?`${tapVerb()} · ${Tx('Use {n}',{n:PROVISIONS[curio.item].n})}`:`${tapVerb()} · ${Tx('Search Bare-handed')}`;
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
  lx2=clamp(Math.max(lx2,errandPlateRight()+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); // clear of the errand hero's plate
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
