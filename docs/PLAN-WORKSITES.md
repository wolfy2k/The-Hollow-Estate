# Plan: worksites beside the road (first step)

Status (2026-12-21: the road no longer unlocks the sites, there are two plots, see decisions 1 and 3 and `TUNE.works`): **all steps are built (see `git log`), the two paintings included.** Idea and history: `git log`.
The village's own growth (Hamlet / Village / Town) and the pictures for each house level are a **separate plan**: `docs/PLAN-VILLAGE-GROWTH.md`.
The two plans do not depend on each other and can be built in either order.
Every owner decision is written here; an implementing agent should not need to ask anything. All numbers are a first draft and live in
one object (`TUNE.works`), so step 6 can retune them without touching code.

> **Historical plan (everything in it is built).** The rules as they are now: `docs/DESIGN-ECONOMY.md` 4a and `TUNE.works`; the map: `docs/VILLAGE.md`.

## For the implementing agent

- Read first: `CLAUDE.md` (workflow, rules that bite), `docs/VILLAGE.md` (map village), `docs/DESIGN-ECONOMY.md` sections 3–4 (houses, charters).
- Do the steps in order, **one commit per step**, `npm run verify` after each step (not after each edit). Step 6 ends with `npm run verify -- --full`.
- Use `npm run where -- -b <name>` to read a function instead of opening whole files. Shared state shapes: `dev/types.d.ts`.
- **Size budgets** (`npm run check` fails on them): a file may not grow past 350 lines, a function past 60, a line past 140 chars.
  `js/embark.js` is at **348** lines: changes there must not add lines. `js/village-deco.js` (314) and `js/village-pages.js` (316) have
  little room: put new code in the two new files. `hub.js`, `hub-town.js`, `expedition-finish.js`, `state.js`, `ui-widgets.js` and `embark.js`
  have a baseline of wide lines (`tools/size-baseline.json`): no new line there may be over 140 chars.
- House rules that apply: buttons only via `uiBtn` (`js/ui-widgets.js`); every action is `data-act` + `registerFns({...})` at the bottom of
  its file; new state is declared in `dev/types.d.ts` first; no raw `setTimeout` in game flow; cosmetic randomness (decor, figures) uses the
  village RNG (`villageRng`), never `Math.random`; every CSS `font-size` is `calc(Npx*var(--ts,1))`.

## What the player gets

The road shows the way to new work. After reaching camp 3, a marked spot appears in the forest beside the road, just past the Road Gate:
a site for a **Hunter's lodge**. After camp 5, a **Gold mine** can be built too. Building a worksite clears its plot. The player picks a
**work plan** and assigns a hero. Each week that advances, the site delivers its goods by itself and the hero gains stress; the plan ends
by itself after the chosen number of weeks or before the hero's stress passes the chosen line, and the hero comes home. The Notice Board
reports what happened; the site's page keeps a ledger.

## Decisions (owner, 2026-12-20)

