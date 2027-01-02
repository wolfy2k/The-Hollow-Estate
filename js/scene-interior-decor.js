/* The Hollow Estate · js/scene-interior-decor.js
   Furniture of the estate rooms: what hangs where between the doors (intPlan), windows, stairs, portraits, sconces, hearth,
   the collapsed passage of a dead end, wreckage on the floor, and the pillars nearest the camera.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Fill the wall between the doors: [{kind,x,w,seed}] in wall px (0 = left corner). */
function intPlan(g,look,seed,doors,deadEnd){ const W=g.xR-g.xL,Q=INT_ROOMS[look],rock=!!INT_PAL[look].rock,out=[];
 const pier=rock?'post':'pier';
 const busy=doors.map(d=>[d.x-g.xL-d.w/2-16,d.x-g.xL+d.w/2+16]);
 if(deadEnd){ const w=PORTRAIT?W*.4:clamp(VW*.16,90,240),x=W*(PORTRAIT?.72:.76);
 out.push({kind:rock?'cavein':'ruin',x,w});
  busy.push([x-w*.66,x+w*.66]); }
 if(look==='hall'&&!PORTRAIT)out.push({kind:'stairs',x:W*.26,w:W*.4,last:1});
 if(look==='wheel'){ const r=Math.min(g.U*.4,W*.3),x=r*1.5; out.push({kind:'wheelslot',x,w:r*2}); busy.push([x-r*1.4,x+r*1.4]); }
 busy.sort((a,b)=>a[0]-b[0]); /** @type {number[][]} */ const free=[]; let c=8;
 busy.forEach(([a,b])=>{ if(a>c)free.push([c,a]); c=Math.max(c,b); }); if(W-8>c)free.push([c,W-8]);
 const big=clamp(g.U*.36,54,170); let n=0;
 for(const [a,b] of free){ const cells=Math.max(1,Math.round((b-a)/(big*1.25))),cw=(b-a)/cells;
  for(let i=0;i<cells;i++,n++){ const x=a+cw*(i+.5); if(cw<big*.42)continue;
   if(cw<big*.85){ out.push({kind:Q.small[cw>big*.6?n%Q.small.length:0],x,w:Math.min(cw*.7,big*.5),n}); continue; }
   const kind=Q.wall[n%Q.wall.length]; // a phone's hearth would hide behind the object
   out.push({kind:PORTRAIT&&kind==='hearth'?'portrait':kind,big:1,x,w:Math.min(big,cw*.78),n});
   if(i<cells-1&&Q.lit)out.push({kind:rock?'lamp':'sconce',x:a+cw*(i+1),w:20,n}); } }
 if(Q.guest)prisonGuestSlot(out,W);
 busy.forEach(([a,b],i)=>{ if(a>30&&(!i||a-busy[i-1][1]>20))out.push({kind:pier,x:a-2,w:20});
  if(b<W-30)out.push({kind:pier,x:b+2,w:20}); });
 out.sort((a,b)=>(a.last||0)-(b.last||0)); // the stair stands in front of what hangs on the wall
 return out.map(it=>({...it,seed:seed+(it.n||0)*13})); }
function intItem(q,g,look,it,out){
 const f={window:intWindow,portrait:intPortrait,sconce:intSconce,hearth:intHearth,stairs:intStairs,ruin:intRuin,pier:intPier,
  ...INT_PIECES(),...MINE_PIECES(),...PRISON_PIECES()}[it.kind];
 q.save(); f(q,g,it,out,INT_PAL[look]); q.restore(); }
/** Fill and ink the current path. */
function intInk(q,fill,lw=1.6){ q.fillStyle=fill; q.fill(); q.strokeStyle=INT_INK; q.lineWidth=lw; q.stroke(); }
function intPoly(q,pts){ q.beginPath(); pts.forEach(([a,b],i)=>i?q.lineTo(a,b):q.moveTo(a,b)); q.closePath(); }

/* ---- windows ---- */
/** Tall lancet window: cut through the wall, leaded, snow on the sill, curtains in rags. */
function intWindow(q,g,it,out,pal){ const top=g.top-g.T+g.U*.13,bot=g.J-g.T-g.U*.3,w=it.w*.66,h=bot-top,x=it.x,hw=w/2,R=Math.max(5,w*.09);
 doorArch(q,x,hw+R+3,top-R-3,bot+2); q.fillStyle='rgba(2,4,8,.5)'; q.fill();
 const sg=q.createLinearGradient(x-hw-R,0,x+hw+R,0); sg.addColorStop(0,'#59667a'); sg.addColorStop(.5,'#465164');
  sg.addColorStop(1,'#272f3c');
 doorArch(q,x,hw+R,top-R,bot); q.fillStyle=sg; q.fill(); q.strokeStyle=INT_INK; q.lineWidth=1.8; q.stroke();
 q.strokeStyle='rgba(6,8,12,.6)'; q.lineWidth=1;
 for(let y=top+h*.4;y<bot;y+=15){ q.beginPath(); q.moveTo(x-hw-R,y); q.lineTo(x-hw,y); q.moveTo(x+hw,y+6); q.lineTo(x+hw+R,y+6);
  q.stroke(); }
 q.globalCompositeOperation='destination-out'; doorArch(q,x,hw,top,bot); q.fillStyle='#000'; q.fill();
  q.globalCompositeOperation='source-over';
 out.wins.push({x:g.xL+x-hw,y:g.T+top,w,h}); intGlass(q,x,top,bot,w,h);
 doorArch(q,x,hw,top,bot); q.strokeStyle=INT_INK; q.lineWidth=2; q.stroke();
 q.beginPath(); q.rect(x-hw-R*1.7,bot,w+R*3.4,R); intInk(q,'#4d596b',2);
 q.fillStyle='#dfeaf5'; q.beginPath(); q.moveTo(x-hw-R,bot+1); q.quadraticCurveTo(x-hw*.4,bot-R*1.5,x+hw*.2,bot-R*.6);
 q.quadraticCurveTo(x+hw*.8,bot-R*1.3,x+hw+R,bot+1); q.fill();
 if(pal.cloth)intCurtains(q,x,top-R*2.2,hw+R*1.2,h,it.seed,pal.cloth); }
