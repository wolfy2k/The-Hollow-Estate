# Plan: the village grows (Hamlet → Village → Town) and a picture for every house level

Status: **steps 1-4 and 6 built (stage, look per stage, level-picture code, `tools/winfind.py`, docs); step 5 done: all 18 paintings cut and wired (Guild Hall, Abbey and Sanitarium keep today's art as level 2).** Idea and history: `git log`.
Independent of `docs/PLAN-WORKSITES.md`: either can be built first. **No game rules change**: this plan is pictures and drawing only
(the owner's rule "polish the core, graphics and UX" applies fully).

> **Historical plan (done).** How it works now: `docs/VILLAGE.md`, "Stages and house levels". Changed since: the Town needs **18** upgrade levels (2026-12-22, was 12).

## For the implementing agent

- Read first: `CLAUDE.md`, `docs/VILLAGE.md` (terrain, decoration, life), and in `js/village-deco.js` the functions `villageDecor` and
  `vDrawPaths` (`npm run where -- -b villageDecor`).
- Do the steps in order, **one commit per step**. These are visual changes: check them with `npm run shot -- "<fixture url>"` (one image)
  plus `npm run smoke -- village` where named; `npm run verify` before each commit.
- **Size budgets**: no file past 350 lines, function past 60, line past 140 chars. `js/village-deco.js` (314) and `js/village-art.js` (243) are
  the tight ones: new drawing code goes into a new file `js/village-growth.js` (after `village-art.js` in `index.html`).
- Cosmetic code only: randomness through `villageRng` (seeded), never `Math.random`/`R`; animations respect Reduced motion; text sizes via `--ts`.

## What the player gets

1. **The village visibly grows** in three stages as the player builds and upgrades: a **Hamlet** of torches, split-rail fences and mud lanes;
   a **Village** (today's look: wrought-iron lamps, stone walls, cobbled lanes); a **Town** with more lamps, paved lanes and busier streets.
   The stage changes by itself: no button, no price. When it changes, a toast says so.
2. **Every upgradable house looks different at each level** (levels 0–3): a better tavern looks better on the map.

## Decisions (owner, 2026-12-20)

| # | Decision |
|---|---|
| 1 | The stage follows **what is built in the village** (houses raised and upgrade levels), not worksites or the road. |
| 2 | The stage is **visual only**: it changes no prices, slots or rules. |
| 3 | The stage **never goes back**: it counts charters (`G.village.owned`, kept after demolishing) and upgrade levels (never lost). |
| 4 | The Hamlet look is the **start look of every campaign**; the Village stage looks like the village does today; the Town is new. |
| 5 | **Four pictures per upgradable house**: levels 0, 1, 2, 3. The six houses: Stagecoach, Tavern, Blacksmith, Guild Hall, Abbey, Sanitarium (18 new paintings; level 0 is today's picture). The Blacksmith and Guild Hall keep the level-3 picture above level 3. |
| 6 | Supplies, Graveyard and Notice Board **have no levels**, so they keep their one picture (giving them levels would be a new game system; not in this plan). |
| 7 | **The owner provides the paintings.** The game must work with any subset delivered: a missing level falls back to the highest delivered one below it. |

## Rules

### The stage
```js
// TUNE.growth in js/data-tuning.js (draft numbers)
growth:{ stages:[{charters:0,levels:0},{charters:6,levels:4},{charters:9,levels:12}] }   // Hamlet, Village, Town
```
- `villageStage()` (in `js/village-state.js`): the highest stage whose `charters <= G.village.owned.length` **and**
  `levels <= sum over UPGRADES of min(G.upgrades[id], 3)`. Each house counts at most 3 levels, so grinding the Blacksmith alone never makes a Town.
- Reading: Village ≈ six buildings and a few upgrades (around week 5–8 by the economy's own timeline); Town = all nine buildings and about
  two thirds of the 18 countable levels (late game; upgrades finish around week 29 in the 2026-12-19 simulation).
- **The toast:** `G.stageSeen` (new, number) remembers the highest stage announced. After `villageRaise` and `buyUpgrade`, if
  `villageStage() > G.stageSeen`: set it, `SFX.bell()`, toast "The hamlet has grown into a village." / "The village has grown into a town."
  A save without `stageSeen` takes the current stage silently (no toast on load).

### The look per stage (`VSTYLE.stage`, `js/village-state.js`)
| | Hamlet (0) | Village (1, today) | Town (2) |
|---|---|---|---|
| Lights (`villageDecor` lamp items) | **torches** on posts (`vTorch`), at most 4 | today's lamps, at most 7 (`VSTYLE.maxLamps`) | lamps, at most 10 |
| Yard walls (`t:'fence'` kinds) | split-rail only (kind 2) | today's mix (0, 1, 2) | dry-stone and wrought-iron (0, 1) |
| Lanes (`vDrawPaths`) | **mud**: the lane ribbons without the cobble stroke | today | **paved**: denser cobbles on every lane |
| Props (`VSTYLE.maxProps`) | at most 5 | 8 | 10 |
| Walkers (`VWALK_MAX` in `js/village-life.js`) | at most 5 | 8 | 10 |

- `villageDecor` already scales lamps, fences and props with `villageRichness()`; the stage only sets the **caps** and the **kinds**.
- Decoration stays deterministic: `villageSig()` gets `'#g' + villageStage()`, so the decor re-rolls once when the stage changes and the
  terrain cache (`villageTerrain`'s key uses `villageSig`) repaints.
- `vTorch(c, x, y)` (new, `js/village-growth.js`): a wooden pole, an iron basket and a flame, the same footprint as `vLamp`. The existing live
  flicker over lamps (`villageLampGlows`) is used for torches too (warmer, a little stronger: `VSTYLE.torchGlow`).

### House pictures per level
- Files: `assets/v-<id>.webp` stays level 0; new `assets/v-<id>-1.webp`, `-2`, `-3` for `coach`, `tavern`, `smith`, `guild`, `abbey`, `sanitarium`.
- `VLEVEL_ART` (new, `js/village-state.js`): the levels delivered so far, e.g. `{tavern:[1,2,3], coach:[1]}`. Starts empty `{}`; each delivery adds its levels.
- `vHouseImg(id)` (new, `js/village-state.js`): `lv = min(G.upgrades[b.up] || 0, 3)` for a house with `up`, else 0; returns `v-<id>-<n>` for the highest
  `n <= lv` in `VLEVEL_ART[id]`, else `b.img`. Use it everywhere the map or a house page shows the house:
  `villageHouseHTML` (`js/village.js` line ~42), the house page head in `villageModal` (line ~130), and `villageWindowsHTML` (windows per picture, below).
  The Build tray and Notice Board tiles keep `b.img` (the plan/icon of the house).
- **Windows:** `VWIN` (`js/village-art.js`) gets one entry per level picture, keyed `<id>-<n>` (e.g. `tavern-2`), and `villageWindowsHTML` looks up
  the key of the picture actually shown. Measure them with the new `tools/winfind.py` (step 4).
- **Kept positions:** door (`VDOOR_X`), chimney smoke (`VSMOKE`), the Blacksmith's forge glow (`.vforge` in `css/village.css`), the Stagecoach's horse and
  waiting travellers (`villageCoachHTML`) and the spots where heroes wait (`villageWaitingHTML`) stay per house, **not** per level. That is why the paintings
  must keep the house's frame (see Art spec). If a painting cannot, give it its own `VDOOR_X`/`VSMOKE` override keyed `<id>-<n>`; the lookups take the
  picture key first, then the house id.
- **Upgrade moment:** when `buyUpgrade` raises a house to a level that has a new picture, the house plays a short warm glow once (CSS class `vh-grow`,
  ~1.2 s, none with Reduced motion). `UI.vGrow = {id, until}` (new UI field), set in `buyUpgrade`, read by `villageHouseHTML` (class only while
  `performance.now() < until`).
- **Preload:** `js/scene-fx.js` (line ~32) preloads every house picture; add each `VLEVEL_ART` file.
- **`npm run check`:** its VWIN check (`tools/check.mjs` section 5d) reads `VBUILD` pictures only. Extend it to read `VLEVEL_ART` too: every listed
  level file must exist, have a `VWIN` entry keyed `<id>-<n>`, and match its aspect ratio.

## Art spec (for the owner's paintings)

- **18 paintings**: six houses × levels 1, 2, 3, each an upgraded version of today's level-0 picture, same style (high 3/4 angle, snowy, warm windows),
  painted on white.
- **Keep the frame**: the same canvas size as today's picture (Stagecoach, Tavern … as in `assets/v-*.webp`: for example `v-tavern` is 504×354), the same
  footprint on the ground, the **door in the same place**, the chimney in the same place (Blacksmith: the forge too; Stagecoach: the stable fence and
  yard where the horse stands). What grows is upward and inward: extra storeys, a new wing on the back, signs, lanterns, banners, better roofs.
- Suggested look per level (the owner can change it): **Stagecoach** — stable lean-to → second coach shed → coaching inn with a lantern arch;
  **Tavern** — painted sign and lanterns → a side annex → a second storey with a balcony; **Blacksmith** — bigger forge hood → a covered workshop
  → stone smithy with two chimneys; **Guild Hall** — banners → a training yard rail → a bell tower; **Abbey** — a bell → a cloister wall → a taller
  tower; **Sanitarium** — a herb garden → a second ward → a stone wing with a chapel window.
- Cut each with `python tools/cutout.py <render> assets/v-<id>-<n>.webp <w> <h>` using the level-0 picture's exact width and height, then check the set
  with `npm run shot -- sprites`.

## Files

| File | Change |
|---|---|
| `dev/types.d.ts` | `Game.stageSeen?: number`; `UIState.vGrow?: {id: string; until: number} \| null` |
| `js/data-tuning.js` | `TUNE.growth` |
| `js/village-state.js` | `villageStage`, `VSTYLE.stage`, `VSTYLE.torchGlow`, `VLEVEL_ART`, `vHouseImg`; `villageSig` stage suffix |
| `js/village-growth.js` (new; after `village-art.js`) | `vTorch`, the stage toast check `villageGrowthCheck()`, the per-picture lookups (`vPicKey`, `vDoorX`, `vSmokeX`) |
| `js/village-deco.js` | `villageDecor` caps and kinds from `VSTYLE.stage`; lamp items draw `vTorch` in the Hamlet; `vDrawPaths` lane surface per stage |
| `js/village-life.js` | walker cap from the stage |
| `js/village.js` | `villageHouseHTML` and `villageModal` use `vHouseImg`; `vh-grow` class; torch glow |
| `js/village-art.js` | `villageWindowsHTML` takes the picture key; `VWIN` entries per level picture |
| `js/village-build.js`, `js/hub-town.js` | call `villageGrowthCheck()` after `villageRaise` / in `buyUpgrade`; `buyUpgrade` sets `UI.vGrow` |
| `js/scene-fx.js` | preload `VLEVEL_ART` files |
| `css/village.css` | `.vh.vh-grow` keyframes (Houses section); `body.reduce-motion .vh.vh-grow{animation:none}` (the game's Reduced-motion setting, as in `css/base.css`) |
| `tools/check.mjs` | section 5d reads `VLEVEL_ART` |
| `tools/winfind.py` (new) | prints a `VWIN` entry for a picture |
| `dev/dev-fixtures.js` | `village` fixture param `stage=0|1|2` (sets charters and upgrade levels to reach that stage) and `lv=N` (every house at level N) |
| `dev/dev-smoke.js` (`smokeVillage`) | steps below |
| `docs/VILLAGE.md` | "Stages and house levels" section; `docs/CODEMAP.md` regenerates in `check` |

## Steps (one commit each)

1. **The stage, no look yet.** `TUNE.growth`, `villageStage`, `G.stageSeen`, `villageGrowthCheck` + toast, fixture param `stage`.
   *Done when* a village smoke step shows: a fresh campaign is stage 0; raising and upgrading to the thresholds gives 1 then 2; demolishing never lowers it;
   the toast comes once per stage and not on load; Blacksmith levels above 3 do not count.
2. **The look per stage.** `VSTYLE.stage`, `vTorch`, fence kinds, lane surface, prop and walker caps, `villageSig` suffix.
   *Done when* `npm run shot -- "?fixture=village&stage=0"`, `stage=1` and `stage=2` show three clearly different villages (stage 1 must look like today:
   compare with a shot taken before the change), and the existing deterministic-decor smoke still passes.
3. **House pictures per level (code, no paintings yet).** `VLEVEL_ART` (empty), `vHouseImg`, picture keys for windows/door/smoke, `vh-grow`, preload,
   `check.mjs` 5d extension.
   *Done when* with `VLEVEL_ART` empty nothing changes on screen; a smoke step with a temporary test entry (e.g. pointing `tavern` level 1 at a copy of
   `v-tavern.webp` made in `.tmp`, or a fake key checked through `vHouseImg` only) proves the fallback: level 2 without a level-2 picture shows level 1;
   `npm run check` errors on a `VLEVEL_ART` file without a `VWIN` entry.
4. **The window tool.** `tools/winfind.py <picture.webp>`: finds the warm lit windows (bright, orange-yellow pixel clusters) and prints
   `<id>:{ar:<w/h>,w:'x,y,r ...'}` in `VWIN`'s format (x, y as % of the picture, r as % of its width, at most 10 windows, largest first).
   *Done when* run on today's `v-tavern.webp`, `v-smith.webp` and `v-guild.webp` it finds windows within about 2% of the existing `VWIN` entries
   (most of them; report the comparison), and needs only `pillow` (plus `numpy`/`scipy` if present, like `tools/cutout.py`).
5. **Paintings, as they arrive.** For each delivered painting: cut it (Art spec), add its level to `VLEVEL_ART`, add its `VWIN` entry with `tools/winfind.py`,
   check with `npm run shot -- sprites` and `npm run shot -- "?fixture=village&lv=<n>"`. One commit per delivered batch. This step waits on the owner;
   steps 1–4 and 6 do not.
6. **Docs.** "Stages and house levels" in `docs/VILLAGE.md` (the stage rule, `VSTYLE.stage`, `VLEVEL_ART`, the art frame rule, `winfind.py`).
   Finish with `npm run verify -- --full`.

## Later (not in this plan)

Levels for Supplies, Graveyard and Notice Board (would need a game rule first); seasons / melting snow by week (already listed in `docs/VILLAGE.md`);
the worksites and their plots are in `docs/PLAN-WORKSITES.md`.
