/* The Hollow Estate · js/village-trees.js
   The trees of the map village and of the road maps: a family of spruce kinds drawn by one hand (dark blue tiers, ink line,
   pillows of snow), winter birches, and the rules of the forest: which kind grows where, and how much snow lies on it.
   A tree is known by its id "kind-look-variant" (look: 0 at the rim, 1 inside, 2 deep in; "-s", "-w": after snow, after wind);
   docs/VILLAGE.md, "The forest".
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** px: canvas pixels per drawn point; cell: one point in cells for a tree of size 1; foot: points below the foot of a tree. */
const VTREE={px:.8,cell:1.38/214,foot:24};
/** The spruce kinds, in points. h: height of the crown, w / t: half width at the foot and at the top, n: tiers, d: depth of a tier
 *  (top, more at the foot), p: outline (1 a cone, more: full shoulders), u: unevenness, snow: how much it holds; droop: hanging
 *  boughs, foot: bare stem below, l / r: length on the windward and the lee side, lean, cut: snapped at this part of its height. */
const VSPRUCE={
 plain:{h:150,w:57,t:13,n:9,d:[17,18],p:1,u:.28,snow:1},
 spire:{h:214,w:40,t:7,n:14,d:[13,15],p:1.05,u:.30,snow:.9,droop:1.35},
 slim:{h:176,w:33,t:7,n:11,d:[13,14],p:1.15,u:.34,snow:.9,droop:1.45},
 old:{h:196,w:76,t:11,n:10,d:[17,23],p:1.22,u:.46,snow:1,foot:12},
 full:{h:132,w:64,t:14,n:7,d:[20,20],p:1.35,u:.24,snow:1.25},
 gappy:{h:188,w:54,t:8,n:9,d:[12,15],p:1.05,u:.70,snow:.85,foot:20},
 wind:{h:158,w:54,t:9,n:9,d:[15,16],p:1.05,u:.34,snow:1,l:.40,r:1.30,lean:14},
 broken:{h:186,w:62,t:11,n:10,d:[16,20],p:1.15,u:.44,snow:1,foot:10,cut:.66},
 young:{h:74,w:34,t:8,n:5,d:[14,13],p:1,u:.26,snow:1.1},
 sapling:{h:44,w:22,t:6,n:4,d:[11,9],p:1,u:.24,snow:1.15}};
/** [light, snow] by look: the wind lays the snow on the rim of the wood, little of it gets deep in. */
const VTREE_LOOK=[[1.08,1.5],[1.06,1.06],[1.03,.86]];
/** What grows where: [kind, how often]. rim: out on the snow, edge: the first row, then the three kinds of wood; map: the road maps. */
const VSTAND={
 rim:[['young',4.4],['sapling',2.4],['dwarf',1.1],['full',1.8],['wind',1],['plain',1]],
 edge:[['young',1.6],['full',2],['plain',2.4],['wind',1.2],['slim',1.6],['old',.7],['spire',.6]],
 slender:[['spire',3.6],['slim',2.2],['plain',2.6],['old',.9],['gappy',.7],['snag',.6],['young',.8]],
 mixed:[['plain',3],['spire',1.6],['twin',1],['full',1.3],['gappy',.8],['broken',.4],['snag',.55],['young',1]],
 old:[['old',3.4],['full',1.6],['plain',1.5],['broken',.8],['gappy',.9],['snag',.6],['young',1.2]],
 map:[['plain',3],['spire',2],['slim',1.6],['old',1.4],['full',1.6],['gappy',.5],['young',1]]};
function vStandPick(list,r){ let n=list.reduce((a,b)=>a+b[1],0)*r;
 for(const [k,w] of list){ n-=w; if(n<0)return k; } return list[0][0]; }
/** A tree standing alone (a yard, the roadside): 0-5 a spruce, 6-8 a birch. */
const vLoneTree=i=>i>=6?'birch-0-'+i%3:['plain-0-0','full-0-0','young-0-0','wind-0-1','plain-0-1','full-0-1'][i%6];

/* ---- One tree ---- */
/** An empty canvas of w x h points, its pen, and what vTreePic keeps of it. */
function vTreeCanvas(w,h){ const cv=document.createElement('canvas'); cv.width=Math.ceil(w*VTREE.px); cv.height=Math.ceil(h*VTREE.px);
 const g=cv.getContext('2d'); g.scale(VTREE.px,VTREE.px); g.lineJoin='round'; return {cv,g,w,h}; }
