/* The Hollow Estate · js/expedition-curio.js
   Expedition rooms: stress, loot, curios, treasure, resting.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Stress that gets through a hero's resistance. */
const stressRoad=n=>Math.round(n*TUNE.stress.roadMult); // what an expedition's stress comes to before a hero resists any of it
function stressFelt(h,amt){ return Math.round(amt*TUNE.stress.roadMult*(1-heroStats(h).stressRes/100)); }
function addStress(h,amt,why,real=stressFelt(h,amt)){
 h.stress=clamp(h.stress+real,0,TUNE.stress.max);
 // outside a fight the breaking point waits for the next arrival (settleBreaks); resting before then does not undo it
 if(!(EXP&&EXP.combat)&&h.stress>=TUNE.stress.resolve&&!h.resolved)h.breaking=true;
 if(h.stress>=TUNE.stress.max)heartAttack(h);
 else if(h.stress>=TUNE.stress.strained&&!h.resolved&&EXP&&!EXP.over)stressTip(h);
 return real; }
/** First time a hero is strained: what the second bar does, while there is still time to act on it. */
function stressTip(h){ tut('stress',Tx('Stress is building on {h}. At {resolve} a hero may break: weaker, and apt to refuse to act. '
  +'Pass and the camp fire calm; at home the Tavern and the Abbey do.',{...heroT(h),resolve:TUNE.stress.resolve})); }
/* At max stress the heart gives out: HP 0 (Death's Door in a fight, and the next fight starts there), stress drops
   to heartDrop. Said loudly, like Death's Door from a blow, so the player sees why a hero is suddenly at 0. */
function heartAttack(h){ h.stress=TUNE.stress.heartDrop; h.hp=0;
 expLog(Tx('{h}’s heart gives out!',heroTF(h))); SFX.death(); SFX.heart();
 if(typeof UI==='undefined'||UI.screen!=='expedition')return;
 const first=h.name.split(' ')[0];
 const sub=EXP&&EXP.combat?Tx('{first}’s heart gives out — Death’s Door!',{first})
  :Tx('{first}’s heart gives out — 0 HP, the next fight starts at Death’s Door',{first});
 showEvent(Tx('Heart attack'),sub,{icon:'skull',bad:true});
 flash('160,20,25',.4); shake(2.6); updateHUD(); }
/** Gold scale of finds: the road's depth scale, a location mission's scale, or 1 (other interior missions). */
function lootScale(){ return isExterior()?extScale(EXP.depth).loot:EXP.locScale?EXP.locScale.loot*TUNE.locations.roomLoot:1; }
/** Room-loot multiplier inside: the mission tier, or for a location mission its scale plus a share per tier above 1. */
function locLootTier(lm){ return EXP.locScale?lm*(1+(EXP.tier-1)*TUNE.locations.tierLoot):EXP.tier; }
/* What the current fight, chest or find has given so far, one chip per thing: the panel shows it as one total (showGain). */
/** @type {GainChip[]} */ let GAIN=[];
const GAIN_TEXT={gold:n=>Tx('+{n} gold',{n}),crest:n=>Txn(n,'+{n} crest','+{n} crests'),bust:n=>Txn(n,'+{n} bust','+{n} busts')};
/** Add n of a kind to the total; t: the chip's words for a kind that is not counted (a trinket, whose `id` gives the picture;
 *  a quest item). */
function gainAdd(k,n,t='',id=''){ const was=!t&&GAIN.find(c=>c.k===k); if(was)n+=was.n;
 const chip={k,n,t:t||GAIN_TEXT[k](n),id}; if(was)Object.assign(was,chip); else GAIN.push(chip); }
/** The total, in a fixed order (gold, crests, busts, trinkets, quest items), and start a new one. */
function gainTake(){ const O=['gold','crest','bust','trinket','relic'],out=GAIN; GAIN=[];
 return out.sort((a,b)=>O.indexOf(a.k)-O.indexOf(b.k)); }
/** A relic for a gathering quest. */
function gainRelic(){ EXP.relics++; SFX.find(); const need=mission().need;
 gainAdd('relic',1,Tx('Relic {x}/{need}',{x:Math.min(EXP.relics,need),need})); }
/** Award one loot roll. x: where its sparks rise, 0 = nowhere (a won fight: no find stands there); src 'fight' or 'find' (a
 *  stash or curio: on the road it pays less gold). */
