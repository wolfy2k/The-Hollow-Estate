/* The copy of the game that goes on the web: node tools/site.mjs <version>, written to .tmp/site (emptied first)
   Run by .github/workflows/deploy.yml; the repository itself is never changed. Guide: docs/DEPLOY.md
   1. Copies only the tracked runtime files (index.html, manifest.webmanifest, sw.js, css/, js/, assets/).
   2. Writes <version> and the time (UTC) into <meta name="game-version"> and <meta name="game-built"> of index.html
      (the game reads them with gameVersion() and gameBuilt(), js/ui.js).
   3. Gives each script and style sheet of index.html the print of its content (js/core.js?v=1a2b3c4d5e), so a browser never runs
      an old file under a new page, and downloads again only what changed.
   4. Writes every file of the game and its print into sw.js, which keeps them on the device for playing offline. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '.tmp/site', out = join(ROOT, OUT), version = process.argv[2] || '';
const fail = m => { console.error('site: ' + m); process.exit(1); };
if (!/^\d+\.\d+$/.test(version)) fail('usage: node tools/site.mjs <major.minor>');

const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\0').filter(f => /^(js|css|assets)\/|^(index\.html|manifest\.webmanifest|sw\.js)$/.test(f));
rmSync(out, { recursive: true, force: true });
for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(ROOT, f), join(out, f)); }

const page = join(out, 'index.html');
let html = readFileSync(page, 'utf8'), prints = 0;
for (const [name, value] of [['game-version', version], ['game-built', new Date().toISOString()]]) {
  const parts = html.split(new RegExp(`(?<=<meta name="${name}" content=")[^"]*(?=")`));
  if (parts.length !== 2) fail(`index.html has ${parts.length - 1} <meta name="${name}">, expected 1`);
  html = parts.join(value);
}
const print = f => createHash('sha256').update(readFileSync(join(out, f))).digest('hex').slice(0, 10);
html = html.replace(/^(<script src="|<link rel="stylesheet" href=")((?:js|css|assets)\/[^"?]+)"/gm, (m, a, f) => { prints++; return `${a}${f}?v=${print(f)}"`; });
const bare = html.match(/^<(?:script src|link rel="stylesheet" href)="[^"?]+"/m);
if (!prints || bare) fail('no print on ' + (bare ? bare[0] : 'any file'));
writeFileSync(page, html);

/* after the page is written: its own print is in the list */
const worker = join(out, 'sw.js'), sw = readFileSync(worker, 'utf8').split('const FILES={};');
if (sw.length !== 2) fail('sw.js has no "const FILES={};" to fill');
const game = files.filter(f => f !== 'sw.js');
writeFileSync(worker, sw.join(`const FILES=${JSON.stringify(Object.fromEntries(game.map(f => [f, print(f)])))};`));
console.log(`site: version ${version}, ${files.length} files, ${prints} prints, ${game.length} kept offline -> ${OUT}`);
