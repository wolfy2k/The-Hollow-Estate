# Map village

The map village is THE village screen (the old classic hub, a painted scene with place buttons and tabs, was removed). It is one
continuous world: the village, the Road Gate and the Mountain Road. For `UI.screen==='hub'` `render()` draws it through `renderVillage()`.
The page is **kept** between two renders (`js/village-keep.js`): the bars, each piece of the map (`villagePieces`) and the people are replaced
only when the text they are made of, or who walks where (`vLifeKey`), is another. Another size or text size builds it anew.
A test that wants a reload sets `_vPage=null` before `render()`.

## What the player sees

- **One world, no seam.** Desktop scrolls to the right, portrait (`innerWidth < innerHeight*.95`) scrolls down. The page itself never
  scrolls. Mouse: wheel scrolls along the road, drag pans the empty map. Touch scrolls natively.
  **Pinch** (two fingers, trackpad, Ctrl + wheel) enlarges the map alone, up to `ZOOM.most` (`js/zoom.js`, owner 2026-12-29: never the whole page).
  It is a CSS transform on `#vworld` (`UI.vZoom`); enlarged (`.vzoom`) the map moves both ways. Px of the scroller are zoomed px: ask `vMapView()`
  for what is in view in the map's own px, never `scrollLeft` directly.
  The world is never shorter than the stage (`need` in `villageGeo`): early on the road runs on into the mist. A landscape stage too low for
  the whole village (`geo.low`, class `vlow`: a phone on its side under a browser bar) also drags up and down.
- **Build grid** (`VGRID` in `village-state.js`; keep it even), houses are 2x2 cells. Everything else (Road Gate strip,
  road centre line `VMID`, clearings, default layout) derives from `VGRID` and `VSTYLE` (`village-state.js`), so changing those constants resizes/retunes the village without hunting through canvas math. A save
  made on another grid size is re-centred on load (`G.village.grid`). Lanes between houses stay open for paths.
- **Phones** (shorter side < `VSTYLE.compactBelow`, 560 px): the snow margin round the grid is cropped from `VMARGIN` to `VSTYLE.compactMargin` cells,
  so the cells (and the grid) are bigger. Only the view changes: the world and its coordinates stay the same, `#vworld` is shifted by
  `--vcrop` (`geo.crop`) and the outer edge is clipped. Portrait cells are fractional so the world fills the width exactly.
- **Name plates:** on desktop a plate sits on the foot of its house; in portrait it hangs on the foot of the picture, half off the lane below it (houses are small there), and is tappable itself.
  Plates let 40 % of the map through (owner 2026-12-29), and **people walk in front of them**: in portrait the plate lies on its house's own layer (`--z`), over everything only where a house stands right below (`.vlow`, `villageLow`).
- **Road Gate** is not a building. It has its own strip beside the grid (1x2 on desktop, east; 2x1 in portrait, below), with its own
  painted high-angle gatehouse art (`v-gate`, `v-gate-port`). No house can cover it; it cannot be moved or demolished. Click = embark.
- **Road:** leaves the gate in one direction. Camps 1..N are laid out without compression (`VSTYLE.campGap` cells apart). Camps beyond the furthest
  reached (`G.path.best`) are shown dimmed and refuse a click. Click a reached camp = embark from there.
- **Locations** (camps: `TUNE.exterior`; data in `LOCATIONS`) stand on the side of the road their `side` says, each with **its own way in** (`VLOC_WAY`, `js/village-ways.js`, owner 2026-12-27: it **leaves from the camp itself**, never from the road before or after it; how far off, the bends, the open ground round it; the Mountain Road swings aside for it, `vRoadSwing`, so there is a wood between them; the forest is cut to the way and stays the same for everybody); the three prisons are smaller (`VLOC_SIZE`; the toll gaol is one small house, so it keeps the scale of the village houses) and change to their `-empty` picture, "cells empty", once won. A discovered one is clickable
  (embark to it); the next undiscovered one appears as a "? ? ?" rumour once it is within reach (`best + 2` camps).
- **Two quiet bars, nothing floating on the map** (owner, 2026-12; the look: `docs/SUBSYSTEMS.md`): `topbar()` above (brand, week, gold/crests/busts with
  spend pops, How to play, Settings, Exit, Fullscreen) and `#vdock` below (`villageBarHTML`): Roster (heroes, ↑N when someone can level up) | Build | Notices
  (once the Notice Board stands; the count is what is new) | Embark (n/4 while fewer than four are ready), a seam, then the jumps. The map stage lies between
  the bars, so nothing is ever hidden under them; in landscape the bar takes the snow under the grid (`tall` in `villageGeo`), not size from the houses. Everything else lives on the houses (text plates such as "3 ARRIVALS", "4 READY") or in modals.
- **House click** opens that house's page in a modal over the map. **Hover** is only a soft glow and a brighter plate: buildings never
  scale and no large boxes appear (the global `button:hover` plate is explicitly cancelled for map pieces).
- **Notice Board** (`villageBoardHTML`, owner 2026-12-26): the narrator line, one line of **Advice** (`boardAdvice`: the first thing that would make the next expedition safer), "Needs you now" (a visitor, urgent tiles), the notices, then "What you can do". No Embark
  of its own: it is in the bar right below.
- **House pages** (owner 2026-12-26): the house's upgrade stands under the facts, above the heroes (the ◆ on the map leads to it). On a phone a hero's name and the button
  share a line. Blacksmith and Guild Hall list heroes in the Roster's order and, from five heroes on, offer the same sorting. Fill says what it costs.
- The plates on the map: names, counts and their sizes stay as they are (owner 2026-12-26); lighter, higher and with people in front of them since 2026-12-29 ("Name plates" above).
- **Quick jumps:** the last two cells of the bar follow the road: ↑ Village / ↓ Camp N (the furthest) in portrait, ← / → in landscape; large text and small sideways phones show the arrows alone. While a window is open their place belongs to Close.
- **Life:** dual curling chimney smoke plumes, breathing forge fire at the Blacksmith, pulsing camp fires, flickering swan-neck street lamps (`villageLampGlows`: a DOM glow and snow pool over each baked lamp), warm light pools under houses and lamps, candle-lit windows (`VWIN` in `village-art.js`: window positions found in the house art),
  gentle nocturnal snowfall across the stage (`villageSnowHTML`), drifting mist and cold haze towards the far end (`villageMistHTML`), and villagers & heroes walking between house doorways (`VDOOR_X`) and the Road Gate along the footpaths (`villageWalkers`, `js/village-life.js`:
  figures in `VWALK_KINDS` — traveller, goodwife with bread basket or lantern, child with trailing scarf, elder with cane, monk with candle or censer, woodcutter with logs or axe, watchman with halberd & lantern — now and then with a child or hound in tow; lantern-, candle- and magic-bearers cast a moving light pool `.vwk-glow` onto the snow; some are mid-stroll immediately on open, up to `villageWalkMax()` at once (by the stage, fewer in a week of grief), none in Build mode), plus the campfire on the snow beside the Road Gate (`V_FIRE`, `villageFireHTML`; its own forest clearing and roadside-prop gap). Your heroes gather at the fire (`villageFireHeroes`): out of the forest on the first visit of a campaign, and after every expedition the surviving party walks up the road from the visible end of the map (`UI.vReturn`, `villageRoadIn`). While no house stands they stay there; once houses stand they warm up 6–9 s, then go through the gate one by one, each to its own house if resting or afflicted, else a random door (`villageFireThenDepart`, `villageDepart`), and a "road continues" fade at the end of the scroll. All of it respects Reduced motion.
