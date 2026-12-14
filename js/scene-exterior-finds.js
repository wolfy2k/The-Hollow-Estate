/* The Hollow Estate — Ještěd · js/scene-exterior-finds.js
   Roadside finds with their own art: the abandoned supply cart, roadside gibbet, charcoal burner's kiln,
   woodcutter's stack and hunter's high seat. Static parts are baked once (campBake, 2x); only the
   swinging cage, the kiln's vents and its smoke are drawn live. Origin of every prop = ground centre (x,y).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A timber beam from (x0,y0) to (x1,y1): ink edge, wood body, a lit edge along its upper side. */
function findBeam(g,x0,y0,x1,y1,w,col='#46301b'){
 const len=Math.hypot(x1-x0,y1-y0)||1,nx=(y0-y1)/len*w*.28,ny=(x1-x0)/len*w*.28;
 g.lineCap='butt';
 g.strokeStyle='#07080b'; g.lineWidth=w+2.4; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke();
 g.strokeStyle=col; g.lineWidth=w; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke();
 g.strokeStyle='rgba(226,190,140,.18)'; g.lineWidth=Math.max(.8,w*.22);
 g.beginPath(); g.moveTo(x0-nx,y0-ny); g.lineTo(x1-nx,y1-ny); g.stroke(); }
/** A lumpy ridge of snow lying along the top of a near-horizontal edge. */
function findSnow(g,x0,y0,x1,y1,th){
 g.fillStyle='rgba(228,240,252,.9)'; g.beginPath(); g.moveTo(x0,y0);
 for(let i=1;i<=8;i++){ const f=i/8; g.lineTo(x0+(x1-x0)*f,y0+(y1-y0)*f-th*Math.sin(Math.PI*f)*(.75+.5*extHash(x0+i*3.1))); }
 g.lineTo(x1,y1+1.2); g.lineTo(x0,y0+1.2); g.closePath(); g.fill(); }

/* ---- Abandoned Supply Cart: a hand-cart slewed into spruce roots, canvas stiff with frost, side chest, spilled barrel ---- */
function extPropCart(ctx,x,y){ const sp=campBake('cart',300,200,g=>{ g.translate(150,184); extCartArt(g); });
 ctx.drawImage(sp,x-150,y-184,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-6,y,112,15); }
function extCartArt(g){
 g.strokeStyle='#120e0b'; g.lineCap='round';                             // the spruce roots it slewed into
 for(const [x0,y0,cx,cy,x1,y1,w] of [[58,0,92,-16,128,-5,5],[68,-1,94,7,122,8,3.5],[50,0,38,-13,16,-7,3]]){
  g.lineWidth=w; g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo(cx,cy,x1,y1); g.stroke(); }
 findBeam(g,36,-70,116,-24,5,'#33220f');                                   // far handle
 extCartBarrel(g,-104,-15);
 g.save(); g.rotate(.07); extCartBed(g); g.restore();
 extWheel(g,-10,-32,31,12);
 findBeam(g,44,-58,124,-10,5.5);                                           // near handle, resting in the snow
 findSnow(g,96,-24,126,-8,3);
 g.fillStyle='#6f5f42'; g.strokeStyle='#07080b'; g.lineWidth=1.6;         // a split grain sack
 g.beginPath(); g.moveTo(58,-2); g.bezierCurveTo(52,-26,70,-34,84,-26); g.bezierCurveTo(98,-18,96,-4,88,0); g.closePath(); g.fill();
  g.stroke();
 g.save(); g.clip(); campGrain(g,50,-36,50,36,77,.3,.1); g.restore();
 g.fillStyle='#d9cba4'; for(let i=0;i<9;i++){ g.fillRect(90+extHash(i*2.1)*16,-3+extHash(i*3.7)*4,1.6,1.2); } // spilt grain
}
/** The cart bed: plank sides with stake posts, a humped frozen canvas lashed with rope, the iron side chest. */
function extCartBed(g){
 g.fillStyle='#3d2a17'; g.fillRect(-80,-80,140,34);
 g.save(); g.beginPath(); g.rect(-80,-80,140,34); g.clip();
 for(let i=0;i<2;i++){ g.fillStyle=i?'#4a331d':'#3a2816'; g.fillRect(-80,-80+i*17,140,17);
  g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(-80,-64+i*17,140,1.4); }
 campGrain(g,-80,-80,140,34,41,.3,.08); g.restore();
 g.strokeStyle='#07080b'; g.lineWidth=2.2; g.strokeRect(-80,-80,140,34);
 for(const px of [-80,-12,56])findBeam(g,px+2,-44,px+2,-86,5,'#33230f');
 const cv=()=>{ g.beginPath(); g.moveTo(-84,-78); g.bezierCurveTo(-82,-112,-46,-132,-18,-126);
  g.bezierCurveTo(4,-122,8,-112,24,-118); g.bezierCurveTo(48,-126,66,-104,64,-78); g.closePath(); };
 const cg=g.createLinearGradient(0,-132,0,-78); cg.addColorStop(0,'#9a917b'); cg.addColorStop(.55,'#6c6553'); cg.addColorStop(1,'#3c372c');
 cv(); g.fillStyle=cg; g.fill();
 g.save(); cv(); g.clip(); campGrain(g,-86,-134,152,58,53,.28,.12);
 g.strokeStyle='rgba(30,26,18,.45)'; g.lineWidth=1.4;                       // stiff folds
 for(const [x0,x1] of [[-60,-40],[-26,-10],[12,30],[40,54]]){ g.beginPath(); g.moveTo(x0,-80);
  g.quadraticCurveTo((x0+x1)/2-6,-100,x1,-118); g.stroke(); }
 g.restore(); cv(); g.strokeStyle='#07080b'; g.lineWidth=2; g.stroke();
 g.strokeStyle='#2a2116'; g.lineWidth=2.4;                                  // rope lashings over the load
 for(const [x0,x1] of [[-70,-28],[-30,14],[12,52]]){ g.beginPath(); g.moveTo(x0,-80); g.quadraticCurveTo((x0+x1)/2,-140,x1,-80);
  g.stroke(); }
 findSnow(g,-62,-118,10,-121,5.5); findSnow(g,22,-119,52,-112,3.5);
 g.fillStyle='#2b1d10'; g.strokeStyle='#07080b'; g.lineWidth=1.6; g.fillRect(-66,-74,32,22); g.strokeRect(-66,-74,32,22); // side chest
 g.fillStyle='#161a21'; g.fillRect(-66,-67,32,4); g.fillRect(-58,-74,4,22); g.fillRect(-46,-74,4,22);
 g.fillStyle='#a8873f'; g.fillRect(-53,-66,6,8); g.fillStyle='#07080b'; g.fillRect(-50.6,-63,1.4,3);
}
/** A barrel tipped on its side: lit head, staves and iron hoops. */
function extCartBarrel(g,x,y){
 g.save(); g.translate(x,y);
 const bg=g.createLinearGradient(0,-24,0,2); bg.addColorStop(0,'#5a3f22'); bg.addColorStop(1,'#20150a');
 g.fillStyle=bg; g.strokeStyle='#07080b'; g.lineWidth=2;
 g.beginPath(); g.moveTo(-18,-22); g.quadraticCurveTo(4,-28,26,-22); g.lineTo(26,0); g.quadraticCurveTo(4,4,-18,0); g.closePath();
  g.fill(); g.stroke();
 g.strokeStyle='rgba(0,0,0,.4)'; g.lineWidth=1; for(const sy of [-15,-8]){ g.beginPath(); g.moveTo(-18,sy);
  g.quadraticCurveTo(4,sy-2,26,sy); g.stroke(); }
 g.strokeStyle='#15181e'; g.lineWidth=3; for(const hx of [-6,14]){ g.beginPath(); g.moveTo(hx,-25); g.lineTo(hx,1.5); g.stroke(); }
 g.fillStyle='#6b4a28'; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.ellipse(-18,-11,6,11.5,0,0,6.283); g.fill(); g.stroke();
 g.strokeStyle='rgba(0,0,0,.4)'; g.lineWidth=.8; g.beginPath(); g.moveTo(-18,-21); g.lineTo(-18,-1); g.stroke();
 findSnow(g,-14,-24,22,-25,3.5); g.restore();
}