/** Frosted leaded panes and mullions (transparent: the night shows through). */
function intGlass(q,x,top,bot,w,h){ const hw=w/2,st=Math.max(9,w*.16); q.save(); doorArch(q,x,hw,top,bot); q.clip();
 intFade(q,x-hw,top,w,h,x-hw,top,x+hw,bot,[[0,'rgba(180,210,240,.13)'],[1,'rgba(20,34,54,.3)']]);
 q.strokeStyle='rgba(8,11,17,.75)'; q.lineWidth=1; q.beginPath();
 for(let d=-h;d<w+h;d+=st){ const a=x-hw+d,b=a-h*.6; q.moveTo(a,top); q.lineTo(b,bot); q.moveTo(b,top); q.lineTo(a,bot); } q.stroke();
 q.strokeStyle='#1c232e'; q.lineWidth=Math.max(3.4,w*.06); q.beginPath(); q.moveTo(x,top); q.lineTo(x,bot);
 for(const f of [.4,.72]){ q.moveTo(x-hw,top+h*f); q.lineTo(x+hw,top+h*f); } q.stroke();
 for(const s of [-1,1]){ const f=q.createRadialGradient(x+s*hw,bot,2,x+s*hw,bot,w*.7);
  f.addColorStop(0,'rgba(220,236,250,.6)'); f.addColorStop(1,'rgba(220,236,250,0)'); q.fillStyle=f; q.fillRect(x-hw,top,w,h); }
 q.restore(); }
function intCurtains(q,x,y,hw,h,sd,cloth){ q.strokeStyle='#7d6538'; q.lineWidth=3;
 q.beginPath(); q.moveTo(x-hw*1.35,y); q.lineTo(x+hw*1.35,y); q.stroke();
 for(const s of [-1,1]){ const w=hw*(.46+.2*extHash(sd+s)),len=h*(.74+.36*extHash(sd*3+s)),x0=x+s*hw*1.3,xi=x0-s*w;
  const cg=q.createLinearGradient(x0,0,xi,0); for(let i=0;i<=6;i++)cg.addColorStop(i/6,cloth[i%2?0:1]);
  q.beginPath(); q.moveTo(x0,y); q.lineTo(xi,y); q.quadraticCurveTo(xi+s*w*.5,y+len*.5,xi+s*w*.16,y+len*.9);
  for(let i=1;i<=6;i++)q.lineTo(xi+s*w*i/6,y+len*(.84+.16*extHash(sd+i*3.1+s))); // ragged hem
  q.closePath(); q.fillStyle=cg; q.fill(); q.strokeStyle=INT_INK; q.lineWidth=1.5; q.stroke(); } }

/* ---- on the wall ---- */
/** Engaged stone pier beside a doorway: plinth, worn shaft, carved capital. */
function intPier(q,g,it){ const H=g.J-g.T,top=g.top-g.T+g.U*.07,w=clamp(g.U*.052,9,22),x=it.x;
 q.fillStyle='rgba(2,3,6,.4)'; q.fillRect(x-w/2-4,top,w+9,H-top);
 intFade(q,x-w/2,top,w,H-top+2,x-w/2,0,x+w/2,0,[[0,'#2a313d'],[.3,'#5b6678'],[.62,'#414b5b'],[1,'#1b212b']]);
 intTexture(q,x-w/2,top,w,H-top,.7); q.strokeStyle='rgba(5,7,11,.6)'; q.lineWidth=1; q.beginPath();
 for(let y=top+g.U*.16;y<H-8;y+=g.U*.12){ q.moveTo(x-w/2,y); q.lineTo(x+w/2,y); } q.stroke();
 q.strokeStyle=INT_INK; q.lineWidth=1.6; q.strokeRect(x-w/2,top,w,H-top+2);
 for(const [y,h,e] of [[top,g.U*.035,.5],[top+g.U*.035,g.U*.02,.28],[H-g.U*.07,g.U*.07+2,.36]]){
  q.beginPath(); q.rect(x-w*(.5+e),y,w*(1+e*2),h); intInk(q,'#4c5768',1.5); q.fillStyle='rgba(215,228,242,.2)';
  q.fillRect(x-w*(.5+e),y,w*(1+e*2),1.4); } }
/** A dark ancestor in a gilt frame, half lost in old varnish; some hang crooked, some are slashed. */
function intPortrait(q,g,it){ const w=it.w*.6,h=w*1.36,sd=it.seed,m=w*.11,iw=w-m*2,ih=h-m*2;
 q.translate(it.x,g.top-g.T+g.U*.17+h/2); q.rotate((extHash(sd)-.5)*.07);
 q.fillStyle='rgba(2,3,6,.55)'; q.fillRect(-w/2+4,-h/2+8,w+5,h+5);
 intFade(q,-w/2,-h/2,w,h,-w/2,-h/2,w/2,h/2,[[0,'#7d6234'],[.45,'#46331a'],[1,'#20170b']]); intTexture(q,-w/2,-h/2,w,h,.7);
 q.strokeStyle=INT_INK; q.lineWidth=2; q.strokeRect(-w/2,-h/2,w,h);
 q.strokeStyle='rgba(220,185,115,.3)'; q.lineWidth=1.2; q.strokeRect(-w/2+m*.35,-h/2+m*.35,w-m*.7,h-m*.7);
 q.fillStyle='#6f5529'; for(const a of [-1,1])for(const b of [-1,1]){ q.beginPath(); q.arc(a*(w/2-m*.5),b*(h/2-m*.5),m*.52,0,6.283);
  intInk(q,'#6f5529',1.2); }
 q.save(); q.beginPath(); q.rect(-iw/2,-ih/2,iw,ih); q.clip(); intSitter(q,iw,ih,sd); intTexture(q,-iw/2,-ih/2,iw,ih,.75);
 intFade(q,-iw/2,-ih/2,iw,ih,-iw/2,-ih/2,iw/2,ih/2,[[0,'rgba(190,205,225,.12)'],[.35,'rgba(190,205,225,0)'],[1,'rgba(4,4,6,.5)']]);
 if(extHash(sd*7)>.6){ q.lineWidth=2.2; q.strokeStyle='#040506'; q.beginPath();
  for(let i=0;i<3;i++){ q.moveTo(-iw*.3+i*iw*.14,-ih*.3); q.quadraticCurveTo(-iw*.1+i*iw*.14,0,-iw*.02+i*iw*.15,ih*.3); } q.stroke(); }
 q.restore(); q.strokeStyle='rgba(0,0,0,.85)'; q.lineWidth=2; q.strokeRect(-iw/2,-ih/2,iw,ih); }
