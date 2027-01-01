# Lists of the game

**Written by `npm run check` from the game's own data: never edit a table here**, change the data (or `GEN` in `tools/docnums.mjs`). What the words and columns mean: `docs/RULES.md`. The 72 skills of the heroes: `docs/DESIGN-SKILLS.md`.

## Village prices
Houses and gear keep their price; care and provisions grow with the road (RULES 2).
<!-- gen:prices -->
| House | Building | Upgrades, one after another |
| --- | --- | --- |
| Stagecoach | free | 3 ◆ + 1 ♟, 6 ◆ + 3 ♟, 21 ◆ + 9 ♟ |
| Supplies | free | – |
| Graveyard | 150g | – |
| Notice Board | 150g | – |
| Archive | 150g | – |
| Tavern | 300g | 3 ◆, 6 ◆, 21 ◆ |
| Blacksmith | 500g | 4 ◆, 8 ◆, 13 ◆, 26 ◆, 43 ◆ |
| Guild Hall | 600g | 4 ♟, 9 ♟, 13 ♟, 26 ♟, 41 ♟ |
| Abbey | 750g | 3 ♟, 6 ♟, 22 ♟ |
| Sanitarium | 850g | 1 ◆ + 1 ♟, 3 ◆ + 3 ♟, 22 ◆ + 22 ♟ |
| **All** | 3450g | 180 ◆ + 163 ♟ |

| Care (best camp 0, no upgrades) | Level 1 | Level 4 | Level 6 |
| --- | --- | --- | --- |
| Tavern | 60g | 96g | 120g |
| Abbey | 220g | 364g | 460g |
| Sanitarium: affliction | 220g | 328g | 400g |
| Sanitarium: bad quirk | 140g | 230g | 290g |

| Weapon, armour or training to step | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Level 1 | 135g | 270g | 405g | 540g | 675g | 810g | 945g |
| Level 2 | 170g | 340g | 505g | 675g | 845g | 1015g | 1180g |
| Level 3 | 205g | 405g | 610g | 810g | 1015g | 1215g | 1420g |
| Level 4 and up | 225g | 450g | 675g | 900g | 1125g | 1350g | 1575g |

| Worksite | Building | A week of a Level 2 hero |
| --- | --- | --- |
| Hunter’s Lodge | 1000g | Supply the road: 8 provisions, +8 stress · Trap for pelts: 160g, +8 stress |
| Gold Mine | 1500g | Work the seam: 240g, +8 stress · Dig deep: 360g, +16 stress |
| Veterans’ Camp | 1200g | Drill: +2 XP, +8 stress · Hard drill: +3 XP, +16 stress |
<!-- /gen -->

## Provisions
<!-- gen:provisions -->
| Provision | Price at best camp 0 | At most in a pack | In the store | Restock to | Road pack | Quest pack | Long quest | What it does |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rations | 32g | 4 | 8 | 4 | 2 | 4 | 4 | One meal: every hero gets +3–6 HP and −5 stress. On the road only at a camp |
| Lantern Oil | 12g | 8 | 16 | 8 | 8 | 2 | 4 | +25 light for the lantern. Can be burned anywhere, also in a fight |
| Bandages | 15g | 4 | 8 | 4 | 2 | 4 | 3 | Stops bleeding and heals 10% of max HP. Used in a fight |
| Antivenom | 15g | 4 | 8 | 4 | 2 | 4 | 3 | Stops blight and heals 10% of max HP. Used in a fight |
| Skeleton Key | 25g | 2 | 4 | 0 | 0 | 0 | 0 | Opens locked curios safely |
| Shovel | 20g | 3 | 6 | 2 | 1 | 2 | 2 | Clears rubble and digs out what is buried at curios |
| Signal Flare | 160g | 1 | 2 | 1 | 1 | 0 | 0 | Calls the carriage from a quiet crossroads: you go home with all you carry. Mountain Road only |
<!-- /gen -->

