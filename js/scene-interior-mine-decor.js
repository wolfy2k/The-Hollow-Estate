/* The Hollow Estate · js/scene-interior-mine-decor.js
   What stands in the chambers of the Drowned Mine: pieces on the rock face (side drifts, ore, lagging, tools, bullion, the saint's
   altar, pumps, the wheel slot, a cave-in) and pieces on the floor. Same signatures as the estate's (scene-interior-decor.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const MINE_PIECES=()=>({lamp:mineLamp,sprags:mineSprags,crystals:mineCluster,sidedrift:mineSideDrift,oreface:mineOreFace,
 lagging:mineLagging,tools:mineTools,tallies:mineTallies,bullion:mineBullion,altar:mineAltar,votives:mineVotives,
 guildbanner:mineBanner,memorial:mineMemorial,pump:minePump,
 wheelslot:mineWheelSlot,cavein:mineCaveIn,post:minePost});
const MINE_FLOOR_PIECES=()=>({cartnear:mineCartNear,timbers:mineTimbers,spoil:mineSpoil,ingots:mineIngots});
/** Round timber lit from the left, inked: from (x0,y0) to (x1,y1), `w` thick. */
function mineLog(q,x0,y0,x1,y1,w,col=[92,68,48]){ const a=Math.atan2(y1-y0,x1-x0),l=Math.hypot(x1-x0,y1-y0); q.save();
 q.translate(x0,y0); q.rotate(a);
 intFade(q,0,-w/2,l,w,0,-w/2,0,w/2,[[0,intMix(col,.55)],[.4,intMix(col,1.12)],[1,intMix(col,.32)]]); q.strokeStyle='rgba(8,5,3,.5)';
  q.lineWidth=.9;
 for(let i=0;i<4;i++){ const y=-w*.34+w*.22*i; q.beginPath(); q.moveTo(l*.04,y); q.quadraticCurveTo(l*.5,y+extHash(i+l)*3-1.5,l*.96,y);
  q.stroke(); }
 q.strokeStyle=INT_INK; q.lineWidth=1.8; q.strokeRect(0,-w/2,l,w); q.restore(); }
/** Pit prop beside a doorway: post, head-block and foot wedge. */
function minePost(q,g,it){ const H=g.J-g.T,top=g.top-g.T+g.U*.085,w=clamp(g.U*.05,9,20),x=it.x;
 q.fillStyle='rgba(2,3,6,.45)'; q.fillRect(x-w/2-4,top,w+10,H-top); mineLog(q,x,H+2,x+(extHash(it.seed)-.5)*5,top+w*.7,w);
 q.beginPath(); q.rect(x-w*1.2,top,w*2.4,w*.8); intInk(q,'#5a432f',1.8); q.beginPath(); q.rect(x-w*.8,H-w*.5,w*1.6,w*.5+2);
  intInk(q,'#3b2b1e',1.6); }
/** Miner's lamp on a hook (its flame is drawn live). */
function mineLamp(q,g,it,out){ const k=clamp(g.U/390,.6,1.15),x=it.x,y=g.J-g.T-g.U*.5; out.flames.push({x:g.xL+x,y:g.T+y+3*k,k,r:176});
 q.translate(x,y); q.scale(k,k); q.strokeStyle='#0d0f14'; q.lineWidth=3.6; q.beginPath(); q.moveTo(-13,-46); q.lineTo(2,-46);
  q.quadraticCurveTo(9,-44,0,-32); q.stroke();
 q.lineWidth=2; q.beginPath(); q.arc(0,-22,9,3.3,6.1); q.stroke(); intPoly(q,[[-9,-14],[-5,-22],[5,-22],[9,-14]]);
  intInk(q,'#6c5330',1.6);
 q.beginPath(); q.rect(-8,-14,16,24); intInk(q,'rgba(120,72,30,.9)',1.6); q.beginPath(); q.rect(-10,10,20,7); intInk(q,'#6c5330',1.6);
 q.strokeStyle='#17120b'; q.lineWidth=1.6; q.beginPath(); for(const a of [-4,4]){ q.moveTo(a,-14); q.lineTo(a,10); } q.stroke(); }
/** Two raking sprags wedged against loose rock. */
function mineSprags(q,g,it){ const H=g.J-g.T,w=it.w,x=it.x,h=g.U*.5; mineLog(q,x-w*.4,H+2,x+w*.24,H-h,g.U*.032);
 mineLog(q,x+w*.42,H+2,x+w*.02,H-h*.7,g.U*.028,[78,58,42]);
 q.beginPath(); q.rect(x-w*.1,H-h-g.U*.03,w*.62,g.U*.034); intInk(q,'#4b3726',1.6); }
