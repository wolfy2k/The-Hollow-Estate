/* The Hollow Estate · js/village-week-art.js
   The pictures of what comes and goes in the village (js/village-weekly.js says when and where): the snowman, the fallen spruce, the
   scarecrow, the broken cart, the snow fort, the washing, the candles, the crows, and what an expedition leaves behind. Drawn by the
   same hand as the things that always stand there (js/village-craft.js). Purely cosmetic (no game RNG).
   Classic script (not a module): loaded after village-items.js. */
'use strict';
/** A bare twig from (x, y): its end and one side shoot. */
function vkTwig(c,x,y,x1,y1){ const u=x1-x,v=y1-y,w=[x+u*.64,y+v*.64]; vkLine(c,[[x,y],[x+u*.5-v*.08,y+v*.5+u*.08,x1,y1]],'#1d130c',1.7);
 vkLine(c,[w,[w[0]+u*.2+v*.2,w[1]+v*.2-u*.2]],'#1d130c',1.2); vkLine(c,[w,[w[0]+u*.24-v*.14,w[1]+v*.24+u*.14]],'#1d130c',1.1); }
/** Being built (the head still lies beside it); new; leaning, with somebody's hat; melted. */
function vkSnowman(c,p,r){ const scarf='#7c2f28';
 if(p===1){ vkBall(c,0,-10,14.4,12.6); vkBall(c,0,-28,10.6,9.8); vkBall(c,22,-6.6,8,7.4); vkDrift(c,0,17,3.4,.75);
  c.strokeStyle='rgba(120,146,176,.55)'; c.lineWidth=5; c.beginPath(); c.moveTo(52,9); c.quadraticCurveTo(40,7,27,1); c.stroke(); return; }
 if(p===4){ vkBall(c,-1,-4.4,20,7.4); vkBall(c,5,-10.6,8.4,5.6); vkTwig(c,-10,-8,-17,-27); vkTwig(c,13,-8,25,-17);
  vkFill(c,[[11,1.6],[17,-2.4,22,.6],[27,3,32,-.6],[33.4,2.6],[27,6.8,21,4],[17,2,12.4,4.8]],scarf,1.3); // the scarf lies beside it
  vkLine(c,[[14,1.6],[18,.2,22,2.4],[26,4,30,2]],'#ad5148',.9);
  vkFill(c,[[-15.6,-3],[-9.4,-4.6],[-15,-1]],'#c26a30',.9); for(const [x,y] of [[2,-1],[-5,-9.4],
  [9.6,-12.6]])vkOval(c,x,y,1.1,1.1,'#0b0e14',0);
  vkDrift(c,0,24,4,.8); return; }
 if(p===3)c.transform(1,0,-.2,1,0,0);
 vkTwig(c,9,-29,23,-23); vkBall(c,0,-10,14.4,12.6); vkBall(c,0,-28,10.6,9.8); vkTwig(c,-8,-30,-23,-39);
 for(const y of [-24.4,-29.6])vkOval(c,.8,y,1.3,1.3,'#0b0e14',0); vkBall(c,0,-42.4,7.6,7.2);
 vkFill(c,[[-7.6,-37.6],[0,-33.6,7.4,-37.4],[7,-34.6],[0,-30.8,-7.2,-34.4]],scarf,1.2);
 vkFill(c,[[3.4,-34],[7,-34.8],[8.6,-25],[4.8,-24.4]],scarf,1.2); vkLine(c,[[-6,-36],[-1,-33.8,3,-34.2]],'#ad5148',.9);
 for(const x of [-2.6,3])vkOval(c,x,-44,1.1,1.3,'#0b0e14',0); vkFill(c,[[.2,-42.8],[8.8,-40.6],[.6,-40]],'#c26a30',1);
 for(const [x,y] of [[-2.8,-39.4],[-.9,-38.4],[1.4,-38.3]])vkOval(c,x,y,.6,.6,'#0b0e14',0);
 if(p===3){ vkFill(c,[[-9.4,-47.4],[0,-45,9.2,-47.2],[9.4,-49],[-9.6,-49.2]],'#1c2028',1.3);
  vkFill(c,[[-6.4,-48.6],[-5.4,-59.4],[6.6,-58.8],[6.4,-48.4]],'#2b3440',1.5); vkLine(c,[[-6,-51.2],[6.2,-50.8]],scarf,2);
  vkLine(c,[[-4.4,-50],[-3.8,-58]],'#4b5a6c',1); vkSnow(c,-5.4,6.4,-59,2.6,r,.4); }
 vkDrift(c,0,17,3.4,.75); }
