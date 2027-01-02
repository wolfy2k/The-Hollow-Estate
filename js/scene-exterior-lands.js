/* The Hollow Estate · js/scene-exterior-lands.js
   The nine lands of the Mountain Road (TUNE.exterior.regions): what stands between the far ridges and the road, from Camp 3 on.
   A land comes in with the ground: what enters the picture ahead is of the new land, what is left behind stays of the old one.
   Kept quiet like all landscape (docs/LAND-ART.md): flat dark shapes, a grey line of snow, mist; each land's pieces on one sheet.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const LAND_NEAR='#0d1826',LAND_MID='#16263a',LAND_SNOW='rgba(128,150,176,.42)';
/** The land of a depth of this run's road ('' near the village: the glades it always had). */
function extLandId(depth){ const r=extRegion(extLevel(depth)); return r?r.id:''; }
/** The land the party is in, the one it comes from and the camera where the new one began. It begins on the leg INTO the camp. */
function extLand(s){ const tr=s.transit,to=tr&&tr.enterRoom&&tr.to!=null&&EXP.map.rooms[tr.to],
 d=to&&to.depth!=null?to.depth:(EXP&&EXP.depth)||0;
 const id=extLandId(d),l=s.land; if(l&&l.id===id)return l;
 return s.land=l&&to&&l.was!==id?{id,was:l.id,cam:s.camX||0}:{id,was:id,cam:0}; }
const LAND_TURN=2600; // px of road until hills and mist are wholly those of the new land
/** How much of the new land's hills and mist is here, 0..1. */
function landShare(l,camX){ const u=l.was===l.id?1:clamp((camX-l.cam)/LAND_TURN,0,1); return u*u*(3-2*u); }
/** The stretch of a layer (par: how fast it moves) that belongs to the new land (now) or the old one, in the layer's own px. */
function landSpan(l,par,now){ if(l.was===l.id)return now?[-Infinity,Infinity]:null;
 const at=l.cam*par+VW+320; return now?[at,Infinity]:[-Infinity,at]; }
const landScale=()=>PORTRAIT?.66:SHORT?.7:1,landBase=()=>FLOOR-pathUp()-5;

/* ---- the pieces: [width, height, draw with the foot at 0,0] ---- */
function landPoly(g,p,c){ g.fillStyle=c; g.beginPath(); p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.fill(); }
function landLine(g,p,c,w){ g.strokeStyle=c; g.lineWidth=w; g.lineCap='round'; g.lineJoin='round'; g.beginPath();
 p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); }
/** A bough of a dead tree: it wanders, grows thinner and lets go of others on both sides. */
function landBough(g,x,y,a,len,w,n,sd,c){ const N=7; let side=extHash(sd)>.5?1:-1;
 for(let i=0;i<N;i++){ const l=len/N,w2=w*(1-(i+1)/N*.62); a+=(extHash(sd+i*3.7)-.5)*.5-(Math.cos(a)*.05);
  const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l; landLine(g,[[x,y],[X,Y]],c,(w+w2)/2*(1-i/N*.3)); x=X; y=Y;
  if(n&&i>1&&extHash(sd+i*9.1)>.22){ side=-side; landBough(g,x,y,a+side*(.5+extHash(sd+i)*.6),len*(.62-i*.05),w2*.55,n-1,sd*1.7+i*13.3,
   c); } } }
function landDead(h,sd,c){ return [h*1.1,h*1.06,g=>{ landPoly(g,[[-h*.05,4],[-h*.022,-h*.08],[h*.022,-h*.08],[h*.055,4]],c);
 landBough(g,0,0,-1.57+(extHash(sd)-.5)*.3,h*.72,h*.05,3,sd,c); }]; }
function landReeds(sd,c){ return [90,86,g=>{ for(let k=0;k<11;k++){ const x=-34+k*6.5+extHash(sd+k)*5,h=28+extHash(k*3+sd)*40,
 l=(extHash(k+sd*2)-.35)*12;
 landLine(g,[[x,4],[x+l*.4,-h*.6],[x+l,-h]],c,2); if(k%4===1)landLine(g,[[x+l,-h],[x+l+1,-h+10]],c,4.4); } }]; }
