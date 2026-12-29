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
  const nums = s => (s || '').split(',').filter(x => x !== '').map(Number);

  /** @type {any} */
  const DEV = (window.DEV = { q, reseed, pageErrors, sleep, waitFor, nums });

  /** A picture's pixels cannot be read on file://: put the outlines of all painted things in their place. Returns the way back. */
  DEV.outlines = () => { for (const [n, { at }] of Object.entries(ROOM_ART)) {
    const R = Object.values(at), solid = document.createElement('canvas'), g = solid.getContext('2d');
    solid.width = Math.max(...R.map(r => r[0] + r[2])); solid.height = Math.max(...R.map(r => r[1] + r[3]));
    for (const [x, y, w, h] of R) g.fillRect(x, y, w, h); PICS.set(`assets/r-${n}.webp`, { c: solid, on: [] }); }
    return () => { for (const n in ROOM_ART) PICS.delete(`assets/r-${n}.webp`); }; };

  window.addEventListener('load', () => {
    if (!q.has('pace')) QUAL.off = true; // tests and pictures always in full sharpness (?pace=1: as players get it)
    if (q.has('compare')) DEV.compare(q.get('compare') || 'all').catch(e => { document.title = 'COMPARE ERROR'; console.error(e); });
    else if (q.has('smoke')) DEV.smoke();
    else if (q.has('fixture')) DEV.runFixture(q.get('fixture') || '').catch(e => { document.title = 'FIXTURE FAIL'; console.error(e); });
  });
})();
