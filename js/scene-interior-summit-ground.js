/* The Hollow Estate — Ještěd · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: the rocky shoulder behind the trail (boulders, dwarf pines flagged by the
   wind), the ridge trail itself (trampled snow along the crest, the slope falling away into cloud below it), waymark
   poles and cairns along it, rimed rocks passing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A clump of dwarf pine flagged by the wind (from the left): a low dark mat, torn and combed out to the lee side. */
function sumKrumm(q,x,y,h,sd){ const w=h*1.6,pts=[[x-w*.35,y]];
 for(let i=0;i<=8;i++){ const f=i/8,yy=y-h*(.35+.65*Math.sin(f*Math.PI*.9))*(.75+.35*extHash(sd+i));
  pts.push([x-w*.35+w*f+(i%2?w*.05:0),yy]); }
 pts.push([x+w*.75,y-h*.12],[x+w*.68,y]); intPoly(q,pts); q.fillStyle='#0d1716'; q.fill();
 q.strokeStyle='rgba(2,5,6,.9)'; q.lineWidth=1.2; q.stroke(); q.strokeStyle='rgba(210,226,244,.6)'; q.lineWidth=2;
 q.beginPath(); pts.slice(1,5).forEach((p,k)=>k?q.lineTo(p[0],p[1]+1):q.moveTo(p[0],p[1]+1)); q.stroke();
 q.strokeStyle='rgba(30,52,46,.9)'; q.lineWidth=1; // needles combed to the lee
 for(let i=0;i<6;i++){ const px=x-w*.2+w*.15*i,py=y-h*(.25+.3*extHash(sd*3+i)); q.beginPath(); q.moveTo(px,py);
 q.lineTo(px+w*.18,py-h*.06); q.stroke(); } }
/** A boulder lit from the left, angular, half buried in a drift, with a cap of snow. */
function sumBoulder(q,x,y,r,sd){ const n=7,pts=[];
 for(let i=0;i<=n;i++){ const a=Math.PI+i*Math.PI/n,k=.62+.5*extHash(sd+i*1.7); pts.push([x+Math.cos(a)*r*1.35*k,y+Math.sin(a)*r*k]); }
 intPoly(q,pts); intFade(q,x-r*1.3,y-r,r*2.6,r,x-r,0,x+r,0,[[0,'#56607a'],[.5,'#2c3444'],[1,'#121620']]);
 q.strokeStyle='#05080d'; q.lineWidth=1.5; q.stroke(); const top=pts.reduce((a,p)=>p[1]<a[1]?p:a);
 q.fillStyle='rgba(226,236,250,.9)'; q.beginPath(); q.moveTo(top[0]-r*.6,top[1]+r*.22);
 q.quadraticCurveTo(top[0],top[1]-r*.1,top[0]+r*.45,top[1]+r*.2);
 q.quadraticCurveTo(top[0],top[1]+r*.08,top[0]-r*.6,top[1]+r*.22); q.fill();
 q.fillStyle='rgba(150,166,194,.95)'; q.beginPath(); q.ellipse(x,y,r*1.5,r*.2,0,0,6.283); q.fill(); } // the drift round its foot
/** The shoulder of the mountain right behind the trail: low humps of rock and snow, boulders, dwarf pines. */
function sumShoulderTile(band){ const h=PORTRAIT?130:190;
 return sumTile('shoulder'+band,1300,h,(q,w,H)=>{ const pk=sumPeaks(5,w,H,.25,.7,90,220,41);
  sumRidge(q,w,H,pk,9,17,band===2?'#2e3642':'#1e2636'); q.save(); q.clip();
  sumFlanks(q,pk,H,'rgba(170,190,220,.18)','rgba(236,244,255,.75)',19);
  intFade(q,0,0,w,H,0,H*.55,0,H,[[0,'rgba(150,166,196,0)'],[1,'rgba(150,166,196,.45)']]); q.restore();
  for(let i=0;i<9;i++){ const x=(i+.5)*w/9+extHash(i*2.9)*40,y=sumRidgeY(x,pk,w,H,10,17)+6;
   if(i%3===1)continue; sumKrumm(q,x,y+6,14+extHash(i*4.4)*12,i*3); } }); }
