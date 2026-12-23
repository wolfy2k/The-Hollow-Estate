# Plan: heroes and skills, redefined

Status 2026-12-23: **proposal, nothing in the game has changed.** Waiting for the owner's decisions (last section).

## 1. Verdict

The skills are not badly tuned, they are badly *structured*. Most turns have one obvious answer, and the strongest way to play is to stall.
Changing numbers cannot fix that. The proposal keeps ranks, stress, Death's Door, the classes and most skill names, and changes what the skills *do*:

- **Every hero gets one job** no other hero does as well.
- **3 skills at Level 1, a 4th at Level 3**, picked from two that pull the hero in different directions.
- **Five shared rules** give the player something to decide: limits, combos, protection, block and numbers that grow.

## 2. What is wrong today

Measured with a fast copy of the combat rules, checked against `npm run sim -- fights` (12 pairs of rows, HP lost within 0-2 points).
Three players: **first button** (first usable skill, first foe), **sensible** (weighs each skill for this turn), **strong** (plays every option forward in random futures).

| Starting party, HP lost per fight (rounds) | First button | Sensible | Strong |
|---|---|---|---|
| Level 2, after camp 5 | 27% (5.7) | 23% (5.1) | **5% (12.9)** |
| Level 3, after camp 10 | 39% (7.1) | 31% (6.1) | **12% (15.3)** |
| Level 4, after camp 20 | 31% (6.5) | 26% (5.6) | **10% (13.8)** |

1. **Thinking hardly pays.** Choosing skills sensibly saves 4-8 points of HP over pressing the first button.
2. **Stalling pays hugely.** Heals and stuns have no limit, so the strong player drags the fight to 13-15 rounds and walks away nearly whole.
   That also undermines the road, which is built on wounds adding up.
3. **Healers only heal.** With all five skills open, the strong player's Cantor presses Mending Hymn on 64% of turns, the Nun Turn the Glass on 60%, the Pilgrim one of two heals on 61%.
4. **16 of 60 skills are close to dead** (8% of turns or less in both test runs): Hold the Line, Hook & Drag, Last Rites, Heartfreeze, Incendiary, Dirge of Frost, Sanctuary,
   Antler Gore, Rut Call, Pavise Wall, Cross-Staff, Bloodglass, The Last Hour, Crown of Thorns, Cinder Rain, Reel In.
5. **Self-buffs lose damage.** Crown of Thorns costs a whole attack and gives +30% on *one* attack. Rut Call costs one and gives +25% on two.
6. **There is no tank.** Foes pick targets at random or by lowest HP. The Knight and the Hussite take 28-29% of the blows, barely more than an even share among four. Nothing lets them stand in the way.
7. **Heroes do not work together.** The only link is Mark (+25% damage from everyone), and a mark that deals no damage needs about four more hits on the same foe to earn back its turn.
8. **The classes repeat each other.** 7 of 12 have a stun, 6 a bleed, 6 a heal, 10 of the 60 skills are plain attacks.
9. **Bleed, blight and heals fade.** They are fixed numbers: a full 3x3 bleed is worth 82% of a weapon hit on a new hero and 30% at Level 6. Mending Hymn falls from 19% to 15% of a front hero's HP.
10. **The back line runs dry.** A last foe always stands in rank 1, where Crossbow Bolt, Ice Shard, Harpoon Throw and Bloodglass cannot reach. In the starting party a quarter of all turns against the last foe have no attack to use.
11. **Two faults in the rules, whatever we decide:**
    - The stun chance on screen ignores the foe's resistance. Lantern Bash says 65% on Krakonoš; the real chance is 5%.
    - A foe can be stunned again every round. Winter's Grasp alone takes 42% of a lone Frost Ghoul's turns.

## 3. The shared rules

| Rule | What the player sees | Why |
|---|---|---|
| **Limits** | Healing and calming skills have **uses per fight** ("2 left"). Stuns, area attacks and big blows **rest** 1-3 rounds ("ready in 2"). The basic attack is always ready. | Ends stalling; the best button changes from turn to turn |
| **Combos** | A skill hits harder on a foe that is **marked, bleeding, stunned** or **under half HP**. The card glows when a target qualifies. | Heroes set each other up; order and party matter |
| **Protection** | **Guard**: blows aimed at one ally hit the guard. **Taunt**: foes that can reach him must strike him. Neither stops an attack on everyone. | Foes already announce what they will do; now there is an answer |
| **Block** | The next blow on this hero does half damage; stays until used. | Replaces small defence buffs nobody can feel |
| **Growing numbers** | Bleed and blight are a share of the hero's weapon hit, heals a share of the target's HP. Cards still show plain numbers. | Skills keep their worth from Level 1 to 6 |

