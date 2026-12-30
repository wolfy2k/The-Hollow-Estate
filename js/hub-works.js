/* The Hollow Estate · js/hub-works.js
   Rules of the worksites outside the village (docs/PLAN-WORKSITES.md): the Hunter's lodge, the Gold mine and the Veterans'
   camp (three sites, two plots), building and moving them, who may work there, and what a week that advances delivers.
   No drawing here (see village-works.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Gold a week from the mine: the newest hero at the easy plan, the best at the hard one. */
const MINE_GOLD=[TUNE.works.sites.mine.plans.seam.gold*TUNE.works.yieldMult[0],
 TUNE.works.sites.mine.plans.deep.gold*Math.max(...TUNE.works.yieldMult)].map(Math.round);
/** The worksites: words and picture. The numbers (price, camp, plans) are TUNE.works.sites[id]. */
const WORKSITES=/** @type {Record<string,{n:string,img:string,d:string,about:string,plans:Record<string,string>}>} */({
 lodge:{n:Tx('Hunter’s lodge'),img:'v-lodge',d:Tx('Food, oil and bandages while a hero works there'),
  plans:{game:Tx('Supply the road'),pelts:Tx('Trap for pelts')},
  about:Tx('A hunter works the woods for the Supplies house: meat, tallow for the lamps, bandages and herbs, always what is shortest. What '
    +'finds no room is sold as pelts. While a hunter works here, the party may carry {bandage} bandages and {antivenom} antivenom.',{
    bandage:PROVISIONS.bandage.max+TUNE.works.packBonus.bandage,antivenom:PROVISIONS.antivenom.max+TUNE.works.packBonus.antivenom})},
 mine:{n:Tx('Gold mine'),img:'v-goldmine',
  d:Tx('{a}–{b}g a week while a hero works there',{a:MINE_GOLD[0],b:MINE_GOLD[1]}),
  plans:{seam:Tx('Work the seam'),deep:Tx('Dig deep')},
  about:Tx('A hole in the hill and a cart on rails. A hero swings the pick and the gold comes up by itself.')},
 veterans:{n:Tx('Veterans’ camp'),img:'v-veterans',d:Tx('A hero trains here without marching'),
  plans:{drill:Tx('Drill'),hard:Tx('Hard drill')},
  about:Tx('Old soldiers, two war wagons and a great deal of straw. A hero who stays learns without marching, but only up to {pct}% of '
    +'the experience of your best hero.',{pct:Math.round(TUNE.works.xpCap*100)})}});
/** Names of the "Stress limit" choices (the stress numbers are TUNE.works.stops). */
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
/** The worksite the builders are raising now, {id,plot}: it takes its plot, but it does not stand yet (worksData().sites). */
function worksJob(){ const j=villageJob(); return j&&j.plot!=null?j:null; }
function worksFreePlots(){ const j=worksJob(); return worksAllPlots().filter(p=>!worksOnPlot(p)&&!(j&&j.plot===p)); }
/** Plots without trees: cleared for good, and the one the builders are on. */
function worksCleared(){ const j=worksJob(); return j?[...worksData().cleared,j.plot]:worksData().cleared; }
/** The hero working at a site, if any. */
function workerAt(id){ return G.roster.find(h=>h.work===id)||null; }
/** The plan a site is set to (its TUNE.works numbers). */
function workPlan(id){ const s=worksData().sites[id]; return TUNE.works.sites[id].plans[s.plan]; }
/** % less stress at work thanks to quirks and worn trinkets (negative = more). Level resistance is left out: see stressMult. */
function workStressRes(h){ return Math.min(TUNE.stress.maxRes,modsOf(h).stressRes); }
/** Stress a week of `plan` costs hero `h`: experience halves or doubles it, quirks and worn trinkets change it; never less than 1. */
function weekStress(h,plan){ const T=TUNE.works,base=plan.stress*T.stressMult[clamp(h.level,0,T.stressMult.length-1)];
 return Math.max(1,Math.round(base*(1-workStressRes(h)/100))); }
/** What a week of `plan` brings when hero `h` works it: gold, a number of supplies, XP for the hero. */
function weekYield(h,plan){ const T=TUNE.works,lv=clamp(h.level,0,T.yieldMult.length-1);
 return {gold:plan.gold?Math.round(plan.gold*T.yieldMult[lv]):0,goods:plan.goods?T.goods[lv]:0,xp:planXp(plan)}; }
/** XP a week of `plan` teaches: the camp's second level adds to both its plans. */
function planXp(plan){ const s=worksData().sites.veterans,V=TUNE.works.sites.veterans;
 return plan.xp?plan.xp+(s&&s.up?V.up.xp:0):0; }
