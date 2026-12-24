'use strict';
/* SKETCH 2: the shadow as light would throw it: soft, posed, with the lantern's light on the wall behind it. */
let OMEN=null, OT=0;
{ const q=new URLSearchParams(location.search).get('foes'); if(q)enemyComposition=()=>q.split(','); }
{ const o=statusChips; statusChips=u=>o(u).filter(c=>c[2]!==true); }
const TINT={wind:'255,196,120',hunt:'176,200,232',dread:'186,178,222',drag:'150,205,186'};
const ez=x=>x<=0?0:x>=1?1:x*x*(3-2*x), flick=k=>1+.012*Math.sin(OT*9.1+k)+.009*Math.sin(OT*15.7+k*2)+.012*Math.sin(OT*3.3+k);
const MK={}; for(const n of ['hulk','widow','wolf','arm']){ const i=new Image(); i.src='n-'+n+'.png'; MK[n]=i; }
const cvs=(w,h)=>{ const c=document.createElement('canvas'); c.width=Math.ceil(w); c.height=Math.ceil(h); return c; };
const raw=img=>({c:img,p:0,w:img.naturalWidth,h:img.naturalHeight});
/** the mask with a penumbra: crisp at `near` (0..1 of its height from the top), softer the farther it is thrown */
function soft(img,H,lo,hi,near=1,foot=0){ const k='_s'+[H,lo,hi,near,foot]; if(img[k])return img[k]; const p=40,h=H,w=h*img.naturalWidth/img.naturalHeight,out=cvs(w+p*2,h+p*2),g=out.getContext('2d');
 const lay=(b,a0,a1)=>{ const c=cvs(w+p*2,h+p*2),q=c.getContext('2d'); q.filter=`blur(${b}px)`; q.drawImage(img,p,p,w,h); q.filter='none'; q.globalCompositeOperation='destination-in'; const f=q.createLinearGradient(0,p,0,p+h); f.addColorStop(0,`rgba(0,0,0,${a0})`); f.addColorStop(1,`rgba(0,0,0,${a1})`); q.fillStyle=f; q.fillRect(0,0,c.width,c.height); return c; };
 g.globalCompositeOperation='lighter'; g.drawImage(lay(lo,near?0.12:1,near?1:0.12),0,0); g.drawImage(lay(hi,near?.88:0,near?0:.88),0,0);
 g.globalCompositeOperation='source-in'; g.fillStyle='#040309'; g.fillRect(0,0,out.width,out.height);
 if(foot){ g.globalCompositeOperation='destination-in'; const f=g.createLinearGradient(0,p,0,p+h); f.addColorStop(0,'#000'); f.addColorStop(1-foot,'#000'); f.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=f; g.fillRect(0,0,out.width,out.height); }
 return img[k]={c:out,p,w,h}; }
function pool(ctx,x,y,rx,ry,col,a,mode){ if(a<=0)return; ctx.save(); ctx.globalCompositeOperation=mode; ctx.translate(x,y); ctx.scale(1,ry/rx); const g=ctx.createRadialGradient(0,0,2,0,0,rx);
 g.addColorStop(0,`rgba(${col},${a})`); g.addColorStop(.35,`rgba(${col},${a*.72})`); g.addColorStop(.7,`rgba(${col},${a*.22})`); g.addColorStop(1,`rgba(${col},0)`); ctx.fillStyle=g; ctx.fillRect(-rx,-rx,rx*2,rx*2); ctx.restore(); }
