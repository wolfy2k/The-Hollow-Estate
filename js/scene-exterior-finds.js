/* The Hollow Estate · js/scene-exterior-finds.js
   What stands by the mountain road: the overturned coach, the shrine, the well, the lean-to, the cairn, the cart, the gibbet, the kiln, the
   woodpile, the high seat, the toll bell, the scarecrow and the ice-fisher's hole. Each is a painted picture (sheet `road`,
   docs/ROOM-ART.md); only what moves is drawn live, from its own layer of the sheet: bucket, cage, bell, crow, curtain, free wheel,
   and the flames, the smoke and the wind's snow. Origin of every find = its ground centre (x,y).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const roadPic=(ctx,name,x,y)=>propPic(ctx,'road',name,x,y);
const roadPart=(ctx,name,x,y,px,py,a)=>propPart(ctx,'road',name,x,y,px,py,a);
/** base: the snow drift about its foot [beside it, half its width, height, how much nearer to us] (first: it stands on the
 *  drift, not in it), blow: how far the wind's snow and the puff of a touch reach and their seed, gl: where frost glints
 *  [x, y, phase], live: what moves on it, whole: draws picture and all by itself.
 *  @typedef {(ctx:CanvasRenderingContext2D,t:number,x:number,y:number)=>void} FindDraw
 *  @type {Record<string,{base?:number[],first?:boolean,blow?:number[],gl?:number[][],live?:FindDraw,whole?:FindDraw}>} */
const ROAD_FINDS={
 coach:{base:[0,124,26,8],blow:[112,5],gl:[[-116,-32,.2],[-22,-150,.6],[-52,-172,.85],[-92,-62,.4]],live:findCoachLive},
 shrine:{base:[0,58,13],gl:[[-22,-176,.2],[28,-162,.7]],live:findShrineLight},
 well:{base:[0,78,14],gl:[[-52,-196,.1],[44,-200,.5],[-46,-84,.8],[40,-86,.3],[-24,-172,.65],[58,-168,.95]],
  live:(ctx,t,x,y)=>roadPart(ctx,'well.bucket',x,y,0,-122,extSway(t,.4)*.05+extKick(t)*.16)}, // the iced bucket creaks on its rope
 shelter:{base:[-10,112,14],first:true,gl:[[-84,-42,.3],[-20,-96,.8]],live:findShelterFire},
 cairn:{base:[0,104,13],blow:[90,31],gl:[[-26,-128,.2],[36,-90,.55],[-76,-34,.8],[8,-52,.05]]},
 cart:{base:[-6,112,15],blow:[100,41],gl:[[-62,-122,.15],[40,-120,.5],[-110,-34,.75],[4,-108,.95]]},
 gibbet:{base:[-8,56,13],gl:[[-14,-182,.3],[52,-184,.8]],live:(ctx,t,x,y)=>roadPart(ctx,'gibbet.cage',x,y,44,-170,
  reducedMotion()?.02:Math.sin(t*.9)*.06+Math.sin(t*2.3)*.012+extKick(t)*.14)},
 kiln:{base:[0,104,12],gl:[[-62,-62,.2],[42,-68,.7]],live:findKilnSmoke},
 woodpile:{base:[-14,108,13],blow:[100,53],gl:[[-42,-106,.3],[-18,-106,.7],[106,-40,.1],[24,-42,.55]]},
 highseat:{base:[-10,92,13],blow:[80,67],gl:[[-34,-178,.2],[20,-182,.6],[58,-184,.9],[2,-150,.4]]},
 bell:{base:[0,92,12],blow:[70,11],gl:[[-14,-104,.2],[-54,-168,.6],[56,-166,.9]],live:(ctx,t,x,y)=>
  roadPart(ctx,'bell.bell',x,y,0,-148,extSway(t,.7)*.055+extKick(t)*.22)}, // creaks on the yoke; rings out when touched
 scarecrow:{base:[0,76,11],blow:[60,23],gl:[[-26,-160,.3],[-50,-128,.65],[-2,-188,.9]],whole:findScarecrow},
 icehole:{live:(ctx,t,x,y)=>extIceLife(ctx,t,x,y)}};
