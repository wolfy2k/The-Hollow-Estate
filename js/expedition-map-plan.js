/* The Hollow Estate · js/expedition-map-plan.js
   The map of a house, a prison, a mine and the summit. Inside it is a floor plan, on the summit the ridge itself: forest at its foot, bare
   crags above. It all lies in the dusk; what the party has seen is lit, and its own lantern stands where it is.
   The painting of the place is shared with the Archive (js/village-archive-land.js). It is painted once an expedition, ahead and in small
   steps (planMapAhead); a new state only lays the light on it again.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The drawing: its width, px of canvas to one of it, and the dusk over what is not lit (out of doors, inside). */
const PLAN={w:400,px:2,out:'rgba(7,11,20,.66)',in:'rgba(9,8,8,.62)'};
/** Floors of the places inside: walls, floor, its joints, the floor of the passages; how it is laid. */
const PLAN_FLOOR={estate:{wall:'#8a7657',floor:'#5a4130',line:'rgba(24,14,9,.6)',way:'#4a3527',joint:'boards'},
 prison:{wall:'#7d8187',floor:'#4b4d50',line:'rgba(16,18,22,.6)',way:'#3c3e41',joint:'flags'},
 mine:{wall:'#6f6153',floor:'#4a4038',line:'rgba(18,14,11,.55)',way:'#3a322b',joint:'rock'}};
const planFloor=narr=>PLAN_FLOOR[narr]||PLAN_FLOOR.estate;

/* ---- where everything lies ---- */
/** The rooms ({no,x,y}) on a drawing W wide: {W,H, at: number -> [x,y], rw, rh: the size of a room}. The rooms of a map stand a little out
    of line (genMap); a plan keeps less than half of that, so that they can be larger. */
function planLay(rooms,W,out){ const flat=v=>out?v:Math.round(v)+(v-Math.round(v))*.45,P=W>500?W/9:48,top=out?50:42;
 const xs=rooms.map(r=>flat(r.x||0)),ys=rooms.map(r=>flat(r.y||0)),x0=Math.min(...xs),y0=Math.min(...ys),at={};
 const w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,sx=Math.min((W-2*P)/(w||1),W>500?135:110),sy=Math.min(sx*1.15,82),off=(W-w*sx)/2;
 rooms.forEach((r,i)=>{ at[r.no]=[off+(xs[i]-x0)*sx,top+(ys[i]-y0)*sy]; });
 return {W,H:Math.round(2*top+h*sy),at,...planRoomSize(rooms.map(r=>at[r.no]))}; }
/** The size of a room: as large as leaves a passage between any two. */
function planRoomSize(list){ let rw=74,rh=46;
 list.forEach(([x,y],i)=>list.slice(0,i).forEach(([a,b])=>{ const dx=Math.abs(x-a),dy=Math.abs(y-b);
  if(dx>=dy*1.2)rw=Math.min(rw,dx-14); else rh=Math.min(rh,dy-14); })); return {rw:Math.max(30,rw),rh:Math.max(28,rh)}; }
/** A passage: straight through the walls that face each other, else slanting;
 round a corner it would seem to lead through the room there. */
function planHall(p,q,V){ const [x1,y1]=p,[x2,y2]=q,mx=(x1+x2)/2,my=(y1+y2)/2; if(Math.abs(x2-x1)<V.rw-14)return [p,[mx,y1],[mx,y2],q];
 if(Math.abs(y2-y1)<V.rh-12)return [p,[x1,my],[x2,my],q]; return [p,q]; }
/** A curve with the small bends of a real road. */
function planBend(p,c1,c2,q,n,seed){ return Array.from({length:n+1},(_,i)=>{ const t=i/n,u=1-t,
 s=Math.sin(Math.PI*t)*Math.sin(t*5+seed*1.7)*2.6,f=k=>u*u*u*p[k]+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t*t*t*q[k]; return [f(0)+s*.4,f(1)+s]; }); }
/** A trail on the ridge. */
function planTrail(p,q,seed,n=16){ const k=.34,dx=(q[0]-p[0])*k,dy=(q[1]-p[1])*k,s=seed%2?.35:-.35;
 return planBend(p,[p[0]+dx-dy*s,p[1]+dy+dx*s],[q[0]-dx+dy*s,q[1]-dy-dx*s],q,n,seed); }

