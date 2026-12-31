/* The Hollow Estate · js/village-streets.js
   What the village lanes are made of. They grow with the village a little at a time (villageGrowth): mud in the Hamlet, loose cobbles
   that spread from the Road Gate until it is a Village, then setts laid the same way until every street of the Town is paved. A stone
   lies where it lies: more of them come, none moves. Also the well: where it was dug, the way trodden to it and its small round square.
   Purely cosmetic. Classic script (not a module): loaded after village-craft.js, before village-deco.js draws with it. */
'use strict';
/** hw: half a street, step: a row of setts, n: setts in a row; `wear`: rings of trodden snow beside the lanes (width);
 *  `square`: how far the village has come when the well gets its square. */
const VSETT={hw:.212,step:.08,n:4,cols:['#7d8a98','#6f7d8c','#8894a2','#687585','#778493'],bed:'#465261',kerb:'#97a5b4',
 wear:[.74,.94,1.16,1.4],square:1.5};
/** A line in even steps: [x, y, along x, along y]. */
function vWalkLine(pts,step){ const out=[]; let rest=0;
 for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(l<1e-6)continue;
  const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l; let t=rest; for(;t<l;t+=step)out.push([a[0]+ux*t,a[1]+uy*t,ux,uy]); rest=t-l; }
 return out; }
/** The snow beside the lanes, trodden by more and more feet. */
function vLaneWear(c,lanes){ const S=VSETT.wear,n=Math.round(clamp((villageGrowth()-.6)/1.4,0,1)*S.length);
 for(const l of n?lanes:[])for(const w of S.slice(0,n))vStrokePoly(c,l,w,'rgba(100,100,100,.05)'); }
/** The surface of the lanes: mud, then cobbles, then setts, each as far from the gate as the village has come. */
function vLaneSurface(c,geo,lanes,P){ const g=villageGrowth(),gate=vPt(geo,VSIDE,VMID);
 const far=(x,y)=>Math.hypot(x-gate[0],y-gate[1])+Math.sin(x*3.1+y*2.3)*.16,all=lanes.flat().reduce((m,p)=>Math.max(m,far(p[0],p[1])),0);
 const mud=.42*clamp(1.6-g,0,1),cob=all*clamp((g-.3)/.7,0,1),pav=g>1?all*(.1+.9*(g-1))+.2:0;
 if(mud)for(const l of lanes)vStrokePoly(c,l,.2,`rgba(96,74,56,${mud.toFixed(3)})`);
 if(cob)vCobbles(c,lanes,villageRng(villageHash('lanecobbles')),false,(x,y)=>far(x,y)<=cob);
 if(pav)vPaintSetts(c,P.setts=P.setts||vLaySetts(lanes,(x,y,q)=>far(x,y)+q<pav)); }
/** Lay the setts of all lanes as far as `ok` says (once for a ground, not for each of its sheets): rows across, a kerb on both sides.
 *  Where lanes meet, the longest goes on through. Every stone draws its own numbers whether it is laid or not, so none ever moves. */
function vLaySetts(lanes,ok){ const V=VSETT,HW=V.hw,r=villageRng(villageHash('setts')),laid=/** @type {number[][]} */([]);
 const o={cols:V.cols.map(()=>new Path2D()),lit:new Path2D(),ink:new Path2D(),kerb:new Path2D(),snow:new Path2D(),
  beds:/** @type {number[][][]} */([])};
 const quad=(p,q)=>q.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
 const near=(L,x,y,m)=>L.some(p=>Math.abs(p[0]-x)<m&&Math.abs(p[1]-y)<m&&Math.hypot(p[0]-x,p[1]-y)<m);
 for(const l of [...lanes].sort((a,b)=>b.length-a.length)){ const mine=[],others=lanes.filter(m=>m!==l).flat(),ends=[l[0],l[l.length-1]];
  vWalkLine(l,V.step).forEach(([x,y,ux,uy],i)=>{ const nx=-uy,ny=ux,off=i%2?.5:0,meet=near(laid,x,y,HW*2.2);
   const at=(m,h)=>[x+nx*m+ux*h,y+ny*m+uy*h],end=ends.find(e=>Math.hypot(x-e[0],y-e[1])<HW*1.6);
   const back=end?HW-Math.abs((x-end[0])*ux+(y-end[1])*uy):0; // the end of a lane is round, like its bed
   for(let k=0;k<V.n+(i%2);k++){ const w=HW*2/V.n,a=Math.max(-HW,-HW+(k-off)*w)+.005,b=Math.min(HW,-HW+(k-off+1)*w)-.005,m=(a+b)/2;
    const rag=r()*.55,col=(r()*V.cols.length)|0,lit=r()<.34,j=Array.from({length:4},()=>(r()-.5)*.011),[sx,sy]=at(m,0);
    if(!ok(sx,sy,rag)||back>0&&Math.hypot(back,m)>HW*.98||meet&&near(laid,sx,sy,HW))continue;
    const q=[at(a+j[0],.004),at(b+j[1],.004),at(b+j[2],V.step-.006),at(a+j[3],V.step-.006)];
    quad(o.cols[col],q); if(lit)quad(o.lit,q.slice(0,2)); }
   if(i%3===0&&ok(x,y,.1)&&back<HW*.4)for(const e of [-1,1]){ const s=e*(HW+.016),[kx,ky]=at(s,0),L=V.step*3;
    if(near(others,kx,ky,HW+.03))continue;
    const bar=(p,d,x0,x1)=>quad(p,[at(s-d,x0),at(s+d,x0),at(s+d,x1),at(s-d,x1)]); bar(o.ink,.025,-.006,L-.002); bar(o.kerb,.017,0,L-.01); }
   if(i%5===0){ const [t,e,f,rx,ry]=Array.from({length:5},r),[px,py]=at((e<.5?-1:1)*(.08+f*.1),0); // snow left lying
    if(t>.5&&ok(x,y,.1)){ o.snow.moveTo(px+.05+rx*.06,py); o.snow.ellipse(px,py,.05+rx*.06,.02+ry*.02,0,0,6.283); } }
   if(ok(x,y,.25))mine.push([x,y]); });
  if(mine.length>1)o.beds.push(mine); laid.push(...mine); }
 return o; }
