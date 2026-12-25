# Performance: why the game runs smoothly on a phone, and how it stays that way

Read this before drawing anything new. The look is drawn at runtime and stays so; the rule is only **who does the work, and how often**.

## The six rules
1. **Motion is never baked.** No flipbooks, no sets of frames. A figure in motion is posed on the GPU for the frame that shows it (the figure press).
2. **What stands still is painted once.** Vectors, gradients and words go into a *still* and are copied until something about them changes.
3. **A frame has a budget**, counted in screens painted, not in milliseconds. A phone chokes on filled pixels first: ten full-screen washes
   cost more than a thousand small strokes.
4. **The village is moved by the compositor alone.** Only `transform` and `opacity` of HTML boxes (or a whole `<svg>`) move; the main thread sleeps.
5. **Nothing runs unseen.** A loop or an animation ends when its screen is left or drawn anew.
6. **No frame prepares anything.** What the party meets next (a find, a camp, a room, a foe) is painted while it still walks there, a few milliseconds at
   a time between frames (`scene-ahead.js`). One object with its brushwork and light costs a phone 100 to 200 ms: nobody may meet that in one frame.

## Which tool
| To draw | Use | Where |
|---|---|---|
| a hero or an enemy on stage | `drawSprite` (asks the press by itself) | `scene-press.js`, `scene-press-gl.js` |
| a layer of a room's or the road's backdrop | `bgLayers(ctx,name,key,dim)` then `.layer(name,y,h,draw,live)` | `scene-bg-fx.js` |
| a prop, plate, sign or badge with details | `still(ctx,name,key,x,y,w,h,draw)` | `scene-still.js` |
| ground that scrolls with the walk | `strip(ctx,name,key,cam,y,h,paint)` | `scene-still.js` |
| many small dots (snow, dust) | copies of one small picture (`fxDot`, `fxStamp`): the GPU takes hundreds in one go. Not a shape each, and **not one shape of them all** | `scene-fx-draw.js` |
| a round glow, a pool of light, a soft shadow | `softGlow(ctx,ramp,x,y,rx,ry,alpha)`, never a new `createRadialGradient` a frame | `scene-still.js` |
| an object with brushwork and light | `campBake(key,w,h,draw)`; it is found and painted ahead by itself, as long as the room's drawing code calls it | `scene-camp-art.js` |
| a big picture of a room or a region | a generator that `yield`s between its parts, lined up in `stageAhead` with `aheadJob` | `scene-ahead.js` |
| the darkness and the colour grade | already one veil a third of the size: add a light with `sceneLight`, not another full-screen pass | `scene-render.js` |
| the road map | `roadLandCanvas`: one picture per state (`roadLandKey`), painted ahead by `roadMapAhead` while the party stands | `expedition-map-land.js` |
| a villager who walks | `villageWalkOne`: a strip of 16 poses stepped through | `village-stride.js` |
| anything that moves in the village | CSS on `transform` / `opacity` | `css/village.css`, "Life" |

**The key of a still** must hold everything its picture depends on (numbers rounded to what the eye can tell). Too little: it shows something stale.
Too much, e.g. the time: it is painted in every frame and gains nothing. What flickers, falls or sways is drawn live on top (`live`).
No `sceneLight` and no tap area inside a still's `draw`: it does not run every frame.

**When the party stops** nothing is kept at once. `bgLayers(...,slow)` waits a third of a second (`BG_WAIT`), then paints one piece of the backdrop every `BG_PACE`
ms while the scene is still drawn directly, which looks the same, and shows the kept pieces when all are there. A layer with much in it is given as a
list of drawings, one a frame. All in one frame, as it was before, is a freeze at every crossroads. Ground strips are painted half a screen ahead.