/** A spruce across the way, its first branches off; sawn up; stacked for the winter. */
function vkFallen(c,p,r){ if(p===2)return vkSawhorse(c,r); if(p===3){ for(const x of [-37,37])vkBeam(c,x,1,x*1.01,-44,4.4,r);
  for(let k=0;k<4;k++)for(let i=0;i<7-(k%2);i++)vkLog(c,-30+i*10+(k%2)*5,-4.8-k*8.8,4.9,r);
  vkSnow(c,-35,35,-36.4,6,r,1); for(const x of [-37,37])vkSnow(c,x-2.6,x+2.6,-44,2.6,r,.4); vkDrift(c,-10,34,3.4,.8); return; }
 // the stump it was torn from
 vkFill(c,[[-74,1],[-72.6,-12],[-70.4,-9],[-67.6,-19],[-65.4,-11],[-61.6,-15.4],[-58.6,1]],VK.wood[1],1.7);
 vkFill(c,[[-72,0],[-71,-9.4],[-67.4,-16],[-66.6,0]],VK.wood[2],0); vkLine(c,[[-68,-14],[-68.6,-2]],VK.wood[0],.8);
 vkBeam(c,-51,-9,-2,-9.6,7.4,r,-1); vkFill(c,[[-50,-13],[-59,-11],[-54,-9],[-60,-5.6],[-50,-5]],'#c9a878',1.2);
 // the crown, pressed flat underneath: ragged tiers from the foot to the tip, snow on the back of each
 for(let i=6;i>=1;i--){ const x=-34+i*15.4,h=27*(1-i/7.6),w=25-i*1.4,y=-9.4+i*.5,t=i%2?.84:1;
  vkFill(c,[[x-1,y-h*.10],[x+w*.05,y-h*.62,x-2,y-h*t],[x+w*.30,y-h*.80*t],[x+w*.36,y-h*.92*t],[x+w*.62,y-h*.52],[x+w*.72,y-h*.6],
   [x+w*1.28,y-1],[x+w*.86,y+1.6],[x+w*.9,y+4.4],[x+w*.5,y+3.4],[x+w*.46,y+h*.30+2],[x+w*.18,y+h*.22+2],[x-2,y+h*.36+2]],
   vkFade(c,0,y-h,0,y+h*.4,i%2?'#1d4058':'#1a3950','#0a1826'),1.6);
  vkCap(c,[[x+w*.04,y-h*.86*t],[x+w*.3,y-h*.80*t],[x+w*.6,y-h*.50],[x+w*1.02,y-h*.18]],1.6+h*.05,2.4+h*.11,r); }
 vkFill(c,[[-25,-13.4],[-22,-8.4],[-18.6,-13.6]],'#d9b988',1.1); // the notch
 for(const [x,s] of [[-40,1],[-33,-1],[-13,1]])vkLine(c,[[x,-12.6],[x+s*1.6,-17]],VK.wood[1],2.2); // stubs
 vkDrift(c,-6,30,3.4,.75); vkDrift(c,36,22,3,.7);
 for(let i=0;i<10;i++)vkOval(c,-34+r()*24,-2+r()*7,1+r(),.6,i%3?'#d9b988':'#b98d5e',0);
 for(const [x,y,w] of [[-4,13,24],[6,11,22],[1,8.4,18]]){ vkFill(c,[[x-w/2,y],[x-w*.2,y-6,x+w*.1,y-5.4],[x+w*.34,y-5,x+w/2,y-1.4],
   [x+w*.3,y+1.4],[x,y+.4],[x-w*.26,y+2]],'#16344a',1.4); vkSnow(c,x-w*.24,x+w*.2,y-5,1.6,r,.3); } }
