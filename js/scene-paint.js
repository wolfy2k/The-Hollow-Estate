/* The Hollow Estate · js/scene-paint.js
   Runtime-drawn characters: the registry and the vector figure renderer. Heroes and enemies are vector art traced
   from their paintings (dev/trace_figure.py -> assets/fig/<name>.js: nested colour layers per body part, see
   docs/FIGURES.md) and drawn here with canvas paths, each part moved by its own transform (the walk rig in
   scene-paint-rig.js). A drawn figure is a canvas dressed as a loaded image (complete, naturalWidth...) installed into
   IMG under its old key (assets/h-knight.webp, assets/h-knight-w5.webp, assets/e-ghoul.webp), lazily on first use, so
   drawSprite, the bake cache, outlines, rim light and the death dissolve work on it unchanged. DOM portraits (cards,
   village) keep the webp files.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** @type {Record<string,{w:number,h:number,draw:(g:CanvasRenderingContext2D,arg:any)=>void,arg:any,done?:boolean}>} */
const PAINTERS={};
/** Register a drawn image under an asset key. */
function pkRegister(src,w,h,draw,arg){ PAINTERS[src]={w,h,draw,arg}; }
/** Draw a registered figure into a canvas that stands in for a loaded image. */
function pkImage(src){ const p=PAINTERS[src],c=document.createElement('canvas'); c.width=p.w; c.height=p.h;
 p.draw(c.getContext('2d'),p.arg); p.done=true;
 return Object.assign(/** @type {any} */(c),{complete:true,naturalWidth:p.w,naturalHeight:p.h,src:'paint:'+src}); }
let pkTodo=/** @type {string[]} */([]); // the figures still to draw ahead of need, in order
/** Draw these first (in this order), before the rest of the queue: the party's walk frames. */
function pkPrefer(srcs){ const set=new Set(srcs); pkTodo=[...srcs,...pkTodo.filter(k=>!set.has(k))]; }
/** Install every registered figure into the image table: drawn on first read, then kept. Then draws them all ahead
 *  of need, one per idle moment (standing sprites and enemies first, walk frames after), so no fight or walk ever
 *  waits for a first drawing (~50-120 ms each). Pose frames are drawn only for the party (pkDrawSoon). */
function pkInstall(table){ Object.keys(PAINTERS).forEach(src=>{ let c=null; onCanvasesLost(()=>{ c=null; PAINTERS[src].done=false; });
 Object.defineProperty(table,src,{configurable:true,enumerable:true,get(){ return c||(c=pkImage(src)); }}); });
 pkTodo=Object.keys(PAINTERS).filter(k=>!/-(idle|hit|r)\d+\./.test(k)).sort((a,b)=>(/-w\d+\./.test(a)?1:0)-(/-w\d+\./.test(b)?1:0));
 const w=/** @type {any} */(window);
 const next=()=>{ const src=pkTodo.shift(); if(!src)return; void table[src]; later(); };
 const later=()=>w.requestIdleCallback?w.requestIdleCallback(next,{timeout:4000}):setTimeout(next,60); // check-ok
 later(); }
let pkSoon=false; // a drawing is already waiting for an idle moment
/** Draw one registered figure of an image table at the next idle moment, one at a time (asked again until it is done). */
function pkDrawSoon(table,src){ if(pkSoon)return; pkSoon=true; const w=/** @type {any} */(window);
 const go=()=>{ pkSoon=false; void table[src]; };
 if(w.requestIdleCallback)w.requestIdleCallback(go,{timeout:2000}); else setTimeout(go,60); } // check-ok

const pkLerp=(a,b,t)=>a+(b-a)*t;
const pkSmooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/** Traced figure data (assets/fig/<name>.js), or null when its script is missing. */
function pkFig(name){ const F=/** @type {any} */(window).FIG; return F&&F[name]||null; }
const PK_B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** Decode one layer string: sub-paths of zigzag base-64 varints, first point absolute, then deltas. */
function pkDecode(s){ return s.split(' ').map(sub=>{ const out=[]; let v=0,sh=0,x=0,y=0,odd=false;
 for(let i=0;i<sub.length;i++){ const c=PK_B64.indexOf(sub[i]);
  if(c>=32){ v|=(c-32)<<sh; sh+=5; continue; }
  v|=c<<sh; const n=(v&1)?-((v+1)>>1):v>>1; v=0; sh=0;
  if(!odd)x+=n; else{ y+=n; out.push(x,y); } odd=!odd; }
 return new Float32Array(out); }); }
/** A part's decoded layers [{c: colour, subs: Float32Array[]}], decoded once and kept on the figure. */
function pkPart(F,name){ const D=F._dec||(F._dec={});
 const k=1/(F.sub||1);
 const [pal,layers]=F.parts[name]||[[],[]];
 return D[name]||(D[name]=layers.map(([ci,s])=>({c:pal[ci],subs:pkDecode(s).map(p=>p.map(v=>v*k))}))); }
/** Fill a part's layers, each point mapped by xf(x,y,out) (or as is), as smooth even-odd curves through the
 *  midpoints of the traced outline. */
function pkDrawPart(g,F,name,xf){ const q=[0,0];
 for(const L of pkPart(F,name)){ g.beginPath();
  for(const p of L.subs){ const n=p.length/2; if(n<3)continue; const X=new Float32Array(n*2);
   for(let i=0;i<n;i++){ if(xf){ xf(p[i*2],p[i*2+1],q); X[i*2]=q[0]; X[i*2+1]=q[1]; }
    else{ X[i*2]=p[i*2]; X[i*2+1]=p[i*2+1]; } }
   g.moveTo(X[0],X[1]); for(let i=1;i<n;i++)g.lineTo(X[i*2],X[i*2+1]); g.closePath(); }
  g.fillStyle=L.c; g.fill('nonzero'); } }
/** Draw every part of a traced figure as it was painted (no motion), bottom part first. */
function pkDrawStill(g,F){ (F.draw||Object.keys(F.parts)).forEach(n=>pkDrawPart(g,F,n,null)); }
/** Register a still figure under an asset key (enemies; heroes until their rig is set). */
function pkStill(src,name){ const F=pkFig(name); if(F)pkRegister(src,F.w,F.h,g=>pkDrawStill(g,F),0); }
