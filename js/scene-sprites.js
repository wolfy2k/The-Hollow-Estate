/* The Hollow Estate · js/scene-sprites.js
   Canvas sprites: silhouette/bake cache, drawSprite, ground shadow and death dissolve.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Cached dark silhouette of a sprite, for the ink outline pass.
   Kept small (≤320px tall): it is stamped many times per frame. */
function silhouette(img){ if(img._sil)return img._sil;
 const sh=Math.min(img.naturalHeight,320),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas');
 c.width=sw;c.height=sh;
 const g=c.getContext('2d'); g.drawImage(img,0,0,sw,sh);
 g.globalCompositeOperation='source-in'; g.fillStyle='#02040a';
 g.fillRect(0,0,sw,sh);
 img._sil=c; return c; }
/* Brightened/saturated sprite baked once — applying ctx.filter to every
   figure every frame was a frame-cost (and thus flicker) source on phones. */
function brightSprite(img){ if(img._bright)return img._bright;
 const sh=Math.min(img.naturalHeight,720),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas'); c.width=sw; c.height=sh;
 const g=c.getContext('2d');
 g.filter='brightness(1.08) saturate(1.1) contrast(1.05)';
 g.drawImage(img,0,0,sw,sh);
 img._bright=c; return c; }
function drawSprite(ctx,src,x,y,h,o={}){ const img=IMG[src]; if(!img||!img.complete||!img.naturalWidth)return;
 const w=h*img.naturalWidth/img.naturalHeight;
 const alpha=o.alpha!=null?o.alpha:1;
 ctx.save(); ctx.translate(x,y);
 ctx.globalAlpha=alpha;
 spriteGround(ctx,w);
 if(o.ring){ ctx.save();ctx.globalAlpha=alpha*(o.ringAlpha!=null?o.ringAlpha:1);
  ctx.strokeStyle=o.ring; ctx.lineWidth=3.5;
  const rx=Math.min(w*.44,L.spacing*.52),ry=Math.max(8,h*.045);
  // shape carries the meaning, not hue alone: valid targets get a dashed
  // ring, the acting combatant a solid double ring
  if(o.ringDash)ctx.setLineDash([8,6]);
  ctx.beginPath();ctx.ellipse(0,5,rx,ry,0,0,6.283);ctx.stroke();
  if(o.ringDouble){ ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(0,5,rx*.78,ry*.72,0,0,6.283);ctx.stroke(); }
  ctx.restore(); }
 /* Feet planted, rest moves. Shadow, light pool and ring above stay
    on the ground line, and so do the feet: idle/gait motion NEVER
    translates the sprite (the old bodyX/bodyY rise-and-shift lifted
    the whole figure off its planted shadow — levitation). Instead
    o.sway rotates only the body ABOVE the ankles about an ankle
    pivot, while the lower band (feet, shins, robe hem) is drawn
    pixel-identical every frame. o.rot remains whole-body rotation
    about the feet for lunges/death falls, where the whole figure
    really does move. Rigid throughout: no scale/squash/skew — a
    person does not grow/shrink. */
 ctx.rotate(o.rot||0);
 if(o.flip)ctx.scale(-1,1);
 // one baked figure (ink outline + halo + rim light pre-rendered):
 // the old path stamped 11 shadowBlur draws per figure per frame,
 // which is what made phone GPUs flicker and show raster-tile blocks
 const fig=o.layers?mixFigures(o.layers,o):figureSprite(img,o),k=h/fig.FH;
 if(o.flash>0)ctx.filter=`brightness(${1+o.flash*1.6}) saturate(${1-o.flash*.5})`;
 else if(o.down)ctx.filter='saturate(.3) brightness(.78)'; // Death's Door: drained of colour
 const dw=fig.c.width*k,dh=fig.c.height*k,dx=-dw/2,dy=-h-fig.pad*k;
 const sway=o.sway||0;
 if(o.death){ ctx.filter='none'; drawDeath(ctx,fig,img,h,dx,dy,dw,dh,o.death.t); ctx.restore(); return; }
 spriteBody(ctx,fig,h,dx,dy,dw,dh,sway);
 ctx.restore(); }
