#!/usr/bin/env node
/* Phone performance test with limits (zero dependencies; headless Chrome/Edge over CDP, a 412x780 phone at 2.625 pixels per point).
   It COUNTS the work instead of timing it: draw commands and covered area per canvas frame, pictures made while playing, memory
   held in canvases, page updates per second. The counts are the same on any machine, so `npm run verify` can run it beside the
   smoke suites and fail when a change goes over a limit (BUDGET below). Real times on a real phone: open the game with ?perf=1.
   Usage: npm run perf [-- [scene ...] [--detail] [--time] [--jobs=4] [--root=<other checkout>] [--json]]
     --detail  what each pass of the frame costs
     --time    also main-thread CPU ms per frame, one scene after another (depends on this machine: compare two checkouts on it) */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = n => args.includes('--' + n), ROOT = resolve(opt('root', HERE)), sleep = ms => new Promise(r => setTimeout(r, ms));
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!exe) { console.log('PERF ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }

/** name -> [fixture address, script started just before measuring]. `page` scenes have no canvas frame, only page updates. */
const WALK = 'moveToRoom(EXP.map.adj[EXP.room][0])';
const SCENES = {
  title: { page: 1 }, newGame: { page: 1, act: 'newGame()' }, // the pages are drawn once more after loading: a player always comes to them from the title
  village: { page: 1, q: 'fixture=village&best=12&up=3&estate=1&mine=1&works=1&visit=thief', act: 'renderVillage()' },
  embark: { page: 1, q: 'fixture=embark', act: 'renderVillage()' },
  roadStand: { q: 'fixture=exterior&start=0&depth=1' }, roadWalk: { q: 'fixture=exterior&start=0&depth=1', act: WALK },
  roadStorm: { q: 'fixture=exterior&start=5&depth=9' }, camp: { q: 'fixture=exterior&camp=2' },
  roadFight: { q: 'fixture=exterior&depth=2&road=ambush' }, estate: { q: 'fixture=explore' }, estateWalk: { q: 'fixture=explore', act: WALK },
  // the first moments of something new: the stage changes under the players' eyes, and that must not make one long frame
  fightStart: { q: 'fixture=exterior&start=0&depth=1', act: 'devAmbush()', skip: 1 }, roomFight: { q: 'fixture=explore', act: WALK, skip: 1, n: 400 },
  mineWalk: { q: 'fixture=explore&mission=adit', act: WALK, skip: 1, n: 400 },
  summitWalk: { q: 'fixture=explore&mission=steps', act: WALK, skip: 1, n: 400 },
 
  fight: { q: 'fixture=combat&enemies=hound,servant,ghoul,doll' }, mine: { q: 'fixture=explore&mission=adit' }, summit: { q: 'fixture=explore&mission=steps' },
};
/** The limits, a quarter above what was measured when they were set. calls: draw commands per frame · fill: screens covered per frame ·
 *  grad: gradients made per frame · fresh: canvases changed and shown in the same frame (the browser stops to finish them) ·
 *  costly: blurs and filters per frame · peak: draw commands of the heaviest single frame, the one that is felt as a stutter ·
 *  made: pictures made inside frames (those made beside them, a few ms at a time, are only shown after the +) · mb: canvas memory · styles: page updates per second ·
 *  anims: endless animations that wake the page every frame. Over a limit: find the pass with --detail, then paint what stands still
 *  once (js/scene-layers.js). Raise a limit only for something the player can see and that is worth it. */
const BUDGET = { calls: 330, fill: 9.5, grad: 10, fresh: 1, costly: .3, peak: 1000, made: 20, mb: 90, styles: 14, anims: 0,
  roadWalk: { calls: 750, fill: 11 }, roadStorm: { calls: 400, fill: 11.5 }, camp: { calls: 400, fill: 11.5 },
  // these walk into a fight: eight nameplates and rank marks appear with it
  estateWalk: { calls: 550, made: 45, fresh: 1.5 }, roomFight: { calls: 450, made: 55 }, fightStart: { made: 30 },
  mineWalk: { calls: 450 }, summitWalk: { calls: 550, made: 55 }, title: { styles: 3, mb: 10 } };
const PASSES = ['extDrawSky', 'extDrawMountains', 'extDrawRidgesAndShafts', 'extDrawMidForest', 'extDrawRoadside', 'extDrawRoad', 'extDrawFrozenStream',
  'extCampAtmosphere', 'extCampPartyFire', 'bgStepBack', 'bgEdgeVignette', 'bgFloorLight', 'bgSnow', 'drawInteriorBG', 'drawInteriorFront', 'drawSummitFront',
  'drawExteriorForeground', 'exploreExteriorProps', 'intProps', 'exploreParty', 'exploreLantern', 'drawCombat', 'drawPlates', 'drawSprite',
  'sceneDarkness', 'sceneLantern', 'drawEffects', 'sceneOverlays', 'sceneGrade', 'drawOmens', 'drawBG', 'drawExplore'];

const PROBE = readFileSync(join(HERE, 'tools/perf-probe.js'), 'utf8');
async function browser() {
  const prof = mkdtempSync(join(tmpdir(), 'hollow-perf-'));
  const chrome = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let port, page;
  for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  for (let i = 0; i < 100 && !page && port; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} await sleep(50); }
  if (!page) throw new Error('browser did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl), pend = new Map(), on = new Map(); let id = 0;
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); } else on.get(m.method)?.(m.params); };
  await new Promise(r => { ws.onopen = r; });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id;
    pend.set(i, m => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expression => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
  const close = () => { try { chrome.kill(); } catch {} setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} }, 250); };
  return { cdp, ev, on, close };
}
const metric = async (B, ...names) => { const m = (await B.cdp('Performance.getMetrics')).metrics; return names.map(n => m.find(x => x.name === n)?.value || 0); };
async function open(B, name, dpr) { const s = SCENES[name];
  await B.cdp('Emulation.setDeviceMetricsOverride', { width: 412, height: 780, deviceScaleFactor: dpr, mobile: true });
  await B.cdp('Page.navigate', { url: `${pathToFileURL(join(ROOT, 'index.html')).href}?${s.q ? 'dev=1&seed=1&' + s.q : 'dev=1'}` });
  for (let i = 0; i < 300 && !(await B.ev(s.q ? 'Boolean(window.__fixtureReady)' : "Boolean(document.querySelector('.title,#title,.title-screen,[data-act]'))")); i++) await sleep(100); }