/** The blue of the needles from the moonlit side to the dark one. */
function vNeedles(g,x0,y0,x1,y1,dim){ const c=g.createLinearGradient(x0,y0,x1,y1),z=l=>`rgb(${l.map(v=>Math.round(v*dim)).join()})`;
 c.addColorStop(0,z([33,65,90])); c.addColorStop(.46,z([13,34,54])); c.addColorStop(1,z([4,9,19])); return c; }
/** Snow that thins out to the lee. */
function vPillow(g,x0,y0,x1,y1,a){ const c=g.createLinearGradient(x0,y0,x1,y1); c.addColorStop(0,`rgba(232,244,255,${.92*a})`);
 c.addColorStop(.56,`rgba(154,186,220,${.62*a})`); c.addColorStop(1,'rgba(82,112,148,0)'); return c; }
/** One tier of boughs, sL and sR long, dr deep, round (bx, ty): ragged fringe, ink line, and `snow` on its back (0 = shaken off). */
function vSpruceTier(g,bx,ty,sL,sR,dr,q,rnd,snow,dim){ const m=clamp(Math.round((sL+sR)/27),2,5);
 const y=k=>ty-dr*.45+dr*1.05*q*Math.pow(k,1.2)+(rnd()-.5)*4;
 g.fillStyle=vNeedles(g,bx-sL,ty-dr*.6,bx+sR,ty+dr*.85,dim); g.strokeStyle='rgba(4,8,15,.88)'; g.lineWidth=1.6;
 g.beginPath(); g.moveTo(bx,ty-dr*.78);
 for(let j=1;j<=m;j++){ const k=j/m,px=bx-sL*k,py=y(k); g.lineTo(px+4*(1-k),py-3.5); g.lineTo(px,py); }
 for(let j=m-1;j>=1-m;j--){ const k=j/m,px=bx-k*(k>0?sL:sR)*.9;
  const py=ty+dr*(.48+.24*Math.cos(k*1.5)+(q-1)*.7*Math.abs(k))+(rnd()-.5)*4; g.lineTo(px,py+3.2); g.lineTo(px+2.5,py-2); }
 for(let j=m;j>=1;j--){ const k=j/m,px=bx+sR*k,py=y(k); g.lineTo(px,py); g.lineTo(px-4*(1-k),py-3.5); }
 g.closePath(); g.fill(); g.stroke(); if(snow<=0)return;
 const pL=Math.min(sL*.94,sL*(.58+rnd()*.26)*Math.sqrt(snow)),pR=Math.min(sR*(snow>1.9?.9:2),sR*(.36+rnd()*.28)*snow),e=dr*(q-1)*.55;
 g.fillStyle=vPillow(g,bx-pL,ty-dr*.72,bx+pR,ty+dr*.32,Math.min(1,.55+.45*snow)*dim); g.beginPath(); g.moveTo(bx-1,ty-dr*.75);
 g.quadraticCurveTo(bx-pL*.58,ty-dr*.3,bx-pL,ty+dr*.22+e); g.quadraticCurveTo(bx-pL*.42,ty+dr*.06,bx-2,ty+dr*.13);
 g.quadraticCurveTo(bx+pR*.42,ty+dr*.05,bx+pR,ty+dr*.17+e*.6); g.quadraticCurveTo(bx+pR*.45,ty-dr*.32,bx-1,ty-dr*.75);
 g.closePath(); g.fill(); }
/** The jagged end of a snapped stem at (x, y), snow in it. */
function vSnapped(g,x,y,dim){ g.fillStyle='#2b2a30'; g.strokeStyle='rgba(4,8,15,.88)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(x-3.4,y+8);
 for(const [i,j] of [[-4,-3],[-1.6,1],[.4,-8],[2,-1],[3.8,-4],[3.6,8]])g.lineTo(x+i,y+j); g.closePath(); g.fill(); g.stroke();
 g.fillStyle=`rgba(232,244,255,${.8*dim})`; g.beginPath(); g.ellipse(x-1.4,y+1.4,3.6,2.3,-.3,0,6.283); g.fill(); }
