/* The Hollow Estate · js/scene-exterior-camp.js
   Canvas art for Endless Path camps: a gothic wilderness sanctuary with a crackling hearth in its own
   clearing, patched shelter tents, stacked expedition gear, a harnessed draft horse hitched to the
   waiting village carriage, and a wrought-iron camp standard on the signpost.
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
function campTent(ctx,x,y,w,h,col,lit,t=0){ campTentArt(ctx,t,x,y,w,h,col,lit); }

/** Harnessed dark-bay Bohemian coach horse standing in the shafts left of the camp carriage (facing left toward the fire), in
 *  three pieces round the nodding head, which alone is alive: body and blanket, head, harness and shafts. */
function campHorseBody(ctx,x,y){
 ctx.save(); ctx.translate(x,y); ctx.strokeStyle='#05070c'; ctx.lineCap='round'; ctx.lineJoin='round';
 ctx.fillStyle='rgba(3,6,12,.54)'; ctx.beginPath(); ctx.ellipse(2,3,39,7,0,0,6.283); ctx.fill();
 ctx.fillStyle='#0a0d14'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(31,-45);
 ctx.quadraticCurveTo(43,-42,41,-15); ctx.quadraticCurveTo(36,-17,34,-34); ctx.closePath(); ctx.fill(); ctx.stroke();
 for(const g of [{x:-16,y:-3,c:'#1c1009'},{x:-8,y:-1,c:'#2e1b10'},{x:18,y:-3,c:'#1c1009'},{x:26,y:-1,c:'#2e1b10'}]){
  ctx.strokeStyle='#05070c'; ctx.lineWidth=6.8; ctx.beginPath(); ctx.moveTo(g.x*.86,-28); ctx.lineTo(g.x,g.y); ctx.stroke();
  ctx.strokeStyle=g.c; ctx.lineWidth=3.8; ctx.beginPath(); ctx.moveTo(g.x*.86,-28); ctx.lineTo(g.x,g.y); ctx.stroke();
  ctx.fillStyle='#090c12'; ctx.fillRect(g.x-3.5,g.y-2,6.5,3.5);
 }
 const bg=ctx.createLinearGradient(-28,-56,34,-22);
 bg.addColorStop(0,'#4c2d1b'); bg.addColorStop(.55,'#2d190e'); bg.addColorStop(1,'#140b06');
 ctx.fillStyle=bg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.4;
 ctx.beginPath(); ctx.moveTo(-25,-45); ctx.bezierCurveTo(-16,-54,18,-55,30,-47); ctx.bezierCurveTo(36,-41,35,-28,25,-25);
 ctx.bezierCurveTo(9,-23,-13,-23,-25,-27); ctx.bezierCurveTo(-30,-31,-30,-41,-25,-45); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#5c1f22'; ctx.lineWidth=1.8; ctx.beginPath(); ctx.moveTo(-10,-52); ctx.quadraticCurveTo(6,-54,21,-50);
 ctx.lineTo(19,-32); ctx.quadraticCurveTo(5,-30,-11,-33); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#c49e52'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(-9,-35); ctx.quadraticCurveTo(5,-32,17,-34); ctx.stroke();
 ctx.restore();
}
/** The head, from its joint at (0,0). */
function campHorseHeadArt(ctx){ ctx.strokeStyle='#05070c'; ctx.lineCap='round'; ctx.lineJoin='round';
 ctx.fillStyle='#090c12'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.moveTo(5,-7); ctx.quadraticCurveTo(-5,-22,-15,-27); ctx.lineTo(-10,-12); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#3d2314'; ctx.lineWidth=2.3; ctx.beginPath(); ctx.moveTo(6,-4); ctx.quadraticCurveTo(-4,-19,-15,-25);
 ctx.lineTo(-29,-10); ctx.lineTo(-27,-5); ctx.lineTo(-17,-8); ctx.quadraticCurveTo(-11,-1,-5,12);
 ctx.lineTo(6,13); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(232,238,248,.75)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(-17,-21); ctx.lineTo(-26,-10); ctx.stroke();
 ctx.fillStyle='#2e1a0e'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.7; ctx.beginPath();
 ctx.moveTo(-15,-24); ctx.lineTo(-18,-33); ctx.lineTo(-12,-25); ctx.moveTo(-11,-23); ctx.lineTo(-12,-31); ctx.lineTo(-8,-22);
 ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#17100b'; ctx.lineWidth=1.5;
 ctx.beginPath(); ctx.moveTo(-15,-22); ctx.lineTo(-25,-8); ctx.moveTo(-22,-16); ctx.lineTo(-18,-9); ctx.stroke();
 ctx.fillStyle='#c49e52'; ctx.beginPath(); ctx.arc(-24,-8,1.5,0,6.283); ctx.fill();
 ctx.fillStyle='#06080d'; ctx.beginPath(); ctx.arc(-18,-18,1.5,0,6.283); ctx.fill();
}
function campHorseHead(ctx,t,x,y){ const rm=reducedMotion(),nod=rm?0:Math.sin(t*1.5)*1.2;
 const sp=campBake('horsehead',50,62,g=>{ g.translate(36,40); campHorseHeadArt(g); },0);
 ctx.save(); ctx.translate(x-21,y-43); ctx.rotate(nod*.028); ctx.drawImage(sp,-36,-40,50,62);
 if(!rm){ const ph=(t*.38)%1; ctx.fillStyle=`rgba(226,238,252,${(1-ph)*.46})`;
  ctx.beginPath(); ctx.arc(-31-ph*12,-6-ph*6,2.2+ph*4.8,0,6.283); ctx.fill(); }
 ctx.restore();
}
function campHorseHarness(ctx,x,y){ ctx.save(); ctx.translate(x,y); ctx.lineCap='round'; ctx.lineJoin='round';
 ctx.strokeStyle='#150e09'; ctx.lineWidth=4.2; ctx.beginPath(); ctx.moveTo(-22,-49); ctx.quadraticCurveTo(-16,-37,-19,-27); ctx.stroke();
 ctx.strokeStyle='#c49e52'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(-21,-47); ctx.quadraticCurveTo(-16,-37,-18,-29); ctx.stroke();
 ctx.strokeStyle='#05070c'; ctx.lineWidth=4.2; ctx.beginPath(); ctx.moveTo(-17,-33); ctx.lineTo(48,-24); ctx.stroke();
 ctx.strokeStyle='#3a2718'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.moveTo(-17,-33); ctx.lineTo(48,-24); ctx.stroke();
 ctx.fillStyle='rgba(224,240,255,.72)'; ctx.beginPath(); ctx.moveTo(-6,-53);
 ctx.quadraticCurveTo(10,-56,25,-50); ctx.quadraticCurveTo(10,-51,-6,-53); ctx.fill();
 ctx.restore();
}

