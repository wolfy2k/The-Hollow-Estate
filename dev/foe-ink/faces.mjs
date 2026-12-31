#!/usr/bin/env node
/* All small foe portraits (FOE_FACE in js/data-enemies.js) on one picture: .tmp/faces.webp. Every head must sit in the middle of its box.
   Run: node dev/foe-ink/faces.mjs */
import { spawnSync } from 'node:child_process';
const page = `(async()=>{const d=document.createElement('div');
d.style.cssText='position:fixed;inset:0;z-index:99999;background:#17130f;display:grid;grid-template-columns:repeat(10,1fr);gap:6px;padding:10px';
d.innerHTML=[...Object.keys(ENEMIES),...SUP_ART.map(k=>k+'-sup')].map(k=>{const f=foeFace('assets/e-'+k+'.webp');
return '<div style="font:12px sans-serif;color:#ccb">'+k+'<div class="chip enemy" style="width:84px;height:84px">'+f+
'</div><div class="chip enemy" style="margin-top:3px">'+f+'</div></div>';}).join('');
document.body.append(d);await new Promise(r=>setTimeout(r,900))})()`;
const r = spawnSync(process.execPath, ['tools/shot.mjs', '?fixture=combat&enemies=wolf', '--size=1200x660', '--max=1200',
  '--eval=' + page, '--out=.tmp/faces.webp'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
