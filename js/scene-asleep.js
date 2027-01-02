/* The Hollow Estate · js/scene-asleep.js
   Foes asleep on their feet (js/expedition-asleep.js): sunk forward in the half dark, breathing slowly, a small "z" rising now and
   then. They stand where the fight would have them, so they only straighten up when it begins. And the two cards of the choice.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** The sleepers of the room on stage, those the party has already got past too; they slide with the room as it is left. */
function drawSleepers(ctx,t){ if(!intOn()||summitOn()||EXP.combat)return; const s=scene(),r=EXP.map.rooms[intStage(s).room];
 const A=_sleepers.get(r); if(!A||!(r.asleep&&(r.slept||r.awake||!r.cleared)))return; foesAheadPlace(A);
 const off=-intPan(s),up=s.transit||r.slept?0:s.sleepUp||0,down=1-up,rm=reducedMotion();
 [...A.enemies].reverse().forEach((u,i)=>{ const ph=u.phase||0,br=rm?0:Math.sin(t*.9+ph)*.012; u.x+=off;
  const pose={rot:-.05*down,sway:(-.11+br)*down};
  unitDrawFigure(ctx,s,A,u,u.h,t,0,rm,ph,1,pose.rot,pose.sway,u.y,up<.5,null,false,false,false,false);
  if(down>.9)sleepBreath(ctx,t,u,i); u.x-=off; }); }
/** One "z" after another rises from a sleeper, grows and fades. */
function sleepBreath(ctx,t,u,i){ const rm=reducedMotion(),k=clamp(u.h/230,.6,1.3);
 for(let n=0;n<2;n++){ const p=rm?.35+n*.3:(t*.22+(u.phase||0)/6.28+n*.5+i*.17)%1,a=Math.sin(p*Math.PI)*.8;
  ctx.save(); ctx.globalAlpha*=a; ctx.translate(u.x-(6+p*26)*k,u.y-u.h*.93-p*34*k); ctx.scale((.6+p*.7)*k,(.6+p*.7)*k);
  sheetLay(ctx,'sleep.z',-10,-10,20,20,sleepZ); ctx.restore(); } }
/** The letter itself, a pen stroke with a dark edge. */
function sleepZ(g){ g.lineCap='round'; g.lineJoin='round'; g.beginPath(); g.moveTo(-5,-6); g.lineTo(5,-6.5);
 g.lineTo(-5.5,6); g.lineTo(6,5.4);
 g.strokeStyle='rgba(6,8,14,.85)'; g.lineWidth=5; g.stroke(); g.strokeStyle='#d7e4f2'; g.lineWidth=2.2; g.stroke(); }
/** The choice: the blow left, the way past right, each with what it brings. */
function asleepCards(){ const A=TUNE.expedition.asleep,pct=Math.round(wakeChance()*100);
 return actCard({art:'swords',main:true,act:'strikeAsleep',label:Tx('Strike first'),
   sub:Tx('They start at {pct}% HP',{pct:Math.round(A.strike*100)}),title:Tx('A fight with the usual spoils')})
  +actCard({art:'sneak',main:true,act:'sneakAsleep',label:Tx('Sneak past'),sub:Tx('{pct}% they wake',{pct}),
   title:Tx('No fight and no spoils. The darker your lantern, the better they sleep.')}); }
