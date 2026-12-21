# Balance tools (`npm run sim`)

Deterministic balance tables from the **real game code**. `tools/sim/engine.mjs` loads the game's logic files (`FILES`, index.html order:
core, data*, state, locations, hub*, village-state/growth, embark, expedition*, combat*) into a Node `vm`, stubs the drawing, sound and
DOM layer (tweens and sleeps resolve at once, timers run as microtasks, the save is never written) and plays the game with a stated bot.
Nothing is re-implemented: damage, stress, Death's Door, afflictions, loot, camps, quests and prices are the game's own functions, so a
change in `js/` shows up in the next run. No browser: ~1000 fights take about 3 s.

**Deterministic:** `Math.random` is a seeded mulberry32 (the generator `dev/dev-core.js` installs for `?seed=`), cosmetic randomness has its
own seeded stream, and every fight/run/week reseeds from `--seed` plus its row and index, so adding a row never changes another row.
Same command = same output. Common flags: `--seed=1`, `--bot=smart|naive`, `--classes=knight,warden,hunter,cantor`,
`--set=path=value,...` (writes into `TUNE` before the run; values are JSON, e.g. `--set=exterior.mineCamp=12,locations.share=0`).

## The bots (hero policy; enemies always use the game's AI: `enemyAct`, `nextSkillOf`, `intentOf`)
- **naive**: first usable skill of the kit on the game's default target (as `autoPlay` in `dev/dev-smoke.js`); pass when nothing is usable.
- **smart** (default): heal the most hurt ally if one is under 50% HP (Death's Door first); else the attack with the highest expected
  damage (damage range x mult x skill % x hit chance x (1 - PROT), crits and marks counted, an all-foes attack summed), an expected kill
  first; else the first usable skill; else step one rank if that makes a skill usable; else pass.
- Neither bot flees, uses combat provisions (bandage, antivenom, oil in a fight) or changes kits. A human plays better: read the tables as
  a floor, and compare rows with each other rather than with how a fight feels.

## `npm run sim -- fights`
`--party=L4g5s5,...` (shown Level L, weapon = armour = gear tier g, Guild skill tier s; any numbers, e.g. `L6g7s7`, are written straight
into the heroes, beyond today's caps), against `--camps=5,10,15,20` (a road crossroads fight on the stretch after camp N, Foes board;
`--threat=1|3` for Weak/Hard) and/or `--missions=long,level13,storm,boss,perkmistr,krakonos` at `--best=N,...` (the location mission's
scale at that best camp; a normal room fight, or for boss/captive missions the set-piece boss room). `--n=50` fights per row,
`--torch=60` light (Bright: no light modifiers but 0 dim stress). Every fight starts at full HP, 0 stress, no quirks or trinkets.
Columns are printed under the table. Not modelled: the light changing mid-fight, combat provisions, curios before the fight.

## `npm run sim -- runs`
One Ještěd Road run per sample, played through the game's own road flow (`startExpedition`, signpost boards from `expandCrossroadsOn`
with the real per-stretch fight budget, `fightSecondChance`, `fightLongChance` and `ambushChance`, road curios, `extStepTorch`, the
camp's `restAtCamp` with `TUNE.expedition.restHp`/`restStressHeal` and the light floor, `eatFood`, `useOil`, `extractAtMilestone`,
`finishExpedition`). Flags: `--party`, `--from=0,10` (start camp), `--n=40` runs per row, `--pack=food:4,oil:6,...` (the pack taken,
clipped to pack limits like the embark screen), `--detail` (a per-camp table: heroes alive, HP, highest stress, light after camp care).
The bot's road policy:
- **boards** `--boards=fight` (default): the lowest-threat Foes board when one is offered, else a stash, a Quiet Track, a curio, an
  Uncharted board. `--boards=dodge`: any non-fight board first; fights only when every board is foes (and ambushes).
- **curios** `--curios=skip` (default) walks past them (a road curio is left at once); `--curios=take` investigates with the matching
  provision when packed. Stashes are always opened.
- **camp**: rest by the fire, a ration if a hero is under 75% HP or over 30 stress, oil while the light is under 75. Then **turn home**
  (Ride Home) when a hero died, a hero is under `--hp=50`% HP, a hero is at `--stress=80` or more, or `--maxCamps=40` were reached.
- Never retreats or fires a flare between camps, so a bad stretch ends in a wipe (everything carried is lost) rather than a retreat.

Read `camps` as "camps reached on a run by a party that turns home on that rule"; `home` says what ended the runs. With the default
rules HP is the usual limit: a camp rest heals only 4-8 HP and a ration 3-6, so wounds add up stretch by stretch.