/* ---- a house, a prison, a mine ---- */
/** The outline of a room: straight walls, or hewn in rock. */
function planRoom(c,x,y,w,h,F,seed){ c.beginPath(); if(F.joint!=='rock'){ c.roundRect(x-w/2,y-h/2,w,h,2); return; }
 const r=villageRng(seed*97+3),P=Array.from({length:12},(_,i)=>{ const a=i/12*6.283,k=.86+r()*.26;
  return [x+Math.cos(a)*w*.56*k,y+Math.sin(a)*h*.6*k]; });
 P.forEach((p,i)=>{ const q=P[(i+1)%12],m=[(p[0]+q[0])/2,(p[1]+q[1])/2]; if(!i)c.moveTo((P[11][0]+p[0])/2,(P[11][1]+p[1])/2);
  c.quadraticCurveTo(p[0],p[1],m[0],m[1]); }); c.closePath(); }
/** Boards, flagstones or loose rock inside the room that is clipped now, and the shadow of its walls. */
function planBoards(c,x,y,w,h,F,seed){ const r=villageRng(seed*31+7),x0=x-w/2,y0=y-h/2,x1=x+w/2,y1=y+h/2;
 const tint=(rgb,a,b)=>{ c.fillStyle=`rgba(${r()<.5?rgb:'0,0,0'},${a+r()*b})`; }; c.strokeStyle=F.line; c.lineWidth=.7;
 if(F.joint==='boards')for(let v=y0;v<y1;v+=5.5){ tint('255,206,150',.03,.07); c.fillRect(x0,v,w,5.5);
  c.beginPath(); c.moveTo(x0,v); c.lineTo(x1,v); const u=x0+w*(.15+r()*.7); c.moveTo(u,v); c.lineTo(u,v+5.5); c.stroke(); }
 else if(F.joint==='flags')for(let v=y0,k=0;v<y1;v+=11,k++)for(let u=x0-(k%2)*8;u<x1;u+=16){
  tint('210,220,235',.02,.09); c.fillRect(u,v,16,11); c.strokeRect(u,v,16,11); }
 else for(let i=0;i<14;i++){ tint('214,190,160',.13,0); c.beginPath(); c.ellipse(x0+r()*w,y0+r()*h,2+r()*5,1+r()*2.4,r(),0,6.283);
  c.fill(); }
 for(const [gx,gy,hx,hy] of [[x0,y0,x0,y0+14],[x0,y0,x0+9,y0],[x1,y0,x1-6,y0]]){ const g=c.createLinearGradient(gx,gy,hx,hy);
  g.addColorStop(0,'rgba(0,0,0,.62)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x0-8,y0-8,w+16,h+16); } }
/** A carpet, in most rooms of a house: by the number of the room, never by what waits in it (the plan must not tell). */
function planCarpet(c,x,y,w,h,r){ if(r.no%3===1)return; const a=w*.66,b=h*.56,k=r.no?['#4b2230','#243a44','#4a2a1e'][r.no%4%3]:'#5c1f22';
 c.fillStyle=k; c.fillRect(x-a/2,y-b/2,a,b); c.strokeStyle='rgba(214,176,110,.5)'; c.lineWidth=.9;
 c.strokeRect(x-a/2+2.4,y-b/2+2.4,a-4.8,b-4.8); }
/** The whole floor plan. First all that is dark, then all walls, then all floors: so every passage opens into its rooms by itself. */
function* planHouse(c,V,rooms,halls,F){ c.fillStyle='#14110f'; c.fillRect(0,0,V.W,V.H); const rnd=villageRng(41);
 for(let i=0;i<40;i++)vBrush(c,rnd()*V.W,rnd()*V.H,20+rnd()*50,i%2?'96,82,66':'0,0,0',.06+rnd()*.07); // the earth round the walls
 yield; c.lineCap='butt'; c.lineJoin='miter';
 const line=(p,w,ink)=>{ c.strokeStyle=ink; c.lineWidth=w; c.beginPath();
  p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); };
 const each=(w,ink)=>{ for(const r of rooms){ planRoom(c,...V.at[r.no],V.rw,V.rh,F,r.no); c.lineWidth=w; c.strokeStyle=ink; c.stroke(); } };
 for(const [hall,room,ink] of [[18,9,'rgba(0,0,0,.55)'],[14.5,4.6,F.wall]]){ for(const p of halls)line(p,hall,ink); each(room,ink); }
 for(const p of halls){ line(p,10,F.way); line(p,1,F.line); } yield;
 for(const r of rooms){ const [x,y]=V.at[r.no]; planRoom(c,x,y,V.rw,V.rh,F,r.no); c.fillStyle=F.floor; c.fill(); c.save(); c.clip();
  planBoards(c,x,y,V.rw,V.rh,F,r.no); if(F.joint==='boards')planCarpet(c,x,y,V.rw,V.rh,r); c.restore(); yield; } }

/* ---- the summit ---- */
/** A crag: the side in the moonlight, the side in the shade, snow on its head. In village cells. */
function planCrag(c,x,y,w,h,r){ const tip=x-w*.08+(r()-.5)*w*.2,rib=x+w*(.02+r()*.14),poly=(ink,...p)=>{ c.fillStyle=ink; c.beginPath();
  p.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b)); c.closePath(); c.fill(); };
 poly('rgba(20,30,46,.4)',[x-w*.4,y],[x+w*.85,y+.1],[x+w*.45,y-h*.2]);
 poly('#5d6d84',[x-w/2,y],[x-w*.3,y-h*.48],[tip,y-h],[rib,y-h*.4],[rib-w*.05,y]);
 poly('#2c394d',[rib-w*.05,y],[rib,y-h*.4],[tip,y-h],[x+w*.28,y-h*.52],[x+w/2,y]);
 poly('#e4ecf5',[x-w*.3,y-h*.48],[tip,y-h],[rib,y-h*.55],[tip-w*.05,y-h*.62],[x-w*.18,y-h*.42]);
 poly('#93a5bd',[tip,y-h],[x+w*.28,y-h*.52],[x+w*.16,y-h*.56],[rib,y-h*.55]); }
