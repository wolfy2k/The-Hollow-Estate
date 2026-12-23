# Design rules: the Mountain Road (owner decisions, keep them)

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
- **Pay follows the party (owner decision 2026-12-21, instead of a Darkest-Dungeon level floor):** every gold source on the
  road and in locations (won fights `fightPay`, finds and curios `areaPay`, each step of the road bonus `paidSteps`) is
  multiplied by `fitPay`: (the FRESH party's Fit ratio there / `payAt`)^`payExp` within `payMin`..`payMax` (`TUNE.locations.fit`).
  A stretch that is easy for the party's gear and levels pays as little as x0.1, a hard one up to x1.3; wounds do not count.
  So farming the start of the road with a strong party stops paying. Shown before it happens: road foes boards show the full
  gold of a win, embark shows the start camp's multiple and the camp where full pay begins, and a location mission below
  the party gets a "Gold xN" chip.
- **Number = gold, colour = how hard for this party (owner 2026-12-23); foe strength is never a multiplier or a number.** Reason, measured:
  a geared party reads Comfortable from the edge to Camp 20 and a fresh one Brutal from Camp 4 on, so the Fit word alone hides that every
  camp is harder, while the gold of a won fight grows with every camp. `roadWinGold` = a normal board's average win. Same language as
  the signposts: the top bar's "⚔ ~480g" (Fit colour), the map, the camp banner ("so far ~310g"), and the climb (`climbHTML`: a step per
  camp, higher and redder via `fitTint`) that picks the start on embark and stands in the Ride home? panel. Embark reckons a fresh party,
  the road counts wounds and stress. Quest cards show one difficulty mark (Fit) and the advised level.
  The camp banner, hint and Ride Home confirm weigh "ride home now" against the next camp's bonus, new-best crest and danger.
- The camp nudges the player to stay and risk: Ride Home / the carriage opens "Ride home?" (+X banked, what pressing on risks and
  offers; Stay at camp is the main button). Leaving by a signpost board NEVER asks: the camp banner and hint already say what is at
  stake ("Ride home: +860g safe · Press on: risk 860g and all finds for +585g more at Camp 3"). With nothing carried (a fresh start from
  a camp) Ride Home says so and offers Stay / "Ride home anyway".
- No free rerolls: a trip that turns back before marching a leg (Ride Home or Retreat at the start, nothing found) is idle; so is a Signal Flare
  fired at the first crossroads with nothing gained (`flareIsIdle`; the flare is spent). An idle trip is
  (`tripWasIdle` / `finishIdleTrip`): "Turned back", the pack returns, and NO week passes (relief beds, resting heroes, coach,
  shop, return heal and quirk rolls all untouched). The start map of each departure camp is kept in `G.path.depart[N]`
  (`departureMap`) until a party marches out of it (`leaveDeparture`), so setting out again shows the same signpost. A WIPE, on the road or in the estate, loses everything carried (gold, crests, busts, named finds: `forfeitSpoils`).
- Signpost hints: a labelled Discovery shows what the road shows from afar (`EXT_SIGN_HINTS` per curio, risky gambles sound
  ominous); a Stash shows one of `EXT_STASH_HINTS` (stable per crossroads). Hints never reveal the outcome.
- Food and Rest by the Fire work only at camps on the road; oil can be poured anywhere (`TUNE.torch.oilOnRoad`, 2026-12-22). Each road step costs
  stress by light (`torch.walkStress` [10,5,2,0,0]: Pitch Black, Flickering, Dim; the same per room inside locations), so the lantern is managed the whole way; random stress was cut to match
  (crit +6/+1, `stress.enemyMult` 1.15). The lantern drains slower on the road (`exterior.torchStep` 8–11 → 6–8 per crossroads).
