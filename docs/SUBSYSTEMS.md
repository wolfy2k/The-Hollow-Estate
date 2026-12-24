# Subsystem rules (read before touching that area)

## File roles
- `core.js` helpers + the delegated click/keyboard dispatcher. `data*.js` traits/items (`data.js`), classes (`data-classes.js`), enemies (`data-enemies.js`), missions/curios (`data-missions.js`), narration (`data-narration.js`), tuning constants (`data-tuning.js`). `state.js` save/load, hero model.
- `ui*.js` snow, fullscreen, topbar, modals, settings, tutorial guide (first steps in the village: `village-guide.js`). `hub*.js` title + village tabs. `embark.js` party/provisions.
- `scene*.js` layout `L`, scene state, tween/floater fx, the message panel (`scene-message`), HUD/minimap, the lantern button + panel (`scene-lantern`), the walking dock's ways on (`scene-ways`: every board, door and trail of the scene as a belt pouch, an icon over the first word of its board: `extSignInfo` / `doorWords`; gold and hints stay on the board), the supplies on the same belt (only those that work here), the pack list in the `What you carry` panel and choice cards (`actCard`) (`scene-supplies`; icons are the shared line set: `provIcon` / `BAR_ICONS` in `ui-widgets`), canvas passes (`scene-render`, `scene-passes`, `scene-bg` (entry point: road or estate room), `scene-bg-fx` (vignette, snow), `scene-sprites`, `scene-figures`, `scene-plates`, `scene-doors` (door art only), `scene-interior*` (the estate rooms, see Estate rooms below), `scene-lantern-art` (the lantern drawn in the world), `scene-paint*` (runtime-drawn heroes and foes; `scene-paint-run` the run), `scene-fx-draw` (how particles, projectiles, slashes, rings and landed blows look; `skillElem` = what a skill is made of), `campBake` in `scene-camp-art` (bakes a prop once and finishes it with brushwork and the figures' light: `paintFinish`; pass lit 0 for snow, ice and light itself), `scene-props`/`scene-props-rooms` (curio, rest, boss props), `scene-camp-art` (baked camp tents/carriage, live campfire), plus the horizontal exterior parallax renderer & outdoor props in `scene-exterior-sprites`, `scene-exterior`, `scene-exterior-props`, `scene-exterior-finds` (roadside finds: cart, gibbet, woodpile, high seat), `scene-exterior-gambles` (toll bell, scarecrow, ice-fisher's hole), `scene-exterior-camp`).
- `expedition*.js` map, rooms, curios, finish, and endless *The Mountain Road* exterior (`expedition-exterior.js`: forward-only crossroads, two-phase `roadLeg`, camp/flare extraction, 1-step minimap; `expedition-wager.js` wagers by the camp fire; `expedition-camp.js`: camp numbering, fight budget, `G.path.best`). `combat*.js` combat rules, turn flow, skills, effects.

## Rules
- **Layout**: `PORTRAIT` (phone) stacks the rows vertically; `SHORT` is short landscape. Always check both.
  Staging anchors to a FIXED reference dock (`--dock-ref`, and `--dock-ref-explore` for phone exploration), never the live dock
  height: a shorter dock shows painted ground, a taller one overlays the foreground, heroes never jump. Keep phone docks to 2 rows (walking: the belt, ways on | supplies, is always the bottom row, like the fight belt; the cards for what to do here stand above it; at a camp no taller than ~115 px, or the message panel jumps up over the signpost. A word that does not fit is dropped for its icon, never cut).
- **Quiet bars** (owner, 2026-12; the whole system: `docs/DESIGN-SYSTEM.md`): top bar and dock, on the road and in the village (`#vdock`), are one flat dark strip each, edge to edge (`--bar-bg`, `--bar-line` where it meets the scene, `--bar-rule` between groups).
  Controls on them are `uiBtn({flat:true})` (`.btn-flat`; an icon over one word: `pouchBtn`): no plate, no frame, no medallion ring. No action is louder than its neighbours: the place's main action (`.act-card.main`:
  Investigate, Loot, Face Them) has gold lettering only, and a frame means "selected" (skill cards). The dock's strip comes and goes with its buttons; a tap on it beside a button does nothing. Fight actions are `combatBelt` (`scene-skillbar`);
  after them come only the items that would help the acting hero now (`combatProvs`), everything carried is listed behind the Bag.
