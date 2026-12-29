/* The Hollow Estate · js/scene-props-rooms.js
   Estate curio, rest and boss room props (grave, dining table, confessional, rubble, cot, Steward's keys): painted pictures (sheets
   `curios` and `finds`, docs/ROOM-ART.md) on their ground point (x,y); flames, the curtain, keys, mist and dust are drawn live.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A candle stump with runs of wax, foot at (x,y). */
function pCandle(g,x,y,w,h,seed=1){ const f=g.createLinearGradient(x-w/2,0,x+w/2,0); f.addColorStop(0,'#fff0cc');
 f.addColorStop(.5,'#d9c79a'); f.addColorStop(1,'#8a7750');
 g.beginPath(); g.moveTo(x-w/2,y); g.lineTo(x-w/2,y-h+2); g.quadraticCurveTo(x,y-h-2,x+w/2,y-h+1); g.lineTo(x+w/2,y); g.closePath();
  intInk(g,f,1);
 g.fillStyle='#f3e4bb'; for(let i=0;i<3;i++){ const px=x-w/2+w*(.15+.35*i),l=h*(.2+.45*extHash(seed+i*3.1)); g.beginPath();
  g.roundRect(px-1.2,y-h,2.4,l,1.2); g.fill(); }
 g.strokeStyle='#1a120a'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x+.6,y-h-3.4); g.stroke(); }
/** A live candle flame, its wick at (x,y): blue foot, orange body, white heart, a soft halo r wide. */
function pFlame(ctx,t,x,y,k=1,ph=0,r=44){ const f=flameFlicker(t,ph),sw=reducedMotion()?0:Math.sin(t*4.3+ph)*1.1*k; ctx.save();
 ctx.globalCompositeOperation='lighter';
 fxStamp(ctx,'255,158,66',x,y-5*k,r*f,.5); ctx.restore(); const h=13*k*f,w=3.1*k;
 const drop=(ww,hh,c)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(x,y+1.4*k); ctx.bezierCurveTo(x-ww*1.5,y,x-ww*.9,y-hh*.55,x+sw,
  y-hh); ctx.bezierCurveTo(x+ww*.9,y-hh*.55,x+ww*1.5,y,x,y+1.4*k); ctx.fill(); };
 drop(w,h,'rgba(255,146,44,.92)'); drop(w*.68,h*.78,'#ffd676'); drop(w*.36,h*.5,'#fffbe8'); }

/** The dark a thing of a room stands in: w to each side. */
const propShade=(ctx,x,y,w)=>softGlow(ctx,RAMP_CHEST_SHADE,x+4,y+1,w,w*.12,.8);

/* ---- curios ---- */
/** Snowdrift grave: a frost-split stone, a drift blown over it, a frozen glove, a red grave lamp still burning. */
function propGrave(ctx,t,x,y){ propPic(ctx,'curios','grave',x,y);
 ctx.save(); ctx.globalCompositeOperation='lighter'; const f=flameFlicker(t,.4); fxStamp(ctx,'255,96,48',x+64,y-38,56*f,.55);
 fxStamp(ctx,'255,214,140',x+64,y-36,12*f,.95); ctx.restore(); propGroundMist(ctx,t,x,y,100,7); }
/** Dining table laid for twelve: a linen cloth in deep folds, pewter, goblets of dark wine, three branched candlesticks. */
const TABLE_WICKS=[[-74,-142],[-60,-149],[-46,-142],[-14,-149],[0,-155],[14,-149],[46,-142],[60,-149],[74,-142]];
function propTable(ctx,t,x,y){ propShade(ctx,x,y,146); propPic(ctx,'curios','feast',x,y);
 TABLE_WICKS.forEach(([a,b],i)=>pFlame(ctx,t,x+a,y+b,.62,i*1.7,i%3===1?40:24)); }
/** Confessional: carved oak in three bays under a gable, pierced screens left and right, a heavy curtain that breathes. */
function propConfessional(ctx,t,x,y){ propShade(ctx,x,y,132); propPic(ctx,'curios','booth',x,y); const rm=reducedMotion();
 ctx.save(); ctx.translate(x,y-203); ctx.transform(rm?1:1+Math.sin(t*.9)*.02,0,rm?0:Math.sin(t*1.6)*.022,1,0,0); // slowly, in and out
 propPic(ctx,'curios','booth.curtain',0,203); ctx.restore(); }
/** Rubble-choked doorway: dressed blocks and broken beams, tumbled where the lintel gave way. */
function propRubble(ctx,t,x,y){ propShade(ctx,x,y,150); propPic(ctx,'curios','rubble',x,y); propDust(ctx,t,x,y-40,90,110,3); }

/* ---- rest and boss ---- */
/** Servants' rest: a carved cot with a hollowed pillow and a heavy wool blanket, boots below, a crate with a candle beside it. */
function propRest(ctx,t,x,y){ propShade(ctx,x+14,y,150); propPic(ctx,'finds','cot',x,y); pFlame(ctx,t,x+127,y-80,1,2.2,92); }
/** The jailer's / Steward's keys on a standing rack: each swings a little on its hook. */
function propBoss(ctx,t,x,y){ const rm=reducedMotion(); propShade(ctx,x-90,y,46); propShade(ctx,x+90,y,46);
 propPic(ctx,'finds','keyrack',x,y);
 for(let i=0;i<5;i++)propPart(ctx,'finds','keyrack.k'+i,x,y,-70+i*35,-167,rm?0:Math.sin(t*1.3+i*1.7)*.05); }
