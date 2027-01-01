/* The Hollow Estate · js/scene-lantern-art.js
   The party's lantern as drawn in the world: a brass frame (assets/ink-lantern.webp), smoked glass whose lit panes are the
   light gauge (four panes = the four light bands), a living flame, and the chain it hangs from on a hero's belt.
   Shared by the carried lantern (exploreLantern, scene-passes.js) and the one he sets down by the camp fire.
   Cosmetic only. Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** How its unchanging parts get onto the canvas: painted anew (the loading screen, before anything else is there), or, once the stage's
 *  sheet has set it (scene-sheet.js), as pictures painted once. draw(g) paints the box x,y,w,h. */
let lanternKeep=(ctx,key,x,y,w,h,draw)=>draw(ctx);
/** Its metal in ink (made by dev/make_ink_sign.py), fetched here by itself because the loading screen needs it before all else; until it is
 *  here, and with ?ink=0, the drawn one shows. LANT_BOX: where it lies around the glass centre; its window is LANT_WIDE times as wide. */
const LANT_PIC=new Image(),LANT_BOX=[-13.6,-30.4,27.2,45.4],LANT_WIDE=1.17;
if(!/[?&]ink=0/.test(location.search)){ LANT_PIC.fetchPriority='high'; LANT_PIC.src='assets/ink-lantern.webp'; }
function lanternInk(){ return LANT_PIC.complete&&LANT_PIC.naturalWidth>0; }
const LANT_CHAIN=6,LANT_DROP=31; // chain length; ring top to glass centre: the glass hangs LANT_CHAIN+LANT_DROP below the hand

/** Brass: lit on the left, dark on the right, like the rest of the figures (the lantern's own light adds the warm edge). */
function lanternBrass(ctx,x0,x1){ const g=ctx.createLinearGradient(x0,0,x1,0);
 g.addColorStop(0,'#a8802f'); g.addColorStop(.35,'#cfa64a'); g.addColorStop(1,'#46300f'); return g; }

/** The chain from the belt hook (0,0) down to the ring at (0,LANT_CHAIN), and the leather loop on the belt that holds it. */
function lanternChain(ctx){ lanternKeep(ctx,'lantern.chain',-4,-6,8,17,lanternChainArt); }
function lanternChainArt(ctx){ ctx.save();
 ctx.fillStyle='#4a2f1a'; ctx.strokeStyle='#0a0704'; ctx.lineWidth=.8; // leather loop on the belt
 ctx.beginPath(); ctx.roundRect(-2.1,-4.6,4.2,6.4,1.2); ctx.fill(); ctx.stroke();
 for(const [y,rx,ry] of [[2.4,1.9,2.4],[6.3,1.3,2.5]])for(const [col,w] of [['#0a0704',2.2],['#a07636',1.1]]){ // two links
  ctx.strokeStyle=col; ctx.lineWidth=w; ctx.beginPath(); ctx.ellipse(0,y,rx,ry,0,0,6.283); ctx.stroke(); }
 ctx.restore(); }

/** Bail, ring, roof and chimney cap, drawn around the glass centre (0,0) of the local frame. */
function lanternTop(ctx){
 ctx.strokeStyle='#8f6c2a'; ctx.lineWidth=1.5; // folded carrying bail, behind the roof
 ctx.beginPath(); ctx.arc(0,-13,10,Math.PI*1.04,Math.PI*1.96); ctx.stroke();
 ctx.strokeStyle='#c9a44e'; ctx.lineWidth=1.7; ctx.beginPath(); ctx.arc(0,-29,2.5,0,6.283); ctx.stroke(); // hanging ring
 const br=lanternBrass(ctx,-12,12);
 ctx.fillStyle=br; ctx.beginPath(); ctx.rect(-3.2,-24,6.4,5); ctx.fill(); // chimney
 ctx.fillStyle='#8a6a32'; ctx.fillRect(-4.4,-25.2,8.8,1.7); // its cap
 ctx.fillStyle=br; ctx.beginPath(); ctx.moveTo(-12,-12); ctx.lineTo(-5,-19.6); ctx.lineTo(5,-19.6); ctx.lineTo(12,-12);
 ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(60,40,14,.8)'; ctx.lineWidth=.7; ctx.stroke();
 ctx.fillStyle='#3e2a0e'; ctx.fillRect(-12.6,-12.6,25.2,2.4); // roof rim
 ctx.fillStyle='rgba(255,226,150,.4)'; ctx.fillRect(-12.2,-12.6,24,.7); }