Smaller repairs that come with them: a stunned foe is **Dazed** until the end of the next round (cannot be stunned again, still counts as stunned for combos);
effects last a number of the target's *own turns*, so "2 rounds" stops meaning one; every hero has an attack that reaches a lone foe from their home ranks.

## 4. Levels

- **Level 1: three skills**, always the same three: a basic attack, the class's own trick, and an answer to trouble. A new player learns 12 cards for a party, not 16 chosen from 20.
- **Level 3: the fourth skill, one of two.** The hero page shows both; swapping is free in the village, as the kit is today. In four simulated campaigns the main party reached Level 3 in week 6, 7, 7 and 11, before the Steward (week 17-18).
- Veterans from the Stagecoach arrive with the fourth skill already open, which makes them worth their price.
- The old "bring 4 of 5" choice goes away; the Level 3 choice replaces it with a clearer one.

## 5. The heroes

`x1.0` = share of a normal weapon hit. `35% x3` = share of a weapon hit per turn, for three turns. Ranks: from › to. **Bold** = new or doing something new.

### Lantern Knight: the bodyguard (ranks 1-2)
Today: a Knight who cannot protect anyone.
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Oathblade | 1-2 › 1-2 | x1.0 | |
| L1 | Lantern Bash | 1-2 › 1-2 | x0.5, stun 70% | rests 2 |
| L1 | **Stand Behind Me** (was Hold the Line) | 1-3 › ally | Guards the ally for 3 rounds; himself +20 PROT and one Block | rests 2 |
| L3 | Radiant Ward | 1-3 › ally | Heal 18%, −8 stress | 2 uses |
| L3 | **Executioner's Arc** | 1-2 › 1-2 | x0.95, **+80% on a foe under half HP** | rests 1 |

### Hussite Flailman: the wall (ranks 1-2)
Today: the toughest hero, and foes ignore him.
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Flail Blow | 1-2 › 1-2 | x1.0 | |
| L1 | **To the Wagons!** (replaces Ringing Skull) | 1-2 › self | Taunt for 3 rounds, +25 PROT for 2 turns | rests 2 |
| L1 | Over the Shield | 1-2 › 1-3 | x0.75, −20 PROT for 3 turns: opens armoured foes and bosses for everyone | |
| L3 | **Pavise Wall** | 1-2 › party | One Block for every hero: the answer to "strikes all" | rests 3 |
| L3 | Chalice Oath | 1-3 › party | −9 stress | 2 uses |

### Antler Reaver: the bruiser who feeds on bleeding foes (ranks 1-2)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Splitting Chop | 1-2 › 1-2 | x1.15, less accurate | |
| L1 | Bearded Hook | 1-2 › 1-3 | x0.6, bleed 35% x3 | |
| L1 | **Hart's Hunger** | 1-2 › 1-2 | x0.9; **on a bleeding foe he heals 16%** | rests 1 |
| L3 | Antler Gore | 1-2 › 1-2 | x0.8, shoves back 2 (stun removed) | rests 2 |
| L3 | **Rut Call** | 1-2 › 1-2 | An all-in blow, **x1.9**, then −20 PROT for himself | rests 2 |

### Grave Warden: the reaper with the long reach (ranks 1-3)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | **Halberd Sweep** | 1-3 › **both 1 and 2** | x0.72 each | |
| L1 | Hook & Drag | 1-3 › 2-4 | x0.7, pulls 2 forward, into the sweep | rests 1 |
| L1 | **Reaping Arc** | 1-3 › 1-2 | x0.95, **+70% on a foe under half HP** | rests 1 |
| L3 | Grave Chill | 2-4 › 1-3 | x0.45, blight 35% x3 | |
| L3 | Last Rites | 2-4 › ally | −24 stress | 2 uses |

### Frost Witch: control, then shatter (ranks 3-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | **Ice Shard** | 2-4 › any | x0.9, **+50% on a stunned foe** | |
| L1 | Winter's Grasp | 2-4 › 1-3 | x0.4, stun 65% | rests 2 |
| L1 | Whiteout | 2-4 › all | x0.35, −15 ACC for 2 turns | rests 2 |
| L3 | Rime Armour | 2-4 › ally | +30 PROT for 3 turns | |
| L3 | **Heartfreeze** | 3-4 › any | x1.2, **+90% on a stunned foe** | rests 2 |

