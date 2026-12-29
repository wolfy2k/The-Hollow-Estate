/* The Hollow Estate · js/scene-room-walls.js
   What the rooms are built of: stone, plaster, brick, oak, floors, windows and the grand stair, the mine's hewn rock and its roof.
   Pictures made in Blender (dev/blender/walls.py, docs/ROOM-ART.md). Stone, plaster, boards and cloth are grey there, each room
   gives them its own colour (INT_PAL); a floor is a picture from straight above, laid down in the room's perspective row by row.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Strips that repeat along a wall: their sheet and after how many units they repeat. */
const WALL_STRIPS={ashlar:['stone',10],plaster:['oak',10],panel:['oak',8],beam:['oak',8],rockface:['rock',10],roof:['rock',10.4],
 track:['rock',9.92],rug:['oak',8],'rug.gold':['oak',8]};
/** Floors: their sheet, their size in cells across and in depth. */
const FLOORS={tiles:['stone',8,6],boards:['oak',8.4,7.74],slabs:['rock',8,6]};
/** A strip along W px from x0, standing on y, kx by ky px per unit; at: where in it the wall begins (0..1). */
function wallStrip(q,name,x0,W,y,kx,ky=kx,at=0){ const [of,n]=WALL_STRIPS[name],st=n*kx;
 for(let x=x0-at*st;x<x0+W;x+=st)roomPiece(q,of,name,x,y,kx*(1+.7/st),ky); }
/** The room's colour laid over grey stuff that is on q already: stops from y0 to y1, each colour m times as bright. */
function wallWash(q,x,y,w,h,y0,y1,stops,m=1){ q.save(); q.globalCompositeOperation='multiply';
 intFade(q,x,y,w,h,0,y0,0,y1,stops.map(([a,c])=>[a,intMix(typeof c==='string'?hexRGB(c):c,m)])); q.restore(); }
/** [r,g,b] of '#rrggbb' or 'rgb(r,g,b)'. */
const hexRGB=c=>c[0]==='#'?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):(c.match(/\d+/g)||[]).map(Number);

/* ---- walls (wall px: y 0 = g.T, H = the floor) ---- */
/** Dressed stone from the floor to the vault, a little dust in the air before it: its joints must not stand out more than the heroes. */
function wallStone(q,W,H,col,seed){ const k=(H+4)/5;
 wallStrip(q,'ashlar',0,W,H+2,k,k,extHash(seed*3.1)); wallWash(q,0,0,W,H+2,0,H,[[0,col],[1,col]],1.5);
 q.save(); q.globalAlpha=.24; q.fillStyle=intMix(col,.62); q.fillRect(0,0,W,H+2); q.restore(); }
/** Old plaster in the room's colour, bricks showing where it fell. */
function wallPlaster(q,W,H,top,rail,p,U,seed){ const k=(H+4)/4.4; wallStrip(q,'plaster',0,W,H+2,k,k,extHash(seed*3.1));
 wallWash(q,0,0,W,H+2,top,H,[[0,p.w[0]],[.42,p.w[1]],[1,p.w[2]]],1.5);
 if(p.pat)intPattern(q,W,top,rail,p.pat,U);
 for(let i=0;i<Math.ceil(W/330);i++){ const r=U*(.07+.08*extHash(i+seed))*1.5;
  roomPiece(q,'oak',['brick','brick2','brick3'][Math.floor(extHash(seed+i*3.7)*3)],extHash(seed*1.7+i*5.9)*W,
   top+(rail-top)*(.12+.62*extHash(seed+i*8.3)),extHash(seed+i)>.5?r:-r,r,[196,186,178]); } }
/** Oak panelling from the rail y0 to the floor y1, frost creeping up from the skirting. */
function wallPanel(q,W,y0,y1,wood,seed){ const h=y1-y0,k=h/1.13; wallStrip(q,'panel',0,W,y1,k,k,Math.floor(extHash(seed*2.3)*10)/10);
 wallWash(q,0,y0,W,h+2,y0,y1,[[0,wood[2]],[1,wood[0]]],1.75);
 intFade(q,0,y1-h*.5,W,h*.5+2,0,y1-h*.5,0,y1,[[0,'rgba(190,215,238,0)'],[1,'rgba(190,215,238,.17)']]); }
/** The head of an oak room: the carved beam under the joists; `top` is the beam's upper edge. */
function wallBeam(q,W,top,wood,U){ const k=U/4.1; q.fillStyle='#07080b'; q.fillRect(0,0,W,top+2);
 wallStrip(q,'beam',0,W,top+.42*k,k);
 wallWash(q,0,0,W,top+.44*k,top-k*.5,top+.42*k,[[0,'#0d0a09'],[.52,'#1c1511'],[.6,wood[2]],[1,wood[2]]],1.6);
 intFade(q,0,top+.42*k,W,U*.17,0,top+.42*k,0,top+.42*k+U*.17,[[0,'rgba(2,3,7,.72)'],[1,'rgba(2,3,7,0)']]); }
