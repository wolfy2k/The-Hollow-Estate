/* The Hollow Estate · js/scene-props-mine.js
   Room objects of the Drowned Mine: the six curios, the miners' brazier (rest) and the shift bell (boss chamber).
   Each is baked once (campBake) and stands on its ground point (x,y); flames, drips and swings are drawn live on top.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Bake `draw` (origin = ground centre, box w wide, h tall) and put it on (x,y). */
function minePropBake(ctx,key,w,h,x,y,draw){ const sp=campBake('mine-'+key,w,h+20,g=>{ g.translate(w/2,h); draw(g); });
 ctx.drawImage(sp,x-w/2,y-h,sp.width/CAMP_PX,sp.height/CAMP_PX); }
/** The halo of a live flame at (x,y); how high it burns now. */
function minePropGlow(ctx,t,x,y,k,ph,r=70){ const f=flameFlicker(t,ph),R0=r*k*f; ctx.save(); ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y,1,x,y,R0); g.addColorStop(0,'rgba(255,196,104,.75)'); g.addColorStop(.35,'rgba(255,150,60,.22)');
 g.addColorStop(1,'rgba(255,130,40,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,R0,0,6.283); ctx.fill(); ctx.restore(); return f; }
/** A small live flame in it. */
function minePropFlame(ctx,t,x,y,k,ph,r=70){ const f=minePropGlow(ctx,t,x,y,k,ph,r); ctx.fillStyle='#ffe9b0'; ctx.beginPath();
 ctx.ellipse(x+(reducedMotion()?0:Math.sin(t*5+ph)*.7),y,2.7*k,6.4*k*f,0,0,6.283); ctx.fill(); }

/* ---- curios ---- */
/** Ore cart on its side across the rails, its load spilled. */
function propOreCart(ctx,t,x,y,spent){ minePropBake(ctx,spent?'cart1':'cart',260,170,x,y,g=>{
  for(let i=0;i<26;i++){ const v=extHash(i*3.7),px=-104+v*150,b=9+extHash(i*5.1)*15,py=-extHash(i*8.9)*(34-Math.abs(px+30)*.22);
   intPoly(g,[[px-b,py+4],[px-b*.5,py-b*.8],[px+b*.6,py-b*.7],[px+b,py+4]]);
    intInk(g,v>.72&&!spent?'#b5d2de':intMix([80,86,98],.6+v*.6),1.7); }
  g.save(); g.translate(46,-46); g.rotate(-1.12); g.scale(1.16,1.16); g.translate(0,40); mineCartBody(g,4); g.restore();
  mineLog(g,-116,2,-34,-9,11); if(!spent)mineCrystals(g,-58,-16,36,-1.8,5,'170,222,230',3); });
 if(!spent)propDust(ctx,t,x-20,y-20,120,80,5); }
/** Saint Barbara in a timber-framed niche, with a dry lamp (lit once it has been fed). */
function propBarbara(ctx,t,x,y,spent){ minePropBake(ctx,'barbara',190,232,x,y,g=>{ intPoly(g,[[-66,4],[-58,-40],[58,-40],[66,4]]);
 intInk(g,'#6b6257',2.4);
  for(let i=0;i<4;i++)intBox(g,-45+i*30,-40+extHash(i)*2,29,42,[112,102,90],1.5); doorArch(g,0,46,-212,-40); intInk(g,'#0d0f14',2.4);
  const h=g.createRadialGradient(0,-120,4,0,-120,74); h.addColorStop(0,'rgba(255,206,130,.36)'); h.addColorStop(1,'rgba(255,170,80,0)');
   g.fillStyle=h; g.fillRect(-46,-200,92,160);
  mineSaint(g,-4,-42,134); doorArch(g,0,52,-218,-40); g.strokeStyle=INT_INK; g.lineWidth=13; g.stroke(); g.strokeStyle='#8a7d6c';
   g.lineWidth=8.6; g.stroke();
  g.strokeStyle='rgba(255,236,206,.25)'; g.lineWidth=1.4; g.stroke(); g.beginPath(); g.rect(-70,-46,140,10); intInk(g,'#9a8c78',2);
  g.beginPath(); g.ellipse(34,-50,11,5,0,0,6.283); intInk(g,'#a8803f',1.8); });
 minePropFlame(ctx,t,x-38,y-58,.7,1.2,46); if(spent)minePropFlame(ctx,t,x+34,y-60,1.1,3.1,96); }
/** Canary cage on a pole: it swings, and the bird hops. */
function propCanary(ctx,t,x,y,spent){ minePropBake(ctx,'cagepole',170,226,x,y,g=>{ mineLog(g,-40,4,-34,-214,11);
 mineLog(g,-40,-206,36,-200,9); mineLog(g,-38,-150,0,-202,7);
  intPoly(g,[[-70,6],[-60,-8],[-18,-8],[-8,6]]); intInk(g,'#5d646f',2); });
 const rm=reducedMotion(); ctx.save(); ctx.translate(x+30,y-198); ctx.rotate(rm?0:Math.sin(t*1.2)*.07); ctx.strokeStyle='#0c0e12';
  ctx.lineWidth=2.4; const ink=inkHas('canarycage'); if(!ink){ ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,26); ctx.stroke(); }
 const hop=rm?0:Math.max(0,Math.sin(t*2.3))*Math.max(0,Math.sin(t*.7))*9,bx=rm?4:Math.sin(t*.9)*8; ctx.save();
  ctx.translate(bx,86-hop+(spent?14:0)); if(spent)ctx.rotate(2.9); // a song that has ended
 ctx.beginPath(); ctx.ellipse(0,0,10,8,-.35,0,6.283); intInk(ctx,'#f0c63c',1.6); ctx.beginPath(); ctx.arc(8,-8,6,0,6.283);
  intInk(ctx,'#f7d75a',1.6);
 intPoly(ctx,[[13,-9],[19,-7],[13,-5]]); intInk(ctx,'#e08a2e',1); intPoly(ctx,[[-8,2],[-22,8],[-10,7]]); intInk(ctx,'#c99a25',1.2);
  ctx.fillStyle='#14100a'; ctx.beginPath(); ctx.arc(9.5,-9,1.4,0,6.283); ctx.fill(); ctx.restore();
 if(ink){ inkPut(ctx,'canarycage',-46,-4); ctx.restore(); return; }
 for(const [lw,c] of [[4.6,'#0a0c10'],[2.2,'#c79a4c']]){ ctx.strokeStyle=String(c); ctx.lineWidth=Number(lw); ctx.beginPath();
  for(const a of [-34,-20,-7,7,20,34]){ ctx.moveTo(a,102); ctx.lineTo(a,56); ctx.quadraticCurveTo(a*.9,32,0,26); }
  ctx.moveTo(-34,66); ctx.lineTo(34,66); ctx.moveTo(-36,102); ctx.lineTo(36,102); ctx.stroke(); }
 ctx.beginPath(); ctx.rect(-38,101,76,8); intInk(ctx,'#8f6b30',2); ctx.restore(); }
