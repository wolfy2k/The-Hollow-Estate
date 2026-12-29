/* The Hollow Estate · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: rimed spruces behind the trail (a wood low down, stunted trees higher up,
   bare quartzite scree at the top), the trail itself (trampled snow, wind ripples, scree), waymark poles and cairns,
   snow blowing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A tree of the ridge: low down a spruce under rime, in the storm at the top a snow ghost, in the cloud between the two either. */
function sumTree(q,x,y,h,band,i){ const ghost=band&&(band===2||i%2),n=ghost?SNOW_GHOSTS:RIMED;
 paintTree(q,'rime',treeOf(n,extHash(i*5.7+2)),x,y,ghost?h*.86:h,i); }
/** The shoulder behind the trail: its spruces in clumps, higher up among scree. */
function sumShoulderTile(band){ const h=PORTRAIT?150:230;
 return sumTile('shoulder'+band,1300,h,function*(q,w,H){ const n=[13,9,6][band];
  q.beginPath(); q.moveTo(0,H); for(let x=0;x<=w;x+=20)q.lineTo(x,H-14-8*Math.sin(x/w*6.283*2)-6*extHash(Math.round(x/20)%65));
  q.lineTo(w,H); q.closePath(); q.fillStyle='#7b8aa2'; q.fill();
  const xs=[]; for(let i=0;i<n;i++){ const c=(i+.5)*w/n+(extHash(i*2.9)-.5)*w/n*.9; xs.push([c,0]); // in clumps, not a row
   if(extHash(i*6.1)<.6)xs.push([c+(extHash(i*7.7)<.5?-1:1)*(26+extHash(i*8.3)*34),0]);
   if(band&&extHash(i*9.7)<.5)xs.push([c+60,1]); }
  xs.sort((a,b)=>a[0]-b[0]); for(const [i,[x,stone]] of xs.entries()){ if(i%2)yield;
   for(const o of [-w,0,w]){ if(x+o<-90||x+o>w+90)continue; // one that stands on the seam shows on both sides of it
    if(stone)roomPiece(q,'rime',['scree','scree2','scree3'][i%3],x+o,H-6,(26+extHash(i*2.3)*22)*(i%2?-1:1));
    else sumTree(q,x+o,H-9,H*(.34+.48*extHash(i*4.4))*(1-band*.12),band,i); } }
  const c=['30,40,66','58,70,96','112,124,144'][band]; q.globalCompositeOperation='source-atop'; // the night between them and the party
  intFade(q,0,0,w,H,0,0,0,H,[[0,`rgba(${c},.34)`],[.6,`rgba(${c},.46)`],[1,`rgba(${c},.24)`]]); },1.5); }
/** Waymark poles and cairns along the trail, behind the party (world positions: they pass at walking speed). */
function sumWaymarks(ctx,camX,y){ const step=420;
 for(let i=Math.floor((camX-80)/step);i<=Math.ceil((camX+VW+80)/step);i++){ const x=i*step+extHash(i*1.9)*90-camX;
  if(extHash(i*4.7)<.3){ roomPiece(ctx,'summit','cairn2',x,y+2,(24+extHash(i)*9)*(extHash(i*7)<.5?-1:1)); continue; }
  ctx.save(); ctx.translate(x,y+3); ctx.rotate((extHash(i*3.3)-.5)*.09);
  roomPiece(ctx,'summit','waymark',0,0,(84+extHash(i*2.1)*20)*(extHash(i*9)<.5?-1:1)); ctx.restore(); } }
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
