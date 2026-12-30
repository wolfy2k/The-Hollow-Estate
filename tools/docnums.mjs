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
  /** What a new campaign pays in the village (docs/DESIGN-ECONOMY.md, so the words are Czech). */
  prices() {
    const ups = w.run('UPGRADES.map(u=>({id:u.id,cost:Array.from({length:upMax(u)},(_,l)=>u.cost(l))}))');
    const sum = { crests: 0, busts: 0 };
    ups.forEach(u => u.cost.forEach(c => { for (const k in sum) sum[k] += c[k] || 0; }));
    const houses = get('VBUILD').map(b => [b.n, b.cost ? b.cost + 'g' : 'zdarma',
      ups.find(u => u.id === b.up)?.cost.map(purse).join(', ') || '–']);
    houses.push(['**Dohromady**', get('VBUILD').reduce((a, b) => a + b.cost, 0) + 'g', purse(sum)]);
    const S = TUNE.shop, prov = Object.entries(get('PROVISIONS')).map(([k, p]) =>
      [p.n, p.price + 'g', p.max, p.max * S.storeMult, S.restock[k] || 0]);
    const care = [['Tavern', 'relief', 'tavern'], ['Abbey', 'relief', 'abbey'],
      ['Sanitarium: Affliction', 'san', 'aff'], ['Sanitarium: špatná vlastnost', 'san', 'quirk']]
      .map(([n, f, k]) => [n, ...[0, 3, 5].map(l => w.run(`${f}Cost('${k}',{level:${l}})`) + 'g')]);
    const sites = w.run(`Object.entries(TUNE.works.sites).map(([k,s])=>[WORKSITES[k].n,s.cost+'g',
      Object.entries(s.plans).map(([p,x])=>WORKSITES[k].plans[p]+': '
      +(x.goods?TUNE.works.goods[1]+' zásob':x.xp?'+'+x.xp+' XP':x.gold+'g')+', +'+x.stress+' stresu').join(' · ')])`);
    return [table(['Dům', 'Stavba', 'Vylepšení, jedno po druhém'], houses),
      table(['Zásoby', 'Cena u campu 0', 'V balíku', 'Ve skladišti', 'Obvyklý balík'], prov),
      table(['Péče (camp 0, bez vylepšení)', 'Level 1', 'Level 4', 'Level 6'], care),
      table(['Pracoviště', 'Stavba', 'Práce za týden, hrdina Level 2'], sites)].join('\n\n');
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
