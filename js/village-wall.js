/* The Hollow Estate · js/village-wall.js
   The old wall that joins the Road Gate and runs into the woods on both sides. It follows the village: a Hamlet has what the years
   left of it (gaps, fallen stones, snow on the stumps) and closes the gaps with stakes, one with each building (villageStakes); a
   Village has it mended; a Town has it high, with battlements and a tower on either side. In between the masons go on piece by
   piece from the gate (villageWallWork), never at the very start.
   Painted into the ground (villageDrawTerrain), upright across the map, sideways from top to bottom.
   Purely cosmetic: nothing to tap, no rule reads it. Classic script (not a module): loaded after village-growth.js. */
'use strict';
/** Height in cells per stage; `pitch`: how often a pier (Village) or a merlon (Town) comes; `tower`: cells from the gate;
 *  `arch`: half the way through the gate; `seen`: cells from the gate until the woods hide it (sideways, upright);
 *  `heap`: where the Hamlet gathers the fallen stones, in road coordinates (sideways, upright).
 *  `deck`: how high the planks of the scaffold are (sideways, upright), `block`: how far before it a stone is dressed. */
const VWALL={h:[.42,.45,.56],row:.078,thick:.23,low:.72,face:.11,len:5.4,chunk:.6,pier:1.02,merlon:.2,tower:2.15,arch:.3,
 seen:[3.3,2.7],heap:[[VE+1.1,VMID-1.5],[VE+1.62,VMID+1.4]],
 deck:[.19,.225],block:.14};
/** What is left standing in the Hamlet, on the two sides of the gate: [cells from the gate, part of the full height]. */
const VRUIN=[[[0,1],[.3,.95],[.5,.62],[.72,.4],[.86,.14],[1,0],[1.2,0],[1.3,.5],[1.5,.85],[1.95,.92],[2.15,.55],[2.35,.5],[2.5,.1],[2.8,0],
  [2.95,.35],[3.2,.8],[3.9,.7],[4.2,.2],[5.5,.5]],
 [[0,1],[.2,.82],[.42,.42],[.8,.3],[1.05,.6],[1.5,.72],[1.62,.15],[1.75,0],[2.1,0],[2.25,.3],[2.4,.78],[2.9,.95],[3.2,.5],[4,.3],[5.5,.6]]];
/** The gaps of the ruin in the order the Hamlet closes them with stakes, one with each building: [side, from, to], cells from the gate. */
const VGAPS=[[0,.66,1.36],[1,.32,1.02],[1,1.54,2.32],[0,2.26,3.02]];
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
/** The wall as things for the painter, in short pieces so that the trees stand before and behind it. From the gate outwards some pieces
 *  are already those of the next stage (villageWallWork); a scaffold stands where the builders are now, clear of `stand`. */
function vWallItems(geo,stand=[]){ const out=/** @type {any[]} */([]),stage=villageStage(),W=VWALL,p=geo.portrait;
 const work=villageWallWork(),see=W.seen[p?1:0],own=villageStakes(),whole=[0,0]; // whole: cells mended on each side
 for(const s of [0,1]){ const to=work*(see+.9)-(s?.3:0),at=d=>stage+(d+W.chunk/2<to?1:0); let site=false; // one side a little behind
  for(let d=0;d<W.len;d+=W.chunk){ const a=vWallAt(p,s,d)[1],b=vWallAt(p,s,d+W.chunk)[1];
   if(at(d)>stage)whole[s]=d+W.chunk;
   out.push({t:'wall',stage:at(d),after:at(d+W.chunk),s,d,p,clean:own>0&&d<see,sortY:Math.max(a,b)});
   if(!site&&d&&at(d-W.chunk)>at(d)&&d<see){ site=true; out.push(vWallSite(p,s,d,stand)); } }
  if(stage===2){ const [x,y]=vWallAt(p,s,W.tower); out.push({t:'wall',tower:true,s,p,x,y:y+.04,sortY:y+(p?.05:.75)}); } }
 for(const [s,from,to] of VGAPS.slice(0,Math.max(0,own-1))){ const a=Math.max(from,whole[s]);
  if(to-a<.2)continue; // stone takes their place
  const y=Math.max(vWallAt(p,s,a)[1],vWallAt(p,s,to)[1]); out.push({t:'wall',stakes:true,s,p,d0:a,d1:to,sortY:y+(p?.06:.01)}); }
 // the row they are still at, until the masons come: the last one that is in view (not in the woods nor behind the plate of the gate)
 const row=work?null:out.filter(o=>o.stakes&&o.d1<see&&(p||!o.s||o.d0>1)).pop(); if(row)row.work=true;
 if(own){ const [x,y]=vPt(geo,...W.heap[p?1:0]); out.push({t:'wall',heap:own,x,y,p,sortY:y}); }
 return out; }
