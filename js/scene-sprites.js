/* The Hollow Estate · js/scene-sprites.js
   Canvas sprites: drawSprite (a figure from the press, scene-press.js, or its 2D bake), ground shadow and death dissolve.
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
 const g=c.getContext('2d'); g.drawImage(pkPix(img),0,0,sw,sh);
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
 const sh=Math.min(img.naturalHeight,560),sw=Math.max(2,Math.round(sh*img.naturalWidth/img.naturalHeight));
 const c=document.createElement('canvas'); c.width=sw; c.height=sh;
 const g=c.getContext('2d');
 g.filter='brightness(1.08) saturate(1.1) contrast(1.05)';
 g.drawImage(pkPix(img),0,0,sw,sh);
 img._bright=c; return c; }
/** Half width and half height of the ring at the feet of a figure drawn w x h: the turn / target mark and every ground wave. */
function ringSize(w,h){ return{rx:Math.min(w*.44,L.spacing*.52),ry:Math.max(8,h*.045)}; }
/** Width of a figure as it is turned: 1 to the right, -1 to the left (o.flip), between the two while it turns round (o.look), never thin. */
function spriteLook(o){ const l=o.look??(o.flip?-1:1); return l<0?Math.min(l,-.5):Math.max(l,.5); }
function drawSprite(ctx,src,x,y,h,o={}){ const img=IMG[src]; if(!img||!img.complete||!img.naturalWidth)return;
 const w=h*img.naturalWidth/img.naturalHeight;
 const alpha=o.alpha!=null?o.alpha:1;
 /* One finished figure (ink outline, halo, painted light): posed live by the press, or the still 2D bake where it cannot be
    used. While its parts are still being drawn (the first moments on stage) it simply is not there yet. */
 if(o.death)o.flash=0;
 const press=o.fig||pressFigure(src,o,h); if(!press&&o.waits)return;
 const fig=press||figureSprite(img,{...o,fh:pressFH(h)});
 ctx.save(); ctx.translate(x,y);
 ctx.globalAlpha=alpha;
 if(!o.grounded)spriteGround(ctx,w);
 if(!o.death)spriteCast(ctx,fig.cast||castShape(img),h,o);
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
 const look=spriteLook(o); if(look!==1)ctx.scale(look,1);
 const k=h/fig.FH;
 // the press has the blow's flash and Death's Door in the figure already
 if(press)ctx.filter='none';
 else if(o.flash>0)ctx.filter=`brightness(${1+o.flash*1.6}) saturate(${1-o.flash*.5})`;
 else if(o.down)ctx.filter='saturate(.3) brightness(.78)'; // Death's Door: drained of colour
 const dw=(fig.w||fig.c.width)*k,dh=(fig.H||fig.c.height)*k,dx=-dw/2,dy=-h-fig.pad*k;
 const sway=o.sway||0;
 if(o.death){ ctx.filter='none'; drawDeath(ctx,fig,dx,dy,dw,dh,o.death); ctx.restore(); return; }
 spriteBody(ctx,fig,h,dx,dy,dw,dh,sway);
 ctx.restore(); }
/* Ground lantern light pool and contact shadow under a sprite. */
const RAMP_FEETLIGHT='0:255,192,102:1 .05:255,192,102:1 1:255,170,80:0',RAMP_FEETDARK='0:0,0,0:1 .045:0,0,0:1 .52:0,0,0:.61 1:0,0,0:0';
function spriteGround(ctx,w){
 // warm pool of lantern light on the ground under the figure
 const o=ctx.globalCompositeOperation; ctx.globalCompositeOperation='screen';
 softGlow(ctx,RAMP_FEETLIGHT,0,6,w*.52,w*.156,.09*(.35+.65*clamp((EXP?EXP.torch:100)/100,0,1))); ctx.globalCompositeOperation=o;
 // tight contact shadow under the soles; the figure's own cast shadow (spriteCast) does the rest
 softGlow(ctx,RAMP_FEETDARK,0,4,w*.42,w*.084,.82);
}
/** A whole party, [x, y, h, src, o of drawSprite] each: all pools of light, then all shadows, then the figures. Drawn one by one each
 *  of them would be three jobs for the GPU instead of three for all. */
