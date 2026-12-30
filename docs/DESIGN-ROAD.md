# Design rules: the Mountain Road (owner decisions, keep them)

Numbers: a name such as `exterior.torchStep` is a setting in `js/data-tuning.js` (`npm run where -- exterior.torchStep` prints it with its comment). A value is repeated here only where the rule cannot
be understood without it, in one piece, `TUNE.stress.roadMult=1.3`, and `check` compares it with the game. Other numbers are the owner's decisions, measurements or history.

- The road is the core level and the only one on a new game. Forward only; progress is counted in **camps**, one every
  `TUNE.exterior.campGap=[5,7]` crossroads by the calm way, rolled anew for every run (`map.campSeed`, `campGap`/`campDepthOf`/`stretchOf`
  in expedition-camp.js; saves from before keep `campInterval` 5). Village edge = camp 0. Camps never hold enemies; room type `'milestone'` is the camp (save compat).
- **The stretch** (owner 2026-12-25, replaces boards rolled one crossroads at a time; `js/expedition-paths.js`, numbers `TUNE.exterior.paths`, why and how measured:
  `docs/PLAN-ROAD.md`). From every camp and the village edge the whole way to the next camp is laid out at once and always ends there:
  **a long calm way** (curios and Quiet Tracks, never foes on a signpost) and **a short way with foes** (two fights, or one bigger). They cross at least once.
  **The length of a way is its price**: every crossroads burns the same light (`exterior.torchStep`), nothing else costs any. Do not add a separate price of a stop.
  **Turnings** (0–2 a stretch, dotted on the map): one stop off a way, one crossroads more, back on the same way; at the end a stash (the only place of stashes, always
  `stashHeirlooms` crests or busts) or a lean-to (some HP and calm, no light, no food, no ride home). Hard foes (⚔⚔⚔) always give `hardHeirlooms`.
- **The lantern uncovers the map** (`roadLook`, `Room.known`): Radiant furthest ahead, Bright less far (`exterior.paths.sight`), Dim the next stops, Flickering only their kind, Pitch Black only that ways lead on.
  What was seen once stays on the map and on the signposts. The camp is always a faint mark at the end. The map (`js/expedition-map.js`) draws the stretch, not the whole road,
  as the winter country of the map village (`js/expedition-map-land.js`, owner 2026-12-25): the light uncovers snow, road and camps, footprints are a turning, the party is its lantern with the light it has;
  what nobody has seen is plain dark forest and is not even painted.
  Weighed against each other by the simulator on 2026-12-25 (strong player): always calm = 4.2 camps, 2,050 g a week, 5 % of trips cut short, wagers lost; always short = 3.2, 3,060 g, 51 %; mixed = 3.6, 3,330 g, 35 %, and it wins most often.
  Neither may become the only answer: check both (`--boards=dodge`, `--boards=fight`) after changing a number here.
- A run saved on the older road goes on from its next crossroads on the new one (`expandCrossroadsOn`); a kept departure signpost without `map.laid` is rolled anew.
- `G.path.best` = furthest camp ever reached, the player's score; it never drops (wipe, flare, retreat all keep it). Runs continue from
  `best` by default; the embark picker can start from scratch or any lower camp. Where that start is Hard or Brutal for the party the picker says so
  and offers the furthest camp that is Fair or easier, one tap away (`startWarnHTML`, `fairStart`; owner 2026-12-26: the default stays, the warning is clear). Only arriving at a camp beyond `best` bumps it,
  grants `newBestCrests` and can offer a discovery board.
- **The camp number sets everything (owner 2026-12-23).** Camp N pays `exterior.campPay` + `exterior.campPayStep` x N gold on arrival (`campPay(c)`), into
  the pack, the same for every party; the foes, the gold of a won fight and the finds beyond it grow with the same number (`extScaleAt`).
  Nothing multiplies gold by the party any more, there is no gold per step and no streak bonus. Reason: five rules multiplied together
  could not be shown (the same camp paid 30g or 380g a fight, better gear paid less), so the system was simplified instead of the display.
