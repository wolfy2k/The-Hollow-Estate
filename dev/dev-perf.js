/* The Hollow Estate: what a frame may cost (run inside smoke() as the suite "perf"; budgets and reasons: docs/PERFORMANCE.md).
   Figure press: with WebGL only (npm run smoke -- perf; npm run verify does), elsewhere that step passes unchecked. */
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
  const heroSlots = C => C.heroes.map(u => PSLOT.get('h' + u.hero.id));
  /** A figure's place on the press's sheet, cut out. */
  function placeOf(f) { const c = document.createElement('canvas'); c.width = f.w; c.height = f.H; drawPic(c.getContext('2d'), f, 0, 0, f.w, f.H); return c; }

  /** Feed the stage's pace keeper seconds of frames of the given lengths (ms; a list: by turns) and tell the steps of sharpness it chose. */
  function paceRun(...secs) {
    const keep = structuredClone(QUAL), out = [];
    Object.assign(QUAL, { step: 0, best: 0, off: false, last: 0, buf: [], slow: 0, calm: 0, was: 0, seen: 0, n: 0, tries: [0, 0, 0], vain: 0, wait: 0 });
    let t = 1000; stagePace(t); QUAL.buf.length = 0;
    for (const f of secs) { const ms = typeof f === 'function' ? f() : f; for (let i = 0; i < 60; i++) stagePace(t += Array.isArray(ms) ? ms[i % ms.length] : ms); out.push(QUAL.step); }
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
  /** Canvases nobody holds any more weigh too until the browser clears them away, some time or other: have it done now (tools/smoke.mjs
   *  starts Chrome with a gc() to call), or the same game weighs 165 MB in one run and 205 in the next. */
  async function swept() { const gc = /** @type {any} */ (window).gc; for (let i = 0; gc && i < 3; i++) { gc(); await sleep(60); } }

  /** Let the scene draw n frames and count what lands on its canvas, per frame: `screens` (area painted, in screens), gradients
   *  made anywhere, filled and stroked paths, words. And what the graphics chip has to do for all canvases together: `jobs` (drawings
   *  that cannot go with the one before: another picture, blend mode or canvas, every path), `strokes` (the dearest of them), `files`
   *  (an image file drawn as it is: the browser may have to decode it again in that very frame; js/pictures.js keeps them ready). */
  async function frameCost(n = 40) {
    const C = CanvasRenderingContext2D.prototype, back = {}, sum = { screens: 0, gradients: 0, paths: 0, words: 0, jobs: 0, strokes: 0, files: 0 };
    let last = /** @type {any[]} */ ([]); const job = (...k) => { if (k.length < last.length || k.some((v, i) => v !== last[i])) sum.jobs++; last = k; };
    const main = c => c.canvas.id === 'game', draw = window.drawScene; let frames = 0;
    const area = (c, x, y, w, h) => { const T = c.getTransform(), W = c.canvas.width, H = c.canvas.height;
      const X = T.a * x + T.e, Y = T.d * y + T.f, span = (p, l, max) => Math.max(0, Math.min(max, Math.max(p, p + l)) - Math.max(0, Math.min(p, p + l)));
      return span(X, T.a * w, W) * span(Y, T.d * h, H) / (W * H); };
    const spy = (name, see) => { const f = back[name] = C[name]; C[name] = function (...a) { see(this, a); return f.apply(this, a); }; };
    spy('fillRect', (c, a) => { job(c, c.globalCompositeOperation, typeof c.fillStyle === 'string' || c.fillStyle); if (main(c)) sum.screens += area(c, a[0], a[1], a[2], a[3]); });
    spy('drawImage', (c, a) => { job(c, c.globalCompositeOperation, a[0]); if (a[0] instanceof HTMLImageElement) sum.files++; if (main(c)) sum.screens += a.length < 5 ? area(c, a[1], a[2], a[0].width, a[0].height)
      : area(c, ...(a.length < 9 ? a.slice(1, 5) : a.slice(5, 9))); });
    for (const k of ['createLinearGradient', 'createRadialGradient']) spy(k, () => { sum.gradients++; });
    for (const k of ['fill', 'stroke']) spy(k, c => { job(c, {}); if (k === 'stroke') sum.strokes++; if (main(c)) sum.paths++; });
    spy('fillText', c => { job(c, {}); if (main(c)) sum.words++; });
    spy('createPattern', (c, a) => { if (a[0] instanceof HTMLImageElement) sum.files++; });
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
  const BUDGET = { road: { screens: 8, gradients: 8, paths: 25, words: 3, jobs: 95, strokes: 12, files: 0 },
    walk: { screens: 11, gradients: 12, paths: 25, words: 5, jobs: 115, strokes: 12, files: 0 },
    find: { screens: 11, gradients: 10, paths: 30, words: 3, jobs: 110, strokes: 21, files: 0 },
    room: { screens: 6, gradients: 8, paths: 20, words: 6, jobs: 65, strokes: 8, files: 0 },
    fight: { screens: 9, gradients: 8, paths: 25, words: 8, jobs: 90, strokes: 12, files: 0 }, memory: 155 }; // 143 today, the same in every run (drain, swept)
  /** As much snow as the deep road ever has, all of it in the air at once. */
  function storm() { const s = scene(); for (let i = s.particles.length; i < 430; i++) s.particles.push({ x: FR(0, VW), y: FR(0, VH), vx: FR(-125, -55), vy: FR(0, 9),
    life: 9, max: 9, col: '232,242,255', size: FR(1, 2.8), grav: 0, snow: true }); }
  /** Which image files are drawn as they are while `work` runs? */
  async function filesDrawn(work) { const C = CanvasRenderingContext2D.prototype, back = {}, got = new Set();
    for (const k of ['drawImage', 'createPattern']) { const f = back[k] = C[k];
      C[k] = function (...a) { if (a[0] instanceof HTMLImageElement) got.add(a[0].src.split('/').pop()); return f.apply(this, a); }; }
    try { await work(); } finally { Object.assign(C, back); } return [...got]; }
  /** The most shapes any one frame paints (fills, strokes and clips, on every canvas) while `work` runs and `after` ms longer: '' if fewer than
   *  SHAPES, else how many and who painted them. The game says a thousand of them in 5 ms, but the browser then draws them for ten times
   *  as long, so the clocks of the game's own code do not show it. The dearest frame today is the first after Continue in a camp (460 on a
   *  phone, 650 on a wide screen); the freezes it is here for had 1500 to 3100. */
  const SHAPES = 1000;
  async function crowd(work, after = 700) { const C = CanvasRenderingContext2D.prototype, back = {}; let n = 0, most = 0, who = '', at = '', on = true;
    for (const k of ['fill', 'stroke', 'clip']) { const f = back[k] = C[k];
      C[k] = function (...a) { if (++n === SHAPES) at = (new Error().stack || '').split('\n').slice(2, 7).map(l => (/at (?:async )?([\w.]+) /.exec(l) || [])[1]).filter(Boolean).join(' < ');
        return f.apply(this, a); }; }
    const tick = () => { if (n > most) { most = n; who = at; } n = 0; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    try { await work(); await sleep(after); } finally { on = false; Object.assign(C, back); }
    return most < SHAPES ? '' : `${most} shapes in one frame, by ${who}`; }
  /** How often are these functions of the game called while `work` runs? */
  async function calls(names, work) { const W = /** @type {any} */ (window), real = {}, n = {};
    for (const k of names) { const f = real[k] = W[k]; n[k] = 0; W[k] = (...a) => { n[k]++; return f(...a); }; }
    try { await work(); } finally { Object.assign(W, real); } return n; }

  /** Wait until the road's backdrop is kept: this one, not the one of an earlier trip (the first frame may be long in coming here). */
  function roadKept() { delete BG_READY.road; return waitFor(() => bgKept('road'), 8000); }

  /** Is a frame within its budget? true, or what is over it. */
  function within(cost, max) { const over = Object.keys(max).filter(k => cost[k] > max[k]);
    return !over.length || over.map(k => `${k} ${cost[k]} > ${max[k]}`).join(', ') + ' a frame (docs/PERFORMANCE.md)'; }

  /** The same for a cost that may hold a picture painted once just then (a busy computer brings it late): what a frame costs every time is
   *  over the budget in each of three looks, that is not. */
  async function steady(look, max) { let r = within(await look(), max); for (let i = 0; i < 2 && r !== true; i++) r = within(await look(), max); return r; }

  /** What in an idle village would keep the main thread working: animations the compositor cannot run alone, frame loops. */
  async function villageWork() {
    const bad = new Set(), walks = /** @type {Animation[]} */ ([]), anim = Element.prototype.animate, raf = window.requestAnimationFrame;
    Element.prototype.animate = function (...a) { const r = anim.apply(this, a); walks.push(r); return r; };
    _vAtFire.clear(); G.stats.expeditions = 1; // nobody waits at the fire, so people are in the lanes at once
    for (const ms of [150, 400]) { _vPage = null; render(); await sleep(ms); } // a village built twice: nothing of the first may live on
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

  /** How many boxes `work` makes anew in the village map (its people aside) and in the open window. */
  async function rebuilt(work) { const n = { map: 0, win: 0 };
    const size = e => e instanceof Element && !e.matches('.vwk') ? 1 + e.querySelectorAll('*').length : 0;
    const eye = k => new MutationObserver(l => l.forEach(r => r.addedNodes.forEach(e => { n[k] += size(e); })));
    const map = eye('map'), win = eye('win'), all = { childList: true, subtree: true };
    map.observe($('#vworld').parentElement, all); win.observe($('#modal-root'), all);
    try { await work(); await sleep(50); } finally { map.disconnect(); win.disconnect(); } return n; }

  /** The longest one by itself: it counts what is painted, so it needs no GPU and runs beside the others (tools/verify.mjs). */
  async function perfFinds(step) {
    await step('frame budget: every camp and every find by the road', async () => {
      await DEV.toExterior({}); await sleep(600); const room = EXP.map.rooms[EXP.room], keep = { ...room }, bad = [];
      for (const [name, set] of roadThings()) { Object.assign(room, keep, { cleared: false, curio: undefined, camp: undefined }, set);
        stageAhead(); await drain(); await sleep(name === 'camp 1' ? 2500 : 250); await roadKept(); const r = await steady(() => frameCost(8), BUDGET.find); if (r !== true) bad.push(name + ': ' + r); }
      Object.assign(room, keep); return !bad.length || bad.join('; '); });
  }

  /** What is made ready ahead and how much is kept: it has been to every place by the time it weighs the canvases. */
  async function perfChecks(step) {
    await step('village: a tap in a window leaves the map alone and changes only what is another in the window', async () => {
      await DEV.toVillage({ best: 3 }); const world = $('#vworld'), bad = []; gotoEmbark(); await sleep(300);
      const all = $('#modal-root').querySelectorAll('*').length;
      const taps = { 'another slot': () => pickSlot(1), 'one more food': () => adjProv('food', 1), 'nothing new': () => render() };
      for (const [name, tap] of Object.entries(taps)) { let n = { map: 0, win: 0 };
        const began = await calls(['villageWalkers'], async () => { n = await rebuilt(tap); });
        if (began.villageWalkers) bad.push(`${name}: the people of the village started over`);
        if (n.map) bad.push(`${name}: ${n.map} boxes of the map built anew`);
        if (n.win > all / 4) bad.push(`${name}: ${n.win} of the ${all} boxes of the window built anew`); }
      if ($('#vworld') !== world) bad.push('the village was built anew');
      closeModal(); return !bad.length || bad.join('; '); });
    await step('figure press: the hero page has one live figure, it breathes, and its loop ends when it is not seen', async () => {
      await DEV.toVillage({ best: 3 }); if (!pressOn()) return true; const grown = PGL.grown, st = settings(), ids = G.roster.map(h => h.id), pic = window.picOf;
      window.picOf = () => null; // the still painting on file:// would forbid looking at the canvas
      const drawn = async (ms = 700) => (await calls(['heroFigDraw'], () => sleep(ms))).heroFigDraw || 0;
      const live = async () => { if (!await waitFor(() => HFIG.seen && heroFigReady(CLASSES[heroById(HFIG.id).cls].img), 15000)) return 'never ready';
        await sleep(100); const a = inkOf(HFIG.cv), n = await drawn(), b = inkOf(HFIG.cv);
        return a.ink < .05 ? 'nothing drawn' : a.sum === b.sum ? 'does not breathe' : n < 2 || n > 17 ? n + ' drawings in 0.7 s' : ''; };
      const still = async (what, go) => { go(); await sleep(250); const n = await drawn(400); return n ? `${what}: still drawn, ${n} times in 0.4 s` : ''; };
      const open = async () => { heroDetail(ids[0]); return live(); };
      try {
        let bad = await open(); if (bad) return bad; if (document.querySelectorAll('.hp-fig').length !== 1) return 'not one figure';
        const cv = HFIG.cv; heroDetail(ids[0], 'again'); if (HFIG.cv !== cv || inkOf(cv).ink < .05) return 'a redraw of the page lost the figure';
        let rest = false; const asked = new Set(), sprite = window.drawSprite; window.drawSprite = (g, src, x, y, h, o) => { asked.add(PSLOT.get(o.slot).fig.w === o.fig.w ? 'own' : 'another'); return sprite(g, src, x, y, h, o); };
        try { for (let i = 0; i < 4; i++) { heroStep(1); await sleep(400); const f = [...PSLOT.values()][0].fig;
          rest = rest || PSLOT.size !== 1 || PSHEET.g.getImageData(f.x + f.w, f.y, 40, f.H).data.some(v => v); } } finally { window.drawSprite = sprite; }
        if (asked.has('another') || !asked.has('own')) return 'stepping: ' + ([...asked].join(', ') || 'nobody') + ' drawn';
        if (rest) return 'something of the hero before is left beside the figure';
        heroStep(1); bad = await live(); if (bad) return 'the next hero: ' + bad; if (HFIG.id === ids[0]) return 'the figure is still the first hero';
        const box = $('#modal-root .ros-detail'), pad = document.createElement('div'); pad.style.height = '3000px'; box.append(pad);
        const roll = to => { for (let e = box; e && e.id !== 'modal-root'; e = e.parentElement) e.scrollTop = to; };
        bad = await still('scrolled away', () => roll(2500)); if (bad) return bad; roll(0); bad = await live(); if (bad) return 'scrolled back: ' + bad;
        bad = await still('window closed', closeModal) || await open() || await still('reduced motion', () => { st.motion = true; heroDetail(ids[0], 'again'); });
        if (bad) return bad; if (inkOf(HFIG.cv).ink < .05) return 'reduced motion: no hero';
        st.motion = false; bad = await open(); if (bad) return 'motion on again: ' + bad;
      } finally { st.motion = false; window.picOf = pic; closeModal(); }
      return PGL.grown === grown || 'the canvas of the press grew'; });
    await step('figure press: a hero window over the road breathes as evenly as in the village', async () => {
      await DEV.toExterior({}); if (!pressOn()) return true; expHeroOpen(partyHeroes()[1].id); if (!await waitFor(() => HFIG.seen, 15000)) return 'no figure';
      const sig = () => { const k = [...PSLOT.keys()].find(q => q.startsWith('page:')); return k && PSLOT.get(k).sig; };
      await waitFor(sig, 8000); await sleep(1500); const draw = window.heroFigDraw; let n = 0, moved = 0, was = sig();
      window.heroFigDraw = () => { const r = draw(), now = sig(); n++; if (now !== was) moved++; was = now; return r; };
      try { await sleep(2500); } finally { window.heroFigDraw = draw; closeModal(); }
      return n > 3 && moved > n * .7 || `${moved} poses in ${n} drawings`; });
    await step('made ready ahead: the camp a party sets out from is painted while it packs', async () => {
      await DEV.toVillage({ best: 4 }); UI.party = G.roster.slice(0, 4).map(h => h.id); gotoEmbark(); UI.mission = 'exterior';
      CAMP_BAKE.clear(); _departAt = ''; pickStart(4); const stuck = await drain(); if (stuck) return stuck;
      const late = AHEAD.late; AHEAD.missed.length = 0; startExpedition(); await sleep(900);
      if (UI.screen !== 'expedition' || EXP.startCamp !== 4) return 'the party did not set out from camp 4';
      return AHEAD.late === late || `${AHEAD.late - late} painted in view ${AHEAD.missed}`; });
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
    await step('upright phone: a fight, a new stretch of country, the way up the summit: never a crowd of shapes in one frame', async () => {
      await DEV.toExterior({}); hideGuide(); if (await drain()) return 'never ready';
      const fight = await crowd(async () => { DEV_ACTS.ambush(); await waitFor(() => EXP.combat, 15000); }); if (fight) return 'ambush: ' + fight;
      await DEV.toExterior({ depth: '3' }); hideGuide(); if (await drain()) return 'never ready';
      const land = await crowd(() => { EXP.depth = 4; }); if (land) return 'the next region: ' + land;
      await DEV.toExplore({ mission: 'storm' }); hideGuide(); const to = EXP.map.adj[EXP.room][0]; EXP.storm = TUNE.summit.stormHard - 1; // into the blizzard, where a fight waits
      Object.assign(EXP.map.rooms[to], { type: 'battle', cleared: false }); stageAhead(); if (await drain()) return 'never ready'; AHEAD.missed.length = 0;
      const up = await crowd(async () => { void moveToRoom(to); await waitFor(() => EXP.combat, 30000); });
      return up ? 'summit: ' + up : summitBand() !== 2 ? 'nothing tested: band ' + summitBand() : !AHEAD.missed.length || 'painted in view: ' + AHEAD.missed; });
    await step('Continue: the saved game is made ready while the title shows, and opens without a word of painting left', async () => {
      await DEV.toExterior({ camp: '1' }); hideGuide(); save(); exitToTitle(); canvasesLost(); AHEAD.q.length = 0; const grown = PGL.grown;
      savedAhead(); if (G || EXP) return 'the save stayed open behind the title'; const stuck = await drain(); if (stuck) return stuck;
      const late = AHEAD.late; AHEAD.missed.length = 0; const n = await crowd(() => { continueGame(); hideGuide(); });
      if (n) return n; if (UI.screen !== 'expedition') return 'on ' + UI.screen; if (AHEAD.missed.length) return 'painted in view: ' + AHEAD.missed;
      return AHEAD.late > late ? `${AHEAD.late - late} not ready` : PGL.grown === grown || 'the canvas of the press grew: everything waits for the graphics chip'; });
    await step('home: the village is painted while the summary is read, and its ground asks nothing of the campaign tree by tree', async () => {
      await waitFor(() => vSnowReady(), 8000); await DEV.toExplore({}); villageTerrainLost(); finishExpedition(true);
      const n = await calls(['worksCleared', 'villageData'], async () => { await drain(); }); if (AHEAD.q.length) return 'never ready';
      if (n.worksCleared > 40 || n.villageData > 400) return `the ground asked for the campaign's state ${JSON.stringify(n)}`;
      const m = await calls(['villageDrawTerrain'], () => { returnToVillage(); });
      return UI.screen !== 'hub' ? 'not home: ' + UI.screen : !m.villageDrawTerrain || 'the ground was painted again on arrival'; });
    await step('the summary: the stage under it rests, and is drawn again for the next trip', async () => {
      await DEV.toExplore({}); finishExpedition(true); if ($('#summary').hidden) return 'no summary'; await sleep(700);
      const n = await calls(['stageDpr'], () => sleep(300)); if (n.stageDpr) return `drawn ${n.stageDpr} times under the summary`;
      returnToVillage(); await DEV.toExplore({}); const m = await calls(['stageDpr'], () => sleep(500));
      return m.stageDpr > 0 || 'the stage stays still on the next trip'; });
    await step('a worksite: its ground is painted beside the village, not in the frame of the tap', async () => {
      await DEV.toVillage({ best: '3' }); await waitFor(() => vSnowReady(), 8000); render(); await drain(); G.gold = 9000;
      const id = Object.keys(TUNE.works.sites).find(i => !worksBuildWhy(i)); if (!id) return 'nothing to build';
      villageBuildOn(true); villagePick(id); await drain(); const old = $('.vterrain'), key = _vTer.key; worksPlot(worksFreePlots()[0]);
      if (!villageJob()) return 'not built'; if ($('.vterrain') !== old || _vTer.key !== key) return 'the whole ground was painted at once';
      if (!await DEV.waitWork(() => $('.vterrain') !== old)) return 'the new ground never came';
      const fits = _vTer.key === villageTerrainKey(villageGeo()) && $('.vterrain') === _vTer.cv;
      return fits && $$('.vterrain').length === 1 || 'not the ground of this village'; });
    await step('a long road: only the ground in view is painted at once, in sheets of one size however many camps there are', async () => {
      const seen = async best => { await DEV.toVillage({ best }); await waitFor(() => vSnowReady() && vLandsReady(), 8000); await drain();
        const m = $('#vmap'); m.scrollTop = m.scrollLeft = 0; UI.vScroll = [0, 0]; villageTerrainLost(); renderVillage(); const T = _vTer, at = T.sheets.filter(s => s.done).length;
        const big = Math.max(...$$('.vterrain canvas').map(c => T.geo.portrait ? c.height : c.width)); await drain();
        if (AHEAD.q.length || T.sheets.some(s => !s.done) || $$('.vterrain canvas').length !== T.sheets.length) return best + ': the rest never came';
        return { at, big, all: T.sheets.length }; };
      const a = await seen('6'), b = await seen('36'); if (typeof a === 'string') return a; if (typeof b === 'string') return b;
      if (b.all <= a.all || b.at === b.all) return 'nothing tested: ' + JSON.stringify([a, b]);
      return b.at <= a.at && b.big <= VGROUND.sheet * 1.5 + 9 || 'a longer road paints more at once: ' + JSON.stringify([a, b]); });
    await step('people who walk: their strip of poses is a painted picture, never a drawing the graphics chip has to follow', async () => {
      await DEV.toVillage({ best: '3' }); G.stats.expeditions = 1; UI.vReturn = G.roster.slice(0, 2).map(h => h.id); _vPage = null; render();
      const all = () => $$('#vworld [data-walk]'), got = e => /^url\("blob:/.test(e.style.backgroundImage); if (all().length < 2) return 'nobody walks';
      if (all().some(e => /svg/.test(e.style.backgroundImage))) return 'a drawing on the map';
      if (!await waitFor(() => all().length && all().every(got), 8000)) return 'the strips never came';
      const im = new Image(); im.src = all()[0].style.backgroundImage.slice(5, -2); await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
      const w = im.width / VF_POSES, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let k = 0; k < VF_POSES; k++) { let n = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < w; x++) if (d[(y * c.width + k * w + x) * 4 + 3] > 200) n++;
        if (n < w * c.height * .08) return `pose ${k} is empty`; }
      return w >= villageGeo().cs * .4 * 56 / 38 * Math.min(3, devicePixelRatio) || `blurred: a pose of ${w} px`; });
    await step('frame budget: a room and a fight, and the memory of all canvases', async () => {
      const m = MISSIONS.find(x => x.id !== 'exterior').id; await DEV.toExplore({ mission: m }); await sleep(900); await drain();
      const room = await steady(() => frameCost(), BUDGET.room); if (room !== true) return 'room: ' + room;
      await toCombat({ mission: m }); await sleep(1500); const fight = await steady(() => frameCost(), BUDGET.fight); if (fight !== true) return 'fight: ' + fight;
      // the dearest moment of a fight: every foe struck by another element at once, all their light, flames and marks on the stage
      const s = scene(); EXP.combat.enemies.forEach((u, i) => fxAura(['fire', 'ice', 'poison', 'dread'][i % 4], u, 1)); s.auras.forEach(a => { a.max = 60; a.t = .5; });
      const spells = await steady(() => frameCost(), BUDGET.fight); const lit = (s._fxL || []).length; s.auras.length = 0; if (spells !== true) return 'spells: ' + spells;
      if (!lit) return 'the spells gave no light';
      await drain(); await swept(); const mb = canvasMB(); return mb < BUDGET.memory || `canvases hold ${mb.toFixed(0)} MB > ${BUDGET.memory} (docs/PERFORMANCE.md)`; });
  }

  /** The other half: the stage from frame to frame. */
  async function perfStage(step) {
    await step('portraits: small copies, one for every hero', async () => {
      for (const c of Object.keys(CLASSES)) { const d = document.createElement('div'); d.innerHTML = portraitHTML(c); const im = d.querySelector('img');
        try { await im.decode(); } catch (e) { return c + ' has none: python dev/make_portraits.py'; }
        if (im.naturalHeight > 330) return `${c}: ${im.naturalHeight} px high`; }
      return true; });
    await step('frame budget: the road, standing and walking', async () => {
      await DEV.toExterior({}); await sleep(300); await drain(); if (!await roadKept()) return 'standing: the backdrop is never kept';
      const rest = await steady(() => frameCost(), BUDGET.road); if (rest !== true) return 'standing: ' + rest;
      const walk = await steady(walkCost, BUDGET.walk); if (walk !== true) return 'walking: ' + walk;
      EXP.depth = 9; await sleep(300); const deep = await steady(() => { storm(); return walkCost(); }, BUDGET.walk); return deep === true || 'walking in a storm: ' + deep; });
    await step('the road map: painted ahead from pictures kept ready, never from an image file', async () => {
      await DEV.toExterior({ camp: '2' }); if (!await waitFor(() => campPic() && vSnowReady(), 8000)) return 'the pictures never came';
      await drain(); _roadLand.key = ''; AHEAD.q.length = 0; const files = await filesDrawn(async () => { roadMapAhead(); await drain(); });
      return !_roadLand.key ? 'no map was painted' : !files.length || 'drawn from the file: ' + files; });
    await step('the map of a house, a mine, a prison and the summit: painted ahead, and no room lies on another', async () => {
      const bad = []; for (const mission of ['long', 'level13', 'bridewell', 'krakonos']) { await DEV.toExplore({ mission }); await waitFor(() => vSnowReady(), 8000);
        await drain(); _plan.key = ''; planMapAhead(); await drain(); if (_plan.key !== planKey()) bad.push(mission + ': no map was painted'); const land = _plan.land;
        scene().mapOpen = true; renderMinimap(); if (_plan.land !== land) bad.push(mission + ': painted again when it was opened');
        const at = $$('#minimap .plan-stop').map(b => b.getBoundingClientRect()), lies = at.some((a, i) => at.some((b, j) => j < i && a.left < b.right - 1 && b.left < a.right - 1
          && a.top < b.bottom - 1 && b.top < a.bottom - 1)); if (at.length !== EXP.map.rooms.length || lies) bad.push(`${mission}: ${at.length} rooms${lies ? ', one on another' : ''}`);
        EXP.combat = /** @type {any} */ ({}); renderMinimap(); const ways = $$('#minimap [data-act="mapMove"]').length; EXP.combat = null; if (ways) bad.push(mission + ': ways on in a fight');
        scene().mapOpen = false; renderMinimap(); }
      return !bad.length || bad.join('; '); });
    await step('at rest: the dark is laid anew only a few times a second, and the figures breathe at their own pace', async () => {
      await DEV.toExterior({}); await sleep(1500); await drain(); await sleep(400); const t = performance.now(), dark = new Set(), f0 = PRESS.frame;
      while (performance.now() - t < 1500) { dark.add(VEIL.at); await sleep(8); } const sec = (performance.now() - t) / 1000;
      return dark.size / sec < 15 || `the dark ${(dark.size / sec).toFixed(0)} times a second (figures: ${PRESS.frame - f0} frames)`; });
    await step('the party stops: the backdrop is kept one piece at a time, never all in one frame', async () => {
      await DEV.toExterior({}); const real = window.stillPaint, big = /** @type {Record<number,string[]>} */ ({}), s = scene();
      window.stillPaint = (q, ...a) => { const n = [...STILLS].find(e => e[1] === q); if (q.w * q.h > VW * 140) (big[STILL.frame] = big[STILL.frame] || []).push(n ? n[0] : '?');
        return real(q, ...a); };
      s.camX += 333; await sleep(60); const on = await waitFor(() => bgKept('road'), 6000); window.stillPaint = real; const at = Object.keys(big).map(Number);
      if (!on) return 'never kept'; if (at.length < 4) return 'nothing to see: ' + JSON.stringify(big);
      const crowd = at.find(f => big[f].length > 1 || big[f + 1]); return crowd === undefined || `frame ${crowd}: ${big[crowd]}, then ${big[crowd + 1] || '-'}`; });
    await step('after a fight or a decision the background comes forward again: nothing of it is painted anew', async () => {
      const bad = []; for (const [name, go] of /** @type {[string, () => Promise<any>][]} */ ([['road', () => DEV.toExterior({})], ['summit', () => DEV.toExplore({ mission: 'steps' })]])) {
        await go(); hideGuide(); await sleep(300); await drain(); delete BG_READY[name]; if (!await waitFor(() => bgKept(name), 8000)) return name + ': never kept';
        const s = scene(), real = window.stillPaint, seen = new Set(); let lost = 0, n = 0, ds = window.drawScene; s.bgBlur = 1;
        window.stillPaint = (q, ...a) => { const e = [...STILLS].find(x => x[1] === q); if (e && e[0].startsWith(name + '.')) seen.add(e[0]); return real(q, ...a); };
        window.drawScene = function (...a) { const r = ds.apply(this, a); n++; if (!bgKept(name)) lost++; return r; };
        await waitFor(() => s.bgBlur === 0, 8000); await sleep(300); window.stillPaint = real; window.drawScene = ds;
        if (s.bgBlur !== 0 || n < 10) bad.push(`${name}: nothing tested`); if (lost || seen.size) bad.push(`${name}: ${lost} of ${n} frames without it, painted ${[...seen]}`); }
      return !bad.length || bad.join('; '); });
    await step('upright phone: a fight stands on the very picture the party walks on, from the walk before it to the walk after it', async () => {
      const W = /** @type {any} */ (window), bad = [], real = W.drawScene;
      const places = /** @type {[string, () => Promise<any>][]} */ ([['road', () => DEV.toExterior({ depth: '3' })], ['room', () => DEV.toExplore({})],
        ['summit', () => DEV.toExplore({ mission: 'steps' })]]);
      for (const [name, go] of places) { await go(); hideGuide(); if (!PORTRAIT) return true; // checked with --phone (npm run verify does)
        const seen = new Set(), s = scene(); let before = 0, fight = 0, after = 0; Object.assign(EXP.map.rooms[EXP.room], { type: 'battle', cleared: false });
        await waitFor(() => !s.busy, 4000); await sleep(500);
        // a player's pictures come while the party packs; the test jumps in without them, and the room is painted again once when they are here
        if (name === 'room' && !await waitFor(() => intRoomArt(EXP.room, intBackId(EXP.room)).kit, 9000)) bad.push('room: its furniture never came');
        await sleep(300);
        W.drawScene = (...a) => { const r = real(...a); seen.add(RESTS[name]); if (EXP.combat) fight++; else if (fight) after++; else before++; return r; };
        try { await waitFor(() => before > 3, 4000); enterRoomCombat(); await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 20000); await sleep(300);
          DEV_ACTS.win(); await waitFor(() => fight && !EXP.combat && !s.busy, 20000); await waitFor(() => after > 5, 4000); } finally { W.drawScene = real; }
        if (before < 3 || fight < 3 || after < 3) bad.push(`${name}: nothing tested (${before}, ${fight}, ${after} frames)`);
        if (seen.size !== 1) bad.push(`${name}: painted for ${seen.size} different states: ${[...seen].slice(0, 2).join(' then ')}`); }
      return !bad.length || bad.join('; '); });
    await step('upright phone: furniture whose picture comes in the middle of a fight waits for its end', async () => {
      await DEV.toExplore({}); hideGuide(); if (!PORTRAIT) return true; // checked with --phone (npm run verify does)
      const W = /** @type {any} */ (window), real = W.inkPic, art = () => intRoomArt(EXP.room, intBackId(EXP.room)), s = scene(); W.inkPic = g => g === 'hall' ? null : real(g);
      try { Object.assign(EXP.map.rooms[EXP.room], { type: 'battle', cleared: false }); await waitFor(() => !s.busy, 4000); await sleep(300); enterRoomCombat();
        if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 20000)) return 'no fight'; await sleep(300); } finally { W.inkPic = real; }
      const was = RESTS.room, plain = !art().kit; if (!await waitFor(() => inkPic('hall'), 9000)) return 'the picture never came'; stillsAgain(); await sleep(1200);
      const same = RESTS.room === was && !art().kit; DEV_ACTS.win(); await waitFor(() => !EXP.combat && !s.busy, 20000); const then = await waitFor(() => art().kit, 9000);
      return (plain && same && !!then) || JSON.stringify({ plain, same, then: !!then, was, is: RESTS.room }); });
    await step('made ready ahead: a slow phone gets on with it too, a smooth one is not disturbed', async () => {
      const keep = { ...AHEAD }, run = frame => { Object.assign(AHEAD, { share: 4, beat: 17, busy: 17, last: 0, did: 0, hush: 0 }); let t = 1000;
        for (let i = 0; i < 400; i++) { const work = i % 4 > 1; if (work) AHEAD.did = 1; aheadPace(t += frame(i, work)); } return +AHEAD.share.toFixed(1); };
      const got = { smooth: run(() => 16.7), slow: run(i => i % 3 ? 40 : 90), heavy: run((i, work) => work ? 33 : 16.7) }; Object.assign(AHEAD, keep);
      return (got.smooth >= 7 && got.slow >= 4 && got.heavy <= 3 && got.heavy >= 2) || JSON.stringify(got); });
    await step('stats of the dev menu: they name the work of a frame and leave nothing behind', async () => {
      await DEV.toExterior({}); const was = window.drawScene, make = document.createElement, wall = /** @type {any} */ (window).__clockReal; let took = 0;
      // The report reads the browser's own frame times. By the tests' clock, four times as fast, 250 ms of work were a frame of 62: no stutter on a busy computer.
      wall(true); dstatOn(true); await sleep(700);
      const real = window.updateHUD; try { DSTAT_WORK.drawRain = () => 'a test'; /** @type {any} */ (window).drawRain = () => { const t = performance.now(); while (performance.now() < t + 250); took = performance.now() - t; };
        dstatWrap('drawRain', DSTAT_WORK.drawRain); requestAnimationFrame(() => /** @type {any} */ (window).drawRain());
        // its books are closed by the next frame; on a busy computer that one has begun already, and the work stands under 'frame before'
        const seen = () => waitFor(() => DSTAT.hits.some(h => [...h.notes, ...h.before].some(x => x[0] === 'a test')), 9000); await seen(); await sleep(600);
        // the list of the worst, not the table above it, which counts stutters: 'a test 1'
        const text = dstatReport(), told = +(/ a test (\d+)/.exec(text.slice(text.indexOf('WORST'))) || [])[1]; if (!(Math.abs(told - took) < 20)) return `the slow frame of ${took.toFixed(0)} ms is not told: ` + text.slice(0, 900);
        const slow = async (first = () => {}) => { requestAnimationFrame(() => { first(); /** @type {any} */ (window).drawRain(); }); await sleep(600); };
        dstatReset(); await slow(() => $('#hud-title').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await seen();
        if (!/depth \d+, \d\.\d s after #hud-title/.test(dstatReport())) return 'the touch before a stutter is not told: ' + dstatReport().slice(0, 900);
        dstatReset(); DEVM.open = true; await slow(); DEVM.open = false; if (DSTAT.hits.length) return 'the drawer of the dev menu counts as the game';
        if (!/fps/.test($('#dev-stats').textContent)) return 'nothing on screen'; if (!/\nSOUND: /.test(text) || !DSND.timer) return 'no word about the sound'; if (window.updateHUD === DSTAT.back.updateHUD) return 'not wrapped: ' + !!real;
      } finally { DEVM.open = false; dstatOn(false); wall(false); delete DSTAT_WORK.drawRain; delete /** @type {any} */ (window).drawRain; }
      return window.drawScene === was && !DSND.timer && !DSND.back.sfxPlay && document.createElement === make && !$('#dev-stats') || 'something stayed behind'; });
    await step('village at rest: only the compositor works', async () => {
      await DEV.toVillage({ best: '3', up: '2' }); const bad = await villageWork(); return !bad.length || bad.slice(0, 4).join('; '); });
    await step('pace keeper: slow frames cost sharpness, calm ones give it back, a capped frame rate changes nothing', () => {
      const fill = () => [30, 24, 17][QUAL.step]; // a phone short of fill rate
      const a = paceRun(...times(7, fill)); if (a.slice(-1) !== '2') return 'slow phone: ' + a;
      const b = paceRun(30, 30, 17, ...times(31, 16.7)); if (b.slice(-1) !== '0') return 'calm again: ' + b;
      const c = paceRun(...times(200, 33.3)); if (c.slice(-1) !== '0' || c.split('01').length > 3) return 'capped at 30: ' + c;
      const e = paceRun(...Array(6).fill([27, 16.7]).flat()); if (!/[12]/.test(e)) return 'slow only while walking: ' + e;
      const g = paceRun(...Array(8).fill([33, 16.7, 33, 16.7, 16.7])); if (!/[12]/.test(g)) return 'two of five frames late: ' + g;
      const s = scene(), scr = UI.screen, w = s.walking; let h; UI.screen = 'expedition'; s.walking = 1;
      try { h = paceRun(...times(7, fill)); } finally { s.walking = w; UI.screen = scr; }
      if (h !== '0000000') return 'another sharpness in the middle of a walk: ' + h;
      const d = paceRun(...times(20, 16.7)); return d === '0'.repeat(20) || 'fast phone: ' + d;
    });
    await step('an even pace: every second beat of a fast screen is drawn, every beat of a slow one', () => {
      const keep = structuredClone(EVEN), off = QUAL.off, s = scene(), w = s.walking; QUAL.off = false; let t = 5000;
      /** Beats of these lengths; the gaps between the pictures drawn in the second half of them. */
      const run = (half, walking, beats) => { Object.assign(EVEN, { half, last: t, drawn: 0, beat: 16.7, gaps: [], bad: 0 }); s.walking = walking; const at = [];
        beats.forEach((ms, i) => { if (stageBeat(t += ms) && i > beats.length / 2) at.push(t); }); return [...new Set(at.slice(1).map((v, i) => (v - at[i]).toFixed(1)))].sort().join(); };
      const all = ms => Array(400).fill(ms), jerky = Array.from({ length: 800 }, (_, i) => i % 3 ? 8.3 : 16.6);
      try { const got = { '120 on a phone': [run(true, 1, all(8.3)), '16.6'], '60 on a phone': [run(true, 1, all(16.7)), '16.7'], '90 on a phone': [run(true, 1, all(11.1)), '11.1'],
        '144 on a computer': [run(false, 1, all(6.9)), '6.9'], 'uneven walks on a computer': [run(false, 1, jerky), '16.6'] };
        for (const [k, [is, want]] of Object.entries(got)) if (is !== want) return `${k}: ${is}, not ${want}`; return true;
      } finally { Object.assign(EVEN, keep); QUAL.off = off; s.walking = w; } });
    await step('figure press: heroes are posed live on the GPU, breathe, and come back after a lost context', async () => {
      const C = await toCombat({ enemies: 'hound,servant' }); if (!pressOn()) return true;
      const up = () => heroSlots(C).every(s => s && s.fig);
      if (!await waitFor(up, 20000)) return 'not every hero was pressed: ' + heroSlots(C).map(s => !!(s && s.fig));
      const a = heroSlots(C).map(s => inkOf(placeOf(s.fig))), thin = a.findIndex(x => x.ink < .06 || x.ink > .8);
      if (thin >= 0) return `hero ${thin} fills ${a[thin].ink.toFixed(2)} of its canvas`;
      await sleep(900); const b = heroSlots(C).map(s => inkOf(placeOf(s.fig)));
      if (a.every((x, i) => x.sum === b[i].sum)) return 'nobody moved in a second';
      pressLost(); if (PATLAS.size) return 'part textures kept after a lost context';
      if (!await waitFor(() => heroSlots(C).every(s => s && s.fig && s.sig), 20000)) return 'not pressed again after a lost context';
      if (PGL.grown) return `the canvas of the press grew ${PGL.grown} times: each time everything waits for the graphics chip (pressRoom)`;
      return PATLAS.size <= PRESS_KEEP || 'part textures kept: ' + PATLAS.size;
    });
  }
  Object.assign(DEV, { perfChecks, perfStage, perfFinds });
})(window.DEV);
