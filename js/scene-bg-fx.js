/* The Hollow Estate · js/scene-bg-fx.js
   Canvas atmosphere: edge vignette and drifting snow.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Gentle edge falloff (wide, weak, smooth); sprites draw after it. */
function bgEdgeVignette(ctx){
 // Edge falloff: a gentle vignette only. The old landscape fade was
 // near-opaque black at the edge over a narrow band — in a browser
 // (no letterbox to melt into) it read as a dark rectangle with a hard
 // seam down the left of the stage. Now it is wide, weak and smooth,
 // gone well before the first figure, and the painting runs to both
 // edges. (Sprites draw after this, so figures never dim.)
 const w=edgeWidth();
 for(const ex of [0,VW]){ const eg=ctx.createLinearGradient(ex,0,ex===0?w:VW-w,0);
  for(const [at,a] of edgeStops())eg.addColorStop(at,`rgba(3,4,8,${a})`);
  ctx.fillStyle=eg; ctx.fillRect(ex===0?-60:VW-w,-240,w+60,VH+480); }
}
/** @type {[number,number][]} */ const EDGE_TALL=[[0,.34],[.4,.15],[.75,.045],[1,0]];
/** @type {[number,number][]} */ const EDGE_WIDE=[[0,.36],[.35,.20],[.65,.09],[.85,.03],[1,0]];
function edgeWidth(){ return PORTRAIT?Math.min(170,VW*.38):Math.min(120,VW*.13); }
function edgeStops(){ return PORTRAIT?EDGE_TALL:EDGE_WIDE; }
/** How dark the vignette is at x, 0..1. */
function edgeAt(x){ return stopAt(edgeStops(),Math.max(0,Math.min(x,VW-x))/edgeWidth()); }
/** How far the background has stepped back behind a fight or a decision, 0..1 (eased). */
function bgStep(){ const b=scene().bgBlur||0; return b*b*(3-2*b); }
/** The background steps back behind a fight or a decision (`a` = how much), still sharp.
    Less so at the top and bottom, where it shows through the bars. */
function bgStepBack(ctx,a){ const b=bgStep(); if(b<=0)return;
 const g=ctx.createLinearGradient(0,0,0,VH); for(const [at,k] of stepStops())g.addColorStop(at,`rgba(5,8,14,${a*b*k})`);
 ctx.fillStyle=g; ctx.fillRect(-VW,-240,VW*3,VH+480); }
/** Its strength from the top to the foot of the screen: full behind the figures, a fifth above and below them.
 *  @returns {[number,number][]} */
function stepStops(){ const top=clamp(L.stageTop/VH,.01,.4),feet=clamp((FLOOR+30)/VH,.5,.98);
 return [[0,.2],[top,1],[feet,1],[feet+(1-feet)*.4,.2],[1,.2]]; }
/** A value between stops [at,value] in rising order. */
function stopAt(S,u){ const i=S.findIndex(q=>q[0]>u); if(i<0)return S[S.length-1][1]; if(!i)return S[0][1];
 const a=S[i-1],b=S[i]; return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]); }
/** How far beyond the screen the background is painted, at each side and at the top: the camera shakes, sinks with the dock
 *  (stageShift) and on a low screen steps back (zoom below 1). In coarse steps, so a still does not change its size. */
function bgBleed(s){ const z=Math.min(1,s._camZoom||1),k=(1/z-1)/2,up=v=>Math.ceil(v/40)*40;
 return {x:up(24+k*VW),y:up(80+k*VH)}; }
/** The layers of a background that may rest. key: all its picture depends on. layer(name,y,h,draw) draws or shows one of them, its edges
 *  darkened already (each on its own paint, which comes to the same picture as one vignette over all, without its passes); one with live
 *  lights on it (live, all above y=foot) is darkened down to there after they are drawn. dim(x): how much of its light a small live
 *  light over a layer keeps at the edges. open(name,y,h,draw,live): a layer that is not darkened yet, for something live that hides
 *  what is behind it (the trees in the wind); dark(y,foot) then darkens all the open layers in one go. veil(): what is left to darken
 *  after the last. How far the background has stepped back is always laid over it live and never kept: it eases for almost two
 *  seconds, and all layers would be painted anew at its end.
 *  slow: layers with much in them. Once the party has stood for a moment they are painted one by one, a few frames apart, while the
 *  scene is still drawn directly, and shown when all are there; draw may be a list, then each entry has a frame of its own. */
