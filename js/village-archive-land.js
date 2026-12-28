/* The Hollow Estate · js/village-archive-land.js
   The picture under the map of an expedition (js/village-archive-way.js). The road: the snow, spruces and road of the
   road map (js/expedition-map-land.js). A house, a prison, a mine, the summit: as on their maps (js/expedition-map-plan.js). It lies in the
   dusk, and the lantern of the party lights it up along the way walked. The land is painted once for a way, only the light moves.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const WLAND={steps:16,ms:850};
/** What is painted now: the land in full light and in the dusk, the light on it, and where on the way the lantern stands. */
const _way={key:'',land:/** @type {HTMLCanvasElement|null} */(null),dusk:/** @type {HTMLCanvasElement|null} */(null),
 lit:/** @type {HTMLCanvasElement|null} */(null),mask:/** @type {HTMLCanvasElement|null} */(null),maskAt:-1,
 cv:/** @type {HTMLCanvasElement|null} */(null),part:/** @type {HTMLCanvasElement|null} */(null),at:0,run:0};
const wayOutside=way=>!!way.d||place(missionById(way.m)).narr==='summit';

/* ---- the lines ---- */
/** The way between two rooms as points. On the road it leaves and arrives in the direction of its row, down at a camp in the bend. */
function wayPoints(way,V,a,b){ const deep=n=>way.d?way.rooms.find(r=>r.no===n).depth||0:n;
 if(deep(a)>deep(b))return wayPoints(way,V,b,a).reverse(); // there and back on the same ground
 const p=V.at[a],q=V.at[b],n=WLAND.steps; if(way.d){ const u=V.dir[a],v=V.dir[b],k=Math.hypot(q[0]-p[0],q[1]-p[1])*.42;
  return planBend(p,[p[0]+u[0]*k,p[1]+u[1]*k],[q[0]-v[0]*k,q[1]-v[1]*k],q,n,a*3+b); }
 return wayOutside(way)?planTrail(p,q,a+b,n):planEven(planHall(p,q,V),n); }

/* ---- the land ---- */
/** The first steps of a way nobody took: it goes off between the trees. */
function wayStubs(way,V){ const by=new Set(way.rooms.filter(r=>r.on).map(r=>r.no)),out=[];
 for(const r of way.rooms)if(r.on)for(const to of r.to||[])if(!by.has(to)&&V.at[to])out.push(wayPoints(way,V,r.no,to).slice(0,9));
  return out; }
function wayOutdoor(c,way,V){ const S=ROADMAP.cell,cells=p=>p.map(([x,y])=>[x/S,y/S]),W=V.W/S,H=V.H/S,on=way.rooms.filter(r=>r.on);
 const ways=[...V.pairs.map(([a,b])=>({cells:cells(wayPoints(way,V,a,b))})),...wayStubs(way,V).map(p=>({cells:cells(p),turn:true}))];
 c.save(); c.scale(S,S); landSnow(c,W,H); landWays(c,ways); runSteps(landForest(c,W,H,ways,on.map(r=>V.at[r.no].map(v=>v/S)),null));
  c.restore();
 const pic=(src,x,y,w,h)=>{ const im=picOf(src,wayPicCame); if(im)c.drawImage(im,x-w/2,y-h*.62,w,h); };
 for(const r of on)if(r.type==='milestone'){ const [x,y]=V.at[r.no]; pic('assets/v-camp.webp',x,y,58,39); }
  else if(r.type==='entrance'&&way.d){ const [x,y]=V.at[r.no]; pic('assets/v-gate.webp',x,y,44,44*wayRatio('assets/v-gate.webp')); } }
const wayRatio=src=>{ const im=picOf(src,wayPicCame); return im?im.height/im.width:.7; };
function wayPicCame(){ _way.key=''; if($('#modal-root .way-land'))wayPaint(); }
function wayLandNew(way,V){ const land=planCanvas(V),c=land.c,out=wayOutside(way); vTreeCache();
 if(way.d)wayOutdoor(c,way,V); else if(out)runSteps(planRidge(c,V,way.rooms.filter(r=>r.on),V.pairs.map(([a,b])=>wayPoints(way,V,a,b))));
 else runSteps(planHouse(c,V,way.rooms,V.doors.map(([a,b])=>planHall(V.at[a],V.at[b],V)),planFloor(place(missionById(way.m)).narr)));
 Object.assign(_way,{land:land.cv,dusk:planDusk(land.cv,V,out),lit:planCanvas(V).cv,mask:planCanvas(V).cv,maskAt:-1}); }