/** A clump of crystals grown out of a crack. */
function mineCluster(q,g,it,out,pal){ const r=it.w*.5,x=it.x,y=g.J-g.T-g.U*(.3+.25*extHash(it.seed)); q.beginPath();
 q.ellipse(x,y+4,r*.8,r*.36,0,0,6.283);
 q.fillStyle='rgba(3,5,9,.7)'; q.fill(); mineCrystals(q,x,y+4,r,-1.57+(extHash(it.seed)-.5)*.5,5,pal.vein,it.seed);
  out.glints.push({x:g.xL+x,y:g.T+y-r*.4,r:r*1.3}); }
/** The ore face: a thick seam running through broken rock with crystals at its heart. */
function mineOreFace(q,g,it,out,pal){ const U=g.U,x=it.x,w=it.w,y=g.top-g.T+U*.2,sd=it.seed,h=U*.56,H=g.J-g.T;
 q.save(); q.beginPath(); for(let i=0;i<=14;i++){ const a=i/14*6.283,r=.78+.3*extHash(sd+(i%14)*2.7);
  const px=x+Math.cos(a)*w*.58*r,py=y+h*.5+Math.sin(a)*h*.54*r;
  if(i)q.lineTo(px,py); else q.moveTo(px,py); } q.closePath(); q.fillStyle='rgba(3,6,10,.5)'; q.fill(); q.clip();
   // a pocket cut into the wall
 runSteps(mineRock(q,x-w*.7,w*1.4,y-10,y+h+20,intRockDeep(pal.rock),U*.05,sd+11)); q.restore();
 q.save(); q.beginPath(); q.rect(x-w*.66,0,w*1.32,H); q.clip(); // no fork of it runs over the racks and planks beside
 mineSeam(q,x-w*.2,y+h*.04,h*.95,pal.vein,sd,1); mineSeam(q,x+w*.22,y+h*.1,h*.7,pal.vein,sd+5,.85); q.restore();
 mineCrystals(q,x+w*.04,y+h*.64,w*.3,-1.3,5,pal.vein,sd); mineCrystals(q,x-w*.26,y+h*.4,w*.19,-2.1,4,pal.vein,sd+3);
  mineCrystals(q,x+w*.28,y+h*.3,w*.15,-.8,3,pal.vein,sd+6);
 out.glints.push({x:g.xL+x+w*.04,y:g.T+y+h*.5,r:w*.42},{x:g.xL+x-w*.26,y:g.T+y+h*.32,r:w*.24},{x:g.xL+x+w*.26,y:g.T+y+h*.2,r:w*.2}); }
function intRockDeep(c){ return [c[0]*.62,c[1]*.68,c[2]*.74]; }
/** A crossing gallery seen end on: timber sets shrinking into the dark, rails, one lamp far off. */
function mineSideDrift(q,g,it,out){ const H=g.J-g.T,w=it.w*.96,h=g.U*.58,x=it.x,hw=w/2;
 const set=k=>[[x-hw*k,H+2-h*.14*(1-k)],[x-hw*.84*k,H-h*(.5+.5*k)+h*.06*(1-k)],
  [x+hw*.84*k,H-h*(.5+.5*k)+h*.06*(1-k)],[x+hw*k,H+2-h*.14*(1-k)]];
 intPoly(q,set(1)); q.fillStyle='#040609'; q.fill(); q.save(); intPoly(q,set(1)); q.clip();
 intPoly(q,[[x-hw,H+2],[x+hw,H+2],[x+hw*.2,H-h*.11],[x-hw*.2,H-h*.11]]); q.fillStyle='#151a20'; q.fill();
 q.strokeStyle='#59616d'; q.lineWidth=2; q.beginPath(); for(const s of [-1,1]){ q.moveTo(x+s*hw*.42,H+2); q.lineTo(x+s*hw*.08,H-h*.11);
  } q.stroke();
 for(const k of [.26,.4,.6,.8]){ const p=set(k); q.lineJoin='miter';
  for(const [lw,c] of [[hw*.15*k+3,INT_INK],[hw*.15*k,intMix([96,72,50],k*.9)]]){
   q.strokeStyle=String(c); q.lineWidth=Number(lw); q.beginPath(); p.forEach((a,i)=>i?q.lineTo(a[0],a[1]):q.moveTo(a[0],a[1]));
    q.stroke(); } }
 q.restore(); out.flames.push({x:g.xL+x+hw*.05,y:g.T+H-h*.42,k:.42,r:170});
 mineLog(q,x-hw-2,H+2,x-hw*.86,H-h+4,g.U*.042); mineLog(q,x+hw+2,H+2,x+hw*.86,H-h+4,g.U*.042,[74,54,39]);
  mineLog(q,x-hw*1.12,H-h,x+hw*1.12,H-h-2,g.U*.055); }
