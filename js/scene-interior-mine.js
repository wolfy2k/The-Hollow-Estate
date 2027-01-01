/* The Hollow Estate · js/scene-interior-mine.js
   The Drowned Mine, drawn with the estate's perspective model (scene-interior.js): hewn rock walls, the timbered roof, rails and
   sleepers on the floor, timber-set doorways, and the live layer (mirror water, ripples, drips, glinting ore, the great wheel).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is in the mine. */
function mineOn(){ return intOn()&&place().narr==='mine'; }
/* Palettes: rock = wall colour, vein = ore colour, wood = timber, wet = share of the floor under water (0..1). */
Object.assign(INT_PAL,{
 adit:{rock:[92,98,110],vein:'170,205,225',wood:['#3d2c1f','#251a12','#5f4631'],wet:.22,ice:.9},
 drift:{rock:[78,80,88],vein:'120,214,214',wood:['#3a2a1e','#21170f','#5a412d'],wet:.45,ice:0},
 stope:{rock:[72,84,90],vein:'110,226,220',wood:['#38291d','#20160f','#57402c'],wet:.35,ice:0},
 orevault:{rock:[76,82,100],vein:'190,222,245',wood:['#33282a','#1c1516','#54424a'],wet:.12,ice:0},
 chapel:{rock:[98,88,78],vein:'240,206,140',wood:['#46301f','#291b11','#6d4c31'],wet:.1,ice:0},
 sump:{rock:[58,74,80],vein:'96,200,196',wood:['#2f2820','#191510','#4a3f31'],wet:1,ice:0},
 wheel:{rock:[70,74,92],vein:'150,225,235',wood:['#35291f','#1d1610','#564231'],wet:.8,ice:0}});
Object.assign(INT_ROOMS,{
 adit:{wall:['tallies','tools','sidedrift'],small:['lamp','sprags'],near:['cartnear','timbers'],lit:true},
 drift:{wall:['sidedrift','oreface','lagging','tools'],small:['lamp','sprags'],near:['spoil','timbers','cartnear'],lit:true},
 stope:{wall:['oreface','lagging','oreface','sidedrift'],small:['lamp','crystals'],near:['spoil','barrel'],lit:true},
 orevault:{wall:['bullion','oreface','bullion'],small:['lamp','crystals'],near:['ingots','crate'],lit:true},
 chapel:{wall:['altar','votives','guildbanner','lagging','memorial','votives','guildbanner','lagging','memorial'],
 small:['lamp','votives'],near:['candles','candles'],lit:true},
 sump:{wall:['pump','sidedrift','oreface'],small:['sprags','crystals'],near:['timbers','barrel'],lit:false},
 wheel:{wall:['oreface','pump','oreface'],small:['lamp','crystals'],near:['spoil'],lit:true}});
/** Which look a chamber of the mine wears. */
function mineLook(r){ return{boss:'wheel',entrance:'adit',curio:'stope',treasure:'orevault',rest:'chapel',empty:'sump'}[r.type]||'drift'; }

/* ---- rock ---- */
/** Height of the rock face at a lattice point: two sizes of bump, so facets catch the light in clumps. */
function mineBump(i,j,sd){ const n=(a,b,k)=>extHash(a*3.17+b*7.93+sd*k);
 const u=i/3.2,v=j/3.2,a=Math.floor(u),b=Math.floor(v),fu=u-a,fv=v-b;
 const big=(n(a,b,1.3)*(1-fu)+n(a+1,b,1.3)*fu)*(1-fv)+(n(a,b+1,1.3)*(1-fu)+n(a+1,b+1,1.3)*fu)*fv;
 return big*2.1+n(i,j,2.7)*.8; }
