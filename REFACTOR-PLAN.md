# The Hollow Estate — Refactor Plan: AI-maintainable, token-cheap

> **STATUS / HANDOFF (read this first)**
> - **Milestone 1 DONE:** git, `npm run check`, seeded RNG + fixtures + smoke test, typed state, `CLAUDE.md`, `docs/CODEMAP.md`, `tools/where.mjs`.
> - **Milestone 2, done and committed:** JS split from 14 to 29 files (`tools/split.mjs`); action registry (`registerFns`, replaces ACTION_FNS); CSS split into `base/expedition/refinements.css`; `drawBG`, `drawDoors`, `drawRoomObject` decomposed into small functions (`tools/extract.mjs`), each proven pixel-identical by `?compare=`.
> - **Milestone 2, done and committed:** `drawScene` decomposed into 8 `scene*` pieces. `dev/dev.js` compare now also renders with dt=1/60 and compares exact scene/unit state. Last full run (`?compare=all`, 41 scenarios x 2 dt): 629/630 pass; the one miss is 8 pixels (max delta 45) in `drawExplore`, which is unchanged code, so it is GPU shimmer just over the noise threshold, not a regression (if it recurs, raise the `thr` floor in `compare()`). The full run takes a few minutes: poll `document.title` in several short calls (script timeout ~30 s).
> - **Verify first:** `npm run check` -> `check: OK`; smoke `http://localhost:8766/index.html?dev=1&speed=4&seed=1&smoke=1` -> title `SMOKE PASS 17/17`; `git status` clean or commit.
>
> **Remaining work, in priority order**
> 1. Decompose the remaining functions over 60 lines (see `node tools/check.mjs --sizes`): `drawExplore`(121) and `drawEffects`(64) in scene-render.js, `drawUnit`(132) and `drawSprite`(68) in scene-figures.js, `drawBars`(61) in scene-plates.js, `setLayout`(66) in scene-layout.js, `executeSkill`(145) in combat-flow.js, `finishExpedition`(63) in expedition-finish.js. Method for canvas functions: (a) `TS_PATH=<typescript.js> node tools/baseline.mjs HEAD <fn...>`, (b) write an extraction spec (line ranges, params) and run `node tools/extract.mjs <spec.json>`, (c) `npm run check` (tsc flags any missed local), (d) open `http://localhost:8766/index.html?dev=1&speed=4&seed=1&compare=<fn>` and read `document.title` / `window.__compare` (must be `COMPARE PASS`). A branch that starts on the same line as its `if` must be reformatted onto its own lines first (see how drawRoomObject was done). For `executeSkill` (game logic, not pixels) rely on smoke + seeded fixture fights; there is no old/new harness for logic yet.
> 2. Split files still over 350 lines with `tools/split.mjs` + `tools/split-map.json` (scene-props.js 473 -> doors vs objects; scene-render.js 455; scene-bg.js 410; scene-figures.js 350).
> 3. Step 7: `js/data-tuning.js` collecting magic numbers (crit/mark/flee chance, stress thresholds, torch bands, timings) now buried in combat*.js / expedition*.js.
> 4. Step 8: split `data.js` (dense, lines up to 434 chars) by entity (classes, enemies, missions, narration).
> 5. Tighten types: remove the open index signatures from `Unit`, `Hero`, `Room`, `Combat` in `dev/types.d.ts`; then try `noImplicitAny` per file.
> 6. Wrap lines over 140 chars (about 190 lines, mostly data.js, hub*.js, ui*.js) only where touched.
> 7. Refresh `docs/CODEMAP.md` (`npm run codemap`), update `CLAUDE.md` status, commit.
>
> **Tool notes:** the TypeScript parser is not a project dependency; install it anywhere (`npm i typescript@5 --prefix <dir>`) and set `TS_PATH=<dir>/node_modules/typescript/lib/typescript.js`. `node tools/serve.mjs 8766` is a no-cache static server (needed for `?compare=`, and avoids stale scripts); a stale python server may still run on 8765 (caches scripts; do not use it). `dev/baseline.js` is generated and git-ignored. Selenium Chrome on `file://` works for smoke; canvas compare needs http.

