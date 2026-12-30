# Heroes and skills, redefined

The heroes and their skills as they are in the game (built 2026-12-23, reworked 2026-12-28; tables checked against `js/data-classes.js` on 2026-12-30). Read it before changing a skill.
Sections 2 and 6 are measurements from the time of the change; today's pace of the campaign is in `docs/BALANCE-DATA.md`.

## 1. What changed

The old skills were not badly tuned, they were badly *structured*: most turns had one obvious answer and the strongest way to play was to stall (section 2).

- **Every hero has one job** no other hero does as well.
- **Four skills in a fight, never more:** three at Level 1, a fourth from Level 3. The special and one more are always carried; the other two places are chosen from three skills at Level 3 and four at Level 5 (since 2026-12-28).
- **Shared rules** give the player something to decide: limits, combos, protection, block and numbers that grow.

## 2. What was wrong (measured before the change)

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

## 3. The shared rules, and where the player sees them

| Rule | What it does | Where it shows |
|---|---|---|
| **The special** | One of the first three skills is what the hero does best (`CLASSES[cls].special`) | The hero's own emblem in a medallion of solid gold and an inner frame on the card, always there; first on the hero page, also for an arrival at the Stagecoach, with one sentence |
| **Uses per fight** | Healing and calming skills run out | ◆◇ on the card, "Spent this fight" |
| **Rest** | Stuns, area attacks and big blows rest 1-3 rounds. The first skill is always ready | The number of rounds in the card's medallion, "Ready in 2 rounds" |
| **Combos** | A skill hits harder on a foe that is marked, stunned, bleeding, blighted or under half HP | The card's background pulses when such a foe is in reach (a frame round the card means "selected"); "+80%" stands over that foe; the preview counts it in |
| **Guard** | Blows aimed at one ally hit the guard. Not blows at everyone | A golden line with a shield from guard to ally, a shield on the plate, "STEPS IN" |
| **Taunt** | Foes that can reach the hero must strike him | ‼ on the plate, and the foes' announced target changes to that rank |
| **Block** | The next blow does half damage | ½ on the plate |
| **Ward** | The hero cannot be killed for some rounds | ∞ on the plate |
| **Extra turn** | An ally acts again at once; bleeding does not tick on that turn | "+1" on the ally's portrait in the turn order |
| **Dazed** | A foe that was stunned cannot be stunned again until the end of the next round, but still counts as stunned for combos | ☆ on the plate |
| **Growing numbers** | Bleed and blight are a share of the hero's weapon hit, heals a share of the target's HP | Cards show plain numbers |

**The moment a special or a combo pays off** (`fxMoment`, `js/scene-fx-draw.js`, with its word from `comboShow`, `js/combat-rules.js`): a stunned foe bursts into ice
(*SHATTERED*), a sight closes on a marked one (*MARK HIT*), two red cuts on one under half HP (*CUT DEEP*, or *REAPED* when it dies), a bleeding wound opens (*TORN OPEN*),
life streams from the foe to whoever drinks it (*FEEDS +n HP*), flames climb a hero who pays with blood (*BURNS n HP*). The word belongs to the combo, not to the class.

| Hero | Special |
|---|---|
| Lantern Knight | Stand Behind Me |
| Grave Warden | Reaping Arc |
| Frost Witch | Ice Shard |
| Plague Alchemist | Catalyst |
| Wolf Hunter | Mark Prey |
| Cantor | Mending Hymn |
| Antler Reaver | Hart's Hunger |
| Hussite Flailman | To the Wagons! |
| Censer Pilgrim | Relic Ward |
| Hourglass Nun | Turn the Glass |
| Ember Zealot | Crown of Thorns |
| Chain Harpooner | Reel In |

Every status is also spelled out on the unit's page. Limits, combos, guard, taunt and the extra turn are explained in one sentence the first time they come up, and the stun chance on screen is now the true one (it used to ignore the foe's resistance).

## 4. How many skills?

Measured with a player that tries every option out before each turn (Level 4-6 parties, foes made equally hard for each variant):

