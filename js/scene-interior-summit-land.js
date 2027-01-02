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
  if(tr.halt!==2)summitPlace(ctx,t,tr.from,-dir*d,D); if(tr.halt!==1)summitPlace(ctx,t,tr.to,dir*(D-d),D); // summitPart
  drawRoomBlock(ctx,t,s); return; }
 if(EXP.block){ s.doors=[]; s.signBox=null; s.doorLabelBottom=null; drawRoomBlock(ctx,t,s); return; } // out on the trail
 drawRoomObject(ctx,t,EXP.room,0,true); drawSignpost(ctx,t,EXP.room,s.doorOff||0,doorsLive(s));
 drawFoesAhead(ctx,t,EXP.room,s.doorOff||0); }
/** From where to where a clearing's signpost and object reach across the screen, the party at rest there: [left, right]. */
function summitReach(r){ const x=extPostX(r),obj=extPostObj(r); return [x-SUMMIT_STUB.left-4,
 obj?roomObjX(r.type)+130*clamp(L.sprite/272,.52,1.08):x+signBoardW(false)]; }
/** px of ground from clearing `a` to `b`, the same both ways. One landmark at a time, as on the road (partMin): upright, what is
 *  left behind is off the screen before the next thing shows; a wide one walks TUNE.summit.legMin (summitPlace dissolves the rest). */
function summitLeg(a,b,back){ const M=EXP.map.rooms,[lo,hi]=back?[b,a]:[a,b];
 return Math.max(TUNE.expedition.walkSteps*gaitStepPx(),PORTRAIT?summitReach(M[lo])[1]+VW-summitReach(M[hi])[0]:VW*TUNE.summit.legMin); }
/** The same for a trail with a slide across it, walked in two parts: to the slide (halt 1) and on from it (2). */
function summitPart(a,b,halt){ const M=EXP.map.rooms,half=BLOCK_ART.slide.w/2*blockScale(),x=blockX();
 const gone=halt===1?summitReach(M[a])[1]:x+half,next=halt===1?x-half:summitReach(M[b])[0];
 return Math.max(TUNE.expedition.walkSteps*gaitStepPx()*.6,PORTRAIT?gone+VW-next:Math.max(VW*TUNE.summit.legMin,halt===1?0:gone)); }
/** What stands in clearing `id`, off px from its place there, on a walk D long. On a wide screen the clearing behind is still in view when
 *  the next is reached: there it dissolves in the dark behind the party (or comes out of it, on the way back), never at a stroke. */
function summitPlace(ctx,t,id,off,D){ if(Math.abs(off)>VW+260)return;
 const a=off>=0||summitReach(EXP.map.rooms[id])[1]<D?1:clamp((off+D*.94)/(D*.4),0,1); if(a<=.01)return;
 ctx.save(); ctx.globalAlpha*=a; drawRoomObject(ctx,t,id,off,false);
 drawSignpost(ctx,t,id,off,false); drawFoesAhead(ctx,t,id,off); ctx.restore(); }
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
 if(back)i={...i,back:true,lbl:`${Tx('Back')} · ${i.lbl}`};
 return i; }
const SUMMIT_STUB={w:98,h:27,left:61,tip:14}; // the board of the way back; left: how far it reaches behind the post
/** Takes the way back out of the boards of clearing `at`: it hangs under them as a stub (summitBackBoard). null: there is none. */
function summitBackOut(kids,at){ const i=summitOn()?kids.findIndex(r=>summitSignInfo(r,at).back):-1; return i<0?null:kids.splice(i,1)[0]; }
/** The way back: a short dark plank nailed across the post under the ways on, its tip behind the party (owner, 2026-12-29). It says
    only "Back": what lies there the party has seen, the map and the spoken name (doorName) tell it. */
function summitBackBoard(ctx,r,postX,by,rec,interactive,s,lit){ const {w,h,left}=SUMMIT_STUB,x0=postX-left,y0=by-h/2;
 const hover=interactive&&s.hoverDoor===r.id,k=hover?1:lit;
 if(interactive&&doorsLive(s))s.doors.push({id:r.id,x:x0-4,y:y0-4,w:w+8,h:h+16}); // room for a thumb below, the ways on are above
 sceneLight(x0+w/2,by,w*(.62+.16*k),h*(1.1+.5*k),ctx.globalAlpha*(.62+.38*k));
 const word=rec<.85?Tx('Back'):'';
 still(ctx,`stub|${r.id}`,[hover?1:0,k.toFixed(2),word].join('|'),x0-8,y0-12,w+16,h+28,g=>paintBackBoard(g,x0,y0,hover,k,word)); }
