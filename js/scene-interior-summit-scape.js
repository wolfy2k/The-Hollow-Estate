/* The Hollow Estate — Ještěd · js/scene-interior-summit-scape.js
   The Ještěd Summit's own landscape, above the tree line. It scrolls sideways like the road but shares none of its art:
   a colder sky (aurora higher up, a grey blizzard at the top), a sea of cloud in the valleys with the village lights under
   it, far ranges and crags standing out of it, a ridge trail of trampled snow with waymark poles, cairns, boulders and
   wind-flagged dwarf pines, and rimed rocks passing in front. Each layer is a tile baked once per band and screen size,
   scrolled by camX at its own depth (deterministic: extHash, no randomness).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUM_TILE=new Map();
/** Sky colours per band, top to horizon: clear night, aurora, blizzard. */
const SUM_SKY=[['#060a1a','#13214a','#3a4f7c','#8597ba'],['#050b18','#0d2638','#2a5462','#7aa2ab'],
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
 if(band<2){ ctx.fillStyle='#eef3ff';
  for(let i=0;i<130;i++){ const x=extWrap(extHash(i*1.7)*VW*1.4-camX*.015,VW*1.4)-VW*.2,y=-30+extHash(i*3.3)*(horY-10);
   ctx.globalAlpha=.3+.6*Math.abs(Math.sin(t*.6+i*1.3)); const r=extHash(i*5.1)<.9?.9:1.8; ctx.fillRect(x,y,r,r); }
  ctx.globalAlpha=1; }
 if(band===1)sumAurora(ctx,t);
 const mx=VW*.8,my=L.stageTop+(horY-L.stageTop)*.3,mr=PORTRAIT?18:28,R=mr*(band===2?9:6);
 const hg=ctx.createRadialGradient(mx,my,mr*.6,mx,my,R); hg.addColorStop(0,`rgba(205,222,255,${band===2?.2:.32})`);
 hg.addColorStop(1,'rgba(205,222,255,0)'); ctx.fillStyle=hg; ctx.fillRect(mx-R,my-R,R*2,R*2); if(band===2)return;
 ctx.fillStyle='#eef3fb'; ctx.beginPath(); ctx.arc(mx,my,mr,0,6.283); ctx.fill(); ctx.fillStyle='rgba(140,156,184,.35)';
 ctx.beginPath(); ctx.arc(mx-mr*.3,my-mr*.2,mr*.22,0,6.283); ctx.arc(mx+mr*.28,my+mr*.3,mr*.15,0,6.283); ctx.fill(); }
/** Curtains of green light, slowly folding (band 1). */
function sumAurora(ctx,t){ ctx.save(); ctx.globalCompositeOperation='screen';
 for(let k=0;k<3;k++){ const y0=L.stageTop+24+k*30; ctx.beginPath(); ctx.moveTo(-20,y0);
  for(let x=0;x<=VW+40;x+=40)ctx.lineTo(x,y0+Math.sin(x*.006+t*.22+k*1.7)*26+Math.sin(x*.017-t*.35)*8);
  ctx.lineTo(VW+40,y0+130); ctx.lineTo(-20,y0+130); ctx.closePath();
  const g=ctx.createLinearGradient(0,y0-20,0,y0+130); g.addColorStop(0,`rgba(120,255,200,${.11-.025*k})`);
  g.addColorStop(1,'rgba(80,200,255,0)'); ctx.fillStyle=g; ctx.fill(); }
 ctx.restore(); }

/* ---- far ranges, the sea of cloud, crags ---- */
/** Distant ranges, pale in the moon, standing out of the cloud. */
function sumFarTile(band,horY){ const h=Math.max(90,(horY-L.stageTop)*.62);
 return sumTile('far'+band,1800,h,(q,w,H)=>{ const pk=sumPeaks(7,w,H,.35,.95,120,280,11),P=SUM_SKY[band];
  sumRidge(q,w,H,pk,7,3,intMix(sumRgb(P[2]),.62)); q.save(); q.clip(); sumFlanks(q,pk,H,'rgba(190,206,232,.16)','rgba(236,244,255,.28)',5);
  intFade(q,0,0,w,H,0,H*.5,0,H,[[0,'rgba(0,0,0,0)'],[1,hexA(P[3],.35)]]); q.restore(); }); }
