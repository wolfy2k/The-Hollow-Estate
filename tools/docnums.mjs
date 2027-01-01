#!/usr/bin/env node
/* Numbers in the docs that belong to the code (part of `npm run check`).
   1. A setting named in a rule doc must exist: `TUNE.stress.roadMult`, or short `stress.roadMult`.
   2. A value that a doc repeats on purpose is written in one piece, `TUNE.stress.roadMult=1.3` (also PROVISIONS, ENEMIES, CLASSES),
      and must be what the game really has. `TUNE.stress.roadMult` (1.3) or `TUNE.stress.roadMult` 1.3 is refused: nobody would check it.
   3. Tables that are only copies of game data are generated between `<!-- gen:NAME ARG -->` and `<!-- /gen -->` (GEN below).
   The game's own data and words are read from the simulator's world (tools/sim/engine.mjs), so nothing is parsed by hand.
   Usage: node tools/docnums.mjs            write the generated tables anew, then check
          node tools/docnums.mjs --check    exit 2 when a table is stale, 1 when a name or value is wrong */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { join } from 'node:path';
import { ROOT, makeWorld } from './sim/engine.mjs';

const w = makeWorld({ seed: 1 });
w.run('G=freshGame()'); // the prices of a new campaign: nobody has walked the road yet
const get = path => { let o; path.split(/[.[\]]+/).filter(Boolean).forEach((k, i) => { o = i ? o?.[k] : w.run(k); }); return o; };
const ROOTS = 'TUNE|PROVISIONS|ENEMIES|CLASSES', TUNE = get('TUNE');
/* Plans, picture prompts and measurements tell of older versions of the game: their numbers are history. */
const docs = ['CLAUDE.md', 'README.md', 'TODO.md', ...readdirSync(join(ROOT, 'docs'))
  .filter(f => f.endsWith('.md') && !/^(PLAN-|ART-|BALANCE-DATA|CODEMAP)/.test(f)).map(f => 'docs/' + f)];

/* ---- generated tables ---- */
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n');
const purse = c => ['crests', 'busts'].filter(k => c?.[k])
  .map(k => `${c[k]} ${k === 'crests' ? '◆' : '♟'}`).join(' + ') || '–';
