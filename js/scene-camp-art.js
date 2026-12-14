/* The Hollow Estate — Ještěd · js/scene-camp-art.js
   Camp props with painted depth: textured canvas tents and the carriage body are baked once into
   offscreen sprites (2x, inked outline, grain, firelit flank); the campfire is drawn live with layered
   flames, lit stones, charred logs and rising embers. Used by scene-exterior-camp.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const CAMP_BAKE=new Map(), CAMP_PX=2; // baked sprites at 2x virtual pixels, drawn scaled down
/** Bake (once) and return an offscreen sprite of w x h virtual px; draw() gets a context already scaled to virtual px. */
function campBake(key,w,h,draw){ let c=CAMP_BAKE.get(key);
 if(!c){ c=document.createElement('canvas'); c.width=Math.ceil(w*CAMP_PX); c.height=Math.ceil(h*CAMP_PX);
  const g=c.getContext('2d'); g.scale(CAMP_PX,CAMP_PX); draw(g); CAMP_BAKE.set(key,c); }
 return c; }
/** Fine grain speckle over whatever is clipped: weave, wood or weathering (deterministic, extHash). */
function campGrain(g,x0,y0,w,h,seed,dark=.22,light=.08){
 for(let i=0;i<w*h/38;i++){ const px=x0+extHash(seed+i*1.37)*w,py=y0+extHash(seed+i*2.91)*h,r=extHash(seed+i*.53);
  g.fillStyle=r<.62?`rgba(0,0,0,${dark*r})`:`rgba(255,236,200,${light*(r-.5)})`; g.fillRect(px,py,1.2,1.2); } }
/** Baked tent: front face lit warm from the fire side (left), receding flank in cool shadow, seams, tied-back flaps,
    guy ropes and pegs, snow on the ridge and drifted at the hem. Origin of the sprite = ground centre at (w+24, h+20). */
