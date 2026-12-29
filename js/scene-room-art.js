/* The Hollow Estate · js/scene-room-art.js
   The painted things of the game: furniture, doors, the strongbox, what stands by the road. They are modelled in Blender and painted
   over by dev/blender (docs/ROOM-ART.md); here their pictures are set into the scene, and what moves (the lid, the leaves) moves in
   true perspective from still pictures.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const ROOM_TINT=/** @type {Map<string,HTMLCanvasElement>} */(new Map());
onCanvasesLost(()=>ROOM_TINT.clear());
/** A sheet came late: whatever was painted without it is painted again. */
function roomPicCame(){ for(const m of [INT_DOOR,INT_SIDE,ROOM_TINT,_intArt,_intParts,_intJobs,EXT_RIDGE,SUM_TILE])m.clear();
 for(const k of CAMP_BAKE.keys())if(k.startsWith('drift|'))CAMP_BAKE.delete(k);
 ROOM_ERA.n++; stillsAgain(); }
const roomPic=sheet=>picOf(`assets/r-${sheet}.webp`,roomPicCame);
/** The sheets of the place the party is in: each place has its own, so only what may be seen there lies unpacked in memory. */
function roomSheets(){ if(!EXP)return['chest'];
 if(isExterior())return['chest','road','camp','sign','wood','way','sky',...(PORTRAIT?['snow']:[])];
 if(summitOn())return['chest','sign','summit','rime','snow','sky'];
 return['chest','rooms',...(mineOn()?['mine','minefinds','rock']:['door','curios','finds','stone',...(prisonOn()?['prison']:['oak'])])]; }
/** Are they there? Asking is what fetches them; those of the last place are let go. */
function roomPicsReady(){ const on=roomSheets(); for(const s in ROOM_ART)if(!on.includes(s))PICS.delete(`assets/r-${s}.webp`);
 return on.map(roomPic).every(Boolean); }
/** First of all that is painted ahead for a place: its sheets, for at most six seconds. */
function roomPicsAhead(){ let t0=0; aheadJob('pics',()=>{ const now=performance.now(); t0=t0||now;
 return !EXP||roomPicsReady()||now-t0>6000||null; }); }
/** Paint a thing with its own origin (its middle, on the floor) at (x,y), kx by ky px per unit; a negative kx turns it round.
 *  tint: a thing of grey stone takes the colour [r,g,b] of the wall it stands in. */
function roomPiece(q,sheet,name,x,y,kx,ky=Math.abs(kx),tint=null){ const pic=roomPic(sheet); if(!pic)return;
 const {px,at}=ROOM_ART[sheet],[sx,sy,w,h,ox,oy]=at[name]; q.save(); q.translate(x,y); q.scale(kx/px,ky/px); q.imageSmoothingQuality='high';
 if(tint)q.drawImage(roomTinted(pic,sheet,name,tint),-ox,-oy); else q.drawImage(pic,sx,sy,w,h,-ox,-oy,w,h); q.restore(); }
function roomTinted(pic,sheet,name,c){ const key=[sheet,name,c].join('|'),had=ROOM_TINT.get(key); if(had)return had;
 const [sx,sy,w,h]=ROOM_ART[sheet].at[name],m=204/Math.max(...c),{c:to,q}=intCanvas(w,h,1); q.drawImage(pic,sx,sy,w,h,0,0,w,h);
 q.globalCompositeOperation='multiply'; q.fillStyle=intMix(c,m); q.fillRect(0,0,w,h);
 q.globalCompositeOperation='destination-in'; q.drawImage(pic,sx,sy,w,h,0,0,w,h);
 if(ROOM_TINT.size>16)ROOM_TINT.clear(); ROOM_TINT.set(key,to); return to; }
