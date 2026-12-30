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

/** Keyframes that walk a route at `speed` cells/s: position, depth (nearer houses occlude), smooth door fade, facing.
 *  `fin`, `fout`: how many cells the fades take (a long one = emerging out of the night haze rather than popping in). */
function villageWalkFrames(geo,pts,speed,fade,fin=.36,fout=.36){
 const cs=geo.cs,arc=villageArc(pts),L=arc[arc.length-1],n=Math.max(8,Math.round(L/.22)),frames=[],flips=[],rows=[];
 // start facing the way the route first really heads sideways; every turn after that is an instant mirror (two keyframes
 // at the same offset), never a scaleX tween through 0 that would turn the figure over like a sheet of paper
 const p1=pts.find(p=>Math.abs(p[0]-pts[0][0])>.05),face0=p1&&p1[0]<pts[0][0]?-1:1;
 let seg=1,face=face0,lastX=pts[0][0];
 for(let i=0;i<=n;i++){ const d=L*i/n; while(seg<arc.length-1&&arc[seg]<d)seg++;
  const k=(d-arc[seg-1])/Math.max(1e-6,arc[seg]-arc[seg-1]),[a,b]=[pts[seg-1],pts[seg]];
  const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,op=clamp(Math.min(fade&&fade[0]?1e9:d/fin,fade&&fade[1]?1e9:(L-d)/fout),0,1);
  frames.push({transform:`translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px)`,offset:i/n,opacity:+op.toFixed(2)});
  const z=10+Math.max(0,Math.floor(y-VMARGIN-1.45)); if(!rows.length||rows[rows.length-1][1]!==z)rows.push([i/n,z]);
  if(Math.abs(x-lastX)>.1){ const f=x>lastX?1:-1; if(f!==face){ flips.push([i/n,face],[i/n,f]); face=f; } lastX=x; } }
 return {frames,dur:L/speed*1000,flips,face0,rows}; }
/** Keep a walker in front of the houses behind it (rows: [part of the way, z-index]). Not a part of its animation: z-index is
 *  nothing the compositor can animate, and with it the whole page was styled again in every frame. */
function villageWalkDepth(el,rows,dur,delay,walk){ const ms=(+walk.currentTime||0)-delay; let z=rows[0][1],next=0;
 for(const [at,v] of rows){ if(at*dur<=ms+1)z=v; else if(at>0){ next=at; break; } }
 el.style.zIndex=String(z); if(!next)return;
 setTimeout(()=>{ if(el.isConnected)villageWalkDepth(el,rows,dur,delay,walk); },Math.max(16,next*dur-ms)); } // check-ok: ambience

/** Weighted pick of a walker kind (cosmetic RNG). */
function villagePickWalker(){ const tot=VWALK_KINDS.reduce((a,k)=>a+k.w,0); let r=FR(0,tot);
 for(const k of VWALK_KINDS){ if((r-=k.w)<0)return k; } return VWALK_KINDS[0]; }

/** Put one figure on a route (`delay` < 0 starts mid-stride; `delay` > 0 trails behind as a follower). `c`, `v`: the look of a
 *  villager who walks on after a stop (village-doings.js), else drawn by lot. */
