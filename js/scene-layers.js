/* The Hollow Estate · js/scene-layers.js
   What never changes is painted once. The scene is drawn every frame, but most of it only moves or stands: a far ridge slides by,
   a signpost, a nameplate and the dark round the edges just are. Those are painted by their own drawing code into a picture once, and
   the frame lays the pictures down; only what is alive (figures, flames, light, water, snow) is drawn anew.
   layStrip: a scrolling layer, painted in screen-wide tiles, the next one ahead of need · layStill: one thing, painted again only when
   what it shows changes · layRest: many layers as one picture while the camera rests ·
   layGlow: a soft round light, one picture per kind · layDot, layStreak: a spark, a glint on water.
   A picture keeps the size and place of what it replaces, so moving a drawing into one never changes its look.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Canvas pixels per stage px right now, where stage (0,0) lies on the canvas, the part of the stage in view (x), the frame count. */
let LAY_PX=1.5,LAY_E=0,LAY_F=0,LAY_X0=0,LAY_X1=0,LAY_FRAME=0;
/** Everything the stage's geometry depends on: a picture painted for another geometry is painted again. */
let LAY_GEO='';
const layCanvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h));
 return c; };
/** Once per frame, when the camera is set. Every few seconds the pictures nobody showed for a while are freed. */
function layFrame(ctx,zoom){ const T=ctx.getTransform(); LAY_PX=T.a; LAY_E=T.e; LAY_F=T.f; LAY_FRAME++;
 LAY_X0=zoom<1?-T.e/T.a:0; LAY_X1=zoom<1?(ctx.canvas.width-T.e)/T.a:VW;
 LAY_GEO=`${VW},${VH},${Math.round(FLOOR)},${Math.round(EFLOOR)},${L.stageTop},${L.stageBot},${Math.round(L.sprite)},${LAY_PX}`;
 if(LAY_FRAME%240)return;
 for(const [k,p] of STILLS)if(LAY_FRAME-p.used>600){ p.c.width=p.c.height=0; STILLS.delete(k); }
 for(const [k,p] of STRIPS)if(LAY_FRAME-p.used>600){ p.tiles.forEach(q=>{ q.c.width=q.c.height=0; }); STRIPS.delete(k); } }

/* ---- one thing ---- */
/** @type {Map<string,{c:HTMLCanvasElement,sig:string,used:number}>} */ const STILLS=new Map();
/** The picture of thing `id`, w x h with its corner at (x,y), painted again only when `sig` (all it depends on, but not where it
 *  stands) changes; paint(g) draws it at those same coordinates. q: sharpness (1 = the canvas's own; soft washes need .25). */
function layPic(id,sig,x,y,w,h,paint,q=1){ let p=STILLS.get(id); const k=LAY_PX*q,full=`${sig}|${w},${h},${k}`;
 if(!p)STILLS.set(id,p={c:layCanvas(1,1),sig:'',used:0});
 if(p.sig!==full){ const cw=Math.max(1,Math.ceil(w*k)),ch=Math.max(1,Math.ceil(h*k)),g=p.c.getContext('2d');
  if(p.c.width!==cw||p.c.height!==ch){ p.c.width=cw; p.c.height=ch; } else{ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cw,ch); }
  g.save(); g.setTransform(k,0,0,k,-x*k,-y*k); paint(g); g.restore(); p.sig=full; }
 p.used=LAY_FRAME; return p.c; }
/** Show it on the stage, `a` strong. */
function layStill(ctx,id,sig,x,y,w,h,paint,q=1,a=1){ const c=layPic(id,sig,x,y,w,h,paint,q),k=LAY_PX*q,o=ctx.globalAlpha;
 if(a<1)ctx.globalAlpha=o*a; ctx.drawImage(c,laySnap(x,LAY_E),laySnap(y,LAY_F),c.width/k,c.height/k); if(a<1)ctx.globalAlpha=o; }
