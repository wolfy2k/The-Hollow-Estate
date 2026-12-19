# Design rules: the Ještěd Road (owner decisions, keep them)

- The road is the core level and the only one on a new game. Forward only; progress is counted in **camps**, one every
  `TUNE.exterior.campGap` (5–8) crossroads, rolled anew for every run (`map.campSeed`, `campGap`/`campDepthOf`/`stretchOf`
  in expedition-camp.js; saves from before keep `campInterval` 5). The camp stays hidden until the junction before it shows
  its board; the top bar shows faint "maybe" pips and "in 2–5 steps" until then. Village edge = camp 0. Camps never hold enemies; room type `'milestone'` is the camp (save compat).
- `G.path.best` = furthest camp ever reached, the player's score; it never drops (wipe, flare, retreat all keep it). Runs continue from
  `best` by default; the embark picker can start from scratch or any lower camp. Only arriving at a camp beyond `best` bumps it,
  grants `newBestCrests` and can offer a discovery board.
- Ways home: camp carriage (safe, full loot), Signal Flare (mid-road), Retreat (drops 40% gold), or a wipe.
  Road bonus (one number, `roadBonus`): `depthBonusGold` per step walked this run, x(1 + `campBonus` 10% per camp reached
  THIS run, max +`campBonusCap`). Ride Home pays all of it, a Signal Flare `flareBonusShare` (half), retreat or wipe nothing.
  The camp banner, hint and Ride Home confirm weigh "ride home now" against the next camp's bonus, new-best crest and danger.
- The camp nudges the player to stay and risk: Ride Home / the carriage opens "Ride home?" (+X banked, what pressing on risks and
  offers; Stay at camp is the main button). Leaving by a signpost board NEVER asks: the camp banner and hint already say what is at
  stake ("Ride home: +860g safe · Press on: risk 860g and all finds for +585g more at Camp 3"). With nothing carried (a fresh start from
  a camp) Ride Home says so and offers Stay / "Ride home anyway".
- No free rerolls: a trip that turns back before marching a leg (Ride Home or Retreat at the start, nothing found) is idle
  (`tripWasIdle` / `finishIdleTrip`): "Turned back", the pack returns, and NO week passes (relief beds, resting heroes, coach,
  shop, return heal and quirk rolls all untouched). The start map of each departure camp is kept in `G.path.depart[N]`
  (`departureMap`) until a party marches out of it (`leaveDeparture`), so setting out again shows the same signpost. A WIPE, on the road or in the manor, loses everything carried (gold, crests, busts, named finds: `forfeitSpoils`).
- Signpost hints: a labelled Discovery shows what the road shows from afar (`EXT_SIGN_HINTS` per curio, risky gambles sound
  ominous); a Stash shows one of `EXT_STASH_HINTS` (stable per crossroads). Hints never reveal the outcome.
- Oil, food and Rest by the Fire work only at camps on the road. Fights: 1 per stretch + `fightSecondChance` of a 2nd (a 7–8 stretch: `fightLongChance` of 3),
  never adjacent, never right before a camp. On top of that each stretch has `ambushChance` (30%) of ONE roadside ambush on a leg
  (planned per stretch in `isAmbushLeg`; never the leg into a camp, never the leg into or out of a scheduled fight; it replaces that leg's
  curio roll; plain foes, no bonus gold) so a stretch cannot always be walked without fighting; Foes boards show level (Weak/Foes/Hard) and bonus gold. Fleeing on the road falls back to the previous signpost (the foes keep their crossroads, wounds and all; never a skip past them); fleeing a roadside AMBUSH is different: it was a random event, so the stretch's ambush is re-rolled from that leg on (`rerollAmbush`) and costs
  stress + `fleeGoldDrop` gold + `fleeTorch` light. Enemy strength steps up once per camp level
  (`extLevel` = the stretch walked, the last camp passed; `TUNE.exterior.scale`, knee past camp 12; new enemy kinds join at camps 1/3/6, and the
  camp banner announces the new strength and foes); ambushes use the stretch they are on;
  the road bonus counts steps walked this run (`roadBonus`; crests/busts/trinket still from `exteriorDepthBonus`), so high camps are not free money.
