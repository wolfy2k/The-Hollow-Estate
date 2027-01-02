# Village and economy: the owner's decisions and why

**The rules themselves are in `docs/RULES.md`** (1 to 6 the week, money, building, houses, worksites, visitors; 7 and 8 recruits and gear; 13 provisions), prices in `docs/RULES-TABLES.md`. What the game really earns and spends, week by week: `docs/BALANCE-DATA.md`.
This file says what was decided, why, and what was tried and refused. Read it before changing a price or a house. A name such as `relief.tavern` is a setting (`npm run where -- relief.tavern`). Numbers here are decisions, measurements or history.

## 1. An empty village at the start
- **Only the Road Gate stands.** The player tries Build without any risk, because Stagecoach and Supplies are free.
- Little gold at the start on purpose: enough for one of the cheapest houses and most of the usual pack (490 g since 2027-01-01; with six oil in the usual pack about 20 g short of both), or for the Tavern with a thin pack. The dearer houses are earned on the road. No trinkets (there were two once).
- Guidance: the opening window and the first steps (`js/village-guide.js`), then the advice of the Notice Board. Setting out with an empty store is allowed; the Road Gate shows the way to Supplies.
- The Stagecoach brings this week's recruits as soon as it stands (2026-12-17), once a week (`G.coachWeek`), so pulling it down and putting it up does not roll new ones.

## 2. Building
- **Gold builds, heirlooms improve.** New houses cost only gold, upgrades only crests and busts.
- **One job a week** (owner 2026-12-24; `js/village-job.js`). Why: all houses stood in week 4 or 5, and after that most weeks nothing happened in the village. "What now?" is to be a choice each week. Small buildings between the houses and plans found on the road were put off until this has been played.
- **The charter**: no punishment for a wrong tap, no refund to exploit. `villageData()` rebuilds `G.village` at each call and must carry `owned` on.
- A house is paid when it is put on its place, not when it is chosen; the plan can be dragged for free.
- Every house can be seen with its price from week 1; one that is too dear stays visible and says how much is missing.
- **The last levels are dear on purpose** (owner 2026-12-22): houses stand about week 8, everything is finished only in the last quarter of the campaign (simulated 2027-01-01: median week 44 to 47, weaker player 61, one who dodges fights 69).
- Old saves need no care while the game is in development: a new field gets its default (RULES 24), nothing more. What converts older ones today goes with the clean-up in `TODO.md`.

## 3. The ten houses
No new houses are added; the owner's one exception was the Archive (2026-12-27). Each has one job that no other house has.
- **Notice Board locks nothing.** Quests can be taken without it (that gate was removed). It lists only quests still to be won (owner 2026-12-26); a won one is repeated from the Road Gate, where its card says "Cleared".
- **Tavern and Abbey**: a little cheaply and at once, or nearly all but the hero misses a trip. The Abbey is much dearer, but about the same for each point of stress (a little cheaper while the houses have no upgrades). **Keep this ratio** when tuning.
  One hero may use the Tavern and then the Abbey in the same week.
- **Blacksmith and Guild Hall really unlock** gear and training: without the house nothing can be bought; the hero page says that it is not built. What heroes have stays when the house is pulled down.
- **Gear has an end** (`shop.gearCap`, owner 2026-12-22), so the last upgrades of the two houses have one too.
- **Sanitarium** takes an affliction and leaves the rest of the stress to the Abbey. The player chooses which quirk goes.
- **Archive** (owner 2026-12-27): it writes from the first week on, even if it does not stand; the house only opens the records. A page is paid once and gets dearer each week it stays unread; the running week is not for sale. Notes on foes are for reading, they change nothing in a fight. A foe nobody met is not on the list. It is one more thing to spend late gold on, without power for the party.
- **Only idle trips pass no week**, so nothing can be rolled anew for free.
- **Shuffling recruits and dismissing cost gold** for the same reason.

