/* The Hollow Estate — Ještěd · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: rimed spruces behind the trail (a wood low down, stunted trees higher up,
   bare quartzite scree at the top), the trail itself (trampled snow, wind ripples, scree), waymark poles and cairns,
   rimed spruce tops passing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A spruce stunted by the wind and crusted with rime (námraza): drooping ragged tiers, the windward (left) side
 *  stripped short, feathers of rime growing into the wind. rime 0..1: a frosting on the tips .. a tree turned white. */
function sumRimeSpruce(q,x,y,h,rime,sd){ const n=14,lean=h*.04*(extHash(sd)-.3);
 q.strokeStyle='#1c140e'; q.lineWidth=Math.max(1.5,h*.025); q.beginPath(); q.moveTo(x,y); q.lineTo(x+lean,y-h); q.stroke();
 for(let i=0;i<n;i++){ if(i>1&&i<n-2&&extHash(sd*1.3+i)<.14)continue; // a gap where the wind broke a tier
  const f=i/n,yy=y-h*.08-f*h*.88,cx=x+lean*f,wl=h*.17*(1-f*.8)*(.35+.9*extHash(sd+i)),
  wr=h*.27*(1-f*.8)*(.5+.9*extHash(sd+i*2.3)),dr=h*.05*(1-f*.5)*(.7+.6*extHash(sd*2+i));
  q.beginPath(); q.moveTo(cx,yy-h*.05); q.quadraticCurveTo(cx+wr*.6,yy-h*.03,cx+wr,yy+dr); // lee side: long, drooping
  q.lineTo(cx+wr*.55,yy+dr*.55); q.lineTo(cx+wr*.3,yy+dr*.9); q.lineTo(cx,yy+dr*.5);
  q.lineTo(cx-wl*.5,yy+dr*.9); q.quadraticCurveTo(cx-wl*.8,yy+dr*.2,cx-wl,yy+dr*.6); q.closePath(); // windward: short
  q.fillStyle=i%2?'#0b1517':'#101c20'; q.fill();
  if(rime<=0)continue; const a=Math.min(.9,.25+rime*.6),m=Math.round(3+rime*5); q.strokeStyle=`rgba(226,236,248,${a.toFixed(2)})`;
  q.lineWidth=Math.max(1,h*.012); q.beginPath();
  for(let k=0;k<m;k++){ const u=(k+extHash(sd+k*3.1+i))/m,bx=cx-wl*.9+(wl+wr*.9)*u,by=yy-h*.04+(Math.abs(u-.35)*dr*1.2),
   l=h*.022*(1+rime)*(.5+extHash(sd+k+i*5));
   q.moveTo(bx,by); q.lineTo(bx-l,by-l*.35); } q.stroke(); // rime feathers point into the wind
  q.fillStyle=`rgba(214,226,242,${(a*.75).toFixed(2)})`; q.beginPath(); q.moveTo(cx-wl*.55,yy-h*.01); // a crust on top
  q.quadraticCurveTo(cx,yy-h*.06,cx+wr*(.3+rime*.5),yy+dr*(.1+rime*.3)); q.quadraticCurveTo(cx,yy-h*(.02+rime*.015),cx-wl*.55,yy-h*.01);
  q.fill(); }
 if(rime>.6){ q.fillStyle='rgba(232,240,250,.9)'; q.beginPath(); q.ellipse(x+lean,y-h*.97,h*.02,h*.05,-.2,0,6.283); q.fill(); } }
/** A stone of quartzite scree, rounded by frost and half buried: pale grey lit from the left, a cap of snow, a drift
 *  banked against its foot. */
