/* The Hollow Estate · js/scene-props-mine.js
   Room objects of the Drowned Mine: the six curios, the miners' brazier (rest) and the shift bell (boss chamber).
   Each is a painted picture (docs/ROOM-ART.md) on its ground point (x,y); flames, drips and swings are drawn live on top.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A small live flame with its halo at (x,y). */
function minePropFlame(ctx,t,x,y,k,ph,r=70){ const f=flameFlicker(t,ph),R0=r*k*f; ctx.save(); ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y,1,x,y,R0); g.addColorStop(0,'rgba(255,196,104,.75)'); g.addColorStop(.35,'rgba(255,150,60,.22)');
 g.addColorStop(1,'rgba(255,130,40,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,R0,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#ffe9b0'; ctx.beginPath(); ctx.ellipse(x+(reducedMotion()?0:Math.sin(t*5+ph)*.7),y,2.7*k,6.4*k*f,0,0,6.283); ctx.fill(); }

/* ---- curios ---- */
/** A find of the mine, or one of its layers, on its ground point. */
const minePic=(ctx,name,x,y)=>propPic(ctx,'minefinds',name,x,y);
/** Ore cart on its side across the rails, its load spilled. */
function propOreCart(ctx,t,x,y,spent){ minePic(ctx,'orecart',x,y); if(spent)return;
 minePic(ctx,'orecart.ore',x,y); propDust(ctx,t,x-20,y-20,120,80,5); }
/** Saint Barbara in a hewn niche, with a dry lamp (lit once it has been fed). */
function propBarbara(ctx,t,x,y,spent){ minePic(ctx,'barbara',x,y); minePropFlame(ctx,t,x-38,y-62,.7,1.2,46);
 if(spent)minePropFlame(ctx,t,x+49,y-56,1.1,3.1,96); }
/** Canary cage on a pole: it swings, and the bird hops. */
function propCanary(ctx,t,x,y,spent){ minePic(ctx,'canary',x,y); const rm=reducedMotion(); ctx.save(); ctx.translate(x+30,y-198);
 ctx.rotate(rm?0:Math.sin(t*1.2)*.07); const hop=rm?0:Math.max(0,Math.sin(t*2.3))*Math.max(0,Math.sin(t*.7))*9,bx=rm?4:Math.sin(t*.9)*8;
 ctx.save(); if(spent){ ctx.translate(4,90); ctx.rotate(2.9); ctx.translate(0,-71); } else ctx.translate(bx,-hop); // a song that has ended
 minePic(ctx,'canary.bird',-30,198); ctx.restore(); minePic(ctx,'canary.cage',-30,198); ctx.restore(); }
/** Padlocked winch over a square of black water; the rope twitches. */
function propWinch(ctx,t,x,y,spent){ minePic(ctx,'winch',x,y); if(!spent)minePic(ctx,'winch.lock',x,y); const rm=reducedMotion();
 const tw=rm||spent?0:Math.sin(t*17)*Math.max(0,Math.sin(t*.8)-.75)*7; ctx.strokeStyle='#0b0d11'; ctx.lineWidth=5;
 ctx.beginPath(); ctx.moveTo(x,y-112); ctx.quadraticCurveTo(x+tw,y-60,x,y-(spent?70:4)); ctx.stroke();
 ctx.strokeStyle='#b59a6a'; ctx.lineWidth=2.6; ctx.stroke(); if(spent)minePic(ctx,'winch.up',x,y); if(spent||rm)return;
 for(const o of [0,.5]){ const f=(t*.4+o)%1; ctx.strokeStyle=`rgba(170,225,235,${(1-f)*.6})`; ctx.lineWidth=1.3; ctx.beginPath();
  ctx.ellipse(x,y-6,4+f*46,1+f*8,0,0,6.283); ctx.stroke(); } }
/** Powder kegs under a tarpaulin with a cut fuse. */
function propPowder(ctx,t,x,y,spent){ minePic(ctx,spent?'powder1':'powder',x,y); if(spent)propDust(ctx,t,x,y-30,150,100,7); }
/** A seam of native silver in a boulder-sized face of rock; it breathes light like something alive. */
function propSilverVein(ctx,t,x,y,spent){ minePic(ctx,'vein',x,y); if(spent)return; minePic(ctx,'vein.ore',x,y);
 const p=reducedMotion()?.6:.5+.5*Math.pow(Math.max(0,Math.sin(t*2.4)),3); ctx.save(); ctx.globalCompositeOperation='screen';
 const h=ctx.createRadialGradient(x,y-100,6,x,y-100,118); h.addColorStop(0,`rgba(170,230,245,${.3*p})`);
 h.addColorStop(1,'rgba(150,220,240,0)'); ctx.fillStyle=h; ctx.fillRect(x-118,y-218,236,236); ctx.restore(); }

/* ---- rest and boss ---- */
/** Miners' brazier with benches: the fire is live. */
function propBrazier(ctx,t,x,y){ minePic(ctx,'brazier',x,y); campFireArt(ctx,t,x,y-88,1.15,true); }
/** The shift bell and the Perkmistr's list, in front of the great wheel. */
function propShiftBell(ctx,t,x,y){ minePic(ctx,'shiftbell',x,y); ctx.save(); ctx.translate(x+28,y-174);
 ctx.rotate(reducedMotion()?0:Math.sin(t*1.4)*.08); minePic(ctx,'shiftbell.bell',-28,174); ctx.restore(); }
