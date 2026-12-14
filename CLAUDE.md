# The Hollow Estate — guide for AI maintainers

Gothic party RPG (Darkest-Dungeon style). Vanilla HTML/CSS/JS, **no build step, no runtime dependencies**, runs from `file://`.
Canvas 2D expedition scene + DOM HUD. Art in `assets/*.webp`, audio is procedural WebAudio.
Owner's rule: **polish the core, graphics and UX; do not add game systems or levels** unless asked.

## Token-cheap workflow (read this first)
1. **Do not read whole files unnecessarily.** Open `docs/CODEMAP.md` (~3.1k tokens) first: every file, function, and line number.
2. Find a symbol: `npm run where -- <name>` (definition + callers). Then `Read <file> offset=<line> limit=<n>`.
3. Shared state shapes are typed in `dev/types.d.ts` (Scene, Expedition, RoadLeg, Game, UIState, Hero, Unit, Combat, Room). Read that instead of guessing fields.
4. Verify with **`npm run check`** (type check + wiring check, ~5 s) and the **smoke test** (below). Do not hand-drive the browser for routine checks.
   **Styling-only changes** (CSS alignment, spacing, sizes, colours): do not run check or the smoke test; just double-check the
   specific view that changed (open its fixture, look at it). Keep check + smoke for JS, logic and layout-engine changes.
5. Do **not** spawn multi-agent workflows or review swarms for small changes; they cost 100k–800k tokens each. Edit directly.
6. Regenerate the map after structural edits: `npm run codemap`. One commit per logical change.

## Commands
| Command | What it does |
|---|---|
| `npm run check` | `tsc --noEmit` (JSDoc types over all `js/` + `dev/`) then `tools/check.mjs` (dead `data-act`, missing `#id`s, duplicate globals, script wiring, CSS braces, size budgets). Must print `check: OK`. |
| `npm run codemap` | Regenerates `docs/CODEMAP.md`. |
| `npm run where -- name` | Definition + callers of a symbol. |
| Smoke test | Open `index.html?dev=1&speed=4&seed=1&smoke=1`; wait for `document.title` = `SMOKE PASS 41/41`; details in `window.__smoke`. Covers boot, hub tabs, embark, interior expedition, fight, flee, retreat, victory, summary, save round-trip, corrupt save, and start-from picker + endless scaling, exterior road (signposts, flee from a Foes crossroads falls back, roadside curio canvas clicks, 1-step minimap, Signal Flare, retreat, camp fight budget, reach camp + best persisted, steps-walked bonus, camp-only oil/food/rest + new-best crest), and locations (manor hidden in embark on a new game, camp-3 board + discovery, no board on replayed camps), and quests over time (2 posted at discovery, +1 per 2 expeditions, boss gate, NEW markers, summary announcement, old-save load). |
| Fixture URLs | `?dev=1&speed=4&seed=1&fixture=combat&enemies=hound,ghoul&hp=1,.5,.3,1&stress=20,75,120,170` (also `hub[&tab=][&manor=1][&done=N]` (manor discovered, N manor expeditions counted), `embark`, `explore`, `exterior[&start=N][&depth=N][&camp=N (milestone=1 = alias for camp=1; `camp=3` on a new game shows the Frozen Manor board)][&road=curio|ambush]`, `summary`). Jumps to a state in one navigation. See `dev/dev.js`. |

`npm` is only a script runner (no dependencies; `tsc` comes from `npx`). The game itself never needs Node.
`?dev=1` is silent (no AudioContext is created); add `&sound=1` to hear sound and music in a dev session.
Browser testing: Selenium Chrome on `file://` works. The in-app Browser pane caches scripts hard: add `?v=N` and `fetch(url,{cache:'reload'})`.

## Line endings
All text files are LF (`.gitattributes`, `.editorconfig`). Never write CRLF; `sed -i` and Edit keep LF as is.

