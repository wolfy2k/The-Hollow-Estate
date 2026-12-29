/* The Hollow Estate · js/scene-exterior-trees.js
   The painted trees of the winter woods and the wooded ridges on the skyline, printed with them.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_RIDGE=/** @type {Map<string,HTMLCanvasElement>} */(new Map());
onCanvasesLost(()=>EXT_RIDGE.clear());
/** The painted trees (sheets wood and rime, docs/ROOM-ART.md): name = its picture, high = units from its foot to its tip. */
const FIRS=['fir','fir2','fir3','fir4','fir5'],BIRCHES=['birch','birch2','birch3'],RIMED=['rime','rime2','rime3','rime4'];
const SNOW_GHOSTS=['tall','tall2','tall3'];
const treeOf=(names,h)=>names[Math.floor(h*names.length)%names.length];
/** A painted tree with its foot on (x,y), h high; turned round for half of them (sd). */
function paintTree(q,sheet,name,x,y,h,sd=0){ const A=ROOM_ART[sheet],k=h*A.px/A.at[name][5];
 roomPiece(q,sheet,name,x,y,extHash(sd*3.7+1)<.5?-k:k); }
/** The same tree seen from afar, as a stamp to print a whole wood with: small, and sunk in the haze of colour rgba. Null while its
 *  sheet is not there. */
function treeStamp(sheet,name,h,rgba){ const pic=roomPic(sheet); if(!pic)return null;
 const [sx,sy,w,H,ox,oy]=ROOM_ART[sheet].at[name],k=h/oy,c=document.createElement('canvas'),q=c.getContext('2d');
 c.width=Math.max(1,Math.ceil(w*k)); c.height=Math.max(1,Math.ceil(H*k));
 q.imageSmoothingQuality='high'; q.drawImage(pic,sx,sy,w,H,0,0,w*k,H*k); q.globalCompositeOperation='source-atop'; q.fillStyle=rgba;
 q.fillRect(0,0,c.width,c.height); return {c,h,ox:ox*k,oy:oy*k}; }
/** Print a stamp with its foot on (x,y), th high. */
function stampTree(q,st,x,y,th){ if(!st)return; const k=th/st.h; q.drawImage(st.c,x-st.ox*k,y-st.oy*k,st.c.width*k,st.c.height*k); }
/** A picture of kind `kind` painted for nearly the height h (key: kind|height). The stage changes its measures by a few pixels all
 *  the time (a fight, a bar of the browser, larger text): what stands far away is then stretched a little, never painted anew. */
function extLike(map,kind,h){
 for(const [k,v] of map){ const i=k.lastIndexOf('|'); if(k.slice(0,i)===kind&&Math.abs(+k.slice(i+1)/h-1)<.1)return v; }
 return null; }
/* Seamless tiling distant conifer ridges with ragged organic tree crowns, RIDGE_PX px per stage px; drawn at the height asked for
   (extRidgeRow). */
const RIDGE_PX=1.5;
/** Rows of the ridge tile r from edge to edge of the screen, scrolled by scroll, from y down, h high. */
function extRidgeRow(ctx,r,scroll,y,h){ const w=r.width/RIDGE_PX;
 for(let k=Math.floor((scroll-24)/w);k*w-scroll<VW+24;k++)ctx.drawImage(r,k*w-scroll,y,w,h); }
function extRidgeTile(layer,h,band){
 const tileW=layer===0?1024:960,kind=layer+'|'+band,old=extLike(EXT_RIDGE,kind,h); if(old)return old;
 const c=document.createElement('canvas'); c.width=tileW*RIDGE_PX; c.height=Math.round(h*RIDGE_PX);
 const g=c.getContext('2d'),baseY=h; g.scale(RIDGE_PX,c.height/h);
 const hillAt=x=>{
  const ph=x/tileW*Math.PI*2;
  return layer===0
   ?(h*.34+Math.sin(ph+.8)*h*.12+Math.sin(ph*3)*h*.05)
   :(h*.36+Math.sin(ph*2+.4)*h*.10+Math.sin(ph*4+1.5)*h*.04);
 };
 const top=[[[28,46,72],[21,48,72],[20,33,52]],[[17,31,51],[14,34,54],[12,22,38]]][layer][band];
 const low=layer===0?[12,23,40]:[7,15,28],fall=y=>clamp((y/h-.2)/.8,0,1);
 const tone=y=>`rgb(${top.map((v,i)=>Math.round(v+(low[i]-v)*fall(y))).join()})`;
 const bg=g.createLinearGradient(0,h*.2,0,h); bg.addColorStop(0,tone(0)); bg.addColorStop(1,tone(h));
 g.fillStyle=bg;
 g.beginPath(); g.moveTo(0,baseY);
 for(let x=0;x<=tileW;x+=10)g.lineTo(x,baseY-hillAt(x));
 g.lineTo(tileW,baseY); g.closePath(); g.fill();
 const count=layer===0?150:112,crown=layer===0?(band===1?'21,46,70':'25,43,67'):(band===1?'12,31,50':'14,28,47');
 // the farther, the deeper in haze
 const st=FIRS.map(n=>treeStamp('wood',n,(layer===0?52:80)*RIDGE_PX,`rgba(${crown},${layer===0?.80:.66})`));
 const T=[]; for(let i=0;i<count;i++){ const x=extHash(i*19.7+layer*71)*tileW;
  T.push([x,baseY-hillAt(x)+5+extHash(i*3.1)*h*.10,i]); }
 for(const [cx,by,i] of T.sort((a,b)=>a[1]-b[1])){ const th=(layer===0?20:30)+extHash(i*13.3+layer*41)*(layer===0?30:48);
  for(const ox of [0,-tileW,tileW]){ const x=cx+ox; if(x>-th&&x<tileW+th)stampTree(g,st[i%st.length],x,by,th); } }
 const mg=g.createLinearGradient(0,h*.52,0,h);
 mg.addColorStop(0,'rgba(128,170,212,0)');
 mg.addColorStop(.72,`rgba(124,166,208,${layer===0?.22:.15})`);
 mg.addColorStop(1,'rgba(10,18,32,0)');
 g.fillStyle=mg; g.fillRect(0,h*.52,tileW,h*.48);
 if(EXT_RIDGE.size>8)EXT_RIDGE.delete(EXT_RIDGE.keys().next().value); // three a region, two regions
 EXT_RIDGE.set(kind+'|'+h,c); return c;
}
