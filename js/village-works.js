/* The Hollow Estate · js/village-works.js
   Worksites on the map village (docs/PLAN-WORKSITES.md): the plots outside the village (where they are,
   the clearing round a built one) and the sites themselves, their page and their Notice Board tiles.
   Rules live in hub-works.js. Cosmetic only: the village RNG (villageRng), never the game RNG.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Plot centres in world cells, per orientation (static: they never depend on progress). */
const _vPB=new Map();
function vPlotBase(portrait){ if(_vPB.has(portrait))return _vPB.get(portrait);
 const g={portrait},out=VSTYLE.plots.map(p=>{ const u=vCampU(p.camp)+p.du,rw=VMID+vRoadWave(u);
  const [x,y]=vPt(g,u,rw+p.v); return {x,y}; });
 _vPB.set(portrait,out); return out; }
/** The plots of this layout: position, and whether the forest there has been cleared (worksCleared). */
function vPlotSpots(geo){ const cl=G?worksCleared():[];
 return vPlotBase(geo.portrait).map((p,plot)=>({plot,...p,cleared:cl.includes(plot)})); }
const worksIsSite=id=>!!(id&&TUNE.works.sites[id]);
/** What is on a plot: a standing worksite or the one being built ('' = nothing). */
function worksAt(plot){ const j=worksJob(); return j&&j.plot===plot?j.id:worksOnPlot(plot); }
/** Plots to light up now: every free plot while a worksite is being placed, the other cleared empty plot while one is selected. */
function worksLit(){ if(!UI.vBuild)return [];
 if(worksIsSite(UI.vPlace))return worksFreePlots();
 return worksIsSite(UI.vSel)&&!UI.vPlace?worksAllPlots().filter(p=>worksCanMove(UI.vSel,p)):[]; }
/** Build dock status line while a worksite is being placed or is selected ('' = not about a worksite). */
function worksStatus(){ if(worksIsSite(UI.vPlace))return Tx('Pick a plot outside the village{kbd}',{kbd:kbd(Tx('Esc cancels'))});
 if(!worksIsSite(UI.vSel)||UI.vPlace)return '';
 return worksLit().length?Tx('Tap a free plot to move the {workName}',{workName:workName(UI.vSel)}):
   Tx('{workName} selected',{workName:workName(UI.vSel)}); }
/** The worksites for the Build tray (villageTrayPlans prices and sorts them with the houses). */
function worksPlans(){ const T=TUNE.works.sites,room=worksFreePlots().length,busy=villageBusyWhy()?Tx('builders busy'):'';
 return Object.keys(T).map(id=>{ const W=WORKSITES[id],built=!!worksData().sites[id];
  return {id,img:W.img,n:W.n,d:W.d,c:built?T[id].cost:workCost(id),full:T[id].cost,built,site:villageSiteId()===id,
   why:built?'':room?busy:Tx('No free plot')}; }); }
/** The map pieces of the worksites: a lit plot while placing or moving, a site built or being built. An unbuilt plot is plain forest. */
function worksPieces(geo){ const lit=worksLit();
 return [...vPlotSpots(geo).map(p=>{ const id=worksAt(p.plot);
  return id?['house '+id,worksSiteHTML(id,p,geo)]:['plot '+p.plot,lit.includes(p.plot)?worksLitHTML(p,geo):'']; }),
  ['workers',worksWorkersHTML(geo)]]; }
/** A plot lit for placing or moving: tap it to build (or move) here. */
function worksLitHTML(p,geo){ const cs=geo.cs,w=VSTYLE.plotW*cs,h=VSTYLE.plotH*cs,mv=!worksIsSite(UI.vPlace);
 const say=mv?Tx('Move the {house} to plot {x}',{house:workName(UI.vSel||''),x:p.plot+1}):Tx('Build on plot {x}',{x:p.plot+1});
 return `<button class="vplot" data-act="worksPlot" data-a1="${p.plot}" aria-label="${say}"
  style="left:${p.x*cs-w/2}px;top:${p.y*cs-h/2}px;width:${w}px;height:${h}px"><span>${mv?Tx('Move here'):
    Tx('Build here')}</span></button>`; }
