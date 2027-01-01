/* The Hollow Estate: dev harness core (seeded RNG, error capture, async helpers, boot hook).
   NOT part of the shipped game. Loaded by index.html only when ?seed=, ?fixture=, ?smoke= or ?compare= is in the URL.
   Runs BEFORE js/core.js (so Math.random is seeded from frame 0) and dispatches on window 'load' after js/init.js. */
'use strict';
(function () {
  const q = new URLSearchParams(location.search);

  /* ---- deterministic randomness ---- */
  let a = (parseInt(q.get('seed') || '1', 10) || 1) >>> 0;
  /** Restart the generator from a known state (used by ?compare= to give OLD and NEW the same randomness). */
  function reseed(n) { a = n >>> 0; }
  if (q.has('seed') || q.has('smoke') || q.has('compare')) {
    window.__fxRandom = Math.random.bind(Math); // cosmetic randomness stays unseeded (see fxRandom in core.js)
    Math.random = function () { // mulberry32
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- error capture (shared by smoke) ---- */
  /** @type {string[]} */ const pageErrors = [];
  window.addEventListener('error', e => pageErrors.push(String(e.message)));
  window.addEventListener('unhandledrejection', e =>
    pageErrors.push('promise: ' + String((e.reason && e.reason.message) || e.reason)));

  // ?px=.5: the stage at half its sharpness, for suites that look at what happens and not at the picture (tools/smoke.mjs)
  if (q.has('px')) Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => +q.get('px') || 1 });

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /** Poll until fn() is truthy; resolves true, or false on timeout. */
  async function waitFor(fn, ms = 8000, step = 40) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      try { if (fn()) return true; } catch (e) { /* not ready yet */ }
      await sleep(step);
    }
    await sleep(0); // a last look, after every timer that is due by now: the clock may have jumped past the end between two of them
    try { return !!fn(); } catch (e) { return false; }
  }
  /** Wait for something the game works for in its pauses (scene-ahead.js), like a new ground, by doing that work now. Waiting for the pauses
   *  takes seconds of real work, and the clock of the tests (dev-clock.js) runs four times as fast: it was over before the work was. */
  async function waitWork(fn, ms = 60000) { const t0 = +new Date(); // `new Date` is not on the clock of the tests
    while (!fn()) { if (+new Date() - t0 > ms) return false; if (!AHEAD.q.length || !aheadStep(30)) await sleep(10); } return true; }
  const nums = s => (s || '').split(',').filter(x => x !== '').map(Number);

  /** @type {any} */
  /** Two fingers on el round x,y (px of the page), from `from` px apart to `to` (js/zoom.js), with the pointer events a browser sends along. */
  const pinch = (el, x, y, from, to) => {
    const pts = d => [-1, 1].map((k, i) => ({ identifier: i, target: el, clientX: x + k * d / 2, clientY: y }));
    const touch = (type, list) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: list.map(p => new Touch(p)) }));
    const point = (type, p) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 11 + p.identifier, isPrimary: !p.identifier, clientX: p.clientX, clientY: p.clientY }));
    const [a, b] = pts(from); point('pointerdown', a); touch('touchstart', [a]); point('pointerdown', b); touch('touchstart', [a, b]);
    for (let i = 1; i <= 8; i++) { const now = pts(from + (to - from) * i / 8); now.forEach(p => point('pointermove', p)); touch('touchmove', now); }
    const end = pts(to); point('pointerup', end[0]); touch('touchend', [end[1]]); point('pointerup', end[1]); touch('touchend', []);
  };
  const DEV = /** @type {any} */ (window.DEV = { q, reseed, pageErrors, sleep, waitFor, waitWork, nums, pinch });

  window.addEventListener('load', () => {
    if (!q.has('pace')) QUAL.off = true; // tests and pictures always in full sharpness (?pace=1: as players get it)
    if (q.has('compare')) DEV.compare(q.get('compare') || 'all').catch(e => { document.title = 'COMPARE ERROR'; console.error(e); });
    else if (q.has('smoke')) DEV.smoke();
    else if (q.has('fixture')) DEV.runFixture(q.get('fixture') || '').catch(e => { document.title = 'FIXTURE FAIL'; console.error(e); });
  });
})();
