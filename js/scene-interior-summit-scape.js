/* The Hollow Estate — Ještěd · js/scene-interior-summit-scape.js
   The Ještěd Summit's own landscape: a Bohemian mountain of 1012 m, not the Alps. It scrolls sideways like the road but
   shares none of its art: a winter night sky (low cloud dragging over the ridge higher up, a grey blizzard at the top),
   low rolling ranges fading into haze, the valleys below with the lights of Liberec and the villages, the forested
   shoulder of the ridge white with rime, and (ground file) rimed spruces thinning out towards a top of quartzite scree.
   Each layer is a tile baked once per band and screen size, scrolled by camX at its own depth (deterministic: extHash, no randomness).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUM_TILE=new Map();
/** Sky colours per band, top to horizon: clear night, aurora, blizzard. */
const SUM_SKY=[['#060a1a','#13214a','#3a4f7c','#8597ba'],['#080c18','#18223a','#3a4660','#7c879c'],
 ['#11161f','#262f3c','#47525f','#78838f']];
/** '#rrggbb' -> [r,g,b]; and the same colour at alpha a. */
function sumRgb(h){ const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function hexA(h,a){ return `rgba(${sumRgb(h).join()},${a})`; }
/** A baked tile (LRU), keyed by its kind and the screen size. */
function sumTile(key,w,h,draw){ const k=key+'|'+VW+'x'+VH; let c=SUM_TILE.get(k); if(c)return c;
 c=document.createElement('canvas'); c.width=Math.ceil(w); c.height=Math.max(1,Math.ceil(h)); const q=c.getContext('2d');
 if(q)draw(q,c.width,c.height); if(SUM_TILE.size>24)SUM_TILE.delete(SUM_TILE.keys().next().value); SUM_TILE.set(k,c); return c; }
/** Lay a tile across the screen, scrolled by par of camX, its top at y. */
function sumScroll(ctx,c,camX,par,y){ const w=c.width,o=extWrap(camX*par,w); for(let x=-o;x<VW;x+=w)ctx.drawImage(c,x,y); }
/** A jagged skyline that wraps over a tile w wide: the highest of its peaks [cx,height,halfWidth] at x, with notches. */
function sumRidgeY(x,peaks,w,base,jag,seed){ let y=0;
 for(const [cx,hh,hw] of peaks)for(const o of [-w,0,w]){ const d=Math.abs(x-cx-o)/hw; if(d<1)y=Math.max(y,hh*(1-d)*(1-d*.3)); }
 const i=Math.round(x/10)%Math.round(w/10),u=x/w*6.283; // wrapped harmonics: the skyline repeats seamlessly
 y+=jag*(.7*Math.sin(u*23+seed)+.45*Math.sin(u*57+seed*2.3)+.25*Math.sin(u*131+seed*.7))*(y>2?1:.3);
 return base-y-jag*.6*(extHash(i*1.37+seed)-.5); }
/** Peaks spread over a tile: n of them, heights between lo and hi of h, half widths between a and b. */
function sumPeaks(n,w,h,lo,hi,a,b,seed){
 return Array.from({length:n},(_,i)=>[(i+.2+extHash(seed+i*3.1)*.6)*w/n,h*(lo+(hi-lo)*extHash(seed+i*5.3)),a+(b-a)*extHash(seed+i*7.9)]); }
/** Fill a ridge (clipped after, so lit flanks and snow can be laid on it). Returns its points. */
function sumRidge(q,w,h,peaks,jag,seed,fill){ const pts=[]; for(let x=0;x<=w;x+=10)pts.push([x,sumRidgeY(x,peaks,w,h,jag,seed)]);
 q.beginPath(); q.moveTo(0,h+2); pts.forEach(p=>q.lineTo(p[0],p[1])); q.lineTo(w,h+2); q.closePath(); q.fillStyle=fill; q.fill();
 return pts; }
/** Moonlit left flanks and snow streaks on every peak of a ridge already drawn (clip to it first). */
function sumFlanks(q,peaks,h,lit,snow,seed){
 for(const [cx,hh,hw] of peaks){ const top=h-hh; q.fillStyle=lit; q.beginPath(); q.moveTo(cx,top-4);
  q.lineTo(cx-hw*.95,h); q.lineTo(cx+hw*.08,h); q.closePath(); q.fill();
  q.strokeStyle=snow; q.lineWidth=1.6;
  for(let k=0;k<3;k++){ const f=.1+k*.2,y=top+hh*f,x=cx-hw*f*(.3+.6*extHash(seed+cx+k)); q.beginPath(); q.moveTo(x,y);
   q.lineTo(x-hw*.07,y+hh*.03); q.stroke(); } } }

/* ---- the sky ---- */
function sumSky(ctx,t,camX,band,horY){ const P=SUM_SKY[band],g=ctx.createLinearGradient(0,L.stageTop-60,0,horY+60);
 P.forEach((c,i)=>g.addColorStop(i/3,c)); ctx.fillStyle=g; ctx.fillRect(-VW,-240,VW*3,VH+480);
 if(band<2){ ctx.fillStyle='#eef3ff'; const n=band?60:130;
  for(let i=0;i<n;i++){ const x=extWrap(extHash(i*1.7)*VW*1.4-camX*.015,VW*1.4)-VW*.2,y=-30+extHash(i*3.3)*(horY-10);
   ctx.globalAlpha=.3+.6*Math.abs(Math.sin(t*.6+i*1.3)); const r=extHash(i*5.1)<.9?.9:1.8; ctx.fillRect(x,y,r,r); }
  ctx.globalAlpha=1; }
 const mx=VW*.8,my=L.stageTop+(horY-L.stageTop)*.3,mr=PORTRAIT?16:24,R=mr*(band===2?9:6);
 const hg=ctx.createRadialGradient(mx,my,mr*.6,mx,my,R); hg.addColorStop(0,`rgba(205,222,255,${band===2?.2:.3})`);
 hg.addColorStop(1,'rgba(205,222,255,0)'); ctx.fillStyle=hg; ctx.fillRect(mx-R,my-R,R*2,R*2);
 if(band<2){ ctx.fillStyle=band?'rgba(238,243,251,.75)':'#eef3fb'; ctx.beginPath(); ctx.arc(mx,my,mr,0,6.283); ctx.fill(); }
 const tg=ctx.createRadialGradient(VW*.22,horY+20,4,VW*.22,horY+20,VW*.45); // the glow of Liberec on the haze
 tg.addColorStop(0,`rgba(255,170,100,${band===2?.06:.16})`); tg.addColorStop(1,'rgba(255,150,90,0)');
 ctx.save(); ctx.translate(0,horY+20); ctx.scale(1,.32); ctx.translate(0,-(horY+20)); ctx.fillStyle=tg;
 ctx.fillRect(-VW*.25,horY+20-VW*.45,VW*.95,VW*.9); ctx.restore();
 if(band===1)sumLowCloud(ctx,t,camX,horY); }
/** Low cloud dragging over the ridge (band 1): long soft streaks, moving with the wind. */
function sumLowCloud(ctx,t,camX,horY){ ctx.save();
 for(let i=0;i<6;i++){ const y=L.stageTop+30+i*(horY-L.stageTop)*.17,x=extWrap(i*410-t*(9+i*3)-camX*.04,VW+900)-450,w=420+extHash(i)*300;
  ctx.save(); ctx.translate(x+w/2,y); ctx.scale(1,.12); const g=ctx.createRadialGradient(0,0,4,0,0,w/2);
  g.addColorStop(0,'rgba(150,162,186,.32)'); g.addColorStop(1,'rgba(150,162,186,0)'); ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(0,0,w/2,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }

/* ---- the land below: rolling ranges, the valley and its lights, the forested shoulder ---- */
/** Tree tips standing along a skyline (spruce forest seen from afar): tiny dark spikes, rimed on top. */
function sumTreeline(q,pts,size,col,rime,seed){ q.fillStyle=col;
 for(let k=0;k<pts.length-1;k++)for(let j=0;j<3;j++){ const f=j/3,x=pts[k][0]+(pts[k+1][0]-pts[k][0])*f,
  y=pts[k][1]+(pts[k+1][1]-pts[k][1])*f,h=size*(.6+.8*extHash(seed+k*3+j)),w=h*.32;
  q.beginPath(); q.moveTo(x-w,y+2); q.lineTo(x,y-h); q.lineTo(x+w,y+2); q.closePath(); q.fill();
  if(rime){ q.fillStyle=rime; q.beginPath(); q.moveTo(x-w*.5,y-h*.45); q.lineTo(x,y-h); q.lineTo(x+w*.2,y-h*.55); q.fill();
 q.fillStyle=col; } } }
/** Two rows of low rolling ranges: Jizera hills and the Bohemian uplands, long and rounded, blue with haze. */
function sumFarTile(band,horY){ const h=Math.max(70,(horY-L.stageTop)*.42);
 return sumTile('far'+band,2000,h,(q,w,H)=>{ const P=SUM_SKY[band];
  const a=sumPeaks(5,w,H,.35,.75,380,620,11),pa=sumRidge(q,w,H,a,2,3,intMix(sumRgb(P[2]),.8));
  sumTreeline(q,pa.filter((_,k)=>k%2===0),3.5,intMix(sumRgb(P[2]),.8),null,5);
  const b=sumPeaks(4,w,H,.12,.42,300,560,31),pb=sumRidge(q,w,H,b,2,7,intMix(sumRgb(P[2]),.55));
  sumTreeline(q,pb.filter((_,k)=>k%2===0),5,intMix(sumRgb(P[2]),.55),null,9);
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(0,0,0,0)'],[1,hexA(P[3],band===2?.6:.3)]]); }); }
/** The valley floor far below between the ranges and the mountain: dark, with the lights of Liberec and the villages,
 *  and thin mist lying along it. */
function sumValley(ctx,t,camX,band,horY){ const top=horY-4,bot=FLOOR-40,g=ctx.createLinearGradient(0,top,0,bot);
 g.addColorStop(0,band===2?'#3e4652':'#28324a'); g.addColorStop(1,band===2?'#20262f':'#111726'); ctx.fillStyle=g;
 ctx.fillRect(-VW,top,VW*3,bot-top+80); if(band===2)return; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<110;i++){ const cl=Math.floor(i/14),cx=extWrap(cl*330+extHash(cl*7.1)*160-camX*.08,VW*1.8)-VW*.3; // 7 villages
  const big=cl===1,x=cx+(extHash(i*3.1)-.5)*(big?240:70),y=top+10+extHash(cl*2.3)*(FLOOR-top)*.3+(extHash(i*5.3)-.5)*(big?18:8);
  const a=.5+.4*Math.sin(t*.9+i*2.1); ctx.fillStyle=`rgba(255,${190+(i%3)*18},120,${a.toFixed(2)})`; ctx.fillRect(x,y,1.6,1.6);
  if(i%4===0){ const r=big?40:16,gg=ctx.createRadialGradient(x,y,1,x,y,r); gg.addColorStop(0,'rgba(255,170,100,.12)');
   gg.addColorStop(1,'rgba(255,170,100,0)'); ctx.fillStyle=gg; ctx.fillRect(x-r,y-r,r*2,r*2); } }
 ctx.restore(); const m=ctx.createLinearGradient(0,top,0,top+60); m.addColorStop(0,'rgba(150,166,196,0)');
 m.addColorStop(.6,'rgba(150,166,196,.16)'); m.addColorStop(1,'rgba(150,166,196,0)'); ctx.fillStyle=m; ctx.fillRect(-VW,top,VW*3,60); }
/** A small spruce seen from afar: a narrow ragged cone, dark, frosted on its windward (left) side. */
function sumConifer(q,x,y,h,col,frost){ const w=h*.3,n=4; q.beginPath(); q.moveTo(x,y-h);
 for(let i=1;i<=n;i++){ const f=i/n; q.lineTo(x+w*f*.6,y-h+h*f*.92-h*.06); q.lineTo(x+w*f,y-h+h*f); }
 q.lineTo(x-w,y); for(let i=n;i>=1;i--){ const f=i/n; q.lineTo(x-w*f,y-h+h*f); q.lineTo(x-w*f*.6,y-h+h*f*.92-h*.06); }
 q.closePath(); q.fillStyle=col; q.fill(); if(!frost)return;
 q.save(); q.clip(); q.fillStyle=frost; q.fillRect(x-w-1,y-h-1,w*.85,h+2); // the moonlit, rimed (windward) half
 q.fillStyle=frost; for(let i=1;i<=n;i++){ const f=i/n; q.fillRect(x-w*f,y-h+h*f-h*.035,w*f*1.2,h*.035); } q.restore(); }
/** Wooded foothills in the valley: dark rounded lumps edged with tiny trees, lights tucked between them. */
function sumFoothillTile(band,horY){ const h=Math.max(50,(FLOOR-horY)*.42);
 return sumTile('foot'+band,1800,h,(q,w,H)=>{ const pk=sumPeaks(6,w,H,.3,.75,160,320,61),col=band===2?'#2c343f':'#18202e';
  const pts=sumRidge(q,w,H,pk,3,5,col); for(let k=0;k<pts.length;k+=1)if(extHash(k*1.3)>.3)
   sumConifer(q,pts[k][0],pts[k][1]+2,5+5*extHash(k*2.7),col,'rgba(190,206,230,.3)');
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(0,0,0,0)'],[1,'rgba(12,16,26,.5)']]); }); }
/** The mountain's own shoulder going down to the valley: a long gentle slope dense with spruce, rimed on the windward side,
 *  its skyline lumpy with crowns. The higher the clearing, the lower and barer this slope looks. */
function sumForestTile(band,horY){ const h=Math.max(120,FLOOR-horY);
 return sumTile('forest'+band,1600,h,(q,w,H)=>{ const pk=sumPeaks(3,w,H,.5,.86-band*.14,520,820,23);
  const pts=sumRidge(q,w,H,pk,4,9,band===2?'#2a323c':'#202c3e'),gap=[8,13,24][band];
  for(let x=0;x<w;x+=gap*(.6+.8*extHash(x*.13))){ const y=sumRidgeY(x,pk,w,H,4,9)+3,th=(10+14*extHash(x*.71))*(1-band*.2);
   if(extHash(x*.37)<band*.3)continue; sumConifer(q,x,y,th,band===2?'#2a323c':'#202c3e','rgba(178,196,224,.24)'); }
  q.save(); intPoly(q,[[0,H+2],...pts,[w,H+2]]); q.clip();
  for(let r=1;r<11;r++){ const dy=r*H/12,sz=9+r*2.6,k=r/10; // crowns down the slope: nearer = bigger, darker
   const col=intMix([34-20*k,46-26*k,66-36*k],1),fr=`rgba(178,196,224,${(.2-.1*k+band*.06).toFixed(2)})`;
   for(let x=-10;x<w+10;x+=sz*(.38+.4*extHash(r*91+x*.3))){ const y=sumRidgeY(x,pk,w,H,4,9)+dy+(extHash(x*1.9)-.5)*sz*.5;
    if(extHash(x*.53+r*7)<.08+band*.25)continue; sumConifer(q,x,y,sz*(.8+.6*extHash(x*.9+r)),col,fr); } }
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(60,76,104,.18)'],[.5,'rgba(0,0,0,0)'],[1,'rgba(10,14,22,.4)']]); q.restore(); }); }