/* ---- Roadside Gibbet: post and arm baked; the iron cage swings live on its chain, a crow keeps watch ---- */
function extPropGibbet(ctx,t,x,y){
 const sp=campBake('gibbet',220,210,g=>{ g.translate(110,198); extGibbetPost(g); });
 ctx.drawImage(sp,x-110,y-198,sp.width/CAMP_PX,sp.height/CAMP_PX);
 const sw=reducedMotion()?.02:Math.sin(t*.9)*.06+Math.sin(t*2.3)*.012;
 ctx.save(); ctx.translate(x+44,y-162); ctx.rotate(sw); extGibbetCage(ctx); ctx.restore();
 extSnowBase(ctx,x-24,y,70,13);
}
function extGibbetPost(g){
 findBeam(g,-30,-2,-30,-180,10,'#3b2a19');
 findStone(g,[[-62,0],[-60,-14],[-46,-20],[-34,-14],[-32,0]],'#56627a',301);              // stones packed round the foot
 findStone(g,[[-28,0],[-27,-12],[-16,-18],[-4,-12],[-2,0]],'#4a5566',303);
 findStone(g,[[-44,0],[-42,-24],[-30,-30],[-20,-24],[-18,0]],'#5f6c80',305);
 g.save(); g.translate(-30,-112); g.rotate(-.06);                                          // the warning board, nailed on
 g.fillStyle='#4a331d'; g.strokeStyle='#07080b'; g.lineWidth=1.6; g.fillRect(-20,-9,40,18); g.strokeRect(-20,-9,40,18);
 g.save(); g.beginPath(); g.rect(-20,-9,40,18); g.clip(); campGrain(g,-20,-9,40,18,311,.35,.1); g.restore();
 g.strokeStyle='rgba(18,10,4,.9)'; g.lineWidth=1.6;
 const FL=[[-12,-5,-12,5],[-15,-2,-9,-2],[0,-4,0,4],[4,-4,4,4],[8,-4,8,4],[12,-4,12,4],[-2,2,14,-2]]; // a cross, and a tally
 for(const [x0,y0,x1,y1] of FL)
  { g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke(); }
 g.fillStyle='#14171d'; g.fillRect(-18,-7,2,2); g.fillRect(16,-7,2,2); g.restore();
 findBeam(g,-36,-172,58,-172,8,'#3b2a19');
 findBeam(g,-30,-136,0,-172,5,'#33230f');
 g.save(); g.beginPath(); g.rect(-36,-182,12,182); g.clip(); campGrain(g,-36,-182,12,182,5,.35,.06); g.restore();
 g.fillStyle='rgba(0,0,0,.3)'; for(let i=0;i<5;i++)g.fillRect(-33+extHash(i)*5,-160+i*30,1.2,18);  // splits in the post
 findSnow(g,-37,-176,58,-176,4); findSnow(g,-35,-184,-25,-184,3);
 g.strokeStyle='#0c0e12'; g.lineWidth=2; g.beginPath(); g.arc(44,-170,3,0,6.283); g.stroke(); // hanging ring
 extGibbetCrow(g,16,-177);
}
/** Crow silhouette perched on the arm, head turned toward the road. */
function extGibbetCrow(g,x,y){
 g.fillStyle='#07080b'; g.beginPath(); g.moveTo(x-12,y-3); g.quadraticCurveTo(x-6,y-14,x+3,y-12);
 g.quadraticCurveTo(x+6,y-18,x+10,y-16); g.lineTo(x+15,y-15); g.lineTo(x+10,y-13); g.quadraticCurveTo(x+9,y-6,x+4,y-3);
 g.lineTo(x-18,y+2); g.closePath(); g.fill();
 g.strokeStyle='#07080b'; g.lineWidth=1; g.beginPath(); g.moveTo(x-1,y-3); g.lineTo(x-1,y+1); g.moveTo(x+2,y-3); g.lineTo(x+2,y+1);
  g.stroke();
 g.fillStyle='rgba(200,210,225,.7)'; g.fillRect(x+8.5,y-15.5,1.2,1.2);
}
/** The cage (origin = hanging ring): chain, domed bottle of iron bars and hoops, a slumped remnant inside. */
function extGibbetCage(ctx){
 ctx.strokeStyle='#1b1f27'; ctx.lineWidth=2.2; ctx.setLineDash([3,2]); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,26); ctx.stroke();
  ctx.setLineDash([]);
 const top=26,bot=96,hw=18;
 ctx.fillStyle='rgba(4,6,10,.55)'; ctx.beginPath(); ctx.ellipse(0,(top+bot)/2+6,hw-2,(bot-top)/2-8,0,0,6.283); ctx.fill();
 ctx.fillStyle='#c9c2ad'; ctx.beginPath(); ctx.arc(-3,top+24,6.5,0,6.283); ctx.fill();               // skull, slumped
 ctx.fillStyle='#0a0b0d'; ctx.beginPath(); ctx.arc(-5.5,top+23,1.6,0,6.283); ctx.arc(-.8,top+23.5,1.6,0,6.283); ctx.fill();
 ctx.strokeStyle='rgba(201,194,173,.75)'; ctx.lineWidth=1.4;
 for(let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(-9,top+36+i*6); ctx.quadraticCurveTo(-2,top+33+i*6,6,top+37+i*6); ctx.stroke(); }
 ctx.strokeStyle='#14171d'; ctx.lineWidth=2.2;
 for(let i=-2;i<=2;i++){ const bx=i*hw*.45; ctx.beginPath(); ctx.moveTo(0,top);
  ctx.quadraticCurveTo(bx*1.3,top+6,bx*1.05,top+18); ctx.lineTo(bx,bot-10); ctx.quadraticCurveTo(bx*.6,bot-2,0,bot); ctx.stroke(); }
 ctx.lineWidth=2.6; for(const hy of [top+18,top+48,bot-10]){ ctx.beginPath(); ctx.ellipse(0,hy,hw*.98,2.6,0,0,6.283); ctx.stroke(); }
 ctx.strokeStyle='rgba(190,200,220,.3)'; ctx.lineWidth=1;
 ctx.beginPath(); ctx.moveTo(-hw*.95,top+20); ctx.lineTo(-hw*.95,bot-12); ctx.stroke();
 ctx.fillStyle='rgba(228,240,252,.85)'; ctx.beginPath(); ctx.ellipse(0,top+6,7,2.4,0,Math.PI,0); ctx.fill();
}