/** The top edge of a rock from l to r at height y, rough by j px. */
function landEdge(l,r,y,j,sd,N=10){ const p=[]; for(let m=0;m<=N;m++)
 p.push([l+(r-l)*(m+(m&&m<N?(extHash(sd+m*5)-.5)*.6:0))/N,y+(extHash(sd+m)-.5)*j+(m===0||m===N?j*.7:0)]); return p; }
/** A mass of rock under the edge p, down to y2: snow on the top, clefts in the face. */
function landMass(g,p,y2,c,sd,out=12){ const a=p[0],b=p[p.length-1]; landPoly(g,[...p,[b[0]+out,y2],[a[0]-out,y2]],c);
 for(let m=1;m<p.length-1;m++)if(extHash(sd*2+m)>.5)landLine(g,[[p[m][0],p[m][1]+8],[p[m][0]+(extHash(sd+m*2)-.5)*12,
  p[m][1]+(y2-p[m][1])*.5],
  [p[m][0]+(extHash(sd+m*4)-.5)*18,y2-8]],'rgba(5,10,18,.4)',2);
 for(let m=0;m<p.length-1;m++)if(extHash(sd+m*3)>.3)landLine(g,[[p[m][0]+2,p[m][1]+1],[p[m+1][0]-2,p[m+1][1]+1]],LAND_SNOW,3); }
const LAND_STEPS=['#121c2b','#101927','#0e1623','#0c131f','#0a111b'];
/** Quarry: a face cut down in benches. */
function landBenches(W,H,sd){ return [W,H+10,g=>{ for(let k=0;k<5;k++){ const at=q=>-H*Math.pow((5-q)/5,1.15),l=-W*(.2+k*.07),
 r=W*(.14+k*.08)+extHash(sd+k)*W*.04;
 landMass(g,landEdge(l,r,at(k),14,sd+k*17),k<4?at(k+1)+10:6,LAND_STEPS[k],sd+k*7); } }]; }
/** Giants' steps: blocks as high as a house, each course set back from the one below. */
function landStairs(W,H,sd){ return [W,H+10,g=>{ for(let k=0;k<5;k++){ const y=-H*(5-k)/5,l=-W*.48+(4-k)*W*.155,r=W*.47-(4-k)*W*.03;
 const n=[1,2,2,3,3][k];
 for(let i=0;i<n;i++){ const a=l+(r-l)*i/n+2,b=l+(r-l)*(i+1)/n-2,t=y+(extHash(sd+k*5+i)-.5)*9,x=extHash(sd+k*11+i*3)<.12?16:0;
  landPoly(g,[[a+3,t+x],[b-4,t+x-2],[b,t+x+6],[b+1,y+H/5+6],[a-1,y+H/5+6],[a,t+x+7]],i%2?LAND_STEPS[k]:['#182437','#152032','#121b2b',
   '#0f1725','#0c131f'][k]);
  landLine(g,[[a+5,t+x],[b-6,t+x-2]],LAND_SNOW,4); } } }]; }
/** Wolf ridge: slabs of slate standing on edge, steep to the west. */
function landCrags(W,H,sd){ return [W,H+10,g=>{ const n=6; for(const back of [1,0])for(let i=0;i<n;i++){ const u=(i+.5+back*.5)/n,
 env=Math.pow(Math.sin(Math.PI*clamp(u,.06,.94)),.7);
 const h=H*env*(back?.98:.66)*(.62+.38*extHash(sd+i*7+back)),x=-W*.44+u*W*.86,w=W*(.1+extHash(sd+i)*.05),t=x-w*.5,
  c=back?'#172336':'#0e1725';
 landPoly(g,[[x-w*1.05,6],[t-w*.18,-h*.55],[t,-h],[t+w*.42,-h*.8],[x+w*.5,-h*.34],[x+w*1.2,6]],c);
 landPoly(g,[[t,-h],[t+w*.42,-h*.8],[x+w*.5,-h*.34],[x+w*1.2,6],[x+w*.3,6],[t+w*.12,-h*.5]],back?'#111b2b':'#0a111c');
 landLine(g,[[t+1,-h+2],[t+w*.42,-h*.8],[x+w*.5,-h*.34]],LAND_SNOW,3); } }]; }
