/* The Hollow Estate · js/village-items.js
   The small things that always stand in the village and by its road, painted into the ground: street lamps and the torches and fire
   baskets before them, walls and fences, the well, the cart, wood, barrels, boulders, the wayside shrine, the crosses of the fallen.
   The owner's designs, drawn with more care (owner 2026-12-30: improved drawings, never cut out of the paintings): docs/VILLAGE.md.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-craft.js. */
'use strict';
/* ---- Light ---- */
/** Street lamp: two stone steps, a cast-iron post with rings and a ladder bar, a lantern of glass under snow. */
function vLamp(c,x,y){ const r=vkRng(x,y); vFoot(c,x+.05,y+.015,.27,.09,.6); vGlow(c,x,y-.71,.62,'255,196,104',.38);
 vkTo(c,x-.02,y,.94,()=>{ const M=VK.iron; vkStone(c,-13,-6,26,7,r); vkStone(c,-9.4,-16,18.8,10.4,r);
  vkSnow(c,-13,-8.6,-6,2.4,r,.4); vkSnow(c,8.8,13,-6,2,r,.4); vkSnow(c,-9.2,9.2,-15.6,4,r,.7);
  vkFill(c,[[-5.6,-17.4],[-5,-22,-2.6,-26],[2.6,-26],[5,-22,5.6,-17.4]],M[1],1.6);
  vkLine(c,[[-3.8,-18.6],[-3.4,-22,-1.8,-25]],M[3],1.1);
  vkFill(c,[[-2.5,-26],[-2,-66],[2,-66],[2.5,-26]],M[1],1.6); vkLine(c,[[-1.1,-27],[-.8,-65]],M[3],1);
  for(const [h,w] of [[-27,4.4],[-31,3.6],[-49,3.6],[-65,4.4]])vkBand(c,0,h,w,1.2);
  vkRod(c,[[-10,-59],[10,-59]],1.7,false); vkLine(c,[[-9.4,-59.6],[8,-59.6]],'#c9daec',.9);
  for(const s of [-1,1]){ vkOval(c,s*10.4,-59,1.9,1.9,M[2],1.1); vkLine(c,[[s*2,-53],[s*7,-53.6,s*7.4,-58]],VK.ink,1.5); }
  vkLantern(c); }); }
/** The lantern on top of the lamp, its foot at -66. */
function vkLantern(c){ const M=VK.iron,g=c.createRadialGradient(0,-74,0,0,-74,14);
 for(const [q,col] of /** @type {[number,string][]} */([[0,'#fffbe2'],[.4,'#ffd57c'],[.75,'#ffa63c'],[1,'#c9651a']]))g.addColorStop(q,col);
 vkFill(c,[[-6.4,-66.4],[-9.4,-84],[9.4,-84],[6.4,-66.4]],/** @type {any} */(g),2);
 for(const s of [-1,1])vkLine(c,[[s*2.6,-66.4],[s*3.7,-84]],VK.ink,1.4);
 vkFill(c,[[-1.2,-68],[-2.2,-73,0,-78],[2.2,-73,1.2,-68]],'#fffdf0',0);
 vkFill(c,[[-7.6,-66.8],[7.6,-66.8],[6,-64.4],[-6,-64.4]],M[2],1.3);
 vkFill(c,[[-12,-83.4],[-6.4,-86,-4.2,-92],[-3,-95.4],[3,-95.4],[4.2,-92],[6.4,-86,12,-83.4]],M[1],1.7);
 vkLine(c,[[3,-86],[2.4,-91,2,-94]],M[2],1); vkFill(c,[[-1.4,-95.4],[-2.2,-98,0,-102.6],[2.2,-98,1.4,-95.4]],M[2],1.2);
 vkFill(c,[[-11,-84],[-6.6,-87.6,-4.6,-92.6],[-3.8,-96.8,-.6,-96.6],[2.2,-96,1.4,-93],[-.6,-90.6,.6,-88],[2.8,-86.4,5,-84.6],
  [1,-83,-2,-84.6],[-6,-82.4,-11,-84]],'#dfebf8',0);
 vkLine(c,[[-9,-84],[-5,-83,-2,-84.6],[1,-83.4,4.6,-84.6]],'#86a3c4',1); }
