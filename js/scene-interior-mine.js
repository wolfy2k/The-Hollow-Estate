/* The Hollow Estate · js/scene-interior-mine.js
   The Drowned Mine, drawn with the estate's perspective model (scene-interior.js): hewn rock walls, the timbered roof, rails and
   sleepers on the floor, timber-set doorways, and the live layer (mirror water, ripples, drips, glinting ore, the great wheel).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The party is in the mine. */
function mineOn(){ return intOn()&&place().narr==='mine'; }
/* Palettes: rock = wall colour, vein = ore colour, wood = timber, wet = share of the floor under water (0..1). */
Object.assign(INT_PAL,{
 adit:{rock:[92,98,110],vein:'170,205,225',wood:['#3d2c1f','#251a12','#5f4631'],wet:.22,ice:.9},
 drift:{rock:[78,80,88],vein:'120,214,214',wood:['#3a2a1e','#21170f','#5a412d'],wet:.45,ice:0},
 stope:{rock:[72,84,90],vein:'110,226,220',wood:['#38291d','#20160f','#57402c'],wet:.35,ice:0},
 orevault:{rock:[76,82,100],vein:'190,222,245',wood:['#33282a','#1c1516','#54424a'],wet:.12,ice:0},
 chapel:{rock:[98,88,78],vein:'240,206,140',wood:['#46301f','#291b11','#6d4c31'],wet:.1,ice:0},
 sump:{rock:[58,74,80],vein:'96,200,196',wood:['#2f2820','#191510','#4a3f31'],wet:1,ice:0},
 wheel:{rock:[70,74,92],vein:'150,225,235',wood:['#35291f','#1d1610','#564231'],wet:.8,ice:0}});
Object.assign(INT_ROOMS,{
 adit:{wall:['tallies','tools','sidedrift'],small:['lamp','sprags'],near:['cartnear','timbers'],lit:true},
 drift:{wall:['sidedrift','oreface','lagging','tools'],small:['lamp','sprags'],near:['spoil','timbers','cartnear'],lit:true},
 stope:{wall:['oreface','lagging','oreface','sidedrift'],small:['lamp','crystals'],near:['spoil','barrel'],lit:true},
 orevault:{wall:['bullion','oreface','bullion'],small:['lamp','crystals'],near:['ingots','crate'],lit:true},
 chapel:{wall:['altar','votives','lagging'],small:['lamp','votives'],near:['candles','candles'],lit:true},
 sump:{wall:['pump','sidedrift','oreface'],small:['sprags','crystals'],near:['timbers','barrel'],lit:false},
 wheel:{wall:['oreface','pump','oreface'],small:['lamp','crystals'],near:['spoil'],lit:true}});
/** Which look a chamber of the mine wears. */
function mineLook(r){ return{boss:'wheel',entrance:'adit',curio:'stope',treasure:'orevault',rest:'chapel',empty:'sump'}[r.type]||'drift'; }

/* ---- rock ---- */
/** The wall of a chamber: rock, seams of ore, seeping water, and the timbered roof. */
function* mineWall(q,W,g,p,seed){ const H=g.J-g.T,top=g.top-g.T,U=g.U; wallRock(q,W,H,p.rock,seed); yield;
 for(let i=0;i<W/46;i++){ const x=extHash(seed+i*2.1)*W,y=top+extHash(seed+i*4.7)*U,r=24+extHash(i*9.1+seed)*80;
  const m=q.createRadialGradient(x,y,1,x,y,r),c=extHash(i*6.3)>.3?'4,7,12,.34':'150,190,200,.1';
  m.addColorStop(0,`rgba(${c})`); m.addColorStop(1,`rgba(${c.replace(/,[^,]*$/,',0')})`); q.fillStyle=m; q.fillRect(x-r,y-r,r*2,r*2); }
 for(let i=0;i<W/60;i++){ const x=extHash(seed+i*6.1)*W,y=top+U*(.1+.3*extHash(i*3.3+seed)),l=U*(.2+.4*extHash(i+seed)); // seeping water
  intFade(q,x,y,2+extHash(i*2.2)*3,l,0,y,0,y+l,[[0,'rgba(150,205,215,0)'],[.3,'rgba(150,205,215,.2)'],[1,'rgba(150,205,215,0)']]); }
 mineRifts(q,W,top,U,p,seed);
 yield; wallRoof(q,W,top,U); yield;
 intFade(q,0,H-U*.22,W,U*.22+2,0,H-U*.22,0,H,[[0,'rgba(3,5,9,0)'],[1,'rgba(3,5,9,.5)']]); }