function campTentSprite(w,h,col){
 const ox=w+24,oy=h+20,W=2*w+48+w*.4,H=h+34;
 return campBake(`tent|${w}|${h}|${col.join()}`,W,H,g=>{ g.translate(ox,oy);
  g.fillStyle='rgba(3,6,12,.5)'; g.beginPath(); g.ellipse(w*.16,3,w*1.3,7,0,0,6.283); g.fill();
  // receding right flank (shadow side) behind the front face
  g.fillStyle='#0d121a'; g.strokeStyle='#04060a'; g.lineWidth=2;
  g.beginPath(); g.moveTo(0,-h); g.lineTo(w*.38,-h+7); g.lineTo(w*1.36,-3); g.lineTo(w,0); g.closePath(); g.fill(); g.stroke();
  // front face
  const fg=g.createLinearGradient(-w,-h*.4,w,0); fg.addColorStop(0,col[0]); fg.addColorStop(.55,col[1]); fg.addColorStop(1,col[2]);
  g.fillStyle=fg; g.beginPath(); g.moveTo(-w,0); g.quadraticCurveTo(-w*.48,-h*.47,0,-h); g.quadraticCurveTo(w*.5,-h*.5,w,0);
   g.closePath(); g.fill();
  g.save(); g.clip(); campGrain(g,-w,-h,2*w,h,w*7+h,.28,.1);
  g.strokeStyle='rgba(0,0,0,.26)'; g.lineWidth=1.1;                       // sagging seams from the ridge
  for(const f of [-.62,-.3,.3,.62]){ g.beginPath(); g.moveTo(0,-h); g.quadraticCurveTo(w*f*.42,-h*.42,w*f,0); g.stroke(); }
  const rim=g.createLinearGradient(-w,0,-w*.2,0); rim.addColorStop(0,'rgba(255,170,80,.3)'); rim.addColorStop(1,'rgba(255,170,80,0)');
  g.fillStyle=rim; g.fillRect(-w,-h,w,h); g.restore();                   // firelight on the near flank
  g.strokeStyle='#05070c'; g.lineWidth=2.2;
  g.beginPath(); g.moveTo(-w,0); g.quadraticCurveTo(-w*.48,-h*.47,0,-h); g.quadraticCurveTo(w*.5,-h*.5,w,0); g.stroke();
  // doorway (dark inside) with tied-back flaps
  g.fillStyle='#070a10'; g.beginPath(); g.moveTo(-w*.26,0); g.lineTo(0,-h*.58); g.lineTo(w*.26,0); g.closePath(); g.fill();
  g.fillStyle='rgba(0,0,0,.35)';
  for(const sg of [-1,1]){ g.beginPath(); g.moveTo(0,-h*.58); g.quadraticCurveTo(sg*w*.2,-h*.28,sg*w*.36,-2); g.lineTo(sg*w*.26,0);
   g.closePath(); g.fill(); }
  g.strokeStyle='rgba(214,180,120,.55)'; g.lineWidth=1;
  for(const sg of [-1,1]){ g.beginPath(); g.moveTo(sg*w*.2,-h*.3); g.lineTo(sg*w*.28,-h*.27); g.stroke(); }
  // guy ropes to pegs
  g.strokeStyle='rgba(196,170,126,.7)'; g.lineWidth=.9;
  for(const sg of [-1,1]){ g.beginPath(); g.moveTo(sg*w*.55,-h*.46); g.lineTo(sg*(w+18),0); g.stroke();
   g.strokeStyle='#1a120a'; g.lineWidth=2; g.beginPath(); g.moveTo(sg*(w+18),2); g.lineTo(sg*(w+16),-5); g.stroke();
   g.strokeStyle='rgba(196,170,126,.7)'; g.lineWidth=.9; }
  // ridge pole and snow
  g.strokeStyle='#150e08'; g.lineWidth=2.6; g.beginPath(); g.moveTo(0,-h); g.lineTo(0,-h-13); g.stroke();
  g.fillStyle='rgba(230,242,255,.92)';
  g.beginPath(); g.moveTo(-w*.38,-h*.6); g.quadraticCurveTo(-w*.2,-h*.86,0,-h-1); g.quadraticCurveTo(w*.2,-h*.86,w*.4,-h*.6);
  g.quadraticCurveTo(w*.16,-h*.7,0,-h*.74); g.quadraticCurveTo(-w*.18,-h*.68,-w*.38,-h*.6); g.fill();
  g.fillStyle='rgba(200,224,248,.6)'; for(const f of [-.24,.06,.3]){ g.beginPath(); g.moveTo(w*f-1.5,-h*.66); g.lineTo(w*f,-h*.6);
   g.lineTo(w*f+1.5,-h*.66); g.fill(); }
  g.fillStyle='rgba(226,240,254,.9)'; g.beginPath(); g.moveTo(-w-6,1); g.quadraticCurveTo(-w*.4,-9,0,-2);
   g.quadraticCurveTo(w*.6,-10,w*1.3,1); g.closePath(); g.fill(); }); }
/** Draw a tent; a lit tent gets a live, flickering warm doorway over the baked dark one. */
function campTentArt(ctx,t,x,y,w,h,col,lit){ const sp=campTentSprite(w,h,col);
 ctx.drawImage(sp,x-(w+24),y-(h+20),sp.width/CAMP_PX,sp.height/CAMP_PX);
 if(!lit)return; const fl=.82+.14*(reducedMotion()?0:Math.sin(t*5.3)+.4*Math.sin(t*8.9));
 const dg=ctx.createLinearGradient(x,y,x,y-h*.58); dg.addColorStop(0,`rgba(255,196,104,${.85*fl})`);
  dg.addColorStop(1,`rgba(180,96,40,${.5*fl})`);
 ctx.fillStyle=dg; ctx.beginPath(); ctx.moveTo(x-w*.24,y); ctx.lineTo(x,y-h*.55); ctx.lineTo(x+w*.24,y); ctx.closePath(); ctx.fill(); }