/* ---- Charcoal Burner's Kiln: a turf-clad clamp, glowing vents and a thread of smoke; rake and split wood beside it ---- */
function extPropKiln(ctx,t,x,y){
 const sp=campBake('kiln',280,170,g=>{ g.translate(140,158); extKilnArt(g); });
 ctx.drawImage(sp,x-140,y-158,sp.width/CAMP_PX,sp.height/CAMP_PX);
 const rm=reducedMotion(),fl=rm?.85:.75+.2*Math.sin(t*4.3)+.08*Math.sin(t*9.7);
 ctx.save(); ctx.globalCompositeOperation='lighter';
 for(const [vx,vy] of EXT_KILN_VENTS){ const vg=ctx.createRadialGradient(x+vx,y+vy,0,x+vx,y+vy,9);
  vg.addColorStop(0,`rgba(255,150,60,${.75*fl})`); vg.addColorStop(1,'rgba(255,90,30,0)');
  ctx.fillStyle=vg; ctx.beginPath(); ctx.arc(x+vx,y+vy,9,0,6.283); ctx.fill(); }
 ctx.restore();
 if(!rm)for(let i=0;i<7;i++){ const ph=(t*.14+i/7)%1,r=10+ph*30;                 // soft smoke drifting off the crown
  const px=x+4+ph*40+Math.sin(t*.7+i)*6,py=y-84-ph*96,sg=ctx.createRadialGradient(px,py,0,px,py,r);
  sg.addColorStop(0,`rgba(150,160,176,${.22*Math.min(1,ph*5)*(1-ph)})`); sg.addColorStop(1,'rgba(150,160,176,0)');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(px,py,r,0,6.283); ctx.fill(); }
 extSnowBase(ctx,x,y,104,12);
}
const EXT_KILN_VENTS=[[-44,-30],[-12,-58],[22,-52],[48,-24],[2,-78]];
function extKilnArt(g){
 g.strokeStyle='#120c07'; g.lineCap='round'; g.lineWidth=3.4;                 // rake leaning on the clamp
 g.beginPath(); g.moveTo(-118,-2); g.lineTo(-70,-92); g.stroke();
 g.lineWidth=2; g.beginPath(); g.moveTo(-78,-98); g.lineTo(-60,-88); for(let i=0;i<4;i++){ g.moveTo(-76+i*5,-97+i*2.6);
  g.lineTo(-79+i*5,-90+i*2.6); } g.stroke();
 const dome=()=>{ g.beginPath(); g.moveTo(-94,0);                       // a lumpy turf clamp, broader than it is tall
  for(let i=1;i<48;i++){ const a=Math.PI*(1-i/48),bump=1+.025*Math.sin(i*.95)+.012*(extHash(i*3.3)-.5);
   g.lineTo(Math.cos(a)*94*bump,-Math.pow(Math.sin(a),.75)*82*bump); }
  g.lineTo(94,0); g.closePath(); };
 const dg=g.createLinearGradient(-60,-90,60,0); dg.addColorStop(0,'#4a3c2c'); dg.addColorStop(.5,'#2c2319'); dg.addColorStop(1,'#14100b');
 dome(); g.fillStyle=dg; g.fill();
 g.save(); dome(); g.clip(); campGrain(g,-90,-92,180,92,23,.34,.1);
 for(let i=0;i<26;i++){ const px=-84+extHash(i*2.3)*168,py=-6-extHash(i*3.9)*70,rw=6+extHash(i*5.7)*12;   // turf sods, each a tone
  g.fillStyle=extHash(i*7.1)>.5?'rgba(84,70,44,.35)':'rgba(10,8,5,.35)'; g.beginPath(); g.ellipse(px,py,rw,rw*.45,0,0,6.283); g.fill(); }
 for(const [vx,vy] of EXT_KILN_VENTS){ const cg=g.createRadialGradient(vx,vy,1,vx,vy,15);                  // charring round each vent
  cg.addColorStop(0,'rgba(0,0,0,.7)'); cg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=cg; g.fillRect(vx-15,vy-15,30,30); }
 g.fillStyle='rgba(226,238,250,.85)';                                         // snow melted off where it's warm
 for(const [sx,sy,rx,ry] of [[-50,-62,18,5],[34,-70,14,4],[-70,-30,10,4],[64,-34,12,4.5],[-20,-84,10,3]]){
  g.beginPath(); for(let k=0;k<4;k++){ const ox=(k-1.5)*rx*.5,oy=(extHash(sx+k)-.5)*ry;
   g.ellipse(sx+ox,sy+oy+(sx>0?ox*.4:-ox*.4),rx*(.35+extHash(sy+k)*.25),ry*(.6+extHash(sx*k)*.5),0,0,6.283); } g.fill(); }
 g.restore(); dome(); g.strokeStyle='#07080b'; g.lineWidth=2.2; g.stroke();
 g.strokeStyle='rgba(176,150,96,.8)'; g.lineWidth=1; g.lineCap='round';                                     // dead grass through the snow
 for(let i=0;i<22;i++){ const a=Math.PI*(.1+.8*extHash(i*6.1)),gx=Math.cos(a)*86,gy=-Math.pow(Math.sin(a),.85)*74;
  g.beginPath(); g.moveTo(gx,gy); g.lineTo(gx+(extHash(i)-.5)*6,gy-4-extHash(i*2)*5); g.stroke(); }
 for(let i=0;i<9;i++){ const sx=-96+i*21.5,sw=19+extHash(i*4.4)*4;                                         // foot stones
  findStone(g,[[sx,0],[sx+1,-9-extHash(i)*4],[sx+sw*.5,-13-extHash(i*3)*3],[sx+sw-1,-9],[sx+sw,0]],i%2?'#4d5a6c':'#59677a',200+i,false); }
 for(const [vx,vy] of EXT_KILN_VENTS){ g.fillStyle='#0a0604'; g.beginPath(); g.ellipse(vx,vy,4.5,3,0,0,6.283); g.fill();
  g.fillStyle='#ff8a3a'; g.beginPath(); g.ellipse(vx,vy+.5,2.2,1.4,0,0,6.283); g.fill(); }
 for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){ const lx=96+i*13+r*6.5,ly=-8-r*12;    // split wood stacked beside
  g.fillStyle='#2e1f10'; g.beginPath(); g.arc(lx,ly,6.6,0,6.283); g.fill();
  g.fillStyle='#9c7a4e'; g.beginPath(); g.moveTo(lx,ly); g.arc(lx,ly,5,Math.PI*.15,Math.PI*1.35); g.closePath(); g.fill();
  g.strokeStyle='#07080b'; g.lineWidth=1; g.beginPath(); g.arc(lx,ly,6.6,0,6.283); g.stroke(); }
 findSnow(g,96,-40,128,-34,3);
}