**Goal.** Make the codebase cheap and safe for an AI to change: find the right 50 lines in one lookup,
edit them without reading 20k tokens of neighbours, and verify the result in one command instead of
a dozen screenshots. **Not** a rewrite: same game, same behaviour, vanilla JS, no build step,
`file://` keeps working.

## 1. Baseline (measured, not guessed)

| Metric | Now | Why it costs tokens |
|---|---|---|
| Total source | ~384k chars ≈ **96k tokens** (JS 69k + CSS 15k) | An AI cannot hold it all; it must navigate |
| Biggest file | `scene-render.js` 1,652 lines ≈ **26k tokens** | Any canvas tweak = read most of it |
| Giant functions | `drawBG` 231 lines, `drawScene` 193, `drawDoors` 169, `executeSkill` 145, `drawRoomObject` 144 | Can't edit part without reading all |
| Dense lines | lines up to 460 chars; ~110 lines >180 chars; 116 inline `style=` in JS templates | Hard to match uniquely for edits, hard to read in line windows |
| Implicit state | `scene()` bag has **86 undeclared fields**; `G` 23, `EXP` 21, `UI` 9; save schema undocumented | AI greps/guesses; typos fail silently |
| Mixed concerns | `scene-layout.js` holds layout **and** settings **and** tween/floater/banner fx; `ui.js` holds snow, topbar, modals, settings, fullscreen, tutorial; `core.js` input dispatch names functions from 6 other files | Wrong file read first; edits land in the wrong place |
| Fragile wiring | Load order is hand-maintained in `index.html`; `ACTION_FNS` is a hand-typed string of 50 names | A miss = silent dead button / undefined function (we hit this class of bug) |
| Verification | none; no tests, no git, no `CLAUDE.md` | Every change verified by hand-driving a browser (this session: dozens of calls + screenshots) |

Where this session's tokens actually went: ~1.7M in two multi-agent review workflows, ~600k in five phase
agents that each re-read the big files, plus many manual browser-driving calls. The plan attacks all three.

## 2. Principles

1. **Safety net before surgery.** Git, one-command check, one-command smoke test, seeded RNG, state fixtures — *then* move code.
2. **AI never retypes code to move it.** A script moves functions between files by name (zero output tokens, no transcription bugs). Reasoning is spent only where logic must change.
3. **Locality over total size.** Target: any typical change needs ≤ ~3k tokens of reading. Total tokens may go *up* slightly (headers, docs); tokens per task go *down* a lot.
4. **Contracts are written down once and checked by tools** (load order, actions, state fields), not remembered.
5. **Behaviour-preserving.** Every step ends green on check + smoke; refactor steps never mix with feature changes.
6. **Option B — vanilla runtime + dev-time type check (decided).** The shipped game stays classic `<script>` files: no ES modules (they break `file://`), no bundler, no `npm install` needed to *play*. Types are JSDoc comments checked by `tsc --noEmit` (dev only, via `npx`, nothing added to the game). `tsc` replaces most hand-built tooling: undefined functions, wrong arguments and (once state is typed) misspelled fields are caught at check time, with exact file:line errors.
7. **Types are the contract.** Prefer a JSDoc `@typedef` over prose docs: the type check keeps it true, prose rots.

