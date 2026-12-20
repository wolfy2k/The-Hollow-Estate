/* The Hollow Estate — Ještěd · js/village-works.js
   Worksites on the map village (docs/PLAN-WORKSITES.md): the two plots beside the road (where they are, the stake that marks one,
   the palisade round a cleared one) and, in later steps, the sites themselves, their page and their Notice Board tiles.
   Rules live in hub-works.js. Cosmetic only: the village RNG (villageRng), never the game RNG.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Plot positions in world cells, per orientation (static: they never depend on progress). `s*` = the stake, on the road edge. */
const _vPB=new Map();
function vPlotBase(portrait){ if(_vPB.has(portrait))return _vPB.get(portrait);
 const g={portrait},out=VSTYLE.plots.map(p=>{ const u=vCampU(p.camp)+p.du,rw=VMID+vRoadWave(u),sg=Math.sign(p.v);
  const [x,y]=vPt(g,u,rw+p.v),[sx,sy]=vPt(g,u,rw+p.v-sg*1.15); return {x,y,sx,sy}; });
 _vPB.set(portrait,out); return out; }
/** The plots of this layout: position, stake spot, and whether the forest there has been cleared (G.works.cleared). */
function vPlotSpots(geo){ const cl=(G&&G.works&&G.works.cleared)||[];
 return vPlotBase(geo.portrait).map((p,plot)=>({plot,...p,cleared:cl.includes(plot)})); }
/** The palisade of every cleared plot: pointed logs in an arc on the forest side (away from the road), Y-sorted with the forest. */
function vPalisadePosts(geo){ const out=[];
 vPlotSpots(geo).forEach(p=>{ if(!p.cleared)return;
  const r=villageRng(villageHash('pal'+(geo.portrait?1:0)+p.plot)),away=Math.sign(VSTYLE.plots[p.plot].v),[u0,v0]=vUV(geo,p.x,p.y);
  for(let i=0;i<=26;i++){ const a=(-1.66+i*.1277)+(r()-.5)*.05,u=u0+2.05*Math.sin(a)+(r()-.5)*.08,v=v0+away*(2.1*Math.cos(a)+(r()-.5)*.1);
   const [x,y]=vPt(geo,u,v); out.push({t:'post',x,y,s:.72+r()*.3,sortY:y}); } });
 return out; }
const worksIsSite=id=>!!(id&&TUNE.works.sites[id]);
/** Plots to light up now: every free plot while a worksite is being placed, the other cleared empty plot while one is selected. */
function worksLit(){ if(!UI.vBuild)return [];
 if(worksIsSite(UI.vPlace))return worksFreePlots();
 return worksIsSite(UI.vSel)&&!UI.vPlace?[0,1].filter(p=>worksCanMove(UI.vSel,p)):[]; }
/** Build dock status line while a worksite is being placed or is selected ('' = not about a worksite). */
function worksStatus(){ if(worksIsSite(UI.vPlace))return `Pick a plot beside the road${kbd('Esc cancels')}`;
 if(!worksIsSite(UI.vSel)||UI.vPlace)return '';
 return worksLit().length?`Tap the other plot to move the ${workName(UI.vSel)}`:`${workName(UI.vSel)} selected`; }
/** The worksite rows of the Build tray, after the houses (only once the plots are on the map). */
function worksTrayHTML(rows){ if(!worksPlotsOpen())return rows;
 return rows+Object.keys(TUNE.works.sites).map(id=>{ const W=WORKSITES[id],why=worksBuildWhy(id),tag=why||TUNE.works.sites[id].cost+'g';
  return `<button class="vplan" ${why?'disabled':`data-act="villagePick" data-a1="${id}"`}>`
   +`<img src="assets/${W.img}.webp" alt=""><b>${W.n}</b><span class="small">${tag}</span>`
   +`<span class="small vplan-d">${W.d}</span></button>`; }).join(''); }
/** The map pieces of the worksites: a stake on every plot not cleared, a lit plot while placing or moving, a built site. */
function worksMapHTML(geo){ if(!worksPlotsOpen())return ''; const lit=worksLit();
 return vPlotSpots(geo).map(p=>{ const id=worksOnPlot(p.plot);
  return id?worksSiteHTML(id,p,geo):lit.includes(p.plot)?worksLitHTML(p,geo):p.cleared?'':worksStakeHTML(p,geo); }).join(''); }
function worksStakeHTML(p,geo){ const cs=geo.cs,w=cs*1.1,h=cs*1.38;
 return `<button class="vstake" data-act="hubBuild" data-plot="${p.plot}" aria-label="A plot for a worksite, plot ${p.plot+1}"
  style="left:${p.sx*cs-w/2}px;top:${p.sy*cs-h*.84}px;width:${w}px;height:${h}px">${vStake()}</button>`; }
