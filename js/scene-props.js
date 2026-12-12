/* The Hollow Estate — Ještěd · js/scene-props.js
   Canvas doors and room objects (curios) for the exploration scene.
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
  doorSill(ctx,x,w,DF);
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
/* Stone surround: fill and outline (gold when new, bright when hovered). */
function doorSurround(ctx,arch,x,y,w,DF,hover,fresh,gp){
  arch(w/2+4,y-5);
  const sg=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
  sg.addColorStop(0,'#2b3648');sg.addColorStop(.5,'#46536b');sg.addColorStop(1,'#232d3e');
  ctx.fillStyle=sg;ctx.fill();
  ctx.strokeStyle=hover?'#ffd76a':fresh?`rgba(232,196,110,${.42+.3*gp})`:'rgba(14,10,6,.9)';
  ctx.lineWidth=hover?3.5:2.4;ctx.stroke();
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
  ctx.fillStyle=`rgba(255,190,90,${.5+.06*Math.sin(t*1.9+d.id)})`;
  ctx.fillRect(x-2.5,y+26,5,h-30);
  const spill=ctx.createRadialGradient(x,DF,4,x,DF,w*.9);
  spill.addColorStop(0,`rgba(255,180,80,${hover?.30:.16})`);spill.addColorStop(1,'rgba(255,160,60,0)');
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
/* Threshold step. */
function doorSill(ctx,x,w,DF){
  // threshold step, kept inside the frame gap so sills stay separate
  ctx.fillStyle='#39465a';ctx.fillRect(x-w/2-4,DF,w+8,9);
  ctx.fillStyle='rgba(220,238,250,.55)';ctx.fillRect(x-w/2-4,DF,w+8,3);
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
function drawRoomObject(ctx,t,roomId,off,interactive,alpha=1){ const s=scene();
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 if(interactive)s.objectRect=null;
 const active=(room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared;
 if(!active&&room.type!=='boss')return;
 if(alpha<=.01)return; // furniture scrolls/fades with its room only
 if(off==null)off=s.doorOff;
 const x=(room.type==='boss'?(PORTRAIT?VW*.5:VW*.8):(PORTRAIT?VW*.5:VW*.765))+off,y=L.objFloor;
 if(x<-240||x>VW+240)return;
 ctx.save();ctx.globalAlpha*=alpha;
 const k=clamp(L.sprite/272,.52,1.18);
 if(active&&interactive)s.objectRect={x:x-90*k,y:y-250*k,w:180*k,h:260*k};
 const pulse=.8+.2*Math.sin(t*2.2);
 if(active&&interactive){ // interactive object: warm halo so it stays readable
  ctx.save();ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-110*k,8,x,y-110*k,210*k);
  og.addColorStop(0,`rgba(255,190,100,${.16+.07*pulse})`);og.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-110*k,210*k,0,6.283);ctx.fill();ctx.restore(); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(active&&interactive){ctx.strokeStyle=`rgba(255,200,90,${.3*pulse+.16})`;ctx.lineWidth=2.4/k; // a quiet "available" ring, not a button outline
  ctx.beginPath();ctx.ellipse(x,y+6,92,18,0,0,6.283);ctx.stroke();}
 // soft ground shadow (a gradient, not shadowBlur on every shape)
 ctx.save();ctx.translate(x,y+8);ctx.scale(1,.16);
 const osh=ctx.createRadialGradient(0,0,8,0,0,120);
 osh.addColorStop(0,'rgba(0,0,0,.7)');osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh;ctx.beginPath();ctx.arc(0,0,120,0,6.283);ctx.fill();ctx.restore();
 const kind=room.type==='treasure'?'chest':room.type==='rest'?'rest':room.type==='boss'?'boss':
  /Strongbox/.test(room.curio)?'chest':/Portrait/.test(room.curio)?'portrait':
  /Grave/.test(room.curio)?'grave':/Table/.test(room.curio)?'table':
  /Confessional/.test(room.curio)?'confessional':/Rubble/.test(room.curio)?'rubble':'chest';
 if(kind==='chest'){
  propChest(ctx,x,y);
 }
 else if(kind==='portrait'){
  propPortrait(ctx,x,y);
 }
 else if(kind==='grave'){
  propGrave(ctx,x,y);
 }
 else if(kind==='table'){
  propTable(ctx,t,x,y);
 }
 else if(kind==='confessional'){
  propConfessional(ctx,t,x,y);
 }
 else if(kind==='rubble'){
  propRubble(ctx,x,y);
 }
 else if(kind==='rest'){
  propRest(ctx,x,y);
 }
 else if(kind==='boss'){
  propBoss(ctx,t,x,y);
 }
 propGrade(ctx,room,x,y);
 ctx.restore();
 objectLabel(ctx,t,s,room,x,y,k,active,interactive);
 ctx.restore();
}
/* Strongbox / treasure chest. */
function propChest(ctx,x,y){
  const cg2=ctx.createLinearGradient(x-72,y-150,x+72,y);
  cg2.addColorStop(0,'#5a4023');cg2.addColorStop(.5,'#3a2a18');cg2.addColorStop(1,'#20150b');
  ctx.fillStyle=cg2;ctx.fillRect(x-72,y-78,144,78);
  ctx.beginPath();ctx.arc(x,y-78,72,Math.PI,0);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*28,y-146+Math.abs(i)*10);ctx.lineTo(x+i*28,y);ctx.stroke();}
  ctx.fillStyle='#1c222c';ctx.fillRect(x-72,y-84,144,12);ctx.fillRect(x-58,y-150,13,150);ctx.fillRect(x+45,y-150,13,150);
  ctx.fillStyle='#c9a45c';ctx.fillRect(x-72,y-86,144,3);ctx.fillRect(x-9,y-96,18,44);
  ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(x,y-62,8,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(190,220,245,.8)';
  for(let i=0;i<6;i++)ctx.fillRect(x-66+i*24,y-146+((i*17)%14),4,22);
}
/* Ancestor's portrait. */
function propPortrait(ctx,x,y){
  ctx.fillStyle='#241a10';ctx.fillRect(x-64,y-252,128,178);
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=7;ctx.strokeRect(x-64,y-252,128,178);
  ctx.fillStyle='#2c3a4a';ctx.fillRect(x-52,y-240,104,154);
  ctx.fillStyle='#cbbfa4';ctx.beginPath();ctx.ellipse(x,y-182,27,36,0,0,6.283);ctx.fill();
  ctx.fillStyle='#10151f';ctx.beginPath();ctx.ellipse(x-10,y-190,5,7,0,0,6.283);ctx.ellipse(x+10,y-190,5,7,0,0,6.283);ctx.fill();
  ctx.fillStyle='#3a4658';ctx.beginPath();ctx.moveTo(x-38,y-86);ctx.quadraticCurveTo(x,y-140,x+38,y-86);ctx.closePath();ctx.fill();
}
/* Snowdrift grave with a headstone and a candle. */
function propGrave(ctx,x,y){
  const mg=ctx.createLinearGradient(0,y-64,0,y);
  mg.addColorStop(0,'#f2f8fc');mg.addColorStop(1,'#9db8cc');
  ctx.fillStyle=mg;
  ctx.beginPath();ctx.ellipse(x,y-4,112,42,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='rgba(120,160,190,.45)';
  ctx.beginPath();ctx.ellipse(x-34,y-18,58,17,0,Math.PI,0);ctx.fill();
  const sg2=ctx.createLinearGradient(x-24,0,x+24,0);
  sg2.addColorStop(0,'#aebccb');sg2.addColorStop(.55,'#7d8ea3');sg2.addColorStop(1,'#55657a');
  ctx.fillStyle=sg2;ctx.fillRect(x-23,y-148,46,112);
  ctx.beginPath();ctx.arc(x,y-148,23,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#3d4c61';ctx.lineWidth=3;ctx.strokeRect(x-23,y-148,46,112);
  ctx.strokeStyle='rgba(40,52,70,.75)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-8,y-162);ctx.lineTo(x+3,y-118);ctx.lineTo(x-5,y-84);ctx.stroke();
  ctx.fillStyle='rgba(230,242,250,.85)';
  ctx.beginPath();ctx.ellipse(x,y-166,27,8,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#d8c9a8';ctx.fillRect(x+44,y-78,12,42);
  ctx.beginPath();ctx.arc(x+50,y-86,12,0,6.283);ctx.fill();
  ctx.strokeStyle='#8a7a58';ctx.lineWidth=2;
  for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(x+50+i*7,y-94);ctx.lineTo(x+50+i*8,y-108);ctx.stroke();}
}
/* Dining table set for twelve, candles flickering. */
function propTable(ctx,t,x,y){
  ctx.fillStyle='#2e2114';ctx.fillRect(x-108,y-92,216,14);
  ctx.fillRect(x-96,y-78,12,78);ctx.fillRect(x+84,y-78,12,78);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-108,y-104,216,12);
  for(let i=0;i<4;i++){const cx=x-78+i*52;
   ctx.fillStyle='#f3e5c0';ctx.fillRect(cx-3,y-132,6,28);
   const fl=.88+.16*Math.sin(t*6.5+i*2);
   const cg=ctx.createRadialGradient(cx,y-140,2,cx,y-140,42*fl);
   cg.addColorStop(0,'rgba(255,210,120,.95)');cg.addColorStop(1,'rgba(255,150,50,0)');
   ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
   ctx.beginPath();ctx.arc(cx,y-140,42*fl,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
   ctx.fillStyle='#d8e2f0';ctx.beginPath();ctx.ellipse(cx+16,y-108,13,4,0,0,6.283);ctx.fill();}
}
/* Confessional with a swaying curtain. */
function propConfessional(ctx,t,x,y){
  ctx.fillStyle='#241708';ctx.fillRect(x-70,y-238,140,238);
  ctx.strokeStyle='#6d5326';ctx.lineWidth=5;ctx.strokeRect(x-70,y-238,140,238);
  ctx.beginPath();ctx.moveTo(x-70,y-238);ctx.lineTo(x,y-282);ctx.lineTo(x+70,y-238);ctx.closePath();
  ctx.fillStyle='#2e1f0c';ctx.fill();ctx.stroke();
  const sway=Math.sin(t*1.6)*7;
  ctx.fillStyle='#4a1420';ctx.beginPath();
  ctx.moveTo(x-34,y-214);ctx.quadraticCurveTo(x+sway,y-120,x-30+sway,y);
  ctx.lineTo(x+30+sway,y);ctx.quadraticCurveTo(x+sway,y-120,x+34,y-214);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#c9a45c';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x,y-272);ctx.lineTo(x,y-246);ctx.moveTo(x-9,y-262);ctx.lineTo(x+9,y-262);ctx.stroke();
}
/* Rubble-choked doorway. */
function propRubble(ctx,x,y){
  ctx.fillStyle='#39465a';
  [[-80,0,70,54],[-30,0,84,86],[34,0,72,62],[-6,-70,58,52]].forEach(([dx,dy,w,h])=>{
   ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+w*.3,y+dy-h);
   ctx.lineTo(x+dx+w,y+dy-h*.55);ctx.lineTo(x+dx+w,y+dy);ctx.closePath();ctx.fill();});
  ctx.fillStyle='rgba(220,238,250,.75)';
  ctx.beginPath();ctx.ellipse(x,y-88,66,14,0,Math.PI,0);ctx.fill();
}
/* Servants' rest: a cot by a candle. */
function propRest(ctx,x,y){
  ctx.fillStyle='#2e2114';ctx.fillRect(x-104,y-58,208,16);
  ctx.fillRect(x-104,y-104,14,104);ctx.fillRect(x+90,y-84,14,84);
  ctx.fillStyle='#5a6a86';ctx.fillRect(x-96,y-76,192,20);
  ctx.fillStyle='#e6d9b8';ctx.fillRect(x-96,y-92,52,18);
  ctx.fillStyle='#31435c';ctx.fillRect(x-40,y-80,128,26);
  const cg=ctx.createRadialGradient(x+128,y-120,2,x+128,y-120,90);
  cg.addColorStop(0,'rgba(255,200,110,.8)');cg.addColorStop(1,'rgba(255,150,50,0)');
  ctx.globalCompositeOperation='screen';ctx.fillStyle=cg;
  ctx.beginPath();ctx.arc(x+128,y-120,90,0,6.283);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#f3e5c0';ctx.fillRect(x+125,y-104,6,34);
}
/* The Steward's ring of keys. */
function propBoss(ctx,t,x,y){
  ctx.strokeStyle='rgba(201,164,92,.9)';ctx.lineWidth=4;
  for(let i=0;i<5;i++){const kx=x-70+i*36,ky=y-300+Math.sin(t*2+i)*4;
   ctx.beginPath();ctx.arc(kx,ky,11,0,6.283);ctx.stroke();
   ctx.beginPath();ctx.moveTo(kx,ky+11);ctx.lineTo(kx,ky+44);ctx.lineTo(kx+12,ky+44);
   ctx.moveTo(kx,ky+32);ctx.lineTo(kx+10,ky+32);ctx.stroke();}
}
/* Grade the prop into the room: dusk vignette and the lantern's warm light. */
function propGrade(ctx,room,x,y){
 // grade the prop into the room: a soft dusk vignette over its body and the
 // lantern's warm light on the side the party stands (feathered, no edges)
 if(room.type!=='boss'){ const cxp=x,cyp=y-96;
  const pv=ctx.createRadialGradient(cxp,cyp,10,cxp,cyp,150);
  pv.addColorStop(0,'rgba(4,8,14,.20)');pv.addColorStop(.7,'rgba(4,8,14,.10)');pv.addColorStop(1,'rgba(4,8,14,0)');
  ctx.fillStyle=pv;ctx.fillRect(cxp-150,cyp-150,300,300);
  ctx.save();ctx.globalCompositeOperation='screen';
  const lx0=x-76,pl=ctx.createRadialGradient(lx0,cyp,6,lx0,cyp,130);
  pl.addColorStop(0,'rgba(255,196,120,.16)');pl.addColorStop(1,'rgba(255,196,120,0)');
  ctx.fillStyle=pl;ctx.fillRect(lx0-130,cyp-130,260,260);ctx.restore(); }
}
/* Name plate above the interactive object, measured to fit and kept clear of the door plaques. */
function objectLabel(ctx,t,s,room,x,y,k,active,interactive){
 if(active&&interactive){ ctx.textAlign='center';
  const label=room.type==='treasure'?'The Strongroom':room.type==='rest'?'A Servants’ Rest':room.curio;
  // measured to fit the screen, and kept clear of the door plaques above
  let fs=14.5; ctx.font=`700 ${fs}px Cinzel,serif`;
  let tw=ctx.measureText(label).width;
  if(tw>VW-44){ fs=Math.max(11,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`;
   tw=ctx.measureText(label).width; }
  let ly2=Math.max(L.stageTop+26,y-300*k);
  if(s.doorLabelBottom!=null)ly2=Math.max(ly2,s.doorLabelBottom+26);
  let lx2=clamp(x,tw/2+12,Math.max(tw/2+12,VW-tw/2-12));
  // when the party has walked up to the object in landscape, the front
  // hero's stat plate would cover the label — slide it clear to the right
  if(!PORTRAIT){ const frontRight=partyPos(0).x+clamp(L.spacing-8,56,112)/2+6;
   lx2=clamp(Math.max(lx2,frontRight+tw/2+9),tw/2+12,Math.max(tw/2+12,VW-tw/2-12)); }
  ctx.fillStyle='rgba(4,7,12,.82)';
  ctx.beginPath();ctx.roundRect(lx2-tw/2-9,ly2-18,tw+18,25,5);ctx.fill();
  ctx.strokeStyle='rgba(201,164,92,.65)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#ffe9b8';ctx.fillText(label,lx2,ly2);
  // pointer under the plate, aimed at the object itself
  ctx.fillStyle='#ffd76a';ctx.font='900 17px Cinzel,serif';
  ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';
  const markY=ly2+24+Math.sin(t*3)*2.5;
  ctx.strokeText('▼',x,markY);ctx.fillText('▼',x,markY); }
}