/** Many layers that lie still: paint(g) draws them all, one over another, as it does on a walk; once nothing they depend on (`sig`)
 *  has changed for a few frames and `still` holds, they are one picture, so a standing party costs the phone one layer and not seven.
 *  `top`: nothing in it reaches higher. What moves among them is drawn before or after, never inside. The picture's corner lies on a
 *  whole canvas pixel and its layers on the very pixels they had, so the change from layers to picture cannot be seen. */
function layRest(ctx,id,still,sig,paint,top=-60,q=1){ const full=`${LAY_GEO}|${sig}`; let r=RESTS.get(id);
 if(!r)RESTS.set(id,r={sig:'',n:0,e:0,f:0,at:0}); if(!still||r.sig!==full){ r.sig=still?full:''; r.n=0; }
 if(LAY_E!==r.e||LAY_F!==r.f){ r.e=LAY_E; r.f=LAY_F; r.at=0; } // a jolt or a bar on the move: the picture rides along till that is over
 r.at++; if(++r.n<10)return paint(ctx);
 if(r.at>=10||!r.pe){ r.pe=[LAY_E,LAY_F]; } const [E,F]=r.pe,X=Math.floor(LAY_X0*LAY_PX+E),x=(X-E)/LAY_PX;
 const Y=Math.max(0,Math.floor(top*LAY_PX+F)),y=(Y-F)/LAY_PX,cv=ctx.canvas,w=cv.width/LAY_PX,h=(cv.height-Y)/LAY_PX;
 layStill(ctx,'rest '+id,`${full}|${E},${F}`,x,y,w,h,g=>{
  const was=[LAY_E,LAY_F]; LAY_E=E-X; LAY_F=F-Y; paint(g); [LAY_E,LAY_F]=was; },q); }
/** @type {Map<string,{sig:string,n:number,e:number,f:number,at:number,pe?:number[]}>} */ const RESTS=new Map();
/** Show it as a part of something turned or scaled (ctx in that thing's own coordinates), so q is at least its scale. */
function layPart(ctx,id,sig,x,y,w,h,paint,q=1.25){ const c=layPic(id,sig,x,y,w,h,paint,q),k=LAY_PX*q;
 ctx.drawImage(c,x,y,c.width/k,c.height/k); }
/** While nothing walks, pictures lie on whole canvas pixels, as sharp as if drawn there. `o`: LAY_E for x, LAY_F for y. */
function laySnap(v,o){ return scene().walking?v:(Math.round(v*LAY_PX+o)-o)/LAY_PX; }
/** A wash that changes only from top to bottom (or, with `across`, from left to right), laid over x,y,w,h `a` strong: one row of the
 *  gradient f, stretched. paint(g,n) fills it n px long; `sig` as in layStill. */
function layWash(ctx,id,sig,x,y,w,h,a,paint,across=false){ if(a<=.003)return; let p=STILLS.get(id); const n=128;
 if(!p)STILLS.set(id,p={c:layCanvas(across?n:4,across?4:n),sig:'',used:0});
 if(p.sig!==sig){ const g=p.c.getContext('2d'),f=across?g.createLinearGradient(0,0,n,0):g.createLinearGradient(0,0,0,n);
  g.clearRect(0,0,n,n);  paint(f); g.fillStyle=f; g.fillRect(0,0,n,n); p.sig=sig; }
 p.used=LAY_FRAME; const k=ctx.globalAlpha; ctx.globalAlpha=k*Math.min(1,a);
 if(across)ctx.drawImage(p.c,.5,1,n-1,2,x,y,w,h); else ctx.drawImage(p.c,1,.5,2,n-1,x,y,w,h); ctx.globalAlpha=k; }

/* ---- a layer that scrolls ---- */
/** @type {Map<string,{sig:string,used:number,tiles:{n:number,c:HTMLCanvasElement}[]}>} */ const STRIPS=new Map();
/** Show the scrolling layer `id` between y and y+h. It moves `speed` x camX; paint(g,camX) draws the screen-wide view the camera would have
 *  at camX. Tiles are screen-wide: two are in view, the next one the way the party walks is painted in an idle moment. When the stage
 *  shifts up or down (a fight begins), they go along: all a strip shows must hang on the line that y follows, or be named in `sig`. */
