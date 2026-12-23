/* The Hollow Estate · js/scene-camp-art.js
   Camp props with painted depth: patched canvas tents and the asymmetric gothic Bohemian stagecoach body
   are baked once into offscreen 2x sprites (heavy ink contours, wood grain, iron C-springs, firelit flank);
   the campfire is drawn live with layered flames, lit hearth stones, charred logs and rising embers.
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
const CAMP_BAKE=new Map(), CAMP_PX=2;
onCanvasesLost(()=>{ CAMP_BAKE.clear(); PAINT_TILE=null; });
/** Bake (once) and return an offscreen sprite of w x h virtual px; draw() gets a context scaled to virtual px. The art is
 *  then finished with the party's own light and brushwork (paintFinish), so objects and painted figures share one look;
 *  lit = 0 leaves it as drawn. */
function campBake(key,w,h,draw,lit=1){ let c=CAMP_BAKE.get(key);
 if(!c){ c=document.createElement('canvas'); c.width=Math.ceil(w*CAMP_PX); c.height=Math.ceil(h*CAMP_PX);
  const g=c.getContext('2d'); g.scale(CAMP_PX,CAMP_PX); g.save(); draw(g); g.restore(); if(lit)paintFinish(c,lit); CAMP_BAKE.set(key,c); }
 return c; }
let PAINT_TILE=/** @type {HTMLCanvasElement|null} */(null);
/** Brushwork, 256 px, seamless: short dabs in loose rows, half of them lighter and half darker than mid grey. */
function paintTile(){ if(PAINT_TILE)return PAINT_TILE; const c=document.createElement('canvas'),N=256; c.width=c.height=N;
 const g=c.getContext('2d'); g.fillStyle='#808080'; g.fillRect(0,0,N,N); g.lineCap='round';
 for(let i=0;i<1500;i++){ const x=extHash(i*1.7)*N,y=extHash(i*3.1)*N,a=-.9+(extHash(i*5.3)-.5)*1.1,l=3+extHash(i*7.9)*15,v=extHash(i*2.3);
  g.strokeStyle=v>.5?`rgba(255,246,226,${.05+.13*extHash(i*4.7)})`:`rgba(8,10,20,${.06+.16*extHash(i*4.7)})`;
   g.lineWidth=1+extHash(i*6.1)*4.4;
  for(const ox of [-N,0,N])for(const oy of [-N,0,N]){ if(x+ox<-20||x+ox>N+20||y+oy<-20||y+oy>N+20)continue;
   g.beginPath(); g.moveTo(x+ox,y+oy); g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l); g.stroke(); } }
 return PAINT_TILE=c; }
/** The last layer of every baked object: brushwork in its own shape, then the light the figures get (bakeLight): the lantern
 *  from the party's side (left), moonlight on the far shoulder, dark at the foot. */
function paintFinish(c,k=1){ const W=c.width,H=c.height,g=c.getContext('2d'),own=document.createElement('canvas'); own.width=W;
 own.height=H;
 const o=own.getContext('2d'); o.fillStyle=o.createPattern(paintTile(),'repeat'); o.fillRect(0,0,W,H);
 o.globalCompositeOperation='destination-in'; o.drawImage(c,0,0);
 g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='overlay'; g.globalAlpha=.85*k; g.drawImage(own,0,0); g.restore();
 o.globalCompositeOperation='copy'; o.drawImage(c,0,0); g.save(); g.setTransform(1,0,0,1,0,0);
 bakeLight(g,own,0,0,W,H,{rimDX:-7,rimDY:0,rimWarm:`rgba(255,186,100,${.5*k})`,rimCool:`rgba(150,200,255,${.5*k})`}); g.restore(); }
/** Fine grain speckle over whatever is clipped: weave, wood or weathering (deterministic, extHash). */
function campGrain(g,x0,y0,w,h,seed,dark=.24,light=.09){
 for(let i=0;i<w*h/36;i++){ const px=x0+extHash(seed+i*1.37)*w,py=y0+extHash(seed+i*2.91)*h,r=extHash(seed+i*.53);
  g.fillStyle=r<.62?`rgba(0,0,0,${dark*r})`:`rgba(255,236,200,${light*(r-.5)})`; g.fillRect(px,py,1.2,1.2); } }
