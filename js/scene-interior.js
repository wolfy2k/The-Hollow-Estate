/* The Hollow Estate · js/scene-interior.js
   Estate interior: one perspective model for every layer (night outside the windows, back wall, side walls, floor, near
   furniture, foreground), the room's door slots, and the composition of a frame. No painting is used.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is in the estate (not on the road). */
function intOn(){ return !!EXP&&!isExterior(); }
/** Room geometry. A plane at depth scale s (1 = back wall, sF = the party's ground line) has its floor at Hz+(J-Hz)*s and is
 *  spread sideways from the centre C by 1+sig*(s-1). A camera pan of P px (measured at the party's feet) moves it P*spread/spreadF.
 *  @type {any} */
let _intGeo=null;
function intGeo(){
 const top=L.stageTop; // the same in a fight and out of it: the room does not move when foes come
 const J=Math.round(PORTRAIT?EFLOOR-16:FLOOR-clamp(VH*.13,44,120));
 const key=`${VW},${VH},${top},${J},${Math.round(FLOOR)}`;
 if(_intGeo&&_intGeo.key===key)return _intGeo;
 // phone: the party stands far below the wall, so the eye is level with the ceiling; a lower eye makes the floor swell
 // towards the heroes and they look like dolls in a giant's room
 const Hz=J-(J-top)*(PORTRAIT?1:.42),sF=(FLOOR-Hz)/(J-Hz),sig=PORTRAIT?1.5:.28,C=VW/2;
 const sa=PORTRAIT?1.04:1+.25*(sF-1),sb=PORTRAIT?1.28:1+1.08*(sF-1),spr=s=>1+sig*(s-1);
 const xL=C-(C-14)/spr(sb),xR=PORTRAIT?VW-24:VW-xL;
 _intGeo={key,top,J,Hz,sF,sig,C,sa,sb,xL,xR,T:top-60,U:J-top,wf:1/spr(sF),spr,
  yAt:s=>Hz+(J-Hz)*s,sAt:y=>(y-Hz)/(J-Hz)};
 return _intGeo; }
/** Camera pan right now: set by the walk between rooms, else the small step toward a resting place. */
function intPan(s){ return s.transit?s.transit.pan||0:-(s.doorOff||0); }
/** x-scale and shift that carry a side wall with the pan (side -1 left, 1 right). */
function intSideMap(G2,P,side){ const d=side<0?G2.C-G2.xL:G2.C-G2.xR; return{a:1+P*G2.wf/d,b:-P*G2.wf*G2.C/d}; }
/** Where a room object stands (centre x, without pan). */
function roomObjX(type){ if(intOn()&&summitOn())return VW*(PORTRAIT?.80:.86); // on the ridge: clear of the trail sign
 // upright, the key rack of a prison leaves the last cell in view
 if(type==='boss')return VW*(PORTRAIT&&!(prisonOn()&&bossDeadEnd())?.5:.8);
 return PORTRAIT?VW*(intOn()?.36:.5):VW*.765; } // indoors on a phone: left, the doors ahead stand beside it
/** Does the way end in the last room? (Else the doors ahead need the place beside its object.) */
function bossDeadEnd(){ const M=EXP.map,r=M.rooms.find(q=>q.type==='boss'); return !!r&&M.adj[r.id].length<2; }
/** How far an object on the upper ground line moves with the pan. */
function intObjOff(P){ const g=intGeo(); return -P*g.spr(g.sAt(L.objFloor))*g.wf; }

/* ---- which room is on stage, and its way back ---- */
/** The room behind the party in `roomId`: the one it was entered from on the way in, or null (the front door / unknown). */
function intBackId(roomId,from){ const p=from==null?EXP.prevRoom:from;
 return EXP.map.adj[roomId].includes(p)?p:null; }
/** The room behind the party once it has walked from its room to `to`: this one; if that is the way back, the one `to` was itself
 *  entered from, so the way back always leads on to the entrance. */
function intBackAfter(to){ const M=EXP.map,from=EXP.room; if(to!==intBackId(from))return from;
 const p=M.rooms[to].parent; return p!=null&&p!==from&&M.adj[to].includes(p)?p:null; }
