/* The Hollow Estate · js/scene-props-summit.js
   Room objects of the Summit: the seven curios (the weather cross beacon, the horn sledge, the travellers' cairn, the herbs
   under the snow, the surveyor's iron box, the hay rack, the wayside shrine), the hermit's shelter fire (rest) and
   Krakonoš's seat (the boss's clearing). Drawn like the landscape round them: no ink, soft shading lit by the moon from the upper left,
 rime on the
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
/** A drift of snow round an object's foot, w wide, h high: the ground's own snow heaped up, no outline. Its near edge bulges
 *  toward the viewer and thins out into the ground; wind lips and blue hollows give it a body. */
function sumBank(g,w,h=18){ const p=()=>{ g.beginPath(); g.moveTo(-w/2,1); g.bezierCurveTo(-w*.4,-h*.5,-w*.3,-h*.86,-w*.16,-h*.8);
  g.bezierCurveTo(-w*.08,-h*1.06,w*.04,-h*1.02,w*.12,-h*.86); g.bezierCurveTo(w*.28,-h*.84,w*.4,-h*.36,w/2,1);
  g.bezierCurveTo(w*.38,9,w*.16,13,-w*.02,12); g.bezierCurveTo(-w*.24,13,-w*.42,8,-w/2,1); g.closePath(); };
 p(); const gr=g.createLinearGradient(-w*.12,-h,w*.12,13); gr.addColorStop(0,'#eef3fa'); gr.addColorStop(.5,'#b4c3da');
 gr.addColorStop(.85,'rgba(112,130,162,.9)'); gr.addColorStop(1,'rgba(84,100,130,.35)'); g.fillStyle=gr; g.fill();
 g.save(); p(); g.clip(); for(let i=0;i<9;i++){ const a=(-.44+.1*i)*w,b=-h*.1-extHash(i+w)*h*.5; // wind lips
  g.strokeStyle=i%2?'rgba(255,255,255,.45)':'rgba(84,106,150,.34)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(a,b);
  g.quadraticCurveTo(a+w*.045,b-4,a+w*.1,b+1.5); g.stroke(); }
 g.restore(); }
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
/** A horn sledge (rohačky, the Krkonoše hay sledge): two runners curling up into horns at the front, a deck on posts, its
 *  load lashed under a tarp and a crust of snow; dug out, the tarp is thrown back off sacks and a crate. */
