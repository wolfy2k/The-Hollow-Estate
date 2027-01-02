# The Mountain Road: the owner's decisions and why

**The rules themselves are in `docs/RULES.md`** (12 light, 14 setting out, 15 the road, 16 people and the wager, 17 finds and rest, 23 coming home). This file says what was decided, why, how it is shown, and what must stay so. Read it before changing `expedition-exterior.js`, `expedition-paths.js`,
`expedition-camp.js`, `expedition-people.js`, `expedition-wager.js` or the `exterior` numbers. Numbers here are decisions, measurements or history.

## The road
- The road is the core level and the only one of a new game. Forward only. Progress is counted in **camps**; `G.path.best` is the player's score and never drops.
- **The stretch** (owner 2026-12-25) replaced boards rolled one crossroads at a time: the whole way to the next camp is laid out at once and always ends there. A long calm way, a short way with foes.
- **Few fights, and hard ones** (owner 2027-01-01, "fix the disease"): half of all fights were easy, because there were too many of them and most boards were Weak. The short way now has one group, seldom Weak, instead of two Weak ones;
  places hold fewer and sturdier foes and a won fight teaches more. Easy fights went from a half to a third, and a trip is as likely to succeed as before. A turning of the short way now lies behind the foes, so a stash there is earned.
  **The length of a way is its price**: every crossroads burns about the same light, and no way costs more than another. Do not add a separate price for a stop.
- **Four layouts instead of one** (owner 2027-01-01). Cause: every stretch was the same map with its details shuffled, and its first signpost asked "foes or no foes?" in 82 % of 3,000 stretches. Now the party chooses late, or among three ways, or which foes.
  **Changed for it:** "one way never has foes" no longer holds in the layout **both** (rare, and not near the village: walking round every fight costs such a player almost a camp a trip if it comes always), and a signpost may show two fights, never two of the same size.
  Turned down: **the Narrows**, two ways that meet half-way and part again: with normal foes a trip from Camp 5 fell from 3.3 camps to 1.7, with Weak ones it was a row of easy fights again. Softer foes in the new layouts changed nothing: what they cost is the longer walk.
- **Neither way may become the only answer.** Measured 2026-12-25 with a strong player: always calm = 4.2 camps, 2,050 g a week, 5 % of trips cut short, wagers lost; always short = 3.2, 3,060 g, 51 %; mixed = 3.6, 3,330 g, 35 %, and it wins most often. After changing a number of the stretch check both (`--boards=dodge`, `--boards=fight`).
- One ambush a stretch at most (the hurdy-gurdy man can lure one), so that a stretch cannot always be walked without a fight. It was no promise of a board, so after fleeing from it another may come; foes on a signpost keep their crossroads.
- **The camp number sets everything** and a run has an end (owner 2026-12-23): why, `docs/DESIGN-ECONOMY.md` 8.
- **Fleeing has a real price** (owner 2026-12-20; it was too cheap).
- **No free rerolls**: an idle trip passes no week, and the crossroads you left from is kept until it is walked.
- The start offered first is the best camp; where that is Hard or Brutal the picker says so clearly and offers a better start one tap away (owner 2026-12-26: the default stays).
- **The recommended start is far inside Comfortable** (`locations.fit.advised`, 2027-01-01). It used to be the furthest Fair camp: bots that followed it lost 33 to 46 % of their fights and beat Krakonoš in 2 of 48 campaigns; those who start at .6 in 45 of 48 when they play well, in 28 of 48 when careless. The word Fair is right for one fight, not for a trip.
- XP comes mostly from fights (owner 2026-12-21; it was 3 for each trip).
- Rest on the way is small on purpose; quiet tracks and the camp fire were halved (owner 2026-12-26), because a short trip rested a strained hero better than the Abbey. A Quiet Track is as long as any other way since 2026-12-25.
- **The camp fire heals nearly all missing HP** (`exterior.restHeal`), the other half of sturdier foes (`docs/DESIGN-FOES.md`). The owner chose this over healing after every won fight.

