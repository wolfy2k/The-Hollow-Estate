# Locations framework

A *location* is a side destination reached from the village (today only the Frozen Manor). Everything below is data in
`LOCATIONS` (`js/data-missions.js`) and `TUNE.locations` / `TUNE.quests` (`js/data-tuning.js`); the logic is in `js/locations.js`,
`js/expedition-camp.js` (scale), `js/combat.js` (foes), `js/expedition-finish.js` (rewards), `js/embark.js` and `js/hub.js` (UI).

## Difficulty follows the best camp
`missionScale(m)` returns `{camp,hp,dmg,loot}` for a location mission (null for the Endless Path, which keeps its own depth scale):

    effective camp = max(unlock camp, round(G.path.best * share)) + offset[mission id]
    {hp,dmg,loot}  = extScaleAt(effective camp)        // the same curve as the road (TUNE.exterior.scale, with its knee)

Defaults: `TUNE.locations.share` 0.6, offsets short 0 / gather 0 / medium +1 / long +2 / boss +3. A location may override `share` and `offset`.
The scale is fixed at departure into `EXP.locScale`. Interior foes use hp and dmg (`foeScaleFor` in `combat.js`); a boss takes only
`TUNE.locations.bossShare` (0.5) of it. Mission gold = authored reward x `loot` (`missionReward`); room loot = `loot` x (1 + (tier-1) x `tierLoot` 0.5).
Example, manor at best camp 5: short foes x2.0 HP, long (camp 7) x2.4; at best camp 20 (effective camp 12) short is x3.4, the Steward (camp 15) about x2.4 HP.

## First clear, boss trinket, advised level
- `TUNE.quests.firstClear[missionId]` = `{crests,busts}` paid once (`G.quests.cleared`, old saves start empty). Repeats pay gold only.
- `LOCATIONS[].bossTrinket` (a trinket id marked `unique:true` in `TRINKETS`: never a random drop or shop item) is granted with the boss's first clear.
- `LOCATIONS[].rec[missionId] = [lo,hi]` advised hero level as shown to the player. The embark screen warns when the party's average is below `lo`;
  heroes below `lo` get `TUNE.quests.catchUpXp` extra XP on a completed mission. Advice only, never a lock.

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
the boss room's foes (`enemyComposition`) and the Steward-only special cases in `combat.js` are still authored for the manor. Per-location quest
state and a per-mission `foes` list are the next steps for a real second location.