/** A find of the party on its ground point, 100 px per unit. */
const propPic=(ctx,sheet,name,x,y)=>roomPiece(ctx,sheet,name,x,y,100);
/** A part of a find that hangs from or turns about (px,py), both from the ground point, by `a` radians. */
function propPart(ctx,sheet,name,x,y,px,py,a){ ctx.save(); ctx.translate(x+px,y+py); ctx.rotate(a);
 propPic(ctx,sheet,name,-px,-py); ctx.restore(); }

/* ---- furniture on the wall ---- */
/** n: its pictures, of: their sheet, W and H: its size in units, w: how much of its place it fills, max: at most so much of the wall's
 *  height, h: how much of the wall's height it takes, turn: may stand the other way round, hole: a hole in the wall, not a thing on it;
 *  lit: its flames [x, z, size, reach], gl: its glints [x, z, reach], both in units from its foot.
 *  @typedef {{n:string[],of?:string,W:number,H:number,w:number,h:number,max?:number,turn?:boolean,hole?:boolean,lit?:number[][],
 *   gl?:number[][]}} WallPiece
 *  @type {Record<string,WallPiece>} */
const ROOM_WALL={shelf:{n:['shelf','shelf2'],W:1.54,H:2.96,w:1.1,h:.76,turn:true},
 rack:{n:['rack','rack2'],W:1.51,H:2.34,w:1.08,h:.6,turn:true},
 grille:{n:['grille'],W:1.26,H:2.34,w:.9,h:.6},dresser:{n:['dresser'],W:1.46,H:2.5,w:1.04,h:.64,turn:true},
 hearth:{n:['hearth'],W:1.4,H:1.44,w:1,h:.37},fire:{n:['fire'],W:1.4,H:1.44,w:1,h:.37},
 clock:{n:['clock'],W:.66,H:3,w:.46,max:.17,h:.76},casks:{n:['casks'],W:2.03,H:1.7,w:1.2,h:.37,turn:true},
 banner:{n:['banner'],W:.76,H:2.34,w:.6,max:.2,h:.6},pegs:{n:['pegs'],W:1.4,H:1,w:1,h:.24,turn:true}};
/** Where a wall piece stands: its scale both ways (a narrow place squeezes it a little, never out of shape) and its foot. */
function roomWallAt(g,it,kind,p){ const H=g.J-g.T,w=Math.min(it.w*p.w,p.max?g.U*p.max:1e9);
 let kx=w/p.W,ky=g.U*p.h/p.H; kx=Math.min(kx,ky*1.16); ky=Math.min(ky,kx*1.16);
 const y=kind==='banner'?g.top-g.T+g.U*.12+2.26*ky:kind==='pegs'?H-g.U*.64+2*ky:H; return{kx,ky,y}; }
/** The painter of one kind of the table T. */
function roomWall(kind,T=ROOM_WALL){ const p=T[kind]; return(q,g,it,out)=>{ const {kx,ky,y}=roomWallAt(g,it,kind,p);
  const x=it.x,side=p.turn&&extHash(it.seed*1.3+2)>.5?-1:1,at=(a,b)=>({x:g.xL+x+a*kx*side,y:g.T+y-b*ky});
  q.save(); if(!p.hole){ q.shadowColor='rgba(2,3,6,.75)'; q.shadowBlur=16; q.shadowOffsetX=7; q.shadowOffsetY=3; } // it stands off the wall
  roomPiece(q,p.of||'rooms',p.n[Math.round(it.seed)%p.n.length],x,y,kx*side,ky); q.restore();
  for(const [a,b,k,r] of p.lit||[])out.flames.push({...at(a,b),k:k*kx/150,r});
  for(const [a,b,r] of p.gl||[])out.glints.push({...at(a,b),r:r*kx});
  if(kind==='hearth')roomPiece(q,'oak','stag',x,y-ky*2.05,kx*.63);
  if(kind==='fire')out.flames.push({x:g.xL+x,y:g.T+y-.15*ky,k:clamp(g.U/390,.6,1.15)*2.4,r:95,logs:kx*.0112}); }; }

