/* The Hollow Estate — Ještěd · js/scene-props-summit.js
   Room objects of the Ještěd Summit: the seven curios (the weather cross beacon, the frozen pilgrim, the travellers' cairn, the herbs
   under the snow, the surveyor's iron box, the echo stone, the frozen waterfall), the hermit's shelter fire (rest) and the storm bell
   (Krakonoš's seat). Baked once (campBake) on their ground point (x,y); fire and swings are drawn live on top.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A cap of snow along a ledge from x0 to x1 at y. */
function sumSnow(q,x0,x1,y,th,sn=[226,236,248]){ q.fillStyle=`rgb(${sn.join()})`; q.beginPath(); q.moveTo(x0,y);
 q.quadraticCurveTo((x0+x1)/2,y-th*2,x1,y); q.quadraticCurveTo((x0+x1)/2,y+th*.6,x0,y); q.fill();
 q.strokeStyle='rgba(6,9,14,.45)'; q.lineWidth=1; q.stroke(); }
function sumPropBake(ctx,key,w,h,x,y,draw){ const sp=campBake('summit-'+key,w,h+20,g=>{ g.translate(w/2,h); draw(g); });
 ctx.drawImage(sp,x-w/2,y-h,sp.width/CAMP_PX,sp.height/CAMP_PX); }
/** A drift of snow on the ground around an object, w wide. */
function sumBank(g,w,h=18){ g.fillStyle='#d6e2f0'; g.beginPath(); g.moveTo(-w/2,4); g.quadraticCurveTo(-w*.3,-h,0,-h*.7);
 g.quadraticCurveTo(w*.3,-h*1.1,w/2,4); g.closePath(); g.fill(); g.strokeStyle='rgba(40,56,84,.4)'; g.lineWidth=1.4; g.stroke(); }
/** A stone lit from the upper left, inked. */
function sumRock(g,x,y,b,v=1,col=[96,102,116]){ intPoly(g,[[x-b,y],[x-b*.7,y-b*.8],[x-b*.1,y-b],[x+b*.6,y-b*.75],[x+b,y]]);
 intInk(g,intMix(col,v),1.8); g.fillStyle='rgba(225,236,250,.22)'; g.beginPath(); g.moveTo(x-b*.7,y-b*.8); g.lineTo(x-b*.1,y-b);
 g.lineTo(x-b*.2,y-b*.7); g.fill(); }

/* ---- curios ---- */
/** The weather cross with its fire basket: cold until lit (spent = lit), then it burns for the rest of the run. */
function propBeacon(ctx,t,x,y,spent){ sumPropBake(ctx,'beacon',220,290,x,y,g=>{ sumBank(g,210,18);
 intPoly(g,[[-6,2],[-2,-34],[62,-34],[66,2]]); intInk(g,'#5e626c',2.2); sumSnow(g,-2,62,-34,4);
 for(const [w,c] of [[19,INT_INK],[13,'#2c2f36']]){ g.strokeStyle=c; g.lineWidth=Number(w); g.beginPath(); g.moveTo(30,-34);
  g.lineTo(30,-270); g.moveTo(-26,-210); g.lineTo(86,-210); g.stroke(); }
 g.strokeStyle='rgba(210,222,240,.45)'; g.lineWidth=2.4; g.beginPath(); g.moveTo(26,-36); g.lineTo(26,-268); g.moveTo(-24,-213);
  g.lineTo(84,-213); g.stroke(); sumSnow(g,-28,88,-217,4); sumSnow(g,22,38,-271,4);
 for(const a of [-1,0,1]){ g.strokeStyle=INT_INK; g.lineWidth=7; g.beginPath(); g.moveTo(-46+a*30,4); g.lineTo(-46,-84); g.stroke();
  g.strokeStyle='#6a5a48'; g.lineWidth=4; g.stroke(); }
 intPoly(g,[[-86,-84],[-6,-84],[-16,-122],[-76,-122]]); intInk(g,'#26272c',2.4); g.strokeStyle='#55575f'; g.lineWidth=2;
 for(let i=0;i<7;i++){ g.beginPath(); g.moveTo(-80+i*10,-122); g.lineTo(-82+i*12.5,-84); g.stroke(); }
 for(let i=0;i<5;i++)mineLog(g,-70+i*10,-118,-56+i*8,-140,6,[70,52,36]);
 if(!spent){ g.fillStyle='#e6eef8'; g.beginPath(); g.ellipse(-46,-124,34,8,0,0,6.283); g.fill(); } });
 if(spent){ minePropFlame(ctx,t,x-46,y-148,3,.4,190); minePropFlame(ctx,t,x-58,y-140,1.8,2.1,0);
  minePropFlame(ctx,t,x-34,y-142,2,3.7,0); } }