/** The low vault over the stone rooms: bays of a cut rib from corbel to corbel, dark above them. */
function wallVault(q,W,top,col,U){ const n=Math.max(2,Math.round(W/(U*.95))),st=W/n,h=U*.16,y=top+h;
 for(let i=0;i<n;i++){ const x=i*st; q.beginPath(); q.moveTo(x,-2); q.lineTo(x,y); q.quadraticCurveTo(x+st/2,top-h*.75,x+st,y);
  q.lineTo(x+st,-2); q.closePath(); q.fillStyle='#07090c'; q.fill(); }
 for(let i=0;i<n;i++)roomPiece(q,'stone','vault',i*st,y,st/4,h*.875/.59,col);
 intFade(q,0,0,W,y,0,0,0,y,[[0,'rgba(2,3,7,.75)'],[.7,'rgba(2,3,7,.2)'],[1,'rgba(2,3,7,0)']]);
 intFade(q,0,y,W,h*1.8,0,y,0,y+h*1.8,[[0,'rgba(2,3,7,.45)'],[1,'rgba(2,3,7,0)']]); }
/** The mine: hewn rock, and the timbered roof on it. */
function wallRock(q,W,H,col,seed){ const k=(H+4)/5;
 wallStrip(q,'rockface',0,W,H+2,k,k,extHash(seed*3.1)); wallWash(q,0,0,W,H+2,0,H,[[0,col],[1,col]],1.45); }
function wallRoof(q,W,top,U){ const k=U/4.1; q.fillStyle='#06080b'; q.fillRect(0,0,W,top+2);
 wallStrip(q,'roof',0,W,top+.43*k,k,k,.02);
 wallWash(q,0,0,W,top+.5*k,top-k*.6,top+.43*k,[[0,'#1a1612'],[.55,'#4a4038'],[.62,'#b8aa9c'],[1,'#b8aa9c']]);
 intFade(q,0,top+.4*k,W,U*.2,0,top+.4*k,0,top+.4*k+U*.2,[[0,'rgba(2,3,7,.7)'],[1,'rgba(2,3,7,0)']]); }

/* ---- floors ---- */
/** A floor picture laid over x..x+w, y..y+h, S px per stage px: cw px wide is a cell at the back wall, dz deep (in 1/s). */
function* floorLay(q,g,name,cw,dz,S,x,y,w,h){ const [of,nu,nv]=FLOORS[name],pic=roomPic(of); if(!pic)return;
 const [sx,sy,sw,sh]=ROOM_ART[of].at[name],n=Math.ceil(h*S),tile=nu*cw; q.imageSmoothingQuality='medium';
 for(let r=0;r<n;r++){ if(r%60===59)yield;
  const y0=y+r/S,s=g.sAt(y0+.5/S),v=Math.max(0,1-1/s)/dz,dv=Math.max(0,1-1/g.sAt(y0+1/S))/dz-Math.max(0,1-1/g.sAt(y0))/dz;
  const f=g.spr(s),st=tile*f,row=Math.floor(v/nv),src=(v-row*nv)/nv*sh,hs=Math.max(1,dv/nv*sh);
  let X=g.C-(row%2)*st*.5; X-=Math.ceil((X-x)/st)*st; // every other row of pictures stands half a picture aside
  for(;X<x+w;X+=st)q.drawImage(pic,sx,sy+Math.min(sh-hs,src),sw,hs,X,y0,st+.6,1/S+.3); } }
/** A threadbare runner in the room's colour along the party's line, y0 its far edge, y1 its near one. */
function floorRug(q,y0,y1,col){ const x=-VW*.34,w=VW*1.68,kx=PORTRAIT?40:104,ky=(y1-y0)/1.14;
 q.fillStyle='rgba(0,0,0,.5)'; q.fillRect(x,y1-2,w,5);
 wallStrip(q,'rug',x,w,y1+.03*ky,kx,ky); q.save(); q.beginPath(); q.rect(x,y0+1,w,y1-y0-1); q.clip();
 wallWash(q,x,y0,w,y1-y0,y0,y1,[[0,col],[1,col]],2); q.restore();
 q.save(); q.globalAlpha=.62; wallStrip(q,'rug.gold',x,w,y1+.03*ky,kx,ky); q.restore(); }
/** The mine's cart track along the party's line, from ya at its far side to yb. */
function floorTrack(q,ya,yb){ const kx=PORTRAIT?39:100,d=yb-ya; wallStrip(q,'track',-VW*.34,VW*1.68,yb+d*.12,kx,d*1.22/.56,.13); }

/* ---- openings, and what stands before the wall ---- */
/** The stone round a tall window with its lead and its stays, in the hole w by h whose sill is at y. */
const windowStone=(q,x,y,w,h,col)=>roomPiece(q,'oak','window',x,y,w,h/2.38,col);
/** Curtains in rags on a brass rod; hw: half the window, y: the rod, h: how far they may hang. */
function windowCloth(q,x,y,hw,h,sd,cloth){ const k=hexRGB(cloth[0]),m=(k[0]+k[1]+k[2])/3,c=k.map(v=>v*.62+m*.38);
 q.save(); q.shadowColor='rgba(2,3,6,.6)'; q.shadowBlur=10; q.shadowOffsetX=4;
 for(const s of [-1,1]){ const v=extHash(sd*3+s),kx=hw*(.62+.2*extHash(sd+s))/.62;
  roomPiece(q,'oak',v>.5?'curtain':'curtain2',x+s*hw*1.34,y,-s*kx,h*(.92+.16*v)/(v>.5?2.5:2.2),c); }
 roomPiece(q,'oak','rod',x,y,hw*1.5); q.restore(); }