/** XP hero `h` can still gain at the camp: nobody trains past TUNE.works.xpCap of the roster's best. */
function trainRoom(h){ return Math.max(0,Math.floor(Math.max(...G.roster.map(x=>x.xp))*TUNE.works.xpCap-h.xp)); }
/** `n` supplies shared out over the storehouse, each to the emptiest shelf: what goes where, and how many found no room. */
function shareGoods(n){ const T=TUNE.works,goods=/** @type {Record<string,number>} */({}),have=k=>(G.store[k]||0)+(goods[k]||0);
 for(;n>0;n--){ const k=T.goodsKinds.filter(x=>have(x)<storeCap(x)).sort((a,b)=>have(a)/storeCap(a)-have(b)/storeCap(b))[0];
  if(!k)break; goods[k]=(goods[k]||0)+1; }
 return {goods,left:n}; }
/** How many supplies a {kind: count} record holds. */
function goodsCount(g){ return Object.values(g||{}).reduce((a,n)=>a+n,0); }
/** Most of a provision a party may carry: its pack limit, and more bandages and antivenom while someone works at the lodge. */
function packMax(k){ return PROVISIONS[k].max+(workerAt('lodge')&&TUNE.works.packBonus[k]||0); }
/** Gold for a worksite now (the master carpenter's advice counts). */
function workCost(id){ return jobPrice(TUNE.works.sites[id].cost); }
/** Why a worksite cannot be built now ('' = it can). */
function worksBuildWhy(id){ const T=TUNE.works.sites[id];
 return !T?Tx('Unknown site'):worksData().sites[id]?Tx('Built'):villageSiteId()===id?Tx('Ready next week')
  :!worksFreePlots().length?Tx('No free plot'):villageBusyWhy()
  ||(G.gold<workCost(id)?Tx('Need {cost}g more',{cost:workCost(id)-G.gold}):''); }
/** Why a worksite cannot get its second level now ('' = it can). Only sites with TUNE.works.sites[id].up have one. */
function worksUpWhy(id){ const T=TUNE.works.sites[id],s=worksData().sites[id];
 return !T||!T.up||!s||s.up?Tx('Max level'):villageBusyWhy()
  ||(G.gold<workUpCost(id)?Tx('Need {cost}g more',{cost:workUpCost(id)-G.gold}):''); }
function workUpCost(id){ return jobPrice(TUNE.works.sites[id].up.cost); }
/** Pay for the second level: the builders finish it when the week turns; work there goes on meanwhile. False if refused. */
function worksUpBuy(id){ if(worksUpWhy(id))return false; G.gold-=workUpCost(id); villageJobStart({id,up:true}); return true; }
/** Worksites the builders could start on now. */
function worksReady(){ return Object.keys(TUNE.works.sites).filter(id=>!worksBuildWhy(id)); }
/** Pay for a worksite on a free plot (the clearing is in the price) and give it to the builders: it stands next week. False if refused. */
function worksBuild(id,plot){ plot=+plot; if(worksBuildWhy(id)||!worksFreePlots().includes(plot))return false;
 G.gold-=workCost(id); villageJobStart({id,plot}); return true; }
/** A worksite stands on `plot`, idle, its plot cleared for good (the builders are done; fixtures and tests call it directly). */
function worksRaise(id,plot){ const W=worksData(); if(!W.cleared.includes(plot))W.cleared.push(plot);
 W.sites[id]={plot,plan:Object.keys(TUNE.works.sites[id].plans)[0],weeks:0,stop:'careful',left:null,
  total:{gold:0,goods:0,xp:0},worked:0}; }
/** Can the site move to `plot` (any other empty plot)? Free of charge (the new plot is cleared too), keeps worker, plan and ledger. */
function worksCanMove(id,plot){ const j=worksJob(); return !!(worksData().sites[id]||j&&j.id===id)&&worksFreePlots().includes(+plot); }
function worksMove(id,plot){ if(!worksCanMove(id,plot))return false; const W=worksData();
 if(!W.sites[id]){ villageData().job.plot=+plot; return true; } // still being built: only the builders move
 W.sites[id].plot=+plot;
 if(!W.cleared.includes(+plot))W.cleared.push(+plot); return true; }
/** Ask the village map for a walk: `out` = the hero walks from the Road Gate to the site, else from the site back to the gate. */
function workWalk(h,plot,out){ UI.vWork=(UI.vWork||[]).filter(r=>r.id!==h.id).concat({id:h.id,plot,out,t0:Date.now()}); }
/** Pull a worksite down: the worker comes home, the site and its ledger go, no refund; the plot stays cleared. */
function worksDemolish(id){ const W=worksData(); if(!W.sites[id])return false; if(villageJobAt(id))villageJobRefund();
 G.roster.forEach(h=>{ if(h.work===id){ h.work=null; workWalk(h,W.sites[id].plot,false); } }); delete W.sites[id]; return true; }
/** Why `h` cannot work at site `id` now ('' = can): the first reason that applies. */
function workWhy(h,id){ const s=worksData().sites[id]; if(!s)return Tx('No such site');
 if(h.work)return Tx('Already at the {workName}',{workName:workName(h.work)});
 if(h.resting)return restWord(h);
 if(h.affliction)return Tx('Afflicted: treat them first');
 if(restLeavesShort(h))return SHORT_WHY;
 if(workPlan(id).xp&&!trainRoom(h))return Tx('Too close to your best hero to learn here');
 const line=TUNE.works.stops[s.stop];
 return h.stress+weekStress(h,workPlan(id))>line?
   Tx('Stress would pass the limit of {x}',{x:TUNE.works.stops[s.stop]}):''; }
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
/** How many weeks hero `h` will work at site `id` as it is set now (`left` = weeks of the plan, null = ongoing), and what sends them
 *  home: weeks (plan finished), taught (nothing left to learn) or stop (stress limit). The same rules as worksSiteWeek. */
