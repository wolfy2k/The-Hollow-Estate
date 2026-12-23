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
 for(const ex of [0,VW]){ const eg=ctx.createLinearGradient(ex===0?0:VW,0,ex===0?edgeW:VW-edgeW,0);
  if(PORTRAIT){ eg.addColorStop(0,'rgba(3,5,9,.34)');eg.addColorStop(.4,'rgba(3,5,9,.15)');
   eg.addColorStop(.75,'rgba(3,5,9,.045)');eg.addColorStop(1,'rgba(3,5,9,0)'); }
  else{ eg.addColorStop(0,'rgba(2,3,6,.36)');eg.addColorStop(.35,'rgba(2,3,6,.20)');
   eg.addColorStop(.65,'rgba(2,3,6,.09)');eg.addColorStop(.85,'rgba(2,3,6,.03)');
   eg.addColorStop(1,'rgba(2,3,6,0)'); }
  ctx.fillStyle=eg;ctx.fillRect(ex===0?0:VW-edgeW,-240,edgeW,VH+480); }
}
/** The background steps back behind a fight or a decision (`a` = how much), still sharp.
    Less so at the top and bottom, where it shows through the bars. */
function bgStepBack(ctx,a){ const b=(scene().bgBlur||0)**2*(3-2*(scene().bgBlur||0)); if(b<=0)return;
 const g=ctx.createLinearGradient(0,0,0,VH),c=k=>`rgba(5,8,14,${a*b*k})`;
 const top=clamp(L.stageTop/VH,.01,.4),feet=clamp((FLOOR+30)/VH,.5,.98);
 for(const [at,k] of [[0,.2],[top,1],[feet,1],[feet+(1-feet)*.4,.2],[1,.2]])g.addColorStop(at,c(k));
 ctx.fillStyle=g; ctx.fillRect(-VW,-240,VW*3,VH+480); }
/* Spawn drifting snow / dust particles. */
function bgSnow(s,dt){
 // drifting snow / dust
 if(!reducedMotion()&&fxRandom()<.3*dt*60&&s.particles.length<420&&(s.frameMs||16)<26)s.particles.push({x:s.focusX+FR(-VW/2,VW/2),y:-8,vx:FR(-16,6),vy:FR(26,64),
  life:FR(3,6),max:6,col:'225,238,255',size:FR(.8,2.4),grav:0,snow:true});
}
