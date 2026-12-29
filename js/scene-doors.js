/* The Hollow Estate · js/scene-doors.js
   Canvas door art: stone frame, timber leaves, iron, weathering and plaque (placed by scene-interior-doors.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Exits of a room; `left` = the way back (the door behind the party). */
function doorSpots(roomId=EXP.room){ const rooms=EXP.map.rooms,back=intBackId(roomId);
 return EXP.map.adj[roomId].map(id=>({id,left:id===back,dy:rooms[id].y-rooms[roomId].y})); }
/* Pointed (lancet) arch: straight jambs to the springing line, two curves meeting at the apex.
   Appends to the current path unless `fresh`. */
function doorArch(ctx,x,hw,top,DF,fresh=true){ const sp=top+hw*1.08;
 if(fresh)ctx.beginPath();
 ctx.moveTo(x-hw,DF);ctx.lineTo(x-hw,sp);
 ctx.bezierCurveTo(x-hw,sp-hw*.58,x-hw*.4,top+hw*.12,x,top);
 ctx.bezierCurveTo(x+hw*.4,top+hw*.12,x+hw,sp-hw*.58,x+hw,sp);
 ctx.lineTo(x+hw,DF);ctx.closePath(); }
function doorHash(n){ const v=Math.sin(n*91.7+17.3)*43758.5453; return v-Math.floor(v); }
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
function doorStud(g,sx,sy){
 g.fillStyle='#0c0e12'; g.beginPath(); g.arc(sx,sy,1.9,0,6.283); g.fill();
 g.fillStyle='rgba(200,205,215,.4)'; g.beginPath(); g.arc(sx-.6,sy-.6,.8,0,6.283); g.fill(); }
/** What a door says: icon, full name and short form. `sight` = doorSight: the light decides. The dock's ways say the same. */
function doorWords(r,sight){ const known=sight===2,kind=sight===1?darkKind(r):null;
 const icon=kind?kind.ic:!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆'
  :r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
 const label=kind?kind.lbl:!known?Tx('Unexplored')
  :{entrance:Tx('Entrance'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:place().strong,rest:Tx('Rest'),boss:place().bossName,empty:
    Tx('Empty')}[r.type]||Tx('Room');
 const short=kind?kind.short:!known?Tx('Unknown')
  :{entrance:Tx('Exit'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:place().chest,rest:Tx('Rest'),boss:place().bossShort,empty:
    Tx('Empty')}[r.type]||Tx('Room');
 return {icon,label,short}; }
/* Plaque above the arch (measured text, never wider than the door) and the cleared badge. */
function doorPlaque(ctx,r,sight,x,y,w,hover,rec){
  // Plaque above the arch: measured text, pill never wider than the door,
  // every plaque on the same baseline. Full name when it fits at a
  // readable size, short form next, then a measured font shrink — the
  // text is never clamped into a pill narrower than itself.
  const {icon,label,short}=doorWords(r,sight);
  const fitPlaque=(txt,base,ic='')=>{ ctx.font=`700 ${base}px Cinzel,serif`;
   const mw=ctx.measureText(txt).width+(ic?base*1.3+4:0);
   if(mw+16<=w)return{txt,ic,fs:base,tw:mw+16};
   const fs=base*(w-16)/mw;
   return fs>=10.5?{txt,ic,fs,tw:w}:null; };
  let plaque=fitPlaque(label,13.5,icon)||fitPlaque(short,13,icon)
   ||fitPlaque(short,12.5);
  if(!plaque){ // extreme crowding (5+ exits on a narrow phone): icon only
   plaque={txt:'',ic:icon,fs:13,tw:Math.min(w,35)}; }
  ctx.font=`700 ${plaque.fs}px Cinzel,serif`;ctx.textAlign='center';
  ctx.save(); // plaque+badge share the door's room alpha (set above)
  ctx.globalAlpha=ctx.globalAlpha/(1-.65*rec)*clamp(1-rec*1.8,0,1); // receded doors carry no plaque
  if(ctx.globalAlpha>.02){
  const py=Math.max(L.stageTop+3,y-34);
  tagPlate(ctx,x-plaque.tw/2,py,plaque.tw,23,hover);
  const col=hover?'#fff':'#e8dcc0',is=plaque.ic?plaque.fs*1.3:0,gap=is&&plaque.txt?4:0; ctx.fillStyle=col;
  if(is)drawWayMark(ctx,plaque.ic,x-(is+gap+ctx.measureText(plaque.txt).width)/2,py+11.5,is,col);
  ctx.fillText(plaque.txt,x+(is+gap)/2,py+16);
  if(r.cleared&&r.visited){ // cleared badge: a pale disc with a dark tick,
   // readable by shape and brightness alone, never by hue
   const by=y+w*.54+14; // below the springing line: inside the pointed arch, not out on the wall
   ctx.fillStyle='#eef4e8';ctx.beginPath();ctx.arc(x+w/2-11,by,9,0,6.283);ctx.fill();
   ctx.strokeStyle='rgba(10,14,20,.85)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle='#14240f';ctx.font='900 12px Cinzel,serif';
   ctx.fillText('✓',x+w/2-11,by+4.5);} }
  ctx.restore();
}