function vkSawhorse(c,r){ for(const x of [-36,2])for(const s of [-1,1])vkBeam(c,x+s*8,1,x-s*7,-28,3.6,r);
 vkBeam(c,-52,-26,20,-26,12,r); vkLog(c,20.6,-26,6,r); vkSnow(c,-49,-26,-31.8,3,r,.5); vkSnow(c,-14,16,-31.8,2.6,r,.5);
 vkFill(c,[[-25,-41],[-20.8,-42],[-12.4,-19.6],[-16,-17.6]],'#aebccb',1.2); // the saw stands in its cut
 for(let i=0;i<5;i++)vkLine(c,[[-23.6+i*1.9,-37+i*4.4],[-25.2+i*1.9,-36+i*4.4]],VK.ink,.8);
 vkBeam(c,-22.6,-41,-26,-49,3.4,r); for(const [x,y] of [[38,-5.4],[49.4,-5],[43.8,-14]])vkLog(c,x,y,5.6,r);
 vkCap(c,[[37.6,-17],[43,-19.8],[49.4,-16]],1.8,1.8,r); vkOval(c,-15,2,11,2.4,'rgba(201,164,112,.65)',0);
 for(let i=0;i<9;i++)vkOval(c,-25+i*2.6,1.4+(i%3),1,.6,'#d9b988',0); vkDrift(c,-40,12,2.8,.7); vkDrift(c,43,14,2.8,.7); }
/** Straw hands, a sack for a face, a coat in rags. */
function vkScarecrow(c,p,r){ c.rotate(-.05); vkBeam(c,0,2,0,-58,4.4,r);
 for(const s of [-1,1])for(let i=0;i<5;i++)vkLine(c,[[s*24,-41-s],[s*(30+r()*4),-46+i*3.2-s]],i%2?'#c9b176':'#8f7a45',1.2);
 const coat=[[-25,-46],[-12,-50.4],[12,-51.6],[25,-49],[25.6,-38.4],[12.4,-37],[14.6,-24],[15,-10],[11,-15.6],[7.4,-7.4],[3.4,-14.6],
  [-1,-6.4],[-4.4,-14],[-8.8,-7.6],[-10.6,-15],[-15.4,-9.4],[-12.6,-25],[-11,-36],[-25.6,-35.4]]; vkFill(c,coat,'#373033',0);
 vkIn(c,coat,()=>{ c.fillStyle='#544a4a'; vkPath(c,[[-26,-47],[-11,-51],[-4,-50],[-6,-28],[-9,-6],[-16,-6],[-12,-36],[-26,-41]]); c.fill();
  c.fillStyle='#1d1a1f'; vkPath(c,[[8,-51],[6,-30],[8,-6],[16,-6],[14,-36],[26,-38],[26,-42],[12,-42]]); c.fill();
  for(const x of [-7,3,9])vkLine(c,[[x,-24],[x+1,-15,x-.6,-9]],'rgba(6,8,14,.7)',.9); });
 vkPath(c,coat); c.strokeStyle=VK.ink; c.lineWidth=1.7; c.stroke(); vkFill(c,[[3.6,-24],[9.4,-24.6],[9.8,-18.8],[4.2,-18.4]],'#6b3a30',1);
 vkFill(c,[[-1.6,-49],[1.4,-42],[4.6,-50]],'#17141a',0); vkLine(c,[[-11.6,-28.6],[0,-26,12.6,-29.4]],VK.ink,3);
 vkLine(c,[[-11.6,-28.6],[0,-26,12.6,-29.4]],'#a48d5e',1.6);
 vkFill(c,[[-6.6,-54],[-7,-62,0,-62.6],[7,-62,6.6,-54],[4,-48.4,0,-48],[-4,-48.4,-6.6,-54]],'#a08f68',1.6);
 vkFill(c,[[2,-61],[6.4,-59,6,-53],[4,-49,1,-48.6],[4,-54,2,-61]],'#6f6144',0);
 for(const s of [-1,1])vkLine(c,[[s*4.2,-57.4],[s*1.4,-55.2]],'#120c08',1.7); vkLine(c,[[-3,-51.6],[0,-50.4,3.2,-51.8]],'#120c08',1);
 for(const x of [-1.8,0,1.8])vkLine(c,[[x,-52.2],[x,-50.2]],'#120c08',.6);
 vkFill(c,[[-14.6,-58.6],[-6,-61.6,0,-61],[6,-61.6,13.6,-59.6],[6,-57,0,-57.4],[-8,-56.6,-14.6,-58.6]],'#15171d',1.5);
 vkFill(c,[[-6.6,-60.6],[-5,-69,-2.4,-74],[2,-75.6,4,-71.6],[4.6,-66,6.4,-60.8]],'#1d2027',1.5); vkLine(c,[[-6,-62.4],
   [0,-61,6,-62.4]],'#6b3a30',1.8);
 vkCap(c,[[-13.4,-59],[-9,-60.6],[-5.8,-62]],1.6,1.2,r); vkCap(c,[[-24,-46.6],[-18,-49],[-12,-50.6]],1.6,1.8,r);
 vkCap(c,[[13,-51.6],[19,-50.6],[24.6,-49]],1.4,1.6,r); vkDrift(c,0,13,3.2,.85); }
