/* The Hollow Estate — Ještěd · js/scene-interior-summit-decor.js
   What stands in the clearings of the Ještěd Summit: pieces in the crag band of the back plane (spruces, rock spires, a lightning-
   struck tree, a weather cross, the weather hut, the hermit's cell, Krakonoš's seat, the summit cross, waymark posts, little cairns)
   and pieces on the snow (drifts, rocks, fallen boughs). Same signatures as the estate's (scene-interior-decor.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUMMIT_PIECES=()=>({spruce:sumSpruce,crag:sumCrag,deadtree:sumDeadTree,wxcross:sumWxCross,hut:sumHut,cell:sumCell,seat:sumSeat,
 summitcross:sumSummitCross,sapling:sumSapling,pole:sumPole,stones:sumStones,waypost:sumPole});
const SUMMIT_FLOOR_PIECES=()=>({drift:sumDrift,branch:sumBranch,rocks:sumRocks});
/** Snow lying on a ledge from x0 to x1 at y: a soft white lump, inked underneath. */
function sumSnow(q,x0,x1,y,th,sn=[226,236,248]){ q.fillStyle=`rgb(${sn.join()})`; q.beginPath(); q.moveTo(x0,y);
 q.quadraticCurveTo((x0+x1)/2,y-th*2,x1,y); q.quadraticCurveTo((x0+x1)/2,y+th*.6,x0,y); q.fill();
 q.strokeStyle='rgba(6,9,14,.45)'; q.lineWidth=1; q.stroke(); }
function sumSpruce(q,g,it){ const H=g.J-g.T; summitSpruce(q,it.x,H+2,g.U*(.62+.22*extHash(it.seed)),it.seed,1); }
function sumSapling(q,g,it){ const H=g.J-g.T; summitSpruce(q,it.x,H+2,g.U*(.2+.1*extHash(it.seed)),it.seed,1); }
/** A rock spire rising from the crag band, faceted, snow on its shelves. */
function sumCrag(q,g,it,out,pal){ const H=g.J-g.T,w=it.w,x=it.x,h=g.U*(.42+.26*extHash(it.seed)),sd=it.seed;
 const pts=[[x-w*.55,H+2],[x-w*.42,H-h*.45],[x-w*.22,H-h*.8],[x-w*.02,H-h],[x+w*.18,H-h*.86],[x+w*.36,H-h*.5],[x+w*.55,H+2]];
 q.save(); intPoly(q,pts); q.clip(); mineRock(q,x-w*.6,w*1.2,H-h-4,H+2,pal.crag||[70,78,92],clamp(g.U*.05,10,22),sd);
 intFade(q,x-w*.6,H-h,w*1.2,h,x-w*.6,0,x+w*.6,0,[[0,'rgba(170,196,230,.14)'],[.6,'rgba(4,6,10,.12)'],[1,'rgba(4,6,10,.5)']]);
 q.restore(); intPoly(q,pts); q.strokeStyle=INT_INK; q.lineWidth=1.8; q.stroke();
 sumSnow(q,x-w*.12,x+w*.14,H-h*.95,4,pal.snow); sumSnow(q,x-w*.44,x-w*.18,H-h*.5,3.4,pal.snow);
 sumSnow(q,x+w*.12,x+w*.4,H-h*.55,3,pal.snow); }
/** A spruce split by lightning: a pale broken trunk, a few dead arms. */
function sumDeadTree(q,g,it){ const H=g.J-g.T,x=it.x,h=g.U*(.55+.15*extHash(it.seed));
 mineLog(q,x,H+2,x-6,H-h,clamp(g.U*.05,8,16),[110,104,96]);
 intPoly(q,[[x-12,H-h+4],[x-4,H-h-14],[x+2,H-h-2],[x+6,H-h-18],[x+8,H-h+6]]); intInk(q,'#c9c2b4',1.4);
 for(const [a,b,l] of [[.3,-1,.3],[.5,1,.26],[.68,-1,.2]]){ const y=H-h*(1-a); q.strokeStyle=INT_INK; q.lineWidth=5; q.beginPath();
  q.moveTo(x-3,y); q.lineTo(x+b*h*l,y-h*.12); q.stroke(); q.strokeStyle='#8f877a'; q.lineWidth=2.6; q.stroke(); }
 sumSnow(q,x-10,x+8,H-h+2,2.6); }