const GEN = {
  /** One hero's six skills in the game's own words, for a Level 4 hero without upgrades. */
  skills(cls) {
    const rows = w.run(`(()=>{ const h={...newHero('${cls}',3),weapon:0,armor:0,skill:0,quirks:[],trinkets:[]},st=heroStats(h),c=CLASSES['${cls}'];
      return c.skills.map((s,i)=>({at:skillLevel(i),n:s.n,special:i===c.special.i,swap:i===c.swap,from:s.from,to:s.to,
       facts:[...(s.mult>0?['x'+s.mult+' damage']:[]),...skillFacts(s,st),
        ...['riposte','selfRiposte'].filter(k=>s.fx?.[k]).map(k=>'(strikes back at '+Math.round(s.fx[k][0]*100)+'% strength)')]})); })()`);
    const span = a => a.length > 1 ? `${a[0]}-${a.at(-1)}` : `${a[0]}`;
    const to = { ally: 'ally', allA: 'party', self: 'self', allE: 'all foes' };
    return table(['Level', 'Skill', 'Ranks', 'What it does'], rows.map(s => [s.at, `${s.n}${s.special ? ' ★' : ''}${s.swap ? ' ⇄' : ''}`,
      `${span(s.from)} › ${typeof s.to === 'string' ? to[s.to] : span(s.to)}`, s.facts.join(' · ')]));
  },
  /** What a new campaign pays in the village (nobody has walked the road yet). */
  prices() {
    const ups = w.run('UPGRADES.map(u=>({id:u.id,cost:Array.from({length:upMax(u)},(_,l)=>u.cost(l))}))');
    const sum = { crests: 0, busts: 0 };
    ups.forEach(u => u.cost.forEach(c => { for (const k in sum) sum[k] += c[k] || 0; }));
    const houses = get('VBUILD').map(b => [b.n, b.cost ? b.cost + 'g' : 'free',
      ups.find(u => u.id === b.up)?.cost.map(purse).join(', ') || '–']);
    houses.push(['**All**', get('VBUILD').reduce((a, b) => a + b.cost, 0) + 'g', purse(sum)]);
    const care = [['Tavern', 'relief', 'tavern'], ['Abbey', 'relief', 'abbey'],
      ['Sanitarium: affliction', 'san', 'aff'], ['Sanitarium: bad quirk', 'san', 'quirk']]
      .map(([n, f, k]) => [n, ...[0, 3, 5].map(l => w.run(`${f}Cost('${k}',{level:${l}})`) + 'g')]);
    const sites = w.run(`Object.entries(TUNE.works.sites).map(([k,s])=>[WORKSITES[k].n,s.cost+'g',
      Object.entries(s.plans).map(([p,x])=>WORKSITES[k].plans[p]+': '
      +(x.goods?TUNE.works.goods[1]+' provisions':x.xp?'+'+x.xp+' XP':x.gold+'g')+', +'+x.stress+' stress').join(' · ')])`);
    const S = TUNE.shop, gear = S.gearLevelMult.map((m, l) => [`Level ${l + 1}${l === S.gearLevelMult.length - 1 ? ' and up' : ''}`,
      ...S.gearPrice.map(p => Math.round(p * m / 5) * 5 + 'g')]);
    return [table(['House', 'Building', 'Upgrades, one after another'], houses),
      table(['Care (best camp 0, no upgrades)', 'Level 1', 'Level 4', 'Level 6'], care),
      table(['Weapon, armour or training to step', ...S.gearPrice.map((_, i) => i + 1)], gear),
      table(['Worksite', 'Building', 'A week of a Level 2 hero'], sites)].join('\n\n');
  },
  /** Provisions: price, limits, what they do. */
  provisions() {
    const S = TUNE.shop;
    return table(['Provision', 'Price at best camp 0', 'At most in a pack', 'In the store', 'Restock to', 'Road pack', 'Quest pack', 'Long quest', 'What it does'], Object.entries(get('PROVISIONS')).map(([k, p]) =>
      [p.n, p.price + 'g', p.max, p.max * S.storeMult, S.restock[k] || 0, S.packs.road[k] || 0, S.packs.quest[k] || 0, S.packs.long[k] || 0, p.d]));
  },
  /** The classes' own numbers, before levels and gear. */
  classes() {
    return table(['Class', 'Key', 'HP', 'Damage', 'Speed', 'Dodge', 'Protection', 'Crit', 'At the start'], Object.entries(get('CLASSES')).map(([k, c]) =>
      [c.name, `\`${k}\``, c.hp, c.dmg.join('–'), c.spd, c.dodge, c.prot, c.crit, get('HERO_QUEST_CLASSES').includes(k) ? 'prisoner' : 'yes']));
  },
  /** Every foe: numbers of its own (before the camp's scale), its kind of big attack, where it lives, what it does. */
  foes() {
    const kinds = { wind: 'winds up', hunt: 'hunts', dread: 'frightens', drag: 'drags' }, all = get('WIND_ALL'), kindOf = get('FOE_KIND');
    const X = TUNE.exterior, L = get('LOCATIONS'), in_ = (o, k) => JSON.stringify(o ?? '').includes(`"${k}"`);
    const estate = [1, 2, 3].map(t => w.run(`estateFoes(${t})`));
    // the two that lead a heavy group on the road and in the estate, and the Alpha of the hunt, are named in the code (extComposition, enemyComposition, huntComposition)
    const led = { knight: ['road (leads heavy groups)', 'The Hollow Estate (the same)'], revenant: ['road (leads heavy groups)', 'The Hollow Estate (the same)'], alpha: ['`wolfroad`'] };
    const where = k => [...(led[k] || []), ...(X.comp.some(r => in_(r.pool, k)) ? ['road'] : []), ...new Set(X.regions.filter(r => in_(r.pool, k)).map(r => `${r.id} ${r.from}`)),
      ...L.filter(l => l.id === 'estate' ? in_(estate, k) : in_(l.foes, k) || in_(l.heavy, k)).map(l => l.n),
      ...get('MISSIONS').filter(m => in_([m.foes, m.foeMix], k)).map(m => `\`${m.id}\``)].join(', ') || '–';
    const span = a => a.length > 1 ? `${a[0]}-${a.at(-1)}` : `${a[0]}`, to = { allE: 'all', allA: 'its side', self: 'itself', ally: 'a comrade' };
    const fx = s => Object.entries(s.fx || {}).filter(([k]) => k !== 'rounds').map(([k, v]) => k === 'bleed' || k === 'blight' ? `${k} ${v[0]} for ${v[1]} (${v[2]}%)`
      : k === 'debuff' ? `${w.run(`modsText(${JSON.stringify(v)})`)} for ${s.fx.rounds || 2}` : k === 'stun' ? `stun ${v}%` : k === 'mark' ? 'marks'
        : k === 'moveSelf' ? `moves ${v < 0 ? 'forward' : 'back'} ${Math.abs(v)}` : k === 'healSelf' ? `heals itself ${v}` : `${k} ${v}`);
    return table(['Foe', 'As a superior', 'HP', 'Damage', 'Speed', 'Dodge', 'Prot.', 'Crit', 'Stun res.', 'Big attack', 'Where', 'Skills (from › at ranks)'], Object.entries(get('ENEMIES')).map(([k, e]) =>
      [`${e.name} \`${k}\``, get('SUPERIORS')[k] || '–', e.hp, e.dmg.join('–'), e.spd, e.dodge, e.prot, e.crit, e.stunRes || 0, kindOf[k] ? kinds[kindOf[k]] + (all.includes(k) ? ' at all' : '') : '–', where(k),
        e.skills.map(s => `**${s.n}** ${span(s.from)} › ${typeof s.to === 'string' ? to[s.to] : span(s.to)}: ${[`x${s.mult}`, ...(s.stress ? [`stress ${s.stress}`] : []), ...fx(s)].join(', ')}`).join('; ')]));
  },
  /** Quirks, moods and trinkets with what they do. */
  traits() {
    const rows = (l, side) => l.map(q => [q.n, side, q.d]);
    return [table(['Quirk', '', 'What it does'], [...rows(get('QUIRKS_POS'), 'good'), ...rows(get('QUIRKS_NEG'), 'bad')]),
      table(['Mood', '', 'What it does', 'May refuse a turn'], [...get('AFFLICTIONS').map(a => [a.n, 'affliction', a.d, Math.round(a.refuse * 100) + '%']),
        ...get('VIRTUES').map(a => [a.n, 'virtue', a.d, '–'])]),
      table(['Trinket', 'From', 'What it does'], get('TRINKETS').map(t => { const l = get('LOCATIONS').find(x => x.bossTrinket === t.id);
        return [t.n, t.unique ? l ? `the boss of ${l.n}` : '–' : 'anywhere', t.d]; }))].join('\n\n');
  },
  /** Every curio, where it stands and what it can give. */
  curios() {
    const sets = [['Mountain Road', get('EXT_CURIOS')], ['The Hollow Estate', get('CURIOS')], ['Prisons and every rescue', get('PRISON_CURIOS')],
      ...get('LOCATIONS').filter(l => l.curios).map(l => [l.n, l.curios])];
    const odds = l => (l || []).map(o => `${o[0]} ${Math.round(o[1] * 100)}%`).join(', ') || '–';
    return table(['Where', 'Find', 'Bare hands', 'Item', 'With the item'], sets.flatMap(([n, l]) => l.map((c, i) =>
      [i ? '' : n, c.n, odds(c.bare), c.item ? get('PROVISIONS')[c.item].n : '–', odds(c.withItem)])));
  },
  /** Every quest of every place, in road order: where, how long, how hard, what it pays. */
  places() {
    const head = ['Place', 'Camp', 'Quest', 'Rooms', 'As hard as camp', 'Pay', 'First clear', 'Advised level'];
    return table(head, w.run(`LOCATIONS.flatMap(l=>l.missions.map((id,i)=>{
      const m=MISSIONS.find(x=>x.id===id),s=missionScale(m),f=(l.firstClear||TUNE.quests.firstClear)[id];
      return [i?'':l.n,i?'':TUNE.exterior[l.tune],'\`'+id+'\` '+m.n,m.rooms,s.camp,
       missionReward(m,s)+'g',f,[...new Set(l.rec[id])].join('–')]; }))`).map(r => r.map(c => c && typeof c === 'object' ? purse(c) : c)));
  },
};