/** Old planking holding the rock back, with the shift's chalk tally. */
function mineLagging(q,g,it,_o,pal){ const H=g.J-g.T,w=it.w*1.04,h=g.U*.6,x=it.x,y=H-h,n=6; q.fillStyle='rgba(2,3,6,.55)';
 q.fillRect(x-w/2-4,y-4,w+10,h+6);
 for(let i=0;i<n;i++){ const bh=h/n,v=extHash(it.seed+i*3.3),o=(v-.5)*8; if(v>.9)continue;
  intFade(q,x-w/2+o,y+i*bh+1,w,bh-3,0,y+i*bh,0,y+i*bh+bh,[[0,pal.wood[2]],[.2,pal.wood[0]],[1,pal.wood[1]]]);
  q.strokeStyle=INT_INK; q.lineWidth=1.5; q.strokeRect(x-w/2+o,y+i*bh+1,w,bh-3); q.strokeStyle='rgba(8,5,3,.4)'; q.lineWidth=.8;
  for(let j=0;j<3;j++){ q.beginPath(); q.moveTo(x-w/2+o+3,y+i*bh+bh*(.3+.2*j));
   q.quadraticCurveTo(x,y+i*bh+bh*(.3+.2*j)+v*5-2,x+w/2+o-3,y+i*bh+bh*(.3+.2*j)); q.stroke(); } }
 intTexture(q,x-w/2,y,w,h,.5); q.strokeStyle='rgba(226,232,236,.5)'; q.lineWidth=1.8; q.lineCap='round'; q.beginPath();
 for(let r=0;r<2;r++)for(let i=0;i<3+r;i++){ const bx=x-w*.36+i*w*.19,by=y+h*(.22+.2*r); for(let k=0;k<4;k++){ q.moveTo(bx+k*4.4,by);
  q.lineTo(bx+k*4.4-1,by+13); } q.moveTo(bx-3,by+11); q.lineTo(bx+17,by+2); } q.stroke();
 for(const s of [-1,1])mineLog(q,x+s*w*.42,H+2,x+s*w*.4,y-g.U*.04,g.U*.036); }
/** Picks, a shovel and a coil of rope on a peg rail; in ink two rails take turns. */
function mineTools(q,g,it){ const H=g.J-g.T,w=it.w,x=it.x,y=H-g.U*.58,k=g.U/330;
 const name=(it.n||0)%2?'tools':'tools2',p=INK_PROPS['pit-'+name];
 if(intKitPut(q,name,x,y+p[8]*w*.96/p[7],w*.96/p[7]))return; q.beginPath(); q.rect(x-w/2,y,w,g.U*.03);
 intInk(q,'#57402c',1.7);
 const haft=(dx,l,r)=>{ q.save(); q.translate(x+dx,y+6); q.rotate(r); q.scale(k,k); mineLog(q,0,0,0,l,5.5,[120,90,62]);
  return()=>q.restore(); };
 for(const [dx,r] of [[-w*.34,.05],[-w*.02,-.06]]){ const e=haft(dx,104,r); q.beginPath(); q.moveTo(-30,14);
  q.quadraticCurveTo(0,-8,30,14); q.quadraticCurveTo(0,4,-30,14); intInk(q,'#7c8797',1.8); e(); }
 const e=haft(w*.3,86,.04); intPoly(q,[[-12,84],[12,84],[13,108],[0,122],[-13,108]]); intInk(q,'#59636f',1.8); e();
 for(const [lw,c] of [[6,INT_INK],[3.4,'#9b8258']]){ q.strokeStyle=String(c); q.lineWidth=Number(lw); q.beginPath(); for(let i=0;i<3;
  i++)q.ellipse(x+w*.14,y+30*k+i*2.4,10*k,19*k,0,0,6.283); q.stroke(); } }
/** The tally board by the gate: one brass tag per man below. */
function mineTallies(q,g,it){ const w=it.w*.9,h=g.U*.32,x=it.x,y=g.J-g.T-g.U*.7;
 if(intKitHang(q,'tallies',x,y-h*.1,w*.96))return;
 q.fillStyle='rgba(2,3,6,.5)';
 q.fillRect(x-w/2+4,y+6,w+3,h+3); intBox(q,x,y,w,h,[86,62,42],2); intTexture(q,x-w/2,y,w,h,.5);
 q.fillStyle='rgba(232,222,196,.75)'; q.fillRect(x-w*.3,y+h*.06,w*.6,h*.1); for(let r=0;r<4;r++)for(let i=0;i<7;
  i++){ const px=x-w*.42+i*w*.14,py=y+h*(.28+.18*r); q.fillStyle='#15100b'; q.fillRect(px-.8,py-3,1.6,4);
  if(extHash(i*3.1+r*7.7+it.seed)>.93)continue; q.beginPath(); q.ellipse(px,py+5,w*.036,w*.044,0,0,6.283);
   intInk(q,extHash(i+r*9)>.3?'#b08a46':'#7b6337',1.1); } }