/** The torch of the Hamlet: a hewn post wedged with stones, an iron cage, a flame. */
function vTorch(c,x,y){ const r=vkRng(x,y); vFoot(c,x+.02,y+.01,.25,.08,.55); vGlow(c,x-.03,y-.74,.58,'255,170,80',VSTYLE.torchGlow);
 vkTo(c,x-.055,y,1,()=>{ vkBeam(c,-11,-1,-2.4,-19,4,r); vkBeam(c,11,-.4,2.4,-17,4,r); vkBeam(c,0,0,.6,-62,7.4,r);
  vkStone(c,-8.4,-5.4,8.2,6.4,r); vkStone(c,.6,-4.6,8.6,5.8,r); vkDrift(c,-1,17,4); vkSnow(c,-8,-1.6,-5,2.2,r,.3);
  vkBand(c,.1,-50,4.7,1.5); vkBand(c,.1,-57,4.7,1.5); vkFlame(c,.4,-66,15,25);
  vkIn(c,[[-8.8,-71.5],[-7.4,-63,-3.4,-59.6],[4.4,-59.6],[8.2,-63,9.6,-71.5]],()=>{ c.fillStyle='rgba(52,16,6,.72)';
   c.fillRect(-12,-73,24,15); for(const [a,b,s] of [[-4,-63,2.4],[1,-62,2.8],[5,-64,2]])vkCoal(c,a,b,s); });
  for(const [a,b] of [[-8.8,-3.4],[-3.2,-1.2],[3.6,1.8],[9.6,4.4]])vkRod(c,[[a,-73],[a*.95,-64,b,-59.4]],1.4);
  vkRod(c,[[-9,-70],[.4,-67.6,9.6,-70]],1.6,false); vkLine(c,[[-8,-70.2],[-3,-69,0,-68.8]],VK.iron[3],.7);
  vkFill(c,[[-4.6,-61],[5.4,-61],[4.6,-57.6],[-3.8,-57.6]],VK.iron[1],1.3); }); }
/** The fire basket of the Hamlet, on three legs. */
function vBrazier(c,x,y){ vFoot(c,x+.02,y+.01,.28,.09,.55); vGlow(c,x-.055,y-.72,.62,'255,166,76',VSTYLE.torchGlow);
 vkTo(c,x-.055,y,1,()=>{ const M=VK.iron; vkDrift(c,0,19,3.6);
  vkRod(c,[[3,2.4],[1.6,-52]],2.1); vkRod(c,[[-16,-.4],[-7,-24,-4.6,-54]],2.4); vkRod(c,[[16,-1],[7,-24,4.6,-54]],2.4,false);
  for(const [a,b] of [[-16.4,0],[16.4,-.6],[3,2.8]])vkFill(c,[[a-2.6,b+.8],[a-2,b-1.6],[a+2,b-1.6],[a+2.6,b+.8]],M[1],1.1);
  vkRod(c,[[-9.6,-19],[1,-15.4,9.6,-19.4]],1.5,false); vkLine(c,[[-8.6,-19.6],[-2,-17.4,2,-17]],'#b9cde4',.9);
  vkFlame(c,.4,-66,22,27);
  vkIn(c,[[-14,-69],[-12.6,-57,-6,-52.6],[6,-52.6],[12.6,-57,14,-69]],()=>{ c.fillStyle='rgba(56,18,8,.8)'; c.fillRect(-16,-70,32,20);
   for(const [a,b,s] of [[-8,-60,3],[-2.6,-57,3.2],[3.4,-58.4,3.4],[8.8,-61.4,2.8],[-4.6,-63,2.8],[1,-63.6,2.6],[6,-64.6,2.4]])
    vkCoal(c,a,b,s); });
  for(const [a,b] of [[-14,-6],[-8,-3],[-1.6,-.4],[5.4,2.6],[14,6]])vkRod(c,[[a*1.04,-72],[a*.95,-60,b,-52.8]],1.5);
  vkRod(c,[[-14,-68],[0,-64.4,14,-68]],1.9,false); vkLine(c,[[-13,-68.4],[-6,-66.4,-1,-66.2]],M[3],.8);
  vkRod(c,[[-11.4,-59.6],[0,-56,11.4,-59.6]],1.4,false); vkFill(c,[[-7.4,-54.4],[7.4,-54.4],[5.4,-50.4],[-5.4,-50.4]],M[1],1.4);
  vkLine(c,[[-6,-53.4],[-1,-53.4]],M[3],.8); }); }

