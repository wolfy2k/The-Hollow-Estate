/* The Hollow Estate · js/scene-poses.js
   Which pose a rigged hero stands in: breathing part by part (idle), flinching from a blow (hit), striking (strike), taking
   in a won fight (win, spent) and running from one (partyFlees), drawn live by the press (scene-press.js; the motion itself is
   pkAct in scene-paint-rig.js, scene-paint-win.js and scene-paint-strike.js). With reduced motion, or where the press cannot
   run, the hero keeps his still figure.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Pose of a standing hero, or null for his still figure. an keeps his breath (poseQ, poseT); t: scene seconds;
 *  st.hurt 1..0: a blow just taken, wearing off; st.rank: his place in the party (0 = front), st.spent: nothing to salute for him;
 *  st.act: the strike he is at (strikeBegin). */
function heroPose(an,cls,t,st){ if(!PK_RIGGED.has(cls)||reducedMotion())return null;
 const won=winAt(st.rank||0);
 if(won>0&&won<1){ an.winQ=an.winQ??Math.round((an.poseQ||0)*90)/90; an.poseQ=0; an.poseT=t; // from this breath into a new one
  return st.spent?{spent:won,part:an.winQ}:{win:won,part:an.winQ}; }
 an.winQ=undefined;
 if(st.act){ an.poseQ=0; an.poseT=t; return {strike:st.act.at/3,part:st.act.part}; }
 const dt=clamp(t-(an.poseT??t),0,.1),rate=(IDLE_POSE[cls.replace(PK_NL_SUF,'')]||{rate:1.95}).rate; an.poseT=t;
 an.poseQ=((an.poseQ??(an.phase||0)/6.283)+dt*rate*(st.stun?0:st.dd?1.55:st.afflicted?1.25:1)/6.283)%1;
 return st.hurt>0?{hit:1-st.hurt}:{idle:an.poseQ}; }
/** Pose of an exploring hero who stands (g: the walk he is on, or null), null when he has none to show. */
function standPose(an,h,t,s,g,cls=h.cls){ if(g){ an.poseQ=0; return null; } // he comes to rest at the start of a breath
 const hurt=s.recoilHero===h.id?clamp(s.recoilT/.7,0,1):0; // a trap or a curio's sting
 return heroPose(an,cls,t,{hurt,dd:h.hp<=maxHp(h)*.18,afflicted:!!h.affliction,
  rank:partyHeroes().indexOf(h),spent:!!s.winded||heroSpent(h,h.hp)}); }
/* ---- a strike ---- */
/** A hero of the fight begins to strike (kind: skillKind) at foe; on an upright screen, where
 *  foes stand above, he turns to it. True when he is posed for it; a foe, or where nothing is posed, leans. */
function strikeBegin(u,kind,foe){ u.act=null; if(u.side!=='hero'||reducedMotion()||!pressOn()||!PK_RIGGED.has(u.hero.cls))return false;
 const style=PK_STYLES.indexOf(kind==='support'?'call':kind==='projectile'?'shot':'blow');
 u.act={at:0,flip:PORTRAIT&&!!foe&&foe.x<u.x-8,part:style+Math.min(89,Math.round((u.poseQ||0)*90))/90}; return true; }
/** Bring his strike to a point of it (1 wound up, 2 the blow lands, 3 at rest again) in ms; a later call takes over. */
function strikeTo(u,to,ms){ const A=u.act; if(!A)return Promise.resolve(); const from=A.at,turn=A.turn=(A.turn||0)+1;
 return tween(ms,(_e,p)=>{ if(A.turn===turn)A.at=from+(to-from)*p; }).then(()=>{ if(A.turn===turn&&to>=3&&u.act===A)u.act=null; }); }
/** Where a shot leaves a posed hero's weapon, or null. */
function strikeTip(u){ const k=u.act&&(PK_STRIKE[u.hero.cls]||{}).shot; if(!k||!k.tip)return null;
 return {x:u.x+UH(u)*k.tip[0]*(u.act.flip?-1:1),y:u.y-UH(u)*k.tip[1]}; }
/* ---- a won fight ---- */
const WIN_LAG=.045; // each rank follows the one before it by this share of the whole
/** How far the hero of this rank is into the won-fight pose, 0..1 (scene().celebrate: how far the party is; 0 = no fight just won). */
const winAt=rank=>clamp(((scene().celebrate||0)-rank*WIN_LAG)/(1-3*WIN_LAG),0,1);
/** Too hurt or too afraid to salute: he only gets his breath back. */
function heroSpent(h,hp){ return hp<=maxHp(h)*.25||!!h.affliction; }
/** The party takes in what it has done (a won fight, a reached goal); the promise ends when all stand at rest again.
 *  s.winded: nothing to salute for, all of them only get their breath back (after a flight). */
function partyWins(ms=TUNE.ms.win){ const s=scene(),C=EXP.combat,done=/** @type {Record<number,number>} */({});
 const who=C?C.heroes.filter(u=>!u.dead).map(u=>({h:u.hero,x:u.homeX,y:u.homeY,H:UH(u),
  spent:!!C.lost||heroSpent(u.hero,u.hp)}))
  :partyHeroes().map((h,i)=>{ const p=partyPos(i); return {h,x:p.x,y:p.y,H:L.sprite*p.scale,
   spent:!!s.winded||heroSpent(h,h.hp)}; });
 return tween(ms,(_e,p)=>{ s.celebrate=Math.max(p,.0001); if(reducedMotion())return;
  who.forEach((w,i)=>{ const at=winAt(i),n=done[i]||0,plant=!w.spent&&(PK_WIN[w.h.cls]||{}).plant;
   if(n<1&&at>.05){ done[i]=1; winBreath(s,w); }
   else if(n<2&&at>=PK_PLANT){ done[i]=2;
    if(plant){ footPuff(s,w.x+w.H*.2*s.facing,w.y); SFX.step(false); } else if(w.spent)winBreath(s,w); } });
  }).then(()=>{ s.celebrate=0; }); } // not in the last frame of it: the fight is still on stage there