/** The sitter: three-quarter head lit from one side, deep eye sockets, dark dress melting into the ground. */
function intSitter(q,iw,ih,sd){ const lady=extHash(sd*3)>.5,s=extHash(sd*5)>.5?1:-1,R0=iw*.155,hy=-ih*.12;
 const bg=q.createRadialGradient(s*iw*.12,-ih*.12,2,0,0,ih*.62); bg.addColorStop(0,'#33322a'); bg.addColorStop(.5,'#191a18');
  bg.addColorStop(1,'#08090b');
 q.fillStyle=bg; q.fillRect(-iw/2,-ih/2,iw,ih);
 q.fillStyle=lady?'#23131a':'#12151d'; 
 q.beginPath(); q.moveTo(-iw*.5,ih*.52); q.bezierCurveTo(-iw*.46,ih*.16,-iw*.2,ih*.13,-iw*.07,ih*.06);
 q.lineTo(iw*.07,ih*.06); q.bezierCurveTo(iw*.2,ih*.13,iw*.46,ih*.16,iw*.5,ih*.52); q.fill(); // shoulders
 q.strokeStyle='rgba(150,140,120,.16)'; q.lineWidth=1.4; q.beginPath(); q.moveTo(s*iw*.12,ih*.09);
  q.quadraticCurveTo(s*iw*.4,ih*.16,s*iw*.45,ih*.42); q.stroke();
 q.fillStyle='#0d0b0c'; q.beginPath(); // hair behind the head
 if(lady)q.ellipse(0,hy-R0*.1,R0*1.34,R0*1.75,0,0,6.283); else q.ellipse(-s*R0*.16,hy-R0*.32,R0*1.08,R0*1.28,0,0,6.283); q.fill();
 q.fillStyle='#7a6a55'; q.fillRect(-R0*.4,hy+R0*.8,R0*.8,R0*.9);
 const f=q.createLinearGradient(s*R0,hy-R0,-s*R0,hy+R0); f.addColorStop(0,'#c2b093'); f.addColorStop(.42,'#8d7b62');
  f.addColorStop(1,'#2c241f');
 q.fillStyle=f; q.beginPath(); q.moveTo(-R0*.82,hy-R0*.5); q.bezierCurveTo(-R0*.8,hy-R0*1.35,R0*.8,hy-R0*1.35,R0*.82,hy-R0*.5);
 q.bezierCurveTo(R0*.86,hy+R0*.5,R0*.42,hy+R0*1.3,0,hy+R0*1.34); q.bezierCurveTo(-R0*.42,hy+R0*1.3,-R0*.86,hy+R0*.5,-R0*.82,hy-R0*.5);
  q.fill();
 const dab=(x,y,rx,ry,c)=>{ q.fillStyle=c; q.beginPath(); q.ellipse(x*R0,hy+y*R0,rx*R0,ry*R0,0,0,6.283); q.fill(); };
 for(const e of [-1,1]){ dab(e*.36+s*.08,-.16,.25,.17,'rgba(18,12,12,.75)'); dab(e*.36+s*.1,-.14,.055,.05,'rgba(220,215,195,.75)'); }
 dab(s*.02,.2,.1,.3,'rgba(24,16,14,.35)'); dab(s*.06,.72,.26,.06,'rgba(40,18,18,.75)'); dab(-s*.45,.35,.3,.6,'rgba(16,10,10,.35)');
 q.fillStyle='#0d0b0c'; q.beginPath(); q.moveTo(-R0*.95,hy-R0*.25); q.bezierCurveTo(-R0,hy-R0*1.6,R0,hy-R0*1.6,R0*.95,hy-R0*.25);
 q.bezierCurveTo(R0*.6,hy-R0*(lady?1.05:.85),-R0*.2,hy-R0*.95,-R0*.95,hy-R0*.25); q.fill();
 q.fillStyle='rgba(190,182,164,.8)'; if(lady){ for(let i=-3;i<=3;i++){ q.beginPath();
  q.arc(i*R0*.24,hy+R0*(1.85-Math.abs(i)*.09),R0*.09,0,6.283); q.fill(); } }
 else{ intPoly(q,[[-R0*.42,hy+R0*1.35],[R0*.42,hy+R0*1.35],[R0*.2,hy+R0*2.3],[-R0*.1,hy+R0*2.5]]); q.fill(); } }
/** Wrought iron sconce: a leaf-shaped plate bolted to the wall, a scrolled arm, a drip pan with its stump of candle. The flame is
 *  drawn per frame (intFlames); its light on the wall and the shadow under the pan are part of the picture. */
