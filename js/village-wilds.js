/* The Hollow Estate · js/village-wilds.js
   The danger past the Road Gate, felt and never told: eyes glint in the dark between the trees (none by the gate, more with every
   camp), a wolf howls far off, now and then wolves trot across the road where nobody has been yet, and a cross stands where a hero
   fell. (The cold camps are villageCampArt, the darkness vPaintDusk.) No new foe is shown or named: they are never announced
   (docs/DESIGN-ROAD.md). Eyes and wolves come only where the player is looking and are gone again, so nothing runs unseen.
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-mood.js. */
'use strict';
/** eyes: ms between two looks into the forest; most: pairs at once; howl: seconds between two; wolves: ms between two looks,
 *  chance: each time the unknown road is in view; rest: ms of quiet after them. */
const VWILD={eyes:[500,1300],most:7,howl:[38,85],wolves:[6000,9000],chance:.1,rest:180000};
const VEYE_COL=['226,196,120','214,206,132','198,210,150'];

/* ---- Eyes ---- */
/** How likely eyes open at road coordinate u: nothing up to Camp 1, then more with every camp. */
function vEyesRate(u){ const k=(u-vCampU(1))/V_CAMPGAP; return k<.25?0:Math.min(.4,.12+k*.056); }
/** The part of the road in view, [from, to] in road coordinates. */
function vRoadView(geo){ const m=$('#vmap'); if(!m)return [0,0];
 const a=(geo.portrait?m.scrollTop:m.scrollLeft)+geo.crop,n=geo.portrait?m.clientHeight:m.clientWidth;
 return [a/geo.cs,Math.min((a+n)/geo.cs,geo.uEnd-1)]; }
let _vCrown=/** @type {{T:any,m:Map<any,{w:number,h:number,d:Uint8ClampedArray}>}|null} */(null);
/** Is (x, y), 0..1 of a tree's picture, on the painted tree? Read off a small copy of the picture, once per baking. */
function vOnCrown(T,sp,x,y){ if(!_vCrown||_vCrown.T!==T)_vCrown={T,m:new Map()}; let q=_vCrown.m.get(sp);
 if(!q){ const h=48,w=Math.max(8,Math.round(h*sp.width/sp.height)),cv=document.createElement('canvas'); cv.width=w; cv.height=h;
  const c=cv.getContext('2d',{willReadFrequently:true}); c.drawImage(sp,0,0,w,h);
  try{ q={w,h,d:c.getImageData(0,0,w,h).data}; }catch(e){ q={w:0,h:0,d:new Uint8ClampedArray(0)}; } _vCrown.m.set(sp,q); }
 return !q.w||q.d[((y*q.h|0)*q.w+(x*q.w|0))*4+3]>60; }
/** Tells what lies at a point of the forest: 'tree' on a painted tree (vDrawTree), 'gap' the black ground between them, '' open
 *  snow. The trees never move, so they are sorted into cells once. */
function vGaps(geo){ const clear=vClearing(geo),T=vTreeCache(),cells=/** @type {Map<string,any[]>} */(new Map());
 const put=box=>{ for(let i=Math.floor(box[0]);i<=Math.floor(box[0]+box[2]);i++)for(let j=Math.floor(box[1]);j<=Math.floor(box[1]+box[3]);
   j++){
   const k=i+','+j; if(!cells.has(k))cells.set(k,[]); cells.get(k).push(box); } };
 for(const d of vLandItems(geo))put([d.x-d.w/2,d.y-d.w*1.4,d.w,d.w*1.4,null]); // no eyes on a rock face or a chapel either
 for(const t of [...vForestTrees(geo),...vRoadSideItems(geo).filter(d=>d.t==='tree')]){ const sp=t.k>=6?T.birch[t.k%3]:T.pines[t.k%6];
  const h=1.38*t.s,w=h*sp.width/sp.height; put([t.x-w/2,t.y-h*.9,w,h,sp]); }
 return (x,y)=>{ for(const [x0,y0,w,h,sp] of cells.get(Math.floor(x)+','+Math.floor(y))||[]){ const p=(x-x0)/w,q=(y-y0)/h;
   if(p>=0&&p<1&&q>=0&&q<1&&(!sp||vOnCrown(T,sp,p,q)))return 'tree'; }
  return clear(x,y)<.09?'gap':''; }; }
