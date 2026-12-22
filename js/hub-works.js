/* The Hollow Estate — Ještěd · js/hub-works.js
   Rules of the worksites outside the village (docs/PLAN-WORKSITES.md): the Hunter's lodge and the Gold mine, building and moving them,
   who may work there, and what a week that advances delivers. No drawing here (see village-works.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The worksites: words and picture. The numbers (price, camp, plans) are TUNE.works.sites[id]. */
const WORKSITES=/** @type {Record<string,{n:string,img:string,d:string,about:string,plans:Record<string,string>}>} */({
 lodge:{n:Tx('Hunter\'s lodge'),img:'v-camp',d:Tx('Rations and pelts from the woods'),plans:{game:Tx('Hunt game'),pelts:
   Tx('Trap for pelts')},
  about:Tx('A hunter works the woods for the storehouse: rations for the road, or pelts sold for gold. When the larder is full, pelts '
    +'take the place of meat.')},
 mine:{n:Tx('Gold mine'),img:'v-camp',d:Tx('Gold from the hill, week by week'),plans:{seam:Tx('Work the seam'),deep:Tx('Dig deep')},
  about:Tx('A hole in the hill and a cart on rails. A hero swings the pick and the gold comes up by itself.')}});
/** Names of the "Stop if" lines (the stress numbers are TUNE.works.stops). */
const WORKSTOPS=/** @type {Record<string,string>} */({careful:Tx('Careful'),steady:Tx('Steady'),hard:Tx('Hard')});
/** G.works, created empty if missing (fixtures, hand-edited saves). */
function worksData(){ if(!G.works)G.works={cleared:[],sites:{}}; return G.works; }
/** Worksite ids in plot order (standing ones only). */
function worksStanding(){ const s=worksData().sites; return Object.keys(s).sort((a,b)=>s[a].plot-s[b].plot); }
function workName(id){ return WORKSITES[id]?WORKSITES[id].n:'worksite'; }
function workTag(h){ return `<span class="tag">⚒ ${esc(workName(h.work||''))}</span>`; }
/** Which worksite stands on a plot ('' = none). */
function worksOnPlot(plot){ const s=worksData().sites; return Object.keys(s).find(id=>s[id].plot===plot)||''; }
/** Every plot, 0..TUNE.works.plots-1. */
function worksAllPlots(){ return Array.from({length:TUNE.works.plots},(_,i)=>i); }
function worksFreePlots(){ return worksAllPlots().filter(p=>!worksOnPlot(p)); }
/** The hero working at a site, if any. */
function workerAt(id){ return G.roster.find(h=>h.work===id)||null; }
/** The plan a site is set to (its TUNE.works numbers). */
function workPlan(id){ const s=worksData().sites[id]; return TUNE.works.sites[id].plans[s.plan]; }
/** Stress a week of `plan` costs hero `h` (experience halves or doubles it). */
function weekStress(h,plan){ return Math.round(plan.stress*TUNE.works.stressMult[clamp(h.level,0,TUNE.works.stressMult.length-1)]); }
/** Goods a week of `plan` brings when hero `h` works it. */
function weekYield(h,plan){ const T=TUNE.works,lv=clamp(h.level,0,T.yieldMult.length-1);
 return {gold:plan.gold?Math.round(plan.gold*T.yieldMult[lv]):0,food:plan.food?T.rations[lv]:0}; }
/** Why a worksite cannot be built now ('' = it can). */
function worksBuildWhy(id){ const T=TUNE.works.sites[id];
 return !T?Tx('Unknown site'):worksData().sites[id]?Tx('Built'):!worksFreePlots().length?Tx('No free plot')
  :G.gold<T.cost?Tx('Need {cost}g more',{cost:T.cost-G.gold}):''; }
/** Build a worksite on a free plot: pay (the clearing is in the price), clear the plot. False if refused. */
function worksBuild(id,plot){ plot=+plot; const T=TUNE.works.sites[id],W=worksData();
 if(!T||worksBuildWhy(id)||!worksFreePlots().includes(plot))return false;
 G.gold-=T.cost; if(!W.cleared.includes(plot))W.cleared.push(plot);
 W.sites[id]={plot,plan:Object.keys(T.plans)[0],weeks:0,stop:'careful',left:null,total:{gold:0,food:0},worked:0};
 return true; }
/** Can the site move to `plot` (any other empty plot)? Free of charge (the new plot is cleared too), keeps worker, plan and ledger. */
function worksCanMove(id,plot){ const s=worksData().sites[id];
 return !!s&&s.plot!==+plot&&worksAllPlots().includes(+plot)&&!worksOnPlot(+plot); }
function worksMove(id,plot){ if(!worksCanMove(id,plot))return false; const W=worksData(); W.sites[id].plot=+plot;
 if(!W.cleared.includes(+plot))W.cleared.push(+plot); return true; }
/** Ask the village map for a walk: `out` = the hero walks from the Road Gate to the site, else from the site back to the gate. */
function workWalk(h,plot,out){ UI.vWork=(UI.vWork||[]).filter(r=>r.id!==h.id).concat({id:h.id,plot,out,t0:Date.now()}); }
/** Pull a worksite down: the worker comes home, the site and its ledger go, no refund; the plot stays cleared. */
function worksDemolish(id){ const W=worksData(); if(!W.sites[id])return false;
 G.roster.forEach(h=>{ if(h.work===id){ h.work=null; workWalk(h,W.sites[id].plot,false); } }); delete W.sites[id]; return true; }
