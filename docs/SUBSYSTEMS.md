# Subsystem rules (read before touching that area)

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
- **Stage, figures and effects:** `paint*`, `press*` (runtime-drawn heroes and foes: `docs/FIGURES.md`), `sprites`, `poses`, `figures`, `plates`, `omens` (shadows of big attacks), `fx-draw` / `fx-shots` / `fx-aura` (how particles, projectiles, slashes and landed
  blows look; `skillElem` = what a skill is made of).
- **Stage, places:** `bg` (entry point: road or estate room), `bg-fx`, `doors` (door art only), `interior*` (Estate rooms below, mine, prison, Summit), `freed` (a rescue is won), `props*` (curio, rest, boss props), `land` (trees and clouds), `exterior*` (the road: sky, road,
  trees, signpost, people, coach, finds, gambles, shrines, life, camp), `camp-art` (`campBake` bakes a prop once and finishes it with brushwork and the figures' light: `paintFinish`; pass lit 0 for snow, ice and light itself), `camp-gather` (how the party
  comes to a camp fire and leaves it: `s.gather`, each hero on his own way and pace, `CAMP_WAY`; anything drawn on a hero at a camp asks `campHeroPos`, not `partyPos`), `lantern-art` (the lantern drawn in the world), `errand`.
- **Expedition:** `expedition.js` map and rooms, `-input` keys and taps, `-walk`, `-curio`, `-errand` (a hero goes up to a thing), `-dark` (what the light shows), `-gate`, `-summit`, `-finish` and `-summary` (the end). *The Mountain Road*: `-exterior` (forward-only travel, two-phase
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
- **Going back is a walk like any other**: each hero turns with the first step of his own the other way (`heroBack`; the same on every screen), never on the spot, squeezed or spun, and never walks backwards; arriving they go a step too far, turn and step up (`summitWalk`, `walkRooms`, `returnWalk`, `errandStepUp`; only the single step back on a phone is taken facing on, legs and all). Those behind set off a little later and stand on the ground until then (`rankGait`); both clearings' signposts slide with the ground (`summitPlace`);
  on the Summit's signpost the way back (`info.back`) is a short dark stub under the ways on, pointing behind the party, and says only "Back" (`summitBackBoard`; owner, 2026-12-29).
  A clearing the party is done with wears a tick on its board, as a room does on its door (`roomDone`, `doneBadge`).
- **Quiet bars** (owner, 2026-12; the whole system: `docs/DESIGN-SYSTEM.md`): top bar and dock, on the road and in the village (`#vdock`), are one flat dark strip each, edge to edge (`--bar-bg`, `--bar-line` where it meets the scene, `--bar-rule` between groups).
  Controls on them are `uiBtn({flat:true})` (`.btn-flat`; an icon over one word: `pouchBtn`): no plate, no frame, no medallion ring. No action is louder than its neighbours: the place's main action (`.act-card.main`:
  Investigate, Loot, Face Them) has gold lettering only, and a frame means "selected" (skill cards). The dock's strip comes and goes with its buttons; a tap on it beside a button does nothing. Fight actions are `combatBelt` (`scene-skillbar`);
  after them come only the items that would help the acting hero now (`combatProvs`), everything carried is listed behind the Bag.
- **Combat**: rank 1 = front. A class has six skills opened by level (`TUNE.combat.skillLevels`, `heroSkills(h)` in `js/skills.js`): three from Level 1, two more at Level 3 and the once-per-fight master at Level 5.
  A hero carries them in four places (`heroPlaces(h)`, the order of the hero page and of the fight): the special and one more always, then two chosen ones (`h.third`, `h.pick`) out of the class's
  `swap` and the later three, changed free on the hero page (`js/village-skills.js`; a set without any attack is refused). Never more than four in a fight (owner, 2026-12-23). Rules in `js/combat-rules.js`: rest (`cd`) and uses per fight (`uses`), combos (`vs`: marked, stunned, bleeding, blighted, under half HP),
  guard, taunt, block, ward, strike back, extra turn, Dazed after a stun; durations count the target's own turns. Every word about a skill (card, preview, hero page) comes from `skillFacts`/`skillTags`, never typed by hand.
  Foes answer the later skills through `TUNE.combat.foeSkill` (`foeSkilled`, in every fight; the difficulty words of Fit do not count it). Enemies use all their skills (`skillsOf`). Big attacks of foes are announced a round ahead by a shadow (`js/combat-foes.js`, drawn by `js/scene-omens.js`, rules in `docs/DESIGN-FOES.md`); in bosses' rooms the plates show every intent, from `nextSkillOf`/`intentOf`, and it must be the skill actually used. Stress goes through `applyStress` (queues resolve checks, flushed by `flushResolves`; outside a fight `addStress` sets `h.breaking` instead, rolled by `settleBreaks` on arriving in a room, crossroads or camp and after a won fight, so resting first does not undo it); an enemy skill's stress is `skillStress(sk)`
  (listed value × `TUNE.stress.enemyMult`; all stress of an expedition is then × `TUNE.stress.roadMult`, and every number on screen goes through `stressRoad`) and reaching max stress goes through `heartAttack(h)` (event on the message panel, 0 HP). Retreat is refused during a fight; use Flee (`TUNE.combat.fleeChance`, `fleeStressOk`; foes you fled heal `fledHeal` of max HP before the rematch, kills stay; a flight falls back to where the party came from, `fleeBack`, and also drops `fleeGoldLoss` = `fleeGoldDrop` of carried gold, at least `fleeGoldMin`, and `fleeTorch` light). **A boss fight (`room.type==='boss'`) cannot be fled** (`isBossFight()`: the button is dimmed, `askFlee`/`fleeCombat` refuse).
