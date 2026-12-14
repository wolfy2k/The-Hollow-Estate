/* The Hollow Estate — Ještěd · js/scene-exterior-sprites.js
   Pre-baked offscreen caches for the Kingdom Two Crowns-style horizontal
   exterior renderer: distinct depth-band winter skies, prominent grounded
   Ještěd mountain chain, organic conifer skylines, asymmetric winter spruces,
   gnarled birches, and weathered roadside masonry/fences.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _extSky=null,_extSkyKey='',_extMtn=null,_extMtnKey='';
let _extRidges={},_extPines=null,_extBirches=null,_extWalls=null,_extBough=null;
function extHash(n){ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }

/* Pre-baked vertical winter sky per depth band:
   0 = Village Dusk (amber-violet twilight), 1 = High Ridge (boreal aurora base),
   2 = Ještěd Storm (brooding indigo-slate blizzard). */
function extSkyCache(w,h,band){
 const key=w+'x'+h+'|'+band;
 if(_extSky&&_extSkyKey===key)return _extSky;
 const c=document.createElement('canvas'); c.width=w; c.height=h;
 const g=c.getContext('2d');
 const sky=g.createLinearGradient(0,0,0,h);
 if(band===0){
  sky.addColorStop(0,'#060b18'); sky.addColorStop(.30,'#101d35');
  sky.addColorStop(.60,'#213654'); sky.addColorStop(.82,'#3c4e6c');
  sky.addColorStop(.94,'#5a5869'); sky.addColorStop(1,'#6d626a');
 }else if(band===1){
  sky.addColorStop(0,'#030914'); sky.addColorStop(.30,'#081b30');
  sky.addColorStop(.62,'#0f3149'); sky.addColorStop(.85,'#1b4960'); sky.addColorStop(1,'#2f6277');
 }else{
  sky.addColorStop(0,'#04070e'); sky.addColorStop(.36,'#0b1424');
  sky.addColorStop(.70,'#17253a'); sky.addColorStop(1,'#283a52');
 }
 g.fillStyle=sky; g.fillRect(0,0,w,h);
 // crisp high-altitude stars (muted under storm clouds in band 2)
 const starCount=band===2?28:92;
 for(let i=0;i<starCount;i++){
  const sx=extHash(i*13.7)*w,sy=extHash(i*29.3)*h*.56;
  const r=.4+extHash(i*7.1)*1.25;
  const a=(.16+extHash(i*19.1)*.62)*(band===2?.35:1);
  g.fillStyle=`rgba(232,244,255,${a})`;
  g.beginPath(); g.arc(sx,sy,r,0,6.283); g.fill();
  if(r>1.25&&band<2){
   g.strokeStyle=`rgba(220,238,255,${a*.45})`; g.lineWidth=.7;
   g.beginPath(); g.moveTo(sx-r*2.6,sy); g.lineTo(sx+r*2.6,sy);
   g.moveTo(sx,sy-r*2.6); g.lineTo(sx,sy+r*2.6); g.stroke();
  }
 }
 // band 0: warm amber-rose dusk horizon glow behind the ridge
 if(band===0){
  const dusk=g.createRadialGradient(w*.58,h*.98,20,w*.58,h*.98,w*.68);
  dusk.addColorStop(0,'rgba(244,178,118,.30)'); dusk.addColorStop(.45,'rgba(202,134,116,.14)');
  dusk.addColorStop(1,'rgba(120,100,140,0)');
  g.fillStyle=dusk; g.fillRect(0,0,w,h); // whole sky: a clipped rect left a hard band where the glow was still bright
 }else if(band===1){
  // band 1: soft radial aurora glow (no hard rect boundary; live ribbons animate on top in draw)
  const ag=g.createRadialGradient(w*.52,h*.30,18,w*.52,h*.36,w*.58);
  ag.addColorStop(0,'rgba(72,220,188,.15)');
  ag.addColorStop(.55,'rgba(110,164,236,.09)');
  ag.addColorStop(1,'rgba(72,190,178,0)');
  g.fillStyle=ag; g.fillRect(0,0,w,h);
 }else{
  // band 2: heavy brooding storm cloud ceiling
  const st=g.createLinearGradient(0,0,0,h*.62);
  st.addColorStop(0,'rgba(18,28,44,.55)'); st.addColorStop(.6,'rgba(44,62,86,.22)'); st.addColorStop(1,'rgba(44,62,86,0)');
  g.fillStyle=st; g.fillRect(0,0,w,h*.62);
 }
 const hg=g.createLinearGradient(0,h*.56,0,h);
 hg.addColorStop(0,'rgba(168,204,238,0)');
 hg.addColorStop(1,`rgba(168,204,238,${band===0?.20:band===1?.26:.19})`);
 g.fillStyle=hg; g.fillRect(0,h*.56,w,h*.44);
 _extSky=c; _extSkyKey=key; return c;
}