/** A plot lit for placing or moving: tap it to build (or move) here. */
function worksLitHTML(p,geo){ const cs=geo.cs,w=VSTYLE.plotW*cs*.8,h=VSTYLE.plotH*cs*.5,mv=!worksIsSite(UI.vPlace);
 const say=mv?'Move the '+workName(UI.vSel||'')+' to':'Build on';
 return `<button class="vplot" data-act="worksPlot" data-a1="${p.plot}" aria-label="${say} plot ${p.plot+1}"
  style="left:${p.x*cs-w/2}px;top:${p.y*cs-h/2}px;width:${w}px;height:${h}px"><span>${mv?'Move here':'Build here'}</span></button>`; }
/** A standing worksite: its art and a plate with only its name (nothing on the map shows output). */
function worksSiteHTML(id,p,geo){ const cs=geo.cs,w=VSTYLE.plotW*cs,h=VSTYLE.plotH*cs,W=WORKSITES[id];
 return `<button class="vws${W.img==='v-camp'?' ph':''}${UI.vSel===id?' sel':''}" data-act="villageWorksite" data-a1="${id}"
  aria-label="${esc(W.n)}${UI.vBuild?', select':', open'}"
  style="left:${p.x*cs-w/2}px;top:${p.y*cs-h/2}px;width:${w}px;height:${h}px;z-index:14">
  <img src="assets/${W.img}.webp" alt="" draggable="false"><span class="vl">${esc(W.n)}</span></button>`; }
/** Pick a worksite in the tray: light up the free plots; the gold is paid only when a plot is tapped. */
function worksPick(id){ const why=worksBuildWhy(id);
 if(why){ toast(`The ${workName(id)} cannot be built yet: ${why.toLowerCase()}.`); return; }
 SFX.click(); UI.vTray=false; UI.vPlace=id; UI.vSel=null; renderVillage(); }
/** Tap on a lit plot: build the picked worksite there, or move the selected one. */
function worksPlot(plot){ plot=+plot; const id=UI.vPlace;
 if(worksIsSite(id)){ const cost=TUNE.works.sites[id].cost;
  if(!worksBuild(id,plot)){ toast(worksBuildWhy(id)||'That plot is taken.'); return; }
  UI.vPlace=null; SFX.bell(); SFX.coin(); save(); popRes('gold'); render();
  toast(`The ${workName(id)} stands beside the road. Open it to give it work. · −${cost}g`); return; }
 if(worksIsSite(UI.vSel)&&worksMove(UI.vSel,plot)){ SFX.click(); save(); renderVillage(); toast(`The ${workName(UI.vSel)} is moved.`); } }
/** A tap on a built worksite: select it in Build mode (so Demolish and the move work), else open its page. */
function villageWorksite(id){ if(_vSwallow||!worksData().sites[id])return; SFX.click();
 if(UI.vBuild){ if(!UI.vPlace){ UI.vSel=UI.vSel===id?null:id; renderVillage(); } return; }
 worksModal(id); }
function worksDemolishAsk(id){ const c=TUNE.works.sites[id].cost,n=workName(id); SFX.click();
 confirmModal(`Pull down the ${n}? Worksites have no charter: building it again costs ${c}g.`,()=>{
  if(worksDemolish(id)){ UI.vSel=null; SFX.bell(); save(); render(); toast(`The ${n} is pulled down. Its plot stays cleared.`); } }); }
/** Taps in Build mode off any piece while a worksite is placed or selected: no house rules (the plots are outside the grid). */
function worksGround(e,moved){ const place=worksIsSite(UI.vPlace),sel=!UI.vPlace&&worksIsSite(UI.vSel); if(!place&&!sel)return false;
 if(moved){ _vSwallow=true; return true; } if(e.target.closest('.vws,.vplot,.vstake,.vgate,.vcamp,.vloc'))return true;
 if(place)toast('Pick a plot beside the road.'); else{ UI.vSel=null; renderVillage(); } return true; }
/** The page of a worksite (the full page is in the next step): ledger chips for now. */
function pageWorksite(id){ const s=worksData().sites[id]; return pgChips([`Weeks worked: ${s.worked}`]); }
function worksModal(id){ const W=WORKSITES[id];
 modal(`<div class="vmodal" data-vh="ws:${id}">
  <div class="vm-head"><img class="vm-art" src="assets/${W.img}.webp" alt=""><h2>${W.n}</h2></div>
  <p class="vm-about">${W.about}</p>${pageWorksite(id)}</div>`); }
registerFns({worksPlot,villageWorksite});
