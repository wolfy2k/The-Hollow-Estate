# The Hollow Estate — Ještěd

A gothic horror party RPG in the spirit of Darkest Dungeon, set in a cursed
estate beneath Ještěd mountain: roster management, expeditions into a frozen
manor and out along the endless **Ještěd Road** (forward-only crossroads,
signposts, roadside finds and ambushes, numbered Camps, and Signal Flares),
places discovered on the road (the Frozen Manor) with quests posted over time,
rank-based turn combat with a four-skill kit per hero, stress, afflictions and permadeath.

**Vanilla HTML/CSS/JavaScript.** No TypeScript, no framework, no bundler,
no npm dependencies, no build step. The only external request is Google
Fonts (Cinzel + Crimson Pro); offline it falls back to serif fonts and
plays identically. All art is in `assets/` as separate `.webp` files —
there is no base64 anywhere in the code. Sound is procedural WebAudio,
so there are no audio files either.

## Run it

Either just open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Any static host works as-is (GitHub Pages, Netlify, a plain web server):
upload the whole folder, keep the relative paths.

## Layout

```
index.html          page shell; loads css/*.css and the js/ files in order
css/base.css, expedition.css, refinements.css   styles, loaded in that cascade order (image paths are ../assets/…)
js/core.js          helpers, dev-speed flag, delegated data-act input dispatch
js/data*.js         traits/items (data.js), classes, enemies, missions, narration, tuning (data-tuning.js)
js/audio.js         procedural WebAudio SFX + ambience drone
js/state.js         campaign state, fresh game, save/load, derived hero stats, skill kits
js/locations.js     discoverable locations and quests posted over time
js/ui*.js           snow, fullscreen, topbar, hero cards, modals, settings, help
js/hub*.js          title screen + village hub (roster, stagecoach, buildings, relief, upgrades)
js/embark.js        expedition preparation (objective, party, provisions)
js/scene-*.js       canvas layout, FX, DOM HUD, split interior/exterior parallax render passes and props, camp art
js/expedition*.js   map generation, room/road traversal (including endless Ještěd Road), curios, loot, extraction/retreat, summary
js/combat*.js       turn-based rank combat, actions, effects, status, stress, AI, turn flow
js/init.js          boot — must load last
assets/*.webp       backgrounds, hero/enemy sprites, village places, icon
```

The JS files are **classic scripts, not ES modules**: they share one global
scope and `index.html` loads them in dependency order. That is deliberate —
it keeps `file://` working with no server and no build. If you refactor
toward modules, expect to thread the shared state (`G`, `EXP`, `UI`) and
the data tables through imports/exports.

## How it works

- **Screens** (`UI.screen`): `title` → `hub` (village) → `embark` →
  `expedition`. Title/hub/embark are DOM rendered into `#app` via template
  strings; the expedition is a Canvas 2D scene (`js/scene-render.js`) with
  a DOM HUD around it.
- **Input**: every control carries `data-act` (+ `data-a1`/`data-a2`
  arguments) and one delegated click listener in `js/core.js` dispatches
  it against `ACTIONS` and functions registered via `registerFns(...)`. No
  inline event handlers.
- **State**: `G` is the campaign (roster, gold, week, buildings…), `EXP`
  is the running expedition, `UI` is transient screen state.
- **Combat**: rank-based (1 = front), speed-ordered initiative, skills
  defined per class in `js/data-classes.js` (`from`/`to` ranks, accuracy,
  crit, status effects) with shared tuning in `js/data-tuning.js`. Each
  hero takes four of their class's five skills into combat (chosen on the
  hero page in the Roster). Stress
  at 100 risks an affliction (or a virtue); HP 0 is Death's Door, not
  instant death — usually.

## Saves

Progress auto-saves to `localStorage` in the browser profile:

| Key | Contents |
| --- | --- |
| `hollow-estate-jested-v1` | the campaign JSON (roster, resources, week, expedition snapshot) |
| `hollow-estate-jested-v1-backup` | previous save, kept as a corruption fallback |
| `hollow-estate-settings` | settings (reduced motion, text size, tutorial, …) |

Saves are per-origin: a save made on `http://localhost:8000` is not visible
from `file://` or another port/host. To move a save, copy the JSON value of
the key between origins via the browser devtools console
(`localStorage.getItem(...)` / `setItem(...)`).

## Controls

- Mouse / touch for everything.
- `F` — fullscreen toggle · `M` — expedition map · `Esc` — close / cancel.
- In combat: `1`–`4` select a skill, `←`/`→` cycle targets,
  `Space`/`Enter` confirm.
- Exploring: `↑`/`↓` highlight any door or signpost board and `Enter` goes there;
  `←`/`→` walk to the first/last door or branch; `Space`/`Enter` or a click on the
  canvas interacts with curios and roadside finds.
- Accessibility: Settings has Text size (it scales every screen, including the
  canvas nameplates) and Reduced motion; screen readers get the narration,
  combat log and a description of the scene.
- Tap/click during a walk or animation to hurry it along.

## Dev / testing flags

Animation speed is a testing aid, not a player setting (players always run
at 1×):

- `index.html?dev=1` — 2× animation speed; `?dev=1&speed=N` for N×
  (clamped to 0.25–4).
- From the console: `HOLLOW_DEV.setSpeed(2)`, `HOLLOW_DEV.speed`.
- Nothing about speed is saved.

## Editing tips

- Balance lives in `js/data-tuning.js` (combat, stress, torch, expedition,
  timings) and `js/data-classes.js` / `js/data-enemies.js` /
  `js/data-missions.js` — most tweaks need no other file.
- New art: drop a `.webp` into `assets/` and reference it by relative
  path (`assets/…` from HTML/JS, `../assets/…` from `css/*.css`).
- After editing, run `npm run check` (Node 18+, dev only; the game itself
  needs nothing). It type-checks the JS through JSDoc/`tsc --noEmit` and
  verifies buttons, element ids and script wiring.
- Dev harness (only loads with these URL params): `?seed=N` deterministic
  randomness, `?fixture=combat|hub|embark|explore|exterior|summary` jumps straight
  to a state, `?smoke=1` runs the scripted smoke test (see `CLAUDE.md`).
- AI maintainers: start with `CLAUDE.md` and `docs/CODEMAP.md`.

## Playtest notes

See [the playtest and polish report](docs/PLAYTEST.md) for findings, implemented
improvements, verification and follow-up recommendations. The smoke suite has 38 cases;
run it in a disposable browser profile/origin because fixtures clear local storage.
