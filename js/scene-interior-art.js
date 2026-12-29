/* The Hollow Estate · js/scene-interior-art.js
   Baked art of the estate rooms: plaster, panelling, beams, floor and the room cache. Drawn once per room, then only moved.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const INT_INK='#07090d';
/** Palettes: wall top/middle/bottom, pattern ink, panelling, floor light/dark; `board` = floorboards, `stone` = block walls under a
 *  vault, `cloth` = curtains, `ice` = icicles. @type {Record<string,any>} */
const INT_PAL={
 hall:{w:['#1d2733','#34424f','#2a3440'],pat:'#8ea6b4',wood:['#3a2a1f','#241911','#5a4230'],tile:['#4a5360','#272e39'],rug:'#4a1d24',
  cloth:['#4d1c25','#22101a'],ice:1},
 gallery:{w:['#231d25','#43343b','#31272f'],pat:'#b08a7c',wood:['#352720','#1f1612','#533c2e'],tile:['#3d332b','#322923'],board:1,
  cloth:['#4d1c25','#22101a'],ice:1},
 library:{w:['#17211f','#30403a','#222e2a'],pat:'#8ba58f',wood:['#35251b','#1f150f','#5a402c'],tile:['#3b2f25','#2f261e'],
  board:1,rug:'#20362d',cloth:['#23402f','#101e18'],ice:.5},
 vault:{stone:[78,86,99],wood:['#2b313b','#191d24','#4a525e'],tile:['#3e4650','#2b313a'],ice:0},
 servants:{w:['#2b241d','#574c3e','#40372c'],wood:['#44311f','#291c12','#6a4c33'],tile:['#463726','#382c1f'],board:1,
  cloth:['#54472f','#2a2318'],ice:.15},
 steward:{w:['#190d12','#421a24','#2b1219'],pat:'#c9a45c',wood:['#2c1b17','#170e0c','#553627'],tile:['#4b3f44','#16141a'],rug:'#45101a',
  cloth:['#3c0f19','#17070c'],ice:.4},
 empty:{w:['#1f2731','#414c58','#2f3944'],pat:'#a5b6c6',wood:['#33302e','#201e1d','#4d4843'],tile:['#403c38','#34302d'],board:1,ice:1.4}};
const _intArt=new Map(),_intParts=new Map();
function intCanvas(w,h,S){ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w*S));
 c.height=Math.max(1,Math.ceil(h*S));
 const q=c.getContext('2d'); q.scale(S,S); return{c,q}; }
/** Small LRU for the layers several rooms share. */
function intPart(key,n,make){ let a=_intParts.get(key); if(a){ _intParts.delete(key); _intParts.set(key,a); return a; }
 a=make(); _intParts.set(key,a); if(_intParts.size>n)_intParts.delete(_intParts.keys().next().value); return a; }
function intRes(){ return Math.min(1.5,Math.max(1,devicePixelRatio||1)); }
/** Floor and side walls: the same for every room of one look. */
function* intShared(part,g,look){ const era=ROOM_ERA.n,S=intRes(),key=part+'|'+g.key+look;
 if(_intParts.has(key))return intPart(key,26,null);
 const a=yield* (part==='floor'?intFloorArt(g,look,S):intSideArt(g,look,part==='left'?-1:1,S)); yield;
 return era===ROOM_ERA.n?intPart(key,26,()=>a):a; }
/** All baked layers of a room as entered from `back`: from the cache, else painted now, or what is left of it. */
function intRoomArt(roomId,back){ const k=intRoomKey(roomId,back),a=_intArt.get(k.key);
 if(a){ _intArt.delete(k.key); _intArt.set(k.key,a); return a; }
 aheadLate('room '+roomId,_intJobs.has(k.key),/^room:/); for(const _ of intRoomJob(k)); return _intArt.get(k.key); }
/** The one painting of a room that is under way: begun ahead (intAhead), finished by whoever needs it. */
const _intJobs=/** @type {Map<string,any>} */(new Map());
const ROOM_ERA={n:0}; // up by one when a picture sheet came late: a job begun before that is not kept
function intRoomJob(k){ let j=_intJobs.get(k.key); if(j)return j;
 if(_intJobs.size>8)_intJobs.clear(); _intJobs.set(k.key,j=intRoomSteps(k)); return j; }
function intRoomKey(roomId,back){ const g=intGeo(),r=EXP.map.rooms[roomId],look=intLook(r),seed=intSeed(roomId);
 const doors=intDoors(roomId,back),onWall=doors.filter(d=>d.kind==='wall'),ahead=doors.some(d=>d.kind!=='back');
 return{key:[g.key,look,seed,onWall.map(d=>d.x+':'+d.w).join(),ahead].join('|'),g,look,seed,onWall,ahead}; }