## Layout
`index.html` loads, in this order: core, data*, audio, state, ui*, hub*, embark, scene*, expedition*, combat*, init (init boots the game and must be last). All are **classic scripts sharing one global scope**
(ES modules would break `file://`). `dev/dev.js` loads only with `?seed=/?fixture=/?smoke=/?compare=` in the URL.
- `core.js` helpers + the delegated click/keyboard dispatcher. `data*.js` traits/items (`data.js`), classes (`data-classes.js`), enemies (`data-enemies.js`), missions/curios (`data-missions.js`), narration (`data-narration.js`), tuning constants (`data-tuning.js`). `state.js` save/load, hero model.
- `ui*.js` snow, fullscreen, topbar, modals, settings, tutorial guide. `hub*.js` title + village tabs. `embark.js` party/provisions.
- `scene*.js` layout `L`, scene state, tween/floater/banner fx, HUD/minimap, the lantern button + panel (`scene-lantern`), provisions state for the dock buttons / phone Items dialog (`scene-supplies`), canvas passes (`scene-render`, `scene-passes`, `scene-bg`, `scene-bg-fx`, `scene-sprites`, `scene-figures`, `scene-plates`, `scene-doors`, `scene-props`, `scene-camp-art` (baked camp tents/carriage, live campfire), plus the horizontal exterior parallax renderer & outdoor props in `scene-exterior-sprites`, `scene-exterior`, `scene-exterior-props`, `scene-exterior-finds` (roadside finds: cart, gibbet, kiln, woodpile, high seat), `scene-exterior-camp`).
- `expedition*.js` map, rooms, curios, finish, and endless *The Ještěd Road* exterior (`expedition-exterior.js`: forward-only crossroads, two-phase `roadLeg`, camp/flare extraction, 1-step minimap; `expedition-camp.js`: camp numbering, fight budget, `G.path.best`). `combat*.js` combat rules, turn flow, skills, effects.
- Globals: `G` (campaign = the save), `EXP` (current expedition), `UI` (screen state), `scene()` (canvas state), `L` (layout).
- Lower layers must not depend on higher ones (core/data/state < ui/hub/embark < scene < expedition/combat).

## Rules that bite
- **CSS cascade**: `css/base.css` -> `expedition.css` -> `refinements.css` load in that order and later rules override earlier ones; put a fix in `refinements.css` only if it must win, otherwise in the owning file.
- **Controls**: every button uses `data-act="name"` (+ `data-a1`, `data-a2`). No inline `onclick` (blocked in some webviews). `name` must be a key of `ACTIONS` (core.js) or registered by `registerFns({...})` at the bottom of the file that defines it; `check` fails on dead ones.
- **New shared state**: declare the field in `dev/types.d.ts` first; a typo or undeclared field fails `check`.
- **Timing**: gameplay animation uses `gsleep`/`tween` (scaled by `scene().speed`); never raw `setTimeout` in game flow.
- **Randomness**: game rules use `R`/`RI`/`pick` or plain `Math.random` (both seeded: with `?seed=` dev.js swaps `Math.random` itself); cosmetic code (particles, snow, sound) uses `FR`/`FRI`/`fxRandom` (core.js) so seeded runs do not depend on viewport or frame rate. All `scene-*.js`, `ui.js`, `audio.js` are cosmetic.
- **Text size**: every CSS `font-size` is `calc(Npx*var(--ts,1))` (or a token); canvas plates scale through `L.name`. Keyboard-only hint text goes through `kbd()` (hidden on touch-only devices).
- **Layout**: `PORTRAIT` (phone) stacks the rows vertically; `SHORT` is short landscape. Always check both.
  Staging anchors to a FIXED reference dock (`--dock-ref`, and `--dock-ref-explore` for phone exploration), never the live dock
  height: a shorter dock shows painted ground, a taller one overlays the foreground, heroes never jump. Keep phone docks to 2 rows.
