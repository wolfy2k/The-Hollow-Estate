/* The Hollow Estate — Ještěd · js/scene-doors.js
   Canvas doors: doorway layout, frame, leaves, weathering and plaque.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function doorSpots(roomId){ if(roomId==null)roomId=EXP.room;
 const adj=EXP.map.adj[roomId],cur=EXP.map.rooms[roomId];
 return adj.map(id=>{ const r=EXP.map.rooms[id];
  return {id,left:r.x<cur.x-.35,dy:r.y-cur.y}; }); }
/* Door layout: one ordered row of exits (left-hand rooms first, then
   right-hand), spread across the full stage width and biased toward the
   side most exits lead to. The old half-width zones crammed three doors
   into ~55px each on a phone — frames merged and the name plaques were
   clamped narrower than their own text. Now every door is the same size,
   frames keep a guaranteed gap, and each plaque is measured to fit
   inside its door's width on one shared baseline above the arches.
   A curio object stands in front of the row, as furniture would. */
function doorLayout(roomId){ const spots=doorSpots(roomId);
 if(!spots.length)return [];
 const left=spots.filter(d=>d.left).sort((a,b)=>a.dy-b.dy);
 const right=spots.filter(d=>!d.left).sort((a,b)=>a.dy-b.dy);
 const ordered=[...left,...right],n=ordered.length;
 const margin=PORTRAIT?14:20;
 // portrait: the party stands below, so doors own the full width;
 // landscape: the party owns the left half, doors live right of them
 const z0=PORTRAIT?margin:VW*.52,z1=VW-margin,avail=z1-z0;
 const ideal=PORTRAIT?148:clamp(VW*.12,150,205);
 const rowW=Math.min(avail,n*ideal);
 /* A room with a live object (curio/strongroom/rest) keeps a clear gap in
    the door row where the object stands, so doors are laid out BESIDE it
    (left-hand exits left of it, right-hand ones right) instead of behind
    it. If the gap would squeeze doors too small it shrinks, then is dropped
    (phones): the old behind-the-object layout, with doors receding anyway. */
 const rm=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let slots=null;
 if(rm.type==='curio'||rm.type==='treasure'||rm.type==='rest'){ // cleared too: the spent object stays, doors never shift
  const ox=PORTRAIT?VW*.5:VW*.765,kO=clamp(L.sprite/272,.52,1.18),minOK=PORTRAIT?88:110;
  for(const f of [1,.6]){ const gw=(224*kO+16)*f,wL=ox-gw/2-z0,wR=z1-(ox+gw/2); if(wL<=0||wR<=0)continue;
   const nL=n<2?(wL>=wR?1:0):clamp(Math.round(n*wL/(wL+wR)),1,n-1),nR=n-nL;
   const sL=nL?Math.min(ideal,wL/nL):1e9,sR=nR?Math.min(ideal,wR/nR):1e9;
   if(Math.min(sL,sR)<minOK)continue;
   slots=ordered.map((d,i)=>{ const lf=i<nL,ww=lf?wL:wR,nn=lf?nL:nR,sl=lf?sL:sR,j=lf?i:i-nL;
    return {x:(lf?z0:ox+gw/2)+(ww-nn*sl)/2+sl*(j+.5),sp:sl}; });
   break; } }
 const spacing=slots?Math.min(...slots.map(q=>q.sp)):rowW/n;
 const bias=(right.length-left.length)/n;
 const rowCx=(z0+z1)/2+bias*Math.min(44,Math.max(0,avail/2-rowW/2)); // a hint of direction, never a lopsided row
 const x0=rowCx-rowW/2;
 // Clear air between frames: stone surround (+4 a side) plus a visible
 // strip of painting, so neighbouring doors read as separate doors in
 // a wall, never one continuous bank of timber. (The old spacing-16
 // width left a 4px seam and thresholds touching edge to edge.)
 const gap=clamp(spacing*(PORTRAIT?.13:.15),10,PORTRAIT?20:26);
 const w=Math.max(38,Math.min(PORTRAIT?112:148,spacing-8-gap));
 const maxH=L.doorFloor-L.stageTop-54;
 const h=clamp(Math.min(L.sprite*1.22,w*2.5),104,Math.max(104,maxH));
 return ordered.map((d,i)=>({...d,x:slots?slots[i].x:x0+spacing*(i+.5),w,h,spacing:slots?slots[i].sp:spacing,idx:i})); }
