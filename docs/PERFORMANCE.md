# Performance: why the game runs smoothly on a phone, and how it stays that way

Read this before drawing anything new. The look is drawn at runtime and stays so; the rule is only **who does the work, and how often**.

## The nine rules
1. **Motion is never baked.** No flipbooks, no sets of frames. A figure in motion is posed on the GPU for the frame that shows it (the figure press).
2. **What stands still is painted once.** Vectors, gradients and words go into a *still* and are copied until something about them changes.
3. **A frame has a budget**, counted in what the graphics chip gets to do, not in our milliseconds: screens painted, and *jobs*. Our own code took 3 ms of a
   frame on the phone that ran at 36 frames a second; the browser's drawing process, which no script can see, took the rest (see "What a drawing costs").
4. **The village is moved by the compositor alone.** Only `transform` and `opacity` of HTML boxes (or a whole `<svg>`) move; the main thread sleeps.
5. **Nothing runs unseen.** A loop or an animation ends when its screen is left or drawn anew.
6. **No frame prepares anything.** What the party meets next (a find, a camp, a room, a foe) is painted while it still walks there, a few milliseconds at
   a time between frames (`scene-ahead.js`). One object with its brushwork and light costs a phone 100 to 200 ms: nobody may meet that in one frame.
7. **No image file is drawn onto a canvas.** `picOf(src)` (`pictures.js`) keeps it unpacked. An `<img>` nobody drew for a moment is thrown away by the
   browser and unpacked again *in the middle of the frame* that draws it next: 230 ms at every crossroads, for the snow of the road map.
8. **No frame paints a crowd of shapes.** The game says a thousand fills in 5 ms; the browser then draws them for 50 ms or more. So a slice of time does not
   bound such work: a big picture is a generator that hands out a hundred or two of its shapes a step, one step a frame (a job that returns `null` ends its slice).
9. **What stands far away is not painted anew for a few pixels.** The stage is a little higher or lower in a fight, with larger text, with the bar of the browser.
   A picture whose cache key holds the exact height is then painted again in the very frame in which the fight opens. `extLike(map,kind,h)` gives the one that is
   there, up to a tenth off, and it is drawn at the size asked for.

## What a drawing costs
Measured with the canvas really on the GPU (Chrome, below), 40 to 200 of each in a frame. This is time of the browser's drawing process, not ours:
| | each |
|---|---|
| the same picture again, or another place of the same **sheet**, same blend mode; turned, stretched, more or less clear | about 5 µs |
| a picture from another canvas, or the blend mode changes | 20 to 40 µs |
| a small filled shape, a gradient | 15 to 20 µs |
| **a line or an outline** (`stroke`), a clip that is not a plain box | **90 µs** |

So small things live together on one sheet (`scene-sheet.js`), equals are drawn after each other, and nothing small is stroked live: a lantern is three
pictures, a flame is one picture stretched and leant over, a spark a dot pulled long. A canvas or an `ImageBitmap` makes no difference.

