/* The Hollow Estate — Map village sounds: what you hear depends on which houses are in view (anvil at the Blacksmith, chatter and
   a fiddle at the Tavern, chant at the Abbey, crows over the graveyard, a restless horse while recruits wait at the Stagecoach),
   louder the nearer the house is to the middle of the view. A new week opens with the Abbey bell, or a slow toll if someone fell.
   Played through sfxPlay (audio-sfx.js), so mute and silent dev sessions apply. Classic script: after village-folk.js. */
'use strict';
/** Delayed sound step (real time, not game flow). */
const vsLater=(ms,f)=>setTimeout(f,ms); // check-ok: ambience timing
/** A few bars of a dance on a lute, in the mode of the village's music (instNote, js/audio-music.js). */
const VS_DANCE=[['D4','F4','A4','B4','A4','F4','G4','E4','D4'],['A4','G4','F4','G4','A4','C5','B4','G4','A4'],
 ['D4','E4','F4','A4','G4','E4','C4','E4','D4']];
function vsDance(v,pan){ if(!audible())return; const t=AC.currentTime+.4;
 VS_DANCE[FRI(0,2)].forEach((n,i)=>{ const [e,rate]=instNote('lute',noteMidi(n));
  playBuf(e,'sfx',{t:t+(i*3-(i%3===1?.6:0))*.11,rate,v:.22*v,pan,wet:.4}); }); }
/** One sound per house kind; v (0..1) is how close the house is to the middle of the view, pan where it lies (-1 left .. 1 right). */
const VSOUND={
 smith:(v,pan)=>sfxPlay('anvil',{v,pan}),
 tavern:(v,pan)=>{ sfxPlay('murmur',{v,pan}); vsDance(v,pan); },
 abbey:(v,pan)=>sfxPlay('chant',{v:v*.6,pan}),
 graveyard:(v,pan)=>sfxPlay('crow',{v,pan}),
 archive:(v,pan)=>sfxPlay('page',{v,pan}),
 coach:(v,pan)=>{ if(G.coach.length)sfxPlay('horse',{v,pan}); },
 sanitarium:(v,pan)=>{ if(G.roster.some(h=>h.affliction))sfxPlay('wail',{v:v*.25,pan,rate:.62}); }};
/** The house sounds near the middle of the map view: [{id, v, pan}]. */
function villageHearable(){ const m=$('#vmap'); if(!m)return [];
 const r0=m.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2,span=Math.max(r0.width,r0.height);
 return $$('#vworld .vh:not(.vsite)').map(el=>{
  const r=el.getBoundingClientRect(),d=Math.hypot(r.left+r.width/2-cx,r.top+r.height/2-cy)/span;
  return {id:el.dataset.house||'',v:clamp(1.15-d*1.8,0,1),pan:clamp((r.left+r.width/2-cx)/r0.width*1.3,-.8,.8)}; })
  .filter(o=>o.v>.05&&VSOUND[o.id]); }
let _vSndT=0,_vWeekHeard=0;
/** A new week since the village was last heard: the Abbey bell twice, or three slow tolls when someone fell on that expedition. */
function villageWeekBell(){ const was=_vWeekHeard; _vWeekHeard=G.week; if(!was||was===G.week)return;
 const grief=G.graveyard.some(d=>d.week>=was),n=grief?3:2,gap=grief?2600:1500;
 for(let i=0;i<n;i++)vsLater(700+i*gap,()=>{ if(grief)SFX.toll(); else SFX.bell(); }); }
/** (Re)start the village sounds for the village that was just drawn: a sound from a house in view every few seconds. */
function villageSounds(){ clearTimeout(_vSndT); villageWeekBell();
 const tick=()=>{ _vSndT=setTimeout(tick,FR(6000,13000)); // check-ok: ambience timing
  if(muted||UI.screen!=='hub'||document.hidden||$('#modal-root .modal'))return;
  const near=villageMoodSounds(villageHearable()); if(!near.length)return; const o=near[FRI(0,near.length-1)]; VSOUND[o.id](o.v,o.pan); };
 _vSndT=setTimeout(tick,FR(1500,3000)); } // check-ok: ambience timing