- **Stress** (all of it in one place; numbers `TUNE.stress`, code `addStress` in `js/expedition-curio.js`, `applyStress` / `checkResolve` in `js/combat-effects.js`). A second HP bar, 0 to `TUNE.stress.max=200`. **It never falls by itself**: a week, a rest at home or a new
  expedition takes nothing off, only the things listed under Down. That is what makes heroes take turns.
  - **Up, in a fight**: skills of foes (`skillStress`, × `stress.enemyMult`) and the dread attack (`omen.dread`); a crit by a foe (`combat.critHeroStress`, the others `combat.critPartyStress`); every round below Bright (`torch.roundStressLow`, `torch.roundStressDim`,
    `torch.roundStressDark`); reaching Death's Door (`stress.ddEntry`); a hero's death, for all the others (`stress.heroDeathParty`); fleeing (`combat.fleeStressOk`, `combat.fleeStressFail`); an Abusive comrade (`stress.abusiveBark`, `stress.abusiveRefuse`); healing a Paranoid one.
  - **Up, outside a fight**: every step below Bright (`torch.walkStress`), traps, hunger, some curios, some offers of people, the Summit's blizzard (`summit.stormStress`), Retreat (`expedition.retreatStress`). In the village: work at a worksite and some visitors.
  - **What a hero really takes** (`stressFelt`): the amount × `TUNE.stress.roadMult=1.3` × (1 − resistance). Resistance = level (`stress.levelRes` % for each above the first) + quirks, trinkets and virtue, at most `stress.maxRes` %. Work and visitors do not use `roadMult`; relief is never multiplied.
  - **At `TUNE.stress.resolve=100` the hero breaks**, once per expedition: a virtue (`stress.virtueChance`; stress falls to `stress.virtueReset`) or else an affliction (weaker, and may refuse to act). In a fight at once, outside on arriving at the next stop. Who sets out above
    it breaks at the first stress taken. What moods do and how they end: "Quirks and moods" below.
  - **At the maximum the heart gives out** (`heartAttack`): 0 HP, Death's Door, and stress drops to `stress.heartDrop`, so it can happen again.
  - **Down, on the way**: support skills, Pass (`combat.passStressHeal`), a hero's crit on a foe, for the whole party (`combat.critKillStressHeal`; any crit, whatever the name says), a won fight (`expedition.victoryStressHeal`), a camp fire (`exterior.restCalm`), a rest room or lean-to
    (`expedition.restStressHeal`), a Quiet Track (`exterior.quietCalm`), a meal, some curios, the hurdy-gurdy man. All small on purpose: a trip should not rest a hero better than the village.
  - **Down, in the village**: Tavern (a little, the hero stays ready), Abbey (a lot, the hero misses a trip), Sanitarium (cures the affliction and caps the stress), some visitors. Rules and prices: `docs/DESIGN-ECONOMY.md`.
  - **Words and warnings**: "Strained" from `stress.strained`, "Near breaking" from `stress.near`; every number on screen already includes `roadMult` (`stressRoad`). Player's text: `helpNerve` in `js/ui-modal.js`.
- **Saving** (`js/state.js`): `save()` only at a safe point of the game's own flow (a turn done, a room entered, a purchase). Everything from outside it (a setting, a tip, leaving for the title) calls `saveAside()`: in the middle
  of a turn, a walk or a deed it writes only what is not play (`ASIDE`), so closing the game undoes a deed whole, never by half, and nothing is lost or won by leaving. The previous save is kept as `-backup` and read when the save is damaged.
  A new field of `G` gets its default in `normalizeSave`, or an older save lacks it. Checks: `npm run smoke -- save`.
