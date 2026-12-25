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
/* Seamless tiling distant conifer ridges with ragged organic tree crowns; drawn at the height asked for (extLike). */
function extRidgeTile(layer,h,band){
 const tileW=layer===0?1024:960,kind=layer+'|'+band,old=extLike(EXT_RIDGE,kind,h); if(old)return old;
 const c=document.createElement('canvas'); c.width=tileW; c.height=h;
 const g=c.getContext('2d'),baseY=h;
 const hillAt=x=>{
  const ph=x/tileW*Math.PI*2;
  return layer===0
   ?(h*.34+Math.sin(ph+.8)*h*.12+Math.sin(ph*3)*h*.05)
   :(h*.36+Math.sin(ph*2+.4)*h*.10+Math.sin(ph*4+1.5)*h*.04);
 };
 const bg=g.createLinearGradient(0,h*.2,0,h);
 if(layer===0){ bg.addColorStop(0,band===1?'#153048':band===2?'#142134':'#1c2e48'); bg.addColorStop(1,'#0c1728'); }
 else{ bg.addColorStop(0,band===1?'#0e2236':band===2?'#0c1626':'#111f33'); bg.addColorStop(1,'#070f1c'); }
 g.fillStyle=bg;
 g.beginPath(); g.moveTo(0,baseY);
 for(let x=0;x<=tileW;x+=10)g.lineTo(x,baseY-hillAt(x));
 g.lineTo(tileW,baseY); g.closePath(); g.fill();
 const count=layer===0?104:78;
 const colMain=layer===0?(band===1?'#152e46':'#192b43'):(band===1?'#0c1f32':'#0e1c2f');
 const colRim=layer===0?'rgba(186,216,246,.14)':'rgba(164,198,234,.11)';
 for(let i=0;i<count;i++){
  const cx=extHash(i*19.7+layer*71)*tileW;
  const th=(layer===0?18:26)+extHash(i*13.3+layer*41)*(layer===0?28:46);
  const tw=th*(.24+extHash(i*7.9+layer*23)*.18);
  const by=baseY-hillAt(cx)+8;
  for(const ox of [0,-tileW,tileW]){
   const x=cx+ox; if(x<-tw*2||x>tileW+tw*2)continue;
   g.fillStyle=colMain;
   const tiers=layer===0?3:4;
   for(let t=0;t<tiers;t++){
    const f=t/tiers,w=tw*(1-f*.55)*(.85+extHash(i*5+t)*.3),ty=by-th*(.28+f*.72),bb=by-th*(f*.52);
    g.beginPath(); g.moveTo(x+(extHash(i+t)-.5)*3,ty); g.lineTo(x-w,bb); g.lineTo(x+w*.92,bb); g.closePath(); g.fill();
   }
   if(extHash(i*5.3+layer)>.48){
    g.fillStyle=colRim;
    g.beginPath(); g.moveTo(x,by-th); g.lineTo(x-tw*.5,by-th*.44); g.lineTo(x-tw*.06,by-th*.54); g.closePath(); g.fill();
   }
  }
 }
 const mg=g.createLinearGradient(0,h*.52,0,h);
 mg.addColorStop(0,'rgba(128,170,212,0)');
 mg.addColorStop(.72,`rgba(124,166,208,${layer===0?.22:.15})`);
 mg.addColorStop(1,'rgba(10,18,32,0)');
 g.fillStyle=mg; g.fillRect(0,h*.52,tileW,h*.48);
 if(EXT_RIDGE.size>8)EXT_RIDGE.delete(EXT_RIDGE.keys().next().value); // three a region, two regions
 EXT_RIDGE.set(kind+'|'+h,c); return c;
}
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
function extRoadWallCache(){
 if(_extWalls)return _extWalls;
 _extWalls=[];
 { const c=document.createElement('canvas'); c.width=190; c.height=68; const g=c.getContext('2d');
  for(let row=0;row<2;row++)for(let x=6;x<176;){
   const sw=20+Math.floor(extHash(x*3.1+row*19)*20),sh=16,y=row===0?42:26;
   const sg=g.createLinearGradient(x,y,x,y+sh); sg.addColorStop(0,'#536a84'); sg.addColorStop(1,'#182232');
   g.fillStyle=sg; g.strokeStyle='#050811'; g.lineWidth=2;
   g.beginPath(); g.roundRect(x,y,sw,sh,3); g.fill(); g.stroke(); x+=sw+2; }
  g.fillStyle='rgba(216,236,254,.84)'; g.beginPath(); g.moveTo(5,27);
  for(let x=5;x<=182;x+=16)g.quadraticCurveTo(x+8,17-extHash(x)*5,Math.min(182,x+16),27);
  g.lineTo(182,32); g.lineTo(5,32); g.closePath(); g.fill(); _extWalls.push(c); }
 { const c=document.createElement('canvas'); c.width=196; c.height=74; const g=c.getContext('2d');
  g.strokeStyle='#050811'; g.lineWidth=2;
  for(const [rx,ang] of [[18,-.05],[98,.04],[176,-.06]]){
   g.save(); g.translate(rx,66); g.rotate(ang);
   g.fillStyle='#2b1d12'; g.beginPath(); g.roundRect(-5,-50,10,50,2); g.fill(); g.stroke();
   g.fillStyle='rgba(216,236,254,.8)'; g.beginPath(); g.ellipse(0,-50,6,2.8,0,Math.PI,0); g.fill(); g.restore(); }
  for(const ry of [27,45]){
   g.fillStyle='#3d2a1b'; g.fillRect(10,ry,174,6.5); g.strokeRect(10,ry,174,6.5);
   g.fillStyle='rgba(216,236,254,.7)'; g.fillRect(12,ry-1.6,170,2.8); }
  _extWalls.push(c); }
 { const c=document.createElement('canvas'); c.width=132; c.height=68; const g=c.getContext('2d');
  const bg=g.createLinearGradient(14,16,112,60);
  bg.addColorStop(0,'#607892'); bg.addColorStop(.5,'#2e4056'); bg.addColorStop(1,'#111a28');
  g.fillStyle=bg; g.strokeStyle='#050811'; g.lineWidth=2.1;
  g.beginPath(); g.moveTo(8,60); g.lineTo(20,28); g.lineTo(52,13); g.lineTo(80,21);
  g.lineTo(100,32); g.lineTo(118,60); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle='rgba(8,14,24,.65)'; g.lineWidth=1.5;
  g.beginPath(); g.moveTo(52,14); g.lineTo(61,42); g.lineTo(44,56); g.stroke();
  g.fillStyle='rgba(220,238,255,.84)'; g.beginPath(); g.moveTo(20,28); g.lineTo(52,12); g.lineTo(80,21);
  g.quadraticCurveTo(50,33,20,28); g.closePath(); g.fill(); _extWalls.push(c); }
 { const c=document.createElement('canvas'); c.width=176; c.height=82; const g=c.getContext('2d');
  g.strokeStyle='#050811'; g.lineWidth=2;
  for(const ry of [38,60]){ g.beginPath(); g.moveTo(22,ry); g.lineTo(154,ry); g.stroke(); }
  for(let i=0;i<7;i++){ const px=34+i*18,lean=(i===3?.11:0);
   g.save(); g.translate(px,68); g.rotate(lean); g.strokeStyle='#121924'; g.lineWidth=2.4;
   g.beginPath(); g.moveTo(0,0); g.lineTo(0,-42); g.stroke();
   g.fillStyle='#1d2736'; g.beginPath(); g.moveTo(0,-49); g.lineTo(-3,-41); g.lineTo(3,-41); g.closePath(); g.fill(); g.restore(); }
  for(const px of [18,158]){ const pg=g.createLinearGradient(px-10,18,px+10,72);
   pg.addColorStop(0,'#5a718b'); pg.addColorStop(1,'#1a2536'); g.fillStyle=pg; g.strokeStyle='#050811'; g.lineWidth=2;
   g.beginPath(); g.roundRect(px-10,20,20,52,3); g.fill(); g.stroke();
   g.fillStyle='rgba(220,238,255,.86)'; g.beginPath(); g.ellipse(px,20,11.5,4,0,Math.PI,0); g.fill(); }
  _extWalls.push(c); }
 return _extWalls;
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
