# Plan: campaign pace (four options)

Status: **proposals, not built** (2026-12-23; still so on 2026-12-30). What came instead of option D, change 1: the picker still opens at the best camp, but warns and offers the furthest
fair one; since 2027-01-01 it recommends a start at a Fit ratio of .6 (`advisedStart`), close to change 1. All numbers here are older than the reworked heroes, the stronger Krakonoš, the new road and the stress of ×1.3: measure again before deciding
(today's pace: `docs/BALANCE-DATA.md`). `bossOwn` is gone; a boss's strength is his own `hp` / `dmg` in `ENEMIES`. Option A = the lord's hold (kept in mind), option B = the siege,
option C = wounds + siege, option D = existing numbers only, no new system (at the end; its change 1 was the recommended one, and the warning now does part of that job). Tested in the simulator on a scratch copy of the game; numbers are drafts.

## The problem, measured
48 campaigns of 80 weeks per player. *Strong* = everything the bot can do; *typical* = trinkets and items, no tactics or worksites;
*weak* = none of these.
- **Strong players:** Perkmistr falls in week 29, Krakonoš in 43 (targets 35-40 and 55-60). They win nearly every quest at the first try, the same
  four heroes make 92 % of all marches and come home at 75 % HP, healed for free. Nothing they do in between matters for the boss.
- **Weak players:** a lost boss fight costs about two trained heroes and nothing is gained by it. 9 of 48 ever beat Krakonoš.

## Option A: the lord's hold
Every lord has a **hold** on his land, 100 % when it is found. It scales his HP and damage in the boss fight. It falls by:
- a won quest in his location: −6 %,
- a beaten **hunting party**: −3 %. These are the roadside ambushes: while a lord lives, 60 % of road stretches have one (today 20 %),
- a lost fight against him: −50 % × the share of his HP the party took ("wounds last").
One lord hunts at a time: the next one only after the one before has fallen. The boss can be fought at any hold once his quest is posted.

| Draft number | Steward | Perkmistr | Krakonoš |
|---|---|---|---|
| HP and damage at hold 100 % / 0 % | ×1.15 / ×.75 | ×1.8 / ×.55 | ×2.2 / ×.42 |
| `bossOwn.fit` (so the difficulty word tells the truth) | .7 | 1.1 | 1.4 |

With it, replacements catch up faster: `shop.gearLevelMult` [.35,.5,.7,1], `quests.catchUpXp` 2.

## Result
Median week, and how many of 48 campaigns got there. "Lost" = tries at the last two bosses that failed.

| | Player | Perkmistr | Krakonoš | Lost | Wipes there |
|---|---|---|---|---|---|
| Today | strong | 29 (48) | 43 (42) | 8 of 98 | 8 |
| | typical | 34 (46) | 48 (36) | 17 of 99 | 15 |
| | weak | 55 (33) | - (9) | 32 of 74 | 27 |
| **Hold, −3 % per party** | strong | 37 (48) | 50 (48) | 6 of 102 | 3 |
| | typical | 38 (47) | 53 (44) | 9 of 100 | 5 |
| | weak | 48 (38) | - (12) | 24 of 74 | 13 |
| Hold, −4 % per party (quest −7 %) | strong | 34 (48) | 45 (46) | 2 of 96 | 0 |
| | typical | 36 (48) | 49 (44) | 3 of 95 | 1 |
| | weak | 45 (43) | - (16) | 21 of 80 | 13 |

How much one hunting party weakens the lord is the pace dial.

## What did not work
- **More ambushes alone** (up to 90 % of deep stretches): strong 30 / 44, no change. Each is one more won fight with gold and XP.
- **Wounds that last between weeks** (10 % healed after a march, 35 % at rest): Perkmistr still week 30; the party waits on easy roads.
- **A slower quest calendar:** works (35 / 52), but it is only waiting: quiet weeks 1 in 10 -> 1 in 5. Refused by the owner.
- **A deeper Summit** (camp 24 or 27): nobody beat Krakonoš. **Less road gold:** the strong hardly slowed, the others fell behind.
  **Dearer top gear, slower levels:** hurt the weak more than the strong.

## Watch out
- A player who charges the boss again and again at full hold loses hero after hero (typical bot, tries at any difficulty: 13 of 16 beat Perkmistr,
  2 of 16 Krakonoš, median 27 dead). The hold and the word *Brutal* must be loud before he enters.
- About 0.4 more fights per camp. Hunting parties need their own look and words, or they read as "more of the same".
- Krakonoš still falls before week 55 for the strong player.

## Where it would show
Hold bar on the location's card, the boss quest and the road map; "hunting party" banner and foes of that lord on the road;
"Perkmistr's hold: 64 % -> 61 %" after the fight and in the trip summary; one sentence the first time.

# Option B: the siege
Asked to keep exploring, 2026-12-23. The last two lords are too much for one party, and what is done to them stays done.
- **Withdraw:** the party may leave the boss fight (the usual flee roll). The trip ends; everyone alive comes home.
- **Wounds stay:** the lord keeps his wounds and does not heal between assaults; guards who fell stay dead.
- **The four who fought him rest one week,** so either a second party goes, or the week is spent elsewhere.
- Draft numbers: boss HP x2.6 (Perkmistr), x3 (Krakonoš). The Steward stays one ordinary fight.
- **Help for the second party:** a fallen hero's weapon and armour come home one level lower (two after a wipe); `shop.gearLevelMult`
  [.35,.5,.7,1]; `quests.catchUpXp` 2.

Median week (campaigns of 48 that got there):

| Player | Perkmistr today | siege | Krakonoš today | siege | Heroes lost today | siege | Assaults per lord |
|---|---|---|---|---|---|---|---|
| strong | 29 (48) | 33 (48) | 43 (42) | 51 (48) | 4 | 2 | 3-4 |
| typical | 34 (46) | 39 (47) | 48 (36) | 58 (46) | 5 | 3 | 5-6 |
| weak | 55 (33) | 50 (41) | - (9) | - (19) | 12 | 8 | 6-9 |

Wipes at the two lords: 50 today, 0 with the siege (144 campaigns each).

Checks (24 campaigns each):
- **The help without the siege:** strong 27 / 38, so the siege itself adds about 5 and 10 weeks; weak beat Krakonoš 9 of 24, wipes stay.
- **A bold party** (withdraws only after a death or under 20 % HP): strong 30 / 49 in 2-3 assaults, 4 dead; weak beat Krakonoš 4 of 24, 11 dead.
  Withdrawing in time is the skill this rewards.

What did not work on the way:
- **Guards who come back, or a lord who heals 6-10 % a week:** 5-16 assaults per lord, a grind.
- **Wounded heroes miss a week** (home under 50 % / 65 % HP): strong 31 / 47 and 35 / 50, but weak beat Krakonoš 2 of 24.
- **Gear of the dead comes home, alone:** weak beat Perkmistr 22 of 24, strong not slowed.

Watch out:
- Average and weak players need many assaults: cap the grind (fewer HP, or each assault also costs him damage) if 5+ feels long.
- The same four heroes still do most assaults; the second party is optional, not forced.
- Perkmistr falls about two weeks before the target for the strong player.
- To show: his wounds and dead guards on the quest card, a Withdraw button that says what it costs, "Resting after the assault" on heroes.
- A and B can be combined; not measured.

# Option C: wounds + siege
The owner liked "badly hurt heroes miss a week" and asked whether the bot, not the rule, was at fault. Mostly it was.

**What the bot did wrong:** it turned home only once somebody was nearly dead, carried food home past wounded heroes, and marched without a healer
when the healer was hurt. Taught two lessons (turn home at a camp under 70 % HP and feed the hurt before leaving; always take a healer), it plays
today's game about as well as before, and the rule alone no longer hurts the weak (Perkmistr 10 of 16 with and without it). A third lesson,
"take a green hero on every road trip", was bad play: strong 42 / 72 in today's game.

**The rule:** a hero who comes home under 50 % HP misses one week, under 20 % two weeks. The lord keeps his wounds and dead guards too (option B),
boss HP x2 (Perkmistr), x2.2 (Krakonoš), and B's extra "the four rest a week" is dropped: their wounds decide. B's help for the second party stays.

Median week (campaigns of 48 that got there), the taught bot everywhere; so "today" differs a little from the tables above:

| Player | | Today | Wounds + help | Wounds + siege + help |
|---|---|---|---|---|
| strong | Perkmistr / Krakonoš | 28 (48) / 39 (47) | 28 (48) / 41 (47) | 32 (48) / 49 (48) |
| typical | | 30 (47) / 46 (43) | 37 (48) / 66 (35) | 42 (47) / 62 (41) |
| weak | | 64 (30) / - (11) | 64 (34) / - (10) | 52 (40) / - (19) |
| all | wipes at the two lords | 48 | 79 | 0 |
| weak | heroes lost | 13 | 13 | 6 |

Heroes used against one lord: 4 today, 6-7 here. Assaults per lord: strong 3-4, typical 4-6, weak 6-9.
Weeks with nothing new: strong 3 % -> 11 %, typical 16 % -> 17 %, weak 42 % -> 30 %.

Also measured:
- **Line at 65 % HP:** with the siege strong 34 / 50, but typical 46 / 68 and weak beat Krakonoš 9 of 48. 50 % is the better line.
- **Line at 65 % HP, no siege:** first 16 campaigns looked superb (weak beat Krakonoš 12), the next 24 did not (7): do not trust 16.
- **Sanitarium beds that heal wounds for gold:** strong back to 28 / 39, weak beat Krakonoš 2 of 16: buying the wound off kills the rotation.
- **More ambushes on top (no siege):** at 65 % typical 53 / 73 and no weak campaign of 16 beat Krakonoš; at 50 % close to no ambushes.

Watch out: the strong player still beats Perkmistr about three weeks before the target; the average player becomes the slowest-changed (Krakonoš week 62).
To show: a wound mark and "back in 1 week" on the hero, a warning line on the HP bar during the trip, and the same line in the trip summary.

# Option D: only existing numbers (honest start + a kinder Death's Door)
New goal from the owner (2026-12-23): no new system; a strong player may finish early; a weak one must get through without much
frustration; still a challenge. 80-week campaigns on a scratch copy, new skills, 30 % ambushes, healer bot. Not built.

## What is wrong
- **The game suggests a start that is too high.** `UI.startCamp=pathBest()` (`js/embark.js`) offers the best camp ever reached. A weak bot
  that takes it reaches no camp in 63 % of its road runs, loses 20 heroes, beats Perkmistr in 2 of 32 and Krakonoš in 0 of 32. Even the
  strong bot then loses 13 heroes and beats Krakonoš in 7 of 24.
- **The word is too kind.** `roadFitAt` rates the first foes, not the run. A weak bot that trusts "Comfortable" still reaches no camp in
  46 % of its runs (Krakonoš 0 of 32). By Fit ratio, start 7-12, weak player: .5-.6 = 14-15 % of runs without a camp, .6-.65 = 27 %,
  .65-.75 = 44 %. "Comfortable" ends at .85. From the village edge the same ratios are harmless (4-9 %).
- **A loss is not made good.** A trained hero with gear is worth about 10,000 g, a weak player earns about 1,900 g a week.

## The change
1. **Start:** the picker opens at the highest camp with a Fit ratio of at most .55 (the best camp stays one tap away), and for a start camp
   the word is graded more strictly (Comfortable to about .6, Fair to .7, Hard to .85; the village edge keeps today's bands).
2. **Death's Door:** `stress.ddDeathHit` 34 -> 25, `stress.ddDeathDot` 25 -> 10. Close calls stay as frequent; more heroes survive them.

## Result (32 campaigns each; start = what the picker offers)
| | Weak: today | Weak: 1 only | Weak: 1 + 2 | Typical: 1 + 2 | Strong: 1 + 2 |
|---|---|---|---|---|---|
| Steward, week | 55 (20 of 32) | 18 (32) | 18 (32) | 17 (32) | 16 (32) |
| Perkmistr, week | - (2 of 32) | 33 (30) | 31 (31) | 30 (32) | 29 (32) |
| Krakonoš, week | - (0 of 32) | - (12) | 59 (23) | 47 (31) | 41 (32) |
| Heroes lost | 20 | 8 | 4 | 3 | 1 |
| Weeks weaker than before | 55 % | 33 % | 24 % | 10 % | 5 % |

With 20 / 5 instead of 25 / 10: weak 27 of 32 at Krakonoš (week 54), 3 lost. Change 2 without change 1 (a bot that picks its start at .65):
weak 14 of 32 against 6 of 32 today.

## Correction: the weak bot was too weak (owner's doubt, 2026-12-23)
The "weak" bot never wears a trinket, uses a bandage, works a curio or picks a stun, guard or combo on purpose, in 80 weeks; the "today"
column above adds a player who never steps back from the best camp. Nobody plays like that. Same bot, stepping back 2 camps after a run
that lost a hero or reached no camp (24 campaigns each): Krakonoš 7 of 24; with trinkets 17, with items 8, with curios 10, with tactics 9.

A believable weak player does all of it, has no worksites and makes a share of the moves at random (64 campaigns each, Death's Door as today):
| | Every third move random: today | honest start | Every second move random: today | honest start |
|---|---|---|---|---|
| Perkmistr beaten | 60 | 61 | 53 | 61 |
| Krakonoš beaten | 39 | 51 | 28 | 42 |
| Heroes lost | 7 | 3-6 | 10-14 | 7-8 |
| Weeks weaker than before | 25-31 % | 15-24 % | 35 % | 19-25 % |

So change 1 is enough; change 2 is not needed (owner does not like it either). The report's weak player is this one since 2026-12-27.

## What did not work
- More gold, cheaper gear, more catch-up XP, more HP from camp rest and food, fewer ambushes: within the noise for a weak player.
- Later foes that hit harder (`combat.foeSkill.dmg` .02 and .026), meant to test the strong: the strong bot lost no more heroes, the weak
  one fell back to 10 and 14 of 24 at Krakonoš.
- Softer last bosses (`bossOwn.dmg` 2.0 / 1.6): helps a little, much less than change 2.

## Watch out
- The bots never learn: a person who keeps failing at the best camp would step back sooner than "today" says.
- The strong bot loses 0-1 heroes instead of 1-2 (target 4-8). No number tried here tests it without hurting the weak one.
- Hardest quests for a weak player after the change: Krakonoš 74 % won, The Wolf Road 78 %, Before the Storm 80 %, The Deep Winter 82 %.