/** Barred rack of cast silver. */
function mineBullion(q,g,it,out){ const H=g.J-g.T,w=it.w*1.02,h=g.U*.6,x=it.x,y=H-h; q.fillStyle='#07090d'; q.fillRect(x-w/2,y,w,h);
 const n=4,rh=h/n;
 for(let r=0;r<n;r++){ const by=y+rh*(r+1)-4,v=extHash(it.seed+r*7.7);
  const ink=intKitShelf(q,v>.3?'bars':'bars2',x,by+1,w*(v>.3?.9:.66),rh*.72);
  for(let k=0;!ink&&k<2;k++)for(let i=0;i<5-k;i++){ if(extHash(it.seed+r*5.1+i*3.3+k)>.84)continue;
  const bw=w*.17,bx=x-w*.43+i*w*.18+k*w*.09,yy=by-k*rh*.26;
   intPoly(q,[[bx,yy],[bx+bw*.14,yy-rh*.24],[bx+bw*.86,yy-rh*.24],[bx+bw,yy]]);
    intInk(q,intMix([176,190,206],.62+.44*extHash(i+r*3)),1.3); q.fillStyle='rgba(255,255,255,.55)';
    q.fillRect(bx+bw*.17,yy-rh*.23,bw*.64,1.4); }
  q.beginPath(); q.rect(x-w/2,by,w,5); intInk(q,'#4e3a29',1.4); }
 intBars(q,[0,1,2,3,4,5].map(i=>[[x-w*.45+i*w*.18,y],[x-w*.45+i*w*.18,H]]),3.4,'#343c48');
  intBars(q,[[[x-w/2,y+h*.36],[x+w/2,y+h*.36]]],4,'#3c4553');
 q.strokeStyle=INT_INK; q.lineWidth=8; q.strokeRect(x-w/2,y,w,h+6); q.strokeStyle='#4b5462'; q.lineWidth=4.6;
  q.strokeRect(x-w/2,y,w,h+6); q.beginPath(); q.rect(x-8,y+h*.45,16,20); intInk(q,'#8c6f3a',1.8);
 out.glints.push({x:g.xL+x,y:g.T+y+h*.3,r:w*.4},{x:g.xL+x-w*.2,y:g.T+y+h*.7,r:w*.3}); }
/** Saint Barbara in a hewn niche with her tower, candles burning at her feet. */
function mineAltar(q,g,it,out){ const H=g.J-g.T,w=it.w*.86,h=g.U*.64,x=it.x,y=H-h,b=H-g.U*.17; doorArch(q,x,w*.46,y,b);
 q.fillStyle='#0b0d12'; q.fill(); q.strokeStyle=INT_INK; q.lineWidth=9; q.stroke(); q.strokeStyle='#8a7c69'; q.lineWidth=5; q.stroke();
 const hg=q.createRadialGradient(x,y+h*.24,2,x,y+h*.3,w*.6); hg.addColorStop(0,'rgba(255,208,130,.5)');
  hg.addColorStop(1,'rgba(255,170,80,0)'); q.fillStyle=hg; q.fillRect(x-w*.46,y,w*.92,b-y);
 if(!intKitHigh(q,'saint',x,b+1,(b-y)*.93))mineSaint(q,x,b,(b-y)*.8);
 q.beginPath(); q.rect(x-w*.6,b,w*1.2,g.U*.035); intInk(q,'#948673',2); q.beginPath();
  q.rect(x-w*.5,b+g.U*.035,w,H-b-g.U*.035+2); intInk(q,'#5d5346',2);
 q.fillStyle='#7a2430'; q.fillRect(x-w*.2,b,w*.4,g.U*.1); q.fillStyle='#c9a45c'; q.fillRect(x-w*.2,b+g.U*.088,w*.4,2.4);
  q.strokeStyle='#c9a45c'; q.lineWidth=2; q.beginPath(); q.moveTo(x-6,b+g.U*.07); q.lineTo(x+6,b+g.U*.03); q.moveTo(x+6,b+g.U*.07);
  q.lineTo(x-6,b+g.U*.03); q.stroke();
 for(const [dx,l] of [[-.5,15],[-.36,9],[.36,12],[.5,17]]){ q.fillStyle='#e0d3b0'; q.fillRect(x+w*dx-3,b-l,6,l);
  out.flames.push({x:g.xL+x+w*dx,y:g.T+b-l-4,k:.72,r:120}); } }
