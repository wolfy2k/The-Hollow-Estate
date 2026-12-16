# Map village

The map village is THE village screen (the old classic hub, a painted scene with place buttons and tabs, was removed). It is one
continuous world: the village, the Road Gate and the Ještěd Road. `render()` draws it for `UI.screen==='hub'`.
`renderHub()` hands over to `renderVillage()` when the map is on. Nothing else in the game changed: roster, upgrades, relief,
graveyard, stagecoach and embark are reused.

## What the player sees

- **One world, no seam.** Desktop scrolls to the right, portrait (`innerWidth < innerHeight*.95`) scrolls down. The page itself never
  scrolls. Mouse: wheel scrolls along the road, drag pans the empty map. Touch scrolls natively.
- **Build grid** (`VGRID` in `village-state.js`; keep it even), houses are 2x2 cells. Everything else (Road Gate strip,
  road centre line `VMID`, clearings, default layout) derives from `VGRID` and `VSTYLE` (`village-state.js`), so changing those constants resizes/retunes the village without hunting through canvas math. A save
  made on another grid size is re-centred on load (`G.village.grid`). Lanes between houses stay open for paths.
- **Phones** (shorter side < `VSTYLE.compactBelow`, 560 px): the snow margin round the grid is cropped from `VMARGIN` to `VSTYLE.compactMargin` cells,
  so the cells (and the grid) are bigger. Only the view changes: the world and its coordinates stay the same, `#vworld` is shifted by
  `--vcrop` (`geo.crop`) and the outer edge is clipped. Portrait cells are fractional so the world fills the width exactly.
- **Road Gate** is not a building. It has its own strip beside the grid (1x2 on desktop, east; 2x1 in portrait, below), with its own
  painted high-angle gatehouse art (`v-gate`, `v-gate-port`). No house can cover it; it cannot be moved or demolished. Click = embark.
- **Road:** leaves the gate in one direction. Camps 1..N are laid out without compression (`VSTYLE.campGap` cells apart). Camps beyond the furthest
  reached (`G.path.best`) are shown dimmed and refuse a click. Click a reached camp = embark from there.
- **Locations** (Frozen Manor at camp 5, more are just data in `LOCATIONS`) alternate sides of the road. A discovered one is clickable
  (embark to it); the next undiscovered one appears as a "? ? ?" rumour once it is within reach (`best + 2` camps).
- **Shared top bar + minimal corner HUD:** the standard `topbar()` sits above the map (brand, week, gold/crests/busts with spend pops,
  How to play, Settings, Fullscreen), while the map stage corners hold Roster (top left), Journal (top right), Build (bottom left) and
  ⌂ ★ jumps (bottom right). Everything else lives on the houses (text plates such as "3 ARRIVALS", "4 READY") or in modals.
- **House click** opens that house's page in a modal over the map. **Hover** is only a soft glow and a brighter plate: buildings never
  scale and no large boxes appear (the global `button:hover` plate is explicitly cancelled for map pieces).
- **Journal** holds the narrator line, the notice board, "Before you march", expeditions done and Abandon Campaign.
- **Quick jumps:** ⌂ scrolls to the village, ★ centres the furthest camp.
- **Life:** chimney smoke on a few houses, pulsing camp fires, flickering street lamps (`villageLampGlows`: a DOM glow and snow pool over each baked lamp), warm light pools under houses and lamps, candle-lit windows (`VWIN` in `village-art.js`: window positions found in the house art),
  drifting mist and a cold haze towards the far end (`villageMistHTML`), and villagers walking from one house door to another along the footpaths (`villageWalkers`, `js/village-life.js`:
  small figures, about a quarter of a house tall, of several kinds in `VWALK_KINDS` (traveller, goodwife with basket or lantern, child, elder with a cane,
  monk, woodcutter, watchman; each its own size and pace), now and then with a child or a dog in tow; the route follows the lane tree, so it always
  lies on a drawn path; houses nearer the viewer hide it; at most `VWALK_MAX` (5) at a time, two soon after opening, then one every 6-14 s, none in Build mode), a "road continues" fade at the
  end of the scroll. All of it respects Reduced motion.
- **Figures** (`js/village-figures.js`): every villager, hero and dog is an inline SVG built from the same parts: legs that step and
  a near arm that swings in time with the walk (`.vlg`, `.varm`, paced by `--bob`), a cloak with a shadowed back, folds, a ragged hem
  and snow on the shoulders, a head in profile (hood, scarf, hat or helm over a face with one of four skin tones), things held in
  the hand (lantern, basket, candle, spear, cane, staff, flask, book) and breath steaming in the cold. Standing figures keep still.
  Styled after the painted `.webp` art: navy ink with thinner lines, smaller heads and slimmer bodies (`vfSmallHead`, a .9 width
  scale), torn hems, a moonlit-to-shadow wash (`#vshade`), a cool rim light, ink hatching in the shadows, a soft blue shadow on the
  snow and one shared watercolour filter (`#vpaint`: wobbly ink edges and paper grain; `villageFigureDefs`, put once in the map).