function intSconce(q,g,it,out){ const k=clamp(g.U/390,.6,1.15)*1.12,x=it.x,y=g.J-g.T-g.U*.47;
 out.flames.push({x:g.xL+x,y:g.T+y-14*k,k}); q.translate(x,y); q.scale(k,k); q.lineCap='round';
 q.save(); q.globalCompositeOperation='overlay'; oilDab(q,0,-22,62,78,'255,190,110',.8); q.restore();
  oilDab(q,0,-18,34,44,'255,176,96',.16);
 oilDab(q,2,34,22,26,'2,3,6',.6); q.beginPath(); q.moveTo(0,-26); q.bezierCurveTo(15,-10,13,16,7,30); q.quadraticCurveTo(4,40,0,50);
  // the plate
 q.quadraticCurveTo(-4,40,-7,30); q.bezierCurveTo(-13,16,-15,-10,0,-26); q.closePath(); const f=q.createLinearGradient(-12,0,12,0);
 f.addColorStop(0,'#6b7280'); f.addColorStop(.45,'#343b46'); f.addColorStop(1,'#12151b'); intInk(q,f,1.8);
 q.strokeStyle='rgba(255,200,130,.5)'; q.lineWidth=1.1; q.beginPath(); q.moveTo(-1,-21); q.bezierCurveTo(-11,-8,-10,14,-5,28); q.stroke();
 for(const b of [-10,36]){ q.beginPath(); q.arc(0,b,2.5,0,6.283); intInk(q,'#8c95a3',1); }
 for(const [w,c] of /** @type {[number,string][]} */([[6,INT_INK],[3.4,'#3c434f'],[1,'rgba(255,206,140,.7)']])){ q.strokeStyle=c;
  q.lineWidth=w; q.beginPath(); // arm and scrolls
  q.moveTo(0,24); q.bezierCurveTo(-17,26,-16,8,0,9); q.moveTo(0,24); q.bezierCurveTo(13,30,16,16,7,15); q.stroke(); }
 q.beginPath(); q.moveTo(-14,2); q.quadraticCurveTo(-9,10,0,10); q.quadraticCurveTo(9,10,14,2); q.closePath(); intInk(q,'#2a3039',1.6);
 q.beginPath(); q.ellipse(0,2,14,3.6,0,0,6.283); intInk(q,'#5c6572',1.5); q.fillStyle='rgba(255,214,150,.6)'; q.beginPath();
  q.ellipse(-3,1.4,8,1.5,0,0,6.283); q.fill();
 pCandle(q,0,2,7.4,13,it.seed); }
/** Cold stone hearth: carved mantel, soot, dead logs, a stag's skull above. */
function intHearth(q,g,it){ const H=g.J-g.T,w=it.w,h=g.U*.37,x=it.x,y=H-h;
 q.fillStyle='rgba(2,3,6,.5)'; q.fillRect(x-w/2-5,y-4,w+10,h+6);
 intFade(q,x-w/2,y,w,h+2,x-w/2,0,x+w/2,0,[[0,'#5a5f69'],[.6,'#3d424d'],[1,'#23272f']]);
 for(const d of [-1,1])for(let r=0;r<5;r++){ const bh=h/5,o=r%2?w*.05:0,bw=w*.2+o,xx=d<0?x-w/2:x+w/2-bw; q.beginPath();
  // dressed jamb stones
  q.rect(xx+.5,y+r*bh+.5,bw-1,bh-1); const v=.72+.4*extHash(r*3.1+d); intInk(q,intMix(d<0?[104,110,122]:[74,80,92],v),1.2);
  q.fillStyle='rgba(226,234,246,.2)'; q.fillRect(xx+1.5,y+r*bh+1.5,bw-3,1.3); q.fillStyle='rgba(0,0,0,.35)';
   q.fillRect(xx+1.5,y+r*bh+bh-3,bw-3,2); }
 intTexture(q,x-w/2,y,w,h,.7); q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(x-w/2,y,w,h+2);
 const sh=q.createLinearGradient(0,y+h*.1,0,y+h*.32); sh.addColorStop(0,'#6c7380'); sh.addColorStop(1,'#3b414c');
  // a carved shield on the frieze
 q.beginPath(); q.moveTo(x-w*.07,y+h*.07); q.lineTo(x+w*.07,y+h*.07); q.lineTo(x+w*.065,y+h*.17);
  q.quadraticCurveTo(x+w*.05,y+h*.25,x,y+h*.28);
 q.quadraticCurveTo(x-w*.05,y+h*.25,x-w*.065,y+h*.17); q.closePath(); intInk(q,sh,1.5); q.strokeStyle='rgba(10,12,18,.7)';
  q.lineWidth=1.6; q.beginPath();
 q.moveTo(x,y+h*.09); q.lineTo(x,y+h*.25); q.moveTo(x-w*.055,y+h*.14); q.lineTo(x+w*.055,y+h*.14); q.stroke();
 q.beginPath(); q.moveTo(x-w*.3,H+2); q.lineTo(x-w*.3,y+h*.45); q.quadraticCurveTo(x,y+h*.16,x+w*.3,y+h*.45); q.lineTo(x+w*.3,H+2);
 q.fillStyle='#040507'; if(it.lit){ const e=q.createRadialGradient(x,H-h*.1,2,x,H-h*.1,h*.62); e.addColorStop(0,'#ffb457');
  e.addColorStop(.35,'#a8481a'); e.addColorStop(1,'#1c0c08'); q.fillStyle=e; }
 q.fill(); q.strokeStyle='rgba(180,190,205,.2)'; q.lineWidth=1.6; q.stroke();
 q.strokeStyle='#2b1d14'; q.lineCap='round'; q.lineWidth=h*.07; q.beginPath(); q.moveTo(x-w*.18,H-4); q.lineTo(x+w*.14,H-h*.12);
 q.moveTo(x+w*.18,H-4); q.lineTo(x-w*.1,H-h*.13); q.stroke();
 for(const d of [-1,1]){ intPoly(q,[[x+d*w*.5,y+h*.02],[x+d*w*.36,y+h*.02],[x+d*w*.38,y+h*.1],[x+d*w*.46,y+h*.18]]);
  intInk(q,d<0?'#6a7280':'#434a56',1.6); } // corbels
 intFade(q,x-w*.58,y-h*.1,w*1.16,h*.12,0,y-h*.1,0,y+h*.02,[[0,'#8b93a1'],[.2,'#666d7a'],[.6,'#4a505c'],[1,'#23272f']]);
  intTexture(q,x-w*.58,y-h*.1,w*1.16,h*.12,.6);
 q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(x-w*.58,y-h*.1,w*1.16,h*.12); q.fillStyle='rgba(0,0,0,.4)';
  q.fillRect(x-w*.57,y-h*.03,w*1.14,1.6);
 if(it.lit){ for(const [dx,s] of [[-.4,1],[-.22,.7],[.3,1.15]]){ q.beginPath();
   q.rect(x+w*dx,y-h*(.1+.15*s),w*.1,h*.15*s); intInk(q,s>1?'#6b5a48':'#7d7567',1.4); } return; } // jars on the mantel, no snow
 q.fillStyle='#dfeaf5'; q.beginPath(); q.moveTo(x-w*.56,y-h*.1); q.quadraticCurveTo(x-w*.2,y-h*.17,x+w*.1,y-h*.1); q.fill();
 intSkull(q,x,y-h*.42,w*.09); }
