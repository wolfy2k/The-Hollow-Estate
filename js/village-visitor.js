/* The Hollow Estate · js/village-visitor.js
   A visit (js/village-visit.js) as the player meets it: the figure beside the Notice Board (by the gate fire while no board stands),
   the news, the window with the two choices, the reminder at the Road Gate, the walk away down the road.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** How each visitor looks: [villager kind ('builder' = one of the builders), cloak, variant]; of two, the last one leads. */
const VISIT_LOOK={carpenter:[['builder','',2]],monk:[['monk','#3c2c20',1]],thief:[['elder','#3c4858',1]],
 family:[['child','#682c32',1],['wife','#543e2c',2]],merchant:[['sledge','',0],['traveller','#7a4a1e',0]],dice:[['traveller','#4c3952',1]],
 soldier:[['watch','#682c32',0]],widow:[['wife','#1b1a22',0]],quarter:[['sledge','',0],['watch','#3c4858',1]],
 death:[['death','#15151b',0]],pilgrims:[['child','#5a4a34',2],['monk','#4a3a2a',0]],deserter:[['traveller','#5b5f45',2]],
 kin:[['traveller','#5a3a30',1]],hunter:[['woodman','#4a5a3a',0]],tax:[['elder','#5a1f2a',0]]};
/** Death: a hood with a skull in its shadow and a scythe, long black cloth, no breath in the cold. */
VF_KIND.death=(c,v,s)=>{
  const scythe='<path d="M29.6 1L26.6 52" stroke="#3b2d20" stroke-width="2.2" stroke-linecap="round"/>'
   +`<path d="M30.2 1.6C22 -3.2 11 -1.6 4.6 5.2C12 2.4 21.6 2.6 29.8 5.6Z" fill="url(#vsteel)" ${vfInk(1)}/>`;
  const hood=`<path d="M10.2 17.6C9 9.4 11.6 2.8 17.4 1.6C23.2 2.6 25.6 8.6 24.6 17.2Z" fill="${c}" ${vfInk(1.1)}/>`
   +'<path d="M14.6 15.4C14 9.8 16 6.4 19.4 6.4C22.8 6.6 24 10.6 23.2 15.4Q19 18.4 14.6 15.4Z" fill="#05070b"/>'
   +'<path d="M17 9.4Q20 7.4 22.4 9.8L21.8 13.2L20.6 15H18.4L17.2 13Z" fill="#d9d8cc"/>'
   +'<circle cx="18.6" cy="11.2" r=".95" fill="#05070b"/><circle cx="21.2" cy="11.2" r=".95" fill="#05070b"/>';
  return vfFig({back:scythe,legs:'',cloak:vfCoat(c,{long:1,wide:1.6,belt:false})
   +'<path d="M13.4 22L11 47M18 21l.4 27M22.6 23l2.6 23" stroke="rgba(150,170,200,.16)" stroke-width="1" fill="none"/>',
   head:hood,arm:vfArm(c,'#d9d8cc',[28,26]),breath:false}); };
/** The merchant's sledge: two runners, a few boards, sacks under a rope. */
const visitSledge=()=>`<svg viewBox="0 0 56 56" aria-hidden="true"><ellipse cx="27" cy="52.6" rx="24" ry="2.8" fill="rgba(8,15,26,.46)"/>`
 +'<path d="M4 51.5H46C51 51.5 53.5 48 52 43.5M12 51V43M38 51V43" fill="none" stroke="#1a120c" stroke-width="3.6" stroke-linecap="round"/>'
 +'<path d="M4 51.5H46C51 51.5 53.5 48 52 43.5M12 51V43M38 51V43" fill="none" stroke="#7a5434" stroke-width="1.9" stroke-linecap="round"/>'
 +`<path d="M8 43C5 34 9 27.5 16 27.5C22 27.5 25 33 25 43Z" fill="#8a7450" ${vfInk(1.1)}/>`
 +`<path d="M21 43C19 32 23 24 31 24C39 24 43 33 41 43Z" fill="#6d5a3e" ${vfInk(1.1)}/>`
 +`<rect x="4" y="41.5" width="42" height="3.6" rx="1" fill="#6b482c" ${vfInk(1.1)}/>`
 +'<path d="M8 36Q24 40 42 34M25.5 26.5L33 22.5" fill="none" stroke="#c8a258" stroke-width="1.2" stroke-linecap="round"/>'
 +'<path d="M10.5 29.5Q16 26.5 21 29.5M24 26.5Q31 22.6 38 27" fill="none" stroke="#eef5fd" stroke-width="1.6" opacity=".7"/></svg>';