/* ---- Walls and fences ---- */
/** Yard walls and fences: 0 dry-stone wall, 1 wrought iron between two piers, 2 split rails; some with a shrub or grass (vFenceBush).
 *  Upright, .1-.88 wide, foot at y+.6. */
function vFence(c,x,y,kind){ const B=vFenceBush(x,y),r=vkRng(x,y); vFoot(c,x+.52,y+.6,.56,.1,.5); c.save(); c.translate(x,y);
 if(B.kind==='behind')vBush(c,B.left?.3:.68,.48,.3,B.rnd); c.restore();
 vkTo(c,x+.49,y+.6,1,()=>[vkDryWall,vkIronFence,vkRails][(kind|0)%3](c,r)); c.save(); c.translate(x,y);
 if(B.kind==='end')vBush(c,B.left?.08:.91,.6,.24+B.rnd()*.07,B.rnd);
 if(B.kind==='grass')for(const gx of B.left?[.03,.12]:[.86,.95])vBush(c,gx,.6+B.rnd()*.03,.15+B.rnd()*.05,B.rnd,true); c.restore(); }
function vkDryWall(c,r){ vkCourses(c,-39,33,1,17,2,r,14); vkCourses(c,-37,30,-16,6.6,1,r,17); vkStone(c,33.4,-7,9,8,r,.5);
 vkStone(c,36,-1.6,6,4,r,.8); vkSnow(c,-38,30.6,-22,6.4,r,1.6); vkSnow(c,33.6,41.6,-6.8,2.6,r,.4);
 vkDrift(c,-14,30,4,.9); vkDrift(c,22,20,3,.8); }
function vkIronFence(c,r){ const M=VK.iron; vkCourses(c,-34,34,2,5.6,1,r,15); vkSnow(c,-32,32,-3.2,2,r,.4);
 vkRod(c,[[-36,-20],[36,-20]],1.6,false); vkRod(c,[[-36,-8],[36,-8]],1.6,false); vkLine(c,[[-33,-21],[30,-21]],'#c9daec',.9);
 for(let i=0;i<6;i++){ const a=-27+i*10.8,t=i%2?-29:-32.4,b=a+(i===4?2:0); vkRod(c,[[a,-3.4],[a+(b-a)*.4,-14,b,t]],1.3);
  vkFill(c,[[b,t-6.4],[b+2.1,t-2.2],[b+.7,t+.8],[b-.7,t+.8],[b-2.1,t-2.2]],M[1],1); vkLine(c,[[b-.8,t-2],[b,t-4.8]],M[3],.6); }
 for(let i=0;i<5;i+=2){ const a=-21.6+i*10.8;
  for(const s of [-1,1])vkLine(c,[[a,-9.4],[a+s*3.8,-10.4,a+s*3,-13.6],[a+s*2,-15.8,a+s*.9,-14]],VK.ink,1.4); }
 for(const x of [-38,38]){ vkCourses(c,x-6,x+6,3,24,3,r,15); vkStone(c,x-7.6,-25.4,15.2,4.6,r); vkSnow(c,x-7,x+7,-25.2,5,r,1); }
 vkDrift(c,-30,22,3.6,.85); vkDrift(c,26,24,3.4,.8); }
