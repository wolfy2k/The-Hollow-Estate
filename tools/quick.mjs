#!/usr/bin/env node
/* The rule steps of the smoke suites without a browser: the whole game and its own test steps (dev/dev-*.js, unchanged) in a Node vm, in about
   two seconds. The page is a dummy (every #id is an object that swallows all it is told), nothing is drawn or laid out. So this is the first look
   after an edit of rules, prices, saves, quests, visitors; what stands where and what moves is for `npm run smoke`.
   Runs the steps listed in tools/quick-steps.json. --learn: tries every step and writes that list anew (check the difference: a step that is gone
   from it has broken, or now needs a page). Exit 0 = pass. */
process.on('unhandledRejection', () => {}); process.on('uncaughtException', () => {}); // what goes on after its step has ended
import vm from 'node:vm'; import { readFileSync, writeFileSync } from 'node:fs';
const any = () => { const f = function () {}; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' || /width|height|top|left/i.test(String(k)) ? 800 : k in t ? t[k] : (t[k] = any()), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() }); return p; };
const st = new Map(), A = any(), T0 = Date.now(); let clock = 0;
const C = vm.createContext({ console: { log() {}, warn() {}, error() {}, info() {} }, URLSearchParams, structuredClone, Promise, JSON, TextEncoder, TextDecoder, URL, Blob, performance: { now: () => clock }, queueMicrotask,
  localStorage: { getItem: k => st.has(k) ? st.get(k) : null, setItem: (k, v) => st.set(k, String(v)), removeItem: k => st.delete(k), clear: () => st.clear() },
  location: { search: '?dev=1&speed=8&seed=1&smoke=1', href: 'file:///index.html', protocol: 'file:' }, navigator: { userAgent: 'x', maxTouchPoints: 0, language: 'en' }, history: A, screen: A,
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, removeEventListener() {}, getComputedStyle: () => A, Image: function () { return any(); }, Audio: function () { return any(); },
  Event: class {}, PointerEvent: class {}, KeyboardEvent: class {}, HTMLElement: class {}, HTMLImageElement: class {}, HTMLCanvasElement: class {}, CanvasRenderingContext2D: class {}, Element: class {}, SVGElement: class {}, WeakRef, MessageChannel: class { constructor() { this.port1 = {}; this.port2 = { postMessage: () => {} }; } }, Path2D: function () { return any(); }, ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} }, IntersectionObserver: class { observe() {} },
  setTimeout: (f, ms = 0, ...a) => { const at = clock + (ms || 0); setImmediate(() => { clock = Math.max(clock, at); try { f(...a); } catch {} }); return 1; }, clearTimeout() {}, setInterval: () => 1, clearInterval() {}, requestAnimationFrame: f => { setImmediate(() => { clock += 16; try { f(clock); } catch {} }); return 1; }, cancelAnimationFrame() {} });
C.window = C; C.self = C; C.document = { addEventListener() {}, removeEventListener() {}, querySelector: (q => { const m = new Map(); return s => /^#[\w-]+$/.test(s) ? (m.has(s) || m.set(s, any()), m.get(s)) : null; })(), querySelectorAll: () => [], getElementById: () => A, createElement: () => any(), createElementNS: () => any(), body: any(), documentElement: any(), head: any(), activeElement: null, hidden: false, timeline: {}, title: '', getAnimations: () => [], fonts: A };
const html = readFileSync('index.html', 'utf8'), files = [...html.matchAll(/<script src="(js\/[^"?]+)"/g)].map(m => m[1]), bad = [];
const LIST = 'tools/quick-steps.json', learn = process.argv.includes('--learn'), list = learn ? null : new Set(JSON.parse(readFileSync(LIST, 'utf8')));
const load = f => { try { vm.runInContext(readFileSync(f, 'utf8'), C, { filename: f }); } catch (e) { bad.push(f + ': ' + e.message); } };
load('dev/dev-core.js'); files.forEach(load); ['dev/dev-fixtures.js', ...[...html.matchAll(/dev\/(dev-[\w]+)\.js/g)].map(m => m[0]), 'dev/dev-smoke.js', 'dev/dev-checks.js', 'dev/dev-works.js', 'dev/dev-archive.js', 'dev/dev-visits.js', 'dev/dev-mine.js', 'dev/dev-summit.js', 'dev/dev-errand.js', 'dev/dev-keeps.js', 'dev/dev-people.js', 'dev/dev-road.js', 'dev/dev-wager.js', 'dev/dev-same.js', 'dev/dev-skills.js', 'dev/dev-foes.js'].filter((f, i, a) => a.indexOf(f) === i && !/dev-(core|clock|compare|menu|levels|stage|stats|sound)/.test(f)).forEach(load);
vm.runInContext(`render=()=>{}; renderVillage=()=>{}; startLoop=()=>{}; drawScene=()=>{};`, C);
vm.runInContext('window.DEV.calmWays()', C);
if (bad.length) { console.log('QUICK FAIL: does not load\n  ' + bad.slice(0, 8).join('\n  ')); process.exit(1); }
const res = []; C.__step = async (name, fn) => { if (list && !list.has(name)) return; const t = performance.now(); let r, h; try { r = await Promise.race([fn(), new Promise(q => { h = setTimeout(q, 4000, 'timeout'); })]); } catch (e) { r = 'threw ' + (e && e.message); } clearTimeout(h); res.push([r === true, name, String(r), performance.now() - t]); };
for (const k of ['smokeEconomy', 'smokeWorks', 'smokeArchive', 'smokeVisits', 'smokeSaves', 'keepChecks', 'smokeMine', 'smokeSummit', 'smokeLocationsAndQuests', 'smokeErrand', 'peopleChecks', 'roadChecks', 'wagerChecks', 'skillChecks', 'foeChecks', 'roadSame', 'fightSame']) { try { await Promise.race([vm.runInContext(`window.DEV.${k}(__step,()=>'')`, C), new Promise(r => setTimeout(r, 40000))]); } catch (e) { res.push([false, k, 'stopped: ' + (e && e.message)]); }}
const ok = res.filter(r => r[0]), secs = ((Date.now() - T0) / 1000).toFixed(1);
if (learn) { writeFileSync(LIST, JSON.stringify(ok.map(r => r[1]), null, 1) + '\n'); console.log(`${ok.length} of ${res.length} steps need no page (${secs}s)`); process.exit(0); }
const miss = [...list].filter(n => !res.some(r => r[1] === n)); // renamed or gone
console.log(`QUICK ${ok.length === list.size ? 'PASS' : 'FAIL'} ${ok.length}/${list.size} (${secs}s)`);
for (const r of res) if (!r[0]) console.log(`  FAIL ${r[1]}: ${r[2]}`.slice(0, 400)); for (const n of miss) console.log('  not run: ' + n);
process.exit(ok.length === list.size ? 0 : 1);