/* Mountain mass vertical gradient shared by the rolling ridge and Ještěd massif. */
function extMtnGrad(g,y0,y1,band){
 const mg=g.createLinearGradient(0,y0,0,y1);
 if(band===0){ mg.addColorStop(0,'#2f4463'); mg.addColorStop(.42,'#1b2e48'); mg.addColorStop(1,'#0c1626'); }
 else if(band===1){ mg.addColorStop(0,'#21425d'); mg.addColorStop(.45,'#122940'); mg.addColorStop(1,'#091525'); }
 else{ mg.addColorStop(0,'#1e2e44'); mg.addColorStop(.48,'#111e30'); mg.addColorStop(1,'#09111d'); }
 return mg;
}

/* Iconic Ještěd tower: a slender hyperboloid flaring into the hotel ring at its foot, a needle mast above.
   Returns the y of the beacon (needle tip). */
function extJestedTower(g,peakX,peakY,h,band){
 const th=Math.min(118,Math.max(50,h*.22)),tw=th*.3;
 const ty=Math.max(peakY(peakX-tw),peakY(peakX+tw))+4,top=ty-th,nw=tw*.13;
 const shell=()=>{ g.beginPath(); g.moveTo(peakX-tw,ty);
  g.bezierCurveTo(peakX-tw*.42,ty-th*.18,peakX-nw*1.2,ty-th*.6,peakX-nw,top);
  g.lineTo(peakX+nw,top); g.bezierCurveTo(peakX+nw*1.2,ty-th*.6,peakX+tw*.42,ty-th*.18,peakX+tw,ty); g.closePath(); };
 const tg=g.createLinearGradient(peakX-tw,0,peakX+tw,0);
 tg.addColorStop(0,'#5a6f8c'); tg.addColorStop(.32,'#30435e'); tg.addColorStop(.62,'#18263a'); tg.addColorStop(1,'#0a121e');
 shell(); g.fillStyle=tg; g.fill();
 g.save(); shell(); g.clip(); // the shell's horizontal ribs catching the moon
 g.strokeStyle='rgba(205,225,248,.16)'; g.lineWidth=.8;
 for(let i=1;i<9;i++){ const yy=ty-th*(i/9)*.96; g.beginPath(); g.moveTo(peakX-tw,yy); g.lineTo(peakX+tw,yy); g.stroke(); }
 g.restore();
 g.strokeStyle='rgba(225,240,255,.55)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(peakX-tw+1,ty);
 g.bezierCurveTo(peakX-tw*.42,ty-th*.18,peakX-nw*1.2,ty-th*.6,peakX-nw,top); g.stroke();
 shell(); g.strokeStyle='rgba(4,8,14,.7)'; g.lineWidth=1; g.stroke();
 // hotel ring at the foot: a pale band of lit windows following the flare
 g.fillStyle='#1a273a'; g.beginPath(); g.ellipse(peakX,ty-1,tw*1.04,2.6,0,0,6.283); g.fill();
 for(const [fy,a] of [[.07,.92],[.15,.7]]){ const yy=ty-th*fy,hw=tw*(1-fy*2.4);
  for(let i=-3;i<=3;i++){ const wx=peakX+i*hw*.27;
   g.fillStyle=`rgba(255,${206+i*4},${126+i*6},${a*(1-Math.abs(i)*.08)})`; g.fillRect(wx-1.1,yy,2.2,1.9); } }
 // needle mast with a cross-arm, and the snow saddle the tower stands in
 g.strokeStyle='#22324a'; g.lineCap='round';
 g.lineWidth=2.2; g.beginPath(); g.moveTo(peakX,top); g.lineTo(peakX,top-th*.42); g.stroke();
 g.lineWidth=1; g.beginPath(); g.moveTo(peakX-3,top-th*.18); g.lineTo(peakX+3,top-th*.18); g.stroke();
 g.strokeStyle='rgba(225,240,255,.4)'; g.beginPath(); g.moveTo(peakX-.6,top); g.lineTo(peakX-.6,top-th*.4); g.stroke();
 const sn=g.createRadialGradient(peakX,ty+3,2,peakX,ty+3,tw*1.3);
 sn.addColorStop(0,band===2?'rgba(170,192,218,.3)':'rgba(205,224,246,.32)'); sn.addColorStop(1,'rgba(205,224,246,0)');
 g.fillStyle=sn; g.beginPath(); g.ellipse(peakX,ty+4,tw*1.3,5,0,0,6.283); g.fill();
 return top-th*.42;
}

