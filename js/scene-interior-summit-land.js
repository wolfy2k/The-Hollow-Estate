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
function summitLive(ctx,t,g,s,dt){ const st=Math.max(EXP.storm||0,[0,2,7][summitBand()]),k=clamp(.35+st*.12,.35,1.6),rm=reducedMotion();
 if(rm)return; const n=Math.round((PORTRAIT?10:18)*k); ctx.save(); ctx.globalCompositeOperation='screen';
 ctx.strokeStyle=`rgba(226,236,250,${.06+.08*k})`; ctx.lineWidth=1.1; ctx.beginPath();
 for(let i=0;i<n;i++){ const sp=380+extHash(i*3.1)*420,y=g.top+extHash(i*7.3)*(VH-g.top),x=VW+200-((t*sp+extHash(i*5.9)*VW*2)%(VW*2+400));
  const l=40+extHash(i*2.2)*90*k; ctx.moveTo(x,y); ctx.lineTo(x+l,y-l*.06); }
 ctx.stroke(); ctx.restore();
 if(fxRandom()<.45*k*dt*60&&s.particles.length<300&&(s.frameMs||16)<26)s.particles.push({x:VW+FR(0,40),y:FR(g.top,FLOOR+30),
  vx:FR(-260,-140)*k,vy:FR(10,50),life:FR(2,4),max:4,col:'236,244,255',size:FR(.8,2),grav:0,snow:true}); }

/** Sky band of a clearing: dusk low down, aurora higher up, blizzard at the top and in the storm (race: by EXP.storm). */
function summitBand(room=EXP.room,storm=EXP.storm||0){ const m=mission(),T=TUNE.summit;
 if(m.objective==='race'){ const n=storm; return n>=T.stormHard?2:n>=T.stormHard/2?1:0; }
 const r=EXP.map.rooms[room],d=(EXP.map.depth||[])[room]||0,top=Math.max(1,...(EXP.map.depth||[1]));
 return r&&(r.type==='boss'||r.peak)?2:Math.min(2,Math.floor(d/top*2.4)); }
/** Paint the land of a sky band ahead of the step into it, one tile per idle moment. */
function sumWarm(band){ const horY=extHorY(); if(band===sumWarmed.band&&horY===sumWarmed.horY)return;
 sumWarmed.band=band; sumWarmed.horY=horY; const g=()=>extHorY();
 const jobs=[()=>sumFarTile(band,g()),()=>sumFoothillTile(band,g()),()=>sumForestTile(band,g()),
  ()=>sumShoulderTile(band),()=>sumHazeTile(band),()=>sumGroundTile(band,FLOOR-14)];
 if(band)jobs.push(()=>sumMistTile(band)); if(band<2)jobs.push(()=>sumGiantsTile(band,g()),()=>sumStarTile(band,g()));
 else jobs.push(()=>sumStormTile(g())); jobs.push(()=>PORTRAIT?sumGroundTile(band,EFLOOR+20):sumFrontTile(band));
 jobs.forEach((f,i)=>layAhead('sum'+i,()=>{ if(EXP&&summitOn())return f(); })); }
const sumWarmed={band:-1,horY:0}; onCanvasesLost(()=>{ sumWarmed.band=-1; });
/** The clearing's object and its signpost. On a walk both slide with the ground: the old ones out behind, the new ones in. */
function summitProps(ctx,t,s){ const tr=s.transit;
 if(tr){ s.objectRect=null; s.objFoot=null; s.doors=[]; const d=tr.travelled||0,D=tr.dist||1,dir=tr.dir||1;
  const id=tr.arrived?tr.to:tr.from,off=tr.arrived?dir*(D-d):-dir*d;
  drawRoomObject(ctx,t,id,off,false); drawSignpost(ctx,t,id,off,false); return; }
 drawRoomObject(ctx,t,EXP.room,0,true); drawSignpost(ctx,t,EXP.room,s.doorOff||0,doorsLive(s)); }
/** Board text of a way out of a clearing (the road's own boards price fights in gold; a trail names what is known). */
function summitSignInfo(r){ const back=r.id===intBackId(EXP.room),m=mission(); let i;
 const sight=doorSight(r); // the light decides, as for the doors and the map
 if(sight===1)i=darkKind(r);
 else if(!sight)i={ic:'?',col:'#b6d2ec',
  ...(torchBand()>0?{lbl:Tx('Unexplored'),short:Tx('Unknown')}:{lbl:Tx('Unseen in the dark'),short:Tx('Unseen')})};
 else if(r.peak)i={ic:'✝',lbl:Tx('The summit cross'),col:'#fff1bc'};
 else if(r.type==='boss')i={ic:'☠',lbl:place().bossRoom,col:'#ff8a78'};
 else if(r.alpha&&!r.cleared&&m.objective==='hunt')i={ic:'⚑',lbl:Tx('The Alpha’s tracks'),col:'#ff9d8c'};
 else if(r.type==='curio'&&!r.cleared&&findCurio(r.curio).beacon)i={ic:'✺',lbl:Tx('Weather cross'),col:'#ffd27a'};
 else if(r.cleared||r.type==='empty'||r.type==='entrance')i={ic:'·',lbl:r.type==='entrance'?Tx('The way down'):Tx('Quiet'),col:'#c6d6e6'};
 else i={...(EXT_SIGN_META[r.type]||EXT_SIGN_META.empty)};
 if(back)i={...i,lbl:`◀ ${Tx('Back')} · ${i.lbl}`};
 return i; }
const SUMMIT_TRAILS=[Tx('Pilgrim Way'),Tx('Ridge Path'),Tx('Shepherds’ Track'),Tx('Cairn Trail'),Tx('Wind Gap'),Tx('Hermit’s Path'),
  Tx('Crag Steps'),
 Tx('Old Bridle Way'),Tx('Frost Saddle'),Tx('Spruce Track'),Tx('Echo Ledge'),Tx('Weather Ridge'),Tx('Wolf Gully')];
/** A trail's name, stable per room. */
function summitTrail(r){ return SUMMIT_TRAILS[(r.id*7+3)%SUMMIT_TRAILS.length]; }
