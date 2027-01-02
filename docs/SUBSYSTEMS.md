# Subsystem rules: code and drawing (read before touching that area)

How the *game* works (fights, stress, light, saving, wounds, quirks ...) is in **`docs/RULES.md`**, once. Here: how the code and the picture hold together.

## File roles
Every file with its purpose: `docs/CODEMAP.md` (generated). Here only how they belong together, lower layers first.
- **Base:** `core.js` helpers + the delegated click/keyboard dispatcher; `pictures.js` picture files (`picOf`); `i18n.js` languages. `data*.js`: traits/items (`data.js`), classes, enemies, missions/curios, the words of each
  place (`data-places.js`), prisons, the Summit, narration, tuning constants (`data-tuning.js`). `state.js` save/load, hero model; `skills.js` which skills a hero has and carries; `locations.js`; `archive.js`, `record*.js` what is written down.
- **Screens:** `ui*.js` snow, fullscreen, topbar, widgets, modals, settings; `zoom.js` pinch. `hub*.js` title + house rules (`hub-town`, `hub-roster`, `hub-works`). `village*.js` the map village: `docs/VILLAGE.md`. `embark.js` destination/provisions,
  `embark-party.js` the party of four and its presets, `embark-drag.js`.
- **Stage, the frame** (`scene-*`): `layout` (`L`), `fx` (scene state, tweens, floaters), `render`/`passes` (draw order), `still`/`sheet`/`ahead`/`quality` (what a frame may cost: `docs/PERFORMANCE.md`).
- **Stage, the HUD:** `message` (the one message panel), `hud` (plates in the DOM, minimap), `skillbar` (the fight belt), `lantern` (light button + panel), `ways` (every board, door and trail of the scene as a belt pouch, an icon over the first word
  of its board: `extSignInfo` / `doorWords`; gold and hints stay on the board), `supplies` (the supplies on the same belt, only those that work here, the pack list in the `What you carry` panel and choice cards, `actCard`; icons are the
  shared line set: `provIcon` / `BAR_ICONS` in `ui-widgets`).
- **Stage, figures and effects:** `paint*`, `press*` (the heroes, drawn at runtime; foes are pictures: `docs/FIGURES.md`), `sprites`, `poses`, `figures`, `plates`, `omens` (shadows of big attacks), `fx-draw` / `fx-shots` / `fx-aura` (how particles, projectiles, slashes and landed
  blows look; `skillElem` = what a skill is made of).
- **Stage, places:** `bg` (entry point: road or estate room), `bg-fx`, `doors` (door art only), `interior*` (Estate rooms below, mine, prison, Summit), `freed` (a rescue is won), `props*` (curio, rest, boss props), `land` (trees and clouds), `exterior*` (the road: sky, road,
  trees, signpost, people, coach, finds, gambles, shrines, life, camp), `camp-art` (`campBake` bakes a prop once and finishes it with brushwork and the figures' light: `paintFinish`; pass lit 0 for snow, ice and light itself; an object with a picture in `INK_PROPS`, `js/data-ink.js`, takes that instead: `inkDraw`, `js/scene-ink.js`, `?ink=0` shows it drawn by code), `camp-gather` (how the party
  comes to a camp fire and leaves it: `s.gather`, each hero on his own way and pace, `CAMP_WAY`; anything drawn on a hero at a camp asks `campHeroPos`, not `partyPos`), `lantern-art` (the lantern drawn in the world), `errand`.
