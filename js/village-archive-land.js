/* The Hollow Estate · js/village-archive-land.js
   The picture under the map of an expedition (js/village-archive-way.js). The road and the summit: the snow, spruces and road of the
   road map (js/expedition-map-land.js). A house, a prison, a mine: a floor plan. It lies in the dusk, and the lantern of the party lights
   it up along the way walked. The land is painted once for a way, only the light moves.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const WLAND={px:2,steps:16,ms:850,dusk:'rgba(7,11,20,.66)',dark:'rgba(9,8,8,.6)'};
/** Floors of the places inside: colours, the joints of the floor, and how round a room is hewn. */
const WFLOOR={estate:{wall:'#8a7657',floor:'#5a4130',line:'rgba(24,14,9,.6)',way:'#4a3527',round:2,joint:'boards'},
 prison:{wall:'#7d8187',floor:'#4b4d50',line:'rgba(16,18,22,.6)',way:'#3c3e41',round:2,joint:'flags'},
 mine:{wall:'#6f6153',floor:'#4a4038',line:'rgba(18,14,11,.55)',way:'#3a322b',round:15,joint:'rock'}};
/** What is painted now: the land in full light and in the dusk, the light on it, and where on the way the lantern stands. */
const _way={key:'',land:/** @type {HTMLCanvasElement|null} */(null),dusk:/** @type {HTMLCanvasElement|null} */(null),
 lit:/** @type {HTMLCanvasElement|null} */(null),mask:/** @type {HTMLCanvasElement|null} */(null),maskAt:-1,
 cv:/** @type {HTMLCanvasElement|null} */(null),at:0,run:0};
const wayOutside=way=>!!way.d||place(missionById(way.m)).narr==='summit';

/* ---- the lines ---- */
/** The way between two rooms as points. On the road it leaves and arrives in the direction of its row, down at a camp in the bend. */
function wayPoints(way,V,a,b){ const deep=n=>way.d?way.rooms.find(r=>r.no===n).depth||0:n;
 if(deep(a)>deep(b))return wayPoints(way,V,b,a).reverse(); // there and back on the same ground
 const p=V.at[a],q=V.at[b],n=WLAND.steps; if(way.d){ const u=V.dir[a],v=V.dir[b],k=Math.hypot(q[0]-p[0],q[1]-p[1])*.42;
  return wayBezier(p,[p[0]+u[0]*k,p[1]+u[1]*k],[q[0]-v[0]*k,q[1]-v[1]*k],q,n,a*3+b); }
 if(wayOutside(way)){ const mx=(p[0]+q[0])/2; return wayBezier(p,[mx,p[1]],[mx,q[1]],q,n,a+b); }
 return wayEven(wayHall(p,q,V),n); }
/** A passage: straight through the walls that face each other, else round one corner. */
function wayHall(p,q,V){ const [x1,y1]=p,[x2,y2]=q,mx=(x1+x2)/2,my=(y1+y2)/2; if(Math.abs(x2-x1)<V.rw-16)return [p,[mx,y1],[mx,y2],q];
 if(Math.abs(y2-y1)<V.rh-12)return [p,[x1,my],[x2,my],q]; return [p,[x2,y1],q]; }
/** A curve with the small bends of a real road. */
function wayBezier(p,c1,c2,q,n,seed){ return Array.from({length:n+1},(_,i)=>{ const t=i/n,u=1-t,
 s=Math.sin(Math.PI*t)*Math.sin(t*5+seed*1.7)*2.6,
  f=k=>u*u*u*p[k]+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t*t*t*q[k]; return [f(0)+s*.4,f(1)+s]; }); }
/** Points at even steps along a bent line. */
function wayEven(list,n){ const len=[0]; list.slice(1).forEach((p,i)=>len.push(len[i]+Math.hypot(p[0]-list[i][0],p[1]-list[i][1])));
 const all=len[len.length-1]||1; return Array.from({length:n+1},(_,k)=>{ const d=all*k/n; let i=1; while(i<list.length-1&&len[i]<d)i++;
  const t=(d-len[i-1])/((len[i]-len[i-1])||1),a=list[i-1],b=list[i]; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }); }

