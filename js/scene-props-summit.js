/* The Hollow Estate · js/scene-props-summit.js
   Room objects of the Summit: the seven curios (the weather cross beacon, the horn sledge, the travellers' cairn, the herbs
   under the snow, the surveyor's iron box, the hay rack, the wayside shrine), the hermit's shelter fire (rest), the summit cross and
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
/** Rime along an edge, grown into the wind (to the left): a crust of small uneven lumps, thicker in places, never a comb. */
function sumRimeEdge(g,x0,y0,x1,y1,n,l){ const m=Math.ceil(Math.hypot(x1-x0,y1-y0)/3.2);
 for(let i=0;i<m;i++){ const u=(i+extHash(i*5.1+x0)*.8)/m,k=.35+.65*Math.abs(Math.sin(u*n*.9+x0)),r=l*.42*k*(.5+.7*extHash(i*3.7+y0));
  g.fillStyle=`rgba(230,239,250,${.35+.45*extHash(i*1.9)})`; g.beginPath();
  g.ellipse(x0+(x1-x0)*u-r*.35,y0+(y1-y0)*u,r,1.6+r*.45,-.35,0,6.283); g.fill(); } }
/** Snow drifted over an object's foot (drawn after it), from x0 to x1, so nothing stands on the snow like a cut-out. */
function sumFoot(g,x0,x1,y=6,h=11,sd=1){ const n=9,w=x1-x0; g.beginPath(); g.moveTo(x0-w*.12,y+2);
 for(let i=0;i<=n;i++){ const u=i/n; g.lineTo(x0+w*u,y-h*(.35+.75*Math.sin(Math.PI*u))*(.62+.55*extHash(sd+i*2.7))); }
 g.lineTo(x1+w*.12,y+2); g.quadraticCurveTo((x0+x1)/2,y+8,x0-w*.12,y+2); g.closePath(); const f=g.createLinearGradient(0,y-h,0,y+6);
 f.addColorStop(0,'#f1f5fb'); f.addColorStop(.6,'#bccae0'); f.addColorStop(1,'rgba(150,168,198,.75)'); g.fillStyle=f; g.fill(); }
