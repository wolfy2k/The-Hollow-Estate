/* The Hollow Estate · js/village-doings.js
   What people in the map village stop to do on their way: two meet and talk, somebody draws water at the well, reads the Notice Board,
   warms up at the gate fire, kneels at the graves; the watchman trims a lamp, children chase the hound. A doing is a walk to a spot
   (village-life.js), a while of standing there with a small movement of its own (.vdo-*, css/village.css) and a walk on to a door.
   Purely cosmetic (no game state, no game RNG). Classic script (not a module): loaded after village-folk.js. */
'use strict';
/** Of the people who set out, how many have something to do on the way (the rest just walk from door to door). */
const VDO_SHARE=.62;
/** The doings. w: how often (0 in `grief` = not in a week of mourning); need: people; ms: how long; hero: may be one of yours;
 *  who: kinds of villagers (VWALK_KINDS); toil: work (js/village-toil.js), there only while there is something to do; lane: in the middle
 *  of a lane; pair: two at once. */
const VDOES={
 chat:{w:5,need:2,ms:[7000,13000]},
 well:{w:2,need:1,ms:[6500,9500],who:['wife','traveller','woodman','child']},
 board:{w:2,need:1,ms:[7000,12000],hero:.5,who:['traveller','elder','woodman','wife']},
 fire:{w:3,need:1,ms:[10000,18000],hero:.5,who:['elder','traveller','woodman','wife','watch']},
 grave:{w:1,grief:4,need:1,ms:[9000,15000],hero:.6,who:['elder','wife','monk']},
 lamp:{w:2,need:1,ms:[4200,5200],who:['watch']},
 chase:{w:1.6,grief:0,need:3,ms:[0,0]},
 mason:{w:5,grief:0,need:1,ms:[20000,34000],toil:1,who:['mason']},
 stake:{w:3,grief:0,need:1,ms:[16000,26000],toil:1,who:['woodman']},
 chop:{w:3,grief:1,need:1,ms:[15000,24000],toil:1,who:['woodman']},
 stir:{w:2.5,grief:1,need:1,ms:[14000,22000],toil:1,who:['wife','monk']},
 sweep:{w:2,grief:1,need:1,ms:[12000,18000],toil:1,lane:1,who:['wife','traveller','monk']},
 play:{w:3,grief:0,need:2,ms:[13000,20000],toil:1,pair:1,who:['child']}};
/** Spots taken now: key -> [x,y] (two people never stand in one another). */
const _vDoAt=/** @type {Map<string,number[]>} */(new Map());
const vDoCell=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
const vDoFree=(key,at)=>!_vDoAt.has(key)&&[..._vDoAt.values()].every(([x,y])=>Math.hypot(x-at[0],y-at[1])>.42);
/** A later step of a doing: nothing happens when the village was drawn anew meanwhile. */
function vDoLater(gen,ms,f){ setTimeout(()=>{ if(gen===_vWalkGen&&$('#vworld'))f(); },ms); } // check-ok: real-time ambience, not game flow

/** Somebody for a doing, the same person on the way there, at the spot and on the way on. */
function vDoWho(kinds,hero=0){ const h=FR(0,1)<hero?villagePickHeroWalker():null;
 if(h){ _vHeroOut.add(h.id); return {hero:h,sz:1.03,sp:.48}; }
 let k=villagePickWalker(); if(kinds)k=VWALK_KINDS.find(x=>x.k===kinds[FRI(0,kinds.length-1)])||k;
 return {kind:k.k,sz:k.sz,sp:k.sp,c:VWALK_CLOAKS[FRI(0,VWALK_CLOAKS.length-1)],v:FRI(0,5)}; }
