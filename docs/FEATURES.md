# Everything the game has

One line per feature: what it is, then **where it is explained** and `the files`. **RULES n** = chapter n of `docs/RULES.md`, where every rule stands in full; other names are docs on how it looks, why it is so, or how it is built. Read this before you plan or add anything: it tells you what already exists,
so nothing is built twice and nothing is forgotten when a rule changes. Numbers are not repeated here; they live in `js/data-tuning.js` (`TUNE`) and the linked docs.
`npm run check` fails when a file in `js/` or a named thing of the game (house, visitor, person, place, worksite, setting) is missing here.

## The campaign
- **Week**: every expedition (or a week spent at home) turns the week: builders finish, resting heroes return, new recruits and shop trinkets, visitors. RULES 1 · `state` `hub`
- **Money**: gold, crests ◆ and busts ♟ (house upgrades). RULES 2, DESIGN-ECONOMY (why) · `hub-town`
- **Goal**: three bosses (Steward, Perkmistr, Krakonoš), each a **seal** told once in its own window; the village goes on after the third. The **final boss is not built**: his ending window with the recap exists
  (`villageVictoryCheck`), but nothing sets `G.campaignWon` yet, and no text may promise him. RULES 18, TODO · `locations` `village` `expedition-finish`
- **Save**: after every step, in the browser, with a backup copy that is read when the save is damaged; a game closed in a fight neither loses nor doubles anything. RULES 24, README · `state`
- **Title screen**, loading screen (the lantern as the gauge), new campaign / continue, version and date. CLAUDE, DEPLOY · `hub` `init` `scene-lantern-art`

## Heroes
- **12 classes**, six from the start (knight, warden, witch, alchemist, hunter, cantor), six freed from prisons and places (reaver, hussite, pilgrim, nun, zealot, harpooner). RULES 7 and 18, DESIGN-SKILLS · `data-classes`
- **Skills**: six per class opened by level, four carried, two of them chosen from Level 3, a master skill once a fight at Level 5; combos, rest, uses, guard, taunt, block, ward, strike back, extra turn. RULES 9, DESIGN-SKILLS · `skills` `village-skills` `combat-rules`
- **Skill preview**: on the hero page every skill is played on a small stage. DESIGN-SKILLS, SUBSYSTEMS "Recorded fights" · `skill-show`
- **Level, weapon, armour, training**: XP comes from fights; levelling is free, on the hero page; gear (Blacksmith) and training (Guild Hall) cost gold. RULES 8 · `hub-roster`
- **Stress**: a second HP bar that never falls by itself; what raises it, what eases it, the breaking point at 100, the heart attack at 200. RULES 11 · `combat-effects` `expedition-curio`
- **Quirks** (good and bad), **afflictions** and **virtues** (from breaking under stress), Death's Door, permanent death. RULES 10 and 22, RULES-TABLES · `data`
- **Trinkets**: two worn per hero; found, bought in Supplies, one from each boss. RULES 10, RULES-TABLES · `village-trinkets`, table `TRINKETS` in `data`
- **Roster and hero page**: sorting, stats, skills, gear, trinkets, dismissing (severance pay); room for 10 heroes, more with the Stagecoach; clicking a hero’s nameplate during an expedition opens their hero page in read-only mode. RULES 7, VILLAGE · `village-roster` `village-hero` `expedition-input`

## The village (map)
- **The map** itself: one world from the village to the last camp reached, build mode by drag, tap or keyboard, moving and demolishing. VILLAGE · `village-state` `village-build` `village-keys` `village-keep` `village-ready` `village-ground` `village-deco` `village-art`
- **Ten houses**. RULES 4, VILLAGE · `village-pages`
  - Stagecoach (recruits, veterans for gold) `village-coach` · Supplies (provisions, trinkets) · Graveyard (names, epitaphs; recruits come calm) · Notice Board (advice as a button, the visitor, three tabs: Quests with the Fit word of the best four, Heroes, Village) `hub`
  - Archive (below) · Tavern (a little stress off, still ready) · Abbey (a lot off, rests a week) · Sanitarium (afflictions, bad quirks) · Blacksmith · Guild Hall