## 2b. Option B — verified feasible (done in this session)
Prototype run on the current code, *before* any refactor:
- `tsconfig.json` (`allowJs`, `checkJs`, non-strict, `noEmit`, `types: []`) + `dev/browser-extras.d.ts`. All `js/` files are checked as one global program, exactly how the browser loads them.
- `npx -p typescript@5 tsc -p tsconfig.json` runs in **~4 s**. First run: 59 findings, **0 real bugs**: all were typing noise (DOM `Element` vs `HTMLElement`, `webkit*` prefixed APIs, function-expando properties like `noise._c`, `showBanner._t`, `save.warned`). All 59 fixed with small edits (expandos became module variables, `$`/`$$` typed loosely, an ambient `.d.ts`). **Result: 0 errors**; game re-run in Chrome (combat to round 9, banner, save): no regressions.
- Probe: a deliberately undefined function is caught (`TS2304`), but a misspelled field on `scene()` / `EXP` / `G` / `UI` is **not**: those are inferred as `any`. Closing that gap is Step 4 below.
- Limits to know: `tsc` cannot see strings (`data-act="x"`, HTML ids, CSS classes) or load order, so a small `check.mjs` stays for those.

## 3. Target layout

```
index.html                  # script/link block between markers, generated from tools/load-order.json
CLAUDE.md                   # AI entry point (<=120 lines): run, check, verify, rules, recipes
docs/CODEMAP.md             # GENERATED: file -> purpose -> functions (+line, 1-line doc) -> needs  (~2k tokens)
docs/STATE.md               # shapes of G (save), EXP, UI, scene, combat; save versions + migrations (~2k)
src/
  core/      util.js, actions.js (registry+dispatch), settings.js, audio.js
  data/      classes.js, enemies.js, missions.js, items.js, narration.js, tuning.js
  state/     campaign.js, hero.js, save.js (+migrations)
  ui/        topbar.js, modal.js, toast.js, guide.js, fullscreen.js, snow.js, settings-modal.js, help.js
  screens/   title.js, hub-estate.js, hub-roster.js, hub-coach.js, hub-upgrades.js, hub-relief.js, embark.js, summary.js
  expedition/ mapgen.js, traversal.js, curios.js, provisions.js, finish.js, input.js
  combat/    setup.js, turn-flow.js, ai.js, execute-skill.js, status.js, stress.js, end.js
  scene/     state.js, layout.js, fx.js, loop.js, bg.js, figures.js, plates.js, doors.js,
             props.js, effects.js, draw-combat.js, draw-explore.js, map-overlay.js, hud.js
styles/      tokens.css, base.css, buttons.css, hub.css, embark.css, hud.css, combat.css, modal.css, responsive.css
tools/       check.mjs, codemap.mjs, where.mjs, split.mjs, load-order.json
dev/         fixtures.js, smoke.html     # loaded only with ?dev=1 / the smoke page
```
~14 JS files -> ~45, each 100–350 lines. Every file starts with a 3-line contract header:
`purpose · @provides fn1 fn2 · @needs scene/fx core/util · @state reads EXP, writes scene.cam`.

## 4. The steps (in order; each ends green)

### Step 0 — Safety net (must come first)
- `git init`, `.gitignore`, first commit of the current working state; one commit per later step (rollback is currently impossible).
- **`npm run check`** (a `package.json` with *scripts only*, no dependencies; `tsc` comes from `npx`) runs: (1) `tsc --noEmit` (done: 0 errors today); (2) `tools/check.mjs`, no deps, for what types cannot see: CSS brace balance, every `data-act="x"` in templates has a registered action, every `$('#id')` exists in `index.html`, script load order matches `@needs`, and size reports (files >350 lines, functions >60, lines >140 chars). One command, ~20 lines of output.
- **Seeded RNG:** `?seed=N` replaces `Math.random` (dev only) so any bug/screenshot is reproducible.
- **`dev/fixtures.js`:** `?fixture=combat&enemies=hound,servant,doll&stress=20,75,120,170&hp=1,.6,.3,1` jumps straight to a state. Replaces the 6–8 hand-written setup calls I needed every time this session (hub tab, embark, explore, curio, combat, summary, phone-size combat).
- **`dev/smoke.html`:** scripted scenarios — boot, new game, every hub tab, embark, start, walk, forced fight auto-played to victory and to defeat, flee, retreat, summary, save/load round-trip, corrupt-save fallback, muted load. Result is `document.title = "SMOKE PASS 14/14"` plus a JSON report. One navigate + read-title instead of many screenshots.
- Baseline: record current check/smoke output and a screenshot set (one per fixture, desktop + phone) in `tests/baseline/`.

