# Map village

The map village is the default village screen. It replaces the classic hub (a painted scene with place buttons and tabs) with one
continuous world: the village, the Road Gate and the Ještěd Road. The classic hub still exists and can be chosen in
**Settings → Village → Classic | Map** (`settings().village`, anything but `'classic'` means map; see `villageOn()`).
`renderHub()` hands over to `renderVillage()` when the map is on. Nothing else in the game changed: roster, upgrades, relief,
graveyard, stagecoach and embark are reused.

## What the player sees

- **One world, no seam.** Desktop scrolls to the right, portrait (`innerWidth < innerHeight*.95`) scrolls down. The page itself never
  scrolls. Mouse: wheel scrolls along the road, drag pans the empty map. Touch scrolls natively.
- **8x8 build grid**, houses are 2x2 cells. Lanes between houses stay open for paths.
- **Road Gate** is not a building. It has its own strip beside the grid (1x2 on desktop, east; 2x1 in portrait, below), drawn as SVG
  because there is no painted asset. No house can cover it; it cannot be moved or demolished. Click = embark.
- **Road:** leaves the gate in one direction. Camps 1..N are laid out without compression (4 cells apart). Camps beyond the furthest
  reached (`G.path.best`) are shown dimmed and refuse a click. Click a reached camp = embark from there.
- **Locations** (Frozen Manor at camp 5, more are just data in `LOCATIONS`) alternate sides of the road. A discovered one is clickable
  (embark to it); the next undiscovered one appears as a "? ? ?" rumour once it is within reach (`best + 2` camps).
- **Minimal HUD in the corners:** Roster (top left), Journal (top right), Build (bottom left), ⚙ ⌂ ★ (bottom right), resources pill
  (top centre). Everything else lives on the houses (text plates such as "3 ARRIVALS", "4 READY") or in modals.
- **House click** opens that house's page in a modal over the map. **Hover** is only a soft glow and a brighter plate: buildings never
  scale and no large boxes appear (the global `button:hover` plate is explicitly cancelled for map pieces).
- **Journal** holds the narrator line, the notice board, "Before you march", expeditions done and Abandon Campaign.
- **Quick jumps:** ⌂ scrolls to the village, ★ centres the furthest camp.
- **Life:** chimney smoke on a few houses, pulsing camp fires, warm light pools under houses and lamps, a "road continues" fade at the
  end of the scroll. All of it respects Reduced motion.

## Build mode

Toggled by the corner button (label becomes "Done"). Outside it, clicking empty ground does nothing, and clicking a house opens its page.

- **Add:** `＋ Add building` lists the plans (every building that is not standing); pick one, then click (mouse) or tap twice (touch) a
  free spot. Clicking empty ground never opens the plan list.
- **Move:** drag a house (a green/red ghost shows if the spot is free) or tap a house to select it and tap a free spot (fallback).
- **Demolish:** select a house, `Demolish`, confirm. The plan stays and can be placed again.
- Esc cancels placing, then deselects, then leaves Build mode.
- **TEMP (owner):** all plans are unlocked for testing. Remove `villagePlans()` unlock logic when plan drops on the road exist
  (plans are meant to be found on the road).

## Terrain and decoration

The terrain is mostly empty: a snow clearing round the grid and along the road, forest at the edge. It is painted once on a canvas
(`villageDrawTerrain`) and cached; it is repainted when the layout, size or camp count changes.

- **Paths:** breadth-first search from the cells at the gate; every house sends one trampled path from its door. Paths and road are
  soft stamped trails with ruts.
- **Decoration** (lamps, horizontal fences, small spruces, snow mounds) is **deterministic**: seeded by `villageSig()` (layout +
  richness), never placed on a house or a path, and recomputed when a house moves. **Richness** = houses standing + all upgrade levels,
  so a bigger, better village is livelier (more lamps, fences, trees).
