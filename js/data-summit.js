/* The Hollow Estate · js/data-summit.js
   The Summit (summitCamp, 22): its quests, curios, foes, boss, trinket, words and narrator lines, added to the shared tables.
   Its quests are of other kinds than the estate's and the mine's (rules: js/expedition-summit.js, docs/DESIGN-LOCATIONS.md):
   ascent (reach the summit cross), kindle (light beacons), hunt (beat the White Alpha three times), race (before the storm).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The summit's quests. Tier, reward and offset of each = its estate counterpart's (short, gather, medium, long, captive, boss). */
const SUMMIT_MISSIONS=[
 {id:'steps',n:'The Pilgrim Steps',tier:1,rooms:8,objective:'ascent',need:1,reward:350,
  d:'Climb the old pilgrim way to the summit cross. The path forks and doubles back, and only the cross counts.'
  +' Every detour costs light.'},
 {id:'crosses',n:'The Weather Crosses',tier:1,rooms:9,objective:'kindle',need:3,reward:450,
  d:'Light 3 of the beacons at the weather crosses, so the valley sees the mountain is watched again.'
  +' The fire comes from your lantern, or from a flask of oil.'},
 {id:'wolfroad',n:'The Wolf Road',tier:2,rooms:11,objective:'hunt',need:3,reward:650,
  d:'The White Alpha leads the pack that took the shepherds. Beat it three times:'
  +' it runs after every fight it loses, and waits for you higher up. Follow its tracks.'},
 {id:'storm',n:'Before the Storm',tier:3,rooms:13,objective:'race',need:10,reward:1000,
  d:'Explore 10 clearings before the blizzard shuts the ridge. The storm grows with every clearing you walk to,'
  +' and so does what it costs the lantern.'},
 {id:'hermit',n:'The Hermit’s Cell',tier:2,rooms:9,objective:'captive',need:1,reward:900,
  foes:['footman','alpha','shade'], // the default group; each run draws from foeMix like The Chained Guest
  foeMix:[['footman','revenant','knight'],['alpha','wolf','hound'],['shade','widow','spinner','bride']],
  foeName:'The Hermit’s Keepers',
  foeLine:'The mountain set them to guard the cell. They have forgotten why, not how.',foeShort:'the Keepers',
  d:'Someone shelters in the hermit’s cell under the summit, and the mountain’s keepers will not let them down.'
  +' Break the keepers and they join your heroes, and the stagecoach will carry their kind.'},
 {id:'krakonos',n:'The Lord of the Mountain',tier:3,rooms:10,objective:'boss',need:1,reward:2000,
  foes:['alpha','krakonos','shade','widow'],
  d:'Climb to Krakonoš’s seat above the clouds and bring the old lord of the mountains down. He does not fight fair, or in order.'}];
/** What each summit quest kind asks for, as the notice board says it. @type {Record<string,(m:Mission)=>string>} */
const SUMMIT_GOALS={ascent:()=>Tx('Reach the summit cross'),kindle:m=>Txn(m.need,'Light {n} beacon','Light {n} beacons'),
 hunt:m=>Txn(m.need,'Beat the White Alpha {n} time','Beat the White Alpha {n} times'),
 race:m=>Tx('Explore {need} of {rooms} clearings before the storm',{need:m.need,rooms:m.rooms})};