/** The builders' scaffold d cells from the gate: outside the wall upright, inside it sideways, not on a lamp, a fence
 *  or the plate of the gate. */
function vWallSite(p,s,d,stand){ const m=p&&s?-1:1; let [x,y]=vWallAt(p,s,s&&!p?Math.max(.95,d+.1):d+.1);
 if(p)y+=.15; else{ x-=.38; y+=.05; }
 const mid=stand.filter(i=>i.t!=='tree').map(i=>i.t==='fence'?[i.x+.5,i.y+.55,.75]:[i.x,i.y,.5]);
 for(let k=0;k<9&&mid.some(i=>Math.abs(i[0]-x)<i[2]&&Math.abs(i[1]-y)<.5);k++)if(p)x+=s?.12:-.12; else y+=.14;
 return {t:'wall',works:true,x,y,p,m,sortY:y+.02}; }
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
  if(low<.62&&!o.clean)vWallRubble(c,X(mid),Y(mid)+.05,low<.3?5:3,r,W.chunk,.16);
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
 const [g,q0,q1,e1]=o.stage?[106,.075,.03,16]:[112,.07,.045,12];
 for(let i=0;i<n;i++){ const [x,y]=at(d0+(i+.5)*(d1-d0)/n),sh=(d1-d0)/n; // the edge stones
  for(const e of [-1,1]){ const v=(r()-.5)*40-(e>0?e1:0),w=q0+r()*q1; c.fillStyle=`rgb(${g+v|0},${g+8+v|0},${g+18+v|0})`;
   c.fillRect(e<0?x-t:x+t-w,y-sh/2+.006,w,sh-.012); } }
 if(!o.stage){ strip(t*.62,t*.4,.05,'#8da0b6'); strip(t*.55,t*.22,.06,'#dbe7f3'); return; }
 const thin=o.stage===2?.6:1; strip(t*.62*thin,t*.5*thin,.03,'#7c90a8'); strip(t*.56*thin,t*.3*thin,.035,'#aebfd1');
 for(let i=0;i<n;i++){ const [a,b,k,l]=[r(),r(),r(),r()]; if(a<.34)continue; const [x,y]=at(d0+(i+.5)*(d1-d0)/n); // lumps of snow
  vkOval(c,x-t*.18+(b-.5)*.04,y,.05*thin+k*.02,.05+l*.03,'#d3dfeb',0); } }
/** A block standing on the top at (x, y), w wide, h high: a merlon, or the head of a pier. Its top is stone with a cushion of snow. */
function vAlongBlock(c,x,y,w,h,deep){ const r=vkRng(x*3,y*3),n=w>.15?2:1,top=y-h-deep;
 const box=(a,b,ww,hh,q,col)=>{ c.fillStyle=col; c.beginPath(); c.roundRect(a,b,ww,hh,q); c.fill(); };
 box(x-w/2-.01,top-.01,w+.02,h+deep+.02,.02,'#161b23');
 for(let i=0;i<n;i++){ const v=(r()-.5)*22|0; c.fillStyle=`rgb(${104+v},${113+v},${125+v})`;
  c.fillRect(x-w/2+i*w/n+.004,y-h,w/n-.008,h-.004); }
 box(x-w/2,top,w,deep,.012,'#7d8b9b'); box(x-w*.44,top+deep*.06,w*.86,deep*.86,deep*.4,'#93a7bd');
 box(x-w*.42,top+deep*.04,w*.72,deep*.62,deep*.3,'#dae5f0'); }
