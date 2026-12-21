/* The Hollow Estate — Ještěd · js/scene-interior-summit.js
   The Ještěd Summit, drawn with the estate's perspective model (scene-interior.js) but out of doors: the back plane is the night sky
   with the far ranges and a band of snowy crags in front of it, the side planes are crag walls, the floor is a wind-scoured snowfield,
   and a doorway is a trail between two waymark posts (red-white-red), veiled by drifting snow until it is walked.
   Live layer: blowing snow, thicker as the storm of Before the Storm grows. Pieces: scene-interior-summit-decor.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is on the summit. */
function summitOn(){ return intOn()&&place().narr==='summit'; }
/* Palettes: sky = top / middle / horizon, crag = rock colour, snow = snow tint, trees = spruces in the crag band,
   clouds = a sea of cloud below the horizon (the high places). */
Object.assign(INT_PAL,{
 treeline:{sky:['#08111f','#16294a','#50709c'],crag:[70,80,96],snow:[214,226,242],trees:1,ice:0},
 clearing:{sky:['#070e1a','#132442','#46668f'],crag:[66,74,90],snow:[206,220,238],trees:.6,ice:0},
 ridge:{sky:['#060c18','#112141','#42628e'],crag:[74,80,96],snow:[220,230,244],trees:.2,clouds:1,ice:0},
 hut:{sky:['#070d19','#132442','#33507a'],crag:[72,78,92],snow:[214,226,242],trees:.3,ice:0},
 shelter:{sky:['#0a0f1a','#1c2740','#47506a'],crag:[80,78,82],snow:[220,222,232],trees:.5,ice:0},
 bare:{sky:['#060b16','#0f1d38','#29426a'],crag:[62,68,82],snow:[200,212,230],trees:0,ice:0},
 seat:{sky:['#05070f','#141a33','#3a4466'],crag:[58,62,78],snow:[214,222,240],trees:0,clouds:1,ice:0},
 cell:{sky:['#060a14','#111d36','#2c3e62'],crag:[64,68,80],snow:[206,216,232],trees:.3,ice:0},
 peak:{sky:['#040814','#10224a','#4a6c9a'],crag:[70,78,96],snow:[232,240,252],trees:0,clouds:1,ice:0}});
Object.assign(INT_ROOMS,{
 treeline:{wall:['spruce','spruce','crag','spruce'],small:['sapling','pole'],near:['drift','branch','drift'],lit:false},
 clearing:{wall:['crag','deadtree','spruce','crag'],small:['stones','sapling'],near:['rocks','drift','branch'],lit:false},
 ridge:{wall:['wxcross','crag','spruce','crag'],small:['pole','stones'],near:['rocks','drift'],lit:false},
 hut:{wall:['hut','crag','wxcross'],small:['pole','stones'],near:['rocks','drift'],lit:false},
 shelter:{wall:['crag','spruce','crag'],small:['stones','sapling'],near:['drift','branch'],lit:false},
 bare:{wall:['crag','deadtree','crag'],small:['stones','pole'],near:['rocks','rocks','drift'],lit:false},
 seat:{wall:['seat','crag','crag'],small:['stones'],near:['rocks','drift'],lit:false},
 cell:{wall:['cell','crag','spruce'],small:['stones','pole'],near:['rocks','branch'],lit:false},
 peak:{wall:['summitcross','crag','stones'],small:['stones','pole'],near:['drift','rocks'],lit:false}});
/** Which look a clearing of the summit wears. */
function summitLook(r){ if(r.peak)return 'peak'; if(r.type==='boss')return mission().objective==='captive'?'cell':'seat';
 return{entrance:'treeline',curio:'ridge',treasure:'hut',rest:'shelter',empty:'bare'}[r.type]||'clearing'; }

/* ---- the back plane: sky, far ranges, crags ---- */
/** Height of the crag band's top at x (wall px), a jagged line of peaks and saddles. */
function summitCragTop(x,W,H,U,seed){ const f=x/W,n=(k,a)=>Math.sin(f*k+seed*a);
 return H-U*(.34+.14*n(7.3,.37)+.08*n(17.1,.91)+.04*n(41,.13)+.03*Math.abs(n(90,.7))); }
