/* The Hollow Estate · js/scene-fx-draw.js
   How combat effects look: particles by kind (spark, blood, ice, smoke, mote, dust, snow), blades' slashes, ground rings, impacts by
   element (skillElem) and projectiles with their trails. Glows are small baked sprites added with 'lighter' (no shadowBlur per frame).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A soft round glow of colour 'r,g,b' (64 px, on the sheet); puff: a cloudy one for smoke and poison. */
function fxGlow(col,puff=false){ return sheetPic((puff?'p':'g')+col,64,64,g=>{
 const blob=(x,y,r,a)=>{ const q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`rgba(${col},${a})`);
  q.addColorStop(puff?.5:.28,`rgba(${col},${a*(puff?.5:.34)})`); q.addColorStop(1,`rgba(${col},0)`); g.fillStyle=q;
   g.fillRect(0,0,64,64); };
 if(puff)[[24,30,20],[40,26,19],[34,40,21],[22,42,15],[45,40,14]].forEach(([x,y,r])=>blob(x,y,r,.42)); else blob(32,32,32,1); }); }
function fxStamp(ctx,col,x,y,r,a,puff=false){ if(a<=.01||r<=.2)return; ctx.globalAlpha=Math.min(1,a);
 sheetDraw(ctx,fxGlow(col,puff),x-r,y-r,r*2,r*2); }