/** A black gap between the trees in view (world cells), near the edge of the wood; null when this look finds none. */
function vEyesSpot(geo,dark){ const [a,b]=vRoadView(geo); if(b<=vCampU(1))return null;
 const u=FR(a,b); if(FR(0,1)>vEyesRate(u))return null; // drawn from all that is in view: a sliver of the road gets a sliver of the looks
 const s=FR(0,1)<.5?-1:1,m=geo.crop/geo.cs+.35;
 for(let n=0;n<90;n++){ const uu=u+FR(-.8,.8),v=VMID+vRoadWave(uu)+s*FR(1.2,4.8),[x,y]=vPt(geo,uu,v); if(v<m||v>VSIDE-m)continue;
  if([[0,0],[-.065,0],[.065,0],[0,-.045],[0,.035]].every(([i,j])=>dark(x+i,y+j)==='gap'))return [x,y]; }
 return null; }
/** One pair of eyes opens at `at`, blinks, looks aside and closes; never where another pair is looking from. */
function vEyesOpen(geo,at){ const w=$('#vworld'),open=$$('#vworld > .veyes'),far=(e,k,i)=>Math.abs(parseFloat(e.style[k])/geo.cs-at[i]);
 if(open.length>=VWILD.most||open.some(e=>far(e,'left',0)<.4&&far(e,'top',1)<.3))return;
 w.insertAdjacentHTML('beforeend',`<i class="veyes" style="--ey:${VEYE_COL[FRI(0,VEYE_COL.length-1)]};`
  +`--look:${(FR(-.03,.03)*geo.cs).toFixed(1)}px;left:${(at[0]*geo.cs).toFixed(1)}px;top:${(at[1]*geo.cs).toFixed(1)}px;`
  +`animation-duration:${FR(4.5,10).toFixed(1)}s"><i></i><i></i></i>`);
 const e=w.lastElementChild; e.addEventListener('animationend',()=>e.remove()); }

/* ---- Wolves ---- */
let _vWolfAt=0;
/** Their way in view (world cells): out of the wood between two camps past the furthest one reached, onto the road, and into the
 *  wood on the other side, or back into the same one where a clearing lies opposite; null when there is none. */
function vWolfWay(geo,dark){ const [a,b]=vRoadView(geo),spots=[];
 for(let k=geo.best;k<=geo.K;k++){ const u=vCampU(k)+V_CAMPGAP*FR(.45,.55); if(u>a+.8&&u<b-.8&&u>V_U0+2)spots.push(u); }
 while(spots.length){ const u=spots.splice(FRI(0,spots.length-1),1)[0],mid=VMID+vRoadWave(u),d=FR(.5,.8)*(FR(0,1)<.5?-1:1);
  const edge=(uu,g)=>{ for(let v=.6;v<4.9;v+=.1)if(dark(...vPt(geo,uu,mid+v*g)))return vPt(geo,uu,mid+(v-.05)*g); return null; };
  const from=[-1,1].map(g=>edge(u-d,g)),to=[-1,1].map(g=>edge(u+d,g)),i=FRI(0,1),e0=from[i]||from[1-i],j=from[i]?1-i:i,e1=to[j]||to[1-j];
  if(e0&&e1)return [e0,vPt(geo,u-d*.3,mid-.1),vPt(geo,u+d*.3,mid+.1),e1]; }
 return null; }
/** A wolf, or two or three in file, trots out of the wood, over the road and into the trees on the other side (assets/v-wolf.webp,
 *  smaller than a person). False when no such place is in view. */
function villageWolves(geo,gen,n=FR(0,1)<.45?1:FRI(2,3)){ const way=vWolfWay(geo,vGaps(geo)); if(!way)return false; _vWolfAt=Date.now();
 for(let i=0;i<n;i++){ const o=[FR(-.1,.1),FR(-.06,.06)];
  const svg=`<i class="vwolf"><i style="animation-delay:-${(i*.17).toFixed(2)}s"></i></i>`;
  villageWalkOne($('#vworld'),geo,vSmoothLine(way.map(([x,y])=>[x+o[0],y+o[1]])),
   {svg,sz:1,sp:.62,fade:[0,0],fin:.4,fout:.4},i*FR(900,1300),gen);
  $('#vworld').lastElementChild.classList.add('vwolfs'); }
 return true; }