/* Ještěd's ridge line: a broad cone on a pedestal with shoulders, crags strongest near the summit. */
function extJestedProfile(h,peakX){ const baseY=h;
 return x=>{
  const d=Math.abs(x-peakX),u=d/255,near=Math.exp(-u*u*.7);
  const ped=Math.exp(-Math.pow(d/320,2))*h*.12;
  const cone=Math.exp(-Math.pow(u,1.65)*1.55)*h*.46;
  const crag=(Math.sin(x*.052)*.012+Math.cos(x*.11)*.007+Math.sin(x*.23+1.3)*.004
   +(extHash(Math.floor(x/9))-.5)*.006)*h*near;
  const shL=Math.exp(-Math.pow((x-(peakX-215))/105,2))*h*.11;
  const shR=Math.exp(-Math.pow((x-(peakX+195))/95,2))*h*.09;
  const edge=d<340?1:Math.max(0,Math.cos((d-340)/(peakX-340)*Math.PI*.5));
  return Math.max(h*.25,baseY-(ped+cone+shL+shR+crag)*edge);
 };
}

/* Fall-line ribs and gullies down the massif: moonlit snow on each rib's west face, shadow on its east. */
function extJestedRibs(g,peakX,peakY,baseY){
 for(let i=0;i<70;i++){
  const off=(extHash(i*3.7+.4)-.5)*640,x0=peakX+off,top=peakY(x0)+2;
  const y0=top+(i%3?extHash(i*9.3)*(baseY-top)*.45:0); // a third start on the crest, the rest mid-slope
  if(y0>baseY-24)continue;
  const dir=off<0?-1:1,len=(baseY-y0)*(.14+extHash(i*5.1)*.36),slope=.1+extHash(i*2.3)*.35;
  const pts=[]; for(let k=0;k<=9;k++){ const f=k/9;
   pts.push([x0+dir*len*slope*f+(extHash(i*13+k)-.5)*5*Math.min(1,f*3),y0+len*f]); }
  const lit=dir<0?.2:.08,wid=f=>(1-f)*(2+extHash(i*7.7)*3.5)+.4;
  g.fillStyle=`rgba(222,236,252,${lit})`; g.beginPath();
  pts.forEach(([px,py],k)=>k?g.lineTo(px,py):g.moveTo(px,py));
  for(let k=9;k>=0;k--)g.lineTo(pts[k][0]-wid(k/9),pts[k][1]); g.closePath(); g.fill();
  g.fillStyle='rgba(4,8,16,.26)'; g.beginPath();
  pts.forEach(([px,py],k)=>k?g.lineTo(px,py):g.moveTo(px,py));
  for(let k=9;k>=0;k--)g.lineTo(pts[k][0]+wid(k/9)*1.4,pts[k][1]); g.closePath(); g.fill();
 }
}

