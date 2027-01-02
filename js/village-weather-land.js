/* The Hollow Estate · js/village-weather-land.js
   What the weather of the week (village-weather.js) does to the land and the houses (owner 2027-01-02: the first weather lay over the
   map like an overlay, because nothing under it changed). All of it is painted once, into the ground (village-ground.js) or onto a
   copy of a house's picture; nothing here moves. Nothing is ever put elsewhere by it: lanes, trees and walls stay where they stand.
   snow: fresh deep snow, half buried lanes, drifts at every wall. wind: lanes swept bare, ridges and long tails of snow on the
   sheltered side. fog: wet dark ground, mist lying between the rows of trees. calm: the ground as it always was.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** tint: the light of that sky on the open ground ('r,g,b,a'); tree: how much snow the trees hold (1 = as always);
 *  house: that light on the houses; rim: fresh snow on their edges [to the side (against the wind), down], parts of the width;
 *  lit: how much whiter the snow on their roofs; foot: how thick the mist stands at their foot. */
const VSKYLAND={
 calm:null,
 snow:{tint:'30,44,72,.30',tree:1.9,house:'26,38,64,.16',rim:[0,.021],lit:.5,foot:0},
 wind:{tint:'20,30,52,.40',tree:.34,house:'16,25,46,.34',rim:[.013,.006],lit:.1,foot:0},
 fog:{tint:'38,52,68,.42',tree:1,house:'104,122,146,.22',rim:[0,0],lit:0,foot:.62}};
/** The weather a ground is painted in: {kind, way, tree: what is added to the id of a tree (vTreePic)}; asked for once per ground. */
const vSkyNow=()=>{ const kind=villageWeather(); return {kind,way:villageWindWay(),tree:{snow:'-s',wind:'-w'}[kind]||''}; };
const vSkyKey=()=>{ const k=villageWeather(); return k==='wind'?k+villageWindWay():k; };
/** Points spread over the sheet from a to b (cells along the road), one in each field of `step` cells: f(x, y, its own dice). */
function vSkySpread(geo,a,b,step,name,f){ const p=geo.portrait,x0=p?0:a-3,x1=p?geo.WC:b+3,y0=p?a-3:0,y1=p?b+3:geo.HC;
 for(let i=Math.floor(x0/step);i*step<x1;i++)for(let j=Math.floor(y0/step);j*step<y1;j++){
  const r=villageRng(villageHash(name+i+','+j)); f((i+r())*step,(j+r())*step,r); } }

/* ---- The open ground ---- */
/** Under everything else: the light of the sky, and how the snow lies. */
function vSkyGround(c,geo,sky,a,b){ const L=VSKYLAND[sky.kind]; if(!L)return; const clear=vClearing(geo);
 c.fillStyle=`rgba(${L.tint})`; c.fillRect(0,0,geo.WC,geo.HC);
 if(sky.kind==='snow')vSkySpread(geo,a,b,.95,'soft',(x,y,r)=>{ if(clear(x,y)<.2)return; const w=1+r()*.8; // deep and smooth
  vFoot(c,x,y,w,w*.62,.34,'222,233,248'); if(r()<.2)vSkySwell(c,x,y,w*.6,r); });
 else if(sky.kind==='wind')vSkySpread(geo,a,b,.52,'ridge',(x,y,r)=>{ const t=r(); // they lie in flocks, with bare hard snow between
  if(t>1.15*vStandAt(x*.42+3,y*.9+11)-.1||clear(x,y)<.34)return; vSkyRidge(c,x,y,sky.way,r); });
 else vSkySpread(geo,a,b,1.25,'thaw',(x,y,r)=>{ if(r()<.35||clear(x,y)<.4)return; const w=.4+r()*.8; // wet, here and there to the grass
  vFoot(c,x,y,w,w*.36,.34,'34,46,58'); if(r()<.4)vFoot(c,x+.1,y,w*.5,w*.15,.42,'44,44,36'); }); }
/** A swell in deep snow: a long soft crest and the blue hollow under it. */
function vSkySwell(c,x,y,w,r){ const h=w*(.1+r()*.07),k=(r()-.5)*.1,g=c.createLinearGradient(0,y-h,0,y+h*1.6);
 g.addColorStop(0,'rgba(66,88,124,.42)'); g.addColorStop(1,'rgba(66,88,124,0)'); c.fillStyle=g; c.beginPath(); c.moveTo(x-w,y+k);
 c.quadraticCurveTo(x-w*.2,y-h*1.5,x+w,y-k); c.quadraticCurveTo(x+w*.1,y+h*2.4,x-w,y+k); c.fill();
 c.strokeStyle='rgba(236,244,254,.46)'; c.lineWidth=.022; c.lineCap='round'; c.beginPath(); c.moveTo(x-w*.8,y+k-h*.3);
 c.quadraticCurveTo(x-w*.18,y-h*1.5,x+w*.8,y-k-h*.2); c.stroke(); }
