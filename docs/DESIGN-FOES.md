# Foes: how they think, where they live, and big attacks announced by a shadow
Owner's decisions 2026-12-24; how they were reached and measured: `docs/PLAN-FUN.md`. Rules `js/combat-foes.js`, numbers `TUNE.omen`, look `js/scene-omens.js`, checks `dev/dev-foes.js`.

## Rules
- **Four kinds** (`FOE_KINDS`, `js/data-enemies.js`): *winds up* (a heavy blow at the front two ranks, or at everyone: `WIND_ALL`), *hunts* (the worst wounded hero in any rank),
  *frightens* (the most stressed hero: much stress), *drags* (throws a hero to the other end of the line). The Hollow Servant, the bosses and the White Alpha have none.
- **A shadow costs a turn:** now and then (`chance`), when it has somebody to threaten, a foe casts its shadow instead of attacking. The blow comes on its next turn, in the next round, but never
  before at least one hero has acted (`omenFair`). One shadow at a time; the same foe never twice in a row. Never in a boss's room (a location's boss, the captors).
- **Answers:** stunning or killing the foe breaks the shadow. A guard or a taunt takes the blow; block, healing and calming soften it. A heavy blow hits whoever stands in the front two ranks when it
  falls, so stepping back helps.
- **A spoiled attack leaves the foe open** (`omenOpen`, `Unit.open`): stunned while its shadow stands, or its blow caught by a guard or a taunt, it wears a gold sign (a cracked shield) and the next hero's
  blow that lands on it is a sure critical. Killing the foe, stepping out of the way or a plain stun opens nothing.
  A foe that a hero drags or shoves to another rank stands open too (`fx.open`, `shoveUnit`, 2026-12-28): that is what the moving skills are for.
- **No hero at Death's Door is ever chosen** (chance hits may still find one).
- **Ordinary attacks are not announced.** The small intent labels stay only in bosses' rooms and on the White Alpha, which the plan left as they were (`plainIntent`).
- **A tap on a figure** opens its card (`unitInfo`, css `.who`): as tall as its words, the news first (what strikes next round, "open"), then states, habit and numbers. Never cut a line there.
  A hero's card also says what helps against the blow that is coming (step back or block, heal, calm, a guard): a guard does **not** catch a heavy blow, so no text may promise it.
- **First-time tips:** the first shadow, the first open foe, the first wager. Nothing else is announced (owner).
- **The light:** Bright and Dim show the shadow, whom it means and the sign; Flickering only that something stands behind the foe; Pitch Black gives no warning.
- **The kinds come in one after another** (`TUNE.omen.from`, camp level of the fight): winds up 1, hunts 3, drags 6, frightens 12. Nothing announces it; only the very first shadow gets one sentence.

## Ordinary turns (outside bosses' rooms; `foeChoice`, `foeAim`, `foeWeakBlow`)
- A foe does not use the same skill twice in a row, nor one that would do nothing new (bleed on the bleeding, stun on the stunned), while it has another.
- Whom a single blow falls on: six times in ten (`TUNE.combat.foeKindFocus`) a hunter goes for the worst wounded and a frightener for the most stressed; the others go for a marked or hurt hero
  four times in ten (`enemyFocusChance`); else anybody. A taunt always works, a guard always steps in, nobody aims at a hero at Death's Door on purpose.
- A foe whose skills do not work from where it stands deals a Weak Blow and shuffles towards its place; it never just stands there.
- Foes do not help each other (owner: too complex).

## Sturdier foes and the camp fire (one change in two halves)
- Ordinary foes last longer the further the camp: x1.35 HP on the road and x1.1 in locations from Camp 18 on, evenly less before (`TUNE.combat.sturdy`, `foeSturdy`). Set pieces (boss rooms) do not change.
  The Fit word does not count it: tried, and players then start so low that fights are easy again and nobody reaches Krakonoš.
- The camp fire gives back 90 % of the HP each hero is missing (`TUNE.exterior.restHeal`), on top of the usual few. The owner chose this over healing after every won fight. Rest rooms in locations heal as before.

## The regions of the Mountain Road (`TUNE.exterior.regions`)
From Camp 3 on about seven foes in ten (`regionShare`) come from the stretch's own pool, mostly of one kind: woods 3 (hunt), bog 6 (drag), quarries 9 (wind up), graves 12 (frighten), then the same four
again as wolf ridge 15, dead water 17, giants' steps 19, haunted pass 21, and the heights under Krakonoš 23 (hunters, frighteners and heavy blows together). Heavy groups (a Revenant or a knight) are more
frequent in the quarries and on the steps, rarer elsewhere (`heavy`). Nothing announces a region or a new foe: the camp's "New foes: ..." is gone (owner).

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
`FOE_KINDS` (+ `WIND_ALL`), `python dev/make_shades.py <key>`, its line in `SHADES` (`js/scene-omens.js`). `npm run smoke -- foes` says what is missing.
To look at one: `?fixture=combat&mission=adit&enemies=hulk,leech&omen=0` (`omen=F,H`: foe F, for hero H; `open=F`: foe F stands open).
