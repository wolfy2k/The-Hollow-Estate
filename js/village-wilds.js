/* The Hollow Estate · js/village-wilds.js
   The danger past the Road Gate, felt and never told: eyes open between the trees (none by the gate, more with every camp), a wolf
   howls far off, very rarely something large crosses the road where nobody has been yet, and a cross stands where a hero fell.
   (The cold camps are villageCampArt, the darkness vPaintDusk.) No foe is shown or named: new foes are never announced
   (docs/DESIGN-ROAD.md). Everything opens only where the player is looking, plays once and is gone, so nothing runs unseen.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-mood.js. */
'use strict';
/** eyes: ms between two looks into the forest; most: pairs at once; howl: seconds between two; shape: ms between two looks,
 *  chance: each time the unknown road is in view; rest: ms of quiet after one. */
const VWILD={eyes:[650,1700],most:8,howl:[38,85],shape:[6000,9000],chance:.07,rest:240000};
const VEYE_COL=['255,196,92','255,176,70','214,232,140','255,120,70'];

/* ---- Eyes ---- */
/** How likely eyes open at road coordinate u: nothing up to Camp 1, then more with every camp. */
function vEyesRate(u){ const k=(u-vCampU(1))/V_CAMPGAP; return k<.25?0:Math.min(1,.2+k*.13); }
/** The part of the road in view, [from, to] in road coordinates. */
function vRoadView(geo){ const m=$('#vmap'); if(!m)return [0,0];
 const a=(geo.portrait?m.scrollTop:m.scrollLeft)+geo.crop,n=geo.portrait?m.clientHeight:m.clientWidth;
 return [a/geo.cs,Math.min((a+n)/geo.cs,geo.uEnd-1)]; }
/** A place among the trees in view (world cells), near the edge of the wood; null when this look finds none. */
function vEyesSpot(geo,clear){ const [a,b]=vRoadView(geo); if(b<=vCampU(1))return null;
 const u=FR(Math.max(a,vCampU(1)),b); if(FR(0,1)>vEyesRate(u))return null;
 const s=FR(0,1)<.5?-1:1,m=geo.crop/geo.cs+.35; let v=VMID+vRoadWave(u)+s*1.4,n=0;
 while(clear(...vPt(geo,u,v))>.05&&n++<24)v+=s*.2;
 v+=s*FR(.1,1.25); return v<m||v>VSIDE-m?null:vPt(geo,u,v); }
/** One pair of eyes opens at `at`, blinks, looks aside and closes; a pack is two or three pairs together. */
function vEyesOpen(geo,at,pack=1){ const [x,y]=at,w=$('#vworld'),col=VEYE_COL[FRI(0,VEYE_COL.length-1)];
 for(let i=0;i<pack&&$$('#vworld > .veyes').length<VWILD.most;i++){
  const px=x+(i?FR(.22,.36)*(i%2?1:-1):0),py=y+(i?FR(-.12,.14):0);
  w.insertAdjacentHTML('beforeend',`<i class="veyes" style="--ey:${col};--look:${(FR(-.09,.09)*geo.cs).toFixed(1)}px;`
   +`left:${(px*geo.cs).toFixed(1)}px;top:${(py*geo.cs).toFixed(1)}px;`
   +`animation-duration:${FR(4.5,10).toFixed(1)}s;animation-delay:${(i*FR(.25,.7)).toFixed(2)}s"><i></i><i></i></i>`);
  const e=w.lastElementChild; e.addEventListener('animationend',()=>e.remove()); } }

/* ---- Something large ---- */
const VSH='#070b13';
/** A limb of an outline, turned about (x, y) by the stride (villageStride). */
const vShLimb=(cls,x,y,d,w)=>`<g class="${cls}" data-o="${x} ${y}"><path d="${d}" fill="${w?'none':VSH}"`
 +(w?` stroke="${VSH}" stroke-width="${w}" stroke-linecap="round"`:'')+'/></g>';
/** What it might be, only an outline: a stooped walker, a horned beast. */
const VSHAPES=[()=>{
 const leg=(x,c)=>vShLimb('vlg '+c,x,36,`M${x-2.4} 34L${x-1.6} 52h4.6L${x+2.2} 34Z`,0);
 const arm=(x,c)=>vShLimb(c,x,17,`M${x} 16Q${x+6.5} 27 ${x+5} 43`,3);
 return arm(21,'varm-b')+leg(14.5,'vlg-b')+leg(19.5,'vlg-f')
  +`<path d="M9 40Q5 22 13 12Q19 5 26 9Q32 10 31.5 15Q29 18.6 25 17.6Q26 30 23 40Z" fill="${VSH}"/>`+arm(19,'varm'); },
()=>{ const leg=(x,c)=>vShLimb('vlg '+c,x,34,`M${x} 32L${x-.8} 52`,3);
 return leg(9,'vlg-b')+leg(25,'vlg-b')+leg(6,'vlg-f')+leg(28,'vlg-f')
  +`<path d="M3 34Q2 25 10 24Q20 25 24 20Q27 11 32 11Q38 13 39 17Q36 20 32.6 19Q31 27 30 34Q18 39 3 34Z" fill="${VSH}"/>`
  +`<path d="M32 11Q27 7 28 0M29 6l-5-3M33 11Q36 6 35-1M35 5l5-3" fill="none" stroke="${VSH}"`
  +` stroke-width="1.7" stroke-linecap="round"/>`; }];