/* ---- furniture on the floor ---- */
/** By kind: its pictures, their sheet, the half width of its shadow; one: it never turns round.
 *  @type {Record<string,{n:string[],of?:string,r:number,one?:boolean}>} */
const ROOM_FLOOR={coats:{n:['coats'],r:50},heap:{n:['heap','heap2'],r:92},chair:{n:['chair'],r:74},table:{n:['table'],r:112},
 books:{n:['books','books2'],r:80},lectern:{n:['lectern'],r:44},sacks:{n:['sacks'],r:78},crate:{n:['crate'],r:64},stool:{n:['stool'],r:40},
 bucket:{n:['bucket'],r:36},candles:{n:['candles'],r:42,one:true},sheet:{n:['sheet','sheet2'],r:86},barrel:{n:['barrel'],r:56}};
function roomFloor(kind,T=ROOM_FLOOR){ const p=T[kind]; return(q,x,y,k,sd=0)=>{ intShadow(q,x,y-2*k,p.r*k*1.15); const v=extHash(sd*1.7+5);
  roomPiece(q,p.of||'rooms',p.n[Math.round(Math.abs(sd))%p.n.length],x,y,(p.one||v>.5?100:-100)*k,100*k);
  // the candelabrum's flames, in the piece's own px
  return kind==='candles'?[[-25,-145],[0,-161],[25,-145]].map(([a,b])=>({x:x+a*k,y:y+b*k,k:k*.95,r:a?40:125})):null; }; }
const roomKinds=(T,f)=>Object.fromEntries(Object.keys(T).map(k=>[k,f(k,T)]));
const ROOM_WALL_PIECES=roomKinds(ROOM_WALL,roomWall),ROOM_FLOOR_PIECES=roomKinds(ROOM_FLOOR,roomFloor);

/* ---- the doors ---- */
/** The opening of every painted doorway in units, how far its sill comes out, and the eye it was painted for: height, distance. */
const ROOM_DOOR={W:1.28,H:2.88,foot:.16,eye:1.9,far:8.5};
/** By place: the sheet and names of the frame and of the two leaves, how far the frame reaches beside and over the opening, how dark
 *  a leaf gets as it turns away from the light (one of bars hardly). */
const ROOM_DOORS={estate:{of:'door',frame:'frame',leaf:'door',l:'left',r:'right',side:.26,crown:.34,dark:1},
 prison:{of:'door',frame:'frame',leaf:'prison',l:'gates.left',r:'gates.right',side:.26,crown:.34,dark:.3},
 mine:{of:'mine',frame:'door',leaf:'mine',l:'door.left',r:'door.right',side:.48,crown:.42,dark:1}};
const roomDoorLook=()=>mineOn()?'mine':prisonOn()?'prison':'estate';
/** The doorway for an opening w by h standing on (x,DF): the frame and its passage onto f, the two shut leaves onto l. */
function roomDoorArt(f,l,look,x,w,h,DF){ const D=ROOM_DOOR,A=ROOM_DOORS[look],kx=w/D.W,ky=h/D.H;
 const c=look==='prison'?INT_PAL[intLook(EXP.map.rooms[EXP.room])].stone:null;
 for(const [e,a] of [[16,.34],[12,.42]]){ intDoorShape(f,x,w/2+e,DF-h-e,DF+2); f.fillStyle=`rgba(2,4,8,${a})`; f.fill(); } // sunk in
 intDoorShape(f,x,w/2,DF-h,DF); f.fillStyle='#07090d'; f.fill(); // until its picture is there
 roomPiece(f,A.of,A.frame,x,DF,kx,ky,c); for(const n of [A.l,A.r])roomPiece(l,A.leaf,n,x,DF,kx,ky); }