/** Rough weathered granite over the current path: chips, cracks and lichen, a lit left edge. */
function sumRock(g,x,y,w,h,sd,path){ path(); sumLit(g,x,y,x+w,y+h,['#aeb5c1','#6c7482','#2b303a'],.7); g.save(); path(); g.clip();
 campGrain(g,x,y,w,h,sd,.4,.2);
 for(let i=0;i<w*h/260;i++){ const a=x+extHash(sd+i*2.1)*w,b=y+extHash(sd+i*4.7)*h,r=3+extHash(i*3.1)*9; sumBlob(g,a,b,r,r*.6,i,7,.5);
  g.fillStyle=i%5===0?'rgba(150,152,104,.2)':i%2?'rgba(232,240,250,.09)':'rgba(8,12,20,.15)'; g.fill(); }
 g.strokeStyle='rgba(8,11,18,.6)'; g.lineWidth=1.2; g.beginPath(); for(let i=0;i<2;
  i++){ let a=x+w*(.25+.5*extHash(sd+i)),b=y+h*extHash(sd*3+i)*.6; g.moveTo(a,b);
  for(let k=0;k<4;k++){ a+=(extHash(sd+k*3+i)-.5)*w*.3; b+=h*.09; g.lineTo(a,b); } } g.stroke(); g.restore(); }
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
function sumFire(ctx,t,x,y,s){ const rm=reducedMotion(); if(rm)t=0; ctx.save(); ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y-16*s,2,x,y-16*s,120*s); g.addColorStop(0,'rgba(255,170,80,.5)');
 g.addColorStop(.3,'rgba(255,130,50,.16)'); g.addColorStop(1,'rgba(255,110,40,0)'); ctx.fillStyle=g;
 ctx.fillRect(x-120*s,y-136*s,240*s,240*s); ctx.restore();
 if(!inkFire(ctx,t,x,y+5*s,74*s,58*s,rm))for(let L=0;L<3;L++){ const sc=[1,.74,.44][L]; // by code until the picture is here
  ctx.fillStyle=['rgba(196,58,22,.9)','rgba(255,138,40,.92)','rgba(255,228,150,.96)'][L];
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
 else sumSnow(g,-92,-12,-146,14,4);
 for(const a of [-84,-52,-22])sumFoot(g,a-9,a+9,8,8,a); sumFoot(g,-12,82,8,13,4); });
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
 sumStone(g,-70,0,14,8,40); sumStone(g,64,2,11,6,44); sumSnow(g,-80,-62,-6,4,3);
 sumFoot(g,-46,44,9,12,8); }); }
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
function propIronBox(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'box1':'box',180,200,x,y,g=>{ sumBank(g,164,20);
 const side=()=>{ g.beginPath(); g.moveTo(26,6); g.lineTo(27,-128); g.quadraticCurveTo(22,-150,4,-158);
  g.quadraticCurveTo(34,-160,41,-134); g.lineTo(45,4); g.closePath(); };
 side(); sumLit(g,20,-150,46,0,['#4a515e','#1b2029'],.8);
 sumRock(g,-34,-160,64,168,12,()=>{ g.beginPath(); g.moveTo(-35,6); g.lineTo(-31,-122); g.quadraticCurveTo(-30,-150,-14,-156);
  g.quadraticCurveTo(2,-164,16,-154);
  g.quadraticCurveTo(28,-146,27,-126); g.lineTo(32,6); g.closePath(); });
 for(const [o,c] of /** @type {[number,string][]} */([[1.2,'rgba(232,240,252,.4)'],[0,'rgba(12,16,24,.85)']])){ g.strokeStyle=c;
  g.lineWidth=3; g.lineCap='round'; g.beginPath();
  g.moveTo(-10+o,-138+o); g.lineTo(8+o,-138+o); g.moveTo(-1+o,-148+o); g.lineTo(-1+o,-124+o); g.stroke(); g.fillStyle=c;
   g.font='bold 11px serif'; g.textAlign='center'; g.fillText('1786',-1+o,-108+o); }
 for(const b of [-90,-60]){ g.beginPath(); g.rect(-37,b,80,7); sumLit(g,-37,b,43,b+7,SUM_IRON,.8); } // straps round the stone
 intPoly(g,[[30,-98],[37,-103],[37,-59],[30,-53]]); intInk(g,'#121519',1.6); intPoly(g,[[-34,-98],[-28,-103],[37,-103],[30,-98]]);
  intInk(g,'#6d7580',1.6); // the box stands out of it
 g.beginPath(); g.rect(-34,-98,64,45); sumLit(g,-34,-98,34,-52,SUM_IRON,.9); g.save(); g.clip(); campGrain(g,-34,-98,64,45,6,.4,.2);
 for(let i=0;i<9;i++){ sumBlob(g,-30+extHash(i*3)*58,-94+extHash(i*5)*38,3+extHash(i)*7,3+extHash(i*2)*5,i);
  g.fillStyle='rgba(146,74,34,.3)'; g.fill(); } g.restore();
 for(const a of [-22,-4,16]){ const f=g.createLinearGradient(0,-52,0,-14); f.addColorStop(0,'rgba(132,66,32,.6)');
  f.addColorStop(1,'rgba(132,66,32,0)'); g.fillStyle=f; g.fillRect(a,-52,3+extHash(a)*3,38); } // rust runs
 for(const [a,b] of [[-29,-93],[25,-93],[-29,-58],[25,-58],[-29,-76],[25,-76]]){ g.beginPath(); g.arc(a,b,2.5,0,6.283);
  intInk(g,'#7c848f',.9); g.fillStyle='rgba(255,255,255,.5)'; g.fillRect(a-1.4,b-1.6,1.2,1.2); }
 if(spent){ g.fillStyle='#050608'; g.fillRect(-25,-90,46,31); intPoly(g,[[-34,-53],[30,-53],[33,-20],[-31,-23]]);
  intInk(g,'#343a43',1.8); g.strokeStyle='rgba(180,190,204,.4)'; g.lineWidth=1.2; g.strokeRect(-26,-47,50,20); }
 else{ g.beginPath(); g.rect(-8,-101,12,18); sumLit(g,-8,-101,4,-83,SUM_IRON,.9); g.strokeStyle=INT_INK; g.lineWidth=5; g.beginPath();
  g.arc(-2,-80,5.5,Math.PI,0); g.stroke(); g.strokeStyle='#a4adb9'; g.lineWidth=2.4; g.stroke();
  g.beginPath(); g.roundRect(-10,-80,16,15,3); intInk(g,'#b08a44',1.6); g.fillStyle='rgba(255,240,190,.55)'; g.fillRect(-8,-78,2,10);
   g.fillStyle='#1a1208'; g.beginPath(); g.arc(-2,-74,2,0,6.283); g.fill(); g.fillRect(-2.8,-74,1.6,5); }
 sumSnow(g,-31,34,-151,11,3); sumSnow(g,-34,37,-101,6,6); if(!spent)sumSnow(g,-10,6,-79,2.4,2); sumRimeEdge(g,-33,-130,-35,-14,10,8);
  sumFoot(g,-44,50,8,16,4); }); }
