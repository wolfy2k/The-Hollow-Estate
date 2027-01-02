/* The Hollow Estate · js/data-missions.js
   Mission objectives and room curio outcome tables.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** @type {Mission[]} */
const MISSIONS=[
 {id:'short',n:'A Short Foray',tier:1,rooms:7,objective:'explore',need:5,reward:350,
  d:'Explore 5 rooms of the Hollow Estate. A first taste of the cold.'},
 {id:'gather',n:'Relics of the House',tier:1,rooms:8,objective:'gather',need:3,reward:450,
  d:'Recover 3 family relics from the house’s curios, strongrooms and cold fingers.'},
 {id:'medium',n:'The Servants’ Wing',tier:2,rooms:10,objective:'explore',need:8,reward:650,asleep:true,
  d:'Explore 8 rooms. The staff is asleep on its feet. Strike first, or sneak past: poor light is a help, for once.'},
 {id:'long',n:'The Deep Winter',tier:3,rooms:12,objective:'explore',need:10,reward:1000,
  d:'Explore 10 rooms. Bring oil. Bring food. Bring spares of both.'},
 {id:'boss',n:'Dismiss the Steward',tier:3,rooms:9,objective:'boss',need:1,reward:2000,foes:['servant','steward','doll','widow'],
  d:'Find the Hollow Steward in his hall and end his employment. Forever.'},
 {id:'captive',n:'The Chained Guest',tier:2,rooms:9,objective:'captive',need:1,reward:900,
  foes:['knight','revenant','widow'], // the default group; each run draws one from foeMix: two distinct heavies + one light
  foeMix:[['knight','revenant','warden','hulk'],['knight','revenant','warden','hulk'],['widow','doll','shade','bride','spinner','cert']],
  foeName:'The Cellar Wardens',
  foeLine:'They keep the keys. And the one in chains.',foeShort:'the Wardens',
  freed:'The wardens fall. A chain slides to the cellar floor, and someone who owes this house nothing walks out beside you.',
  d:'Someone is kept in the cellars, and the jailers will not give them up.'
  +' Defeat them and the prisoner joins your heroes, and the stagecoach will carry their kind.'},
 {id:'adit',n:'Below the Frost Line',tier:1,rooms:8,objective:'explore',need:6,reward:350,
  d:'Explore 6 rooms of the Drowned Mine. The water came in one night. Find out how far up.'},
 {id:'votive',n:'Saint Barbara’s Silver',tier:1,rooms:9,objective:'gather',need:3,reward:450,
  d:'Recover 3 silver votives the miners left for their saint, from what the last shift left behind,'
   +' from the ore vault, and from the last shift itself.'},
 {id:'pumps',n:'The Dead Pumps',tier:2,rooms:11,objective:'explore',need:9,reward:650,
  d:'Explore 9 rooms. The pumps stopped years ago. Something below still works the levers.'},
 {id:'level13',n:'The Thirteenth Level',tier:3,rooms:13,objective:'explore',need:11,reward:1000,
  d:'Explore 11 rooms. No plan of the mine shows a thirteenth level. The knocking comes from there.'},
 {id:'lastshift',n:'The Last Shift',tier:2,rooms:9,objective:'captive',need:1,reward:900,
  foes:['miner','vodnik','permonik'], // the default group; each run draws from foeMix like The Chained Guest
  foeMix:[['miner','hulk','warden'],['miner','vodnik','ratcatcher'],['permonik','spinner','leech']],
  foeName:'The Last Shift',
  foeLine:'They never clocked out. They will not let you, either.',foeShort:'the Last Shift',
  freed:'The last shift lays down its tools. Behind the cave-in someone is still knocking, and this time it is a living hand.',
  d:'Someone is still alive behind the cave-in, and the dead are still on shift.'
  +' Break them and the survivor joins your heroes, and the stagecoach will carry their kind.'},
 {id:'perkmistr',n:'Stop the Great Wheel',tier:3,rooms:10,objective:'boss',need:1,reward:2000,
  foes:['miner','perkmistr','permonik','permonik'],
  d:'Find the Perkmistr, master of the mine, in his wheel chamber. Let the mountain rest.'},
 {id:'exterior',n:'The Mountain Road',tier:1,rooms:0,mode:'exterior',objective:'endless',need:0,reward:0,
  d:'An endless winter road up the mountain. Forward only: every camp pays more, and its carriage takes you safely home.'
  +' Retreat is always possible, at a price.'}];