- **The light is knowledge** (owner 2026-12-22, `js/expedition-dark.js`): light no longer changes damage, accuracy, crits or loot.
  Radiant reads Uncharted boards; Bright reads every signpost; Dim drops Fit and gold; Flickering shows only foes / a find / a track
  and foes' intents only whom they mean; Pitch Black reads nothing, hides intents, and a will-o'-wisp leads the party to another board
  (`torch.strayChance` .25). Inside locations the dark cuts scouting (`darkScout`). Not knowing costs nerve: `torch.walkStress`
  [10,5,2,0,0] per step. The Summit's clearings read like the doors below (its cross and a scouted boss in any light) and have the wisps too.
  Inside the Estate and the Mine the doors read by the light (`doorSight`): Radiant reads every door, Bright and Dim the scouted
  ones, Flickering only the kind (foes / something glints / a room), Pitch Black none but rooms walked; an unscouted one stays Unexplored; no room is scouted for free
  at the start any more (the full lantern shows them). The lantern burns 8–11 a room inside (`torch.walkStep`, was 6–9).
  **Breaking point outside fights** (owner 2026-12-22): crossing 100 stress on the road, in a corridor or at a curio counts like in a
  fight. The roll (Affliction or Virtue, once per expedition) comes on arrival at the next crossroads, camp or room, before any rest.
  A hero who crosses 100 on the way home breaks on their next expedition unless the village brings them under 100 first.
  The camp fire relights the lantern only to Dim (`restTorchGain` 10, `restTorchFloor` 30, was 30/60): Bright needs oil. Fights: 1 per stretch + `fightSecondChance` of a 2nd (a 7–8 stretch: `fightLongChance` of 3),
  never adjacent, never right before a camp. On top of that each stretch has `ambushChance` (20%; with `fightSecondChance` .3 and `fightLongChance` .2 about 1.8 fights per camp, owner 2026-12-21) of ONE roadside ambush on a leg
  (planned per stretch in `isAmbushLeg`; never the leg into a camp, never the leg into or out of a scheduled fight; it replaces that leg's
  curio roll; plain foes, no bonus gold) so a stretch cannot always be walked without fighting; Foes boards show level (Weak/Foes/Hard) and bonus gold. Fleeing on the road falls back to the previous signpost (the foes keep their crossroads, wounds and all; never a skip past them); fleeing a roadside AMBUSH is different: it was a random event, so the stretch's ambush is re-rolled from that leg on (`rerollAmbush`) and costs
  stress + `fleeGoldDrop` gold (min `fleeGoldMin`) + `fleeTorch` light.
  Flee tuning (owner decision, 2026-12-20; it was too cheap): 65% chance, +10 stress each on success, +5 on a failed try, 15% of carried gold but at least 25g
  (never more than carried), 10 light; the foes you fled heal `TUNE.combat.fledHeal` (25%) of max HP before the rematch (kills stay). **Bosses cannot be fled** (`isBossFight`). Enemy strength steps up once per camp level
  (`extLevel` = the stretch walked, the last camp passed; `TUNE.exterior.scale`, knee past camp 12; new enemy kinds join at camps 1/3/6, and the
  camp banner announces the new strength and foes); ambushes use the stretch they are on;
  the road bonus counts steps walked this run (`roadBonus`; crests/busts/trinket still from `exteriorDepthBonus`), so high camps are not free money.
- One landmark at a time: a leg stopped by a surprise find or an ambush is walked in two parts, each at least `partMin` screen widths, and
  what is left behind fades out before the next thing enters the screen (`extPartFade`). Length on screen costs no light, stress or gold.
- Signposts never repeat a board: one junction holds at most one Quiet Track, one Discovery, one Stash and one Uncharted board
  (foes boards differ by threat: 1-3 swords). A foes board names the party's Fit for that fight as it is now (`roadBoardFit` ->
  `fitNow`: the embark Fit labels and colours, made harder for lost HP, stress and fallen heroes). A Quiet Track is the long way round: `TUNE.exterior.quiet` makes its road `lenMul` (2x) longer
  at the same walking pace, burns only `torchMul` of a leg's light and eases `calm` stress from every hero on arrival.
- Light on the road: a stretch drains `torchStep` (~47); resting by the camp fire sets light to `max(light + restTorchGain, restTorchFloor)`,
  so the lantern is never permanently dead even with no oil (it settles near Dim at fights). Oil (+25, anywhere on the road, in fights too) is what keeps the party
  Bright/Radiant: ~0.7 oil per camp. Fights only fall on steps 1-3 of a stretch, so light on arrival at a camp matters only while above 0.
  (Before this, drain was 12-16 and rest +15, so the lantern died for good at ~camp 5.)