/** With one wheel off and its load spilt; then propped on logs, the new wheel beside it. */
function vkBrokenCart(c,p,r){ const box=()=>{ vkBeam(c,24,-19,56,-9,3.4,r); const P=[[-37,-37],[29,-37],[24.6,-16],[-32,-16]];
  vkBoards(c,P,-37,29,-37,-16,8,r); vkBeam(c,-38,-36.4,30,-36.4,3.4,r); vkBeam(c,-33,-17,26,-17,3.2,r);
  for(const x of [-26,17])vkFill(c,[[x,-37],[x+2.6,-37],[x+2.2,-16],[x+.2,-16]],VK.iron[1],1); vkSnow(c,-36.4,-2,-38,4.4,r,1);
  vkSnow(c,4,28,-38,3.4,r,.8); };
 if(p===2){ for(const [x,y] of [[-24,-5],[-13,-4.8],[-18.6,-13],[13,-5],[13.4,-14]])vkLog(c,x,y,5.4,r); box(); vkWheel(c,41,-15,14.4,r);
  vkDrift(c,-20,20,3,.8); vkDrift(c,40,14,2.8,.8); return; }
 c.save(); c.rotate(.2); vkWheel(c,-19,-11,14.4,r); box(); c.restore(); vkWheel(c,3,6,16,r,6.4);
 for(const [x,y,q] of [[43,4,4.4],[51,.6,4],[36.6,8.4,3.8],[48,8,3.4]]){ vkOval(c,x,y,q,q*.86,'#8a6a3c',1.3); // turnips in the snow
  vkOval(c,x-q*.3,y-q*.3,q*.45,q*.32,'#b8975c',0); vkLine(c,[[x+q*.6,y-q*.6],[x+q*1.3,y-q*1.3]],'#4d6a45',1.3); } vkDrift(c,-26,16,3,.8); }
