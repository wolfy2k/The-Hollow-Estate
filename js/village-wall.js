/* The Hollow Estate · js/village-wall.js
   The old wall that joins the Road Gate and runs into the woods on both sides. It follows the village stage: a Hamlet has what the
   years left of it (gaps, fallen stones, snow on the stumps), a Village has it mended, a Town has it high, with battlements and a
   tower on either side. Painted into the ground (villageDrawTerrain), upright across the map, sideways from top to bottom.
   Purely cosmetic: nothing to tap, no rule reads it. Classic script (not a module): loaded after village-growth.js. */
'use strict';
/** Height in cells per stage; `pitch`: how often a pier (Village) or a merlon (Town) comes; `tower`: cells from the gate;
 *  `arch`: half the way through the gate. */
const VWALL={h:[.42,.45,.56],row:.078,thick:.23,low:.72,face:.11,len:5.4,chunk:.6,pier:1.02,merlon:.2,tower:2.15,arch:.3};
/** What is left standing in the Hamlet, on the two sides of the gate: [cells from the gate, part of the full height]. */
const VRUIN=[[[0,1],[.3,.95],[.5,.62],[.72,.4],[.86,.14],[1,0],[1.2,0],[1.3,.5],[1.5,.85],[1.95,.92],[2.15,.55],[2.35,.5],[2.5,.1],[2.8,0],
  [2.95,.35],[3.2,.8],[3.9,.7],[4.2,.2],[5.5,.5]],
 [[0,1],[.2,.82],[.42,.42],[.8,.3],[1.05,.6],[1.5,.72],[1.62,.15],[1.75,0],[2.1,0],[2.25,.3],[2.4,.78],[2.9,.95],[3.2,.5],[4,.3],[5.5,.6]]];
/** The gate's own towers, cut out of its picture along their outline: file, outline, foot [x, y], cells a pixel. */
const VTOWER={up:{f:'v-gate-port',at:[112,294],q:.0046,o:[[60,78],[68,65],[80,58],[100,20],[111,0],[122,16],[143,52],[163,68],[158,84],
  [152,92],[153,126],[155,131],[149,145],[149,250],[155,255],[154,280],[140,290],[132,296],[118,299],[100,297],[84,290],[70,278],[70,252],
  [75,245],[75,155],[66,130],[69,95],[64,100],[61,85]]},
 wide:{f:'v-gate',at:[137,488],q:.0054,o:[[74,372],[80,350],[92,338],[105,331],[115,322],[123,309],[129,308],[137,316],[150,330],[167,336],
  [180,348],[188,368],[185,385],[180,398],[181,430],[186,440],[187,460],[181,475],[170,488],[160,496],[140,496],[128,499],[113,495],
  [97,480],[87,462],[87,440],[88,425],[84,402],[77,388]]}};
/** The picture the Town's towers are cut from; null while it is still coming (then the ground is painted again: villageTerrainKey). */
const vTowerPic=portrait=>picOf(`assets/${VTOWER[portrait?'up':'wide'].f}.webp`,vSnowCame);
/** The foot of the wall d cells from the gate on side s (0 = left or up, 1 = right or down), in world cells. */
function vWallAt(portrait,s,d){ const w=Math.sin(d*1.7+s*2)*.05*Math.min(1,d);
 if(portrait)return [VMID+(s?.86+d:-.82-d),VE+1.22-.05*d+w];
 return s?[VE+.34+.03*d+w,VMID+1.12+d]:[VE+.55+.12*d+w,VMID-.42-d]; }
/** How open the ground beside the wall is at road coordinates (u, v), for vClearing: the same at every stage. */
function vWallOpen(portrait,u,v){ const w=VSTYLE.wallClear[portrait?1:0];
 return 1-Math.hypot(Math.max(0,Math.abs(v-VMID)-w.half),Math.max(0,Math.abs(u-w.u)-w.deep))/.7; }