## Light is knowledge (owner 2026-12-22)
- Light no longer changes damage, accuracy, crits or loot: it shows. Food only at camps, oil anywhere.
- The camp fire adds a little light and brings a nearly dead lantern only to Dim: to stay Bright takes oil. The lantern is never dead for good even without oil.
- Every crossroads below Bright costs stress, so the lantern is managed the whole way; random stress was cut to match.
- Crossroads walked below Bright (measured 2026-12-25, oil poured under 50): 54 % for who always walks calm, 28 % mixed, 15 % the short way.
- **A breaking point outside fights** counts as in a fight; the roll comes on arrival, before any rest.
- The map draws the stretch as the winter country of the map village (`js/expedition-map-land.js`, owner 2026-12-25): light uncovers snow, road and camps, footprints are a turning, the party is its lantern. What nobody has seen is plain dark forest and is not even painted. The next camp is always a faint mark.

## What the dark brings (owner 2027-01-01)
- The calm way was too predictable: finds, ambushes, slides and the new traps now come the more often the darker the lantern, so the light is worth its oil. Light still changes no blow.
- **Bright is a little calmer than before, the dark busier.** Danger grows faster than finds, so the dark reads as a threat; more finds alone did not make walking in the dark pay (simulated, also at four times as many).
- An ambush is rolled on the walk. Before, it was planned at one stop of the stretch and half of them were missed because the party took the other way.
- **An ambush below Bright finds the ranks mixed up** (owner 2027-01-01, `exterior.ambushMix`). Cause: an ambush was a normal fight without a signpost, and being surprised cost nothing. It fits "light is knowledge", and it is a thing to solve; sturdier foes were as hard but nothing new to do, foes acting first changed nothing.
  Not oftener as well: with 1.5 x the chance in the dark 22 % of calm trips climbed five camps instead of 33 %. The same swap every time (first and last) was tried too: it always hit the same parties.
- **After every fight the party is back in marching order** (owner 2027-01-01; before, the order a fight ended in stayed for the whole trip). Else one ambush would leave them mixed up to the end, with no way to put it right.
- **A trap only wounds.** With stress as well it was a second slide dug by hand, and stress is what ends most calm trips: with slides and stress from traps a quarter of them climbed five camps, now about as many as before (numbers: `docs/BALANCE-DATA.md`).
- **The same rule in places** (owner 2027-01-01): the darker, the more traps and blocked ways, and one trap for the whole game, which hurts every hero. The numbers differ on purpose: a quest is about 6 walks, a trip about 32, so a place burns more light a walk and is busier in good light too, or it would stand empty.
- The Light panel says it in one number for each band ("27% chance of a find, an ambush, a snow slide or a trap"): the player decides about the oil there. Four separate chances were too much (owner).
- **The Light panel compares now with next, in whole sentences** (owner 2027-01-01). A list of all five levels read like a rulebook, and a table had to shorten them to codes nobody understood ("Next, kind only"); pictures of signposts were turned down for text. Light alerts stay in this panel, not in Settings.

## How it is told
- **Reward is the number, difficulty is in the camp's number.** One picture everywhere, the ladder (`ladderHTML`: the run's camps with their pay, ✓ reached, the next one glowing, +1 ◆ beyond the best): Road Gate, road map, Ride home?. Foe strength is never a multiplier or a number; the Fit word stands only where the player chooses by it.
- The camp nudges the player to stay and risk: "Ride home?" shows the ladder, then Press on +X beside Ride home Y; Stay at camp is the main button, at the last camp Ride home is. Leaving by a signpost never asks. With nothing carried Ride home says so.
- The camp's message (owner 2026-12-23) shows the pay as chips and says only what is not on screen: worn heroes, how far the next camp is, that the run ends here. New foes and regions are never announced (owner 2026-12-24).
- **Foes guard the signpost** (owner, 2027-01-01): they used to slide in from the right after the party had stopped at an empty signpost, which vanished as the fight began: two scenes, one after the other. Now they stand there and come into view with the land, and the signpost waits behind them, dimmed. It was chosen over a signpost that appears after the win (from where?) and foes who step out of the dark (every fight later).
- One signpost never says the same thing twice (two fights only of different size). **No tags or notes on boards**: "⚔ −1", "1 foe fewer" and "soldier included" all left the owner guessing.
- A curio's board shows what the road shows from afar (`EXT_SIGN_HINTS`; risky ones sound ominous); a stash or a lean-to says that it is a turning.
- One landmark at a time: a way stopped by a find or an ambush is walked in two parts, and what is left behind fades before the next thing enters the screen (`extPartFade`). Length on screen costs nothing.

