/* `npm run sim -- report`: measures the whole game again and rewrites the tables between the markers of docs/BALANCE-DATA.md (Czech, for
   the owner); the text outside the markers is written by hand and stays. Campaigns run in worker threads, one per core; same seeds and
   same code = same tables. PLAYERS are the policies compared, each an ordinary `campaign` run with the flags in `flags`. */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { ROOT } from './engine.mjs';
import { oneCampaign, POLICY } from './campaign.mjs';
import { ROAD_DEFAULTS } from './road.mjs';
import { runFights } from './fights.mjs';
import { parseParty, DEFAULT_CLASSES } from './party.mjs';
import { parseCan } from './player.mjs';

const PLAYERS = [
  { id: 'hrac', n: 'Hráč', d: 'začíná na Cestě nejvýš tam, kde je to pro partu ještě pohodlné', flags: '--from=par', share: 1, P: { from: 'par' } },
  { id: 'adapt', n: 'Přizpůsobivý', d: 'začíná pod nejlepším campem, po ztrátě hrdiny couvne', flags: '--from=adapt', share: 1, P: { from: 'adapt' } },
  { id: 'opatrny', n: 'Vyhýbavý', d: 'vybírá cesty bez boje a po ztrátě zůstane týden doma', flags: '--from=par --boards=dodge --home=1', share: .5,
    P: { from: 'par', home: true }, road: { boards: 'dodge' } },
  { id: 'slaby', n: 'Slabší', d: 'bez trinketů, předmětů v boji, taktiky a pracovišť', flags: '--from=par --can=none --works=none', share: .5,
    P: { from: 'par', can: 'none', works: [] } }];
const BOSSES = [['boss', 'Steward', '15–20'], ['perkmistr', 'Perkmistr', '35–40'], ['krakonos', 'Krakonoš', '55–60']];

if (!isMainThread && workerData && workerData.simReport) {
  parentPort.on('message', async ({ i, p, seed, weeks, set }) => {
    const def = PLAYERS[p], P = { ...POLICY, ...def.P, can: parseCan(def.P.can, 'player') };
    const c = await oneCampaign({ weeks, every: 1e9, bot: 'smart' }, P, { ...ROAD_DEFAULTS, ...def.road }, set, seed);
    parentPort.postMessage({ i, hist: c.hist }); });
}

/** Run every job {p, seed} on a pool of workers; results in job order. */
function pool(jobs, extra) {
  return new Promise((done, fail) => { const out = []; let next = 0, left = jobs.length;
    for (let k = 0; k < Math.min(cpus().length, jobs.length); k++) {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { simReport: true } });
      const give = () => (next < jobs.length ? w.postMessage({ i: next, ...jobs[next++], ...extra }) : w.terminate());
      w.on('message', m => { out[m.i] = m.hist; give(); if (!--left) done(out); }); w.on('error', fail); give(); } });
}
const sorted = v => [...v].sort((a, b) => a - b), q = (v, p) => sorted(v)[Math.min(v.length - 1, Math.floor(p * v.length))];
const mean = v => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0), g0 = v => Math.round(v).toLocaleString('cs-CZ').replace(/\s/g, ' ');
const md = (cols, rows) => ['| ' + cols.join(' | ') + ' |', '|' + cols.map(() => '---').join('|') + '|', ...rows.map(r => '| ' + r.join(' | ') + ' |')].join('\n');
const week1 = (h, f) => { const x = h.find(f); return x ? x.wk : Infinity; };
/** "median (lower–upper quartile)" of first weeks; a dash when over half never got there. */
function span(vals) { const s = x => (x === Infinity ? '–' : x), n = vals.filter(x => x < Infinity).length;
  return `**${s(q(vals, .5))}** (${s(q(vals, .25))} až ${s(q(vals, .75))})` + (n < vals.length ? ` · ${n}/${vals.length}` : ''); }
const won = id => h => h.trip === id + ' win', done = h => h.houses >= 9 && Object.entries(h.ups).every(([k, v]) => v >= (k === 'smith' || k === 'guild' ? 5 : 3));
const atLeast = (n, l) => h => h.levels.filter(x => x >= l).length >= n;