/** The children's fort: blocks of snow in a ring, a rag for a flag, a heap of balls. */
function vkFort(c,p,r){ for(let k=0;k<3;k++)for(let i=0;i<8;i++){ if(k===2&&i%2)continue; const a=3.5+(i+(k%2)*.5)*.32,x=Math.cos(a)*41;
   const y=Math.sin(a)*19+11-k*10,W=VK.ice,w=12.6+r()*1.6,h=10.4,b=[[x-w/2,y-1.6],[x-w/2,y-h+1],[x-w/2,y-h,x-w/2+2,y-h-.4],
    [x+w/2-2,y-h+.4],[x+w/2,y-h,x+w/2,y-h+2],[x+w/2-.4,y-.8],[x,y+.8,x-w/2,y-1.6]];
   vkFill(c,b,i>4?W[1]:W[2],0); vkIn(c,b,()=>{ c.fillStyle=W[3]; c.fillRect(x-w/2,y-h-1,w,3.4); c.fillStyle=W[0]; c.globalAlpha=.8;
    c.fillRect(x-w/2,y-2.8,w,4); c.fillRect(x+w/2-2,y-h,3,h+2); c.globalAlpha=1; });
   vkPath(c,b); c.strokeStyle=VK.ink; c.lineWidth=1.5; c.stroke(); }
 vkBeam(c,33,-12,36.4,-51,2.4,r); vkFill(c,[[36.4,-51],[44,-53,53,-46.6],[47.4,-44.4],[53,-38.6],[44,-42,35.6,-39]],'#7c2f28',1.5);
 vkLine(c,[[38,-49],[45,-49.6,50,-46]],'#ad5148',1); vkLine(c,[[37.6,-41.4],[43,-43.6,48,-41.6]],'#4c1a18',1);
 for(const [x,y] of [[-11,7.6],[0,8.4],[-5.6,1]])vkBall(c,x,y,5.4,5); vkDrift(c,-34,14,3,.8); }
/** Washing frozen stiff on the line. */
function vkLinen(c,p,r){ for(const s of [-1,1]){ vkBeam(c,s*50,1,s*41,-26,3,r); vkBeam(c,s*40,1,s*40.6,-54,4.6,r);
  vkSnow(c,s*40.6-2.6,s*40.6+2.6,-54,3,r,.4);
  vkDrift(c,s*42,12,3,.85); }
 vkLine(c,[[-40,-49.6],[0,-44,40,-49.6]],VK.ink,2); vkLine(c,[[-40,-49.6],[0,-44,40,-49.6]],'#b7a37a',1);
 for(const [x,w,h,a,b] of /** @type {[number,number,number,string,string][]} */([[-33,20,30,'#e4eaf1','#a3b1c1'],
   [13,20,31,'#dde4ec','#98a7b8']])){
  const p1=[[x,-47],[x+w,-47],[x+w+1.4,-47+h*.5,x+w-1,-47+h],[x+w*.75,-47+h-2.6,x+w*.5,-46+h],[x+w*.25,-45+h,x+1,-47.6+h],
  [x-1,-47+h*.5,x,-47]];
  vkFill(c,p1,a,0); vkIn(c,p1,()=>{ for(const [u,q] of [[.3,2.6],[.66,3.4]])vkFill(c,[[x+w*u,-47],[x+w*u+q,-47+h*.5,x+w*u-.6,-46+h],
    [x+w*u+q+1.6,-46+h],[x+w*u+q*2,-47+h*.5,x+w*u+1.6,-47]],b,0); c.fillStyle=b; c.fillRect(x+w-2.4,-48,4,h+4); });
  vkPath(c,p1); c.strokeStyle=VK.ink; c.lineWidth=1.5; c.stroke(); }
 const shirt=[[-8.6,-46.4],[-3,-46],[0,-43.4,3,-46],[8.6,-46.4],[12,-35],[7.4,-33.6],[6,-38],[6.6,-24],[-6.4,-23.6],[-6,-38],
   [-7.4,-33.4],[-12,-35]];
 vkFill(c,shirt,'#c3b9a2',1.5); vkFill(c,[[2,-44],[8,-46],[11,-35.4],[7.8,-34.4],[5.6,-40],[6.2,-24.4],[2.4,-24.2]],'#8f8570',0);
 vkOval(c,25,-27,3.6,3,'rgba(122,46,38,.62)',0); vkOval(c,27.4,-22.6,1.5,1.8,'rgba(122,46,38,.5)',0);
 for(const x of [-32,-14.4,-7.6,7.6,14.4,32])vkLine(c,[[x,-49],[x,-45]],'#8d6a43',1.6); }
