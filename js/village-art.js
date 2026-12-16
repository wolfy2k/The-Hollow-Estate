/* The Hollow Estate — Ještěd · js/village-art.js
   Map village visual assets & offscreen canvas caches: painted cut-out piece markup (gate, camp, rumour),
   pre-baked nocturnal Bohemian spruces & winter birches, and hand-inked high-angle village props
   (wrought-iron street lanterns, 3/4 horizontal & vertical fences/walls, rock outcrops, woodpiles, barrels, mileposts).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _vTrees=null;
const _vSnow=new Image();
_vSnow.onload=()=>{ if(typeof _vTer!=='undefined')_vTer=null;
 if(typeof UI!=='undefined'&&UI.screen==='hub'&&villageOn()&&$('#vworld'))renderVillage(); };
_vSnow.src='assets/v-snow.webp';
function vSnowReady(){ return _vSnow.complete&&_vSnow.naturalWidth>0?_vSnow:null; }
function villageGateArt(portrait){
 return `<img class="vgate-art" src="assets/v-gate${portrait?'-port':''}.webp" alt="" draggable="false">`; }
function villageCampArt(){
 return '<img class="vcamp-art" src="assets/v-camp.webp" alt="" draggable="false"><i class="vcamp-glow"></i><i class="vsmoke vcs"></i>'; }
function villageRumourArt(){
 return '<img class="vrumour-art" src="assets/v-rumour.webp" alt="" draggable="false">'; }
/** Bake one high-angle snow-laden Bohemian spruce onto an offscreen canvas (inked dark boughs + moonlit snow pillows). */
function vBakePine(v){
 const W=156,H=210,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
 const g=cv.getContext('2d'),rnd=villageRng(villageHash('vpine'+v)),cx=78,by=188,lean=(rnd()-.5)*9;
 g.fillStyle='rgba(3,7,14,.46)'; g.beginPath(); g.ellipse(cx+9,by+3,47,15,0,0,6.283); g.fill();
 const tg=g.createLinearGradient(cx-6,0,cx+6,0); tg.addColorStop(0,'#2a201b'); tg.addColorStop(1,'#090c14');
 g.fillStyle=tg; g.beginPath(); g.moveTo(cx-6,by+2); g.lineTo(cx-1.5+lean,30); g.lineTo(cx+1.5+lean,30); g.lineTo(cx+6,by+2); g.fill();
 const rows=9+(v%2),asL=.85+rnd()*.3,asR=.85+rnd()*.3;
 for(let i=0;i<rows;i++){
  const f=i/(rows-1),ty=by-8-f*148+(rnd()-.5)*4,bx=cx+lean*f;
  const sL=(56-f*44)*asL*(.82+rnd()*.28),sR=(56-f*44)*asR*(.82+rnd()*.28),dr=17+(1-f)*18;
  const fg=g.createLinearGradient(bx-sL,ty-dr*.6,bx+sR,ty+dr*.8);
  fg.addColorStop(0,'#1f3c54'); fg.addColorStop(.48,'#0e2235'); fg.addColorStop(1,'#040a14');
  g.fillStyle=fg; g.strokeStyle='rgba(4,8,15,.82)'; g.lineWidth=1.5; g.lineJoin='round';
  g.beginPath(); g.moveTo(bx,ty-dr*.78);
  for(let j=1;j<=4;j++){ const k=j/4,px=bx-sL*k,py=ty-dr*.45+dr*1.05*Math.pow(k,1.2)+(rnd()-.5)*4;
   g.lineTo(px+4*(1-k),py-3.5); g.lineTo(px,py); }
  for(let j=3;j>=-3;j--){ const k=j/4,px=bx-k*(k>0?sL:sR)*.9,py=ty+dr*(.48+.24*Math.cos(k*1.5))+(rnd()-.5)*4;
   g.lineTo(px,py+3); g.lineTo(px+2.5,py-2); }
  for(let j=4;j>=1;j--){ const k=j/4,px=bx+sR*k,py=ty-dr*.45+dr*1.05*Math.pow(k,1.2)+(rnd()-.5)*4;
   g.lineTo(px,py); g.lineTo(px-4*(1-k),py-3.5); }
  g.closePath(); g.fill(); g.stroke();
  if(i===0&&rnd()<.35)continue;
  const pL=sL*(.55+rnd()*.28),pR=sR*(.34+rnd()*.3),sg=g.createLinearGradient(bx-pL,ty-dr*.7,bx+pR,ty+dr*.3);
  sg.addColorStop(0,'rgba(222,238,254,.86)'); sg.addColorStop(.55,'rgba(148,180,214,.58)'); sg.addColorStop(1,'rgba(82,112,148,0)');
  g.fillStyle=sg; g.beginPath(); g.moveTo(bx-1,ty-dr*.74);
  g.quadraticCurveTo(bx-pL*.58,ty-dr*.3,bx-pL,ty+dr*.22); g.quadraticCurveTo(bx-pL*.42,ty+dr*.05,bx-2,ty+dr*.12);
  g.quadraticCurveTo(bx+pR*.42,ty+dr*.04,bx+pR,ty+dr*.16); g.quadraticCurveTo(bx+pR*.45,ty-dr*.32,bx-1,ty-dr*.74);
  g.closePath(); g.fill();
 }
 return cv; }