/** A long breath let out into the cold: a little mist that drifts off before his face. */
function winBreath(s,w){ const d=s.facing,k=w.H/240; for(let i=0;i<6;i++)
 s.particles.push({k:'smoke',x:w.x+d*w.H*.1+FR(-3,3),y:w.y-w.H*.83+FR(-3,3),vx:d*FR(16,46)*k,vy:FR(-9,5),life:FR(.7,1.25),max:1.25,
  col:'206,220,236',size:FR(4,8)*k,grav:-9}); }
/** The fight is over (call it while it is still there) and the party walks on from the very places it fought in: walkIn
 *  (expedition-walk.js) takes it from here. */
function leaveFight(){ const s=scene(); s.partyOff=0; s.rankGap=0; s.explorePlateA=1; // the plates fade as they set off
 if(!PORTRAIT){ s.partyOff=Math.min(0,heroPos(0).x-partyPos(0).x); s.rankGap=L.spacing-(partyPos(0).x-partyPos(1).x); }
 s.partyOffT=s.partyOff; const z=s.sizing={h:UH(EXP.combat.heroes[0]),u:0}; // the walk may show them larger (upright phones)
 tween(450,e=>{ z.u=e; }).then(()=>{ if(s.sizing===z)s.sizing=null; }); }
/* ---- a flight ---- */
const FLEE_PACE=2.6; // a flight's speed: heights of the figure per second
const FLEE_LAG=.09; // s each rank stays longer than the one behind it: the rear runs first, the front covers it
const FLEE_CUT=.6; // a flight cut off gets this far, in heights of the figure
/** The hero's legs d px into a flight of D px; back: away from the foes. */
function fleeStep(s,u,d,D,back){ const k=UH(u)/L.sprite,A=pressOn()?/** @type {any} */(WALK_ANIM[u.hero.cls]):null;
 const f=u.flee||(u.flee={flip:back,pose:null});
 if(f.flip!==back){ f.flip=back; f.lastStep=null; } f.puff=false;
 f.pose=A&&A.run?walkPose(f,{step:A.step*k,run:{step:A.run.step*k}},{d,D,run:true},0):null;
 if(f.puff)footPuff(s,u.x,u.y,back?-1:1); }
/** The party turns its back on the foes and runs, into the dark that closes at the end (s.dark stays 1: flightEnds opens it). */
function partyFlees(){ const s=scene(),C=EXP.combat,us=C.heroes.filter(u=>!u.dead),still=reducedMotion();
 const ms=still?TUNE.ms.fleeDark:TUNE.ms.fleeRun;
 C.activeUid=null; foesReach(C); if(!still)us.forEach(u=>{ u.lunging=true; });
 return tween(ms,(_e,p)=>{ if(!EXP||EXP.combat!==C){ s.flight=s.dark=0; return; } // the player left for the title
  s.flight=Math.max(p,.0001); s.dark=still?p:clamp((p-.62)/.36,0,1); if(still)return;
  us.forEach((u,i)=>{ const t=p*ms/1000-(us.length-1-i)*FLEE_LAG; if(t<=0)return;
   const d=FLEE_PACE*UH(u)*(t<.2?t*t/.4:t-.1); u.x=u.homeX-d; fleeStep(s,u,d,1e5,true); }); }); } // .2 s to full speed
/** The flight is cut off: a few steps away, a halt, and back into line. */
function partyCutOff(){ const us=EXP.combat.heroes.filter(u=>!u.dead),s=scene(),ease=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
 if(reducedMotion())return gsleep(TUNE.ms.fleeFail);
 us.forEach(u=>{ u.lunging=true; }); let cut=false;
 return tween(TUNE.ms.fleeFail,(_e,p)=>{ const back=p<.52,at=back?ease(p/.42):1-ease((p-.56)/.44);
  if(!cut&&p>.36){ cut=true; foesReach(EXP&&EXP.combat); }
  us.forEach(u=>{ const D=UH(u)*FLEE_CUT; u.x=u.homeX-D*at; fleeStep(s,u,back?D*at:D*(1-at),D,back); });
 }).then(()=>{ us.forEach(u=>{ u.flee=null; u.lunging=false; u.x=u.homeX; }); }); }
/** The foes lurch after a party that runs. */
function foesReach(C){ if(C&&!PORTRAIT&&!reducedMotion())C.enemies.forEach(u=>{ if(!u.dead)u.recoil=-L.spacing*.3; }); }
/** Where the flight ends (call it once the fight is gone, in the dark): on the road (road) they come running to the last signpost from
 *  the side of the foes and turn round to face the way again; in a building they come back in by the door they left by. Then
 *  they get their breath back. */
async function flightEnds(road){ const s=scene(),exp=EXP; s.facing=1; s.flight=1; tween(TUNE.ms.fleeDark,e=>{ s.dark=1-e; });
 s.partyOff=road?Math.min(VW*.42,L.sprite*2.1)/(PORTRAIT?.22:1):PORTRAIT?-140:-160; s.partyOffT=s.partyOff; // .22: partyPos
 if(road){ s.run=partyRuns(); await returnWalk(); s.run=false; s.facing=1; } else await walkIn();
 s.flight=0; if(EXP!==exp)return; s.winded=true; await partyWins(TUNE.ms.fleeBreath); s.winded=false; }