/** Hewn rock filling x0..x0+w, y0..y1: lit facets, ink in the deep folds, pick marks, damp. */
function* mineRock(q,x0,w,y0,y1,col,cell,sd){ const nx=Math.ceil(w/cell)+2,ny=Math.ceil((y1-y0)/cell)+2;
 const P=(i,j)=>[x0+(i-.5+(extHash(i*5.1+j*9.7+sd)-.5)*.8)*cell,y0+(j-.5+(extHash(i*8.3+j*3.9+sd*2)-.5)*.8)*cell];
 q.save(); q.beginPath(); q.rect(x0,y0,w,y1-y0); q.clip(); q.lineWidth=1;
 for(let j=0;j<ny;j++,yield)for(let i=0;i<nx;i++){ const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);
  const h=[mineBump(i,j,sd),mineBump(i+1,j,sd),mineBump(i+1,j+1,sd),mineBump(i,j+1,sd)],cool=extHash(i*2.1+j*6.7+sd)*.08;
  /** @type {any[][]} */ const tris=[[[a,b,c],(h[1]-h[0])*.34+(h[2]-h[1])*-.42],[[a,c,d],(h[2]-h[3])*.34+(h[3]-h[0])*-.42]];
  for(const [t,s] of tris){
   const v=clamp(.74-Number(s)*.62,.2,1.5); intPoly(q,t); const f=intMix([col[0]*(1-cool),col[1],col[2]*(1+cool)],v);
   q.fillStyle=f; q.fill(); q.strokeStyle=v<.42?'rgba(5,7,11,.8)':f; q.lineWidth=v<.42?1.7:1; q.stroke(); }
  if(h[0]>h[3]+.9){ q.strokeStyle='rgba(225,236,248,.2)'; q.lineWidth=1.2; q.beginPath(); q.moveTo(a[0],a[1]); q.lineTo(b[0],b[1]);
   q.stroke(); } }
 for(let k=0;k<w*(y1-y0)/5200;k++){ const x=x0+extHash(sd+k*3.7)*w,y=y0+extHash(sd+k*8.1)*(y1-y0),n=3+(extHash(k+sd)*4|0);
  q.strokeStyle='rgba(8,10,14,.5)'; q.lineWidth=1.5; q.beginPath(); // a row of pick marks
  for(let m=0;m<n;m++){ q.moveTo(x+m*6,y+m*1.5); q.lineTo(x+m*6-5,y+m*1.5+11); } q.stroke();
  q.strokeStyle='rgba(220,232,244,.13)'; q.lineWidth=1; q.beginPath();
  for(let m=0;m<n;m++){ q.moveTo(x+m*6+1.4,y+m*1.5); q.lineTo(x+m*6-3.6,y+m*1.5+11); } q.stroke(); }
 q.restore(); }
/** The wall of a chamber: rock, seams of ore, seeping water, and the timbered roof. */
function* mineWall(q,W,g,p,seed){ const H=g.J-g.T,top=g.top-g.T,U=g.U;
 yield* mineRock(q,0,W,0,H+2,p.rock,clamp(U*.075,17,34),seed+3);
 for(let i=0;i<W/46;i++){ const x=extHash(seed+i*2.1)*W,y=top+extHash(seed+i*4.7)*U,r=24+extHash(i*9.1+seed)*80;
  const m=q.createRadialGradient(x,y,1,x,y,r),c=extHash(i*6.3)>.3?'4,7,12,.34':'150,190,200,.1';
  m.addColorStop(0,`rgba(${c})`); m.addColorStop(1,`rgba(${c.replace(/,[^,]*$/,',0')})`); q.fillStyle=m; q.fillRect(x-r,y-r,r*2,r*2); }
 for(let i=0;i<W/60;i++){ const x=extHash(seed+i*6.1)*W,y=top+U*(.1+.3*extHash(i*3.3+seed)),l=U*(.2+.4*extHash(i+seed)); // seeping water
  intFade(q,x,y,2+extHash(i*2.2)*3,l,0,y,0,y+l,[[0,'rgba(150,205,215,0)'],[.3,'rgba(150,205,215,.2)'],[1,'rgba(150,205,215,0)']]); }
 for(let i=0;i<Math.ceil(W/420);i++)mineSeam(q,extHash(seed*1.3+i*5.9)*W,top+U*(.1+.2*extHash(i+seed)),U*.5,p.vein,seed+i*7,.55);
 yield; intTexture(q,0,0,W,H+2,.62); yield; mineRoof(q,W,top,p.wood,U,seed);
 intFade(q,0,H-U*.22,W,U*.22+2,0,H-U*.22,0,H,[[0,'rgba(3,5,9,0)'],[1,'rgba(3,5,9,.5)']]); }
