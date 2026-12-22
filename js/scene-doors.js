/* The Hollow Estate — Ještěd · js/scene-doors.js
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
/* Plaque above the arch (measured text, never wider than the door) and the cleared badge. */
function doorPlaque(ctx,r,sight,x,y,w,hover,rec){ const known=sight===2,kind=sight===1; // doorSight: the light decides
  // Plaque above the arch: measured text, pill never wider than the door,
  // every plaque on the same baseline. Full name when it fits at a
  // readable size, short form next, then a measured font shrink — the
  // text is never clamped into a pill narrower than itself.
  const grp=r.type==='battle'||r.type==='boss'?0:r.type==='curio'||r.type==='treasure'?1:2; // Flickering: the kind only
  const icon=kind?['⚔','✧','·'][grp]:!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆'
   :r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const label=kind?[Tx('Foes'),Tx('Something glints'),Tx('A room')][grp]:!known?Tx('Unexplored')
   :{entrance:Tx('Entrance'),battle:Tx('Battle'),curio:Tx('Curio'),treasure:place().strong,rest:Tx('Rest'),boss:place().bossName,empty:
     Tx('Empty')}[r.type]||Tx('Room');
  const short=kind?[Tx('Foes'),Tx('Glint'),Tx('Room')][grp]:!known?Tx('Unknown')
   :{entrance:Tx('Exit'),battle:Tx('Battle'),curio:Tx('Curio'),treasure:place().chest,rest:Tx('Rest'),boss:place().bossShort,empty:
     Tx('Empty')}[r.type]||Tx('Room');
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