/* Rock speckle and a treeline of tiny spruces on the lower slopes (gives the massif its scale). */
function extJestedTexture(g,peakX,peakY,peakW,baseY,h){
 for(let i=0;i<900;i++){ const x=extHash(i*1.91)*peakW,y=peakY(x)+extHash(i*2.73)*(baseY-peakY(x)),r=extHash(i*.71);
  g.fillStyle=r<.6?`rgba(2,6,14,${.18*r})`:`rgba(215,232,250,${.16*(r-.5)})`; g.fillRect(x,y,1.4,1.4); }
 const tl=baseY-h*.2;
 for(let i=0;i<220;i++){ const x=extHash(i*4.13+9)*peakW,top=Math.max(peakY(x)+14,tl+extHash(i*6.1)*h*.06);
  if(top>baseY-6)continue;
  const y=top+extHash(i*8.3)*(baseY-top)*.6,th=5+extHash(i*3.9)*7;
  g.fillStyle='rgba(6,13,24,.72)'; g.beginPath(); g.moveTo(x,y-th); g.lineTo(x-th*.32,y); g.lineTo(x+th*.32,y); g.closePath(); g.fill();
  g.fillStyle='rgba(210,228,248,.22)'; g.beginPath(); g.moveTo(x,y-th); g.lineTo(x-th*.14,y-th*.55); g.lineTo(x,y-th*.62); g.fill(); }
}

/* Standalone unique Ještěd peak & tower sprite (drawn once, never tiled across wide screens). */
function extJestedSprite(h,band){
 const peakW=920,peakX=peakW/2,baseY=h;
 const c=document.createElement('canvas'); c.width=peakW; c.height=h;
 const g=c.getContext('2d'),peakY=extJestedProfile(h,peakX);
 const summitY=peakY(peakX);
 g.beginPath(); g.moveTo(0,baseY);
 for(let x=0;x<=peakW;x+=3)g.lineTo(x,peakY(x));
 g.lineTo(peakW,baseY); g.closePath();
 g.fillStyle=extMtnGrad(g,summitY,baseY,band); g.fill();
 g.save(); g.clip();
 // moonlit west face, shadowed east face (soft, curved terminator rather than a straight wedge)
 const snG=g.createLinearGradient(peakX-260,summitY,peakX+20,baseY);
 snG.addColorStop(0,'rgba(220,238,255,.24)'); snG.addColorStop(.6,'rgba(182,212,244,.08)'); snG.addColorStop(1,'rgba(140,176,216,0)');
 g.fillStyle=snG; g.fillRect(0,summitY,peakX+30,baseY-summitY);
 const shG=g.createLinearGradient(peakX-10,0,peakX+260,0);
 shG.addColorStop(0,'rgba(6,11,22,0)'); shG.addColorStop(.25,'rgba(6,11,22,.32)'); shG.addColorStop(1,'rgba(6,11,22,.2)');
 g.fillStyle=shG; g.fillRect(peakX-10,summitY,peakW-peakX+10,baseY-summitY);
 extJestedRibs(g,peakX,peakY,baseY);
 extJestedTexture(g,peakX,peakY,peakW,baseY,h);
 const fog=g.createLinearGradient(0,baseY-h*.3,0,baseY); // valley haze swallowing the foot of the massif
 fog.addColorStop(0,'rgba(120,150,190,0)'); fog.addColorStop(1,'rgba(120,150,190,.2)');
 g.fillStyle=fog; g.fillRect(0,baseY-h*.3,peakW,h*.3);
 g.restore();
 // moonlit crest along the west ridge, fading down the slope
 for(let x=peakX-300;x<peakX+40;x+=4){ const a=.42*Math.max(0,1-Math.abs(x-peakX+60)/260);
  g.strokeStyle=`rgba(226,240,255,${a})`; g.lineWidth=1.6; g.beginPath(); g.moveTo(x,peakY(x)); g.lineTo(x+4,peakY(x+4)); g.stroke(); }
 const tipY=extJestedTower(g,peakX,peakY,h,band);
 return {canvas:c,peakW,peakX,tipY};
}