/** Roof: lagging boards in the dark behind heavy cap beams, rock dust sifting between them. */
function mineRoof(q,W,top,wood,U,seed){ const h=U*.085; q.fillStyle='#06080b'; q.fillRect(0,0,W,top+h*.4);
 for(let x=-10,i=0;x<W;x+=34,i++){ const v=extHash(seed+i*3.1); q.fillStyle=v>.5?'#18120d':'#100c09'; q.fillRect(x,0,31,top+h*(.2+v*.5));
  q.fillStyle='rgba(170,130,90,.1)'; q.fillRect(x,0,1.6,top); }
 intFade(q,0,top,W,h,0,top,0,top+h,[[0,wood[2]],[.35,wood[0]],[1,wood[1]]]); q.save(); q.beginPath(); q.rect(0,top,W,h); q.clip();
 q.strokeStyle='rgba(8,5,3,.5)'; q.lineWidth=1; for(let i=0;i<W/24;i++){ const x=extHash(seed+i*7.3)*W,y=top+extHash(i*2.9+seed)*h;
  q.beginPath(); q.moveTo(x,y); q.quadraticCurveTo(x+30,y+extHash(i)*5-2,x+70,y); q.stroke(); } q.restore();
 for(let x=W*.04,i=0;x<W;x+=U*.62,i++){ const w=h*.95;
  intPoly(q,[[x-w/2,top-h*.5],[x+w/2,top-h*.5],[x+w*.42,top+h*1.35],[x-w*.42,top+h*1.35]]); // beam ends
  intInk(q,wood[0],1.8); q.strokeStyle='rgba(8,5,3,.6)'; q.lineWidth=1; q.beginPath(); q.ellipse(x,top+h*.5,w*.26,h*.34,0,0,6.283);
  q.ellipse(x,top+h*.5,w*.12,h*.16,0,0,6.283); q.stroke(); }
 q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(-4,top,W+8,h);
 intFade(q,0,top+h,W,h*3,0,top+h,0,top+h*4,[[0,'rgba(2,3,7,.76)'],[1,'rgba(2,3,7,0)']]); }
/** The way of a seam and its forks from (x,y), downward: [x, y, half its width] with pinches and swellings. */
function mineSeamRuns(x,y,len,sd){ const r0=clamp(len*.017,1.7,4.4),runs=[],br=[[x,y,1.35+extHash(sd)*.5,len,1]];
 while(br.length&&runs.length<9){ const [bx,by,an,l,w]=br.shift(),n=Math.max(6,Math.round(l/11)),m=runs.length*17.3+sd,pts=[];
  let px=bx,py=by,a=an;
  for(let i=0;i<=n;i++){ const u=i/n,h=extHash(m+i*3.7); pts.push([px,py,r0*w*Math.pow(1-u,.6)*(.3+1.25*h*h)]);
   a+=(h-.5)*1.5+(an-a)*.42; const st=l/n*(.6+.8*extHash(m+i*5.9)); px+=Math.cos(a)*st; py+=Math.sin(a)*st;
   if(w>.35&&i>1&&i<n-2&&extHash(m*2+i*7.7)>.83)br.push([px,py,an+(extHash(i+m)>.5?1:-1)*(.5+.5*h),l*(.25+.3*h),w*.6]); }
  runs.push(pts); }
 return runs; }
/** A seam of ore in the rock: a dark split that wanders and forks, metal in it in broken lumps, flecks of it in the stone beside. */
function mineSeam(q,x,y,len,col,sd,a=1){ const runs=mineSeamRuns(x,y,len,sd); q.save(); q.globalAlpha=a; q.lineJoin='round';
 const band=(pts,k,o,e)=>{ q.beginPath(); pts.forEach((p,i)=>q[i?'lineTo':'moveTo'](p[0]-p[2]*k*(.7+.6*extHash(i*3.1+sd))-e+o,p[1]));
  [...pts].reverse().forEach((p,i)=>q.lineTo(p[0]+p[2]*k*(.7+.6*extHash(i*4.7+sd))+e+o,p[1])); q.closePath(); q.fill(); };
 q.fillStyle='rgba(3,6,10,.74)'; for(const pts of runs)band(pts,1.5,1,1.1);
 runs.forEach((pts,r)=>{ for(let i=0;i<pts.length-1;){ const v=extHash(sd+r*9.1+i*2.3),n=2+Math.floor(v*4);
  const lump=pts.slice(i,i+n); i+=n-(v>.3?1:0);
  if(lump.length<2||v<.14)continue; q.fillStyle=`rgba(${col},${(.34+.34*v).toFixed(2)})`; band(lump,.95,0,.2);
  if(v>.45){ q.fillStyle='rgba(240,252,255,.5)'; band(lump,.2,-lump[0][2]*.35,.1); } } });
 for(let i=0;i<len/9;i++){ const pts=runs[i%runs.length],p=pts[Math.floor(extHash(sd+i*4.1)*pts.length)],s=.8+1.5*extHash(sd+i*6.3);
  const fx=p[0]+(extHash(sd+i*2.9)-.5)*len*.17,fy=p[1]+(extHash(sd+i*8.3)-.5)*len*.07;
  intPoly(q,[[fx-s,fy],[fx,fy-s*1.3],[fx+s*1.1,fy-.2],[fx+.2,fy+s]]); q.fillStyle=`rgba(${col},.42)`; q.fill(); }
 q.restore(); return runs; }