/* Ground lantern light pool and contact shadow under a sprite. */
function spriteGround(ctx,w){
 // warm pool of lantern light on the ground under the figure
 ctx.save();ctx.globalCompositeOperation='screen';
 ctx.translate(0,6);ctx.scale(1,.30);
 const poolA=.09*(.35+.65*clamp((EXP?EXP.torch:100)/100,0,1));
 const wp=ctx.createRadialGradient(0,0,4,0,0,w*.52);
 wp.addColorStop(0,`rgba(255,192,102,${poolA})`);wp.addColorStop(1,'rgba(255,170,80,0)');
 ctx.fillStyle=wp;ctx.beginPath();ctx.arc(0,0,w*.52,0,6.283);ctx.fill();ctx.restore();
 // strong soft contact shadow anchoring the feet to the ground line
 ctx.save();ctx.translate(0,5);ctx.scale(1,.30);
 const csh=ctx.createRadialGradient(0,0,4,0,0,w*.48);
 csh.addColorStop(0,'rgba(0,0,0,.86)');csh.addColorStop(.65,'rgba(0,0,0,.52)');
 csh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=csh;ctx.beginPath();ctx.arc(0,0,w*.48,0,6.283);ctx.fill();ctx.restore();
}
/* Baked sprite with ankle-pivot upper-body sway. */
function spriteBody(ctx,fig,h,dx,dy,dw,dh,sway){
 if(!sway){ ctx.drawImage(fig.c,dx,dy,dw,dh); }
 else{ const seamY=-h*.15; // ankle/shin line: below this, nothing moves
  // lower band, static; its top clip edge tilts with the sway so the
  // two halves partition the figure exactly — no gap, no double-draw
  const tilt=Math.tan(sway),x0=dx-4,x1=dx+dw+4,yBot=dy+dh+4;
  ctx.save();ctx.beginPath();
  ctx.moveTo(x0,seamY+x0*tilt);ctx.lineTo(x1,seamY+x1*tilt);
  ctx.lineTo(x1,yBot);ctx.lineTo(x0,yBot);ctx.closePath();ctx.clip();
  ctx.drawImage(fig.c,dx,dy,dw,dh);ctx.restore();
  // upper body rotates about the ankle pivot (0,seamY): displacement
  // is zero at the seam and grows with height, so the head arcs
  // while the feet never leave the ground line
  ctx.save();
  ctx.translate(0,seamY);ctx.rotate(sway);ctx.translate(0,-seamY);
  // clip in image space (under the rotation), so its bottom edge is
  // the same tilted seam line the lower band was clipped against
  ctx.beginPath();ctx.rect(x0,dy-4,dw+8,seamY-dy+4);ctx.clip();
  ctx.drawImage(fig.c,dx,dy,dw,dh);ctx.restore(); }
}
/* Death dissolve, drawn in the figure's own (tilted, sunk) frame, feet at y=0.
   t = linear progress. 0–.13 white flash (~120ms) · .13–.40 crossfade to the cached
   ink silhouette · .35–1 the silhouette dissolves from the head down in ragged
   strips (a moving clip edge) with a faint rim at the edge. */
function drawDeath(ctx,fig,img,h,dx,dy,dw,dh,t){
 const sil=silhouette(img),sw=h*img.naturalWidth/img.naturalHeight;
 const x=clamp((t-.13)/.27,0,1);
 if(x<1){ ctx.save(); ctx.globalAlpha=1-x; ctx.drawImage(fig.c,dx,dy,dw,dh); ctx.restore(); }
 if(t<.13){ ctx.save(); ctx.globalAlpha=1-t/.13; ctx.filter='brightness(8) saturate(0)'; ctx.drawImage(fig.c,dx,dy,dw,dh); ctx.restore(); }
 if(x>0){ const dp=clamp((t-.35)/.65,0,1),N=6,cw=sw/N,sh0=sil.height;
  ctx.save(); ctx.globalAlpha=(t>.9?clamp((1-t)/.1,0,1):1)*x;
  for(let j=0;j<N;j++){ const e=-h+dp*h*1.08+Math.sin(j*2.3+1)*h*.035*dp; // top of what is left of this strip
   if(e>=0)continue; const top=Math.max(e,-h),sy=(top+h)/h*sh0;
   ctx.drawImage(sil,j*sil.width/N,sy,sil.width/N,sh0-sy,-sw/2+j*cw,top,cw+.6,-top); }
  if(dp>0&&dp<1){ const ey=-h+dp*h*1.08; ctx.globalCompositeOperation='screen'; ctx.fillStyle='rgba(190,205,225,.35)'; ctx.fillRect(-sw*.4,ey-1,sw*.8,2); }
  ctx.restore(); } }
