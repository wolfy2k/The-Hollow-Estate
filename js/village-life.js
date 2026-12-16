/* The Hollow Estate — Map village life: slow mist and haze drifting over the road and the forest, and villagers (folk of
   several kinds, the odd child or dog in tow) walking between the houses.
   Purely cosmetic (no game state, no game RNG). Layers sit above the baked terrain and below houses, HUD and labels.
   Classic script (not a module): shares the global scope; loaded after village-art.js. */
'use strict';
/** Who walks the village lanes. sz: figure scale (1 = adult), sp: pace in cells/s, w: how often (weight), f: may bring a follower. */
const VWALK_KINDS=[
 {k:'traveller',sz:1,sp:.5,w:3,f:1},{k:'wife',sz:.94,sp:.44,w:3,f:1},{k:'child',sz:.66,sp:.62,w:2},
 {k:'elder',sz:.9,sp:.3,w:2},{k:'monk',sz:1,sp:.36,w:1},{k:'woodman',sz:1.04,sp:.42,w:2,f:1},{k:'watch',sz:1.06,sp:.46,w:1}];
const VWALK_CLOAKS=['#2b3a52','#3a2f3f','#33443a','#4a3b2e','#4b2e2e','#3d4450'];
const VWK_INK='stroke="#05080e" stroke-width="1.4"';
/** Shared parts of a villager (side view, faces right, feet at y 51 of a 34x54 box). */
const vwkHead=(c,x=15,y=11)=>`<circle cx="${x}" cy="${y}" r="6.6" fill="${c}" ${VWK_INK}/>`
 +`<ellipse cx="${x+2.5}" cy="${y+.5}" rx="3" ry="3.4" fill="#0c121c"/>`;
const vwkFeet='<rect x="8" y="45" width="5" height="6" rx="1.5" fill="#05080e"/>'
 +'<rect x="17" y="45" width="5" height="6" rx="1.5" fill="#05080e"/>';
const vwkCloak=c=>`<path d="M15 15C8 17 5 30 4 46h22C25 30 22 17 15 15Z" fill="${c}" ${VWK_INK}/>`;
const vwkLamp=(x,y)=>`<path d="M${x-7} ${y-7}l5 4" stroke="#05080e" stroke-width="1.6"/>`
 +`<circle cx="${x}" cy="${y}" r="8" fill="rgba(255,190,100,.28)"/>`
 +`<rect x="${x-2.6}" y="${y-3.4}" width="5.2" height="7" rx="1.4" fill="#ffb347" stroke="#05080e" stroke-width="1.1"/>`;