## Which tool
| To draw | Use | Where |
|---|---|---|
| a hero or an enemy on stage | `drawSprite` (asks the press by itself) | `scene-press.js`, `scene-press-gl.js` |
| a small thing drawn every frame that only moves, turns, stretches or fades | `sheetLay(ctx,key,x,y,w,h,draw)`: painted once onto the sheet, sharp for its scale | `scene-sheet.js` |
| a picture from a file, on a canvas | `picOf(src,came)`, null while it is coming; ask early | `pictures.js` |
| a layer of a room's or the road's backdrop | `bgLayers(ctx,name,key,dim)` then `.layer(name,y,h,draw,live)` | `scene-bg-fx.js` |
| a prop, plate, sign or badge with details | `still(ctx,name,key,x,y,w,h,draw)` | `scene-still.js` |
| ground that scrolls with the walk | `strip(ctx,name,key,cam,y,h,paint)` | `scene-still.js` |
| many small dots, sparks, drops (snow, embers) | copies of one small picture (`fxDot`, `fxDash`, `fxStamp`): the GPU takes hundreds in one go. Not a shape each, and **not one shape of them all** | `scene-fx-draw.js` |
| a round glow, a pool of light, a soft shadow | `softGlow(ctx,ramp,x,y,rx,ry,alpha)`, never a new `createRadialGradient` a frame | `scene-still.js` |
| an object with brushwork and light | `campBake(key,w,h,draw)`; it is found and painted ahead by itself, as long as the room's drawing code calls it | `scene-camp-art.js` |
| a big picture of a room or a region | a generator that `yield`s between its parts, lined up in `stageAhead` with `aheadJob` | `scene-ahead.js` |
| the darkness and the colour grade | already one veil a third of the size, painted anew only when a light moved by more than a pixel or after 90 ms (`veilMoved`): add a light with `sceneLight`, not another full-screen pass | `scene-render.js` |
| the stage or the village map looked at from nearer (pinch) | a CSS transform on the canvas / the world (`js/zoom.js`): no still is painted anew for it, so never put this zoom into `ctx` | `zoom.js` |
| the road map | `roadLandCanvas`: one picture per state (`roadLandKey`), painted ahead by `roadMapAhead` while the party stands | `expedition-map-land.js` |
| the maps of a house, prison, mine, the summit | the place once an expedition, ahead (`planMapAhead`); a new room or light only lays the light on it again (`planPicture`) | `expedition-map-plan.js` |
| a villager who walks | `villageWalkOne`: a strip of 16 poses, painted once into a picture (`villageStride`), stepped through | `village-stride.js` |
| **one** hero standing in a village window | `heroFigHTML` / `heroFigure`: the press at 20 poses a second while it can be seen. Not for lists: four at once made 40 % of the frames late | `village-hero.js` |
| anything that moves in the village | CSS on `transform` / `opacity` | `css/village.css`, "Life" |
| small pictures in a list drawn anew at every tap (the plans of Build) | a canvas of each, painted once while the village shows (`villageThumbs`) and put into its place after `innerHTML`. A new `<img>` is unpacked by a phone after the list shows: empty cells, then pictures | `village-build.js` |
| something new on the village map | a piece `[name, html]` in `villagePieces`: after a tap only the pieces whose text is another are replaced | `village-keep.js` |
| something painted on the ground of the village map | in `villageDrawTerrain`, which paints one sheet of the road at a time: skip what lies outside it, and never paint the whole road at once | `village-ground.js` |
| a page of the village (`modal` with `data-vh`) | nothing to do: drawn again while open it is patched (`domPatch`), so keep no state in its elements that the HTML does not say | `ui-modal.js` |

**The key of a still** must hold everything its picture depends on (numbers rounded to what the eye can tell). Too little: it shows something stale.
Too much, e.g. the time: it is painted in every frame and gains nothing. What flickers, falls or sways is drawn live on top (`live`).
No `sceneLight` and no tap area inside a still's `draw`: it does not run every frame.

**When the party stops** nothing is kept at once. `bgLayers(...,slow)` waits a third of a second (`BG_WAIT`), then paints one piece of the backdrop every `BG_PACE`
ms while the scene is still drawn directly, which looks the same, and shows the kept pieces when all are there. A layer with much in it is given as a
list of drawings, one a frame. What eases does not belong into a kept layer: how far the backdrop steps back behind a fight or a decision (`bgStepBack`) is one veil laid over it live.
The key of a kept backdrop names only what is painted in it: the lines and the walking party's height (`L.walk`), never the figures' size in a fight (`L.sprite`).
On an upright phone a fight stands on the very same picture as the walk (`extRoadKey`, `stageKey`), and after a win the party stays where it fought, so nothing
is painted anew. On a lying screen the party steps back (`extSteppedBack`): the lantern's pool and the boot prints go with it.
Once it was painted into the layers, so after every fight and every decision they were painted twice, and drawn directly for two seconds meanwhile. All in one frame, as it was before, is a freeze at every crossroads. Ground strips are painted half a screen ahead.