/** A piece of the wall that runs up the screen (sideways map), seen from above and from outside: its snowy top and its outer face. */
function vWallAlong(c,o){ const W=VWALL,{stage,s}=o,r=villageRng(villageHash('wallup'+s+o.d.toFixed(1))),t=W.thick,runs=[],st=.1;
 for(let i=0;i<Math.round(W.chunk/st);i++){ const a=o.d+i*st,h=vAlongHigh(o,a+st/2),q=runs[runs.length-1]; // stretches of one height
  if(q&&Math.abs(q[2]-h)<.001)q[1]=a+st; else runs.push([a,a+st,h]); }
 if(!s)runs.reverse(); // from the back to the front
 for(const [a,b,h] of runs){ if(h<.05)continue; const near=s?b:a;
  const next=vAlongHigh(s&&b>o.d+W.chunk-.01?{...o,stage:o.after}:o,near+(s?st/2:-st/2)); // the piece in front may still be the old one
  for(let d=a+.1;d<b;d+=.2){ const [x,y]=vWallAt(false,s,d); vFoot(c,x+t/2+W.face+.06,y+.02,.26,.17,.3); } // its shadow, away from the moon
  vAlongFace(c,o,a,b,h,r); if(next<h-.01&&(s||near>.05))vAlongEnd(c,o,near,h,next,r); vAlongTop(c,o,a,b,h,r); }
 const ds=[]; for(let i=0;i<W.chunk/W.merlon-.5;i++)ds.push(o.d+(i+.5)*W.merlon); if(!s)ds.reverse();
 if(stage===2)for(const d of ds){ const [x,y]=vWallAt(false,s,d),h=vAlongHigh(o,d);
  vAlongBlock(c,x-t/2+.025,y-h+.03,.07,.05,.06); vAlongBlock(c,x+t/2-.015,y-h+.035,.085,.08,.065); }
 if(stage===1&&Math.floor((o.d+W.chunk)/W.pier)>Math.floor(o.d/W.pier)){ 
  const d=Math.floor((o.d+W.chunk)/W.pier)*W.pier,[x,y]=vWallAt(false,s,d);
  vAlongBlock(c,x+.01,y-vAlongHigh(o,d)+.05,t+.07,.09,.13); }
 const [mx,my]=vWallAt(false,s,o.d+W.chunk/2),low=vWallHigh(stage,s,o.d+W.chunk/2)/W.h[0];
 if(!stage&&low<.62&&!o.clean)vWallRubble(c,mx,my,low<.3?6:3,r,.5,W.chunk*.8); }
/** A tower of the Town's wall. */
function vWallTower(c,o){ const T=VTOWER[o.p?'up':'wide'],im=vTowerPic(o.p); if(!im)return;
 vFoot(c,o.x+.08,o.y,.42,.15,.55); c.save(); c.translate(o.x,o.y); c.scale(o.p&&o.s?-T.q:T.q,T.q); c.translate(-T.at[0],-T.at[1]);
 c.beginPath(); T.o.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); c.clip(); c.drawImage(im,0,0); c.restore();
 for(let i=-2;i<3;i++){ c.fillStyle='rgba(206,222,240,.85)'; c.beginPath();
  c.ellipse(o.x+i*.075,o.y+.025-Math.abs(i)*.018,.07,.024,0,0,6.283); c.fill(); }
 if(o.p)vGlow(c,o.x,o.y-.32,.5,'255,186,88',.16); vWallFlag(c,o); }
