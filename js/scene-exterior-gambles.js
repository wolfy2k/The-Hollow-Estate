/* The Hollow Estate — Ještěd · js/scene-exterior-gambles.js
   Roadside gambles (curios no item can make safe): the toll bell, the field scarecrow and the ice-fisher's hole.
   Static art is baked once (campBake, 2x). Origin of every prop = ground centre (x,y). Shared helpers (findPost, findStrap,
   findIcicles) live here too.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A weathered post: ink edge, wood body, grain, a shadowed right flank and a lit left edge. */
function findPost(g,x,y0,y1,w,col='#46301b',seed=1){
 findBeam(g,x,y0,x,y1,w,col);
 g.save(); g.beginPath(); g.rect(x-w/2,Math.min(y0,y1),w,Math.abs(y1-y0)); g.clip();
 campGrain(g,x-w/2,Math.min(y0,y1),w,Math.abs(y1-y0),seed,.4,.12);
 g.fillStyle='rgba(0,0,0,.32)'; g.fillRect(x+w*.12,Math.min(y0,y1),w*.4,Math.abs(y1-y0));
 g.fillStyle='rgba(255,226,170,.16)'; g.fillRect(x-w/2,Math.min(y0,y1),w*.16,Math.abs(y1-y0)); g.restore(); }
/** An iron strap around a post with two rivets. */
function findStrap(g,x,y,w){ g.fillStyle='#1a1d23'; g.strokeStyle='#07080b'; g.lineWidth=1.2; g.fillRect(x-w/2-1,y,w+2,5);
  g.strokeRect(x-w/2-1,y,w+2,5);
 g.fillStyle='#6b7280'; for(const rx of [-w*.26,w*.26]){ g.beginPath(); g.arc(x+rx,y+2.5,.9,0,6.283); g.fill(); } }
/** Hanging icicles along a horizontal edge. */
function findIcicles(g,x0,x1,y,n,seed){
 for(let i=0;i<n;i++){ const ix=x0+(x1-x0)*(i+.5)/n,len=4+extHash(seed+i*3.7)*10;
  g.fillStyle='rgba(206,230,248,.85)'; g.beginPath(); g.moveTo(ix-1.8,y); g.lineTo(ix+1.8,y); g.lineTo(ix+.3,y+len); g.closePath();
  g.fill(); } }
/* ---- Toll Bell: a bronze bell on a timber yoke between two posts, a frayed rope hanging to the snow ---- */
function extPropBell(ctx,t,x,y){
 const fr=campBake('bellframe',260,210,g=>{ g.translate(130,198); extBellFrame(g); }),
  bl=campBake('bellbody',260,210,g=>{ g.translate(130,198); extBellBody(g); extBellRope(g); });
 ctx.drawImage(fr,x-130,y-198,fr.width/CAMP_PX,fr.height/CAMP_PX);
 ctx.save(); ctx.translate(x,y-148); ctx.rotate(extSway(t,.7)*.055+extKick(t)*.22); // creaks on the yoke; rings out when touched
 ctx.drawImage(bl,-130,-50,bl.width/CAMP_PX,bl.height/CAMP_PX); ctx.restore();
 extSnowBase(ctx,x,y,92,12); extSpindrift(ctx,t,x,y,70,11);
 extGlints(ctx,t,x,y,[[-8,-100,.2],[-56,-160,.6],[56,-158,.9]]); }
