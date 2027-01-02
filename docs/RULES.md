# How the game works

**The one place for the rules.** Whatever somebody asks ("how does stress work?", "what does the lantern do?", "where does gold come from?") is answered here in full, in one chapter. Other docs say *why* a rule is so
(`DESIGN-*`), how it is drawn (`SUBSYSTEMS`, `VILLAGE`) or what was measured (`BALANCE-DATA`); they do not repeat it. Lists of foes, quests, prices, trinkets, quirks and finds, written from the game's data: **`docs/RULES-TABLES.md`**.

How to read it: `stress.near` is a setting of `TUNE` (`js/data-tuning.js`); `npm run where -- stress.near` prints its value. `TUNE.stress.max=200` gives the value too, and `check` compares it with the game.
Numbers without a name are written in the function named beside them. **Code** at the end of a chapter names the functions that hold its rules. `check` fails when a setting or one of the rule functions is not explained here, and when
the code of a named function has changed since somebody last compared it with its chapter (`npm run rules`, see the end).
Levels are the ones on screen (Level 1 to 6); the code counts them from 0 (`h.level`).

| Question | Chapter |
|---|---|
| What happens when a week passes, what turns it | 1 The week |
| Gold, crests, busts: every source and every use | 2 Money |
| Building, upgrading, moving, demolishing | 3 Building the village |
| What each house does and costs | 4 The houses |
| Lodge, mine, veterans' camp, a week at home | 5 Worksites |
| Who comes to the village and what they offer | 6 Visitors |
| Recruits, roster, a hero's numbers | 7 Heroes |
| XP, levels, weapon, armour, training | 8 Levels and gear |
| Skills, combos, guard, stun, marks | 9 Skills |
| Quirks, afflictions, virtues, trinkets | 10 Quirks, moods and trinkets |
| Stress, the breaking point, the heart attack | 11 Stress |
| Lantern, light, darkness | 12 Light |
| Food, oil, keys, the pack | 13 Provisions |
| Choosing where to go, the party, Fit words | 14 Setting out |
| Camps, ways, ambushes, regions | 15 The Mountain Road |
| People by the road, the wager | 16 People and the wager |
| Curios, stashes, rest | 17 Finds and rest |
| Places, quests, prisons, seals, rewards | 18 Places and quests |
| Rooms, traps, hunger, the Summit | 19 Inside a place |
| Turns, hits, damage, bleeding, fleeing | 20 Fights |
| How foes choose, big attacks, superiors, strength of foes, bosses | 21 Foes |
| Death's Door, dying | 22 Death |
| Going home, retreat, flare, losing the party, what is counted at the end | 23 Coming home |
| Saving | 24 Saving |

## 1. The week
Time is counted in weeks (`G.week`, from 1). A week passes only when an expedition ends (in any way but an idle trip, chapter 23) or when the village spends **a week at home**, which needs a standing worksite and is never possible two weeks in a row (`homeWeek`). The button **Stay home** is at the Road Gate and on each worksite's page, and asks first.
Nothing in the village happens by the clock.

When the week turns (`passWeek`), in this order: resting heroes are ready again and everyone may use the Tavern again; Tavern, Abbey and Sanitarium have all their places free; the worksites deliver; the builders finish their job; new recruits stand
at the Stagecoach; new trinkets are on sale; whoever visited and got no answer has gone, and somebody new may come.

**It does not lower stress** and heals nobody (heroes come home from an expedition with full HP anyway, except from an idle trip: chapter 23).

**Code:** `passWeek` `homeWeek` `homeWhy`

## 2. Money
Three kinds: **gold**, **crests ◆** and **busts ♟** (crests and busts together are *heirlooms*). What a party finds is carried and is only yours once it comes home (chapter 23).

**A new campaign** starts in week 1 with 490 gold, 4 crests, 2 busts, four heroes (knight, warden, hunter, cantor; stress 0) and an empty village: only the Road Gate stands (`freshGame`).

**Gold comes from**
- arriving at a camp not reached before on this trip: `exterior.campPay` + `exterior.campPayStep` × the camp's number, the same for every party (`campPay`, `campRecordArrival`);
- won fights: 55 to 115. A fight on a road signpost also gives purses of 25 to 60 each (`exterior.threat.bonusLoot` for Weak, normal, Hard; `superior.loot` more when a superior was beaten); ambushes and fights inside places have no purses. All of it × the loot scale of the camp, inside a place × the quest's own scale and tier (chapter 17; `victorySpoils`, `gainLoot`, `lootScale`);
- curios and stashes (chapter 17; on the road × `exterior.findGoldMult`); quest rewards (chapter 18);
- the old messenger, the basket of the Woman with a hook, a won wager (chapter 16); worksites (chapter 5); some visitors.

**Gold goes to** houses and worksites, weapons, armour and training, recruits above Level 1, other recruits for the week (`shuffleCoach`), dismissing a hero, Tavern, Abbey, Sanitarium, provisions, trinkets, heirlooms, pages of the Archive, people by the road, visitors. Fleeing and retreating lose a part of what is carried.

**Crests and busts come from**
- won fights: `expedition.victoryHeirloomChance`, × `locations.heirloomMult` inside places. A roll gives 1 or 2 pieces, crest or bust half and half. A Hard group on the road gives `exterior.paths.hardHeirlooms` sure rolls;
- stashes: on the road `exterior.paths.stashHeirlooms` sure rolls, inside with `expedition.treasureHeirloomChance` (`sureHeirlooms`, `openTreasure`); some curios;
- a new best camp: `exterior.newBestCrests` crest; the long walk: a road trip that ends with Ride home or a Signal Flare gives 1 crest from `exterior.depthBonusHeirloomAt` crossroads up the road, from 8 also 1 bust, one more for every 6 further, at most 2 of each (`exteriorDepthBonus`). What counts is how far up the road the party got, in crossroads of the calm way: the short way brings as much (`extStepsWalked`);
- the first time a quest is won, and some quests again every time (`claimFirstClear`); a won wager, the old messenger, the basket of the Woman with a hook, some visitors; the Supplies house sells them (`shop.heirloomPrice`, `buyHeirloom`).

**Crests and busts go to** house upgrades (which house takes which: chapter 4), and to one visitor (the Monk).

**Prices and pay grow with the road.** Provisions cost × (1 + `supplyScale.perCamp` × best camp), at most × `supplyScale.cap` (`provMult`). Tavern, Abbey, Sanitarium and the gold in visits: × (1 + `reliefScale.perCamp` × best camp), at most × `reliefScale.cap` (`reliefMult`).
Houses, gear, recruits, trinkets and heirlooms keep their price. The quartermaster (chapter 6) halves many of them for a time.

**Code:** `freshGame` `campPay` `campRecordArrival` `gainLoot` `victorySpoils` `sureHeirlooms` `openTreasure` `exteriorDepthBonus` `extStepsWalked` `finishRewards` `claimFirstClear` `provMult` `reliefMult` `buyHeirloom`

## 3. Building the village
- **The builders do one paid job a week**: a new house, the next level of a standing one, or a worksite. It is paid at once and done when the week turns (`villageJobStart`, `villageJobWeek`). Free houses (Stagecoach, Supplies) and houses
  whose *charter* you own stand at once (`villageRaise`).
- A house on its building site does not serve yet; a house being upgraded serves at its old level.
- **Stop the work** (any time before the week turns) gives everything back (`villageJobRefund`).
- **Charter:** a house once built is owned for good. Demolishing it is free, its charter and its upgrades stay, and it can be put up again for nothing (`villageDemolish`, `villageOwned`). An upgrade under way in it is given back first. Only Death takes a charter (chapter 6).
- Moving a house or a worksite is free, and where it stands changes nothing in play. A worksite pulled down is gone without a refund, and its worker comes home (`worksDemolish`).
- Upgrades cost crests, busts or both. Six houses have them: Stagecoach, Tavern, Abbey and Sanitarium 3 (shown as Level 2 to 4), Blacksmith and Guild Hall `shop.gearCap` − 2 (`upMax`). A new house is Level 1. Supplies, Graveyard, Notice Board and Archive have none.
- The builders do no paid work in the week of the Monk's mass; the Master carpenter makes the next job cheaper or finishes it at once (chapter 6).
- **Growth** (Hamlet, Village, Town and the steps between: `growth.stages`, charters and house levels together) changes only how the village looks. It gives nothing and costs nothing. `docs/VILLAGE.md`.

**Code:** `villageJobStart` `villageJobWeek` `villageJobRefund` `villageRaise` `villageOwned` `villageDemolish` `villageBusyWhy` `buyUpgrade` `upMax` `jobPrice` `worksDemolish`

## 4. The houses
Prices of all houses and upgrades: `docs/RULES-TABLES.md`, "Village prices".

- **Road Gate**: always there, cannot be demolished. Every expedition starts here (chapter 14).
- **Stagecoach** (free): recruits. 3 stand there each week, one more per upgrade; the roster holds 10 heroes, two more per upgrade (`rosterCap`). What they are and cost: chapter 7. Upgrades take crests and busts.
- **Supplies** (free): provisions (chapter 13), two kinds of things for gold only: `shop.trinketSlots` trinkets a week that you do not own yet, for `shop.trinketPrice` each (`rollShopStock`, `buyShopTrinket`), and single crests or busts for
  `shop.heirloomPrice`. **Restock** tops the shelves up to the usual pack (`shop.restock`) in order, while the gold lasts (`restockPlan`, `restockProv`). It warns when food or oil fall below `shop.low`. No upgrades.
- **Graveyard**: the fallen, with their epitaphs. While it stands, recruits arrive with 0 stress and without a bad quirk.
- **Notice Board**: advice ("Needs you now"), the visitor, the posted quests. It only shows; quests are posted and can be taken without it.
- **Archive**: reading only, it changes nothing in play. The chronicle of a past week costs `archive.page` + `archive.pageStep` for each week it lies back beyond the last (`pagePrice`); notes on a foe you have met cost `archive.foe`, a big one
  `archive.big`, a boss `archive.boss` (`foePrice`, `bookBuy`). Bought pages stay. Recorded fights and the map of the way belong to a week's page: `docs/SUBSYSTEMS.md` "Recorded fights".