/** A weather cross: iron on a stone foot, hung with ribbons; the beacon basket of The Weather Crosses is the curio prop. */
function sumWxCross(q,g,it){ const H=g.J-g.T,x=it.x,h=g.U*.6,k=h/220; q.save(); q.translate(x,H+2); q.scale(k,k);
 intPoly(q,[[-30,0],[-24,-28],[24,-28],[30,0]]); intInk(q,'#5e626c',2); sumSnow(q,-26,26,-28,4);
 q.lineCap='butt'; for(const [w,c] of [[11,INT_INK],[7,'#2e3138']]){ q.strokeStyle=String(c); q.lineWidth=Number(w); q.beginPath();
 q.moveTo(0,-28);
  q.lineTo(0,-212); q.moveTo(-50,-160); q.lineTo(50,-160); q.stroke(); }
 q.strokeStyle='rgba(200,210,225,.4)'; q.lineWidth=1.6; q.beginPath(); q.moveTo(-2,-30); q.lineTo(-2,-210); q.stroke();
 /** @type {[number,string][]} */ const rib=[[-36,'#8a2a2a'],[-18,'#c7b37a'],[30,'#5b6f8a']];
 for(const [px,c] of rib){ q.strokeStyle=c; q.lineWidth=3; q.beginPath(); q.moveTo(px,-158);
  q.quadraticCurveTo(px-10,-130,px-22,-118); q.stroke(); }
 sumSnow(q,-52,52,-162,3); q.restore(); }
/** The weather watchers' stone hut: a low gable, a door iced shut, a small window. */
function sumHut(q,g,it,out,pal){ const H=g.J-g.T,x=it.x,w=Math.min(it.w*1.2,g.U*.62),h=w*.62;
 q.save(); q.beginPath(); q.rect(x-w/2,H-h,w,h+2); q.clip(); q.translate(x-w/2,0);
 intStoneWall(q,w,H-h,H+2,[84,88,98],g.U*.6,it.seed); q.restore(); q.beginPath(); q.rect(x-w/2,H-h,w,h+2); q.strokeStyle=INT_INK;
 q.lineWidth=2; q.stroke();
 intPoly(q,[[x-w*.6,H-h+2],[x,H-h-w*.34],[x+w*.6,H-h+2]]); intInk(q,'#3a3530',2.2);
 sumSnow(q,x-w*.62,x+w*.62,H-h,7,pal.snow);
 q.beginPath(); q.rect(x-w*.12,H-h*.6,w*.24,h*.6+2); intInk(q,'#3c2c20',1.8);
 intFade(q,x-w*.12,H-h*.6,w*.24,h*.6,0,H-h*.6,0,H,[[0,'rgba(200,222,245,.5)'],[1,'rgba(200,222,245,.1)']]);
 q.beginPath(); q.rect(x+w*.24,H-h*.62,w*.13,w*.11); intInk(q,'#0b111b',1.6); }
/** The hermit's cell: a door cut into the crag under a rock overhang, a wooden cross nailed beside it. */
function sumCell(q,g,it,out,pal){ const H=g.J-g.T,x=it.x,w=Math.min(it.w*1.1,g.U*.5),h=g.U*.66;
 const pts=[[x-w*.7,H+2],[x-w*.6,H-h*.6],[x-w*.2,H-h],[x+w*.3,H-h*.92],[x+w*.7,H-h*.5],[x+w*.75,H+2]];
 q.save(); intPoly(q,pts); q.clip(); mineRock(q,x-w,w*2,H-h-4,H+2,pal.crag,clamp(g.U*.05,10,22),it.seed); q.restore();
 intPoly(q,pts); q.strokeStyle=INT_INK; q.lineWidth=1.8; q.stroke(); sumSnow(q,x-w*.3,x+w*.35,H-h*.96,5,pal.snow);
 doorArch(q,x,w*.2,H-h*.44,H+2); q.fillStyle='#05070b'; q.fill(); q.strokeStyle='#5c5a5a'; q.lineWidth=3; q.stroke();
 q.strokeStyle='#4a3a2a'; q.lineWidth=4; q.beginPath(); q.moveTo(x+w*.36,H-h*.1); q.lineTo(x+w*.36,H-h*.42); q.moveTo(x+w*.27,H-h*.34);
 q.lineTo(x+w*.45,H-h*.34); q.stroke(); }
/** Krakonoš's seat: a throne of broken rock above the cloud, a hollow worn where he sits. */
function sumSeat(q,g,it,out,pal){ const H=g.J-g.T,x=it.x,w=Math.min(it.w*1.3,g.U*.66),h=g.U*.6;
 const back=[[x-w*.4,H-h*.5],[x-w*.32,H-h*.86],[x-w*.1,H-h],[x+w*.14,H-h*.94],[x+w*.32,H-h*.8],[x+w*.4,H-h*.5]];
 const seat=[[x-w*.55,H+2],[x-w*.5,H-h*.42],[x+w*.5,H-h*.42],[x+w*.55,H+2]];
 for(const pts of [back,seat]){ q.save(); intPoly(q,pts.concat(pts===back?[[x+w*.4,H],[x-w*.4,H]]:[])); q.clip();
  mineRock(q,x-w,w*2,H-h-4,H+2,pal.crag,clamp(g.U*.05,10,22),it.seed+(pts===back?0:5)); q.restore(); }
 intPoly(q,seat); q.strokeStyle=INT_INK; q.lineWidth=2; q.stroke(); q.beginPath(); q.ellipse(x,H-h*.42,w*.3,h*.05,0,0,6.283);
 q.fillStyle='rgba(4,6,10,.6)'; q.fill(); sumSnow(q,x-w*.5,x-w*.26,H-h*.43,4,pal.snow); sumSnow(q,x+w*.26,x+w*.5,H-h*.43,4,pal.snow);
 sumSnow(q,x-w*.14,x+w*.16,H-h*.98,4,pal.snow);
 const gl=q.createRadialGradient(x,H-h*.7,4,x,H-h*.7,w*.7); gl.addColorStop(0,'rgba(180,215,255,.22)');
 gl.addColorStop(1,'rgba(180,215,255,0)');
 q.fillStyle=gl; q.fillRect(x-w*.7,H-h*1.4,w*1.4,h*1.4); }
