/* The Hollow Estate — Ještěd · js/scene-exterior-shrines.js
   Roadside charcoal kiln, collapsed cairn, wayside shrine, frozen well and hunter's lean-to.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
/* ---- Collapsed Cairn: a road-marker still standing, slabs tumbled against it, and something dark wedged beneath ---- */
function extPropCairn(ctx,t,x,y){ const sp=campBake('cairn',240,150,g=>{ g.translate(120,138); extCairnArt(g); });
 ctx.drawImage(sp,x-120,y-138,sp.width/CAMP_PX,sp.height/CAMP_PX); extSnowBase(ctx,x,y,104,13);
 extSpindrift(ctx,t,x,y,90,31); extPuff(ctx,t,x,y,90); extGlints(ctx,t,x,y,[[-27,-118,.2],[30,-80,.55],[-60,-36,.8],[84,-44,.05]]); }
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
function extPropWell(ctx,t,x,y){ const sp=campBake('well2',170,230,g=>{ g.translate(85,218); extWellArt(g); }),
 bk=campBake('wellbucket',32,56,g=>{ g.translate(16,126); extWellBucket(g); });
 ctx.drawImage(sp,x-85,y-218,sp.width/CAMP_PX,sp.height/CAMP_PX);
 ctx.save(); ctx.translate(x,y-122); ctx.rotate(extSway(t,.4)*.05+extKick(t)*.16); // the iced bucket creaks on its rope
 ctx.drawImage(bk,-16,-4,bk.width/CAMP_PX,bk.height/CAMP_PX); ctx.restore();
 extSnowBase(ctx,x,y,78,14); extGlints(ctx,t,x,y,[[-41,-168,.1],[41,-168,.5],[-20,-83,.8],[33,-84,.3],[-38,-184,.65],[30,-188,.95]]); }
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
 extWellRoof(g);
}
/** The frozen rope, the iced bucket and its handle: a separate sprite, so it can sway on its pivot (0,-122). */
function extWellBucket(g){
 g.lineCap='round';
 g.strokeStyle='#a9bdd0'; g.lineWidth=2.2; g.beginPath(); g.moveTo(0,-122); g.lineTo(0,-98); g.stroke();  // frozen rope
 g.fillStyle='rgba(225,240,252,.8)'; for(const ry of [-116,-108,-101])g.fillRect(-1.6,ry,3.2,2);
 g.fillStyle='#3d2918'; g.strokeStyle='#07080b'; g.lineWidth=1.6;                         // iced bucket
 g.beginPath(); g.moveTo(-12,-98); g.lineTo(12,-98); g.lineTo(9,-80); g.lineTo(-9,-80); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='#15181e'; g.lineWidth=2; for(const by of [-93,-84]){ g.beginPath(); g.moveTo(-11,by); g.lineTo(11,by); g.stroke(); }
 g.strokeStyle='#15181e'; g.lineWidth=1.3; g.beginPath(); g.arc(0,-98,10,Math.PI,0); g.stroke();
 g.fillStyle='rgba(206,230,252,.75)'; g.beginPath(); g.moveTo(-7,-80); g.lineTo(-5,-74); g.lineTo(-3,-80); g.moveTo(4,-80);
  g.lineTo(5.5,-76); g.lineTo(7,-80); g.fill();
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