function bgLayers(ctx,name,key,a,wash=null,slow=false){ const same=atRest(name,key);
 const mx=bgBleed(scene()).x,k=RESTS[name],R=BG_READY[name]||(BG_READY[name]={k:'',done:0,part:0,n:9,from:0}),now=performance.now();
 if(!same||R.k!==k)Object.assign(R,{k,done:0,part:0,from:now+BG_WAIT});
 const rest=same&&(!slow||R.done>=R.n); let i=0,made=!same||!slow||now<R.from;
 const dark=(g,own,y,h)=>{ g.save(); if(own)g.globalCompositeOperation='source-atop'; g.beginPath(); g.rect(-mx,y,VW+mx*2,h); g.clip();
  if(wash)wash(g); bgEdgeVignette(g); g.restore(); };
 return {rest,dim:x=>rest?1-edgeAt(x):1,dark(y,foot){ if(rest)dark(ctx,false,y,foot-y); },
  open(n,y,h,draw,live=null){ this.layer(n,y,h,draw,null,y+h); if(live)live(); },
  layer(n,y,h,draw,live=null,foot=y){ const me=i++,D=Array.isArray(draw)?draw:[draw],last=g=>dark(g,true,foot,y+h-foot);
   const all=g=>{ for(const f of D)f(g); last(g); };
   if(!rest){ for(const f of D)f(ctx); if(live)live(); if(made||me!==R.done)return; made=true; R.from=now+BG_PACE;
    const p=R.part,end=p===D.length-1,ok=stillMake(ctx,name+'.'+n,k,-mx,y,VW+mx*2,h,g=>{ D[p](g); if(end)last(g); },p>0,!end);
    if(ok)R.done++; R.part=ok||end?0:p+1; return; } // not ok at the end: it holds an unfinished sprite, once more
   still(ctx,name+'.'+n,k,-mx,y,VW+mx*2,h,all,true);
   if(live){ live(); dark(ctx,false,y,foot-y); } },
  wash(){ if(wash&&!rest)wash(ctx); },veil(){ R.n=i; bgStepBack(ctx,a); if(!rest)bgEdgeVignette(ctx); }}; }
/** By name: k the picture being kept, done how many of its n layers are painted, part of the next one, from: not before. */
const BG_READY=/** @type {Record<string,{k:string,done:number,part:number,n:number,from:number}>} */({});
const BG_WAIT=320,BG_PACE=80; // ms: from standing still to the first layer, from one to the next
/** Is the background kept by now (or does nothing keep it)? */
function bgKept(name){ const R=BG_READY[name]; return !!R&&R.done>=R.n; }
/** Everything the layout decides, for the key of a still. */
function stageKey(){ return [VW,VH,FLOOR,EFLOOR,L.stageTop,L.stageBot,L.walk,L.spacing,L.doorFloor,PORTRAIT?1:0,SHORT?1:0].join(); }
/** How much of the snow the phone has time for, 0..1: thinner and thinner from 24 to 36 ms a frame, so it never stops at a stroke. */
function snowShare(s){ return clamp((36-(s.frameMs||16))/12,0,1); }
/* Spawn drifting snow / dust particles. wind: px a second it carries them along (minus: to the left). */
function bgSnow(s,dt,wind=-5){
 // drifting snow / dust
 if(!reducedMotion()&&fxRandom()<.3*dt*60*snowShare(s)&&s.particles.length<420)s.particles.push({
  x:s.focusX+FR(-VW/2,VW/2),y:-8,vx:wind+FR(-11,11),vy:FR(26,64),
  life:FR(3,6),max:6,col:'225,238,255',size:FR(.8,2.4),grav:0,snow:true});
}
