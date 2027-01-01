#!/usr/bin/env node
/* Token-cheap headless screenshot & contact-sheet CLI (zero dependencies; uses Chrome/Edge CDP).
   Replaces interactive Browser-agent sessions (~150k tokens) with one small image (~1.5k tokens).
   Usage:
     npm run shot                              -> 2x2 Village contact sheet (.tmp/shot-village.webp)
     npm run shot -- village                   -> same 2x2 Village contact sheet
     npm run shot -- sprites                   -> dark-backdrop cutout sheet of all assets/v-*.webp (.tmp/shot-sprites.webp)
     npm run shot -- --bug=<file.json>[#n]     -> the moment bug n (none: the first) of the Dev menu's handed over bugs was reported, on a screen
                                                 of the same size and with the same settings (.tmp/shot-bug.webp)
     npm run shot -- "?fixture=village&best=5&scroll=far" [--size=1280x800] [--max=1024] [--out=.tmp/shot.webp]
     [--eval="<js>"]: an expression run (and awaited) in the page once the fixture is ready, just before the capture,
     e.g. start a walk and wait: --eval="(async()=>{scene().speed=1;moveToRoom(EXP.map.adj[EXP.room][0]);await gsleep(2500)})()" */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { endBrowser } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const exe = candidates.find(p => p && existsSync(p));