## Heroes
Base values, before level and gear (RULES 7).
<!-- gen:classes -->
| Class | Key | HP | Damage | Speed | Dodge | Protection | Crit | At the start |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lantern Knight | `knight` | 38 | 6–11 | 4 | 5 | 25 | 6 | yes |
| Grave Warden | `warden` | 32 | 7–13 | 5 | 8 | 10 | 8 | yes |
| Frost Witch | `witch` | 26 | 6–12 | 6 | 10 | 0 | 10 | yes |
| Plague Alchemist | `alchemist` | 28 | 5–10 | 6 | 9 | 5 | 7 | yes |
| Wolf Hunter | `hunter` | 30 | 7–14 | 7 | 14 | 5 | 12 | yes |
| Cantor | `cantor` | 25 | 4–9 | 5 | 8 | 5 | 6 | yes |
| Antler Reaver | `reaver` | 36 | 8–14 | 5 | 4 | 15 | 9 | prisoner |
| Hussite Flailman | `hussite` | 40 | 5–10 | 3 | 3 | 30 | 5 | prisoner |
| Censer Pilgrim | `pilgrim` | 26 | 4–9 | 5 | 8 | 5 | 5 | prisoner |
| Hourglass Nun | `nun` | 27 | 5–10 | 6 | 8 | 5 | 9 | prisoner |
| Ember Zealot | `zealot` | 29 | 7–13 | 5 | 6 | 0 | 10 | prisoner |
| Chain Harpooner | `harpooner` | 30 | 6–12 | 5 | 9 | 10 | 9 | prisoner |
<!-- /gen -->

## Places and quests
In the order of the road (RULES 18). "As hard as camp" and pay stay the same all campaign (`TUNE.locations.share=0`: a best camp further up the road does not raise them).
<!-- gen:places -->
| Place | Camp | Quest | Rooms | As hard as camp | Pay | First clear | Advised level |
| --- | --- | --- | --- | --- | --- | --- | --- |
| The Toll Gaol | 3 | `tollgaol` The Unpaid Toll | 5 | 4 | 397g | 1 ◆ + 1 ♟ | 1–2 |
| The Hollow Estate | 6 | `short` A Short Foray | 7 | 7 | 370g | 2 ◆ | 2–3 |
|  |  | `gather` Relics of the House | 8 | 7 | 476g | 2 ♟ | 2–3 |
|  |  | `medium` The Servants’ Wing | 10 | 9 | 764g | 2 ◆ | 3 |
|  |  | `long` The Deep Winter | 12 | 11 | 1292g | 2 ♟ | 3–4 |
|  |  | `captive` The Chained Guest | 9 | 8 | 1005g | 1 ◆ + 1 ♟ | 3–4 |
|  |  | `boss` Dismiss the Steward | 9 | 10 | 2234g | 3 ◆ + 3 ♟ | 3–4 |
| The Bridewell | 10 | `bridewell` Hard Labour | 5 | 12 | 608g | 1 ◆ + 1 ♟ | 3–4 |
| The Drowned Mine | 14 | `adit` Below the Frost Line | 8 | 15 | 522g | 2 ◆ | 3–4 |
|  |  | `votive` Saint Barbara’s Silver | 9 | 15 | 671g | 2 ♟ | 3–4 |
|  |  | `pumps` The Dead Pumps | 11 | 17 | 1030g | 2 ◆ | 4 |
|  |  | `level13` The Thirteenth Level | 13 | 19 | 1678g | 2 ♟ | 4 |
|  |  | `lastshift` The Last Shift | 9 | 16 | 1384g | 1 ◆ + 1 ♟ | 4 |
|  |  | `perkmistr` Stop the Great Wheel | 10 | 18 | 2631g | 3 ◆ + 3 ♟ | 4 |
| The Cold Keep | 18 | `coldkeep` The Forgotten Cell | 5 | 20 | 776g | 1 ◆ + 1 ♟ | 4 |
| The Summit | 22 | `steps` The Pilgrim Steps | 8 | 23 | 653g | 2 ◆ | 4 |
|  |  | `crosses` The Weather Crosses | 10 | 23 | 839g | 2 ♟ | 4 |
|  |  | `wolfroad` The Wolf Road | 11 | 25 | 1273g | 2 ◆ | 4 |
|  |  | `storm` Before the Storm | 13 | 27 | 2052g | 2 ♟ | 4 |
|  |  | `hermit` The Hermit’s Cell | 9 | 24 | 1721g | 1 ◆ + 1 ♟ | 4 |
|  |  | `krakonos` The Lord of the Mountain | 10 | 26 | 3005g | 3 ◆ + 3 ♟ | 4 |
<!-- /gen -->