- **Combat**: rank 1 = front. A class has six skills opened by level (`TUNE.combat.skillLevels`, `heroSkills(h)` in `js/skills.js`): three from Level 1 and a fourth at Level 3, one of two; at Level 5 the once-per-fight master skill
  joins that choice (`h.pick`, swapped free on the hero page). Never more than four in a fight (owner, 2026-12-23). Rules in `js/combat-rules.js`: rest (`cd`) and uses per fight (`uses`), combos (`vs`: marked, stunned, bleeding, blighted, under half HP),
  guard, taunt, block, ward, strike back, extra turn, Dazed after a stun; durations count the target's own turns. Every word about a skill (card, preview, hero page) comes from `skillFacts`/`skillTags`, never typed by hand.
  Foes answer the later skills through `TUNE.combat.foeSkill` (`foeSkilled`, in every fight; the difficulty words of Fit do not count it). Enemies use all their skills (`skillsOf`). Big attacks of foes are announced a round ahead by a shadow (`js/combat-foes.js`, drawn by `js/scene-omens.js`, rules in `docs/DESIGN-FOES.md`); in bosses' rooms the plates show every intent, from `nextSkillOf`/`intentOf`, and it must be the skill actually used. Stress goes through `applyStress` (queues resolve checks, flushed by `flushResolves`; outside a fight `addStress` sets `h.breaking` instead, rolled by `settleBreaks` on arriving in a room, crossroads or camp and after a won fight, so resting first does not undo it); an enemy skill's stress is `skillStress(sk)`
  (listed value × `TUNE.stress.enemyMult`, the tooltip uses it too) and reaching max stress goes through `heartAttack(h)` (event on the message panel, 0 HP). Retreat is refused during a fight; use Flee (`TUNE.combat.fleeChance`, `fleeStressOk`; foes you fled heal `fledHeal` of max HP before the rematch, kills stay; on the road a successful flight also drops `fleeGoldLoss` = `fleeGoldDrop` of carried gold, at least `fleeGoldMin`, and `fleeTorch` light). **A boss fight (`room.type==='boss'`) cannot be fled** (`isBossFight()`: the button is dimmed, `askFlee`/`fleeCombat` refuse).
- **Canvas**: draw order matters; nameplates are queued in `s._plateQ` and drawn last. Figures are moved live by a skeleton from parts drawn once (`js/scene-puppet.js`, `docs/FIGURES.md`). Do not allocate per frame in hot loops.
- **Speed of the stage** (`js/scene-layers.js`, `js/scene-pace.js`): the scene is drawn every frame, but shapes and gradients that never change are painted into a picture once and laid down after that. Pick the call by what the thing does:
  - it stands (signpost, plate, tent): `layStill`; part of something that turns or leans: `layPart`; its `sig` lists everything its look depends on, never where it stands
  - it scrolls with the road: `layStrip` (screen-wide tiles, the next one painted ahead of need); a ready seamless tile: `layRow`
  - a soft round light, shadow, halo or puff: `layGlow` (never `createRadialGradient` per frame); a wash over the whole stage: `layWash`; a spark: `layDot`
  - many still layers under one another: `layRest` makes them one picture while the camera rests. Nothing that moves, and nothing blended with `screen` over what lies below, may be inside
  - it lives (flame, cloth, water glints, snow, a figure): draw it live, with few paths and no new gradient
  - What a place needs is painted **before** it comes into view, a few ms at a time in idle moments, never in the frame that first shows it: `layAhead` (one picture per idle moment), `rehearse` (draws a place's things once where nobody sees them), `intWant` (a room), `sumWarm` (the summit's next sky band), `figPump` (figures). A painter that takes longer than ~5 ms is a generator that yields.
  - A stage that shifts a little (a fight begins on a phone) asks for nothing new: strips hang on the line their `y` follows, `layNear` keeps a picture painted for a height within 6%, `intArtNow` stretches the room in view to the new lines until the exact one is ready.
  - Never change a canvas and show it in the same frame (`waits` in `npm run perf`): the browser stops to finish it, up to 30 ms on a phone. `ctx.filter` and `shadowBlur` only while preparing a picture. Free big canvases with `width=height=0`.
  - `scene-pace.js` draws at most ~60 pictures a second (every second refresh of a 120 Hz screen) and, when a phone keeps being late, lowers the canvas from 1.5 to 1.25 to 1 pixels per point, then to a steady 30. It is off in the dev harness.
  - The village has no canvas loop: snow, walkers and pulses are CSS/Web animations of `transform`/`opacity`, which run without the page. Animating anything else (`z-index`, `background-position`, a custom property) wakes the whole page 60 times a second.