/** A worksite: its art and a plate with its name, plus "ready next week" on its building site or "idle" while nobody works there
    (nothing on the map shows output). */
function worksSiteHTML(id,p,geo){ const cs=geo.cs,w=VSTYLE.plotW*cs,h=VSTYLE.plotH*cs,W=WORKSITES[id];
 const sub=villageJobSub(id,{t:workerAt(id)?'':Tx('idle'),warn:false});
 if(geo.portrait&&villageJobAt(id))sub.t=Tx('next week'); // the plots lie at the edge of a phone: a longer line would run off it
 return `<button class="vws${UI.vSel===id?' sel':''}${vJobClass(id)}" data-act="villageWorksite" data-a1="${id}"
  aria-label="${esc(W.n)}${sub.t?', '+sub.t:''}${UI.vBuild?', '+Tx('select'):', '+Tx('open')}"
  style="left:${p.x*cs-w/2}px;top:${p.y*cs-h/2}px;width:${w}px;height:${h}px;z-index:14;--vce:${vJobMs(id)}ms">
  ${villageHouseArtHTML(id)}<span class="vl">${villageLabelHTML(esc(W.n),sub)}</span></button>`; }
/** Pick a worksite in the tray: light up the free plots; the gold is paid only when a plot is tapped. */
function worksPick(id){ const why=worksBuildWhy(id);
 if(why){ SFX.deny(); toast(Tx('The {workName} cannot be built yet: {x}.',{workName:workName(id),x:why.toLowerCase()})); return; }
 SFX.click(); UI.vTray=false; UI.vPlace=id; UI.vSel=null; renderVillage(); }
/** Tap on a lit plot: build the picked worksite there, or move the selected one. */
function worksPlot(plot){ plot=+plot; const id=UI.vPlace;
 if(worksIsSite(id)){ const cost=workCost(id);
  if(!worksBuild(id,plot)){ SFX.deny(); toast(worksBuildWhy(id)||Tx('That plot is taken.')); return; }
  UI.vPlace=null; SFX.coin(); save(); popRes('gold'); const now=villageDoneNow(); render();
  if(now)villageHouseView(id); else villageJobShow(id);
  toast(now||villageStartText(id,cost)); return; }
 if(worksIsSite(UI.vSel)&&worksMove(UI.vSel,plot)){ SFX.click(); save(); renderVillage(); toast(
   Tx('The {workName} is moved.',{workName:workName(UI.vSel)})); } }
/** A tap on a worksite: select it in Build mode (so Demolish and the move work), else open its page (or the building site's). */
function villageWorksite(id){ const site=villageSiteId()===id; if(_vSwallow||!site&&!worksData().sites[id])return; SFX.click();
 if(UI.vBuild){ if(!UI.vPlace){ UI.vSel=UI.vSel===id?null:id; renderVillage(); } return; }
 if(site)villageJobPage(id); else worksModal(id); }
function worksDemolishAsk(id){ const c=TUNE.works.sites[id].cost,n=workName(id); SFX.click();
 confirmModal(Tx('Pull down the {n}? Worksites have no charter: building it again costs {c}g and a week.',{n,c}),()=>{
  if(worksDemolish(id)){ UI.vSel=null; SFX.creak(); SFX.fall(); save(); render(); toast(
    Tx('The {n} is pulled down. Its plot stays cleared.',{n})); } },Tx('Demolish')); }
/** Taps in Build mode off any piece while a worksite is placed or selected: no house rules (the plots are outside the grid). */
function worksGround(e,moved){ const place=worksIsSite(UI.vPlace),sel=!UI.vPlace&&worksIsSite(UI.vSel); if(!place&&!sel)return false;
 if(moved){ _vSwallow=true; return true; } if(e.target.closest('.vws,.vplot,.vgate,.vcamp,.vloc'))return true;
 if(place){ SFX.deny(); toast(Tx('Pick a plot outside the village.')); } else{ UI.vSel=null; renderVillage(); } return true; }
/** Gold, a number of supplies and XP as words: "120g", "8 supplies", "+2 XP", or several. */
function worksWords(gold,goods,xp){
 return [gold?`${gold}g`:'',goods?Txn(goods,'{n} supply','{n} supplies'):'',xp?Tx('+{xp} XP',{xp}):''].filter(Boolean).join(' · '); }