/** Upright gothic village carriage with hitched horse, lit four-pane brass lamp, warm curtained window & asymmetric wheels.
 *  Stills with the live lights between them: the lit pane lies under the curtains, the lamp's halo over them. */
function campCarriage(ctx,t,x,y){ const wg=.8+.18*(reducedMotion()?0:Math.sin(t*3.1)),lx=x-58,ly=y-98;
 campHorseHead(ctx,t,x-104,y-2);
 still(ctx,'camp.coach','',x-150,y-180,300,190,g=>{ campHorseHarness(g,x-104,y-2);
  const sp=campCarriageSprite(); g.drawImage(sp,x-140,y-174,sp.width/CAMP_PX,sp.height/CAMP_PX); });
 ctx.fillStyle=`rgba(255,198,106,${.62*wg})`; ctx.fillRect(x-18.5,y-100.5,37,26);
 still(ctx,'camp.pane','',x-24,y-106,48,37,g=>campPane(g,x,y));
 ctx.save(); ctx.globalCompositeOperation='screen'; softGlow(ctx,'0:255,212,122:1 1:255,168,66:0',lx,ly,64*wg,64*wg,.74); ctx.restore();
 still(ctx,'camp.fore','',x-172,y-120,310,146,g=>{
  g.fillStyle='#19202a'; g.strokeStyle='#05070c'; g.lineWidth=1.8;
  g.beginPath(); g.moveTo(lx-7,ly-8); g.lineTo(lx,ly-14); g.lineTo(lx+7,ly-8); g.closePath(); g.fill(); g.stroke();
  g.fillRect(lx-5.5,ly-8,11,15); g.strokeRect(lx-5.5,ly-8,11,15);
  extWheel(g,x-50,y-24,25,8); extWheel(g,x+46,y-31,32,12); extSnowBase(g,x-18,y,126,15); });
 ctx.fillStyle=`rgba(255,226,144,${.92*wg})`; ctx.fillRect(lx-3.5,ly-6,7,11);
}
/** Frame, curtains and bars of the carriage window. */
function campPane(ctx,x,y){ ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.roundRect(x-19,y-101,38,27,3); ctx.stroke();
 ctx.fillStyle='rgba(96,24,28,.88)';
 for(const sg of [-1,1]){ ctx.beginPath(); ctx.moveTo(x+sg*18,y-100); ctx.lineTo(x+sg*7,y-100);
  ctx.quadraticCurveTo(x+sg*11,y-86,x+sg*18,y-75); ctx.closePath(); ctx.fill(); }
 ctx.strokeStyle='#151a22'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(x,y-101); ctx.lineTo(x,y-74); ctx.moveTo(x-19,y-87); ctx.lineTo(x+19,y-87); ctx.stroke(); }

