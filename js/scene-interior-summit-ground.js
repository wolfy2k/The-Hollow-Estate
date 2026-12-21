/* The Hollow Estate — Ještěd · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: rimed spruces behind the trail (a wood low down, stunted trees higher up,
   bare quartzite scree at the top), the trail itself (trampled snow, wind ripples, scree), waymark poles and cairns,
   snow blowing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A Norway spruce in winter: a narrow spire, whorls of branches drooping and turning up at the tips, twigs hanging
 *  under them like a fringe, snow lying in lumps along each branch. rime 0..1: a dusting .. a tree loaded white. */
function sumRimeSpruce(q,x,y,h,rime,sd){ const n=Math.round(10+h/34),lean=h*.03*(extHash(sd)-.3);
 const body=intMix([12+rime*26,22+rime*30,26+rime*36],1),snow=.5+rime*.5,top=[x+lean,y-h];
 q.fillStyle=body; q.beginPath(); q.moveTo(top[0],top[1]); q.lineTo(x+h*.07,y-h*.12); q.lineTo(x-h*.05,y-h*.12); q.fill(); // dense core
 q.fillStyle='#1c140e'; q.fillRect(x-h*.012,y-h*.14,h*.024,h*.14);
 for(let i=1;i<=n;i++){ const f=i/n,yy=y-h+f*h*.86+(extHash(sd+i*.7)-.5)*h*.025,cx=x+lean*(1-f);
 // top down: each tier hides the fringe above
  for(const d of [1,-1]){ if(f>.3&&extHash(sd*1.7+i*3+d)<.07)continue; // a branch the wind took
   const w=h*.24*Math.pow(f,.85)*(.75+.45*extHash(sd+i*2.3+d))*(d<0?.78:1); sumBough(q,cx,yy,d,w,body,snow,sd+i*5+d); } }
 q.fillStyle='rgba(232,240,250,.92)'; q.beginPath(); q.moveTo(top[0],top[1]); q.lineTo(top[0]+h*.02,top[1]+h*.05); // snow on the spire
 q.quadraticCurveTo(top[0],top[1]+h*.035,top[0]-h*.016,top[1]+h*.05); q.closePath(); q.fill(); }
/** One bough of a spruce: from the trunk at (cx,yy) out to one side (dir 1 right, -1 left), drooping, its tip turned up,
 *  a fringe of hanging twigs under it, a ridge of snow along the top. */
function sumBough(q,cx,yy,dir,w,body,snow,sd){ const c1=[cx+dir*w*.55,yy-w*.02],p1=[cx+dir*w,yy+w*.34];
 const B=u=>[(1-u)*(1-u)*cx+2*u*(1-u)*c1[0]+u*u*p1[0],(1-u)*(1-u)*yy+2*u*(1-u)*c1[1]+u*u*p1[1]],th=Math.max(2,w*.12);
 q.beginPath(); q.moveTo(cx,yy-th); for(let k=1;k<=8;k++){ const b=B(k/8); q.lineTo(b[0],b[1]-th*(1-k/10)); }
 q.lineTo(p1[0]+dir*w*.06,p1[1]-w*.09); // the tip turns up
 for(let k=8;k>=0;k--){ const b=B(k/8),l=w*(.16+.2*extHash(sd+k*1.3))*(1-k/14);
  q.lineTo(b[0]+dir*w*.04,b[1]+th+l); q.lineTo(b[0]-dir*w*.03,b[1]+th*.5); } // twigs hanging in a fringe
 q.closePath(); q.fillStyle=body; q.fill();
 const u0=.06+.1*extHash(sd*3.3),u1=.55+.3*extHash(sd*1.9),T=u=>th*(.4+snow*1.4)*Math.sin(Math.PI*(u-u0)/(u1-u0))*
  (.85+.25*Math.sin(u*17+sd)); q.beginPath(); // a ridge of snow along the top, lumpy, thickest in the middle
 for(let k=0;k<=10;k++){ const u=u0+(u1-u0)*k/10,b=B(u); q.lineTo(b[0],b[1]-th*.6-T(u)); }
 for(let k=10;k>=0;k--){ const u=u0+(u1-u0)*k/10,b=B(u); q.lineTo(b[0],b[1]-th*.1+T(u)*.25); }
 q.closePath(); q.fillStyle='rgba(226,234,246,.95)'; q.fill(); q.fillStyle='rgba(110,128,160,.55)'; q.beginPath();
 for(let k=0;k<=10;k++){ const u=u0+(u1-u0)*k/10,b=B(u); q.lineTo(b[0],b[1]-th*.1+T(u)*.25); } // its shaded underside
 for(let k=10;k>=0;k--){ const u=u0+(u1-u0)*k/10,b=B(u); q.lineTo(b[0],b[1]-th*.3); } q.closePath(); q.fill(); }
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
/** A quartzite outcrop (the summit's rocks): a low, wide heap of frost-split blocks, rime on their tops. */
function sumTor(q,x,y,s,sd){ for(let i=0;i<7;i++){ const t=i<4,r=s*(t?.32:.22)*(.75+.5*extHash(sd+i));
  const dx=(t?(i-1.5)*.55:(i-5)*.5)*s+(extHash(sd*3+i)-.5)*s*.15; sumBoulder(q,x+dx,y-(t?0:s*.26),r,sd+i*7); } }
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
/* ---- the whole picture ---- */
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),band=summitBand(),rm=reducedMotion();
 sumSky(ctx,rm?0:t,camX,band,horY); const far=sumFarTile(band,horY),gi=sumGiantsTile(band,horY);
 if(band<2)sumScroll(ctx,gi,camX,.02,horY-far.height*.3-gi.height+8);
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
/** In front of the heroes: spindrift skimming the ground. */
function drawSummitFront(ctx,t){ const camX=scene().camX||0;
 if(reducedMotion())return; const k=1+(EXP.storm||0)*.15; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<4;i++){ const fx=extWrap(i*390-t*(70+i*24)*k-camX*1.1,VW+520)-260; ctx.save(); ctx.translate(fx,FLOOR+2+i*9);
  ctx.scale(1,.13); const g=ctx.createRadialGradient(0,0,6,0,0,220); g.addColorStop(0,'rgba(220,236,255,.14)');
  g.addColorStop(1,'rgba(220,236,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,220,0,6.283); ctx.fill(); ctx.restore(); }
 ctx.restore(); }
