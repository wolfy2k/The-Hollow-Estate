#!/usr/bin/env node
/* Real-GPU frame benchmark (zero dependencies; headed Chrome/Edge over CDP, so it uses the GPU, unlike shot/smoke).
   Wraps the canvas passes from outside (no game code is touched) and prints, per fixture: frame interval (rAF),
   long frames (>25 ms) and JS ms per pass. Frame interval at the monitor's vsync (5.5 ms @180 Hz) means the GPU keeps up.
   Usage: npm run bench -- fixture=combat fixture=exterior [--secs=5] [--warm=4000] [--thr=1] [--size=1280x800] [--soft]
     --thr=N   CPU throttle (4-6 ~ a phone: the frame cost that matters, the JS, grows by N)
     --warm=ms wait after the fixture is ready (figures are drawn at idle moments for ~10 s on a throttled CPU)
     --soft    --disable-gpu, for the software-raster comparison */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const secs = +opt('secs', 5), warm = +opt('warm', 4000), thr = +opt('thr', 1), soft = args.includes('--soft');
const [W, H] = opt('size', '1280x800').split('x').map(Number);
const fixtures = args.filter(a => !a.startsWith('--'));
if (!fixtures.length) fixtures.push('fixture=combat', 'fixture=explore', 'fixture=exterior');
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!exe) { console.log('BENCH ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }

const PASSES = ['drawBG', 'drawCombat', 'drawExplore', 'drawExteriorForeground', 'sceneLantern', 'drawEffects',
  'sceneOverlays', 'sceneGrade'];
/** Page-side probe: times every pass and the whole drawScene, and every rAF interval. */
const PROBE = `(()=>{const B=window.__B={frames:[],js:[],pass:{}};
 for(const n of ${JSON.stringify(PASSES)}){const f=window[n]; if(typeof f!=='function')continue;
  window[n]=function(...a){const t=performance.now();const r=f.apply(this,a);(B.pass[n]=B.pass[n]||[]).push(performance.now()-t);return r}}
 const ds=window.drawScene; window.drawScene=function(t,dt){const a=performance.now();const r=ds.call(this,t,dt);B.js.push(performance.now()-a);return r};
 let last=0;const tick=n=>{if(last)B.frames.push(n-last);last=n;requestAnimationFrame(tick)};requestAnimationFrame(tick)})()`;

const prof = mkdtempSync(join(tmpdir(), 'hollow-bench-'));
const chrome = spawn(exe, [`--window-size=${W + 16},${H + 120}`, ...(soft ? ['--disable-gpu'] : []), '--no-first-run',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = code => { try { chrome.kill(); } catch {} setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 300); };
const stat = a => { if (!a || !a.length) return '-'; const s = [...a].sort((x, y) => x - y);
  return `avg ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2)}  p95 ${s[Math.floor(s.length * .95)].toFixed(2)}  max ${s[s.length - 1].toFixed(1)}`; };

(async () => {
  let port, page;
  for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  for (let i = 0; i < 100 && !page && port; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} await sleep(100); }
  if (!page) { console.log('BENCH ERROR browser did not start'); return done(2); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); } };
  await new Promise(r => ws.onopen = r);
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id;
    pend.set(i, m => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expression => (await cdp('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
  await cdp('Emulation.setCPUThrottlingRate', { rate: thr });
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  const base = pathToFileURL(join(ROOT, 'index.html')).href;
  console.log(`BENCH ${soft ? 'software raster' : 'GPU raster'} · ${W}x${H} · CPU x${thr} · ${secs}s after ${warm}ms warm-up`);
  for (const f of fixtures) {
    await cdp('Page.navigate', { url: `${base}?dev=1&seed=1&${f.replace(/^\?/, '')}` });
    for (let i = 0; i < 150 && !(await ev('Boolean(window.__fixtureReady)')); i++) await sleep(100);
    await sleep(warm); await ev(PROBE); await sleep(secs * 1000);
    const B = JSON.parse(await ev('JSON.stringify(window.__B)'));
    const fr = B.frames, mean = fr.reduce((a, b) => a + b, 0) / fr.length;
    console.log(`\n== ${f}\n frame interval ${stat(fr)}  (${(1000 / mean).toFixed(0)} fps, long>25ms: ${fr.filter(x => x > 25).length}/${fr.length})`);
    console.log(` drawScene JS   ${stat(B.js)}`);
    for (const k in B.pass) console.log(` ${k.padEnd(22)} ${stat(B.pass[k])}`);
  }
  done(0);
})().catch(e => { console.log('BENCH ERROR', e.message); done(2); });
