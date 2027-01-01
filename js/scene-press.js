/* The Hollow Estate · js/scene-press.js
   The figure press: heroes and enemies on stage are posed and drawn live, frame by frame, on the GPU (scene-press-gl.js).
   No flipbooks: a figure's parts are drawn once from their vectors into one small texture (pressAtlas; in slices, so no frame
   ever waits for it), and every pose after that only moves a few hundred corners: the rig's own maps (pkHeroMaps,
   scene-paint-rig.js) bend a coarse mesh per part. All figures on stage share one sheet, each has its place on it (its slot):
   one canvas for the graphics chip to turn to, not one per figure. While a frame is drawn the figures only say what they want
   to look like (pressFigure); the next frame begins by pressing all that changed at once (pressRun), those who only breathe
   together, PRESS_BREATH apart. Should that ever be slow on some phone, only the poses come less often, never the frames. Where WebGL2 is
   missing the figures stand still (figureSprite) and walk with the plain sway.
   Budgets and the reasons: docs/PERFORMANCE.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PRESS_SLICE=6; // ms of part drawing per frame while a figure on stage still waits for its parts
const PRESS_KEEP=32; // figures whose parts are kept: the party and all foes of a stretch of road (scene-ahead.js)
const PRESS_CELL=26; // mesh step of a bending part (robe, skirt, cape), figure px
const PRESS_BREATH=45; // ms between two pressings of figures that only breathe: a step of it moves them by a fraction of a pixel
const PRESS_WIDE=1280; // widest row of the sheet, px
/** Part textures by figure name: {t, k: texture px per figure px, box: {part: [x0,y0,w,h, u,v]}, W, H}; t null: still drawing. */
const PATLAS=/** @type {Map<string,any>} */(new Map());
/** Figures on stage: x,y,w,h its place on the sheet (lay: of which layout), fig (what drawSprite draws), sig (what is on it), want
 *  (the latest wish), at (the frame it was wished in). */
const PSLOT=/** @type {Map<string,any>} */(new Map());
// ms: what a pressing takes on average, every: poses change on every n-th frame, breath: when those who breathe were pressed,
// lay: layouts so far
const PRESS={frame:0,ms:0,every:1,breath:0,lay:1};
/** The sheet as the stage draws from it: a copy of the GPU canvas, which not every browser hands out quickly many times a frame. */
const PSHEET=(c=>({c,g:/** @type {CanvasRenderingContext2D} */(c.getContext('2d'))}))(document.createElement('canvas'));
/** Is the press usable (WebGL2 here and not lost)? */
function pressOn(){ return !!pglOn(); }
/** Room for a whole fight on this screen, four heroes and four foes: [w,h] of the canvas. */
function pressRoom(){ const fh=pressFH(L.sprite,true); return [PRESS_WIDE,Math.ceil((fh*1.434+PGL_CAST)*(fh<300?2:2.6)/64)*64]; }
/** Get the press itself ready ahead of need, unseen and without waiting for the driver: a job of scene-ahead.js. */
let _pressSeen=/** @type {(()=>boolean)|null} */(null);
function pressWarm(){ if(PGL.off||PSLOT.size)return true;
 if(!PGL.gl){ const r=(PGL.making||(PGL.making=pglMake())).next(false); if(r.done)PGL.making=null; return r.value===false?null:false; }
 if(!_pressSeen){ _pressSeen=pglRehearse(); pressCopy([{x:0,y:0,rw:64,rh:64}]); return null; }
 return _pressSeen()||null; }
/** Is this figure painted, ready to stand on stage? (One the press cannot take is drawn the other way, at once.) */
function pressHere(src){ const P=PAINTERS[src]; if(!pressOn()||!P&&!pressPicture(src))return true;
 const J=PATLAS.get(P?pressName(src):src); return !!(J&&J.t); }
/** Until these foes are painted, five seconds at most: on a slow phone nobody strikes before he is seen. */
async function pressWait(foes){ const t0=performance.now(),here=u=>pressHere(u.img);
 while(EXP&&!foes.every(here)&&performance.now()-t0<5000)await gsleep(40); }
