# Dev harness: smoke test, fixtures and headless screenshots

Code: `dev/dev-clock.js` (the clock of the tests), `dev/dev-core.js` (seed, helpers), `dev/dev-fixtures.js`, `dev/dev-smoke.js`, `dev/dev-checks.js`, `dev/dev-compare.js`, `tools/smoke.mjs`, `tools/shot.mjs`, `tools/browser.mjs` (what all tools with a hidden browser share).
The other `dev/dev-*.js` hold the steps of one area each (road, people, wager, mine, summit, works, visits, archive, replay, skills, foes, perf ...).

## Verify (`npm run verify`): the default after an edit
Runs `check` (and `tsc` if a js/dev/ts file changed) plus only the smoke suites mapped to the changed files (`RULES` in `tools/verify.mjs`), in parallel. When to run which: `CLAUDE.md`, workflow 4.
- **What counts as changed**: everything that differs from the files of the last green run, committed or not (`.tmp/verify-green.json`; a commit in between changes nothing).
  With none remembered, or after a pull or push: everything since the last commit shared with `origin/main`. What is pushed counts as tested, hence `--full` before a push. `--base=<ref>` compares with a ref instead.
- **Green stays green**: a suite whose files are the very ones of an earlier green run is not run again (same seed, same game); `--again` runs it all the same. If a file was edited while `verify` ran, nothing is remembered.
- `--quick` (3 to 7 s) starts no browser: types, `check`, the simulator and `tools/quick.mjs`, which runs 139 steps of the suites in Node with a dummy page. They are listed in `tools/quick-steps.json`;
  after adding or renaming a rule step: `node tools/quick.mjs --learn`, and look at the difference. A dummy swallows all it is told, so this is the first look and not the proof.
