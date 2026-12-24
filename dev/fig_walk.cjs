#!/usr/bin/env node
/* Dev only: draw a hero's walk from his outlines, pose by pose, to PNGs (headless Chromium via Playwright, outside the game).
   usage: node dev/fig_walk.cjs <cls> [--scale=2] [--out=.tmp/fig/<cls>]
   Writes <out>/f00.png ... (transparent, figure pixels x scale: standing, 3 poses into the stride, 24 of the cycle, 4 out of it)
   and <out>/meta.json (count, size, timing), then `python dev/fig_review.py <cls>` builds the magenta review sheets, the gap check
   and the white-background video. The game moves the same skeleton, any pose at any moment (js/scene-puppet.js). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2), opt = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const cls = args.find(a => !a.startsWith('--')) || 'knight', scale = +opt('scale', '2');
const out = path.resolve(ROOT, opt('out', `.tmp/fig/${cls}`));
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^f\d+\.png$/.test(f)) fs.unlinkSync(path.join(out, f));
const js = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
(async () => {
  // Playwright's own Chromium, else the installed Edge or Chrome (its bundled browser may be another version)
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'msedge' }))
    .catch(() => chromium.launch({ channel: 'chrome' }));
  const page = await browser.newPage();
  page.on('pageerror', e => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: 'window.WALK_ANIM={};' });
  const figJs = `assets/fig/${cls}.js`;
  for (const src of [figJs, ...['', '-rig', '-run', '-heroes'].map(n => `js/scene-paint${n}.js`)]) await page.addScriptTag({ content: js(src) });
  const res = await page.evaluate(({ cls, scale }) => {
    const F = pkFig(cls), S = PK_HEROES[cls]; if (!F || !S) return { err: 'missing figure or rig spec' };
    const seq = (n, f) => [...Array(n)].map((_, i) => f(i)), w = F.w + 2 * S.pad, h = F.h;
    const poses = [0, ...seq(3, i => ({ start: (i + 1) / 4 })), ...seq(24, i => ({ loop: i / 24 })), ...seq(4, i => ({ stop: (i + 1) / 4, from: 0 }))];
    const frames = poses.map(a => { const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, S.pad * scale, 0);
      pkHeroParts(F, S, a, (part, T) => pkDrawPart(g, F, part.n, typeof T === 'function' ? T : (x, y, o) => pkApply(T, x, y, o)));
      return c.toDataURL('image/png'); });
    return { n: poses.length, w, h, frames, anim: { start: 4, stop: 4, loop: seq(24, i => i / 24), ...WALK_ANIM[cls] } };
  }, { cls, scale });
  if (res.err) { console.log('FIG ERROR', res.err); process.exit(1); }
  res.frames.forEach((d, f) => fs.writeFileSync(path.join(out, `f${String(f).padStart(2, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ cls, n: res.n, w: res.w, h: res.h, scale, anim: res.anim }, null, 1));
  console.log(`fig_walk: ${res.n} frames ${res.w}x${res.h} x${scale} -> ${path.relative(ROOT, out)}`);
  await browser.close();
})();
