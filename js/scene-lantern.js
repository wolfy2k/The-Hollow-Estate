/* The Hollow Estate · js/scene-lantern.js
   The lantern in the HUD: the light button beside Map (a 4-pane gauge = the light band, plus what the light does now),
   the lantern panel it opens (the light now beside the next level: what each lets you know and costs; oil), and the event when
   a light level is lost. The panel shares the map's floating panel (#minimap) and state pattern, so only one is open.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Light button: its background is the meter (filled to the light, coloured by band) under the band's name.
 *  Light just lost lingers as a pale chip that burns off; a band change pulses the button (the event says what it means). */
function hudLight(C){ const s=scene(),band=torchBand(),t=clamp(Math.round(EXP.torch),0,100);
 const tl=$('#btn-light'),fill=tl&&tl.querySelector('.lb-fill'),ghost=tl&&tl.querySelector('.lb-ghost'),lab=$('#hud-torch-label');
 if(!tl||!fill||!ghost||!lab)return;
 const was=tl.dataset.t==null?t:+tl.dataset.t,wasBand=tl.dataset.band==null?band:+tl.dataset.band;
 if(t!==was||!fill.style.width){
  ghost.style.transition='none'; ghost.style.left=t+'%'; // the ghost covers only the light just lost, never the fill
  if(t<was&&!reducedMotion()){ // the lost light jumps to a chip from the new to the old level, then burns off after a beat
   ghost.style.width=(was-t)+'%'; void ghost.offsetWidth; ghost.style.transition=''; }
  fill.style.width=t+'%'; ghost.style.width='0%'; tl.dataset.t=String(t); }
 if(band!==wasBand&&!reducedMotion()){ const k=band<wasBand?'pulse-down':'pulse-up';
  tl.classList.remove('pulse-down','pulse-up'); void tl.offsetWidth; tl.classList.add(k);
  tl.addEventListener('animationend',()=>tl.classList.remove(k),{once:true}); }
 lab.textContent=torchLabel(band);
 tl.dataset.band=String(band); tl.classList.toggle('low',band<=1); tl.setAttribute('aria-pressed',String(!!s.lightOpen));
 tl.setAttribute('aria-label',
   Tx('The lantern (L): light {t} of 100, {torchLabel}, {torchEffects}',
    {t,torchLabel:torchLabel(band),torchEffects:torchEffects(band).map(e=>e[0]).join(', ')}));
 if(s.torchBand!=null&&band<s.torchBand&&!C&&!s.ended&&lightAlertsOn())lightDropEvent(band);
 s.torchBand=band; }
/** A light level was lost: name it and say what changed (real time, so it can be read at any game speed). */
function lightDropEvent(band){ SFX.gutter(-.2);
 const fx=torchEffects(band).filter(e=>e[1]!=='none').slice(0,3).map(e=>e[0]);
 const what=band===3?(isExterior()?Tx('The map shows less of the road ahead')
  :summitOn()?Tx('Clearings ahead no longer in plain view'):Tx('Rooms ahead no longer in plain view')):fx.join(' · ');
 const tail=EXP.prov.oil>0?` · ${Tx('burn oil to brighten it')}`:band===0&&isExterior()?` · ${Tx('rest by the next camp fire to relight')}`:'';
 showEvent(Tx('The lantern: {x}',{x:torchLabel(band)}),esc(what+tail),{icon:'fire',bad:band<=1}); }
/** Steps until the lantern falls to `level`, when each burns `burn` (and what the messenger or the storm takes with it). */
function stepsToLight(level,burn){ const race=!isExterior()&&mission().objective==='race'; let t=EXP.torch,n=0;
 while(torchBand(t)>level&&n<99){ n++;
  t=Math.max(0,t-burn-(isExterior()&&EXP.escort?EXP.escort.light:0)-(race?Math.round(((EXP.storm||0)+n)*TUNE.summit.stormDrain):0)); }
 return n; }
/** When another light level comes: a darker one after so many steps, a brighter one with so much oil. */
function lightWhen(level){ const T=TUNE.torch;
 if(level>torchBand())return Tx('With {n} oil',{n:Math.ceil((torchBandFloor(level)-EXP.torch)/T.oilGain)});
 const [lo,hi]=isExterior()?TUNE.exterior.torchStep:T.walkStep,a=stepsToLight(level,hi),b=stepsToLight(level,lo),x=a===b?a:`${a}–${b}`;
 if(b===1)return byPlace(Tx('At the next crossroads'),Tx('In the next clearing'),Tx('In the next room'));
 return byPlace(Tx('In {x} crossroads',{x}),Tx('In {x} clearings',{x}),Tx('In {x} rooms',{x})); }
/** How often something befalls a walk in this light, all of it in one number (owner 2027-01-01): between two crossroads
 *  (exterior.events), or to a new room (expedition.events). On the road a trap waits only below Bright, so it is named there. */