/** The GPU context or the browser's canvases were lost: everything is drawn again on next use. */
function pressLost(){ PATLAS.clear(); PRESS.lay++; _pressSeen=null; }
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
function pressAtlas(name,F,fh,ms){ if(!figHere(F)){ void figFetch(F); return null; }
 let J=PATLAS.get(name); const k=Math.min(1,fh*1.1/F.h),t0=performance.now();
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
 if(P)return !!pressAtlas(pressName(src),P.F,fh(),ms)||(figHere(P.F)?false:null); // null: its outlines are on their way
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
 spot:o.spot?o.spot.c:PCOL[''],spotAt:o.spot?o.spot.at:[0,0,1],
 dim:dim?1:0,sup:o.sup?1:0,down:o.down?1:0,flash:o.flash>0?Math.ceil(o.flash*12)/12:0}; }
/** Phase steps a pose is rounded to, so a figure is pressed again only when it visibly moved. */
const PRESS_STEPS={idle:90,hit:40,run:64,go:128,win:150,spent:150,strike:180};
/** Figure `src` in the pose and look of drawSprite options o: its place on the sheet {c, x,y,w,H, FH, pad, cast} (drawPic).
 *  Null when it cannot be pressed, or (o.waits = true: leave it out of this frame) when it is still to come: its first pressing, or its
 *  parts, are due. */
function pressFigure(src,o,h){ if(!pressOn())return null; const P=PAINTERS[src]||pressPicture(src); if(!P)return null;
 const fh=pressFH(h,!!P.S),id=o.slot||src; let s=PSLOT.get(id); if(!s)PSLOT.set(id,s={sig:'',fig:null});
 const pose=P.S&&o.pose||null,kind=pose?Object.keys(pose)[0]:'',at=pose?Math.round(pose[kind]*PRESS_STEPS[kind])/PRESS_STEPS[kind]:0;
 const down=o.down&&!(o.flash>0),look=[src,fh,o.rimWarm,o.rimCool,o.rimDX,o.rimDY,o.glow,o.tint?Math.round(o.tint/7):0,o.dim,o.sup,down,
  o.flash>0?Math.ceil(o.flash*12):0].join('|');
 const lit=o.spot?o.spot.c.join()+o.spot.at.join():''; // a passing light waits for the figure's turn: it changes every frame
 const on=pose&&pose.on||null,legs=on?[on.run,on.go,on.part,on.w].map(v=>v==null?'':Math.round(v*64)).join():''; // legs under a strike
 s.want={src,P,fh,look,sig:look+'|'+kind+at+'|'+(pose&&pose.part||0)+'|'+legs+'|'+lit,own:!!o.own,
  calm:kind==='idle'&&lit===(s.lit||'')&&!o.own,lit,
  pose:pose?{[kind]:at,part:pose.part,deep:pose.deep,on}:0,
  o:{...o,down}};
 s.at=PRESS.frame;
 if(!s.fig){ o.waits=true; return null; } // another picture of him (without his lantern): the old one stays until it is pressed
 return s.fig; }
/** The room figure wish w takes: its picture with the halo round it, cw: the width of its shadow shape (which lies below). */
function pressSize(w){ const fh=w.fh,u=w.P.S?fh/480:fh/600,pad=Math.round((w.o.glow?104:56)*u),asp=w.P.w/w.P.h,fw=Math.round(fh*asp);
 return {u,pad,fw,fh,w:fw+pad*2,h:fh+pad*2,cw:Math.max(6,Math.round(72*asp))+12}; }
const pressParts=(s,ms)=>{ const w=s.want,F=w.P.F; return pressAtlas(F.pic?w.src:pressName(w.src),F,w.fh,Math.max(1,ms)); };
/** Which of the figures on stage are due: a new look at once, a moved pose when it is its turn, one that only breathes with the others.
 *  own: a figure on a page, which keeps its own beat (village-hero.js): the stage behind the window would take its turns. */
function pressDue(on,f){ const list=on.filter(s=>s.want.sig!==s.sig||s.lay!==PRESS.lay); if(!list.length)return list;
 const now=performance.now(),breath=now-PRESS.breath>=PRESS_BREATH,turn=f%PRESS.every===0;
 const due=list.filter(s=>s.want.look!==s.look||s.lay!==PRESS.lay||s.want.own||(turn&&(breath||!s.want.calm||!s.calm)));
 if(due.length&&breath)PRESS.breath=now; return due; }