/** Haunted pass: a cliff with ledges, steep on the side of the gap. */
function landCliff(W,H,sd){ return [W,H+10,g=>{ for(let k=0;k<4;k++){ const y=-H*[1,.74,.47,.2][k],l=-W*(.27+k*.055),r=W*(.1+k*.1);
 landMass(g,landEdge(l,r,y,26,sd+k*13,7),k<3?-H*[.74,.47,.2][k]+22:6,LAND_STEPS[k+1],sd+k*5,8); } }]; }
const landCrane=[250,300,g=>{ const k=LAND_NEAR; landLine(g,[[-50,4],[-42,-250]],k,13); landLine(g,[[-94,4],[-44,-150]],k,8);
 landLine(g,[[-100,-205],[100,-285]],k,10); landLine(g,[[-46,-225],[24,-254]],k,6); landLine(g,[[96,-283],[96,-120]],k,2.5);
 landPoly(g,[[76,-120],[118,-122],[122,-92],[74,-90]],LAND_MID); landLine(g,[[78,-121],[116,-123]],LAND_SNOW,3);
 landLine(g,[[-98,-210],[96,-288]],LAND_SNOW,2.5); }];
const landBlocks=[170,70,g=>{ for(const [x,y,w,h] of [[-72,0,62,34],[-4,0,70,30],[-44,-32,58,28]]){ landPoly(g,[[x,y+4],[x+2,y-h],[x+w,
 y-h-3],[x+w+2,y+4]],LAND_NEAR);
 landLine(g,[[x+4,y-h],[x+w-3,y-h-3]],LAND_SNOW,3.4); } }];
function landCross(h,lean,round){ return [h*1.2,h+14,g=>{ const k=LAND_NEAR; g.rotate(lean);
 landPoly(g,[[-h*.085,8],[-h*.07,-h],[h*.07,-h],[h*.085,8]],k); landPoly(g,[[-h*.3,-h*.62],[-h*.3,-h*.77],[h*.3,-h*.77],[h*.3,-h*.62]],k);
 if(round){ g.strokeStyle=k; g.lineWidth=h*.055; g.beginPath(); g.arc(0,-h*.695,h*.2,0,6.283); g.stroke(); }
 landLine(g,[[-h*.28,-h*.78],[-h*.09,-h*.78]],LAND_SNOW,2.6); landLine(g,[[h*.09,-h*.78],[h*.28,-h*.78]],LAND_SNOW,2.6);
 landLine(g,[[-h*.05,-h],[h*.05,-h]],LAND_SNOW,2.6); }]; }
function landStone(h,lean){ return [h*1.2,h+12,g=>{ g.rotate(lean); const r=h*.28; g.fillStyle=LAND_NEAR; g.beginPath(); g.moveTo(-r,8);
 g.lineTo(-r,r-h);
 g.arc(0,r-h,r,Math.PI,0); g.lineTo(r,8); g.fill(); g.strokeStyle=LAND_SNOW; g.lineWidth=3; g.beginPath(); g.arc(0,r-h,r,3.5,5.9);
  g.stroke(); }]; }
/** A chapel without a roof: its gable with the bell arch, two empty windows the mist shines through. */
const landChapel=[250,290,g=>{ const k='#0f1a2a'; g.fillStyle=k; g.beginPath();
 const top=[[-104,-150],[-84,-176],[-62,-232],[-44,-270],[-26,-230],[-10,-178],[14,-160],[34,-166],[52,-118],[78,-104],[96,-62]];
 g.moveTo(-104,6); for(const [x,y] of top)g.lineTo(x,y); g.lineTo(112,6); g.closePath();
 for(const [x,y,w,h] of [[-44,-60,15,74],[34,-36,13,62],[-44,-196,8,20]]){ g.moveTo(x-w,y); g.lineTo(x-w,y-h); g.quadraticCurveTo(x-w*.8,
  y-h-w*1.2,x,y-h-w*1.9);
  g.quadraticCurveTo(x+w*.8,y-h-w*1.2,x+w,y-h); g.lineTo(x+w,y); g.closePath(); } g.fill('evenodd');
 landLine(g,top,LAND_SNOW,3.4); }];