function layStrip(ctx,id,sig,camX,speed,y,h,paint){ let p=STRIPS.get(id); const full=`${VW},${VH},${LAY_PX}|${h.toFixed(1)}|${sig}`;
 if(!p)STRIPS.set(id,p={sig:'',used:0,tiles:[]});
 if(p.sig!==full){ p.sig=full; p.tiles.forEach(q=>{ q.n=NaN; }); }
 p.used=LAY_FRAME; const W=Math.ceil(VW*LAY_PX)/LAY_PX,at=camX*speed,n0=Math.floor((at+LAY_X0)/W),n1=Math.floor((at+LAY_X1-.01)/W);
 const tile=n=>layTile(p,n,n0,n1-n0+2,W,y,h,g=>paint(g,n*W/speed));
 for(let n=n0;n<=n1;n++){ const c=tile(n); layPut(ctx,c,1,0,c.width-2,c.height,n*W-at,laySnap(y,LAY_F),W,c.height/LAY_PX); }
 const next=scene().facing<0?n0-1:n1+1;
 if(scene().walking&&!p.tiles.some(q=>q.n===next))layAhead(p,()=>p.sig===full&&tile(next)); }
/** Tile n of a strip, painted if it is not there yet, on the canvas farthest out of view (one px wider on each side, see layPut). */
function layTile(p,n,n0,max,W,y,h,paint){ let q=p.tiles.find(e=>e.n===n); if(q)return q.c;
 const off=e=>Number.isNaN(e.n)?1e9:Math.max(n0-e.n,e.n-n0-max+2);
 if(p.tiles.length<max)p.tiles.push(q={n,c:layCanvas(1,1)}); else q=p.tiles.reduce((a,b)=>off(b)>off(a)?b:a);
 const cw=Math.round(W*LAY_PX)+2,ch=Math.ceil(h*LAY_PX),g=q.c.getContext('2d'); q.n=n;
 if(q.c.width!==cw||q.c.height!==ch){ q.c.width=cw; q.c.height=ch; } else{ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cw,ch); }
 g.save(); g.setTransform(LAY_PX,0,0,LAY_PX,1,-y*LAY_PX); paint(g); g.restore(); return q.c; }
/** Lay the part (sx,sy,sw,sh) of picture c at (x,y,w,h) with its left and right edge on whole canvas pixels and the picture sliding under
 *  them, and only the part in view: neighbours meet without a seam however slowly they move. */
function layPut(ctx,c,sx,sy,sw,sh,x,y,w,h){ const px=v=>Math.round(v*LAY_PX+LAY_E);
 const d0=px(Math.max(x,LAY_X0)),d1=px(Math.min(x+w,LAY_X1)); if(d1<=d0)return;
 const X0=(d0-LAY_E)/LAY_PX,X1=(d1-LAY_E)/LAY_PX,k=sw/w;
 const a=clamp(sx+(X0-x)*k,0,c.width-1),b=clamp(sx+(X1-x)*k,a+.01,c.width); ctx.drawImage(c,a,sy,b-a,sh,X0,y,X1-X0,h); }
/** What `make` paints for a height, kept in `list`: the one painted for a height within 6% serves too (its owner stretches it), so a
 *  stage that shifts a little asks for nothing new. @template T @param {{key:string,h:number,v:T}[]} list @param {()=>T} make */
function layNear(list,key,h,make,max=8){ const i=list.findIndex(e=>e.key===key&&Math.abs(e.h-h)<=h*.06);
 if(i>=0){ const e=list[i]; if(i){ list.splice(i,1); list.unshift(e); } return e; }
 const e={key,h,v:make()}; list.unshift(e); if(list.length>max)list.pop(); return e; }