| In a fight | Most-pressed skill is the best choice | Best choice same as last turn | Skills really used | Foes' threats answered |
|---|---|---|---|---|
| Old game, 4 | 47% | 35% | 3.1 | 33% |
| 3 | 44-45% | 18-20% | 2.8 | 50-57% |
| **3 + 1 of two** | **34-36%** | **14-15%** | **4.1** | **46-54%** |
| 3 + 1 + master (5) | 28-29% | 9-10% | 5.1 | 61-62% |
| All 6 | 27-29% | 7-8% | 5.2 | 74-80% |

The fourth skill is the big step. The fifth adds less than that and costs a crowded screen, so the **owner's limit is four** (2026-12-23). The master skill joins the choice for the fourth place instead.
On the road each of the three choices ends within about 3 points of HP of its class's average, so none is a must and none a trap.

- Swapping is free in the village. The main party reaches Level 3 in about week 6-11.
- Veterans from the Stagecoach arrive with the fourth skill already open, which makes them worth their price.

## 5. The heroes

`x1` = a normal weapon hit. Bleed and blight are shown for a Level 4 hero without upgrades. Ranks: from › to.

### Lantern Knight: the bodyguard (ranks 1-2)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Oathblade | 1-2 › 1-2 | x1 damage |
| L1 | Lantern Bash | 1-2 › 1-2 | x0.5 damage · 45% stun · marks target (+25% dmg taken) · rests 1 round |
| L1 | Stand Behind Me | 1-3 › ally | takes blows aimed at that ally, 3 rounds · self: +20 PROT for 3 rounds · self: next blow halved · self: strikes back at 30% strength, 3 rounds · rests 2 rounds |
| L3 | Radiant Ward | 1-3 › ally | heals 18% of max HP · −8 stress · 2 times per fight |
| L3 | Executioner’s Arc | 1-2 › 1-2 | x0.95 damage · +80% damage to a foe under half HP · rests 1 round |
| **L5** | Unshuttered | 1-2 › 1-2 | x0.6 damage · hits every rank it reaches at once · 60% stun · once per fight |

### Grave Warden: the reaper with the long reach (ranks 1-3)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Halberd Sweep | 1-3 › 1-2 | x0.72 damage · hits every rank it reaches at once |
| L1 | Hook & Drag | 1-3 › 2-4 | x0.7 damage · pulls 2 ranks forward · a moved foe stands open · rests 1 round |
| L1 | Reaping Arc | 1-3 › 1-2 | x0.95 damage · +70% damage to a foe under half HP · rests 1 round |
| L3 | Grave Chill | 2-4 › 1-3 | x0.45 damage · 90% blight 5×3 |
| L3 | Last Rites | 2-4 › ally | −24 stress · 2 times per fight |
| **L5** | An Open Grave | 1-3 › 1-3 | x1.4 damage · +100% damage to a foe under half HP · a kill calms the party: −8 stress · once per fight |

### Frost Witch: control, then shatter (ranks 3-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Ice Shard | 2-4 › 1-4 | x0.85 damage · +75% damage to a stunned or dazed foe |
| L1 | Winter’s Grasp | 2-4 › 1-3 | x0.8 damage · 65% stun · rests 2 rounds |
| L1 | Whiteout | 2-4 › all foes | x0.35 damage · −15 ACC for 2 rounds · rests 2 rounds |
| L3 | Rime Armour | 2-4 › party | +15 PROT for 3 rounds · rests 3 rounds |
| L3 | Heartfreeze | 3-4 › 1-4 | x1.2 damage · +90% damage to a stunned or dazed foe · rests 2 rounds |
| **L5** | Deep Winter | 3-4 › all foes | x0.45 damage · 45% stun · once per fight |

### Plague Alchemist: rot now, cash it in later (ranks 2-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Acid Flask | 2-4 › 1-3 | x0.6 damage · 95% blight 5×3 |
| L1 | Noxious Cloud | 2-4 › all foes | x0.3 damage · 85% blight 2×3 · rests 2 rounds |
| L1 | Catalyst | 2-4 › 1-4 | x0.75 damage · all its blight bursts at once, ×1.7 |
| L3 | Stimulant | 2-4 › ally | heals 12% of max HP · cures bleeding and blight · +25 dmg for 2 rounds · 3 times per fight |
| L3 | Incendiary | 2-4 › 2-3 | x0.6 damage · hits every rank it reaches at once · 80% bleed 3×3 · rests 2 rounds |
| **L5** | Magnum Opus | 2-4 › all foes | x0.4 damage · all its blight bursts at once, ×1.7 · once per fight |