/** A low ridge the wind has cut into the snow: a thin bright crest and its shadow on the sheltered side. */
function vSkyRidge(c,x,y,way,r){ const l=(.25+r()*r()*1.5)*way,d=.035+r()*.06,s=.1*(r()-.3); c.lineCap='round';
 c.fillStyle='rgba(30,44,72,.34)'; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+l*.3,y+d*1.7,x+l,y+s+d*.5);
 c.quadraticCurveTo(x+l*.4,y+d*.3,x,y); c.fill();
 c.fillStyle=`rgba(214,228,246,${(.3+r()*.34).toFixed(2)})`; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+l*.3,y-d*.9,x+l,y+s);
 c.quadraticCurveTo(x+l*.35,y+d*.35,x,y); c.fill(); }

/* ---- The lanes ---- */
/** Lines of one colour in one stroke: where two meet, neither lies over the other. */
function vSkyStroke(c,lines,w,col){ c.strokeStyle=col; c.lineWidth=w; c.lineCap=c.lineJoin='round'; c.beginPath();
 for(const l of lines)l.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); }
/** Inside the lanes and the road (the pen is clipped to them): buried, swept or wet.
 *  @param {any} ways [[line, half width]] */
function vSkyLanes(c,sky,ways,a,b,p){ const k=sky.kind; if(!VSKYLAND[k])return; const all=ways.map(q=>q[0]);
 const on=(x,y)=>(p?y:x)>a-1&&(p?y:x)<b+1;
 if(k==='fog'){ vSkyStroke(c,all,1,'rgba(24,31,42,.36)'); for(const [l,w] of ways){ const r=villageRng(villageHash('wet'+l[0]));
   vWalkLine(l,.3).forEach(([x,y,ux,uy])=>{ const m=(r()-.5)*w,t=r(),q=.05+r()*.1; if(t<.6||!on(x,y))return; // puddles in the ruts
    c.fillStyle='rgba(150,172,198,.2)'; c.beginPath();
    c.ellipse(x-uy*m,y+ux*m,q,q*.34,Math.atan2(uy,ux)*.3,0,6.283); c.fill(); }); } return; }
 if(k==='wind'){ vSkyStroke(c,all,1,'rgba(38,36,40,.34)'); for(const [l,w] of ways){ const r=villageRng(villageHash('swept'+l[0]));
   vWalkLine(l,.34).forEach(([x,y])=>{ const t=r(),m=(r()-.5)*w*2;
    if(t<.34&&on(x,y))vSkyRidge(c,x-sky.way*w*.5,y+m,sky.way,r); }); } return; }
 vSkyStroke(c,all,1,'rgba(160,177,203,.7)');
 for(const [l,w] of ways){ const r=villageRng(villageHash('deep'+l[0]));
  vWalkLine(l,.16).forEach(([x,y,ux,uy],i)=>{ const e=i%2?1:-1,m=e*w*(.86+r()*.3),q=w*(.5+r()*.5),h=w*(.24+r()*.22),t=Math.atan2(uy,ux);
   if(!on(x,y))return; for(const d of [-.022*e,0]){ // slid in from both sides
    c.fillStyle=d?'rgba(84,104,138,.2)':'rgba(200,214,234,.95)'; c.beginPath();
    c.ellipse(x-uy*(m+d),y+ux*(m+d),q,h,t,0,6.283); c.fill(); } }); }
 vSkyStroke(c,all,.13,'rgba(88,104,134,.34)');
 for(const [l] of ways){ const r=villageRng(villageHash('trod'+l[0]));
  vWalkLine(l,.085).forEach(([x,y,ux,uy],i)=>{ const t=r(),s=(i%2?1:-1)*.05+(r()-.5)*.07; if(t<.3||!on(x,y))return; // one track
   c.fillStyle='rgba(50,64,92,.4)'; c.beginPath(); c.ellipse(x-uy*s,y+ux*s,.03,.019,Math.atan2(uy,ux),0,6.283); c.fill(); }); } }
