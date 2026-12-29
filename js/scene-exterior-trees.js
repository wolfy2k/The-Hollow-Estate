/* The Hollow Estate · js/scene-exterior-trees.js
   Pre-baked conifer skyline ridges, asymmetric winter spruces, gnarled birches and roadside walls.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_RIDGE=/** @type {Map<string,HTMLCanvasElement>} */(new Map());
let _extPines=null,_extBirches=null,_extWalls=null,_extBough=null,_extWood=/** @type {any} */(null);
onCanvasesLost(()=>{ EXT_RIDGE.clear(); _extPines=_extBirches=_extWalls=_extBough=_extWood=null; });
/** The pines and the birches on one canvas c, and the place of each kind on it. */
function extWood(){ if(_extWood)return _extWood; const rows=[extPineCache(),extBirchCache()],c=document.createElement('canvas');
 c.width=Math.max(...rows.map(r=>r.length*(r[0].width+2))); c.height=rows.reduce((h,r)=>h+r[0].height+2,0);
 const g=c.getContext('2d'); let y=0;
 const [pines,birches]=rows.map(r=>{ const at=r.map((p,i)=>({x:i*(p.width+2),y,w:p.width,h:p.height}));
  r.forEach((p,i)=>g.drawImage(p,at[i].x,y)); y+=r[0].height+2; for(const p of r)p.width=p.height=0; return at; });
 _extPines=_extBirches=null; return (_extWood={c,pines,birches}); }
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
 const count=layer===0?124:92,crown=layer===0?(band===1?'#152e46':'#192b43'):(band===1?'#0c1f32':'#0e1c2f');
 const rim=layer===0?'186,216,246':'164,198,234';
 for(let i=0;i<count;i++){
  const cx=extHash(i*19.7+layer*71)*tileW,th=(layer===0?18:26)+extHash(i*13.3+layer*41)*(layer===0?28:46);
  const tw=th*(.24+extHash(i*7.9+layer*23)*.18),by=baseY-hillAt(cx)+5,slope=(hillAt(cx-tw)-hillAt(cx+tw))/(tw*2);
  const q=g.createLinearGradient(0,by-th,0,by); q.addColorStop(0,crown); q.addColorStop(.5,crown); q.addColorStop(1,tone(by));
  for(const ox of [0,-tileW,tileW]){ const x=cx+ox; if(x<-tw*2||x>tileW+tw*2)continue;
   extRidgeTree(g,i,x,by,th,tw,slope,layer===0?4:5,q,`rgba(${rim},${((layer===0?.15:.12)*extHash(i*5.3+layer)).toFixed(3)})`); }
 }
 const mg=g.createLinearGradient(0,h*.52,0,h);
 mg.addColorStop(0,'rgba(128,170,212,0)');
 mg.addColorStop(.72,`rgba(124,166,208,${layer===0?.22:.15})`);
 mg.addColorStop(1,'rgba(10,18,32,0)');
 g.fillStyle=mg; g.fillRect(0,h*.52,tileW,h*.48);
 if(EXT_RIDGE.size>8)EXT_RIDGE.delete(EXT_RIDGE.keys().next().value); // three a region, two regions
 EXT_RIDGE.set(kind+'|'+h,c); return c;
}
/** One far spruce, th high and tw to each side, its foot at (x,by). Its skirts follow the slope of the hill, more the lower they hang, so
 *  that a wooded hillside is no staircase; the frost lies inside its own west edge. */
function extRidgeTree(g,i,x,by,th,tw,slope,tiers,fill,frost){
 const T=[]; for(let t=0;t<tiers;t++){ const f=t/tiers,w=tw*(1-f*.68)*(.85+extHash(i*5+t)*.3),bb=by-th*f*.72,lean=slope*(1-f)*(1-f);
  T.push([x+(extHash(i+t)-.5)*1.6*(1-f),t===tiers-1?by-th:bb-th*(.4-f*.08),x-w,bb-w*lean,x+w*.94,bb+w*.94*lean,bb-th*.045]); }
 g.fillStyle=fill; g.beginPath();
 for(const [ax,ay,lx,ly,rx,ry,my] of T){ g.moveTo(ax,ay); g.quadraticCurveTo(ax-(ax-lx)*.36,ay+(ly-ay)*.62,lx,ly);
  g.quadraticCurveTo(ax,my,rx,ry); g.quadraticCurveTo(ax+(rx-ax)*.36,ay+(ry-ay)*.62,ax,ay); }
 g.fill(); g.fillStyle=frost; g.beginPath();
 for(const [ax,ay,lx,ly] of T){ g.moveTo(ax,ay); g.quadraticCurveTo(ax-(ax-lx)*.36,ay+(ly-ay)*.62,lx,ly);
  g.quadraticCurveTo(ax-(ax-lx)*.3,ay+(ly-ay)*.86,ax,ay); }
 g.fill(); }