const vShapeSVG=i=>`<svg viewBox="0 0 38 56" aria-hidden="true">${VSHAPES[i]()}</svg>`;
let _vShapeAt=0;
/** It comes out of the wood past the furthest camp reached, crosses the road and is gone among the trees on the other side.
 *  False when that part of the road is not in view. */
function villageShape(geo,gen,kind=FRI(0,VSHAPES.length-1)){ const [a,b]=vRoadView(geo);
 const lo=Math.max(a+1,vWildU(geo)+.5),hi=Math.min(b-1,vCampU(geo.K)+1); if(hi<=lo)return false;
 const u=FR(lo,hi),s=FR(0,1)<.5?-1:1,d=FR(.8,1.5)*(FR(0,1)<.5?-1:1),w=$('#vworld'); _vShapeAt=Date.now();
 const pts=[-1.9,-.8,.3,1.9].map((v,i)=>vPt(geo,u+d*i/3,VMID+vRoadWave(u)+v*s));
 villageWalkOne(w,geo,vSmoothLine(pts),{svg:vShapeSVG(kind),sz:2.5,sp:.36,fade:[0,0],fin:1.3,fout:1.3},0,gen);
 w.lastElementChild.classList.add('vshape'); return true; }

/* ---- The hours of the night ---- */
/** Is the player looking at the map (nothing open over it)? */
const vWildSeen=()=>!document.hidden&&UI.screen==='hub'&&!$('#modal-root .modal');
/** Do `f` again and again, `gap()` ms apart, as long as this village is on screen; skipped while nobody looks at the map. */
function vWildEvery(gen,gap,f){ vDoLater(gen,gap(),()=>{ if(vWildSeen())f(); vWildEvery(gen,gap,f); }); }
/** Start the wilds for the village just drawn (they end with it). */
function villageWilds(geo,gen){ if(UI.vBuild||villageStill())return; const clear=vClearing(geo);
 const look=()=>{ const p=vWildSeen()&&vEyesSpot(geo,clear); if(p)vEyesOpen(geo,p,FR(0,1)<.16?FRI(2,3):1); };
 for(let i=0;i<5;i++)vDoLater(gen,FR(300,2600),look);
 vWildEvery(gen,()=>FR(VWILD.eyes[0],VWILD.eyes[1]),look);
 vWildEvery(gen,()=>FR(VWILD.shape[0],VWILD.shape[1]),()=>{
  if(Date.now()-_vShapeAt>VWILD.rest&&FR(0,1)<VWILD.chance)villageShape(geo,gen); });
 vWildEvery(gen,()=>FR(VWILD.howl[0],VWILD.howl[1])*1000,()=>{ // the further along the road, the nearer it is
  const far=(vRoadView(geo)[1]-vCampU(1))/(geo.uEnd-vCampU(1)),v=clamp(.3+.7*far,.3,1); SFX.howl(v,FR(.9,1.1));
  if(FR(0,1)<.4)vDoLater(gen,FR(1500,2600),()=>{ if(vWildSeen())SFX.howl(v*.6,FR(.74,.86)); }); }); }

/* ---- Where heroes fell ---- */
/** Where the cross of the fallen `d` stands (world cells): beside the road, or under the plate of the place; null = not on this map. */
function vFellSpot(geo,d){ const r=villageRng(villageHash(d.name+d.week)),side=r()<.5?-1:1;
 if(typeof d.at==='string'){ const o=geo.locs.find(q=>q.disc&&q.l.id===d.at); return o?[o.x+side*(.8+r()*.5),o.y+2.05+r()*.2]:null; }
 const c=Math.floor(d.at),f=d.at-c; if(c>=geo.K)return null;
 const u=c?vCampU(c)+(.27+f*.46)*V_CAMPGAP:V_U0+1.45+f*.6; // clear of the camps at both ends
 return vPt(geo,u,VMID+vRoadWave(u)+(c?side*(.62+r()*.3):1.15+r()*.2)); }
/** The latest crosses with a known place (`at`: fellAt, js/expedition-camp.js), never one on another. */
function villageFellHTML(geo){ const put=/** @type {number[][]} */([]);
 return G.graveyard.filter(d=>d.at!=null).slice(-12).reverse().map(d=>{ let p=vFellSpot(geo,d); if(!p)return '';
  for(let n=0;n<8&&put.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.27);n++)p=[p[0]+.24,p[1]+(n%2?-.1:.12)];
  put.push(p); const fresh=d.week>=G.week-1;
  return `<i class="vfell${fresh?' fresh':''}" style="left:${(p[0]*geo.cs).toFixed(1)}px;top:${(p[1]*geo.cs).toFixed(1)}px"`
   +` title="${vCrossTitle(d)}">${vCrossSVG(fresh)}</i>`; }).join(''); }