/** A stag's skull with a full head of antlers on an oak shield; r is the half width of its brow. */
function intSkull(q,x,y,r){ q.translate(x,y); q.scale(r,r); q.lineCap='round'; q.lineJoin='round'; oilDab(q,.5,.2,3.2,3,'2,3,6',.6);
 q.beginPath(); q.moveTo(-1.7,-1.5); q.quadraticCurveTo(0,-2.3,1.7,-1.5); q.quadraticCurveTo(1.9,1,0,2.7);
  q.quadraticCurveTo(-1.9,1,-1.7,-1.5); q.closePath(); // the shield
 const w=q.createLinearGradient(-1.7,0,1.7,0); w.addColorStop(0,'#7a5232'); w.addColorStop(1,'#2c1b10'); intInk(q,w,.13);
  q.strokeStyle='rgba(236,190,130,.35)'; q.lineWidth=.07;
 q.beginPath(); q.moveTo(-1.45,-1.3); q.quadraticCurveTo(-1.6,.8,0,2.35); q.stroke();
 const B=(s,p,w0)=>{ const run=(k,c,o)=>{ q.strokeStyle=c; for(let i=0;i<8;
  i++){ const f=i/8,n=(i+1)/8,P=u=>[0,1].map(a=>(1-u)**3*p[a]+3*(1-u)**2*u*p[a+2]+3*(1-u)*u*u*p[a+4]+u**3*p[a+6]),a=P(f),b=P(n);
   q.lineWidth=Math.max(.05,w0*(1-f*.8)*k+(k>1?.12:0)); q.beginPath(); q.moveTo(s*a[0]+o,a[1]+o); q.lineTo(s*b[0]+o,b[1]+o); q.stroke();
    } }; run(1.02,INT_INK,0); run(.9,'#9c8058',0); run(.3,'rgba(246,226,184,.75)',-w0*.16); };
 for(const s of [-1,1]){ B(s,[.55,-1,2.2,-1.1,3.5,-2.6,2.6,-5],.42); B(s,[.8,-1.1,1.5,-1.3,1.7,-2,1.3,-2.7],.26);
  // beam, brow tine and points
  B(s,[2.1,-1.9,2.9,-1.9,3.5,-2.3,3.7,-3],.28); B(s,[2.8,-3,3.5,-3.3,3.9,-3.9,3.8,-4.6],.26);
   B(s,[2.85,-3.7,2.3,-4.1,1.9,-4.7,1.9,-5.3],.24); }
 const f=q.createLinearGradient(-.9,0,.9,0); f.addColorStop(0,'#efe4c6'); f.addColorStop(.5,'#bdaa84'); f.addColorStop(1,'#665539');
  q.beginPath(); // the skull
 q.moveTo(-.55,-1.35); q.quadraticCurveTo(0,-1.65,.55,-1.35); q.quadraticCurveTo(1.02,-1.1,.98,-.5); q.quadraticCurveTo(.9,-.05,.5,.35);
  q.lineTo(.36,1.45); q.quadraticCurveTo(0,1.85,-.36,1.45);
 q.lineTo(-.5,.35); q.quadraticCurveTo(-.9,-.05,-.98,-.5); q.quadraticCurveTo(-1.02,-1.1,-.55,-1.35); q.closePath(); intInk(q,f,.12);
  q.fillStyle='#0b0807';
 for(const s of [-1,1]){ q.beginPath(); q.ellipse(s*.56,-.42,.25,.31,s*.35,0,6.283); q.fill(); q.beginPath();
  q.ellipse(s*.13,1.05,.09,.33,s*.1,0,6.283); q.fill(); }
 q.strokeStyle='rgba(50,34,20,.65)'; q.lineWidth=.06; q.beginPath(); q.moveTo(0,-1.45); q.lineTo(.06,-.8); q.lineTo(-.04,-.2);
  q.lineTo(0,.5); q.moveTo(-.4,.2); q.lineTo(-.3,.9); q.moveTo(.4,.2); q.lineTo(.3,.9); q.stroke(); }
