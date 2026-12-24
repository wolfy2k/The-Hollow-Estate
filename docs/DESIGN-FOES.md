# Foes: big attacks announced by a shadow
Owner's decisions 2026-12-24; how they were reached and measured: `docs/PLAN-FUN.md`. Rules `js/combat-foes.js`, numbers `TUNE.omen`, look `js/scene-omens.js`, checks `dev/dev-foes.js`.

## Rules
- **Four kinds** (`FOE_KINDS`, `js/data-enemies.js`): *winds up* (a heavy blow at the front two ranks, or at everyone: `WIND_ALL`), *hunts* (the worst wounded hero in any rank),
  *frightens* (the most stressed hero: much stress), *drags* (throws a hero to the other end of the line). The Hollow Servant, the bosses and the White Alpha have none.
- **A shadow costs a turn:** now and then (`chance`), when it has somebody to threaten, a foe casts its shadow instead of attacking. The blow comes on its next turn, in the next round, but never
  before at least one hero has acted (`omenFair`). One shadow at a time; the same foe never twice in a row. Never in a boss's room (a location's boss, the captors).
- **Answers:** stunning or killing the foe breaks the shadow. A guard or a taunt takes the blow; block, healing and calming soften it. A heavy blow hits whoever stands in the front two ranks when it
  falls, so stepping back helps.
- **No hero at Death's Door is ever chosen** (chance hits may still find one).
- **Ordinary attacks are not announced.** The small intent labels stay only in bosses' rooms, which the plan left as they were.
- **The light:** Bright and Dim show the shadow, whom it means and the sign; Flickering only that something stands behind the foe; Pitch Black gives no warning.
- **The kinds come in one after another** (`TUNE.omen.from`, camp level of the fight): winds up 1, hunts 3, drags 6, frightens 12. Nothing announces it; only the very first shadow gets one sentence.

## Look (owner: subtle, no neon, nothing that slides)
- The light sinks, and when it comes back the shadow stands there; it does not move, only breathes. Broken: the lantern swells once and the shadow washes out.
- Half-transparent, soft, the wall shows through; only the lantern's quiet light behind it. Shapes are the foes' own outlines, no glued poses.
- The one who is meant: a dull red edge and a small sign on the plate (hammer, claws, eye, hook), one red for all.

## A new foe
`FOE_KINDS` (+ `WIND_ALL`), `python dev/make_shades.py <key>`, its line in `SHADES` (`js/scene-omens.js`). `npm run smoke -- foes` says what is missing.
To look at one: `?fixture=combat&mission=adit&enemies=hulk,leech&omen=0` (`omen=F,H`: foe F, for hero H).
