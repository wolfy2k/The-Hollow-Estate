/* The Hollow Estate · js/scene-exterior-camp.js
   Canvas art for Endless Path camps: a gothic wilderness sanctuary with a crackling hearth in its own
   clearing, patched shelter tents, stacked expedition gear, a harnessed draft horse hitched to the
   waiting village carriage, and a wrought-iron camp standard on the signpost.
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
const campArt=(ctx,name,x,y)=>propPic(ctx,'camp',name,x,y);
/** Camp prop: the waiting coach and its horse (tap target), shelter tents, stacked gear; from camp 5 a palisade, from 10 a lookout. */
function extPropCamp(ctx,t,x,y,camp=1){ const big=camp>=10?3:camp>=5?2:camp>=3?1:0,rm=reducedMotion();
 if(big>2){ campArt(ctx,'tower',x+112,y-10); ctx.save(); ctx.globalAlpha*=.8+.2*(rm?0:Math.sin(t*3));
  campArt(ctx,'tower.lit',x+112,y-10); ctx.restore(); }
 if(big>1){ campArt(ctx,'palisade',x-54,y-12); for(const tx of [x-250,x+142])pFlame(ctx,t,tx,y-122,1.8,tx,58); }
 if(big)campArt(ctx,'tent2',x-306,y-8);
 campArt(ctx,'tent',x-236,y-3); ctx.save(); ctx.globalAlpha*=.8+.14*(rm?0:Math.sin(t*5.3)+.4*Math.sin(t*8.9)); // somebody sits up in it
 campArt(ctx,'tent.lit',x-236,y-3); ctx.restore();
 campArt(ctx,'gear',x-176,y-5); extSnowBase(ctx,x-222,y+3,106,12);
 campHorse(ctx,t,x-128,y-1); campCoach(ctx,t,x+16,y); }
/** The horse in the shafts: its head nods, its breath steams. */
function campHorse(ctx,t,x,y){ campArt(ctx,'horse',x,y); const rm=reducedMotion();
 ctx.save(); ctx.translate(x-42,y-111); ctx.rotate(rm?0:Math.sin(t*1.5)*.034); campArt(ctx,'horse.head',42,111);
 if(!rm){ const ph=(t*.38)%1,r=3+ph*7; softGlow(ctx,'0:226,238,252:1 1:226,238,252:0',-40-ph*16,8-ph*8,r,r,(1-ph)*.5); }
 ctx.restore(); }
/** The estate's coach, lamp and windows lit. */
function campCoach(ctx,t,x,y){ const wg=.8+.18*(reducedMotion()?0:Math.sin(t*3.1)); campArt(ctx,'camp',x,y);
 ctx.save(); ctx.globalAlpha*=wg; campArt(ctx,'camp.lit',x,y); ctx.globalAlpha/=wg; ctx.globalCompositeOperation='screen';
 softGlow(ctx,'0:255,212,122:1 1:255,168,66:0',x-44,y-94,64*wg,64*wg,.74);
 softGlow(ctx,'0:255,190,100:1 1:255,150,60:0',x+14,y-86,46,40,.34*wg);
 ctx.restore(); extSnowBase(ctx,x-18,y+5,126,16); }

/** The party's campfire hearth in its own clearing ahead of the party: bench behind, stone ring and tripod pot
 *  (the lantern stands where its bearer sets it down: exploreLantern). */
function extCampPartyFire(ctx,t,s){
 const {amt}=extCampAmount(s); if(amt<=.02)return;
 const hs=partyHeroes(); if(!hs.length)return;
 const k=clamp(L.sprite/272,.52,1.08),fx=extCampFireX(s),gy=partyPos(0).y+14*k;
 if(fx<-200||fx>VW+200)return;
 sceneLight(fx,gy-40*k,360*k,230*k,amt);
 ctx.save();
 softGlow(ctx,'0:3,6,12:1 1:3,6,12:0',fx,gy+2,52*k,10*k,.6); roomPiece(ctx,'camp','bench',fx,gy-7*k,100*k);
 roadFire(ctx,t,fx,gy,1.22*k); roomPiece(ctx,'camp','tripod',fx,gy+3*k,100*k);
 if(!reducedMotion()){
  for(let i=0;i<3;i++){ const ph=(t*.4+i/3)%1,r=(3+ph*7)*k;
   softGlow(ctx,'0:230,238,248:1 .94:230,238,248:1 1:230,238,248:0',fx+Math.sin(t+i*2+ph*4)*7*k,gy-70*k-ph*60*k,r,r,amt*(1-ph)*.34); }
 }
 ctx.restore();
}

function extCampFireX(s){ return campFireX()+extCampAmount(s).off; }

/** The colour a camp's evening lays over the whole landscape. */
function extCampWash(ctx,s,{amt,camp}){ const w=CAMP_MOODS[(Math.max(1,camp)-1)%CAMP_MOODS.length].wash;
 const c=i=>`rgba(${w[i][0]},${w[i][1]},${w[i][2]},${w[i][3]*amt})`,gy=partyPos(0).y+8*clamp(L.walk/272,.52,1.08);
 const wash=ctx.createLinearGradient(0,L.stageTop,0,gy); wash.addColorStop(0,c(0)); wash.addColorStop(.7,c(1)); wash.addColorStop(1,c(2));
 ctx.fillStyle=wash; ctx.fillRect(-VW,-240,VW*3,VH+480); }
/** Gothic camp signpost standard: forged-iron spike finial, notched crimson swallowtail banner, pine bough & iron ward bell. */
function extCampSignDressing(ctx,t,postX,topY,camp){ const sway=reducedMotion()?0:Math.sin(t*1.5)*2.2,py=Math.max(topY-32,L.stageTop+8);
 still(ctx,'camp.mast',String(topY-py),postX-8,py-18,60,topY-py+54,g=>campMast(g,postX,topY,py));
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
/** What of the standard hangs still: the bough with its bell tied to the post, and the iron spear. */
function campMast(ctx,postX,topY,py){ roomPiece(ctx,'sign','bough',postX+7,topY+15,50);
 for(const [c,w] of [['#05070c',3.6],['#3c4654',1.4]]){ ctx.strokeStyle=c; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(postX,topY-2);
  ctx.lineTo(postX,py-7); ctx.stroke(); }
 ctx.fillStyle='#4a5666'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(postX,py-15);
 ctx.lineTo(postX-3.8,py-5); ctx.lineTo(postX+3.8,py-5); ctx.closePath(); ctx.fill(); ctx.stroke(); }

function extCampAmount(s){
 const none={amt:0,off:0,camp:0};
 if(!EXP||!EXP.map||EXP.combat)return none;
 const tr=s.transit;
 if(!tr)return campOf(EXP.room)&&!EXP.roadLeg?{amt:1,off:s.doorOff||0,camp:campOf(EXP.room)}:none;
 const trav=tr.travelled||0,p=clamp(trav/Math.max(1,tr.dist||1),0,1),e=p*p*(3-2*p);
 if(tr.enterRoom&&campOf(tr.to))return {amt:e,off:(tr.dist||0)-trav,camp:campOf(tr.to)};
 if(!tr.leaveRoadObj&&campOf(tr.from))return {amt:1-e,off:(tr.door0||0)-trav,camp:campOf(tr.from)};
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