function vkRails(c,r){ for(const [a,b,ya,yb] of [[-37,-2,-18,-19.6],[1,37,-19,-17],[-37,-2,-8,-9],[1,37,-9,-6.4]]){
  vkBeam(c,a-2.4,ya,b+2.4,yb,4.6,r); const k=(yb-ya)/(b-a); c.save(); c.transform(1,k,0,1,0,-k*(a+b)/2); // the snow leans with its rail
  vkSnow(c,a+3,b-3-r()*8,(ya+yb)/2-2.2,2.5,r,.6); c.restore(); }
 for(const [x,h,t] of [[-37,26,-1.2],[-.6,28.6,.8],[37,24.6,1.6]]){ vkBeam(c,x,1.4,x+t,-h,6.6,r);
  vkSnow(c,x+t-3.6,x+t+3.6,-h,4.2,r,.7); vkDrift(c,x,15,3.4,.88); } }

/* ---- The well ---- */
/** A round of stones, two posts with a windlass, a shingled hood under snow. */
function vkWell(c,r){ const q=25,e=7.6,h=21,S=VK.stone,M=VK.iron,W=VK.wood,G='rgba(6,10,18,';
 const wall=[[-q,-h],[-q,-3],[-q*.72,e+.6,0,e-.4],[q*.72,e+.6,q,-3],[q,-h]]; vkFill(c,wall,S[0],0);
 vkIn(c,wall,()=>{ for(let k=0;k<3;k++){ const rh=(h+1)/3; let a=-1.62-(k%2?0:.24);
   while(a<1.6){ const b=a+.42+r()*.2,lo=Math.max(-1.571,a),hi=Math.min(1.571,b),xa=Math.sin(lo)*q,xb=Math.sin(hi)*q,m=(lo+hi)/2;
    if(xb-xa>1.4)vkStone(c,xa,-h+rh*k+Math.cos(m)*e-1,xb-xa-.3,rh-.2,r,m>.5?.95:m<-.2?0:.35); a=b; } }
  const g=c.createLinearGradient(-q,0,q,0); g.addColorStop(0,G+'.28)'); g.addColorStop(.28,G+'0)'); g.addColorStop(.62,G+'.08)');
  g.addColorStop(1,G+'.62)'); c.fillStyle=g; c.fillRect(-q,-h-8,2*q,h+20); });
 vkLine(c,wall,VK.ink,1.9); vkOval(c,0,-h,q+2.4,e+1.2,S[2],1.8);
 for(let i=0;i<13;i++){ const a=i/13*6.283+.2,u=Math.cos(a),v=Math.sin(a);
  vkLine(c,[[u*(q-5),-h+v*(e-2)],[u*(q+2),-h+v*(e+1)]],G+'.75)',1); }
 // snow on the rim: thick at the back and on the left, trodden away in front where they draw
 c.beginPath(); c.ellipse(0,-h-1.6,q+1.8,e+.9,0,2.25,6.55); c.ellipse(0,-h,q-5.6,e-2.2,0,6.55,2.25,true); c.closePath();
 c.fillStyle=vkFade(c,-q,0,q,0,'#f1f7fe','#a9c1dc'); c.fill(); c.strokeStyle=G+'.45)'; c.lineWidth=.9; c.stroke();
 vkOval(c,0,-h,q-5.4,e-2.2,'#26344a',1.6); c.save(); c.beginPath(); c.ellipse(0,-h,q-6,e-2.6,0,0,6.283); c.clip();
 vkOval(c,0,-h+1.6,q-6,e-2.4,'#070b13',0); c.restore();
 for(const s of [-1,1])vkBeam(c,s*19.4,-h+3,s*18.6,-55,5.2,r);
 vkBeam(c,-17,-44,17,-44,6,r); for(let i=0;i<6;i++)vkLine(c,[[-4.4+i*1.7,-47.2],[-5.2+i*1.7,-40.8]],i%2?'#c9ab78':'#8d7349',1.4);
 vkLine(c,[[-1.2,-41],[-1.2,-31]],VK.ink,2.2); vkLine(c,[[-1.2,-41],[-1.2,-31]],'#c0a272',1.1);
 vkRod(c,[[19,-44],[25,-44],[25,-37]],1.6,false); vkBeam(c,25,-37.6,29.4,-37.6,2.6,r); // the crank
 vkLine(c,[[-5.4,-25.6],[-5,-32.6,-1.2,-32.8],[2.6,-32.6,3,-25.6]],VK.ink,1.4);
 vkFill(c,[[-6.4,-27],[4,-27],[2.8,-17.4],[-5.2,-17.4]],W[2],1.5); for(const x of [-2.8,.5])vkLine(c,[[x,-26],[x,-18]],W[0],.8);
 vkLine(c,[[-5.8,-21],[3.4,-21]],M[2],1.5); vkLine(c,[[-5.8,-26],[3.4,-26]],M[2],1.3);
 vkBeam(c,-18.6,-47,-12,-54.6,3,r); vkBeam(c,18.6,-47,12,-54.6,3,r); vkWellHood(c,r); vkDrift(c,-6,28,5,.8); }