function villageWalkOne(w,geo,pts,o,delay,gen){
 const {frames,dur,flips,face0,rows}=villageWalkFrames(geo,vWallWay(geo,pts),o.sp,o.fade,o.fin,o.fout),h=o.hero;
 const c=o.c||VWALK_CLOAKS[FRI(0,VWALK_CLOAKS.length-1)],v=o.v??FRI(0,5),art=o.svg||(h?villageHeroSVG(h.cls):villageWalkerSVG(o.kind,c,v));
 const gl=h?villageHeroLight(h.cls):villageWalkerLight(o.kind,v),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'';
 const d=delay<0?Math.max(-dur*.82,delay):delay;
 w.insertAdjacentHTML('beforeend',`<i class="vwk${h?' vhero':''}" style="--wk:${o.sz};--bob:${(.32/o.sp).toFixed(2)}s"`
  +(h?` data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}"`:'')
  +`>${glow}<i class="vwk-flip"><i class="vwk-fig">${villageStrideHTML(art,geo.cs)}</i></i></i>`);
 const el=/** @type {HTMLElement} */(w.lastElementChild); _vWalkN++; if(h)_vHeroOut.add(h.id);
 const last=flips.length?flips[flips.length-1][1]:face0;
 // an animation without a change cannot go to the compositor and would keep the whole page updating: no turn, no animation
 const flip=/** @type {HTMLElement} */(el.querySelector('.vwk-flip')); flip.style.transform=`scaleX(${face0})`;
 const turns=flips.length&&flip.animate([{transform:`scaleX(${face0})`,offset:0},
  ...flips.map(([o2,f])=>({transform:`scaleX(${f})`,offset:o2})),{transform:`scaleX(${last})`,offset:1}],{duration:dur,delay:d});
 const walk=el.animate(frames,{duration:dur,delay:d,easing:'linear',fill:o.stay?'forwards':'none'}); villageWalkDepth(el,rows,dur,d,walk);
 _vWalks.add(walk); if(turns)_vWalks.add(turns);
 walk.onfinish=()=>{ _vWalks.delete(walk); if(turns)_vWalks.delete(turns);
  if(o.stay)el.querySelector('.vwk-fig').innerHTML=art; else el.remove(); // it stands still now
  if(o.done)o.done(el); if(h&&!o.stay)_vHeroOut.delete(h.id);
  if(gen===_vWalkGen)_vWalkN--; };
 return dur; }

/** Spawn one walker (hero or villager, sometimes with a child or dog following); `mid` places them already mid-walk. */
function villageSpawnWalker(geo,gen,mid){
 const w=$('#vworld'),pts=villageLaneRoute(_vTer&&_vTer.paths);
 if(!w||_vWalkN>=villageWalkMax()||!pts)return;
 if(!mid&&FR(0,1)<VDO_SHARE&&villageDoing(geo,gen,false))return; // most have something to do on the way
 const frac=mid?-FR(.16,.74):0,hero=FR(0,1)<.4?villagePickHeroWalker():null;
 if(hero){ const arc=villageArc(pts).pop(),d0=frac*(arc/.48*1000);
  villageWalkOne(w,geo,pts,{hero,sz:1.03,sp:.48},d0,gen); return; }
 const k=villagePickWalker(),arc=villageArc(pts).pop(),d0=frac*(arc/k.sp*1000);
 villageWalkOne(w,geo,pts,{kind:k.k,sz:k.sz,sp:k.sp},d0,gen);
 if(k.f&&FR(0,1)<.34&&_vWalkN<villageWalkMax()){ const dog=FR(0,1)<.52;
  villageWalkOne(w,geo,pts,{kind:dog?'dog':'child',sz:dog?.68:.68,sp:k.sp},d0+1.05/k.sp*1000*FR(.52,.78),gen); } }

/** Most walkers at once: grows with the village stage; after a death fewer leave their houses. */
function villageWalkMax(){ return Math.round(VSTYLE.stage[villageStage()].walkers*(villageMood().grief?.6:1)); }
let _vWalkT=0,_vWalkN=0,_vWalkGen=0;
const _vWalks=/** @type {Set<Animation>} */(new Set());
/** End every walk: before the map is drawn anew and when the village is left. The walks of figures that are no longer on the
 *  page would run on unseen, and as nothing draws them for the compositor the page would update for them in every frame. */
function villageWalksEnd(){ clearTimeout(_vWalkT); _vWalkGen++; _vWalks.forEach(a=>a.cancel()); _vWalks.clear(); }
/** Populate the village immediately (some busy with something, the others mid-stroll), then send a new walker out every
 *  3.8-8.2 s (up to villageWalkMax). */