function intStage(s){ const tr=s.transit;
 if(!tr)return{room:EXP.room,back:intBackId(EXP.room)};
 return tr.arrived?{room:tr.to,back:intBackAfter(tr.to)}:{room:tr.from,back:intBackId(tr.from)}; }
function intHasObj(r){ return r.type==='curio'||r.type==='treasure'||r.type==='rest'; }
/** Door slots of a room: `back` in the left wall behind the party, the others ahead (back wall, the last one in the right wall
 *  where there is room for it). x/w/h describe doors of the back wall, at rest. */
const _intSlots=new Map();
function intDoors(roomId,back){ const g=intGeo(),key=`${roomId}|${back}|${g.key}`,hit=_intSlots.get(key);
 if(hit&&hit.map===EXP.map)return hit.list;
 const rooms=EXP.map.rooms,cur=rooms[roomId]; /** @type {any[]} */ const out=[];
 const fwd=EXP.map.adj[roomId].filter(id=>id!==back).sort((a,b)=>rooms[a].y-rooms[b].y||rooms[a].x-rooms[b].x);
 const front=cur.type==='entrance'&&back==null;
 if(back!=null||front)out.push({id:back,kind:'back',front,w:0,h:0});
 if(cur.type==='entrance'&&!front)fwd.push(null); // back in the hall: the front door lies ahead now (scenery, not an exit)
 const side=!PORTRAIT&&fwd.length>=2,right=side?fwd.pop():null;
 intWallSlots(g,cur,fwd).forEach(d=>out.push(d));
 if(side)out.push({id:right,kind:'right',front:right==null,w:0,h:0});
 const h=Math.round(intDoorH(g));
 out.forEach(d=>{ if(d.kind!=='wall'){ d.w=Math.round(h*.5); d.h=h; } });
 if(_intSlots.size>40)_intSlots.clear();
 _intSlots.set(key,{map:EXP.map,list:out}); return out; }
/** Door height: a head taller than a figure on that row (phones: the party as it walks, in a fight too), never a gate. */
function intDoorH(g){ return PORTRAIT?clamp(L.walk*.95,74,g.U*.7):clamp(g.U*.64,88,330); }
/** Doors of the back wall: spread over the free zones, clear of the room's object. */
function intWallSlots(g,cur,ids){ const n=ids.length; if(!n)return [];
 const k=clamp(L.walk/272,.52,1.18),ox=roomObjX(cur.type),obj=intHasObj(cur)||cur.type==='boss';
 const z0=PORTRAIT?g.xL+10:VW*.515,z1=g.xR-(PORTRAIT?4:16),ideal=PORTRAIT?intDoorH(g)*.46:clamp(VW*.1,66,160);
 let zones=[[z0,z1]];
 const half=-(FOOT_ROOM[roomPropKind(cur)]||-74); // how far the object itself reaches: no door behind it
 if(obj)zones=PORTRAIT?[[Math.max(ox+74*k,Math.min(ox+half*k+3,z1-n*54)),z1]]:[[z0,ox-104*k],[ox+104*k,z1]].filter(z=>z[1]-z[0]>ideal*.7);
 if(!zones.length)zones=[[z0,z1]];
 const size=z=>z[1]-z[0],counts=zones.map(()=>0);
 for(let i=0;i<n;i++){ let b=0; zones.forEach((z,j)=>{ if(size(z)/(counts[j]+1)>size(zones[b])/(counts[b]+1))b=j; }); counts[b]++; }
 const step=Math.min(...zones.map((z,j)=>counts[j]?size(z)/counts[j]:1e9));
 const w=Math.round(clamp(step-(PORTRAIT?14:34),40,ideal)),list=[]; let i=0;
 zones.forEach((z,j)=>{ for(let q=0;q<counts[j];q++)list.push({front:ids[i]==null,id:ids[i++],kind:'wall',w,step,
  x:Math.round(z[0]+size(z)*(q+.5)/counts[j]),h:Math.round(Math.min(intDoorH(g),w*2.6))}); });
 return list; }