/** A pilgrim kneeling in the drift, facing the summit; dug out, the bundle lies open. */
function propPilgrim(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'pilgrim1':'pilgrim',210,190,x,y,g=>{
 g.fillStyle='#262b36'; g.beginPath(); g.moveTo(-40,0); g.quadraticCurveTo(-46,-80,-10,-118); g.quadraticCurveTo(20,-130,26,-96);
 g.quadraticCurveTo(40,-60,44,0); g.closePath(); g.fill(); g.strokeStyle=INT_INK; g.lineWidth=2; g.stroke();
 g.fillStyle='#1a1e26'; g.beginPath(); g.ellipse(8,-108,17,20,-.3,0,6.283); g.fill(); // the hood
 g.fillStyle='#8a7a5e'; g.beginPath(); g.ellipse(-30,-58,20,26,.4,0,6.283); g.fill(); g.stroke(); // the bundle on the back
 mineLog(g,30,0,36,-150,5,[96,80,62]); // the staff
 g.fillStyle='#e4ecf6'; for(const [a,b,w,h] of [[-10,-122,24,6],[-28,-82,18,5],[16,-96,14,5],[-30,-84,16,4]]){ g.beginPath();
  g.ellipse(a,b,w,h,0,0,6.283); g.fill(); }
 if(!spent){ g.fillStyle='#dbe6f2'; g.beginPath(); g.moveTo(-100,4); g.quadraticCurveTo(-60,-70,0,-48); g.quadraticCurveTo(50,-60,96,4);
  g.closePath(); g.fill(); g.strokeStyle='rgba(40,56,84,.4)'; g.stroke(); }
 else{ sumBank(g,200,12); g.fillStyle='#6a5a40'; g.beginPath(); g.ellipse(-70,-6,26,9,0,0,6.283); g.fill(); g.stroke(); } }); }
/** A cairn of travellers' stones, some carved. */
function propCairn(ctx,t,x,y){ sumPropBake(ctx,'cairn',180,190,x,y,g=>{ sumBank(g,170,12);
 for(let i=0;i<9;i++){ const b=36-i*3.4,py=-i*17,px=(extHash(i*3.1)-.5)*10; sumRock(g,px,py,b,.7+.4*extHash(i*5.7)); }
 g.strokeStyle='rgba(20,26,36,.7)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(-14,-30); g.lineTo(-4,-24); g.moveTo(2,-62); g.lineTo(12,-58);
 g.stroke(); g.fillStyle='#e6eef8'; g.beginPath(); g.ellipse(0,-150,10,4,0,0,6.283); g.fill(); }); }
/** Green that never freezes, under a bank of snow; dug, the bank is open and the roots show. */
function propHerbs(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'herbs1':'herbs',220,120,x,y,g=>{ sumBank(g,210,spent?20:46);
 for(let i=0;i<14;i++){ const px=-70+i*10+extHash(i)*6,h=12+extHash(i*3.7)*(spent?10:22),a=(extHash(i*7.1)-.5)*.8;
  g.save(); g.translate(px,-(spent?14:30)); g.rotate(a); g.fillStyle=i%3?'#3f7a4a':'#5a9a5a'; g.beginPath();
 g.ellipse(0,-h/2,3.4,h/2,0,0,6.283);
  g.fill(); g.strokeStyle=INT_INK; g.lineWidth=1; g.stroke(); g.restore(); }
 if(spent){ g.strokeStyle='#6a5034'; g.lineWidth=2; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(-40+i*14,-10);
  g.quadraticCurveTo(-36+i*14,0,-46+i*14,6); g.stroke(); } } }); }
/** A survey stone with an iron box bolted to it; opened, the lid stands up. */
function propIronBox(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'box1':'box',170,190,x,y,g=>{ sumBank(g,150,14);
 intPoly(g,[[-30,2],[-26,-150],[26,-154],[30,2]]); intInk(g,'#7a7e88',2.2);
 g.fillStyle='rgba(230,240,250,.2)'; g.fillRect(-25,-150,8,150); g.strokeStyle='rgba(20,24,32,.7)'; g.lineWidth=1.4;
 g.beginPath(); g.moveTo(-10,-140); g.lineTo(10,-140); g.moveTo(0,-148); g.lineTo(0,-132); g.stroke(); // the survey mark
 g.beginPath(); g.rect(-34,-96,68,40); intInk(g,'#3b3e46',2); g.strokeStyle='#6c707a'; g.lineWidth=2; g.strokeRect(-30,-92,60,32);
 if(spent){ intPoly(g,[[-34,-96],[34,-96],[30,-128],[-30,-128]]); intInk(g,'#2c2f36',2); }
 else{ g.beginPath(); g.rect(-6,-82,12,12); intInk(g,'#8a6c3a',1.4); }
 g.fillStyle='#e6eef8'; g.beginPath(); g.ellipse(0,-154,30,6,0,0,6.283); g.fill(); }); }