- **A run climbs at most `TUNE.exterior.runCamps=5` camps from its start** (`runLastCamp`, `atLastCamp`): the last camp has no road on, only the carriage (the
  closed board `ROAD_END_BOARD` and a place's sign still work). A week costs the same however long the run, so without this cap a strong party
  would earn most on an endless walk from the village (measured 9,600g vs 7,700g from Camp 10). `G.path.best` grows by as many a run at most.
- **How it is told: reward is the number, difficulty is implicit in the camp number.** One picture everywhere, the ladder (`ladderHTML`: the
  run's camps with their pay, ✓ reached, the next one glowing, +1 ◆ beyond the best): embark, the road map, Ride home?. The top bar names the next
  camp and its pay, the camp's signpost board too. Foe strength is never a multiplier or a number; the Fit word stands only where the
  player chooses by it: the start on embark, quest cards and foes boards on signposts (these count wounds and stress).
- Ways home: camp carriage and Signal Flare (both keep everything carried), Retreat (keeps only `exterior.retreatGoldKeep` of the gold), or a wipe (all lost). The flare's price is the
  next camp's pay it gives up.
- The camp message (owner, 2026-12-23) shows the camp's pay as chips, like any other gain, and says only what is not on screen: worn heroes, how
  far the next camp is; at the last camp that the run ends here. New foes are never announced (owner, 2026-12-24).
- **People on the way** (owner 2026-12-25: "potkávat lidi by taky bylo fajn", "I would do all of them"; `js/expedition-people.js`, numbers `TUNE.people`, pictures `assets/p-*.webp`, how they were
  painted: `docs/ART-PROMPTS-PEOPLE.md`). One at most between two camps, never before Camp 1, nobody twice on a trip. **Three kinds of places** (`TUNE.people.where`, owner: "kind of hidden", "also between enemies"):
  an empty stop of the calm way; the end of a turning, where board and map only say "Somebody"; one more stop on the short way before, between or behind its foes (only where it stays the shorter one). **One offer: take it or walk on.**
  Gambler (the wager) · charcoal burner (two oil into the pack, not the lantern, for gold or bread: the player picks when to burn it, owner 2026-12-25) · wounded traveller (his map uncovers this stretch and the next, for a bandage, or taken from him for stress) · old messenger (walks along, every
  crossroads burns more, pays at the camp) · smuggler (a path straight to the camp, for gold) · scribe (XP for a ration, once a fight is won) · hurdy-gurdy man (calms; for free he may draw an ambush) · woman with a
  hook (a basket bought unseen) · barber-surgeon (heals one hero fully, frightens him; always sells a bandage too) · soldier (for food the next signpost fight is one step easier). In Flickering light only "Somebody" can be read.
  **Speaking** (owner 2026-12-25): a low sheet, never a full window: the person stays in sight above it (beside it on a wide screen). The whole offer is the
  button (`uiOffer`: + gives, − costs and how much the party has); nothing needs scrolling on a phone; the answer shows at once (`showEvent` `now`); taps count after 250 ms (`tapHold`).
  The smuggler's bought path is gold dots on the map.
  **Who cannot pay gives something of themselves** (owner 2026-12-25), the worse deal, shown only when nothing else can be taken (`alt`, `personOpts`): smuggler and scribe
  stress, woman with a hook HP of the fittest hero, surgeon half the healing and more fright, soldier one oil from the pack (light from the lantern only when there is none). The gambler takes only
  gold, so he stands only behind a camp reached on this trip: its pay is the stake.
- **The boards reckon with the people met** (owner 2026-12-25), like a new price beside the old one crossed out (`extSignFull` `was`). **The soldier makes the next signpost fight one step easier** (owner: not
  "one foe fewer", which did not always show): foes keep their number and lose HP and damage alike, just so much that the Fit word drops one step (`foesEase`, `TUNE.people.soldier.ease`; ~~Hard~~ Fair), so the
  board always shows him unless the fight is Comfortable already (those foes are weakened too). Settled when the fight starts (`Room.eased`): after a flight they are as weak. An ambush does not use him up.
  The messenger's pay joins the camp's (~~+450g~~ +580g ◆); a wager that the fight itself decides joins the gold of the foes that count for it (`wagerPays`), behind the coins of the wager: it is won only in time.
  The smuggler's way is a board of its own name. Offers of oil, healing and calm show before and after with an arrow, 1 → 2 (`fromTo`; owner 2026-12-26: what you own is not crossed out). **No tags or notes on boards**: "⚔ −1", "1 foe fewer" and "soldier included" all left the owner guessing. What the others do was already in the board
  (light, HP, stress, map). The hurdy-gurdy man's ambush is not told: the party cannot know. The rewards and XP of a fight stay as they are.
- **The wager** (owner 2026-12-24, moved 2026-12-25 from the camp fire to the gambler: `js/expedition-wager.js`, numbers `TUNE.wager`): he stands behind camp `wager.from` or later, only where foes can still be reached, and
  comes much oftener than anybody else (`wager.weight`; nearly every trip has him somewhere; whether the party goes his way is its choice). **Every wager is about a fight**: the owner saw that "arrive whole" and "burn
  no oil" could be won by walking round the foes. *quick* (win your next fight within a few rounds, more of them further up), *hard* (the same against Hard foes, with a little more time; the stretch ahead then has such a board), *whole*
  (win a fight, then arrive with every hero alive and in good health). Fleeing any fight loses it; all end at the next camp. No stake comes back by riding home any more. At the last fork after which one of the
  ways meets no more foes the game says "The wager needs a fight" (`wagerWarn`). The stake is what the last camp paid and leaves the purse at once; won, it comes back twice with a crest or a bust. The top bar's small
  line shows it, red when it is about to be lost; the Pack repeats the rules.
- The camp nudges the player to stay and risk: Ride Home / the carriage opens "Ride home?" (the ladder, then Press on +X beside Ride home Y;
  Stay at camp is the main button, at the run's last camp Ride Home is). Leaving by a signpost board NEVER asks: the Ride Home button already
  says what is safe and the top bar what the next camp pays. With nothing carried (a fresh start from
  a camp) Ride Home says so and offers Stay / "Ride home anyway".
- No free rerolls: a trip that turns back before marching a leg (Ride Home or Retreat at the start, nothing found) is idle; so is a Signal Flare
  fired at the first crossroads with nothing gained (`flareIsIdle`; the flare is spent). An idle trip (`tripWasIdle` / `finishIdleTrip`)
  reads "Turned back", the pack returns, and NO week passes (relief beds, resting heroes, coach,
  shop, return heal and quirk rolls all untouched). The start map of each departure camp is kept in `G.path.depart[N]`
  (`departureMap`) until a party marches out of it (`leaveDeparture`), so setting out again shows the same signpost. A WIPE, on the road or in the estate, loses everything carried (gold, crests, busts, named finds: `forfeitSpoils`).
- Signpost hints: a Curio shows what the road shows from afar (`EXT_SIGN_HINTS` per curio, risky gambles sound ominous); a stash or a lean-to says that it is a turning.
- Food and Rest by the Fire work only at camps on the road; oil can be poured anywhere (`TUNE.torch.oilOnRoad`, 2026-12-22). Each road step costs
  stress by light (`torch.walkStress`: only below Bright; the same per room inside locations), so the lantern is managed the whole way; random stress was cut to match
  (`combat.critHeroStress`, `stress.enemyMult`). All stress of an expedition is then multiplied by `TUNE.stress.roadMult=1.3` (owner 2026-12-30, so that heroes take turns); the
  settings are before it, the numbers on screen after it (`stressRoad`).
- **The light is knowledge** (owner 2026-12-22, `js/expedition-dark.js`): light no longer changes damage, accuracy, crits or loot.
  On the road Radiant and Bright show the way ahead (above); Bright reads every signpost; Dim drops Fit and gold; Flickering shows only foes / a find / a track
  and foes' intents only whom they mean; Pitch Black reads nothing, hides intents, and a will-o'-wisp leads the party to another board
  (`torch.strayChance`). Inside locations the dark cuts scouting (`darkScout`). The Summit's clearings read like the doors below (its cross and a scouted boss in any light) and have the wisps too.
  Inside the Estate and the Mine the doors read by the light (`doorSight`): Radiant reads every door, Bright and Dim the scouted
  ones, Flickering only the kind (foes / something glints / a room), Pitch Black none but rooms walked; an unscouted one stays Unexplored; no room is scouted for free
  at the start any more (the full lantern shows them). The lantern burns `torch.walkStep` a room inside.
  **Breaking point outside fights** (owner 2026-12-22): crossing 100 stress on the road, in a corridor or at a curio counts like in a
  fight. The roll (Affliction or Virtue, once per expedition) comes on arrival at the next crossroads, camp or room, before any rest.
  A hero who crosses 100 on the way home breaks on their next expedition unless the village brings them under 100 first.
  The camp fire relights the lantern only to Dim (`exterior.restTorchGain`, `exterior.restTorchFloor`): Bright needs oil. On top of the foes on the short way each stretch has `exterior.ambushChance` of ONE roadside ambush on a leg
  (planned per stretch in `isAmbushLeg`; never the leg into a camp or a turning, never into or out of a crossroads with foes, so on the short way it can miss; it replaces that leg's
  curio roll; plain foes, no bonus gold) so a stretch cannot always be walked without fighting; Foes boards show level (Weak/Foes/Hard) and bonus gold. Fleeing on the road falls back to the previous signpost (the foes keep their crossroads, wounds and all; never a skip past them); fleeing a roadside AMBUSH is different: it was a random event, so the stretch's ambush is re-rolled from that leg on (`rerollAmbush`) and costs
  stress + `fleeGoldDrop` gold (min `fleeGoldMin`) + `fleeTorch` light.
  Fleeing has a real price (owner decision, 2026-12-20; it was too cheap): it can fail (`combat.fleeChance`), costs stress either way (`combat.fleeStressOk`, `combat.fleeStressFail`), a share of the carried gold
  (never more than carried) and light; the foes you fled heal `combat.fledHeal` of max HP before the rematch (kills stay). **Bosses cannot be fled** (`isBossFight`). Enemy strength steps up once per camp level
  (`extLevel` = the stretch walked, the last camp passed; `TUNE.exterior.scale`, slower past its `knee`; new enemy kinds join in the first camps, `exterior.comp`, and
  soon each region has its own foes, `exterior.regions`: `docs/DESIGN-FOES.md`); ambushes use the stretch they are on;
  crests and busts trickle by steps walked this run (`exteriorDepthBonus`).
- One landmark at a time: a leg stopped by a surprise find or an ambush is walked in two parts, each at least `partMin` screen widths, and
  what is left behind fades out before the next thing enters the screen (`extPartFade`). Length on screen costs no light, stress or gold.
- One signpost never says the same thing twice. A foes board names the party's Fit for that fight as it is now (`roadBoardFit` ->
  `fitNow`: the embark Fit labels and colours, made harder for lost HP, stress and fallen heroes). A Quiet Track is a stop with nothing on it that eases a little stress
  (`exterior.quietCalm`; the camp fire `exterior.restCalm`; both halved by the owner 2026-12-26: a short trip used to rest a strained hero better than the Abbey); since 2026-12-25 its road is
  as long as any other, burns the same light and can be hurried (it was twice as long, burnt a third and could not be).
- Light on the road: the calm way drains about twice what the short one does; resting by the camp fire sets light to `max(light + restTorchGain, restTorchFloor)`,
  so the lantern is never permanently dead even with no oil. Oil (`torch.oilGain`, anywhere on the road, in fights too) keeps the party Bright and shows the way ahead. Steps below Bright: 54 % for
  who always walks calm (measured 2026-12-25), 28 % for a mixed way, 15 % for the short one (oil poured under 50).
- Locations (`LOCATIONS`, `G.locations`): the Hollow Estate (internal id `estate`), the Drowned Mine, the Summit and three small prisons are
  discovered automatically when the party stands at their camp (arriving or setting out; which camp, which quests, how hard: the table in `docs/DESIGN-LOCATIONS.md`). Their sign then stands at that camp only, for good, and is
  their door (owner rule 2026-12, `js/expedition-gate.js`): it lists the place's posted quests; going in banks the road run like Ride Home
  (its summary, a week passes; an idle trip skips both), then the same party goes in with the pack it carries. The village Road Gate stays a way in too.
  Its quests post over time (`QUEST_SCHEDULE`, `TUNE.quests`): some at discovery, then one by one as expeditions are finished, the boss once all are posted
  and enough of the place's missions are done. Further locations: no new content without the owner.
  The framework (difficulty fixed by the location's own camp, first-clear heirlooms, boss trinket, advised levels) is in
  `docs/DESIGN-LOCATIONS.md`: a location mission is as hard as the road at its *effective camp* = `unlock camp + offset` (`TUNE.locations.share=0`: it never follows the best camp; `locations.offset`),
  so a location is always harder than the road (in gold a road week earns more: measured 3,190g vs 2,170g a won mission in weeks 11–20, as before the camp pay). Hero unlocks: the stagecoach brings only 6 classes at the start; the other 6 (`HERO_QUEST_CLASSES`) are freed by "free the prisoner" quests (`captive`). There are six, one in every place, each won once; who sits where is drawn (`G.quests.captives`). Beating the captors recruits the hero and adds the class to the stagecoach pool (`G.quests.freed`).
- Balance numbers were tuned on the simulator on 2026-12-21/22: what they give is measured in `docs/BALANCE-DATA.md`. Not yet confirmed by people playing; try camps 1, 5, 10, 20 via
  `?fixture=exterior&start=N`.
- Hero XP (owner decision, 2026-12-21; was 3 per trip): XP comes mostly from fights, paid on return. Each battle won adds
  `expedition.xpPerWin` x that fight's lesson (`fightLesson`, by the fresh party's Fit; an easy fight teaches little; embark says so), summed in `EXP.winXp` and
  rounded; a camp, objective or boss adds `xpWin` on top, the first win over a location boss `xpBoss` more; a flare or a retreat pays the battles only. A hero 2+ levels below the best
  learns from the veterans (`quests.catchUpXp`; a level earned but not raised yet counts as gained, `earnedLevel`).
- Road gold: `gainLoot(kind,x,src)`: a won fight pays the whole roll (the board's gold range), a stash or curio `findGoldMult` of it.
  Levels follow `TUNE.expedition.xpLevels` (owner, 2026-12-21: the cap is Level 6 = the array's length, `maxHeroLevel`; measured pace: `docs/BALANCE-DATA.md`). Each level above the first gives HP and damage
  (`maxHp`, `heroStats`) and takes `stress.levelRes` % off the stress taken.

## Status
Everything up to Krakonoš is built (the Road, six locations and their quests, camps, village economy, 12 heroes); the work now is polish (graphics, UX, balance).
The one big thing missing is the final level at the end of the Road: `TODO.md`. What was done when lives in `git log`, not here.

Size budgets are a ratchet (`tools/size-baseline.json`): they may shrink but never grow (`node tools/check.mjs --sizes` lists the files over budget;
after wrapping some run `node tools/check.mjs --update-baseline`). `check` also writes the code map anew when it is stale.