/* Doors belong to a room's wall, never to the party or the corridor.
   Standing in a room, off is doorOff (0, or shifted with the painting
   by a curio approach within the room) and alpha is 1. During
   corridor travel the caller passes the world-anchored transitOff —
   receding with the origin room on departure, approaching with the
   destination room on arrival, at wall-plane velocity locked to the
   painting — and alpha = the room painting's visibility, so the
   whole door (leaves, frame, threshold, plaque, badge, halo) scrolls
   and fades with its room and is simply not drawn once the corridor
   is established. Transit doors are not tappable. */
function drawDoors(ctx,t,roomId,off,interactive,alpha=1){ const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; }
 if(alpha<=.01)return; // corridor established: no door silhouettes at all
 const layout=doorLayout(roomId);
 // doors recede (dimmer, no plaques) while the curio moment or the map owns the stage
 const rec=interactive?clamp(s.doorRec||0,0,1):0,rmo=reducedMotion();
 if(interactive&&layout.length)s.doorLabelBottom=L.doorFloor-layout[0].h-11;
 for(const d of layout){
  const r=EXP.map.rooms[d.id],known=r.visited||r.scouted;
  const {w,h}=d,x=d.x+off,DF=L.doorFloor,y=DF-h,hover=interactive&&s.hoverDoor===d.id;
  if(x+w/2<-30||x-w/2>VW+30)continue;
  // tap target is the door plus its plaque, widened into the gap but
  // never across the midpoint to the next door, so neighbouring exits
  // can't steal each other's taps
  if(interactive&&doorsLive(s)){ const tapW=Math.min(d.spacing-4,w+22);
   s.doors.push({id:d.id,x:x-tapW/2,y:y-38,w:tapW,h:h+44}); }
  sceneLight(x,y+h*.42,w*.95,h*.9,ctx.globalAlpha*alpha);
  ctx.save();ctx.globalAlpha*=alpha*(1-.65*rec); // whole door fades with its room
  // unexplored exits glow softly (a slow pulse; still under reduced motion);
  // visited doors are plain wall with a dark edge, gold is for hover/new
  const fresh=!r.visited,gp=rmo?.5:.5+.5*Math.sin(t*2.1+d.id*1.7);
  doorHalo(ctx,x,y,w,h,hover,fresh,gp);
  const rim=Math.round(clamp(Math.min(w*.1,(d.spacing-w)/2-3),5,13));
  const art=doorArt(w,h,d.id,rim); // baked stone, timber and iron (static)
  ctx.drawImage(art.c,x-art.ox,y-art.oy,art.c.width/DOOR_ART_S,art.c.height/DOOR_ART_S);
  doorLive(ctx,t,d,x,y,w,h,DF,hover,fresh,gp,rim);
  doorPlaque(ctx,r,known,x,y,w,hover,rec);
  if(hover&&rec<.5){ctx.fillStyle='#ffd76a';ctx.font='900 20px Cinzel,serif';
   // direction arrow sits in the gap between frames, not on the next door
   const ao=Math.min(w/2+16,Math.max(w/2+7,d.spacing/2-1));
   ctx.fillText(d.left?'◀':'▶',x+(d.left?-ao:ao),DF-h*.45+Math.sin(t*3.4)*3);}
  ctx.restore(); }
}
/* Pointed (lancet) arch: straight jambs to the springing line, two curves meeting at the apex.
   Appends to the current path unless `fresh`. */
