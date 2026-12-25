/* The copy of the game that goes on the web: node tools/site.mjs <version>, written to .tmp/site (emptied first)
   Run by .github/workflows/deploy.yml; the repository itself is never changed. Guide: docs/DEPLOY.md
   1. Copies every file git tracks, except dotfiles (.github, .claude ..).
   2. Writes <version> into <meta name="game-version"> of index.html (the game reads it with gameVersion(), js/ui.js).
   3. Gives each script and style sheet of index.html the print of its content (js/core.js?v=1a2b3c4d5e), so a browser never runs
      an old file under a new page, and downloads again only what changed. */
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
  .split('\0').filter(f => f && !/(^|\/)\./.test(f));
rmSync(out, { recursive: true, force: true });
for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(ROOT, f), join(out, f)); }

const page = join(out, 'index.html');
let html = readFileSync(page, 'utf8'), metas = 0, prints = 0;
html = html.replace(/(<meta name="game-version" content=")[^"]*"/g, (m, a) => { metas++; return `${a}${version}"`; });
if (metas !== 1) fail(`index.html has ${metas} <meta name="game-version">, expected 1`);
const print = f => createHash('sha256').update(readFileSync(join(out, f))).digest('hex').slice(0, 10);
html = html.replace(/^(<script src="|<link rel="stylesheet" href=")((?:js|css|assets)\/[^"?]+)"/gm, (m, a, f) => { prints++; return `${a}${f}?v=${print(f)}"`; });
const bare = html.match(/^<(?:script src|link rel="stylesheet" href)="[^"?]+"/m);
if (!prints || bare) fail('no print on ' + (bare ? bare[0] : 'any file'));
writeFileSync(page, html);
console.log(`site: version ${version}, ${files.length} files, ${prints} prints -> ${OUT}`);
