/* The Hollow Estate · js/scene-interior-summit-scape.js
   The Summit's own landscape: a Bohemian mountain of 1012 m, not the Alps. It scrolls sideways like the road but
   shares none of its art: a winter night sky (low cloud dragging over the ridge higher up, a grey blizzard at the top),
   low rolling ranges fading into haze, the valleys below with the lights of Liberec and the villages, the forested
   shoulder of the ridge white with rime, and (ground file) rimed spruces thinning out towards a top of quartzite scree.
   Each layer is a tile baked once per band and screen size, scrolled by camX at its own depth (deterministic: extHash, no randomness).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUM_TILE=new Map();
onCanvasesLost(()=>SUM_TILE.clear());
/** Sky colours per band, top to horizon: clear night, aurora, blizzard. */
const SUM_SKY=[['#060a1a','#13214a','#3a4f7c','#8597ba'],['#080c18','#18223a','#3a4660','#7c879c'],
 ['#11161f','#262f3c','#47525f','#78838f']];
/** '#rrggbb' -> [r,g,b]; and the same colour at alpha a. */
function sumRgb(h){ const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function hexA(h,a){ return `rgba(${sumRgb(h).join()},${a})`; }
/** A baked tile, keyed by its kind and the screen size; the longest unused go first. draw may be a generator: each of its steps is
 *  a frame's work when the tile is made ready ahead (summitAhead), like the sprites of campBake. */
function sumTile(key,w,h,draw,px=1){ return sumKept(key+'|'+VW+'x'+VH,w,h,draw,px); }
function sumKept(k,w,h,draw,px){ let b=SUM_TILE.get(k);
 if(b)SUM_TILE.delete(k);
 else{ const c=document.createElement('canvas'),W=Math.ceil(w),H=Math.max(1,Math.ceil(h)); c.width=W*px; c.height=H*px;
  b={key:k,c,px,wide:true,job:sumPaint(c,W,H,draw,px)}; if(SUM_TILE.size>25)SUM_TILE.delete(SUM_TILE.keys().next().value); }
 SUM_TILE.set(k,b); if(b.job){ if(AHEAD.bakes)AHEAD.bakes.push(b); else{ aheadLate(k,b.due,/^prop:/); while(!campBakeStep(b)); } }
 return b.c; }
function* sumPaint(c,W,H,draw,px){ const q=c.getContext('2d'); if(!q)return; q.scale(px,px);
 const it=draw(q,W,H); if(it&&it.next)yield* it; yield; }
/** Fade a baked tile out towards its foot, from f (0..1 of its height) down: no hard edge where it ends. */
function sumFadeFoot(q,w,H,f){ q.globalCompositeOperation='destination-in';
 intFade(q,0,0,w,H,0,H*f,0,H,[[0,'rgba(0,0,0,1)'],[1,'rgba(0,0,0,0)']]); q.globalCompositeOperation='source-over'; }
/** Lay a tile across the screen, scrolled by par of camX, its top at y (h: how tall, if not as it was painted). */
function sumScroll(ctx,c,camX,par,y,px=1,h=c.height/px){ const w=c.width/px,o=extWrap(camX*par,w);
 for(let x=-o;x<VW;x+=w)ctx.drawImage(c,x,y,w,h); }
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
/** The far half that stands still: night sky, moon, the Giant Mountains, the valley floor with its lights. */
function sumFarStill(ctx,camX,band,horY){ const P=SUM_SKY[band],g=ctx.createLinearGradient(0,L.stageTop-60,0,horY+60);
 P.forEach((c,i)=>g.addColorStop(i/3,c)); ctx.fillStyle=g; ctx.fillRect(-VW,-240,VW*3,VH+480);
 if(band<2)sumScroll(ctx,sumStarTile(band,horY),camX,.015,-30);
 sumMoon(ctx,band,horY);
 softGlow(ctx,'0:255,170,100:1 1:255,150,90:0',VW*.22,horY+20,VW*.45,VW*.144,band===2?.06:.18); // the glow of Liberec on the haze
 if(band<2){ const gi=sumGiantsTile(band,horY); sumScroll(ctx,gi,camX,.02,horY-sumFarTile(band,horY).height*.3-gi.height+8); }
 sumValley(ctx,camX,band,horY); }
/** What moves in the far half: the bright stars, clouds, haze over the valley. */
function sumFarLive(ctx,t,camX,band,horY){ ctx.save();
 if(band<2){ ctx.fillStyle='#f4f7ff';
  for(let i=0;i<26;i++){ const x=extWrap(extHash(i*1.7)*VW*1.4-camX*.015,VW*1.4)-VW*.2,y=-20+extHash(i*3.3)*(horY-60)*.8;
   const a=.35+.6*Math.abs(Math.sin(t*.5+i*1.3)),r=1+extHash(i*5.1); ctx.globalAlpha=a*(band?.5:1); // the bright ones twinkle
   ctx.fillRect(x-r/2,y-r/2,r,r); if(r>1.6){ ctx.globalAlpha=a*.35; ctx.fillRect(x-4,y-.4,8,.8); ctx.fillRect(x-.4,y-4,.8,8); } } }
 ctx.globalAlpha=1; if(band===1)sumLowCloud(ctx,t,camX,horY); if(band===2)sumStormSky(ctx,t,camX,horY);
 const hz=sumHazeTile(band),top=horY-4; sumScroll(ctx,hz,camX+t*50,.05,top-hz.height*.52);
 sumScroll(ctx,hz,camX-t*30+700,.085,top-hz.height*.2); ctx.restore(); }
/** The faint stars and the Milky Way, baked: a soft band across the sky, thick with dust of tiny stars. */
function sumStarTile(band,horY){ const w=Math.ceil(VW*1.4),h=Math.max(60,horY+30);
 return sumTile('stars'+band,w,h,(q,W,H)=>{ q.save(); q.translate(W*.55,H*.42); q.rotate(-.38); q.scale(1,.16);
  const mw=q.createRadialGradient(0,0,10,0,0,W*.5); mw.addColorStop(0,'rgba(190,200,235,.13)'); mw.addColorStop(.5,'rgba(170,184,226,.06)');
  mw.addColorStop(1,'rgba(160,176,220,0)'); q.fillStyle=mw; q.beginPath(); q.arc(0,0,W*.5,0,6.283); q.fill(); q.restore();
  for(let i=0;i<(band?160:520);i++){ const inBand=i%3===0,u=extHash(i*2.31),v=extHash(i*4.77);
   let x=u*W,y=v*H*.92; if(inBand){ const d=(v-.5)*H*.16; x=u*W; y=H*.42-(x-W*.55)*Math.tan(.38)+d; }
   q.fillStyle=`rgba(236,242,255,${(.18+.5*extHash(i*7.1)).toFixed(2)})`; const r=extHash(i*9.3)<.85?.8:1.3; q.fillRect(x,y,r,r); } }); }
/** The moon: a disc darkened at its limb, its grey seas, a halo in the frost haze; veiled by cloud higher up, lost in the storm. */
function sumMoon(ctx,band,horY){ const mx=VW*(PORTRAIT?.78:.2),my=L.stageTop+(horY-L.stageTop)*.3,mr=PORTRAIT?16:24,R=mr*(band===2?9:7);
 const hg=ctx.createRadialGradient(mx,my,mr*.6,mx,my,R); hg.addColorStop(0,`rgba(205,222,255,${band===2?.16:.3})`);
 hg.addColorStop(.35,`rgba(190,210,250,${band===2?.08:.1})`); hg.addColorStop(1,'rgba(205,222,255,0)');
 ctx.fillStyle=hg; ctx.fillRect(mx-R,my-R,R*2,R*2); if(band===2)return;
 const rg=ctx.createRadialGradient(mx,my,mr*3.1,mx,my,mr*5.4),ra=band?.035:.06; // a faint ring in the frost haze
 rg.addColorStop(0,'rgba(200,216,255,0)'); rg.addColorStop(.45,`rgba(214,222,250,${ra})`); rg.addColorStop(1,'rgba(190,206,250,0)');
 ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(mx,my,mr*5.4,0,6.283); ctx.fill();
 ctx.save(); ctx.globalAlpha=band?.7:1; const d=ctx.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);
 d.addColorStop(0,'#fbfcff'); d.addColorStop(.8,'#e2e8f4'); d.addColorStop(1,'#bcc6d8'); ctx.fillStyle=d;
 ctx.beginPath(); ctx.arc(mx,my,mr,0,6.283); ctx.fill(); ctx.fillStyle='rgba(130,142,170,.13)';
 for(const [a,b,c,e] of [[-.3,-.25,.32,.22],[.2,.1,.24,.3],[-.1,.35,.2,.14],[.35,-.3,.14,.12]]){ ctx.beginPath();
  ctx.ellipse(mx+a*mr,my+b*mr,c*mr,e*mr,.4,0,6.283); ctx.fill(); } ctx.restore(); }
