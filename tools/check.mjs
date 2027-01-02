#!/usr/bin/env node
/* Dev-only checks for what `tsc` cannot see: strings, markup and wiring.
   Zero dependencies. Run:  node tools/check.mjs   (or: npm run check, which also runs tsc)
   Exit code 1 on any ERROR; WARN lines are advisory (size budgets). */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);

const jsFiles = readdirSync(join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort();
const src = Object.fromEntries(jsFiles.map(f => [f, read('js/' + f)]));
const html = read('index.html');
const css = existsSync(join(ROOT, 'css')) ? readdirSync(join(ROOT, 'css')).filter(f => f.endsWith('.css')).map(f => [f, read('css/' + f)]) : [];
const lineOf = (s, i) => s.slice(0, i).split('\n').length;
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a);

/* 0. The heads of the traced figures (generated). */
try { execFileSync(process.execPath, [join(ROOT, 'tools/figheads.mjs'), '--check'], { stdio: 'pipe' }); }
catch { execFileSync(process.execPath, [join(ROOT, 'tools/figheads.mjs')], { stdio: 'pipe' }); console.log('NOTE  assets/fig/heads.js was stale: written anew'); }
for (const f of readdirSync(join(ROOT, 'assets/fig'))) if (f !== 'heads.js' && !html.includes(`<script src="assets/fig/${f}" type="figure">`))
  err(`assets/fig/${f} has no <script type="figure"> in index.html`);

/* 1. Script wiring: every js/*.js is loaded by index.html, in the order listed, and nothing missing. */
const loaded = [...html.matchAll(/<script src="js\/([\w.-]+)"/g)].map(m => m[1]);
for (const f of new Set(loaded.filter((x, i) => loaded.indexOf(x) !== i))) err(`index.html loads js/${f} more than once`);
for (const f of jsFiles) if (!loaded.includes(f)) err(`js/${f} is not loaded by index.html`);
for (const f of loaded) if (!jsFiles.includes(f)) err(`index.html loads js/${f} which does not exist`);
if (loaded.at(-1) !== 'init.js') err('init.js must be the last script (it boots the game)');

