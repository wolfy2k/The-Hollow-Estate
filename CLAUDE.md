# The Hollow Estate — guide for AI maintainers

Gothic party RPG (Darkest-Dungeon style). Vanilla HTML/CSS/JS, **no build step, no runtime dependencies**, runs from `file://`.
Canvas 2D expedition scene + DOM HUD. Art in `assets/*.webp`, audio is procedural WebAudio.
Owner's rule: **polish the core, graphics and UX; do not add game systems or levels** unless asked.
Owner's rule (2027-01-01): **fix the disease, not the symptom; the rules are not set in stone.** Before you suggest a change, name the cause in one sentence and think outside the box: today's rules, numbers and earlier decisions may
change too (say which one you would change). An exception ("everywhere except the Summit") or "we cannot, because B is weak" is a warning sign: look at that rule, or at B, first. Building still waits for the owner's yes.

## What the game already has (know this before you plan, answer or add anything)
**How does X work? `docs/RULES.md`**: the one place for every rule (24 chapters, a question table on top; `grep -n '^## '` it and read the chapter, ~700 tokens each). Answer from it, not from memory, and when an answer is not there, that is a bug in it: fix it in the same commit.
Lists written from the game's data (prices, provisions, heroes, quests, foes, quirks, trinkets, finds): `docs/RULES-TABLES.md`.
**`docs/FEATURES.md`** lists every feature in one line with its rule doc and files (~3k tokens). Read it at the start of any task that adds, changes, balances or explains something in the game; never tell the owner
that something is missing, or build it, before looking there. In short: week-based village of 10 houses on a map (builders, 3 worksites, 14 visitors, Archive with recorded fights, moods and weekly tales), 12 heroes with chosen skills, quirks and trinkets,
the endless Mountain Road (camps, two ways, 10 people with offers, wager, finds, regions, light as knowledge), 3 great places and 3 prisons with quests and bosses, rank fights with shadow-told big attacks, guidance, settings, sound, dev menu, simulator.
**A feature is done when the docs know it**, in the same commit: its line in `docs/FEATURES.md` (`check` fails without it), its rules in the chapter of `docs/RULES.md` with the function on the chapter's **Code** line (a rule is written there once, never repeated in another doc; `DESIGN-*` says only why), the How to play text (`HELP` in `js/ui-modal.js`) if a rule the player must know changed, and the simulator
(or "What is not modelled" in `docs/BALANCE-TOOLS.md`) if it moves gold, stress, XP or fights. The owner should never have to remind you that something exists.
**Numbers in docs** (owner, 2026-12-30): a setting is named, not copied: `stress.roadMult` (a name, never a line number; `npm run where -- stress.roadMult` prints its value and why). Where a rule cannot be understood without the size,
write it in one piece, `TUNE.stress.roadMult=1.3`; `check` fails when a name is gone, a value differs or stands loose beside its name. The owner's targets, measurements (with a date) and history stay as numbers.
**The lock**: `check` names a rule function whose code has changed since its chapter was last compared with it. Read that chapter, correct it if the rule is another now, then `npm run rules` (`tools/rules-lock.json`, commit it). Never run it without reading.
Tables between `<!-- gen:... -->` marks (skills, prices, quests, foes ...) are written by `check` from the game's data: never edit them, change the data or `GEN` in `tools/docnums.mjs`.