function drawSprites(ctx,all){ const list=all.filter(([,,h,src,o])=>{ o.fig=pressFigure(src,o,h); return o.fig||!o.waits; });
 const lit=.09*(.35+.65*clamp((EXP?EXP.torch:100)/100,0,1)),o=ctx.globalAlpha,op=ctx.globalCompositeOperation;
 const each=f=>{ for(const [x,y,h,src,s] of list){ const im=IMG[src]; if(!im||!im.complete||!im.naturalWidth)continue;
  ctx.globalAlpha=s.alpha;
  f(x,y,h*im.naturalWidth/im.naturalHeight); } };
 ctx.globalCompositeOperation='screen'; each((x,y,w)=>softGlow(ctx,RAMP_FEETLIGHT,x,y+6,w*.52,w*.156,lit));
 ctx.globalCompositeOperation=op; each((x,y,w)=>softGlow(ctx,RAMP_FEETDARK,x,y+4,w*.42,w*.084,.82)); ctx.globalAlpha=o;
 for(const [x,y,h,src,s] of list)drawSprite(ctx,src,x,y,h,{...s,grounded:true}); }
/* Cast shadow: the figure's shape laid on the ground, away from the lantern light (o.rimDX: the lit side) and toward the
   viewer, so it never falls over a neighbour's legs. */
function spriteCast(ctx,S,h,o){ const k=h/S.h,lit=(spriteLook(o)<0?-1:1)*(o.rimDX||0),side=lit?-Math.sign(lit):0;
 ctx.save(); ctx.globalAlpha*=.85;
 ctx.transform(spriteLook(o),0,-side*.62,-(PORTRAIT?.13:.15),0,3); // x leans with height, y folds down flat
 const w=S.w||S.c.width,H=S.H||S.c.height; drawPic(ctx,S,-w*k/2,-h-S.p*k,w*k,H*k); ctx.restore(); }
/** A finished figure or shadow shape: a place on the press's sheet (x,y,w,H), or a canvas of its own. */
function drawPic(ctx,S,x,y,w,h){ if(S.w)ctx.drawImage(S.c,S.x,S.y,S.w,S.H,x,y,w,h); else ctx.drawImage(S.c,x,y,w,h); }
/** A band of a picture, from row r0 to r1 of its H, where it lies in the box x,y,w,h. */
function drawBand(ctx,S,H,x,y,w,h,r0,r1){ const sx=S.w?S.x:0,sy=S.w?S.y:0,sw=S.w||S.c.width;
 ctx.drawImage(S.c,sx,sy+r0,sw,r1-r0,x,y+h*r0/H,w,h*(r1-r0)/H); }
/* Baked sprite with ankle-pivot upper-body sway: the feet stand still, all above the ankles leans over them. Two bands of the same
   picture, without a mask: a mask is a job of its own for the graphics chip, two bands go with the next figure's. */
function spriteBody(ctx,fig,h,dx,dy,dw,dh,sway){
 if(!sway){ drawPic(ctx,fig,dx,dy,dw,dh); return; }
 const H=fig.w?fig.H:fig.c.height,seam=clamp(Math.round((-h*.15-dy)/dh*H),1,H-2),seamY=dy+dh*seam/H;
 drawBand(ctx,fig,H,dx,dy,dw,dh,seam-1,H); // one row more than its own, so no light comes through the seam
 ctx.save(); ctx.transform(1,0,-Math.tan(sway),1,seamY*Math.tan(sway),0); // nothing at the seam, more the higher up
 drawBand(ctx,fig,H,dx,dy,dw,dh,0,seam); ctx.restore(); }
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
 const lay=(char,mask,mode)=>{ g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H); drawPic(g,fig,0,0,W,H);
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
function* bakeLight(g,spr,x0,y0,FW,FH,o){ const sx=Math.sign(o.rimDX||0),sy=Math.sign(o.rimDY||0); if(!sx&&!sy)return;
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
 pass('multiply',.62,'rgba(20,26,48,.8)',mx,FH*.72,FH*.62,0,0,0,false); yield; // the side away from the lantern sinks into the night
 pass('color-dodge',.42,warm,cx,cy,R,0,0,0,false); yield;
 pass('screen',.5,warm,cx,cy,R,30,sx,sy,true); yield;
 pass('screen',.9,warm,cx,cy,R*.95,2.6,sx,sy,false); yield;
 pass('screen',.42,cool,mx,FH*.12,FH*.75,26,-sx||.3,-.5,true); yield;
 pass('screen',.6,cool,mx,FH*.1,FH*.7,2,-sx||.3,-.45,false);
}
/* Baked still figure, for painted enemies on file:// and wherever the press cannot run: brightened sprite + 8-direction ink
   outline + soft halo + the lantern and moon light painted onto it (bakeLight; plus a halo when acting or targeted), rendered
   once per variant. The press's shader (scene-press-gl.js) is the same recipe: change both. */