function gainLoot(kind,x=objectX(),src='find'){ const lm=lootScale(),t=isExterior()?lm:locLootTier(lm),s=scene();
 const share=isExterior()&&src!=='fight'?TUNE.exterior.findGoldMult:1; // road gold: fights pay, finds hold heirlooms
 s.lootPop=true; setTimeout(()=>{if(EXP&&UI.screen==='expedition')updateHUD();},30); // check-ok
 if(kind==='loot'){ const g=Math.round(RI(55,115)*t*share); EXP.gold+=g; SFX.coin();
  gainAdd('gold',g); if(x)burst(x,objY()-L.sprite*.5,30,'255,215,106',200,.8,3.4);
  return Tx('+{g} gold.',{g}); }
 if(kind==='lootSmall'){ const g=Math.round(RI(25,60)*lm*share); EXP.gold+=g; SFX.coin();
  gainAdd('gold',g); return Tx('+{g} gold.',{g}); }
 if(kind==='heirloom'){ SFX.find(); tut('heirloom',Tx('◆ Crests and ♟ busts are the old lord’s family things. In the village they pay for '
   +'improving the houses that already stand.'));
  if(Math.random()<.5){const n=RI(1,2);EXP.crests+=n;
   gainAdd('crest',n); return GAIN_TEXT.crest(n)+'.'; }
  const n=RI(1,2);EXP.busts+=n; gainAdd('bust',n); return GAIN_TEXT.bust(n)+'.'; }
 if(kind==='trinket'){ const unowned=commonTrinkets().filter(x2=>!G.trinkets.includes(x2.id)&&!EXP.loot.includes(x2.key));
  if(unowned.length&&EXP.loot.length<TUNE.expedition.trinketCarryCap){ const tr=pick(unowned); EXP.loot.push(tr.key);
   SFX.sparkle(); gainAdd('trinket',1,`${tr.n}: ${tr.d}`,tr.id);
   if(x)burst(x,objY()-L.sprite*.5,36,'127,212,201',190,.9,3.2);
   return Tx('Trinket found: {item} ({d}).',{item:tr.n,d:tr.d}); }
  return gainLoot('loot',x); } // nothing new to find (every trinket owned or carried): the roll pays as an ordinary gold stash
 return ''; }
function activeCurio(){
 if(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&EXP.roadLeg.curioName)
  return findCurio(EXP.roadLeg.curioName);
 const room=EXP.map.rooms[EXP.room];
 return findCurio(room?room.curio:'');
}
/** The supply that helps with this curio, or '': a weather cross needs its oil only when the lantern is out. */
function curioTool(curio){ return curio&&curio.item&&(!curio.beacon||beaconDead(curio))?curio.item:''; }
/** That supply is in the pack. */
function toolReady(curio){ const k=curioTool(curio); return !!k&&(EXP.prov[k]||0)>0; }
/** Does something wait in this room to be worked, opened, rested at or spoken to? */
function roomHasThing(r){ return ['curio','treasure','rest','person'].includes(r.type); }
async function approachObject(){ const s=scene(),room=EXP.map.rooms[EXP.room];
 const isRoadCurio=!!(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj);
 if(s.busy||EXP.combat)return;
 if(blockHere())return blockTap();
 if(s.curioChoice){
  const curio=activeCurio();
  resolveCurio(toolReady(curio));
  return;
 }
 if(isExterior()&&!isRoadCurio&&room.type==='milestone'){
  askRideHome(); // tapping the carriage asks first: riding home ends the run
  return;
 }
 if(!isRoadCurio&&room.type==='boss'&&!room.cleared){ enterRoomCombat(); return; }
 if(!isRoadCurio&&room.type==='person'){ speakPerson(); return; }
 if(!isRoadCurio&&!(roomHasThing(room)&&!room.cleared))return;
 s.busy=true; s.facing=1; hint(''); updateHUD();
 // a curio or stash: the party stays where it stands and only the errand hero walks up to it (the short step the
 // whole party used to take read as a twitch); a rest spot: the whole party steps toward it
 if(isRoadCurio||room.type==='curio'||room.type==='treasure'){ s.approachCam=0; await errandOut(); }
 else await partyStepToObject(s);
 s.busy=false;
 if(isRoadCurio||room.type==="curio"){ s.curioChoice=true; s.hoverObj=true; updateHUD(); // armed on arrival: one tap on the object acts
  const curio=activeCurio();
  narrate(curio.d,Infinity);
  const useItem=toolReady(curio);
  const actTxt=useItem?PROVISIONS[curio.item].n:'bare-handed';
  hint(G.seenCurio?Tx('Tap {curio} ({actTxt}) or choose below',{curio:curio.n,actTxt}):
    Tx('Curios reward the prepared — tap the object or choose below'));
  if(!G.seenCurio){G.seenCurio=true;saveAside();}
  tut('curio',Tx('Curios are gambles with the odds written plainly. The right supplies — a key, a shovel — turn most of them safe. '
    +'Leaving one be is also a choice, and often a wise one.'),true);
  return; }
 if(room.type==='treasure')openTreasure();
 if(room.type==='rest')restRoom(isExterior()?TUNE.exterior.paths.leanToHeal:0); }
