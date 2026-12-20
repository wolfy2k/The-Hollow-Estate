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
/** The map pieces of the worksites: a stake on every plot not cleared yet, once the road has been walked far enough. */
function worksMapHTML(geo){ if(!worksPlotsOpen())return ''; const cs=geo.cs,w=cs*1.1,h=cs*1.38;
 return vPlotSpots(geo).filter(p=>!p.cleared).map(p=>`<button class="vstake" data-act="hubBuild" data-plot="${p.plot}"
  aria-label="A plot for a worksite, plot ${p.plot+1}"
  style="left:${p.sx*cs-w/2}px;top:${p.sy*cs-h*.84}px;width:${w}px;height:${h}px">${vStake()}</button>`).join(''); }