/** Bake a gnarled bare winter birch sprite for clearing fringes and village corners. */
function vBakeBirch(v){
 const W=128,H=176,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
 const g=cv.getContext('2d'),rnd=villageRng(villageHash('vbirch'+v)),cx=64,by=160,bend=(v%2?-1:1)*(9+v*3);
 g.fillStyle='rgba(3,7,14,.36)'; g.beginPath(); g.ellipse(cx+7,by+2,26,9,0,0,6.283); g.fill();
 const tx=f=>cx+bend*Math.pow(f,1.35)+Math.sin(f*4+v)*3.5;
 const tg=g.createLinearGradient(cx-8,0,cx+8,0);
 tg.addColorStop(0,'#c6d8ea'); tg.addColorStop(.48,'#6c85a0'); tg.addColorStop(1,'#182436');
 g.fillStyle=tg; g.strokeStyle='rgba(5,9,16,.82)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(cx-5.5,by);
 for(let s=1;s<=12;s++){ const f=s/12,r=5*(1-f*.75); g.lineTo(tx(f)-r,by-f*126); }
 for(let s=12;s>=0;s--){ const f=s/12,r=5*(1-f*.75); g.lineTo(tx(f)+r,by-f*126); }
 g.closePath(); g.fill(); g.stroke();
 g.fillStyle='rgba(8,14,24,.7)';
 for(let s=1;s<18;s++){ const f=s/21,bw=2.2+rnd()*3.2; g.fillRect(tx(f)-bw*.5,by-f*126,bw,1.3); }
 const br=(x0,y0,a,l,lw,d)=>{ if(!d||l<7)return;
  const mx=x0+Math.cos(a)*l*.5,my=y0+Math.sin(a)*l*.5-2.5,x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;
  g.strokeStyle=d>1?'rgba(18,28,42,.88)':'rgba(44,62,86,.72)'; g.lineWidth=lw; g.lineCap='round';
  g.beginPath(); g.moveTo(x0,y0); g.quadraticCurveTo(mx,my,x1,y1); g.stroke();
  if(d>2){ g.strokeStyle='rgba(214,232,250,.55)'; g.lineWidth=lw*.45;
   g.beginPath(); g.moveTo(x0,y0-1); g.quadraticCurveTo(mx,my-1,x1,y1-1); g.stroke(); }
  br(x1,y1,a-.44-(rnd()-.5)*.2,l*.7,lw*.66,d-1); br(x1,y1,a+.42+(rnd()-.5)*.2,l*.66,lw*.64,d-1); };
 for(const [f,a,l] of [[.45,-2.35,28],[.58,-.75,30],[.74,-2.15,26],[.88,-1.05,24],[.98,-1.6,20]])
  br(tx(f),by-f*126,a,l,2.4,4);
 return cv; }
function vTreeCache(){
 if(_vTrees)return _vTrees;
 _vTrees={pines:[0,1,2,3,4,5].map(vBakePine),birch:[0,1,2].map(vBakeBirch)};
 return _vTrees; }
function vDrawTree(c,x,y,s,k){
 const T=vTreeCache(),bir=k>=6,sp=bir?T.birch[k%3]:T.pines[k%6],h=1.36*s,w=h*(sp.width/sp.height);
 c.drawImage(sp,x-w*.5,y-h*.9,w,h); }
