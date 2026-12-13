/* The Hollow Estate — Ještěd · js/data-missions.js
   Mission objectives and room curio outcome tables.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** @type {Mission[]} */
const MISSIONS=[
 {id:'short',n:'A Short Foray',tier:1,rooms:7,objective:'explore',need:5,reward:350,
  d:'Explore 5 rooms of the Frozen Manor. A first taste of the cold.'},
 {id:'gather',n:'Relics of the House',tier:1,rooms:8,objective:'gather',need:3,reward:450,
  d:'Recover 3 family relics from curios and strongboxes.'},
 {id:'medium',n:'The Servants’ Wing',tier:2,rooms:10,objective:'explore',need:8,reward:650,
  d:'Explore 8 rooms. The staff still work here. After a fashion.'},
 {id:'long',n:'The Deep Winter',tier:3,rooms:13,objective:'explore',need:11,reward:1000,
  d:'Explore 11 rooms. Bring oil. Bring food. Bring spares of both.'},
 {id:'boss',n:'Dismiss the Steward',tier:3,rooms:9,objective:'boss',need:1,reward:2000,
  d:'Find the Hollow Steward in his hall and end his employment. Forever.'},
 {id:'exterior',n:'The Ještěd Road',tier:1,rooms:0,mode:'exterior',objective:'endless',need:0,reward:0,
  d:'An endless winter road beneath Ještěd. Forward only — rest and return safely at a Camp, or fire a Signal Flare.'}];
/** Discoverable locations (framework: more can be added). `tune` = TUNE.exterior key of the camp where its signpost board first appears;
    `missions` = ids of MISSIONS that are only enterable once it is discovered. The Endless Path itself is always available. */
const LOCATIONS=[
 {id:'manor',n:'The Frozen Manor',tune:'manorCamp',missions:['short','gather','medium','long','boss'],
  rumour:'Rumours of a manor beyond the road…',
  d:'The estate house the village once served. Expeditions into its rooms start from the village.',
  found:'Between the pines a frozen chimney smokes: a manor, its gate ajar. The village coach can take you there.'}];
/** Manor quest reveal order. `start` = visible the moment the manor is discovered (count: TUNE.quests.initial);
    `timed` = one posted every TUNE.quests.perReveal finished expeditions, in this order; `boss` = opens once every other
    quest is posted and TUNE.quests.bossManorDone manor missions are done. */
const QUEST_SCHEDULE=[
 {id:'short',how:'start'},{id:'gather',how:'start'},{id:'medium',how:'timed'},{id:'long',how:'timed'},{id:'boss',how:'boss'}];
const CURIOS=[
 {n:'Locked Strongbox',d:'Iron-bound, frost-sealed. Something shifts inside when tilted.',item:'key',itemLabel:'Use a skeleton key',
  bare:[['loot',.55,'The lock yields. Inside, the family silver — and a smell of old pennies.'],
   ['trap',.45,'A needle trap, still eager after thirty years.']],
  withItem:[['loot',1,'The key turns like it was oiled yesterday. Rich pickings.']]},
 {n:'Ancestor’s Portrait',d:'The eyes have been scratched out. From the inside of the canvas.',
  bare:[['stress',.5,'You look too long. It looks back, longer.'],
   ['quirk',.5,'Something in the brushwork steadies — or unsteadies — the mind.']]},
 {n:'Snowdrift Grave',d:'A shallow mound by the wall, a glove frozen upright like a hand raised in class.',
  item:'shovel',itemLabel:'Dig with a shovel',
  bare:[['lootSmall',.5,'Frozen fingers, a coin purse, an apology whispered to no one.'],
   ['disease',.5,'The cold gets into the blood and stays there.']],
  withItem:[['loot',.8,'Buried with his best cutlery and a very full purse.'],
   ['heirloom',.2,'A crest, torn from a coffin lid. The family would want it back.']]},
 {n:'Dining Table, Set for Twelve',
  d:'Twelve places. Twelve full glasses. The wine has not frozen. That is the worst part.',
  bare:[['heal',.45,'You eat standing, quickly, like thieves. It helps. Probably.'],
   ['stress',.55,'A chair scrapes. No one is sitting in it. No one you can see.']]},
 {n:'Confessional',d:'The curtain breathes, slowly, in and out.',item:'key',itemLabel:'Lock it shut with a key',
  bare:[['stressHeal',.55,'Whispered sins, absolved by silence. Lighter, somehow.'],
   ['stress',.45,'Something whispers back. It knows the old sins by name.']],
  withItem:[['stressHeal',1,'Locked. Whatever confesses in there can keep its counsel.']]},
 {n:'Rubble-Choked Doorway',d:'A collapsed lintel blocks a side passage.',item:'shovel',itemLabel:'Clear with a shovel',
  bare:[['hurt',.6,'Bare hands, sharp stone, a lesson in masonry.'],
   ['lootSmall',.4,'Behind the rubble: a servant’s stash.']],
  withItem:[['loot',.7,'Cleared in minutes. The passage beyond kept its secrets in gold.'],
   ['heirloom',.3,'A bust of the old lord, grinning through the dust.']]}];
