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
 if(typeof UI!=='undefined'&&UI.screen==='hub'&&$('#vworld'))renderVillage(); };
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
 const W=156,H=214,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
 const g=cv.getContext('2d'),rnd=villageRng(villageHash('vpine'+v)),cx=78,by=190,lean=(rnd()-.5)*9;
 g.fillStyle='rgba(3,7,15,.48)'; g.beginPath(); g.ellipse(cx+10,by+4,48,15.5,0,0,6.283); g.fill();
 g.fillStyle='rgba(198,218,238,.52)'; g.beginPath(); g.ellipse(cx-2,by+2,24,7.5,0,0,6.283); g.fill();
 const tg=g.createLinearGradient(cx-6,0,cx+6,0); tg.addColorStop(0,'#2e221c'); tg.addColorStop(1,'#080b13');
 g.fillStyle=tg; g.beginPath(); g.moveTo(cx-6.5,by+2); g.lineTo(cx-1.5+lean,28); g.lineTo(cx+1.5+lean,28); g.lineTo(cx+6.5,by+2); g.fill();
 const rows=9+(v%2),asL=.85+rnd()*.3,asR=.85+rnd()*.3;
 for(let i=0;i<rows;i++){
  const f=i/(rows-1),ty=by-8-f*150+(rnd()-.5)*4,bx=cx+lean*f;
  const sL=(57-f*44)*asL*(.82+rnd()*.28),sR=(57-f*44)*asR*(.82+rnd()*.28),dr=17+(1-f)*18;
  const fg=g.createLinearGradient(bx-sL,ty-dr*.6,bx+sR,ty+dr*.85);
  fg.addColorStop(0,'#21415a'); fg.addColorStop(.46,'#0d2236'); fg.addColorStop(1,'#040913');
  g.fillStyle=fg; g.strokeStyle='rgba(4,8,15,.88)'; g.lineWidth=1.6; g.lineJoin='round';
  g.beginPath(); g.moveTo(bx,ty-dr*.78);
  for(let j=1;j<=4;j++){ const k=j/4,px=bx-sL*k,py=ty-dr*.45+dr*1.05*Math.pow(k,1.2)+(rnd()-.5)*4;
   g.lineTo(px+4*(1-k),py-3.5); g.lineTo(px,py); }
  for(let j=3;j>=-3;j--){ const k=j/4,px=bx-k*(k>0?sL:sR)*.9,py=ty+dr*(.48+.24*Math.cos(k*1.5))+(rnd()-.5)*4;
   g.lineTo(px,py+3.2); g.lineTo(px+2.5,py-2); }
  for(let j=4;j>=1;j--){ const k=j/4,px=bx+sR*k,py=ty-dr*.45+dr*1.05*Math.pow(k,1.2)+(rnd()-.5)*4;
   g.lineTo(px,py); g.lineTo(px-4*(1-k),py-3.5); }
  g.closePath(); g.fill(); g.stroke();
  if(i===0&&rnd()<.3)continue;
  const pL=sL*(.58+rnd()*.26),pR=sR*(.36+rnd()*.28),sg=g.createLinearGradient(bx-pL,ty-dr*.72,bx+pR,ty+dr*.32);
  sg.addColorStop(0,'rgba(232,244,255,.92)'); sg.addColorStop(.56,'rgba(154,186,220,.62)'); sg.addColorStop(1,'rgba(82,112,148,0)');
  g.fillStyle=sg; g.beginPath(); g.moveTo(bx-1,ty-dr*.75);
  g.quadraticCurveTo(bx-pL*.58,ty-dr*.3,bx-pL,ty+dr*.22); g.quadraticCurveTo(bx-pL*.42,ty+dr*.06,bx-2,ty+dr*.13);
  g.quadraticCurveTo(bx+pR*.42,ty+dr*.05,bx+pR,ty+dr*.17); g.quadraticCurveTo(bx+pR*.45,ty-dr*.32,bx-1,ty-dr*.75);
  g.closePath(); g.fill();
 }
 return cv; }