- **Expedition:** `expedition.js` map and rooms, `-input` keys and taps, `-walk`, `-curio`, `-errand` (a hero goes up to a thing), `-block` (a blocked way; its picture and cards: `scene-block.js`; how it comes down, each stone cut out of the finished heap along `BLOCK_BITS`: `scene-block-fall.js`; new art for the heap needs new outlines there), `-dark` (what the light shows), `-gate`, `-summit`, `-finish` and `-summary` (the end). *The Mountain Road*: `-exterior` (forward-only travel, two-phase
  `roadLeg`, camp/flare extraction), `-paths` (the stretch between two camps, its ways and turnings, what the lantern shows of it), `-people` (who stands by it and what they offer; drawn by `scene-exterior-people.js`), `-wager` (the gambler's wager), `-camp` (camp
  numbering, scale, pay, `G.path.best`). Maps: `-map` over the country of `-map-land`, `-map-plan` for houses, prisons, mine and Summit.
- **Fight:** `combat.js`, `-rules`, `-actions`, `-effects`, `-foes` (big attacks), `-flow` (turns). `replay*.js`, `skill-show.js`: "Recorded fights" below. `audio*.js`: `docs/SOUND.md`.

## Rules
- **Pinch** (owner, 2026-12-29): it enlarges the stage or the village map, never the page (`js/zoom.js`; `touch-action` on `html`). On the stage it is a CSS transform on `#game` (`LOOK`), so layout and drawing
  know nothing of it; page px become scene px only through `toVirtual`. A drag moves the enlarged stage and presses nothing; walking on and a new fight show it whole (`lookWhole`).
- **Layout**: `PORTRAIT` (phone) stacks the rows vertically; `SHORT` is short landscape. Always check both.
  Staging anchors to a FIXED reference dock (`--dock-ref`), never the live dock
  height: a shorter dock shows painted ground, a taller one overlays the foreground, heroes never jump. An upright phone walks on the lines it fights on (`fightBars`, `layoutPortraitRows`; the room's walls and doors too: `L.walk`, the figure's height while
  walking), so nothing but the figures' size (`L.sprite`) changes when a fight begins (owner, 2026-12), and after a win the party stays where it stands (no `walkIn`). Keep phone docks to 2 rows (walking: the belt, ways on | supplies, is always the bottom row, like the fight belt; the cards for what to do here stand above it; at a camp no taller than ~115 px, or the message panel jumps up over the signpost. A word that does not fit is dropped for its icon, never cut).
- **A phone turned**: the stage is laid out anew at once, also in the middle of a blow (`combatTurned`, `js/scene-layout.js`: figures and numbers move along, the blow
  is hurried to its end); a change of height alone (an address bar) waits for the next turn. An enlarged stage goes back to whole (`js/zoom.js`).
- **Everyone stands on the path** (owner, 2026-12-27): out of doors the road / trail is a band round the line the feet stand on, `pathUp()` above it and `pathDn()` below (`js/scene-layout.js`); on an upright phone a second one runs under
  the foes' row (`EFLOOR`). Whatever paints ground (`extPaintPath`, `sumTrail`) takes its edges from there; signposts, finds and roadside things stand on its far edge, at `vergeY()`, upright on that of the upper path (owner, 2026-12-29: never in the snow below it), and the hero who goes up to one stands in the middle of that path (`objFeetY`; a thing's own line anywhere, indoors too: `objY`). Ground that things stand on scrolls at full speed (`camX`), or they skate.
- **Going back is a walk like any other**: each hero turns with the first step of his own the other way (`heroBack`; the same on every screen), never squeezed or spun; arriving he turns again on his last step, which he sets backwards, and stands there as he will stay (`homeStep`, `TURN_STEP`: `summitWalk`, `walkRooms`, `returnWalk`, the errand, the camp fire, `runHome` in a fight; on a phone the single step back is all last step). Nobody walks past his place to come up to it again (owner, 2027-01-01: that looked weird). Those behind set off a little later and stand on the ground until then (`rankGait`); both clearings' signposts slide with the ground (`summitPlace`);
  on the Summit's signpost the way back (`info.back`) is a short dark stub under the ways on, pointing behind the party, and says only "Back" (`summitBackBoard`; owner, 2026-12-29).
  A clearing the party is done with wears a tick on its board, as a room does on its door (`roomDone`, `doneBadge`).