MISSIONS.splice(MISSIONS.findIndex(m=>m.id==='exterior'),0,...SUMMIT_MISSIONS);
/** Curios of the summit (props: js/scene-props-summit.js). The beacon (`beacon`) stands only on The Weather Crosses. */
/** @type {Curio[]} */
const SUMMIT_CURIOS=[
 {n:'Weather Cross Beacon',beacon:1,d:'An iron cross on the ridge, a fire basket at its foot. Nobody has lit it for thirty winters.',
  item:'oil',itemLabel:'Feed the basket with oil (the lantern keeps its light)',
  bare:[['beacon',1,'You give it fire from the lantern. The basket catches, and the lantern pays for it.']],
  withItem:[['beacon',1,'The oil takes with a soft roar. The lantern keeps every drop of its own.']]},
 {n:'Horn Sledge',
  d:'A horn sledge left in the drift, the kind they haul hay down the mountain on. Its load is still lashed under the snow.',
  item:'shovel',itemLabel:'Dig the load out with a shovel',
  bare:[['lootSmall',.5,'You cut one rope and pull what comes. Coins in a sock, a rosary, a letter nobody will read.'],
   ['stress',.5,'Under the tarp, beside the sacks, the one who was pulling it. Curled up small, out of the wind.']],
  withItem:[['loot',.75,'Under the drift, the whole load: goods for the hostel on the summit, never delivered.'],
   ['heirloom',.25,'Sewn into a sack: the family’s seal, sent up as a vow and never delivered.',
    'Sewn into a sack: a bust of the old lord, sent up as a vow and never delivered.']]},
 {n:'Travellers’ Cairn',d:'A cairn of stones, one for every traveller who passed. Some of the stones are carved with names.',
  bare:[['stressHeal',.4,'You add a stone of your own. The wind drops, as if to watch.'],
   ['quirk',.3,'One of the names on the stones is yours. Nobody remembers carving it.'],
   ['hurt',.3,'The cairn shifts, and its top comes down on a hand.']]},
 {n:'Herbs under the Snow',d:'Krakonoš’s garden, they call it: green leaves that never freeze, under a bank of snow.',
  item:'shovel',itemLabel:'Dig the herbs out carefully with a shovel',
  bare:[['heal',.45,'Bitter leaves, chewed raw. Something in them warms the blood.'],
   ['disease',.55,'Fingers in the snow too long. They come out white, and stay that way.']],
  withItem:[['heal',.7,'Whole roots, dug clean. A poultice for every wound in the party.'],
   ['quirk',.3,'The herbs leave a taste that does not go away. Neither does what it changes.']]},
 {n:'Surveyor’s Iron Box',d:'A box bolted to a survey stone, locked against the weather. Inside, the instruments of a mapmaker.',
  item:'key',itemLabel:'Open the box with a key',
  bare:[['lootSmall',.4,'You force the hinge. A purse of the surveyor’s wages, frozen solid.'],
   ['trap',.6,'The lid comes free, and so does the snow cornice above it.']],
  withItem:[['loot',.75,'Brass, silver and a fat purse: the survey was well paid.'],
   ['trinket',.25,'Among the instruments: something no surveyor would carry.']]},
 {n:'The Hay Rack',d:'A gamekeeper’s hay rack under a snowed-in roof. The deer tracks around it are fresh; the gamekeeper’s are not.',
  bare:[['stressHeal',.35,'A hind steps out of the trees to feed, and does not run from you.'],
   ['quirk',.35,'Notes cut into the roof beam: where the wolves cross, and when.'],
   ['stress',.3,'The hay is pulled out onto the snow. Something fed here, and it was not deer.']]},
 {n:'Wayside Shrine',d:'A stone pillar by the path, a little roofed niche at its head. The saint inside is worn to a shadow;'+
  ' coins lie frozen on the ledge.',
  item:'oil',itemLabel:'Fill the shrine’s lamp with oil',
  bare:[['lootSmall',.45,'You pry the frozen coins off the ledge. The saint has no face left to watch you.'],
   ['stress',.55,'Under the snow on the ledge, a name scratched fresh. One of yours.']],
  withItem:[['stressHeal',.6,'The little lamp takes. For a while the niche glows, and the wind seems further off.'],
   ['trinket',.4,'Behind the lamp, wrapped in oilcloth: an offering left by someone who never came back for it.']]}];
LOCATIONS.push({id:'summit',n:'The Summit',tune:'summitCamp',art:'loc-summit',
 missions:['steps','crosses','wolfroad','storm','hermit','krakonos'],bossTrinket:'t18',
 rec:{steps:[4,4],crosses:[4,4],wolfroad:[4,4],storm:[4,4],hermit:[4,4],krakonos:[4,4]},
 offset:{steps:1,crosses:1,wolfroad:3,storm:5,hermit:2,krakonos:4},
 // tier, reward, offset and heirlooms of each quest = its estate counterpart's (dev/dev-summit.js compares them): only the camp differs
 firstClear:{steps:{crests:2},crosses:{busts:2},wolfroad:{crests:2},storm:{busts:2},hermit:{crests:1,busts:1},
  krakonos:{crests:3,busts:3}},
 repeatClear:{wolfroad:{crests:1},storm:{busts:1}},
 schedule:[{id:'steps',how:'start'},{id:'crosses',how:'start'},{id:'wolfroad',how:'timed'},{id:'storm',how:'timed'},
  {id:'hermit',how:'timed'},{id:'krakonos',how:'boss'}],
 curios:SUMMIT_CURIOS,
 foes:{2:['wolf','wolf','hound','shade','footman','widow','cert','gnawer','bride'],
  3:['wolf','wolf','shade','footman','widow','cert','spinner','revenant','bride','dancer']},
 heavy:[.3,['footman','revenant','knight'],['wolf','shade','widow']],
 rumour:'Higher still, they say, above the last trees, the old lord of the mountains has come down from his own range…',
 d:'The bare top of the mountain, above the forest line: crags, weather crosses and a hermit’s cell, and a storm that never quite leaves.',
 found:'Above the trees, a line of iron crosses climbs into the cloud: the pilgrim way to the summit.'
  +' Its signpost stands at this camp, and the village carriage can take you there too.'});
