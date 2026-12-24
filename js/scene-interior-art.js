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
 empty:{w:['#1f2731','#414c58','#2f3944'],pat:'#a5b6c6',wood:['#33302e','#201e1d','#4d4843'],tile:['#403c38','#34302d'],board:1,ice:1.4},
 cellar:{stone:[82,76,66],wood:['#2c2822','#1a1714','#4b443a'],tile:['#3a3731','#282622'],ice:0}};
const _intArt=new Map(),_intParts=new Map();
function intCanvas(w,h,S){ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w*S));
 c.height=Math.max(1,Math.ceil(h*S));
 const q=c.getContext('2d'); q.scale(S,S); return{c,q}; }
/** Small LRU for the layers several rooms share. */
function intPart(key,n,make){ let a=_intParts.get(key); if(a){ _intParts.delete(key); _intParts.set(key,a); return a; }
 a=make(); _intParts.set(key,a); if(_intParts.size>n)_intParts.delete(_intParts.keys().next().value); return a; }
function intRes(){ return Math.min(1.5,Math.max(1,devicePixelRatio||1)); }
/** Floor and side walls: the same for every room of one look. @returns {Generator<void,any>} */
function* intShared(part,g,look){ const S=intRes(),key=part+'|'+g.key+look; if(_intParts.has(key))return intPart(key,26,null);
 const a=part==='floor'?intFloorArt(g,look,S):yield* intSideArt(g,look,part==='left'?-1:1,S);
 return intPart(key,26,()=>a); }

/* ---- a room is painted ahead of need, a few ms at a time ---- */
/** What the picture of a room entered from `back` depends on. */
function intRoomSpec(roomId,back){ const g=intGeo(),look=intLook(EXP.map.rooms[roomId]),seed=intSeed(roomId),doors=intDoors(roomId,back);
 const onWall=doors.filter(d=>d.kind==='wall'),ahead=doors.some(d=>d.kind!=='back');
 return{g,look,seed,doors,onWall,ahead,key:[g.key,look,seed,onWall.map(d=>d.x+':'+d.w).join(),ahead].join('|')}; }
/** Paint all layers of that room, giving way after each piece. @returns {Generator<void,any>} */
function* intRoomJob(spec){ const {g,look,seed,doors,onWall,ahead,key}=spec;
 const S=intRes(),W=g.xR-g.xL,wall=intCanvas(W,g.J-g.T+2,S);
 const /** @type {any} */ out={wins:[],flames:[],glints:[],wheel:null},plan=intPlan(g,look,seed,onWall,!ahead);
 intWallBase(wall.q,W,g,look,seed); yield; for(const it of plan){ intItem(wall.q,g,look,it,out); yield; }
 intWallFinish(wall.q,W,g,seed,INT_PAL[look].ice); yield;
 const near=intNearArt(g,look,seed,plan,S); out.flames.push(...near.flames); yield;
 const pool=INT_PAL[look].rock?minePool(g,look,seed,wall.c,S):null; yield;
 const floor=yield* intShared('floor',g,look); yield; const left=yield* intShared('left',g,look),right=yield* intShared('right',g,look);
 for(const d of doors){ yield; if(d.kind==='wall')intDoorParts(d.w,d.h,intDoorSeed(d));
  else intSideDoor(g,d,intDoorShut(d,scene()),intDoorSeed(d),true); }
 const a={key,look,seed,wall:wall.c,wins:out.wins,flames:out.flames,glints:out.glints,wheel:out.wheel,near,pool,floor,left,right};
 _intArt.set(key,a); if(_intArt.size>7)_intArt.delete(_intArt.keys().next().value);
 return a; }
/** Paint a job to its end, now. */
function intFinish(job){ let r; do r=job.next(); while(!r.done); return r.value; }
/** All layers of a room as entered from `back`, painted on the spot if need be. */
function intRoomArt(roomId,back){ return intSpecArt(intRoomSpec(roomId,back)); }
function intSpecArt(k){ const a=_intArt.get(k.key); if(a){ _intArt.delete(k.key); _intArt.set(k.key,a); return a; }
 const j=INT_JOBS.get(k.key); INT_JOBS.delete(k.key); return intFinish(j?j.job:intRoomJob(k)); }
/** Rooms being painted. now: it is on stage or the party walks there.
 * @type {Map<string,{job:Generator<void,any>,now:boolean,geo:string}>} */