/** The ridge trail and the slope under it falling away into the cloud (one tile, scrolled 1:1 with the party's steps). */
function sumGroundTile(band,top){ const h=VH+40-top;
 return sumTile('ground'+band+'|'+Math.round(top),1200,h,(q,w,H)=>{ const crest=[];
  for(let x=0;x<=w;x+=10)crest.push([x,10+4*Math.sin(x/w*6.283*3)+3*(extHash(Math.round(x/10)%120)-.5)]);
  q.beginPath(); q.moveTo(0,H); crest.forEach(p=>q.lineTo(p[0],p[1])); q.lineTo(w,H); q.closePath();
  intFade(q,0,0,w,H,0,0,0,H,[[0,'#b6c4d8'],[.1,'#7c8ca8'],[.45,'#3c4860'],[1,band===2?'#3a4250':'#2a3448']]);
  q.fillStyle='rgba(120,138,168,.55)'; q.fillRect(0,14,w,9); // the trodden trail
  q.fillStyle='rgba(70,86,116,.45)';
  for(let x=6;x<w;x+=23){ q.beginPath(); q.ellipse(x,17+(x%46?2:-1),3.2,1.4,0,0,6.283); q.fill(); } // boot prints
  q.lineWidth=1.3; for(let i=0;i<70;i++){ const x=extHash(i*3.3)*w,y=30+extHash(i*5.7)*(H-50),l=20+60*(y/H)*extHash(i*7.1);
   q.strokeStyle=`rgba(220,232,248,${(.10+.14*extHash(i)).toFixed(2)})`; q.beginPath(); q.moveTo(x,y); // wind ripples (sastrugi)
   q.quadraticCurveTo(x+l*.5,y-3,x+l,y+1); q.stroke(); q.strokeStyle='rgba(10,16,28,.25)'; q.beginPath(); q.moveTo(x+2,y+2);
   q.quadraticCurveTo(x+l*.5,y-1,x+l,y+3); q.stroke(); }
  for(let i=0;i<5;i++){ const x=(i+.3+extHash(i*9.3)*.4)*w/5,y=50+extHash(i*4.9)*(H-80),r=6+16*(y/H);
   intPoly(q,[[x-r*1.2,y],[x-r*.5,y-r*.9],[x+r*.2,y-r*1.1],[x+r*1.1,y]]); q.fillStyle='#1a202c'; q.fill(); // a rock tip in the snow
   q.fillStyle='rgba(226,236,250,.8)'; q.beginPath(); q.moveTo(x-r*.6,y-r*.8); q.lineTo(x+r*.2,y-r*1.1); q.lineTo(x+r*.1,y-r*.8);
 q.fill(); }
  intFade(q,0,0,w,H,0,H*.55,0,H,[[0,'rgba(90,108,140,0)'],[1,'rgba(90,108,140,.5)']]); }); }
/** Waymark poles and cairns along the trail, behind the party (world positions: they pass at walking speed). */
function sumWaymarks(ctx,camX,y){ const step=420;
 for(let i=Math.floor((camX-80)/step);i<=Math.ceil((camX+VW+80)/step);i++){ const x=i*step+extHash(i*1.9)*90-camX;
  if(extHash(i*4.7)<.3){ sumCairn(ctx,x,y+2,16+extHash(i)*8,i); continue; }
  const h=64+extHash(i*2.1)*18,lean=(extHash(i*3.3)-.5)*6; mineLog(ctx,x,y+3,x+lean,y-h,5,[92,76,60]);
  for(const [o,c] of [[.1,'#b8312f'],[.16,'#e8ecf2'],[.22,'#b8312f']]){ ctx.fillStyle=String(c);
   ctx.fillRect(x+lean*(1-Number(o))-2.5,y-h*(1-Number(o)),5,h*.06); }
  ctx.fillStyle='#eef4fb'; ctx.beginPath(); ctx.ellipse(x+lean,y-h-1,4.5,2.2,0,0,6.283); ctx.fill(); } }