/** Ore crystals growing from (x,y): inked facets fanning around `ang`. */
function mineCrystals(q,x,y,r,ang,n,col,sd){ const C0=col.split(',').map(Number); q.save(); q.lineJoin='round';
 for(let i=n-1;i>=0;i--){ const o=(i%2?1:-1)*Math.ceil(i/2),a=ang+o*.34+(extHash(sd+i)-.5)*.24,
  l=r*(1-Math.abs(o)*.2)*(.78+.36*extHash(sd*3+i)),w=l*.36;
  const ca=Math.cos(a),sa=Math.sin(a),X=x+o*r*.14,P=(t,s)=>[X+ca*l*t-sa*w*s,y+sa*l*t+ca*w*s];
  intPoly(q,[P(0,-.4),P(.72,-.5),P(1,-.04),P(.64,.5),P(0,.4)]); intInk(q,intMix(C0,.62),2.2);
  intPoly(q,[P(0,-.4),P(.72,-.5),P(.7,0),P(0,.02)]); q.fillStyle=intMix(C0,.95); q.fill();
  intPoly(q,[P(.72,-.5),P(1,-.04),P(.7,0)]); q.fillStyle=intMix(C0,1.35); q.fill(); intPoly(q,[P(.7,0),P(1,-.04),P(.64,.5)]);
   q.fillStyle=intMix(C0,.8); q.fill();
  q.strokeStyle='rgba(245,253,255,.7)'; q.lineWidth=1; q.beginPath(); q.moveTo(...P(.04,-.34)); q.lineTo(...P(.7,-.45));
   q.lineTo(...P(.97,-.04)); q.stroke(); }
 q.restore(); }

/* ---- floor and water ---- */
/** Trodden rock with a cart track along the party's line. Pools are laid on top per room (minePool). */
function* mineFloor(g,look,S){ const p=INT_PAL[look],mx=VW*.34,x=-mx,w=VW+mx*2,y=g.J-1,h=VH+64-y,{c,q}=intCanvas(w,h,S),r=p.rock;
 q.translate(-x,-y); intFade(q,x,y,w,h,0,y,0,y+h,[[0,intMix(r,.34)],[.5,intMix(r,.52)],[1,intMix(r,.3)]]);
 const sM=g.sAt(VH+66); // flat slabs, each a lit plate in perspective
 for(let i=0;i<150;i++){ if(i%40===39)yield;
  const s=1+(sM-1)*Math.pow(extHash(i*3.7),1.5),yy=g.yAt(s),k=(yy-g.Hz)/(g.J-g.Hz),b=(16+extHash(i*7.1)*44)*k,
  X=x+extHash(i*5.3)*w;
  const v=.42+.36*extHash(i*9.9),e=b*(.16+.1*extHash(i));
   intPoly(q,[[X-b,yy],[X-b*.5,yy-e],[X+b*.6,yy-e*.9],[X+b,yy],[X+b*.4,yy+e*.8],[X-b*.6,yy+e]]);
  q.fillStyle=intMix(r,v); q.fill(); q.strokeStyle='rgba(5,7,11,.6)'; q.lineWidth=1.3; q.stroke();
  q.strokeStyle='rgba(215,228,240,.12)'; q.lineWidth=1; q.beginPath(); q.moveTo(X-b*.5,yy-e+1); q.lineTo(X+b*.6,yy-e*.9+1); q.stroke(); }
 yield; mineTrack(q,g,p); yield;
 intTexture(q,x,y,w,h,.62); yield;
 intFade(q,x,y,w,h,0,y,0,y+(FLOOR-g.J)*.5+10,[[0,'rgba(2,3,7,.74)'],[1,'rgba(2,3,7,0)']]);
 intFade(q,x,FLOOR+10,w,VH+64-FLOOR,0,FLOOR+10,0,VH+60,[[0,'rgba(3,4,8,0)'],[1,'rgba(3,4,8,.72)']]);
 return{c,x,y,w,h}; }
