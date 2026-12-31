/* The Hollow Estate: checks of how things move: what a foe's attack looks like, who stands where while a blow is told, the way to a new
   rank, on whose legs, how they turn, the walk from the fire (run inside smoke(), suite tag "control" / "motion"). */
'use strict';
(function (DEV) {
  const { toCombat, waitFor } = DEV;
  const skillsIn = table => Object.entries(table).flatMap(([k, e]) => e.skills.map(s => /** @type {[string, Skill]} */ ([k, s])));
  /** A fight that nothing ends: strong heroes, foes that live. */
  async function fight(enemies) {
    const C = await toCombat({ enemies, cls: 'knight,warden,hunter,cantor', level: '6' }); hideGuide();
    C.enemies.forEach(u => { u.maxHp = u.hp = 900; });
    C.heroes.forEach(u => { u.maxHp = u.hp = 900; u.hero.stress = 0; u.hero.affliction = null; });
    return C; }
  /** Run fn in a fight against these foes, with every blow landing and no next turn; `over()` says whether the turn is done. */
  async function alone(enemies, fn) {
    const C = await fight(enemies), W = /** @type {any} */ (window), end = W.endTurn, most = TUNE.combat.hitMax; let done = 0;
    W.endTurn = async () => { done++; }; TUNE.combat.hitMax = 100;
    try { return await fn(C, () => done > 0); } finally { W.endTurn = end; TUNE.combat.hitMax = most; } }
  const sure = s => ({ ...s, acc: 999, crit: 0 });

  function lookCheck() {
    const bad = [], foes = skillsIn(ENEMIES);
    for (const [k, s] of [...foes, ...skillsIn(CLASSES)])
      if (s.look && (!FXSHOT[s.look] || !SND[SHOT_SND[s.look]])) bad.push(`${k}, ${s.key}: "${s.look}" has no picture or no sound`);
    for (const [k, s] of foes)
      if (!s.mult && !s.look && !['self', 'ally', 'allA'].includes(s.to)) bad.push(`${k}, ${s.key}: goes up to the party and strikes nobody`);
    const lunge = ENEMIES.wolf.skills.find(s => s.key === 'Whiteout Lunge'), kind = lunge && skillKind({ side: 'enemy' }, lunge);
    if (kind !== 'melee') bad.push('the wolf\'s lunge is a ' + kind);
    return !bad.length || bad.slice(0, 5).join('; '); }

  /** At the game's own speed: the last cry sets out 220 ms before the first lands. Three times as fast that was 73 ms, two late frames. */
  const volleyCheck = () => alone('hound,servant', async (C, over) => {
    const W = /** @type {any} */ (window), fly = W.flyProjectile; scene().speed = 1; let most = 0, now = 0;
    W.flyProjectile = async (...a) => { most = Math.max(most, ++now); await fly(...a); now--; };
    executeSkill(C.enemies[0], sure(ENEMIES.hound.skills.find(x => x.key === 'Baying Howl')), [...C.heroes]);
    const ended = await waitFor(over, 20000); W.flyProjectile = fly;
    return !ended ? 'the howl did not end' : most === 4 || `${most} at a time: the howl goes to one hero after another`; });

  /** Whoever strikes the last blow is back in line before the fallen is gone; nobody steps into a blow that is still being struck. */
  const homeCheck = () => alone('servant,hound', async (C, over) => {
    const u = C.enemies[0], h = C.heroes[0], W = /** @type {any} */ (window), hurt = W.damageUnit;
    scene().speed = 3; let went = false, home = false;
    W.damageUnit = async t => { went = u.lunging; t.hp = 0; t.dead = true; await killHero(t, 'test');
      home = !u.lunging && Math.hypot(u.x - u.homeX, u.y - u.homeY) < 12; };
    try {
      executeSkill(u, sure(ENEMIES.servant.skills.find(x => skillKind(u, x) === 'melee')), [h]);
      if (!await waitFor(over, 20000) || C.heroes.includes(h)) return 'the hero did not fall';
    } finally { W.damageUnit = hurt; }
    if (!went) return 'the servant did not go up to him';
    if (!home) return 'the servant stands in mid-blow until the hero is gone';
    const w = C.heroes[1], x = w.x; w.homeX = x + 200; C.closing = 'hero'; u.lunging = true; await DEV.sleep(200);
    const waits = Math.abs(w.x - x) < 1; u.lunging = false;
    const goes = await waitFor(() => Math.abs(w.x - x) > 60, 4000); layoutCombat();
    return waits && goes || `the ranks close while a blow is struck: waits ${waits}, goes ${goes}`; });

  /** A new rank: the figure, its size and its plate set off together and arrive together. */
  const rankCheck = () => alone('servant,hound', async C => {
    const h = C.heroes[0];
    if (!await waitFor(() => h.plateX != null && Math.abs(h.plateX - h.homeX) < 1 && Math.abs(h.scale - h.homeScale) < .002, 4000)) return 'he never stands still';
    const x = h.plateX, size = h.scale; shiftUnit(h, 2);
    if (Math.abs(h.homeX - x) < 20) return 'he did not change his rank';
    if (Math.abs(h.plateX - x) > 1) return 'his plate is there before him';
    if (Math.abs(h.scale - size) > .001) return 'his size changes at once';
    const there = () => Math.abs(h.plateX - h.homeX) < 2 && Math.abs(h.scale - h.homeScale) < .005 && Math.abs(h.x - h.homeX) < 2;
    return await waitFor(there, 4000) || 'he does not arrive'; });

  const joltCheck = () => alone('servant,hound', async (C, over) => {
    if (PORTRAIT) return 'this check needs a wide screen';
    const u = C.heroes[0], t = C.enemies[0]; let far = 0;
    scene().speed = 3; addMod(u, { dmg: 900 }, 9, 'test');
    const blow = CLASSES.knight.skills.find(x => skillKind(u, x) === 'melee' && x.mult > 0 && x.to.includes(1)); t.hp = t.maxHp = 9000; let now = 0;
    Object.defineProperty(t, 'recoil', { configurable: true, get: () => now, set: v => { now = v; far = Math.max(far, Math.abs(v)); } });
    executeSkill(u, sure(blow), [t]);
    if (!await waitFor(over, 20000)) return 'the turn did not end';
    return far > 3 && far <= L.spacing * .36 + 1 || `a heavy blow throws him ${Math.round(far)} px, a rank is ${Math.round(L.spacing)}`; });

  /** The heroes leave the fire so that each has the road to himself. */
  async function fireCheck() {
    await DEV.toVillage({ up: '1' }); const geo = villageGeo(), [gx, gy] = vPt(geo, V_FIRE[0] - .3, VMID);
    for (let n = 2; n <= 5; n++) {
      const at = villageFireStarts(geo, n);
      const there = at.map((ms, i) => { const [x, y] = villageFireSeat(geo, i).to; return ms + Math.hypot(x - gx, y - gy) / V_DEPART * 1000; });
      there.sort((a, b) => a - b);
      if (at.some(ms => ms < 500)) return 'somebody leaves the fire before the village is seen';
      if (there.some((ms, i) => i && ms - there[i - 1] < 1400)) return n + ' heroes meet on the road: ' + there.map(Math.round); }
    return true; }

  /** A house being built has no lights yet; reduced motion stills the windows and the meters. */
  async function stillCheck() {
    await DEV.toVillage({ up: '1' }); const world = $('#vworld'), rm = document.body.classList.contains('reduce-motion');
    const css = (/** @type {Element} */ e) => getComputedStyle(e), add = cls => { const e = document.createElement('b'); e.className = cls; world.append(e); return e; };
    while ((world.children.length + 1) % 3) add(''); // the next one is a third child: the rule of the flicker counts them
    const lit = add('vh'), site = add('vh vc'), site2 = add('vh vc'), site3 = add('vh vc');
    for (const e of [lit, site, site2, site3]) e.innerHTML = '<i class="vwins"></i>';
    const win = e => css(e.firstElementChild).animationName;
    try {
      if (win(lit) !== 'vwin') return 'the windows do not flicker: ' + win(lit);
      if ([site, site2, site3].some(e => win(e) !== 'vcShow')) return 'a house being built has its lights on: ' + [site, site2, site3].map(win);
      document.body.classList.add('reduce-motion');
      if (win(lit) !== 'none') return 'the windows flicker under Reduced motion';
      const bar = add('bar'); bar.innerHTML = '<i></i>';
      return !parseFloat(css(bar.firstElementChild).transitionDuration) || 'a meter slides under Reduced motion';
    } finally { document.body.classList.toggle('reduce-motion', rm); render(); } }

  /** What legs the heroes are drawn on, frame by frame: fn(id, x, pose, flip) for every hero figure while `run` lasts. */
  async function watchLegs(run, fn) {
    const W = /** @type {any} */ (window), one = W.drawSprite, many = W.drawSprites;
    const see = (x, y, o) => { if (o && /^h/.test(o.slot || '')) fn(o.slot.slice(1), x, y, o.pose || {}, !!o.flip); };
    W.drawSprite = function (c, i, x, y, h, o) { see(x, y, o); return one.apply(this, arguments); };
    W.drawSprites = function (c, list) { for (const a of list) see(a[0], a[1], a[4]); return many.apply(this, arguments); };
    try { return await run(); } finally { W.drawSprite = one; W.drawSprites = many; } }
  /** Ground a figure covers while it stands (px), by hero. */
  function glides() {
    const at = {}, sum = {};
    return { sum, see(id, x, y, pose) { const a = at[id], legs = pose.go != null || pose.run != null || !!pose.on || pose.strike != null;
      if (a && !legs && !a.legs) sum[id] = (sum[id] || 0) + Math.min(60, Math.hypot(x - a.x, y - a.y)); at[id] = { x, y, legs }; } }; }
  const most = o => Math.max(0, ...Object.values(o));

  /** A hero who changes his rank, or steps up into a gap, walks there. */
  const stepsCheck = () => alone('servant,hound', async C => {
    if (!pressOn()) return true;
    await waitFor(() => C.heroes.every(h => Math.abs(h.x - h.homeX) < 1), 4000); await DEV.sleep(300);
    const g = glides(), h = C.heroes[0]; let walked = false;
    const ended = await watchLegs(async () => { shiftUnit(h, 1); return waitFor(() => Math.abs(h.x - h.homeX) < 1 && !h.going, 4000); },
      (id, x, y, pose) => { g.see(id, x, y, pose); if (id === String(h.hero.id) && pose.go != null) walked = true; });
    return !ended ? 'he does not arrive' : !walked ? 'he is pushed over the floor, his legs stand still'
      : most(g.sum) < 8 || `${Math.round(most(g.sum))} px over the floor without a step`; });

  /** A foe out of a lunge's reach: he runs up to it and home again, and does not face it as he runs away from it. */
  const runCheck = () => alone('servant,hound', async (C, over) => {
    if (!pressOn()) return true; if (PORTRAIT) return 'this check needs a wide screen';
    const u = C.heroes[3], t = C.enemies[1], blow = CLASSES.knight.skills.find(x => skillKind(u, x) === 'melee' && x.mult > 0);
    if (Math.abs(t.homeX - u.homeX) < UH(u) * 1.5) return 'the foe is within reach';
    let up = 0, home = 0, wrong = 0, was = u.x;
    const ended = await watchLegs(async () => { executeSkill(u, sure(blow), [t]); return waitFor(over, 20000); },
      (id, x, y, pose, flip) => { if (id !== String(u.hero.id)) return; const dx = x - was; was = x;
        if (!pose.on || pose.on.run == null || Math.abs(dx) < 1) return; if (dx > 0) up++; else home++; if (flip !== dx < 0) wrong++; });
    await waitFor(() => Math.abs(u.x - u.homeX) < 1, 4000);
    return !ended ? 'the turn did not end' : up && home && !wrong && Math.abs(u.x - u.homeX) < 1
      || `runs up ${up}, home ${home} frames, ${wrong} the wrong way round, ${Math.round(u.x - u.homeX)} px off his place`; });

  /** Those behind set off a little later and stand on the ground until then; who goes back turns with a step, never on the spot. */
  async function rowCheck() {
    if (!pressOn()) return true;
    await DEV.toExplore({ mission: 'captive' }); const s = scene(), g = glides(), spot = [], last = {}; let turns = 0;
    await watchLegs(async () => { s.partyOff = s.partyOffT = 120; await DEV.sleep(150); s.busy = true; await returnWalk(); s.busy = false; await DEV.sleep(150); },
      (id, x, y, pose, flip) => { if (s.walking || s.gait) g.see(id, x, y, pose);
        if (last[id] !== undefined && last[id] !== flip) { turns++; if (pose.go == null && pose.run == null) spot.push(id); } last[id] = flip; });
    return !turns ? 'nobody turns round' : spot.length ? spot.length + ' turn round on the spot'
      : most(g.sum) < 8 || `${Math.round(most(g.sum))} px over the ground before the first step`; }

  /** Riding home the party leaves the fire: it does not stand there until the summary covers it. */
  async function boardCheck() {
    if (!pressOn()) return true;
    await DEV.toExterior({ start: 4, camp: 5 }); const s = scene(); await waitFor(() => !s.busy && !!s.gather, 6000); await DEV.sleep(200);
    const at = {}, from = {}; let steps = 0;
    const ended = await watchLegs(async () => { extractAtMilestone(); return waitFor(() => !$('#summary').hidden, 8000); },
      (id, x, y, pose) => { from[id] = from[id] ?? x; at[id] = x - from[id]; if (pose.go != null) steps++; });
    const far = Math.max(...Object.values(at)); returnToVillage();
    return ended && steps && far > gaitStepPx() || `the summary: ${ended}, ${steps} steps, ${Math.round(far)} px on their way`; }

  async function motionChecks(step) {
    await step('motion: every throw, cry and spell has its picture and sound; what strikes nobody stays where it stands', lookCheck);
    await step('motion: what is meant for everybody flies at everybody at once', volleyCheck);
    await step('motion: whoever struck is back in line before the fallen is gone, then the ranks close', homeCheck);
    await step('motion: a hero, his size and his plate go to a new rank together', rankCheck);
    await step('motion: a heavy blow jolts, it throws nobody through the line', joltCheck);
    await step('motion: heroes leave the fire one behind the other', fireCheck);
    await step('motion: a house being built is dark, and reduced motion stills windows and meters', stillCheck);
  }
  /** Whose legs move with him: only where the figures are posed (tools/smoke.mjs gives this group an emulated GPU). */
  async function legChecks(step) {
    await step('legs: a hero goes to a new rank on his legs', stepsCheck);
    await step('legs: he runs up to a foe out of reach and home again', runCheck);
    await step('legs: nobody slides before his first step or turns round on the spot', rowCheck);
    await step('legs: riding home they leave the fire', boardCheck);
  }
  Object.assign(DEV, { motionChecks, legChecks });
})(window.DEV);