/* Painterly wind-sculpted Bohemian winter spruces (6 asymmetric silhouettes, organic boughs). */
function extPineCache(){
 if(_extPines)return _extPines;
 _extPines=[];
 for(let v=0;v<6;v++){
  const w=260,h=430,c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'),cx=w/2,lean=(extHash(v*31.7)-.5)*22;
  const asymL=.82+extHash(v*7.3)*.34,asymR=.82+extHash(v*13.1)*.34;
  // mossy-dark tapered trunk with flared root base
  const tw=12+(v%3)*2.5;
  const tg=g.createLinearGradient(cx-tw,0,cx+tw,0);
  tg.addColorStop(0,'#27201e'); tg.addColorStop(.45,'#12151f'); tg.addColorStop(1,'#050810');
  g.fillStyle=tg;
  g.beginPath();
  g.moveTo(cx-tw*1.15,h); g.quadraticCurveTo(cx-tw*.55,h*.90,cx-tw*.15+lean,h*.12);
  g.lineTo(cx+tw*.15+lean,h*.12); g.quadraticCurveTo(cx+tw*.55,h*.90,cx+tw*1.15,h);
  g.closePath(); g.fill();
  extPineBoughs(g,v,w,h,cx,lean,asymL,asymR);
  _extPines.push(c);
 }
 return _extPines;
}
/* Irregular sweeping spruce bough clusters and moonlit snow pillows. */
function extPineBoughs(g,v,w,h,cx,lean,asymL,asymR){
  // irregular sweeping bough clusters (some gaps showing trunk, wind-drooped tips)
  const rows=11+(v%4);
  for(let i=0;i<rows;i++){
   const f=i/(rows-1);
   if(i>1&&i<rows-2&&extHash(v*47+i*11)<.12)continue; // natural gap in old forest spruce
   const ty=h*(.83-f*.74)+(extHash(v*19+i*7)-.5)*10;
   const bx=cx+lean*f;
   const spanL=w*(.42-f*.34)*asymL*(.72+extHash(v*17+i*5)*.44);
   const spanR=w*(.42-f*.34)*asymR*(.72+extHash(v*23+i*9)*.44);
   const drop=24+(1-f)*34;
   // dark feathered underside foliage with gothic ink contour
   const fg=g.createLinearGradient(bx-spanL,ty-drop*.4,bx+spanR,ty+drop*.7);
   fg.addColorStop(0,'#1d3852'); fg.addColorStop(.44,'#0d1e30'); fg.addColorStop(1,'#040913');
   g.fillStyle=fg; g.strokeStyle='rgba(4,7,14,.86)'; g.lineWidth=1.7; g.lineJoin='round';
   g.beginPath(); g.moveTo(bx,ty-drop*.65);
   const segs=5;
   for(let j=1;j<=segs;j++){
    const jf=j/segs,px=bx-spanL*jf,py=ty-drop*.48+drop*(1.05*Math.pow(jf,1.25))+(extHash(v*11+i*3+j)-.5)*9;
    g.lineTo(px+8*(1-jf),py-7); g.lineTo(px,py);
   }
   for(let j=segs-1;j>=0;j--){
    const jf=j/segs,px=bx-spanL*jf*.86,py=ty+drop*(.36+.26*Math.sin(jf*3.14))+(extHash(v*29+i*5+j)-.5)*8;
    g.lineTo(px-3,py+5); g.lineTo(px+4,py-3);
   }
   for(let j=1;j<=segs;j++){
    const jf=j/segs,px=bx+spanR*jf*.86,py=ty+drop*(.36+.26*Math.sin(jf*3.14))+(extHash(v*37+i*7+j)-.5)*8;
    g.lineTo(px-4,py-3); g.lineTo(px+3,py+5);
   }
   for(let j=segs;j>=1;j--){
    const jf=j/segs,px=bx+spanR*jf,py=ty-drop*.48+drop*(1.05*Math.pow(jf,1.25))+(extHash(v*41+i*9+j)-.5)*9;
    g.lineTo(px,py); g.lineTo(px-8*(1-jf),py-7);
   }
   g.closePath(); g.fill(); g.stroke();
   if(i>0&&extHash(v*53+i*13)>.2){
    const sL=spanL*(.46+extHash(v*7+i)*.36),sR=spanR*(.24+extHash(v*13+i)*.30);
    const sg=g.createLinearGradient(bx-sL,ty-drop*.6,bx+sR,ty+drop*.16);
    sg.addColorStop(0,'rgba(224,240,255,.68)'); sg.addColorStop(.54,'rgba(148,186,220,.34)');
    sg.addColorStop(1,'rgba(72,106,144,0)');
    g.fillStyle=sg;
    g.beginPath(); g.moveTo(bx-2,ty-drop*.58);
    g.quadraticCurveTo(bx-sL*.55,ty-drop*.24,bx-sL,ty+drop*.16);
    g.quadraticCurveTo(bx-sL*.48,ty-drop*.02,bx-4,ty-drop*.08);
    g.quadraticCurveTo(bx+sR*.45,ty-drop*.12,bx+sR,ty+drop*.10);
    g.quadraticCurveTo(bx+sR*.40,ty-drop*.28,bx-2,ty-drop*.58);
    g.closePath(); g.fill();
   }
  }
}
/* Gnarled Bohemian winter birch sprites: inked silver trunks, split crowns, frost-dusted twigs. */
function extBirchCache(){
 if(_extBirches)return _extBirches;
 _extBirches=[];
 for(let v=0;v<4;v++){
  const w=210,h=390,c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'),cx=w/2,bend=(v%2===0?-1:1)*(16+v*5);
  const txAt=f=>cx+bend*Math.pow(f,1.4)+Math.sin(f*4.2+v)*7;
  const tg=g.createLinearGradient(cx-12,0,cx+12,0);
  tg.addColorStop(0,'rgba(196,220,240,.9)'); tg.addColorStop(.44,'rgba(106,132,158,.9)');
  tg.addColorStop(1,'rgba(22,32,48,.95)');
  g.fillStyle=tg; g.strokeStyle='rgba(4,8,15,.88)'; g.lineWidth=1.7;
  g.beginPath(); g.moveTo(cx-10,h);
  for(let s=1;s<=14;s++){ const f=s/14,r=9*(1-f*.76); g.lineTo(txAt(f)-r,h*(1-f*.86)); }
  for(let s=14;s>=0;s--){ const f=s/14,r=9*(1-f*.76); g.lineTo(txAt(f)+r,h*(1-f*.86)); }
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle='rgba(8,14,24,.74)';
  for(let s=1;s<28;s++){
   const f=s/32,y=h*(1-f*.86),tx=txAt(f),bw=4+extHash(s*7+v*11)*6;
   g.fillRect(tx-bw*.55,y,bw,1.9+extHash(s*3+v)*1.2);
  }
  const drawBranch=(x0,y0,ang,len,lw,depth)=>{
   if(depth<=0||len<10)return;
   const mx=x0+Math.cos(ang)*len*.52,my=y0+Math.sin(ang)*len*.52-4;
   const x1=x0+Math.cos(ang)*len,y1=y0+Math.sin(ang)*len;
   g.strokeStyle=depth>1?'rgba(18,28,42,.9)':'rgba(44,64,88,.72)';
   g.lineWidth=lw; g.lineCap='round';
   g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo(mx,my,x1,y1); g.stroke();
   if(depth>1){
    g.strokeStyle='rgba(214,234,252,.32)'; g.lineWidth=Math.max(.7,lw*.45);
    g.beginPath(); g.moveTo(x0,y0-1); g.quadraticCurveTo(mx,my-1,x1,y1-1); g.stroke();
   }
   drawBranch(x1,y1,ang-.42-(extHash(x1+depth)*.2),len*.66,lw*.64,depth-1);
   drawBranch(x1,y1,ang+.36+(extHash(y1+depth)*.2),len*.62,lw*.60,depth-1);
  };
  for(let b=0;b<7;b++){
   const f=.32+b*.085,bx=txAt(f),by=h*(1-f*.86),dir=(b+v)%2===0?-1:1;
   drawBranch(bx,by,-Math.PI/2+dir*(.55+extHash(b*9+v)*.55),38+extHash(b*5+v)*32,2.8-b*.18,3);
  }
  drawBranch(txAt(1),h*.14,-Math.PI/2+(bend>0?.18:-.18),44,2.5,3);
  _extBirches.push(c);
 }
 return _extBirches;
}
/* Pre-baked weathered roadside props: 0 stone wall, 1 timber fence, 2 granite crag, 3 estate iron railing. */
function extRoadWallCache(){ return _extWalls||(_extWalls=[extVergeSprite(200,72,extVergeWall),extVergeSprite(196,74,extVergeFence),
 extVergeSprite(150,72,extVergeRock),extVergeSprite(184,82,extVergeRails)]); }
