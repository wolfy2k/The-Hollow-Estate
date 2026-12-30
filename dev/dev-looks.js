/* The Hollow Estate: checks of what the player sees (run inside smoke(), suite tags "village", "location", "exterior"): signs, names and
   messages that cover something, words cut short, and what happens on stage before it can be seen. Each was once a bug. */
'use strict';
(function (DEV) {
  const { toExplore, toExterior, waitFor, sleep } = DEV;
  const W = /** @type {any} */ (window);
  const frames = n => new Promise(r => { const go = () => n-- > 0 ? requestAnimationFrame(go) : r(true); go(); });
  const meet = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;
  const lying = () => innerHeight < innerWidth; // an upright phone is checked by `smoke -- "upright phone" --phone` (npm run verify does)
  /** Into the estate by its shortest quest, whatever quest or road an earlier step chose. */
  const inEstate = () => toExplore({ mission: 'short' });
  /** Draw something now and learn where the plate `name` came to lie: {left, right, top, bottom}, or null. */
  function plateOf(name, draw) {
    const real = W.still; let box = /** @type {any} */ (null);
    W.still = (ctx, n, key, x, y, w, h, ...rest) => { if (n === name) box = { left: x, right: x + w, top: y, bottom: y + h }; return real(ctx, n, key, x, y, w, h, ...rest); };
    try { draw(document.createElement('canvas').getContext('2d')); } finally { W.still = real; }
    return box;
  }

  /** The sign of a house lies over the heroes who wait at its door, and no sign on another, also on a small phone with the largest text. */
  async function signsCheck() {
    await DEV.toVillage({ best: '25', works: '1', up: '1', freeze: '1' }); const text = settings().text;
    const top = (e, end) => { let z = 0; for (let x = e; x && x !== end; x = x.parentElement) z = Math.max(z, +getComputedStyle(x).zIndex || 0); return z; };
    try {
      for (const [w, h, ts] of [[412, 860, 1], [844, 390, 1], [360, 640, 1.28]]) {
        settings().text = ts; applySettings(); G.roster[0].affliction = 'Hopeless'; UI.vBox = [w, h]; _vPage = null; render(); await frames(2);
        const at = `${w}x${h}, text ${ts}: `, house = $('.vh[data-house="sanitarium"]'), sign = house && house.querySelector('.vl'), wait = $$('.vidle');
        if (!sign || !wait.length) return at + 'no Sanitarium, or nobody waits there';
        const own = +getComputedStyle(house).zIndex || 0, z = own || top(sign, house), who = Math.max(...wait.map(e => house.contains(e) && own ? own - 1 : top(e, $('#vworld'))));
        if (z <= who) return `${at}the sign (${z}) lies under who waits (${who})`;
        const all = $$('.vh .vl').filter(e => e.getClientRects().length), r = all.map(e => e.getBoundingClientRect());
        for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) if (meet(r[i], r[j])) return `${at}${all[i].textContent} lies on ${all[j].textContent}`;
      }
      return true;
    } finally { settings().text = text; applySettings(); UI.vBox = null; _vPage = null; render(); }
  }

  /** Places of the forest ground where no clearing is and no tree stands either. */
  function bareSpots(geo) {
    const clear = vClearing(geo), trees = vForestTrees(geo), out = new Set();
    for (let x = .3; x < geo.WC - .3; x += .12) for (let y = .3; y < geo.HC - .3; y += .12) {
      if (clear(x, y) > .16) continue; let d = 9;
      for (const t of trees) {
        const dx = Math.abs(t.x - x), dy = t.y - y; if (dx > 1 || dy < -.5 || dy > 1.6) continue;
        const wide = t.s * .42 * (1 - clamp(dy / (t.s * 1.3), 0, 1) * .7); d = Math.min(d, Math.max(0, dx - wide) + (dy < 0 ? -dy : 0));
      }
      if (d > .3) out.add(x.toFixed(2) + ',' + y.toFixed(2));
    }
    return out;
  }
  /** Where a plot was cleared, the clearing reaches the road: no dark strip without a tree is left between them. */
  async function clearedCheck() {
    await DEV.toVillage({ best: '20', works: '1', estate: '1', mine: '3', freeze: '1' }); const real = W.worksCleared;
    try {
      for (const box of /** @type {[number, number][]} */ ([[412, 860], [1280, 720]])) {
        UI.vBox = box; W.worksCleared = () => []; const before = bareSpots(villageGeo());
        for (const plots of [[0], [1], [0, 1]]) {
          W.worksCleared = () => plots; const more = [...bareSpots(villageGeo())].filter(k => !before.has(k));
          if (more.length) return `${box.join('x')}, plots ${plots}: ${more.length} bare spots, at ${more.slice(0, 4).join(' ')}`;
        }
      }
      return true;
    } finally { W.worksCleared = real; UI.vBox = null; _vPage = null; render(); }
  }

  /** A frame may be handed a time before the last one: nothing on stage runs backwards then (a flash grew until all was red). */
  async function clockCheck() {
    await inEstate(); const s = scene(); s.flash = 0; let worst = 0;
    for (let i = 0; i < 4; i++) { s.lastT = performance.now() + 900; await frames(2); worst = Math.max(worst, s.flash); }
    return worst < .001 || 'a flash out of nothing: ' + worst.toFixed(2);
  }

  /** On the way into a room nothing befalls the party in the dark of the doorway. */
  async function doorwayCheck() {
    await inEstate(); EXP.map.rooms.forEach(r => { if (r.id !== EXP.room) r.type = 'empty'; }); EXP.prov.food = 5;
    const s = scene(), note = W.msgNote, roll = Math.random; let seen = '';
    W.msgNote = (...a) => { const off = partyHeroes().filter((_h, i) => { const x = partyPos(i).x; return x < 0 || x > VW; }).length;
      seen = s.transit && s.transit.dark > .5 ? 'in the dark' : off ? `with ${off} of them out of sight` : 'ok'; return note(...a); };
    try { Math.random = () => TUNE.expedition.trapChance + .001; moveToRoom(EXP.map.adj[EXP.room][0]); await waitFor(() => seen, 15000); }
    finally { W.msgNote = note; Math.random = roll; }
    await waitFor(() => !s.busy, 8000); return seen === 'ok' || (seen ? 'the party eats ' + seen : 'the party never ate');
  }

  /** The wait for the party to be in sight ends with the walk, also where a hero never quite is (a very narrow screen). */
  async function narrowWalkCheck() {
    await inEstate(); EXP.map.rooms.forEach(r => { if (r.id !== EXP.room) r.type = 'empty'; }); const real = W.partyPos, to = EXP.map.adj[EXP.room][0];
    W.partyPos = (...a) => ({ ...real(...a), x: 5 });
    try { moveToRoom(to); return await waitFor(() => EXP.room === to && !scene().busy, 12000) || 'the walk never ends'; } finally { W.partyPos = real; }
  }

  /** The first turn of a fight waits until the foes are painted. */
  async function unseenCheck() {
    await inEstate(); const here = W.pressHere; if (!here) return 'nobody asks whether the foes are painted'; let painted = false;
    W.pressHere = src => src.includes('/e-') ? painted : here(src); enterRoomCombat();
    try {
      if (!await waitFor(() => EXP.combat && !scene().busy, 8000)) return 'no fight'; msgReset(); await sleep(400);
      if (EXP.combat.round) return 'a round began before the foes were there';
    } finally { painted = true; W.pressHere = here; }
    return await waitFor(() => EXP.combat && EXP.combat.round > 0, 8000) || 'the fight never began';
  }

  /** The name of a thing in a room does not hang on a door of the back wall where there is room beside it. */
  async function doorNameCheck() {
    await inEstate(); const w = VW, h = VH, bad = []; let met = 0; setLayout(412, 860);
    for (const r of EXP.map.rooms) for (const c of CURIOS) {
      const kept = { type: r.type, curio: r.curio, cleared: r.cleared }; Object.assign(r, { type: 'curio', curio: c.key, cleared: false });
      const p = plateOf('room.label', g => drawRoomObject(g, 0, r.id, 0, true)), at = roomObjX('curio'); Object.assign(r, kept);
      const doors = intDoors(r.id, intBackId(r.id)).filter(d => d.kind === 'wall').map(d => ({ l: d.x - d.w / 2, r: d.x + d.w / 2 }));
      const from = Math.max(0, ...doors.filter(d => d.l < at).map(d => d.r)), to = Math.min(VW, ...doors.filter(d => d.l >= at).map(d => d.l));
      if (!p || !doors.length || to - from < p.right - p.left + 8) continue; met++; // no room beside the doors
      const on = doors.find(d => Math.min(p.right, d.r) - Math.max(p.left, d.l) > 4);
      if (on) bad.push(`${r.id} (${c.n} ${p.left | 0}..${p.right | 0} on ${on.l | 0}..${on.r | 0})`);
    }
    setLayout(w, h); return !met ? 'no name was drawn beside a door' : !bad.length || bad.length + ' names on doors, rooms ' + bad.slice(0, 3).join(', ');
  }

  /** Whoever stands by the road has his face free: his name hangs over his head on small phones too. */
  async function faceCheck() {
    await toExterior({ start: '2', person: 'wounded' }); const room = EXP.map.rooms[EXP.room], w = VW, h = VH; if (!room.who) return 'nobody stands here';
    const real = W.drawExteriorPropByKind; let bad = '';
    for (const [pw, ph] of [[320, 568], [360, 640], [412, 860]]) {
      setLayout(pw, ph); let head = NaN; W.drawExteriorPropByKind = (ctx, t, kind, x, y, k, ...rest) => { head = y - personTop(room.who) * k; return real(ctx, t, kind, x, y, k, ...rest); };
      let p; try { p = plateOf('obj.label', g => drawExteriorObject(g, 0, room.id, 0, true)); } finally { W.drawExteriorPropByKind = real; }
      if (!p || isNaN(head)) bad = 'no name was drawn'; else if (p.bottom > head + 4) bad = bad || `${pw}x${ph}: the name reaches ${p.bottom - head | 0} px over the head`;
    }
    setLayout(w, h); return bad || true;
  }

  /** The first words of an expedition stand on the buttons from the first moment, they do not climb up from under them. */
  async function firstWordsCheck() {
    await DEV.toEmbark(); if (lying()) return true; UI.startCamp = 0; UI.mission = 'exterior'; applySuggestedProv(); startExpedition();
    const el = $('#msg'), gap = $('#dock').getBoundingClientRect().top - el.getBoundingClientRect().bottom; if (!el.matches('.show')) return 'no message';
    await waitFor(() => !scene().busy, 8000); return Math.abs(gap) < 1.5 || `${gap | 0} px from the buttons`;
  }

  /** Text made larger on the way: the place and the task are still read whole. */
  async function barWordsCheck() {
    const text = settings().text; await toExplore({ mission: 'perkmistr' }); if (lying()) return true;
    const bar = $('#topbar'), cut = sel => { const e = bar.querySelector(sel); return e.scrollWidth > e.clientWidth + 1 ? `"${e.textContent}" is cut (${e.scrollWidth} in ${e.clientWidth} px)` : ''; };
    try { bar.style.cssText = 'width:360px;--rb:44.6px'; await frames(2); setSetting('text', 1.28); closeModal(); await frames(2); return cut('#hud-title .ot-l') || cut('#hud-obj') || true; }
    finally { bar.style.cssText = ''; settings().text = text; applySettings(); updateHUD(); }
  }

  async function villageLooks(step) {
    await step('looks: the sign of a house lies over who waits at its door, and no sign on another', signsCheck);
    await step('looks: a cleared plot leaves no dark strip without trees beside the road', clearedCheck);
  }
  async function stageLooks(step) {
    await step('looks: a frame that comes too early does not run the stage backwards', clockCheck);
    await step('looks: what befalls the party on the way into a room is seen', doorwayCheck);
    await step('looks: a walk ends also where a hero is never quite in sight', narrowWalkCheck);
    await step('looks: no foe acts before it is painted', unseenCheck);
    await step('looks: the name of a thing does not hang on a door', doorNameCheck);
    await step('looks, upright phone: larger text cuts neither the place nor the task in the bar', barWordsCheck);
  }
  async function roadLooks(step) {
    await step('looks: whoever stands by the road has his face free of his name', faceCheck);
    await step('looks, upright phone: the first words of an expedition stand on the buttons at once', firstWordsCheck);
  }
  Object.assign(DEV, { villageLooks, stageLooks, roadLooks });
})(window.DEV);