- **Tavern**: −`TUNE.relief.tavern.heal=25` stress; the hero stays ready to march, also when at work. Once a week for each hero, 2 places a week and one more per upgrade. Upgrades: crests.
- **Abbey**: −`TUNE.relief.abbey.heal=100` stress; the hero rests until the week turns, so misses the next trip. 2 places and one more per upgrade. Not for heroes at work. Upgrades: busts.
- **Sanitarium**: 1 bed and one more per upgrade; the hero rests until the week turns. Either cures an affliction (and stress is brought down to `relief.sanitarium.affStressCap` at most; `treatAffliction`) or removes one bad quirk you choose (`treatQuirk`). Upgrades: crests and busts.
- **Blacksmith**: weapon and armour of heroes for gold; each upgrade (crests) raises the limit by 1. **Guild Hall**: the same for skill training (busts). Chapter 8.

**Rules of all relief** (`relief`, `reliefWhy`, `sanPay`): a hero resting in the Abbey or the Sanitarium can use no other house that week. Tavern and Abbey take nobody below 15 stress. Prices grow with the hero's level and fall with the house's upgrades, never below a floor: Tavern `relief.tavern.base` + `relief.tavern.perLevel` for each level above the first
− `relief.tavern.discount` per upgrade, floor `relief.tavern.min`; Abbey the same with `relief.abbey`; Sanitarium `relief.sanitarium` (`aff…` for afflictions, `quirk…` for quirks); all × the road's price growth (chapter 2).
A hero is not taken to rest (Abbey, Sanitarium, work, chasing the thief) if fewer than four could march afterwards; free places in the roster count as heroes while the Stagecoach stands, because volunteers are free (`restLeavesShort`).

**Code:** `relief` `reliefWhy` `reliefCost` `reliefSlots` `sanCost` `sanPay` `treatAffliction` `treatQuirk` `restLeavesShort` `restStart` `rollShopStock` `buyShopTrinket` `restockPlan` `restockProv` `rosterCap` `pagePrice` `foePrice` `bookBuy`

## 5. Worksites
Outside the wall lie `TUNE.works.plots=2` plots for three kinds of worksites, so one is always missing. The builders put them up like a house (chapter 3). One hero works at each; a worksite without a worker brings nothing.

