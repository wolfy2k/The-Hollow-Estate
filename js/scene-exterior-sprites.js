/* The Hollow Estate · js/scene-exterior-sprites.js
   Pre-baked offscreen caches for the Kingdom Two Crowns-style horizontal
   exterior renderer: distinct depth-band winter skies, prominent grounded
   the mountain chain, organic conifer skylines, asymmetric winter spruces,
   gnarled birches, and weathered roadside masonry/fences.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_SKY=/** @type {Map<string,any>} */(new Map()),EXT_MTN=/** @type {Map<string,any>} */(new Map());
onCanvasesLost(()=>{ EXT_SKY.clear(); EXT_MTN.clear(); });
function extHash(n){ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
/* Pre-baked vertical winter sky per depth band:
   0 = Village Dusk (amber-violet twilight), 1 = High Ridge (boreal aurora base),
   2 = Mountain Storm (brooding indigo-slate blizzard). */
function extSkyCache(w,h,band){
 const kind=w+'|'+band,old=extLike(EXT_SKY,kind,h); if(old)return old; // always drawn at its full size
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
 if(EXT_SKY.size>1)EXT_SKY.delete(EXT_SKY.keys().next().value); EXT_SKY.set(kind+'|'+h,c); return c;
}
/* Mountain mass vertical gradient shared by the rolling ridge and the main massif. */
function extMtnGrad(g,y0,y1,band){
 const mg=g.createLinearGradient(0,y0,0,y1);
 if(band===0){ mg.addColorStop(0,'#2f4463'); mg.addColorStop(.42,'#1b2e48'); mg.addColorStop(1,'#0c1626'); }
 else if(band===1){ mg.addColorStop(0,'#21425d'); mg.addColorStop(.45,'#122940'); mg.addColorStop(1,'#091525'); }
 else{ mg.addColorStop(0,'#1e2e44'); mg.addColorStop(.48,'#111e30'); mg.addColorStop(1,'#09111d'); }
 return mg;
}
/** The mountain tower, a picture of its own at TOWER_PX px per stage px, for it is slender and its edges show: a smooth
 *  hyperboloid that sweeps up out of the hotel's lit rings into the mast. th: from the foot to the top of the shell; the foot
 *  stands at (ox,oy), the beacon at (ox,oy-up). */
const TOWER_PX=2.5; // about what a sharp screen shows it at: shrunk much more than that, its bright edge turns to dots
function extTowerSprite(th,band){
 const tw=th*.33,up=th*1.42,ox=tw*1.5,oy=up+4,c=document.createElement('canvas'),w=ox*2,h=oy+7;
 c.width=Math.ceil(w*TOWER_PX); c.height=Math.ceil(h*TOWER_PX);
 const g=c.getContext('2d'); g.scale(TOWER_PX,TOWER_PX); g.translate(ox,oy);
 const half=f=>tw*(.085+.915*Math.pow(1-f,2.7)),bow=u=>-(1-u*u)*1.3; // seen from below: every ring bends up in the middle
 const face=(u0,u1,f0=0,f1=1)=>{ g.beginPath();                      // a piece of the shell, u -1..1 across it, f 0..1 up it
  for(let i=0;i<=30;i++){ const f=f0+(f1-f0)*i/30; g.lineTo(u0*half(f),-th*f+bow(u0)*(1-f)); }
  for(let i=30;i>=0;i--){ const f=f0+(f1-f0)*i/30; g.lineTo(u1*half(f),-th*f+bow(u1)*(1-f)); } g.closePath(); };
 extTowerMast(g,th,up,half(1));
 // the shell, turned round by its shading: moon on the west, night on the east, a breath of light back from the snow at the far edge
 const lum=band===1?[122,158,178]:band===2?[112,130,152]:[126,150,184],N=36;
 for(let i=0;i<N;i++){ const u=-1+(i+.5)*2/N,k=.17+.83*Math.pow(Math.max(0,Math.cos((u+.62)*1.25)),1.7)+.1*Math.max(0,u-.7);
  g.fillStyle=`rgb(${lum.map(v=>Math.round(v*k)).join()})`; face(-1+i*2/N,Math.min(1,-1+(i+1.6)*2/N)); g.fill(); }
 g.fillStyle='rgba(236,246,255,.24)'; for(const u of [-.93,-.84]){ face(-1,u); g.fill(); } // moonlight along its edge
 const foot=g.createLinearGradient(0,-th*.34,0,0); // the lower storeys sink into the dusk of the summit
 foot.addColorStop(0,'rgba(8,15,28,0)'); foot.addColorStop(1,'rgba(8,15,28,.5)'); g.fillStyle=foot; face(-1,1,0,.34); g.fill();
 extTowerRings(g,th,half,bow);
 const sn=g.createRadialGradient(0,0,1,0,0,tw*1.08); // the snow saddle it stands in
 sn.addColorStop(0,band===2?'rgba(170,192,218,.42)':'rgba(205,224,246,.46)'); sn.addColorStop(1,'rgba(205,224,246,0)');
 g.save(); g.translate(0,1.5); g.scale(1,.1); g.fillStyle=sn; g.beginPath(); g.arc(0,0,tw*1.08,0,6.283); g.fill(); g.restore();
 return {c,w,h,ox,oy,up};
}
/** The mast: a slim tube out of the shell (r: its half width there), two collars, a needle to the beacon. */
function extTowerMast(g,th,up,r){ const q=g.createLinearGradient(-r,0,r,0);
 q.addColorStop(0,'#a9bfd8'); q.addColorStop(.35,'#5d7391'); q.addColorStop(1,'#1a2638'); g.fillStyle=q;
 const mid=th+(up-th)*.56;
 g.beginPath(); g.moveTo(-r,-th+2); g.lineTo(-r*.62,-mid); g.lineTo(r*.62,-mid); g.lineTo(r,-th+2); g.fill();
 g.beginPath(); g.moveTo(-r*.34,-mid+1); g.lineTo(-r*.14,-up); g.lineTo(r*.14,-up); g.lineTo(r*.34,-mid+1); g.fill();
 for(const [y,w] of [[th,1.5],[mid,1.05]]){ g.beginPath(); g.ellipse(0,-y,r*w,r*.42,0,0,6.283); g.fill(); } }
/** The hotel at the foot: two storeys of small lit windows round the curve, closer together towards its edges, and a gallery high up. */
function extTowerRings(g,th,half,bow){
 for(const [f,n,h,a] of [[.045,11,.026,.95],[.115,9,.022,.8],[.8,3,.014,.6]]){ const R=half(f),tall=th*h;
  g.strokeStyle='rgba(5,10,20,.5)'; g.lineWidth=tall*2; g.beginPath();
  for(let i=0;i<=16;i++){ const u=-1+i/8; g.lineTo(u*R*.985,-th*f+bow(u)*(1-f)); } g.stroke();
  for(let i=0;i<n;i++){ const t=(i-(n-1)/2)/n*2.7,u=Math.sin(t),turn=Math.cos(t),w=R*1.5/n*(.25+.75*turn);
   if(extHash(i*7.3+f*90)<.16)continue; // nobody is in
   g.fillStyle=`rgba(255,${200+Math.round(turn*18)},${118+Math.round(turn*30)},${a*(.45+.55*turn)})`;
   g.fillRect(u*R*.95-w/2,-th*f+bow(u)*(1-f)-tall/2,w,tall); } }
}
/* The main peak's ridge line: a broad cone on a pedestal with shoulders, crags strongest near the summit. */
function extPeakProfile(h,peakX){ const baseY=h;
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
function extPeakRibs(g,peakX,peakY,baseY){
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
function extPeakTexture(g,peakX,peakY,peakW,baseY,h){
 for(let i=0;i<900;i++){ const x=extHash(i*1.91)*peakW,y=peakY(x)+extHash(i*2.73)*(baseY-peakY(x)),r=extHash(i*.71);
  g.fillStyle=r<.6?`rgba(2,6,14,${.18*r})`:`rgba(215,232,250,${.16*(r-.5)})`; g.fillRect(x,y,1.4,1.4); }
 const tl=baseY-h*.2;
 for(let i=0;i<220;i++){ const x=extHash(i*4.13+9)*peakW,top=Math.max(peakY(x)+14,tl+extHash(i*6.1)*h*.06);
  if(top>baseY-6)continue;
  const y=top+extHash(i*8.3)*(baseY-top)*.6,th=5+extHash(i*3.9)*7;
  g.fillStyle='rgba(6,13,24,.72)'; g.beginPath(); g.moveTo(x,y-th); g.lineTo(x-th*.32,y); g.lineTo(x+th*.32,y); g.closePath(); g.fill();
  g.fillStyle='rgba(210,228,248,.22)'; g.beginPath(); g.moveTo(x,y-th); g.lineTo(x-th*.14,y-th*.55); g.lineTo(x,y-th*.62); g.fill(); }
}
/* Standalone unique main peak (drawn once, never tiled across wide screens), at PEAK_PX px per stage px; its tower: extTowerSprite. */
const PEAK_PX=2;
function extPeakSprite(h,band){
 const peakW=920,peakX=peakW/2,baseY=h;
 const c=document.createElement('canvas'); c.width=peakW*PEAK_PX; c.height=h*PEAK_PX;
 const g=c.getContext('2d'),peakY=extPeakProfile(h,peakX); g.scale(PEAK_PX,PEAK_PX);
 const summitY=peakY(peakX);
 g.beginPath(); g.moveTo(0,baseY);
 for(let x=0;x<=peakW;x+=3)g.lineTo(x,peakY(x));
 g.lineTo(peakW,baseY); g.closePath();
 g.fillStyle=extMtnGrad(g,summitY,baseY,band); g.fill();
 g.save(); g.clip();
 // moonlit west face, shadowed east face (soft, curved terminator rather than a straight wedge)
 const snG=g.createLinearGradient(peakX-260,summitY,peakX+20,baseY);
 snG.addColorStop(0,'rgba(220,238,255,.24)'); snG.addColorStop(.6,'rgba(182,212,244,.08)'); snG.addColorStop(1,'rgba(140,176,216,0)');
 g.fillStyle=snG; g.fillRect(0,summitY,peakW,baseY-summitY); // over the whole rock: a box that ended at its middle left a straight seam
 const shG=g.createLinearGradient(peakX-10,0,peakX+260,0);
 shG.addColorStop(0,'rgba(6,11,22,0)'); shG.addColorStop(.25,'rgba(6,11,22,.32)'); shG.addColorStop(1,'rgba(6,11,22,.2)');
 g.fillStyle=shG; g.fillRect(peakX-10,summitY,peakW-peakX+10,baseY-summitY);
 extPeakRibs(g,peakX,peakY,baseY);
 extPeakTexture(g,peakX,peakY,peakW,baseY,h);
 const fog=g.createLinearGradient(0,baseY-h*.3,0,baseY); // valley haze swallowing the foot of the massif
 fog.addColorStop(0,'rgba(120,150,190,0)'); fog.addColorStop(1,'rgba(120,150,190,.2)');
 g.fillStyle=fog; g.fillRect(0,baseY-h*.3,peakW,h*.3);
 g.restore();
 // moonlit crest along the west ridge, fading down the slope
 for(let x=peakX-300;x<peakX+40;x+=4){ const a=.42*Math.max(0,1-Math.abs(x-peakX+60)/260);
  g.strokeStyle=`rgba(226,240,255,${a})`; g.lineWidth=1.6; g.beginPath(); g.moveTo(x,peakY(x)); g.lineTo(x+4,peakY(x+4)); g.stroke(); }
 const th=clamp(h*.22,50,118),footY=Math.max(peakY(peakX-th*.33),peakY(peakX+th*.33))+3; // its foot dug in across the whole summit
 return {canvas:c,peakW,peakX,th,footY};
}
/** The main peak and its tower, the peak's top at y, its middle at x, sc times the size asked for. */
function extDrawPeak(q,m,x,y,sc,h=m.h){ const T=m.tower,k=sc*h/m.h;
 q.drawImage(m.peak,x-m.peakX*sc,y,m.peakW*sc,h*sc); q.drawImage(T.c,x-T.ox*k,y+(m.footY-T.oy)*k,T.w*k,T.h*k); }
/* Seamless tiling Bohemian mountain ranges (distant + foothill) paired with one unique main-peak sprite; h: the height they were
   painted at, drawn at the one asked for (extLike). */
function extMountainCache(h,band){ return extLike(EXT_MTN,'m'+band,h)||runSteps(extMountainSteps(h,band)); }
function* extMountainSteps(h,band){
 const tileW=1680;
 const baseY=h;
 // distant pale mountain range behind the main peak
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
 yield;
 // closer dark Bohemian foothill ridge + valley mist (tiled in front of the main peak's lower flanks)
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
 yield; const jp=extPeakSprite(h,band);
 yield; const tower=extTowerSprite(jp.th,band);
 const out={h,far,ridge,tileW,peak:jp.canvas,peakW:jp.peakW,peakX:jp.peakX,tower,footY:jp.footY,tipY:jp.footY-tower.up};
 while(EXT_MTN.size>1)EXT_MTN.delete(EXT_MTN.keys().next().value); // this region's and the next one's
 EXT_MTN.set('m'+band+'|'+h,out); return out;
}