/** A shingled gable roof 276 wide, its ridge 220 up, under snow with icicles (the hay rack, the weather hut). */
function sumRoof(g,oak){
 for(const s of [-1,1]){ g.save(); g.beginPath(); g.moveTo(0,-206); g.lineTo(s*132,-140); g.lineTo(s*124,-128); g.lineTo(0,-188);
  g.closePath(); intInk(g,intMix(oak,s<0?.75:.45),2.2); g.clip();
  g.strokeStyle='rgba(8,5,3,.7)'; g.lineWidth=1.3; g.beginPath(); for(let k=0;k<11;k++){ const a=s*k*12.4,b=-206+k*6.2; g.moveTo(a,b);
   g.lineTo(a-s*3,b+20); } g.stroke(); g.restore(); } // shingle ends
 const cap=()=>{ g.beginPath(); g.moveTo(-138,-136); g.bezierCurveTo(-134,-152,-90,-168,-60,-184);
  g.bezierCurveTo(-30,-202,-14,-220,2,-219); g.bezierCurveTo(18,-218,34,-200,62,-183); g.bezierCurveTo(92,-166,136,-150,138,-136);
  g.quadraticCurveTo(128,-133,118,-141); g.quadraticCurveTo(60,-168,0,-197); g.quadraticCurveTo(-60,-168,-118,-140);
   g.quadraticCurveTo(-130,-131,-138,-136); g.closePath(); };
 cap(); sumLit(g,-60,-220,80,-130,['#f8fafe','#c6d2e6','#8496b8'],0); g.save(); cap(); g.clip(); for(let i=0;i<8;
  i++)oilDab(g,20+i*16,-196+i*8,15,7,'96,116,160',.4,.5); g.restore();
 g.fillStyle='rgba(214,230,248,.8)'; for(let i=0;i<13;i++){ const a=-116+i*19.4,b=-196+Math.abs(a)*.5,l=4+extHash(i*3.7)*11;
  intPoly(g,[[a-1.7,b+3],[a+1.7,b+3],[a,b+3+l]]); g.fill(); } /* icicles */ }
/** The weather hut: a surveyors' plank cabin on stones, a louvred box for the instruments in its gable, a vane on the ridge. Its door
 *  stands open on what was left there. */