Object.assign(ENEMIES,{
 alpha:{name:'The White Alpha',gloss:'leader of the ridge pack',img:'assets/e-alpha.webp',maxW:1.12,back:0,hp:34,dmg:[7,12],spd:11,
  dodge:16,prot:5,crit:14,small:1,
  skills:[{n:'Pack Leader’s Bite',from:[1,2,3],to:[1,2],acc:92,crit:16,mult:1.1,fx:{bleed:[3,3,75]}},
          {n:'Hamstring',from:[1,2],to:[1,2,3],acc:88,crit:10,mult:.7,fx:{debuff:{spd:-3,dodge:-6},rounds:2}},
          {n:'The Pack Answers',from:[1,2,3,4],to:'allE',acc:85,crit:0,mult:0,stress:8}]},
 krakonos:{name:'Krakonoš',gloss:'old lord of the mountains',img:'assets/e-krakonos.webp',maxW:1.1,tall:1.4,back:1,hp:190,
  dmg:[11,19],spd:5,dodge:6,prot:25,crit:8,big:1,boss:1,stunRes:60,
  skills:[{n:'Staff of the Ridge',from:[1,2,3],to:[1,2],acc:88,crit:14,mult:1.1,fx:{stun:30}},
          {n:'Avalanche',from:[1,2,3,4],to:'allE',acc:82,crit:4,mult:.5,fx:{debuff:{spd:-3},rounds:2}},
          {n:'Whiteout',from:[1,2,3,4],to:[2,3,4],acc:90,crit:0,mult:.3,stress:9,fx:{debuff:{acc:-12},rounds:2}},
          {n:'The Mountain Calls Your Name',from:[1,2,3,4],to:[3,4],acc:90,crit:4,mult:.5,stress:14,fx:{pull:2}}]}});
stableKeys(SUMMIT_CURIOS,ENEMIES.alpha.skills,ENEMIES.krakonos.skills);
/* Krakonoš at half HP: the ridge heaves and the party lands in another order (`shuffle`, js/combat-effects.js bossTurn). */
BOSS_ACTS.krakonos={col:'200,225,255',flash:'170,200,255',turn:'The mountain turns',line:'“You climbed in the wrong order.”',
 say:'Krakonoš strikes the rock with his staff. The ridge heaves, and the party is thrown about like dice.',shuffle:1,
 dies:'Krakonoš sits down on the rock, slowly, as an old man does. When the snow clears, there is only the rock.'};
TRINKETS.push({id:'t18',n:'Krakonoš’s Walking Staff',d:'+2 SPD, +6 PROT, −10% stress taken',mod:{spd:2,prot:6,stressRes:10},
 unique:true});