/** Sharpened log palisade with two iron cresset torches (camp 5+; the flames: campBackLive). Drawn behind tents and carriage. */
function campPalisade(ctx,x0,x1,y){
 const n=Math.max(2,Math.round((x1-x0)/26));
 for(let i=0;i<=n;i++){
  const px=x0+(x1-x0)*i/n,h=52+((i*37)%5)*4;
  ctx.fillStyle=i%2?'#2c1e11':'#3a2817'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(px-9,y); ctx.lineTo(px-9,y-h+14); ctx.lineTo(px,y-h); ctx.lineTo(px+9,y-h+14);
  ctx.lineTo(px+9,y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle='rgba(224,240,254,.82)'; ctx.fillRect(px-8,y-h+13,16,3);
 }
 for(const tx of [x0+14,x1-14]){
  ctx.strokeStyle='#05070c'; ctx.lineWidth=5.4; ctx.beginPath(); ctx.moveTo(tx,y-74); ctx.lineTo(tx,y-34); ctx.stroke();
  ctx.strokeStyle='#4a3521'; ctx.lineWidth=2.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx-7.5,y-86); ctx.lineTo(tx+7.5,y-86); ctx.lineTo(tx+4,y-73); ctx.lineTo(tx-4,y-73); ctx.closePath();
  ctx.fillStyle='#3a1c0e'; ctx.fill(); ctx.strokeStyle='#10141b'; ctx.lineWidth=2.2; ctx.stroke(); // the iron basket
  ctx.beginPath(); ctx.moveTo(tx,y-86); ctx.lineTo(tx,y-73); ctx.stroke();
 }
}