### Wolf Hunter: one target, followed to the end (ranks 3-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Crossbow Bolt | 2-4 › 1-4 | x0.9 damage · +40% damage to a marked foe |
| L1 | Mark Prey | 2-4 › 1-4 | x0.4 damage · marks target (+25% dmg taken) · −12 dodge for 3 rounds · rests 1 round |
| L1 | Snare Shot | 2-4 › 1-2 | x0.8 damage · pushes 2 ranks back · a moved foe stands open · rests 1 round |
| L3 | Kill Shot | 3-4 › 1-4 | x1.3 damage · +80% damage to a marked foe · rests 2 rounds |
| L3 | Broadhead | 2-4 › 1-4 | x0.7 damage · 90% bleed 5×3 |
| **L5** | The Long Shot | 2-4 › 1-4 | x2.2 damage · +40% damage to a marked foe · once per fight |

### Cantor: the healer of one, the calm of all (ranks 3-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Chastise | 2-4 › 1-3 | x0.85 damage · marks target (+25% dmg taken) |
| L1 | Mending Hymn | 2-4 › ally | heals 26% of max HP · 3 times per fight |
| L1 | Bell of Dawn | 2-4 › party | −10 stress · +15 dmg for 2 rounds · 2 times per fight |
| L3 | Dirge of Frost | 2-4 › 1-4 | x0.75 damage · −30 dmg for 2 rounds · rests 1 round |
| L3 | Sanctuary | 2-4 › ally | heals 18% of max HP · halves the next 2 blows taken · cannot be killed for 3 rounds · once per fight |
| **L5** | Hymn of the Returned | 2-4 › party | heals 14% of max HP · −12 stress · once per fight |

### Antler Reaver: the bruiser who feeds on bleeding foes (ranks 1-2)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Splitting Chop | 1-2 › 1-2 | x1.25 damage |
| L1 | Bearded Hook | 1-2 › 1-3 | x0.6 damage · 90% bleed 5×3 |
| L1 | Hart’s Hunger | 1-2 › 1-2 | x0.9 damage · +35% damage to a bleeding foe · heals self 16% if the foe bleeds · rests 1 round |
| L3 | Antler Gore | 1-2 › 1-2 | x0.8 damage · pushes 2 ranks back · a moved foe stands open · rests 2 rounds |
| L3 | Rut Call | 1-2 › 1-2 | x1.9 damage · −20 PROT for 2 rounds · rests 2 rounds |
| **L5** | Wild Hunt | 1-2 › 1-3 | x0.85 damage · hits every rank it reaches at once · +50% damage to a bleeding foe · once per fight |

### Hussite Flailman: the wall (ranks 1-2)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Flail Blow | 1-2 › 1-2 | x1 damage |
| L1 | To the Wagons! | 1-2 › self | foes in reach must strike here, 3 rounds · +25 PROT for 2 rounds · rests 2 rounds |
| L1 | Over the Shield | 1-2 › 1-3 | x0.75 damage · −20 PROT for 3 rounds |
| L3 | Pavise Wall | 1-2 › party | halves the next blow taken · rests 2 rounds |
| L3 | Chalice Oath | 1-3 › party | −9 stress · 2 times per fight |
| **L5** | Let Them Come | 1-2 › self | halves the next 2 blows taken · foes in reach must strike here, 3 rounds · strikes back at every blow for 3 rounds · once per fight |

### Censer Pilgrim: stops harm before it lands (ranks 2-3)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Cross-Staff | 1-3 › 1-2 | x0.95 damage · pushes 1 rank back · a moved foe stands open |
| L1 | Censer Smoke | 2-4 › party | heals 8% of max HP · cures bleeding and blight · 2 times per fight |
| L1 | Relic Ward | 2-4 › ally | cures bleeding and blight · halves the next 2 blows taken · +30 dmg for 2 rounds · rests 1 round |
| L3 | Wayside Blessing | 2-4 › ally | heals 20% of max HP · −12 stress · 2 times per fight |
| L3 | Incense in the Eyes | 2-4 › 1-2 | x0.4 damage · hits every rank it reaches at once · −20 ACC for 2 rounds · rests 2 rounds |
| **L5** | The Last Shrine | 2-4 › party | cures bleeding and blight · halves the next blow taken · cannot be killed for 2 rounds · once per fight |