/** The art of each kind; `c` is the cloak colour, `v` a small variant number. */
const VWALK_ART={
 traveller:(c,v)=>(v%3===1?'<rect x="1" y="20" width="9" height="13" rx="3" fill="#5b4a38" stroke="#05080e" stroke-width="1.2"/>':'')
  +vwkCloak(c)+vwkHead(c)+(v%2===0?vwkLamp(28,35):''),
 wife:(c,v)=>`<path d="M15 16C9 18 6 32 3 47h24C24 32 21 18 15 16Z" fill="${c}" ${VWK_INK}/>`
  +`<path d="M8 20Q15 27 22 20L21 26Q15 31 9 26Z" fill="${['#8a6f55','#6f7f92','#8d5a4f'][v%3]}" stroke="#05080e" stroke-width="1.1"/>`
  +vwkHead(['#a89a84','#7d6a73','#8f8270'][v%3])
  +(v%2?vwkLamp(28,33):'<path d="M21 29q4-7 8 0" fill="none" stroke="#3b2a1a" stroke-width="1.4"/>'
   +'<rect x="20" y="29" width="11" height="7" rx="2.2" fill="#7a5a36" stroke="#05080e" stroke-width="1.1"/>'),
 child:(c,v)=>vwkCloak(c)+`<path d="M9 17h12l-1 3.4H10ZM10 18.5l-6 5 2.6 1.2Z" fill="${['#a8423a','#c08a32','#3f6f8a'][v%3]}"`
  +' stroke="#05080e" stroke-width="1"/>'+vwkHead(c),
 elder:c=>'<path d="M24 27L29 51" stroke="#3b2a1a" stroke-width="2.2" stroke-linecap="round"/>'
  +`<path d="M18 17C10 18 6 31 5 46h20C24 33 23 22 18 17Z" fill="${c}" ${VWK_INK}/>`+vwkHead('#9a9aa0',19,14)
  +'<path d="M21 26l4 2" stroke="#05080e" stroke-width="1.6"/>',
 monk:(c,v)=>`<path d="M15 14C8 17 5 31 3 49h24C25 31 22 17 15 14Z" fill="#3e2f24" ${VWK_INK}/>`
  +'<path d="M6 31h18" stroke="#b49a62" stroke-width="1.6"/><path d="M10 31l-2 9" stroke="#b49a62" stroke-width="1.2"/>'
  +'<path d="M9 8L14.5 1.5L21 9Z" fill="#3e2f24" stroke="#05080e" stroke-width="1.2"/>'+vwkHead('#3e2f24')
  +(v%2?'<circle cx="26" cy="28" r="6" fill="rgba(255,200,120,.3)"/>'
   +'<rect x="25" y="25" width="2.4" height="6" fill="#efe2c4"/>'
   +'<ellipse cx="26.2" cy="23.8" rx="1.1" ry="1.8" fill="#ffc25e"/>':''),
 woodman:(c,v)=>vwkCloak(c)+vwkHead(c)+'<path d="M8.4 9.5Q15 2 21.6 9.5Z" fill="#6b5640" stroke="#05080e" stroke-width="1.1"/>'
  +(v%2?'<g transform="rotate(-14 15 16)">'
   +'<rect x="1" y="13" width="27" height="4.4" rx="2.2" fill="#6b4a2c" stroke="#05080e" stroke-width="1.1"/>'
   +'<rect x="3" y="17" width="24" height="4.4" rx="2.2" fill="#7d5834" stroke="#05080e" stroke-width="1.1"/></g>'
   :'<path d="M22 22L29 40" stroke="#3b2a1a" stroke-width="2"/>'
   +'<path d="M27 37l5-1 0 6-4 0Z" fill="#9aa4b0" stroke="#05080e" stroke-width="1"/>'),
 watch:c=>'<path d="M25 5V50" stroke="#3a2c1c" stroke-width="1.9"/>'
  +'<path d="M25 0l2.6 6h-5.2Z" fill="#b9c3cf" stroke="#05080e" stroke-width="1"/>'
  +vwkCloak(c)+'<path d="M9 22h12v9H9Z" fill="#59626e" stroke="#05080e" stroke-width="1.1"/>'+vwkHead(c)
  +'<path d="M7.6 8.6h14.8l-2 -3.6h-10.8Z" fill="#1d2430" stroke="#05080e" stroke-width="1"/>',
 dog:(c,v)=>{ const f=['#6b5640','#3a3530','#a39c90'][v%3];
  return `<path d="M5 37q-4-6 0-9" fill="none" stroke="${f}" stroke-width="2.4" stroke-linecap="round"/>`
  +`<ellipse cx="15" cy="40" rx="11" ry="5.4" fill="${f}" ${VWK_INK}/><path d="M23 38l3-8h6l1 5-5 4Z" fill="${f}" ${VWK_INK}/>`
  +'<path d="M26 31l1-3 2 3Z" fill="#05080e"/>'
  +'<rect x="7" y="43" width="3" height="8" rx="1.2" fill="#05080e"/>'
  +'<rect x="20" y="43" width="3" height="8" rx="1.2" fill="#05080e"/>'; }};
/** Mist along the road and in the forest, haze at the far end of the world.
 *  Blob i depends only on i, so the world growing never moves them. */