/* ---- Woodcutter's Stack: a pyramid of split logs under snow, an axe bitten into the chopping block ---- */
function extPropWoodpile(ctx,x,y){ const sp=campBake('woodpile',280,180,g=>{ g.translate(140,168); extWoodpileArt(g); });
 ctx.drawImage(sp,x-140,y-168,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-14,y,108,13); }
function extWoodpileArt(g){
 findBeam(g,-112,-2,-112,-104,6,'#33230f'); findBeam(g,40,-2,40,-104,6,'#33230f');   // stakes holding the stack
 g.strokeStyle='#4a331d'; g.lineWidth=3; g.lineCap='round';                                // bow saw hung on the left stake
 g.beginPath(); g.moveTo(-112,-96); g.quadraticCurveTo(-140,-84,-136,-52); g.stroke();
 g.strokeStyle='#8a95a6'; g.lineWidth=1.3; g.beginPath(); g.moveTo(-112,-96); g.lineTo(-136,-52); g.stroke();
 g.strokeStyle='rgba(30,34,40,.9)'; g.lineWidth=.8;
 for(let i=1;i<10;i++){ const f=i/10,tx=-112-24*f,ty=-96+44*f; g.beginPath(); g.moveTo(tx,ty); g.lineTo(tx+1.6,ty+.9); g.stroke(); }
 const R=11.5;
 for(let r=0;r<5;r++)for(let i=0;i<6-r;i++){ const lx=-100+R+i*R*2+r*R+(extHash(r*7+i)-.5)*5,ly=-R-r*R*1.72+(extHash(r*5+i*3)-.5)*3;
  const n=r*11+i; g.fillStyle='#2b1c0e'; g.beginPath(); g.arc(lx,ly,R,0,6.283); g.fill();
  const wg=g.createRadialGradient(lx-2,ly-2,1,lx,ly,R-2); wg.addColorStop(0,'#c49a64'); wg.addColorStop(1,'#7d5a34');
  g.fillStyle=wg; g.beginPath(); g.arc(lx,ly,R-2.4,0,6.283); g.fill();
  g.strokeStyle='rgba(70,44,20,.55)'; g.lineWidth=.8;
  for(const rr of [R*.35,R*.6])g.beginPath(),g.arc(lx+.6,ly+.4,rr,0,6.283),g.stroke();
  g.strokeStyle='rgba(30,18,8,.7)'; g.lineWidth=1; g.beginPath(); g.moveTo(lx,ly); g.lineTo(lx+Math.cos(n)*(R-2),ly+Math.sin(n)*(R-2));
   g.stroke();
  g.strokeStyle='#07080b'; g.lineWidth=1.2; g.beginPath(); g.arc(lx,ly,R,0,6.283); g.stroke();
  if(r===4)findSnow(g,lx-R*.8,ly-R*.6,lx+R*.8,ly-R*.6,3.2); // only the top row is open to the sky
  else if(i===0||i===5-r)findSnow(g,lx+(i?-R*.1:-R*.85),ly-R*.62,lx+(i?R*.85:R*.1),ly-R*.62,2.2); }
 const sg=g.createLinearGradient(66,0,112,0); sg.addColorStop(0,'#4e3620'); sg.addColorStop(1,'#1c120a');  // chopping block
 g.fillStyle=sg; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.moveTo(64,0); g.lineTo(66,-36); g.lineTo(114,-36);
  g.lineTo(116,0); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#a8845a'; g.beginPath(); g.ellipse(90,-36,24,6,0,0,6.283); g.fill(); g.stroke();
 g.strokeStyle='rgba(70,44,20,.6)'; g.lineWidth=.8; for(const rr of [8,15])g.beginPath(),g.ellipse(90,-36,rr,rr*.25,0,0,6.283),g.stroke();
 findBeam(g,84,-40,124,-96,4,'#5a4128');                                             // the axe, bitten in
 g.fillStyle='#3a414e'; g.strokeStyle='#07080b'; g.lineWidth=1.4;
 g.beginPath(); g.moveTo(76,-40); g.lineTo(90,-48); g.lineTo(94,-40); g.lineTo(80,-36); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='rgba(220,230,245,.6)'; g.lineWidth=1; g.beginPath(); g.moveTo(77,-39); g.lineTo(80,-37); g.stroke();
 g.fillStyle='#c49a64'; for(let i=0;i<6;i++)g.fillRect(52+extHash(i*4.3)*80,-3+extHash(i*5.9)*4,4,1.6); // chips in the snow
}

