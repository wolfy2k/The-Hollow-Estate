/* The Hollow Estate · js/scene-props.js
   Canvas doors and room objects (curios) for the exploration scene.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawRoomObject(ctx,t,roomId,off,interactive){ const s=scene();
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 if(interactive){ s.objectRect=null; s.objFoot=null; }
 const isObj=room.type==='curio'||room.type==='treasure'||room.type==='rest',active=isObj&&!room.cleared,spent=isObj&&!!room.cleared;
 if(!active&&!spent&&room.type!=='boss'&&!room.peak)return; // a finished object stays, spent: no halo, label or tap
 if(off==null)off=s.doorOff;
 const x=roomObjX(room.type)+off,y=objY(); if(x<-240||x>VW+240)return;
 ctx.save(); if(PORTRAIT&&freedNow()&&!bossDeadEnd())ctx.globalAlpha*=1-freedRoom(); // it would hide the open cell
 const k=clamp(L.sprite/272,.52,1.18);
 sceneLight(x,y-140*k,150*k,190*k,ctx.globalAlpha);
 const clickOk=interactive&&(active||(room.type==='boss'&&!room.cleared));
 if(clickOk){
  let lyTop=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)lyTop=Math.max(lyTop,s.doorLabelBottom+26);
  const ry=Math.min(y-250*k,lyTop-22);
  s.objectRect={x:x-100*k,y:ry,w:200*k,h:(y+14)-ry};
  if(FOOT_ROOM[roomPropKind(room)]!=null)setObjFoot(x,objFeetY(y),k,FOOT_ROOM[roomPropKind(room)]);
 }
 const hover=clickOk&&!!s.hoverObj;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const r=(hover?230:210)*k; softGlow(ctx,'0:255,190,100:1 1:255,170,80:0',x,y-110*k,r,r,(hover?.32:.16)+.07*pulse); ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=hover?'#ffd76a':`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=(hover?3.4:2.4)/k;
 // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,hover?98:92,hover?20:18,0,0,6.283);ctx.stroke();}
 // soft ground shadow (a gradient, not shadowBlur on every shape)
 softGlow(ctx,RAMP_OBJSHADE,x,y+8,120,120*.16,.7);
 drawRoomPropKind(ctx,t,room,x,y,spent);
 propGrade(ctx,room,x,y);
 ctx.restore();
 objectLabel(ctx,t,s,room,x,y,k,active,interactive);
 ctx.restore();
}
function roomPropKind(room){
 if(room.peak)return 'summitcross';
 return room.type==='treasure'?(summitOn()?'weatherhut':'chest'):
  room.type==='rest'?(mineOn()?'brazier':summitOn()?'shelterfire':'rest'):room.type==='boss'?'boss':
  /Strongbox/.test(room.curio)?'chest':/Portrait/.test(room.curio)?'portrait':
  /Grave/.test(room.curio)?'grave':/Table/.test(room.curio)?'table':
  /Ore Cart/.test(room.curio)?'orecart':/Barbara/.test(room.curio)?'barbara':/Canary/.test(room.curio)?'canary':
  /Winch/.test(room.curio)?'winch':/Powder/.test(room.curio)?'powder':/Vein/.test(room.curio)?'silvervein':
  /Beacon/.test(room.curio)?'beacon':/Sledge|Pilgrim/.test(room.curio)?'sledge':/Cairn/.test(room.curio)?'stonecairn':
  /Herbs/.test(room.curio)?'herbs':/Iron Box/.test(room.curio)?'ironbox':/Echo|Hay Rack/.test(room.curio)?'echostone':
  /Shrine|Waterfall/.test(room.curio)?'shrine':
  /Stocks/.test(room.curio)?'stocks':/Ledger/.test(room.curio)?'ledger':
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
   echostone:propEchoStone,shrine:propShrine,shelterfire:propShelterFire,summitcross:propSummitCross,weatherhut:propWeatherHut,
   stocks:propStocks,ledger:propLedger}[kind]; if(f)f(ctx,t,x,y,spent); }
}
/* Strongbox / treasure chest: baked once (campBake, 2x) and drawn at the ground point (x,y). */
function propChest(ctx,x,y,t=0,spent=false){
  const k=1.15,u=spent?1:scene().lidU||0; // drawn a little larger: fills the old chest's footprint under its label
  if(u>0){ chestOpen(ctx,x,y,k,u,spent?scene().lidGlow||0:1); return; } // spent: open and empty, the light fading out
  if(AHEAD.bakes)chestHalves(); // while it is lined up: also what it takes to open it
  const sp=campBake('chest',184,172,g=>{ g.translate(92,160); chestArt(g); },.7);
  ctx.drawImage(sp,x-92*k,y-160*k,sp.width/CAMP_PX*k,sp.height/CAMP_PX*k); chestGlint(ctx,t,x,y,k); }
