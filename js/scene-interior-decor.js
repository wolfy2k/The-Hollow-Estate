/* The Hollow Estate — Ještěd · js/scene-interior-decor.js
   Furniture of the estate rooms: what hangs where between the doors (intPlan), windows, stairs, portraits, sconces, hearth,
   the collapsed passage of a dead end, wreckage on the floor, and the pillars nearest the camera.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Fill the wall between the doors: [{kind,x,w,seed}] in wall px (0 = left corner). */
function intPlan(g,look,seed,doors,deadEnd){ const W=g.xR-g.xL,Q=INT_ROOMS[look],rock=!!INT_PAL[look].rock,sky=!!INT_PAL[look].sky,out=[];
 const pier=rock?'post':sky?'waypost':'pier';
 const busy=doors.map(d=>[d.x-g.xL-d.w/2-16,d.x-g.xL+d.w/2+16]);
 if(deadEnd){ const w=PORTRAIT?W*.4:clamp(VW*.16,90,240),x=W*(PORTRAIT?.72:.76);
 out.push({kind:rock?'cavein':sky?'crag':'ruin',x,w,big:sky?1:0});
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
 busy.forEach(([a,b],i)=>{ if(a>30&&(!i||a-busy[i-1][1]>20))out.push({kind:pier,x:a-2,w:20});
  if(b<W-30)out.push({kind:pier,x:b+2,w:20}); });
 out.sort((a,b)=>(a.last||0)-(b.last||0)); // the stair stands in front of what hangs on the wall
 return out.map(it=>({...it,seed:seed+(it.n||0)*13})); }
function intItem(q,g,look,it,out){
 const f={window:intWindow,portrait:intPortrait,sconce:intSconce,hearth:intHearth,stairs:intStairs,ruin:intRuin,pier:intPier,
  ...INT_PIECES(),...MINE_PIECES(),...SUMMIT_PIECES()}[it.kind];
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
/** Iron sconce with a live candle (the flame itself is drawn per frame by intFlames). */
function intSconce(q,g,it,out){ const k=clamp(g.U/390,.6,1.15),x=it.x,y=g.J-g.T-g.U*.47;
 out.flames.push({x:g.xL+x,y:g.T+y-14*k,k}); q.translate(x,y); q.scale(k,k);
 q.strokeStyle='#0d0f14'; q.lineWidth=4.4; q.beginPath(); q.moveTo(0,26); q.quadraticCurveTo(-14,18,0,6); q.stroke();
 q.beginPath(); q.ellipse(0,28,6,10,0,0,6.283); intInk(q,'#1a1d25',1.2); q.fillStyle='#23262f'; q.fillRect(-9,3,18,4);
 q.fillStyle='#d8cba8'; q.fillRect(-3,-11,6,14); q.fillStyle='rgba(90,70,40,.5)'; q.fillRect(.6,-11,2.4,14); }
/** Cold stone hearth: carved mantel, soot, dead logs, a stag's skull above. */
function intHearth(q,g,it){ const H=g.J-g.T,w=it.w,h=g.U*.37,x=it.x,y=H-h;
 q.fillStyle='rgba(2,3,6,.5)'; q.fillRect(x-w/2-5,y-4,w+10,h+6);
 intFade(q,x-w/2,y,w,h+2,x-w/2,0,x+w/2,0,[[0,'#5a5f69'],[.6,'#3d424d'],[1,'#23272f']]);
 q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(x-w/2,y,w,h+2); q.lineWidth=1; q.strokeStyle='rgba(6,8,12,.6)'; q.beginPath();
 for(let j=1;j<6;j++)for(const s of [-1,1]){ q.moveTo(x+s*w/2,y+h*j/6); q.lineTo(x+s*w*.3,y+h*j/6); } q.stroke();
 q.beginPath(); q.moveTo(x-w*.3,H+2); q.lineTo(x-w*.3,y+h*.45); q.quadraticCurveTo(x,y+h*.16,x+w*.3,y+h*.45); q.lineTo(x+w*.3,H+2);
 q.fillStyle='#040507'; if(it.lit){ const e=q.createRadialGradient(x,H-h*.1,2,x,H-h*.1,h*.62); e.addColorStop(0,'#ffb457');
  e.addColorStop(.35,'#a8481a'); e.addColorStop(1,'#1c0c08'); q.fillStyle=e; }
 q.fill(); q.strokeStyle='rgba(180,190,205,.2)'; q.lineWidth=1.6; q.stroke();
 q.strokeStyle='#2b1d14'; q.lineCap='round'; q.lineWidth=h*.07; q.beginPath(); q.moveTo(x-w*.18,H-4); q.lineTo(x+w*.14,H-h*.12);
 q.moveTo(x+w*.18,H-4); q.lineTo(x-w*.1,H-h*.13); q.stroke();
 q.beginPath(); q.rect(x-w*.58,y-h*.1,w*1.16,h*.12); intInk(q,'#646a76',1.8);
 if(it.lit){ for(const [dx,s] of [[-.4,1],[-.22,.7],[.3,1.15]]){ q.beginPath();
   q.rect(x+w*dx,y-h*(.1+.15*s),w*.1,h*.15*s); intInk(q,s>1?'#6b5a48':'#7d7567',1.4); } return; } // jars on the mantel, no snow
 q.fillStyle='#dfeaf5'; q.beginPath(); q.moveTo(x-w*.56,y-h*.1); q.quadraticCurveTo(x-w*.2,y-h*.17,x+w*.1,y-h*.1); q.fill();
 intSkull(q,x,y-h*.42,w*.09); }
function intSkull(q,x,y,r){ q.translate(x,y); q.scale(r,r); q.strokeStyle='#8b7c62'; q.lineWidth=.22; q.lineCap='round';
 for(const s of [-1,1]){ q.beginPath(); q.moveTo(s*.5,-1); q.bezierCurveTo(s*2.2,-1.4,s*2.9,-3,s*2.1,-4.4);
  q.moveTo(s*2.1,-1.9); q.lineTo(s*1.4,-3.4); q.moveTo(s*2.5,-2.7); q.lineTo(s*3.6,-3.7); q.stroke(); }
 intPoly(q,[[-.9,-1.1],[.9,-1.1],[.4,1.4],[-.4,1.4]]); intInk(q,'#b5a88c',.1);
 q.fillStyle='#0c0a0a'; q.fillRect(-.6,-.5,.4,.5); q.fillRect(.2,-.5,.4,.5); }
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
 q.fillStyle=c; q.fillRect(x-w/2,y,w,h); q.restore(); doorStones(q,x,y,w,h,H,sd%6,11);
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
 const kit=INT_ROOMS[look].near,make={...INT_FLOOR_PIECES(),...MINE_FLOOR_PIECES(),...SUMMIT_FLOOR_PIECES()},flames=[];
 for(const it of plan){ if(!it.big)continue; const x=g.C+(g.xL+it.x-g.C)*g.spr(s); n++;
  if(look==='hall'&&!PORTRAIT&&x<=VW*.5)continue; // the stairs stand there
  const fl=make[kit[(n+seed)%kit.length]](q,x,Y,k,it.seed); if(fl)fl.forEach(a=>flames.push({...a,y:a.y+y-Y,pf:f})); }
 return{c,x:0,y:y-Y,w:VW,h:h+16,f,flames}; }
function intShadow(q,x,y,r){ q.save(); q.translate(x,y); q.scale(1,.16); const g=q.createRadialGradient(0,0,2,0,0,r);
 g.addColorStop(0,'rgba(0,0,0,.7)'); g.addColorStop(1,'rgba(0,0,0,0)'); q.fillStyle=g; q.beginPath(); q.arc(0,0,r,0,6.283); q.fill();
  q.restore(); }
/** Bars of timber: every polyline inked, then coloured. */
function intBars(q,lines,lw,col){ const run=(w,c)=>{ q.strokeStyle=c; q.lineWidth=w; q.lineJoin='round'; q.beginPath();
  lines.forEach(p=>p.forEach(([a,b],i)=>i?q.lineTo(a,b):q.moveTo(a,b))); q.stroke(); }; run(lw+2.6,INT_INK); run(lw,col); }
function intChair(q,x,y,k){ intShadow(q,x,y,52*k); q.save(); q.translate(x,y-12*k); q.rotate(1.45); q.scale(k,k); // toppled
 intBars(q,[[[-16,0],[-18,-84]],[[16,0],[18,-84]],[[-16,-36],[16,-36]],
  [[-18,-58],[18,-58]],[[-18,-80],[18,-80]],[[0,-80],[0,-40]]],5,'#4a3425');
 q.fillStyle='#5a2329'; q.fillRect(-18,-40,36,9); q.restore(); }
function intTable(q,x,y,k){ intShadow(q,x,y,96*k); q.save(); q.translate(x,y); q.scale(k,k);
 intBars(q,[[[-62,0],[-56,-50]],[[58,0],[50,-24]],[[-40,-4],[-38,-48]]],8,'#38271b');
 intPoly(q,[[-82,-60],[70,-30],[74,-18],[-80,-48]]); intInk(q,'#5b402b',2);
 q.fillStyle='rgba(226,238,250,.7)'; q.beginPath(); q.moveTo(-76,-59); q.quadraticCurveTo(-40,-60,-8,-45); q.fill();
 q.beginPath(); q.ellipse(-30,-55,13,4,.2,0,6.283); intInk(q,'#8a8f98',1.5); q.restore(); }
function intHeap(q,x,y,k,sd){ intShadow(q,x,y,60*k);
 for(let i=0;i<15;i++){ const v=extHash(sd+i*3.1),f=i/15,px=x+(extHash(sd*2+i*5.7)-.5)*96*k*(.4+.6*f);
  const py=y-(1-f)*24*k,b=(9+v*13)*k,s=36+v*24;
  intPoly(q,[[px-b,py],[px-b*.5,py-b*.9],[px+b*.6,py-b*.8],[px+b,py]]); intInk(q,`rgb(${s|0},${s+4|0},${s+13|0})`,1.4);
  q.fillStyle='rgba(206,222,240,.42)'; if(i%2)q.fillRect(px-b*.45,py-b*.92,b,2); } }
function intCoats(q,x,y,k){ intShadow(q,x,y,44*k); q.save(); q.translate(x,y); q.scale(k,k);
 intBars(q,[[[0,0],[0,-158]],[[0,-8],[-22,0]],[[0,-8],[22,0]],[[-24,-140],[0,-150],[24,-140]]],5,'#4a3425');
 const coat=(a,c,n)=>{ q.beginPath(); q.moveTo(a-7,-142); q.lineTo(a+7,-142); q.quadraticCurveTo(a+19,-110,a+16,-142+n);
  q.lineTo(a-15,-140+n);
  q.quadraticCurveTo(a-18,-110,a-7,-142); intInk(q,c); q.strokeStyle='rgba(200,210,225,.16)'; q.beginPath(); q.moveTo(a-4,-130);
  q.lineTo(a-6,-146+n); q.stroke(); };
 coat(-19,'#1a212d',98); coat(17,'#32191f',86); q.restore(); }

/* ---- shared layers ---- */
/** The night outside: sky, moon, Ještěd and its ridge, baked once per screen size (1 canvas px = 1 stage px). */
function intOutsideArt(g){ return intPart('out|'+g.key,12,()=>{ const w=Math.round(VW*1.1),h=Math.max(140,Math.round(g.J-g.T));
 const {c,q}=intCanvas(w,h,1);
 const sill=h-g.U*.3; intFade(q,0,0,w,h,0,h-g.U,0,sill,[[0,'#0d1c38'],[.5,'#22406b'],[.86,'#5a7ba6'],[1,'#8aa4c4']]);
 const mx=w*(PORTRAIT?.47:.41),my=h-g.U*.74,mr=clamp(g.U*.05,10,22),hl=q.createRadialGradient(mx,my,mr*.4,mx,my,mr*7);
 hl.addColorStop(0,'rgba(228,240,255,.75)'); hl.addColorStop(.2,'rgba(170,205,245,.3)'); hl.addColorStop(1,'rgba(140,180,230,0)');
 q.fillStyle=hl; q.fillRect(0,0,w,h); q.fillStyle='#eef5ff'; q.beginPath(); q.arc(mx,my,mr,0,6.283); q.fill();
 for(let i=0;i<90;i++){ q.fillStyle=`rgba(232,244,255,${.2+.6*extHash(i*3.3)})`;
  q.fillRect(extHash(i*13.7)*w,h-g.U+extHash(i*5.9)*g.U*.45,1.4,1.4); }
 const m=extMountainCache(Math.max(150,Math.round(g.U*.62)),0),y=sill-m.far.height*.92;
 q.drawImage(m.far,0,y); q.drawImage(m.jested,w*(PORTRAIT?.4:.83)-m.peakX,y+6); q.drawImage(m.ridge,0,y+m.far.height*.1); return c; }); }
/** A clustered stone pillar, almost black: the layer nearest the camera. */
function intFrontArt(g){ const rock=mineOn(),sky=summitOn();
 return intPart((rock?'mfront|':sky?'sfront|':'front|')+g.key,12,()=>{ const w=PORTRAIT?70:clamp(VW*.12,80,190),y=-70,h=VH+140;
 if(rock)return{c:mineFrontArt(w,h),y,w,h}; if(sky)return{c:summitFrontArt(w,h),y,w,h};
 const {c,q}=intCanvas(w,h,1);
 intFade(q,0,0,w*.82,h,0,0,w,0,[[0,'#030406'],[.62,'#0a0d13'],[.8,'#141a23'],[1,'#05070a']]);
 q.fillStyle='rgba(0,0,0,.6)'; for(const f of [.3,.55,.72])q.fillRect(w*f,0,3,h);
 intPoly(q,[[0,h],[0,h*.83],[w*.86,h*.85],[w*.98,h*.9],[w,h]]); q.fillStyle='#06080c'; q.fill();
 q.beginPath(); q.moveTo(0,0); q.lineTo(w,0); q.lineTo(w*.96,h*.15); q.quadraticCurveTo(w*.84,h*.17,w*.82,h*.23); q.lineTo(0,h*.23);
  q.fill();
 return{c,y,w,h}; }); }
