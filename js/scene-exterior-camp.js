/* The Hollow Estate — Ještěd · js/scene-exterior-camp.js
   Canvas art for Endless Path camps: a snow-bound tent camp with a crackling campfire (the tap target),
   and the camp's signpost dressing (bunting + numbered pennant) so a camp reads differently from a plain crossroads.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** One canvas tent: dark canvas flanks, lit doorway, snow ridge. (x,y) = ground centre, w = half width, h = height. */
function campTent(ctx,x,y,w,h,col,lit){
 const g=ctx.createLinearGradient(x-w,y-h,x+w,y);
 g.addColorStop(0,col[0]); g.addColorStop(.55,col[1]); g.addColorStop(1,col[2]);
 ctx.fillStyle=g; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(x-w,y); ctx.lineTo(x,y-h); ctx.lineTo(x+w,y); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle=lit?'rgba(255,190,96,.78)':'#0a0e16';   // doorway, warm when the fire reaches it
 ctx.beginPath(); ctx.moveTo(x-w*.22,y); ctx.lineTo(x,y-h*.52); ctx.lineTo(x+w*.22,y); ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(8,10,14,.9)'; ctx.lineWidth=1.4; ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.88)';                 // snow along the ridge and shoulders
 ctx.beginPath(); ctx.moveTo(x-w*.34,y-h*.66); ctx.lineTo(x,y-h-1); ctx.lineTo(x+w*.34,y-h*.66);
 ctx.quadraticCurveTo(x,y-h*.62,x-w*.34,y-h*.66); ctx.fill();
 ctx.strokeStyle='#150e08'; ctx.lineWidth=2.4;           // ridge pole tip
 ctx.beginPath(); ctx.moveTo(x,y-h); ctx.lineTo(x,y-h-12); ctx.stroke();
}
/** Stone-ringed campfire with crossed logs, glow and flicker. (x,y) = ground centre, sc = size factor. */
function campFire(ctx,t,x,y,sc){
 ctx.save(); ctx.translate(x,y); ctx.scale(sc,sc);
 const fl=.86+.16*(reducedMotion()?0:Math.sin(t*7.4)+.5*Math.sin(t*12.1));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(0,-24,4,0,-24,138*fl);
 fg.addColorStop(0,'rgba(255,210,112,.9)'); fg.addColorStop(.45,'rgba(255,128,48,.4)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(0,-24,138*fl,0,6.283); ctx.fill(); ctx.restore();
 for(let i=0;i<7;i++){
  const a=Math.PI*(.1+i*.133);
  ctx.fillStyle='#56677c'; ctx.strokeStyle='#070a10'; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.ellipse(Math.cos(a)*19,-2+Math.sin(a)*3,6.5,4.2,0,0,6.283); ctx.fill(); ctx.stroke();
 }
 ctx.strokeStyle='#2a1a0e'; ctx.lineWidth=5; ctx.lineCap='round';
 ctx.beginPath(); ctx.moveTo(-14,-3); ctx.lineTo(13,-11); ctx.moveTo(14,-3); ctx.lineTo(-13,-11); ctx.stroke();
 ctx.fillStyle='#ff8a34'; ctx.beginPath(); ctx.moveTo(-17,-8); ctx.quadraticCurveTo(-2,-62*fl,17,-8); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#ffe286'; ctx.beginPath(); ctx.moveTo(-9,-8); ctx.quadraticCurveTo(0,-40*fl,9,-8); ctx.closePath(); ctx.fill();
 ctx.restore();
}
/** Upright village carriage waiting to take the party home: lit lantern, crest, spoked wheels, empty shafts. */
function campCarriage(ctx,t,x,y){
 ctx.save();
 ctx.fillStyle='#2d1e11'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;                  // shafts pointing back toward the village
 ctx.beginPath(); ctx.moveTo(x-112,y-22); ctx.lineTo(x-58,y-38); ctx.lineTo(x-58,y-30); ctx.lineTo(x-112,y-16); ctx.closePath(); ctx.fill(); ctx.stroke();
 const cg=ctx.createLinearGradient(x-70,y-150,x+70,y-30);
 cg.addColorStop(0,'#5a3c22'); cg.addColorStop(.5,'#33200f'); cg.addColorStop(1,'#170e07');
 ctx.fillStyle=cg; ctx.lineWidth=2.6;
 ctx.beginPath(); ctx.moveTo(x-66,y-30); ctx.quadraticCurveTo(x-76,y-78,x-70,y-122);
 ctx.quadraticCurveTo(x,y-152,x+70,y-122); ctx.quadraticCurveTo(x+76,y-78,x+66,y-30); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#1d1510'; ctx.beginPath(); ctx.moveTo(x-74,y-118); ctx.quadraticCurveTo(x,y-156,x+74,y-118);
 ctx.lineTo(x+70,y-110); ctx.quadraticCurveTo(x,y-142,x-70,y-110); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.9)'; ctx.beginPath(); ctx.moveTo(x-60,y-126); ctx.quadraticCurveTo(x,y-160,x+60,y-126);
 ctx.quadraticCurveTo(x,y-146,x-60,y-126); ctx.fill();                                   // roof snow
 ctx.strokeStyle='rgba(196,158,84,.7)'; ctx.lineWidth=2; ctx.strokeRect(x-32,y-104,64,66); // door panel
 const wg=.78+.2*(reducedMotion()?0:Math.sin(t*3.1));
 ctx.fillStyle=`rgba(255,200,110,${.55*wg})`; ctx.strokeStyle='#c29d52'; ctx.lineWidth=2.2; // warm lit window
 ctx.beginPath(); ctx.roundRect(x-22,y-98,44,30,4); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#b28d46'; ctx.beginPath(); ctx.moveTo(x,y-62); ctx.lineTo(x+8,y-53); ctx.lineTo(x,y-44); ctx.lineTo(x-8,y-53); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#242a34'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6; ctx.fillRect(x+54,y-104,12,18); ctx.strokeRect(x+54,y-104,12,18);
 ctx.save(); ctx.globalCompositeOperation='screen';                                    // coach-lamp glow
 const lg=ctx.createRadialGradient(x+60,y-95,2,x+60,y-95,58*wg); lg.addColorStop(0,'rgba(255,208,118,.7)'); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(x+60,y-95,58*wg,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#242a34'; ctx.fillRect(x+55,y-102,10,14); ctx.fillStyle=`rgba(255,220,134,${.9*wg})`; ctx.fillRect(x+57,y-99,6,9);
 extWheel(ctx,x-44,y-24,30,10); extWheel(ctx,x+46,y-24,30,10);
 ctx.restore(); extSnowBase(ctx,x,y,104,15);
}
/** Sharpened log palisade with two torches (camp 5+). Drawn behind everything else. */
function campPalisade(ctx,t,x0,x1,y){
 const n=Math.max(2,Math.round((x1-x0)/26));
 for(let i=0;i<=n;i++){
  const px=x0+(x1-x0)*i/n,h=50+((i*37)%5)*4;
  ctx.fillStyle=i%2?'#2f2113':'#3c2a18'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(px-9,y); ctx.lineTo(px-9,y-h+14); ctx.lineTo(px,y-h); ctx.lineTo(px+9,y-h+14); ctx.lineTo(px+9,y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle='rgba(226,240,254,.8)'; ctx.fillRect(px-8,y-h+13,16,3);
 }
 for(const tx of [x0+14,x1-14]){                                          // torches on the end posts
  const fl=.8+.2*(reducedMotion()?0:Math.sin(t*9+tx));
  ctx.fillStyle='#ff9a3c'; ctx.beginPath(); ctx.ellipse(tx,y-72,4.5,8*fl,0,0,6.283); ctx.fill();
  ctx.strokeStyle='#2a1a0e'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(tx,y-64); ctx.lineTo(tx,y-50); ctx.stroke();
 }
}
/** Timber watchtower with a lit lookout (camp 10+). */
function campWatchtower(ctx,t,x,y){
 ctx.strokeStyle='#05070c'; ctx.lineWidth=2; ctx.fillStyle='#34240f';
 for(const lx of [-22,22]){ ctx.beginPath(); ctx.moveTo(x+lx*1.3,y); ctx.lineTo(x+lx*.8,y-150); ctx.lineTo(x+lx*.8+7,y-150); ctx.lineTo(x+lx*1.3+8,y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
 ctx.strokeStyle='#241810'; ctx.lineWidth=3;
 ctx.beginPath(); ctx.moveTo(x-26,y-30); ctx.lineTo(x+22,y-100); ctx.moveTo(x+26,y-30); ctx.lineTo(x-22,y-100); ctx.stroke();
 ctx.fillStyle='#2a1c10'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2; ctx.fillRect(x-34,y-190,68,42); ctx.strokeRect(x-34,y-190,68,42);
 ctx.fillStyle=`rgba(255,200,110,${.7+.2*(reducedMotion()?0:Math.sin(t*3))})`; ctx.fillRect(x-20,y-180,40,20);
 ctx.fillStyle='#1d1510'; ctx.beginPath(); ctx.moveTo(x-42,y-190); ctx.lineTo(x,y-222); ctx.lineTo(x+42,y-190); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(226,240,254,.88)'; ctx.beginPath(); ctx.moveTo(x-38,y-192); ctx.lineTo(x,y-220); ctx.lineTo(x+38,y-192); ctx.lineTo(x,y-204); ctx.fill();
}
/** A sleeper under a blanket beside the tent, with drifting "z"s. */
function campSleeper(ctx,t,x,y){
 ctx.fillStyle='#3a4a60'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.ellipse(x,y-7,32,10,0,Math.PI,0); ctx.lineTo(x+32,y); ctx.lineTo(x-32,y); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#caa97a'; ctx.beginPath(); ctx.arc(x-30,y-6,6,0,6.283); ctx.fill(); ctx.stroke();
 if(reducedMotion())return;
 ctx.fillStyle='rgba(235,225,200,.8)'; ctx.font='700 13px Cinzel,serif'; ctx.textAlign='center';
 for(let i=0;i<2;i++){ const ph=(t*.35+i*.5)%1; ctx.globalAlpha=(1-ph)*.8; ctx.fillText('z',x-30+ph*16,y-20-ph*30); }
 ctx.globalAlpha=1;
}
/** Camp prop: a waiting village carriage (the tap target) with tents, a sleeper and — by camp number — palisade and watchtower. */
function extPropCamp(ctx,t,x,y,camp=1){
 ctx.save();
 if(camp>=10)campWatchtower(ctx,t,x+104,y-10);
 if(camp>=5)campPalisade(ctx,t,x-166,x+130,y-12);
 if(camp>=3)campTent(ctx,x-262,y-2,40,70,['#4a5668','#2c3644','#141a22'],false);
 campTent(ctx,x-196,y-2,44,78,['#6b5a44','#3d3224','#1b1510'],true);
 campSleeper(ctx,t,x-128,y);
 ctx.restore(); extSnowBase(ctx,x-170,y,110,12);
 campCarriage(ctx,t,x,y);
}
/** The party's own fire: in front of the seated heroes, an iron tripod and steaming pot over it. Anchored in the world, so it scrolls in with the camp. */
function extCampPartyFire(ctx,t,s){
 const {amt}=extCampAmount(s); if(amt<=.02)return;
 const hs=partyHeroes(); if(!hs.length)return;
 const k=clamp(L.sprite/272,.52,1.08),fx=extCampFireX(s),gy=partyPos(0).y+16*k;
 if(fx<-200||fx>VW+200)return;
 ctx.save();
 ctx.fillStyle='rgba(3,6,12,.5)'; ctx.beginPath(); ctx.ellipse(fx,gy+2,46*k,8*k,0,0,6.283); ctx.fill();
 campBench(ctx,fx+62*k,fx+176*k,gy-2*k,18*k,1);
 campLanternProp(ctx,t,fx+138*k,gy-1*k,k,clamp((s.campSit||0)*1.4,0,1));
 campFire(ctx,t,fx,gy,1.25*k);
 ctx.strokeStyle='#161b24'; ctx.lineWidth=3*k; ctx.lineCap='round';          // tripod and pot
 ctx.beginPath(); ctx.moveTo(fx-30*k,gy); ctx.lineTo(fx,gy-84*k); ctx.lineTo(fx+30*k,gy); ctx.moveTo(fx,gy-84*k); ctx.lineTo(fx,gy-68*k); ctx.stroke();
 ctx.fillStyle='#1a2029'; ctx.beginPath(); ctx.ellipse(fx,gy-60*k,13*k,10*k,0,0,Math.PI); ctx.lineTo(fx-13*k,gy-66*k); ctx.lineTo(fx+13*k,gy-66*k); ctx.fill();
 if(!reducedMotion()){
  ctx.fillStyle='rgba(230,238,248,1)';
  for(let i=0;i<3;i++){ const ph=(t*.4+i/3)%1;
   ctx.globalAlpha=amt*(1-ph)*.34; ctx.beginPath(); ctx.arc(fx+Math.sin(t+i*2+ph*4)*7*k,gy-70*k-ph*60*k,(3+ph*7)*k,0,6.283); ctx.fill(); }
 }
 ctx.restore();
}
/** One long felled log the whole party sits on: round cut ends with growth rings, bark furrows, a knot and a snow cap.
    x0..x1 = left/right extent, top = y of its upper edge, h = trunk diameter. */
function campBench(ctx,x0,x1,top,h,alpha){
 ctx.save(); ctx.globalAlpha*=alpha;
 const r=h/2,cy=top+r;
 ctx.fillStyle='rgba(3,6,12,.5)'; ctx.beginPath(); ctx.ellipse((x0+x1)/2,top+h+2,(x1-x0)/2+r,h*.2,0,0,6.283); ctx.fill();
 const g=ctx.createLinearGradient(0,top,0,top+h);                       // round trunk shading: lit top, dark underside
 g.addColorStop(0,'#8a6038'); g.addColorStop(.3,'#5e4026'); g.addColorStop(.75,'#3a2716'); g.addColorStop(1,'#1c120a');
 ctx.fillStyle=g; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(x0,top); ctx.lineTo(x1,top); ctx.ellipse(x1,cy,r*.42,r,0,-Math.PI/2,Math.PI/2);
 ctx.lineTo(x0,top+h); ctx.ellipse(x0,cy,r*.42,r,0,Math.PI/2,Math.PI*1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(12,7,3,.55)'; ctx.lineWidth=1.3;                 // bark furrows
 for(let x=x0+14;x<x1-10;x+=17+((x*13)%9)){ const y=top+r*.35+((x*7)%11)*r*.1;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+9+((x*3)%7),y+r*.1); ctx.stroke(); }
 ctx.fillStyle='#2a1a0e'; ctx.beginPath(); ctx.ellipse(x0+(x1-x0)*.37,cy+r*.12,r*.2,r*.13,0,0,6.283); ctx.fill();   // knot
 for(const ex of [x0,x1]){                                              // cut ends: pale wood with rings
  ctx.fillStyle='#b78a55'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.ellipse(ex,cy,r*.42,r,0,0,6.283); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='rgba(92,58,28,.8)'; ctx.lineWidth=1.1;
  for(let k=.7;k>.2;k-=.25){ ctx.beginPath(); ctx.ellipse(ex,cy,r*.42*k,r*k,0,0,6.283); ctx.stroke(); }
 }
 ctx.fillStyle='rgba(226,240,254,.82)'; ctx.beginPath(); ctx.moveTo(x0+r*.3,top+1);   // snow along the top
 ctx.quadraticCurveTo((x0+x1)/2,top-5,x1-r*.3,top+1); ctx.lineTo(x1-r*.3,top+5); ctx.quadraticCurveTo((x0+x1)/2,top+1,x0+r*.3,top+5); ctx.fill();
 ctx.restore();
}
/** Hero i of n: its normal party spot, blended (sit = 0..1) toward a half circle around the camp fire.
    The two left heroes face right, the two right heroes face left; inner heroes stand further back, outer ones step forward. */
function campHeroPos(i,n,sit){
 const p=partyPos(i),out={x:p.x,y:p.y,scale:p.scale,flip:false};
 if(!(sit>0)||n<1)return out;
 const sp=n>1?Math.abs(partyPos(0).x-partyPos(1).x):L.spacing*.94;
 const j=n-1-i,t=j-(n-1)/2,m=Math.max(1,(n-1)/2),sg=Math.sign(t);
 const tx=campFireX()+(t*(PORTRAIT?1:1.05)+sg*(PORTRAIT?.12:.2))*sp,inner=1-Math.abs(t)/m;
 out.x=p.x+(tx-p.x)*sit; out.y=p.y+(14*(1-inner)-9*inner)*sit; out.scale=p.scale*(1+(.05*(1-inner)-.04*inner)*sit);
 out.flip=sit>.5&&t>0;
 return out;
}
/** Standing hand lantern put down on the log beside the fire (the heroes' own lantern fades out as they gather). */
function campLanternProp(ctx,t,x,y,k,alpha){
 const gl=.8+.2*(reducedMotion()?0:Math.sin(t*3.3));
 ctx.save(); ctx.globalAlpha*=alpha;
 ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(x,y-12*k,2,x,y-12*k,48*k); g.addColorStop(0,`rgba(255,200,100,${.5*gl})`); g.addColorStop(1,'rgba(255,150,50,0)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y-12*k,48*k,0,6.283); ctx.fill();
 ctx.globalCompositeOperation='source-over';
 ctx.fillStyle='rgba(36,23,8,.95)'; ctx.strokeStyle='rgba(201,164,92,.9)'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.moveTo(x-7*k,y-24*k); ctx.lineTo(x+7*k,y-24*k); ctx.lineTo(x+5*k,y); ctx.lineTo(x-5*k,y); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle=`rgba(255,215,130,${.9*gl})`; ctx.fillRect(x-3.4*k,y-20*k,6.8*k,15*k);
 ctx.restore();
}
/** Where the camp fire finally stands: a little ahead (right) of the party's resting row, which walks over to it. */
function campFireX(){
 const n=partyHeroes().length||1; let sum=0; for(let i=0;i<n;i++)sum+=partyPos(i).x;
 return sum/n+(PORTRAIT?0:VW*.04);
}
/** The fire belongs to the world: it scrolls in with the camp on arrival and away again on departure. */
function extCampFireX(s){ return campFireX()+extCampAmount(s).off; }
/** Gather blend 0..1: once the camp is reached and the world has stopped, the party walks over to the fire and forms the circle. */
function campSitBlend(s,dt){
 const target=(extCampAmount(s).amt>.98&&!s.walking&&!EXP.combat)?1:0;
 s.campSit=(s.campSit||0)+(target-(s.campSit||0))*Math.min(1,dt*1.5);
 if(Math.abs(target-s.campSit)<.01)s.campSit=target;
 if(s.campSit>.02&&s.campSit<.98&&!reducedMotion())s.walkPhase+=dt*8; // the heroes stride while they cross over
 return s.campSit;
}
/** Camp signpost extras: a bunting rope from the post and a numbered pennant, so camps read at a glance. */
function extCampSignDressing(ctx,t,postX,topY,camp){
 ctx.save();
 const sway=reducedMotion()?0:Math.sin(t*1.6)*2.5;
 ctx.strokeStyle='#241810'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.moveTo(postX+8,topY+6); ctx.quadraticCurveTo(postX+34,topY+20+sway,postX+58,topY+8); ctx.stroke();
 const flags=['#a8342c','#d6a23a','#3f7f8c'];
 flags.forEach((c,i)=>{ const fx=postX+18+i*13,fy=topY+14+Math.sin(i*1.1)*3.5+sway*.4;
  ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(fx-4.5,fy); ctx.lineTo(fx+4.5,fy); ctx.lineTo(fx,fy+11); ctx.closePath(); ctx.fill(); });
 const px=postX-4,py=Math.max(topY-30,L.stageTop+8);                            // pennant on a short mast above the post
 ctx.strokeStyle='#150e08'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(postX,topY); ctx.lineTo(postX,py-4); ctx.stroke();
 ctx.fillStyle='#7c2a24'; ctx.strokeStyle='#e8c36a'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.moveTo(postX,py-2); ctx.lineTo(postX+38+sway,py+8); ctx.lineTo(postX,py+22); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#fff1bc'; ctx.font='700 13px Cinzel,serif'; ctx.textAlign='center';
 ctx.fillText(String(camp||''),px+14,py+15);
 ctx.restore();
}
/** How "at camp" the scene is (0..1) and the world-space x offset of the camp prop, incl. the walk in/out of a camp. */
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
/** Mood per camp number: dusk, dawn, aurora (repeats). Wash stops are [top, middle, horizon] rgb + alpha. */
const CAMP_MOODS=[
 {wash:[[92,36,30,.36],[190,92,30,.34],[240,140,50,.26]]},                  // dusk amber
 {wash:[[150,76,110,.34],[236,134,104,.32],[255,196,130,.28]]},             // dawn rose-gold
 {wash:[[16,64,70,.34],[60,96,70,.16],[210,124,52,.22]],aurora:true}        // aurora night
];
/** Slow green-teal aurora ribbons across the upper sky (aurora camps only). */
function campAurora(ctx,t,amt){
 ctx.save(); ctx.globalCompositeOperation='screen';
 for(let b=0;b<3;b++){
  const y0=L.stageTop+30+b*34,drift=reducedMotion()?0:t*(.18+b*.07);
  const g=ctx.createLinearGradient(0,y0-40,0,y0+70);
  g.addColorStop(0,'rgba(80,255,190,0)'); g.addColorStop(.5,`rgba(${70+b*40},${230-b*30},${170+b*30},${.5*amt})`); g.addColorStop(1,'rgba(60,160,255,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(-40,y0+80);
  for(let x=-40;x<=VW+40;x+=40)ctx.lineTo(x,y0+Math.sin(x*.006+drift+b*1.7)*26+Math.sin(x*.017+drift*1.6)*8);
  ctx.lineTo(VW+40,y0+90); ctx.closePath(); ctx.fill();
 }
 ctx.restore();
}
/** Camp mood over the whole background: tinted grade (dusk / dawn / aurora by camp number), a firelit clearing around the
    party's fire, rising embers, and a sheltered patch where the snow stops falling. Fades with the walk in/out. */
function extCampAtmosphere(ctx,t,s,dt){
 const {amt,camp}=extCampAmount(s); if(amt<=.01)return;
 const mood=CAMP_MOODS[(Math.max(1,camp)-1)%CAMP_MOODS.length];
 const k=clamp(L.sprite/272,.52,1.08),gy=partyPos(0).y+8*k;
 const fx=extCampFireX(s),rm=reducedMotion();
 const fl=rm?1:.9+.1*Math.sin(t*7.4)+.05*Math.sin(t*12.1);
 ctx.save();
 const w=mood.wash,c=(i,m)=>`rgba(${w[i][0]},${w[i][1]},${w[i][2]},${w[i][3]*amt*m})`;
 const wash=ctx.createLinearGradient(0,L.stageTop,0,gy);
 wash.addColorStop(0,c(0,1)); wash.addColorStop(.7,c(1,1)); wash.addColorStop(1,c(2,1));
 ctx.fillStyle=wash; ctx.fillRect(-VW,-240,VW*3,VH+480);
 if(mood.aurora)campAurora(ctx,t,amt);
 ctx.globalCompositeOperation='screen';
 ctx.save(); ctx.translate(fx,gy+4); ctx.scale(1,.2);
 const cl=ctx.createRadialGradient(0,0,10,0,0,330*k);
 cl.addColorStop(0,`rgba(255,196,110,${.7*amt*fl})`); cl.addColorStop(.5,`rgba(255,140,60,${.22*amt})`); cl.addColorStop(1,'rgba(255,120,40,0)');
 ctx.fillStyle=cl; ctx.beginPath(); ctx.arc(0,0,330*k,0,6.283); ctx.fill(); ctx.restore();
 const sky=ctx.createRadialGradient(fx,gy-70*k,10,fx,gy-70*k,360*k);
 sky.addColorStop(0,`rgba(255,160,80,${.42*amt*fl})`); sky.addColorStop(1,'rgba(255,120,50,0)');
 ctx.fillStyle=sky; ctx.fillRect(fx-380*k,gy-440*k,760*k,470*k);
 if(!rm)for(let i=0;i<18;i++){
  const ph=(t*.28+extHash(i*5.3))%1,ex=fx+(extHash(i*3.1)-.5)*84*k+Math.sin(t*1.6+i*2)*16*ph*k;
  ctx.fillStyle=`rgba(255,${150+extHash(i)*70|0},70,${(1-ph)*.9*amt})`;
  ctx.beginPath(); ctx.arc(ex,gy-34*k-ph*230*k,(1.1+extHash(i*7.7)*1.5)*(1-ph*.5),0,6.283); ctx.fill();
 }
 ctx.restore();
 if(amt>.3&&dt>0){                                                      // the snow stops at the fire: flakes over it melt away
  const R2=230*k*amt;
  for(const p of s.particles)if(p.snow&&Math.abs(p.x-fx)<R2&&p.y<gy+14)p.life-=dt*5;
 }
}