/* Walking pace: the party moves at one ground speed, so a hero with a shorter step than the others moves his legs faster.
   Every rig's step (share of his height, as pkHeroRig works it out) must stay near the party's median. */
{ const rig = read('js/scene-paint-rig.js'), num = (s, k, d) => +(new RegExp(`\\b${k}:(-?[\\d.]+)`).exec(s)?.[1] ?? d);
  const stride = num(rig, 'stride', NaN), cap = +(/PK_PACE=([\d.]+)/.exec(rig)?.[1] ?? NaN);
  const steps = [...read('js/scene-paint-heroes.js').matchAll(/pkHero\('(\w+)'[\s\S]*?\bR:\{([\s\S]*?)\},\s*parts:/g)].map(([, cls, R]) =>
    [cls, Math.min(stride * (num(R, 'thigh', NaN) + num(R, 'shin', NaN)) * num(R, 'reach', 1) / num(R, 'gy', NaN), cap)]);
  const mid = steps.map(s => s[1]).sort((a, b) => a - b)[steps.length >> 1];
  if (!steps.length || steps.some(s => !(s[1] > 0))) err('walking pace: cannot read the hero rigs in js/scene-paint-heroes.js');
  for (const [cls, v] of steps) if (v < mid * .9 || v > mid * 1.2)
    err(`js/scene-paint-heroes.js: ${cls} steps ${v.toFixed(3)} of his height, the party ${mid.toFixed(3)}: his legs will move at another speed (reach)`); }

/* 2. Top-level names defined twice across files (one shared global scope: the later silently wins). */
const defs = new Map();
for (const f of loaded) {
  const body = stripComments(src[f] || '');
  for (const m of body.matchAll(/^(?:async\s+)?function\s+(\w+)|^(?:let|const|var)\s+(\w+)/gm)) {
    const n = m[1] || m[2];
    if (defs.has(n) && defs.get(n) !== f) err(`'${n}' is defined in both js/${defs.get(n)} and js/${f}`);
    else defs.set(n, f);
  }
}

/* 3. Actions: every literal data-act="x" must be a key of ACTIONS (core.js) or registered via registerFns() in the file that defines it. */
const core = src['core.js'] || '';
const actKeys = new Set([...(core.match(/const ACTIONS=\{([\s\S]*?)\n\};?\s*\n?\/\*/)?.[1] || core.match(/const ACTIONS=\{([\s\S]*?)\}\);?/)?.[1] || '').matchAll(/^\s*(\w+):/gm)].map(m => m[1]));
const fnSet = new Set();
for (const [f, text] of Object.entries(src)) for (const m of stripComments(text).matchAll(/registerFns\(\{([^}]*)\}\)/g)) {
  for (const n of m[1].split(',').map(x => x.trim()).filter(Boolean)) {
    if (fnSet.has(n)) err(`js/${f}: '${n}' is registered twice`);
    fnSet.add(n);
    if (!new RegExp(`^(?:async\\s+)?function\\s+${n}\\b`, 'm').test(text)) err(`js/${f}: registerFns lists '${n}' but this file does not define it`);
  }
}
if (!actKeys.size || !fnSet.size) warn('could not parse ACTIONS (core.js) or registerFns blocks (check.mjs needs updating)');
const allAct = new Set([...actKeys, ...fnSet]);
for (const [f, text] of [...Object.entries(src).map(([k, v]) => ['js/' + k, stripComments(v)]), ['index.html', html]]) {
  for (const m of text.matchAll(/data-act=\\?["']([A-Za-z_]\w*)\\?["']|(?:\b(?:uiBtn|pouchBtn)\(|[[,(&?:]\s*)\{[^{}]*?\bact:\s*["']([A-Za-z_]\w*)["']/g)) {
    m[1] = m[1] || m[2];
    if (!allAct.has(m[1])) err(`${f}:${lineOf(text, m.index)}  data-act="${m[1]}" is not in ACTIONS and not registered by registerFns (dead button)`);
  }
}

/* 3b. The loading screen runs before every script but the lantern's: what it draws with must be there. */
for (const [, n] of html.matchAll(/[^.\w](lantern\w+)\(/g))
  if (!new RegExp(`function ${n}\\(`).test(src['scene-lantern-art.js'])) err(`index.html (loading screen) calls ${n}(), which js/scene-lantern-art.js does not define`);
/* 4. Element ids looked up by $('#x') / getElementById must exist in index.html or in a JS template. */
const ids = new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]));
for (const text of Object.values(src)) for (const m of text.matchAll(/\bid=\\?["']([\w-]+)\\?["']/g)) ids.add(m[1]);
for (const text of Object.values(src)) for (const m of text.matchAll(/\buiBtn\(\{[^}]*?\bid:\s*'([\w-]+)'/g)) ids.add(m[1]); /* ids given to the button component */
for (const text of Object.values(src)) for (const m of text.matchAll(/\bid=["']?\$\{/g)) { /* dynamic ids: ignore */ }
for (const [f, text] of Object.entries(src)) {
  for (const m of text.matchAll(/(?:\$|querySelector)\(\s*['"`]#([\w-]+)['"`]\s*\)|getElementById\(\s*['"]([\w-]+)['"]\s*\)/g)) {
    const id = m[1] || m[2];
    if (!ids.has(id)) err(`js/${f}:${lineOf(text, m.index)}  looks up #${id}, which is not in index.html or any template`);
  }
}

/* 5. CSS: every css/*.css is linked by index.html; balanced braces per file. */
{ const linked = [...html.matchAll(/<link[^>]+href="css\/([\w.-]+)"/g)].map(m => m[1]);
  for (const [f] of css) if (!linked.includes(f)) err(`css/${f} is not linked by index.html`);
  for (const f of linked) if (!css.some(([n]) => n === f)) err(`index.html links css/${f} which does not exist`); }
for (const [f, text] of css) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const o = (t.match(/\{/g) || []).length, c = (t.match(/\}/g) || []).length;
  if (o !== c) err(`css/${f}: unbalanced braces (${o} open, ${c} close)`);
}

/* 5. One design system (docs/DESIGN-SYSTEM.md): buttons come from the builders in js/ui-widgets.js and are painted only in css/base.css.
   Pieces of the map and the scene (houses, camps, plots, room discs, skill cards) are not buttons in that sense. */
const PIECE = /class="(?:room-btn|vh|vvisit|vgate|vcamp|vloc|vws|vplot|btn-flat vplan|btn-flat skill-card)[ $"]/;
for (const [f, text] of Object.entries(src)) stripComments(text).split('\n').forEach((l, i) => {
  if (f !== 'ui-widgets.js') for (const m of l.matchAll(/<button\b[^>]{0,60}/g)) if (!PIECE.test(m[0]))
    err(`js/${f}:${i + 1}  hand-made <button>: use uiBtn / uiFoot / uiPick / uiX / pouchBtn (js/ui-widgets.js)`); });
const PAINT = /(?:^|;)\s*(?:background|border(?!-(?:left|top)-color)|box-shadow|font-family)[\w-]*\s*:/, PIECE_SEL = /\.(?:vh|vgate|vcamp|vloc|vws|vplot|vg-hi|room-btn|skill-card|arm)\b/;
for (const [f, text] of css) if (f !== 'base.css') {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));
  for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/(?:^|[\s>+,(])(?:button\b|[\w-]*\.btn\b|\.btn-[\w-]+)[^\s,]*\s*(?:,|$)/.test(m[1].trim()) && !PIECE_SEL.test(m[1]) && PAINT.test(m[2]))
    err(`css/${f}:${lineOf(t, m.index + m[1].length)}  repaints a button (${m[1].trim().slice(0, 50)}): its look lives in css/base.css, add a uiBtn prop instead`);
}

/* 5. A phone keeps :hover on the last thing touched (a tapped button stays lit): hover looks are only for a real mouse. */
for (const [f, text] of css) {
  const blank = c => c.replace(/[^\n]/g, ' ');
  const t = text.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/@media \(hover:hover\) and \(pointer:fine\)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, blank);
  for (const m of t.matchAll(/:hover/g)) err(`css/${f}:${lineOf(t, m.index)}  :hover outside @media (hover:hover) and (pointer:fine){..}: it would stay lit after a tap`);
}

/* 5. What moves without end may cost a phone nothing (docs/PERFORMANCE.md): an infinite animation changes only transform and opacity
   (the GPU moves the finished picture; anything else repaints the page in every frame), and its box has no filter or blend mode
   (one more render pass per frame). Annotate a deliberate exception with a check-ok comment on the rule's first line. */
{ const moves = {}, all = css.map(([, t]) => t.replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  for (const m of all.matchAll(/@keyframes ([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g))
    moves[m[1]] = [...m[2].matchAll(/\{([^{}]*)\}/g)].flatMap(b => b[1].split(';').map(d => d.split(':')[0].trim()).filter(Boolean));
  for (const [f, text] of css) {
    const t = text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' ')), raw = text.split('\n');
    for (const m of t.matchAll(/([^{}]+)\{([^{}]*animation:[^{}]*\binfinite\b[^{}]*)\}/g)) {
      const n = lineOf(t, m.index + m[1].length), sel = m[1].trim().slice(-60); if (/check-ok/.test(raw[n - 1])) continue;
      const bad = Object.keys(moves).filter(k => new RegExp(`[\\s,:]${k}\\s`).test(m[2])).flatMap(k => moves[k]).filter(p => !/^(transform|opacity|translate|scale|rotate|animation-timing-function)$/.test(p));
      if (bad.length) err(`css/${f}:${n}  endless animation of ${[...new Set(bad)].join(', ')} (${sel}): repaints every frame, animate transform or opacity`);
      if (/(?:^|;|\s)(?:filter|backdrop-filter|mix-blend-mode)\s*:(?!\s*(?:none|normal))/.test(m[2])) err(`css/${f}:${n}  filter or blend mode on an endless animation (${sel}): a render pass every frame`); } } }

/* 5a. Texts: every Tx() is a literal the tool can collect, and the language packs fit (tools/texts.mjs). */
try { execFileSync(process.execPath, [join(ROOT, 'tools/texts.mjs'), '--check'], { encoding: 'utf8', stdio: 'pipe' }); }
catch (e) { for (const l of String(e.stdout || e.message).split('\n').filter(Boolean)) err(l.replace(/^ERROR /, '')); }

/* 5c. The score: every bar full, every player seated, every section there (js/audio-score.js). */
try { const c = vm.createContext({}); vm.runInContext(src['audio-score.js'] + ';this.T=THEMES;this.read=scoreBars', c);
  for (const [n, t] of Object.entries(c.T)) for (const s of new Set([...t.form, ...Object.keys(t.S)])) { let len = 0;
    if (!t.S[s]) { err(`js/audio-score.js ${n}: no section ${s}`); continue; }
    for (const [p, text] of Object.entries(t.S[s])) { if (!t.P[p]) err(`js/audio-score.js ${n}.${s}: no player ${p}`);
      try { const b = c.read(text, t.bar).length; if (len && b !== len) err(`js/audio-score.js ${n}.${s}.${p}: ${b} bars, the others ${len}`); len ||= b; }
      catch (e) { err(`js/audio-score.js ${n}.${s}.${p}: ${e.message}`); } } } }
catch (e) { err('js/audio-score.js: ' + e.message); }

/* 5d. Every SFX.x the game calls exists, and every place names sounds, players and themes that do. */
const sfxSrc = src['audio-sfx.js'] + src['audio-scene.js'], sndKeys = new Set([...src['audio-sfx.js'].matchAll(/^ (\w+):\{n:\d/gm)].map(m => m[1]));
const sfxKeys = new Set([...sndKeys, ...[...sfxSrc.matchAll(/(\w+):\([^()]*(?:\([^()]*\))?[^()]*\)=>(?:sfxPlay|\{)|(fight|win|foe|shoot|leave):/g)].map(m => m[1] || m[2])]);
if (sndKeys.size < 40) warn('could not parse SND (check.mjs needs updating)');
for (const [f, text] of Object.entries(src)) { const code = stripComments(text);
  for (const m of code.matchAll(/\bSFX\.(\w+)\(/g)) if (!sfxKeys.has(m[1])) err(`js/${f}:${lineOf(code, m.index)}  no sound SFX.${m[1]} (js/audio-sfx.js)`);
  for (const m of code.matchAll(/sfxPlay\('(\w+)'/g)) if (!sndKeys.has(m[1])) err(`js/${f}:${lineOf(code, m.index)}  no sound '${m[1]}' in SND (js/audio-sfx.js)`); }
for (const m of src['audio-scene.js'].matchAll(/\['(\w+)',[\d.]+,[\d.]+\]/g)) if (!sndKeys.has(m[1])) err(`js/audio-scene.js: no sound '${m[1]}' for a place`);

/* 5b. House rules that used to live in prose (CLAUDE.md): cheaper to enforce here than to re-read.
   Annotate a deliberate exception with `// check-ok` on the same line. */
const codeLines = (text) => stripComments(text).split('\n').map((l, i) => [i + 1, l, text.split('\n')[i]]);
const cosmetic = f => /^(scene-.*|ui.*|audio[\w-]*|village-deco|village-art|village-craft|village-items|village-streets|village-fire|village-wall|village-week-art|village-trees|village-growth|village-construct|village-scaffold)\.js$/.test(f);
const gameFlow = f => /^(combat|expedition).*\.js$/.test(f);
const stepped = [...new Set(Object.values(src).flatMap(t => [...t.matchAll(/function\*\s*(\w+)/g)].map(m => m[1])))];
const idleCall = stepped.length ? new RegExp(`(?:^|[;{})]|\\belse)\\s*(${stepped.join('|')})\\(`) : /$^/;
for (const [f, text] of Object.entries(src)) {
  for (const [n, l, raw] of codeLines(text)) {
    if (/check-ok/.test(raw)) continue;
    if (cosmetic(f) && /(?<![\w.$])(?:R|RI|pick)\(|Math\.random\(/.test(l)) err(`js/${f}:${n}  cosmetic code must use FR/FRI/fxRandom, not the seeded game RNG`);
    if (gameFlow(f) && /\bsetTimeout\(/.test(l)) err(`js/${f}:${n}  raw setTimeout in game flow: use gsleep/tween (or mark // check-ok)`);
    const idle = idleCall.exec(l); if (idle) err(`js/${f}:${n}  ${idle[1]}() is a generator: called like this it does nothing, use yield* or runSteps()`);
  }
}
for (const [f, text] of css) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  for (const m of t.matchAll(/font-size:\s*(?!calc|var|clamp|inherit|min|max)[^;}]*\d(?:px|rem)\b/g))
    err(`css/${f}:${lineOf(t, m.index)}  font-size must be calc(Npx*var(--ts,1)) or a token: ${m[0].trim()}`);
}
/* One shade per kind of text: a colour of letters that is all but one of the tokens (:root in css/base.css) must be that token. */
{ const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), base = (css.find(([f]) => f === 'base.css') || ['', ''])[1];
  const tokens = [...base.matchAll(/(--(?:gold2?|parch|amber|light|soft|dim|good|warn|hard|bad|crest|bust)):(#[0-9a-f]{6})/g)].map(m => [m[1], rgb(m[2])]);
  if (tokens.length !== 13) err(`css/base.css  ${tokens.length} of the 13 text colours found in :root`);
  for (const [f, text] of css) {
    const t = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
    for (const m of t.matchAll(/(?<![-\w])color:\s*(#[0-9a-fA-F]{6})\b/g)) {
      const c = rgb(m[1]), near = tokens.find(([, v]) => Math.hypot(...v.map((x, i) => x - c[i])) <= 20);
      if (near) err(`css/${f}:${lineOf(t, m.index)}  ${m[1]} is all but var(${near[0]}): use the token, so the same kind of text has the same colour`); } } }
try { execFileSync(process.execPath, [join(ROOT, 'tools/codemap.mjs'), '--check'], { encoding: 'utf8', stdio: 'pipe' }); }
catch { /* generated files: only AI edits this repo, so refresh instead of failing */
  execFileSync(process.execPath, [join(ROOT, 'tools/codemap.mjs')], { stdio: 'pipe' }); console.log('NOTE  code map was stale: regenerated docs/CODEMAP.md + docs/codemap/'); }

/* 5a. Settings and values named in the rule docs are the game's; tables that copy game data are generated (tools/docnums.mjs). */
{ const nums = (...a) => { try { execFileSync(process.execPath, [join(ROOT, 'tools/docnums.mjs'), ...a], { encoding: 'utf8', stdio: 'pipe' }); return 0; }
    catch (e) { if (e.status !== 2) (e.stdout || String(e.stderr).slice(0, 400)).trim().split('\n').forEach(err); return e.status; } };
  if (nums('--check') === 2) { nums(); console.log('NOTE  tables in the docs were stale: written anew from the game data'); } }

/* 5b. docs/RULES.md explains every rule, and was read again after the code of a rule changed (tools/rules.mjs). In the deploy a changed rule is only told of:
   a player's fix does not wait for its chapter. */
{ let out = ''; try { out = execFileSync(process.execPath, [join(ROOT, 'tools/rules.mjs'), '--check'], { encoding: 'utf8', stdio: 'pipe' }); }
  catch (e) { err(e.stdout || String(e.stderr).slice(0, 400)); }
  if (out.trim()) console.log(out.trim()); }

/* 5c. docs/FEATURES.md lists everything the game has: every js/ file and every named thing must be in it, so whoever comes next knows it exists. */
{ const md = read('docs/FEATURES.md'), marks = [...md.matchAll(/`([a-z][\w-]*\*?)`/g)].map(m => m[1]);
  /* `audio*` covers a family; the big families are too wide to say anything about a new file, so these need its own name */
  const wide = /^(?:village|scene|expedition|combat|hub|ui|data|embark|dev)-?\*$/;
  const known = stem => marks.some(m => m === stem || (m.endsWith('*') && !wide.test(m) && stem.startsWith(m.slice(0, -1))));
  for (const f of jsFiles) if (!known(f.replace(/\.js$/, ''))) err(`docs/FEATURES.md  does not say what js/${f} is part of: add the feature (or the file to its line)`);
  const from = (file, a, b) => { const s = src[file] || '', i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i)); };
  const lists = { house: from('village-state.js', 'const VBUILD=', '}];'), worksite: from('hub-works.js', 'const WORKSITES=', '\n}'),
    visitor: src['village-visit.js'] + src['village-visit-cause.js'], person: src['expedition-people.js'],
    place: from('data-missions.js', 'const LOCATIONS=', '}];') + src['data-prisons.js'] + src['data-summit.js'] };
  for (const [kind, text] of Object.entries(lists)) {
    const names = [...text.matchAll(/^(?: |LOCATIONS\.push\()(?:\{id:'\w+',(?:img:'[\w-]+',)?(?=n:.*(?:tab|tune):)|\w+:\{)n:(?:Tx\()?'([^']+)'/gm)].map(m => m[1]);
    if (!names.length) err(`tools/check.mjs  found no ${kind} names for docs/FEATURES.md: its table moved`);
    for (const n of names) if (!md.includes(n)) err(`docs/FEATURES.md  lacks the ${kind} "${n}"`); }
  const keys = new Set(Object.values(src).flatMap(s => [...stripComments(s).matchAll(/settings\(\)\.(\w+)|act:'setSetting',a1:'(\w+)'/g)].map(m => m[1] || m[2])));
  for (const k of keys) if (k !== 'muted' && !marks.includes(k)) err(`docs/FEATURES.md  lacks the setting \`${k}\``); }

/* 5d. Errand footprints: every outdoor / room object kind that can be drawn must have a left-edge entry in FOOT_EXT /
   FOOT_ROOM (scene-errand.js), or the errand hero would not know where to stand beside it. */
{
  const foot = name => new Set([...(((src['scene-errand.js'] || '').match(new RegExp('const ' + name + '=\\{([^}]*)\\}')) || [])[1] || '').matchAll(/(\w+):-?\d+/g)].map(m => m[1]));
  const fnBody = (file, name) => { const t = stripComments(src[file] || ''), i = t.indexOf('function ' + name); return i < 0 ? '' : t.slice(i, t.indexOf('\n}', i) + 2); };
  const ext = new Set([...fnBody('scene-exterior-props.js', 'drawExteriorPropByKind').matchAll(/kind==='(\w+)'/g)].map(m => m[1]).filter(k => k !== 'milestone'));
  ext.add('chest');
  const room = new Set([...fnBody('scene-props.js', 'roomPropKind').matchAll(/[?:]'(\w+)'/g)].map(m => m[1]).filter(k => k !== 'boss'));
  const fe = foot('FOOT_EXT'), fr = foot('FOOT_ROOM');
  if (!fe.size || !fr.size || ext.size < 5 || room.size < 5) warn('could not parse object kinds / FOOT tables (check.mjs needs updating)');
  ext.delete('person'); // one speaks to people from where the party stands: no errand
  for (const k of ext) if (!fe.has(k)) err('FOOT_EXT (js/scene-errand.js) has no entry for outdoor object kind ' + k);
  for (const k of room) if (!fr.has(k)) err('FOOT_ROOM (js/scene-errand.js) has no entry for room object kind ' + k);
}

/* 5c. Referenced assets exist on disk, and no text file has CRLF line endings. */
{
  const assetSet = new Set(existsSync(join(ROOT, 'assets')) ? readdirSync(join(ROOT, 'assets')) : []);
  const checkAsset = (where, file) => { if (!assetSet.has(file)) err(`${where}  references missing assets/${file}`); };
  for (const [f, text] of [...Object.entries(src).map(([k, v]) => ['js/' + k, stripComments(v)]), ...css.map(([k, v]) => ['css/' + k, v]), ['index.html', html]]) {
    for (const m of text.matchAll(/assets\/([\w.-]+\.(?:webp|png|jpg|svg))/g)) checkAsset(`${f}:${lineOf(text, m.index)}`, m[1]);
  }
  // names built from a key (shadeImg('arm') -> shade-arm.webp): a search for the file's name never finds them
  for (const [f, text] of Object.entries(src)) for (const m of stripComments(text).matchAll(/\bshadeImg\('([\w-]+)'\)/g))
    checkAsset(`js/${f}`, `shade-${m[1]}.webp`);
  for (const m of (src['scene-omens.js'] || '').match(/const SHADES=\{([^}]*)\}/)?.[1].matchAll(/'?([\w-]+)'?:/g) || [])
    checkAsset('js/scene-omens.js SHADES', `shade-${m[1]}.webp`);
  for (const [f, text] of css) for (const m of text.matchAll(/url\(\.\.\/(assets\/[\w./-]+)\)/g)) // bundled fonts
    if (!existsSync(join(ROOT, m[1]))) err(`css/${f}:${lineOf(text, m.index)}  references missing ${m[1]}`);
  const vs = stripComments(src['village-state.js'] || '');
  for (const m of vs.matchAll(/\bimg:\s*['"]([\w-]+)['"]/g)) checkAsset(`js/village-state.js:${lineOf(vs, m.index)}`, m[1] + '.webp');
  for (const m of vs.matchAll(/VLOC_ART\s*=\s*\{([^}]*)\}/g))
    for (const v of m[1].matchAll(/:\s*['"]([\w-]+)['"]/g)) checkAsset('js/village-state.js:VLOC_ART', v[1] + '.webp');
  if (src['village-art.js']?.includes('v-gate')) { checkAsset('js/village-art.js', 'v-gate.webp'); checkAsset('js/village-art.js', 'v-gate-port.webp'); }
  const lfFiles = [...jsFiles.map(f => 'js/' + f), ...css.map(([f]) => 'css/' + f),
    ...readdirSync(join(ROOT, 'dev')).filter(f => /\.(js|ts)$/.test(f)).map(f => 'dev/' + f),
    ...readdirSync(join(ROOT, 'tools')).filter(f => /\.(mjs|py|json)$/.test(f)).map(f => 'tools/' + f),
    ...readdirSync(join(ROOT, 'docs')).filter(f => f.endsWith('.md')).map(f => 'docs/' + f),
    'index.html', 'CLAUDE.md', 'package.json'];
  for (const p of lfFiles) if (read(p).includes('\r')) err(`${p}: contains CRLF line endings (must be LF)`);
}

/* 5d. VWIN (lit-window glows, js/village-art.js) was measured on the house art: error when a picture changed shape or has no entry. */
{
  const webpSize = file => {
    const b = readFileSync(join(ROOT, 'assets', file)), t = b.toString('latin1', 12, 16);
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (t === 'VP8L') return [1 + (b[21] | (b[22] & 0x3f) << 8), 1 + ((b[22] >> 6) | b[23] << 2 | (b[24] & 0xf) << 10)];
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    return null;
  };
  const art = stripComments(src['village-art.js'] || ''), vs2 = stripComments(src['village-state.js'] || '');
  const win = Object.fromEntries([...((art.match(/const VWIN=\{([\s\S]*?)\n\};/) || [])[1] || '').matchAll(/'?([\w-]+)'?:\{ar:([\d.]+)/g)].map(m => [m[1], +m[2]]));
  const pics = [...vs2.matchAll(/\{id:'(\w+)',img:'([\w-]+)'/g)].map(m => [m[1], m[2]]);
  for (const m of vs2.matchAll(/VLOC_ART\s*=\s*\{([^}]*)\}/g)) for (const v of m[1].matchAll(/(\w+):\s*'([\w-]+)'/g)) pics.push([v[1], v[2]]);
  for (const m of vs2.matchAll(/VLEVEL_ART\s*=\s*\{([^}]*)\}/g)) for (const v of m[1].matchAll(/(\w+):\s*\[([\d,\s]*)\]/g))
    for (const n of v[2].split(',').map(s => s.trim()).filter(Boolean)) {
      if (!existsSync(join(ROOT, 'assets', `v-${v[1]}-${n}.webp`))) err(`VLEVEL_ART lists ${v[1]} level ${n} but assets/v-${v[1]}-${n}.webp does not exist`);
      pics.push([`${v[1]}-${n}`, `v-${v[1]}-${n}`]);
    }
  for (const m of stripComments(src['hub-works.js'] || '').matchAll(/img:'v-([\w-]+)'/g)) pics.push([m[1], 'v-' + m[1]]); // worksites, keyed by picture
  // every house also stands with its lights out (villageLit)
  for (const [, n] of pics) if (new RegExp(`^(${[...vs2.matchAll(/\{id:'(\w+)',img:'v-/g)].map(m => m[1]).join('|')})(-\\d)?$`).test(n.slice(2))
    && !existsSync(join(ROOT, 'assets', n + '-dark.webp'))) err(`assets/${n}-dark.webp is missing: python tools/lightsout.py ${n.slice(2)}`);
  if (!Object.keys(win).length || !pics.length) warn('could not parse VWIN / house pictures (check.mjs needs updating)');
  else for (const [id, img] of pics) {
    const file = img + '.webp', dim = existsSync(join(ROOT, 'assets', file)) ? webpSize(file) : null;
    if (!(id in win)) err(`js/village-art.js VWIN has no entry for '${id}' (assets/${file}): add its lit windows, or an empty one {ar:..,w:''}`);
    else if (dim && Math.abs(dim[0] / dim[1] / win[id] - 1) > .01)
      err(`js/village-art.js VWIN['${id}'] is stale: assets/${file} is now ${dim[0]}x${dim[1]} (aspect ${(dim[0] / dim[1]).toFixed(3)}), entry says ${win[id]}`);
  }
}

/* 6. Size budgets (advisory): keep files and functions small enough to read cheaply. */
const FILE_MAX = 350, FN_MAX = 60, LINE_MAX = 140;
const sizes = [];
for (const [f, text] of Object.entries(src)) {
  const L = text.split('\n');
  const fns = [...text.matchAll(/^(?:async\s+)?function\s+(\w+)/gm)].map(m => ({ n: m[1], at: lineOf(text, m.index) }));
  const long = fns.map((fn, i) => ({ n: fn.n, len: ((fns[i + 1]?.at ?? L.length + 1) - fn.at) })).filter(x => x.len > FN_MAX);
  const wide = L.filter(l => l.length > LINE_MAX).length;
  sizes.push({ f, lines: L.length, long, wide });
}
const over = sizes.filter(s => s.lines > FILE_MAX || s.long.length || s.wide > 0);
const BASE_PATH = join(ROOT, 'tools/size-baseline.json');
const snapshot = Object.fromEntries(over.map(s => [s.f, { lines: s.lines, wide: s.wide, long: Object.fromEntries(s.long.map(x => [x.n, x.len])) }]));
if (process.argv.includes('--update-baseline')) { writeFileSync(BASE_PATH, JSON.stringify(snapshot, null, 1) + '\n'); console.log('size baseline written'); }
const base = existsSync(BASE_PATH) ? JSON.parse(read('tools/size-baseline.json')) : {};
/* Ratchet: legacy overruns are allowed but may only shrink; anything new or worse is an error. */
for (const [f, c] of Object.entries(snapshot)) {
  const b = base[f] || { lines: FILE_MAX, wide: 0, long: {} };
  if (c.lines > Math.max(b.lines, FILE_MAX)) err(`js/${f}: grew to ${c.lines} lines (budget ${Math.max(b.lines, FILE_MAX)})`);
  if (c.wide > b.wide) err(`js/${f}: ${c.wide} lines >${LINE_MAX}ch (was ${b.wide})`);
  for (const [n, len] of Object.entries(c.long)) if (len > (b.long[n] ?? FN_MAX)) err(`js/${f}: ${n}() is ${len} lines (budget ${b.long[n] ?? FN_MAX})`);
}
const budget = over.map(s => `js/${s.f}: ${s.lines} lines${s.lines > FILE_MAX ? ' (>' + FILE_MAX + ')' : ''}` +
  (s.long.length ? `; fns>${FN_MAX}: ` + s.long.sort((a, b) => b.len - a.len).slice(0, 3).map(x => `${x.n}(${x.len})`).join(' ') : '') +
  (s.wide ? `; ${s.wide} lines>${LINE_MAX}ch` : ''));

for (const m of warns) console.log('WARN  ' + m);
// what stands in the rooms of the estate, the mine and the prisons lies in one list (intItem, intNearArt): a name used twice would replace the other's
for (const kind of ['PIECES', 'FLOOR_PIECES']) { const whose = {};
  for (const f of jsFiles) for (const [, place, list] of src[f].matchAll(new RegExp(`const ([A-Z]+)_${kind}=\\(\\)=>\\(\\{([^}]*)\\}`, 'g')))
    for (const [, k] of list.matchAll(/(\w+):/g)) { if (whose[k]) err(`js/${f}: ${place}_${kind} has '${k}', so has ${whose[k]}_${kind}: give it its own name`); whose[k] = place; }
  if (new Set(Object.values(whose)).size < 3) err(`check: ${kind} of the estate, the mine and the prisons not found`); }

for (const m of errors) console.log('ERROR ' + m);
if (process.argv.includes('--sizes') || process.argv.includes('-v')) for (const b of budget) console.log('SIZE  ' + b);
else if (budget.length) console.log(`SIZE  ${budget.length} file(s) over budget (run with --sizes for details; advisory only)`);
console.log(errors.length ? `check: ${errors.length} error(s)` : `check: OK (${jsFiles.length} js files, ${allAct.size} actions, ${ids.size} ids)`);
process.exit(errors.length ? 1 : 0);