/** Everything the game gets ready in the background (the party's figures, the foes of the road) is a load of its own, over within
 *  seconds: no more foes are asked for, and what is under way is finished at once. True when nobody on stage is still waited for. */
const CALM = `(()=>{ if(typeof figRound==='undefined'||!EXP)return true; figRound++;
  while(figQ.length){ const q=figQ.shift(); while(!q.job.next().done); }
  if(typeof INT_JOBS!=='undefined'){ if(INT_JOBS.size){ for(const j of INT_JOBS.values())intFinish(j.job); INT_JOBS.clear(); return false; } }
  return [...figStage].every(n=>PUPPETS[n].kind); })()`;
const calm = async B => { for (let i = 0; i < 80 && !(await B.ev(CALM)); i++) await sleep(100); };
/** One scene: once its first pictures are there, the counts of ~1.5 s of play. */
async function count(B, name) { const s = SCENES[name], most = s.n || 90; await open(B, name, s.n ? 1 : 2.625); // a long watch: small pixels
  const t0 = Date.now(); await sleep(s.page ? 1700 : 900); await calm(B); // settled = no new picture for 0.7 s (at most 6 s)
  while (Date.now() - t0 < 6000 && await B.ev('__PF.quiet()<700')) await sleep(100); await calm(B);
  await B.ev(`__PF.wrap(${JSON.stringify(PASSES)})`); if (!s.page) await B.ev('__PF.clock()');
  if (!s.page) await B.ev(`__PF.arm(${s.skip || (s.act ? 54 : 6)},${most})`);
  if (s.act) { await B.ev(s.act + ';0'); if (s.page) await sleep(1500); }
  const [r0] = await metric(B, 'RecalcStyleCount'), t1 = Date.now(); if (s.page) { await B.ev('__PF.start()'); await sleep(1500); }
  else for (let i = 0; i < 1200 && (await B.ev(`__PF.on||__PF.frames<${most}`)); i++) await sleep(50);
  const [r1] = await metric(B, 'RecalcStyleCount'), secs = (Date.now() - t1) / 1000, anims = await B.ev('__PF.busyAnims()');
  await B.cdp('HeapProfiler.collectGarbage'); const F = await B.ev('__PF.stop()'), sum = k => Object.values(F.rows).reduce((a, r) => a + r[k], 0), n = Math.max(1, F.frames);
  return { name, page: !!s.page, calls: s.page ? 0 : Math.round((sum('calls') + sum('off')) / n), fill: s.page ? 0 : +((sum('area') + sum('offArea')) / n / F.screen).toFixed(1),
    grad: Math.round(sum('grad') / n), costly: +(sum('costly') / n).toFixed(1), fresh: +(sum('fresh') / n).toFixed(1), made: F.made, beside: F.beside, peak: F.peak, who: F.who, mb: Math.round(F.held), images: Math.round(F.images),
    styles: s.page ? Math.round((r1 - r0) / secs) : 0, anims, rows: F.rows, n, screen: F.screen }; }