const INT_JOBS=new Map(); let intPumping=false;
function intWant(k,now){ if(_intArt.has(k.key))return; const j=INT_JOBS.get(k.key); if(j){ j.now=j.now||now; return; }
 INT_JOBS.set(k.key,{job:intRoomJob(k),now,geo:k.g.key}); if(!intPumping){ intPumping=true; intPump(); } }
/** Paint a little in the browser's next idle moment (a phone with none gets 3-5 ms anyway); jobs for a stage that has changed go. */
function intPump(){ const w=/** @type {any} */(window),soon=()=>[...INT_JOBS.values()].find(j=>j.now);
 const run=d=>{ if(!EXP||!intOn())INT_JOBS.clear(); else for(const [k,j] of INT_JOBS)if(j.geo!==intGeo().key)INT_JOBS.delete(k);
  const j=soon()||[...INT_JOBS.values()][0]; if(!j){ intPumping=false; return; }
  const end=performance.now()+clamp(d&&d.timeRemaining?d.timeRemaining()-1:0,j.now?5:3,10);
  do{ if(j.job.next().done){ for(const [k,q] of INT_JOBS)if(q===j)INT_JOBS.delete(k); break; } }while(performance.now()<end);
  intPump(); };
 if(w.requestIdleCallback)w.requestIdleCallback(run,{timeout:soon()?60:250}); else setTimeout(run,20); } // check-ok
/** While the party stands still, the rooms next door get ready, one after another. */
function intWarm(s){ if(s.busy||s.transit||EXP.combat||INT_JOBS.size)return;
 s._intWarm=(s._intWarm||0)+1; if(s._intWarm%12)return;
 for(const id of EXP.map.adj[EXP.room].slice(0,5)){ const k=intRoomSpec(id,EXP.room); if(!_intArt.has(k.key))return intWant(k,false); } }

/** @type {{room:number,back:any,art:any,g:any}|null} */ let _intSeen=null; // the room as last shown, exactly painted
/** @type {any} */ let _intFit=null; // the same, fitted to a stage it was not painted for
/** The room's picture for this frame. When the stage moves under a room in view (a fight begins on a phone: the wall steps up),
 *  the picture there is fitted to the new lines at once and the exact one is painted meanwhile, so nobody waits for it. */
function intArtNow(room,back){ const k=intRoomSpec(room,back),o=_intSeen,g=k.g;
 if(!_intArt.has(k.key)&&o&&o.room===room&&o.back===back&&o.art.look===k.look&&o.art.seed===k.seed&&o.g.xL===g.xL&&o.g.xR===g.xR){
  intWant(k,true); if(!_intFit||_intFit.from!==o.art||_intFit.to!==g.key)_intFit=intFitted(o.art,o.g,g); return _intFit; }
 _intFit=null; const art=intSpecArt(k); _intSeen={room,back,art,g}; return art; }
/** Heights painted for geometry o, on the lines of g: the walls keep their top and foot, the floor its far edge and the screen's. */
function intFitted(a,o,g){ const k=(g.J-g.top)/(o.J-o.top),b=VH+64,f=(b-g.J)/(b-o.J),up=y=>g.top+(y-o.top)*k,down=y=>g.J+(y-o.J)*f;
 const side=W=>({...W,y:up(W.y),h:W.h*k}),lift=q=>({...q,y:up(q.y)}),n=a.near;
 return{...a,key:a.key+'~'+g.key,from:a,to:g.key,up,k,g:o,left:side(a.left),right:side(a.right),
  floor:{...a.floor,y:down(a.floor.y),h:a.floor.h*f},
  near:{...n,y:down(n.y+n.h)-n.h*k,h:n.h*k},wins:a.wins.map(q=>({...lift(q),h:q.h*k})),glints:a.glints.map(lift),
  flames:a.flames.map(q=>q.pf?{...q,y:down(q.y)}:lift(q)),wheel:a.wheel&&lift(a.wheel),pool:a.pool&&{...a.pool,h:a.pool.h*f}}; }

