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
  return id?worksSiteHTML(id,p,geo):lit.includes(p.plot)?worksLitHTML(p,geo):p.cleared?'':worksStakeHTML(p,geo); }).join('')
  +worksWorkersHTML(geo); }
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
/** What a week of `plan` brings a hero, as words: "120g", "3 rations", or both. */
function worksYieldText(h,plan){ const y=weekYield(h,plan);
 return [y.gold?`${y.gold}g`:'',y.food?`${y.food} ration${y.food===1?'':'s'}`:''].filter(Boolean).join(' · '); }
/** Ledger chips of a site: last week's report, the total, weeks worked. */
function worksLedger(id,s){ const l=s.last,t=s.total;
 const words=(g,f)=>[g?`${g}g`:'',f?`${f} ration${f===1?'':'s'}`:''].filter(Boolean).join(' · ');
 const sum=id==='lodge'?words(t.gold,t.food)||'nothing yet':`${t.gold}g`;
 const last=!l||l.week!==G.week?'':l.idle?'idle':words(l.gold,l.food)||'nothing';
 return pgChips([last&&`Last week: ${last}`,`In total: ${sum}`,`Weeks worked: ${s.worked}`]); }
/** One line of choice buttons: a label, then a button per choice (the current one pressed). */
function worksChoice(label,btns){
 return `<div class="ws-row"><span class="ws-lab">${label}</span>
  <div class="btn-group ws-btns">${btns.map(b=>uiBtn(b)).join('')}</div></div>`; }
/** The three rows a worksite is set with: Work (what), For (how long), Stop if (stress line). */
function worksPlanRows(id,s,w){ const T=TUNE.works,W=WORKSITES[id],ref=w||{level:1};
 const work=Object.keys(T.sites[id].plans).map(k=>{ const p=T.sites[id].plans[k];
  const sub=`${worksYieldText(ref,p)} · +${weekStress(ref,p)} stress`;
  return {label:`${W.plans[k]}<span class="ws-sub">${sub}</span>`,act:'workSetPlan',a1:id,a2:k,pressed:s.plan===k}; });
 const long=T.weeks.map(n=>({label:n?`${n} week${n>1?'s':''}`:'Until stopped',act:'workSetWeeks',a1:id,a2:n,pressed:s.weeks===n}));
 const stop=Object.keys(T.stops).map(k=>({label:`${WORKSTOPS[k]} ${T.stops[k]}`,act:'workSetStop',a1:id,a2:k,pressed:s.stop===k}));
 return `<div class="ws-plan">${worksChoice('Work',work)+worksChoice('For',long)+worksChoice('Stop if',stop)}</div>`; }
/** The worker: portrait, stress, weeks left, how long until the line stops them, and Call home. */
function worksWorkerHTML(id,s,w){ const st=weekStress(w,workPlan(id)),n=Math.max(0,Math.floor((TUNE.works.stops[s.stop]-w.stress)/st));
 const left=s.left!=null?`${s.left} week${s.left===1?'':'s'} left`:'Until stopped';
 const est=n?`About ${n} week${n===1?'':'s'} before ${WORKSTOPS[s.stop]} stops them.`:`${WORKSTOPS[s.stop]} stops them next week.`;
 return `<p class="small ws-est">${est}</p>`
  +pgList([pgRow(w,pgStress(w,w.stress+st)+`<span class="small">${left}</span>`,
   `<div class="act">${uiBtn({label:'Call home',act:'workRecall',a1:w.id})}</div>`)],''); }
/** With nobody at work: every hero, ready ones first, each with Assign or the reason they cannot. */
function worksPickHTML(id){ const plan=workPlan(id);
 const row=h=>{ const why=workWhy(h,id),y=worksYieldText(h,plan);
  return pgRow(h,pgStress(h,h.stress+weekStress(h,plan))+`<span class="small">A week: ${y}</span>`,
   why?pgOffBtn('Assign',why):`<div class="act">${uiBtn({label:'Assign',act:'workAssign',a1:h.id,a2:id})}</div>`,!!why); };
 return pgWhy('Nobody works here. Pick a hero: they gain stress each week and no experience.')
  +pgList(pgOrder(G.roster,h=>!workWhy(h,id)).map(row),'No heroes. The stagecoach brings more.'); }
