/* The Hollow Estate — Ještěd · js/scene-supplies.js
   Exploration provisions (oil, food, Signal Flare): one state feeds the dock buttons on wide
   screens and the Items dialog on phones (the dock keeps room for the real choices).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** What each provision can do right now: label, sub-line, tooltip and whether it is disabled. */
function provState(room){
 const gain=Math.min(25,Math.max(0,100-Math.round(EXP.torch))),full=gain<=0,noOil=EXP.prov.oil<=0;
 const lock=isExterior()&&!extAtCamp(); // oil and food work only AT a camp: not on the road leg that leaves it
 const rested=partyHeroes().every(x=>x.hp>=maxHp(x)&&x.stress<=0),noFood=EXP.prov.food<1,rat=n=>n+' ration'+(n===1?'':'s');
 const bg=isExterior()?roadBonus(extAtCamp()?'camp':'flare'):0; // the road bonus this way home would pay
 const oil={off:full||noOil||lock,n:EXP.prov.oil+' oil',label:full?'Lantern full':'Burn Oil · +'+gain+' light',
  sub:lock?'camps only':noOil&&!full?'no oil left':EXP.prov.oil+' oil',
  tip:lock?'Oil can only be burned at a camp':full?'The lantern is already full':noOil?'No oil left':'Burn one oil: +'+gain+' light'};
 const food={off:noFood||lock,n:rat(EXP.prov.food),label:'Eat · −1 ration',
  sub:lock?'camps only':noFood?'no rations left':rested?'all at full · '+rat(EXP.prov.food):rat(EXP.prov.food),
  tip:lock?'Meals can only be eaten at a camp':noFood?'No rations left'
   :rested?'Everyone is at full health and calm — a meal would be wasted':'Heal a little and steady nerves'};
 return {oil,food,flare:isExterior()?flareState(room,bg):null,bg};
}
function flareState(room,bg){
 const fl=EXP.prov.flare||0,atStart=(EXP.depth||0)<=0,atMs=extAtCamp(); // left the camp: a flare, not the carriage
 const onRoad=!!EXP.roadLeg,atAmbush=room.type==='battle'&&!room.cleared;
 return {atMs,n:fl+' left',off:!(fl>0&&!onRoad&&!atStart&&!atMs&&!atAmbush),label:'Signal Flare',
  sub:fl<=0?'no flare':onRoad?'mid-road':atAmbush?'foes here':atStart?'at village edge':atMs?'camp here':fl+' left · +'+bg+'g',
  tip:fl<=0?'No Signal Flares left':onRoad?'Finish the roadside encounter before firing a Signal Flare'
   :atAmbush?'Defeat the foes before firing a Signal Flare'
   :atStart?'Already at Village Edge — march deeper before firing a flare':atMs?'The camp offers free safe extraction here'
   :'Fire a Signal Flare for safe extraction (+'+bg+'g: half the road bonus a camp would pay)'};
}
/** Dock buttons for oil, food and the flare (or, at a camp, the carriage home). Phones hide the first three: see Items. */
function provisionButtons(room){ const P=provState(room);
 const btn=(p,act,cls)=>`<button class="prov-btn prov-ex ${cls}" data-act="${act}" ${p.off?'disabled':''} title="${p.tip}">`
  +`${p.label}<span class="sub">${p.sub}</span></button>`;
 let h=btn(P.oil,'useOil','')+btn(P.food,'eatFood','');
 if(!P.flare)return h;
 // at a camp the carriage is the way home (a flare would be pointless there), kept apart from the camp-fire actions
 if(P.flare.atMs)return h+'<button class="prov-btn ext-milestone-btn" data-act="askRideHome"'
  +` title="Return to the village with all your spoils and the full road bonus${P.bg?' (+'+P.bg+'g)':''}">`
  +`Ride Home<span class="sub">return to village · ${P.bg||EXP.gold?'safe · +'+P.bg+'g':'nothing gathered yet'}</span></button>`;
 return h+btn(P.flare,'useFlare','ext-flare-btn');
}
/** The Items dialog out of combat: every provision with what it does now, or why it cannot be used. */
function showSupplies(){ if(!EXP||EXP.combat)return; SFX.click();
 const P=provState(EXP.map.rooms[EXP.room]);
 const row=(p,k)=>`<button data-act="useSupply" data-a1="${k}" ${p.off?'disabled':''}><span>${p.label}</span>`
  +`<span class="small">${p.tip} · ${p.n}</span></button>`;
 const intro=isExterior()?'Oil and rations work only at a camp. A Signal Flare calls the carriage from the road.':'What the party carries.';
 modal(`<h2>Supplies</h2><p>${intro}</p>
  <div class="combat-items">${row(P.oil,'oil')}${row(P.food,'food')}${P.flare?row(P.flare,'flare'):''}
  <button class="ghost" data-act="closeModal">Close</button></div>`);
 const b=$('.combat-items button:not(:disabled)'); if(b)b.focus({preventScroll:true}); }
function useSupply(kind){ closeModal();
 if(kind==='oil')useOil(); else if(kind==='food')eatFood(); else if(kind==='flare')confirmModal('Fire the Signal Flare? The carriage comes and the expedition ends here: you keep what you carry, '
  +`but the flare pays only ${Math.round(TUNE.exterior.flareBonusShare*100)}% of the road bonus.`,useFlare); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({showSupplies, useSupply});