/** Padlocked winch over a square of black water; the rope twitches. */
function propWinch(ctx,t,x,y,spent){ minePropBake(ctx,spent?'winch1':'winch',250,196,x,y,g=>{
 intPoly(g,[[-98,8],[-76,-20],[76,-20],[98,8]]); intInk(g,'#04070b',2.4);
  const w=g.createLinearGradient(0,-18,0,8); w.addColorStop(0,'rgba(50,110,122,.15)'); w.addColorStop(1,'rgba(90,170,180,.4)');
   intPoly(g,[[-88,5],[-70,-16],[70,-16],[88,5]]); g.fillStyle=w; g.fill();
  for(const s of [-1,1]){ mineLog(g,s*94,10,s*58,-168,12); mineLog(g,s*70,-18,s*62,-150,8,[74,54,38]); } mineLog(g,-112,10,112,10,13);
   mineLog(g,-72,-162,72,-162,10);
  mineLog(g,-60,-124,60,-124,26,[112,82,56]); g.strokeStyle='#b59a6a'; g.lineWidth=3; g.beginPath(); for(let i=0;i<9;
   i++){ g.moveTo(-28+i*7,-137); g.lineTo(-25+i*7,-111); } g.stroke();
  g.strokeStyle=INT_INK; g.lineWidth=9; g.beginPath(); g.moveTo(60,-124); g.lineTo(92,-124); g.lineTo(92,-92); g.lineTo(112,-92);
   g.stroke(); g.strokeStyle='#78828f'; g.lineWidth=5; g.stroke();
  g.beginPath(); g.arc(-66,-124,17,0,6.283); intInk(g,'#4a525e',2.2); if(!spent){ g.beginPath(); g.rect(-76,-106,20,18);
   intInk(g,'#a8803f',2); g.strokeStyle='#8d97a6'; g.lineWidth=3; g.beginPath(); g.arc(-66,-106,7,Math.PI,0); g.stroke(); }
  if(spent){ intPoly(g,[[-30,-28],[30,-28],[23,10],[-23,10]]); intInk(g,'#5a4a3e',2.2); for(let i=0;i<7;i++){ g.beginPath();
   g.arc(-22+i*7.4,-31-extHash(i)*7,7,0,6.283); intInk(g,i%2?'#b5d2de':'#6d7684',1.4); } } });
 const tw=reducedMotion()||spent?0:Math.sin(t*17)*Math.max(0,Math.sin(t*.8)-.75)*7; ctx.strokeStyle='#0b0d11'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(x,y-112); ctx.quadraticCurveTo(x+tw,y-60,x,y-(spent?28:6)); ctx.stroke();
 ctx.strokeStyle='#b59a6a'; ctx.lineWidth=2.6; ctx.stroke(); if(spent||reducedMotion())return;
 for(const o of [0,.5]){ const f=(t*.4+o)%1; ctx.strokeStyle=`rgba(170,225,235,${(1-f)*.6})`; ctx.lineWidth=1.3; ctx.beginPath();
  ctx.ellipse(x,y-6,4+f*46,1+f*8,0,0,6.283); ctx.stroke(); } }