function summitWall(q,W,g,p,seed){ const H=g.J-g.T,U=g.U,hz=H-U*.36;
 intFade(q,0,0,W,H+2,0,0,0,hz,[[0,p.sky[0]],[.55,p.sky[1]],[1,p.sky[2]]]);
 for(let i=0;i<W*H/2600;i++){ const y=extHash(seed+i*5.9)*hz*.92,a=.15+.6*extHash(i*3.3)*(1-y/hz);
  q.fillStyle=`rgba(228,240,255,${a})`; const r=extHash(i*7.7)>.93?1.8:1.1; q.fillRect(extHash(seed*2+i*13.7)*W,y,r,r); }
 summitMoon(q,W,H,U,seed); const m=extMountainCache(Math.max(120,Math.round(U*.55)),0),y=hz-m.far.height*.88;
 for(let x=-(seed*37%400);x<W;x+=m.far.width)q.drawImage(m.far,x,y);
 for(let x=-(seed*53%300);x<W;x+=m.ridge.width)q.drawImage(m.ridge,x,y+m.far.height*.16);
 if(p.clouds)summitClouds(q,W,hz,U,seed);
 summitCrags(q,W,H,U,p,seed);
 intFade(q,0,H-U*.1,W,U*.1+2,0,H-U*.1,0,H,[[0,'rgba(200,216,236,0)'],[1,`rgba(${p.snow.join()},.5)`]]); }
/** The moon with a breath of halo; it stands where the seed puts it. */
function summitMoon(q,W,H,U,seed){ const x=W*(.12+.76*extHash(seed*1.7)),y=U*(.12+.16*extHash(seed*2.3)),r=clamp(U*.045,9,20);
 const h=q.createRadialGradient(x,y,r*.5,x,y,r*8); h.addColorStop(0,'rgba(220,234,255,.5)'); h.addColorStop(.25,'rgba(160,196,240,.16)');
 h.addColorStop(1,'rgba(140,180,230,0)'); q.fillStyle=h; q.fillRect(x-r*8,y-r*8,r*16,r*16);
 q.fillStyle='#eef4ff'; q.beginPath(); q.arc(x,y,r,0,6.283); q.fill();
 q.fillStyle='rgba(150,170,200,.3)'; q.beginPath(); q.arc(x+r*.3,y-r*.2,r*.28,0,6.283); q.arc(x-r*.35,y+r*.3,r*.18,0,6.283); q.fill(); }
/** A sea of cloud lying below the summit, lit by the moon on its tops. */
function summitClouds(q,W,hz,U,seed){ for(let i=0;i<W/38;i++){ const x=extHash(seed+i*4.3)*W,y=hz-U*.02+extHash(i*2.9)*U*.12,
  rx=30+extHash(i*6.1)*70,ry=rx*.32,c=q.createRadialGradient(x,y-ry*.3,2,x,y,rx);
  c.addColorStop(0,'rgba(196,212,234,.34)'); c.addColorStop(.6,'rgba(120,146,184,.2)'); c.addColorStop(1,'rgba(80,104,146,0)');
  q.fillStyle=c; q.beginPath(); q.ellipse(x,y,rx,ry,0,0,6.283); q.fill(); } }
/** The near band of crags along the foot of the sky, snow on every ledge, spruces in the saddles. */
function summitCrags(q,W,H,U,p,seed){ q.save(); q.beginPath(); q.moveTo(0,H+2);
 for(let x=0;x<=W;x+=6)q.lineTo(x,summitCragTop(x,W,H,U,seed)); q.lineTo(W,H+2); q.closePath(); q.clip();
 mineRock(q,0,W,H-U*.62,H+2,p.crag,clamp(U*.06,14,28),seed+7);
 intFade(q,0,H-U*.62,W,U*.62,0,H-U*.62,0,H,[[0,'rgba(150,176,214,.16)'],[.5,'rgba(5,8,14,.2)'],[1,'rgba(5,8,14,.5)']]);
 q.restore(); summitSnowCaps(q,W,H,U,p,seed);
 if(p.trees)for(let i=0;i<W/60*p.trees;i++){ const x=extHash(seed+i*3.1)*W,y=summitCragTop(x,W,H,U,seed)+U*.05;
  summitSpruce(q,x,y,U*(.12+.1*extHash(i*5.3+seed)),seed+i,.75); } }
/** Snow lying along the top of the crag band and on its ledges. */
function summitSnowCaps(q,W,H,U,p,seed){ const sn=`rgb(${p.snow.join()})`; q.fillStyle=sn; q.strokeStyle='rgba(6,9,14,.55)';
 q.lineWidth=1.2;
 q.beginPath(); for(let x=0;x<=W;x+=6){ const y=summitCragTop(x,W,H,U,seed); x?q.lineTo(x,y-1.5):q.moveTo(x,y-1.5); }
 for(let x=W;x>=0;x-=6){ const y=summitCragTop(x,W,H,U,seed)+3+5*Math.abs(Math.sin(x*.07+seed)); q.lineTo(x,y); }
 q.closePath(); q.fill();
 for(let i=0;i<W/22;i++){ const x=extHash(seed*3+i*2.7)*W,y0=summitCragTop(x,W,H,U,seed),y=y0+(H-y0)*(.15+.7*extHash(i*4.1+seed));
  const w=8+extHash(i*6.6)*26; q.beginPath(); q.moveTo(x-w,y); q.quadraticCurveTo(x,y-w*.22,x+w,y+w*.08);
 q.quadraticCurveTo(x,y+w*.12,x-w,y);
  q.fill(); q.stroke(); } }
