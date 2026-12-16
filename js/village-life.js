/* The Hollow Estate — Map village life: slow mist and haze drifting over the road and the forest, and the odd traveller on the road.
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

/** Where a traveller walks: the road centre line from the gate to just before camp k (out and back, a little apart), in px.
 *  k=0 (no camp reached yet): a short stroll out of the gate and back. */
function villageWalkFrames(geo,k,speed,linger){
 const cs=geo.cs,u0=geo.portrait?VE+.85:VE+.55,u1=k>0?vCampU(k)-.8:u0+1.8,n=Math.max(4,Math.round((u1-u0)/.3)),side=FR(-.1,.12);
 const pt=(u,s)=>{ const [x,y]=vPt(geo,u,VMID+vRoadWave(u)+s); return `translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px)`; };
 const leg=(t0,t1,a,b,s)=>Array.from({length:n+1},(_,i)=>({transform:pt(a+(b-a)*i/n,s),offset:t0+(t1-t0)*i/n,opacity:1}));
 const tw=(u1-u0)/speed,dur=2*tw+linger,a=tw/dur,b=(tw+linger)/dur;
 const frames=[...leg(0,a,u0,u1,side),...leg(b,1,u1,u0,side-.2)];
 frames[0].opacity=0; frames[1].opacity=1; frames[frames.length-1].opacity=0;
 return {frames,dur:dur*1000,turn:a}; }

/** Send one traveller out along the road to a reached camp and back. */
function villageSpawnWalker(geo,gen){
 const w=$('#vworld'),top=Math.min(geo.best,geo.K);
 if(!w||UI.vBuild||_vWalkN>=2)return;
 const {frames,dur,turn}=villageWalkFrames(geo,top<1?0:FRI(1,top),.55,FR(3,6)),v=FRI(0,5);
 w.insertAdjacentHTML('beforeend',`<i class="vwk"><i class="vwk-flip"><i class="vwk-fig">${villageWalkerSVG(v)}</i></i></i>`);
 const el=w.lastElementChild; _vWalkN++;
 if(!geo.portrait)el.firstElementChild.animate([{transform:'scaleX(1)',offset:0},{transform:'scaleX(1)',offset:turn},
  {transform:'scaleX(-1)',offset:turn},{transform:'scaleX(-1)',offset:1}],{duration:dur});
 el.animate(frames,{duration:dur,easing:'linear'}).onfinish=()=>{ el.remove(); if(gen===_vWalkGen)_vWalkN--; }; }

let _vWalkT=0,_vWalkN=0,_vWalkGen=0;
/** (Re)start the traveller schedule for the village that was just drawn: the first one soon, then one every half minute or so. */
function villageWalkers(geo){
 clearTimeout(_vWalkT); const gen=++_vWalkGen; _vWalkN=0;
 if(reducedMotion()||document.body.classList.contains('reduce-motion'))return;
 const tick=()=>{ if(gen!==_vWalkGen||!$('#vworld'))return; villageSpawnWalker(geo,gen);
  _vWalkT=setTimeout(tick,FR(22000,45000)); }; // check-ok: real-time ambience, not game flow
 _vWalkT=setTimeout(tick,FR(2000,4000)); } // check-ok: real-time ambience, not game flow