function extBellFrame(g){
 g.fillStyle='rgba(3,6,12,.4)'; g.beginPath(); g.ellipse(6,2,84,6,0,0,6.283); g.fill();
 g.strokeStyle='#07080b'; g.lineWidth=1.6;
 for(const px of [-56,56]){ const sg=g.createLinearGradient(px-16,0,px+16,0); sg.addColorStop(0,'#4a4f58'); sg.addColorStop(1,'#1c1f26');
  g.fillStyle=sg; g.beginPath(); g.moveTo(px-17,0); g.lineTo(px-12,-16); g.lineTo(px+12,-16); g.lineTo(px+17,0); g.closePath();
  g.fill(); g.stroke();
  g.strokeStyle='rgba(8,10,14,.7)'; g.lineWidth=1; g.beginPath(); g.moveTo(px-14,-8); g.lineTo(px+14,-8); g.moveTo(px,-16);
  g.lineTo(px,-8); g.stroke();
  g.strokeStyle='#07080b'; g.lineWidth=1.6; findSnow(g,px-12,-16,px+12,-16,3.4); }
 findPost(g,-56,-14,-156,10,'#46301b',3); findPost(g,56,-14,-156,10,'#3a2815',9);
 findBeam(g,-56,-98,-24,-148,4.4,'#33230f'); findBeam(g,56,-98,24,-148,4.4,'#2a1c0e');
 findPost(g,0,-148,-148,0.1); findBeam(g,-68,-150,68,-150,10,'#3a2815');
 g.save(); g.beginPath(); g.rect(-68,-155,136,10); g.clip(); campGrain(g,-68,-155,136,10,17,.4,.12); g.restore();
 for(const sx of [-56,0,56])findStrap(g,sx,-155,sx?10:16);
 findSnow(g,-70,-156,70,-156,7); findSnow(g,-66,-157,-30,-158,4); findIcicles(g,-60,60,-145,9,5);
}
function extBellBody(g){
 g.strokeStyle='#14171d'; g.lineWidth=3; g.beginPath(); g.moveTo(0,-148); g.lineTo(0,-134); g.stroke();
 g.fillStyle='#2a2d33'; g.strokeStyle='#07080b'; g.lineWidth=1.6; g.beginPath(); g.ellipse(0,-134,7,3,0,0,6.283); g.fill(); g.stroke();
 const bg=g.createLinearGradient(-32,0,32,0);
 bg.addColorStop(0,'#3a2c0e'); bg.addColorStop(.22,'#9a7628'); bg.addColorStop(.38,'#e0b858'); bg.addColorStop(.62,'#a67e2c');
  bg.addColorStop(1,'#33270c');
 g.fillStyle=bg; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.moveTo(-9,-131); g.quadraticCurveTo(-13,-108,-21,-96);
 g.quadraticCurveTo(-28,-88,-34,-80); g.quadraticCurveTo(-35,-76,-30,-75); g.lineTo(30,-75); g.quadraticCurveTo(35,-76,34,-80);
 g.quadraticCurveTo(28,-88,21,-96); g.quadraticCurveTo(13,-108,9,-131); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='rgba(30,20,4,.75)'; g.lineWidth=1.6; for(const by of [-114,-98]){ const hw=11+(by+114)*.55;
  g.beginPath(); g.moveTo(-hw,by); g.quadraticCurveTo(0,by+3,hw,by); g.stroke(); }
 g.strokeStyle='rgba(30,20,4,.85)'; g.lineWidth=2; g.beginPath(); g.moveTo(-31,-81); g.quadraticCurveTo(0,-77,31,-81); g.stroke();
 g.fillStyle='rgba(255,236,170,.55)'; g.beginPath(); g.ellipse(-8,-100,2.2,16,.12,0,6.283); g.fill();
 g.fillStyle='rgba(64,150,126,.55)'; for(let i=0;i<9;i++){ g.beginPath();
  g.ellipse(-17+extHash(i*3.1)*34,-124+i*5,2+extHash(i)*2,1.4,0,0,6.283); g.fill(); }
 g.fillStyle='rgba(20,14,4,.7)'; for(let i=0;i<7;i++){ g.beginPath(); g.arc(-18+i*6,-106,1,0,6.283); g.fill(); }  // cast lettering
 g.fillStyle='#07090d'; g.beginPath(); g.ellipse(0,-75,31,4.4,0,0,6.283); g.fill();
 g.fillStyle='#3a3d44'; g.strokeStyle='#07080b'; g.lineWidth=1.2; g.beginPath(); g.arc(0,-71,5.4,0,6.283); g.fill(); g.stroke();
 findIcicles(g,-26,26,-74,7,29); findSnow(g,-9,-131,9,-131,3);
}
function extBellRope(g){
 g.strokeStyle='#07080b'; g.lineWidth=4.6; g.lineCap='round'; g.beginPath(); g.moveTo(16,-136); g.quadraticCurveTo(54,-92,36,-34);
 g.quadraticCurveTo(32,-22,40,-12); g.stroke(); g.strokeStyle='#8a7048'; g.lineWidth=3; g.stroke();
 g.strokeStyle='rgba(30,20,8,.7)'; g.lineWidth=.9; g.setLineDash([2,2.4]); g.stroke(); g.setLineDash([]);
 g.strokeStyle='#8a7048'; g.lineWidth=1.2; for(const [ex,ey] of [[42,-13],[37,-11],[44,-9]]){ g.beginPath(); g.moveTo(40,-12);
  g.lineTo(ex,ey+3); g.stroke(); }
 g.fillStyle='#5a4a30'; g.beginPath(); g.arc(35,-46,3.2,0,6.283); g.fill();
}
/* ---- Field Scarecrow: a ragged coat on a cross-post, sack head with a stitched face, a crow on the arm ---- */
function extPropScarecrow(ctx,t,x,y){ const sp=campBake('scarecrow3',260,220,g=>{ g.translate(130,208); extScarecrowArt(g); }),
 cr=campBake('scarecrowcrow',46,28,g=>{ g.translate(-18,141); extScarecrowCrow(g); });
 ctx.save(); ctx.translate(x,y); ctx.transform(1,0,extSway(t,2.1)*.022+extKick(t)*.05,1,0,0); ctx.translate(-x,-y); // leans with the wind
 ctx.drawImage(sp,x-130,y-208,sp.width/CAMP_PX,sp.height/CAMP_PX);
 ctx.save(); ctx.translate(x+42,y-118); ctx.rotate(crowPeck(t,extGust(t))+extKick(t)*.4);
 ctx.drawImage(cr,-24,-23,cr.width/CAMP_PX,cr.height/CAMP_PX);
 ctx.restore(); ctx.restore();
 extSnowBase(ctx,x,y,76,11); extSpindrift(ctx,t,x,y,60,23); extGlints(ctx,t,x,y,[[-30,-159,.3],[-62,-124,.65],[10,-188,.9]]); }