/** The saint's figure, `h` tall on (x,y): crown, veil, long gown, the tower at her side. */
function mineSaint(q,x,y,h){ q.save(); q.translate(x,y); q.scale(h/100,h/100); const lit=(x0,x1,a)=>{ const f=q.createLinearGradient(x0,
 0,x1,0);
  a.forEach((c,i)=>f.addColorStop(i/(a.length-1),c)); return f; };
 intPoly(q,[[15,0],[16.5,-46],[31.5,-46],[33,0]]); intInk(q,lit(15,33,['#c4b496','#8d7d64','#4c4132']),1.2);
  // her tower, three windows for the Trinity
 q.strokeStyle='rgba(40,30,20,.4)'; q.lineWidth=.7; q.beginPath(); for(let i=1;i<9;i++){ q.moveTo(16,-i*5); q.lineTo(32,-i*5);
  q.moveTo(20+i%2*5,-i*5); q.lineTo(20+i%2*5,-i*5+5); } q.stroke();
 for(const yy of [-34,-23,-12]){ doorArch(q,24,2.6,yy-6,yy); q.fillStyle='#120d0a'; q.fill(); }
 q.beginPath(); q.moveTo(14,-46); for(let i=0;i<5;i++){ q.lineTo(14+i*4.4,-53); q.lineTo(16.4+i*4.4,-53); q.lineTo(16.4+i*4.4,-50);
  q.lineTo(18.4+i*4.4,-50); } q.lineTo(34,-46); q.closePath(); intInk(q,'#a4957a',1);
 q.beginPath(); q.moveTo(-16,0); q.bezierCurveTo(-15,-26,-12,-46,-10,-63); q.lineTo(10,-63); q.bezierCurveTo(12,-46,14,-26,17,0);
  q.closePath(); intInk(q,lit(-16,17,['#f2e6c8','#c2b08c','#6a5a42']),1.3); // robe
 for(const [a,w] of [[-9,2.4],[-3,3],[3,2.2],[9,2.6]]){ q.strokeStyle='rgba(58,42,28,.55)'; q.lineWidth=w*.6; q.beginPath();
  q.moveTo(a*.45,-54); q.quadraticCurveTo(a*.7,-28,a*1.35,-1); q.stroke(); q.strokeStyle='rgba(255,248,224,.5)'; q.lineWidth=.8;
  q.beginPath(); q.moveTo(a*.45-1.4,-54); q.quadraticCurveTo(a*.7-1.6,-28,a*1.35-2,-1); q.stroke(); }
 q.strokeStyle='#b98f42'; q.lineWidth=1.8; q.beginPath(); q.moveTo(-9.6,-50); q.quadraticCurveTo(0,-46,9.8,-50); q.moveTo(-15.4,-2.6);
  q.quadraticCurveTo(0,-.6,16.4,-2.6); q.stroke();
 const red=lit(-22,22,['#d8584c','#9a2a30','#4c1018']); for(const s of [-1,1]){ q.beginPath(); q.moveTo(s*3,-67);
  q.bezierCurveTo(s*15,-66,s*17,-48,s*19,-26); q.quadraticCurveTo(s*21,-12,s*22,-1); q.lineTo(s*14,-1);
  q.bezierCurveTo(s*13,-24,s*9,-44,s*5,-60); q.closePath(); intInk(q,red,1.3);
  q.strokeStyle='rgba(40,4,10,.55)'; q.lineWidth=1; q.beginPath(); q.moveTo(s*9,-60); q.quadraticCurveTo(s*15,-34,s*18,-3); q.stroke();
   q.strokeStyle='#c99e4e'; q.lineWidth=1.1; q.beginPath(); q.moveTo(s*5,-60); q.bezierCurveTo(s*9,-44,s*13,-24,s*14,-1); q.stroke();
   } // mantle, gold hem
 q.lineCap='round'; for(const [w,c] of /** @type {[number,string][]} */([[5.6,INT_INK],[4,'#c9b48e']])){ q.strokeStyle=c; q.lineWidth=w;
  q.beginPath(); q.moveTo(-12,-50); q.quadraticCurveTo(-9,-42,-1,-45); q.moveTo(12,-50); q.quadraticCurveTo(10,-41,2,-44); q.stroke(); }
 q.strokeStyle='#7d9a4a'; q.lineWidth=1.2; q.beginPath(); q.moveTo(-1,-42); q.quadraticCurveTo(-7,-58,-14,-73); for(let i=0;i<8;
  i++){ const u=i/8,a=-3-u*10,b=-48-u*23; q.moveTo(a,b); q.lineTo(a-5,b-1); q.moveTo(a,b); q.lineTo(a+1.6,b-6); } q.stroke();
  // the martyr's palm
 q.beginPath(); q.moveTo(-9,-62); q.bezierCurveTo(-13,-76,-10,-92,0,-92); q.bezierCurveTo(10,-92,13,-76,9,-62);
  q.quadraticCurveTo(0,-66,-9,-62); q.closePath(); intInk(q,lit(-10,10,['#a4643a','#6a3a20','#2e160c']),1.2); // hair
 q.beginPath(); q.moveTo(-3,-72); q.lineTo(-3.4,-63); q.quadraticCurveTo(0,-60,3.4,-63); q.lineTo(3,-72); q.fillStyle='#b48a66';
  q.fill(); // neck, then the face
 q.beginPath(); q.moveTo(-6.4,-81); q.bezierCurveTo(-6.6,-90,6.6,-90,6.4,-81); q.bezierCurveTo(6.2,-74,2.6,-69,0,-69);
  q.bezierCurveTo(-2.6,-69,-6.2,-74,-6.4,-81); q.closePath(); q.fillStyle=lit(-6,7,['#f8e2c0','#dcb68e','#8a6244']); q.fill();
 q.strokeStyle='rgba(60,34,22,.9)'; q.lineWidth=.8; q.beginPath(); for(const a of [-3,3]){ q.moveTo(a-1.8,-79.4);
  q.quadraticCurveTo(a,-78.2,a+1.8,-79.4); q.moveTo(a-2,-82); q.quadraticCurveTo(a,-83.2,a+2,-82); } q.moveTo(.4,-80);
  q.lineTo(-.7,-75.8); q.lineTo(.8,-75.4); q.stroke(); // eyes cast down
 q.strokeStyle='#a8443c'; q.lineWidth=1.1; q.beginPath(); q.moveTo(-1.7,-72.8); q.quadraticCurveTo(0,-72.1,1.8,-72.8); q.stroke();
 intPoly(q,[[-7.4,-87],[-8.6,-96],[-4.6,-92],[-2.4,-98],[0,-93],[2.4,-98],[4.6,-92],[8.6,-96],[7.4,-87]]);
  intInk(q,lit(-8,8,['#ffe39a','#c9973e','#6e4c1c']),1.1); for(const a of [-4,0,4]){ q.fillStyle=a?'#3f6f9a':'#a02a34'; q.beginPath();
  q.arc(a,-89.4,1.1,0,6.283); q.fill(); }
 q.restore(); }