/** Bake a gnarled bare winter birch sprite for clearing fringes and village corners. */
function vBakeBirch(v){
 const W=128,H=178,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
 const g=cv.getContext('2d'),rnd=villageRng(villageHash('vbirch'+v)),cx=64,by=161,bend=(v%2?-1:1)*(9+v*3);
 g.fillStyle='rgba(3,7,14,.38)'; g.beginPath(); g.ellipse(cx+8,by+3,27,9,0,0,6.283); g.fill();
 g.fillStyle='rgba(212,228,246,.58)'; g.beginPath(); g.ellipse(cx,by+1.5,14,4.8,0,0,6.283); g.fill();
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
 return cv; }
function vTreeCache(){
 if(_vTrees)return _vTrees;
 _vTrees={pines:[0,1,2,3,4,5].map(vBakePine),birch:[0,1,2].map(vBakeBirch)};
 return _vTrees; }
function vDrawTree(c,x,y,s,k){
 const T=vTreeCache(),bir=k>=6,sp=bir?T.birch[k%3]:T.pines[k%6],h=1.38*s,w=h*(sp.width/sp.height);
 c.drawImage(sp,x-w*.5,y-h*.9,w,h); }
/** Wrought-iron Bohemian street lantern on a snow-dusted stone plinth with scroll bracket and warm four-pane glass. */
function vLamp(c,x,y){
 c.fillStyle='rgba(196,216,238,.5)'; c.beginPath(); c.ellipse(x-.04,y+.01,.16,.065,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.46)'; c.beginPath(); c.ellipse(x+.07,y+.025,.23,.072,0,0,6.283); c.fill();
 const px=x-.055,pg=c.createLinearGradient(px-.09,y-.16,px+.09,y); pg.addColorStop(0,'#5d748f'); pg.addColorStop(1,'#202d3e');
 c.fillStyle=pg; c.strokeStyle='#060a12'; c.lineWidth=.02;
 c.beginPath(); c.roundRect(px-.085,y-.15,.17,.16,.03); c.fill(); c.stroke();
 c.fillStyle='rgba(224,238,252,.88)'; c.beginPath(); c.ellipse(px,y-.15,.088,.032,0,0,6.283); c.fill();
 c.strokeStyle='#101722'; c.lineWidth=.05; c.lineCap='round';
 c.beginPath(); c.moveTo(px,y-.15); c.lineTo(px,y-.75); c.stroke();
 c.lineWidth=.024; c.beginPath(); c.moveTo(px,y-.69); c.quadraticCurveTo(px,y-.83,x,y-.81); c.stroke();
 c.lineWidth=.016; c.beginPath(); c.moveTo(px,y-.58); c.quadraticCurveTo(x-.02,y-.67,x-.02,y-.77); c.stroke();
 vGlow(c,x,y-.71,.62,'255,196,104',.38);
 const lg=c.createRadialGradient(x,y-.7,0,x,y-.7,.12);
 lg.addColorStop(0,'#fff9dc'); lg.addColorStop(.55,'#ffba52'); lg.addColorStop(1,'#c6681a');
 c.fillStyle=lg; c.strokeStyle='#0a0f17'; c.lineWidth=.018;
 c.beginPath(); c.moveTo(x-.058,y-.62); c.lineTo(x-.076,y-.77); c.lineTo(x+.076,y-.77); c.lineTo(x+.058,y-.62);
 c.closePath(); c.fill(); c.stroke();
 c.beginPath(); c.moveTo(x,y-.62); c.lineTo(x,y-.77); c.stroke();
 c.fillStyle='#161e2b'; c.beginPath(); c.moveTo(x-.096,y-.77); c.lineTo(x,y-.87); c.lineTo(x+.096,y-.77); c.closePath();
 c.fill(); c.stroke();
 c.fillStyle='rgba(226,240,255,.9)'; c.beginPath(); c.moveTo(x-.082,y-.77); c.quadraticCurveTo(x-.02,y-.86,x+.03,y-.84);
 c.lineTo(x+.05,y-.77); c.closePath(); c.fill(); }