/** Bake one high-angle Bohemian spruce of this kind: its shadow, the stem, and the tiers from the foot up. */
function vBakeSpruce(kind,seed,dim,thick){ const K=VSPRUCE[kind],rnd=villageRng(villageHash('spruce'+kind+seed)),foot=K.foot||0;
 const P=vTreeCanvas(K.w*2.5+30,K.h+foot+64),g=P.g,cx=P.w/2,by=P.h-VTREE.foot,cut=K.cut||1,lean=(rnd()-.5)*9+(K.lean||0);
 const asL=(.85+rnd()*.3)*(K.l||1),asR=(.85+rnd()*.3)*(K.r||1),top=by-8-foot-K.h*cut-(K.cut?20:0),w=Math.min(6.5,2+K.w*.08);
 vFoot(g,cx+K.w*.14,by+3,K.w*1.05,K.w*.33,.6);
 const tg=g.createLinearGradient(cx-w,0,cx+w,0),w1=K.cut?3.2:1.4,x1=cx+lean*cut; tg.addColorStop(0,'#26242a'); tg.addColorStop(1,'#080b13');
 g.fillStyle=tg; g.beginPath(); g.moveTo(cx-w,by+2); g.lineTo(x1-w1,top); g.lineTo(x1+w1,top); g.lineTo(cx+w,by+2); g.fill();
 for(let i=0;i<K.n;i++){ const f=i/(K.n-1); if(f>cut)break;
  if(K.u>.6&&i>0&&i<K.n-2&&rnd()<.16)continue; // a thin crown has lost a tier here and there
  const ty=by-8-foot-f*K.h+(rnd()-.5)*4,hw=K.t+(K.w-K.t)*(1-Math.pow(f,K.p)),dr=K.d[0]+(1-f)*K.d[1];
  const sL=hw*asL*(1.1-K.u+rnd()*K.u),sR=hw*asR*(1.1-K.u+rnd()*K.u),bare=(i===0&&rnd()<.3)||rnd()<.10;
  vSpruceTier(g,cx+lean*f,ty,sL,sR,dr,K.droop||1,rnd,bare?0:K.snow*thick,dim); }
 if(K.cut)vSnapped(g,x1,top,dim);
 return P; }
/** A dead spruce: a grey stem with stubs that hang, snow on the windward side. */
function vBakeSnag(seed,dim){ const rnd=villageRng(villageHash('snag'+seed)),h=128+rnd()*52,P=vTreeCanvas(110,h+56),g=P.g,cx=55;
 const by=P.h-VTREE.foot,lean=(rnd()-.5)*20,X=f=>cx+lean*f; vFoot(g,cx+5,by+2,26,8,.5); g.lineCap='round';
 for(let i=0;i<13;i++){ const f=.22+i*.058+rnd()*.02,sd=i%2?1:-1,l=(36-f*25)*(.45+rnd()*.75),x=X(f),y=by-h*f,y1=y+l*(.10+rnd()*.34);
  g.strokeStyle='#0d1521'; g.lineWidth=3.6*(1.15-f*.6); g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+sd*l*.6,y-l*.1,x+sd*l,y1);
  g.stroke();
  if(l>13){ g.lineWidth=1.3; g.beginPath(); g.moveTo(x+sd*l*.62,y+l*.04); g.lineTo(x+sd*l*.72,y+l*.36); g.stroke(); }
  g.strokeStyle=`rgba(222,238,254,${.62*dim})`; g.lineWidth=1.25; g.beginPath(); g.moveTo(x+sd*3,y-1.4);
  g.quadraticCurveTo(x+sd*l*.55,y-l*.1-1.4,x+sd*l*.88,y+(y1-y)*.72-1.2); g.stroke(); }
 const tg=g.createLinearGradient(cx-6,0,cx+7,0); tg.addColorStop(0,'#6d7884'); tg.addColorStop(.5,'#333c49'); tg.addColorStop(1,'#0c121c');
 g.fillStyle=tg; g.strokeStyle='rgba(5,9,16,.86)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(cx-7,by+1); g.lineTo(X(.96)-2.4,by-h*.96);
 g.lineTo(X(1)-.2,by-h-5); g.lineTo(X(.97)+2.4,by-h*.95); g.lineTo(cx+7.2,by+1); g.closePath(); g.fill(); g.stroke();
 g.strokeStyle=`rgba(222,238,254,${.5*dim})`; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx-4.2,by-h*.12); g.lineTo(X(.5)-3,by-h*.5);
 g.stroke(); return P; }
/** Two spruces grown from one place, the slim one behind. */
function vBakeTwin(seed,dim,thick){ const a=vBakeSpruce('slim','a'+seed,dim,thick),b=vBakeSpruce('plain','b'+seed,dim,thick),left=seed%2;
 const P=vTreeCanvas(b.w+46,Math.max(a.h+9,b.h)); P.g.drawImage(a.cv,left?P.w-a.w-4:4,P.h-a.h-9,a.w,a.h);
 P.g.drawImage(b.cv,left?0:P.w-b.w,P.h-b.h,b.w,b.h); return P; }