/* ---- run ---- */
const check = process.argv.includes('--check'), bad = [], stale = [];
for (const d of docs) {
  const old = readFileSync(join(ROOT, d), 'utf8');
  // every opening mark needs its own end before the next one: else a table would be written over the text between them
  const marks = [...old.matchAll(/^<!-- (gen:|\/gen)/gm)].map(m => m[1] === '/gen');
  if (marks.length % 2 || marks.some((end, i) => end !== !!(i % 2))) { bad.push(`${d}  a <!-- gen:... --> or <!-- /gen --> without its other half`); continue; }
  const text = old.replace(/^(<!-- gen:(\w+) ?(\w*) -->\n)[\s\S]*?^(<!-- \/gen -->)$/gm, (m, a, name, arg, z) => {
    if (!GEN[name]) { bad.push(`${d}  no generated table is called '${name}' (GEN in tools/docnums.mjs)`); return m; }
    return a + GEN[name](arg) + '\n' + z; });
  if (text !== old) { stale.push(d); if (!check) writeFileSync(join(ROOT, d), text); }
  text.split('\n').forEach((l, i) => {
    for (const { 1: span, index } of l.matchAll(/`([^`]+)`/g)) {
      const m = span.match(new RegExp(`^((?:${ROOTS})(?:\\.\\w+|\\[\\d+\\])+)(?:=(.+))?$`))
        || span.match(/^([a-z]\w*(?:\.\w+)+)$/);
      if (!m) continue;
      const [, name, said] = m, short = !new RegExp(`^(?:${ROOTS})\\b`).test(name);
      if (short && (!(name.split('.')[0] in TUNE) || /\.(?:js|css|md|webp)$/.test(name))) continue;
      const real = get(short ? 'TUNE.' + name : name), at = `${d}:${i + 1}`;
      if (real === undefined) { bad.push(`${at}  \`${name}\` is not in the game any more`); continue; }
      if (said === undefined) {
        const loose = l.slice(index + span.length + 2).match(/^[\s*(]{0,4}(-?[\d.]*\d[\d.,]*)(?![\d.,]*(?:-\d\d|\s*=))/);
        if (loose && typeof real !== 'object') bad.push(`${at}  a loose value beside \`${name}\`: leave it out, or write \`${name}=${JSON.stringify(real)}\``);
        continue; }
      let v; try { v = vm.runInNewContext(`(${said})`); } catch { bad.push(`${at}  cannot read the value in \`${span}\``); continue; }
      if (JSON.stringify(v) !== JSON.stringify(real)) bad.push(`${at}  says \`${span}\`, the game has ${JSON.stringify(real)}`);
    }
  });
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
if (check && stale.length) { console.log('stale: ' + stale.join(', ')); process.exit(2); }
