/* The Hollow Estate · js/scene-supplies.js
   Exploration dock pieces: the supply belt (oil, food, Signal Flare) and the choice cards.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** What each provision can do right now: whether it is off, how many are left, and the effect or the reason. */
function provState(room){
 const gain=Math.min(TUNE.torch.oilGain,Math.max(0,100-Math.round(EXP.torch))),full=gain<=0,noOil=EXP.prov.oil<=0;
 const lock=isExterior()&&!extAtCamp(); // food works only AT a camp: not on the road leg that leaves it
 const oilLock=lock&&!TUNE.torch.oilOnRoad;
 const rested=partyHeroes().every(x=>x.hp>=maxHp(x)&&x.stress<=0),noFood=EXP.prov.food<1,rat=n=>Txn(n,'{n} ration','{n} rations');
 const bg=isExterior()?roadBonus(extAtCamp()?'camp':'flare'):0; // the road bonus this way home would pay
 const oil={off:full||noOil||oilLock,n:Tx('{oil} left',{oil:EXP.prov.oil}),
  tip:oilLock?Tx('Oil can only be burned at a camp'):full?Tx('The lantern is already full'):noOil?Tx('No oil left'):
    Tx('Burn one oil: +{gain} light',{gain})};
 const food={off:noFood||lock||rested,n:Tx('{rat} left',{rat:rat(EXP.prov.food)}),
  tip:lock?Tx('Meals can only be eaten at a camp'):noFood?Tx('No rations left')
   :rested?Tx('Everyone is at full health and calm. A meal would be wasted'):Tx('Eat one ration: heal a little and steady nerves')};
 return {oil,food,flare:isExterior()?flareState(room,bg):null,bg};
}
function flareState(room,bg){
 const fl=EXP.prov.flare||0,atStart=(EXP.depth||0)<=0,atMs=extAtCamp(); // left the camp: a flare, not the carriage
 const onRoad=!!EXP.roadLeg,atAmbush=room.type==='battle'&&!room.cleared;
 return {atMs,n:Tx('{fl} left',{fl}),off:!(fl>0&&!onRoad&&!atStart&&!atMs&&!atAmbush),
  tip:fl<=0?Tx('No Signal Flares left'):onRoad?Tx('Finish the roadside encounter before firing a Signal Flare')
   :atAmbush?Tx('Defeat the foes before firing a Signal Flare')
   :atStart?Tx('Already at Village Edge — march deeper before firing a flare'):atMs?Tx('The camp offers free safe extraction here')
   :flareIsIdle()?Tx('Fire a Signal Flare to turn back (nothing gained yet, so no week passes)')
   :Tx('Fire a Signal Flare for safe extraction (+{bg}g: half the road bonus a camp would pay)',{bg})};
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
 const belt=h=>`<div class="belt" role="group" aria-label="${Tx('Supplies')}">${h}</div>`;
 if(isExterior()&&!extAtCamp()){ const h=(P.oil.off?'':pouch(P.oil,'oil',Tx('Oil')))+(P.flare&&!P.flare.off?pouch(P.flare,'flare',
   Tx('Flare')):'');
  return h?belt(h):''; }
 return belt(pouch(P.oil,'oil',Tx('Oil'))+pouch(P.food,'food',Tx('Rations'))); }
/** Every provision with how many are left (the panel behind the Bag). */
function packListHTML(){ return `<div class="lt-head">${
  Tx('Supplies left')}</div><div class="lt-pack">${Object.entries(PROVISIONS).map(([k,p])=>{
  const n=EXP.prov[k]||0;
  return `<span class="lt-sup${n?'':' none'}" title="${p.d}">${provIcon(k)}<b>${n}</b>${p.n}</span>`; }).join('')}</div>`; }
/** At a camp the carriage is the way home (a flare would be pointless there). Shows the total its panel shows (campStakes). */
function rideHomeCard(room){ const P=provState(room);
 if(!P.flare||!P.flare.atMs)return '';
 const k=campStakes(),sum=campSumParts(k);
 return actCard({art:'coach',act:'askRideHome',label:Tx('Ride Home'),
  sub:campEmptyHanded(k)?Tx('nothing gathered yet'):`${Tx('safe')} · ${(k.total>0?'+'+gFmt(k.total):Tx('all finds'))}`,
  title:Tx('Return to the village with all your spoils{x}',{x:sum?' ('+sum+')':''})}); }
/** Tap on a belt pouch: use it, or say why it cannot be used now. The flare ends the expedition, so it asks first. */
function useSupply(kind){ if(!EXP||EXP.combat||scene().busy)return;
 const p=provState(EXP.map.rooms[EXP.room])[kind]; if(!p)return;
 if(p.off){ SFX.click(); toast(p.tip); return; }
 if(kind==='oil')useOil(); else if(kind==='food')eatFood();
 else if(kind==='flare')confirmModal(flareIsIdle()?
   Tx('Fire the Signal Flare? You have gained nothing yet, so this only turns the party back: no week passes, but the flare is spent.'):
   Tx('Fire the Signal Flare? The carriage comes and the expedition ends here: you keep what you carry, but the flare pays only '
     +'{pct}% of the road bonus.',{pct:Math.round(TUNE.exterior.flareBonusShare*100)}),useFlare); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({useSupply});