/** Dwarf mountain pine: a low ragged cushion, wider than high, snow on its windward back. */
function vBakeDwarf(seed,dim){ const rnd=villageRng(villageHash('dwarf'+seed)),P=vTreeCanvas(112,66),g=P.g,cx=56,by=P.h-VTREE.foot,n=7;
 vFoot(g,cx+4,by+2,46,11,.55);
 for(const [dx,w,h] of [[-15+rnd()*6,27,27],[17-rnd()*6,25,23],[1,31,19]]){ const x=cx+dx;
  g.fillStyle=vNeedles(g,x-w,by-h,x+w,by,dim); g.strokeStyle='rgba(4,8,15,.88)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(x-w,by+2);
  for(let i=0;i<=n;i++){ const t=i/n*2-1,px=x+t*w,py=by-h*(1-t*t)*(.86+rnd()*.28)-1; g.lineTo(px-2.5,py+4.5); g.lineTo(px+t*w*.1,py-2.5); }
  g.lineTo(x+w,by+2); for(let i=n;i>0;i--){ g.lineTo(x-w+2*w*(i-.5)/n,by+4+rnd()*2.5); g.lineTo(x-w+2*w*(i-1)/n,by+1); }
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle=vPillow(g,x-w*.7,by-h,x+w*.5,by-h*.1,.95*dim); g.beginPath(); g.moveTo(x-w*.72,by-h*.38);
  g.quadraticCurveTo(x-w*.3,by-h*1.06,x+w*.08,by-h*.98); g.quadraticCurveTo(x+w*.5,by-h*.8,x+w*.62,by-h*.36);
  g.quadraticCurveTo(x+w*.2,by-h*.62,x,by-h*.46); g.quadraticCurveTo(x-w*.3,by-h*.62,x-w*.72,by-h*.38); g.closePath(); g.fill(); }
 return P; }
/** Bake a gnarled bare winter birch for clearing fringes and village corners. */
function vBakeBirch(v){ const P=vTreeCanvas(155,214),g=P.g,rnd=villageRng(villageHash('vbirch'+v)),cx=64,by=161,bend=(v%2?-1:1)*(9+v*3);
 g.scale(214/178,214/178); vFoot(g,cx+6,by+1,27,8,.5);
 const tx=f=>cx+bend*Math.pow(f,1.35)+Math.sin(f*4+v)*3.5;
 const tg=g.createLinearGradient(cx-8,0,cx+8,0);
 tg.addColorStop(0,'#d4e4f4'); tg.addColorStop(.48,'#7089a4'); tg.addColorStop(1,'#172335');
 g.fillStyle=tg; g.strokeStyle='rgba(5,9,16,.86)'; g.lineWidth=1.4; g.beginPath(); g.moveTo(cx-5.5,by);
 for(let s=1;s<=12;s++){ const f=s/12,r=5.2*(1-f*.75); g.lineTo(tx(f)-r,by-f*126); }
 for(let s=12;s>=0;s--){ const f=s/12,r=5.2*(1-f*.75); g.lineTo(tx(f)+r,by-f*126); }
 g.closePath(); g.fill(); g.stroke();
 g.fillStyle='rgba(8,14,24,.74)';
 for(let s=1;s<18;s++){ const f=s/21,bw=2.2+rnd()*3.2; g.fillRect(tx(f)-bw*.5,by-f*126,bw,1.4); }
 const br=(x0,y0,a,l,lw,d)=>{ if(!d||l<7)return;
  const mx=x0+Math.cos(a)*l*.5,my=y0+Math.sin(a)*l*.5-2.5,x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;
  g.strokeStyle=d>1?'rgba(16,26,40,.9)':'rgba(44,62,86,.74)'; g.lineWidth=lw; g.lineCap='round';
  g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo(mx,my,x1,y1); g.stroke();
  if(d>2){ g.strokeStyle='rgba(222,238,254,.62)'; g.lineWidth=lw*.46;
   g.beginPath(); g.moveTo(x0,y0-1); g.quadraticCurveTo(mx,my-1,x1,y1-1); g.stroke(); }
  br(x1,y1,a-.44-(rnd()-.5)*.2,l*.7,lw*.66,d-1); br(x1,y1,a+.42+(rnd()-.5)*.2,l*.66,lw*.64,d-1); };
 for(const [f,a,l] of [[.45,-2.35,28],[.58,-.75,30],[.74,-2.15,26],[.88,-1.05,24],[.98,-1.6,20]])
  br(tx(f),by-f*126,a,l,2.4,4);
 return P; }