/** What stands by the road, w x h stage px, painted once at WALL_PX px per stage px. */
function extVergeSprite(w,h,draw){ const c=document.createElement('canvas'); c.width=w*WALL_PX; c.height=h*WALL_PX;
 const g=c.getContext('2d'); g.scale(WALL_PX,WALL_PX); g.lineJoin='round'; draw(g); return c; }
const WALL_PX=2;
/** Snow lying along the line pts (left to right), th deep: a soft wind-worn bank, grey-blue below, never brighter than the road's. */
function extVergeSnow(g,pts,th){ const up=pts.map(([x,y],i)=>[x,y-th*(i&&i<pts.length-1?.7+.55*extHash(x*.31+i):.1)]);
 const y0=Math.min(...up.map(p=>p[1])),y1=Math.max(...pts.map(p=>p[1]))+2,q=g.createLinearGradient(0,y0,0,y1);
 q.addColorStop(0,'#b9cbe0'); q.addColorStop(.55,'#8ca3bf'); q.addColorStop(1,'#546a86'); g.fillStyle=q; g.beginPath(); g.moveTo(...up[0]);
 for(let i=1;i<up.length;i++){ const [ax,ay]=up[i-1],[bx,by]=up[i]; g.quadraticCurveTo(ax,ay,(ax+bx)/2,(ay+by)/2); }
 g.lineTo(...up[up.length-1]);
 for(let i=pts.length-1;i>=0;i--)g.lineTo(pts[i][0],pts[i][1]+1+1.8*extHash(pts[i][0]*.7)); g.closePath(); g.fill(); }