/** Screen centre, ground line and figure scale of a door (d from intDoors) at pan P: where a hero walks through it. */
function intDoorAt(d,P){ const g=intGeo();
 if(d.kind==='wall')return{x:d.x-P*g.wf,y:g.J+3,sc:g.spr(1)*.82};
 const side=d.kind==='back'?-1:1,s=(g.sa+g.sb)/2,m=intSideMap(g,P,side);
 const x=g.C+((side<0?g.xL:g.xR)-g.C)*g.spr(s);
 return{x:x*m.a+m.b,y:g.yAt(s),sc:.94}; }

/* ---- the look of a room: intLook / INT_ROOMS in scene-interior-rooms.js ---- */
function intSeed(roomId){ return ((EXP.lookSeed||0)*31+roomId*7+3)%997; }

/* ---- one frame ---- */
/** The room without what moves in it. While the party stands, all of it is one still, and a second one holds only what stands
 *  in front of the moving things (furniture; in the mine also the side walls and doors, over the water). */
function drawInteriorBG(ctx,t,dt){ if(summitOn())return drawSummitLand(ctx,t,dt); const s=scene(),g=intGeo(),P=intPan(s),st=intStage(s);
 const art=intRoomArt(st.room,st.back),doors=intDoorsNow(s,g,P,st),dk=doors.map(o=>[o.d.id,o.open.toFixed(2)].join(':')).join();
 const wet=!!(art.pool||art.wheel),my=bgBleed(s).y,near=q=>q.drawImage(art.near.c,art.near.x-P*art.near.f,art.near.y,art.near.w,art.near.h);
 const front=q=>{ if(wet)intSides(q,g,P,art,doors); near(q); };
 const B=bgLayers(ctx,'room',[g.key,L.walk,EXP.room,st.room,st.back,art.look,art.seed,art.kit,P.toFixed(2),dk].join('|'),.36);
 if(B.rest){ const all=q=>{ intBack(q,g,P,art); intFloor(q,g,P,art); intSides(q,g,P,art,doors); near(q); intLight(q,g,P,art); };
  B.layer('all',-my,VH+my*2,all); drawFreedCell(ctx,g,P,art); intWindowSnow(ctx,t,g,P,art);
  if(wet){ mineWheel(ctx,t,g,P,art); mineLive(ctx,t,g,P,art); }
  intDoorsGlow(ctx,t,doors,(x,y)=>B.dim(x)*bgFloorDim(y)); intFlames(ctx,t,g,P,art,B.dim);
  const top=wet?-my:art.near.y,h=wet?VH+my*2:art.near.h; B.layer('front',top,h,q=>stillMask(q,all,front)); }
 else{ intBack(ctx,g,P,art); intWindowSnow(ctx,t,g,P,art); mineWheel(ctx,t,g,P,art); intFloor(ctx,g,P,art);
  if(art.pool)mineLive(ctx,t,g,P,art);
  intSides(ctx,g,P,art,doors); drawFreedCell(ctx,g,P,art);
  intDoorsGlow(ctx,t,doors); intFlames(ctx,t,g,P,art,()=>1); near(ctx); intLight(ctx,g,P,art); }
 B.veil(); intMotes(s,dt);
}
/** Night outside the windows, the back wall. */
function intBack(ctx,g,P,art){ ctx.fillStyle='#07090e'; ctx.fillRect(-VW,-240,VW*3,VH+480);
 if(art.wins.length){ const O=intOutsideArt(g);
  for(const w of art.wins)ctx.drawImage(O,clamp(w.x*.9-P*.06+20,0,O.width-w.w),w.y-g.T,w.w,w.h,w.x-P*g.wf,w.y,w.w,w.h); }
 ctx.drawImage(art.wall,g.xL-P*g.wf,g.T,g.xR-g.xL,g.J-g.T+2); }
