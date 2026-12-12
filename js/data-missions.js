/* The Hollow Estate — Ještěd · js/data-missions.js
   Mission objectives and room curio outcome tables.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
  d:'Find the Hollow Steward in his hall and end his employment. Forever.'}];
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
