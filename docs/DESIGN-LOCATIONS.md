# Locations framework

A *location* is a side destination reached from the village (today only the Frozen Manor). Everything below is data in
`LOCATIONS` (`js/data-missions.js`) and `TUNE.locations` / `TUNE.quests` (`js/data-tuning.js`); the logic is in `js/locations.js`,
`js/expedition-camp.js` (scale), `js/combat.js` (foes), `js/expedition-finish.js` (rewards), `js/embark.js` and `js/hub.js` (UI).

## Difficulty follows the best camp
`missionScale(m)` returns `{camp,hp,dmg,loot}` for a location mission (null for the Endless Path, which keeps its own depth scale):

    effective camp = max(unlock camp, round(G.path.best * share)) + offset[mission id]
    {hp,dmg,loot}  = extScaleAt(effective camp)        // the same curve as the road (TUNE.exterior.scale, with its knee)

Owner rule: locations are more dangerous AND better paid than the road, and the road earns less. Defaults: `TUNE.locations.share` 1 (never softer than the road you have reached), offsets short +1 / gather +1 / medium +3 / long +5 / captive +2 / boss +4; `roomLoot` 1.5 multiplies the gold of a location's rooms. A location may override `share` and `offset`.
The scale is fixed at departure into `EXP.locScale`. Interior foes use hp and dmg (`foeScaleFor` in `combat.js`); a boss and the captors of a prisoner quest take only
`TUNE.locations.bossShare` (0.5) of it. `loot` is divided by the loot factor of the unlock camp, so the authored rewards hold on the first visit and grow with progress; a boss takes only `bossShare` of that growth. Mission gold = authored reward x `loot` (`missionReward`); room loot = `loot` x (1 + (tier-1) x `tierLoot` 0.5).
Example, manor at best camp 5: short foes x2.2 HP (the road at camp 5: x2.0), long (camp 10) x3.0; at best camp 20 short is x4.8 (road x4.7) and the Steward (camp 24) about 470 HP.

## First clear, boss trinket, advised level
- `TUNE.quests.firstClear[missionId]` = `{crests,busts}` paid once (`G.quests.cleared`, old saves start empty). Repeats pay gold only, except the two biggest missions: `TUNE.quests.repeatClear` (medium 1 ◆, long 1 ♟).
- Won fights inside a location drop an heirloom with `TUNE.expedition.victoryHeirloomChance` x `TUNE.locations.heirloomMult` (1.5); the road has no such multiplier but gets a per-step heirloom trickle.
- A prisoner (captive) mission pays its first clear every time: each freed hero is a new first clear (`claimFirstClear` never records it as cleared), so over the six prisoners it pays 6 ◆ + 6 ♟ in total.
- `LOCATIONS[].bossTrinket` (a trinket id marked `unique:true` in `TRINKETS`: never a random drop or shop item) is granted with the boss's first clear.
- `LOCATIONS[].rec[missionId] = [lo,hi]` advised hero level as shown to the player. The embark screen warns when the party's average is below `lo`;
  heroes below `lo` get `TUNE.quests.catchUpXp` extra XP on a completed mission. Advice only, never a lock.
- Hero level stops at 4 while foes keep scaling with the best camp, so `rec` cannot stay honest. The embark bar therefore also shows a **Fit** line (`partyFit`, `TUNE.locations.fit`): the mission's foe HP multiplier against what the chosen party's gear and levels can take, as Comfortable / Fair / Hard / Brutal (Hard and Brutal warn). The coefficients are starting values, to be tuned with the balance script (`npm run balance`, `tools/balance.mjs`: foe multipliers, gold and Fit per best camp and gear tier, from the real game code; it does not simulate fights).

## The prisoner quest (one per location)
A location with `hero` (a `CLASSES` key) and `heroQuest` (a mission id with `objective:'captive'`) keeps that class out of the stagecoach
(`classAvailable`, used by `refreshCoach`) until the quest is cleared. The first clear recruits a Level 2 hero of that class straight into the roster
(`claimFirstClear`), plus the normal first-clear heirlooms. Its last room is a set-piece fight: the mission's `foes` (enemy keys), `foeName`, `foeLine`, `foeShort`.
Without those fields the boss room is the Steward (`objective:'boss'`). The manor's captors are the Blanik Knight, a Headless Revenant and a Widow.

## Notice Board
Location missions can only be started while the Notice Board stands (`contractsWhy`, `boardWhy`). Otherwise the cards are greyed with
"Raise the Notice Board (150g) to take contracts", Enter is disabled, `startExpedition` refuses, and the village "What you can do" list shows a Board tile.
The Endless Path never needs the Board.

## Adding a location as data
1. Missions in `MISSIONS` (ids unique across locations) with `tier`, `rooms`, `objective`, `reward`.
2. A `LOCATIONS` entry: `id`, `n`, `tune` (key of `TUNE.exterior` holding its unlock camp), `art`, `missions`, `rumour`, `d`, `found`, and optionally
   `rec`, `share`, `offset`, `firstClear`, `bossTrinket`, `schedule` (reveal order, default `QUEST_SCHEDULE`), `quests` (overrides of `TUNE.quests`).
3. The unlock camp in `TUNE.exterior`.
Known limits of the current state: `G.quests` is one shared reveal list and one `manorDone` counter (the first discovered location drives posting);
the Steward-only intro burst in `combat.js` is still manor-specific. Per-location quest state is the next step for a real second location.