/** What a week of `plan` brings a hero, as words. */
function worksYieldText(h,plan){ const y=weekYield(h,plan); return worksWords(y.gold,y.goods,y.xp); }
/** Delivered supplies by name: "3 Rations, 2 Bandages". */
function worksGoodsText(goods){ return Object.keys(goods||{}).map(k=>provCount(k,goods[k])).join(', '); }
/** Ledger chips of a site: last week's report, the total, weeks worked (nothing on a new site). */
function worksLedger(s){ if(!s.worked&&!s.last)return ''; const l=s.last,t=s.total,sum=worksWords(t.gold,t.goods,t.xp)||Tx('nothing yet');
 const last=!l||l.week!==G.week?'':l.idle?Tx('idle')
  :[worksWords(l.gold,0,l.xp),worksGoodsText(l.goods)].filter(Boolean).join(' · ')||Tx('nothing');
 return pgChips([last&&Tx('Last week: {last}',{last}),Tx('In total: {sum}',{sum}),Tx('Weeks worked: {worked}',{worked:s.worked})]); }
/** One line of choice buttons: a label, then a button per choice (the current one pressed); `note` = a quiet line under them. */
function worksChoice(label,btns,note=''){
 return `<div class="ws-row"><span class="ws-lab">${label}</span>
  ${uiPick(btns,label,'ws-btns')}
  ${note?`<p class="small ws-note">${note}</p>`:''}</div>`; }
/** What the For and Stress limit choices mean together, in one sentence. */
function worksPlanText(s){ const x=TUNE.works.stops[s.stop];
 return s.weeks===1?Tx('Home after 1 week. A hero whose stress would pass {x} cannot be sent.',{x})
  :s.weeks?Txn(s.weeks,'Home after {n} week, or sooner if stress would pass {x}.',
   'Home after {n} weeks, or sooner if stress would pass {x}.',{x})
  :Tx('Works every week, and comes home before stress would pass {x}.',{x}); }
/** The three rows a worksite is set with: Work (what), For (how long), Stress limit. */
function worksPlanRows(id,s,w){ const T=TUNE.works,W=WORKSITES[id],best=w?null:worksBest(id),ref=w||best||{level:1};
 const work=Object.keys(T.sites[id].plans).map(k=>{ const p=T.sites[id].plans[k];
  const sub=`${worksYieldText(ref,p)} · ${Tx('+{weekStress} stress',{weekStress:weekStress(ref,p)})}`;
  return {label:`${W.plans[k]}<span class="ws-sub">${sub}</span>`,act:'workSetPlan',a1:id,a2:k,pressed:s.plan===k}; });
 const long=T.weeks.map(n=>({label:n?Txn(n,'{n} week','{n} weeks'):Tx('Ongoing'),act:'workSetWeeks',a1:id,a2:n,pressed:s.weeks===n}));
 const stop=Object.keys(T.stops).map(k=>({label:`${WORKSTOPS[k]}<span class="ws-sub">${Tx('up to {x}',{x:T.stops[k]})}</span>`,
  act:'workSetStop',a1:id,a2:k,pressed:s.stop===k}));
 const note=best?Tx('For your best free hero (Level {level})',{level:shownLevel(best)}):'';
 return `<div class="ws-plan">${worksChoice(Tx('Work'),work,note)+worksChoice(Tx('For'),long)
  +worksChoice(Tx('Stress limit'),stop,worksPlanText(s))}</div>`; }
/** At the camp: how far hero `h` is towards the next level ("" elsewhere, and at the top level). */
function worksXpText(h,plan){ const p=plan.xp&&xpProgress(h); return p?` · ${Tx('XP {have}/{need} to the next level',p)}`:''; }
/** When hero `h` comes home from site `id` and why, in words (`left`: see workStay). */
function worksStayText(h,id,left){ const {n,why}=workStay(h,id,left);
 if(!n)return why==='taught'?Tx('Comes home next week: nothing more to learn'):Tx('Comes home next week: at the stress limit');
 return why==='weeks'?Txn(n,'Home after {n} week','Home after {n} weeks')
  :why==='taught'?Txn(n,'Home after {n} week: nothing more to learn','Home after {n} weeks: nothing more to learn')
  :Txn(n,'Home after {n} week: stress limit','Home after {n} weeks: stress limit'); }