/** Hero classes the stagecoach does NOT bring at the start: each is freed by one of the six 'captive' quests (one in every place,
    who sits where is drawn: G.quests.captives, docs/RULES.md 18). The other six classes are available from the beginning. */
const HERO_QUEST_CLASSES=['reaver','hussite','pilgrim','nun','zealot','harpooner'];
/** Curios of the Drowned Mine (props: js/scene-props-mine.js). */
/** @type {Curio[]} */
const MINE_CURIOS=[
 {n:'Derailed Ore Cart',d:'A cart on its side across the rails, its load spilled and frozen to the sleepers.',item:'shovel',
  itemLabel:'Dig through the spoil with a shovel',
  bare:[['lootSmall',.5,'Mostly slate. Mostly. A handful of it shines.'],
   ['hurt',.5,'The cart settles another inch, onto a hand.']],
  withItem:[['loot',.75,'Under the slate: native silver, curled like wood shavings.'],
   ['heirloom',.25,'The owner’s crest, cast in the cart’s own name-plate.',
    'Under the ore, packed in straw: the owner in bronze, from the chest up.']]},
 {n:'Saint Barbara’s Niche',d:'The miners’ saint in a hewn niche, tower in hand. Her lamp is dry.',item:'oil',
  itemLabel:'Fill the saint’s lamp with oil',
  bare:[['stressHeal',.5,'A short prayer. The drips fall slower for a while.'],
   ['stress',.5,'Her face is worn smooth by thumbs. There are fresh thumbprints.']],
  withItem:[['stressHeal',.7,'The lamp catches. Somewhere deep, the knocking stops to listen.'],
   ['heal',.3,'Warm light, steady hands. Wounds are bound properly for once.']]},
 {n:'Canary Cage',d:'A brass cage on a hook. The bird inside sings, and has not eaten in thirty years.',
  bare:[['stressHeal',.35,'It sings a hymn you knew as a child. All of the verses.'],
   ['quirk',.35,'You whistle back. Something in the song stays with you.'],
   ['stress',.3,'It stops singing. Every miner knows what that means.']]},
 {n:'Winch over the Flooded Shaft',d:'A padlocked winch above a square of black water. The rope is taut, and it twitches.',item:'key',
  itemLabel:'Unlock the winch with a key',
  bare:[['lootSmall',.4,'Hand over hand, up comes a lunch tin full of somebody’s wages.'],
   ['trap',.6,'The ratchet slips. The handle comes round, hard.']],
  withItem:[['loot',.9,'The winch runs sweetly. A whole kibble of ore breaks the surface.'],
   ['trinket',.1,'Tied to the rope’s end, with a neat bow: a gift. Best not to ask.']]},
 {n:'Powder Store',d:'Kegs under a tarpaulin, a fuse cut to length, a wall somebody meant to open.',item:'oil',
  itemLabel:'Lay a fuse soaked in oil',
  bare:[['lootSmall',.45,'The powder is paste. The paymaster’s tin beneath it is not.'],
   ['hurt',.55,'Not all of the powder is paste.']],
  withItem:[['loot',.7,'A dull thump, a slow curtain of dust, and a pocket of silver nobody had signed for.'],
   ['heirloom',.3,'Behind the wall: an older wall, and the family’s arms carved in it.',
    'Behind the wall: a niche, and a stone face that has been listening.']]},
 {n:'Vein of Native Silver',d:'A seam as thick as a wrist, branching like a root. It is warm. It has a pulse, if you wait.',item:'shovel',
  itemLabel:'Work the seam with a shovel',
  bare:[['lootSmall',.55,'Fingernails and a belt buckle: enough for a small, dishonest handful.'],
   ['disease',.45,'The dust gets in the lungs. The old men called it the mountain’s share.']],
  withItem:[['loot',.85,'It comes away in sheets. The mountain sighs, and lets you.'],
   ['stress',.15,'It comes away in sheets, and underneath it is still growing.']]}];
/** Discoverable locations (framework: more can be added). `tune` = TUNE.exterior key of the camp where its signpost board first appears;
    `missions` = ids of MISSIONS that are only enterable once it is discovered. The Endless Path itself is always available. */
/* Location fields: `side` = the side of the road it stands on (village map); `prison` = one short rescue (js/data-prisons.js);
   `curios` / `foes` = its own curio table and foe pools by mission tier (absent = the estate's, js/combat.js);
   `heavy` = [chance, front-line heavies, light escorts] of a heavy group. Its words are in PLACES (js/data-places.js). */