function walkOdds(band){ const ext=isExterior(),E=ext?TUNE.exterior.events:TUNE.expedition.events;
 const pct=Math.round(Object.values(E).reduce((a,l)=>a+l[band],0)*100);
 const what=!ext?Tx('{pct}% chance of a trap or a blocked way',{pct})
  :E.trap[band]>0?Tx('{pct}% chance of a find, an ambush, a snow slide or a trap',{pct})
  :Tx('{pct}% chance of a find, an ambush or a snow slide',{pct});
 if(band>0||!(ext||summitOn()))return what;
 return `${what}. ${Tx('Wisps may lead you down the wrong track ({pct}%).',{pct:Math.round(TUNE.torch.strayChance*100)})}`; }
/** What the boards or doors ahead say in this light (signVeil, doorSight). */
function lightReads(band){
 if(band===0)return Tx('Nothing new');
 if(isExterior())return band===1?Tx('Only whether foes, a find or a person waits there')
  :band===2?Tx('What waits there, but not your chances or the pay'):Tx('What waits there, your chances and the pay');
 if(summitOn())return band===1?Tx('Only whether foes or a find waits there, once scouted')
  :band===4?Tx('What waits in every clearing ahead'):Tx('What waits in the clearings you have scouted');
 return band===1?Tx('Only whether foes or a find waits there, once scouted')
  :band===4?Tx('What waits behind every door'):Tx('What waits behind the doors you have scouted'); }
/** How far the map shows the road, or how often rooms ahead are scouted (darkScout). */
function lightSees(band){
 if(isExterior()){ const n=TUNE.exterior.paths.sight[band];
  return band===0?Tx('Nothing new'):n?Tx('{n} crossroads ahead',{n}):Tx('Only the next crossroads'); }
 const pct=Math.round(darkScout(1,band)*100);
 return pct>=100?Tx('As often as usual'):pct?Tx('Only {pct}% as often',{pct}):Tx('Never'); }
/** What the dark takes from every hero's nerve, on the way and in a fight (extStepTorch, corridorEvent, nextRound). */
function lightNerve(band){ const B=TUNE.torch,walk=stressRoad(B.walkStress[band]);
 const round=stressRoad([B.roundStressDark,B.roundStressDim,B.roundStressLow,0,0][band]);
 return !walk&&!round?Tx('No stress'):byPlace(Tx('+{walk} stress each crossroads, +{round} each fight round',{walk,round}),
  Tx('+{walk} stress each clearing, +{round} each fight round',{walk,round}),
  Tx('+{walk} stress each room, +{round} each fight round',{walk,round})); }
/** What light decides, a row each: [what it is about, its words in a light level]. Whole sentences, no shorthand (owner 2027-01-01).
 *  A third `true`: of this one thing the dark gives more. @returns {[string,(band:number)=>string,boolean?][]} */
function lightRows(){ return [
 [byPlace(Tx('Signposts tell you'),Tx('Signposts tell you'),Tx('Doors tell you')),lightReads],
 [byPlace(Tx('The map shows'),Tx('You scout the clearings ahead'),Tx('You scout the rooms ahead')),lightSees],
 [Tx('When a foe prepares a big attack'),b=>b===0?Tx('You get no warning')
  :b===1?Tx('You see it coming, but not whom it will hit'):Tx('You see whom it will hit')],
 [Tx('The dark costs every hero'),lightNerve],
 [byPlace(Tx('On the way to a crossroads'),Tx('On the way to a new clearing'),Tx('On the way to a new room')),walkOdds],
 ...!isExterior()&&mission().asleep?[sleepRow()]:[]]; }
/** In a place where the staff sleeps: how lightly (wakeChance); here the darker light is the better. @returns {[string,(band:number)=>string,boolean]} */
function sleepRow(){ return [Tx('When you sneak past sleepers'),b=>Tx('{pct}% they wake',{pct:Math.round(wakeChance(b)*100)}),true]; }
/** The button that burns an oil here: what it would bring, or why it cannot. In a fight it is the belt's oil: once a turn, on yours. */
function lanternOilBtn(){ const C=EXP.combat,n=EXP.prov.oil,t=Math.round(EXP.torch),to=Math.min(100,t+TUNE.torch.oilGain);
 const u=C&&activeUnit(),turn=!C||!!u&&u.side==='hero'&&C.phase==='player'&&!C.provUsed;
 const say=n<1?Tx('None in the pack'):EXP.torch>=100?Tx('The lantern is full'):!turn?Tx('Once a turn, on your turn')
  :`${t} → ${to} ${torchLabel(torchBand(to))}`;
 return uiBtn({act:'lanternOil',tone:'primary',cls:'lt-burn',disabled:n<1||EXP.torch>=100||!turn,
  label:`<span>${Tx('Burn oil')} <small>${Tx('({n} left)',{n})}</small></span><span class="lt-to">${say}</span>`}); }