/** How far a point of the map lies outside the wall (cells along the road; below 0 = on the village's side). */
function vWallSide(geo,at){ const [u,v]=vUV(geo,at[0],at[1]),s=v>VMID?1:0,p=geo.portrait;
 const d=Math.max(0,Math.abs(v-VMID)-(p?.84:s?1.12:.42)),w=vWallAt(p,s,d); return u-vUV(geo,w[0],w[1])[0]; }
/** Does the straight step a > b go through the wall anywhere but under the gate's arch? */
function vWallHit(geo,a,b){ const p=vWallSide(geo,a),q=vWallSide(geo,b); if((p<0)===(q<0))return false;
 const k=p/(p-q),v=vUV(geo,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k)[1]; return Math.abs(v-VMID)>VWALL.arch; }
/** A way on the map that never leads through the wall: where it would, it goes round by the Road Gate. Also in the Hamlet: a gap
 *  between the ruins is no road. Every walk passes here (villageWalkOne). */
function vWallWay(geo,pts){ const out=[pts[0]];
 for(let i=1;i<pts.length;i++){ if(vWallHit(geo,pts[i-1],pts[i])){ const gate=[vPt(geo,VE-.1,VMID),vPt(geo,V_U0+.2,VMID)];
   out.push(...(vWallSide(geo,pts[i-1])<0?gate:gate.reverse())); }
  out.push(pts[i]); }
 return out; }
/** How high it stands there now. */
function vWallHigh(stage,s,d){ if(stage)return VWALL.h[stage]; const R=VRUIN[s]; let i=1; while(i<R.length-1&&R[i][0]<d)i++;
 const [a,b]=[R[i-1],R[i]],k=clamp((d-a[0])/(b[0]-a[0]),0,1); return VWALL.h[0]*(a[1]+(b[1]-a[1])*k); }
/** The wall as things for the painter, in short pieces so that the trees stand before and behind it. */
function vWallItems(geo){ const out=[],stage=villageStage(),W=VWALL,p=geo.portrait;
 for(const s of [0,1]){
  for(let d=0;d<W.len;d+=W.chunk){ const a=vWallAt(p,s,d)[1],b=vWallAt(p,s,d+W.chunk)[1];
   out.push({t:'wall',stage,s,d,p,sortY:Math.max(a,b)}); }
  if(stage===2){ const [x,y]=vWallAt(p,s,W.tower); out.push({t:'wall',tower:true,s,p,x,y:y+.04,sortY:y+(p?.05:.75)}); } }
 return out; }
/** One dressed stone, w x h cells, its lower left corner at (x, y): ink, the stone in the greys of the gate, light on its top edge.
 *  `warm` 0..1: the light of the gate's lanterns on it. */
function vStone(c,x,y,w,h,r,warm=0){ const v=(r()-.5)*44,k=(n,g)=>Math.round(clamp((n+v)*(1-warm*.3)+g*warm*.3,0,255));
 c.fillStyle='#161b23'; c.fillRect(x-.007,y-h-.007,w+.014,h+.014);
 c.fillStyle=`rgb(${k(96,255)},${k(103,196)},${k(110,112)})`; c.beginPath(); c.roundRect(x+.004,y-h+.004,w-.008,h-.008,.014); c.fill();
 c.fillStyle='rgba(10,16,26,.3)'; c.fillRect(x+.008,y-h*.34,w-.016,h*.28);
 c.fillStyle='rgba(226,236,246,.2)'; c.fillRect(x+.012,y-h+.008,w-.03,.012); }
/** Snow lying from x0 to x1 on an edge at height y: a soft pillow with a blue underside. */
function vWallSnow(c,x0,x1,y,h,r){ if(x1-x0<.02)return; const n=Math.max(1,Math.round((x1-x0)/.13)),w=(x1-x0)/n;
 const trace=dy=>{ c.beginPath(); c.moveTo(x0-.012,y+dy+.012); c.lineTo(x0,y+dy-h*.55);
  for(let i=0;i<n;i++)c.quadraticCurveTo(x0+(i+.5)*w,y+dy-h*(1.05+q[i]*.5),x0+(i+1)*w,y+dy-h*.6);
  c.lineTo(x1+.012,y+dy+.012);
  for(let i=n;i>0;i--)c.quadraticCurveTo(x0+(i-.5)*w,y+dy+.02+q[i-1]*.03,x0+(i-1)*w,y+dy+.008); c.closePath(); };
 const q=Array.from({length:n},()=>r()); trace(.014); c.fillStyle='rgba(74,96,126,.9)'; c.fill();
 trace(0); c.fillStyle='#dce8f4'; c.fill(); c.strokeStyle='rgba(20,28,40,.5)'; c.lineWidth=.008; c.stroke(); }