/** @type {Array<Record<string,any>>} */
const LOCATIONS=[
 {id:'estate',n:'The Hollow Estate',tune:'estateCamp',side:-1,art:'title',missions:['short','gather','medium','long','captive','boss'],
  bossTrinket:'t11',
  rec:{short:[2,3],gather:[2,3],medium:[3,3],long:[3,4],captive:[3,4],boss:[3,4]},
  // ^ recommended hero level (as shown) per mission: advice, never a lock
  rumour:'Rumours of an old estate beyond the road…',
  d:'The estate house the village once served. Its halls are cold, and not empty.',
  found:'Between the pines, chimney smoke: the Hollow Estate, its gate ajar.'
   +' Its signpost stands at this camp, and the village carriage can take you there too.'},
 {id:'mine',n:'The Drowned Mine',tune:'mineCamp',side:1,art:'loc-mine',
  missions:['adit','votive','pumps','level13','lastshift','perkmistr'],bossTrinket:'t17',
  rec:{adit:[3,4],votive:[3,4],pumps:[4,4],level13:[4,4],lastshift:[4,4],perkmistr:[4,4]},
  offset:{adit:1,votive:1,pumps:3,level13:5,lastshift:2,perkmistr:4},
  // tier, reward, offset and heirlooms of each quest = its estate counterpart's (dev/dev-mine.js compares them): only the camp differs
  firstClear:{adit:{crests:2},votive:{busts:2},pumps:{crests:2},level13:{busts:2},lastshift:{crests:1,busts:1},
   perkmistr:{crests:3,busts:3}},
  repeatClear:{pumps:{crests:1},level13:{busts:1}},
  schedule:[{id:'adit',how:'start'},{id:'votive',how:'start'},{id:'pumps',how:'timed'},{id:'level13',how:'timed'},
   {id:'lastshift',how:'timed'},{id:'perkmistr',how:'boss'}],
  curios:MINE_CURIOS,
  foes:{2:['permonik','permonik','miner','miner','leech','vodnik','ratcatcher','mold','gnawer'],
   3:['permonik','permonik','miner','miner','vodnik','leech','spinner','cert','ratcatcher','mold','shade']},
  heavy:[.3,['hulk','vodnik'],['permonik','spinner','leech']],
  rumour:'Higher up the road, they say, something still knocks inside the mountain…',
  d:'A silver mine sealed the night it flooded. The lamps below were never put out.',
  found:'A timber tower above the snow, its wheel turning with no wind: Saint Barbara’s mine, and the gate is up.'
   +' Its signpost stands at this camp, and the village carriage can take you there too.'}];
/** Estate quest reveal order. `start` = visible the moment the estate is discovered (count: TUNE.quests.initial);
    `timed` = one posted every TUNE.quests.perReveal finished expeditions, in this order; `boss` = opens once every other
    quest is posted and TUNE.quests.bossEstateDone estate missions are done. */
const QUEST_SCHEDULE=[
 {id:'short',how:'start'},{id:'gather',how:'start'},{id:'medium',how:'timed'},{id:'long',how:'timed'},
 {id:'captive',how:'timed'},{id:'boss',how:'boss'}];
