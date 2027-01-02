/* The Hollow Estate · js/village-craft.js
   The hand that draws the small things of the village (js/village-items.js, js/village-week-art.js): hewn wood, single stones, wrought
   iron, fire, and snow that lies in lumpy pillows like on the trees. Light from the left, one line of ink round everything.
   100 units = one cell, the foot of a thing at (0, 0): draw inside vkTo(). `r` is always a seeded generator (villageRng), so a thing
   looks the same every time the ground is painted. Purely cosmetic. Classic script (not a module): loaded before village-items.js. */
'use strict';
/** Four tones each, from the shade to the lit edge. */
const VK={ink:'#060a12',wood:['#23160d','#46301e','#6a4a2f','#93704b'],stone:['#1b2636','#33445a','#53677f','#7f95ac'],
 iron:['#0c1119','#1d2633','#3a4859','#6d7f93'],ice:['#7f9dbf','#a9c1dc','#cfdff0','#f1f7fe']};
/** Seeded by the place, so that no two neighbours are quite the same. */
const vkRng=(x,y)=>villageRng(villageHash('ia'+Math.round(x*50)+','+Math.round(y*50)));
/** Draw f in units of a hundredth of a cell, its foot at (x, y), s times its size. */
function vkTo(c,x,y,s,f){ c.save(); c.translate(x,y); c.scale(.01*s,.01*s); c.lineJoin='round'; c.lineCap='round'; f(c); c.restore(); }
/** A path of points [x, y] and curves [control x, control y, x, y]. */
function vkPath(c,p,close=true){ c.beginPath();
 p.forEach((q,i)=>{ if(q.length>2)c.quadraticCurveTo(q[0],q[1],q[2],q[3]); else if(i)c.lineTo(q[0],q[1]); else c.moveTo(q[0],q[1]); });
 if(close)c.closePath(); }
function vkFill(c,p,col,w=1.7){ vkPath(c,p); c.fillStyle=col; c.fill(); if(w){ c.strokeStyle=VK.ink; c.lineWidth=w; c.stroke(); } }
function vkLine(c,p,col,w){ vkPath(c,p,false); c.strokeStyle=col; c.lineWidth=w; c.stroke(); }
function vkOval(c,x,y,rx,ry,col,w=1.5){ c.beginPath(); c.ellipse(x,y,rx,ry,0,0,6.283); if(col){ c.fillStyle=col; c.fill(); }
 if(w){ c.strokeStyle=VK.ink; c.lineWidth=w; c.stroke(); } }
/** Paint f only inside the shape p. */
function vkIn(c,p,f){ c.save(); vkPath(c,p); c.clip(); f(); c.restore(); }
/** From the tone a at the point (x0, y0) to b at (x1, y1). */
function vkFade(c,x0,y0,x1,y1,a,b){ const g=c.createLinearGradient(x0,y0,x1,y1); g.addColorStop(0,a); g.addColorStop(1,b); return g; }
function vkWhite(c,y0,y1){ const g=c.createLinearGradient(0,y0,0,y1),W=VK.ice; g.addColorStop(0,W[3]); g.addColorStop(.5,'#c9daec');
 g.addColorStop(1,W[0]); return g; }

/* ---- Snow ---- */
/** Snow lying on something flat from x0 to x1 at height y, h thick: a lumpy pillow, white above and blue below. */
function vkSnow(c,x0,x1,y,h,r,lip=1.2){ const w=x1-x0,n=Math.max(2,Math.round(w/11)),p=[[x0-lip,y+.6]]; let hx=x0;
 for(let i=0;i<n;i++){ const nx=x0+w*(i+1)/n,t=(i+.5)/n,k=h*(1.12-.35*t)*(.78+r()*.44)*Math.min(1,1.5-Math.abs(2*t-1)*.75);
  p.push([hx+(nx-hx)*.12,y-k*1.25,(hx+nx)/2+(r()-.5)*2,y-k]);
  if(i<n-1)p.push([nx-(nx-hx)*.12,y-k*.95,nx,y-k*.82]); hx=nx; }
 p.push([x1+lip*.6,y-h*.8,x1+lip,y+.6]);
 for(let i=n;i>0;i--){ const a=x0+w*i/n,b=x0+w*(i-1)/n; p.push([(a+b)/2,y+.6+h*(.12+r()*.42),b-(i===1?lip:0),y+.5]); }
 vkFill(c,p,vkWhite(c,y-h*1.2,y+h*.5),0); c.strokeStyle='rgba(6,10,18,.55)'; c.lineWidth=.9; c.stroke(); }
