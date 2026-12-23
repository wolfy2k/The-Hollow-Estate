/* The Hollow Estate · js/scene-props-rooms.js
   Estate curio, rest and boss room props (grave, dining table, confessional, rubble, cot, Steward's keys). The art is baked once
   (campBake: brushwork and light come from paintFinish); only flames, the curtain, keys, mist and dust are drawn live.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- materials ---- */
/** Bake `draw` (origin = ground centre, box w wide, h tall) and put it on (x,y). */
function roomPropBake(ctx,key,w,h,x,y,draw){ const sp=campBake('room-'+key,w,h+24,g=>{ g.translate(w/2,h); draw(g); });
 ctx.drawImage(sp,x-w/2,y-h,sp.width/CAMP_PX,sp.height/CAMP_PX); }
/** A board of old oak from its corner (x,y): grain that bends round knots, a worn light edge, a dark joint. vert: grain runs down. */
function pWood(g,x,y,w,h,col,seed=1,vert=false){ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.fillStyle=intMix(col,.9);
 g.fillRect(x,y,w,h);
 const L1=vert?h:w,T=vert?w:h,P=(a,b)=>vert?[x+b,y+a]:[x+a,y+b],kn=extHash(seed*3.7)>.45?[L1*(.2+.6*extHash(seed)),
  T*(.3+.4*extHash(seed*2.1))]:null;
 for(let i=0,n=Math.max(4,T/1.7);i<n;i++){ const b=T*(i+.5*extHash(seed+i))/n,v=extHash(seed*1.3+i*2.7); g.beginPath();
  for(let k=0;k<=8;k++){ const a=L1*k/8; let bb=b+Math.sin(k*.9+seed+i*.15)*T*.03;
   if(kn){ const d=(a-kn[0])/(T*.8+6); bb+=(b<kn[1]?-1:1)*T*.13*Math.exp(-d*d); } const q=P(a,bb); if(k)g.lineTo(q[0],q[1]);
    else g.moveTo(q[0],q[1]); }
  g.strokeStyle=v>.6?`rgba(255,214,160,${.05+.14*(v-.6)})`:`rgba(8,4,1,${.14+.36*v})`; g.lineWidth=.5+v*1.1; g.stroke(); }
 if(kn){ const q=P(kn[0],kn[1]); g.fillStyle='rgba(12,6,2,.7)'; g.beginPath(); g.ellipse(q[0],q[1],vert?T*.09:T*.16,vert?T*.16:T*.09,0,0,
  6.283); g.fill(); }
 g.fillStyle='rgba(255,220,170,.2)'; if(vert)g.fillRect(x,y,1.3,h); else g.fillRect(x,y,w,1.3);
 g.fillStyle='rgba(0,0,0,.45)'; if(vert)g.fillRect(x+w-1.6,y,1.6,h); else g.fillRect(x,y+h-1.8,w,1.8); g.restore(); }
/** A post or board with a drawn edge round it. */
function pBoard(g,x,y,w,h,col,seed,vert=false,lw=1.6){ pWood(g,x,y,w,h,col,seed,vert); g.strokeStyle=INT_INK; g.lineWidth=lw;
 g.strokeRect(x,y,w,h); }
/** A dressed block lying on its face: lit top, front with chisel marks, dark flank; (x,y) = its foot, rot in radians. */
function pBlock(g,x,y,w,h,v,seed,rot=0){ const d=h*.34,j=i=>(extHash(seed+i*1.9)-.5)*h*.16,c=[108,118,136]; g.save(); g.translate(x,y);
 g.rotate(rot);
 const A=[-w/2+j(1),0],B=[w/2+j(2),0],C=[w/2+j(3),-h+j(4)],D=[-w/2+j(5),-h+j(6)],E=[C[0]+d*.8,C[1]-d],F=[D[0]+d*.8,D[1]-d*1.05],
  G=[B[0]+d*.8,-d*.7];
 intPoly(g,[B,G,E,C]); intInk(g,intMix(c,v*.42),1.4); intPoly(g,[D,C,E,F]); intInk(g,intMix(c,v*1.22),1.4);
 intPoly(g,[A,B,C,D]); const f=g.createLinearGradient(-w/2,-h,w/2,0); f.addColorStop(0,intMix(c,v)); f.addColorStop(1,intMix(c,v*.56));
  intInk(g,f,1.6);
 g.save(); intPoly(g,[A,B,C,D]); g.clip(); campGrain(g,-w/2-4,-h-4,w+8,h+8,seed*7,.34,.16); g.lineWidth=.9;
 for(let i=0;i<w*h/110;i++){ const px=-w/2+extHash(seed+i*2.3)*w,py=-h*extHash(seed+i*4.1);
  g.strokeStyle=i%2?'rgba(230,238,250,.13)':'rgba(4,6,10,.3)';
  g.beginPath(); g.moveTo(px,py); g.lineTo(px-3,py+5); g.stroke(); }
 if(extHash(seed*5.3)>.5){ g.strokeStyle='rgba(4,6,10,.75)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(-w*.1,-h); g.lineTo(w*.04,-h*.6);
  g.lineTo(-w*.06,-h*.3); g.stroke(); }
 g.restore(); g.strokeStyle='rgba(236,244,255,.34)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(D[0]+1,D[1]+1); g.lineTo(C[0]-1,C[1]+1);
  g.stroke(); g.restore(); }