## Token-cheap workflow (read this first)
1. **Do not read whole files unnecessarily.** `docs/CODEMAP.md` is the file index (~10k tokens; `grep` it for a word instead of reading it whole), then only the per-file list you need: `docs/codemap/js-<stem>.md` (or `dev-<stem>.md`, functions + line numbers).
2. Find a symbol: `npm run where -- <name>` (definition + callers); add `-b` to print a function's or constant's body too (one call, no extra Read).
3. Shared state shapes are typed in `dev/types.d.ts` (Scene, Expedition, RoadLeg, Game, UIState, Hero, Unit, Combat, Room). Read that instead of guessing fields.
4. Tests, in three steps (the owner finds waiting for tests the most annoying part: no more runs than this):
   - **While you work: `npm run verify -- --quick`** (3 to 7 s, no browser): types, `check`, the simulator and 139 rule steps in Node. It sees no layout, drawing or animation.
   - **Once, when the task is finished and before its commit: `npm run verify`** (10 s to ~80 s). It tests what changed since its last green run, committed or not, and skips suites whose files are unchanged.
     Not after every edit, and never again "to be sure": a repeat proves nothing (`--again` forces one).
   - **Right before a push, if code changed: `npm run verify -- --full`** (~80 s). Never for docs-only changes.
   **Nobody waits for a test**: start `verify` in the background (the shell tool's own background run, never `sleep` and never asking again and again whether it is done) and meanwhile do what touches no `js/`, `dev/`, `css/` or `index.html`:
   the docs, the commit message, reading for the next step. Edit one of those while it runs and it does not count as green. With nothing left to do, say what is done and that the tests still run. Commit only when it is green.
   When a step fails, run that step alone (`npm run smoke -- <words of its name>`) until it passes, then `verify` once. Never the unfiltered `npm run smoke`.
   **`used elsewhere`**: `verify` lists who else uses the functions you edited. Read those places before you call the task done; `is GONE, still named in` is a bug until you have shown it is none. `npm run uses` prints the list alone.
   The file-to-suite map is `RULES` in `tools/verify.mjs`: add new `js/` files there. Files used nearly everywhere (`state.js`, `ui-modal.js`, `data-enemies.js` ...) run the suites that lean on them most; the `--full` run before a push has the rest.
   **Looking at the game**: one picture per finished visual change, before the owner sees it: **`npm run shot`** (a contact sheet: `npm run shot -- village`; one view: `npm run shot -- "?fixture=..."`), and a second one only if the first showed a fault.
   No clicking through the game in a browser, by hand, by script or by subagent, unless the owner asks or a fault shows only in play; the owner judges the look. Styling or art only (CSS, terrain, pictures): a picture instead of smoke.
5. Do **not** spawn multi-agent workflows or review swarms for small changes; they cost 100k–800k tokens each. Edit directly.
6. The code map and the generated tables in the docs regenerate themselves inside `npm run check` (no manual step). One commit per logical change.

## Commands
| Command | What it does |
|---|---|
| `npm run check` | `tsc --noEmit` (JSDoc types over all `js/` + `dev/`) then `tools/check.mjs` (dead `data-act`, missing `#id`s, duplicate globals, script wiring, CSS braces, size budgets, features missing from `docs/FEATURES.md`, settings and values in the docs that differ from the game: `tools/docnums.mjs`; rules missing from `docs/RULES.md` or changed since it was read: `tools/rules.mjs`). Must print `check: OK`. |
| `npm run css -- <selector>` | Every CSS rule for a class/id (`.torch-line`, `#loot-tray`) in cascade order with `file:start-end` and its `@media`. |
| `npm run rules` | After you have read the chapters `check` named: notes the rule functions as they are now. |
| `npm run texts` | Player-facing texts: count, `-- --list`, `-- --todo=cs` (missing translations). `check` runs its rules. |
| `npm run codemap` | Regenerates `docs/CODEMAP.md` + `docs/codemap/*.md`. |
| `npm run where -- [-b] name` | Definition + callers of a symbol; `-b` also prints the function body. A setting (`stress.roadMult`): its value and comment. |
| `npm run verify` | Change-aware: check (+tsc) + only the smoke suites matching what changed since its last green run, in parallel; prints who else uses what you edited. `--quick`, `--dry`, `--full`, `--again`, `--base=<ref>`, or name suites. See `tools/verify.mjs`. |
| `npm run uses -- [from] [to]` | Who else uses the functions changed between two states (default: since `origin/main`). |
| `npm run smoke` | Headless Chrome/Edge, prints one line `SMOKE PASS N/N` (or `SMOKE FAIL` + failed steps; pass a filter: `npm run smoke -- village` runs one suite in up to a minute, one step takes ~3 s; `-- village --steps` runs it and prints every step with its seconds, without a filter it runs everything; `-- --show` opens a visible window). Scenario list and fixture URLs (`&fixture=village|combat|hub|embark|explore|exterior|curio|stash|rescue|summary`): `docs/DEV-HARNESS.md`. |
| `npm run shot` | Headless Chrome/Edge screenshot in ~2 s, contact sheet in ~6 s (`npm run shot -- village` writes a 4-panel `.tmp/shot-village.webp`; `npm run shot -- sprites` builds a dark-backdrop sprite sheet of `assets/v-*.webp`; or pass `"?fixture=..."`). Use instead of interactive browser sessions. |
| `npm run sound` | The sound without ears: renders music, effects and beds through the real mixer into `.tmp/sound/*.wav` and prints loudness, peak, brightness, width (25-55 s for all; `-- battle hit` for some). Targets: `docs/SOUND.md`. |
| `npm run sim -- fights\|runs\|campaign\|fun\|report` | Deterministic balance simulator: the real game code in a Node vm, seeded (same command = same table), no browser (~1000 fights in 3-5 s, 60 campaign weeks in ~3 s). `fights`: win rate, HP lost, stress, deaths, rounds per party (`--party=L4g5s5`) vs road camp (`--camps=5,10`) or location mission (`--missions=long,boss`). `runs`: camps per road run before turning home (`--from=0,10 --detail`). `campaign`: week by week gold/◆/♟, houses, upgrades, gear, levels, quests, best camp, stage under one stated spending policy (`--weeks=60`; `--vs="a=1;b=2" --seeds=5` compares variants). `fun`: easy / close / lost fights, repeated skills and bosses up to Krakonoš for a careless and a strong player (`--seeds=60`, fewer mislead). `--bot=smart\|naive`, `--set=path=value` TUNE overrides. `report`: measures the whole game again into `docs/BALANCE-DATA.md` (~4 min). Read `docs/BALANCE-TOOLS.md` (policies, what is not modelled) before quoting a number. |
| `npm run balance` | Every quest of one place: strength, gold and Fit word for a stated party (`-- --loc=mine --level=4 --gear=2,4`; `-- --works`: the worksites). No fights: those are `sim`. |
| `npm run bench -- fixture=combat` | Frame times on a real GPU (a visible browser; not for cloud containers). |

`npm` is only a script runner (no runtime dependencies; `npm install` brings `tsc` for `npm run check`, `verify` takes it through `npx`); `smoke`, `verify` and `shot` need Node 22 or newer. The game itself never needs Node.
`?dev=1` is silent (no AudioContext is created); add `&sound=1` to hear sound and music in a dev session.
Browser testing: Selenium Chrome on `file://` works. The in-app Browser pane caches scripts hard: add `?v=N` and `fetch(url,{cache:'reload'})`.

## Git
Work directly on `main` in this project (no feature branches unless asked). Still push only when the owner says so.

Every push to `main` goes online by itself as version `1.<deploy number>` (`.github/workflows/deploy.yml`, `tools/site.mjs`): never write a version
number into the code by hand. How it works, raising the major: `docs/DEPLOY.md`.

## Line endings
All text files are LF (`.gitattributes`, `.editorconfig`). Never write CRLF; `sed -i` and Edit keep LF as is.

## Layout
`index.html` loads, in this order: core, pictures, i18n, data*, audio*, state, skills, locations, archive, record*, ui*, zoom, hub*, village* (map village, `docs/VILLAGE.md`), embark*, scene* (with the figures `assets/fig/`),
expedition*, combat*, replay*, skill-show, audio-scene, the dev menu (`js/dev-*.js`, opened with `?devmenu=1`), init (init boots the game and must be last). All are **classic scripts sharing one global scope**
(ES modules would break `file://`). `dev/dev-*.js` (the clock, fixtures, smoke steps by area) load only with `?seed=/?fixture=/?smoke=/?compare=` in the URL.
- Loading screen: inline boot script in `index.html` + `#boot` in `css/base.css`; it waits only for the title (scripts, fonts, painting). It draws the party lantern as the gauge, so `js/scene-lantern-art.js` loads before `core.js` and must stay free of dependencies. All other art loads in the background from `IMG` (`js/scene-fx.js`).
- Installable and playable offline on the web copy only: `manifest.webmanifest`, `sw.js`, `offlineCopy` (`js/ui.js`): `docs/DEPLOY.md`.
- File roles (what each `core/data/ui/hub/scene/expedition/combat` file does): `docs/SUBSYSTEMS.md`, or the purpose lines in `docs/CODEMAP.md`.
- Globals: `G` (campaign = the save), `EXP` (current expedition), `UI` (screen state), `scene()` (canvas state), `L` (layout).
- Lower layers must not depend on higher ones (core/data/state < ui/hub/embark < scene < expedition/combat).

## Rules that bite
- **CSS cascade**: `css/fonts.css` (bundled fonts, `assets/fonts/`) -> `css/base.css` -> `expedition.css` -> `village.css` load in that order and later rules override earlier ones; put each fix in its owning section.
- **Buttons are ONE component**: build new buttons with `uiBtn({label,act,a1,size,tone,round,flat,pressed,...})` (`js/ui-widgets.js`, look in the `.btn*` block of `css/base.css`). The foot of a window is `uiFoot([...])`, a choice of one `uiPick([...])`, a close cross `uiX(act)`. Never write a raw `<button>` or restyle one per screen (`check` fails); add a prop instead. All parts and tokens: **`docs/DESIGN-SYSTEM.md`**. Buttons lying on a bar (top bars, expedition dock, village bar) are `flat`: the bar is their plate; an icon over one word there is `pouchBtn`.
- **Controls**: every button uses `data-act="name"` (+ `data-a1`, `data-a2`). No inline `onclick` (blocked in some webviews). `name` must be a key of `ACTIONS` (core.js) or registered by `registerFns({...})` at the bottom of the file that defines it; `check` fails on dead ones.
- **Texts**: every text a player reads goes through `Tx('..{slot}..',{slot})`, `Txn(n,'one','many')` or a data table listed under `localize`
  (end of `js/data-summit.js`): whole sentences, never glued from pieces. Rules and saves use ids or `key`, never the name on screen.
  One thing has one name (glossary), premise, tone and how to add a language: `docs/TEXTS.md`.
- **New shared state**: declare the field in `dev/types.d.ts` first; a typo or undeclared field fails `check`.
- **Timing**: gameplay animation uses `gsleep`/`tween` (scaled by `scene().speed`); never raw `setTimeout` in game flow (`check` fails on it in `combat*` and `expedition*`; real-time exceptions get `// check-ok`).
- **Randomness**: game rules use `R`/`RI`/`pick` or plain `Math.random` (both seeded: with `?seed=`, `?smoke=` or `?compare=` `dev/dev-core.js` swaps `Math.random` itself); cosmetic code (particles, snow, sound) uses `FR`/`FRI`/`fxRandom` (core.js) so seeded runs do not depend on viewport or frame rate. All `scene-*.js`, `ui*.js`, `audio*.js` and the drawing files of the village (`cosmetic` in `tools/check.mjs`) are cosmetic (`check` fails on `R/RI/pick/Math.random` there).
- **Text size**: every CSS `font-size` is `calc(Npx*var(--ts,1))` (or a token); canvas plates scale through `L.name`. Keyboard-only hint text goes through `kbd()` (hidden on touch-only devices).
- **Performance**: figures are posed live on the GPU, what stands still is painted once (`still`, `bgLayers`, `softGlow`), small moving things are pictures on one sheet (`sheetLay`, never a live `stroke`), image files go through `picOf`, endless animations move only `transform`/`opacity`, nothing runs unseen, what comes next is painted ahead in small steps (`scene-ahead.js`). Read **`docs/PERFORMANCE.md`** before drawing something new or adding an animation; `check` and the `perf` suite hold the budgets.
- **Sound**: read **`docs/SOUND.md`** before touching `js/audio*.js`. A sound is rendered once and then only played, `soundWhere` picks the music by itself, sounds on the stage take `panAt(x)`.
- **Style**: design tokens (`--bar-bg`, `--bar-line`, `--bar-rule`, `--cell`, `--on`, type scale) live at the top of `css/base.css`; reuse them. Respect Text size (`--ts`) and `reduce-motion`.
- Keep functions <= 60 lines and lines <= 140 chars in new code (`node tools/check.mjs --sizes` lists any remaining wide lines in untouched files).

- **Before touching these areas read `docs/SUBSYSTEMS.md`** (code and drawing; the rules are in `docs/RULES.md`): Layout/staging (PORTRAIT/SHORT, `--dock-ref`, floating dock), Combat code, Saving code, Canvas (draw order, plate queue, stills), Estate rooms (`scene-interior*.js`: drawn in code with one perspective model, no painted backgrounds; the way back is always the left door, and going back the party comes in from the right; the Drowned Mine reuses it: `scene-interior-mine*.js`, the Summit runs on it too but draws its clearings as its own outdoor landscape: `scene-interior-summit-*.js`), Light & dark (`sceneLight`, lantern).

## Recipes
- **Tune balance**: read **`docs/BALANCE-DATA.md`** first (measured tables of the whole game, what each lever does, what was tried and failed); do **not** regenerate its tables after every change: log a small change in its list, run `npm run sim -- report` only in the cases under "Kdy přeměřit" there. Numbers are in `js/data-tuning.js` (combat, stress, torch, relief, expedition, timings) and `js/data-classes.js` / `js/data-enemies.js` / `js/data-missions.js`. Answer balance questions with `npm run sim` (try a change first with `--set=path=value`), not by guessing; then fight via a fixture.
- **Edit map village** (`js/village-*.js`, `css/village.css`): read `docs/VILLAGE.md` first; palette, road/lane widths, clearings, glows and density budgets live in `VSTYLE` / `VGRID` (`js/village-state.js` — check with `npm run where -- -b VSTYLE`). Verify layout/overlap invariants with `npm run smoke -- village` (0 image tokens), visuals with `npm run shot -- village` (`.tmp/shot-village.webp`), and sprite cutouts with `npm run shot -- sprites` (or `python tools/cutout.py --sheet`).
- **Add an enemy**: `ENEMIES` in `js/data-enemies.js` (+ `assets/e-<key>.webp`), add it to the pools of where it lives: `estateFoes` (`js/combat.js`), `TUNE.exterior.comp` / `regions` (the road), `foes` of its place in `LOCATIONS`; intent kinds in `intentBase`; a skill that is thrown, called or stared (not struck) needs a `look` (`FXSHOT`); its superior, big attack and shadow: "A new foe" in `docs/DESIGN-FOES.md`.
- **Anything new**: also its line in `docs/FEATURES.md` (see the top of this file).
- **Add a village page**: a house in `VBUILD` (`js/village-state.js`) + its page in `villagePage` (`js/village-pages.js`; a tab missing there shows Supplies), its place in `VDEFAULT`, its picture `assets/v-<id>.webp` with an entry in `VWIN` (`js/village-art.js`), `VDOOR_X` if the door is not in the middle; or a cell of the bottom bar (`villageBarHTML`); smoke list in `dev/dev-smoke.js`.
- **Add a visitor**: "A new visitor" in `docs/VILLAGE.md`. **Add a person by the road**: "A new person" in `docs/DESIGN-ROAD.md`.
- **Add a trinket**: `TRINKETS` (`js/data.js`) and its drawing in `TRINKET_ART` (`js/village-trinkets.js`); a boss's own one is `unique:true` and named in its place's `bossTrinket`. **Add a quirk**: `QUIRKS_POS` / `QUIRKS_NEG` (`js/data.js`). A new kind of bonus (`mod`) is explained in RULES 10.
- **Add an action**: write the function, register it with `registerFns({name})` at the bottom of its file (or add a key to `ACTIONS` in core.js), use `data-act`. `npm run check`.
- **Add a location** (missions, words, rooms, boss, art, **its own music and sound**): the checklist in `docs/DESIGN-LOCATIONS.md`.
- **Add a fixture/smoke step**: `dev/dev-fixtures.js` / `dev/dev-smoke.js`.

## Runtime-drawn figures
The heroes are vector art traced from paintings and drawn at runtime (`js/scene-paint*.js`,
data in `assets/fig/*.js` generated by `python dev/trace_figure.py`); foes are shown as painted (`assets/e-*.webp`). Heroes are built from a **parts sheet** (the hero
painted as separate complete parts: `docs/PARTS-SHEET.md`) and walk on a motion-capture rig (all 12 heroes). Read `docs/FIGURES.md` before touching a figure, its walk, or adding one;
review every walk frame with `node dev/fig_walk.cjs <cls>` + `python dev/fig_review.py <cls> --video` before showing it.

## Design rules & status
These say what the owner decided and why, and how things look; the rules themselves: `docs/RULES.md`.
Heroes and their skills (each hero's one job, who sets up whom, what was wrong before): **`docs/DESIGN-SKILLS.md`**, read it before touching `js/data-classes.js` or `js/skills.js`.
Foes (why big attacks are told by shadows, how they look, a new foe): **`docs/DESIGN-FOES.md`**, read it before touching `js/combat-foes.js` or `js/scene-omens.js`.
Owner decisions for the Mountain Road, camps, `G.path.best`, locations/quests, balance notes and project status live in **`docs/DESIGN-ROAD.md`**.
Read it before changing `expedition-exterior.js`, `expedition-camp.js`, `locations.js`, `data-tuning.js` (exterior/quests) or anything about camps, fleeing, scaling or quest unlocks.
The village economy (empty start, building prices and charters, the 10 houses' roles, relief, Supplies shop, provision prices/caps,
trinket drop rates, loot scaling): decisions and reasons in **`docs/DESIGN-ECONOMY.md`**; read it before touching `VBUILD`, `hub-town.js`, `PROVISIONS` or `TUNE.relief/shop/supplyScale`.
Not built, only proposed: `docs/PLAN-PACE.md`. Open tasks: `TODO.md`. A finished plan does not stay a plan: its rules go into `docs/RULES.md`, its reasons into `DESIGN-*`; delete it (git keeps it).
Prompts for new paintings: `docs/ART-PROMPTS.md`; once a picture is in the game its prompt goes (git keeps it). The access key of the public web build: `docs/DEPLOY.md`. Trees, clouds, doors from Blender: `docs/LAND-ART.md`.
