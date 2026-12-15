#!/usr/bin/env node
/* Every CSS rule that mentions a selector, in cascade order, with file:start-end (and the @media it sits in).
   Usage: npm run css -- <selector> [more...]     e.g. npm run css -- .torch-line   |   npm run css -- "#loot-tray"
   Matches whole class/id/tag tokens (".tl" does not match ".tl-w"). Replaces grep + several Reads. Zero dependencies. */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const order = [...html.matchAll(/<link[^>]+href="css\/([\w.-]+)"/g)].map(m => m[1]);
const names = process.argv.slice(2);
if (!names.length) { console.log('usage: npm run css -- <selector> [selector...]'); process.exit(1); }

/* Flat list of rules {file,start,end,media,sel,text}; comments blanked (line numbers preserved). */
function rules(file) {
  const raw = readFileSync(join(ROOT, 'css', file), 'utf8');
  const t = raw.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const out = [], media = []; let i = 0, line = 1, headStart = 0, headLine = 1;
  const nonSpace = k => { while (/\s/.test(t[k])) k++; return k; };
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === '\n') line++;
    if (c === '{') {
      const head = t.slice(headStart, i).trim(), startLine = headLine + (t.slice(headStart, nonSpace(headStart)).match(/\n/g) || []).length;
      if (/^@(media|supports|container|layer)/.test(head)) { media.push(head.replace(/\s+/g, ' ')); headStart = i + 1; headLine = line; continue; }
      let depth = 1, j = i + 1, endLine = line;
      for (; j < t.length && depth; j++) { if (t[j] === '\n') endLine++; if (t[j] === '{') depth++; else if (t[j] === '}') depth--; }
      out.push({ file, start: startLine, end: endLine, media: media.join(' > '), sel: head, text: t.slice(headStart, j).trim() });
      for (let k = i; k < j; k++) if (t[k] === '\n') line++;
      i = j - 1; headStart = j; headLine = line;
    } else if (c === '}') { media.pop(); headStart = i + 1; headLine = line; }
  }
  return out;
}
const all = order.flatMap(rules);
for (const name of names) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![\\w-])${esc}(?![\\w-])`);
  const hits = all.filter(r => re.test(r.sel));
  console.log(`== ${name}: ${hits.length} rule(s), cascade order (later wins at equal specificity)`);
  for (const r of hits) console.log(`${r.file}:${r.start}-${r.end}${r.media ? '  ' + r.media : ''}\n  ${r.text.replace(/\s+/g, ' ').slice(0, 420)}`);
}