function intFloor(ctx,g,P,art){ const c=-P*g.wf*g.sig/(g.J-g.Hz),e=-P*g.wf*(1-g.sig-g.sig*g.Hz/(g.J-g.Hz)),F=art.floor;
 ctx.save(); ctx.transform(1,0,c,1,e,0); ctx.drawImage(F.c,F.x,F.y,F.w,F.h); ctx.restore(); }
/** Side walls and all doorways. */
function intSides(ctx,g,P,art,doors){ for(const side of [-1,1]){ const W=side<0?art.left:art.right,m=intSideMap(g,P,side);
  ctx.drawImage(W.c,W.x*m.a+m.b,W.y,W.w*m.a,W.h); }
 for(const o of doors)intDoorDraw(ctx,g,o,P); }
/** Light that lies still: the moon through the windows, the pools under both formation lines. */
function intLight(ctx,g,P,art){ intMoonlight(ctx,g,P,art); bgFloorLight(ctx); }
/** Snow falling behind the windows. */
function intWindowSnow(ctx,t,g,P,art){ const rm=reducedMotion(); ctx.fillStyle='rgba(232,242,255,.8)';
 for(const w of art.wins){ const x=w.x-P*g.wf;
  for(let i=0;i<14;i++){ const v=18+extHash(i*3.1)*26,fy2=extWrap(extHash(i*7.7+w.x)*w.h+(rm?0:t*v),w.h);
   const fx2=extWrap(extHash(i*5.3+w.x)*w.w+(rm?0:Math.sin(t*.7+i)*6-t*5)-P*.2,w.w);
   ctx.fillRect(x+fx2,w.y+fy2,1.2+extHash(i)*1.3,1.2+extHash(i)*1.3); } }
}
/** Moonbeams from the windows to the floor: feathered, additive. */
function intMoonlight(ctx,g,P,art){ ctx.save(); ctx.globalCompositeOperation='screen';
 for(const w of art.wins){ const x=w.x+w.w/2-P*g.wf,y=w.y+w.h*.55,y2=g.J+(FLOOR-g.J)*.45,x2=x+w.w*.7-P*(1-g.wf)*.45,len=y2-y;
  for(let i=0;i<5;i++){ const hw=w.w*(.16+.11*i),lg=ctx.createLinearGradient(0,y,0,y2); // five nested slivers: no hard edge
   lg.addColorStop(0,'rgba(150,190,235,0)'); lg.addColorStop(.3,'rgba(150,190,235,.034)'); lg.addColorStop(1,'rgba(150,190,235,.008)');
   ctx.fillStyle=lg; ctx.beginPath(); ctx.moveTo(x-hw*.8,y); ctx.lineTo(x+hw*.8,y); ctx.lineTo(x2+hw*1.15,y+len);
   ctx.lineTo(x2-hw*1.15,y+len);
   ctx.closePath(); ctx.fill(); }
  ctx.save(); ctx.translate(x2,y2); ctx.scale(1,.2); const pg=ctx.createRadialGradient(0,0,4,0,0,w.w*.95);
  pg.addColorStop(0,'rgba(160,200,245,.26)'); pg.addColorStop(1,'rgba(160,200,245,0)'); ctx.fillStyle=pg;
  ctx.beginPath(); ctx.arc(0,0,w.w*.95,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }
const RAMP_SCONCE='0:255,184,96:1 .35:255,144,60:.323 1:255,120,40:0';
/** Candle flames of the wall sconces: a small live flame in a warm pool on the wall. */
function intFlames(ctx,t,g,P,art,dim){ const rm=reducedMotion(); ctx.save(); ctx.globalCompositeOperation='screen';
 const inked=INK_ON&&!!inkPic('fire');
 art.flames.forEach((f,i)=>{ if(inked&&f.hearth&&!f.hearth.w)return;
  const x=f.x-P*(f.pf||g.wf),y=f.y,k=f.k,fl=rm?1:.9+.1*Math.sin(t*7+i*2.4)*Math.sin(t*3.1+i);
  const R0=(f.r||150)*k*fl; ctx.globalAlpha=dim(x,y); softGlow(ctx,RAMP_SCONCE,x,y,R0,R0,.62);
  if(inked&&f.hearth){ ctx.globalCompositeOperation='source-over'; inkFire(ctx,t+i,x,f.hearth.y,f.hearth.w,f.hearth.w*.9*(.94+.06*fl),rm);
   ctx.globalCompositeOperation='screen'; sceneLight(x,y,60*k,60*k,.7); return; }
  ctx.fillStyle='rgba(255,214,130,.95)'; ctx.beginPath(); ctx.moveTo(x-2.6*k,y+4*k);
  ctx.quadraticCurveTo(x-3*k,y-2*k,x+(rm?0:Math.sin(t*5+i)*1.2),y-9*k*fl); ctx.quadraticCurveTo(x+3*k,y-2*k,x+2.6*k,y+4*k); ctx.fill();
  sceneLight(x,y,60*k,60*k,.7); });
 ctx.restore(); }
/** Dust in the lantern light (indoors there is no snowfall). */
function intMotes(s,dt){ if(reducedMotion()||fxRandom()>.09*dt*60||s.particles.length>300||(s.frameMs||16)>26)return;
 s.particles.push({x:FR(0,VW),y:FR(L.stageTop+40,FLOOR),vx:FR(-7,5),vy:FR(2,9),life:FR(3,6),max:6,
  col:'226,214,190',size:FR(.6,1.5),grav:0,snow:true}); }

/** The room's object and the signs over the doors (the doors themselves are drawn with the walls). */
function intProps(ctx,t,s){ if(summitOn())return summitProps(ctx,t,s); if(s.transit){ s.objectRect=null; s.objFoot=null; }
 drawRoomObject(ctx,t,intStage(s).room,intObjOff(intPan(s)),!s.transit); drawRoomBlock(ctx,t,s); intDoorSigns(ctx); }

/* ---- in front of the heroes ---- */
/** Pillars and hanging drapery nearest the camera, and the dark of the doorway while the party passes through it. */
function drawInteriorFront(ctx){ const s=scene(),g=intGeo(),P=intPan(s),tr=s.transit,F=intFrontArt(g);
 const f=1.55,w=F.w;
 ctx.drawImage(F.c,-w*1.1-P*f,F.y,w,F.h);
 ctx.save(); ctx.translate(VW+w*1.1-P*f,0); ctx.scale(-1,1); ctx.drawImage(F.c,0,F.y,w,F.h); ctx.restore();
 if(tr&&tr.dark>0){ // the light narrows onto the doorway, then lies black until the next room opens
  const d=intDoorAt(tr.arrived?tr.came:tr.door,P),cx=PORTRAIT?VW*(tr.arrived!==tr.back?.1:.9):d.x,cy2=FLOOR-L.sprite*.5;
  const R1=Math.max(VW,VH)*(1.25-1.2*tr.dark)+30,dg=ctx.createRadialGradient(cx,cy2,R1*.25,cx,cy2,R1);
  dg.addColorStop(0,`rgba(3,4,8,${clamp(tr.dark*2.6-1.6,0,1)})`); dg.addColorStop(1,`rgba(3,4,8,${Math.min(1,tr.dark*1.6)})`);
  ctx.fillStyle=dg; ctx.fillRect(-VW,-240,VW*3,VH+480); }
}
/** A hero walking through a doorway: near it he steps up to its sill, grows a little smaller and is lost in its dark.
 *  Changes pos (x, y, scale) and returns his alpha. Phones have no doorway on the party's row: they walk off the side. */
function intWalkPose(pos){ const s=scene(),tr=s.transit; if(!tr||!intOn()||PORTRAIT||summitOn())return 1;
 const o=tr.arrived?tr.came:tr.door,d=intDoorAt(o,tr.pan||0),dir=o.kind==='back'?-1:1;
 const left=(d.x-pos.x)*dir,f=clamp(1-left/(L.spacing*1.1),0,1),e=f*f*(3-2*f);
 pos.y+=(d.y-pos.y)*e; pos.scale*=1+(d.sc-1)*e;
 return clamp((left+L.spacing*.12)/(L.spacing*.34),0,1); }
