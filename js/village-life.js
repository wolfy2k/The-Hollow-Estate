/* The Hollow Estate — Map village life: drifting mist, gentle nocturnal snowfall, and villagers & heroes (with the odd
   child or hound in tow, and warm lantern pools on the snow) strolling between doorways and the Road Gate.
   Purely cosmetic (no game state, no game RNG). Layers sit above the baked terrain and below HUD.
   Classic script (not a module): shares the global scope; loaded after village-art.js. */
'use strict';
/** Who walks the village lanes. sz: figure scale (1 = adult), sp: pace in cells/s, w: weight, f: may bring a follower. */
const VWALK_KINDS=[
 {k:'traveller',sz:1,sp:.48,w:3,f:1},{k:'wife',sz:.95,sp:.43,w:3,f:1},{k:'child',sz:.68,sp:.62,w:2},
 {k:'elder',sz:.92,sp:.31,w:2},{k:'monk',sz:1,sp:.36,w:2},{k:'woodman',sz:1.04,sp:.42,w:2,f:1},{k:'watch',sz:1.05,sp:.45,w:2}];
const VWALK_CLOAKS=['#2a4d5c','#2c3c58','#682c32','#543e2c','#3c4858','#384d3a','#4c3952'];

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

/** Gentle drifting nocturnal snowflakes across the map viewport (deterministic, hidden in reduced-motion). */
function villageSnowHTML(){
 const r=villageRng(villageHash('vsnowflakes')),out=[];
 for(let i=0;i<26;i++){ const x=(r()*100).toFixed(1),sz=(2.2+r()*3.4).toFixed(1),dur=(9+r()*9).toFixed(1);
  const del=-(r()*18).toFixed(1),dx=((r()-.32)*90).toFixed(0),op=(.24+r()*.42).toFixed(2);
  out.push(`<i style="left:${x}%;width:${sz}px;height:${sz}px;--sx:${dx}px;--so:${op};`
   +`animation-duration:${dur}s;animation-delay:${del}s"></i>`); }
 return `<div class="vsnow" aria-hidden="true">${out.join('')}</div>`; }