/** Main-thread CPU ms per frame (thread time, so waiting for the painter does not count), at a tiny canvas: script + hand-over. */
async function cpu(B, name) { const s = SCENES[name]; await open(B, name, .3); await sleep(1700); await calm(B); await sleep(1500); if (s.act) { await B.ev(s.act + ';0'); await sleep(400); }
  const ev = []; B.on.set('Tracing.dataCollected', p => ev.push(...p.value));
  await B.cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'toplevel', 'disabled-by-default-devtools.timeline'] } });
  await sleep(2000); const end = new Promise(r => B.on.set('Tracing.tracingComplete', r)); await B.cdp('Tracing.end'); await end;
  const key = e => e.pid + ':' + e.tid, mains = ev.filter(e => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map(key);
  const busy = k => ev.reduce((a, e) => a + (e.name === 'RunTask' && key(e) === k ? e.tdur || 0 : 0), 0), main = mains.sort((a, b) => busy(b) - busy(a))[0];
  const frames = ev.filter(e => e.name === 'FireAnimationFrame' && key(e) === main).length || 1;
  return { frame: s.page ? null : busy(main) / 1000 / frames, load: busy(main) / 1e6 / 2 * 100 }; }

const names = args.filter(a => SCENES[a]), todo = names.length ? names : Object.keys(SCENES), res = {};
const jobs = Math.max(1, Math.min(todo.length, +opt('jobs', Math.min(4, cpus().length))));
const session = async fn => { const B = await browser(); try { await B.cdp('Performance.enable'); await B.cdp('Page.enable'); await fn(B); } finally { B.close(); } };
const t0 = Date.now(), queue = [...todo], errs = [];
await Promise.all(Array.from({ length: jobs }, () => session(async B => { await B.cdp('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
  for (let n; (n = queue.shift());) try { res[n] = await count(B, n); } catch (e) { errs.push(`${n}: ${e.message.split('\n')[0]}`); } })));
if (flag('time')) await session(async B => { for (const n of todo) if (res[n]) res[n].cpu = await cpu(B, n); });

const over = [];
for (const n of todo) { const r = res[n]; if (!r) continue;
  const lim = { ...BUDGET, ...(BUDGET[n] || {}) }; for (const k of ['calls', 'fill', 'grad', 'fresh', 'costly', 'peak', 'made', 'mb', 'styles']) if (r[k] > lim[k]) over.push(`${n}: ${k} ${r[k]} > ${lim[k]}`);
  if (r.anims.length > lim.anims) over.push(`${n}: animations on the main thread: ${r.anims.join(', ')}`);
  if (flag('json')) continue;
  console.log(n.padEnd(11) + (r.page ? `page updates ${String(r.styles).padStart(3)}/s`.padEnd(61) : `calls ${String(r.calls).padStart(4)}  screens ${String(r.fill).padStart(5)}  gradients ${String(r.grad).padStart(3)}  waits ${r.fresh.toFixed(1).padStart(4)}  heaviest ${String(r.peak).padStart(4)}`.padEnd(56))
    + `  made ${String(r.made).padStart(3)} +${String(r.beside).padStart(2)}  canvases ${String(r.mb).padStart(4)} MB  images ${String(r.images).padStart(3)} MB${r.costly ? '  blur/filter ' + r.costly : ''}`
    + (r.cpu ? `  CPU ${r.cpu.frame == null ? r.cpu.load.toFixed(0) + '%' : r.cpu.frame.toFixed(1) + ' ms/frame'}` : '') + (r.anims.length ? '  main-thread anims: ' + r.anims.slice(0, 3).join(' ') : ''));
  if (flag('detail') && r.who) console.log('    heaviest frame: ' + Object.entries(r.who).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', '));
  if (flag('detail') && !r.page) for (const [k, v] of Object.entries(r.rows).sort((a, b) => b[1].area + b[1].offArea - a[1].area - a[1].offArea).slice(0, 18))
    console.log(`    ${k.padEnd(24)} calls ${(v.calls / r.n).toFixed(0).padStart(4)}  screens ${(v.area / r.n / r.screen).toFixed(2)}  waits ${(v.fresh / r.n).toFixed(1)}  off ${(v.off / r.n).toFixed(0).padStart(3)} / ${(v.offArea / r.n / r.screen).toFixed(2)}  gradients ${(v.grad / r.n).toFixed(0)}`); }
if (flag('json')) console.log(JSON.stringify(res, (k, v) => k === 'rows' ? undefined : v));
for (const e of [...errs, ...over]) console.log('  OVER ' + e);
console.log(`PERF ${errs.length || over.length ? 'FAIL' : 'PASS'} ${todo.length - new Set([...errs, ...over].map(x => x.split(':')[0])).size}/${todo.length} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
setTimeout(() => process.exit(errs.length || over.length ? 1 : 0), 400);
