/* The Hollow Estate · js/scene-camp-art.js
   Things drawn once in code and kept as a picture (campBake), with the brushwork and the light the painted figures have,
   and the campfire: layered flames and rising embers, drawn live over a painted hearth or basket.
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
const CAMP_BAKE=new Map(), CAMP_PX=2;
onCanvasesLost(()=>{ CAMP_BAKE.clear(); PAINT_TILE=_tileJob=null; });
/** Bake (once) and return an offscreen sprite of w x h virtual px; draw() gets a context scaled to virtual px. The art is
 *  then finished with the party's own light and brushwork (paintFinish), so objects and painted figures share one look;
 *  lit = 0 leaves it as drawn. */
function campBake(key,w,h,draw,lit=1){ let b=CAMP_BAKE.get(key);
 if(!b){ const c=document.createElement('canvas'); c.width=Math.ceil(w*CAMP_PX); c.height=Math.ceil(h*CAMP_PX);
  CAMP_BAKE.set(key,b={key,c,job:campPaint(c,draw,lit)}); }
 if(b.job){ if(AHEAD.bakes)AHEAD.bakes.push(b); else if(AHEAD.nest)while(!campBakeStep(b)); else campBakeLate(b); }
 return b.c; }
/** A sprite shown before it was ready: its drawing at once, then a layer of brushwork or light a frame, so no frame waits for all. */
function campBakeLate(b){ if(b.at==null)aheadLate(b.key,b.due,/^prop:/); if(b.at!==STILL.frame){ b.at=STILL.frame; campBakeStep(b); }
 if(b.job)STILL.raw=true; }
/** The painting of a sprite in steps, so it can be spread over many frames (scene-ahead.js). */
function* campPaint(c,draw,lit){ const g=c.getContext('2d'); g.scale(CAMP_PX,CAMP_PX); g.save(); AHEAD.nest++;
 // a long drawing may be a generator itself; what it holds of other sprites must be finished
 try{ const it=draw(g); if(it&&it.next)while(!it.next().done){ AHEAD.nest--; yield; AHEAD.nest++; } }finally{ AHEAD.nest--; }
 g.restore(); yield;
 if(lit)yield* paintFinish(c,lit); }
/** The next step of a sprite; true when it is finished. */
function campBakeStep(b){ if(b.job&&b.job.next().done)b.job=null; return !b.job; }
let PAINT_TILE=/** @type {HTMLCanvasElement|null} */(null),_tileJob=/** @type {any} */(null);
/** Brushwork, 256 px, seamless: short dabs in loose rows, half of them lighter and half darker than mid grey. */
function paintTile(){ while(!paintTileStep()); return /** @type {HTMLCanvasElement} */(PAINT_TILE); }
/** Go on painting the tile; true when it is there. */
function paintTileStep(){ if(!PAINT_TILE&&(_tileJob||(_tileJob=paintTileJob())).next().done)_tileJob=null; return !!PAINT_TILE; }
function* paintTileJob(){ const c=document.createElement('canvas'),N=256; c.width=c.height=N;
 const g=c.getContext('2d'); g.fillStyle='#808080'; g.fillRect(0,0,N,N); g.lineCap='round';
 for(let i=0;i<1500;i++){ if(i%150===149)yield;
  const x=extHash(i*1.7)*N,y=extHash(i*3.1)*N,a=-.9+(extHash(i*5.3)-.5)*1.1,l=3+extHash(i*7.9)*15,v=extHash(i*2.3);
  g.strokeStyle=v>.5?`rgba(255,246,226,${.05+.13*extHash(i*4.7)})`:`rgba(8,10,20,${.06+.16*extHash(i*4.7)})`;
   g.lineWidth=1+extHash(i*6.1)*4.4;
  for(const ox of [-N,0,N])for(const oy of [-N,0,N]){ if(x+ox<-20||x+ox>N+20||y+oy<-20||y+oy>N+20)continue;
   g.beginPath(); g.moveTo(x+ox,y+oy); g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l); g.stroke(); } }
 PAINT_TILE=c; }
/** The last layers of every baked object, one a step: brushwork in its own shape, then the light the figures get (bakeLight): the lantern
 *  from the party's side (left), moonlight on the far shoulder, dark at the foot. */