/** Cart track: sleepers across, two worn rails along the wall, where the estate lays its carpet. */
function mineTrack(q,g,p){ const a=PORTRAIT?g.sAt(FLOOR-24):1+(g.sF-1)*.66,b=PORTRAIT?g.sAt(FLOOR+24):1+(g.sF-1)*1.26;
 const X=(u,s)=>g.C+u*g.spr(s),st=PORTRAIT?24:62,n=Math.ceil(VW*.9/st)+2,ya=g.yAt(a),yb=g.yAt(b),d=yb-ya;
 for(let i=-n;i<n;i++){ if(extHash(i*3.3)>.93)continue; const u=i*st,o=(extHash(i*7.1)-.5)*6,w=st*.36;
  intPoly(q,[[X(u,a)+o,ya-d*.16],[X(u+w,a)+o,ya-d*.16],[X(u+w,b)-o,yb+d*.2],[X(u,b)-o,yb+d*.2]]);
   intInk(q,extHash(i)>.5?p.wood[0]:p.wood[1],1.5);
  q.strokeStyle='rgba(215,180,140,.16)'; q.lineWidth=1.2; q.beginPath(); q.moveTo(X(u,a)+o+1,ya-d*.16); q.lineTo(X(u,b)-o+1,yb+d*.2);
   q.stroke(); }
 for(const [y,t] of [[ya+d*.06,3.6],[yb-d*.06,5.4]]){ q.fillStyle='rgba(2,3,6,.6)'; q.fillRect(-VW*.34,y+t*.7,VW*1.68,t*.9);
  q.fillStyle=INT_INK; q.fillRect(-VW*.34,y-t/2-1.2,VW*1.68,t+2.4); q.fillStyle='#6a5146'; q.fillRect(-VW*.34,y-t/2,VW*1.68,t);
  q.fillStyle='rgba(225,235,245,.5)'; q.fillRect(-VW*.34,y-t/2,VW*1.68,t*.34); } }
/** The room mirrored in its standing water: the baked wall upside down, cut to pools, laid on the floor row by row in its perspective
 *  (so mineWater only sways it: no steps down the sides). */
function* minePool(g,look,seed,wall,S){ const wet=INT_PAL[look].wet,W=g.xR-g.xL,h=Math.min(VH+40-g.J,g.U*.8),s=Math.min(1,S),
 {c,q}=intCanvas(W,h,s);
 q.save(); q.translate(0,h); q.scale(1,-1); q.globalAlpha=.8; q.drawImage(wall,0,0,wall.width,wall.height,0,h-(g.J-g.T),W,g.J-g.T);
  q.restore();
 q.globalAlpha=1; intFade(q,0,0,W,h,0,0,0,h,[[0,'rgba(18,66,76,.34)'],[.5,'rgba(12,50,60,.6)'],[1,'rgba(6,28,36,.86)']]);
 yield; const m=intCanvas(W,h,s),n=wet>=.8?0:Math.round(3+wet*12); m.q.fillStyle='#000';
 if(!n)m.q.fillRect(0,0,W,h);
 for(let i=0;i<n;i++){ const f=extHash(seed+i*5.7),y=h*(.06+.86*f),k=.5+f,rx=W*(.07+.12*extHash(seed*2+i))*k,x=extHash(seed+i*2.9)*W;
  for(let j=0;j<5;j++){ m.q.beginPath(); // a pool: overlapping flat lobes
   m.q.ellipse(x+(j-2)*rx*.42,y+(extHash(i*3+j+seed)-.5)*h*.06,rx*(.5+.3*extHash(j+i*7)),h*(.035+.035*extHash(j*3+i))*k,0,0,6.283);
    m.q.fill(); } }
 q.globalCompositeOperation='destination-in'; q.drawImage(m.c,0,0,W,h); q.globalCompositeOperation='source-over';
 yield; const mx=VW*.34,w2=VW+mx*2,o=intCanvas(w2,h,s),n2=Math.ceil(h*s); o.q.setTransform(1,0,0,1,0,0);
 for(let r=0;r<n2;r++){ if(r%90===89)yield; const f=g.spr(g.sAt(g.J+(r+.5)/s));
  o.q.drawImage(c,0,r,c.width,1,(g.C+(g.xL-g.C)*f+mx)*s,r,W*f*s,1); }
 c.width=c.height=m.c.width=m.c.height=0; return{c:o.c,x:-mx,W:w2,h}; }