/** What has gathered along their edges: ribs as in vRibbon. */
function vSkyBanks(c,sky,ribs,a,b,p){ const k=sky.kind; if(k!=='snow'&&k!=='wind')return;
 ribs.forEach((R,n)=>{ const r=villageRng(villageHash('bank'+n+R.L[0])); for(const e of [R.L,R.R])for(let i=1;i<e.length-1;i+=2){
  const [x,y]=e[i],o=e===R.L?R.R[i]:R.L[i],q=r(),z=.16+r()*.16; if((p?y:x)<a-1||(p?y:x)>b+1)continue;
  if(k==='snow'){ if(q<.05)vWeekMound(c,x+(x-o[0])*.1,y+(y-o[1])*.1+.02,z); }
  else if(q<.5&&(x-o[0])*sky.way<.1)vSkyRidge(c,x-sky.way*.1,y,sky.way,r); } }); }

/* ---- Against walls and fences ---- */
/** The snow behind something of half width w standing at (x, y): it runs out with the wind, `len` cells. */
function vSkyTail(c,x,y,w,len,way){ x-=way*w*.3; const e=x+way*len,h=w*.5,g=c.createLinearGradient(x,0,e,0);
 g.addColorStop(0,'rgba(226,237,250,0)'); g.addColorStop(.2,'rgba(226,237,250,.86)'); g.addColorStop(.5,'rgba(206,221,241,.6)');
 g.addColorStop(1,'rgba(190,208,232,0)');
 const s=c.createLinearGradient(x,0,e,0); s.addColorStop(0,'rgba(18,28,50,0)'); s.addColorStop(.2,'rgba(18,28,50,.45)');
 s.addColorStop(1,'rgba(18,28,50,0)');
 const shape=(dy,q,fill)=>{ c.fillStyle=fill; c.beginPath(); c.moveTo(x,y-h*q*.5+dy);
  c.quadraticCurveTo(x+way*len*.4,y-h*.8*q+dy,e,y+dy+.03);
  c.quadraticCurveTo(x+way*len*.4,y+h*q+dy,x,y+h*q*.7+dy); c.fill(); };
 shape(h*.34,1.1,s); shape(0,1,g); }
/** Drifts round the houses and behind what stands in the open, under the things themselves. */
function vSkyDrifts(c,T,a,b){ const {geo,sky}=T,k=sky.kind; if(k!=='snow'&&k!=='wind')return; const clear=vClearing(geo);
 for(const id in T.houses){ const [x,y]=T.houses[id],[w,h]=vSize(id),q=w>1?1:.6;
  if(k==='snow')for(const [i,j,r] of vWeekDrifts(x,y,w,h).sort((m,n)=>m[1]-n[1])){
   vFoot(c,i+.06,j+r*.26,r*1.5,r*.42,.26,'40,58,90'); vFoot(c,i,j+r*.04,r*1.4,r*.48,.72,'226,236,249'); }
  else{ const lee=VMARGIN+x+w*(sky.way>0?.72:.28),foot=VMARGIN+y+h*.72;
   vSkyTail(c,lee,foot-.2*q,.62*q,2.3*q,sky.way); vSkyTail(c,lee,foot+.16*q,.5*q,1.75*q,sky.way); } }
 if(k==='wind')for(const d of T.all){ const u=geo.portrait?d.y:d.x; if(!(u>a-3&&u<b+3))continue;
  if(d.t==='fence'){ for(const i of [.1,.42,.74])vSkyTail(c,d.x+i,d.y+.6,.16,.62,sky.way); }
  else if(d.t==='prop')vSkyTail(c,d.x,d.y,.24,.95,sky.way); else if(d.t==='lamp')vSkyTail(c,d.x,d.y,.13,.8,sky.way);
  else if(d.t==='tree'&&clear(d.x,d.y)>.1)vSkyTail(c,d.x,d.y-.02,.26*d.s,1.35*d.s,sky.way); } }
/** In front of a thing just painted, in a week of snow: its foot is buried. */
function vSkyFoot(c,d,open){ const at=(x,y,r)=>vWeekMound(c,x,y,r);
 if(d.t==='fence'){ at(d.x+.2,d.y+.63,.34); at(d.x+.56,d.y+.65,.4); at(d.x+.88,d.y+.63,.28); }
 else if(d.t==='prop')at(d.x+.03,d.y+.03,d.k===4?.3:.24); else if(d.t==='lamp')at(d.x,d.y+.02,.2);
 else if(d.t==='tree'&&open)at(d.x+.02,d.y+.03,.3*d.s);
 else if(d.t==='wall'&&d.d!=null&&!d.stakes){ const r=villageRng(villageHash('foot'+d.s+d.d)),[x,y]=vWallAt(d.p,d.s,d.d+r()*.2);
  if(d.p)at(x,y+.1,.3+r()*.14); else{ at(x-.2,y,.2+r()*.1); at(x+.24,y+.04,.2+r()*.12); } } }
