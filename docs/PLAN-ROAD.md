# How the Mountain Road came to be: why and what was measured

**Built and in the game** (2026-12-25; `js/expedition-paths.js`, `TUNE.exterior.paths`). The rules as they are: `docs/RULES.md` 15; decisions: `docs/DESIGN-ROAD.md`. This file is history:
the owner's wishes, what was tried and the numbers behind the choices. "Today" in it means the game before 2026-12-25. The prototype is in `docs/proto-road/`.

## As built, measured in the game itself (40 campaigns each, 60 weeks, wagers on; per road trip in weeks 1–25)
| | camps | gold a week | trips cut short | Krakonoš by week 60 | median week | dead |
|---|---|---|---|---|---|---|
| Careless, road before | 3.2 | 2,990 | 58 % | 73 % | 48 | 3.0 |
| Careless, new road | 3.5 | 3,000 | 43 % | 68 % | 50 | 3.3 |
| Strong, road before | 3.4 | 3,430 | 45 % | 90 % | 39 | 2.1 |
| Strong, new road | 3.6 | 3,330 | 35 % | 88 % | 40 | 2.4 |
| Strong, always the calm way (24) | 4.2 | 2,050 | 5 % | 63 % | 53 | 3.6 |
| Strong, always the short way (24) | 3.2 | 3,060 | 51 % | 63 % | 47 | 4.3 |

Differences under ~10 points are chance, for the rows of 24 even more (an earlier try gave the short way 100 % with poorer stashes).
- **Mixing the ways beats keeping to either one**, which is what the road is for.
- With one heirloom in a stash both were slower (median week 57 and 43): hence two, and slightly more turnings with a stash (`turnings` .1/.45/.45, `leanTo` .4).
- Every crossroads burns the same light: the prototype still let a Quiet Track burn a third. `torchStep` 10–12 without that discount costs the calm way what 13–17 did with it.
- **With the people** (2026-12-25, 40 campaigns each): careless 63 % by week 60 (median 53), strong 88 % (41); always calm 79 %, always short 71 % (24 each). About 27 people met a campaign by who mixes the ways, 89 by who
  always walks calm, none by who never does. The wager is taken far less than at the fire (about 6 a campaign instead of 30): he must be walked to. The simulator values him roughly; a person may go to him more often.
- **People also at turnings and among foes** (same day): careless 68 % (median week 49), strong 80 and 85 % (two seed groups of 40; 41, 43), always calm 71 % (24), always short 92 % (24) and 83 % (40).
  Who mixes meets about 33 a campaign, who always goes short 13, who always walks calm 59. **The short way is now about as good as mixing**, no longer worse: watch it. Wagers: 7 a campaign.
- Not built: a cross for the dead, a frozen ford, a figure in the dark that may be a foe.
- Left for later: the shadow that follows in the dark, a guard before the camp, digging deeper.

## The look of the map (owner 2026-12-25: "make it nicer, so that it fits the game more", then "A"; **built**)
The village map's own winter country seen closer (`js/expedition-map-land.js`), chosen over an old map in ink on dark paper. The first sketches of both: `docs/proto-road/map-look.js`.
Uncharted boards stay removed (owner).

## What the owner wants (their words, shortened)
- "Opening those curios and stashes is pretty repetitive." Small fixes are not enough: improve **the whole system**.
- From every camp, and from the edge of the village, **a few paths always lead out; they fork a little and join again, and always end at the next camp**.
- **Light decides how far you see along them:** a lot of light shows most of the way (never all of it), little light shows nothing ahead. The map draws it:
  the first stops you can see, and more are discovered as you walk.
- So the road is **not chance any more**: the paths really exist, split and join. That also means fewer choices per stop than now.
- "That is the first thing I'd do." Then: "But let's still analyse it."
- Standing rules: decide together before building; one simple rule rather than many; the weak player must get through; only the game up to Krakonoš;
  new foes and regions are not announced; the look stays subtle; the owner does not play-test, so simulate and judge.

## The proposal it grew from (owner: "sounds interesting", then the changes above)
**Light is what you pay with on the road**: while the lantern burns, the dark keeps its distance.
1. You see a piece of the road ahead and choose a route, not the next board.
2. Stops cost light (a stash, digging deeper, the calm way round); **a fight is the short cut**. You cannot have everything.
3. The dark has a face: when the light fails a shadow follows the party, nearer with each step; oil drives it back; if it catches you, you fight. Not before Camp 3.
4. Something guards the fire: a harder fight before the camp, by the region. The camp is the reward; then go on for more, or home.