- **Builders**: one job a week (house, upgrade or worksite), shown with scaffolding and a build when done. RULES 3, VILLAGE · `village-job` `village-scaffold` `village-construct`
- **Worksites** outside the village, two of three: Hunter’s Lodge, Gold Mine, Veterans’ Camp; heroes work there, and the whole village may spend a week at home. RULES 5 · `hub-works` `village-works`
- **Visitors** with a choice of two. RULES 6 · `village-visit` `village-visit-cause` `village-visitor`
  - in turn: Master carpenter, Monk, Storekeeper, Family on the run (their eldest joins later), Merchant, Dice player, Old soldier, Widow
  - for a reason: Death (gives a fallen hero back for a price), Quartermaster (after three or more died), Pilgrims, Deserter, Hunter, Tax collector
- **Archive**: the chronicle week by week, notes on foes, both bought by the page; **recorded fights** to watch again and the **map of the way walked**. RULES 4, SUBSYSTEMS "Recorded fights"
  · `archive` `record` `record-store` `replay` `replay-mini` `village-archive` `village-archive-page` `village-archive-way` `village-archive-land`
- **Lit houses**: a light only where the player can do something now. RULES 4, VILLAGE "Life" · `village-state` `village`
- **First steps**: four guided steps in a new village. VILLAGE "First steps" · `village-guide`
- **Growth**: Hamlet, Village, Town, and steps in between with every house and upgrade: wall, streets, lamps, the heroes’ fire, house pictures. Looks only. RULES 3, VILLAGE · `village-growth` `village-wall` `village-streets` `village-fire` `village-items` `village-craft`
- **Life** (looks only). VILLAGE · villagers and your own heroes walking `village-life` `village-figures` `village-stride` `village-folk` · what they stop to do `village-doings` · people at work (masons, stakes, wood, kettle, broom, snowman) `village-toil` · draft horse `village-horse`
  · weather of the week (calm, snow, wind, fog): the air and its sound `village-weather`, the ground, trees, walls and houses in it `village-weather-land` · mood after the last expedition `village-mood` · weekly tales (snowman, fallen spruce, scarecrow, cart) `village-weekly` `village-week-art` · eyes and wolves past the gate `village-wilds`
  · lands of the road `village-lands` · ways to the places `village-ways` · trees `village-trees` · sounds of the houses in view `village-sound`

## Setting out
- **Road Gate**: where to (the road from any camp reached, or a quest), a recommended start, a pack of 16 spaces suggested for each expedition, the party of four by drag or tap. RULES 14, VILLAGE · `embark` `embark-party` `embark-drag`
- **Ready parties**: Last, Strongest, Rested; best ranks. RULES 14 · `embark-party`
- **Fit word** (Comfortable, Fair, Hard, Brutal): how hard it is for this very party; on the road's signposts it also counts wounds, stress and missing heroes, for a quest its length or its boss. RULES 14, DESIGN-LOCATIONS (how it was fitted) · `locations`
- **Provisions**: food, oil, bandage, antivenom, key, shovel, Signal Flare; one shared pack. RULES 13 · `PROVISIONS` in `data`, `scene-supplies`