/** Cumulative arc length along a polyline (cells). */
function villageArc(pts){ const a=[0];
 for(let i=1;i<pts.length;i++)a.push(a[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 return a; }

/** A route between two house doorways (or a doorway and the Road Gate threshold) along the drawn footpaths, in world cells. */
function villageLaneRoute(P){
 const ch=P&&P.chains; if(!ch||!ch.length)return null;
 const pt=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 for(let t=0;t<6;t++){
  if(ch.length<2||FR(0,1)<.22){ const c=ch[FRI(0,ch.length-1)],keys=FR(0,1)<.5?c:[...c].reverse();
   const pts=vSmoothLine(keys.map(pt)); if(villageArc(pts).pop()>=2.6)return pts; continue; }
  const a=FRI(0,ch.length-1); let b=FRI(0,ch.length-2); if(b>=a)b++;
  const A=ch[a],B=ch[b],inB=new Set(B.slice(1)),i=A.findIndex((k,n)=>n>0&&inB.has(k));
  const keys=i>=0?[...A.slice(0,i+1),...B.slice(0,B.indexOf(A[i])).reverse()]:[...A,...B.slice().reverse()];
  const pts=vSmoothLine(keys.map(pt));
  if(villageArc(pts).pop()>=2.8)return pts; }
 return null; }

/** Keyframes that walk a route at `speed` cells/s: position, depth (nearer houses occlude), smooth door fade, facing. */
function villageWalkFrames(geo,pts,speed,fade){
 const cs=geo.cs,arc=villageArc(pts),L=arc[arc.length-1],n=Math.max(8,Math.round(L/.22)),frames=[],flips=[];
 let seg=1,face=1,lastX=pts[0][0];
 for(let i=0;i<=n;i++){ const d=L*i/n; while(seg<arc.length-1&&arc[seg]<d)seg++;
  const k=(d-arc[seg-1])/Math.max(1e-6,arc[seg]-arc[seg-1]),[a,b]=[pts[seg-1],pts[seg]];
  const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,op=clamp(Math.min(fade&&fade[0]?1e9:d,fade&&fade[1]?1e9:L-d)/.36,0,1);
  frames.push({transform:`translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px)`,offset:i/n,opacity:+op.toFixed(2),
   zIndex:String(10+Math.max(0,Math.floor(y-VMARGIN-1.45)))});
  if(Math.abs(x-lastX)>.1){ const f=x>lastX?1:-1; if(f!==face){ flips.push([i/n,face],[i/n,f]); face=f; } lastX=x; } }
 return {frames,dur:L/speed*1000,flips,face0:pts[1][0]>=pts[0][0]?1:-1}; }

/** Weighted pick of a walker kind (cosmetic RNG). */
function villagePickWalker(){ const tot=VWALK_KINDS.reduce((a,k)=>a+k.w,0); let r=FR(0,tot);
 for(const k of VWALK_KINDS){ if((r-=k.w)<0)return k; } return VWALK_KINDS[0]; }

/** Put one figure on a route (`delay` < 0 starts mid-stride; `delay` > 0 trails behind as a follower). */
function villageWalkOne(w,geo,pts,o,delay,gen){
 const {frames,dur,flips,face0}=villageWalkFrames(geo,pts,o.sp,o.fade),c=VWALK_CLOAKS[FRI(0,VWALK_CLOAKS.length-1)],h=o.hero;
 const v=FRI(0,5),art=h?villageHeroSVG(h.cls):villageWalkerSVG(o.kind,c,v);
 const gl=h?villageHeroLight(h.cls):villageWalkerLight(o.kind,v),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'';
 const d=delay<0?Math.max(-dur*.82,delay):delay;
 w.insertAdjacentHTML('beforeend',`<i class="vwk${h?' vhero':''}" style="--wk:${o.sz};--bob:${(.32/o.sp).toFixed(2)}s"`
  +(h?` data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}"`:'')
  +`>${glow}<i class="vwk-flip"><i class="vwk-fig">${art}</i></i></i>`);
 const el=w.lastElementChild; _vWalkN++; if(h)_vHeroOut.add(h.id);
 const last=flips.length?flips[flips.length-1][1]:face0;
 el.querySelector('.vwk-flip').animate([{transform:`scaleX(${face0})`,offset:0},
  ...flips.map(([o2,f])=>({transform:`scaleX(${f})`,offset:o2})),{transform:`scaleX(${last})`,offset:1}],{duration:dur,delay:d});
 el.animate(frames,{duration:dur,delay:d,easing:'linear',fill:o.stay?'forwards':'none'}).onfinish=()=>{
  if(!o.stay)el.remove(); if(o.done)o.done(el); if(h&&!o.stay)_vHeroOut.delete(h.id);
  if(gen===_vWalkGen)_vWalkN--; };
 return dur; }

/** Spawn one walker (hero or villager, sometimes with a child or dog following); `mid` places them already mid-walk. */
function villageSpawnWalker(geo,gen,mid){
 const w=$('#vworld'),pts=villageLaneRoute(_vTer&&_vTer.paths);
 if(!w||UI.vBuild||_vWalkN>=VWALK_MAX||!pts)return;
 const frac=mid?-FR(.16,.74):0,hero=FR(0,1)<.4?villagePickHeroWalker():null;
 if(hero){ const arc=villageArc(pts).pop(),d0=frac*(arc/.48*1000);
  villageWalkOne(w,geo,pts,{hero,sz:1.03,sp:.48},d0,gen); return; }
 const k=villagePickWalker(),arc=villageArc(pts).pop(),d0=frac*(arc/k.sp*1000);
 villageWalkOne(w,geo,pts,{kind:k.k,sz:k.sz,sp:k.sp},d0,gen);
 if(k.f&&FR(0,1)<.34&&_vWalkN<VWALK_MAX){ const dog=FR(0,1)<.52;
  villageWalkOne(w,geo,pts,{kind:dog?'dog':'child',sz:dog?.68:.68,sp:k.sp},d0+1.05/k.sp*1000*FR(.52,.78),gen); } }

const VWALK_MAX=8;
let _vWalkT=0,_vWalkN=0,_vWalkGen=0;
/** Populate the village immediately with 4 mid-stroll walkers, then send a new walker out every 3.8-8.2 s (up to VWALK_MAX). */
function villageWalkers(geo){
 clearTimeout(_vWalkT); const gen=++_vWalkGen; _vWalkN=0; _vHeroOut.clear();
 const ch=_vTer&&_vTer.paths&&_vTer.paths.chains;
 if(!ch||!ch.length){ villageGateHeroes(geo,gen); return; }
 const left=villageDepart(geo,gen,ch); // villagers wait until the heroes have gone, then a few seconds more
 if(reducedMotion()||document.body.classList.contains('reduce-motion')||UI.vBuild)return;
 const tick=()=>{ if(gen!==_vWalkGen||!$('#vworld'))return; villageSpawnWalker(geo,gen,false);
  _vWalkT=setTimeout(tick,FR(3800,8200)); }; // check-ok: real-time ambience, not game flow
 const begin=mid=>{ if(gen!==_vWalkGen)return; if(mid)for(let i=0;i<4;i++)villageSpawnWalker(geo,gen,true);
  _vWalkT=setTimeout(tick,FR(2200,4500)); }; // check-ok: real-time ambience, not game flow
 if(left)_vAfterLeft=()=>{ _vWalkT=setTimeout(()=>begin(false),3000); }; // check-ok: real-time ambience, not game flow
 else begin(true); }


/* --- Empty village: the heroes arrive out of the forest, walk to the Road Gate and lean there until a house is raised --- */
/** Hero ids already standing at the gate (kept between renders so they do not arrive again). */
const _vAtGate=new Set();
let _vAfterLeft=null;
/** Where hero i leans at the gate (village side, world cells) and from which forest spot it comes. */
function villageGatePost(geo,i){ const u=VE-.5-(i%2)*.22,v=VMID+((i%4)-1.5)*.64;
 return {to:vPt(geo,u,v),from:vPt(geo,VE-6.4-i*.45-(i%2)*.3,VMARGIN+.5+(i%2)*.4),mid:vPt(geo,u-2.4-i*.3,VMID-1.6+i*.35)}; }
function villageGateEl(w,geo,h,i,pos,face,opacity){
 const gl=villageHeroLight(h.cls),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'',cs=geo.cs;
 w.insertAdjacentHTML('beforeend',`<i class="vwk vhero${opacity?' vidle':''}" data-act="villageHero" data-a1="${h.id}"`
  +` title="${esc(h.name)}, ${CLASSES[h.cls].name}" style="--wk:1.03;--bob:.67s;opacity:${opacity};`
  +`transform:translate(${(pos[0]*cs).toFixed(1)}px,${(pos[1]*cs).toFixed(1)}px);z-index:${12+Math.floor(pos[1]-VMARGIN)};`
  +`animation-delay:-${(i*1.3).toFixed(1)}s">`
  +`${glow}<i class="vwk-flip" style="transform:scaleX(${face})"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`);
 return w.lastElementChild; }
/** Place the heroes: those who already arrived lean at once, the others walk in together as a group out of the forest. */
function villageGateHeroes(geo,gen){
 const w=$('#vworld'); if(!w)return; const still=reducedMotion()||document.body.classList.contains('reduce-motion')||UI.vBuild;
 const face=1;
 G.roster.slice(0,4).forEach((h,i)=>{ const P=villageGatePost(geo,i);
  if(still||_vAtGate.has(h.id)){ _vAtGate.add(h.id); villageGateEl(w,geo,h,i,P.to,face,1); return; }
  const pts=[P.from,P.mid,P.to],sp=.5,d0=700+i*480+FR(0,120);
  _vHeroOut.add(h.id);
  villageWalkOne(w,geo,pts,{hero:h,sz:1.03,sp,fade:[0,1],stay:1,done:e=>{ if(gen!==_vWalkGen)return;
   _vAtGate.add(h.id); _vHeroOut.delete(h.id); e.classList.add('vidle'); e.style.animationDelay=`-${(i*1.3).toFixed(1)}s`; }},d0,gen); }); }
/** First house raised: the heroes wait at the gate, then set off one after another for random houses and vanish at the door. */
function villageDepart(geo,gen,ch){
 if(!_vAtGate.size||UI.vBuild)return 0; // while building they stay (hidden) and set off when build mode ends
 const w=$('#vworld'),still=reducedMotion()||document.body.classList.contains('reduce-motion');
 const pt=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 if(!w)return 0;
 let n=0;
 [..._vAtGate].forEach((id,i)=>{ const h=G.roster.find(x=>x.id===id); if(!h){ _vAtGate.delete(id); return; }
  const P=villageGatePost(geo,i),el=still?null:villageGateEl(w,geo,h,i,P.to,1,1);
  if(still){ _vAtGate.delete(id); return; }
  const go=()=>{ if(gen!==_vWalkGen)return; el.remove(); _vAtGate.delete(id);
   const pts=vSmoothLine([P.to,...[...ch[FRI(0,ch.length-1)]].reverse().map(pt)]);
   _vHeroOut.add(id); villageWalkOne(w,geo,pts,{hero:h,sz:1.03,sp:.48,fade:[1,0],
    done:()=>{ if(--n===0&&gen===_vWalkGen&&_vAfterLeft)_vAfterLeft(); }},0,gen); };
  n++; setTimeout(go,i?FR(1100,1700)*i:600); });
 return n; } // check-ok: real-time ambience, not game flow