function propSledge(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'sledge1':'sledge',260,190,x,y,g=>{
 for(const [ox,oy,dk] of [[10,-8,1],[0,0,0]]){ // the far runner, then the near one
  const runner=()=>{ g.beginPath(); g.moveTo(-112+ox,-6+oy); g.quadraticCurveTo(-118+ox,4+oy,-100+ox,2+oy); g.lineTo(58+ox,2+oy);
   g.bezierCurveTo(86+ox,0+oy,92+ox,-30+oy,84+ox,-70+oy); g.quadraticCurveTo(80+ox,-96+oy,66+ox,-92+oy); };
  runner(); g.strokeStyle=dk?'#1a140f':'#24190f'; g.lineWidth=9; g.lineCap='round'; g.stroke();
  runner(); g.strokeStyle=dk?'#4a3a2c':'#7a6248'; g.lineWidth=4; g.stroke();
  for(const px of [-84,-24,36])sumBar(g,px+ox,oy,px+ox+2,-38+oy,6); }
 g.beginPath(); g.rect(-108,-46,170,12); sumLit(g,-108,-46,62,-34,SUM_WOOD,.6); // the deck
 g.strokeStyle='rgba(20,14,10,.6)'; g.lineWidth=1.2; g.beginPath(); for(let k=-90;k<60;k+=22){ g.moveTo(k,-46); g.lineTo(k,-34);
 } g.stroke();
 if(!spent){ sumSmooth(g,[[-104,-44],[-100,-80],[-70,-100],[-20,-106],[30,-96],[56,-70],[60,-44]]); // the load under its tarp
  sumLit(g,-100,-106,60,-44,['#7e7c74','#52504a','#26241f'],.6); g.strokeStyle='#2a2016'; g.lineWidth=2.4; g.beginPath();
  for(const k of [-60,4]){ g.moveTo(k,-44); g.quadraticCurveTo(k+6,-80,k+2,-104); } g.stroke(); // the ropes
  g.save(); sumSmooth(g,[[-104,-44],[-100,-80],[-70,-100],[-20,-106],[30,-96],[56,-70],[60,-44]]); g.clip();
  sumSnow(g,-104,58,-92,18,3); g.restore(); sumBank(g,250,10); }
 else{ sumBank(g,250,12); sumBlob(g,-66,-62,26,20,5,9,.15); sumLit(g,-92,-82,-40,-44,['#9a8a6a','#6a5a40','#3a3020']); // sacks
  sumBlob(g,-22,-60,20,16,9,9,.15); sumLit(g,-42,-76,-2,-44,['#9a8a6a','#6a5a40','#3a3020']);
  g.beginPath(); g.rect(8,-80,40,34); sumLit(g,8,-80,48,-46,SUM_WOOD,.6); // a crate
  g.beginPath(); g.moveTo(-108,-40); g.quadraticCurveTo(-130,-20,-124,2); g.lineTo(-96,2); g.quadraticCurveTo(-100,-20,-90,-40);
  g.closePath(); sumLit(g,-130,-40,-90,2,['#8a8068','#5a5240'],.5); } // the tarp thrown back
 sumSnow(g,62,86,-94,4,7); sumBar(g,70,-60,80,-66,4); // the handle between the horns
 sumSnow(g,-106,62,-48,5,1); sumRimeEdge(g,-110,-40,-112,-4,5,6); }); }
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
function propEchoStone(ctx,t,x,y){ sumPropBake(ctx,'rack',260,230,x,y,g=>{ sumBank(g,250,12);
 const post=(px,top)=>{ g.beginPath(); g.rect(px-5,top,10,-top+4); sumLit(g,px-5,top,px+5,4,SUM_WOOD,.5); };
 for(const px of [-92,92])post(px,-150); // the four corner posts, the far pair darker
 g.save(); g.globalAlpha=.55; for(const px of [-70,110])post(px,-158); g.restore();
 g.beginPath(); g.moveTo(-84,-138); g.lineTo(-20,-40); g.lineTo(20,-40); g.lineTo(84,-138); g.closePath(); // the hay in the rack
 sumLit(g,-84,-138,84,-40,['#b49a5c','#7a6438','#3e3018'],.5);
 g.strokeStyle='#2a1e14'; g.lineWidth=5; g.lineCap='round'; g.beginPath(); // the slats of the V
 for(let k=-80;k<=80;k+=20){ g.moveTo(k,-138); g.lineTo(k*.24,-40); } g.stroke();
 g.strokeStyle='#6e5a44'; g.lineWidth=2; g.beginPath(); for(let k=-80;k<=80;k+=20){ g.moveTo(k-1,-136); g.lineTo(k*.24-1,-42); }
 g.stroke(); sumBar(g,-90,-140,90,-140,7); sumBar(g,-24,-40,24,-40,6);
 g.strokeStyle='#c8ac6a'; g.lineWidth=1.4; g.beginPath(); // stalks poking out
 for(let k=0;k<14;k++){ const a=-80+k*12.3,b=-140-((k*7)%9); g.moveTo(a,-138); g.lineTo(a+((k%3)-1)*6,b); } g.stroke();
 g.beginPath(); g.rect(-60,-24,120,18); sumLit(g,-60,-24,60,-6,SUM_WOOD,.6); // the salt trough below
 sumSnow(g,-62,62,-24,5,3);
 g.beginPath(); g.moveTo(-122,-142); g.lineTo(0,-200); g.lineTo(122,-142); g.lineTo(112,-134); g.lineTo(0,-186); // the roof
 g.lineTo(-112,-134); g.closePath(); sumLit(g,-122,-200,122,-134,['#6a5644','#3e3024','#1c140e'],.5);
 g.strokeStyle='rgba(16,10,6,.6)'; g.lineWidth=1.2; g.beginPath(); for(let k=1;k<6;k++){ const f=k/6;
  g.moveTo(-122+f*122,-142-f*58); g.lineTo(-112+f*112,-134-f*52); g.moveTo(122-f*122,-142-f*58); g.lineTo(112-f*112,-134-f*52);
 } g.stroke();
 g.beginPath(); g.moveTo(-128,-140); g.lineTo(0,-202); g.lineTo(128,-140); g.lineTo(120,-136); g.quadraticCurveTo(60,-158,0,-186);
 g.quadraticCurveTo(-60,-158,-120,-132); g.closePath(); g.fillStyle='#dde6f0'; g.fill(); // snow on the roof
 g.fillStyle='rgba(120,140,170,.35)'; g.beginPath(); g.moveTo(0,-186); g.quadraticCurveTo(60,-158,120,-136);
 g.lineTo(124,-139); g.quadraticCurveTo(60,-164,0,-196); g.closePath(); g.fill();
 sumRimeEdge(g,-96,-130,-96,0,9,7); }); }
