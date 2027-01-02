# Balance tools (`npm run sim`)

Deterministic balance tables from the **real game code**. `tools/sim/engine.mjs` loads the game's logic files (the list `FILES`, in the order of index.html:
core, i18n, data*, state, skills, locations, archive, record, hub*, the rules of the village, embark*, expedition*, combat*) into a Node `vm`, stubs the drawing, sound and
DOM layer (tweens and sleeps resolve at once, timers run as microtasks, the save is never written) and plays the game with a stated bot.
Nothing is re-implemented: damage, stress, Death's Door, afflictions, loot, camps, quests, prices and XP are the game's own functions,
so a change in `js/` shows up in the next run. No browser: ~1000 fights take 3 to 5 s, a 60-week campaign about 3 s.

```
npm run sim -- fights   --camps=5,10,15,20 --party=L4g5s5 --n=50        # single fights
npm run sim -- fights   --missions=long,level13,storm,boss,perkmistr,krakonos --party=L4g5s5,L6g7s7
npm run sim -- runs     --party=L3g3s2,L4g5s5 --from=0,10 --detail       # one road run per sample
npm run sim -- fun      --seeds=60 --players=careless                    # how fights feel up to Krakonoš: easy / close / lost, repeats, bosses
npm run sim -- replays  --shows                                          # not balance: what the preview of every skill shows
npm run sim -- replays  --n=300                                          # not balance: recorded fights must play again as written (--reload=.15: the game closed in the fight)
npm run sim -- campaign --weeks=60                                       # week by week from a fresh game
npm run sim -- campaign --seeds=5 --vs="exterior.mineCamp=12,exterior.summitCamp=19;locations.share=0;shop.heirloomPrice=300"
```

**Deterministic:** `Math.random` is a seeded mulberry32 (the generator `dev/dev-core.js` installs for `?seed=`), cosmetic randomness has its
own seeded stream, and every fight / run / week reseeds from `--seed` plus its row and index, so adding a row never changes another row.
Same command = same output (`npm run sim -- selftest` checks it; `npm run verify` runs the selftest when a file the simulator loads changes).

**Common flags:** `--seed=1`; `--bot=smart|naive`; `--classes=knight,warden,hunter,cantor` (rank order as listed; the campaign uses its
own roster); `--set=path=value,...` writes into `TUNE` before the run (values are JSON: `--set=exterior.mineCamp=12,locations.share=0`,
`--set='quests.firstClear.boss={"crests":5,"busts":5}'`; an unknown path is an error). Every table prints its policy in the header and
the definition of every column under it: quote both with any number.