function villageWalkers(geo){
 villageWalksEnd(); const gen=_vWalkGen; _vWalkN=0; _vHeroOut.clear(); _vDoAt.clear(); villageWorkWalks(geo,gen); visitLeaves(geo,gen);
 villageWilds(geo,gen);
 const P=_vTer&&_vTer.paths,ch=P&&P.chains,back=villageTakeReturn(); _vFireHeld=false;
 if(!ch||!ch.length){ villageFireHeroes(geo,gen,back); return; }
 // villagers wait until the heroes have gone from the fire to the houses, then a few seconds more
 const left=villageFireThenDepart(geo,gen,P,back);
 if(reducedMotion()||document.body.classList.contains('reduce-motion'))return;
 const tick=()=>{ if(gen!==_vWalkGen||!$('#vworld'))return; villageSpawnWalker(geo,gen,false);
  _vWalkT=setTimeout(tick,FR(3800,8200)); }; // check-ok: real-time ambience, not game flow
 const begin=mid=>{ if(gen!==_vWalkGen)return; if(mid)villagePeopled(geo,gen);
  _vWalkT=setTimeout(tick,FR(2200,4500)); }; // check-ok: real-time ambience, not game flow
 if(left)_vAfterLeft=()=>{ _vWalkT=setTimeout(()=>begin(false),3000); }; // check-ok: real-time ambience, not game flow
 else begin(true); }


/* --- The gate campfire: on a new campaign the heroes step out of the forest to it, back from an expedition they come up the
   road to it. With no house yet they stay by the fire; once houses stand they warm up a while, then go through the gate. --- */
/** Hero ids at the fire, or already on their way there (kept between renders so they do not arrive again). */
const _vAtFire=new Set();
let _vAfterLeft=null;
/** They were to leave the fire, but the player is building: the lanes may still change under their feet, so they wait. */
let _vFireHeld=false;
/** One flame of three tongues, its foot at (x, y), as in vkFlame (js/village-craft.js). */
function vFlameSVG(x,y,w,h,col){ const p=(a,b)=>(x+w*a).toFixed(1)+' '+(y-h*b).toFixed(1);
 return `<path d="M${p(-.5,0)}Q${p(-.62,.34)} ${p(-.34,.62)}Q${p(-.3,.42)} ${p(-.14,.44)}Q${p(-.16,.76)} ${p(.1,1)}`
  +`Q${p(.06,.68)} ${p(.22,.5)}Q${p(.34,.56)} ${p(.36,.72)}Q${p(.66,.34)} ${p(.5,0)}Z" fill="${col}"/>`; }
/** Crossed logs, their ends charred. */
const vFireLogs=[['M8.6 22.6l22.6 3.2','M9.4 22l12 1.7'],['M10 26.4l21-4.8','M11 25.4l11-2.5']].map(([a,b])=>
 `<path d="${a}" stroke="#060a12" stroke-width="4.4" stroke-linecap="round"/><path d="${a}" stroke="#46301e" stroke-width="2.9" `
 +`stroke-linecap="round"/><path d="${b}" stroke="#93704b" stroke-width=".8" stroke-linecap="round"/>`).join('');
