/* The Hollow Estate · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: rimed spruces behind the trail (a wood low down, stunted trees higher up,
   bare quartzite scree at the top), the trail itself (trampled snow, wind ripples, scree), waymark poles and cairns,
   snow blowing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Round timber lit from the left, inked: from (x0,y0) to (x1,y1), `w` thick. */
function sumLog(q,x0,y0,x1,y1,w,col=[92,68,48]){ const a=Math.atan2(y1-y0,x1-x0),l=Math.hypot(x1-x0,y1-y0); q.save();
 q.translate(x0,y0); q.rotate(a);
 intFade(q,0,-w/2,l,w,0,-w/2,0,w/2,[[0,intMix(col,.55)],[.4,intMix(col,1.12)],[1,intMix(col,.32)]]); q.strokeStyle='rgba(8,5,3,.5)';
  q.lineWidth=.9;
 for(let i=0;i<4;i++){ const y=-w*.34+w*.22*i; q.beginPath(); q.moveTo(l*.04,y); q.quadraticCurveTo(l*.5,y+extHash(i+l)*3-1.5,l*.96,y);
  q.stroke(); }
 q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(0,-w/2,l,w); q.restore(); }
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
function sumShoulderTile(band){ const h=PORTRAIT?150:230;
 return sumTile('shoulder'+band,1300,h,function*(q,w,H){ const n=[11,7,5][band],rime=[.35,.7,1][band];
  q.beginPath(); q.moveTo(0,H); for(let x=0;x<=w;x+=20)q.lineTo(x,H-14-8*Math.sin(x/w*6.283*2)-6*extHash(Math.round(x/20)%65));
  q.lineTo(w,H); q.closePath(); q.fillStyle='#7b8aa2'; q.fill();
  const xs=[]; for(let i=0;i<n;i++){ const c=(i+.5)*w/n+(extHash(i*2.9)-.5)*w/n*.9; xs.push(c); // in clumps, not a row
   if(extHash(i*6.1)<.4)xs.push(c+(extHash(i*7.7)<.5?-1:1)*(24+extHash(i*8.3)*30)); }
  xs.sort((a,b)=>a-b); for(const [i,x] of xs.entries()){ if(i%2)yield; const hh=H*(.35+.6*extHash(i*4.4))*(1-band*.18);
   if(band&&(band===2||i%2))sumSnowGhost(q,x,H-10,hh*.8,i*7); else sumRimeSpruce(q,x,H-10,hh,rime,i*7); } }); }
/** Waymark poles and cairns along the trail, behind the party (world positions: they pass at walking speed). */
function sumWaymarks(ctx,camX,y){ const step=420;
 for(let i=Math.floor((camX-80)/step);i<=Math.ceil((camX+VW+80)/step);i++){ const x=i*step+extHash(i*1.9)*90-camX;
  if(extHash(i*4.7)<.3){ sumCairn(ctx,x,y+2,16+extHash(i)*8,i); continue; }
  const h=64+extHash(i*2.1)*18,lean=(extHash(i*3.3)-.5)*6; sumLog(ctx,x,y+3,x+lean,y-h,5,[92,76,60]);
  for(const [o,c] of [[.1,'#b8312f'],[.16,'#e8ecf2'],[.22,'#b8312f']]){ ctx.fillStyle=String(c);
   ctx.fillRect(x+lean*(1-Number(o))-2.5,y-h*(1-Number(o)),5,h*.06); }
  ctx.fillStyle='#eef4fb'; ctx.beginPath(); ctx.ellipse(x+lean,y-h-1,4.5,2.2,0,0,6.283); ctx.fill(); } }
/** A pilgrims' cairn: a stack of flat stones, each with its cap of snow. */
function sumCairn(q,x,y,r,sd){ let yy=y;
 for(let i=0;i<4;i++){ const w=r*(1.3-i*.25),hh=r*(.42-i*.04),dx=(extHash(sd+i)-.5)*r*.3;
  sumStone(q,x+dx,yy-hh/2,w,hh/2+1,sd*7+i); sumSnow(q,x+dx-w*.75,x+dx+w*.4,yy-hh*.85,2+hh*.25,sd+i); yy-=hh; } }
/* ---- the whole picture ---- */
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),[band,next,k]=summitMix(),rm=reducedMotion();
 const w=(band===2?1-k:0)+(next===2?k:0); // the blizzard's white-out
 const white=w?g=>{ g.fillStyle=`rgba(150,160,174,${.1*w})`; g.fillRect(-VW,-240,VW*3,VH+480); }:null;
 const B=bgLayers(ctx,'summit',[stageKey(),camX.toFixed(2),band].join('|'),.28,white,true),my=bgBleed(s).y,
  top=Math.round(horY-sumFarTile(band,horY).height)+4;
 B.layer('far',-my,FLOOR+6+my,g=>sumFarStill(g,camX,band,horY),()=>sumFarLive(ctx,rm?0:t,camX,band,horY),
  Math.round(horY+sumHazeTile(band).height*.8));
 B.layer('land',top,VH+my-top,g=>sumNearStill(g,camX,band,horY));
 sumOver(ctx,rm?0:t,camX,next,horY,k);
 B.wash(); B.veil(); bgSnow(s,dt); summitLive(ctx,t,{top:L.stageTop},s,dt); }