- Locations (`LOCATIONS`, `G.locations`): the Hollow Estate (camp 6, internal id `estate`), the Drowned Mine (camp 14) and the Summit (camp 22) are discovered
  automatically when the party stands at their camp (arriving or setting out). Their sign then stands at that camp only, for good, and is
  their door (owner rule 2026-12, `js/expedition-gate.js`): it lists the place's posted quests; going in banks the road run like Ride Home
  (its summary, a week passes; an idle trip skips both), then the same party goes in with the pack it carries. The village Road Gate stays a way in too.
  Its quests post over time (`QUEST_SCHEDULE`, `TUNE.quests`): 2 at discovery, +1 per 2 finished expeditions, boss once all are posted
  and 3 estate missions are done. The second location is the **Drowned Mine** (`mineCamp` 14, owner's go-ahead 2026-12; see
  `docs/DESIGN-LOCATIONS.md`); the third, out of doors, is the **Summit** (`summitCamp` 22, with new quest kinds:
  ascent, kindle, hunt, race). Further locations: no new content without the owner.
  The framework (difficulty fixed by the location's own camp, first-clear heirlooms, boss trinket, advised levels) is in
  `docs/DESIGN-LOCATIONS.md`: a location mission is as hard as the road at its *effective camp* = `unlock camp + offset` (`TUNE.locations.share` 0: it never follows the best camp)
  (offsets short +1, gather +1, medium +3, long +5, captive +2, boss +4), so a location is always harder than the road and pays more (road income was cut: `depthBonusGold` 18, `findGoldMult` .5). Hero unlocks: the stagecoach brings only 6 classes at the start; the other 6 (`HERO_QUEST_CLASSES`) are freed one at a time by a "free the prisoner" quest (`captive`). At most ONE such quest is open (`G.quests.heroQuest`); it is posted in a random discovered location that has a captive mission (`postHeroQuest`), every `perReveal` expeditions after the previous hero is freed. Beating the captors recruits the hero and adds his class to the stagecoach pool (`G.quests.freed`).
- Balance numbers were tuned on the simulator on 2026-12-21/22: what they give is measured in `docs/BALANCE-DATA.md`. Not yet confirmed by people playing; try camps 1, 5, 10, 20 via
  `?fixture=exterior&start=N`.
- Hero XP (owner decision, 2026-12-21; was 3 per trip): XP comes mostly from fights, paid on return. Each battle won adds
  `xpPerWin` (0.4) x that fight's pay (`fightPay`: an easy fight for the party teaches little), summed in `EXP.winXp` and
  rounded; a camp, objective or boss adds `xpWin` (1) on top, the first win over a location boss `xpBoss` (2) more; a flare or a retreat pays the battles only. A hero 2+ levels below the best
  learns from the veterans: +1 (`catchUpXp`; a level earned but not raised yet counts as gained, `earnedLevel`).
- Road gold: `gainLoot(kind,x,pay,src)` uses `findGoldMult` for stashes and curios and `fightGoldMult` for a won fight
  (the board's gold range too).
  Levels follow `TUNE.expedition.xpLevels` [0,6,16,30,48,70] (owner, 2026-12-21: the cap is Level 6 = the array's length, `maxHeroLevel`; measured pace: `docs/BALANCE-DATA.md`). Each level above the first: +4 HP, +1/+2 damage,
  −`TUNE.stress.levelRes`% (5) stress taken.

## Status
The game is feature-complete for the owner's scope (the Road, locations and quests, camps, village economy, 12 heroes); the work now is polish
(graphics, UX, balance). What was done when lives in `git log`, not here.

Size budgets are a ratchet (`tools/size-baseline.json`): they may shrink but never grow (`node tools/check.mjs --sizes` lists the files over budget;
after wrapping some run `node tools/check.mjs --update-baseline`). `check` also fails if `docs/CODEMAP.md` is stale.