/* ---- Hunter's High Seat: a raised hide on braced stilts, a ladder with a missing rung, antlers on the rail ---- */
function extPropHighSeat(ctx,x,y){ const sp=campBake('highseat',260,210,g=>{ g.translate(130,198); extHighSeatArt(g); });
 ctx.drawImage(sp,x-130,y-198,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-10,y,92,13); }
function extHighSeatArt(g){
 for(const [x0,x1] of [[-26,-18],[44,34]])findBeam(g,x0,-2,x1,-118,6,'#2a1c0e');          // back legs, in shadow
 for(const [x0,x1] of [[-44,-30],[52,38]])findBeam(g,x0,0,x1,-118,7);                    // front legs
 findBeam(g,-40,-30,46,-86,3.4,'#33230f'); findBeam(g,48,-30,-36,-86,3.4,'#33230f');     // cross braces
 findBeam(g,-50,-118,58,-118,6);                                                         // platform
 const cab=()=>{ g.beginPath(); g.rect(-40,-164,88,46); };
 cab(); g.fillStyle='#3e2a17'; g.fill();
 g.save(); cab(); g.clip();
 for(let i=0;i<8;i++){ g.fillStyle=CHEST_WOOD[(i*2)%5]; g.fillRect(-40+i*11,-164,10.4,46); }
 campGrain(g,-40,-164,88,46,61,.3,.08);
 g.fillStyle='#07090d'; g.fillRect(-30,-152,68,9);                                       // the shooting slit
 g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(-40,-164,88,10); g.restore();
 cab(); g.strokeStyle='#07080b'; g.lineWidth=2; g.stroke();
 g.fillStyle='#1d140b'; g.strokeStyle='#07080b';                                         // pent roof
 g.beginPath(); g.moveTo(-50,-160); g.lineTo(58,-170); g.lineTo(60,-164); g.lineTo(-48,-154); g.closePath(); g.fill(); g.stroke();
 findSnow(g,-50,-161,58,-171,5);
 findBeam(g,-48,-134,56,-134,3.2,'#4a331d');                                             // front rail
 extHighSeatAntlers(g,4,-126);
 findBeam(g,-92,0,-56,-118,3.6,'#4a331d'); findBeam(g,-76,2,-40,-116,3.6,'#4a331d');    // ladder
 for(let i=1;i<9;i++){ if(i===4)continue; const f=i/9;                                   // rung 4 snapped
  findBeam(g,-92+36*f,-118*f,-76+36*f,2-118*f,2.6,'#5a4128'); }
 g.strokeStyle='#5a4128'; g.lineWidth=2; g.beginPath(); g.moveTo(-78,-52); g.lineTo(-73,-50); g.stroke();
}
/** A roe-buck skull plate with branching antlers nailed to the rail. */
function extHighSeatAntlers(g,x,y){
 g.strokeStyle='#d8ccae'; g.lineCap='round'; g.lineWidth=2.2;
 for(const s of [-1,1]){ g.beginPath(); g.moveTo(x+s*3,y-4); g.quadraticCurveTo(x+s*10,y-14,x+s*8,y-26);
  g.moveTo(x+s*7,y-12); g.lineTo(x+s*14,y-16); g.moveTo(x+s*9,y-20); g.lineTo(x+s*4,y-24); g.stroke(); }
 g.fillStyle='#e6dcc0'; g.strokeStyle='#07080b'; g.lineWidth=1;
 g.beginPath(); g.moveTo(x-6,y-5); g.lineTo(x+6,y-5); g.lineTo(x+3,y+6); g.lineTo(x-3,y+6); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#07080b'; g.fillRect(x-3.5,y-2,2,2); g.fillRect(x+1.5,y-2,2,2);
}

/** An irregular stone (pts clockwise from bottom-left, so top edges run left to right): toned from col, lit upper-left,
    grit, frosted lichen, a crack, an ink edge and snow lying on every upward-facing edge. */
function findStone(g,pts,col,seed,snow=true){
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const w=x1-x0,h=y1-y0,path=()=>{ g.beginPath(); pts.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py)); g.closePath(); };
 path(); g.fillStyle=col; g.fill();
 g.save(); path(); g.clip();
 const sh=g.createLinearGradient(x0,y0,x1,y1);
 sh.addColorStop(0,'rgba(220,232,248,.24)'); sh.addColorStop(.5,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(0,0,10,.5)');
 g.fillStyle=sh; g.fillRect(x0,y0,w,h);
 campGrain(g,x0,y0,w,h,seed,.34,.16);
 for(let i=0;i<3;i++){ if(extHash(seed+i*5)<.45)continue;
  g.fillStyle=`rgba(150,162,100,${.1+.1*extHash(seed+i)})`; g.beginPath();
  g.ellipse(x0+w*extHash(seed*3+i),y0+h*(.4+.5*extHash(seed*7+i)),2+w*.06*extHash(seed+i*9),1.5+h*.04,0,0,6.283); g.fill(); }
 if(w>18&&h>14){ const cx=x0+w*(.3+.4*extHash(seed*13));
  g.strokeStyle='rgba(6,8,12,.55)'; g.lineWidth=.9; g.beginPath();
  g.moveTo(cx,y0+h*.18); g.lineTo(cx+w*.06,y0+h*.42); g.lineTo(cx-w*.02,y0+h*.66); g.stroke(); }
 g.restore();
 path(); g.strokeStyle='#07080b'; g.lineWidth=2; g.stroke();
 if(snow)for(let i=0;i<pts.length;i++){ const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1];
  if(dx>7&&Math.abs(dy)<dx*.75)findSnow(g,a[0]+1,a[1]+1,b[0]-1,b[1]+1,2.2+Math.min(4,dx*.06)); }
}
/** An incised mark: a dark cut with a pale lower lip, so it reads as carved into the stone. */
function findIncise(g,segs){
 for(const [col,ox,oy] of [['rgba(205,218,235,.35)',.8,.9],['rgba(6,8,12,.85)',0,0]]){
  g.strokeStyle=col; g.lineWidth=1.8; g.lineCap='round'; g.beginPath();
  for(const [x0,y0,x1,y1] of segs){ g.moveTo(x0+ox,y0+oy); g.lineTo(x1+ox,y1+oy); } g.stroke(); } }