## Made ready ahead (`scene-ahead.js`)
`stageAhead()` is called when the party arrives, sets out or has won a fight. It lines up, soonest needed first: the party's parts, every object that can come
into view (it runs the object's drawing code once into nowhere, which tells the sprites it needs), the rooms next door (they stand the same in a
fight), the mountains of the next region and all foes `foePool` names.
- A new object needs nothing: if `drawExteriorObject` / `drawRoomObject` draws it with `campBake`, it is ready in time. A new source of foes goes into `foePool` (`combat.js`).
- **The figure press** (`pressWarm`) is made ready in the same line, first of all, from the title on: its programs are compiled beside the game and pressed once
  unseen. Its canvas gets its full size *before* its WebGL context (`pressRoom`) and only ever grows: setting `width` or `height` of a WebGL canvas makes the page wait until
  the graphics chip has done everything it was given so far (`PGL.grown` counts it, it should stay 0).
- **The camp a party sets out from** is painted while it packs (`departAhead`), as if the party stood there already (`aheadBehind`).
- **The saved game** is made ready while the title shows (`savedAhead`): the same jobs, run as if the save were loaded. **The village** is painted while the
  summary is read (`villageAhead`). **The summit** paints the landscape of the clearings next door (`summitAhead`), the road that of the next region (`extCountryAhead`).
- A long piece of work is a generator: `yield` after every few milliseconds of it. `runSteps` does it all at once where that is really wanted.
  Called like a plain function a generator does nothing at all; `check` fails on that.
- The party's own figures are lined up while it packs (`partyAhead`). On stage a slice of it is done right after each frame (`aheadFrame`), a
  quarter as much while the party walks or fights, and then nothing for foes unless it walks to a fight: at a signpost nobody sees a late frame. The slice keeps to the pace of the phone (`aheadPace`): when
  frames after work take longer on average than frames left alone it gets shorter, but never less than a seventh of a frame. It was `requestIdleCallback`
  once: a busy phone has no idle time, so the line never came to its end, and foes and finds were painted in view.
- When the party is faster than the line: a sprite is shown as drawn and gets one layer of light a frame, a figure steps in a moment later, a room is finished at once.
- An enemy's painting is unpacked by the browser beside the game (`pressPicJob`: a fetched file, `createImageBitmap`). Only over http; on `file://` a canvas
  does it in the frame, so **measure trips over http** (`python3 -m http.server`), as players get them.

## Pictures on the page (`js/village-ready.js`, `IMG`)
- **Files come in waves**, soonest needed first (`picturesAhead`, at boot): what the map of this save shows, the pictures of the windows, the rest of the
  village, the foes; with a party on the road the foes come first. Setting out sends for all that is left (`imgAll`). A new picture file of the page goes into the list
  in `scene-fx.js`; nothing else asks for a hundred files at once, or they all come late together. The offline copy waits for the last wave (`imgQuiet`).
- **The village is shown whole.** `villageArrive` shows it when every file its map names is there (`villagePictures` reads them from the pieces themselves), else the
  lantern of the loading screen until then (`villageWait`), at most 8 s without a new file. What must come after the village is on screen: `whenVillage(f)`.
- **The outlines of the figures** (half of what a first visit downloads) come after the title, in the same waves: `lookFetch(src)` fetches a look, picture or
  outlines, `lookHere(src)` says whether it is here. Continue on the road or in a fight waits behind the same lantern until the party and its foes are here and painted (`roadWait`).
- An `<img>` of the map or a window carries `decoding="sync"`: without it the browser may show the page first and the picture some frames later. It is unpacked
  beside the game before (`villageUnpack`), so this holds nothing up.
- What the ground is painted with (`vGroundComing`) is waited for before a stroke is painted: a picture that came later threw the finished ground away.

## Things that look harmless and are not
- `el.style.setProperty('--x',..)` on the game shell: every element that inherits it is styled anew. Set it on the element that uses it (`barSizes`).
- Asking `innerWidth`, `clientWidth` or `scrollLeft` in work done in slices: it styles and lays the page out each time while something on it is animated. The size
  of the page is `PAGE` (`js/ui.js`), what the map shows is `vMapSeen()`.
- Reading `offsetHeight` or `getComputedStyle` after writing: the page is laid out at once. Read first, write what changed (`setHTML`).
- A bar that changes its height for a moment: the stage is laid out for it, and every still of the backdrop is painted again.
- `filter`, `backdrop-filter`, `mix-blend-mode` on something that moves: one more render pass each, in every frame.
- Animating anything inside an SVG, or `z-index`, `box-shadow`, `background`, `width`: the page is styled and painted anew in every frame. **One** such
  animation wakes the whole page: every other animation is then updated on the main thread too.