function extScarecrowCoat(g){
 findPost(g,0,0,-176,8,'#46301b',5); findBeam(g,-64,-118,64,-118,6.4,'#3a2815');
 g.save(); g.beginPath(); g.rect(-64,-121,128,6); g.clip(); campGrain(g,-64,-121,128,6,23,.4,.1); g.restore();
 const coat=g.createLinearGradient(-30,0,30,0); coat.addColorStop(0,'#2e2427'); coat.addColorStop(.4,'#58443f');
  coat.addColorStop(1,'#1e171a');
 g.fillStyle=coat; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.moveTo(-24,-126); g.lineTo(24,-126);
 g.quadraticCurveTo(34,-90,32,-50); for(let i=0;i<8;i++)g.lineTo(28-i*8,-48+(i%2?-9:6)); g.quadraticCurveTo(-34,-90,-24,-126);
 g.closePath(); g.fill(); g.stroke();
 g.save(); g.clip(); campGrain(g,-34,-128,68,82,41,.5,.1); g.restore();
 g.strokeStyle='rgba(8,6,8,.55)'; g.lineWidth=1.2; for(const fx of [-14,12,22]){ g.beginPath(); g.moveTo(fx*.7,-120);
  g.quadraticCurveTo(fx+3,-88,fx*1.1,-56); g.stroke(); }
 g.fillStyle='#6b3a2c'; g.strokeStyle='#07080b'; g.lineWidth=1.2; g.fillRect(8,-98,13,12); g.strokeRect(8,-98,13,12);   // patch
 g.strokeStyle='rgba(220,200,160,.7)'; g.lineWidth=.8; g.setLineDash([2,1.6]); g.strokeRect(9.5,-96.5,10,9); g.setLineDash([]);
 g.fillStyle='#8a7a5a'; for(const by of [-112,-100,-88])g.beginPath(),g.arc(-4,by,1.8,0,6.283),g.fill();                   // buttons
 g.fillStyle='#7a2a2a'; g.strokeStyle='#07080b'; g.lineWidth=1.4; g.beginPath(); g.moveTo(-16,-128); g.quadraticCurveTo(0,-118,16,-128);
 g.lineTo(18,-120); g.quadraticCurveTo(0,-108,-18,-120); g.closePath(); g.fill(); g.stroke();                           // faded scarf
 g.beginPath(); g.moveTo(8,-118); g.lineTo(14,-90); g.lineTo(20,-92); g.lineTo(17,-120); g.closePath(); g.fill(); g.stroke();
 findSnow(g,-24,-126,24,-126,3); findSnow(g,-62,-122,-30,-122,3.4); findSnow(g,30,-122,62,-122,3.4);
}
function extScarecrowHead(g){
 g.strokeStyle='#c9a85a'; g.lineWidth=1.8; g.lineCap='round';
 for(const [sx,sy,d] of [[-64,-118,-1],[64,-118,1]])for(let i=0;i<7;i++){ g.beginPath(); g.moveTo(sx,sy+(i-3)*1.8);
  g.lineTo(sx+d*(9+i%3*4),sy+(i-3)*4+3+i%2*2); g.stroke(); }
 for(let i=0;i<8;i++){ g.beginPath(); g.moveTo(-24+i*7,-48); g.lineTo(-25+i*7+(i%2?3:-2),-34+i%3*4); g.stroke(); }
 const hg=g.createRadialGradient(-5,-150,2,0,-144,20); hg.addColorStop(0,'#c4a878'); hg.addColorStop(1,'#7e6642');
 g.fillStyle=hg; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.arc(0,-144,18,0,6.283); g.fill(); g.stroke();
 g.save(); g.beginPath(); g.arc(0,-144,18,0,6.283); g.clip(); campGrain(g,-18,-162,36,36,33,.45,.12); g.restore();
 g.strokeStyle='#14100c'; g.lineWidth=2; for(const ex of [-6.5,6.5]){ g.beginPath(); g.moveTo(ex-3.2,-150); g.lineTo(ex+3.2,-143);
  g.moveTo(ex+3.2,-150); g.lineTo(ex-3.2,-143); g.stroke(); }
 g.lineWidth=1.5; g.beginPath(); g.moveTo(-9,-133); g.quadraticCurveTo(0,-130,9,-133); for(let i=-3;i<=3;i++){ g.moveTo(i*2.8,-136);
  g.lineTo(i*2.8,-129); } g.stroke();
 g.strokeStyle='#c9a85a'; g.lineWidth=1.6; for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(-8+i*4,-127); g.lineTo(-9+i*4.6,-121);
  g.stroke(); }
 g.fillStyle='#1d1814'; g.strokeStyle='#07080b'; g.lineWidth=2; g.beginPath(); g.ellipse(0,-158,32,5.4,-.06,0,6.283); g.fill(); g.stroke();
 g.beginPath(); g.moveTo(-15,-160); g.quadraticCurveTo(-12,-186,-8,-188); g.lineTo(11,-186); g.quadraticCurveTo(14,-170,16,-160);
  g.closePath(); g.fill(); g.stroke();
 g.fillStyle='#5a2a2a'; g.fillRect(-15,-166,31,4); g.strokeRect(-15,-166,31,4);                                              // hat band
 g.fillStyle='rgba(255,236,200,.12)'; g.fillRect(-14,-184,4,22); findSnow(g,-9,-188,11,-186,5); findSnow(g,-30,-159,-6,-161,2.6);
}
function extScarecrowCrow(g){
 g.fillStyle='#0b0c10'; g.beginPath(); g.ellipse(42,-126,10,6.4,-.2,0,6.283); g.fill();                                     // crow
 g.fillStyle='#1a1d26'; g.beginPath(); g.ellipse(41,-127,6,3.6,-.3,0,6.283); g.fill();
 g.fillStyle='#0b0c10'; g.beginPath(); g.moveTo(32,-124); g.lineTo(22,-120); g.lineTo(33,-121); g.fill();
 g.beginPath(); g.arc(50,-133,4.6,0,6.283); g.fill(); g.fillStyle='#8a7440'; g.beginPath(); g.moveTo(53,-134); g.lineTo(61,-131);
  g.lineTo(53,-130); g.fill();
 g.fillStyle='#e0d8c4'; g.fillRect(49,-134.4,1.5,1.5); g.strokeStyle='#4a3a28'; g.lineWidth=1.2; g.beginPath(); g.moveTo(42,-120);
  g.lineTo(42,-117); g.stroke();
}
function extScarecrowArt(g){
 g.fillStyle='rgba(3,6,12,.4)'; g.beginPath(); g.ellipse(4,2,60,5,0,0,6.283); g.fill();
 extScarecrowCoat(g); extScarecrowHead(g);
 findSnow(g,-2,-118,10,-118,0);
}
/* ---- Ice-Fisher's Hole: a patch of black ice with a hacked hole, a stool, a rod, a bucket and a hide windbreak ---- */
function extPropIceHole(ctx,t,x,y){ const sp=campBake('icehole2',300,180,g=>{ g.translate(150,160); extIceHoleArt(g); });
 ctx.drawImage(sp,x-150,y-160,sp.width/CAMP_PX,sp.height/CAMP_PX); extIceLife(ctx,t,x,y); }