/** A rest spot: the whole party steps toward the object (curios and stashes send only the errand hero). */
async function partyStepToObject(s){
 // the party steps toward the object while the room streams past: in
 // portrait the party barely translates (it already spans the width —
 // shifting it pushed the 4th hero and plate off-screen), the object
 // and doors come to meet them instead. Doors are in the room wall,
 // so doors, object and wall move as one background, never with the party.
 // exterior landscape: the world holds still and only the heroes walk up to the object (the signpost just recedes)
 const still=isExterior()&&!PORTRAIT;
 const T=TUNE.errand,camDelta=still?0:T.camDelta[PORTRAIT?'port':'land'],doorDelta=-camDelta*PARALLAX.far;
 // landscape: stop SHORT of the object. The object itself slides left by
 // doorDelta during the walk, so aim at where it will END, minus its half
 // width and the front hero's half width (the old fixed 118px ran the
 // knight into the table). Clamped to the old travel range.
 const kO=clamp(L.sprite/272,.52,1.18),stopGap=108*kO+L.sprite*.2+28;
 const offT=PORTRAIT?T.partyStep.port
  :clamp((objectX()+doorDelta-stopGap-VW*.445)*.35,T.partyStep.minLand,still?T.partyStep.maxStill:T.partyStep.maxLand);
 const off0=s.partyOff,door0=s.doorOff,cam0=s.camX,ph0=s.walkPhase;
 const last={v:Math.floor(ph0/Math.PI)};
 const dist=camDelta+Math.abs(offT-off0)*(PORTRAIT?.22:1);
 s.approachCam=camDelta; s.walking=1;
 await gaitTween(dist,e=>{
  s.partyOff=off0+(offT-off0)*e; s.partyOffT=s.partyOff;
  s.doorOff=door0+doorDelta*e;
  s.camX=cam0+camDelta*e;
  s.walkPhase=ph0+gaitPhase(dist*e);
  stepTick(s,last);
 });
 s.walking=0; }
async function leaveCurio(){ const s=scene(); if(s.busy)return;
 s.curioChoice=false; s.busy=true; hint(''); updateHUD();
 if(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'){
  await errandReturn(); s.busy=false; await resumeExteriorLeg(); return;
 }
 await Promise.all([errandReturn(),returnWalk()]); // he walks home as the party steps back
 s.busy=false; updateHUD(); hint(walkOnHint()); }
/** A curio's fever: stress and, for a hero with room for it, the flaw Frail. Returns the sentence that says both. */
function curioFever(h,x,y){ const s=Math.round(addStress(h,10,'the cold')),q=quirkObj('Frail'),got=addQuirk(h,q); SFX.stress();
 if(got)floater(x,y,q.n,'#ffab9e',30);
 return got?Tx('{h} gains the flaw {q} ({d}) and {s} stress.',{h:h.name,g:heroG(h),q:q.n,d:q.d,s})
  :Tx('{h} shivers (+{s} stress), but no new flaw takes hold.',{h:h.name,g:heroG(h),s}); }