/** The Town's colours on its towers. */
function vWallFlag(c,o){ const [dx,h]=o.p?[0,.98]:[.02,.86]; vkTo(c,o.x+dx,o.y-h,1,()=>{
  vkLine(c,[[0,2],[0,-25]],VK.ink,2.6); vkLine(c,[[0,2],[0,-25]],VK.wood[2],1.2);
  vkFill(c,[[1,-25],[9,-27,16,-22.6],[23,-19,29,-21.4],[24,-17],[28,-11.6],[20,-11,14,-13.8],[7,-16.4,1,-13]],'#34587e',1.4);
  vkLine(c,[[3,-22.6],[10,-24,17,-20]],'#6d94bb',1.2); }); }
/** The builders' scaffold, made for those who work there (js/village-toil.js): a deck to stand on with a rail at the back, stones and a
 *  bucket behind the mason's heels, the ladder he climbs, and before it the block another one dresses. `m`: which way they work. */
function vWallWorks(c,o){ const {x,y,m}=o,r=vkRng(x,y),D=VWALL.deck[o.p?1:0]/.0086,W=VK.wood;
 const pole=(a,b,d,e,w)=>{ vkLine(c,[[a,b],[d,e]],VK.ink,w+1.7); vkLine(c,[[a,b],[d,e]],W[2],w);
  vkLine(c,[[a-w*.2,b],[d-w*.2,e]],W[3],w*.4); };
 vFoot(c,x,y,.32,.1,.42); vkTo(c,x,y,.86,()=>{ c.scale(m,1);
  for(const q of [-21,21])pole(q*.94,-3,q*.94,-D-25,2.2); pole(-21,-D-15,21,-D-15,1.8); pole(-22,-D-24,22,-D-24,1.8);
  pole(-19,-4,19,-D+2,1.6); vkSnow(c,-18,-2,-D-25,1.6,r,.4); // the back: posts, rail, a brace
  for(const q of [-22,22])pole(q,1,q,-D,2.8); pole(-28,-D,28,-D,3.8); vkSnow(c,-27,-8,-D-1.8,1.6,r,.3);
  vkStone(c,-26,-D-8.6,10,6.8,r); vkStone(c,-24,-D-15,8,6.4,r);
  vkFill(c,[[-13.6,-D-8],[-6.6,-D-8],[-7.6,-D-1.8],[-12.6,-D-1.8]],W[1],1.2); vkOval(c,-10.1,-D-8,3.5,1.1,'#8d99a6',.9); // mortar
  pole(-37,3,-30,-D-9,1.8); pole(-31,3,-24.6,-D-9,1.8); for(let i=1;i<5;i++)pole(-37+i*1.4,3-i*7,-31+i*1.4,3-i*7,1.1);
  vkStone(c,14,-7,10,7,r); vkStone(c,23,-5.4,8,5.6,r); vkSnow(c,15,23,-7,1.6,r,.4); vkDrift(c,4,34,3.2,.8);
  const f=VWALL.block/.0086; vkStone(c,-7,f-15.4,15,15.4,r); vkLine(c,[[-5,f-13.6],[6,f-13.6]],'rgba(226,236,248,.6)',1.1); // the block
  for(let i=0;i<9;i++)vkOval(c,-12+r()*26,f+1+r()*3.4,.7+r()*.9,.6,i%3?'#8fa0b2':'#cfdae6',0); }); }
/** The Hamlet's stakes: weathered wood, greyer than the timber of the houses. */
const VSTAKE=['#3b2f27','#57483a','#4b3d31','#857260'];
/** One pointed stake with its foot at (x, y), w wide, h high. */
function vWallStake(c,x,y,w,h,r){ const q=w/2,t=(r()-.5)*2.4,k=x-q*.7+t*.8,
  p=[[x-q,y],[x-q+t*.6,y-h+w*.8],[x+t,y-h],[x+q+t*.6,y-h+w*.8],[x+q,y]];
 vkFill(c,p,VSTAKE[r()*3|0],0); vkIn(c,p,()=>{ c.fillStyle='rgba(8,8,14,.34)'; c.fillRect(x+q*.25+t*.4,y-h,w,h);
  vkLine(c,[[x-q*.5,y],[x-q*.5+t*.6,y-h+w]],VSTAKE[3],w*.17); });
 vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.5; c.stroke();
 if(r()<.8)vkFill(c,[[k,y-h+w*.62],[x+t-.6,y-h-3.4,x+q*.62+t*.8,y-h+w*.5],[x+t,y-h+w*.6,k,y-h+w*.62]],VK.ice[2],.7); }