| # | Decision |
|---|---|
| 1 | ~~Unlocked by the road~~ **Changed 2026-12-21:** no camp or village stage unlocks worksites; gold is the only requirement, from the first week. |
| 2 | There is **no separate "clear the forest" step**: building a worksite clears its plot; the clearing is in the price. **Changed 2026-12-24:** a worksite takes the builders one week, in the same queue as houses and upgrades (`docs/VILLAGE.md`, The builders). |
| 3 | **Changed 2026-12-21:** **two plots**, each a 2x2-cell square in the forest north and south of the road just past the Road Gate (`TUNE.works.plots`, `VSTYLE.plots`): the only places a site can stand. The forest is cut round the building when it is built. The house grid `VGRID` does not change. A site can move for free to the other plot (it is cleared then). |
| 4 | The player **picks the plot** when building, like placing a house (pick in the tray, then tap a marked plot). |
| 5 | Worksites are **painted cut-outs** like the houses (`assets/v-lodge.webp`, `assets/v-goldmine.webp`: **not** `v-mine`, that is the Drowned Mine location's art). **The owner provided the paintings** (in since 2026-12-22). |
| 6 | Worksites keep **no charter**: demolishing and building again pays the full price. |
| 7 | The player picks a **work plan**: *Work* (what), *For* (how long), *Stress limit*. Output is **delivered automatically** (no Collect button). |
| 8 | Both worksites cost **stress only**, never HP. A worker can never reach stress 100 at a worksite. |
| 9 | **Any hero can work** (Level 1 included): **experience** sets output and stress (table below). No "Level 2" or "has marched" rule. |
| 10 | Workers gain **no XP** while working. **Changed 2026-12-22:** except at the Veterans' camp, the third site (two plots, so the player picks two of three). |
| 11 | **Nothing on the map** shows output (no coins, sacks or plates on the site). Reports appear only on the **Notice Board** and in the site's ledger. |
| 12 | A worker shows in the Roster, on the hero page (with **Call home**), in the embark list (greyed) and stands by the site on the map. |
| 13 | Old saves are not migrated; a missing field reads as empty (no sites). |
| 14 | **Changed 2026-12-21:** worksites are a **mid-game** purchase, gated by price only: Hunter's lodge **1000g**, Gold mine **1500g** (was 400g from camp 3 / 550g from camp 5). |

Defaults chosen while planning (keep them unless the owner says otherwise): workers may use the Tavern but not the Abbey or Sanitarium;
a full storehouse ends the lodge's plan; worksite gold is not counted in `G.stats.goldEarned`; without a Notice Board the reports are only in
each site's ledger; a worksite can be moved to the other plot for free when it is cleared and empty; a cleared plot stays cleared after
its worksite is demolished.

> **Changed 2026-12-22:** yields doubled, a full larder no longer ends the hunt, and a week at home exists; the lodge brings supplies of four kinds instead of rations, and the Veterans' camp trains heroes: see `docs/DESIGN-ECONOMY.md` 4a and `TUNE.works`; the numbers below are the first draft.

## Numbers (`TUNE.works` in `js/data-tuning.js`)

```js
works:{
 // build price (includes clearing the plot), the camp that must be reached first, the work plans (output and stress for a Level 2 worker)
 sites:{
  lodge:{cost:1000,plans:{game:{food:true,stress:8},pelts:{gold:80,stress:8}}},
  mine:{cost:1500,plans:{seam:{gold:120,stress:8},deep:{gold:180,stress:16}}}},
 // the plots appear on the map once this camp is reached (the first worksite's camp)
 plotsCamp:3,
 // by h.level 0..3 (shown Level 1..4)
 yieldMult:[.5,1,1.25,1.5], stressMult:[2,1,.75,.5], rations:[1,3,4,5],
 // For: weeks (0 = ongoing); Stress limit
 weeks:[1,2,0], stops:{careful:40,steady:60,hard:90}
}
```

- Gold per week = `Math.round(plan.gold * yieldMult[lv])`; rations per week = `rations[lv]` (a table, not a multiplier, so every level differs);
  stress per week = `Math.max(1, Math.round(plan.stress * stressMult[lv] * (1 - workStressRes(h) / 100)))`; the table is without quirks and trinkets.
- Resulting table (Level 1 / 2 / 3 / 4): seam 60 / 120 / 150 / 180g at +16 / +8 / +6 / +4; deep 90 / 180 / 225 / 270g at +32 / +16 / +12 / +8;
  game 1 / 3 / 4 / 5 rations at +16 / +8 / +6 / +4; pelts 40 / 80 / 100 / 120g at the same stress.
- Work stress is added **directly** to `h.stress`. Quirks and worn trinkets with "stress taken" count, for better or worse (owner 2026-12-23; `workStressRes`, cut by at most
  `TUNE.stress.maxRes`, never below 1 a week). `TUNE.stress.levelRes` does not: experience is already in `stressMult`.
- Outputs do **not** scale with `G.path.best` in this step (Tavern prices do, through `reliefMult`, so a worker's upkeep rises late game; step 6 checks it).
- Why these numbers (checked against the tuning, not yet simulated):
  - Best case late game, a Level 4 on *Dig deep*: 270g a week, about a road hero's share (850–1,300g per expedition / 4) but with no XP,
    loot or heirlooms and a weaker party. Both sites together: about 220g a week early, at most about 420g late: under half an expedition.
  - The lodge limits itself: an expedition eats 3–4 rations and the storehouse holds `storeCap('food')` = 8, so surplus ends the plan
    (see below); that is when *Pelts* make sense.
  - *Careful* (40) from stress 0 on the seam lasts 2 weeks at Level 1, 5 at Level 2, 6 at Level 3, 10 at Level 4.
  - Swapping free Level 1 recruits: 120g per two weeks minus the 50g dismissal (`dismissCost`); not worth it.
  - Payback (2026-12-21 prices): the lodge (1000g) about 10-12 weeks; the mine (1500g) about 8 (Dig deep) to 12 weeks at Level 2; a hired Level 3 (`recruitCost` 200g) on the seam
    under 2 weeks (but they take a roster slot).

## Rules

### Plots
- Two plots, index 0 (nearer the gate) and 1. They appear on the map (as marked forest spots) once `pathBest() >= TUNE.works.plotsCamp`.
- Building a worksite on a plot clears it: `G.works.cleared` gets the plot index, and the forest there opens (see Map geometry).
  A cleared plot stays cleared after demolishing.
- The player picks the plot (see Build mode). A worksite can be moved to the other plot when that plot is **cleared and empty**, for free,
  keeping its worker, plan and ledger (moving to an uncleared plot is not offered: clearing is part of building).
- Worksite ids `lodge` and `mine` must not clash with `VBUILD` ids (they do not).

### Worksites
- A worksite can be built when `pathBest() >= sites[id].camp`, it does not stand yet, a plot is free and `G.gold >= cost`.
- Build: pay `cost`, add the plot to `cleared`, add
  `G.works.sites[id] = {plot, plan:<first plan key>, weeks:0, stop:'careful', left:null, total:{gold:0,food:0}, worked:0}`.
  Defaults: the first work plan, *Ongoing*, *Careful*.
- Demolish (Build mode, select the site, Demolish, confirm): the worker is called home, the site and its ledger are deleted, no refund.
  Confirm text: "Pull down the Hunter's lodge? Worksites have no charter: building it again costs 1000g."

### Who can work (`workWhy(h, id)`, '' = allowed; the first matching reason is shown)
1. `h.work` set → "Already at the Gold mine" (the other site's name).
2. `h.resting` → "Resting".
3. `h.affliction` → "Afflicted: treat them first".
4. `restLeavesShort(h)` → the existing `SHORT_WHY` ("Needs four ready heroes to march").
5. `h.stress + weekStress(h, plan) > stops[stop]` → "Stress would pass the limit of 40".
- Any level may work. Assigning sets `h.work = id` and `site.left = weeks || null`.

### What happens each week that advances (`worksWeek()`)
Called from `finishExpedition` right after `G.week++` (`js/expedition-finish.js`, the line with `G.reliefUsed=...; G.week++`), and from the
dev menu's "next week" (`js/dev-menu.js`, the line with `G.week++`). **Not** called by `finishIdleTrip` ("Turned back": no week passes).
For each site, in plot order:

```text
h = the roster hero with h.work === id
if no h:                       site.last = {week: G.week, idle: true}; continue
lv = h.level; p = plan; s = weekStress(h, p); line = stops[site.stop]
if h.stress + s > line:        end(site, h, 'stop');  continue        // ends BEFORE working: never passes the line
gold = p.gold ? round(p.gold * yieldMult[lv]) : 0
food = p.food ? rations[lv] : 0
give = 0
if food:
  room = storeCap('food') - (G.store.food || 0)
  if room <= 0:                end(site, h, 'full');  continue        // nothing to do, no stress
  give = min(food, room)
h.stress += s; G.gold += gold; G.store.food = (G.store.food || 0) + give
site.total.gold += gold; site.total.food += give; site.worked++
site.last = {week: G.week, gold, food: give}
if food and give < food:       end(site, h, 'full')                   // delivered what fitted, then home
else if site.left != null and --site.left <= 0: end(site, h, 'weeks')
```

- `end(site, h, why)`: `h.work = null`; `site.left = null`; if `site.last` is not from this week it is first set to `{week: G.week}`; then
  `site.last.home = {id: h.id, name: h.name, stress: round(h.stress), why}` (`why`: `stop` = reached the stress line, `weeks` = plan
  finished, `full` = storehouse full). The site keeps its plan settings and waits for a new worker.
- A dead hero cannot be a worker (workers never march), so wipes need no cleanup. A worker cannot be dismissed (rule below).
- Gold from worksites is **not** added to `G.stats.goldEarned` (that counts expedition gold).

### Changing things
- *Work*, *For*, *Stress limit* can be changed any time, free, on the site's page. *Work* and *Stress limit* apply from the next week;
  changing *For* while a hero works restarts the count (`left = weeks || null`). If the new *Stress limit* is already passed, the plan ends next week.
- **Call home** (`workRecall(heroId)`): any time, free; the hero is ready to march the same week; `site.left = null`.

### Interactions with existing systems
| System | Rule | Code |
|---|---|---|
| Ready to march | `heroReady(h)` = `!h.resting && !h.work` replaces "not resting" wherever it means available | see "One helper" |
| Four-ready guard | posting a worker uses `restLeavesShort` (now counted with `heroReady`) | `js/hub-town.js` |
| Tavern | workers may drink (keeps them working) | no change (`reliefWhy` only refuses resting heroes) |
| Abbey | refused for a worker: "At work: call them home first" | `reliefWhy` in `js/hub-town.js` |
| Sanitarium | refused for a worker (same reason) | `sanPay`, the candidate lists in `js/hub-town.js` (lines ~39/46), the row `off` in `pageSanitarium` |
| Dismiss | disabled for a worker: "Call them home first" | `heroDismissHTML` (`js/village-roster.js`), guard in `dismissYes` (`js/hub-roster.js`) |
| XP / levels | workers gain none (XP is only given in `finishHeroRows`, to survivors); a pending level-up can still be raised in the Roster and counts from the next week | no change |
| Weekly reset | `h.tavernUsed` and `h.resting` reset as today; `h.work` is untouched | no change |
| Roster cap | a worker stays in `G.roster` and counts against `rosterCap()` | no change |
| Wipe | workers are at home and survive; if fewer than four are then ready, the player calls a worker home | no change |

## Interface

### Build mode tray (`villageTrayHTML`, `js/village-build.js`)
After the house rows, one row per worksite, built in `village-works.js` (`worksTrayHTML()`, appended by `villageTrayHTML`), in the same `.vplan` style.
Rows show only once the plots are on the map (`pathBest() >= plotsCamp`):
- "Built" if standing; locked "Reach camp 5" (mine before camp 5), "No free plot", or "Need 120g more"; else its price,
  `data-act="villagePick" data-a1="<id>"` (the existing pick action gets a worksite branch).
- Picking sets `UI.vPlace = id` and lights up the free plots (`.vplot` buttons); tapping one (`data-act="worksPlot" data-a1="<plot>"`) pays,
  clears the plot and builds there (`SFX.bell`, toast "The Hunter's lodge stands beside the road. Open it to give it work.").
  Cancel and Esc work as for houses (`villageCancelPlace`); the gold is paid only on the tap.
- **Moving:** in Build mode, select a worksite (tap it); the other plot lights up if it is cleared and empty; tapping it moves the site.
  Worksites are not dragged (houses keep drag & drop; `vDrop` ignores worksites).
- Status line texts (the line above the Build dock): "Pick a plot beside the road" while placing; "Tap the other plot to move the Gold mine"
  while a worksite is selected and a move is possible.

### Map (`js/village-works.js`, rendered from `renderVillage` next to the location buttons)
- **Unbuilt plot**: plain forest, no marker (changed 2026-12-21: no stake, no sign). It only shows as a lit square while placing or moving.
- **Lit plot** (`.vplot`, only while placing or moving a worksite): "Build here" / "Move here", aria with the plot number.
- **Worksite** (built): button `.vws` like `.vloc`: its art and a label plate with **only the name** (no output, no worker count),
  `data-act="villageWorksite" data-a1="<id>"`. In Build mode a tap selects it (`UI.vSel = id`) so Demolish works (`villageDemolishAsk`
  gets a worksite branch).
- **Cleared empty plot**: the small clearing only (no wall: the site is a remote workplace among the trees); nothing clickable outside placing/moving.
- **Worker figure**: `villageHeroSVG(h.cls)` standing beside the site (like `villageWaitingHTML`), tap = `heroDetail` (hero page). Hidden in Build mode.
- Strollers: `village-folk.js` uses `heroReady`, so workers do not walk around.

### Worksite page (modal, `pageWorksite(id)`)
- Opened by `villageWorksite(id)`; modal root `<div class="vmodal" data-vh="ws:<id>">` so `villageRefreshModal` can redraw it
  (add a branch for keys starting with `ws:`; close the modal if the site no longer stands).
- Top to bottom: head (art + name); one-line about; **ledger** chips (`pgChips`): "Last week: 120g" / "Last week: 3 rations" /
  "Last week: idle", "In total: 1,200g" (lodge: "In total: 36 rations · 140g"), "Weeks worked: 10"; three rows of choice buttons
  (`uiBtn` with `pressed` on the current one): **Work** (each button shows what it makes at the current worker's level, or for the best hero who
  can go when nobody works (`worksBest`, said in a note under the row), and its stress, e.g. "Work the seam · 120g · +8"), **For** (*1 week*, *2 weeks*, *Ongoing*),
  **Stress limit** (*Careful* up to 40, *Steady* 60, *Hard* 90) with one sentence under it saying what For and the limit do together
  (`worksPlanText`; the hero comes home at whichever comes first). A new site shows no ledger. Every hero row says when that hero would
  come home and why (`workStay`, tested against the real weeks). Then the
  **worker** row (`pgRow`: portrait, `pgStress` bar, a week's yield, when they come home, **Call home**); with nobody working, a **list of heroes** (`pgList` of `pgRow`)
  with **Assign** or `pgOffBtn` with the `workWhy` reason, ready heroes first.

### Roster, hero page, embark
- `heroTags(h)` (`js/ui-widgets.js`): `<span class="tag">⚒ Gold mine</span>` for a worker (shown wherever tags are, embark included).
- `conditionOf(h)`: `['rest', '⚒ At the Gold mine']` after the affliction check and before resting (reuses the `rest` style: no new CSS).
- `rosListRow` (`js/village-roster.js`): the same tag where "Resting" shows today.
- Hero page (`heroPageHTML`): a row before `heroDismissHTML`, built like it: "Working at the Gold mine · Work the seam · Home after 1 week"
  with **Call home** (`workRecall`) and **Open the mine** (`villageWorksite`).
- Embark list (`js/embark.js`): `heroReady` instead of `!h.resting`; workers appear in the greyed list after resting heroes; the count reads
  "N ready · M away" (edit the existing text, no new lines).

### Notice Board (`villageNeeds`, `js/hub.js`)
`worksNeeds()` (from `village-works.js`) joins the list after `needsHouses`. One tile per worksite, `k` = site id, art = site art:
- built: action `villageWorksite`; lines "Paid **120g** last week" / "Brought **3 rations**" when `last.week === G.week` and something was
  delivered; "**Mira** came home: stress limit reached (38)" / "…: plan finished" / "…: storehouse full" when `last.home` is from this week;
  "Idle: assign a hero" when nobody works there;
- unlocked but not built: action `hubBuild`; line "A site outside the village: 1000g" (only while it can be afforded, like `needsHouses` does for houses).
The Notice Board is a house (150g) and shows nothing until it is raised; the reports are then still in each site's ledger. That is
intended (one more reason to raise the board), not a gap.

## New state (declare in `dev/types.d.ts` first)

```ts
// in interface Hero
/** Worksite id the hero works at (a G.works.sites key); null/absent = not working. */
work?: string | null;
// in interface Game
/** Worksites beside the road (docs/PLAN-WORKSITES.md): cleared plot indices and each standing worksite by id. */
works?: { cleared: number[]; sites: Record<string, WorkSite> };
// new
interface WorkSite {
  plot: number; plan: string; weeks: number; stop: string; left: number | null;
  total: { gold: number; food: number }; worked: number;
  last?: { week: number; gold?: number; food?: number; idle?: boolean;
    home?: { id: string; name: string; stress: number; why: 'stop' | 'weeks' | 'full' } };
}
```

- `freshGame` (`js/state.js`) adds `works:{cleared:[],sites:{}}`.
- `normalizeSave` (`js/state.js`) repairs: missing or broken `works` → `{cleared:[],sites:{}}`; unknown site ids dropped; a site's plot is
  added to `cleared` if missing; an unknown plan key gets the first plan; `h.work` pointing at a site that does not stand is cleared.
- `worksData()` (`hub-works.js`) returns `G.works`, creating the empty value if missing (fixtures, hand-edited saves).

## One helper for "ready"

`heroReady(h)` in `js/state.js`: `return !h.resting && !h.work;`. Replace every "not resting = available" test:
`js/embark.js` lines ~9, 13, 19, 203–204, 211 (`off`); `js/hub.js` `villageNeeds` (`ready`); `js/village-state.js` `villageSub` (`ready`);
`js/hub-town.js` `restLeavesShort` (the early return becomes `if(!heroReady(h))return false;`, and the count) and the Sanitarium candidate
lists; `js/village-folk.js` strollers (line ~10). Leave alone: the `h.resting=false` resets (`expedition-finish.js`, `dev-menu.js`), the resting
labels in `heroTags`/`conditionOf`, and the word "resting" in comments of `expedition-*`/`scene-*` files (they are about camps, not heroes).

## Map geometry and look

- Plot positions in road coordinates (u along the road, v across it; `vPt` turns them into cells in both orientations), in `VSTYLE.plots`
  (`js/village-state.js`): plot 0 at `u = vCampU(1) + 1.7`, `v = VMID + 3.1` (south/right of the road, opposite the gate campfire);
  plot 1 at `u = vCampU(2) + 1.7`, `v = VMID - 3.1` (north/left). Size and clearing radius like a discovered location (`bw 3.25`, `bh 3.65`,
  `VSTYLE.locClearR`). Camps 1–3 are always on the map (`villageGeo`: `K >= 3`), so both plots always are too. The Estate (camp 5, north)
  does not overlap plot 1. Fine-tune with the first shot in step 2; the smoke invariant guards overlaps.
- Forest: `vClearing` opens a blob at each plot in `G.works.cleared`. This is an allowed exception to "the static world never changes"
  (`docs/VILLAGE.md`): the forest changes only inside a plot, and only when it is cleared; write it there. `villageTerrain`'s cache key gets
  `G.works.cleared.join()`.
- ~~Palisade~~ Dropped 2026-12-21: no wall round a built site.
- ~~Stake~~ Dropped 2026-12-21: an unbuilt plot is plain forest.
- Placement and shapes stay deterministic (seeded with `villageRng`).

## Art (the owner provides, the agent cuts)

- Two paintings in the style of the houses and `v-estate` (high 3/4 angle, snowy, warm windows, painted on white): a **hunter's lodge**
  (log cabin, antlers over the door, pelts on a rack, chimney smoke) and a **gold mine** (timber-framed adit in a rock face, ore cart on rails, lantern).
- Done 2026-12-22. Cut with `python tools/cutout.py --ground <render> assets/v-lodge.webp 560 460` (and the same for `v-goldmine`; `assets/v-mine.webp` is the Drowned Mine and must not be overwritten), check with `npm run shot -- sprites`.
  Window glows: `tools/winfind.py`, entries `lodge` and `goldmine` in `VWIN` (`js/village-art.js`), required by `npm run check`.
- The picture of a site is `WORKSITES[id].img` (`js/hub-works.js`).

## Files

| File | Change |
|---|---|
| `dev/types.d.ts` | `Hero.work`, `Game.works`, `WorkSite` |
| `js/data-tuning.js` | `TUNE.works` |
| `js/state.js` | `heroReady`, `freshGame` field, `normalizeSave` repair |
| `js/hub-works.js` (new; after `hub-town.js` in `index.html`) | `WORKSITES` (id, n, img, about, plan labels), `worksData`, `worksPlotsOpen`, `worksBuildWhy`, `worksBuild(id, plot)`, `worksMove(id, plot)`, `worksDemolish`, `workerAt(id)`, `weekStress`, `weekYield`, `workWhy`, `workAssign`, `workRecall`, `workSet(id, field, value)`, `worksWeek`; `registerFns` for the actions |
| `js/village-works.js` (new; after `village-build.js`) | `vPlotSpots`, `worksMapHTML(geo)` (sites, lit plots while placing/moving, worker figures), `worksPlot(plot)` (build or move there), `worksTrayHTML`, `pageWorksite`, `villageWorksite`, `worksNeeds` (tiles for `villageNeeds`); `registerFns` |
| `js/village-state.js` | `VSTYLE.plots`; `villageSub` uses `heroReady` |
| `js/village-deco.js` | `vClearing` blobs for cleared plots |
| `js/village.js` | `villageGeo` adds plot spots and glows; `renderVillage` adds `worksMapHTML`; terrain cache key; `villageRefreshModal` `ws:` branch |
| `js/village-build.js` | `villageTrayHTML` appends `worksTrayHTML()`; `villagePick` and `villageDemolishAsk` worksite branches; Build-mode tap on a site selects it; status line texts |
| `js/village-folk.js` | `heroReady` for strollers |
| `js/expedition-finish.js` | `worksWeek()` after `G.week++` |
| `js/dev-menu.js` | `worksWeek()` in "next week" |
| `js/hub.js` | `villageNeeds` uses `heroReady` and adds `worksNeeds()` |
| `js/hub-town.js` | `restLeavesShort` and the Sanitarium lists use `heroReady`; the Abbey and Sanitarium refuse workers |
| `js/hub-roster.js` | `dismissYes` refuses a worker |
| `js/ui-widgets.js` | worker tag in `heroTags`, `conditionOf` entry |
| `js/village-pages.js`, `js/village-roster.js` | Sanitarium row `off`; `rosListRow` tag, hero page work row, `heroDismissHTML` disabled for workers |
| `js/embark.js` | `heroReady` (no added lines) |
| `js/scene-fx.js` | add `v-lodge`, `v-goldmine` to the preload list (line ~32) once the files exist |
| `css/village.css` | `.vws`, `.vplot` (next to `.vloc` in "Houses, gate, camps, locations"), worksite page rows (in "House pages") |
| `index.html` | the two `<script>` tags (`check` verifies the wiring) |
| `dev/dev-fixtures.js` | `village` fixture param `works=1` (best camp 5, lodge on plot 0 with a Level 2 worker, mine on plot 1 idle); `place=lodge` works for worksites; `modal=ws:<id>` calls `villageWorksite` |
| `dev/dev-checks.js` (`DEV.smokeEconomy`), `dev/dev-smoke.js` (`smokeVillage`) | the steps below |
| `docs/DESIGN-ECONOMY.md`, `docs/VILLAGE.md` (and `docs/CODEMAP.md`, regenerated by `check`) | step 6 |

`tools/verify.mjs` needs no change: its `RULES` already map `js/hub*.js` and `js/village*.js` to the `village` and `economy` suites.

## Steps (one commit each; `npm run verify` after each)

1. **State and rules, no UI.** Types, `TUNE.works`, `heroReady` everywhere listed, `hub-works.js`, `worksWeek` in `finishExpedition` and the
   dev menu, Abbey/Sanitarium/dismiss refusals, `normalizeSave` repair.
   *Done when* a new economy smoke step passes that drives the rules directly: building refused before the site's camp, with no free plot and
   when poor, then allowed; assigning refused for each `workWhy` reason; a week delivers 3 rations at +8 stress (Level 2); Level 1 delivers
   1 ration at +16; *1 week* ends after one week with `why:'weeks'`; each stop line ends the plan **before** it is passed and no worker ever
   exceeds it; a full storehouse delivers what fits, then ends with `why:'full'`; "Turned back" (`finishIdleTrip`) changes nothing; the ledger
   totals match what was delivered; a worker's XP is unchanged; a worker is not offered for the embark party. The `save` suite passes too
   (an old save without `works` loads with no sites).
2. **Plots on the map.** `VSTYLE.plots`, stakes from `plotsCamp`, `vClearing` for cleared plots, terrain cache key.
   *Done when* `smokeVillage` has a step: plots never overlap the gate, the gate campfire, camps 1–5 or any location, in landscape and portrait;
   the forest changes only inside a plot when it is cleared (compare `vForestTrees` before and after); no stakes before camp 3; and
   `npm run shot -- "?fixture=village&works=1"` looks right.
3. **Building worksites.** Tray rows, pick + tap a lit plot, map button, Build-mode select + move to the other cleared plot + Demolish
   (no charter, worker called home).
   *Done when* economy smoke covers the build price (paid only on the plot tap, nothing on Cancel), "No free plot", moving keeps worker and
   ledger, demolish + rebuild paying the full price, and a demolished plot staying cleared; village smoke opens each site page; the fixture's
   `place=lodge` shows the lit plots.
4. **Worksite page and the worker.** Page (ledger, Work / For / Stress limit, worker row, hero list), worker figure, roster tag, condition chip,
   hero page row with Call home, embark greying, Notice Board tiles.
   *Done when* village smoke: every page renders (extend "every village page renders" with both sites); Call home from the hero page frees the hero;
   the Notice Board shows "Paid … last week" after a week; and the shot of `?fixture=village&works=1&modal=ws:lodge` looks right.
5. **Art.** When the owner delivers the two paintings (renders on white): cut them, set `WORKSITES[id].img`, add them to the preload list,
   check with `npm run shot -- sprites`. Until then this step waits; steps 1–4 and 6 do not depend on it.
6. **Balance and docs.** Add worksites to `tools/balance.mjs` (a table of weekly output and weeks-to-stop per plan, level and stop line, from the real
   `TUNE.works`); confirm both sites together stay under half of one expedition's gold at best camp 3, 5 and 10. Write a worksites section in
   `docs/DESIGN-ECONOMY.md` (replacing "Nové budovy se v této fázi nepřidávají") and a "Worksites" section in `docs/VILLAGE.md`
   (including the forest exception). Finish with `npm run verify -- --full`.

## Later (not in this step; see TODO)

More plots further down the road; chandler, stonemason, watchtower (at most three worksites in play); work plans with lasting effects instead
of goods (iron for the Blacksmith, hides for the Tavern); monsters occasionally taking a worksite (the watchtower lowers the chance; the
village itself is never attacked); class bonuses at worksites (only if the sites feel too alike).