/** Snow-dusted winter shrub cluster tucked beside yard walls and props. */
function vShrub(c,x,y,r){
 c.fillStyle='rgba(3,7,14,.36)'; c.beginPath(); c.ellipse(x+.03,y+.03,r*1.15,r*.42,0,0,6.283); c.fill();
 for(const [ox,oy,cr] of [[-r*.48,0,r*.66],[r*.45,.01,r*.62],[0,-r*.24,r*.76]]){
  const bg=c.createRadialGradient(x+ox-cr*.25,y+oy-cr*.3,0,x+ox,y+oy,cr);
  bg.addColorStop(0,'#27465c'); bg.addColorStop(1,'#0a1726');
  c.fillStyle=bg; c.strokeStyle='rgba(5,9,16,.84)'; c.lineWidth=.016;
  c.beginPath(); c.arc(x+ox,y+oy,cr,0,6.283); c.fill(); c.stroke();
  c.fillStyle='rgba(224,239,254,.84)'; c.beginPath();
  c.ellipse(x+ox-cr*.06,y+oy-cr*.36,cr*.68,cr*.34,-.12,0,6.283); c.fill(); } }
/** Bohemian village 3/4 yard wall with snow drift & winter shrub: 0 = dry-stone, 1 = wrought-iron, 2 = split-rail. */
function vFence(c,x,y,kind){
 c.save(); c.translate(x,y); const k=(kind|0)%3;
 c.fillStyle='rgba(196,216,238,.42)'; c.beginPath(); c.ellipse(.5,.6,.45,.085,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.35)'; c.beginPath(); c.ellipse(.52,.61,.44,.062,0,0,6.283); c.fill();
 c.strokeStyle='#060a12'; c.lineJoin='round';
 if(k===0){
  c.lineWidth=.017;
  for(let r=0;r<2;r++)for(let u=.11;u<.83;){ const sw=.14+((u*17+r*7)%5)*.024,sy=.49-r*.082;
   const sg=c.createLinearGradient(0,sy,0,sy+.09); sg.addColorStop(0,'#5b738e'); sg.addColorStop(1,'#202d3f');
   c.fillStyle=sg; c.beginPath(); c.roundRect(u,sy,Math.min(sw,.87-u),.085,.022); c.fill(); c.stroke(); u+=sw+.012; }
  c.fillStyle='rgba(220,236,252,.86)'; c.beginPath(); c.moveTo(.1,.42);
  for(let u=.1;u<.86;u+=.18)c.quadraticCurveTo(u+.09,.365,Math.min(.88,u+.18),.42);
  c.lineTo(.88,.45); c.lineTo(.1,.45); c.closePath(); c.fill();
 } else if(k===1){
  c.strokeStyle='#111722'; c.lineWidth=.02;
  for(const ry of [.41,.54]){ c.beginPath(); c.moveTo(.12,ry); c.lineTo(.86,ry); c.stroke(); }
  c.lineWidth=.016;
  for(let i=1;i<6;i++){ const px=.12+i*.124; c.beginPath(); c.moveTo(px,.59); c.lineTo(px,.34); c.stroke();
   c.fillStyle='#182230'; c.beginPath(); c.moveTo(px,.29); c.lineTo(px-.02,.34); c.lineTo(px+.02,.34); c.closePath(); c.fill(); }
  for(const px of [.12,.86]){ c.fillStyle='#526982'; c.strokeStyle='#060a12'; c.lineWidth=.017;
   c.beginPath(); c.roundRect(px-.048,.36,.096,.24,.018); c.fill(); c.stroke();
   c.fillStyle='rgba(222,238,254,.88)'; c.beginPath(); c.ellipse(px,.36,.052,.022,0,0,6.283); c.fill(); }
 } else {
  c.lineWidth=.017;
  for(const ry of [.42,.52]){ c.fillStyle='#4a3422'; c.beginPath(); c.roundRect(.1,ry,.78,.042,.012); c.fill(); c.stroke();
   c.fillStyle='rgba(220,236,252,.72)'; c.fillRect(.12,ry-.01,.74,.016); }
  for(const px of [.13,.49,.85]){ c.fillStyle='#312216'; c.beginPath(); c.roundRect(px-.03,.35,.06,.25,.014); c.fill(); c.stroke();
   c.fillStyle='rgba(222,238,254,.85)'; c.beginPath(); c.ellipse(px,.35,.035,.017,0,0,6.283); c.fill(); }
 }
 vShrub(c,k%2?.89:.11,.55,.11);
 c.restore(); }