/** @type {Curio[]} */
const CURIOS=[
 {n:'Locked Strongbox',d:'Iron-bound, frost-sealed. Something shifts inside when tilted.',item:'key',itemLabel:'Use a skeleton key',
  bare:[['loot',.55,'The lock yields. Inside, the family silver — and a smell of old pennies.'],
   ['trap',.45,'A needle trap, still eager after thirty years.']],
  withItem:[['loot',1,'The key turns like it was oiled yesterday. Rich pickings.']]},
 {n:'Ancestor’s Portrait',d:'The eyes have been scratched out. From the inside of the canvas.',
  bare:[['stress',.5,'You look too long. It looks back, longer.'],
   ['quirk',.5,'Something in the brushwork steadies — or unsteadies — the mind.']]},
 {n:'Snowdrift Grave',d:'A shallow mound beneath a broken window, snow drifted in over it,'
   +' a glove frozen upright like a hand raised in class.',
  item:'shovel',itemLabel:'Dig with a shovel',
  bare:[['lootSmall',.5,'Frozen fingers, a coin purse, an apology whispered to no one.'],
   ['disease',.5,'The cold gets into the blood and stays there.']],
  withItem:[['loot',.8,'Buried with his best cutlery and a very full purse.'],
   ['heirloom',.2,'A crest, torn from a coffin lid. The family would want it back.',
    'A marble head off the tomb. The rest of him stays down there.']]},
 {n:'Dining Table, Set for Twelve',
  d:'Twelve places. Twelve full glasses. The wine has not frozen. That is the worst part.',
  bare:[['heal',.45,'You eat standing, quickly, in the cold. It helps.'],
   ['stress',.55,'A chair scrapes. No one is sitting in it. No one you can see.']]},
 {n:'Confessional',d:'The curtain breathes, slowly, in and out.',item:'key',itemLabel:'Lock it shut with a key',
  bare:[['stressHeal',.55,'Whispered sins, absolved by silence. Lighter, somehow.'],
   ['stress',.45,'Something whispers back. It knows the old sins by name.']],
  withItem:[['stressHeal',1,'Locked. Whatever confesses in there can keep its counsel.']]},
 {n:'Rubble-Choked Doorway',d:'A collapsed lintel blocks a side passage.',item:'shovel',itemLabel:'Clear with a shovel',
  bare:[['hurt',.6,'Bare hands, sharp stone, a lesson in masonry.'],
   ['lootSmall',.4,'Behind the rubble: a servant’s stash.']],
  withItem:[['loot',.7,'Cleared in minutes. The passage beyond kept its secrets in gold.'],
   ['heirloom',.3,'A carved crest from the fallen lintel, face down in the dust.',
    'A bust of the old lord, grinning through the dust.']]}];
/** @type {Curio[]} */
const EXT_CURIOS=[
 {n:'Overturned Coach',d:'An estate carriage on its flank in the drift. One wheel still ticks in the wind.',
  item:'shovel',itemLabel:'Dig out the boot with a shovel',
  bare:[['lootSmall',.5,'Frozen luggage, a cracked flask, and a purse jammed under the bench.'],
   ['hurt',.5,'Splintered oak and frozen iron bite through the gloves.']],
  withItem:[['loot',.75,'The boot pries open cleanly. Coin and silver travel-ware inside.'],
   ['heirloom',.25,'A brass estate crest bolted to the coach door, still intact.',
    'Under the seat, wrapped in a blanket: a small bust of somebody important.']]},
 {n:'Wayside Shrine',d:'A stone niche by the pine line. Fresh wax drips inside, though no tracks lead away.',
  item:'oil',itemLabel:'Trim and feed the shrine wick',
  bare:[['stressHeal',.55,'A quiet minute out of the wind. The mountain seems a step farther off.'],
   ['stress',.45,'The carved saint has a narrow, patient smile. You look away too late.']],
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
  withItem:[['loot',.65,'Levered clear in seconds. A traveller’s money pouch lay beneath.'],
   ['heirloom',.35,'A stone crest-plaque from the old estate boundary wall.',
    'Built in among the slates: a stone head with the family nose.']]},
 {n:'Abandoned Supply Cart',d:'A hand-cart slewed into the spruce roots, canvas stiff as board.',
  item:'key',itemLabel:'Unlock the side chest',
  bare:[['heal',.5,'Wrapped rations and clean linen beneath the frozen canvas.'],
   ['trap',.5,'A snare wire hung across the shafts snaps shut on an ankle.']],
  withItem:[['loot',.7,'The side chest opens to reveal coin and intact road-tolls.'],
   ['heal',.3,'Sealed cordials and dry bandages, spared by the frost.']]},
 {n:'Roadside Gibbet',d:'An iron cage creaks on its chain above the verge. What it held stopped struggling long ago.',
  item:'shovel',itemLabel:'Bury what is left',
  bare:[['lootSmall',.4,'Coins pushed through the bars by passers-by, for luck. Nobody else wanted them.'],
   ['stress',.6,'The cage turns to face you, though there is no wind.']],
  withItem:[['stressHeal',.7,'A shallow grave in frozen ground. The road feels lighter after.'],
   ['heirloom',.3,'Buried with him: a seal ring bearing the old estate’s mark.',
    'Buried with him: a small bust of his lord. Nobody had asked him.']]},
 {n:'Charcoal Burner’s Kiln',d:'A turf-clad clamp still smoulders by the road. Whoever tended it left in a hurry.',
  item:'shovel',itemLabel:'Rake the clamp open',
  bare:[['stressHeal',.55,'Hands held over the vents. For a moment the cold lets go.'],
   ['hurt',.45,'The crust gives way. Embers bite through the boot.']],
  withItem:[['loot',.6,'Under the charcoal, the burner’s tin of road-coin, warm to the touch.'],
   ['heal',.4,'Warm stones, dry wraps on a line, and a pot of broth gone only lukewarm.']]},
 {n:'Woodcutter’s Stack',d:'Split logs stacked high under a crust of snow, an axe still bitten into the block.',
  item:'food',itemLabel:'Leave food for the woodcutter',
  bare:[['lootSmall',.5,'A tobacco tin of coins tucked deep in the stack.'],
   ['hurt',.5,'The stack shifts. A frozen log rolls hard onto a shin.']],
  withItem:[['stressHeal',.6,'Later, from the trees, a whistle of thanks. The party breathes easier.'],
   ['heal',.4,'He steps out of the pines with goose-fat salve for cracked hands.']]},
 {n:'Hunter’s High Seat',d:'A raised hide on frozen stilts, antlers nailed to its rail. One rung of the ladder is gone.',
  item:'bandage',itemLabel:'Wrap your hands and climb',
  bare:[['lootSmall',.45,'A hunter’s purse hung from a nail inside the hide.'],
   ['trap',.55,'Another rung snaps. The fall is short and hard.']],
  withItem:[['loot',.65,'Up top: a game-warden’s box, and its key taped under the seat.'],
   ['heal',.35,'Dried venison and a flask of slivovice, hidden from the wolves.']]},
 /* Pure gambles: nothing in the pack makes these safe (no item, bare outcome only). */
 {n:'Toll Bell',d:'A bronze bell on a timber yoke, rope frayed to a hand’s length. It has not rung since the thaw that never came.',
  bare:[['lootSmall',.25,'Wedged in the yoke: a collection purse, rusted shut, still heavy.'],
   ['stressHeal',.4,'One clean note rolls down the valley. For a breath, the road feels less alone.'],
   ['stress',.35,'It rings once, though no one touched it. Something far up the mountain rings back.']]},
 {n:'Field Scarecrow',d:'A coat on a cross-post, a sack for a face. The crow on its arm does not fly off as you come near.',
  bare:[['lootSmall',.45,'Sewn into the lining, the farmer’s winter coins.'],
   ['heirloom',.15,'Tied around its neck: a silver crest on a bootlace.',
    'Under the sack, where a face should be: a face. Marble, and rather a good one.'],
   ['trinket',.1,'A charm of knotted straw and bone. It feels warm in the palm.'],
   ['disease',.3,'The straw is damp with something black. By dusk the fever has settled in.']]},
 {n:'Ice-Fisher’s Hole',d:'A black hole chopped in the ice, a rod propped beside it. The line is moving, and nobody is holding it.',
  bare:[['loot',.3,'The line comes up heavy with a sealed fish-tin full of coin.'],
   ['lootSmall',.2,'A few good fish, and a pouch the fisher left under the stool.'],
   ['heal',.15,'A flask of hot broth wrapped in a hide, still warm.'],
   ['hurt',.35,'The ice groans, gives, and drops a leg into the black water.']]}];