/** Baked shelter tent: firelit front flank, patched canvas, crossed ridge-poles, guy ropes, snow cap. Origin = (w+24, h+20). */
function campTentSprite(w,h,col){
 const ox=w+24,oy=h+20,W=2*w+48+w*.42,H=h+36;
 return campBake(`tent|${w}|${h}|${col.join()}`,W,H,g=>{ g.translate(ox,oy);
  g.fillStyle='rgba(3,6,12,.56)'; g.beginPath(); g.ellipse(w*.16,3,w*1.32,7.5,0,0,6.283); g.fill();
  g.fillStyle='#0b1018'; g.strokeStyle='#04060a'; g.lineWidth=2.4;
  g.beginPath(); g.moveTo(0,-h); g.lineTo(w*.4,-h+7); g.lineTo(w*1.38,-3); g.lineTo(w,0); g.closePath(); g.fill(); g.stroke();
  const fg=g.createLinearGradient(-w,-h*.4,w,0); fg.addColorStop(0,col[0]); fg.addColorStop(.54,col[1]); fg.addColorStop(1,col[2]);
  g.fillStyle=fg; g.beginPath(); g.moveTo(-w,0); g.quadraticCurveTo(-w*.48,-h*.47,0,-h); g.quadraticCurveTo(w*.5,-h*.5,w,0);
  g.closePath(); g.fill();
  g.save(); g.clip(); campGrain(g,-w,-h,2*w,h,w*7+h,.32,.11);
  g.strokeStyle='rgba(0,0,0,.32)'; g.lineWidth=1.2;
  for(const f of [-.62,-.3,.3,.62]){ g.beginPath(); g.moveTo(0,-h); g.quadraticCurveTo(w*f*.42,-h*.42,w*f,0); g.stroke(); }
  g.fillStyle='rgba(38,28,20,.55)'; g.strokeStyle='#080b12'; g.lineWidth=1.1;
  g.beginPath(); g.roundRect(-w*.54,-h*.42,w*.24,h*.18,2); g.fill(); g.stroke();
  const rim=g.createLinearGradient(-w,0,-w*.15,0); rim.addColorStop(0,'rgba(255,168,78,.36)'); rim.addColorStop(1,'rgba(255,168,78,0)');
  g.fillStyle=rim; g.fillRect(-w,-h,w,h); g.restore();
  g.strokeStyle='#04070d'; g.lineWidth=2.6;
  g.beginPath(); g.moveTo(-w,0); g.quadraticCurveTo(-w*.48,-h*.47,0,-h); g.quadraticCurveTo(w*.5,-h*.5,w,0); g.stroke();
  g.fillStyle='#06090f'; g.beginPath(); g.moveTo(-w*.26,0); g.lineTo(0,-h*.58); g.lineTo(w*.26,0); g.closePath(); g.fill();
  g.fillStyle='rgba(0,0,0,.42)';
  for(const sg of [-1,1]){ g.beginPath(); g.moveTo(0,-h*.58); g.quadraticCurveTo(sg*w*.2,-h*.28,sg*w*.37,-2);
   g.lineTo(sg*w*.26,0); g.closePath(); g.fill(); }
  g.strokeStyle='rgba(196,170,126,.65)'; g.lineWidth=1;
  for(const sg of [-1,1]){ g.beginPath(); g.moveTo(sg*w*.55,-h*.46); g.lineTo(sg*(w+18),0); g.stroke();
   g.strokeStyle='#140e09'; g.lineWidth=2.2; g.beginPath(); g.moveTo(sg*(w+18),2); g.lineTo(sg*(w+16),-6); g.stroke();
   g.strokeStyle='rgba(196,170,126,.65)'; g.lineWidth=1; }
  g.strokeStyle='#120c07'; g.lineWidth=2.8; g.lineCap='round';
  g.beginPath(); g.moveTo(-4,-h+2); g.lineTo(5,-h-13); g.moveTo(4,-h+2); g.lineTo(-5,-h-13); g.stroke();
  g.fillStyle='rgba(228,241,255,.92)';
  g.beginPath(); g.moveTo(-w*.4,-h*.58); g.quadraticCurveTo(-w*.2,-h*.86,0,-h-1); g.quadraticCurveTo(w*.2,-h*.86,w*.42,-h*.58);
  g.quadraticCurveTo(w*.16,-h*.7,0,-h*.74); g.quadraticCurveTo(-w*.18,-h*.68,-w*.4,-h*.58); g.fill();
  g.fillStyle='rgba(222,238,254,.9)'; g.beginPath(); g.moveTo(-w-7,1); g.quadraticCurveTo(-w*.4,-9,0,-2);
  g.quadraticCurveTo(w*.6,-10,w*1.3,1); g.closePath(); g.fill(); }); }
