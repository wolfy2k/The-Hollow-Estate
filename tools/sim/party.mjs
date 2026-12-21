/* Party strength specs and fresh heroes for the simulator. */

export const DEFAULT_CLASSES = ['knight', 'warden', 'hunter', 'cantor']; // the starting party of freshGame()

/** "L4g5s5" -> {level:4, gear:5, skill:5}; "L3g3s2" etc. Level is the SHOWN level (1..), gear = weapon = armour tier. */
export function parseParty(s) {
  const m = /^L(\d+)g(\d+)s(\d+)$/i.exec(s.trim());
  if (!m) throw new Error(`party "${s}": expected L<level>g<gear>s<skill>, e.g. L4g5s5`);
  return { level: +m[1], gear: +m[2], skill: +m[3], label: `L${m[1]}g${m[2]}s${m[3]}` };
}

/** A fresh campaign (the game's freshGame) whose roster is the given classes at the given strength: no quirks, no trinkets,
    stress 0, full HP. Level/gear/skill are written straight into the hero (beyond today's caps if asked: the stat formulas
    in heroStats / maxHp extend). Returns the hero ids. */
export function setupParty(w, spec, classes = DEFAULT_CLASSES, stress = 0) {
  const ctx = w.ctx;
  w.run('G=freshGame(); G.roster=[];');
  const ids = classes.map(cls => {
    const h = ctx.newHero(cls, 0);
    Object.assign(h, { level: spec.level - 1, weapon: spec.gear, armor: spec.gear, skill: spec.skill, quirks: [], trinkets: [],
      stress, affliction: null, virtue: null, resolved: false });
    h.xp = ctx.xpForLevel(Math.min(h.level, 3)); h.hp = ctx.maxHp(h);
    ctx.G.roster.push(h); return h.id;
  });
  return ids;
}