let _vTrees=/** @type {Map<string,{cv:HTMLCanvasElement,w:number,h:number}>} */(new Map());
/** The browser may have dropped the pixels of the baked trees: bake them again when they are next asked for. */
function vTreesLost(){ _vTrees=new Map(); }
/** The picture of a tree by its id, baked the first time it is asked for. Every look of a kind has two shapes of its own. */
function vTreePic(id){ const had=_vTrees.get(id); if(had)return had; const [kind,look,v,sky]=id.split('-'),q=+look,seed=q*2+ +v;
 const [dim,lies]=VTREE_LOOK[q],thick=lies*(sky==='s'?VSKYLAND.snow.tree:sky==='w'?VSKYLAND.wind.tree:1);
 const P=kind==='birch'?vBakeBirch(+v):kind==='snag'?vBakeSnag(seed,dim*(1-q*.12))
  :kind==='twin'?vBakeTwin(seed,dim,thick):kind==='dwarf'?vBakeDwarf(seed,dim):vBakeSpruce(kind,seed,dim,thick);
 const pic={cv:P.cv,w:P.w,h:P.h}; _vTrees.set(id,pic); return pic; }
/** Bake these trees one step at a time. */
function* vTreesAhead(ids){ for(const id of new Set(ids))if(!_vTrees.has(id)){ vTreePic(id); yield; } }
/** Where the picture of a tree of size s with its foot at (x, y) lies: [x, y, w, h] in cells. */
function vTreeBox(x,y,s,id){ const P=vTreePic(id),z=s*VTREE.cell; return [x-P.w*z/2,y-(P.h-VTREE.foot)*z,P.w*z,P.h*z]; }
function vDrawTree(c,x,y,s,id){ const [a,b,w,h]=vTreeBox(x,y,s,id); c.drawImage(vTreePic(id).cv,a,b,w,h); }

/* ---- The forest ---- */
/** Slow noise over the land, 0..1: neighbours are alike, so the wood has slender, mixed and old parts. */
function vStandAt(x,y){ const h=(i,j)=>{ const v=Math.sin(i*127.1+j*311.7)*43758.5453; return v-Math.floor(v); };
 const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b); return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)
  +(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v; }
/** The forest: a fixed lattice of trees whose every property is hashed from its lattice cell and the static clearing, so no tree is
    ever added, removed or moved by building, progress or discovery (the world only grows). A plot that is cleared only takes trees
    away (`clear`); what kind the others are goes by the land as it always was (`land`). */
function vForestTrees(geo){ const out=[],p=geo.portrait?1:0,fs=VSTYLE.forestStep,clear=vClearing(geo);
 const land=vPlotSpots(geo).some(p=>p.cleared)?vClearing(geo,true):null;
 const put=(x,y,s,kind,look,v)=>out.push({t:'tree',x,y,sortY:y,s,k:`${kind}-${look}-${v}`});
 for(let i=-1;i*fs<geo.WC+.5;i++)for(let j=-1;j*fs<geo.HC+1.6;j++){
  const r=villageRng(villageHash('f'+p+','+i+','+j)),x=i*fs+.18+r()*.48,y=j*fs+.18+r()*.48,cl=clear(x,y);
  const a=r(),b=r(),k=r(),bi=r(),v=r()<.5?0:1; if(!(cl<.14||(cl<.42&&a<(cl<.30?.90:.5))))continue;
  const e=land?land(x,y):cl,look=e>-.25?0:e>-1.1?1:2;
  if(e>.15&&bi<.15){ put(x,y,.6+b*.48,'birch',0,(k*3)|0); continue; }
  if(e>-.12){ const rim=e>.10; put(x,y,.80+b*(rim?.44:.36),vStandPick(rim?VSTAND.rim:VSTAND.edge,k),look,v); continue; }
  const st=vStandAt(x*.34+7,y*.40+3); let kind=vStandPick(st<.42?VSTAND.slender:st<.60?VSTAND.mixed:VSTAND.old,k);
  if(kind==='snag'&&(e>-.7||(i+2*j)%3))kind=st<.5?'slim':'plain'; // dead ones stand inside the wood, never two together
  put(x,y,.80+b*.34,kind,look,v);
  const x2=x+.27+r()*.1,y2=y+.10+r()*.22,s2=.78+r()*.3,k2=r(),v2=r()<.5?0:1; // a slender tree leaves room for a neighbour
  if(/spire|slim|snag|young|gappy/.test(kind)&&r()<.62&&clear(x2,y2)<-.05)put(x2,y2,s2,k2<.5?'plain':k2<.8?'slim':'young',look,v2); }
 return out; }