## Foes
Their own numbers, before the camp's scale, their skill and sturdiness (RULES 21) and before what RULES 11 does to stress. Where: `road` = the common pool, a region with the camp it begins at, a place, or the group of one quest. Lengths are in rounds.
<!-- gen:foes -->
| Foe | As a superior | HP | Damage | Speed | Dodge | Prot. | Crit | Stun res. | Big attack | Where | Skills (from › at ranks) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hollow Servant `servant` | Head Servant | 20 | 4–8 | 4 | 4 | 0 | 6 | 0 | – | road, The Toll Gaol, The Hollow Estate, `boss`, `tollgaol` | **Carving Knife** 1-3 › 1-2: x1, bleed 2 for 3 (60%); **Silver Service** 2-4 › 2-4: x0.5, stress 12 |
| Frost Ghoul `ghoul` | Elder Ghoul | 26 | 6–11 | 6 | 8 | 5 | 10 | 0 | hunts | road, woods 3, ridge 15, The Toll Gaol, The Hollow Estate, The Bridewell, `tollgaol` | **Icicle Claws** 1-2 › 1-2: x1, bleed 3 for 3 (65%); **Frozen Lunge** 2-3 › 1-3: x0.9, moves forward 1, push 1 |
| Estate Hound `hound` | Lead Hound | 22 | 5–10 | 9 | 16 | 0 | 12 | 0 | hunts | road, woods 3, ridge 15, heights 23, The Hollow Estate, The Summit, `hermit` | **Savage Bite** 1-3 › 1-2: x1, bleed 3 for 2 (70%); **Baying Howl** 2-4 › all: x0, stress 6 |
| Widow Wraith `widow` | The Dowager | 21 | 4.6–9.2 | 7 | 18 | 0 | 8 | 0 | frightens | road, graves 12, pass 21, The Hollow Estate, The Cold Keep, The Summit, `boss`, `captive`, `hermit`, `krakonos`, `coldkeep` | **Mourning Wail** 3-4 › 2-4: x0.4, stress 18; **Grave Touch** 1-4 › 1-3: x0.8, blight 3 for 3 (70%) |
| Porcelain Doll `doll` | Queen Doll | 16 | 5–9 | 8 | 20 | 0 | 16 | 0 | hunts | road, woods 3, The Hollow Estate, `boss`, `captive` | **Scissor Snip** 1-3 › 1-3: x0.9, bleed 2 for 3 (75%); **Unblinking Stare** 2-4 › 3-4: x0, stress 16, −10 accuracy for 2 |
| Headless Revenant `revenant` | – | 54 | 8–15 | 3 | 2 | 30 | 10 | 30 | winds up | road (leads heavy groups), The Hollow Estate (the same), The Cold Keep, The Summit, `captive`, `hermit`, `coldkeep` | **Rusty Greatsword** 1-2 › 1-2: x1.1; **Helm’s Gaze** 1-2 › 1-4: x0, stress 16, marks; **Grave Sweep** 1 › all: x0.55 |
| Cellar Leech `leech` | Great Leech | 34 | 5–9 | 3 | 0 | 10 | 5 | 0 | hunts | road, bog 6, ridge 15, The Hollow Estate, The Drowned Mine, `lastshift` | **Lamprey Maw** 1-2 › 1-2: x0.9, blight 4 for 3 (75%), heals itself 4; **Bile Spit** 2-3 › 2-4: x0.6, blight 3 for 3 (80%) |
| The Hollow Steward `steward` | – | 106 | 8.1–14.6 | 6 | 10 | 25 | 12 | 50 | – | `boss` | **Key of Teeth** 1-3 › 1-2: x1.05, bleed 3 for 3 (70%); **The Lantern Screams** 1-4 › all: x0.35, stress 10; **Dismissal** 1-2 › 1-3: x0.8, push 2, stun 45%; **House Rules** 2-4 › 2-4: x0.5, stress 12, −20% damage for 2 |
| The Perkmistr `perkmistr` | – | 205 | 16.1–27.9 | 4 | 4 | 30 | 8 | 60 | – | `perkmistr` | **The Great Pick** 1-3 › 1-2: x1.1, −15% protection for 2; **The Mountain Settles** 1-4 › all: x0.5, stun 12%; **Cloud of Firedamp** 1-4 › 2-4: x0.3, stress 8, blight 4 for 3 (75%); **Your Name on the Shift List** 1-4 › 3-4: x0.5, stress 14, pull 2 |
| Snowdrift Stalker `wolf` | Grey Stalker | 24 | 6–11 | 10 | 14 | 0 | 14 | 0 | hunts | road, woods 3, ridge 15, heights 23, The Hollow Estate, The Summit, `hermit` | **Drift Fang** 1-3 › 1-2: x1, bleed 3 for 3 (72%); **Whiteout Lunge** 1-2 › 1-2: x1.2 |
| Rime Sentinel `footman` | Rime Captain | 32 | 5–9 | 2 | 0 | 20 | 6 | 20 | winds up | road, quarry 9, steps 19, heights 23, The Toll Gaol, The Hollow Estate, The Bridewell, The Cold Keep, The Summit, `hermit`, `tollgaol`, `bridewell`, `coldkeep` | **Icebound Halberd** 1-2 › 1-3: x1.1; **Frozen Shield Slam** 1-2 › 1-2: x0.5, push 1, stun 30% |
| Hearth Hag `cook` | Elder Hag | 22 | 4–8 | 5 | 6 | 0 | 8 | 0 | winds up at all | road, quarry 9, steps 19, The Hollow Estate, `tollgaol` | **Kindling Hook** 1-3 › 1-2: x1, bleed 4 for 3 (70%); **Bitter Hearth-Stew** 2-4 › 2-4: x0.4, stress 8, blight 3 for 3 (75%) |
| Rampouch `gnawer` | Old Rampouch | 28 | 6–12 | 7 | 10 | 0 | 14 | 0 | hunts | road, woods 3, ridge 15, The Toll Gaol, The Hollow Estate, The Bridewell, The Drowned Mine, The Cold Keep, The Summit, `bridewell` | **Icicle Impale** 1-2 › 1-2: x1.2; **Creeping Frostbite** 1-3 › 1-3: x0.7, blight 4 for 3 (70%) |
| Bludička `bride` | Old Bludička | 23 | 4.6–9.2 | 6 | 16 | 0 | 8 | 0 | frightens | road, graves 12, pass 21, The Hollow Estate, The Summit, `captive`, `hermit` | **Marsh-Light Lure** 3-4 › 1-4: x0, stress 10, marks; **Whisper of the Mire** 3-4 › all: x0.2, stress 8; **Drowning Reeds** 2-3 › 1-2: x0.8, bleed 2 for 3 (70%) |
| Mora `shade` | Elder Mora | 18 | 4.6–8.1 | 8 | 24 | 0 | 8 | 0 | frightens | road, graves 12, pass 21, heights 23, The Hollow Estate, The Bridewell, The Drowned Mine, The Cold Keep, The Summit, `captive`, `hermit`, `krakonos`, `bridewell`, `coldkeep` | **Chest-Pressing Dream** 3-4 › 2-4: x0.3, stress 12, −15 accuracy for 2; **Night Sweat** 2-4 › 1-3: x0.8, blight 3 for 3 (70%) |
| Carnival Puppet `marionette` | Master Puppet | 20 | 5–9 | 6 | 12 | 0 | 10 | 0 | drags | road, bog 6, water 17, The Hollow Estate | **Tugged Strings** 2-3 › 2-4: x0.5, pull 1; **Painted Fist** 1-3 › 1-2: x1 |
| Orloj Dancer `dancer` | First Dancer | 21 | 4.6–9.2 | 9 | 22 | 0 | 12 | 0 | frightens | road, graves 12, pass 21, The Hollow Estate, The Summit | **Striking Hour** 2-4 › all: x0.35; **Midnight Chime** 3-4 › 2-4: x0, stress 20, −15% damage for 2 |
| Blaník Knight `knight` | – | 60 | 9–16 | 4 | 4 | 35 | 10 | 40 | winds up | road (leads heavy groups), The Hollow Estate (the same), The Cold Keep, The Summit, `captive`, `hermit`, `coldkeep` | **Sleeper’s Cleave** 1-2 › 1-2: x1.15, bleed 3 for 2 (60%); **Vow of Waking** 1-2 › 1-4: x0, stress 14, marks; **Banner Sweep** 1 › all: x0.5 |
| Moss Matron `mold` | Elder Matron | 40 | 4–8 | 2 | 0 | 8 | 4 | 0 | winds up at all | road, quarry 9, steps 19, The Hollow Estate, The Drowned Mine | **Spore Cloud** 1-3 › all: x0.3, blight 2 for 3 (60%); **Bog Embrace** 1-2 › 1-2: x0.8, blight 4 for 3 (75%), heals itself 5 |
| Herbwife `herbwife` | Elder Herbwife | 24 | 4–8 | 4 | 4 | 0 | 6 | 0 | drags | road, bog 6, water 17, The Hollow Estate | **Poison Root Lash** 1-3 › 1-2: x0.8, blight 3 for 3 (70%); **Tonic Splash** 2-4 › 2-4: x0.5, blight 2 for 3 (80%), heals itself 3 |
| Polednice `polednice` | High Polednice | 30 | 6–11 | 7 | 8 | 0 | 14 | 0 | winds up at all | road, quarry 9, steps 19, heights 23, The Hollow Estate | **Harvest Scythe** 1-2 › 1-3: x1.1, bleed 3 for 3 (70%); **Noon Dread** 2-4 › 1-4: x0, stress 16, −10 accuracy for 2; **Reaping Sweep** 1-2 › all: x0.5 |
| Bone Peddler `peddler` | Master Peddler | 28 | 5–9 | 4 | 4 | 10 | 8 | 0 | drags | road, bog 6, water 17, The Hollow Estate | **Hooked Pull** 2-3 › 2-4: x0.6, pull 1; **Rattle of Bones** 1-4 › all: x0, stress 8; **Skull Staff** 1-2 › 1-2: x1, marks |
| Vodník `vodnik` | Old Vodník | 34 | 6–11 | 5 | 6 | 5 | 10 | 0 | drags | road, bog 6, water 17, The Hollow Estate, The Drowned Mine, `lastshift` | **Trident Jab** 1-3 › 1-2: x1, bleed 3 for 3 (70%); **Net Cast** 2-4 › 1-4: x0.3, stun 35%; **Drowning Pull** 1-3 › 3-4: x0.6, pull 2 |
| Frozen Miner `miner` | Frozen Foreman | 30 | 7–12 | 3 | 0 | 10 | 10 | 0 | winds up at all | road, quarry 9, steps 19, The Toll Gaol, The Hollow Estate, The Bridewell, The Drowned Mine, `lastshift`, `perkmistr`, `tollgaol`, `bridewell` | **Pickaxe Swing** 1-2 › 1-2: x1.2; **Cave-In** 1 › all: x0.45; **Dead Man’s Lamp** 2-3 › 1-3: x0.2, stress 10, −15 accuracy for 2 |
| Permoník `permonik` | Old Permoník | 23 | 4.6–9.2 | 8 | 14 | 5 | 10 | 0 | frightens | graves 12, pass 21, The Drowned Mine, `lastshift`, `perkmistr` | **Little Pick** 1-2 › 1-2: x1; **Loose Stone** 2-4 › 1-4: x0.6, stun 25%; **Three Knocks** 2-4 › 2-4: x0, stress 11 |
| Plague Ratcatcher `ratcatcher` | Master Ratcatcher | 24 | 4–8 | 6 | 8 | 0 | 8 | 0 | drags | road, bog 6, water 17, The Toll Gaol, The Hollow Estate, The Bridewell, The Drowned Mine, `lastshift`, `tollgaol`, `bridewell` | **Cage of Rats** 2-4 › all: x0.3, bleed 2 for 3 (55%); **Censer of Rot** 2-4 › 1-3: x0.6, blight 4 for 3 (80%); **Hook Yank** 1-3 › 1-2: x0.8, pull 1 |
| Antlered Warden `warden` | – | 46 | 7–13 | 4 | 6 | 15 | 10 | 30 | winds up | road, quarry 9, steps 19, heights 23, The Hollow Estate, The Bridewell, The Cold Keep, `captive`, `lastshift`, `bridewell`, `coldkeep` | **Thorn Lash** 1-2 › 1-3: x0.9, bleed 4 for 3 (75%); **Antler Charge** 1-2 › 1-2: x1.15, push 1, stun 25%; **Warden’s Howl** 1-3 › all: x0.2, stress 10 |
| Čert `cert` | Old Čert | 22 | 5–10 | 9 | 18 | 0 | 14 | 0 | hunts | road, woods 3, ridge 15, The Hollow Estate, The Bridewell, The Drowned Mine, The Cold Keep, The Summit, `captive`, `bridewell` | **Jester’s Dagger** 1-3 › 1-2: x1, bleed 3 for 3 (75%); **Jingling Bells** 2-4 › 2-4: x0, stress 14, −10 accuracy for 2 |
| Bog Hulk `hulk` | – | 52 | 9–15 | 2 | 0 | 20 | 8 | 40 | winds up | road, quarry 9, steps 19, The Hollow Estate, The Bridewell, The Drowned Mine, `captive`, `lastshift`, `bridewell`, `coldkeep` | **Crushing Fist** 1-2 › 1-2: x1.2; **Mud Slam** 1-2 › all: x0.5; **Sinking Mire** 1-3 › 1-3: x0.5, −15 dodge for 2 |
| Rime Spinner `spinner` | Elder Spinner | 25 | 4.6–9.2 | 6 | 14 | 0 | 8 | 0 | frightens | road, graves 12, pass 21, heights 23, The Hollow Estate, The Drowned Mine, The Cold Keep, The Summit, `captive`, `lastshift`, `hermit`, `coldkeep` | **Frost Thread** 3-4 › 1-4: x0.4, −10 accuracy for 2; **Winter Whisper** 3-4 › 2-4: x0, stress 14; **Frostbite Touch** 2-3 › 1-3: x0.8, blight 3 for 3 (70%) |
| The White Alpha `alpha` | – | 34 | 7–12 | 11 | 16 | 5 | 14 | 0 | – | `wolfroad`, `hermit`, `krakonos` | **Pack Leader’s Bite** 1-3 › 1-2: x1.1, bleed 3 for 3 (75%); **Hamstring** 1-2 › 1-3: x0.7, −3 speed, −6 dodge for 2; **The Pack Answers** 1-4 › all: x0, stress 8 |
| Krakonoš `krakonos` | – | 280 | 19.6–33.9 | 5 | 6 | 25 | 8 | 60 | – | `krakonos` | **Staff of the Ridge** 1-3 › 1-2: x1.1, stun 30%; **Avalanche** 1-4 › all: x0.5, −3 speed for 2; **Whiteout** 1-4 › 2-4: x0.3, stress 9, −12 accuracy for 2; **The Mountain Calls Your Name** 1-4 › 3-4: x0.5, stress 14, pull 2 |
<!-- /gen -->

