/* The Hollow Estate — Ještěd · js/scene-bg.js
   Canvas backgrounds: painted room, corridors, wall parallax, drawBG.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Pre-rendered backdrop version of a hall painting: strongly blurred
   (depth of field), well darker than the raw art, heavily desaturated
   and cooled. Baked once per image/size bucket, so the per-frame cost
   is a plain drawImage — no full-screen blur filter while playing.
   The characters, painted in the same palette and detail as the raw
   background, then read as the only sharp, warm, bright layer. */
function bgBackdrop(img){
 // size the cache against the size the painting is actually drawn at
 // (in portrait that is far wider than the screen), so the upscale —
 // and thus the blur — stays a controlled ~2.2x in every orientation
 const drawnW=Math.max(VW,VH*img.naturalWidth/img.naturalHeight)*1.08;
 const bw=clamp(Math.round(drawnW*.45/64)*64,192,896);
 if(img._bg&&Math.abs(img._bg.width-bw)<=96)return img._bg;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.62) brightness(.70) contrast(.97) blur(1.6px)';
 g.drawImage(img,-6,-6,bw+12,bh+12); // overscan so blur never fades the edges
 g.filter='none';
 g.fillStyle='rgba(22,42,76,.15)'; g.fillRect(0,0,bw,bh); // cool the palette
 img._bg=c; return c; }
/* Sharp version of the painting for traversal: full detail, only gently
   subdued so the outlined, rim-lit figures still read first. Cached the
   same way as the blurred backdrop. */
function bgSharp(img){
 const drawnW=Math.max(VW,VH*img.naturalWidth/img.naturalHeight)*1.08;
 const bw=clamp(Math.round(drawnW/128)*128,640,1664);
 if(img._sharp&&Math.abs(img._sharp.width-bw)<=160)return img._sharp;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.86) brightness(.80) contrast(1.02)';
 g.drawImage(img,0,0,bw,bh);
 g.filter='none';
 g.fillStyle='rgba(22,42,76,.07)'; g.fillRect(0,0,bw,bh);
 img._sharp=c; return c; }
/* The painting scrolls MONOTONICALLY with pan: mirrored copies tile
   seamlessly, so walking one way moves the world the other way for the
   whole journey. (The old triangular ping-pong offset reversed the
   background mid-walk — the party appeared to walk forward, then back.) */
function drawCover(ctx,img,pan,alpha,boost,sharp){ if(!img||!img.complete||!img.naturalWidth)return;
 const aspect=img.naturalWidth/img.naturalHeight;
 const src=sharp?bgSharp(img):bgBackdrop(img);
 let w=Math.max(VW,VH*aspect)*boost,h=w/aspect;
 if(h<VH){h=VH*boost;w=h*aspect;}
 const y=VH-h,focusX=scene().focusX;
 const base=focusX-VW/2-(w-VW)/2+Math.min(300,Math.max(0,(w-VW)/2));
 const left=focusX-VW,right=focusX+VW;
 const k0=Math.floor((left-base+pan)/w);
 ctx.globalAlpha=alpha;
 for(let k=k0;base+k*w-pan<right;k++){
  const x=base+k*w-pan; // 1px overlap so tile seams never show a hairline
  if(((k%2)+2)%2===1){ctx.save();ctx.translate(x+w+.5,y);ctx.scale(-1,1);
   ctx.drawImage(src,0,0,w+1,h+1);ctx.restore();}
  else ctx.drawImage(src,x-.5,y,w+1,h+1); }
 ctx.globalAlpha=1; }
/* Corridor wall, graded to sit in the same light as the room paintings:
   the raw corridor art is a flat, pale teal-grey, so at the room
   paintings' grade the crossfade read as the lights coming up. Darker,
   cooler and less saturated, it matches their median luminance and the
   sconces still glow. Cached like the other backdrop grades. */
function bgCorridor(img){
 const bw=clamp(Math.round(Math.max(VW*1.7,VH*1.9)/128)*128,768,1664);
 if(img._corr&&Math.abs(img._corr.width-bw)<=160)return img._corr;
 const bh=Math.max(2,Math.round(bw*img.naturalHeight/img.naturalWidth));
 const c=document.createElement('canvas'); c.width=bw; c.height=bh;
 const g=c.getContext('2d');
 g.filter='saturate(.66) brightness(.68) contrast(1.05)';
 g.drawImage(img,0,0,bw,bh);
 g.filter='none';
 g.fillStyle='rgba(16,32,62,.20)'; g.fillRect(0,0,bw,bh); // cool the palette
 img._corr=c; return c; }
