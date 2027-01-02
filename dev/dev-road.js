/* The Hollow Estate: checks of the stretch between two camps (js/expedition-paths.js, js/expedition-map.js; run inside smoke(), suite "road"). */
'use strict';
(function (DEV) {
  const { toExterior, waitFor } = DEV;
  const waysOf = (m, id) => m.rooms[id].type === 'milestone' && id ? [[]] : m.adj[id].flatMap(j => waysOf(m, j).map(w => [m.rooms[j], ...w]));
  /** What must hold for every stretch laid out, whole ones and the rest of one begun on the older road (n = calm stops left). */
  function badStretch(m, n) {
    const ways = waysOf(m, 0), F = ways.map(w => w.filter(r => r.type === 'battle').length);
    if (!ways.length || ways.some(w => w.at(-1).type !== 'milestone')) return 'a way does not end at the camp';
    const both = m.layout === 'both', hard = r => r.type === 'battle' && r.threat === 3;
    if (Math.min(...F) !== +both || Math.max(...F) > 1 || (n > 1 && Math.max(...F) < 1)) return `${m.layout}: foes on the ways: ${F}`;
    if ((both || m.layout === 'three') && m.rooms.filter(hard).length !== 1) return m.layout + ': not one group of Hard foes to choose';
    if (n > 3 && Math.min(...ways.map(w => w.length)) >= n) return 'the short way is not short';
    for (const [i, a] of m.adj.entries()) {
      const kids = a.map(j => m.rooms[j]), kinds = kids.map(r => r.type + (r.threat || ''));
      if (kids.length > 3 || (!kids.length && m.rooms[i].type !== 'milestone')) return 'boards: ' + kids.length;
      if (new Set(kinds).size !== kids.length) return 'a signpost says the same twice: ' + kinds;
    }
    for (const r of m.rooms.filter(x => x.turning)) {
      const from = m.adj.findIndex(a => a.includes(r.id)), back = m.adj[r.id];
      if (!['treasure', 'rest', 'person'].includes(r.type) || back.length !== 1 || !m.adj[from].includes(back[0])) return 'a turning does not come back';
    }
    return m.rooms.some(r => r.type === 'treasure' && !r.turning) ? 'a stash on a way' : '';
  }

  /** Every region has its land, and a new one comes in with the ground: nothing in view changes when the leg into its camp begins or ends. */
  async function landsCheck() {
    const miss = TUNE.exterior.regions.filter(r => !LANDS[r.id]).map(r => r.id); if (miss.length) return 'no land for ' + miss;
    await toExterior({}); await DEV.sleep(150); const s = scene(), m = EXP.map, at = EXP.room, r = m.rooms[at], c = { ...EXP }, rd = r.depth, tr = s.transit;
    try {
      for (const { id, from } of TUNE.exterior.regions) {
        const d = campDepthOf(from), to = { id: m.rooms.length, depth: d }; EXP.depth = d - 1; s.land = undefined; s.camX = 5000; s.transit = null;
        const was = extLand(s).id; m.rooms.push(/** @type {any} */(to)); s.transit = /** @type {any} */({ enterRoom: true, to: to.id });
        const l = extLand(s); m.rooms.pop(); s.transit = null; EXP.depth = d;
        if (l.id !== id || l.was !== was || was === id) return `${id}: ${was} -> ${l.id}`;
        if (landShare(l, 5000) !== 0 || [.3, .42, .6].some(p => landSpan(l, p, true)[0] < 5000 * p + VW)) return id + ' stands in view at once';
        if (extLand(s) !== l) return id + ' begins anew at the camp';
        s.camX = 6000; drawScene(performance.now() / 1000, .016); s.camX = 5000 + LAND_TURN; if (landShare(l, s.camX) !== 1) return id + ' is never all there';
      }
      return LAND_SHEETS.size <= 3 || LAND_SHEETS.size + ' sheets kept';
    } finally { EXP.depth = c.depth; r.depth = rd; s.transit = tr; s.land = undefined; }
  }
  function shapeCheck() {
    const shapes = new Set(), gaps = new Set(), lays = {}, th = [0, 0, 0], behind = { treasure: 0, rest: 0 };
    for (let i = 0; i < 400; i++) {
      const m = genExteriorMap(i % 5), n = campDepthOf(i % 5 + 1, m) - campDepthOf(i % 5, m) - 1, bad = badStretch(m, n); if (bad) return bad;
      if (m.layout === 'both' && i % 5 < TUNE.exterior.paths.bothFrom) return 'foes on every way behind Camp ' + i % 5;
      const plain = m.layout === 'two' || m.layout === 'late', k = m.layout; lays[k] = (lays[k] || 0) + 1; gaps.add(n); shapes.add(JSON.stringify(m.adj)); m.rooms.forEach(r => { if (plain && r.type === 'battle') th[r.threat - 1]++; if (r.turning && r.y === LANE.shortTurn) behind[r.type]++; });
    }
    const P = TUNE.exterior.paths.threat, all = th[0] + th[1] + th[2]; if (P.some((p, i) => Math.abs(th[i] / all - p) > .1)) return `Weak / Foes / Hard: ${th}, not ${P}`;
    if (Object.keys(LAYOUTS).some(k => !lays[k])) return 'a layout never comes: ' + JSON.stringify(lays);
    for (let i = 0; i < 40; i++) { const m = genExteriorMap(3), was = m.layout; expandCrossroadsOn(m, m.rooms.find(r => r.camp === 4).id); if (m.layout === was) return 'the same layout twice in a row: ' + was; }
    if (!behind.treasure || !behind.rest) return 'no turning behind the foes of the short way: ' + JSON.stringify(behind);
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

  /** Between two crossroads: what the Light panel says is what comes; ambushes and traps keep their distance from foes; one ambush a stretch. */
  async function eventCheck() {
    await toExterior({}); const E = TUNE.exterior.events, calm = { type: 'empty', depth: 2 }, foes = { type: 'battle', depth: 2 }, n = 6000;
    const count = (to, from, band, map = () => ({ ...EXP.map, ambush: {} })) => { const c = { none: 0, ambush: 0, curio: 0, blocked: 0, trap: 0 }; for (let i = 0; i < n; i++) c[DEV.roadEvent(map(), to, from, band) || 'none']++; return c; };
    for (const band of [0, 1, 2, 3, 4]) { const c = count(calm, calm, band);
      for (const k in E) if (Math.abs(c[k] / n - E[k][band]) > .02) return `light ${band}: ${k} ${c[k] / n}, not ${E[k][band]}`; }
    for (const [to, from] of [[foes, calm], [calm, foes]]) { const c = count(to, from, 0); if (c.ambush || c.trap || !c.blocked || !c.curio) return 'beside foes: ' + JSON.stringify(c); }
    for (const to of [{ ...calm, turning: true }, { ...calm, type: 'milestone' }]) if (count(to, calm, 0).ambush) return 'an ambush into a turning or a camp';
    const once = { ...EXP.map, ambush: {} }, c = count(calm, calm, 0, () => once); if (c.ambush !== 1) return c.ambush + ' ambushes on one stretch';
    forgetAmbush(once, 2); if (!count(calm, calm, 0, () => once).ambush) return 'after a flight no ambush can come';
    const lured = { ...EXP.map, ambush: { [stretchOf(2)]: 2 } }; if (DEV.roadEvent(lured, calm, calm, 4) !== 'ambush' || lured.ambush[stretchOf(2)] !== -1) return 'the lured ambush did not wait there';
    EXP.torch = 30; scene().lightOpen = true; updateHUD(); const say = $$('#minimap .lt-say').map(r => r.textContent), odds = [4, 3, 2, 1, 0].map(walkOdds); scene().lightOpen = false; updateHUD();
    return say.length === 10 && say[8] === odds[2] && say[9] === odds[3] && odds.every((o, i) => o.startsWith(`${Math.round(Object.values(E).reduce((a, l) => a + l[4 - i], 0) * 100)}% `) && /trap/.test(o) === E.trap[4 - i] > 0) || 'the Light panel: ' + say.join(' | ') + ' / ' + odds.join(' | ');
  }

  /** The Light panel: what it says comes true (the next level after that many crossroads), its arrows, and its oil on the road and in a fight. */
  async function lightPanelCheck() {
    await toExterior({ depth: '2' }); hideGuide(); const btn = () => /** @type {HTMLButtonElement} */($('#minimap .lt-burn')), see = () => $('#minimap .lt-see').textContent, T = TUNE.torch;
    EXP.escort = null; EXP.torch = 58; EXP.prov.oil = 1; toggleLight(); if (!see().includes('At the next crossroads') || !see().includes(torchLabel(2))) return 'at 58: ' + see();
    EXP.torch = 100; updateHUD(); if (!see().includes('In 3 crossroads') || !btn().disabled) return 'full: ' + see() + btn().textContent;
    EXP.torch = 72; EXP.escort = /** @type {any} */({ light: 30 }); updateHUD(); const fast = see(); EXP.escort = null; if (!fast.includes('At the next crossroads')) return 'with the messenger: ' + fast;
    EXP.torch = 58; updateHUD(); $('#minimap [data-act="lanternLook"][data-a1="1"]').click(); if (!see().includes('With 1 oil') || !see().includes(torchLabel(4))) return 'brighter: ' + see();
    btn().click(); if (EXP.torch !== 58 + T.oilGain || Number(EXP.prov.oil) !== 0 || !btn().disabled) return `oil: light ${EXP.torch}, ${EXP.prov.oil} left`;
    EXP.torch = 0; updateHUD(); const out = $('#minimap').textContent; toggleLight(); if (!/wrong track/.test(out) || !/no warning/.test(out)) return 'Pitch Black: ' + out;
    await DEV.toCombat({}); hideGuide(); if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 8000)) return 'no turn of ours';
    EXP.torch = 40; EXP.prov.oil = 2; EXP.combat.provUsed = false; toggleLight(); btn().click(); const spent = Number(EXP.prov.oil) === 1 && EXP.combat.provUsed, twice = !btn().disabled; toggleLight();
    return spent && !twice || `in a fight: ${EXP.prov.oil} oil left, ${twice ? 'twice a turn' : 'once'}`;
  }

  /** A trap springs on the walk, on the road and in a place alike: every hero loses what the line says, nobody dies, no stress, and the party walks on by itself. */
  async function trapCheck(place) {
    if (place) await DEV.toExplore(); else await toExterior({ depth: '1' }); hideGuide(); const s = scene(), id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id], W = /** @type {any} */ (window), note = W.msgNote; s.speed = 8; r.type = 'empty'; r.cleared = true; r.turning = false;
    partyHeroes().forEach((h, i) => { h.hp = i ? maxHp(h) : 1; h.stress = 0; }); EXP.torch = 100; let say = '', spots = 0;
    W.msgNote = t => { say += t; spots = (s.trapSpots || []).length; return note(t); }; DEV.event = 'trap';
    try { await moveToRoom(id); } finally { W.msgNote = note; DEV.event = null; }
    const pct = +(/−(\d+)% HP/.exec(say) || [])[1], hs = partyHeroes(); if (pct !== Math.round(TUNE.expedition.trapHp * 100) || spots !== hs.length) return `${spots} patches of stakes; ${say}`;
    if (EXP.room !== id || EXP.roadLeg) return 'the party did not walk on';
    return hs.every((h, i) => !h.stress && h.hp === (i ? maxHp(h) - Math.round(maxHp(h) * pct / 100) : 1)) || 'HP and stress: ' + hs.map(h => h.hp + '/' + maxHp(h) + ' ' + h.stress);
  }

  /** placeEvent against its settings, in each light; a known room brings nothing but hunger; the panel's line is the same sum. */
  async function placeEventCheck() {
    await DEV.toExplore(); hideGuide(); const X = TUNE.expedition, N = 4000, light = [0, 10, 40, 60, 100], bad = [];
    for (let b = 0; b < 5; b++) { EXP.torch = light[b]; const n = /** @type {Record<string, number>} */ ({}); for (let i = 0; i < N; i++) { const k = DEV.placeEvent(false); n[k] = (n[k] || 0) + 1; }
      for (const [k, p] of /** @type {[string, number][]} */ ([['trap', X.events.trap[b]], ['blocked', X.events.blocked[b]], ['hunger', X.hunger], ['scout', X.scout]])) if (Math.abs((n[k] || 0) / N - p) > .035) bad.push(`${k} in light ${light[b]}: ${n[k]}`);
      if (b && X.events.trap[b] > X.events.trap[b - 1]) bad.push('more traps in more light'); }
    for (let i = 0; i < 300; i++) if (!['', 'hunger'].includes(DEV.placeEvent(true))) bad.push('a known room brings more than hunger');
    for (let b = 0; b < 5; b++) { const pct = Math.round((X.events.trap[b] + X.events.blocked[b]) * 100); if (!walkOdds(b).startsWith(`${pct}% `)) bad.push('the panel: ' + walkOdds(b)); }
    return !bad.length || bad.slice(0, 4).join('; ');
  }

  /** The map is painted while the party stands, so opening it costs next to nothing; a road not seen is not in the picture at all. */
  /** The road map shows every land but the woods in its own way, and what lies there stands still however much of it is known. */
  async function mapLandCheck() {
    await toExterior({}); const S = ROADMAP.cell, W = ROADMAP.w / S, H = ROADMAP.h / S, old = { depth: EXP.depth, map: EXP.map, start: EXP.startCamp, room: EXP.room };
    try {
      for (const { id, from } of TUNE.exterior.regions) {
        EXP.startCamp = from; EXP.map = genExteriorMap(from); EXP.room = 0; EXP.depth = EXP.map.rooms[0].depth; expandCrossroads(0);
        const land = mapLand(roadMapView()); if (!land !== (id === 'woods')) return id + ': no land on the map'; if (!land) continue;
        const lie = k => { EXP.map.rooms.forEach(r => { r.known = k; }); return JSON.stringify(mapPieces(roadMapView(), W, H, land)); }, a = lie(0);
        if (a !== lie(2)) return id + ': things move as the map is uncovered'; if (JSON.parse(a).length < 3) return id + ': hardly anything lies there';
        if (land.one && !JSON.parse(a).some(p => p.n === land.one[0])) return id + ' without its ' + land.one[0];
      }
      return true;
    } finally { EXP.depth = old.depth; EXP.map = old.map; EXP.startCamp = old.start; EXP.room = old.room; }
  }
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
    had = held(); const sparks = window.burst; let lit = 0; window.burst = () => { lit++; };
    try { victorySpoils({ type: 'battle', threat: 3 }, false, 1); gainLoot('loot', 0, 'fight'); } finally { window.burst = sparks; }
    if (lit) return 'sparks by the road after a fight, where nothing was found';
    return held() >= had + P.hardHeirlooms || 'Hard foes without their prize';
  }

  /** An ambush below Bright mixes the ranks, never in good light; after the fight, won or fled, the living march as they set out. */
  async function mixedCheck() {
    await toExterior({}); const E = EXP, march = [...E.party], hs = partyHeroes(), heads = new Set(), names = l => l.map(h => h.id).join();
    for (let i = 0; i < 300; i++) for (const band of [0, 1, 2, 3, 4]) { const l = ranksMixed(hs, band);
      if (new Set(l).size !== 4) return 'somebody is missing or twice'; if (band > 2 !== (names(l) === names(hs))) return `light ${band}: ${names(l)}`; heads.add(l[0].id); }
    if (heads.size !== 4) return 'not everybody can find himself in front'; if (ranksMixed([hs[0]], 0).length !== 1) return 'one hero alone';
    for (const [torch, mixed] of /** @type {Array<[number, boolean]>} */([[90, false], [10, true]])) { E.torch = torch; E.party = [...march];
      enterRoomCombat({ roadAmbush: true }); const C = E.combat; if (!C) return 'no fight';
      const first = C.heroes.map(u => u.hero.id).join(); if (!await waitFor(() => C.phase === 'player', 15000)) return 'the fight did not start';
      if ((first !== march.join()) !== mixed) return `light ${torch}: ${mixed ? 'nobody is out of place' : 'the ranks are mixed'}`;
      C.heroes.reverse(); C.heroes[1].dead = true; const fell = C.heroes[1].hero.id; syncHeroesFromCombat(); E.combat = null; E.combatState = null; scene().busy = false;
      if (E.party.join() !== march.filter(id => id !== fell).join()) return 'after the fight: ' + E.party; }
    return true;
  }

  /** Foes who hold a crossroads are seen on the way there, by the signpost, and the fight begins where they stand. */
  async function guardCheck() {
    await toExterior({}); const s = scene(), id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id], W = /** @type {any} */ (window), ev = W.roadEvent, draw = W.drawSprite, post = W.drawSignpost;
    Object.assign(r, { type: 'battle', threat: 2, cleared: false, who: undefined, curio: null, fled: [{ key: 'ghoul', hp: 9 }, { key: 'servant', hp: 9999 }] });
    const at = {}, jumps = [], posts = new Set(); let walk = 0;
    W.roadEvent = () => ''; W.drawSignpost = (...a) => { if (EXP.combat) posts.add(a[2]); return post(...a); };
    W.drawSprite = (g, src, x, y, h, o) => { if (/^u/.test(String(o && o.slot))) { const was = at[o.slot], now = { x, h, moving: !!s.transit }; if (now.moving) walk++;
      if (was && (now.moving ? x > was.x + 1 : Math.abs(x - was.x) > (was.moving ? 60 : 3)) || was && Math.abs(h - was.h) > 1) jumps.push(`${Math.round(was.x)}/${Math.round(was.h)} to ${Math.round(x)}/${Math.round(h)}`);
      at[o.slot] = now; } return draw(g, src, x, y, h, o); };
    try { moveExteriorTo(id); if (!await waitFor(() => EXP.combat && !s.busy || EXP.combat && EXP.combat.round > 0, 20000)) return 'no fight'; }
    finally { W.roadEvent = ev; W.drawSprite = draw; W.drawSignpost = post; }
    const C = EXP.combat; if (!walk) return 'nobody is seen on the way'; if (Object.keys(at).length !== 2) return 'others fight than were seen: ' + Object.keys(at);
    if (jumps.length) return 'they move as the fight begins: ' + jumps.slice(0, 3); if (!posts.has(id)) return 'the signpost is gone in the fight';
    if (C.enemies.map(u => u.key).join() !== 'ghoul,servant' || C.enemies[0].hp >= C.enemies[0].maxHp) return 'not those it fled, with their wounds';
    return !s.foesAhead || 'they still stand on the road too';
  }

  async function roadChecks(step) {
    await step('road: foes who hold a crossroads stand by its signpost as the party walks up, and the fight begins where they stand', guardCheck);
    await step('road: an ambush below Bright finds the ranks mixed up; after a fight the party is back in marching order', mixedCheck);
    await step('road: every region has its own land, which comes in with the ground and never all at once', landsCheck);
    await step('road: every layout comes, never twice in a row, foes on every way only from its camp on; a shorter way, turnings that come back; old saves go on', shapeCheck);
    await step('road: the lantern shows the stretch ahead, less in less light, and the map keeps what was seen', sightCheck);
    await step('road: the map shows the land the party is in, and nothing on it moves while it is uncovered', mapLandCheck);
    await step('road: the map is painted ahead, opens at once and holds no way nobody has seen', mapAheadCheck);
    await step('road: the Light panel tells when the next level comes, compares levels and burns oil, in a fight once a turn', lightPanelCheck);
    await step('road: what befalls a walk follows the light as the Light panel says; ambushes and traps keep away from foes', eventCheck);
    await step('road: a trap hurts every hero as it says, kills nobody, and the party walks on', async () => { const r = await trapCheck(false); return r === true ? trapCheck(true) : r; });
    await step('in a place: what the walk brings follows the light, and the Light panel says how often', placeEventCheck);
    await step('road: a stash always holds an heirloom, Hard foes two; a lean-to heals a little and lights nothing', turningCheck);
  }
  Object.assign(DEV, { roadChecks });
})(window.DEV);
