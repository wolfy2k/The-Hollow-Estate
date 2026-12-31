# Locations framework

A *location* is a side destination reached from the village. There are six: three big ones with a boss, the Hollow Estate (id `estate`), the Drowned Mine and the Summit, and three small prisons between them, the Toll Gaol, the Bridewell and the Cold Keep. Everything below is data in
`LOCATIONS` (`js/data-missions.js`) and `TUNE.locations` / `TUNE.quests` (`js/data-tuning.js`); the logic is in `js/locations.js`,
`js/expedition-camp.js` (scale), `js/combat.js` (foes), `js/expedition-finish.js` (rewards), `js/embark.js` and `js/hub.js` (UI).

Numbers: a name such as `exterior.torchStep` is a setting in `js/data-tuning.js` (`npm run where -- exterior.torchStep` prints it with its comment). A value is repeated here only where the rule cannot
be understood without it, in one piece, `TUNE.stress.roadMult=1.3`, and `check` compares it with the game. Other numbers are the owner's decisions, measurements or history.

## All places and quests today
Written by `npm run check` from the game's data (`tools/docnums.mjs`): never edit it by hand. Pay = gold for every win; first clear = heirlooms paid once.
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

## Difficulty is fixed by the location's own camp
`missionScale(m)` returns `{camp,hp,dmg,loot}` for a location mission (null for the Mountain Road, which keeps its own depth scale):

    effective camp = max(unlock camp, round(G.path.best * share)) + offset[mission id]
    {hp,dmg,loot}  = extScaleAt(effective camp)        // the same curve as the road (TUNE.exterior.scale, with its knee)