- **Your campaign in the village** (`js/village-folk.js`): about 4 in 10 walkers are your own heroes (`villageHeroSVG`, one look per
  class in `VHERO_ART`, a warm ring at the feet; tap = hero page via `villageHero`). Resting heroes stand by the Tavern or Abbey,
  afflicted ones by the Sanitarium (`villageWaitingHTML`, at most 3 a house, hidden in Build mode). The graveyard shows a cross per
  fallen hero (latest 8, `VGRAVE_SLOTS`, named on hover, a candle for those who fell on the last expedition). While recruits wait,
  the Stagecoach has a hitched horse, the waiting travellers and a lit coach lamp (`villageCoachHTML`).
- **Sounds** (`js/village-sound.js`): every few seconds one house in view makes its sound (`VSOUND`: anvil, tavern chatter and fiddle,
  Abbey chant, crows over the graveyard, a restless horse while recruits wait, a moan from the Sanitarium while someone is afflicted),
  louder the nearer it is to the middle of the view. A new week opens with the Abbey bell, or three slow tolls if someone fell.
  Procedural (`tone`/`noise`), so Mute and silent `?dev=1` sessions apply.

## Build mode

Toggled by the corner button (label becomes "Done"). Outside it, clicking empty ground does nothing, and clicking a house opens its page.

- **Build dock** (bottom-left, where the Build button was): `[Done] [＋ Add building] [Demolish]` in one row, with a one-line status
  above it ("Drag a house to move it", "Tavern selected…"). Demolish is always shown, disabled until a house is selected.
- **Add:** `＋ Add building` opens a floating plan tray above the dock (opaque, drawn over the houses; a wrapping grid with no scrollbar, so 2 rows on a phone) listing every building; ones already standing are greyed ("Built").
  Pick one, then click (mouse) or tap twice (touch) a free spot. While placing, the button reads Cancel. Esc closes the tray first.
- **Cursors:** `move` over a house, `crosshair` while placing, `not-allowed` over a blocked spot; `grab` stays for panning the map.
- **Move:** drag a house (a green/red ghost shows if the spot is free) or tap a house to select it and tap a free spot (fallback).
- **Demolish:** select a house, `Demolish`, confirm. The plan stays and can be placed again.
- Esc cancels placing, then deselects, then leaves Build mode.
- **TEMP (owner):** all plans are unlocked for testing. Remove `villagePlans()` unlock logic when plan drops on the road exist
  (plans are meant to be found on the road).

## Terrain and decoration

The terrain is painted once on a canvas (`villageDrawTerrain`) and cached; it is repainted when the layout, size, camp count or
watercolor snow tile (`assets/v-snow.webp`) changes.

- **Static world:** the forest (`vForestTrees`), the road, camp/location clearings, roadside walls/props (`vRoadSideItems`) and snow
  drifts are hashed from their lattice cell / index and the static clearing `vClear` (position only, never houses, progress or
  discovery). Building, moving or demolishing houses and reaching new camps never move, add or remove any of them; the world only
  grows along the road. Only village things change: lanes, lamps, fences and props around the houses (`villageDecor`).
- **Paths** (`villagePaths`, `vLaneTo`): one lane tree rooted at the gate. Houses nearest the gate are joined first; each lane leaves
  from the house's front door (below it; a side, drawn from the front corner, or the back only when the front is blocked) and runs to
  the nearest point of the lanes already laid, so far houses branch off shared trunks instead of running parallel lanes. The route is a
  Dijkstra search with 8-way steps (never cutting a house corner), a cost per turn and a small cost for hugging a house wall. Each
  branch is drawn once (`branches`, +1 cell into the trunk so junctions blend); `chains` (door to gate) serve the walkers. Lanes are
  curved cobble-and-mud ribbons carved between crisp scalloped snowbanks, framed by a smooth forest-canopy shadow mask.
- **Decoration** (lamps, horizontal fences, small spruces, snow mounds) is **deterministic**: seeded by `villageSig()` (layout +
  richness), never placed on a house or a path, and recomputed when a house moves. **Richness** = houses standing + all upgrade levels,
  so a bigger, better village is livelier (more lamps, fences, trees).
- **Dusk** (`vPaintDusk`, tuned in `VSTYLE.dusk`): baked last into the terrain, so it lies under houses and the HUD. Dark world
  edges across the scroll axis and at the start, and the light fades along the road away from the village.
- Cosmetic code only: its own seeded RNG (`villageRng`), never the game RNG.
- Not done yet: seasons / melting snow by week (planned as a later layer).

## Files