/** The sea of cloud far below: dark at the foot of the crags, paler where it meets the sky, a sheen under the moon. */
function sumSea(ctx,band,horY){ const P=SUM_SKY[band],g=ctx.createLinearGradient(0,horY-6,0,FLOOR);
 g.addColorStop(0,hexA(P[3],.95)); g.addColorStop(.25,band===2?'#4a5462':'#3c4c6c'); g.addColorStop(1,band===2?'#232a34':'#161e30');
 ctx.fillStyle=g; ctx.fillRect(-VW,horY-6,VW*3,FLOOR-horY+60); if(band===2)return;
 const mx=VW*.8,sh=ctx.createRadialGradient(mx,horY+20,4,mx,horY+20,VW*.3); sh.addColorStop(0,'rgba(200,216,245,.22)');
 sh.addColorStop(1,'rgba(200,216,245,0)'); ctx.save(); ctx.translate(0,horY+20); ctx.scale(1,.25); ctx.translate(0,-(horY+20));
 ctx.fillStyle=sh; ctx.fillRect(mx-VW*.3,horY+20-VW*.3,VW*.6,VW*.6); ctx.restore(); }
/** Billows of cloud filling the valleys (one tile, drifted by time and camX), the village lights glowing under them. */
function sumCloudTile(band){ const h=PORTRAIT?110:150;
 return sumTile('cloud'+band,1400,h,(q,w,H)=>{ const base=band===2?[150,158,170]:[150,170,206];
  for(let i=0;i<46;i++){ const x=extHash(i*2.3)*w,y=H*(.35+.4*extHash(i*4.1)),r=50+extHash(i*6.7)*80;
   for(const o of [-w,0,w]){ q.save(); q.translate(x+o,y); q.scale(1.8,.55); const g=q.createRadialGradient(0,-r*.35,2,0,0,r);
 // lit from above: brighter tops
    g.addColorStop(0,`rgba(${base.join()},.34)`); g.addColorStop(.6,`rgba(${base.join()},.12)`);
 g.addColorStop(1,`rgba(${base.join()},0)`); q.fillStyle=g;
    q.fillRect(-r,-r,r*2,r*2); q.restore(); } } }); }
function sumVillageLights(ctx,t,camX,y){ ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){ const x=extWrap(i*233+extHash(i*3.7)*120-camX*.09,VW*1.5)-VW*.25,yy=y+10+extHash(i*5.5)*40;
  const r=14+extHash(i)*22,a=.22+.12*Math.sin(t*.8+i),g=ctx.createRadialGradient(x,yy,1,x,yy,r);
  g.addColorStop(0,`rgba(255,196,120,${a})`); g.addColorStop(1,'rgba(255,170,90,0)'); ctx.fillStyle=g; ctx.fillRect(x-r,yy-r,r*2,r*2); }
 ctx.restore(); }
/** Crags rising out of the cloud: slate, snow on their ledges, a weather cross on one or two. */
function sumCragTile(band,horY){ const h=Math.max(140,FLOOR-horY+30);
 return sumTile('crag'+band,1600,h,(q,w,H)=>{ const pk=sumPeaks(8,w,H,.38,.95,60,150,23);
  sumRidge(q,w,H,pk,16,9,band===2?'#232a35':'#121827'); q.save(); q.clip();
  sumFlanks(q,pk,H,band===2?'rgba(150,160,176,.2)':'rgba(110,138,186,.24)','rgba(226,236,250,.75)',13);
  intFade(q,0,0,w,H,0,H*.6,0,H,[[0,'rgba(0,0,0,0)'],[1,'rgba(90,108,140,.4)']]); q.restore();
  for(const i of [1,4]){ const [cx,hh]=pk[i],y=H-hh-2; q.strokeStyle='#0a0d14'; q.lineWidth=3;
   q.beginPath(); q.moveTo(cx,y); q.lineTo(cx,y-30); q.moveTo(cx-9,y-21); q.lineTo(cx+9,y-21); q.stroke(); } }); }