/** The hood of the well: of its four sides two are seen; rows of shingles, the snow sliding off. */
function vkWellHood(c,r){ const W=VK.wood,T=[1.4,-80],mix=(X,Y,u)=>[X[0]+(Y[0]-X[0])*u,X[1]+(Y[1]-X[1])*u];
 const side=(P,Q,a,b)=>{ vkFill(c,[T,P,Q],W[a],0); vkIn(c,[T,P,Q],()=>{ for(let k=1;k<=5;k++){ const n=k+1;
    const A=mix(T,P,k/5),B=mix(T,Q,k/5),C=mix(T,P,(k-1)/5),D=mix(T,Q,(k-1)/5);
    for(let i=0;i<n;i++){ const f=(i+(k%2?0:.5)-.25)/n,g=f+1/n,e=mix(A,B,g),l=mix(A,B,f),col=W[r()<.5?a:b];
     vkFill(c,[mix(C,D,f),mix(C,D,g),[e[0]+r()-.5,e[1]+r()*.9],[l[0]+r()-.5,l[1]+r()*.9]],col,1); } } });
  vkPath(c,[T,P,Q]); c.strokeStyle=VK.ink; c.lineWidth=1.9; c.stroke(); };
 side([-30,-52],[4,-48.4],2,1); side([4,-48.4],[30,-52.6],1,0);
 vkFill(c,[[-31.4,-51.6],[-20,-66,-4,-80.6],[1,-85.6,6,-80.6],[12,-74.4,17.6,-66.8],[14.6,-63.6,12.4,-66.4],[9.6,-68.6,8.6,-63],
  [7.4,-58.4,4.6,-62.4],[2.6,-66.4,.4,-61.4],[-1.4,-55,-5,-58.4],[-8.4,-61.6,-11,-55.6],[-13.4,-50.6,-17,-53.6],
  [-21,-55.6,-24,-51.6],[-28,-49.4,-31.4,-51.6]],vkFade(c,-20,-80,16,-50,'#f3f8fe','#9db7d4'),0);
 c.strokeStyle='rgba(6,10,18,.6)'; c.lineWidth=1; c.stroke();
 vkFill(c,[[21,-59],[25.6,-57.4,31,-52.6],[27,-51.2,23.4,-53],[19.6,-54.6,21,-59]],'#a9c1dc',0);
 for(const [a,b,l] of [[-26,-50.4,5],[-19.6,-51.4,3.4],[-9.6,-50.6,4.4],[12,-49,3.6]])
  vkFill(c,[[a-1,b],[a+1,b],[a+.2,b+l]],'#cfe0f2',.5); }