/** Baked carriage body (no wheels, lamp or window light): planked panels, iron trim, door with crest, roof rail with luggage. */
function campCarriageSprite(){ return campBake('carriage',260,190,g=>{ g.translate(130,172);
 g.fillStyle='#2d1e11'; g.strokeStyle='#05070c'; g.lineWidth=2;
 g.beginPath(); g.moveTo(-112,-22); g.lineTo(-58,-38); g.lineTo(-58,-30); g.lineTo(-112,-16); g.closePath(); g.fill(); g.stroke();
 const body=()=>{ g.beginPath(); g.moveTo(-66,-30); g.quadraticCurveTo(-76,-78,-70,-122); g.quadraticCurveTo(0,-152,70,-122);
  g.quadraticCurveTo(76,-78,66,-30); g.closePath(); };
 const cg=g.createLinearGradient(-70,-150,70,-30); cg.addColorStop(0,'#5e4024'); cg.addColorStop(.5,'#35210f');
  cg.addColorStop(1,'#170e07');
 body(); g.fillStyle=cg; g.fill();
 g.save(); body(); g.clip(); campGrain(g,-76,-152,152,124,91,.3,.09);
 g.strokeStyle='rgba(0,0,0,.32)'; g.lineWidth=1; for(let px=-60;px<=60;px+=12){ g.beginPath(); g.moveTo(px,-140);
  g.lineTo(px*.96,-30); g.stroke(); }
 const rim=g.createLinearGradient(-76,0,-30,0); rim.addColorStop(0,'rgba(255,176,90,.26)'); rim.addColorStop(1,'rgba(255,176,90,0)');
 g.fillStyle=rim; g.fillRect(-76,-152,50,124); g.restore();
 body(); g.strokeStyle='#05070c'; g.lineWidth=2.6; g.stroke();
 g.strokeStyle='#5d5446'; g.lineWidth=2.4;                                  // iron trim: belt line and corner straps
 g.beginPath(); g.moveTo(-70,-58); g.quadraticCurveTo(0,-64,70,-58); g.stroke();
 for(const sx of [-1,1]){ g.beginPath(); g.moveTo(sx*66,-34); g.quadraticCurveTo(sx*74,-78,sx*69,-118); g.stroke(); }
 g.fillStyle='#1d1510'; g.strokeStyle='#05070c'; g.lineWidth=2.2;           // roof and rail with a strapped trunk
 g.beginPath(); g.moveTo(-74,-118); g.quadraticCurveTo(0,-156,74,-118); g.lineTo(70,-110); g.quadraticCurveTo(0,-142,-70,-110);
  g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#3b2a18'; g.fillRect(-30,-162,52,16); g.strokeRect(-30,-162,52,16);
 g.strokeStyle='#8c7046'; g.lineWidth=1.4; g.beginPath(); g.moveTo(-14,-162); g.lineTo(-14,-146); g.moveTo(8,-162);
  g.lineTo(8,-146); g.stroke();
 g.fillStyle='rgba(230,242,255,.92)'; g.beginPath(); g.moveTo(-62,-126); g.quadraticCurveTo(-34,-150,-32,-146); g.lineTo(24,-147);
 g.quadraticCurveTo(40,-150,62,-126); g.quadraticCurveTo(0,-144,-62,-126); g.fill(); g.fillRect(-30,-165,52,4);
 g.strokeStyle='rgba(204,166,90,.75)'; g.lineWidth=2; g.strokeRect(-32,-104,64,66);  // door panel, step and crest
 g.fillStyle='#2a1c10'; g.fillRect(-20,-30,40,6); g.strokeStyle='#05070c'; g.lineWidth=1.4; g.strokeRect(-20,-30,40,6);
 g.fillStyle='#b8934a'; g.strokeStyle='#3a2a12'; g.lineWidth=1.2;
 g.beginPath(); g.moveTo(0,-62); g.lineTo(9,-53); g.lineTo(0,-43); g.lineTo(-9,-53); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#242a34'; g.strokeStyle='#05070c'; g.lineWidth=1.6; g.fillRect(54,-104,12,18); g.strokeRect(54,-104,12,18); }); }
/** Flame tongues of the campfire in three layers (ember red, orange, white-hot core), each tongue licking on its own
    phase and fading to nothing at the tip; a soft additive bloom at the base. Origin = fire centre on the ground. */
const CAMP_TONGUES=[[0,1,0,1],[-9,.72,1.3,.8],[9,.78,2.6,.85],[-15,.5,3.7,.6],[15,.46,4.9,.62],[-4,.86,5.8,.7],[5,.9,.7,.66]];
function campFlames(ctx,t,fl,rm){
 // teardrop: a round bulb on the embers drawn up into a curling tip
 const tongue=(cx,wd,ht,sway)=>{ ctx.beginPath(); ctx.moveTo(cx,-3);
  ctx.bezierCurveTo(cx-wd*1.5,-3-ht*.08,cx-wd*.9+sway*.2,-ht*.55,cx+sway,-ht);
  ctx.bezierCurveTo(cx+wd*.6+sway*.5,-ht*.6,cx+wd*1.5,-3-ht*.1,cx,-3); ctx.closePath(); ctx.fill(); };
 for(const {ht,wd,c0,c1,n} of [{ht:62,wd:17,c0:'rgba(196,52,20,.95)',c1:'rgba(120,24,10,0)',n:7},
  {ht:48,wd:13,c0:'rgba(255,128,40,.95)',c1:'rgba(230,80,26,0)',n:5},{ht:30,wd:9,c0:'rgba(255,246,206,1)',c1:'rgba(255,200,100,0)',n:3}]){
  const gr=ctx.createLinearGradient(0,-4,0,-ht*1.05); gr.addColorStop(0,c0); gr.addColorStop(.3,c0); gr.addColorStop(1,c1);
  ctx.fillStyle=gr;
  for(let i=0;i<n;i++){ const [ox,hk,ph,wk]=CAMP_TONGUES[i],lick=rm?1:.82+.22*Math.sin(t*(7.3+i*.9)+ph);
   const sway=rm?0:Math.sin(t*5.2+ph*1.7)*5*hk;
   tongue(ox*(wd/14),wd*wk,ht*hk*lick*fl,sway); } }
 ctx.save(); ctx.globalCompositeOperation='lighter';
 const bl=ctx.createRadialGradient(0,-12,1,0,-12,26);
 bl.addColorStop(0,`rgba(255,220,150,${.55*fl})`); bl.addColorStop(1,'rgba(255,140,50,0)');
 ctx.fillStyle=bl; ctx.beginPath(); ctx.ellipse(0,-12,26,20,0,0,6.283); ctx.fill(); ctx.restore();
}
/** Live campfire: charred bed, firelit stones, crossed logs with glowing ends, three flame layers and rising embers. */
function campFireArt(ctx,t,x,y,sc){
 const rm=reducedMotion(),fl=.86+.16*(rm?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(0,-24,4,0,-24,138*fl);
 fg.addColorStop(0,'rgba(255,210,112,.9)'); fg.addColorStop(.45,'rgba(255,128,48,.4)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(0,-24,138*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='rgba(18,12,10,.85)'; ctx.beginPath(); ctx.ellipse(0,-1,24,5,0,0,6.283); ctx.fill();
 for(let i=0;i<9;i++){ const a=Math.PI*(.02+i*.12),sx=Math.cos(a)*22,sy=-2+Math.sin(a)*3.6,rx=4.6+extHash(i*3.1)*3.4,ry=3.2+extHash(i*5.7)*1.6;
  const sg=ctx.createLinearGradient(0,sy-ry,0,sy+ry); sg.addColorStop(0,i%3?'#8a6a50':'#a2774f'); sg.addColorStop(.45,'#3a3d46');
  sg.addColorStop(1,'#12151b');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.ellipse(sx,sy,rx,ry,(extHash(i*7.7)-.5)*.5,0,6.283); ctx.fill();
  ctx.strokeStyle='rgba(5,7,10,.6)'; ctx.lineWidth=.8; ctx.stroke(); }
 ctx.lineCap='round';
 for(const [x0,y0,x1,y1] of [[-16,-3,14,-12],[16,-3,-14,-12],[-6,-2,8,-16]]){
  ctx.strokeStyle='#1c120a'; ctx.lineWidth=6.5; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
  ctx.strokeStyle='#4a3220'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(x0,y0-1.5); ctx.lineTo(x1,y1-1.5); ctx.stroke();
  ctx.fillStyle=`rgba(255,120,40,${.75*fl})`; ctx.beginPath(); ctx.arc(x0,y0,2.6,0,6.283); ctx.fill(); }
 campFlames(ctx,t,fl,rm);
 if(!rm){ ctx.fillStyle='#ffc46a';
  for(let i=0;i<7;i++){ const ph=(t*.55+i/7)%1;
   ctx.globalAlpha=(1-ph)*.9; ctx.beginPath(); ctx.arc(Math.sin(i*2.3+t*1.4)*12*ph,-24-ph*96,1.6*(1-ph*.5),0,6.283); ctx.fill(); }
  ctx.globalAlpha=1; }
 ctx.restore(); }
