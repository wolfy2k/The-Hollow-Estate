/* The Hollow Estate: the clock of the smoke suite. NOT part of the shipped game; index.html loads it with the other dev files, it acts only with ?smoke=.
   Runs BEFORE js/core.js, so the game never sees another clock.
   A busy computer draws fewer frames, but its clock runs on: tweens jump, waits overtake the animation they wait for, and a test fails that is fine
   on a quiet machine. Here time passes only while frames are drawn: after CAP ms (30 frames a second) without a new frame it stands still until the next one. The game
   and the tests (performance.now, Date.now, setTimeout, setInterval, requestAnimationFrame) all live by it, so load makes a run slower, not
   different. Timers fire strictly in the order they are due. CSS and element.animate run on real time, which is never behind this clock:
   what a test waits for has had at least as long as it asked.
   &rate=N: a quick computer need not wait for the clock on the wall either. Time runs N times as fast, still at most CAP ms a frame, so the
   game sees the very frames of a busy computer, only sooner. tools/smoke.mjs asks for it and speeds up CSS by as much (nothing else can). */
'use strict';
(function () {
  if (!new URLSearchParams(location.search).has('smoke')) return;
  let CAP = 34; const RATE = Math.max(1, +(new URLSearchParams(location.search).get('rate') || 1)); let rate = RATE; const W = /** @type {any} */ (window);
  const real = { now: performance.now.bind(performance), raf: W.requestAnimationFrame.bind(W), timeout: W.setTimeout.bind(W) };
  const epoch = Date.now() - real.now();
  let at = real.now(), frame = at, over = 0; // the clock and the real time of the last frame; how often it was asked while standing still
  /** While it stands still every question costs a little, or work that stops "after 5 ms" would never stop. Very little: a chain of short
   *  timers asks so often that at .05 ms each the clock ran 20 times as fast as the wall whenever a frame was late. */
  const now = () => { const d = (real.now() - frame) * rate; return d <= CAP ? at + d : at + CAP + (over++) * .002; };

  /** @type {{id:number,due:number,f:Function,a:any[],every:number}[]} */ let timers = [];
  let ids = 1, armed = false; const bell = new MessageChannel();
  const arm = () => { if (armed || !timers.length) return; armed = true;
    const wait = Math.min(...timers.map(t => t.due)) - now();
    if (wait <= 0) bell.port2.postMessage(0); else real.timeout(ring, Math.max(1, Math.min(wait, CAP) / rate)); };
  /** One timer a task, as in a browser: what it promised is kept before the next one goes off. */
  function ring() { armed = false; const n = now(); let t = null;
    for (const x of timers) if (x.due <= n && (!t || x.due < t.due || x.due === t.due && x.id < t.id)) t = x;
    if (t) { if (t.every) t.due = Math.max(n, t.due) + t.every; else timers = timers.filter(x => x !== t); }
    try { if (t) t.f(...t.a); } finally { arm(); } }
  bell.port1.onmessage = ring;
  const add = (f, ms, a, every) => { const id = ids++, wait = Math.max(every ? 4 : 0, +ms || 0);
    timers.push({ id, due: now() + wait, f, a, every: every ? wait : 0 }); arm(); return id; };
  const drop = id => { timers = timers.filter(t => t.id !== id); };
  /** The first callback of a frame moves the clock on. Each keeps a request of its own, so promises settle between them as always. */
  let stamp = -1; const begin = ts => { if (ts === stamp) return; stamp = ts; at = now(); frame = real.now(); over = 0; };
  (function tick() { real.raf(ts => { begin(ts); tick(); }); })();
  Object.assign(W, {
    setTimeout: (f, ms, ...a) => add(f, ms, a, false), setInterval: (f, ms, ...a) => add(f, ms, a, true), clearTimeout: drop, clearInterval: drop,
    requestAnimationFrame: f => real.raf(ts => { begin(ts); f(at); }),
    /** For a test that measures real work: a clock that never stands still and runs as fast as the wall's; false = back to the tests' own.
     *  The time of the animations too: tools/smoke.mjs speeds it up, with it the time stamps of the frames, and a frame of 650 ms was one of
     *  2600 (js/dev-stats.js). */
    __clockReal: on => { at = now(); frame = real.now(); over = 0; CAP = on ? 1e9 : 34; rate = on ? 1 : RATE;
      if (on) Object.defineProperty(document.timeline, 'currentTime', { configurable: true, get: () => at });
      else delete /** @type {any} */ (document.timeline).currentTime; } });
  // when a tap was made, by this clock (js/core.js tapRepeat)
  const made = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp').get;
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return at + Math.min(CAP, (made.call(this) - frame) * rate); } });
  performance.now = now; Date.now = () => Math.floor(epoch + now());
})();