/** Why `h` cannot work at site `id` now ('' = can): the first reason that applies. */
function workWhy(h,id){ const s=worksData().sites[id]; if(!s)return Tx('No such site');
 if(h.work)return Tx('Already at the {workName}',{workName:workName(h.work)});
 if(h.resting)return Tx('Resting');
 if(h.affliction)return Tx('Afflicted: treat them first');
 if(restLeavesShort(h))return SHORT_WHY;
 const line=TUNE.works.stops[s.stop];
 return h.stress+weekStress(h,workPlan(id))>line?
   Tx('Too stressed for {x} (stress {x2})',{x:WORKSTOPS[s.stop],x2:Math.round(h.stress)}):''; }
function worksSaved(){ save(); render(); }
function workAssign(heroId,id){ const h=heroById(heroId),s=worksData().sites[id]; if(!h||!s||workerAt(id)||workWhy(h,id))return;
 h.work=id; s.left=s.weeks||null; workWalk(h,s.plot,true); SFX.click(); worksSaved();
 toast(Tx('{h} goes to work at the {workName}',{...heroT(h),workName:workName(id)})); }
/** Call a worker home (free, any time): ready to march the same week. */
function workRecall(heroId){ const h=heroById(heroId); if(!h||!h.work)return; const s=worksData().sites[h.work];
 if(s){ s.left=null; workWalk(h,s.plot,false); } h.work=null; SFX.click(); worksSaved(); toast(Tx('{h} comes home',heroT(h))); }
/** Change a site's plan: field 'plan' (a plans key), 'weeks' (TUNE.works.weeks) or 'stop' (a stops key). Free, any time. */
function workSet(id,field,value){ const s=worksData().sites[id],T=TUNE.works; if(!s)return;
 if(field==='plan'&&value in T.sites[id].plans)s.plan=value;
 else if(field==='stop'&&value in T.stops)s.stop=value;
 else if(field==='weeks'&&T.weeks.includes(+value)){ s.weeks=+value; if(workerAt(id))s.left=s.weeks||null; }
 else return;
 SFX.click(); worksSaved(); }
/** What the coming week brings from site `id` with its worker: null = nobody there, or the stress line sends them home first.
 *  A hunter whose meat does not fit the storehouse brings pelts for the rest, so a full larder never ends the plan. */
function workWeek(id){ const s=worksData().sites[id],h=workerAt(id); if(!s||!h)return null;
 const p=workPlan(id),st=weekStress(h,p),y=weekYield(h,p); if(h.stress+st>TUNE.works.stops[s.stop])return null;
 const food=Math.min(y.food,Math.max(0,storeCap('food')-(G.store.food||0)));
 const pelts=y.food?weekYield(h,TUNE.works.sites.lodge.plans.pelts).gold*(1-food/y.food):0;
 return {stress:st,gold:y.gold+Math.round(pelts),food}; }
/** A worker leaves a site: `why` is stop (stress line) or weeks (plan finished). */
function worksEnd(s,h,why){ h.work=null; s.left=null; if(!s.last||s.last.week!==G.week)s.last={week:G.week};
 s.last.home={id:h.id,name:h.name,stress:Math.round(h.stress),why}; }
/** One site's week. The worker is sent home BEFORE a week that would pass the stress line, so they never exceed it. */
function worksSiteWeek(id,s){ const h=workerAt(id);
 if(!h){ s.last={week:G.week,idle:true}; return; }
 const y=workWeek(id); if(!y)return worksEnd(s,h,'stop');
 h.stress+=y.stress; G.gold+=y.gold; G.store.food=(G.store.food||0)+y.food;
 s.total.gold+=y.gold; s.total.food+=y.food; s.worked++; s.last={week:G.week,gold:y.gold,food:y.food};
 if(s.left!=null&&--s.left<=0)worksEnd(s,h,'weeks'); }
/** A week advances (a return from an expedition, or the dev menu): every site delivers by itself. Not on "Turned back". */
function worksWeek(){ const W=worksData(); worksStanding().forEach(id=>worksSiteWeek(id,W.sites[id])); }
/** The week turns over (a return from an expedition, or a week at home): rested heroes are back, the relief beds and rounds are free
 *  again, the worksites deliver, and the coach and the shop bring new faces and wares. */
function passWeek(){ G.roster.forEach(h=>{ h.resting=false; h.tavernUsed=false; });
 G.reliefUsed={tavern:0,abbey:0,sanitarium:0}; G.week++; worksWeek(); refreshCoach(); G.shopStock=rollShopStock(G.trinkets); }
/** Why the village cannot stay home this week ('' = it can): it takes a standing worksite, and never two weeks in a row. */
function homeWhy(){ return !worksStanding().length?Tx('Needs a worksite outside the village')
 :G.homeWeek===G.week?Tx('You stayed home last week: march first'):''; }
/** A week at home (owner 2026-12-22): nobody marches, the worksites deliver. False if refused. */
function homeWeek(){ if(homeWhy())return false; passWeek(); G.homeWeek=G.week; return true; }
function workSetPlan(id,k){ workSet(id,'plan',k); }
function workSetWeeks(id,n){ workSet(id,'weeks',n); }
function workSetStop(id,k){ workSet(id,'stop',k); }
registerFns({workAssign,workRecall,workSetPlan,workSetWeeks,workSetStop});