## The bot (enemies always use the game's AI: `enemyAct`, `nextSkillOf`, `intentOf`)
- **naive**: first usable skill of the kit on the game's default target (as `autoPlay` in `dev/dev-smoke.js`); pass when nothing is usable.
- **smart** (default): heal the most hurt ally if one is under 50% HP (Death's Door first); else the attack with the highest expected
  damage (damage range x mult x skill % x hit chance x (1 - PROT), crits and marks counted, an all-foes attack summed), an expected kill
  first; else the first usable skill; else step one rank if that makes a skill usable; else pass.
- **flee** (`runs` and `campaign` only; `--flee=0` turns it off, `--flee=avoid` also flees every roadside ambush at once and each Foes board the first time it is met; never in `fights`): before acting, try the game's `fleeCombat` when the
  fight is not a boss's and a hero has died in it, a hero is at Death's Door, or the party is under 35% of its total HP.
- **oilAt / oilCamp** (`runs` and `campaign`, both 50 since 2026-12-22): pour a flask at a crossroads / at a camp while the light is under this
  (50 = the lantern stays Bright). The old bot (`--oilAt=0 --oilCamp=75`) emptied the pack at the camps. Oil is never poured in a fight.
- **moving foes**: `moves` (part of `player`, works with `tactics`) weighs a drag or a shove by the line of foes it leaves (`lineWorth`): what each foe can do from its new
  rank (out of place = a Weak Blow, nothing in a boss's room) and whom the other heroes can reach. Its weight was tried at 0, 1, 2 and 4 (2400 fights each): 1 is the best or as good.
- **shadows**: with `--can=tactics` (part of `player`) the bot reads an announced big attack as far as the light shows it: it stuns or kills the foe, guards, blocks, heals or calms the one who is meant. Ordinary
  intents are read only in bosses' rooms, like on screen.
- **judge / sloppy** (`campaign`: `--flee=judge`, `--sloppy=.3`; both in `sim fun`, whose third player `--players=sly` also dodges fights for a wager): run only when the fight is not about to be won; that share of turns goes to a random skill on a random target.
- Without `--can` the bot uses no combat provisions and does not read intents; it never changes kits. A human plays
  better: read the tables as a floor, and compare rows with each other rather than with how a fight feels.

## `npm run sim -- fights`
`--party=L4g5s5,...` (shown Level L, weapon = armour = gear tier g, Guild skill tier s; any numbers, e.g. `L6g7s7`, are written straight
into the heroes, beyond today's caps: the formulas in `heroStats` / `maxHp` extend) against `--camps=5,10,15,20` (a road crossroads fight
on the stretch after camp N, a Foes board; `--threat=1|3` for Weak/Hard) and/or `--missions=...` (a normal room fight there,
or for boss/captive missions the set-piece boss room; `--best=N,...` sets the best camp, which changes nothing while `locations.share` is 0). `--n=50` fights per row,
`--torch=60` light (Bright: no light modifier, no dim stress). Every fight starts at `--hp=100` % HP and `--stress=0` stress (both
are how `fitNow`'s wear terms were fitted), no quirks or trinkets, fights to
the end (40 rounds = a stalemate, counted as lost). Not modelled: the light changing mid-fight, combat provisions, what came before.

## `npm run sim -- runs`
One Mountain Road run per sample through the game's own road flow: `startExpedition`, the stretch to the next camp from `js/expedition-paths.js` (the real
ways: long and calm or short with foes, turnings with a stash or a lean-to, `TUNE.exterior.paths`), what befalls a walk by the light (`roadEvent`), the people by the road, road curios, `extStepTorch`, fights, the camp's `restAtCamp` (`TUNE.expedition.restHp` / `restHeal` / `restStressHeal`, the light floor), `eatFood`,
`useOil`, `retreat`, `extractAtMilestone`, `finishExpedition`. Flags: `--party`, `--from=0,10` (start camp), `--n=40` runs per row,
`--pack=food:4,oil:6,...` (clipped to pack limits as on the embark screen), `--detail` (per camp: heroes alive, HP, highest stress, light
after camp care). The road policy:
- **boards** `--boards=read` (default; ways since 2026-12-25): adds up every way to the next camp as far as the lantern has shown it (`Room.known`): gold
  and heirlooms against the risk of its fights for the party as it is now and the light its length costs (`pickBoard`, `stopWorth`). `dodge`: the way
  with the fewest foes that is known; `fight`: the shortest way, foes and all. It takes nearly every stash it sees: how a person weighs a turning is not modelled.
- **curios** `--curios=skip` (default) walks past them (a road curio is left at once); `--curios=take` works them with the matching
  provision when packed. Stashes are always opened.
- **camp**: rest by the fire, a ration if a hero is under 75% HP or over 30 stress, oil while the light is under `--oilCamp`; then **turn home**
  (Ride Home) when a hero died, a hero is under `--hp=50`% HP, a hero is at `--stress=80` or more, the next stretch's Foes board reads
  worse than `--press` for the party as it is now (`fit`; `--press=off` ignores it), or the run's last camp was reached (`TUNE.exterior.runCamps`, fewer with `--maxCamps`).
- **between camps**, after a fight: **retreat** (the game's retreat keeps 60% of carried gold) when a hero has died or two heroes are under
  30% HP; else a **Signal Flare** (`--flare=1`, default; only when one is packed: add `flare:1` to `--pack`, the campaign packs one)
  when a hero is under 30% HP or the next Weak board would read Brutal. A flare cuts road deaths per run about 3x (0.35-0.57 → 0.07-0.25).
  The `dead` column is heroes lost per run.

Read `camps` as "camps reached on one run by a party that turns home on these rules"; `home` says what ended the runs. HP is the usual
limit between two camps; the fire then gives back most of what is missing (`restHeal`, 90 %).

## `npm run sim -- campaign`
A whole campaign from `freshGame()` (490 gold, 4 ◆, 2 ♟, the four starting heroes with their random quirks), one expedition per week
(`finishExpedition` passes the week: XP, quirks, coach, shop stock, relief beds), with ONE fixed policy (header of the table; each step
is a real game function, details in the comment at the top of `tools/sim/campaign.mjs`):
1. level up every hero who has the XP, then answer the visitor by one stated rule each (`--visits=0` = never answer; `--set=visits.chance=0` = only those who come for a reason, `js/village-visit-cause.js`); 2. raise houses strictly in `--build` order (default coach, shop, smith, tavern, guild, board,
   graveyard, abbey, sanitarium) when the gold is there; 3. recruit up to `--roster=8`, the most seasoned first: a veteran when the gold stays above `--reserve` (at any price while fewer than 4 are
   ready), else a free one; 4. Restock; 5. relief for the main party (Sanitarium for an affliction, Abbey at 60+ stress when a bench hero can stand in,
   Tavern at 30+); 6. weapon / armour / skill levels for the main party (lowest first) while gold stays above `--reserve=150`;
   7. house upgrades for ◆/♟ in `--ups` order (smith, guild, tavern, coach, abbey, sanitarium), if the builders are free (one paid house, worksite or level a week since 2026-12-24; step 2 comes first);
      A house whose limit holds the party back comes first: crests / busts it needs are not spent on another house (2026-12-22);
   8. the heirloom broker while gold is above `--broker=800` (`0` = never), for whichever of the next Smith/Guild level is nearer; not while the builders are busy.
      Since 2026-12-22 only when the whole main party stands at that house's level limit and the house can still grow. Before, the bot
      burned every coin above 800 on heirlooms it did not need and never saved for a dear gear level: older campaign tables read too poor.
- **Expedition**: a posted, not yet cleared location quest whose embark Fit (`partyFit`) is `--fit=Comfortable` or better (a boss: `--bossFit`; the best gear there is: one word harder) and that
  did not fail in the last `--retry=4` weeks (earliest location first, schedule order, the boss when posted); else the road from
  `--from=par` (the highest camp up to the best that the fresh party meets at a Fit ratio of at most `--par=.65`; `fit` = the same with the
  Fit word `--fit`; `push` = the best camp when the stretch beyond it reads `--fit` or better for the fresh party, else `par`; `best`;
  `best-N`; `N`) with the `runs` policy (flee on, `--boards`, `--hp`, `--stress`). Location missions are played room by room
  through `moveToRoom` (route: only what the doors read at this light, remembered; the boss room once seen, else the nearest unvisited room, a
  door that reads as foes counting a step further; stashes and rest spots used,
  curios: the summit's beacon crosses, every one on a gather mission (they give relics) and, with `--can=curios` (default in `campaign`), any whose odds are worth it; oil under 40 light; a ration under 50% HP while two are left; sleeping foes are struck first at 85 % mean HP or more and mean stress 25 or less, else sneaked past (in The Cold Keep only weak groups are struck, from 80 % HP and stress 30); Return in Triumph as soon as the objective is done; retreat on a death, two heroes
  under 30% HP, or every room visited with the objective open).
- Output: one line per week (`--every=N` to thin it) with gold / ◆ / ♟ in and out, the trip, main party level and gear, houses and
  upgrade levels, best camp, quests posted/cleared per location, village stage and what was bought; then a **milestones** row: the week
  Smith/Guild reach 3, Tavern/Abbey/Stagecoach/Sanitarium all reach their cap 3, all houses stand, the growth stages, the mine/summit
  are discovered, plus bosses cleared, best camp, party level/gear, graves and gold at the end.
- **Worksites:** `--works=mine,lodge` (the default; `none` = no sites) builds them in that order once every house stands and staffs them each week with bench
  heroes (never the marching four); the week row ends with what they brought (`mine=240g lodge=0g+8s veterans=0g+2xp`). `--home=1`: a week at home after a death or at 50+ mean stress.
- **A healer always marches** (`--healer=0` = the old way, the four strongest): when none of the four heals others, the weakest makes room for the
  strongest ready healer at most 2 levels below. `--hp=70 --feed=50` = turns home in time and feeds the hurt before leaving; both matter only
  if wounds outlast the trip (`docs/PLAN-PACE.md`, option C), so they are off by default.
- **Player-like policy flags:** `--rot=1` rotates the party (a hero's stress counts against him when the four are picked: 10 stress =
  one gear level, so rested bench heroes go out); `--from=adapt` starts each road run `back` camps below the best (starts at 4): a run that
  loses a hero backs off 3 more (at most 8), a clean run of 3+ camps comes 1 closer (at least 2).
- **Variants side by side**: `--vs="a=1,b=2;c=3"` runs one campaign per `;`-separated variant (each on top of `--set`) and prints one
  milestone row each; `--seeds=5` plays every variant on 5 seeds and prints the median (a single campaign is one story, not a rate).
  The owner's variants map to settings: location camps `exterior.estateCamp / mineCamp / summitCamp`, broker price
  `shop.heirloomPrice`, first-clear rewards `quests.firstClear.<mission>`, no scaling with the best camp `locations.share=0`, the
  village topping out later `growth.stages`, more hero levels `expedition.xpLevels` (e.g. `[0,6,16,30,48,70]`: `levelUpHero` follows
  the curve in the sim and in the game: the cap is the array's length, `maxHeroLevel()`, now Level 6).

- **Gear cap and prices:** `shop.gearCap` (0 = none) and `shop.gearPrice` (gold per level), e.g. `--set='shop.gearCap=7,shop.gearPrice=[175,350,525,700,875,1050,1225]'`.
- **Noise:** campaigns are chaotic (one purchase shifts everything after it). The median of 5 seeds moves by 10+ weeks; use 20+ seeds.
- **`--bossFit=Hard`** (default; Fair until 2026-12-27, when the word for the late bosses began to tell the truth): bosses are tried at Hard or better, every other quest at `--fit`.
- **"Not beaten" can mean "not tried":** a quest whose Fit word is worse than `--fit` (a boss: `--bossFit`) is never entered. With the best gear there is (`shop.gearCap`) the bot also tries
  quests one word harder than `--fit`. Check with a looser word before calling a quest too hard.

## The player's extras (`--can`, `tools/sim/player.mjs`)
Default `player` in `campaign`, `none` in `fights` / `runs` (the Fit formula was fitted there without them: keep it so when refitting).
`--can=none|player|all|trinkets,items,curios,tactics,moves,quirks`; `player` = all but `quirks` (a cure benches a marching hero for a week and costs more than it gives).
What each part is worth is in `docs/BALANCE-DATA.md`. Campaign tables made before 2026-12-22 used the weak bot (`--can=none --works=none --oilAt=0 --oilCamp=75` comes closest).

## `npm run sim -- report`
Measures the whole game (four player policies, `--seeds=40` campaigns of `--weeks=80` each, half as many for the last two; ~4 min on 4 cores, worker threads) and rewrites the tables
between the `sim:report` markers of **`docs/BALANCE-DATA.md`**; everything else in that file is written by hand. Run it only in the cases listed there under "Kdy přeměřit" (once, at the end of a block of changes) and read the
`git diff`. `--out=file.md` writes elsewhere, `--set=...` measures a variant. The policies are `PLAYERS` in `tools/sim/report.mjs`.

## What is not modelled
- The choice of skills from Level 3 (`Hero.third` and `Hero.pick` stay on the default), the Archive (never built, it gives nothing), dismissing heroes, the Stagecoach shuffle, repeats of cleared quests, oil poured in a fight.
- The bot's judgement: it does not plan a round ahead or set up combinations; on the road it plans only to the next camp and only over what the lantern has shown. It turns
  home and flees by fixed thresholds. Expect a human to do better; use the tools to compare settings, not to predict a player.
- Stepping back into place: in mixed-up ranks (an ambush below Bright) the bot steps only when no skill works from where a hero stands. A bot that also stepped when it paid fled a little less (2027-01-01).
- The campaign is ONE policy: a different build order or spending rule can change the curve a lot (try `--build`, `--ups`, `--broker`,
  `--reserve`, `--fit`, `--from`).

## Reading the output
- Every number belongs to its header (bot, seed, policy, overrides). With `--n` around 50 a win rate moves a few points between seeds:
  differences under ~10 points between rows are noise; use `--seed=2` to check a conclusion before acting on it.
- `fights` is a single fight from a fresh party; `runs` shows what fights cost in a row; `campaign` shows what that does to the economy.
  A balance change should be checked in that order.