## Quirks, moods and trinkets
RULES 10.
<!-- gen:traits -->
| Quirk |  | What it does |
| --- | --- | --- |
| Steady Hands | good | +5 accuracy |
| Iron Stomach | good | +25% blight resist |
| Thick Skin | good | +8% protection |
| Keen Eye | good | +4% crit |
| Unshakeable | good | −20% stress taken |
| Brawler | good | +10% damage |
| Light Footed | good | +6 dodge |
| Early Riser | good | +1 speed |
| Stout | good | +10% max HP |
| Scar Tissue | good | +25% bleed resist |
| Light Sleeper | good | −10% stress taken |
| Deadeye | good | +8 accuracy |
| Nervous | bad | +15% stress taken |
| Bad Back | bad | −1 speed |
| Glass Jaw | bad | −6% protection |
| Shaky Aim | bad | −5 accuracy |
| Thin Blood | bad | −25% bleed resist |
| Somnambulant | bad | +10% stress taken |
| Clumsy | bad | −5 dodge |
| Frail | bad | −10% max HP |
| Queasy | bad | −25% blight resist |
| Weak Grip | bad | −10% damage |
| Dull Instinct | bad | −4% crit |

| Mood |  | What it does | May refuse a turn |
| --- | --- | --- | --- |
| Fearful | affliction | −8 accuracy, may refuse to act | 20% |
| Hopeless | affliction | −20% damage, may refuse to act | 15% |
| Paranoid | affliction | −2 speed, healing unsettles them, may refuse to act | 15% |
| Abusive | affliction | +2% crit, barks stress the party, may refuse to act | 15% |
| Irrational | affliction | −10 dodge, −4% crit, may refuse to act | 20% |
| Masochistic | affliction | −10% protection, +10% damage, may refuse to act | 20% |
| Selfish | affliction | −10% damage, −1 speed, may refuse to act | 15% |
| Courageous | virtue | +15% damage, +4% crit | – |
| Focused | virtue | +10 accuracy, +2 speed | – |
| Stalwart | virtue | +15% protection, −30% stress taken | – |
| Vigorous | virtue | +15% max HP, +15% bleed & blight resist | – |
| Nimble | virtue | +12 dodge, +1 speed | – |
| Lucid | virtue | +6% crit, +8 accuracy | – |

