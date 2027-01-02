/* The Hollow Estate · js/scene-block-fall.js
   How a heap comes down (blockFalls, js/expedition-block.js): first dust and grit trickle from above, then every stone or slab falls for
   itself, turning, lands with a jolt in the very place it has in the heap, and the dust rolls out. No picture of its own: the stones
   are cut out of the whole heap (blockStage 0) along its ink lines, so the last one to land leaves exactly that heap.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** The pieces of each heap, from the front to the back (one in front hides what is behind it). p: outlines x,y,x,y ... on the heap's
 *  picture; t: when it lands (0..1 of the fall); low: loose grit, spilling a little way instead of falling.
 *  slab: of snow, whole also where others stand in front of it (seen while it falls).
 *  at: where 0,0 of the outlines lies in the sprite, and their scale; edge: how far the ink reaches over an outline;
 *  slant: how far to the right of its place a piece begins, in heights of its fall. */
const BLOCK_BITS={
 rubble:{at:[15.2,50.6,.5],edge:1,slant:0,bits:[
  {t:.5,low:1,p:[[0,250,20,255,64,257,64,280,0,280],[95,260,140,262,140,274,95,274],[186,256,300,254,300,280,186,280]]},
  {t:.62,low:1,p:[[362,262,372,254,386,254,390,248,400,250,404,262,410,249,420,254,440,252,517,250,517,280,362,280]]},
  {t:.3,p:[[17,231,62,232,165,243,196,251,182,256,190,269,100,264,20,255]]},
  {t:.36,p:[[0,238,10,225,56,212,62,238,16,234,18,256,10,268]]},
  {t:.22,p:[[38,222,41,187,46,178,58,169,126,174,122,188,121,242,60,234,56,212]]},
  {t:.26,p:[[120,188,137,163,235,156,237,161,226,185,229,247,170,248,120,241]]},
  {t:.34,p:[[440,256,454,218,463,209,517,224,504,266]]},
  {t:.28,p:[[341,261,340,201,354,183,439,175,443,200,447,235,438,251,400,253,365,260]]},
  {t:.24,p:[[228,250,230,183,249,159,359,153,361,170,341,201,344,257,290,253]]},
  {t:.4,p:[[392,168,416,149,493,166,488,220,440,240]]},
  {t:.48,p:[[79,137,89,115,167,98,172,125,180,135,180,160,137,166,126,175,83,174]]},
  {t:.56,p:[[176,162,182,126,199,102,309,103,306,116,290,130,289,160]]},
  {t:.52,p:[[287,158,288,143,301,120,350,112,399,101,401,130,403,155,394,170,384,182,352,182]]},
  {t:.6,p:[[360,106,381,91,448,107,435,154,416,152,390,168]]},
  {t:.74,p:[[248,77,261,53,330,50,345,51,364,52,369,66,366,106,350,114,300,122,250,106]]},
  {t:.68,p:[[150,76,158,63,172,52,252,64,256,106,200,106,184,130,165,130,150,104]]},
  {t:.84,p:[[192,40,203,8,295,0,303,25,306,55,256,68,196,60]]},
  {t:.8,p:[[320,54,386,10,406,17,399,43,366,64]]}]},
 slide:{at:[186,176,1],edge:6,slant:.3,bits:[
  {t:.56,low:1,p:[[-164,-2,-142,-10,-140,8,-162,8],[-98,2,-88,2,-88,9,-98,9],[-42,-3,-24,-3,-24,8,-42,8],[0,2,12,2,12,9,0,9],
   [-76,-4,-60,-4,-60,8,-76,8],[18,-6,44,-6,44,8,18,8],[80,-5,100,-5,100,7,80,7],[116,1,128,1,128,8,116,8],[136,-7,162,-7,162,7,136,7]]},
  {t:.28,slab:1,p:[[-108,5,-96,-18,-74,-34,-50,-30,-30,-42,4,-36,20,-24,46,-38,74,-30,92,-12,106,6,20,14,-54,13]]},
  {t:.34,slab:1,p:[[68,5,76,-18,96,-28,108,-40,132,-34,146,-18,166,-12,180,4,122,13]]},
  {t:.24,slab:1,p:[[-180,3,-172,-14,-150,-26,-136,-42,-108,-44,-92,-30,-74,-24,-64,5,-116,12]]},
  {t:.42,p:[[108,-10,110,-52,166,-54,168,-10]]},
  {t:.38,p:[[-162,-14,-162,-54,-110,-54,-110,-14]]},
  {t:.48,slab:1,p:[[-92,-14,-86,-44,-62,-62,-44,-74,-18,-70,-4,-52,30,-58,52,-74,80,-54,104,-44,110,-10,0,0]]},
  {t:.56,p:[[50,-34,50,-70,98,-72,98,-34]]},
  {t:.62,slab:1,p:[[10,-28,18,-70,42,-96,70,-104,84,-86,110,-80,124,-58,150,-48,158,-22,80,-6]]},
  {t:.72,p:[[-32,-46,-32,-88,20,-88,20,-46]]},
  {t:.66,slab:1,p:[[-138,-30,-128,-62,-104,-76,-94,-98,-62,-102,-48,-84,-20,-82,2,-54,0,-18,-70,-12]]},
  {t:.84,slab:1,p:[[-66,-58,-58,-96,-30,-118,-16,-142,18,-152,34,-138,56,-132,70,-102,96,-86,104,-50,20,-30]]},
  {t:.76,p:[[70,-56,70,-102,138,-104,138,-56]]}]}};
