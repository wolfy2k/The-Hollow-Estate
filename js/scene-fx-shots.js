/* The Hollow Estate · js/scene-fx-shots.js
   What flies in a fight: the `look` of a skill (js/data-classes.js, js/data-enemies.js) as a bolt, flask, shard of ice, cry, orb, stone,
   net, thread, spit or cloud, and the wake behind it. The flight itself is flyVolley / flyProjectile (js/combat-effects.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* What a skill's `look` lets fly, drawn pointing right at 0,0 (turned along the flight). t: seconds, p.e: how much of the way it has
   flown, 0..1, p.c: the colour of its element. How each one sounds: SHOT_SND (audio-sfx.js). */
const FXSHOT=/** @type {Record<string,(ctx:CanvasRenderingContext2D,p:any,t:number)=>void>} */({
 bolt(ctx){ ctx.fillStyle='#3a2716'; ctx.fillRect(-26,-1.9,40,3.8); ctx.fillStyle='#8a6238'; ctx.fillRect(-26,-1.9,40,1.5);
  for(const k of [-1,1]){ ctx.fillStyle=k<0?'#d9d2c0':'#8f8878'; ctx.beginPath(); ctx.moveTo(-27,k); ctx.lineTo(-33,k*6);
   ctx.lineTo(-21,k*6); ctx.lineTo(-14,k); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle='#e9eef4'; ctx.beginPath(); ctx.moveTo(12,-2); ctx.lineTo(17,-5); ctx.lineTo(30,0); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#7d8894'; ctx.beginPath(); ctx.moveTo(12,2); ctx.lineTo(17,5); ctx.lineTo(30,0); ctx.closePath(); ctx.fill(); },
 ice(ctx,p,t){ ctx.globalCompositeOperation='lighter'; fxStamp(ctx,'120,200,255',0,0,34,.6); ctx.globalCompositeOperation='source-over';
  ctx.globalAlpha=1;
  for(const [x,y,z,c1,c2] of [[-12,-8,.45,'#cfeeff','#6fb4dc'],[-14,8,.4,'#cfeeff','#5fa2cc'],[0,0,1,'#f4fcff','#7cc0e6']]){ ctx.save();
   ctx.translate(+x,+y); ctx.scale(+z,+z);
   ctx.fillStyle=String(c2); ctx.beginPath(); ctx.moveTo(32,0); ctx.lineTo(2,8); ctx.lineTo(-22,2); ctx.lineTo(-10,0); ctx.closePath();
    ctx.fill();
   ctx.fillStyle=String(c1); ctx.beginPath(); ctx.moveTo(32,0); ctx.lineTo(0,-8); ctx.lineTo(-22,2); ctx.lineTo(-10,0); ctx.closePath();
    ctx.fill(); ctx.restore(); }
  ctx.strokeStyle='rgba(255,255,255,.8)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(30,0); ctx.lineTo(-10,0); ctx.stroke(); void t; },
 flask(ctx,p,t){ const fire=p.el==='fire',c=fire?['#ffcf72','#d8641c','255,150,60']:['#d6ff94','#5f9e2c','140,220,90'];
  ctx.globalCompositeOperation='lighter'; fxStamp(ctx,c[2],0,0,34,.65); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
   ctx.rotate(t*11);
  ctx.fillStyle='rgba(200,225,220,.35)'; ctx.fillRect(-4,-19,8,11); ctx.fillStyle='#7a5530'; ctx.fillRect(-4.5,-23,9,6); // neck, cork
  ctx.beginPath(); ctx.arc(0,0,12,0,6.283); ctx.fillStyle='rgba(190,220,215,.32)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.rotate(-t*11);
  const g=ctx.createLinearGradient(0,-3,0,12); g.addColorStop(0,c[0]); g.addColorStop(1,c[1]); ctx.fillStyle=g;
   ctx.fillRect(-13,-2+Math.sin(t*20)*2,26,16); ctx.restore();
  ctx.strokeStyle='rgba(235,250,245,.75)'; ctx.lineWidth=1.3; ctx.beginPath(); ctx.arc(0,0,11.6,0,6.283); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.9)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,8,3.5,4.5); ctx.stroke(); },
 stone(ctx,p,t){ ctx.rotate(t*8); ctx.scale(1.45,1.45); const P=[[-14,-3],[-8,-12],[4,-13],[13,-5],[12,6],[2,12],[-10,9]];
  const face=(pts,c)=>{ ctx.fillStyle=c; ctx.beginPath(); pts.forEach(([x,y])=>ctx.lineTo(x,y)); ctx.closePath(); ctx.fill(); };
  face(P,'#4c5564'); face([[-14,-3],[-8,-12],[4,-13],[1,-3]],'#8e98a8'); face([[4,-13],[13,-5],[1,-3]],'#6c7686');
  ctx.strokeStyle='#12161f'; ctx.lineWidth=1.8; ctx.lineJoin='round'; ctx.beginPath(); P.forEach(([x,y])=>ctx.lineTo(x,y)); ctx.closePath();
  ctx.stroke(); },
 /** It opens as it flies; the weights run ahead at its rim. */
 net(ctx,p,t){ const r=16+46*Math.min(1,p.e*1.25); ctx.rotate(Math.sin(t*5)*.16); ctx.scale(.62,1);
  for(const [w,c] of [[3.4,'rgba(10,12,16,.75)'],[1.5,'#c9b68c']]){
   ctx.lineWidth=+w; ctx.strokeStyle=String(c); ctx.beginPath();
   for(let i=0;i<8;i++){ const a=i*.7854; ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); }
   for(const k of [.36,.68,1]){ ctx.moveTo(r*k,0); for(let i=1;i<=8;i++){ const a=i*.7854,b=a-.3927;
    ctx.quadraticCurveTo(Math.cos(b)*r*k*.86,Math.sin(b)*r*k*.86,Math.cos(a)*r*k,Math.sin(a)*r*k); } } ctx.stroke(); }
  ctx.fillStyle='#8b94a2'; for(let i=0;i<8;i++){ ctx.beginPath();
   ctx.arc(Math.cos(i*.7854)*r,Math.sin(i*.7854)*r,2.8,0,6.283); ctx.fill(); } },
 /** The end of a thread; the thread itself runs back to the hand (fxProjectiles). */
 thread(ctx,p){ ctx.globalCompositeOperation='lighter'; fxStamp(ctx,p.c,0,0,13,.8); },
 /** Spit, stew, mud: a lump with drops behind it. */
 glob(ctx,p,t){ const [lo,hi]=p.el==='poison'?['#4d7f27','#b9e36c']:p.el==='fire'?['#9c3f14','#ffc06a']:['#4a3a29','#97795a'];
  const w=Math.sin(t*22)*1.6; for(const [x,y,r] of [[-27,3,3],[-19,-4,4.4],[0,0,11]]){ ctx.fillStyle='rgba(8,12,8,.8)'; ctx.beginPath();
   ctx.ellipse(+x,+y,+r*1.25+w*.3+1.6,+r-w*.3+1.6,0,0,6.283); ctx.fill(); ctx.fillStyle=lo; ctx.beginPath();
   ctx.ellipse(+x,+y,+r*1.25+w*.3,+r-w*.3,0,0,6.283); ctx.fill(); }
  ctx.fillStyle=hi; ctx.beginPath(); ctx.ellipse(3,-4,6.4,3.4,-.2,0,6.283); ctx.fill(); },
 /** Spores, firedamp, incense: it swells on the way. */
 cloud(ctx,p,t){ const k=.75+.75*p.e; ctx.rotate(-(p.ang||0));
  for(const [x,y,r] of [[-20,5,20],[14,7,21],[-4,-9,23],[2,4,28]]){ const q=Math.sin(t*3+(+x))*2.5;
   fxStamp(ctx,'24,28,26',+x*k+q,+y*k+4,+r*k*1.08,.5,true); fxStamp(ctx,p.c,+x*k+q,+y*k,+r*k,.8,true); } ctx.globalAlpha=1; },
 wave(ctx,p){ ctx.globalCompositeOperation='lighter'; for(let i=0;i<4;i++){ ctx.strokeStyle=`rgba(${p.c},${.85-i*.2})`;
  ctx.lineWidth=4-i*.8; // a cry or a toll, seen
   ctx.beginPath(); ctx.arc(-26-i*12,0,30-i*3,-.75+i*.08,.75-i*.08); ctx.stroke(); } fxStamp(ctx,p.c,0,0,24,.45); },
 orb(ctx,p,t){ ctx.globalCompositeOperation='lighter'; fxStamp(ctx,p.c,0,0,32,.85); fxStamp(ctx,'255,250,240',0,0,13,1);
  for(let i=0;i<3;i++){ const q=t*9+i*2.09; fxStamp(ctx,p.c,Math.cos(q)*12-6,Math.sin(q)*9,8,.9); } }});