- `el.animate()` on an element that is then removed: it runs on, and nothing can draw it for the compositor, so it wakes the page as above until it
  ends. Keep it in a set and cancel it (`villageWalksEnd`). The same for an animation whose keyframes are all alike.
- A `requestAnimationFrame` loop that only looks whether it has work. Start it when there is some, let it end when there is none (`snowWake`, `tween`).
- `ctx.filter`, `shadowBlur`, `getImageData` in a frame: the canvas leaves the GPU, or waits for it.
- `innerHTML=` on a whole screen after a small change: the browser lays out and paints all of it, pictures too. The village did so on every tap in a window,
  though none of the 34 pieces of its map had changed. Keep the text a piece was made of and replace it only when the new text is another (`vKeepPieces`).
- A question to the campaign inside a loop over trees or pixels (`vPlotSpots`, `worksCleared`, `villageData`): the forest of the village asked 22 000 times
  who had cleared which plot, two thirds of its painting time. Ask once, before the loop (`vClearing(geo)` returns a function that only calculates).

## The pace keeper (`scene-quality.js`)
The last resort, for a phone slower than expected, or one that got warm and slowed itself down: after about 120 slow frames the stage is painted at 1.25, then
1.05 canvas pixels per CSS pixel instead of 1.5. Slowness is added up over the pauses, for the road is slow while the party walks and calm at the crossroads.
Words and buttons are HTML and stay sharp. It learns: a step that did not help is taken back, and it tells a capped frame rate from a slow phone.
It changes only while the party stands or fights: another sharpness means painting all that is kept anew.
Off in dev sessions; `?pace=1` turns it on.

**An even pace** (`stageBeat`, same file) comes before it: on a screen of 100 beats a second or more a phone draws the stage on every second beat. A phone that cannot keep 120 shows one
picture for one beat and the next for two, and the world behind the heroes scrolls by jerks (owner, 2026-12-27: walks at 64 to 82 frames a second felt worse than a plain 60). A computer
does it only after its own walks were uneven. The village is the browser's own animation and keeps the full speed. The report counts pictures drawn, not beats.

## Numbers from a real phone (`js/dev-stats.js`)
Open the game with `?devmenu=1`, then **Dev → Performance → Stats on screen**, play until it stutters, **Copy report**, and paste it to whoever looks into it.
Its first line names the version of the game. Nothing is sent anywhere by itself. While it is off no function is wrapped; while it is on it costs a little itself. How to read the report:
- *WHERE*: each part of the game, the road by stretches of five crossroads. *own work ms* near the length of a frame: our code is too slow there. Small
  own work and still many late frames: the painting or the GPU is, so look for painted screens (`frameCost`), not for slow functions.
- *WORST STUTTERS*: `game code + page layout + painting / GPU`, then what ran in the late frame, and in the frame before it: a canvas painted in one
  frame is often paid for in the next. `painted X`: a still was painted, `ahead X`: a job of the line, `figures`: the figure press, `late X`: not ready in time.
- *late frames* are those one and a half times as long as a frame at 60 Hz. Some phones switch between 60 and 120 pictures a second by themselves; measured by the shortest frame,
  a calm 60 looked like 25 % late.
- *EVERY HALF MINUTE*: the fourth number is how long the same little sum takes. If it grows with the minutes, the phone is warm and has slowed down.
- *0.1 s after X* behind a stutter: the last touch before it, by the name of its action (`data-act`), else the element or the key.
- While the drawer of the dev menu is open nothing is measured: opening it to copy the report made the last seconds of a report look bad.
- *in how many of its stutters what ran*: the last column of *WHERE*, also for the many small stutters the list of the worst has no room for.
- *page layout* is told only by Chrome (`long-animation-frame`); elsewhere it hides in the last number.
A new heavy function gets its name in `DSTAT_WORK`.

## What guards it
- `npm run check` fails on an endless CSS animation of anything but `transform` / `opacity`, or one with a filter or blend mode (exception: `/* check-ok */`
  on the first line of the rule).