/** The guild's torn banner on its pole, and the board with the lamps of those who never came up (planks and votives stand in). */
function mineBanner(q,g,it,out,pal){ const H=g.J-g.T; if(!intKitHigh(q,'banner',it.x,H+2,g.U*.6))mineLagging(q,g,it,out,pal); }
function mineMemorial(q,g,it){ const H=g.J-g.T; if(!intKitHigh(q,'memorial',it.x,H+2,g.U*.55))mineVotives(q,g,it); }
/** Silver votives nailed to a board: hands, hearts and lamps. */
function mineVotives(q,g,it){ if(intKitHigh(q,'votives',it.x,g.J-g.T-g.U*.24,g.U*.44))return;
 const w=Math.max(34,it.w*.8),h=g.U*.36,x=it.x,y=g.J-g.T-g.U*.68; intBox(q,x,y,w,h,[92,66,44],2);
 intTexture(q,x-w/2,y,w,h,.5); const n=Math.max(2,Math.round(w/26));
 for(let r=0;r<4;r++)for(let i=0;i<n;i++){ const v=extHash(it.seed+r*5.7+i*3.1),px=x-w*.5+w*(i+.5)/n,py=y+h*(.16+.23*r);
  if(v>.86)continue; q.beginPath(); if(v<.32){ q.moveTo(px,py+6); q.bezierCurveTo(px-11,py-2,px-5,py-9,px,py-3);
  q.bezierCurveTo(px+5,py-9,px+11,py-2,px,py+6); }
  else if(v<.6){ q.rect(px-3,py-7,6,13); q.moveTo(px-6,py-2); q.rect(px-6,py-2,12,3); } else q.ellipse(px,py,5,7,0,0,6.283);
   intInk(q,v<.5?'#c3cfdb':'#93a0af',1.2); } }