/** A snow-laden spruce standing on (x,y), h tall; `dark` < 1 sinks it into the night. */
function summitSpruce(q,x,y,h,sd,dark=1){ const w=h*.38,n=6; q.fillStyle=intMix([18,30,32],dark); q.fillRect(x-h*.02,y-h*.12,h*.04,h*.12);
 for(let i=0;i<n;i++){ const f=i/n,yy=y-h*.1-f*h*.86,ww=w*(1-f*.82)*(.9+.2*extHash(sd+i));
  intPoly(q,[[x-ww,yy],[x+ww*.95,yy+ww*.08],[x+ww*.1,yy-h*.2],[x-ww*.2,yy-h*.18]]); q.fillStyle=intMix([22,40,42],dark*(.8+.3*f)); q.fill();
  q.strokeStyle='rgba(4,7,10,.7)'; q.lineWidth=1.1; q.stroke();
  q.fillStyle=`rgba(222,234,248,${.8*dark})`; q.beginPath(); q.moveTo(x-ww*.9,yy-1); q.quadraticCurveTo(x-ww*.2,yy-h*.09,x+ww*.1,yy-h*.17);
  q.quadraticCurveTo(x-ww*.1,yy-h*.06,x-ww*.9,yy-1); q.fill(); } }

/* ---- side planes and floor ---- */
/** A crag wall running into depth: rock below a jagged skyline, snow on the top, darker towards the camera. */
function summitSideArt(g,look,side,S){ const p=INT_PAL[look],W=520,H=g.J-g.T,f=intCanvas(W,H,1.5),q=f.q,sd=side<0?17:29;
 q.save(); q.beginPath(); q.moveTo(0,H+2);
 for(let x=0;x<=W;x+=8)q.lineTo(x,H*(.42+.24*extHash(Math.floor(x/48)+sd)+.06*Math.sin(x*.05+sd)));
 q.lineTo(W,H+2); q.closePath(); q.clip(); mineRock(q,0,W,0,H+2,p.crag,clamp(g.U*.07,16,32),sd);
 intFade(q,0,0,W,H,0,0,0,H*.4,[[0,`rgba(${p.snow.join()},.55)`],[.25,'rgba(200,215,235,.08)'],[1,'rgba(0,0,0,0)']]); q.restore();
 const ext=(side<0?g.xL:VW-g.xR)+VW*.34,d=side<0?g.C-g.xL:g.xR-g.C,s1=1+((d+ext)/d-1)/g.sig;
 const a=intOntoSide(f.c,g,side,1,s1,g.T,g.J,S),c=a.c.getContext('2d'),w=a.c.width; c.globalCompositeOperation='source-atop';
 intFade(c,0,0,w,a.c.height,side<0?w:0,0,side<0?0:w,0,
  [[0,'rgba(3,5,9,.2)'],[.12,'rgba(3,5,9,.1)'],[.6,'rgba(3,5,9,.42)'],[1,'rgba(3,5,9,.8)']]);
 return a; }
