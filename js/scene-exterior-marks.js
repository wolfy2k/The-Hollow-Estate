/* The Hollow Estate · js/scene-exterior-marks.js
   What the game lays about an object of the road: the snow drift over its foot, its floating name, the footprints leading on.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A closed path through pts, smoothed (the corners become curves). */
function sumSmooth(g,pts){ const n=pts.length,m=k=>[(pts[k%n][0]+pts[(k+1)%n][0])/2,(pts[k%n][1]+pts[(k+1)%n][1])/2];
 g.beginPath(); const s=m(n-1); g.moveTo(s[0],s[1]);
 for(let k=0;k<n;k++){ const e=m(k); g.quadraticCurveTo(pts[k][0],pts[k][1],e[0],e[1]); } g.closePath(); }
/** A drift of snow blown over the foot of whatever stands at (x,y), rx to each side, about ry high, thinning out into the road at its
 *  rim (docs/ROOM-ART.md: mound). Baked per size; on the road it lies in deeper dusk than on the summit. */
function extSnowBase(ctx,x,y,rx,ry=15){ const pale=summitOn(),w=rx*2+44,sp=campBake(`drift|${rx}|${ry}|${pale}`,w,ry*2+18,g=>{
 g.translate(w/2,ry*1.35+4); const wide=rx>64,side=extHash(rx*1.7+ry)<.5?1:-1;
 roomPiece(g,'sign',wide?'mound2':'mound',0,ry*.12,side*(rx+15)/(wide?1.25:.62),ry*5.6);
 g.globalCompositeOperation='source-atop'; g.fillStyle=pale?'rgba(96,112,150,.22)':'rgba(44,62,92,.42)'; g.fillRect(-w/2,-ry*3,w,ry*6);
 g.globalCompositeOperation='destination-in'; intFade(g,-w/2,-ry*2-9,w,ry*4+30,0,0,0,ry*.7+5,[[0,'#000'],[.35,'rgba(0,0,0,.9)'],[1,
  'rgba(0,0,0,0)']]);
 intFade(g,-w/2,-ry*2-9,w,ry*4+30,-rx-14,0,rx+14,0,[[0,'rgba(0,0,0,0)'],[.16,'#000'],[.84,'#000'],[1,'rgba(0,0,0,0)']]); },0);
 ctx.drawImage(sp,x-w/2,y-ry*1.35-4,sp.width/CAMP_PX,sp.height/CAMP_PX); }
