/* The Hollow Estate · js/scene-sprites.js
   Canvas sprites: silhouette/bake cache, drawSprite, ground shadow and death dissolve.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Cached dark silhouette of a sprite, for the ink outline pass.
   Kept small (≤320px tall): it is stamped many times per frame. Its alpha is raised to the 4th power, so painted smoke
   and veils (half transparent) get no contour: stamped eight times they used to add up to a solid dark box. */
function silhouette(img){ if(img._sil)return img._sil;
 const sh=Math.min(img.naturalHeight,320),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas');
 c.width=sw;c.height=sh;
 const g=c.getContext('2d'); g.drawImage(img,0,0,sw,sh);
 g.globalCompositeOperation='source-in'; g.fillStyle='#02040a';
 g.fillRect(0,0,sw,sh);
 const e=document.createElement('canvas'); e.width=sw; e.height=sh; // squared twice through a copy: a canvas is never its own source
 const q=e.getContext('2d'); q.drawImage(c,0,0); g.globalCompositeOperation='destination-in'; g.drawImage(e,0,0);
 q.clearRect(0,0,sw,sh); q.drawImage(c,0,0); g.drawImage(e,0,0);
 img._sil=c; return c; }
/* The figure's own shape as a soft black smudge (tiny, so stretching it back up is the blur), fading toward the head:
   the cast shadow on the ground. */
function castShape(img){ if(img._cast)return img._cast;
 const h=72,w=Math.max(6,Math.round(h*img.naturalWidth/img.naturalHeight)),p=6;
 const c=document.createElement('canvas'); c.width=w+p*2; c.height=h+p*2; const g=c.getContext('2d'),S=silhouette(img);
 g.globalAlpha=.2; for(let i=0;i<12;i++){ const a=i*.524,r=i%2?1.2:2.6; g.drawImage(S,p+Math.cos(a)*r,p+Math.sin(a)*r,w,h); }
 g.globalAlpha=1; g.globalCompositeOperation='destination-in';
 const f=g.createLinearGradient(0,p,0,p+h); f.addColorStop(0,'rgba(0,0,0,.12)'); f.addColorStop(.6,'rgba(0,0,0,.55)');
 f.addColorStop(1,'#000');
 g.fillStyle=f; g.fillRect(0,0,c.width,c.height);
 img._cast={c,h,p}; return img._cast; }
/* Brightened/saturated sprite baked once — applying ctx.filter to every
   figure every frame was a frame-cost (and thus flicker) source on phones. */
function brightSprite(img){ if(img._bright)return img._bright;
 const sh=Math.min(img.naturalHeight,720),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas'); c.width=sw; c.height=sh;
 const g=c.getContext('2d');
 g.filter='brightness(1.08) saturate(1.1) contrast(1.05)';
 g.drawImage(img,0,0,sw,sh);
 img._bright=c; return c; }
/** Half width and half height of the ring at the feet of a figure drawn w x h: the turn / target mark and every ground wave. */
function ringSize(w,h){ return{rx:Math.min(w*.44,L.spacing*.52),ry:Math.max(8,h*.045)}; }
function drawSprite(ctx,src,x,y,h,o={}){ const img=IMG[src]; if(!img||!img.complete||!img.naturalWidth)return;
 const w=h*img.naturalWidth/img.naturalHeight;
 const alpha=o.alpha!=null?o.alpha:1;
 ctx.save(); ctx.translate(x,y);
 ctx.globalAlpha=alpha;
 spriteGround(ctx,w);
 if(!o.death)spriteCast(ctx,o.layers&&IMG[o.layers[0].src]||img,h,o);
 if(o.ring){ ctx.save();ctx.globalAlpha=alpha*(o.ringAlpha!=null?o.ringAlpha:1);
  ctx.strokeStyle=o.ring; ctx.lineWidth=3.5;
  const{rx,ry}=ringSize(w,h);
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
 if(o.death){ ctx.filter='none'; drawDeath(ctx,fig,dx,dy,dw,dh,o.death); ctx.restore(); return; }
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
 // tight contact shadow under the soles; the figure's own cast shadow (spriteCast) does the rest
 ctx.save();ctx.translate(0,4);ctx.scale(1,.2);
 const csh=ctx.createRadialGradient(0,0,3,0,0,w*.42);
 csh.addColorStop(0,'rgba(0,0,0,.82)');csh.addColorStop(.5,'rgba(0,0,0,.5)');
 csh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=csh;ctx.beginPath();ctx.arc(0,0,w*.42,0,6.283);ctx.fill();ctx.restore();
}
/* Cast shadow: the figure's shape laid on the ground, away from the lantern light (o.rimDX: the lit side) and toward the
   viewer, so it never falls over a neighbour's legs. */
function spriteCast(ctx,img,h,o){ const S=castShape(img),k=h/S.h,lit=(o.flip?-1:1)*(o.rimDX||0),side=lit?-Math.sign(lit):0;
 ctx.save(); ctx.globalAlpha*=.85;
 ctx.transform(o.flip?-1:1,0,-side*.62,-(PORTRAIT?.13:.15),0,3); // x leans with height, y folds down flat
 ctx.drawImage(S.c,-S.c.width*k/2,-h-S.p*k,S.c.width*k,S.c.height*k); ctx.restore(); }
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
/** Death burn, 0..1 per cell: when that spot of a figure goes (the head first, but in ragged tongues, never along a line). */
const BURN={n:72,th:/** @type {Float32Array|null} */(null),c:document.createElement('canvas'),b:document.createElement('canvas')};
function burnField(){ if(BURN.th)return BURN.th; const n=BURN.n,th=new Float32Array(n*n);
 const lat=(x,y,k)=>{ const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),q=(a,
  b)=>extHash(a*7.13+b*31.7+k);
  return (q(X,Y)*(1-u)+q(X+1,Y)*u)*(1-v)+(q(X,Y+1)*(1-u)+q(X+1,Y+1)*u)*v; };
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const f=.5*lat(x/11,y/11,1)+.32*lat(x/5,y/5,2)+.18*lat(x/2.2,y/2.2,3);
  th[y*n+x]=y/n*.52+f*.7-.1; }
 BURN.c.width=BURN.c.height=n; return BURN.th=th; }
