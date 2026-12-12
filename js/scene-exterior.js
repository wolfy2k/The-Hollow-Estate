/* The Hollow Estate — Ještěd · js/scene-exterior.js
   Hybrid 2.5D exterior renderer ("The Ještěd Road"): painted Ještěd
   sky/ridge horizon + rotating tower beacon, oblique 3/4 1/z road,
   baked gothic snow-pine sprites, depth mist, and foreground parallax.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _extBgCache=null,_extBgKey='',_extTip={x:0,y:0},_extPines=null,_extBough=null;
function extHash(n){ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function extHorizonY(){
 return PORTRAIT?L.stageTop+(EFLOOR-L.stageTop)*.62
  :L.stageTop+(FLOOR-L.stageTop)*(SHORT?.42:.45);
}
function extVP(s){
 const horY=extHorizonY();
 const base=EXP&&EXP.combat?(PORTRAIT?.52:.54):(PORTRAIT?.56:.64);
 const curve=EXP&&EXP.combat?0:(s.extCurve||0);
 return {x:VW*base+curve*VW*.13,y:horY,baseX:PORTRAIT?VW*.50:(EXP&&EXP.combat?VW*.50:VW*.41),curve};
}
/* Project depth z (0.35 near .. 14 far) and lateral road units onto screen. */
function extProj(z,lat,vp){
 const p=1/(z+.52),pN=1/.87,pF=1/14.52;
 const u=clamp((p-pF)/(pN-pF),0,1.25);
 const y=vp.y+u*(VH+28-vp.y);
 const cx=vp.x+(vp.baseX-vp.x)*Math.pow(Math.max(0,u),.85)+vp.curve*(1-u)*(1-u)*VW*.22;
 const halfW=(PORTRAIT?VW*.43:VW*.30)*(.04+.96*u);
 return {x:cx+lat*halfW,y,cx,halfW,u,sc:(.08+.92*u)};
}
/* Pre-baked horizon backdrop: painted Ještěd ridge from title.webp + forest mist. */
function extBackdrop(band){
 const w=Math.max(320,Math.round(VW)),h=Math.max(120,Math.round(extHorizonY()+44));
 const art=IMG['assets/title.webp'];
 const artOk=art&&art.complete&&art.naturalWidth?1:0;
 const key=w+'x'+h+'|'+band+'|'+(PORTRAIT?1:0)+'|'+artOk;
 if(_extBgCache&&_extBgKey===key)return _extBgCache;
 const c=document.createElement('canvas'); c.width=w; c.height=h;
 const g=c.getContext('2d'),hor=h-44;
 const sky=g.createLinearGradient(0,0,0,hor);
 sky.addColorStop(0,'#070d1a'); sky.addColorStop(.55,'#14253e'); sky.addColorStop(1,'#263c5a');
 g.fillStyle=sky; g.fillRect(0,0,w,h);
 if(artOk){
  // crop the upper sky + moon + painted Ještěd peak (preserving aspect, anchored to tower)
  const iw=art.naturalWidth,ih=art.naturalHeight;
  const srcH=ih*.38,scale=Math.max(w/iw,(hor+16)/srcH);
  const dw=iw*scale,dh=ih*scale;
  // align painted Ještěd tower (at ~0.755 iw) near the right-third of the viewport
  const targetTowerX=w*(PORTRAIT?.66:.74);
  const dx=clamp(targetTowerX-dw*.755,w-dw,0);
  const dy=L.stageTop*.45-dh*.035;
  g.save();
  g.filter=band>=2?'brightness(.68) saturate(.74) contrast(1.06)':band===1?'brightness(.76) saturate(.80)':'brightness(.84) saturate(.86)';
  g.drawImage(art,dx,dy,dw,dh);
  g.filter='none';
  // cool depth atmosphere tint increasing with depth band
  g.fillStyle=`rgba(12,24,44,${.16+band*.09})`; g.fillRect(0,0,w,h);
  g.restore();
  // exact screen coords of the painted Ještěd antenna tip (0.755, 0.145 in title.webp)
  _extTip={x:dx+dw*.7545,y:dy+dh*.144};
 }else{
  const px=w*.68,py=hor-Math.min(hor*.46,100);
  g.fillStyle='#1d2e46'; g.beginPath(); g.moveTo(0,h); g.lineTo(px,py); g.lineTo(w,h); g.fill();
  _extTip={x:px,y:py-22};
 }
 // mask lower portion with layered dark spruce ridges (hides manor roof, anchors treeline)
 g.beginPath(); g.moveTo(0,h);
 for(let x=0;x<=w+6;x+=6){
  const gap=1-Math.exp(-Math.pow((x-w*(PORTRAIT?.56:.64))/(w*.13),2))*.68;
  const ridge=(26+Math.sin(x*.009+1.8)*18+Math.sin(x*.027)*7+extHash(x*1.9)*9)*gap;
  g.lineTo(x,hor-ridge);
 }
 g.lineTo(w,h); g.closePath();
 const rg=g.createLinearGradient(0,hor-56,0,h);
 rg.addColorStop(0,'#0e1b2c'); rg.addColorStop(.6,'#09131f'); rg.addColorStop(1,'#142336');
 g.fillStyle=rg; g.fill();
 // soft valley mist band blending painted sky into 3D forest horizon
 const mist=g.createLinearGradient(0,hor-46,0,h);
 mist.addColorStop(0,'rgba(128,162,202,0)');
 mist.addColorStop(.48,`rgba(130,166,206,${.22+band*.05})`);
 mist.addColorStop(.82,'rgba(28,44,66,.55)');
 mist.addColorStop(1,'rgba(24,38,58,0)');
 g.fillStyle=mist; g.fillRect(0,hor-46,w,h-hor+46);
 _extBgCache=c; _extBgKey=key; return c;
}
/* Rotating Ještěd tower beacon sweep anchored to the painted summit spire. */
function extBeacon(ctx,t){
 const tipX=_extTip.x||VW*.74,tipY=_extTip.y||L.stageTop+80;
 const ang=reducedMotion()?.24:Math.sin(t*.30)*.52;
 const reach=Math.max(VW,VH)*.54;
 ctx.save(); ctx.globalCompositeOperation='screen';
 ctx.translate(tipX,tipY); ctx.rotate(ang-.08);
 const bg=ctx.createLinearGradient(0,0,-reach,0);
 bg.addColorStop(0,'rgba(255,232,175,.34)'); bg.addColorStop(.26,'rgba(190,220,248,.10)'); bg.addColorStop(1,'rgba(160,200,245,0)');
 ctx.fillStyle=bg;
 ctx.beginPath(); ctx.moveTo(0,-1.5); ctx.lineTo(-reach,-reach*.10); ctx.lineTo(-reach,reach*.10); ctx.lineTo(0,1.5); ctx.closePath();
 ctx.fill();
 const dot=ctx.createRadialGradient(0,0,0,0,0,11);
 dot.addColorStop(0,'rgba(255,244,210,.92)'); dot.addColorStop(1,'rgba(255,215,140,0)');
 ctx.fillStyle=dot; ctx.beginPath(); ctx.arc(0,0,11,0,6.283); ctx.fill();
 ctx.restore();
}
/* Pre-baked gothic ragged snow-spruce sprites (5 offscreen variants, painterly low-glare). */
function extPineCache(){
 if(_extPines)return _extPines;
 _extPines=[];
 for(let v=0;v<5;v++){
  const w=196,h=340,c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'),cx=w/2,tiers=9+(v%2);
  const tw=12+(v%3)*2;
  const tg=g.createLinearGradient(cx-tw,0,cx+tw,0);
  tg.addColorStop(0,'#211916'); tg.addColorStop(.5,'#100f14'); tg.addColorStop(1,'#05070c');
  g.fillStyle=tg; g.fillRect(cx-tw/2,h*.30,tw,h*.70);
  g.strokeStyle='#020408'; g.lineWidth=2; g.strokeRect(cx-tw/2,h*.30,tw,h*.70);
  for(let i=0;i<tiers;i++){
   const f=i/(tiers-1),ty=h*(.85-f*.76);
   const span=w*(.46-f*.36)*(.80+extHash(v*17+i)*.36);
   const drop=22+(1-f)*24,lean=(extHash(v*23+i)-.5)*14;
   const jagL=4+Math.floor(extHash(v*7+i)*3),jagR=4+Math.floor(extHash(v*11+i)*3);
   g.beginPath(); g.moveTo(cx+lean*.25,ty-drop*.74);
   for(let j=1;j<=jagL;j++){
    const jf=j/jagL,jx=cx-span*jf,jy=ty-drop*.64+drop*1.12*Math.pow(jf,1.18);
    g.lineTo(jx+5*(1-jf),jy-4); g.lineTo(jx,jy+(j===jagL?5:0));
   }
   g.quadraticCurveTo(cx-span*.40,ty+drop*.16,cx,ty+drop*.50);
   g.quadraticCurveTo(cx+span*.40,ty+drop*.16,cx+span,ty+drop*.42);
   for(let j=jagR-1;j>=1;j--){
    const jf=j/jagR,jx=cx+span*jf,jy=ty-drop*.64+drop*1.12*Math.pow(jf,1.18);
    g.lineTo(jx-4*(1-jf),jy-5); g.lineTo(jx,jy);
   }
   g.closePath();
   const fg=g.createLinearGradient(cx-span,ty-drop*.5,cx+span,ty+drop*.5);
   fg.addColorStop(0,'#142636'); fg.addColorStop(.45,'#0a1520'); fg.addColorStop(1,'#040910');
   g.fillStyle=fg; g.fill();
   g.strokeStyle='#020409'; g.lineWidth=2.2; g.stroke();
   // restrained cool-blue frost dusting on upper needle ridges (never bright white bands)
   if(i>0){
    g.beginPath(); g.moveTo(cx+lean*.25,ty-drop*.68);
    g.quadraticCurveTo(cx-span*.46,ty-drop*.22,cx-span*.80,ty+drop*.18);
    g.quadraticCurveTo(cx-span*.42,ty-drop*.06,cx,ty-drop*.10);
    g.quadraticCurveTo(cx+span*.38,ty-drop*.12,cx+span*.64,ty+drop*.10);
    g.quadraticCurveTo(cx+span*.34,ty-drop*.30,cx+lean*.25,ty-drop*.68);
    g.closePath();
    const sg=g.createLinearGradient(cx-span,ty-drop*.6,cx+span,ty+drop*.1);
    sg.addColorStop(0,'rgba(182,212,240,.46)'); sg.addColorStop(.55,'rgba(126,158,194,.26)'); sg.addColorStop(1,'rgba(72,102,138,.08)');
    g.fillStyle=sg; g.fill();
   }
  }
  _extPines.push(c);
 }
 return _extPines;
}
/* Oblique 3/4 snowfield, organic packed road, soft wheel ruts, snow berms, and forks. */
function drawExteriorRoad(ctx,s,vp){
 const horY=vp.y,z0=s.extZ||0;
 const gg=ctx.createLinearGradient(0,horY,0,VH+30);
 gg.addColorStop(0,'#18273b'); gg.addColorStop(.26,'#132032'); gg.addColorStop(.68,'#0d1624'); gg.addColorStop(1,'#070d16');
 ctx.fillStyle=gg; ctx.fillRect(-VW,horY-2,VW*3,VH+60-horY);
 const N=24,pts=[];
 for(let i=0;i<=N;i++){
  const f=i/N,z=14*Math.pow(.35/14,f),p=extProj(z,0,vp);
  const wv=Math.sin((z+z0)*1.35)*.06+Math.sin((z+z0)*2.9)*.03;
  pts.push({cx:p.cx,y:p.y,halfW:p.halfW,sc:p.sc,wvL:1+wv,wvR:1-wv*.8});
 }
 ctx.beginPath();
 for(let i=0;i<=N;i++){ const p=pts[i],x=p.cx-p.halfW*1.38*p.wvL; i?ctx.lineTo(x,p.y):ctx.moveTo(x,p.y); }
 for(let i=N;i>=0;i--){ const p=pts[i]; ctx.lineTo(p.cx+p.halfW*1.38*p.wvR,p.y); }
 ctx.closePath();
 const bermG=ctx.createLinearGradient(0,horY,0,VH+20);
 bermG.addColorStop(0,'rgba(148,182,216,.22)'); bermG.addColorStop(.45,'rgba(118,152,190,.18)'); bermG.addColorStop(1,'rgba(68,94,130,.14)');
 ctx.fillStyle=bermG; ctx.fill();
 ctx.beginPath();
 for(let i=0;i<=N;i++){ const p=pts[i],x=p.cx-p.halfW*p.wvL; i?ctx.lineTo(x,p.y):ctx.moveTo(x,p.y); }
 for(let i=N;i>=0;i--){ const p=pts[i]; ctx.lineTo(p.cx+p.halfW*p.wvR,p.y); }
 ctx.closePath();
 const rdG=ctx.createLinearGradient(0,horY,0,VH+20);
 rdG.addColorStop(0,'#1f3148'); rdG.addColorStop(.42,'#172538'); rdG.addColorStop(1,'#101927');
 ctx.fillStyle=rdG; ctx.fill();
 ctx.save();
 for(const rLat of [-.38,.38]){
  ctx.strokeStyle='rgba(6,11,20,.46)'; ctx.lineWidth=4.5;
  ctx.beginPath();
  for(let i=0;i<=N;i++){ const p=pts[i],x=p.cx+rLat*p.halfW; i?ctx.lineTo(x,p.y):ctx.moveTo(x,p.y); }
  ctx.stroke();
  ctx.strokeStyle='rgba(195,222,248,.11)'; ctx.lineWidth=1.5;
  ctx.beginPath();
  for(let i=0;i<=N;i++){ const p=pts[i],x=p.cx+(rLat+.045)*p.halfW; i?ctx.lineTo(x,p.y):ctx.moveTo(x,p.y); }
  ctx.stroke();
 }
 const step0=Math.floor(z0*1.4);
 for(let k=step0+1;k<step0+13;k++){
  const z=(k/1.4)-z0; if(z<.38||z>10)continue;
  const p=extProj(z,0,vp),fade=clamp(1-z/10,0,1)*clamp((z-.38)/.6,0,1);
  const side=extHash(k*4.7)<.5?-1:1;
  ctx.fillStyle=`rgba(186,214,242,${.065*fade})`;
  ctx.beginPath(); ctx.ellipse(p.cx+side*p.halfW*.35,p.y,p.halfW*.46,Math.max(1.5,4*p.sc),0,0,6.283); ctx.fill();
 }
 ctx.restore();
 extDrawBranches(ctx,s,vp);
}
/* Visible branching snow-tracks at a crossroads; highlights the hovered branch. */
function extDrawBranches(ctx,s,vp){
 if(!EXP||EXP.combat||EXP.roadLeg||s.walking>0.4)return;
 const adj=(EXP.map&&EXP.map.adj&&EXP.map.adj[EXP.room])||[];
 if(!adj.length)return;
 const pBase=extProj(1.3,0,vp),pMid=extProj(2.8,0,vp);
 for(const cid of adj){
  const r=EXP.map.rooms[cid]; if(!r)continue;
  const dir=(r.branchIdx!=null?r.branchIdx:1)-1;
  const hov=s.hoverDoor===cid;
  if(dir===0&&!hov)continue;
  const endX=dir===0?vp.x:clamp(vp.x+dir*VW*(PORTRAIT?.44:.34),30,VW-30);
  const endY=dir===0?vp.y+6:pMid.y-12;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pBase.cx-pBase.halfW*.36,pBase.y);
  ctx.quadraticCurveTo(pMid.cx+dir*pMid.halfW*.88,pMid.y+8,endX-18,endY);
  ctx.lineTo(endX+18,endY);
  ctx.quadraticCurveTo(pMid.cx+dir*pMid.halfW*1.36,pMid.y+18,pBase.cx+pBase.halfW*.44,pBase.y);
  ctx.closePath();
  if(hov){
   const hg=ctx.createLinearGradient(0,pBase.y,0,endY);
   hg.addColorStop(0,'rgba(248,204,116,0)'); hg.addColorStop(.35,'rgba(248,204,116,.24)');
   hg.addColorStop(.78,'rgba(255,222,140,.18)'); hg.addColorStop(1,'rgba(255,222,140,0)');
   ctx.fillStyle=hg; ctx.fill();
  }else{
   ctx.fillStyle='rgba(18,30,46,.52)'; ctx.fill();
  }
  ctx.restore();
 }
}
/* Deterministic 1/z dense forest stream: organic pine belts, bollards & layered mist. */
function extWorldLayer(ctx,s,vp){
 const pines=extPineCache(),z0=s.extZ||0,iMin=Math.floor(z0)+1,iMax=iMin+11;
 const inCombat=!!(EXP&&EXP.combat);
 for(let i=iMax;i>=iMin;i--){
  const z=i-z0; if(z<.40)continue;
  const fog=clamp((z-1.6)/9.5,0,.85);
  for(const belt of [2,1,0]){
   for(const side of [-1,1]){
    const h1=extHash(i*17.3+side*5.1+belt*41.7),h2=extHash(i*9.7+side*11.3+belt*23.1);
    if(belt===0&&inCombat&&z<1.95)continue;
    if(belt===2&&h2<.32)continue; // natural clearings instead of uniform rows
    const latBase=belt===2?3.1+h1*2.4:belt===1?2.0+h1*1.3:1.22+h1*.65;
    const zJit=z+(h2-.5)*.75; if(zJit<.42)continue;
    const p=extProj(zJit,side*latBase,vp);
    if(p.x<-280||p.x>VW+280)continue;
    const spr=pines[Math.floor(extHash(i*7.9+side*3.3+belt*19)*pines.length)];
    const ph=(PORTRAIT?320:470)*p.sc*(belt===2?1.12:.82+h1*.48);
    const pw=ph*spr.width/spr.height;
    ctx.save();
    ctx.fillStyle=`rgba(3,6,12,${.42*(1-fog)})`;
    ctx.beginPath(); ctx.ellipse(p.x,p.y+3,pw*.34,Math.max(3,ph*.03),0,0,6.283); ctx.fill();
    ctx.globalAlpha=clamp(1-fog*.72,.18,1);
    ctx.drawImage(spr,p.x-pw/2,p.y-ph*.96,pw,ph);
    ctx.restore();
   }
  }
  if(i%3===0&&z>.6&&z<9&&(!inCombat||z>2.2)){
   const side=extHash(i*9.1)<.5?-1:1,p=extProj(z,side*1.04,vp);
   const bh=clamp(48*p.sc,7,56),bw=bh*.38;
   ctx.save(); ctx.globalAlpha=clamp(1-fog*.70,.24,1);
   ctx.fillStyle='#2a3748'; ctx.strokeStyle='#060a12'; ctx.lineWidth=Math.max(1,1.6*p.sc);
   ctx.beginPath(); ctx.roundRect(p.x-bw/2,p.y-bh,bw,bh,Math.max(1,bw*.28)); ctx.fill(); ctx.stroke();
   ctx.fillStyle='rgba(205,226,246,.76)';
   ctx.beginPath(); ctx.ellipse(p.x,p.y-bh+1,bw*.54,Math.max(1.5,bh*.12),0,0,6.283); ctx.fill();
   ctx.restore();
  }
  if(i===iMin+6||i===iMin+3){
   const mg=ctx.createLinearGradient(0,vp.y-12,0,FLOOR);
   mg.addColorStop(0,'rgba(112,148,188,.18)'); mg.addColorStop(.5,'rgba(68,100,140,.08)'); mg.addColorStop(1,'rgba(14,24,40,0)');
   ctx.fillStyle=mg; ctx.fillRect(-VW,vp.y-12,VW*3,FLOOR-vp.y+22);
  }
 }
}
/* Main exterior background pass (called from drawBG when isExterior()). */
function drawExteriorBG(ctx,t,dt){
 const s=scene(),vp=extVP(s);
 const band=Math.min(2,Math.floor(((EXP&&EXP.depth)||0)/4));
 const bd=extBackdrop(band);
 ctx.drawImage(bd,0,0,VW,bd.height);
 extBeacon(ctx,t);
 drawExteriorRoad(ctx,s,vp);
 extWorldLayer(ctx,s,vp);
 const lp=partyPos(0),torchF=clamp((EXP?EXP.torch:100)/100,0,1);
 ctx.save(); ctx.globalCompositeOperation='screen';
 ctx.translate(EXP&&EXP.combat?VW*.5:lp.x,FLOOR+8); ctx.scale(1,.20);
 const pool=ctx.createRadialGradient(0,0,10,0,0,VW*.46);
 pool.addColorStop(0,`rgba(255,196,112,${.20*(.35+.65*torchF)})`);
 pool.addColorStop(.55,`rgba(255,176,88,${.08*(.35+.65*torchF)})`); pool.addColorStop(1,'rgba(255,160,70,0)');
 ctx.fillStyle=pool; ctx.beginPath(); ctx.arc(0,0,VW*.46,0,6.283); ctx.fill();
 ctx.restore();
 const blurA=(s.bgBlur||0)*(s.bgBlur||0)*(3-2*(s.bgBlur||0));
 if(blurA>0){ ctx.fillStyle=`rgba(6,12,22,${.28*blurA})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 if(s.bgDip>0){ ctx.fillStyle=`rgba(2,4,8,${clamp(s.bgDip,0,.4)})`; ctx.fillRect(-VW,-240,VW*3,VH+480); }
 bgEdgeVignette(ctx);
 bgSnow(s,dt);
}
/* Pre-baked organic overhanging spruce silhouette for subtle upper corner framing. */
function extBoughSprite(){
 if(_extBough)return _extBough;
 const w=180,h=110,c=document.createElement('canvas'); c.width=w; c.height=h;
 const g=c.getContext('2d');
 g.fillStyle='#040810';
 g.beginPath(); g.moveTo(0,0); g.lineTo(155,0);
 g.quadraticCurveTo(118,22,86,28); g.quadraticCurveTo(98,42,66,46);
 g.quadraticCurveTo(72,62,40,66); g.quadraticCurveTo(42,84,14,94); g.lineTo(0,102); g.closePath();
 g.fill();
 _extBough=c; return c;
}
/* Foreground pass drawn IN FRONT OF heroes: overhanging boughs, fast trunks, spindrift, flare. */
function drawExteriorForeground(ctx,t,dt){
 const s=scene(),rm=reducedMotion(),z0=s.extZ||0,walkA=clamp(s.walking||0,0,1);
 const sway=rm?0:Math.sin(t*.85)*3,bough=extBoughSprite(),bs=PORTRAIT?.62:1;
 ctx.save();
 ctx.drawImage(bough,-6+sway,L.stageTop-6,bough.width*bs,bough.height*bs);
 ctx.save(); ctx.translate(VW+6-sway,L.stageTop-6); ctx.scale(-1,1);
 ctx.drawImage(bough,0,0,bough.width*bs,bough.height*bs); ctx.restore();
 if(walkA>.02){
  const k0=Math.floor(z0*1.4);
  for(let k=k0;k<=k0+2;k++){
   const frac=(k/1.4)-z0; if(frac<-.25||frac>.55)continue;
   const side=extHash(k*13.7)<.5?-1:1,prog=clamp((.55-frac)/.8,0,1);
   const tx=side<0?VW*.18-prog*VW*.32:VW*.82+prog*VW*.32,tw=clamp(28+prog*46,24,78);
   ctx.globalAlpha=walkA*clamp(Math.sin(prog*Math.PI)*.88,0,.88);
   ctx.fillStyle='#050810'; ctx.fillRect(tx-tw/2,L.stageTop-20,tw,VH-L.stageTop+60);
   ctx.fillStyle='rgba(170,202,232,.12)'; ctx.fillRect(side<0?tx+tw/2-4:tx-tw/2,L.stageTop-20,4,VH-L.stageTop+60);
  }
 }
 ctx.restore();
 if(!rm){
  ctx.save(); ctx.globalCompositeOperation='screen';
  for(let i=0;i<3;i++){
   const fx=(((i*420-t*(62+i*24+walkA*95)-z0*120)%(VW+520))+(VW+520))%(VW+520)-260;
   ctx.save(); ctx.translate(fx,FLOOR+4+i*14); ctx.scale(1,.14);
   const sg=ctx.createRadialGradient(0,0,6,0,0,210);
   sg.addColorStop(0,'rgba(210,232,252,.11)'); sg.addColorStop(1,'rgba(210,232,252,0)');
   ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,0,210,0,6.283); ctx.fill(); ctx.restore();
  }
  ctx.restore();
 }
 if((s.flareT||0)>0)extDrawFlare(ctx,s,dt);
}
function extDrawFlare(ctx,s,dt){
 s.flareT=Math.max(0,s.flareT-dt);
 const p=clamp(1-s.flareT/1.35,0,1),lp=partyPos(0),inten=Math.sin(p*Math.PI);
 const fx=lp.x+(VW*.62-lp.x)*p,fy=FLOOR-L.sprite*.7-(FLOOR-L.stageTop-40)*Math.pow(p,.78);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const skyG=ctx.createRadialGradient(fx,fy,8,fx,fy,Math.max(VW,VH)*.55);
 skyG.addColorStop(0,`rgba(255,220,160,${.75*inten})`);
 skyG.addColorStop(.28,`rgba(255,96,64,${.38*inten})`); skyG.addColorStop(1,'rgba(220,48,36,0)');
 ctx.fillStyle=skyG; ctx.fillRect(-VW,-240,VW*3,VH+480);
 ctx.strokeStyle=`rgba(255,165,110,${.6*inten})`; ctx.lineWidth=3;
 ctx.beginPath(); ctx.moveTo(lp.x,FLOOR-L.sprite*.6); ctx.quadraticCurveTo((lp.x+fx)/2,fy+60,fx,fy); ctx.stroke();
 ctx.fillStyle='#fff6dc'; ctx.beginPath(); ctx.arc(fx,fy,6+inten*5,0,6.283); ctx.fill();
 ctx.restore();
}