/** Stones that fell out of the wall, half in the snow. */
function vWallRubble(c,x,y,n,r,dx,dy){ for(let i=0;i<n;i++){ const a=x+(r()-.5)*dx,b=y+(r()-.3)*dy,w=.06+r()*.07,h=.045+r()*.035;
  vFoot(c,a+w*.55,b,w*1.1,h*.7,.45); c.save(); c.translate(a+w/2,b); c.rotate((r()-.5)*.7); vStone(c,-w/2,0,w,h,r);
  vWallSnow(c,-w/2+.005,w/2-.005,-h+.012,.035,r); c.restore();
  c.fillStyle='rgba(206,222,240,.85)'; c.beginPath(); c.ellipse(a+w/2,b+.008,w*.66,.017,0,0,6.283); c.fill(); } }
/** A piece of the wall that runs across the screen (upright map): courses of stone, seen from the front. */
function vWallAcross(c,o){ const W=VWALL,{stage,s}=o,sg=s?1:-1,r=villageRng(villageHash('wall'+s+o.d.toFixed(1))),row=W.row;
 const X=d=>vWallAt(true,s,d)[0],Y=d=>vWallAt(true,s,d)[1],high=d=>vWallHigh(stage,s,d),end=o.d+W.chunk,mid=o.d+W.chunk/2;
 if(high(mid)>.05||high(o.d)>.05)vFoot(c,X(mid)+.05,Y(mid)+.03,W.chunk*.8,.12,.5);
 const tops=[]; // [x0, x1, y] of every bare top
 for(let k=0;k*row<.72;k++){ const e=end+k%3*.045; let d=o.d+k%3*.045; // no joint runs up through the courses, also between two pieces
  while(d<e-.001){ let w=.115+r()*.07; if(e-d-w<.06)w=e-d; const m=d+w/2,h=high(m)+(stage?0:(r()-.5)*.05);
   if((k+.6)*row<h){ const x=sg>0?X(d):X(d+w),y=Y(m)-k*row; vStone(c,x,y,w,row,r,clamp(1-m/1.1,0,1));
    if((k+1.6)*row>=h)tops.push([x,x+w,y-row]); }
   d+=w; } }
 const xa=Math.min(X(o.d),X(end)),xb=xa+W.chunk;
 if(!stage){ for(const [a,b,y] of tops)vWallSnow(c,a,b,y,.055,r); const low=high(mid)/W.h[0];
  if(low<.62)vWallRubble(c,X(mid),Y(mid)+.05,low<.3?5:3,r,W.chunk,.16);
 }else{ const n=stage===2?W.chunk/W.merlon:4,w=W.chunk/n; // the slabs along the top, and on them snow or a merlon
  for(let i=0;i<n;i++){ const d=o.d+(i+.5)*w,x=X(d)-w/2,y=Y(d)-Math.floor(W.h[stage]/row+.4)*row;
   vStone(c,x,y+.004,w,.06,r,clamp(1-d/1.1,0,1)*.6); vWallSnow(c,x-.005,x+w+.005,y-.05,stage===1?.075:.05,r);
   if(stage===2){ vStone(c,x+w*.19,y-.05,w*.62,.12,r); vWallSnow(c,x+w*.17,x+w*.83,y-.165,.045,r); } } }
 if(stage===1&&Math.floor(end/W.pier)>Math.floor(o.d/W.pier)){ const d=Math.floor(end/W.pier)*W.pier,x=X(d),y=Y(d)+.035; // a pier
  for(let k=0;k<7;k++){ const w=k<2?.22:.18; vStone(c,x-w/2,y-k*row,w,row,r); } vWallSnow(c,x-.11,x+.11,y-7*row,.08,r); }
 if(high(mid)>.05)for(let i=0;i<4;i++){ c.fillStyle='rgba(200,217,236,.8)'; c.beginPath(); // the drift at its foot
  c.ellipse(xa+(i+r())*W.chunk/4,Y(mid)+.012+r()*.012,.09+r()*.06,.02+r()*.016,0,0,6.283); c.fill(); } }