/** Curio outcomes that pay something: gainLoot hands them over. */
const LOOT_KINDS=['loot','lootSmall','heirloom','trinket'];
async function resolveCurio(useItem){ const s=scene(),room=EXP.map.rooms[EXP.room];
 const isRoad=!!(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio');
 const curio=activeCurio();
 if(s.busy)return;
 if(!useItem&&beaconDead(curio)){ SFX.deny();
  msgNote(Tx('The lantern is out and has no fire to give. Burn oil first, or feed the basket with it.')); return; }
 if(useItem&&curio.item){ if(EXP.prov[curio.item]<=0)return; EXP.prov[curio.item]--; }
 s.curioChoice=false; s.busy=true; hint(''); updateHUD();
 if(!errandHero())await errandOut(); // normally he is already at the object since the approach
 const heroes=partyHeroes(),eh=errandHero()||{h:heroes[0],i:0},h=eh.h,hi=eh.i;
 // interaction animation: sparkle / creak
 errandWorkStart(); SFX.creak(); burst(objectX(),objY()-L.sprite*.5,22,'255,220,160',130,.7,3);
 await gsleep(650);
 if(!isRoad)room.cleared=true;
 const table=useItem&&curio.withItem?curio.withItem:curio.bare;
 /** @type {any[][]} */ const outcomes=table; // rows are [kind, weight, ...]
 let roll=Math.random(),outcome=outcomes[outcomes.length-1];
 for(const o of outcomes){ if(roll<o[1]){outcome=o;break;} roll-=o[1]; }
 const kind=outcome[0],crests=EXP.crests;
 routeNote('find',{c:curio.key,o:kind,...(useItem&&curio.item?{i:curio.item}:{})});
 let text=outcome[2],extra='';
 const sp=errandSpot(hi),hx=sp.x,hy=sp.y-L.sprite*sp.sc-42;
 if(LOOT_KINDS.includes(kind)){ const had=EXP.loot.length; extra=gainLoot(kind);
  if(kind==='trinket'&&EXP.loot.length===had)text=Tx('Another keepsake you have no use for. It will sell.');
  if(kind==='heirloom'&&EXP.crests===crests)text=outcome[3]; } // [2] tells of a crest, [3] of a bust
 else if(kind==='trap'||kind==='hurt'){ const d=hurtHero(h,RI(4,9)),s8=Math.round(addStress(h,8,'a trap'));
  s.trapOnErrand=true;s.trapT=.9; // the spikes rise under the hero who triggered them
  s.recoilHero=h.id;s.recoilT=.7;
  SFX.trap();flash('255,60,40',.3);shake(3.6);
  if(d)floater(hx,hy,Tx('−{d} HP',{d}),'#ff8a7a',32);
  extra=!d?Tx('{h} is shaken: +{real} stress.',{h:h.name,g:heroG(h),real:s8}):Tx('{h} takes {d} damage and {s} stress.',{h:h.name,g:heroG(h),d,s:s8}); }
 else if(kind==='stress'){ const real=Math.round(addStress(h,RI(12,20),'a curio'));
  SFX.stress(); floater(hx,hy,Tx('+{real} stress',{real}),'#d8b8ff',28);
  burst(hx,hy+96,20,'160,120,220',120,.8,3);
  extra=Tx('{h} is shaken: +{real} stress.',{h:h.name,g:heroG(h),real}); }
 else if(kind==='beacon')extra=lightBeacon();
 else if(kind==='stressHeal'){ const n=Math.round(Math.min(h.stress,18)); h.stress=Math.max(0,h.stress-18);
  SFX.heal(); if(n)floater(hx,hy,Tx('−{sh} stress',{sh:n}),'#bfe3ff',28);
  motes(hx,hy+96,22,'160,220,255'); extra=n?Tx('{h} breathes easier: −{n} stress.',{h:h.name,g:heroG(h),n})
   :Tx('{h} breathes easier.',{h:h.name,g:heroG(h)}); }
 else if(kind==='heal'){ heroes.forEach((x,i)=>{x.hp=Math.min(maxHp(x),x.hp+RI(2,5));
   const pp=partyPos(i); motes(pp.x,pp.y-L.sprite*.55,12,'140,255,170');});
  SFX.heal(); const fp0=partyPos(0); floater(fp0.x-40,fp0.y-L.sprite-48,Tx('Party recovers'),'#8affb0',28);
  extra=Tx('The party recovers a little HP.'); }
 else if(kind==='disease')extra=curioFever(h,hx,hy);
 else if(kind==='quirk'){ const q=Math.random()<.5?pick(QUIRKS_POS):pick(QUIRKS_NEG);
  const got=addQuirk(h,q);
  if(got){ SFX.sparkle(); floater(hx,hy,q.n,QUIRKS_POS.includes(q)?'#7fd4c9':'#ffab9e',28); }
  extra=got?Tx('{h} gains: {q} ({d}).',{h:h.name,g:heroG(h),q:q.n,d:q.d}):Tx('{h} is set in their ways; nothing changes.',{h:h.name,g:heroG(h)}); }
 const won=LOOT_KINDS.includes(kind),said=won?'':extra; // what the chips count is not said twice
 if(mission().objective==='gather'){ gainRelic(); extra+=' '+place().relic; }
 narrRelease();
 showGain(curio.n,gainTake(),{story:text,note:said,icon:won?'chest':'hand',bad:['trap','hurt','stress','disease'].includes(kind)});
 expLog(`${curio.n}: ${text} ${extra}`);
 await gsleep(900);
 if(isRoad){ await errandReturn(); s.busy=false; save(); updateHUD(); await resumeExteriorLeg(); return; }
 await Promise.all([errandReturn(),returnWalk()]);
 s.busy=false; save(); updateHUD(); checkObjective();
 hint(walkOnHint()); }
/** Crests or busts that are always there: a stash on the road, Hard foes beaten on it. */
function sureHeirlooms(n){ let msg=''; for(let i=0;i<n;i++)msg+=' '+gainLoot('heirloom'); return msg; }
async function openTreasure(){ const s=scene(),room=EXP.map.rooms[EXP.room];
 s.busy=true; updateHUD();
 errandWorkStart(); SFX.creak(); // the hero is already at the chest since the approach
 burst(objectX(),objY()-L.sprite*.5,34,'255,215,106',210,.9,3.6); SFX.sparkle();
 await tween(420,(_e,p)=>{ s.lidU=p; }); motes(objectX(),objY()-L.sprite*.55,18,'255,215,106'); // the lid swings up, light spills out
 await gsleep(300);
 let msg=gainLoot('loot');
 if(isExterior())msg+=sureHeirlooms(TUNE.exterior.paths.stashHeirlooms);
 else if(Math.random()<TUNE.expedition.treasureHeirloomChance)msg+=' '+gainLoot('heirloom');
 if(Math.random()<TUNE.expedition.treasureTrinketChance)msg+=' '+gainLoot('trinket');
 room.cleared=true; routeNote('chest'); s.lidU=0; s.lidGlow=1; // the open chest stays, empty: its light fades out
 tween(900,(_e,p)=>{ s.lidGlow=1-p; });
 if(mission().objective==='gather'){ gainRelic(); msg+=' '+place().relic; }
 narrRelease(); showGain(isExterior()?Tx('Roadside Stash'):place().strong,gainTake());
 expLog((isExterior()?`${Tx('Roadside Stash:')} `:place().strong+': ')+msg);
 await gsleep(1100); await Promise.all([errandReturn(),returnWalk()]); s.busy=false;
 save(); updateHUD(); checkObjective(); hint(walkOnHint()); }
/** Light after a rest: the road's camp fire relights the lantern to a floor, an indoor rest only trims it. */
function restLightAfter(t=EXP.torch){ const X=TUNE.exterior;
 return clamp(isExterior()?Math.max(t+X.restTorchGain,X.restTorchFloor):t+TUNE.expedition.restTorchGain,0,100); }
/** Light a rest would add right now (shown on the Rest by the Fire button). */
function restLightGain(){ return Math.max(0,Math.round(restLightAfter()-EXP.torch)); }
/** The party rests here; `share` of the HP each hero is missing comes back on top of the usual few. */
async function restRoom(share=0){ const s=scene(),room=EXP.map.rooms[EXP.room];
 const n=isExterior()&&room.type!=='rest'?TUNE.exterior.restCalm:TUNE.expedition.restStressHeal;
 s.busy=true; updateHUD(); room.cleared=true; routeNote('rest');
 partyHeroes().forEach((h,i,all)=>{ const was=h.hp,m=maxHp(h); h.hp=Math.min(m,h.hp+RI(...TUNE.expedition.restHp));
  h.hp+=Math.round((m-h.hp)*share);
  const sh=Math.round(Math.min(h.stress,n)); h.stress=Math.max(0,h.stress-n);
  const pp=campHeroPos(i,all.length);
  motes(pp.x,pp.y-L.sprite*.55,18,'255,220,170');
  const hp=h.hp-was;
  const said=hp>0?sh?Tx('+{hp} HP −{n} stress',{hp,n:sh}):Tx('+{a} HP',{a:hp}):sh?Tx('−{sh} stress',{sh}):'';
  if(said)floater(pp.x,pp.y-L.sprite*pp.scale-42,said,'#ffe9b8',21); });
 const lean=isExterior()&&room.type==='rest',lit=lean?0:restLightGain(); // a lean-to gives no light: that is what it costs
 if(!lean)EXP.torch=restLightAfter();
 if(lit>0){ const fp=partyPos(0),la=isExterior()&&s.lanternAt||{x:fp.x+40,y:fp.y-L.sprite*.5}; motes(la.x,la.y,22,'255,190,90');
  floater(fp.x+40,fp.y-L.sprite-76,Tx('+{lit} light',{lit}),'#ffd278',24); }
 SFX.heal(); if(!lean)SFX.flame(.2); narrate(isExterior()
  ?lean?Tx('A roof, dry needles, nobody else. Wounds dressed, nerves eased, no oil to be had.')
  :Tx('An hour by the camp fire, out of the ridge wind. Wounds dressed, nerves eased, a little light back in the lantern.')
  :place().restLine,5200);
 await gsleep(1100); await returnWalk(); s.busy=false;
 save(); updateHUD(); hint(walkOnHint()); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({approachObject, leaveCurio, resolveCurio});
