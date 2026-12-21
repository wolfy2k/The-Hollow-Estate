/* The Hollow Estate — Ještěd · js/scene-props-summit.js
   Room objects of the Ještěd Summit: the seven curios (the weather cross beacon, the frozen pilgrim, the travellers' cairn, the herbs
   under the snow, the surveyor's iron box, the echo stone, the frozen waterfall), the hermit's shelter fire (rest) and the storm bell
   (Krakonoš's seat). Drawn like the landscape round them: no ink, soft shading lit by the moon from the upper left, rime on the
   windward (left) edges, snow lying in lumps. Baked once (campBake) on their ground point (x,y); fire and swings are drawn live.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUM_STONE=['#a2aab8','#5c6472','#262b36'],SUM_IRON=['#646a76','#2c3038','#101216'],SUM_WOOD=['#7a6450','#4a3a2c','#1e1712'];
function sumPropBake(ctx,key,w,h,x,y,draw){ const sp=campBake('summit-'+key,w,h+20,g=>{ g.translate(w/2,h); draw(g); });
 ctx.drawImage(sp,x-w/2,y-h,sp.width/CAMP_PX,sp.height/CAMP_PX); }
/** A closed, smooth, irregular outline round (x,y) as the current path. */
function sumBlob(g,x,y,rx,ry,sd,n=11,j=.2){ const p=[],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 for(let i=0;i<n;i++){ const a=i/n*6.283,k=1-j/2+j*extHash(sd+i*1.37); p.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k]); }
 const s=m(p[n-1],p[0]); g.beginPath(); g.moveTo(s[0],s[1]);
 for(let i=0;i<n;i++){ const e=m(p[i],p[(i+1)%n]); g.quadraticCurveTo(p[i][0],p[i][1],e[0],e[1]); } g.closePath(); }
/** A closed path through pts, smoothed (the corners become curves). */
function sumSmooth(g,pts){ const n=pts.length,m=k=>[(pts[k%n][0]+pts[(k+1)%n][0])/2,(pts[k%n][1]+pts[(k+1)%n][1])/2];
 g.beginPath(); const s=m(n-1); g.moveTo(s[0],s[1]);
 for(let k=0;k<n;k++){ const e=m(k); g.quadraticCurveTo(pts[k][0],pts[k][1],e[0],e[1]); } g.closePath(); }
/** Fill the current path lit from the upper left (colours light..dark), with a soft dark edge. */
function sumLit(g,x0,y0,x1,y1,cols,edge=.5){ const gr=g.createLinearGradient(x0,y0,x1,y1);
 cols.forEach((c,i)=>gr.addColorStop(i/(cols.length-1),c)); g.fillStyle=gr; g.fill();
 if(edge){ g.strokeStyle=`rgba(6,9,16,${edge})`; g.lineWidth=1.2; g.stroke(); } }
/** A rounded stone of quartzite. */
function sumStone(g,x,y,rx,ry,sd){ sumBlob(g,x,y,rx,ry,sd); sumLit(g,x-rx,y-ry,x+rx*.7,y+ry,SUM_STONE); }
/** A lumpy cap of snow from x0 to x1 lying on y, th thick. */
function sumSnow(g,x0,x1,y,th,sd=0){ const n=8; g.beginPath(); g.moveTo(x0,y+th*.2);
 for(let i=0;i<=n;i++){ const u=i/n; g.lineTo(x0+(x1-x0)*u,y-th*Math.sin(Math.PI*(.08+u*.84))*(.75+.4*extHash(sd+i*2.3))); }
 g.lineTo(x1,y+th*.2); g.quadraticCurveTo((x0+x1)/2,y+th*.55,x0,y+th*.2); g.closePath();
 const gr=g.createLinearGradient(0,y-th,0,y+th*.5); gr.addColorStop(0,'#f2f6fc'); gr.addColorStop(1,'#9fb0ca'); g.fillStyle=gr; g.fill(); }