/* Where the corridor wall meets its floor, in screen space. Fixed per
   layout (never per painting, so it cannot slide mid-corridor when the
   room underneath swaps) and chosen to land on the room paintings'
   own floor horizon: portrait between the two formation lines,
   landscape/desktop a little above the party's ground line, as a wall
   base behind foreground figures should be. The old bottom-anchored
   cover draw put this junction ~170px below the room horizon in
   portrait and below the party's feet in landscape, so every fade
   jumped vertically and the wainscot ran under the floor. */
function corridorJunction(){
 return PORTRAIT?EFLOOR+(FLOOR-EFLOOR)*.62:FLOOR-clamp(VH*.13,44,120); }
/* The corridor painting drawn as architecture, not as a cover image:
   the wall portion (top of frame to the wainscot base, 85.5% of the
   art) is scaled to end exactly at the junction line, and the thin
   stone-floor strip below it is stretched into the foreground, the
   way a floor plane foreshortens toward the viewer. Tiles mirror
   seamlessly and pan by wallScroll — the identical offset the wall
   dressing uses, so the whole wall plane moves as one. */
function drawCorridor(ctx,alpha){ const img=IMG['assets/corridor.webp'];
 if(!img||!img.complete||!img.naturalWidth)return;
 const src=bgCorridor(img),aspect=img.naturalWidth/img.naturalHeight;
 const J=corridorJunction(),topY=L.stageTop-(J-L.stageTop)*.18,wallH=J-topY;
 const tileW=wallH/.855*aspect,focusX=scene().focusX,pan=scene().wallScroll;
 const base=focusX-VW/2-(tileW-VW)/2+Math.min(300,Math.max(0,(tileW-VW)/2));
 const left=focusX-VW,right=focusX+VW,sw=src.width,sh=src.height;
 const k0=Math.floor((left-base+pan)/tileW);
 ctx.globalAlpha=alpha;
 for(let k=k0;base+k*tileW-pan<right;k++){
  const x=base+k*tileW-pan; // 1px overlap so tile seams never show a hairline
  const parts=[[0,0,sw,sh*.855,topY,wallH],[0,sh*.855,sw,sh*.145,J-1,VH+61-J]];
  if(((k%2)+2)%2===1){ctx.save();ctx.translate(x+tileW+.5,0);ctx.scale(-1,1);
   for(const [sx,sy,sw2,sh2,dy,dh] of parts)ctx.drawImage(src,sx,sy,sw2,sh2,0,dy,tileW+1,dh);
   ctx.restore();}
  else for(const [sx,sy,sw2,sh2,dy,dh] of parts)
   ctx.drawImage(src,sx,sy,sw2,sh2,x-.5,dy,tileW+1,dh); }
 ctx.globalAlpha=1; }
function roomHall(room){ return IMG[room.type==='boss'?'assets/boss-hall.webp'
  :['curio','treasure','rest'].includes(room.type)?'assets/deep-hall.webp'
  :EXP.tier>=3?'assets/deep-winter.webp':'assets/hall.webp']||IMG['assets/hall.webp']; }
/* The room painting's own pixels under a screen rect, mapped exactly as
   drawCover places the (sharp, boost 1.08) painting at this pan. Used to
   grade doors into the wall they stand in. Sub-rect drawImage only, so the
   cost is the size of the door, not of the painting. */
function paintingSlice(ctx,roomId,pan,rx,ry,rw,rh){
 const img=roomHall(EXP.map.rooms[roomId]);
 if(!img||!img.complete||!img.naturalWidth)return false;
 const src=bgSharp(img),aspect=img.naturalWidth/img.naturalHeight;
 let w=Math.max(VW,VH*aspect)*1.08,h=w/aspect; if(h<VH){h=VH*1.08;w=h*aspect;}
 const y=VH-h,ya=Math.max(ry,y),yb=Math.min(ry+rh,y+h); if(yb<=ya)return false;
 const base=scene().focusX-VW/2-(w-VW)/2+Math.min(300,Math.max(0,(w-VW)/2));
 const sw=src.width,sh=src.height,g0=(ya-y)/h*sh,gh=(yb-ya)/h*sh;
 let k=Math.floor((rx-base+pan)/w);
 for(let n=0;n<4;n++,k++){ const tx=base+k*w-pan; if(tx>=rx+rw)break;
  const a=Math.max(rx,tx),b=Math.min(rx+rw,tx+w); if(b<=a)continue;
  let f0=(a-tx)/w,f1=(b-tx)/w; const mir=((k%2)+2)%2===1;
  if(mir){ const q=f0; f0=1-f1; f1=1-q; }
  ctx.save(); if(mir){ ctx.translate(a+b,0); ctx.scale(-1,1); }
  ctx.drawImage(src,f0*sw,g0,(f1-f0)*sw,gh,a,ya,b-a,yb-ya); ctx.restore(); }
 return true; }
