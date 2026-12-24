/* The Hollow Estate · js/village-job.js
   The builders: one job at a time, a paid house, the next level of a standing one, or a worksite. It is paid for at once and done when
   the week turns (passWeek). Rules first, then what shows the job: the site on the map, its page, the Road Gate reminder, the finish.
   A house on its building site does NOT stand (villageHouses leaves it out); villageSites is the layout with it.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The job of a save if it still makes sense: a site that fits, or an upgrade of a standing house below its limit. */
function vJobClean(j,houses,sh){ const b=j&&vBuildOf(j.id),cut=j&&j.cut?{cut:true}:{};
 if(j&&WORKSITES[j.id])return worksAllPlots().includes(j.plot)&&!worksOnPlot(j.plot)&&!worksData().sites[j.id]?
  {id:j.id,plot:j.plot,...cut}:null;
 if(!b)return null;
 if(j.up)return b.up&&houses[b.id]&&G.upgrades[b.id]<upMax(vUpOf(b.id))?{id:b.id,up:true,...cut}:null;
 const x=Math.floor(+j.x)+sh,y=Math.floor(+j.y)+sh; return !houses[b.id]&&vFits(houses,x,y,b.id)?{id:b.id,x,y,...cut}:null; }
const vUpOf=id=>UPGRADES.find(u=>u.id===id);
/** What the builders are on: {id,x,y} a new house, {id,up} the next level of a standing one, {id,plot} a worksite; null = they are free. */
function villageJob(){ return villageData().job||null; }
/** The job, if it is on this house. */
function villageJobAt(id){ const j=villageJob(); return j&&j.id===id?j:null; }
/** The house or worksite that is paid for and does not stand yet ('' = no building site). */
function villageSiteId(){ const j=villageJob(); return j&&!j.up?j.id:''; }
/** Everything that takes room on the grid: the standing houses and the building site. A copy: write through villagePlace. */
function villageSites(){ const v=villageData(),j=v.job; return j&&j.x!=null?{...v.houses,[j.id]:[j.x,j.y]}:{...v.houses}; }
/** Why no other paid work can start now ('' = the builders are free). */
function villageBusyWhy(){ return villageJob()?Tx('The builders are busy until next week')
 :visitMass()?Tx('The builders are at mass until next week'):''; }
/** Hand a paid job to the builders. A visit of the master carpenter may have made it cheaper (`cut`), or it stands at once. */
function villageJobStart(job){ const by=visitJobTake(); villageData().job=by==='cheap'?{...job,cut:true}:job;
 UI.vJobT=performance.now(); if(by==='now')villageJobWeek(true); }
/** What the running job cost: gold for a house or a worksite, heirlooms for a level. */
function villageJobCost(j){ const cut=!!j.cut;
 return j.up?upCost(vUpOf(j.id),cut):{gold:jobPrice((TUNE.works.sites[j.id]||vBuildOf(j.id)).cost,true,cut)}; }
/** Words of a house or a worksite: n name, d what it gives, about. */
const vWordsOf=id=>WORKSITES[id]||vBuildOf(id);
/** Call the builders off: everything paid comes back (the week has not turned yet). */
function villageJobRefund(){ const j=villageJob(); if(!j)return; const c=villageJobCost(j);
 for(const k in c)G[k]+=c[k]; if(j.cut)visitData().job='cheap'; delete villageData().job; }
/** The week turns: the house (its charter is kept) or the worksite stands, or the level goes up.
 *  `done` waits until the village has shown it (`now` = the master carpenter's crew: no week, no scaffold before). */
function villageJobWeek(now=false){ const v=villageData(),j=v.job; if(!j)return; delete v.job;
 if(j.up)G.upgrades[j.id]++; else if(j.plot!=null)worksRaise(j.id,j.plot);
 else { v.houses[j.id]=[j.x,j.y]; if(!v.owned.includes(j.id))v.owned.push(j.id); }
 v.done={id:j.id,...(j.up?{up:true}:{}),...(now?{now}:{})}; }
/** Paid buildings the purse can cover while the builders are free. */
function villagePlansReady(){ return villageBusyWhy()?[]:villagePlans().filter(b=>villageCost(b.id)>0&&villageCost(b.id)<=G.gold); }

/* ---- What shows the job ---- */
/** What was finished when the week turned, until the village has shown it ('' = nothing). */
function villageDoneText(){ const d=villageData().done; if(!d)return ''; const house=vWordsOf(d.id).n;
 return d.up?Tx('The builders have finished: the {house} is now level {x}.',{house,x:G.upgrades[d.id]})
  :WORKSITES[d.id]?Tx('The builders have finished: the {house} stands. Open it to give it work.',{house})
  :Tx('The builders have finished: the {house} stands.',{house}); }
/** The job as a line for the Notice Board ('' = the builders are free). */
function villageJobText(){ const j=villageJob(); if(!j)return ''; const house=vWordsOf(j.id).n;
 return j.up?Tx('The builders are at work on the {house}: level {x} next week.',{house,x:G.upgrades[j.id]+1})
  :Tx('The builders are at work on the {house}: it stands next week.',{house}); }