function propWeatherHut(ctx,t,x,y,spent){ const oak=[96,74,56]; sumPropBake(ctx,'hut',290,280,x,y,g=>{ sumBank(g,274,18);
 for(let i=0;i<9;i++)sumStone(g,-92+i*23,-6,14,9,i*5); // the footing
 intPoly(g,[[-100,-130],[0,-196],[100,-130]]); intInk(g,intMix(oak,.4),1.6); // the gable, boarded crosswise
 g.save(); intPoly(g,[[-100,-130],[0,-196],[100,-130]]); g.clip();
 for(let i=0;i<5;i++)pBoard(g,-102,-143-i*13,204,13,intShade(oak,.72),i*7,false,1.3);
 g.restore(); for(let i=0;i<13;i++)pBoard(g,-100+i*15.4,-134,15.4,124,intShade(oak,.8+.25*extHash(i*3.1)),i*4,true,1.4); // walls
 g.fillStyle='#07080c'; g.fillRect(-58,-112,116,106); // the dark inside
 intFade(g,-58,-112,116,106,0,-112,0,-6,[[0,'rgba(40,34,30,0)'],[1,'rgba(96,74,52,.5)']]);
 for(let i=0;i<7;i++){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(-58+i*17,-112,1.4,100); }
 pBoard(g,-54,-84,108,5,intShade(oak,.5),3,false,1.2); // a shelf with what the last man left on it
 for(const [a,w,h,c] of /** @type {[number,number,number,string][]} */([[-44,11,16,'#3c4a3e'],[-30,8,12,'#5c4632'],
  [18,14,9,'#4a4e58'],[36,9,18,'#39434f']])){
  g.fillStyle=c; g.fillRect(a,-84-h,w,h); g.fillStyle='rgba(230,236,248,.18)'; g.fillRect(a+1,-84-h,2,h); }
 pBoard(g,-66,-118,9,112,intShade(oak,1.1),2,true,1.8); pBoard(g,57,-118,9,112,intShade(oak,1.1),5,true,1.8);
 pBoard(g,-70,-124,140,11,intShade(oak,1.15),8,false,1.8); // the door frame
 pBoard(g,66,-112,30,104,intShade(oak,.95),11,true,1.8); // its leaf, thrown back
 for(const b of [-100,-28])pBoard(g,66,b,30,6,intShade(oak,.6),b,false,1.2);
 g.fillStyle='#cdd3dc'; g.strokeStyle='#14171d'; g.lineWidth=1.8;
 g.beginPath(); g.rect(-17,-168,34,26); g.fill(); g.stroke(); // the louvres
 g.strokeStyle='rgba(40,48,62,.8)'; g.lineWidth=1.6; g.beginPath();
 for(let i=1;i<6;i++){ g.moveTo(-15,-168+i*4.4); g.lineTo(15,-168+i*4.4-1.4); }
 g.stroke();
 sumRoof(g,oak); sumBar(g,0,-214,0,-262,3.4); sumBar(g,-22,-250,16,-250,3); // the vane
 intPoly(g,[[14,-257],[28,-250],[14,-243]]); sumLit(g,14,-257,28,-243,SUM_IRON,.6);
 intPoly(g,[[-22,-250],[-32,-258],[-32,-242]]); sumLit(g,-32,-258,-22,-242,SUM_IRON,.6); sumSnow(g,-20,12,-252,3,4);
 sumRimeEdge(g,-100,-126,-100,-14,9,8); sumFoot(g,-108,-62,8,13,2); sumFoot(g,62,108,8,13,5); });
 ctx.save(); ctx.translate(x,y-3); ctx.scale(.54,.54); propChest(ctx,0,0,t,spent); ctx.restore(); }