/** Centerpiece stone village well (4) or snow-dusted wooden handcart (5), in local prop coordinates. */
function vWellOrCart(c,k){
 if(k===4){
  const wg=c.createLinearGradient(-.22,-.14,.22,.08); wg.addColorStop(0,'#637c97'); wg.addColorStop(1,'#1e2b3d');
  c.fillStyle=wg; c.beginPath(); c.roundRect(-.21,-.12,.42,.19,.05); c.fill(); c.stroke();
  c.fillStyle='#0b121c'; c.beginPath(); c.ellipse(0,-.11,.17,.058,0,0,6.283); c.fill(); c.stroke();
  c.strokeStyle='#637c97'; c.lineWidth=.032; c.beginPath(); c.ellipse(0,-.11,.18,.062,0,0,6.283); c.stroke();
  c.strokeStyle='rgba(5,9,16,.85)'; c.lineWidth=.02;
  for(const px of [-.15,.15]){ c.fillStyle='#382516'; c.beginPath(); c.roundRect(px-.022,-.4,.044,.3,.01); c.fill(); c.stroke(); }
  c.strokeStyle='#2b1d12'; c.lineWidth=.024; c.beginPath(); c.moveTo(-.15,-.28); c.lineTo(.15,-.28); c.stroke();
  c.fillStyle='#4f3723'; c.strokeStyle='rgba(5,9,16,.85)'; c.lineWidth=.018;
  c.beginPath(); c.roundRect(-.04,-.24,.08,.09,.015); c.fill(); c.stroke();
  const rg=c.createLinearGradient(-.26,-.52,.26,-.34); rg.addColorStop(0,'#463325'); rg.addColorStop(1,'#1f1712');
  c.fillStyle=rg; c.beginPath(); c.moveTo(-.27,-.36); c.lineTo(0,-.55); c.lineTo(.27,-.36); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='rgba(226,240,255,.9)'; c.beginPath(); c.moveTo(-.25,-.37); c.lineTo(0,-.55); c.lineTo(.22,-.39);
  c.quadraticCurveTo(.04,-.42,-.25,-.37); c.closePath(); c.fill();
 } else {
  c.strokeStyle='#2c1d12'; c.lineWidth=.026; c.beginPath(); c.moveTo(.16,-.04); c.lineTo(.34,.04); c.stroke();
  const cg=c.createLinearGradient(-.22,-.2,.18,.04); cg.addColorStop(0,'#5d4028'); cg.addColorStop(1,'#281a10');
  c.fillStyle=cg; c.strokeStyle='rgba(5,9,16,.85)'; c.lineWidth=.02;
  c.beginPath(); c.moveTo(-.22,-.16); c.lineTo(.18,-.16); c.lineTo(.14,-.01); c.lineTo(-.18,-.01); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='#7c6b54'; c.beginPath(); c.ellipse(-.02,-.17,.15,.075,0,0,6.283); c.fill(); c.stroke();
  c.fillStyle='rgba(224,239,254,.86)'; c.beginPath(); c.ellipse(-.03,-.2,.13,.045,-.08,0,6.283); c.fill();
  c.fillStyle='#221710'; c.beginPath(); c.arc(-.03,.02,.105,0,6.283); c.stroke();
  c.lineWidth=.016; for(let a=0;a<4;a++){ const r=a*.785; c.beginPath();
   c.moveTo(-.03+Math.cos(r)*.1,.02+Math.sin(r)*.1); c.lineTo(-.03-Math.cos(r)*.1,.02-Math.sin(r)*.1); c.stroke(); }
 } }