/** A dry-stone wall, half fallen: courses of odd stones, lower towards both ends. */
function extVergeWall(g){ const topAt=x=>14+30*Math.pow(Math.abs(x-92)/92,3.2),tones=['#33435a','#2a384c','#3a4a60','#263243'];
 for(let row=0,y=64;row<4;row++){ const h=[15,14,12,11][row];
  for(let x=5+row*5+extHash(row*7)*6,n=0;x<190-row*7;n++){ const s=row*31+n*7,w=17+extHash(s)*17,e=k=>(extHash(s+k)-.5)*3;
   if(y-h>=topAt(x+w/2)-5)findStone(g,[[x+1,y+e(1)*.4],[x+e(2)*.5,y-h*.6],[x+3+e(3),y-h+e(4)*.6],[x+w-4+e(5),y-h+e(6)*.6],
    [x+w-1,y-h*.5],[x+w-1.5+e(7)*.3,y+e(8)*.4]],tones[Math.floor(extHash(s+9)*4)],s+3,false);
   x+=w; }
  y-=h-1; }
 const cap=[]; for(let x=24;x<=164;x+=14)cap.push([x,topAt(x)+3+2*extHash(x)]);
 extVergeSnow(g,cap,6); extVergeSnow(g,[[2,66],[22,62],[48,65],[84,66],[120,63],[158,64],[196,67]],5); }