- **Quiet bars** (owner, 2026-12; the whole system: `docs/DESIGN-SYSTEM.md`): top bar and dock, on the road and in the village (`#vdock`), are one flat strip each, edge to edge (see-through `--bar-glass` over the live scene, solid `--bar-bg` in the village; `--bar-line` where it meets the scene, `--bar-rule` between groups).
  Controls on them are `uiBtn({flat:true})` (`.btn-flat`; an icon over one word: `pouchBtn`): no plate, no frame, no medallion ring. No action is louder than its neighbours: the place's main action (`.act-card.main`:
  Investigate, Loot, Face them) has gold lettering only, and a frame means "selected" (skill cards). The dock's strip comes and goes with its buttons; a tap on it beside a button does nothing. Fight actions are `combatBelt` (`scene-skillbar`);
  after them come only the items of use now (`combatProvs`: the bandage or antivenom the acting hero needs, oil while the light is not full), everything carried is listed behind the Pack.
- **Combat code** (rules: RULES 9, 20, 21): what a skill does is in `js/combat-rules.js`; every word about a skill (card, preview, hero page) comes from `skillFacts` / `skillTags`, never typed by hand. In the rooms of bosses and captors, and on the White Alpha anywhere, the plates show every intent, from `nextSkillOf` / `intentOf`, and it must be the skill
  really used. In a fight stress goes through `applyStress` (queues the breaking checks, `flushResolves` runs them), outside through `addStress` (sets `h.breaking`, rolled by `settleBreaks` at the next stop); every number of stress on screen goes through `stressRoad`. Refusals live in one place: `isBossFight()` dims Flee, and `askFlee` / `fleeCombat` refuse.
- **Saving code** (rules: RULES 24): `save()` only at a safe point of the game's own flow (a turn done, a room entered, a purchase). Everything from outside it (a setting, a tip, leaving for the title) calls `saveAside()`: in the middle of a turn, a walk or a deed it writes only what is not play (`ASIDE`),
  so closing the game undoes a deed whole, never by half. A new field of `G` gets its default in `normalizeSave`, or an older save lacks it. Checks: `npm run smoke -- save`.
- **HP outside `damageUnit`**: whatever changes a hero's most HP goes through `keepWounds(h,change)`, harm outside a fight through `hurtHero`. Saves hold the `key` of a quirk or mood, the screen asks `quirkName` / `moodName`.
- **Trees and clouds outdoors, the leaves of the estate's doors**: pictures made with Blender (`js/scene-land.js`, `doorLeaves`); how they are made and why they are kept so quiet: `docs/LAND-ART.md`.
- **Canvas**: draw order matters; nameplates are queued in `s._plateQ` and drawn last. What stands still is painted once and copied (`bgLayers`, `still`, `strip`, `softGlow`), figures are posed live on the GPU (`scene-press.js`): **which tool for what, and the budgets: `docs/PERFORMANCE.md`**. Do not allocate per frame in hot loops.
- **Mine chambers** (`scene-interior-mine.js` + `-mine-decor.js`, props `scene-props-mine.js`) use the estate's model below with their own looks (`mineLook`: adit,
  drift, stope, orevault, chapel, sump, wheel). `mineOn()` switches wall, floor, doorways and front layer. `INT_PAL[look].wet` = share of floor under water:
  `minePool` bakes the mirrored wall, `mineWater` draws it in swaying strips with lamp light and drips; `mineWheel` turns until the boss is dead.