/** The ridge: snow, trodden trails, crags in the heights, the last spruces at its foot. ways: lists of points. */
function* planRidge(c,V,rooms,ways){ const S=ROADMAP.cell,W=V.W/S,H=V.H/S,
 cells=ways.map(p=>p.map(([x,y])=>[x/S,y/S]));
 const stops=rooms.map(r=>V.at[r.no].map(v=>v/S)),pts=[...cells.flat(),...stops]; c.save(); c.scale(S,S); landSnow(c,W,H); yield;
 for(const p of cells){ vStrokePoly(c,p,.3,'rgba(232,242,252,.4)',-.02,-.03); vStrokePoly(c,p,.22,'rgba(62,82,108,.5)'); }
 landWays(c,cells.map(p=>({cells:p,turn:true}))); yield;
 const tree=x=>H*.66+Math.sin(x*1.3)*.35+Math.sin(x*.5+2)*.3,free=(x,y,d)=>!pts.some(p=>Math.hypot(p[0]-x,(p[1]-y)*1.2)<d);
 for(let j=0;j*.55<H;j++){ const row=/** @type {any[]} */([]);
  for(let i=0;i*.8<W+.5;i++){ const r=villageRng(i*6151+j*9973+11),x=i*.8+(r()-.5)*.6,
   y=j*.55+.4+(r()-.5)*.3,w=.7+r()*.8,h=.45+r()*.75; if(y>tree(x)-.1||r()<.34||!free(x,y-h*.35,.5+w*.28)||!free(x,y,.4))continue;
   row.push([x,y,w,h,r]); }
  row.sort((a,b)=>a[1]-b[1]).forEach(([x,y,w,h,r])=>planCrag(c,x,y,w,h,r)); yield; }
 yield* landForest(c,W,H,cells.map(p=>({cells:p})),stops,(x,y)=>y>tree(x)); c.restore(); }

/* ---- the light on it ---- */
function planCanvas(V){ const cv=document.createElement('canvas'); cv.width=V.W*PLAN.px; cv.height=Math.round(V.H*PLAN.px);
 const c=cv.getContext('2d'); c.scale(PLAN.px,PLAN.px); return {cv,c}; }
/** The same place in the dusk. */
function planDusk(land,V,out){ const {cv,c}=planCanvas(V); c.drawImage(land,0,0,V.W,V.H); c.fillStyle=out?PLAN.out:PLAN.in;
 c.fillRect(0,0,V.W,V.H); return cv; }
/** Lay the light on the place: `mask` is where it falls, the lantern of `light` percent stands at [x,y]. */
function planLight(c,V,{land,dusk,lit,mask},x,y,light,out,beside=false){
 const l=lit.getContext('2d'),lay=(q,im)=>q.drawImage(im,0,0,V.W,V.H);
 const far=(out?44:40)+light*(out?.5:.3); l.globalCompositeOperation='source-over'; l.clearRect(0,0,V.W,V.H); lay(l,mask);
 vBrush(l,x,y,far,'0,0,0',1); vBrush(l,x,y,far*.7,'0,0,0',.8); l.globalCompositeOperation='source-in'; lay(l,land);
 l.globalCompositeOperation='source-atop'; if(light)vBrush(l,x,y,far*1.1,'255,176,96',.12+light*.002); lay(c,dusk); lay(c,lit);
 c.save(); c.translate(x+(beside?17:0),y+(beside?9:0)); c.scale(...(out?[.92,.92]:[.78,.78])); c.fillStyle='rgba(4,7,12,.5)';
 c.beginPath(); c.ellipse(1,16,13,3.6,0,0,6.283); c.fill(); lanternBody(c,0,0,clamp(light/100,0,1),0,true); c.restore(); }