| File | Role |
|---|---|
| `js/village-state.js` | `VGRID`, `VBUILD` (houses), `VSTYLE` (visual/layout tuning), `VDEFAULT` layout, `villageData` (repairs saves), place/demolish, plans, richness, signature, house subtitles |
| `js/village-deco.js` | cell geometry (`vPt`, `vCampU`, `vRoadWave`), BFS paths, curved cobble lanes, meandering road, decoration, terrain canvas |
| `js/village-art.js` | gate/camp/rumour piece markup, pre-baked offscreen spruces & winter birches, inked lamps, 3/4 fences/walls and map props |
| `js/village-figures.js` | the people's art: shared parts (stepping legs, shaded cloak, swinging or holding arm, hood/head, breath), villager kinds `VF_KIND`, hero classes `VHERO_ART` |
| `js/village-life.js` | mist and haze, villagers (`VWALK_KINDS`) walking the footpaths |
| `js/village-folk.js` | your heroes as walkers and waiting by houses, graveyard crosses, the waiting coach |
| `js/village-sound.js` | house sounds in view, the new-week bell |
| `js/village.js` | world geometry (`villageGeo`), DOM, HUD, modals (house, roster, journal), jumps, pan, resize |
| `js/village-build.js` | Build mode: plan list, placement, drag & drop, tap fallback, demolish, Esc |
| `css/village.css` | all map styling (loads after `expedition.css`) |
| `assets/v-*.webp` | cut-out, high-angle art: 8 houses, `v-gate` & `v-gate-port`, `v-camp`, `v-rumour` (wayside shrine) and `v-manor` |

Shared pieces kept in other files: `hub.js` (title, `hubTab` routing, `hubNarratorLine`, `marchChecklist`, `noticeBoardHTML`),
`hub-town.js` (`upgradeCard`, `hubRelief`, `hubGraveyard`), `hub-roster.js` (`hubRoster`, `hubCoach`, hero page).

## State and saving

- `G.village = { houses: { id: [x, y] } }` is the only saved village data (top-left cell of each standing house). A save without it gets
  `VDEFAULT` (all eight houses standing). A demolished house is simply absent; `villageData()` repairs bad or overlapping entries.
- UI-only (not saved): `UI.vBuild`, `UI.vSel`, `UI.vPlace`, `UI.vScroll`. Declared in `dev/types.d.ts`.
- The first-visit tip lives in the settings (`localStorage` `hollow-estate-settings`).

## Which house opens which page

| House | Page in the modal |
|---|---|
| Stagecoach | arrivals (`hubCoach`) + Stagecoach Network upgrade |
| Tavern, Abbey | Rest & Treatment (`hubRelief`) + their upgrade |
| Sanitarium | Rest & Treatment (affliction cure) |
| Blacksmith, Guild Hall | their upgrade card (`upgradeCard`) |
| Supplies | button to the provisions step of embark |
| Graveyard | the fallen (`hubGraveyard`) |

`hubTab(t, place)` calls (old tab names, for instance from the Journal checklist or Recruit) are routed to the owning house by `villageTab`; if that house is
demolished a toast says to rebuild it. An open village page is redrawn after every action (`villageRefreshModal`) and closed when the
player leaves for embark.

## Testing (token-cheap)

- **Fast check (~1.5 s, 0 image tokens):** `npm run check` and `npm run smoke -- village` (verifies render, house page, Build rules, move/demolish/plan, deterministic decoration, camp embark, all `v-*.webp` sprites decoded, and zero piece/label/HUD overlaps across desktop, portrait `390x844` and short landscape `800x370`).
- **Visual check (~2 s, 1 image read):** `npm run shot -- village` writes a 4-panel contact sheet (`.tmp/shot-village.webp`: village, scrolled road/manor, Build tray, portrait mobile). For a custom view: `npm run shot -- "?fixture=village&best=5&manor=1&up=2&scroll=far"`.
- **Sprite cutouts:** `npm run shot -- sprites` (zero Python needed, writes `.tmp/shot-sprites.webp`) or `python tools/cutout.py --sheet` composites all `assets/v-*.webp` sprites over `#060b13` to spot pale fringes in one read.

## UX decisions and fixes made along the way

- Class name `portrait` collided with the hero portrait class, so the orientation class is `vport`.
- Hover plate bug: the global `button:hover` style painted a dark square behind map pieces; cancelled in `village.css`.
- Labels scale with the cell size so they do not swallow small houses; they sit at the bottom of the house, over the art, so the gate
  strip stays free.
- Build bar is one compact line: top centre of the map stage on desktop, above the bottom corners in portrait (where ⌂ ★
  hide). A short tip appears when Build starts, and a one-time tip on the first visit.

## Ideas not done

- Seasons and melting snow by week; plans found on the road; more locations (data only).
- Real-device touch testing (tap-select, two-tap placing) and keyboard play of Build mode.