Ideas that fit in: fewer, bigger stashes (small finds are picked up while walking); **"dig deeper"** (the top is always yours, each further dig is better and
riskier, a shovel or key makes one dig safe, nothing already taken is lost); a sure prize on ⚔⚔⚔ boards; each further camp of a trip pays more.
Of these only the map, the short cut through a fight and the sure prize on ⚔⚔⚔ were built; the shadow that follows, the guard of the fire and digging deeper were not.

## The road before, measured (up to Krakonoš; careless and strong player, 20 campaigns each unless said)
- **Avoiding fights is the best way to play** (strong player, 30 campaigns each, weeks 1–25, per trip):

| Boards | camps | gold | crests + busts | trips cut short | heroes lost per campaign |
|---|---|---|---|---|---|
| avoids fights | 3.8 | 3,150 | 13.6 | 31 % | 1.6 |
| easiest fight (normal) | 3.3 | 3,370 | 12.6 | 48 % | 1.8 |
| random | 3.0 | 2,580 | 7.9 | 61 % | 2.5 |
| biggest fight | 2.2 | 2,180 | 8.8 | 83 % | 3.7 |

- A ⚔⚔⚔ win pays about 1.5 times the gold of a ⚔ one, but early on it ends the trip about 5 times as often. A stash holds 0.9 crests or busts, most fights 0.2–0.5.
- 72 % of signposts with a choice show no foes. A shown stash is taken 95 % of the time. 26 % of crossroads hold nothing (walk ~7 s, cannot be hurried; a normal one ~5 s).
- Stashes: ~7 per road trip, 140–190 per campaign, ~9 s each, one tap, no risk. Curios: 13 kinds, all seen by week 6; 10 of 13 ask "do you have the item?".
  The hero who goes is random.
- Tension does not build: arrival at camp with ~84 % health, weakest hero ~68 %; trips end after one sudden bad fight.
- Light is never a question: 98 % of crossroads in Bright or Radiant with ordinary oil. Never pouring any: Krakonoš 80 % instead of 93 %, 4.0 dead instead of 1.8.

## Fixed paths, first prototype (wagers off, 24 campaigns each, 32–40 for the careless player; differences under ~10 points are chance)
Shape: 4–5 stops, then the camp; 2–3 stops side by side; 3–8 different routes; about a quarter of the stops fork; every route has 1 to 3 fights, and never the same number on all.

| Strong player, per trip | camps | gold | crests + busts |
|---|---|---|---|
| **Paths only:** sees everything | 3.2 | 3,300 | 11.2 |
| sees two steps | 2.9 | 3,130 | 10.4 |
| sees one step (as today) | 2.9 | 2,980 | 9.4 |
| random | 2.8 | 2,900 | 8.3 |
| avoids fights | **3.5** | 3,170 | **11.4** |
| **Paths + a sure prize on ⚔⚔⚔:** sees everything | 2.6 | 3,340 | **15.6** |
| avoids fights | **3.3** | 3,220 | 13.4 |
| biggest fights | 2.3 | 3,330 | 12.4 |
| random | 2.9 | 3,420 | 12.4 |

1. **Seeing further helps**: about 10 % more gold and 20 % more crests and busts than seeing one step.
2. **The map alone does not make fights worth it**: avoiding them stays as good as anything. With a sure prize on ⚔⚔⚔ (2 crests or busts, more gold) there is
   a real choice: dodging gives more camps, planning more prizes.
3. **It is harder on the weak player** if the fights stay this dense: the careless player beat Krakonoš in 40 % of campaigns instead of 63 % (2.8 fights per camp
   instead of 2.0). With at most 2 fights on a route and fewer ambushes: 53–56 %. Better, still below today.
4. **Light must cost more to matter.** With today's oil the map would be lit all the time (0 % of stops below Bright). Draining twice as fast: 14 % below Bright.
5. Empty stops fall from 26 % to 8–15 %.

6. **But with fewer fights, avoiding them wins again** (at most 2 on a route, prize on ⚔⚔⚔, 28 campaigns each): dodging 3.7 camps, 3,490 gold, 14.4 crests or
   busts, 31 % of trips cut short; planning 2.8 / 3,350 / 15.5 / 64 %. So a gentler road for the weak player and a road where courage pays pull against
   each other. The calm way needs a price other than danger: this is the best argument for **stops and calm ways costing light** (not tested yet).

