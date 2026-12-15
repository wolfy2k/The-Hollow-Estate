# Subsystem rules (read before touching that area)

## File roles
- `core.js` helpers + the delegated click/keyboard dispatcher. `data*.js` traits/items (`data.js`), classes (`data-classes.js`), enemies (`data-enemies.js`), missions/curios (`data-missions.js`), narration (`data-narration.js`), tuning constants (`data-tuning.js`). `state.js` save/load, hero model.
- `ui*.js` snow, fullscreen, topbar, modals, settings, tutorial guide. `hub*.js` title + village tabs. `embark.js` party/provisions.
- `scene*.js` layout `L`, scene state, tween/floater/banner fx, HUD/minimap, the lantern button + panel (`scene-lantern`), provisions state for the dock buttons / phone Items dialog (`scene-supplies`), canvas passes (`scene-render`, `scene-passes`, `scene-bg`, `scene-bg-fx`, `scene-sprites`, `scene-figures`, `scene-plates`, `scene-doors`, `scene-props`, `scene-camp-art` (baked camp tents/carriage, live campfire), plus the horizontal exterior parallax renderer & outdoor props in `scene-exterior-sprites`, `scene-exterior`, `scene-exterior-props`, `scene-exterior-finds` (roadside finds: cart, gibbet, woodpile, high seat), `scene-exterior-gambles` (toll bell, scarecrow, ice-fisher's hole), `scene-exterior-camp`).
- `expedition*.js` map, rooms, curios, finish, and endless *The Ještěd Road* exterior (`expedition-exterior.js`: forward-only crossroads, two-phase `roadLeg`, camp/flare extraction, 1-step minimap; `expedition-camp.js`: camp numbering, fight budget, `G.path.best`). `combat*.js` combat rules, turn flow, skills, effects.

## Rules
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
- **Errand** (curio / stash): one random hero walks up to the object, takes the outcome, walks home. State is only `scene().errand = {id,u,dir}`
  (u 0..1 along his route, dir 1/-1/0), owned by `expedition-errand.js` (`errandOut` starts him WITH the party's short step, `errandReturn` runs
  with `returnWalk`). Where he is drawn is never stored: `errandPose(i,u,dir)` (scene-errand.js) recomputes it each frame from the live layout, so
  resize / rotation cannot strand him. Portrait route = out along the front row, through the right edge into the upper row's left edge (a portal: two
  parts while he straddles it, never fully hidden). He stands left of the object, feet on its ground line: each drawer publishes `s.objFoot` via
  `setObjFoot` from the `FOOT_EXT` / `FOOT_ROOM` left-edge tables (`check` fails when an object kind has no entry; the smoke step re-measures the art).
  The party holds its places (the gap stays open) and the hand lantern travels with its bearer. Tuning: `TUNE.errand`. Recede of doors / signpost
  is `approachRecede(s)` (from the live offsets, same tuning as the step). `errandHeal` drops an errand nobody owns. Fixtures: `?fixture=curio&hero=N&curio=N`, `?fixture=stash`.