const vDoArt=who=>who.toil||who.svg?who.toil||who.svg:who.hero?villageHeroSVG(who.hero.cls):villageWalkerSVG(who.kind,who.c,who.v);
/** The same person on their knees, head bowed: no legs, the body lowered until the coat lies on the snow, a boot behind. */
function villageKneelSVG(art){ const at=art.indexOf('>')+1,end=art.lastIndexOf('</svg>');
 let body=art.slice(at,end).replace(/<g class="vlg [\w-]+"[^>]*>.*?<\/g>/g,''),feet='';
 body=body.replace(/^(<ellipse [^>]*\/>)+/,m=>{ feet=m; return ''; }); // the shadow (and a hero's ring) stay on the ground
 return art.slice(0,at)+feet+`<path d="M5.2 50.4q4-3 8.6-1.8l.4 3.6H5.6Z" fill="#1e1611" ${vfInk(1)}/>`
  +`<g clip-path="url(#vkneel)"><g transform="translate(1.5 9) rotate(7 17 44)">${body}</g></g></svg>`; }
/** Markup of somebody standing at `at` (feet, world cells), looking right (face 1) or left (-1), doing `k`. */
function vDoHTML(cs,who,at,face,k,cls=''){ const h=who.hero,gl=h?villageHeroLight(h.cls):villageWalkerLight(who.kind,who.v),art=vDoArt(who);
 return `<i class="vwk vdoes vdo-${k}${h?' vhero':''}${cls}" style="--wk:${who.sz};opacity:1;--dd:-${(at[0]*1.7%2).toFixed(2)}s;`
  +`transform:translate(${(at[0]*cs).toFixed(1)}px,${(at[1]*cs).toFixed(1)}px);z-index:${10+(who.over||0)
   +Math.max(0,Math.floor(at[1]-VMARGIN-1.45))}"`
  +(h?` data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name}"`:'')
  +`>${gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:''}<i class="vwk-flip" style="transform:scaleX(${face})">`
  +`<i class="vwk-fig">${k==='grave'?villageKneelSVG(art):art}</i>${who.extra||''}</i></i>`; }
/** Stand there for `S.ms`, then walk on along `S.out` (which begins at the spot) and vanish in a door. */
function vDoStay(geo,gen,who,S,now=false){ const w=$('#vworld');
 w.insertAdjacentHTML('beforeend',vDoHTML(geo.cs,who,S.up||S.at,S.face,S.k));
 const el=/** @type {HTMLElement} */(w.lastElementChild); _vWalkN++; if(S.fx)S.fx(); vToolRests(S.key,false);
 if(S.up){ if(!now)vToilClimb(el,geo.cs,S,false); vDoLater(gen,S.ms-1500,()=>vToilClimb(el,geo.cs,S,true)); }
 vDoLater(gen,S.ms,()=>{ el.remove(); _vWalkN--; _vDoAt.delete(S.key); vToolRests(S.key,true);
  villageWalkOne(w,geo,S.out,{...who,sp:S.sp||who.sp,fade:[1,0]},0,gen); }); }
/** The whole doing: there, a while at the spot, and on. `now`: the village was just opened, so they already stand there. */
function vDoRun(geo,gen,who,S,now,delay=0){ _vDoAt.set(S.key,S.up||S.at);
 if(now)return vDoStay(geo,gen,who,S,true);
 villageWalkOne($('#vworld'),geo,S.way,{...who,fade:[0,1],stay:1,done:el=>{
  if(gen!==_vWalkGen)return; el.remove(); vDoStay(geo,gen,who,S); }},delay,gen); }

/* ---- Two who meet ---- */
/** A route cut in two at `d` cells from its start; both parts hold the point of the cut. */
function vDoCut(pts,d){ const arc=villageArc(pts); let i=1; while(i<arc.length-1&&arc[i]<d)i++;
 const k=(d-arc[i-1])/Math.max(1e-6,arc[i]-arc[i-1]),a=pts[i-1],b=pts[i],m=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
 return {m,a:[...pts.slice(0,i),m],b:[m,...pts.slice(i)]}; }
