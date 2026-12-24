/* The Hollow Estate · js/village-guide.js
   First steps in a new village, one at a time: raise the Stagecoach, raise Supplies, stock food, open the Road Gate.
   The step is worked out from the campaign and the screen (nothing to get stuck, a reload changes nothing); it ends when the first
   expedition sets out, on Skip, or with the tutorial switched off in Settings.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const VTOUR_HOUSES=['coach','shop'];
/** Whether the first steps are still being shown. */
function villageGuideOn(){ const st=G.stats;
 return !(G.tutDone||settings().tutOff||(G.tut&&G.tut.village)||G.missionsDone||pathBest()||(st&&st.expeditions)); }
/** The current step: `n` of 4, the line to show and `at`, a selector for the one thing to press
    (with a page open also the thing behind it, so closing the page needs no redraw). Null when there is nothing to teach. */
function villageGuideStep(){ if(!G||!villageGuideOn())return null;
 const h=villageHouses(),id=VTOUR_HOUSES.find(k=>!h[k]);
 if(id)return villageGuideRaise(id,VTOUR_HOUSES.indexOf(id)+1);
 if(UI.vBuild)return {n:3,t:Tx('Both houses stand. Press Done to leave Build'),at:'[data-act="villageBuild"]'};
 const inShop=$('#modal-root .vmodal[data-vh="shop"]');
 if(!G.store.food&&G.gold>=provPrice('food'))return {n:3,t:Tx('The road is long and cold. Open <b>Supplies</b> and stock food for it.'),
  at:'#modal-root [data-act="restockProv"],.vh[data-house="shop"]'};
 return {n:4,t:Tx('Your four heroes are waiting. Open the <b>Road Gate</b> and take the road.'),
  at:(inShop?'#modal-root :is(.modal-x,.foot-page .btn),':'')+'.vgate'}; }
/** Raising one of the two free houses: open Build, open the plans, pick it, place it. */
function villageGuideRaise(id,n){ const name=vBuildOf(id).n;
 if(!UI.vBuild)return {n,t:n===1?Tx('The village lies in ruins. Open <b>Build</b> and raise the {name}, so new heroes can arrive.',{name})
  :Tx('Open <b>Build</b> and raise the {name}, to buy food and oil for the road.',{name}),at:'[data-act="villageBuild"]'};
 if(UI.vPlace)return {n,t:'',at:''}; // the dock already says where to put it
 return UI.vTray?{n,t:Tx('Pick the {name}: free to raise',{name}),at:`.vplan[data-a1="${id}"]`}
  :{n,t:Txn(n,'First the {name}: tap ＋ Add','Now the {name}: tap ＋ Add',{name}),at:'[data-act="villagePlanList"]'}; }
/** The card over the map. In Build mode the dock's own status line carries the text instead (villageStatusHTML). */
function villageGuideHTML(){ const s=UI.vBuild?null:villageGuideStep();
 return s?`<div class="vguide" role="status"><p><span class="vguide-n">${Tx('{s} of 4',{s:s.n})}</span> ${s.t}</p>
  ${uiBtn({label:Tx('Skip'),act:'villageGuideSkip',size:'sm',aria:Tx('Skip the first steps')})}</div>`:''; }
/** Put the pulse on the one thing to press (after every redraw of the map, the dock or a page). */
function villageGuideMark(){ $$('.vg-hi').forEach(e=>e.classList.remove('vg-hi'));
 const s=villageGuideStep(); if(!s||!s.at)return;
 $$(s.at).filter(el=>el.getClientRects().length).forEach(el=>{ el.classList.add('vg-hi');
  if(el.matches('.vplan'))el.scrollIntoView({block:'nearest'}); }); }
function villageGuideSkip(){ SFX.click(); G.tut=G.tut||{}; G.tut.village=true; save(); $('.vguide')?.remove(); villageGuideMark(); }
registerFns({villageGuideSkip});