## Made ready ahead (`scene-ahead.js`)
`stageAhead()` is called when the party arrives, sets out or has won a fight. It lines up, soonest needed first: the party's parts, every object that can come
into view (it runs the object's drawing code once into nowhere, which tells the sprites it needs), the rooms next door, also with the measures of a
fight where foes wait (`asInFight`), the mountains of the next region and all foes `foePool` names.
- A new object needs nothing: if `drawExteriorObject` / `drawRoomObject` draws it with `campBake`, it is ready in time. A new source of foes goes into `foePool` (`combat.js`).
- A long piece of work is a generator: `yield` after every few milliseconds of it. `runSteps` does it all at once where that is really wanted.
  Called like a plain function a generator does nothing at all; `check` fails on that.
- The party's own figures are lined up while it packs (`partyAhead`). On stage a slice of it is done right after each frame (`aheadFrame`), a
  quarter as much while the party walks or fights, and then nothing for foes unless it walks to a fight: at a signpost nobody sees a late frame. The slice keeps to the pace of the phone (`aheadPace`): when
  frames after work take longer on average than frames left alone it gets shorter, but never less than a seventh of a frame. It was `requestIdleCallback`
  once: a busy phone has no idle time, so the line never came to its end, and foes and finds were painted in view.
- When the party is faster than the line: a sprite is shown as drawn and gets one layer of light a frame, a figure steps in a moment later, a room is finished at once.
- An enemy's painting is unpacked by the browser beside the game (`pressPicJob`: a fetched file, `createImageBitmap`). Only over http; on `file://` a canvas
  does it in the frame, so **measure trips over http** (`python3 -m http.server`), as players get them.

## Things that look harmless and are not
- `el.style.setProperty('--x',..)` on the game shell: every element that inherits it is styled anew. Set it on the element that uses it (`barSizes`).
- Reading `offsetHeight` or `getComputedStyle` after writing: the page is laid out at once. Read first, write what changed (`setHTML`).
- A bar that changes its height for a moment: the stage is laid out for it, and every still of the backdrop is painted again.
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

## Numbers from a real phone (`js/dev-stats.js`)
Open the game with `?devmenu=1`, then **Dev → Performance → Stats on screen**, play until it stutters, **Copy report**, and paste it to whoever looks into it.
Nothing is sent anywhere by itself. While it is off no function is wrapped; while it is on it costs a little itself. How to read the report:
- *WHERE*: each part of the game, the road by stretches of five crossroads. *own work ms* near the length of a frame: our code is too slow there. Small
  own work and still many late frames: the painting or the GPU is, so look for painted screens (`frameCost`), not for slow functions.
- *WORST STUTTERS*: `game code + page layout + painting / GPU`, then what ran in the late frame, and in the frame before it: a canvas painted in one
  frame is often paid for in the next. `painted X`: a still was painted, `ahead X`: a job of the line, `figures`: the figure press, `late X`: not ready in time.
- *page layout* is told only by Chrome (`long-animation-frame`); elsewhere it hides in the last number.
A new heavy function gets its name in `DSTAT_WORK`.

## What guards it
- `npm run check` fails on an endless CSS animation of anything but `transform` / `opacity`, or one with a filter or blend mode (exception: `/* check-ok */`
  on the first line of the rule).
- `npm run smoke -- perf --gl` (part of `npm run verify` for the files concerned) counts what a frame paints on the road, walking, at every camp and find, in a room and in a fight, what
  all canvases weigh, that nothing comes on stage which was not lined up ahead (`AHEAD.missed`), that a fight is laid out once, that a walk through a full storm stays within the walk's budget, that a backdrop is kept piece by piece, and what an idle village asks of the main thread. `BUDGET` is in `dev/dev-perf.js`. It counts, it does not time, so a slow machine does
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

Second round, trips on the same emulated phone. Longest stretch in which the game answers nothing (setting out: longest pause between two frames):
| | before | after |
|---|---|---|
| the fight opens, in an estate room / in a mine room | 226 ms / 429 ms | 65 ms / 87 ms |
| after the win | 160 to 175 ms | 55 to 60 ms |
| the way to camp 1 | 150 to 160 ms | 57 to 61 ms |
| setting out, first 3 s on the road / the next 3 s | 0.67 to 0.73 s / 70 to 80 ms | about 0.4 s / 20 to 30 ms |
| camp 1, gradients / paths a frame | 42 / 260 | 15 / 76 |
| the stage laid out when a fight opens | 2 times | once |

Third round, the road beyond camp 1 (depth 7 to 9, nine ways each, same phone), on average:
| | before | after |
|---|---|---|
| longest pause between two frames on a way, with the arrival | 176 ms (167 to 183) | 87 ms (67 to 133) |
| frames later than 25 ms while walking a way / in the 2 s of standing after it | 23 / 8 | 17 / 33 |
| shapes a frame, most of them snow | 147 | 49 |
| all that may come next is ready (standing at a crossroads after camp 1) | not within 14 s | 13 s |
| longest pause while a fight opens at a crossroads / frames later than 25 ms round it | 200 ms / 24 | 133 ms / 40 |

The freezes are gone because their work is spread, not because there is less of it. The late frames it costs fall where the party stands.

The first four rows of the first table, all times of the second and the third: CPU slowed four times, and the drawing onto the stage left out, because this was measured without a real GPU, which does that part on a phone.
So they say what the phone's processor is spared, not how many frames a second a certain phone shows.