/** Wrought-iron gothic street lantern on a snow-dusted stone plinth (ground glow is painted before trees). */
function vLamp(c,x,y){
 c.fillStyle='rgba(3,7,14,.45)'; c.beginPath(); c.ellipse(x+.09,y+.02,.2,.07,0,0,6.283); c.fill();
 c.fillStyle='#485c74'; c.strokeStyle='#060a12'; c.lineWidth=.02;
 c.beginPath(); c.roundRect(x-.075,y-.13,.15,.14,.025); c.fill(); c.stroke();
 c.fillStyle='rgba(218,234,250,.85)'; c.beginPath(); c.ellipse(x,y-.13,.08,.03,0,0,6.283); c.fill();
 c.strokeStyle='#121822'; c.lineWidth=.048; c.lineCap='round';
 c.beginPath(); c.moveTo(x,y-.13); c.lineTo(x,y-.62); c.stroke();
 c.lineWidth=.024; c.beginPath(); c.moveTo(x-.08,y-.57); c.lineTo(x+.08,y-.57); c.stroke();
 vGlow(c,x,y-.71,.58,'255,194,102',.36);
 const lg=c.createRadialGradient(x,y-.7,0,x,y-.7,.11);
 lg.addColorStop(0,'#fff6cf'); lg.addColorStop(.6,'#ffb347'); lg.addColorStop(1,'#c86a1c');
 c.fillStyle=lg; c.strokeStyle='#0a0f17'; c.lineWidth=.02;
 c.beginPath(); c.moveTo(x-.065,y-.61); c.lineTo(x-.085,y-.77); c.lineTo(x+.085,y-.77); c.lineTo(x+.065,y-.61);
 c.closePath(); c.fill(); c.stroke();
 c.beginPath(); c.moveTo(x,y-.61); c.lineTo(x,y-.77); c.stroke();
 c.fillStyle='#161e2b'; c.beginPath(); c.moveTo(x-.105,y-.77); c.lineTo(x,y-.88); c.lineTo(x+.105,y-.77); c.closePath();
 c.fill(); c.stroke();
 c.fillStyle='rgba(222,238,254,.9)'; c.beginPath(); c.moveTo(x-.09,y-.77); c.quadraticCurveTo(x-.03,y-.86,x+.02,y-.85);
 c.lineTo(x+.05,y-.77); c.closePath(); c.fill(); }
/** Bohemian village 3/4 broadside fence/wall: 0 = dry-stone wall, 1 = wrought-iron gothic pickets, 2 = split-rail timber. */
function vFence(c,x,y,kind){
 c.save(); c.translate(x,y); const k=(kind|0)%3;
 c.fillStyle='rgba(3,7,14,.34)'; c.beginPath(); c.ellipse(.52,.61,.46,.065,0,0,6.283); c.fill();
 c.strokeStyle='#060a12'; c.lineJoin='round';
 if(k===0){
  c.lineWidth=.017;
  for(let r=0;r<2;r++)for(let u=.07;u<.88;){ const sw=.14+((u*17+r*7)%5)*.024,sy=.49-r*.082;
   const sg=c.createLinearGradient(0,sy,0,sy+.09); sg.addColorStop(0,'#566d87'); sg.addColorStop(1,'#202d3f');
   c.fillStyle=sg; c.beginPath(); c.roundRect(u,sy,Math.min(sw,.93-u),.085,.02); c.fill(); c.stroke(); u+=sw+.012; }
  c.fillStyle='rgba(212,230,248,.82)'; c.beginPath(); c.moveTo(.06,.42);
  for(let u=.06;u<.92;u+=.18)c.quadraticCurveTo(u+.09,.365,Math.min(.94,u+.18),.42);
  c.lineTo(.94,.45); c.lineTo(.06,.45); c.closePath(); c.fill();
 } else if(k===1){
  c.strokeStyle='#111722'; c.lineWidth=.02;
  for(const ry of [.41,.54]){ c.beginPath(); c.moveTo(.09,ry); c.lineTo(.91,ry); c.stroke(); }
  c.lineWidth=.016;
  for(let i=1;i<7;i++){ const px=.08+i*.12; c.beginPath(); c.moveTo(px,.59); c.lineTo(px,.34); c.stroke();
   c.fillStyle='#182230'; c.beginPath(); c.moveTo(px,.29); c.lineTo(px-.02,.34); c.lineTo(px+.02,.34); c.closePath(); c.fill(); }
  for(const px of [.09,.91]){ c.fillStyle='#50667f'; c.strokeStyle='#060a12'; c.lineWidth=.017;
   c.beginPath(); c.roundRect(px-.048,.36,.096,.24,.018); c.fill(); c.stroke();
   c.fillStyle='rgba(216,232,250,.85)'; c.beginPath(); c.ellipse(px,.36,.052,.022,0,0,6.283); c.fill(); }
 } else {
  c.lineWidth=.017;
  for(const ry of [.42,.52]){ c.fillStyle='#443020'; c.beginPath(); c.roundRect(.07,ry,.86,.042,.012); c.fill(); c.stroke();
   c.fillStyle='rgba(212,230,248,.68)'; c.fillRect(.09,ry-.01,.82,.016); }
  for(const px of [.11,.5,.89]){ c.fillStyle='#2e2015'; c.beginPath(); c.roundRect(px-.03,.35,.06,.25,.014); c.fill(); c.stroke();
   c.fillStyle='rgba(216,232,250,.82)'; c.beginPath(); c.ellipse(px,.35,.035,.017,0,0,6.283); c.fill(); }
 }
 c.restore(); }
