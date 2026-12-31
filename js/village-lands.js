/* The Hollow Estate · js/village-lands.js
   How the Mountain Road looks on the village map as it goes on: the land of each region (TUNE.exterior.regions) between two camps,
   painted into the ground as far as the party has been, and the camps, no two neighbours alike, the furthest one the liveliest.
   Nothing names a region. Purely cosmetic (no game RNG). Pictures: dev/make_lands.py, dev/make_camps.py.
   Classic script (not a module): loaded after village-wilds.js. */
'use strict';
/* ---- The land ---- */
/** The pieces on assets/v-lands.webp: [x, y, w, h], with VLAND_PAD px around each for its own shadow (printed by dev/make_lands.py). */
const VLAND_SHEET={hut:[0,0,263,239],column:[263,0,156,191],dome:[419,0,378,174],cliff:[0,239,193,175],crag:[193,239,246,164],
 chapel:[439,239,118,149],grave:[557,239,69,93]};
const VLAND_PAD=12;
/** What a region shows. wash: its colour on the snow; at: the stretch (after that camp) with its ONE landmark, in a clearing of its
 *  own at the forest's edge; set: the landmark and at most two plain things with it, [name, cells right, cells back, width in
 *  cells] (the same on the screen whichever way the road runs). Everything else is open snow (owner: anything more is too busy,
 *  and a big piece seen twice looks cheap). Drawn rather than painted: pool (ice), reeds, dead (a bare tree). */
const VLANDS={
 woods:{wash:'92,74,58',at:4,set:[['hut',.05,.25,1.3]]},
 bog:{wash:'62,86,78',at:7,set:[['pool',0,0,1.8],['reeds',-.8,-.15,.34],['dead',.8,.5,.72]]},
 quarry:{wash:'70,80,94',at:10,set:[['crag',0,.3,1.95]]},
 graves:{wash:'66,72,98',at:13,set:[['chapel',.1,.3,.82],['grave',-.55,-.1,.27]]},
 ridge:{wash:'84,98,120',at:16,set:[['cliff',0,.25,1.5]]},
 water:{wash:'58,92,112',at:18,set:[['pool',0,0,2.1]]},
 steps:{wash:'74,82,96',at:20,set:[['column',0,.2,.95]]},
 pass:{wash:'70,78,102',at:22,set:[['dead',-.3,.3,.8],['grave',.2,0,.28]]},
 heights:{wash:'112,130,156',at:24,set:[['dome',0,.25,2.4]]}};
/** The region of the road between camp k and the next ('' = the fields before the woods). */
const vLandOf=k=>TUNE.exterior.regions.reduce((id,r)=>r.from<=k?r.id:id,'');
/** The sheet; null while it is still coming (then the ground is painted again: villageTerrainKey). */
const vLandsReady=()=>picOf('assets/v-lands.webp',vSnowCame);
/** The place of the landmark after camp k: [u, v] on the side of the road where nothing else is (null = none here).
 *  STATIC, like a location's clearing: the forest is open there whether or not anybody has been so far. */
function vLandSpot(portrait,k){ if(VLANDS[vLandOf(k)]?.at!==k)return null;
 const g={portrait},u=vCampU(k)+V_CAMPGAP/2,first=villageHash('land'+k)%2?1:-1;
 for(const sg of [first,-first]){ const v=VMID+vRoadWave(u)+sg*VSTYLE.landSide,[x,y]=vPt(g,u,v);
  const others=[...vLocSpots(portrait),...vPlotBase(portrait).map(p=>[p.x,p.y])];
  if(!others.some(p=>Math.hypot(p[0]-x,p[1]-y)<VSTYLE.landFree)&&!vNearWay(portrait,x,y,1.3))return [u,v]; }
 return null; }
/** The landmarks that are there: only between camps the party has already walked. `flat` lies on the snow. */
function vLandItems(geo){ const out=[];
 for(let k=1;k<geo.best;k++){ const at=vLandSpot(geo.portrait,k); if(!at)continue;
  const r=villageRng(villageHash('lands'+k)),[px,py]=vPt(geo,at[0],at[1]),mir=r()<.5?-1:1;
  for(const [n,du,dv,w] of VLANDS[vLandOf(k)].set){ const x=px+du*mir,y=py-dv*.8;
   out.push({t:n==='dead'?'tree':'land',n,x,y,w,s:w,k:vLoneTree(6+((r()*3)|0)),flip:r()<.5,flat:n==='pool',sortY:y}); } }
 return out; }