### Plague Alchemist: rot now, cash it in later (ranks 2-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Acid Flask | 2-4 › 1-3 | x0.5, blight 40% x3 | |
| L1 | Noxious Cloud | 2-4 › all | x0.25, blight 20% x3 | rests 2 |
| L1 | **Catalyst** (replaces Dissection) | 2-4 › any | x0.6, **and all blight left on the foe strikes at once, x1.7** | |
| L3 | **Stimulant** | 2-4 › ally | Heal 12%, **cures bleed and blight**, +25% damage for 2 turns | 3 uses |
| L3 | **Incendiary** | 2-4 › **both 2 and 3** | x0.6 each, bleed 25% x3 | rests 2 |

### Wolf Hunter: one target, followed to the end (ranks 3-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | **Crossbow Bolt** | 2-4 › any | x0.9, **+40% on a marked foe** | |
| L1 | Mark Prey | 2-4 › any | **Now also hits, x0.4.** Mark, −12 dodge for 3 turns | rests 1 |
| L1 | Snare Shot | 2-4 › 1-2 | x0.6, shoves back 2 | rests 2 |
| L3 | **Kill Shot** (replaces Field Dressing) | 3-4 › any | x1.3, **+80% on a marked foe** | rests 2 |
| L3 | **Broadhead** (replaces Knife Work) | 2-4 › any | x0.7, bleed 35% x3: feeds the Reaver, the Nun and the Harpooner | |

### Cantor: the healer of one, the calm of all (ranks 3-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Chastise | 2-4 › 1-3 | x0.85, mark: a real attack for the turns between heals | |
| L1 | Mending Hymn | 2-4 › ally | Heal 26% | 3 uses |
| L1 | Bell of Dawn | 2-4 › party | −9 stress | 2 uses |
| L3 | Dirge of Frost | 2-4 › any | x0.6, −35% damage for 2 turns: the answer to "heavy blow" | |
| L3 | **Sanctuary** | 2-4 › ally | For 3 rounds the ally **cannot be killed at Death's Door**, two Blocks | 1 use |

### Censer Pilgrim: stops harm before it lands (ranks 2-3)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Cross-Staff | 1-3 › 1-2 | x0.95, shoves back 1 (stun removed) | |
| L1 | **Censer Smoke** | 2-4 › party | Heal 8%, **cures bleed and blight** | 2 uses |
| L1 | **Relic Ward** | 2-4 › ally | Two Blocks | rests 1 |
| L3 | Wayside Blessing | 2-4 › ally | Heal 20%, −12 stress | 2 uses |
| L3 | Incense in the Eyes | 2-4 › **both 1 and 2** | x0.4 each, −20 ACC for 2 turns | rests 2 |

### Hourglass Nun: takes time from foes, gives it to friends (ranks 2-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Bloodglass | 2-4 › any | x0.6, bleed 35% x3 | |
| L1 | **Stolen Minute** | 2-4 › 1-3 | x0.75, **+50% on a bleeding foe; most of the damage heals the most wounded ally** | rests 1 |
| L1 | **Turn the Glass** | 2-4 › ally | **The ally acts again at once** (was a plain heal) | rests 2 |
| L3 | Stopped Clock | 2-4 › 1-3 | x0.35, stun 65% | rests 2 |
| L3 | The Last Hour | 2-4 › all | x0.35, bleed 20% x3 | rests 2 |

### Ember Zealot: pays blood for fire (ranks 3-4)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Blind Fire | 2-4 › 1-3 | x0.95 | |
| L1 | **Crown of Thorns** | 3-4 › any | **x1.6, costs 8% of the Zealot's own HP** (was a buff) | rests 1 |
| L1 | Pyre Psalm | 2-4 › all | x0.5, −10 PROT for 2 turns | rests 2 |
| L3 | Brand of Thorns | 2-4 › any | x0.65, mark | |
| L3 | Cinder Rain | 3-4 › **both 3 and 4** | x0.7 each, bleed 25% x3 | rests 1 |

### Chain Harpooner: drags the back row into the light (ranks 2-3)
| | Skill | Ranks | Effect | Limit |
|---|---|---|---|---|
| L1 | Harpoon Throw | 2-4 › 2-4 | x0.7, bleed 32% x3 | |
| L1 | **Reel In** | 2-4 › 2-4 | x0.75, pulls 2 forward, **+60% on a bleeding foe** | rests 1 |
| L1 | Gaff Spike | 1-3 › 1-2 | x0.95 | |
| L3 | Chain Bind | 1-3 › 1-2 | x0.45, stun 60% | rests 2 |
| L3 | Lantern Glare | 2-4 › any | x0.3, −25 ACC, −15 dodge for 2 turns | |