/** A soft contact shadow on the ground, round (x,y). */
function fxGroundShade(ctx,x,y,rx,ry,a){ ctx.save(); ctx.translate(x,y); ctx.scale(1,ry/rx);
 const g=ctx.createRadialGradient(0,0,rx*.1,0,0,rx);
 g.addColorStop(0,`rgba(2,5,11,${a})`); g.addColorStop(.5,`rgba(2,5,11,${a*.55})`); g.addColorStop(1,'rgba(2,5,11,0)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,rx,0,6.283); ctx.fill(); ctx.restore(); }
/** What a skill is made of: decides its particles, impact and slash. */
function skillElem(skill){ const n=skill.key||'',fx=skill.fx||{};
 if(/Scream|Night Sweat/.test(n))return 'dread';
 if(/Ice|Shard|Frost|Frozen|Winter|Rime|Whiteout|Heartfreeze|Icicle|Icebound|Avalanche|Drift|Chill/.test(n))return 'ice';
 if(/Incendiary|Pyre|Crown|Cinder|Blind Fire|Brand|Kindling|Lantern|Lamp|Firedamp/.test(n))return 'fire';
 if(fx.blight||fx.blightP||skill.look==='flask'||/Spore|Bile|Acid|Noxious|Mire|Rot|Stew|Tonic/.test(n))return 'poison';
 if(/Bell|Chastise|Radiant|Oath|Chalice|Cross-Staff|Incense|Psalm|Censer/.test(n))return 'holy';
 if(skill.stress||/Stare|Wail|Gaze|Dread|Whisper|Howl|Scream|Dream|Hour|Name|Rules/.test(n))return 'dread';
 return fx.bleed||fx.bleedP?'blood':skill.look==='orb'?'holy':'steel'; }
const FX_COL={ice:'170,225,255',fire:'255,150,60',poison:'140,220,90',holy:'255,226,150',dread:'176,130,240',blood:'200,28,30',
 steel:'255,214,150'};
/** The blow lands: a short flash at the wound and what flies out of it. dir: 1 = struck from the left. */
function fxImpact(t,skill,dir,big){ const s=scene(),el=skillElem(skill),x=t.x,y=cy(t),few=(s.frameMs||16)>30?.5:1;
 (s.impacts=s.impacts||[]).push({x,y,t:0,el,big,dir,rot:FR(-.5,.5)});
 fxAura(el,t,dir,big?1.15:1);
 const put=(n,k,o)=>{ for(let i=0;i<n*few;i++){ const a=dir*FR(-.2,.9)-1.1*fxRandom(),v=FR(.3,1)*(o.v||220)*(big?1.3:1),L1=FR(.5,
  1)*(o.life||.6);
  s.particles.push({k,x:x+FR(-8,8),y:y+FR(-14,14),vx:dir*Math.cos(a)*v*(o.back&&fxRandom()<.3?-1:1),vy:Math.sin(a)*v,life:L1,max:o.life||.6,
   col:o.col,size:FR(.6,1.4)*o.size,grav:o.grav,rot:FR(0,6.28),vr:FR(-9,9)}); } };
 const flesh=!(t.side==='enemy'&&
  /^(doll|ghoul|widow|shade|bride|marionette|dancer|revenant|knight|spinner|mold|footman|steward|krakonos)$/.test(t.key||''));
 if(el==='ice'){ put(big?22:14,'ice',{col:'205,238,255',size:4.4,v:260,grav:420,life:.75});
  put(5,'smoke',{col:'190,225,245',size:15,v:50,grav:-12,life:.8}); }
 else if(el==='fire'){ put(big?30:20,'spark',{col:'255,176,80',size:2.4,v:300,grav:160,life:.7});
  put(6,'smoke',{col:'70,56,50',size:17,v:60,grav:-60,life:1.1}); }
 else if(el==='poison'){ put(big?18:12,'blood',{col:'124,206,72',size:2.8,v:210,grav:520,life:.7});
  put(8,'smoke',{col:'116,176,70',size:19,v:46,grav:-22,life:1.3}); }
 else if(el==='holy'){ put(big?24:16,'spark',{col:'255,232,170',size:2,v:240,grav:40,life:.7,back:1});
  put(10,'mote',{col:'255,226,150',size:4,v:60,grav:-50,life:1}); }
 else if(el==='dread'){ put(big?12:8,'smoke',{col:'92,62,140',size:19,v:70,grav:-30,life:1.1,back:1});
  put(12,'mote',{col:'186,140,255',size:3.6,v:130,grav:-20,life:.8,back:1}); }
 else put(big?18:10,'spark',{col:'255,226,176',size:1.9,v:340,grav:300,life:.45});
 if(flesh&&el==='steel')fxStain('blood',x+dir*UH(t)*.1,t.y+12,UH(t)*(big?.26:.18));
 if(flesh&&(el==='blood'||el==='steel'))put(el==='blood'?big?26:18:big?16:8,'blood',{col:'158,16,20',size:3,v:250,grav:640,life:.75});
 else if(!flesh&&(el==='blood'||el==='steel'))put(big?14:8,'dust',{col:'176,186,196',size:3,v:170,grav:260,life:.6}); }

/** The moment a special pays off, on top of the plain impact. stun: the frozen foe shatters; mark: the mark closes on it; low: two reaping
    cuts; bleed: the wound opens; drain: life streams from `t` to `to`; pay: `t` burns with its own blood. */
function fxMoment(kind,t,to,col){ const s=scene(),x=t.x,y=cy(t),h=UH(t),n=(s.frameMs||16)>30?.5:1,
  K=clamp(L.sprite/262,.5,1.15),dir=t.side==='enemy'?1:-1;
 const put=(k,num,o)=>{ for(let i=0;i<num*n;i++){ const a=FR(0,6.283),v=FR(.3,1)*o.v*K,l=FR(.6,1)*o.life;
  s.particles.push({k,x:x+FR(-1,1)*h*.16,y:y+FR(-1,1)*h*.34,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.up||0)*K,life:l,max:o.life,col:o.col,
   size:FR(.6,1.4)*o.size*K,grav:o.grav,rot:FR(0,6.28),vr:FR(-9,9)}); } };
 const add=()=>(s.moments=s.moments||[]).push({kind,t:0,x,y,h,to:to||null,col:col||'255,158,207'});
 if(kind==='stun'){ put('ice',34,{col:'205,238,255',size:7,v:360,up:90,grav:620,life:1.05});
  put('ice',16,{col:'205,238,255',size:17,v:250,up:130,grav:680,life:1.2}); groundRing(t,'170,225,255'); }
 else if(kind==='low'){ for(const [d,at] of [[1,-.3],[-1,-.75]])(s.slashes=s.slashes||[]).push({x:x-d*20,y,t:at,dir:d*dir,col:'255,54,44'});
  put('smoke',12,{col:'52,30,40',size:20,v:70,grav:-40,life:1.1}); }
 else if(kind==='bleed')put('blood',34,{col:'176,20,24',size:3.6,v:300,up:60,grav:640,life:.85});
 else if(kind==='pay'){ put('spark',46,{col:'255,150,60',size:3,v:90,up:210,grav:-120,life:.8}); add();
  put('smoke',8,{col:'70,40,34',size:20,v:40,up:60,grav:-70,life:1.1}); groundRing(t,'255,130,50'); }
 if(kind==='mark'||kind==='drain')add(); }
/** The moments that are drawn: a mark closing on its foe, flames climbing who pays with blood, life drifting to who takes it. */
function fxMoments(ctx,s,dt){ for(const m of s.moments||[]){ m.t+=dt*(m.kind==='mark'?2.4:m.kind==='pay'?1.15:1.4); if(m.t>=1)continue;
  ctx.save(); ctx.globalCompositeOperation='lighter';
  if(m.kind==='mark'){ const e=1-Math.pow(1-Math.min(1,m.t*1.7),3),r=m.h*(.42-.27*e),a=1-Math.pow(m.t,4); ctx.translate(m.x,m.y);
   ctx.rotate((1-e)*1.1); ctx.strokeStyle=`rgba(${m.col},${a})`; ctx.lineWidth=3.4;
   ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.stroke(); ctx.beginPath();
   for(let i=0;i<4;i++){ const q=i*1.5708,c=Math.cos(q),n=Math.sin(q); ctx.moveTo(c*r*.62,n*r*.62); ctx.lineTo(c*r*1.42,n*r*1.42); }
   ctx.stroke(); fxStamp(ctx,m.col,0,0,r*1.7,a*.35); }
  else if(m.kind==='pay')for(let i=0;i<26;i++){ const u=(m.t*2.2+i*.137)%1,a=Math.sin(u*Math.PI)*Math.min(1,(1-m.t)*2.5); // flames
   const x=m.x+Math.sin(i*2.7)*m.h*.17*(1-u*.55),y=m.y+m.h*(.46-.95*u)+Math.cos(i*1.9)*9,r=m.h*(.16-.08*u);
   ctx.save(); ctx.translate(x,y); ctx.scale(.62,1.35); fxStamp(ctx,u<.45?'255,170,60':'255,84,30',0,0,r,a);
   fxStamp(ctx,'255,236,170',0,r*.25,r*.4,a*(1-u)*.8); ctx.restore(); }
  else for(let i=0;i<20;i++){ const u=clamp(m.t*1.7-i*.034,0,1); if(u<=0||u>=1)continue; const x1=m.to.x,y1=cy(m.to),w=Math.sin(i*2.4);
   const e=u*u*(3-2*u),x=m.x+(x1-m.x)*e,y=m.y+(y1-m.y)*e-Math.sin(e*Math.PI)*m.h*(.5+.2*w)+w*9;
   fxStamp(ctx,m.col,x,y,24-8*u,.95); fxStamp(ctx,'255,240,230',x,y,6,.85); }
  ctx.restore(); }
 s.moments=(s.moments||[]).filter(m=>m.t<1); }

/* One particle of its kind; ctx is in source-over, globalAlpha is reset by the caller. */
const FXP=/** @type {Record<string,(ctx:CanvasRenderingContext2D,p:any,a:number)=>void>} */({
 spark(ctx,p,a){ const L1=.035,ang=Math.atan2(p.vy,p.vx),len=Math.hypot(p.vx,p.vy)*L1; // a streak along its flight, hot at the tip
  ctx.globalCompositeOperation='lighter'; fxStamp(ctx,p.col,p.x,p.y,p.size*3.2,a*.5); ctx.globalAlpha=a;
  fxDash(ctx,p.col,p.x-Math.cos(ang)*len/2,p.y-Math.sin(ang)*len/2,ang,len/2+p.size*.3,p.size*.45*(.4+.6*a)); },
 blood(ctx,p,a){ const v=Math.hypot(p.vx,p.vy)||1,l=p.size*(1+v*.0045); // a drop, long while it is fast
  ctx.globalAlpha=Math.min(1,a*1.8); fxDash(ctx,p.col,p.x,p.y,Math.atan2(p.vy,p.vx),l,p.size*(.45+.35*a));
  ctx.globalAlpha*=.45; fxDot(ctx,'255,255,255',p.x-p.size*.2,p.y-p.size*.3,p.size*.22); },
 ice(ctx,p,a){ const z=p.size; ctx.globalAlpha=Math.min(1,a*1.6); ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot); ctx.scale(z,z);
  sheetDraw(ctx,sheetPic('splinter',90,36,g=>{ g.scale(30,30); g.translate(1.2,.6); // two facets
   g.fillStyle='rgb(120,176,214)'; intPoly(g,[[1.7,0],[0,.55],[-1.1,0]]); g.fill();
   g.fillStyle='rgb(232,248,255)'; intPoly(g,[[1.7,0],[0,-.55],[-1.1,0]]); g.fill(); }),-1.2,-.6,3,1.2); ctx.restore(); },
 smoke(ctx,p,a){ const age=1-p.life/p.max; fxStamp(ctx,p.col,p.x,p.y,p.size*(.7+age*1.5),a*.62*Math.min(1,age*8),true); },
 mote(ctx,p,a){ ctx.globalCompositeOperation='lighter'; fxStamp(ctx,p.col,p.x,p.y,p.size*2.6,a*.8);
  ctx.globalAlpha=a*.9; fxDot(ctx,'255,250,236',p.x,p.y,p.size*.3); },
 dust(ctx,p,a){ fxStamp(ctx,p.col,p.x,p.y,p.size*2,a*.8,true); },
 snow(ctx,p,a){ if(p.size>1.9){ fxStamp(ctx,p.col,p.x,p.y,p.size*2.1,a*.85); return; } // near flakes are out of focus
  ctx.globalAlpha=a*.8; fxDot(ctx,p.col,p.x,p.y,p.size*.8); }});