/** The storm over the top (band 2): heavy banks of cloud rolling in from the west, a paler gap where the moon is. */
function sumStormSky(ctx,t,camX,horY){ const c=sumTile('storm',1600,Math.max(80,horY-L.stageTop+60),(q,w,H)=>{
  q.filter='blur(14px)'; for(let i=0;i<46;i++){ const x=extHash(i*3.7)*w,y=extHash(i*1.9)*H*.85,r=60+extHash(i*5.3)*120,dark=i%3!==0;
   for(const o of [-w,0,w]){ q.fillStyle=dark?'rgba(22,26,34,.38)':'rgba(120,130,146,.22)'; q.beginPath();
    q.ellipse(x+o,y,r*1.8,r*.5,0,0,6.283); q.fill(); } } q.filter='none'; sumFadeFoot(q,w,H,.55); });
 const o=t*14+camX*.04; sumScroll(ctx,c,o,1,L.stageTop-40); }
/** Low cloud dragging over the ridge (band 1): long soft streaks, moving with the wind. */
function sumLowCloud(ctx,t,camX,horY){
 for(let i=0;i<6;i++){ const y=L.stageTop+30+i*(horY-L.stageTop)*.17,x=extWrap(i*410-t*(9+i*3)-camX*.04,VW+900)-450,w=420+extHash(i)*300;
  softGlow(ctx,'0:150,162,186:1 1:150,162,186:0',x+w/2,y,w/2,w*.06,.32); } }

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
 return sumTile('far'+band,2000,h,function*(q,w,H){ const P=SUM_SKY[band];
  const a=sumPeaks(5,w,H,.35,.75,380,620,11),pa=sumRidge(q,w,H,a,2,3,intMix(sumRgb(P[2]),.8));
  sumTreeline(q,pa.filter((_,k)=>k%2===0),3.5,intMix(sumRgb(P[2]),.8),null,5); yield;
  const b=sumPeaks(4,w,H,.12,.42,300,560,31),pb=sumRidge(q,w,H,b,2,7,intMix(sumRgb(P[2]),.55));
  sumTreeline(q,pb.filter((_,k)=>k%2===0),5,intMix(sumRgb(P[2]),.55),null,9); yield;
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(0,0,0,0)'],[1,hexA(P[3],band===2?.6:.3)]]); sumFadeFoot(q,w,H,.7); }); }
/** The Giant Mountains (Krkonoše) far off on the horizon, as seen from the summit: a long white wall under the moon, the cone
 *  of Sněžka standing out of it. Lost in the storm at the top. */
function sumGiantsTile(band,horY){ const h=Math.max(40,(horY-L.stageTop)*.3);
 return sumTile('giants'+band,2400,h,(q,w,H)=>{ const pk=[[w*.62,H*.92,260],[w*.48,H*.62,420],[w*.78,H*.66,380],[w*.2,H*.5,520],
   [w*.92,H*.45,300]],P=SUM_SKY[band],pts=sumRidge(q,w,H,pk,1.5,13,intMix(sumRgb(P[3]),.72));
  q.save(); intPoly(q,[[0,H+2],...pts,[w,H+2]]); q.clip(); sumFlanks(q,pk,H,'rgba(226,236,252,.22)','rgba(250,252,255,.3)',13);
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(0,0,0,0)'],[1,hexA(P[3],.5)]]); q.restore(); sumFadeFoot(q,w,H,.45); }); }
/** The valley floor far below between the ranges and the mountain: dark, with mist lying in it, Liberec spread out in a
 *  web of lights with its glow, villages strung along the roads. */
function sumValley(ctx,camX,band,horY){ const top=horY-4,bot=FLOOR-40,P=SUM_SKY[band],up=Math.min(64,(horY-L.stageTop)*.3),
  g=ctx.createLinearGradient(0,top-up,0,bot),z=up/(bot-top+up),seam=intMix(sumRgb(P[3]),band===2?.62:.5);
 g.addColorStop(0,seam.replace('rgb(','rgba(').replace(')',',0)')); g.addColorStop(z*1.15,seam);
  g.addColorStop(z+(1-z)*.4,band===2?'#2c333e':'#1a2236');
 g.addColorStop(1,band===2?'#20262f':'#0e1322'); ctx.fillStyle=g; ctx.fillRect(-VW,top-up,VW*3,bot-top+80+up);
 if(band<2){ const lt=sumLightsTile(horY); ctx.save(); ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=band?.6:1; sumScroll(ctx,lt,camX,.08,top); ctx.restore(); } }
/** Mist lying where the far ranges meet the valley: long torn banks, soft on every side, so no line runs across the land. */
function sumHazeTile(band){ return sumTile('haze'+band,1500,PORTRAIT?90:130,(q,w,H)=>{
 const c=sumRgb(SUM_SKY[band][3]).map(v=>Math.min(255,v*1.08)|0).join();
 for(let i=0;i<34;i++){ const x=extHash(i*3.3)*w,y=H*(.5+(extHash(i*5.7)-.5)*.5),rx=130+extHash(i*1.9)*210,ry=H*(.07+.14*extHash(i*7.1));
  for(const o of [-w,0,w])oilDab(q,x+o,y,rx,ry,c,band===2?.3:.24); } }); }
/** The lights of the valley, baked: Liberec sprawling, villages in knots, roads as strings of lamps between them. */
function sumLightsTile(horY){ const H=Math.max(40,(FLOOR-horY)*.4),W=Math.ceil(VW*1.8);
 return sumTile('lights',W,H,(q,w,h)=>{ const town=[[w*.12,h*.42,1],[w*.33,h*.3,0],[w*.47,h*.6,0],[w*.63,h*.36,0],[w*.8,h*.52,0],
   [w*.93,h*.28,0]];
  for(let k=0;k<town.length-1;k++){ const [a,b]=town[k],[c,d]=town[k+1]; // the roads
   for(let u=0;u<1;u+=.035){ const x=a+(c-a)*u,y=b+(d-b)*u+Math.sin(u*9+k)*h*.06; if(extHash(k*31+u*97)<.35)continue;
    q.fillStyle='rgba(255,206,140,.55)'; q.fillRect(x,y,1.2,1.2); } }
  for(const [x,y,big] of town){ const n=big?150:22,rx=big?w*.07:w*.012,ry=big?h*.16:h*.06;
   const gg=q.createRadialGradient(x,y,1,x,y,rx*1.6); gg.addColorStop(0,`rgba(255,168,96,${big?.22:.14})`);
   gg.addColorStop(1,'rgba(255,160,90,0)'); q.fillStyle=gg; q.fillRect(x-rx*1.6,y-rx*1.6,rx*3.2,rx*3.2);
   for(let i=0;i<n;i++){ const a=extHash(x+i*1.3)*6.283,r=Math.sqrt(extHash(y+i*2.7)),px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    q.fillStyle=`rgba(255,${180+Math.round(extHash(i*3.3)*60)},${110+Math.round(extHash(i*7.7)*60)},${(.45+.5*extHash(i*5.9)).toFixed(2)})`;
    q.fillRect(px,py,extHash(i*8.1)<.15?2:1.3,extHash(i*8.1)<.15?2:1.3); } } }); }
/** A small spruce seen from afar: a narrow ragged cone, dark, frosted on its windward (left) side. */
function sumConifer(q,x,y,h,col,frost){ const w=h*.3,n=4; q.beginPath(); q.moveTo(x,y-h);
 for(let i=1;i<=n;i++){ const f=i/n; q.lineTo(x+w*f*.6,y-h+h*f*.92-h*.06); q.lineTo(x+w*f,y-h+h*f); }
 q.lineTo(x-w,y); for(let i=n;i>=1;i--){ const f=i/n; q.lineTo(x-w*f,y-h+h*f); q.lineTo(x-w*f*.6,y-h+h*f*.92-h*.06); }
 q.closePath(); q.fillStyle=col; q.fill(); if(!frost)return;
 q.save(); q.clip(); q.fillStyle=frost; q.fillRect(x-w-1,y-h-1,w*.85,h+2); // the moonlit, rimed (windward) half
 q.fillStyle=frost; for(let i=1;i<=n;i++){ const f=i/n; q.fillRect(x-w*f,y-h+h*f-h*.035,w*f*1.2,h*.035); } q.restore(); }
/** Wooded foothills in the valley: dark rounded lumps edged with tiny trees, lights tucked between them. */
function sumFoothillTile(band,horY){ const h=Math.max(50,(FLOOR-horY)*.42);
 return sumTile('foot'+band,1800,h,function*(q,w,H){ const pk=sumPeaks(6,w,H,.3,.75,160,320,61),col=band===2?'#2c343f':'#18202e';
  const pts=sumRidge(q,w,H,pk,3,5,col); for(let k=0;k<pts.length;k+=1){ if(k%60===59)yield; if(extHash(k*1.3)>.3)
   sumConifer(q,pts[k][0],pts[k][1]+2,5+5*extHash(k*2.7),col,'rgba(190,206,230,.3)'); }
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(0,0,0,0)'],[1,'rgba(12,16,26,.5)']]);
  sumFadeFoot(q,w,H,.55); }); }
/** The mountain's own shoulder going down to the valley: a long gentle slope dense with spruce, rimed on the windward side,
 *  its skyline lumpy with crowns. The higher the clearing, the lower and barer this slope looks. */
function sumForestTile(band,horY){ const h=Math.max(120,FLOOR-horY);
 return sumTile('forest'+band,1600,h,function*(q,w,H){ const pk=sumPeaks(3,w,H,.5,.86-band*.14,520,820,23);
  const pts=sumRidge(q,w,H,pk,4,9,band===2?'#2a323c':'#202c3e'),gap=[8,13,24][band];
  for(let x=0;x<w;x+=gap*(.6+.8*extHash(x*.13))){ const y=sumRidgeY(x,pk,w,H,4,9)+3,th=(10+14*extHash(x*.71))*(1-band*.2);
   if(extHash(x*.37)<band*.3)continue; sumConifer(q,x,y,th,band===2?'#2a323c':'#202c3e','rgba(178,196,224,.24)'); }
  yield; q.save(); intPoly(q,[[0,H+2],...pts,[w,H+2]]); q.clip();
  for(let r=1;r<11;r++){ const dy=r*H/12,sz=9+r*2.6,k=r/10; // crowns down the slope: nearer = bigger, darker
   const col=intMix([34-20*k,46-26*k,66-36*k],1),fr=`rgba(178,196,224,${(.2-.1*k+band*.06).toFixed(2)})`;
   for(let x=-10;x<w+10;x+=sz*(.38+.4*extHash(r*91+x*.3))){ const y=sumRidgeY(x,pk,w,H,4,9)+dy+(extHash(x*1.9)-.5)*sz*.5;
    if(extHash(x*.53+r*7)<.08+band*.25)continue; sumConifer(q,x,y,sz*(.8+.6*extHash(x*.9+r)),col,fr); } yield; }
  intFade(q,0,0,w,H,0,0,0,H,[[0,'rgba(60,76,104,.18)'],[.5,'rgba(0,0,0,0)'],[1,'rgba(10,14,22,.4)']]); q.restore(); }); }