/** A wind-scoured snowfield: drifts and ripples in perspective, rocks breaking through, the party's trodden track. */
function summitFloor(g,look,S){ const p=INT_PAL[look],mx=VW*.34,x=-mx,w=VW+mx*2,y=g.J-1,h=VH+64-y,{c,q}=intCanvas(w,h,S),sn=p.snow;
 q.translate(-x,-y); intFade(q,x,y,w,h,0,y,0,y+h,[[0,intMix(sn,.8)],[.4,intMix(sn,.7)],[1,intMix(sn,.46)]]);
 const sM=g.sAt(VH+66);
 for(let i=0;i<120;i++){ const s=1+(sM-1)*Math.pow(extHash(i*3.7),1.4),yy=g.yAt(s),k=(yy-g.Hz)/(g.J-g.Hz),X=x+extHash(i*5.3)*w;
  const b=(30+extHash(i*7.1)*90)*k; q.strokeStyle=`rgba(255,255,255,${.1+.12*extHash(i)})`; q.lineWidth=1.2*k; q.beginPath();
  q.moveTo(X-b,yy); q.quadraticCurveTo(X,yy-3*k,X+b,yy+1); q.stroke(); // wind ripples
  q.strokeStyle='rgba(40,56,84,.16)'; q.beginPath(); q.moveTo(X-b,yy+2*k); q.quadraticCurveTo(X,yy-1*k,X+b,yy+3*k); q.stroke(); }
 for(let i=0;i<16;i++){ const s=1+(sM-1)*Math.pow(extHash(i*9.1+2),1.6),yy=g.yAt(s),k=(yy-g.Hz)/(g.J-g.Hz),X=x+extHash(i*4.4+1)*w;
  const b=(8+extHash(i*2.2)*22)*k; intPoly(q,[[X-b,yy],[X-b*.5,yy-b*.7],[X+b*.5,yy-b*.8],[X+b,yy]]);
  q.fillStyle=intMix(p.crag,.9+.5*extHash(i)); q.fill(); q.strokeStyle='rgba(5,7,11,.6)'; q.lineWidth=1.2; q.stroke();
  q.fillStyle=`rgb(${sn.join()})`; q.beginPath(); q.ellipse(X-b*.1,yy-b*.62,b*.8,b*.3,0,0,6.283); q.fill(); }
 summitTrack(q,g); intTexture(q,x,y,w,h,.35);
 intFade(q,x,y,w,h,0,y,0,y+(FLOOR-g.J)*.5+10,[[0,'rgba(8,14,26,.5)'],[1,'rgba(8,14,26,0)']]);
 intFade(q,x,FLOOR+10,w,VH+64-FLOOR,0,FLOOR+10,0,VH+60,[[0,'rgba(3,4,8,0)'],[1,'rgba(3,4,8,.72)']]);
 return{c,x,y,w,h}; }
/** The trodden track along the party's line: grey slush with boot prints. */
function summitTrack(q,g){ const a=PORTRAIT?g.sAt(FLOOR-22):1+(g.sF-1)*.7,
 b=PORTRAIT?g.sAt(FLOOR+22):1+(g.sF-1)*1.22,ya=g.yAt(a),yb=g.yAt(b);
 intFade(q,-VW*.34,ya,VW*1.68,yb-ya,0,ya,0,yb,[[0,'rgba(90,104,128,0)'],[.3,'rgba(90,104,128,.28)'],[.7,'rgba(70,84,108,.3)'],
  [1,'rgba(90,104,128,0)']]);
 for(let i=0;i<70;i++){ const X=-VW*.34+i*VW*1.68/70+extHash(i)*6,Y=ya+(yb-ya)*(.35+(i%2)*.3);
  q.fillStyle='rgba(30,40,58,.32)'; q.beginPath(); q.ellipse(X,Y,4.5,1.8,0,0,6.283); q.fill(); } }

/* ---- doorways ---- */
/** A trail out of the clearing: a gap in the crags between two waymark posts, the path climbing into the night beyond.
 *  `l` holds the veil of drifting snow that hides a trail not yet walked. */
function summitDoorArt(f,l,x,T,w,h,DF,seed){ const hw=w/2;
 f.save(); intDoorShape(f,x,hw,T,DF); f.clip(); intFade(f,x-hw,T,w,h,0,T,0,DF,[[0,'#081020'],[.55,'#152744'],[1,'#3c5272']]);
 const sl=DF-h*.36; intPoly(f,[[x-hw,DF],[x-hw,sl+h*.06],[x-hw*.3,sl-h*.06],[x+hw*.4,sl],[x+hw,sl-h*.1],[x+hw,DF]]);
 intFade(f,x-hw,sl-h*.1,w,DF-sl+h*.1,0,sl-h*.1,0,DF,[[0,'#4a5e80'],[1,'#90a4c2']]);
 f.strokeStyle='rgba(40,56,84,.5)'; f.lineWidth=Math.max(1.5,hw*.06); f.beginPath(); f.moveTo(x-hw*.1,DF); // the path, zigzagging up
 f.lineTo(x+hw*.3,DF-h*.12); f.lineTo(x-hw*.2,DF-h*.22); f.lineTo(x+hw*.15,sl-h*.02); f.stroke();
 for(const [cx,cy,r] of [[x+hw*.32,DF-h*.13,hw*.07],[x-hw*.22,DF-h*.23,hw*.05]]){
 intPoly(f,[[cx-r,cy],[cx-r*.4,cy-r*1.6],[cx+r*.5,cy-r*1.4],
  [cx+r,cy]]); f.fillStyle='#2a3242'; f.fill(); }
 f.restore(); for(const s of [-1,1])summitWaypost(f,x+s*(hw+3),DF,h*.78,seed+s);
 l.save(); intDoorShape(l,x,hw,T,DF); l.clip(); intFade(l,x-hw,T,w,h,0,T,0,DF,[[0,'rgba(70,88,118,.5)'],[.5,'rgba(110,130,160,.58)'],
  [1,'rgba(150,170,198,.66)']]);
 l.strokeStyle='rgba(255,255,255,.4)'; l.lineWidth=1.4;
 for(let i=0;i<14;i++){ const yy=T+h*extHash(seed*3+i*2.1),xx=x-hw+w*extHash(i*5.7+seed); l.beginPath(); l.moveTo(xx-w*.3,yy+4);
  l.quadraticCurveTo(xx,yy-3,xx+w*.35,yy+2); l.stroke(); }
 intFade(l,x-hw,T,w,h,0,T,0,DF,[[0,'rgba(10,16,28,.36)'],[.4,'rgba(10,16,28,0)'],[1,'rgba(40,56,84,.18)']]); l.restore(); }
