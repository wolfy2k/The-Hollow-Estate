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