/** A candle stump with runs of wax, foot at (x,y). */
function pCandle(g,x,y,w,h,seed=1){ const f=g.createLinearGradient(x-w/2,0,x+w/2,0); f.addColorStop(0,'#fff0cc');
 f.addColorStop(.5,'#d9c79a'); f.addColorStop(1,'#8a7750');
 g.beginPath(); g.moveTo(x-w/2,y); g.lineTo(x-w/2,y-h+2); g.quadraticCurveTo(x,y-h-2,x+w/2,y-h+1); g.lineTo(x+w/2,y); g.closePath();
  intInk(g,f,1);
 g.fillStyle='#f3e4bb'; for(let i=0;i<3;i++){ const px=x-w/2+w*(.15+.35*i),l=h*(.2+.45*extHash(seed+i*3.1)); g.beginPath();
  g.roundRect(px-1.2,y-h,2.4,l,1.2); g.fill(); }
 g.strokeStyle='#1a120a'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x+.6,y-h-3.4); g.stroke(); }
/** A live candle flame, its wick at (x,y): blue foot, orange body, white heart, a soft halo r wide. */
function pFlame(ctx,t,x,y,k=1,ph=0,r=44){ const f=flameFlicker(t,ph),sw=reducedMotion()?0:Math.sin(t*4.3+ph)*1.1*k; ctx.save();
 ctx.globalCompositeOperation='lighter';
 fxStamp(ctx,'255,158,66',x,y-5*k,r*f,.5); ctx.restore(); const h=13*k*f,w=3.1*k;
 const drop=(ww,hh,c)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(x,y+1.4*k); ctx.bezierCurveTo(x-ww*1.5,y,x-ww*.9,y-hh*.55,x+sw,
  y-hh); ctx.bezierCurveTo(x+ww*.9,y-hh*.55,x+ww*1.5,y,x,y+1.4*k); ctx.fill(); };
 drop(w,h,'rgba(255,146,44,.92)'); drop(w*.68,h*.78,'#ffd676'); drop(w*.36,h*.5,'#fffbe8'); }