const landBoat=[220,90,g=>{ const k=LAND_NEAR; landPoly(g,[[-92,-36],[-66,0],[56,6],[96,-28],[62,-16],[-52,-20]],k);
 landLine(g,[[-90,-37],[-54,-21],[62,-17],[94,-29]],LAND_SNOW,3); landLine(g,[[8,-4],[50,-72]],k,4); landLine(g,[[-28,-18],[-26,-6]],k,
  5); }];
const landPiles=[150,80,g=>{ for(const [x,h,l] of [[-54,58,-3],[-20,44,2],[16,64,-2],[50,38,5]]){ landLine(g,[[x,4],[x+l,-h]],LAND_NEAR,
 8);
 landLine(g,[[x+l-3,-h-3],[x+l+3,-h-3]],LAND_SNOW,3); } landLine(g,[[-55,-40],[17,-45]],LAND_NEAR,6); }];
function landBoulder(w,sd){ return [w+24,w*.7,g=>{ const p=landEdge(-w*.38,w*.34,-w*.48,w*.16,sd,5); p.unshift([-w*.46,-w*.2]);
 p.push([w*.47,
 -w*.16]); landMass(g,p,6,LAND_NEAR,sd,4); }]; }
/** Haunted pass: a heap of stones somebody piled up, a pole in it with rags. */
function landCairn(sd){ return [120,200,g=>{ landLine(g,[[2,-40],[8,-182]],LAND_NEAR,5);
 for(const [y,l] of [[-176,44],[-150,30],[-122,38]])landPoly(g,[[7,y],[7+l*.5,y+5+extHash(sd+y)*5],[7+l,y+2],[7+l*.8,y+10],[7+l*.96,
  y+17],[7+l*.45,y+15],[6,y+13]],'#1c2738');
 for(let r=0;r<4;r++)for(let i=0;i<4-r;i++){ const x=(i-(3-r)/2)*25,y=-r*14,w=14+extHash(sd+r*4+i)*3; landPoly(g,[[x-w,y+4],[x-w+4,y-11],
  [x+w-5,y-13],[x+w,y+4]],i%2?LAND_NEAR:'#142132');
  if(r===3||i===0)landLine(g,[[x-w+5,y-12],[x+w-6,y-14]],LAND_SNOW,2.4); } }]; }

/* ---- the lands ---- */
/** air: its weather [how strong the wind is, how much it snows 0..1, the sky: 0 clear, 1 northern lights, 2 storm] (extAir).
 *  rows: how high the two far wooded ridges stand; mist [r,g,b,strength,height]; far, near: what stands behind and before the mist:
 *  p how fast it moves, st px from one to the next, cut share of gaps, a how clear, h height and its spread (x its own for pieces),
 *  y how much lower its foot; pieces of the land's sheet or trees of the land picture (wind: a piece that is a tree too).
 *  Near trees are drawn live, behind all else that is near: they come first in `near`. ground: drawn under all. bare: no woods
 *  by the road. */