- Cosmetic code only: its own seeded RNG (`villageRng`), never the game RNG.
- Not done yet: seasons / melting snow by week (planned as a later layer).

## Files

| File | Role |
|---|---|
| `js/village-state.js` | `VBUILD` (houses), `VDEFAULT` layout, `villageOn`, `villageData` (repairs saves), place/demolish, plans, richness, signature, house subtitles |
| `js/village-deco.js` | cell geometry (`vPt`, `vCampU`), paths (BFS), decoration, spruce/lamp/fence painters, terrain canvas |
| `js/village-art.js` | SVG for the gate, camp and rumour marker |
| `js/village.js` | world geometry (`villageGeo`), DOM, HUD, modals (house, roster, journal), jumps, pan, resize |
| `js/village-build.js` | Build mode: plan list, placement, drag & drop, tap fallback, demolish, Esc |
| `css/village.css` | all map styling (loads after `expedition.css`) |
| `assets/v-*.webp` | cut-out, high-angle art: coach, graveyard, guild, sanitarium, shop, smith, tavern, abbey, and `v-manor` (the Frozen Manor location) |

Changes to existing files: `hub.js` (`renderHub` hand-over, `hubTab` routing, `hubNarratorLine`), `hub-town.js` (`upgradeCard` split out of
`hubUpgrades`), `ui-modal.js` (Settings row), `index.html` (scripts, css), `dev/types.d.ts`, `dev/dev-smoke.js`.

## State and saving

- `G.village = { houses: { id: [x, y] } }` is the only saved village data (top-left cell of each standing house). A save without it gets
  `VDEFAULT` (all eight houses standing). A demolished house is simply absent; `villageData()` repairs bad or overlapping entries.
- UI-only (not saved): `UI.vBuild`, `UI.vSel`, `UI.vPlace`, `UI.vScroll`. Declared in `dev/types.d.ts`.
- The village choice and the first-visit tip live in the settings (`localStorage` `hollow-estate-settings`).

## How the old hub maps onto houses

| House | Page in the modal |
|---|---|
| Stagecoach | arrivals (`hubCoach`) + Stagecoach Network upgrade |
| Tavern, Abbey | Rest & Treatment (`hubRelief`) + their upgrade |
| Sanitarium | Rest & Treatment (affliction cure) |
| Blacksmith, Guild Hall | their upgrade card (`upgradeCard`) |
| Supplies | button to the provisions step of embark |
| Graveyard | the fallen (`hubGraveyard`) |

Classic `hubTab()` calls (for instance the Journal checklist) are routed to the owning house by `villageTab`; if that house is
demolished a toast says to rebuild it. An open village page is redrawn after every action (`villageRefreshModal`) and closed when the
player leaves for embark.

## Testing

- `npm run check` and `npm run smoke` (50/50). The smoke step "map village" covers: render, house page, Build rules, move/demolish/plan,
  deterministic decoration that avoids houses and paths, embark from a camp. The older smoke steps explicitly select the classic hub.
- Visual check: `index.html?dev=1&seed=1&fixture=hub` (fixtures reset settings, so the map is the default there). Try a narrow window
  for portrait and a short wide one (about 800x370) for small landscape.

## UX decisions and fixes made along the way

- Class name `portrait` collided with the hero portrait class, so the orientation class is `vport`.
- Hover plate bug: the global `button:hover` style painted a dark square behind map pieces; cancelled in `village.css`.
- Labels scale with the cell size so they do not swallow small houses; they sit at the bottom of the house, over the art, so the gate
  strip stays free.
- Build bar is one compact line: top centre on desktop (resources hide while building), above the corners in portrait (where ⚙ ⌂ ★
  hide). A short tip appears when Build starts, and a one-time tip on the first visit.

## Ideas not done

- A painted Road Gate asset (the SVG is the weakest piece, small on the map).
- Seasons and melting snow by week; plans found on the road; more locations (data only).
- Real-device touch testing (tap-select, two-tap placing) and keyboard play of Build mode.
