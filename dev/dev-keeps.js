/* The Hollow Estate: checks that nothing is lost or won by leaving (run inside smoke(), suite tag "save" / "keeps"): the game closed after a
   death, in the middle of a turn or as foes appear, left for the title in a foe's turn; and wounds, moods and healing that are what the game says. */
'use strict';
(function (DEV) {
  const { toHub, toCombat, toExplore, waitFor } = DEV;
  const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY)).expedition;
  const plain = h => Object.assign(h, { quirks: [], trinkets: [], affliction: null, virtue: null, stress: 0, resolved: false });

  /** Who was whole stays whole when the most HP they can have changes; who is down is not lifted by harm. */
  async function woundsCheck() {
    await toHub({}); const h = plain(G.roster[0]), full = () => h.hp === maxHp(h); G.gold = 9e4; h.hp = maxHp(h); G.trinkets.push('t15');
    equipTrinket(h.id, 't15'); if (!full()) return `Bear Pelt Clasp: ${h.hp} of ${maxHp(h)}`;
    h.hp -= 5; unequipTrinket(h.id, 't15'); if (maxHp(h) - h.hp !== 5) return 'a trinket taken off changes the wounds';
    h.hp = maxHp(h); keepWounds(h, () => { h.quirks = ['Stout']; }); if (!full()) return 'a quirk leaves the hero hurt';
    keepWounds(h, () => { h.armor++; }); if (!full()) return 'armour leaves the hero hurt'; closeModal();
    h.hp = 0; hurtHero(h, 5); if (h.hp !== 0) return 'harm lifts a hero who is down'; keepWounds(h, () => { h.quirks = []; }); if (h.hp !== 0) return 'a quirk lifts them';
    h.hp = 3; hurtHero(h, 9); return h.hp === 1 || 'harm outside a fight kills'; }

  /** What is written of healing is what is healed. */
  function healCheck() { const h = plain(newHero('cantor', 0)), sk = CLASSES.cantor.skills.find(s => s.key === 'Mending Hymn');
    for (const t of TRINKETS.filter(x => x.mod.healPct)) { h.trinkets = [t.id]; const st = heroStats(h), got = healRange(sk.fx, st, 1000)[0] / (sk.fx.healP * 1000);
      if (Math.abs(got - 1 - t.mod.healPct / 100) > .005 || !t.d.includes(`+${t.mod.healPct}% healing`)) return `${t.n}: heals ×${got.toFixed(2)}, says ${t.d}`; }
    return true; }

  /** The game closed right after a death: the same fight goes on, without the fallen. */
  async function deathCheck() {
    const C = await toCombat({ enemies: 'servant,servant,servant' }), u = C.heroes[1], id = u.hero.id; C.enemies[0].hp = 4; C.queue = C.queue.filter(x => x !== u.uid);
    await killHero(u, 'A test.'); const e = stored(), cs = e && e.combatState; if (!cs) return 'the fight is not in the save';
    if (cs.enemies.map(x => x.key).join() !== 'servant,servant,servant' || cs.enemies[0].hp !== 4) return 'the foes are not those who stood there';
    if (cs.heroes.length !== 3 || cs.heroes.some(x => x.id === id)) return 'the fallen is still in the fight';
    G = load(); deserializeExp(G.expedition); if (!resumeCombat()) return 'the fight does not go on'; return EXP.combat.heroes.length === 3 || 'heroes in the fight: ' + EXP.combat.heroes.length; }

  /** A setting changed in the middle of a turn keeps the setting and leaves the turn as it began. */
  async function asideCheck() {
    const C = await toCombat({ enemies: 'servant,servant' }); EXP.prov.bandage = 3; snapshotCombat([C.activeUid, ...C.queue]); save(); const was = JSON.stringify(stored().combatState);
    C.phase = 'anim'; EXP.prov.bandage = 2; C.enemies[0].hp = 1; const m = muted; applyMute(!m); const e = stored(), g = JSON.parse(localStorage.getItem(SAVE_KEY)); applyMute(m);
    if (g.muted !== !m) return 'the setting is not kept'; if (e.prov.bandage !== 3) return 'the bandage is gone, its effect too'; return JSON.stringify(e.combatState) === was || 'the turn is saved by half'; }

  /** Closed while the foes are still appearing: the same foes wait. */
  async function introCheck() {
    await toExplore({}); const id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id]; Object.assign(r, { type: 'battle', cleared: false }); EXP.room = id; const going = enterRoomCombat();
    const want = EXP.combat.enemies.map(u => u.key).join(), cs = stored().combatState; if (!cs) return 'the foes are not in the save';
    if (cs.enemies.map(x => x.key).join() !== want) return 'other foes in the save'; await going; await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    EXP.combat = null; G.expedition = EXP; EXP = deserializeExp({ ...stored(), combatState: cs }); if (!resumeCombat()) return 'the fight does not begin';
    return await waitFor(() => EXP.combat && EXP.combat.phase === 'player' && EXP.combat.round === 1, 15000) || 'the first round does not begin'; }

  /** Left for the title in a foe's turn and continued: the turn that was left never ends, one fight goes on, and nobody acts twice in a round. */
  async function titleCheck() {
    const W = /** @type {any} */ (window), real = W.enemyAct, C = await toCombat({ enemies: 'servant,servant,servant' }); C.heroes.forEach(u => { u.maxHp = u.hp = 900; }); C.enemies.forEach(u => { u.maxHp = u.hp = 900; });
    snapshotCombat([C.activeUid, ...C.queue]); save(); let log = [], left = false, ghost = false;
    W.enemyAct = u => { const old = !left, p = real(u); log.push(EXP.combat.round + ':' + EXP.combat.enemies.indexOf(u)); p.then(() => { if (old && left) ghost = true; }); return p; };
    const play = until => waitFor(() => { const c = EXP && EXP.combat; if (c && c.phase === 'player' && c.activeUid !== null) passTurn(); return until(); }, 30000);
    try { if (!await play(() => log.length > 0)) return 'no foe acted'; exitToTitle(); left = true; log = []; continueGame(); hideGuide();
      if (!await waitFor(() => EXP && EXP.combat, 8000)) return 'no fight after Continue'; const r = EXP.combat.round;
      if (!await play(() => EXP.combat && EXP.combat.round > r + 2)) return 'the fight stands still'; } finally { W.enemyAct = real; }
    const twice = log.filter((x, i) => log.indexOf(x) !== i); if (ghost) return 'the turn that was left went on under the new fight'; return !twice.length || 'acted twice in a round: ' + twice.join(' '); }

  /** A mood that raises HP does so at once, and does not outlast a trip that came to nothing; words for the scribe make a trip count. */
  async function moodCheck() {
    const C = await toCombat({ enemies: 'servant' }), u = C.heroes[0]; plain(u.hero); u.hp = u.hero.hp = u.maxHp = maxHp(u.hero); const top = u.maxHp, pct = TUNE.stress.virtueChance; u.hero.stress = 120;
    const rolls = Math.random, i = VIRTUES.findIndex(v => v.key === 'Vigorous'); TUNE.stress.virtueChance = 1; Math.random = () => (i + .5) / VIRTUES.length;
    try { await checkResolve(u); } finally { Math.random = rolls; TUNE.stress.virtueChance = pct; }
    if (u.hero.virtue !== 'Vigorous') return 'the mood is ' + (u.hero.virtue || u.hero.affliction); if (u.maxHp !== maxHp(u.hero) || u.maxHp <= top || u.hp !== u.maxHp) return `HP ${u.hp} of ${u.maxHp}, before ${top}`;
    await toExplore({}); Object.assign(EXP, { fought: false, gold: 0, crests: 0, busts: 0, loot: [], winXp: 2 }); if (tripWasIdle()) return 'the XP from the scribe is lost'; EXP.winXp = 0;
    const h = partyHeroes()[0]; plain(h); h.virtue = 'Vigorous'; h.hp = maxHp(h); if (!tripWasIdle()) return 'the trip is not idle'; finishIdleTrip(true);
    return !h.virtue && h.hp === maxHp(h) || `at home: ${h.virtue}, HP ${h.hp} of ${maxHp(h)}`; }

  async function keepChecks(step) {
    await step('wounds: a change of the most HP keeps who was whole whole, and harm never lifts who is down', woundsCheck);
    await step('healing: a trinket heals as much more as it says', async () => healCheck());
    await step('closed right after a death: the same fight goes on without the fallen', deathCheck);
    await step('a setting changed in the middle of a turn: the save stays at the start of the turn', asideCheck);
    await step('closed as foes appear: the same foes wait', introCheck);
    await step('left for the title in a foe’s turn: one fight goes on, nobody acts twice', titleCheck);
    await step('a mood that gives HP gives it at once, and ends with a trip that came to nothing', moodCheck);
  }
  Object.assign(DEV, { keepChecks });
})(window.DEV);
