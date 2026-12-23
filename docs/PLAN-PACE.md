# Plan: campaign pace (two options)

Status: **proposals, not built** (2026-12-23). Option A = the lord's hold (kept in mind), option B = the siege (recommended). Tested in the simulator on a scratch copy of the game; numbers are drafts.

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