/* ---- Collapsed Cairn: a road-marker still standing, slabs tumbled against it, and something dark wedged beneath ---- */
function extPropCairn(ctx,x,y){ const sp=campBake('cairn',240,150,g=>{ g.translate(120,138); extCairnArt(g); });
 ctx.drawImage(sp,x-120,y-138,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x,y,104,13); }
function extCairnArt(g){
 g.fillStyle='rgba(2,4,8,.55)'; g.beginPath(); g.ellipse(4,0,104,8,0,0,6.283); g.fill();
 g.fillStyle='#050608'; g.beginPath(); g.moveTo(30,-4); g.lineTo(80,-44); g.lineTo(88,-16); g.lineTo(62,-8); g.closePath(); g.fill();
  // hollow
 g.fillStyle='#3a2414'; g.strokeStyle='#07080b'; g.lineWidth=1.4;                         // a leather strap and buckle in it
 g.beginPath(); g.moveTo(58,-18); g.quadraticCurveTo(66,-32,78,-30); g.lineTo(78,-25); g.quadraticCurveTo(68,-26,62,-15); g.closePath();
 g.fill(); g.stroke(); g.strokeStyle='#b39050'; g.lineWidth=1.3; g.strokeRect(68,-32,5,5);
 findStone(g,[[-42,0],[-47,-98],[-38,-116],[-16,-118],[-8,-102],[-5,0]],'#5d6b7e',11);      // the marker, still standing
 findIncise(g,[[-27,-98,-27,-74],[-35,-90,-19,-90]]);                                       // carved cross and IV
 findIncise(g,[[-34,-62,-34,-48],[-29,-62,-25,-48],[-25,-48,-21,-62]]);
 findStone(g,[[-8,0],[-5,-30],[60,-64],[78,-56],[82,-42],[32,0]],'#526072',23);            // slab toppled against it
 findStone(g,[[14,-40],[19,-64],[38,-78],[55,-70],[53,-57]],'#68778a',37);                  // a stone resting on the slab
 findStone(g,[[-98,0],[-94,-26],[-72,-36],[-52,-30],[-48,0]],'#4b586a',51);                 // fallen block
 findStone(g,[[66,0],[68,-11],[80,-15],[90,-8],[92,0]],'#59677a',63);                       // rubble in the ditch
 findStone(g,[[94,0],[97,-9],[106,-8],[109,0]],'#4d5a6c',71);
 findStone(g,[[-46,0],[-44,-9],[-34,-12],[-26,-6],[-24,0]],'#606e80',83);
}


/* ---- Wayside Shrine (boží muka): stone shaft, shingled cap with an iron cross, an icon and candles in the niche ---- */
function extPropShrine(ctx,t,x,y){
 const sp=campBake('shrine',150,250,g=>{ g.translate(75,238); extShrineArt(g); });
 ctx.drawImage(sp,x-75,y-238,sp.width/CAMP_PX,sp.height/CAMP_PX);
 const fl=.86+.14*(reducedMotion()?0:Math.sin(t*5.4)+.4*Math.sin(t*9.1));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const cg=ctx.createRadialGradient(x,y-112,2,x,y-112,56*fl);
 cg.addColorStop(0,'rgba(255,214,120,.85)'); cg.addColorStop(.5,'rgba(255,156,56,.3)'); cg.addColorStop(1,'rgba(255,140,40,0)');
 ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(x,y-112,56*fl,0,6.283); ctx.fill(); ctx.restore();
 for(const [dx,ch,ph] of [[-7,11,0],[0,15,1.7],[7,9,3.1]]){ const f=reducedMotion()?1:.85+.2*Math.sin(t*7+ph);
  ctx.fillStyle='#fff1b8'; ctx.beginPath(); ctx.ellipse(x+dx,y-99-ch-2*f,1.8,3.8*f,0,0,6.283); ctx.fill(); }
 extSnowBase(ctx,x,y,58,13);
}
function extShrineArt(g){
 findStone(g,[[-44,0],[-44,-12],[44,-12],[44,0]],'#56647a',3);                            // two-step plinth
 findStone(g,[[-34,-12],[-34,-24],[34,-24],[34,-12]],'#627086',5);
 const sh=()=>{ g.beginPath(); g.moveTo(-20,-24); g.lineTo(-17,-86); g.lineTo(-29,-92); g.lineTo(-29,-150);
  g.lineTo(29,-150); g.lineTo(29,-92); g.lineTo(17,-86); g.lineTo(20,-24); g.closePath(); };
 sh(); g.fillStyle='#5f6d82'; g.fill();
 g.save(); sh(); g.clip();
 const lg=g.createLinearGradient(-30,0,30,0); lg.addColorStop(0,'rgba(220,232,248,.25)'); lg.addColorStop(.35,'rgba(0,0,0,0)');
 lg.addColorStop(1,'rgba(0,0,10,.5)'); g.fillStyle=lg; g.fillRect(-30,-150,60,126);
 campGrain(g,-30,-150,60,126,17,.34,.15);
 g.strokeStyle='rgba(6,8,12,.5)'; g.lineWidth=1.1;                                       // courses
 for(const cy of [-44,-66,-104,-128]){ g.beginPath(); g.moveTo(-30,cy); g.lineTo(30,cy); g.stroke(); }
 g.fillStyle='rgba(150,162,100,.3)'; g.beginPath(); g.ellipse(-12,-40,6,3,0,0,6.283); g.ellipse(14,-118,4,2,0,0,6.283); g.fill();
 g.restore(); sh(); g.strokeStyle='#07080b'; g.lineWidth=2.2; g.stroke();
 g.strokeStyle='#8c1f24'; g.lineWidth=2.4; g.beginPath(); g.moveTo(-18,-70); g.quadraticCurveTo(0,-64,18,-70); g.stroke();  // ribbon
 g.beginPath(); g.moveTo(10,-67); g.lineTo(14,-50); g.moveTo(12,-68); g.lineTo(20,-54); g.stroke();
 g.fillStyle='#090d14'; g.beginPath(); g.moveTo(-16,-96); g.lineTo(-16,-124); g.arc(0,-124,16,Math.PI,0);
 g.lineTo(16,-96); g.closePath(); g.fill(); g.strokeStyle='#07080b'; g.lineWidth=2; g.stroke();
 g.fillStyle='#24406a'; g.beginPath(); g.moveTo(-6,-112); g.quadraticCurveTo(0,-136,6,-112); g.closePath(); g.fill(); // the icon:
 g.fillStyle='#d8c9a6'; g.beginPath(); g.arc(0,-130,3,0,6.283); g.fill();                  // a Madonna in blue
 g.strokeStyle='rgba(220,180,90,.7)'; g.lineWidth=1; g.beginPath(); g.arc(0,-130,5.5,0,6.283); g.stroke();
 for(const [dx,ch] of [[-7,11],[0,15],[7,9]]){ g.fillStyle='#e8dcc0'; g.fillRect(dx-2,-96-ch,4,ch);
  g.fillStyle='rgba(255,255,255,.4)'; g.fillRect(dx-2,-96-ch,1.2,ch); }
 extShrineRoof(g);
}
function extShrineRoof(g){
 g.fillStyle='#2a1d12'; g.strokeStyle='#07080b'; g.lineWidth=2;
 g.beginPath(); g.moveTo(-46,-146); g.lineTo(0,-194); g.lineTo(46,-146); g.closePath(); g.fill(); g.stroke();
 g.save(); g.beginPath(); g.moveTo(-46,-146); g.lineTo(0,-194); g.lineTo(46,-146); g.closePath(); g.clip();
 g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=1;                                          // shingle rows
 for(let r=0;r<5;r++){ const ry=-150-r*9; for(let i=-6;i<=6;i++){ g.beginPath(); g.arc(i*8+(r%2)*4,ry,4,0,Math.PI); g.stroke(); } }
 g.restore();
 findSnow(g,-44,-148,-1,-193,6); findSnow(g,1,-193,44,-148,4);
 g.fillStyle='rgba(206,230,252,.7)';
 for(const [ix,il] of [[-38,6],[-29,11],[-14,4],[17,9],[31,5],[40,12]]){ g.beginPath(); g.moveTo(ix-1.6,-147); g.lineTo(ix+1.6,-147);
  g.lineTo(ix,-147+il); g.closePath(); g.fill(); }
 g.strokeStyle='#14171d'; g.lineWidth=2.8; g.lineCap='round';                            // iron cross with curled arms
 g.beginPath(); g.moveTo(0,-194); g.lineTo(0,-218); g.moveTo(-10,-208); g.lineTo(10,-208); g.stroke();
 g.lineWidth=1.4; for(const s of [-1,1]){ g.beginPath(); g.arc(s*10,-211,3,Math.PI*.5,Math.PI*1.5,s>0); g.stroke(); }
}

