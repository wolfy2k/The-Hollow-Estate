# The Hollow Estate — guide for AI maintainers

Gothic party RPG (Darkest-Dungeon style). Vanilla HTML/CSS/JS, **no build step, no runtime dependencies**, runs from `file://`.
Canvas 2D expedition scene + DOM HUD. Art in `assets/*.webp`, audio is procedural WebAudio.
Owner's rule: **polish the core, graphics and UX; do not add game systems or levels** unless asked.

## Token-cheap workflow (read this first)
1. **Do not read whole files unnecessarily.** Open `docs/CODEMAP.md` (~2k tokens: file index) first, then only the per-file list you need: `docs/codemap/<file>.md` (functions + line numbers).
2. Find a symbol: `npm run where -- <name>` (definition + callers); add `-b` to print a function's body too (one call, no extra Read).
3. Shared state shapes are typed in `dev/types.d.ts` (Scene, Expedition, RoadLeg, Game, UIState, Hero, Unit, Combat, Room). Read that instead of guessing fields.
4. Verify with **`npm run check`** (type check + wiring, house rules, codemap freshness, size ratchet) and **`npm run smoke`** (one line of output). Never hand-drive the browser for routine checks.
   **Styling-only changes** (CSS alignment, spacing, sizes, colours): do not run check or the smoke test; just double-check the
   specific view that changed (open its fixture, look at it). Keep check + smoke for JS, logic and layout-engine changes.
5. Do **not** spawn multi-agent workflows or review swarms for small changes; they cost 100k–800k tokens each. Edit directly.
6. The code map regenerates itself inside `npm run check` (no manual step). One commit per logical change.

## Commands
| Command | What it does |
|---|---|
| `npm run check` | `tsc --noEmit` (JSDoc types over all `js/` + `dev/`) then `tools/check.mjs` (dead `data-act`, missing `#id`s, duplicate globals, script wiring, CSS braces, size budgets). Must print `check: OK`. |
| `npm run css -- <selector>` | Every CSS rule for a class/id (`.torch-line`, `#loot-tray`) in cascade order with `file:start-end` and its `@media`. |
| `npm run codemap` | Regenerates `docs/CODEMAP.md` + `docs/codemap/*.md`. |
| `npm run where -- [-b] name` | Definition + callers of a symbol; `-b` also prints the function body. |
| `npm run smoke` | Headless Chrome/Edge, ~30 s, prints one line `SMOKE PASS 41/41` (or `SMOKE FAIL` + the failed steps; `-- --steps` lists all; `-- --show` opens a visible window, `--speed=N` slows it). Same as opening `index.html?dev=1&speed=4&seed=1&smoke=1`. Needs Node 22+. Scenario list and fixture URLs (`&fixture=combat|hub|embark|explore|exterior|summary`): `docs/DEV-HARNESS.md`. |

`npm` is only a script runner (no dependencies; `tsc` comes from `npx`). The game itself never needs Node.
`?dev=1` is silent (no AudioContext is created); add `&sound=1` to hear sound and music in a dev session.
Browser testing: Selenium Chrome on `file://` works. The in-app Browser pane caches scripts hard: add `?v=N` and `fetch(url,{cache:'reload'})`.

## Line endings
All text files are LF (`.gitattributes`, `.editorconfig`). Never write CRLF; `sed -i` and Edit keep LF as is.

## Layout
`index.html` loads, in this order: core, data*, audio, state, ui*, hub*, village* (map village, `docs/VILLAGE.md`), embark, scene*, expedition*, combat*, init (init boots the game and must be last). All are **classic scripts sharing one global scope**
(ES modules would break `file://`). `dev/dev-*.js` (core, fixtures, smoke, checks, compare) load only with `?seed=/?fixture=/?smoke=/?compare=` in the URL.
- File roles (what each `core/data/ui/hub/scene/expedition/combat` file does): `docs/SUBSYSTEMS.md`, or the purpose lines in `docs/CODEMAP.md`.
- Globals: `G` (campaign = the save), `EXP` (current expedition), `UI` (screen state), `scene()` (canvas state), `L` (layout).
- Lower layers must not depend on higher ones (core/data/state < ui/hub/embark < scene < expedition/combat).

## Rules that bite
- **CSS cascade**: `css/base.css` -> `expedition.css` load in that order and later rules override earlier ones; put each fix in its owning section (the old `refinements.css` is folded in).
- **Controls**: every button uses `data-act="name"` (+ `data-a1`, `data-a2`). No inline `onclick` (blocked in some webviews). `name` must be a key of `ACTIONS` (core.js) or registered by `registerFns({...})` at the bottom of the file that defines it; `check` fails on dead ones.
- **New shared state**: declare the field in `dev/types.d.ts` first; a typo or undeclared field fails `check`.
- **Timing**: gameplay animation uses `gsleep`/`tween` (scaled by `scene().speed`); never raw `setTimeout` in game flow (`check` fails on it; real-time exceptions get `// check-ok`).
- **Randomness**: game rules use `R`/`RI`/`pick` or plain `Math.random` (both seeded: with `?seed=` dev.js swaps `Math.random` itself); cosmetic code (particles, snow, sound) uses `FR`/`FRI`/`fxRandom` (core.js) so seeded runs do not depend on viewport or frame rate. All `scene-*.js`, `ui*.js`, `audio.js` are cosmetic (`check` fails on `R/RI/pick/Math.random` there).
- **Text size**: every CSS `font-size` is `calc(Npx*var(--ts,1))` (or a token); canvas plates scale through `L.name`. Keyboard-only hint text goes through `kbd()` (hidden on touch-only devices).
- **Style**: design tokens (`--panel-bg`, `--line`, `--line-strong`, type scale) live at the top of `css/base.css`; reuse them. Respect Text size (`--ts`) and `reduce-motion`.
- Keep functions <= 60 lines and lines <= 140 chars in new code (`node tools/check.mjs --sizes` lists any remaining wide lines in untouched files).

- **Before touching these areas read `docs/SUBSYSTEMS.md`**: Layout/staging (PORTRAIT/SHORT, `--dock-ref`), Combat (ranks, kit, stress, intents, flee), Canvas (draw order, plate queue, cache), Light & dark (`sceneLight`, lantern).

## Recipes
- **Tune balance**: numbers are in `js/data-tuning.js` (combat, stress, torch, relief, expedition, timings) and `js/data-classes.js` / `js/data-enemies.js` / `js/data-missions.js`. Change, then fight via a fixture.
- **Add an enemy**: `ENEMIES` in `js/data-enemies.js` (+ `assets/e-<key>.webp`), add to the pool in `enemyComposition` (`js/combat.js`), intent kinds in `intentOf`.
- **Add a hub tab**: tabs array in `renderHub` (`hub.js`) + a `hubX()` renderer + smoke list in `dev/dev-smoke.js`.
- **Add an action**: write the function, register it with `registerFns({name})` at the bottom of its file (or add a key to `ACTIONS` in core.js), use `data-act`. `npm run check`.
- **Add a fixture/smoke step**: `dev/dev-fixtures.js` / `dev/dev-smoke.js`.

## Design rules & status
Owner decisions for the Ještěd Road, camps, `G.path.best`, locations/quests, balance notes and project status live in **`docs/DESIGN-ROAD.md`**.
Read it before changing `expedition-exterior.js`, `expedition-camp.js`, `locations.js`, `data-tuning.js` (exterior/quests) or anything about camps, fleeing, scaling or quest unlocks.