/* ---- The hours of the night ---- */
/** Is the player looking at the map (nothing open over it)? */
const vWildSeen=()=>!document.hidden&&UI.screen==='hub'&&!$('#modal-root .modal');
/** Do `f` again and again, `gap()` ms apart, as long as this village is on screen; skipped while nobody looks at the map. */
function vWildEvery(gen,gap,f){ vDoLater(gen,gap(),()=>{ if(vWildSeen())f(); vWildEvery(gen,gap,f); }); }
/** Start the wilds for the village just drawn (they end with it). */
function villageWilds(geo,gen){ if(UI.vBuild||villageStill())return; const dark=vGaps(geo);
 const look=()=>{ const p=vWildSeen()&&vEyesSpot(geo,dark); if(p)vEyesOpen(geo,p); };
 for(let i=0;i<5;i++)vDoLater(gen,FR(300,2600),look);
 vWildEvery(gen,()=>FR(VWILD.eyes[0],VWILD.eyes[1]),look);
 vWildEvery(gen,()=>FR(VWILD.wolves[0],VWILD.wolves[1]),()=>{
  if(Date.now()-_vWolfAt>VWILD.rest&&FR(0,1)<VWILD.chance)villageWolves(geo,gen); });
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
/** The latest crosses with a known place (`at`: fellAt, js/expedition-camp.js), as things of the terrain: clear of each other and of
 *  the stones and walls by the road. */
function villageFell(geo){ const dead=G.graveyard.filter(d=>d.at!=null).slice(-12).reverse(); if(!dead.length)return [];
 const put=vRoadSideItems(geo).map(d=>d.t==='fence'?[d.x+.5,d.y+.5,.62]:[d.x,d.y,.42]),out=[];
 for(const d of vLandItems(geo))put.push([d.x,d.y,d.w*.5+.12]);
 for(const d of dead){ const p=vFellSpot(geo,d); if(!p)continue; let [x,y]=p;
  for(let n=1;n<14&&put.some(([a,b,r])=>Math.hypot(a-x,(b-y)*1.3)<r);n++){ x=p[0]+Math.ceil(n/2)*(n%2?.16:-.16); y=p[1]+(n%3)*.09; }
  put.push([x,y,.27]); out.push({t:'grave',x,y,sortY:y,fresh:d.week>=G.week-1,d}); }
 return out; }
/** What of them shapes the terrain (villageTerrainKey). */
const villageFellKey=()=>G.graveyard.filter(d=>d.at!=null).slice(-12).map(d=>[d.name,d.at,d.week>=G.week-1?1:0].join()).join(';');
/** A stone cross in the snow, inked like the walls and boulders by the road and painted with them, under the dusk; a fresh one has
 *  a candle at its foot. */
function vGraveCross(c,x,y,fresh){ const tilt=((x*7.3)%1-.5)*.16; c.save(); c.translate(x,y);
 c.fillStyle='rgba(196,216,238,.42)'; c.beginPath(); c.ellipse(0,.01,.15,.055,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.4)'; c.beginPath(); c.ellipse(.05,.015,.13,.036,0,0,6.283); c.fill();
 if(fresh)vGlow(c,.1,-.05,.34,'255,190,98',.42);
 c.save(); c.rotate(tilt); const g=c.createLinearGradient(-.08,-.3,.08,0); g.addColorStop(0,'#5b738e'); g.addColorStop(1,'#202d3f');
 c.fillStyle=g; c.strokeStyle='#060a12'; c.lineWidth=.017; c.lineJoin='round'; c.beginPath();
 const o=[[-.026,0],[-.026,-.175],[-.09,-.175],[-.09,-.228],[-.026,-.228],[-.026,-.3]]; // the left half, mirrored for the right
 o.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b)); for(const [a,b] of [...o].reverse())c.lineTo(-a,b);
 c.closePath(); c.fill(); c.stroke();
 c.fillStyle='rgba(222,238,254,.86)';
 for(const [a,b,w] of [[-.03,-.312,.06],[-.094,-.24,.066],[.028,-.24,.066]]){ c.beginPath(); c.roundRect(a,b,w,.022,.01); c.fill(); }
 c.restore();
 c.fillStyle='rgba(212,228,245,.92)'; c.beginPath(); c.moveTo(-.1,.02);
 c.quadraticCurveTo(-.03,-.05,.02,-.03); c.quadraticCurveTo(.08,-.03,.11,.02);
 c.closePath(); c.fill();
 if(fresh){ c.fillStyle='#e6d6b2'; c.fillRect(.09,-.045,.022,.05);
  c.fillStyle='#ffd27a'; c.beginPath(); c.ellipse(.101,-.062,.012,.02,0,0,6.283); c.fill(); }
 c.restore(); }
/** Nothing to see: the place over a painted cross that tells who fell there on hover. */
function villageFellHTML(geo){ return villageFell(geo).map(g=>
 `<i class="vfell" style="left:${(g.x*geo.cs).toFixed(1)}px;top:${(g.y*geo.cs).toFixed(1)}px" title="${vCrossTitle(g.d)}"></i>`).join(''); }