/* ---- curios ---- */
/** Snowdrift grave: a leaning, frost-split stone, a drift blown over it, a frozen glove, a red grave lamp still burning. */
function propGrave(ctx,t,x,y){ roomPropBake(ctx,'grave',270,214,x,y,g=>{ g.save(); g.translate(-14,-8); g.rotate(-.055);
  const slab=(o=0)=>{ g.beginPath(); g.moveTo(-40+o,10); g.lineTo(-37+o,-120); g.quadraticCurveTo(-36+o,-134,-27+o,-137);
   g.bezierCurveTo(-24+o,-172,24-o,-172,27-o,-137);
   g.quadraticCurveTo(36-o,-134,37-o,-120); g.lineTo(40-o,10); g.closePath(); };
  g.save(); g.translate(9,-5); slab(); intInk(g,'#1c232e',2); g.restore(); slab(); const f=g.createLinearGradient(-40,-160,40,0);
   // thickness, then the face
  f.addColorStop(0,'#a3adbb'); f.addColorStop(.5,'#6d7889'); f.addColorStop(1,'#39424f'); intInk(g,f,2); g.save(); slab(); g.clip();
   campGrain(g,-44,-172,88,184,31,.4,.18);
  for(let i=0;i<22;i++){ g.fillStyle=i%3?'rgba(24,32,30,.2)':'rgba(150,158,120,.26)';
   sumBlob(g,-36+extHash(i*3.3)*72,-160+extHash(i*5.7)*150,3+extHash(i)*9,2+extHash(i*2)*6,i); g.fill(); } // lichen
  g.restore(); slab(7); g.strokeStyle='rgba(12,16,24,.75)'; g.lineWidth=2; g.stroke(); g.save(); g.translate(1.2,1.4); slab(7);
   g.strokeStyle='rgba(230,240,252,.3)'; g.lineWidth=1; g.stroke(); g.restore();
  for(const [o,c] of /** @type {[number,string][]} */([[1.2,'rgba(232,240,252,.35)'],[0,'rgba(10,14,20,.85)']])){ g.strokeStyle=c;
   g.lineCap='round'; g.lineWidth=4.4; g.beginPath(); // the cut cross and lines of a name
   g.moveTo(o,-148+o); g.lineTo(o,-104+o); g.moveTo(-13+o,-133+o); g.lineTo(13+o,-133+o); g.stroke(); g.lineWidth=1.8; g.beginPath();
   for(let r=0;r<4;r++)for(let k=0;k<6;k++){ if(extHash(r*7+k)<.22)continue; const a=-23+k*8; g.moveTo(a+o,-90+r*13+o);
    g.lineTo(a+(k%2?0:5)+o,-83+r*13+o); g.moveTo(a+o,-83+r*13+o); g.lineTo(a+4+o,-83+r*13+o); } g.stroke(); }
  g.strokeStyle='#080b10'; g.lineWidth=2.4; g.lineJoin='round'; g.beginPath(); g.moveTo(28,-142); g.lineTo(14,-112); g.lineTo(21,-92);
   g.lineTo(6,-62); g.lineTo(11,-40); g.stroke();
  g.strokeStyle='rgba(236,244,255,.4)'; g.lineWidth=1; g.beginPath(); g.moveTo(26,-141); g.lineTo(12,-112); g.lineTo(19,-92); g.stroke();
   g.restore();
  g.save(); g.translate(-14,-8); g.rotate(-.055); sumSnow(g,-26,25,-157,10,3); sumSnow(g,-40,-24,-132,5,8); sumSnow(g,25,40,-131,5,6);
   g.restore();
  g.save(); g.translate(-78,-30); g.rotate(-.16); g.beginPath(); g.moveTo(-9,16); g.lineTo(-8,-10); // the glove, upright like a raised hand
  for(const [a,b] of [[-9,-27],[-3,-34],[3,-32],[8,-24]]){ g.lineTo(a-2.6,-12); g.lineTo(a-2.4,b); g.quadraticCurveTo(a,b-4,a+2.4,b);
   g.lineTo(a+2.4,-12); }
  g.quadraticCurveTo(18,-20,17,-12); g.quadraticCurveTo(14,-2,9,2); g.lineTo(9,16); g.closePath();
   sumLit(g,-10,-34,14,14,['#7a5a40','#4a3424','#1e140d'],.8);
  g.strokeStyle='rgba(220,236,250,.6)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(-9,3); g.lineTo(9,4); g.stroke();
   sumRimeEdge(g,-9,-28,-9,10,10,4); g.restore();
  sumBank(g,244,40); g.save(); g.globalCompositeOperation='source-atop'; // the drift: a lit crest, blue hollows, wind ripples
  for(const [a,b,rx,ry,c,o] of /** @type {[number,number,number,number,string,number][]} */([[-30,-30,70,12,'255,255,255',.8],[46,-24,40,
   9,'250,252,255',.6],
   [70,-6,70,14,'84,104,148',.7],[-84,-4,50,9,'96,116,156',.55],[-6,-8,60,8,'120,140,178',.5],[-40,-16,40,6,'255,246,228',.6]]))oilDab(g,
    a,b,rx,ry,c,o);
  g.lineWidth=1.2; for(let i=0;i<14;i++){ const a=-104+i*15,b=-4-extHash(i)*22;
   g.strokeStyle=i%2?'rgba(255,255,255,.4)':'rgba(84,104,146,.35)';
   g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo(a+11,b-5,a+24,b+1); g.stroke(); } g.restore();
  g.beginPath(); g.roundRect(52,-56,22,32,4); const r=g.createLinearGradient(52,0,74,0); r.addColorStop(0,'#c8402e');
   r.addColorStop(.5,'#8a1c18'); r.addColorStop(1,'#3e0a0c'); intInk(g,r,1.8); // the red glass lamp
  intPoly(g,[[50,-56],[76,-56],[70,-66],[56,-66]]); intInk(g,'#7c6334',1.6); g.beginPath(); g.arc(63,-70,4,0,6.283);
   intInk(g,'#a8864a',1.4); g.fillStyle='rgba(255,220,200,.5)'; g.fillRect(55,-52,2.4,22); });
 ctx.save(); ctx.globalCompositeOperation='lighter'; const f=flameFlicker(t,.4); fxStamp(ctx,'255,96,48',x+63,y-40,56*f,.55);
  fxStamp(ctx,'255,214,140',x+63,y-39,12*f,.95); ctx.restore();
 propGroundMist(ctx,t,x,y,100,7); }