/* ---- texture ---- */
/** @type {HTMLCanvasElement|null} */
let _intGrain=null;
onCanvasesLost(()=>{ _intArt.clear(); _intParts.clear(); INT_JOBS.clear();
 _intSeen=_intFit=_intGrain=null; });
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
/** A jagged hairline crack running from (x,y): dark line with a pale broken edge. */
function intCrack(q,x,y,len,ang,sd){ const pts=[[x,y]]; let a=ang;
 for(let i=0;i<9;i++){ a+=(extHash(sd+i*3.3)-.5)*1.1; x+=Math.cos(a)*len/9; y+=Math.sin(a)*len/9; pts.push([x,y]); }
 const run=(o,col,lw)=>{ q.strokeStyle=col; q.lineWidth=lw; q.beginPath();
  pts.forEach((p,i)=>i?q.lineTo(p[0]+o,p[1]+o):q.moveTo(p[0]+o,p[1]+o)); q.stroke(); };
 run(1,'rgba(200,215,230,.14)',1); run(0,'rgba(4,6,10,.75)',1.3); }
/** Linear gradient fill of a rectangle: stops [[at,colour],...] from (x0,y0) to (x1,y1). */
function intFade(q,x,y,w,h,x0,y0,x1,y1,stops){ const f=q.createLinearGradient(x0,y0,x1,y1);
 stops.forEach(([a,c])=>f.addColorStop(a,c)); q.fillStyle=f; q.fillRect(x,y,w,h); }

/* ---- walls ---- */
/** Plain wall, full width: plaster with a faded pattern, beams above, panelling below (wall px: y 0 = g.T). */
function intWallBase(q,W,g,look,seed){ const p=INT_PAL[look]; if(p.rock){ mineWall(q,W,g,p,seed); return; }
 const H=g.J-g.T,top=g.top-g.T,rail=H-g.U*.27;
 if(p.stone)intStoneWall(q,W,0,H+2,p.stone,g.U,seed); else{
  intFade(q,0,0,W,H+2,0,top,0,H,[[0,p.w[0]],[.42,p.w[1]],[1,p.w[2]]]);
  if(p.pat)intPattern(q,W,top,rail,p.pat,g.U); }
 for(let i=0;i<W/18;i++){ const x=extHash(seed+i*2.1)*W,y=top+extHash(seed+i*4.7)*(rail-top),rr=14+extHash(i*9.1+seed)*54;
  const m=q.createRadialGradient(x,y,1,x,y,rr),c=extHash(i*6.3)>.4?'6,9,14,.3':'170,190,205,.1'; // damp and bleached stains
  m.addColorStop(0,`rgba(${c})`); m.addColorStop(1,`rgba(${c.replace(/,[^,]*$/,',0')})`);
  q.fillStyle=m; q.fillRect(x-rr,y-rr,rr*2,rr*2); }
 if(!p.stone)for(let i=0;i<Math.ceil(W/330);i++)
  intBrick(q,extHash(seed*1.7+i*5.9)*W,top+(rail-top)*(.12+.62*extHash(seed+i*8.3)),g.U*(.07+.08*extHash(i+seed)),seed+i);
 for(let i=0;i<W/150;i++)
  intCrack(q,extHash(seed+i*7.9)*W,top+extHash(seed+i*3.7)*(rail-top)*.7,40+extHash(i*5+seed)*90,1.2+extHash(i+seed),seed+i*11);
 intTexture(q,0,0,W,H+2,.8);
 if(p.stone){ intVaultTop(q,W,top,p.stone,g.U); return; }
 intPanelling(q,W,rail,H,p.wood,g.U,seed);
 intCornice(q,W,top,p.wood,g.U); }
/** Faded damask, worn away in patches. */
function intPattern(q,W,y0,y1,col,U){ const st=clamp(U*.1,22,46),r=st*.3; q.save(); q.strokeStyle=col; q.fillStyle=col; q.lineWidth=1.1;
 for(let y=y0+st*.7,j=0;y<y1;y+=st*.86,j++)for(let x=(j%2)*st/2;x<W+st;x+=st){
  q.globalAlpha=.07+.24*Math.max(0,extHash(Math.floor(x/170)+Math.floor(y/120)*7.7)-.3);
  q.beginPath(); q.moveTo(x,y-r*1.25); q.quadraticCurveTo(x+r*.9,y-r*.2,x,y+r*.9); q.quadraticCurveTo(x-r*.9,y-r*.2,x,y-r*1.25); q.fill();
  q.beginPath(); for(const s of [-1,1]){ q.moveTo(x,y+r*.9); q.bezierCurveTo(x+s*r*1.5,y+r*.6,x+s*r*1.3,y-r*.7,x+s*r*.7,y-r*.5);
  } q.stroke(); }
 q.restore(); }
