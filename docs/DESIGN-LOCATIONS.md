# Places: decisions, how they look, how to add one

**The rules themselves are in `docs/RULES.md`** (18 places and quests, 19 inside a place, 14 the Fit word, 20 fleeing), every quest with its camp and pay in `docs/RULES-TABLES.md`. This file says what was decided and why, how each place looks, and the checklist for a new one.
Data: `LOCATIONS` (`js/data-missions.js`, `js/data-prisons.js`, `js/data-summit.js`), `TUNE.locations`, `TUNE.quests`; logic: `js/locations.js`, `js/expedition-camp.js` (strength), `js/combat.js` (foes), `js/expedition-finish.js` (rewards), `js/expedition-gate.js` (the sign at the camp).
Numbers here are decisions, measurements or history.

## Strength and pay
- **A place keeps its own difficulty** (owner 2026-12-21): walking further never makes an unfinished quest harder. `TUNE.locations.share=0`; 1 would follow the best camp. A place may have its own `share` and `offset`. The scale is fixed when the party goes in (`EXP.locScale`).
- **Places are more dangerous and better paid than the road at the same camp** (owner). In gold a road week still earns more: measured 3,190 g against 2,170 g for a won quest in weeks 11 to 20.
- Authored rewards are "pay at the estate's camp"; the scale makes a later place pay more by itself.
- **One rule for all foes** (owner 2026-12-27): a boss takes the whole scale of his camp like every foe beside him. What makes him a boss are his own numbers in `ENEMIES`: to make one harder or easier change his `hp` or `dmg`, never add a multiplier; the Fit word follows by itself.
  The bosses rise in order on paper too. Krakonoš got more when the heroes were reworked, so that the game did not get easier (owner 2026-12-28). A stronger Steward was tried and only wiped young parties.
- In a rescue all foes, not only the captors, take a share of the camp's scale. A prison lives by its one last fight, so the three prisons have their own (`locations.captorsOwn`: the toll gaol the plain scale, the two later ones more than the whole). The aim was 35 to 45 % of a fitting party's HP; measured today: "The prisons" below.
- Advised levels (`LOCATIONS[].rec`) are advice, never a lock.
- No new places without the owner.

## The Fit word: how it was fitted
- 2026-12-21, `npm run sim -- fights`, 12 parties × 18 quests: Comfortable = less than about 40 % of the party's HP lost in a fight, Fair 25 to 60 %, Hard 55 to 85 %, Brutal more. Fit it again the same way after a big change to foes or heroes.
- 2026-12-27: the weight of a boss's or captors' room was fitted to all 9 of them × 11 parties: Krakonoš is Hard for the best party there is (it said Fair and cost 80 %). The word for a quest counts its length: it promised "Comfortable" where half the parties turned back.
  Now Comfortable = finished about 3 times of 4 or better, Fair about half. A boss's word is about his fight alone.
- 2026-12-26: both count the line-up. XP does not, so a bad line-up earns no more. The word does not count the sturdiness of foes: tried, and players then started so low that fights were easy again and nobody reached Krakonoš.

## Fleeing (owner 2026-12-27)
As on the road the party falls back to where it came from (`fleeBack`) and the foes hold their room. Before, they vanished and every door stood open. The way past them leads through a fight; the others are another door or Retreat.
The share of rooms with foes (`expedition.foeRooms`) was 36 % for a day to make up for it, but that made the whole game easier for a careless player (owner 2026-12-28), so it went up to 45 %. Since 2027-01-01 it is lower than ever, and the foes of those rooms have more HP (`expedition.foeHp`): fewer fights, harder ones, as many quests won.
The boss's room does not count in the share, or the prisons would keep two fights and get the sturdier foes on top (The Cold Keep fell from 69 to 52 % won).

## The staff is asleep: The Servants' Wing (owner 2027-01-02)
Six of the twelve quests of the first two places were "explore N rooms" and differed only in length and words. The owner wanted a few unique quests, not many kinds, and each idea tested before it was proposed. So the rule that the mine copies the estate's kinds, and the one that the Summit's were the last new mechanics, gave way.
**What an idea had to show** (simulator, full pack, parties around the advised level): a player who looks at the party before each choice beats every fixed habit in gold less stress and deaths. Twelve were tried. Failed, because one habit was as good as thinking: bells to answer, a doll to chase, reach the bottom and come back, angry relics, heavy silver, holding out against waves, two kinds of digging, cursed tags, a hero left at the pumps.
Passed: this one, and the knockers of the mine who let you by for a ration or an oil (not built: the owner plays this one first).
The foes are stronger than elsewhere because otherwise striking is always right; with a strong party it still is. Covering the lantern as a third choice was nearly always the worst and was left out. The light works against the party here on purpose: everywhere else brighter is better.

