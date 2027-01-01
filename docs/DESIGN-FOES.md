# Foes: the owner's decisions, how they look, how to add one
**The rules themselves are in `docs/RULES.md`** (21 foes, big attacks, bosses; 15 who lives where on the road; 20 fights), every foe with its numbers in `docs/RULES-TABLES.md`. Decided 2026-12-24.
Code `js/combat-foes.js`, numbers `TUNE.omen`, look `js/scene-omens.js`, checks `dev/dev-foes.js`.

## Decisions and why
- **Only big attacks are announced, by a shadow.** Ordinary ones are not. The small intent labels stay only in the rooms of bosses and captors and on the White Alpha (`plainIntent`), which the plan left as they were.
- **A shadow costs the foe a turn**, and at least one hero acts before the blow: there is always something to do about it.
- **A spoiled attack leaves the foe open** (stunned under its shadow, or its blow caught by a guard or a taunt). Killing it, stepping aside, or stunning a foe without a shadow opens nothing: the answer is to be a choice. Moving skills open too (2026-12-28): that is what they are for.
- **A guard does not catch a heavy blow**, so no text may promise it. The card of a hero says what does help against the blow that is coming.
- **Nothing announces a kind, a region or a new foe** (the camp's "New foes: ..." is gone). First-time tips: only the first shadow and the first open foe (a wager says its terms each time).
- **Foes do not help each other** (too complex).
- **Sturdier foes and the camp fire are one change in two halves**: foes last longer the further the camp, the fire gives nearly all missing HP back. The Fit word does not count it: `docs/DESIGN-LOCATIONS.md`, "The Fit word".
- **A tap on a figure** opens its card (`unitInfo`, css `.who`): as tall as its words, the news first (what strikes next round, "open"), then states, habit and numbers. Never cut a line there.

## What was tried (simulated campaigns, 2026-12-24)
The start: 74-83 % of fights cost under a tenth of the party's HP, deeper camps only had bigger numbers, and the strong Knight pressed one skill on 76 % of his turns.
- **Harder numbers alone do not help.** Tougher and more foes, fewer crossroads, more loot: still half of the fights trivial, and more of them lost. Sturdiness makes a fight harder, the kinds of big attacks make it worth thinking about.
- **Turned down:** foes with roles that shield, heal and call each other (too complex); healing after every won fight (easy fights were rarer still, but the owner prefers the camp fire); +25 % damage for switching skills (more easy fights);
  a Fit word that counts the sturdiness (players start too low); shadows less often; more camp pay for the weak player.
- **Built softer than the prototype:** its foes held the careless player back, which 30 campaigns hid and 60 showed. Groups of 8-10 campaigns swing by half: do not trust them.
- Answering a shadow pays: who reads them loses 27 % HP a fight and 4-5 heroes in 100 fights, who ignores them 31 % and 8-9.

## Superiors (owner, 2026-12-30; the rules: RULES 21)
- **Why:** fights were as easy near Krakonoš as at the start (about six in ten). The owner turned down new tricks: use what the foes already have, only stronger, and more of it with the road.
- It is seen, not announced: bigger (`superior.size`), its own picture or darker (`mode.w` in the press's shader), its own name in amber on the plate, a line on its card.
- Beating one pays with HP and calm, because without that careless players got stuck. Measured, and what else was tried: `docs/BALANCE-DATA.md`.
- The six frighteners (Widow, Bludička, Mora, Dancer, Permoník, Spinner) got 15 % more HP and damage the same day: they fill the graves and the pass and were the easiest foes of all.
- All 24 have a picture and a shade of their own (`SUP_ART`, `foePic`): they stand in their own colours. Eight are the owner's paintings (2026-12-31), sixteen were painted with Gemini on 2027-01-01. A new one without a picture is its kind's figure, bigger and darker. More: `docs/ART-PROMPTS.md`.

## Look (owner: subtle, no neon, nothing that slides)
- The light sinks a little for about a second (a third of the old dimming: the owner did not like the whole screen going dark for three) while the shadow comes
  out of the dark; it does not move, only breathes (the dragging arm slowly closes its fingers, a hunting beast blinks). Broken: the lantern swells once and the shadow washes out.
- Half-transparent, soft, the wall shows through; only the lantern's quiet light behind it. Shapes are the foes' own outlines, no glued poses; for a drag one long arm on the floor, the same for all.
- Out of doors (the road, the Summit) there is no wall, so a bank of moonlit mist stands there for the shadow to fall on (`omenMist`), and its feet dissolve in it (`omenFeet`). All light is the moon's:
  warm lantern light looked like a brown stain on the blue night.
- Upright phones: a heavy blow's shadow rises beside and over the foe that will strike, on the side where nobody stands (`omenOverFoe`; thrown over the ground between
  the two lines it was a torn smudge in the sky); who hunts or frightens shows head and
  shoulders over the row of plates, kept on the screen, in moonlight.
- The one who is meant: a dull red edge and a small sign on the plate (hammer, claws, eye, hook), one red for all.

## How an attack moves
Never guessed from its name: a skill with a `look` (`js/data-enemies.js`) stays where the foe stands and something flies (`FXSHOT`, `js/scene-fx-shots.js`;
its sound `SHOT_SND`): wave = a cry or bell, orb = a stare or a spell, ice, flask, stone, net, thread, glob = spit, stew, mud, cloud = spores, firedamp, incense.
Without a `look` the foe goes up to whom it strikes. What is meant for several flies at all of them together (`flyVolley`).

## A new foe
Its name as a superior in `SUPERIORS` (unless it is `big`), `FOE_KINDS` (+ `WIND_ALL`; the Hollow Servant, the bosses and the White Alpha have no kind), `python dev/make_shades.py <key>`, its line in `SHADES` (`js/scene-omens.js`), its head in `FOE_FACE` (`js/data-enemies.js`, the small portraits). `npm run smoke -- foes` says what is missing.
To look at one: `?fixture=combat&mission=adit&enemies=hulk,leech&omen=0` (`omen=F,H`: foe F, for hero H; `open=F`: foe F stands open; `sup=F`: foe F is a superior).