/** Small gothic map prop: 0 = multi-rock outcrop, 1 = split firewood stack, 2 = oak barrels, 3 = carved stone milepost. */
function vProp(c,x,y,s,kind){
 const sc=(s||.2)*2.8,k=(kind|0)%4; c.save(); c.translate(x,y); c.scale(sc,sc);
 c.fillStyle='rgba(116,146,178,.28)'; c.beginPath(); c.ellipse(0,.02,.36,.14,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.4)'; c.beginPath(); c.ellipse(.03,.03,.28,.1,0,0,6.283); c.fill();
 c.strokeStyle='rgba(5,9,16,.8)'; c.lineWidth=.02; c.lineJoin='round';
 if(k===0){
  for(const [ox,oy,w,h] of [[-.11,-.01,.18,.16],[.1,0,.16,.13],[-.01,.02,.15,.12]]){
   const bg=c.createLinearGradient(ox-w,oy-h,ox+w,oy+h); bg.addColorStop(0,'#5a728c'); bg.addColorStop(1,'#192536');
   c.fillStyle=bg; c.beginPath(); c.moveTo(ox-w,oy+.03); c.lineTo(ox-w*.7,oy-h*.8); c.lineTo(ox+w*.1,oy-h);
   c.lineTo(ox+w*.8,oy-h*.55); c.lineTo(ox+w,oy+.03); c.closePath(); c.fill(); c.stroke();
   c.fillStyle='rgba(214,232,250,.8)'; c.beginPath(); c.moveTo(ox-w*.68,oy-h*.78); c.lineTo(ox+w*.1,oy-h*1.02);
   c.lineTo(ox+w*.74,oy-h*.56); c.quadraticCurveTo(ox,oy-h*.45,ox-w*.68,oy-h*.78); c.closePath(); c.fill(); }
 } else if(k===1){
  for(const [lx,ly] of [[-.13,-.01],[0,-.01],[.13,-.01],[-.065,-.09],[.065,-.09],[0,-.16]]){
   c.fillStyle='#382516'; c.beginPath(); c.roundRect(lx-.09,ly-.045,.18,.082,.03); c.fill(); c.stroke();
   c.fillStyle='#9e7146'; c.beginPath(); c.arc(lx+.072,ly-.004,.038,0,6.283); c.fill(); c.stroke(); }
  c.fillStyle='rgba(216,232,250,.84)'; c.beginPath(); c.moveTo(-.18,-.11); c.quadraticCurveTo(0,-.25,.18,-.1);
  c.quadraticCurveTo(0,-.14,-.18,-.11); c.closePath(); c.fill();
 } else if(k===2){
  for(const [bx,by,r] of [[-.1,-.01,.092],[.085,.01,.088],[-.01,-.095,.082]]){
   const og=c.createLinearGradient(bx-r,by-r,bx+r,by+r); og.addColorStop(0,'#68472c'); og.addColorStop(1,'#26190f');
   c.fillStyle=og; c.beginPath(); c.roundRect(bx-r*.85,by-r*1.2,r*1.7,r*1.45,r*.35); c.fill(); c.stroke();
   c.fillStyle='rgba(216,232,250,.82)'; c.beginPath(); c.ellipse(bx,by-r*1.2,r*.72,r*.26,0,0,6.283); c.fill(); }
 } else {
  const mg=c.createLinearGradient(-.08,-.32,.09,.04); mg.addColorStop(0,'#637b96'); mg.addColorStop(1,'#1e2c3e');
  c.fillStyle=mg; c.beginPath(); c.moveTo(-.075,.03); c.lineTo(-.068,-.23);
  c.quadraticCurveTo(0,-.32,.068,-.23); c.lineTo(.075,.03); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='rgba(12,18,28,.65)'; c.beginPath(); c.roundRect(-.035,-.2,.07,.09,.02); c.fill();
  c.fillStyle='rgba(218,234,250,.86)'; c.beginPath(); c.moveTo(-.072,-.22);
  c.quadraticCurveTo(0,-.33,.072,-.22); c.quadraticCurveTo(0,-.25,-.072,-.22); c.closePath(); c.fill();
 }
 c.restore(); }

