/* The Hollow Estate · js/scene-interior-summit-land.js
   The Summit is out of doors, not a room: its clearings are a side-scrolling landscape of its own
   (js/scene-interior-summit-scape.js, -ground.js) and its ways out are plates on a trail sign (the road's signpost,
   restyled). Only the picture changes: the summit's map, quests and walks stay the estate's (EXP.mode 'interior').
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is on the summit. */
function summitOn(){ return intOn()&&place().narr==='summit'; }
/** Snow blown across the clearing: a few long streaks and flakes, more of both as the storm rises. */
function summitLive(ctx,t,g,s,dt){ const k=summitWind(),rm=reducedMotion();
 if(rm)return; sumFlurry(ctx,t,k,g.top,.62,0); const n=Math.round((PORTRAIT?10:18)*k); ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<n;i++){ const sp=380+extHash(i*3.1)*420,y=g.top+extHash(i*7.3)*(VH-g.top),x=VW+200-((t*sp+extHash(i*5.9)*VW*2)%(VW*2+400));
  const l=40+extHash(i*2.2)*90*k; ctx.strokeStyle=`rgba(226,236,250,${.06+.08*k})`; ctx.lineWidth=1.1; ctx.beginPath(); ctx.moveTo(x,y);
  ctx.lineTo(x+l,y-l*.06); ctx.stroke(); }
 ctx.restore();
 if(fxRandom()<.45*k*dt*60&&s.particles.length<300&&(s.frameMs||16)<26)s.particles.push({x:VW+FR(0,40),y:FR(g.top,FLOOR+30),
  vx:FR(-260,-140)*k,vy:FR(10,50),life:FR(2,4),max:4,col:'236,244,255',size:FR(.8,2),grav:0,snow:true}); }

/** How hard it snows, .35 (still) … 1.6 (blizzard): the height and the storm, between the two on the walk from one to the other. */
function summitWind(){ const [a,b,m]=summitMix(),W=[0,2,7]; return clamp(.35+Math.max(EXP.storm||0,W[a]+(W[b]-W[a])*m)*.12,.35,1.6); }
/** The landscape now: [band, the band coming, how far it has come 0..1]. On a walk the next clearing's weather comes over the old one. */
function summitMix(){ const tr=scene().transit,B=tr&&tr.bands; if(!B||B[0]===B[1]){ const b=B?B[0]:summitBand(); return [b,b,0]; }
 let k=clamp((tr.p-.22)/.56,0,1); k=k*k*(3-2*k); if(QUAL.step>1)k=Math.round(k); // a slow phone: one picture at a time
 return k<=0?[B[0],B[0],0]:k>=1?[B[1],B[1],0]:[B[0],B[1],k]; }
/** Sky band of a clearing: clear night low down, cloud higher up, blizzard at the top and in the storm (race: by EXP.storm, `on` rooms
 *  later). A climb to the summit cross never meets the blizzard: the whole valley lies below. */
function summitBand(id=EXP.room,on=0){ const m=mission(),T=TUNE.summit;
 if(m.objective==='race'){ const n=(EXP.storm||0)+on; return n>=T.stormHard?2:n>=T.stormHard/2?1:0; }
 const r=EXP.map.rooms[id],d=(EXP.map.depth||[])[id]||0,top=Math.max(1,...(EXP.map.depth||[1]));
 return r&&r.type==='boss'?2:Math.min(m.objective==='ascent'?1:2,Math.floor(d/top*2.4)); }
/** The clearing's object and its signpost. On a walk both slide with the ground: the old ones out behind, the new ones in. */
function summitProps(ctx,t,s){ const tr=s.transit;
 if(tr){ s.objectRect=null; s.objFoot=null; s.doors=[]; const d=tr.travelled||0,D=tr.dist||1,dir=tr.dir||1;
  for(const [id,off] of [[tr.from,-dir*d],[tr.to,dir*(D-d)]])summitPlace(ctx,t,id,off,D); return; }
 drawRoomObject(ctx,t,EXP.room,0,true); drawSignpost(ctx,t,EXP.room,s.doorOff||0,doorsLive(s)); }
/** What stands in clearing `id`, off px from its place there, on a walk D long. On a wide screen the clearing behind is still in view when
 *  the next is reached: there it dissolves in the dark behind the party (or comes out of it, on the way back), never at a stroke. */
function summitPlace(ctx,t,id,off,D){ if(Math.abs(off)>VW+260)return;
 const x=extPostX(EXP.map.rooms[id])+off,a=off>=0||x-off-D<-300?1:clamp((off+D*.94)/(D*.4),0,1); if(a<=.01)return;
 ctx.save(); ctx.globalAlpha*=a; drawRoomObject(ctx,t,id,off,false); drawSignpost(ctx,t,id,off,false); ctx.restore(); }
/** Board text of a way out of a clearing (the road's own boards price fights in gold; a trail names what is known). */
function summitSignInfo(r,at=EXP.room){ let i; // at: the clearing it stands in, another than the party's on the walk to it
 const back=r.id===(at===EXP.room?intBackId(at):intBackAfter(at));
 const sight=doorSight(r); // the light decides, as for the doors and the map
 if(sight===1)i=darkKind(r);
 else if(!sight)i={ic:'?',col:'#b6d2ec',
  ...(torchBand()>0?{lbl:Tx('Unexplored'),short:Tx('Unknown')}:{lbl:Tx('Unseen in the dark'),short:Tx('Unseen')})};
 else if(r.peak)i={ic:'✝',lbl:Tx('The summit cross'),col:'#fff1bc'};
 else if(r.type==='boss')i={ic:'☠',lbl:place().bossRoom,col:'#ff8a78'};
 else if(alphaWaits(r)&&!r.cleared)i={ic:'⚑',lbl:Tx('The Alpha’s tracks'),col:'#ff9d8c'};
 else if(r.type==='curio'&&!r.cleared&&findCurio(r.curio).beacon)i={ic:'✺',lbl:Tx('Weather cross'),col:'#ffd27a'};
 else if(r.cleared||r.type==='empty'||r.type==='entrance')i={ic:'·',lbl:r.type==='entrance'?Tx('The way down'):Tx('Quiet'),col:'#c6d6e6'};
 else i={...(EXT_SIGN_META[r.type]||EXT_SIGN_META.empty)};
 if(r.type==='rest'&&i.ic==='☾')i.lbl=Tx('Shelter'); // up here a wall of stones, not the hunters' lean-to
 if(back)i={...i,back:true,lbl:`◀ ${Tx('Back')} · ${i.lbl}`};
 return i; }
const SUMMIT_TRAILS=[Tx('Pilgrim Way'),Tx('Ridge Path'),Tx('Shepherds’ Track'),Tx('Cairn Trail'),Tx('Wind Gap'),Tx('Hermit’s Path'),
  Tx('Crag Steps'),
 Tx('Old Bridle Way'),Tx('Frost Saddle'),Tx('Spruce Track'),Tx('Echo Ledge'),Tx('Weather Ridge'),Tx('Wolf Gully')];
/** A trail's name, stable per room. */
function summitTrail(r){ return SUMMIT_TRAILS[(r.id*7+3)%SUMMIT_TRAILS.length]; }
