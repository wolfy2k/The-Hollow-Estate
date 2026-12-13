# PLAN: Camps, persistent path progress, discoverable locations, timed quests

Status: Phases 1-3 done (camps, `G.path.best`, fight budget, steps-walked bonus, start-from picker, endless scaling, discoverable locations). Phases 4-5 not started. Decisions below are final unless the owner changes them.
Implement one phase per session/commit. Run `npm run check` + the smoke test after each phase.
Owner's rule still applies: no new game systems beyond this plan.

## Vision
The Endless Path (*The Ještěd Road*) is the core of the game. At the start it is the only level.
Progress on it is measured in **camps**. Other levels (first: The Frozen Manor) are *discovered* on
camp signposts and then become enterable from the village. Quests of a location appear over time.

## Decisions (from the owner)
- **Camp** = upgraded Village Milestone. Distinct visuals, **never any enemies**. Numbered from **1**
  (village edge is camp 0). Spaced **5 junctions** apart (fixed; also the first one).
- A camp counts **the moment the party arrives**. Safe return to the village from a camp keeps 100% loot.
- **Save system unchanged** (save after every step, combat resume stays). New: `G.path.best` = furthest
  camp ever reached (never decreases). It is the player's score; show it in HUD, village, embark.
- Every Endless Path run **continues from the best camp by default**. Embark has a **start-from picker**:
  Scratch (village edge) or any camp 1..best (to level new heroes). Start depth = that camp's depth.
- Discovery (new locations) and `best` only trigger on the **first arrival at a camp beyond `best`**.
  Replaying camps below `best` reveals nothing new.
- **Wipe**: heroes die as today, player goes to the village; progress (`best`) is kept.
- **Signal Flare** still extracts from mid-path; the last reached camp is kept.
- **Emergency retreat** to the village from mid-path also keeps `best`; the next run continues from it.
  Ways back to the village: camp (safe, full loot), Signal Flare, emergency retreat, or a wipe.
- **Out of scope:** the planned combat-system changes come after this plan; do not mix them into these phases.
- **Enemy difficulty scales with absolute depth, endless** (smooth stat multiplier + composition table in
  `enemyComposition`; numbers in `TUNE.exterior`). Starting from a low camp = low difficulty.
- **Fight frequency is low**: each 5-junction stretch gets 1 guaranteed fight + 50% chance of a 2nd.
  Never back-to-back, never on the junction right before a camp. Replaces the per-step ambush/battle weights.
- **Payout bonus** (`exteriorDepthBonus`) counts **steps walked this run**, not absolute depth,
  so high camps are not free money and low camps are not a farm.
- **Frozen Manor** hidden on new saves until its signpost board appears at **camp 3 or later** (tunable).
  Existing saves are ignored (no migration of "already discovered").
