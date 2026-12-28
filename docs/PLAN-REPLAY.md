# Plan: recorded fights and the expedition's route, replayed in the Archive

Status: **built** (2026-12-28). Agreed by the owner: every fight and the route are recorded; a
fight is replayed on the real stage from the week's page in the Archive (included in the page's price). How the code works:
`docs/SUBSYSTEMS.md`, "Recorded fights"; the proof: `npm run sim -- replays` and the smoke suite `replay`.

## Measured before planning
150 fights a row in the simulator (`playFight`, smart bot), the size of a draft record as JSON with its start state:

| Fight | Rounds (median / 95 %) | Skills used | Size | Length at normal speed, without the event pauses |
|---|---|---|---|---|
| road, camp 3 | 4 / 5 | 21 | 4-5 kB | 1.0-1.5 min |
| road, camp 12 | 6 / 8 | 35 | 5-6 kB | 1.5-2 min |
| road, camp 25 | 12 / 19 | 66 | 8-10 kB | 3-4 min |
| the Steward | 8 / 10 | 45 | 6-7 kB | 2-2.7 min |

- With a check state per round count on 5-20 kB. 500 fights are then under 10 MB.
- IndexedDB in Chromium on `file://`: works, .25 ms per 8 kB write. WebKit (the engine of Safari, WebKitGTK 2.52 on Linux): works. Firefox is not tested.
- Tried in Chromium: from the village, `G` and `EXP` swapped for copies with a one-room map, `save` switched off, a road fight and the Steward's
  opened on the real stage and left after 5 s. No page errors, `G` and localStorage identical afterwards. The fight had tried to save 5-6 times
  and showed a tutorial tip, so both need the switch below.

## What is recorded
**Outcomes, not dice.** Recording the random numbers would be smaller, but after any balance change the old fight would end differently.
- **Start:** place (mission, mode, the one room, depth, camp, `campSeed`, `lookSeed`, storm), light, belt, each hero's
  copy (class, name, level, gear, trinkets, quirks, mood, HP, stress), each foe (key, HP, max HP, size, tint).
- **What was done**, one entry each: skill + targets, move, pass, item, failed or successful flight, refused turn, foe out of place, shadow cast.
- **What came of it**, under its entry, with the final number: hit / miss, crit, damage, heal, stress, bleed / blight / stun landed or resisted,
  Death's Door held or not, breaking point (which mood), strike back, burst, thrown order, turn order of the round.
- **Check state** at the start of every round (the shape of `snapshotCombat`), used to correct drift and to jump.
- Names, moods and causes as keys; a hero's name as text. No sentence is stored: they are made again, in the language of the day.

**One seam.** `fate(kind,unit,fn)`: in play it runs `fn` and writes the result down, in replay it returns what is written. About 20 places
in `combat-flow / effects / rules / foes / actions / combat / expedition-summit` that today call `Math.random`, `R`, `RI` or `pick`. So the
same code draws the fight both times, and no second "player" has to be kept in step with it. The order of draws must not change: the same
`npm run sim` command prints the same table before and after.

**The route:** one entry per stop: room, kind, depth, light, each hero's HP and stress, what was met, the choice, what was gained or lost, the
fights there. Plus the shape of the map walked. A few kB per expedition.

