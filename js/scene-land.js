/* The Hollow Estate · js/scene-land.js
   The trees and clouds of the road and the Summit: one picture, assets/land.webp, made by dev/land_art.py (docs/LAND-ART.md).
   They are kept quiet on purpose: two flat tones, no outline, faint clouds. The heroes are the only thing painted in full.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Where each of them lies on the picture: x, y, width, height. */
const LAND=/** @type {Record<string,number[]>} */({
 fir:[0,0,214,520],snowy1:[218,0,214,520],fir2:[436,0,279,520],snowy2:[719,0,279,520],fir3:[1002,0,213,520],
 fir4:[984,524,245,473],snowy3:[1233,524,245,473],fir5:[1219,0,203,520],snowy4:[0,524,203,520],birch:[207,524,244,520],
 birch2:[455,524,241,520],birch3:[700,524,280,520],cloud:[0,1048,624,155],cloud2:[628,1048,477,150],cloud3:[1109,1048,335,131],
 veil:[0,1207,537,80],veil2:[541,1207,428,77]});
const LAND_FIRS=['fir','fir2','fir3','fir4','fir5','fir2'],LAND_BIRCHES=['birch','birch2','birch3','birch'];
const LAND_SNOWY=['snowy1','snowy2','snowy3','snowy4'];
/** The picture came after something had been painted without it: that is painted again. */
function landCame(){ SUM_TILE.clear(); stillsAgain(); }
const landPic=()=>picOf('assets/land.webp',landCame);
/** First of all that is made ready for the road and the Summit: the picture, for at most six seconds. */
function landAhead(){ let t0=0; aheadJob('land',()=>{ const now=performance.now(); t0=t0||now; return !!landPic()||now-t0>6000||null; }); }
/** One of the trees `names`, u (0..1) says which, h high, its foot at (x,y). */
function landTree(q,names,u,x,y,h,flip=false){ const pic=landPic(); if(!pic)return;
 const [sx,sy,w,sh]=LAND[names[Math.floor(u*names.length)]],W=h*w/sh; q.save(); q.translate(x,y); if(flip)q.scale(-1,1);
 q.imageSmoothingQuality='high'; q.drawImage(pic,sx,sy,w,sh,-W/2,-h,W,h); q.restore(); }
/** The clouds of a clear night: which, height in the sky (0 top, 1 horizon), size, where it starts, how thick. */
const LAND_CLOUDS=/** @type {[string,number,number,number,number][]} */([['veil',.10,1.4,40,.46],['cloud',.20,.89,560,.50],
 ['veil2',.42,1.14,980,.38],['cloud3',.52,.8,150,.36],['veil',.66,.86,760,.32]]);
/** They drift slowly with the wind, a: how thick all of them are. */
function landClouds(ctx,t,camX,horY,a=1){ const pic=landPic(); if(!pic)return; const top=L.stageTop,k=PORTRAIT?.6:1,o=ctx.globalAlpha;
 for(const [n,u,z,x0,al] of LAND_CLOUDS){ const [sx,sy,w,h]=LAND[n],W=w*z*k,far=z*.7;
  const x=extWrap(x0*k-camX*.03*far-(reducedMotion()?0:t*4*far),VW+W+40)-W; if(x>VW)continue;
  ctx.globalAlpha=o*Math.min(1,al*a); ctx.drawImage(pic,sx,sy,w,h,x,top+(horY-top)*u,W,h*z*k); } ctx.globalAlpha=o; }