/** The landscape the party climbs into, laid over the one it leaves, k 0..1: painted whole on a canvas of its own, so nothing of the
 *  old one shows through its hills. The canvas is given back when the walk is over. */
let SUM_OVER=/** @type {HTMLCanvasElement|null} */(null);
onCanvasesLost(()=>{ SUM_OVER=null; });
function sumOver(ctx,t,camX,band,horY,k){ if(!k){ if(SUM_OVER){ SUM_OVER.width=SUM_OVER.height=0; SUM_OVER=null; } return; }
 const c=SUM_OVER||(SUM_OVER=document.createElement('canvas')),C=ctx.canvas;
 if(c.width!==C.width||c.height!==C.height){ c.width=C.width; c.height=C.height; }
 const g=c.getContext('2d'); if(!g)return; g.setTransform(ctx.getTransform());
 sumFarStill(g,camX,band,horY); sumFarLive(g,t,camX,band,horY); sumNearStill(g,camX,band,horY);
 ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=k; ctx.drawImage(c,0,0); ctx.restore(); }
/** The near half: rolling ranges, foothills, the wood behind the trail, the trail itself. */
function sumNearStill(ctx,camX,band,horY){ const far=sumFarTile(band,horY); sumScroll(ctx,far,camX,.05,horY-far.height+6);
 const fh=sumFoothillTile(band,horY); sumScroll(ctx,fh,camX,.14,horY+(FLOOR-horY)*.3-fh.height*.4);
 const fo=sumForestTile(band,horY),sh=sumShoulderTile(band),up=pathUp()+SUM_CREST,gTop=FLOOR-up;
 sumScroll(ctx,fo,camX,.28,gTop-fo.height+36);
 if(band){ // cloud on the ridge: from nothing at the top of this layer (its kept picture ends there, a veil would show the cut)
  const y0=horY-far.height+6,a=band===2?.42:.16; intFade(ctx,-VW,y0,VW*3,FLOOR-y0,0,y0,0,FLOOR,
   [[0,'rgba(130,140,158,0)'],[.3,`rgba(130,140,158,${a*.62})`],[1,`rgba(130,140,158,${a})`]]); }
 if(band){ const mi=sumMistTile(band); sumScroll(ctx,mi,camX,.45,gTop-mi.height+8); }
 sumScroll(ctx,sh,camX,.62,gTop-sh.height+16);
 if(PORTRAIT){ ctx.save(); ctx.beginPath(); ctx.rect(-VW,EFLOOR-up,VW*3,gTop-EFLOOR+up+8); // the trail's upper bend: the foes' row
  ctx.clip(); sumGround(ctx,band,EFLOOR-up,camX+VW*1.3,1); ctx.restore(); } // at walking speed, like the signpost in its snow
 sumGround(ctx,band,gTop,camX,1); sumWaymarks(ctx,camX,gTop+SUM_CREST-1); }
/** The landscape of the bands of these clearings, painted before the party climbs there (scene-ahead.js). */
function summitAhead(ids){
 for(const band of new Set(ids.map(id=>summitBand(id,id===EXP.room?0:1))))aheadProp('summit'+band,g=>{ const horY=extHorY();
 sumFarStill(g,0,band,horY); sumFarLive(g,0,0,band,horY); sumNearStill(g,0,band,horY);
 if(band)sumFlurryTile(); if(!PORTRAIT&&VH-FLOOR>150)sumFrontTile(band); }); }
/** In front of the heroes: spindrift skimming the ground. */
function drawSummitFront(ctx,t){ const camX=scene().camX||0,[was,next,m]=summitMix(),band=m>.5?next:was;
 if(!PORTRAIT&&VH-FLOOR>150){ const f=sumFrontTile(band); sumScroll(ctx,f,camX,1.3,VH-f.height+34); }
 if(reducedMotion())return; sumFlurry(ctx,t,summitWind(),L.stageTop,1,370);
 const k=1+(EXP.storm||0)*.15; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<4;i++){ const fx=extWrap(i*390-t*(70+i*24)*k-camX*1.1,VW+520)-260; softGlow(ctx,RAMP_DRIFT,fx,FLOOR+2+i*9,220,28.6,.14); }
 ctx.restore(); }