## Questions that will come up, answered
| Question | Answer |
|---|---|
| A skill, foe or class changes later | The recorded numbers are shown. Drift is corrected at the next round. |
| It is removed or renamed | A missing skill plays as a plain blow. A missing foe or class: no replay, the page says so and keeps the written account. |
| The format changes | Every record has `v`; an older one is converted or declined, never guessed. |
| Reload in the middle of a fight | The game resumes at the start of that turn (`resumeCombat`); the record is cut back to the same turn and goes on. |
| Flight, then a return to the same foes | Two records; the second starts with the wounds the foes kept. |
| A record is missing or broken | "Watch the fight" is not offered. The campaign never waits for a record and never fails because of one. |
| No IndexedDB (private window, blocked, full) | Nothing is recorded and the game plays as today; the Archive says so in one line. |
| The browser clears its data | Save and records go together, as today. (`navigator.storage.persist()` is left out: Firefox would ask the player for a permission.) |
| New campaign | The old records are deleted. Every campaign gets an id (`G.cid`), so records never mix. |
| An older save comes back (the backup) | The key is campaign + week + fight number: playing the week again overwrites it. |
| Two tabs with the same game | As with the save: the last one writes. |
| Can a replay hurt the campaign? | It runs on copies of `G` and `EXP`. `save`, graveyard, book, tips, loot and XP are off through one switch, `replaying()`. |
| Leaving in the middle of an animation | Every wait of the fight (`gsleep`, `tween`, `msgHold`) belongs to the replay; once it is closed they never finish, so nothing late runs. |
| The end | Its own end card (won / fled / lost, rounds, who fell) instead of `combatVictory` / `combatWipe`. |
| Closing the browser during a replay | The next start opens the village; the save never knew. |
| Dead or dismissed heroes | They are in the record, as they were that day. |
| Foes veiled by poor light | As it was then: the light is part of the record. |
| Does the place look the same? | Same land, room and light; doors and signposts leading on may differ, only the one room is kept. |
| Sound | Battle music and effects as in a fight; on return the village's. |
| The first replay after opening the Archive | Pictures are made ready first; a short "the archivist finds the page", never a jerky start. |
| Simulator, `?seed`, smoke | The recorder is off without IndexedDB (simulator) and in dev sessions unless a test asks for it. |
| Speed is not a player control (`core.js`) | Stays so in play. The replay is the one exception, and it resets on leaving. |

## What the player sees
- **Week page:** "Fights". On top the ones worth it: bosses, a hero's death, the closest win. The rest folded under "All fights (6)".
  A row: foes, rounds, how it ended, who fell, `Watch`. An unread page only tells how many fights there were.
- **Stage:** the dock with skills is replaced by one bar: round before · pause · round after · speed ×1 ×2 ×4 · close. Above it "Week 12 · Round 3 of 8".
  The used skill is named as for foes today. A tap on a figure still tells its state.
- **Keys:** Space, ←/→, Esc. On a phone the bar is one row of the size of today's dock buttons. Reduced motion as set in the game.
- Closing returns to the same page of the Archive.

## Steps
1. **Seam:** `fate` in place, nothing recorded. Proof: simulator tables identical, all combat suites pass.
2. **Recorder:** `js/record.js` (rules, no drawing) + `js/record-store.js` (IndexedDB). Fights and route. Short list of fights in `G.book` (about 80 B each).
3. **Replay:** `js/replay.js` (copies, switch, playing, jumping) and its bar.
4. **Week page:** the list and the button; texts; `docs/SUBSYSTEMS.md`, `types.d.ts`, `RULES` in `tools/verify.mjs`.
5. **Release 1-4 together.** Recording alone would come sooner, but a mistake in the format only shows once something plays it.
6. Built: the expedition map on the week page (`js/village-archive-way.js`).
7. Built, the owner's idea: the fight plays small on the page itself, without the place around it (`js/replay-mini.js`); the whole screen is behind Enlarge.

## Tests that decide it is done
- Many random fights, each class, foe and boss: recorded, replayed, and the state after **every round** equals the record.
- The same with changed balance numbers and with a removed skill: the end is still the recorded one.
- `G` and localStorage identical before and after a replay: left at once, mid-blow, mid-death, at the end; ten replays in a row.
- A fight reloaded in the middle, and a flight with a return, play as they went.
- IndexedDB refused, full, or closed halfway: the campaign plays on.
- Suite `perf`: recording adds no visible jerk; a phone-size and a desktop picture of the bar and the week page.

## The largest risks
1. A place that draws by chance and is missed by the seam: caught by the state check per round (test 1).
2. A side effect that gets round the switch: caught by the identical-save test.
3. Jumping backwards is a rebuild from the check state of that round, so it lands at the start of a round, not on a single blow.

## Owner's decisions (2026-12-28)
1. **New campaign:** the old campaign's records are deleted with it.
2. **A replay starts at ×2** and can be switched at any time.