/** Dining table laid for twelve: a linen cloth in deep folds, pewter, goblets of dark wine, three branched candlesticks. */
const TABLE_WICKS=[[-74,-151],[-60,-158],[-46,-151],[-14,-157],[0,-164],[14,-157],[46,-151],[60,-158],[74,-151]];
function propTable(ctx,t,x,y){ roomPropBake(ctx,'table',280,190,x,y,g=>{ const oak=[92,62,38]; g.fillStyle='rgba(2,3,6,.6)';
 g.beginPath(); g.ellipse(4,2,122,9,0,0,6.283); g.fill();
  for(const a of [-84,84])pBoard(g,a-6,-70,12,58,intShade(oak,.5),a,true); pBoard(g,-84,-24,168,8,intShade(oak,.55),5);
  for(const a of [-100,100]){ pBoard(g,a-8,-80,16,80,oak,a+3,true); g.beginPath(); g.ellipse(a,-30,11,7,0,0,6.283);
   intInk(g,intMix(oak,.9),1.6); g.beginPath(); g.ellipse(a,-5,12,6,0,0,6.283); intInk(g,intMix(oak,.7),1.6); }
  const hem=a=>-52+6*Math.sin(a*.105)+4*Math.sin(a*.047+1); g.beginPath(); g.moveTo(-118,-104); for(let a=-120;a<=120;
   a+=4)g.lineTo(a,hem(a)+(Math.abs(a)>104?10:0)); g.lineTo(118,-104); g.closePath();
  const c=g.createLinearGradient(0,-106,0,-44); c.addColorStop(0,'#cfc3a4'); c.addColorStop(1,'#7f7662'); intInk(g,c,1.8); g.save();
   g.clip(); // folds: a dark valley and a light ridge each
  for(let i=0;i<19;i++){ const a=-116+i*12.8+extHash(i)*5,w=4+extHash(i*3.1)*5; let q=g.createLinearGradient(a-w,0,a+w,0);
   q.addColorStop(0,'rgba(40,32,26,0)'); q.addColorStop(.5,'rgba(34,27,24,.62)'); q.addColorStop(1,'rgba(40,32,26,0)');
   g.fillStyle=q; intPoly(g,[[a-w*.3,-104],[a+w*.3,-104],[a+w,-40],[a-w,-40]]); g.fill(); g.strokeStyle='rgba(255,250,230,.4)';
    g.lineWidth=1.4; g.beginPath(); g.moveTo(a+w*.6,-102); g.lineTo(a+w*1.5,-44); g.stroke(); }
  g.restore(); g.strokeStyle='rgba(250,242,214,.55)'; g.lineWidth=1.6; g.setLineDash([2,2.4]); g.beginPath(); for(let a=-118;a<=118;
   a+=4)g.lineTo(a,hem(a)-3+(Math.abs(a)>104?10:0)); g.stroke(); g.setLineDash([]);
  intPoly(g,[[-118,-104],[-104,-120],[104,-120],[118,-104]]); const tp=g.createLinearGradient(-110,-120,110,-104);
   tp.addColorStop(0,'#fbf0d2'); tp.addColorStop(.6,'#d8cba8'); tp.addColorStop(1,'#968b70'); intInk(g,tp,1.6); // the top
  for(let i=0;i<6;i++){ const a=-90+i*36; g.fillStyle='rgba(40,30,24,.35)'; g.beginPath(); g.ellipse(a+2,-106.4,13,3.6,0,0,6.283);
   g.fill(); g.beginPath(); g.ellipse(a,-108,12.5,3.4,0,0,6.283); // plates
   const p=g.createLinearGradient(a-12,0,a+12,0); p.addColorStop(0,'#e3e8ef'); p.addColorStop(1,'#68727f'); intInk(g,p,1.1);
    g.beginPath(); g.ellipse(a,-108.4,7,1.7,0,0,6.283); g.fillStyle='rgba(60,68,80,.6)'; g.fill();
   const w=a+17; g.strokeStyle='#8d97a6'; g.lineWidth=1.8; g.beginPath(); g.moveTo(w,-109); g.lineTo(w,-117); g.stroke(); g.beginPath();
    g.moveTo(w-5,-127); g.quadraticCurveTo(w-5,-117,w,-116); g.quadraticCurveTo(w+5,-117,w+5,-127); g.closePath(); // goblets
   intInk(g,'#7e8896',1); g.beginPath(); g.ellipse(w,-127,5,1.5,0,0,6.283); intInk(g,'#4c0a14',.8); g.fillStyle='rgba(255,255,255,.7)';
    g.fillRect(w-3.4,-125,1.1,6); }
  for(const [a,b] of [[-60,0],[0,-6],[60,0]]){ g.lineCap='round'; for(const [lw,cl] of /** @type {[number,string][]} */([[6,INT_INK],
   [3.6,'#a88242'],[1.2,'#f0d592']])){ g.strokeStyle=cl; g.lineWidth=lw; const o=lw<2?-.9:0; g.beginPath();
    g.moveTo(a+o,-112+b*.4); g.lineTo(a+o,-140+b); g.moveTo(a-14+o,-136+b); g.quadraticCurveTo(a-13+o,-124+b,a+o,-124+b);
     g.quadraticCurveTo(a+13+o,-124+b,a+14+o,-136+b); g.stroke(); }
   g.beginPath(); g.ellipse(a,-112+b*.4,10,3.4,0,0,6.283); intInk(g,'#8a6832',1.4); for(const [o,h] of [[-14,-137],[0,-141],[14,-137]]){
    g.beginPath(); g.ellipse(a+o,h+b,4.6,1.7,0,0,6.283); intInk(g,'#c79c52',1); pCandle(g,a+o,h+b,4.6,o?11:14,a+o); } } });
 TABLE_WICKS.forEach(([a,b],i)=>pFlame(ctx,t,x+a,y+b,.62,i*1.7,i%3===1?40:24)); }