/** How far the right and the left leaf have turned (radians) when the door is `open` (0..1): the right one leads. */
const roomLeafTurn=(open,side)=>side>0?1.47*Math.min(1,(open/.92)**.8):1.4*Math.max(0,(open-.22)/.78)**.9;
/** One leaf turned into the passage, seen from the middle of the room: upright strips of the shut leaf, each as small as it is far. */
function roomLeaf(g,p,x,DF,side,turn){ const D=ROOM_DOOR,dark=ROOM_DOORS[p.look].dark,n=22,hw=p.w/2,S=p.S;
 const k=p.w/D.W,c=Math.cos(turn),s=Math.sin(turn);
 const ey=DF-D.eye*p.h/D.H,oy=DF-p.h-p.T,mid=(p.P+hw)*S,sw=hw/n*S;
 const far=r=>D.far/(D.far+r/k*s),X=r=>x+side*(hw-r*c)*far(r);
 for(let i=0;i<n;i++){ const r=hw*i/n,a=X(r),b=X(r+hw/n),f=far(r+hw/n/2),l=Math.min(a,b)-.3,w=Math.abs(a-b)+.6,y=ey+(oy-ey)*f;
  g.drawImage(p.leaves,side>0?mid+(hw-r)*S-sw:mid-(hw-r)*S,0,sw,p.leaves.height,l,y,w,p.ch*f);
  g.fillStyle=`rgba(3,4,9,${s*dark*((side>0?.2:.46)+.3*i/n)})`; g.fillRect(l,y,w,p.ch*f); } // it turns out of the light and into the dark
 const e=X(hw),f=far(hw),y=ey+(DF-p.h-ey)*f; g.fillStyle=INT_INK; g.fillRect(e-(side>0?1.2:.4),y,1.6,p.h*f);
 g.fillStyle=`rgba(255,206,140,${side>0?.3*s:.1*s})`; g.fillRect(e+(side>0?.4:-1.2),y,1,p.h*f); }
/** The doorway with its leaves on the move. */
function roomDoorSwing(g,p,x,DF,open){ g.drawImage(p.frame,x-p.w/2-p.P,DF-p.h-p.T,p.cw,p.ch); g.save();
 intDoorShape(g,x,p.w/2,DF-p.h,DF); g.clip(); for(const side of [-1,1])roomLeaf(g,p,x,DF,side,roomLeafTurn(open,side)); g.restore(); }
/** ...and at rest, ajar or wide open: painted once. */
function roomDoorRest(p,open){ p.rest=p.rest||{}; return p.rest[open]||(p.rest[open]=(()=>{ const {c,q}=intCanvas(p.cw,p.ch,p.S);
 roomDoorSwing(q,p,p.P+p.w/2,p.T+p.h,open); return c; })()); }

/* ---- the strongbox ---- */
/** Its size in units (width, depth, height to the lip, rise of the lid), how it is turned, the eye it was painted for (height, distance),
 *  how far the lid falls back (radians), px per unit on the stage. */
const CHEST={W:1.36,D:.84,H:.7,rise:.36,yaw:-.2967,eye:2.75,far:9,open:1.8675,U:108};
/** A point of the box (x across, y into depth, z up) in units on the picture, y down. */
function chestAt(x,y,z){ const C=CHEST,c=Math.cos(C.yaw),s=Math.sin(C.yaw),f=C.far/(C.far+x*s+y*c);
 return[(x*c-y*s)*f,-(C.eye+(z-C.eye)*f)]; }
/** A point of the lid (y,z from its hinge) when the lid has turned by a. */
function chestLidAt(x,y,z,a){ const c=Math.cos(a),s=Math.sin(a); return chestAt(x,CHEST.D/2+y*c+z*s,CHEST.H-y*s+z*c); }
/** Paint a lid picture so that its three points `from` come to lie on `to` (both in units). */
function chestLidPic(q,name,from,to){ const [[ax,ay],[bx,by],[cx,cy]]=from,[[Ax,Ay],[Bx,By],[Cx,Cy]]=to;
 const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,d=ux*vy-vx*uy,Ux=Bx-Ax,Uy=By-Ay,Vx=Cx-Ax,Vy=Cy-Ay; if(Math.abs(d)<1e-6)return;
 const a=(Ux*vy-Vx*uy)/d,b=(Uy*vy-Vy*uy)/d,c=(Vx*ux-Ux*vx)/d,e=(Vy*ux-Uy*vx)/d;
 q.save(); q.transform(a,b,c,e,Ax-a*ax-c*ay,Ay-b*ax-e*ay); roomPiece(q,'chest',name,0,0,1); q.restore(); }