## 4. Recruits against the death spiral
- A Level 1 is always free, so a party can be put together after any loss. The **volunteer's seat** (owner 2026-12-22): once all arrivals of an upgraded Stagecoach could cost gold, and a campaign ended in a dead end.
- **More experienced recruits with each upgrade** (2026-12-21): a hero's death must not throw the party back to Level 1. Never as good as your best.
- Gear is cheap for a young hero (`shop.gearLevelMult`), and a hero far behind learns faster (owner 2026-12-22; `quests.catchUpXp`).
- Prices do not fall after a lost party (they follow the best camp), but the usual pack is cheap, and one may march without it.

## 5. Worksites
- **Two plots, three worksites** (owner 2026-12-22): choose gold, provisions or experienced heroes; changing means pulling down and paying again. Prices make them part of the middle game (one costs about a third of all houses); no camp is asked for.
- **No sign of the yield on the map**, no "collect" button (owner): news only on the Notice Board and in the worksite's book.
- **The lodge supplies the whole trip** (owner 2026-12-22): meat alone made no sense, a trip eats one or two rations. Keys, shovels and the flare stay with Supplies. More bandages and antivenom in the pack, but not food or oil: 12 oil gave a strong party 30 % more gold.
- **The camp teaches only those behind**, so it helps after a loss and does not speed up a strong player.
- Quirks and trinkets against stress count at work too (owner 2026-12-23).
- **"One should simply want them"** (owner 2026-12-22): yields were doubled. In the simulator both sites bring about 380 g a week with the food (about 16 % of income), pay back in 6 to 7 weeks, and do not change the pace of the bosses. Ceiling: the best week of both stays below half of a trip. The yield does not grow with the best camp, the Tavern does.
- Refused after measuring: a court that gives crests and busts (village finished too soon), a patrol on the road (−0.4 fights a trip), brighter camp fires (help only the strong).
- Compare: `npm run balance -- --works`.

## 6. Visitors
- **Why** (owner 2026-12-24): after a trip the player found in the village exactly what was paid for. A visit brings something unexpected and a choice that costs something, also late, when the builders have no more work.
- They wait at the Notice Board, or by the fire before the gate while it does not stand (owner). The window never opens by itself. The button says exactly what is given and paid.
- **The theft has happened already** when the storekeeper tells of it, so packing the store away before answering does not help.
- **Visits with a reason** (owner 2026-12-30; `js/village-visit-cause.js`) come before those in turn. **One trouble, one visitor**: one or two dead = Death, three or more = the Quartermaster: help after a catastrophe is to have a face and a choice.
- **Against abuse:** Death names the price on arrival, from what the village has, and it stays (pulling the house down first does not help); a hero asked for in return is never a newcomer; everybody comes back once only; dismissed heroes call nobody. The Quartermaster counts graves, not dismissals, and fallen heroes without gear do not bring him, so sacrificing newcomers does not pay; his discount and the old soldier's do not add up. The hunter's bet is paid in advance.
- Refused: an heir for 500 g, a candle (back for ten weeks only), "the last of their kind".
- Effect on an ordinary campaign: no clear one; after a lost party the Quartermaster saves weeks (`docs/BALANCE-DATA.md`, 2026-12-30).