/** An rgb triple scaled (for materials that take a triple). */
function intShade(c,v){ return c.map(q=>q*v); }
/** Confessional: carved oak in three bays under a gothic gable, pierced screens left and right, a heavy curtain that breathes. */
function propConfessional(ctx,t,x,y){ const oak=[88,58,34];
 roomPropBake(ctx,'confessional',230,312,x,y,g=>{ g.fillStyle='rgba(2,3,6,.6)'; g.beginPath(); g.ellipse(4,2,104,9,0,0,6.283); g.fill();
  pBoard(g,-90,-222,180,222,intShade(oak,.8),4,true,2.2); g.fillStyle='#050406'; g.fillRect(-32,-208,64,206); // the dark inside
  for(const s of [-1,1]){ const cx=s*61,pan=(yy,h)=>{ g.fillStyle='rgba(6,3,1,.7)'; g.fillRect(cx-19,yy,38,h);
   pWood(g,cx-16,yy+3,32,h-6,intShade(oak,.72),cx+yy,true); g.strokeStyle='rgba(236,190,120,.3)'; g.lineWidth=1.2;
   g.strokeRect(cx-16,yy+3,32,h-6); };
   pan(-72,64); doorArch(g,cx,17,-200,-84); intInk(g,'#0a0709',2); g.save(); g.clip(); g.strokeStyle='#7c5a30'; g.lineWidth=2.6;
    g.beginPath(); // a pierced screen
   for(let k=-9;k<20;k++){ g.moveTo(cx-20+k*8,-84); g.lineTo(cx-90+k*8,-204); g.moveTo(cx-20-k*8+36,-84); g.lineTo(cx+50-k*8+36,-204);
    } g.stroke(); g.strokeStyle='rgba(240,200,130,.35)'; g.lineWidth=.8; g.stroke(); g.restore();
   doorArch(g,cx,18,-202,-83); g.strokeStyle=INT_INK; g.lineWidth=5; g.stroke(); g.strokeStyle='#8e6a38'; g.lineWidth=2.6; g.stroke();
    g.fillStyle='#8e6a38'; g.fillRect(cx-20,-84,40,5); }
  for(const a of [-92,-40,32,84]){ pBoard(g,a,-226,8,226,intShade(oak,1.15),a,true,1.6); for(const yy of [-222,-76,-10]){ g.beginPath();
   g.ellipse(a+4,yy,6.6,4.4,0,0,6.283); intInk(g,intMix(oak,1.2),1.3); } } // pillars
  pBoard(g,-100,-12,200,12,intShade(oak,.95),8,false,2); pBoard(g,-104,-238,208,14,intShade(oak,1.1),9,false,2);
  intPoly(g,[[-104,-238],[0,-296],[104,-238]]); intInk(g,intMix(oak,.62),2.4); g.save(); g.clip();
   campGrain(g,-104,-296,208,60,12,.4,.12); g.restore();
  for(const [lw,c] of /** @type {[number,string][]} */([[9,INT_INK],[6,'#7a5a30'],[1.6,'#d9b36a']])){ g.strokeStyle=c; g.lineWidth=lw;
   g.lineJoin='round'; g.beginPath(); g.moveTo(-104,-238); g.lineTo(0,-296); g.lineTo(104,-238); g.stroke(); }
  g.strokeStyle='#b08a48'; g.lineWidth=2.6; g.beginPath(); g.arc(0,-257,13,0,6.283); for(let i=0;i<4;i++){ const q=i*1.571+.785;
   g.moveTo(Math.cos(q)*6+5,-257+Math.sin(q)*6); g.arc(Math.cos(q)*6,-257+Math.sin(q)*6,5,0,6.283); } g.stroke(); // quatrefoil
  for(let i=1;i<6;i++)for(const s of [-1,1]){ const a=s*i*17,b=-296+i*9.6; g.beginPath(); g.ellipse(a,b-5,3.4,5,s*.5,0,6.283);
   intInk(g,'#8a6834',1.2); } // crockets
  for(const [lw,c] of /** @type {[number,string][]} */([[8,INT_INK],[4.6,'#c69a4e'],[1.3,'#ffe6a6']])){ g.strokeStyle=c; g.lineWidth=lw;
   g.lineCap='round'; g.beginPath(); g.moveTo(0,-296); g.lineTo(0,-308); g.moveTo(-7,-303); g.lineTo(7,-303); g.stroke(); }
  g.strokeStyle='#c69a4e'; g.lineWidth=3; g.beginPath(); g.moveTo(-34,-206); g.lineTo(34,-206); g.stroke(); });
 const cur=campBake('room-curtain',84,212,g=>{ g.translate(42,2); g.beginPath(); g.moveTo(-31,0); for(let i=0;i<=12;
  i++)g.lineTo(-31+i*5.2+(i%2?1:-1),200+(i%2?4:-1)); g.lineTo(31,0); g.closePath(); intInk(g,'#54121f',1.6); g.save(); g.clip();
  for(let i=0;i<7;i++){ const a=-31+i*9.4,q=g.createLinearGradient(a,0,a+9.4,0); q.addColorStop(0,'rgba(8,0,3,.75)');
   q.addColorStop(.4,'rgba(190,52,66,.42)'); q.addColorStop(.62,'rgba(120,24,38,.2)'); q.addColorStop(1,'rgba(8,0,3,.75)');
   g.fillStyle=q; g.fillRect(a,0,9.5,206); }
  g.fillStyle='rgba(4,0,2,.5)'; g.fillRect(-32,0,64,8); g.fillStyle='#8e6a34'; g.fillRect(-34,190,70,3);
   campGrain(g,-32,0,64,204,9,.3,.1); g.restore(); for(let i=0;i<7;i++){ g.beginPath(); g.arc(-28+i*9.3,1,2.6,0,6.283);
   intInk(g,'#b98f48',1); } });
 const sw=reducedMotion()?0:Math.sin(t*1.6)*.022,br=reducedMotion()?1:1+Math.sin(t*.9)*.02; ctx.save(); ctx.translate(x,y-206);
  ctx.transform(br,0,sw,1,0,0); // it breathes, slowly, in and out
 ctx.drawImage(cur,-42,-2,84,212); ctx.restore(); }