/* Edge-clipped inner rim highlight, faded out over the lower ankle/boot band
   so warm lantern and cool moonlight never bleed as floating halos around feet. */
function bakeRim(g,spr,x0,y0,FW,FH,o){ const u=o.fh?o.fh/480:1; // u: hero frames baked below 480 keep the same line weights
 const rx=clamp((o.rimDX||0)*.58*u,-4.5*u,4.5*u),ry=clamp((o.rimDY||0)*.58*u,-4.5*u,4.5*u);
 if(!rx&&!ry)return;
 const tmp=document.createElement('canvas'); tmp.width=FW; tmp.height=FH;
 const tg=tmp.getContext('2d');
 const pass=(col,ox,oy,alpha)=>{
  tg.globalCompositeOperation='source-over'; tg.clearRect(0,0,FW,FH);
  tg.drawImage(spr,0,0,FW,FH);
  tg.globalCompositeOperation='source-in'; tg.fillStyle=col; tg.fillRect(0,0,FW,FH);
  tg.globalCompositeOperation='destination-out'; tg.drawImage(spr,ox,oy,FW,FH);
  tg.globalCompositeOperation='destination-in';
  const fade=tg.createLinearGradient(0,FH*.72,0,FH*.94);
  fade.addColorStop(0,'rgba(0,0,0,1)'); fade.addColorStop(1,'rgba(0,0,0,0)');
  tg.fillStyle=fade; tg.fillRect(0,0,FW,FH);
  g.save(); g.globalCompositeOperation='screen'; g.globalAlpha=alpha;
  g.drawImage(tmp,x0,y0,FW,FH); g.restore(); };
 pass(o.rimWarm||'rgba(255,196,108,.8)',-rx,-ry,.85);
 pass(o.rimCool||'rgba(145,210,255,.65)',rx,ry,.68);
}
/* Baked figure: brightened sprite + 8-direction ink outline + soft halo
   + edge-clipped warm/cool rim passes (or target glow), rendered once per variant.
   Per frame a figure is a single drawImage. */
const FIGCACHE={};
/** FIGCACHE key of a baked figure: the image plus every option that changes the bake. */
function figKey(img,o){ const tintQ=o.tint?Math.round(o.tint/7)*7:0;
 return [img.src,o.rimWarm||'',o.rimCool||'',o.rimDX||0,o.rimDY||0,o.glow||'',tintQ,o.dim?'dim':'',o.fh||600].join('|'); }
