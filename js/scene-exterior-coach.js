/* The Hollow Estate · js/scene-exterior-coach.js
   Outdoor object snow base, floating nameplates, spoked wheels and overturned estate coach.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A drift of snow blown over the foot of whatever stands at (x,y), rx to each side, about ry high: drawn like the bank along the road,
 *  a crest in ink and a few flat tones of grey (blue and shiny it lay there like ice: owner, 2027-01-01), thinning out into the road at
 *  its sides and front. Baked per size; the summit's own snow is paler. */
function extSnowBase(ctx,x,y,rx,ry=15){ const pale=summitOn(),w=rx*2+44;
 const sp=campBake(`drift|${rx}|${ry}|${pale}`,w,ry*2+18,g=>extSnowArt(g,w,rx,ry,pale),0);
 ctx.drawImage(sp,x-w/2,y-ry*1.35-4,sp.width/CAMP_PX,sp.height/CAMP_PX); }
function extSnowArt(g,w,rx,ry,pale){ g.translate(w/2,ry*1.35+4);
 const sd=rx*1.7+ry,n=11,c=pale?['#eef1f6','#c3cad8','#9aa4b8','#7f8aa1']:['#c3c9cf','#98a0a9','#747d88','#565f6b'];
 const crest=(k,d)=>Array.from({length:n},(_,i)=>{ const u=i/(n-1); // k: how high, d: how far down it begins
  return [-rx-10+u*(rx*2+20),d-ry*k*(.12+1.05*Math.pow(Math.sin(Math.PI*u),.8))*(.68+.5*extHash(sd+i*2.3+d))]; });
 const top=crest(1,2),body=up=>sumSmooth(g,[...up,[rx+16,6],[rx*.5,ry*.5+4],[-rx*.4,ry*.5+5],[-rx-16,6]]);
 body(top); g.fillStyle=c[0]; g.fill(); g.save(); body(top); g.clip();
 body(crest(.62,2.5)); g.fillStyle=c[1]; g.fill(); body(crest(.3,4)); g.fillStyle=c[2]; g.fill(); // its flat shades, one before the other
 g.fillStyle=c[3]; for(let i=0;i<4;i++){ // hollows
  const a=(-.75+i*.45+(extHash(sd+i*5)-.5)*.2)*rx,b=-ry*(.05+.3*extHash(sd+i*9)),l=rx*.1+5;
  g.beginPath(); g.moveTo(a-l,b+1); g.quadraticCurveTo(a,b-2.4,a+l,b+.6); g.quadraticCurveTo(a,b+.6,a-l,b+1); g.fill(); }
 g.restore(); const line=()=>{ g.beginPath(); top.forEach((p,i)=>{ const q=top[i+1]; if(!i)g.moveTo(p[0],p[1]);
  if(q)g.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2); }); };
 g.lineJoin='round'; g.strokeStyle='rgba(6,8,12,.8)'; g.lineWidth=1.5; line(); g.stroke(); // its ink, as thin as the bank's
 g.globalCompositeOperation='destination-in'; intFade(g,-w/2,-ry*2-9,w,ry*4+30,0,0,0,ry*.5+5,[[0,'#000'],[.35,'rgba(0,0,0,.9)'],[1,
  'rgba(0,0,0,0)']]);
 intFade(g,-w/2,-ry*2-9,w,ry*4+30,-rx-14,0,rx+14,0,[[0,'rgba(0,0,0,0)'],[.16,'#000'],[.84,'#000'],[1,'rgba(0,0,0,0)']]); }