/** light on the wall: it wakes the wall's own texture, then a breath of its colour */
function wallLight(ctx,x,y,rx,ry,col,a){ pool(ctx,x,y,rx,ry,col,.46*a,'color-dodge'); pool(ctx,x,y,rx,ry,col,.17*a,'screen'); }
/** the party's light: the lantern in the front hero's hand */
const lan=()=>{ const u=EXP.combat.heroes[0]; return {x:u.homeX-UH(u)*.16,y:u.homeY-UH(u)*.24}; };
const LAY=cvs(4,4);
/** draw shadows into a layer, let the lantern eat them when they break, lay the layer over the scene */
function layer(ctx,m,alpha,fn){ const cv=ctx.canvas; if(LAY.width!==cv.width||LAY.height!==cv.height){ LAY.width=cv.width; LAY.height=cv.height; } const g=LAY.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.clearRect(0,0,LAY.width,LAY.height); g.setTransform(ctx.getTransform()); fn(g);
 if(m.br>0){ const l=lan(),r=m.br*VW*.62; g.globalCompositeOperation='destination-out'; const f=g.createRadialGradient(l.x,l.y,Math.max(0,r*.55-40),l.x,l.y,r+60); f.addColorStop(0,'#000'); f.addColorStop(.6,'rgba(0,0,0,.75)'); f.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=f; g.fillRect(-400,-400,VW+800,VH+800); }
 ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=alpha*(1-ez((m.br-.55)/.45)); ctx.drawImage(LAY,0,0); ctx.restore(); }
/** a mask standing on x,y (ax = where its feet are across its width), h tall, leaning by sk */
function put(g,S,x,y,h,ax,o={}){ const k=h/S.h; g.save(); g.globalAlpha=o.a==null?1:o.a; g.translate(x,y); g.transform(o.flip?-1:1,0,o.sk||0,1,0,0); g.scale((o.wx||1)*k,k); g.drawImage(S.c,-S.p-S.w*ax,-S.p-S.h); g.restore(); }
/* age: seconds since the light began to sink. dip 1 = darkest; ret = how far the light is back; end: a calm swell of the lantern, the shadow washes out */
function omenNow(){ const C=EXP&&EXP.combat; if(!OMEN||!C)return null; const f=C.enemies[OMEN.foe],age=OT-OMEN.at; if(!f||age<0)return null;
 const b=OMEN.end?OT-OMEN.end:-1; if(b>1.8)return null; const dip=ez(age/.75)*(1-ez((age-.95)/1.8)),ret=ez((age-.95)/2.0),off=b>0?ez(b/1.1):0;
 return {f,v:C.heroes[OMEN.to],C,age,b,dip,ret,on:1-off,sh:(age>.8?1:0)*(1-off),kind:OMEN.kind,br:0}; }