function chestArt(g){ if(inkPut(g,'chest',-92,-160))return; chestBody(g); chestLid(g); chestIron(g); chestRime(g); }
/** The closed chest cut at the lip: its body, its lid. */
function chestHalves(){ return [[-74,30],[-170,-74]].map(([y0,y1])=>campBake('chest'+y0,184,172,g=>{ g.translate(92,160);
 g.beginPath(); g.rect(-100,y0,200,y1-y0); g.clip(); chestArt(g); },.7)); }
/** The strongbox mid-opening (u 0..1): the same art cut at the lip into body and lid; the lid lifts and foreshortens while
    the dark inside fills the gap and gold light spills out over the rim. */
function chestOpen(ctx,x,y,k,u,gl=1){
  const [lo,up]=chestHalves(),w=lo.width/CAMP_PX*k,h=lo.height/CAMP_PX*k,ox=x-92*k,oy=y-160*k;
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
/* Ancestor's portrait: carved, tarnished gilt frame round a dark oil painting, slashed across the canvas. Baked once;
   only the eyes are drawn live (the gaze drifts, the lids close now and then). */
function propPortrait(ctx,t,x,y){ const sp=campBake('room-portrait',168,214,g=>{ g.translate(84,270);
   portraitFrame(g);
   g.save(); g.beginPath(); g.rect(-52,-240,104,154); g.clip(); portraitSitter(g); portraitDamage(g); g.restore();
   g.strokeStyle='rgba(6,8,12,.9)'; g.lineWidth=2.5; g.strokeRect(-52,-240,104,154); },.8);
 ctx.save(); ctx.shadowColor='rgba(2,4,8,.8)'; ctx.shadowBlur=14; ctx.shadowOffsetX=8; ctx.shadowOffsetY=9; // its shadow on the wall
 ctx.drawImage(sp,x-84,y-270,168,214); ctx.restore(); portraitEyes(ctx,t,x,y); }
/** The gilt frame: three mouldings, a running leaf between them, a shell at each corner and each middle. */
function portraitFrame(g){ const F=g.createLinearGradient(-68,-256,68,-70);
 [[0,'#d9b56c'],[.3,'#a98140'],[.6,'#6e5226'],[1,'#3a290f']].forEach(([a,c])=>F.addColorStop(Number(a),String(c)));
 g.fillStyle=F; g.fillRect(-69,-257,138,188); g.strokeStyle=INT_INK; g.lineWidth=2.6; g.strokeRect(-69,-257,138,188);
 for(const [o,w,c] of /** @type {[number,number,string][]} */([[3,1.4,'rgba(255,236,180,.55)'],[5.2,2,'rgba(24,14,4,.6)'],[12.6,2,
  'rgba(24,14,4,.65)'],
  [14.4,1.3,'rgba(255,232,170,.45)']])){ g.strokeStyle=c; g.lineWidth=w; g.strokeRect(-69+o,-257+o,138-2*o,188-2*o); }
 const leaf=(a,b,r)=>{ g.save(); g.translate(a,b); g.rotate(r); g.beginPath(); g.moveTo(-5,0); g.quadraticCurveTo(0,-5.4,5.4,-.6);
  g.quadraticCurveTo(0,3.6,-5,0);
  g.fillStyle='rgba(30,18,6,.7)'; g.fill(); g.translate(-.7,-.9); g.beginPath(); g.moveTo(-4.4,0); g.quadraticCurveTo(0,-4.4,4.6,-.6);
   g.quadraticCurveTo(0,2.4,-4.4,0);
  g.fillStyle='#caa257'; g.fill(); g.strokeStyle='rgba(255,240,196,.6)'; g.lineWidth=.7; g.beginPath(); g.moveTo(-3.6,-.4);
   g.lineTo(3.6,-1.4); g.stroke(); g.restore(); };
 for(let i=0;i<11;i++){ const a=-50+i*10; leaf(a,-248,i%2?.35:-.35); leaf(a,-78,i%2?.35:-.35); }
 for(let i=0;i<16;i++){ const b=-238+i*10; leaf(-60,b,1.571+(i%2?.35:-.35)); leaf(60,b,1.571+(i%2?.35:-.35)); }
 for(const [a,b,k] of [[-61,-249,1],[61,-249,1],[-61,-77,1],[61,-77,1],[0,-251,.9],[0,-76,.8]]){ g.save(); g.translate(a,b); g.scale(k,k);
  for(let i=0;i<8;i++){ g.save(); g.rotate(i*.785); g.beginPath(); g.ellipse(0,-6,3.4,5.6,0,0,6.283); intInk(g,'#b98f48',1);
   g.fillStyle='rgba(255,240,196,.5)';
   g.beginPath(); g.ellipse(-1,-7.4,1,2.6,0,0,6.283); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0,0,4,0,6.283); intInk(g,'#e2bd72',1.2); g.fillStyle='rgba(255,250,226,.8)'; g.beginPath();
   g.arc(-1.2,-1.3,1.2,0,6.283); g.fill(); g.restore(); }
 intFade(g,-69,-120,138,51,0,-120,0,-69,[[0,'rgba(20,30,24,0)'],[1,'rgba(20,30,24,.5)']]); campGrain(g,-69,-257,138,188,5,.3,.12);
  } // tarnish creeping up
/** A soft brush of colour (oil paint has no outlines). */
function oilDab(g,x,y,rx,ry,c,a=1,rot=0){ g.save(); g.translate(x,y); g.rotate(rot); g.scale(rx,ry);
 const q=g.createRadialGradient(0,0,0,0,0,1);
 q.addColorStop(0,`rgba(${c},${a})`); q.addColorStop(.45,`rgba(${c},${a*.72})`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q;
  g.fillRect(-1,-1,2,2); g.restore(); }
/** The painted sitter: fur-collared coat, chain of office, white ruff, a gaunt old face lit from the upper left. Head round (-2,-184). */
function portraitSitter(g){ const bg=g.createRadialGradient(-20,-206,8,0,-170,104);
 bg.addColorStop(0,'#5a4a30'); bg.addColorStop(.5,'#2a2418'); bg.addColorStop(1,'#0b0a08'); g.fillStyle=bg; g.fillRect(-52,-240,104,154);
 for(let i=0;i<50;i++)oilDab(g,-52+extHash(i*1.7)*104,-240+extHash(i*2.9)*120,8+extHash(i)*12,3+extHash(i*3)*4,i%2?'92,74,44':'8,8,8',.2,
  -.7);
 g.fillStyle='#14100d'; g.beginPath(); g.moveTo(-52,-86); g.bezierCurveTo(-50,-124,-34,-140,-14,-146); g.lineTo(14,-146);
  g.bezierCurveTo(36,-138,50,-122,52,-86); g.fill();
 oilDab(g,-30,-112,20,28,'92,34,30',.75,.3); oilDab(g,26,-108,16,26,'52,18,18',.6,-.3); oilDab(g,0,-96,10,20,'40,14,16',.8);
 for(let i=0;i<70;i++){ const s=i%2?1:-1,f=extHash(i*2.3),a=s*(9+f*22),b=-143+f*58,r=s*.5+extHash(i)*1-.5;
  g.strokeStyle=extHash(i*5)>.5?'rgba(150,120,82,.6)':'rgba(40,28,18,.8)'; // fur
  g.lineWidth=1.3; g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo(a+s*3,b+2,a+s*5+r,b+7); g.stroke(); }
 g.lineCap='round'; for(const [w,c,o] of /** @type {[number,string,number][]} */([[4,'#2a1a08',.8],[2.6,'#a67c34',0],[1,'#f0d48c',
  -.5]])){ g.strokeStyle=c; g.lineWidth=w;
  g.setLineDash([2.4,3.2]); g.beginPath(); g.moveTo(-26+o,-136); g.quadraticCurveTo(0,-88+o,26+o,-136); g.stroke(); } g.setLineDash([]);
 g.beginPath(); g.arc(0,-108,5.4,0,6.283); g.fillStyle='#b98a3c'; g.fill(); oilDab(g,-1.6,-109.6,3,3,'255,236,170',.9);
  g.fillStyle='#5a1016'; g.beginPath(); g.arc(.4,-107.6,2.2,0,6.283); g.fill();
 oilDab(g,1,-152,15,14,'74,54,38',1); g.beginPath(); g.ellipse(-1,-146,24,8.5,.03,0,6.283); g.fillStyle='#8f8a78'; g.fill(); // the ruff
 for(let i=0;i<17;i++){ const a=-24+i*2.9,q=(a+1)/24,b=-146+8*Math.sqrt(Math.max(0,1-q*q));
  g.strokeStyle=i<10?'rgba(240,234,210,.85)':'rgba(176,168,146,.7)'; g.lineWidth=2;
  g.beginPath(); g.moveTo(a*.45,-149); g.lineTo(a,b); g.stroke(); g.strokeStyle='rgba(30,26,20,.45)'; g.lineWidth=.9; g.beginPath();
   g.moveTo(a*.45+1.4,-148); g.lineTo(a+1.5,b); g.stroke(); }
 portraitFace(g); }
/** The face itself, three-quarter view, light from the upper left. */
function portraitFace(g){ const head=()=>{ g.beginPath(); g.moveTo(-21,-192); g.bezierCurveTo(-21,-214,-9,-221,2,-220);
 g.bezierCurveTo(16,-219,21,-206,19,-190); g.bezierCurveTo(19,-178,14,-166,9,-160);
  g.bezierCurveTo(5,-155,-5,-154,-9,-159); g.bezierCurveTo(-16,-167,-20,-178,-21,-192); g.closePath(); };
 oilDab(g,0,-196,29,32,'20,16,12',.9); head(); g.fillStyle='#8c7252'; g.fill(); g.save(); head(); g.clip(); // skin, then lights and hollows
 oilDab(g,-10,-206,17,13,'238,212,168',.95,-.2); oilDab(g,14,-184,12,36,'30,20,14',.92,.05); oilDab(g,-13,-184,9,8,'232,196,150',.85,.4);
 oilDab(g,-11,-172,8,9,'70,46,32',.8,.3); oilDab(g,8,-172,8,10,'34,22,16',.8,-.2); oilDab(g,-3,-161,7,4,'214,176,134',.75);
 for(const [a,r] of [[-10,7.4],[6,6.6]])oilDab(g,a,-190,r,5.6,'22,14,10',.98); // sockets
 g.strokeStyle='rgba(56,42,28,.9)'; g.lineWidth=2; g.beginPath(); g.moveTo(-17,-196.5); g.quadraticCurveTo(-10,-200,-4.4,-196);
  g.moveTo(1.4,-196); g.quadraticCurveTo(7,-199.6,13,-195.4); g.stroke(); // brows
 oilDab(g,-3.4,-185,2.6,10,'244,214,170',.9,.06); oilDab(g,1.4,-182,3,9,'40,26,18',.75); oilDab(g,-3,-176.5,3.6,2.8,'240,206,164',.85);
  oilDab(g,-1,-173.6,4.4,1.8,'26,16,12',.9); // nose
 g.strokeStyle='rgba(44,20,16,.95)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(-9,-167.4); g.quadraticCurveTo(-3,-169.4,4.6,-167);
  g.stroke(); oilDab(g,-3,-165,4.4,1.8,'168,104,84',.7);
 g.strokeStyle='rgba(52,34,24,.5)'; g.lineWidth=.9; g.beginPath(); for(const [a,b,c,d] of [[-13,-181,-14,-170],[4,-180,7,-170],[-14,-209,
  6,-210],[-13,-205,7,-206]]){ g.moveTo(a,b); g.quadraticCurveTo((a+c)/2-1,(b+d)/2-1,c,d); } g.stroke();
 g.restore(); for(let i=0;i<46;i++){ const s=i%2?1:-1,f=extHash(i*3.7),a=s*(17+3*Math.sin(f*3)),b=-208+f*44;
  g.strokeStyle=s<0?`rgba(196,186,164,${.35+.4*extHash(i)})`:'rgba(84,76,64,.6)'; // thin grey hair
  g.lineWidth=1; g.beginPath(); g.moveTo(a*.86,b-8); g.quadraticCurveTo(a*1.16,b,a*1.12+extHash(i*5)*2,b+10); g.stroke(); } }
/** Live eyes: a wet glint that follows, and lids. */
function portraitEyes(ctx,t,x,y){ const gz=reducedMotion()?0:Math.sin(t*.45)*.9;
 if(inkHas('room-portrait')){ if(!portraitBlink(t))for(const a of [-7.5,6.5])fxDot(ctx,'236,226,190',x+a+gz,y-192.5,1.1); return; }
 for(const [a,k] of [[-10,1],[6,.9]]){ const ex=x+a,ey=y-190;
  ctx.fillStyle='#a89c80'; ctx.beginPath(); ctx.ellipse(ex,ey,3.9*k,1.8,0,0,6.283); ctx.fill();
  ctx.fillStyle='#17120e'; ctx.beginPath(); ctx.arc(ex+gz,ey-.1,1.8,0,6.283); ctx.fill();
  ctx.fillStyle='rgba(240,244,230,.9)'; ctx.fillRect(ex+gz-.9,ey-1.1,.9,.9);
  if(portraitBlink(t)){ ctx.fillStyle='#75603f'; ctx.beginPath(); ctx.ellipse(ex,ey,4.6*k,2.6,0,0,6.283); ctx.fill(); }
  ctx.strokeStyle='rgba(18,10,8,.9)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(ex-4.4*k,ey+.2); ctx.quadraticCurveTo(ex,ey-3,ex+4.4*k,ey+.2); ctx.stroke(); } }
/** True for ~0.18 s every ~9 s: the sitter's lids close. Never while motion is reduced. */
function portraitBlink(t){ return !reducedMotion()&&((t+3.1)%9)<.18; }
/** Craquelure, a varnish sheen and a knife slash beside the face, its edges curled away from the dark behind. */
function portraitDamage(g){ g.strokeStyle='rgba(0,0,0,.26)'; g.lineWidth=.6; g.beginPath(); for(let i=0;i<34;
 i++){ const a=-52+extHash(i*2.1)*104,b=-240+extHash(i*4.3)*154;
  g.moveTo(a,b); g.lineTo(a+5,b+3+extHash(i)*3); g.lineTo(a+4,b+10); g.moveTo(a+5,b+4); g.lineTo(a+11,b+2); } g.stroke();
 intFade(g,-52,-240,104,154,-52,-240,14,-150,[[0,'rgba(255,240,210,.16)'],[1,'rgba(255,240,210,0)']]);
 g.fillStyle='#030303'; g.beginPath(); g.moveTo(46,-226); g.quadraticCurveTo(34,-168,10,-112);
  g.quadraticCurveTo(30,-160,38,-218); g.closePath(); g.fill();
 intPoly(g,[[38,-206],[25,-196],[30,-172],[34,-178]]); intInk(g,'#8d7a56',.9); intPoly(g,[[38,-172],[47,-164],[36,-142],[30,-146]]);
  intInk(g,'#5e5038',.9); // curled flaps
 g.strokeStyle='rgba(206,184,140,.7)'; g.lineWidth=1.1; g.beginPath(); g.moveTo(46,-226); g.quadraticCurveTo(34,-168,10,-112); g.stroke(); }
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
/** Centre of a plate (half its width: hw) over the object at x, slid off the doors on either side as far as the screen lets it. */
function labelClear(cx,hw,x,roomId){ if(!intOn()||summitOn())return cx;
 const rest=roomObjX(EXP.map.rooms[roomId].type); let l=hw+2,r=VW-hw-2;
 for(const d of intDoors(roomId,intBackId(roomId)))if(d.kind==='wall'){ const dx=d.x-rest+x,w=d.w/2+hw+2;
  if(dx>x)r=Math.min(r,dx-w); else l=Math.max(l,dx+w); }
 return l>r?clamp(cx,Math.min(l,VW-hw-2),Math.max(hw+2,r)):clamp(cx,l,r); }
function objectLabel(ctx,t,s,room,x,y,k,active,interactive){
 if(active&&interactive){ ctx.textAlign='center';
  const hover=!!s.hoverObj;
  let label=room.type==='curio'?findCurio(room.curio).n:place().rooms[room.type];
  if(s.curioChoice&&hover){
   const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
   label=hasItem?`${tapVerb()} · ${Tx('Use {n}',{n:PROVISIONS[curio.item].n})}`:`${tapVerb()} · ${Tx('Search bare-handed')}`;
  }
  // measured to fit the screen, and kept clear of the door plaques above
  let fs=14.5; ctx.font=`700 ${fs}px Cinzel,serif`;
  let tw=ctx.measureText(label).width;
  if(tw>VW-44){ fs=Math.max(11,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`;
   tw=ctx.measureText(label).width; }
  let ly2=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)ly2=Math.max(ly2,s.doorLabelBottom+26);
  let lx2=clamp(x,tw/2+12,Math.max(tw/2+12,VW-tw/2-12));
  lx2=labelClear(lx2,tw/2+11,x,room.id);
  // when the party has walked up to the object in landscape, the front
  // hero's stat plate would cover the label — slide it clear to the right
  if(!PORTRAIT){ const frontRight=partyPos(0).x+clamp(L.spacing-8,56,112)/2+6;
   lx2=clamp(Math.max(lx2,frontRight+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); }
  lx2=clamp(Math.max(lx2,errandPlateRight()+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); // clear of the errand hero's plate
  const sb=s.signBox; // a signpost beside it: the plate goes above its boards, never under them
  if(sb&&lx2-tw/2-11<sb.r&&lx2+tw/2+11>sb.x&&ly2+8>sb.y)ly2=Math.max(L.stageTop+20,sb.y-9);
  // the plate and its words stand still, only the mark under them bobs
  still(ctx,'room.label',[label,fs.toFixed(2),hover].join('|'),lx2-tw/2-11,ly2-20,tw+22,29,g=>{
   tagPlate(g,lx2-tw/2-9,ly2-18,tw+18,25,hover); g.textAlign='center'; g.font=`700 ${fs}px Cinzel,serif`;
   g.fillStyle=hover?'#fffdf2':'#ffe9b8'; g.fillText(label,lx2,ly2); });
  if(s.objectRect){ // the plate is wider than the object: tapping the label itself must work too
   const r=s.objectRect,x0=Math.min(r.x,lx2-tw/2-9),y0=Math.min(r.y,ly2-18);
   r.w=Math.max(r.x+r.w,lx2+tw/2+9)-x0;r.h=Math.max(r.y+r.h,ly2+7)-y0;r.x=x0;r.y=y0; }
  objectMark(ctx,x,ly2+24+Math.sin(t*3)*2.5,hover); } // under the plate, aimed at the object itself
}
