/* The Hollow Estate · js/scene-errand.js
   The errand hero's POSE: where the one hero who walks up to a curio / stash is drawn, as a pure function of the
   current layout and a progress value. Nothing here stores pixels, so a resize or an orientation change can never
   leave him in a stale place. The walk itself (timing, who is picked) is expedition-errand.js.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/* Left edge of each object's solid art, in px from its ground point at scale 1 (measured from the art itself).
   The hero stands just left of this edge, feet on the object's ground line. `check` fails if a drawable kind is missing. */
/** @type {Record<string,number>} */
const FOOT_EXT={chest:-95};
/** The same of a painted find: its picture knows it. dx: how far beside the ground point it is drawn. */
const picFoot=(sheet,name,dx=0)=>dx-Math.round(ROOM_ART[sheet].at[name][4]/ROOM_ART[sheet].px*100);
for(const k in ROAD_FINDS)FOOT_EXT[k]=picFoot('road',k);
const FOOT_ROOM={chest:-95,portrait:picFoot('curios','easel'),grave:picFoot('curios','grave'),table:picFoot('curios','feast'),
 confessional:picFoot('curios','booth'),rubble:picFoot('curios','rubble'),rest:picFoot('finds','cot'),
 orecart:picFoot('minefinds','orecart'),barbara:picFoot('minefinds','barbara'),canary:picFoot('minefinds','canary'),
 winch:picFoot('minefinds','winch'),powder:picFoot('minefinds','powder'),silvervein:picFoot('minefinds','vein'),
 brazier:picFoot('minefinds','brazier'),
 beacon:picFoot('summit','beacon'),sledge:picFoot('summit','sledge'),stonecairn:picFoot('summit','cairn2'),herbs:picFoot('summit','herbs'),
 ironbox:picFoot('summit','ironbox'),echostone:-138,shrine:picFoot('summit','bozi'),
 shelterfire:picFoot('summit','windwall'),summitcross:picFoot('summit','peak'),weatherhut:-108, // its wall: he stands under the eaves
 stocks:picFoot('prison','stocks'),ledger:picFoot('prison','ledger')};
/** Drawers call this next to `s.objectRect=...`: the object's left edge and ground line, for the errand hero. */
function setObjFoot(x,y,k,edge){ scene().objFoot={x:x+edge*k,y:y+TUNE.errand.groundDy*k}; }
/** Where the object's footprint is right now; falls back to its tap rectangle, then to its nominal position. */
function errandFoot(){ const s=scene(),f=s.objFoot,r=s.objectRect,e=s.errand;
 const o=f||(r?{x:r.x+r.w*.08,y:r.y+r.h-14}:null);
 if(o){ if(e)e.foot=o; return o; }
 // the object is gone (a curio opened and removed): he stays where he stood, then walks home from there
 return(e&&e.foot)||{x:objectX()-100,y:L.objFloor}; }
/** Home slot, and the spot beside the object where hero `i` stands (feet on the object's ground line). Half widths come from
 *  the hero's real sprite (a knight with cape and shield is twice as wide as a hunter): hf in his slot, ht on the upper row. */
function errandGeom(i){ const T=TUNE.errand,pp=partyPos(i),f=errandFoot(),hero=partyHeroes()[i];
 const im=hero&&IMG[CLASSES[hero.cls].img],asp=im&&im.naturalWidth?im.naturalWidth/im.naturalHeight:.5;
 const sc=PORTRAIT?pp.scale*T.topScale:RANK_SCALE[0],hf=L.sprite*pp.scale*asp/2,ht=L.sprite*sc*asp/2;
 // beside the object, but never partly off the left of the screen (a narrow phone may then overlap a protruding pole)
 return{home:{x:pp.x,y:pp.y,sc:pp.scale},stop:{x:Math.max(ht+2,f.x-T.gap-ht),y:f.y,sc},hf,ht}; }
/** Length of the route in px (portrait: along the front row to past the right edge, on from the left edge of the upper row). */
function errandLength(i){ const g=errandGeom(i);
 return PORTRAIT?VW+Math.max(g.stop.x,g.hf+2)-g.home.x:Math.hypot(g.stop.x-g.home.x,g.stop.y-g.home.y); }