const visitSVG=([kind,c,v])=>kind==='builder'?vcBuilderSVG(v):kind==='sledge'?visitSledge():villageWalkerSVG(kind,c,v);
const visitFigures=k=>VISIT_LOOK[k].map(p=>`<i class="visit-p vp-${p[0]}">${visitSVG(p)}</i>`).join('');
/** Where they wait, as words for the news. */
const visitAt=()=>villageHouses().board?Tx('at the Notice Board'):Tx('by the gate fire');
/** What must stay in sight and under the finger: [x0,y0,x1,y1,weight] of every house and its plate, the Road Gate and its plate (cells). */
function visitKeep(geo){ const up=geo.portrait,s=villageSites(),ts=settings().text||1;
 const pw=46*ts/geo.cs,ph=(26+7*(ts-1))/geo.cs,m=geo.crop/geo.cs;
 const out=up?[[-9,0,m,99,6],[VSIDE-m,0,99,99,6]]:[]; // upright: also the sides of the screen
 for(const id in s){ const [w,h]=vSize(id),x=s[id][0]+VMARGIN,y=s[id][1]+VMARGIN,right=!up&&id==='board';
  const cx=right?x+1-pw:x+w/2,top=up?y+h-.12:y+h+.02-ph;
  out.push([x,y,x+w,y+h,.6],[cx-pw,top,cx+pw,top+ph,6]); }
 const [gx,gy]=vPt(geo,up?VE+.85:VE+.55,VMID),art=up?.75:1.35;
 out.push([gx-.9,gy-art,gx+.9,gy+art,4],[gx-pw,gy+art-.1,gx+pw,gy+art+.05+ph,6]); return out; }
/** Where they stand (feet, world cells): the clearest place around the Notice Board, best of all right under its plate;
 *  by the gate fire while no board stands. */
function visitSpot(geo){ const b=villageHouses().board,up=geo.portrait;
 if(!b){ const [x,y]=vPt(geo,V_FIRE[0],V_FIRE[1]); return up?[x-.5,y+1.2]:[x+1.35,y+.25]; }
 const ts=settings().text||1,half=(up?37:44)*ts/geo.cs,below=(up||geo.cs<40?32:18)*ts/geo.cs,keep=visitKeep(geo);
 const bx=b[0]+VMARGIN+.5,by=b[1]+VMARGIN+(up?.94+(26+7*(ts-1))/geo.cs:1.08)+.6; let best=[bx,by],low=1e9;
 for(let dx=-3;dx<=3;dx+=.5)for(let dy=-1.5;dy<=2;dy+=.25){ const x=bx+dx,y=by+dy;
  if(x<VMARGIN+.4||x>VE-.4||y<VMARGIN+.6||y>VE+(up?.6:geo.cs<40?-.6:.15))continue; // on the map, clear of the bar below
  const n=keep.reduce((a,[x0,y0,x1,y1,w])=>a+w*Math.max(0,Math.min(x+half,x1)-Math.max(x-half,x0))
   *Math.max(0,Math.min(y+below,y1)-Math.max(y-.62,y0)),Math.hypot(dx,dy)*.12);
  if(n<low-1e-6){ low=n; best=[x,y]; } }
 return best; }
/** The visitor on the map: the figure and a plate with the name; the whole piece opens the window. */
function visitHTML(geo){ const now=visitNow(); if(!now)return '';
 const n=VISITORS[now.k].n,[x,y]=visitSpot(geo),cs=geo.cs;
 return `<button class="vvisit" data-act="villageVisit" style="left:${(x*cs).toFixed(1)}px;top:${(y*cs).toFixed(1)}px"
  aria-label="${Tx('{n}, waiting for an answer',{n})}"><i class="vwk-glow" style="--wg:255,196,104"></i>${visitFigures(now.k)}
  <span class="vl"><span>${VISITORS[now.k].s||n}&nbsp;<b class="visit-mark">!</b></span></span></button>`; }
/** After an answer they walk down the road and out of sight (the storekeeper just goes back to work). */
function visitLeaves(geo,gen){ const g=UI.visitGo,w=$('#vworld'); UI.visitGo=null; if(!g||!w||villageStill()||g.k==='thief')return;
 const P=_vTer&&_vTer.paths,i=g.board&&P&&P.owners?P.owners.indexOf('board'):-1,road=u=>vPt(geo,u,VMID+vRoadWave(u));
 const cell=k=>{ const [x,y]=k.split(',').map(Number); return [x+.5+VMARGIN,y+.5+VMARGIN]; };
 const out=[V_FIRE[0]+1.6,V_FIRE[0]+3.2,V_FIRE[0]+5].map(road);
 const pts=vSmoothLine([g.at,...(i>=0?[...P.chains[i].map(cell),vPt(geo,VE-.1,VMID),vPt(geo,V_U0+.2,VMID)]:[]),...out]);
 VISIT_LOOK[g.k].forEach((p,j,all)=>villageWalkOne(w,geo,pts,{svg:visitSVG(p),kind:p[0],sz:p[0]==='child'?.68:1,sp:.55,fade:[1,0]},
  (all.length-1-j)*800,gen)); }

