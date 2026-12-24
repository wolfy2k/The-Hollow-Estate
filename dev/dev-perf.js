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

  async function perfChecks(step) {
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