/** Toast: the builders were given a new house or worksite. */
function villageStartText(id,cost){
 return `−${cost}g · ${Tx('The builders start on the {house}: it stands next week',{house:vWordsOf(id).n})}`; }
/** The house's subtitle on the map: the scaffold's one, unless the house itself has something urgent to say. */
function villageJobSub(id,sub){ const j=villageJobAt(id); return j&&(!j.up||!sub.warn)?{t:Tx('ready next week'),warn:false}:sub; }
/** Ms since the job was given in this session (the scaffold goes up once, then stands): the house's `--vce`. */
function villageJobMs(){ return UI.vJobT?Math.min(9999,Math.round(performance.now()-UI.vJobT)):9999; }
/** The house in the builders' week: a new one is the first courses of its walls, a standing one is itself, both behind the scaffold. */
function villageJobArtHTML(id,job){ const cls=job.up?'':' class="vj-base"';
 return `<img${cls} src="assets/${vHouseImg(id)}.webp" alt="" draggable="false">`+(job.up?villageWindowsHTML(vPicKey(id)):'')
  +`<span class="vc-fx" aria-hidden="true" style="aspect-ratio:${vcRatio(id)}">${vcScaffoldSVG()}${vcMenHTML(id)}</span>`; }
/** The page of a building site: what it will be, when, and the way back. */
function villageJobPage(id){ const b=vWordsOf(id);
 modal(`<div class="vmodal" data-vh="site">${uiHead(b.n,{art:vHouseImg(id)})}<p class="vm-about">${b.about||b.d}</p>
  <p class="vm-about">${villageJobText()} ${Tx('The builders take one job at a time, and a week passes with an expedition or at home.')}</p>
  ${uiFoot([{label:Tx('Stop the work'),act:'villageJobStop'}],
   {x:'closeModal',info:`<span>${villageBackText(villageJob())}</span>`})}</div>`); }
/** What comes back if the builders are called off now. */
function villageBackText(j){ return Tx('You get back {x}',{x:costStr(villageJobCost(j))}); }
/** "Stop the work" (the site's page, the house's upgrade bar, Build mode). */
function villageJobStop(){ const j=villageJob(); if(!j)return; const c=villageJobCost(j),site=!j.up; villageJobRefund();
 if(site){ closeModal(); UI.vSel=null; } SFX.coin(); save(); popRes(...Object.keys(c)); render();
 toast(Tx('The builders leave the {house} · +{x}',{house:vWordsOf(j.id).n,x:costStr(c)})); }
/** A mark beside Build in the bottom bar: the builders are free and the purse can pay for a house or a worksite. */
function vBuildBadge(){ return villagePlansReady().length||worksReady().length?
 `<span class="vlvl" title="${Tx('The builders are free')}">!</span>`:''; }
/** Road Gate: the builders stand idle although something could be paid for now. The week would pass with nothing built. */
function builderStripHTML(){ const gold=(n,c)=>`${n} <span class="gold">${c}g</span>`,ups=upgradesReady();
 const plans=[...villagePlansReady().map(b=>gold(b.n,villageCost(b.id))),...worksReady().map(id=>gold(workName(id),workCost(id)))];
 if(!plans.length&&!ups.length)return ''; const list=[...plans,
  ...ups.map(u=>`${vBuildOf(u.id).n} ${resStr(upCost(u))}`)];
 return `<div class="pg-up ws-home"><div class="pg-up-txt"><b>${Tx('The builders are free')}</b>
   <span class="small">${Tx('They finish one job while the party is away. You can pay for: {x}',
    {x:list.slice(0,3).join(' · ')+(list.length>3?' …':'')})}</span></div>
  <div class="act">${uiBtn({size:'sm',label:Tx('Give them work'),
   act:plans.length?'hubBuild':'hubTab',a1:plans.length?null:ups[0].id})}</div></div>`; }
/** The job given just now already stands (the master carpenter's crew): start its picture from the ground up.
 *  Returns the news ('' = it takes its week). */
function villageDoneNow(){ const d=villageData().done; if(!d||!d.now)return '';
 const text=villageDoneText(); delete villageData().done; save();
 if(!villageGrowMark(d.id,d.up?vHouseImg(d.id,1):''))SFX.bell(); return text; }
let _vjT=0;
/** Back in the village after the week turned: the scaffold comes down before your eyes and a line says what is done (once no window
 *  is open). Only that house is drawn again, so the party walking home from the road is not disturbed. */
function villageJobNews(){ clearTimeout(_vjT); const d=villageData().done; if(UI.vBuild||!$('#vworld'))return;
 if(!d)return visitNews();
 if($('#modal-root .modal')){ _vjT=setTimeout(villageJobNews,700); return; } // check-ok: UI, waits for the window to close
 const text=villageDoneText(); delete villageData().done; save();
 if(villageGrowMark(d.id,d.up?vHouseImg(d.id,1):'',true))villageHouseRedraw(d.id); else SFX.bell();
 toast(text); villageGrowthCheck(); visitNews(4200); }
registerFns({villageJobStop});