## The watch is asleep: The Cold Keep (owner 2027-01-02)
The owner liked the sleepers, asked for them in a prison and for a longer one. Both belong together: in 5 rooms the party is fresh and meets one group, so the same card is always right. With 7 rooms and the old jailers sneaking was always right, because everybody in the Cold Keep hit 2.2 times as hard as the camp adds: that quest was nearly nothing but its last fight. So their damage (`locations.captorsOwn`, guards and jailers alike) came down by 30 %.
Here the question is **who** sleeps (strike weak groups, sneak past strong ones), in The Servants' Wing it is how the party is. Refused after tests: sleeping jailers, guards left asleep who join the last fight, noise that wakes the jailers, and the other two prisons (the Toll Gaol is won anyway; in the Bridewell choosing well gained nothing). Two quests with sleepers are enough, so that they stay special.

## Light in places (owner 2027-01-01)
Oil did not matter inside: quests are short and the lantern starts full, so most walks were in good light. Now a room burns more (`torch.walkStep`), and traps and blocked ways follow the light (`expedition.events`). With the usual oil as many quests are won as before, without it the party pays in stress, on the Summit in quests too.
Burning faster had made The Weather Crosses much too hard without oil (71 to 30 % won), because each cross also cost light. So the rule was changed and not the Summit exempted: **a lit cross gives light**. A lower chance of events in good light was tried and left the places empty (a third fewer events).

## The prisons: six rescues, six heroes (2026-12-27)
Owner's idea: small prison quests between the big places, and a prison look for every rescue. In road order `tollgaol`, `captive` (estate), `bridewell`, `lastshift` (mine), `coldkeep`, `hermit` (Summit). Each was meant to be harder than the one before; **today that does not hold**: the captors' fight
costs a Level 4 party with +4 gear 5, 14, 33, 16, 87 and 23 % of its HP (150 fights each, 2026-12-31), so the bridewell and the Cold Keep are harder than the rescues after them. The Cold Keep has since been softened and made longer (above); the bridewell is not changed, the owner has not decided.
- A prison is a `LOCATIONS` entry with `prison:true` and one quest (`js/data-prisons.js`), no boss and no seal. Who is held where: `G.quests.captives`. Once free, the map says "cells empty" and the camp's sign is gone.
- The last fight's words: `foes` / `foeMix`, `foeName`, `foeLine`, `foeShort`; `freed` = the summary's line.
- **The freed hero is seen** (owner, 2026-12-28): after the last fight the one at the bars steps back, the gate swings open and the hero, in their own
  figure, walks out to the party (`js/scene-freed.js`, times `TUNE.ms.freed`; one tap runs it to its end). It is one and the same hero: `freedHero(cls)` keeps them in `EXP.freed`, and the goal is saved as
  done before the scene. Who it is stays a surprise until then: the notice only promises "a new hero". See it: `?fixture=rescue&mission=coldkeep&held=nun`.
- **Every rescue is walked through a prison**, also in the estate, the mine and the summit: `place()` returns `PLACES.prison`, curios are `PRISON_CURIOS`, rooms
  `js/scene-interior-prison.js` (cells, gates of bars, the prisoner at the bars of the last cell), stone coloured by place (`PRISON_STONE`).
- Why: The Chained Guest used to come back for each hero at the same strength and filled a third of weeks 21-30 with easy fights. Tried and refused: Mine and
  Summit further up the road (camps 15 / 24): simulated players never beat Krakonoš.
