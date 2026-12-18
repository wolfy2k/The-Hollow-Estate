#!/usr/bin/env node
/* Dev only: render a runtime-drawn hero's walk frames to PNGs (headless Chromium via Playwright, outside the game).
   usage: node dev/fig_walk.cjs <cls> [--scale=2] [--out=.tmp/fig/<cls>]
   Writes <out>/f00.png ... (transparent, figure pixels x scale, one per WALK frame: start, loop, stop) and
   <out>/meta.json (frame count, size, rig pose joints per frame), then `python dev/fig_review.py <cls>` builds the
   magenta review sheets, the gap check and the white-background video. The hero is rigged here even when PK_RIGGED
   (js/scene-paint-heroes.js) leaves it off in the game. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2), opt = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const cls = args.find(a => !a.startsWith('--')) || 'knight', scale = +opt('scale', '2');
const out = path.resolve(ROOT, opt('out', `.tmp/fig/${cls}`));
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^f\d+\.png$/.test(f)) fs.unlinkSync(path.join(out, f));
const js = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const heroes = js('js/scene-paint-heroes.js').replace('const PK_RIGGED=new Set();', `const PK_RIGGED=new Set(${JSON.stringify([cls])});`);
(async () => {
  // Playwright's own Chromium, else the installed Edge or Chrome (its bundled browser may be another version)
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'msedge' }))
    .catch(() => chromium.launch({ channel: 'chrome' }));
  const page = await browser.newPage();
  page.on('pageerror', e => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: 'window.WALK_ANIM={};' });
  const figJs = `assets/fig/${cls}.js`;
  for (const src of [figJs, 'js/scene-paint.js', 'js/scene-paint-rig.js']) await page.addScriptTag({ content: js(src) });
  // rigid parts rasterised at the render scale too, so a 2x render is sharp
  await page.addScriptTag({ content: `pkRaster=function(F,name){ const C=F._ras||(F._ras={}); if(C[name])return C[name];
    const c=document.createElement('canvas'); c.width=F.w*${scale}; c.height=F.h*${scale}; const g=c.getContext('2d');
    g.scale(${scale},${scale}); pkDrawPart(g,F,name,null); return (C[name]=c); };` });
  await page.addScriptTag({ content: heroes });
  const res = await page.evaluate(async ({ cls, scale }) => {
    const keys = Object.keys(PAINTERS).filter(k => k.startsWith(`assets/h-${cls}-w`));
    if (!keys.length) return { err: 'no frames registered (missing figure or rig spec?)' };
    const n = keys.length, P0 = PAINTERS[keys[0]], frames = [], poses = [];
    for (let f = 0; f < n; f++) {
      const p = PAINTERS[`assets/h-${cls}-w${f}.webp`], c = document.createElement('canvas');
      c.width = Math.round(p.w * scale); c.height = Math.round(p.h * scale);
      const g = c.getContext('2d'); g.scale(scale, scale); p.draw(g, p.arg);
      frames.push(c.toDataURL('image/png'));
    }
    return { n, w: P0.w, h: P0.h, frames, anim: WALK_ANIM[cls] };
  }, { cls, scale });
  if (res.err) { console.log('FIG ERROR', res.err); process.exit(1); }
  res.frames.forEach((d, f) => fs.writeFileSync(path.join(out, `f${String(f).padStart(2, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ cls, n: res.n, w: res.w, h: res.h, scale, anim: res.anim }, null, 1));
  console.log(`fig_walk: ${res.n} frames ${res.w}x${res.h} x${scale} -> ${path.relative(ROOT, out)}`);
  await browser.close();
})();