/** A crisp round dot of colour 'r,g,b' and radius r, as strong as globalAlpha: a flake, an ember. A storm is hundreds of them, and
 *  copies of one small picture go to the GPU together, shapes one by one. */
function fxDot(ctx,col,x,y,r){
 const p=sheetPic('.'+col,8,8,g=>{ g.fillStyle=`rgb(${col})`; g.beginPath(); g.arc(4,4,3,0,6.283); g.fill(); });
 r*=4/3; sheetDraw(ctx,p,x-r,y-r,r*2,r*2); } // the dot fills 3/4 of its picture
/** A round-ended drop of colour 'r,g,b' around x,y, turned by ang, hw long and hh thick to each side: a spark's streak, blood. */
function fxDash(ctx,col,x,y,ang,hw,hh){ const p=sheetPic('o'+col,32,32,g=>{ g.fillStyle=`rgb(${col})`; g.beginPath();
  g.arc(16,16,15,0,6.283); g.fill(); }); ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
 sheetDraw(ctx,p,-hw*16/15,-hh*16/15,hw*32/15,hh*32/15); ctx.restore(); }
function fxParticles(ctx,s,t,dt){ s.particles=s.particles.filter(p=>p.life>0); ctx.save(); ctx.lineCap='round';
 for(const p of s.particles){ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=(p.grav||0)*dt; if(p.vr)p.rot+=p.vr*dt;
  if(p.snow)p.x+=Math.sin(t*1.8+p.max*7)*22*dt;
  if(p.k==='smoke'||p.k==='dust'){ p.vx*=1-2.4*dt; p.vy*=1-2*dt; }
  const a=clamp(p.life/p.max,0,1); if(a<=0)continue; ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  FXP[p.k||(p.snow?'snow':'spark')](ctx,p,a); }
 ctx.restore(); if(s.particles.length>520)s.particles.splice(0,s.particles.length-520); }

