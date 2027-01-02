/* The Hollow Estate · js/data-tuning.js
   Central balance, threshold, chance and combat-timing constants.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const TUNE={
 torch:{
  radiant:75, bright:50, dim:25,
  // the light is knowledge (js/expedition-dark.js): it changes no damage, crit or loot, only what you can read and your nerve
  roundStressDark:4, roundStressDim:2, // per fight round: Pitch Black / Flickering (below dim)
  roundStressLow:1,                     // per fight round in Dim light (dim..bright): the light costs nerve before it is critical
  walkStep:[14,18], oilGain:25, // walkStep: light lost per room walked inside a location (was 8-11: it never ran low there)
  walkStress:[10,5,2,0,0], // stress per step (a road leg or a room walked) by light band: Pitch Black, Flickering, Dim, Bright, Radiant
  oilOnRoad:true,             // oil can be poured anywhere on the road (else only at a camp)
  strayChance:.25             // Pitch Black on the road: a will-o'-wisp leads the party to another board than the one chosen
 },
 combat:{
  skillPct:10, // Guild Hall training: +% to a hero's damage, bleed and blight per level
  skillHealPct:5, // the same for healing
  hitMin:5, hitMax:97, markMult:1.25, markRounds:3, critMult:1.5, protMax:85,
  dotResMax:75,            // a hero's bleed / blight resist never rises above this, however much stacks
  dotBaseChance:30, initRollMax:6, enemyFocusChance:.4, // share of foe attacks aimed at the most hurt or marked hero (else random)
  // ordinary foes outlast more blows the further the camp: x road / location HP from Camp fullCamp on, evenly less before (never in a
  // boss's room; not in the Fit word, which was set with it in mind: docs/DESIGN-FOES.md)
  sturdy:{road:1.35,location:1.1,fullCamp:18},
  foeKindFocus:.6,         // the same for foes that hunt (the most hurt) or frighten (the most stressed)
  fleeChance:.65, fleeStressOk:10, fleeStressFail:5, passStressHeal:3,
  fledHeal:.25, // foes you fled from recover this share of their max HP before you meet them again (no chip-and-return)
  critHeroStress:6, critPartyStress:1, critKillStressHeal:2,
  dodgeThreshold:12, heavyDmgAbs:14, heavyDmgFrac:.28,
  skillLevels:[0,0,0,2,2,4], // hero level (0-based) opening each of a class's six skills; a hero carries four (heroPlaces)
  dazedRounds:2,           // after a lost turn: no new stun this round and the next, but stun combos still count
  cureHeal:.1,             // a bandage or antivenom heals this share of the hero's max HP (cureHeal(); the words: PROVISIONS)
  lowHp:.5, blockMult:.5,  // "badly hurt" = under this share of max HP; a blocked blow does this share of its damage
  // foes answer the skills heroes gain on the way: from camp `from` on, +hp / +dmg per camp up to `cap` camps later (inside a fight only:
  // Fit reckons without it, because the party's new skills outweigh it; docs/DESIGN-SKILLS.md)
  foeSkill:{from:4,hp:.018,dmg:.0165,cap:21} // dmg: .0135 until bandages healed a share of max HP (cureHeal)
 },
 // big attacks announced by a shadow (js/combat-foes.js, docs/DESIGN-FOES.md): chance per foe turn when it has somebody to threaten;
 // from = the camp level at which each kind begins; windFront / windAll / hunt / dreadDmg / drag = damage of the blow (x a weapon hit)
 omen:{chance:.4, from:{wind:1,hunt:3,drag:6,dread:12}, acc:112, crit:4,
  windFront:1.6, windAll:.95, hunt:2.6, huntAt:.75, dread:34, dreadDmg:.4, dreadAt:35, drag:1.3, dragStress:8},
 // superiors: one ordinary foe of a fight stands out (supRise, js/combat-foes.js; not in a boss's room, nor in the Fit word). chance =
 // [at camp 0, from camp `full` on], none before camp `from`; omen = its chance of a shadow (others: omen.chance); a won fight against
 // one gives every hero `heal` of max HP and `calm` stress back and, on the road, `loot` more small finds of gold
 superior:{from:3, full:20, chance:[.1,.5], hp:1.3, dmg:1.15, size:1.12, omen:.8, heal:.2, calm:8, loot:3},
 stress:{
  max:200, resolve:100, heartDrop:170,
  strained:50, near:70,    // the village's words for stress: "strained" from here, "near breaking" from there (labels, board, embark)
  virtueChance:.22, virtueReset:45, abusiveBark:5, abusiveRefuse:4,
  ddEntry:12, ddDeathDot:25, ddDeathHit:34, heroDeathParty:14,
  enemyMult:1.15,          // every enemy skill's stress (data-enemies.js) is scaled by this: stress keeps pace with HP in a run
  roadMult:1.3,            // all stress of an expedition, whatever it comes from (stressRoad): heroes need rest, others get their turn
  levelRes:5,              // % less stress taken per hero level above the first (a Level 4 veteran: −15%)
  maxRes:75                // stress taken is never cut by more than this, however many quirks, virtues and trinkets stack
 },
 // village growth (visual only): a stage needs this many charters (G.village.owned) and upgrade levels (each house counts <= 3)
 growth:{ stages:[{charters:0,levels:0},{charters:6,levels:4},{charters:9,levels:18}] },   // Hamlet, Village, Town
 // the Archive (js/archive.js): gold for last week's page, more for each week further back; for the notes on a foe, a big one, a boss
 archive:{page:30,pageStep:10,foe:150,big:300,boss:500},
 // village relief between expeditions: cost = base + perLevel × hero level (0–5) − discount × upgrade level; a Level 6 hero
 // pays what Level 4 paid when the cap was Level 4 (perLevel lowered 2026-12-21 with the Level 6 cap)
 relief:{
  tavern:{base:60,perLevel:12,discount:10,min:30,heal:25},   // small relief, hero stays ready; 1 visit per hero per week
  abbey:{base:220,perLevel:48,discount:30,min:110,heal:100}, // deep relief, hero sits out the next expedition
  // Sanitarium: price = base + perLevel × hero level − discount × upgrade level (never below min); 1 + upgrade beds a week
  sanitarium:{affBase:220,affPerLevel:36,affDiscount:25,affMin:80,affStressCap:60,
   quirkBase:140,quirkPerLevel:30,quirkDiscount:20,quirkMin:50}
 },
 // supply prices at the Supplies house: ×(1 + perCamp × furthest camp reached), never above cap
 supplyScale:{perCamp:.05,cap:1.5},
 // Tavern/Abbey/Sanitarium prices grow with the furthest camp reached the same way (late gold has somewhere to go)
 reliefScale:{perCamp:.05,cap:2},
 // Supplies house: rotating trinkets for sale and the gold → heirloom exchange
 // storeMult: the storehouse holds storeMult × each provision's pack limit; restock: what Restock tops up to, enough for every pack below
 // packSpace: how many items the pack holds in all. packs: what the Road Gate suggests (suggestedProv) on the road, for a quest, and for a
 // long one (from longRooms rooms on); room left is filled in the order packFill (suggestedPack)
 shop:{shuffleStep:100,dismissPerLevel:50,recruitPerLevel:100,
  recruitMaxLevel:[1,2,3,4], // highest arrival level (0-based) per Stagecoach upgrade level (arrivalLevel; also <= roster best - 1)
  gearCap:7, // highest weapon / armour / skill level (0 = no cap; also where the Blacksmith and Guild Hall upgrades end)
  // gold for weapon / armour / skill level 1, 2, 3... (past the table each level adds the last step), × gearLevelMult
  gearPrice:[225,450,675,900,1125,1350,1575],
  gearLevelMult:[.6,.75,.9,1], // hero upgrade price × this, by the hero's level (a fresh recruit is cheap to equip)
  trinketPrice:700,trinketSlots:2,heirloomPrice:170,storeMult:2,
  restock:{food:4,oil:4,bandage:4,antivenom:4,shovel:2,flare:1},
  packSpace:16,longRooms:11,packFill:['bandage','antivenom','food','oil','shovel','key'],
  packs:{road:{food:2,oil:4,bandage:4,antivenom:4,shovel:1,flare:1},quest:{food:4,oil:2,bandage:4,antivenom:4,shovel:2},
   long:{food:4,oil:4,bandage:3,antivenom:3,shovel:2}},
  low:{food:2,oil:3}}, // below this the village checklist says the storehouse is nearly out
 expedition:{
  foeRooms:.3, // share of a location's rooms held by foes, the boss's room aside (at least one; few and hard, 2027-01-01, was .45)
  foeHp:1.3,   // ... and how much more HP they have there, but not in the boss's room (threatHpMul)
  // a quest whose foes are asleep (Mission.asleep, expedition-asleep.js): share of rooms with foes, in place of foeRooms; how much
  // stronger the foes of a quest are for it (HP and damage; a quest not named: no stronger); the share of HP they start with
  // when struck first; the chance that they wake as the party sneaks past, by its light from Pitch Black to Radiant
  asleep:{rooms:.5, strong:{medium:1.25}, strike:.75, wake:[.05,.15,.3,.45,.6]},
  victoryStressHeal:2, victoryHeirloomChance:.1, victoryTrinketChance:.03, victoryRelicChance:.5,
  treasureTrinketChance:.05, treasureHeirloomChance:.6, trinketCarryCap:8,
  hintRuns:2, // "tap a door" and "tap to hurry" hints show until this many expeditions are done
  restHp:[4,8], restStressHeal:8, restTorchGain:15,
  // Walking pace (js/expedition-walk.js gait*): ground is measured in the walk frames' own steps, so planted feet never
  // slide. stepLen: one step (footfall to footfall) as a share of the hero's sprite height, measured on h-*-w*.webp;
  // cadence: steps per second at cruise (a wary, loaded walk; brisk street pace is ~2); walkRamp: ms to reach cruise
  // at the start of a walk and to settle at its end. walkSteps: length of a corridor leg in steps (~4.9 s).
  stepLen:.34, cadence:2.8, walkRamp:300, walkSteps:8,
  maxDoors:3, // ways on from a room of a location, besides the one back; one less beside a curio, stash, bed or boss (genMap)
  campSettle:950, // ms the land takes to come to rest at a camp, while the party gathers round the fire, and to begin to pass as it leaves
  // (scene-camp-gather.js)
  board:1250, // ms the party is seen setting off for the carriage before the summary comes up (campBoard)
  runHurry:.45, // a hurried walk of a party that can run takes this share of the time (the run's cadence: scene-paint-run.js)
  // what the walk to another room of a place may bring, one thing at most (placeEvent). events: by the light the party sets off in, from
  // Pitch Black to Radiant, as on the road (exterior.events); hunger and scout in any light. Into a room it knows only hunger: hungerBack
  events:{trap:[.26,.22,.18,.15,.15],blocked:[.2,.17,.14,.12,.12]},
  hunger:.1, hungerBack:.25, scout:.19, roomScoutChance:.4,
  // a trap, on the road and in places (springTrap): the share of max HP every hero loses, and no stress (a slide dug by hand costs
  // that; stress ended too many calm trips, 2027-01-01)
  trapHp:.12,
  // rubble or a snow slide across the way (expedition-block.js): one hero clears it with a
  // shovel; by hand all of them dig, and every hero
  // loses `hp` of max HP and takes `stress`, and the lantern loses `light`. fall, dig: ms it takes to come
  // down and ms of one stroke (4 with a shovel, 8 by hand)
  blocked:{hp:.08, stress:6, light:15, fall:1400, dig:430},
  // XP on return: each battle won this run adds xpPerWin x its lesson (fightLesson: an easy fight for the party teaches little),
  // rounded on return; a camp, objective or boss adds xpWin on top (a flare or a retreat: the battles only);
  // the first win over a location boss (its seal) adds xpBoss more
  // xpLevels: total XP needed for Level 1..6 (h.level 0..5); its length IS the level cap (maxHeroLevel)
  xpWin:1, xpBoss:2, xpPerWin:.55, xpLevels:[0,6,16,30,48,70], returnQuirkChance:.4, returnPosQuirkChance:.55,
  quirkCap:3,              // most positive and most negative quirks one hero can carry (each side)
 
  returnAfflictShakeChance:.3, retreatStress:10
 },
 /* The errand: one random hero walks up to a curio / stash while the party takes a short step (scene-errand.js,
    expedition-errand.js). Distances are px; speed px/s; ramps are the share of the walk spent speeding up / settling. */
 errand:{
  minDur:420, maxDur:3600, rampIn:.1, rampOut:.2, // he walks at the party's gait pace (gaitSpeed)
  runHurry:.65, // a hurried errand (he crosses the stage, so he runs less fast than the party does: expedition.runHurry)
  gap:8, groundDy:2, topScale:.9,
  camDelta:{land:90,port:50}, partyStep:{port:14,minLand:24,maxLand:90,maxStill:110},
  recede:.85, recedeStep:24
 },
 ms:{
  windup:300, lunge:270, aoeLunge:250, lungeReturn:380, proj:430, volley:70, // one throw at several: this far apart
  blowOver:360, // the last blow has told: he steps back while the one he struck falls
  letFly:100, // the end of the windup, in which a hero's shot leaves his hands
  hitStopCrit:620, hitStopHit:470, dotTick:680, stunSkip:780,
  roundBanner:450, win:2300, winSpoils:800, // the party takes in a won fight; its spoils are told as the weapons go up
  turnEnd:240,
  quick:2, // Quick fights (Settings): a fight and its messages go this many times as fast,
  quickRead:1200, // but a message stays at least this long
  fleeRun:1350, fleeDark:420, fleeBreath:1300, fleeFail:950, // a flight: the run, the dark after it, a breath; one that fails is only told
  freed:{back:480,gate:750,slow:1.9,read:5200,rest:900}, // a rescue: he steps back, the gate swings, he comes slower than a march (times),
  // his name is read, a breath before the summary
  // the message panel: a fight waits eventHold for an event (a tap ends it); lineRead: an attack line stays
  // eventQueue: an event with another one waiting behind it
  omenFirst:1500, omen:800, omenBlow:700, // the shadow falls (the first of a fight is given its time), and the pause before its blow
  eventHold:3000, eventQueue:1900, refuseHold:1900, lineRead:2600
 },
 quests:{
  initial:2,               // estate quests posted the moment the estate is discovered
  perReveal:2,             // completed expeditions (road or quest; not a retreat) per newly posted quest
  bossEstateDone:3,         // completed estate missions needed (besides all quests posted) to open the Steward
  // heirlooms for the FIRST clear of each location mission (repeats pay gold only); a location may override with `firstClear`
  // a REPEAT of the bigger missions pays one heirloom again (a location may override with `repeatClear`)
  repeatClear:{medium:{crests:1},long:{busts:1}},
  // extra XP (once a trip) for a hero who lags: catchUpGap or more levels below the roster's best on any trip that taught something,
  // or below a location mission's recommended level when it is completed (catchUpXp, locations.js)
  catchUpXp:1, catchUpGap:2,
  firstClear:{short:{crests:2},gather:{busts:2},medium:{crests:2},long:{busts:2},captive:{crests:1,busts:1},boss:{crests:3,busts:3}}
 },
 // location missions are HARDER than the road and pay MORE: they scale like the road at an EFFECTIVE CAMP =
 // max(unlock camp, round(best camp x share)) + offset[mission id]. share 0 (owner rule 2026-12-21): a location keeps the difficulty
 // of its own camp, however far the road has been walked (share 1 would follow the best camp);
 // Pay: mission rewards are authored at estateCamp and grow from there by the effective camp, the same scale for every location;
 // roomLoot = extra gold from a location's rooms (the road earns less per run by design)
 // (a location may override share/offset in LOCATIONS). bossShare = how much of it the captors of a rescue take
 // (a boss takes all of it, like every foe: what makes him a boss are his own HP and damage), and of its growth a boss's pay;
 // tierLoot = extra room loot per mission tier above 1 (a long mission pays more per room than a short one)
 locations:{share:0, offset:{short:1,gather:1,medium:3,long:5,captive:2,boss:4}, bossShare:.5, tierLoot:.5, roomLoot:1.5,
  // the jailers of a prison take their own shares of the scale (bossShares): hp, dmg, and fit = the share the Fit word reckons with
  captorsOwn:{tollgaol:{hp:1,dmg:1,fit:1},bridewell:{hp:1.4,dmg:2.2,fit:1},coldkeep:{hp:1.4,dmg:1.54,fit:1}},
  heirloomMult:1.5, // victory heirloom chance in a location's rooms x this (the road also gets a per-step trickle)
  // "Fit" shown at embark (fitAgainst): danger = foe HP x foe damage multiplier (x setPieceWeight for a boss or captors room), and
  // ratio = danger^exp / (base + perGear x average gear ((weapon + armour) / 2) + perLevel x (average shown level - 1)).
  // A set piece's weight = (its foes' HP x mean damage, summed / setRef)^setExp (fitted 2026-12-27 to all bosses and rescues).
  // bands = ratio limits for Comfortable / Fair / Hard
  // (above: Brutal). Fitted 2026-12-21 to `npm run sim -- fights` (12 parties x all 18 missions): Comfortable ~<40% party HP lost
  // per fight, Fair ~25-60%, Hard ~55-85%, Brutal more (the band meanings the old HP-only Fit had at the Estate).
  // fitNow (road signposts) = the same for the party as it is: ratio x hpShare^-wornHp x (1 + wornStress x mean stress / 100)
  // x (4 / heroes left)^wornSize; a road foes board weighs road[threat - 1] x (mean group size / 4). Fitted the same way
  // (sim fights from 25-100% HP, 0-100 stress, 3 or 4 heroes; road camps 3-20 at all three threats).
  fit:{exp:.44, base:.91, perGear:.45, perLevel:.18, setRef:525, setExp:.75, bands:[.85,1.15,1.5],
   // the start the Road Gate recommends: the furthest camp whose first fights are at most this (advisedStart). Far inside Comfortable,
   // because a trip is many fights: who starts where they are only Fair loses a third of them (measured 2027-01-01, docs/BALANCE-DATA.md)
   advised:.6,
   // a quest is a row of fights: its ratio x sqrt(rooms / questRooms), so Comfortable = finished about 3 times of 4 or better, Fair about
   // half, Hard seldom. Fitted 2026-12-27 to 12 quests x 7 parties played whole; a boss or captors room counts as itself (its weight)
   questRooms:5.4,
   road:[.71,1.38,1.85], wornHp:.43, wornStress:.15, wornSize:1.1,
   // the line-up (lineupOdds): x noFront when nobody can fight from the front rank, x e^(asleep x (share of skills that do not work from
   // their hero's rank - asleepFree)). Fitted 2026-12-26 to sim fights: 240 random parties, and 5 parties x road and all missions
   noFront:1.29, asleep:.58, asleepFree:.1,
   // LESSON (fightLesson): a won fight's XP x (the FRESH party's Fit by gear and level alone / xpAt)^xpExp,
   // within xpMin..xpMax: a fight that is
   // easy for this party (gear and level; wounds do not count) teaches little, a hard one more. Gold never looks at the party:
   // the camp alone sets it (exterior.campPay, scale.lootPerCamp).
   xpAt:.6, xpExp:3, xpMin:.1, xpMax:1.3}},
 // the Summit's own quest kinds (js/expedition-summit.js): beaconLight = light the fire of a lit beacon gives back to the lantern
 // (2027-01-01, it used to cost 15); storm (Before the Storm): +1 per room walked, each step drains stormDrain x storm extra light,
 // and from stormHard on
 // every step also costs stormStress stress; huntSpare = alpha rooms beyond the 3 beatings needed (a fled fight keeps its alpha):
 // 0, so that one of the hunt's four foe rooms is an ordinary pack
 summit:{beaconLight:20, stormDrain:1.1, stormHard:8, stormStress:3, huntSpare:0,
  legMin:.85}, // wide screen: a walk between two clearings is at least this many screen widths (upright: summitLeg)
 // visits (js/village-visit.js): from week `from`, in a week without a visit just before it, somebody comes with `chance`. Gold here grows
 // with the road like the Tavern's prices (reliefScale). cut = share off a price; thief.min = supplies stolen that make a visit worth it
 visits:{from:3,chance:.75,who:{
  carpenter:{gold:300,cut:.25}, monk:{stress:20,busts:2}, thief:{min:4,crests:2}, family:{food:4,weeks:3,quirks:2,gold:150},
  merchant:{max:6,wares:2}, dice:{bet:200,win:500,chance:.5,debts:120,stress:10}, soldier:{xp:3,stress:15,cut:.2},
  widow:{weeks:4,gold:200,stress:10,busts:2,refuse:5},
  // comes for sure the week after an expedition that lost `fell` heroes or more; cut = share off for `weeks` weeks
  // or `men` replacements, `less` levels and steps of gear below the fallen
  quarter:{fell:3,weeks:6,cut:.5,men:3,less:1},
  // fewer fell: Death gives one of them back for `share` of the gold (never less than `gold`), for the best house, or for a hero
  // at most `under` levels below the fallen; level: 0-based, the least they come for
  death:{gold:5000,share:.5,level:3,under:2,stress:60,calm:10},
  pilgrims:{weeks:3,heirlooms:2,gold:100,calm:25}, deserter:{weeks:2,gold:150,calm:10}, // the lesson itself: as the soldier's
  hunter:{trips:3,wait:8,gold:300,weeks:3,crests:3,goods:2}, // `trips` road expeditions without a new camp bring the hunter
  tax:{from:15000,share:.2,wait:15,soon:5,stress:15}}},
 // worksites outside the village (docs/RULES.md 5): build price (includes clearing the plot; gold is the only requirement, and
 // the price makes them a MID-GAME purchase, after the core houses),
 // the work plans (output and stress for a Level 2 worker), and how many plots there are (two 2x2 squares in the forest)
 works:{
  sites:{
   lodge:{cost:1000,plans:{game:{goods:true,stress:8},pelts:{gold:160,stress:8}}},
   mine:{cost:1500,plans:{seam:{gold:240,stress:8},deep:{gold:360,stress:16}}},
   veterans:{cost:1200,plans:{drill:{xp:2,stress:8},hard:{xp:3,stress:16}}}},
  plots:2,
  yieldMult:[.5,1,1.25,1.5], stressMult:[2,1,.75,.5], goods:[4,8,10,12], // by h.level 0..3 (shown Level 1..4; higher levels use the last)
  // the lodge fills the emptiest of these shelves first; an item that fits nowhere becomes pelts (gold each); while anyone works there
  // the party may carry packBonus more of these and the pack holds spaceBonus more in all;
  // the camp trains nobody past xpCap of the best hero's XP
  goodsKinds:['food','bandage','antivenom','oil'], peltGold:20, packBonus:{bandage:2,antivenom:2}, spaceBonus:2, xpCap:.8,
  weeks:[1,2,0], stops:{careful:40,steady:60,hard:90}                   // For: weeks (0 = ongoing); Stress limit
 },
 // people on the road (js/expedition-people.js): chance of one on a stretch, from the stretch behind Camp `from` on; gold x the
 // road's loot scale
 people:{from:1, chance:.7, where:{calm:.4,turning:.3,foes:.3}, // where: how often each kind of place is tried first
 
  charcoal:{gold:45,food:1,oil:2}, wounded:{bandage:1,stress:10}, messenger:{gold:100,light:4}, smuggler:{gold:70,legs:3,stress:12},
  scribe:{food:1,xp:2,stress:12}, hurdy:{stress:12,ambush:.4,gold:35}, ferry:{gold:60,hurt:.25,odds:[.4,.15,.2,.25]}, // odds: crest or bust, trinket, gold, old boots
  surgeon:{gold:60,stress:12,under:.8,practice:.5,practiceStress:20,bandage:25}, soldier:{food:2,oil:1,light:20,ease:.8}},
  // soldier.ease: he takes a road fight's Fit ratio x ease, and always as far as the next easier word (foesEase)
  // second offers, only for who cannot pay (alt): stress, hurt (share of the fittest hero's HP), practice (share healed), light
 // the gambler's wager (js/expedition-wager.js): stake = this share of what the last camp paid, per kind; a won one gives it back twice
 // and an heirloom. from: the first camp behind which he may stand (a new player learns the road first)
 // weight: how much oftener than anybody else he is met (1): about once a trip
 // rounds: the limit of "win the next fight", +1 for every campsPerRound camps, + hardMore against Hard foes; hp: % every hero must keep
 wager:{from:3, weight:14, share:{quick:1,hard:1,whole:1}, rounds:3, campsPerRound:10, hardMore:2, hp:65},
 exterior:{
  // THE STRETCH between two camps (owner 2026-12-25, js/expedition-paths.js): a long calm way (campGap minus one stops) without foes on a
  // signpost, a short way with one fight, places to cross between them, and turnings: one stop off a way, one more leg of light
  paths:{
   // how often each layout (LAYOUTS) is laid, never the same twice in a row (owner 2027-01-01): two = a calm way and one with foes that
   // cross, late = they part after two stops, three = three ways, both = foes on every way, only from the stretch behind Camp bothFrom on
   layouts:{two:.35,late:.3,three:.27,both:.08}, bothFrom:3,
   small:[.3,.7],           // Weak / Foes: the smaller group where there is a choice of two (three, both)
   alternate:.75,           // chance that a calm stop is not the same kind (curio / quiet track) as the one before it
   cross:.6,                // chance of each possible place to change from one way to the other (always at least one)
   threat:[.1,.5,.4],       // Weak / Foes / Hard: the one fight of the short way (2027-01-01: was two Weak ones as a rule)
   turnings:[.1,.45,.45], leanTo:.4, // 0 / 1 / 2 turnings; a lean-to at the end instead of a stash
   leanToHeal:.35,          // a lean-to gives back this share of the missing HP (on top of expedition.restHp), and no light
   stashHeirlooms:2, hardHeirlooms:2, // sure crests or busts: in a stash, and for beating Hard foes on a signpost
   sight:[0,0,0,2,4]        // how far the lantern shows the road, by light (0 = the next stops only; Pitch Black shows none)
  },
  // on the road a stash or curio pays findGoldMult of a loot roll's gold (it holds the heirlooms); a won fight pays the whole roll
  findGoldMult:.5,
  // what may befall the party between two crossroads, one thing a walk at most (roadEvent): the chance of each by the light of the
  // walk, from Pitch Black to Radiant. An ambush: once a stretch; it and a trap never beside foes on a signpost
  events:{curio:[.1,.09,.08,.06,.06],ambush:[.1,.08,.06,.04,.04],blocked:[.12,.09,.07,.05,.05],trap:[.14,.1,.06,0,0]},
  // an ambush finds the party with its ranks mixed up (ranksMixed): the chance by light, from Pitch Black to Radiant (owner 2027-01-01)
  ambushMix:[1,1,1,0,0],
  plainLenMul:1.4,         // an ordinary leg with no roadside find or ambush on it: a little longer
  quietCalm:[2,4],         // a Quiet Track eases this much stress from every hero (owner 2026-12-26, was 5-9)
  // fight difficulty 1/2/3 (Weak/Foes/Hard): enemy HP multiplier, enemy count adjustment, extra small loot drops
  threat:{hp:[.8,1,1.3],foesAdj:[-1,0,1],bonusLoot:[1,3,7]}, // extra 25–60g purses for a win (the board shows them)
  // endless scaling by CAMP LEVEL (the stretch walked: the last camp passed), one step per camp, no cap:
  // enemy HP x, enemy damage x, gold from finds x. knee: beyond this level hp/dmg/loot grow at kneeRate
  scale:{hpBase:1,hpPerCamp:.14,dmgBase:.8,dmgPerCamp:.08,lootPerCamp:.09,knee:12,kneeRate:.8},
  torchStep:[10,12],       // road torch drain per crossroads (was 6-8): the length of a way is its price
  // rest by the camp fire: light = max(light + restTorchGain, restTorchFloor): never a dead lantern, but the fire alone leaves
  // the party in Dim light (owner 2026-12-22, was 30/60); only oil brings back Bright, where the signposts read in full
  restTorchGain:10, restTorchFloor:30,
  restCalm:4,              // stress the camp fire eases (owner 2026-12-26, was 8; a lean-to and rest rooms: expedition.restStressHeal)
  restHeal:.9,             // the camp fire also gives back this share of the HP each hero is missing (owner 2026-12-24)
  // composition by camp level: the last row with camp <= level applies. size = foes per fight (before the Weak/Hard adjustment,
  // result clamped to foeMin..foeMax = what the four ranks hold); revenant = chance of a Headless Revenant + 2 escorts
  foeMin:2, foeMax:4,
  comp:[
   {camp:0,size:[2,3], revenant:0,   pool:['servant','ghoul','hound','doll','servant','leech']},
   {camp:1,size:[3,3], revenant:.15, pool:['servant','ghoul','hound','widow','doll','leech','ghoul','footman','cook','gnawer','marionette','herbwife','miner','vodnik','ratcatcher']},
   {camp:3,size:[3,4], revenant:.25, pool:['ghoul','hound','widow','doll','leech','servant','widow','wolf','bride','shade','gnawer','mold','footman','peddler','polednice','cert','spinner','hulk']},
   {camp:6,size:[4,4], revenant:.3,  pool:['ghoul','hound','widow','ghoul','leech','widow','doll','wolf','bride','shade','dancer','mold','gnawer','warden','polednice','spinner','hulk','cert']}
  ],
  // THE REGIONS (owner 2026-12-24): from Camp `from` on, regionShare of the foes come from the region's own pool, mostly of one kind
  // (FOE_KINDS), so the danger of the road changes on the way; nothing announces it. heavy: x the chance of a Revenant or a knight
  regionShare:.7,
  regions:[
   {id:'woods',from:3,heavy:.7,pool:['wolf','wolf','hound','ghoul','ghoul','gnawer','doll','cert']},
   {id:'bog',from:6,heavy:.7,pool:['vodnik','vodnik','marionette','peddler','ratcatcher','herbwife','leech']},
   {id:'quarry',from:9,heavy:1.4,pool:['miner','miner','hulk','warden','footman','polednice','cook','mold']},
   {id:'graves',from:12,heavy:.7,pool:['widow','widow','shade','bride','spinner','dancer','permonik']},
   {id:'ridge',from:15,heavy:.7,pool:['wolf','wolf','hound','ghoul','gnawer','cert','leech']},
   {id:'water',from:17,heavy:.7,pool:['vodnik','marionette','peddler','ratcatcher','herbwife']},
   {id:'steps',from:19,heavy:1.4,pool:['hulk','warden','footman','polednice','mold','miner','cook']},
   {id:'pass',from:21,heavy:.7,pool:['widow','shade','bride','spinner','dancer','permonik']},
   {id:'heights',from:23,heavy:.7,pool:['wolf','hound','shade','spinner','warden','footman','polednice']}
  ],
  // THE LADDER (owner 2026-12-23): arriving at Camp N puts campPay + campPayStep x N gold into the pack, the same for every party,
  // and a run climbs runCamps camps from its start; at the last one the carriage turns home. The cap is what makes a deeper start
  // worth it: a week costs the same however long the run, so an endless easy walk from the village would pay best.
  campPay:250, campPayStep:40, runCamps:5,
  newBestCrests:1,         // crests for reaching a camp beyond your best
  // the prisons (js/data-prisons.js) stand between the big places: one short rescue each
  tollCamp:3, bridewellCamp:10, keepCamp:18,
  estateCamp:6,            // the Hollow Estate's board is discovered on reaching this camp; its sign stands here and leads in
  mineCamp:14,            // ... and the same for the Drowned Mine
  summitCamp:22,          // ... and the Summit
  campGap:[5,7],           // crossroads from camp to camp by the calm way, rolled anew each run
  campInterval:5,          // legacy fixed spacing: only runs saved before campGap keep it; camps never hold enemies
  fleeGoldDrop:.15, fleeGoldMin:25, fleeTorch:10,
  // a flight, on or off the road, drops this share of carried gold (at least fleeGoldMin, never more than carried) and this much light
  retreatGoldKeep:.6, depthBonusHeirloomAt:5,
  walkSteps:9, legSplit:[.46,.58], // walkSteps: a road leg in steps (lenMul scales it); never shorter than a screen allows
  partMin:{port:1.3,land:.75} // a leg stopped by a find or an ambush is walked in two parts: each at least this many screen widths
 }
};
