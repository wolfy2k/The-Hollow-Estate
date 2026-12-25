/* The Hollow Estate · js/scene-press.js
   The figure press: heroes and enemies on stage are posed and drawn live, frame by frame, on the GPU (scene-press-gl.js).
   No flipbooks: a figure's parts are drawn once from their vectors into one small texture (pressAtlas; in slices, so no frame
   ever waits for it), and every pose after that only moves a few hundred corners: the rig's own maps (pkHeroMaps,
   scene-paint-rig.js) bend a coarse mesh per part. Each figure on stage owns one canvas (its slot). While a frame is drawn
   the figures only say what they want to look like (pressFigure); the next frame begins by pressing all that changed at once
   (pressRun). Should that ever be slow on some phone, only the poses come less often, never the frames. Where WebGL2 is
   missing the figures stand still (figureSprite) and walk with the plain sway.
   Budgets and the reasons: docs/PERFORMANCE.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PRESS_SLICE=6; // ms of part drawing per frame while a figure on stage still waits for its parts
const PRESS_KEEP=32; // figures whose parts are kept: the party and all foes of a stretch of road (scene-ahead.js)
const PRESS_CELL=26; // mesh step of a bending part (robe, skirt, cape), figure px
/** Part textures by figure name: {t, k: texture px per figure px, box: {part: [x0,y0,w,h, u,v]}, W, H}; t null: still drawing. */
const PATLAS=/** @type {Map<string,any>} */(new Map());
/** Figures on stage: c,g its canvas and k,kg its shadow shape's, fig (what drawSprite draws), sig (what is on them), want (the
 *  latest wish), at (the frame it was wished in). */
const PSLOT=/** @type {Map<string,any>} */(new Map());
const PRESS={frame:0,ms:0,every:1}; // ms: what a pressing takes on average, every: poses change on every n-th frame
/** Is the press usable (WebGL2 here and not lost)? */
function pressOn(){ return !!pglOn(); }
/** The GPU context or the browser's canvases were lost: everything is drawn again on next use. */
function pressLost(){ PATLAS.clear(); for(const s of PSLOT.values())s.sig=''; }
onCanvasesLost(()=>{ for(const s of PSLOT.values())s.sig=''; });
/** A painted picture (an enemy without vectors) as a one-part figure, or null: not loaded, or on file://, where a page may not
 *  hand its pictures to the GPU itself (figureSprite bakes it then). */
const PPIC=/** @type {Record<string,any>} */({});
function pressPicture(src){ if(src in PPIC)return PPIC[src]; const im=IMG[src];
 if(!im||!im.complete||!im.naturalWidth)return null;
 const w=im.naturalWidth,h=im.naturalHeight; return (PPIC[src]={F:{w,h,name:src,pic:im,_still:[{n:'pic'}]},S:null,w,h}); }
/** Its texture. The browser unpacks and scales the picture beside the game (a fetched file, not the <img>: that one is unpacked in
 *  the middle of a frame); where it cannot, a canvas does it. J.bmp: ready to hand over, null: still to come. */
function pressPicJob(F,k){ const W=Math.ceil(F.w*k),H=Math.ceil(F.h*k),J={F,k,box:{pic:[0,0,F.w,F.h,0,0]},W,H,t:null,
  bmp:/** @type {any} */(null)};
 const plain=()=>{ const c=document.createElement('canvas'),g=c.getContext('2d'); c.width=W; c.height=H;
  g.imageSmoothingQuality='high'; g.drawImage(F.pic,0,0,W,H); J.bmp=c; };
 if(location.protocol==='file:'||!window.createImageBitmap){ plain(); return J; }
 fetch(F.pic.src,{cache:'force-cache'}).then(r=>r.blob()).then(b=>createImageBitmap(b,{resizeWidth:W,resizeHeight:H,resizeQuality:'high',
  premultiplyAlpha:'premultiply'})).then(b=>{ J.bmp=b; }).catch(plain);
 return J; }
function pressPicStep(J){ if(!J.bmp)return false; const b=J.bmp; J.bmp=null;
 try{ J.t=pglTexture(b); }catch(e){ PPIC[J.F.name]=null; } // on file:// (see pressPicture)
 if(b.close)b.close(); else b.width=b.height=0; return !!J.t; }