/** Powder kegs under a tarpaulin with a cut fuse. */
function propPowder(ctx,t,x,y,spent){ const keg=(g,cx,by,k)=>{ g.save(); g.translate(cx,by); g.scale(k,k); g.beginPath();
 g.moveTo(-24,0); g.quadraticCurveTo(-34,-32,-24,-64); g.lineTo(24,-64); g.quadraticCurveTo(34,-32,24,0); g.closePath();
   const f=g.createLinearGradient(-30,0,30,0); f.addColorStop(0,'#8a6240'); f.addColorStop(.45,'#5e4129'); f.addColorStop(1,'#2c1d12');
    intInk(g,f,2.2); g.strokeStyle='rgba(8,5,3,.55)'; g.lineWidth=1.2; g.beginPath(); for(const a of [-12,0,12]){ g.moveTo(a,-63);
    g.quadraticCurveTo(a*1.35,-32,a,-1); } g.stroke();
   for(const yy of [-56,-38,-20,-6]){ g.strokeStyle=INT_INK; g.lineWidth=6; g.beginPath(); g.moveTo(-29,yy); g.lineTo(29,yy); g.stroke();
    g.strokeStyle='#59636f'; g.lineWidth=3.2; g.stroke(); } g.beginPath(); g.ellipse(0,-64,24,6,0,0,6.283); intInk(g,'#7a5738',2);
    g.restore(); };
 minePropBake(ctx,spent?'powder1':'powder',250,170,x,y,g=>{ if(spent){ for(let i=0;i<22;
  i++){ const v=extHash(i*2.9),px=(extHash(i*5.3)-.5)*190,b=10+v*18,py=-Math.max(0,40-Math.abs(px)*.4)*extHash(i*7.7);
  intPoly(g,[[px-b,py+5],[px-b*.5,py-b],[px+b*.6,py-b*.8],[px+b,py+5]]); intInk(g,v>.7?'#a9c8d6':intMix([74,78,88],.5+v*.6),1.7); }
   mineLog(g,-90,4,-20,-26,9,[50,38,30]); return; } keg(g,-58,4,1); keg(g,60,4,1.02); keg(g,2,8,1.08); keg(g,-28,-58,.94);
    keg(g,34,-60,.9);
  g.beginPath(); g.moveTo(-92,-34); g.quadraticCurveTo(-74,-112,-30,-128); g.quadraticCurveTo(20,-140,56,-122);
   g.quadraticCurveTo(64,-98,40,-92); g.quadraticCurveTo(0,-104,-20,-82); g.quadraticCurveTo(-52,-70,-66,-30);
   g.quadraticCurveTo(-80,-22,-92,-34); { const f=g.createLinearGradient(-70,-130,30,-40); f.addColorStop(0,'#8c9474');
    f.addColorStop(.5,'#4f573f'); f.addColorStop(1,'#1f2419'); intInk(g,f,2.2);
   g.save(); g.clip(); campGrain(g,-94,-140,160,120,4,.4,.18); for(let i=0;i<8;i++){ const a=-80+i*17; g.strokeStyle='rgba(8,10,6,.45)';
    g.lineWidth=4; g.beginPath(); g.moveTo(a+20,-136);
    g.quadraticCurveTo(a+2,-96,a-14,-24); g.stroke(); g.strokeStyle='rgba(214,220,180,.2)'; g.lineWidth=2.4; g.beginPath();
     g.moveTo(a+25,-136); g.quadraticCurveTo(a+7,-96,a-9,-24); g.stroke(); } g.restore(); }
  g.strokeStyle='rgba(8,10,8,.5)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(-72,-80); g.quadraticCurveTo(-40,-90,-24,-124);
   g.moveTo(-54,-64); g.quadraticCurveTo(-10,-100,30,-124); g.stroke();
  g.strokeStyle=INT_INK; g.lineWidth=4.6; g.beginPath(); g.moveTo(4,-60); g.quadraticCurveTo(-14,-34,-44,-10);
   g.quadraticCurveTo(-80,10,-110,0); g.stroke(); g.strokeStyle='#d3c39a'; g.lineWidth=2.2; g.stroke();
  g.fillStyle='#e8dcc0'; g.fillRect(-12,-44,28,16); g.strokeStyle='#7a2430'; g.lineWidth=2.4; g.beginPath(); g.moveTo(-6,-41);
   g.lineTo(10,-31); g.moveTo(10,-41); g.lineTo(-6,-31); g.stroke(); });
 if(spent)propDust(ctx,t,x,y-30,150,100,7); }