/* Seamless tiling Bohemian mountain ranges (distant + foothill) paired with one unique Ještěd sprite. */
function extMountainCache(h,band){
 const tileW=1680,key=tileW+'x'+h+'|'+band;
 if(_extMtn&&_extMtnKey===key)return _extMtn;
 const baseY=h;
 // distant pale mountain range behind Ještěd
 const far=document.createElement('canvas'); far.width=tileW; far.height=h;
 const fg=far.getContext('2d');
 fg.beginPath(); fg.moveTo(0,baseY);
 for(let x=0;x<=tileW;x+=12){
  const ph=x/tileW*Math.PI*2;
  const y=baseY-(h*.31+Math.sin(ph*2-.9)*h*.12+Math.sin(ph*3+2.0)*h*.055+Math.sin(ph*7+.5)*h*.015);
  fg.lineTo(x,y);
 }
 fg.lineTo(tileW,baseY); fg.closePath();
 fg.fillStyle=band===0?'rgba(54,66,92,.54)':band===1?'rgba(26,56,80,.52)':'rgba(24,37,56,.62)';
 fg.fill();
 // closer dark Bohemian foothill ridge + valley mist (tiled in front of Ještěd's lower flanks)
 const ridge=document.createElement('canvas'); ridge.width=tileW; ridge.height=h;
 const rg=ridge.getContext('2d');
 const ridgeY=x=>{
  const ph=x/tileW*Math.PI*2;
  const r=h*.17+Math.sin(ph+.2)*h*.08+Math.sin(ph*2+1.1)*h*.048
   +Math.sin(ph*5+.4)*h*.018+Math.sin(ph*11-.8)*h*.008;
  return Math.max(h*.25,baseY-r);
 };
 rg.beginPath(); rg.moveTo(0,baseY);
 for(let x=0;x<=tileW;x+=5)rg.lineTo(x,ridgeY(x));
 rg.lineTo(tileW,baseY); rg.closePath();
 rg.fillStyle=extMtnGrad(rg,h*.42,baseY,band); rg.fill();
 rg.save(); rg.clip();
 rg.fillStyle='rgba(8,15,28,.34)';
 for(let x=0;x<tileW;x+=28){
  const hTree=14+extHash(x*.37)*22,my=ridgeY(x);
  if(my<baseY-42){
   const ty=baseY-24-extHash(x*.73)*Math.min(54,(baseY-my)*.42);
   rg.beginPath(); rg.moveTo(x,ty-hTree); rg.lineTo(x-9,ty); rg.lineTo(x+9,ty); rg.closePath(); rg.fill();
  }
 }
 rg.restore();
 const mist=rg.createLinearGradient(0,h*.62,0,h);
 mist.addColorStop(0,'rgba(148,186,224,0)');
 mist.addColorStop(.68,`rgba(142,182,222,${band===2?.24:.20})`);
 mist.addColorStop(1,'rgba(14,24,40,.42)');
 rg.fillStyle=mist; rg.fillRect(0,h*.62,tileW,h*.38);
 const jp=extJestedSprite(h,band);
 const out={far,ridge,tileW,jested:jp.canvas,peakW:jp.peakW,peakX:jp.peakX,tipY:jp.tipY};
 _extMtn=out; _extMtnKey=key; return out;
}