/** Unpack a figure's parts and measure them, for about ms; true when all are known. */
function pressBoxes(F,ms){ const until=performance.now()+ms; F._box=F._box||{};
 for(const n of Object.keys(F.parts))if(!F._box[n]){ if(!pkPartStep(F,n,until))return false; pkBox(F,n); }
 return true; }
/** Lay a figure's parts out in rows of one texture, k texture px per figure px, and start drawing them. */
function pressJob(F,k){ const names=Object.keys(F.parts),wide=Math.max(...names.map(n=>pkBox(F,n)[2]-pkBox(F,n)[0]));
 const W=Math.ceil((wide*1.5+8)*k),box={};
 let x=2,y=2,row=0; const size=n=>{ const b=pkBox(F,n); return [Math.ceil((b[2]-b[0])*k)+4,Math.ceil((b[3]-b[1])*k)+4]; };
 for(const n of names.sort((a,b)=>size(b)[1]-size(a)[1])){ const [w,h]=size(n),b=pkBox(F,n);
  if(x+w>W){ x=2; y+=row+2; row=0; } box[n]=[b[0]-2/k,b[1]-2/k,w/k,h/k,x,y]; x+=w+2; row=Math.max(row,h); }
 const c=document.createElement('canvas'); c.width=W; c.height=y+row+2;
 // willReadFrequently: drawn on the CPU, the right place for thousands of tiny paths
 return {F,k,box,W,H:c.height,c,g:c.getContext('2d',{willReadFrequently:true}),todo:names,part:0,layer:0,t:null}; }
/** Draw parts of a job until ms have passed; true when its texture is ready. */
function pressStep(J,ms){ const t0=performance.now(); if(J.t)return true; if(J.F.pic)return pressPicStep(J); if(!J.c)return false;
 while(J.part<J.todo.length){ const n=J.todo[J.part],b=J.box[n]; if(!pkPartStep(J.F,n,t0+ms))return false; const Ls=pkPart(J.F,n);
  J.g.setTransform(J.k,0,0,J.k,b[4]-b[0]*J.k,b[5]-b[1]*J.k);
  while(J.layer<Ls.length){ pkFillLayer(J.g,Ls[J.layer++],null); if(performance.now()-t0>ms)return false; }
  J.part++; J.layer=0; }
 if(!J.full){ J.full=true; if(performance.now()-t0>1)return false; } // handing it to the GPU is a step of its own
 J.t=pglTexture(J.c); J.c.width=J.c.height=0; J.c=J.g=null; J.F._dec=null; // the points are not needed again
 return !!J.t; }
/** The part texture of figure `name` for a bake height fh, or null while it is being drawn (ms: how long to draw now). */
function pressAtlas(name,F,fh,ms){ let J=PATLAS.get(name); const k=Math.min(1,fh*1.1/F.h),t0=performance.now();
 if(!J&&!F.pic&&!pressBoxes(F,ms))return null; ms-=performance.now()-t0;
 if(!J||J.k<k*.85){ if(J)pglDrop(J.t); PATLAS.delete(name);
  while(PATLAS.size>=PRESS_KEEP){ const [n,o]=PATLAS.entries().next().value; pglDrop(o.t); PATLAS.delete(n); }
  PATLAS.set(name,J=F.pic?pressPicJob(F,k):pressJob(F,k)); }
 else if(ms>0){ PATLAS.delete(name); PATLAS.set(name,J); } // young end
 return pressStep(J,ms)?J:null; }
const pressName=src=>{ const F=PAINTERS[src].F;
 return F.name||(F.name=Object.keys(/** @type {any} */(window).FIG).find(n=>pkFig(n)===F)); };
/** Get the parts of a figure (vectors, or an enemy's painting) ready ahead of need, as a job of scene-ahead.js; fh(): the height
 *  it will be pressed at. */
function pressAhead(src,fh){ aheadJob('figure:'+src,ms=>{ if(!pressOn())return true; const P=PAINTERS[src];
 if(P)return !!pressAtlas(pressName(src),P.F,fh(),ms);
 const p=pressPicture(src); return !p||!!pressAtlas(src,p.F,fh(),ms)||(PPIC[src]?null:true); }); } // null: being unpacked, wait
