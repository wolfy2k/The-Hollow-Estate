# The Hollow Estate — UI/UX & Graphics Plan

**Scope:** polish only. No new systems, mechanics, classes, levels or content. Vanilla JS + Canvas 2D + CSS,
no libraries, reuse the existing `assets/*.webp`. Items that would need new art are marked *(optional, new art)*.

**How this plan was made:** 21 desktop (1400×900) and 5 phone (375×812) screenshots covering every screen,
then five independent design reviews (art direction, combat readability, UX flow, mobile/accessibility,
exploration/HUD), one merged plan, and an adversarial critique that removed out-of-scope items and corrected
implementations that would not work. Corrections from the critique are already folded in below.

## The problem in one sentence
The title screen and the canvas scenes look like a painted game; the hub, embark, modals and summary look like
a dark-mode web dashboard, and inside the canvas the figures, doors and props look pasted onto the paintings.

## Target look
One painted world from title to summary. Every surface uses the material the canvas stat plates already use:
near-black ink, gold hairline edges, teal moonlight and amber lantern light, with the paintings visible behind
translucent panels. Heroes stand *in* the lantern-lit room instead of being outlined stickers. Combat text never
covers the numbers the player is watching. The hub feels like a quiet ledger by the fire with one clear next step.

## Principles
1. **One material everywhere** — DOM panels, modals, skill bar and map use the canvas plate look; the slate-blue tokens go.
2. **Tokens before screens** — every later change uses the Phase 1 palette, type scale and button tiers.
3. **Light carries contrast, not outlines** — glow is reserved for "acting now" and "valid target".
4. **Never cover the number** — floaters, telegraphs and plaques never sit on HP/stress readouts or the object being decided on.
5. **One glyph, one meaning** — one symbol per concept (crest, curio, strongroom, affliction, Death's Door).
6. **Explain every disabled control in visible text** — touch has no hover tooltips.
7. **Shape and colour together** — keep the existing redundant cues (dashed/solid rings, hatching, ticks, ▼/◆).

## Protect (do not break)
- Title screen (palette reference for everything else).
- Canvas lighting stack: torch darkness, lantern pools, contact shadows, warm-centre/cool-edge grade.
- Contextual depth of field (sharp while travelling, blurred only during decisions).
- Locked combat camera, capped shake/hit-stop only on crits, lethal and heavy blows.
- Honest enemy intent (rolled once), preview strip with "may kill", two-step retreat confirm.
- Village place medallions and the phone tile grid; keyboard controls; single Reduced-motion setting.
- Cinzel + Crimson Pro pairing and the stroked SVG provisions icons.

---

## Phase 1 — Foundations: one material, type scale, painted backdrops
*Mostly CSS. Every later phase builds on this.*

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 1.1 | **Re-tokenise `:root` to ink-and-gold.** `--panel-bg: linear-gradient(180deg,rgba(14,13,12,.86),rgba(6,8,11,.92))`, `--line: rgba(201,164,92,.28)`, `--line-strong: rgba(201,164,92,.6)`. Apply to `.panel`, buttons, `.skill-card`, `#minimap`, modal and summary so DOM and canvas share one material. Optional CSS-only gold corner brackets on major panels. *(style.css:3, :8, :61, :290)* | M | high |
| 1.2 | **Painted backdrops behind management screens.** Hub over `village.webp`, embark over `hall.webp`/`place-gate.webp`, graded like `bgBackdrop` (dark gradient + slight blur/desaturate). Put the image on its own fixed layer **under** the snow (e.g. `body.hub-bg::before{position:fixed;z-index:0}`), not on `.screen`, or the snow disappears. Avoid `background-attachment:fixed` (broken on iOS). | S | high |
| 1.3 | **Snow behind the UI.** Snow falls between painting and cards on hub/embark; foreground snow only on the title. Halve flakes under 560px. *(style.css:34, ui.js snow init)* | S | medium |
| 1.4 | **Type scale.** `--fs-display/h2/h3/body/meta/micro`, all × `var(--ts)`; map the ~12 ad-hoc Cinzel sizes onto them. Cinzel for titles, names, tabs, verbs; Crimson Pro for prose and numbers. Use `text-wrap:balance`, `nowrap` only ≥900px (the hub title overflows phones otherwise). | M | medium |
| 1.5 | **Button tiers and states.** Primary (blood red, unchanged), Secondary (warm ink + strong gold line), Quiet (no fill: sort chips, Sound, Abandon Campaign). Tabs become a ledger strip with a 2px gold underline for the active tab (no ◆ glyph — that means crests). Distinct selected / focus / disabled styles. *(style.css:8-15; hub tab markup)* | M | high |
| 1.6 | **Glyph hygiene.** ◆ = crests only (danger and upgrade levels use ●○ pips); relics ✧, trinkets ❖, curio ✦; ☠ only for Death's Door. Replace emoji-prone ⚡ (also drawn on canvas in `drawBars`) with a text glyph or small drawn bolt. | S | medium |

## Phase 2 — Combat readability and impact
*Local to `floater()`, `drawPlate`, `drawBars`, `drawUnit`, `enemyAct`. No change to turn timing or balance.*

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 2.1 | **Plate-aware floaters.** Cache each unit's plate rect; when a floater would land in the plate band, place damage on the torso and stack status tags below it. Quieter, shorter barks so they never overprint numbers. *(scene-layout.js floater, scene-render.js floater draw)* | M | high |
| 2.2 | **Threat telegraph on stage.** Pick the enemy's target before the lean and mark the threatened hero(es) with a pulsing dashed red ring and ▼ (reusing the target-ring code). Rename the DoT intent from "affliction" (confusable with hero afflictions) to "blight/bleed". | S | high |
| 2.3 | **Readable intent chip, plates that hold still.** Intent as the leftmost plate chip with its own glyph, always-reserved chip row so plates don't jump. **Only call `intentOf` outside the `anim` phase** — calling it from the render loop mid-action would re-roll the next skill. | S | high |
| 2.4 | **Damage trail on HP bars.** A pale "lost HP" strip that holds 0.35s then drains; plate shakes with the victim. Red edge vignette when a *hero* is hit instead of a full-screen red flash on every hit. *(drawBars, flash draw, combat.js)* | S | high |
| 2.5 | **Darken non-targets instead of fading them.** Cached "dim" figure variant (brightness .42, saturate .35) at full alpha, instead of `alpha*=.5` ghosts. | S | medium |
| 2.6 | **Predicted damage on the target's HP bar.** Solid segment for min, hatched pulsing segment for max; "KILL" tag for enemies, "DD" for heroes (not ☠). Uses data `targetPreview` already computes. | S | medium |
| 2.7 | **Legible plate numbers.** HP/stress fonts from `L.name` instead of fixed 9.5px/8.5px, following the Text-size setting; ≤3 chips + "+n". Keep plate width at `clamp(L.spacing-8,…)` or narrower (don't widen — it worsens phone overlap). | M | high |
| 2.8 | **Spread wide enemies.** Two Hounds overlap ~80px and the front one runs into the front hero (d18). Space ranks by each enemy's drawn width, max ~15% overlap, compress toward the centre gap. | M | high |
| 2.9 | **Turn-order chips cropped to faces.** Zoomed `object-position` crop, side band (gold heroes / crimson enemies) plus a shape difference for enemies. | M | medium |
| 2.10 | **Style the combat dock.** It is an unstyled band during enemy turns (d18/d19). Give it the ink material, turn status as a Cinzel headline in the intent colour, last log line below, narrator above. | S | medium |

## Phase 3 — Canvas art integration and exploration clarity

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 3.1 | **Re-tune the figure bake.** Outline offset 9→5, alpha .96→.75; rim blur 26→16, warm .95→.7, cool .85→.5; `brightSprite` to brightness 1.08 / saturate 1.1 / contrast 1.05; backdrop saturate .52→.62, brightness .66→.70. Strong glow only for active unit and valid targets. Check readability at low torch. *(scene-render.js:558, :644-658, :208-222)* | S | high |
| 3.2 | **Grade doors and props into the painting.** Doors and curio props are flat vector shapes with an always-on gold stroke that reads as a UI button. Overlay a clipped slice of the room painting (`soft-light`/`overlay` .3-.4), vertical shade, lantern-side edge light; dark stroke normally, gold only on hover/available. Unvisited doors get a soft pulse (the tutorial says "glowing door" but nothing glows, d13). *(drawDoors, drawRoomObject)* — painted door/prop sprites are *(optional, new art)*. | M | high |
| 3.3 | **Recompose the curio moment.** The party walks into the doors, the knight covers the table, a nameplate covers the curio label (d16). Reserve a gap around the object in `doorLayout`, recede doors (alpha .35, no plaques) during approach/choice, stop the approach short of the object, show the choice label clear of plates. | M | high |
| 3.4 | **Torch meter and darkness bands.** Wider bar with 25/50/75 ticks, colour per band (radiant → flickering), short label flash on a band drop; darkness eases in continuously instead of being zero above 85. | S | high |
| 3.5 | **Map overlay.** Estate palette keeping every shape cue, a shorter honest legend, bigger nodes; place it away from the doors you're deciding on (it currently covers them, d14) and recede the doors while open. | M | high |
| 3.6 | **Exploration dock.** "Burn Oil · +N light" with N = what you'd actually gain, disabled as "Lantern full" at 100; "Eat · −4 food" dimmed when the party is rested; counts as sub-lines; the room's primary action (Investigate / Loot / Rest) visually leads. | S | medium |

## Phase 4 — Hub, embark and summary flow

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 4.1 | **Expedition summary as the payoff.** One row per hero: portrait bust, XP, small stress bar with the change coloured, gained quirks as positive/negative chips. Drop the duplicate "Survivors" line. Stronger scrim (`rgba(3,5,8,.82)` + blur) so the live scene's plates and door plaques don't compete (d21). | M | high |
| 4.2 | **Compact village scene on tabs.** Full scene only on "The Village"; other tabs get a ~140px strip. Static topbar + `.tabs{position:sticky;top:0}`; remove the `scrollTo` hack in `hubTab()`. | M | high |
| 4.3 | **"Before you march" checklist on the Village tab.** Replace the duplicate summary cards with jump buttons from existing data: most-stressed hero → relief, new arrivals → coach, affordable upgrade → upgrades, unequipped trinket → hero, "Ready: N heroes" → embark. | M | medium |
| 4.4 | **Visible reasons on every disabled spend button.** One `needText()` helper ("Need 1 more bust", "Max level", "Stress too low", "No slots this week") under disabled buttons in Upgrades, Relief and hero detail (d07: Guild Hall greyed out with no reason). Note "sits out next expedition" on rest buttons; sort Relief by stress. | S | high |
| 4.5 | **Spend feedback.** A small `toast()` helper (reduced-motion aware) for recruit, upgrade, relief and equipment; gold counter pop; upgrade rows preview next-level stats. | S | medium |
| 4.6 | **Embark: one place per hero.** Rank slots become the remove buttons (with aria-labels) *before* selected heroes leave the grid, otherwise deselecting breaks. Grid shows only available heroes as compact portrait tiles. Stress and gold warnings move into the sticky bar above the button; gold shown as "179g · 1200 → 1021". | M | high |
| 4.7 | **Portraits as framed busts.** Crop to the head and shoulders on a dimmed hall-painting ground with an inner gold frame. *(style.css .portrait, .slot img)* | S | medium |
| 4.8 | **Stagecoach clarity.** "Arrival" chip instead of "Ready", one-line role from the skills' ranks, full-width Recruit button, roster composition line; Fullscreen moves to a corner icon on the title. | S | low |

## Phase 5 — Mobile and accessibility

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 5.1 | **Portrait skill bar.** Horizontal scroll-snap cards ≥96px wide, 12px+ names, readable rank pips, no key hints on touch. | M | high |
| 5.2 | **Onboarding card + non-truncating narrator.** First-run tips in a dismissible guide card ("Got it"), split the long opening tip into two short ones; the narrator never ends in "…" on phones (m04/m05). | M | high |
| 5.3 | **Modal focus trap and ARIA.** Tab/Shift+Tab trap, restore focus on close, `aria-pressed` on settings toggles and mute, labels on icon buttons. | S | high |
| 5.4 | **Phone chrome diet.** Under 560px: Sound leaves the topbar (it's in Settings), Help/Settings become 44px icon buttons, resources on one row; embark footer becomes one summary line + full-width 48px button. | M | high |
| 5.5 | **Portrait combat action bar.** Two groups (Move/Pass/Flee and provisions as icon + count), 44px minimum targets, Flee last with a warning border. | M | medium |

## Phase 6 — Signature polish

| # | Item | Effort | Impact |
|---|------|--------|--------|
| 6.1 | **Death as a dissolve.** White flash, crossfade to the cached silhouette, small tilt (.25 rad, not 1.25) and sink, dissolve from the top with motes along the edge. | M | medium |
| 6.2 | **Skill hover preview.** Hovering a skill card shows its valid targets at ~40% ring alpha before selecting. | S | low |

## Deferred / owner decisions
- **Painted door and curio sprites** — biggest exploration art upgrade, but needs new art (3.2 gets most of the benefit without it).
- **Shared inline-SVG icon set (~20 icons)** — new icon art; Phase 1 glyph hygiene covers the worst of it.
- **Target-rank pips on enemy intent ("⚔ 1·2")** — reveals new tactical information, so it changes balance. Owner's call.
- **Per-room rim-light colour** — revisit after 3.1.
- **OS-seeded "gentle" reduced motion** — the code deliberately removed OS seeding (it froze characters on Windows); keep the single setting.
- **Room-arrival banner** — removed: collides with the combat/curio banners on arrival and adds friction.

## Suggested order
Phase 1 first (it changes the feel of every screen for a few hours of CSS), then 2 and 3 (the screens players
stare at most), then 4, 5, 6. Re-shoot the same 26 screenshots after each phase to compare before/after.
Evidence screenshots: `C:\Temp\claude\s\409867403827\scratchpad\shots\` (scratchpad; may be cleared on reboot).
