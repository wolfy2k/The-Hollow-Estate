/* The Hollow Estate — Ještěd · js/scene-exterior-life.js
   Ambient life for props that are baked once: one shared wind (gusts), sway, blown snow, glints, ripples, breath mist and
   interior dust/fog. Everything is cosmetic (extHash, never RNG), gated on reducedMotion(), drawn over/around the sprite.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** One wind for the whole scene, 0..1: a steady breath plus a gust every ~11 s, so signs, bell, coat and wheel move together. */
function extGust(t){ if(reducedMotion())return 0;
 const g=Math.sin(t*.57)*.5+.5; return .22*(.5+.5*Math.sin(t*1.3))+.78*g*g*g; }
/** Signed sway -1..1 that swings wider in a gust; `ph` de-syncs different props. */
function extSway(t,ph=0){ return reducedMotion()?0:Math.sin(t*1.7+ph)*(.3+.7*extGust(t)); }
/** Snow streaks the gusts lift off the ground and carry right, across a span `w` wide at ground point (x,y). */
function extSpindrift(ctx,t,x,y,w,seed){ const gu=extGust(t); if(gu<.15)return;
 ctx.save(); ctx.lineCap='round'; ctx.lineWidth=1.4;
 for(let i=0;i<7;i++){ const ph=(t*(.16+extHash(seed+i)*.12)+extHash(seed+i*2.3))%1,k=Math.sin(ph*Math.PI);
  const px=x-w+ph*w*2,py=y-2-extHash(seed+i*4.1)*18-k*6,len=5+gu*12;
  ctx.strokeStyle=`rgba(228,240,252,${gu*k*.55})`; ctx.beginPath(); ctx.moveTo(px-len,py+len*.12); ctx.lineTo(px,py); ctx.stroke(); }
 ctx.restore(); }
/** Twinkling frost: pts = [[artX,artY,phase]] relative to the prop's ground point; each flashes a thin four-point star now and then. */
function extGlints(ctx,t,x,y,pts){ if(reducedMotion())return;
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.lineCap='round';
 for(const [ax,ay,ph] of pts){ const f=Math.pow(Math.max(0,Math.sin(t*.85+ph*6.283)),10); if(f<.05)continue;
  const r=2.5+f*5,cx=x+ax,cy=y+ay; ctx.strokeStyle=`rgba(236,246,255,${f*.9})`; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(cx-r,cy); ctx.lineTo(cx+r,cy); ctx.moveTo(cx,cy-r); ctx.lineTo(cx,cy+r); ctx.stroke();
  ctx.fillStyle=`rgba(255,255,255,${f*.8})`; ctx.beginPath(); ctx.arc(cx,cy,1.1,0,6.283); ctx.fill(); }
 ctx.restore(); }
/** A candle / lantern flame's flicker: 0.7..1.15, quick and uneven (`ph` de-syncs flames). */
function flameFlicker(t,ph=0){ return reducedMotion()?.9:.9+.14*Math.sin(t*6.1+ph)+.07*Math.sin(t*11.3+ph*1.7)+.04*Math.sin(t*17+ph*.6); }
/** The scarecrow crow's pitch (radians, head down is +): two quick pecks every ~6.5 s, a ruffle when a gust hits. */
function crowPeck(t,gust){ if(reducedMotion())return 0; const ph=((t+2.3)%6.5)/6.5;
 return (ph<.22?Math.max(0,Math.sin(ph/.22*Math.PI*2))*.5:0)+gust*.05*Math.sin(t*23); }