/** Seams of ore breaking down the wall, in the colour of the place's ore. */
function mineRifts(q,W,top,U,p,seed){ q.save(); q.globalAlpha=.8;
 for(let i=0;i<Math.ceil(W/420);i++){ const k=U*(.2+.08*extHash(i*3.7+seed)),x=extHash(seed*1.3+i*5.9)*W; // two units from top to tip
  roomPiece(q,'mine',i%2?'rift2':'rift',x,top+U*(.1+.2*extHash(i+seed))+2*k,extHash(seed+i*4.1)>.5?k:-k,k,p.vein.split(',').map(Number)); }
 q.restore(); }
/** Trodden rock with a cart track along the party's line. Pools are laid on top per room (minePool). */
function* mineFloor(g,look,S){ const p=INT_PAL[look],mx=VW*.34,x=-mx,w=VW+mx*2,y=g.J-1,h=VH+64-y,{c,q}=intCanvas(w,h,S),r=p.rock;
 q.translate(-x,-y); yield* floorLay(q,g,'slabs',PORTRAIT?24:78,PORTRAIT?.07:.062,S,x,y,w,h);
 wallWash(q,x,y,w,h,y,y+h,[[0,r],[1,r]],1.45); yield;
 floorTrack(q,PORTRAIT?FLOOR-24:g.yAt(1+(g.sF-1)*.66),PORTRAIT?FLOOR+24:g.yAt(1+(g.sF-1)*1.26)); yield;
 intFade(q,x,y,w,h,0,y,0,y+(FLOOR-g.J)*.5+10,[[0,'rgba(2,3,7,.74)'],[1,'rgba(2,3,7,0)']]);
 intFade(q,x,FLOOR+10,w,VH+64-FLOOR,0,FLOOR+10,0,VH+60,[[0,'rgba(3,4,8,0)'],[1,'rgba(3,4,8,.72)']]);
 return{c,x,y,w,h}; }
/** The room mirrored in its standing water: the baked wall upside down, cut to pools, laid on the floor row by row in its perspective
 *  (so mineWater only sways it: no steps down the sides). */
function* minePool(g,look,seed,wall,S){ const wet=INT_PAL[look].wet,W=g.xR-g.xL,h=Math.min(VH+40-g.J,g.U*.8),s=Math.min(1,S),
 {c,q}=intCanvas(W,h,s);
 q.save(); q.translate(0,h); q.scale(1,-1); q.globalAlpha=.8; q.drawImage(wall,0,0,wall.width,wall.height,0,h-(g.J-g.T),W,g.J-g.T);
  q.restore();
 q.globalAlpha=1; intFade(q,0,0,W,h,0,0,0,h,[[0,'rgba(18,66,76,.34)'],[.5,'rgba(12,50,60,.6)'],[1,'rgba(6,28,36,.86)']]);
 yield; const m=intCanvas(W,h,s),n=wet>=.8?0:Math.round(3+wet*12); m.q.fillStyle='#000';
 if(!n)m.q.fillRect(0,0,W,h);
 for(let i=0;i<n;i++){ const f=extHash(seed+i*5.7),y=h*(.06+.86*f),k=.5+f,rx=W*(.07+.12*extHash(seed*2+i))*k,x=extHash(seed+i*2.9)*W;
  for(let j=0;j<5;j++){ m.q.beginPath(); // a pool: overlapping flat lobes
   m.q.ellipse(x+(j-2)*rx*.42,y+(extHash(i*3+j+seed)-.5)*h*.06,rx*(.5+.3*extHash(j+i*7)),h*(.035+.035*extHash(j*3+i))*k,0,0,6.283);
    m.q.fill(); } }
 q.globalCompositeOperation='destination-in'; q.drawImage(m.c,0,0,W,h); q.globalCompositeOperation='source-over';
 yield; const mx=VW*.34,w2=VW+mx*2,o=intCanvas(w2,h,s),n2=Math.ceil(h*s); o.q.setTransform(1,0,0,1,0,0);
 for(let r=0;r<n2;r++){ if(r%90===89)yield; const f=g.spr(g.sAt(g.J+(r+.5)/s));
  o.q.drawImage(c,0,r,c.width,1,(g.C+(g.xL-g.C)*f+mx)*s,r,W*f*s,1); }
 c.width=c.height=m.c.width=m.c.height=0; return{c:o.c,x:-mx,W:w2,h}; }