function paceTable(groups) {
  const rows = [...BOSSES.map(([id, n, goal]) => [n + ' poražen', goal, won(id)]), ['Důl objeven', '', h => h.mine], ['Vrchol objeven', '', h => h.summit],
    ['První hrdina Level 4', '', atLeast(1, 4)], ['První hrdina Level 6', '45–50', atLeast(1, 6)], ['Čtyři hrdinové Level 5', '', atLeast(4, 5)],
    ['Výbava 4 (průměr party)', '', h => h.kit >= 4], ['Výbava 7 (strop)', 'kolem Vrcholu', h => h.kit >= 6.95], ['8 trinketů (plná parta)', '', h => h.trinkets >= 8],
    ['Všech 9 domů', '', h => h.houses >= 9], ['Vesnice úplně hotová', 'poslední čtvrtina', done]];
  return md(['Týden, kdy nastane', 'Cíl', ...groups.map(g => g.n)], rows.map(([n, goal, f]) => [n, goal, ...groups.map(g => span(g.C.map(c => week1(c, f))))]));
}
/** Totals up to the week Krakonoš falls (or the end). */
function totalsTable(groups) {
  const cut = c => c.filter(h => h.wk <= week1(c, won('krakonos'))), per = (g, f) => g.C.map(f);
  const rows = [['Mrtví hrdinové do Krakonoše (cíl 4–8)', c => cut(c).reduce((a, h) => a + h.dead, 0)], ['Vyhlazené party za celou dobu', c => c.filter(h => / wipe$/.test(h.trip)).length],
    ['Zlato v pokladně, když padne Krakonoš', c => cut(c).at(-1).gold], ['Zlato v pokladně na konci', c => c.at(-1).gold]];
  return md(['Medián na kampaň', ...groups.map(g => g.n)], rows.map(([n, f]) => [n, ...groups.map(g => g0(q(per(g, f), .5)))]));
}
function moneyTable(g, weeks) {
  const bands = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, weeks]].filter(([a, b]) => a <= Math.min(b, weeks));
  return md(['Týdny', 'Příjem týdně', 'Útrata týdně', 'Mrtvých na 100 výprav', 'Výprav na Cestu', 'Trinketů na konci'], bands.map(([a, b]) => {
    const r = g.C.flat().filter(h => h.wk >= a && h.wk <= b), end = g.C.map(c => c.filter(h => h.wk <= b).at(-1).trinkets);
    return [`${a}–${b}`, g0(mean(r.map(h => h.inc))) + ' g', g0(mean(r.map(h => h.out))) + ' g', g0(100 * mean(r.map(h => h.dead))),
      g0(100 * mean(r.map(h => +h.trip.startsWith('road')))) + ' %', q(end, .5)]; }));
}
function questTable(groups, missions) {
  const all = groups.flatMap(g => g.C.flat()), rows = missions.map(m => { const t = all.filter(h => new RegExp(`^${m.id} (win|retreat|wipe)$`).test(h.trip)); if (t.length < 10) return null;
    const w = t.filter(h => h.trip.endsWith('win')).length;
    return [`${m.n} (\`${m.id}\`, ${m.rooms} míst.)`, t.length, g0(100 * w / t.length) + ' %', t.filter(h => h.trip.endsWith('wipe')).length, mean(t.map(h => h.dead)).toFixed(2), q(t.map(h => h.wk), .5)]; });
  return md(['Quest', 'Pokusů', 'Úspěch', 'Vyhlazení', 'Mrtvých na pokus', 'Týden (medián)'], rows.filter(Boolean));
}
async function fightTable(set) {
  const parties = ['L3g3s3', 'L4g4s4', 'L5g6s6', 'L6g7s7'], base = { seed: 1, bot: 'smart', set, classes: DEFAULT_CLASSES, n: 80, threat: 2, best: [0], can: parseCan('player'), parties: parties.map(parseParty) };
  const r = await runFights({ ...base, camps: [5, 10, 15, 20, 25], missions: ['boss', 'perkmistr', 'krakonos'] }), by = {};
  for (const x of r.rows) (by[x[1].replace(/ best \d+/, '')] ||= {})[x[0]] = `${Math.round(100 * parseInt(x[3], 10) / 80)} % / −${x[4]}`;
  const name = k => (k.startsWith('camp') ? 'Cesta za campem ' + k.split(' ')[1] : BOSSES.find(b => b[0] === k)[1]);
  return md(['Souboj (výhry / ztráta životů)', ...parties], Object.entries(by).map(([k, v]) => [name(k), ...parties.map(p => v[p])]));
}

const START = '<!-- sim:report:start -->', END = '<!-- sim:report:end -->';
export async function writeReport({ seeds, weeks, seed, set, out }) {
  const file = out || join(ROOT, 'docs', 'BALANCE-DATA.md'), jobs = [];
  PLAYERS.forEach((p, i) => { for (let s = 0; s < Math.max(2, Math.round(seeds * p.share)); s++) jobs.push({ p: i, seed: seed + s }); });
  const res = await pool(jobs, { weeks, set }), groups = PLAYERS.map((p, i) => ({ ...p, C: res.filter((_, k) => jobs[k].p === i) }));
  const { makeWorld } = await import('./engine.mjs'), missions = makeWorld({}).ctx.MISSIONS.filter(m => m.mode !== 'exterior');
  let rev = '?'; try { rev = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim() + (execSync('git status --porcelain js', { cwd: ROOT }).toString().trim() ? ' + neuložené změny' : ''); } catch { /* no git */ }
  const sets = Object.keys(set).length ? ` · změněno: \`${JSON.stringify(set)}\`` : '';
  const text = [START, `Změřeno ${new Date().toISOString().slice(0, 10)}, verze \`${rev}\`${sets}: \`npm run sim -- report --seeds=${seeds} --weeks=${weeks}\`, ${jobs.length} kampaní.`, '',
    '### Kdo hraje', md(['Hráč', 'Kampaní', 'Jak hraje', 'Příznaky `campaign`'], groups.map(g => [g.n, g.C.length, g.d, '`' + g.flags + '`'])), '',
    '### Tempo kampaně', 'Týden: **medián** (čtvrtiny). `n/N` = kolik kampaní to do konce stihlo, pokud ne všechny; pomlčka = polovina nestihla.', '', paceTable(groups), '',
    '### Ztráty a pokladna', totalsTable(groups), '', `### Zlato po týdnech (${groups[0].n})`, moneyTable(groups[0], weeks), '',
    '### Questy (Hráč a Přizpůsobivý dohromady)', questTable(groups.slice(0, 2), missions), '',
    '### Jeden souboj čerstvé party', 'Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.', '', await fightTable(set), END].join('\n');
  let old = ''; try { old = readFileSync(file, 'utf8'); } catch { /* a new file */ }
  const a = old.indexOf(START), b = old.indexOf(END);
  writeFileSync(file, a >= 0 && b > a ? old.slice(0, a) + text + old.slice(b + END.length) : (old ? old + '\n' : '') + text + '\n');
  console.log(`${jobs.length} campaigns -> ${file}`);
}
