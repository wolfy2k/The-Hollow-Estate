#!/usr/bin/env node
/* One-command smoke test: runs index.html?dev=1&speed=8&seed=1&smoke=1 in headless Chrome/Edge and prints ONE line.
   PASS:  SMOKE PASS 41/41
   FAIL:  SMOKE FAIL 40/41 followed by one line per failed step.
   Usage: npm run smoke [-- [filter] [--steps] [--show] [--speed=N] [--phone] [--slow=N]]
   --phone: an upright phone-shaped window (500x900 or so), for the steps named 'upright phone' (elsewhere they pass without a check)
   --gl: with an emulated GPU, for the steps named 'figure press' (WebGL2; without it figures take their 2D fallback, which is faster here)
   --rate=N: how fast time may run where the computer keeps up (4; with --show 1): dev/dev-clock.js. --sharp: the stage in full sharpness
   --slow=N: the page gets 1/N of the processor, to find a step that only passes on a quiet, fast computer
   filter runs matching suite/steps (e.g. `npm run smoke -- village`); --steps lists every step with its seconds; --show opens a visible window; --speed=N overrides speed=8 (the most); --lang=xx plays it in another language (steps that read English words fail). Needs Node 22+ and Chrome/Edge;
   set CHROME=<path> to override. No dependencies. Replaces driving the browser by hand. */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STUCK_MS = 120000, LONGEST_MS = 900000; // a run fails when one step gets nowhere for so long, not when a busy computer needs longer for all of them
const candidates = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const exe = candidates.find(p => p && existsSync(p));
if (!exe) { console.log('SMOKE ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.log('SMOKE ERROR needs Node 22+ (global WebSocket)'); process.exit(2); }

const show = process.argv.includes('--show');
const speed = (process.argv.find(a => a.startsWith('--speed=')) || '--speed=8').slice(8);
const filter = (process.argv.find(a => a.startsWith('--filter='))?.slice(9))
  || process.argv.slice(2).find(a => !a.startsWith('--')) || '1';
const rate = +(process.argv.find(a => a.startsWith('--rate=')) || (show ? '--rate=1' : '--rate=4')).slice(7); // dev/dev-clock.js
/* Suites that ask what happens, not how it looks: the stage is painted at half its sharpness, which saves a quarter of their time. The
   perf and phone runs, single steps and --show stay sharp (--sharp: all do). */
const PLAIN = ['campaign', 'hub', 'combat', 'road', 'exterior', 'camp', 'ways', 'people', 'wager', 'village', 'location', 'control', 'keyboard', 'skills',
  'foes', 'motion', 'errand', 'mine', 'summit', 'save', 'economy', 'visit'];
const gl = process.argv.includes('--gl') || filter === 'legs'; // the legs of posed figures: nothing to see without it
const px = PLAIN.includes(filter) && !['--show', '--phone', '--gl', '--sharp'].some(a => process.argv.includes(a)) ? '&px=.5' : '';
/* No WebGL without --gl: some machines (cloud containers) emulate it even with --disable-gpu, and copying figures out of it cost 40 % of every suite. */
const url = pathToFileURL(join(ROOT, 'index.html')).href + `?${(process.argv.find(a => a.startsWith('--lang=')) || '').slice(2)}&dev=1&speed=${speed}&seed=1&rate=${rate}${px}&smoke=${encodeURIComponent(filter)}`;
const prof = mkdtempSync(join(tmpdir(), 'hollow-smoke-'));
const chrome = spawn(exe, [...(show ? ['--window-size=1280,860'] : ['--headless=new', '--disable-frame-rate-limit', '--disable-gpu-vsync', ...(gl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-gpu', '--disable-3d-apis']), ...(process.argv.includes('--phone') ? ['--window-size=500,1050'] : [])]), '--no-first-run', '--js-flags=--expose-gc', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const done = (code, msg) => { if (msg) console.log(msg); setTimeout(() => { try { chrome.kill(); } catch {}
  setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 300); }, show && code < 2 ? 5000 : 0); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  let port; const t0 = Date.now();
  while (!port && Date.now() - t0 < 60000) { await sleep(150); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) return done(2, 'SMOKE ERROR browser did not start');
  let target;
  while (!target && Date.now() - t0 < 70000) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!target) await sleep(150); }
  if (!target) return done(2, 'SMOKE ERROR no page target');
  const ws = new WebSocket(target.webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Page.domContentEventFired') cssRate(); pend.get(m.id)?.(m); pend.delete(m.id); };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const evalJs = expr => new Promise(res => { const i = ++id; pend.set(i, res); setTimeout(res, 30000, {}); // the page may be stuck
    ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } })); });
  const tell = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
  const cssRate = () => tell('Animation.setPlaybackRate', { playbackRate: rate }); // a new page starts at 1 again
  tell('Page.enable'); tell('Animation.enable'); cssRate(); tell('Page.navigate', { url });
  const slow = +(process.argv.find(a => a.startsWith('--slow=')) || '').slice(7);
  const less = Math.max(1, slow); if (slow > 1) ws.send(JSON.stringify({ id: ++id, method: 'Emulation.setCPUThrottlingRate', params: { rate: slow } }));
  const start = Date.now(); let at = '', since = start;
  while (Date.now() - since < STUCK_MS * less && Date.now() - start < LONGEST_MS * less) {
    const r = (await evalJs('[document.title, JSON.stringify(window.__smoke||null), window.__smokeStep||""].join("\\u0001")')).result?.result?.value || '';
    const [title, json, now = ''] = r.split('\u0001'); if (now && now !== at) { at = now; since = Date.now(); }
    if (/^SMOKE (PASS|FAIL)/.test(title)) {
      const rep = JSON.parse(json || 'null') || { failures: [], steps: [] };
      const lines = [title, ...(rep.failures || []).map(f => '  FAIL ' + f)];
      if (process.argv.includes('--steps')) lines.push(...(rep.steps || []).map(s => '  ' + s));
      return done(/PASS/.test(title) ? 0 : 1, lines.join('\n'));
    }
    await sleep(400);
  }
  done(1, `SMOKE TIMEOUT after ${Math.round((Date.now() - start) / 1000)}s, stuck in step ${at || '0 (the page did not start)'}`);
})().catch(e => done(2, 'SMOKE ERROR ' + e.message));