/** A ring of candles nobody owns up to. */
function vkCandles(c,p,r){ vGlow(c,0,-2,95,'255,184,96',.4); vFoot(c,0,1,40,19,.34,'30,40,62');
 Array.from({length:9},(_,i)=>[Math.cos(i*.698+.3)*42,Math.sin(i*.698+.3)*20]).sort((a,b)=>a[1]-b[1]).forEach(([x,y])=>{
   const h=6+r()*6,w=2.1;
  vkOval(c,x+.6,y+.6,5,1.9,'rgba(28,38,58,.55)',0);
  vkFill(c,[[x-w,y],[x-w,y-h],[x,y-h-1.2,x+w,y-h],[x+w,y],[x+w+1.4,y+1.2],[x,y+2,x-w-1.6,y+1]],'#dccfae',1.2);
  vkFill(c,[[x+.6,y+.6],[x+.8,y-h],[x+w-.4,y-h+.4],[x+w-.4,y+.4]],'#a8926a',0); vkLine(c,[[x-w+.8,y-h],[x-w+.8,y-h*.45]],'#fbf3dc',.9);
  vkOval(c,x,y-h-3.6,4.6,5.6,'rgba(255,176,72,.42)',0);
  vkFill(c,[[x-1.2,y-h-1],[x-1.6,y-h-3.8,x+.2,y-h-7.4],[x+1.8,y-h-3.8,x+1.2,y-h-1]],'#ffcf74',0);
  vkOval(c,x,y-h-2.6,.6,1.4,'#fffbe6',0); }); }
/** Crows along a fence (p: its top, in cells), two of them on the ground. */
function vkCrows(c,p){ const crow=(x,y,g,low)=>{ c.save(); c.translate(x,y); c.scale(g,1);
   for(const u of [-1,1.4])vkLine(c,[[u,-3],[u+.4,.6]],'#0a0d13',1);
   vkFill(c,[[-11,1],[-7,-4],[-4,-9.4,1,-10.6],...(low?[[5,-10.4,8.6,-6.4],[11.6,-4.4],[7,-3.8]]:[[3.4,-14.4,6.6,-14],[8.4,-13.4],
   [12.4,-11.4],[8,-10.8]]),
    [6,-6,2,-2.6],[-2,-1.4,-6,-2.6]],'#0a0d13',.8);
   vkLine(c,[[-7.4,-3.4],[-4,-7.6,1,-8.4]],'#3c4d66',1.1); vkLine(c,[[-5,-2.8],[-1,-4.8,2,-6]],'#263449',.9);
   vkOval(c,low?7.4:6.6,low?-6.4:-12.6,.5,.5,'#d5dfeb',0); c.restore(); };
 [[-33,1],[-21,1],[-4,-1],[11,1],[29,-1]].forEach(([x,g])=>crow(x,-p*100,g,0)); crow(-42,14,1,1); crow(20,20,-1,1); }