/** The middle of a hero's row: stress after a week, what a week brings, and when they come home ('' = they cannot go). */
function worksRowMid(h,plan,stay){ const y=worksYieldText(h,plan);
 return pgStress(h,h.stress+weekStress(h,plan))+`<span class="small">${Tx('{y} a week',{y})}${worksXpText(h,plan)}</span>`
  +(stay?`<span class="small ws-stay">${stay}</span>`:''); }
/** The worker: portrait, stress, what a week brings, when they come home, and Call home. */
function worksWorkerHTML(id,s,w){
 return pgList([pgHereRow(w,worksRowMid(w,workPlan(id),worksStayText(w,id,s.left)),
  `⚒ ${workPlan(id).xp?Tx('Training here'):Tx('Working here')}`,
  {btn:uiBtn({size:'sm',label:Tx('Call home'),act:'workRecall',a1:w.id})})],''); }
/** With nobody at work: every hero, ready ones first, each with Assign or the reason they cannot. */
function worksPickHTML(id){ const plan=workPlan(id),left=worksData().sites[id].weeks||null;
 const row=h=>{ const why=workWhy(h,id);
  return pgRow(h,worksRowMid(h,plan,why?'':worksStayText(h,id,left)),
   why?pgOffBtn(Tx('Assign'),why)
    :`<div class="act">${uiBtn({size:'sm',label:Tx('Assign'),act:'workAssign',a1:h.id,a2:id})}</div>`,!!why); };
 return pgWhy(plan.xp?Tx('Nobody trains here. Pick a hero: they gain experience and stress each week.')
   :Tx('Nobody works here. Pick a hero: they gain stress each week and no experience.'))
  +pgList(pgOrder(G.roster,h=>!workWhy(h,id)).map(row),Tx('No heroes. The stagecoach brings more.')); }
/** The bar with the site's second level: its price, or what comes next week while the builders are on it ('' = the site has none). */
function worksUpHTML(id,s){ const T=TUNE.works.sites[id].up,job=villageJobAt(id); if(!T)return '';
 const what=Tx('Heroes who train here learn +{xp} XP more every week.',{xp:T.xp}),why=job||s.up?'':worksUpWhy(id);
 const price=wasNow(T.cost+'g',workUpCost(id)+'g');
 return `<div class="pg-up"><div class="pg-up-txt"><b>${WORKSITES[id].n} ${levelBars(shownHouseLevel(id),2)}</b>
   <span class="small">${s.up?Tx('Fully restored.'):`${job?Tx('The builders are at work. Next week:'):Tx('Next level:')} ${what}`}</span>${
    s.up||job||villageBusyWhy()?'':visitNoteHTML('build')||` <span class="small">${BUILDERS_RULE}</span>`}</div>
  <div class="act">${job?uiBtn({size:'sm',label:Tx('Stop the work'),act:'villageJobStop'})+needText(villageBackText(job))
   :s.up?uiBtn({size:'sm',label:Tx('Max level'),disabled:true})
   :uiBtn({size:'sm',label:`${Tx('Upgrade')} · ${price}`,act:'worksUp',a1:id,disabled:!!why})
    +needText(why)}</div></div>`; }
/** The Upgrade button of a worksite. */
function worksUp(id){ const cost=workUpCost(id); if(!worksUpBuy(id))return; const now=villageDoneNow();
 SFX.coin(); save(); popRes('gold'); closeModal(); render(); if(now)villageHouseView(id); else villageJobShow(id);
 toast(now||`−${cost}g · ${villageJobText()}`); }
/** The page of a worksite: ledger, the three plan rows, then the worker or the list of heroes to send. */
function pageWorksite(id){ const s=worksData().sites[id],w=workerAt(id);
 return worksLedger(s)+worksUpHTML(id,s)+worksPlanRows(id,s,w)+(w?worksWorkerHTML(id,s,w):worksPickHTML(id)); }
