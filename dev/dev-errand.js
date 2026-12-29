/* The Hollow Estate: errand regression checks (run inside smoke()).
   The errand = one random hero walks up to a curio / stash (js/scene-errand.js pose, js/expedition-errand.js walk).
   Covers: the footprint table matches the art, the pose in every layout x object x rank, the whole curio / stash flows,
   a resize / rotation in the middle of the walk, and the self-heal. */
'use strict';
(function (DEV) {
  const { sleep, waitFor } = DEV;
  const LAYOUTS = [[390, 844], [1280, 720], [820, 1180], [720, 360], [360, 640]];
  const ROOMS = {
    chest: { type: 'curio', curio: 'Locked Strongbox' }, portrait: { type: 'curio', curio: 'Ancestor’s Portrait' },
    grave: { type: 'curio', curio: 'Snowdrift Grave' }, table: { type: 'curio', curio: 'Dining Table, Set for Twelve' },
    confessional: { type: 'curio', curio: 'Confessional' }, rubble: { type: 'curio', curio: 'Rubble-Choked Doorway' },
    orecart: { type: 'curio', curio: 'Derailed Ore Cart' }, barbara: { type: 'curio', curio: 'Saint Barbara’s Niche' },
    canary: { type: 'curio', curio: 'Canary Cage' }, winch: { type: 'curio', curio: 'Winch over the Flooded Shaft' },
    powder: { type: 'curio', curio: 'Powder Store' }, silvervein: { type: 'curio', curio: 'Vein of Native Silver' },
    beacon: { type: 'curio', curio: 'Weather Cross Beacon' }, sledge: { type: 'curio', curio: 'Horn Sledge' },
    stonecairn: { type: 'curio', curio: 'Travellers’ Cairn' }, herbs: { type: 'curio', curio: 'Herbs under the Snow' },
    ironbox: { type: 'curio', curio: 'Surveyor’s Iron Box' }, echostone: { type: 'curio', curio: 'The Hay Rack' },
    shrine: { type: 'curio', curio: 'Wayside Shrine' },
    stocks: { type: 'curio', curio: 'The Stocks' }, ledger: { type: 'curio', curio: 'The Gaoler’s Ledger' },
    rest: { type: 'rest', curio: '' }
  };
  const fin = (...n) => n.every(v => Number.isFinite(v));
  /** Left edge (px from the ground point) of the solid art drawn by `draw`. */
  function leftEdge(draw) {
    const c = document.createElement('canvas'); c.width = 800; c.height = 700;
    const g = c.getContext('2d'); draw(g, 400, 500); // a sprite met for the first time gets its light over the next frames: finish it
    for (const b of CAMP_BAKE.values()) while (b.job) campBakeStep(b);
    g.clearRect(0, 0, 800, 700); draw(g, 400, 500);
    const d = g.getImageData(0, 0, 800, 700).data;
    for (let x = 0; x < 800; x++) for (let y = 0; y < 700; y++) if (d[(y * 800 + x) * 4 + 3] >= 200) return x - 400;
    return NaN;
  }
  /** Run fn under a given window size, then put the real size back. */
  function underLayout(w, h, fn) { setLayout(w, h); try { return fn(); } finally { setLayout(innerWidth, innerHeight); } }
  /** The foot (left edge + ground) the drawers would publish for an object kind in the current layout. */
  function fakeFoot(ext, kind) {
    const x = ext ? (PORTRAIT ? VW * .78 : VW * .87) : (PORTRAIT ? VW * .5 : VW * .765);
    const y = ext ? vergeY() : L.objFloor;
    const k = ext ? clamp(L.sprite / 272, .52, 1.08) : clamp(L.sprite / 272, .52, 1.18);
    setObjFoot(x, y, k, (ext ? FOOT_EXT : FOOT_ROOM)[kind]);
    return scene().objFoot;
  }
  /** Pose invariants for one object kind in the current layout; returns problems. */
  function poseProblems(ext, kind) {
    const bad = [], f = fakeFoot(ext, kind), T = TUNE.errand;
    for (let i = 0; i < 4; i++) {
      const g = errandGeom(i), rest = errandPose(i, 1, 0), tag = `${VW}x${VH} ${kind} #${i}`;
      if (rest.parts.length !== 1) { bad.push(tag + ': ' + rest.parts.length + ' parts at rest'); continue; }
      const p = rest.parts[0];
      if (!fin(p.x, p.y, p.sc)) bad.push(tag + ': non-finite rest pose');
      if (Math.abs(p.y - f.y) > .01) bad.push(tag + ': feet ' + p.y.toFixed(1) + ' not on the object line ' + f.y.toFixed(1));
      if (p.x - g.ht < -.5 || p.x + g.ht > VW + .5) bad.push(tag + ': partly off screen at rest');
      const clamped = Math.abs(p.x - (g.ht + 2)) < .01; // a narrow screen: the object's farthest bit may be overlapped, never the screen edge
      if (!clamped && p.x + g.ht > f.x - T.gap + .5) bad.push(tag + ': overlaps the object');
      for (const dir of [1, -1]) for (let u = 0; u <= 1.0001; u += .02) {
        const ps = errandPose(i, u, dir).parts;
        if (!ps.length) { bad.push(`${tag}: nobody drawn at u=${u.toFixed(2)}`); break; }
        if (!ps.every(q => fin(q.x, q.y, q.sc))) { bad.push(`${tag}: non-finite at u=${u.toFixed(2)}`); break; }
        const seen = ps.some(q => q.x + g.ht > 0 && q.x - g.ht < VW);
        if (!seen) { bad.push(`${tag}: fully off screen at u=${u.toFixed(2)}`); break; }
      }
      const start = errandPose(i, 0, 1).parts.find(q => q.front);
      if (!start || Math.abs(start.x - g.home.x) > .01 || Math.abs(start.y - g.home.y) > .01) bad.push(tag + ': does not start in his slot');
    }
    return bad;
  }

  /** A fresh expedition whose current room is a curio / stash, ready to approach. */
  async function curioRoom(type, name) {
    await DEV.toExplore(); const s = scene(), r = EXP.map.rooms[EXP.room];
    r.type = type; r.cleared = false; r.curio = name || CURIOS[0].n; s.busy = false; s.curioChoice = false;
    await sleep(120); // let the object draw once so its footprint is published
    return { s, r };
  }
  const settled = s => !s.busy && !s.errand && s.partyOff === 0 && s.doorOff === 0;

  async function smokeErrand(step) {
    await step('errand: the footprint table matches the drawn art', async () => {
      const bad = [], back = DEV.outlines();
      for (const k of Object.keys(FOOT_EXT)) {
        const e = leftEdge((g, x, y) => drawExteriorPropByKind(g, 0, k, x, y, 1, { camp: 1 }));
        if (!(Math.abs(e - FOOT_EXT[k]) <= 8)) bad.push('ext ' + k + ' art ' + e + ' table ' + FOOT_EXT[k]);
      }
      for (const k of Object.keys(FOOT_ROOM)) {
        const room = k === 'chest' ? { type: 'treasure' } : k === 'summitcross' ? { type: 'empty', peak: true } : ROOMS[k];
        const e = leftEdge((g, x, y) => k === 'brazier' ? propBrazier(g, 0, x, y) : k === 'shelterfire' ? propShelterFire(g, 0, x, y) : k === 'weatherhut' ? propWeatherHut(g, 0, x, y)
          : drawRoomPropKind(g, 0, room, x, y)); // the mine's and the summit's rests
        if (k === 'weatherhut' && e < FOOT_ROOM[k] - 20) continue; // its picture is as wide as the roof
        if (!(Math.abs(e - FOOT_ROOM[k]) <= 8)) bad.push('room ' + k + ' art ' + e + ' table ' + FOOT_ROOM[k]);
      }
      back(); return bad.length ? bad.slice(0, 12).join('; ') : true;
    });
    await step('room art: every picture a room asks for is on its sheet, and a sheet that comes late is painted in', async () => {
      const at = ROOM_ART.rooms.at, asked = [...Object.values(ROOM_WALL), ...Object.values(ROOM_FLOOR)].flatMap(p => p.n);
      const lost = asked.filter(n => !at[n]), idle = Object.keys(at).filter(n => !asked.includes(n));
      if (lost.length || idle.length) return `not on the sheet: ${lost}; never shown: ${idle}`;
      for (const p of [...Object.values(MINE_WALL), ...Object.values(MINE_FLOOR)]) for (const n of p.n) if (!ROOM_ART.mine.at[n]) return 'mine: no ' + n;
      const wall = { ...INT_PIECES(), ...MINE_PIECES(), ...PRISON_PIECES() }, near = { ...ROOM_FLOOR_PIECES, ...MINE_FLOOR_PIECES(), ...PRISON_FLOOR_PIECES() };
      for (const i in INT_ROOMS) { const r = INT_ROOMS[i];
        for (const k of [...r.wall, ...(r.small || [])]) if (!wall[k] && !['window', 'stairs', 'portrait', 'trophy', 'sconce'].includes(k)) return i + ' asks for ' + k;
        for (const k of r.near) if (!near[k]) return i + ' asks for ' + k; }
      await DEV.toExplore(); if (!await waitFor(() => roomPicsReady() && _intArt.size)) return 'no room was painted';
      roomPicCame(); if (_intArt.size || _intParts.size || INT_DOOR.size) return 'the room painted without it was kept';
      if (!await waitFor(() => _intArt.size)) return 'the room was not painted again';
      const g = document.createElement('canvas').getContext('2d'), part = (more, open) => stillMake(g, 'test', 'k', 0, 0, 9, 9, () => {}, more, open);
      part(false, true); roomPicCame(); const half = part(true, false), job = intRoomJob(intRoomKey(EXP.room, EXP.room)); STILLS.delete('test');
      job.next(); roomPicCame(); for (const _ of job); // sheets that come between two steps
      const g2 = intGeo(), look = intLook(EXP.map.rooms[EXP.room]), floor = intShared('floor', g2, look); _intParts.clear();
      floor.next(); ROOM_ERA.n++; for (const _ of floor); if (_intParts.size) return 'a half painted floor was kept';
      for (const n in WALL_STRIPS) if (!ROOM_ART[WALL_STRIPS[n][0]].at[n]) return 'no strip ' + n;
      for (const n in FLOORS) if (!ROOM_ART[FLOORS[n][0]].at[n]) return 'no floor ' + n;
      return half ? 'a half painted still was kept' : _intArt.size ? 'a half painted room was kept' : true; });
    await step('errand: pose is valid in every layout, object and rank (on screen, on the object line, beside it)', async () => {
      await DEV.toExplore(); const bad = [];
      for (const [w, h] of LAYOUTS) underLayout(w, h, () => {
        for (const k of Object.keys(FOOT_EXT)) bad.push(...poseProblems(true, k));
        for (const k of Object.keys(FOOT_ROOM)) bad.push(...poseProblems(false, k));
      });
      return bad.length ? bad.length + ' problems: ' + bad.slice(0, 3).join(' | ') : true;
    });
    await step('errand: the signpost / doors fade fully with the approach step, in both layouts', async () => {
      const T = TUNE.errand, fx = PARALLAX.far, bad = [];
      for (const port of [true, false]) {
        const was = PORTRAIT; PORTRAIT = port;
        try {
          const full = { doorOff: -T.camDelta[port ? 'port' : 'land'] * fx, partyOff: T.recedeStep };
          const none = { doorOff: 0, partyOff: 0 };
          if (!(approachRecede(full) >= .999)) bad.push((port ? 'portrait' : 'landscape') + ' not fully faded: ' + approachRecede(full));
          if (approachRecede(none) !== 0) bad.push('fades with no step');
        } finally { PORTRAIT = was; }
      }
      return bad.length ? bad.join('; ') : true;
    });
    await step('errand: Investigate -> hero walks to the curio, choices show, Leave it be walks him home', async () => {
      const { s } = await curioRoom('curio'); const go = approachObject();
      await sleep(40); if (!s.errand || s.errand.dir !== 1) return 'no hero started with the party step';
      await go; const e = s.errand;
      if (!e || e.u !== 1 || e.dir !== 0) return 'hero not standing at the curio: ' + JSON.stringify(e);
      if (!s.curioChoice || s.busy) return 'choices not offered';
      if (errandPose(errandIndex(), e.u, e.dir).parts.length !== 1) return 'not a single figure at rest';
      leaveCurio(); if (!(await waitFor(() => settled(s) && !s.curioChoice, 8000))) return 'did not settle: ' + JSON.stringify([s.busy, s.errand, s.partyOff]);
      return true;
    });
    await step('errand: choosing resolves on the hero who walked up, then everyone is home', async () => {
      const { s, r } = await curioRoom('curio'); await approachObject();
      const id = s.errand && s.errand.id; if (!id) return 'no hero out';
      resolveCurio(false); await sleep(60); if (!s.errand || s.errand.id !== id) return 'hero changed or left early';
      if (!(await waitFor(() => settled(s) && r.cleared, 12000))) return 'did not settle: ' + JSON.stringify([s.busy, s.errand, s.partyOff, r.cleared]);
      return true;
    });
    await step('errand: a stash loots in one click and the hero returns', async () => {
      const { s, r } = await curioRoom('treasure'); const g0 = EXP.gold; const go = approachObject();
      await sleep(40); if (!s.errand) return 'no hero started with the party step';
      await go; if (!(await waitFor(() => settled(s) && r.cleared, 12000))) return 'did not settle: ' + JSON.stringify([s.busy, s.errand, s.partyOff]);
      return EXP.gold > g0 || 'no loot';
    });
    await step('errand: a resize / rotation in the middle of the walk leaves him in the right place', async () => {
      const { s } = await curioRoom('curio'); const go = approachObject();
      try {
        await sleep(30); setLayout(390, 844); await sleep(60); setLayout(1280, 720); await sleep(40); setLayout(820, 1180);
        await go; const e = s.errand; if (!e || e.dir !== 0) return 'not standing: ' + JSON.stringify(e);
        await sleep(160); // a few frames so the object publishes its footprint in this layout
        const p = errandPose(errandIndex(), e.u, e.dir).parts;
        const g = errandGeom(errandIndex()), f = errandFoot();
        if (p.length !== 1 || !fin(p[0].x, p[0].y) || Math.abs(p[0].y - f.y) > .01) return 'bad pose after the resize: ' + JSON.stringify(p);
        if (p[0].x - g.ht < -.5 || p[0].x + g.ht > VW + .5) return 'off screen after the resize';
      } finally { setLayout(innerWidth, innerHeight); }
      leaveCurio(); return (await waitFor(() => settled(s), 8000)) || 'did not settle';
    });
    await step('errand: a stuck or orphaned errand heals itself', async () => {
      const { s } = await curioRoom('curio'); const hs = partyHeroes();
      s.errand = { id: 'nobody', u: 1, dir: 0 };
      if (!(await waitFor(() => !s.errand, 2000))) return 'orphan not dropped';
      s.errand = { id: hs[0].id, u: 1, dir: 0 }; s.busy = false; s.curioChoice = false;
      return (await waitFor(() => !s.errand, 4000)) || 'stuck errand not dropped';
    });
  }
  Object.assign(DEV, { smokeErrand });
})(window.DEV);