/** A blade's path: a crescent that thins to a point behind it, a white edge and a coloured wake. */
function fxSlashes(ctx,s,dt){ const K=clamp(L.sprite/262,.55,1.15);
 for(const sl of s.slashes||[]){ sl.t+=dt*3.4; if(sl.t<0||sl.t>=1)continue; const e=1-Math.pow(1-sl.t,2.4),a=1-Math.pow(sl.t,2.2);
  const a1=-1.75+e*3,len=1.7*(1-sl.t*.45),col=sl.col||'255,214,150';
  ctx.save(); ctx.translate(sl.x-sl.dir*30*K,sl.y); ctx.scale(sl.dir*K,K); // the edge passes through the body, not behind it
  ctx.rotate(-.12); ctx.scale(1,1.12); ctx.globalCompositeOperation='lighter';
  const moon=(r,w,c,al,tail)=>{ const N=14,l=Math.min(len*tail,a1+1.75); // it grows out of its start, never back past it
   ctx.globalAlpha=al*a; ctx.fillStyle=c; ctx.beginPath();
   // outer edge out, inner edge back, both ends sharp
   for(let i=0;i<=N;i++){ const q=a1-l*(1-i/N); ctx.lineTo(Math.cos(q)*r,Math.sin(q)*r); }
   for(let i=N;i>=0;i--){ const u=i/N,q=a1-l*(1-u),k=r-w*Math.sin(Math.min(1,u*1.15)*Math.PI*.86);
    ctx.lineTo(Math.cos(q)*k,Math.sin(q)*k); }
   ctx.closePath(); ctx.fill(); };
  moon(98,46,`rgba(${col},.22)`,1,1.15); moon(94,26,`rgba(${col},.55)`,1,1); moon(92,9,'rgba(255,252,240,.95)',1,.82);
  const tx=Math.cos(a1)*88,ty=Math.sin(a1)*88; fxStamp(ctx,col,tx,ty,26,a*.8); ctx.restore(); }
 s.slashes=(s.slashes||[]).filter(sl=>sl.t<1); }
