/* The Hollow Estate · js/scene-paint.js
   Figures traced from their paintings (dev/trace_figure.py -> assets/fig/<name>.js: nested colour layers per body part, see
   docs/FIGURES.md): where their data comes from, how it is decoded and how a part is drawn from its outlines. A figure's outlines
   are drawn ONCE, when it joins the scene (scene-puppet.js); after that its parts are only moved. DOM portraits (cards, village)
   show the webp paintings.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const pkLerp=(a,b,t)=>a+(b-a)*t;
const pkSmooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/** Traced figure data (assets/fig/<name>.js), or null while its script is not loaded (pkLoad). */
function pkFig(name){ const F=/** @type {any} */(window).FIG; return F&&F[name]||null; }
const PK_B64=(()=>{ const t=new Uint8Array(128),a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 for(let i=0;i<64;i++)t[a.charCodeAt(i)]=i; return t; })();
/** Decode one layer string into its sub-paths, in figure pixels (k: 1 / the data's steps per pixel). Sub-paths of zigzag base-64
 *  varints, first point absolute, then deltas. */
function pkDecode(s,k){ return s.split(' ').map(sub=>{ const out=[]; let v=0,sh=0,x=0,y=0,odd=false;
 for(let i=0;i<sub.length;i++){ const c=PK_B64[sub.charCodeAt(i)];
  if(c>=32){ v|=(c-32)<<sh; sh+=5; continue; }
  v|=c<<sh; const n=(v&1)?-((v+1)>>1):v>>1; v=0; sh=0;
  if(!odd)x+=n; else{ y+=n; out.push(x*k,y*k); } odd=!odd; }
 return new Float32Array(out); }); }
/** A part's decoded layers [{c: colour, subs: Float32Array[]}], decoded once and kept on the figure (F._dec) until it is drawn. */
function pkPart(F,name){ const D=F._dec||(F._dec={}),[pal,layers]=F.parts[name]||[[],[]];
 return D[name]||(D[name]=layers.map(([ci,s])=>({c:pal[ci],subs:pkDecode(s,1/(F.sub||1))}))); }
/** Bounding box [x0, y0, x1, y1] of a part in figure pixels (cached): its neck, elbow or grip is found from it. */
function pkBox(F,name){ const C=F._box||(F._box={}); if(C[name])return C[name]; let x0=1e9,y0=1e9,x1=-1,y1=-1;
 for(const L of pkPart(F,name))for(const p of L.subs)for(let i=0;i<p.length;i+=2){ const x=p[i],y=p[i+1];
  if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
 return (C[name]=[x0,y0,x1,y1]); }
/** Fill one layer. min: leave out points nearer than this to the last one (figure px; a small drawing needs no more). */
function pkFill(g,L,col,min=0){ g.beginPath(); const q=min*min;
 for(const p of L.subs){ const n=p.length; if(n<6)continue; let x=p[0],y=p[1]; g.moveTo(x,y);
  for(let i=2;i<n;i+=2){ const dx=p[i]-x,dy=p[i+1]-y; if(dx*dx+dy*dy<q)continue; x=p[i]; y=p[i+1]; g.lineTo(x,y); }
  g.closePath(); }
 g.fillStyle=col; g.fill('nonzero'); }
/** Draw a part from its outlines, each point mapped by xf(x,y,out) (or as is): the exact drawing the moved pictures are measured
 *  against (dev/fig_walk.cjs). */
function pkDrawPart(g,F,name,xf){ const q=[0,0];
 for(const L of pkPart(F,name))pkFill(g,xf?{subs:L.subs.map(p=>{ const X=new Float32Array(p.length);
  for(let i=0;i<p.length;i+=2){ xf(p[i],p[i+1],q); X[i]=q[0]; X[i+1]=q[1]; } return X; })}:L,L.c); }
/** A figure's data from assets/fig/<name>.js, loaded when somebody first needs it. */
const PKLOAD=/** @type {Record<string,Promise<any>>} */({});
function pkLoad(name){ const F=pkFig(name); if(F)return Promise.resolve(F);
 return PKLOAD[name]||(PKLOAD[name]=new Promise((ok,no)=>{ const e=document.createElement('script'); e.async=true;
  e.onload=()=>ok(pkFig(name)); e.onerror=()=>{ delete PKLOAD[name]; e.remove(); no(new Error('figure '+name)); };
  e.src=`assets/fig/${name}.js`; document.head.appendChild(e); })); }