/** The frame below the glass: two posts, the base plate and the foot. */
function lanternFrame(ctx){ const br=lanternBrass(ctx,-9,9);
 ctx.fillStyle=br; ctx.fillRect(-8.8,-10.2,2.3,20.7); ctx.fillRect(6.5,-10.2,2.3,20.7); // posts
 ctx.fillStyle='#3e2a0e'; ctx.fillRect(-10,10.5,20,2.8); // base plate
 ctx.fillStyle=br; ctx.fillRect(-7.6,13.3,15.2,2.1); // foot
 ctx.fillStyle='rgba(255,226,150,.35)'; ctx.fillRect(-10,10.5,20,.7); }

/** Smoked glass of four panes: the lit part is the light left (torchL), with a flame at its foot. */
function lanternGlass(ctx,lx,ly,torchL,t,rmL){ ctx.save(); ctx.translate(lx,ly);
 lanternKeep(ctx,'lantern.glass',-7.5,-11,15,22.5,lanternPanes); lanternLit(ctx,torchL,t,rmL);
 lanternKeep(ctx,'lantern.bars',-7.5,-11,15,22.5,lanternBars); ctx.restore(); }
/** Dark, empty glass. */
function lanternPanes(ctx){ const sg=ctx.createLinearGradient(0,-10,0,10.5); sg.addColorStop(0,'rgba(14,10,6,.96)');
 sg.addColorStop(1,'rgba(40,24,10,.94)'); ctx.fillStyle=sg; ctx.fillRect(-6.5,-10,13,20.5); }
/** What lives in it: the light that is left (its colour in 50 steps), and the flame. */
function lanternLit(ctx,torchL,t,rmL){ const h=20.5*torchL,o=ctx.globalAlpha;
 const pulse=torchL<.25&&!rmL?.78+.22*Math.sin(t*4.2):1; // a failing light wavers (never under reduced motion)
 if(h>0){ const n=Math.round(torchL*50)/50; ctx.globalAlpha=o*pulse;
  lanternKeep(ctx,'lantern.lit|'+n,-6.5,-10,13,20.5,g=>lanternLight(g,n)); ctx.globalAlpha=o; lanternFlame(ctx,10.5,h,torchL,t,rmL,pulse); }
 else { ctx.fillStyle='rgba(190,70,30,.6)'; ctx.beginPath(); ctx.arc(0,8.1,1.7,0,6.283); ctx.fill(); } } // an ember
function lanternLight(g,n){ const bot=10.5,h=20.5*n,lg=g.createLinearGradient(0,bot,0,bot-h);
 lg.addColorStop(0,`rgba(255,${Math.round(110+50*n)},${Math.round(30+20*n)},${.62+.38*n})`);
 lg.addColorStop(1,`rgba(255,${Math.round(150+50*n)},${Math.round(50+36*n)},${.7+.3*n})`);
 g.fillStyle=lg; g.fillRect(-6.5,bot-h,13,h); }
/** Before the light: the depth of the glass, a glint down it, and the muntins (the centre bar and the 25/50/75 band lines). */
function lanternBars(ctx){ const gx=-6.5,gw=13,top=-10,gh=20.5,bot=10.5;
 const sh=ctx.createLinearGradient(gx,0,gx+gw,0); sh.addColorStop(0,'rgba(20,10,0,.42)'); sh.addColorStop(.3,'rgba(20,10,0,0)');
 sh.addColorStop(.7,'rgba(20,10,0,0)'); sh.addColorStop(1,'rgba(20,10,0,.5)'); ctx.fillStyle=sh; ctx.fillRect(gx,top,gw,gh);
 ctx.fillStyle='rgba(255,244,214,.16)'; ctx.beginPath();
 ctx.moveTo(gx+1.4,top+1); ctx.lineTo(gx+4.2,top+1); ctx.lineTo(gx+2.6,bot-2); ctx.lineTo(gx+1.4,bot-2); ctx.fill();
 ctx.strokeStyle='rgba(30,20,8,.92)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,top); ctx.lineTo(0,bot);
 for(const f of [.25,.5,.75]){ const y=bot-gh*f; ctx.moveTo(gx,y); ctx.lineTo(gx+gw,y); }
 ctx.stroke(); }

