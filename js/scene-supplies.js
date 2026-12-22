/* The Hollow Estate — Ještěd · js/scene-supplies.js
   Exploration dock pieces: the supply belt (oil, food, Signal Flare) and the choice cards.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** What each provision can do right now: whether it is off, how many are left, and the effect or the reason. */
function provState(room){
 const gain=Math.min(25,Math.max(0,100-Math.round(EXP.torch))),full=gain<=0,noOil=EXP.prov.oil<=0;
 const lock=isExterior()&&!extAtCamp(); // food works only AT a camp: not on the road leg that leaves it
 const oilLock=lock&&!TUNE.torch.oilOnRoad;
 const rested=partyHeroes().every(x=>x.hp>=maxHp(x)&&x.stress<=0),noFood=EXP.prov.food<1,rat=n=>n+' ration'+(n===1?'':'s');
 const bg=isExterior()?roadBonus(extAtCamp()?'camp':'flare'):0; // the road bonus this way home would pay
 const oil={off:full||noOil||oilLock,n:EXP.prov.oil+' left',
  tip:oilLock?'Oil can only be burned at a camp':full?'The lantern is already full':noOil?'No oil left':'Burn one oil: +'+gain+' light'};
 const food={off:noFood||lock||rested,n:rat(EXP.prov.food)+' left',
  tip:lock?'Meals can only be eaten at a camp':noFood?'No rations left'
   :rested?'Everyone is at full health and calm. A meal would be wasted':'Eat one ration: heal a little and steady nerves'};
 return {oil,food,flare:isExterior()?flareState(room,bg):null,bg};
}
function flareState(room,bg){
 const fl=EXP.prov.flare||0,atStart=(EXP.depth||0)<=0,atMs=extAtCamp(); // left the camp: a flare, not the carriage
 const onRoad=!!EXP.roadLeg,atAmbush=room.type==='battle'&&!room.cleared;
 return {atMs,n:fl+' left',off:!(fl>0&&!onRoad&&!atStart&&!atMs&&!atAmbush),
  tip:fl<=0?'No Signal Flares left':onRoad?'Finish the roadside encounter before firing a Signal Flare'
   :atAmbush?'Defeat the foes before firing a Signal Flare'
   :atStart?'Already at Village Edge — march deeper before firing a flare':atMs?'The camp offers free safe extraction here'
   :'Fire a Signal Flare for safe extraction (+'+bg+'g: half the road bonus a camp would pay)'};
}
/** A choice card of the expedition dock (the walking twin of a skill card): medallion, title, quiet sub-line.
 *  o: art (a PROVISIONS or BAR_ICONS key), label, sub (HTML), n (count on the medallion), main (the one gold card), plus uiBtn props. */
function actCard(o){ const count=o.n!=null?`<b class="dock-n">${o.n}</b>`:'';
 return uiBtn({act:o.act,a1:o.a1,title:o.title,disabled:o.disabled,tone:o.main?'primary':'',
  cls:`act-card ${o.cls||''}`,
  label:`<span class="ac-med">${PROVISIONS[o.art]?provIcon(o.art):barIcon(o.art)}${count}</span><span class="ac-txt"><span class="ac-name">${o.label}</span>`
   +`${o.sub?`<span class="ac-sub">${o.sub}</span>`:''}</span>`}); }
/** The supply belt shows only what works here. At a camp and in the estate: oil and rations; a pouch that cannot be
 *  used now is dim but answers a tap with the reason (touch screens have no tooltips).
 *  Between camps: oil while the lantern can take it, and the flare where it can be fired. Nothing to use = no belt.
 *  Everything carried is listed in ONE place, behind the Bag in the top bar (packListHTML). */
function supplyBelt(room){ const P=provState(room);
 const pouch=(p,k,name)=>uiBtn({act:'useSupply',a1:k,title:p.tip,aria:`${name}, ${p.n}. ${p.tip}`,cls:'pouch'+(p.off?' off':''),
  attrs:p.off?'aria-disabled="true"':'',
  label:`${provIcon(k)}<b class="dock-n">${EXP.prov[k]||0}</b><span class="pouch-l">${name}</span>`});
 const belt=h=>`<div class="belt" role="group" aria-label="Supplies">${h}</div>`;
 if(isExterior()&&!extAtCamp()){ const h=(P.oil.off?'':pouch(P.oil,'oil','Oil'))+(P.flare&&!P.flare.off?pouch(P.flare,'flare','Flare'):'');
  return h?belt(h):''; }
 return belt(pouch(P.oil,'oil','Oil')+pouch(P.food,'food','Rations')); }
/** Every provision with how many are left (the panel behind the Bag). */
function packListHTML(){ return `<div class="lt-head">Supplies left</div><div class="lt-pack">${Object.entries(PROVISIONS).map(([k,p])=>{
  const n=EXP.prov[k]||0;
  return `<span class="lt-sup${n?'':' none'}" title="${p.d}">${provIcon(k)}<b>${n}</b>${p.n}</span>`; }).join('')}</div>`; }
/** At a camp the carriage is the way home (a flare would be pointless there). Shows the total its panel shows (campStakes). */
function rideHomeCard(room){ const P=provState(room);
 if(!P.flare||!P.flare.atMs)return '';
 const k=campStakes(),sum=campSumParts(k);
 return actCard({art:'coach',act:'askRideHome',label:'Ride Home',
  sub:campEmptyHanded(k)?'nothing gathered yet':'safe · '+(k.total>0?'+'+gFmt(k.total):'all finds'),
  title:`Return to the village with all your spoils${sum?' ('+sum+')':''}`}); }
/** Tap on a belt pouch: use it, or say why it cannot be used now. The flare ends the expedition, so it asks first. */
function useSupply(kind){ if(!EXP||EXP.combat||scene().busy)return;
 const p=provState(EXP.map.rooms[EXP.room])[kind]; if(!p)return;
 if(p.off){ SFX.click(); toast(p.tip); return; }
 if(kind==='oil')useOil(); else if(kind==='food')eatFood();
 else if(kind==='flare')confirmModal('Fire the Signal Flare? The carriage comes and the expedition ends here: you keep what you carry, '
  +`but the flare pays only ${Math.round(TUNE.exterior.flareBonusShare*100)}% of the road bonus.`,useFlare); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({useSupply});