function extIceSheet(g){
 /* slab edge */
 g.fillStyle='#16283c'; g.strokeStyle='#07101a'; g.lineWidth=2; g.beginPath(); g.ellipse(0,3,118,19,0,0,6.283); g.fill(); g.stroke();
 const ig=g.createLinearGradient(0,-20,0,14); ig.addColorStop(0,'#cfe4f4'); ig.addColorStop(.55,'#7fa4c4'); ig.addColorStop(1,'#35597c');
 g.fillStyle=ig; g.strokeStyle='#0c1824'; g.beginPath(); g.ellipse(0,-2,118,18,0,0,6.283); g.fill(); g.stroke();
 g.save(); g.beginPath(); g.ellipse(0,-2,118,18,0,0,6.283); g.clip();
 g.strokeStyle='rgba(244,252,255,.55)'; g.lineWidth=1; g.beginPath();
 for(const [a,b,c2,d] of [[-100,-4,-56,-10],[-56,-10,-32,-4],
  [60,3,86,-6],[86,-6,108,-2],[8,5,26,11],[26,11,50,9],[-70,6,-44,9]]){ g.moveTo(a,b);
  g.lineTo(c2,d); }
 g.stroke(); g.fillStyle='rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(-52,-9,30,3.4,-.05,0,6.283); g.fill();
 g.fillStyle='rgba(228,240,252,.8)'; for(let i=0;i<14;i++){ g.beginPath();
  g.ellipse(-100+extHash(i*3.3)*200,-12+extHash(i*5.1)*20,3+extHash(i)*4,1,0,0,6.283); g.fill(); }
 g.restore();
 g.fillStyle='rgba(228,240,252,.92)'; g.beginPath(); g.moveTo(-96,-12); for(let i=1;i<=10;i++){ const f=i/10;
  g.lineTo(-96+192*f,-15-3*Math.sin(Math.PI*f)-extHash(i)*2); }
 g.lineTo(96,-12); g.closePath(); g.fill();
}
function extIceHole(g){
 g.fillStyle='#d8ecfa'; g.strokeStyle='#8fb4d2'; g.lineWidth=1.4; g.beginPath(); g.ellipse(-10,-1,26,8.4,0,0,6.283); g.fill(); g.stroke();
 const hg=g.createRadialGradient(-10,0,2,-10,0,24); hg.addColorStop(0,'#02050a'); hg.addColorStop(1,'#0b1c30');
 g.fillStyle=hg; g.strokeStyle='#04080e'; g.lineWidth=1.6; g.beginPath(); g.ellipse(-10,-.5,21,6.2,0,0,6.283); g.fill(); g.stroke();
 g.fillStyle='rgba(120,180,220,.35)'; g.beginPath(); g.ellipse(-16,-2,9,1.6,0,0,6.283); g.fill();
 g.fillStyle='#e6f2fb'; for(const [sx,sy] of [[-30,-5],[-22,-9],[8,-5],[12,2],[-34,0]]){ g.beginPath(); g.moveTo(sx,sy);
  g.lineTo(sx+3,sy-4); g.lineTo(sx+5,sy); g.fill(); }
}
function extIceGear(g){
 const sg=g.createLinearGradient(-90,0,-50,0); sg.addColorStop(0,'#5a6270'); sg.addColorStop(1,'#2a2f38');
 g.fillStyle=sg; g.strokeStyle='#07080b'; g.lineWidth=1.8; g.beginPath(); g.moveTo(-84,-6); g.lineTo(-80,-34); g.lineTo(-56,-34);
  g.lineTo(-52,-6);
 g.closePath(); g.fill(); g.stroke(); g.strokeStyle='#14171d'; g.lineWidth=2; g.beginPath(); g.ellipse(-68,-34,12,3.6,0,0,6.283);
  g.stroke();
 g.strokeStyle='#8a95a6'; g.lineWidth=1; g.beginPath(); g.moveTo(-82,-24); g.lineTo(-54,-24); g.moveTo(-83,-14); g.lineTo(-53,-14);
  g.stroke();
 g.fillStyle='rgba(228,240,252,.9)'; g.beginPath(); g.ellipse(-68,-35,10,2,0,Math.PI,0); g.fill();
 g.fillStyle='#a9bfd0'; g.strokeStyle='#07080b'; g.lineWidth=1; for(const [fx,fy,fr] of [[-34,-3,.2],[-22,2,-.15]]){ g.save();
  g.translate(fx,fy); g.rotate(fr);
  g.beginPath(); g.ellipse(0,0,9,2.8,0,0,6.283); g.fill(); g.stroke(); g.beginPath(); g.moveTo(8,0); g.lineTo(13,-3); g.lineTo(13,3);
  g.closePath(); g.fill(); g.restore(); }
 findBeam(g,60,-4,68,-64,3.6,'#3a2815'); findBeam(g,106,-2,98,-64,3.6,'#3a2815');
 g.fillStyle='#5a4631'; g.strokeStyle='#07080b'; g.lineWidth=1.6; g.beginPath(); g.moveTo(68,-64); g.quadraticCurveTo(83,-54,98,-64);
 g.lineTo(106,-8); g.quadraticCurveTo(84,-14,64,-8); g.closePath(); g.fill(); g.stroke();
 g.save(); g.clip(); campGrain(g,60,-66,48,60,71,.5,.12); g.restore();
 g.strokeStyle='rgba(20,12,6,.6)'; g.lineWidth=.9; g.beginPath(); g.moveTo(84,-58); g.lineTo(84,-12); g.stroke();
  findSnow(g,68,-65,98,-65,3.4);
}
function extIceHoleArt(g){
 g.fillStyle='rgba(3,6,12,.3)'; g.beginPath(); g.ellipse(4,6,126,8,0,0,6.283); g.fill();
 extIceSheet(g); extIceHole(g); extIceGear(g);
 const lg=g.createLinearGradient(0,-36,0,-30); lg.addColorStop(0,'#6a4a28'); lg.addColorStop(1,'#3a2815');
 g.fillStyle=lg; g.strokeStyle='#07080b'; g.lineWidth=1.8; g.beginPath(); g.ellipse(32,-34,14,4.4,0,0,6.283); g.fill(); g.stroke();
 for(const [tx,bx] of [[24,16],[40,48],[32,32]]){ g.beginPath(); g.moveTo(tx,-31); g.lineTo(bx,-3); g.stroke(); }
 g.fillStyle='rgba(228,240,252,.9)'; g.beginPath(); g.ellipse(32,-36,10,2.2,0,Math.PI,0); g.fill();
 g.strokeStyle='#5a4128'; g.lineWidth=2.8; g.lineCap='round'; g.beginPath(); g.moveTo(16,-34); g.lineTo(-40,-70); g.stroke();
 g.fillStyle='#8a95a6'; g.beginPath(); g.arc(8,-34,2.6,0,6.283); g.fill();
 g.strokeStyle='rgba(220,230,245,.75)'; g.lineWidth=.8; g.beginPath(); g.moveTo(-40,-70); g.quadraticCurveTo(-30,-34,-12,-2); g.stroke();
 g.fillStyle='#c0392b'; g.beginPath(); g.arc(-22,-13,1.8,0,6.283); g.fill();
 const lan=g.createRadialGradient(46,-12,1,46,-12,28); lan.addColorStop(0,'rgba(255,190,100,.38)');
  lan.addColorStop(1,'rgba(255,190,100,0)');
 g.fillStyle=lan; g.beginPath(); g.arc(46,-12,28,0,6.283); g.fill();
 g.fillStyle='#2a2d33'; g.strokeStyle='#07080b'; g.lineWidth=1.2; g.fillRect(42,-16,8,10); g.strokeRect(42,-16,8,10);
 g.fillStyle='#ffd27a'; g.fillRect(44,-14,4,6);
}