- **Mine chambers** (`scene-interior-mine.js` + `-mine-decor.js`, props `scene-props-mine.js`) use the estate's model below with their own looks (`mineLook`: adit,
  drift, stope, orevault, chapel, sump, wheel, cavein). `mineOn()` switches wall, floor, doorways and front layer. `INT_PAL[look].wet` = share of floor under water:
  `minePool` bakes the mirrored wall, `mineWater` draws it in swaying strips with lamp light and drips; `mineWheel` turns until the boss is dead.
- **Estate rooms** (`scene-interior*.js`; no paintings): `intGeo()` is the one perspective model. A plane at depth `s` (1 = back wall, `sF` = party line)
  moves with the camera pan by `spread(s)/spread(sF)`, so wall, side walls, floor, furniture and doors can never drift apart. Order: night outside the
  windows, back wall (windows are real holes), floor, side walls, doors, candle flames, wreckage, moonbeams | object, signs, heroes | pillars, doorway dark.
  Art is baked per room (`intRoomJob`, a generator; `intPump` runs it in idle slices: the room the party walks to first (`intWant`), then the neighbours (`intWarm`); `intRoomArt` finishes it on the spot if it is needed now). What hangs between the doors: `intPlan`; looks: `intLook`, colours and wall/floor
  kind `INT_PAL`, furniture `INT_ROOMS` (scene-interior-rooms.js). Entrance = hall, battle = gallery, curio = library, treasure = vault, rest = servants,
  empty = empty, boss = steward, or cellar on the `captive` mission. New furniture: a draw function + its key in `INT_PIECES` / `INT_FLOOR_PIECES`. `EXP.lookSeed` varies the decoration per run.
  Doors (`intDoors(room, back)`): **the room you came from (`EXP.prevRoom`) is always the left wall's door, behind the party; on phones top row, far left, never
  in the heroes' row** (owner's rule). The others are ahead: back wall, the last one in the right wall on landscape. Closed = unexplored, ajar = visited.
  Walk = `walkRooms` (`s.transit`: pan, partyX, dark, arrived): out through the door, the room changes in the dark, in from the left.
- **Light is knowledge** (`js/expedition-dark.js`): the light band decides what signposts, Summit clearings and location doors
  read (`signVeil`, `doorSight`, kinds in `darkKind`; boards, planks, plaques, both maps and spoken names all use these), hides foes' intents (`intentVeil`), shrinks scouting (`darkScout`) and, in Pitch Black on
  the road and the Summit, lets a will-o'-wisp lead astray (`strayTarget`). Light changes no damage, accuracy or loot. Rules: `docs/DESIGN-ROAD.md`.