/** Timber watchtower with a lookout (camp 10+; its light: campBackLive). */
function campWatchtower(ctx,x,y){
 ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2; ctx.fillStyle='#32220f';
 for(const lx of [-22,22]){ ctx.beginPath(); ctx.moveTo(x+lx*1.3,y); ctx.lineTo(x+lx*.8,y-150);
  ctx.lineTo(x+lx*.8+7,y-150); ctx.lineTo(x+lx*1.3+8,y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
 ctx.strokeStyle='#22160e'; ctx.lineWidth=3.2;
 ctx.beginPath(); ctx.moveTo(x-26,y-30); ctx.lineTo(x+22,y-100); ctx.moveTo(x+26,y-30); ctx.lineTo(x-22,y-100); ctx.stroke();
 ctx.fillStyle='#281a0f'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.fillRect(x-34,y-190,68,42); ctx.strokeRect(x-34,y-190,68,42);
 ctx.fillStyle='#19120e'; ctx.beginPath(); ctx.moveTo(x-42,y-190); ctx.lineTo(x,y-222); ctx.lineTo(x+42,y-190);
 ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.88)'; ctx.beginPath(); ctx.moveTo(x-38,y-192); ctx.lineTo(x,y-220);
 ctx.lineTo(x+38,y-192); ctx.lineTo(x,y-204); ctx.fill();
}

/** Stacked expedition ration crate, strapped fur bedroll, and propped iron shield beside the camp shelter. */
function campGearPile(ctx,x,y){
 ctx.save(); ctx.translate(x,y); ctx.strokeStyle='#05070c'; ctx.lineJoin='round';
 const cg=ctx.createLinearGradient(-26,-26,8,0); cg.addColorStop(0,'#523821'); cg.addColorStop(1,'#1e130b');
 ctx.fillStyle=cg; ctx.lineWidth=2.2; ctx.beginPath(); ctx.roundRect(-26,-25,34,24,2.5); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#151a22'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(-26,-13); ctx.lineTo(8,-13); ctx.moveTo(-18,-25); ctx.lineTo(-18,-1); ctx.stroke();
 ctx.fillStyle='#6b5b49'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.ellipse(-8,-30,15,6.5,-.06,0,6.283); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#2b1c10'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.moveTo(-14,-36); ctx.lineTo(-14,-24); ctx.moveTo(-2,-36); ctx.lineTo(-2,-24); ctx.stroke();
 ctx.fillStyle='#3c4858'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.ellipse(14,-14,9,14,.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#b8944c'; ctx.beginPath(); ctx.arc(14,-14,2.6,0,6.283); ctx.fill();
 ctx.fillStyle='rgba(224,240,255,.84)'; ctx.beginPath(); ctx.moveTo(-23,-35);
 ctx.quadraticCurveTo(-8,-40,8,-33); ctx.quadraticCurveTo(-8,-33,-23,-35); ctx.fill();
 ctx.restore();
}

/** Camp prop: waiting gothic stagecoach & horse (tap target), shelter tents, stacked gear, and palisade/watchtower. */
function extPropCamp(ctx,t,x,y,camp=1){ const big=camp>=10?3:camp>=5?2:camp>=3?1:0;
 still(ctx,'camp.back',String(big),x-346,y-240,536,260,g=>{
  if(big>2)campWatchtower(g,x+104,y-10);
  if(big>1)campPalisade(g,x-190,x+130,y-12);
  if(big)campTent(g,x-278,y-3,40,70,['#526078','#2a3444','#121820'],false);
  campTent(g,x-214,y-3,46,80,['#7c6445','#423426','#19130e'],false); });
 campBackLive(ctx,t,x,y,big);
 still(ctx,'camp.gear','',x-330,y-70,300,94,g=>{ campGearPile(g,x-152,y-1); extSnowBase(g,x-198,y,106,12);
  campHorseBody(g,x-92,y-2); });
 campCarriage(ctx,t,x+12,y);
}
/** What flickers behind the coach: the lit tent's doorway, the palisade's two torches, the lookout's lamp. */
function campBackLive(ctx,t,x,y,big){ const rm=reducedMotion();
 if(big>2){ ctx.fillStyle=`rgba(255,200,110,${.7+.2*(rm?0:Math.sin(t*3))})`; ctx.fillRect(x+84,y-190,40,20); }
 if(big>1)for(const tx of [x-176,x+116])pFlame(ctx,t,tx,y-97,2,tx,58);
 campTentGlow(ctx,t,x-214,y-3,46,80); }

/** The party's campfire hearth in its own clearing ahead of the party: bench behind, stone ring, tripod pot & set-down lantern. */
function extCampPartyFire(ctx,t,s){
 const {amt}=extCampAmount(s); if(amt<=.02)return;
 const hs=partyHeroes(); if(!hs.length)return;
 const k=clamp(L.sprite/272,.52,1.08),fx=extCampFireX(s),gy=partyPos(0).y+14*k;
 if(fx<-200||fx>VW+200)return;
 sceneLight(fx,gy-40*k,360*k,230*k,amt);
 ctx.save();
 still(ctx,'camp.bench','',fx-70*k,gy-26*k,136*k,40*k,g=>{ campBench(g,fx-56*k,fx+52*k,gy-16*k,16*k,.95);
  g.fillStyle='rgba(3,6,12,.54)'; g.beginPath(); g.ellipse(fx,gy+2,46*k,8*k,0,0,6.283); g.fill(); });
 campFireArt(ctx,t,fx,gy,1.22*k);
 still(ctx,'camp.tripod','',fx-38*k,gy-94*k,74*k,104*k,g=>campTripod(g,fx,gy,k));
 campLanternProp(ctx,t,fx+46*k,gy+1*k,k,clamp(.35+(s.campSit||0)*.65,0,1));
 if(!reducedMotion()){
  for(let i=0;i<3;i++){ const ph=(t*.4+i/3)%1,r=(3+ph*7)*k;
   softGlow(ctx,'0:230,238,248:1 .94:230,238,248:1 1:230,238,248:0',fx+Math.sin(t+i*2+ph*4)*7*k,gy-70*k-ph*60*k,r,r,amt*(1-ph)*.34); }
 }
 ctx.restore();
}

/** Iron tripod with a hanging cauldron over the party fire: dark iron with warm orange under-rim. */
function campTripod(ctx,fx,gy,k){
 ctx.lineCap='round';
 for(const [lw,col] of [[3.6*k,'#0c1017'],[1.3*k,'rgba(255,152,72,.58)']]){
  ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.beginPath();
  ctx.moveTo(fx-31*k,gy+1); ctx.lineTo(fx,gy-85*k); ctx.lineTo(fx+29*k,gy+1);
  ctx.moveTo(fx+5*k,gy+3); ctx.lineTo(fx,gy-85*k); ctx.stroke();
 }
 ctx.strokeStyle='#2a2f38'; ctx.lineWidth=1.4*k; ctx.setLineDash([2.2*k,1.6*k]);
 ctx.beginPath(); ctx.moveTo(fx,gy-83*k); ctx.lineTo(fx,gy-69*k); ctx.stroke(); ctx.setLineDash([]);
 ctx.strokeStyle='#181d25'; ctx.lineWidth=1.6*k; ctx.beginPath(); ctx.arc(fx,gy-62*k,12*k,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
 const pg=ctx.createLinearGradient(0,gy-67*k,0,gy-47*k); pg.addColorStop(0,'#1d232c'); pg.addColorStop(.6,'#141920');
 pg.addColorStop(1,'#a8522a');
 ctx.fillStyle=pg; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6*k;
 ctx.beginPath(); ctx.moveTo(fx-14*k,gy-65*k); ctx.bezierCurveTo(fx-16*k,gy-51*k,fx-8*k,gy-46*k,fx,gy-46*k);
 ctx.bezierCurveTo(fx+8*k,gy-46*k,fx+16*k,gy-51*k,fx+14*k,gy-65*k); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#0a0d12'; ctx.beginPath(); ctx.ellipse(fx,gy-65*k,14.5*k,3*k,0,0,6.283); ctx.fill();
}

/** Felled timber bench behind the hearth: growth rings, heavy ink bark furrows, snow cap. */
function campBench(ctx,x0,x1,top,h,alpha){
 ctx.save(); ctx.globalAlpha*=alpha;
 const r=h/2,cy=top+r;
 ctx.fillStyle='rgba(3,6,12,.52)'; ctx.beginPath(); ctx.ellipse((x0+x1)/2,top+h+2,(x1-x0)/2+r,h*.22,0,0,6.283); ctx.fill();
 const g=ctx.createLinearGradient(0,top,0,top+h);
 g.addColorStop(0,'#825934'); g.addColorStop(.32,'#563a22'); g.addColorStop(.78,'#322012'); g.addColorStop(1,'#160e08');
 ctx.fillStyle=g; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(x0,top); ctx.lineTo(x1,top); ctx.ellipse(x1,cy,r*.42,r,0,-Math.PI/2,Math.PI/2);
 ctx.lineTo(x0,top+h); ctx.ellipse(x0,cy,r*.42,r,0,Math.PI/2,Math.PI*1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(10,6,3,.6)'; ctx.lineWidth=1.3;
 for(let x=x0+12;x<x1-10;x+=16+((x*13)%9)){ const y=top+r*.35+((x*7)%11)*r*.1;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+8+((x*3)%7),y+r*.1); ctx.stroke(); }
 for(const ex of [x0,x1]){
  ctx.fillStyle='#b28550'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.7;
  ctx.beginPath(); ctx.ellipse(ex,cy,r*.42,r,0,0,6.283); ctx.fill(); ctx.stroke();
 }
 ctx.fillStyle='rgba(224,240,254,.84)'; ctx.beginPath(); ctx.moveTo(x0+r*.3,top+1);
 ctx.quadraticCurveTo((x0+x1)/2,top-4.5,x1-r*.3,top+1); ctx.lineTo(x1-r*.3,top+4.5);
 ctx.quadraticCurveTo((x0+x1)/2,top+1,x0+r*.3,top+4.5); ctx.fill();
 ctx.restore();
}

/** Hero i of n: its normal party spot, blended (sit = 0..1) toward a half circle around the camp fire.
    The two left heroes face right, the two right heroes face left; inner heroes stand further back, outer ones step forward. */
function campHeroPos(i,n,sit){
 const p=partyPos(i),out={x:p.x,y:p.y,scale:p.scale,flip:false};
 if(!(sit>0)||n<1)return out;
 const sp=n>1?Math.abs(partyPos(0).x-partyPos(1).x):L.spacing*.94;
 // keep the road's left-to-right order around the fire (rank 1 on the right in both layouts)
 const j=n-1-i,t=j-(n-1)/2,m=Math.max(1,(n-1)/2),sg=Math.sign(t);
 const tx=campFireX()+(t*(PORTRAIT?1:1.05)+sg*(PORTRAIT?.12:.2))*sp,inner=1-Math.abs(t)/m;
 out.x=p.x+(tx-p.x)*sit; out.y=p.y+(14*(1-inner)-9*inner)*sit; out.scale=p.scale*(1+(.05*(1-inner)-.04*inner)*sit);
 out.flip=sit>.5&&t>0;
 return out;
}

/** The party's own lantern set down on the snow beside the hearth stones. */
function campLanternProp(ctx,t,x,y,k,alpha){
 const rm=reducedMotion(),torchL=clamp((EXP?EXP.torch:100)/100,0,1),gl=.8+.2*(rm?0:Math.sin(t*3.3));
 const S=1.22,gy=y-15*S;
 ctx.save(); ctx.globalAlpha*=alpha;
 ctx.globalCompositeOperation='screen';
 const R=(40+18*torchL)*Math.max(k,.7); softGlow(ctx,'0:255,200,100:1 1:255,150,50:0',x,gy,R,R,.5*gl*(.16+.84*torchL));
 ctx.globalCompositeOperation='source-over';
 ctx.translate(x,y); ctx.scale(S,S); ctx.translate(-x,-y);
 lanternBody(ctx,x,y-15,torchL,t,rm);
 scene().lanternAt={x,y:gy};
 ctx.restore();
}

/** Where the camp fire finally stands: a little ahead (right) of the party's resting row, which walks over to it. */
function campFireX(){
 const n=partyHeroes().length||1; let sum=0; for(let i=0;i<n;i++)sum+=partyPos(i).x;
 return sum/n+(PORTRAIT?0:VW*.012); // only a little ahead: the outer hero must stay clear of the camp signpost
}
function extCampFireX(s){ return campFireX()+extCampAmount(s).off; }

/** Party gathering round the fire (1) or lined up on the road (0). They walk there at the party's walking pace:
 *  linear progress (s.campLin) eased at both ends, so the one with the longest way walks at cruise and nobody creeps
 *  the last steps in slow motion. Each hero's legs follow his own ground (campWalk). */
function campSitBlend(s,dt){
 const target=(extCampAmount(s).amt>.98&&!s.walking&&!EXP.combat)?1:0,n=partyHeroes().length;
 let far=40; for(let i=0;i<n;i++)far=Math.max(far,Math.abs(campHeroPos(i,n,1).x-partyPos(i).x));
 const T=TUNE.expedition,rate=T.stepLen*L.sprite*T.cadence/far/1.5; // smoothstep peaks at 1.5x the mean speed
 const lin=s.campLin==null?(s.campSit||0):s.campLin;
 s.campLin=target>lin?Math.min(target,lin+rate*dt):Math.max(target,lin-rate*dt);
 s.campSitT=target; s.campSit=s.campLin*s.campLin*(3-2*s.campLin);
 return s.campSit;
}

/** The colour a camp's evening lays over the whole landscape. */
function extCampWash(ctx,s,{amt,camp}){ const w=CAMP_MOODS[(Math.max(1,camp)-1)%CAMP_MOODS.length].wash;
 const c=i=>`rgba(${w[i][0]},${w[i][1]},${w[i][2]},${w[i][3]*amt})`,gy=partyPos(0).y+8*clamp(L.walk/272,.52,1.08);
 const wash=ctx.createLinearGradient(0,L.stageTop,0,gy); wash.addColorStop(0,c(0)); wash.addColorStop(.7,c(1)); wash.addColorStop(1,c(2));
 ctx.fillStyle=wash; ctx.fillRect(-VW,-240,VW*3,VH+480); }
/** Gothic camp signpost standard: forged-iron spike finial, notched crimson swallowtail banner, pine bough & iron ward bell. */
function extCampSignDressing(ctx,t,postX,topY,camp){ const sway=reducedMotion()?0:Math.sin(t*1.5)*2.2,py=Math.max(topY-32,L.stageTop+8);
 still(ctx,'camp.mast',String(topY-py),postX-8,py-16,42,topY-py+44,g=>campMast(g,postX,topY,py));
 ctx.save(); ctx.translate(postX,py); ctx.scale(1+sway/44,1); // the wind plays with its end
 sheetLay(ctx,'camp.pennant',-1,-6,52,31,campPennant); ctx.restore();
 still(ctx,'camp.no',String(camp||''),postX+1,py-1,32,22,g=>{ g.fillStyle='#fff0be'; g.font='700 12.5px Cinzel,serif'; g.textAlign='center';
  g.fillText(String(camp||''),postX+17,py+14.5); });
}
function campPennant(g){ const c=g.createLinearGradient(0,0,44,22); c.addColorStop(0,'#6e2022'); c.addColorStop(1,'#3a1014');
 g.fillStyle=c; g.strokeStyle='#05070c'; g.lineWidth=2; g.beginPath(); g.moveTo(1,-2); g.lineTo(44,3); g.lineTo(35,10);
 g.lineTo(43,18); g.lineTo(1,21); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle='rgba(216,176,96,.78)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(3,1.5); g.lineTo(36,5);
 g.moveTo(3,18); g.lineTo(35,15.5); g.stroke(); }
/** What of the standard hangs still: the bough and the bell lashed to the collar, and the iron spear. */
function campMast(ctx,postX,topY,py){
 ctx.strokeStyle='#05070c'; ctx.fillStyle='#193244'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.moveTo(postX+6,topY+11); ctx.quadraticCurveTo(postX+22,topY+4,postX+28,topY+15);
 ctx.quadraticCurveTo(postX+16,topY+18,postX+6,topY+14); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#b8944c'; ctx.beginPath(); ctx.moveTo(postX+17,topY+15); ctx.lineTo(postX+21,topY+23);
 ctx.lineTo(postX+13,topY+23); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#0d1118'; ctx.lineWidth=2.8; ctx.beginPath(); ctx.moveTo(postX,topY); ctx.lineTo(postX,py-7); ctx.stroke();
 ctx.fillStyle='#26303e'; ctx.beginPath(); ctx.moveTo(postX,py-13); ctx.lineTo(postX-3.5,py-5); ctx.lineTo(postX+3.5,py-5);
 ctx.closePath(); ctx.fill(); }

function extCampAmount(s){
 const none={amt:0,off:0,camp:0};
 if(!EXP||!EXP.map||EXP.combat)return none;
 const camp=id=>{ const r=EXP.map.rooms[id]; return r&&r.type==='milestone'?(r.camp||1):0; };
 const tr=s.transit;
 if(!tr)return camp(EXP.room)&&!EXP.roadLeg?{amt:1,off:s.doorOff||0,camp:camp(EXP.room)}:none;
 const trav=tr.travelled||0,p=clamp(trav/Math.max(1,tr.dist||1),0,1),e=p*p*(3-2*p);
 if(tr.enterRoom&&camp(tr.to))return {amt:e,off:(tr.dist||0)-trav,camp:camp(tr.to)};
 if(!tr.leaveRoadObj&&camp(tr.from))return {amt:1-e,off:(tr.door0||0)-trav,camp:camp(tr.from)};
 return none;
}

const CAMP_MOODS=[
 {wash:[[82,32,28,.34],[176,84,28,.3],[232,136,48,.24]]},
 {wash:[[132,66,98,.32],[216,120,92,.28],[248,184,120,.24]]},
 {wash:[[16,60,68,.32],[56,92,68,.16],[204,120,50,.22]],aurora:true}
];
function campAurora(ctx,t,amt){ if(reducedMotion())t=0; ctx.save(); ctx.globalCompositeOperation='screen';
 AURORA.forEach((c,b)=>{ ctx.globalAlpha=amt*(.8+.2*Math.sin(t*(.31+b*.09)+b*2));
  sumScroll(ctx,campAuroraTile(b),t*(7+b*5)*(b%2?-1:1)+b*330,1,L.stageTop-40+b*30,.5); });
 ctx.restore(); }
const AURORA=['70,235,165','100,215,205','120,150,235'];
/** One curtain of the northern lights: rays of uneven length over a waving foot, soft on every side; it meets itself at the ends. */
function campAuroraTile(b){ return sumKept('aurora|'+b,1200,170,(q,w,H)=>{ const T=6.2832/w,c=AURORA[b];
 for(let x=0;x<w;x+=2){ const a=x*T,ray=.5+.3*Math.sin(a*23+b)*Math.sin(a*5+b*2)+.2*Math.sin(a*41+b*3),
   foot=H*(.78+.1*Math.sin(a*2+b*1.7)+.045*Math.sin(a*5+b)),top=foot-H*(.42+.24*ray),
   I=(.34+.3*ray)*(.55+.45*Math.sin(a*3+b*2.1)),g=q.createLinearGradient(0,top,0,foot+18);
  for(const [at,k] of [[0,0],[.35,.22],[.68,.72],[.82,1],[.91,.55],[1,0]])g.addColorStop(at,`rgba(${c},${(I*k).toFixed(3)})`);
  q.fillStyle=g; q.fillRect(x,top,2,foot+18-top); } },.5); }
function extCampAtmosphere(ctx,t,s,dt,{amt,camp},dim){ if(amt<=.01)return;
 const mood=CAMP_MOODS[(Math.max(1,camp)-1)%CAMP_MOODS.length];
 const k=clamp(L.sprite/272,.52,1.08),gy=partyPos(0).y+8*k,fx=extCampFireX(s),rm=reducedMotion();
 const fl=rm?1:.9+.1*Math.sin(t*7.4)+.05*Math.sin(t*12.1);
 ctx.save();
 if(mood.aurora)campAurora(ctx,t,amt);
 ctx.globalCompositeOperation='screen'; ctx.globalAlpha=dim(fx,gy);
 softGlow(ctx,'0:255,196,110:1 .5:255,140,60:.33 1:255,120,40:0',fx,gy+4,340*k,68*k,.72*amt*fl);
 ctx.save(); ctx.beginPath(); ctx.rect(fx-380*k,gy-440*k,760*k,470*k); ctx.clip();
 softGlow(ctx,'0:255,160,80:1 1:255,120,50:0',fx,gy-70*k,360*k,360*k,.42*amt*fl); ctx.restore();
 const glow=ctx.globalAlpha; if(!rm)for(let i=0;i<18;i++){
  const ph=(t*.28+extHash(i*5.3))%1,ex=fx+(extHash(i*3.1)-.5)*84*k+Math.sin(t*1.6+i*2)*16*ph*k;
  ctx.globalAlpha=glow*(1-ph)*.9*amt;
  fxDot(ctx,`255,${150+Math.round(extHash(i)*3)*23},70`,ex,gy-34*k-ph*230*k,(1.1+extHash(i*7.7)*1.5)*(1-ph*.5));
 }
 ctx.restore();
 if(amt>.3&&dt>0){
  const R2=230*k*amt;
  for(const p of s.particles)if(p.snow&&Math.abs(p.x-fx)<R2&&p.y<gy+14)p.life-=dt*5;
 }
}