/** Rime feathers along an edge, growing into the wind (to the left): irregular, short, faint. */
function sumRimeEdge(g,x0,y0,x1,y1,n,l){ g.strokeStyle='rgba(226,236,248,.6)'; g.lineWidth=1.2; g.beginPath();
 for(let i=0;i<n;i++){ const u=(i+extHash(i*5.1+x0))/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,k=l*(.3+.7*extHash(i*3.7+y0));
  if(extHash(i*9.3+x0+y0)<.3)continue; g.moveTo(x,y); g.lineTo(x-k,y-k*(.1+.5*extHash(i*1.9))); }
 g.stroke(); }
/** A drift of snow round an object's foot, w wide, h high: the ground's own snow heaped up, no outline. */
function sumBank(g,w,h=18){ g.beginPath(); g.moveTo(-w/2,6); g.bezierCurveTo(-w*.32,-h*.9,-w*.1,-h*1.05,w*.08,-h*.9);
 g.bezierCurveTo(w*.3,-h*.75,w*.42,-h*.3,w/2,6); g.closePath();
 const gr=g.createLinearGradient(-w*.2,-h,w*.2,8); gr.addColorStop(0,'#e4ecf6'); gr.addColorStop(.6,'#aebdd4');
 gr.addColorStop(1,'#7c8ca8');
 g.fillStyle=gr; g.fill(); }
/** A wrought iron bar from (x0,y0) to (x1,y1), w thick, rimed on its left. */
function sumBar(g,x0,y0,x1,y1,w){ const dx=y1-y0,dy=x0-x1,l=Math.hypot(dx,dy)||1,ox=dx/l*w/2,oy=dy/l*w/2;
 g.beginPath(); g.moveTo(x0+ox,y0+oy); g.lineTo(x1+ox,y1+oy); g.lineTo(x1-ox,y1-oy); g.lineTo(x0-ox,y0-oy); g.closePath();
 sumLit(g,Math.min(x0,x1)-w,0,Math.max(x0,x1)+w,0,SUM_IRON,.6); }

/** An open fire (beacon basket, shelter): tongues of flame in layers, red to yellow, swaying, sparks rising, a warm glow. */
function sumFire(ctx,t,x,y,s){ if(reducedMotion())t=0; ctx.save(); ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y-16*s,2,x,y-16*s,120*s); g.addColorStop(0,'rgba(255,170,80,.5)');
 g.addColorStop(.3,'rgba(255,130,50,.16)'); g.addColorStop(1,'rgba(255,110,40,0)'); ctx.fillStyle=g;
 ctx.fillRect(x-120*s,y-136*s,240*s,240*s); ctx.restore();
 for(let L=0;L<3;L++){ const sc=[1,.74,.44][L]; ctx.fillStyle=['rgba(196,58,22,.9)','rgba(255,138,40,.92)','rgba(255,228,150,.96)'][L];
  for(let k=-2;k<=2;k++){ const w=9*s*sc*(1-.15*Math.abs(k)),h=(36-7*Math.abs(k))*s*sc*(.8+.25*Math.sin(t*7+k*1.7)),
   cx=x+k*7*s*sc,sw=Math.sin(t*5+k*1.3)*4*s; ctx.beginPath(); ctx.moveTo(cx-w,y);
   ctx.quadraticCurveTo(cx-w*.9,y-h*.55,cx+sw,y-h); ctx.quadraticCurveTo(cx+w*.9,y-h*.55,cx+w,y); ctx.fill(); } }
 for(let i=0;i<6;i++){ const p=(t*.7+i*.17)%1; ctx.fillStyle=`rgba(255,200,110,${(1-p).toFixed(2)})`; // sparks
  ctx.fillRect(x+Math.sin(i*2.3+t*1.5)*12*s+p*10*s,y-28*s-p*80*s,1.6,1.6); } }
/* ---- curios ---- */
/** The weather cross: a wrought iron cross on a stone plinth, its fire basket on a tripod beside it. Cold until lit
 *  (spent = lit), then the basket burns for the rest of the run. */