function extObjectLabel(ctx,t,label,x,y,k,isMs,hover,s,rise=250){
 ctx.save(); ctx.textAlign='center';
 let txt=label;
 if(s&&s.curioChoice){
  const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
  if(hover)txt=hasItem?`${tapVerb()} · ${Tx('Use {n}',{n:PROVISIONS[curio.item].n})}`:`${tapVerb()} · ${Tx('Search bare-handed')}`;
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
 const gy=EFLOOR+(PORTRAIT?0:8),hov=!!s.hoverOnward,ex=x+half;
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
/* Helper: draw a detailed spoked iron-rimmed gothic carriage wheel. */
function extWheel(ctx,cx,cy,r,spokes=10,rot=0){
 ctx.save(); ctx.translate(cx,cy); ctx.rotate(rot);
 ctx.strokeStyle='#05080f'; ctx.lineWidth=9.2; ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.stroke();
 ctx.strokeStyle='#333b46'; ctx.lineWidth=6.2; ctx.beginPath(); ctx.arc(0,0,r+.4,0,6.283); ctx.stroke();
 ctx.strokeStyle='#54381d'; ctx.lineWidth=4.2; ctx.beginPath(); ctx.arc(0,0,r-1.6,0,6.283); ctx.stroke();
 ctx.strokeStyle='rgba(214,234,252,.38)'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.arc(0,0,r+2.8,-Math.PI*.85,-Math.PI*.15); ctx.stroke();
 ctx.strokeStyle='#080b12'; ctx.lineWidth=3.6;
 for(let i=0;i<spokes;i++){ const a=i*Math.PI*2/spokes;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke(); }
 ctx.strokeStyle='#3d2815'; ctx.lineWidth=2;
 for(let i=0;i<spokes;i++){ const a=i*Math.PI*2/spokes;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke(); }
 ctx.fillStyle='#1f150b'; ctx.strokeStyle='#05080f'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.arc(0,0,r*.25,0,6.283); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#b4904a'; ctx.lineWidth=1.3;
 ctx.beginPath(); ctx.arc(0,0,r*.16,0,6.283); ctx.stroke();
 ctx.restore();
}
/* 1. Overturned Estate Coach: gothic stagecoach pitched into a drift on a shattered front wheel, splintered shafts & spilled trunk.
   Alive: the torn curtain and the free wheel. */
function extPropCoach(ctx,t,x,y){ const ink=inkHas('coach');
 still(ctx,'coach.body','',x-166,y-204,340,230,g=>extCoachBody(g,x,y));
 ctx.save(); ctx.translate(x+10,y-3); ctx.rotate(-.29);
 const cw=extSway(t,.9)*3+extKick(t)*5;
 ctx.fillStyle='rgba(96,24,28,.86)'; ctx.strokeStyle='#05080f'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(7,-100); ctx.lineTo(18,-100); ctx.lineTo(18+cw,-62);
 ctx.lineTo(14+cw*1.3,-68); ctx.lineTo(10+cw,-60); ctx.quadraticCurveTo(9+cw*.5,-80,7,-100);
 ctx.closePath(); ctx.fill(); ctx.stroke();
 const wh=campBake('wheel32',84,84,g=>extWheel(g,42,42,32,12),0); // turned as a whole, spokes and all
 ctx.translate(46,-31); ctx.rotate(extSway(t,1.4)*.6+extSpin(t)); ctx.drawImage(wh,-42,-42,84,84);
 ctx.restore();
 still(ctx,'coach.fore','',x-160,y-90,320,120,g=>{ g.save(); g.translate(x+10,y-3); g.rotate(-.29);
  if(!ink)extBrokenWheel(g,-50,-24,25); g.restore(); extSnowBase(g,x,y,124,19); });
 extSpindrift(ctx,t,x,y,112,5); extPuff(ctx,t,x,y,112);
 extGlints(ctx,t,x,y,[[-98,-24,.2],[42,-142,.6],[-108,-24,.85]]);
}
function extCoachBody(ctx,x,y){ if(inkPut(ctx,'coach',x-166,y-204))return;
 extCoachTrunk(ctx,x-112,y-8);
 ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
 // snapped iron-shod shafts & jagged wood splinters in the snow
 ctx.strokeStyle='#05080f'; ctx.lineWidth=7.2;
 ctx.beginPath(); ctx.moveTo(x-154,y+3); ctx.lineTo(x-76,y-19); ctx.stroke();
 ctx.strokeStyle='#4e341e'; ctx.lineWidth=3.2;
 ctx.beginPath(); ctx.moveTo(x-153,y+2); ctx.lineTo(x-77,y-20); ctx.stroke();
 ctx.fillStyle='#8c643c'; ctx.strokeStyle='#05080f'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.moveTo(x-80,y-19); ctx.lineTo(x-64,y-27); ctx.lineTo(x-70,y-18);
 ctx.lineTo(x-61,y-19); ctx.lineTo(x-75,y-14); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.restore();
 ctx.save(); ctx.translate(x+10,y-3); ctx.rotate(-.29);
 const sp=campCarriageSprite(); ctx.drawImage(sp,-140,-174,sp.width/CAMP_PX,sp.height/CAMP_PX);
 ctx.fillStyle='#070c14'; ctx.strokeStyle='#05080f'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.roundRect(-19,-101,38,27,3); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(182,218,248,.52)'; ctx.lineWidth=1.2; ctx.beginPath();
 for(const [ex,ey] of [[-17,-98],[5,-99],[-12,-76],[16,-80]]){ ctx.moveTo(-5,-87); ctx.lineTo(ex,ey); }
 ctx.stroke();
 // extinguished cracked brass coach lamp
 ctx.fillStyle='#19202a'; ctx.strokeStyle='#05080f'; ctx.lineWidth=1.8;
 ctx.fillRect(-63,-104,11,15); ctx.strokeRect(-63,-104,11,15);
 ctx.fillStyle='rgba(126,152,178,.32)'; ctx.fillRect(-61,-101,7,10);
 ctx.restore();
}
/** A wheel with a smashed arc: iron rim and spokes missing on one side, jagged splinters at the break. */
function extBrokenWheel(ctx,cx,cy,r){
 ctx.save(); ctx.translate(cx,cy); ctx.lineCap='round';
 const a0=Math.PI*.35,a1=Math.PI*1.75;
 ctx.strokeStyle='#05080f'; ctx.lineWidth=9; ctx.beginPath(); ctx.arc(0,0,r,a0,a1); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.4; ctx.beginPath(); ctx.arc(0,0,r-1.2,a0,a1); ctx.stroke();
 ctx.strokeStyle='#080b12'; ctx.lineWidth=3.4;
 for(let i=0;i<8;i++){ const a=i*Math.PI/4; if(a<a0-.1||a>a1+.1)continue;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke(); }
 ctx.strokeStyle='#7a5430'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(.18)*r*.62,Math.sin(.18)*r*.62);
 ctx.moveTo(0,0); ctx.lineTo(Math.cos(5.8)*r*.54,Math.sin(5.8)*r*.54); ctx.stroke();
 ctx.fillStyle='#1f150b'; ctx.strokeStyle='#05080f'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.arc(0,0,r*.24,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}
/** The spilled luggage trunk: heavy inked iron-bound lid, brass corners, wood grain and a cap of snow. */
function extCoachTrunk(ctx,x,y){
 ctx.save(); ctx.translate(x,y); ctx.rotate(.14);
 const tk=ctx.createLinearGradient(-24,-18,24,12); tk.addColorStop(0,'#523720'); tk.addColorStop(1,'#180f08');
 ctx.fillStyle=tk; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.3;
 ctx.beginPath(); ctx.roundRect(-24,-17,48,29,3); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(10,6,3,.55)'; ctx.lineWidth=1;
 for(const gy of [-10,-2,6]){ ctx.beginPath(); ctx.moveTo(-22,gy); ctx.quadraticCurveTo(0,gy+1.5,22,gy-.5); ctx.stroke(); }
 ctx.strokeStyle='#11151c'; ctx.lineWidth=2.8; ctx.beginPath(); ctx.moveTo(-24,-7); ctx.lineTo(24,-7);
 ctx.moveTo(-13,-17); ctx.lineTo(-13,12); ctx.moveTo(13,-17); ctx.lineTo(13,12); ctx.stroke();
 ctx.fillStyle='#9e7e46'; for(const [cx0,cy0] of [[-24,-17],[20,-17],[-24,8],[20,8]])ctx.fillRect(cx0,cy0,4,4);
 ctx.fillStyle='#1a1d24'; ctx.fillRect(-3,-9,6,5);
 ctx.fillStyle='rgba(226,238,252,.88)'; ctx.beginPath(); ctx.moveTo(-25,-16);
 ctx.quadraticCurveTo(-6,-23,25,-17); ctx.quadraticCurveTo(4,-14,-25,-16); ctx.fill();
 ctx.restore();
}
