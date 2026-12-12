# The Hollow Estate — Polish Plan (core + graphics, no new systems)

Sources: live play-through in Chrome (title → village → embark → expedition → combat, no JS errors),
plus a 4-area code audit with adversarial verification. Every item below is a fix to something that
already exists. No new levels, classes, or mechanics.

## Phase 1 — Make the core honest (bugs that change outcomes)
1. **Enemy "allA" skills do nothing** — Baying Howl, Grave Sweep, The Lantern Screams are animation only (boss stress AoE is a no-op). Change `to:'allA'` → `'allE'` on those 3 enemy skills (`data.js` ~60/70/76); fix telegraph in `combat.js:20`.
2. **Retreat works mid-combat** as a free escape. Guard `retreatClick` (`scene-hud.js:52`) and `retreat()` (`expedition.js:434`) with `EXP.combat`; disable the button in combat.
3. **"Relics of the House" is often unwinnable** (needs 3 relics, curios give one only 75%). Make gather-mission curios deterministic (`expedition.js:400`).
4. **Retreat after objective complete forfeits reward** while the preview implies otherwise. Fix text or make it keep the reward (`expedition.js:434`, `scene-hud.js:180`).
5. **Telegraph lies**: enemy intent shown ≠ skill used. Roll `u.nextSkill` at round start; show and use it (`combat.js:526/145`).
6. **Buffs stack without limit** (PROT clamps at 85 → near-immune Knight). Refresh same-source buffs instead of pushing (`combat.js:367/438`).
7. **Stress resolve is unreliable**: unawaited `checkResolve`, flee/bark stress skips resolve check, heart-attack HP overwritten on sync (`combat.js:205/178/190`). Route all stress through `applyStress`.
8. **Widow Wraith idles at rank 1** — widen Grave Touch to ranks 1–4 (`data.js:61`).
9. **Keyboard handler has no focus/modal guard** — Space/Enter hijacks buttons and fires skills under open modals (`expedition-input.js:49`).
10. **Save robustness**: validate `missionId`, `room`, `map.adj` in `normalizeSave`; surface save failures; muted campaigns start the drone (`hub.js:36`).

## Phase 2 — Combat feel (the part players touch most)
- Spawn damage floaters/log **before** awaiting the death animation (killing blow number currently ~1s late) (`combat.js:408`).
- Trim enemy-turn sleeps (430/520/460/420 ms → ~250–300) or fold the ROUND banner into the first turn; pacing is slow with no player speed control.
- **Floating text collides**: "+12 STRESS", "2", "REFUSES TO DIE" stack unreadably (seen live). Queue/offset floaters and banners.
- **Downed (0 HP) heroes look healthy** (seen live) — desaturate/dim sprite plus a Death's Door marker.
- Flee is nearly free and rerolls the enemy set: keep the room's enemy composition on flee.
- Tuning pass *after* playtesting: heals (2–5 / 4–8) look weak vs 5–15 dmg hits; stun has no enemy resistance (boss can be chain-stunned).

## Phase 3 — Graphics polish
- **Stage composition**: party+enemies sit left of centre with dead space right (seen live). Centre the formation in `scene-layout.js`.
- **Plate overpaint**: draw all sprites, then all nameplates/HP bars (`scene-render.js:1347`).
- **Clip leak**: wrap `drawScene` in `save()/restore()` (clip shrinks during screen shake) (`scene-render.js:94`).
- FIGCACHE is FIFO not LRU → hitches after ~48 variants; make LRU, raise limit (`scene-render.js:658`).
- Rank markers under sprites are tiny; combat background is darker/blurrier than the corridor — unify grade.
- Idle-sway seam hairline at ankle; snow/dust spawn tied to frame rate (use dt accumulator).
- Image `onerror` placeholder; `ctx.filter` fallback for Safari/iOS.
- Cache DOM lookups / ResizeObserver instead of per-frame `offsetHeight`.

## Phase 4 — UI / CSS hygiene
- Embark screen: sticky footer covers hero move/remove buttons; snow draws over text (seen live). Lower `#snow`/`.vignette` z-index (30), pad the footer.
- Title subtitle ("Beneath Ještěd · Est. Never") has low contrast over the house.
- Skill bar shows only rank dots; add short desc/damage preview on hover/focus.
- Modal re-render loses scroll and focus on every action; add `role=dialog`, focus management.
- Text-size setting scales almost nothing (hard-coded px) — move to rem.
- Delete ~60 lines of dead CSS from the old DOM combat renderer; remove duplicate rules.
- Topbar Sound button goes stale after toggling in Settings; one shared `applyMute`.
- Hub `render()` rebuilds everything and drops focus; refocus by `data-act`.

## Suggested order
Phase 1 (≈1 day, mostly 1–5 line edits) → Phase 2 → Phase 3 → Phase 4.
After Phase 1–2, do a proper hands-on balance playtest before touching numbers.

## Caveats
Audit was static reading; the live run was scripted and only passed most combat turns, so balance
calls (healing, stun, stress) are unverified. Safari/mobile paths were not run.