- Art: painted `assets/v-toll|v-bridewell|v-keep.webp`, each with a twin `-empty` (lights out, doors open) shown once its prisoner is free; `loc-toll`, `loc-bridewell` (its treadwheel from the long side: a round one looked like the Mine's), `loc-keep` are painted, and `loc-keep` (the open door) also ends every rescue.

## Adding a location as data
1. Missions in `MISSIONS` (ids unique across locations) with `tier`, `rooms`, `objective`, `reward` (copy the estate counterpart's `tier` and `reward`; the camp does the scaling).
2. A `LOCATIONS` entry: `id`, `n`, `tune` (key of `TUNE.exterior` holding its unlock camp), `art`, `side` (of the road on the map), `missions`, `rumour`, `d`, `found`, `foes` and `heavy` (its pools; without them the estate's),
   `schedule` (the order its quests are posted), `firstClear`, `offset`. The last three have defaults, but those name the estate's quests: without its own no quest is ever posted, a first clear pays no heirlooms and its foes are weaker than meant.
   Optional: `curios`, `rec`, `share`, `bossTrinket`, `repeatClear`, `quests` (overrides of `TUNE.quests`), `prison`.
3. Its camp in `TUNE.exterior` (unique: one place per camp). Reaching it discovers the place; its sign there is its door (`js/expedition-gate.js`).
4. Its words in `PLACES` (`js/data-places.js`): same keys as the estate's (`npm run smoke -- mine` and `-- summit` compare theirs; add such a step for the new place); code reads them with `place()`.
   Narrator pools `<narr>Start/Room/Crit/...` in `NARR` (`js/data-narration.js`) fall back to the plain ones.
5. Art: `assets/v-<id>.webp` + its `VWIN` entry + `VLOC_ART` + its way `VLOC_WAY` (village map), `assets/<art>.webp` (card and ending), a look per room type
   (`intLook`), props for its curios (`roomPropKind`, `FOOT_ROOM`), its size on the map (`vLocSize`, `js/village-state.js`), the picture of its summary (`SUM_ART`, `js/expedition-summary.js`), the floor of its map
   (`PLAN_FLOOR`, `js/expedition-map-plan.js`) and, if it has a rescue, its stone (`PRISON_STONE`). Forgotten, each of these quietly shows the estate or another place.
6. A boss: `ENEMIES` + `BOSS_ACTS` (intro colours, the turn at half HP, last words).
7. **Its music and sound (owner, 2026-12-27: a new level brings its own music).** An entry in `AIR` and a theme in `THEMES`, both under the key `soundWhere` gives the place (its short list in `js/audio-scene.js` needs the new place too, or the estate is heard)
   (recipe: `docs/SOUND.md`, "A new place"). Never leave it out: the prisons once had an air and no theme, and after a few minutes of play the first fight
   there stopped before its foes came. Listen to it: `npm run sound`.
8. Its line in `docs/FEATURES.md`, its rules in `docs/RULES.md` 18 and 19 if it brings any (`check` fails without them, for a place in a new data file only once that file is in `lists.place`, `tools/check.mjs`), and a section of its own below.
9. Its new `js/` files in `index.html` and in `RULES` of `tools/verify.mjs`, a new `js/data-*.js` also in `FILES` of `tools/sim/engine.mjs`; a new curio table in the `localize` lines at the end of `js/data-summit.js`, or its texts can never be translated.

Quest state: one posting clock for all places (`nextTimedQuest`, in road order); won quests in `G.quests.estateDone` (estate) and `G.quests.done[id]`.

## The Drowned Mine
Saint Barbara's silver mine, flooded in one night with the last shift below; the Perkmistr still calls the roll and turns the great wheel.
- Missions: `adit` (explore), `votive` (gather), `pumps` (explore), `level13` (explore), `lastshift` (captive), `perkmistr` (boss). Each has an
  estate counterpart (short, gather, medium, long, captive, boss) with the same tier, reward, offset and heirlooms, so at the same camp both would be
  about equally hard and pay the same (owner rule 2026-12; a smoke step compares them). The estate's `medium` has its sleeping staff instead (see above), the mine's `pumps` is a plain explore quest. The estate's have one room fewer, only the rescue as many: young parties wore out (2026-12-22). The mine's first visit pays more than the estate's only because its camp is deeper.
- Foes: its own pools (`foes`, `heavy`): frozen miners, permoníci (small thieves of the dark, `permonik`) and the road's dead. Boss **Perkmistr**: at half HP
  "The lamps go out" drops the lantern to `BOSS_ACTS.perkmistr.torch` once; oil brings the light back, so packing oil is the counterplay.
- Curios (`MINE_CURIOS`): ore cart, Saint Barbara's niche, canary cage, flooded winch, powder store, vein of silver. Trinket `t17` The Perkmistr's Lamp.
- Art: the Perkmistr, frozen miner and permoník are painted in ink (`assets/e-*.webp`), as are the pit-head on the map (`assets/v-mine.webp`) and `assets/loc-mine.webp` (the wheel chamber).

## The Summit
The third location and the first one out of doors (owner's go-ahead 2026-12): the pilgrim way above the forest line, weather crosses,
a hermit's cell, and Krakonoš, the old lord of the mountains, come down from his own range. Data: `js/data-summit.js`; rules:
`js/expedition-summit.js`; numbers: `TUNE.summit`; checks: `npm run smoke -- summit` (`dev/dev-summit.js`).
- Its quests vary the estate's kinds (owner wish), what they ask: RULES 19. Each has an estate counterpart with the same tier, reward, offset and heirlooms, and one room fewer (`gather` two, the rescue as many): `steps` short, `crosses` gather, `wolfroad` medium, `storm` long, `hermit` captive, `krakonos` boss.
  Progress lives in `EXP.goal` (cross 0/1, beacons, beatings of the Alpha), the race's in `EXP.explored` (`EXP.storm` is its weather); `summitProgress` and `summitDone` feed the screen and `checkObjective`. The kinds are not tied to the Summit: any place may use them.
  Weather crosses stand only where a curio or a bare crag would be: foes, the stash and the rest stay. Once the hunt is won the Alpha is gone from the map, the signs and the fights (`alphaWaits`).
- Its maps climb: `summitMapRules` flips them so the entrance is at the foot of the chart and the way runs up.
- Foes: its own pools (wolves, hounds, shades, the road's dead) and the White Alpha (`alpha`). Trinket `t18` Krakonoš's Walking Staff.
- Curios (`SUMMIT_CURIOS`): weather-cross beacon, horn sledge, travellers' cairn, herbs under the snow, surveyor's iron box, the hay rack (krmelec), wayside shrine (boží muka).
- Its clearings are out of doors, neither rooms nor the road (owner rules 2026-12), and the mountain is a Bohemian mountain of
  1012 m, not the Alps: no alpine peaks, no sea of cloud. A side-scrolling landscape of its own (`js/scene-interior-summit-scape.js`:
  winter night sky with the Milky Way, the Giant Mountains white on the horizon, low rolling ranges in haze, the valley with
  the lights of Liberec and the villages, the forested shoulder white with rime, storm cloud at the top; `-ground.js`: rimed
  spruces (námraza) behind the trail, thinning as you climb to bare quartzite scree, waymark poles and cairns;
  `-snow.js`: snow ghosts, the trodden trail and the drifted slope below it, shapes dim in the cloud higher up, drifts passing in
  front). Curios and the lightning-struck spruce of the boss clearing (`scene-props-summit.js`) are drawn in the same soft, unlined style. Each layer is a baked tile
  scrolled by `camX`. Its ways out are boards on a signpost of frost-grey oak under snow, where the road's stands bare (the road's `drawSignpost` with its own wood when `summitOn()`; sheet iron was tried and
  looked like slate, trail marks on the boards told nobody anything: owner, 2027-01-01;
  text from `summitSignInfo`, names `summitTrail`). The party walks like on the road: it stays put while the land scrolls
  (`summitWalk`), and as on the road one landmark at a time: upright, the clearing left behind is off the screen before the next one
  shows (`summitLeg`). Only the picture changes: the run stays an `interior` one (map, quests, torch, fights). Height band
  (`summitBand`): clear night and forest low down, low cloud and stunted trees higher, blizzard and bare scree at the top
  and the boss; the storm quest by `EXP.storm`; the Pilgrim Steps get low cloud higher up but never the blizzard (at the cross the whole valley is seen). On a walk the next
  clearing's weather comes over the old one (`summitMix`, `sumOver`), never at a stroke; how hard it snows is `summitWind` (`sumFlurry`).
  The stash is the weather hut (`propWeatherHut`), a rest is a shelter. Beside a find the boards are short (`extPostObj`), so they never reach it. Room objects: `js/scene-props-summit.js`.
- Art: the map peak, Krakonoš, the White Alpha, `assets/loc-summit.webp` (he before
  his seat) and `loc-summit-end.webp` (the seat empty, his staff and hat) are all painted; he looks as he does in the fight (owner 2027-01-01). A new place: `docs/ART-PROMPTS.md`.