/** A place on the map: a big one, a prison (its twin picture once it is empty), or only a rumour. */
function villageLocHTML(o,geo){ const cs=geo.cs,{l,disc}=o,w=(disc?o.bw:1.58)*cs,h=(disc?o.bh:2.12)*cs,open=disc&&prisonEmpty(l);
 const pic=o.art+(open?'-empty':''),n=disc?destMissions(l.id).length:0;
 const sub=open?Tx('cells empty'):disc?Txn(n,'{n} quest','{n} quests'):Tx('rumour');
 return `<button class="vloc${disc?vLocGated(l)?' gated':'':' rumour'}" data-act="${disc?'villageLoc':'villageRumour'}" data-a1="${l.id}"
  style="left:${o.x*cs-w/2}px;top:${o.y*cs-h/2}px;width:${w}px;height:${h}px;z-index:14"
  aria-label="${open?Tx('{x}, its cells empty',{x:esc(l.n)}):disc?Tx('{x}, embark',{x:esc(l.n)}):Tx('Rumour of a place beyond the road')}">
  ${disc?`<img src="assets/${pic}.webp" alt="" decoding="sync" draggable="false">${
   open?'':villageWindowsHTML(l.id,'loc')}`:villageRumourArt()}
  <span class="vl">${disc?esc(l.n):'? ? ?'}<small>${sub}</small></span></button>`; }
/** A place on the map was tapped: the Road Gate opens on it, unless it is a prison that holds nobody any more. */
function vLocOpen(id){ const l=locationById(id);
 if(l&&prisonEmpty(l))toast(Tx('{x} stands open and empty. Its prisoner walks free.',{x:l.n})); else embarkTo(id); }
/** The colour of the land on the snow of the stretches that have been walked, and the ice that lies flat on it. */
function vPaintLands(c,geo,items){
 for(let k=1;k<geo.best;k++){ const L=VLANDS[vLandOf(k)]; if(!L)continue; const r=villageRng(villageHash('wash'+k));
  for(let i=0;i<7;i++){ const u=vCampU(k)+(i+.5)/7*V_CAMPGAP,[x,y]=vPt(geo,u,VMID+vRoadWave(u)+(r()-.5)*2.6);
    vBrush(c,x,y,1.1+r()*.9,L.wash,.13); } }
 for(const d of items)if(d.flat)vPool(c,d.x,d.y,d.w); }
/** A frozen pool w cells wide, a little below the snow: no rim runs round it (owner 2026-12-31: it looked like a sticker). The far bank
 *  throws its shadow on the ice, the near one is a soft lip with gaps, the shore ice is milky and the wind has laid snow across. */
function vPool(c,x,y,w){ const r=villageRng(villageHash('pool'+x.toFixed(1)+y.toFixed(1))),n=40,f=[r()*6.3,r()*6.3,r()*6.3],h=.47;
 const at=(a,k=1)=>{ const q=.5*w*k*(.86+.09*Math.sin(2*a+f[0])+.07*Math.sin(3*a+f[1])+.04*Math.sin(5*a+f[2]));
  return [Math.cos(a)*q,Math.sin(a)*q*h]; };
 const ring=(k,dy=0)=>{ for(let i=0;i<=n;i++){ const p=at(i/n*6.2832,k); c[i?'lineTo':'moveTo'](p[0],p[1]+dy); } c.closePath(); };
 const fill=(k,col)=>{ c.beginPath(); ring(k); c.fillStyle=col; c.fill(); };
 c.save(); c.translate(x,y);
 c.save(); c.scale(1,h+.05); vBrush(c,0,0,w*.68,'38,56,80',.42); c.restore(); // the snow sinks towards it
 fill(1.05,'rgba(150,176,200,.3)'); fill(1,'rgba(118,146,170,.62)');
 c.beginPath(); ring(1); c.clip();
 const g=c.createLinearGradient(0,-w*.22,0,w*.22); g.addColorStop(0,'#27404f'); g.addColorStop(.55,'#4a6b7e'); g.addColorStop(1,'#7d9bad');
 c.globalAlpha=.5; fill(.95,g); fill(.86,g); c.globalAlpha=1; vPoolIce(c,w,r);
 c.beginPath(); ring(1.02); ring(1,w*.036); c.fillStyle='rgba(12,22,36,.5)'; c.fill('evenodd'); // the far bank's shadow
 c.restore(); c.save(); c.translate(x,y); c.lineCap='round'; // the near bank, lit, in three uneven pieces
 for(const [a,b,t] of [[.35,1.15,.02],[1.35,2.1,.028],[2.3,2.75,.018]]){ c.beginPath(); const s=(r()-.5)*.2;
  for(let i=0;i<=10;i++){ const p=at(a+s+(b-a)*i/10,1.02); c[i?'lineTo':'moveTo'](p[0],p[1]); }
  c.strokeStyle='rgba(222,235,249,.5)'; c.lineWidth=t; c.stroke(); }
 c.restore(); }