/** On the hero page of a worker: where they work, with Call home and a way to the site's page. */
function heroWorkHTML(h){ const s=h.work&&worksData().sites[h.work]; if(!s)return ''; const W=WORKSITES[h.work];
 return `<div class="pg-up hp-work"><span>${Tx('Working at the {x}',{x:esc(W.n)})} · ${W.plans[s.plan]} · ${
   worksStayText(h,h.work,s.left)}</span>
  <span class="spacer"></span>${uiBtn({size:'sm',label:Tx('Open its page'),act:'villageWorksite',a1:h.work,tone:'quiet'})}
  ${uiBtn({size:'sm',label:Tx('Call home'),act:'workRecall',a1:h.id})}</div>`; }
/** Notice Board tiles (joined to villageNeeds): what each site delivered, who came home, idle sites, and sites that can be built. */
function worksNeeds(){ const r=[],first=n=>esc(n.split(' ')[0]);
 for(const id of worksStanding()){ const s=worksData().sites[id],l=s.last,W=WORKSITES[id],here=l&&l.week===G.week,o={img:W.img};
  const add=t=>r.push(need(id,W.n,t,'villageWorksite',id,o));
  if(here&&l.gold)add(Tx('Paid <b>{gold}g</b> last week',{gold:l.gold}));
  const n=here?goodsCount(l.goods):0; if(n)add(Txn(n,'Brought <b>{n} supply</b>','Brought <b>{n} supplies</b>'));
  if(here&&l.xp)add(Tx('<b>{first}</b> learned <b>+{xp} XP</b>',{first:first(l.who),xp:l.xp}));
  if(here&&l.home)add(Tx('<b>{first}</b> came home: {x}',{first:first(l.home.name),x:l.home.why==='stop'?
    Tx('stress limit reached ({stress})',{stress:l.home.stress}):
    l.home.why==='taught'?Tx('nothing more to learn'):Tx('plan finished')}));
  if(!workerAt(id))add(Tx('Idle: assign a hero'));
  if(!worksUpWhy(id))add(`${Tx('Upgrade to level {x}',{x:2})} · ${workUpCost(id)}g`); }
 for(const id of worksReady()){ const W=WORKSITES[id];
  r.push(need(id,W.n,Tx('A site outside the village: <span class="gold">{cost}g</span>',{cost:workCost(id)}),'hubBuild',null
    ,{img:W.img})); }
 return r; }
/** Where a worker stands beside the site (world cells). */
const worksStand=p=>[p.x-1.25,p.y+.75];
/** The walks to play now: still valid (hero and site as asked, not older than 45 s) and possible (not in still-mode). */
function worksWalkList(){ const now=Date.now(),W=worksData();
 return (villageStill()?[]:UI.vWork||[]).filter(r=>{ const h=G.roster.find(x=>x.id===r.id),s=h&&h.work&&W.sites[h.work];
  return !!h&&now-r.t0<45000&&(r.out?!!s&&s.plot===r.plot:!h.work); }); }
/** Gate to a plot: along the road, then off it to where the worker stands (reversed for the way home). */
function worksRoute(geo,plot){ const [sx,sy]=worksStand(vPlotSpots(geo)[plot]),[us,vs]=vUV(geo,sx,sy);
 const road=u=>vPt(geo,u,VMID+vRoadWave(u)+.1);
 const u0=VE+.45,pts=[road(u0)]; for(let u=u0+1.1;u<us-.3;u+=1.1)pts.push(road(u));
 pts.push(road(us),vPt(geo,us,vs)); return vSmoothLine(pts); }
/** Play the pending worker walks (a redraw mid-walk picks the walk up where it was). Called from villageWalkers. */
function villageWorkWalks(geo,gen){ const w=$('#vworld'),list=worksWalkList(); UI.vWork=list; if(!w)return;
 list.forEach(r=>{ const h=G.roster.find(x=>x.id===r.id),pts=worksRoute(geo,r.plot); if(!h)return;
  villageWalkOne(w,geo,r.out?pts:[...pts].reverse(),{hero:h,sz:.98,sp:.6,fade:r.out?[0,1]:[1,0],fin:.8,stay:r.out?1:0,done:e=>{
   if(gen!==_vWalkGen)return; UI.vWork=(UI.vWork||[]).filter(q=>q.id!==r.id); if(!r.out)return;
   e.classList.add('vidle'); /** @type {HTMLElement} */(e.querySelector('.vwk-flip')).style.transform='scaleX(1)'; }},
  -(Date.now()-r.t0),gen); }); }