**Who sets up whom.** Mark: Hunter, Cantor, Zealot → Hunter (and +25% from everyone). Bleed: Reaver, Nun, Harpooner, Hunter, Zealot, Alchemist → Reaver, Nun, Harpooner.
Stun: Knight, Witch, Nun, Harpooner → Witch. Under half HP: anyone → Knight, Warden. Blight: Alchemist, Warden → Alchemist. Stuns drop from 7 classes to 4.

**A turn with the starting four.** A Rime Sentinel announces a heavy blow at ranks 1-3; a Widow behind it announces dread. Today everyone hits the front foe and the Cantor heals.
Then: does the Knight guard the wounded Warden, or bash the Sentinel out of its turn? Does the Warden drag the Widow into reach now, or sweep the front two? Does the Hunter mark first, or shoot?
Does the Cantor spend one of three hymns, or chastise and trust the Knight?

## 6. Does it work?

Same players, same foes, the draft numbers above.

| Starting party, HP lost (rounds) | First button | Sensible | Strong |
|---|---|---|---|
| Level 2, after camp 5 | 29% (4.0) | 21% (4.2) | 14% (5.5) |
| Level 3, after camp 10 | 38% (4.8) | 23% (4.9) | 14% (6.5) |
| Level 4, after camp 20 | 33% (4.5) | 19% (4.6) | 10% (6.2) |

- **Thinking pays about twice as much or more:** the gap between first button and sensible grows from 4 / 8 / 5 points to 8 / 15 / 14.
- **Stalling is gone:** the strong player's fights take 5.5-6.5 rounds instead of 13-15.
- **Tanks tank:** pressed whenever ready, the Knight's and Hussite's skills raise their share of the blows from 28% to 46-57%, and hero deaths fall from about 11-19 to 0-3 per 1,000 fights.
- **Every Level 1 skill is used:** the least used takes 10% of its hero's turns. Of the Level 3 skills only Stopped Clock stays as low as 8%.
- **The Level 3 choice is real:** the two options differ by 0-2 points for every hero. The fourth skill itself is worth 1-3 points.

**Not solved yet, to be tuned while building:**
- **Late fights get easier** (sensible player, random parties): road after camp 15 28% → 22% HP lost, Perkmistr 58% → 46%, Krakonoš 74% → 66%. Foes or healing need a correction, then the Fit words a refit.
- **Class balance is no better than today.** The Nun is too strong against bosses (−13 points at Krakonoš), the Zealot is the weakest hero, now as before.
- **Foes stay simple.** 21 of 32 deal stress, 15 cause bleeding, none protects or helps another. Only 3 of 32 lose their attack when shoved to rank 3, so pushing and pulling matter less than they could. A small foe pass is the natural next step, not part of this plan.
- All of this comes from simulated players. Whether it is *fun* only playing can tell.

## 7. How to build it

One commit per step, `npm run verify` after each.
1. The two faults from 2.11 (true stun chance on screen, Dazed). Worth doing even if the rest is refused.
2. The rules in the combat code: limits, combos, guard, taunt, block, sweep, extra turn, Catalyst, growing numbers. State goes into `dev/types.d.ts`.
3. The new skills in `js/data-classes.js`, 3 + 1 of 2 by level (`heroKit`, `heroKitHTML`, the Fit colours in `rankFit`), animation kinds (`skillKind`, `projKind`).
4. The cards: uses left, rounds to wait, combo glow, who guards whom, taunt mark. Check phones first.
5. Teach the bots in `tools/sim/` the new rules.
6. Balance: late foes, Nun, Zealot, bosses, then `npm run sim -- report` and a Fit refit.

After step 4 it can be played with draft numbers; that is the moment to stop and try it before balancing.

## 8. Decisions for the owner

| # | Question | Proposal |
|---|---|---|
| 1 | Limits: uses per fight for healing, resting rounds for the strong attacks? | Yes. This one matters most; without it stalling stays the best play |
| 2 | Fourth skill at Level 3 as a choice of two? | Yes. The alternative is one fixed skill: simpler, but two heroes of a class are then identical |
| 3 | Can the Level 3 choice be changed later? | Free, in the village |
| 4 | Turn the Glass gives an extra turn instead of a heal? | Yes. The Nun still heals, through Stolen Minute |
