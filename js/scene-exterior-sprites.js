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
/* Iconic mountain tower: a slender hyperboloid flaring into the hotel ring at its foot, a needle mast above.
   Returns the y of the beacon (needle tip). */
function extPeakTower(g,peakX,peakY,h,band){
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
/* Standalone unique main peak & tower sprite (drawn once, never tiled across wide screens). */
function extPeakSprite(h,band){
 const peakW=920,peakX=peakW/2,baseY=h;
 const c=document.createElement('canvas'); c.width=peakW; c.height=h;
 const g=c.getContext('2d'),peakY=extPeakProfile(h,peakX);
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
 extPeakRibs(g,peakX,peakY,baseY);
 extPeakTexture(g,peakX,peakY,peakW,baseY,h);
 const fog=g.createLinearGradient(0,baseY-h*.3,0,baseY); // valley haze swallowing the foot of the massif
 fog.addColorStop(0,'rgba(120,150,190,0)'); fog.addColorStop(1,'rgba(120,150,190,.2)');
 g.fillStyle=fog; g.fillRect(0,baseY-h*.3,peakW,h*.3);
 g.restore();
 // moonlit crest along the west ridge, fading down the slope
 for(let x=peakX-300;x<peakX+40;x+=4){ const a=.42*Math.max(0,1-Math.abs(x-peakX+60)/260);
  g.strokeStyle=`rgba(226,240,255,${a})`; g.lineWidth=1.6; g.beginPath(); g.moveTo(x,peakY(x)); g.lineTo(x+4,peakY(x+4)); g.stroke(); }
 const tipY=extPeakTower(g,peakX,peakY,h,band);
 return {canvas:c,peakW,peakX,tipY};
}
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
 const out={h,far,ridge,tileW,peak:jp.canvas,peakW:jp.peakW,peakX:jp.peakX,tipY:jp.tipY};
 while(EXT_MTN.size>1)EXT_MTN.delete(EXT_MTN.keys().next().value); // this region's and the next one's
 EXT_MTN.set('m'+band+'|'+h,out); return out;
}