/** A hunters' hay rack: a slatted V full of hay under a shingled gable on four posts, a salt trough below. */
function propEchoStone(ctx,t,x,y){ const oak=[104,78,56]; sumPropBake(ctx,'rack',290,230,x,y,g=>{ sumBank(g,262,16);
 for(const px of [-70,72])pBoard(g,px-4,-150,8,146,intShade(oak,.42),px,true,1.4); g.fillStyle='rgba(8,8,12,.55)';
  intPoly(g,[[-104,-136],[0,-190],[104,-136]]); g.fill(); // the far pair, dark under the roof
 const hay=()=>{ g.beginPath(); g.moveTo(-90,-132); g.quadraticCurveTo(-60,-160,-24,-152); g.quadraticCurveTo(10,-164,40,-152);
  g.quadraticCurveTo(72,-158,90,-132); g.lineTo(26,-40); g.lineTo(-26,-40); g.closePath(); };
 hay(); sumLit(g,-90,-150,60,-40,['#d6b76c','#93743a','#3a2c16'],.6); g.save(); hay(); g.clip(); // every stalk
 for(let i=0;i<300;i++){ const v=extHash(i*2.7),b=-164+extHash(i*4.1)*126,a=-94+extHash(i*1.9)*188,l=8+extHash(i)*14,
  r=(extHash(i*6.3)-.5)*2.6; g.strokeStyle=v>.6?'rgba(248,222,146,.75)':v>.3?'rgba(150,116,58,.8)':'rgba(40,28,12,.7)';
  g.lineWidth=.8+v; g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo(a+Math.cos(r)*l*.5,b+Math.sin(r)*l*.5+2,a+Math.cos(r)*l,
   b+Math.sin(r)*l); g.stroke(); }
 intFade(g,-94,-164,190,126,0,-164,0,-120,[[0,'rgba(6,6,10,.75)'],[1,'rgba(6,6,10,0)']]); g.restore();
 for(const [w,c,o] of /** @type {[number,string,number][]} */([[6.4,INT_INK,0],[3.8,'#5e4630',0],[1.2,'#a98a64',-1]])){ g.strokeStyle=c;
  g.lineWidth=w; g.lineCap='round'; g.beginPath(); // slats of the V
  for(let k=-84;k<=84;k+=21){ g.moveTo(k+o,-134); g.lineTo(k*.29+o,-38); } g.stroke(); }
 for(const [w,c] of /** @type {[number,string][]} */([[1.3,'#dcbf78'],[1,'#8a6c36']])){ g.strokeStyle=c; g.lineWidth=w; g.beginPath();
  for(let k=0;k<26;k++){ const a=-84+extHash(k*3.3+w)*168,b=-132+Math.abs(a)*-.02+extHash(k)*70*(1-Math.abs(a)/110);
  g.moveTo(a*.8,b); g.quadraticCurveTo(a*.8+4,b+5,a*.8+(extHash(k*7)-.5)*16,b+12); } g.stroke(); } // stalks hanging out
 pBoard(g,-98,-138,196,9,oak,4,false,1.8); pBoard(g,-32,-42,64,8,oak,6,false,1.6);
 for(const px of [-94,94]){ pBoard(g,px-6,-148,12,154,intShade(oak,1.05),px+3,true,1.8); g.save(); g.translate(px,-112);
  g.rotate(px<0?-.78:.78); pBoard(g,-4,-34,8,36,intShade(oak,.8),px,true,1.4); g.restore(); }
 intPoly(g,[[-62,-26],[62,-26],[52,-4],[-52,-4]]); intInk(g,intMix(oak,.7),1.8); pBoard(g,-66,-28,132,7,intShade(oak,1.1),12,false,1.5);
  // the trough
 sumRoof(g,oak);
 sumSnow(g,-60,60,-27,6,3); sumRimeEdge(g,-100,-126,-100,-14,9,8); sumFoot(g,-108,-80,8,12,2); sumFoot(g,80,108,8,12,5);
  sumFoot(g,-60,56,8,9,7); }); }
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
 g.beginPath(); g.moveTo(-9,-182); g.quadraticCurveTo(-9,-201,-3,-204); g.quadraticCurveTo(0,-206,3,-204);
  g.quadraticCurveTo(9,-201,9,-182); g.closePath();
 sumLit(g,-9,-206,9,-182,['#8c8474','#4c463c','#1c1a18'],.6); g.beginPath(); g.ellipse(-.4,-209,3.6,4.6,0,0,6.283);
  sumLit(g,-4,-213,4,-205,['#a89e8a','#38332c'],.6); // the saint inside, worn to a shadow
 intPoly(g,[[-37,-230],[-34,-238],[0,-266],[34,-238],[37,-230]]); sumLit(g,-37,-266,37,-230,['#8f97a6','#4d5461','#20242d'],.8);
  // a stone gable
 g.beginPath(); g.moveTo(-41,-234); g.quadraticCurveTo(-30,-252,-14,-262); g.quadraticCurveTo(0,-276,14,-263);
  g.quadraticCurveTo(32,-250,41,-234);
 g.quadraticCurveTo(34,-232,28,-239); g.quadraticCurveTo(10,-248,0,-256); g.quadraticCurveTo(-12,-247,-28,-239);
  g.quadraticCurveTo(-34,-231,-41,-234);
 g.closePath(); sumLit(g,-30,-272,34,-232,['#f8fafe','#c8d4e8','#8c9cbc'],0);
 sumBar(g,0,-258,0,-292,4); sumBar(g,-10,-282,10,-282,4); sumSnow(g,-6,6,-294,3,2);
 sumRimeEdge(g,-14,-170,-15,-40,8,5); sumRimeEdge(g,-26,-230,-26,-178,4,5); sumFoot(g,-44,42,8,13,5); });
 if(spent){ ctx.save(); ctx.globalCompositeOperation='screen'; const f=reducedMotion()?1:.85+.15*Math.sin(t*6);
  const g=ctx.createRadialGradient(x,y-196,1,x,y-196,60*f); g.addColorStop(0,'rgba(255,190,100,.85)');
  g.addColorStop(.25,'rgba(255,150,60,.3)'); g.addColorStop(1,'rgba(255,130,40,0)'); ctx.fillStyle=g; ctx.fillRect(x-60,y-256,120,120);
  ctx.restore(); ctx.fillStyle='#ffe2a0'; ctx.beginPath(); ctx.ellipse(x,y-190,2.4,5*f,0,0,6.283); ctx.fill(); } }