const LANDS=/** @type {Record<string,any>} */({
 '':{rows:[1,1]},
 woods:{air:[.75,.25,0],rows:[.9,1],mist:[96,132,170,.22,240],far:[{p:.42,st:58,a:.55,tree:LAND_FIRS,h:[280,100]}],
  near:[{p:.6,st:132,cut:.16,
  tree:LAND_FIRS,h:[330,125],y:10}]},
 bog:{air:[.5,.2,0],rows:[.62,.42],mist:[92,134,110,.34,310],far:[{p:.42,st:190,cut:.1,a:.45,of:['d1','d2','d3'],h:[.62,.25]}],
  near:[{p:.6,st:340,cut:.1,wind:1,of:['d1','d2','d3'],h:[.85,.3]},{p:.6,st:78,cut:.3,of:['r1','r2'],h:[.8,.4]}],
  art:{d1:landDead(300,3.3,'#0c171d'),d2:landDead(270,8.1,'#0c171d'),d3:landDead(320,21.7,'#0c171d'),r1:landReeds(2,'#0f1b20'),
   r2:landReeds(7,'#0f1b20')}},
 quarry:{air:[.95,.35,1],rows:[.7,0],bare:true,mist:[104,140,178,.24,150],far:[{p:.3,st:470,of:['w1','w2'],h:[.9,.2]}],
  near:[{p:.6,st:1000,x:520,of:['crane'],h:[1,0]},{p:.6,st:300,cut:.35,of:['bl'],h:[.8,.4]}],
  art:{w1:landBenches(640,310,4),w2:landBenches(580,270,31),crane:landCrane,bl:landBlocks}},
 graves:{air:[.7,.35,1],rows:[.8,.6],mist:[116,136,184,.34,210],far:[{p:.42,st:210,cut:.2,a:.5,tree:LAND_BIRCHES,h:[200,80]},
  {p:.42,st:1150,x:330,of:['chapel'],h:[1,0]}],
  near:[{p:.6,st:600,x:60,wind:1,of:['d1','d2'],h:[.9,.2]},{p:.6,st:84,cut:.28,of:['c1','s1','c2','c3','s2'],h:[.75,.5]}],
  art:{chapel:landChapel,d1:landDead(270,5.9,'#0c1523'),d2:landDead(290,14.3,'#0c1523'),c1:landCross(72,-.1,false),c2:landCross(80,.13,
   true),c3:landCross(64,.03,false),
   s1:landStone(54,.09),s2:landStone(48,-.14)}},
 ridge:{air:[1.25,.5,1],rows:[.95,0],bare:true,mist:[110,142,180,.2,150],far:[{p:.3,st:430,of:['k1','k2'],h:[.85,.3]}],
  near:[{p:.6,st:250,cut:.4,tree:LAND_FIRS,h:[120,90],y:6},{p:.6,st:420,x:120,cut:.15,of:['b1','k3'],h:[.8,.4]}],
  art:{k1:landCrags(620,330,6),k2:landCrags(560,290,19),k3:landCrags(190,96,41),b1:landBoulder(110,9)}},
 water:{air:[1.1,.45,1],rows:[0,0],bare:true,mist:[140,172,204,.12,90],ground:landLake,far:[],near:[{p:.6,st:860,x:160,of:['boat'],h:[1,0]},
  {p:.6,st:1240,x:700,of:['piles'],h:[1,0]},{p:.6,st:104,cut:.5,of:['r1','r2'],h:[.7,.4]}],
  art:{boat:landBoat,piles:landPiles,r1:landReeds(4,'#101c2a'),r2:landReeds(11,'#101c2a')}},
 steps:{air:[1.15,.65,2],rows:[.85,.35],bare:true,mist:[108,138,172,.26,170],far:[{p:.3,st:560,of:['t1','t2'],h:[.88,.24]}],
  near:[{p:.6,st:380,cut:.2,of:['b1','bl','b2'],h:[.9,.5]}],
  art:{t1:landStairs(620,300,8),t2:landStairs(540,250,23),b1:landBoulder(130,5),b2:landBoulder(90,27),bl:landBlocks}},
 pass:{air:[1.4,.85,2],rows:[1,0],bare:true,mist:[136,122,186,.34,300],far:[{p:.3,st:520,of:['c1','c2'],h:[.72,.2]}],
  near:[{p:.6,st:360,cut:.15,of:['m1','b1','m2'],h:[.8,.35]}],
  art:{c1:landCliff(470,300,12),c2:landCliff(420,260,37),m1:landCairn(3),m2:landCairn(17),b1:landBoulder(100,15)}},
 heights:{air:[1.6,1,2],rows:[0,0],bare:true,mist:[130,160,194,.12,120],ground:landSlopes,far:[{p:.42,st:230,cut:.3,a:.7,tree:LAND_SNOWY,
  h:[80,50],
  y:-34}],
  near:[{p:.6,st:310,cut:.35,tree:LAND_SNOWY,h:[125,80],y:6},{p:.6,st:560,x:90,cut:.2,of:['b1','b2'],h:[.8,.4]}],
  art:{b1:landBoulder(130,3),b2:landBoulder(96,44)}}});
/** Open snow under the sky, higher the more of this land is here. */
function landSlopes(ctx,camX,span,u,b,k){ for(const [p,h0,c,l] of /** @type {[number,number,string,number][]} */([[.2,175,'#2f4259',260],
 [.35,105,'#253850',190]])){
 const h=h0*k*u,y=x=>{ const X=(x+camX*p)/l; return b+14-(h+14)*u-Math.sin(X)*h*.28-Math.sin(X*2.3+1)*h*.12; };
 ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(-40,b+14); for(let x=-40;x<=VW+60;x+=20)ctx.lineTo(x,y(x)); ctx.lineTo(VW+60,b+14);
  ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(160,180,202,.45)'; ctx.lineWidth=3; ctx.beginPath(); for(let x=-40;x<=VW+60;x+=20)ctx.lineTo(x,y(x));
  ctx.stroke(); } }