/** Snow on the back of something uneven: P its upper edge from left to right, t thick, hanging down by up to d. */
function vkCap(c,P,t,d,r){ const n=P.length,p=[P[0]],ys=P.map(q=>q[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const up=P.map((q,i)=>[q[0],q[1]-t*(i&&i<n-1?.75+r()*.5:.35)]);
 for(let i=0;i<n-1;i++){ const m=mid(up[i],up[i+1]); p.push([up[i][0],up[i][1],m[0],m[1]]); }
 p.push([up[n-1][0],up[n-1][1],P[n-1][0],P[n-1][1]]);
 for(let i=n-1;i>0;i--){ const m=mid(P[i],P[i-1]),e=i%2?.35:1; p.push([m[0],m[1]+d*e*(.7+r()*.6),P[i-1][0],P[i-1][1]+(i>1?d*.3:0)]); }
 vkFill(c,p,vkWhite(c,Math.min(...ys)-t,Math.max(...ys)+d),0); c.strokeStyle='rgba(6,10,18,.55)'; c.lineWidth=.9; c.stroke(); }
/** A drift at the foot of a thing: soft, no line. */
function vkDrift(c,x,w,h=3.4,a=.85){ c.save(); c.translate(x,.8); c.scale(1,h/w); const g=c.createRadialGradient(0,0,0,0,0,w);
 g.addColorStop(0,`rgba(196,212,232,${a})`); g.addColorStop(.55,`rgba(176,196,220,${a*.8})`); g.addColorStop(1,'rgba(176,196,220,0)');
 c.fillStyle=g; c.fillRect(-w,-w,2*w,2*w); c.restore(); }
/** A ball of snow, lit from the upper left. */
function vkBall(c,x,y,rx,ry){ const W=VK.ice;
 vkOval(c,x,y,rx,ry,W[2],0); c.save(); c.beginPath(); c.ellipse(x,y,rx,ry,0,0,6.283); c.clip();
 c.fillStyle=W[1]; vkPath(c,[[x+rx*.55,y-ry*1.1],[x+rx*.75,y+ry*.45,x-rx*.75,y+ry*.62],[x-rx*.6,y+ry*1.3],[x+rx*1.3,y+ry*1.3],
  [x+rx*1.3,y-ry]]); c.fill();
 c.fillStyle=W[0]; vkPath(c,[[x+rx*.98,y-ry*.4],[x+rx*.75,y+ry*.8,x-rx*.4,y+ry*.92],[x,y+ry*1.3],[x+rx*1.3,y+ry*1.2]]); c.fill();
 c.fillStyle=W[3]; c.beginPath(); c.ellipse(x-rx*.34,y-ry*.42,rx*.42,ry*.32,-.5,0,6.283); c.fill(); c.restore();
 vkOval(c,x,y,rx,ry,'',1.6); }

/* ---- Wood ---- */
/** A hewn timber from (x0, y0) to (x1, y1), w thick: a lit edge, a dark edge, grain, a knot; its ends a little uneven. */
function vkBeam(c,x0,y0,x1,y1,w,r,tone=0){ const L=Math.hypot(x1-x0,y1-y0),W=VK.wood,q=w/2,j=()=>(r()-.5)*w*.16;
 c.save(); c.translate(x0,y0); c.rotate(Math.atan2(y1-y0,x1-x0)); // upright beams run from the foot to the top: "above" is their left side
 const p=[[j(),-q+j()],[L*.35,-q+j()*1.5,L*.6,-q+j()],[L+j(),-q+j()],[L+w*.1*r(),0],[L+j(),q+j()],[L*.55,q+j()*1.5,L*.3,q+j()],
  [j(),q+j()],[-w*.1*r(),0]];
 const bar=(y,h,col,a)=>{ c.fillStyle=col; c.globalAlpha=a; c.fillRect(-2,y,L+4,h); c.globalAlpha=1; };
 vkFill(c,p,W[1+tone],0); vkIn(c,p,()=>{ bar(-q,w*.52,W[2+tone],1); bar(-q,w*.17,W[3],.75); bar(q-w*.24,w*.26,W[0],.55);
  const n=Math.max(2,Math.round(w/2.4)); for(let i=0;i<n;i++){ const y=-q+w*(i+.7)/(n+.4),a=L*r()*.4,b=L*(.6+r()*.4);
   vkLine(c,[[a,y+j()],[(a+b)/2,y+j()*2.4,b,y+j()]],'rgba(20,11,6,.62)',.55); }
  if(L>w*3&&r()<.6){ c.globalAlpha=.7; vkOval(c,L*(.25+r()*.5),0,w*.2,w*.13,W[0],0); c.globalAlpha=1; } });
 vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.6; c.stroke(); c.restore(); }
/** The sawn end of a log: bark, pale wood, rings and a crack. */
function vkLog(c,x,y,q,r){ vkOval(c,x,y,q,q*.95,VK.wood[1],1.4); vkOval(c,x-q*.04,y,q*.76,q*.72,'#b08254',0);
 vkOval(c,x-q*.18,y-q*.16,q*.42,q*.36,'#cda274',0); c.strokeStyle='rgba(74,44,22,.75)'; c.lineWidth=.7;
 c.beginPath(); c.ellipse(x,y,q*.42,q*.4,0,0,6.283); c.stroke(); const a=r()*6.283;
 vkLine(c,[[x,y],[x+Math.cos(a)*q*.7,y+Math.sin(a)*q*.68]],'rgba(58,32,14,.9)',.8); }
/** Boards standing side by side inside the shape p, n of them between x0 and x1, y0 the top. */
function vkBoards(c,p,x0,x1,y0,y1,n,r){ const W=VK.wood; vkFill(c,p,W[2],0); vkIn(c,p,()=>{ for(let i=0;i<n;i++){
  const w=(x1-x0)/n,x=x0+w*i;
   c.fillStyle=W[r()<.4?1:2]; c.fillRect(x,y0,w,y1-y0); c.globalAlpha=.5; c.fillStyle=W[3]; c.fillRect(x+.4,y0,w*.16,y1-y0);
   c.globalAlpha=1; vkLine(c,[[x+w*.55,y0+(y1-y0)*r()*.3],[x+w*.6,y1-(y1-y0)*r()*.4]],'rgba(20,11,6,.6)',.5);
   if(i)vkLine(c,[[x,y0],[x,y1]],VK.ink,1); }
  c.fillStyle=vkFade(c,x0,0,x1,0,'rgba(6,10,18,0)','rgba(6,10,18,.5)'); c.fillRect(x0,y0,x1-x0,y1-y0); });
 vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.7; c.stroke(); }
/** A wheel with an iron tyre, spokes and a hub; ry smaller than q: it lies on the ground. */
function vkWheel(c,x,y,q,r,ry=q){ const W=VK.wood,el=(k,col,w)=>{ c.beginPath(); c.ellipse(x,y,q*k,ry*k,0,0,6.283); c.strokeStyle=col;
  c.lineWidth=w; c.stroke(); };
 for(let i=0;i<4;i++){ const a=i*.785+.2+r()*.06,u=Math.cos(a),v=Math.sin(a),P=[[x+u*q*.9,y+v*ry*.9],[x-u*q*.9,y-v*ry*.9]];
  vkLine(c,P,VK.ink,3); vkLine(c,P,W[2],1.5); }
 el(1,VK.ink,5.4); el(1,W[2],2.8); el(1.06,VK.iron[2],1.1); vkOval(c,x,y,q*.24,ry*.24,W[2],1.3); vkOval(c,x,y,q*.09,ry*.09,VK.iron[0],0); }

/* ---- Stone, iron, fire ---- */
/** One stone: uneven corners, a lit upper left, a dark lower right. */
function vkStone(c,x,y,w,h,r,dim=0){ const S=VK.stone,j=k=>(r()-.5)*k,b=Math.min(w,h)*.24,t=1+(r()<.45?0:1)-(dim>r()?1:0),X=x+w,Y=y+h;
 const p=[[x+b+j(1),y+j(1)],[x+w/2,y+j(1.8),X-b,y+j(1)],[X,y,X+j(.8),y+b],[X+j(1),y+h/2,X+j(.6),Y-b],[X,Y,X-b,Y+j(.8)],
  [x+w/2,Y+j(1.2),x+b,Y+j(.8)],[x,Y,x+j(.6),Y-b],[x+j(1),y+h/2,x+j(.8),y+b],[x,y,x+b,y]];
 vkFill(c,p,S[t],0); vkIn(c,p,()=>{ c.fillStyle=S[Math.max(0,t-1)]; c.globalAlpha=.75;
  vkPath(c,[[x-1,Y+1],[x+w*.3,y+h*.62,x+w*.72,y+h*.66],[x+w*.8,y+h*.3,X+1,y-1],[X+1,Y+1]]); c.fill();
  c.globalAlpha=.8; vkLine(c,[[x+1.2,y+h*.62],[x+1,y+1.2,x+w*.62,y+1.2]],S[Math.min(3,t+1)],1.3); });
 vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.5; c.stroke(); }
/** Rows of stones between x0 and x1, from y up to y-h. */
function vkCourses(c,x0,x1,y,h,rows,r,size=13){ for(let k=0;k<rows;k++){ const rh=h/rows,yy=y-rh*(k+1); let x=x0;
  while(x<x1-.5){ let w=size*(.7+r()*.7); if(x1-x-w<size*.5)w=x1-x; vkStone(c,x,yy,w-.4,rh-.3,r,k===0?.6:.25); x+=w; } } }
/** A boulder with its foot at (x, y), w to each side, h high: a lit side, a dark side, a crack, snow on its back. */
function vkRock(c,x,y,w,h,r,snow=1){ const S=VK.stone,j=k=>(r()-.5)*k*w,a=[x-w*.92+j(.1),y-h*.48],b=[x-w*.5+j(.16),y-h*.9],
  t=[x+w*.1+j(.2),y-h],d=[x+w*.64+j(.14),y-h*.76],e=[x+w*.98,y-h*.36],f=[x+w*.16+j(.2),y-h*.42];
 vkFill(c,[[x-w,y],a,b,t,d,e,[x+w,y],[x,y+h*.12,x-w,y]],S[1],0);
 vkFill(c,[[x-w,y],a,b,t,f,[x-w*.12,y+1]],S[2],0); vkFill(c,[a,b,t,f,[x-w*.5,y-h*.46]],S[3],0);
 vkFill(c,[e,[x+w,y],[x+w*.4,y+1],[x+w*.6,y-h*.3]],S[0],0); vkLine(c,[f,[x-w*.12,y-h*.02]],'rgba(6,10,18,.6)',1);
 vkPath(c,[[x-w,y],a,b,t,d,e,[x+w,y],[x,y+h*.12,x-w,y]]); c.strokeStyle=VK.ink; c.lineWidth=1.8; c.stroke();
 if(snow)vkCap(c,[a,b,[(b[0]+t[0])/2,(b[1]+t[1])/2-h*.03],t,d],h*.17,h*.26,r); }
/** A flame h high over (x, y): three tongues, red to white. */
let _vkLean=0; // which way the wind lays a painted flame (vLight): -1, 0, 1
function vkFlame(c,x,y,w,h){ c.save(); c.transform(1,0,-_vkLean*.62,1,_vkLean*.62*y,0);
 const tongue=(k,dx,dy,col)=>{ const W=w*k,H=h*k,b=y+dy;
  vkPath(c,[[x-W*.5,b],[x-W*.62,b-H*.34,x-W*.34+dx,b-H*.62],[x-W*.3,b-H*.42,x-W*.14,b-H*.44],[x-W*.16,b-H*.76,x+W*.1+dx,b-H],
   [x+W*.06,b-H*.68,x+W*.22,b-H*.5],[x+W*.34,b-H*.56,x+W*.36+dx,b-H*.72],[x+W*.66,b-H*.34,x+W*.5,b]]); c.fillStyle=col; c.fill(); };
 tongue(1,0,0,'#c9481a'); tongue(.84,-.3,.2,'#f07f22'); tongue(.62,.2,.6,'#ffb43e'); tongue(.38,.2,1,'#fff0b4');
 for(const [a,b,s] of [[-.5,1.02,.8],[.42,1.14,.7],[.06,1.3,.6]])vkOval(c,x+w*a,y-h*b,s,s,'#ffab4a',0); c.restore(); }
function vkCoal(c,x,y,q){ vkOval(c,x,y,q,q,'#e2571a',0); vkOval(c,x-.5,y-.7,q*.55,q*.55,'#ffb347',0); }
/** An iron rod, w thick, with a glint on its left. */
function vkRod(c,p,w,lit=true){ vkLine(c,p,VK.ink,w+1.5); vkLine(c,p,VK.iron[1],w); if(!lit)return;
 c.save(); c.translate(-w*.22,0); vkLine(c,p,VK.iron[3],Math.max(.5,w*.24)); c.restore(); }
/** An iron band w to each side of x at height y. */
function vkBand(c,x,y,w,h=1.3){ vkFill(c,[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]],VK.iron[1],1.2);
 vkLine(c,[[x-w+.6,y-h*.5],[x+w*.2,y-h*.5]],VK.iron[3],.7); }
