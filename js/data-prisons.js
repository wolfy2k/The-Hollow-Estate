/* The Hollow Estate · js/data-prisons.js
   The prisons: three small places on the road between the big ones, each with one short rescue, and the words every rescue shares
   (the estate's, the mine's and the summit's too: place()). One prison frees one hero, once; then it stands open and empty.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PRISON_JOINS=' Break them and the prisoner joins your heroes, and the stagecoach will carry their kind.';
MISSIONS.push(
 {id:'tollgaol',n:'The Unpaid Toll',tier:1,rooms:5,objective:'captive',need:1,reward:450,
  foes:['footman','servant','cook'],foeMix:[['footman','miner'],['servant','ghoul'],['ratcatcher','cook']],
  foeName:'The Toll Wardens',foeLine:'The toll was one coin. The fine for not having it was longer.',foeShort:'the Toll Wardens',
  freed:'The lock was never turned. Nobody had told the prisoner, and nobody had thought to try it in the dark.',
  d:'A traveller could not pay at the bar, and was put behind one. The wardens have forgotten the sum, not the debt.'+PRISON_JOINS},
 {id:'bridewell',n:'Hard Labour',tier:2,rooms:5,objective:'captive',need:1,reward:450,
  foes:['hulk','footman','ratcatcher'],foeMix:[['hulk','warden'],['footman','miner','gnawer'],['ratcatcher','cert','shade']],
  foeName:'The Taskmasters',foeLine:'They count the strokes. The count has never once come out right.',foeShort:'the Taskmasters',
  freed:'The treadwheel stops. In the hush, someone steps down from it and has to be told that the floor will hold still.',
  d:'In the house of correction the treadwheel still turns, and grinds nothing. Someone living is walking it.'+PRISON_JOINS},
 {id:'coldkeep',n:'The Forgotten Cell',tier:2,rooms:7,objective:'captive',need:1,reward:450,asleep:true,
  foes:['knight','warden','shade'],foeMix:[['knight','revenant'],['warden','footman','hulk'],['shade','widow','spinner']],
  foeName:'The Keep’s Last Watch',foeLine:'They were ordered to guard the cell until relieved. You are not their relief.',
  foeShort:'the Last Watch',
  freed:'The door has not moved in years. Behind it a voice asks, quite politely, whether the war is over.',
  d:'The garrison left the cold keep one winter, and left one cell locked. The watch on it was never stood down, and most of it '
   +'has nodded off: strike first, or sneak past.'+PRISON_JOINS});
/** The places themselves, in with the others by camp (the order of LOCATIONS is the order of the road). */
const PRISONS=[
 {id:'toll',n:'The Toll Gaol',tune:'tollCamp',side:1,missions:['tollgaol'],rec:{tollgaol:[1,2]},offset:{tollgaol:1},
  firstClear:{tollgaol:{crests:1,busts:1}},
  foes:{2:['servant','servant','ghoul','footman','ratcatcher','miner'],3:['servant','ghoul','footman','ratcatcher','miner','gnawer']},
  rumour:'Travellers who cannot pay the mountain toll, they say, are still being held for it…',
  d:'A squat stone lock-up by the old toll bar. The toll was abolished long ago. The prisoners were not.',
  found:'A barred window by the road, and a hand at the bars: the toll gaol still holds someone.'},
 {id:'bridewell',n:'The Bridewell',tune:'bridewellCamp',side:-1,missions:['bridewell'],rec:{bridewell:[3,4]},offset:{bridewell:2},
  firstClear:{bridewell:{crests:1,busts:1}},
  foes:{2:['footman','miner','miner','ratcatcher','gnawer','ghoul','cert'],3:['footman','miner','ratcatcher','gnawer','cert','shade']},
  heavy:[.25,['hulk','warden'],['ratcatcher','cert']],
  rumour:'Somewhere past the estate, they say, a house of correction never closed its books…',
  d:'A house of correction with its treadwheel still turning. The overseers died at their posts, and stayed at them.',
  found:'Behind a spiked wall a great wheel creaks, step after step after step: the bridewell is still at work.'},
 {id:'keep',n:'The Cold Keep',tune:'keepCamp',side:1,missions:['coldkeep'],rec:{coldkeep:[4,4]},offset:{coldkeep:2},
  firstClear:{coldkeep:{crests:1,busts:1}},
  foes:{2:['footman','footman','shade','widow','cert','spinner','gnawer'],3:['footman','shade','widow','cert','spinner','revenant']},
  heavy:[.3,['revenant','knight','warden'],['shade','widow']],
  rumour:'High on the road, they say, a garrison marched away and left one cell locked…',
  d:'A mountain keep, its garrison thirty winters gone. One cell is still locked, and still guarded.',
  found:'A black tower with one lit slit, high up: somebody in the cold keep is still keeping count of the days.'}];
PRISONS.forEach(p=>{ const at={toll:'estate',bridewell:'mine'}[p.id],i=LOCATIONS.findIndex(l=>l.id===at);
 LOCATIONS.splice(i<0?LOCATIONS.length:i,0,{...p,art:'loc-'+p.id,prison:true,quests:{initial:1},
  schedule:p.missions.map(id=>({id,how:'start'}))}); });