/** Smaller chips and quartz threads over the big planes of the silver boulder. */
function mineRock2(g){ for(let i=0;i<46;i++){ const a=-108+extHash(i*2.3)*212,b=-204+extHash(i*5.1)*206,r=4+extHash(i)*10,
 k=extHash(i*3.3)*6.28;
  intPoly(g,[0,1,2].map(n=>[a+Math.cos(k+n*2.1)*r,b+Math.sin(k+n*2.1)*r*.7])); g.fillStyle=i%2?'rgba(226,236,250,.13)':'rgba(4,7,14,.3)';
   g.fill(); }
 g.lineWidth=1.3; g.strokeStyle='rgba(214,230,242,.35)'; g.beginPath(); for(let i=0;i<9;
  i++){ const a=-90+extHash(i*7.7)*180,b=-180+extHash(i*4.3)*170; g.moveTo(a,b); g.lineTo(a+12,b+9); g.lineTo(a+16,b+22); } g.stroke(); }
/** A seam of native silver in a boulder-sized face of rock; it breathes light like something alive. */
function propSilverVein(ctx,t,x,y,spent){ minePropBake(ctx,spent?'vein1':'vein',240,214,x,y,g=>{
 const pts=[[-104,10],[-112,-26],[-99,-58],[-104,-84],[-86,-116],[-90,-146],[-66,-170],[-52,-196],[-24,-190],[-8,-206],[22,-198],[36,
  -180],[64,-172],[72,-142],[92,-120],[88,-92],[100,-64],[94,-34],[110,8]];
  g.save(); intPoly(g,pts); g.clip(); runSteps(mineRock(g,-116,232,-212,14,[104,110,124],46,31)); mineRock2(g);
   intFade(g,-110,-210,220,222,-110,-200,100,10,[[0,'rgba(200,225,240,.12)'],[1,'rgba(3,5,10,.62)']]); g.restore();
  intPoly(g,pts); g.strokeStyle=INT_INK; g.lineWidth=3; g.stroke(); mineSeam(g,-24,-196,190,spent?'66,84,96':'190,226,240',12,1);
   mineSeam(g,34,-170,150,spent?'60,78,90':'190,226,240',21,.9);
  if(!spent){ mineCrystals(g,4,-66,54,-1.5,6,'196,230,242',5); mineCrystals(g,-56,-110,32,-2.2,4,'196,230,242',8);
   mineCrystals(g,54,-96,30,-.9,4,'196,230,242',11); }
  for(let i=0;i<9;i++){ const px=-84+i*21,b=9+extHash(i*3.3)*9; intPoly(g,[[px-b,10],[px-b*.4,10-b],[px+b*.6,10-b*.8],[px+b,10]]);
   intInk(g,intMix([84,90,102],.6+.5*extHash(i)),1.5); } });
 if(spent)return; const p=reducedMotion()?.6:.5+.5*Math.pow(Math.max(0,Math.sin(t*2.4)),3); ctx.save();
  ctx.globalCompositeOperation='screen'; const h=ctx.createRadialGradient(x,y-100,6,x,y-100,118);
 h.addColorStop(0,`rgba(170,230,245,${.3*p})`); h.addColorStop(1,'rgba(150,220,240,0)'); ctx.fillStyle=h;
  ctx.fillRect(x-118,y-218,236,236); ctx.restore(); }

