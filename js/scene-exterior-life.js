/* The Hollow Estate · js/scene-exterior-life.js
   Ambient life for props that are baked once: one shared wind (gusts), sway, blown snow, glints, ripples, breath mist and
   interior dust/fog. Everything is cosmetic (extHash, never RNG), gated on reducedMotion(), drawn over/around the sprite.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/* One wind for the whole road: falling snow, drifts, clouds, smoke, trees, signs and reeds all read it here. How strong it is, the land
   says (`air` in LANDS); it turns now and then from one camp to the next, and dies down for a moment before it does. */
const WIND_EASE=.28,WIND_TURNS=.35; // how fast it follows (a second), how often it blows to the right
/** The weather of a depth of the road, by its camps and lands: calm and clear near the village, a storm in the haunted pass and above. */
function extAir(depth){ const lv=extLevel(depth),id=extLandId(depth); return id?LANDS[id].air:[.5+.1*lv,.06*lv,0]; }
/** The wind the road wants here: minus to the left, plus to the right. */
function windWish(){ const d=(EXP&&EXP.depth)||0,lv=extLevel(d),a=extAir(d)[0];
 return lv&&extHash(lv*7.9+2)<WIND_TURNS?a:-a; }
/** Once a frame on the road. */
function windTick(s,dt){ const to=windWish(),sn=extAir(EXP&&EXP.depth)[1],w=s.wind||(s.wind={v:to,go:0,snow:sn});
 if(reducedMotion()){ w.v=to; w.snow=sn; return; } w.snow+=clamp(sn-w.snow,-.1*dt,.1*dt);
 w.v+=clamp(to-w.v,-WIND_EASE*dt,WIND_EASE*dt); w.go+=w.v*dt; }
/** The flakes of the wind, over the few that always drift down (bgSnow). In a storm they are many, drive hard and
 *  are seen down to the ground (max: how long a flake fades). */
function extStormSnow(s,dt,wind,snow){ if(reducedMotion()||s.particles.length>440)return; const k=snow*snow,from=wind<0?1:-1;
 let n=snow*(.8+k)*dt*60*snowShare(s); for(;n>0;n--)if(fxRandom()<n)s.particles.push({x:s.focusX+from*FR(-.4,.65+.5*k)*VW,y:-8,
  vx:wind*(40+130*k)+FR(-1,1)*(16+30*k),vy:FR(42+110*k,88+180*k),life:FR(2.2+k,4.6),max:4.6-FR(3,3.8)*k,col:'232,242,255',size:FR(1,2.8),
  grav:0,snow:true}); }
/** The wind now. On the Summit it always blows to the left, as hard as it snows there (summitWind). */
const windNow=()=>{ const w=scene().wind; return summitOn()?-summitWind():w&&isExterior()?w.v:-1; };
/** Its gusts, 0..1 and above in a storm: a steady breath plus a gust every ~11 s, so signs, bell, coat and wheel move together. */
function extGust(t){ if(reducedMotion())return 0;
 const g=Math.sin(t*.57)*.5+.5; return (.22*(.5+.5*Math.sin(t*1.3))+.78*g*g*g)*Math.abs(windNow()); }
/** Signed sway -1..1 that swings wider in a gust; `ph` de-syncs different props. */
function extSway(t,ph=0){ return reducedMotion()?0:Math.sin(t*1.7+ph)*(.3+.7*extGust(t)); }
/** How far a tree by the road leans, in parts of its height (its foot stays): with the wind in each gust, and to and fro.
 *  at: its place along the road. The gust runs through the wood with the wind, and no two trees keep time. */
function treeLean(t,at){ if(reducedMotion())return 0; const to=windNow()<0?-1:1,g=extGust(t-to*extWrap(at,4800)*.0011);
 return .011*(.6*to*g+Math.sin(t*1.7+extHash(at*.37)*6.28)*(.3+.7*g)); }
/** Snow streaks the gusts lift off the ground and carry along, across a span `w` wide at ground point (x,y). */
function extSpindrift(ctx,t,x,y,w,seed){ const gu=Math.min(1.2,extGust(t)),to=windNow()<0?-1:1; if(gu<.15)return;
 ctx.save(); const o=ctx.globalAlpha;
 for(let i=0;i<7;i++){ const ph=(t*(.16+extHash(seed+i)*.12)+extHash(seed+i*2.3))%1,k=Math.sin(ph*Math.PI);
  const px=x+to*w*(ph*2-1),py=y-2-extHash(seed+i*4.1)*18-k*6,len=5+gu*12;
  ctx.globalAlpha=o*gu*k*.55; fxDash(ctx,'228,240,252',px-len/2,py+to*len*.06,-.12*to,len/2+.7,.7); }
 ctx.restore(); }
/** Twinkling frost: pts = [[artX,artY,phase]] relative to the prop's ground point; each flashes a thin four-point star now and then. */
function extGlints(ctx,t,x,y,pts){ if(reducedMotion())return;
 ctx.save(); ctx.globalCompositeOperation='screen'; const o=ctx.globalAlpha;
 for(const [ax,ay,ph] of pts){ const f=Math.pow(Math.max(0,Math.sin(t*.85+ph*6.283)),10); if(f<.05)continue;
  ctx.globalAlpha=o*f; extStar(ctx,'236,246,255',x+ax,y+ay,2.5+f*5); }
 ctx.restore(); }
/** A thin four-point star with a bright middle, r to each side. */
function extStar(ctx,col,x,y,r){ const p=sheetPic('star'+col,48,48,g=>{ g.strokeStyle=`rgba(${col},.9)`; g.lineWidth=3.4; g.lineCap='round';
  g.beginPath(); g.moveTo(2,24); g.lineTo(46,24); g.moveTo(24,2); g.lineTo(24,46); g.stroke();
  g.fillStyle='rgba(255,255,255,.8)'; g.beginPath(); g.arc(24,24,4,0,6.283); g.fill(); }); r+=.5; sheetDraw(ctx,p,x-r,y-r,r*2,r*2); }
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
 for(let i=0;i<3;i++){ const f=(t*.14+i/3)%1,px=-10+Math.sin(t*.6+i*2.1)*5+f*8*(.4+extGust(t))*windNow(),py=-6-f*46,r=5+f*11;
  softGlow(ctx,'0:205,226,244:1 1:205,226,244:0',px,py,r,r,Math.sin(f*Math.PI)*.16); }
 softGlow(ctx,'0:255,196,110:1 1:255,196,110:0',46,-12,30,30,.2*flameFlicker(t,1.3)); ctx.restore();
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
 for(let i=0;i<3;i++){ const f=(t*.025+i/3+extHash(seed))%1;
  softGlow(ctx,'0:190,214,236:1 1:190,214,236:0',x-w+f*w*2,y-10,w*.5,w*.14,Math.sin(f*Math.PI)*.16); }
 ctx.restore(); }
/** A slow specular sweep along the chest lid's crown every few seconds (`chestVault` gives the curve; `k` the sprite scale). */
function chestGlint(ctx,t,x,y,k){ if(reducedMotion())return;
 const u=(t*.13)%1.5; if(u>1)return;
 const [cx,cy]=chestVault(u),f=Math.sin(u*Math.PI),px=x+cx*k,py=y+cy*k;
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha*=f*.95; extStar(ctx,'255,240,206',px,py,3+f*6); ctx.restore(); }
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
  softGlow(ctx,'0:232,243,252:1 1:232,243,252:0',px,py,r,r,(1-f)*.5); }
 ctx.restore(); }