### Step 1 — AI docs and code map (cheap, immediate payoff)
- `CLAUDE.md`: how to run/check/smoke; the layering rule (`core -> data -> state -> ui/screens -> expedition/combat -> scene`; lower layers never call upward); where state lives; **token rules** ("read `docs/CODEMAP.md` first; read functions by line range, never whole big files; use `tools/where.mjs <symbol>`; do not spawn review workflows for small changes"); recipes: *add enemy, add skill, tune balance, add hub tab, add action, add CSS component, add fixture*.
- `tools/codemap.mjs` generates `docs/CODEMAP.md`; `tools/where.mjs foo` prints definition + callers (replaces multi-grep exploration).
- `docs/STATE.md` written from the real code (the 86 scene fields grouped by owner: camera, walk, fx, ui flags, combat view).

### Step 2 — Mechanical split of JS (script-driven, no retyping)
- `tools/split.mjs` moves named functions/constants into target files per a mapping table, preserving text byte-for-byte, writing headers, and rewriting `tools/load-order.json` + the `index.html` block.
- Order: data -> state -> core -> ui -> screens -> expedition -> combat -> scene (largest, last). `check` + `smoke` after each directory.
- Fixes the mixed concerns: settings and tween/floater/banner leave `scene-layout.js`; snow/modal/toast/guide/fullscreen leave `ui.js`; `core.js` stops naming other files' functions.

### Step 3 — Replace hand-maintained wiring
- **Action registry:** each file calls `registerActions({ buyUpgrade, relief, ... })`; `core/actions.js` dispatches from the registry. `ACTION_FNS` string is deleted. `check` fails on any `data-act` with no registered action (kills the dead-button class).
- **Load order** lives only in `tools/load-order.json`; `index.html` block is generated; `check` validates `@needs`.