function lanternOil(){ if(!EXP)return; if(EXP.combat)combatProv('oil'); else useOil(); }
/** The light levels beside the one that burns now, darkest first. */
function otherLights(){ return [0,1,2,3,4].filter(b=>b!==torchBand()); }
/** Arrows of the right column: the next darker (-1) or brighter (1) level to compare with. */
function lanternLook(d){ const o=otherLights(),i=clamp(o.indexOf(lanternBeside())+Number(d),0,3);
 SFX.click(); scene().lightSee=o[i]; updateHUD(); }
/** The level shown beside the present one: the one looked up, else the next darker (with the lantern out: what one oil brings). */
function lanternBeside(){ const band=torchBand(),see=scene().lightSee;
 return see!=null&&see!==band?see:band?band-1:torchBand(TUNE.torch.oilGain); }
/** Left the light now, right the level beside it: what each row says in both (worse red, better green). */
function lanternCompareHTML(){ const band=torchBand(),see=lanternBeside(),i=otherLights().indexOf(see);
 const arrow=(d,label,aria,off)=>uiBtn({act:'lanternLook',a1:d,flat:true,cls:'lt-arrow',label,aria,disabled:off});
 return `<div class="lt-cmp"><div class="lt-col"><small>${Tx('Now')}</small><b class="lt-name">${torchLabel(band)}</b></div>
  <div class="lt-col lt-see">${arrow(-1,'‹',Tx('A darker light'),i===0)}
   <div><small>${lightWhen(see)}</small><b>${torchLabel(see)}</b></div>${
   arrow(1,'›',Tx('A brighter light'),i===3)}</div>
  ${lightRows().map(([what,say,dark])=>{ const now=say(band),then=say(see),same=now===then,worse=dark?see>band:see<band;
   return `<div class="lt-what">${what}</div><div class="lt-say">${now}</div><div class="lt-say ${same?'same':worse?'bad':'good'}">${
    same?Tx('The same'):then}</div>`; }).join('')}</div>`; }
/** The lantern panel: the meter (its dark end burns away on the next step), oil, and the light now beside another level. */
function renderLanternPanel(mm){ const band=torchBand(),ext=isExterior(),t=Math.round(EXP.torch),T=TUNE.torch,X=TUNE.exterior;
 const on=/** @type {HTMLElement} */(document.activeElement),{act,a1}=mm.contains(on)?on.dataset:{act:'',a1:''}; // the keyboard stays here
 const left=Math.max(0,t-(ext?X.torchStep:T.walkStep)[1]),marks=[T.dim,T.bright,T.radiant];
 const fire=ext?Tx('Resting by a camp fire adds {restTorchGain} light, or brings it up to {restTorchFloor}.',
   {restTorchGain:X.restTorchGain,restTorchFloor:X.restTorchFloor})
  :Tx('{restTip}: +{restTorchGain} light.',{restTip:place().restTip,restTorchGain:TUNE.expedition.restTorchGain});
 mm.innerHTML=`${uiHead(Tx('Lantern'),{x:'toggleLight',tip:Tx('Close')+kbd('(L)',' ')})}
  <div class="lt-body" data-band="${band}"><div class="lt-top"><b class="lt-name">${torchLabel(band)}</b><span>${t}/100</span></div>
  <div class="lt-bar" aria-hidden="true"><i class="lt-goes" style="width:${t}%"></i><i style="width:${left}%"></i>${
   marks.map(m=>`<u style="left:${m}%"></u>`).join('')}</div>
  <div class="lt-marks" aria-hidden="true">${[1,2,3,4].map(b=>`<span${b===band?' class="cur"':''}>${torchLabel(b)}</span>`).join('')}</div>
  ${lanternOilBtn()}<p class="small lt-fire">${esc(fire)}</p>${lanternCompareHTML()}
  ${setRowHTML(Tx('Light alerts'),lightAlertsOn(),on=>({act:'setLightAlerts',a1:on}))}</div>`;
 if(act){ const sel=/** @type {HTMLElement|null} */(mm.querySelector(`[data-act="${act}"]${a1?`[data-a1="${a1}"]`:''}:not(:disabled)`)
   ||mm.querySelector('.x-btn')); if(sel)sel.focus({preventScroll:true}); } }
/** Notifications (an event) when the lantern drops a level; on unless the player switched them off. */
function lightAlertsOn(){ return settings().lightAlerts!==false; }
function setLightAlerts(on){ SFX.click(); settings().lightAlerts=!!on;
 try{ localStorage.setItem('hollow-estate-settings',JSON.stringify(settings())); }catch(e){}
 saveAside(); updateHUD(); }
/** Open/close the lantern panel; it shares the map's panel, so opening one closes the other. */
function toggleLight(){ scene().lightSee=null; roadPanel('lightOpen'); }
registerFns({toggleLight,setLightAlerts,lanternOil,lanternLook});