function figureSprite(img,o){ // LRU: a hit re-inserts the entry at the young end
 const tintQ=o.tint?Math.round(o.tint/7)*7:0;
 const key=figKey(img,o);
 if(FIGCACHE[key]){ const hit=FIGCACHE[key]; delete FIGCACHE[key]; FIGCACHE[key]=hit; return hit; }
 const FH=o.fh||600,u=o.fh?o.fh/480:1,pad=Math.round((o.glow?104:56)*u),aspect=img.naturalWidth/img.naturalHeight;
 // o.fh: bake height (hero walk / pose frames: heroFH()); u scales the blur, outline and rim widths with it
 const FW=Math.round(FH*aspect);
 const c=document.createElement('canvas');c.width=FW+pad*2;c.height=FH+pad*2;
 const g=c.getContext('2d'),x0=pad,y0=pad,sil=silhouette(img);
 g.save();g.beginPath();g.rect(0,0,c.width,y0+FH+6);g.clip();
 g.globalAlpha=.42;g.shadowColor='rgba(0,0,0,.9)';
 g.shadowBlur=34*u;g.shadowOffsetY=10*u;
 g.drawImage(sil,x0-FW*.035,y0-FH*.02+4*u,FW*1.07,FH*1.04);g.restore();
 g.save();g.globalAlpha=.78; // crisp ink contour so the figure sits in the scene
 for(let i=0;i<8;i++){const a=i*Math.PI/4;
  g.drawImage(sil,x0+Math.cos(a)*4.5*u,y0+Math.sin(a)*4.5*u,FW,FH);}
 g.restore();
 const spr=brightSprite(img);
 if(tintQ)g.filter=`hue-rotate(${tintQ}deg)`;
 if(o.dim){ // non-targets: darkened and drained at FULL alpha (not a faded ghost)
  g.filter=(tintQ?`hue-rotate(${tintQ}deg) `:'')+'brightness(.42) saturate(.35)';
  g.drawImage(spr,x0,y0,FW,FH); }
 else if(o.glow){g.shadowColor=o.glow;g.shadowBlur=72*u;
  g.drawImage(spr,x0,y0,FW,FH);g.drawImage(spr,x0,y0,FW,FH);}
 else{
  // subtle tight outer edge kiss clipped well above boots, then crisp inner rim
  const dx=clamp((o.rimDX||0)*.48*u,-3.5*u,3.5*u),dy=clamp((o.rimDY||0)*.48*u,-3.5*u,3.5*u);
  g.save();g.beginPath();g.rect(0,0,c.width,y0+FH*.82);g.clip();
  g.shadowBlur=7*u;g.shadowColor=o.rimWarm||'rgba(255,186,92,.55)';
  g.shadowOffsetX=dx;g.shadowOffsetY=dy;g.drawImage(spr,x0,y0,FW,FH);
  g.shadowColor=o.rimCool||'rgba(140,205,255,.42)';
  g.shadowOffsetX=-dx;g.shadowOffsetY=-dy;g.drawImage(spr,x0,y0,FW,FH);
  g.restore();
  g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
  g.drawImage(spr,x0,y0,FW,FH);
  g.filter='none';
  bakeRim(g,spr,x0,y0,FW,FH,o); }
 const fig={c,FH,pad}; FIGCACHE[key]=fig;
 const keys=Object.keys(FIGCACHE);
 if(keys.length>340)delete FIGCACHE[keys[0]]; // a party's 4 x 70 frames (walk 32, run 16, idle 12, hit 10) stay cached
 return fig; }
/* Hero walk animation (WALK_ANIM, data-classes.js), driven by the ground walked, never by the clock. Every walk knows
   its length D and how far along it is (d): the party's walks (s.gait, set by gaitTween), the errand hero's
   (s.errand.gait), each hero's own way to and from the camp fire (campWalk). The start frames cover the first ~0.6
   step of ground, the loop the middle (phase locked to the ground, so a planted foot never slides, whether the world
   scrolls past or the hero crosses a still screen), the stop frames the last ~0.6 step, ending exactly as the ground
   stops. A walk too short for both squeezes them. Standing shows frame 0. Frames share the standing sprite's canvas. */
/** All walk-frame paths of a hero class ([] without an animation). */
function walkFrames(cls){ const A=WALK_ANIM[cls];
 return A?[...Array(A.start+A.loop.length+A.stop)].map((_,i)=>`assets/h-${cls}-w${i}.webp`):[]; }
/** Bake height of a hero's walk and pose frames: the height he is drawn at in device pixels (+30%), rounded up to 40 px.
 *  A phone bakes about half the pixels of a 480 px frame, and a small layout change leaves the cache keys alone. */
function heroFH(){ return clamp(Math.ceil(L.sprite*Math.min(1.5,devicePixelRatio||1)*1.3/40)*40,240,480); }
/** drawSprite layers of the run frame at g.d of a run g.D px long (frames locked to the ground, like the walk; the walk
 *  frames still cover the start and the stop), or null while none of his run frames is baked (he walks on, they bake). */
function runLayer(an,h,g,rank,cls,o){ const R=/** @type {any} */(h).run,step=Math.max(8,R.step*L.sprite),x=g.d-rank*.15*step;
 const lp=Math.max(0,x)/step,st=Math.floor(lp),src=i=>`assets/h-${cls}-r${i}.webp`,want=Math.floor((lp/2)%1*R.n);
 if(an.lastStep!=null&&st!==an.lastStep)an.puff=true; an.lastStep=st;
 for(let d=0;d<R.n;d++){ const i=[want-d,want+d].map(j=>(j+R.n)%R.n).find(j=>figBaked(src(j),o)); // the nearest baked frame
  if(i!=null){ if(d)bakeSoon(src(want),o); return [{src:src(i),w:1,fh:o.fh}]; } }
 bakeSoon(src(want),o); return null; }