stableKeys(TRINKETS);
PLACES.summit={
 narr:'summit',map:'The Ridge Chart',doneLine:'The objective is met. The mountain would let you climb down now. The weather may not.',
 rooms:{entrance:'The Tree Line',battle:'A Wind-Scoured Clearing',curio:'Something on the Ridge',treasure:'The Weather Hut',
  rest:'The Hermit’s Shelter',boss:'Krakonoš’s Seat',empty:'A Bare Crag'},
 flavor:{entrance:'The last spruces lean away from the summit, as if they had tried to leave.',
  battle:'Tracks in the snow, many of them, and none leading away.',
  curio:'The ridge keeps what climbers leave behind, and shows it when it likes.',
  treasure:'A stone hut for the weather watchers. The door is iced shut from the inside.',
  rest:'A drystone shelter out of the wind. Somebody left kindling, and a cup turned upside down.',
  boss:'A lightning-struck spruce above the clouds. An old man waits under it with a staff, and the weather sits with him.'},
 strong:'Weather hut',chest:'Hut',bossRoom:'The seat',bossName:'Krakonoš',bossShort:'Krakonoš',bossFace:'Krakonoš',
 bossGoal:'Climb to Krakonoš’s seat and bring him down',bossTask:'Climb to Krakonoš’s seat and bring the old lord down.',
 bossBanner:'Krakonoš',bossLine:'Lord of the mountains. He has never once been asked to leave.',
 hubOpen:'Clouds sit on the summit and do not move. Krakonoš has taken his seat above them, and he is expecting company.',
 hubRead:'The summit has its own notices now. The weather crosses ring in the wind, one more with each.',
 hubWon:'The clouds have left the summit. The mountain stands bare in the moonlight, owned by nobody.',
 wonNote:'Krakonoš is gone from his seat. The mountain would not mind a rematch.',
 captiveTask:'Reach the hermit’s cell and break the keepers.',captiveGoal:'Break the keepers, bring the hermit’s guest down',
 freed:'The keepers fall still and the snow covers them. In the cell someone blows on their hands, stands up, and follows you down.',
 freedTitle:'THE HERMIT’S GUEST IS SAFE',relic:'A beacon burns on the ridge.',loot:'the mountain’s offerings',
 restTip:'Resting in the hermit’s shelter trims the lantern',
 restLine:'A stolen rest behind drystone, out of the wind. Wounds dressed, nerves mended, lantern trimmed.',
 trapHint:'⚠ the snow cornice groans…',trap:'A cornice breaks above {h}. The slope settles; the wind fills the hole.',
 hunger:'Hunger. The party eats with their backs to the wind, and the food freezes between bites.',collects:'The mountain collects.',
 stirs:'The wind changes…',resume:'The mountain kept your tracks, exactly where you left them.',
 gate:'the pilgrim way',from:'from the summit',
 endTitle:'THE MOUNTAIN IS BARE',endArt:'loc-summit-end',endAlt:'The summit under the moon, its crags empty of their lord',
 endLine:'The clouds lift from the summit for the first time in thirty winters. The weather crosses stand black against the stars,'
  +' and the ridge is only a ridge again, cold and honest and nobody’s.'};
Object.assign(NARR,{
 summitStart:['The trees end. After them there is only the wind, and the mountain, and the crosses climbing into the cloud.',
  'Pilgrims came this way once, a stone in each pocket. The cairns are still counting them.',
  'Above the tree line, the lantern looks very small.',
  'The weather on the mountain is said to keep a list. Your names are on it now.'],
 summitRoom:['The wind drops all at once. Somewhere above, it is listening.','Tracks cross the snow, very large, and very old.',
  'A weather cross rings in the gale, a single iron note.','The cloud opens: the valley, the village, tiny and lit. Then it closes.',
  'An old man’s pipe smoke on the wind. Nobody up here smokes.'],
 summitCrit:['A telling blow!','The dark recoils — briefly.','Struck clean, like ice off a ledge.','The ridge rings with it.'],
 summitHeroCritTaken:['A grievous wound, and the mind frays with the flesh.','Blood on the snow, very red, very bright.',
  'The mountain takes its share.'],
 summitDeath:['Another stone for the travellers’ cairn.','The snow covers the face before anyone can close the eyes.',
  'What the mountain takes, it keeps under the cornice.','The village will ring the bell once, and mean it.'],
 summitAfflict:['The mind, that frail lantern, gutters.','The height has got into them, and the wind has got into the height.',
  'So much empty air on every side. They have only now looked down.'],
 summitVictory:['The wind takes the bodies before they land.','A clearing won. The snow forgets the fight already.',
  'Quiet, of the kind that does not last.'],
 summitRetreat:['Down, and down, and do not look back at the cloud.','Alive, frozen and laden enough. That will do.',
  'The mountain lets you go. It has a long memory.'],
 summitBoss:['He was lord of the mountains before there were names for them. He has come west along the ridges.',
  'The weather sits on his shoulders like a cloak. He nods, as if you were late.',
  'He knows every path on the mountain. He has decided which one you will take.']});
/* Every data table is complete here: put its texts into the player's language (js/i18n.js). New table with texts? Add it. */
for(const t of [QUIRKS_POS,QUIRKS_NEG,AFFLICTIONS,VIRTUES,TRINKETS,PROVISIONS])localize(t,'n d barks');
localize(CLASSES,'name n desc say'); localize(ENEMIES,'name gloss n'); localize(BOSS_ACTS,'turn line say dies'); localize(OMENS,'n');
localize(WEAK_BLOW,'n');
for(const t of [CURIOS,EXT_CURIOS,MINE_CURIOS,SUMMIT_CURIOS])localize(t,'n d itemLabel bare withItem');
localize(MISSIONS,'n d foeName foeLine foeShort'); localize(LOCATIONS,'n rumour d found');
for(const t of [EXT_SIGN_HINTS,PLACES,NARR,BARKS])localize(t);