- **Estate rooms** (`scene-interior*.js`; no paintings): `intGeo()` is the one perspective model. A plane at depth `s` (1 = back wall, `sF` = party line)
  moves with the camera pan by `spread(s)/spread(sF)`, so wall, side walls, floor, furniture and doors can never drift apart. Order: night outside the
  windows, back wall (windows are real holes), floor, side walls, doors, candle flames, wreckage, moonbeams | object, signs, heroes | pillars, doorway dark.
  Art is baked per room (`intRoomArt`, LRU; the neighbours are painted ahead: `intAhead`, `scene-ahead.js`). What hangs between the doors: `intPlan`; looks: `intLook`, colours and wall/floor
  kind `INT_PAL`, furniture `INT_ROOMS` (scene-interior-rooms.js). Entrance = hall, battle = gallery, curio = library, treasure = vault, rest = servants,
  empty = empty, boss = steward. **Prisons** (every `captive` mission, `prisonOn`): `scene-interior-prison.js`, looks `<place>-<room>` made from `PRISON_ROOMS` x `PRISON_STONE`. New furniture: a draw function + its key in `INT_PIECES` / `INT_FLOOR_PIECES`. `EXP.lookSeed` varies the decoration per run.
  Doors (`intDoors(room, back)`): **the way back (`EXP.prevRoom`: the room this one was entered from on the way in, `intBackAfter`) is always the left wall's door, behind the party; on phones top row, far left, never
  in the heroes' row** (owner's rule). The others are ahead: back wall, the last one in the right wall on landscape. Closed = unexplored, ajar = visited.
  How many doors a room may have: RULES 19. One less where a thing stands, because on a phone it takes the place of a door (`genMap`; owner, 2026-12-29).
  Walk = `walkRooms` (`s.transit`: pan, partyX, dark, arrived): out through the door, the room changes in the dark, in from the left. Going back is the mirror of it (owner, 2026-12-29):
  out by the left door, in **from the right** by the door they once left by (`tr.came`), which falls shut behind them; the room keeps its own way back, so Back leads on to the entrance.
- **Foes in sight** (`js/scene-foes-ahead.js`): `foesAwait` makes them when the last part of the walk begins (`scene().foesAhead`), `foesAheadPlace` lets the fight's own layout place and size them (`L.fight`: upright the walk draws larger), so nothing moves when
  `enterRoomCombat` takes them over (`foesSeen`). They slide with the ground like the signpost; `drawHeldPost` keeps that one on stage in the fight, stepped back as for an errand (`doorRec`), only darker. A board without its words is plain wood: no camp gold, no claws (`read` in `drawSignBoard`).