/** A split boulder on the ridge. */
function propEchoStone(ctx,t,x,y){ sumPropBake(ctx,'echo',240,190,x,y,g=>{ sumBank(g,230,12);
 for(const s of [-1,1]){ const pts=s<0?[[-110,2],[-98,-110],[-52,-160],[-12,-150],[-6,2]]:[[6,2],[10,-146],[46,-164],[94,-120],[108,2]];
  g.save(); intPoly(g,pts); g.clip(); mineRock(g,-120,240,-170,4,[96,100,112],18,s<0?3:9); g.restore(); intPoly(g,pts);
  g.strokeStyle=INT_INK; g.lineWidth=2.2; g.stroke(); }
 g.fillStyle='#04060a'; g.fillRect(-7,-150,13,152); sumSnow(g,-70,-20,-154,5); sumSnow(g,20,80,-158,5); }); }
/** A frozen waterfall: a wall of blue ice with something dark inside; thawed, the ice has slumped into a pool. */
function propIcefall(ctx,t,x,y,spent){ sumPropBake(ctx,spent?'ice1':'ice',240,250,x,y,g=>{
 const rim=[[-118,4],[-112,-120],[-96,-200],[-50,-244],[20,-240],[78,-212],[108,-140],[118,4]];
 g.save(); intPoly(g,rim); g.clip(); mineRock(g,-120,240,-250,4,[78,84,98],20,5);
 const top=spent?-90:-222; g.fillStyle='rgba(150,200,230,.86)'; g.beginPath(); g.moveTo(-74,4);
 for(let i=0;i<=10;i++)g.lineTo(-74+i*15,top+extHash(i*3.3)*26+Math.abs(i-5)*5); g.lineTo(76,4); g.closePath(); g.fill();
 g.strokeStyle='rgba(230,246,255,.7)'; g.lineWidth=2; for(let i=0;i<8;i++){ g.beginPath(); g.moveTo(-64+i*18,top+30);
  g.quadraticCurveTo(-60+i*18,-80,-62+i*18,-4); g.stroke(); }
 if(!spent){ g.fillStyle='rgba(30,26,22,.55)'; g.beginPath(); g.ellipse(4,-124,26,18,.3,0,6.283); g.fill(); }
 g.restore(); intPoly(g,rim); g.strokeStyle=INT_INK; g.lineWidth=2.2; g.stroke(); sumSnow(g,-96,-40,-204,5); sumSnow(g,10,80,-216,5);
 sumBank(g,230,spent?26:14); }); }

/* ---- rest and boss ---- */
/** The hermit's shelter: a horseshoe of drystone against the wind round a live fire. */
function propShelterFire(ctx,t,x,y){ sumPropBake(ctx,'shelter',270,150,x,y,g=>{
 for(let r=0;r<3;r++)for(let i=0;i<9;i++){ const a=Math.PI*(1.05+i*.11),px=Math.cos(a)*118,py=Math.sin(a)*30-r*22-6;
  sumRock(g,px,py,15-r,.7+.4*extHash(i*3+r)); }
 sumSnow(g,-120,-40,-72,4); for(let i=0;i<6;i++)mineLog(g,-30+i*10,-4,30-i*12,-14,6,[70,52,36]); });
 minePropFlame(ctx,t,x,y-40,1.6,.6,130); minePropFlame(ctx,t,x-10,y-36,1,2.2,0); }
/** Krakonoš's storm bell: an old weather bell under a little roof on two poles, swinging in the wind. */
function propStormBell(ctx,t,x,y){ sumPropBake(ctx,'bell',220,240,x,y,g=>{ sumBank(g,200,14);
 for(const s of [-1,1])mineLog(g,s*70,4,s*60,-206,11,[84,70,56]);
 intPoly(g,[[-96,-196],[0,-238],[96,-196],[86,-188],[0,-226],[-86,-188]]); intInk(g,'#3a3430',2); sumSnow(g,-92,92,-200,6); });
 const a=reducedMotion()?0:Math.sin(t*1.4)*.16; ctx.save(); ctx.translate(x,y-196); ctx.rotate(a);
 ctx.strokeStyle=INT_INK; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,20); ctx.stroke();
 ctx.beginPath(); ctx.moveTo(-30,76); ctx.quadraticCurveTo(-26,20,0,18); ctx.quadraticCurveTo(26,20,30,76); ctx.closePath();
 const bg=ctx.createLinearGradient(-30,0,30,0); bg.addColorStop(0,'#8c9aa8'); bg.addColorStop(.4,'#5a6674'); bg.addColorStop(1,'#232a34');
 ctx.fillStyle=bg; ctx.fill(); ctx.strokeStyle=INT_INK; ctx.lineWidth=2; ctx.stroke(); ctx.restore(); }