- `npm run smoke -- perf --gl` (part of `npm run verify` for the files concerned) counts what a frame paints on the road, walking, at every camp and find, in a room and in a fight, what
  all canvases weigh, that nothing comes on stage which was not lined up ahead (`AHEAD.missed`), that a fight is laid out once, that no frame paints a crowd of shapes (`crowd`: a fight opens, a new region, up the summit, Continue), that Continue, the way home and setting out find everything painted, that a tap in a village window leaves the map alone, that the hero page has one live figure whose loop ends with it, that a backdrop coming forward again is not painted anew, that a walk through a full storm stays within the walk's budget, that a backdrop is kept piece by piece, and what an idle village asks of the main thread. `BUDGET` is in `dev/dev-perf.js`. It counts, it does not time, so a slow machine does
  not fail it. Over budget: find the layer that lost its rest (its key changes each frame) before raising the number. `&cost=1` in a `?smoke=perf` URL logs the numbers.
- `jobs`, `strokes` and `files` in `BUDGET` stand for the drawing process (all canvases together). The other numbers cannot see it.
- **The drawing process itself, on a machine without a GPU**: a usual headless Chrome draws 2D canvases on the processor and tells nothing about it. A whole
  Chrome under Xvfb with `--use-gl=angle --use-angle=gl --ignore-gpu-blocklist --enable-gpu-rasterization --disable-gpu-sandbox` (and *without* `--headless`,
  `--disable-gpu`) takes the same way as a phone; Mesa then fills the pixels on the processor. Read the processor time of the thread `CrGpuMain` in
  `/proc/<pid of --type=gpu-process>/task/*/stat`, divided by the frames; a trace of the category `disabled-by-default-skia.gpu` names the jobs.
  Only one page a browser: a tab in the background gets no frames.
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

Fourth round, led by a report from a real phone (Mali-G715, 60 Hz): smooth to camp 1, 36 to 43 frames a second from depth 15 on, though our own code took 3 to 5 ms
a frame. Two causes. Every crossroads froze for 60 to 230 ms while the browser unpacked `v-snow.webp` again for the road map. And the drawing process had so
many small jobs that the phone, once it seemed to have got warm (the same work took 2.5 times as long after four minutes), no longer kept up. Whole Chrome with the canvas on an emulated GPU, phone-sized,
processor time a frame:
| | before | after |
|---|---|---|
| drawing process: standing / at camp / walking / fight | 9.9 / 12.2 / 16.0 / 8.9 ms | 4.1 / 6.8 / 9.6 / 6.0 ms |
| filling the pixels: standing / at camp / walking / fight | 131 / 163 / 233 / 147 ms | 59 / 133 / 132 / 129 ms |
| longest step of the road map | 140 to 197 ms | 1.7 ms |

Fifth round, led by the second report from the same phone: 60 frames a second everywhere, up to depth 34, and no slowing down in eleven minutes. What was left were single freezes where
something was met cold or anew. Phone-sized, canvas on an emulated GPU, CPU slowed four times:
| | before | after |
|---|---|---|
| Continue in a camp at depth 16: longest frame / our own part of it | 633 / 664 ms | 333 / 260 ms |
| home from the summary, into the village: longest frame / our own part | 950 / 932 ms | 333 / 184 ms |
| a fight opens on the road: longest frame / our own part | 500 to 533 / 473 to 513 ms | 167 to 183 / 13 to 92 ms |
| shapes in the frame in which a fight opens, road / summit | 1526 / 1701 | 145 / 340 |
| after a fight, while the backdrop comes forward: frames without a kept backdrop, road / summit | 47 of 77 / 33 of 79 | 0 / 0 |

What was behind them: the figure press compiled its programs and grew its canvas in the first frame that needed it; the ground of the village was painted on arrival and asked the
campaign's state for every tree; mountains, wooded ridges and the summit's ground were painted anew because a fight's stage is a few pixels higher or lower.
On the phone the same freezes were 292, 217 and 58 ms. The price: the title and the summary now have a few late frames, while nobody does anything there.

