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
 const edgeW=PORTRAIT?Math.min(170,VW*.38):Math.min(120,VW*.13);
 const stops=PORTRAIT?[[0,.34],[.4,.15],[.75,.045],[1,0]]:[[0,.36],[.35,.2],[.65,.09],[.85,.03],[1,0]];
 const c=PORTRAIT?'3,5,9':'2,3,6';
 for(const l of [true,false])layWash(ctx,'edge'+l,''+PORTRAIT,l?-4:VW-edgeW,-240,edgeW+4,VH+480,1,
  f=>stops.forEach(([at,a])=>f.addColorStop(l?at:1-at,`rgba(${c},${a})`)),true); }
/** The background steps back behind a fight or a decision (`a` = how much), still sharp.
    Less so at the top and bottom, where it shows through the bars. */
function bgStepBack(ctx,a){ const b=(scene().bgBlur||0)**2*(3-2*(scene().bgBlur||0)); if(b<=0)return;
 const H=VH+120,top=clamp(L.stageTop/VH,.01,.4),feet=clamp((FLOOR+30)/VH,.5,.98);
 layWash(ctx,'stepback',`${VH}|${top}|${feet}`,LAY_X0-20,-60,LAY_X1-LAY_X0+40,H,a*b,f=>{
  for(const [at,k] of [[0,.2],[top,1],[feet,1],[feet+(1-feet)*.4,.2],[1,.2]])f.addColorStop((at*VH+60)/H,`rgba(5,8,14,${k})`); }); }
/** Both together; behind a fight they are one picture. */
function bgDim(ctx,a){ const b=scene().bgBlur||0;
 if(b<1){ bgStepBack(ctx,a); bgEdgeVignette(ctx); }
 else layRest(ctx,'dim',true,''+a,g=>{ bgStepBack(g,a); bgEdgeVignette(g); },-60,.25); }
/* Spawn drifting snow / dust particles. */
function bgSnow(s,dt){
 // drifting snow / dust
 if(!reducedMotion()&&fxRandom()<.3*dt*60&&s.particles.length<420&&(s.frameMs||16)<26)s.particles.push({x:s.focusX+FR(-VW/2,VW/2),y:-8,vx:FR(-16,6),vy:FR(26,64),
  life:FR(3,6),max:6,col:'225,238,255',size:FR(.8,2.4),grav:0,snow:true});
}