/* ---- Wood, barrels, stones, a shrine, a cart ---- */
/** Logs stacked beside a chopping block with an axe in it. */
function vkWoodyard(c,r){ for(const x of [-17,-10.4,-3.8,2.8])vkLog(c,x,-3.4,3.6,r); for(const x of [-13.7,-7.1,-.5])vkLog(c,x,-9,3.5,r);
 for(const x of [-10.4,-3.8])vkLog(c,x,-14.4,3.4,r); vkCap(c,[[-17,-11.6],[-14,-13.6],[-10,-18],[-4,-18],[0,-14],[3,-11.8]],2.6,2.4,r);
 vkSnow(c,-20.4,-17.4,-6.4,1.6,r,.3); vkBeam(c,14,1,14,-8.4,10.4,r); vkOval(c,14,-8.6,5.2,2,'#c49563',1.3);
 vkOval(c,13.6,-8.8,2.6,1,'rgba(86,54,28,.6)',0); vkLine(c,[[13,-10],[21.6,-21.4]],VK.ink,2.9); vkLine(c,[[13,-10],
   [21.6,-21.4]],VK.wood[2],1.5);
 vkFill(c,[[11.4,-9.6],[10.6,-14.4,14.4,-15.6],[16.6,-13.6],[14.2,-11.6,14.6,-8.6]],VK.iron[3],1.2);
 vkLine(c,[[11.8,-10.4],[11.4,-13.6,14,-14.6]],'#c3cfdc',.7);
 for(const [x,y] of [[7.6,.6],[20.4,1.2],[9.4,2.2]])vkFill(c,[[x,y],[x+2.6,y-1],[x+3,y+.4]],'#b98d5e',.6); vkDrift(c,-7,17,2.8,.8); }
/** A barrel w to each side and h high, its foot at (x, y). */
function vkBarrel(c,x,y,w,h,r){ const W=VK.wood,p=[[x-w*.84,y],[x-w*1.2,y-h/2,x-w*.84,y-h],[x+w*.84,y-h],[x+w*1.2,y-h/2,x+w*.84,y],
  [x,y+h*.10,x-w*.84,y]];
 vkFill(c,p,'#7d5937',0); vkIn(c,p,()=>{ for(let i=-2;i<=2;i++){ const u=i*w*.42; if(i<0){ c.globalAlpha=.45; c.fillStyle=W[3];
    c.fillRect(x+u-w*.18,y-h,w*.2,h*1.1); c.globalAlpha=1; } vkLine(c,[[x+u*.9,y-h],[x+u*1.24,y-h/2,x+u*.9,y+1]],'rgba(20,11,6,.7)',.7); }
  c.fillStyle=vkFade(c,x-w*.1,0,x+w,0,'rgba(6,10,18,0)','rgba(6,10,18,.4)'); c.fillRect(x-w,y-h,2*w,h*1.1);
  for(const q of [.2,.78]){ const a=[[x-w*1.1,y-h*q],[x,y-h*q+h*.10,x+w*1.1,y-h*q]]; vkLine(c,a,VK.ink,2.6); vkLine(c,a,VK.iron[2],1.3);
  } });
 vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.6; c.stroke(); vkOval(c,x,y-h,w*.84,w*.26,W[1],1.4);
 vkCap(c,[[x-w*.86,y-h],[x-w*.3,y-h-.6],[x+w*.4,y-h-.6],[x+w*.84,y-h]],h*.15,h*.12,r); }
/** A crate of boards, w wide and h high, its lower left corner at (x, y). */
function vkCrate(c,x,y,w,h,r){ vkBoards(c,[[x,y],[x,y-h],[x+w,y-h],[x+w,y]],x,x+w,y-h,y,4,r); c.fillStyle='rgba(158,118,76,.34)';
 c.fillRect(x+.8,y-h+.8,w-1.6,h-1.6);
 for(const P of [[[x+1.4,y-1.6],[x+w-1.4,y-h+1.6]],[[x+1.2,y-1.2],[x+w-1.2,y-1.2]],[[x+1.2,y-h+1.6],[x+w-1.2,y-h+1.6]]]){
  vkLine(c,P,VK.ink,2.9); vkLine(c,P,'#86643f',1.7); }
 vkSnow(c,x-.4,x+w+.4,y-h,h*.17,r,.6); }