function villageMistHTML(geo){
 const cs=geo.cs,L=geo.portrait?geo.HC:geo.WC,out=[];
 for(let i=0;VE+.2+i*2.6<L-.4;i++){ const r=villageRng(villageHash('mist'+i)),lane=i%3,u=VE+.2+i*2.6+r()*1.2;
  const v=lane===0?VMID+vRoadWave(u)+(r()-.5)*.8:lane===1?1+r()*3:VMID+2.2+r()*3,len=3.6+r()*2.4,th=(lane?1.8:1.1)+r()*.7;
  const a=(.1+.28*clamp((u-VE)/(L-VE),0,1))*(lane?.9:1),m=(1.1+r()*1.2)*cs,[x,y]=vPt(geo,u,v),[w,h]=geo.portrait?[th,len]:[len,th];
  out.push(`<i class="vmist" style="left:${(x*cs).toFixed(0)}px;top:${(y*cs).toFixed(0)}px;width:${(w*cs).toFixed(0)}px;`
   +`height:${(h*cs).toFixed(0)}px;--a:${a.toFixed(2)};--mx:${geo.portrait?0:m.toFixed(0)}px;--my:${geo.portrait?m.toFixed(0):0}px;`
   +`animation-duration:${(28+r()*22).toFixed(0)}s;animation-delay:-${(r()*40).toFixed(0)}s"></i>`); }
 const hz=geo.portrait?`left:0;width:100%;top:${(L-6)*cs}px;height:${6*cs}px`:`top:0;height:100%;left:${(L-6)*cs}px;width:${6*cs}px`;
 return out.join('')+`<i class="vhaze" style="${hz}"></i>`; }

/** One villager as SVG markup. Feet (not drawn for the dog, which has its own legs) under every kind. */
function villageWalkerSVG(kind,c,v){
 return `<svg viewBox="0 0 34 54" aria-hidden="true">${VWALK_ART[kind](c,v)}${kind==='dog'?'':vwkFeet}</svg>`; }

