/* The Hollow Estate · js/scene-exterior-trees.js
   Pre-baked conifer skyline ridges, asymmetric winter spruces, gnarled birches and roadside walls.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_RIDGE=/** @type {Map<string,HTMLCanvasElement>} */(new Map());
let _extPines=null,_extBirches=null,_extBough=null,_extWood=/** @type {any} */(null);
onCanvasesLost(()=>{ EXT_RIDGE.clear(); _extPines=_extBirches=_extBough=_extWood=null; });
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