| Worksite | Plan of work | A week brings |
|---|---|---|
| **Hunter’s Lodge** (`works.sites.lodge`) | Supply the road | provisions (`works.goods` by the hero's level; of `works.goodsKinds`), each to the emptiest shelf (`shareGoods`); what finds no room is sold for `works.peltGold` apiece |
| | Trap for pelts | gold |
| **Gold Mine** (`works.sites.mine`) | Work the seam / Dig deep | gold / more gold, twice the stress |
| **Veterans’ Camp** (`works.sites.veterans`) | Drill / Hard drill | XP for the hero / more XP, twice the stress; nobody learns past `works.xpCap` of the XP of your best hero (`trainRoom`) |

- Gold is × `works.yieldMult` and stress × `works.stressMult` by the hero's level: a veteran brings more and suffers less. Quirks and worn trinkets with stress resistance count (at most `stress.maxRes` %), level resistance does not, because the level already has its own multiplier (`weekYield`, `weekStress`). At least 1 stress a week.
- **How long** (`works.weeks`): one week, two, or until called home. **Limit** (`works.stops`: careful, steady, hard): the hero comes home *before* the week that would pass it (`worksSiteWeek`). Also home when nothing is left to learn. Everything can be changed at any time; calling home is free and the hero may march the same week.
- Who may work: not resting, not afflicted, not already at work, under the limit after the first week, for drilling far enough behind your best hero, and four others must stay ready, counted as for rest in chapter 4 (`workWhy`).
- A hero at work cannot march, go to the Abbey or the Sanitarium, or be dismissed; the Tavern is open to them.
- While somebody works at the lodge, parties may carry `works.packBonus` more bandages and antivenom (`packMax`).

**Code:** `worksSiteWeek` `worksBuild` `weekYield` `weekStress` `workWhy` `workWeek` `trainRoom` `shareGoods` `packMax` `workStressRes`

## 6. Visitors
From week `visits.from` somebody may wait in the village with **a choice of two**. They leave when the week turns; no answer costs nothing more, except the Tax collector's (what the Storekeeper took is gone from the moment they come). Gold amounts below are × the road's price growth (`visitGold`), except those of Death and the tax.

**Who comes** (`visitWeek`): first Death or the Quartermaster, if there is a reason, whatever was last week and even before week `visits.from`. Otherwise never two weeks in a row: first somebody with a reason (in the order of the table), else with `visits.chance` the next in turn (`visitTurn`: everybody who can comes once before anybody comes again).
A visit's stress never pushes a hero to the breaking point (`visitStress`: 99 at most).

| In turn | Comes when | One choice | The other |
|---|---|---|---|
| **Master carpenter** (`visits.who.carpenter`) | paid work is left to do | for gold: the running job, or else the next one (you still pay its price), stands at once and the builders are free for another | free: the next job costs `visits.who.carpenter.cut` less |
| **Monk** (`visits.who.monk`) | two heroes have at least that much stress | less stress for all, but the builders start nothing paid this week (not while they are at work) | the same for busts, builders work on |
| **Storekeeper** (`visits.who.thief`) | half of the shelves is at least `visits.who.thief.min` things and a hero can be spared; that half is stolen | a hero goes after the thief: all comes back and some crests, the hero rests until next week | the goods are lost |
| **Family on the run** (`visits.who.family`) | there is a free place in the roster | for food: after some weeks their eldest joins free, one level below your best (never below the level promised when they were fed), with good quirks, no bad one and 0 stress, as soon as there is room (`visitHeir`) | gold |
| **Merchant** (`visits.who.merchant`) | you have 2 crests or 2 busts | swap crests and busts one for one: `visits.who.merchant.max` at once, or two or four fewer | give a trinket nobody wears for one of `visits.who.merchant.wares` you do not have |
| **Dice player** (`visits.who.dice`) | the Tavern stands | bet gold, `visits.who.dice.chance` to win | pay the heroes' debts: less stress for all |
| **Old soldier** (`visits.who.soldier`) | the Blacksmith stands and somebody can train: ready (not resting, not at work) and not yet at the last level (`visitPupils`) | one hero: XP and stress (not if it would break them) | weapons and armour cheaper this week |
| **Widow** (`visits.who.widow`) | a hero fell in the last weeks | pay: less stress for all, and busts | stress for all; the next recruit gets the fallen hero's weapon level (`visitGift`) |

| For a reason | Comes when | One choice | The other |
|---|---|---|---|
| **Death** (`visits.who.death`) | one or two heroes fell last week, at least one of them Level 4 or higher who never came back before | the hero returns with level and gear, but no trinkets, with `visits.who.death.stress` stress and a new bad quirk, and rests a week. The price is named on arrival: gold (`visits.who.death.share` of yours, at least `visits.who.death.gold`; only if you have that much), or the most upgraded house with charter and upgrades (never the Stagecoach), or another hero at most `visits.who.death.under` levels below the dead one (`visitDeathAsk`, `visitDeathPrice`, `visitRaise`) | less stress for all |
| **Quartermaster** (`visits.who.quarter`) | at least `visits.who.quarter.fell` heroes fell last week, with half a step of gear on average or more (weapon, armour and training taken together, `visitLost`) | for some weeks half price on: weapon, armour and training up to the fallen heroes' mean, recruits, Tavern, Abbey, Sanitarium, provisions (`visitCheap`, `visitForge`) | up to `visits.who.quarter.men` heroes of the fallen classes join, as far as there is room, each one level and one step of gear below the fallen; only for fallen of Level 2 or higher, the best first (`visitMen`) |
| **Pilgrims** (`visits.who.pilgrims`) | a boss was beaten for the first time in the last weeks | crests and busts | a feast for gold: much less stress for all |
| **Deserter** (`visits.who.deserter`) | a quest was lost or given up in the last weeks (once for each quest) and somebody who was there still lives here | for gold, one hero who was there: XP and stress as from the old soldier (again not if it would break them) | less stress for all |
| **Hunter** (`visits.who.hunter`) | the last trips were all on the road and brought no new best camp; then not for some weeks | a bet for gold: reach your next new camp in time on a trip where nobody falls, and win a trinket and crests (three times the crests if no trinket is left; `visitHunt`) | free food and bandages, as far as there is room |
| **Tax collector** (`visits.who.tax`) | you have more gold than `visits.who.tax.from` | pay a share, then peace for `visits.who.tax.wait` weeks | refuse, or give no answer: stress for all, and back in `visits.who.tax.soon` weeks at the earliest |

**Code:** `visitWeek` `visitTurn` `visitGold` `visitStress` `visitHeir` `visitGift` `visitForge` `visitCheap` `visitHunt` `visitDead` `visitDeathAsk` `visitDeathPrice` `visitRaise` `visitLost` `visitPupils` `visitMen` `visitFailed` `visitSeal`, tables `VISITORS`

## 7. Heroes
**Twelve classes.** A hero's name is drawn and cannot be changed. Six from the start: knight, warden, witch, alchemist, hunter, cantor. Six are prisoners first (`HERO_QUEST_CLASSES`: reaver, hussite, pilgrim, nun, zealot, harpooner); the Stagecoach brings such a class only after its hero was freed (`classAvailable`, chapter 18). Each class has one job: `docs/DESIGN-SKILLS.md`.

**A hero's numbers** (`heroStats`, `maxHp`, base values `CLASSES` in `js/data-classes.js`), L = level − 1:

| | How it is made |
|---|---|
| Max HP | (class + 4 × L + 3 × armour) × (1 + HP % of quirks, moods, trinkets) |
| Damage | low end class + weapon + L, high end class + 2 × weapon + 2 × L; then + `combat.skillPct` % per training and other bonuses |
| Dodge | class + 2 × armour + bonuses |
| Protection | class + 5 × armour + bonuses: that share of every blow is taken off (0 to 80; in a fight at most `combat.protMax`) |
| Speed, crit, accuracy | class + bonuses |
| Stress resistance | `stress.levelRes` % × L + bonuses, at most `stress.maxRes` |
| Bleed and blight resistance | 20 + bonuses, at most `combat.dotResMax` |
| Healing | + `combat.skillHealPct` % per training + bonuses |

**A new hero** (`newHero`): full HP, no gear, 0 to 15 stress, a good quirk with 60 %, a bad one with 45 %. With a standing Graveyard 0 stress and no bad quirk.

**Recruits** (`refreshCoach`, `arrivalLevel`): each week 3 at the Stagecoach, one more per upgrade; the last seat is always a Level 1. The others: without upgrades Level 2 with 40 % once four expeditions counted as done, else Level 1. With upgrades up to `shop.recruitMaxLevel` (counted from 0),
but at least one level below your best hero (Level 2 is always possible), half of them one level lower. A Level 1 is free, others cost `shop.recruitPerLevel` for each level above it (`recruitCost`). `shuffleCoach` brings other faces for `shop.shuffleStep`, dearer by the same step each time in one week.
Raising the Stagecoach brings the first ones at once; rebuilding it does not bring new ones in the same week.
**You can always march again:** while the Stagecoach stands and fewer than four heroes are ready with no Level 1 waiting, another free one steps off at once, whatever left you short (`seatVolunteer`).

**Roster:** 10 places, two more per Stagecoach upgrade. Dismissing costs `shop.dismissPerLevel` × level (`dismissCost`), not while the hero is at work; worn trinkets stay with you.

**Ready to march** (`heroReady`) is who does not rest and does not work. An afflicted or stressed hero may march. At home every hero has full HP, with one exception: an idle trip (chapter 23) heals nobody, so its wounds stay until the next trip that counts.

**HP rules:** whatever changes the highest HP (armour, level, trinket, quirk, mood) keeps the wounds: the missing HP stay the same (`keepWounds`). Harm outside a fight never kills: it leaves at least 1 HP and does not touch who is at 0 (`hurtHero`).

**Code:** `newHero` `heroStats` `maxHp` `modsOf` `refreshCoach` `arrivalLevel` `seatVolunteer` `recruitCost` `recruit` `shuffleCoach` `shuffleCost` `dismissCost` `dismissYes` `heroReady` `keepWounds` `hurtHero` `classAvailable`

## 8. Levels and gear
**XP comes home with the hero**: it is counted when an expedition ends, the same for every survivor (`expeditionXp`):
- each won fight: `expedition.xpPerWin` × its lesson. The lesson is how hard the fight was for this party by gear and level alone (`fightLesson`, `fitLesson`: (Fit ÷ `locations.fit.xpAt`) to the power `locations.fit.xpExp`, from `locations.fit.xpMin` to `locations.fit.xpMax`). It is measured at the scale the foes of that room have, in a rescue too (`roomScale`, chapter 21). Easy fights teach almost nothing;
- a trip that ends well: `expedition.xpWin`: a quest completed, or Ride home from a camp after at least one crossroads. Not with the flare, not on a retreat (the XP of the fights stays);
- a boss beaten for the first time: `expedition.xpBoss`;
- the sum of the fights is rounded, then these are added.

**Catching up** (`catchUpXp`): `quests.catchUpXp` more, once a trip, for a hero who won a quest below its advised level, or who is at least `quests.catchUpGap` levels below your best hero on a trip that gave any XP. A hero with XP waiting counts at the level already earned.
XP also comes from the Scribe on the road, the Veterans’ Camp, the Old soldier and the Deserter.

**Levels** need `expedition.xpLevels` XP in all, the last is Level 6. **The player raises the level** on the hero page (free, not on an expedition; `levelUpHero`). A level gives HP, damage, stress resistance (chapter 7), opens skills (chapter 9), and makes gear, care and dismissal dearer.

**Weapon, armour, training** (`heroUp`): each step costs `shop.gearPrice` × `shop.gearLevelMult` by the hero's own level, rounded to 5 (`heroUpCost`). So gear is cheaper for a hero of low level. The Blacksmith sells weapon and armour, the Guild Hall training; the house must stand.
Limit: 2 + upgrades of that house, never above `TUNE.shop.gearCap=7` (`heroUpMax`). Gear belongs to the hero and dies with them. The Old soldier and the Quartermaster make it cheaper for a time; the better of the two counts.

**Code:** `expeditionXp` `fightLesson` `fitLesson` `catchUpXp` `learnsFromVets` `levelReady` `earnedLevel` `levelUpHero` `heroUp` `heroUpCost` `heroUpMax`

## 9. Skills
All 72 with their numbers: tables in `docs/DESIGN-SKILLS.md`. Every class has six, opened at the levels of `combat.skillLevels` (counted from 0): three at Level 1, two at Level 3, the master skill at Level 5.

**Carried into a fight** (`heroPlaces`): three, from Level 3 **four and never more**. The class's special and one more are always there; the third and fourth place are chosen on the hero page (`pickSkill`), free and at any time outside an expedition, out of the class's exchangeable skill and the three later ones. A set without a single attack is refused.

**Limits:** each skill works from certain ranks at certain ranks; `cd` = rests so many rounds after use, `uses` = so many times a fight (`skillReady`, `spendSkill`).

**What skills can do** (data key: meaning):

| Key | Meaning |
|---|---|
| `mult` | damage: the hero's own × this |
| `acc` `crit` | added to accuracy and crit chance |
| `vs` | **combo**: more damage to a foe that is marked, stunned (or dazed), bleeding, blighted, or below `combat.lowHp` of its HP (`low`). Several add up |
| `sweep` | hits every rank it reaches |
| `mark` | the target takes × `TUNE.combat.markMult=1.25` damage for `combat.markRounds` rounds from everybody; a marked hero draws foes |
| `stun` | chance minus the target's stun resistance: it loses its next turn, then is **dazed** for `combat.dazedRounds` rounds and cannot be stunned (`stunChance`) |
| `bleedP` `blightP`, foes `bleed` `blight` | damage at the start of each of its turns, for some rounds; heroes' as a share of their own damage. Chance − resistance + `combat.dotBaseChance`. A new one replaces the old |
| `detonate` | all blight left on the target at once, × this |
| `healP`, `stressHeal` | heals a share of the target's own max HP, × the healer's healing bonus (chapter 7); takes stress off |
| `healSelfP` with `healIf` | heals the user a share of their max HP if the target was in that state before the blow |
| `leechAlly` | a share of the damage heals the most wounded hero, the user included |
| `killCalm` | a kill takes stress off every hero |
| `hpCost` | costs the user a share of max HP, never the last one |
| `cure` | ends bleeding and blight |
| `buff` `debuff` `selfBuff` for `rounds` / `selfRounds` | changes numbers for some rounds (two if nothing is said); the same skill again renews, it does not add up |
| `block` `selfBlock` | so many next blows are × `combat.blockMult` |
| `guard` | takes single blows meant for one ally. One ally at a time; not while stunned. Blows at the whole party hit everybody |
| `taunt` | foes in reach must aim single blows here; not while stunned |
| `riposte` `selfRiposte` | strikes back after every blow that hurt, not while stunned; it never misses, is never a crit, and the foe's protection lowers it |
| `ward` | cannot die for some rounds |
| `extra` | an ally acts at once, awake even if stunned, and keeps their own turn; bleeding does not count twice. Not for oneself |
| `refresh` | the target's resting skills are ready again |
| `push` `pull`, foes also `moveSelf` | moves the target back or forward, foes themselves |
| `open` | a foe it really moved stands **open**: the next blow that lands is a sure crit (chapter 21) |
| `healSelf` | a foe heals itself a fixed amount when its blow did damage (`heal`, a fixed healing of others, works too, but no skill has it today) |

How long something lasts:
- bonuses and penalties (`buff`, `debuff`, `selfBuff`): so many of the target's own turns; one who has already acted in this round gets one round more (`fxRounds`);
- mark, dazed, guard, taunt, ward and strike back: one less at the start of every round (`tickRound`), so the round they are given in is the first;
- bleed and blight: one less each time they hurt.

**Code:** `heroPlaces` `pickSkill` `skillReady` `spendSkill` `stunChance` `fxRounds` `addMod` `skillTarget` `skillSupport` `skillStatus` `skillOwn` `skillAfter` `skillBoons` `strikeBack` `blockBlow` `foeState` `comboMult`

## 10. Quirks, moods and trinkets
Every one with its effect: `docs/RULES-TABLES.md`. All of them work by the same list of bonuses (`modsOf`): `acc` accuracy, `crit`, `dmg` damage %, `spd` speed, `dodge`, `prot` protection, `stressRes`, `bleedRes`, `blightRes` resistances, `hpPct` max HP %, `healPct` healing %.

**Quirks** are lasting, good or bad, at most `expedition.quirkCap` of each side, never the same twice (`addQuirk`). They come: with a new hero; on coming home with `expedition.returnQuirkChance` for each survivor (good with `expedition.returnPosQuirkChance`; `finishHeroRows`); from some curios (half good, half bad; a fever always gives Frail); from Death (the only one that ignores the limit).
A good one never leaves. A bad one leaves only in the Sanitarium.

**Moods** come from breaking under stress (chapter 11). A **virtue** makes stronger and ends with the expedition. An **affliction** makes weaker and in a fight the hero may lose a turn to it (`refuse` in its data; an Abusive one then puts `stress.abusiveRefuse` stress on the others). A Paranoid hero healed by somebody else takes 4 stress.
An affliction ends: in the Sanitarium; by breaking again on a later trip and rising with a virtue; or on the way home with `expedition.returnAfflictShakeChance` if the hero is below the breaking point.

**Trinkets**: a hero wears two; putting on and off is free on the hero page (`equipTrinket`). There is one of each: what you own is never found or offered in the shop again. Nothing can be sold, no trinket, provision or heirloom; a trinket can only be swapped with the Merchant (chapter 6). They come from won fights (`expedition.victoryTrinketChance`), stashes (`expedition.treasureTrinketChance`), some curios, the Supplies house, some people and visitors, and one
from each boss's first defeat (those three come from nowhere else; `commonTrinkets`). A party carries at most `expedition.trinketCarryCap` found ones; above that, or when nothing new is left, it is gold instead (`gainLoot`). **A fallen hero's trinkets are not lost**: they are free again in the village. Found ones are lost with a lost party.

**Code:** `addQuirk` `modsOf` `equipTrinket` `commonTrinkets` `finishHeroRows` `curioFever` `checkResolve`

## 11. Stress
A second health bar from 0 to `TUNE.stress.max=200`. **It never falls by itself**, not after a week at home and not on a new trip. That is what makes heroes take turns.

**What a hero really takes** (`stressFelt`): the amount × `TUNE.stress.roadMult=1.3` × (1 − stress resistance), rounded. This is so for everything on an expedition; the numbers below are before it, the numbers on screen include `stress.roadMult` (`stressRoad`). Work and visitors do not use it. Relief is never changed.

**Up, in a fight** (`applyStress`)
- skills of foes, × `stress.enemyMult` (`skillStress`); the dread attack (`omen.dread`) and being dragged (`omen.dragStress`), × the same;
- a critical hit by a foe: `combat.critHeroStress`, everybody else `combat.critPartyStress`;
- each round below Bright: `torch.roundStressLow` in Dim light, `torch.roundStressDim` in Flickering, `torch.roundStressDark` in Pitch Black (the setting names are one band off the words on screen);
- reaching Death's Door: `stress.ddEntry`; a hero's death: `stress.heroDeathParty` for all others;
- fleeing: `combat.fleeStressOk`, a failed try `combat.fleeStressFail`;
- an Abusive comrade breaking (`stress.abusiveBark`) or refusing to act (`stress.abusiveRefuse`); a Paranoid hero being healed.

**Up, outside a fight** (`addStress`)
- each crossroads or room walked below Bright: `torch.walkStress`;
- a trap 6, a blocked way dug by hand `expedition.blocked.stress` each, hunger without food 8 each, curios: trap or injury 8, a fright 12 to 20, fever 10;
- some offers of people (chapter 16), the blizzard on the Summit (`summit.stormStress`), Retreat (`expedition.retreatStress`);
- in the village: worksites and some visitors.

**At `TUNE.stress.resolve=100` the hero breaks**, once per expedition (`checkResolve`): with `stress.virtueChance` a virtue, and stress falls to `stress.virtueReset`; else an affliction, stress stays. In a fight an Abusive one puts `stress.abusiveBark` on the others at once.
In a fight it happens at the end of the turn; outside at the next stop, and resting before does not undo it (`settleBreaks`). Whoever sets out above it breaks at the first stress taken. Whoever crossed it on the way home (by Retreat) breaks at the first stop of the next trip, unless the village brought them below it.

**At the maximum the heart gives out** (`heartAttack`): 0 HP, so Death's Door (chapter 22), and stress falls to `stress.heartDrop`; it can happen again.

**Down, on the way:** calming skills; Pass (`combat.passStressHeal`); a hero's crit on a foe, for the whole party (`combat.critKillStressHeal`, whatever the name says); a kill with some skills; a won fight (`expedition.victoryStressHeal`), more when a superior was beaten (`superior.calm`, chapter 21); a camp fire (`exterior.restCalm`), a rest room or lean-to (`expedition.restStressHeal`); a Quiet Track (`exterior.quietCalm`);
a meal you choose to eat 5 (a ration taken by hunger calms nobody); some curios 18; the Hurdy-gurdy man. All small on purpose: a trip must not rest a hero better than the village.

**Down, in the village:** Tavern, Abbey, Sanitarium (chapter 4), some visitors.

**On screen:** "Strained" from `stress.strained`, "Near breaking" from `stress.near`.

**Code:** `stressFelt` `stressRoad` `addStress` `applyStress` `skillStress` `checkResolve` `settleBreaks` `heartAttack` `passTurn` `skillImpact` `nextRound`

## 12. Light
The lantern holds 0 to 100; every expedition begins with 100. **Light is knowledge** (owner, 2026-12): it decides what you see ahead and how much stress the way costs. It changes no damage, accuracy, crit or loot. Whom you do not see coming finds you unready: an ambush below Bright mixes up your ranks (chapter 15). It also decides how often something befalls you on the way, between two crossroads (chapter 15) and to a new room of a place (chapter 19).

| Band | From | On the road you see | Inside a place, doors show | Scouting | A big attack's shadow | Stress a step | Stress a fight round |
|---|---|---|---|---|---|---|---|
| **Radiant** | `TUNE.torch.radiant=75` | `exterior.paths.sight` stops ahead (4) | what is behind every door | full | tells whom it means | – | – |
| **Bright** | `TUNE.torch.bright=50` | 2 stops ahead | scouted rooms | full | tells whom | – | – |
| **Dim** | `TUNE.torch.dim=25` | the next signposts, without how hard the foes are for you and what they pay | scouted rooms | three quarters | tells whom | `torch.walkStress` (2) | `TUNE.torch.roundStressLow=1` |
| **Flickering** | above 0 | only the kind: foes, something glints, somebody, a track | only the kind of scouted rooms | half | something is coming, not at whom | (5) | `TUNE.torch.roundStressDim=2` |
| **Pitch Black** | 0 | nothing | only rooms you were in | none | no warning | (10) | `TUNE.torch.roundStressDark=4` |

- Stress is before `stress.roadMult` and resistance; `torch.walkStress` and `exterior.paths.sight` are lists from Pitch Black up.
- **What was seen once stays known** (`roadLook`, `boardLight`): on the map and on the signposts, whatever the light does later, but at most as Dim light shows it: the kind and how strong the foes are, not the Fit word or the pay; what was seen only in Flickering light stays a kind. Inside a place a scouted room is read by the light of the moment. Camps and places always read. On the Summit the cross and a scouted boss show in any light (`doorSight`).
- **Pitch Black out of doors** (road and Summit): a will-o'-the-wisp leads the party another way with `torch.strayChance`, never to a camp, a boss, the cross or back (`strayTarget`).
- Where foes' intents are shown (rooms of bosses and captors, the White Alpha everywhere: `plainIntent`) the light hides them too: from Dim up it is told, in Flickering light only at whom, in the dark nothing (`intentVeil`).

**It burns down:**
- each crossroads: `exterior.torchStep` (`extStepTorch`), with the old messenger along `people.messenger.light` more; each room inside a place, also going back: `torch.walkStep` (`corridorEvent`);
- fleeing: `exterior.fleeTorch`; a blocked way dug by hand: `expedition.blocked.light`; every step of the race with the storm, more each time (`summit.stormDrain`); the Perkmistr puts the lamps out at half his HP (light falls to 24); the Stray soldier takes `people.soldier.light` when you have neither the food nor the oil they ask for.
- A fight itself burns nothing.

**It is filled:**
- **Lantern Oil**: `TUNE.torch.oilGain=25`, anywhere and at any time, also in a fight (once a turn, free; `pourOil`; on the road too: `torch.oilOnRoad`);
- **a camp fire**: `exterior.restTorchGain`, or up to `exterior.restTorchFloor` if that is more, so a nearly dead lantern comes back to Dim and no further (`restLightAfter`); **a rest room** in a place: `expedition.restTorchGain`; **a weather cross** you light on the Summit: `summit.beaconLight` (chapter 19); a lean-to nothing.

**In practice:** about five crossroads take a full lantern to Dim, and the calm way to the next camp is `exterior.campGap` long. One oil a stretch keeps only the first stretch Bright; over a whole trip it takes two a stretch, with a rest at every camp (calculated over five stretches, 2026-12-31: with one oil the third stretch is below Bright at 83 % of its crossroads, with two at 2 %).

**On screen:** the lantern beside the map is the gauge. The Light panel (key L) has a meter whose dark end is what the next step burns, burns oil (in a fight the belt's oil: once a turn, on your turn), and shows the light now beside another level: first the next darker one and after how many crossroads, rooms or clearings it comes (`lightWhen`, with the old messenger's and the storm's share), by its arrows any other, a brighter one with how much oil it takes. Each row is one thing light decides, in whole sentences (`lightRows`); how often something befalls a walk is one number (`walkOdds`): on the road a find, an ambush, a snow slide and a trap, in a place a trap and a blocked way. At its foot are the light alerts (setting `lightAlerts`: a word when the light falls to a lower band).

**Code:** `torchBand` `torchEffects` `extStepTorch` `corridorEvent` `pourOil` `restLightGain` `restLightAfter` `signVeil` `darkKind` `doorSight` `darkScout` `intentVeil` `strayTarget` `roadLook` `boardLight` `walkOdds` `lightWhen` `lightRows` `bossTurn`

## 13. Provisions
Bought in the Supplies house, kept in its store (at most `shop.storeMult` packs of each; `storeCap`), packed at the Road Gate. Prices and limits: `docs/RULES-TABLES.md`.

**The pack is shared:** it holds `TUNE.shop.packSpace=16` things in all, whatever they are, and of each at most its own limit (`packSpace`, `packMax`, `packRoom`). A worker at the Hunter’s Lodge adds `works.spaceBonus` spaces and raises the limits of bandages and antivenom by `works.packBonus`. People on the road sell only what still has a space.
**The suggested pack** (`suggestedProv`, `shop.packs`) depends on the expedition: one for the road (`shop.packs.road`), one for quests and bosses (`shop.packs.quest`), one with more oil for quests of `shop.longRooms` rooms or more (`shop.packs.long`). What the store lacks is left out, and the space it leaves is filled with what else is there, in the order `shop.packFill` (`suggestedPack`).

| | What it does | Where |
|---|---|---|
| **Rations** | a meal: every hero 3 to 6 HP and −5 stress (`eatFood`) | inside places at any time but in a fight; on the road only at a camp. Hunger (chapter 19), one curio and some people take them too |
| **Lantern Oil** | `torch.oilGain` light | anywhere, also in a fight; some curios and people take it |
| **Bandages** | ends bleeding, heals `TUNE.combat.cureHeal=0.1` of the hero's max HP (`cureHeal`; nobody’s healing bonus counts); also only to heal | in a fight, for the acting hero (`combatProv`); one curio and the Wounded traveller take one too |
| **Antivenom** | ends blight, heals as much as a bandage; only to heal when no bandage is left | the same |
| **Skeleton Key** | opens locked curios safely | curios |
| **Shovel** | digs out buried ones; clears a blocked way (chapter 19) | curios, a blocked way |
| **Signal Flare** | calls the carriage: home with everything carried | only on the road, at a quiet crossroads past the village edge (chapter 23); it cannot be packed for a place |

One thing a turn may be used in a fight, and it does not take the turn. What is left goes back to the store at the end; above the store's limit it is lost (`returnPack`). A lost party loses the pack.

**Code:** `eatFood` `combatProv` `combatProvs` `cureHeal` `storeCap` `returnPack` `packCap` `packSpace` `packMax` `packRoom` `fitProv` `suggestedPack` `provPrice` `buyProv`

## 14. Setting out
At the **Road Gate** you choose where, whom and what (`startExpedition`):
- **Where:** the Mountain Road from the village edge or any camp ever reached (the best one is offered first; `startCampChoice`), or a posted quest of a discovered place. A camp's sign is a door too: from the road straight into the place (`enterGate`): the road trip ends first as if you rode home (chapter 23: spoils banked, XP, the week passes, unless the trip was idle), then the same party goes in with what is left in the pack (the flare goes home) and a full lantern. It must be four.
- **Whom:** exactly four ready heroes. Rank 1 is the front. Ready parties (`partyPresets`): **Last** (the party of the last trip), **Strongest** (levels and gear), **Rested** (the same, but stress weighs heavily: every 25 as much as 2.5 levels). Both first look for somebody for every rank, then for a healer who is not more than about two levels weaker (`bestFour`); **Best ranks** puts the four where most of their skills work (`bestPartyOrder`). The line-up is remembered.
- **What:** the pack opens as **Suggested** for this expedition (chapter 13) and follows when you choose another one, unless you have packed for yourself (`chooseMission`); **None** leaves all at home. Setting out without provisions is allowed.
- **The recommended start** (`advisedStart`): the furthest camp whose first fights have a Fit ratio of at most `TUNE.locations.fit.advised=0.6`, else the village edge. It is one tap away in the picker; where you start beyond it, a line says what to expect (`startWarnHTML`). It is far inside Comfortable on purpose: the word is about one fight, a trip is many.

**Fit** says in one word how hard something is for *this* party (`fitAgainst`, `partyFit`, `roadFitAt`, `fitNow`): **Comfortable** below, **Fair** up to, **Hard** up to the limits in `locations.fit.bands`, **Brutal** above. It is
(foes' HP × damage) to the power `locations.fit.exp`, divided by what the party can take: `locations.fit.base` + `locations.fit.perGear` × mean of weapon and armour + `locations.fit.perLevel` × levels above the first. Then harder:
- for a party without anybody who can stand in front (`locations.fit.noFront`) and for skills that do not work from their ranks (`locations.fit.asleep`, free up to `locations.fit.asleepFree`; `lineupOdds`);
- for a longer quest, by the square root of its rooms ÷ `locations.fit.questRooms`; for a set piece by its foes' own weight against `locations.fit.setRef` and `locations.fit.setExp` (`setPieceWeight`); on the road by the board's swords (`locations.fit.road`) and the usual number of foes;
- on the road signposts also for lost HP (`locations.fit.wornHp`), stress (`locations.fit.wornStress`) and missing heroes (`locations.fit.wornSize`).

It does not know training, trinkets, quirks, the classes or the two additions to the foes' strength in chapter 21, and nothing depends on it but the words, the Stray soldier's help and XP (by gear and level only). The Road Gate recommends a start by it (above). A quest's card also tells the advised level and warns when the party's mean level is below it (`levelWarnText`).

**Code:** `startExpedition` `startCampChoice` `enterGate` `goThroughGate` `partyPresets` `bestFour` `bestPartyOrder` `suggestedProv` `fitAgainst` `fitNow` `partyFit` `roadFitAt` `lineupOdds` `setPieceWeight` `advisedStart` `startWarnHTML` `chooseMission` `levelWarnText`

## 15. The Mountain Road
**One endless road, forward only.** Its measure is camps, not crossroads: Camp n is how hard and how rich the road is there.

**A stretch** lies between two camps and is laid out at once (`layStretch`): `exterior.campGap` crossroads long (rolled for each stretch), so 4 to 6 stops and the camp. It has one of four layouts (`LAYOUTS`; how often: `exterior.paths.layouts`), never the same twice in a row on one trip (`layoutFor`):

| Layout | The long way | Shorter ways |
|---|---|---|
| **two** | no fight | one fight (`exterior.paths.threat`, seldom Weak; where: `FOES_AT`). **Crossings** lead from one way to the other (each possible one with `exterior.paths.cross`, at least one; `crossWays`) |
| **late** | no fight | the same one fight, but all walk the first two stops together (one, where the long way has only 4) |
| **three** | no fight | a smaller group (`exterior.paths.small`) with one stop behind it, or ⚔⚔⚔ and straight to the camp |
| **both**, only from the stretch behind Camp `exterior.paths.bothFrom` on | a smaller group (`exterior.paths.small`) | ⚔⚔⚔ |

- The long way is otherwise finds and quiet tracks, mostly in turn (`exterior.paths.alternate`). No way has more than one fight on a signpost.
- The game never names a layout; the map and the signposts show it.
- **Turnings**: none, one or two (`exterior.paths.turnings`), at most one on each way (on the short way behind the foes, before the camp; on the middle one of three none): one crossroads more, for a stash or a lean-to (`exterior.paths.leanTo`), then back on the same way (`addTurnings`).

**Boards** say what stands there: ⚔ to ⚔⚔⚔ foes, a find, a person, a quiet track, a camp. How much is readable depends on light (chapter 12): from Bright up the Fit word for *your* party as it is now and the gold stand beside the swords, in Dim light only Weak foes, Foes or Hard foes. Swords are the size of the group: foes more or fewer (`exterior.threat.foesAdj`), their HP (`exterior.threat.hp`; `threatHpMul`), extra purses (`exterior.threat.bonusLoot`),
and for ⚔⚔⚔ `exterior.paths.hardHeirlooms` sure rolls for heirlooms (1 or 2 pieces each).

**On the way** between two crossroads at most one thing befalls the party, rolled once a walk in the light that walk leaves (`roadEvent`). The darker, the more often; the chances are the lists `exterior.events`, from Pitch Black up:
- a roadside **find** (`curio`), one of the 13 curios;
- an **ambush**: a normal group (⚔⚔) without extra purses. At most one a stretch (after fleeing it another may come, `forgetAmbush`), never next to a signpost fight, into a turning or a camp. Below Bright nobody sees it coming: the heroes start that fight in a random order, never their own (`ranksMixed`; the chance by light is the list `exterior.ambushMix`);
- a **snow slide** across the road (`blocked`; a blocked way, chapter 19);
- a **trap** (`springTrap`), only below Bright and never next to a signpost fight: stakes under the snow. It is the same trap as in places: every hero loses `expedition.trapHp` of max HP. It never kills, costs no stress and does not stop the party; a warning stands over them a breath before.

What may not happen on a walk leaves it quiet: nothing else comes instead.

**A camp** (`campRecordArrival`), each time it is reached beyond the one you set out from: gold `exterior.campPay` + `exterior.campPayStep` × camp (`campPay`), saved in the purse of the trip; the record (`G.path.best`) gives `exterior.newBestCrests` crests more; an open wager and the old messenger are settled; a place at this camp is discovered.
At a camp: rest once (chapter 17; not at the one you started from), eat, march on, go into a place, or **Ride home** by carriage with everything. The road's only free way home.

**One trip is at most** `exterior.runCamps` camps long: at the last one the road is closed for this trip and the carriage waits (`runLastCamp`). Next time you may start there: any camp ever reached is a start.
The stretch you set out into is kept until a trip that counts has walked it, so turning back does not roll a new one (`departureMap`; an idle trip hands it back).

**Strength of the road** at camp c (`extScaleAt`), e = c up to `exterior.scale.knee`, above it each camp counts `exterior.scale.kneeRate`:
foes' HP × (`exterior.scale.hpBase` + `exterior.scale.hpPerCamp` × e), damage × (`exterior.scale.dmgBase` + `exterior.scale.dmgPerCamp` × e), gold × (1 + `exterior.scale.lootPerCamp` × e). The level is the camp behind you. Two more things on top: chapter 21.

**Who lives there** (`extComposition`): size and pool by camp from `exterior.comp`, never fewer than `exterior.foeMin` or more than `exterior.foeMax`. From Camp 3 on `exterior.regionShare` of them come from the region (`exterior.regions`): woods 3, bog 6, quarries 9, graves 12, wolf ridge 15, dead water 17, giants' steps 19, haunted pass 21, the heights 23.
A heavy group (a revenant, about one time in three a knight, and two others) comes with the chance in the row, × the region's `heavy`, never on a ⚔ board. Nothing announces a region; the country by the road is another in each (looks only).

**Code:** `layStretch` `layoutFor` `LAYOUTS` `crossWays` `addTurnings` `roadEvent` `ranksMixed` `springTrap` `forgetAmbush` `campRecordArrival` `campPay` `runLastCamp` `departureMap` `extScaleAt` `extComposition` `threatHpMul` `moveExteriorTo` `discoverAtCamp`

## 16. People and the wager
**People** stand on the road from Camp 1 on (`people.from`), at most one a stretch with `people.chance`: on the long way, at a turning, or on the short way before or behind the foes (weights `people.where`; `placePerson`). Nobody is met twice on one trip. Walking on costs nothing. Prices, and what the old messenger pays, grow with the road's gold and are rounded to 5 (`peoplePrice`).
The second column is always offered; the third only when you can pay nothing of the second.

| Who | You give → you get | If you cannot |
|---|---|---|
| **Gambler** | a wager, see below | |
| **Charcoal burner** | `people.charcoal.gold` gold, or `people.charcoal.food` ration → `people.charcoal.oil` oil, only while the pack has room (`packMax`, `packSpace`) | |
| **Wounded traveller** | `people.wounded.bandage` bandage, or `people.wounded.stress` stress for every hero → the map of the way to the next two camps | |
| **Old messenger** | `people.messenger.light` more light per crossroads → `people.messenger.gold` gold and a crest at the next camp (`escortArrive`) | |
| **Smuggler** (only with `people.smuggler.legs` crossroads or more to go) | `people.smuggler.gold` gold → a path straight to the next camp, one crossroads (`openPath`) | `people.smuggler.stress` stress for every hero |
| **Scribe** | `people.scribe.food` ration, and a fight won on this trip → `people.scribe.xp` XP for every hero at home | `people.scribe.stress` stress for every hero |
| **Hurdy-gurdy man** | the risk of an ambush ahead (`people.hurdy.ambush`; `lureAmbush`), or `people.hurdy.gold` gold for playing softly → every hero −`people.hurdy.stress` stress | |
| **Woman with a hook** | `people.ferry.gold` gold → her basket: heirloom, trinket, gold or old boots (`people.ferry.odds`; `openBasket`) | the healthiest hero loses `people.ferry.hurt` of max HP |
| **Barber-surgeon** | `people.surgeon.gold` gold → the worst wounded hero (below `people.surgeon.under` HP) fully healed, +`people.surgeon.stress` stress. Also, while the pack has room (`packMax`, so more with a worker at the lodge): a bandage for `people.surgeon.bandage` gold | half the wounds healed (`people.surgeon.practice`), +`people.surgeon.practiceStress` stress |
| **Stray soldier** (only with foes ahead) | `people.soldier.food` rations → he goes ahead: the next fight on a signpost is one Fit step easier (`people.soldier.ease`; `foesEase`) | `people.soldier.oil` oil, or without oil `people.soldier.light` light, if the lantern has that much |

**The wager** (gambler, from Camp `wager.from`, never on the first stretch of a trip, only with foes still ahead; he is likelier than the others: `wager.weight`). Stake: what the last camp paid × `wager.share`; it leaves the purse at once. A win pays **twice the stake and a crest or a bust**. One of three (`wagerRoll`):
- **quick**: win the next fight, an ambush too, within `wager.rounds` rounds, one more for each `wager.campsPerRound` camps;
- **hard**: win a ⚔⚔⚔ fight before the camp, within `wager.hardMore` rounds more; one such board is then certain (`wagerHardBoard`);
- **whole**: win a fight and reach the camp with nobody lost and everybody at `wager.hp` % HP or more, counted before resting.

It is lost by fleeing from any fight, as soon as its rounds run out, at the next camp (unless **whole** is won there) and at the end of the trip.

**Code:** `PEOPLE` `placePerson` `personMoveIn` `peoplePrice` `openPath` `escortArrive` `lureAmbush` `openBasket` `surgeonOpts` `surgeonSale` `soldierAlt` `foesEase` `wagerRoll` `takeWager` `wagerSettle` `wagerWin` `wagerArrive` `wagerFail` `wagerLeave` `wagerHardBoard`

## 17. Finds and rest
**A curio** (`resolveCurio`) is touched by one living hero, drawn at random (`errandOut`; the player cannot choose), bare-handed or with the one item that suits it (key, shovel, oil ...), which is used up and changes the odds, mostly to certain gain. Passing by costs nothing, also after walking up to it; each works once. Which can hold what: `docs/RULES-TABLES.md`. What may happen:

| Outcome | |
|---|---|
| `loot` `lootSmall` | gold: 55 to 115, small 25 to 60 (scaled, below) |
| `heirloom` | 1 or 2 crests, or 1 or 2 busts |
| `trinket` | a new one, or gold (chapter 10) |
| `trap` `hurt` | that hero loses 4 to 9 HP, 8 stress |
| `stress` | that hero 12 to 20 stress |
| `disease` | 10 stress and the flaw Frail |
| `quirk` | a quirk, good or bad evenly |
| `heal` | every hero 2 to 5 HP |
| `stressHeal` | that hero −18 stress |
| `beacon` | the weather cross burns (Summit, chapter 19) |

**A stash** (`openTreasure`; strongroom, ore vault): always gold, a trinket with `expedition.treasureTrinketChance`, heirlooms: on the road `exterior.paths.stashHeirlooms` sure rolls (1 or 2 pieces each), in places one roll with `expedition.treasureHeirloomChance`.
On a **gather** quest every curio and stash also gives a relic, whatever else happens.

**Gold is scaled** (`gainLoot`, `lootScale`): on the road by the camp; finds there pay only `exterior.findGoldMult` of it, because fights are to pay. In places by the road's gold growth from the estate's camp to the quest's own (`missionScale`; in a boss quest only `locations.bossShare` of that growth) × `locations.roomLoot`, big purses also by the quest's tier (`locations.tierLoot`).

**Rest** (`restRoom`), once in each spot:

| | HP | Stress | Light |
|---|---|---|---|
| **Camp fire** | `expedition.restHp`, then `exterior.restHeal` of what is still missing | −`exterior.restCalm` | chapter 12 |
| **Lean-to** (road turning) | `expedition.restHp`, then `exterior.paths.leanToHeal` of the missing | −`expedition.restStressHeal` | none |
| **Rest room** (places) | `expedition.restHp` | −`expedition.restStressHeal` | `expedition.restTorchGain` |
| **Quiet Track** (road) | none | −`exterior.quietCalm`, the first time (`quietTrackCalm`) | none |

Resting also lifts a hero from 0 HP.

**Code:** `errandOut` `resolveCurio` `curioFever` `gainLoot` `lootScale` `locLootTier` `sureHeirlooms` `gainRelic` `openTreasure` `restRoom` `restAtCamp` `quietTrackCalm`

## 18. Places and quests
Every place with its camp and every quest with its foes' camp, pay and advised level: `docs/RULES-TABLES.md`, "Places and quests". Three great places, the Hollow Estate (`exterior.estateCamp`), the Drowned Mine (`exterior.mineCamp`) and the Summit (`exterior.summitCamp`), and three prisons (`exterior.tollCamp`, `exterior.bridewellCamp`, `exterior.keepCamp`).

**Discovery:** standing at a place's camp, by arriving or by setting out there, discovers it for good (`discoverAtCamp`). Its quests are then posted on the Notice Board and can be chosen at the Road Gate. A quest is entered from the village or through the sign at its camp.

**When quests appear** (`questExpeditionDone`):
- at once: `quests.initial` of a great place, the one of a prison;
- then one after every `quests.perReveal` expeditions counted as done (a quest completed, or the road and home by carriage or flare after at least one crossroads; a trip that discovered a place does not count, and the count starts again from nothing when a new place posts its first quests), an earlier place's first. A retreat or a lost party does not count;
- **the boss** when all other quests of the place are posted and `quests.bossEstateDone` of its quests were completed (`maybeOpenBoss`). A posted quest stays and can be repeated.

**How hard** (`missionScale`, `locationCampFor`): foes are as strong as on the road at camp: the higher of the place's own camp and your best camp × `TUNE.locations.share=0` (so a place never grows with you), + `locations.offset` of the quest (rescues: chapter 21; foes asleep: chapter 19). **Pay** (`missionReward`): the quest's gold × the road's gold growth from the estate's camp on; a boss gets `locations.bossShare` of that growth.

**Rewards**
- Completing pays the gold each time.
- **The first time** also heirlooms (`quests.firstClear`, or the place's own `firstClear`; `claimFirstClear`), a boss gives its own trinket and XP (chapter 8), a rescue the hero. Big quests give one heirloom again on each repeat (`quests.repeatClear`).

**Kinds of quest** (`objective`): `explore` so many rooms, the entrance already counted (a room with foes counts once they are beaten, or passed while they sleep, chapter 19; `race` counts the same way); `gather` relics from curios, stashes and with `expedition.victoryRelicChance` from fights; `boss` and `captive` beat the group in the last room; `ascent` `kindle` `hunt` `race` on the Summit (chapter 19); `endless` is the road.
When the goal is reached you may **Return in triumph** or go on for more spoils; beating a boss or captors ends the trip at once, won.

**Rescues** (`assignCaptives`, `freedHero`): six quests, one in every place. Each holds one of the six classes not yet free, drawn when it is posted. Winning brings that hero, Level 2, without stress, even above the roster's limit, and lets the Stagecoach bring the class (chapter 7). It can be won once; an emptied prison closes (`prisonEmpty`).

**Seals** (`sealsHeld`): the first defeat of each of the three bosses (Steward, Perkmistr, Krakonoš). They are meant to open the final boss at the end of the road, **which is not built**: the game has no ending yet, `G.campaignWon` is never set.

**Code:** `discoverAtCamp` `questExpeditionDone` `revealInitialQuests` `maybeOpenBoss` `missionScale` `locationCampFor` `missionReward` `claimFirstClear` `firstClearOf` `repeatClearOf` `assignCaptives` `freedHero` `prisonEmpty` `sealsHeld` `checkObjective` `levelWarnText`

## 19. Inside a place
**The map** (`genMap`) is drawn anew each time: as many rooms as the quest says, at most `expedition.maxDoors` ways on from each besides the way back, one less where a curio, stash, bed or boss stands. `expedition.foeRooms` of the rooms, the boss's or captors' room not counted, have foes (`expedition.asleep.rooms` where they are asleep) (at least one; in the hunt for the White Alpha one more than the packs it leads). Few and hard: they have `expedition.foeHp` times the HP (`threatHpMul`; not in the room of a boss or captors); then come two curios, then one stash, then **one rest room if a room is still left**; any others are empty. The boss or the captors sit in the farthest room.
**So every quest has a rest room** but the prisons: with 5 rooms they have one fight, two curios and the captors, no stash and no rest; The Cold Keep with 7 has two groups of sleeping guards, two curios, a stash and the captors. In the Summit's quest of the weather crosses (`kindle`) these take the place of curios and empty rooms.
You may walk back; cleared rooms stay cleared, and nothing comes back to life.

**Each walk to a room**, new or old (`corridorEvent`): light burns, the dark brings stress (chapter 12). What else it brings, one thing at most, is rolled as the party sets off (`placeEvent`). On the way to a new room:
- a **trap** or a **blocked way** (see below), the more often the darker the light they set off in: the lists `expedition.events`, from Pitch Black up. The trap is that of the road (`springTrap`, chapter 15), only in any light: every hero is hurt;
- **hunger** (`expedition.hunger`): a ration is eaten, which heals nothing; without one every hero loses 3 HP and takes 8 stress;
- **scouting** (`expedition.scout`): the rooms next to it are seen.

On the way to a room you have been in only hunger can come (`expedition.hungerBack`).

**A blocked way** (`clearBlock`, `blockPay`): a snow slide on the road and up the Summit, rubble everywhere else; by the light (on the road chapter 15; about two on a calm trip of five camps, one on the short ways). In a room it comes down in front of the door just chosen, before anybody has moved (`blockFalls`): a moment of dust and grit, then stone by stone from above; on the road it lies between two crossroads (`startRoadBlock`), up the Summit on the trail between two clearings (`summitToBlock`): the party sets off, comes upon it. The party stops. There is no other door and no way round until it is cleared; only Retreat and the Flare are left. The player chooses:
- **Use a shovel**: one is used up, nothing else is lost. A tap on the heap does the same; without a shovel a tap does nothing, so nobody pays by mistake.
- **Dig by hand**: every hero loses `expedition.blocked.hp` of max HP (it never kills) and takes `expedition.blocked.stress` stress, and the lantern loses `expedition.blocked.light` light (a dead one has none to lose). The card says the price first.

With a shovel one living hero, drawn at random, walks up and clears it in four strokes; by hand the whole party steps up and digs in turn, eight strokes (`expedition.blocked.dig` ms each, after a fall of `expedition.blocked.fall` ms), then the party walks on by itself. The way stays clear. A saved game comes back to the choice.

Entering a new room also scouts each neighbour with `expedition.roomScoutChance`; both less in the dark (`darkScout`). There are no wandering foes: fights stand in rooms.

**Foes asleep** (`Mission.asleep`, js/expedition-asleep.js): the staff of The Servants' Wing and the watch of The Cold Keep. Such a quest has more rooms of foes than others (`expedition.asleep.rooms`); in the Servants' Wing they are also stronger in HP and damage (`expedition.asleep.strong`, by quest; `missionScale`, so the Fit word knows it). The captors in the last cell never sleep. The others sleep on their feet. The party steps in, sees who they are and must choose; no door is free until then, only Retreat is left:
- **Strike first** (`strikeAsleep`): a fight with the usual spoils; they start it at `expedition.asleep.strike` of their HP.
- **Sneak past** (`sneakAsleep`): no fight, no spoils and no XP. By the light of that moment they wake with the chance in `expedition.asleep.wake`, a list from Pitch Black up (`wakeChance`): then it is an ordinary fight at full HP. If not, the room counts as explored, and they sleep on for the rest of the trip.

Foes that were struck, woken or fled from never fall asleep again. A saved game comes back to the same foes and the same choice; a choice once made is saved before its outcome is seen.

**The Summit** (js/expedition-summit.js) is out of doors: clearings and signposts instead of rooms and doors, wisps in Pitch Black. Its quests:
- `ascent`: reach the summit cross, which is known from the start;
- `kindle`: light weather crosses (one more stands there than needed): the lantern gives the fire and loses nothing; the blaze gives it `summit.beaconLight` light (`lightBeacon`). Only when the lantern is out it takes one oil (`curioTool`);
- `hunt`: beat the White Alpha as often as asked; it leads the foes of the marked rooms and runs off each time but the last (`alphaEscapes`, `huntWin`; `summit.huntSpare` marked rooms more than needed);
- `race`: explore before the storm: step n costs n × `summit.stormDrain` light more; from step `summit.stormHard` it is a blizzard, `summit.stormStress` stress for all at each step (`summitStormStep`).

**Code:** `genMap` `moveToRoom` `placeEvent` `corridorEvent` `springTrap` `walkToRoom` `blockFalls` `summitToBlock` `startRoadBlock` `clearBlock` `blockPrice` `blockPay` `darkScout` `summitMapRules` `lightBeacon` `beaconGain` `curioTool` `alphaEscapes` `huntWin` `huntComposition` `summitStormStep` `asleepIn` `wakeChance` `strikeAsleep` `sneakAsleep`

## 20. Fights
**The line:** four ranks a side, 1 is the front. A gap closes at once: who stands behind moves up. After every fight, won or fled, the living go back to their marching order: the one you set out in (`Expedition.march`, `syncHeroesFromCombat`). Outside a fight it cannot be changed; the Road Gate remembers it for the next trip.

**Who you meet** (`foesMade`): at a crossroads of the road or in a clearing of the Summit the foes stand by the signpost and are seen as the party walks up (`foesAwait`); the signpost stays behind them and its boards can be read once they are beaten. Ambushes, foes in rooms and bosses still come out of the dark; only foes who are asleep already stand there (chapter 19). Seeing them changes nothing else: the way was chosen at the signpost before. A Stray soldier sent ahead (chapter 15) has weakened them by the time the fight starts (`foesTire`).

**A round** (`nextRound`): effects count down, the dark brings stress, then everybody acts once, by speed + a roll up to `combat.initRollMax`. **A turn** (`advanceQueue`): bleeding, then blight hurts; a stunned one loses the turn; an afflicted hero may refuse. Then a hero does **one** of: a skill, a move by one rank (`moveActive`), Pass (−`combat.passStressHeal` stress), Flee. One bandage, antivenom or oil before it is free.

**A blow** (`skillTarget`), in this order:
1. **Hit**: skill's accuracy + own accuracy − target's dodge, between `combat.hitMin` and `combat.hitMax` %.
2. **Crit**: skill's + own crit chance; certain against a foe that stands open. A crit multiplies damage by `TUNE.combat.critMult=1.5`.
3. **Damage**: a roll in the attacker's range × the skill × damage bonuses × combos × mark × (1 − protection), at least 1; a block then lets only `combat.blockMult` of it through, at least 1.
4. The skill's stress, then what it does besides (bleeding, stun, mark ...: chapter 9), then a riposte.

A stun lasts one turn, then `combat.dazedRounds` rounds of being dazed, when no new stun takes. Bleeding and blight take no notice of protection or block.
A hero's crit calms the party, a foe's frightens it (chapter 11).

**Fleeing** (`fleeCombat`): not from bosses' and captors' rooms. It works with `TUNE.combat.fleeChance=0.65`, always the same.
- Works: `combat.fleeStressOk` stress each; `exterior.fleeGoldDrop` of the carried gold, at least `exterior.fleeGoldMin`, stays behind (never more than you carry); `exterior.fleeTorch` light. An open wager is lost. You are back where you came from. The foes stay: the dead stay dead, the others keep their wounds but get back `combat.fledHeal` of their full HP, and a superior is still one (`foesKept`). An ambush is left behind, but another may come (`forgetAmbush`).
- Fails: the turn is lost, `combat.fleeStressFail` stress each.

**Winning** (`combatVictory`, `victorySpoils`): −`expedition.victoryStressHeal` stress for all, XP to bring home (chapter 8), a purse of gold and, for fights on signposts of the road, small ones by the board's swords (chapter 15), heirlooms with `expedition.victoryHeirloomChance` (× `locations.heirloomMult` in places), a trinket with `expedition.victoryTrinketChance`. HP stay as they are, unless a superior was beaten (chapter 21).
**Losing** means everybody is dead (chapter 22).

**Code:** `enterRoomCombat` `foesMade` `foesAwait` `foesTire` `foesKept` `executeSkill` `killEnemy` `nextRound` `advanceQueue` `tickRound` `moveActive` `passTurn` `combatProv` `skillTarget` `skillImpact` `healUnit` `damageUnit` `fleeCombat` `fleeCost` `fleeGoldLoss` `combatVictory` `victorySpoils` `syncHeroesFromCombat`

## 21. Foes
Every foe with its numbers and skills: `docs/RULES-TABLES.md`. Look and figures: `docs/DESIGN-FOES.md`.

**How strong** (`makeEnemyUnit`): own numbers × the camp's scale (chapter 15; places: chapter 18), HP ± 8 % by chance, then
- **skill of the foes** (`foeSkilled`): for every camp above `combat.foeSkill.from`, at most `combat.foeSkill.cap` of them, HP + `combat.foeSkill.hp` and damage + `combat.foeSkill.dmg`: it stands for the training and trinkets a party has by then;
- **sturdiness** (`foeSturdy`), not in bosses' rooms: HP up to × `combat.sturdy.road` on the road, × `combat.sturdy.location` in places, growing evenly to camp `combat.sturdy.fullCamp`;
- on the road the board's swords. In a rescue quest **all** foes, in the ordinary rooms too, take only a part of what the quest's camp adds above ×1: `locations.bossShare`; in prisons `locations.captorsOwn` instead, which in the Bridewell and the Cold Keep is more than the whole, so foes there are stronger than on the road at that camp (`bossShares`, `foeScaleFor`). In a boss quest everybody takes all of it.

Foes have resistances of 30 to bleeding and blight, their own to stun. They feel no stress. They do not help each other (owner: too complex).

**What they do, outside bosses' rooms** (`foeChoice`, `foeAim`): not the same skill twice in a row, nor one that would do nothing new, while there is another. A single blow falls:
- on the hero who taunts; a guard steps in for the guarded one;
- else, with `combat.foeKindFocus`, frighteners on the most stressed and hunters on a marked, else the worst wounded hero; all others do the same as hunters, but only with `combat.enemyFocusChance`;
- else on anybody in reach. Unless somebody taunts, heroes on whom the skill's bleeding, blight, stun, mark or weakening already lies are left out while there are others (`foeWaste`). A hero at Death's Door is never chosen on purpose, only by chance.

Where none of its skills reaches, a foe strikes a Weak Blow at one of the front two and shifts one rank towards its place (`foeWeakBlow`); in the rooms of bosses and captors, and for the White Alpha everywhere, there is no Weak Blow: such a foe only shifts one rank and its turn is lost. Foes in the rooms of bosses and captors, and the White Alpha everywhere, choose their skill freely and show what they mean to do (`plainIntent`, `intentOf`). Whom they hit: taunt and guard hold here too; else with `combat.enemyFocusChance` a marked hero or the one with the fewest HP, also one at Death's Door; else anybody.

**Big attacks** (owner 2026-12-24). Four kinds by foe (`FOE_KINDS`), each from its camp on (`omen.from`):

| Kind | Whom | What | Only if |
|---|---|---|---|
| **winds up** `wind` | the front two, some foes everybody (`WIND_ALL`) | damage × `omen.windFront`, everybody × `omen.windAll` | always |
| **hunts** `hunt` | the worst wounded | × `omen.hunt` | a hero below `omen.huntAt` HP |
| **frightens** `dread` | the most stressed | `omen.dread` stress, × `omen.dreadDmg` damage | a hero with `omen.dreadAt` stress |
| **drags** `drag` | who loses most by it | × `omen.drag`, `omen.dragStress` stress, thrown to the other end of the line | three heroes or more, and it costs skills |

- With `omen.chance` a foe casts its **shadow** instead of attacking; the blow comes on its next turn, with accuracy `omen.acc` and crit `omen.crit`. At least one hero acts between (`omenFair`). One shadow at a time; the same foe not twice in a row; never in bosses' rooms; never aimed at a hero at Death's Door (but a heavy blow of `wind` hits one who stands in its way).
- **Against it:** stun or kill the foe: the shadow breaks. Guard or taunt takes the blow for the one who is meant, but not a heavy blow of `wind`. Step out of the front two, block, heal, calm.
- **Open:** a foe stunned under its shadow, or whose blow a guard or a taunt drew away from the one it was meant for (also when it then misses), or which a hero's skill moved (`open`), takes a sure crit from the next hero's blow that lands. Just killing it or stepping aside opens nothing.
- If the one meant dies, the foe chooses another, who also gets a turn's warning, or the shadow fades (`omenLost`).

**Superiors** (owner 2026-12-30): one ordinary foe of a fight may be a stronger one of its kind, with a name of its own (`SUPERIORS`, listed in `docs/RULES-TABLES.md`), bigger (`superior.size`) and with its name in amber.
- **When** (`supRise`): from Camp `superior.from` on, on the road, in ambushes and in places (by the quest's own camp), never in bosses' and captors' rooms, at most one a fight. The chance grows evenly from the first number of `superior.chance` at camp 0 to the second at camp `superior.full`. The big foes, the bosses and the White Alpha never are one. The Fit word does not count it.
- **What it has more** (`supMake`): HP × `superior.hp`, damage × `superior.dmg`, and it casts its shadow with `superior.omen` instead of `omen.chance`. No skills of its own.
- **Beating it** (`supBeaten`): once the fight is won, every living hero gets back `superior.heal` of their full HP and loses `superior.calm` stress; a fight on a signpost of the road also pays `superior.loot` more purses (chapter 2).

**Bosses:** never fled from, no big attacks, no sturdiness. Each does one thing when at half HP (`bossTurn`, `BOSS_ACTS`): the **Steward** only speaks; the **Perkmistr** puts out the lamps: light falls to 24, oil relights it; **Krakonoš** throws your party into another order.

**Code:** `makeEnemyUnit` `foeScaleFor` `foeSkilled` `foeSturdy` `roomScale` `bossShares` `enemyComposition` `locationComposition` `bossComposition` `foeChoice` `foeAim` `foeWaste` `foeWeakBlow` `foeTarget` `plainIntent` `intentOf` `omenPlan` `omenTurn` `omenSkill` `omenStrike` `omenBreak` `omenOpen` `omenLost` `omenFair` `supRise` `supMake` `supBeaten` `bossTurn` `shuffleParty`

## 22. Death
**Death's Door** (`damageUnit`): at 0 HP a hero does not die but stands at Death's Door, `stress.ddEntry` stress, and fights on as before. From then on every blow that hurts kills with `stress.ddDeathHit` %, each tick of bleeding or blight with `stress.ddDeathDot` %. A `ward` cannot die.
**Any healing lifts them from it** (`healUnit`). After a won fight they walk on at 0 HP; whoever starts a fight at 0 HP starts at Death's Door. Traps, hunger and curios never kill (`hurtHero`). A heart attack brings a hero here too (chapter 11).

**A dead hero is gone for good** (`killHero`, `digGrave`): with level, gear and training. The others take `stress.heroDeathParty` stress. The trinkets worn are free again in the village. It is saved at once: closing the game takes nothing back. The Graveyard and the Archive remember them.
**One way back:** the visitor Death may offer to return somebody who fell on the last expedition (chapter 6).
**All dead:** the expedition is lost (chapter 23). The campaign never ends by it: free Level 1 recruits always come (chapter 7).

**Code:** `damageUnit` `healUnit` `killHero` `digGrave` `hurtHero` `heartAttack`

## 23. Coming home

| How | When | What you keep | XP | Counts as done |
|---|---|---|---|---|
| **Ride home** (`showRideHome`) | at a camp | all | fights + the trip | yes, after one crossroads |
| **Signal Flare** (`useFlare`) | at a quiet crossroads past the village edge: no camp, no foes standing there, no roadside encounter open | all | fights | yes, after one crossroads |
| **Retreat** (`retreat`) | the road or a place, not in a fight, not at a camp | places all; the road `exterior.retreatGoldKeep` of the gold and everything else | fights | no |
| **Return in triumph** | a quest's goal reached | all, and its reward | fights + the trip | yes |
| **A boss or captors beaten** | at once | all, and the reward | fights + the trip | yes |
| **All dead** | | nothing: gold, heirlooms, trinkets and the pack are lost (`forfeitSpoils`); a camp reached on the way stays reached | none | no |

Retreat costs every hero `expedition.retreatStress` stress, also from an idle trip. On a road trip that ends with Ride home or a flare the way itself gives heirlooms (`exteriorDepthBonus`, chapter 2).

**Then, in this order** (`finishExpedition`): the pack returns; reward; quests are posted; heroes get XP, perhaps a quirk, perhaps shake off an affliction (only below `stress.resolve`); virtues end; everybody has full HP; stress stays. Then **the week passes** (chapter 1).

**An idle trip** (`tripWasIdle`): no fight, no gold, heirlooms, trinkets or XP to bring. Turning back or riding home from it passes **no week**, nothing is counted, the pack returns; so does a flare after at most one crossroads (`flareIsIdle`). It heals nobody: wounds from traps or finds stay until a trip that counts. Virtues end, and what was used from the pack is gone. It cannot be used to rest or to roll new things.

**Code:** `finishExpedition` `showRideHome` `finishRewards` `finishHeroRows` `finishIdleTrip` `tripWasIdle` `flareIsIdle` `retreat` `useFlare` `forfeitSpoils` `returnPack` `exteriorDepthBonus` `passWeek`

## 24. Saving
The game saves by itself, in the browser (`localStorage`); there is one campaign and one spare copy of the save before (`save`, `load`). No accounts, no slots, no loading of an older state.
- **When:** at every safe point: a purchase, a room entered, a crossroads reached, every turn of a fight (`snapshotCombat`), every death.
- Closing the game in the middle of a fight brings you back to the start of that very turn, with the same foes, wounds and order (`resumeCombat`). In the middle of a walk: to where you last stood.
- Settings and tips changed in the middle of a deed are saved without it (`saveAside`), so nothing can be taken back by them.
- An older save is brought up to date when it is read (`normalizeSave`): a new field in `G` needs its default there. A broken save falls back on the spare copy.
- A new campaign replaces the old one after a question, and the recorded fights with it. The settings stay, they have a place of their own.
- Recorded fights lie elsewhere, without a limit, until a new campaign begins (`docs/SUBSYSTEMS.md`, "Recorded fights").

**Code:** `save` `saveAside` `load` `normalizeSave` `snapshotCombat` `resumeCombat` `freshGame`

## How this file stays right
`npm run check` (also run before every deploy) holds this file against the game and fails when:
1. a setting of `TUNE` is not named here (the few that change no rule, only how things move, look or are told, are listed with a reason in `tools/rules.mjs`);
2. a function that changes gold, heirlooms, HP, stress, light, XP, quirks or trinkets is not named here;
3. a kind of quest, curio outcome, skill effect, hero bonus, person, visitor, house, provision or worksite is not named here;
4. a function named here is gone, or one told of in the text stands on no **Code** line;
5. **the code of a function named here has changed** since its chapter was last compared with it. `check` names the function and the chapter. Read the chapter, correct it if the rule changed, then run **`npm run rules`**, which notes the new code (`tools/rules-lock.json`). Never run it without reading: the lock is the proof that somebody did. In the deploy this one is only a note and stops nothing.

A new rule: write it into its chapter with its function in the **Code** line, in the same commit. A rule belongs here and nowhere else; `DESIGN-*` says only why.