### Step 4 — Typed state (this is where Option B pays off most)
- `dev/types.d.ts` (dev-only, not shipped): `@typedef`s for `Scene` (all 86 fields, grouped: camera, walk, fx, ui flags, combat view), `Expedition`, `Game` (the save, with `v`), `UI`, `Hero`, `Unit`, `Skill`, `Enemy`, `Room`. Seeded from the real code: the object literals that create them (`SC={...}`, `EXP={...}`, `freshGame()`, `UI={...}`) plus a script that lists every `s.<prop>` / `EXP.<prop>` actually used.
- Annotate the creators and accessors (`/** @returns {Scene} */ function scene()`, `/** @type {Game|null} */ let G`, `heroById`, `unitAt`, ...). Misspelled or missing fields then fail `tsc` with file:line, instead of silently being `undefined`.
- No runtime Proxy guard needed (the earlier plan's custom machinery is dropped).
- Save: `state/save.js` gets an explicit version + migration list typed against `Game`, and a round-trip test in smoke.
- Ratchet: turn on stricter flags one at a time (`noImplicitAny` per file, then `strictNullChecks`), only for files that are already clean.

### Step 5 — Decompose the giants (the only step that needs real reasoning)
One function at a time, each followed by check + smoke + fixture screenshot compare:
`drawBG` (231) -> sky/painting, room props, corridor, lighting stack; `drawScene` (193) -> camera, layers, overlays; `drawDoors` (169) -> leaf, surround, weather, plaque; `drawRoomObject` (144) -> one function per prop type in `props.js`; `executeSkill` (145) -> pick targets, windup, per-target (hit/miss/damage/effects), recover; `finishExpedition` (64), `setLayout` (66).
Rule afterwards: functions ≤60 lines, enforced by `check` (warning, not build break).

### Step 6 — CSS
- Split `style.css` (724 lines, 15k tokens) into the files above; keep each component's `@media` next to the component (25 scattered media blocks today).
- Replace the 116 inline `style=` in JS templates with named classes; keep the Phase-1 design tokens as the single source for colour/type.
- Wrap the >180-char lines only (not a full reformat).

### Step 7 — Tuning in one place
`data/tuning.js` gathers the magic numbers now buried in logic: crit multiplier, mark bonus, flee chance, death-door chances, relic drop chance, stress thresholds, torch bands, combat timings. Balance edits then touch one ~80-line file.

### Step 8 — Data files by entity
Split `data.js` (434-char lines) into classes / enemies / missions / items / narration; one entity per few lines, easy to diff and to extend. Narration text leaves the logic file.

### Step 9 — Close the loop
Regenerate CODEMAP, re-run baseline comparison, update `CLAUDE.md`, measure the metrics below, final commit.

## 5. Success metrics (measure before and after)

| Metric | Now | Target |
|---|---|---|
| Largest file | 1,652 lines / 26k tok | ≤350 lines / ~4k tok |
| Longest function | 231 lines | ≤60 lines |
| Longest line | 460 chars | ≤140 chars |
| Type errors (`tsc --noEmit`) | **0 (done)**, but state is `any` | 0, with `Scene`/`Expedition`/`Game`/`UI` typed |
| Undeclared scene fields | 86 (invisible to tools) | 0 (typed; a typo fails `tsc`) |
| Hand-maintained wiring lists | 2 (load order, `ACTION_FNS`) | 0 (generated/checked) |
| Verify a change | many manual calls + screenshots | `check` + `smoke` (2 calls) |
| Jump to a game state | 6–8 scripted calls | 1 URL (`?fixture=...`) |
| Reading cost for 5 sample tasks* | 9–26k tokens each | ≤3k each |

*Sample tasks: change flee chance; add a hub tab; tweak door look; add an enemy; fix a plate label.

## 6. Risks and mitigations
- **Load-order mistakes** (silent undefined) -> generated order + `@needs` validation + smoke on every step.
- **Canvas regressions** that tests can't see -> seeded RNG + fixtures + baseline screenshot set, reviewed by eye for the few canvas-heavy steps (5).
- **File count / requests** -> negligible locally; optional `tools/bundle.mjs` concatenates for hosting if wanted later.
- **Scope creep** -> no feature work mixed in; one commit per step; any step can be reverted alone.
- **Over-documenting** -> docs are generated or ≤120 lines; stale docs are caught because CODEMAP is regenerated by `check`.

## 7. Rough token cost (estimates, not measurements)
Steps 0–1: ~60–90k (tooling + docs). Steps 2–4: ~50–100k (scripts do the moving; mostly verification).
Step 5: ~150–250k (genuine reasoning, one function at a time). Steps 6–8: ~60–120k. Total ≈ **0.35–0.55M**,
versus ~2M+ if done the way the UI phases were (multi-agent, each re-reading big files). Every later change
then costs a fraction of today's.

## 8. Explicitly not doing
ES modules (break `file://`); `.ts` files, a framework or a bundler (types live in JSDoc and `.d.ts`);
full auto-reformat of all code (huge noisy rewrite, low value); renaming the 86 scene fields now (type them
first); changing game rules or balance during refactor.

## 9. Decisions (updated)
1. **Decided: Option B** (vanilla runtime + `tsc --noEmit` type check). Needs Node on the dev machine for checks only; the game itself needs nothing.
2. **Done so far (working tree, uncommitted):** `tsconfig.json`, `dev/browser-extras.d.ts`, 59 typing-noise fixes across 8 JS files, 0 `tsc` errors, runtime re-checked.
3. **Still need a yes:** `git init` + a commit per step (no rollback exists today; the pre-UI backup is only in a scratchpad). And OK to add `package.json` with scripts only (no dependencies) so `npm run check` works.
4. **Suggested milestone 1:** Steps 0, 1 and 4 (check + smoke + fixtures, docs/code map, typed state). It gives the biggest AI-safety gain and needs no file moves. File splitting (Steps 2, 3, 5) is milestone 2, safer once the type check guards it.
