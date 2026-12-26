#!/usr/bin/env node
/* Dev-only static server with Cache-Control: no-store (the browser can then never run a stale script after an edit).
   Usage: node tools/serve.mjs [port=8766]   ->  http://localhost:8766/index.html?dev=1&speed=4&seed=1&smoke=1
   Needed for ?compare= (file:// taints the canvas). Zero dependencies. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.argv[2] || 8766;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  if (path.includes('..')) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(join(ROOT, path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data);
  } catch { res.writeHead(404, { 'Cache-Control': 'no-store' }).end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`serving ${ROOT} on http://localhost:${port}/ (no-store)`));