function sumBoulder(q,x,y,r,sd){ const pts=[];
 for(let i=0;i<10;i++){ const a=Math.PI*(1+i/9),k=.78+.34*extHash(sd+i*1.7); pts.push([x+Math.cos(a)*r*1.25*k,y+Math.sin(a)*r*.8*k]); }
 q.beginPath(); q.moveTo(pts[0][0],y+r*.1); pts.forEach(p=>q.lineTo(p[0],p[1])); q.lineTo(pts[9][0],y+r*.1); q.closePath();
 const sg=q.createLinearGradient(x-r,y-r,x+r*.8,y); sg.addColorStop(0,'#8a92a0'); sg.addColorStop(.5,'#4c5462');
 sg.addColorStop(1,'#22262e'); q.fillStyle=sg; q.fill();
 q.strokeStyle='rgba(8,10,16,.8)'; q.lineWidth=1.2; q.stroke();
 q.fillStyle='rgba(222,232,246,.85)'; q.beginPath(); q.moveTo(x-r*.9,y-r*.45); // snow lying on its top
 q.quadraticCurveTo(x-r*.4,y-r*.98,x+r*.2,y-r*.74); q.quadraticCurveTo(x-r*.2,y-r*.66,x-r*.9,y-r*.45); q.fill();
 q.save(); q.translate(x,y+r*.05); q.scale(1,.2); const g=q.createRadialGradient(0,0,r*.6,0,0,r*1.6); // snow banked round its foot
 g.addColorStop(0,'rgba(140,156,184,.85)'); g.addColorStop(1,'rgba(140,156,184,0)'); q.fillStyle=g;
 q.beginPath(); q.arc(0,0,r*1.6,Math.PI,6.283); q.fill(); q.restore(); }
/** A quartzite tor (the summit's rock outcrops): blocks stacked and frost-split, rime on their tops. */
function sumTor(q,x,y,s,sd){ for(let i=0;i<5;i++){ const r=s*(.5-i*.07)*(.8+.4*extHash(sd+i)),dx=(extHash(sd*3+i)-.5)*s*.5;
  sumBoulder(q,x+dx,y-i*s*.32,r,sd+i*7); } }
/** The ground right behind the trail: rimed spruces (a wood low down, a few stunted ones higher, none at the top) and scree. */
function sumShoulderTile(band){ const h=PORTRAIT?150:230;
 return sumTile('shoulder'+band,1300,h,(q,w,H)=>{ const n=[11,6,2][band],rime=[.35,.7,1][band];
  q.beginPath(); q.moveTo(0,H); for(let x=0;x<=w;x+=20)q.lineTo(x,H-14-8*Math.sin(x/w*6.283*2)-6*extHash(Math.round(x/20)%65));
  q.lineTo(w,H); q.closePath(); q.fillStyle='#7b8aa2'; q.fill();
  if(band===2)for(const [f,s] of [[.2,70],[.66,95]])sumTor(q,f*w,H-10,s,f*40);
  for(let i=0;i<8+band*6;i++){ const x=extHash(i*2.9+band)*w,r=6+extHash(i*4.1)*(10+band*5); sumBoulder(q,x,H-12+extHash(i)*6,r,i*3); }
  for(let i=0;i<n;i++){ const x=(i+.5)*w/n+(extHash(i*2.9)-.5)*w/n*.6,hh=H*(.5+.45*extHash(i*4.4))*(1-band*.18);
   sumRimeSpruce(q,x,H-10,hh,rime,i*7); } }); }