### Hourglass Nun: takes time from foes, gives it to friends (ranks 2-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Bloodglass | 2-4 › 1-4 | x0.6 damage · 90% bleed 4×3 |
| L1 | Stolen Minute | 2-4 › 1-3 | x0.75 damage · +50% damage to a bleeding foe · 60% of damage heals the most hurt ally · rests 1 round |
| L1 | Turn the Glass | 2-4 › ally | the ally acts again at once · rests 3 rounds |
| L3 | Stopped Clock | 2-4 › 1-4 | x0.65 damage · 70% stun · rests 2 rounds |
| L3 | The Last Hour | 2-4 › all foes | x0.35 damage · 80% bleed 2×3 · rests 2 rounds |
| **L5** | Borrowed Hour | 2-4 › ally | heals 10% of max HP · the ally acts again at once · all their resting skills are ready · once per fight |

### Ember Zealot: pays blood for fire (ranks 3-4)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Blind Fire | 2-4 › 1-3 | x1.2 damage |
| L1 | Crown of Thorns | 3-4 › 1-4 | x1.75 damage · costs 5% of own max HP · rests 1 round |
| L1 | Pyre Psalm | 2-4 › all foes | x0.55 damage · −10 PROT for 2 rounds · rests 2 rounds |
| L3 | Brand of Thorns | 2-4 › 1-4 | x0.85 damage · marks target (+25% dmg taken) |
| L3 | Cinder Rain | 3-4 › 3-4 | x0.8 damage · hits every rank it reaches at once · 80% bleed 4×3 · rests 1 round |
| **L5** | Martyr’s Pyre | 2-4 › all foes | x1.1 damage · costs 15% of own max HP · once per fight |

### Chain Harpooner: drags the back row into the light (ranks 2-3)
| | Skill | Ranks | What it does |
|---|---|---|---|
| L1 | Harpoon Throw | 2-4 › 2-4 | x0.8 damage · 90% bleed 4×3 |
| L1 | Reel In | 2-4 › 1-4 | x0.75 damage · +60% damage to a bleeding foe · pulls 2 ranks forward · a moved foe stands open · rests 1 round |
| L1 | Gaff Spike | 1-3 › 1-2 | x0.8 damage · 80% bleed 3×3 |
| L3 | Chain Bind | 1-3 › 1-3 | x0.6 damage · 65% stun · rests 2 rounds |
| L3 | Lantern Glare | 2-4 › 1-4 | x0.3 damage · −25 ACC, −15 dodge for 2 rounds |
| **L5** | Haul the Line | 2-4 › 2-4 | x1.2 damage · +60% damage to a bleeding foe · 60% stun · pulls 3 ranks forward · a moved foe stands open · once per fight |

**The starting skill that may be left at home** from Level 3 (`swap`): Knight Lantern Bash, Warden Hook & Drag, Witch Winter's Grasp, Alchemist Noxious Cloud, Hunter Snare Shot, Cantor Bell of Dawn,
Reaver Splitting Chop, Hussite Over the Shield, Pilgrim Cross-Staff, Nun Bloodglass, Zealot Pyre Psalm, Harpooner Gaff Spike.

**Reworked 2026-12-28** (Knight, Harpooner, Witch, Cantor, Pilgrim, Reaver, and every skill that moves a foe): a hero who pressed one skill on more than half of his turns got a second
step that answers the first (light up, then strike; make it bleed, then haul; freeze, then shatter). Measure a hero with every fourth skill before changing one: numbers in `docs/BALANCE-DATA.md`.

**Who sets up whom.** Mark: Knight, Hunter, Cantor, Zealot → Hunter (and +25% from everyone). Bleed: Reaver, Nun, Harpooner, Hunter, Zealot, Alchemist → Reaver, Nun, Harpooner.
Stun: Knight, Witch, Nun, Harpooner → Witch. Under half HP: anyone → Knight, Warden. Blight: Alchemist, Warden → Alchemist.

## 6. Does it work?

