#!/usr/bin/env node
/* One-command smoke test: runs index.html?dev=1&speed=8&seed=1&smoke=1 in headless Chrome/Edge and prints ONE line.
   PASS:  SMOKE PASS 41/41
   FAIL:  SMOKE FAIL 40/41 followed by one line per failed step.
   Usage: npm run smoke [-- [filter] [--steps] [--show] [--speed=N] [--phone] [--slow=N]]
   --phone: an upright phone-shaped window (500x900 or so), for the steps named 'upright phone' (elsewhere they pass without a check)
   --gl: with WebGL, on the graphics chip where there is one (tools/browser.mjs); perf, ahead, frames and legs always have it. Without it figures
   take their 2D fallback. --soft: with WebGL emulated, as in a cloud container (takes every core)
   --rate=N: how fast time may run where the computer keeps up (4; with --show 1): dev/dev-clock.js. --sharp: the stage in full sharpness
   --slow=N: the page gets 1/N of the processor, to find a step that only passes on a quiet, fast computer
   At most SLOTS browsers run at once on a computer, whoever starts them: a run waits for its turn (tools/browser.mjs).
   filter runs matching suite/steps (e.g. `npm run smoke -- village`); --steps lists every step with its seconds; --show opens a visible window; --speed=N overrides speed=8 (the most); --lang=xx plays it in another language (steps that read English words fail). Needs Node 22+ and Chrome/Edge;
   set CHROME=<path> to override. No dependencies. Replaces driving the browser by hand. */
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AWAKE, webgl, slot, endBrowser } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/* A run fails when one step gets nowhere for so long while its page answers: then the step waits for something that never comes. A page that
   does not answer is a busy computer, which is given longer (DEAD_MS). */
const STUCK_MS = 120000, DEAD_MS = 300000, LONGEST_MS = 900000;
const candidates = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const exe = candidates.find(p => p && existsSync(p));
if (!exe) { console.log('SMOKE ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.log('SMOKE ERROR needs Node 22+ (global WebSocket)'); process.exit(2); }

const SUITES = ['campaign', 'road', 'control', 'perf'];
/** `smoke perf ahead`, as verify prints it, means the part `ahead`, not all of `perf`. */
function wordsOf(w) { return w.length > 1 && w.every(x => /^[a-z]+$/.test(x)) && SUITES.includes(w[0]) ? w[w.length - 1] : w.join(' '); }
const show = process.argv.includes('--show');
const speed = (process.argv.find(a => a.startsWith('--speed=')) || '--speed=8').slice(8);
const filter = (process.argv.find(a => a.startsWith('--filter='))?.slice(9))
  || wordsOf(process.argv.slice(2).filter(a => !a.startsWith('--'))) || '1';
/* Suites that ask what happens, not how it looks: the stage is painted at half its sharpness, which saves a quarter of their time. The
   perf and phone runs, single steps and --show stay sharp (--sharp: all do). */
const PLAIN = ['campaign', 'hub', 'combat', 'road', 'exterior', 'camp', 'ways', 'people', 'wager', 'village', 'vtown', 'vlife', 'location', 'control', 'keyboard', 'skills',
  'foes', 'motion', 'errand', 'mine', 'summit', 'save', 'economy', 'visit'];
const soft = process.argv.includes('--soft'), gl = soft || process.argv.includes('--gl') || ['legs', 'perf', 'ahead', 'frames'].includes(filter); // without it they have nothing to see
const px = PLAIN.includes(filter) && !['--show', '--phone', '--gl', '--sharp'].some(a => process.argv.includes(a)) ? '&px=.5' : '';
/* Nobody looks: the stage is drawn without pixels (dev/dev-core.js, ?blind=), and where that leaves the computer free the clock runs at 8.
   Not with WebGL: those suites gain nothing by it. */
const sees = ['--show', '--sharp'].some(a => process.argv.includes(a)), blind = sees || gl ? '' : px ? '&blind=all' : '&blind=stage';
const rate = +(process.argv.find(a => a.startsWith('--rate=')) || (show ? '--rate=1' : sees ? '--rate=4' : '--rate=8')).slice(7); // dev/dev-clock.js
/* No WebGL without --gl: some machines (cloud containers) emulate it even with --disable-gpu, and copying figures out of it cost 40 % of every suite. */
const url = pathToFileURL(join(ROOT, 'index.html')).href + `?${(process.argv.find(a => a.startsWith('--lang=')) || '').slice(2)}&dev=1&speed=${speed}&seed=1&rate=${rate}${px}${blind}&smoke=${encodeURIComponent(filter)}`;
const waited = show ? 0 : await slot(); if (waited > 2) console.error(`(waited ${waited.toFixed(0)}s for other tests)`);
const prof = mkdtempSync(join(tmpdir(), 'hollow-smoke-'));
const chrome = spawn(exe, [...(show ? ['--window-size=1280,860'] : ['--headless=new', '--disable-frame-rate-limit', '--disable-gpu-vsync', ...AWAKE, ...(gl ? webgl(soft) : ['--disable-gpu', '--disable-3d-apis']), ...(process.argv.includes('--phone') ? ['--window-size=500,1050'] : [])]), '--no-first-run', '--js-flags=--expose-gc', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = async (code, msg) => { if (msg) console.log(msg); if (show && code < 2) await sleep(5000); await endBrowser(chrome, prof); process.exit(code); };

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
  const start = Date.now(); let at = '', since = start, mute = 0; // mute: ms of this step in which the page did not answer
  while (Date.now() - since - mute < STUCK_MS * less && mute < DEAD_MS * less && Date.now() - start < LONGEST_MS * less) {
    const asked = Date.now(), r = (await evalJs('[document.title, JSON.stringify(window.__smoke||null), window.__smokeStep||""].join("\\u0001")')).result?.result?.value || '';
    const [title, json, now = ''] = r.split('\u0001'); if (now && now !== at) { at = now; since = Date.now(); mute = 0; }
    else if (Date.now() - asked > 1000) mute += Date.now() - asked;
    if (/^SMOKE (PASS|FAIL)/.test(title)) {
      const rep = JSON.parse(json || 'null') || { failures: [], steps: [] };
      const lines = [title, ...(rep.failures || []).map(f => '  FAIL ' + f)];
      if (process.argv.includes('--steps')) lines.push(...(rep.steps || []).map(s => '  ' + s));
      return done(/PASS/.test(title) ? 0 : 1, lines.join('\n'));
    }
    await sleep(400);
  }
  done(1, `SMOKE TIMEOUT after ${Math.round((Date.now() - start) / 1000)}s, ${mute > 5000 ? `the page did not answer for ${Math.round(mute / 1000)}s (is the computer busy?)`
    : 'the page answers, its step waits'}, in step ${at || '0 (the page did not start)'}`);
})().catch(e => done(2, 'SMOKE ERROR ' + e.message));
