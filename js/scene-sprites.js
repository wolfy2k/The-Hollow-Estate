/* The Hollow Estate · js/scene-sprites.js
   Canvas sprites: drawSprite (a living figure, scene-puppet.js), its ground shadow, the walk and the run, death.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Half width and half height of the ring at the feet of a figure drawn w x h: the turn / target mark and every ground wave. */
function ringSize(w,h){ return{rx:Math.min(w*.44,L.spacing*.52),ry:Math.max(8,h*.045)}; }
/** Draw figure `src` h px tall with its feet at (x, y), in pose o.pose (scene-paint-rig.js) on his own canvas o.slot. While it is
 *  not ready, the painting stands in for it. */
function drawSprite(ctx,src,x,y,h,o={}){ const fig=figShown(src,o); if(!fig)return drawPainting(ctx,src,x,y,h,o);
 const w=h*figAsp(src),{p,pic}=fig;
 const alpha=o.alpha!=null?o.alpha:1;
 ctx.save(); ctx.translate(x,y);
 ctx.globalAlpha=alpha;
 spriteGround(ctx,w);
 if(!o.death)spriteCast(ctx,fig.cast,h,o);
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
 const soft=(q,a)=>{ if(a<=0)return; ctx.globalAlpha=alpha*a; drawFig(ctx,q,h); ctx.globalAlpha=alpha; };
 if(o.death){ soft(fig.halo,clamp(1-o.death.t*4,0,1)); drawDeath(ctx,pic,h,o.death); ctx.restore(); return; }
 const sway=o.sway||0;
 ctx.save(); if(sway){ ctx.translate(0,-h*SPRITE_SEAM); ctx.rotate(sway); ctx.translate(0,h*SPRITE_SEAM); } // halo and glow follow the body
 soft(fig.halo,1); // the soft dark halo that lifts a figure off the background
 if(o.glow)soft(figGlow(p,pic,o.glow),1);
 ctx.restore();
 spriteBody(ctx,pic,h,sway);
 if(o.flash>0){ ctx.globalCompositeOperation='lighter'; // a blow: the figure's own colours added once more, up to +160 %
  for(let f=Math.min(2,o.flash*1.6);f>.01;f--){ ctx.globalAlpha=alpha*Math.min(1,f); spriteBody(ctx,pic,h,sway); } }
 ctx.restore(); }
/** A figure's picture (or its halo, shadow, glow) h px tall, its feet at 0, 0. */
function drawFig(ctx,q,h){ const k=h/q.H; ctx.drawImage(q.c,-q.x*k,-q.y*k,q.c.width*k,q.c.height*k); }
/** The painted portrait of a figure that is not drawn yet (a slow connection), feet on the same ground. */
function drawPainting(ctx,src,x,y,h,o){ const im=IMG[src.replace('_nl','')]; if(!im||!im.complete||!im.naturalWidth||o.death)return;
 const w=h*im.naturalWidth/im.naturalHeight; ctx.save(); ctx.translate(x,y); if(o.flip)ctx.scale(-1,1);
 ctx.globalAlpha=o.alpha!=null?o.alpha:1; ctx.drawImage(im,-w/2,-h,w,h); ctx.restore(); }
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
/* Cast shadow: the figure's shape laid on the ground, away from the lantern light (o.lit: its side, 0 = between the rows) and
   toward the viewer, so it never falls over a neighbour's legs. */
function spriteCast(ctx,cast,h,o){ const side=-Math.sign((o.flip?-1:1)*(o.lit||0)); ctx.save(); ctx.globalAlpha*=.85;
 ctx.transform(o.flip?-1:1,0,-side*.62,-(PORTRAIT?.13:.15),0,3); // x leans with height, y folds down flat
 drawFig(ctx,cast,h); ctx.restore(); }