function drawBG(ctx,t,dt){ const s=scene();
 if(isExterior()){ drawExteriorBG(ctx,t,dt); return; }
 /* Two backgrounds, crossfaded by walk progress (corridorA is driven
    from the walk tween, not wall-clock, so tap-to-hurry stays in sync):
    the ROOM painting while standing in a room, in combat or at a
    curio; the CORRIDOR wall painting while travelling between rooms.
    Through the departure and arrival beats the room painting scrolls
    at wall-plane velocity, locked to its doors (see roomPan): the
    origin room recedes behind the party, the destination room
    approaches from ahead and settles with them. Mid-walk, under the
    opaque corridor, the room painting underneath swaps from origin
    to destination, so the arrival crossfade reveals the new room —
    no pop at either end. */
 const corrA=clamp(s.corridorA||0,0,1);
 const roomId=(s.transit&&s.transit.p>=.5)?s.transit.to:EXP.room;
 const room0=EXP.map.rooms[roomId];
 const hall=roomHall(room0);
 // sharp while travelling, crossfading to the blurred backdrop for
 // decision states, both at the same scroll offset so the crossfade
 // never shifts the world sideways
 const blurA=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0));
 const rPan=roomPan(s); // painting locked to its doors, wall velocity
 if(corrA<1){ if(blurA<1)drawCover(ctx,hall,rPan,0.96,1.08,true);
  if(blurA>0)drawCover(ctx,hall,rPan,0.96*blurA,1.08); }
 if(corrA>0)drawCorridor(ctx,corrA); // wall plane, horizon-anchored
 ctx.fillStyle='rgba(8,14,24,.18)'; ctx.fillRect(-VW,-240,VW*3,VH+480);
 // room character: a colour wash + silhouette props per room type,
 // fading out with the room painting as the corridor takes over.
 // Every overlay layer feathers to transparent at its edges — no layer may
 // end in a hard-edged rectangle over the painting.
 const room=room0,roomA=1-corrA;
 bgWash(ctx,room,roomA);
 bgRoomProps(ctx,room,roomA,rPan);
 bgFloorLight(ctx);
 bgCorridorDressing(ctx,s,corrA);
 bgFloorSeams(ctx,s);
 /* Lantern dip: while either crossfade runs, the BACKGROUND (only the
    background — party and lantern light are untouched; doors and room
    objects scroll and fade with their room painting, drawn after
    this) sinks
    briefly into shadow, as if passing through an unlit stretch. It
    masks the moment both paintings are visible at once, which no
    amount of luminance matching fully hides. Driven by travelled
    distance in walkTravel, so tap-to-hurry stays in sync. */
 if(s.bgDip>0){ ctx.fillStyle=`rgba(2,4,8,${clamp(s.bgDip,0,.4)})`;
  ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgFog(ctx,t,s,corrA);
 bgEdgeVignette(ctx);
 bgMoonlight(ctx,s);
 bgSnow(s,dt);
}
/* Colour wash over the room painting, by room type; fades with the room. */
function bgWash(ctx,room,roomA){
 const wash={entrance:'90,120,170',battle:'150,60,50',curio:'60,150,140',treasure:'200,160,70',
  rest:'220,150,80',boss:'130,90,200',empty:'80,100,140'}[room.type]||'80,100,140';
 const wg=ctx.createLinearGradient(0,0,0,VH);
 wg.addColorStop(0,`rgba(${wash},0)`);
 wg.addColorStop(clamp((L.stageTop+70)/VH,0,1),`rgba(${wash},${.07*roomA})`);
 wg.addColorStop(clamp((L.stageTop+(L.stageBot-L.stageTop)*.6)/VH,0,1),`rgba(${wash},${.025*roomA})`);
 wg.addColorStop(clamp(L.stageBot/VH,0,1),`rgba(0,0,0,${.10*roomA})`);
 wg.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=wg;ctx.fillRect(-VW,-240,VW*3,VH+480);
}
/* Silhouette props belonging to the room painting (portraits, coats, chains), panned with it. */
function bgRoomProps(ctx,room,roomA,rPan){
 ctx.save();ctx.globalAlpha*=roomA;ctx.strokeStyle='rgba(5,8,13,.30)';
 const propY=L.stageTop+(L.stageBot-L.stageTop)*.16;
 // room props belong to the room painting: same pan (rPan), wrapped
 // at the edges, so they scroll away / approach with it and its doors
 const wrapX=(base,period)=>((base%period)+period)%period;
 if(room.type==='curio'||room.type==='treasure'){ // dim portraits, feathered into the wall — no hard rectangle outlines
  for(let i=0;i<4;i++){const fx=wrapX(VW*(.14+i*.24)+((room.id*37+i*53)%40)-rPan,VW+200)-100;
   const pg=ctx.createRadialGradient(fx+27,propY+36,6,fx+27,propY+36,58);
   pg.addColorStop(0,'rgba(10,15,24,.15)');pg.addColorStop(.72,'rgba(10,15,24,.07)');
   pg.addColorStop(1,'rgba(10,15,24,0)');
   ctx.fillStyle=pg;ctx.save();ctx.translate(fx+27,propY+36);ctx.scale(.62,1.15);
   ctx.beginPath();ctx.arc(0,0,54,0,6.283);ctx.fill();ctx.restore();
   ctx.fillStyle='rgba(201,164,92,.05)';
   ctx.beginPath();ctx.ellipse(fx+27,propY+30,13,17,0,0,6.283);ctx.fill();} }
 else if(room.type==='rest'||room.type==='entrance'){ // hanging coats / curtains
  const cg3=ctx.createLinearGradient(0,propY-16,0,propY+58);
  cg3.addColorStop(0,'rgba(5,8,13,.20)');cg3.addColorStop(1,'rgba(5,8,13,.04)');
  ctx.fillStyle=cg3;
  for(let i=0;i<5;i++){const fx=wrapX(VW*(.1+i*.2)-rPan,VW+180)-90;
   ctx.beginPath();ctx.moveTo(fx,propY-16);ctx.lineTo(fx+16,propY+58);ctx.lineTo(fx+32,propY-16);ctx.closePath();ctx.fill();} }
 else if(room.type==='battle'||room.type==='boss'){ // chains from the dark above
  ctx.lineWidth=3;
  for(let i=0;i<4;i++){const fx=wrapX(VW*(.16+i*.23)+((room.id*29+i*41)%36)-rPan,VW+200)-100;
   ctx.beginPath();ctx.moveTo(fx,L.stageTop);
   ctx.quadraticCurveTo(fx+14,propY+40,fx+4,propY+86);ctx.stroke();
   ctx.beginPath();ctx.arc(fx+4,propY+94,7,0,6.283);ctx.stroke();} }
 ctx.restore();
}
/* Floor shading, light pool and stage spotlight for each formation floor. */
function bgFloorLight(ctx){
 // floor sheen + scrolling stone seams (both formation floors in portrait)
 const floors=PORTRAIT?[EFLOOR+34,FLOOR]:[FLOOR];
 for(const fl of floors){
  // feathered at both ends: a soft floor shadow, never a dark band with a cut edge.
  // The party floor's shading runs on to the bottom of the screen: when the
  // dock compacts (enemy turn, walking) that foreground is painted stage,
  // not an empty black box.
  const fgBot=fl===FLOOR?Math.max(fl+110,VH+40):fl+110;
  const fg=ctx.createLinearGradient(0,fl-80,0,fgBot);
  fg.addColorStop(0,'rgba(6,10,16,0)'); fg.addColorStop(clamp(80/(fgBot-fl+80),0,1),'rgba(4,7,12,.40)');
  fg.addColorStop(clamp(150/(fgBot-fl+80),0,1),'rgba(4,7,12,.30)');
  fg.addColorStop(1,fl===FLOOR?'rgba(5,6,9,.52)':'rgba(4,7,12,0)');
  ctx.fillStyle=fg; ctx.fillRect(-VW,fl-80,VW*3,fgBot-fl+80);
  // warm light pool on the ground where the line stands
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl+6);ctx.scale(1,.16);
  const pool=ctx.createRadialGradient(0,0,10,0,0,VW*.54);
  pool.addColorStop(0,'rgba(255,196,110,.17)');pool.addColorStop(.55,'rgba(255,180,90,.08)');
  pool.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=pool;ctx.beginPath();ctx.arc(0,0,VW*.54,0,6.283);ctx.fill();ctx.restore();
  // stage spotlight behind the line itself: a warm lift against the cool,
  // darkened backdrop so figures stand out as one readable group
  ctx.save();ctx.globalCompositeOperation='screen';
  ctx.translate(VW/2,fl-L.sprite*.40);ctx.scale(1,.62);
  const back=ctx.createRadialGradient(0,0,10,0,0,VW*.56);
  back.addColorStop(0,'rgba(255,190,100,.14)');back.addColorStop(.55,'rgba(255,172,82,.05)');
  back.addColorStop(1,'rgba(255,170,80,0)');
  ctx.fillStyle=back;ctx.beginPath();ctx.arc(0,0,VW*.56,0,6.283);ctx.fill();ctx.restore();
 }
}