/** They come from two doors, stop face to face, talk, and pass on: each on their way, or both together. */
function vDoChat(geo,gen,now){ const pts=villageLaneRoute(_vTer.paths); if(!pts)return false;
 const len=villageArc(pts).pop(),{m,a,b}=vDoCut(pts,len*FR(.36,.64)),key='chat'+m.map(n=>n.toFixed(1)); if(!vDoFree(key,m))return false;
 const left=a[Math.max(0,a.length-4)][0]<=b[Math.min(b.length-1,3)][0],s=left?1:-1; // who comes from the left stands on the left
 const A=[m[0]-.2*s,m[1]],B=[m[0]+.2*s,m[1]],ms=FR(...VDOES.chat.ms);
 const together=FR(0,1)<.4,back=[...b].reverse();
 const p=vDoWho(null,.4),q=vDoWho(null,.25),sp=together?Math.min(p.sp,q.sp):0;
 const ta=villageArc(a).pop()/p.sp*1000,tb=villageArc(b).pop()/q.sp*1000;
 const on=b.slice(1),home=[...a].reverse().slice(1);
 vDoRun(geo,gen,p,{k:'chat',key,at:A,face:s,ms,sp,way:[...a.slice(0,-1),A],out:[A,[m[0],m[1]-.07],...on]},now,Math.max(0,tb-ta));
 vDoRun(geo,gen,q,{k:'chat',key:key+'b',at:B,face:-s,ms:ms+(together?0:FR(200,900)),sp,way:[...back.slice(0,-1),B],
  out:together?[B,...on]:[B,[m[0],m[1]+.07],...home]},now,Math.max(0,ta-tb));
 return true; }

/* ---- One at a spot ---- */
/** The lane point nearest to a spot. */
function vDoLane(P,x,y){ let best='',low=1e9;
 for(const c of P.chains)for(const k of c.slice(1)){ const [a,b]=vDoCell(k),d=Math.hypot(a-x,b-y); if(d<low){ low=d; best=k; } }
 return {k:best,d:low}; }
/** Ways from a spot to a door or the gate, along the lanes from lane cell `k` (world cells, beginning at the spot; `via`: cells of
 *  open snow before the lane). */
function vDoWays(P,at,k,via=[]){ const out=[],seen=new Set();
 for(const c of P.chains){ const i=c.indexOf(k); if(i<0)continue;
  for(const keys of [c.slice(0,i+1).reverse(),c.slice(i)]){ const end=keys[keys.length-1];
   if(keys.length<3||seen.has(end))continue; seen.add(end); out.push(vSmoothLine([at,...via.map(vDoCell),...keys.map(vDoCell)])); } }
 return out; }
/** From the gate fire: through the gate, then to every door. */
const vDoFireWays=(geo,P,at)=>P.chains.map(c=>vSmoothLine([at,vPt(geo,V_FIRE[0]-.3,VMID),vPt(geo,V_U0+.2,VMID),vPt(geo,VE-.1,VMID),
 ...[...c].reverse().map(vDoCell)]));
/** The free spots of a doing on this map: where to stand, which way to look, the ways there and on. */
const VDO_SPOTS={
 well:P=>{ const W=_vTer.well; if(!W)return []; const {k}=vDoLane(P,W[0],W[1]),s=vDoCell(k)[0]<W[0]?-1:1,at=[W[0]+.36*s,W[1]+.07];
  return [{key:'well',at,face:-s,cell:k}]; },
 board:P=>{ const b=villageHouses().board,i=P.owners.indexOf('board'); if(!b||i<0||visitNow())return []; // a visitor waits there
  return [-1,1].filter(s=>!P.occ.has(b[0]+s+','+b[1])) // beside it: the plate hangs in front
   .map(s=>({key:'board'+s,at:[b[0]+VMARGIN+.5+s*.68,b[1]+VMARGIN+.66],face:-s,cell:P.chains[i][1]})); },
 grave:P=>{ const g=villageHouses().graveyard,i=P.owners.indexOf('graveyard'); if(!g||i<0||!G.graveyard.length)return [];
  return [-1,1].map(s=>({key:'grave'+s,at:[g[0]+VMARGIN+1+s*.86,g[1]+VMARGIN+1.9],face:-s,cell:P.chains[i][1]})); },
 fire:(P,geo)=>_vAtFire.size||villageMood().joy>1?[]:[0,1,2].map(i=>{ const S=villageFireSeat(geo,i);
  return {key:'fire'+i,at:S.to,face:S.face,fire:true}; }),
 lamp:P=>_vTer.lamps.map(([x,y],i)=>{ const {k,d}=vDoLane(P,x,y),s=vDoCell(k)[0]<x?-1:1;
  return {key:'lamp'+i,at:[x+.24*s,y+.05],face:-s,cell:d<1.6?k:'',fx:()=>vDoTrim(i)}; }).filter(o=>o.cell),
 ...VTOIL_SPOTS};