/** Walk frame at d px of a walk D px long. rank: ranks step off a little later (0.15 step each), so the four never
 *  step in unison; all of them stop together. Sets an.puff on each footfall of the loop. */
function walkFrame(an,A,d,D,rank){ const step=Math.max(8,A.step*L.sprite),n=A.loop.length,off=rank*.15*step;
 const len=D-off,x=d-off;
 if(len<=1||x<=0||x>=len){ an.lastStep=null; return 0; }
 let ls=step*.6,le=step*.6; if(ls+le>len){ const k=len/(ls+le); ls*=k; le*=k; }
 if(x<ls)return Math.min(A.start-1,Math.floor(x/ls*A.start));
 if(x>len-le)return A.start+n+Math.min(A.stop-1,Math.floor((x-(len-le))/le*A.stop));
 const lp=(x-ls)/step,st=Math.floor(lp);
 if(an.lastStep!=null&&st!==an.lastStep)an.puff=true; an.lastStep=st;
 const u=(lp/(/** @type {any} */(A).steps||2))%1; let i=n-1; while(i>0&&A.loop[i]>u)i--;
 return A.start+i; }
/** drawSprite layers for a hero (undefined: a class without walk frames, drawn on its standing sprite). g: the walk
 *  he is on ({d, D}) or null while standing; rim: the drawSprite rim options. Standing shows walk frame 0, so standing
 *  and walking are one drawing. A frame that is not baked yet is never baked here (that costs a whole frame, four
 *  heroes at once): the nearest baked frame stays on screen, and the wanted one is baked at the next quiet moment. */
function heroWalk(an,h,g,rank,rim,cls=h.cls){ const A=WALK_ANIM[cls]; if(!A)return undefined;
 const f=g?walkFrame(an,A,g.d,g.D,rank):0,o={...rim,fh:heroFH()},src=i=>`assets/h-${cls}-w${i}.webp`;
 const run=g&&g.run&&f>=A.start&&f<A.start+A.loop.length?runLayer(an,A,g,rank,cls,o):null; // hurrying: his run, mid-walk only
 if(run)return run;
 let use=f;
 if(!figBaked(src(f),o)){ const n=A.start+A.loop.length+A.stop; bakeSoon(src(f),o);
  use=0; for(let d=1;d<n;d++){ const i=[f-d,f+d].find(j=>j>=0&&j<n&&figBaked(src(j),o)); if(i!=null){ use=i; break; } } }
 return [{src:src(use),w:1,fh:o.fh}]; }
/** One hero's own walk to or from the camp fire ({d, D, flip}), null when he is not walking there. */
function campWalk(i,n,pos,sit){ const s=scene(); if(!(sit>.002&&sit<.998)||s.walking)return null;
 const tgt=s.campSitT==null?1:s.campSitT,a=campHeroPos(i,n,1-tgt).x,b=campHeroPos(i,n,tgt).x,D=Math.abs(b-a);
 return {d:clamp(Math.abs(pos.x-a),0,D),D,flip:b<a}; }
/** Cross-dissolve of several baked figures, weights summing to 1, on one reused canvas per slot (o.slot). Added with
 *  'lighter', so where every figure is opaque the result stays opaque (no see-through body mid-fade); bottoms and
 *  centres are aligned like drawSprite aligns them. layers: [{src,w,fh}]. A layer at full weight is used as is. */
const MIXCV={};
onCanvasesLost(()=>{ for(const C of [FIGCACHE,MIXCV])for(const k of Object.keys(C))delete C[k];
 for(const k of Object.keys(IMG))if(!PAINTERS[k])IMG[k]._sil=IMG[k]._bright=null; }); // drawn figures are replaced whole (pkInstall)
