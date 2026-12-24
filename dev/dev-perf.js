/* The Hollow Estate: the speed test for a real phone (?perf=1, or "Speed test" in the developer menu's title page).
   Plays the game's heaviest scenes for a few seconds each and lists how smoothly this very phone drew them, at full quality (the
   safety net of js/scene-pace.js is off here). Nothing is sent anywhere. Loaded after dev/dev-core.js, before js/core.js, so the
   scenes play on a storage of their own: the player's campaign and settings are neither read nor touched. */
'use strict';
(function (DEV) {
  if (!DEV.q.has('perf')) return;
  { /* the page's own storage, empty and gone with the page */
    const real = window.localStorage, P = Storage.prototype, mem = new Map(), was = { get: P.getItem, set: P.setItem, del: P.removeItem, clear: P.clear };
    P.getItem = function (k) { return this === real ? mem.get(String(k)) ?? null : was.get.call(this, k); };
    P.setItem = function (k, v) { if (this === real) mem.set(String(k), String(v)); else was.set.call(this, k, v); };
    P.removeItem = function (k) { if (this === real) mem.delete(String(k)); else was.del.call(this, k); };
    P.clear = function () { if (this === real) mem.clear(); else was.clear.call(this); };
  }
  const { sleep, waitFor } = DEV;
  /** [name, fixture, its parameters, what happens meanwhile, seconds] */
  const walk = async () => { await moveToRoom(EXP.map.adj[EXP.room][0]); };
  /** The whole village slides past, there and back, as under a finger. */
  const pan = () => new Promise(done => { const m = $('#vmap'), t0 = performance.now(), down = m.scrollHeight - m.clientHeight, side = m.scrollWidth - m.clientWidth;
    const go = now => { const k = (1 - Math.cos((now - t0) / 4000 * 6.283)) / 2; m.scrollTop = down * k; m.scrollLeft = side * k;
      if (now - t0 < 4000) requestAnimationFrame(go); else done(0); }; requestAnimationFrame(go); });
  /** Two foes strike, one after another: lunges, sparks, numbers, a jolt. */
  const blows = async () => { const C = EXP.combat; C.heroes.forEach(h => { h.maxHp = h.hp = 300; });
    for (const u of C.enemies.slice(0, 2)) { C.queue = [C.heroes[0].uid]; C.activeUid = u.uid; C.phase = 'anim'; enemyAct(u);
      await waitFor(() => !EXP.combat || C.phase === 'player', 8000); } };
  /** @type {[string,string,object,(()=>Promise<any>)|null][]} */
  const SCENES = [['Village', 'village', {}, null], ['Village, sliding past', 'village', {}, pan], ['Road, standing', 'exterior', { depth: '1' }, null],
    ['Road, walking', 'exterior', { depth: '1' }, walk], ['High road in a storm', 'exterior', { start: '5', depth: '9' }, walk], ['Camp', 'exterior', { camp: '2' }, null],
    ['Fight on the road', 'exterior', { depth: '2', road: 'ambush' }, blows], ['Estate, walking', 'explore', {}, walk],
    ['Fight in the estate', 'combat', { enemies: 'hound,servant,ghoul,doll' }, blows], ['Mine', 'explore', { mission: 'adit' }, walk],
    ['Summit', 'explore', { mission: 'steps' }, walk]];

  /** Watch the pictures until `act` is over (at least 3 s, at most 9). */
  async function watch(act) { const at = []; let own = 0, on = true; const draw = window.drawScene, stage = UI.screen === 'expedition';
    const seen = now => { if (!on) return; if (!stage) at.push(now); requestAnimationFrame(seen); };
    if (stage) window.drawScene = (t, dt) => { at.push(t * 1000); const t0 = performance.now(); draw(t, dt); own += performance.now() - t0; }; // t: the refresh's own time
    requestAnimationFrame(seen); const t0 = performance.now();
    if (act) await Promise.race([act(), sleep(9000)]); if (performance.now() - t0 < 3000) await sleep(3000 - performance.now() + t0);
    on = false; window.drawScene = draw;
    const gaps = at.slice(1).map((x, i) => x - at[i]).sort((a, b) => a - b), n = Math.max(1, gaps.length), sum = gaps.reduce((a, b) => a + b, 0) || 1;
    return { fps: n / sum * 1000, late: gaps.filter(g => g > 25).length / n, slow: gaps[Math.floor(n * .95)] || 0, worst: gaps[n - 1] || 0, own: own / n }; }

  const verdict = r => r.late < .05 ? ['smooth', '#8fd08a'] : r.late < .2 ? ['small hitches', '#e8c46a'] : ['lags', '#ee7b62'];
  const rows = [];
  const panel = document.createElement('div'); let note = '';
  function show(done) { const cell = (t, s = '') => `<td style="padding:5px 8px;text-align:right;white-space:nowrap;${s}">${t}</td>`;
    panel.style.cssText = done || !rows.length && !note ? 'position:fixed;inset:0;z-index:99999;overflow:auto;padding:24px 14px;background:#0b0f17;color:#e9e2d2;font:15px/1.45 sans-serif'
      : 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99999;padding:3px 12px;border-radius:9px;background:#0b0f17;color:#e9e2d2;font:13px sans-serif;pointer-events:none';
    if (!done) { panel.innerHTML = note || `<h2 style="margin:0 0 8px">Speed test</h2><p>Plays ${SCENES.length} scenes by itself, about two minutes. Hold the phone the way you play and do not touch it meanwhile.
      Your saved game is not touched and nothing is sent anywhere.</p><br>${uiBtn({ label: 'Start', act: 'perfStart', tone: 'primary' })}`; return; }
    panel.innerHTML = `<h2 style="margin:0 0 4px">Speed test</h2><p style="margin:0 0 10px;opacity:.75">${phone()}</p>
      <table style="border-collapse:collapse"><tr style="opacity:.7"><td style="padding:5px 8px">Scene</td>${['pictures / s', 'late', 'longest', 'own code', ''].map(t => cell(t)).join('')}</tr>
      ${rows.map(([n, r]) => { const [w, c] = verdict(r); return `<tr style="border-top:1px solid #2a3240"><td style="padding:5px 8px">${n}</td>${cell(r.fps.toFixed(0))}${cell((r.late * 100).toFixed(0) + ' %')
        }${cell(r.worst.toFixed(0) + ' ms')}${cell(r.own ? r.own.toFixed(1) + ' ms' : '–')}${cell(w, 'color:' + c)}</tr>`; }).join('')}</table>
      <p style="margin:10px 0 14px;opacity:.75">Late: the picture came more than 25 ms after the one before (60 a second means one every 17 ms).</p>
      ${uiBtn({ label: 'Copy the results', act: 'perfCopy', tone: 'primary' })} ${uiBtn({ label: 'Back to the game', act: 'perfLeave' })}<textarea readonly style="display:none;width:100%;height:12em;margin-top:10px"></textarea>`; }
  const phone = () => `${innerWidth} × ${innerHeight}, ${devicePixelRatio} pixels per point · ${hz} refreshes a second · ${navigator.userAgent.replace(/^Mozilla\S+ /, '')}`;
  const text = () => [phone(), ...rows.map(([n, r]) => `${n}: ${r.fps.toFixed(0)}/s, late ${(r.late * 100).toFixed(0)} %, 95 % under ${r.slow.toFixed(0)} ms, longest ${r.worst.toFixed(0)} ms, own code ${r.own.toFixed(1)} ms`)].join('\n');

  let hz = 60;
  /** Everybody on stage is drawn and the first pictures are over. */
  const settled = async () => { await sleep(1200); if (UI.screen === 'expedition') await waitFor(() => !figQ.some(q => figStage.has(q.p.name)) && [...figStage].every(n => PUPPETS[n].kind), 15000); await sleep(800); };
  async function run() { const ms = []; await new Promise(done => { let last = 0; const f = now => { if (last) ms.push(now - last); last = now; if (ms.length < 40) requestAnimationFrame(f); else done(0); }; requestAnimationFrame(f); });
    hz = Math.round(1000 / ms.sort((a, b) => a - b)[20]);
    const only = (DEV.q.get('scenes') || '').toLowerCase().split(',').filter(Boolean), list = SCENES.filter(([n]) => !only.length || only.some(o => n.toLowerCase().includes(o)));
    for (const [name, fixture, p, act] of list) { note = `${rows.length + 1} / ${list.length} · ${name}`; show(false);
      try { await DEV.runFixture(fixture, p); await settled(); rows.push([name, await watch(act)]); } catch (e) { DEV.pageErrors.push(name + ': ' + e); } }
    show(true); /** @type {any} */ (window).__perf = { hz, rows, errors: DEV.pageErrors }; }
  async function copy() { const t = panel.querySelector('textarea'); t.value = text(); t.style.display = 'block'; t.select();
    try { await navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } }

  window.addEventListener('load', () => { document.body.appendChild(panel); registerFns({ perfStart: () => { run(); }, perfCopy: copy, perfLeave: () => { location.search = ''; } });
    if (DEV.q.get('perf') === 'go') run(); else show(false); });
})(/** @type {any} */ (window).DEV);