/** The ridge trail and the slope under it falling away into the cloud (one tile, scrolled 1:1 with the party's steps). */
function sumGroundTile(band,top){ const h=VH+40-top;
 return sumTile('ground'+band+'|'+Math.round(top),1200,h,(q,w,H)=>{ const crest=[];
  for(let x=0;x<=w;x+=10)crest.push([x,10+4*Math.sin(x/w*6.283*3)+3*(extHash(Math.round(x/10)%120)-.5)]);
  q.beginPath(); q.moveTo(0,H); crest.forEach(p=>q.lineTo(p[0],p[1])); q.lineTo(w,H); q.closePath();
  intFade(q,0,0,w,H,0,0,0,H,[[0,'#b6c4d8'],[.1,'#7c8ca8'],[.45,'#3c4860'],[1,band===2?'#3a4250':'#2a3448']]);
  for(let i=0;i<10;i++){ const x=extHash(i*6.1)*w,y=30+extHash(i*2.7)*(H-40),rw=120+extHash(i)*200; // soft drifts
   for(const o of [-w,0,w]){ q.save(); q.translate(x+o,y); q.scale(1,.18); const g=q.createRadialGradient(0,-rw*.3,4,0,0,rw);
    g.addColorStop(0,'rgba(200,214,236,.22)'); g.addColorStop(.7,'rgba(40,52,76,.12)'); g.addColorStop(1,'rgba(40,52,76,0)');
    q.fillStyle=g; q.fillRect(-rw,-rw,rw*2,rw*2); q.restore(); } }
  q.fillStyle='rgba(120,138,168,.55)'; q.fillRect(0,14,w,9); // the trodden trail
  q.fillStyle='rgba(70,86,116,.45)';
  for(let x=6;x<w;x+=23){ q.beginPath(); q.ellipse(x,17+(x%46?2:-1),3.2,1.4,0,0,6.283); q.fill(); } // boot prints
  q.lineWidth=1.3; for(let i=0;i<34;i++){ const x=extHash(i*3.3)*w,y=30+extHash(i*5.7)*(H-50),l=20+60*(y/H)*extHash(i*7.1);
   q.strokeStyle=`rgba(220,232,248,${(.10+.14*extHash(i)).toFixed(2)})`; q.beginPath(); q.moveTo(x,y); // wind ripples (sastrugi)
   q.quadraticCurveTo(x+l*.5,y-3,x+l,y+1); q.stroke(); q.strokeStyle='rgba(10,16,28,.25)'; q.beginPath(); q.moveTo(x+2,y+2);
   q.quadraticCurveTo(x+l*.5,y-1,x+l,y+3); q.stroke(); }
  for(let i=0;i<4+band*8;i++){ const x=extHash(i*9.3+band)*w,y=34+extHash(i*4.9)*(H-60),r=8+18*(y/H)*(.6+.6*extHash(i));
   sumBoulder(q,x,y,r,i*5+band); } // quartzite scree, more of it near the top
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
/** Rimed spruce tops and branches right in front of the camera, passing faster than the trail. */
function sumFrontTile(){ const h=PORTRAIT?90:150;
 return sumTile('front',1700,h,(q,w,H)=>{ for(const [x,hh] of [[160,1.5],[880,1.1],[1400,1.7]])for(const o of [-w,0,w]){
  q.save(); q.filter='blur(3px)'; sumConifer(q,x+o,H+H*hh*.5,H*hh,'#060b0e','rgba(120,140,170,.25)'); q.restore(); } }); }
/* ---- the whole picture ---- */
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),band=summitBand(),rm=reducedMotion();
 sumSky(ctx,rm?0:t,camX,band,horY); const far=sumFarTile(band,horY);
 sumValley(ctx,rm?0:t,camX,band,horY); sumScroll(ctx,far,camX,.05,horY-far.height+6);
 const fh=sumFoothillTile(band,horY); sumScroll(ctx,fh,camX,.14,horY+(FLOOR-horY)*.3-fh.height*.4);
 const fo=sumForestTile(band,horY),sh=sumShoulderTile(band),gTop=FLOOR-14;
 sumScroll(ctx,fo,camX,.28,FLOOR-fo.height+22); sumScroll(ctx,sh,camX,.62,gTop-sh.height+16);
 if(PORTRAIT){ const eg=sumGroundTile(band,EFLOOR+20); ctx.save(); ctx.beginPath(); ctx.rect(-VW,EFLOOR+20,VW*3,FLOOR-EFLOOR-60);
  ctx.clip(); sumScroll(ctx,eg,camX,.8,EFLOOR+20); ctx.restore(); }
 sumScroll(ctx,sumGroundTile(band,gTop),camX,1,gTop); sumWaymarks(ctx,camX,FLOOR-4);
 if(band===2){ ctx.fillStyle='rgba(150,160,174,.22)'; ctx.fillRect(-VW,-240,VW*3,VH+480); } // the blizzard's white-out
 const b=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0)); // a decision or a fight: the land steps back, still sharp
 if(b>0){ ctx.fillStyle=`rgba(6,12,22,${.28*b})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgEdgeVignette(ctx); bgSnow(s,dt); summitLive(ctx,t,{top:L.stageTop},s,dt); }
/** In front of the heroes: the rimed rocks of the near slope and ground-skimming spindrift. */
function drawSummitFront(ctx,t){ const s=scene(),camX=s.camX||0,f=sumFrontTile();
 sumScroll(ctx,f,camX,1.35,VH-f.height+6);
 if(reducedMotion())return; const k=1+(EXP.storm||0)*.15; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<4;i++){ const fx=extWrap(i*390-t*(70+i*24)*k-camX*1.1,VW+520)-260; ctx.save(); ctx.translate(fx,FLOOR+2+i*9);
  ctx.scale(1,.13); const g=ctx.createRadialGradient(0,0,6,0,0,220); g.addColorStop(0,'rgba(220,236,255,.14)');
  g.addColorStop(1,'rgba(220,236,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,220,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }
