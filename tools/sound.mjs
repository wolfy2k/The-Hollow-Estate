#!/usr/bin/env node
/* The game's sound without ears: renders themes, effects and places through the real mixer (js/audio*.js) in a headless browser,
   faster than real time, writes .tmp/sound/<name>.wav and prints one line of measurements each. Zero dependencies; Chrome/Edge via CDP.
   Usage: npm run sound                          every theme (40 s each) and every effect
          npm run sound -- battle crit camp      only these (a theme, an effect of SND, a bed as bed:wind)
          npm run sound -- battle --secs=90 --mood=danger,dark --air      longer, in a mood, with the bed and reverb of the place
   Columns: LUFS (integrated loudness, gated), peak dBFS after the limiter, crest (peak over loudness), centre (Hz, how bright), side %.
   Targets: docs/SOUND.md. */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!exe) { console.log('SOUND ERROR no Chrome/Edge found (set CHROME=<path>)'); process.exit(2); }
const args = process.argv.slice(2), opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const names = args.filter(a => !a.startsWith('--')), secs = +opt('secs', 40), mood = opt('mood', 'calm').split(','), air = args.includes('--air');
const OUT = join(ROOT, '.tmp/sound'), RATE = 48000; mkdirSync(OUT, { recursive: true });

/* Runs in the page: one sound through a mixer of its own on an offline context. */
const lab = `Object.defineProperty(document,'hidden',{get:()=>false}); // a tab behind the first counts as unseen, and the game is silent there
  window.__lab=async(name,secs,mood,air)=>{ const T=THEMES[name],S=SND[name],bed=name.startsWith('bed:')?name.slice(4):'';
  if(!T&&!S&&!BEDS[bed])throw new Error('no theme, effect or bed "'+name+'"');
  const A=AIR[name]||AIR.road,len=T?(T.rest?secs:Math.min(secs,name==='win'||name==='warn'?8:secs)):S?S.n*(S.d+.7)+1.5:12;
  AC=new OfflineAudioContext(2,Math.ceil(len*${RATE}),${RATE}); mixBuild(); for(const k in _beds)delete _beds[k];
  for(const k in BUS_VOL)for(const g of [MIX[k].dry.gain,MIX[k].wet.gain]){ g.cancelScheduledValues(0); g.setValueAtTime(BUS_VOL[k],0); }
  const till=async f=>{ for(let i=0;i<3000&&!f();i++)await new Promise(r=>setTimeout(r,10)); };
  const space=T||S?A.space:'open'; await till(()=>{ soundSpace(space); return MIX.space===space; });
  if(T){ await till(()=>musicWarm(name).every(e=>e.buf)); MUS.mood=new Set(mood); delete MUS.at[name]; const M=musicSeat(name); M.t=.2; while(M.t<len)musicBar(M); }
  if(S){ for(let i=0;i<S.n;i++)await till(()=>sndBake(name,i).buf); for(let i=0;i<S.n;i++)playBuf(sndBake(name,i),'sfx',{v:S.v*2.2,wet:S.wet,t:.2+i*(S.d+.7)}); }
  if(bed||air){ const b=bed?{[bed]:1}:A.beds; await till(()=>Object.keys(b).every(k=>bedBake(k).buf)); bedsLay(b); }
  const buf=await AC.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),out=new Int16Array(L.length*2);
  for(let i=0;i<L.length;i++){ out[i*2]=Math.max(-1,Math.min(1,L[i]))*32767; out[i*2+1]=Math.max(-1,Math.min(1,R[i]))*32767; }
  const u=new Uint8Array(out.buffer); let s=''; for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768)); return btoa(s); };
  window.__mem=()=>{ let b=0; for(const e of BAKED.values())if(e.buf)b+=e.buf.length*e.buf.numberOfChannels*4; return [BAKED.size,(b/1e6).toFixed(1)]; };
  JSON.stringify([Object.keys(THEMES),Object.keys(SND)])`;

function wav(pcm) { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); }
/** ITU-R BS.1770 loudness (K-weighting at 48 kHz, 400 ms blocks, both gates), peak, brightness, width. */
function measure(pcm) { const n = pcm.length / 4, bi = (x, [b0, b1, b2, a1, a2]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x.map(v => { const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }); };
  const ch = [0, 1].map(c => Float64Array.from({ length: n }, (_, i) => pcm.readInt16LE(i * 4 + c * 2) / 32768)); let peak = 0, mid = 0, side = 0, d2 = 0, e2 = 0;
  for (let i = 1; i < n; i++) { const a = ch[0][i], b = ch[1][i], m = (a + b) / 2, m1 = (ch[0][i - 1] + ch[1][i - 1]) / 2; peak = Math.max(peak, Math.abs(a), Math.abs(b)); mid += m * m; side += ((a - b) / 2) ** 2;
    d2 += (m - m1) ** 2; e2 += m * m; }
  const k = ch.map(x => bi(bi(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585]), [1, -2, 1, -1.99004745483398, .99007225036621]));
  const W = RATE * .4, H = RATE * .1, bl = []; for (let i = 0; i + W <= n; i += H) { let s = 0; for (const x of k) for (let j = i; j < i + W; j++) s += x[j] * x[j]; bl.push(s / W); }
  const db = p => -.691 + 10 * Math.log10(p || 1e-12), avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), g1 = bl.filter(p => db(p) > -70), g2 = g1.filter(p => db(p) > db(avg(g1)) - 10);
  const lufs = db(avg(g2)), pk = 20 * Math.log10(peak || 1e-6);
  return { lufs, pk, crest: pk - lufs, top: db(Math.max(...bl)), hz: Math.sqrt(d2 / (e2 || 1)) * RATE / 2 / Math.PI, side: 100 * side / (mid + side || 1) }; }

const prof = mkdtempSync(join(tmpdir(), 'hollow-sound-'));
const chrome = spawn(exe, ['--headless=new', '--no-sandbox', '--disable-gpu', '--mute-audio', '--no-first-run', '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = (code, msg) => { if (msg) console.log(msg); try { chrome.kill(); } catch {} setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 200); };
(async () => {
  let port, page; const t0 = Date.now();
  while (!port && Date.now() - t0 < 15000) { await sleep(100); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) return done(2, 'SOUND ERROR browser did not start');
  while (!page && Date.now() - t0 < 20000) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!page) await sleep(100); }
  const lab1 = async wsUrl => {
  const ws = new WebSocket(wsUrl); let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m); pend.delete(m.id); }
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type !== 'log') console.log('  page:', m.params.args.map(a => a.value || a.description).join(' ')); };
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const cdp = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, m => m.error ? no(new Error(m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cdp('Runtime.enable'); await cdp('Page.navigate', { url: pathToFileURL(join(ROOT, 'index.html')).href + '?dev=1&sound=1&seed=1' });
  while (!(await run('document.readyState==="complete"&&typeof soundTick==="function"').catch(() => false))) await sleep(80);
  return { run, names: JSON.parse(await run(lab)).flat() }; };
  const tabs = [await lab1(page.webSocketDebuggerUrl)], list = names.length ? names : tabs[0].names, wide = Math.min(4, cpus().length, list.length);
  while (tabs.length < wide) tabs.push(await lab1((await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()).webSocketDebuggerUrl));
  console.log('name           LUFS  loudest   peak  crest  centre  side'); let bad = 0, at = 0; const lines = [];
  await Promise.all(tabs.map(async ({ run }) => { while (at < list.length) { const n0 = at++, name = list[n0]; try { const pcm = Buffer.from(await run(`__lab(${JSON.stringify(name)},${secs},${JSON.stringify(mood)},${air})`), 'base64'), m = measure(pcm);
    writeFileSync(join(OUT, name.replace(':', '-') + '.wav'), wav(pcm)); if (!(m.lufs > -60)) bad++;
    lines[n0] = [name.padEnd(13), m.lufs.toFixed(1).padStart(6), m.top.toFixed(1).padStart(8), m.pk.toFixed(1).padStart(6), m.crest.toFixed(1).padStart(6),
      m.hz.toFixed(0).padStart(7), m.side.toFixed(0).padStart(4) + '%', m.lufs > -60 ? '' : '  SILENT'].join(' '); }
    catch (e) { bad++; lines[n0] = name.padEnd(13) + '  FAILED ' + e.message.split('\n').slice(0, 3).join(' '); } } }));
  console.log(lines.join('\n'));
  const [n, mb] = await tabs[0].run('__mem()'); done(bad ? 1 : 0, `sound: ${list.length - bad}/${list.length} written to .tmp/sound (${n} baked sounds, ${mb} MB in the first tab)`);
})().catch(e => done(2, 'SOUND ERROR ' + e.message));