/** The fire's picture: stone ring, crossed logs, two flickering flames, embers, a warm pool of light and a thread of smoke. */
function villageFireHTML(geo){ const cs=geo.cs,[x,y]=vPt(geo,V_FIRE[0],V_FIRE[1]);
 return `<i class="vgfire${villageMood().joy>1?' feast':''}" aria-hidden="true"`
  +` style="left:${(x*cs).toFixed(1)}px;top:${(y*cs).toFixed(1)}px;`
  +`z-index:${11+Math.floor(y-VMARGIN)}"><i class="vgfire-glow"></i><svg viewBox="0 0 40 30">`
  +'<ellipse cx="20" cy="24.5" rx="13" ry="4.2" fill="rgba(8,12,20,.42)"/>'
  +vFireLogs+'</svg>'
  // each flame and ember is a layer of its own: they flicker without a repaint
  +`<svg class="vgf-fl" viewBox="0 0 40 30">${vFlameSVG(20,25,13,20.5,'#c9481a')}${vFlameSVG(19.8,25.1,10.6,16.6,'#f07f22')}</svg>`
  +`<svg class="vgf-fl vgf-fl2" viewBox="0 0 40 30">${vFlameSVG(20.2,25.2,7.6,12,'#ffb43e')}${vFlameSVG(20.2,25.3,4.4,7,'#fff0b4')}</svg>`
  +'<i class="vgf-em"></i><i class="vgf-em vgf-em2"></i><svg viewBox="0 0 40 30">'
  +[[7.6,23.6,2.5],[9.4,20.4,2],[11,27.2,2.6],[16.2,28.7,2.4],[21.8,29,2.7],[27.4,27.8,2.3],[31.6,24.8,2.6],[30.4,21,2]].map(([a,b,q],i)=>
   `<ellipse cx="${a}" cy="${b}" rx="${q}" ry="${q*.72}" fill="${i%2?'#33445a':'#53677f'}" stroke="#060a12" stroke-width=".8"/>`
   +`<ellipse cx="${a-q*.22}" cy="${b-q*.26}" rx="${q*.6}" ry="${q*.3}" fill="${i%3?'#7f95ac':'#dfeaf6'}"/>`).join('')
  +'</svg><i class="vsmoke vgf-smoke"></i></i>'; }
/** Places at the fire (cells from it): two at the sides, two nearer the viewer, the fifth (a freed hero who came along) behind it,
 *  upright beside it. Upright the plate of the Road Gate hangs over the right side, so whoever sits there comes down below it. */
const VSEATS=[[-.62,.04],[.64,.08],[-.36,.44],[.4,.47],[.04,-.4]],
 VSEATS_UP=[[-.62,.04],[.58,.86],[-.42,.5],[.1,.8],[-1.02,.62]];
/** Where hero i stands at the fire (world cells), which way it faces,
 *  and the forest spots it steps out of on the first visit. */
function villageFireSeat(geo,i){ const [fx,fy]=vPt(geo,V_FIRE[0],V_FIRE[1]),o=(geo.portrait?VSEATS_UP:VSEATS)[i%VSEATS.length];
 const s=vPt(geo,V_FIRE[0]+(i-1.5)*.45,V_FIRE[1]-2.7-(i%2)*.35),m=vPt(geo,V_FIRE[0]+(i-1.5)*.3,V_FIRE[1]-1.15);
 return {to:[fx+o[0],fy+o[1]],face:o[0]<0?1:-1,from:s,mid:[(m[0]+fx+o[0])/2,(m[1]+fy+o[1])/2]}; }
function villageFireEl(w,geo,h,i){ const S=villageFireSeat(geo,i),gl=villageHeroLight(h.cls),cs=geo.cs;
 w.insertAdjacentHTML('beforeend',`<i class="vwk vhero vidle vfire-hero" data-act="villageHero" data-a1="${h.id}"`
  +` title="${esc(h.name)}, ${CLASSES[h.cls].name}" style="--wk:1.03;--bob:.67s;opacity:1;`
  +`transform:translate(${(S.to[0]*cs).toFixed(1)}px,${(S.to[1]*cs).toFixed(1)}px);z-index:${12+Math.floor(S.to[1]-VMARGIN)};`
  +`animation-delay:-${(i*1.3).toFixed(1)}s">${gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:''}`
  +`<i class="vwk-flip" style="transform:scaleX(${S.face})"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`);
 return /** @type {HTMLElement} */(w.lastElementChild); }
/** Where a returning hero starts on the road: a figure's width past the visible end of the map (right edge on desktop,
 *  bottom in portrait), so it walks into view. Kept between a few steps past the fire and 10 cells out (a wide screen
 *  or a map scrolled far along the road is no endless walk); `hid` = the start is out of sight. */