function extPropFind(ctx,t,kind,x,y){ const f=ROAD_FINDS[kind],b=f.base;
 const drift=()=>{ if(b)extSnowBase(ctx,x+b[0],y+6+(b[3]||0),b[1],b[2]+2); };
 if(f.first)drift();
 if(f.whole)f.whole(ctx,t,x,y); else roadPic(ctx,kind,x,y);
 if(f.live)f.live(ctx,t,x,y);
 if(!f.first)drift();
 if(f.blow){ extSpindrift(ctx,t,x,y,f.blow[0],f.blow[1]); extPuff(ctx,t,x,y,f.blow[0]); }
 if(f.gl)extGlints(ctx,t,x,y,f.gl); }
/** The coach lies on its broken front wheel: the torn curtain plays in the wind, the hind wheel still turns. */
function findCoachLive(ctx,t,x,y){ const cw=extSway(t,.9)*.045+extKick(t)*.08;
 ctx.save(); ctx.translate(x+8,y-96); ctx.transform(1,0,-cw*4,1,0,0); roadPic(ctx,'coach.curtain',-8,96); ctx.restore();
 ctx.save(); ctx.translate(x+62,y-37); ctx.rotate(extSway(t,1.4)*.6+extSpin(t)); propPic(ctx,'camp','wheel',0,0); ctx.restore(); }
/** Three candles before the picture of the saint. */
function findShrineLight(ctx,t,x,y){ const rm=reducedMotion(),fl=.86+.14*(rm?0:Math.sin(t*5.4)+.4*Math.sin(t*9.1));
 ctx.save(); ctx.globalCompositeOperation='screen';
 softGlow(ctx,'0:255,214,120:1 .5:255,156,56:.35 1:255,140,40:0',x,y-114,56*fl,56*fl,.8); ctx.restore();
 for(const [dx,top,ph] of [[-7,-106,0],[0,-110,1.7],[7,-104,3.1]])pFlame(ctx,t+ph,x+dx,y+top-1,.42,ph*7,0); }
/** Firelight reaching in under the roof, and the fire before it. */
function findShelterFire(ctx,t,x,y){ const fl=flameFlicker(t,2); ctx.save(); ctx.globalCompositeOperation='screen';
 ctx.beginPath(); ctx.moveTo(x-104,y+4); ctx.lineTo(x+38,y-114); ctx.lineTo(x+38,y+4); ctx.closePath(); ctx.clip();
 softGlow(ctx,'0:255,164,84:1 1:255,130,50:0',x+56,y-18,132,104,.5*fl); ctx.restore();
 roadFire(ctx,t,x+72,y+2,.55); }
/** Embers breathing in the vents of the clamp, and a thread of soft smoke off its crown. */
function findKilnSmoke(ctx,t,x,y){ const rm=reducedMotion(),fl=rm?.85:.75+.2*Math.sin(t*4.3)+.08*Math.sin(t*9.7);
 ctx.save(); ctx.globalCompositeOperation='lighter';
 for(const [vx,vy] of [[-14,-50],[-48,-20],[22,-44],[50,-14],[2,-75]])softGlow(ctx,'0:255,150,60:1 1:255,90,30:0',x+vx,y+vy,11,11,.8*fl);
 ctx.restore();
 if(!rm)for(let i=0;i<7;i++){ const ph=(t*.14+i/7)%1,r=10+ph*30,px=x+ph*40+Math.sin(t*.7+i)*6,py=y-86-ph*96;
  softGlow(ctx,'0:150,160,176:1 1:150,160,176:0',px,py,r,r,.22*Math.min(1,ph*5)*(1-ph)); } }
/** He leans with the wind; the crow on his arm pecks at the straw. */
function findScarecrow(ctx,t,x,y){ ctx.save(); ctx.translate(x,y); ctx.transform(1,0,extSway(t,2.1)*.022+extKick(t)*.05,1,0,0);
 roadPic(ctx,'scarecrow',0,0); roadPart(ctx,'scarecrow.crow',0,0,42,-118,crowPeck(t,extGust(t))+extKick(t)*.4); ctx.restore(); }
/** A campfire by the road, its hearth painted, its flames alive. */
function roadFire(ctx,t,x,y,sc){ roomPiece(ctx,'camp','hearth',x,y,100*sc); campFireArt(ctx,t,x,y,sc); }