/** Rubble-choked doorway: dressed blocks, a voussoir or two and broken beams, tumbled where the lintel gave way. */
function propRubble(ctx,t,x,y){ roomPropBake(ctx,'rubble',290,176,x,y,g=>{ g.fillStyle='rgba(2,3,6,.6)'; g.beginPath();
 g.ellipse(4,2,126,10,0,0,6.283); g.fill();
  const beam=(a,b,l,w,r,s)=>{ g.save(); g.translate(a,b); g.rotate(r); pBoard(g,0,-w/2,l,w,[86,60,38],s,false,2);
   intPoly(g,[[l-1,-w/2],[l+12,-w*.3],[l+3,-w*.1],[l+16,w*.12],[l+4,w*.25],[l+9,w/2],[l-1,w/2]]); intInk(g,'#8a6440',1.6); g.restore(); };
  beam(-66,-20,150,15,-.62,7); beam(62,-18,118,12,-2.3,11);
  const B=/** @type {number[][]} */([[-6,-84,44,26,.8,1,-.16],[-34,-58,46,28,.74,2,.1],[22,-60,48,30,.9,3,-.08],[62,-46,34,24,.66,4,.3],
   [-66,-34,40,26,.78,5,-.22],[-14,-32,54,32,.96,6,.04],[40,-28,48,30,.8,7,-.12],
   [84,-12,38,26,.7,8,.2],[-92,-6,42,26,.86,9,.08],[-44,-2,52,32,1.04,10,-.05],[12,0,56,34,.9,11,.03],[64,2,46,28,1,12,-.1],[104,5,26,17,
    .84,13,.25],[-114,5,24,15,.9,14,-.2]]);
  B.forEach(([a,b,w,h,v,s,r])=>pBlock(g,a,b,w,h,v,s,r)); for(let i=0;i<34;i++){ const a=-124+extHash(i*3.9)*250;
   sumStone(g,a,4+extHash(i)*7,2+extHash(i*2.2)*6,1.6+extHash(i*5)*3.4,i); }
  beam(-120,-4,74,10,.09,17); sumSnow(g,-30,20,-112,9,2); sumSnow(g,-62,-34,-88,6,4); sumSnow(g,24,66,-92,7,7);
   sumSnow(g,-108,-74,-34,5,9); sumSnow(g,66,102,-40,5,5); });
 propDust(ctx,t,x,y-40,90,110,3); }