function* intRoomSteps({key,g,look,seed,onWall,ahead}){ const era=ROOM_ERA.n;
 const floor=yield* intShared('floor',g,look),left=yield* intShared('left',g,look),right=yield* intShared('right',g,look);
 const S=intRes(),W=g.xR-g.xL,wall=intCanvas(W,g.J-g.T+2,S),/** @type {any} */ out={wins:[],flames:[],glints:[],wheel:null};
 const plan=intPlan(g,look,seed,onWall,!ahead);
 yield* intWallBase(wall.q,W,g,look,seed); yield; for(const it of plan){ intItem(wall.q,g,look,it,out); yield; }
 intWallFinish(wall.q,W,g,seed,INT_PAL[look].ice); yield;
 const near=intNearArt(g,look,seed,plan,S); out.flames.push(...near.flames); yield;
 const a={look,seed,wall:wall.c,wins:out.wins,flames:out.flames,glints:out.glints,wheel:out.wheel,guest:out.guest||null,near,
  pool:INT_PAL[look].rock?yield* minePool(g,look,seed,wall.c,S):null,
  floor,left,right};
 if(era!==ROOM_ERA.n)return; _intArt.set(key,a); if(_intArt.size>10)_intArt.delete(_intArt.keys().next().value); _intJobs.delete(key); }
/** Paint a room before it is entered from `back`, as a job of scene-ahead.js: it stands the same in a fight and out of it.
 *  A layout that changed meanwhile (a turned phone) starts it anew. */
function intAhead(roomId,back){ let it=/** @type {any} */(null),gk='';
 aheadJob('room:'+roomId,ms=>{ if(!EXP||EXP.combat)return true;
  const g=intGeo(),end=performance.now()+ms; if(gk!==g.key){ gk=g.key; it=intAheadSteps(roomId,back,g); }
  do{ if(it.next().done)return true; }while(performance.now()<end); return false; }); }
function* intAheadSteps(roomId,back,g){ const k=intRoomKey(roomId,back); if(!_intArt.has(k.key))yield* intRoomJob(k);
 const a=_intArt.get(k.key); if(a&&a.wins.length){ intOutsideArt(g); yield; } intFrontArt(g); yield;
 for(const d of intDoors(roomId,back)){ if(d.kind==='wall')intDoorParts(d.w,d.h);
  else intSideDoor(g,d,intDoorOpen(d,d.id==null?null:EXP.map.rooms[d.id],scene())); yield; } }

/* ---- texture ---- */
/** @type {HTMLCanvasElement|null} */
let _intGrain=null;
onCanvasesLost(()=>{ _intArt.clear(); _intParts.clear(); _intGrain=null; });
/** Smooth value noise on an n×n lattice that wraps at N px. */
function intNoise(n,N,sd){ const v=new Float32Array(n*n); for(let i=0;i<v.length;i++)v[i]=extHash(i*1.37+sd);
 return(x,y)=>{ const fx=x*n/N,fy=y*n/N,x0=fx|0,y0=fy|0,u=fx-x0,w=fy-y0,a=u*u*(3-2*u),b=w*w*(3-2*w);
  const at=(i,j)=>v[(j%n)*n+i%n];
  return(at(x0,y0)*(1-a)+at(x0+1,y0)*a)*(1-b)+(at(x0,y0+1)*(1-a)+at(x0+1,y0+1)*a)*b; }; }
/** 256 px tile of mottled grey: multiplied over plaster, wood and stone so no surface is a flat fill. */
function intGrain(){ if(_intGrain)return _intGrain;
 const N=256,{c,q}=intCanvas(N,N,1),im=q.createImageData(N,N),d=im.data,A=intNoise(6,N,3),B=intNoise(21,N,11),D=intNoise(64,N,29);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const i=(y*N+x)*4;
  const k=clamp(96+200*(.46*A(x,y)+.3*B(x,y)+.16*D(x,y)+.08*extHash(x*.71+y*13.3)),0,255);
  d[i]=d[i+1]=d[i+2]=k; d[i+3]=255; }
 q.putImageData(im,0,0); _intGrain=c; return c; }
function intTexture(q,x,y,w,h,a){ q.save(); q.globalAlpha=a; q.globalCompositeOperation='multiply';
 const p=q.createPattern(intGrain(),'repeat'); if(p){ q.fillStyle=p; q.fillRect(x,y,w,h); } q.restore(); }