/** Pictures to paint ahead, one per idle moment, each by who wants it. @type {Map<any,()=>any>} */
const LAY_NEXT=new Map(); let layIdle=false;
const layDone=layCanvas(1,1).getContext('2d'); // laid here, a picture is really painted
function layAhead(p,job){ LAY_NEXT.set(p,job); if(layIdle)return; layIdle=true; const w=/** @type {any} */(window);
 const later=()=>w.requestIdleCallback?w.requestIdleCallback(run,{timeout:120}):setTimeout(run,24); // check-ok
 const run=()=>{ const e=LAY_NEXT.entries().next().value; if(e){ LAY_NEXT.delete(e[0]);
   const c=e[1](); if(c&&c.width)layDone.drawImage(c,0,0,1,1); }
  if(LAY_NEXT.size)later(); else layIdle=false; };
 later(); }

/** A baked seamless tile, w x h stage px, repeated across the screen at `scroll`, its corner at height y; `top`: how much of it
 *  (0..1 from above) is empty and need not be painted over. */
function layRow(ctx,c,w,h,scroll,y,top=0){ const sy=Math.floor(c.height*top),dy=h*sy/c.height;
 for(let x=LAY_X0-extWrap(scroll+LAY_X0,w);x<LAY_X1;x+=w)layPut(ctx,c,0,sy,c.width,c.height-sy,x,y+dy,w,h-dy); }

/* ---- light ---- */
/** @type {Map<string,HTMLCanvasElement>} */ const LIGHTS=new Map();
const layLight=(key,w,h,paint)=>{ let c=LIGHTS.get(key); if(c)return c; if(LIGHTS.size>160)LIGHTS.delete(LIGHTS.keys().next().value);
 c=layCanvas(w,h); paint(c.getContext('2d')); LIGHTS.set(key,c); return c; };
/** Colour stops written 'r,g,b,a@place ...' (a: 0..1 of the light's strength) put on gradient f. */
function layStops(f,stops){ for(const e of stops.split(' ')){ const [c,at]=e.split('@'); f.addColorStop(+at,`rgba(${c})`); } return f; }
/** A soft round light at (x,y), rx x ry, `a` strong: what a radial gradient would paint, as a picture. Only between y0 and y1. */
function layGlow(ctx,stops,x,y,rx,ry=rx,a=1,y0=-1e9,y1=1e9){ if(a<=.003||rx<=0||ry<=0)return;
 const c=layLight(stops,128,128,g=>{ g.fillStyle=layStops(g.createRadialGradient(64,64,0,64,64,64),stops); g.fillRect(0,0,128,128); });
 const u=clamp((y0-y+ry)/(ry*2),0,1),v=clamp((y1-y+ry)/(ry*2),0,1),k=ctx.globalAlpha; if(v<=u)return;
 ctx.globalAlpha=k*Math.min(1,a);
 ctx.drawImage(c,0,128*u,128,128*(v-u),x-rx,y-ry+ry*2*u,rx*2,ry*2*(v-u)); ctx.globalAlpha=k; }
/** A small round spot of one colour 'r,g,b'. */
function layDot(ctx,col,x,y,r,a=1){ if(a<=.01||r<=0)return;
 const c=layLight('dot'+col,24,24,g=>{ g.fillStyle=`rgb(${col})`; g.beginPath(); g.arc(12,12,10.6,0,6.283); g.fill(); });
 const k=ctx.globalAlpha,R=r*12/10.6;
 ctx.globalAlpha=k*Math.min(1,a); ctx.drawImage(c,x-R,y-R,R*2,R*2); ctx.globalAlpha=k; }
/** A level glint, hw px to each side of (x,y), fading to its ends. */
function layStreak(ctx,col,x,y,hw,th,a){ if(a<=.01||hw<=0)return;
 const c=layLight('streak'+col,64,4,g=>{ g.fillStyle=layStops(g.createLinearGradient(0,0,64,0),`${col},0@0 ${col},1@.5 ${col},0@1`);
  g.fillRect(0,1,64,2); });
 const k=ctx.globalAlpha; ctx.globalAlpha=k*Math.min(1,a); ctx.drawImage(c,x-hw,y-th,hw*2,th*2); ctx.globalAlpha=k; }
onCanvasesLost(()=>{ STILLS.clear(); STRIPS.clear(); LIGHTS.clear(); LAY_NEXT.clear(); });
