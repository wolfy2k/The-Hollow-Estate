/* The Hollow Estate: what a frame may cost (run inside smoke() as the suite "perf"; budgets and reasons: docs/PERFORMANCE.md).
   Figure press: with an emulated GPU only (npm run smoke -- perf --gl; npm run verify does), elsewhere that step passes unchecked. */
'use strict';
(function (DEV) {
  const { sleep, waitFor, toCombat } = DEV;

  /** How much of a canvas is painted, 0..1, and a sum that changes with the picture. */
  function inkOf(c) {
    const g = document.createElement('canvas').getContext('2d'); g.canvas.width = 48; g.canvas.height = 48;
    g.drawImage(c, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let n = 0, sum = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 40) n++; sum = (sum * 31 + d[i] + d[i + 1] * 3 + d[i + 3] * 7) % 1e9; }
    return { ink: n / (48 * 48), sum };
  }
  const heroSlots = C => C.heroes.map(u => PSLOT.get('u' + u.uid));

  /** Feed the stage's pace keeper seconds of frames of the given lengths (ms) and tell the steps of sharpness it chose. */
  function paceRun(...secs) {
    const keep = structuredClone(QUAL), out = [];
    Object.assign(QUAL, { step: 0, best: 0, off: false, last: 0, buf: [], slow: 0, calm: 0, was: 0, tries: [0, 0, 0], vain: 0, wait: 0 });
    let t = 1000; stagePace(t); QUAL.buf.length = 0;
    for (const f of secs) { const ms = typeof f === 'function' ? f() : f; for (let i = 0; i < 60; i++) stagePace(t += ms); out.push(QUAL.step); }
    Object.assign(QUAL, keep); return out.join('');
  }
  const times = (n, ms) => Array(n).fill(ms);

  /* ---- what a frame costs: counted, not timed, so the same on every machine ---- */
  /** Every canvas made since the page loaded (weakly held): what they weigh together is the memory the game asks of a phone. */
  const made = /** @type {WeakRef<HTMLCanvasElement>[]} */ ([]);
  if (DEV.q.has('smoke')) {
    const make = document.createElement;
    document.createElement = /** @type {any} */ (function (n, ...a) {
      const e = make.call(document, n, ...a); if (n === 'canvas') made.push(new WeakRef(/** @type {any} */ (e))); return e; });
  }
  const canvasMB = () => made.reduce((mb, r) => { const c = r.deref(); return mb + (c ? c.width * c.height * 4 / 1048576 : 0); }, 0);

  /** Let the scene draw n frames and count what lands on its canvas, per frame: `screens` (area painted, in screens), gradients
   *  made anywhere, filled and stroked paths, words. */
  async function frameCost(n = 40) {
    const C = CanvasRenderingContext2D.prototype, back = {}, sum = { screens: 0, gradients: 0, paths: 0, words: 0 };
    const main = c => c.canvas.id === 'game', draw = window.drawScene; let frames = 0;
    const area = (c, x, y, w, h) => { const T = c.getTransform(), W = c.canvas.width, H = c.canvas.height;
      const X = T.a * x + T.e, Y = T.d * y + T.f, span = (p, l, max) => Math.max(0, Math.min(max, Math.max(p, p + l)) - Math.max(0, Math.min(p, p + l)));
      return span(X, T.a * w, W) * span(Y, T.d * h, H) / (W * H); };
    const spy = (name, see) => { const f = back[name] = C[name]; C[name] = function (...a) { see(this, a); return f.apply(this, a); }; };
    spy('fillRect', (c, a) => { if (main(c)) sum.screens += area(c, a[0], a[1], a[2], a[3]); });
    spy('drawImage', (c, a) => { if (main(c)) sum.screens += a.length < 5 ? area(c, a[1], a[2], a[0].width, a[0].height)
      : area(c, ...(a.length < 9 ? a.slice(1, 5) : a.slice(5, 9))); });
    for (const k of ['createLinearGradient', 'createRadialGradient']) spy(k, () => { sum.gradients++; });
    for (const k of ['fill', 'stroke']) spy(k, c => { if (main(c)) sum.paths++; });
    spy('fillText', c => { if (main(c)) sum.words++; });
    window.drawScene = function (...a) { frames++; return draw.apply(this, a); };
    await waitFor(() => frames >= n, 20000, 15);
    window.drawScene = draw; Object.assign(C, back);
    for (const k of Object.keys(sum)) sum[k] = +(sum[k] / Math.max(1, frames)).toFixed(1);
    if (DEV.q.has('cost')) console.log(JSON.stringify(sum)); // ?smoke=perf&cost=1 tells the numbers
    return sum;
  }
  /** The same with the party walking on (the camera follows). */
  async function walkCost() { const s = scene(), x = s.camX, ph = s.walkPhase; s.busy = true; s.walking = 1;
    const px = 900, go = gaitTween(px, e => { s.camX = x + px * e; s.walkPhase = ph + gaitPhase(px * e); });
    await sleep(500); const cost = await frameCost(20); await go; s.busy = false; s.walking = 0; return cost; }
  /* About a third above what the scenes cost today, phone or desktop. Raise one only for something the player really sees. */
  const BUDGET = { road: { screens: 8, gradients: 20, paths: 110, words: 3 }, walk: { screens: 11, gradients: 28, paths: 130, words: 5 },
    find: { screens: 11, gradients: 25, paths: 140, words: 3 }, room: { screens: 6, gradients: 16, paths: 70, words: 6 }, fight: { screens: 9, gradients: 8, paths: 100, words: 8 }, memory: 180 };
  /** As much snow as the deep road ever has, all of it in the air at once. */
  function storm() { const s = scene(); for (let i = s.particles.length; i < 430; i++) s.particles.push({ x: FR(0, VW), y: FR(0, VH), vx: FR(-125, -55), vy: FR(0, 9),
    life: 9, max: 9, col: '232,242,255', size: FR(1, 2.8), grav: 0, snow: true }); }
  /** Is a frame within its budget? true, or what is over it. */
  function within(cost, max) { const over = Object.keys(max).filter(k => cost[k] > max[k]);
    return !over.length || over.map(k => `${k} ${cost[k]} > ${max[k]}`).join(', ') + ' a frame (docs/PERFORMANCE.md)'; }

  /** What in an idle village would keep the main thread working: animations the compositor cannot run alone, frame loops. */
  async function villageWork() {
    const bad = new Set(), walks = /** @type {Animation[]} */ ([]), anim = Element.prototype.animate, raf = window.requestAnimationFrame;
    Element.prototype.animate = function (...a) { const r = anim.apply(this, a); walks.push(r); return r; };
    _vAtFire.clear(); G.stats.expeditions = 1; // nobody waits at the fire, so people are in the lanes at once
    render(); await sleep(150); render(); await sleep(400); // a village drawn twice: nothing of the first may live on
    Element.prototype.animate = anim; if (walks.length < 4) bad.add('nobody walks, nothing was tested');
    for (const a of walks) if (a.playState === 'running' && !(/** @type {any} */ (a.effect).target.isConnected)) bad.add('a walk of a removed figure');
    for (const a of document.getAnimations()) {
      const e = /** @type {KeyframeEffect} */ (a.effect), t = e.target, cs = getComputedStyle(t, e.pseudoElement);
      const who = (/** @type {any} */ (a).animationName || 'a walk') + ' on ' + t.nodeName + '.' + t.getAttribute('class');
      const props = e.getKeyframes().flatMap(k => Object.keys(k)).filter(k => !/^(offset|computedOffset|easing|composite|transform|opacity)$/.test(k));
      if (props.length) bad.add(`${who} animates ${[...new Set(props)]}`);
      if (t instanceof SVGElement && t.ownerSVGElement) bad.add(who + ' is inside an SVG');
      if (cs.filter !== 'none' || cs.mixBlendMode !== 'normal') bad.add(who + ' has a filter or a blend mode');
    }
    let loops = 0; window.requestAnimationFrame = f => { loops++; return raf(f); }; await sleep(400); window.requestAnimationFrame = raf;
    if (loops > 2) bad.add(loops + ' frame callbacks in 0.4 s');
    return [...bad];
  }

  /* ---- made ready ahead (js/scene-ahead.js) ---- */
  /** Every kind of thing that can wait at a crossroads: [name, what the room is]. */
  const roadThings = () => [...EXT_CURIOS.map(c => [c.key || c.n, { type: 'curio', curio: c.key || c.n }]), ['a shelter', { type: 'rest' }],
    ['a stash', { type: 'treasure' }], ...[1, 3, 5, 10].map(c => ['camp ' + c, { type: 'milestone', camp: c }])];
  /** Work off the line of jobs at once, as the pauses of a long rest would. */
  async function drain() { for (let i = 0; i < 4000 && AHEAD.q.length; i++) if (!aheadStep(30)) await sleep(10);
    return AHEAD.q.length ? 'still waiting for ' + AHEAD.q[0].key : ''; }
  /** Let the party arrive at the next place with `set` in it, all lined up and ready, and tell what had to be painted in view. */
  async function shownLate(set) { const next = EXP.map.rooms[EXP.map.adj[EXP.room][0]], keep = { ...next }, here = EXP.room, bad = [];
    Object.assign(next, { cleared: false, curio: undefined, camp: undefined }, set); stageAhead(); const stuck = await drain(); if (stuck) bad.push(stuck);
    const late = AHEAD.late, c = document.createElement('canvas'), g = c.getContext('2d'); AHEAD.missed.length = 0;
    if (isExterior() || summitOn()) drawSignpost(g, 1, next.id, 0, false); if (isExterior()) extSceneryAhead();
    if (isExterior()) drawExteriorObject(g, 1, next.id, 0, false); else drawRoomObject(g, 1, next.id, 0, false);
    if (scene()._lightQ) scene()._lightQ.length = 0;
    if (AHEAD.late > late) bad.push(`${AHEAD.late - late} painted in view ${AHEAD.missed}`);
    EXP.room = here; for (const k of Object.keys(next)) delete next[k]; Object.assign(next, keep); return bad.join(', '); }
  /** Foes a fight may bring that foePool does not know. */
  function strangers(room) { const pool = new Set(foePool(room)), out = new Set();
    for (let i = 0; i < 300; i++) for (const k of enemyComposition(room)) if (!pool.has(k)) out.add(k); return [...out]; }

  async function perfChecks(step) {
    await step('frame budget: every camp and every find by the road', async () => {
      await DEV.toExterior({}); await sleep(600); const room = EXP.map.rooms[EXP.room], keep = { ...room }, bad = [];
      for (const [name, set] of roadThings()) { Object.assign(room, keep, { cleared: false, curio: undefined, camp: undefined }, set);
        stageAhead(); await drain(); await sleep(name === 'camp 1' ? 2500 : 250); await waitFor(() => bgKept('road'), 4000); const r = within(await frameCost(8), BUDGET.find); if (r !== true) bad.push(name + ': ' + r); }
      Object.assign(room, keep); return !bad.length || bad.join('; '); });
    await step('made ready ahead: nothing on the road, in the rooms or among the foes is first painted in view', async () => {
      const bad = [], see = async (where, things) => { for (const [name, set] of things) { const r = await shownLate(set); if (r) bad.push(`${where}, ${name}: ${r}`); } };
      await DEV.toExterior({}); await see('road', roadThings());
      for (const d of [0, 7, 13, 20, 30, 40, 60]) strangers({ type: 'battle', threat: 3, depth: EXP.foeDepth = d }).forEach(k => bad.push(`foe ${k} at depth ${d}`));
      for (const m of [MISSIONS.find(x => x.id !== 'exterior').id, 'adit', 'steps']) { await DEV.toExplore({ mission: m });
        const kinds = CURIOS.map(c => [c.key || c.n, { type: 'curio', curio: c.key || c.n }]);
        await see(m, [...kinds, ['a rest', { type: 'rest' }], ['a chest', { type: 'treasure' }], ['the boss', { type: 'boss' }]]);
        strangers({ type: 'battle' }).forEach(k => bad.push(`foe ${k} in ${m}`)); }
      return !bad.length || bad.slice(0, 6).join('; '); });
    await step('upright phone: a room is ready before the party enters it, also for the fight in it, and a fight is laid out once', async () => {
      for (const m of [MISSIONS.find(x => x.id !== 'exterior').id, 'adit']) { await DEV.toExplore({ mission: m }); hideGuide();
        const to = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[to]; Object.assign(r, { type: 'battle', cleared: false }); stageAhead();
        const stuck = await drain(); if (stuck) return m + ': ' + stuck; const late = AHEAD.late, keys = new Set(), real = window.setLayout;
        window.setLayout = (w, h) => { real(w, h); if (EXP.combat) keys.add(_layoutKey); };
        AHEAD.missed.length = 0; void moveToRoom(to);
        const on = await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 30000); await sleep(200); window.setLayout = real;
        if (!on) return m + ': no fight'; if (AHEAD.missed.length) return `${m}: painted in view: ${AHEAD.missed}`;
        if (AHEAD.late > late) return `${m}: ${AHEAD.late - late} not ready`;
        if (keys.size !== 1) return `${m}: the stage was laid out ${keys.size} times: ${[...keys].join(' then ')}`; }
      return true; });
    await step('frame budget: the road, standing and walking', async () => {
      await DEV.toExterior({}); await sleep(300); await drain(); await waitFor(() => bgKept('road'), 4000);
      const rest = within(await frameCost(), BUDGET.road); if (rest !== true) return 'standing: ' + rest;
      const walk = within(await walkCost(), BUDGET.walk); if (walk !== true) return 'walking: ' + walk;
      EXP.depth = 9; await sleep(300); storm(); const deep = within(await walkCost(), BUDGET.walk); return deep === true || 'walking in a storm: ' + deep; });
    await step('the party stops: the backdrop is kept one piece at a time, never all in one frame', async () => {
      await DEV.toExterior({}); const real = window.stillPaint, big = /** @type {Record<number,string[]>} */ ({}), s = scene();
      window.stillPaint = (q, ...a) => { const n = [...STILLS].find(e => e[1] === q); if (q.w * q.h > VW * 140) (big[STILL.frame] = big[STILL.frame] || []).push(n ? n[0] : '?');
        return real(q, ...a); };
      s.camX += 333; await sleep(60); const on = await waitFor(() => bgKept('road'), 6000); window.stillPaint = real; const at = Object.keys(big).map(Number);
      if (!on) return 'never kept'; if (at.length < 4) return 'nothing to see: ' + JSON.stringify(big);
      const crowd = at.find(f => big[f].length > 1 || big[f + 1]); return crowd === undefined || `frame ${crowd}: ${big[crowd]}, then ${big[crowd + 1] || '-'}`; });
    await step('made ready ahead: a slow phone gets on with it too, a smooth one is not disturbed', async () => {
      const keep = { ...AHEAD }, run = frame => { Object.assign(AHEAD, { share: 4, beat: 17, busy: 17, last: 0, did: 0, hush: 0 }); let t = 1000;
        for (let i = 0; i < 400; i++) { const work = i % 4 > 1; if (work) AHEAD.did = 1; aheadPace(t += frame(i, work)); } return +AHEAD.share.toFixed(1); };
      const got = { smooth: run(() => 16.7), slow: run(i => i % 3 ? 40 : 90), heavy: run((i, work) => work ? 33 : 16.7) }; Object.assign(AHEAD, keep);
      return (got.smooth >= 7 && got.slow >= 4 && got.heavy <= 3 && got.heavy >= 2) || JSON.stringify(got); });
    await step('stats of the dev menu: they name the work of a frame and leave nothing behind', async () => {
      await DEV.toExterior({}); const was = window.drawScene, make = document.createElement; dstatOn(true); await sleep(700);
      const real = window.updateHUD, slow = performance.now() + 90; try { DSTAT_WORK.drawRain = () => 'a test'; /** @type {any} */ (window).drawRain = () => { while (performance.now() < slow); };
        dstatWrap('drawRain', DSTAT_WORK.drawRain); requestAnimationFrame(() => /** @type {any} */ (window).drawRain()); await sleep(900);
        const text = dstatReport(), hit = text.split('\n').find(l => / \| a test \d\d/.test(l)); if (!hit) return 'the slow frame is not told: ' + text.slice(0, 900);
        if (!/fps/.test($('#dev-stats').textContent)) return 'nothing on screen'; if (window.updateHUD === DSTAT.back.updateHUD) return 'not wrapped: ' + !!real;
      } finally { dstatOn(false); delete DSTAT_WORK.drawRain; delete /** @type {any} */ (window).drawRain; }
      return window.drawScene === was && document.createElement === make && !$('#dev-stats') || 'something stayed behind'; });
    await step('frame budget: a room and a fight, and the memory of all canvases', async () => {
      const m = MISSIONS.find(x => x.id !== 'exterior').id; await DEV.toExplore({ mission: m }); await sleep(900);
      const room = within(await frameCost(), BUDGET.room); if (room !== true) return 'room: ' + room;
      await toCombat({ mission: m }); await sleep(1500); const fight = within(await frameCost(), BUDGET.fight); if (fight !== true) return 'fight: ' + fight;
      const mb = canvasMB(); return mb < BUDGET.memory || `canvases hold ${mb.toFixed(0)} MB > ${BUDGET.memory} (docs/PERFORMANCE.md)`; });
    await step('village at rest: only the compositor works', async () => {
      await DEV.toVillage({ best: '3', up: '2' }); const bad = await villageWork(); return !bad.length || bad.slice(0, 4).join('; '); });
    await step('pace keeper: slow frames cost sharpness, calm ones give it back, a capped frame rate changes nothing', () => {
      const fill = () => [30, 24, 17][QUAL.step]; // a phone short of fill rate
      const a = paceRun(...times(7, fill)); if (a.slice(-1) !== '2') return 'slow phone: ' + a;
      const b = paceRun(30, 30, 17, ...times(31, 16.7)); if (b.slice(-1) !== '0') return 'calm again: ' + b;
      const c = paceRun(...times(200, 33.3)); if (c.slice(-1) !== '0' || c.split('01').length > 3) return 'capped at 30: ' + c;
      const d = paceRun(...times(20, 16.7)); return d === '0'.repeat(20) || 'fast phone: ' + d;
    });
    await step('figure press: heroes are posed live on the GPU, breathe, and come back after a lost context', async () => {
      const C = await toCombat({ enemies: 'hound,servant' }); if (!pressOn()) return true;
      const up = () => heroSlots(C).every(s => s && s.fig);
      if (!await waitFor(up, 20000)) return 'not every hero was pressed: ' + heroSlots(C).map(s => !!(s && s.fig));
      const a = heroSlots(C).map(s => inkOf(s.fig.c)), thin = a.findIndex(x => x.ink < .06 || x.ink > .8);
      if (thin >= 0) return `hero ${thin} fills ${a[thin].ink.toFixed(2)} of its canvas`;
      await sleep(900); const b = heroSlots(C).map(s => inkOf(s.fig.c));
      if (a.every((x, i) => x.sum === b[i].sum)) return 'nobody moved in a second';
      pressLost(); if (PATLAS.size) return 'part textures kept after a lost context';
      if (!await waitFor(() => heroSlots(C).every(s => s && s.fig && s.sig), 20000)) return 'not pressed again after a lost context';
      return PATLAS.size <= PRESS_KEEP || 'part textures kept: ' + PATLAS.size;
    });
  }
  DEV.perfChecks = perfChecks;
})(window.DEV);
