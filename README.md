# The Hollow Estate

A gothic horror party RPG in the spirit of Darkest Dungeon. You are the reeve of a ruined
village beneath the mountain: roster management, expeditions into a frozen
estate and out along the endless **Mountain Road** (forward-only crossroads,
signposts, roadside finds and ambushes, numbered Camps, and Signal Flares),
places discovered on the road (the Hollow Estate, the Drowned Mine, the Summit, and three small prisons between them)
with quests posted over time, a village you build house by house on a map, with worksites, visitors and an Archive where past
fights can be watched again, rank-based turn combat with up to four skills per hero, stress, afflictions and permadeath.

**Vanilla HTML/CSS/JavaScript.** No framework, no bundler, no npm dependencies,
no build step and no external requests: the fonts (Cinzel + Crimson Pro, SIL Open Font
License) are bundled in `assets/fonts/`, so the game looks the same offline. Art is in `assets/`
as `.webp` files (the rooms of every place are drawn in code), and sound is procedural
WebAudio, so there are no audio files.

## Run it

Open `index.html` in a browser, or serve the folder (any static host works,
keep the relative paths):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Controls

- Mouse / touch for everything. Pinch (or `Ctrl` + wheel) enlarges the scene or the village map.
- `F` fullscreen · `M` expedition map · `L` lantern (light) panel · `I` what you carry · `Esc` close / cancel.
- Combat: `1`–`4` select a skill, `←`/`→` cycle targets, `Space`/`Enter` confirm.
- Exploring: `↑`/`↓` highlight a door or signpost board and `Enter` goes there;
  `←`/`→` take the first / last branch of the road, or in a building go back / on (unexplored doors first); `Space`/`Enter` or a click on the
  canvas interacts with curios and roadside finds.
- In a fight, a tap or click on any figure (no skill chosen) shows what it can do.
- On the page of a hero, a recruit or the Archive: `←`/`→` previous / next.
- Building in the village: `Enter` takes a house in hand and sets it down, the arrows move it, `Esc` goes back a step.
- Watching a recorded fight: `Space` pause, `←`/`→` round before / after, `Esc` leave.
- Tap/click during a walk or animation to hurry it along (a walking party breaks into a run).
  Settings: Always run does it on every walk, Quick fights plays fights twice as fast.
- Accessibility: Settings has Text size (scales every screen, including canvas
  nameplates) and Reduced motion; screen readers get the narration, combat log
  and a description of the scene.

## Saves

Progress auto-saves to `localStorage` in the browser profile:

| Key | Contents |
| --- | --- |
| `hollow-estate-campaign` | the campaign JSON (roster, resources, week, expedition snapshot) |
| `hollow-estate-campaign-backup` | previous save, kept as a corruption fallback |
| `hollow-estate-settings` | settings (reduced motion, always run, quick combat, text size, tutorial, …) |

Recorded fights and routes (for the Archive) are kept apart, in the browser's IndexedDB `hollow-estate-records`; without them
the game plays on, only the replays are missing.

Saves are per-origin: a save made on `http://localhost:8000` is not visible
from `file://` or another port/host. To move one, copy the JSON value of the
key between origins via the devtools console (`localStorage.getItem(...)` / `setItem(...)`); the recorded fights do not move with it.

## For developers

- **How the code is organised**: `index.html` loads classic scripts (not ES modules, so
  `file://` keeps working) that share one global scope, in dependency order. State is
  `G` (campaign = the save), `EXP` (current expedition), `UI` (screen state). Every
  control carries `data-act` and is dispatched from `js/core.js`. File index:
  `docs/CODEMAP.md`; subsystem rules: `docs/SUBSYSTEMS.md`.
- **Balance** lives in `js/data-tuning.js`, `js/data-classes.js`, `js/data-enemies.js`
  and `js/data-missions.js`; what it adds up to is measured in `docs/BALANCE-DATA.md`.
- **Checks** (Node 22+, dev only; the game itself needs nothing): `npm run check`
  (type check + wiring), `npm run verify` (check plus the smoke suites for what changed).
- **Dev URL flags**: `?dev=1` (2× speed, silent; `&speed=N`, `&sound=1`), `?seed=N`,
  `?fixture=combat|hub|embark|explore|exterior|curio|stash|rescue|summary|village`, `?smoke=1`.
  Details: `docs/DEV-HARNESS.md`.
- **How the game works**, all rules in one place: `docs/RULES.md`; lists of foes, quests, prices, trinkets: `docs/RULES-TABLES.md`.
- **Everything the game has**, one line each: `docs/FEATURES.md`.
- **AI maintainers**: start with `CLAUDE.md`.