/** The grand stair, climbing away to the left behind the party. */
function intStairs(q,g,it,_out,pal){ const H=g.J-g.T,x1=it.x+it.w/2,x0=it.x-it.w/2,rise=g.U*.52,n=13,sw=it.w/n,sh=rise/n,wd=pal.wood;
 q.beginPath(); q.moveTo(x1,H+2);
 for(let i=0;i<n;i++){ q.lineTo(x1-i*sw,H-(i+1)*sh); q.lineTo(x1-(i+1)*sw,H-(i+1)*sh); }
 q.lineTo(0,H-rise); q.lineTo(0,H+2); q.closePath();
 const b=q.createLinearGradient(0,H-rise,0,H); b.addColorStop(0,wd[0]); b.addColorStop(1,wd[1]); q.fillStyle=b; q.fill();
 q.save(); q.clip(); intTexture(q,0,H-rise,x1,rise+2,.55);
 for(let i=0;i<n;i+=2){ const px=x1-(i+1.8)*sw,ph=(i+.4)*sh; if(ph<12)continue; q.lineWidth=1.4;
  q.strokeStyle='rgba(5,5,7,.7)'; q.strokeRect(px,H-ph,sw*1.5,ph-8); q.strokeStyle='rgba(180,130,86,.14)';
  q.strokeRect(px+2,H-ph+2,sw*1.5-3,ph-11); }
 q.restore(); q.strokeStyle=INT_INK; q.lineWidth=1.8; q.stroke(); const rl=g.U*.2;
 for(let i=0;i<n;i++){ const xa=x1-(i+1)*sw,ya=H-(i+1)*sh,bx=xa+sw/2; q.fillStyle='#8a6a4b'; q.fillRect(xa-2,ya-1,sw+3,3.4);
  q.fillStyle='rgba(228,240,250,.7)'; if(i%3)q.fillRect(xa+sw*.1,ya-2.6,sw*(.3+.5*extHash(i)),2.2);
  if(i===4||i===9)continue; // two balusters are missing
  q.fillStyle='#241710'; q.beginPath(); q.ellipse(bx,ya-rl*.36,3.6,rl*.2,0,0,6.283); q.fill(); q.fillRect(bx-1.5,ya-rl*.92,3,rl*.92); }
 const rail=(dy,lw,c)=>{ q.strokeStyle=c; q.lineWidth=lw; q.beginPath(); q.moveTo(x1+2,H-sh-rl+dy); q.lineTo(x0,H-rise-rl+dy);
  q.lineTo(-4,H-rise-rl+dy); q.stroke(); };
 rail(0,8,INT_INK); rail(0,5.4,wd[2]); rail(-1.6,1.2,'rgba(235,200,155,.4)');
 q.beginPath(); q.rect(x1-6,H-rl*1.36,14,rl*1.36); intInk(q,wd[0]); q.beginPath(); q.arc(x1+1,H-rl*1.5,9,0,6.283); intInk(q,wd[2]); }
/** Dead end: an archway choked with fallen masonry and snow. */
function intRuin(q,g,it){ const H=g.J-g.T,w=it.w,h=g.U*.66,x=it.x,y=H-h,sd=it.seed;
 q.save(); doorArch(q,x,w/2,y,H); q.clip(); q.fillStyle='#06080c'; q.fillRect(x-w/2,y,w,h);
 const c=q.createRadialGradient(x+w*.1,y+h*.2,2,x,y+h*.25,h*.4); c.addColorStop(0,'rgba(140,175,215,.35)');
  c.addColorStop(1,'rgba(140,175,215,0)');
 q.fillStyle=c; q.fillRect(x-w/2,y,w,h); q.restore();
 if(INK_ON&&inkPic('fall')){ doorStones(q,x,y,w,h,H,sd%6,11); q.save();
  doorArch(q,x,w/2,y,H-h*.16); q.rect(x-w,H-h*.16,w*2,h*.3); q.clip();
  q.translate(x,H+6); if(sd%2)q.scale(-1,1); intKitShelf(q,'ruin',0,0,w*1.14,h*.9); q.restore(); return; }
 doorStones(q,x,y,w,h,H,sd%6,11);
 for(let i=0;i<46;i++){ const v=extHash(sd+i*2.3),f=i/46,b=(14+v*26)*(w/200+.25),s=40+v*28,px=x+(extHash(sd+i*4.9)-.5)*w*(.55+.95*f);
  q.save(); q.translate(px,H-(1-f)*h*.58*Math.max(.1,1-Math.abs(px-x)/w)+2); q.rotate((v-.5)*1.1);
  intPoly(q,[[-b/2,-b*.28],[b*.4,-b*.36],[b/2,b*.2],[-b*.4,b*.32]]); intInk(q,`rgb(${s|0},${s+6|0},${s+18|0})`,1.5);
  q.fillStyle='rgba(228,240,250,.75)'; if(i%2)q.fillRect(-b*.4,-b*.36,b*.7,3); q.restore(); }
 q.strokeStyle='#2c2018'; q.lineWidth=11; q.beginPath(); q.moveTo(x-w*.5,H-h*.08); q.lineTo(x+w*.3,y+h*.28); q.stroke();
 q.strokeStyle='rgba(170,124,82,.35)'; q.lineWidth=1.6; q.stroke(); }

/* ---- on the floor ---- */
/** Wreckage between the wall and the party, only where no door needs to be reached. */
function intNearArt(g,look,seed,plan,S){ const s=1+(g.sF-1)*(PORTRAIT?.12:.4),y=g.yAt(s),h=g.U*.5,f=g.spr(s)*g.wf;
 const {c,q}=intCanvas(VW,h+16,S),Y=h+2,k=clamp(g.U/390,.55,1.2); let n=0;
 const kit=INT_ROOMS[look].near,make={...INT_FLOOR_PIECES(),...MINE_FLOOR_PIECES(),...PRISON_FLOOR_PIECES()},flames=[];
 for(const it of plan){ if(!it.big)continue; const x=g.C+(g.xL+it.x-g.C)*g.spr(s); n++;
  if(look==='hall'&&!PORTRAIT&&x<=VW*.5)continue; // the stairs stand there
  const fl=make[kit[(n+seed)%kit.length]](q,x,Y,k,it.seed); if(fl)fl.forEach(a=>flames.push({...a,y:a.y+y-Y,pf:f})); }
 return{c,x:0,y:y-Y,w:VW,h:h+16,f,flames}; }
function intShadow(q,x,y,r){ q.save(); q.translate(x,y); q.scale(1,.16); const g=q.createRadialGradient(0,0,2,0,0,r);
 g.addColorStop(0,'rgba(0,0,0,.7)'); g.addColorStop(1,'rgba(0,0,0,0)'); q.fillStyle=g; q.beginPath(); q.arc(0,0,r,0,6.283); q.fill();
  q.restore(); }
/** Bars of timber or iron: every polyline inked, coloured, then given a lit and a shaded side. */
function intBars(q,lines,lw,col){ const run=(w,c,o)=>{ q.strokeStyle=c; q.lineWidth=w; q.lineJoin='round'; q.beginPath();
  lines.forEach(p=>p.forEach(([a,b],i)=>i?q.lineTo(a+o,b+o):q.moveTo(a+o,b+o))); q.stroke(); }; run(lw+2.6,INT_INK,0); run(lw,col,0);
 if(lw>2.4){ run(lw*.34,'rgba(0,0,0,.38)',lw*.24); run(lw*.22,'rgba(255,226,180,.3)',-lw*.24); } }