/* ---- rest and boss ---- */
/** Miners' brazier with benches: the fire is live. */
function propBrazier(ctx,t,x,y){ minePropBake(ctx,'brazier',270,150,x,y,g=>{ for(const s of [-1,1]){ mineLog(g,s*70,4,s*70,-32,9);
 mineLog(g,s*120,4,s*120,-32,9); mineLog(g,s*58,-36,s*132,-36,12,[112,82,56]); }
  g.beginPath(); g.ellipse(96,-48,18,7,0,0,6.283); intInk(g,'#4b5a52',2); g.beginPath(); g.rect(-112,-58,22,17); intInk(g,'#8d97a6',1.8);
   // a folded blanket, a tin cup
  intBars(g,[[[-26,6],[-16,-54]],[[26,6],[16,-54]],[[0,8],[0,-50]]],5,'#434b57'); intPoly(g,[[-42,-92],[42,-92],[28,-48],[-28,-48]]);
   intInk(g,'#2a2522',2.6);
  for(let i=0;i<9;i++){ const v=extHash(i*3.3); g.beginPath(); g.arc(-32+i*8,-92-v*6,8,0,6.283); intInk(g,v>.4?'#e8772e':'#5a2a1a',1.5);
   } intBars(g,[-24,-8,8,24].map(a=>[[a*1.5,-92],[a,-48]]),3.4,'#59636f'); g.beginPath(); g.rect(-46,-96,92,7); intInk(g,'#59636f',2); });
 const rm=reducedMotion(); if(inkFire(ctx,t,x,y-82,112,70*(.94+.06*flameFlicker(t,.6)),rm)){
  minePropGlow(ctx,t,x,y-106,1.4,.6,120); return; }
 ctx.save(); ctx.globalCompositeOperation='screen'; for(let i=0;i<5;
  i++){ const f=flameFlicker(t,i*1.9),fx=x-22+i*11,h=(26+12*Math.sin(i*2.4))*f;
  ctx.fillStyle=i%2?'rgba(255,196,96,.7)':'rgba(255,130,50,.75)'; ctx.beginPath(); ctx.moveTo(fx-9,y-94);
   ctx.quadraticCurveTo(fx-8,y-94-h*.5,fx+(rm?0:Math.sin(t*4+i)*4),y-94-h*1.5); ctx.quadraticCurveTo(fx+9,y-94-h*.5,fx+9,y-94);
    ctx.fill(); } ctx.restore(); minePropFlame(ctx,t,x,y-106,1.4,.6,120); }