/** Worker standing beside their site (tap = hero page); not drawn while they are still walking out. */
function worksWorkersHTML(geo){
 const walking=worksWalkList().filter(r=>r.out).map(r=>r.id);
 return vPlotSpots(geo).map(p=>{ const id=worksOnPlot(p.plot),h=id&&workerAt(id); if(!h||walking.includes(h.id))return '';
  const [x,y]=worksStand(p),cs=geo.cs,gl=villageHeroLight(h.cls),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'';
  return `<i class="vwk vhero vidle" data-act="villageHero" data-a1="${h.id}" title="${
    Tx('{h}, {name} (working)',{...heroTF(h),name:CLASSES[h.cls].name})}"
   style="--wk:.98;opacity:1;transform:translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px);z-index:15;
   animation-delay:-${(p.plot*1.7).toFixed(1)}s">`
   +`${glow}<i class="vwk-flip" style="transform:scaleX(1)"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`; }).join(''); }
/** What a week at home would bring now, as words ('' = nobody works, or their stress line sends them home). */
function homeYieldText(){ const all=worksStanding().map(workWeek).filter(Boolean);
 const sum=f=>all.reduce((a,y)=>a+f(y),0);
 const g=sum(y=>y.gold),n=sum(y=>goodsCount(y.goods)),xp=sum(y=>y.xp);
 return [g?`+${g}g`:'',n?Txn(n,'+{n} supply','+{n} supplies'):'',xp?Tx('+{xp} XP',{xp}):''].filter(Boolean).join(' · '); }
/** Does anybody work at a site now? With no yield (homeYieldText) it means that they all come home instead (worksEnd). */
function worksManned(){ return worksStanding().some(id=>!!workerAt(id)); }
/** The "Stay home" strip (embark page and worksite pages): only once a worksite stands. */
function homeStripHTML(){ if(!worksStanding().length)return ''; const why=homeWhy(),y=homeYieldText();
 return `<div class="pg-up ws-home"><div class="pg-up-txt"><b>${Tx('A week at home')}</b>
   <span class="small">${Tx('Nobody marches. {x}; the Tavern, Abbey and Sanitarium are free again.',{x:y?
     Tx('The worksites bring <span class="gold">{y}</span>',{y}):worksManned()?
     Tx('Everyone at work comes home first, so nothing comes in'):Tx('Nobody is at work, so nothing comes in')})}</span></div>
  <div class="act">${uiBtn({size:'sm',label:Tx('Stay home'),act:'stayHome',disabled:!!why})}${needText(why)}</div></div>`; }
/** Ask, then let the week pass at home and say what it brought. */
function stayHome(){ const why=homeWhy(); if(why){ SFX.deny(); toast(why); return; } SFX.click(); const y=homeYieldText();
 confirmModal(Tx('Stay home this week? {x} You cannot stay home two weeks in a row.',{x:y?Tx('The worksites bring {y}.',{y}):worksManned()?
   Tx('<b>Everyone at work comes home first</b>, so nothing comes in.'):Tx('<b>Nobody is at work</b>, so nothing comes in.')}),()=>{
  if(!homeWeek())return; if(y)SFX.coin(); else SFX.bell(); const built=villageDoneText();
  popRes('gold'); save(); render();
  toast(`${Tx('A quiet week at home{x}. Week {week} begins.',{x:y?` · ${y}`:'',week:G.week})}${built?' '+built:''}`); },Tx('Stay home')); }
function worksModal(id){ const W=WORKSITES[id];
 modal(`<div class="vmodal" data-vh="ws:${id}">
  ${uiHead(W.n,{art:W.img})}
  <p class="vm-about">${W.about}</p>${pageWorksite(id)}${homeStripHTML()}</div>`); }
registerFns({worksUp,stayHome,worksPlot,villageWorksite});