/** A wide frozen lake with its far shore. It begins and ends with a bank running away from the road. */
function landLake(ctx,camX,span,u,b,k){ const s=camX*.42,h=150*k,t=b-h,l=Math.max(-60,span[0]-s),r=Math.min(VW+60,span[1]-s);
 if(r<=l)return;
 const a=span[0]-s>-60?300*k:0,z=span[1]-s<VW+60?300*k:0,far=86*k*u;
 if(far>4&&r-z>l+a){ ctx.save(); ctx.beginPath(); ctx.rect(l+a,t-far-2,r-z-l-a,far+6); ctx.clip();
  extRidgeRow(ctx,extRidgeTile(0,extRidgeH(extHorY())[0],extBand(EXP.depth)),camX*.15,t-far+5,far); ctx.restore(); }
 const q=ctx.createLinearGradient(0,t,0,b+8); q.addColorStop(0,'#384d65'); q.addColorStop(.35,'#2b4057'); q.addColorStop(1,'#1a2a3d');
 ctx.fillStyle=q; ctx.beginPath(); ctx.moveTo(l,b+8); ctx.lineTo(l+a,t); ctx.lineTo(r-z,t); ctx.lineTo(r,b+8); ctx.closePath();
  ctx.fill();
 const st=260,i0=Math.floor((l+a+s)/st)+1,i1=Math.floor((r-z+s)/st); ctx.fillStyle='rgba(168,188,208,.15)'; ctx.beginPath();
 for(let i=i0;i<=i1;i++){ const x=i*st-s,y=t+(16+extHash(i*3)*100)*k,w=(70+extHash(i)*120)*k; ctx.moveTo(x+w,y); ctx.ellipse(x,y,w,
  (4+extHash(i*2)*5)*k,0,0,6.283); }
 ctx.fill(); }

/* ---- their sheets ---- */
const LAND_PX=1.25,LAND_SHEETS=/** @type {Map<string,{pic:HTMLCanvasElement,at:Record<string,number[]>,done:boolean}>} */(new Map());
onCanvasesLost(()=>LAND_SHEETS.clear());
/** Paint the sheet of a land, a piece a step. Three are kept: the one left, the one here and the next. */
function* landSheetSteps(id){ const art=LANDS[id]&&LANDS[id].art; if(!art)return; let S=LAND_SHEETS.get(id);
 if(!S){ const at=/** @type {Record<string,number[]>} */({}),W=1280; let x=0,y=0,row=0;
  for(const k of Object.keys(art).sort((a,b)=>art[b][1]-art[a][1])){ const w=Math.ceil(art[k][0]*LAND_PX)+4,
   h=Math.ceil((art[k][1]+10)*LAND_PX)+4;
   if(x+w>W){ x=0; y+=row; row=0; } at[k]=[x,y,w,h]; x+=w; row=Math.max(row,h); }
  const pic=document.createElement('canvas'); pic.width=W; pic.height=y+row; S={pic,at,done:false};
  if(LAND_SHEETS.size>2)LAND_SHEETS.delete(LAND_SHEETS.keys().next().value); LAND_SHEETS.set(id,S); }
 if(S.done)return; const g=S.pic.getContext('2d'); g.clearRect(0,0,S.pic.width,S.pic.height);
 for(const k of Object.keys(art)){ const [x,y,w,h]=S.at[k]; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.translate(x+w/2,
  y+h-12*LAND_PX);
  g.scale(LAND_PX,LAND_PX); art[k][2](g); g.restore(); yield; }
 S.done=true; }
function landSheet(id){ const S=LAND_SHEETS.get(id); if(S&&S.done)return S; runSteps(landSheetSteps(id)); return LAND_SHEETS.get(id); }