/** Looks that are things, not lights: they neither glow nor light the room, and leave no sparks. */
const SHOT_PLAIN=['bolt','stone','net','thread'];
/** Looks that trail smoke. */ const SHOT_SMOKE=['flask','glob','cloud'];
function fxProjectiles(ctx,s,t,dt){ const K=clamp(L.sprite/262,.6,1.15); s.projectiles=s.projectiles.filter(p=>!p.done);
 for(const p of s.projectiles){ const tr=p.tr||(p.tr=[]); p.c=p.c||(FX_COL[p.el]||p.col||'255,215,106'); if(dt>0)tr.push(p.x,p.y);
  if(tr.length>24)tr.splice(0,2);
  const n=tr.length/2,air=SHOT_PLAIN.includes(p.kind); ctx.save(); ctx.lineCap='butt'; ctx.globalCompositeOperation='lighter';
  if(p.kind==='thread'){ ctx.strokeStyle=`rgba(${p.c},.85)`; ctx.lineWidth=2.2*K; ctx.beginPath(); ctx.moveTo(p.x0,p.y0);
   ctx.quadraticCurveTo((p.x0+p.x)/2,(p.y0+p.y)/2+26*K*(1-p.e),p.x,p.y); ctx.stroke(); }
  else if(p.kind!=='cloud')for(let i=1;i<n;i++){ // the wake thins out behind it (round ends would lie over one another: beads on a string)
   const u=i/n; ctx.strokeStyle=`rgba(${air?'225,232,240':p.c},${u*u*(air?.3:.5)})`; ctx.lineWidth=(air?4:13)*u*K;
   ctx.beginPath(); ctx.moveTo(tr[i*2-2],tr[i*2-1]); ctx.lineTo(tr[i*2],tr[i*2+1]); ctx.stroke(); }
  if(dt>0&&!air&&fxRandom()<.7)s.particles.push({x:p.x,y:p.y,
   k:p.kind==='ice'?'ice':SHOT_SMOKE.includes(p.kind)?p.el==='fire'?'spark':'smoke':'mote',vx:FR(-26,26),vy:FR(-12,34),
   life:.5,max:.5,col:p.c,size:SHOT_SMOKE.includes(p.kind)&&p.el!=='fire'?7:2.6,grav:30,rot:FR(0,6),vr:4});
  ctx.globalCompositeOperation='source-over'; ctx.translate(p.x,p.y); ctx.rotate(p.ang||0); ctx.scale(K,K);
  (FXSHOT[p.kind]||FXSHOT.orb)(ctx,p,t); ctx.restore(); } }