/** Lay the sheet out anew for the figures on stage, side by side in rows; whoever left the stage is let go. False: not yet, somebody
 *  already on it would vanish until his parts are drawn. */
function pressLay(on){ for(const s of on)if(s.fig&&!pressParts(s,PRESS_SLICE))return false;
 for(const [id,s] of PSLOT)if(!on.includes(s))PSLOT.delete(id);
 let x=0,y=0,row=0,W=0; PRESS.lay++;
 for(const s of on){ s.size=pressSize(s.want); s.pad=Math.max(s.pad||0,s.size.pad); } // room for the glow, once it had one
 const h=s=>s.size.fh+s.pad*2; for(const s of [...on].sort((a,b)=>h(b)-h(a))){ const w=Math.max(s.size.fw+s.pad*2,s.size.cw);
  if(x&&x+w>PRESS_WIDE){ x=0; y+=row; row=0; }
  Object.assign(s,{x,y,w,h:h(s),lay:PRESS.lay,sig:'',fig:null}); x+=w; W=Math.max(W,x); row=Math.max(row,s.h+PGL_CAST); }
 pglSheet(W,y+row); PSHEET.g.clearRect(0,0,PSHEET.c.width,PSHEET.c.height); return true; } // its copy too: a rest shows at the edges
/** Press every figure of the last frame whose wish changed. Call it first in a frame. */
function pressRun(){ const f=PRESS.frame++; if(!pressOn())return; const on=[...PSLOT.values()].filter(s=>s.at===f);
 let list=pressDue(on,f),v=0,n=0,ms=PRESS_SLICE*2; if(!list.length)return; const cells=[],done=[];
 for(const s of list)s.size=pressSize(s.want);
 if(list.some(s=>s.lay!==PRESS.lay||s.size.w>s.w||s.size.h>s.h)){ if(!pressLay(on))return; list=on; }
 for(const s of list){ const w=s.want,z=s.size,F=w.P.F,S=w.P.S,t=performance.now(),J=pressParts(s,ms);
  if(!J){ ms-=performance.now()-t; if(!s.fig&&!s.late){ s.late=true; aheadLate(w.src,PATLAS.has(w.src),/^figure:/); } continue; }
  const k=z.fh/w.P.h,cell={...z,x:s.x,y:s.y,rw:s.w,rh:s.h+PGL_CAST,i0:n,n:0,tex:J.t,cx:s.x,cy:s.y+s.h,o:pressLook(w.o)};
  [v,n]=pressMesh(J,S?pkHeroMaps(F,S,w.pose):pkStillMaps(F),s.x+z.pad+(S&&S.pad||0)*k,s.y+z.pad,k,v,n);
  cell.n=n-cell.i0; cells.push(cell); done.push(s); }
 if(!cells.length)return; const t0=performance.now();
 pglPress(PV.subarray(0,v),PI.subarray(0,n),cells); pressCopy(cells); done.forEach(pressDone);
 PRESS.ms+=(performance.now()-t0-PRESS.ms)*.1; PRESS.every=clamp(Math.ceil((PRESS.ms-1)/5),1,4); }
/** Hand the part of the sheet with these cells over to the stage, in one piece. */
function pressCopy(cells){ const cv=/** @type {HTMLCanvasElement} */(PGL.cv),{c,g}=PSHEET;
 if(c.width!==cv.width||c.height!==cv.height){ c.width=cv.width; c.height=cv.height; }
 const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y));
 const w=Math.max(...cells.map(c=>c.x+c.rw))-x,h=Math.max(...cells.map(c=>c.y+c.rh))-y;
 g.clearRect(x,y,w,h); g.drawImage(cv,x,y,w,h,x,y,w,h); }
function pressDone(s){ const w=s.want,z=s.size,c=PSHEET.c; s.sig=w.sig; s.look=w.look; s.lit=w.lit; s.src=w.src; s.calm=w.calm;
 s.fig={c,x:s.x,y:s.y,w:z.w,H:z.h,FH:z.fh,pad:z.pad,cast:{c,x:s.x,y:s.y+s.h,w:z.cw,H:PGL_CAST,h:72,p:6}}; }