/** A patch where the plaster fell: brick courses under a pale broken edge. */
function intBrick(q,x,y,r,sd){ const edge=()=>{ q.beginPath();
 for(let i=0;i<=16;i++){ const a=i/16*6.283,rr=r*(.72+.5*extHash(sd*3.1+(i%16)));
  const px=x+Math.cos(a)*rr*1.35,py=y+Math.sin(a)*rr*.85; if(i)q.lineTo(px,py); else q.moveTo(px,py); } q.closePath(); };
 const bh=8,bw=20,nj=Math.ceil(r*1.3/bh),ni=Math.ceil(r*2/bw)+1;
 q.save(); edge(); q.save(); q.clip(); q.fillStyle='#1a1514'; q.fillRect(x-r*2,y-r*2,r*4,r*4);
 for(let j=-nj;j<nj;j++)for(let i=-ni;i<ni;i++){ const v=extHash(i*3.7+j*9.1+sd);
  q.fillStyle=`rgb(${62+v*34|0},${42+v*22|0},${38+v*18|0})`; q.fillRect(x+i*bw+(j&1?bw/2:0)+1,y+j*bh+1,bw-2,bh-2); }
 intFade(q,x-r*2,y-r*2,r*4,r*4,0,y-r,0,y+r,
  [[0,'rgba(2,3,6,.65)'],[.5,'rgba(2,3,6,.1)'],[1,'rgba(2,3,6,.1)']]); q.restore();
 edge(); q.strokeStyle='rgba(190,200,205,.3)'; q.lineWidth=2.4; q.stroke();
 edge(); q.strokeStyle='rgba(5,7,11,.7)'; q.lineWidth=1; q.stroke(); q.restore(); }
/** Raised oak panels under a chair rail, frost creeping up from the skirting. */
function intPanelling(q,W,y0,y1,wood,U,seed){ const h=y1-y0,pw=clamp(U*.2,34,84),m=pw*.12,w=pw-m*2,hh=h*.58,Y=y0+h*.2;
 intFade(q,0,y0,W,h+2,0,y0,0,y1,[[0,wood[0]],[1,wood[1]]]);
 for(let x=-pw*.5,i=0;x<W;x+=pw,i++){ const v=extHash(seed+i*2.9)-.5,X=x+m;
  q.fillStyle=v>0?`rgba(120,84,56,${v*.3})`:`rgba(0,0,0,${-v*.5})`; q.fillRect(x,y0,pw,h);
  q.fillStyle='rgba(0,0,0,.3)'; q.fillRect(X,Y,w,hh); q.fillStyle=wood[0]; q.fillRect(X+3,Y+3,w-6,hh-6);
  q.fillStyle='rgba(170,124,82,.22)'; q.fillRect(X+3,Y+hh-4,w-6,1.6); q.fillRect(X+w-4.5,Y+3,1.5,hh-6);
  q.fillStyle='rgba(0,0,0,.5)'; q.fillRect(X+3,Y+3,w-6,2); q.fillRect(X+3,Y+3,1.8,hh-6);
  q.strokeStyle='rgba(5,5,7,.8)'; q.lineWidth=1.2; q.strokeRect(X,Y,w,hh); q.strokeStyle='rgba(8,5,3,.35)'; q.lineWidth=.8;
  for(let j=0;j<4;j++){ const gx=X+w*(.2+.2*j),b=extHash(i*7+j)*5-2;
   q.beginPath(); q.moveTo(gx,Y+5); q.quadraticCurveTo(gx+b,Y+hh/2,gx,Y+hh-5); q.stroke(); }
  q.fillStyle='rgba(0,0,0,.6)'; q.fillRect(x,y0+h*.1,1.4,h*.8); }
 intTexture(q,0,y0,W,h+2,.5);
 const board=(y,t,c)=>{ q.fillStyle=c; q.fillRect(0,y,W,t); q.fillStyle='rgba(230,200,160,.2)'; q.fillRect(0,y,W,1.4);
  q.fillStyle='rgba(0,0,0,.55)'; q.fillRect(0,y+t-1.6,W,2.6); };
 board(y0,h*.09,wood[2]); board(y1-h*.13,h*.13+2,wood[0]); // chair rail, skirting
 intFade(q,0,y1-h*.5,W,h*.5+2,0,y1-h*.5,0,y1,[[0,'rgba(190,215,238,0)'],[1,'rgba(190,215,238,.17)']]); }