/** Gothic village set-piece: 0 = rock & scrub, 1 = woodyard & chopping axe, 2 = barrels & crate, 3 = wayside shrine, 4 = well, 5 = cart. */
function vProp(c,x,y,s,kind){
 const sc=(s||.2)*3.1,k=(kind|0)%6; c.save(); c.translate(x,y); c.scale(sc,sc);
 c.fillStyle='rgba(196,216,238,.36)'; c.beginPath(); c.ellipse(0,.02,.38,.15,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.42)'; c.beginPath(); c.ellipse(.03,.035,.3,.11,0,0,6.283); c.fill();
 c.strokeStyle='rgba(5,9,16,.84)'; c.lineWidth=.02; c.lineJoin='round';
 if(k>=4){ vWellOrCart(c,k); c.restore(); return; }
 if(k===0){ vShrub(c,-.12,-.03,.09);
  for(const [ox,oy,w,h] of [[-.09,0,.17,.15],[.11,0,.16,.13],[0,.02,.15,.12]]){
   const bg=c.createLinearGradient(ox-w,oy-h,ox+w,oy+h); bg.addColorStop(0,'#5d7590'); bg.addColorStop(1,'#192536');
   c.fillStyle=bg; c.beginPath(); c.moveTo(ox-w,oy+.03); c.lineTo(ox-w*.7,oy-h*.8); c.lineTo(ox+w*.1,oy-h);
   c.lineTo(ox+w*.8,oy-h*.55); c.lineTo(ox+w,oy+.03); c.closePath(); c.fill(); c.stroke();
   c.fillStyle='rgba(222,238,254,.85)'; c.beginPath(); c.moveTo(ox-w*.68,oy-h*.78); c.lineTo(ox+w*.1,oy-h*1.02);
   c.lineTo(ox+w*.74,oy-h*.56); c.quadraticCurveTo(ox,oy-h*.45,ox-w*.68,oy-h*.78); c.closePath(); c.fill(); }
 } else if(k===1){
  for(const [lx,ly] of [[-.15,-.01],[-.02,-.01],[.11,-.01],[-.085,-.09],[.045,-.09],[-.02,-.16]]){
   c.fillStyle='#3b2717'; c.beginPath(); c.roundRect(lx-.09,ly-.045,.18,.082,.03); c.fill(); c.stroke();
   c.fillStyle='#ad7d4f'; c.beginPath(); c.arc(lx+.072,ly-.004,.038,0,6.283); c.fill(); c.stroke(); }
  c.fillStyle='rgba(224,239,254,.88)'; c.beginPath(); c.moveTo(-.2,-.11); c.quadraticCurveTo(-.02,-.25,.16,-.1);
  c.quadraticCurveTo(-.02,-.14,-.2,-.11); c.closePath(); c.fill();
  c.fillStyle='#4a321e'; c.beginPath(); c.roundRect(.14,-.08,.11,.11,.02); c.fill(); c.stroke();
  c.fillStyle='#c49563'; c.beginPath(); c.ellipse(.195,-.08,.055,.022,0,0,6.283); c.fill(); c.stroke();
  c.strokeStyle='#3a2616'; c.lineWidth=.022; c.beginPath(); c.moveTo(.19,-.09); c.lineTo(.27,-.22); c.stroke();
  c.fillStyle='#9aa8b8'; c.lineWidth=.015; c.beginPath(); c.moveTo(.17,-.12); c.lineTo(.22,-.15);
  c.lineTo(.2,-.08); c.closePath(); c.fill(); c.stroke();
 } else if(k===2){
  c.fillStyle='#4a3421'; c.beginPath(); c.roundRect(-.2,-.18,.18,.18,.02); c.fill(); c.stroke();
  c.fillStyle='rgba(224,239,254,.84)'; c.fillRect(-.19,-.19,.16,.035);
  for(const [bx,by,r] of [[.04,-.01,.095],[.17,.01,.086],[.1,-.11,.082]]){
   const og=c.createLinearGradient(bx-r,by-r,bx+r,by+r); og.addColorStop(0,'#6e4b2e'); og.addColorStop(1,'#26190f');
   c.fillStyle=og; c.beginPath(); c.roundRect(bx-r*.85,by-r*1.2,r*1.7,r*1.45,r*.35); c.fill(); c.stroke();
   c.fillStyle='rgba(222,238,254,.84)'; c.beginPath(); c.ellipse(bx,by-r*1.2,r*.72,r*.26,0,0,6.283); c.fill(); }
 } else {
  const mg=c.createLinearGradient(-.09,-.38,.1,.04); mg.addColorStop(0,'#6a829e'); mg.addColorStop(1,'#1e2c3e');
  c.fillStyle=mg; c.beginPath(); c.roundRect(-.08,-.3,.16,.33,.02); c.fill(); c.stroke();
  c.fillStyle='#101824'; c.beginPath(); c.roundRect(-.042,-.25,.084,.11,.03); c.fill();
  c.fillStyle='#ffbe5c'; c.beginPath(); c.arc(0,-.19,.024,0,6.283); c.fill();
  c.fillStyle='#34465c'; c.beginPath(); c.moveTo(-.12,-.29); c.lineTo(0,-.4); c.lineTo(.12,-.29); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='rgba(226,240,255,.9)'; c.beginPath(); c.moveTo(-.11,-.3); c.lineTo(0,-.4); c.lineTo(.1,-.31); c.closePath(); c.fill();
 }
 c.restore(); }