const FIGCACHE={};
/** FIGCACHE key of a baked figure: the image plus every option that changes the bake. */
function figKey(img,o){ const tintQ=o.tint?Math.round(o.tint/7)*7:0;
 return [img.src,o.rimWarm||'',o.rimCool||'',o.rimDX||0,o.rimDY||0,o.glow||'',tintQ,o.dim?'dim':'',o.fh].join('|'); }
function figureSprite(img,o){ // LRU: a hit re-inserts the entry at the young end
 const tintQ=o.tint?Math.round(o.tint/7)*7:0;
 const key=figKey(img,o);
 if(FIGCACHE[key]){ const hit=FIGCACHE[key]; delete FIGCACHE[key]; FIGCACHE[key]=hit; return hit; }
 const FH=o.fh,u=FH/600,pad=Math.round((o.glow?104:56)*u),aspect=img.naturalWidth/img.naturalHeight;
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
  for(const _ of bakeLight(g,spr,x0,y0,FW,FH,o)); }
 const fig={c,FH,pad}; FIGCACHE[key]=fig;
 const keys=Object.keys(FIGCACHE);
 if(keys.length>24)delete FIGCACHE[keys[0]]; // eight figures, three looks each
 return fig; }
/* Hero walk (WALK_ANIM, set by the rig), driven by the ground walked, never by the clock. Every walk knows its length D and
   how far along it is (d): the party's walks (s.gait, set by gaitTween), the errand hero's (s.errand.gait), each hero's own
   way to and from the camp fire (campWalk). He steps off over the first ~0.6 step of ground, the middle is a loop (phase
   locked to the ground, so a planted foot never slides, whether the world scrolls past or the hero crosses a still screen),
   and he comes to rest over the last ~0.6 step, exactly as the ground stops. A walk too short for both squeezes them. */
/** Pose at g.d px of a walk g.D px long: {go: 0..1 through stretch part} or, hurrying, {run: phase}; null: he stands. rank:
 *  ranks step off a little later (0.15 step each), so the four never step in unison; all of them stop together. Sets an.puff
 *  on each footfall of the loop. */
function walkPose(an,A,g,rank){ const step=Math.max(8,A.step*L.sprite),off=rank*.15*step,len=g.D-off,x=g.d-off;
 if(len<=1||x<=0||x>=len){ an.lastStep=null; return null; }
 let e=step*.6; if(e*2>len)e=len/2;
 if(x<e)return {go:x/e,part:0};
 if(x>len-e)return {go:(x-(len-e))/e,part:2};
 const run=g.run&&A.run,rs=run?Math.max(8,run.step*L.sprite):0,lp=run?Math.max(0,g.d-rank*.15*rs)/rs:(x-e)/step,st=Math.floor(lp);
 if(an.lastStep!=null&&st!==an.lastStep)an.puff=true; an.lastStep=st;
 return run?{run:(lp/2)%1}:{go:(lp/2)%1,part:1}; }
/** One hero's own walk to or from the camp fire ({d, D, flip}), null when he is not walking there. */
function campWalk(i,n,pos,sit){ const s=scene(); if(!(sit>.002&&sit<.998)||s.walking)return null;
 const tgt=s.campSitT==null?1:s.campSitT,a=campHeroPos(i,n,1-tgt).x,b=campHeroPos(i,n,tgt).x,D=Math.abs(b-a);
 return {d:clamp(Math.abs(pos.x-a),0,D),D,flip:b<a}; }
onCanvasesLost(()=>{ for(const k of Object.keys(FIGCACHE))delete FIGCACHE[k];
 for(const k of Object.keys(IMG)){ const m=IMG[k]; m._sil=m._bright=m._cast=null; if(m.paint)m.px=null; } });
/** The lantern light on a figure by rank (0 = nearest the lantern between or ahead of the lines): bright in front, dim at the back.
 *  The same exploring and fighting, so nobody's light changes as a fight begins. */
const RIM_FALL=[.86,.66,.5,.38];
function figureRim(rank,enemy){ const a=RIM_FALL[clamp(rank,0,3)];
 return {rimWarm:enemy?`rgba(255,172,88,${(a*.44).toFixed(2)})`:`rgba(255,184,92,${a})`,
  rimCool:enemy?'rgba(150,215,255,.7)':'rgba(140,200,255,.62)',
  rimDX:PORTRAIT?0:enemy?-7:7,rimDY:PORTRAIT?7:0}; }