/** Ceiling: joist ends in shadow, a heavy beam and a carved moulding under it. */
function intCornice(q,W,top,wood,U){ const h=U*.07; q.fillStyle='#0a0b0f'; q.fillRect(0,0,W,top+h*.2);
 for(let x=14;x<W;x+=74){ q.fillStyle='#19130f'; q.fillRect(x,0,30,top); q.fillStyle='rgba(150,110,76,.1)'; q.fillRect(x,0,2,top); }
 intFade(q,0,top,W,h,0,top,0,top+h,[[0,wood[1]],[.4,wood[2]],[1,wood[1]]]);
 q.fillStyle='rgba(0,0,0,.5)'; for(let x=0;x<W;x+=13)q.fillRect(x,top+h*.62,6,h*.3);
 q.strokeStyle=INT_INK; q.lineWidth=1.6; q.strokeRect(-4,top,W+8,h);
 intFade(q,0,top+h,W,h*2.5,0,top+h,0,top+h*3.4,[[0,'rgba(2,3,7,.72)'],[1,'rgba(2,3,7,0)']]); }
/** After the furniture: icicles on the beam and corner shadows, so the wall reads as one lit surface. */
function intWallFinish(q,W,g,seed,ice){ const H=g.J-g.T,top=g.top-g.T+g.U*.07;
 for(let i=0;i<W/34;i++){ if(extHash(seed+i*1.9)>.55*ice)continue; const x=i*34+extHash(i+seed)*24,l=8+extHash(i*3.1+seed)*g.U*.11;
  const ig=q.createLinearGradient(0,top,0,top+l); ig.addColorStop(0,'rgba(196,220,242,.5)'); ig.addColorStop(1,'rgba(214,234,252,.12)');
  q.fillStyle=ig; q.beginPath(); q.moveTo(x-3.4,top-1); q.lineTo(x+3.4,top-1); q.lineTo(x+.4,top+l); q.closePath(); q.fill(); }
 q.globalCompositeOperation='source-atop'; // never over the window openings
 const dark=[[0,'rgba(2,3,7,.6)'],[1,'rgba(2,3,7,0)']],cw=W*.13;
 intFade(q,0,0,cw,H+2,0,0,cw,0,dark); intFade(q,W-cw,0,cw,H+2,W,0,W-cw,0,dark);
 intFade(q,0,H-g.U*.1,W,g.U*.1+2,0,H,0,H-g.U*.1,dark);
 q.globalCompositeOperation='source-over'; }
/** Side wall: the same wall run into depth, darker the nearer it comes to the camera. */
/** @returns {Generator<void,any>} */
function* intSideArt(g,look,side,S){ const W=520,f=intCanvas(W,g.J-g.T,1.5);
 intWallBase(f.q,W,g,look,side<0?17:29);
 const ext=(side<0?g.xL:VW-g.xR)+VW*.34,d=side<0?g.C-g.xL:g.xR-g.C,s1=1+((d+ext)/d-1)/g.sig;
 yield;
 const a=yield* intSideSlices(f.c,g,side,1,s1,g.T,g.J,S),q=a.c.getContext('2d'),w=a.c.width; q.globalCompositeOperation='source-atop';
 intFade(q,0,0,w,a.c.height,side<0?w:0,0,side<0?0:w,0,
  [[0,'rgba(3,5,9,.62)'],[.12,'rgba(3,5,9,.4)'],[.6,'rgba(3,5,9,.74)'],[1,'rgba(3,5,9,.95)']]);
 return a; }