/** A grave dug and filled, the spade left in it. */
function vkEarth(c,p,r){ const m=[[-31,2],[-24,-15,-4,-19],[15,-17,31,2],[0,5,-31,2]]; vkFill(c,m,'#3f3229',0); vkIn(c,m,()=>{
  c.fillStyle='#5f4d3d';
   vkPath(c,[[-31,2],[-24,-16,-4,-20],[4,-18],[-10,-10,-16,3]]); c.fill(); c.fillStyle='#261c17'; vkPath(c,[[8,-18],[14,-6,10,5],[32,5],
   [20,-14]]); c.fill();
   for(let i=0;i<13;i++){ const x=-24+r()*46,y=-2-r()*11; vkOval(c,x,y,1.4+r()*1.4,1+r()*.8,r()<.5?'#77614c':'#2c211a',.6); } });
 vkPath(c,m); c.strokeStyle=VK.ink; c.lineWidth=1.8; c.stroke(); vkCap(c,[[-25,-7],[-17,-14.6],[-5,-18.6],[4,-17],[10,-12.6]],1.6,3,r);
 for(const [x,y] of [[-35,2],[34,3],[27,5],[-28,5]])vkOval(c,x,y,2,1.3,'#4a3b30',.9);
 vkFill(c,[[4.4,-11],[9.6,-9.8],[11.6,-18],[5.8,-19.4]],VK.iron[2],1.3); vkBeam(c,8.6,-18,18.6,-50,2.8,r);
   vkBeam(c,13.6,-51.6,24,-48.4,3,r); }
/** Sharpened stakes lashed together against whatever followed the party home. */
function vkStakes(c,p,r){ vkBeam(c,-44,-15,40,-18,4.4,r); for(const x of [-30,-12,6,24])for(const s of [-1,1]){ const a=x-s*10,b=x+s*10;
   vkBeam(c,a,s>0?1:2,b,-36,4.6,r); vkFill(c,[[b-2.5,-34.6],[b+s*3.6,-44.6],[b+2.7,-36.4]],'#cda97b',1.3); }
 for(const x of [-30,-12,6,24])for(const d of [-1.3,1])vkLine(c,[[x-3.4,-15.4+d],[x+3.4,-20+d]],'#b39a6b',1.3);
 vkBeam(c,-36,-9,4,-24,5,r); for(const [a,b] of [[-27,-17],[-9,1],[9,19]])vkSnow(c,a,b,-18.4,1.8,r,.4);
 vkDrift(c,-22,20,3.4,.8); vkDrift(c,18,18,3.2,.8); }
/** Burnt ground and charred beams where the fire was. */
function vkAsh(c,p,r){ c.save(); c.scale(100,100); vFoot(c,0,.02,1.05,.58,.52,'16,17,22'); vFoot(c,.04,.03,.62,.34,.5,'8,8,11');
  c.restore();
 for(const [x,y] of [[-56,8],[50,4],[12,36],[-12,-30],[-30,-14],[34,20]])vkOval(c,x,y,8,3,'rgba(150,152,160,.42)',0);
 for(const [a,b,x,y] of [[-70,-10,-42,-17],[-50,24,-20,30],[32,26,62,17],[40,-24,66,-14],[-12,4,16,-6]]){ vkLine(c,[[a,b],
   [x,y]],'#05060a',6);
  vkLine(c,[[a,b-.8],[x,y-.8]],'#1c1b20',3.8); for(let i=1;i<5;i++){ const t=i/5+r()*.06,u=a+(x-a)*t,v=b+(y-b)*t;
   vkLine(c,[[u,v-2.6],[u+.8,v+1.4]],'#05060a',.9); } vkLine(c,[[a,b-2.2],[a+(x-a)*.6,b+(y-b)*.6-2.2]],'rgba(170,176,188,.6)',.8); }
 for(let i=0;i<16;i++)vkOval(c,(r()-.5)*96,(r()-.5)*50,.8+r()*1.4,.6+r()*.8,r()<.5?'#0a0b0f':'#83858d',0); }
/** Each with its foot at (0, 0): [half width of its shadow in cells, how to draw it in its p-th week]. */
const VWEEK_ART={snowman:[.2,vkSnowman],fallen:[.6,vkFallen],scarecrow:[.2,vkScarecrow],cart:[.42,vkBrokenCart],fort:[.46,vkFort],
 linen:[.44,vkLinen],earth:[.34,vkEarth],candles:[.4,vkCandles],crows:[0,vkCrows],stakes:[.42,vkStakes],ash:[0,vkAsh]};