function propBeacon(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'beacon1':'beacon',240,300,x,y,g=>{ sumBank(g,230,16);
 sumStone(g,34,-16,50,22,3); sumStone(g,36,-46,34,16,8); sumSnow(g,10,64,-58,6,2);
 sumBar(g,36,-56,36,-282,11); sumBar(g,-14,-222,86,-222,10);
 g.beginPath(); g.arc(36,-222,22,0,6.283); g.strokeStyle='#22262e'; g.lineWidth=5; g.stroke(); // the ring
 g.strokeStyle='rgba(170,182,200,.5)'; g.lineWidth=1.4; g.beginPath(); g.arc(36,-222,22,Math.PI*.9,Math.PI*1.6); g.stroke();
 for(const [a,b] of [[36,-286],[-16,-222],[88,-222]]){ g.beginPath(); g.arc(a,b,7,0,6.283); sumLit(g,a-7,b-7,a+7,b+7,SUM_IRON,.6); }
 sumRimeEdge(g,30,-270,30,-70,12,6);
 sumSnow(g,-22,90,-228,5,5); sumSnow(g,28,44,-292,5,9);
 for(const [lx,ly] of [[-84,4],[-52,6],[-22,4]])sumBar(g,-52,-104,lx,ly,5); // the tripod
 g.beginPath(); g.moveTo(-90,-134); g.lineTo(-14,-134); g.quadraticCurveTo(-20,-100,-52,-98); g.quadraticCurveTo(-84,-100,-90,-134);
 g.closePath(); sumLit(g,-90,-134,-14,-98,SUM_IRON,.7); // the basket
 g.strokeStyle='#4a505a'; g.lineWidth=1.6; g.beginPath();
 for(let i=0;i<7;i++){ g.moveTo(-84+i*11,-134); g.lineTo(-70+i*6.6,-100); } g.stroke();
 for(let i=0;i<5;i++)mineLog(g,-80+i*12,-130,-64+i*9,-150,6,[70,52,36]);
 if(spent){ const e=g.createRadialGradient(-52,-136,2,-52,-136,40); e.addColorStop(0,'rgba(255,170,70,.9)');
  e.addColorStop(1,'rgba(255,120,40,0)'); g.fillStyle=e; g.fillRect(-96,-176,88,80); }
 else sumSnow(g,-92,-12,-146,14,4); });
 if(spent)sumFire(ctx,t,x-52,y-136,1); }
/** A pilgrim frozen kneeling in the drift, hooded, facing the summit, his staff in his hand; dug out, the bundle lies open. */
function propPilgrim(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'pilgrim1':'pilgrim',240,210,x,y,g=>{
 sumBar(g,60,4,74,-176,5); sumSnow(g,64,82,-180,4,8); // the staff, held upright before him
 if(!spent){ sumPilgrimPack(g,-30,-78,-.15); }
 const body=[[-50,6],[-46,6],[-42,-40],[-22,-98],[-8,-136],[-2,-154],[18,-146],[32,-128],[32,-112],[24,-102],[32,-97],
  [58,-93],[60,-81],[30,-80],[24,-62],[50,-28],[62,-4],[62,6]]; sumSmooth(g,body);
 sumLit(g,-46,-150,60,0,['#566070','#2c323e','#12151c'],.55); // the cloak, hood up, kneeling
 g.strokeStyle='rgba(180,198,224,.5)'; g.lineWidth=2; g.beginPath(); g.moveTo(-44,-20); g.quadraticCurveTo(-36,-80,-14,-116);
 g.quadraticCurveTo(-8,-140,-2,-150); g.stroke(); // moonlight along his back
 g.beginPath(); g.ellipse(24,-121,8,12,.2,0,6.283); g.fillStyle='#05070a'; g.fill(); // the face, lost in the hood
 g.fillStyle='#b8c2ce'; g.beginPath(); g.ellipse(62,-87,5.5,5,0,0,6.283); g.fill(); // a frozen hand on the staff
 g.strokeStyle='rgba(6,8,14,.55)'; g.lineWidth=1.6; g.beginPath(); // folds
 for(const [a,b,c,d] of [[-30,-4,-22,-70],[-8,-4,-2,-80],[22,-70,50,-88],[30,-50,52,-16]]){ g.moveTo(a,b);
 g.quadraticCurveTo(c-6,(b+d)/2,c,d); }
 g.stroke(); g.save(); sumSmooth(g,body); g.clip(); // snow lying on him, clipped to his shape
 sumSnow(g,-12,26,-140,9,1); sumSnow(g,-34,4,-96,8,3); sumSnow(g,30,62,-88,5,5); sumSnow(g,30,64,-26,6,6); g.restore();
 sumRimeEdge(g,-44,-80,-46,-6,8,6);
 if(!spent){ g.beginPath(); g.moveTo(-118,6); g.bezierCurveTo(-96,-46,-50,-44,-6,-32); g.bezierCurveTo(40,-40,96,-34,118,6);
  g.closePath(); const gr=g.createLinearGradient(-40,-48,20,6); gr.addColorStop(0,'#eef3fa'); gr.addColorStop(.7,'#b2c0d6');
  gr.addColorStop(1,'#7c8ca8'); g.fillStyle=gr; g.fill(); }
 else{ sumBank(g,230,14); sumPilgrimPack(g,-90,-10,1.35); g.beginPath(); g.ellipse(-104,-4,12,6,.2,0,6.283);
  sumLit(g,-116,-10,-92,2,['#d0a868','#8a6236'],.5); } }); } // dug out: the pack lies open, a loaf of bread in the snow