- **What people do** (`js/village-doings.js`, owner 2026-12-26): about 6 in 10 who set out (`VDO_SHARE`) have something to do (`VDOES`: weight, people needed, how long, who):
  two meet and talk (then part, or go on together), somebody draws water at the well, reads the Notice Board (not while a visitor waits there), warms up at the gate fire,
  kneels at the graves, the watchman trims a lamp (its light sinks and burns up again), children chase the hound. Each is a walk to a spot (`VDO_SPOTS`), a while standing (`.vdoes .vdo-<kind>`,
  one small `transform` movement) and a walk on to another door; `_vDoAt` keeps two people off one spot, and all count towards `villageWalkMax`. When the village opens,
  two are already talking and one is busy (`villagePeopled`). A new doing: an entry in `VDOES`, its spots in `VDO_SPOTS`, a `.vdo-` movement.
- **Mood after an expedition** (`js/village-mood.js`, owner 2026-12-26): `villageMood()` reads `G.homecoming` (set in `finishExpedition`) and the graveyard, and holds until the next week.
  Came home well: three wait by the road and cheer the party in, the Tavern is heard most. A boss beaten: five wait, a great fire with a crowd burns by the gate all week, the party
  stays longer. Somebody fell: two wait in silence, two mourn at the fresh cross all week, fewer people are out, no children play, more go to the graves, Tavern and anvil are silent.
  A retreat: nobody comes. The greeting plays once (`homecoming.met`) and needs a standing house. No words, nothing floats on the map. Look at one: `?fixture=village&mood=won|boss|death|lost`.
- **Danger past the gate** (`js/village-wilds.js`, owner 2026-12-26): felt, never told: no foe is shown or named (new foes are never announced, `docs/DESIGN-ROAD.md`) and no numbers (Fit is said at the Road Gate).
  Eyes glint only in the black gaps between trees (`vGaps` reads the painted crowns; owner: never on a tree, there they look like baubles), where the player looks
  (`vEyesSpot`: none up to Camp 1, more with every camp, at most `VWILD.most`), blink and are gone. Camps nobody has reached are cold
  (`v-camp-*-cold`) and past the furthest one the ground is darker (`VSTYLE.dusk.wild`, `vWildU`). A wolf howls every minute or so (`SFX.howl`), louder the further
  the map is scrolled. Now and then (`VWILD.chance`, `rest`) one to three wolves trot over the road past the furthest camp (`villageWolves`; `v-wolf`: 12 poses made from the
  painted wolf by `dev/make_wolf_trot.py`; owner: no animal is bigger than a person or a camp). A small stone cross stands where a hero fell (`villageFell`, the latest 12, a candle for a week):
  painted into the ground with the walls and boulders, under the dusk (`vGraveCross`, part of `villageTerrainKey`); an empty `.vfell` over it says the name on hover. Where: `at` in `G.graveyard`, from `fellAt()`: camps from the gate (3.4) or the id of a place; older graves have none and stand only in the graveyard.
  Reduced motion: no eyes, no wolves. Look: `?fixture=village&best=5&estate=1&scroll=far&fell=1.4,3.6,estate`.
- **The land by the road** (`js/village-lands.js`, owner 2026-12-26): every region of the road (`TUNE.exterior.regions`) has **one** landmark (`VLANDS`: a stone hut, a frozen pool, a rock, a chapel, a cliff,
  a broken column ...) and a wash of colour on the snow; everything else is open snow. Owner, twice: fewer things, it gets too busy; and no big piece twice, it looks cheap (a smoke step checks both). Nothing names a region.
  A landmark shows once the party has **walked** its stretch (`vLandItems`, `k < best`); its clearing at the forest's edge (`vLandSpot`) is static, on the side without a location or a plot. Painted into the terrain
  under the dusk. Between the landmarks stand only **minor** things, all along the road and always there (`vRoadSideItems`: one or two a stretch from `VMINOR`: a wall, a tree, a boulder, a bush): none at all was too calm (owner). Pieces: `v-lands`, one sheet cut from the other paintings by `dev/make_lands.py` (it prints `VLAND_SHEET`; each piece
  brings a shadow that follows its own foot; what is drawn stands on `vFoot`, a soft shadow: never a hard oval).
- **Camps** (`villageCampArt`, same file): four kinds (chest, goods, second tent, coach), some mirrored, in the order of `VCAMP_LOOK`, so neighbours never look alike; made from the one painted camp by
  `dev/make_camps.py`, each also cold. The flames are their own picture (`v-camp-fire`): the furthest camp has a tall fire, a banner and a watchman, the one behind it a normal fire and smoke; older ones are dimmer,
  with a low fire and half the light on the snow. Look at both: `?fixture=village&best=13&estate=1&scroll=far`.
- **The small things** (`js/village-craft.js`, `village-items.js`, `village-week-art.js`, `village-horse.js`, owner 2026-12-30: "I like A"): the owner's designs, drawn with more care.
  All of them come from one hand: 100 units = one cell, foot at (0, 0), light from the left, dark ink outside, wood with grain, stones one by one, iron with a cold edge, soft snow on
  every top (`vkSnow`, `vkCap`) and a little blown against the foot (`vkDrift`). Each looks the same every time (`vkRng` of its spot). A new thing: build it from the `vk*` parts, never from an own palette.