/** Beam pump: rising main, rod and a rocking lever gone to rust. */
function minePump(q,g,it){ const H=g.J-g.T,top=g.top-g.T+g.U*.085,w=it.w,x=it.x,U=g.U; intBox(q,x-w*.16,top,w*.17,H-top+2,[74,82,88],2);
 for(let i=0;i<5;i++){ const y=top+(H-top)*(.1+.2*i); q.beginPath(); q.rect(x-w*.28,y,w*.24,U*.025); intInk(q,'#5c6670',1.6);
   q.fillStyle='rgba(140,70,34,.35)'; q.fillRect(x-w*.22,y+U*.025,w*.06,U*.08); }
 mineLog(q,x+w*.22,H+2,x+w*.22,H-U*.56,w*.13); mineLog(q,x-w*.4,H-U*.5,x+w*.56,H-U*.63,w*.11,[104,78,54]); q.beginPath();
  q.arc(x+w*.22,H-U*.585,w*.06,0,6.283); intInk(q,'#7c8797',2);
 intBars(q,[[[x-w*.36,H-U*.5],[x-w*.36,H+2]]],3.4,'#59636f'); intBox(q,x-w*.16,H-U*.2,w*.4,U*.2+2,[66,74,80],2);
  q.fillStyle='rgba(150,215,225,.3)'; q.fillRect(x-w*.36,H-U*.09,w*.06,U*.09);
 intTexture(q,x-w*.4,top,w*.6,H-top,.4); }
/** Masonry slot for the great wheel (the wheel itself turns live: mineWheel). */
function mineWheelSlot(q,g,it,out){ const H=g.J-g.T,top=g.top-g.T+g.U*.085,R0=it.w/2,x=it.x,y=H-R0*.78; q.beginPath();
 q.rect(x-R0*1.16,Math.max(top,y-R0*1.16),R0*2.32,H+2); q.fillStyle='#05080c'; q.fill();
 const l=q.createRadialGradient(x,y,R0*.2,x,y,R0*1.3); l.addColorStop(0,'rgba(90,170,185,.3)'); l.addColorStop(1,'rgba(90,170,185,0)');
  q.fillStyle=l; q.fillRect(x-R0*1.16,top,R0*2.32,H-top);
 for(const s of [-1,1]){ const px=x+s*R0*1.2; mineLog(q,px,H+2,px,top+3,g.U*.06); for(let i=0;i<7;i++){ const yy=H-(i+1)*g.U*.06;
  intBox(q,px+s*g.U*.07,yy,g.U*(.08+.03*(i%2)),g.U*.058,[88,94,108],1.5); } }
 mineLog(q,x-R0*1.36,Math.max(top+8,y-R0*1.1),x+R0*1.36,Math.max(top+8,y-R0*1.1),g.U*.06); out.wheel={x:g.xL+x,y:g.T+y,r:R0};
 q.save(); /* one lamp always burns by the wheel */ mineLamp(q,g,{x:x+R0*1.2},out); q.restore(); }
/** Dead end: the roof has come down; snapped props, boulders, a boot, a lamp still lit. */
function mineCaveIn(q,g,it,out){ const H=g.J-g.T,w=it.w,h=g.U*.62,x=it.x,sd=it.seed;
 const ink=INK_ON&&!!inkPic('fall'),top=ink?H-h*.8:H-h,side=ink?.36:.42;
 intPoly(q,[[x-w*(side+.08),H+2],[x-w*side,top-(ink?h*.08:0)],[x+w*side,top],[x+w*(side+.08),H+2]]); q.fillStyle='#040609'; q.fill();
 const candle=()=>{ out.flames.push({x:g.xL+x-w*.3,y:g.T+H-12,k:.6,r:130});
  q.beginPath(); q.rect(x-w*.3-6,H-10,12,11); intInk(q,'#6c5330',1.6); };
 if(ink&&intKitShelf(q,'cavein',x,H+6,w*1.3,h*1.1)){ candle(); return; }
 mineLog(q,x-w*.52,H+2,x-w*.43,H-h,g.U*.05); mineLog(q,x+w*.52,H+2,x+w*.46,H-h*.5,g.U*.05);
  mineLog(q,x-w*.55,H-h,x+w*.2,H-h*.82,g.U*.06); mineLog(q,x+w*.62,H-h*.26,x+w*.08,H-h*.74,g.U*.052,[78,58,42]);
 for(let i=0;i<40;i++){ const v=extHash(sd+i*2.3),f=i/40,b=(14+v*28)*(w/200+.25),s=30+v*30,px=x+(extHash(sd+i*4.9)-.5)*w*(.5+.8*f),
  py=H-(1-f)*h*.66*Math.max(.1,1-Math.abs(px-x)/w)+2; q.save(); q.translate(px,py); q.rotate((v-.5)*1.2);
  intPoly(q,[[-b/2,-b*.2],[-b*.1,-b*.44],[b*.42,-b*.3],[b/2,b*.2],[-b*.36,b*.32]]); intInk(q,`rgb(${s|0},${s+3|0},${s+9|0})`,1.7);
   intPoly(q,[[-b/2,-b*.2],[-b*.1,-b*.44],[b*.42,-b*.3],[0,-b*.06]]); q.fillStyle='rgba(215,226,238,.2)'; q.fill(); q.restore(); }
 candle(); }