/* ---- live ---- */
/** Standing water: the mirrored room in strips that sway a little, lamp light broken on it, rings where drips land. */
function mineWater(ctx,t,g,P,art){ const A=art.pool; if(!A)return;
 const rm=reducedMotion(),n=PORTRAIT?34:56,ky=A.c.height/A.h;
 ctx.save(); ctx.globalAlpha=.82;
 const at=y=>-P*g.spr(g.sAt(g.J+y))*g.wf+(rm?0:Math.sin(t*1.1+y*.09)*(.7+y*.014)),h=A.h/n; // how far a row has moved
 for(let i=0;i<n;i++){ const y=h*i,a=at(y),k=(at(y+h)-a)/h; // each strip leans to meet the next one
  ctx.save(); ctx.transform(1,0,k,1,a-k*(g.J+y),0);
  ctx.drawImage(A.c,0,y*ky,A.c.width,Math.min(h*ky,A.c.height-y*ky),A.x,g.J+y,A.W,h+.3); ctx.restore(); }
 ctx.restore(); ctx.save(); ctx.globalCompositeOperation='screen';
 art.flames.forEach((L2,i)=>{ if(L2.pf)return; // a lamp on the wall: its light lies on the water in broken bars
  for(let k=0;k<9;k++){ const y=g.J+8+k*k*1.6+k*5; if(y>VH)break;
   const f=g.spr(g.sAt(y)),x=g.C+(L2.x-g.C)*f-P*f*g.wf+(rm?0:Math.sin(t*2.2+k*1.9+i)*(1.5+k*.5));
   const w=(16+k*5)*(rm?1:.75+.25*Math.sin(t*3.1+k*2.3+i)),a=.3*(1-k/9)*(.35+.65*Math.min(1,INT_PAL[art.look].wet*1.6));
   ctx.fillStyle=`rgba(255,176,88,${a})`; ctx.beginPath(); ctx.ellipse(x,y,w,1.5+k*.28,0,0,6.283); ctx.fill(); } });
 ctx.restore(); if(!rm)mineDrips(ctx,t,g,P,art); }
/** Drops fall from the roof at fixed places; each leaves two rings on the water. */
function mineDrips(ctx,t,g,P,art){ const n=PORTRAIT?4:7,wet=INT_PAL[art.look].wet; if(wet<.15)return;
 for(let i=0;i<n;i++){ const per=3.2+extHash(i*3.1)*3.4,u=((t+extHash(i*7.7)*per)%per)/per,
  s=1+(g.sF*1.12-1)*(.12+.8*extHash(i*5.3+art.seed)),f=g.spr(s);
  const x=g.C+(g.xL+extHash(i*9.1+art.seed)*(g.xR-g.xL)-g.C)*f-P*f*g.wf,y=g.yAt(s),fall=.16;
  if(u<fall){ const q=u/fall,yy=g.top+(y-g.top)*q*q; ctx.fillStyle='rgba(190,230,240,.6)'; ctx.fillRect(x-.7,yy-9*q,1.4,3+9*q); continue;
   }
  const v=(u-fall)/(1-fall)*2.2; for(const o of [0,.22]){ const r=v-o; if(r<=0||r>1)continue;
   ctx.strokeStyle=`rgba(185,230,238,${(1-r)*.5})`; ctx.lineWidth=1.2; ctx.beginPath();
    ctx.ellipse(x,y,4+r*34*f,(4+r*34*f)*.22,0,0,6.283); ctx.stroke(); } } }
/** Ore in the walls answers the lamps: a few slow four-pointed glints and a breath of light round each crystal. */
function mineGlints(ctx,t,g,P,art){ if(!art.glints.length)return; ctx.save(); ctx.globalCompositeOperation='screen';
 const rm=reducedMotion(),col=INT_PAL[art.look].vein;
 art.glints.forEach((o,i)=>{
  const x=o.x-P*g.wf,p=rm?.5:Math.pow(Math.max(0,Math.sin(t*.9+i*2.1)),6),R0=o.r*(1.5+.3*Math.sin(rm?0:t*.8+i));
  const gl=ctx.createRadialGradient(x,o.y,1,x,o.y,R0); gl.addColorStop(0,`rgba(${col},.26)`); gl.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=gl; ctx.fillRect(x-R0,o.y-R0,R0*2,R0*2); if(p<.05)return;
  const l=o.r*.34*p,gx=x+(extHash(i*3.3)-.5)*o.r*.7,gy=o.y+(extHash(i*7.9)-.5)*o.r*.7; ctx.fillStyle=`rgba(240,253,255,${p})`;
  for(const [a,b] of [[l,1.1],[1.1,l]]){ ctx.beginPath(); ctx.ellipse(gx,gy,a,b,0,0,6.283); ctx.fill(); } });
 ctx.restore(); }