| Trinket | From | What it does |
| --- | --- | --- |
| Lantern of the First Keeper | anywhere | +10% damage, −4 dodge |
| Widow’s Locket | anywhere | −25% stress taken, −8% damage |
| Wolf Fang Charm | anywhere | +6% crit, +5 accuracy |
| Porcelain Eye | anywhere | +8 dodge, +10% stress taken |
| Steward’s Spare Key | anywhere | +12% protection, −2 speed |
| Frostbitten Rosary | anywhere | +15% blight & bleed resist |
| Cracked Hunting Horn | anywhere | +2 speed, −6 accuracy |
| Ancestor’s Signet | anywhere | +15% damage, +15% stress taken |
| Silver Bell | anywhere | +12% healing done |
| Estate Wine, Unopened | anywhere | +12% max HP, −1 speed |
| Hare’s Foot | anywhere | +10 dodge, −10% max HP |
| Bone Dice | anywhere | +8% crit, −8% protection |
| Apothecary’s Sigil | anywhere | +15% healing done, −1 speed |
| Bear Pelt Clasp | anywhere | +15% max HP, −5 dodge |
| Hound’s Collar | anywhere | +20% bleed resist, −4% crit |
| The Steward’s Dismissal Letter | the boss of The Hollow Estate | +8% protection, −20% stress taken |
| The Perkmistr’s Lamp | the boss of The Drowned Mine | +10% damage, +6 dodge, −10% stress taken |
| Krakonoš’s Walking Staff | the boss of The Summit | +2 speed, +6% protection, −10% stress taken |
<!-- /gen -->