/* ---- rest and boss ---- */
/** The hermit's shelter: a horseshoe of drystone against the wind, every stone resting on the ones below, round a live fire. */
function propShelterFire(ctx,t,x,y){ sumPropBake(ctx,'shelter',300,170,x,y,g=>{ sumBank(g,284,22); const N=15,R=5;
 const P=(u,v)=>{ const a=Math.PI*(.97+u*1.06),e=Math.abs(u-.5)*2;
  return [Math.cos(a)*(120+v*-5),Math.sin(a)*15-2-v*(80-12*e+5*Math.sin(u*19))]; }; // u along the wall, v up it
 g.beginPath(); for(let i=0;i<=30;i++)g.lineTo(...pt2(P(i/30,0))); for(let i=30;i>=0;i--)g.lineTo(...pt2(P(i/30,1))); g.closePath();
  g.fillStyle='#0b0d13'; g.fill(); // the dark between the stones
 for(let r=0;r<R;r++)for(let i=-1;i<N;i++){ const o=r%2*.5,j=k=>(extHash(r*17+i*3.1+k)-.5)*.3,u0=clamp((i+o+j(1)*.6)/N,0,1),
  u1=clamp((i+1+o+j(4)*.6)/N,0,1); if(u1-u0<.018)continue;
  const v0=r/R+.008,v1=(r+1)/R-.012+j(7)*.05,q=[P(u0+.0025,v0),P(u1-.0025,v0),P(u1-.0025,v1),P(u0+.0025,v1)],pts=[];
  q.forEach((c,k)=>{ const n=q[(k+1)%4]; pts.push([c[0]*.86+n[0]*.14,c[1]*.86+n[1]*.14],[c[0]*.5+n[0]*.5,c[1]*.5+n[1]*.5],
   [c[0]*.14+n[0]*.86,c[1]*.14+n[1]*.86]); });
  const inner=1-Math.abs((u0+u1)/2-.5)*1.5,x0=Math.min(q[0][0],q[3][0]),y0=q[3][1],x1=Math.max(q[1][0],q[2][0]),y1=q[0][1],
   v=.62+.5*extHash(r*7+i*2.3);
  sumSmooth(g,pts); const f=g.createLinearGradient(x0,y0,x1,y1); f.addColorStop(0,intMix([164,172,188],v));
   f.addColorStop(.55,intMix([100,108,124],v)); f.addColorStop(1,intMix([44,50,62],v)); intInk(g,f,1.4);
  g.save(); g.clip(); campGrain(g,x0-3,y0-3,x1-x0+6,y1-y0+6,r*31+i,.4,.2); const h=(1-r/R)*inner*.75;
   if(h>.05){ intFade(g,x0-4,y0-4,x1-x0+8,y1-y0+8,0,y1,0,y0,[[0,`rgba(255,140,56,${h*.35})`],[1,`rgba(255,160,80,${h})`]]); } g.restore(); }
 for(let i=0;i<12;i++){ const a=P(i/12,1),b=P((i+1)/12,1),l=Math.min(a[0],b[0]),r=Math.max(a[0],b[0]);
  if(r-l<5){ sumSnow(g,l-7,r+7,Math.max(a[1],b[1])+1,8,i); continue; } g.beginPath(); g.moveTo(a[0]-2,a[1]+2); // snow along the coping
  g.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-9-extHash(i*3)*7,b[0]+2,b[1]+2); g.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+5,
   a[0]-2,a[1]+2); sumLit(g,0,a[1]-12,0,a[1]+4,['#f6f9fd','#aebdd6'],0); }
 sumFoot(g,-136,-98,8,18,3); sumFoot(g,98,136,8,18,6); const m=g.createRadialGradient(0,0,4,0,0,86);
  m.addColorStop(0,'rgba(255,150,66,.75)'); m.addColorStop(1,'rgba(255,130,50,0)'); // firelight on the trodden snow
 g.save(); g.scale(1,.24); g.fillStyle=m; g.fillRect(-90,-90,180,180); g.restore(); for(let i=0;i<9;
  i++)sumStone(g,Math.cos(i*.7+.1)*38,Math.sin(i*.7+.1)*9-1,8,5.4,i*3);
 for(let i=0;i<6;i++)mineLog(g,-30+i*10,-4,30-i*12,-14,6,[70,52,36]); });
 sumFire(ctx,t,x,y-8,.9); }