/** The pilgrim's pack: a leather bag with a rolled blanket on top; rot tips it over onto the snow, open. */
function sumPilgrimPack(g,x,y,rot){ g.save(); g.translate(x,y); g.rotate(rot);
 g.beginPath(); g.roundRect(-14,-22,28,42,6); sumLit(g,-16,-24,16,24,['#8a7458','#5a4632','#2a2018'],.6);
 g.beginPath(); g.ellipse(0,-26,20,8,0,0,6.283); sumLit(g,-20,-34,20,-18,['#7a6a5a','#4a3c30'],.5); // the blanket roll
 g.strokeStyle='#2a1e14'; g.lineWidth=2; g.beginPath(); g.moveTo(-8,-22); g.lineTo(-8,22); g.moveTo(8,-22); g.lineTo(8,22); g.stroke();
 if(rot<1)sumSnow(g,-20,20,-32,6,4); g.restore(); }
/** A cairn of travellers' stones, flat and stacked, snow on every ledge; a couple carved with a cross. */
function propCairn(ctx,t,x,y){ sumPropBake(ctx,'cairn',200,200,x,y,g=>{ sumBank(g,190,12); let yy=-8;
 for(let i=0;i<8;i++){ const rx=44-i*4.4,ry=11-i*.5,dx=(extHash(i*3.1)-.5)*12; sumStone(g,dx,yy,rx,ry,i*7);
  sumSnow(g,dx-rx*.8,dx+rx*.4,yy-ry*.75,3+i*.3,i); yy-=ry*1.7; }
 g.strokeStyle='rgba(16,20,28,.7)'; g.lineWidth=1.6; g.beginPath(); g.moveTo(-6,-36); g.lineTo(6,-36); g.moveTo(0,-42); g.lineTo(0,-30);
 g.moveTo(-4,-78); g.lineTo(6,-78); g.moveTo(1,-83); g.lineTo(1,-73); g.stroke();
 sumStone(g,-70,0,14,8,40); sumStone(g,64,2,11,6,44); sumSnow(g,-80,-62,-6,4,3); }); }
