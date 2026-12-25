/* The Hollow Estate · js/scene-still.js
   Draw once, show until it changes: the parts of the scene that look the same from frame to frame are painted from their
   vectors into a canvas of their own (a still) and after that only copied, one cheap picture for the phone's GPU instead of
   hundreds of paths and gradients 60 times a second. Four tools, all used by the drawing code itself, none by the game:
     atRest(name,key)        is this the same picture as in the last frame? (walking: no, so nothing is kept in vain)
     still(ctx,name,key,...) a box of the scene, painted again only when its key (all it depends on) changes
     strip(ctx,name,key,...) a band of ground that scrolls with the road, kept in pieces as long as the screen
     softGlow(ctx,ramp,...)  a round glow of light or dark, from one small baked picture per colour ramp
   A still that is not asked for lets go of its canvas after a few seconds. How to use them: docs/PERFORMANCE.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** name -> {c,g its canvas; key,k,w,h what is on it; ok painted; fx,fy the part of a pixel it was painted at; X,Y where it lay in
 *  the last frame; at the frame it was last asked for} */
const STILLS=/** @type {Map<string,any>} */(new Map());
const RESTS=/** @type {Record<string,string>} */({});
/** inside: >0 while a still is being painted (whatever it holds is painted straight into it); raw: it holds a sprite that is not
 *  finished yet (campBake), so it is painted again in the next frame. fine, next: may this frame still sharpen a still that came to
 *  rest, paint a piece of ground ahead? One of each a frame, so they never come all at once. */
const STILL={frame:0,inside:0,raw:false,fine:true,next:true};
onCanvasesLost(()=>{ for(const s of STILLS.values())s.ok=false; for(const k of Object.keys(GLOWS))delete GLOWS[k]; });
if(document.fonts&&document.fonts.addEventListener) // words painted before their font came are painted again
 document.fonts.addEventListener('loadingdone',()=>{ for(const s of STILLS.values())s.ok=false; });
let _ruler=/** @type {any} */(null);
/** A canvas of its own for measuring words, so the scene's font is left alone. */
function textRuler(){ return _ruler||(_ruler=document.createElement('canvas').getContext('2d')); }
/** Call once at the start of a frame: lets go of stills nobody asked for lately. */
function stillFrame(){ STILL.fine=STILL.next=true; if(++STILL.frame%120)return;
 for(const [n,s] of STILLS)if(s.at<STILL.frame-(s.keep?3600:240)){ if(s.c)s.c.width=s.c.height=0; STILLS.delete(n); } }
/** Is `key` the same as in the last frame, for this name? Then its layers may be kept as stills. */
function atRest(name,key){ const same=RESTS[name]===key; RESTS[name]=key; return same; }
/** Draw the box x,y,w,h of the scene with draw(g), in the same coordinates as ctx, and keep it while `key` stays the same.
 *  A key that changed is only drawn, not kept (it may change again in the next frame), unless `now`. Lights queued for the
 *  darkness (sceneLight) and tap areas do not belong into draw: it does not run every frame. */
function still(ctx,name,key,x,y,w,h,draw,now=false){ const T=ctx.getTransform(),k=T.a;
 if(STILL.inside||T.b||T.c||k<=0||T.d!==k){ draw(ctx); return; }
 const X=k*x+T.e,Y=k*y+T.f; let s=STILLS.get(name); if(!s)STILLS.set(name,s={c:null,g:null,key:null});
 s.calm=X!==s.X||Y!==s.Y?0:s.calm+1; s.X=X; s.Y=Y; s.at=STILL.frame;
 if(s.key!==key||s.k!==k||s.w!==w||s.h!==h){ s.key=key; s.k=k; s.w=w; s.h=h; s.ok=false; if(!now){ draw(ctx); return; } }
 const fx=X-Math.floor(X),fy=Y-Math.floor(Y);
 if(!s.ok)stillPaint(s,x,y,fx,fy,draw);
 else if(STILL.fine&&s.calm>70&&(Math.abs(fx-s.fx)>.02||Math.abs(fy-s.fy)>.02)){ // stands for a while: sharp again
  STILL.fine=false; stillPaint(s,x,y,fx,fy,draw); }
 ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(s.c,X-s.fx,Y-s.fy); ctx.setTransform(T); }
/** Paint a still that is not shown yet, or one part of it (more: there are parts before it, open: and after it); true when still()
 *  with the same arguments has nothing left to paint. */
function stillMake(ctx,name,key,x,y,w,h,draw,more=false,open=false){ const T=ctx.getTransform(),k=T.a;
 if(STILL.inside||T.b||T.c||k<=0||T.d!==k)return true;
 let s=STILLS.get(name); if(!s)STILLS.set(name,s={c:null,g:null,key:null}); s.at=STILL.frame;
 const same=s.key===key&&s.k===k&&s.w===w&&s.h===h; if(s.ok&&same)return true; if(more&&!same)return false;
 if(!more)Object.assign(s,{key,k,w,h,X:k*x+T.e,Y:k*y+T.f,calm:0,raw:false});
 stillPaint(s,x,y,more?s.fx:s.X-Math.floor(s.X),more?s.fy:s.Y-Math.floor(s.Y),draw,more);
 s.raw=s.raw||!s.ok; s.ok=!open&&!s.raw; return s.ok; }
