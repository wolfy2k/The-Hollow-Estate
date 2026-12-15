/* The Hollow Estate: dev URL fixtures (?fixture=hub|embark|explore|combat|exterior|summary).
   Jumps straight to a target game state in one navigation. Loaded after dev/dev-core.js. */
'use strict';
(function (DEV) {
  const { q, sleep, waitFor, nums } = DEV;

  async function toHub(p) {
    localStorage.clear(); newGame(); await sleep(60); closeModal();
    if (p.manor || p.done != null) { manorState(parseInt(p.done || '0', 10) || 0); render(); }
    if (p.tab) hubTab(p.tab);
  }
  /** Manor discovered with initial quests posted, then `done` counted manor expeditions. */
  function manorState(done) {
    G.locations.manor = 'discovered'; G.quests = defaultQuests(); revealInitialQuests();
    for (let i = 0; i < done; i++) questExpeditionDone(true);
  }
  async function toEmbark() { await toHub({}); gotoEmbark(); await sleep(60); }
  async function toExplore() {
    await toHub({ manor: 1 }); gotoEmbark(); await sleep(60); startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000);
    hideGuide();
  }
  /** Enter a fight with chosen enemies; hp/stress are per hero (fractions of max / absolute). */
  async function toCombat(p) {
    await toExplore();
    const keys = (p.enemies || 'hound,servant,servant,doll').split(',');
    const room = EXP.map.rooms[EXP.room];
    room.type = 'battle'; room.cleared = false;
    room.fled = keys.map(key => ({ key, hp: 9999 })); // reuses the "fled room keeps its enemies" path
    scene().busy = false; enterRoomCombat();
    await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    const C = EXP.combat, hp = nums(p.hp), st = nums(p.stress);
    C.heroes.forEach((u, i) => {
      if (hp[i] != null) {
        u.hp = Math.max(1, Math.round(u.maxHp * hp[i]));
        u.dispHp = u.hp; u.trailHp = u.hp; u.hero.hp = u.hp;
      }
      if (st[i] != null) { u.hero.stress = st[i]; u.dispStress = st[i]; }
    });
    return C;
  }
  async function toSummary() { await toExplore(); finishExpedition(true); await sleep(200); }
  /** Exterior expedition fixture ("The Ještěd Road"): &start=N &depth=N &camp=N &road=curio|ambush &curio=<name> */
  async function toExterior(p) {
    await toEmbark();
    const startN = Math.max(0, parseInt(p.start || '0', 10) || 0);
    if (G.path.best < startN) G.path.best = startN;
    UI.startCamp = startN; UI.mission = 'exterior'; applySuggestedProv(); startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && EXP.mode === 'exterior' && !scene().busy, 10000);
    hideGuide(); scene().enterT = 1;
    const campN = parseInt(p.camp || (p.milestone === '1' ? '1' : '0'), 10) || 0;
    const targetDepth = campN > 0 ? campN * TUNE.exterior.campInterval : Math.max(0, parseInt(p.depth || '0', 10) || 0);
    for (let d = EXP.depth || 0; d < targetDepth; d++) {
      const nextId = (EXP.map.adj[EXP.room] || [])[0];
      if (nextId == null) break;
      const nxt = EXP.map.rooms[nextId];
      nxt.visited = true; nxt.uncharted = false; nxt.cleared = true;
      EXP.prevRoom = EXP.room; EXP.room = nextId; EXP.turns++; EXP.explored++;
      EXP.depth = nxt.depth || (d + 1); EXP.maxDepth = Math.max(EXP.maxDepth || 0, EXP.depth);
      EXP.foeDepth = EXP.depth; EXP.gold += 65;
      expandCrossroads(nextId);
    }
    { const r = EXP.map.rooms[EXP.room]; if (r.type === 'milestone') campRecordArrival(r); }
    if ((EXP.depth || 0) > 0 && !p.road) {
      showBanner('THE JEŠTĚD ROAD',
        `Depth ${EXP.depth} · ${extDangerText(EXP.depth)} — push deeper, return via a Camp or Signal Flare.`, false, 2200);
    }
    if (p.road === 'curio') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'curio', curioName: (EXT_CURIOS.find(c => c.n === p.curio) || EXT_CURIOS[0]).n, resolved: false };
      startRoadCurio(EXP.roadLeg);
    } else if (p.road === 'ambush') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'ambush', resolved: false };
      enterRoadAmbush(EXP.roadLeg);
      await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    }
    updateHUD(); await sleep(80);
  }

  /** ?fixture=curio[&hero=N&curio=N]: an interior curio, approached (the choices are showing, hero N is out). */
  async function toCurio(p) {
    await toExplore(); const r = EXP.map.rooms[EXP.room];
    r.type = 'curio'; r.cleared = false; r.curio = CURIOS[parseInt(p.curio || '0', 10) % CURIOS.length].n;
    if (p.hero != null) DEV.errandHero = parseInt(p.hero, 10);
    scene().busy = false; await approachObject(); await sleep(150);
  }
  /** ?fixture=stash[&hero=N]: an interior stash, not yet approached (tap it: the hero loots in one click). */
  async function toStash(p) {
    await toExplore(); const r = EXP.map.rooms[EXP.room];
    r.type = 'treasure'; r.cleared = false; if (p.hero != null) DEV.errandHero = parseInt(p.hero, 10);
    scene().busy = false; updateHUD(); await sleep(150);
  }

  const FIXTURES = { curio: toCurio, stash: toStash, hub: toHub, embark: toEmbark, explore: toExplore, combat: toCombat, summary: toSummary, exterior: toExterior };
  async function runFixture(name, p) {
    const f = FIXTURES[name];
    if (!f) throw new Error('unknown fixture ' + name + ' (have: ' + Object.keys(FIXTURES).join(', ') + ')');
    return f(p || Object.fromEntries(q.entries()));
  }

  Object.assign(DEV, { toHub, toEmbark, toExplore, toCombat, toSummary, toExterior, runFixture });
  window.__dev = { runFixture };
})(window.DEV);