/** Ice-fisher's hole: rings spreading over the black water, breath mist lifting out of it, the lantern's flicker, glints on the ice. */
function extIceLife(ctx,t,x,y){ if(reducedMotion())return;
 ctx.save(); ctx.translate(x,y); ctx.beginPath(); ctx.ellipse(-10,-.5,21,6.2,0,0,6.283); ctx.save(); ctx.clip();
 for(let i=0;i<2;i++){ const f=(t*.28+i*.5)%1,r=3+f*19; ctx.strokeStyle=`rgba(150,200,236,${(1-f)*.4})`; ctx.lineWidth=1;
  ctx.beginPath(); ctx.ellipse(-10+Math.sin(i*2.4)*4,-.5,r,r*.3,0,0,6.283); ctx.stroke(); }
 const sp=scene(),d0=sp.pokeT==null?9:t-sp.pokeT; // a hand in the water: three quick rings
 for(let i=0;i<3;i++){ const f=(d0-i*.22)/1.5; if(f<0||f>1)continue; ctx.strokeStyle=`rgba(170,215,245,${(1-f)*.8})`; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.ellipse(-10,-.5,3+f*26,(3+f*26)*.3,0,0,6.283); ctx.stroke(); }
 ctx.restore(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){ const f=(t*.14+i/3)%1,px=-10+Math.sin(t*.6+i*2.1)*5+f*8*(.4+extGust(t)),py=-6-f*46,r=5+f*11;
  const mg=ctx.createRadialGradient(px,py,0,px,py,r); mg.addColorStop(0,`rgba(205,226,244,${Math.sin(f*Math.PI)*.16})`);
  mg.addColorStop(1,'rgba(205,226,244,0)'); ctx.fillStyle=mg; ctx.beginPath(); ctx.arc(px,py,r,0,6.283); ctx.fill(); }
 const fl=flameFlicker(t,1.3),lg=ctx.createRadialGradient(46,-12,1,46,-12,30);
 lg.addColorStop(0,`rgba(255,196,110,${.2*fl})`); lg.addColorStop(1,'rgba(255,196,110,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(46,-12,30,0,6.283); ctx.fill(); ctx.restore();
 extGlints(ctx,t,x,y,[[-96,-12,.1],[-52,-9,.45],[60,-4,.7],[100,-8,.25]]); }
/** Interior: dust motes sifting down out of a broken doorway (rubble) — slow, sparse, lit by what little light reaches them. */
function propDust(ctx,t,x,y,w,h,seed){ if(reducedMotion())return;
 ctx.save(); for(let i=0;i<9;i++){ const f=(t*(.05+extHash(seed+i)*.05)+extHash(seed+i*1.9))%1;
  const px=x-w/2+extHash(seed+i*3.3)*w+Math.sin(t*.8+i)*4,py=y-h+f*h;
  ctx.fillStyle=`rgba(214,224,236,${Math.sin(f*Math.PI)*.5})`; ctx.fillRect(px,py,1.6,1.6); }
 ctx.restore(); }
/** Interior: low ground fog creeping across a snowdrift around (x,y); three slow soft lobes. */
function propGroundMist(ctx,t,x,y,w,seed){ if(reducedMotion())return;
 ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){ const f=(t*.025+i/3+extHash(seed))%1,px=x-w+f*w*2,a=Math.sin(f*Math.PI)*.16,r=w*.5;
  const g=ctx.createRadialGradient(px,y-10,0,px,y-10,r); g.addColorStop(0,`rgba(190,214,236,${a})`);
  g.addColorStop(1,'rgba(190,214,236,0)');
  ctx.save(); ctx.translate(0,y-10); ctx.scale(1,.28); ctx.translate(0,-(y-10)); ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(px,y-10,r,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }
/** A slow specular sweep along the chest lid's crown every few seconds (`chestVault` gives the curve; `k` the sprite scale). */
function chestGlint(ctx,t,x,y,k){ if(reducedMotion())return;
 const u=(t*.13)%1.5; if(u>1)return;
 const [cx,cy]=chestVault(u),f=Math.sin(u*Math.PI),px=x+cx*k,py=y+cy*k;
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.lineCap='round'; ctx.strokeStyle=`rgba(255,240,206,${f*.85})`; ctx.lineWidth=1.2;
 const r=3+f*6; ctx.beginPath(); ctx.moveTo(px-r,py); ctx.lineTo(px+r,py); ctx.moveTo(px,py-r); ctx.lineTo(px,py+r); ctx.stroke();
 ctx.fillStyle=`rgba(255,248,226,${f*.7})`; ctx.beginPath(); ctx.arc(px,py,1.5,0,6.283); ctx.fill(); ctx.restore(); }
/* ---- Interaction: what the object and the errand hero do while a hero works at it (resolveCurio / openTreasure) ---- */
function extNow(){ return performance.now()/1000; }
function sstep(x){ const c=clamp(x,0,1); return c*c*(3-2*c); }
/** The hero's hands are on the object now: it reacts (rings, shakes, spins, puffs). */
function errandWorkStart(){ const s=scene(),now=extNow();
 s.spinA=(s.spinA||0)+extSpinAt(s,now); s.pokeT=now; }
/** A decaying shudder (-1..1) since the hero touched the object; 0 when nothing happened lately or motion is reduced. */
function extKick(t){ const s=scene(); if(reducedMotion()||s.pokeT==null)return 0; const d=t-s.pokeT;
 return d<0||d>3?0:Math.exp(-d*1.7)*Math.sin(d*10); }
/** Radians a free wheel has been spun by touches so far: each touch adds a spin that eases out and is then kept. */
function extSpinAt(s,t){ return reducedMotion()||s.pokeT==null?0:5*(1-Math.exp(-Math.max(0,t-s.pokeT)*1.1)); }
function extSpin(t){ const s=scene(); return (s.spinA||0)+extSpinAt(s,t); }
/** Powder knocked off the ground and the object at (x,y) when it is touched. */
function extPuff(ctx,t,x,y,w){ const s=scene(),d=s.pokeT==null?9:t-s.pokeT; if(reducedMotion()||d<0||d>1.3)return;
 const f=d/1.3; ctx.save();
 for(let i=0;i<9;i++){ const h=extHash(i*3.7+11),px=x+(h-.5)*w*1.6*(.4+f),py=y-4-f*(14+h*34),r=4+f*(9+h*7);
  const g=ctx.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,`rgba(232,243,252,${(1-f)*.5})`);
  g.addColorStop(1,'rgba(232,243,252,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(px,py,r,0,6.283); ctx.fill(); }
 ctx.restore(); }
