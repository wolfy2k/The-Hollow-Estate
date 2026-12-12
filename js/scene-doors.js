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
 if((rm.type==='curio'||rm.type==='treasure'||rm.type==='rest')&&!rm.cleared){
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
 const rec=interactive?clamp(s.doorRec||0,0,1):0,rmo=reducedMotion(),pan=roomPan(s);
 if(interactive&&layout.length)s.doorLabelBottom=L.doorFloor-layout[0].h-11;
 for(const d of layout){
  const r=EXP.map.rooms[d.id],known=r.visited||r.scouted;
  const {w,h}=d,x=d.x+off,DF=L.doorFloor,y=DF-h,hover=interactive&&s.hoverDoor===d.id;
  if(x+w/2<-30||x-w/2>VW+30)continue;
  // tap target is the door plus its plaque, widened into the gap but
  // never across the midpoint to the next door, so neighbouring exits
  // can't steal each other's taps
  if(interactive){ const tapW=Math.min(d.spacing-4,w+22);
   s.doors.push({id:d.id,x:x-tapW/2,y:y-38,w:tapW,h:h+44}); }
  ctx.save();ctx.globalAlpha*=alpha*(1-.65*rec); // whole door fades with its room
  // unexplored exits glow softly (a slow pulse; still under reduced motion);
  // visited doors are plain wall with a dark edge, gold is for hover/new
  const fresh=!r.visited,gp=rmo?.5:.5+.5*Math.sin(t*2.1+d.id*1.7);
  doorHalo(ctx,x,y,w,h,hover,fresh,gp);
  // stone surround
  const arch=(hw,top)=>{ctx.beginPath();
   ctx.moveTo(x-hw,DF);ctx.lineTo(x-hw,top+hw*.92);
   ctx.quadraticCurveTo(x-hw,top,x,top);
   ctx.quadraticCurveTo(x+hw,top,x+hw,top+hw*.92);
   ctx.lineTo(x+hw,DF);ctx.closePath();};
  doorSurround(ctx,arch,x,y,w,DF,hover,fresh,gp);
  doorCarving(ctx,d,x,y,w,DF);
  doorOpening(ctx,arch,x,y,w,DF,hover);
  doorLeaves(ctx,arch,t,d,x,y,w,h,DF,hover);
  doorWallGrade(ctx,arch,x,y,w,h,DF);
  doorSill(ctx,x,w,DF,hover,fresh,gp);
  doorWinter(ctx,d,x,y,w,h,DF);
  doorPlaque(ctx,r,known,x,y,w,hover,rec);
  if(hover&&rec<.5){ctx.fillStyle='#ffd76a';ctx.font='900 20px Cinzel,serif';
   // direction arrow sits in the gap between frames, not on the next door
   const ao=Math.min(w/2+16,Math.max(w/2+7,d.spacing/2-1));
   ctx.fillText(d.left?'◀':'▶',x+(d.left?-ao:ao),DF-h*.45+Math.sin(t*3.4)*3);}
  ctx.restore(); }
}
/* Warm halo behind an exit so it stays sharp against the blurred backdrop. */
function doorHalo(ctx,x,y,w,h,hover,fresh,gp){
  // doors are interactive: a warm halo keeps them sharp and inviting
  // against the blurred, darkened backdrop (it fades with the door)
  ctx.save();ctx.globalCompositeOperation='screen';
  const dg=ctx.createRadialGradient(x,y+h*.45,8,x,y+h*.45,Math.max(w,h)*.62);
  dg.addColorStop(0,`rgba(255,186,96,${hover?.30:fresh?.13+.08*gp:.10})`);dg.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=dg;ctx.beginPath();ctx.arc(x,y+h*.45,Math.max(w,h)*.62,0,6.283);ctx.fill();ctx.restore();
}
/* Stone surround: recessed wall shadow, stone bevel fill and outline. */
function doorSurround(ctx,arch,x,y,w,DF,hover,fresh,gp){
  // recessed ambient shadow integrating the frame into the painted wall
  ctx.save();
  arch(w/2+10,y-10);
  ctx.fillStyle='rgba(2,4,8,.42)';ctx.fill();
  arch(w/2+7,y-7);
  ctx.fillStyle='rgba(2,4,8,.52)';ctx.fill();
  ctx.restore();
  arch(w/2+4,y-5);
  const sg=ctx.createLinearGradient(x-w/2-4,0,x+w/2+4,0);
  sg.addColorStop(0,'#202836');sg.addColorStop(.28,'#3a465c');
  sg.addColorStop(.55,'#48566e');sg.addColorStop(.82,'#2c3648');sg.addColorStop(1,'#1a2230');
  ctx.fillStyle=sg;ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':fresh?`rgba(232,196,110,${.45+.28*gp})`:'rgba(10,12,16,.92)';
  ctx.lineWidth=hover?3.2:2.2;ctx.stroke();
  // inner recessed arch chamfer shadow
  arch(w/2+1,y-1);
  ctx.strokeStyle='rgba(4,6,10,.72)';ctx.lineWidth=2.5;ctx.stroke();
}
/* Carved stone: voussoir seams, mortar courses and the keystone. */
function doorCarving(ctx,d,x,y,w,DF){
  // carved stone: voussoir seams radiate round the arch, mortar courses run down the jambs,
  // and a keystone sits proud at the crown (gothic arch, not a flat frame)
  { const hw=w/2+4,top=y-5,ink='rgba(8,10,14,.5)';
   ctx.save(); ctx.strokeStyle=ink; ctx.lineWidth=1.2;
   for(let k=1;k<6;k++){ const a=Math.PI*(k/6),cx0=x-Math.cos(a)*hw,cy0=top+hw*.92-Math.sin(a)*hw*.92;
    const ix=x-Math.cos(a)*(hw-4),iy=top+hw*.92-Math.sin(a)*(hw-4)*.92;
    ctx.beginPath();ctx.moveTo(cx0,cy0);ctx.lineTo(ix,iy);ctx.stroke(); }
   for(let cy1=DF-18;cy1>top+hw*.92;cy1-=24+((d.id*5)%7)){ ctx.beginPath();
    ctx.moveTo(x-hw,cy1);ctx.lineTo(x-hw+4,cy1);ctx.moveTo(x+hw-4,cy1);ctx.lineTo(x+hw,cy1);ctx.stroke(); }
   const kw=Math.max(9,w*.16);
   ctx.fillStyle='#55627a';ctx.strokeStyle='rgba(8,10,14,.75)';ctx.lineWidth=1.3;
   ctx.beginPath();ctx.moveTo(x-kw/2,top-6);ctx.lineTo(x+kw/2,top-6);ctx.lineTo(x+kw*.38,top+9);ctx.lineTo(x-kw*.38,top+9);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='rgba(226,238,250,.28)';ctx.fillRect(x-kw/2+1,top-6,kw-2,2.2); // snow on the keystone
   ctx.restore(); }
}
/* The dark opening behind the doors. */
function doorOpening(ctx,arch,x,y,w,DF,hover){
  // dark opening
  arch(w/2,y);
  const g=ctx.createLinearGradient(0,y,0,DF);
  g.addColorStop(0,hover?'#16233a':'#070d16');g.addColorStop(1,'#02040a');
  ctx.fillStyle=g;ctx.fill();
}
/* Twin plank leaves with iron bands, hinges, ring pulls, and the slit of lantern light between them. */
function doorLeaves(ctx,arch,t,d,x,y,w,h,DF,hover){
  // twin door leaves, ajar, with a slit of lantern light between them
  ctx.save(); arch(w/2,y); ctx.clip();
  const leaf=(dir)=>{ const lx=dir<0?x-w/2:x+3,lw=w/2-3;
   const lg=ctx.createLinearGradient(lx,0,lx+lw,0);
   lg.addColorStop(0,dir<0?'#3a2a18':'#2c1f12');lg.addColorStop(1,dir<0?'#241708':'#1a1106');
   ctx.fillStyle=lg;ctx.fillRect(lx,y+6,lw,h);
   // planks: each board its own tone, dark seams between
   for(let i=0;i<4;i++){ const sh=((d.id*7+i*13+(dir<0?0:5))%5);
    ctx.fillStyle=sh<2?'rgba(0,0,0,.16)':sh>3?'rgba(210,160,100,.07)':'rgba(0,0,0,.03)';
    ctx.fillRect(lx+lw*i/4,y+6,lw/4,h); }
   ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=2;
   for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(lx+lw*i/4,y+10);ctx.lineTo(lx+lw*i/4,DF);ctx.stroke();}
   ctx.strokeStyle='rgba(190,150,100,.20)';ctx.lineWidth=1.2;
   for(let i=0;i<5;i++){const gx=lx+lw*(.14+i*.18)+((d.id*17+i*29)%7);
    ctx.beginPath();ctx.moveTo(gx,y+18);
    ctx.bezierCurveTo(gx+3,y+h*.35,gx-3,y+h*.65,gx+2,DF-8);ctx.stroke();}
   const frost=ctx.createLinearGradient(0,DF-h*.34,0,DF);
   frost.addColorStop(0,'rgba(200,228,250,0)');frost.addColorStop(1,'rgba(200,228,250,.30)');
   ctx.fillStyle=frost;ctx.fillRect(lx,DF-h*.34,lw,h*.34);
   ctx.fillStyle='rgba(255,220,170,.10)';ctx.fillRect(dir<0?lx+lw-7:lx,y+14,5,h-24);
   // wrought-iron bands with rivets and tapered strap hinges, not flat bars
   const hx=dir<0?lx:lx+lw; // hinge side (outer edge)
   for(const by of [y+h*.26,y+h*.72]){
    ctx.fillStyle='#161a22';ctx.fillRect(lx+1,by,lw-2,8);
    ctx.fillStyle='rgba(170,180,200,.16)';ctx.fillRect(lx+1,by,lw-2,1.4);
    ctx.fillStyle='#3a4050';
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(lx+lw*(.18+i*.32),by+4.2,1.5,0,6.283);ctx.fill();}
    ctx.fillStyle='#161a22';ctx.beginPath(); // strap hinge: wide at the pin, tapering inward
    ctx.moveTo(hx,by-3);ctx.lineTo(hx+(dir<0?1:-1)*lw*.78,by+2.5);ctx.lineTo(hx+(dir<0?1:-1)*lw*.78,by+5.5);ctx.lineTo(hx,by+11);ctx.closePath();ctx.fill(); }
   // iron ring pull on a boss plate (cold iron, warming under the cursor)
   const rx=dir<0?x-12:x+12,ry=DF-h*.42;
   ctx.fillStyle='#262a32';ctx.beginPath();ctx.arc(rx,ry,4.2,0,6.283);ctx.fill();
   ctx.strokeStyle=hover?'#d9b36a':'#7d7a6e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(rx,ry+5.5,5,0,6.283);ctx.stroke();
   ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.arc(rx-1.2,ry-1.2,1.2,0,6.283);ctx.fill(); };
  leaf(-1); leaf(1);
  // recessed jamb and lintel shadow cast by the stone frame onto the timber
  const topSh=ctx.createLinearGradient(0,y,0,y+26);
  topSh.addColorStop(0,'rgba(2,4,8,.72)');topSh.addColorStop(1,'rgba(2,4,8,0)');
  ctx.fillStyle=topSh;ctx.fillRect(x-w/2,y,w,26);
  const sideL=ctx.createLinearGradient(x-w/2,0,x-w/2+11,0);
  sideL.addColorStop(0,'rgba(2,4,8,.58)');sideL.addColorStop(1,'rgba(2,4,8,0)');
  ctx.fillStyle=sideL;ctx.fillRect(x-w/2,y,11,h);
  const sideR=ctx.createLinearGradient(x+w/2,0,x+w/2-11,0);
  sideR.addColorStop(0,'rgba(2,4,8,.58)');sideR.addColorStop(1,'rgba(2,4,8,0)');
  ctx.fillStyle=sideR;ctx.fillRect(x+w/2-11,y,11,h);
  ctx.fillStyle=`rgba(255,190,90,${.54+.07*Math.sin(t*1.9+d.id)})`;
  ctx.fillRect(x-2.2,y+24,4.4,h-26);
  const spill=ctx.createRadialGradient(x,DF,4,x,DF,w*.9);
  spill.addColorStop(0,`rgba(255,180,80,${hover?.34:.18})`);spill.addColorStop(1,'rgba(255,160,60,0)');
  ctx.fillStyle=spill;ctx.fillRect(x-w,y,w*2,h);
  ctx.restore();
}
/* Vertical shade and the lantern edge light that grade the door into the wall. */
function doorWallGrade(ctx,arch,x,y,w,h,DF){
  // grade into the wall: the room painting's own pixels through the arch
  // (soft-light, so the door takes the wall's tone), a vertical shade, and
  // the lantern's edge light on the side the party stands
  ctx.save(); arch(w/2+4,y-5); ctx.clip();
  const ga=ctx.globalAlpha;
  // (no painting overlay on the leaves: blending the wall's pixels in made the wood look see-through)
  ctx.globalAlpha=ga;
  const vs=ctx.createLinearGradient(0,y-5,0,DF);
  vs.addColorStop(0,'rgba(3,6,10,.36)');vs.addColorStop(.55,'rgba(3,6,10,.04)');vs.addColorStop(1,'rgba(3,6,10,.16)');
  ctx.fillStyle=vs;ctx.fillRect(x-w/2-4,y-5,w+8,h+5);
  ctx.globalCompositeOperation='screen';
  const ex=x-w/2-4,ew=Math.max(14,w*.3),el=ctx.createLinearGradient(ex,0,ex+ew,0);
  el.addColorStop(0,'rgba(255,196,120,.26)');el.addColorStop(1,'rgba(255,196,120,0)');
  ctx.fillStyle=el;ctx.fillRect(ex,y-5,ew,h+5);
  ctx.restore();
}
/* Weathered stone threshold step with grounded floor shadow and warm floor light spill. */
function doorSill(ctx,x,w,DF,hover,fresh,gp){
  const sx=x-w/2-5,sw=w+10;
  // grounded contact shadow under the threshold step
  ctx.save();
  ctx.fillStyle='rgba(2,4,8,.68)';
  ctx.beginPath();ctx.ellipse(x,DF+10,sw*.56,5.5,0,0,6.283);ctx.fill();
  // carved weathered stone step (muted slate, not bright flat cyan)
  const sg=ctx.createLinearGradient(sx,DF,sx,DF+9);
  sg.addColorStop(0,'#465264');sg.addColorStop(.32,'#2c3544');sg.addColorStop(1,'#141922');
  ctx.fillStyle=sg;ctx.fillRect(sx,DF,sw,9);
  ctx.strokeStyle='rgba(6,8,12,.88)';ctx.lineWidth=1.4;ctx.strokeRect(sx+.5,DF+.5,sw-1,8);
  // subtle snow dusting only at corners + hairline stone bevel
  ctx.fillStyle='rgba(195,214,232,.22)';ctx.fillRect(sx+2,DF+1,sw-4,1.6);
  ctx.fillStyle='rgba(215,232,248,.26)';
  ctx.beginPath();ctx.ellipse(sx+11,DF+1.5,9,1.8,0,0,6.283);
  ctx.ellipse(sx+sw-11,DF+1.5,9,1.8,0,0,6.283);ctx.fill();
  // warm perspective floor light-spill pool from the ajar crack
  ctx.globalCompositeOperation='screen';
  const sa=hover?.34:fresh?.18+.06*(gp||.5):.14;
  ctx.translate(x,DF+13);ctx.scale(1,.28);
  const fl=ctx.createRadialGradient(0,0,3,0,0,w*.68);
  fl.addColorStop(0,`rgba(255,196,108,${sa})`);
  fl.addColorStop(.5,`rgba(255,168,72,${sa*.45})`);
  fl.addColorStop(1,'rgba(255,150,50,0)');
  ctx.fillStyle=fl;ctx.beginPath();ctx.arc(0,0,w*.68,0,6.283);ctx.fill();
  ctx.restore();
}
/* Winter on the door: snow on the arch crown and rime creeping up from the sill. */
function doorWinter(ctx,d,x,y,w,h,DF){
  // winter on the door: snow settled along the crown of the arch, and rime creeping
  // up the stone from the sill (replaces the evenly spaced "fang" icicles)
  { const hw=w/2+4,top=y-5;
   ctx.save();ctx.lineCap='round';
   ctx.strokeStyle='rgba(232,243,252,.5)';ctx.lineWidth=3.2;
   ctx.beginPath();ctx.moveTo(x-hw*.72,top+hw*.5);ctx.quadraticCurveTo(x-hw*.5,top-2.5,x,top-2.5);
   ctx.quadraticCurveTo(x+hw*.5,top-2.5,x+hw*.72,top+hw*.5);ctx.stroke();
   const rg=ctx.createLinearGradient(0,DF-h*.2,0,DF);
   rg.addColorStop(0,'rgba(215,236,252,0)');rg.addColorStop(1,'rgba(215,236,252,.34)');
   ctx.fillStyle=rg;ctx.fillRect(x-hw,DF-h*.2,hw-w/2+3,h*.2);ctx.fillRect(x+w/2-3,DF-h*.2,hw-w/2+3,h*.2);
   ctx.strokeStyle='rgba(225,240,255,.42)';ctx.lineWidth=1.1;
   for(let i=0;i<5;i++){ const sx=(i%2?x+w/2+1:x-w/2-1)+((i*7+d.id*3)%5-2),sy=DF-6-((i*11+d.id*5)%Math.max(8,Math.floor(h*.16)));
    ctx.beginPath();ctx.moveTo(sx-2,sy+1.5);ctx.lineTo(sx+2,sy-1.5);ctx.moveTo(sx-2,sy-1.5);ctx.lineTo(sx+2,sy+1.5);ctx.stroke(); }
   ctx.restore(); }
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
   ctx.fillStyle='#eef4e8';ctx.beginPath();ctx.arc(x+w/2-9,y+17,9,0,6.283);ctx.fill();
   ctx.strokeStyle='rgba(10,14,20,.85)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#14240f';ctx.font='900 12px Cinzel,serif';
   ctx.fillText('✓',x+w/2-9,y+21.5);} }
  ctx.restore();
}