/* ---- rest and boss ---- */
/** Servants' rest: a carved cot with a hollowed pillow and a heavy wool blanket, boots below, a crate with a candle beside it. */
function propRest(ctx,t,x,y){ roomPropBake(ctx,'cot',310,150,x-(-14),y,g=>{ g.translate(-14,0); const oak=[96,66,42];
 g.fillStyle='rgba(2,3,6,.6)'; g.beginPath(); g.ellipse(14,2,134,9,0,0,6.283); g.fill();
  g.fillStyle='rgba(2,2,4,.62)'; g.fillRect(-92,-46,184,44); for(const a of [-52,-36]){ g.beginPath(); g.moveTo(a-6,0);
   g.lineTo(a-6,-20); g.lineTo(a+3,-20); g.lineTo(a+4,-8); g.quadraticCurveTo(a+15,-6,a+15,0); g.closePath();
   sumLit(g,a-6,-20,a+14,0,['#5e4632','#2c1e14'],.8); } // boots
  pBoard(g,-108,-112,15,112,oak,2,true,2); pBoard(g,92,-86,14,86,oak,5,true,2);
   for(const [a,b] of [[-100,-116],[99,-90]]){ g.beginPath(); g.arc(a,b,8,0,6.283); intInk(g,intMix(oak,1.15),1.8); }
  g.beginPath(); g.moveTo(-93,-60); g.lineTo(-93,-98); g.quadraticCurveTo(-90,-108,-82,-96); g.lineTo(-82,-60); g.closePath();
   intInk(g,intMix(oak,.6),1.4);
  g.beginPath(); g.moveTo(-93,-54); g.lineTo(-93,-76); g.quadraticCurveTo(0,-84,92,-75); g.lineTo(92,-54); g.closePath();
   sumLit(g,-93,-80,60,-50,['#d8cba8','#a59876','#5d543f'],.8); // straw mattress in ticking
  g.save(); g.clip(); g.strokeStyle='rgba(70,84,116,.5)'; g.lineWidth=2; g.beginPath(); for(let a=-88;a<92;a+=9){ g.moveTo(a,-84);
   g.lineTo(a+2,-50); } g.stroke(); g.restore();
  g.beginPath(); g.moveTo(-90,-78); g.bezierCurveTo(-96,-98,-78,-100,-64,-95); g.quadraticCurveTo(-58,-92,-52,-96);
   g.bezierCurveTo(-36,-102,-32,-86,-37,-77); g.quadraticCurveTo(-62,-72,-90,-78); g.closePath();
   sumLit(g,-90,-100,-36,-74,['#fdf4dc','#d3c5a0','#83785e'],.8); // pillow
  g.strokeStyle='rgba(80,68,48,.5)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(-74,-93); g.quadraticCurveTo(-62,-84,-50,-93);
   g.moveTo(-68,-88); g.quadraticCurveTo(-62,-80,-66,-76); g.stroke();
  const bl=()=>{ g.beginPath(); g.moveTo(-42,-79); g.quadraticCurveTo(-30,-94,-8,-92); g.quadraticCurveTo(30,-98,58,-90);
   g.quadraticCurveTo(84,-88,91,-78); g.lineTo(92,-40); g.quadraticCurveTo(70,-30,52,-39); g.quadraticCurveTo(30,-26,8,-38);
   g.quadraticCurveTo(-14,-27,-34,-40); g.closePath(); };
  bl(); const q=g.createLinearGradient(-20,-96,40,-28); q.addColorStop(0,'#5e7ba6'); q.addColorStop(.5,'#334b70');
   q.addColorStop(1,'#141f33'); intInk(g,q,2); g.save(); bl(); g.clip(); campGrain(g,-44,-98,138,72,3,.36,.16); // the wool blanket
  g.strokeStyle='rgba(196,72,58,.55)'; g.lineWidth=5; g.beginPath(); g.moveTo(-40,-52); g.quadraticCurveTo(20,-44,94,-54); g.stroke();
   g.strokeStyle='rgba(226,206,150,.5)'; g.lineWidth=1.8; g.beginPath(); g.moveTo(-40,-60); g.quadraticCurveTo(20,-52,94,-62); g.stroke();
  for(let i=0;i<8;i++){ const a=-34+i*16; g.strokeStyle='rgba(4,8,18,.55)'; g.lineWidth=3.4; g.beginPath(); g.moveTo(a+6,-90);
   g.quadraticCurveTo(a-5,-64,a+3,-34); g.stroke(); g.strokeStyle='rgba(180,206,240,.2)'; g.lineWidth=2; g.beginPath();
   g.moveTo(a+11,-88); g.quadraticCurveTo(a,-64,a+8,-36); g.stroke(); } g.restore();
  pBoard(g,-94,-56,187,12,oak,9,false,2); pBoard(g,112,-60,40,60,intShade(oak,.8),13,true,2);
   for(const b of [-58,-34,-10])pBoard(g,109,b,46,9,intShade(oak,1),b+90,false,1.6); // side rail, crate
  g.beginPath(); g.rect(134,-67,16,8); intInk(g,'#7a2c2a',1.4); g.beginPath(); g.ellipse(124,-60,10,3,0,0,6.283);
   intInk(g,'#8f9aa8',1.4); pCandle(g,124,-61,7,26,4); });
 pFlame(ctx,t,x+124,y-90,1,2.2,92); }