function vkBarrels(c,r){ vkBarrel(c,10,-5,5.6,14,r); vkCrate(c,-17,0,14.6,13.6,r); vkBarrel(c,3,0,5.8,14.4,r);
  vkBarrel(c,15.4,1.4,5.4,12.6,r);
 vkDrift(c,-8,16,2.8,.8); vkDrift(c,10,14,2.6,.7); }
/** The wayside shrine: a pillar on a step, a light behind bars in its niche, a gabled roof with a cross. */
function vkShrine(c,r){ const S=VK.stone; vkStone(c,-9.6,-4,19.2,5,r); vkCourses(c,-5.8,5.8,-3.6,24,4,r,9);
  vkStone(c,-7.2,-29.6,14.4,3.4,r);
 const niche=[[-3.2,-12.6],[-3.2,-20],[-3,-24.6,0,-25],[3,-24.6,3.2,-20],[3.2,-12.6]]; vkFill(c,niche,'#2a1509',1.5);
 vkIn(c,niche,()=>{ const g=c.createRadialGradient(0,-16,0,0,-16,7); g.addColorStop(0,'#fff0b8'); g.addColorStop(.35,'#ffb347');
  g.addColorStop(1,'rgba(190,80,20,0)'); c.fillStyle=g; c.fillRect(-4,-26,8,14); });
 vkFill(c,[[-.8,-13],[-1.4,-15.6,0,-18.4],[1.4,-15.6,.8,-13]],'#fffbe0',0); for(const x of [-1.2,1.2])vkLine(c,[[x,-12.6],
   [x,-24]],VK.ink,.8);
 vkFill(c,[[-9.6,-29.6],[0,-39.6],[9.6,-29.6]],S[1],1.7); vkFill(c,[[1,-37.6],[8.2,-30.2],[2.6,-30.2]],S[0],0);
 vkLine(c,[[0,-39.6],[0,-46.6]],VK.ink,2); vkLine(c,[[-2.6,-44.2],[2.6,-44.2]],VK.ink,2); vkLine(c,[[-.3,-40],[-.3,-46]],VK.iron[3],.6);
 vkCap(c,[[-10.4,-29.4],[-5,-35],[0,-40],[4.4,-35.4],[8.4,-31]],2.2,2,r); vkSnow(c,-9.4,-6,-4,1.8,r,.3); vkDrift(c,-1,13,2.8,.85); }
/** A hand cart left standing, loaded with sacks. */
function vkHandCart(c,r){ vkBeam(c,12,-7.6,31,1.6,2.4,r); vkBeam(c,9,-9,28,-1,2,r); const sack=(x,y,w,h)=>{
  const p=[[x-w,y],[x-w*1.1,y-h*.8,x-w*.2,y-h],[x+w*.2,y-h],[x+w*1.1,y-h*.8,x+w,y]]; vkFill(c,p,'#7d6a4e',1.4); vkIn(c,p,()=>{
   c.fillStyle='#a08a66'; c.beginPath(); c.ellipse(x-w*.4,y-h*.6,w*.5,h*.4,-.4,0,6.283); c.fill();
   vkLine(c,[[x+w*.3,y-h*.8],[x+w*.6,y-h*.4,x+w*.4,y]],'rgba(30,20,10,.6)',.8); }); };
 sack(5,-13,6.4,8); sack(-7,-13,6.6,9.4); sack(-.8,-13.4,6,10.6);
 vkCap(c,[[-13,-19],[-7,-22.6],[-.6,-24.2],[5,-21.4],[10.8,-18]],2.4,2.2,r);
 vkBoards(c,[[-16.4,-15],[14.6,-15],[12,-4.6],[-13.4,-4.6]],-16.4,14.6,-15,-4.6,6,r); vkBeam(c,-17,-14.6,15.4,-14.6,2.6,r);
 vkSnow(c,-16,-6,-15.6,1.8,r,.4); vkWheel(c,-2,-6.4,8,r); vkDrift(c,-2,12,2.6,.8); }
