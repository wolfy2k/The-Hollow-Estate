/* The Hollow Estate — Ještěd · js/data-places.js
   The words of each location: room names, map and HUD labels, boss texts, narrator lines and endings (one table per location).
   Read through place() (js/locations.js); a location's `narr` prefix swaps the narrator's pools (js/data-narration.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Location id -> its words. Every table has the same keys. @type {Record<string,Place>} */
const PLACES={
 estate:{
  narr:'',map:'The Estate Map',
   doneLine:'The objective is met. The estate, graciously, permits you to leave. Greed, as ever, suggests otherwise.',
  rooms:{entrance:'The Entrance Hall',battle:'A Room That Objects',curio:'Something Curious',treasure:'The Strongroom',
   rest:'A Servants’ Rest',boss:'The Steward’s Hall',empty:'An Empty Room'},
  flavor:{entrance:'Coats still hang by the door. One of them is warm.',battle:'Something in here has been waiting with great patience.',
   curio:'The house leaves its curiosities where the curious will find them.',treasure:'Locks upon locks, and the smell of old money.',
   rest:'Beds made with hospital corners. Someone still makes them.',
   boss:'Keys hang in rows, each labelled in a careful hand. One label bears your name.'},
  strong:'Strongroom',chest:'Chest',bossRoom:'Last hall',bossName:'The Steward',bossShort:'Steward',bossFace:'the Steward',
  bossGoal:'Find and dismiss the Steward',bossTask:'Find and dismiss the Hollow Steward.',
  bossBanner:'THE HOLLOW STEWARD',bossLine:'He has kept this house for a century.',
  hubOpen:'The way to the Steward’s hall stands open. He has set a place for you.',
  hubRead:'Read the Notice Board, finish what is posted, and the estate’s ways will open up to you.',
  hubWon:'The Steward is dismissed. The house sleeps — one eye open.',
  wonNote:'The Steward is dismissed. Rematch, if you insist.',
  captiveTask:'Find the cellar wardens and free the prisoner.',captiveGoal:'Defeat the wardens, free the prisoner',
  freed:'The wardens fall. A chain slides to the cellar floor, and someone who owes this house nothing walks out beside you.',
  relic:'A family relic recovered.',hoard:'The strongroom yields its hoard. ',loot:'spoils of the house',
  restTip:'Resting in a servants’ room trims the lantern',
  restLine:'A stolen rest among made beds. Wounds dressed, nerves mended, lantern trimmed.',
  trapHint:'⚠ something glints in the frost…',trap:'A frost-rimed snare snaps shut on {h}. The corridor settles back into silence.',
  hunger:'Hunger. The party eats in silence, listening to the house listen back.',collects:'The estate collects.',
  fall:'to the floorboards',stirs:'The estate stirs…',resume:'The house kept your place, exactly where you left it.',
  gate:'the estate gate',from:'from the estate',mission:'estate mission',
  endTitle:'THE STEWARD IS DISMISSED',endArt:'title',endAlt:'The Hollow Estate beneath Ještěd, its windows dark at last',
  endLine:'The keys fall silent, one by one, like a household finally allowed to sleep. Above the ridge, Ještěd’s light burns on'
   +' — and for the first time in thirty winters, the estate’s windows answer with honest darkness.'},
 mine:{
  narr:'mine',map:'The Mine Plan',doneLine:'The objective is met. The mountain would let you climb out now. It will not offer twice.',
  rooms:{entrance:'The Adit Mouth',battle:'An Unquiet Gallery',curio:'Left by the Last Shift',treasure:'The Ore Vault',
   rest:'Saint Barbara’s Chapel',boss:'The Wheel Chamber',empty:'A Drowned Heading'},
  flavor:{entrance:'Tally tags hang by the gate, one per man. Every tag is still out.',
   battle:'Lamps move at the far end of the gallery. Nobody is carrying them.',
   curio:'Tools set down in a hurry, and never fetched.',treasure:'Silver stacked in bars, sweating in the dark.',
   rest:'Candles before the miners’ saint, freshly lit. The brazier is still warm.',
   boss:'A great wheel turns above black water. Something stands beside it, counting your steps.'},
  strong:'Ore vault',chest:'Vault',bossRoom:'Wheel hall',bossName:'The Perkmistr',bossShort:'Perkmistr',bossFace:'the Perkmistr',
  bossGoal:'Find the Perkmistr and stop the wheel',bossTask:'Find the Perkmistr and stop the great wheel.',
  bossBanner:'THE PERKMISTR',bossLine:'Master of the mine. His shift has never ended.',
  hubOpen:'The great wheel turns below Saint Barbara’s mine. The Perkmistr is calling a shift, and your names are on it.',
  hubRead:'The drowned mine has its own notices now. The knocking in the rock grows louder with each one.',
  hubWon:'The great wheel stands still. Under Ještěd, for once, nobody is working.',
  wonNote:'The wheel stands still. The mountain would not mind a rematch.',
  captiveTask:'Find the last shift and bring the survivor up.',captiveGoal:'Break the last shift, bring the survivor up',
  freed:'The last shift lays down its tools. Behind the cave-in someone is still knocking, and this time it is a living hand.',
  relic:'A silver votive recovered.',hoard:'The ore vault gives up its silver. ',loot:'the mountain’s silver',
  restTip:'Resting in Saint Barbara’s chapel trims the lantern',
  restLine:'A stolen rest by the saint’s brazier. Wounds dressed, nerves mended, lantern trimmed.',
  trapHint:'⚠ a prop creaks overhead…',trap:'A rotten prop gives way above {h}. Dust settles; the gallery goes back to dripping.',
  hunger:'Hunger. The party eats standing in the wet, counting the drips between bites.',collects:'The mine collects.',
  fall:'into the black water',stirs:'Something knocks in the rock…',
   resume:'The mine kept your lamps burning, exactly where you left them.',
  gate:'the mine head',from:'from the mine',mission:'mine mission',
  endTitle:'THE GREAT WHEEL STANDS STILL',endArt:'loc-mine',endAlt:'The wheel chamber of the drowned mine, its water gone quiet',
  endLine:'The wheel groans, slows, and stops. In the hush the water finds its level, and one by one the lamps in the deep go out'
   +' — not stolen this time, only put down, by men whose shift is over at last.'}
};
