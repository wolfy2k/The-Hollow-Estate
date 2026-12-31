# Foes: the owner's decisions, how they look, how to add one
**The rules themselves are in `docs/RULES.md`** (21 foes, big attacks, bosses; 15 who lives where on the road; 20 fights), every foe with its numbers in `docs/RULES-TABLES.md`. Decided 2026-12-24; how it was reached and measured: `docs/PLAN-FUN.md`.
Code `js/combat-foes.js`, numbers `TUNE.omen`, look `js/scene-omens.js`, checks `dev/dev-foes.js`.

## Decisions and why
- **Only big attacks are announced, by a shadow.** Ordinary ones are not. The small intent labels stay only in bosses' rooms and on the White Alpha (`plainIntent`), which the plan left as they were.
- **A shadow costs the foe a turn**, and at least one hero acts before the blow: there is always something to do about it.
- **A spoiled attack leaves the foe open.** Killing it, stepping aside or a plain stun opens nothing: the answer is to be a choice. Moving skills open too (2026-12-28): that is what they are for.
- **A guard does not catch a heavy blow**, so no text may promise it. The card of a hero says what does help against the blow that is coming.
- **Nothing announces a kind, a region or a new foe** (the camp's "New foes: ..." is gone). First-time tips: only the first shadow, the first open foe, the first wager.
- **Foes do not help each other** (too complex).
- **Sturdier foes and the camp fire are one change in two halves**: foes last longer the further the camp, the fire gives nearly all missing HP back. The Fit word does not count it: `docs/DESIGN-LOCATIONS.md`, "The Fit word".
- **A tap on a figure** opens its card (`unitInfo`, css `.who`): as tall as its words, the news first (what strikes next round, "open"), then states, habit and numbers. Never cut a line there.

## Look (owner: subtle, no neon, nothing that slides)
- The light sinks a little for about a second (a third of the old dimming: the owner did not like the whole screen going dark for three) while the shadow comes
  out of the dark; it does not move, only breathes. Broken: the lantern swells once and the shadow washes out.
- Half-transparent, soft, the wall shows through; only the lantern's quiet light behind it. Shapes are the foes' own outlines, no glued poses.
- Out of doors (the road, the Summit) there is no wall, so a bank of moonlit mist stands there for the shadow to fall on (`omenMist`), and its feet dissolve in it (`omenFeet`). All light is the moon's:
  warm lantern light looked like a brown stain on the blue night.
- Upright phones: a heavy blow's shadow rises beside and over the foe that will strike, on the side where nobody stands (`omenOverFoe`; thrown over the ground between
  the two lines it was a torn smudge in the sky); the others show head and
  shoulders over the row of plates, kept on the screen, in moonlight.
- The one who is meant: a dull red edge and a small sign on the plate (hammer, claws, eye, hook), one red for all.

## How an attack moves
Never guessed from its name: a skill with a `look` (`js/data-enemies.js`) stays where the foe stands and something flies (`FXSHOT`, `js/scene-fx-shots.js`;
its sound `SHOT_SND`): wave = a cry or bell, orb = a stare or a spell, ice, flask, stone, net, thread, glob = spit, stew, mud, cloud = spores, firedamp, incense.
Without a `look` the foe goes up to whom it strikes. What is meant for several flies at all of them together (`flyVolley`).

## A new foe
`FOE_KINDS` (+ `WIND_ALL`; the Hollow Servant, the bosses and the White Alpha have no kind), `python dev/make_shades.py <key>`, its line in `SHADES` (`js/scene-omens.js`). `npm run smoke -- foes` says what is missing.
To look at one: `?fixture=combat&mission=adit&enemies=hulk,leech&omen=0` (`omen=F,H`: foe F, for hero H; `open=F`: foe F stands open).