if (!exe) { console.log('SHOT ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.log('SHOT ERROR needs Node 22+ (global WebSocket)'); process.exit(2); }

const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const targetArg = args.find(a => !a.startsWith('--')) || 'village';
const [defW, defH] = opt('size', '1280x800').split('x').map(Number);
const maxW = Number(opt('max', '1280')) || 1280;

/** --bug=<file>#<n>: one report of the file the Dev menu saves (js/dev-bugs.js); n = the number it is called by (none: the first in the file). */
function readBug(arg) {
  const [, file, which] = arg.match(/^(.*?)(?:#(\w+))?$/);
  let bugs;
  try { bugs = JSON.parse(readFileSync(file, 'utf8')).bugs; } catch (e) { console.log('SHOT ERROR cannot read ' + file + ': ' + e.message); process.exit(2); }
  const bug = which ? bugs?.find(b => String(b.no) === which || b.id === which) : bugs?.[0];
  if (!bug) { console.log(`SHOT ERROR no bug ${which || ''} in ${file} (it holds ${bugs?.length || 0})`); process.exit(2); }
  bugs.forEach(b => console.log(`${b === bug ? '>' : ' '} ${b.no}. ${b.where}: ${b.text.replace(/\s+/g, ' ')}`));
  console.log(['', ...bug.facts].join('\n  '));
  return bug;
}
const bugArg = opt('bug', '');
const bug = bugArg ? readBug(bugArg) : null;

const PRESETS = {
  village: [
    { label: '1. Desktop · Village & Gate (1280x800)', w: 1280, h: 800, q: 'fixture=village&best=4&up=1&freeze=1' },
    { label: '2. Desktop · Road, Camps & Estate', w: 1280, h: 800, q: 'fixture=village&best=5&estate=1&scroll=far&freeze=1' },
    { label: '3. Build Mode & Plan Tray', w: 1280, h: 800, q: 'fixture=village&best=3&demolish=abbey&build=1&tray=1&sel=smith&freeze=1' },
    { label: '4. Portrait Mobile (420x840)', w: 420, h: 840, q: 'fixture=village&best=3&up=1&freeze=1' }
  ]
};
const isSprites = targetArg === 'sprites';
const panels = bug ? [{ label: 'bug', w: bug.view.w, h: bug.view.h, touch: bug.view.touch, q: 'fixture=bug' }]
  : PRESETS[targetArg] || (isSprites ? [] : [{ label: targetArg, w: defW || 1280, h: defH || 800, q: targetArg.replace(/^\?/, '') }]);
const outRel = opt('out', `.tmp/shot-${bug ? 'bug' : PRESETS[targetArg] || isSprites ? targetArg : 'single'}.webp`);
const outPath = join(ROOT, outRel);
mkdirSync(dirname(outPath), { recursive: true });

const baseHref = pathToFileURL(join(ROOT, 'index.html')).href;
const prof = mkdtempSync(join(tmpdir(), 'hollow-shot-'));
const chrome = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = (code, msg) => {
  if (msg) console.log(msg);
  endBrowser(chrome, prof).then(() => process.exit(code));
};

(async () => {
  let port; const t0 = Date.now();
  while (!port && Date.now() - t0 < 15000) { await sleep(120); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) return done(2, 'SHOT ERROR browser did not start');
  let page;
  while (!page && Date.now() - t0 < 20000) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!page) await sleep(120); }
  if (!page) return done(2, 'SHOT ERROR no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); } };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pend.set(i, m => m.error ? rej(new Error(m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  if (bug) { // before any script of the page: the language is read from the settings as it loads
    await cdp('Page.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__devBug=${JSON.stringify(bug)};
      try{localStorage.setItem('hollow-estate-settings',JSON.stringify(window.__devBug.state.settings))}catch(e){}` });
    if (bug.view.touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }

  const shots = [];
  for (const p of panels) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: 1, mobile: p.touch ?? p.w < 600 });
    const qs = p.q.includes('dev=') ? p.q : `dev=1&speed=4&seed=1&${p.q}`;
    await cdp('Page.navigate', { url: `${baseHref}?${qs}` });
    const t1 = Date.now();
    while (Date.now() - t1 < 15000) {
      const r = await cdp('Runtime.evaluate', { expression: 'Boolean(window.__fixtureReady || (!location.search.includes("fixture=") && document.readyState==="complete"))', returnByValue: true });
      if (r.result?.value) break;
      await sleep(80);
    }
    await sleep(60);
    const evalJs = opt('eval', '');
    if (evalJs) {
      const r = await cdp('Runtime.evaluate', { expression: evalJs, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) console.log('SHOT eval error:', r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      else if (r.result?.value !== undefined) console.log('SHOT eval =', typeof r.result.value === 'string' ? r.result.value : JSON.stringify(r.result.value));
    }
    if (bug) {
      const r = await cdp('Runtime.evaluate', { expression: 'window.__fixtureReady ? "" : document.title', returnByValue: true });
      if (r.result?.value) console.log('SHOT bug did not open:', r.result.value);
    }
    const cap = await cdp('Page.captureScreenshot', { format: 'png' });
    shots.push({ ...p, b64: cap.data });
  }

  const mime = outRel.endsWith('.png') ? 'image/png' : 'image/webp';
  if (isSprites) {
    const files = readdirSync(join(ROOT, 'assets')).filter(f => /^v-.*\.webp$/.test(f) && f !== 'v-snow.webp').sort();
    const items = files.map(f => ({ name: f, src: 'data:image/webp;base64,' + readFileSync(join(ROOT, 'assets', f)).toString('base64') }));
    const expr = `(async () => {
      const items = ${JSON.stringify(items)}, cols = 4, rows = Math.ceil(items.length / cols), cw = 260, ch = 210, bar = 22, pad = 8;
      const imgs = await Promise.all(items.map(it => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = it.src; })));
      const cv = document.createElement('canvas'), g = cv.getContext('2d');
      cv.width = cols * cw + (cols + 1) * pad; cv.height = rows * (ch + bar) + (rows + 1) * pad;
      g.fillStyle = '#05080e'; g.fillRect(0, 0, cv.width, cv.height);
      imgs.forEach((im, i) => {
        const x = pad + (i % cols) * (cw + pad), y = pad + ((i / cols) | 0) * (ch + bar + pad);
        g.fillStyle = '#060b13'; g.fillRect(x, y, cw, ch + bar);
        for (let cy = y + bar; cy < y + bar + ch; cy += 16) for (let cx = x + (cw >> 1); cx < x + cw; cx += 16)
          if ((((cx >> 4) + (cy >> 4)) & 1) === 0) { g.fillStyle = '#141c2b'; g.fillRect(cx, cy, Math.min(16, x + cw - cx), Math.min(16, y + bar + ch - cy)); }
        g.strokeStyle = '#2c3646'; g.strokeRect(x + .5, y + .5, cw - 1, ch + bar - 1);
        g.fillStyle = '#e8cf94'; g.font = 'bold 11px system-ui, sans-serif';
        g.fillText(items[i].name + ' (' + im.naturalWidth + 'x' + im.naturalHeight + ')', x + 6, y + 15);
        const sc = Math.min((cw - 16) / im.naturalWidth, (ch - 16) / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        g.drawImage(im, x + (cw - dw) / 2, y + bar + (ch - dh) / 2, dw, dh);
      });
      return cv.width + 'x' + cv.height + '|' + cv.toDataURL(${JSON.stringify(mime)}, 0.85);
    })()`;
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    const [dims, url] = String(r.result?.value || '').split('|');
    if (!url?.startsWith('data:')) return done(1, 'SHOT ERROR could not encode sprite sheet');
    const buf = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(outPath, buf);
    return done(0, `SHOT ${outRel} (${dims}, ${files.length} sprites, ${Math.round(buf.length / 1024)} KB)`);
  }
  const stitchExpr = `(async () => {
    const shots = ${JSON.stringify(shots)}, multi = shots.length > 1, maxW = ${maxW};
    const imgs = await Promise.all(shots.map(s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s.b64; })));
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    if (!multi) {
      const s = Math.min(1, maxW / imgs[0].width);
      cv.width = Math.round(imgs[0].width * s); cv.height = Math.round(imgs[0].height * s);
      g.drawImage(imgs[0], 0, 0, cv.width, cv.height);
    } else {
      const cols = 2, rows = Math.ceil(shots.length / cols), cw = Math.floor(maxW / cols), ch = Math.round(cw * 0.64), pad = 6, bar = 22;
      cv.width = cols * cw + (cols + 1) * pad; cv.height = rows * (ch + bar) + (rows + 1) * pad;
      g.fillStyle = '#05080e'; g.fillRect(0, 0, cv.width, cv.height);
      imgs.forEach((im, i) => {
        const col = i % cols, row = (i / cols) | 0, x = pad + col * (cw + pad), y = pad + row * (ch + bar + pad);
        g.fillStyle = '#11161f'; g.fillRect(x, y, cw, ch + bar);
        g.fillStyle = '#e8cf94'; g.font = 'bold 12px system-ui, sans-serif'; g.fillText(shots[i].label, x + 8, y + 15);
        const sc = Math.min(cw / im.width, ch / im.height), dw = Math.round(im.width * sc), dh = Math.round(im.height * sc);
        g.drawImage(im, x + ((cw - dw) >> 1), y + bar + ((ch - dh) >> 1), dw, dh);
      });
    }
    return cv.width + 'x' + cv.height + '|' + cv.toDataURL(${JSON.stringify(mime)}, 0.84);
  })()`;
  const stitched = await cdp('Runtime.evaluate', { expression: stitchExpr, awaitPromise: true, returnByValue: true });
  const [dims, dataUrl] = String(stitched.result?.value || '').split('|');
  if (!dataUrl?.startsWith('data:')) return done(1, 'SHOT ERROR could not encode image');
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(outPath, buf);
  done(0, `SHOT ${outRel} (${dims}, ${shots.length} panel${shots.length > 1 ? 's' : ''}, ${Math.round(buf.length / 1024)} KB)`);
})().catch(e => done(2, 'SHOT ERROR ' + e.message));