/** One of the plain things: 0 boulders, 1 wood and axe, 2 barrels and a crate, 3 wayside shrine, 4 well, 5 hand cart; s = its size. */
function vProp(c,x,y,s,kind){ const k=(kind|0)%6,z=(s||.2)*5.6,r=vkRng(x,y); vFoot(c,x+.02,y+.015,z*.25,z*.085,.55);
 if(k===3)vGlow(c,x,y-z*.14,.18,'255,184,96',.3);
 if(k===4)return vkTo(c,x,y,.68*z/1.5,()=>vkWell(c,r));
 if(k)return vkTo(c,x,y,z*[0,.72,.78,.62,0,.72][k],()=>[null,vkWoodyard,vkBarrels,vkShrine,null,vkHandCart][k](c,r));
 const b=vSpotRng(x,y),g=b(); if(g<.45)vBush(c,x+(b()<.5?-.12:.12)*z/1.1,y-.02,.21*z/1.1,b,g<.15); // some have a bush or grass behind
 vkTo(c,x,y,z*.62,()=>{ vkRock(c,-9,-1.6,14,15,r); vkRock(c,13,-.6,11,11.6,r); vkRock(c,2.4,1.4,8.4,7.4,r); vkDrift(c,0,24,3,.8); }); }

/* ---- The crosses of the fallen ---- */
/** A stone cross where somebody fell on the road; a fresh one has a candle at its foot. */
function vGraveCross(c,x,y,fresh){ const r=vkRng(x,y),S=VK.stone; vFoot(c,x+.03,y+.01,.17,.055,.55);
 if(fresh)vGlow(c,x+.1,y-.05,.34,'255,190,98',.42);
 vkTo(c,x,y,1,()=>{ c.save(); c.rotate(((x*7.3)%1-.5)*.16); const o=[[-3.2,1],[-2.6,-18],[-8.6,-17.4],[-9.4,-23.6],[-2.8,-23.4],[-3.2,-31]];
  const p=[...o,...o.slice().reverse().map(([a,b])=>[-a*(.96+r()*.08),b])]; vkFill(c,p,S[2],0); vkIn(c,p,()=>{ c.fillStyle=S[1];
    c.fillRect(.8,-32,3,14); c.fillRect(-9,-19.6,19,2.4); c.fillRect(.8,-18,3,20); c.fillStyle=S[3]; c.fillRect(-3.2,-31,1.3,33);
    c.fillRect(-9.4,-23.8,8,1.2); vkLine(c,[[-1,-12],[1.4,-9.6],[.4,-6]],VK.ink,.8); });
  vkPath(c,p); c.strokeStyle=VK.ink; c.lineWidth=1.7; c.stroke(); vkSnow(c,-3,3,-30.6,2.6,r,.4); vkSnow(c,-9,-3.2,-23.4,2.2,r,.4);
  vkSnow(c,3.4,8.8,-23.4,1.8,r,.4); c.restore(); vkStone(c,-8.4,-3.4,6.4,4.4,r); vkStone(c,2.6,-3,5.8,4,r); vkStone(c,-3,-2,6,4,r,.5);
  vkDrift(c,-1,12,3.2,.9); if(!fresh)return;
  vkFill(c,[[9,.8],[9.2,-5],[11.6,-5.2],[12,.8]],'#e6d6b2',1); vkFill(c,[[9.6,-5.6],[9.2,-8,10.4,-10.4],
  [11.8,-8,11.2,-5.6]],'#ffd27a',0); }); }
