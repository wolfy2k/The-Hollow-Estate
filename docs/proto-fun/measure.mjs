/* node tools/fun.mjs --name=x --set=... [--seeds=12 --seed=2001 --weeks=60 --players=careless,strong --out=f.json] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url'; import { writeFileSync } from 'node:fs';
import { parseFlags } from './sim/util.mjs'; import { parseSets } from './sim/engine.mjs';
import { oneCampaign, POLICY } from './sim/campaign.mjs'; import { ROAD_DEFAULTS } from './sim/road.mjs'; import { parseCan } from './sim/player.mjs';
const PL = { careless: { par: .55, works: [], sloppy: .3 }, strong: { par: .6 } };
if (!isMainThread) { parentPort.on('message', async j => { const d = { ...PL[j.p] }; if (j.par) d.par += j.par; d.flee2 = j.flee2;
  const c = await oneCampaign({ weeks: j.weeks, every: 1e9, bot: 'smart', record: 1 }, { ...POLICY, ...d, can: parseCan('player') }, { ...ROAD_DEFAULTS }, j.set, j.seed);
  parentPort.postMessage({ i: j.i, r: digest(c, j) }); }); }
function digest(c, j) { const f = c.rec.fights, x = c.rec.cross;
  const top = {}, rep = [0, 0]; const last = {};
  for (const a of f) { const prev = {}; for (const [cls, k, rnd, id] of a.turns) { if (rnd) continue; (top[cls] ||= {})[k] = (top[cls][k] || 0) + 1; if (prev[id]) { rep[1]++; rep[0] += prev[id] === k; } prev[id] = k; } }
  return { p: j.p, seed: j.seed, f: f.map(a => ({ ...a, turns: a.turns.length })), x, top, rep, hist: c.hist.map(h => ({ wk: h.wk, trip: h.trip, dead: h.dead, best: h.best, inc: h.inc, gear: h.gear })) }; }
export function pool(jobs) { return new Promise((done, fail) => { const out = []; let next = 0, left = jobs.length;
  for (let k = 0; k < Math.min(4, jobs.length); k++) { const w = new Worker(fileURLToPath(import.meta.url));
    const give = () => (next < jobs.length ? w.postMessage({ i: next, ...jobs[next++] }) : w.terminate());
    w.on('message', m => { out[m.i] = m.r; give(); if (!--left) done(out); }); w.on('error', fail); give(); } }); }
const P = (a, b) => (b ? Math.round(100 * a / b) + '%' : '-'), med = v => { const s = [...v].sort((a, b) => a - b); return s[(s.length - 1) >> 1]; };
export function report(name, R) { for (const p of [...new Set(R.map(r => r.p))]) { const G = R.filter(r => r.p === p), F = G.flatMap(r => r.f), n = F.length, c = f => P(F.filter(f).length, n);
  const triv = a => a.lost < .1 && !a.dd && a.win, tense = a => a.dd || a.lost > .45, late = F.filter(a => a.best >= 6 && a.kind === 'road');
  let tw = 0, tn = 0; const cls = {}; for (const r of G) for (const k in r.top) { const v = Object.values(r.top[k]), s = v.reduce((a, b) => a + b, 0); tw += Math.max(...v); tn += s; (cls[k] ||= []).push([Math.max(...v), s]); }
  const worst = Object.entries(cls).map(([k, v]) => [k, v.reduce((a, b) => a + b[0], 0) / v.reduce((a, b) => a + b[1], 0), v.reduce((a, b) => a + b[1], 0)]).filter(v => v[2] > 300).sort((a, b) => b[1] - a[1]);
  const wk = id => { const w = G.map(r => (r.hist.find(h => h.trip === id + ' win') || {}).wk).filter(Boolean); return `${w.length}/${G.length}` + (w.length ? '@' + med(w) : ''); };
  const X = G.flatMap(r => r.x);
  console.log(`${name} | ${p} | fights/camp ${Math.round(n / G.length)} trivial ${c(triv)} (late road ${P(late.filter(triv).length, late.length)}) mid ${c(a => !triv(a) && !tense(a) && a.win)} closeWon ${c(a => a.win && tense(a))} lostFled ${c(a => !a.win)} low30won ${c(a => a.win && (a.low || a.dd))} rounds ${(F.reduce((a, b) => a + b.rounds, 0) / n).toFixed(1)} | top skill ${P(tw, tn)} worst ${worst.slice(0, 3).map(v => v[0] + ' ' + Math.round(v[1] * 100)).join(', ')} repeat ${P(G.reduce((a, r) => a + r.rep[0], 0), G.reduce((a, r) => a + r.rep[1], 0))}`
    + `\n    boss S ${wk('boss')} P ${wk('perkmistr')} K ${wk('krakonos')} dead ${med(G.map(r => r.hist.reduce((a, h) => a + h.dead, 0)))} wipes ${G.reduce((a, r) => a + r.hist.filter(h => / wipe$/.test(h.trip)).length, 0)} | best ${med(G.map(r => r.hist.at(-1).best))} inc ${Math.round(G.flatMap(r => r.hist).reduce((a, h) => a + h.inc, 0) / G.flatMap(r => r.hist).length)} | cross ${Math.round(X.length / G.length)} empty ${P(X.filter(a => a.next === 'empty').length, X.length)} comfy ${P(X.filter(a => a.comfy).length, X.filter(a => a.foes).length)}`
    + ` nocamp ${P(G.flatMap(r => r.hist).filter(h => { const m = /^road (\d+)>(\d+)/.exec(h.trip); return m && m[1] === m[2]; }).length, G.flatMap(r => r.hist).filter(h => /^road/.test(h.trip)).length)} ${(() => { const o = {}; for (const a of F) for (const k in a.om || {}) for (const e in a.om[k]) (o[k] ||= {})[e] = ((o[k] || {})[e] || 0) + a.om[k][e]; const t = Object.values(o).reduce((x, y) => { for (const e in y) x[e] = (x[e] || 0) + y[e]; return x; }, {}); return t.cast ? `\n    shadows/fight ${(t.cast / n).toFixed(2)} fights with one ${c(a => a.om)} landed ${P(t.land, t.cast)} stunned ${P(t.stun, t.cast)} killed ${P(t.killed, t.cast)} guarded ${P(t.guard, t.cast)} by kind ${Object.entries(o).map(([k, v]) => k + ' ' + P(v.cast, t.cast)).join(' ')}` : ''; })()} roles/fight ${JSON.stringify(F.reduce((o, a) => { for (const k in a.roles) o[k] = (o[k] || 0) + a.roles[k] / n; return o; }, {}), (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)} icpt ${(F.reduce((a, b) => a + b.icpt, 0) / n).toFixed(2)}`); } }
if (isMainThread) { const f = parseFlags(process.argv.slice(2)); const S = parseSets(typeof f.set === 'string' ? f.set : ''); const jobs = [];
  for (const p of (f.players || 'careless,strong').split(',')) for (let k = 0; k < +(f.seeds || 8); k++) jobs.push({ p, seed: +(f.seed || 2001) + k, weeks: +(f.weeks || 60), set: S, par: +(f.par || 0), flee2: f.flee2 !== '0' });
  if (typeof f.vs === 'string') { const vs = f.vs.split(';').map(v => { const i = v.indexOf(':'); return [v.slice(0, i), { ...S, ...parseSets(v.slice(i + 1)) }]; });
    const all = vs.flatMap(([n, set]) => jobs.map(j => ({ ...j, set }))), R = await pool(all); vs.forEach(([n], i) => report(n, R.slice(i * jobs.length, (i + 1) * jobs.length))); if (f.out) writeFileSync(f.out, JSON.stringify(R)); process.exit(0); }
  const R = await pool(jobs); report(f.name || 'x', R); if (f.out) writeFileSync(f.out, JSON.stringify(R)); }
