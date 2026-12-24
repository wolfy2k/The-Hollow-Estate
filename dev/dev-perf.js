/* The Hollow Estate: what a frame may cost (run inside smoke() as the suite "perf"; budgets and reasons: docs/PERFORMANCE.md).
   Figure press: with an emulated GPU only (npm run smoke -- perf --gl; npm run verify does), elsewhere that step passes unchecked. */
'use strict';
(function (DEV) {
  const { sleep, waitFor, toCombat } = DEV;

  /** How much of a canvas is painted, 0..1, and a sum that changes with the picture. */
  function inkOf(c) {
    const g = document.createElement('canvas').getContext('2d'); g.canvas.width = 48; g.canvas.height = 48;
    g.drawImage(c, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let n = 0, sum = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 40) n++; sum = (sum * 31 + d[i] + d[i + 1] * 3 + d[i + 3] * 7) % 1e9; }
    return { ink: n / (48 * 48), sum };
  }
  const heroSlots = C => C.heroes.map(u => PSLOT.get('u' + u.uid));

  /** Feed the stage's pace keeper seconds of frames of the given lengths (ms) and tell the steps of sharpness it chose. */
  function paceRun(...secs) {
    const keep = structuredClone(QUAL), out = [];
    Object.assign(QUAL, { step: 0, best: 0, off: false, last: 0, buf: [], slow: 0, calm: 0, was: 0, tries: [0, 0, 0], vain: 0, wait: 0 });
    let t = 1000; stagePace(t); QUAL.buf.length = 0;
    for (const f of secs) { const ms = typeof f === 'function' ? f() : f; for (let i = 0; i < 60; i++) stagePace(t += ms); out.push(QUAL.step); }
    Object.assign(QUAL, keep); return out.join('');
  }
  const times = (n, ms) => Array(n).fill(ms);

  async function perfChecks(step) {
    await step('pace keeper: slow frames cost sharpness, calm ones give it back, a capped frame rate changes nothing', () => {
      const fill = () => [30, 24, 17][QUAL.step]; // a phone short of fill rate
      const a = paceRun(...times(7, fill)); if (a.slice(-1) !== '2') return 'slow phone: ' + a;
      const b = paceRun(30, 30, 17, ...times(31, 16.7)); if (b.slice(-1) !== '0') return 'calm again: ' + b;
      const c = paceRun(...times(200, 33.3)); if (c.slice(-1) !== '0' || c.split('01').length > 3) return 'capped at 30: ' + c;
      const d = paceRun(...times(20, 16.7)); return d === '0'.repeat(20) || 'fast phone: ' + d;
    });
    await step('figure press: heroes are posed live on the GPU, breathe, and come back after a lost context', async () => {
      const C = await toCombat({ enemies: 'hound,servant' }); if (!pressOn()) return true;
      const up = () => heroSlots(C).every(s => s && s.fig);
      if (!await waitFor(up, 20000)) return 'not every hero was pressed: ' + heroSlots(C).map(s => !!(s && s.fig));
      const a = heroSlots(C).map(s => inkOf(s.fig.c)), thin = a.findIndex(x => x.ink < .06 || x.ink > .8);
      if (thin >= 0) return `hero ${thin} fills ${a[thin].ink.toFixed(2)} of its canvas`;
      await sleep(900); const b = heroSlots(C).map(s => inkOf(s.fig.c));
      if (a.every((x, i) => x.sum === b[i].sum)) return 'nobody moved in a second';
      pressLost(); if (PATLAS.size) return 'part textures kept after a lost context';
      if (!await waitFor(() => heroSlots(C).every(s => s && s.fig && s.sig), 20000)) return 'not pressed again after a lost context';
      return PATLAS.size <= 14 || 'part textures kept: ' + PATLAS.size;
    });
  }
  DEV.perfChecks = perfChecks;
})(window.DEV);
