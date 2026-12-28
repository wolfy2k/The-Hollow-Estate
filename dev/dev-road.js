/* The Hollow Estate: checks of the stretch between two camps (js/expedition-paths.js, js/expedition-map.js; run inside smoke(), suite "road"). */
'use strict';
(function (DEV) {
  const { toExterior, waitFor } = DEV;
  const waysOf = (m, id) => m.rooms[id].type === 'milestone' && id ? [[]] : m.adj[id].flatMap(j => waysOf(m, j).map(w => [m.rooms[j], ...w]));
  /** What must hold for every stretch laid out, whole ones and the rest of one begun on the older road (n = calm stops left). */
  function badStretch(m, n) {
    const ways = waysOf(m, 0), F = ways.map(w => w.filter(r => r.type === 'battle').length);
    if (!ways.length || ways.some(w => w.at(-1).type !== 'milestone')) return 'a way does not end at the camp';
    if (Math.min(...F) !== 0 || Math.max(...F) > 2 || (n > 1 && Math.max(...F) < 1)) return 'foes on the ways: ' + F;
    if (n > 3 && Math.min(...ways.map(w => w.length)) >= n) return 'the short way is not short';
    for (const [i, a] of m.adj.entries()) {
      const kids = a.map(j => m.rooms[j]), kinds = kids.map(r => r.type);
      if (kids.length > 3 || (!kids.length && m.rooms[i].type !== 'milestone')) return 'boards: ' + kids.length;
      if (new Set(kinds).size !== kids.length) return 'a signpost says the same twice: ' + kinds;
    }
    for (const r of m.rooms.filter(x => x.turning)) {
      const from = m.adj.findIndex(a => a.includes(r.id)), back = m.adj[r.id];
      if (!['treasure', 'rest', 'person'].includes(r.type) || back.length !== 1 || !m.adj[from].includes(back[0])) return 'a turning does not come back';
    }
    return m.rooms.some(r => r.type === 'treasure' && !r.turning) ? 'a stash on a way' : '';
  }

  function shapeCheck() {
    const shapes = new Set(), gaps = new Set();
    for (let i = 0; i < 400; i++) {
      const m = genExteriorMap(i % 5), n = campDepthOf(i % 5 + 1, m) - campDepthOf(i % 5, m) - 1, bad = badStretch(m, n); if (bad) return bad;
      gaps.add(n); shapes.add(JSON.stringify(m.adj));
    }
    if (gaps.size < 3 || shapes.size < 60) return `stretches do not vary: ${gaps.size} lengths, ${shapes.size} shapes`;
    for (let left = 1; left <= 8; left++) for (let i = 0; i < 30; i++) { // a run saved on the older road goes on from any crossroads
      const m = /** @type {any} */ ({ rooms: [{ id: 0, type: 'empty', depth: 9 - left, x: 0, y: 0, expanded: false }], edges: [], adj: [[]], depth: [0], campDepths: [0, 9, 14] });
      expandCrossroadsOn(m, 0); const bad = badStretch(m, left - 1); if (bad) return `${left} crossroads from the camp: ${bad}`;
    }
    return true;
  }

  async function sightCheck() {
    const known = t => { EXP.map.rooms.forEach(r => { r.known = 0; }); EXP.torch = t; roadLook(); return EXP.map.rooms.reduce((a, r) => a + (r.known || 0), 0); };
    const count = q => $$('#minimap ' + q).length;
    await toExterior({}); const v = [0, 10, 30, 60, 90].map(known);
    if (v[0] || v.some((x, i) => i > 0 && x < v[i - 1]) || v[1] >= v[2] || v[2] >= v[4]) return 'more light does not show more: ' + v;
    if (EXP.map.rooms.every(r => !r.id || r.known)) return 'the whole stretch at once';
    const seen = EXP.map.rooms.find(r => r.known === 2 && r.type === 'battle');
    EXP.torch = 0; updateHUD(); if (!seen || extSignInfo(seen).ic[0] !== '⚔') return 'what was seen is forgotten in the dark';
    scene().mapOpen = true; renderMinimap(); const all = count('.road-stop'); known(0); renderMinimap(); const dark = count('.road-stop'), ways = roadMapView().ways.length;
    scene().mapOpen = false; renderMinimap();
    return (all > dark && dark === 2 && ways === EXP.map.adj[0].length) || `map: ${all} stops seen, ${dark} in the dark, ${ways} ways`;
  }

  /** The map is painted while the party stands, so opening it costs next to nothing; a road not seen is not in the picture at all. */
  async function mapAheadCheck() {
    await toExterior({}); EXP.torch = 30; EXP.map.rooms.forEach(r => { r.known = 0; }); updateHUD(); roadMapAhead();
    if (!await waitFor(() => _roadLand.key === roadLandKey(roadMapView()), 30000)) return 'the map was not painted ahead'; // last in the line, after all foes
    const cv = _roadLand.cv; toggleMap(); const shown = () => { const p = $('#minimap .rm-land'); return !!p && p.isConnected && p.width === cv.width; };
    if (_roadLand.cv !== cv) return 'opening the map painted it again'; const first = $('#minimap .rm-land'), ok = shown(); updateHUD();
    if (!ok || !shown() || $('#minimap .rm-land') === first && first === cv) return 'the picture itself was hung up: Safari leaves it blank the second time'; toggleMap();
    const V = roadMapView(), known = V.ways.every(w => w.stub || w.a.known || w.a === V.here); if (!known) return 'a way nobody has seen is on the map';
    const n = V.ways.length; EXP.torch = 100; updateHUD(); return roadMapView().ways.length > n || 'more light, no more ways';
  }

  async function turningCheck() {
    const P = TUNE.exterior.paths, held = () => EXP.crests + EXP.busts;
    await toExterior({}); const r = EXP.map.rooms[EXP.room], hs = partyHeroes(); Object.assign(r, { type: 'rest', cleared: false, turning: true });
    hs.forEach(h => { h.hp = 5; h.stress = 40; }); EXP.torch = 20; await restRoom(P.leanToHeal);
    if (EXP.torch !== 20) return 'a lean-to lights the lantern';
    if (hs.some(h => h.hp <= 9 || h.hp > maxHp(h) * .75 || h.stress >= 40)) return 'a lean-to heals ' + hs.map(h => h.hp + '/' + maxHp(h));
    Object.assign(r, { type: 'treasure', cleared: false }); let had = held(); await openTreasure(); if (held() < had + P.stashHeirlooms) return 'a stash without a crest or a bust';
    had = held(); victorySpoils({ type: 'battle', threat: 3 }, false, 1); return held() >= had + P.hardHeirlooms || 'Hard foes without their prize';
  }

  async function roadChecks(step) {
    await step('road: every stretch has a calm way, a shorter one with foes, turnings that come back; no two alike; old saves go on', shapeCheck);
    await step('road: the lantern shows the stretch ahead, less in less light, and the map keeps what was seen', sightCheck);
    await step('road: the map is painted ahead, opens at once and holds no way nobody has seen', mapAheadCheck);
    await step('road: a stash always holds an heirloom, Hard foes two; a lean-to heals a little and lights nothing', turningCheck);
  }
  Object.assign(DEV, { roadChecks });
})(window.DEV);