/** A waymark post: a weathered stake with a red-white-red band and a cap of snow. */
function summitWaypost(q,x,DF,h,sd){ const w=Math.max(5,h*.07); mineLog(q,x,DF+4,x+(extHash(sd)-.5)*4,DF-h,w,[96,80,62]);
 for(const [o,c] of [[.12,'#b8312f'],[.17,'#e8ecf2'],[.22,'#b8312f']]){ q.fillStyle=String(c);
 q.fillRect(x-w/2,DF-h*(1-Number(o)),w,h*.05); }
 q.fillStyle='#eef4fb'; q.beginPath(); q.ellipse(x,DF-h-1,w*.85,w*.42,0,0,6.283); q.fill(); q.strokeStyle=INT_INK; q.lineWidth=1;
 q.stroke(); }

/* ---- nearest layer and live weather ---- */
/** Spruce boughs and a shoulder of rock nearest the camera, almost black, rimed with snow. */
function summitFrontArt(w,h){ const {c,q}=intCanvas(w,h,1); q.beginPath(); q.moveTo(0,0); q.lineTo(w*.4,0);
 for(let i=0;i<=20;i++){ const f=i/20; q.lineTo(w*(.36+.3*Math.sin(f*9)*Math.sin(f*3.1)+.25*f),h*f); } q.lineTo(0,h); q.closePath();
 q.fillStyle='#04070b'; q.fill();
 for(let i=0;i<9;i++){ const y=h*(.08+i*.07),l=w*(.7+.5*extHash(i*3.7)); q.fillStyle=i%2?'#060b0e':'#081013'; q.beginPath();
  q.moveTo(0,y); q.quadraticCurveTo(l*.6,y-8,l,y+22); q.quadraticCurveTo(l*.5,y+12,0,y+26); q.fill();
  q.fillStyle='rgba(210,224,240,.28)'; q.beginPath(); q.moveTo(0,y); q.quadraticCurveTo(l*.6,y-8,l,y+22);
 q.quadraticCurveTo(l*.6,y-3,0,y+4);
  q.fill(); }
 return c; }
/** Snow blown across the clearing: a few long streaks and flakes, more of both as the storm rises. */
function summitLive(ctx,t,g,P,s,dt){ const st=EXP.storm||0,k=clamp(.35+st*.12,.35,1.6),rm=reducedMotion();
 if(rm)return; const n=Math.round((PORTRAIT?10:18)*k); ctx.save(); ctx.globalCompositeOperation='screen';
 for(let i=0;i<n;i++){ const sp=380+extHash(i*3.1)*420,y=g.top+extHash(i*7.3)*(VH-g.top),x=VW+200-((t*sp+extHash(i*5.9)*VW*2)%(VW*2+400));
  const l=40+extHash(i*2.2)*90*k; ctx.strokeStyle=`rgba(226,236,250,${.06+.08*k})`; ctx.lineWidth=1.1; ctx.beginPath(); ctx.moveTo(x,y);
  ctx.lineTo(x+l,y-l*.06); ctx.stroke(); }
 ctx.restore();
 if(fxRandom()<.45*k*dt*60&&s.particles.length<300&&(s.frameMs||16)<26)s.particles.push({x:VW+FR(0,40),y:FR(g.top,FLOOR+30),
  vx:FR(-260,-140)*k,vy:FR(10,50),life:FR(2,4),max:4,col:'236,244,255',size:FR(.8,2),grav:0,snow:true}); }