/* ---- live ---- */
/** Standing water: the mirrored room in strips that sway a little, lamp light broken on it, rings where drips land. */
function mineWater(ctx,t,g,P,art){ const A=art.pool; if(!A)return;
 const rm=reducedMotion(),n=PORTRAIT?34:56,ky=A.c.height/A.h;
 ctx.save(); ctx.globalAlpha=.82;
 const at=y=>-P*g.spr(g.sAt(g.J+y))*g.wf+(rm?0:Math.sin(t*1.1+y*.09)*(.7+y*.014)),h=A.h/n; // how far a row has moved
 for(let i=0;i<n;i++){ const y=h*i,a=at(y),k=(at(y+h)-a)/h; // each strip leans to meet the next one
  ctx.save(); ctx.transform(1,0,k,1,a-k*(g.J+y),0);
  ctx.drawImage(A.c,0,y*ky,A.c.width,Math.min(h*ky,A.c.height-y*ky),A.x,g.J+y,A.W,h+.3); ctx.restore(); }
 ctx.restore(); ctx.save(); ctx.globalCompositeOperation='screen';
 art.flames.forEach((L2,i)=>{ if(L2.pf)return; // a lamp on the wall: its light lies on the water in broken bars
  for(let k=0;k<9;k++){ const y=g.J+8+k*k*1.6+k*5; if(y>VH)break;
   const f=g.spr(g.sAt(y)),x=g.C+(L2.x-g.C)*f-P*f*g.wf+(rm?0:Math.sin(t*2.2+k*1.9+i)*(1.5+k*.5));
   const w=(16+k*5)*(rm?1:.75+.25*Math.sin(t*3.1+k*2.3+i)),a=.3*(1-k/9)*(.35+.65*Math.min(1,INT_PAL[art.look].wet*1.6));
   ctx.fillStyle=`rgba(255,176,88,${a})`; ctx.beginPath(); ctx.ellipse(x,y,w,1.5+k*.28,0,0,6.283); ctx.fill(); } });
 ctx.restore(); if(!rm)mineDrips(ctx,t,g,P,art); }
/** Drops fall from the roof at fixed places; each leaves two rings on the water. */
function mineDrips(ctx,t,g,P,art){ const n=PORTRAIT?4:7,wet=INT_PAL[art.look].wet; if(wet<.15)return;
 for(let i=0;i<n;i++){ const per=3.2+extHash(i*3.1)*3.4,u=((t+extHash(i*7.7)*per)%per)/per,
  s=1+(g.sF*1.12-1)*(.12+.8*extHash(i*5.3+art.seed)),f=g.spr(s);
  const x=g.C+(g.xL+extHash(i*9.1+art.seed)*(g.xR-g.xL)-g.C)*f-P*f*g.wf,y=g.yAt(s),fall=.16;
  if(u<fall){ const q=u/fall,yy=g.top+(y-g.top)*q*q; ctx.fillStyle='rgba(190,230,240,.6)'; ctx.fillRect(x-.7,yy-9*q,1.4,3+9*q); continue;
   }
  const v=(u-fall)/(1-fall)*2.2; for(const o of [0,.22]){ const r=v-o; if(r<=0||r>1)continue;
   ctx.strokeStyle=`rgba(185,230,238,${(1-r)*.5})`; ctx.lineWidth=1.2; ctx.beginPath();
    ctx.ellipse(x,y,4+r*34*f,(4+r*34*f)*.22,0,0,6.283); ctx.stroke(); } } }