/** A pilgrims' cairn: a stack of flat stones, each with its cap of snow. */
function sumCairn(q,x,y,r,sd){ let yy=y;
 for(let i=0;i<4;i++){ const w=r*(1.3-i*.25),hh=r*(.42-i*.04),dx=(extHash(sd+i)-.5)*r*.3; q.fillStyle=i%2?'#4a5262':'#3a4252';
  q.beginPath(); q.ellipse(x+dx,yy-hh/2,w,hh/2+1,0,0,6.283); q.fill(); q.strokeStyle='#06090e'; q.lineWidth=1.2; q.stroke();
  q.fillStyle='rgba(232,240,250,.9)'; q.beginPath(); q.ellipse(x+dx-w*.15,yy-hh*.9,w*.6,hh*.22,0,0,6.283); q.fill(); yy-=hh; } }
/** Rimed rocks right in front of the camera, passing faster than the trail. */
function sumFrontTile(){ const h=PORTRAIT?60:96;
 return sumTile('front',1700,h,(q,w,H)=>{ for(const [x,r] of [[120,48],[560,34],[980,58],[1420,40]])for(const o of [-w,0,w]){
  const X=x+o; q.fillStyle='#070a10'; q.beginPath(); q.moveTo(X-r*1.4,H); q.quadraticCurveTo(X-r,H-r*.9,X,H-r);
  q.quadraticCurveTo(X+r*.9,H-r*.8,X+r*1.3,H); q.closePath(); q.fill();
  q.strokeStyle='rgba(210,228,250,.5)'; q.lineWidth=2; q.beginPath(); q.moveTo(X-r*1.05,H-r*.55); q.quadraticCurveTo(X-r*.7,H-r*.95,X,H-r);
  q.stroke(); } }); }

/* ---- the whole picture ---- */
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),band=summitBand(),rm=reducedMotion();
 sumSky(ctx,rm?0:t,camX,band,horY);
 const far=sumFarTile(band,horY),cl=sumCloudTile(band),cy=horY-cl.height*.25;
 sumScroll(ctx,far,camX,.05,horY-far.height+8); sumSea(ctx,band,horY); sumVillageLights(ctx,rm?0:t,camX,cy+20);
 sumScroll(ctx,cl,camX+(rm?0:t*6),.1,cy);
 const cr=sumCragTile(band,horY),sh=sumShoulderTile(band),gTop=FLOOR-14;
 sumScroll(ctx,cr,camX,.3,FLOOR-cr.height+30); ctx.save(); ctx.globalAlpha=.45;
 sumScroll(ctx,cl,camX+(rm?0:t*11)+500,.22,FLOOR-cl.height*.62); ctx.restore();
 sumScroll(ctx,sh,camX,.65,gTop-sh.height+16);
 if(PORTRAIT){ const eg=sumGroundTile(band,EFLOOR+20); ctx.save(); ctx.beginPath(); ctx.rect(-VW,EFLOOR+20,VW*3,FLOOR-EFLOOR-60);
  ctx.clip(); sumScroll(ctx,eg,camX,.8,EFLOOR+20); ctx.restore(); }
 sumScroll(ctx,sumGroundTile(band,gTop),camX,1,gTop); sumWaymarks(ctx,camX,FLOOR-4);
 const b=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0)); // a decision or a fight: the land steps back, still sharp
 if(b>0){ ctx.fillStyle=`rgba(6,12,22,${.28*b})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgEdgeVignette(ctx); bgSnow(s,dt); summitLive(ctx,t,{top:L.stageTop},s,dt); }
/** In front of the heroes: the rimed rocks of the near slope and ground-skimming spindrift. */
function drawSummitFront(ctx,t){ const s=scene(),camX=s.camX||0,f=sumFrontTile();
 ctx.save(); ctx.globalAlpha=.92; sumScroll(ctx,f,camX,1.35,VH-f.height+6); ctx.restore();
 if(reducedMotion())return; const k=1+(EXP.storm||0)*.15; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<4;i++){ const fx=extWrap(i*390-t*(70+i*24)*k-camX*1.1,VW+520)-260; ctx.save(); ctx.translate(fx,FLOOR+2+i*9);
  ctx.scale(1,.13); const g=ctx.createRadialGradient(0,0,6,0,0,220); g.addColorStop(0,'rgba(220,236,255,.14)');
  g.addColorStop(1,'rgba(220,236,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,220,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }
