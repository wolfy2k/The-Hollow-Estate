# Plan: fun factor (less repetition, more challenge)

Status: **findings and ideas, nothing built** (2026-12-24). Owner's wish: not repetitive, challenging, fun. A strong player may finish early;
a weak one must get through without much frustration. The owner does not want to play-test: simulate, read play logs, judge.

## How it was measured
24 campaigns of 60 weeks (seeds 2001-2012, two players) on a scratch copy of the simulator with a recorder for every fight, crossroads and
curio, plus parts of one campaign read event by event. Not in the repo; to rebuild it: hook the start and end of `playFight` (`tools/sim/fight.mjs`)
and `pickBoard` (`tools/sim/road.mjs`), and replace the stubs `showEvent` / `expLog` with a printer.
- **careless** = `--can=player`, no worksites, start at Fit ratio <= .55, 30 % of moves random (any usable skill, any valid target).
  Use it as the weak player: the report's "slabý" never wears a trinket and is weaker than anybody (see `PLAN-PACE.md`, option D).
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
- **The honest start** (`PLAN-PACE.md`, option D, change 1) helps weak players but makes fights easier still: 74-83 % trivial against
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