function doorArch(ctx,x,hw,top,DF,fresh=true){ const sp=top+hw*1.08;
 if(fresh)ctx.beginPath();
 ctx.moveTo(x-hw,DF);ctx.lineTo(x-hw,sp);
 ctx.bezierCurveTo(x-hw,sp-hw*.58,x-hw*.4,top+hw*.12,x,top);
 ctx.bezierCurveTo(x+hw*.4,top+hw*.12,x+hw,sp-hw*.58,x+hw,sp);
 ctx.lineTo(x+hw,DF);ctx.closePath(); }
const DOOR_ART=new Map(),DOOR_ART_S=1.5;
function doorHash(n){ const v=Math.sin(n*91.7+17.3)*43758.5453; return v-Math.floor(v); }
/* Baked door: everything that never changes per frame, at 1.5x for crisp edges. LRU of 24. */
function doorArt(w,h,id,R){ const seed=id%6,key=Math.round(w)+'x'+Math.round(h)+':'+seed+':'+R;
 let a=DOOR_ART.get(key);
 if(a){ DOOR_ART.delete(key); DOOR_ART.set(key,a); return a; }
 const P=R+12,T=R*1.15+18,S=DOOR_ART_S,c=document.createElement('canvas');
 c.width=Math.ceil((w+P*2)*S); c.height=Math.ceil((h+T+16)*S);
 const g=c.getContext('2d'); g.scale(S,S);
 const x=P+w/2,y=T,DF=T+h;
 doorStones(g,x,y,w,h,DF,seed,R);
 doorPlanks(g,x,y,w,h,DF,seed);
 doorIron(g,x,y,w,h,DF,seed);
 doorShade(g,x,y,w,h,DF);
 doorSillArt(g,x,w,DF,seed,R);
 a={c,ox:P+w/2,oy:T}; DOOR_ART.set(key,a);
 if(DOOR_ART.size>24)DOOR_ART.delete(DOOR_ART.keys().next().value);
 return a; }