/** Cumulative arc length along a polyline (cells). */
function villageArc(pts){ const a=[0];
 for(let i=1;i<pts.length;i++)a.push(a[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 return a; }
/** A route between the doors of two different houses along the drawn footpaths (the lane tree), in world cells.
 *  Null if there is none long enough. */
function villageLaneRoute(P){
 const ch=P&&P.chains; if(!ch||ch.length<2)return null;
 for(let t=0;t<5;t++){ const a=FRI(0,ch.length-1); let b=FRI(0,ch.length-2); if(b>=a)b++;
  const A=ch[a],B=ch[b],inB=new Set(B.slice(1)),i=A.findIndex((k,n)=>n>0&&inB.has(k));
  const keys=i>=0?[...A.slice(0,i+1),...B.slice(0,B.indexOf(A[i])).reverse()]:[...A,...B.slice().reverse()];
  const pts=vSmoothLine(keys.map(k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; }));
  if(villageArc(pts).pop()>=3)return pts; }
 return null; }
/** Keyframes that walk a route at `speed` cells/s: position, depth (houses in front hide the walker), fade at both doors, facing. */
function villageWalkFrames(geo,pts,speed){
 const cs=geo.cs,arc=villageArc(pts),L=arc[arc.length-1],n=Math.max(6,Math.round(L/.25)),frames=[],flips=[];
 let seg=1,face=1,lastX=pts[0][0];
 for(let i=0;i<=n;i++){ const d=L*i/n; while(seg<arc.length-1&&arc[seg]<d)seg++;
  const k=(d-arc[seg-1])/Math.max(1e-6,arc[seg]-arc[seg-1]),[a,b]=[pts[seg-1],pts[seg]],x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;
  frames.push({transform:`translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px)`,offset:i/n,opacity:i===0||i===n?0:1,
   zIndex:String(10+Math.max(0,Math.floor(y-VMARGIN-1.5)))});
  if(Math.abs(x-lastX)>.12){ const f=x>lastX?1:-1; if(f!==face){ flips.push([i/n,face],[i/n,f]); face=f; } lastX=x; } }
 return {frames,dur:L/speed*1000,flips,face0:pts[1][0]>=pts[0][0]?1:-1}; }

/** Weighted pick of a walker kind (cosmetic RNG). */
function villagePickWalker(){ const tot=VWALK_KINDS.reduce((a,k)=>a+k.w,0); let r=FR(0,tot);
 for(const k of VWALK_KINDS){ if((r-=k.w)<0)return k; } return VWALK_KINDS[0]; }
/** Put one figure on a route, starting `delay` ms late. o = {kind, sz, sp} for a villager, or {hero, sz, sp} for one of your heroes
 *  (class art, tap = hero page; while out it is in _vHeroOut so the same hero never walks twice at once). */
function villageWalkOne(w,geo,pts,o,delay,gen){
 const {frames,dur,flips,face0}=villageWalkFrames(geo,pts,o.sp),c=VWALK_CLOAKS[FRI(0,VWALK_CLOAKS.length-1)],h=o.hero;
 const art=h?villageHeroSVG(h.cls):villageWalkerSVG(o.kind,c,FRI(0,5));
 w.insertAdjacentHTML('beforeend',`<i class="vwk${h?' vhero':''}" style="--wk:${o.sz};--bob:${(.33/o.sp).toFixed(2)}s"`
  +(h?` data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}"`:'')
  +`><i class="vwk-flip"><i class="vwk-fig">${art}</i></i></i>`);
 const el=w.lastElementChild; _vWalkN++; if(h)_vHeroOut.add(h.id);
 const last=flips.length?flips[flips.length-1][1]:face0;
 el.firstElementChild.animate([{transform:`scaleX(${face0})`,offset:0},...flips.map(([o,f])=>({transform:`scaleX(${f})`,offset:o})),
  {transform:`scaleX(${last})`,offset:1}],{duration:dur,delay});
 el.animate(frames,{duration:dur,delay,easing:'linear'}).onfinish=()=>{ el.remove(); if(h)_vHeroOut.delete(h.id);
  if(gen===_vWalkGen)_vWalkN--; }; }
/** Send one walker from one house door to another along the footpaths: often one of your own heroes, otherwise a villager,
 *  who now and then has a child or a dog tagging along behind. */
function villageSpawnWalker(geo,gen){
 const w=$('#vworld'),pts=villageLaneRoute(_vTer&&_vTer.paths);
 if(!w||UI.vBuild||_vWalkN>=VWALK_MAX||!pts)return;
 const hero=FR(0,1)<.4?villagePickHeroWalker():null;
 if(hero){ villageWalkOne(w,geo,pts,{hero,sz:1.02,sp:.48},0,gen); return; }
 const k=villagePickWalker(); villageWalkOne(w,geo,pts,{kind:k.k,sz:k.sz,sp:k.sp},0,gen);
 if(k.f&&FR(0,1)<.3){ const dog=FR(0,1)<.5;
  villageWalkOne(w,geo,pts,{kind:dog?'dog':'child',sz:dog?.62:.66,sp:k.sp},1.1/k.sp*1000*FR(.5,.8),gen); } }

const VWALK_MAX=5;
let _vWalkT=0,_vWalkN=0,_vWalkGen=0;
/** (Re)start the villager schedule for the village that was just drawn: two set out soon, then one every 6-14 s (at most VWALK_MAX). */
function villageWalkers(geo){
 clearTimeout(_vWalkT); const gen=++_vWalkGen; _vWalkN=0; _vHeroOut.clear();
 if(reducedMotion()||document.body.classList.contains('reduce-motion'))return;
 const tick=()=>{ if(gen!==_vWalkGen||!$('#vworld'))return; villageSpawnWalker(geo,gen);
  _vWalkT=setTimeout(tick,FR(6000,14000)); }; // check-ok: real-time ambience, not game flow
 _vWalkT=setTimeout(()=>{ if(gen===_vWalkGen&&$('#vworld'))villageSpawnWalker(geo,gen);
  _vWalkT=setTimeout(tick,FR(1500,3000)); },FR(600,1500)); } // check-ok: real-time ambience, not game flow