/* ---- the map of this expedition ---- */
/** The place painted, for which expedition, and the last picture with its light. */
const _plan={key:'',land:/** @type {HTMLCanvasElement|null} */(null),dusk:/** @type {HTMLCanvasElement|null} */(null),
 lit:/** @type {HTMLCanvasElement|null} */(null),mask:/** @type {HTMLCanvasElement|null} */(null),
 cv:/** @type {HTMLCanvasElement|null} */(null),lightKey:''};
function planView(){ const out=summitOn(),rooms=EXP.map.rooms.map(r=>({no:r.id,x:r.x,y:r.y})),V=planLay(rooms,PLAN.w,out);
 return {...V,out,rooms,ways:EXP.map.edges.map(/** @param {number[]} e */([a,b])=>out?planTrail(V.at[a],V.at[b],a+b):planHall(V.at[a],
  V.at[b],V))}; }
const planKey=()=>[EXP.missionId,EXP.lookSeed,EXP.map.rooms.map(r=>r.x.toFixed(2)).join(),summitOn()&&!!vSnowReady()].join('|');
function* planSteps(V,key){ if(V.out){ vTreeCache(); yield; } const land=planCanvas(V);
 yield* V.out?planRidge(land.c,V,V.rooms,V.ways):planHouse(land.c,V,V.rooms,V.ways,planFloor(place().narr)); yield;
 return Object.assign(_plan,{key,land:land.cv,dusk:planDusk(land.cv,V,V.out),lit:planCanvas(V).cv,mask:planCanvas(V).cv,cv:null,
  lightKey:''}); }
/** The picture for the map now: the rooms walked through are lit with the ways between them, those scouted only dimly. */
function planPicture(V){ const key=planKey(); if(_plan.key!==key)runSteps(planSteps(V,key)); const R=EXP.map.rooms;
 const on=[key,EXP.room,Math.round(EXP.torch),R.map(r=>r.visited?2:doorSight(r)?1:0).join('')].join('|');
 if(_plan.cv&&_plan.lightKey===on)return _plan.cv; const m=_plan.mask.getContext('2d'),{cv,c}=planCanvas(V); m.clearRect(0,0,V.W,V.H);
 const dab=(p,r,a)=>vBrush(m,p[0],p[1],r,'0,0,0',a);
 for(const r of R){ const p=V.at[r.id]; if(r.visited){ dab(p,V.out?46:V.rw*.9,.8); if(!V.out)dab(p,V.rw*.72,.8); }
  else if(doorSight(r))dab(p,V.out?34:V.rw*.8,.42); }
 EXP.map.edges.forEach(([a,b],i)=>{ if(R[a].visited&&R[b].visited)planEven(V.ways[i],14).forEach(p=>dab(p,V.out?30:19,V.out?.28:.4)); });
 const [x,y]=V.at[EXP.room]; planLight(c,V,/** @type {any} */(_plan),x,y,clamp(EXP.torch,0,100),V.out);
 cv.className='rm-land'; cv.setAttribute('aria-hidden','true'); _plan.lightKey=on; return _plan.cv=cv; }
/** Points at even steps along a bent line. */
function planEven(list,n){ const len=[0]; list.slice(1).forEach((p,i)=>len.push(len[i]+Math.hypot(p[0]-list[i][0],p[1]-list[i][1])));
 const all=len[len.length-1]||1; return Array.from({length:n+1},(_,k)=>{ const d=all*k/n; let i=1; while(i<list.length-1&&len[i]<d)i++;
  const t=(d-len[i-1])/((len[i]-len[i-1])||1),a=list[i-1],b=list[i]; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }); }
/** Paint the place in the pauses between frames, before anybody opens the map (js/scene-ahead.js). */
function planMapAhead(){ let it=/** @type {any} */(null),at=''; if(!EXP||isExterior()||_plan.key===planKey())return;
 aheadJob('map',ms=>{ if(!EXP||isExterior()||EXP.over||EXP.combat||scene().walking)return true;
  const key=planKey(),end=performance.now()+ms;
  if(_plan.key===key)return true; if(at!==key){ at=key; it=planSteps(planView(),key); }
  do{ if(it.next().done)return true; }while(performance.now()<end); return false; }); }