/** The flame on its wick, over the oil pot: a teardrop that leans and flickers, as tall as the light left allows. */
function lanternFlame(ctx,bot,h,torchL,t,rmL,pulse){
 const fl=rmL?0:Math.sin(t*9.1)*.6+Math.sin(t*14.3+1)*.4,fh=Math.min(h-1.5,5+8*torchL+fl*pulse);
 const fw=2.1+1.6*torchL,lean=rmL?0:Math.sin(t*3.1)*.9;
 lanternKeep(ctx,'lantern.pot',-3,bot-3,6,3,g=>{ g.fillStyle='#3a2a14'; g.fillRect(-2.8,bot-2.4,5.6,2.4); }); if(fh<=0)return;
 ctx.save(); ctx.transform(fw/3.7,0,-lean/13,fh/13,0,bot-2.4); lanternKeep(ctx,'lantern.flame',-5,-13.5,10,14,lanternTear); ctx.restore(); }
/** The teardrop, 13 high from its wick at (0,0). */
function lanternTear(ctx){ const g=ctx.createLinearGradient(0,0,0,-13); g.addColorStop(0,'rgba(255,150,50,.95)');
 g.addColorStop(.4,'rgba(255,226,130,1)'); g.addColorStop(1,'rgba(255,252,226,1)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(-5.18,-4.55,-1.85,-10.4,0,-13);
 ctx.bezierCurveTo(1.85,-10.4,5.18,-4.55,0,0); ctx.fill(); }

/** The whole lantern on its chain from (0,0). Only the loading screen draws it (index.html; tools/check.mjs watches that it is here). */
function lanternHang(ctx,torchL,t,rmL){ lanternChain(ctx); lanternBody(ctx,0,LANT_CHAIN+LANT_DROP,torchL,t,rmL); }
/** The lantern itself, its glass centred on (lx,ly); its base stands at ly+15 (shared by the carried and the camp one). */
function lanternBody(ctx,lx,ly,torchL,t,rmL){
 const ink=lanternInk(),[x,y,w,h]=LANT_BOX; ctx.save(); ctx.translate(lx,ly);
 if(ink)lanternKeep(ctx,'lantern.ink',-14,-34,28,51,g=>{ g.imageSmoothingQuality='high'; g.drawImage(LANT_PIC,x,y,w,h); });
 else lanternKeep(ctx,'lantern.metal',-14,-34,28,51,g=>{ lanternTop(g); lanternFrame(g); });
 ctx.save(); if(ink)ctx.scale(LANT_WIDE,1); lanternGlass(ctx,0,0,torchL,t,rmL); ctx.restore();
 ctx.globalCompositeOperation='screen'; ctx.globalAlpha*=.2*torchL; // the glass lights the brass around it
 lanternKeep(ctx,'lantern.shine',-15,-11,30,30,lanternShine); ctx.restore(); }
function lanternShine(ctx){ const g=ctx.createRadialGradient(0,4,1,0,4,15); g.addColorStop(0,'rgba(255,190,90,1)');
 g.addColorStop(1,'rgba(255,160,60,0)'); ctx.fillStyle=g; ctx.fillRect(-15,-11,30,30); }

/** The lantern of the loading screens (index.html, js/village-ready.js) on a canvas of 280 px at D px each; lit 0..1: how much is here. */
function lanternWait(cv,D,lit,t,still){ const c=cv.getContext('2d'),a=.1+.32*lit,g=c.createRadialGradient(140,150,6,140,150,130);
 c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,280,280);
 g.addColorStop(0,'rgba(255,200,100,'+a+')'); g.addColorStop(.35,'rgba(255,160,60,'+a*.38+')'); g.addColorStop(1,'rgba(255,140,40,0)');
 c.fillStyle=g; c.fillRect(0,0,280,280);
 if(!LANT_PIC.complete)return; // only the glow until its picture is here (or failed): never one lantern, then the other
 c.translate(140,40); c.rotate(still?0:Math.sin(t*1.5)*.06); c.scale(3,3); lanternHang(c,lit,t,still); }
