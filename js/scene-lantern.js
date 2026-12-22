/* The Hollow Estate — Ještěd · js/scene-lantern.js
   The lantern in the HUD: the light button beside Map (a 4-pane gauge = the light band, plus what the light does now),
   the lantern panel it opens (every light level and its effects, when the next one comes, oil), and the banner when
   a light level is lost. The panel shares the map's floating panel (#minimap) and state pattern, so only one is open.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Four panes, lit up to the band (4 Radiant … 0 Pitch Black): the lantern glass on the canvas, in small. */
function lightGauge(band){
 return `<span class="lg-g" aria-hidden="true">${[1,2,3,4].map(i=>`<i class="lg-p${i<=band?' on':''}"></i>`).join('')}</span>`; }
/** One effect as a coloured word (the lantern panel lists them all). */
function lightFxHTML(e){ return `<b class="${e[1]}">${esc(e[0])}</b>`; }
/** Light button: its background is the meter (filled to the light, coloured by band) under the band's name.
 *  Light just lost lingers as a pale chip that burns off; a band change pulses the button (the banner says what it means). */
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
 if(s.torchBand!=null&&band<s.torchBand&&!C&&!s.ended&&lightAlertsOn())lightDropBanner(band);
 s.torchBand=band; }
/** A light level was lost: name it and say what changed (real time, so it can be read at any game speed). */
function lightDropBanner(band,tries=0){ const bn=$('#banner'); if(!bn)return;
 // never over another banner: wait for it to clear (it is tap-dismissable), for a few seconds at most
 if(bn.classList.contains('show')){ if(tries<24)setTimeout(()=>{ if(EXP&&!EXP.combat&&torchBand()===band)lightDropBanner(band,tries+1); },500); return; }
 const fx=torchEffects(band).filter(e=>e[1]!=='none').slice(0,3).map(e=>e[0]);
 const what=band===3?(isExterior()?Tx('Uncharted boards no longer read'):Tx('Rooms ahead no longer in plain view')):fx.join(' · ');
 const tail=band===0?(EXP.prov.oil>0?` · ${Tx('burn oil')}`:isExterior()?` · ${Tx('rest by the next camp fire to relight')}`:''):'';
 showBanner(torchLabel(band).toUpperCase(),esc(what+tail),band<=1,4200,true); }
/** When the next light level comes, from the drain per crossroads (road) or per room (indoors). */
function lightNextText(){ const band=torchBand(); if(band===0)return Tx('The lantern is out.');
 const ext=isExterior(),[lo,hi]=ext?TUNE.exterior.torchStep:TUNE.torch.walkStep,lose=EXP.torch-torchBandFloor(band)+1;
 const a=Math.max(1,Math.ceil(lose/hi)),b=Math.max(1,Math.ceil(lose/lo));
 const unit=ext?'crossroads':b===1?'room':'rooms';
 return Tx('{torchLabel} in about {x} {unit} (−{lo} to −{hi} light each)',{torchLabel:torchLabel(band-1),x:a===b?a:a+'–'+b,unit,lo,hi}); }
/** The lantern panel: every light level with its effects (the current one marked), the next level, oil. */
function renderLanternPanel(mm){ const band=torchBand(),ext=isExterior(),T=TUNE.torch;
 const rows=[4,3,2,1,0].map(b=>`<div class="lt-row${b===band?' cur':''}" data-band="${b}">
  <b class="lt-n">${lightGauge(b)}${torchLabel(b)}</b>
  <span class="lt-fx">${torchEffects(b).map(lightFxHTML).join('')}</span></div>`).join('');
 const oil=`${Tx('Lantern Oil +{x} light',{x:T.oilGain})}${ext&&!T.oilOnRoad?` · ${Tx('burn it at a camp')}`:''} · ${
   Tx('{oil} in supplies',{oil:EXP.prov.oil})}`;
 const X=TUNE.exterior,fire=ext?
   Tx('Rest by a camp fire (once per camp): +{restTorchGain} light, and never below {restTorchFloor}. Oil on top keeps the lantern '
     +'bright.',{restTorchGain:X.restTorchGain,restTorchFloor:X.restTorchFloor})
   :Tx('{restTip}: +{restTorchGain} light.',{restTip:place().restTip,restTorchGain:TUNE.expedition.restTorchGain});
 mm.innerHTML=`<h3>${Tx('The Lantern')} · ${Tx('Light {x}/100',{x:Math.round(EXP.torch)})}</h3>
  <p class="small map-intro">${
    Tx('The less light, the less you can read of what lies ahead, and the more every step wears the party down.')}</p>
  <div class="lt-ladder">${rows}</div>
  <p class="small lt-next">${esc(lightNextText())}</p><p class="small lt-oil">${esc(oil)}</p>
  <p class="small lt-oil">${esc(fire)}</p>
  <div class="row lt-foot"><button class="lt-switch" role="switch" aria-checked="${lightAlertsOn()}" data-act="toggleLightAlerts">
   <i class="lt-knob"></i><span>${Tx('Light alerts')}</span></button>
   <button class="ghost" data-act="toggleLight">${Tx('Close')}${kbd('(L)',' ')}</button></div>`; }
/** Notifications (the banner) when the lantern drops a level; on unless the player switched them off. */
function lightAlertsOn(){ return settings().lightAlerts!==false; }
function toggleLightAlerts(){ SFX.click(); settings().lightAlerts=!lightAlertsOn();
 try{ localStorage.setItem('hollow-estate-settings',JSON.stringify(settings())); }catch(e){}
 save(); updateHUD(); }
/** Open/close the lantern panel; it shares the map's panel, so opening one closes the other. */
function toggleLight(){ const s=scene(); s.lightOpen=!s.lightOpen; if(s.lightOpen){ s.mapOpen=false; s.lootOpen=false; } SFX.click(); updateHUD(); }
registerFns({toggleLight,toggleLightAlerts});