/** Its wood drawn in code, until the picture is here. */
function codeBackBoard(ctx,x0,y0,hover,k){ const {w,h,tip}=SUMMIT_STUB,x1=x0+w,y1=y0+h;
 ctx.fillStyle='rgba(2,4,9,.6)'; signPlankPath(ctx,x0-1,y0+4,w+2,h,tip); ctx.fill();
 signPlankPath(ctx,x0,y0,w,h,tip); const pg=ctx.createLinearGradient(0,y0,0,y1);
 (hover?['#72542b','#4c3518','#281a0b']:['#4a515c','#30363f','#191d24']).forEach((c,i)=>pg.addColorStop(i/2,c));
 ctx.fillStyle=pg; ctx.fill(); ctx.strokeStyle=hover?'#ffd76a':'#05080f'; ctx.lineWidth=hover?2.4:2.1; ctx.lineJoin='round'; ctx.stroke();
 ctx.fillStyle='rgba(222,239,254,.74)'; ctx.beginPath(); ctx.moveTo(x0+4,y0+.5); // snow on its upper edge, one icicle
 ctx.quadraticCurveTo(x0+w*.35,y0-3.4,x0+w*.6,y0-.2); ctx.quadraticCurveTo(x0+w*.76,y0-2.2,x1-tip-2,y0+.5);
 ctx.lineTo(x1-tip-2,y0+2.6); ctx.lineTo(x0+4,y0+2.6); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(190,224,252,.5)'; ctx.beginPath(); ctx.moveTo(x0+w*.28,y1); ctx.lineTo(x0+w*.3,y1+6); ctx.lineTo(x0+w*.32,y1);
 ctx.closePath(); ctx.fill();
 if(k<1){ ctx.fillStyle=`rgba(3,6,13,${.5*(1-k)})`; signPlankPath(ctx,x0,y0-4,w,h+8,tip); ctx.fill(); } }
function paintBackBoard(ctx,x0,y0,hover,k,word){ const {w,h,left,tip}=SUMMIT_STUB,x1=x0+w,by=y0+h/2; ctx.save();
 ctx.translate(x0+left,by); ctx.rotate(.022); ctx.translate(-x0-left,-by);
 ctx.save(); ctx.translate(x0+x1,0); ctx.scale(-1,1); // painted pointing right like every plank, then turned
 if(signInk())inkBackBoard(ctx,x0,y0,w,h,hover,k); else codeBackBoard(ctx,x0,y0,hover,k);
 ctx.restore();
 const nails=[x0+tip+4,x1-9];
 for(const x of nails)for(const [c,y,r] of /** @type {[string,number,number][]} */([['#0a0d13',by+.6,2.8],['#76839a',by,1.8]])){
  ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,6.283); ctx.fill(); }
 if(word){ let fs=12; const max=nails[1]-nails[0]-8,cx=(nails[0]+nails[1])/2; ctx.textAlign='center';
  do ctx.font=`700 ${fs}px Cinzel,serif`; while(ctx.measureText(word).width>max&&(fs-=.5)>8);
  ctx.lineJoin='round'; ctx.lineWidth=2.6; ctx.strokeStyle='rgba(5,4,2,.85)'; ctx.strokeText(word,cx,by+4.2);
  ctx.fillStyle=hover?'#fff9e6':'#d3d8df'; ctx.fillText(word,cx,by+4.2); }
 ctx.restore(); }
const SUMMIT_TRAILS=[Tx('Pilgrim Way'),Tx('Ridge Path'),Tx('Shepherds’ Track'),Tx('Cairn Trail'),Tx('Wind Gap'),Tx('Hermit’s Path'),
  Tx('Crag Steps'),
 Tx('Old Bridle Way'),Tx('Frost Saddle'),Tx('Spruce Track'),Tx('Echo Ledge'),Tx('Weather Ridge'),Tx('Wolf Gully')];
/** A trail's name, stable per room. */
function summitTrail(r){ return SUMMIT_TRAILS[(r.id*7+3)%SUMMIT_TRAILS.length]; }