function stillPaint(s,x,y,fx,fy,draw,more=false){ const W=Math.ceil(fx+s.w*s.k),H=Math.ceil(fy+s.h*s.k);
 if(!s.c){ s.c=document.createElement('canvas'); s.g=s.c.getContext('2d'); }
 const g=s.g; if(s.c.width!==W||s.c.height!==H){ s.c.width=W; s.c.height=H; }
 else if(!more){ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H); }
 g.setTransform(s.k,0,0,s.k,fx-s.k*x,fy-s.k*y); g.save(); STILL.inside++; STILL.raw=false;
 try{ draw(g); }finally{ STILL.inside--; g.restore(); }
 s.ok=!STILL.raw; s.fx=fx; s.fy=fy; }
/** For a still that lies in front of moving things: draw(g) paints the whole picture, but only where front(g) paints is kept. */
function stillMask(g,draw,front){ if(!STILL.inside)return front(g);
 const c=document.createElement('canvas'),q=c.getContext('2d'); c.width=g.canvas.width; c.height=g.canvas.height;
 q.setTransform(g.getTransform()); front(q); draw(g); g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='destination-in';
 g.drawImage(c,0,0); g.restore(); c.width=c.height=0; }
/** A band of the ground, y to y+h, scrolled by `cam` px: paint(g,cam,W) draws it from 0 to W px across as if the camera stood at
 *  cam. Kept in pieces a screen long, each painted a little before it comes into view. What it draws must depend on the place alone. */
function strip(ctx,name,key,cam,y,h,paint){ if(STILL.inside){ paint(ctx,cam,VW); return; }
 const len=clamp(Math.ceil(VW/20)*20,480,960),n=Math.ceil(VW/len)+2;
 const piece=(i,show)=>{ const x=i*len-cam,nm=`${name}|${extWrap(i,n)}`;
  const draw=g=>{ g.save(); g.translate(x,0); paint(g,i*len,len+2); g.restore(); };
  if(show)still(ctx,nm,key+'|'+i,x,y,len+2,h,draw,true); else stillMake(ctx,nm,key+'|'+i,x,y,len+2,h,draw);
  const s=STILLS.get(nm); if(s)s.keep=true; }; // small, and needed again with the first step
 let i=Math.floor(cam/len); for(;i*len<cam+VW;i++)piece(i,true);
 if(STILL.next&&i*len<cam+VW+len*.5){ const s=STILLS.get(`${name}|${extWrap(i,n)}`);
  if(!s||s.key!==key+'|'+i){ STILL.next=false; piece(i,false); } } }

const GLOWS=/** @type {Record<string,HTMLCanvasElement>} */({});
/** The picture of a colour ramp: 128 px round, or (line) 128x1 px, fading to both ends. */
function glowPic(ramp,line=false){ const key=(line?'-':'')+ramp; if(GLOWS[key])return GLOWS[key];
 const ks=Object.keys(GLOWS); if(ks.length>90)delete GLOWS[ks[0]];
 const c=document.createElement('canvas'); c.width=128; c.height=line?1:128; const g=c.getContext('2d');
 const q=line?g.createLinearGradient(0,0,128,0):g.createRadialGradient(64,64,0,64,64,64);
 for(const s of ramp.split(' ')){ const [at,col,a]=s.split(':'); // at:r,g,b:alpha
  if(line){ q.addColorStop(.5-(+at)/2,`rgba(${col},${a})`); q.addColorStop(.5+(+at)/2,`rgba(${col},${a})`); }
  else q.addColorStop(+at,`rgba(${col},${a})`); }
 g.fillStyle=q; g.fillRect(0,0,128,c.height); return GLOWS[key]=c; }
/** A soft round glow (or shadow) at x,y, rx by ry px, as strong as a. ramp: 'at:r,g,b:alpha ...' from the middle (0) to the rim (1),
 *  strongest = alpha 1, so the weak lights keep all their shades; the strength belongs into a. */
function softGlow(ctx,ramp,x,y,rx,ry,a){ if(a<=.003||rx<=0)return; const o=ctx.globalAlpha; ctx.globalAlpha=o*Math.min(1,a);
 ctx.drawImage(glowPic(ramp),x-rx,y-ry,rx*2,ry*2); ctx.globalAlpha=o; }
/** A streak of light: hw px to both sides of x, th px thick, fading to its ends. */
function softLine(ctx,ramp,x,y,hw,th,a){ if(a<=.003||hw<=0)return; const o=ctx.globalAlpha; ctx.globalAlpha=o*Math.min(1,a);
 ctx.drawImage(glowPic(ramp,true),x-hw,y-th/2,hw*2,th); ctx.globalAlpha=o; }
