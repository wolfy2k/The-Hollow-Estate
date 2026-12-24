/* The Hollow Estate · js/scene-lantern-art.js
   The party's lantern as drawn in the world: a brass frame (bail, roof, posts, foot), smoked glass whose lit panes are the
   light gauge (four panes = the four light bands), a living flame, and the chain it hangs from on a hero's belt.
   Shared by the carried lantern (exploreLantern, scene-passes.js) and the one set down by the camp fire (campLanternProp).
   Cosmetic only. Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const LANT_CHAIN=6,LANT_DROP=31; // chain length; ring top to glass centre: the glass hangs LANT_CHAIN+LANT_DROP below the hand

/** Brass: lit on the left, dark on the right, like the rest of the figures (the lantern's own light adds the warm edge). */
function lanternBrass(ctx,x0,x1){ const g=ctx.createLinearGradient(x0,0,x1,0);
 g.addColorStop(0,'#a8802f'); g.addColorStop(.35,'#cfa64a'); g.addColorStop(1,'#46300f'); return g; }

/** The chain from the belt hook (0,0) down to the ring at (0,LANT_CHAIN), and the leather loop on the belt that holds it. */
function lanternChain(ctx){
 ctx.save(); ctx.lineCap='butt';
 ctx.strokeStyle='rgba(120,92,48,.95)'; ctx.lineWidth=2.1; ctx.setLineDash([2.4,1.1]);
 ctx.beginPath(); ctx.moveTo(0,1); ctx.lineTo(0,LANT_CHAIN); ctx.stroke();
 ctx.strokeStyle='rgba(226,196,126,.9)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(-.4,1); ctx.lineTo(-.4,LANT_CHAIN); ctx.stroke();
 ctx.setLineDash([]); ctx.restore();
 ctx.fillStyle='#4a2f1a'; ctx.strokeStyle='rgba(20,12,6,.9)'; ctx.lineWidth=.7; // leather loop on the belt, a brass hook through it
 ctx.beginPath(); ctx.roundRect(-2.1,-4.6,4.2,6.4,1.2); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#c9a44e'; ctx.lineWidth=1.3; ctx.beginPath(); ctx.arc(0,1.9,1.7,0,6.283); ctx.stroke(); }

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
function lanternGlass(ctx,lx,ly,torchL,t,rmL){ const pulse=lanternPulse(torchL,t,rmL); lanternGlassBack(ctx,lx,ly,torchL,pulse);
 if(torchL>0)lanternFlame(ctx,lx,ly+10.5,20.5*torchL,torchL,t,rmL,pulse);
 lanternGlassFront(ctx,lx,ly); }
/** A failing light wavers (never under reduced motion). */
function lanternPulse(torchL,t,rmL){ return torchL<.25&&!rmL?.78+.22*Math.sin(t*4.2):1; }
/** What lies behind the flame: dark, empty glass, lit as high as the light left, or a last ember. */
function lanternGlassBack(ctx,lx,ly,torchL,pulse){ const gx=lx-6.5,gw=13,top=ly-10,gh=20.5,bot=top+gh,h=gh*torchL;
 const sg=ctx.createLinearGradient(0,top,0,bot); sg.addColorStop(0,'rgba(14,10,6,.96)'); sg.addColorStop(1,'rgba(40,24,10,.94)');
 ctx.fillStyle=sg; ctx.fillRect(gx,top,gw,gh);
 if(h>0){ const lg=ctx.createLinearGradient(0,bot,0,bot-h);
  lg.addColorStop(0,`rgba(255,${Math.round(110+50*torchL)},${Math.round(30+20*torchL)},${(.62+.38*torchL)*pulse})`);
  lg.addColorStop(1,`rgba(255,${Math.round(150+50*torchL)},${Math.round(50+36*torchL)},${(.7+.3*torchL)*pulse})`);
  ctx.fillStyle=lg; ctx.fillRect(gx,bot-h,gw,h); }
 else { ctx.fillStyle='rgba(190,70,30,.6)'; ctx.beginPath(); ctx.arc(lx,bot-2.4,1.7,0,6.283); ctx.fill(); } }
/** What lies in front of it: the depth of the glass, a glint down it and the muntins, the centre bar and the 25/50/75 band lines. */
function lanternGlassFront(ctx,lx,ly){ const gx=lx-6.5,gw=13,top=ly-10,gh=20.5,bot=top+gh;
 const sh=ctx.createLinearGradient(gx,0,gx+gw,0); sh.addColorStop(0,'rgba(20,10,0,.42)'); sh.addColorStop(.3,'rgba(20,10,0,0)');
 sh.addColorStop(.7,'rgba(20,10,0,0)'); sh.addColorStop(1,'rgba(20,10,0,.5)'); ctx.fillStyle=sh; ctx.fillRect(gx,top,gw,gh);
 ctx.fillStyle='rgba(255,244,214,.16)'; ctx.beginPath();
 ctx.moveTo(gx+1.4,top+1); ctx.lineTo(gx+4.2,top+1); ctx.lineTo(gx+2.6,bot-2); ctx.lineTo(gx+1.4,bot-2); ctx.fill();
 ctx.strokeStyle='rgba(30,20,8,.92)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(lx,top); ctx.lineTo(lx,bot);
 for(const f of [.25,.5,.75]){ const y=bot-gh*f; ctx.moveTo(gx,y); ctx.lineTo(gx+gw,y); }
 ctx.stroke(); }

/** The flame on its wick: a teardrop that leans and flickers, as tall as the light left allows. */
function lanternFlame(ctx,lx,bot,h,torchL,t,rmL,pulse){
 const fl=rmL?0:Math.sin(t*9.1)*.6+Math.sin(t*14.3+1)*.4,fh=Math.min(h-1.5,5+8*torchL+fl*pulse);
 const fw=2.1+1.6*torchL,lean=rmL?0:Math.sin(t*3.1)*.9;
 ctx.fillStyle='#3a2a14'; ctx.fillRect(lx-2.8,bot-2.4,5.6,2.4); // the oil pot
 const y0=bot-2.4,g=ctx.createLinearGradient(0,y0,0,y0-fh); g.addColorStop(0,'rgba(255,150,50,.95)');
 g.addColorStop(.4,'rgba(255,226,130,1)'); g.addColorStop(1,'rgba(255,252,226,1)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(lx,y0);
 ctx.bezierCurveTo(lx-fw*1.4,y0-fh*.35,lx-fw*.5+lean*.3,y0-fh*.8,lx+lean,y0-fh);
 ctx.bezierCurveTo(lx+fw*.5+lean*.3,y0-fh*.8,lx+fw*1.4,y0-fh*.35,lx,y0); ctx.fill(); }

/** The lantern itself, its glass centred on (lx,ly); its base stands at ly+15 (shared by the carried and the camp one). */
function lanternBody(ctx,lx,ly,torchL,t,rmL){
 ctx.save(); ctx.translate(lx,ly); lanternTop(ctx); lanternFrame(ctx); ctx.restore();
 lanternGlass(ctx,lx,ly,torchL,t,rmL);
 const r=15,g=ctx.createRadialGradient(lx,ly+4,1,lx,ly+4,r); // the glass lights the brass around it
 g.addColorStop(0,`rgba(255,190,90,${.2*torchL})`); g.addColorStop(1,'rgba(255,160,60,0)');
 ctx.globalCompositeOperation='screen'; ctx.fillStyle=g; ctx.beginPath(); ctx.arc(lx,ly+4,r,0,6.283); ctx.fill();
 ctx.globalCompositeOperation='source-over'; }

/** The lantern hanging from a belt at the origin: loop, chain and body (the caller translates, rotates and scales). */
function lanternHang(ctx,torchL,t,rmL){ lanternChain(ctx); lanternBody(ctx,0,LANT_CHAIN+LANT_DROP,torchL,t,rmL); }