- **Light & dark**: `sceneDarkness` (scene-render.js) lays one offscreen veil over the scene; the lantern's reach shrinks with `EXP.torch`,
  and the signpost lantern and its boards dim with it (`signpostLight`; camps, always-read boards and the one pointed at stay bright; its glass is the party's `lanternGlass`).
  Anything that must stay readable in the dark (lamps, clickable boards/doors/objects, camp fires) calls `sceneLight(x,y,rx,ry,a)` in world
  coords while drawing; figures call `sceneFigureLight` (one pool per side). The lantern (`js/scene-lantern-art.js`: chain, brass, flame) and its glass (`lanternGlass`, four panes = light bands) is
  the light gauge, carried or set down at camp (`lanternBody`); the Light button beside Map (4-pane gauge = band +
  what the light does now, `torchEffects(band)`) opens the lantern panel, which shares the map's `#minimap` panel (`s.lightOpen`, key L).
- **Errand** (curio / stash): one random hero walks up to the object, takes the outcome, walks home. State is only `scene().errand = {id,u,dir}`
  (u 0..1 along his route, dir 1/-1/0), owned by `expedition-errand.js` (`errandOut` starts him WITH the party's short step, `errandReturn` runs
  with `returnWalk`). Where he is drawn is never stored: `errandPose(i,u,dir)` (scene-errand.js) recomputes it each frame from the live layout, so
  resize / rotation cannot strand him. Portrait route = out along the front row, through the right edge into the upper row's left edge (a portal: two
  parts while he straddles it, never fully hidden). He stands left of the object, feet on its ground line: each drawer publishes `s.objFoot` via
  `setObjFoot` from the `FOOT_EXT` / `FOOT_ROOM` left-edge tables (`check` fails when an object kind has no entry; the smoke step re-measures the art).
  The party holds its places (the gap stays open) and the hand lantern travels with its bearer. Tuning: `TUNE.errand`. Recede of doors / signpost
  is `approachRecede(s)` (from the live offsets, same tuning as the step). `errandHeal` drops an errand nobody owns. Fixtures: `?fixture=curio&hero=N&curio=N`, `?fixture=stash`.

## Messages (one panel)
Owner's rule: **one panel, one message at a time.** Every sentence of an expedition goes through `#msg`
(`js/scene-message.js`); the dock holds only controls, figures carry only numbers and states (no skill names, barks or sentences as floaters).
- Look: a notice strip from edge to edge (`docs/DESIGN-SYSTEM.md`), glass like the bars, denser where it lies over figures. Place: hanging from
  the top bar on wide screens; on upright phones standing on the dock, sliding up when buttons come; larger type in a fight when it fits (`msgPlace`,
  class `.low`; `--dock-ref-explore` keeps the party as high as in a fight so there is room). When the dock's buttons leave no room there (your
  turn) it is a band just above the party's plates (`--msg-y`, `setLayout`; `layoutPortraitCombat` keeps the band free). Buttons that rise where
  a message was just read take no taps for 250 ms (`dockHold`). A phone on its side: on the dock in a fight, under the top bar while walking.
  An open map, pack or lantern on a wide screen: an event goes to the dock.
- `showEvent(title,sub,{icon,bad,ms})`: Death's Door, a death, a breakdown, a boss, a camp. Nothing overwrites it. In a fight the turn
  waits for it: `await msgHold()` (`endTurn` does it for Death's Door); a tap, Space, Enter or Esc ends it (on the player's
  turn Space and Enter belong to the skill). With another
  event waiting, in a fight, it makes way after `TUNE.ms.eventQueue`.
- `showGain(title,gainTake(),{story,note})`: what a fight, chest or find gave, one total (`gainLoot` / `gainAdd` collect it). Stays until the
  party moves on (`narrRelease`); the Pack keeps the last one (`EXP.lastGain`).
- `guide` / `tut`: a tip with "Got it". `narrate(text)`: a quiet line of story, in a fight only with `fight=true` (its start, a boss).
  `msgLine(html)`: who attacks whom. `msgNote(text)` / `toast`: the answer to a tap that did nothing, shown at once.
- `hint(howTo(text))`: how to walk and what to tap, only on the first `TUNE.expedition.hintRuns` expeditions. Fights have no hint.
- New text in an expedition: pick one of these, never a new element. Do not add a message for what a number or a frame already shows
  (whose turn, the round, an ordinary hit), what a button already says (what a ride home pays) or the same thing twice (event + story).
- An event says what changed for the player and what to do, in numbers from `TUNE` (Death's Door: chance to die; a boss's turn: what it did);
  plain facts of the road (a ration eaten, hunger) go through `msgNote`, so they show with narration off too.
- Not shown any more, kept in `NARR` / `BARKS` in case they are wanted again: crit, heroCritTaken, dd, afflict, virtue, extVictory lines,
  the crit / dd / saved barks, `extCamp`, `LOCATIONS[].found` and `PLACES[].hunger`.