/** Ore in the walls answers the lamps: a few slow four-pointed glints and a breath of light round each crystal. */
function mineGlints(ctx,t,g,P,art){ if(!art.glints.length)return; ctx.save(); ctx.globalCompositeOperation='screen';
 const rm=reducedMotion(),col=INT_PAL[art.look].vein;
 art.glints.forEach((o,i)=>{
  const x=o.x-P*g.wf,p=rm?.5:Math.pow(Math.max(0,Math.sin(t*.9+i*2.1)),6),R0=o.r*(1.5+.3*Math.sin(rm?0:t*.8+i));
  const gl=ctx.createRadialGradient(x,o.y,1,x,o.y,R0); gl.addColorStop(0,`rgba(${col},.26)`); gl.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=gl; ctx.fillRect(x-R0,o.y-R0,R0*2,R0*2); if(p<.05)return;
  const l=o.r*.34*p,gx=x+(extHash(i*3.3)-.5)*o.r*.7,gy=o.y+(extHash(i*7.9)-.5)*o.r*.7; ctx.fillStyle=`rgba(240,253,255,${p})`;
  for(const [a,b] of [[l,1.1],[1.1,l]]){ ctx.beginPath(); ctx.ellipse(gx,gy,a,b,0,0,6.283); ctx.fill(); } });
 ctx.restore(); }
/** The great wheel of the boss chamber, turning slowly in its slot. It stands still once the Perkmistr is down.
 *  Its picture has the axle 1.75 units over its foot and the wheel's rim 1.3 from it. */
function mineWheel(ctx,t,g,P,art){ const w=art.wheel; if(!w)return;
 const R0=w.r,k=R0*1.04/1.3,x=w.x-P*g.wf,y=w.y,still=reducedMotion()||mineWheelStill();
 ctx.save(); ctx.beginPath(); ctx.rect(x-R0*1.2,g.top,R0*2.4,g.J-g.top+2); ctx.clip();
 ctx.translate(x,y); ctx.rotate(still?.3:t*.16); roomPiece(ctx,'mine','wheel',0,1.75*k,k); ctx.restore();
 if(still)return; ctx.save(); ctx.globalCompositeOperation='screen'; // water off the buckets
 for(let i=0;i<16;i++){ const f=(t*(.5+extHash(i)*.4)+extHash(i*3.7))%1,px=x-R0*(.55+.42*extHash(i*5.1)),py=y+R0*.1+f*f*(g.J-y);
  ctx.fillStyle=`rgba(170,225,235,${.5*(1-f)})`; ctx.fillRect(px,py,1.6,6+f*12); } ctx.restore(); }
function mineWheelStill(){ const r=EXP.map.rooms.find(a=>a.type==='boss'); return !!(r&&r.cleared); }
/** Everything of the mine that moves, between the wall and the party. */
function mineLive(ctx,t,g,P,art){ mineWater(ctx,t,g,P,art); mineGlints(ctx,t,g,P,art); }

/* ---- doorways ---- */
/** Opening of a doorway: the estate's lancet, or the mine's timber set. */
function intDoorShape(g,x,hw,y,DF){ if(!mineOn())return doorArch(g,x,hw,y,DF); g.beginPath(); g.rect(x-hw,y,hw*2,DF-y); }
/** Nearest layer: a raking prop and a shoulder of rock, almost black. */
function mineFrontArt(w,h){ const {c,q}=intCanvas(w,h,1); q.beginPath(); q.moveTo(0,0); q.lineTo(w,0);
 for(let i=0;i<=22;i++){ const f=i/22,e=f<.2?1-.5*f/.2:f>.84?.5+.5*(f-.84)/.16:.5; q.lineTo(w*(e-.1+.13*extHash(i*3.7)),h*f);
  } q.lineTo(0,h); q.closePath();
 q.fillStyle='#05070b'; q.fill(); q.strokeStyle='rgba(90,120,135,.22)'; q.lineWidth=2; q.stroke();
 intPoly(q,[[w*.5,h],[w*.62,0],[w*.84,0],[w*.74,h]]); q.fillStyle='#0b0a0a'; q.fill(); q.strokeStyle='rgba(150,115,80,.2)';
  q.lineWidth=2; q.stroke(); return c; }