/** Signpost hints: a Discovery or Stash board says what the road shows from afar, never what is there (risky curios sound it). */
const EXT_SIGN_HINTS={
 'Overturned Coach':'a wheel still ticks','Wayside Shrine':'candlelight ahead','Frozen Well':'a glint under ice',
 'Snowbound Strongbox':'iron in the verge','Collapsed Cairn':'tumbled stones','Abandoned Supply Cart':'the ruts end',
 'Roadside Gibbet':'chains creaking','Charcoal Burner’s Kiln':'smoke over the trees','Woodcutter’s Stack':'fresh-split wood',
 'Hunter’s High Seat':'antlers on a post','Toll Bell':'a bell, unrung','Field Scarecrow':'crows circling',
 'Ice-Fisher’s Hole':'the ice groans'
};
/** Curios renamed since a run could have been saved: the old name still finds the new curio. */
const CURIO_RENAMED={'Frozen Pilgrim':'Horn Sledge','Frozen Waterfall':'Wayside Shrine','The Echo Stone':'The Hay Rack'};
stableKeys(MINE_CURIOS,CURIOS,EXT_CURIOS);
/** A curio by its key, in any table (the estate's, the road's, or a location's own). */
function findCurio(name){ name=CURIO_RENAMED[name]||name;
 return [CURIOS,EXT_CURIOS,PRISON_CURIOS,...LOCATIONS.map(l=>l.curios||[])].flat().find(c=>c.key===name)||CURIOS[0]; }