/* ---- floor ---- */
/** Worn tiles or boards in perspective, with grime, frost and the wall's contact shadow. */
function intFloorArt(g,look,S){ if(INT_PAL[look].rock)return mineFloor(g,look,S);
 const p=INT_PAL[look],mx=VW*.34,x=-mx,w=VW+mx*2,y=g.J-1,h=VH+64-y,{c,q}=intCanvas(w,h,S);
 q.translate(-x,-y); q.fillStyle=p.tile[1]; q.fillRect(x,y,w,h); intTiles(q,g,p,!!p.board);
 if(p.rug)intRunner(q,g,p.rug);
 for(let i=0;i<26;i++)intCrack(q,x+extHash(i*5.3)*w,y+12+extHash(i*2.9)*h*.8,30+extHash(i)*80,extHash(i*7)*3,i*13);
 intTexture(q,x,y,w,h,.6);
 for(let i=0;i<30;i++){ const rr=30+extHash(i*6.1)*100,f=q.createRadialGradient(0,0,2,0,0,rr),c2=i%3?'3,5,9,.26':'190,215,240,.12';
  f.addColorStop(0,`rgba(${c2})`); f.addColorStop(1,`rgba(${c2.replace(/,[^,]*$/,',0')})`);
  q.save(); q.translate(x+extHash(i*8.7+2)*w,y+8+extHash(i*3.9)*h); q.scale(1,.24); q.fillStyle=f;
  q.beginPath(); q.arc(0,0,rr,0,6.283); q.fill(); q.restore(); }
 intFade(q,x,y,w,h,0,y,0,y+(FLOOR-g.J)*.5+10,[[0,'rgba(2,3,7,.78)'],[1,'rgba(2,3,7,0)']]);
 intFade(q,x,FLOOR+10,w,VH+64-FLOOR,0,FLOOR+10,0,VH+60,[[0,'rgba(3,4,8,0)'],[1,'rgba(3,4,8,.72)']]);
 return{c,x,y,w,h}; }
function intTiles(q,g,p,wood){ const X=(u,s)=>g.C+u*g.spr(s),sM=g.sAt(VH+66),cw=(PORTRAIT?24:78)*(wood?.42:1),nU=Math.ceil(VW*.9/cw)+2;
 const dz=wood?.16:PORTRAIT?.07:.062;
 for(let r=0,z=1;z>1/sM-dz&&z>.02;r++,z-=dz){ const s0=1/z,s1=Math.min(sM*1.1,1/Math.max(.02,z-dz)),y0=g.yAt(s0),y1=g.yAt(s1);
  for(let i=-nU;i<nU;i++){ const u0=i*cw,u1=u0+cw,v=extHash(i*4.1+r*(wood?7.7:9.7));
   q.beginPath(); q.moveTo(X(u0,s0),y0); q.lineTo(X(u1,s0),y0); q.lineTo(X(u1,s1),y1); q.lineTo(X(u0,s1),y1); q.closePath();
   q.fillStyle=p.tile[wood?(v>.5?0:1):(i+r)&1]; q.fill();
   q.fillStyle=v>.5?`rgba(196,206,220,${(v-.5)*.16})`:`rgba(0,0,0,${(.5-v)*.55})`; q.fill();
   q.strokeStyle='rgba(5,7,11,.72)'; q.lineWidth=wood?1:1.4; q.stroke();
   q.strokeStyle='rgba(205,215,230,.07)'; q.lineWidth=1;
   q.beginPath(); q.moveTo(X(u0,s0)+1,y0+1.4); q.lineTo(X(u1,s0)-1,y0+1.4); q.stroke(); } } }
/** A threadbare runner along the party's line, with a woven border. */
function intRunner(q,g,col){ const y0=PORTRAIT?FLOOR-30:g.yAt(1+(g.sF-1)*.72),
  y1=PORTRAIT?FLOOR+26:g.yAt(1+(g.sF-1)*1.24),h=y1-y0,x0=-VW*.34,w=VW*1.68,gold='rgba(201,164,92,';
 q.fillStyle=col; q.fillRect(x0,y0,w,h); q.fillStyle=gold+'.42)'; q.fillRect(x0,y0+h*.12,w,1.8); q.fillRect(x0,y1-h*.16,w,2.4);
 q.fillStyle=gold+'.17)'; const m=(y0+y1)/2,r=h*.22;
 for(let x=x0;x<x0+w;x+=44){ q.beginPath(); q.moveTo(x,m-r); q.lineTo(x+15,m); q.lineTo(x,m+r); q.lineTo(x-15,m); q.fill(); }
 for(let i=0;i<60;i++){ q.fillStyle=`rgba(8,8,12,${.1+.25*extHash(i)})`; q.beginPath();
  q.ellipse(x0+extHash(i*3.7)*w,y0+extHash(i*5.1)*h,6+extHash(i*2)*26,2+extHash(i*9)*4,0,0,6.283); q.fill(); }
 q.fillStyle='rgba(0,0,0,.5)'; q.fillRect(x0,y1,w,2.2); q.fillStyle='rgba(235,205,170,.14)'; q.fillRect(x0,y0,w,1.2); }