/** A point as a pair (for spreading into canvas calls). @returns {[number,number]} */
function pt2(p){ return [p[0],p[1]]; }
/** The summit cross, the goal of the climb: wrought iron on a stepped cairn, taller than the weather crosses, hung with what
 *  pilgrims left: a wreath, faded ribbons, a string of small bells. Nothing on it moves, so it is one picture. */
function propSummitCross(ctx,t,x,y){ sumPropBake(ctx,'peakcross',240,350,x,y,g=>{ sumBank(g,230,18);
 for(const [a,b,rx,ry,sd] of [[-34,-14,40,20,2],[36,-14,44,21,5],[0,-34,48,20,9],[-6,-56,32,16,13]])sumStone(g,a,b,rx,ry,sd);
 sumSnow(g,-34,26,-68,8,3); sumSnow(g,40,76,-30,7,6);
 sumBar(g,0,-62,0,-336,13); sumBar(g,-62,-262,62,-262,12);
 for(const [x0,y0,x1,y1] of [[-34,-262,0,-226],[34,-262,0,-226],[-34,-262,0,-298],[34,-262,0,-298]]){ // the braces, a lozenge
  g.strokeStyle='#22262e'; g.lineWidth=4; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke(); }
 for(const [a,b] of [[0,-340],[-66,-262],[66,-262]]){ g.beginPath(); g.arc(a,b,8,0,6.283); sumLit(g,a-8,b-8,a+8,b+8,SUM_IRON,.6); }
 for(let i=0;i<26;i++){ const a=i/26*6.283,r=19+3*extHash(i*2.7); g.strokeStyle=i%3?'#2c3a2c':'#46543c'; g.lineWidth=4; // the wreath
  g.beginPath(); g.moveTo(Math.cos(a)*r,-262+Math.sin(a)*r); g.lineTo(Math.cos(a+.5)*(r+5),-262+Math.sin(a+.5)*(r+5)); g.stroke(); }
 const ribbons=/** @type {[number,number,string][]} */([[-48,66,'#7c2f2c'],[-40,48,'#8d7f62'],[46,58,'#4c5f7c'],[54,40,'#7c2f2c']]);
 for(const [a,l,c] of ribbons){ // blown to the right
  g.strokeStyle=c; g.lineWidth=5; g.lineCap='round'; g.beginPath(); g.moveTo(a,-256);
  g.bezierCurveTo(a+4,-256+l*.4,a+16,-256+l*.5,a+12,-256+l); g.stroke(); }
 g.strokeStyle='#3a332a'; g.lineWidth=1.6; g.beginPath(); g.moveTo(-6,-196); g.quadraticCurveTo(4,-168,30,-160); g.stroke();
 for(const [a,b] of [[0,-184],[12,-172],[28,-160]]){ g.beginPath(); g.moveTo(a-5,b+10); g.quadraticCurveTo(a-4,b,a,b);
  g.quadraticCurveTo(a+4,b,a+5,b+10); g.closePath(); sumLit(g,a-5,b,a+5,b+10,['#d9b368','#6d5226'],.6); } // the bells
 sumRimeEdge(g,-7,-326,-7,-74,14,6); sumSnow(g,-68,-24,-269,5,5); sumSnow(g,24,68,-269,5,8); sumSnow(g,-9,9,-348,5,9);
 sumFoot(g,-74,80,8,13,4); }); }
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
 sumLit(g,-26,-300,28,4,['#6e655e','#38322e','#121010'],.6);
 g.save(); g.clip(); for(let i=0;i<150;i++){ const b=-290+extHash(i*2.3)*292,w=8+(b+290)*.065,a=(extHash(i*4.9)*2-1)*w,l=8+extHash(i)*20;
  // furrowed bark
  g.strokeStyle=i%3?'rgba(6,5,5,.6)':'rgba(196,186,176,.22)'; g.lineWidth=1+extHash(i*3)*1.8; g.beginPath(); g.moveTo(a,b);
   g.quadraticCurveTo(a+2,b+l*.5,a*1.06-1,b+l); g.stroke(); }
 g.restore();
 g.beginPath(); g.moveTo(-2,-262); g.lineTo(2,-244); g.lineTo(4,-180); g.lineTo(1,-120); g.lineTo(5,-60); g.lineTo(2,-40); // the scar
 g.lineTo(-1,-60); g.lineTo(-4,-120); g.lineTo(-1,-180); g.closePath(); g.fillStyle='#c9b898'; g.fill();
 g.strokeStyle='rgba(30,22,16,.7)'; g.lineWidth=1; g.stroke();
 g.beginPath(); g.moveTo(-24,4); g.quadraticCurveTo(-20,-14,-12,-20); g.lineTo(14,-20); g.quadraticCurveTo(22,-14,28,4);
 g.closePath(); sumLit(g,-24,-20,28,4,['#4a4440','#24201e']); // the root flare
 sumRimeEdge(g,-14,-240,-17,-10,16,6);
 g.strokeStyle='#8a2a24'; g.lineWidth=2.4; g.beginPath(); g.moveTo(-6,-72); g.quadraticCurveTo(-24,-62,-30,-44); // a rag tied on
 g.moveTo(-6,-74); g.quadraticCurveTo(-18,-60,-16,-40); g.stroke(); sumFoot(g,-46,50,9,18,3); }); }
