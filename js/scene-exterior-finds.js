/* The Hollow Estate · js/scene-exterior-finds.js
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
function extPropCart(ctx,t,x,y){ const sp=campBake('cart',300,200,g=>{ g.translate(150,184); extCartArt(g); });
 ctx.drawImage(sp,x-150,y-184,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-6,y,112,15);
 extSpindrift(ctx,t,x,y,100,41); extPuff(ctx,t,x,y,100); extGlints(ctx,t,x,y,[[-30,-126,.15],[10,-122,.5],[44,-114,.75],[-2,-62,.95]]); }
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
 const sw=reducedMotion()?.02:Math.sin(t*.9)*.06+Math.sin(t*2.3)*.012+extKick(t)*.14;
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
function extGibbetCage(ctx){ if(inkPut(ctx,'gibbetcage',-28,-6))return;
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
/* ---- Woodcutter's Stack: a pyramid of split logs under snow, an axe bitten into the chopping block ---- */
function extPropWoodpile(ctx,t,x,y){ const sp=campBake('woodpile',280,180,g=>{ g.translate(140,168); extWoodpileArt(g); });
 ctx.drawImage(sp,x-140,y-168,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-14,y,108,13);
 extSpindrift(ctx,t,x,y,100,53); extPuff(ctx,t,x,y,100); extGlints(ctx,t,x,y,[[-80,-70,.3],[-30,-88,.7],[90,-40,.1],[-136,-52,.55]]); }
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
function extPropHighSeat(ctx,t,x,y){ const sp=campBake('highseat',260,210,g=>{ g.translate(130,198); extHighSeatArt(g); });
 ctx.drawImage(sp,x-130,y-198,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x-10,y,92,13);
 extSpindrift(ctx,t,x,y,80,67); extPuff(ctx,t,x,y,80); extGlints(ctx,t,x,y,[[-30,-170,.2],[20,-172,.6],[54,-168,.9],[4,-152,.4]]); }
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