/* ---- the land ---- */
function wayCanvas(V){ const cv=document.createElement('canvas'); cv.width=V.W*WLAND.px; cv.height=Math.round(V.H*WLAND.px);
 const c=cv.getContext('2d'); c.scale(WLAND.px,WLAND.px); return {cv,c}; }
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
/** The outline of a room: straight walls, or hewn in rock. */
function wayRoomPath(c,x,y,w,h,F,seed){ c.beginPath(); if(F.joint!=='rock'){ c.roundRect(x-w/2,y-h/2,w,h,F.round); return; }
 const r=villageRng(seed*97+3),P=Array.from({length:12},(_,i)=>{ const a=i/12*6.283,k=.86+r()*.26;
  return [x+Math.cos(a)*w*.56*k,y+Math.sin(a)*h*.6*k]; });
 P.forEach((p,i)=>{ const q=P[(i+1)%12],m=[(p[0]+q[0])/2,(p[1]+q[1])/2]; if(!i)c.moveTo((P[11][0]+p[0])/2,(P[11][1]+p[1])/2);
  c.quadraticCurveTo(p[0],p[1],m[0],m[1]); }); c.closePath(); }
/** Boards, flagstones or loose rock inside the room that is clipped now, and the shadow of its walls. */
function wayFloor(c,x,y,w,h,F,seed){ const r=villageRng(seed*31+7),x0=x-w/2,y0=y-h/2,x1=x+w/2,y1=y+h/2; c.strokeStyle=F.line;
 c.lineWidth=.7;
 if(F.joint==='boards')for(let v=y0;v<y1;v+=5.5){ c.fillStyle=`rgba(${r()<.5?'255,206,150':'0,0,0'},${.03+r()*.07})`;
  c.fillRect(x0,v,w,5.5);
  c.beginPath(); c.moveTo(x0,v); c.lineTo(x1,v); const u=x0+w*(.15+r()*.7); c.moveTo(u,v); c.lineTo(u,v+5.5); c.stroke(); }
 else if(F.joint==='flags')for(let v=y0,k=0;v<y1;v+=11,k++)for(let u=x0-(k%2)*8;u<x1;u+=16){
  c.fillStyle=`rgba(${r()<.5?'210,220,235':'0,0,0'},${.02+r()*.09})`; c.fillRect(u,v,16,11); c.strokeRect(u,v,16,11); }
 else for(let i=0;i<14;i++){ const a=x0+r()*w,b=y0+r()*h; c.fillStyle=`rgba(${r()<.5?'214,190,160':'0,0,0'},.13)`;
  c.beginPath(); c.ellipse(a,b,2+r()*5,1+r()*2.4,r(),0,6.283); c.fill(); }
 for(const [gx,gy,hx,hy] of [[x0,y0,x0,y0+14],[x0,y0,x0+9,y0],[x1,y0,x1-6,y0]]){ const g=c.createLinearGradient(gx,gy,hx,hy);
  g.addColorStop(0,'rgba(0,0,0,.62)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x0-8,y0-8,w+16,h+16); } }
/** What a room of the house has on its floor: a runner in the hall, a carpet in most of the others. */
function wayCarpet(c,x,y,w,h,r){ if(r.no%3===1)return; const a=w*.66,b=h*.56,k=r.type==='entrance'?'#5c1f22':['#4b2230','#243a44',
 '#4a2a1e'][r.no%4%3];
 c.fillStyle=k; c.fillRect(x-a/2,y-b/2,a,b); c.strokeStyle='rgba(214,176,110,.5)'; c.lineWidth=.9;
  c.strokeRect(x-a/2+2.4,y-b/2+2.4,a-4.8,b-4.8); }
function wayIndoor(c,way,V){ const F=WFLOOR[place(missionById(way.m)).narr]||WFLOOR.estate,box=r=>[...V.at[r.no],V.rw,V.rh];
 c.fillStyle='#14110f'; c.fillRect(0,0,V.W,V.H); const rnd=villageRng(41);
 for(let i=0;i<40;i++)vBrush(c,rnd()*V.W,rnd()*V.H,20+rnd()*50,i%2?'96,82,66':'0,0,0',.06+rnd()*.07); // bare rock and earth round the walls
 const halls=V.doors.map(([a,b])=>wayHall(...(a<b?[V.at[a],V.at[b]]:[V.at[b],V.at[a]]),V)); c.lineCap='butt'; c.lineJoin='miter';
 for(const [w,ink] of [[18,'rgba(0,0,0,.55)'],[14.5,F.wall],[10,F.way]])for(const p of halls){ c.strokeStyle=ink; c.lineWidth=w;
  c.beginPath();
  p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); }
 for(const r of way.rooms){ const [x,y,w,h]=box(r); wayRoomPath(c,x,y,w,h,F,r.no); c.lineWidth=9; c.strokeStyle='rgba(0,0,0,.55)';
  c.stroke();
  c.lineWidth=4.6; c.strokeStyle=F.wall; c.stroke(); c.fillStyle=F.floor; c.fill(); c.save(); c.clip(); wayFloor(c,x,y,w,h,F,r.no);
  if(F.joint==='boards')wayCarpet(c,x,y,w,h,r); c.restore(); }
 for(const p of halls)wayDoors(c,p,V,F); }
/** The openings in the walls where a passage meets its two rooms. */
function wayDoors(c,p,V,F){ if(F.joint==='rock')return; for(const [a,b] of [[p[0],p.slice(1)],[p[p.length-1],p.slice(0,-1).reverse()]]){
  let q=a; for(const n of b){ const dx=n[0]-q[0],dy=n[1]-q[1],ex=a[0]+Math.sign(dx)*V.rw/2,ey=a[1]+Math.sign(dy)*V.rh/2;
   if(dx&&Math.abs(n[0]-a[0])>=V.rw/2){ c.fillStyle=F.way; c.fillRect(ex-3,q[1]-5,6,10); break; }
   if(dy&&Math.abs(n[1]-a[1])>=V.rh/2){ c.fillStyle=F.way; c.fillRect(q[0]-5,ey-3,10,6); break; } q=n; } } }
function wayLandNew(way,V){ const land=wayCanvas(V),dusk=wayCanvas(V),out=wayOutside(way); vTreeCache();
 if(out)wayOutdoor(land.c,way,V); else wayIndoor(land.c,way,V);
 dusk.c.drawImage(land.cv,0,0,V.W,V.H); dusk.c.fillStyle=out?WLAND.dusk:WLAND.dark; dusk.c.fillRect(0,0,V.W,V.H);
 Object.assign(_way,{land:land.cv,dusk:dusk.cv,lit:wayCanvas(V).cv,mask:wayCanvas(V).cv,maskAt:-1}); }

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
 const x=a[0]+(b[0]-a[0])*(f%1),y=a[1]+(b[1]-a[1])*(f%1),light=way.stops[i].l,far=(out?44:40)+light*(out?.5:.3);
 const l=lit.getContext('2d'),lay=(c,im)=>c.drawImage(im,0,0,V.W,V.H); l.globalCompositeOperation='source-over'; l.clearRect(0,0,V.W,V.H);
  lay(l,mask);
 if(rest)leg(l,i+1,rest); dab(l,[x,y],far,1); dab(l,[x,y],far*.7,.8); l.globalCompositeOperation='source-in'; lay(l,land);
 l.globalCompositeOperation='source-atop'; vBrush(l,x,y,far*1.1,'255,176,96',.12+light*.002);
 const c=cv.getContext('2d'); c.setTransform(WLAND.px,0,0,WLAND.px,0,0); lay(c,dusk); lay(c,lit);
 const camp=!rest&&out&&way.rooms.some(r=>r.no===way.stops[i].r&&/milestone|entrance/.test(r.type));
 c.save(); c.translate(x+(camp?17:0),y+(camp?9:0)); c.scale(...(out?[.92,.92]:[.72,.72])); c.fillStyle='rgba(4,7,12,.5)'; c.beginPath();
  c.ellipse(1,16,13,3.6,0,0,6.283); c.fill();
 lanternBody(c,0,0,clamp(light/100,.12,1),0,true); c.restore(); }
/** Bring the picture to the open stop: at once on a new page, else the lantern walks there. */
function wayPaint(){ const cv=/** @type {HTMLCanvasElement|null} */($('#modal-root .way-land')),way=wayOf(archSel()); if(!cv||!way)return;
 const V=wayPlan(way),to=wayAt(way),key=[G.cid,way.w,V.W,way.stops.length,!!vSnowReady()].join(),run=++_way.run,
  fresh=_way.key!==key||_way.cv!==cv;
 if(_way.key!==key){ wayLandNew(way,V); _way.key=key; } _way.cv=cv;
 if(fresh||reducedMotion()||_way.at===to){ _way.at=to; wayDraw(way,V,cv); return; }
 const from=_way.at,t0=performance.now(),ms=WLAND.ms*Math.min(2,Math.sqrt(Math.abs(to-from)));
 requestAnimationFrame(function step(now){ if(run!==_way.run||!cv.isConnected)return; const p=clamp((now-t0)/ms,0,1),e=p*p*(3-2*p);
  _way.at=p<1?from+(to-from)*e:to; wayDraw(way,V,cv); if(p<1)requestAnimationFrame(step); }); }
onCanvasesLost(()=>{ _way.key=''; });