/* Warm halo behind an exit so it stays sharp against the blurred backdrop. */
function doorHalo(ctx,x,y,w,h,hover,fresh,gp){
  ctx.save();ctx.globalCompositeOperation='screen';
  const dg=ctx.createRadialGradient(x,y+h*.45,8,x,y+h*.45,Math.max(w,h)*.62);
  dg.addColorStop(0,`rgba(255,186,96,${hover?.30:fresh?.13+.08*gp:.10})`);dg.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=dg;ctx.beginPath();ctx.arc(x,y+h*.45,Math.max(w,h)*.62,0,6.283);ctx.fill();ctx.restore();
}
/* Stone surround: dressed blocks (voussoirs round the arch, quoins down the jambs), mortar, chips, snow on the crown. */
function doorStones(g,x,y,w,h,DF,seed,R){ const hw=w/2,top=y-R*1.15,sp=y+hw*1.08;
 g.save(); // recess shadow pressing the frame into the painted wall
 doorArch(g,x,hw+R+5,top-5,DF+2); g.fillStyle='rgba(2,4,8,.34)'; g.fill();
 doorArch(g,x,hw+R+2,top-2,DF+1); g.fillStyle='rgba(2,4,8,.42)'; g.fill();
 doorArch(g,x,hw+R,top,DF); doorArch(g,x,hw,y,DF,false); g.clip('evenodd');
 const sg=g.createLinearGradient(x-hw-R,0,x+hw+R,0);
 sg.addColorStop(0,'#2b323f'); sg.addColorStop(.3,'#4a5366'); sg.addColorStop(.7,'#3a4253'); sg.addColorStop(1,'#1f2530');
 g.fillStyle=sg; g.fillRect(x-hw-R,top,w+R*2,DF-top);
 g.strokeStyle='rgba(6,8,12,.9)'; g.lineWidth=1.6;
 // jamb quoins: alternating block heights, each block its own tone
 let k=0;
 for(let by=DF;by>sp-4;k++){ const bh=14+((seed*5+k*7)%3)*5,ty=Math.max(sp-4,by-bh);
  for(const side of [-1,1]){ const v=doorHash(seed*13+k*3+side)-.5,bx=side<0?x-hw-R:x+hw;
   g.fillStyle=v>0?`rgba(190,205,225,${v*.34})`:`rgba(0,0,0,${-v*.6})`; g.fillRect(bx,ty,R,by-ty);
   g.fillStyle='rgba(205,215,232,.14)'; g.fillRect(bx,ty+1.2,R,1);
   g.beginPath(); g.moveTo(bx,ty); g.lineTo(bx+R,ty); g.stroke(); }
  by=ty; }
 // voussoirs: wedges radiating from a centre below the springing line
 const cy=sp+hw*.35,n=7+(w>90?2:0);
 for(let i=0;i<=n;i++){ const a=Math.PI*(.06+.88*i/n),ca=Math.cos(a),sa=Math.sin(a),L2=hw*3;
  const a2=Math.PI*(.06+.88*(i+1)/n),v=doorHash(seed*7+i)-.5;
  if(i<n){ g.fillStyle=v>0?`rgba(190,205,225,${v*.34})`:`rgba(0,0,0,${-v*.6})`; g.beginPath(); g.moveTo(x,cy);
   g.lineTo(x-ca*L2,cy-sa*L2); g.lineTo(x-Math.cos(a2)*L2,cy-Math.sin(a2)*L2); g.closePath(); g.fill(); }
  g.beginPath(); g.moveTo(x-ca*hw*.6,cy-sa*hw*.6); g.lineTo(x-ca*L2,cy-sa*L2); g.stroke(); }
 g.beginPath(); g.moveTo(x-hw-R,sp); g.lineTo(x-hw,sp); g.moveTo(x+hw,sp); g.lineTo(x+hw+R,sp); g.stroke();
 doorStoneWear(g,x,y,w,h,DF,seed,top,sp,R);
 g.restore();
 doorArch(g,x,hw+R,top,DF); g.strokeStyle='rgba(6,8,12,.92)'; g.lineWidth=2; g.stroke();
 doorArch(g,x,hw+.5,y,DF); g.strokeStyle='rgba(4,6,10,.85)'; g.lineWidth=2.2; g.stroke();
 doorKeystone(g,x,top,hw,R);
}
/* Chips, hairline cracks and the lantern-lit bevel on the stone ring (drawn inside its clip). */
function doorStoneWear(g,x,y,w,h,DF,seed,top,sp,R){ const hw=w/2;
 g.strokeStyle='rgba(6,8,12,.55)'; g.lineWidth=.9;
 for(let i=0;i<7;i++){ const side=i%2?1:-1,cy0=sp+(DF-sp)*doorHash(seed*31+i),cx0=x+side*(hw+R*doorHash(seed*17+i));
  g.beginPath(); g.moveTo(cx0,cy0); g.lineTo(cx0+side*3,cy0+4); g.lineTo(cx0+side*1.5,cy0+8); g.stroke(); }
 // bevel: a pale edge where the stone turns into the opening (lantern side brighter)
 doorArch(g,x,hw+2,y-2,DF); g.strokeStyle='rgba(205,215,232,.16)'; g.lineWidth=1.6; g.stroke();
 const lg=g.createLinearGradient(x-hw-R,0,x-hw+4,0);
 lg.addColorStop(0,'rgba(255,200,130,0)'); lg.addColorStop(1,'rgba(255,200,130,.16)');
 g.fillStyle=lg; g.fillRect(x-hw-R,sp,R+4,DF-sp);
 // snow settled on the upper curve of the ring, thickest at the crown
 g.lineCap='round';
 for(const [lw,col] of [[R*.9,'rgba(150,172,196,.4)'],[R*.6,'rgba(226,238,250,.72)'],[R*.22,'rgba(255,255,255,.6)']]){
  g.strokeStyle=col; g.lineWidth=lw; g.beginPath();
  const hr=hw+R-1.5,t0=top+1.2,s0=t0+hr*1.08;
  g.moveTo(x-hr*.86,s0-hr*.5); g.bezierCurveTo(x-hr*.66,t0+hr*.32,x-hr*.4,t0+hr*.12,x,t0);
  g.bezierCurveTo(x+hr*.4,t0+hr*.12,x+hr*.62,t0+hr*.3,x+hr*.8,s0-hr*.55); g.stroke(); }
}
/* Keystone proud at the apex with a cap of snow. */
function doorKeystone(g,x,top,hw,R){ const kw=Math.max(10,hw*.3);
 g.fillStyle='#525d72'; g.strokeStyle='rgba(6,8,12,.9)'; g.lineWidth=1.4;
 g.beginPath(); g.moveTo(x-kw/2,top-5); g.lineTo(x+kw/2,top-5); g.lineTo(x+kw*.3,top+R+7);
 g.lineTo(x-kw*.3,top+R+7); g.closePath(); g.fill(); g.stroke();
 g.fillStyle='rgba(0,0,0,.28)'; g.fillRect(x+kw*.05,top-4,kw*.4,R+10);
 g.fillStyle='rgba(232,242,252,.85)'; g.beginPath(); g.moveTo(x-kw/2-1.5,top-4.5);
 g.quadraticCurveTo(x,top-10,x+kw/2+1.5,top-4.5); g.quadraticCurveTo(x,top-2.5,x-kw/2-1.5,top-4.5); g.fill();
}
const DOOR_WOOD=['#3f2b1a','#352517','#47321e','#2e2014','#3c2916'];
/* Twin leaves of weathered planks: per-board tone, wavy grain, knots, seams, rot at the foot. */
function doorPlanks(g,x,y,w,h,DF,seed){ const hw=w/2;
 g.save(); doorArch(g,x,hw,y,DF); g.clip();
 g.fillStyle='#120c07'; g.fillRect(x-hw,y,w,h);
 const per=w>96?4:3,pw=(hw-1.5)/per;
 for(let side=0;side<2;side++) for(let i=0;i<per;i++){
  const n=seed*11+side*5+i,px=side?x+1.5+i*pw:x-hw+i*pw;
  g.fillStyle=DOOR_WOOD[(n*3)%DOOR_WOOD.length]; g.fillRect(px+.6,y,pw-1.2,h);
  doorGrain(g,px+.6,y,pw-1.2,h,n);
  g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(px+pw-1.1,y,1.4,h); // seam
  g.fillStyle='rgba(214,170,120,.10)'; g.fillRect(px+.6,y,1,h); }   // lit board edge
 const vg=g.createLinearGradient(0,y,0,DF); // damp, darker timber at the foot; shadow at the crown
 vg.addColorStop(0,'rgba(4,3,2,.55)'); vg.addColorStop(.25,'rgba(4,3,2,.08)');
 vg.addColorStop(.78,'rgba(4,3,2,.12)'); vg.addColorStop(1,'rgba(4,3,2,.6)');
 g.fillStyle=vg; g.fillRect(x-hw,y,w,h);
 const fr=g.createLinearGradient(0,DF-h*.3,0,DF); // hoarfrost creeping up the boards
 fr.addColorStop(0,'rgba(200,225,248,0)'); fr.addColorStop(1,'rgba(200,225,248,.26)');
 g.fillStyle=fr; g.fillRect(x-hw,DF-h*.3,w,h*.3);
 g.fillStyle='#050302'; g.fillRect(x-1.6,y,3.2,h); // the gap between the leaves
 g.restore();
}
/* Grain lines and an occasional knot on one board. */
function doorGrain(g,px,y,pw,h,n){
 g.lineWidth=.8;
 for(let j=0;j<4;j++){ const gx=px+pw*(.15+.23*j)+(doorHash(n*7+j)-.5)*2,wob=1+doorHash(n*3+j)*1.6;
  g.strokeStyle=j%2?'rgba(18,10,4,.42)':'rgba(205,160,110,.10)';
  g.beginPath(); g.moveTo(gx,y);
  for(let k=1;k<=6;k++)g.lineTo(gx+Math.sin(k*1.9+n+j)*wob,y+h*k/6);
  g.stroke(); }
 for(let j=0;j<14;j++){ const sx=px+pw*doorHash(n*41+j),sy=y+h*doorHash(n*43+j),sl=8+30*doorHash(n*47+j);
  g.fillStyle=`rgba(10,6,2,${.12+.22*doorHash(n*53+j)})`; g.fillRect(sx,sy,.9+doorHash(n*59+j)*1.2,sl); }
 if(doorHash(n*19)>.45){ const ky=y+h*(.3+doorHash(n*23)*.5),kx=px+pw*(.3+doorHash(n*29)*.4);
  g.fillStyle='rgba(14,8,3,.55)'; g.beginPath(); g.ellipse(kx,ky,2.2,3.6,0,0,6.283); g.fill();
  g.strokeStyle='rgba(18,10,4,.4)'; g.lineWidth=.8;
  g.beginPath(); g.ellipse(kx,ky,3.8,6.5,0,0,6.283); g.stroke(); }
}
/* Wrought iron: tapered strap hinges ending in a spear-head, nail studs, ring pulls on quatrefoil plates. */
function doorIron(g,x,y,w,h,DF,seed){ const hw=w/2;
 g.save(); doorArch(g,x,hw,y,DF); g.clip();
 for(const side of [-1,1]) for(const fy of [.3,.74]){ const by=y+h*fy,ex=x-side*hw,len=hw*.84,tip=x-side*(hw-len);
  g.fillStyle='#14171d'; g.beginPath(); g.moveTo(ex,by-4.5); g.lineTo(tip+side*6,by-2.2);
  g.lineTo(tip,by); g.lineTo(tip+side*6,by+2.2); g.lineTo(ex,by+4.5); g.closePath(); g.fill();
  g.fillStyle='rgba(170,182,204,.22)'; g.fillRect(Math.min(ex,tip+side*6),by-4.2,Math.abs(tip+side*6-ex),1);
  for(let i=0;i<4;i++)doorStud(g,ex-side*(5+i*len*.24),by);
  g.fillStyle='rgba(120,52,24,.22)'; g.beginPath(); g.ellipse(ex-side*len*.5,by+6,3,4.5,0,0,6.283); g.fill(); } // rust weep
 for(let i=0;i<5;i++)for(const side of [-1,1])doorStud(g,x+side*(5+((i+seed)%2)*3),y+h*(.42+i*.06));
 for(const side of [-1,1]){ const rx=x+side*10,ry=y+h*.55;
  g.fillStyle='#1a1d24'; g.beginPath();
  for(let q=0;q<4;q++)g.arc(rx+Math.cos(q*1.571)*3,ry+Math.sin(q*1.571)*3,3.6,0,6.283); g.fill();
  doorStud(g,rx,ry);
  g.strokeStyle='#0b0d11'; g.lineWidth=3.2; g.beginPath(); g.arc(rx,ry+6.5,5.6,0,6.283); g.stroke();
  g.strokeStyle='#6d6c66'; g.lineWidth=1.6; g.beginPath(); g.arc(rx,ry+6.5,5.6,0,6.283); g.stroke();
  g.strokeStyle='rgba(235,230,215,.45)'; g.lineWidth=1; g.beginPath(); g.arc(rx,ry+6.5,5.6,3.6,4.8); g.stroke(); }
 g.restore();
}
function doorStud(g,sx,sy){
 g.fillStyle='#0c0e12'; g.beginPath(); g.arc(sx,sy,1.9,0,6.283); g.fill();
 g.fillStyle='rgba(200,205,215,.4)'; g.beginPath(); g.arc(sx-.6,sy-.6,.8,0,6.283); g.fill(); }