## The Mountain Road
Rules: RULES 15 to 17 and 23. Decisions and why: DESIGN-ROAD.
- **Stretches between numbered camps**: four layouts (two ways that cross, a late fork, three ways, foes on both), turnings with a stash or a lean-to. · `expedition` `expedition-exterior` `expedition-paths` `expedition-walk`
- **Camps**: pay that grows, rest by the fire, a start for the next trip, Ride home. · `expedition-camp` `scene-camp-gather` `scene-camp-art`; its pictures in ink `scene-ink`
- **Ways home**: Ride home, Signal Flare, Retreat (costs gold), a wipe (all lost); a trip that turned back at once costs no week. · `expedition-camp` `expedition-finish`
- **People** with one offer each: Gambler (the **wager**), Charcoal burner, Wounded traveller, Old messenger, Smuggler, Scribe, Hurdy-gurdy man, Woman with a hook, Barber-surgeon, Stray soldier. · `expedition-people` `expedition-wager` `scene-exterior-people`
- **Finds**: 13 roadside curios, some gambles no item makes safe, and stashes. · `expedition-curio` `expedition-errand` (one hero walks up to it), table `EXT_CURIOS` in `data-missions`
- **Blocked ways**: a snow slide or rubble stops the party until one hero clears it with a shovel or all of them dig by hand, on the road and in every place. RULES 19 · `expedition-block` `scene-block` `scene-block-fall`
- **Regions**: from Camp 3 each stretch has its own foes and its own country to walk through (nine lands: `scene-exterior-lands`; on the road map: `expedition-map-country`). RULES 15
- **On the way** between two crossroads, the more often the darker the lantern: finds, **ambushes** (below Bright they find your ranks mixed up: `ranksMixed` in `combat`), snow slides, **traps** that hurt everybody; the Light panel shows how often. RULES 15 · `roadEvent` in `expedition-paths`, `springTrap` in `expedition-walk`
- **On the way to a new room** the light decides too: traps (the same one, everybody is hurt) and blocked ways, the more often the darker; hunger and lucky scouting in any light. RULES 19 · `placeEvent` in `expedition-walk`
- **Light is knowledge**: five bands decide what signposts, doors, maps and foes' shadows tell; walking in the dark costs stress; a will-o'-the-wisp in Pitch Black. The Light panel (L): a meter, oil to burn, the light now beside any other level, and **light alerts**. RULES 12 · `expedition-dark` `scene-lantern`
- **Maps** (M): uncovered by the lantern on the road, floor plans in houses, prisons and the mine, the ridge on the Summit. · `expedition-map` `expedition-map-land` `expedition-map-country` `expedition-map-plan`

## Places off the road
Rules: RULES 18 and 19. Looks and how to add one: DESIGN-LOCATIONS. Found at their camp; quests are posted over time; the sign at the camp is a door too (`expedition-gate`). Words: `data-places` `data-prisons` `data-summit`, quests `data-missions`.
- **The Hollow Estate** (Steward), **The Drowned Mine** (Perkmistr), **The Summit** (Krakonoš; clearings out of doors).
- **Three prisons**: The Toll Gaol, The Bridewell, The Cold Keep: one short rescue each; the freed hero is seen walking out. · `scene-freed`
- **Kinds of quests**: explore, gather, rescue, boss; on the Summit also reach the cross, light the weather crosses (their fire feeds the lantern), hunt the White Alpha, a race with the storm. · `expedition-summit`
- **Summary**: one window for every end of an expedition. SUBSYSTEMS "The summary" · `expedition-summary`

## Fights
- **Turns and ranks**, aim preview, move, pass, flee (never from a boss), provisions in a fight. RULES 20 · `combat` `combat-actions` `combat-effects` `combat-flow`
- **Foes**: 32 kinds, how they choose, and **big attacks told by a shadow** a round ahead (blow, hunt, dread, drag; stun, guard, step away). A foe stands **open** after a drag, a stun in time, a guard or a taunt. RULES 21, DESIGN-FOES · `data-enemies` `combat-foes` `scene-omens`
- **Foes in sight**: who holds a crossroads of the road or a clearing of the Summit stands by its signpost as the party walks up; the boards are read after the win. RULES 20, DESIGN-ROAD (why) · `combat` (`foesAwait`) `scene-foes-ahead`
- **Superiors**: from `TUNE.superior.from` on one ordinary foe of a fight may be a stronger one of its kind with its own name, the likelier the further the camp; beating it gives the party HP and calm, on a road signpost also gold. RULES 21, DESIGN-FOES (why) · `combat-foes` (`supRise`, `supBeaten`) `data-enemies` (`SUPERIORS`)
- **Narrator**, and the words of an afflicted hero who refuses to act (the other barks are kept but not shown). SUBSYSTEMS "Messages", TEXTS · `data-narration`