/** The height of the wall that runs up the screen, in whole courses (seen from higher up, it stands lower). */
function vAlongHigh(o,d){ const h=vWallHigh(o.stage,o.s,d)*VWALL.low;
 return o.stage?h:Math.round((h+.02*Math.sin(d*19))/VWALL.row)*VWALL.row; }
/** A filled shape through these points. */
function vWallShape(c,pts,col){ c.fillStyle=col; c.beginPath(); pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
 c.closePath(); c.fill(); }
/** Its outer face from d0 to d1 (cells from the gate), h high: courses along the wall, in the shade of the moon. */
function vAlongFace(c,o,d0,d1,h,r){ const t=VWALL.thick/2,f=VWALL.face*h/.3;
 const K=Math.max(1,Math.round(h/VWALL.row)),n=Math.max(1,Math.round((d1-d0)/.15));
 const at=(d,k)=>{ const [x,y]=vWallAt(false,o.s,d); return [x+t+f*(1-k),y-h*k]; };
 const quad=(a,b,k0,k1,col)=>vWallShape(c,[at(a,k0),at(b,k0),at(b,k1),at(a,k1)],col);
 quad(d0-.012,d1+.012,-.05,1,'#141922');
 for(let k=0;k<K;k++)for(let i=0;i<n;i++){ const w=(d1-d0)/n,a=d0+(i+(k%2?.32:0))*w,b=Math.min(d1,a+w)-.014;
  const v=(r()-.5)*30-(K-k)*4; if(b-a<.02)continue;
  quad(a+.004,b,(k+.08)/K,(k+.9)/K,`rgb(${78+v|0},${86+v|0},${97+v|0})`); } }
/** The end of a standing piece, turned to the player: from height h down to `to`. */
function vAlongEnd(c,o,d,h,to,r){ const t=VWALL.thick,[x,y]=vWallAt(false,o.s,d);
 for(let k=Math.round(to/VWALL.row);(k+.6)*VWALL.row<h;k++){ const m=k%2?.38:.6; vStone(c,x-t/2,y-k*VWALL.row,t*m,VWALL.row,r);
  vStone(c,x-t/2+t*m,y-k*VWALL.row,t*(1-m),VWALL.row,r); } }
/** The top from d0 to d1: the stones along both edges, and the snow between them (thin and torn on the ruin, trodden in the Town). */
function vAlongTop(c,o,d0,d1,h,r){ const t=VWALL.thick/2,n=Math.max(1,Math.round((d1-d0)/.1));
 const at=d=>{ const [x,y]=vWallAt(false,o.s,d); return [x,y-h]; };
 const strip=(l,q,rag,col)=>{ const P=[],Q=[]; for(let i=0;i<=n;i++){ const [x,y]=at(d0+(d1-d0)*i/n);
   P.push([x-l-r()*rag,y]); Q.push([x+q+r()*rag,y]); }
  vWallShape(c,[...P,...Q.reverse()],col); };
 strip(t+.014,t+.014,0,'#161b23');
 for(let i=0;i<n;i++){ const [x,y]=at(d0+(i+.5)*(d1-d0)/n),sh=(d1-d0)/n; // the edge stones
  for(const e of [-1,1]){ const v=(r()-.5)*40-(e>0?12:0),w=o.stage?.06:.07+r()*.045; c.fillStyle=`rgb(${112+v|0},${120+v|0},${130+v|0})`;
   c.fillRect(e<0?x-t:x+t-w,y-sh/2+.006,w,sh-.012); } }
 if(!o.stage){ strip(t*.62,t*.4,.05,'#8da0b6'); strip(t*.55,t*.22,.06,'#dbe7f3'); return; }
 strip(t-.045,t-.05,.02,o.stage===2?'#8497ac':'#93a7bd'); strip(t-.05,t-.085,.02,o.stage===2?'#b9c9da':'#dbe7f3'); }
