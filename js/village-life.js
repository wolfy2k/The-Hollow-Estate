/* The Hollow Estate — Map village life: slow mist and haze drifting over the road and the forest, and the odd villager
   walking between the houses.
   Purely cosmetic (no game state, no game RNG). Layers sit above the baked terrain and below houses, HUD and labels.
   Classic script (not a module): shares the global scope; loaded after village-art.js. */
'use strict';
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

/** Little cloaked traveller (side view, faces right). `v` picks cloak colour, lantern and bundle. */
function villageWalkerSVG(v){
 const cloak=['#2b3a52','#3a2f3f','#33443a','#4a3b2e'][v%4],lamp=v%2===0,pack=v%3===1;
 const ink='stroke="#05080e" stroke-width="1.4"';
 return `<svg viewBox="0 0 34 54" aria-hidden="true"><path d="M15 15C8 17 5 30 4 46h22C25 30 22 17 15 15Z" fill="${cloak}" ${ink}/>`
  +`<circle cx="15" cy="11" r="6.6" fill="${cloak}" ${ink}/><ellipse cx="17.5" cy="11.5" rx="3" ry="3.4" fill="#0c121c"/>`
  +(pack?'<rect x="1" y="20" width="9" height="13" rx="3" fill="#5b4a38" stroke="#05080e" stroke-width="1.2"/>':'')
  +(lamp?'<path d="M21 28l5 4" stroke="#05080e" stroke-width="1.6"/><circle cx="28" cy="35" r="8" fill="rgba(255,190,100,.28)"/>'
   +'<rect x="25.4" y="31.6" width="5.2" height="7" rx="1.4" fill="#ffb347" stroke="#05080e" stroke-width="1.1"/>':'')
  +'<rect x="8" y="45" width="5" height="6" rx="1.5" fill="#05080e"/>'
  +'<rect x="17" y="45" width="5" height="6" rx="1.5" fill="#05080e"/></svg>'; }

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

/** Send one villager from one house door to another along the footpaths. */
function villageSpawnWalker(geo,gen){
 const w=$('#vworld'),pts=villageLaneRoute(_vTer&&_vTer.paths);
 if(!w||UI.vBuild||_vWalkN>=2||!pts)return;
 const {frames,dur,flips,face0}=villageWalkFrames(geo,pts,.5),v=FRI(0,5);
 w.insertAdjacentHTML('beforeend',`<i class="vwk"><i class="vwk-flip"><i class="vwk-fig">${villageWalkerSVG(v)}</i></i></i>`);
 const el=w.lastElementChild; _vWalkN++;
 const last=flips.length?flips[flips.length-1][1]:face0;
 el.firstElementChild.animate([{transform:`scaleX(${face0})`,offset:0},...flips.map(([o,f])=>({transform:`scaleX(${f})`,offset:o})),
  {transform:`scaleX(${last})`,offset:1}],{duration:dur});
 el.animate(frames,{duration:dur,easing:'linear'}).onfinish=()=>{ el.remove(); if(gen===_vWalkGen)_vWalkN--; }; }

let _vWalkT=0,_vWalkN=0,_vWalkGen=0;
/** (Re)start the villager schedule for the village that was just drawn: the first one soon, then one every half minute or so. */
function villageWalkers(geo){
 clearTimeout(_vWalkT); const gen=++_vWalkGen; _vWalkN=0;
 if(reducedMotion()||document.body.classList.contains('reduce-motion'))return;
 const tick=()=>{ if(gen!==_vWalkGen||!$('#vworld'))return; villageSpawnWalker(geo,gen);
  _vWalkT=setTimeout(tick,FR(22000,45000)); }; // check-ok: real-time ambience, not game flow
 _vWalkT=setTimeout(tick,FR(2000,4000)); } // check-ok: real-time ambience, not game flow