onCanvasesLost(()=>{ Object.assign(_plan,{key:'',cv:null,lightKey:''}); });

/* ---- its rooms ---- */
/** What a room shows: [mark, its name, its colour]. The map reads what the doors do (doorSight, darkKind). */
function planMark(r){ const sight=doorSight(r),m=sight===2?summitMapMark(r):null,col=k=>(EXT_SIGN_META[k]||EXT_SIGN_META.battle).col;
 if(m)return [m[0],m[1],m[0]==='⚑'?col('battle'):col('rest')]; if(sight===1){ const k=darkKind(r); return [k.ic,k.lbl,k.col]; }
 if(!sight)return ['?','','#a79f8c'];
 const names={entrance:Tx('Entrance'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:place().strong,rest:Tx('Rest'),boss:place().bossName,
  empty:summitOn()?Tx('Empty clearing'):Tx('Empty room')};
 return [{boss:'♜',battle:'⚔',curio:'✦',treasure:'◆',rest:'☾',entrance:'⌂'}[r.type]||'·',
  names[r.type]||(summitOn()?Tx('Clearing'):Tx('Room')),r.type==='entrance'?'#e8cf94':col(r.type)]; }
function planStop(r,V){ const [x,y]=V.at[r.id],here=r.id===EXP.room,go=!here&&!EXP.combat&&EXP.map.adj[EXP.room].includes(r.id);
 const [ic,lbl,col]=planMark(r);
 const done=r.cleared&&r.visited,plain=ic==='·'||ic==='⌂',sum=summitOn(),pc=(v,of)=>(v/of*100).toFixed(2)+'%';
 const state=here?Tx('you are here'):done?Tx('cleared'):r.visited?Tx('visited'):r.scouted&&doorSight(r)?Tx('scouted'):Tx('unexplored');
 const what=here?(sum?Tx('Current clearing'):Tx('Current room')):go?Tx('Walk to'):sum?Tx('Clearing'):Tx('Room');
 const face=here?'':ic==='·'?(r.visited?'':'<i class="plan-dot"></i>'):wayMark(ic);
 return `<button class="room-btn plan-stop${here?' here':''}${go?' reach':''}${r.visited?' visited':''}${done?' cleared':''}"
  data-ic="${ic}" style="left:${pc(x,V.W)};top:${pc(y,V.H)};width:${pc(V.out?42:V.rw+5,V.W)};height:${pc(V.out?42:V.rh+5,V.H)};color:${col}"
  aria-label="${what}: ${lbl?esc(lbl)+', ':''}${state}" ${go?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${face}${
   done&&!here&&!plain?'<span class="room-check">✓</span>':''}</button>`; }
/** The map window inside and on the summit. */
function renderPlanMinimap(mm){ const V=planView(),sum=V.out,round=sum||place().narr==='mine',keys=kbd('(←/→)',' ');
 mm.innerHTML=`${uiHead(place().map,{x:'toggleMap',tip:Tx('Close (M)')})}<p class="small map-intro road-intro">${
   EXP.combat?Tx('Nobody walks away from a fight. The ways on open again when it is over.')
   :sum?Tx('Tap a gold ring to walk there. Signposts work too{kbd}.',{kbd:keys})
   :round?Tx('Tap a gold ring to walk there. Doors work too{kbd}.',{kbd:keys})
   :Tx('Tap a gold frame to walk there. Doors work too{kbd}.',{kbd:keys})}</p>
  <div class="map-wrap road-map plan-map${round?' round':''}" style="aspect-ratio:${V.W}/${V.H}">${
   EXP.map.rooms.map(r=>planStop(r,V)).join('')}</div>
  <div class="map-legend">
   <span class="lg"><i class="sw here"></i>${Tx('Your lantern')}</span>
   <span class="lg"><i class="sw reach"></i>${Tx('Walk there')}</span>
   <span class="lg"><i class="sw cleared">✓</i>${Tx('Cleared')}</span>
   <span class="lg lg-icons">${mapLegend([['⚔',Tx('foes')],['✦',Tx('curio')],['◆',place().strong.toLowerCase()],
     ['☾',Tx('rest')],['♜',place().bossShort],
     ['⌂',Tx('entrance')],...summitLegend(),['?',Tx('unexplored')],...(torchBand()===1?[['✧',Tx('something glints')]]:[])])}</span>
  </div>`;
 mm.querySelector('.plan-map').prepend(planPicture(V)); }