- **Wounds**: whatever changes a hero's most HP (trinket, armour, level, quirk, mood) goes through `keepWounds(h,change)`: the missing HP stay the same, so who was whole stays whole. Harm outside a fight goes through `hurtHero`: it never kills and never lifts who is down.
- **Quirks and moods**: a new hero may bring one quirk of each side; after an expedition a survivor may gain one (`TUNE.expedition.returnQuirkChance`), as from some curios, at most `quirkCap` a side (`addQuirk`). Bad ones leave only at the Sanitarium. A virtue
  ends with the expedition, an idle one too; an affliction stays until it is cured there, or is shaken off on the way home by a hero under 100 stress (`returnAfflictShakeChance`). Saves hold the `key`, the screen asks `quirkName` / `moodName`.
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
  A room has at most `TUNE.expedition.maxDoors=3` ways on besides the one back, and one less where a thing stands (curio, stash, bed, boss): on a phone it takes the place of a door (`genMap`; owner, 2026-12-29).
  Walk = `walkRooms` (`s.transit`: pan, partyX, dark, arrived): out through the door, the room changes in the dark, in from the left. Going back is the mirror of it (owner, 2026-12-29):
  out by the left door, in **from the right** by the door they once left by (`tr.came`), a step too far, turn and step up; the room keeps its own way back, so Back leads on to the entrance.
- **Light is knowledge** (`js/expedition-dark.js`): the light band decides what signposts, Summit clearings and location doors
  read (`signVeil`, `doorSight`, kinds in `darkKind`; boards, planks, plaques, both maps and spoken names all use these), hides foes' intents (`intentVeil`), shrinks scouting (`darkScout`) and, in Pitch Black on
  the road and the Summit, lets a will-o'-wisp lead astray (`strayTarget`). Light changes no damage, accuracy or loot. Rules: `docs/DESIGN-ROAD.md`.
- **Light & dark**: `sceneDarkness` (scene-render.js) lays one offscreen veil over the scene; the lantern's reach shrinks with `EXP.torch`,
  and the signpost lantern and its boards dim with it (`signpostLight`; camps, always-read boards and the one pointed at stay bright; its glass is the party's `lanternGlass`).
  Anything that must stay readable in the dark (lamps, clickable boards/doors/objects, camp fires) calls `sceneLight(x,y,rx,ry,a)` in world
  coords while drawing; figures call `sceneFigureLight` (one pool per side). The lantern (`js/scene-lantern-art.js`: chain, brass, flame) and its glass (`lanternGlass`, four panes = light bands) is
  the light gauge, carried or set down at camp (`lanternBody`); the Light button beside Map (4-pane gauge = band +
  what the light does now, `torchEffects(band)`) opens the lantern panel, which shares the map's `#minimap` panel (`s.lightOpen`, key L).
- **Who stands where in a blow**: whoever struck goes home while the last one he struck falls or a boss rises (`blowOver` -> `strikeHome`), not after the words on
  the screen; the ranks close only when no attacker stands in the way (`ranksWait`). A new rank is `homeX/homeY/homeScale`: figure, size and plate (`plateX`) go
  there together (`unitSmoothState`). A hit's `recoil` stays under a third of a rank. Checks: `npm run smoke -- motion`.
- **A hero's feet in a fight** (`js/scene-footwork.js`): nobody is pushed over the floor as a standing figure. A new rank, a gap that closes, taking up places as a fight begins:
  quick steps ahead, or back with his eyes on the foes (`rankStep`, the walk run from its end); only who is dragged or shoved slides (`u.dragged`). A foe further off than a height
  of his: he winds up on the run (`runMs`, `runUp`: the windup's time is used, so the blow falls no later) and turns to run home (`runHome`), past his place, round with the next step
  and up into the row. Nearer: a lunge, and a step or two back. The legs lie under the strike (`u.act.on`, `pkStrikeAct`). Checks: `npm run smoke -- legs` (it has a GPU of its own).
- **Combat effects as light** (`js/scene-fx-aura.js`): `skillElem` says what a skill is made of; `fxImpact` calls `fxAura(el,unit,dir,k)`, which holds the
  unit for about a second (`FXAURA`: flames, crystals, fumes, a shaft, shades, a cut; `FXAURA_BACK`: its half behind the figure) and leaves a mark on the floor (`fxStain`).
  Auras and flying flasks, orbs and shards are lights (`FX_LIT`: colour, strength, reach): `fxBack` lays them on wall and floor behind the figures and opens the dark (`sceneLight`),
  `fxSpot` gives each figure the strongest one, which the press's shader paints on it (`lit` in `scene-press-gl.js`; the 2D fallback goes without). They show more the less light the party has.
  A crit darkens the backdrop for a blink (`s.critT`), not with reduced motion. A new element: a line in `FX_COL`, `FX_LIT`, `FX_LAST`, `FXAURA`.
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
  class `.low`; the party stands as high as in a fight, so there is room). When the dock's buttons leave no room there (your
  turn) it is a band just above the party's plates (`--msg-y`, `setLayout`; `layoutPortraitRows` keeps the band free). Buttons that rise where
  a message was just read take no taps for 250 ms (`dockHold`). A phone on its side: on the dock in a fight, under the top bar while walking.
  An open map, pack or lantern on a wide screen: an event goes to the dock.