/** Stakes across a gap of the ruin, bound with two rails; sideways the row runs away from the player, propped from outside. */
function vWallStakes(c,o){ const {s,p,d0,d1}=o,r=vkRng(d0*9+s,d1*7),n=Math.round((d1-d0)/(p?.082:.115));
 const row=Array.from({length:n},(_,i)=>vWallAt(p,s,d0+(d1-d0)*(i+.5)/n)).sort((a,b)=>p?a[0]-b[0]:a[1]-b[1]);
 const [a,b]=[row[0],row[n-1]],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],u=q=>[(q[0]-mid[0])*100,(q[1]-mid[1])*100];
 if(p)vFoot(c,mid[0]+.05,mid[1]+.04,(d1-d0)*.55,.09,.5); else for(const [x,y] of row)vFoot(c,x+.17,y+.02,.2,.09,.22);
 vkTo(c,mid[0],mid[1]+(p?.03:0),1,()=>{ const [x0,y0]=u(a),[x1,y1]=u(b);
  const now=o.work&&p?Math.floor(row.length/2):-1; // this one is not all the way in yet
  row.forEach((q,i)=>{ const [x,y]=u(q); vWallStake(c,x,y,p?8:15,(p?37:30)+r()*6+(i===now?5:0),i===now?()=>.9:r);
   if(!p&&i%3===1){ vkLine(c,[[x+25,y+3],[x+5,y-19]],VK.ink,4.6); vkLine(c,[[x+25,y+3],[x+5,y-19]],VSTAKE[1],3); } });
  if(p)for(const h of [11,25])vkBeam(c,x0-4,y0-h+(r()-.5)*2,x1+4,y1-h+(r()-.5)*2,3.6,r,-1);
  if(o.work&&p)for(const [a,b,k] of [[8,15,41],[11,20,45]]){ // the next ones
   vkBeam(c,a,b,a+k,b-1.6,5.4,r,-1); vkSnow(c,a+3,a+k-6,b-3.4,1.4,r,.3); }
  if(p)vkDrift(c,0,(d1-d0)*58,4,.85); else{ c.translate(x1+4,y1); vkDrift(c,0,22,4.4,.85); } }); }
/** The fallen stones, gathered beside the gate; later also timber for the stakes (heap: villageStakes). */
function vWallHeap(c,o){ const r=vkRng(o.x,o.y); vFoot(c,o.x+.03,o.y+.01,.34,.1,.5); vkTo(c,o.x,o.y,1,()=>{
  if(o.heap>1){ for(const x of [17,24,31])vkLog(c,x,-3.4,3.6,r); for(const x of [20.5,27.5])vkLog(c,x,-9.6,3.5,r);
   vkSnow(c,17,31,-12.8,2.4,r); }
  vkCourses(c,-24,11,1,8.4,1,r,11); vkCourses(c,-20,8,-7.2,7.6,1,r,11); if(o.heap>1)vkCourses(c,-14,3,-14.6,7,1,r,10);
  vkSnow(c,o.heap>1?-13:-19,o.heap>1?2:7,o.heap>1?-21.6:-14.8,2.8,r); vkDrift(c,0,40,3.6,.85); }); }
function vWallPiece(c,o){ (o.stakes?vWallStakes:o.heap?vWallHeap:o.works?vWallWorks:o.tower?vWallTower:o.p?vWallAcross:vWallAlong)(c,o); }