function dimAll(ctx,a){ ctx.save(); ctx.fillStyle=`rgba(2,3,9,${a})`; ctx.fillRect(-300,-300,VW+600,VH+600); ctx.restore(); }
/* quiet light: the lantern's own colour, just enough for the wall to show what stands before it */
const WARM='236,206,166',COOL='178,190,212';
function hush(ctx,x,y,rx,ry,col,a){ pool(ctx,x,y,rx,ry,col,.62*a,'soft-light'); pool(ctx,x,y,rx,ry,col,.165*a,'screen'); }
const breath=k=>1+.0045*Math.sin(OT*.95+k); // the only thing that moves: slower than a breath
const BEHIND={
 wind(ctx,m){ const {f,ret,on,sh}=m,H=UH(f),h=H*2.06*breath(0),x=f.homeX-H*.32; dimAll(ctx,.20*ret*on); hush(ctx,x-H*.1,f.homeY-H*1.15,H*1.7,H*1.3,WARM,ret*on);
  const S=raw(MK.hulk); if(sh)layer(ctx,m,.90*sh,g=>{ put(g,S,x+9,f.homeY+4,h*1.05,.42,{a:.25,sk:.10}); put(g,S,x,f.homeY+4,h,.42,{sk:.15}); });
  for(const i of OMEN.reach){ const u=m.C.heroes[i]; if(u)pool(ctx,u.homeX,u.homeY+4,L.spacing*.72,17,'5,5,10',.62*ret*on,'source-over'); } },
 dread(ctx,m){ const {v,ret,on,sh}=m,vh=UH(v),h=vh*2.09*breath(1); dimAll(ctx,.24*ret*on); hush(ctx,v.homeX,v.homeY-vh*1.4,vh*1.35,vh*1.2,COOL,ret*on);
  const S=raw(MK.widow),x=v.homeX+4; if(sh)layer(ctx,m,.84*sh,g=>{ put(g,S,x+8,v.homeY+2,h*1.04,.489,{a:.25}); put(g,S,x,v.homeY+2,h,.489,{sk:-.07,wx:1.1}); }); },
 hunt(ctx,m){ const {v,age,ret,on,sh}=m,vh=UH(v); dimAll(ctx,.16*ret*on);
  for(let i=0;i<7;i++){ const a=i*2.4,x=v.homeX+L.spacing*(-.6+i*.34),y=v.homeY-vh*(1.15+.45*Math.sin(a*1.7)); pool(ctx,x,y,L.spacing*1.5,vh*.66,COOL,.098*(1-i*.08)*ret*on,'screen'); }
  const S=raw(MK.wolf),h=vh*1.92*breath(2),W=h*S.w/S.h,x=v.homeX-W*.13,y=v.homeY-vh*.18; if(sh)layer(ctx,m,.84*sh,g=>{ put(g,S,x+8,y,h*1.04,0,{a:.22}); put(g,S,x,y,h,0); });
  const o=ez((age-2.3)/.9)*(1-Math.max(0,1-Math.abs(age-4.15)/.13)),ex=x+W*.182,ey=y-h*.716; if(o>0&&on>0){ pool(ctx,ex,ey,17,11,'255,186,104',.36*o*on,'screen'); ctx.save(); ctx.globalAlpha=.85*on; ctx.translate(ex,ey); ctx.rotate(.32); ctx.fillStyle='#f0c27a'; ctx.beginPath(); ctx.ellipse(0,0,3.8,1.7*o,0,0,6.283); ctx.fill(); ctx.restore(); } },
 drag(ctx,m){ const {f,v,age,ret,on,sh}=m,grip=ez((age-2.2)/2.4),x1=v.homeX-98+7*grip,x0=f.homeX+34,W=x0-x1,y=v.homeY+17; dimAll(ctx,.16*ret*on);
  hush(ctx,(x0+x1)/2-W*.12,y+4,W*.74,66,WARM,2.0*ret*on); hush(ctx,x1+96,y+4,215,58,WARM,1.9*ret*on);
  const S=raw(MK.arm),k=W/S.w,H=S.h*k,fl=(138-10*grip)/H; if(sh)layer(ctx,m,.92*sh,g=>{ g.save(); g.translate(x1,y); g.scale(1,fl); g.drawImage(S.c,0,-H*.55,W,H); g.restore(); }); }};
/** over the figures, under the plates: whoever is meant stands in the shadow */
function omenOver(ctx,m){ const {v,ret,on,dip,kind,C}=m; const shade=(u,a)=>{ const h=UH(u); ctx.save(); ctx.translate(u.homeX,0); const q=ctx.createRadialGradient(0,u.homeY-h*.4,h*.1,0,u.homeY-h*.4,h*.55); q.addColorStop(0,`rgba(3,3,9,${a})`); q.addColorStop(1,'rgba(3,3,9,0)'); ctx.fillStyle=q; ctx.fillRect(-h,u.homeY-h*1.05,h*2,h*1.1); ctx.restore(); };
 if(kind==='wind')OMEN.reach.forEach(i=>C.heroes[i]&&shade(C.heroes[i],.30*ret*on)); else if(kind!=='drag')shade(v,.24*ret*on);
 if(dip>0)dimAll(ctx,.28*dip); } // the figures sink with the light, the plates stay readable
/* one small sign per kind, on the plate of whoever is meant */
const SIGN={
 wind(g){ g.beginPath(); g.moveTo(-6.4,-2.2); g.lineTo(-1.2,-7.4); g.lineTo(5.0,-1.2); g.lineTo(-.2,4.0); g.closePath(); g.fill(); g.lineWidth=2.6; g.beginPath(); g.moveTo(2.2,1.4); g.lineTo(7.4,6.6); g.stroke(); },
 hunt(g){ for(const [x,l] of [[-4.6,.86],[0,1],[4.6,.86]]){ g.beginPath(); g.moveTo(x+2.6,-7.4*l); g.quadraticCurveTo(x+2.2,1.2,x-2.6,7.6*l); g.quadraticCurveTo(x-1.4,-.4,x+2.6,-7.4*l); g.fill(); } },
 dread(g){ g.lineWidth=1.9; g.beginPath(); g.moveTo(-8,0); g.quadraticCurveTo(0,-8.6,8,0); g.quadraticCurveTo(0,8.6,-8,0); g.closePath(); g.stroke(); g.beginPath(); g.ellipse(0,0,2.0,3.9,0,0,6.283); g.fill(); },
 drag(g){ g.lineWidth=2.4; g.beginPath(); g.moveTo(2.6,-7.2); g.lineTo(2.6,2.2); g.arc(-1.4,2.2,4,0,2.9); g.stroke(); g.beginPath(); g.moveTo(-8,3.4); g.lineTo(-5.4,-1.8); g.lineTo(-2.7,3.4); g.closePath(); g.fill(); g.beginPath(); g.arc(2.6,-7.2,1.9,0,6.283); g.fill(); }};