/** A wayside shrine (boží muka): a stone pillar on a stepped plinth, a roofed niche at its head, an iron cross on top;
 *  with oil in its lamp (spent) the niche glows. */
function propShrine(ctx,t,x,y,spent){ sumPropBake(ctx,'shrine',200,300,x,y,g=>{ sumBank(g,180,14);
 g.beginPath(); g.rect(-38,-20,76,22); sumLit(g,-38,-20,38,2,SUM_STONE,.5); g.beginPath(); g.rect(-28,-34,56,16);
 sumLit(g,-28,-34,28,-18,SUM_STONE,.5); sumSnow(g,-38,-10,-20,4,2); sumSnow(g,-28,4,-34,4,5);
 g.beginPath(); g.moveTo(-15,-34); g.lineTo(-12,-176); g.lineTo(12,-176); g.lineTo(15,-34); g.closePath();
 sumLit(g,-15,-176,15,-34,['#a6acb8','#666c78','#2e323c'],.5); // the shaft
 g.beginPath(); g.rect(-26,-236,52,62); sumLit(g,-26,-236,26,-174,['#aab0bc','#6a7080','#30343e'],.5); // the head
 g.beginPath(); g.moveTo(-14,-182); g.lineTo(-14,-212); g.arc(0,-212,14,Math.PI,0); g.lineTo(14,-182); g.closePath();
 g.fillStyle='#07090d'; g.fill(); // the niche
 g.strokeStyle='rgba(120,110,90,.35)'; g.lineWidth=1.4; g.beginPath(); g.arc(0,-208,5,0,6.283); g.moveTo(0,-203); g.lineTo(0,-190);
 g.stroke(); // the saint inside, worn to a shadow
 g.beginPath(); g.moveTo(-36,-232); g.lineTo(0,-262); g.lineTo(36,-232); g.lineTo(30,-228); g.lineTo(0,-252); g.lineTo(-30,-228);
 g.closePath(); sumLit(g,-36,-262,36,-228,SUM_IRON,.6); sumSnow(g,-36,2,-246,7,3); sumSnow(g,-2,36,-244,6,6); // the roof
 sumBar(g,0,-258,0,-292,4); sumBar(g,-10,-282,10,-282,4); sumSnow(g,-6,6,-294,3,2);
 sumRimeEdge(g,-14,-170,-15,-40,8,5); sumRimeEdge(g,-26,-230,-26,-178,4,5); });
 if(spent){ ctx.save(); ctx.globalCompositeOperation='screen'; const f=reducedMotion()?1:.85+.15*Math.sin(t*6);
  const g=ctx.createRadialGradient(x,y-196,1,x,y-196,60*f); g.addColorStop(0,'rgba(255,190,100,.85)');
  g.addColorStop(.25,'rgba(255,150,60,.3)'); g.addColorStop(1,'rgba(255,130,40,0)'); ctx.fillStyle=g; ctx.fillRect(x-60,y-256,120,120);
  ctx.restore(); ctx.fillStyle='#ffe2a0'; ctx.beginPath(); ctx.ellipse(x,y-190,2.4,5*f,0,0,6.283); ctx.fill(); } }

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
/** Krakonoš's seat: a throne the frost split out of the quartzite, its back a standing slab, its seat heaped with snow,
 *  snow ghosts keeping it company. */
