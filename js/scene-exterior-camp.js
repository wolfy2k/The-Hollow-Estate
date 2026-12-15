/* The Hollow Estate — Ještěd · js/scene-exterior-camp.js
   Canvas art for Endless Path camps: a snow-bound tent camp with a crackling campfire (the tap target),
   and the camp's signpost dressing (bunting + numbered pennant) so a camp reads differently from a plain crossroads.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** One canvas tent (baked art, see campTentArt). (x,y) = ground centre, w = half width, h = height. */
function campTent(ctx,x,y,w,h,col,lit,t=0){ campTentArt(ctx,t,x,y,w,h,col,lit); }
/** Campfire (live art, see campFireArt). (x,y) = ground centre, sc = size factor. */
function campFire(ctx,t,x,y,sc){ campFireArt(ctx,t,x,y,sc); }
/** Upright village carriage waiting to take the party home: baked body, live lamp and window light, spoked wheels. */
function campCarriage(ctx,t,x,y){
 const sp=campCarriageSprite(); ctx.drawImage(sp,x-130,y-172,sp.width/CAMP_PX,sp.height/CAMP_PX);
 const wg=.78+.2*(reducedMotion()?0:Math.sin(t*3.1));
 ctx.save();
 ctx.fillStyle=`rgba(255,200,110,${.55*wg})`; ctx.strokeStyle='#c29d52'; ctx.lineWidth=2.2; // warm lit window with drawn curtains
 ctx.beginPath(); ctx.roundRect(x-22,y-98,44,30,4); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(92,26,30,.85)';
 for(const sg of [-1,1]){ ctx.beginPath(); ctx.moveTo(x+sg*21,y-97); ctx.lineTo(x+sg*9,y-97); ctx.quadraticCurveTo(x+sg*13,y-84,x+sg*21,y-70); ctx.closePath(); ctx.fill(); }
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
 if(camp>=3)campTent(ctx,x-262,y-2,40,70,['#56627a','#2e3848','#141a22'],false,t);
 campTent(ctx,x-196,y-2,44,78,['#7a6548','#43362a','#1b1510'],true,t);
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
 sceneLight(fx,gy-40*k,360*k,230*k,amt);
 ctx.save();
 ctx.fillStyle='rgba(3,6,12,.5)'; ctx.beginPath(); ctx.ellipse(fx,gy+2,46*k,8*k,0,0,6.283); ctx.fill();
 campBench(ctx,fx+62*k,fx+176*k,gy-2*k,18*k,1);
 campLanternProp(ctx,t,fx+138*k,gy-1*k,k,clamp((s.campSit||0)*1.4,0,1));
 campFire(ctx,t,fx,gy,1.25*k);
 campTripod(ctx,fx,gy,k);
 if(!reducedMotion()){
  ctx.fillStyle='rgba(230,238,248,1)';
  for(let i=0;i<3;i++){ const ph=(t*.4+i/3)%1;
   ctx.globalAlpha=amt*(1-ph)*.34; ctx.beginPath(); ctx.arc(fx+Math.sin(t+i*2+ph*4)*7*k,gy-70*k-ph*60*k,(3+ph*7)*k,0,6.283); ctx.fill(); }
 }
 ctx.restore();
}
/** Iron tripod with a hanging pot over the party fire: dark iron, its fire-facing edges and the pot's belly lit from below. */
function campTripod(ctx,fx,gy,k){
 ctx.lineCap='round';
 for(const [lw,col] of [[3.4*k,'#12161d'],[1.2*k,'rgba(255,150,70,.55)']]){ ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.beginPath();
  ctx.moveTo(fx-32*k,gy+1); ctx.lineTo(fx,gy-86*k); ctx.lineTo(fx+30*k,gy+1);
  ctx.moveTo(fx+6*k,gy+3); ctx.lineTo(fx,gy-86*k); ctx.stroke(); }
 ctx.strokeStyle='#2a2f38'; ctx.lineWidth=1.4*k; ctx.setLineDash([2.2*k,1.6*k]);                    // chain
 ctx.beginPath(); ctx.moveTo(fx,gy-84*k); ctx.lineTo(fx,gy-70*k); ctx.stroke(); ctx.setLineDash([]);
 ctx.strokeStyle='#1b2028'; ctx.lineWidth=1.6*k; ctx.beginPath(); ctx.arc(fx,gy-63*k,12*k,Math.PI*1.1,Math.PI*1.9); ctx.stroke(); // bail
 const pg=ctx.createLinearGradient(0,gy-68*k,0,gy-48*k); pg.addColorStop(0,'#1d232c'); pg.addColorStop(.6,'#151a21');
 pg.addColorStop(1,'#a2502a');
 ctx.fillStyle=pg; ctx.strokeStyle='#07090d'; ctx.lineWidth=1.4*k;
 ctx.beginPath(); ctx.moveTo(fx-14*k,gy-66*k); ctx.bezierCurveTo(fx-16*k,gy-52*k,fx-8*k,gy-47*k,fx,gy-47*k);
 ctx.bezierCurveTo(fx+8*k,gy-47*k,fx+16*k,gy-52*k,fx+14*k,gy-66*k); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#0b0e13'; ctx.beginPath(); ctx.ellipse(fx,gy-66*k,14.5*k,3*k,0,0,6.283); ctx.fill();
 ctx.strokeStyle='rgba(200,210,225,.35)'; ctx.lineWidth=1*k;
 ctx.beginPath(); ctx.ellipse(fx,gy-66*k,14.5*k,3*k,0,Math.PI,6.283); ctx.stroke();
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
 // keep the road's left-to-right order around the fire: landscape puts rank 1 on the right, portrait on the left
 const j=PORTRAIT?i:n-1-i,t=j-(n-1)/2,m=Math.max(1,(n-1)/2),sg=Math.sign(t);
 const tx=campFireX()+(t*(PORTRAIT?1:1.05)+sg*(PORTRAIT?.12:.2))*sp,inner=1-Math.abs(t)/m;
 out.x=p.x+(tx-p.x)*sit; out.y=p.y+(14*(1-inner)-9*inner)*sit; out.scale=p.scale*(1+(.05*(1-inner)-.04*inner)*sit);
 out.flip=sit>.5&&t>0;
 return out;
}
/** Standing hand lantern put down on the log beside the fire (the heroes' own lantern fades out as they gather). */
/** The party's own lantern, set down on the snow by the fire: same lamp and light gauge as when it is carried. */
function campLanternProp(ctx,t,x,y,k,alpha){
 const rm=reducedMotion(),torchL=clamp((EXP?EXP.torch:100)/100,0,1),gl=.8+.2*(rm?0:Math.sin(t*3.3));
 const S=1.25,gy=y-15*S; // glass centre: the lamp's base (ly+15, scaled) stands on y
 ctx.save(); ctx.globalAlpha*=alpha;
 ctx.globalCompositeOperation='screen';
 const R=(40+18*torchL)*Math.max(k,.7),g=ctx.createRadialGradient(x,gy,2,x,gy,R);
 g.addColorStop(0,`rgba(255,200,100,${.5*gl*(.16+.84*torchL)})`); g.addColorStop(1,'rgba(255,150,50,0)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,gy,R,0,6.283); ctx.fill();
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