/* ---- on the stage ---- */
/** One row of things of a land, as far as the land reaches. t: its trees lean with the wind (null: they are painted into a still). */
function landRow(ctx,id,r,camX,l,now,b,k,t=null){ const span=landSpan(l,r.p,now); if(!span)return;
 const st=r.st*(r.st>400?Math.max(k,.8):k),s=camX*r.p,S=r.of&&landSheet(id),al=ctx.globalAlpha; ctx.globalAlpha=al*(r.a||1);
 for(let i=Math.floor((s-420)/st);i<=Math.ceil((s+VW+420)/st);i++){ const at=i*st+(r.x||0);
  if(at<span[0]||at>=span[1]||extHash(i*3.3+r.st)<(r.cut||0))continue;
  const x=at-s+(extHash(i*9.7+r.st)-.5)*st*.5,z=(r.h[0]+extHash(i*17.3+r.p)*r.h[1])*k,y=b+(r.y||0)*k,lean=t===null?0:treeLean(t,at);
  if(r.tree){ landTree(ctx,r.tree,extHash(i*7.3+r.p),x,y,z,false,lean); continue; }
  const [sx,sy,w,h]=S.at[r.of[((i%r.of.length)+r.of.length)%r.of.length]],W=w/LAND_PX*z,H=h/LAND_PX*z;
  if(!lean){ ctx.drawImage(S.pic,sx,sy,w,h,x-W/2,y-H+12*z,W,H); continue; }
  ctx.save(); ctx.translate(x,y); ctx.transform(1,0,-lean,1,0,0); ctx.drawImage(S.pic,sx,sy,w,h,-W/2,12*z-H,W,H); ctx.restore(); }
 ctx.globalAlpha=al; }
/** The mist of a land; near the village that of the glades. */
const landMist=(id,band)=>LANDS[id].mist||[104,146,192,band===2?.22:band===1?.18:.15,150];
/** f(land, its id, is it the new one, how much of it is here) for the old land as far as it is still in sight, then for the new one. */
function landEach(l,u,f){ if(l.was!==l.id)f(LANDS[l.was],l.was,false,1-u); f(LANDS[l.id],l.id,true,u); }
/** Behind the near trees: what stands far off, and the one mist before it. */
function extDrawLand(ctx,camX,band,l){ const b=landBase(),k=landScale(),u=landShare(l,camX),each=f=>landEach(l,u,f);
 each((A,id,now,v)=>{ const span=landSpan(l,.42,now); if(A.ground&&span)A.ground(ctx,camX,span,v,b,k); });
 each((A,id,now)=>{ if(!id)extForestFar(ctx,camX,landSpan(l,.42,now)); else for(const r of A.far)landRow(ctx,id,r,camX,l,now,b,k); });
 const m=landMist(l.was,band),n=landMist(l.id,band),c=m.map((v,i)=>v+(n[i]-v)*u),h=c[4]*(l.id||l.was?k:1),col=c.slice(0,
  3).map(Math.round).join();
 const q=ctx.createLinearGradient(0,b-h,0,b+12); q.addColorStop(0,`rgba(${col},0)`); q.addColorStop(.6,`rgba(${col},${c[3].toFixed(3)})`);
 q.addColorStop(1,'rgba(12,22,36,0)'); ctx.fillStyle=q; ctx.fillRect(-VW,b-h,VW*3,h+12);
}
/** The near trees, drawn in every frame: they lean with the wind. */
function extLandTrees(ctx,t,camX,band,l){ const b=landBase(),k=landScale(); landEach(l,0,(A,id,now)=>{
 if(!id)extForestNear(ctx,t,camX,band,landSpan(l,.6,now));
 else for(const r of A.near)if(r.tree||r.wind)landRow(ctx,id,r,camX,l,now,b,k,t); }); }
/** Before the near trees: rocks, graves, reeds, the haze of the glades. */
function extLandNear(ctx,camX,band,l){ const b=landBase(),k=landScale(),u=landShare(l,camX);
 landEach(l,u,(A,id,now)=>{ if(id)for(const r of A.near)if(!r.tree&&!r.wind)landRow(ctx,id,r,camX,l,now,b,k); });
 if(!l.id||!l.was)extForestHaze(ctx,band,!l.id?u:1-u); }
/** How high the far ridges stand now. */
function landRidges(l,camX){ const u=landShare(l,camX),a=LANDS[l.was].rows,c=LANDS[l.id].rows; return [0,1].map(i=>a[i]+(c[i]-a[i])*u); }