/** A lightning-struck spruce, dead and split, a red rag tied to it: where Krakonoš waits. */
function propSeat(ctx,t,x,y){ sumPropBake(ctx,'struck',300,350,x,y,g=>{ sumBank(g,290,16);
 sumSnowGhost(g,118,-4,120,41); sumSnowGhost(g,-122,-4,96,23);
 const limb=(x0,y0,l,a,w)=>{ const x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l; g.strokeStyle='#1c1a1a'; g.lineWidth=w; g.lineCap='round';
  g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2-4,x1,y1); g.stroke();
  g.strokeStyle='rgba(200,210,226,.55)'; g.lineWidth=Math.max(1,w*.3); g.beginPath(); g.moveTo(x0,y0-w*.3);
  g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2-4-w*.3,x1,y1-w*.3); g.stroke(); return [x1,y1]; };
 for(const [yy,side,l,a0,w,tw] of /** @type {number[][]} */([[-70,-1,104,.5,10,1],[-96,1,86,.42,9,0],[-128,1,40,.2,8,0],
  [-140,-1,92,.38,8,1],[-176,1,82,.3,7,1],[-196,-1,30,.1,6,0],[-214,-1,66,.3,6,0],[-236,1,50,.25,5,1],[-262,-1,34,.4,4,0]])){
  const a=side>0?a0:Math.PI-a0,e=limb(side*6,yy,l,a,w); if(tw){ limb(e[0]-side*l*.3,e[1]-4,l*.35,a+side*.7,3);
   limb(e[0],e[1],l*.3,a-side*.4,2.4); } } // dead limbs, some snapped short
 g.beginPath(); g.moveTo(-26,4); g.quadraticCurveTo(-18,-120,-8,-250); g.lineTo(-4,-276); g.lineTo(1,-248); // the trunk, split
 g.lineTo(12,-300); g.lineTo(13,-240); g.quadraticCurveTo(18,-120,28,4); g.closePath();
 sumLit(g,-26,-300,28,4,['#5a5450','#2e2a28','#121010'],.4);
 g.beginPath(); g.moveTo(-2,-262); g.lineTo(2,-244); g.lineTo(4,-180); g.lineTo(1,-120); g.lineTo(5,-60); g.lineTo(2,-40); // the scar
 g.lineTo(-1,-60); g.lineTo(-4,-120); g.lineTo(-1,-180); g.closePath(); g.fillStyle='#c9b898'; g.fill();
 g.strokeStyle='rgba(30,22,16,.7)'; g.lineWidth=1; g.stroke();
 g.beginPath(); g.moveTo(-24,4); g.quadraticCurveTo(-20,-14,-12,-20); g.lineTo(14,-20); g.quadraticCurveTo(22,-14,28,4);
 g.closePath(); sumLit(g,-24,-20,28,4,['#4a4440','#24201e']); // the root flare
 sumRimeEdge(g,-14,-240,-17,-10,16,6);
 g.strokeStyle='#8a2a24'; g.lineWidth=2.4; g.beginPath(); g.moveTo(-6,-72); g.quadraticCurveTo(-24,-62,-30,-44); // a rag tied on
 g.moveTo(-6,-74); g.quadraticCurveTo(-18,-60,-16,-40); g.stroke(); }); }
