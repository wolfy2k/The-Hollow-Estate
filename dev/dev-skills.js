/* The Hollow Estate: checks of the hero skill rules (run inside smoke(); suite tag "control" / "skills").
   Rules of js/skills.js and js/combat-rules.js: unlocks by level, rest and uses, combos, the shown stun chance, guard, taunt, block, ward,
   strike back, extra turn, blight burst, a reload in the middle of a fight. */
'use strict';
(function (DEV) {
  const { toCombat, waitFor } = DEV;
  /** A fight with this party (classes front to back) at a shown level; returns {C, u: units by class, foe}. */
  async function setup(cls, level = 5, enemies = 'servant,servant,servant') {
    const C = await toCombat({ enemies, cls, level: String(level) });
    const u = Object.fromEntries(C.heroes.map(x => [x.hero.cls, x]));
    C.heroes.forEach(x => { x.hero.quirks = []; x.hero.affliction = null; }); return { C, u, foe: C.enemies };
  }
  const skill = (cls, key) => { const s = CLASSES[cls].skills.find(x => x.key === key); if (!s) throw new Error('no skill ' + key); return s; };
  /** The hero acts now with the skill; resolves when a hero may act again. */
  async function act(C, u, sk, targets) {
    C.activeUid = u.uid; C.phase = 'player'; C.queue = C.queue.filter(id => id !== u.uid); executeSkill(u, sk, targets);
    await waitFor(() => !EXP.combat || C.phase === 'player' && C.activeUid !== null, 20000); }

  function dataCheck() {
    for (const [k, c] of Object.entries(CLASSES)) {
      if (c.skills.length !== TUNE.combat.skillLevels.length) return k + ' has ' + c.skills.length + ' skills';
      if (!(c.skills[0].mult > 0) || c.skills[0].cd || c.skills[0].uses) return k + ': the first skill must be an attack that is always ready';
      if (c.skills[5].uses !== 1) return k + ': the master skill is not once per fight';
      if (!(c.special.i < 3) || !c.special.say || !EMBLEM[k]) return k + ' has no special';
      if (!(c.swap < 3) || c.swap === c.special.i) return k + ': no skill to swap';
      const bad = placesOf(k); if (bad) return `${k}: ${bad}`;
      const st = heroStats(newHero(k, 5));
      for (const s of c.skills) {
        if (!skillTags(s, st).length && !(s.mult > 0)) return `${k}: ${s.n} says nothing on its card`;
        if (/undefined|NaN/.test(skillFacts(s, st).join() + skillTags(s, st).join())) return `${k}: ${s.n} has a broken text`;
        if (!(s.mult > 0) && !skillFacts(s, st).length) return `${k}: ${s.n} explains nothing`; } }
    const h = newHero('knight', 0), n = l => heroSkills({ ...h, level: l }).length;
    if ([0, 1, 2, 3, 4, 5].map(n).join() !== '3,3,4,4,4,4') return 'skills by level: ' + [0, 1, 2, 3, 4, 5].map(n);
    const b = heroSkills({ ...h, level: 5, pick: 4 }); const m = l => heroSkills({ ...h, level: l, pick: 5 })[3];
    if (m(5) !== CLASSES.knight.skills[5] || m(3) !== CLASSES.knight.skills[3]) return 'the master skill comes at the wrong level';
    return b[3] === CLASSES.knight.skills[4] || 'the chosen skill is not carried';
  }

  /** Whatever a save says, a hero carries three or four different open skills, the two fixed ones among them, and every pair can be chosen. */
  function placesOf(cls) { const h = newHero(cls, 0), c = CLASSES[cls];
    const sets = l => { const out = new Set();
      for (const third of [undefined, 0, 1, 2, 3, 4, 5]) for (const pick of [0, 1, 2, 3, 4, 5]) {
        const x = { ...h, level: l, third, pick }, has = heroPlaces(x);
        if (has.length !== (l < 2 ? 3 : 4) || new Set(has).size !== has.length || has.some(i => !skillOpen(x, i))) return has.join();
        if (has[0] !== c.special.i || [0, 1, 2].some(i => i !== c.swap && !has.includes(i))) return has.join();
        out.add(has.slice(2).sort().join()); }
      return out.size; };
    const wrong = [1, 1, 3, 3, 6, 6].findIndex((n, l) => sets(l) !== n);
    return wrong < 0 ? '' : `Level ${wrong + 1} carries ${sets(wrong)}`; }

  async function limitsCheck() {
    const { C, u, foe } = await setup('knight,reaver,cantor,witch'); const bash = skill('knight', 'Lantern Bash'), hymn = skill('cantor', 'Mending Hymn');
    C.activeUid = u.knight.uid; spendSkill(u.knight, bash); updateHUD();
    if (skillReady(u.knight, bash)) return 'a used stun is ready at once';
    if (!$$('.skill-card.rest').length) return 'the card does not show the rest';
    const waits = []; while (restLeft(u.knight, bash) && waits.length < 9) { tickRound(u.knight); waits.push(restLeft(u.knight, bash)); }
    if (waits.length !== bash.cd + 1) return 'rested ' + waits.length + ' round starts';
    for (let i = 0; i < hymn.uses; i++) spendSkill(u.cantor, hymn);
    C.activeUid = u.cantor.uid; updateHUD();
    if (skillReady(u.cantor, hymn) || !skillDisabledReason(u.cantor, hymn)) return 'a heal beyond its uses';
    G.tutDone = false; G.tut = {}; settings().tutOff = false; turnTips(u.cantor);
    if (!G.tut.special) return 'nobody explains the gold medallion';
    if ($$('.skill-card.special .sp-med').length !== 1) return 'the bar does not mark one special';
    turnTips(u.cantor); if (!G.tut.limits) return 'nobody explains the limits';
    turnTips(u.cantor); if (!G.tut.belt) return 'nobody says that a move or Pass uses the turn';
    // combos and the honest stun chance
    const shard = skill('witch', 'Ice Shard'), t = foe[0], plain = targetPreview(u.witch, shard, t).dmg[1];
    t.dazed = 2; const hot = targetPreview(u.witch, shard, t).dmg[1];
    if (!(hot > plain * 1.4) || !comboHot(shard, t)) return `no combo on a dazed foe: ${plain} -> ${hot}`;
    turnTips(u.witch); if (!G.tut.combo) return 'nobody explains the gold card';
    if (stunChance(bash.fx, t) !== 0) return 'a dazed foe can be stunned';
    t.dazed = 0; const real = t.key; t.key = 'krakonos'; const pct = stunChance(bash.fx, t), text = skillFacts(bash, unitStats(u.knight), t).join(); t.key = real;
    return (pct === Math.max(0, bash.fx.stun - ENEMIES.krakonos.stunRes) && text.includes(pct + '% stun')) || `Krakonoš: shown ${text}, real ${pct}`;
  }

  async function protectCheck() {
    const { u, foe } = await setup('knight,hussite,nun,cantor'); const k = u.knight, h = u.hussite, n = u.nun;
    skillBoons(k, n, { guard: 3 }); const f = foeTarget([n]);
    if (f.t !== k || f.guarded !== n) return 'the guard does not step in';
    k.stun = true; if (foeTarget([n]).t !== n) return 'a stunned guard still steps in'; k.stun = false;
    skillBoons(k, u.cantor, { guard: 3 }); if (n.guard) return 'one hero guards two allies';
    h.taunt = 3; for (let i = 0; i < 12; i++) if (foeTarget([k, h, n]).t !== h) return 'a foe ignored the taunt';
    foe[0].nextSkill = null; const sk = nextSkillOf(foe[0]), it = intentOf(foe[0]);
    if (Array.isArray(sk.to) && sk.to.includes(2) && (it.tgt !== '2' || !it.lured)) return 'the plate does not point at the taunting hero: ' + it.tgt;
    n.block = 1; if (blockBlow(n, 10) !== 5 || n.block !== 0 || blockBlow(n, 10) !== 10) return 'block';
    n.ward = 2; n.hp = 0; n.dd = true; for (let i = 0; i < 12; i++) await damageUnit(n, 9); if (n.dead) return 'killed under a ward';
    const hp = foe[0].hp; h.riposte = { m: .8, r: 2 }; await strikeBack(h, foe[0], 5);
    if (!(foe[0].hp < hp)) return 'no strike back';
    const stand = skill('knight', 'Stand Behind Me'), bash = skill('knight', 'Lantern Bash'); k.riposte = null; skillOwn(k, stand, stand.fx);
    if (!k.riposte || k.riposte.r !== stand.fx.guard || !/strikes back/.test(skillFacts(stand, unitStats(k)).join())) return 'the Knight guards but does not strike back, or does not say so';
    foe[0].mark = 0; skillStatus(bash, foe[0], unitStats(foe[0]), bash.fx, unitStats(k));
    return foe[0].dead || foe[0].mark > 0 || 'the lantern does not light the foe up';
  }

  /** A strengthening skill reaches everyone it names; Relic Ward shields in the same breath. */
  async function boonCheck() {
    const { C, u } = await setup('knight,pilgrim,cantor,witch');
    for (const [who, name, to, mod] of [['pilgrim', 'Relic Ward', [u.knight], 'dmg'], ['witch', 'Rime Armour', C.heroes, 'prot'], ['cantor', 'Bell of Dawn', C.heroes, 'dmg']]) {
      const sk = skill(who, name), got = new Set();
      const all = () => { to.forEach(h => { if (h.buffs.some(b => b.src === sk.key && b.mod[mod] === sk.fx.buff[mod]) && (h.block || 0) >= (sk.fx.block || 0)) got.add(h); }); return got.size === to.length; };
      C.activeUid = u[who].uid; C.phase = 'player'; C.queue = C.queue.filter(id => id !== u[who].uid); executeSkill(u[who], sk, [...to]);
      await waitFor(() => all() || !EXP.combat || C.phase === 'player' && C.activeUid !== u[who].uid && C.activeUid !== null, 8000);
      if (!all()) return `${name} reached ${got.size} of ${to.length}`;
      await waitFor(() => !EXP.combat || C.phase === 'player' && C.activeUid !== null, 20000);
    }
    return true;
  }

  async function turnsCheck() {
    const { C, u, foe } = await setup('knight,alchemist,nun,hunter'); const n = u.nun, a = u.alchemist;
    a.dots = { bleed: { dmg: 3, rounds: 3 } }; const hp = a.hp; C.queue = C.queue.filter(id => id !== a.uid); // it has already acted
    await act(C, n, skill('nun', 'Turn the Glass'), [a]);
    if (C.activeUid !== a.uid) return 'the ally does not act next';
    if (a.hp !== hp) return 'bleeding ticked on a borrowed turn';
    // a reload keeps limits and statuses
    a.block = 2; a.guard = { by: u.knight.uid, r: 2 }; snapshotCombat([a.uid, ...C.queue]); const cs = JSON.parse(JSON.stringify(EXP.combatState));
    const back = cs.heroes.map((s, i) => makeHeroUnit(heroById(s.id), i)); restoreRules(back, cs.heroes);
    const n2 = back.find(x => x.hero.cls === 'nun'), a2 = back.find(x => x.hero.cls === 'alchemist');
    if (!restLeft(n2, skill('nun', 'Turn the Glass')) || a2.block !== 2 || !a2.guard || a2.guard.by !== back.find(x => x.hero.cls === 'knight').uid)
      return 'a reload lost the limits or statuses';
    // the Catalyst cashes in the blight, a sweep hits both front foes
    const t = foe[0]; t.maxHp = t.hp = 200; t.dots.blight = { dmg: 5, rounds: 2 }; await skillAfter(a, t, { detonate: 1.7 }, 1, true);
    return (t.hp === 200 - 17 && !t.dots.blight) || 'blight burst: ' + t.hp;
  }

  /** A tap on one figure is enough: a skill for everyone takes everyone (whole party, every foe, every rank a sweep reaches). */
  async function tapAllCheck() {
    const { C, u, foe } = await setup('warden,witch,cantor,cantor', 5, 'servant,servant,servant,servant'); hideGuide();
    const tap = t => { const s = scene(), cv = $('#game'), r = cv.getBoundingClientRect(), z = s._camZoom || s.zoom; // toVirtual, backwards
      const o = toVirtual(cv, r.left, r.top), e = { clientX: r.left + (t.homeX - o.x) * z, clientY: r.top + (cy(t) - o.y) * z, bubbles: true, pointerType: 'touch' };
      cv.dispatchEvent(new PointerEvent('pointerdown', e)); cv.dispatchEvent(new PointerEvent('pointerup', e)); };
    const use = async (hero, key, t, word) => { const sk = skill(hero.hero.cls, key); if (!skillsOf(hero).includes(sk)) hero.hero.pick = CLASSES[hero.hero.cls].skills.indexOf(sk);
      foe.forEach(f => { f.hp = f.maxHp = 500; }); C.heroes.forEach(h => { h.hero.stress = 50; });
      C.activeUid = hero.uid; C.phase = 'player'; C.queue = C.queue.filter(id => id !== hero.uid); scene().busy = false; updateHUD(); selectSkill(skillsOf(hero).indexOf(sk));
      if (!$('#preview').textContent.includes(word)) return `${key}: the preview does not say "${word}"`;
      const met = new Set(), own = window.skillTarget; window.skillTarget = (a, k, x, ...rest) => { if (a === hero) met.add(x.uid); return own(a, k, x, ...rest); };
      try { tap(t); if (C.phase !== 'anim') return key + ': the tap did nothing'; await waitFor(() => !EXP.combat || C.phase === 'player' && C.activeUid !== null, 20000); }
      finally { window.skillTarget = own; }
      const want = sk.to === 'allA' ? C.heroes : sk.to === 'allE' ? foe : foe.slice(0, 2);
      return want.every(x => met.has(x.uid)) && met.size === want.length || `${key}: a tap on one reached ${met.size} of ${want.length}`; };
    for (const a of [[C.heroes[2], 'Bell of Dawn', C.heroes[0], 'Whole party'], [u.witch, 'Whiteout', foe[1], 'All foes'], [u.warden, 'Halberd Sweep', foe[1], 'All in reach']]) {
      const ok = await use(...a); if (ok !== true) return ok; }
    return true;
  }

  async function skillChecks(step) {
    await step('skills: a tap on one figure is enough for a skill that takes everyone', tapAllCheck);
    await step('skills: every class has six, opened by level, each with whole texts', dataCheck);
    await step('skills: rest and uses hold, combos and the real stun chance are shown', limitsCheck);
    await step('skills: guard, taunt, block, ward and strike back', protectCheck);
    await step('skills: a skill with two gifts gives both, to everyone it names', boonCheck);
    await step('skills: an extra turn, a reload in mid-fight, the blight burst', turnsCheck);
  }
  Object.assign(DEV, { skillChecks });
})(window.DEV);