/** Lit windows per painted house, found in the art: x,y (% of the picture) and size (% of its width). Lets them glow. */
function vWinTable(){ return VWIN; }
const VWIN={
 coach:{ar:1.892,w:''}, graveyard:{ar:1.774,w:''}, // no lit windows to speak of (listed so `npm run check` knows they were looked at)
 board:{ar:1.062,w:''},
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
 mine:{ar:0.868,w:'17.7,81.8,2.2 22.7,84.2,2.6 27.5,85.0,4.2 42.7,84.3,3.8 44.8,90.4,2.6 79.4,78.9,5'},
 manor:{ar:0.886,w:'29.5,39.8,2.44 22.2,53.3,1.71 79,58.2,1.82 23.4,62.9,1.59 71.6,63,2.18'+
  ' 35.8,67.1,2.45 35.9,78.9,2.13 80.1,81,1.66 78.9,82.2,1.57 69.2,82.9,1.8'},
};
/** Candle-lit window glows laid over a house picture (positions in % of the picture, so they follow any size). */
function villageWindowsHTML(id,loc){ const o=vWinTable()[id]; if(!o||!o.w)return '';
 const items=o.w.split(' ').filter(Boolean).map((t,i)=>{ const [x,y,r]=t.split(',').map(Number);
  const anim=`animation-duration:${(6+(i*1.31)%4).toFixed(1)}s;animation-delay:-${((i*1.37)%8).toFixed(1)}s`;
  return `<i style="left:${x}%;top:${y}%;width:max(${(r*5.4).toFixed(1)}%,12px);${anim}"></i>`; }).join('');
 return `<span class="vwins${loc?' vwins-loc':''}" style="aspect-ratio:${o.ar}">${items}</span>`; }