/** The burn field as a mask at front f: what is left of the figure, or (glow) the hot seam running ahead of the hole. */
function burnMask(f,glow){ const th=burnField(),n=BURN.n,g=BURN.c.getContext('2d'),im=g.createImageData(n,n),d=im.data;
 for(let i=0;i<n*n;i++){ const k=th[i]-f; d[i*4]=d[i*4+1]=d[i*4+2]=255;
  d[i*4+3]=glow?(k<0||k>.13?0:255*Math.pow(1-k/.13,1.6)):255*clamp(k/.03,0,1); }
 g.putImageData(im,0,0); return BURN.c; }
/* Death, drawn in the figure's own (tilted, sunk) frame, feet at y=0. t = linear progress. 0-.16 the painted figure flares
   · then it chars while holes eat through it from the head down, a glowing seam (o.col) running along their edges. */
function drawDeath(ctx,fig,dx,dy,dw,dh,o){ const t=o.t,B=BURN.b,H=Math.min(420,Math.round(dh)),W=Math.max(2,Math.round(H*dw/dh));
 if(B.width!==W||B.height!==H){ B.width=W; B.height=H; } const g=B.getContext('2d'),p=clamp((t-.1)/.9,0,1),f=-.1+p*1.06;
 const lay=(char,mask,mode)=>{ g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H); g.drawImage(fig.c,0,0,W,H);
  if(char){ g.globalCompositeOperation='source-atop'; g.fillStyle=char; g.fillRect(0,0,W,H); }
  if(mask){ g.globalCompositeOperation='destination-in'; g.drawImage(mask,0,0,W,H); }
  ctx.globalCompositeOperation=mode; ctx.drawImage(B,dx,dy,dw,dh); };
 ctx.save(); lay(`rgba(8,7,12,${.72*clamp(p*2.2,0,1)})`,burnMask(f,false),'source-over');
 if(p>0&&p<1){ const m=burnMask(f,true); lay(`rgb(${o.col})`,m,'lighter'); }
 if(t<.16){ ctx.globalAlpha=1-t/.16; lay(`rgba(${o.col},.55)`,null,'lighter'); }
 ctx.restore(); }
/* Light painted onto a baked figure, clipped to its own shape: a broad warm wash on the lantern's side (strongest at
   lantern height, gone by the boots and the crown), a cool moonlit wash on the far shoulder, a form shadow between
   them, and a fine broken rim on each edge. Nothing is drawn outside the figure, so no outline of light around it.
   o.rimDX / rimDY: where the lantern is; o.rimWarm / rimCool: the colours (their alpha = how near the light is). */
