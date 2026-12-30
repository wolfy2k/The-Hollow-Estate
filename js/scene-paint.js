/* The Hollow Estate · js/scene-paint.js
   Runtime-drawn characters: the registry and the vector figure renderer. Heroes and enemies are vector art traced
   from their paintings (dev/trace_figure.py -> assets/fig/<name>.js: nested colour layers per body part, see
   docs/FIGURES.md) and drawn here with canvas paths, each part moved by its own transform (the walk rig in
   scene-paint-rig.js). On stage they are posed and finished live by the figure press (scene-press.js); this file gives it
   the decoded parts. A figure also stands in IMG under its old key (assets/h-knight.webp, assets/e-ghoul.webp) with its size,
   and is drawn whole on a 2D canvas (pkPix) only where the press cannot be used. DOM portraits (cards, village) keep the webp files.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Figures drawn at runtime, by asset key: size, the traced figure F, its rig spec S (none: a still figure), and what draws it
 *  in pose f (0: standing) on a 2D canvas. */
const PAINTERS=/** @type {Record<string,{F:any,S:any,w:number,h:number,draw:(g:CanvasRenderingContext2D,f:any)=>void}>} */({});
/** What stands in the image table for a registered figure: its size at once, its pixels (pkPix) only when somebody asks. */
function pkImage(src){ const p=PAINTERS[src];
 return /** @type {any} */({complete:true,naturalWidth:p.w,naturalHeight:p.h,src:'paint:'+src,paint:p,px:null}); }
/** The drawable pixels of an image table entry (a loaded picture, or a figure drawn now and kept). */
function pkPix(img){ const p=img.paint; if(!p)return img; if(img.px)return img.px;
 const c=img.px=document.createElement('canvas'); c.width=p.w; c.height=p.h; p.draw(c.getContext('2d'),0); return c; }
/** Put every registered figure into the image table. Nothing is drawn ahead: on stage the press draws them (scene-press.js). */
function pkInstall(table){ for(const src of Object.keys(PAINTERS))table[src]=pkImage(src); }

const pkLerp=(a,b,t)=>a+(b-a)*t;
const pkSmooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/** Traced figure data (its head: assets/fig/heads.js, its parts: figFetch), or null when there is none. */
function pkFig(name){ const F=/** @type {any} */(window).FIG; return F&&F[name]||null; }
/** Are the outlines of this figure here? */
const figHere=F=>!!(F.parts||F.pic);
/** Fetch the outlines of a figure, once. They are megabytes and nobody is drawn on the title, so they come after it. */
function figFetch(F){ if(figHere(F))return Promise.resolve(); return F._in||(F._in=figLoad(F,3)); }
function figLoad(F,tries){ return new Promise(ok=>{ const s=document.createElement('script');
 const tag=/** @type {any} */(document.querySelector(`script[type=figure][src*="/${F.name}.js"]`));
 s.onload=()=>{ s.remove(); ok(); };
 s.onerror=()=>{ s.remove(); if(tries<2){ figGone(F); ok(); return; }
  setTimeout(()=>figLoad(F,tries-1).then(ok),1500); }; // check-ok: no game flow
 s.src=tag?tag.src:`assets/fig/${F.name}.js`; document.head.appendChild(s); }); }
/** It does not come: whoever wears it is shown as the painting it was traced from. */
function figGone(F){ console.warn('Hollow Estate: missing figure',F.name);
 for(const src of Object.keys(PAINTERS))if(PAINTERS[src].F===F){
  delete PAINTERS[src]; const im=IMG[src]=new Image(); im.src=src.replace(PK_NL_SUF,''); } }
const PK_B64=new Uint8Array(128);
[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c,i)=>{ PK_B64[c.charCodeAt(0)]=i; });
/** Decode one layer string: sub-paths of zigzag base-64 varints, first point absolute, then deltas. */
function pkDecode(s){ return s.split(' ').map(sub=>{ const out=[]; let v=0,sh=0,x=0,y=0,odd=false;
 for(let i=0;i<sub.length;i++){ const c=PK_B64[sub.charCodeAt(i)];
  if(c>=32){ v|=(c-32)<<sh; sh+=5; continue; }
  v|=c<<sh; const n=(v&1)?-((v+1)>>1):v>>1; v=0; sh=0;
  if(!odd)x+=n; else{ y+=n; out.push(x,y); } odd=!odd; }
 return new Float32Array(out); }); }
/** A part's decoded layers [{c: colour, subs: Float32Array[]}], decoded once and kept on the figure. */
function pkPart(F,name){ pkPartStep(F,name,Infinity); return F._dec[name]; }
/** Decode a part layer by layer until the clock says `until`; true when all of it is there. */
function pkPartStep(F,name,until){ const D=F._dec||(F._dec={}); if(D[name])return true;
 const H=F._half||(F._half={}),L=H[name]||(H[name]=[]),k=1/(F.sub||1),[pal,layers]=F.parts[name]||[[],[]];
 while(L.length<layers.length){ if(performance.now()>until)return false; const [ci,s]=layers[L.length];
  L.push({c:pal[ci],subs:pkDecode(s).map(p=>p.map(v=>v*k))}); }
 D[name]=L; delete H[name]; return true; }
/** Fill one colour layer of a part, each point mapped by xf(x,y,out) (or as is). */
function pkFillLayer(g,L,xf){ const q=[0,0]; g.beginPath();
 for(const p of L.subs){ const n=p.length; if(n<6)continue;
  for(let i=0;i<n;i+=2){ let x=p[i],y=p[i+1]; if(xf){ xf(x,y,q); x=q[0]; y=q[1]; } if(i)g.lineTo(x,y); else g.moveTo(x,y); }
  g.closePath(); }
 g.fillStyle=L.c; g.fill('nonzero'); }
/** Fill all layers of a part. */
function pkDrawPart(g,F,name,xf){ for(const L of pkPart(F,name))pkFillLayer(g,L,xf); }
/** Bounding box [x0,y0,x1,y1] of a part in figure pixels (cached): its neck, elbow or grip is found from it. */
function pkBox(F,n){ const C=F._box||(F._box={}); if(C[n])return C[n]; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const L of pkPart(F,n))for(const p of L.subs)for(let i=0;i<p.length;i+=2){ const x=p[i],y=p[i+1];
  if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
 return (C[n]=x1<x0?[0,0,0,0]:[x0,y0,x1,y1]); }
/** Draw every part of a traced figure as it was painted (no motion), bottom part first. */
function pkDrawStill(g,F){ (F.draw||Object.keys(F.parts)).forEach(n=>pkDrawPart(g,F,n,null)); }
/** The same as part maps for the press (pkHeroMaps): every part where it was painted. */
function pkStillMaps(F){ return F._still||(F._still=(F.draw||Object.keys(F.parts)).map(n=>({n}))); }
/** Register a still figure under an asset key (enemies; heroes until their rig is set). */
function pkStill(src,name){ const F=pkFig(name); if(F)PAINTERS[src]={F,S:null,w:F.w,h:F.h,draw:g=>pkDrawStill(g,F)}; }