/** The watchman trims lamp i: its light sinks, then burns up again. */
function vDoTrim(i){ const e=$$('#vworld > .vlamp-glow')[i]; if(!e)return;
 const a=e.animate([{opacity:.8},{opacity:.1,offset:.25},{opacity:.12,offset:.6},{opacity:1,offset:.72},{opacity:.8}],
  {duration:3600,delay:500});
 _vWalks.add(a); a.onfinish=()=>_vWalks.delete(a); }
function vDoSolo(k,geo,gen,now){ const P=_vTer.paths,D=VDOES[k];
 const free=VDO_SPOTS[k](P,geo).filter(o=>vDoFree(o.key,o.up||o.at)); if(!free.length)return false;
 const o=free[FRI(0,free.length-1)],ways=o.fire?vDoFireWays(geo,P,o.at):o.wall?vtWallWays(geo,P,o.at):vDoWays(P,o.at,o.cell,o.via);
 if(!ways.length)return false; const i=FRI(0,ways.length-1),j=ways.length>1?(i+FRI(1,ways.length-1))%ways.length:i;
 let who=vDoWho(D.who,D.hero||0); if(D.toil)who=/** @type {any} */({...vToilWho(k,who,o),over:o.over});
 vDoRun(geo,gen,who,{k,key:o.key,at:o.at,up:o.up,face:o.face,ms:FR(D.ms[0],D.ms[1]),fx:o.fx,
  way:[...ways[i]].reverse(),out:ways[j]},now);
 return true; }
/** The hound runs ahead, two children after it. */
function vDoChase(geo,gen){ const w=$('#vworld'),pts=villageLaneRoute(_vTer.paths); if(!pts)return false;
 villageWalkOne(w,geo,pts,{kind:'dog',sz:.68,sp:1.12},0,gen);
 for(const [gap,sp] of [[.75,1.02],[1.25,.98]])villageWalkOne(w,geo,pts,{kind:'child',sz:.68,sp},gap/sp*1000,gen);
 return true; }

/** Start one doing: by weight, of those there is room and a free spot for (toil: only work; aside: only out
 *  of the lanes). False when nothing can be done. */
function villageDoing(geo,gen,now,toil=false,aside=false){ const grief=villageMood().grief>0,room=villageWalkMax()-_vWalkN;
 const list=Object.keys(VDOES).map(k=>({k,w:grief?VDOES[k].grief??VDOES[k].w:VDOES[k].w}))
  .filter(o=>o.w>0&&VDOES[o.k].need<=room&&!(now&&o.k==='chase')&&(!toil||VDOES[o.k].toil)&&!(aside&&VDOES[o.k].lane));
 while(list.length){ let r=FR(0,list.reduce((a,o)=>a+o.w,0)),i=0; while(i<list.length-1&&(r-=list[i].w)>=0)i++;
  const {k}=list.splice(i,1)[0]; if(k==='chat'?vDoChat(geo,gen,now):k==='chase'?vDoChase(geo,gen):vDoSolo(k,geo,gen,now)){
   if(VDOES[k].pair)vDoSolo(k,geo,gen,now); return true; } }
 return false; }
/** While the heroes are still at the fire or on their way in, the villagers keep out of the lanes, but who is at work is at work. */
function villageAtWork(geo,gen){ for(let i=villageWalkMax()>6?2:1;i--;)villageDoing(geo,gen,true,true,true); }
/** The village as it is found: two talk, somebody is at work, others are on their way. */
function villagePeopled(geo,gen){ vDoChat(geo,gen,true); if(!villageDoing(geo,gen,true,true))villageDoing(geo,gen,true);
 const n=villageMood().grief?1:3; for(let i=0;i<n;i++)villageSpawnWalker(geo,gen,true); }