/** Bilberry and juniper that stay green under a bank of snow, a few berries; dug, the bank lies open round them. */
function propHerbs(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'herbs1':'herbs',230,130,x,y,g=>{
 const bank=spent?24:50; sumBank(g,220,bank);
 if(spent){ g.beginPath(); g.ellipse(0,-12,62,14,0,0,6.283); const h=g.createLinearGradient(0,-26,0,2);
  h.addColorStop(0,'#3a4660'); h.addColorStop(1,'#1c2434'); g.fillStyle=h; g.fill(); }
 const base=spent?-14:-bank*.82;
 for(let i=0;i<16;i++){ const px=-60+i*8+extHash(i)*6,h=10+extHash(i*3.7)*(spent?14:20),a=(extHash(i*7.1)-.5)*.9;
  g.save(); g.translate(px,base+Math.abs(px)*(spent?0:.12)); g.rotate(a); g.strokeStyle=i%3?'#2e5a3a':'#3f7048'; g.lineWidth=2;
  g.beginPath(); g.moveTo(0,0); g.lineTo(0,-h); for(let k=1;k<4;k++){ g.moveTo(0,-h*k/4); g.lineTo(-4,-h*k/4-3);
   g.moveTo(0,-h*k/4); g.lineTo(4,-h*k/4-3); } g.stroke(); g.restore(); }
 g.fillStyle='#8a2a3a'; for(let i=0;i<7;i++){ g.beginPath(); g.arc(-40+extHash(i*5.3)*80,base-4-extHash(i*2.2)*10,2.6,0,6.283); g.fill(); }
 if(!spent){ sumSnow(g,-70,-20,base-6,6,2); sumSnow(g,14,64,base-4,6,7); } }); }
/** A granite boundary stone, a cross cut in its top, an iron box bolted to it; opened, the lid hangs down. */
function propIronBox(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'box1':'box',180,200,x,y,g=>{ sumBank(g,160,14);
 g.beginPath(); g.moveTo(-30,4); g.lineTo(-28,-138); g.quadraticCurveTo(0,-162,28,-140); g.lineTo(32,4); g.closePath();
 sumLit(g,-32,-160,32,0,['#a0a6b2','#626874','#2c3038']);
 g.strokeStyle='rgba(20,24,32,.65)'; g.lineWidth=2; g.beginPath(); g.moveTo(-9,-136); g.lineTo(9,-136); g.moveTo(0,-145);
 g.lineTo(0,-127); g.stroke(); g.fillStyle='rgba(20,24,32,.5)'; g.font='bold 11px serif'; g.textAlign='center'; g.fillText('1786',0,-112);
 g.beginPath(); g.rect(-30,-96,60,40); sumLit(g,-30,-96,30,-56,SUM_IRON,.7);
 g.fillStyle='rgba(120,64,34,.45)'; for(const a of [-18,4,20])g.fillRect(a,-56,3,22+extHash(a)*18); // rust runs
 g.fillStyle='#8a8f98'; for(const [a,b] of [[-25,-91],[25,-91],[-25,-61],[25,-61]]){ g.beginPath(); g.arc(a,b,2.2,0,6.283); g.fill(); }
 if(spent){ g.beginPath(); g.moveTo(-30,-56); g.lineTo(30,-56); g.lineTo(32,-24); g.lineTo(-28,-26); g.closePath();
  sumLit(g,-30,-56,30,-24,SUM_IRON,.7); g.fillStyle='#07090c'; g.fillRect(-24,-90,48,30); }
 else{ g.beginPath(); g.rect(-6,-82,12,12); sumLit(g,-6,-82,6,-70,['#c09a5a','#6a5030'],.6); }
 sumSnow(g,-30,30,-148,7,3); sumSnow(g,-32,32,-97,4,6); sumRimeEdge(g,-29,-130,-31,-10,10,6); }); }
/** A great boulder split in two by the frost; the dark gap between the halves answers anything you say. */
function propEchoStone(ctx,t,x,y){ sumPropBake(ctx,'echo',250,200,x,y,g=>{ sumBank(g,240,12);
 g.fillStyle='#05070b'; g.beginPath(); g.moveTo(-8,4); g.lineTo(-4,-150); g.lineTo(10,-152); g.lineTo(10,4); g.fill();
 g.beginPath(); g.moveTo(-112,4); g.bezierCurveTo(-118,-70,-90,-150,-40,-160); g.bezierCurveTo(-20,-164,-6,-150,-6,-130);
 g.lineTo(-10,-80); g.lineTo(-4,-30); g.lineTo(-8,4); g.closePath(); sumLit(g,-110,-160,0,0,SUM_STONE,.6);
 g.beginPath(); g.moveTo(10,4); g.lineTo(12,-40); g.lineTo(6,-96); g.lineTo(12,-140); g.bezierCurveTo(30,-168,80,-160,100,-118);
 g.bezierCurveTo(114,-86,114,-30,110,4); g.closePath(); sumLit(g,10,-168,110,0,['#8a92a0','#4a5260','#1e222c'],.6);
 g.strokeStyle='rgba(10,14,20,.45)'; g.lineWidth=1.6; g.beginPath(); g.moveTo(-80,-60); g.lineTo(-56,-50); g.lineTo(-40,-66);
 g.moveTo(40,-100); g.lineTo(64,-92); g.stroke(); sumRimeEdge(g,-108,-100,-112,-10,10,8);
 sumSnow(g,-96,-14,-150,9,2); sumSnow(g,16,96,-146,9,7); }); }