/** Height a figure drawn h px tall is pressed at: its device pixels and a little over, in steps of 40. */
function pressFH(h,hero){ return clamp(Math.ceil(h*stageDpr()*(hero?1.2:1.1)/40)*40,160,560); }
let PV=new Float32Array(16000),PI=new Uint16Array(24000); // corners (x,y,u,v) and triangles of the figure in hand
/** Add a posed figure's mesh to PV / PI after v corner numbers and n indices (ox, oy: its corner in the sheet, s: sheet px per
 *  figure px); returns the new v and n. */
function pressMesh(J,maps,ox,oy,s,v,n){ const q=[0,0];
 if(v>PV.length-9000){ const a=new Float32Array(PV.length*2),b=new Uint16Array(PI.length*2);
  a.set(PV); b.set(PI); PV=a; PI=b; }
 for(const m of maps){ const b=J.box[m.n]; if(!b)continue; const bend=!!m.xf;
  const nx=bend?Math.max(1,Math.ceil(b[2]/PRESS_CELL)):1,ny=bend?Math.max(1,Math.ceil(b[3]/PRESS_CELL)):1,base=v/4;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){ const x=b[0]+b[2]*i/nx,y=b[1]+b[3]*j/ny;
   if(bend)m.xf(x,y,q); else if(m.T)pkApply(m.T,x,y,q); else{ q[0]=x; q[1]=y; }
   PV[v++]=ox+q[0]*s; PV[v++]=oy+q[1]*s; PV[v++]=(b[4]+b[2]*J.k*i/nx)/J.W; PV[v++]=(b[5]+b[3]*J.k*j/ny)/J.H; }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){ const a=base+j*(nx+1)+i,d=a+nx+1;
   PI[n++]=a; PI[n++]=a+1; PI[n++]=d; PI[n++]=a+1; PI[n++]=d+1; PI[n++]=d; } }
 return [v,n]; }
const PCOL=/** @type {Record<string,number[]>} */({'':[0,0,0,0]}); // css rgba() -> [r,g,b,a] 0..1
function pressCol(s){ return PCOL[s]||(PCOL[s]=(s.match(/[\d.]+/g)||[]).map((v,i)=>i<3?+v/255:+v)); }
const PHUE=/** @type {Record<number,Float32Array>} */({});
/** The hue-rotate() matrix of d degrees, by columns. */
function pressHue(d){ if(PHUE[d])return PHUE[d]; const c=Math.cos(d*Math.PI/180),s=Math.sin(d*Math.PI/180),l=[.213,.715,.072];
 const S=[[-.213,-.715,.928],[.143,.14,-.283],[-.787,.715,.072]],m=new Float32Array(9);
 for(let r=0;r<3;r++)for(let k=0;k<3;k++)m[k*3+r]=l[k]+c*((r===k?1:0)-l[k])+s*S[r][k];
 return (PHUE[d]=m); }
/** The look of a figure as the shader reads it (o: drawSprite options). */
function pressLook(o){ const dim=!!o.dim; return {glow:dim?PCOL['']:pressCol(o.glow||''),warm:pressCol(o.rimWarm||'rgba(255,190,96,.7)'),
 cool:pressCol(o.rimCool||'rgba(140,205,255,.5)'),dir:[Math.sign(o.rimDX||0),Math.sign(o.rimDY||0)],
 hue:pressHue(o.tint?Math.round(o.tint/7)*7:0),
 dim:dim?1:0,down:o.down?1:0,flash:o.flash>0?Math.ceil(o.flash*12)/12:0}; }
/** Phase steps a pose is rounded to, so a figure is pressed again only when it visibly moved. */
const PRESS_STEPS={idle:90,hit:40,run:64,go:128};
/** Figure `src` in the pose and look of drawSprite options o, on the canvas of its slot: {c, FH, pad, cast}. Null when it cannot be
 *  pressed, or (o.waits = true: leave it out of this frame) when it is still to come: its first pressing, or its parts, are due. */
function pressFigure(src,o,h){ if(!pressOn())return null; const P=PAINTERS[src]||pressPicture(src); if(!P)return null;
 const fh=pressFH(h,!!P.S),id=o.slot||src; let s=PSLOT.get(id); if(!s)PSLOT.set(id,s={sig:'',fig:null});
 const pose=P.S&&o.pose||null,kind=pose?Object.keys(pose)[0]:'',at=pose?Math.round(pose[kind]*PRESS_STEPS[kind])/PRESS_STEPS[kind]:0;
 const down=o.down&&!(o.flash>0),look=[src,fh,o.rimWarm,o.rimCool,o.rimDX,o.rimDY,o.glow,o.tint?Math.round(o.tint/7):0,o.dim,down,
  o.flash>0?Math.ceil(o.flash*12):0].join('|');
 s.want={src,P,fh,look,sig:look+'|'+kind+at+'|'+(pose&&pose.part||0),pose:pose?{[kind]:at,part:pose.part}:0,o:{...o,down}};
 s.at=PRESS.frame;
 if(!s.fig||s.src!==src){ o.waits=true; return null; }
 return s.fig; }