- `--full` runs all 12 suites (~80 s on the owner's computer, longer in a cloud container), `--dry` prints the plan, extra words name suites to add.
- **used elsewhere** (`tools/uses.mjs`, alone: `npm run uses`): which files outside the change name the functions it edited, gave new arguments or removed, `index.html` and `tools/` included, which `tsc` never reads.
  A new call of an old function is not in it.
- Files used nearly everywhere (`state`, `skills`, `ui-modal`, `ui-widgets`, `data-enemies`, `data-classes` ...) run the suites that lean on them most, not all: what shows only elsewhere is found by `--full`.
  The first rule that matches counts, so a narrow rule stands above a broad one.
- A `js/` file with no rule runs every suite and prints a note; `index.html` with only script lines changed runs `hub` and `exterior`. Editing steps in `dev/dev-smoke.js` or `dev/dev-checks.js`, or one fixture in `dev/dev-fixtures.js`, runs only the parts concerned (`TESTS`); editing the runner or a shared helper there runs every suite (`dev-smoke.js`) or location, control, save and economy (`dev-checks.js`).

## Smoke test (`npm run smoke`)
- Full suite: `npm run smoke` (opens `index.html?dev=1&speed=8&seed=1&smoke=1` in headless Chrome/Edge; prints `SMOKE PASS N/N`).
- Targeted suite/step (one step ~3 s, a suite up to about a minute): `npm run smoke -- <filter>` (e.g. `village`, `visit`, `campaign`, `road`, `locations`, `controls`, `errand`, `saves`, or any step substring).
- `npm run smoke -- perf`: what a frame may cost (budgets: `docs/PERFORMANCE.md`), the pace keeper and, with WebGL, the figure press.
- Flags: `npm run smoke -- <filter> --steps` runs the suite and then lists every step with its seconds (look here first when a suite gets slow; without a filter it runs everything); `--show` keeps a visible window open; `--speed=N` overrides `speed=8`, the most the game takes (`DEV_SPEED`, `js/core.js`).
- `--slow=6` gives the page a sixth of the processor. A step that fails only then would fail now and then on a busy computer: run it so before trusting a new one.
- A run fails when one step gets nowhere for two minutes (it names that step), when its page does not answer for five, or after 15 minutes in all;
  `--slow` stretches them. The message tells which: "the page answers, its step waits" is a fault of the step or the game, "did not answer" a busy computer.
- At most `SLOTS` test browsers (`tools/browser.mjs`: three for every eight threads, four to six) run at once on a computer, whoever starts them: two chats that test at the same time take turns, a run says
  how long it waited. Before that, two full runs froze each other for up to a minute and steps failed that were fine (2027-01-01).
- WebGL runs on the graphics chip where there is one (Windows, Mac): emulated, one page took all 16 threads of a computer and `frames` 155 s
  instead of 18. `--soft` emulates it all the same, as a cloud container does: try a new perf step with it too.
- Long suites run in parts side by side: `vtown` + `vlife` (village), `hub` + `combat` + `replay` (campaign), `exterior` + `camp` + `ways` + `people` + `wager` (road), `keyboard` + `skills` + `foes` + `motion` + `legs` (control), `ahead` + `frames` + `finds` (perf); `legs`, `ahead` and `frames` always have WebGL (`--gl`). Every part must set out by itself.
- Time runs up to eight times as fast as on the wall (`--rate=8`, with `--sharp` 4; `dev/dev-clock.js`), but never more than 34 ms a frame, and Chrome draws frames as
  fast as it can: the game sees the frames of a busy computer, only sooner. CSS animations are sped up by as much through the DevTools protocol.
  `--show` runs at the pace of the wall. A page opened by hand with `?smoke=` does too.
- Nobody looks at a test, so the stage is drawn without filling in its pixels (`?blind=stage`, `dev/dev-core.js`): every drawing function runs and every call
  can be counted. `PLAIN` suites leave out the village ground too, but for the first time each kind of thing stands on it (`?blind=all`). Not in suites with WebGL, nor with `--show` and `--sharp`.
- Suites that ask what happens and not how it looks (`PLAIN` in `tools/smoke.mjs`) paint the stage at half its sharpness (`?px=.5`); perf and phone runs,
  single steps and `--show` stay sharp, `--sharp` keeps all of them so. A step that reads pixels off the stage would read an empty one: it belongs in a suite with WebGL (`--gl`).
- WebGL is off without `--gl` (`--disable-3d-apis`): cloud containers emulate it on the CPU even with `--disable-gpu`, which cost 40 % of every suite.

### Writing a step that does not fail by chance
With `?smoke=` time passes only while frames are drawn (`dev/dev-clock.js`): a busy computer makes a run slower, not different. Still:
- Wait for what you want to see (`waitFor(() => ...)`) and test its result; a bare `sleep` only where nothing tells when it is done.
- Never measure how long code takes. Count what it does (calls, strokes, boxes) and hold that against a budget.
- Look at a state that ends an animation with `waitFor`, not in the very moment the next thing starts: the two may be a frame apart.
- A frame budget goes through `steady()` (`dev/dev-perf.js`): a cost of every frame is over it in three looks, a picture painted once is not.
- What the game works for in its pauses (a new ground) takes as long as the computer needs, not the clock of the tests: `DEV.waitWork(() => ...)` does that
  work at once and then looks.
- To measure real work (the stats of the dev menu) call `__clockReal(true)` and `__clockReal(false)` in a `finally`: the clock then never stands still and runs as fast as the wall's, not up to eight times as fast.
- Test what the game says or does, not that a window opened: every fixture already proves that. A step that tries dozens of cases sets the state back instead of starting a new campaign for each (`setups`, `dev/dev-works.js`).
- After changing a step, break the game on purpose once and see the step fail.
- A step that watches a short moment (a wind-up) sets `scene().speed = 2` (and puts it back in a `finally`: it outlives the step) and polls every 10 ms: at speed 8 that moment is about one frame long.

## Headless screenshots (`npm run shot`)
- 4-panel Village contact sheet (~6 s, a single view ~2 s; `.tmp/shot-village.webp`): `npm run shot` or `npm run shot -- village`.
- Village sprite cutout contact sheet (`.tmp/shot-sprites.webp`, over `#060b13` + dark checker): `npm run shot -- sprites`.
- Single fixture view: `npm run shot -- "?fixture=village&best=5&estate=1&scroll=far" --size=1280x800 --max=1024 --out=.tmp/road.webp`.
- A bug reported in the Dev menu: `npm run shot -- --bug=<file.json>#<n>` (see *Bug reports* below).

## Balance simulator (`npm run sim`)
Deterministic tables from the real game rules in a Node vm (no browser, no drawing): `npm run sim -- fights` (single fights per party
strength and foe source), `npm run sim -- runs` (camps walked per road run before turning home), `npm run sim -- campaign` (week by
week economy and progress under a stated spending policy; `--vs` compares variants). `npm run verify` runs `npm run sim -- selftest` and `npm run balance`
when a file they load changes. Same command, same numbers. `npm run sim -- report` refreshes the measured tables of `docs/BALANCE-DATA.md`. What it models and how to read it: `docs/BALANCE-TOOLS.md`.

## Frame benchmark on the real GPU
`npm run bench -- fixture=combat fixture=exterior [--thr=6 --size=412x860 --warm=15000 --secs=5 --soft]` opens a **headed** Chrome/Edge (shot and
smoke are headless with `--disable-gpu`, i.e. software raster, which is 10-20x slower and says nothing about a GPU), wraps the canvas passes from
outside and prints the frame interval, long frames and JS ms per pass. An interval equal to the monitor's vsync means the GPU keeps up; `--thr=4..6`
throttles the CPU to approximate a phone. The pace keeper is off with `?seed=`, `?fixture=`, `?smoke=` and `?compare=` (always full sharpness); `&pace=1` turns it on. Do not measure with `getImageData` after each pass: the readback flips the canvas to software.

## Fixture URLs (`?dev=1&speed=4&seed=1&fixture=<name>`)
Code: `dev/dev-fixtures.js`. Every fixture starts a new campaign with a rich village: all houses, 1200g or more, a full storehouse. `hub`, `village` and `embark` also take three flags (`explore`, `combat` and `rescue` only `best`): `&empty=1` keeps the real fresh start, `&store=0..1` fills the shelves to that share, `&best=N` sets the best camp.

**`village`**, by what it sets:
- *How far the campaign is*: `estate=1&done=N` (estate found, N quests counted), `mine=1+N` (mine found, all its quests posted, N done), `week=N`, `gold=N`, `stress=80,40,…` (the roster in order).
- *How big the village is*: `up=0..3` (every house at that level), `levels=N` (N levels handed out one by one), `houses=N` (only the first N, in the usual order of building), `stage=0|1|2` (forces Hamlet, Village, Town), `demolish=abbey,smith`.
- *Work*: `job=smith` (the builders are raising it), `job=up:tavern` (its next level), `job=mine` (that worksite); `works=stakes|1|lodge|mine|veterans` (nothing built; the lodge with a Level 2 worker and an idle mine; that one alone).
- *This week*: `visit=carpenter|monk|thief|family|merchant|dice|soldier|widow|quarter|death|pilgrims|deserter|hunter|tax` (waits, week 9 at least, with what the choice needs), `mood=won|boss|death|lost` (after such a trip), `weekly=snowman:2,crows` (things of the week),
  `rest=abbey,sanitarium` (one hero rests there for each word), `fell=1.4,3.6,estate` (crosses by the road), `dead=N` (N graves), `book=N` (N weeks written down, a dozen foes met; `read=1`: half of it paid for).
- *What is open*: `modal=roster|hero|board|ws:<site>|<house>` (`hero` with `ask=1`: the question before dismissing), `mscroll=N` (scrolls it by N px), `build=1`, `tray=1`, `sel=<house>`, `place=<house or worksite>`, `hint=1` (keeps the first-visit tip), `scroll=home|gate|far|campN|<cells>`, `freeze=1` or `reduce=1` (reduced motion, for shots that must not differ).

**The others:**
- `hub`: `tab=roster|coach|upgrades|relief|graveyard` (opens that page), `estate=1&done=N`, `mine=1+N`.
- `embark`: the Road Gate. `bench=N` (N more heroes), `rest=0,2` (these of the roster rest), `stress=…`, `clear=1` (empty places), `mscroll=N`; and what `hub` takes.
- `explore`: inside a place. `mission=<id>` (ids: `docs/RULES-TABLES.md`, "Places and quests"), `party=alchemist,knight` (the first heroes become these), `mission=medium&asleep=1` (or `coldkeep`: before sleeping foes, the choice open; `foes=a,b`, `torch=N`, `past=1`: already past them).
- `combat`: what `explore` takes and `enemies=hound,ghoul`, `hp=1,.5,.3,1`, `stress=20,75,120,170`, `cls=knight,hussite,nun,witch` (front to back), `level=5` (as shown), `pick=3|4|5` (their fourth skill), `third=3|4|5` (their third),
  `omen=F,H` (foe F, counted from 0, has cast its shadow at hero H), `open=F` (foe F stands open), `sup=F` (foe F is a superior).
- `rescue`: `mission=coldkeep&held=nun`: the last fight of a rescue, just won: the prisoner walks out of the cell (`js/scene-freed.js`), then the summary.
- `curio`: `hero=N&curio=N` (a find in the estate, the choices open); `stash`: `hero=N`; `summary`: the end of a trip.
- `exterior`: the road. `start=N` (camp to set out from), `depth=N` (crossroads), `camp=N` (stands there; a place is found at its camp and shows its sign: 3 the Toll Gaol, 6 the Hollow Estate, 10 the Bridewell, 14 the Drowned Mine, 18 the Cold Keep, 22 the Summit),
  `road=curio|ambush` with `curio=<name>`, `person=gambler|charcoal|wounded|messenger|smuggler|scribe|hurdy|ferry|surgeon|soldier` (stand before them).

## In-game Dev menu (`js/dev-menu.js`, `js/dev-levels.js`, `js/dev-stage.js`)
A floating **Dev** pill (top right, under the top bar and any window head in that corner, every screen) opens a drawer with tabs: *Levels* and *Tools* everywhere, between them the cheats of the screen you are on. Off for players:
**three quick taps on the title in the top bar** (village or expedition) turn it on and off, on the web copy too. Also: on with `?devmenu=1` or **Ctrl+Shift+D**, off with `?devmenu=0` or the drawer's *Hide Dev*. Remembered in localStorage.
It never shows in `?fixture=/?smoke=/?compare=` runs unless the URL also says `devmenu=1`. The open tab is remembered while the page is open.

**Levels** (`js/dev-levels.js`, on every screen, the title and the summary too): your own village and heroes walk straight into any
quest of any place (road, prisons, estate, mine, summit), or onto the road from any camp. Pick the place, tap the quest; the word on
its line says how hard it is for these heroes (Comfortable, Fair, Hard, Brutal).
- The place is found and the quest posted if they were not; a rescue already won holds somebody again; the usual pack is in the storehouse.
- Who goes: the party of the Road Gate (or the one on stage), gaps filled from the roster. *As they are*, *Healed & calm*, or *Strong enough*
  (levels and gear raised until the game calls the quest Fair). *Let me choose at the Road Gate first* opens the Road Gate with the quest picked instead.
- The campaign is kept aside before the first jump (localStorage `hollow-dev-before`): **Undo tests** brings it back exactly, an open expedition
  too; **Keep results** drops the copy. All jumps until then share that one copy: undo before you play on in earnest
  (a bar over the tabs and a dot on the pill say that a copy is kept).

The other tabs, by screen:
- Title, *Start*: quick start into a fully built village.
- Village / Road Gate. *Village*: gold, crests, busts; raise all houses, own all charters, max upgrades, finish the builders' job, fill storehouse, all
  trinkets, read the whole Archive, raise a worksite. *Heroes*: heal & calm, stress, XP, levels, best level & gear, new recruits, discover all heroes,
  hire a class the roster lacks. *World*: next week, unlock camps, discover any place, post every quest, count a boss as beaten (its seal), any visitor.
- Expedition. *Here*, on the road: next camp, next crossroads, ambush now, anybody or any find at the next stop; in a place: the next room of a kind
  (last room, foes, curio, stash, rest, summit cross, White Alpha, weather cross), objective done, reveal map, fight in this room, blizzard now
  (Before the Storm), any curio of the place in this room; both: the light of each band, end the expedition. *Party*: heal, provisions, carried gold,
  the lineup. *Foes*: any four of them, bosses too.
- *Fight* (on your turn): win now, kill one foe, foes to 1 HP, lose (the party dies), a foe casts its shadow, heal, +40 stress (resolve test), light.
- *Tools*: animation speed on expeditions, performance (stats on screen, copy report, start over, a test tone: `js/dev-stats.js`, `js/dev-sound.js`:
  `docs/SOUND.md`; how to read them: `docs/PERFORMANCE.md`), music, delete save, hide.

**Bug reports** (`js/dev-bugs.js`), for whatever is noticed while playing: the **bug** button beside the pill (with the count of bugs not handed over
yet), or **B**, opens the one window, *Bug log*, and the game waits (`stageHeld`, `js/scene-fx.js`). On top the field: Enter or Save keeps the bug and
goes back to the game (Shift+Enter: a new line; Esc leaves). A bug holds its number, the words, date, screen and open window, screen size, settings,
game version, the campaign and run in words, and the state itself. They live in localStorage `hollow-dev-bugs`, never in the save. Below the field the
saved ones, newest first: a tap on the words rewords them, the bin deletes (second tap). **Hand over** saves a JSON file with the states of the bugs
not handed over yet (all, if none is new) to the downloads, copies a readable block per bug that names the file, to paste into a chat, and marks them;
*Clear handed over* removes the marked ones. No screenshot is taken (the canvas cannot be read from `file://`): the picture comes from reopening.
**Opening a bug** (for whoever got the text or the file): `npm run shot -- --bug=<file.json>#<n>` prints the bugs and the facts of number n and writes
`.tmp/shot-bug.webp`: that moment, on a screen of the same size, with the same settings and language. It is `?fixture=bug` with the report put in
`window.__devBug`; add `--eval="<js>"` to look further. What comes back is what closing and reopening the game would give: in a fight the start of that turn
(the live HP, stress and statuses are in the facts), on a walk the last safe point. A question, a story card and the summary are not reopened: their
words are in the report. Animations, weather and the dice from there on differ.

Places, quests, camps, visitors, worksites, people, finds and foes are read from the game's tables: a new one shows up by itself.
Add an action: a function in one of the three files, a key in `DEV_ACTS`, a `[label, key]` in a `devSec` of its tab (`devTabs`); pictures: `devTile`. Checks: `npm run smoke -- "dev menu"`.
