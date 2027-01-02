/* The Hollow Estate · js/scene-interior-summit-ground.js
   The near half of the summit's landscape: rimed spruces behind the trail (a wood low down, stunted trees higher up,
   bare quartzite scree at the top), the trail itself (trampled snow, wind ripples, scree), waymark poles and cairns,
   snow blowing in front of the party, and the whole picture put together.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
/** What stands on the shoulder behind the trail, over a tile SUM_SHOULDER wide: [x, height 0..1, seed, a snow ghost?], left to right,
 *  in clumps, not a row. */
const SUM_SHOULDER=1300,sumShoulderH=()=>PORTRAIT?150:230,SUM_SPOTS=/** @type {[number,number,number,boolean][][]} */([0,1,2].map(band=>{
 const n=[11,7,5][band],w=SUM_SHOULDER,xs=[]; for(let i=0;i<n;i++){ const c=(i+.5)*w/n+(extHash(i*2.9)-.5)*w/n*.9; xs.push(c);
  if(extHash(i*6.1)<.4)xs.push(c+(extHash(i*7.7)<.5?-1:1)*(24+extHash(i*8.3)*30)); }
 return xs.sort((a,b)=>a-b).map((x,i)=>[x,(.35+.6*extHash(i*4.4))*(1-band*.18),i,band===2||!!band&&i%2===1]); }));
/** The shoulder itself and the spruces buried in rime, which stand stiff; the living ones: sumShoulderTrees. */
function sumShoulderTile(band){
 return sumTile('shoulder'+band,SUM_SHOULDER,sumShoulderH(),function*(q,w,H){
  q.beginPath(); q.moveTo(0,H); for(let x=0;x<=w;x+=20)q.lineTo(x,H-14-8*Math.sin(x/w*6.283*2)-6*extHash(Math.round(x/20)%65));
  q.lineTo(w,H); q.closePath(); q.fillStyle='#7b8aa2'; q.fill();
  for(const [x,hh,i,ghost] of SUM_SPOTS[band])if(ghost){ yield; sumSnowGhost(q,x,H-10,hh*H*.8,i*7); } }); }
/** The living spruces of the shoulder, drawn in every frame: they lean with the wind (treeLean), the harder the higher up. */
function sumShoulderTrees(ctx,t,camX,band){ const H=sumShoulderH(),o=camX*.62,y=FLOOR-pathUp()-SUM_CREST+8;
 for(let k=Math.floor((o-150)/SUM_SHOULDER);k*SUM_SHOULDER-o<VW+150;k++)for(const [x,hh,i,ghost] of SUM_SPOTS[band]){
  const at=k*SUM_SHOULDER+x; if(ghost||at-o<-150||at-o>VW+150)continue;
  landTree(ctx,LAND_SNOWY,extHash(i*9.1),at-o,y,hh*H,extHash(i*14.7)<.5,treeLean(t,at)); } }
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
 for(let i=0;i<4;i++){ const w=r*(1.3-i*.25),hh=r*(.42-i*.04),dx=(extHash(sd+i)-.5)*r*.3;
  sumStone(q,x+dx,yy-hh/2,w,hh/2+1,sd*7+i); sumSnow(q,x+dx-w*.75,x+dx+w*.4,yy-hh*.85,2+hh*.25,sd+i); yy-=hh; } }
/* ---- the whole picture ---- */
/** The landscape behind a clearing (replaces the room's walls and floor). */
function drawSummitLand(ctx,t,dt){ const s=scene(),camX=s.camX||0,horY=extHorY(),[band,next,k]=summitMix(),rm=reducedMotion();
 const w=(band===2?1-k:0)+(next===2?k:0); // the blizzard's white-out
 const white=w?g=>{ g.fillStyle=`rgba(150,160,174,${.1*w})`; g.fillRect(-VW,-240,VW*3,VH+480); }:null;
 const B=bgLayers(ctx,'summit',[stageKey(),camX.toFixed(2),band].join('|'),.28,white,true),my=bgBleed(s).y,
  top=Math.round(horY-sumFarTile(band,horY).height)+4;
 const foot=FLOOR+6,gTop=FLOOR-pathUp()-SUM_CREST,near=(PORTRAIT?Math.min(gTop,EFLOOR-pathUp()-SUM_CREST):gTop)-130;
 B.open('far',-my,foot+my,g=>sumFarStill(g,camX,band,horY),()=>sumFarLive(ctx,rm?0:t,camX,band,horY));
 B.open('land',top,foot-top,g=>sumBackStill(g,camX,band,horY),()=>sumShoulderTrees(ctx,t,camX,band)); B.dark(-my,foot);
 B.layer('near',near,VH+my-near,g=>sumNearStill(g,camX,band));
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
 sumFarStill(g,camX,band,horY); sumFarLive(g,t,camX,band,horY); sumBackStill(g,camX,band,horY); sumShoulderTrees(g,t,camX,band);
 sumNearStill(g,camX,band); ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=k; ctx.drawImage(c,0,0); ctx.restore(); }