/** Lit windows per painted house, found in the art: x,y (% of the picture) and size (% of its width). Lets them flicker.
 *  If a house picture is repainted or re-cropped, redo its entry (`npm run check` fails when the aspect ratio changes). */
const VWIN={
 coach:{ar:1.892,w:''}, graveyard:{ar:1.774,w:''}, // no lit windows to speak of (listed so `npm run check` knows they were looked at)
 abbey:{ar:1.204,w:'35.4,37.8,0.75 35.4,40.1,1.13 34.8,59.5,0.95 33.5,61,0.97 35.6,61.6,0.97'+
  ' 65.4,64,1.6 58,67.5,1.79 50.4,70.7,1.94 17.5,76.4,0.81 52.1,84.9,1.04'},
 guild:{ar:1.471,w:'41.3,49.1,1.99 19.2,62.8,2.85 25.2,65.1,1.93 33.7,66.7,3.86 81.9,68.5,2.44'+
  ' 45.6,69.2,2.88 57.8,72.2,2.42 59.3,72.5,2.42 66.3,74,3.57 76.9,74.4,1.95'},
 sanitarium:{ar:1.431,w:'77.1,44.4,1.53 80.4,61,2.19 78.9,61.7,1.94 31.9,65.6,4.22 68.7,67.5,1.57'+
  ' 70.2,67.5,1.49 48.5,69.3,1.8 62.2,69.5,2.27 60.4,70.5,2.25 44.4,70.8,3.78'},
 shop:{ar:1.543,w:'28.6,49.9,2.33 31.7,51.1,2.38 69.9,51.8,2.05 28.7,54.1,2.19 31.8,55.8,2.51'+
  ' 60.6,55.8,1.98 69.9,57,1.99 48.6,60.6,4.89 60.7,61.3,2.11 41.6,75.7,4.03'},
 smith:{ar:1.368,w:'28.4,60.4,3.6 73.9,65.4,1.42 36.4,66.3,3.9 68.1,66.5,6.13 43.9,68.4,6.86'+
  ' 34.7,71.2,1.71 74,72.8,2.49 71.4,81.8,4.54 43.1,83.7,2.35 75.3,85.9,2.51'},
 tavern:{ar:1.424,w:'66.4,44.1,2.28 33,47.6,2.31 21.9,61.1,3.25 73.5,61.2,3.27 26.3,63.6,3.01'+
  ' 59.2,65.8,1.8 60.9,66.4,2.53 38,67.1,3.38 41.2,67.5,2.94 45.4,68.6,3.08'},
 manor:{ar:0.886,w:'29.5,39.8,2.44 22.2,53.3,1.71 79,58.2,1.82 23.4,62.9,1.59 71.6,63,2.18'+
  ' 35.8,67.1,2.45 35.9,78.9,2.13 80.1,81,1.66 78.9,82.2,1.57 69.2,82.9,1.8'},
};
/** Candle-lit window glows laid over a house picture (positions in % of the picture, so they follow any size). */
function villageWindowsHTML(id,loc){ const o=VWIN[id]; if(!o||!o.w)return '';
 const items=o.w.split(' ').filter(Boolean).map((t,i)=>{ const [x,y,r]=t.split(',').map(Number);
  return `<i style="left:${x}%;top:${y}%;width:max(${(r*5.4).toFixed(1)}%,12px);animation-duration:${(2.2+(i*.83)%2.4).toFixed(1)}s;"
   +"animation-delay:-${((i*1.37)%4).toFixed(1)}s"></i>`; }).join('');
 return `<span class="vwins${loc?' vwins-loc':''}" style="aspect-ratio:${o.ar}">${items}</span>`; }