/** Linear gradient fill of a rectangle: stops [[at,colour],...] from (x0,y0) to (x1,y1). */
function intFade(q,x,y,w,h,x0,y0,x1,y1,stops){ const f=q.createLinearGradient(x0,y0,x1,y1);
 stops.forEach(([a,c])=>f.addColorStop(a,c)); q.fillStyle=f; q.fillRect(x,y,w,h); }

/* ---- walls ---- */
/** Plain wall, full width: plaster with a faded pattern, beams above, panelling below (wall px: y 0 = g.T). The stuff it is made of:
 *  scene-room-walls.js. */
function* intWallBase(q,W,g,look,seed){ const p=INT_PAL[look]; if(p.rock){ yield* mineWall(q,W,g,p,seed); return; }
 const H=g.J-g.T,top=g.top-g.T,rail=H-g.U*.27;
 if(p.stone)wallStone(q,W,H,p.stone,seed); else wallPlaster(q,W,H,top,rail,p,g.U,seed);
 yield;
 for(let i=0;i<W/22;i++){ const x=extHash(seed+i*2.1)*W,y=top+extHash(seed+i*4.7)*(rail-top),rr=24+extHash(i*9.1+seed)*74;
  const m=q.createRadialGradient(x,y,1,x,y,rr),c=extHash(i*6.3)>.4?'6,9,14,.26':'170,190,205,.07'; // damp and bleached stains
  m.addColorStop(0,`rgba(${c})`); m.addColorStop(1,`rgba(${c.replace(/,[^,]*$/,',0')})`);
  q.fillStyle=m; q.fillRect(x-rr,y-rr,rr*2,rr*2); }
 yield; if(p.stone){ wallVault(q,W,top,p.stone,g.U); return; }
 wallPanel(q,W,rail,H,p.wood,seed); wallBeam(q,W,top,p.wood,g.U); }
/** Faded damask, worn away in patches. */
function intPattern(q,W,y0,y1,col,U){ const st=clamp(U*.1,22,46),r=st*.3; q.save(); q.strokeStyle=col; q.fillStyle=col; q.lineWidth=1.1;
 for(let y=y0+st*.7,j=0;y<y1;y+=st*.86,j++)for(let x=(j%2)*st/2;x<W+st;x+=st){
  q.globalAlpha=.07+.24*Math.max(0,extHash(Math.floor(x/170)+Math.floor(y/120)*7.7)-.3);
  q.beginPath(); q.moveTo(x,y-r*1.25); q.quadraticCurveTo(x+r*.9,y-r*.2,x,y+r*.9); q.quadraticCurveTo(x-r*.9,y-r*.2,x,y-r*1.25); q.fill();
  q.beginPath(); for(const s of [-1,1]){ q.moveTo(x,y+r*.9); q.bezierCurveTo(x+s*r*1.5,y+r*.6,x+s*r*1.3,y-r*.7,x+s*r*.7,y-r*.5);
  } q.stroke(); }
 q.restore(); }
/** After the furniture: icicles on the beam and corner shadows, so the wall reads as one lit surface. */
function intWallFinish(q,W,g,seed,ice){ const top=g.top-g.T+g.U*.07;
 for(let i=0;i<W/34;i++){ if(extHash(seed+i*1.9)>.55*ice)continue; const x=i*34+extHash(i+seed)*24,l=8+extHash(i*3.1+seed)*g.U*.11;
  const ig=q.createLinearGradient(0,top,0,top+l); ig.addColorStop(0,'rgba(196,220,242,.5)'); ig.addColorStop(1,'rgba(214,234,252,.12)');
  q.fillStyle=ig; q.beginPath(); q.moveTo(x-3.4,top-1); q.lineTo(x+3.4,top-1); q.lineTo(x+.4,top+l); q.closePath(); q.fill(); }
 intWallShade(q,W,g); }
/** The shadows in the wall's corners and at its foot, over what is painted there (never over the window openings). */
function intWallShade(q,W,g){ const H=g.J-g.T; q.globalCompositeOperation='source-atop';
 const dark=[[0,'rgba(2,3,7,.6)'],[1,'rgba(2,3,7,0)']],cw=W*.13;
 intFade(q,0,0,cw,H+2,0,0,cw,0,dark); intFade(q,W-cw,0,cw,H+2,W,0,W-cw,0,dark);
 intFade(q,0,H-g.U*.1,W,g.U*.1+2,0,H,0,H-g.U*.1,dark);
 q.globalCompositeOperation='source-over'; }
