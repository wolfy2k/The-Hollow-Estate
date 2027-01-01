/* The Hollow Estate: checks of how foes think, the regions of the road and the big attacks announced by a shadow (js/combat-foes.js; run inside smoke(), suite tag "control" / "foes"). */
'use strict';
(function (DEV) {
  const { toCombat, waitFor } = DEV;
  /** A fight in which nothing happens by chance: no shadows but those the check casts, no misses, foes that live. */
  async function setup(enemies, level = 20) {
    const C = await toCombat({ mission: 'short', enemies, cls: 'knight,warden,hunter,cantor', level: '3' }); hideGuide(); EXP.locScale = { ...EXP.locScale, camp: level };
    C.enemies.forEach(e => { e.maxHp = e.hp = 400; }); C.heroes.forEach(h => { h.maxHp = h.hp = 300; h.dots = {}; h.hero.stress = 0; h.hero.quirks = []; h.hero.affliction = null; });
    EXP.torch = 60; return { C, foe: C.enemies[0], h: C.heroes }; }
  const cast = (C, u) => { const p = omenPlan(u); if (p) C.omen = { by: u.uid, ...p, acts: 0, age: 0, fast: false }; return C.omen; };
  /** Let foe u take its turn alone; resolves when it is over. */
  async function turn(C, u) { C.queue = [C.heroes[0].uid]; C.activeUid = u.uid; C.phase = 'anim'; enemyAct(u);
    await waitFor(() => !EXP.combat || C.phase === 'player', 20000); }

  /** Run fn while every blow lands (the game caps a hit at TUNE.combat.hitMax, so a high acc alone still misses now and then). */
  async function sureHits(fn) { const T = TUNE.combat, m = T.hitMax, a = TUNE.omen.acc, w = WEAK_BLOW.acc, c = TUNE.omen.chance;
    T.hitMax = 100; TUNE.omen.acc = WEAK_BLOW.acc = 999;
    try { return await fn(); } finally { T.hitMax = m; TUNE.omen.acc = a; WEAK_BLOW.acc = w; TUNE.omen.chance = c; } }

  function tableCheck() {
    for (const k in FOE_KINDS) if (!OMENS[k] || !OMEN_SIGNS[k] || !TUNE.omen.from[k]) return 'kind ' + k + ' has no name, sign or camp';
    for (const e of Object.keys(FOE_KIND)) { if (!ENEMIES[e]) return 'no such foe: ' + e; if (!(SHADES[e] > 0)) return e + ' has no entry in SHADES (dev/make_shades.py)'; }
    for (const k of SUP_ART) { const p = foePic(k, true), im = IMG[`assets/e-${p}.webp`]; if (!SUPERIORS[k] || FOE_KIND[k] && !(SHADES[p] > 0) || !im || im._bad) return p + ' has no name, shade or picture'; }
    const blind = [...Object.keys(ENEMIES), ...SUP_ART.map(k => foePic(k, true))].filter(k => !FOE_FACE[k]); if (blind.length) return 'no portrait in FOE_FACE: ' + blind.join();
    const none = Object.keys(ENEMIES).filter(e => !FOE_KIND[e] && !['servant', 'steward', 'perkmistr', 'krakonos', 'alpha'].includes(e));
    return !none.length || 'foes without a kind: ' + none.join(); }

  async function planCheck() {
    const { C, h } = await setup('hulk,wolf,widow,vodnik'); const [hulk, wolf, widow, vodnik] = C.enemies;
    if (omenPlan(wolf) || omenPlan(widow)) return 'a shadow for a party that is whole and calm';
    h[2].hp = 90; h[3].hp = 0; h[3].dd = true; h[1].hero.stress = 60;
    if (omenPlan(wolf).to !== h[2].uid) return 'the hunter does not choose the worst wounded (never one at Death\'s Door)';
    if (omenPlan(widow).to !== h[1].uid) return 'the dread does not choose the most stressed';
    const d = omenPlan(vodnik), v = d && unitByUid(d.to); if (!v || skillsAt(v, d.dest) >= skillsAt(v, rankOf(v) + 1)) return 'the drag costs its victim nothing';
    C.omen = { by: hulk.uid, ...omenPlan(hulk), acts: 0, age: 0, fast: false };
    if (omenTargets(C.omen).map(x => rankOf(x)).join() !== '0,1') return 'the heavy blow does not mean the front two';
    EXP.locScale.camp = 2; if (omenPlan(wolf) || !omenPlan(hulk)) return 'the kinds do not come in one after another';
    EXP.map.rooms[C.roomId].type = 'boss'; C.omen = null; const ch = TUNE.omen.chance; TUNE.omen.chance = 1; let took;
    try { took = omenTurn(hulk); } finally { TUNE.omen.chance = ch; EXP.map.rooms[C.roomId].type = 'battle'; }
    return !took || 'a shadow in a boss\'s room'; }

  async function roundCheck() {
    const { C, foe, h } = await setup('hulk,servant'); TUNE.omen.chance = 1;
    const before = h.map(x => x.hp); await turn(C, foe);
    if (!C.omen || C.omen.by !== foe.uid || h.some((x, i) => x.hp !== before[i])) return 'the foe did not give up its turn for a shadow';
    C.omen.acts = 0; C.queue = [foe.uid, h[2].uid, h[0].uid]; C.order = [foe.uid, h[2].uid, h[0].uid]; omenFair(C);
    if (C.queue.join() !== [h[2].uid, foe.uid, h[0].uid].join() || C.order[1] !== foe.uid) return 'it strikes before any hero could answer';
    C.omen.acts = 1; const hp = h.map(x => x.hp); await turn(C, foe);
    if (C.omen || !(h[0].hp < hp[0] && h[1].hp < hp[1]) || h[2].hp !== hp[2]) return 'the blow did not land on the front two: ' + h.map((x, i) => hp[i] - x.hp);
    await turn(C, foe); return !C.omen || 'two shadows in a row from one foe'; }

  async function answerCheck() {
    const { C, h } = await setup('wolf,ghoul'); const wolf = C.enemies[0]; h[3].hp = 60;
    if (!cast(C, wolf)) return 'no shadow'; skillBoons(h[0], h[3], { guard: 3 }); const k = h[0].hp, c = h[3].hp; TUNE.omen.chance = 0; await turn(C, wolf);
    if (h[3].hp !== c || !(h[0].hp < k)) return 'the guard does not take the blow';
    cast(C, wolf); skillStatus({ key: 'x' }, wolf, unitStats(wolf), { stun: 999 }, null);
    if (C.omen || !C.omenGone || C.omenGone.how !== 'broken') return 'a stun does not break the shadow';
    cast(C, wolf); snapshotCombat([h[0].uid, wolf.uid]); const s = JSON.parse(JSON.stringify(EXP.combatState)), o = omenLoad(s.omen, C.heroes, C.enemies);
    if (!o || o.by !== wolf.uid || o.to !== C.omen.to || o.kind !== 'hunt') return 'a reload loses the shadow';
    EXP.torch = 10; if (/Cantor|b>/.test(omenSay(C.omen).replace(/<b class="foe">.*?<\/b>/g, '')) || omenNote(h[3])) return 'Flickering light says whom it means';
    EXP.torch = 0; if (omenSay(C.omen) || omenNote(wolf)) return 'a warning in Pitch Black';
    EXP.torch = 60; if (!omenNote(h[3]) || !omenNote(wolf) || !foeHabit(wolf)) return 'a tap explains nothing';
    const to = C.omen.to; h[2].hp = 100; h[3].hero.name = 'Test'; const n = G.graveyard.length; await killHero(h[3], 'test'); G.graveyard.length = n;
    return (C.omen && C.omen.to !== to) || 'the shadow still means the dead'; }

  /** A spoiled big attack leaves the foe open: the next blow that lands is a sure crit, once; dead foes and plain stuns do not count. */
  async function openCheck() {
    const { C, foe, h } = await setup('wolf,servant'), hit = byKey(skillsOf(h[0]), 'oath') || skillsOf(h[0]).find(s => s.mult > 0), plain = { ...hit, crit: -999, fx: {} };
    const strike = async t => { const hp = t.hp; C.phase = 'anim'; await skillTarget(h[0], plain, t, C, scene(), unitStats(h[0]), {}, true, 1); return hp - t.hp; };
    skillStatus({ key: 'x' }, foe, unitStats(foe), { stun: 999 }, null); if (foe.open) return 'a plain stun opens a foe';
    foe.stun = false; h[3].hp = 60; cast(C, foe); skillStatus({ key: 'x' }, foe, unitStats(foe), { stun: 999 }, null);
    if (!foe.open || !statusOpen(foe)) return 'a stun that breaks the shadow does not open the foe, or its card does not say so';
    if (targetPreview(h[0], plain, foe).crit !== 100) return 'the preview does not promise a crit';
    const a = await strike(foe), again = foe.open; if (!(a > 0) || again) return 'the crit is not used up by the blow that lands';
    const top = Math.round(unitStats(h[0]).dmg[1] * plain.mult * (1 + unitStats(h[0]).dmgPct / 100)), bot = Math.round(unitStats(h[0]).dmg[0] * plain.mult * TUNE.combat.critMult * (1 - unitStats(foe).prot / 100));
    if (a < bot - 1) return 'not a crit: ' + a + ' of ' + bot + '-' + top;
    foe.stun = false; foe.dazed = 0; TUNE.omen.chance = 0; skillBoons(h[0], h[3], { guard: 3 }); cast(C, foe); await turn(C, foe);
    if (!foe.open) return 'a blow caught by the guard does not open the foe';
    const s = ruleState(foe); foe.open = false; restoreRules([foe], [{ rules: s }]); if (!foe.open) return 'a reload closes it'; foe.open = false;
    h[0].guard = h[3].guard = null; cast(C, foe); await turn(C, foe); if (foe.open) return 'a blow that landed as meant opens the foe';
    // a hero's drag or shove opens the foe it has moved, not one that had nowhere to go; the foes' own drags open nobody
    const all = Object.values(CLASSES).flatMap(c => c.skills), pulls = all.filter(s => s.fx && (s.fx.pull || s.fx.push)), [a1, b1] = C.enemies;
    if (pulls.some(s => !s.fx.open || !/stands open/.test(skillFacts(s, unitStats(h[0])).join()))) return 'a moving skill does not open the foe, or does not say so';
    const hook = pulls.find(s => s.fx.pull), push = pulls.find(s => s.fx.push), use = (s, t) => skillStatus(s, t, unitStats(t), s.fx, unitStats(h[0]));
    use(hook, a1); if (a1.open) return 'a foe that did not move stands open'; use(hook, b1); if (!b1.open || C.enemies[0] !== b1) return 'a dragged foe is not open'; b1.open = false;
    use(push, b1); if (!b1.open || C.enemies[0] !== a1) return 'a shoved foe is not open';
    use({ key: 'y' , fx: { pull: 2 } }, h[3]); return !h[3].open || 'a dragged hero stands open'; }
  const statusOpen = u => { unitInfo(u); return /Open:/.test($('#preview .who').textContent); };

  /** The card of a tapped figure shows all its words and its Close; the Alpha still shows its intent, the others only a habit. */
  async function cardCheck() {
    const { C, h } = await setup('alpha,wolf'), [alpha, wolf] = C.enemies; h[3].hp = 60; C.phase = 'player'; cast(C, wolf); h[3].dots.bleed = { dmg: 2, rounds: 3 }; h[3].mark = 2;
    const pv = $('#preview'), words = u => { unitInfo(u); return $('#preview .who').textContent; };
    const fits = () => { const b = pv.querySelector('.btn').getBoundingClientRect(), t = pv.querySelector('.who'); return pv.scrollHeight <= pv.clientHeight + 1 && t.scrollWidth <= t.clientWidth + 1 && b.right <= innerWidth && b.top >= 0; };
    if (!/leaps at this hero/.test(words(h[3])) || !fits()) return 'the hero\'s card is cut or says nothing';
    if (!/next round/.test(words(wolf)) || !fits()) return 'the foe\'s card is cut or says nothing';
    if (!/Intent:/.test(words(alpha)) || !statusChips(alpha).length) return 'the Alpha hides its intent'; C.omen = null;
    return (/wounded/.test(words(wolf)) && !/Intent:/.test(words(wolf))) || 'an ordinary foe shows an intent, or no habit'; }

  /** Ordinary foes last longer the further the camp, set pieces do not; the camp fire closes most wounds, a location's rest room few. */
  async function sturdyCheck() {
    const T = TUNE.combat.sturdy; await DEV.toExterior({}); const at = c => { EXP.foeDepth = campDepthOf(c) || 0; return foeSturdy(); };
    const v = [at(0), at(6), at(T.fullCamp), at(20)]; if (v[0] !== 1 || v[1] <= 1 || v[1] >= T.road || v[2] !== T.road || v[3] !== T.road) return 'road: ' + v.join();
    EXP.foeDepth = null; const room = EXP.map.rooms[EXP.room], type = room.type; room.type = 'boss'; const b = foeSturdy(); room.type = type; if (b !== 1) return 'a set piece got the bonus';
    const hs = partyHeroes(); hs.forEach(x => { x.hp = 10; }); await restRoom(TUNE.exterior.restHeal);
    const bad = hs.filter(x => x.hp < 10 + (maxHp(x) - 18) * .74 || x.hp >= maxHp(x)); if (bad.length) return 'the camp fire: ' + hs.map(x => x.hp + '/' + maxHp(x));
    hs.forEach(x => { x.hp = 10; }); await restRoom(); return hs.every(x => x.hp <= 18) || 'a location rest heals like the camp fire'; }

  /** Ordinary turns: no skill twice in a row, none wasted, the target its kind goes for, never a foe that only stands there. */
  async function thinkCheck() {
    const { C, h } = await setup('wolf,widow,dancer,vodnik'); const [wolf, widow, dancer] = C.enemies;
    for (const u of C.enemies) for (let i = 0; i < 12; i++) { const l = usableSkills(u); if (l.length < 2) continue;
      u.lastSkill = pick(l).key; u.nextSkill = null; if (nextSkillOf(u).key === u.lastSkill) return u.name + ' repeats itself'; }
    const bite = { key: 'b', n: 'b', from: [1], to: [1, 2, 3, 4], mult: 1, fx: { bleed: [2, 3, 60] } }, all = h.filter(x => !x.dead), n = {};
    h[0].dots.bleed = { dmg: 1, rounds: 3 }; for (let i = 0; i < 40; i++) if (foeAim(all, wolf, bite) === h[0]) return 'bleeds a hero who bleeds already';
    h[0].dots = {}; h[2].hp = 60; h[3].hp = 0; h[3].dd = true; h[1].hero.stress = 70;
    const share = (u, t) => { let k = 0; for (let i = 0; i < 400; i++) k += +(foeAim(all, u, WEAK_BLOW) === t); return k / 400; };
    n.wolf = share(wolf, h[2]); n.widow = share(widow, h[1]); n.dd = share(wolf, h[3]);
    if (n.wolf < .55 || n.widow < .55 || n.dd > .2) return 'targets: ' + JSON.stringify(n);
    h[3].dd = false; h[3].hp = 300; TUNE.omen.chance = 0;
    C.enemies.filter(e => e !== dancer).forEach(e => { e.dead = true; }); C.enemies = [dancer]; dancer.nextSkill = null;
    const own = usableSkills(dancer).length, hp = h.reduce((a, x) => a + x.hp, 0); await turn(C, dancer);
    return own ? 'the Dancer can attack from the front' : h.reduce((a, x) => a + x.hp, 0) < hp || 'a foe out of its place only stands there'; }

  /** Most foes of a stretch are of its region; the camp's message names none of them. */
  async function regionCheck() {
    const R = TUNE.exterior.regions; for (let i = 0; i < R.length; i++) { const bad = R[i].pool.filter(k => !FOE_KIND[k]);
      if (bad.length || (i && R[i].from <= R[i - 1].from)) return 'region ' + R[i].id + ': ' + (bad.join() || 'out of order'); }
    if (extRegion(2) || extRegion(3).id !== 'woods' || extRegion(8).id !== 'bog' || extRegion(60) !== R[R.length - 1]) return 'regions by camp are off';
    await DEV.toExterior({}); const main = { woods: 'hunt', bog: 'drag', quarry: 'wind', graves: 'dread' }, out = [];
    for (const r of R.filter(x => main[x.id])) { EXP.foeDepth = campDepthOf(r.from) + 1; let n = 0, k = 0;
      for (let i = 0; i < 120; i++) enemyComposition({ type: 'battle', threat: 2 }).forEach(e => { n++; k += +(FOE_KIND[e] === main[r.id]); });
      if (k / n < .5) out.push(r.id + ' ' + Math.round(100 * k / n) + ' %'); }
    return !out.length || 'too few of the region\'s kind: ' + out.join(', '); }

  /** Superiors: who may be one, how much stronger it is, that it is kept through a reload and a flight, and what beating it gives. */
  async function superiorCheck() { const T = TUNE.superior, keep = T.chance;
    const bad = Object.keys(ENEMIES).filter(k => !!SUPERIORS[k] === !!(ENEMIES[k].big || ENEMIES[k].boss || k === 'alpha')); if (bad.length) return 'in or out of SUPERIORS: ' + bad.join();
    const { C, h } = await setup('ghoul,hulk'), rise = lv => { EXP.locScale.camp = lv; const es = [makeEnemyUnit('ghoul', 0), makeEnemyUnit('hulk', 1)], hp = es[0].maxHp;
      supRise(es); return { es, hp, n: es.filter(u => u.sup).length }; };
    T.chance = [1, 1];
    try { if (rise(T.from - 1).n) return 'a superior before its camp';
      const r = rise(T.from), [u] = r.es; if (r.n !== 1 || !u.sup) return 'the big foe rose, or nobody';
      if (u.maxHp !== Math.round(r.hp * T.hp) || u.name !== SUPERIORS.ghoul || u.img !== 'assets/e-ghoul-sup.webp') return 'its HP, name or picture';
      const plain = unitStats({ ...u, sup: false }).dmg[1]; if (Math.abs(unitStats(u).dmg[1] / plain - T.dmg) > .001) return 'its damage'; }
    finally { T.chance = keep; }
    const share = lv => { let n = 0; for (let i = 0; i < 600; i++) n += rise(lv).n; return n / 600; }, lo = share(T.from), hi = share(T.full);
    if (lo > .25 || hi < .42 || hi > .58) return 'chance ' + lo + ' ' + hi;
    const f = C.enemies[0]; supMake(f); C.sup = f.key; const st = JSON.parse(JSON.stringify(combatState(C, [])));
    if (!combatFrom(st, false) || !EXP.combat.enemies[0].sup || EXP.combat.sup !== 'ghoul') return 'a reload lost it';
    const es = [makeEnemyUnit('ghoul', 0)], full = es[0].maxHp; foesKept(es, [{ key: 'ghoul', hp: 1, sup: true }]);
    if (!es[0].sup || es[0].maxHp !== Math.round(full * T.hp) || es[0].hp >= es[0].maxHp) return 'a flight changed it';
    const p = partyHeroes(); p.forEach(x => { x.hp = 1; x.stress = 50; }); supBeaten({ sup: null }); if (p[0].hp !== 1) return 'heart without a superior';
    const say = supBeaten(EXP.combat); return say.includes(SUPERIORS.ghoul) && p.every(x => x.stress === 50 - T.calm && x.hp === Math.round(1 + maxHp(x) * T.heal)) || 'what it gives'; }

  async function foeChecks(step) {
    await step('foes: a superior is stronger, comes from its camp on, survives a reload and a flight, and beating it helps', superiorCheck);
    await step('foes: every foe has a kind, a sign and a shade', tableCheck);
    await step('foes: a shadow means the right hero, from its camp on, never in a boss\'s room', planCheck);
    await step('foes: the shadow costs a turn, the blow comes next round, after at least one hero', () => sureHits(roundCheck));
    await step('foes: ordinary turns: no repeats, nothing wasted, the target its kind goes for, never idle', () => sureHits(thinkCheck));
    await step('foes: a spoiled big attack leaves the foe open for one sure crit', () => sureHits(openCheck));
    await step('foes: the card of a tapped figure is never cut, and the Alpha keeps its intent', cardCheck);
    await step('foes: sturdier the further the camp, and the camp fire closes most wounds', sturdyCheck);
    await step('foes: every region of the road has its own danger', regionCheck);
    await step('foes: guard, stun, a reload, the light and a death change it as they should', () => sureHits(answerCheck));
  }
  Object.assign(DEV, { foeChecks });
})(window.DEV);