/** The summit cross: tall, hung with offerings and ice, on a cairn of pilgrims' stones. */
function sumSummitCross(q,g,it,out,pal){ const H=g.J-g.T,x=it.x,h=g.U*.86,k=h/300; sumStones(q,g,{...it,w:it.w*1.2});
 q.save(); q.translate(x,H-g.U*.08); q.scale(k,k); q.lineCap='butt';
 for(const [w,c] of [[16,INT_INK],[11,'#2a2d34']]){ q.strokeStyle=String(c); q.lineWidth=Number(w); q.beginPath(); q.moveTo(0,0);
 q.lineTo(0,-290);
  q.moveTo(-70,-215); q.lineTo(70,-215); q.stroke(); }
 q.strokeStyle='rgba(210,222,240,.45)'; q.lineWidth=2.4; q.beginPath(); q.moveTo(-3,-4); q.lineTo(-3,-286); q.moveTo(-66,-218);
  q.lineTo(66,-218); q.stroke();
 for(let i=0;i<9;i++){ const px=-60+i*15,l=20+extHash(i*3.3)*40,c=['#8a2a2a','#c7b37a','#5b6f8a','#d8dce4'][i%4]; q.strokeStyle=c;
  q.lineWidth=2.4; q.beginPath(); q.moveTo(px,-212); q.quadraticCurveTo(px-6,-212+l*.6,px-14,-212+l); q.stroke(); }
 sumSnow(q,-72,72,-219,4,pal.snow); sumSnow(q,-9,9,-291,4,pal.snow); q.restore(); }
/** A waymark post standing between two trails. */
function sumPole(q,g,it){ const H=g.J-g.T; summitWaypost(q,it.x,H+2,g.U*.42,it.seed); }
/** A little travellers' cairn. */
function sumStones(q,g,it){ const H=g.J-g.T,x=it.x,b=Math.min(it.w*.5,g.U*.12);
 for(let i=0;i<7;i++){ const r=b*(1-i*.12),y=H+2-i*b*.42,px=x+(extHash(it.seed+i)-.5)*b*.3;
  q.beginPath(); q.ellipse(px,y-r*.3,r*.62,r*.32,0,0,6.283); intInk(q,intMix([96,100,110],.7+.4*extHash(i*5+it.seed)),1.4); }
 sumSnow(q,x-b*.3,x+b*.3,H+2-6*b*.42-b*.15,2.4); }
/* ---- on the snow ---- */
function sumDrift(q,x,y,k,sd){ const w=(80+extHash(sd)*70)*k; intShadow(q,x,y,w*.7);
 q.fillStyle='rgba(222,232,246,.9)'; q.beginPath(); q.moveTo(x-w,y); q.quadraticCurveTo(x-w*.2,y-26*k,x+w*.4,y-8*k);
 q.quadraticCurveTo(x+w*.8,y-2*k,x+w,y); q.closePath(); q.fill(); q.strokeStyle='rgba(60,80,110,.3)'; q.lineWidth=1.2; q.stroke(); }
function sumBranch(q,x,y,k,sd){ intShadow(q,x,y,60*k); q.save(); q.translate(x,y-4*k); q.rotate((extHash(sd)-.5)*.3); q.scale(k,k);
 mineLog(q,-58,0,56,-6,7,[70,58,46]); for(let i=0;i<5;i++){ const px=-40+i*20; q.strokeStyle='#14241f'; q.lineWidth=5; q.beginPath();
  q.moveTo(px,-3); q.lineTo(px+12,-16-extHash(i+sd)*8); q.stroke(); }
 q.restore(); sumSnow(q,x-30*k,x+20*k,y-9*k,3); }
function sumRocks(q,x,y,k,sd){ intShadow(q,x,y,64*k);
 for(let i=0;i<4;i++){ const px=x+(i-1.5)*26*k+(extHash(sd+i)-.5)*10*k,b=(14+extHash(sd*2+i)*16)*k;
  intPoly(q,[[px-b,y],[px-b*.6,y-b],[px+b*.5,y-b*.9],[px+b,y]]); intInk(q,intMix([82,88,100],.7+.5*extHash(i+sd)),1.6);
  sumSnow(q,px-b*.55,px+b*.45,y-b*.92,2.4*k); } }