/** The great wheel of the boss chamber: baked once, turning slowly in its slot. It stands still once the Perkmistr is down. */
function mineWheel(ctx,t,g,P,art){ const w=art.wheel; if(!w)return;
 const R0=w.r,A=intPart('wheel|'+g.key,12,()=>mineWheelArt(R0)),x=w.x-P*g.wf,y=w.y,still=reducedMotion()||mineWheelStill();
 ctx.save(); ctx.beginPath(); ctx.rect(x-R0*1.2,g.top,R0*2.4,g.J-g.top+2); ctx.clip();
 ctx.translate(x,y); ctx.rotate(still?.3:t*.16); ctx.drawImage(A.c,-A.s/2,-A.s/2,A.s,A.s); ctx.restore();
 if(still)return; ctx.save(); ctx.globalCompositeOperation='screen'; // water off the buckets
 for(let i=0;i<16;i++){ const f=(t*(.5+extHash(i)*.4)+extHash(i*3.7))%1,px=x-R0*(.55+.42*extHash(i*5.1)),py=y+R0*.1+f*f*(g.J-y);
  ctx.fillStyle=`rgba(170,225,235,${.5*(1-f)})`; ctx.fillRect(px,py,1.6,6+f*12); } ctx.restore(); }
function mineWheelStill(){ const r=EXP.map.rooms.find(a=>a.type==='boss'); return !!(r&&r.cleared); }
function mineWheelArt(R0){ const s=R0*2.2,{c,q}=intCanvas(s,s,intRes()),n=10,wd=['#4a3524','#2b1e14','#6b4d34']; q.translate(s/2,s/2);
 q.lineCap='butt';
 const ring=(r,lw)=>{ for(const [w,col] of [[lw+4,INT_INK],[lw,wd[0]],[lw*.2,'rgba(225,185,135,.28)']]){ q.strokeStyle=String(col);
  q.lineWidth=Number(w);
  q.beginPath(); q.arc(0,0,r,0,6.283); q.stroke(); } };
 for(let i=0;i<n*2;i++){ q.save(); q.rotate(i*Math.PI/n);
  intPoly(q,[[R0*.8,-R0*.05],[R0*1.04,-R0*.12],[R0*1.04,-R0*.07],[R0*.8,R0*.02]]); // buckets
  intInk(q,wd[2],1.8); q.restore(); }
 for(let i=0;i<n;i+=1){ q.save(); q.rotate(i*Math.PI*2/n); q.beginPath(); q.rect(0,-R0*.035,R0*.86,R0*.07); intInk(q,i%2?wd[0]:wd[1],2);
  q.fillStyle='rgba(225,185,135,.16)'; q.fillRect(R0*.1,-R0*.03,R0*.74,1.6); q.restore(); }
 ring(R0*.9,R0*.085); ring(R0*.74,R0*.05); for(let i=0;i<n*2;i++){ const a=(i+.5)*Math.PI/n; q.fillStyle='#8d97a6'; q.beginPath();
  q.arc(Math.cos(a)*R0*.9,Math.sin(a)*R0*.9,R0*.016,0,6.283); q.fill(); }
 q.beginPath(); q.arc(0,0,R0*.17,0,6.283); intInk(q,'#39404c',2.4); q.beginPath(); q.arc(0,0,R0*.08,0,6.283); intInk(q,'#6c7787',2);
  return{c,s}; }
/** Everything of the mine that moves, between the wall and the party. */
function mineLive(ctx,t,g,P,art){ mineWater(ctx,t,g,P,art); mineGlints(ctx,t,g,P,art); }

/* ---- doorways ---- */
/** Opening of a doorway: the estate's lancet, or the mine's splayed timber set. Appends to the path unless `fresh`. */
function intDoorShape(g,x,hw,y,DF,fresh=true){ if(!mineOn())return doorArch(g,x,hw,y,DF,fresh);
 if(fresh)g.beginPath(); const b=hw*.86;
 g.moveTo(x-hw,DF); g.lineTo(x-b,y); g.lineTo(x+b,y); g.lineTo(x+hw,DF); g.closePath(); }