/* Seamless tiling distant conifer ridges with ragged organic tree crowns. */
function extRidgeTile(layer,h,band){
 const tileW=layer===0?1024:960,key=layer+'|'+h+'|'+band;
 if(_extRidges[key])return _extRidges[key];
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
 _extRidges[key]=c; return c;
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
   // dark feathered underside foliage
   const fg=g.createLinearGradient(bx-spanL,ty-drop*.4,bx+spanR,ty+drop*.7);
   fg.addColorStop(0,'#1a3249'); fg.addColorStop(.42,'#0d1e30'); fg.addColorStop(1,'#040a14');
   g.fillStyle=fg;
   g.beginPath(); g.moveTo(bx,ty-drop*.65);
   // ragged left drooping bough edge
   const segs=5;
   for(let j=1;j<=segs;j++){
    const jf=j/segs,px=bx-spanL*jf,py=ty-drop*.48+drop*(1.05*Math.pow(jf,1.25))+(extHash(v*11+i*3+j)-.5)*9;
    g.lineTo(px+8*(1-jf),py-7); g.lineTo(px,py);
   }
   // hanging needle tufts along bottom edge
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
   g.closePath(); g.fill();
   // sculpted moonlit snow pillows perched on upper boughs (irregular, painterly)
   if(i>0&&extHash(v*53+i*13)>.22){
    const sL=spanL*(.44+extHash(v*7+i)*.36),sR=spanR*(.22+extHash(v*13+i)*.30);
    const sg=g.createLinearGradient(bx-sL,ty-drop*.6,bx+sR,ty+drop*.15);
    sg.addColorStop(0,'rgba(212,234,254,.54)'); sg.addColorStop(.52,'rgba(146,184,218,.26)');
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
  _extPines.push(c);
 }
 return _extPines;
}

/* Gnarled Bohemian winter birch sprites: curved silver trunks, split crowns, frost-dusted twigs. */
function extBirchCache(){
 if(_extBirches)return _extBirches;
 _extBirches=[];
 for(let v=0;v<4;v++){
  const w=210,h=390,c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'),cx=w/2,bend=(v%2===0?-1:1)*(16+v*5);
  const txAt=f=>cx+bend*Math.pow(f,1.4)+Math.sin(f*4.2+v)*7;
  // curved silver-barked trunk (wider root flare, tapering into split crown)
  const tg=g.createLinearGradient(cx-12,0,cx+12,0);
  tg.addColorStop(0,'rgba(182,208,230,.86)'); tg.addColorStop(.42,'rgba(104,130,156,.86)');
  tg.addColorStop(1,'rgba(28,40,58,.92)');
  g.fillStyle=tg;
  g.beginPath(); g.moveTo(cx-10,h);
  for(let s=1;s<=14;s++){ const f=s/14,r=9*(1-f*.76); g.lineTo(txAt(f)-r,h*(1-f*.86)); }
  for(let s=14;s>=0;s--){ const f=s/14,r=9*(1-f*.76); g.lineTo(txAt(f)+r,h*(1-f*.86)); }
  g.closePath(); g.fill();
  // horizontal dark birch lenticels & bark scars
  g.fillStyle='rgba(10,16,28,.68)';
  for(let s=1;s<28;s++){
   const f=s/32,y=h*(1-f*.86),tx=txAt(f),bw=4+extHash(s*7+v*11)*6;
   g.fillRect(tx-bw*.55,y,bw,1.8+extHash(s*3+v)*1.2);
  }
  // forked winter boughs & delicate frost-rimmed canopy twigs
  const drawBranch=(x0,y0,ang,len,lw,depth)=>{
   if(depth<=0||len<10)return;
   const mx=x0+Math.cos(ang)*len*.52,my=y0+Math.sin(ang)*len*.52-4;
   const x1=x0+Math.cos(ang)*len,y1=y0+Math.sin(ang)*len;
   g.strokeStyle=depth>1?'rgba(32,48,68,.84)':'rgba(46,66,90,.66)';
   g.lineWidth=lw; g.lineCap='round';
   g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo(mx,my,x1,y1); g.stroke();
   if(depth>1){
    g.strokeStyle='rgba(202,226,248,.22)'; g.lineWidth=Math.max(.7,lw*.45);
    g.beginPath(); g.moveTo(x0,y0-1); g.quadraticCurveTo(mx,my-1,x1,y1-1); g.stroke();
   }
   drawBranch(x1,y1,ang-.42-(extHash(x1+depth)*.2),len*.66,lw*.64,depth-1);
   drawBranch(x1,y1,ang+.36+(extHash(y1+depth)*.2),len*.62,lw*.60,depth-1);
  };
  for(let b=0;b<7;b++){
   const f=.32+b*.085,bx=txAt(f),by=h*(1-f*.86),dir=(b+v)%2===0?-1:1;
   drawBranch(bx,by,-Math.PI/2+dir*(.55+extHash(b*9+v)*.55),38+extHash(b*5+v)*32,2.6-b*.18,3);
  }
  drawBranch(txAt(1),h*.14,-Math.PI/2+(bend>0?.18:-.18),44,2.4,3);
  _extBirches.push(c);
 }
 return _extBirches;
}

