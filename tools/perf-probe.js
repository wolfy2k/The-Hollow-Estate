/* Page-side probe of tools/perf.mjs (never part of the game): counts what one canvas frame asks for, from outside.
   Injected before any page script. Counting does not depend on how fast this machine is, so it can run in parallel and gives
   the same answer on a laptop and in CI. `__PF.start()` begins, `__PF.stop()` returns the sums. */
(() => {
  const P = CanvasRenderingContext2D.prototype, F = window.__PF = { on: false, frames: 0, rows: {}, made: 0, beside: 0, peak: 0, one: 0,
    stage: false, live: false }; // stage: only what happens inside a frame counts (live); work done beside the frames is `beside`;
    // one: draw commands of the frame under way, peak: of the heaviest one (a hitch is one heavy frame, the average hides it)
  const counts = () => F.on && (F.live || !F.stage);
  let cur = '(other)'; const stack = [];
  const row = () => F.rows[cur] || (F.rows[cur] = { calls: 0, area: 0, grad: 0, off: 0, offArea: 0, costly: 0, fresh: 0 });
  const M = c => c.__m || (c.__m = c.getTransform());
  const box = (c, x, y, w, h) => { const m = M(c), X = [], Y = [];
    for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { X.push(m.a * a + m.c * b + m.e); Y.push(m.b * a + m.d * b + m.f); }
    return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
  const clipOf = c => c.__clip || [0, 0, c.canvas.width, c.canvas.height];
  const add = (c, b) => { if (c.canvas.id !== 'game') c.canvas.__new = 1; if (!counts()) return; F.one++; if (F.by) F.by[cur] = (F.by[cur] || 0) + 1; const r = row(), k = clipOf(c), main = c.canvas.id === 'game';
    const area = b ? Math.max(0, Math.min(b[2], k[2]) - Math.max(b[0], k[0])) * Math.max(0, Math.min(b[3], k[3]) - Math.max(b[1], k[1])) : 0;
    if (main) { r.calls++; r.area += area; } else { r.off++; r.offArea += area; }
    if (c.shadowBlur > 0 || (c.filter && c.filter !== 'none')) r.costly++; }; // a blur or a filter is a pass of its own
  const before = (n, f) => { const o = P[n]; P[n] = function (...a) { f(this, a); return o.apply(this, a); }; };
  for (const n of ['setTransform', 'transform', 'translate', 'scale', 'rotate', 'resetTransform']) {
    const o = P[n]; P[n] = function (...a) { this.__m = null; return o.apply(this, a); }; }
  const sv = P.save, rs = P.restore;
  P.save = function () { (this.__st || (this.__st = [])).push(this.__clip); return sv.call(this); };
  P.restore = function () { const s = this.__st; if (s && s.length) this.__clip = s.pop(); this.__m = null; return rs.call(this); };
  const pt = (c, x, y) => { const m = M(c), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, b = c.__b;
    if (!b) c.__b = [X, Y, X, Y]; else { b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); } };
  const pts = (n, ...ix) => before(n, (c, a) => { for (const i of ix) pt(c, a[i], a[i + 1]); });
  before('beginPath', c => { c.__b = null; });
  pts('moveTo', 0); pts('lineTo', 0); pts('quadraticCurveTo', 0, 2); pts('bezierCurveTo', 0, 2, 4);
  before('arc', (c, a) => { for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) pt(c, a[0] + i * a[2], a[1] + j * a[2]); });
  before('ellipse', (c, a) => { const r = Math.max(a[2], a[3]), u = a[4] ? r : a[2], v = a[4] ? r : a[3];
    for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) pt(c, a[0] + i * u, a[1] + j * v); });
  before('rect', (c, a) => { pt(c, a[0], a[1]); pt(c, a[0] + a[2], a[1] + a[3]); });
  before('clip', c => { const b = c.__b, k = clipOf(c); if (b) c.__clip = [Math.max(b[0], k[0]), Math.max(b[1], k[1]), Math.min(b[2], k[2]), Math.min(b[3], k[3])]; });
  before('fillRect', (c, a) => add(c, box(c, ...a))); before('fill', c => add(c, c.__b)); before('stroke', c => add(c, null));
  before('fillText', c => add(c, null)); before('strokeText', c => add(c, null));
  before('drawImage', (c, a) => { const i = a[0], s = a.length > 5 ? 4 : 0;
    if (i.__new) { i.__new = 0; if (counts()) row().fresh++; } // changed and shown at once: the browser stops to finish it first
    add(c, box(c, a[1 + s], a[2 + s], a[3 + s] ?? i.width, a[4 + s] ?? i.height)); });
  for (const n of ['createLinearGradient', 'createRadialGradient']) before(n, () => { if (counts()) row().grad++; });

  /* A steady 60 frames a second however slowly this machine paints: between two frames the page's clock moves 16.7 ms, no more. */
  const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance); let at = 0, v = 0, seen = 0;
  F.clock = () => { F.stage = true; v = real(); at = v; seen = 0;
    const frame = ts => { if (ts !== seen) { seen = ts; v += 1000 / 60; at = real(); } return v; };
    window.requestAnimationFrame = cb => raf(ts => { F.live = true; F.one = 0; F.by = {}; try { cb(frame(ts)); } finally { F.live = false; if (F.on && F.one > F.peak) { F.peak = F.one; F.who = { at: F.frames, ...F.by }; } } });
    performance.now = () => v + Math.min(real() - at, 15); };

  /* every canvas and bitmap ever made: memory held, and pictures made while playing (each one is a hitch) */
  const held = new Set(), CE = Document.prototype.createElement, BM = window.createImageBitmap;
  const keep = e => { held.add(new WeakRef(e)); F.last = real(); if (counts()) F.made++; else if (F.on) F.beside++; return e; };
  Document.prototype.createElement = function (t, ...r) { const e = CE.call(this, t, ...r); return String(t).toLowerCase() === 'canvas' ? keep(e) : e; };
  if (BM) window.createImageBitmap = (...a) => BM.apply(window, a).then(keep);
  F.last = 0; F.quiet = () => real() - F.last;
  F.held = () => { let mb = 0; for (const w of held) { const c = w.deref(); if (c) mb += c.width * c.height * 4 / 1e6; } return mb; };
  /** Name the pass each call belongs to (only the detail table needs it). */
  F.wrap = names => { for (const n of names) { const f = window[n]; if (typeof f !== 'function') continue;
    window[n] = function (...a) { stack.push(cur); cur = n; try { return f.apply(this, a); } finally { cur = stack.pop(); } }; }
    const d = window.drawScene; if (d) window.drawScene = function (...a) {
      if (F.skip > 0 && !--F.skip) F.start(); else if (F.on && ++F.frames > F.most) { F.frames--; F.on = false; } return d.apply(this, a); }; };
  /* Count `n` pictures of the stage, after the next `skip`: always the same moment of a walk, however busy the machine is. */
  F.most = 1e9; F.arm = (skip, n) => { F.skip = skip; F.most = n; F.frames = 0; };
  F.start = () => { F.rows = {}; F.frames = 0; F.made = F.beside = F.peak = 0; F.on = true; };
  F.stop = () => { F.on = false; const g = document.getElementById('game'); let im = 0;
    const seen = new Set(); for (const i of [...Object.values(typeof IMG === 'object' ? IMG : {}), ...document.images])
      if (i instanceof HTMLImageElement && i.naturalWidth && !seen.has(i.src)) { seen.add(i.src); im += i.naturalWidth * i.naturalHeight * 4 / 1e6; }
    return { frames: F.frames, rows: F.rows, made: F.made, beside: F.beside, peak: F.peak, who: F.who, screen: g ? g.width * g.height : 1, held: F.held(), images: im }; };
  /** Animations that need the main thread every frame: they move something the compositor cannot move by itself. */
  F.busyAnims = () => { const free = new Set(['transform', 'opacity', 'filter', 'translate', 'scale', 'rotate', 'offset', 'computedOffset', 'easing', 'composite']);
    const bad = {}; for (const a of document.getAnimations()) { if (a.playState !== 'running' || !a.effect || !a.effect.getKeyframes) continue;
      if (a.effect.getTiming().iterations !== Infinity) continue; // over in a moment
      const t = a.effect.target; if (t && t.ownerSVGElement) continue; // inside a drawing: measured as free
      const p = [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(k => !free.has(k));
      if (p.length) bad[(a.animationName || t.className) + ':' + p.join('+')] = 1; } return Object.keys(bad); };
})();