- **Quests** appear over time: 2 visible at discovery (Short Foray, Relics), then +1 every 2 completed
  expeditions (Servants' Wing, Deep Winter). Boss opens when the others are revealed and >=3 manor missions
  done. Village notice board with a "new" marker. Table `QUEST_SCHEDULE` in `data-missions.js`.

## Phases
### 1. Camps & persistent progress
- Rename Milestone -> Camp in code/UI strings; add camp visuals in `scene-exterior-props.js` (campfire, tents,
  different signpost), camp banner/narration. Camp interval 5 via `TUNE.exterior` (replace milestone*
  constants; `expandCrossroadsOn` in `expedition-exterior.js`).
- `G.path={best:0}` in `freshGame`, `normalizeSave` default, `dev/types.d.ts` first (closed interfaces).
- Bump `G.path.best` + `save()` in `arriveExterior` when arriving at a camp with number > best.
- Camp counter in HUD (`scene-hud.js` line ~74 text), village (`hub.js` estate tab), embark card.
- Fight budget generator replacing `pickExteriorType` weights and `roadAmbushChance`.
- Depth bonus based on steps walked this run.
- Fixtures/smoke: reach camp, retreat, return, best persisted.

#### Phase 1 as built (owner-approved additions beyond the list above)
- Camp prop is a waiting **village carriage** (the tap target) with tents; the whole scene gets a warm grade at a camp.
- **Camp action bar:** Rest by the Fire, Burn Oil, Eat as equal fire actions; "Board the Carriage" is a separate gold-outlined
  exit at the end (replaces the Signal Flare button at a camp). Portrait puts the carriage on its own row.
- **Per-camp look**: mood cycles dusk / dawn / aurora by camp number; camp 3+ second tent, 5+ palisade, 10+ watchtower.
- **Party stands in a half circle** around its own campfire (outer heroes forward, left pair faces right, right pair faces
  left); a log with the set-down lantern lies beside it; steaming pot, sleeper by the tent, snow stops over the fire.
  The fire is **world-anchored**: it scrolls in with the camp, ahead of the party, and the heroes walk over to it once the
  world stops (`campSitBlend`, `campHeroPos`, `extCampFireX` in `scene-exterior-camp.js`).
- **Camp-only provisions:** Burn Oil, Eat and the new once-per-camp "Rest by the Fire" work only at a camp on the Endless Path
  (disabled elsewhere, also in combat); roadside lean-tos are no longer generated (old saves still load them).
- **Fight difficulty:** "Ambush" is renamed Foes. Sibling boards get different levels (1-3 swords, graded colour): enemy HP x.85/1/1.2, 3/default/4 foes, +0/1/2 small gold drops (`TUNE.exterior.threat`). Fights can still hide
  behind Uncharted boards. A scheduled-fight junction mixes boards: at most 2 Foes boards (distinct levels when 2) plus ordinary
  finds, so the fight can be dodged when the junction has a spare board (budget is soft).
- **New best camp** grants `TUNE.exterior.newBestCrests` crests.
- The junction right before a camp has a single board; all camps of one number are one room.
- Code: `js/expedition-camp.js` (logic), `js/scene-exterior-camp.js` (art). Smoke is 26/26.
- Open: old-save load test (a save with `'milestone'` rooms lacking `camp`); balance of Light/Fight/Hard (HP/foe-count/bonus-gold
  numbers are first guesses, play each once); whether dodging a fight should cost something (bonus gold only on Foes boards today).
- Checked visually in landscape, short landscape and portrait (camp scene, action bar). Dev note: `?fixture=exterior&camp=N` jumps to camp N.

### 2. Start-from picker & scaling
- Embark picker (scratch / camp 1..best, default best). `startExpedition` sets start depth/tier from it.
- `exteriorTier` replaced by continuous scaling; `makeEnemyUnit`/`enemyComposition` use depth.
- Check combat balance via `fixture=combat` at several depths.

#### Phase 2 as built
- **Picker** (`startPickerHTML` in `js/embark.js`, shown on the Endless Path card): "Continue from Camp N" (primary, default = `G.path.best`,
  `UI.startCamp` reset to best in `gotoEmbark`), "Scratch · village edge", and a ◀ Camp k ▶ stepper for lower camps (best >= 2).
  `startCampChoice()` clamps to 0..best. With best = 0 only a note is shown. Mission list, last-party and boss auto-select are untouched.
- **Start**: `genExteriorMap(startCamp)` starts at depth camp*5 on a camp room (`room.camp`); `EXP.startCamp = EXP.camp = N`, depth/maxDepth = N*5.
  Fight stretches are planned lazily by absolute depth, so no counter needs resetting. Summary says "Started at Camp N" if no further camp was reached;
  the mission counter (`missionsDone`) now needs at least one step walked.
- **Scaling** (`TUNE.exterior.scale`, `.comp`, `.foeMin/foeMax`, `threat.foesAdj`): HP x = 1 + .045*depth, damage x = .95 + .03*depth, find gold x = 1 + .035*depth,
  all by absolute depth, no cap (helpers `extScale`, `extFoeScale`, `extDangerText` in `expedition-camp.js`; fight depth in `EXP.foeDepth`, road ambush = depth+1).
  `extComposition` (`combat.js`) picks the last `comp` row with `from <= depth` (pools, group size 2-4, Revenant chance); Light/Hard shift group size by -1/+1.
  `EXP.tier` is unused on the road now (labels read "Foes ×N.N"); `exteriorTier` is gone. Boss/interior combat is unchanged.
- `best` bumps only for `camp > best` (`campRecordArrival`), so replaying lower camps changes nothing.
- Dev: `?fixture=exterior&start=N` starts the run from camp N (with `camp=`/`depth=` walking on from there). Smoke is 28/28.
- Open: numbers are first guesses; play from camps 1, 5, 10 and 20 via `start=`. Not checked visually: the picker at PORTRAIT width (flex-wrap CSS only).

### 3. Discoverable locations
- `LOCATIONS` data (Frozen Manor first, `discoverAtCamp: 3`), `G.locations`.
- Camp signpost gets an extra board for an undiscovered location when camp > best reaches its threshold;
  taking it = discovery banner/fanfare, then unlocked in village + embark.
- Hide manor missions in embark until discovered (new games only).

#### Phase 3 as built
- **Data**: `LOCATIONS` in `js/data-missions.js` (manor: `tune:'manorCamp'` -> `TUNE.exterior.manorCamp = 3`, its mission ids, `rumour`, `d`, `found` text). Runtime in new `js/locations.js`
  (after state.js): `defaultLocations`, `locationDiscovered`, `missionAvailable`/`availableMissions`, `ensureMission`, `nextUndiscovered`, `offerLocationAtCamp`,
  `locationBoardOf`, `discoverLocation`. `G.locations = {manor:'hidden'|'discovered'}` (default in `freshGame` and `normalizeSave`; old saves simply get 'hidden', no grandfathering).
- **Rule**: `campRecordArrival` calls `offerLocationAtCamp` only on a new best camp: the first hidden location with `camp >= its threshold` is stored on the camp room (`room.loc`, saved).
  If the board is ignored it is offered again at the next new best camp. Replayed camps (<= best) and discovered locations show nothing.
- **Board**: one extra purple "New Discovery" board drawn on top of the camp signpost (`locationBoardOf` -> pseudo room id `'loc:<id>'`, `drawSignpost`; with 4 boards the board height shrinks). Tapping it
  (`moveToRoom` routes `loc:` ids to `discoverLocation`) = banner + `SFX.bell` + new `SFX.fanfare` + `SFX.sparkle`, narration, toast, `save()`. The party stays at the camp.
- **Village/embark**: embark lists `availableMissions()` (Endless Path always; manor missions only once discovered; `ensureMission` in `gotoEmbark`/`renderEmbark`; the last-mission and boss auto-select
  respect availability). Estate tab has a "Places Beyond the Village" panel (discovered locations, else the rumour line "Rumours of a manor beyond the road…"). Narrator line, "Embark" button, Steward hint and
  gate label ("Road Gate" until the manor is found) no longer assume the manor. All manor missions show at once when discovered (Phase 4 handles timing).
- **Dev**: `?fixture=exterior&camp=3` on a new game shows the board; `toExplore` marks the manor discovered. Smoke is 31/31 (3 new location steps).
- Checked visually: landscape, short landscape (2 forward boards + location), portrait (3 + location, worst case; board on top so the tents do not cover it) and the village teaser.

### 4. Quests over time
- `QUEST_SCHEDULE`, `G.quests` state, embark shows only revealed quests, village notice board + "new" marker.
- Boss gate change as described above.

#### Destinations UI (after Phase 4, owner feedback: one mixed objective list made no sense)
- **Embark** is destination-first: `1 · Choose the Destination` (cards from `destGridHTML`: The Ještěd Road, each discovered location with posted quests,
  and a veiled "? ? ?" rumour card for the next undiscovered one), then step 2 depends on it: road = `Where to Start` (camp picker + road rules),
  location = `Choose the Quest` (only that location's posted quests). Heroes and provisions are steps 3 and 4. `selectDest`/`pickDest`/`curDest`/`destOf` in `js/embark.js`.
- **Village** estate tab: "Beyond the Village" shows the same cards; tapping one (`embarkTo`) opens embark with that destination chosen (manor card shows NEW quest count).
  Replaces the old "⛺ The Ještěd Road" and "Places Beyond the Village" text panels. Location art comes from `LOCATIONS[].art` (manor: `title.webp`).
- Smoke helper `embarkOffer()` lists what embark offers (quests per location card, then `exterior`). Checked at desktop, 900x460 and 390x800.

#### Phase 4 as built
- **Data**: `QUEST_SCHEDULE` in `js/data-missions.js` (`start` x2: short, gather; `timed`: medium, long; `boss`). Numbers in `TUNE.quests` (`initial:2`, `perReveal:2`, `bossManorDone:3`).
- **State**: `G.quests={revealed,sinceReveal,manorDone,seen}` (`dev/types.d.ts`; `defaultQuests` in `js/locations.js` drops unknown ids; `normalizeSave` posts the initial two for a save whose manor is already discovered and sets `bossUnlocked` from "boss posted").
- **Rules** (`js/locations.js`): `revealInitialQuests` on discovery; `questExpeditionDone(manor, foundHere)` from `finishExpedition` (same "counts as a mission" rule as `missionsDone`; the run in which the manor was discovered does not count towards the next post, `EXP.foundHere`); the boss is posted (and `bossUnlocked` set) when all others are posted and `manorDone >= 3`. The boss card is hidden until then. `missionAvailable` = location discovered AND quest posted, so embark/`ensureMission`/last-party logic follow automatically.
- **UI**: summary "New quest posted: ..."; estate tab "Notice Board" (`noticeBoardHTML`, NEW tags until the embark screen is opened, teaser "More notices will be pinned as the winter drags on"); "Before you march" row for new notices; Steward hint texts no longer promise "3 expeditions".
- **Dev**: `?fixture=hub&manor=1&done=N`; smoke 34/34 (3 new quest steps). Checked in a short landscape viewport; portrait relies on flex-wrap rows (not looked at on a phone-width screen).

### 5. Verification (inside each phase)
Phases 1-4 are complete; the verification below ran inside each phase.

`npm run check`, smoke test `22/22` + new steps, `npm run codemap`, one commit per phase.

## Gaps found in review (must be handled in the named phase)
- **P1 save compat:** saved exterior maps contain rooms with `type:'milestone'`. Either keep the internal
  type string `'milestone'` (rename only UI text) or migrate in `normalizeSave`. Prefer keeping the string.
- **P1/P2 map start offset:** `genExteriorMap` always starts at depth 0 with `sinceMilestone=0`. Starting from
  camp N needs a start depth = N*5 (camp 1 = depth 5), a camp number stored on camp rooms (`room.camp`), and the
  fight-budget counter reset. `EXP` stores `startCamp` (new field in `dev/types.d.ts` first).
- **P1 summary screen:** show "Camp N reached" and whether it is a new best; retitle "SAFE RETURN" strings,
  the HUD text, tutorial/help text and narration (`data-narration.js` `extMilestone`) that mention Milestone.
- **P1 audio:** camp arrival uses procedural SFX (reuse `SFX.bell` or add one); discovery fanfare in P3.
- **P1 dev tools:** fixture param `milestone=1` -> add `camp=1`; update smoke test and its count; update
  CLAUDE.md (Status, smoke count, fixtures list) and README.
- **P2 embark UX:** with only the Endless Path available the mission list collapses to one card plus the
  picker; "Continue from Camp N" is the primary button. Last-party/boss auto-select logic in `embark.js`
  (lines ~10-15) must not break when manor missions are hidden.
- **P2 retreat/flare/wipe stats:** `G.stats` and `missionsDone` still count path runs; keep, but the boss gate
  moves to manor missions only (P4).
- **P3 ambiguity:** tapping a location board on a camp signpost = discovery + banner, then the party stays at
  the camp (it does NOT enter the location). Entering happens from the village. Signpost boards are
  limited by layout: camp signpost = forward boards + at most one location board.
- **P3 data:** `G.locations` default for new saves = only the Endless Path; manor missions are filtered by
  location in embark and by `QUEST_SCHEDULE`.
- **P4 state:** needs its own counter (`G.quests.revealed`, `G.quests.sinceReveal`) incremented at
  `finishExpedition`; do not reuse `G.week`.
- **All phases:** keep new functions <= 60 lines; `expedition-exterior.js` and `scene-exterior-props.js` are
  already over 300-500 lines, so put new camp code in a new file (e.g. `expedition-camp.js`,
  `scene-exterior-camp.js`) and register it in `index.html` load order and `tools/check.mjs` wiring.

## Open items
- Exact scaling curve and composition table (maintainer's call; tune by playing via fixtures).
- Camp visuals need a look at both `PORTRAIT` and `SHORT` layouts.
- Future locations (beyond the Frozen Manor) are framework-only for now: no new content.