function extObjectLabel(ctx,t,label,x,y,k,isMs,hover,s,rise=250){
 ctx.save(); ctx.textAlign='center';
 let txt=label;
 if(s&&s.curioChoice){
  const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
  if(hover)txt=hasItem?`${tapVerb()} · ${Tx('Use {n}',{n:PROVISIONS[curio.item].n})}`:`${tapVerb()} · ${Tx('Search Bare-handed')}`;
 }
 let fs=13.5; ctx.font=`700 ${fs}px Cinzel,serif`;
 let tw=ctx.measureText(txt).width;
 if(tw>VW-44){ fs=Math.max(10.5,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`; tw=ctx.measureText(txt).width; }
 const ly=Math.max(L.stageTop+28,y-rise*k);
 // clear of the errand hero's plate and of the signpost's boards at this height (last frame's; they are drawn on top)
 const sign=s?Math.max(-1e9,...s.doors.filter(d=>d.y<ly+9&&d.y+d.h>ly-19).map(d=>d.x+d.w)):-1e9,room=VW-sign-28;
 if(tw>room&&room>60){ fs=Math.max(10.5,fs*room/tw); ctx.font=`700 ${fs}px Cinzel,serif`; tw=ctx.measureText(txt).width; }
 const lx=clamp(Math.max(x,errandPlateRight()+tw/2+9,sign+tw/2+13),tw/2+14,Math.max(tw/2+14,VW-tw/2-14));
 // the plate and its words stand still, only the mark under them bobs
 still(ctx,'obj.label',[txt,fs.toFixed(2),hover,isMs].join('|'),lx-tw/2-11,ly-19,tw+22,28,g=>{ tagPlate(g,lx-tw/2-9,ly-17,tw+18,24,hover);
  g.textAlign='center'; g.font=`700 ${fs}px Cinzel,serif`; g.fillStyle=hover?'#fffdf2':isMs?'#fff4cf':'#ffe9b8'; g.fillText(txt,lx,ly); });
 if(s&&s.objectRect){ // the plate is wider than the object: tapping the label itself must work too
  const r=s.objectRect,x0=Math.min(r.x,lx-tw/2-9),y0=Math.min(r.y,ly-17);
  r.w=Math.max(r.x+r.w,lx+tw/2+9)-x0; r.h=Math.max(r.y+r.h,ly+7)-y0; r.x=x0; r.y=y0; }
 objectMark(ctx,x,ly+22+Math.sin(t*3)*2.5,hover);
 ctx.restore();
}
/** The bobbing "here" mark under an object's name. */
function objectMark(ctx,x,y,hover){
 still(ctx,'obj.mark',String(hover),x-12,y-18,24,24,g=>{ g.textAlign='center';
 g.font='900 16px Cinzel,serif'; g.lineWidth=3; g.strokeStyle='rgba(0,0,0,.8)'; g.strokeText('▼',x,y);
  g.fillStyle=hover?'#fff4c2':'#ffd76a'; g.fillText('▼',x,y); }); }
/** One boot print pressed into the snow, toes pointing right (the way the party walks): a single sole outline (toe, ball,
    narrow waist, rounded heel) seen at a low angle, with tread bars and a shadow offset under it. `sc` scales it. */
function extPrint(ctx,x,y,sc,fill,shadow){
 const sole=(ox,oy,col,tread)=>{ ctx.save(); ctx.translate(x+ox,y+oy); ctx.rotate(-.06); ctx.scale(sc*.66,sc*.56); ctx.fillStyle=col;
  ctx.beginPath(); ctx.moveTo(-10.5,-1.6);
  ctx.bezierCurveTo(-10.5,-3.6,-6.5,-3.8,-5,-3.2); ctx.bezierCurveTo(-3,-2.8,-1.5,-2.6,0,-3.3);   // heel and arch (top edge)
  ctx.bezierCurveTo(2.5,-4.6,8,-4.6,10,-1.8); ctx.bezierCurveTo(11.2,-.2,10.4,2.2,7.8,3.8);       // ball and toe
  ctx.bezierCurveTo(5,4.8,2,4.4,0,3.1); ctx.bezierCurveTo(-1.5,2,-3,2.2,-5,3);                    // inner arch
  ctx.bezierCurveTo(-7,3.8,-10.5,3.2,-10.5,-1.6); ctx.closePath(); ctx.fill();
  if(tread){ ctx.globalAlpha=.55; ctx.strokeStyle=tread; ctx.lineWidth=.9; ctx.beginPath(); // lugs across the forefoot
   for(const lx of [2.6,5.4,8]){ ctx.moveTo(lx,-3.2); ctx.lineTo(lx,3.2); } ctx.stroke(); }
  ctx.restore(); };
 sole(.9,1.5,shadow); sole(0,0,fill,shadow);
}
/** Roadside find: a trail of footprints in the snow leading on down the road into a pool of warm light, with a small
    "Continue road" tag above it. Stores its tap area in `s.onwardRect`; tapping runs `leaveCurio` (as the bottom-bar button). */
function extOnwardMarker(ctx,t,s){
 const k=clamp(L.sprite/272,.52,1.08),half=clamp(VW*.09,60,96),x=Math.min(VW*(PORTRAIT?.86:.935),VW-half-14);
 const gy=(PORTRAIT?EFLOOR+42:FLOOR)+8,hov=!!s.hoverOnward,ex=x+half;
 ctx.save(); ctx.textAlign='center';
 sceneLight(x+half*.3,gy,half*2+30,70*k+30,ctx.globalAlpha*(hov?1:.85)); // a pool of light out of the darkness
 const gl=ctx.createRadialGradient(ex,gy,3,ex,gy,half*1.5);
 gl.addColorStop(0,`rgba(255,200,100,${hov?.34:.24})`); gl.addColorStop(1,'rgba(255,200,100,0)');
 ctx.fillStyle=gl; ctx.beginPath(); ctx.ellipse(x+half*.4,gy,half*1.9,40,0,0,6.283); ctx.fill();
 for(let i=0;i<8;i++){ const f=1-i*.075,px=x-half+i*half*2/7,py=gy+(i%2?-5:5)*f;
  const w=reducedMotion()?.6:Math.max(0,Math.sin(t*3-i*.8)),a=(hov?.5:.32)+.4*w; // a soft wave runs down the trail
  extPrint(ctx,px,py,f*1.25,`rgba(${hov?'255,236,190':'214,230,246'},${a})`,'rgba(8,12,20,.55)'); }
 ctx.font='700 12px Cinzel,serif'; const txt=Tx('Continue road'),tw=ctx.measureText(txt).width,ly=gy-26;
 tagPlate(ctx,x-tw/2-8,ly-14,tw+16,21,hov);
 ctx.fillStyle=hov?'#fffdf2':'rgba(255,233,184,.8)'; ctx.fillText(txt,x,ly);
 const x0=Math.max(0,Math.min(x-half-12,x-tw/2-8)),x1=Math.min(VW,Math.max(ex+14,x+tw/2+8));
 s.onwardRect={x:x0,y:ly-18,w:x1-x0,h:gy+16-(ly-18)};
 ctx.restore();
}
