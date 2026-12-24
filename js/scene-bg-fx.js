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
/** Both darkenings of the background. On a still they go onto each layer's own paint (`own`), which comes to the same picture
 *  as one veil over all of them, without its full-screen pass. */
function bgVeil(ctx,a,own=false){ ctx.save(); if(own)ctx.globalCompositeOperation='source-atop';
 bgStepBack(ctx,a); bgEdgeVignette(ctx); ctx.restore(); }
/** How far beyond the screen the background is painted, at each side and at the top: the camera shakes, sinks with the dock
 *  (stageShift) and on a low screen steps back (zoom below 1). In coarse steps, so a still does not change its size. */
function bgBleed(s){ const z=Math.min(1,s._camZoom||1),k=(1/z-1)/2,up=v=>Math.ceil(v/40)*40;
 return {x:up(24+k*VW),y:up(80+k*VH)}; }
/** The layers of a background that may rest. key: all its picture depends on. layer(name,y,h,draw) draws or shows one of them,
 *  darkened already; one with live lights on it (live, all above y=foot) is darkened down to there after they are drawn.
 *  veil(): what is left to darken after the last; dim(x,y): how much of its light a small live light over a layer keeps. */
function bgLayers(ctx,name,key,a,wash=null){ const s=scene(),b=s.bgBlur||0,set=b===0||b===1,rest=atRest(name,key),mx=bgBleed(s).x;
 const k=RESTS[name]+(set?b:'~');
 const dark=(g,own,y,h)=>{ g.save(); if(own)g.globalCompositeOperation='source-atop'; g.beginPath(); g.rect(-mx,y,VW+mx*2,h); g.clip();
  if(wash)wash(g); if(set)bgVeil(g,a,own); g.restore(); };
 return {rest,dim:(x,y)=>rest&&set?(1-a*bgStep()*stopAt(stepStops(),y/VH))*(1-edgeAt(x)):1,
  layer(n,y,h,draw,live=null,foot=y){ if(!rest){ draw(ctx); if(live)live(); return; }
   still(ctx,name+'.'+n,k,-mx,y,VW+mx*2,h,g=>{ draw(g); dark(g,true,foot,y+h-foot); },true);
   if(live){ live(); dark(ctx,false,y,foot-y); } },
  wash(){ if(wash&&!rest)wash(ctx); },veil(){ if(!rest||!set)bgVeil(ctx,a); }}; }
/** Everything the layout decides, for the key of a still. */
function stageKey(){ return [VW,VH,FLOOR,EFLOOR,L.stageTop,L.stageBot,L.sprite,L.spacing,L.doorFloor,PORTRAIT?1:0,SHORT?1:0].join(); }
/* Spawn drifting snow / dust particles. */
function bgSnow(s,dt){
 // drifting snow / dust
 if(!reducedMotion()&&fxRandom()<.3*dt*60&&s.particles.length<420&&(s.frameMs||16)<26)s.particles.push({x:s.focusX+FR(-VW/2,VW/2),y:-8,vx:FR(-16,6),vy:FR(26,64),
  life:FR(3,6),max:6,col:'225,238,255',size:FR(.8,2.4),grav:0,snow:true});
}