/** in: the share of the fall one piece is in the air; hop: how long its jolt lasts; grit: px the loose stuff spills. */
const BLOCK_FALL={in:.2,hop:.09,grit:26};
/** The cut pieces while a heap is coming down. @type {{kind:string,src:any,bits:any[]}|null} */
let _blockCut=null;
/** Cuts the whole heap into its pieces: each has its own small picture and its place (x,y: its middle, in the sprite). */
function blockCut(kind){ const A=BLOCK_ART[kind]; AHEAD.nest++; const src=blockSprite(kind,0); AHEAD.nest--;
 if(_blockCut&&_blockCut.src===src)return _blockCut.bits;
 const B=BLOCK_BITS[kind],[ox,oy,f]=B.at,S=src.width/A.w,bits=B.bits.map((b,i)=>{ const xs=[],ys=[];
  for(const q of b.p)q.forEach((v,n)=>n%2?ys.push(oy+v*f):xs.push(ox+v*f));
  const e=B.edge/2+1,x0=Math.min(...xs)-e,y0=Math.min(...ys)-e,w=Math.max(...xs)+e-x0,h=Math.max(...ys)+e-y0;
  const pic=()=>{ const c=document.createElement('canvas'),g=c.getContext('2d');
   c.width=Math.ceil(w*S); c.height=Math.ceil(h*S);
   g.scale(S,S); g.translate(-x0,-y0); g.lineJoin='round'; return{c,g}; };
  const {c,g}=pic(),shape=(g,d,lw=B.edge)=>{ g.beginPath();
   for(const q of d.p){ for(let n=0;n<q.length;n+=2)g.lineTo(ox+q[n]*f,oy+q[n+1]*f); g.closePath();
    g.moveTo(ox+q[0]*f,oy+q[1]*f); } g.lineWidth=lw; g.fill(); g.stroke(); };
  shape(g,b); g.globalCompositeOperation='destination-out'; 
  for(let n=0;n<i;n++)shape(g,B.bits[n]); // what stands in front of it
  g.globalCompositeOperation='source-in'; g.drawImage(src,0,0,A.w,A.h+20);
  if(b.slab){ const q=pic(),m=pic(),lay=(to,from)=>to.drawImage(from,x0,y0,c.width/S,c.height/S); // its hidden part, plain snow
   q.g.fillStyle='#8c9fbd'; q.g.strokeStyle='#07090e'; shape(q.g,b,2.7); for(let n=0;n<i;n++)shape(m.g,B.bits[n]);
   q.g.globalCompositeOperation='destination-in'; lay(q.g,m.c); g.globalCompositeOperation='destination-over'; lay(g,q.c); }
  return{c,t:b.t,low:!!b.low,x:x0+w/2,y:y0+h/2,w,h,turn:(extHash(i*3.7+2)-.5)*(w>70?.7:1.5),big:w*h>1800}; });
 _blockCut={kind,src,bits}; return bits; }