/** Press every figure of the last frame whose wish changed. Call it first in a frame. */
function pressRun(){ const f=PRESS.frame++; if(!pressOn())return; const list=[]; let now=f%PRESS.every===0;
 for(const s of PSLOT.values())if(s.at===f&&s.want.sig!==s.sig){ list.push(s); if(s.want.look!==s.look)now=true; } // a new look never waits
 if(!list.length||!now)return;
 let v=0,n=0,x=0,y=0,row=0,W=0,ms=PRESS_SLICE*2; const cells=[],done=[];
 for(const s of list){ const w=s.want,F=w.P.F,t=performance.now(),J=pressAtlas(F.pic?w.src:pressName(w.src),F,w.fh,Math.max(1,ms));
  if(!J){ ms-=performance.now()-t; if(!s.fig&&!s.late){ s.late=true; aheadLate(w.src,PATLAS.has(w.src),/^figure:/); } continue; }
  const fh=w.fh,S=w.P.S,u=S?fh/480:fh/600,pad=Math.round((w.o.glow?104:56)*u),asp=w.P.w/w.P.h,fw=Math.round(fh*asp);
  const cw=Math.max(6,Math.round(72*asp))+12,cell={x,y,w:fw+pad*2,h:fh+pad*2,pad,fw,fh,u,i0:n,n:0,tex:J.t,cw,cx:0,cy:0,o:pressLook(w.o)};
  if(x&&x+cell.w>2048){ x=0; y+=row; row=0; } cell.x=x; cell.y=y; cell.cx=x; cell.cy=y+cell.h;
  [v,n]=pressMesh(J,S?pkHeroMaps(F,S,w.pose):pkStillMaps(F),x+pad+(S&&S.pad||0)*fh/w.P.h,y+pad,fh/w.P.h,v,n);
  cell.n=n-cell.i0; x+=cell.w; W=Math.max(W,x); row=Math.max(row,cell.h+PGL_CAST); cells.push(cell); done.push(s); }
 if(!cells.length)return; const t0=performance.now();
 pglPress(PV.subarray(0,v),PI.subarray(0,n),cells,W,y+row); cells.forEach((c,i)=>pressCopy(done[i],c));
 PRESS.ms+=(performance.now()-t0-PRESS.ms)*.1; PRESS.every=clamp(Math.ceil((PRESS.ms-1)/5),1,4); }
/** Copy a figure's cell and shadow shape from the sheet to its own canvases. */
function pressCopy(s,c){ const cv=/** @type {HTMLCanvasElement} */(PGL.cv),w=s.want;
 if(!s.c){ s.c=document.createElement('canvas'); s.k=document.createElement('canvas');
  s.g=s.c.getContext('2d'); s.kg=s.k.getContext('2d'); pressRoom(s); }
 const put=(k,g,x,y,w2,h,room=w2)=>{ if(k.width!==room||k.height!==h){ k.width=room; k.height=h; }
  g.globalCompositeOperation='copy'; g.drawImage(cv,x,y,w2,h,0,0,w2,h); };
 put(s.c,s.g,c.x,c.y,c.w,c.h);
 put(s.k,s.kg,c.cx,c.cy,c.cw,PGL_CAST,Math.max(200,c.cw)); // roomy: a browser may keep a tiny canvas off the GPU
 s.sig=w.sig; s.look=w.look; s.src=w.src; s.fig={c:s.c,FH:c.fh,pad:c.pad,cast:{c:s.k,w:c.cw,h:72,p:6}}; }
/** Let go of the figures that left the stage longest ago (a new one just came: s). */
function pressRoom(s){ for(const [k,x] of PSLOT){ if(PSLOT.size<=12)return; if(x===s||x.at>=PRESS.frame-2)continue;
 if(x.c)x.c.width=x.k.width=0; PSLOT.delete(k); } }