Sixth round, led by the third report from the same phone (version 1.127): the road and the fights ran at 60 frames a second without a stutter to speak of, for ten minutes. What was left
was the village: 37 of the 43 stutters came there or while packing. Phone-sized, canvas on an emulated GPU, CPU slowed four times:
| longest frame | before | after |
|---|---|---|
| a tap while packing (a slot, a supply, swap two heroes) | 267 to 333 ms | 50 to 67 ms |
| the packing window opens or closes | 333 ms | 133 ms |
| setting out from a camp | 733 to 750 ms | 333 to 350 ms |

What was behind them: every tap threw the whole village away and built it anew, map, houses, people and the open window, though next to nothing of it had changed; and the camp a party
sets out from was painted when it stood there already. On the phone: 59 to 125 ms while packing, 83 and 108 ms at setting out.

Seventh round, led by a report of twelve minutes (version 1.159): fights at 60, single freezes on the way home and in the village, and 50 frames a second on the walks at depth 25 to 29,
with the phone warm by then. Our own part, phone-sized, CPU slowed three times:
| | before | after |
|---|---|---|
| home from the summary, read for a second and a half | 218 ms | 97 to 103 ms |
| a plot chosen for a worksite | 235 ms | 80 ms, and 60 ms when its ground is ready |

What was behind them: the stage went on being drawn under the summary, so its ground was not ready when the party came home (now the stage rests there, and nothing blurs it); a changed ground
was painted whole in the frame of the tap; every portrait unpacked a picture of 640 px and the hall behind it one of 1920; and the pace keeper changed the sharpness in the middle of a walk, which
painted everything kept anew. Whether the deep walks were slow for that reason or for the heat alone is not known.

Eighth round, led by the next report (version 1.163): 110 frames a second in the village, but freezes of 100 to 225 ms in which none of our code ran. Taking the village apart on an emulated GPU
(what the graphics chip spends on painting it anew; each part hidden by turns) showed who it was: the strip of poses of everybody who walks was an SVG, 700 shapes and 16 soft shadows.
| what the graphics chip draws | before | after |
|---|---|---|
| the village anew, with people on their way: in all / longest piece | 312 to 347 / 64 ms | 92 to 104 / 6 to 16 ms |

An SVG shown by the page is no picture to the graphics chip: it draws every shape of it, for every place it is shown. Many shapes or an SVG filter: paint it once into a picture.

Ninth round (owner: pictures come late, above all in the village). The deployed copy over HTTP/2 on a slowed line, phone-sized, CPU slowed four times, Continue tapped a
moment after the title, two or three runs each (they differ by half a second and more). From the first house on screen to the last / from the tap to the last:
| | before | after |
|---|---|---|
| first visit, 10 Mbit/s | 2.0 / 3.0 to 3.6 s | 0 / 0.9 s |
| a later visit, all files on the device, 10 Mbit/s, 250 ms a request | 2.1 to 2.5 / 4.4 to 4.7 s | 0 / 2.9 to 3.3 s |
| the same on a bad line, 3 Mbit/s, 1.5 s a request | 10.6 to 10.8 / 12.0 s | 0 / 3.3 s |
| files the later visit asked the server for | 126 | 1 |

What was behind it: a hundred files asked for at once; the offline copy that asked the server for each picture it held; and a village drawn without looking whether its pictures were there.
(These were taken with a server that did not compress the scripts, as the live host does: the first visit was slower there than it is.)

Tenth round (what else is slow). The same way of measuring, the server compressing like the live host, two runs each:
| | before | after |
|---|---|---|
| first visit, 10 Mbit/s: the title is there | 4.0 s | 2.5 s |
| styling the page: from Continue to the village at rest | 440 to 540 ms | 250 to 260 ms |
| styling the page: the Roster opens | 370 to 440 ms | 70 to 140 ms |
| the longest halt before the title | 230 to 240 ms | about 105 ms |

What was behind it: 1.8 MB (compressed) of outlines loaded before a title that shows nobody; slices of work asking for the size of the page. A later visit is as fast as before (about 1.1 s
from the tap to the whole village). Tried and dropped: keeping the painted ground between visits (painting takes under 0.2 s of the slowed processor), looking up the lands' clearings once.

The first four rows of the first table, all times of the second and the third table: CPU slowed four times, and the drawing onto the stage left out, because this was measured without a real GPU, which does that part on a phone.
So they say what the phone's processor is spared, not how many frames a second a certain phone shows.