/** The lid at angle a: its back over the box while it is nearly shut, then its lining, with the box in front of it. */
function chestLidArt(q,a,box){ const {W,D,rise}=CHEST,out=t=>[chestLidAt(-W/2,-D,0,t),chestLidAt(W/2,-D,0,t),chestLidAt(0,-D/2,rise,t)];
 const lining=t=>[chestLidAt(-W/2,0,0,t),chestLidAt(W/2,0,0,t),chestLidAt(0,-D,0,t)],[l,r,top]=lining(a);
 const mouth=(r[0]-l[0])*(top[1]-l[1])-(r[1]-l[1])*(top[0]-l[0]); // > 0: we still look at its back
 const back=()=>chestLidPic(q,'lidout',out(0),out(a)); if(mouth>0){ box(); back(); return; }
 if(out(a)[2][1]<top[1])back(); chestLidPic(q,'lidin',lining(CHEST.open),lining(a)); box(); }
/** How far the lid has turned at u: heaved up slowly, it falls back, strikes its stop and rebounds a little. */
const chestLidTurn=u=>u<.8?sstep(u/.8)**1.15:1-.045*Math.sin(Math.PI*(u-.8)/.2);
const RAMP_CHEST='0:255,196,104:1 .45:255,158,66:.42 1:255,120,40:0',RAMP_CHEST_SHADE='0:0,0,0:1 .55:0,0,0:.62 1:0,0,0:0';
/** The strongbox on the ground point (x,y). While a hero opens it the lid swings back on its hinge (scene().lidU 0..1); spent: open and
 *  empty, the light of the gold fading out (lidGlow). */
function propChest(ctx,x,y,t=0,spent=false){ const s=scene(),u=spent?1:s.lidU||0,gl=spent?s.lidGlow||0:u,U=CHEST.U;
 softGlow(ctx,RAMP_CHEST_SHADE,x+7,y-7,114,23,.85); ctx.save(); ctx.translate(x,y-15); ctx.scale(U,U);
 const pic=n=>roomPiece(ctx,'chest',n,0,0,1);
 if(!u)pic('shut'); else chestLidArt(ctx,CHEST.open*chestLidTurn(u),()=>{ if(gl<1&&spent)pic('bare');
   if(!spent)pic('full'); else if(gl>0){ const o=ctx.globalAlpha; ctx.globalAlpha=o*gl; pic('full'); ctx.globalAlpha=o; } });
 ctx.restore(); if(!u){ chestGlint(ctx,t,x,y); return; } if(gl<=0)return;
 ctx.save(); ctx.globalCompositeOperation='screen'; const e=sstep(Math.min(1,u*1.6))*gl;
 softGlow(ctx,RAMP_CHEST,x+4,y-112,132,118,e*.55); softGlow(ctx,RAMP_CHEST,x+4,y-92,78,34,e*.55); ctx.restore(); }
/** A slow gleam along the snow and iron of the lid every few seconds. */
function chestGlint(ctx,t,x,y){ if(reducedMotion())return; const u=(t*.13)%1.5; if(u>1)return; const f=Math.sin(u*Math.PI);
 ctx.save(); ctx.globalCompositeOperation='screen'; ctx.globalAlpha*=f*.95;
 extStar(ctx,'255,240,206',x-72+u*138,y-134+u*10,3+f*6); ctx.restore(); }