/** A frozen waterfall: a column of ice poured down a cleft between two rocks, something dark held in it; thawed, the
 *  column has broken off and slumped into a pool of ice chunks. */
function propIcefall(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'ice1':'ice',290,270,x,y,g=>{
 sumSmooth(g,[[-40,8],[-46,-150],[-34,-218],[0,-226],[34,-206],[42,-150],[38,8]]); g.fillStyle='#0a0e16'; g.fill(); // the cleft
 const L=[[-142,8],[-138,-90],[-124,-170],[-96,-216],[-52,-230],[-34,-170],[-40,-80],[-34,8]],
  R=[[30,8],[38,-84],[32,-168],[54,-206],[96,-200],[124,-140],[136,-56],[144,8]];
 sumSmooth(g,L); sumLit(g,-140,-230,-30,0,['#8e96a4','#4e5664','#20242c'],.6);
 sumSmooth(g,R); sumLit(g,30,-206,140,0,['#7a8290','#42495a','#1a1e26'],.6);
 g.save(); sumSmooth(g,L); g.clip(); sumSnow(g,-130,-36,-214,16,1); g.restore();
 g.save(); sumSmooth(g,R); g.clip(); sumSnow(g,36,140,-194,16,2); g.restore();
 g.strokeStyle='rgba(12,16,22,.45)'; g.lineWidth=1.6; g.beginPath();
 for(const [a,b,c] of [[-128,-140,-60],[-134,-60,-50],[50,-150,126],[46,-70,134]]){ g.moveTo(a,b); g.quadraticCurveTo((a+c)/2,b-5,c,b+5); }
 g.stroke(); sumRimeEdge(g,-136,-160,-140,-20,10,8); sumRimeSpruce(g,76,-196,58,.9,17);
 const col=spent?[[-34,-228],[0,-234],[34,-226],[40,-180],[24,-150],[0,-160],[-24,-148],[-40,-180]]
  :[[-36,-228],[0,-236],[36,-226],[44,-150],[56,-80],[78,6],[-76,6],[-56,-80],[-44,-150]];
 sumSmooth(g,col); const ig=g.createLinearGradient(-60,0,60,0); ig.addColorStop(0,'rgba(226,244,252,.96)');
 ig.addColorStop(.45,'rgba(150,204,232,.92)'); ig.addColorStop(1,'rgba(70,130,180,.9)'); g.fillStyle=ig; g.fill(); // the ice
 g.save(); sumSmooth(g,col); g.clip(); g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=2; g.beginPath();
 for(let k=0;k<7;k++){ const cx=-30+k*10; g.moveTo(cx,-226); g.bezierCurveTo(cx-2,-150,cx-6*(k-3),-80,cx*1.8,6); } g.stroke();
 g.strokeStyle='rgba(40,90,140,.35)'; g.beginPath();
 for(let k=0;k<6;k++){ const cx=-25+k*10; g.moveTo(cx,-220); g.bezierCurveTo(cx+2,-150,cx-5*(k-3),-80,cx*1.9,6); } g.stroke();
 if(!spent){ g.filter='blur(3px)'; g.fillStyle='rgba(26,22,20,.55)'; g.beginPath(); g.ellipse(2,-104,16,22,.2,0,6.283); g.fill(); }
 g.restore();
 for(let i=0;i<9;i++){ const cx=-36+i*9,top=spent?-152-Math.abs(i-4)*3:-226,len=10+extHash(i*4.1)*(spent?30:14); // icicles
  g.fillStyle='rgba(210,236,250,.9)'; g.beginPath(); g.moveTo(cx-3,top); g.lineTo(cx,top+len); g.lineTo(cx+3,top); g.fill(); }
 sumSnow(g,-34,34,-226,6,3);
 if(spent){ g.beginPath(); g.ellipse(0,-2,96,12,0,0,6.283); g.fillStyle='#14202e'; g.fill();
  g.strokeStyle='rgba(180,220,240,.5)'; g.lineWidth=1.4; g.stroke();
  for(let i=0;i<6;i++){ sumBlob(g,-70+i*28,-8+extHash(i)*4,10+extHash(i*3)*8,6,i*5,7,.3);
   sumLit(g,-80+i*28,-16,-60+i*28,0,['#dff0fa','#8ac0e0'],.3); } }
 else{ g.fillStyle='rgba(170,210,236,.6)'; g.beginPath(); g.ellipse(0,2,90,8,0,0,6.283); g.fill(); } }); }