## 7. Provisions
- **Bought at Supplies, packed at the Road Gate, the rest comes back** (2026-12-17). Before, food was counted four to a meal.
- **Lantern Oil is a real resource** since 2026-12-22: it can be burnt anywhere, the camp fire adds only a little and brings a dark lantern no higher than Dim, and the dark hides what lies ahead. Price and limit stayed (owner).
- **The pack is shared** (owner 2027-01-01): every item used to have only its own limit, so "all that fits" was always right and nothing was a choice; without shovels or keys a trip went as well as with them. Now there are 16 spaces and a suggestion for each kind of expedition, because the owner wants one tap to be enough.
- **16 spaces, not 12 or 14:** at 16 any sensible pack does about equally well; at 12 leaving the oil at home drops The Wolf Road from 54 to 32 %. Start gentle.
- **A suggestion is only a suggestion** (owner 2027-01-01): whoever packs for themselves gets their own pack back the next time, as with the party, one for each kind of expedition because they need different things. Restock has two variants for the same reason: the usual pack, and your own.
- **The road's suggestion takes six oil** (owner 2027-01-02): one pack serves both ways, and with four oil it suited only the short one: on the calm way the lantern went down and stress sent parties home. Eight oil would help who avoids fights still more, but the owner chose the middle: three bandages and three antivenom stay, the calm way remains the harder one, and whoever wants more oil packs it once and gets it back (`docs/BALANCE-DATA.md`).
- **Blocked ways** (owner 2027-01-01) make the shovel needed, as in Darkest Dungeon: it costs something to go without. At first it was a line of text and the shovel went by itself; the owner did not take it for a roadblock at all. So it is a thing in the way now: the party stops, the player says shovel or hands, and one hero walks up and clears it with the shovel; by hand all of them dig, so that it is seen why all of them pay (owner). The shovel is not drawn in the hero's hands, as no tool is anywhere else (owner). What it costs and how often it comes did not change. In a place it may come down before the party's eyes, after the door is chosen (owner 2027-01-02; lying there from the start was the other way), but it has to look like a fall: every stone for itself, not the picture of the heap fading in.
- **Restock fills up to the largest suggestion** of each item. The lodge gives spaces too, or its bandages would only push out something else.
- **Bandages and antivenom heal a share of max HP** (`combat.cureHeal`, owner 2026-12-31), once 2 to 4 HP: the same for a recruit, but at Level 6 that was only 4 % of a hero. Price and limit stayed: twice the price changed no campaign. So that the game did not get easier (owner), foes further up the road hit a little harder (`combat.foeSkill.dmg`).
- Fewer keys than shovels fit, because fewer finds want one. One flare, because it ends the trip.
- **Prices follow the best camp** (`supplyScale`), since at the shop nobody knows yet where the trip goes. Gentle rate, a ceiling, and a store that a lost party does not touch: that is the insurance after a defeat.
- **Care grows too** (`reliefScale`, 2026-12), so that late gold has somewhere to go.

## 8. Income
- **The camp's number sets everything** (owner 2026-12-23): five rules multiplied together could not be shown to the player, so the system was made simpler instead of the display. Gone: gold by the strength of the party, gold per step, a bonus for camps in a row, half pay with the flare, a multiplier on fights.
- **A trip has an end** (`exterior.runCamps`): a week costs the same however long the trip. Without the cap an L6 party with +6 gear earned 9,600 g from the village edge and 7,700 g from Camp 10; with it a trip from a higher camp pays more (weeks 11 to 20: 5,900 g against 3,800 g).
- **Fights are gold and XP, care is distance** (owner 2026-12-21): whoever walked round the fights once got further and earned two to three times as much. Finds now hold heirlooms and a part of the gold, fights the rest; the price of the calm way is its length and light (`docs/DESIGN-ROAD.md`).
- Gold grows more slowly per camp than foes (`exterior.scale.lootPerCamp`, once 0.13). 0.05 against late gold was measured and not switched on.
- **Places are more dangerous and pay well** (owner); a boss takes only a part of the growth, so that a rematch does not beat ordinary quests.
- **A trinket is an event** (owner 2026-12-22): about eight, two for each hero, by week 20. Before (stash 20 %, fight 6 %, 450 g in the shop) a player had nine by week 10.
- **Stress on expeditions × `TUNE.stress.roadMult=1.3`** (owner 2026-12-30): so that taking turns comes naturally.

## 9. How a campaign is meant to go
1. Week 1: raise Stagecoach and Supplies, Restock (the flare is too dear yet), walk.
2. After the first trip: the Tavern, or the Graveyard.
3. Blacksmith and Guild Hall: only now gear can be improved. First upgrades.
4. By about week 8 the Abbey and the Sanitarium. Until then high stress is answered by taking turns and the Tavern.
5. Then bought trinkets, spare gold into heirlooms; dearer provisions and care keep gold worth something.

Owner's targets for the pace and what is measured: `docs/BALANCE-DATA.md`.