/* ---- Frozen Well: a drum of irregular coursed stones, slab coping, timber frame and windlass, iced bucket, shingled roof ---- */
function extPropWell(ctx,x,y){ const sp=campBake('well',170,230,g=>{ g.translate(85,218); extWellArt(g); });
 ctx.drawImage(sp,x-85,y-218,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x,y,78,14); }
function extWellArt(g){
 g.fillStyle='#1a2230'; g.fillRect(-52,-74,104,74);
 for(let r=0;r<4;r++){ let cx=-52-(r%2)*12;                                              // coursed stones, each its own
  for(let i=0;cx<52;i++){ const sw=20+extHash(r*13+i)*12,x0=Math.max(-52,cx+1),x1=Math.min(52,cx+sw-1),y0=-r*18-1,y1=-r*18-17;
   if(x1-x0>4)findStone(g,[[x0,y0],[x0,y1+1],[x0+2,y1],[x1-2,y1],[x1,y1+1],[x1,y0]],extHash(r*7+i)>.5?'#5a687c':'#4e5b6e',r*19+i*3,false);
   cx+=sw; } }
 const cyl=g.createLinearGradient(-52,0,52,0); cyl.addColorStop(0,'rgba(220,232,248,.12)'); cyl.addColorStop(.3,'rgba(0,0,0,0)');
 cyl.addColorStop(1,'rgba(0,0,10,.5)'); g.fillStyle=cyl; g.fillRect(-52,-74,104,74);       // the drum is round
 for(let i=0;i<4;i++)findStone(g,[[-58+i*29,-72],[-58+i*29,-82],[-30+i*29,-83],[-29+i*29,-72]],'#6c7a8e',91+i);   // coping slabs
 findBeam(g,-41,-80,-41,-168,10,'#3a2817'); findBeam(g,41,-80,41,-168,10,'#3a2817');
 findBeam(g,-36,-128,36,-128,11,'#4a3320');                                              // windlass drum
 g.strokeStyle='rgba(205,220,236,.75)'; g.lineWidth=1.4; for(let i=-3;i<=3;i++){ g.beginPath(); g.moveTo(i*5-2,-133);
  g.lineTo(i*5+2,-123); g.stroke(); }
 g.strokeStyle='#191f28'; g.lineWidth=3; g.lineCap='round';
 g.beginPath(); g.moveTo(46,-128); g.lineTo(58,-128); g.lineTo(58,-114); g.lineTo(64,-114); g.stroke();   // crank
 g.strokeStyle='#a9bdd0'; g.lineWidth=2.2; g.beginPath(); g.moveTo(0,-122); g.lineTo(0,-98); g.stroke();  // frozen rope
 g.fillStyle='rgba(225,240,252,.8)'; for(const ry of [-116,-108,-101])g.fillRect(-1.6,ry,3.2,2);
 g.fillStyle='#3d2918'; g.strokeStyle='#07080b'; g.lineWidth=1.6;                         // iced bucket
 g.beginPath(); g.moveTo(-12,-98); g.lineTo(12,-98); g.lineTo(9,-80); g.lineTo(-9,-80); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='#15181e'; g.lineWidth=2; for(const by of [-93,-84]){ g.beginPath(); g.moveTo(-11,by); g.lineTo(11,by); g.stroke(); }
 g.strokeStyle='#15181e'; g.lineWidth=1.3; g.beginPath(); g.arc(0,-98,10,Math.PI,0); g.stroke();
 g.fillStyle='rgba(206,230,252,.75)'; g.beginPath(); g.moveTo(-7,-80); g.lineTo(-5,-74); g.lineTo(-3,-80); g.moveTo(4,-80);
  g.lineTo(5.5,-76); g.lineTo(7,-80); g.fill();
 extWellRoof(g);
}
function extWellRoof(g){
 const roof=()=>{ g.beginPath(); g.moveTo(-68,-160); g.lineTo(0,-210); g.lineTo(68,-160); g.lineTo(60,-158); g.lineTo(0,-200);
  g.lineTo(-60,-158); g.closePath(); };
 g.fillStyle='#1d140b'; g.beginPath(); g.moveTo(-60,-158); g.lineTo(0,-200); g.lineTo(60,-158); g.closePath(); g.fill();
    // gable, in shadow
 g.strokeStyle='rgba(70,50,30,.5)'; g.lineWidth=1; for(let i=-4;i<=4;i++){ g.beginPath(); g.moveTo(i*12,-158);
  g.lineTo(i*12,-200+Math.abs(i)*10.5); g.stroke(); }
 roof(); g.fillStyle='#2e2014'; g.fill(); g.strokeStyle='#07080b'; g.lineWidth=2; g.stroke();
 findSnow(g,-68,-161,-1,-210,7); findSnow(g,1,-210,68,-161,5);
 g.fillStyle='rgba(206,230,252,.72)';
 for(const [ix,il] of [[-62,7],[-51,15],[-42,5],[-30,10],[28,6],[39,14],[50,4],[61,9]]){ const iy=-160+Math.abs(ix)*.0;
  g.beginPath(); g.moveTo(ix-1.7,iy); g.lineTo(ix+1.7,iy); g.lineTo(ix,iy+il); g.closePath(); g.fill(); }
}