/** A cattle fence: hewn posts out of true, sagging rails, one of them broken off. */
function extVergeFence(g){ const wood='#33261b';
 findBeam(g,12,30,99,34,6,'#3a2b1e'); findBeam(g,97,33,184,28,6,wood); findBeam(g,10,48,100,51,6,wood);
 findBeam(g,98,50,150,59,6,'#2c2018');
 for(const [x,y,l] of [[18,16,-2],[98,14,2],[177,17,-3]]){ findBeam(g,x+l,y,x,68,9.5,'#3d2d1f'); campGrain(g,x-4,y+2,8,48,x,.4,.1); }
 extVergeSnow(g,[[24,28],[44,29],[66,30],[92,31]],3.4); extVergeSnow(g,[[104,30],[128,28],[150,27],[172,26]],3.4);
 extVergeSnow(g,[[24,46],[50,47],[90,48]],2.6);
 for(const [x,y] of [[16,16],[100,14],[174,17]])extVergeSnow(g,[[x-6,y+1],[x,y],[x+6,y+1]],4.5);
 extVergeSnow(g,[[2,70],[30,66],[70,69],[104,66],[150,69],[194,70]],4); }
/** Boulders left by the frost, a big one and what split off it. */
function extVergeRock(g){ findStone(g,[[96,64],[94,48],[106,39],[124,42],[136,54],[139,64]],'#2b384b',57,false);
 findStone(g,[[10,65],[14,42],[27,25],[52,13],[74,17],[93,31],[106,50],[110,65]],'#35455b',21,false);
 g.strokeStyle='rgba(6,10,18,.5)'; g.lineWidth=1.2; g.beginPath();
 g.moveTo(55,20); g.lineTo(62,36); g.lineTo(54,48); g.lineTo(60,64); g.stroke();
 extVergeSnow(g,[[24,31],[36,22],[52,15],[64,16],[76,20],[90,30]],5); extVergeSnow(g,[[100,45],[108,40],[122,42],[131,49]],3.6);
 extVergeSnow(g,[[2,67],[28,63],[66,66],[104,63],[148,67]],4.5); }
/** Railings of the estate: iron spears, one of them bent, between two piers of dressed stone. */
function extVergeRails(g){ const iron='#1c2532';
 for(let i=0;i<8;i++){ const x=35+i*16,l=i===4?6:0; findBeam(g,x,70,x+l,24+(i===4?3:0),2,iron); g.fillStyle='#0c121b'; g.beginPath();
  g.moveTo(x+l,15+(i===4?4:0)); g.lineTo(x+l-3.2,25); g.lineTo(x+l,28); g.lineTo(x+l+3.2,25); g.closePath(); g.fill(); }
 findBeam(g,24,36,160,36,2.6,iron); findBeam(g,24,60,160,60,2.6,iron); extVergeSnow(g,[[30,35],[60,35],[90,35],[124,35],[154,35]],1.7);
 for(const x of [18,166]){
  for(let k=0,y=72;k<3;k++,y-=16)findStone(g,[[x-10,y],[x-10,y-16],[x+10,y-16],[x+10,y]],k%2?'#334257':'#3a4a61',x+k*9,false);
  findStone(g,[[x-13,24],[x-12,18],[x+12,18],[x+13,24]],'#42536b',x,false); extVergeSnow(g,[[x-12,18],[x-5,17],[x+4,17],[x+12,18]],5); }
 extVergeSnow(g,[[2,75],[30,72],[92,75],[150,72],[182,75]],4); }
/* Pre-baked organic overhanging snow-spruce bough for subtle corner edge framing. */
function extBoughSprite(){
 if(_extBough)return _extBough;
 const w=210,h=124,c=document.createElement('canvas'); c.width=w; c.height=h;
 const g=c.getContext('2d');
 g.fillStyle='#040810';
 g.beginPath(); g.moveTo(0,0); g.lineTo(185,0);
 g.quadraticCurveTo(140,26,102,32); g.quadraticCurveTo(116,48,78,54);
 g.quadraticCurveTo(84,72,46,78); g.quadraticCurveTo(48,96,16,108); g.lineTo(0,116); g.closePath();
 g.fill();
 g.fillStyle='rgba(176,208,240,.16)';
 g.beginPath(); g.moveTo(0,4); g.lineTo(164,4); g.quadraticCurveTo(114,20,76,26);
 g.lineTo(0,30); g.closePath(); g.fill();
 _extBough=c; return c;
}