- **What the dark hides** (rules: RULES 12; `js/expedition-dark.js`): signposts, Summit clearings, doors, planks, plaques, both maps and spoken names all ask `signVeil`, `doorSight` and `darkKind`; foes' intents ask `intentVeil`. A new board or label asks them too, or it gives away what the dark should hide.
- **Light & dark**: `sceneDarkness` (scene-render.js) lays one offscreen veil over the scene; the lantern's reach shrinks with `EXP.torch`,
  and the signpost lantern and its boards dim with it (`signpostLight`; camps, always-read boards and the one pointed at stay bright; its glass is the party's `lanternGlass`).
  Anything that must stay readable in the dark (lamps, clickable boards/doors/objects, camp fires) calls `sceneLight(x,y,rx,ry,a)` in world
  coords while drawing; figures call `sceneFigureLight` (one pool per side, one more for a hero on an errand). The lantern (`js/scene-lantern-art.js`: chain, flame; its brass is a picture the file fetches itself, as the loading screen draws it first) and its glass (`lanternGlass`, four panes = light bands) is
  the light gauge, carried or set down at camp (`lanternBody`); the Light button beside Map (4-pane gauge = band +
  what the light does now, `torchEffects(band)`) opens the lantern panel, which shares the map's `#minimap` panel (`s.lightOpen`, key L).
- **Who stands where in a blow**: whoever struck goes home while the last one he struck falls or a boss rises (`blowOver` -> `strikeHome`), not after the words on
  the screen; the ranks close only when no attacker stands in the way (`ranksWait`). A new rank is `homeX/homeY/homeScale`: figure, size and plate (`plateX`) go
  there together (`unitSmoothState`). A hit's `recoil` is at most .36 of a rank. Checks: `npm run smoke -- motion`.
- **A hero's feet in a fight** (`js/scene-footwork.js`): nobody is pushed over the floor as a standing figure. A new rank, a gap that closes, taking up places as a fight begins:
  quick steps ahead, or back with his eyes on the foes (`rankStep`, the walk run from its end); only who is dragged or shoved slides (`u.dragged`). A foe further off than a height
  of his: he winds up on the run (`runMs`, `runUp`: the windup's time is used, so the blow falls no later) and turns to run home (`runHome`), round again
  on his last step, which he sets backwards into the row (never past his place). Nearer: a lunge, and a step or two back. The legs lie under the strike (`u.act.on`, `pkStrikeAct`). Checks: `npm run smoke -- legs` (it has a GPU of its own).
- **Combat effects as light** (`js/scene-fx-aura.js`): `skillElem` says what a skill is made of; `fxImpact` calls `fxAura(el,unit,dir,k)`, which holds the
  unit for about a second (`FXAURA`: flames, crystals, fumes, a shaft, shades, a cut; `FXAURA_BACK`: its half behind the figure) and leaves a mark on the floor (`fxStain`).
  Auras and flying flasks, orbs and shards are lights (`FX_LIT`: colour, strength, reach): `fxBack` lays them on wall and floor behind the figures and opens the dark (`sceneLight`),
  `fxSpot` gives each figure the strongest one, which the press's shader paints on it (`lit` in `scene-press-gl.js`; the 2D fallback goes without). They show more the less light the party has.
  A crit darkens the backdrop for a blink (`s.critT`), not with reduced motion. A new element: a line in `FX_COL`, `FX_LIT`, `FX_LAST`, `FXAURA`.
- **Errand** (curio / stash): one random hero walks up to the object, takes the outcome, walks home. Its state is `scene().errand` (`{id,u,dir}` and the helpers `gait`, `foot`, `stuck`)
  (u 0..1 along his route, dir 1/-1/0), owned by `expedition-errand.js` (`errandOut` starts him WITH the party's short step, `errandReturn` runs
  with `returnWalk`). Where he is drawn is never stored: `errandPose(i,u,dir)` (scene-errand.js) recomputes it each frame from the live layout, so
  resize / rotation cannot strand him. Portrait route = out along the front row, through the right edge into the upper row's left edge (a portal: two
  parts while he straddles it, never fully hidden). He stands left of the object, feet on its ground line: each drawer publishes `s.objFoot` via
  `setObjFoot` from the `FOOT_EXT` / `FOOT_ROOM` left-edge tables (`check` fails when an object kind has no entry; the smoke step re-measures the art).
  The party holds its places (the gap stays open) and the hand lantern travels with its bearer. Tuning: `TUNE.errand`. Recede of doors / signpost
  is `approachRecede(s)` (from the live offsets, same tuning as the step). `errandHeal` drops an errand nobody owns. Fixtures: `?fixture=curio&hero=N&curio=N`, `?fixture=stash`.

## Messages (one panel)
Owner's rule: **one panel, one message at a time.** Every sentence of an expedition goes through `#msg`
(`js/scene-message.js`); the dock holds only controls, figures carry only numbers and states (no skill names, barks or sentences as floaters; the exceptions: a trap's warning, the name of a quirk gained or lost, "Party recovers").
- Look: a notice strip from edge to edge (`docs/DESIGN-SYSTEM.md`), glass like the bars, denser where it lies over figures. Place: hanging from
  the top bar on wide screens; on upright phones standing on the dock, sliding up when buttons come; larger type in a fight when it fits (`msgPlace`: `.low` stands on the dock, `.big` is the larger type, not for loot; the party stands as high as in a fight, so there is room). When the dock's buttons leave no room there (your
  turn) it is a band just above the party's plates (`--msg-y`, `setLayout`; `layoutPortraitRows` keeps the band free). Buttons that rise where
  a message was just read take no taps for 250 ms (`dockHold`). A phone on its side: on the dock in a fight, under the top bar while walking.
  An open map, pack or lantern on a wide screen: an event goes to the dock.
- `showEvent(title,sub,{icon,bad,ms})`: Death's Door, a death, a breakdown, a boss, a camp. Nothing overwrites it. In a fight the turn
  waits for it: `await msgHold()` (`endTurn` does it for Death's Door); a tap, Space, Enter or Esc ends it (on the player's
  turn Space and Enter belong to the skill). With another
  event waiting, in a fight, it makes way after `TUNE.ms.eventQueue`.
- `showGain(title,gainTake(),{story,note})`: what a fight, chest or find gave, one total (`gainLoot` / `gainAdd` collect it). Stays until the
  party moves on or it is tapped away (`narrRelease`, `msgTap`); the Pack keeps the last one (`EXP.lastGain`).
- `guide` / `tut`: a tip with "Got it"; it also goes when the player moves on (`tipDone`), and in a fight an attack line shows over it. `narrate(text)`: a quiet line of story, in a fight only with `fight=true` (its start, a boss).
  `msgLine(html)`: who attacks whom. `msgNote(text)` / `toast`: the answer to a tap that did nothing, shown at once.
- `hint(howTo(text))`: how to walk and what to tap, only on the first `TUNE.expedition.hintRuns` expeditions. Fights have no hint.
- New text in an expedition: pick one of these, never a new element. Do not add a message for what a number or a frame already shows
  (whose turn, the round, an ordinary hit), what a button already says (what a ride home pays) or the same thing twice (event + story).
- An event says what changed for the player and what to do, in numbers from `TUNE` (Death's Door: chance to die; a boss's turn: what it did);
  plain facts of the road (a ration eaten, hunger) go through `msgNote`, so they show with narration off too.
- Not shown any more, kept in `NARR` / `BARKS` in case they are wanted again: crit, heroCritTaken, dd, afflict, virtue and victory with their `ext...` and `mine...` variants,
  all of `BARKS`, `extCamp` (only from the dev menu), `LOCATIONS[].found` and `PLACES[].hunger`.

## The summary (`js/expedition-summary.js`)
One window for every end, of the road and of a place (owner, 2026-12-29). The picture: after a rescue the freed hero before the open cell
with name, class and what they do best; after a beaten boss the painting of the place; else everybody who came home before the place they left (`SUM_ART`;
a dead hero is missing there, a lost party leaves it empty). Under it the quest, the camp or the seal as a headline; the pay in columns; the party in two columns (XP, stress, mood, new quirks); deaths, trinkets, notes and what the storehouse
had no room for stay in sight; where the gold is from, the way walked and the returned pack are folded under Details. On a plain run it fits one screen.
No second window follows in the village: the freed hero walks up the road to the gate fire behind the party (`UI.vReturn`, fifth of `VSEATS`).

## Recorded fights (`js/record.js`, `js/record-store.js`, `js/replay.js`)
Every fight is written down and can be watched again from its week's page in the Archive. The same code draws the fight both times.
- **`fate(kind,unit,fn)` is the one door to chance in a fight.** In play it runs `fn` and writes the answer down, in a replay it returns the
  written one. A new random draw in a fight goes through it (final numbers, not dice), else replays drift; a kind whose neutral answer is
  not in `FATE_NONE` gets one there. Same for whom a foe aims at (`fateAim`) and its big attack (`fateCast`). Cosmetic chance (`FR`) stays out.
- **Outcomes, not dice** (decided 2026-12-28): written random numbers would be smaller, but after any change of balance an old fight would end differently. A skill that is gone plays as a plain blow; a foe, class or quest that is gone means no replay.
  Every record has a version (`REC_V`); one from a newer game is declined (`replayFits`). Whoever raises the number converts the older ones or declines them, never guesses.
- **A record** = start state, then acts: rounds (with the whole state once the order is known) and turns (skill and targets, item, move, pass,
  flight; the fates in them). Units by `u.no` (heroes 0-3, foes 10+), all else by key. 5-20 kB. New state of a unit that lasts over a turn
  belongs in `ruleState`, as for a reload: the same shape serves both.
- **`replaying()`** switches off `save`, tips, victory, wipe and flight; the fight runs on copies of `G` and `EXP`. `replaySync` compares each
  round with the written state and corrects it (`RP.drift` counts, 0 as long as the rules are those of the record).
- **Every wait of a fight is `gsleep`, `tween` or `msgHold`**: they belong to the `RP` they began under and never end once it is another one.
  That is how a replay is left or jumps in the middle of a blow; a raw timer would run on into the village.
- **The store** is keyed by campaign, week and fight (`recKey`), so a week played again from an older save overwrites its own fights; a new campaign clears it (owner). A flight and the return to the same foes are two records.
- **The store** never stops the game: whatever fails, there is no record and no button. Tests and fixtures record nothing without `&record=1`.
- **Two views of one replay.** `RP.mini` (`js/replay-mini.js`): on the page of the week, inside the Archive's window; the canvas has a fixed layout
  (`MINI`, drawn to size by `stageK`), no place, no dock, plain bars (`miniPlate`), and the village's own sound. The village stays on screen under it,
  so whatever is pressed outside the view goes through `replayDrop` first. Enlarge (`replayBig`) runs the same round on the whole stage.
  Before it opens only what it draws is made ready (`miniAhead`: the party and this fight's foes); the big stage is lined up once it plays.
- **The way walked** (`EXP.route`: stops, light, HP, what happened) is kept as number 0 of the week with the rooms and the depths of the camps
  (`WayRecord`). The week's page draws it as a map (`js/village-archive-way.js`; the light on it: `js/village-archive-land.js`): the road through the snow and forest of the road map, to and
  fro from camp to camp; a house, prison, mine or the summit exactly as on its own map (below). The land is painted once, the lantern lights it along the way walked. Every
  fight hangs on its stop. Without it the page lists the fights as before. Pictures: `DEV.demoWay(week,mission,camp,stops,records)` with `&record=1`.
- **The maps of an expedition** (key M, `#minimap`): the Mountain Road in `js/expedition-map*.js`; house, prison, mine and summit in `js/expedition-map-plan.js`.
  `planLay` places the rooms, `planHouse` paints a floor plan (`PLAN_FLOOR`: boards, flagstones, rock), `planRidge` the ridge; `planLight` lights what was
  walked and hangs the lantern where the party is. The painting must never tell what the light does not show: carpets go by the number of a room, the
  marks (`planMark`) by `doorSight`/`darkKind`. The Archive paints with the same functions. A finished picture is hung up as a copy (`mapHang`): Safari shows
  nothing of a canvas that is taken out of the page and put back unchanged.
- **The preview of a skill** (`js/skill-show.js`, the arrow at the end of every skill's row on the hero page) is a record written by hand and played on the same small
  stage (`RP.show`). It reads only the keys of the skill: `showBefore` sets up what the skill waits for (a marked foe, a wounded friend), `showAfter` lets
  those act who show what it leaves behind (a foe strikes the guarded friend, a stunned foe loses its turn). The rules and numbers are the hero's own;
  only chance is kind (`showFate`), and the page says so. A new `fx` key wants a line in both. `npm run sim -- replays --shows` prints what each preview shows.
- Proof: `npm run sim -- replays --n=300` (all classes, foes, bosses; part of `selftest`; `--out=f.json` keeps records for a browser), smoke `replay`. `--reload=.15` closes the game in the middle of
  fights: what the save of a turn (`combatState`) forgets shows up as drift or a missing answer, with its name.