/* ---- on the floor ---- */
function mineCartNear(q,x,y,k,sd){ intShadow(q,x,y,78*k); if(intKitPut(q,'cart',x,y,k))return;
 q.save(); q.translate(x,y); q.scale(k*.92,k*.92); mineCartBody(q,sd);
 q.restore(); }
/** Ore cart standing on (0,0), about 120 px wide: wheels, riveted tub, a load of ore. Shared with the curio prop. */
function mineCartBody(q,sd){ for(const s of [-1,1]){ q.beginPath(); q.arc(s*34,-13,13,0,6.283); intInk(q,'#39404b',2.2); q.beginPath();
 q.arc(s*34,-13,4,0,6.283); intInk(q,'#7c8797',1.6); }
 q.beginPath(); q.rect(-52,-30,104,9); intInk(q,'#2b313b',2); for(let i=0;i<13;i++){ const v=extHash(sd+i*3.3),px=-46+i*7.6,r=8+v*9;
  intPoly(q,[[px-r,-74],[px-r*.4,-78-r*.9],[px+r*.6,-78-r*.6],[px+r,-74]]);
  intInk(q,v>.62?'#a9c6d4':intMix([86,92,104],.7+v*.5),1.5); } intPoly(q,[[-62,-78],[62,-78],[50,-28],[-50,-28]]);
   const f=q.createLinearGradient(-60,0,60,0); f.addColorStop(0,'#6b5a4c'); f.addColorStop(.45,'#4d4340'); f.addColorStop(1,'#25232a');
   intInk(q,f,2.4);
 q.fillStyle='rgba(150,78,38,.35)'; for(let i=0;i<7;i++){ q.beginPath(); q.ellipse(-44+i*15,-50+extHash(i+sd)*16,5,9,0,0,6.283);
  q.fill(); } q.beginPath(); q.rect(-65,-82,130,8); intInk(q,'#59616c',2);
 q.fillStyle='rgba(225,235,245,.45)'; q.fillRect(-63,-81,126,1.6); for(const a of [-46,-16,16,46]){ doorStud(q,a,-68);
  doorStud(q,a*.86,-35); } }
function mineTimbers(q,x,y,k,sd){ intShadow(q,x,y,84*k); if(intKitPut(q,'timbers',x,y,k))return;
 for(const [a,b,r] of [[-64,-7,0],[-58,-7,0],[-52,-21,.02],[-40,-34,-.03]]){
 const l=(a===-58?0:118)*k; if(l)mineLog(q,x+a*k,y+b*k,x+a*k+l,y+(b+r*100)*k,14*k,[96+extHash(sd+b)*18,72,50]); }
 for(const [dx,dy] of [[66,-7],[68,-21]]){ q.beginPath(); q.ellipse(x+(dx-12)*k,y+dy*k,5*k,7*k,0,0,6.283); intInk(q,'#a8845c',1.4); } }
function mineSpoil(q,x,y,k,sd){ intShadow(q,x,y,70*k); if(!intKitPut(q,'spoil',x,y+4*k,k))intHeap(q,x,y,k*1.15,sd);
 mineCrystals(q,x-14*k,y-16*k,30*k,-1.75,4,'170,222,230',sd);
 mineCrystals(q,x+30*k,y-8*k,19*k,-1.1,3,'170,222,230',sd+4); }
function mineIngots(q,x,y,k){ intShadow(q,x,y,62*k); if(intKitPut(q,'ingots',x,y,k))return;
 for(let r=0;r<3;r++)for(let i=0;i<4-r;
 i++){ const bx=x+(-62+i*31+r*15.5)*k,by=y-r*13*k; intPoly(q,[[bx,by],[bx+5*k,by-13*k],[bx+25*k,by-13*k],[bx+30*k,by]]);
  intInk(q,intMix([178,192,208],.66+.36*extHash(i+r*4)),1.5); q.fillStyle='rgba(255,255,255,.6)'; q.fillRect(bx+6*k,by-12.4*k,18*k,1.4);
   } }