function villageRoadEdge(geo){ const V=vMapView(); if(!V)return {u:V_U0+3,hid:false};
 const px=geo.portrait?V.t+V.h:V.l+V.w,e=(px+geo.crop)/geo.cs+.9;
 const u=clamp(e,V_FIRE[0]+1.6,Math.min(V_U0+10,vCampU(geo.K)+.8)); return {u,hid:u>=e-.01}; } // never past the road's misty end
/** Route from the road (E: villageRoadEdge) to hero i's place at the fire. `fin`: walking in from out of sight needs no fade;
 *  a start in view fades in slowly, as if out of the night haze (no popping into being). */
function villageRoadIn(geo,i,E){ const off=((i%4)-1.5)*.2+FR(-.06,.06),u0=E.u+FR(0,.35),S=villageFireSeat(geo,i);
 const u1=V_FIRE[0]+.75+(i%2)*.2;
 return {fin:E.hid?.05:1.6,pts:[vPt(geo,u0,VMID+vRoadWave(u0)+off),vPt(geo,u1,VMID+vRoadWave(u1)+off*.5),S.to]}; }
/** Who is at the fire: the party just back (and whom it freed), else whoever already sits there, else the first four heroes. */
function villageFireGroup(back){ const by=id=>G.roster.find(h=>h.id===id);
 const g=(back.length?back:[..._vAtFire]).map(by).filter(h=>!!h&&!h.work); // a worker is not at the fire
 return /** @type {Hero[]} */(g.length?g.slice(0,VSEATS.length):G.roster.filter(h=>!h.work).slice(0,4)); }
/** Gather the heroes at the fire: those already there stand at once; the others walk in as a group, out of the forest on the
 *  first visit of a campaign or up the road when back from an expedition (a re-render mid-walk puts them at the fire).
 *  Returns ms until the last one has arrived. */
function villageFireHeroes(geo,gen,back){
 const w=$('#vworld'); if(!w)return 0; const still=villageStill(),home=back.length>0;
 if(home)_vAtFire.clear();
 const group=villageFireGroup(back),walk=home||!G.stats.expeditions; let last=0;
 const E=home?villageRoadEdge(geo):null; // once, before anybody is put on the map: each look measures the whole page anew
 group.forEach((h,i)=>{ const S=villageFireSeat(geo,i);
  if(still||_vAtFire.has(h.id)||!walk){ _vAtFire.add(h.id); villageFireEl(w,geo,h,i); return; }
  const R=home?villageRoadIn(geo,i,E):{pts:[S.from,S.mid,S.to],fin:.36};
  const sp=home?.6:.5,d0=home?200+i*900+FR(0,150):700+i*480+FR(0,120);
  _vAtFire.add(h.id); _vHeroOut.add(h.id);
  last=Math.max(last,d0+villageWalkOne(w,geo,R.pts,{hero:h,sz:1.03,sp,fade:[0,1],fin:R.fin,stay:1,done:e=>{
   if(gen!==_vWalkGen)return; _vHeroOut.delete(h.id); e.classList.add('vidle','vfire-hero');
   e.style.animationDelay=`-${(i*1.3).toFixed(1)}s`;
   /** @type {HTMLElement} */(e.querySelector('.vwk-flip')).style.transform=`scaleX(${S.face})`; // face the fire
  }},d0,gen)); });
 return last; }
/** Houses standing: the party back from the road warms up by the fire for a while, then sets off (heroes still at the fire
 *  after a re-render set off at once). Returns how many will leave (the villagers wait until they have gone). */
function villageFireThenDepart(geo,gen,P,back){
 if(UI.vBuild&&!back.length&&_vAtFire.size){ _vFireHeld=true; villageFireHeroes(geo,gen,[]); return 0; }
 if(!back.length)return villageDepart(geo,gen,P);
 if(villageStill()){ _vAtFire.clear(); return 0; }
 villageHideWaiting(back); const last=villageFireHeroes(geo,gen,back),feast=villageMood().joy>1;
 villageGreet(geo,gen,P,last); const t=last+(feast?FR(11000,15000):FR(6000,9000)); // at their own feast they stay longer
 setTimeout(()=>{ if(gen===_vWalkGen&&!villageDepart(geo,gen,P)&&_vAfterLeft)_vAfterLeft(); },t); // check-ok: real-time ambience
 return back.length; }