/** Start a wave of light on the ground at `u`'s feet: it grows into exactly the ring that marks whose turn it is (ringSize). */
function groundRing(u,col){ const s=scene(),h=UH(u),im=IMG[u.img],w=im&&im.naturalWidth?h*im.naturalWidth/im.naturalHeight:h*.6;
 (s.rings=s.rings||[]).push({x:u.x,y:u.y+5,t:0,col,...ringSize(w,h)}); }
/** The ground waves: a thin bright line, a faint glow inside it, and light standing up from it while it is young. */
function fxRings(ctx,s,dt){ for(const r of s.rings||[]){ r.t+=dt*1.7; if(r.t>=1)continue;
  const e=.35+.65*(1-Math.pow(1-r.t,3)),rx=r.rx*e,ry=r.ry*e,a=Math.pow(1-r.t,1.2),T=6.283;
  ctx.save(); ctx.translate(r.x,r.y); ctx.globalCompositeOperation='lighter';
  if(!PORTRAIT){ const h=L.sprite*.26*(1-r.t),g=ctx.createLinearGradient(0,-h,0,0); g.addColorStop(0,`rgba(${r.col},0)`);
   g.addColorStop(1,`rgba(${r.col},${.2*a})`);
   ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI); ctx.lineTo(-rx*.94,-h);
   ctx.ellipse(0,-h,rx*.94,ry*.8,0,Math.PI,0,true); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle=`rgba(${r.col},${.07*a})`; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,T); ctx.fill();
  ctx.strokeStyle=`rgba(${r.col},${.3*a})`; ctx.lineWidth=7; ctx.stroke();
  ctx.strokeStyle=`rgba(${r.col},${.95*a})`; ctx.lineWidth=3; ctx.stroke(); ctx.restore(); }
 s.rings=(s.rings||[]).filter(r=>r.t<1); }