/** Draw a tent; a lit tent gets a live flickering warm doorway over the baked dark interior. */
function campTentArt(ctx,t,x,y,w,h,col,lit){ const sp=campTentSprite(w,h,col);
 ctx.drawImage(sp,x-(w+24),y-(h+20),sp.width/CAMP_PX,sp.height/CAMP_PX);
 if(!lit)return; const fl=.82+.14*(reducedMotion()?0:Math.sin(t*5.3)+.4*Math.sin(t*8.9));
 const dg=ctx.createLinearGradient(x,y,x,y-h*.58); dg.addColorStop(0,`rgba(255,196,104,${.86*fl})`);
 dg.addColorStop(1,`rgba(176,88,34,${.52*fl})`);
 ctx.fillStyle=dg; ctx.beginPath(); ctx.moveTo(x-w*.24,y); gDoorPath(ctx,x,y,w,h); ctx.fill(); }
function gDoorPath(ctx,x,y,w,h){ ctx.lineTo(x,y-h*.55); ctx.lineTo(x+w*.24,y); ctx.closePath(); }
/** Baked gothic Bohemian stagecoach body (280x196, origin 140,174): driver's box, rear luggage boot, C-springs, heavy ink. */
function campCarriageSprite(){ return campBake('carriage2',280,196,g=>{ g.translate(140,174);
 g.strokeStyle='#05080e'; g.lineCap='round'; g.lineJoin='round';
 // hitching pole, undercarriage perch & curved wrought-iron C-springs
 g.fillStyle='#26190e'; g.lineWidth=2.4;
 g.beginPath(); g.moveTo(-124,-18); g.lineTo(-62,-36); g.lineTo(-62,-29); g.lineTo(-124,-12); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='#141922'; g.lineWidth=4.2; g.beginPath(); g.moveTo(-64,-26); g.lineTo(66,-26); g.stroke();
 g.strokeStyle='#2c3544'; g.lineWidth=2.6;
 g.beginPath(); g.moveTo(-68,-26); g.bezierCurveTo(-84,-28,-82,-54,-62,-56);
 g.moveTo(64,-26); g.bezierCurveTo(84,-28,84,-58,62,-60); g.stroke();
 // front coachman's box & footboard (left) + rear leather luggage boot (right)
 g.fillStyle='#24170d'; g.strokeStyle='#04070d'; g.lineWidth=2.4;
 g.beginPath(); g.moveTo(-88,-54); g.lineTo(-64,-54); g.lineTo(-58,-96); g.lineTo(-76,-94); g.lineTo(-80,-68);
 g.lineTo(-94,-64); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#1f150e';
 g.beginPath(); g.moveTo(60,-42); g.lineTo(86,-46); g.lineTo(82,-82); g.lineTo(62,-84); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='#6e5534'; g.lineWidth=1.5; g.beginPath(); g.moveTo(73,-83); g.lineTo(75,-44); g.stroke();
 // curved gothic coach cabin hull
 const body=()=>{ g.beginPath(); g.moveTo(-58,-34); g.bezierCurveTo(-72,-62,-72,-98,-64,-124);
  g.quadraticCurveTo(-2,-148,62,-124); g.bezierCurveTo(70,-96,68,-60,56,-34); g.closePath(); };
 const cg=g.createLinearGradient(-68,-146,68,-32); cg.addColorStop(0,'#5a3b20'); cg.addColorStop(.48,'#2f1c0e');
 cg.addColorStop(1,'#120b06');
 body(); g.fillStyle=cg; g.fill();
 g.save(); body(); g.clip(); campGrain(g,-72,-148,144,118,91,.34,.1);
 g.strokeStyle='rgba(0,0,0,.4)'; g.lineWidth=1.2;
 for(let px=-54;px<=54;px+=11){ g.beginPath(); g.moveTo(px,-138); g.lineTo(px*.94,-32); g.stroke(); }
 g.fillStyle='rgba(154,182,210,.16)'; g.fillRect(-70,-46,140,14);
 const rim=g.createLinearGradient(-72,0,-24,0); rim.addColorStop(0,'rgba(255,172,84,.3)'); rim.addColorStop(1,'rgba(255,172,84,0)');
 g.fillStyle=rim; g.fillRect(-72,-148,52,118); g.restore();
 body(); g.strokeStyle='#04070d'; g.lineWidth=3; g.stroke();
 // forged iron belt molding, corner brackets & recessed door with estate crest
 g.strokeStyle='#4e483e'; g.lineWidth=2.6;
 g.beginPath(); g.moveTo(-67,-64); g.quadraticCurveTo(0,-70,65,-64); g.stroke();
 g.strokeStyle='#080b11'; g.lineWidth=2.2; g.strokeRect(-27,-108,54,70);
 g.strokeStyle='rgba(188,150,78,.65)'; g.lineWidth=1.3; g.strokeRect(-24,-105,48,64);
 g.fillStyle='#1d150e'; g.strokeStyle='#04070d'; g.lineWidth=1.8; g.fillRect(-16,-33,32,6); g.strokeRect(-16,-33,32,6);
 g.fillStyle='#b69148'; g.strokeStyle='#2a1d0b'; g.lineWidth=1.2;
 g.beginPath(); g.moveTo(0,-60); g.lineTo(8,-52); g.lineTo(0,-42); g.lineTo(-8,-52); g.closePath(); g.fill(); g.stroke();
 // arched overhanging roof, iron luggage rail, strapped chest & drifted snow cap with icicles
 g.fillStyle='#17120e'; g.strokeStyle='#04070d'; g.lineWidth=2.6;
 g.beginPath(); g.moveTo(-72,-120); g.quadraticCurveTo(-2,-154,70,-120); g.lineTo(65,-112);
 g.quadraticCurveTo(-2,-141,-67,-112); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#382615'; g.fillRect(-26,-160,54,16); g.strokeRect(-26,-160,54,16);
 g.strokeStyle='#8e7248'; g.lineWidth=1.5;
 g.beginPath(); g.moveTo(-10,-160); g.lineTo(-10,-144); g.moveTo(12,-160); g.lineTo(12,-144); g.stroke();
 g.fillStyle='rgba(226,240,255,.92)'; g.beginPath(); g.moveTo(-66,-123);
 g.quadraticCurveTo(-32,-149,-26,-145); g.lineTo(28,-145); g.quadraticCurveTo(44,-147,64,-123);
 g.quadraticCurveTo(-2,-141,-66,-123); g.fill(); g.fillRect(-26,-163,54,4.5);
 g.fillStyle='rgba(188,222,250,.62)';
 for(const ix of [-46,-18,16,44]){ g.beginPath(); g.moveTo(ix-2,-116); g.lineTo(ix,-107); g.lineTo(ix+2,-116); g.fill(); }
}); }
const CAMP_TONGUES=[[0,1,0,1],[-9,.72,1.3,.8],[9,.78,2.6,.85],[-15,.5,3.7,.6],[15,.46,4.9,.62],[-4,.86,5.8,.7],[5,.9,.7,.66]];
function campFlames(ctx,t,fl,rm){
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
/** Live campfire: charred bed, inked hearth stones, crossed logs with glowing ends, three flame layers and rising embers. */
function campFireArt(ctx,t,x,y,sc){
 const rm=reducedMotion(),fl=.86+.16*(rm?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(0,-24,4,0,-24,142*fl);
 fg.addColorStop(0,'rgba(255,210,112,.9)'); fg.addColorStop(.45,'rgba(255,128,48,.42)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(0,-24,142*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='rgba(12,8,7,.9)'; ctx.beginPath(); ctx.ellipse(0,-1,25,5.5,0,0,6.283); ctx.fill();
 for(let i=0;i<9;i++){
  const a=Math.PI*(.02+i*.12),sx=Math.cos(a)*22,sy=-2+Math.sin(a)*3.8,rx=5+extHash(i*3.1)*3.4,ry=3.4+extHash(i*5.7)*1.6;
  const sg=ctx.createLinearGradient(0,sy-ry,0,sy+ry); sg.addColorStop(0,i%3?'#947052':'#b08256'); sg.addColorStop(.48,'#3a3e48');
  sg.addColorStop(1,'#0f1218');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.ellipse(sx,sy,rx,ry,(extHash(i*7.7)-.5)*.5,0,6.283); ctx.fill();
  ctx.strokeStyle='#05070c'; ctx.lineWidth=1.3; ctx.stroke();
 }
 ctx.lineCap='round';
 for(const [x0,y0,x1,y1] of [[-16,-3,14,-12],[16,-3,-14,-12],[-6,-2,8,-16]]){
  ctx.strokeStyle='#150d07'; ctx.lineWidth=6.8; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
  ctx.strokeStyle='#4e3420'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(x0,y0-1.5); ctx.lineTo(x1,y1-1.5); ctx.stroke();
  ctx.fillStyle=`rgba(255,126,42,${.8*fl})`; ctx.beginPath(); ctx.arc(x0,y0,2.7,0,6.283); ctx.fill();
 }
 campFlames(ctx,t,fl,rm);
 if(!rm){ ctx.fillStyle='#ffc46a';
  for(let i=0;i<7;i++){ const ph=(t*.55+i/7)%1;
   ctx.globalAlpha=(1-ph)*.9; ctx.beginPath(); ctx.arc(Math.sin(i*2.3+t*1.4)*12*ph,-24-ph*96,1.6*(1-ph*.5),0,6.283); ctx.fill(); }
  ctx.globalAlpha=1; }
 ctx.restore(); }