/* Lintel and jamb shadow cast by the stone onto the timber, plus a vertical grade into the wall. */
function doorShade(g,x,y,w,h,DF){ const hw=w/2;
 g.save(); doorArch(g,x,hw,y,DF); g.clip();
 const top=g.createLinearGradient(0,y,0,y+hw*1.3);
 top.addColorStop(0,'rgba(2,3,6,.75)'); top.addColorStop(1,'rgba(2,3,6,0)');
 g.fillStyle=top; g.fillRect(x-hw,y,w,hw*1.3);
 for(const side of [-1,1]){ const sx=x+side*hw,sg=g.createLinearGradient(sx,0,sx-side*12,0);
  sg.addColorStop(0,'rgba(2,3,6,.6)'); sg.addColorStop(1,'rgba(2,3,6,0)');
  g.fillStyle=sg; g.fillRect(Math.min(sx,sx-side*12),y,12,h); }
 g.restore();
}
/* Worn threshold step with a contact shadow and rime at the corners. */
function doorSillArt(g,x,w,DF,seed,R){ const sx=x-w/2-R-2,sw=w+R*2+4;
 g.fillStyle='rgba(2,4,8,.6)'; g.beginPath(); g.ellipse(x,DF+10,sw*.56,5.5,0,0,6.283); g.fill();
 const sg=g.createLinearGradient(0,DF,0,DF+9);
 sg.addColorStop(0,'#4a5568'); sg.addColorStop(.35,'#2c3544'); sg.addColorStop(1,'#12171f');
 g.fillStyle=sg; g.beginPath(); g.moveTo(sx,DF); g.lineTo(sx+sw,DF); g.lineTo(sx+sw-2,DF+9); g.lineTo(sx+2,DF+9); g.closePath(); g.fill();
 g.strokeStyle='rgba(6,8,12,.9)'; g.lineWidth=1.3; g.stroke();
 g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x+(doorHash(seed)-.5)*w*.3,DF+1.2,w*.22,1.5,0,0,6.283); g.fill(); // worn dip
 g.fillStyle='rgba(222,236,250,.55)';
 g.beginPath(); g.ellipse(sx+8,DF+.8,8,2,0,0,6.283); g.ellipse(sx+sw-8,DF+.8,8,2,0,0,6.283); g.fill();
}
/* Per-frame parts: hover/new outline, the flickering slit of lantern light and its spill on the floor. */
function doorLive(ctx,t,d,x,y,w,h,DF,hover,fresh,gp,R){ const hw=w/2;
 if(hover||fresh){ doorArch(ctx,x,hw+R,y-R*1.15,DF);
  ctx.strokeStyle=hover?'#ffd76a':`rgba(232,196,110,${.22+.22*gp})`; ctx.lineWidth=hover?2.6:1.3; ctx.stroke(); }
 ctx.save(); doorArch(ctx,x,hw,y,DF); ctx.clip();
 ctx.fillStyle=`rgba(255,190,90,${(hover?.55:.34)+.08*Math.sin(t*1.9+d.id)})`;
 for(let i=0,y0=y+hw*.8,seg=(h-hw*.8)/5;i<5;i++)ctx.fillRect(x-.9,y0+seg*i+(i===2?seg*.35:0),1.8,seg*(i===2?.65:1));
 ctx.globalCompositeOperation='screen';
 const ga=hover?.32:.16,gy=y+hw*.7,glow=ctx.createRadialGradient(x,DF-(DF-gy)*.3,2,x,DF-(DF-gy)*.3,(DF-gy)*.75);
 glow.addColorStop(0,`rgba(255,170,70,${ga})`); glow.addColorStop(1,'rgba(255,170,70,0)');
 ctx.translate(x,0); ctx.scale(.16,1); ctx.translate(-x,0);
 ctx.fillStyle=glow; ctx.fillRect(x-w*3,gy,w*6,DF-gy);
 ctx.restore();
 ctx.save(); ctx.globalCompositeOperation='screen';
 const sa=hover?.34:fresh?.18+.06*gp:.14;
 ctx.translate(x,DF+13); ctx.scale(1,.28);
 const fl=ctx.createRadialGradient(0,0,3,0,0,w*.68);
 fl.addColorStop(0,`rgba(255,196,108,${sa})`); fl.addColorStop(.5,`rgba(255,168,72,${sa*.45})`); fl.addColorStop(1,'rgba(255,150,50,0)');
 ctx.fillStyle=fl; ctx.beginPath(); ctx.arc(0,0,w*.68,0,6.283); ctx.fill();
 ctx.restore();
}
/* Plaque above the arch (measured text, never wider than the door) and the cleared badge. */
function doorPlaque(ctx,r,known,x,y,w,hover,rec){
  // Plaque above the arch: measured text, pill never wider than the door,
  // every plaque on the same baseline. Full name when it fits at a
  // readable size, short form next, then a measured font shrink — the
  // text is never clamped into a pill narrower than itself.
  const icon=!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const label=!known?'Unexplored':{entrance:'Entrance',battle:'Battle',curio:'Curio',treasure:'Strongroom',rest:'Rest',boss:'The Steward',empty:'Empty'}[r.type]||'Room';
  const short=!known?'Unknown':{entrance:'Exit',battle:'Battle',curio:'Curio',treasure:'Chest',rest:'Rest',boss:'Steward',empty:'Empty'}[r.type]||'Room';
  const fitPlaque=(txt,base)=>{ ctx.font=`700 ${base}px Cinzel,serif`;
   const mw=ctx.measureText(txt).width;
   if(mw+16<=w)return{txt,fs:base,tw:mw+16};
   const fs=base*(w-16)/mw;
   return fs>=10.5?{txt,fs,tw:w}:null; };
  let plaque=fitPlaque(icon+' '+label,13.5)||fitPlaque(icon+' '+short,13)
   ||fitPlaque(short,12.5);
  if(!plaque){ // extreme crowding (5+ exits on a narrow phone): icon only
   ctx.font='700 13px Cinzel,serif';
   plaque={txt:icon,fs:13,tw:Math.min(w,ctx.measureText(icon).width+18)}; }
  ctx.font=`700 ${plaque.fs}px Cinzel,serif`;ctx.textAlign='center';
  ctx.save(); // plaque+badge share the door's room alpha (set above)
  ctx.globalAlpha=ctx.globalAlpha/(1-.65*rec)*clamp(1-rec*1.8,0,1); // receded doors carry no plaque
  if(ctx.globalAlpha>.02){
  const py=Math.max(L.stageTop+3,y-34);
  ctx.fillStyle=hover?'rgba(74,58,30,.96)':'rgba(5,8,13,.82)';
  ctx.beginPath();ctx.roundRect(x-plaque.tw/2,py,plaque.tw,23,6);ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':'rgba(201,164,92,.65)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=hover?'#fff':'#e8dcc0';ctx.fillText(plaque.txt,x,py+16);
  if(r.cleared&&r.visited){ // cleared badge: a pale disc with a dark tick,
   // readable by shape and brightness alone, never by hue
   const by=y+w*.54+14; // below the springing line: inside the pointed arch, not out on the wall
   ctx.fillStyle='#eef4e8';ctx.beginPath();ctx.arc(x+w/2-11,by,9,0,6.283);ctx.fill();
   ctx.strokeStyle='rgba(10,14,20,.85)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#14240f';ctx.font='900 12px Cinzel,serif';
   ctx.fillText('✓',x+w/2-11,by+4.5);} }
  ctx.restore();
}