/** The heap at f (0..1) of its fall, its ground at (x,y); H: how far up, in its own px, the pieces come from. */
function drawBlockFall(ctx,kind,f,x,y,H){ const A=BLOCK_ART[kind],F=BLOCK_FALL,sl=BLOCK_BITS[kind].slant; if(f<=0)return;
 const bits=blockCut(kind),u0=Math.min(1,f/.25); ctx.save(); ctx.translate(x-A.w*A.k/2,y-A.h*A.k); ctx.scale(A.k,A.k);
 fxGroundShade(ctx,A.w/2,A.h-3,A.w*(.2+.28*u0),9,.6*u0); // its shadow is there before it
 for(let i=bits.length-1;i>=0;i--){ const b=bits[i],u=(f-b.t+F.in)/F.in; if(u<=0)continue; let dx=0,dy=0,rot=0,a=1;
  if(b.low){ const q=Math.min(1,u); a=Math.min(1,u*2); dy=-F.grit*(1-q*q); }
  else if(u<1){ const up=H*(1-u*u); dy=-up; dx=sl*up; rot=b.turn*(1-u); }
  else{ const v=(f-b.t)/F.hop; if(v<1){ dy=-(b.big?3.5:6)*4*v*(1-v); rot=-b.turn*.07*Math.sin(v*Math.PI); } }
  ctx.save(); ctx.globalAlpha*=a; ctx.translate(b.x+dx,b.y+dy); ctx.rotate(rot);
  ctx.drawImage(b.c,-b.w/2,-b.h/2,b.w,b.h); ctx.restore(); }
 ctx.restore();
 const whole=clamp((f-.93)/.06,0,1); if(whole>0){ ctx.save(); ctx.globalAlpha*=whole; blockStage(ctx,kind,0,x,y); ctx.restore(); } }
/** Where a piece lies on the stage: its middle and its foot. */
function blockBitAt(b){ const p=blockSpot(),A=BLOCK_ART[blockKind()],k=blockScale();
 return{x:p.x+(b.x-A.w/2)*k,y:p.y+(b.y+b.h/2-A.h)*k,w:b.w*k}; }
/** How far up (in the heap's own px) the pieces come from, its ground at y: from over the edge of the stage. */
function blockFrom(y){ return (y-L.stageTop)/blockScale()+60; }
/** One puff of the heap's dust (snow or stone); life against max: how thick it begins. */
function blockPuff(x,y,vx,vy,life,max,size,grav){
 scene().particles.push({k:'dust',x,y,vx,vy,life,max,size,grav,col:BLOCK_ART[blockKind()].dust}); }
/** What came down between f0 and f1 of the fall: a jolt, its sound and dust from under it. */
function blockLands(f0,f1){ if(reducedMotion())return; const kind=blockKind(),bits=blockCut(kind); blockTrail(kind,bits,f1);
 bits.forEach((b,i)=>{ if(b.low||b.t<=f0||b.t>f1)return; const at=blockBitAt(b);
  shake(b.big?2.2:1.2); if(i%3===0)blockThud(kind);
  for(let j=b.big?7:4;j--;){ const sd=j%2?1:-1;
   blockPuff(at.x+sd*FR(.2,.5)*at.w,at.y-FR(0,8),sd*FR(30,150),FR(-60,-8),FR(.5,1),1.1,FR(4,11),20); } }); }
/** What is in the air at f trails dust: snow a lot, stone a little. */
function blockTrail(kind,bits,f){ const snow=kind==='slide',H=blockFrom(blockSpot().y),sl=BLOCK_BITS[kind].slant,k=blockScale();
 for(const b of bits){ const u=(f-b.t+BLOCK_FALL.in)/BLOCK_FALL.in; if(b.low||u<=.1||u>=1||fxRandom()>(snow?.55:.16))continue;
  const at=blockBitAt(b),up=H*(1-u*u)*k;
  blockPuff(at.x+sl*up+FR(-.4,.4)*at.w,at.y-up-FR(0,30),FR(-16,16),FR(30,120),FR(.4,.8),snow?1.1:1.6,FR(4,snow?13:8),60); } }
function blockThud(kind){ if(kind==='slide')SFX.snow(); else SFX.rock(); }
/** Before it comes: dust and grit trickle from above the place, for `ms`. */
async function blockTrickle(ms){ if(reducedMotion())return gsleep(ms); let n=0;
 await tween(ms,(_e,p)=>{ for(;n<p*34;n++){ const q=blockSpot(),grit=n%4>0;
  blockPuff(q.x+FR(-.3,.3)*q.w,L.stageTop+FR(-10,40),FR(-12,12),FR(20,160),FR(.5,.9),
   grit?.9:2.4,grit?FR(1.2,2.6):FR(8,16),grit?900:260); } }); }
/** The dust of the whole fall rolls out along the ground to both sides and hangs a moment. */
function blockBillow(){ const p=blockSpot(); if(reducedMotion())return;
 for(let i=0;i<30;i++){ const sd=i%2?1:-1;
  blockPuff(p.x+sd*FR(.05,.45)*p.w,p.y-FR(-6,46),sd*FR(30,210),FR(-46,-4),FR(.8,1.5),1.6,FR(10,24),-8); } }