/* ---- Hunter's Lean-To: a bough-thatched shelter on a forked post, bedroll and pelt inside, wood stacked at the back,
   the camp's live fire in front ---- */
function extPropShelter(ctx,t,x,y){ const sp=campBake('leanto',260,180,g=>{ g.translate(150,168); extLeanToArt(g); });
 extSnowBase(ctx,x-10,y,112,14); ctx.drawImage(sp,x-150,y-168,sp.width/CAMP_PX,sp.height/CAMP_PX); // drift first: things sit on it
 ctx.save(); ctx.globalCompositeOperation='screen';                                      // firelight reaching under the roof
 const fg=ctx.createLinearGradient(x+60,0,x-60,0); fg.addColorStop(0,'rgba(255,150,70,.28)'); fg.addColorStop(1,'rgba(255,150,70,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.moveTo(x-104,y); ctx.lineTo(x+34,y-112); ctx.lineTo(x+34,y); ctx.closePath(); ctx.fill();
  ctx.restore();
 campFireArt(ctx,t,x+70,y-1,.55); }
function extLeanToArt(g){
 g.fillStyle='#07090d'; g.beginPath(); g.moveTo(-104,0); g.lineTo(34,-112); g.lineTo(34,0); g.closePath(); g.fill();   // the dark inside
 for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){ const lx=-82+i*11+r*5.5,ly=-6-r*10;                                   // wood at the back
  g.fillStyle='#2b1c0e'; g.beginPath(); g.arc(lx,ly,5.6,0,6.283); g.fill();
  g.fillStyle='#9c7a4e'; g.beginPath(); g.arc(lx,ly,4,0,6.283); g.fill(); g.strokeStyle='#07080b'; g.lineWidth=1; g.beginPath();
   g.arc(lx,ly,5.6,0,6.283); g.stroke(); }
 g.fillStyle='#4a3a2c'; g.strokeStyle='#07080b'; g.lineWidth=1.4;                                                  // bedroll
 g.beginPath(); g.roundRect(-34,-14,52,13,6); g.fill(); g.stroke();
 g.strokeStyle='#2a1d12'; g.lineWidth=2; for(const bx of [-22,6]){ g.beginPath(); g.moveTo(bx,-14); g.lineTo(bx,-1); g.stroke(); }
 g.fillStyle='#6b4e33'; g.beginPath(); g.moveTo(6,-94); g.quadraticCurveTo(0,-74,4,-52); g.lineTo(10,-56); g.lineTo(14,-50);
   // hanging pelt
 g.quadraticCurveTo(20,-72,16,-92); g.closePath(); g.fill(); g.stroke();
 g.save(); g.clip(); campGrain(g,0,-96,22,48,29,.35,.12); g.restore();
 findBeam(g,34,0,32,-104,7,'#3a2817'); findBeam(g,32,-104,26,-122,4,'#3a2817'); findBeam(g,33,-104,42,-122,4,'#3a2817'); // forked post
 for(const [x0,y0] of [[-108,4],[-100,6],[-92,4]])findBeam(g,x0,y0,x0+150,y0-128,4,'#33230f');                       // roof poles
 extLeanToBoughs(g);
}
/** Spruce boughs laid over the poles: overlapping needle fans, dark under, snow on top. */
function extLeanToBoughs(g){
 g.strokeStyle='#0e1d16'; g.lineWidth=1.4;                                               // needles hanging under the eave
 for(let i=0;i<34;i++){ const f=i/33,bx=-100+f*138,by=-2-f*116; g.beginPath(); g.moveTo(bx,by);
  g.lineTo(bx-2+extHash(i)*4,by+5+extHash(i*3)*7); g.stroke(); }
 for(let i=0;i<20;i++){ const f=i/19,bx=-102+f*144,by=-6-f*120;                         // overlapping bough fans
  g.fillStyle=['#14281f','#1b3328','#203a2d'][i%3]; g.beginPath(); g.moveTo(bx-12,by+9);
  for(let k=0;k<7;k++){ const a=-.95+k*.3,r=15+extHash(i*7+k)*7; g.lineTo(bx+Math.cos(a)*r,by+Math.sin(a)*r*.7-4);
   g.lineTo(bx+Math.cos(a+.15)*r*.6,by+Math.sin(a+.15)*r*.4-2); }
  g.closePath(); g.fill(); }
 for(const [x0,y0] of [[38,-122],[46,-118],[30,-126]])findBeam(g,x0-6,y0+5,x0+6,y0-6,3.2,'#33230f'); // pole ends at the ridge
 for(let i=0;i<7;i++){ const f0=i/7,f1=(i+1)/7+.02,th=3.5+extHash(i*4.7)*5;          // snow lying in uneven drifts
  findSnow(g,-110+f0*150,-8-f0*124,-110+f1*150,-8-f1*124,th); }
 g.fillStyle='rgba(255,255,255,.5)';
 for(let i=0;i<6;i++){ const f=.08+i*.15; g.beginPath(); g.ellipse(-110+f*150,-12-f*124,3,1,-.7,0,6.283); g.fill(); }
}