/** Draw positions of hero `i` at progress u (0 = in his slot, 1 = beside the object); dir: 1 out, -1 back, 0 standing.
 *  Portrait crosses the party row's right edge into the upper row's left edge as a portal: while he straddles the seam
 *  there are two parts (half leaving, half arriving), so he is never fully hidden and never pops. The route runs on
 *  until the front-row figure is fully out, even if the upper-row figure has already reached its spot, so at rest
 *  there is exactly one part.
 *  @returns {{parts:{x:number,y:number,sc:number,flip:boolean,front:boolean}[],moving:boolean}} */
function errandPose(i,u,dir){ const g=errandGeom(i),q=clamp(u,0,1),flip=dir<0,moving=dir!==0;
 if(!PORTRAIT){ const l=(a,b)=>a+(b-a)*q;
  return{parts:[{x:l(g.home.x,g.stop.x),y:l(g.home.y,g.stop.y),sc:l(g.home.sc,g.stop.sc),flip,front:true}],moving}; }
 const X=g.home.x+(VW+Math.max(g.stop.x,g.hf+2)-g.home.x)*q,parts=[];
 if(X-g.hf<VW)parts.push({x:X,y:g.home.y,sc:g.home.sc,flip,front:true});
 if(X-VW+g.ht>0)parts.push({x:Math.min(X-VW,g.stop.x),y:g.stop.y,sc:g.stop.sc,flip,front:false});
 return{parts,moving}; }
/** Party slot of the errand hero, or -1. */
function errandIndex(){ const e=scene().errand; return e?partyHeroes().findIndex(h=>h.id===e.id):-1; }
/** Right edge of the errand hero's stat plate while he stands at the object, so the object label can slide clear of it. */
function errandPlateRight(){ const e=scene().errand,i=errandIndex();
 if(!e||i<0||e.dir!==0)return -1e9;
 return errandMainPart(errandPose(i,e.u,e.dir)).x+clamp(L.spacing-8,56,112)/2+6; }
/** Where the errand hero's feet are right now (null when nobody is out): traps and other effects follow it. */
function errandFootNow(s){ const e=s.errand,i=errandIndex(); if(!e||i<0)return null;
 const m=errandMainPart(errandPose(i,e.u,e.dir)); return m?{x:m.x,y:m.y}:null; }
/** The part of the pose that is most on screen (floaters and the lantern follow it). */
function errandMainPart(pose){ const vis=p=>Math.min(p.x,VW-p.x);
 return pose.parts.reduce((a,b)=>vis(b)>vis(a)?b:a,pose.parts[0]); }
/** How far the approach step has gone, 0..1, from the live offsets: the signpost / doors fade with it. Derived from
 *  the offsets themselves (not a stored flag), so it can never be left stale, and from the same tuning the step uses. */
function approachRecede(s){ const T=TUNE.errand;
 if(s.errand)return 1; // a hero is out at the object: the signpost / doors step back (and take no taps, see doorsLive)
 const full=Math.abs(T.camDelta[PORTRAIT?'port':'land']*PARALLAX.far)*T.recede;
 const a=full>0?clamp(-s.doorOff/full,0,1):0,b=!PORTRAIT&&!s.flight&&s.partyOff>0?clamp(s.partyOff/T.recedeStep,0,1):0;
 return Math.max(a,b); }
/** May the doors / signpost boards take taps? Not while a hero is out at an object: leaving would strand him there. */
function doorsLive(s){ return !s.errand; }
/** Self-heal, once per frame while exploring: an errand that cannot belong to anything is dropped (the hero is simply
 *  back in his slot). Never expected; it only guarantees a stuck state ends instead of lasting. */
function errandHeal(s,dt){ const e=s.errand; if(!e)return;
 const alive=partyHeroes().some(h=>h.id===e.id);
 if(!alive||EXP.combat){ s.errand=null; return; }
 const idle=e.dir===0&&!s.busy&&!s.curioChoice; // standing at the item with nothing waiting on him
 e.stuck=idle?(e.stuck||0)+dt:0;
 if(e.stuck>1.2)s.errand=null; }