function mixFigures(layers,o){
 const live=layers.map(l=>({l,img:IMG[l.src]})).filter(x=>x.img&&x.img.complete&&x.img.naturalWidth&&x.l.w>.002);
 const tot=live.reduce((a,x)=>a+x.l.w,0)||1;
 const figs=live.map(x=>({fig:figureSprite(x.img,{...o,layers:undefined,fh:x.l.fh}),w:x.l.w/tot}));
 if(!figs.length)return figureSprite(IMG[layers[0].src],{...o,layers:undefined});
 if(figs.length===1||figs.some(f=>f.w>.995))return figs.reduce((a,f)=>f.w>a.w?f:a).fig;
 const FH=Math.max(...figs.map(f=>f.fig.FH));
 const pad=Math.max(...figs.map(f=>f.fig.pad*FH/f.fig.FH)),W=Math.ceil(Math.max(...figs.map(f=>f.fig.c.width*FH/f.fig.FH)));
 const H=Math.ceil(FH+pad*2),slot=o.slot||'mix';
 if(!MIXCV[slot]){ const ks=Object.keys(MIXCV); // slots are per-unit ids: cap the cache or it grows all session
  while(ks.length>=16)delete MIXCV[ks.shift()]; MIXCV[slot]={c:document.createElement('canvas'),sig:''}; }
 const m=MIXCV[slot];
 const sig=figs.map(f=>f.fig.c.width+':'+f.fig.FH+':'+f.w.toFixed(3)).join('|')+live.map(x=>x.l.src).join('|');
 if(m.sig!==sig){ m.sig=sig;
  if(m.c.width!==W||m.c.height!==H){ m.c.width=W; m.c.height=H; }
  const g=m.c.getContext('2d'); g.clearRect(0,0,W,H); g.globalCompositeOperation='lighter';
  figs.forEach(({fig,w})=>{ const k=FH/fig.FH,dw=fig.c.width*k;
   g.globalAlpha=w; g.drawImage(fig.c,(W-dw)/2,pad+FH-(fig.pad+fig.FH)*k,dw,fig.c.height*k); });
  g.globalAlpha=1; g.globalCompositeOperation='source-over'; }
 return {c:m.c,FH,pad}; }
/** Is the figure of asset src baked for drawSprite options o? Never draws or bakes anything. */
function figBaked(src,o){ const P=PAINTERS[src]; if(P&&!P.done)return false; const img=IMG[src];
 return !!(img&&img.complete&&img.naturalWidth&&FIGCACHE[figKey(img,o)]); }
let bakeAt=0; // earliest time (ms) the next figure may be baked
/** Bake a figure unless one was baked a moment ago: a bake takes a whole frame on a phone, so they are spaced out to a
 *  third of the time at most (the wait is twice the last bake). A figure not drawn yet is only asked for. */
function bakeSoon(src,o){ const P=PAINTERS[src],now=performance.now();
 if(P&&!P.done){ pkDrawSoon(IMG,src); return false; }
 if(now<bakeAt)return false;
 const img=IMG[src]; if(!img||!img.complete||!img.naturalWidth)return false;
 if(!FIGCACHE[figKey(img,o)])figureSprite(img,o);
 bakeAt=performance.now()+Math.max(16,(performance.now()-now)*2); return true; }
let warmSig='',warmLeft=[]; // the frames still to bake for the party that stands
/** Bake the walk cycles of these hero classes while the party stands (call every frame), one frame per quiet moment: a
 *  walk then never meets an unbaked frame. Order: standing frame, the loop, the start, the stop. Draws of the
 *  vector frames are asked for in the same order (pkPrefer). */
function warmFigures(classes,o){ const sig=classes.join()+'|'+figKey({src:''},o);
 if(sig!==warmSig){ warmSig=sig; warmLeft=[];
  for(const c of classes){ const A=WALK_ANIM[c],all=walkFrames(c); if(!A)continue;
   warmLeft.push(all[0],...all.slice(A.start,A.start+A.loop.length),...all.slice(1,A.start),...all.slice(A.start+A.loop.length));
   const run=/** @type {any} */(A).run; if(run)warmLeft.push(...[...Array(run.n)].map((_,i)=>`assets/h-${c}-r${i}.webp`)); } // then his run
  pkPrefer(warmLeft); }
 while(warmLeft.length&&figBaked(warmLeft[0],o))warmLeft.shift();
 if(warmLeft.length)bakeSoon(warmLeft[0],o); }