/* Pre-baked weathered roadside props: stone estate wall, timber rail fence, snow-drifted granite. */
function extRoadWallCache(){
 if(_extWalls)return _extWalls;
 _extWalls=[];
 { // 0: low mossy snow-capped estate stone wall
  const c=document.createElement('canvas'); c.width=190; c.height=66;
  const g=c.getContext('2d');
  for(let row=0;row<2;row++){
   for(let x=6;x<176;){
    const sw=20+Math.floor(extHash(x*3.1+row*19)*20),sh=16,y=row===0?40:24;
    const sg=g.createLinearGradient(x,y,x,y+sh);
    sg.addColorStop(0,'#4f657e'); sg.addColorStop(1,'#1c2738');
    g.fillStyle=sg; g.strokeStyle='rgba(5,9,16,.84)'; g.lineWidth=1.5;
    g.beginPath(); g.roundRect(x,y,sw,sh,3); g.fill(); g.stroke();
    x+=sw+2;
   }
  }
  g.fillStyle='rgba(206,228,248,.76)';
  g.beginPath(); g.moveTo(5,25);
  for(let x=5;x<=182;x+=16)g.quadraticCurveTo(x+8,16-extHash(x)*5,Math.min(182,x+16),25);
  g.lineTo(182,30); g.lineTo(5,30); g.closePath(); g.fill();
  _extWalls.push(c);
 }
 { // 1: weathered split-rail timber fence with tilted posts
  const c=document.createElement('canvas'); c.width=196; c.height=74;
  const g=c.getContext('2d');
  g.strokeStyle='rgba(6,10,16,.84)'; g.lineWidth=1.5;
  for(const [rx,ang] of [[18,-.04],[98,.03],[176,-.05]]){
   g.save(); g.translate(rx,66); g.rotate(ang);
   g.fillStyle='#2a1d13'; g.beginPath(); g.roundRect(-4.5,-50,9,50,2); g.fill(); g.stroke();
   g.fillStyle='rgba(208,230,250,.72)'; g.beginPath(); g.ellipse(0,-50,5.5,2.5,0,Math.PI,0); g.fill();
   g.restore();
  }
  for(const ry of [27,45]){
   g.fillStyle='#3a291b'; g.fillRect(10,ry,174,6); g.strokeRect(10,ry,174,6);
   g.fillStyle='rgba(206,228,250,.64)'; g.fillRect(12,ry-1.5,170,2.6);
  }
  _extWalls.push(c);
 }
 { // 2: craggy snow-capped granite boulder cluster
  const c=document.createElement('canvas'); c.width=126; c.height=66;
  const g=c.getContext('2d');
  const bg=g.createLinearGradient(14,18,108,60);
  bg.addColorStop(0,'#5b728b'); bg.addColorStop(.52,'#2f4056'); bg.addColorStop(1,'#141e2c');
  g.fillStyle=bg; g.strokeStyle='rgba(5,9,16,.84)'; g.lineWidth=1.6;
  g.beginPath(); g.moveTo(10,58); g.lineTo(20,28); g.lineTo(52,15); g.lineTo(76,22);
  g.lineTo(94,32); g.lineTo(112,58); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle='rgba(12,18,28,.5)'; g.lineWidth=1.2;
  g.beginPath(); g.moveTo(52,16); g.lineTo(60,42); g.lineTo(44,54); g.stroke();
  g.fillStyle='rgba(212,232,252,.78)';
  g.beginPath(); g.moveTo(20,28); g.lineTo(52,13); g.lineTo(78,22);
  g.quadraticCurveTo(50,33,20,28); g.closePath(); g.fill();
  _extWalls.push(c);
 }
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
