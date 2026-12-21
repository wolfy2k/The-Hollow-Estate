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