## People (owner 2026-12-25: "I would do all of them")
- Three kinds of places ("kind of hidden", "also between enemies"): an empty stop of the calm way; the end of a turning, where board and map only say "Somebody"; one more stop on the short way, only where it stays the shorter one.
- **One offer: take it or walk on.** Speaking opens a low sheet, never a full window: the person stays in sight. The whole offer is the button (`uiOffer`: + gives, − costs and how much the party has); nothing scrolls on a phone; the answer shows at once; taps count after 250 ms (`tapHold`).
- **With some of them, who cannot pay gives something of themselves**, the worse deal, shown only when nothing else can be taken. The gambler takes only gold, so he stands only behind a camp reached on this trip.
- The charcoal burner fills the pack, not the lantern: the player picks when to burn it.
- **The soldier makes the next signpost fight one step easier** (not "one foe fewer", which did not always show): foes keep their number and lose HP and damage alike, just so much that the Fit word drops one step. Settled when the fight starts (`Room.eased`); an ambush does not use him up. Rewards and XP stay.
- **The boards reckon with the people met**, like a new price beside the old one crossed out (`extSignFull` `was`). The messenger's pay joins the camp's; a wager decided by the fight joins its gold (`wagerPays`). Offers of oil, healing and calm show before → after (`fromTo`; owner 2026-12-26: what you own is not crossed out).
- The hurdy-gurdy man's ambush is not told when it is laid: the party cannot know. The smuggler's path is gold dots on the map and a board of its own name.
- Pictures `assets/p-*.webp`; found by the id. **A new person:** an entry in `PEOPLE` (`js/expedition-people.js`), numbers in `TUNE.people`, a line in `IDLE_POSE` (`js/scene-figures.js`), what the simulator does with them in `meetPerson` (`tools/sim/road.mjs`; it stops without), the count and a check in `dev/dev-people.js`, a row in RULES 16, the name in `docs/FEATURES.md`; the painting: `docs/ART-PROMPTS.md`.

## The wager (owner 2026-12-24, moved 2026-12-25 from the camp fire to the gambler)
**Every wager is about a fight**: the owner saw that "arrive whole" and "burn no oil" could be won by walking round the foes. No stake comes back by riding home. At the last fork after which one of the ways meets no more foes the game says "The wager needs a fight" (`wagerWarn`).
The top bar's small line shows it, red when it is about to be lost; the Pack repeats the rules. From Camp 5 on about two full trips of three have the gambler somewhere, near the village fewer (300 maps laid, 2026-12-31); whether the party goes his way is its choice.

## What was tried (simulated campaigns, 2026-12-25)
Before, crossroads were rolled one at a time: avoiding fights was the best way to play, 26 % of crossroads were empty, stashes were one tap without risk and light was never a question.
- **A map alone does not make fights worth it**; a sure prize on ⚔⚔⚔ does. With few fights and no price for the calm way, dodging wins again: hence the longer way and a thirstier lantern (tested: 1.5 times the old rate is hardly felt, twice was the prototype's, three times leaves a fifth of the calm way in Pitch Black; built was about 1.6 times, `exterior.torchStep`).
- **The short way needs milder foes** than the old road had, or the weak player falls behind. True while it had two fights; with one it does not (2027-01-01).
- **A stash at every turning is no choice** (taken 99 % of the time): hence the lean-to at some. One heirloom in a stash slowed everybody down: hence two.
- The new road is a little slower for a careless player, who is not stuck: over 90 weeks as many beat Krakonoš as before.
- **Turned down:** a price in light for a stop; boards the party cannot read yet drawn on the map; the map as old ink on dark paper.
- **Thought of, not built:** a shadow that follows the party in the dark, a guard before the camp, digging deeper in a stash for more risk, a cross for the dead, a frozen ford, a figure in the dark that may be a foe.

## Code that keeps old saves alive
- Room type `'milestone'` is the camp. Saves older than rolled distances use `exterior.campInterval`; a run saved on the older road goes on from its next crossroads on the new one (`expandCrossroadsOn`); a kept signpost without `map.laid` is rolled anew.
- Try camps 1, 5, 10, 20: `?fixture=exterior&start=N`.

## Status
Everything up to Krakonoš is built; the work now is polish (graphics, UX, balance). The one big thing missing is the final level at the end of the road: `TODO.md`. Balance was tuned on the simulator (`docs/BALANCE-DATA.md`) and is not yet confirmed by people playing.
Size budgets are a ratchet (`tools/size-baseline.json`): they may shrink but never grow (`node tools/check.mjs --sizes`; after wrapping some run `node tools/check.mjs --update-baseline`).