## Screens, comfort, sound
- **Settings**: `lang` (Language, shown once there is a second one), `text` (Text size), `motion` (Reduced motion, asked once when the system wants it), `run` (Always run: every walk as if tapped), `quick` (Quick fights: fights and their messages go `ms.quick` times as fast, a message stays at least `ms.quickRead`), `tutOff` (First-time guidance), `narration`, sound on/off, `music` and `sfx` levels, Fullscreen,
  version and **Update**; in the Light panel `lightAlerts`. `vHint`, `motionSet`, `motionAsked`: asked or shown already. · `ui-modal` `ui`
- **First-time guidance**: one tip at a time, once each (`G.tut`, kept in the campaign), besides the village's first steps. Settings, First-time guidance Off and On again shows them all once more. · `ui-modal` `scene-message`
- **How to play**: five chapters (Start, Road, Fights, Stress, Light): **change them when a rule changes**. · `ui-modal`
- **One message panel** on expeditions: line, event, gain, tip. SUBSYSTEMS "Messages" · `scene-message`
- **One look**: buttons, windows, tags, icons. DESIGN-SYSTEM · `ui-widgets` `ui-toast`
- **Controls**: mouse, touch, all keys (README); pinch enlarges stage or map; phones upright and on their side; screen readers. SUBSYSTEMS · `core` `zoom` `expedition-input` `scene-ways` `scene-skillbar` `scene-hud`
- **Languages**: only English is built in; everything is ready for more. TEXTS · `i18n`
- **Installable, plays offline**, own version number per deploy, access key of the web copy. DEPLOY · `ui`
- **Sound**: music per place, ambience, effects, all made in code. SOUND · `audio*`

## How it is drawn
- **Figures**: heroes and foes posed live on the GPU, walking, running, striking, winning. FIGURES, PARTS-SHEET · `scene-paint*` `scene-press*` `scene-figures` `scene-sprites` `scene-poses` `scene-footwork` `scene-errand` `scene-plates`
- **Places**: estate, prisons, mine, Summit `scene-interior*` `scene-props*` `scene-doors`; the camp and all finds in ink (`assets/ink-*`) `scene-ink` `data-ink`, the signposts of the road and the Summit too `scene-signpost-ink`; road `scene-exterior*` `scene-bg*`; trees and clouds `scene-land`, the weather of the road grows with its lands (wind, snow, sky), one wind for snow, trees, signs and smoke, its direction by camp; the Summit's spruces and lantern sway with its own `scene-exterior-life` (LAND-ART). SUBSYSTEMS
- **Effects and light**: `scene-fx*`. SUBSYSTEMS
- **Frame and speed**: `scene-layout` `scene-render` `scene-passes` `scene-still` `scene-sheet` `scene-ahead` `scene-quality` `pictures`. PERFORMANCE

## Tools for whoever works on it
- **Dev menu** in the game (any quest, camp, visitor, person, foe, light): DEV-HARNESS · `dev-menu` `dev-levels` `dev-stage` `dev-stats` `dev-sound`
- **Bug reports** while playing (Dev menu: the bug button or B): one window with each remark and the exact state of the game; Hand over saves a file and copies a text for a chat, `npm run shot -- --bug=` opens a bug again: DEV-HARNESS · `dev-bugs`
- **Checks, smoke tests, screenshots, fixtures**: DEV-HARNESS. **Balance simulator**: BALANCE-TOOLS, what it measured: BALANCE-DATA. **Sound without ears**: SOUND. **Deploy**: DEPLOY.
- **The rulebook check** (`npm run rules`): every rule stands in RULES, and a changed rule function asks for its chapter to be read again. RULES, last section.
- All numbers: `data-tuning`.

## Not in the game
Turned down, only proposed or not built yet, so nobody adds or promises it by accident: the final boss, the travelling lantern with warmth and frost, house specialisations; the campaign pace plan (PLAN-PACE), what was tried in balance (end of BALANCE-DATA), ideas not done in VILLAGE, open tasks in `TODO.md`.