/** What a prison keeps in its rooms (every rescue uses these, wherever it is). */
const PRISON_CURIOS=[...CURIOS.filter(c=>/Strongbox|Confessional|Rubble/.test(c.n)),
 {n:'The Stocks',d:'Three holes in a black beam, worn smooth. The padlock is new.',item:'key',itemLabel:'Open the padlock with a key',
  bare:[['lootSmall',.5,'Coins under the footboard, thrown by somebody with poor aim and a conscience.'],
   ['stress',.5,'The beam is still warm where the neck goes.']],
  withItem:[['loot',.75,'The beam lifts. In the hollow of it, someone hid everything they were not fined for.'],
   ['trinket',.25,'Wedged in the smallest hole: a keepsake, passed hand to hand and never reported.']]},
 {n:'The Gaoler’s Ledger',d:'Names, crimes, dates. Tonight’s page is already ruled, and four lines are waiting.',item:'oil',
  itemLabel:'Burn the page with lamp oil',
  bare:[['lootSmall',.45,'Fines, collected and never sent on: the back of the book is hollow.'],
   ['stress',.55,'The last four names are yours. The ink is not quite dry.']],
  withItem:[['stressHeal',.7,'The page goes up. Along the passage, one by one, locks let go.'],
   ['loot',.3,'Behind the burning page, the binding was stuffed with bank paper.']]}];
stableKeys(PRISON_CURIOS);
PLACES.prison={
 narr:'prison',map:'The Gaoler’s Plan',doneLine:'The cell is open, and the way out with it. Nobody here has ever used it twice.',
 rooms:{entrance:'The Gatehouse',battle:'A Cell Passage',curio:'The Gaoler’s Office',treasure:'The Confiscated Goods',
  rest:'The Guardroom',boss:'The Last Cell',empty:'An Empty Cell'},
 flavor:{entrance:'A book lies open for visitors. Everyone in it has signed in. Nobody has signed out.',
  battle:'Doors on both sides, all of them locked. Something is trying the handles from within.',
  curio:'Every item here is labelled with a name, a crime and a date. The dates have not come yet.',
  treasure:'What was taken from the prisoners, folded and counted. Nobody ever came back to claim it.',
  rest:'The guards’ stove is lit, and there is one chair too many round it.',
  boss:'One door at the end, and those who guard it. Behind it, someone has stopped breathing to listen.',
  empty:'The door hangs open. The scratches on the wall count to a number, and stop.'},
 strong:'Confiscated goods',chest:'Chest',bossRoom:'Last cell',bossName:'The Gaolers',bossShort:'Gaolers',bossFace:'the gaolers',
 bossGoal:'Defeat the gaolers, free the prisoner',bossTask:'Find the gaolers and free the prisoner.',
 bossBanner:'The Gaolers',bossLine:'They keep the keys, and the one behind the door.',
 hubOpen:'Someone is still held up the road. The gaolers are in no hurry.',
 hubRead:'Someone is still held up the road. The gaolers are in no hurry.',
 hubWon:'The cells stand open. The wind goes in and out as it likes.',wonNote:'The cells stand open.',
 freed:'The gaolers fall, and the keys with them. The last door opens, and someone walks out blinking beside you.',
 freedTitle:'The prisoner is free',relic:'A set of keys recovered.',loot:'the confiscated goods',
 restTip:'Resting in the guardroom trims the lantern',
 restLine:'A stolen rest by the guards’ own stove. Wounds dressed, nerves mended, lantern trimmed.',
 blocked:'Rubble chokes the passage, and nobody was told to clear it.',
 trapHint:'⚠ a chain hangs across the dark…',
 trap:'A chain snaps tight about everybody’s ankles; somewhere a bell rings. Every hero: −{pct}% HP.',
 hunger:'Hunger. The party eats on its feet, out of reach of the bars.',collects:'The prison collects.',
 stirs:'Keys jingle in the dark…',resume:'The prison kept your place. It is what it does best.',
 gate:'the prison gate',from:'from the prison',
 endTitle:'The prisoner is free',endArt:'loc-keep',endAlt:'A prisoner with a candle steps out through an open cell door',
 endLine:'The last door swings open, and stays open.'};
Object.assign(NARR,{
 prisonStart:['The gate opens inward easily. It is said to be less obliging the other way.',
  'Someone in here is still counting the days. You have come to interrupt.',
  'A bunch of keys jingles, somewhere below, in the dark, on nobody’s belt.'],
 prisonAsleep:['The watch is asleep at its post. It is the only leave it was ever given.',
  'Armour, upright, snoring faintly. The keys do not stir.',
  'They were told to stand guard until relieved. They are still standing.',
  'Every breath hangs white in the cold. Count them, and keep yours quiet.'],
 prisonRoom:['Fingers have worn a groove in the sill of the door. From the inside.','A tin cup rolls to a stop. Nobody claims it.',
  'The warden’s ledger balances perfectly. That is the worst of it.','Straw, iron, and old breath.'],
 prisonVictory:['The gaolers lie still. The locks, out of habit, do not.','One passage quiet. There are always more doors.',
  'Quiet, but for a slow, hopeful tapping behind the wall.'],
 prisonRetreat:['Out, and the gate shuts behind you as if it had made a note.','Alive, and on the right side of the bars. That will do.'],
 prisonBoss:['They stand before one door. Behind it, somebody knocks: twice, and carefully.',
  'The keys are on his belt. He pats them, as another man might pat a dog.']});