/** The flash of a landed blow: a hot core and thin tapered rays, wider along the blow. */
function fxImpacts(ctx,s,dt){ const K=clamp(L.sprite/262,.55,1.15);
 for(const m of s.impacts||[]){ m.t+=dt*4.2; if(m.t>=1)continue; const a=Math.pow(1-m.t,1.6),col=FX_COL[m.el],z=(m.big?1.45:1)*K,
  e=1-Math.pow(1-m.t,3);
  ctx.save(); ctx.translate(m.x,m.y); ctx.globalCompositeOperation='lighter';
  fxStamp(ctx,m.el==='blood'?'255,120,90':col,0,0,(46+50*e)*z,a*.75); fxStamp(ctx,'255,250,236',0,0,24*z,a);
  ctx.globalAlpha=a; ctx.rotate(m.rot); ctx.fillStyle=`rgba(${m.el==='blood'?'255,190,160':col},.9)`;
  // rays belong to a blade; an element has its own way (fxAura)
  if(m.el==='steel'||m.el==='blood'||m.big)for(let i=0;i<8;i++){ const q=i*.785,l=(i%2?34:70)*(.5+.6*e)*z,w=(i%2?2.4:3.6)*z*(1-m.t*.6);
   ctx.save(); ctx.rotate(q);
   ctx.beginPath(); ctx.moveTo(6*z,-w); ctx.lineTo(l,0); ctx.lineTo(6*z,w); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.restore(); }
 s.impacts=(s.impacts||[]).filter(m=>m.t<1); }

/* Projectiles, drawn pointing right at 0,0 (rotated along the flight). t: seconds. */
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
 wave(ctx,p){ ctx.globalCompositeOperation='lighter'; for(let i=0;i<4;i++){ ctx.strokeStyle=`rgba(${p.c},${.85-i*.2})`;
  ctx.lineWidth=4-i*.8; // a cry or a toll, seen
   ctx.beginPath(); ctx.arc(-26-i*12,0,30-i*3,-.75+i*.08,.75-i*.08); ctx.stroke(); } fxStamp(ctx,p.c,0,0,24,.45); },
 orb(ctx,p,t){ ctx.globalCompositeOperation='lighter'; fxStamp(ctx,p.c,0,0,32,.85); fxStamp(ctx,'255,250,240',0,0,13,1);
  for(let i=0;i<3;i++){ const q=t*9+i*2.09; fxStamp(ctx,p.c,Math.cos(q)*12-6,Math.sin(q)*9,8,.9); } }});
function fxProjectiles(ctx,s,t,dt){ const K=clamp(L.sprite/262,.6,1.15); s.projectiles=s.projectiles.filter(p=>!p.done);
 for(const p of s.projectiles){ const tr=p.tr||(p.tr=[]); p.c=p.c||(FX_COL[p.el]||p.col||'255,215,106'); if(dt>0)tr.push(p.x,p.y);
  if(tr.length>24)tr.splice(0,2);
  const n=tr.length/2,air=p.kind==='bolt'; ctx.save(); ctx.lineCap='round'; ctx.globalCompositeOperation='lighter';
   // the wake thins out behind it
  for(let i=1;i<n;i++){ const u=i/n; ctx.strokeStyle=`rgba(${air?'225,232,240':p.c},${u*u*(air?.3:.5)})`; ctx.lineWidth=(air?4:13)*u*K;
   ctx.beginPath(); ctx.moveTo(tr[i*2-2],tr[i*2-1]); ctx.lineTo(tr[i*2],tr[i*2+1]); ctx.stroke(); }
  if(dt>0&&!air&&fxRandom()<.7)s.particles.push({k:p.kind==='ice'?'ice':p.kind==='flask'?p.el==='fire'?'spark':'smoke':'mote',x:p.x,
   y:p.y,vx:FR(-26,26),vy:FR(-12,34),
   life:.5,max:.5,col:p.c,size:p.kind==='flask'&&p.el!=='fire'?7:2.6,grav:30,rot:FR(0,6),vr:4});
  ctx.globalCompositeOperation='source-over'; ctx.translate(p.x,p.y); ctx.rotate(p.ang||0); ctx.scale(K,K);
  (FXSHOT[p.kind]||FXSHOT.orb)(ctx,p,t); ctx.restore(); } }
