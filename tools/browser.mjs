/* What the tools that drive a hidden browser share (smoke, shot, sound, bench): its graphics, its turn, its end. */
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { cpus } from 'node:os';

const sleep = ms => new Promise(r => setTimeout(r, ms));
/** Chrome's own: a hidden page is put behind everything else that runs, and on a busy computer it then stands still for many seconds. */
export const AWAKE = ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
/** WebGL. On the graphics chip where there is one: one page that emulates it takes every core of a 16-core computer, and two stop all
 *  others for up to a minute. soft: emulated all the same, as in a cloud container. */
export const webgl = (soft = false) => !soft && process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist']
  : !soft && process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/** How many test browsers may run on this computer, whoever starts them: two chats that test at once take turns. */
export const SLOTS = Math.max(1, Math.min(6, Math.max(4, Math.floor(cpus().length * 3 / 8)), cpus().length));
const FIRST_PORT = 47811;
/** Wait for a free slot and hold it until this process ends, however it ends (a slot is a local port, so none is ever left taken). After
 *  ten minutes go on without one. Returns the seconds waited. */
export async function slot() {
  const t0 = Date.now(), take = port => new Promise(res => {
    const s = createServer(); s.once('error', () => res(false)); s.listen({ port, host: '127.0.0.1', exclusive: true }, () => { s.unref(); res(true); }); });
  while (Date.now() - t0 < 600000) {
    for (let i = 0; i < SLOTS; i++) if (await take(FIRST_PORT + i)) return (Date.now() - t0) / 1000;
    await sleep(300 + Math.random() * 300); }
  return (Date.now() - t0) / 1000;
}

/** End the browser with all its processes, then delete its profile (45 MB). Killing only the first process, as Node does on Windows, left
 *  the others alive for a while, and the profile for good. */
export async function endBrowser(chrome, prof) {
  const over = () => chrome.exitCode !== null || chrome.signalCode !== null;
  if (process.platform === 'win32' && !over()) spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  else try { chrome.kill(); } catch {}
  for (let i = 0; i < 40 && !over(); i++) await sleep(50);
  for (let i = 0; i < 20; i++) { try { rmSync(prof, { recursive: true, force: true }); return; } catch { await sleep(150); } }
}