const SPRITE_SEAM=.15; // the ankle line, a share of the height: below it nothing moves
/* A figure with ankle-pivot upper-body sway. */
function spriteBody(ctx,pic,h,sway){ if(!sway)return drawFig(ctx,pic,h); const seamY=-h*SPRITE_SEAM,k=h/pic.H;
 const dx=-pic.x*k,dy=-pic.y*k,dw=pic.c.width*k,dh=pic.c.height*k;
 // lower band, static; its top clip edge tilts with the sway so the
 // two halves partition the figure exactly — no gap, no double-draw
 const tilt=Math.tan(sway),x0=dx-4,x1=dx+dw+4,yBot=dy+dh+4;
 ctx.save();ctx.beginPath();
 ctx.moveTo(x0,seamY+x0*tilt);ctx.lineTo(x1,seamY+x1*tilt);
 ctx.lineTo(x1,yBot);ctx.lineTo(x0,yBot);ctx.closePath();ctx.clip(); drawFig(ctx,pic,h); ctx.restore();
 // upper body rotates about the ankle pivot (0,seamY): displacement
 // is zero at the seam and grows with height, so the head arcs
 // while the feet never leave the ground line
 ctx.save();
 ctx.translate(0,seamY);ctx.rotate(sway);ctx.translate(0,-seamY);
 // clip in image space (under the rotation), so its bottom edge is
 // the same tilted seam line the lower band was clipped against
 ctx.beginPath();ctx.rect(x0,dy-4,dw+8,seamY-dy+4);ctx.clip(); drawFig(ctx,pic,h); ctx.restore(); }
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
function drawDeath(ctx,pic,h,o){ const k=h/pic.H,dx=-pic.x*k,dy=-pic.y*k,dw=pic.c.width*k,dh=pic.c.height*k;
 const t=o.t,B=BURN.b,H=Math.min(420,Math.round(dh)),W=Math.max(2,Math.round(H*dw/dh));
 if(B.width!==W||B.height!==H){ B.width=W; B.height=H; } const g=B.getContext('2d'),p=clamp((t-.1)/.9,0,1),f=-.1+p*1.06;
 const lay=(char,mask,mode)=>{ g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H);
  g.drawImage(pic.c,0,0,W,H);
  if(char){ g.globalCompositeOperation='source-atop'; g.fillStyle=char; g.fillRect(0,0,W,H); }
  if(mask){ g.globalCompositeOperation='destination-in'; g.drawImage(mask,0,0,W,H); }
  ctx.globalCompositeOperation=mode; ctx.drawImage(B,dx,dy,dw,dh); };
 ctx.save(); lay(`rgba(8,7,12,${.72*clamp(p*2.2,0,1)})`,burnMask(f,false),'source-over');
 if(p>0&&p<1){ const m=burnMask(f,true); lay(`rgb(${o.col})`,m,'lighter'); }
 if(t<.16){ ctx.globalAlpha=1-t/.16; lay(`rgba(${o.col},.55)`,null,'lighter'); }
 ctx.restore(); }
/* Hero walk animation (WALK_ANIM, data-classes.js), driven by the ground walked, never by the clock. Every walk knows
   its length D and how far along it is (d): the party's walks (s.gait, set by gaitTween), the errand hero's
   (s.errand.gait), each hero's own way to and from the camp fire (campWalk). The first ~0.6 step of ground leads into the
   stride, then the cycle runs (phase locked to the ground, so a planted foot never slides, whether the world scrolls past or
   the hero crosses a still screen), the last ~0.6 step leads out of it, ending exactly as the ground stops. A walk too short
   for both squeezes them. */
/** The pose at d px of a walk D px long (0: standing). rank: ranks step off a little later (0.15 step each), so the four never
 *  step in unison; all of them stop together. run: he hurries, mid-walk only. Sets an.puff on each footfall. */
function walkPose(an,A,d,D,rank,run){ const step=Math.max(8,A.step*L.sprite),off=rank*.15*step,len=D-off,x=d-off;
 if(len<=1||x<=0||x>=len){ an.lastStep=null; return 0; }
 let ls=step*.6,le=step*.6; if(ls+le>len){ const k=len/(ls+le); ls*=k; le*=k; }
 if(x<ls)return {start:x/ls};
 if(x>len-le)return {stop:(x-(len-le))/le,from:(len-le-ls)/step/2%1};
 const lp=run?x/Math.max(8,A.run.step*L.sprite):(x-ls)/step,st=Math.floor(lp);
 if(an.lastStep!=null&&st!==an.lastStep)an.puff=true; an.lastStep=st;
 return run?{run:lp/2%1}:{loop:lp/2%1}; }
/** The pose of a hero on the walk g ({d, D, run}), or null: he stands. */
function heroWalk(an,g,rank,cls){ return g?walkPose(an,WALK_ANIM[cls],g.d,g.D,rank,!!(g.run&&WALK_ANIM[cls].run)):0; }
/** One hero's own walk to or from the camp fire ({d, D, flip}), null when he is not walking there. */
function campWalk(i,n,pos,sit){ const s=scene(); if(!(sit>.002&&sit<.998)||s.walking)return null;
 const tgt=s.campSitT==null?1:s.campSitT,a=campHeroPos(i,n,1-tgt).x,b=campHeroPos(i,n,tgt).x,D=Math.abs(b-a);
 return {d:clamp(Math.abs(pos.x-a),0,D),D,flip:b<a}; }