/** The jailer's / Steward's keys on a standing rack: each swings a little on its hook. */
function propBoss(ctx,t,x,y){ const top=-176; roomPropBake(ctx,'keyrack',270,200,x,y,g=>{ const oak=[94,62,40];
 g.fillStyle='rgba(2,3,6,.6)'; g.beginPath(); g.ellipse(4,4,120,9,0,0,6.283); g.fill();
  for(const s of [-1,1]){ g.save(); g.translate(s*90,0); g.rotate(s*-.022); pBoard(g,-8,-190,16,192,oak,s+3,true,2); g.beginPath();
   g.arc(0,-194,9,0,6.283); intInk(g,intMix(oak,1.1),2); g.restore();
   g.save(); g.translate(s*90,-34); g.rotate(s*.5); pBoard(g,-6,0,12,42,intShade(oak,.8),s+5,true,1.8); g.rotate(s*-1);
    pBoard(g,-6,0,12,42,intShade(oak,.9),s+7,true,1.8); g.restore(); }
  pBoard(g,-108,top-9,216,18,oak,8,false,2.2); pBoard(g,-90,-58,180,11,intShade(oak,.75),14,false,2);
  g.fillStyle='#c79c52'; g.font='700 9px Cinzel,serif'; g.textAlign='center'; for(let i=0;i<5;i++){ const a=-70+i*35; g.beginPath();
   g.arc(a,top,5,0,6.283); intInk(g,'#4a525e',1.4); g.strokeStyle='#aeb8c6'; g.lineWidth=2.4; g.beginPath(); g.arc(a,top+9,4,-1.2,2.6);
   g.stroke(); } });
 for(let i=0;i<5;i++){ const k=campBake('room-key'+i,44,92,g=>{ g.translate(22,8); keyArt(g,i); }); ctx.save();
  ctx.translate(x-70+i*35,y+top+9);
  ctx.rotate(reducedMotion()?0:Math.sin(t*1.3+i*1.7)*.05); ctx.drawImage(k,-22,-6,44,92); ctx.restore(); } }
/** One old key hanging by its bow: brass or iron, each with its own bow and bit. */
function keyArt(g,i){ const brass=i%3!==1,c=brass?['#f4d794','#b08740','#4e3714']:['#c3ccd8','#6d7785','#262c35'],
 f=g.createLinearGradient(-12,0,12,0); c.forEach((q,k)=>f.addColorStop(k/2,q));
 const draw=(lw,st)=>{ g.strokeStyle=st; g.lineWidth=lw; g.lineJoin='round'; g.lineCap='round'; g.beginPath();
  if(i%2){ for(const [a,b] of [[-7,14],[7,14],[0,4]]){ g.moveTo(a+6,b); g.arc(a,b,6,0,6.283); } } else{ g.moveTo(11,12);
   g.ellipse(0,12,11,12,0,0,6.283); g.moveTo(-5,12); g.lineTo(5,12); }
  g.moveTo(0,24); g.lineTo(0,72); g.moveTo(-4,28); g.lineTo(4,28); g.moveTo(-3.4,33); g.lineTo(3.4,33); g.stroke(); };
 const bit=()=>{ g.beginPath(); g.rect(1,54,13,18); g.rect(6,59,8,2.6); g.rect(6,66,8,2.6); };
 draw(8,INT_INK); bit(); g.lineWidth=3; g.stroke(); draw(4.6,/** @type {any} */(f)); g.beginPath(); g.rect(1,54,13,5);
  g.rect(1,61.5,13,4.4); g.rect(1,68.4,13,3.6); g.rect(1,54,5,18); g.fillStyle=f; g.fill();
 g.save(); g.translate(-1.1,-.6); draw(1,brass?'rgba(255,244,206,.75)':'rgba(240,246,255,.6)'); g.restore(); }
