# How the fights got their shadows: less repetition, more challenge

**Built and in the game** (all six steps, 2026-12-24). The rules as they are: `docs/RULES.md` 16 and 21; decisions: `docs/DESIGN-FOES.md` (big attacks, kinds, regions, the open foe), `docs/DESIGN-ROAD.md` (wager; since
2026-12-25 it is the gambler's, met on the road, not at the fire). This file is history: why, what was tried and what was turned down. "Today" in it means the game before 2026-12-24;
the numbers actually in the game are in the last table. Owner's wish: not repetitive, challenging, fun. A strong player may finish early;
a weak one must get through without much frustration. The owner does not want to play-test: simulate, read play logs, judge.

## How it was measured
24 campaigns of 60 weeks (seeds 2001-2012, two players) on a scratch copy of the simulator with a recorder for every fight, crossroads and
curio, plus parts of one campaign read event by event. Not in the repo; to rebuild it: hook the start and end of `playFight` (`tools/sim/fight.mjs`)
and `pickBoard` (`tools/sim/road.mjs`), and replace the stubs `showEvent` / `expLog` with a printer.
- **careless** = `--can=player`, no worksites, start at Fit ratio <= .55, 30 % of moves random (any usable skill, any valid target).
  Use it as the weak player: the report's "slabý" never wears a trinket and is weaker than anybody (see `docs/PLAN-PACE.md`, option D).
- **strong** = `--can=player`, worksites, start at Fit ratio <= .6.
- *trivial* = the fight cost under 10 % of the party's HP (net of healing in the fight); *tense* = a hero at Death's Door or over 45 % lost.
- Limit: the bots flee when a hero is at Death's Door, so a narrow win is rarer here than for a person. Bots cannot feel fun.

## Findings
| | Careless | Strong |
|---|---|---|
| Fights per campaign (on the road) | 331 (81 %) | 340 (82 %) |
| Trivial fights | 74-83 % | 75-83 % |
| Tense fights, weeks 1-10 / 21-40 / 41-60 | 13 / 3 / 2 % | 11 / 4 / 1 % |
| Crossroads per campaign | 982 | 1029 |
| Walks to an empty crossroads | 30 % | 30 % |
| Crossroads with foes where every readable foes board says Comfortable | 89 % | 86 % |
| Weeks on the road / longest run of road weeks | 64 % / 15 | 64 % / 19 |
| Kinds of foes met by week 10 / 20 / 40 | 23 / 28 / 30 | 23 / 28 / 32 |

- **Easy fights waste the skills:** the strong Knight uses Oathblade for 76 % of moves, the Witch Ice Shard 83 %.
- **Deeper is not different:** from Camp 6 on `TUNE.exterior.comp` has one row, a flat random pool; only the multipliers grow.
- **Foes do not work together:** each has 2-3 skills and `nextSkillOf` picks one at random; none protects, heals or calls another.
- **Numbers alone do not help.** Tried: camps every 3-4 crossroads, one fight per stretch, tougher and more foes, more loot, camp rest 12-18 HP,
  with riskier starts (ratio .75): still 45-52 % trivial, while fights lost or fled rose from 17-32 % to 23-48 %. Regional pools: no better.
- **The honest start** (`docs/PLAN-PACE.md`, option D, change 1) helps weak players but makes fights easier still: 74-83 % trivial against
  60-73 % for a player who starts from the best camp and steps back after a bad run. Not built; add it only together with better foes.
- Boss fights are good already (the Perkmistr: 12 rounds, a hero at Death's Door), but there are 3 in about 330 fights.

## Ideas, best first
1. **Foe teams.** Foes with roles: the Rime Sentinel shields whoever stands behind him, the Hearth Hag heals, the Permoník calls for help.
   The new skills hold the answers (pull, stun, mark, guard). Groups put together on purpose, and it must be visible who protects whom.
2. **A shorter road where every stop counts:** fewer empty crossroads and easy fights, the rest pay more.
3. **Each part of the road has its own foes and one rule** (wolves hunt the weakest, miners put out the light), from foes that exist.
4. **Real choices at crossroads:** a hard fight for a sure trinket, or a safe path that costs light.
5. **Named foes to hunt:** now and then a notice for one special foe with its own trick, to break up the road weeks.

Order: 1, then 2. First a prototype in the simulator, judged by: fewer trivial fights, more fights that are close but won, no single skill
above about half of a hero's moves, the careless player still beats Perkmistr and mostly Krakonoš.

# Agreed design: shadows (2026-12-24)
Foes that help each other (idea 1) were tried and dropped by the owner as too complex. Instead: every foe acts on its own, a little smarter, and belongs to one of four kinds.

| Kind | Big attack | Who (in the test) |
|---|---|---|
| Winds up | a heavy blow: the front two ranks, or everyone (miner, mold, cook, polednice) | hulk miner revenant knight warden footman polednice cook mold |
| Hunts | the most wounded hero, in any rank | wolf hound gnawer doll cert ghoul leech |
| Frightens | a lot of stress for the most stressed hero | widow shade bride spinner dancer permonik |
| Drags | throws a hero to the other end of the line | vodnik marionette peddler ratcatcher herbwife |

The Hollow Servant has no kind. Bosses, boss rooms and the alpha stay as they are.
- **Timing:** now and then a foe spends its turn casting a **shadow** instead of attacking; the big attack lands on its next turn, in the next round. At least one hero always acts in
  between. Stunning or killing the foe breaks it; guard, block, healing and calming soften it. One shadow at a time, only when it has somebody to threaten. Ordinary attacks are not
  announced at all (today's small labels go).
- **Look:** the light sinks for a moment, and when it returns the foe's own soft, half-transparent shadow stands on the wall (Winds up, Frightens), in the mist (Hunts) or on the floor
  (Drags). The shadow never slides or grows. When it is broken the lantern swells once. The hero who is meant has a dull red plate edge and a small red icon: hammer, claws, eye, hook.
  Bright light shows shadow and icon; dim light only that something is coming; in the dark there is no warning.
- **Smarter foes:** no attack that would do nothing new, no skill twice in a row when there is a choice, targets by kind, never idle (a weak blow instead), never a hero at Death's Door on purpose.

## Test (new campaigns, seeds 4001+, 60 weeks; careless 16 / strong 12 campaigns each)
The players now flee only when a fight is really going badly (before: at the first hero at Death's Door), so today's column differs a little from "Findings".

| Careless / strong | Today | Smarter foes | + four kinds | + sturdier foes and a breather | + shorter road |
|---|---|---|---|---|---|
| Trivial fights | 78 / 80 % | 79 / 76 % | 77 / 77 % | **55 / 52 %** | 39 / 45 % |
| Lost or fled | 2 / 1 % | 1 / 1 % | 3 / 2 % | 5 / 4 % | 10 / 8 % |
| Close but won | 3 / 2 % | 1 / 1 % | 2 / 1 % | 4 / 3 % | 6 / 3 % |
| Same skill as the turn before | 42 / 40 % | 42 / 40 % | 38 / 35 % | 38 / 36 % | 39 / 35 % |
| Heroes lost (median) | 3 / 3 | 1 / 1 | 2 / 1 | 3 / 1 | 4 / 1 |
| Perkmistr, week | 30 / 26 | 29 / 26 | 29 / 28 | 29 / 27 | 33 / 28 |
| Krakonoš beaten (careless of 16, strong of 12) | 10 / 11 | 15 / 12 | 14 / 10 | 12 / 12 | 8 / 10 |

- Sturdier: road foes x1.5 HP, location foes x1.2; breather: after a won fight each hero gets back 70 % of the HP that fight cost. Without the breather sturdier foes slow the careless player down.
- Sturdier foes and breather **without** the kinds: 54 / 56 % trivial, 42 → 41 % repeats. So sturdiness makes fights harder; the kinds make them worth thinking about.
- **Answering pays:** same fights, a player who reads the shadows loses 27 % HP and 4-5 heroes per 100 fights, one who ignores them 31 % and 8-9. First button: 52 % and about 43.
- About 1.2 shadows a fight, two fights in three have one; half of the attacks land, a third of the foes die first, a sixth are stunned.
- Not solved: the Knight still uses Oathblade for about 75 % of his moves. Krakonoš numbers move by several campaigns between seeds.
- Settings: `docs/proto-fun/rules-omens.js`, windFront 1.6, windAll .95, hunt 2.6, dread 34, drag 1.3, chance .4, hp 1.5, locHp 1.2, recover .7.

# More ideas, tested on top of the agreed design (2026-12-24)
Scope set by the owner: only the game **up to Krakonoš's fall**; what comes after him is another topic. What was taken from it: "The final plan" below.

**Where it is still flat** (20 campaigns with the agreed design): up to Perkmistr nearly every week brings something new (1-9 % do not). Between Perkmistr and Krakonoš (12-15 weeks,
about 45 % of all fights) 70-73 % of weeks are road weeks and 16-25 % bring nothing new. About half of the fights stay easy, 29 % of crossroads are empty.

| Idea | Result (10 campaigns per player and variant; the first two and the wagers also 40 careless campaigns) |
|---|---|
| **Road regions:** from Camp 3 each stretch has mostly foes of one kind | Works. Kinds of foes met between Perkmistr and Krakonoš 24 → 29. In the agreed design "drags" never appears there (0-1 % of shadows); with regions about a quarter. Knight's most used skill 78 → 71 %. Same difficulty |
| **A spoiled attack leaves the foe open:** the next hit on it is a sure crit (stunned, or the blow taken by a guard) | Harmless, about 0.3 times a fight. The computer players do not change how they play for it, so its worth is only the feeling |
| **Wagers at the fire:** once a trip, stake what the camp paid (no oil / first fight in 4 rounds / win a hard fight / all above 70 % HP) | Balanced enough: strong takes 88 %, wins about 75 %; careless wins 71 % of random ones; +3,000-6,000 g up to Krakonoš, a little too generous. Deaths and bosses unchanged. Tension cannot be simulated |
| **Rhythm:** +25 % damage when a hero switches skill | Rejected. Repeats 37 → 31-34 %, but more easy fights (52-55 → 58-60 %) and the Knight does not change |

- Krakonoš, careless, 40 campaigns each: agreed 34, regions + open 33, with wagers 31: no difference that matters. Groups of 8-10 campaigns swing between 2 and 10 wins: do not trust them.
- **The Knight's repetition is his kit:** three of his four skills rest or run out, only Oathblade is always ready. Executioner's Arc instead of Radiant Ward: 76 → 71 %. The computer player hardly
  ever uses Stand Behind Me (3 % of his turns). He needs a fix of his own.
  **Fixed 2026-12-28:** Lantern Bash marks (45 % stun, rests 1 round) and Stand Behind Me strikes back (30 % strength); measured in `docs/BALANCE-DATA.md`.
- **None of these ideas makes easy fights rarer.**

## Owner's decisions (2026-12-24)
- **In the plan:** the spoiled attack that leaves the foe open, and the wagers at the fire. New foes and kinds come in one after another, without announcing them.
- **The breather:** the owner doubts it. Measured with regions and open foes, careless player (campaigns pooled over seed groups):

| | Krakonoš beaten | Easy fights |
|---|---|---|
| Sturdier foes, no breather | 8 of 30 | 60 % |
| No breather, the camp fire heals 24-32 HP instead of 4-8, foes grow sturdier up to Camp 20 | 22 of 38 | 60-64 % |
| Breather 70 % | 33 of 50 | 50-51 % |
| Breather 70 %, foes grow sturdier up to Camp 12 | 15 of 18 | 56 % |
| Today's game | 16 of 20 | 77 % |

  Without the breather the party carries every wound on, goes home sooner and starts lower, so its fights end up *easier*, and the Steward falls weeks later (19-21 instead of 15).
- **Not tested:** bringing the four kinds in one by one. Suggested: "winds up" from Camp 1, then with the regions: hunts (Camp 3), drags (6), frightens (12). The camp's line "New foes: ..."
  (`campArrivalFx`) would go; only the very first shadow gets one sentence.

# The final plan (2026-12-24)
The owner chose **the camp fire instead of the breather**. All parts together, measured up to Krakonoš on new campaigns (seeds 11001+; careless 30, strong 20):

| Careless / strong | Today | The plan |
|---|---|---|
| Easy fights, whole way | 77 / 75 % | 62 / 62 % |
| Easy fights, Perkmistr to Krakonoš | 82 / 77 % | 65 / 58 % |
| Lost or fled | 2 / 2 % | 6 / 6 % |
| Same skill as the turn before | 41 / 43 % | 37 / 36 % |
| Knight's most used skill | 79 / 78 % | 69 / 69 % |
| Kinds of foes met, Perkmistr to Krakonoš | 24 | 29 |
| Steward / Perkmistr / Krakonoš, week | 16, 32, 43 / 16, 28, 38 | 18, 32, 46 / 15, 28, 40 |
| Krakonoš beaten in 60 weeks | 19 of 30 / 19 of 20 | 17 of 30 / 17 of 20 |
| Heroes lost (median) | 5 / 1 | 3 / 1 |

**Settings:** foes x1.5 HP on the road and x1.1 in locations, growing in evenly up to Camp 12; the fire gives back 75 % of what each hero is missing (on top of today's rest);
kinds of big attacks from Camp 1 (winds up), 3 (hunts), 6 (drags), 12 (frightens); regions; an open foe; one wager a trip (noOil pays half). Big attacks as in "Agreed design".
- With the breather easy fights were rarer still (50-56 %); the owner knows and prefers the fire.
- The careless player earns about a quarter less a week and makes 3 camps a trip instead of 4, without being slowed at the bosses by more than the noise.

**Order of building:** 1. rules, icons and the four finished shadows; 2. smarter foes, kinds one after another, regions; 3. the open foe; 4. sturdier foes and the fire together;
5. phone layout and the other shadows; 6. wagers at the fire (a sketch first).
**Built (2026-12-24):** all six (phones measured only on a slowed-down processor, never on a real phone); wagers: `docs/DESIGN-ROAD.md`; rules in `docs/RULES.md`.

## The built game, measured (`npm run sim -- fun`, 60 campaigns per row and seed group; "before" = no shadows, regions, sturdier foes or fire)
| | Before | The plan's numbers (x1.5 HP from Camp 12, fire 75 %) | **In the game** (x1.35 from Camp 18, fire 90 %) |
|---|---|---|---|
| Careless: Krakonoš beaten in 60 weeks | 93 of 120 | 55 of 120 | **74 of 120** |
| Careless: in 80 weeks | 55 of 60 | 37 of 60 | **44 of 60** |
| Strong: in 60 weeks | 53 of 60 | 51 of 60 | **51 of 60** |
| Easy fights, careless / strong | 73-76 / 76 % | 61 / 64 % | **64 / 66 %** |
| Same skill as the turn before | 42-44 % | 36-38 % | **38-40 %** |
| Knight's most used skill | 82-84 % | 68-70 % | **69-70 %** |

- The prototype's 30 campaigns hid that its numbers held the careless player back (19 against 17 of 30); 60 and more showed it: his wounds add up and he calls the carriage before the camp.
  So the numbers were softened. He is still slower than before the change, not stuck.
- Tried and not used: Fit words that count the sturdiness (he starts too low: 0 of 60), +20 % camp pay (35 of 60), rarer shadows (32-34), no second fight on a stretch (36). Fewer ambushes
  (.3 to .15) on top of today's numbers: 42 of 60 against 36, an option if the road still feels long.