/** Side wall: the same wall run into depth, darker the nearer it comes to the camera. */
function* intSideArt(g,look,side,S){ const W=520,f=intCanvas(W,g.J-g.T,1.5);
 yield* intWallBase(f.q,W,g,look,side<0?17:29); yield;
 const ext=(side<0?g.xL:VW-g.xR)+VW*.34,d=side<0?g.C-g.xL:g.xR-g.C,s1=1+((d+ext)/d-1)/g.sig;
 const a=yield* intOntoSide(f.c,g,side,1,s1,g.T,g.J,S),q=a.c.getContext('2d'),w=a.c.width; q.globalCompositeOperation='source-atop';
 intFade(q,0,0,w,a.c.height,side<0?w:0,0,side<0?0:w,0,
  [[0,'rgba(3,5,9,.62)'],[.12,'rgba(3,5,9,.4)'],[.6,'rgba(3,5,9,.74)'],[1,'rgba(3,5,9,.95)']]);
 return a; }

/* ---- floor ---- */
/** Worn tiles or boards in perspective, with grime, frost and the wall's contact shadow. */
function* intFloorArt(g,look,S){ if(INT_PAL[look].rock)return yield* mineFloor(g,look,S);
 const p=INT_PAL[look],mx=VW*.34,x=-mx,w=VW+mx*2,y=g.J-1,h=VH+64-y,{c,q}=intCanvas(w,h,S);
 q.translate(-x,-y); yield* intTiles(q,g,p,S,x,y,w,h);
 if(p.rug)intRunner(q,g,p.rug); yield;
 for(let i=0;i<30;i++){ const rr=30+extHash(i*6.1)*100,f=q.createRadialGradient(0,0,2,0,0,rr),c2=i%3?'3,5,9,.26':'190,215,240,.12';
  f.addColorStop(0,`rgba(${c2})`); f.addColorStop(1,`rgba(${c2.replace(/,[^,]*$/,',0')})`);
  q.save(); q.translate(x+extHash(i*8.7+2)*w,y+8+extHash(i*3.9)*h); q.scale(1,.24); q.fillStyle=f;
  q.beginPath(); q.arc(0,0,rr,0,6.283); q.fill(); q.restore(); }
 intFade(q,x,y,w,h,0,y,0,y+(FLOOR-g.J)*.5+10,[[0,'rgba(2,3,7,.78)'],[1,'rgba(2,3,7,0)']]);
 intFade(q,x,FLOOR+10,w,VH+64-FLOOR,0,FLOOR+10,0,VH+60,[[0,'rgba(3,4,8,0)'],[1,'rgba(3,4,8,.72)']]);
 return{c,x,y,w,h}; }
/** Worn flags in two tones, or boards: the picture of it laid down in perspective, then the room's colours. */
function* intTiles(q,g,p,S,x,y,w,h){ const wood=!!p.board,cw=PORTRAIT?24:78,dz=PORTRAIT?.07:.062;
 yield* floorLay(q,g,wood?'boards':'tiles',cw,dz,S,x,y,w,h);
 if(wood){ wallWash(q,x,y,w,h,y,y+h,[[0,p.tile[0]],[1,p.tile[0]]],2); return; }
 const X=(u,s)=>g.C+u*g.spr(s),sM=g.sAt(VH+66),nU=Math.ceil(VW*.9/cw)+2; q.save(); q.globalCompositeOperation='multiply';
 for(const k of [0,1]){ q.beginPath(); // all flags of one tone at once: no seam between them
  for(let r=0,z=1;z>1/sM-dz&&z>.02;r++,z-=dz){ const s0=1/z,s1=Math.min(sM*1.1,1/Math.max(.02,z-dz)),y0=g.yAt(s0),y1=g.yAt(s1);
   for(let i=-nU;i<nU;i++){ if(((i+r)&1)!==k)continue; const u0=i*cw,u1=u0+cw;
    q.moveTo(X(u0,s0),y0); q.lineTo(X(u1,s0),y0); q.lineTo(X(u1,s1),y1); q.lineTo(X(u0,s1),y1); q.closePath(); } }
  q.fillStyle=intMix(hexRGB(p.tile[k]),2.1); q.fill(); }
 q.restore(); }
/** A threadbare runner along the party's line. */
function intRunner(q,g,col){ if(PORTRAIT)floorRug(q,FLOOR-30,FLOOR+26,col);
 else floorRug(q,g.yAt(1+(g.sF-1)*.72),g.yAt(1+(g.sF-1)*1.24),col); }