The simulated planner is simple (it adds up what each stop is worth on average), so a person may gain more or less from the map than it does.

## The owner's version: a long calm way or a short way with foes (2026-12-25, replaced "stops cost light"; built)
Owner: "The light should not work differently than now. Only the lantern would burn down faster." From camp to camp there is a way of about 5 fairly safe stops,
still dangerous because it eats the light, **or a shorter way with a fight that spares it**. No separate price of a stop: the length of the way is the price.

Prototype (`paths.on=2`): 5 calm stops against 2 with foes; the ways cross after stops 2 and 4 (and from the short one back at 3 and 5), so a route has 0, 1 or 2 fights.
Prize on ⚔⚔⚔ (2 crests or busts), a stash on ~60 % of the calm ways, a 20 % ambush per stretch. Wagers off. 24 campaigns each; 40 where marked *.
"Always calm" / "always short" keep to one way; "mixes" weighs foes, health and light. Trips of weeks 1–25:

| | lantern | camps | gold | crests + busts | cut short | beat Krakonoš | dead |
|---|---|---|---|---|---|---|---|
| **Strong**, today's road * | as now | 3.5 | 3,360 | 12.2 | 45 % | 93 % | 2.0 |
| always calm | as now | 4.2 | 2,390 | 8.1 | 4 % | 92 % | 1.5 |
| always calm | 1.5 x | 4.1 | 2,310 | 8.2 | 8 % | 75 % | 3.5 |
| always calm | 2 x | 4.2 | 2,320 | 7.9 | 7 % | 71 % | 3.3 |
| always calm | 3 x | 3.9 | 2,020 | 7.7 | 24 % | 58 % | 3.4 |
| always short | 2 x | 2.8 | 3,020 | 9.4 | 72 % | 67 % | 4.1 |
| mixes | as now | 3.3 | 3,300 | 11.5 | 47 % | 79 % | 2.8 |
| mixes | 1.5 x | 3.3 | 3,290 | 11.1 | 50 % | 88 % | 2.1 |
| mixes * | 2 x | 3.1 | 3,240 | 11.1 | 58 % | 68 % | 3.2 |
| mixes | 3 x | 3.1 | 3,020 | 10.3 | 61 % | 71 % | 4.3 |
| **mixes, milder foes** * | 2 x | 3.6 | 3,380 | 9.1 | 36 % | **88 %** | 2.4 |
| **Careless**, today's road * | as now | 3.2 | 3,040 | 11.5 | 59 % | 63 % | 3.9 |
| always calm | 2 x | 4.1 | 2,280 | 8.0 | 10 % | 50 % | 4.0 |
| always short | 2 x | 2.5 | 2,660 | 8.4 | 79 % | 38 % | 5.0 |
| mixes * | 2 x | 3.1 | 3,040 | 10.7 | 64 % | 58 % | 4.3 |
| **mixes, milder foes** * | 2 x | 3.4 | 3,110 | 8.7 | 52 % | **58 %** | 4.1 |

1. **Dodging is no longer the best play**: the calm way gives about half the gold and prizes of a stretch with foes (540 / 0.9 against 1,050 / 1.8), but nearly no trip is cut short.
2. **Twice as fast looks right.** On the calm way 30 % of steps are below Bright (today 1 %), on the mixed way 6 %. At three times a fifth of the calm steps are in
   Pitch Black. 1.5 x is felt little (7 %).
3. **Milder foes on the short way are needed** (⚔ 65 %, ⚔⚔ 27 %, ⚔⚔⚔ 8 %, instead of 45/33/22): then both players end close to today (differences within chance).
4. Not modelled: how a person feels the dark and reads the map; wagers on such paths.

## Side turnings (owner 2026-12-25: "two ways as you say, but let's add some turnings"; **built**)
- **A turning is one stop off the way: it costs one more leg of light and comes back at the way's next stop.** Never a dead end, no walking back.
- Per stretch one off the calm way and one off the short way (behind its first fight). Dotted on the map. Stashes lie **only** at turnings, none on the ways.
- Proposed: at its end a stash ◆ or a lean-to ☾ (rest; both are already in the game). By light: you see what is there, or only that something turns off.
- Sketch of the map on a phone in three lights: `docs/proto-road/map-sketch.cjs`. The light reaches a distance along the road (about 4 / 2 / 0 stops), the next stops
  are always drawn, the camp only as a faint mark until the light reaches it.