/** Resting / afflicted heroes about to walk to their house: their waiting figure there shows once they arrive. */
function villageHideWaiting(ids){ ids.forEach(id=>{ const e=/** @type {HTMLElement|null} */($(`.vidle:not(.vfire-hero)[data-a1="${id}"]`));
 if(e)e.style.opacity='0'; }); }
/** Build mode is over: whoever waited at the fire for its end sets off. */
function villageFireRelease(geo){ const P=_vTer&&_vTer.paths; if(!_vFireHeld||UI.vBuild)return; _vFireHeld=false;
 if(P&&P.chains&&P.chains.length){ _vAfterLeft=null; villageDepart(geo,_vWalkGen,P); } }
const V_DEPART=.5; // cells a second, from the fire to the gate
/** When each of n heroes leaves the fire, ms: whoever stands nearest to the road goes first, and they reach it a good step apart. (By
 *  their seats' numbers one caught up with another there, and the two walked on through the village inside one another.) */
function villageFireStarts(geo,n){ const [gx,gy]=vPt(geo,V_FIRE[0]-.3,VMID),out=Array(n).fill(0); let road=0;
 Array.from({length:n},(_,i)=>{ const [x,y]=villageFireSeat(geo,i).to; return {i,ms:Math.hypot(x-gx,y-gy)/V_DEPART*1000}; })
  .sort((a,b)=>a.ms-b.ms).forEach(({i,ms})=>{ road=Math.max(road?road+FR(1500,2100):0,600+ms); out[i]=road-ms; });
 return out; }
/** Houses standing: the heroes at the fire set off one after another through the gate, each to its own house if it waits
 *  by one (resting, afflicted), else to a random door, and vanish there. */
function villageDepart(geo,gen,P){
 _vAtFire.forEach(id=>{ const h=G.roster.find(x=>x.id===id); if(!h||h.work)_vAtFire.delete(id); }); // sent to work since
 if(!_vAtFire.size)return 0;
 if(UI.vBuild){ _vFireHeld=true; return 0; } // they stay by the fire and set off when Build mode ends
 const w=$('#vworld'),ch=P.chains; if(!w)return 0;
 if(villageStill()){ _vAtFire.clear(); return 0; }
 const pt=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 const at=villageWaiting(villageHouses()),own=id=>Object.keys(at).find(k=>at[k].some(h=>h.id===id));
 const ids=[..._vAtFire]; villageHideWaiting(ids); let n=0; const at0=villageFireStarts(geo,ids.length);
 ids.forEach((id,i)=>{ const h=G.roster.find(x=>x.id===id); if(!h){ _vAtFire.delete(id); return; }
  const S=villageFireSeat(geo,i),el=$(`.vfire-hero[data-a1="${id}"]`)||villageFireEl(w,geo,h,i);
  const j=P.owners?P.owners.indexOf(own(id)):-1,c=ch[j>=0?j:FRI(0,ch.length-1)];
  const go=()=>{ if(gen!==_vWalkGen)return; el.remove(); _vAtFire.delete(id);
   const pts=vSmoothLine([S.to,vPt(geo,V_FIRE[0]-.3,VMID),vPt(geo,V_U0+.2,VMID),vPt(geo,VE-.1,VMID),...[...c].reverse().map(pt)]);
   _vHeroOut.add(id); villageWalkOne(w,geo,pts,{hero:h,sz:1.03,sp:V_DEPART,fade:[1,0],done:()=>{
    const e=/** @type {HTMLElement|null} */($(`.vidle:not(.vfire-hero)[data-a1="${id}"]`)); if(e)e.style.opacity='1';
    if(--n===0&&gen===_vWalkGen&&_vAfterLeft)_vAfterLeft(); }},0,gen); };
  n++; setTimeout(go,at0[i]); }); // check-ok: real-time ambience, not game flow
 return n; }