- Signposts never repeat a board: one junction holds at most one Quiet Track, one Discovery, one Stash and one Uncharted board
  (foes boards differ by threat). A Quiet Track is the long way round: `TUNE.exterior.quiet` makes its road `lenMul` (2x) longer
  at the same walking pace, burns only `torchMul` of a leg's light and eases `calm` stress from every hero on arrival.
- Light on the road: a stretch drains `torchStep` (~47); resting by the camp fire sets light to `max(light + restTorchGain, restTorchFloor)`,
  so the lantern is never permanently dead even with no oil (it settles near Dim at fights). Oil (+25, camp-only) is what keeps the party
  Bright/Radiant: ~0.7 oil per camp. Fights only fall on steps 1-3 of a stretch, so light on arrival at a camp matters only while above 0.
  (Before this, drain was 12-16 and rest +15, so the lantern died for good at ~camp 5.)
- Locations (`LOCATIONS`, `G.locations`): the Frozen Manor is hidden until its board appears at the first new-best camp >= `manorCamp` (5).
  Its quests post over time (`QUEST_SCHEDULE`, `TUNE.quests`): 2 at discovery, +1 per 2 finished expeditions, boss once all are posted
  and 3 manor missions are done. Future locations are framework only: no new content without the owner.
  The framework (difficulty from the best camp, first-clear heirlooms, boss trinket, advised levels, Notice Board gate) is in
  `docs/DESIGN-LOCATIONS.md`: a location mission scales like the road at its *effective camp* = `max(unlock camp, best) + offset`
  (offsets short +1, gather +1, medium +3, long +5, captive +4, boss +4), so a location is always harder than the road and pays more (road income was cut: `depthBonusGold` 18, `findGoldMult` 1.1). Hero unlocks: the stagecoach brings only 6 classes at the start; the other 6 (`HERO_QUEST_CLASSES`) are freed one at a time by a "free the prisoner" quest (`captive`). At most ONE such quest is open (`G.quests.heroQuest`); it is posted in a random discovered location that has a captive mission (`postHeroQuest`), every `perReveal` expeditions after the previous hero is freed. Beating the captors recruits the hero and adds his class to the stagecoach pool (`G.quests.freed`).
- Balance numbers (scaling, threat levels, torch drain, flee cost, stress pace: `enemyMult`, Dim `roundStressLow`, relief prices) are first guesses: tune by playing from camps 1, 5, 10, 20 via
  `?fixture=exterior&start=N`.
- Hero XP (owner decision, 2026-12-17): XP is paid on return only. A camp, objective or boss pays `xpWin` (3); a Signal Flare or a
  retreat pays 1 per battle won this run (`EXP.wins`), at most `xpFlare` / `xpLoss` (2), so leaving without a fight earns nothing.
  Levels follow `TUNE.expedition.xpLevels` [0,6,16,30] (Level 4 after ~10 wins). Each level above the first: +4 HP, +1/+2 damage,
  −`TUNE.stress.levelRes`% (5) stress taken.

## Status
Done: core bug pass, UI/UX + graphics overhaul (combat spatial cues, skill cards, nameplates/intents with target ranks, Hub/Embark/Summary,
portrait-mobile layout, 2x2 portrait skill grid), the endless *Ještěd Road* (parallax renderer, signposts, roadside finds/ambushes, camps with
`G.path.best`, start-from picker, depth scaling, Signal Flares, baked camp art), discoverable locations + quests over time (`js/locations.js`),
4-of-5 skill kit per hero, accessibility (Text size everywhere, keyboard door/board choice, live regions, canvas label, reduced-motion prompt),
type check (`dev/types.d.ts` closed interfaces), check script, fixtures + smoke (`41/41`), 49 JS files, central `js/data-tuning.js`.
Size budgets are a ratchet (`tools/size-baseline.json`): all files are <350 lines and all functions <=60; only ~290 legacy >140-char lines remain (`node tools/check.mjs --sizes`, worst: embark, hub, scene-skillbar, ui-modal). They may shrink but never grow; after wrapping some run `node tools/check.mjs --update-baseline`. `check` also fails if `docs/CODEMAP.md` is stale.