/* ---- the light ---- */
/** The leg that leads to stop i, as points. */
const wayLegTo=(way,V,i)=>{ const a=way.stops[i-1].r,b=way.stops[i].r; return a===b?[V.at[a]]:wayPoints(way,V,a,b); };
/** Light along the way up to `pos` (stops, with the part of the next leg) and wide round the lantern; then the lantern itself. */
function wayDraw(way,V,cv){ const {land,dusk,lit,mask}=_way,pos=_way.at,i=Math.floor(pos),out=wayOutside(way),m=mask.getContext('2d');
 const dab=(c,p,r,a)=>vBrush(c,p[0],p[1],r,'0,0,0',a),room=(c,k)=>{ const p=V.at[way.stops[k].r]; dab(c,p,out?46:V.rw*.85,.75);
  if(!out)dab(c,p,V.rw*.7,.8); };
 const leg=(c,k,f)=>wayLegTo(way,V,k).forEach((p,j,all)=>{ if(j<=f*(all.length-1))dab(c,p,out?34:19,out?.3:.45); });
 if(_way.maskAt>i){ m.clearRect(0,0,V.W,V.H); _way.maskAt=-1; }
 for(let k=_way.maskAt+1;k<=i;k++){ if(k)leg(m,k,1); room(m,k); } _way.maskAt=i;
 const rest=pos-i,pts=rest?wayLegTo(way,V,i+1):[V.at[way.stops[i].r]],f=rest*(pts.length-1),a=pts[Math.floor(f)],
  b=pts[Math.min(pts.length-1,Math.floor(f)+1)];
 const x=a[0]+(b[0]-a[0])*(f%1),y=a[1]+(b[1]-a[1])*(f%1); let light=mask;
 if(rest){ light=_way.part=_way.part&&_way.part.width===mask.width&&_way.part.height===mask.height?_way.part:planCanvas(V).cv;
  const q=light.getContext('2d'); q.clearRect(0,0,V.W,V.H); q.drawImage(mask,0,0,V.W,V.H); leg(q,i+1,rest); }
 const c=cv.getContext('2d'); c.setTransform(PLAN.px,0,0,PLAN.px,0,0);
 const camp=!rest&&!!way.d&&way.rooms.some(r=>r.no===way.stops[i].r&&/milestone|entrance/.test(r.type));
 planLight(c,V,{land,dusk,lit,mask:light},x,y,Math.max(8,way.stops[i].l),out,camp); }
/** Bring the picture to the open stop: at once on a new page and more than a stop back, else the lantern walks there. */
function wayPaint(){ const cv=/** @type {HTMLCanvasElement|null} */($('#modal-root .way-land')),way=wayOf(archSel()); if(!cv||!way)return;
 const V=wayPlan(way),to=wayAt(way),key=[G.cid,way.w,V.W,way.stops.length,!!vSnowReady()].join(),run=++_way.run,
  fresh=_way.key!==key||_way.cv!==cv;
 if(_way.key!==key){ wayLandNew(way,V); _way.key=key; } _way.cv=cv;
 if(fresh||reducedMotion()||_way.at===to||_way.at>to+1){ _way.at=to; wayDraw(way,V,cv); return; }
 const from=_way.at,t0=performance.now(),ms=WLAND.ms*Math.min(2,Math.sqrt(Math.abs(to-from)));
 requestAnimationFrame(function step(now){ if(run!==_way.run||!cv.isConnected)return; const p=clamp((now-t0)/ms,0,1),e=p*p*(3-2*p);
  _way.at=p<1?from+(to-from)*e:to; wayDraw(way,V,cv); if(p<1)requestAnimationFrame(step); }); }
onCanvasesLost(()=>{ _way.key=''; });
