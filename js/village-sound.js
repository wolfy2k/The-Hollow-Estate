/* The Hollow Estate — Map village sounds: what you hear depends on which houses are in view (anvil at the Blacksmith, chatter and
   a fiddle at the Tavern, chant at the Abbey, crows over the graveyard, a restless horse while recruits wait at the Stagecoach),
   louder the nearer the house is to the middle of the view. A new week opens with the Abbey bell, or a slow toll if someone fell.
   Procedural WebAudio through tone()/noise() (audio.js), so mute and silent dev sessions apply. Classic script: after village-folk.js. */
'use strict';
/** Delayed sound step (real time, not game flow). */
const vsLater=(ms,f)=>setTimeout(f,ms); // check-ok: ambience timing
/** One sound per house kind; v (0..1) is how close the house is to the middle of the view. */
const VSOUND={
 smith:v=>{ for(let i=0;i<FRI(2,3);i++)vsLater(i*FR(340,420),()=>{ tone(1760*FR(.97,1.03),.32,'square',.012*v);
  tone(2640,.22,'sine',.02*v); noise(.05,.05*v,3200); }); },
 tavern:v=>{ noise(1.6,.035*v,420); const sc=[294,330,349,392,440,523];
  for(let i=0;i<4;i++)vsLater(i*260,()=>tone(sc[FRI(0,sc.length-1)],.3,'triangle',.016*v,FR(-8,8))); },
 abbey:v=>{ tone(196,1.8,'sine',.022*v); tone(294,1.8,'sine',.012*v);
  vsLater(1500,()=>{ tone(220,1.8,'sine',.02*v); tone(330,1.8,'sine',.01*v); }); },
 graveyard:v=>{ for(let i=0;i<2;i++)vsLater(i*280,()=>{ tone(620*FR(.95,1.05),.2,'sawtooth',.014*v,-260); noise(.12,.03*v,1500); }); },
 coach:v=>{ if(!G.coach.length)return; noise(.4,.06*v,600); for(let i=0;i<2;i++)vsLater(500+i*240,()=>noise(.05,.07*v,1100)); },
 sanitarium:v=>{ if(G.roster.some(h=>h.affliction))tone(330,1.3,'sine',.01*v,-70); }};
/** The house sounds near the middle of the map view: [{id, v}]. */
function villageHearable(){ const m=$('#vmap'); if(!m)return [];
 const r0=m.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2,span=Math.max(r0.width,r0.height);
 return $$('#vworld .vh:not(.vsite)').map(el=>{
  const r=el.getBoundingClientRect(),d=Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy)/span;
  return {id:el.dataset.house||'',v:clamp(1.15-d*1.8,0,1)}; }).filter(o=>o.v>.05&&VSOUND[o.id]); }
let _vSndT=0,_vWeekHeard=0;
/** A new week since the village was last heard: the Abbey bell twice, or three slow tolls when someone fell on that expedition. */
function villageWeekBell(){ const was=_vWeekHeard; _vWeekHeard=G.week; if(!was||was===G.week)return;
 const grief=G.graveyard.some(d=>d.week>=was),n=grief?3:2,gap=grief?2100:1200;
 for(let i=0;i<n;i++)vsLater(700+i*gap,()=>{ if(grief){ tone(98,2.6,'sine',.06); tone(147,2.2,'sine',.03); }
  else { tone(784,1.4,'sine',.05); tone(1175,1,'sine',.025); } }); }
/** (Re)start the village sounds for the village that was just drawn: a sound from a house in view every few seconds. */
function villageSounds(){ clearTimeout(_vSndT); villageWeekBell();
 const tick=()=>{ _vSndT=setTimeout(tick,FR(3500,8000)); // check-ok: ambience timing
  if(muted||UI.screen!=='hub'||document.hidden||$('#modal-root .modal'))return;
  const near=villageMoodSounds(villageHearable()); if(!near.length)return; const o=near[FRI(0,near.length-1)]; VSOUND[o.id](o.v); };
 _vSndT=setTimeout(tick,FR(1500,3000)); } // check-ok: ambience timing