/** On the ice: one crack that branches, and thin snow the wind has laid across it, thicker by the shore. */
function vPoolIce(c,w,r){ let x=-w*(.1+r()*.12),y=w*(r()-.6)*.07; const a=-.15+r()*.4,main=[[x,y]];
 const line=(p,wd,al)=>{ c.strokeStyle=`rgba(206,226,240,${al})`; c.lineWidth=wd; c.lineJoin='round'; 
  c.beginPath(); p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0],q[1])); c.stroke(); };
 for(let i=0;i<5;i++){ const b=a+(r()-.5)*1.3; x+=Math.cos(b)*w*.085; y+=Math.sin(b)*w*.045; main.push([x,y]); }
 line(main,.013,.5);
 for(const [i,s] of [[1,-1],[3,1]]){ const [p,q]=main[i];
  line([[p,q],[p+w*.035,q+s*w*.03],[p+w*(.06+r()*.05),q+s*w*.075]],.009,.38); }
 for(const [dx,dy,q,al] of [[-.34,.1,.24,.5],[.3,-.06,.2,.42],[.12,.13,.3,.46],[-.12,-.12,.16,.26]]){ // drifts, as on the snow around
  const X=dx*w+(r()-.5)*w*.08,Y=dy*w+(r()-.5)*w*.03,l=q*w,t=w*(.018+r()*.012);
  c.fillStyle=`rgba(196,212,230,${al})`; c.beginPath(); c.moveTo(X-l,Y); c.quadraticCurveTo(X-l*.2,Y-t*2.2,X+l,Y+t*.4);
  c.quadraticCurveTo(X+l*.1,Y+t*1.8,X-l,Y); c.fill(); } }
/** One standing piece of the land, its foot at (x, y); its shadow is a part of the picture. */
function vLandPiece(c,d){ if(d.flat)return;
 if(d.n==='reeds'){ const r=vSpotRng(d.x,d.y); for(let i=0;i<3;i++)vBush(c,d.x+(i-1)*.12,d.y+(i%2)*.05,d.w*(.8+r()*.4),r,true); return; }
 const P=VLAND_SHEET[d.n],im=vLandsReady(); if(!P||!im)return; const q=d.w/(P[2]-2*VLAND_PAD); // cells a pixel
 c.save(); c.translate(d.x,d.y); if(d.flip)c.scale(-1,1);
 c.drawImage(im,P[0],P[1],P[2],P[3],-P[2]*q/2,-(P[3]-VLAND_PAD)*q,P[2]*q,P[3]*q); c.restore(); }

/* ---- The camps ---- */
/** What stands in camp 1, 2, 3 ... (then again), '<' = the other way round: neighbours never look alike. */
const VCAMP_LOOK=['chest','sacks<','tents','chest<','coach','sacks','tents<','coach<'];
/** A camp. Nobody has been there yet: cold. The furthest one is the liveliest: a tall fire, a banner, a man on watch. The fires of
 *  those left behind burn low. */
function villageCampArt(k,best){ const look=VCAMP_LOOK[(k-1)%VCAMP_LOOK.length],n=look.replace('<',''),cold=k>best;
 const art=`<img class="vcamp-art" src="assets/v-camp-${n}${cold?'-cold':''}.webp" alt="" decoding="sync" draggable="false">`,
  cls=look===n?'':' flip';
 if(cold)return `<span class="vcamp-in${cls}">${art}</span>`;
 const last=k===best,near=best-k<2,fire='<img class="vcamp-fire" src="assets/v-camp-fire.webp" alt="" decoding="sync" draggable="false">';
 const flag=last?'<i class="vcamp-flag"><i></i></i>':'',smoke=near?'<i class="vsmoke vcs"></i>':'';
 return `<span class="vcamp-in${cls}${last?' last':near?'':' low'}">${flag}${art}<i class="vcamp-glow"></i>${fire}${smoke}</span>`
  +(last?`<i class="vcamp-watch${cls}">${villageWalkerSVG('watch',VWALK_CLOAKS[5],1)}</i>`:''); }