Measured with a stash holding one sure crest or bust at both turnings, lantern 2 x, milder foes, 24 campaigns each, weeks 1-25 per trip:

| | camps | gold | crests + busts | steps below Bright | in Pitch Black | cut short | beat Krakonoš |
|---|---|---|---|---|---|---|---|
| Strong, always calm, no turning | 4.1 | 2,120 | 5.7 | 27 % | 6 % | 4 % | 83 % |
| Strong, always calm, every turning | 4.1 | 2,460 | 12.1 | 40 % | 16 % | 9 % | 83 % |
| Strong, mixes | 3.5 | 3,610 | 13.2 | 14 % | 1 % | 45 % | 75 % |
| Careless, mixes | 3.2 | 3,260 | 12.1 | 15 % | 2 % | 58 % | 50 % |

1. **A stash at every turning is no choice**: the planner takes 99 % of them, also when the turning burns twice the light. Its end must not always be worth it:
   hence stash or lean-to (**not measured yet**: a lean-to is worth the light only to a hurt party).
2. The weak player gains nothing from stashes (50 %; 58 % without turnings, today 63 %; chance at this size). To check: does the lean-to help them.

## No two stretches alike, a lean-to, and what the lantern shows (2026-12-25)
Owner: the small lean-to "sounds good" (try it); there must be **variety in the ways between camps**; asked how the lantern uncovers the map.

**Variety** (`paths.on=3`; the rule stays: long and calm, or short with foes). What changes from stretch to stretch: 4-6 calm stops; one bigger fight or two smaller
ones on the short way; where the ways cross (always at least once); 0-2 turnings (20/45/35 %), where, and stash or lean-to at the end. 3,000 drawn stretches had 559
different shapes, 3-8 routes mostly, the short way 2-3 legs, the longest 5-8, never more than 2 fights.

**Lean-to**: 4-8 HP and -8 stress to each hero, no light, no food, no ride home (the rest room of the estate; today never on the road). The "bigger" one adds 35 % of what is missing.

**The lantern and the map** (built so, `roadLook`), by the light bands:

| Radiant | Bright | Dim | Flickering | Pitch Black |
|---|---|---|---|---|
| ~4 stops ahead, everything | 2 stops ahead, everything | the next stops, no further | the next stops, the kind only (foes, a glint, a track) | only that ways lead out; a wisp may mislead, as today |

- What was once seen stays on the map. Oil uncovers more at once. A camp's rest gives only +10 light (at least 30, Dim), so **pouring oil at the camp shows the stretch ahead**.
- The camp is always a faint mark at the end. Today's Dim also hides the gold and the fit of a fight: keep.

Measured (40 campaigns each, lantern 2 x, ⚔⚔⚔ prize, both players see by the lantern as above; trips of weeks 1-25):

| | camps | gold | crests + busts | cut short | Krakonoš by week 60 |
|---|---|---|---|---|---|
| Strong: today * | 3.5 | 3,360 | 12.2 | 45 % | 93 % |
| stashes only | 3.7 | 3,290 | 11.4 | 34 % | 88 % |
| stash or small lean-to | 3.7 | 3,310 | 9.8 | 38 % | 70 % |
| stash or bigger lean-to | 3.6 | 3,140 | 9.7 | 39 % | 83 % |
| Careless: today * | 3.2 | 3,040 | 11.5 | 59 % | 63 % |
| stashes only | 3.4 | 2,940 | 11.0 | 49 % | 50 % |
| stash or small lean-to | 3.5 | 3,090 | 9.5 | 43 % | 50 % |
| stash or bigger lean-to | 3.6 | 3,110 | 9.6 | 44 % | 53 % |

1. **The careless player is slower, not stuck.** 60 weeks is where the simulation stops, the game has no such end. Run to 90 weeks: 83 % beat Krakonoš on the new ways (bigger
   lean-to), 78 % today; the median week is 59 against 47. Weaker fights, easier first 5 camps or a lantern of 1.5 x do not change the 60-week number (45-55 %).
2. **The lean-to helps neither player measurably.** The planner enters it when a hero is under 70 % HP (82-93 %) and never when healthy, but that is how its worth was written, not a finding.
   The bigger one was entered a little more often. Reason to have it: the turning is not always the same answer.
3. Stashes are still taken 98 % of the time when seen; the choice lies in the way, the dark and the lean-to, not in the stash itself.
4. The slower pace comes with fewer prizes (about 9.5 against 11.5 a trip) and fewer fights. If it should match today: a little more in the stashes. Not tried.
