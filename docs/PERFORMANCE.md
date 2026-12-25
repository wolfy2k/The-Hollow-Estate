# Performance: why the game runs smoothly on a phone, and how it stays that way

Read this before drawing anything new. The look is drawn at runtime and stays so; the rule is only **who does the work, and how often**.

## The five rules
1. **Nothing is baked ahead.** No flipbooks, no sets of frames. A figure in motion is posed on the GPU for the frame that shows it (the figure press).
2. **What stands still is painted once.** Vectors, gradients and words go into a *still* and are copied until something about them changes.
3. **A frame has a budget**, counted in screens painted, not in milliseconds. A phone chokes on filled pixels first: ten full-screen washes
   cost more than a thousand small strokes.
4. **The village is moved by the compositor alone.** Only `transform` and `opacity` of HTML boxes (or a whole `<svg>`) move; the main thread sleeps.
5. **Nothing runs unseen.** A loop or an animation ends when its screen is left or drawn anew.

## Which tool
| To draw | Use | Where |
|---|---|---|
| a hero or an enemy on stage | `drawSprite` (asks the press by itself) | `scene-press.js`, `scene-press-gl.js` |
| a layer of a room's or the road's backdrop | `bgLayers(ctx,name,key,dim)` then `.layer(name,y,h,draw,live)` | `scene-bg-fx.js` |
| a prop, plate, sign or badge with details | `still(ctx,name,key,x,y,w,h,draw)` | `scene-still.js` |
| ground that scrolls with the walk | `strip(ctx,name,key,cam,y,h,paint)` | `scene-still.js` |
| a round glow, a pool of light, a soft shadow | `softGlow(ctx,ramp,x,y,rx,ry,alpha)`, never a new `createRadialGradient` a frame | `scene-still.js` |
| the darkness and the colour grade | already one veil a third of the size: add a light with `sceneLight`, not another full-screen pass | `scene-render.js` |
| a villager who walks | `villageWalkOne`: a strip of 16 poses stepped through | `village-stride.js` |
| anything that moves in the village | CSS on `transform` / `opacity` | `css/village.css`, "Life" |

**The key of a still** must hold everything its picture depends on (numbers rounded to what the eye can tell). Too little: it shows something stale.
Too much, e.g. the time: it is painted in every frame and gains nothing. What flickers, falls or sways is drawn live on top (`live`).
No `sceneLight` and no tap area inside a still's `draw`: it does not run every frame.

## Things that look harmless and are not
- `filter`, `backdrop-filter`, `mix-blend-mode` on something that moves: one more render pass each, in every frame.
- Animating anything inside an SVG, or `z-index`, `box-shadow`, `background`, `width`: the page is styled and painted anew in every frame. **One** such
  animation wakes the whole page: every other animation is then updated on the main thread too.
- `el.animate()` on an element that is then removed: it runs on, and nothing can draw it for the compositor, so it wakes the page as above until it
  ends. Keep it in a set and cancel it (`villageWalksEnd`). The same for an animation whose keyframes are all alike.
- A `requestAnimationFrame` loop that only looks whether it has work. Start it when there is some, let it end when there is none (`snowWake`, `tween`).
- `ctx.filter`, `shadowBlur`, `getImageData` in a frame: the canvas leaves the GPU, or waits for it.

## The pace keeper (`scene-quality.js`)
The last resort, for a phone slower than expected: after two slow seconds the stage is painted at 1.25, then 1.05 canvas pixels per CSS pixel instead of 1.5.
Words and buttons are HTML and stay sharp. It learns: a step that did not help is taken back, and it tells a capped frame rate from a slow phone.
Off in dev sessions; `?pace=1` turns it on.

## What guards it
- `npm run check` fails on an endless CSS animation of anything but `transform` / `opacity`, or one with a filter or blend mode (exception: `/* check-ok */`
  on the first line of the rule).
- `npm run smoke -- perf --gl` (part of `npm run verify` for the files concerned) counts what a frame paints on the road, walking, in a room and in a fight, what
  all canvases weigh, and what an idle village asks of the main thread. `BUDGET` is in `dev/dev-perf.js`. It counts, it does not time, so a slow machine does
  not fail it. Over budget: find the layer that lost its rest (its key changes each frame) before raising the number. `&cost=1` in a `?smoke=perf` URL logs the numbers.
- Real speed: `npm run bench -- fixture=combat --thr=4 --size=412x860` on a computer with a GPU, or a phone over USB with `chrome://inspect` → Performance.

## Where it came from (measured 2026-12 on an emulated phone, 412x860, before and after)
| | before | after |
|---|---|---|
| main thread blocked in the first 10 s, road / fight | 4.5 s / 4.9 s | 0.4 s / 0 |
| longest freeze meanwhile, road / fight | 0.32 s / 0.40 s | 0.09 s / 0 |
| freeze on the first tap on a skill card | 0.5 s | none |
| the scene's own work a frame, road / fight | 95 ms / 17 ms | 5 ms / 5 ms |
| memory of all canvases, road / fight | 190 / 290 MB and growing | 41 / 32 MB |
| screens painted a frame, road / room / fight | 11.8 / 8.3 / 9.4 | 6.4 / 3.7 / 3.8 |
| gradients made a frame on the road | 79 | 15 |
| village at rest, main thread | 210 to 310 ms a second | 7 to 19 ms a second |
| village, render passes a frame | 28 | 7 |

The first four rows: CPU slowed four times, and the drawing onto the stage left out, because this was measured without a real GPU, which does that part on a phone.
So they say what the phone's processor is spared, not how many frames a second a certain phone shows.
