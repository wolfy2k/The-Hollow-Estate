/* The Hollow Estate: differential canvas render test (?compare=drawBG,drawDoors | all).
   Runs OLD functions from dev/baseline.js (built by tools/baseline.mjs) side-by-side with NEW functions
   on identical state, time and seed, verifying pixel-identical output over http://. */
'use strict';
(function (DEV) {
  const { reseed, toExplore, toCombat } = DEV;

  /** Render one frame from a fixed state/time/seed and return its pixels (needs an untainted canvas: http://). */
  function snap(dt = 0) {
    const s = scene(); if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    reseed(12345); window.drawScene(12.345, dt);
    const cv = $('#game'); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  }

  const skip = k => k !== '' && (k[0] === '_' || k === 'hero');
  const plain = o => JSON.stringify(o, (k, v) => (skip(k) || typeof v === 'function') ? undefined : v);
  const stateOf = () => {
    const C = EXP && EXP.combat;
    return { sc: plain(scene()), un: C ? [...C.heroes, ...C.enemies].map(plain) : [] };
  };

  function restore(snapshot) {
    const put = (obj, json) => {
      const src = JSON.parse(json);
      for (const k of Object.keys(obj)) if (!skip(k) && typeof obj[k] !== 'function' && !(k in src)) delete obj[k];
      Object.assign(obj, src);
    };
    put(scene(), snapshot.sc);
    const C = EXP && EXP.combat;
    if (C) [...C.heroes, ...C.enemies].forEach((u, i) => put(u, snapshot.un[i]));
  }

  const diffKeys = (x, y) => {
    const a = JSON.parse(x), b = JSON.parse(y);
    return Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).slice(0, 6).join(',');
  };

  function pixDiff(A, B, thr) {
    let big = 0, max = 0;
    for (let i = 0; i < A.length; i += 4) {
      const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
      if (d > max) max = d; if (d > thr) big++;
    }
    return { big, max };
  }

  function loadBaseline() {
    if (window.__baseline) return Promise.resolve();
    return new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'dev/baseline.js?' + Date.now();
      sc.onload = () => res();
      sc.onerror = () => rej(new Error('dev/baseline.js missing: run tools/baseline.mjs <git-ref> <fn...>'));
      document.head.appendChild(sc);
    });
  }

  /** @returns {Array<{name:string, apply:()=>Promise<void>|void}>} */
  function compareScenarios() {
    const room = () => EXP.map.rooms[EXP.room], list = [];
    const calm = () => {
      const s = scene();
      Object.assign(s, {
        mapOpen: false, flash: 0, vig: 0, enterT: 1, dark: 0, hitStop: 0,
        shakeAmp: 0, shakeT: 9, bgDip: 0, trapT: 0, recoilT: 0, celebrate: 0, particles: []
      });
    };
    const ex = (name, fn) => list.push({ name: 'explore ' + name, apply: () => { EXP.combat = null; calm(); EXP.torch = 100; fn(); } });
    for (const tier of [1, 2, 3]) for (const type of ['entrance', 'battle', 'treasure', 'rest', 'boss'])
      ex(`tier${tier} ${type}`, () => { EXP.tier = tier; const r = room(); r.type = type; r.cleared = false; r.curio = null; });
    for (const c of CURIOS) ex('curio ' + c.n, () => { EXP.tier = 1; const r = room(); r.type = 'curio'; r.cleared = false; r.curio = c.n; });
    ex('map open', () => { EXP.tier = 2; room().type = 'battle'; scene().mapOpen = true; });
    ex('dark torch', () => { EXP.tier = 1; room().type = 'entrance'; EXP.torch = 8; });
    ex('effects on', () => {
      EXP.tier = 2; room().type = 'battle'; EXP.torch = 20;
      Object.assign(scene(), { flash: .4, vig: .5, enterT: .6, dark: .2, hitStop: .03, shakeAmp: 3, shakeT: .02, bgDip: .3 });
      burst(VW * .5, FLOOR - 120, 14, '255,220,160', 130, .7, 3);
    });
    const sets = [['hound', 'ghoul', 'leech', 'doll'], ['servant', 'widow', 'servant', 'servant'], ['steward', 'servant', 'doll', 'widow']];
    sets.forEach((enemies, k) => {
      const cb = (name, fn) => list.push({ name: `combat set${k} ${name}`, apply: async () => { if (fn) fn(EXP.combat, scene()); } });
      list.push({
        name: `combat set${k} base`,
        apply: async () => { await toCombat({ enemies: enemies.join(','), hp: '1,.6,.3,1', stress: '20,75,120,170' }); EXP.tier = k + 1; }
      });
      cb('select target', (C, s) => { C.selSkill = 0; s.selTargetUid = C.enemies[0].uid; });
      cb('hover enemy', (C, s) => { s.hoverUid = C.enemies[1].uid; });
      cb('hero down', C => { C.heroes[1].hp = 0; C.heroes[1].dispHp = 0; C.heroes[1].dd = true; });
      cb('enemy dissolving', C => { C.enemies[1].dead = true; C.enemies[1].deathP = .5; });
      cb('stun + mark', C => { C.enemies[0].stun = true; C.enemies[0].mark = 2; });
      cb('effects on', () => {
        Object.assign(scene(), { flash: .4, vig: .5, hitStop: .03, shakeAmp: 3, shakeT: .02 });
        burst(VW * .5, FLOOR - 120, 14, '255,220,160', 130, .7, 3);
      });
    });
    return list;
  }

  async function compare(spec) {
    await loadBaseline();
    const all = window.__baseline || [];
    const g = /** @type {any} */ (window);
    const names = (spec === 'all' ? all : spec.split(',')).filter(n => typeof g[n + '_B'] === 'function');
    const fails = [], flaky = /** @type {string[]} */ ([]); let frames = 0, scenarios = 0;
    await toExplore();
    for (const sc of compareScenarios()) {
      await sc.apply(); scenarios++;
      const saved = stateOf();
      for (const dt of [0, 1 / 60]) {
        const once = () => { restore(saved); const px = snap(dt).slice(); return { px, st: stateOf() }; };
        once();
        const A = once(), B = once();
        if (A.st.sc !== B.st.sc || A.st.un.join() !== B.st.un.join()) { flaky.push(`${sc.name} dt=${dt.toFixed(3)}`); continue; }
        const noise = pixDiff(A.px, B.px, 1e9).max, thr = Math.max(12, noise * 3 + 1);
        for (const n of names) {
          const cur = g[n]; g[n] = g[n + '_B']; let C; try { C = once(); } finally { g[n] = cur; } frames++;
          const r = pixDiff(A.px, C.px, thr), tag = `${sc.name} dt=${dt.toFixed(3)} :: ${n}`;
          if (r.big > 0) fails.push(`${tag} (${r.big} px differ, max delta ${r.max})`);
          else if (C.st.sc !== A.st.sc) fails.push(`${tag} (scene state differs: ${diffKeys(A.st.sc, C.st.sc)})`);
          else if (C.st.un.join() !== A.st.un.join()) fails.push(`${tag} (unit state differs)`);
        }
      }
      restore(saved);
    }
    const report = { functions: names, scenarios, frames, nondeterministic: flaky, failures: fails };
    window.__compare = report;
    const summary = (frames - fails.length) + '/' + frames + (flaky.length ? ' (' + flaky.length + ' skipped)' : '');
    document.title = (fails.length ? 'COMPARE FAIL ' : 'COMPARE PASS ') + summary;
    console.log('COMPARE ' + JSON.stringify(report));
    return report;
  }

  Object.assign(DEV, { snap, compare });
})(window.DEV);
