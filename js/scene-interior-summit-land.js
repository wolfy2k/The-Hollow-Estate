/* The Hollow Estate — Ještěd · js/scene-interior-summit-land.js
   The Ještěd Summit seen like the road, not like a room: its clearings are drawn by the road's side-scrolling landscape
   (sky, the peak, ridges, forest, the snowy track: js/scene-exterior*.js) and its ways out are boards on a crossroads
   signpost. Only the picture changes: the summit's map, quests and walks stay the estate's (EXP.mode 'interior').
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is on the summit. */
function summitOn(){ return intOn()&&place().narr==='summit'; }
/** Snow blown across the clearing: a few long streaks and flakes, more of both as the storm rises. */
function summitLive(ctx,t,g,s,dt){ const st=EXP.storm||0,k=clamp(.35+st*.12,.35,1.6),rm=reducedMotion();
 if(rm)return; const n=Math.round((PORTRAIT?10:18)*k); ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<n;i++){ const sp=380+extHash(i*3.1)*420,y=g.top+extHash(i*7.3)*(VH-g.top),x=VW+200-((t*sp+extHash(i*5.9)*VW*2)%(VW*2+400));
  const l=40+extHash(i*2.2)*90*k; ctx.strokeStyle=`rgba(226,236,250,${.06+.08*k})`; ctx.lineWidth=1.1; ctx.beginPath(); ctx.moveTo(x,y);
  ctx.lineTo(x+l,y-l*.06); ctx.stroke(); }
 ctx.restore();
 if(fxRandom()<.45*k*dt*60&&s.particles.length<300&&(s.frameMs||16)<26)s.particles.push({x:VW+FR(0,40),y:FR(g.top,FLOOR+30),
  vx:FR(-260,-140)*k,vy:FR(10,50),life:FR(2,4),max:4,col:'236,244,255',size:FR(.8,2),grav:0,snow:true}); }

/** Sky band of a clearing: dusk low down, aurora higher up, blizzard at the top and in the storm (race: by EXP.storm). */
function summitBand(){ const m=mission(),T=TUNE.summit;
 if(m.objective==='race'){ const n=EXP.storm||0; return n>=T.stormHard?2:n>=T.stormHard/2?1:0; }
 const r=EXP.map.rooms[EXP.room],d=(EXP.map.depth||[])[EXP.room]||0,top=Math.max(1,...(EXP.map.depth||[1]));
 return r&&(r.type==='boss'||r.peak)?2:Math.min(2,Math.floor(d/top*2.4)); }
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),band=summitBand();
 const moon=extDrawSky(ctx,t,camX,band,horY); extDrawMountains(ctx,t,camX,band,horY); extDrawRidgesAndShafts(ctx,camX,band,horY);
 extDrawMidForest(ctx,camX,band); extDrawRoadside(ctx,s,camX); extDrawRoad(ctx,s,camX);
 extDrawFrozenStream(ctx,t,s,camX,moon,extSceneLights(s),band);
 const b=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0)); // a decision or a fight: the land steps back, still sharp
 if(b>0){ ctx.fillStyle=`rgba(6,12,22,${.28*b})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgEdgeVignette(ctx); bgSnow(s,dt); summitLive(ctx,t,{top:L.stageTop},s,dt); }
/** The clearing's object and its signpost. On a walk both slide with the ground: the old ones out behind, the new ones in. */
function summitProps(ctx,t,s){ const tr=s.transit;
 if(tr){ s.objectRect=null; s.objFoot=null; s.doors=[]; const d=tr.travelled||0,D=tr.dist||1,dir=tr.dir||1;
  const id=tr.arrived?tr.to:tr.from,off=tr.arrived?dir*(D-d):-dir*d;
  drawRoomObject(ctx,t,id,off,false); drawSignpost(ctx,t,id,off,false); return; }
 drawRoomObject(ctx,t,EXP.room,0,true); drawSignpost(ctx,t,EXP.room,s.doorOff||0,doorsLive(s)); }
/** Board text of a way out of a clearing (the road's own boards price fights in gold; a trail names what is known). */
function summitSignInfo(r){ const back=r.id===intBackId(EXP.room),m=mission(); let i;
 if(!r.visited&&!r.scouted)i={ic:'?',lbl:'Unexplored',col:'#b6d2ec'};
 else if(r.peak)i={ic:'✝',lbl:'The summit cross',col:'#fff1bc'};
 else if(r.type==='boss')i={ic:'☠',lbl:place().bossRoom,col:'#ff8a78'};
 else if(r.alpha&&!r.cleared&&m.objective==='hunt')i={ic:'⚑',lbl:'The Alpha’s tracks',col:'#ff9d8c'};
 else if(r.type==='curio'&&!r.cleared&&findCurio(r.curio).beacon)i={ic:'✺',lbl:'Weather cross',col:'#ffd27a'};
 else if(r.cleared||r.type==='empty'||r.type==='entrance')i={ic:'·',lbl:r.type==='entrance'?'The way down':'Quiet',col:'#c6d6e6'};
 else i={...(EXT_SIGN_META[r.type]||EXT_SIGN_META.empty)};
 if(back)i={...i,lbl:'◀ Back · '+i.lbl};
 return i; }
const SUMMIT_TRAILS=['Pilgrim Way','Ridge Path','Shepherds’ Track','Cairn Trail','Wind Gap','Hermit’s Path','Crag Steps',
 'Old Bridle Way','Frost Saddle','Spruce Track','Echo Ledge','Weather Ridge','Wolf Gully'];
/** A trail's name, stable per room. */
function summitTrail(r){ return SUMMIT_TRAILS[(r.id*7+3)%SUMMIT_TRAILS.length]; }