function sign(ctx,q,kind,k,pop){ const r=PORTRAIT?12.5:14.5,x=PORTRAIT?q.x:q.x-q.w/2+4,y=PORTRAIT?q.bot-7:q.top+3; ctx.save(); ctx.globalAlpha=k; ctx.translate(x,y); ctx.scale(pop,pop);
 ctx.fillStyle='rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(0,1.5,r+2,0,6.283); ctx.fill(); const g=ctx.createRadialGradient(-r*.3,-r*.4,1,0,0,r); g.addColorStop(0,'#8e2f26'); g.addColorStop(1,'#4a1412'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.fill();
 ctx.lineWidth=1.6; ctx.strokeStyle='#d98a68'; ctx.stroke(); ctx.scale(r/14.5*1.02,r/14.5*1.02); ctx.fillStyle=ctx.strokeStyle='#fbe9cf'; ctx.lineCap=ctx.lineJoin='round'; SIGN[kind](ctx); ctx.restore(); }
{ const base=drawCombat; drawCombat=function(ctx,t,dt){ const m=omenNow(); if(m){ const s=scene();
   if(m.kind==='dread')m.f.alpha=1-.40*(m.age>.8?1:ez(m.age/.8))*m.on;
   BEHIND[m.kind](ctx,m); if(m.dip>0)dimAll(ctx,.72*m.dip); (s._plateQ=s._plateQ||[]).unshift(()=>omenOver(ctx,m)); }
  base(ctx,t,dt);
  if(m){ const who=m.kind==='wind'?OMEN.reach.map(i=>m.C.heroes[i]):[m.v],k=ez((m.age-1.9)/1.2)*m.on*(.72+.28*Math.sin((m.age-1.9)*1.7)); for(const u of who){ const q=u&&u._plate; if(!q)continue;
   ctx.save(); ctx.lineWidth=5; ctx.strokeStyle=`rgba(190,58,44,${.20*k})`; ctx.beginPath(); ctx.roundRect(q.x-q.w/2-2,q.top-2,q.w+4,q.bot-q.top+4,8); ctx.stroke(); ctx.lineWidth=1.8; ctx.strokeStyle=`rgba(222,92,70,${.85*k})`; ctx.beginPath(); ctx.roundRect(q.x-q.w/2-1,q.top-1,q.w+2,q.bot-q.top+2,7); ctx.stroke(); ctx.restore();
   const a=ez((m.age-1.9)/.45)*m.on; if(a>0)sign(ctx,q,m.kind,a,.8+.2*ez((m.age-1.9)/.45)); } } }; }
/* the end: the lantern swells once and settles; nothing flies about */
{ const base=drawEffects; drawEffects=function(ctx,t,dt){ if(OMEN&&OMEN.end&&OT>OMEN.end&&EXP.combat){ const b=OT-OMEN.end,l=lan(),a=ez(b/.5)*(1-ez((b-.5)/1.6)); pool(ctx,l.x,l.y,VW*.46,VH*.60,'255,206,140',.30*a,'screen');
   if(!OMEN.done){ OMEN.done=1; const C=EXP.combat,f=C.enemies[OMEN.foe],v=C.heroes[OMEN.to]||f,p=OMEN.stun?f:v; if(OMEN.stun)f.stun=true; if(OMEN.guard!=null)v.guard={by:C.heroes[OMEN.guard].uid,r:3}; floater(p.homeX,fy(p,46),OMEN.say,'#ffe3a0',27); } }
  base(ctx,t,dt); }; }