/** A carved chair thrown on its back, its red velvet split. */
function intChair(q,x,y,k){ const oak=[98,68,46]; intShadow(q,x,y,58*k); if(intKitPut(q,'chair',x,y,k))return;
 q.save(); q.translate(x,y-12*k); q.rotate(1.45); q.scale(k,k);
 // toppled
 intBars(q,[[[-13,-6],[-14,-36]],[[21,-4],[21,-36]]],4.4,'#33231a'); pBoard(q,-19,-92,5,94,oak,3,true,1.5);
  pBoard(q,14,-92,5,94,oak,5,true,1.5);
 pBoard(q,-15,-90,30,9,oak,7,false,1.5); pBoard(q,-15,-58,30,6,oak,8,false,1.4); q.beginPath(); q.ellipse(0,-94,17,7,0,Math.PI,0);
  intInk(q,'#6b4a31',1.5); // crest
 q.beginPath(); q.rect(-12,-80,24,21); const f=q.createLinearGradient(-12,-80,12,-58); f.addColorStop(0,'#a03a42');
  f.addColorStop(1,'#3a1016'); intInk(q,f,1.4);
 q.fillStyle='#c9a45c'; for(let i=0;i<5;i++)for(const b of [-79,-60])q.fillRect(-11+i*5,b,1.6,1.6);
  intPoly(q,[[-8,-74],[-3,-71],[3,-73],[8,-69],[2,-67],[-4,-69]]); intInk(q,'#b9a678',.8); // horsehair in the split

 pBoard(q,-22,-40,45,6,oak,9,false,1.5); q.beginPath(); q.moveTo(-20,-41); q.quadraticCurveTo(0,-52,21,-41); q.closePath();
  intInk(q,'#7c2a33',1.5); pBoard(q,-17,-18,34,4,oak,11,false,1.2); q.restore(); }
/** A dining table with one end broken down: thick planks, turned legs, a pewter plate sliding off. */
function intTable(q,x,y,k){ const oak=[112,78,50]; intShadow(q,x,y,104*k); if(intKitPut(q,'table',x,y,k))return;
 q.save(); q.translate(x,y); q.scale(k,k);
 intBars(q,[[[-40,-4],[-38,-48]],[[30,-3],[42,-26]]],8,'#2c1e15');
 for(const [a,b,h] of [[-60,-2,50],[56,-1,22]]){ pBoard(q,a-5,b-h,10,h,oak,a,true,1.7); q.beginPath();
  q.ellipse(a,b-h*.45,7.6,h*.14,0,0,6.283); intInk(q,intMix(oak,.95),1.5); q.beginPath(); q.ellipse(a,b-2,7,3.6,0,0,6.283);
  intInk(q,intMix(oak,.7),1.4); }
 q.save(); q.transform(1,.205,0,1,0,-43); pBoard(q,-82,2,157,9,intShade(oak,.7),4,false,1.8); // the edge, then the top in three planks
 q.beginPath(); q.moveTo(-82,2); q.lineTo(-68,-14); q.lineTo(68,-14); q.lineTo(75,2); q.closePath(); q.save(); q.clip(); for(let i=0;i<3;
  i++)pWood(q,-84,-14+i*5.4,162,5.5,intShade(oak,1.15+i*.05),i+6);
 intFade(q,-84,-15,162,18,-84,0,78,0,[[0,'rgba(255,214,150,.22)'],[1,'rgba(0,0,0,.4)']]); q.restore(); q.strokeStyle=INT_INK;
  q.lineWidth=1.8; q.stroke();
 intPoly(q,[[69,-15],[80,-11],[73,-8],[82,-4],[74,3],[66,-3]]); intInk(q,'#8c6440',1.4); // where it split
 q.beginPath(); q.moveTo(-70,-12); q.quadraticCurveTo(-54,-21,-34,-13); q.quadraticCurveTo(-18,-14,-8,-7);
  q.quadraticCurveTo(-40,-3,-74,-6); q.closePath(); const s=q.createLinearGradient(0,-20,0,-4); s.addColorStop(0,'#f0f5fb');
  s.addColorStop(1,'#93a4bc'); q.fillStyle=s; q.fill();
 q.beginPath(); q.ellipse(22,-7,15,4,0,0,6.283); const p=q.createLinearGradient(8,0,37,0); p.addColorStop(0,'#dbe2ea');
  p.addColorStop(1,'#5d6672'); intInk(q,p,1.4); q.beginPath(); q.ellipse(22,-7.4,9,2.2,0,0,6.283); q.fillStyle='rgba(50,58,70,.6)';
  q.fill();
 q.restore(); q.beginPath(); q.ellipse(90,-4,7,4.4,.2,0,6.283); intInk(q,'#8c96a4',1.3); q.beginPath();
  q.ellipse(95,-4.4,2.2,3.8,.2,0,6.283); intInk(q,'#22262d',1); q.restore(); } // a goblet on the floor
/** Fallen masonry: dressed blocks and chips, snow blown over them. */
function intHeap(q,x,y,k,sd){ intShadow(q,x,y,66*k); if(intKitPut(q,Math.floor(x/(150*k))%2?'heap':'heap2',x,y+4*k,k))return;
 q.save(); q.translate(x,y); q.scale(k,k); const v=i=>extHash(sd+i*3.1);
 for(const [a,b,w,h,r] of [[-6,-24,32,18,-.2],[22,-20,26,16,.25],[-30,-12,34,20,.12],[4,-6,38,22,-.05],[36,-3,30,18,.16],[-48,0,24,14,
  -.22]])
  pBlock(q,a+v(a)*6,b,w,h,.5+.3*v(b),sd+a,r+(v(w)-.5)*.2);
 for(let i=0;i<14;i++)sumStone(q,-62+v(i+20)*126,2+v(i+40)*4,1.6+v(i)*4,1.2+v(i+9)*2.6,i); sumSnow(q,-20,10,-41,4,sd);
  sumSnow(q,-44,-20,-30,3,3); q.restore(); }