function bakeLight(g,spr,x0,y0,FW,FH,o){ const sx=Math.sign(o.rimDX||0),sy=Math.sign(o.rimDY||0); if(!sx&&!sy)return;
 const u=FH/480,tmp=document.createElement('canvas'); tmp.width=FW; tmp.height=FH; const tg=tmp.getContext('2d');
 const soft=document.createElement('canvas'); soft.width=Math.max(4,FW>>4); soft.height=Math.max(8,FH>>4);
 soft.getContext('2d').drawImage(spr,0,0,soft.width,soft.height); // stretched back up = a blurred copy
 const cx=FW/2+sx*FW*.5,cy=sx?FH*.56:FH*1.02,R=FH*(sx?.62:.9);
 // field: colour at the light's place, fading with distance; cut: how far the edge band reaches into the body
 const pass=(mode,alpha,col,x,y,r,cut,dx,dy,blurred)=>{ tg.globalCompositeOperation='source-over'; tg.clearRect(0,0,FW,FH);
  tg.drawImage(spr,0,0,FW,FH); tg.globalCompositeOperation='source-in';
  const f=tg.createRadialGradient(x,y,0,x,y,r); f.addColorStop(0,col); f.addColorStop(.5,col.replace(/[\d.]+\)$/,m=>parseFloat(m)*.5+')'));
  f.addColorStop(1,col.replace(/[\d.]+\)$/,'0)')); tg.fillStyle=f; tg.fillRect(0,0,FW,FH);
  if(cut){ tg.globalCompositeOperation='destination-out'; tg.drawImage(blurred?soft:spr,-dx*cut*u,-dy*cut*u,FW,FH); }
  g.save(); g.globalCompositeOperation=mode; g.globalAlpha=alpha; g.drawImage(tmp,x0,y0,FW,FH); g.restore(); };
 const warm=o.rimWarm||'rgba(255,190,96,.7)',cool=o.rimCool||'rgba(140,205,255,.5)',mx=FW/2-sx*FW*.55;
 pass('multiply',.62,'rgba(20,26,48,.8)',mx,FH*.72,FH*.62,0,0,0,false); // the side away from the lantern sinks into the night
 pass('color-dodge',.42,warm,cx,cy,R,0,0,0,false);
 pass('screen',.5,warm,cx,cy,R,30,sx,sy,true);
 pass('screen',.9,warm,cx,cy,R*.95,2.6,sx,sy,false);
 pass('screen',.42,cool,mx,FH*.12,FH*.75,26,-sx||.3,-.5,true);
 pass('screen',.6,cool,mx,FH*.1,FH*.7,2,-sx||.3,-.45,false);
}
/* Baked figure: brightened sprite + 8-direction ink outline + soft halo
   + the lantern and moon light painted onto it (bakeLight; plus a halo when acting or targeted), rendered once per variant.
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
 g.save();g.globalAlpha=.6; // fine ink contour so the figure sits in the scene
 for(let i=0;i<8;i++){const a=i*Math.PI/4;
  g.drawImage(sil,x0+Math.cos(a)*2.8*u,y0+Math.sin(a)*2.8*u,FW,FH);}
 g.restore();
 const spr=brightSprite(img);
 if(tintQ)g.filter=`hue-rotate(${tintQ}deg)`;
 if(o.dim){ // non-targets: darkened and drained at FULL alpha (not a faded ghost)
  g.filter=(tintQ?`hue-rotate(${tintQ}deg) `:'')+'brightness(.42) saturate(.35)';
  g.drawImage(spr,x0,y0,FW,FH); }
 else{
  if(o.glow){ g.shadowColor=o.glow; g.shadowBlur=46*u; g.drawImage(spr,x0,y0,FW,FH); g.shadowBlur=0; g.shadowColor='transparent'; }
  g.drawImage(spr,x0,y0,FW,FH);
  g.filter='none';
  bakeLight(g,spr,x0,y0,FW,FH,o); }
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
 for(const k of Object.keys(IMG))if(!PAINTERS[k])IMG[k]._sil=IMG[k]._bright=IMG[k]._cast=null; }); // drawn figures are replaced whole (pkInstall)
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
let warmSig='',warmLeft=/** @type {{src:string,o:any}[]} */([]); // the frames still to bake for the party that stands
/** The lantern light on a figure by rank (0 = nearest the lantern between or ahead of the lines): bright in front, dim at the back.
 *  One set for exploring and fighting, so the baked frames are shared. */
const RIM_FALL=[.86,.66,.5,.38];
function figureRim(rank,enemy){ const a=RIM_FALL[clamp(rank,0,3)];
 return {rimWarm:enemy?`rgba(255,172,88,${(a*.44).toFixed(2)})`:`rgba(255,184,92,${a})`,
  rimCool:enemy?'rgba(150,215,255,.7)':'rgba(140,200,255,.62)',
  rimDX:PORTRAIT?0:enemy?-7:7,rimDY:PORTRAIT?7:0}; }
/** Bake the walk cycles of these hero classes (opts: each one's drawSprite options) while the party stands (call every
 *  frame), one frame per quiet moment: a
 *  walk then never meets an unbaked frame. Order: standing frame, the loop, the start, the stop. Draws of the
 *  vector frames are asked for in the same order (pkPrefer). */
function warmFigures(classes,opts){ const sig=classes.map((c,i)=>c+figKey({src:''},opts[i])).join();
 if(sig!==warmSig){ warmSig=sig; warmLeft=[];
  classes.forEach((c,ci)=>{ const A=WALK_ANIM[c],all=walkFrames(c),o=opts[ci]; if(!A)return;
   const add=(...l)=>l.forEach(src=>warmLeft.push({src,o}));
   add(all[0],...all.slice(A.start,A.start+A.loop.length),...all.slice(1,A.start),...all.slice(A.start+A.loop.length));
   const run=/** @type {any} */(A).run; if(run)add(...[...Array(run.n)].map((_,i)=>`assets/h-${c}-r${i}.webp`)); }); // then his run
  pkPrefer(warmLeft.map(w=>w.src)); }
 while(warmLeft.length&&figBaked(warmLeft[0].src,warmLeft[0].o))warmLeft.shift();
 if(warmLeft.length)bakeSoon(warmLeft[0].src,warmLeft[0].o); }