/* Light painted onto a figure, clipped to its own shape: a broad warm wash on the lantern's side (strongest at
   lantern height, gone by the boots and the crown), a cool moonlit wash on the far shoulder, a form shadow between
   them, and a fine broken rim on each edge. Nothing is drawn outside the figure, so no outline of light around it.
   o.rimDX / rimDY: where the lantern is; o.rimWarm / rimCool: the colours (their alpha = how near the light is). */
/** The washes and rims: [mode, alpha, colour, x, y, radius of its field, how far the edge band reaches in, dx, dy, a soft band].
 * @returns {[any,number,string,number,number,number,number,number,number,boolean][]} */
function lightPasses(FW,FH,o){ const sx=Math.sign(o.rimDX||0),sy=Math.sign(o.rimDY||0); if(!sx&&!sy)return [];
 const cx=FW/2+sx*FW*.5,cy=sx?FH*.56:FH*1.02,R=FH*(sx?.62:.9),mx=FW/2-sx*FW*.55;
 const warm=o.rimWarm||'rgba(255,190,96,.7)',cool=o.rimCool||'rgba(140,205,255,.5)';
 return [['multiply',.62,'rgba(20,26,48,.8)',mx,FH*.72,FH*.62,0,0,0,false], // the side away from the lantern sinks into the night
  ['color-dodge',.42,warm,cx,cy,R,0,0,0,false],
  ['screen',.5,warm,cx,cy,R,30,sx,sy,true],
  ['screen',.9,warm,cx,cy,R*.95,2.6,sx,sy,false],
  ['screen',.42,cool,mx,FH*.12,FH*.75,26,-sx||.3,-.5,true],
  ['screen',.6,cool,mx,FH*.1,FH*.7,2,-sx||.3,-.45,false]]; }
/** One pass on its own canvas tg, cut to the shape of spr: soft is a tiny copy of spr (stretched back up = blurred). */
function lightPass(tg,spr,soft,FW,FH,[,,col,x,y,r,cut,dx,dy,blurred]){ const u=FH/480,fade=k=>col.replace(/[\d.]+\)$/,m=>parseFloat(m)*k+')');
 tg.globalCompositeOperation='source-over'; tg.clearRect(0,0,FW,FH); tg.drawImage(spr,0,0,FW,FH); tg.globalCompositeOperation='source-in';
 const f=tg.createRadialGradient(x,y,0,x,y,r); f.addColorStop(0,col); f.addColorStop(.5,fade(.5)); f.addColorStop(1,fade(0));
 tg.fillStyle=f; tg.fillRect(0,0,FW,FH);
 if(cut){ tg.globalCompositeOperation='destination-out'; tg.drawImage(blurred?soft:spr,-dx*cut*u,-dy*cut*u,FW,FH); } }
/** The two canvases the passes need: {tg, soft}. */
function lightTools(spr,FW,FH){ const tmp=figCanvas(FW,FH),soft=figCanvas(Math.max(4,FW>>4),Math.max(8,FH>>4));
 soft.getContext('2d').drawImage(spr,0,0,soft.width,soft.height); return {tg:tmp.getContext('2d'),tmp,soft}; }
function bakeLight(g,spr,x0,y0,FW,FH,o){ const T=lightTools(spr,FW,FH);
 for(const p of lightPasses(FW,FH,o)){ lightPass(T.tg,spr,T.soft,FW,FH,p);
  g.save(); g.globalCompositeOperation=p[0]; g.globalAlpha=p[1]; g.drawImage(T.tmp,x0,y0,FW,FH); g.restore(); } }
/** The same light as three canvases to lay on in order, [mode, alpha, canvas]: for a figure made of parts, each takes its share. */
function* lightLayers(spr,FW,FH,o){ const P=lightPasses(FW,FH,o); for(const p of P.slice(0,2)){ const T=lightTools(spr,FW,FH);
  lightPass(T.tg,spr,T.soft,FW,FH,p); yield /** @type {[any,number,HTMLCanvasElement]} */([p[0],p[1],T.tmp]); }
 const T=lightTools(spr,FW,FH),all=figCanvas(FW,FH),g=all.getContext('2d'); g.globalCompositeOperation='screen';
 for(const p of P.slice(2)){ lightPass(T.tg,spr,T.soft,FW,FH,p); g.globalAlpha=p[1]; g.drawImage(T.tmp,0,0); }
 yield /** @type {[any,number,HTMLCanvasElement]} */(['screen',1,all]); }