/** A timber set (two raking legs, a heavy cap, wedges, a lamp hook) round a plank gate with iron straps. */
function mineDoorArt(f,l,x,T,w,h,DF,seed){ const hw=w/2,b=hw*.86,R0=INT_RIM*1.5;
 f.save(); intDoorShape(f,x,hw,T,DF); f.clip(); f.fillStyle='#04060a'; f.fillRect(x-hw,T,w,h);
  // the next gallery: sets running into the dark
 for(let i=0;i<4;i++){ const k=1-.2*i,yy=T+h*.07*i,bb=DF-h*.05*i; f.strokeStyle=`rgb(${62-i*13},${48-i*10},${36-i*7})`;
  f.lineWidth=Math.max(2,hw*.13*k);
  f.beginPath(); f.moveTo(x-hw*k,bb); f.lineTo(x-b*k,yy+4); f.lineTo(x+b*k,yy+4); f.lineTo(x+hw*k,bb); f.stroke(); }
 const cg=f.createRadialGradient(x,DF-h*.42,1,x,DF-h*.42,h*.3); cg.addColorStop(0,'rgba(255,186,96,.5)');
  cg.addColorStop(1,'rgba(255,150,60,0)');
 f.fillStyle=cg; f.fillRect(x-hw,T,w,h); f.fillStyle='#ffe2a6'; f.beginPath(); f.arc(x,DF-h*.42,1.8,0,6.283); f.fill(); f.restore();
 const leg=s=>{ intPoly(f,[[x+s*hw,DF+6],[x+s*b,T-2],[x+s*(b+R0),T-2],[x+s*(hw+R0+3),DF+6]]); intInk(f,s<0?'#4b3625':'#34251a',2.2);
  f.strokeStyle='rgba(8,5,3,.55)'; f.lineWidth=1; for(let i=1;i<4;i++){ const o=R0*i/4; f.beginPath(); f.moveTo(x+s*(b+o),T);
   f.quadraticCurveTo(x+s*(b+o+3),T+h*.5,x+s*(hw+o),DF+4); f.stroke(); }
  f.strokeStyle='rgba(232,192,142,.24)'; f.beginPath(); f.moveTo(x+s*(b+1.5),T); f.lineTo(x+s*(hw+1.5),DF+4); f.stroke(); };
 leg(-1); leg(1); const cy0=T-R0*1.25; intPoly(f,[[x-b-R0*1.7,cy0+1],[x+b+R0*1.7,cy0-1],[x+b+R0*1.5,T+3],[x-b-R0*1.5,T+3]]);
  intInk(f,'#57402c',2.4);
 intFade(f,x-b-R0,cy0+1,w+R0,R0*.4,0,cy0,0,cy0+R0*.4,[[0,'rgba(240,205,160,.3)'],[1,'rgba(240,205,160,0)']]);
 for(const s of [-1,1]){ f.fillStyle='#8d97a6'; f.beginPath(); f.arc(x+s*(b+R0*.5),T-R0*.5,2.4,0,6.283); f.fill(); }
 l.save(); intDoorShape(l,x,hw,T,DF); l.clip(); l.fillStyle='#0c0805'; l.fillRect(x-hw,T,w,h); const n=w>70?8:6,pw=w/n;
 for(let i=0;i<n;i++){ const v=extHash(seed*7+i*3.1); l.fillStyle=intMix([84,62,44],.5+.42*v); l.fillRect(x-hw+i*pw+.8,T,pw-1.6,h);
  doorGrain(l,x-hw+i*pw+.8,T,pw-1.6,h,seed*13+i); l.fillStyle='rgba(235,195,145,.12)'; l.fillRect(x-hw+i*pw+.8,T,1,h); }
 l.lineCap='butt'; for(const s of [-1,1]){ const xa=x+s*hw*.06,xb=x+s*hw*.96; // a Z of braces on each leaf
  intBars(l,[[[xa,T+h*.2],[xb,T+h*.2]],[[xa,T+h*.82],[xb,T+h*.82]],[[xb,T+h*.24],[xa,T+h*.78]]],h*.034,'#3d2c1e');
  for(const k of [.2,.82])for(let i=0;i<3;i++)doorStud(l,x+s*hw*(.2+.3*i),T+h*k); }
 l.fillStyle='#050302'; l.fillRect(x-1.4,T,2.8,h);
  intFade(l,x-hw,T,w,h,0,T,0,DF,[[0,'rgba(2,3,6,.7)'],[.3,'rgba(2,3,6,.1)'],[1,'rgba(2,6,9,.5)']]); l.restore(); }
/** Nearest layer: a raking prop and a shoulder of rock, almost black. */
function mineFrontArt(w,h){ const {c,q}=intCanvas(w,h,1); q.beginPath(); q.moveTo(0,0); q.lineTo(w,0);
 for(let i=0;i<=22;i++){ const f=i/22,e=f<.2?1-.5*f/.2:f>.84?.5+.5*(f-.84)/.16:.5; q.lineTo(w*(e-.1+.13*extHash(i*3.7)),h*f);
  } q.lineTo(0,h); q.closePath();
 q.fillStyle='#05070b'; q.fill(); q.strokeStyle='rgba(90,120,135,.22)'; q.lineWidth=2; q.stroke();
 intPoly(q,[[w*.5,h],[w*.62,0],[w*.84,0],[w*.74,h]]); q.fillStyle='#0b0a0a'; q.fill(); q.strokeStyle='rgba(150,115,80,.2)';
  q.lineWidth=2; q.stroke(); return c; }