Owner rule: locations are more dangerous AND better paid than the road, and the road earns less. Defaults: `TUNE.locations.share=0` (owner rule 2026-12-21: a location does not scale with the best camp; it keeps the difficulty of its own camp + the mission's offset, so walking further never makes an unfinished quest harder; `share` 1 would follow the best camp); what a quest adds to its camp is `locations.offset`; `locations.roomLoot` multiplies the gold of a location's rooms. A location may override `share` and `offset`.
The scale is fixed at departure into `EXP.locScale`. **One rule for all foes (owner, 2026-12-27): a boss takes the whole scale of his camp, hp and dmg, like every foe beside him**
(`foeScaleFor` in `combat.js`). What makes him a boss are his own numbers in `ENEMIES`: to make one harder or easier, change his `hp` / `dmg`, never add a multiplier; the Fit word follows by itself.
The bosses rise in order on paper too (owner, 2026-12-27), and when the heroes were reworked Krakonoš got more HP and damage, so that the game did not get easier (owner, 2026-12-28). A stronger Steward was tried and only wiped young parties.
Only the captors of a rescue, who are ordinary foes, take a share of it: `TUNE.locations.bossShare`, the later prisons `captorsOwn`. `loot` is divided by the loot factor of `TUNE.exterior.estateCamp=6` for EVERY location, so authored rewards are "pay at that camp" and a location found later pays more by itself; a boss takes only `bossShare` of that growth. Mission gold = authored reward x `loot` (`missionReward`); room loot = `loot` x (1 + (tier-1) x `locations.tierLoot`).

## First clear, boss trinket, advised level
- `TUNE.quests.firstClear[missionId]` = `{crests,busts}` paid once (`G.quests.cleared`, old saves start empty). Repeats pay gold only, except the two biggest missions: `TUNE.quests.repeatClear`.
- Won fights inside a location drop an heirloom with `TUNE.expedition.victoryHeirloomChance` x `TUNE.locations.heirloomMult`; the road has no such multiplier but gets a per-step heirloom trickle.
- A rescue (captive mission) is won once, like any quest. It is never offered again.
- `LOCATIONS[].bossTrinket` (a trinket id marked `unique:true` in `TRINKETS`: never a random drop or shop item) is granted with the boss's first clear.
- `LOCATIONS[].rec[missionId] = [lo,hi]` advised hero level as shown to the player. The embark screen warns when the party's average is below `lo`;
  heroes below `lo` (and any hero 2+ levels below the roster's best, on every trip) get `TUNE.quests.catchUpXp` extra XP on a completed mission. Advice only, never a lock.
- `rec` is a level only, so the embark bar also shows a **Fit** line (`partyFit` → `fitAgainst`, `TUNE.locations.fit`): the mission's danger (foe HP x foe damage multiplier; a boss or captors room also x `setPieceWeight`, from its own foes' HP and damage) against what the chosen party's gear and levels can take, as Comfortable / Fair / Hard / Brutal (Hard and Brutal warn). The coefficients were fitted on 2026-12-21 to `npm run sim -- fights` (12 parties x all 18 missions): Comfortable ~<40% of party HP lost per fight, Fair ~25-60%, Hard ~55-85%, Brutal more. Refit them the same way after a big change to foes or heroes.
  The weight of a boss or captors room (`setRef`, `setExp`) was refitted on 2026-12-27 to all 9 of them x 11 parties: Krakonoš is Hard for the best party there is (it said Fair and cost 80%). Since the same day
  the word for a quest counts how long it is (ratio x sqrt(rooms / `questRooms`)): it promised "Comfortable" where half the parties turned back. Comfortable = finished about 3 times
  of 4 or better, Fair about half. A boss's word is about his fight alone. Since 2026-12-26 both count the line-up (`lineupOdds`): x`noFront` when nobody has two skills that work from rank 1 (the Road Gate says so), and more for
  skills that do not work from where their heroes stand. XP (`fitLesson`) uses the plain gear and level ratio (`gear`), so a bad party earns no more.

## Fleeing (owner, 2026-12-27)
As on the road: a flight falls back to the room (clearing) the party came from (`fleeBack`, `fallBackToRoom`), costs the same (stress, gold, light: `fleeCost`),
and the foes hold theirs, wounds and all, less `fledHeal`. The way past them leads through a fight; the others are another door or Retreat. A room with foes counts as explored
once they are beaten (`Room.owed`), not on entering it. The share of rooms with foes is `TUNE.expedition.foeRooms=.45`. It was 36 % for a day (2026-12-27, to make up for fights that can no longer be walked past), but that made the whole game easier for a careless player (owner, 2026-12-28).
Before, the party stayed in the room, the foes vanished and every door stood open. A flight that fails has no animation.

## The prisons: six rescues, six heroes (2026-12-27)
Owner's idea: small prison missions between the big places, and a prison look for every rescue. Six classes (`HERO_QUEST_CLASSES`) never come by
stagecoach (`classAvailable`) until they are freed; there are six rescues, each frees **one hero, once**, and each is harder than the one before:

In road order: `tollgaol` (the Toll Gaol), `captive` (the estate), `bridewell` (the Bridewell), `lastshift` (the mine), `coldkeep` (the Cold Keep), `hermit` (the Summit); the table above says where and how hard. The three in prisons are short.

- A prison is a `LOCATIONS` entry with `prison:true` and one mission, posted the moment its camp is reached (`js/data-prisons.js`). It has no boss and no seal.
- Who is held where: `G.quests.captives` (mission id -> class), drawn when the rescue is posted (`assignCaptives`). The first clear brings that hero at
  Level 2 (`claimFirstClear`). Then the rescue is off every list; a prison says "cells empty" on the map and loses its camp sign (`prisonEmpty`).
- The last room is a set-piece fight: the mission's `foes` / `foeMix`, `foeName`, `foeLine`, `foeShort`; `freed` = the summary's line. A short prison lives by that one
  fight, so the two later ones take their own share of the scale (`TUNE.locations.captorsOwn`): 35-45 % of a fitting party's HP.
- **The freed hero is seen** (owner, 2026-12-28): after the last fight the one at the bars steps back, the gate swings open and the hero, in their own
  figure, walks out to the party (`js/scene-freed.js`, times `TUNE.ms.freed`; one tap runs it to its end). It is one and the same hero: `freedHero(cls)` keeps them in `EXP.freed`, and the goal is saved as
  done before the scene. Who it is stays a surprise until then: the notice only promises "a new hero". See it: `?fixture=rescue&mission=coldkeep&held=nun`.
- **The summary, one window for every end** (owner, 2026-12-29; `js/expedition-summary.js`). The picture: after a rescue the freed hero before the open cell
  with name, class and what they do best; after a beaten boss the painting of the place; else everybody who came home before the place they left (`SUM_ART`;
  a dead hero is missing there, a lost party leaves it empty). Under it the quest, the camp or the seal as a headline; the pay in columns; the party in two columns (XP, stress, mood, new quirks); deaths, trinkets, notes and what the storehouse
  had no room for stay in sight; where the gold is from, the way walked and the returned pack are folded under Details. On a plain run it fits one screen.
  No second window follows in the village: the freed hero walks up the road to the gate fire behind the party (`UI.vReturn`, fifth of `VSEATS`).
- **Every rescue is walked through a prison**, also in the estate, the mine and the summit: `place()` returns `PLACES.prison`, curios are `PRISON_CURIOS`, rooms
  `js/scene-interior-prison.js` (cells, gates of bars, the prisoner at the bars of the last cell), stone coloured by place (`PRISON_STONE`).
- Why: The Chained Guest used to come back for each hero at the same strength and filled a third of weeks 21-30 with easy fights. Tried and refused: Mine and
  Summit further up the road (camps 15 / 24): simulated players never beat Krakonoš.
- Art: painted `assets/v-toll|v-bridewell|v-keep.webp`, each with a twin `-empty` (lights out, doors open) shown once its prisoner is free (`docs/ART-PROMPTS-PRISONS.md`); `loc-toll`, `loc-bridewell`, `loc-keep` are painted (`docs/ART-PROMPTS-SCENES.md`), and `loc-keep` (the open door) also ends every rescue.

## Notice Board
Optional: it gives advice, estate notices and the village needs list. Location missions never require it (the gate was removed).
The Mountain Road never needs it either.
It lists only quests still to be won (owner 2026-12-26): a won quest leaves the board and is repeated from the Road Gate, where its card says
"Cleared". A place with nothing left to win has no heading.

## Adding a location as data
1. Missions in `MISSIONS` (ids unique across locations) with `tier`, `rooms`, `objective`, `reward` (copy the estate counterpart's `tier` and `reward`; the camp does the scaling).
2. A `LOCATIONS` entry: `id`, `n`, `tune` (key of `TUNE.exterior` holding its unlock camp), `art`, `missions`, `rumour`, `d`, `found`, and optionally
   `rec`, `share`, `offset`, `firstClear`, `bossTrinket`, `schedule` (reveal order, default `QUEST_SCHEDULE`), `quests` (overrides of `TUNE.quests`).
3. Its camp in `TUNE.exterior` (unique: one place per camp). Reaching it discovers the place; its sign there is its door (`js/expedition-gate.js`).
4. Its words in `PLACES` (`js/data-places.js`): same keys as the estate's (`npm run smoke -- mine` and `-- summit` compare them); code reads them with `place()`.
   Narrator pools `<narr>Start/Room/Crit/...` in `NARR` (`js/data-narration.js`) fall back to the plain ones.
5. Art: `assets/v-<id>.webp` + its `VWIN` entry + `VLOC_ART` + its way `VLOC_WAY` (village map), `assets/<art>.webp` (card and ending), a look per room type
   (`intLook`), props for its curios (`roomPropKind`, `FOOT_ROOM`).
6. A boss: `ENEMIES` + `BOSS_ACTS` (intro colours, the turn at half HP, last words).
7. **Its music and sound (owner, 2026-12-27: a new level brings its own music).** An entry in `AIR` and a theme in `THEMES`, both under the key `soundWhere` gives the place
   (recipe: `docs/SOUND.md`, "A new place"). Never leave it out: the prisons once had an air and no theme, and after a few minutes of play the first fight
   there stopped before its foes came. Listen to it: `npm run sound`.
8. Its line in `docs/FEATURES.md` (`check` fails without it) and a section of its own below.

Quest state is per location: one shared posting clock (every `quests.perReveal` completed expeditions, a retreat or a lost party does not count; the first location in `LOCATIONS` order, in road order, that still has a timed quest to post goes first: `nextTimedQuest`), finished missions in
`G.quests.estateDone` (estate) and `G.quests.done[id]` (others). Each boss opens on its own location's count. Each boss's first win gives a seal (`sealsHeld`); no location boss ends the campaign, the final boss (not built yet, `TODO.md`) will.

## The Drowned Mine
Saint Barbara's silver mine, flooded in one night with the last shift below; the Perkmistr still calls the roll and turns the great wheel.
- Missions: `adit` (explore), `votive` (gather), `pumps` (explore), `level13` (explore), `lastshift` (captive), `perkmistr` (boss). Each has a
  estate counterpart (short, gather, medium, long, captive, boss) with the same tier, reward, offset and heirlooms, so at the same camp both would be
  equally hard and pay the same (owner rule 2026-12; a smoke step compares them). `long` has one room fewer than `level13` (2026-12-22): young parties wore out. The mine's first visit pays more than the estate's only because its camp is deeper.
- Foes: its own pools (`foes`, `heavy`): frozen miners, permoníci (small thieves of the dark, `permonik`) and the road's dead. Boss **Perkmistr**: at half HP
  "The lamps go out" drops the lantern to `BOSS_ACTS.perkmistr.torch` once; oil brings the light back, so packing oil is the counterplay.
- Curios (`MINE_CURIOS`): ore cart, Saint Barbara's niche, canary cage, flooded winch, powder store, vein of silver. Trinket `t17` The Perkmistr's Lamp.
- Sprites and the map pit-head are generated by `python dev/make_mine_art.py`; `assets/loc-mine.webp` (the wheel chamber) is painted.

## The Summit
The third location and the first one out of doors (owner's go-ahead 2026-12): the pilgrim way above the forest line, weather crosses,
a hermit's cell, and Krakonoš, the old lord of the mountains, come down from his own range. Data: `js/data-summit.js`; rules:
`js/expedition-summit.js`; numbers: `TUNE.summit`; checks: `npm run smoke -- summit` (`dev/dev-summit.js`).
- Its quests vary the estate's kinds (owner wish): each still has an estate counterpart with the same tier, reward, offset and heirlooms.
  | id | counterpart | kind (`objective`) | goal |
  |---|---|---|---|
  | `steps` | short | `ascent` | reach the summit cross (the far room, `peak`); progress is the height (depth) reached |
  | `crosses` | gather | `kindle` | light `need` (3) weather-cross beacons, curios with `beacon`; `need+1` stand on the map, only where a curio or a bare crag would be: the 3 foe rooms, the stash and the rest stay (10 rooms, one more than `gather`). Lit from the lantern costs `summit.beaconLight` light or all that is left, from oil nothing more; a lantern that is out lights nothing (`beaconDead`) |
  | `wolfroad` | medium | `hunt` | beat the White Alpha `need` (3) times; `need+huntSpare` rooms hold it (⚑ on the map); `TUNE.summit.huntSpare=0`, so one of the four foe rooms is an ordinary pack. Once the hunt is won it is gone from the map, the signs and the fights (`alphaWaits`). At 0 HP it runs off (`alphaEscapes`) until its last beating, then dies |
  | `storm` | long | `race` | explore `need` rooms while `EXP.storm` rises one per step: each step drains `storm x stormDrain` light; from `summit.stormHard` on, the blizzard adds `summit.stormStress` per step |
  | `hermit` | captive | `captive` | the Hermit's Keepers (its own `foeMix`) |
  | `krakonos` | boss | `boss` | Krakonoš: at half HP "The mountain turns" throws the party into a new rank order once (`BOSS_ACTS.krakonos.shuffle`) |
  Progress lives in `EXP.goal` (ascent 0/1, beacons, Alpha beatings); `summitProgress`/`summitDone` feed the HUD and `checkObjective`.
  The kinds are not tied to the summit: any location's mission may use them.
- Its maps climb: `summitMapRules` flips them so the entrance is at the foot of the chart and the way runs up.
- Foes: its own pools (wolves, hounds, shades, the road's dead) and the White Alpha (`alpha`). Trinket `t18` Krakonoš's Walking Staff.
- Curios (`SUMMIT_CURIOS`): weather-cross beacon, horn sledge, travellers' cairn, herbs under the snow, surveyor's iron box, the hay rack (krmelec), wayside shrine (boží muka).
- Its clearings are out of doors, neither rooms nor the road (owner rules 2026-12), and the mountain is a Bohemian mountain of
  1012 m, not the Alps: no crags, no sea of cloud. A side-scrolling landscape of its own (`js/scene-interior-summit-scape.js`:
  winter night sky with the Milky Way, the Giant Mountains white on the horizon, low rolling ranges in haze, the valley with
  the lights of Liberec and the villages, the forested shoulder white with rime, storm cloud at the top; `-ground.js`: rimed
  spruces (námraza) behind the trail, thinning as you climb to snow ghosts and quartzite tors, waymark poles and cairns;
  `-snow.js`: the trodden trail and the drifted slope below it, shapes dim in the cloud higher up, drifts passing in
  front). Curios and the lightning-struck spruce of the boss clearing (`scene-props-summit.js`) are drawn in the same soft, unlined style. Each layer is a baked tile
  scrolled by `camX`. Its ways out are plates on a steel trail sign (the road's `drawSignpost`, restyled when `summitOn()`;
  text from `summitSignInfo`, names `summitTrail`). The party walks like on the road: it stays put while the land scrolls
  (`summitWalk`), and as on the road one landmark at a time: upright, the clearing left behind is off the screen before the next one
  shows (`summitLeg`). Only the picture changes: the run stays an `interior` one (map, quests, torch, fights). Height band
  (`summitBand`): clear night and forest low down, low cloud and stunted trees higher, blizzard and bare scree at the top
  and the boss; the storm quest by `EXP.storm`; the Pilgrim Steps stay under a clear sky (at the cross the whole valley is seen). On a walk the next
  clearing's weather comes over the old one (`summitMix`, `sumOver`), never at a stroke; how hard it snows is `summitWind` (`sumFlurry`).
  The stash is the weather hut (`propWeatherHut`), a rest is a shelter. Beside a find the boards are short (`extPostObj`), so they never reach it. Room objects: `js/scene-props-summit.js`.
- Art: the map peak and Krakonoš are painted (2026-12-27); the White Alpha is a recoloured wolf (`python dev/make_summit_art.py`); `assets/loc-summit.webp` (he before
  his seat) and `loc-summit-end.webp` (the seat empty) are painted too. Prompts: `docs/ART-PROMPTS-SUMMIT.md`.