/** A block standing on the top at (x, y), w wide, h high: a merlon, or the head of a pier. */
function vAlongBlock(c,x,y,w,h,deep){ c.fillStyle='#161b23'; c.fillRect(x-w/2-.01,y-h-deep-.01,w+.02,h+deep+.02);
 c.fillStyle='#6b747f'; c.fillRect(x-w/2,y-h,w,h); c.fillStyle='#e4edf8'; c.fillRect(x-w/2,y-h-deep,w,deep); }
/** A piece of the wall that runs up the screen (sideways map), seen from above and from outside: its snowy top and its outer face. */
function vWallAlong(c,o){ const W=VWALL,{stage,s}=o,r=villageRng(villageHash('wallup'+s+o.d.toFixed(1))),t=W.thick,runs=[],st=.1;
 for(let i=0;i<Math.round(W.chunk/st);i++){ const a=o.d+i*st,h=vAlongHigh(o,a+st/2),q=runs[runs.length-1]; // stretches of one height
  if(q&&Math.abs(q[2]-h)<.001)q[1]=a+st; else runs.push([a,a+st,h]); }
 if(!s)runs.reverse(); // from the back to the front
 for(const [a,b,h] of runs){ if(h<.05)continue; const near=s?b:a,next=vAlongHigh(o,near+(s?st/2:-st/2));
  for(let d=a+.1;d<b;d+=.2){ const [x,y]=vWallAt(false,s,d); vFoot(c,x+t/2+W.face+.06,y+.02,.26,.17,.3); } // its shadow, away from the moon
  vAlongFace(c,o,a,b,h,r); if(next<h-.01&&(s||near>.05))vAlongEnd(c,o,near,h,next,r); vAlongTop(c,o,a,b,h,r); }
 const ds=[]; for(let i=0;i<W.chunk/W.merlon-.5;i++)ds.push(o.d+(i+.5)*W.merlon); if(!s)ds.reverse();
 if(stage===2)for(const d of ds){ const [x,y]=vWallAt(false,s,d),h=vAlongHigh(o,d);
  vAlongBlock(c,x-t/2+.025,y-h+.03,.07,.05,.06); vAlongBlock(c,x+t/2-.015,y-h+.035,.085,.08,.065); }
 if(stage===1&&Math.floor((o.d+W.chunk)/W.pier)>Math.floor(o.d/W.pier)){ 
  const d=Math.floor((o.d+W.chunk)/W.pier)*W.pier,[x,y]=vWallAt(false,s,d);
  vAlongBlock(c,x+.01,y-vAlongHigh(o,d)+.05,t+.07,.09,.13); }
 const [mx,my]=vWallAt(false,s,o.d+W.chunk/2),low=vWallHigh(stage,s,o.d+W.chunk/2)/W.h[0];
 if(!stage&&low<.62)vWallRubble(c,mx,my,low<.3?6:3,r,.5,W.chunk*.8); }
/** A tower of the Town's wall. */
function vWallTower(c,o){ const T=VTOWER[o.p?'up':'wide'],im=vTowerPic(o.p); if(!im)return;
 vFoot(c,o.x+.08,o.y,.42,.15,.55); c.save(); c.translate(o.x,o.y); c.scale(o.p&&o.s?-T.q:T.q,T.q); c.translate(-T.at[0],-T.at[1]);
 c.beginPath(); T.o.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); c.clip(); c.drawImage(im,0,0); c.restore();
 for(let i=-2;i<3;i++){ c.fillStyle='rgba(206,222,240,.85)'; c.beginPath();
  c.ellipse(o.x+i*.075,o.y+.025-Math.abs(i)*.018,.07,.024,0,0,6.283); c.fill(); }
 if(o.p)vGlow(c,o.x,o.y-.32,.5,'255,186,88',.16); }
function vWallPiece(c,o){ (o.tower?vWallTower:o.p?vWallAcross:vWallAlong)(c,o); }