/** The shift bell and the Perkmistr's list, in front of the great wheel. */
function propShiftBell(ctx,t,x,y){ minePropBake(ctx,'shiftbell',230,206,x,y,g=>{ for(const s of [-1,1]){ mineLog(g,s*78,6,s*64,-186,13);
 mineLog(g,s*104,8,s*70,-70,9,[74,54,38]); } mineLog(g,-88,-182,88,-182,15);
  intBox(g,-36,-128,50,66,[226,214,182],2); g.strokeStyle='#3b2f24'; g.lineWidth=1.5; g.beginPath(); for(let i=0;i<8;
   i++){ g.moveTo(-55,-120+i*7); g.lineTo(-55+16+extHash(i)*22,-120+i*7); } g.stroke(); mineLog(g,-62,-60,-10,-60,6); });
 const bell=campBake('mine-bellbody',90,96,g=>{ g.translate(45,8); const f=g.createLinearGradient(-34,0,34,0);
  // cast bronze: bands, a worn sound bow, verdigris
  [[0,'#8a6426'],[.18,'#f4cf7e'],[.34,'#c08e3e'],[.7,'#6a4718'],[1,'#2a1a08']].forEach(([a,c])=>f.addColorStop(Number(a),String(c)));
   g.beginPath(); g.arc(0,72,7,0,6.283); intInk(g,'#3a414c',1.8);
  const b=()=>{ g.beginPath(); g.moveTo(-9,8); g.bezierCurveTo(-22,12,-22,36,-26,52); g.quadraticCurveTo(-28,60,-35,66);
   g.quadraticCurveTo(0,73,35,66); g.quadraticCurveTo(28,60,26,52); g.bezierCurveTo(22,36,22,12,9,8); g.closePath(); };
  b(); intInk(g,f,2.4); g.save(); b(); g.clip(); campGrain(g,-36,6,72,66,17,.34,.2);
  for(const [yy,w,c] of /** @type {[number,number,string][]} */([[17,1.4,'rgba(40,24,6,.7)'],[20,1.2,'rgba(255,236,180,.45)'],[24,1.4,
   'rgba(40,24,6,.7)'],[50,1.6,'rgba(40,24,6,.7)'],[53,1.4,'rgba(255,236,180,.5)'],[61,1.6,'rgba(40,24,6,.6)']])){ g.strokeStyle=c;
   g.lineWidth=w; g.beginPath(); g.moveTo(-36,yy); g.quadraticCurveTo(0,yy+5,36,yy); g.stroke(); }
  g.strokeStyle='rgba(40,24,6,.75)'; g.lineWidth=2; g.beginPath(); g.moveTo(-6,44); g.lineTo(6,31); g.moveTo(6,44); g.lineTo(-6,31);
   g.moveTo(-8,30); g.lineTo(-3,34); g.moveTo(8,30); g.lineTo(3,34); g.stroke(); // crossed hammers
  for(let i=0;i<9;i++)oilDab(g,-28+extHash(i*3)*58,14+extHash(i*5)*50,4+extHash(i)*6,6+extHash(i*2)*8,'84,150,128',.3); g.restore();
   g.beginPath(); g.ellipse(0,3,6.5,6,0,0,6.283); g.strokeStyle=INT_INK; g.lineWidth=6; g.stroke(); g.strokeStyle='#6a7480';
   g.lineWidth=3; g.stroke(); });
 ctx.save(); ctx.translate(x+28,y-174); ctx.rotate(reducedMotion()?0:Math.sin(t*1.4)*.08); ctx.drawImage(bell,-45,-8,90,96);
  ctx.restore(); }