Nobody has played this by hand; the owner asked for simulation only. Three kinds of simulated player measured it. Fun itself cannot be simulated, only its ingredients:
is there a decision to make, does it change from turn to turn, does thinking pay, do heroes help each other, is there an answer to what the foe announces.

**Ingredients of fun** (a player that tries every option out before each turn, about 40 seconds of play per row, random parties):

| | Old, Level 4 | New, Level 4 | Old, Level 6 | New, Level 6 |
|---|---|---|---|---|
| Most-pressed skill is the best choice | 38-40% | 33% | 43% | 36% |
| Best choice is the same as last turn | 30-32% | **15%** | 34% | **12%** |
| Foes' announced blows answered | 26-27% | **59%** | 31% | **56%** |
| Turns spent on the last foe left | 34-37% | 24% | 33% | 25% |
| Rounds per fight | 8.4-8.6 | 6.3 | 6.5 | 5.8 |

**What got worse:** pressing a random skill is punished a little less than before (1.4-1.7 points of HP instead of 1.4-2.7), because there are fewer useless skills to press.
Close calls (a hero under 25% HP) fell from 50-57% to 41% of fights at Level 4.

**Difficulty is unchanged, fights are shorter.** Sensible player, all 495 possible parties, the real game code:

| Fight | HP lost, old → new | Won, old → new | Rounds, old → new | Gap between best and worst class, old → new |
|---|---|---|---|---|
| Level 2, after camp 5 | 24% → 23% | 99% → 100% | 6.3 → 4.4 | 16 → 8 points |
| Level 4, after camp 15 | 29% → 28% | 99% → 99% | 6.7 → 5.5 | 16 → 12 |
| Steward, Level 4 | 28% → 28% | 98% → 100% | 10.3 → 6.4 | 26 → 14 |
| Perkmistr, Level 5 | 63% → 62% | 89% → 96% | 19.0 → 12.5 | 26 → 17 |
| Krakonoš, Level 6 | 76% → 76% | 77% → 82% | 23.0 → 15.5 | 23 → 18 |

**Whole campaigns** (120 of them, `docs/BALANCE-DATA.md`): the strong player beats the Steward in week 16, the Perkmistr in week 30 and Krakonoš in week 45-50 (before: 18, 33, 44) and buries 4 heroes (before 3-4, target 4-8).
**The weak player has a harder late game:** this bot uses no trinkets, items, tactics or worksites and none of the new combos or guards. It beats the Perkmistr in 7 of 20 campaigns (before 14) and Krakonoš in 1 (before 4), with 12 deaths (before 11).

**Every skill has its moment:** for the player that tries everything, the least used of the first five skills of each class (Rime Armour) is the best choice on 13% of the turns it can be used. Before, 16 of 60 skills were used on 8% of turns or less.
The master skills were usable on too few of these turns to judge one by one.

**Still true, and not part of this work:**
- Healers remain the strongest classes and the Zealot, the Hunter and the Witch the weakest, by about 3-7 points of HP. The gap is smaller than it was, not gone.
- Against a boss the fourth skill matters much more than on the road: up to 13 points for the Harpooner at the Perkmistr (Lantern Glare is right there, the others are not).
- Foes do not protect or help each other (owner: too complex). What they got instead are big attacks announced by a shadow: `docs/DESIGN-FOES.md`.

## 7. Where it lives

`js/data-classes.js` (the skills), `js/skills.js` (which are open, every word about them), `js/combat-rules.js` (the rules), `TUNE.combat` in `js/data-tuning.js` (levels, block, low HP, `foeSkill`).
`foeSkill`: foes gain a little HP and damage per camp from camp 3 on, because the heroes' skills got better. The difficulty words (Fit) do not count it, because the heroes grew as much.
Checks: `npm run smoke -- control` (`dev/dev-skills.js`).

## 8. The owner's decisions (2026-12-23)

| # | Question | Decision |
|---|---|---|
| 1 | Limits on heals and strong attacks? | Yes, shown clearly |
| 2 | How many skills? | Three, then four. At most four in a fight. 2026-12-28: from Level 3 two of the four are chosen, one of them may replace a starting skill (`CLASSES[cls].swap`) |
| 3 | Turn the Glass gives an extra turn instead of a heal? | Yes, shown clearly |
| 4 | Who tests it? | Simulation, not the owner |