function workStay(h,id,left){ const s=worksData().sites[id],p=workPlan(id),plan=left||Infinity;
 const taught=p.xp?Math.ceil(trainRoom(h)/planXp(p)):Infinity;
 const stress=Math.max(0,Math.floor((TUNE.works.stops[s.stop]-h.stress)/weekStress(h,p)));
 const n=Math.min(plan,taught,stress); return {n,why:n===plan?'weeks':n===taught?'taught':'stop'}; }
/** The hero the page shows its numbers for while nobody works at `id`: the one who brings most of those who can go (else of all). */
function worksBest(id){ const can=G.roster.filter(h=>!workWhy(h,id)),list=can.length?can:G.roster;
 return list.reduce((a,h)=>!a||h.level>a.level?h:a,/** @type {Hero|null} */(null)); }
/** What the coming week brings from site `id` with its worker: null = nobody there, or the stress line sends them home first.
 *  What the storehouse has no room for comes as pelts, so a full larder never ends the hunt.
 *  Null too when a trainee has nothing left to learn. */
function workWeek(id){ const s=worksData().sites[id],h=workerAt(id); if(!s||!h)return null;
 const p=workPlan(id),st=weekStress(h,p),y=weekYield(h,p),xp=Math.min(y.xp,trainRoom(h));
 if(h.stress+st>TUNE.works.stops[s.stop]||p.xp&&!xp)return null;
 const {goods,left}=shareGoods(y.goods);
 return {stress:st,gold:y.gold+left*TUNE.works.peltGold,goods,xp}; }
/** A worker leaves a site: `why` is stop (stress line), weeks (plan finished) or taught (nothing left to learn). */
function worksEnd(s,h,why){ h.work=null; s.left=null; if(!s.last||s.last.week!==G.week)s.last={week:G.week};
 s.last.home={id:h.id,name:h.name,stress:Math.round(h.stress),why}; }
/** One site's week. The worker is sent home BEFORE a week that would pass the stress line, so they never exceed it. */
function worksSiteWeek(id,s){ const h=workerAt(id);
 if(!h){ s.last={week:G.week,idle:true}; return; }
 const taught=()=>!!workPlan(id).xp&&!trainRoom(h),y=workWeek(id); if(!y)return worksEnd(s,h,taught()?'taught':'stop');
 h.stress+=y.stress; h.xp+=y.xp; G.gold+=y.gold; for(const k in y.goods)G.store[k]=(G.store[k]||0)+y.goods[k];
 s.total.gold+=y.gold; s.total.goods+=goodsCount(y.goods); s.total.xp+=y.xp; s.worked++;
 s.last={week:G.week,gold:y.gold,goods:y.goods,xp:y.xp,who:h.name};
 if(s.left!=null)s.left--;
 if(s.left===0||taught())worksEnd(s,h,s.left===0?'weeks':'taught'); }
/** A week advances (a return from an expedition, or the dev menu): every site delivers by itself. Not on "Turned back". */
function worksWeek(){ const W=worksData(); worksStanding().forEach(id=>worksSiteWeek(id,W.sites[id])); }
/** The week turns over (a return from an expedition, or a week at home): rested heroes are back, the relief beds and rounds are free
 *  again, the worksites deliver, the builders finish their job (a new site has no week behind it), and
 *  the coach and the shop bring new faces and wares, and somebody may come with a choice (js/village-visit.js). */
function passWeek(){ G.roster.forEach(h=>{ h.resting=false; h.restAt=null; h.tavernUsed=false; });
 G.reliefUsed={tavern:0,abbey:0,sanitarium:0}; G.week++; worksWeek(); villageJobWeek(); refreshCoach();
 G.shopStock=rollShopStock(G.trinkets); visitWeek(); }
/** Why the village cannot stay home this week ('' = it can): it takes a standing worksite, and never two weeks in a row. */
function homeWhy(){ return !worksStanding().length?Tx('Needs a worksite outside the village')
 :G.homeWeek===G.week?Tx('You stayed home last week: march first'):''; }
/** A week at home (owner 2026-12-22): nobody marches, the worksites deliver. False if refused. */
function homeWeek(){ if(homeWhy())return false; bookNote('home'); passWeek(); G.homeWeek=G.week; return true; }
function workSetPlan(id,k){ workSet(id,'plan',k); }
function workSetWeeks(id,n){ workSet(id,'weeks',n); }
function workSetStop(id,k){ workSet(id,'stop',k); }
registerFns({workAssign,workRecall,workSetPlan,workSetWeeks,workSetStop});