/** Behind the trees on the shoulder: rolling ranges, foothills, the wood in the cloud, the shoulder. */
function sumBackStill(ctx,camX,band,horY){ const far=sumFarTile(band,horY); sumScroll(ctx,far,camX,.05,horY-far.height+6);
 const fh=sumFoothillTile(band,horY); sumScroll(ctx,fh,camX,.14,horY+(FLOOR-horY)*.3-fh.height*.4);
 const fo=sumForestTile(band,horY),sh=sumShoulderTile(band),up=pathUp()+SUM_CREST,gTop=FLOOR-up;
 sumScroll(ctx,fo,camX,.28,gTop-fo.height+36);
 if(band){ // cloud on the ridge: from nothing at the top of this layer (its kept picture ends there, a veil would show the cut)
  const y0=horY-far.height+6,a=band===2?.42:.16; intFade(ctx,-VW,y0,VW*3,FLOOR-y0,0,y0,0,FLOOR,
   [[0,'rgba(130,140,158,0)'],[.3,`rgba(130,140,158,${a*.62})`],[1,`rgba(130,140,158,${a})`]]); }
 if(band){ const mi=sumMistTile(band); sumScroll(ctx,mi,camX,.45,gTop-mi.height+8); }
 sumScroll(ctx,sh,camX,.62,gTop-sh.height+16); }
/** Before them: the trail. */
function sumNearStill(ctx,camX,band){ const up=pathUp()+SUM_CREST,gTop=FLOOR-up;
 if(PORTRAIT){ ctx.save(); ctx.beginPath(); ctx.rect(-VW,EFLOOR-up,VW*3,gTop-EFLOOR+up+8); // the trail's upper bend: the foes' row
  ctx.clip(); sumGround(ctx,band,EFLOOR-up,camX+VW*1.3,1); ctx.restore(); } // at walking speed, like the signpost in its snow
 sumGround(ctx,band,gTop,camX,1); sumWaymarks(ctx,camX,gTop+SUM_CREST-1); }
/** The landscape of the bands of these clearings, painted before the party climbs there (scene-ahead.js). */
function summitAhead(ids){
 for(const band of new Set(ids.map(id=>summitBand(id,id===EXP.room?0:1))))aheadProp('summit'+band,g=>{ const horY=extHorY();
 sumFarStill(g,0,band,horY); sumFarLive(g,0,0,band,horY); sumBackStill(g,0,band,horY); sumNearStill(g,0,band);
 if(band)sumFlurryTile(); if(!PORTRAIT&&VH-FLOOR>150)sumFrontTile(band); }); }
/** In front of the heroes: spindrift skimming the ground. */
function drawSummitFront(ctx,t){ const camX=scene().camX||0,[was,next,m]=summitMix(),band=m>.5?next:was;
 if(!PORTRAIT&&VH-FLOOR>150){ const f=sumFrontTile(band); sumScroll(ctx,f,camX,1.3,VH-f.height+34); }
 if(reducedMotion())return; sumFlurry(ctx,t,summitWind(),L.stageTop,1,370);
 const k=1+(EXP.storm||0)*.15; ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<4;i++){ const fx=extWrap(i*390-t*(70+i*24)*k-camX*1.1,VW+520)-260; softGlow(ctx,RAMP_DRIFT,fx,FLOOR+2+i*9,220,28.6,.14); }
 ctx.restore(); }