/** A coat stand: a greatcoat and a red cloak still hanging from it, a hat above them. In ink the next one in the hall is nearly bare. */
function intCoats(q,x,y,k,sd){ intShadow(q,x,y,46*k);
 if(intKitPut(q,Math.floor(sd/26)%2?'coats2':'coats',x,y,k))return; q.save(); q.translate(x,y); q.scale(k,k);
 intBars(q,[[[0,0],[0,-160]],[[0,-10],[-22,0]],[[0,-10],[22,0]],[[-26,-144],[-20,-138],[0,-150],[20,-138],[26,-144]]],5,'#5e432e');
  q.beginPath(); q.arc(0,-163,4.6,0,6.283); intInk(q,'#7a583a',1.5);
 const coat=(a,c,n)=>{ const p=()=>{ q.beginPath(); q.moveTo(a-6,-142); q.quadraticCurveTo(a,-146,a+6,-142);
  q.quadraticCurveTo(a+17,-128,a+15,-142+n*.6); q.lineTo(a+18,-143+n); q.quadraticCurveTo(a+6,-137+n,a,-141+n);
   q.quadraticCurveTo(a-8,-136+n,a-17,-141+n); q.lineTo(a-14,-142+n*.6); q.quadraticCurveTo(a-17,-128,a-6,-142); q.closePath(); };
    const f=q.createLinearGradient(a-17,0,a+17,0); f.addColorStop(0,c[0]); f.addColorStop(.5,c[1]); f.addColorStop(1,c[2]);
  p(); intInk(q,f,1.8); q.save(); p(); q.clip(); campGrain(q,a-18,-146,36,n+6,a+40,.3,.12); for(let i=0;i<5;i++){ const b=a-13+i*6.4;
   q.strokeStyle='rgba(0,0,0,.45)'; q.lineWidth=2; q.beginPath(); q.moveTo(a+(b-a)*.4,-134); q.quadraticCurveTo(b,-142+n*.5,b,-140+n);
   q.stroke();
   q.strokeStyle='rgba(255,236,210,.16)'; q.lineWidth=1.2; q.beginPath(); q.moveTo(a+(b-a)*.4+2,-134);
    q.quadraticCurveTo(b+2.4,-142+n*.5,b+2.4,-140+n); q.stroke(); } q.restore(); };
 coat(-19,['#4a5870','#26303f','#10151d'],100); coat(17,['#8a3440','#561d28','#210a10'],88); q.fillStyle='#c39d55'; for(let i=0;i<5;
  i++)q.fillRect(-20,-126+i*13,2,2);
 q.beginPath(); q.ellipse(24,-146,17,4,.22,0,6.283); intInk(q,'#332a24',1.5); q.beginPath(); q.moveTo(15,-148);
  q.quadraticCurveTo(17,-161,26,-160); q.quadraticCurveTo(34,-158,34,-144); q.closePath(); intInk(q,'#40352d',1.5); q.restore(); }

/* ---- shared layers ---- */
/** The night outside: sky, moon, the mountain and its ridge, baked once per screen size (1 canvas px = 1 stage px). */
function intOutsideArt(g){ return intPart('out|'+g.key,12,()=>{ const w=Math.round(VW*1.1),h=Math.max(140,Math.round(g.J-g.T));
 const {c,q}=intCanvas(w,h,1);
 const sill=h-g.U*.3; intFade(q,0,0,w,h,0,h-g.U,0,sill,[[0,'#0d1c38'],[.5,'#22406b'],[.86,'#5a7ba6'],[1,'#8aa4c4']]);
 const mx=w*(PORTRAIT?.47:.41),my=h-g.U*.74,mr=clamp(g.U*.05,10,22),hl=q.createRadialGradient(mx,my,mr*.4,mx,my,mr*7);
 hl.addColorStop(0,'rgba(228,240,255,.75)'); hl.addColorStop(.2,'rgba(170,205,245,.3)'); hl.addColorStop(1,'rgba(140,180,230,0)');
 q.fillStyle=hl; q.fillRect(0,0,w,h); q.fillStyle='#eef5ff'; q.beginPath(); q.arc(mx,my,mr,0,6.283); q.fill();
 for(let i=0;i<90;i++){ q.fillStyle=`rgba(232,244,255,${.2+.6*extHash(i*3.3)})`;
  q.fillRect(extHash(i*13.7)*w,h-g.U+extHash(i*5.9)*g.U*.45,1.4,1.4); }
 const m=extMountainCache(Math.max(150,Math.round(g.U*.62)),0),y=sill-m.far.height*.92;
 q.drawImage(m.far,0,y); extDrawPeak(q,m,w*(PORTRAIT?.4:.83),y+6,1); q.drawImage(m.ridge,0,y+m.far.height*.1); return c; }); }
/** A clustered stone pillar, almost black: the layer nearest the camera. */
function intFrontArt(g){ const rock=mineOn();
 return intPart((rock?'mfront|':'front|')+g.key,12,()=>{ const w=PORTRAIT?70:clamp(VW*.12,80,190),y=-70,h=VH+140;
 if(rock)return{c:mineFrontArt(w,h),y,w,h};
 const {c,q}=intCanvas(w,h,1);
 intFade(q,0,0,w*.82,h,0,0,w,0,[[0,'#030406'],[.62,'#0a0d13'],[.8,'#141a23'],[1,'#05070a']]);
 q.fillStyle='rgba(0,0,0,.6)'; for(const f of [.3,.55,.72])q.fillRect(w*f,0,3,h);
 intPoly(q,[[0,h],[0,h*.83],[w*.86,h*.85],[w*.98,h*.9],[w,h]]); q.fillStyle='#06080c'; q.fill();
 q.beginPath(); q.moveTo(0,0); q.lineTo(w,0); q.lineTo(w*.96,h*.15); q.quadraticCurveTo(w*.84,h*.17,w*.82,h*.23); q.lineTo(0,h*.23);
  q.fill();
 return{c,y,w,h}; }); }