const EXT_CURIOS=[
 {n:'Overturned Coach',d:'A manor carriage on its flank in the drift. One wheel still ticks in the wind.',
  item:'shovel',itemLabel:'Dig out the boot with a shovel',
  bare:[['lootSmall',.5,'Frozen luggage, a cracked flask, and a purse jammed under the bench.'],
   ['hurt',.5,'Splintered oak and frozen iron bite through the gloves.']],
  withItem:[['loot',.75,'The boot pries open cleanly. Coin and silver travel-ware inside.'],
   ['heirloom',.25,'A brass estate crest bolted to the coach door, still intact.']]},
 {n:'Wayside Shrine',d:'A stone niche by the pine line. Fresh wax drips inside, though no tracks lead away.',
  item:'oil',itemLabel:'Trim and feed the shrine wick',
  bare:[['stressHeal',.55,'A quiet minute out of the wind. The mountain seems a step farther off.'],
   ['stress',.45,'The carved saint has the Steward’s narrow smile. You look away too late.']],
  withItem:[['stressHeal',1,'The oil catches cleanly. Warmth answers warmth in the snow.']]},
 {n:'Frozen Well',d:'A timber wellhead choked with blue ice. Something glints below the frost.',
  item:'shovel',itemLabel:'Break the ice with a shovel',
  bare:[['lootSmall',.55,'You haul up a frostbitten bucket and a few tarnished coins.'],
   ['disease',.45,'The well water freezes in the sleeves. The chill settles into the bones.']],
  withItem:[['loot',.7,'The ice splits cleanly, freeing a leather satchel wedged under the curb.'],
   ['heal',.3,'Clear meltwater and dried herbs in a tin slung below the frost line.']]},
 {n:'Snowbound Strongbox',d:'An iron dispatch box half-swallowed by the verge, its clasp furred with rime.',
  item:'key',itemLabel:'Unlock with a skeleton key',
  bare:[['loot',.5,'The frozen clasp snaps off. Estate payroll, neatly bundled.'],
   ['trap',.5,'A spring-wire guard snaps across the knuckles in the frost.']],
  withItem:[['loot',1,'The tumblers yield without a sound. Silver coin and sealed notes.']]},
 {n:'Collapsed Cairn',d:'Road-markers tumbled across the ditch. Something dark is wedged beneath the slate.',
  item:'shovel',itemLabel:'Shift the stones with a shovel',
  bare:[['hurt',.55,'Wet slate slips and pinches hard against the wrist.'],
   ['lootSmall',.45,'Beneath the top stones: a peddler’s pouch left for spring.']],
  withItem:[['loot',.65,'Levered clear in seconds. A traveler’s strong-pouch lay beneath.'],
   ['heirloom',.35,'A stone crest-plaque from the old estate boundary wall.']]},
 {n:'Abandoned Supply Cart',d:'A hand-cart slewed into the spruce roots, canvas stiff as board.',
  item:'key',itemLabel:'Unlock the side chest',
  bare:[['heal',.5,'Wrapped rations and clean linen beneath the frozen canvas.'],
   ['trap',.5,'A snare wire hung across the shafts snaps shut on an ankle.']],
  withItem:[['loot',.7,'The side chest opens to reveal coin and intact road-tolls.'],
   ['heal',.3,'Sealed cordials and dry bandages, spared by the frost.']]}];
function findCurio(name){ return CURIOS.find(c=>c.n===name)||EXT_CURIOS.find(c=>c.n===name)||CURIOS[0]; }