function vPaintSetts(c,o){ const V=VSETT; c.save(); c.globalAlpha=.9; for(const l of o.beds)vStrokePoly(c,l,V.hw*2-.03,V.bed); c.restore();
 o.cols.forEach((p,i)=>{ c.fillStyle=V.cols[i]; c.fill(p); });
 c.strokeStyle='rgba(222,234,248,.2)'; c.lineWidth=.011; c.stroke(o.lit);
 c.fillStyle='rgba(24,33,45,.8)'; c.fill(o.ink); c.fillStyle=V.kerb; c.fill(o.kerb); c.fillStyle='rgba(206,220,236,.34)'; c.fill(o.snow); }
/** The well's cell of the last few villages asked for, and the cells the usual village leaves free (by orientation). */
const _vWells=new Map(),_vUsual=/** @type {Record<string,any>} */({});
/** The cell of the well. A well stays where it was dug (owner 2026-12-31): the houses are put up once more in the order of their charters
 *  and it is dug anew only when one of them, or its lane, takes the place. First choice: by a lane of the usual village, once it stands.
 *  `P`: the lanes of the village as it is now. */
function vWellCell(houses,portrait,seed,P){ const own=villageData().owned,at=id=>own.indexOf(id)<0?99:own.indexOf(id);
 const ids=Object.keys(houses).sort((a,b)=>at(a)-at(b)||(a<b?-1:1)),key=seed+portrait+ids.map(id=>id+houses[id]);
 if(_vWells.has(key))return _vWells.get(key);
 const U=_vUsual[portrait]=_vUsual[portrait]||villagePaths(VDEFAULT,portrait),so={}; let well='';
 const inside=c=>c.x>=2&&c.x<=VGRID-3&&c.y>=2&&c.y<=VGRID-3,room=c=>!U.occ.has(c.k)&&!U.cells.has(c.k)&&vNextTo(c,U.cells);
 const far=(c,Q)=>Math.min(...[...Q.cells].map(k=>{ const [x,y]=k.split(',').map(Number); return Math.hypot(x-c.x,y-c.y); }));
 ids.forEach((id,i)=>{ so[id]=houses[id]; if(!i&&ids.length>1)return; const Q=i===ids.length-1?P:villagePaths(so,portrait);
  if(well&&!Q.occ.has(well)&&!Q.cells.has(well))return;
  const all=vFreeCells(Q,seed),lamps=vLampCells(all,Q,''),ok=all.filter(c=>inside(c)&&!lamps.has(c.k));
  const by=ok.filter(room).map(c=>({c,d:far(c,Q)})).filter(o=>o.d<3.2).sort((a,b)=>a.d-b.d||a.c.r-b.c.r)[0];
  well=((by&&by.d<1.5&&by.c)||ok.find(c=>vNextTo(c,Q.cells))||(by&&by.c)||{k:''}).k; });
 if(_vWells.size>8)_vWells.clear(); _vWells.set(key,well); return well; }
/** The way to the well, trodden in the snow from the nearest lane: soft, no lane of its own. */
function vWellTrail(c,P,[x,y]){ let to=null,d=1e9;
 for(const k of P.cells){ const [a,b]=k.split(',').map(q=>+q+.5+VMARGIN),q=Math.hypot(a-x,b-y); if(q<d){ d=q; to=[a,b]; } }
 if(!to)return; const m=[(x+to[0])/2+(to[1]-y)*.12,(y+to[1])/2+(x-to[0])*.12],line=vSmoothLine([[x,y+.06],m,to]),r=vSpotRng(x,y);
 for(const w of [.44,.32,.2])vStrokePoly(c,line,w,'rgba(70,84,104,.13)');
 vWalkLine(line,.115).forEach(([a,b,ux,uy],i)=>{ const s=(i%2?1:-1)*.05; c.fillStyle='rgba(40,54,76,.34)'; c.beginPath();
  c.ellipse(a-uy*s+(r()-.5)*.03,b+ux*s,.036,.022,Math.atan2(uy,ux),0,6.283); c.fill(); }); }
/** The square round the well at (x, y): setts in rings inside a kerb, seen a little from above like the houses. */
function vWellSquare(c,x,y){ const V=VSETT,r=villageRng(villageHash('square')),ring=(a,b,q0,q1,col)=>{ c.fillStyle=col; c.beginPath();
  c.arc(0,0,q1,a,b); c.arc(0,0,q0,b,a,true); c.fill(); };
 c.save(); c.translate(x,y-.06); c.scale(.82,.59); c.fillStyle='rgba(28,38,52,.5)'; c.beginPath(); c.arc(.02,.05,.66,0,6.283); c.fill();
 c.fillStyle=V.bed; c.beginPath(); c.arc(0,0,.63,0,6.283); c.fill();
 for(let k=0;k<6;k++){ const q=.1+k*.085,n=Math.round(q*60); for(let i=0;i<n;i++){ const a=(i+k%2*.5)/n*6.283;
  ring(a,a+6.283/n-.012/q,q,q+.074,V.cols[(r()*4)|0]); } }
 for(let i=0;i<22;i++)ring(i/22*6.283,(i+1)/22*6.283-.03,.585,.63,V.kerb);
 c.restore(); }