/** The page of a worksite: ledger, the three plan rows, then the worker or the list of heroes to send. */
function pageWorksite(id){ const s=worksData().sites[id],w=workerAt(id);
 return worksLedger(id,s)+worksPlanRows(id,s,w)+(w?worksWorkerHTML(id,s,w):worksPickHTML(id)); }
/** On the hero page of a worker: where they work, with Call home and a way to the site's page. */
function heroWorkHTML(h){ const s=h.work&&worksData().sites[h.work]; if(!s)return ''; const W=WORKSITES[h.work];
 const left=s.left!=null?` · ${s.left} week${s.left===1?'':'s'} left`:'';
 return `<div class="pg-up hp-work"><span>Working at the ${esc(W.n)} · ${W.plans[s.plan]}${left} (${WORKSTOPS[s.stop]})</span>
  <span class="spacer"></span>${uiBtn({label:'Open the '+W.n.split(' ').pop(),act:'villageWorksite',a1:h.work,tone:'quiet'})}
  ${uiBtn({label:'Call home',act:'workRecall',a1:h.id})}</div>`; }
/** Notice Board tiles (joined to villageNeeds): what each site delivered, who came home, idle sites, and sites that can be built. */
function worksNeeds(){ const r=[],first=n=>esc(n.split(' ')[0]);
 for(const id of worksStanding()){ const s=worksData().sites[id],l=s.last,W=WORKSITES[id],here=l&&l.week===G.week,o={img:W.img};
  const add=t=>r.push(need(id,W.n,t,'villageWorksite',id,o));
  if(here&&l.gold)add(`Paid <b>${l.gold}g</b> last week`);
  if(here&&l.food)add(`Brought <b>${l.food} ration${l.food===1?'':'s'}</b>`);
  if(here&&l.home)add(`<b>${first(l.home.name)}</b> came home: ${l.home.why==='stop'?`stress ${l.home.stress} (${WORKSTOPS[s.stop]})`
   :l.home.why==='weeks'?'plan finished':'storehouse full'}`);
  if(!workerAt(id))add('Idle: assign a hero'); }
 for(const id of Object.keys(TUNE.works.sites))if(worksPlotsOpen()&&!worksBuildWhy(id)){ const W=WORKSITES[id];
  r.push(need(id,W.n,`A site by the road: <span class="gold">${TUNE.works.sites[id].cost}g</span>`,'hubBuild',null,{img:W.img})); }
 return r; }
/** Worker standing beside their site (tap = hero page). Hidden in Build mode, like the heroes waiting at the houses. */
function worksWorkersHTML(geo){ if(UI.vBuild)return '';
 return vPlotSpots(geo).map(p=>{ const id=worksOnPlot(p.plot),h=id&&workerAt(id); if(!h)return '';
  const x=p.x-1.05,y=p.y+.75,cs=geo.cs,gl=villageHeroLight(h.cls),glow=gl?`<i class="vwk-glow" style="--wg:${gl}"></i>`:'';
  return `<i class="vwk vhero vidle" data-act="villageHero" data-a1="${h.id}" title="${esc(h.name)}, ${CLASSES[h.cls].name} (working)"
   style="--wk:.98;opacity:1;transform:translate(${(x*cs).toFixed(1)}px,${(y*cs).toFixed(1)}px);z-index:15;
   animation-delay:-${(p.plot*1.7).toFixed(1)}s">`
   +`${glow}<i class="vwk-flip" style="transform:scaleX(-1)"><i class="vwk-fig">${villageHeroSVG(h.cls)}</i></i></i>`; }).join(''); }
function worksModal(id){ const W=WORKSITES[id];
 modal(`<div class="vmodal" data-vh="ws:${id}">
  <div class="vm-head"><img class="vm-art" src="assets/${W.img}.webp" alt=""><h2>${W.n}</h2></div>
  <p class="vm-about">${W.about}</p>${pageWorksite(id)}</div>`); }
registerFns({worksPlot,villageWorksite});