/* ---- News ---- */
let _vvT=0;
/** Say once who waits (and that the family's eldest has come), after the builders' news and once no window is open. */
function visitNews(wait=0){ clearTimeout(_vvT); const v=visitData(),h=v.came?heroById(v.came):null,now=v.now;
 if(!v.came&&!v.bet&&(!now||now.told)||UI.vBuild||!$('#vworld'))return;
 if(wait||$('#modal-root .modal')){ _vvT=setTimeout(visitNews,wait||700); return; } // check-ok: UI, waits for the window to close
 if(v.came){ delete v.came; save(); if(h){ SFX.bell(); toast(Tx('The family kept its word: {h}, Level {l}, joins your heroes',
  {...heroT(h),l:shownLevel(h)})); } visitNews(4200); return; }
 if(v.bet){ const b=v.bet; delete v.bet; save(); if(b.won)SFX.sparkle(); else SFX.bell(); toast(visitBetText(b)); visitNews(4200); return; }
 now.told=true; save(); SFX.bell(); toast(VISITORS[now.k].came(visitAt())); villageShow($('.vvisit')); }
/** A favour still open, said on the page where it counts (visitNote). */
function visitNoteHTML(at){ const t=visitNote(at); return t?`<span class="small visit-note">${t}</span>`:''; }
/** The first tile of the Notice Board. */
function visitNeed(){ const now=visitNow(); if(!now)return [];
 return [need('visit',VISITORS[now.k].n,Tx('Waits for your answer, and is gone next week'),'villageVisit',null,
  {fig:`<span class="visit-ic">${visitFigures(now.k)}</span>`,lvl:true})]; }

/* ---- The window ---- */
/** A hero's way to the next level, before and after `n` XP. */
function visitXpHTML(h,n){ const p=xpProgress(h),to=Math.min(p.need,p.have+n);
 const x=fromTo(p.have,to),c=p.need;
 return `<span class="small">${to>=c?Tx('XP {x} of {c}: Level {l}',{x,c,l:h.level+2}):Tx('XP {x} of {c}',{x,c})}</span>`; }
/** One row to pick from: what it is, what it means, its button. */
const visitRowHTML=(t,d,btn,why)=>`<div class="pg-up"><div class="pg-up-txt"><b>${gems(t)}</b><span class="small">${gems(d)}</span></div>
  <div class="act">${uiBtn({size:'sm',...btn,disabled:!!why})}${needText(why)}</div></div>`;
function visitPickHTML(o){ return `<h3 class="cz visit-ask">${o.ask}</h3><div class="pg-list">${o.rows().map(r=>{
 const btn={label:r.btn,act:'visitTake',a1:o.id,a2:r.arg};
 return r.hero?pgRow(r.hero,pgStress(r.hero,r.after,true)+(r.xp?visitXpHTML(r.hero,r.xp):''),
   `<div class="act">${uiBtn({size:'sm',...btn,disabled:!!r.why})}${needText(r.why)}</div>`,!!r.why)
  :visitRowHTML(r.t,r.d,btn,r.why); }).join('')}</div>`; }
/** What an offer gives, what it costs, then what is good to know. */
const visitFx=fx=>['+','-',''].flatMap(k=>fx.filter(f=>f[0]===k));
/** The same sheet as for people on the road (uiPerson), with the visitor's figure beside their words: on the map they are tiny.
 *  An offer that needs a hero, a trinket or a number asks for it on a second page. */
function visitModal(){ const now=visitNow(),V=VISITORS[now.k],opts=visitOpts(),step=opts.find(o=>o.id===UI.visitStep&&o.rows&&!o.why);
 const none=now.k==='thief'?Tx('No answer: the supplies stay lost.')
  :now.k==='tax'?Tx('No answer is a refusal.'):Tx('No answer: nothing changes.');
 modal(step?uiPerson({n:step.t,vh:'visit',body:visitPickHTML(step),
   foot:uiFoot([{label:Tx('Back'),act:'visitPick',a1:'',flat:true}])})
  :uiPerson({n:V.n,vh:'visit',pic:visitFigures(now.k),say:V.say(now),about:V.about?V.about(now):'',
   offers:opts.map(o=>({t:o.t,fx:visitFx(o.fx),why:o.why,act:o.rows?'visitPick':'visitTake',a1:o.id})),
   foot:`<p class="small visit-wait">${Tx('They wait until next week.')} ${none}</p>`}));
 tapHold($('#modal-root .modal-wrap')); }
/** Tap on the figure, the board's tile or the Road Gate's reminder. */
function villageVisit(){ if(_vSwallow||UI.vBuild||!visitNow())return; SFX.click(); UI.visitStep='';
 const now=visitNow(); if(!now.told){ now.told=true; save(); } visitModal(); }
function visitPick(id){ SFX.click(); UI.visitStep=id; visitModal(); }
/** Take a choice: the purse and the map show it, a line says what came of it, and the visitor walks off. */
function visitTake(id,arg){ const now=visitNow(); if(!now)return;
 const at=visitSpot(villageGeo()),was={gold:G.gold,crests:G.crests,busts:G.busts};
 const text=visitDo(id,arg); if(text===null)return; const paid=Object.keys(was).filter(k=>G[k]!==was[k]);
 UI.visitGo={k:now.k,at,board:!!villageHouses().board}; UI.visitStep=''; if(paid.length)SFX.coin(); else SFX.bell();
 save(); popRes(...paid); closeModal(); render(); if(text)toast(text); }
registerFns({villageVisit,visitPick,visitTake});