- `showEvent(title,sub,{icon,bad,ms})`: Death's Door, a death, a breakdown, a boss, a camp. Nothing overwrites it. In a fight the turn
  waits for it: `await msgHold()` (`endTurn` does it for Death's Door); a tap, Space, Enter or Esc ends it (on the player's
  turn Space and Enter belong to the skill). With another
  event waiting, in a fight, it makes way after `TUNE.ms.eventQueue`.
- `showGain(title,gainTake(),{story,note})`: what a fight, chest or find gave, one total (`gainLoot` / `gainAdd` collect it). Stays until the
  party moves on (`narrRelease`); the Pack keeps the last one (`EXP.lastGain`).
- `guide` / `tut`: a tip with "Got it"; it also goes when the player moves on (`tipDone`), and in a fight an attack line shows over it. `narrate(text)`: a quiet line of story, in a fight only with `fight=true` (its start, a boss).
  `msgLine(html)`: who attacks whom. `msgNote(text)` / `toast`: the answer to a tap that did nothing, shown at once.
- `hint(howTo(text))`: how to walk and what to tap, only on the first `TUNE.expedition.hintRuns` expeditions. Fights have no hint.
- New text in an expedition: pick one of these, never a new element. Do not add a message for what a number or a frame already shows
  (whose turn, the round, an ordinary hit), what a button already says (what a ride home pays) or the same thing twice (event + story).
- An event says what changed for the player and what to do, in numbers from `TUNE` (Death's Door: chance to die; a boss's turn: what it did);
  plain facts of the road (a ration eaten, hunger) go through `msgNote`, so they show with narration off too.
- Not shown any more, kept in `NARR` / `BARKS` in case they are wanted again: crit, heroCritTaken, dd, afflict, virtue, extVictory lines,
  the crit / dd / saved barks, `extCamp`, `LOCATIONS[].found` and `PLACES[].hunger`.

## Recorded fights (`js/record.js`, `js/record-store.js`, `js/replay.js`; why so: `docs/PLAN-REPLAY.md`)
Every fight is written down and can be watched again from its week's page in the Archive. The same code draws the fight both times.
- **`fate(kind,unit,fn)` is the one door to chance in a fight.** In play it runs `fn` and writes the answer down, in a replay it returns the
  written one. A new random draw in a fight goes through it (final numbers, not dice), else replays drift; a kind whose neutral answer is
  not in `FATE_NONE` gets one there. Same for whom a foe aims at (`fateAim`) and its big attack (`fateCast`). Cosmetic chance (`FR`) stays out.
- **A record** = start state, then acts: rounds (with the whole state once the order is known) and turns (skill and targets, item, move, pass,
  flight; the fates in them). Units by `u.no` (heroes 0-3, foes 10+), all else by key. 5-20 kB. New state of a unit that lasts over a turn
  belongs in `ruleState`, as for a reload: the same shape serves both.
- **`replaying()`** switches off `save`, tips, victory, wipe and flight; the fight runs on copies of `G` and `EXP`. `replaySync` compares each
  round with the written state and corrects it (`RP.drift` counts, 0 as long as the rules are those of the record).
- **Every wait of a fight is `gsleep`, `tween` or `msgHold`**: they belong to the `RP` they began under and never end once it is another one.
  That is how a replay is left or jumps in the middle of a blow; a raw timer would run on into the village.
- **The store** never stops the game: whatever fails, there is no record and no button. Tests and fixtures record nothing without `&record=1`.
- **Two views of one replay.** `RP.mini` (`js/replay-mini.js`): on the page of the week, inside the Archive's window; the canvas has a fixed layout
  (`MINI`, drawn to size by `stageK`), no place, no dock, plain bars (`miniPlate`), and the village's own sound. The village stays on screen under it,
  so whatever is pressed outside the view goes through `replayDrop` first. Enlarge (`replayBig`) runs the same round on the whole stage.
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