## Finds
What may come out and how likely (the words: RULES 17).
<!-- gen:curios -->
| Where | Find | Bare hands | Item | With the item |
| --- | --- | --- | --- | --- |
| Mountain Road | Overturned Coach | lootSmall 50%, hurt 50% | Shovel | loot 75%, heirloom 25% |
|  | Wayside Shrine | stressHeal 55%, stress 45% | Lantern Oil | stressHeal 100% |
|  | Frozen Well | lootSmall 55%, disease 45% | Shovel | loot 70%, heal 30% |
|  | Snowbound Strongbox | loot 50%, trap 50% | Skeleton Key | loot 100% |
|  | Collapsed Cairn | hurt 55%, lootSmall 45% | Shovel | loot 65%, heirloom 35% |
|  | Abandoned Supply Cart | heal 50%, trap 50% | Skeleton Key | loot 70%, heal 30% |
|  | Roadside Gibbet | lootSmall 40%, stress 60% | Shovel | stressHeal 70%, heirloom 30% |
|  | Charcoal Burner’s Kiln | stressHeal 55%, hurt 45% | Shovel | loot 60%, heal 40% |
|  | Woodcutter’s Stack | lootSmall 50%, hurt 50% | Rations | stressHeal 60%, heal 40% |
|  | Hunter’s High Seat | lootSmall 45%, trap 55% | Bandages | loot 65%, heal 35% |
|  | Toll Bell | lootSmall 25%, stressHeal 40%, stress 35% | – | – |
|  | Field Scarecrow | lootSmall 45%, heirloom 15%, trinket 10%, disease 30% | – | – |
|  | Ice-Fisher’s Hole | loot 30%, lootSmall 20%, heal 15%, hurt 35% | – | – |
| The Hollow Estate | Locked Strongbox | loot 55%, trap 45% | Skeleton Key | loot 100% |
|  | Ancestor’s Portrait | stress 50%, quirk 50% | – | – |
|  | Snowdrift Grave | lootSmall 50%, disease 50% | Shovel | loot 80%, heirloom 20% |
|  | Dining Table, Set for Twelve | heal 45%, stress 55% | – | – |
|  | Confessional | stressHeal 55%, stress 45% | Skeleton Key | stressHeal 100% |
|  | Rubble-Choked Doorway | hurt 60%, lootSmall 40% | Shovel | loot 70%, heirloom 30% |
| Prisons and every rescue | Locked Strongbox | loot 55%, trap 45% | Skeleton Key | loot 100% |
|  | Confessional | stressHeal 55%, stress 45% | Skeleton Key | stressHeal 100% |
|  | Rubble-Choked Doorway | hurt 60%, lootSmall 40% | Shovel | loot 70%, heirloom 30% |
|  | The Stocks | lootSmall 50%, stress 50% | Skeleton Key | loot 75%, trinket 25% |
|  | The Gaoler’s Ledger | lootSmall 45%, stress 55% | Lantern Oil | stressHeal 70%, loot 30% |
| The Drowned Mine | Derailed Ore Cart | lootSmall 50%, hurt 50% | Shovel | loot 75%, heirloom 25% |
|  | Saint Barbara’s Niche | stressHeal 50%, stress 50% | Lantern Oil | stressHeal 70%, heal 30% |
|  | Canary Cage | stressHeal 35%, quirk 35%, stress 30% | – | – |
|  | Winch over the Flooded Shaft | lootSmall 40%, trap 60% | Skeleton Key | loot 90%, trinket 10% |
|  | Powder Store | lootSmall 45%, hurt 55% | Lantern Oil | loot 70%, heirloom 30% |
|  | Vein of Native Silver | lootSmall 55%, disease 45% | Shovel | loot 85%, stress 15% |
| The Summit | Weather Cross Beacon | beacon 100% | Lantern Oil | beacon 100% |
|  | Horn Sledge | lootSmall 50%, stress 50% | Shovel | loot 75%, heirloom 25% |
|  | Travellers’ Cairn | stressHeal 40%, quirk 30%, hurt 30% | – | – |
|  | Herbs under the Snow | heal 45%, disease 55% | Shovel | heal 70%, quirk 30% |
|  | Surveyor’s Iron Box | lootSmall 40%, trap 60% | Skeleton Key | loot 75%, trinket 25% |
|  | The Hay Rack | stressHeal 35%, quirk 35%, stress 30% | – | – |
|  | Wayside Shrine | lootSmall 45%, stress 55% | Lantern Oil | stressHeal 60%, trinket 40% |
<!-- /gen -->