/* ---- rest and boss ---- */
/** The hermit's shelter: a horseshoe of drystone against the wind round a live fire. */
function propShelterFire(ctx,t,x,y){ sumPropBake(ctx,'shelter',280,160,x,y,g=>{ sumBank(g,270,12);
 for(let r=0;r<3;r++)for(let i=0;i<9;i++){ const a=Math.PI*(1.05+i*.11),px=Math.cos(a)*118,py=Math.sin(a)*30-r*20-8;
  sumStone(g,px,py,17-r,10-r,i*3+r*11); }
 sumSnow(g,-130,-50,-74,6,1); sumSnow(g,40,120,-70,5,4);
 for(let i=0;i<6;i++)mineLog(g,-30+i*10,-4,30-i*12,-14,6,[70,52,36]);
 const e=g.createRadialGradient(0,-8,2,0,-8,44); e.addColorStop(0,'rgba(255,160,70,.7)'); e.addColorStop(1,'rgba(255,120,40,0)');
 g.fillStyle=e; g.fillRect(-44,-52,88,60); });
 sumFire(ctx,t,x,y-8,.9); }
/** Krakonoš's storm bell: an old weather bell under a little roof on two poles, swinging in the wind. */
function propStormBell(ctx,t,x,y){ sumPropBake(ctx,'bell',230,250,x,y,g=>{ sumBank(g,210,14);
 for(const s of [-1,1])mineLog(g,s*70,4,s*60,-206,11,[84,70,56]);
 g.beginPath(); g.moveTo(-100,-194); g.lineTo(0,-238); g.lineTo(100,-194); g.lineTo(90,-186); g.lineTo(0,-224); g.lineTo(-90,-186);
 g.closePath(); sumLit(g,-100,-238,100,-186,SUM_WOOD,.6); sumSnow(g,-96,0,-208,7,2); sumSnow(g,0,96,-206,6,5);
 sumRimeEdge(g,-66,-180,-62,-10,10,7); sumRimeEdge(g,54,-180,58,-10,10,5); });
 const a=reducedMotion()?0:Math.sin(t*1.4)*.16; ctx.save(); ctx.translate(x,y-196); ctx.rotate(a);
 ctx.strokeStyle='#14161c'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,20); ctx.stroke();
 ctx.beginPath(); ctx.moveTo(-30,76); ctx.quadraticCurveTo(-26,20,0,18); ctx.quadraticCurveTo(26,20,30,76); ctx.closePath();
 const bg=ctx.createLinearGradient(-30,0,30,0); bg.addColorStop(0,'#8c9aa8'); bg.addColorStop(.4,'#5a6674'); bg.addColorStop(1,'#232a34');
 ctx.fillStyle=bg; ctx.fill(); ctx.strokeStyle='rgba(6,9,16,.6)'; ctx.lineWidth=1.4; ctx.stroke();
 ctx.fillStyle='rgba(236,242,250,.9)'; ctx.beginPath(); ctx.ellipse(-4,20,14,4,0,0,6.283); ctx.fill(); ctx.restore(); }