- **Combat**: rank 1 = front. Heroes fight with their kit (`heroSkills(h)`: `TUNE.combat.kitSize` = 4 of the class's 5 skills, chosen in the hero page); enemies use all their skills (`skillsOf`). Enemy telegraphs come from `nextSkillOf`/`intentOf` and must be the skill actually used. Stress goes through `applyStress` (queues resolve checks, flushed by `flushResolves`); an enemy skill's stress is `skillStress(sk)`
  (listed value × `TUNE.stress.enemyMult`, the tooltip uses it too) and reaching max stress goes through `heartAttack(h)` (banner, 0 HP). Retreat is refused during a fight; use Flee (on the road a successful flight also drops `TUNE.exterior.fleeGoldDrop` of carried gold and `fleeTorch` light).
- **Canvas**: draw order matters; nameplates are queued in `s._plateQ` and drawn last. Sprite cache `FIGCACHE` is LRU. Do not allocate per frame in hot loops.
- **Light & dark**: `sceneDarkness` (scene-render.js) lays one offscreen veil over the scene; the lantern's reach shrinks with `EXP.torch`.
  Anything that must stay readable in the dark (lamps, clickable boards/doors/objects, camp fires) calls `sceneLight(x,y,rx,ry,a)` in world
  coords while drawing; figures call `sceneFigureLight` (one pool per side). The lantern glass (`lanternGlass`, four panes = light bands) is
  the light gauge, carried or set down at camp (`lanternBody`); the Light button beside Map (4-pane gauge = band +
  what the light does now, `torchEffects(band)`) opens the lantern panel, which shares the map's `#minimap` panel (`s.lightOpen`, key L).
- **Style**: design tokens (`--panel-bg`, `--line`, `--line-strong`, type scale) live at the top of `css/base.css`; reuse them. Respect Text size (`--ts`) and `reduce-motion`.
- Keep functions <= 60 lines and lines <= 140 chars in new code (`node tools/check.mjs --sizes` lists any remaining wide lines in untouched files).

## Recipes
- **Tune balance**: numbers are in `js/data-tuning.js` (combat, stress, torch, relief, expedition, timings) and `js/data-classes.js` / `js/data-enemies.js` / `js/data-missions.js`. Change, then fight via a fixture.
- **Add an enemy**: `ENEMIES` in `js/data-enemies.js` (+ `assets/e-<key>.webp`), add to the pool in `enemyComposition` (`js/combat.js`), intent kinds in `intentOf`.
- **Add a hub tab**: tabs array in `renderHub` (`hub.js`) + a `hubX()` renderer + smoke list in `dev/dev.js`.
- **Add an action**: write the function, register it with `registerFns({name})` at the bottom of its file (or add a key to `ACTIONS` in core.js), use `data-act`. `npm run check`.
- **Add a fixture/smoke step**: `dev/dev.js`.

## Design rules: the Ještěd Road (owner decisions, keep them)
- The road is the core level and the only one on a new game. Forward only; progress is counted in **camps**, one every
  `TUNE.exterior.campInterval` (5) crossroads; village edge = camp 0. Camps never hold enemies; room type `'milestone'` is the camp (save compat).
- `G.path.best` = furthest camp ever reached, the player's score; it never drops (wipe, flare, retreat all keep it). Runs continue from
  `best` by default; the embark picker can start from scratch or any lower camp. Only arriving at a camp beyond `best` bumps it,
  grants `newBestCrests` and can offer a discovery board.
- Ways home: camp carriage (safe, full loot), Signal Flare (mid-road), Retreat (drops 40% gold), or a wipe.
- Oil, food and Rest by the Fire work only at camps on the road. Fights: 1 per 5-crossroads stretch + `fightSecondChance` of a 2nd,
  never adjacent, never right before a camp; Foes boards show level (Weak/Foes/Hard) and bonus gold. Fleeing on the road falls back to the previous signpost (the foes keep their crossroads, wounds and all; never a skip past them) and costs
  stress + `fleeGoldDrop` gold + `fleeTorch` light. Enemy strength steps up once per camp level
  (`extLevel` = the stretch walked, floor(depth/5); `TUNE.exterior.scale`, knee past camp 12; new enemy kinds join at camps 1/3/6, and the
  camp banner announces the new strength and foes); ambushes use the stretch they are on;
  the payout bonus counts steps walked this run (`exteriorDepthBonus`), so high camps are not free money.
- Locations (`LOCATIONS`, `G.locations`): the Frozen Manor is hidden until its board appears at the first new-best camp >= `manorCamp` (3).
  Its quests post over time (`QUEST_SCHEDULE`, `TUNE.quests`): 2 at discovery, +1 per 2 finished expeditions, boss once all are posted
  and 3 manor missions are done. Future locations are framework only: no new content without the owner.
- Balance numbers (scaling, threat levels, torch drain, flee cost, stress pace: `enemyMult`, Dim `roundStressLow`, relief prices) are first guesses: tune by playing from camps 1, 5, 10, 20 via
  `?fixture=exterior&start=N`.

## Status
Done: core bug pass, UI/UX + graphics overhaul (combat spatial cues, skill cards, nameplates/intents with target ranks, Hub/Embark/Summary,
portrait-mobile layout, 2x2 portrait skill grid), the endless *Ještěd Road* (parallax renderer, signposts, roadside finds/ambushes, camps with
`G.path.best`, start-from picker, depth scaling, Signal Flares, baked camp art), discoverable locations + quests over time (`js/locations.js`),
4-of-5 skill kit per hero, accessibility (Text size everywhere, keyboard door/board choice, live regions, canvas label, reduced-motion prompt),
type check (`dev/types.d.ts` closed interfaces), check script, fixtures + smoke (`41/41`), 49 JS files, central `js/data-tuning.js`.
Remaining optional debt: split oversized exterior/HUD files (>350 lines) and functions >60 lines, wrap remaining >140-char lines (`node tools/check.mjs --sizes`); optional `noImplicitAny` annotations.