- **By the walls, fences and boulders** (`vBush`, `vFenceBush`, `js/village-art.js`): a bare winter bush at one end or behind, a tuft of dry grass, or nothing (most often); fixed by the spot on the map.
- **Figures** (`js/village-figures.js`): every villager, hero and dog is a 38x56 inline SVG built from articulated parts: counter-swinging far and near arms (`.varm-b`, `.varm`), two-piece booted legs (`.vlg-b`, `.vlg-f`; each limb's group carries its joint in `data-o`), tailored winter coats, robes and dresses with belts, capes, fur trim and shoulder snow, expressive profile heads/hoods/helms across four skin tones, carried items and cold breath steam. A figure that walks shows a strip of 16 poses made from these parts (`villageStrideHTML`, `js/village-stride.js`; paced by `--bob`), breath is a layer over it (`vfAlive`): nothing inside an SVG is animated, see `docs/PERFORMANCE.md`. Hero classes (`VHERO_ART`) match their `assets/h-*.webp` portraits (Lantern Knight with shield & lantern, Grave Warden with witch-hunter hat, crimson cape & spectral lantern, Frost Witch with silver hair, fur-trimmed indigo gown & crystal staff, Plague Alchemist with goggled beak mask, vial bandolier & emerald flask, Wolf Hunter with wolf-pelt hood, quiver & crossbow, Cantor with 3-candle iron crown, gold stole, tome & bell). Shared gradients (`#vshade`, `#vwarm`, `#vsteel` in `villageFigureDefs`) provide top-left moonlight, warm snow bounce and burnished steel.
- **Your campaign in the village** (`js/village-folk.js`): about 4 in 10 walkers are your own heroes (`villageHeroSVG`, warm ring + class light at the feet; tap = hero page via `villageHero`). Resting heroes wait outside the house they rest in (`h.restAt`), afflicted ones outside the Sanitarium (`villageWaitingHTML`, flanking the courtyard clear of the nameplate, at most 3 a house, hidden in Build mode). The graveyard shows a carved cross per fallen hero (latest 8, `VGRAVE_SLOTS`, named on hover, a votive candle for recent fallen). While recruits wait, the Stagecoach shows a harnessed bay draft horse by the stable fence, waiting travellers on the front apron and lit coach & stable lamps (`villageCoachHTML`).
- **Where a hero rests** (owner 2026-12-26): `restStart(h,at)` (`js/hub-town.js`) keeps the place in `h.restAt` (`abbey`, `sanitarium`, `chase` = after the thief) until `passWeek`. A resting hero cannot march, so every
  place says why: a line of its own on the house's map label (`☾ 2 resting`, `villageRestLine`, under what can be done there), a tinted row in the house's list (`pgHereRow`, below),
  the tag `☾ At the Abbey` in the hero lists (`restTag`), and a sentence at Embark. The Tavern keeps nobody. Look: `?fixture=village&rest=abbey,sanitarium`.
- **A hero already taken care of** (owner 2026-12-26) is never a greyed-out row with a dead button: `pgHereRow` (`js/village-pages.js`) puts them first in the same list, tinted, with what happens in place of the
  button. Blue = away, cannot march (☾ Resting here, ⚒ Working here / Training here with Call home); amber (`had`) = served and free to go (Tavern: ✓ Had a drink). Grey stays for heroes a house cannot help.
  Not used at the Road Gate (owner) nor at the Blacksmith and Guild Hall (nothing there uses up a hero's week).
- **Sounds** (`js/village-sound.js`): every few seconds one house in view makes its sound (`VSOUND`: anvil, tavern chatter and fiddle,
  Abbey chant, crows over the graveyard, a restless horse while recruits wait, a moan from the Sanitarium while someone is afflicted),
  louder the nearer it is to the middle of the view. A new week opens with the Abbey bell, or three slow tolls if someone fell.
  Played through `sfxPlay` like every effect (`docs/SOUND.md`), so Mute and silent `?dev=1` sessions apply.

## Build mode

Toggled by Build in the bottom bar, whose cells then become Build mode's tools. Outside it, clicking empty ground does nothing, and clicking a house opens its page.

- **Tools** (`villageToolsHTML`): `Done | Add | Demolish` in the bottom bar, with a one-line status
  (`villageStatusHTML`: left of them, the same hairline as in `uiFoot` between) ("Tap ＋ Add to raise a house" when empty, "Pick a building to raise" or "Not enough gold yet: 67g more for the Graveyard" with tray open (`villageTrayStatus`), "Drag a house, or tap one to select it", "Tavern selected…"; nothing else repeats it). Demolish is always shown, disabled until a house is selected.
- **Add:** `＋ Add` opens the plan tray, a sheet standing on the bar (opaque, drawn over the houses; one grid of flat cells: three columns on a phone with the picture on top, four on a desktop with the picture beside the name) listing every building with its gold price ("Free" / "300g"; a building paid for once is always free) and a short line on what it gives: first what the purse can pay for (bright), then what it cannot ("Ng short"), then a worksite with "No free plot", the cheapest first, and at the end what already stands ("✓ Built"). No headings, always all buildings, and what cannot be picked looks switched off (owner's choices; `villageTrayPlans`). Prices and roles: `docs/DESIGN-ECONOMY.md`.
  Pick one: its plan stands on the first free spot. Click a free spot (mouse); on touch a tap on the plan builds, a tap elsewhere moves the plan there; a drag (finger or mouse) only moves it, so a stray swipe never pays. The gold is paid only when the house is built (`villageRaise`), and the builders start. While placing, Cancel takes the place of Add and there is no Done (owner 2026-12-26: Done threw the plan away without a word). Esc closes the tray first.
- **The builders** (`js/village-job.js`, owner 2026-12-24): a paid house, the next level of a standing one or a worksite takes **one week, one job at a time**. It is paid at once
  (`villageRaise`, `buyUpgrade`, `worksBuild` -> `villageJobStart`) and done in `passWeek` (`villageJobWeek`), so an expedition, a week at home and the dev menu all finish it; "Turned back" does not.
  That rule (`BUILDERS_RULE`) is said before anything is paid: on the upgrade bar, and in short in the tray's status line.
  Free ones (Stagecoach, Supplies, any kept charter) stand at once and need no builders. The state is `G.village.job`: `{id,x,y}` = a house on its site, `{id,up:true}` = a level, `{id,plot}` = a worksite.
  **A house on its site does not stand**: `villageHouses()` leaves it out, so every rule treats it as missing; `villageSites()` is the layout with it (what fits, the ground, dragging).
  Its charter comes when it stands. A house being upgraded serves at its old level. Calling the builders off (`villageJobStop`: the site's page, the upgrade bar, Stop work in Build mode)
  or demolishing the house returns everything paid. While they work the other paid plans read "builders busy" and `upgradesReady()` is empty (no ◆ marks, no Notice Board tips).
  When they are free and something can be paid for: `!` beside Build (houses and worksites) and ◆ on the houses (levels). The Road Gate does not repeat it (owner, 2026-12-24).
- **Visits** (`js/village-visit.js` rules and words, `js/village-visitor.js` map and window; owner 2026-12-24): from week 3, after about every other return, somebody waits with a choice of two
  (`visitWeek` in `passWeek`; never two weeks in a row, nobody again before the others who have a reason to come). They stand **beside the Notice Board, by the gate fire while no board stands** (owner's choice), as big as the villagers in the lanes (owner). `visitSpot` picks the clearest place around the board, so they cover no plate of a house or the Road Gate.
  The news is said once, after the builders' news (`visitNews`); the window never opens by itself. It is also the first tile of the board, counts beside Notices; the Road Gate does not repeat it (owner, 2026-12-24).
  Nothing is forced: no answer = gone when the week turns. The window is **the same low sheet as for people on the road** (owner 2026-12-25; one builder for both, `uiPerson` in `js/ui-widgets.js`, `.person-win`): the whole offer is the button, + gains, − costs with what you have, ~~old~~ new values; the map stays in sight above it. The visitor's small figure is **inside the window, beside their words** (`pic`, `.person-pic`; owner: not outside the dialog). A choice that needs a pick (hero, trinket, how many) asks for it on a second page with Back. The eight and their numbers: `docs/DESIGN-ECONOMY.md` (4b), `TUNE.visits`.
  State `G.visit`: `now` = who waits and what came with them, `seen`/`last` = whose turn, and favours still open, each read where it counts: `job` (`jobPrice`, `visitJobTake`), `mass` (`villageBusyWhy`),
  `smith` (`visitForge`), `gift` (`visitGift`), `heir` (`visitHeir`). `visitNote` says each open favour on the page where it counts and on the board. Prices of building work always go through `villageCost` / `upCost` / `workCost`, never straight from the tables.
  **Visitors with a reason** (owner 2026-12-30, a combination) take no turn: `sure` (Death for one or two dead, the quartermaster for three or more) come at once after a death, `cause` (pilgrims, deserter, hunter, tax collector) go before whoever is next but keep to every other week.
  They live in `js/village-visit-cause.js`; what happened is read from the archivist's weeks (`bookData().weeks[w].trip`) and from the graves (`digGrave` keeps the hero whole for one week). What Death asks is drawn on arrival (`now.ask`/`want`/`price`, `visitDeathAsk`). More state: `thanked`, `failed`, `hunter`, `tax`, `hunt`, `bet`, `help`.
  A new visitor: an entry in `VISITORS`, its numbers in `TUNE.visits.who`, its look in `VISIT_LOOK`, a step in `dev/dev-visits.js`, a rule in `answerVisit` (`tools/sim/campaign.mjs`). Look at one: `?fixture=village&visit=monk`, or Dev menu, Next visitor.
- **Cursors:** `move` over a house, `crosshair` while placing, `not-allowed` over a blocked spot; `grab` stays for panning the map.
- **Move:** drag a house (a green/red ghost shows if the spot is free) or tap a house to select it and tap a free spot (fallback).
- **Demolish:** select a house, `Demolish`, confirm. Its charter stays in `G.village.owned` and its upgrade level in `G.upgrades`, so raising it again is free and it
  returns at the same level; the confirm text and the plan tray's picture show that level.
- **Levels on screen** (owner 2026-12-26): a new house is level 1, so `G.upgrades` 0 is shown as 1 (`shownHouseLevel`). Weapon, armour and skill training are never "level": they read +1, +2 (`heroUpName`).
- Esc cancels placing, then deselects, then leaves Build mode. A tap off the grid leaves it only with nothing in hand: while a house is
  placed or selected it stays, and says where houses can stand.
- **People stay** (owner, 2026-12-26): Build goes on on the same page, so everybody goes on with what they do; taps and drags pass
  through them. When a house moves, the lanes do too: people fade in on the new ones (`.vcame`). Heroes at the gate fire leave it a good step apart (`villageFireStarts`), so nobody walks inside another. They wait there
  until Build ends (`_vFireHeld`, `villageFireRelease`).
- **Start:** a new campaign has an empty grid (only the Road Gate). Stagecoach and Supplies are free; the rest cost gold
  (`VBUILD[].cost`). Without a Stagecoach no recruits arrive; raising it brings this week's arrivals at once (once a week, `G.coachWeek`); provisions are bought at Supplies into the storehouse (`G.store`) and only packed at embark (`docs/DESIGN-ECONOMY.md` 5.1).

- **Keys** (`js/village-keys.js`): Enter on a house takes it in hand, the arrows move it (or a plan being placed), Enter sets it down or builds, Esc goes
  back one step. The bar says so to whoever used a key last (`_vBy`), and the focus follows every step (`vKeyFocus`).
- **Back to the board:** on a phone a window opened from the Notice Board leads back to it, scrolled where it was, when the player closes it by hand
  (`closeWindow`, `UI.vBoardBack`). Code that closes a window for its own reasons calls `closeModal`, which forgets the board.

## Terrain and decoration

The terrain (`js/village-ground.js`) is a row of sheets along the road, `VGROUND.sheet` px each, never one big picture: it grows with every camp, and one
picture of 31 camps held a phone up for over four seconds at every change. `villageTerrain` paints the sheets in view before the map shows, `vGroundRest` the others in
the pauses of the page, nearest to the view first; a sheet is put on the map when it is finished. `villageDrawTerrain` paints one sheet, so everything
in it must come out the same whichever sheet it is asked for (hashed, never drawn from a running random row that spans the road). `villageAhead` begins while the summary is read or the title shows;
in Build mode `villageGroundLater` keeps the old ground until the new one is ready. It is repainted when the layout, size, camp count or
watercolor snow tile (`assets/v-snow.webp`) changes, and when the browser dropped its pixels while the tab was in the
background (`villageTerrainRevive`: after `canvasesLost` in `core.js`, or over a minute away).

- **Static world:** the forest (`vForestTrees`), the road, camp/location clearings, roadside walls/props (`vRoadSideItems`) and snow
  drifts are hashed from their lattice cell / index and the static clearing `vClearing` (position only, never houses, progress or
  discovery). Spruces and winter birches frame all four corners and borders of the rounded village valley and flare open around the Road
  Gate. Building, moving or demolishing houses and reaching new camps never move, add or remove any of them; the world only grows along
  the road. Only village things change: lanes, lamps, yard walls, yard trees and set-piece props around the houses (`villageDecor`).
- **The forest** (`js/village-trees.js`, owner 2026-12-30: "upgrade the original trees, make more varieties"): one drawing hand (dark blue tiers, ink line, pillows of snow), twelve
  kinds of spruce and pine instead of one spruce six times. New trees made with Blender were turned down three times for this map (too dense, too restless): keep the hand, vary the shape.
  - *Kinds*: `VSPRUCE` (height, width, tiers, outline, unevenness, droop, a snapped top ...), and `vBakeSnag` (dead), `vBakeTwin`, `vBakeDwarf` (dwarf pine), `vBakeBirch`. A tree is an id,
    `kind-look-variant`; `vTreePic(id)` bakes it once, `vDrawTree` / `vTreeBox` place it. A new kind: a line in `VSPRUCE` and its share in `VSTAND`.
  - *What grows where* (`VSTAND`, `vForestTrees`): young growth, dwarf pine and birches at the rim, then parts of the wood that are slender, mixed or old (`vStandAt`, slow noise), dead trees only inside.
  - *Snow* (`VTREE_LOOK`): thick at the rim, thin deep in, more on the windward (left) side; now and then a bough has shaken it off.
  - *The dark* under the trees begins a step inside the wood (`VSTYLE.forestDark`), so the first trees stand on snow and no black smudge lies before them; eyes glint only where it is dark.
  - *Memory*: one set of pictures (about 65, 6 MB), kept from ground to ground until the browser drops them (`vTreesLost`). Nothing that waits (timers of the wilds) may hold a tree's
    picture: `vOnCrown` reads a small outline by id. Holding them cost over 200 MB in the `perf` suite.
  - Clearing a plot only takes trees away; the kind of every other tree goes by the land without plots (`vClearing(geo,true)`). The road maps use the same trees (`landForest`, `VSTAND.map`).
- **Paths** (`villagePaths`, `vLaneTo`): one lane tree rooted at the gate. Houses nearest the gate are joined first; each lane leaves
  from the house's painted doorway (`VDOOR_X`, over a stone courtyard apron; a side or the back only when the front is blocked) and runs
  to the nearest point of the lanes already laid, so far houses branch off shared trunks instead of running parallel lanes. The route is a
  Dijkstra search with 8-way steps (never cutting a house corner), a cost per turn and a small cost for hugging a house wall. Each
  branch is drawn once (`branches`, +1 cell into the trunk so junctions blend); `chains` (door to gate) serve the walkers. Lanes are
  curved beveled-cobble and slate-mud ribbons carved between crisp scalloped snowbanks, framed by a smooth forest-canopy shadow mask.
- **Static or weekly** (owner, 2026-12-26): what belongs to the place never moves, a few things come and go with the week. A yard for each house was tried and turned down.
  - *Static* (`villageDecor`): lamps, the well, a few trees, walls and fences, one to three props (`props` of the stage), never on a house or a lane. **Deterministic**: every free cell has its own fixed rank and looks, so
    a new house or upgrade only adds things (**richness** = houses standing + all upgrade levels). Lights come in two kinds each (`vLight`): torch and fire basket in the Hamlet, later the street lamp with its arm to either side.
  - *Weekly* (`js/village-weekly.js`, `villageWeekPlan(week)`): a **tale** over some weeks (`VWEEK_TALES`: snowman, fallen tree, a scarecrow that comes nearer, broken cart), a thing **for one week** (`VWEEK_ONCE`: wolf
    tracks, crows on a wall, snow fort, linen, deep snow, a ring of candles), and what the **last expedition** left (`villageMood`: fresh earth and black cloth on the gate after a death, a wreath for a boss and ash the week
    after, stakes after a retreat). Usually one or two at a time, never the same two weeks running, the order differs per campaign (`G.salt`). Nothing looks like it could be tapped (no merchants, no chests), nothing explains it.
    Look at any of them: `?fixture=village&weekly=snowman:2,crows` (`&week=N` for the calendar, `&mood=` for the expedition). A new one: a picture in `VWEEK_ART` (`js/village-week-art.js`, foot at 0,0, 100 units = one cell), its place in `villageWeekItems`.
- **Dusk** (`vPaintDusk`, tuned in `VSTYLE.dusk`): baked last into the terrain, so it lies under houses and the HUD. Dark world
  edges across the scroll axis and at the start, and the light fades along the road away from the village.
- Cosmetic code only: its own seeded RNG (`villageRng`), never the game RNG.
- Not done yet: seasons / melting snow by week (planned as a later layer).

## Worksites
Three worksites, room for two: the Hunter's lodge, the Gold mine and the Veterans' camp (rules, numbers and owner decisions: `docs/DESIGN-ECONOMY.md` 4a; rules code
`js/hub-works.js`, map and pages `js/village-works.js`, tuning `TUNE.works`).
- **Plots.** Two 2x2-cell squares in the forest, one north and one south of the road just past the Road Gate (`TUNE.works.plots`, road coordinates
  `VSTYLE.plots`; `vPlotSpots(geo)`). They are the only places a worksite can stand. Gold is the only requirement: no camp unlocks them. An unbuilt plot is plain
  forest (no stake, no sign); it shows only as a dashed square while a site is being placed or moved. The house grid `VGRID` does not change.
- **Forest exception.** The static world never changes, with one exception: `vClearing` opens a small blob at a plot once it is in `G.works.cleared`
  (`VSTYLE.plotClearR`, just room for the building, so it stays among the trees like a remote workplace). Building a worksite clears its plot; the plot stays cleared after demolishing.
  While the builders are on a plot it is open too (`worksCleared()`); it counts as cleared for good only once the site stands.
  Nothing else in the forest moves. `villageTerrain`'s cache key includes `worksCleared()`.
- **Build mode.** The tray lists the worksites among the houses, by price (two plots: the third reads "No free plot" until one is pulled down). Picking one (`UI.vPlace = 'lodge'`) lights the free plots
  (`.vplot`, "Build here"); the gold is paid when a plot is tapped (`worksPlot`) and the builders start: the site stands next week (see The builders). Until then it is `worksJob()`,
  not in `G.works.sites`, so no rule treats it as standing; it holds its plot and can move or stop. Tap a built site to select it (`UI.vSel`): every other empty plot lights
  ("Move here", free, and the new plot is cleared too; worker, plan and ledger stay), and Demolish works with no charter. Worksites are never dragged. A lit plot is a dashed 2x2 square (`.vplot`).
- **On the map** a site is a button `.vws` with art and a plate showing its name, plus "idle" while nobody works there. Its worker stands beside it (tap = hero page). **Walks:** Assign makes the hero walk from the Road Gate along the road and off it to the site (`worksRoute`, `villageWorkWalks`; they
  stand beside the site only on arrival); Call home and Demolish walk them back to the gate. The asks are `UI.vWork` (set by `workWalk` in `hub-works.js`);
  a redraw mid-walk resumes the walk, and reduced motion or an ask older than 45 s play no walk. Nothing on the map shows output: the report is on the Notice Board and in the site's ledger (`pageWorksite`, `data-vh="ws:<id>"`).

## Stages and house levels
Visual only (owner: a stage changes no price, slot or rule, and follows what is built in the village, not the road or the worksites). `villageStage()` (`js/village-state.js`) is 0 Hamlet / 1 Village / 2 Town: the highest stage of
`TUNE.growth.stages` whose charters (`G.village.owned`) and upgrade levels (each house counts at most 3) are both reached; it never goes back.
Today: Village = 6 charters and 4 levels, Town = 9 and 18. Supplies, Graveyard, Notice Board and Archive have no levels, so they keep one picture.
`villageGrowthCheck()` (`js/village-growth.js`) toasts a new stage once (`G.stageSeen`; old saves take their stage silently).
- `VSTYLE.stage[n]` sets the caps and kinds: lamps / props / walkers, fence kinds (0 stone, 1 iron, 2 split-rail).
  The Hamlet's lamps are torches (`vTorch`, `.vlamp-glow.torch`). `villageSig()` ends in `#g<stage>`, so the decor and terrain re-roll on a change.
  Stage 1 is the look the village had before stages. Dev: `?fixture=village&stage=0|1|2` forces a stage (all houses stay standing).
- **Between the stages** (owner 2026-12-30: the village grows a little with every house and upgrade, not in two jumps). `villageGrowth()` runs 0 to 2
  (1 = just a Village, 2 = the Town) from `villageBuilt()`: charters and capped upgrade levels, never weeks. It drives the **lamps**, props and walkers (`villageCap`: one by one up to the next stage's) and the
  **lanes** (`js/village-streets.js`): mud, cobbles that spread from the Road Gate from .3 on, whole at 1, then setts with a kerb the same way until every street is
  paved at 2; trodden snow beside them; the **square at the well** at 1.5 (11 levels). Every stone draws its random numbers whether it is laid or not, so stones are added and none moves.
  The **wall** follows `villageWallWork()`: **the start keeps its ruin, no builders there** (owner: "starting point wall should be really as it was ... construction should be added
  later").
  **The Hamlet's steps come from the buildings** (owner: the start was "a bit boring since things start happening with upgrades"; a player builds about one house a week up to week 7, the second upgrade comes around week 10):
  `villageStakes()`: with the 3rd charter the fallen stones are gathered in a heap by the gate, the 4th to 7th each close one gap of the ruin with stakes (`VGAPS`); the growth itself is .6 buildings (3rd to 9th),
  .4 upgrades. Stone starts with the 2nd level (6 charters), done at the Village; then the battlements, done at the Town, which brings the towers and their flags. A scaffold (`vWallSite`) stands
  where the work is. A forced stage (`&stage=`) shows a stage with nothing in between; `&levels=N` hands out N upgrade levels one by one, `&houses=N` keeps the first N houses (`?fixture=village&houses=5&levels=1`).
  **The fire outside the gate** (`villageFireStep`): sticks at the start, a ring of stones with 4 charters, a kettle on a tripod with 7, a walled hearth in the Village, a great fire in an iron basket in the Town;
  its pool of light grows along (`--fk`). After a boss each of them burns high (`.feast`).
- **The wall** (`js/village-wall.js`, owner 2026-12-27) joins the Road Gate and runs into the woods on both sides: Hamlet = what time left of it (`VRUIN`: gaps, fallen
  stones), Village = mended, low, with piers, Town = higher, battlements and two towers (cut at runtime out of the gate's own picture, `VTOWER`). Painted into the terrain, no rule reads it,
  nothing to tap. Upright it is seen from the front (`vWallAcross`), sideways from above and outside (`vWallAlong`). The open ground along it (`VSTYLE.wallClear`) is the same at every
  stage, so the forest never changes. **Nobody walks through it**: every walk passes `vWallWay` (in `villageWalkOne`), which sends a way that would cross it round by the gate
  (also past the Hamlet's gaps). The gate picture is there twice (`villageGateArt`): whole below the people, its arch and towers above them (`.vgate-front`, a `clip-path`).
- House pictures per level: `VLEVEL_ART` (`js/village-state.js`) lists delivered levels, e.g. `{tavern:[1,2]}`, files `assets/v-<id>-<n>.webp`.
  `vPicKey(id)` / `vHouseImg(id)` give the highest delivered level at or below the house's upgrade level (else level 0). Frame rule: a level picture keeps
  the level-0 canvas size, footprint, door and chimney, so `VDOOR_X`, `VSMOKE` and the forge/horse/waiting spots stay per house (`<id>-<n>` keys may override
  door/smoke). Each needs a `VWIN` entry keyed `'<id>-<n>'`: run `python tools/winfind.py assets/v-<id>-<n>.webp` and paste its line (`npm run check` enforces it).
  All 18 are delivered. Guild Hall, Abbey and Sanitarium: today's old art is **level 2** (`v-<id>-2.webp`); their level 0, 1 and 3 are new. Pictures are cut with
  `python tools/cutout.py --canvas in.png out.webp W H` (keeps the canvas margin, so a small building stays small). `VSMOKE`/`VDOOR_X` take `'<id>-<n>'` overrides (0 = no smoke).
  **Construction** (`js/village-construct.js`, CSS "Construction" in `css/village.css`): during the builders' week the scaffold and two builders stand round the house (`.vh.vjob`;
  a new house, `.vsite`, shows only the first courses of its walls). Back in the village after the week `villageJobNews` (state `G.village.done`, saved until shown) plays the finish
  (5.4 s, one less when the scaffold already stands; only that house is redrawn, so the party walking home is not disturbed). A free house plays all of it. The finish scrolls to the house and plays scaffolding, dust, sparks and a hammer (`SFX.hammer`) while the new picture rises out of the old one (or out of bare ground)
  and the scaffold drops away. `UI.vGrow={id,from,start,until}` is the state; `--vce` (elapsed ms) lets a re-render carry on. Not played with Reduced motion.

## Files

| File | Role |
|---|---|
| `js/village-state.js` | `VGRID`, `VBUILD` (houses), `VSTYLE` (visual/layout tuning), `VDEFAULT` layout, `villageData` (repairs saves, keeps charters), place/raise (paid)/demolish, plans, richness, signature, house subtitles |
| `js/village-deco.js` | cell geometry (`vPt`, `vCampU`, `vRoadWave`), BFS paths, curved cobble lanes, meandering road, decoration, terrain canvas |
| `js/village-trees.js` | the kinds of trees, baked once, and the rules of the forest: what grows where, how much snow |
| `js/village-art.js` | gate/camp/rumour piece markup, the shadow under things (`vFoot`), bushes, lit windows (`VWIN`) |
| `js/village-craft.js` | the hand the small things are drawn with: ink, wood, stone, iron, snow, fire (`vk*`) |
| `js/village-streets.js` | what the lanes are made of (mud, cobbles, setts), trodden snow, the square at the well |
| `js/village-items.js` | what always stands there: lamps, torches, fire baskets, walls and fences, well, props, crosses by the road |
| `js/village-week-art.js` | the pictures of what comes and goes (`VWEEK_ART`) |
| `js/village-horse.js` | the draft horse at the Stagecoach |
| `js/village-figures.js` | the people's art: shared parts (stepping legs, shaded cloak, swinging or holding arm, hood/head, breath), villager kinds `VF_KIND`, hero classes `VHERO_ART` |
| `js/village-ready.js` | arrival: which files the map needs, the order pictures are fetched in, the lantern until all are there |
| `js/village-ground.js` | the ground as a row of sheets: when each is painted, kept, painted anew |
| `js/village-lands.js` | the land of each region by the road, the camps |
| `js/village-weekly.js` | what differs from one week to the next, the cloth or wreath on the Road Gate |
| `js/village-fire.js` | the heroes' fire outside the gate, in five steps (`VFIRE`, `villageFireStep`) |
| `js/village-life.js` | mist and haze, villagers (`VWALK_KINDS`) walking the footpaths |
| `js/village-stride.js` | walk strips (16 poses) and breath layers of the figures |
| `js/village-folk.js` | your heroes as walkers and waiting by houses, graveyard crosses, the waiting coach |
| `js/village-doings.js` | what people stop to do: talk, well, board, fire, graves, lamps, the chase |
| `js/village-mood.js` | the village after your last expedition: greeting, feast, mourners, sounds |
| `js/village-wilds.js` | the danger past the gate: eyes, howl, wolves, crosses by the road |
| `js/village-growth.js` | village stage names, which light stands where (`vLight`), `villageGrowthCheck()` stage toast, per-picture lookups |
| `js/village-wall.js` | the wall beside the Road Gate, per village stage |
| `js/village-scaffold.js` | scaffolding and builder drawn over a house under construction |
| `js/village-construct.js` | the 5.4 s construction sequence when a house is raised or upgraded to a new picture |
| `js/village-sound.js` | house sounds in view, the new-week bell |
| `js/village.js` | world geometry (`villageGeo`), DOM, HUD, modals (house, roster, journal), jumps, pan, resize |
| `js/village-pages.js` | the house pages: shared pieces (chips, hero rows, upgrade bar) and one page per house |
| `js/village-hero.js` | the hero on the hero page: whole and breathing, posed by the figure press; its loop runs only while the figure can be seen |
| `js/village-roster.js` | the Roster dialog: the hero list and the hero page (stats, skills with numbers, gear, dismiss) |
| `js/village-skills.js` | the four places of skills on the hero page and what the open one can hold |
| `js/skill-show.js` | the Preview arrow of a skill: the skill played on the small stage in place of the hero page (`docs/SUBSYSTEMS.md`, "Recorded fights") |
| `js/village-coach.js` | the Stagecoach page: the arrivals, the whole hero page of the chosen one before hiring, Recruit at the foot, Shuffle |
| `js/village-trinkets.js` | trinkets on the hero page: two worn slots that stay in view, tiles of the spare ones, the swap; `TRINKET_ART` = their pictures |
| `js/archive.js` | the archivist's records (`G.book`): notes of the village, expeditions, foes met; what a page or a foe costs (rules only, loaded by the simulator) |
| `js/record.js`, `js/record-store.js`, `js/replay.js`, `js/replay-mini.js` | fights written down, kept in the browser's IndexedDB and played again from the page of their week: `docs/SUBSYSTEMS.md`, "Recorded fights" |
| `js/village-archive.js` | the words of a week: notes, visits, how an expedition ended |
| `js/village-archive-page.js` | the Archive's window: list of weeks or foes beside the open page, the notes on a foe |
| `js/village-archive-way.js` | the map of a week's expedition: where its stops lie, what happened at each, walking it |
| `js/village-archive-land.js` | the picture under that map: country or floor plan, and the light of the lantern on it |
| `js/village-job.js` | the builders: one job a week (rules, refund, the finish), the building site and its page, the Road Gate reminder |
| `js/village-visit.js` | visits: who comes and when, the choices, what they leave behind (rules only, loaded by the simulator) |
| `js/village-visit-cause.js` | visitors with a reason: Death, quartermaster, pilgrims, deserter, hunter, tax collector |
| `js/village-visitor.js` | visits: the figure on the map, news, window, board tile, Road Gate reminder, the walk away |
| `js/village-build.js` | Build mode: plan list, placement, drag & drop, tap fallback, demolish, Esc |
| `js/village-keys.js` | Build mode from the keyboard: take in hand, move, set down |
| `js/village-guide.js` | first steps of a new campaign: the 4-step card and the pulse (`.vg-hi`) on the one thing to press; the step is computed from the campaign state, ends with the first expedition, on Skip, or with the tutorial off |
| `js/village-works.js` | worksites: the two plots, the sites and their workers on the map, tray rows, lit plots, the site page, Notice Board tiles (rules: `hub-works.js`) |
| `css/village.css` | all map styling (loads after `expedition.css`) |
| `assets/v-*.webp` | cut-out, high-angle art (every picture is drawn equally wide, so a tall house needs empty margins at its sides, as `v-abbey` and `v-archive` have: 70–100 px high at `--cs` 60): 10 houses, `v-gate` & `v-gate-port`, `v-camp` (the source of the map's `v-camp-*`, itself used by Embark and the road map), `v-lands`, `v-rumour` (wayside shrine) `v-estate` and `v-mine` (`dev/make_mine_art.py`; the Drowned Mine, not the worksite). The worksites are `v-lodge`, `v-goldmine` and `v-veterans` (owner's paintings, cut with `tools/cutout.py --ground`; their glows in `VWIN` are keyed by picture) |

Shared pieces kept in other files: `hub.js` (title, `hubTab` routing, `hubNarratorLine`, `villageNeeds`, `noticeBoardHTML`),
`hub-town.js` (house rules: upgrades, relief, treatments, storehouse), `hub-roster.js` (hero rules; the roster dialog and hero page are drawn in `village-roster.js`, hero upgrades, `recruit`).

## State and saving

- `G.village = { houses: { id: [x, y] }, owned, job?, done? }` is the saved village data (top-left cell of each standing house; `job` / `done`: the builders, above). A save without it gets
  `VDEFAULT` (all ten houses standing). A demolished house is simply absent; `villageData()` repairs bad or overlapping entries.
- UI-only (not saved): `UI.vBuild`, `UI.vSel`, `UI.vPlace`, `UI.vScroll`. Declared in `dev/types.d.ts`.
- The first-visit tip lives in the settings (`localStorage` `hollow-estate-settings`).

## Which house opens which page

| House | Page in the modal (`js/village-pages.js`) |
|---|---|
| Stagecoach | under the upgrade the arrivals (`pageCoach`, `js/village-coach.js`: class, how many you have, quirks, price), the classes still missing and Shuffle; beside them the hero page of the chosen one (figure, stats, skills with Preview; no gear, trinkets, Dismiss), Recruit at the foot of the window; phones: list and hero in turn; a full roster links to the Roster |
| Tavern, Abbey | who rests here (Abbey) or had a drink (Tavern); every hero with stress to ease, now → after, one button each (`pageRelief`); heroes resting elsewhere or at work dimmed with the reason |
| Sanitarium | who rests here until next week; every hero with something to treat; one line per affliction or bad quirk with what it does (`pageSanitarium`); heroes resting elsewhere dimmed |
| Blacksmith, Guild Hall | every hero with level pips, price and next-level preview per upgrade (`pageForge`) |
| Supplies | what the house is for and, in amber like on every page, why nothing can be bought; storehouse list, Restock the usual pack, curios beside the heirloom broker (`pageShop`) |
| Graveyard | the fallen as a list with epitaphs (`pageGraveyard`) |
| Archive | two books, Chronicle and Foes (`archiveDialog`, `js/village-archive-page.js`): below |

**The Archive** uses the Roster's frame (`.ros`): the list on the left, the open page on the right; an upright phone shows one at a time, with
"All weeks" / "All foes" at the foot. The list says everything needed to choose: bright = read, dim with a price = for sale; weeks in tens, foes in
Bosses / Big foes / Foes. A page that is not paid for says what will stand in it, its price and one button; nothing is hidden behind a second window.
The arrows (also the arrow keys) turn to the next page. The records are written from the first week, house or not: a new kind of event is one
`bookNote(kind,{ids})` where it happens and one entry of `BOOK_NOTES`; a new choice of a visitor needs its line in `BOOK_VISITS` (the smoke step fails without).
A note keeps ids, keys and names, never a sentence. The notes on foes are for reading only and change no rule; a foe no party has met is not listed.

Every page: the house picture and name stay fixed at the top (the purse is in the top bar, which stays in use: `docs/DESIGN-SYSTEM.md`, "One frame"), fact chips
under it (never what the intro line or a button already says), compact rows, the reason buttons are off said once (`pgWhy`), and the
house's own upgrade on one bar at the bottom (`pgUpgrade`: pips up to `upMax`, `UPGRADES[].next(l)` = what the next level really gives).
Heroes a house has nothing to do for (calm, nothing to treat) are one line with Show (`pgIdle`, `UI.pgIdle`). A page takes the keyboard focus
itself, never its first button (`modal`): that one often spends gold. Stress words have one scale, `TUNE.stress.strained` (50) and `near` (70).
A double tap acts once: buttons in `TAP_ONCE` (`js/core.js`: treat, recruit, upgrade...) drop a second tap on the same spot. A question
(`confirmModal(msg,cb,yes)`) names its action and starts on "No, go back". Messages (`toast`) are a strip under the top bar; at the lower
edge of an open page (on its foot, if it has one), so they never hide the facts they have just changed; on the dock while building on a phone. They leave with the page (`toastHide`). The Road Gate opens with the line-up the player left there (`G.party`, saved on every change; one who is away leaves an empty place), else the last party, else calm heroes (`openingParty`).
**The party at the Road Gate** (`partyStepHTML`, `js/embark-party.js`) is one row of four places as the party marches, the front on the right like in a
fight, over cards of everybody else (the strongest first). One rule: **first who, then where**. A tap on a hero below fills the empty place that
suits them best (`embFreeRank`); with a full party the hero waits (`UI.embHero`, every place says how many skills would work there) until a place is
tapped. A tap on a place chooses it (`UI.embSlot`): a second place swaps the two, a hero below steps in, the same place again lets go. Only a place
just emptied by Remove stays chosen, so a stray tap changes nobody. One line beside the row says what the next tap does; it also holds Remove and,
when the order is poor, Best ranks. Four dots on every hero (`rankMarks`) are the four ranks in marching order: filled = fights well, half = so-so (`rankFit`), the place in question ringed. HP is not
shown: at home everybody is healed. Dragging works too: with a mouse from anywhere, with a finger a place is picked up by a sideways slide.
Ready-made parties (`partyPresets`, owner 2026-12): **Last** (same ranks), **Strongest** (level, then gear and skill), **Rested** (the same,
every 25 stress weighing 2.5 levels), **None**. Both pick a four that can stand (`bestFour`): somebody for every rank first (never four back-liners while a
front fighter is ready, owner 2026-12-26), then one who heals from the back line, if at most 2 levels lower; equals are told apart by how many skills work, then by the least stress. The four buttons always stand there (owner 2026-12-26); Last is off while
one of its heroes is away. When two mean the same four, the one tapped last is lit (`UI.embPreset`).
Rules stay in `hub-town.js` / `hub-roster.js`.
The Roster dialog (`rosterDialog`, opened by Roster in the bottom bar or a hero tapped on the map) has a fixed height: the hero
list on the left, the selected hero's page on the right (`heroDetail`), each pane scrolling on its own. ‹ › and the arrow keys step
through the list's order (`heroStep`); a new hero opens at the top, a redraw keeps both scroll positions. Phones (≤760px) show one pane
at a time (`UI.rosOpen`): the hero page slides in, "‹ Roster" goes back. Dismissing is confirmed on the page itself (`UI.heroAsk`);
there is never a dialog over a dialog. The hero page only shows gear
(level pips, what each level adds, stat tiles); weapon, armour and skill upgrades are bought only at the Blacksmith and Guild Hall.

`hubTab(t, place)` calls (old tab names, for instance from the Journal checklist or Recruit) are routed to the owning house by `villageTab`; if that house is
demolished a toast says to rebuild it. An open village page is redrawn after every action (`villageRefreshModal`) and closed when the
player leaves for embark.

## Testing (token-cheap)

- **Fast check (~1.5 s, 0 image tokens):** `npm run check` and `npm run smoke -- village` (verifies render, house page, Build rules, move/demolish/plan, deterministic decoration, camp embark, all `v-*.webp` sprites decoded, and zero piece/label/HUD overlaps across desktop, portrait `390x844` and short landscape `800x370`).
- **Visual check (~2 s, 1 image read):** `npm run shot -- village` writes a 4-panel contact sheet (`.tmp/shot-village.webp`: village, scrolled road/estate, Build tray, portrait mobile). For a custom view: `npm run shot -- "?fixture=village&best=5&estate=1&up=2&scroll=far"`.
- **Sprite cutouts:** `npm run shot -- sprites` (zero Python needed, writes `.tmp/shot-sprites.webp`) or `python tools/cutout.py --sheet` composites all `assets/v-*.webp` sprites over `#060b13` to spot pale fringes in one read.

## UX decisions and fixes made along the way

- Class name `portrait` collided with the hero portrait class, so the orientation class is `vport`.
- Hover plate bug: the global `button:hover` style painted a dark square behind map pieces; cancelled in `village.css`.
- Labels scale with the cell size so they do not swallow small houses; they sit at the bottom of the house, over the art, so the gate
  strip stays free.
- Build mode's tools take over the bottom bar (on phones the jumps hide meanwhile). A short tip appears when Build starts, and a one-time tip on the first visit.

## Ideas not done

- Seasons and melting snow by week; more locations (data only).
- Real-device touch testing (tap-select, placing).