/** Mist lying on the ground in front of the trees at y and behind those to come, so a wood fades row by row. */
function vSkyMist(c,geo,clear,y,a,b){ const p=geo.portrait,x0=p?0:a-2,x1=p?geo.WC:b+2; if(p&&(y<a-2||y>b+2))return;
 for(let i=Math.floor(x0/1.1);i*1.1<x1;i++){ const r=villageRng(villageHash('lie'+i+','+y.toFixed(1))),x=(i+r())*1.1,w=1.3+r()*1.1,q=r();
  const wood=clear(x,y)<.1,deep=p?.5:1-y/geo.HC;
  vFoot(c,x,y-.1,w,w*(wood?.36:.24),Math.min(.8,(wood?.74:.24)*(.5+.8*deep)*(.6+q*.7)),'146,166,192'); } }
/** The things of one sheet are painted from the back to the front; this goes between them. */
function vSkyBetween(c,T,a,b){ const clear=T.sky.kind==='fog'||T.sky.kind==='snow'?vClearing(T.geo):null; let row=.5;
 return {before:d=>{ if(T.sky.kind==='fog')for(;row<d.sortY&&row<T.geo.HC;row+=.5)vSkyMist(c,T.geo,clear,row,a,b); },
  after:d=>{ if(T.sky.kind==='snow')vSkyFoot(c,d,d.t==='tree'&&clear(d.x,d.y)>.05); }}; }

/* ---- The houses ---- */
/** A picture in the light of this week, as large as it is shown: fresh snow on its edges, whiter roofs, mist at its foot. */
function vSkyPicture(im,cw,kind,way,house){ const snow=Math.min(cw,house), // no thicker on a great house than on the others
 L=VSKYLAND[kind],w=Math.max(8,Math.round(cw)),h=Math.round(w*im.naturalHeight/im.naturalWidth);
 const mk=()=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; return cv; },cv=mk(),c=cv.getContext('2d');
 const put=(g,x=0,y=0)=>g.drawImage(im,x,y,w,h); put(c);
 c.globalCompositeOperation='source-atop'; c.fillStyle=`rgba(${L.house})`; c.fillRect(0,0,w,h);
 if(L.lit){ const s=mk(),g=s.getContext('2d'); put(g); g.globalCompositeOperation='multiply'; put(g); put(g); // only what is white stays
  c.globalCompositeOperation='screen'; c.globalAlpha=L.lit; c.drawImage(s,0,0); c.globalAlpha=1; }
 const [rx,ry]=L.rim; if(rx||ry){ const s=mk(),g=s.getContext('2d'); put(g); g.globalCompositeOperation='source-in';
  g.fillStyle='#e6f0fc'; g.fillRect(0,0,w,h); g.globalCompositeOperation='destination-out'; put(g,rx*snow*way,ry*snow);
  c.globalCompositeOperation='source-atop'; c.drawImage(s,0,0); }
 if(L.foot){ const g=c.createLinearGradient(0,h*.38,0,h); g.addColorStop(0,'rgba(138,158,184,0)');
  g.addColorStop(1,`rgba(138,158,184,${L.foot})`);
  c.globalCompositeOperation='source-atop'; c.fillStyle=g; c.fillRect(0,0,w,h); }
 return cv; }
/** Lay that picture over each house, the gate, the camps and the places; one that lies there already stays. In calm weather none. */
function villageSkyHouses(){ const kind=villageWeather(),way=villageWindWay(),key=vSkyKey(),z=Math.min(window.devicePixelRatio||1,2);
 const cs=+$('#vworld').dataset.cs;
 const all=$$('#vworld :is(.vha>img:not([class]),.vgate-art:not(canvas,svg),.vcamp-art:not(canvas),.vloc img,.vws img)');
 all.forEach(e=>{ const im=/** @type {HTMLImageElement} */(e);
  const was=/** @type {HTMLElement|null} */(im.nextElementSibling),mine=!!was&&was.classList.contains('vcap');
  if(mine&&was.dataset.sky===key)return; if(mine)was.remove(); if(!VSKYLAND[kind])return;
  if(!im.complete||!im.naturalWidth){ im.addEventListener('load',villageSkyHouses,{once:true}); return; }
  const cv=vSkyPicture(im,im.offsetWidth*z,kind,way,2.42*cs*z); cv.className=(im.className+' vcap').trim();
  cv.dataset.sky=key; im.after(cv);
  if(im.closest('.vloc,.vws'))cv.style.cssText='position:absolute;object-fit:contain;pointer-events:none;'
   +`left:${im.offsetLeft}px;top:${im.offsetTop}px;width:${im.offsetWidth}px;height:${im.offsetHeight}px`; }); }