function* paintFinish(c,k=1){ while(!paintTileStep())yield;
 const W=c.width,H=c.height,g=c.getContext('2d'),own=document.createElement('canvas'); own.width=W;
 own.height=H;
 const o=own.getContext('2d'); o.fillStyle=o.createPattern(paintTile(),'repeat'); o.fillRect(0,0,W,H);
 o.globalCompositeOperation='destination-in'; o.drawImage(c,0,0); yield;
 g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='overlay'; g.globalAlpha=.85*k; g.drawImage(own,0,0); g.restore();
 o.globalCompositeOperation='copy'; o.drawImage(c,0,0); yield; g.setTransform(1,0,0,1,0,0);
 yield* bakeLight(g,own,0,0,W,H,{rimDX:-7,rimDY:0,rimWarm:`rgba(255,186,100,${.5*k})`,rimCool:`rgba(150,200,255,${.5*k})`});
 own.width=own.height=0; }
const CAMP_TONGUES=[[0,1,0,1],[-9,.72,1.3,.8],[9,.78,2.6,.85],[-15,.5,3.7,.6],[15,.46,4.9,.62],[-4,.86,5.8,.7],[5,.9,.7,.66]];
/** The three layers of flame, back to front: height, width, colour at the foot and at the tip, how many tongues. */
const CAMP_FLAMES=[{ht:62,wd:17,c0:'rgba(196,52,20,.95)',c1:'rgba(120,24,10,0)',n:7},
 {ht:48,wd:13,c0:'rgba(255,128,40,.95)',c1:'rgba(230,80,26,0)',n:5},{ht:30,wd:9,c0:'rgba(255,246,206,1)',c1:'rgba(255,200,100,0)',n:3}];
const FLAME_REST=.7; // how high of its full height a tongue burns on average: as it is painted
function campTongue(g,f,i){ const [,hk,,wk]=CAMP_TONGUES[i],wd=f.wd*wk,ht=f.ht*hk*FLAME_REST,c=g.createLinearGradient(0,-4,0,-f.ht*1.05);
 c.addColorStop(0,f.c0); c.addColorStop(.3,f.c0); c.addColorStop(1,f.c1); g.fillStyle=c;
 g.beginPath(); g.moveTo(0,-3); g.bezierCurveTo(-wd*1.5,-3-ht*.08,-wd*.9,-ht*.55,0,-ht);
 g.bezierCurveTo(wd*.6,-ht*.6,wd*1.5,-3-ht*.1,0,-3); g.closePath(); g.fill(); }
/** The flames: every tongue is painted once, then only stretched and leant over. */
function campFlames(ctx,t,fl,rm){
 for(const f of CAMP_FLAMES)for(let i=0;i<f.n;i++){ const [ox,hk,ph,wk]=CAMP_TONGUES[i],ht=f.ht*hk*FLAME_REST,w=f.wd*wk*1.2+1;
  const lick=rm?1:.82+.22*Math.sin(t*(7.3+i*.9)+ph),sway=rm?0:Math.sin(t*5.2+ph*1.7)*5*hk;
  ctx.save(); ctx.transform(1,0,-sway/ht,lick*fl/FLAME_REST,ox*(f.wd/14),-3); ctx.translate(0,3);
  sheetLay(ctx,'flame|'+f.ht+'|'+i,-w,-ht-1,w*2,ht,g=>campTongue(g,f,i)); ctx.restore(); }
 ctx.save(); ctx.globalCompositeOperation='lighter';
 softGlow(ctx,'0:255,220,150:1 1:255,140,50:0',0,-12,26,20,.55*fl); ctx.restore();
}
/** Live fire: its glow, three layers of flame and rising embers. What it burns in has its own picture. */
function campFireArt(ctx,t,x,y,sc){
 const rm=reducedMotion(),fl=.86+.16*(rm?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc);
 ctx.save(); ctx.globalCompositeOperation='screen';
 softGlow(ctx,'0:255,210,112:1 .45:255,128,48:.467 1:255,100,30:0',0,-24,142*fl,142*fl,.9); ctx.restore();
 campFlames(ctx,t,fl,rm);
 if(!rm){
  for(let i=0;i<7;i++){ const ph=(t*.55+i/7)%1;
   ctx.globalAlpha=(1-ph)*.9; fxDot(ctx,'255,196,106',Math.sin(i*2.3+t*1.4)*12*ph,-24-ph*96,1.6*(1-ph*.5)); }
  ctx.globalAlpha=1; }
 ctx.restore(); }
