/* `npm run sim -- replays`: random fights are recorded (js/record.js) and played again (js/replay.js), with every class, foe and boss.
   Played again they must run exactly as written: no answer missing (lost), no round set right (drift), the record read to its end, and the
   campaign untouched. With --set the replay runs under other rules than the fight did: then only the end has to be the written one.
   --out=file.json keeps the longest record of every place, to be played in a browser. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeWorld, ROOT, setPath } from './engine.mjs';
import { playFight } from './fight.mjs';
import { setupParty, parseParty } from './party.mjs';
import { startFight } from './fights.mjs';
import vm from 'node:vm';

const STUBS = `
 var STORE=new Map(), recStoreOn=()=>true, recKey=(w,n)=>[w,n].join(), recHave=()=>Promise.resolve([]), recClear=()=>{},
  recPut=(k,o)=>{ STORE.set(k,JSON.stringify(o)); return Promise.resolve(); }, recGet=k=>Promise.resolve(STORE.has(k)?JSON.parse(STORE.get(k)):null);
 var toVirtual=()=>({}), pickUnit=()=>null, aheadBehind=(a,b,c,d)=>{}, AHEAD={q:[]}, archiveDialog=()=>{}, uiHead=()=>'', uiFoot=()=>'',
  pouchBtn=()=>'', unitInfo=()=>{}, render=()=>{};
 var MSG={}, msgSync=()=>{}, miniMount=()=>true, miniPage=()=>true, replayMini=()=>!!RP&&RP.mini, // js/replay-mini.js without its window
  replayDrop=()=>{ G=RP.G; RP=null; EXP=null; resolveQueue.length=0; resetSceneAfterRun(); UI.screen='hub'; };`;

/** One world with the recorder and the replay in it. */
function world(seed) { const w = makeWorld({ seed });
  vm.runInContext(STUBS, w.ctx);
  vm.runInContext(readFileSync(join(ROOT, 'js', 'replay.js'), 'utf8'), w.ctx, { filename: 'js/replay.js' });
  return w; }

export async function runReplays(args) {
  const w = world(args.seed), c = w.ctx, n = args.n, classes = Object.keys(c.CLASSES), bad = [], seen = { foes: new Set(), how: {}, lost: 0, drift: 0, kinds: {} };
  let bytes = 0, max = 0;
  const kept = {}, missions = c.MISSIONS.filter(m => m.id !== 'exterior').map(m => m.id);
  for (let i = 0; i < n; i++) {
    w.reseed(args.seed * 7919 + i); const r = w.rand, lv = 1 + Math.floor(r() * 5), g = Math.min(5, lv);
    const party = Array.from({ length: 4 }, (_, k) => classes[(i * 5 + k * 3 + Math.floor(r() * 3)) % classes.length]);
    const ids = setupParty(w, parseParty(`L${lv}g${g}s${g}`), party, Math.floor(r() * 90));
    ids.forEach(id => { const h = c.heroById(id); h.pick = 3 + Math.floor(r() * 3); h.hp = Math.max(1, Math.round(h.hp * (.4 + r() * .6))); });
    const src = r() < .5 ? { camp: 1 + Math.floor(r() * 24), threat: 1 + Math.floor(r() * 3), key: 'r' } : { mission: missions[Math.floor(r() * missions.length)], best: 5 + Math.floor(r() * 25), key: 'm' };
    c.UI.screen = 'expedition'; w.run('STORE.clear();');
    startFight(w, ids, src, Math.floor(r() * 100)); w.can = new Set(['tactics', 'items']); w.sloppy = .3; w.srand = w.rand;
    Object.assign(c.EXP.prov, { bandage: 3, antivenom: 3, oil: 3 });
    const res = await playFight(w, 'smart', { flee: r() < .3 }); if (res.stalemate) continue;
    const key = w.run('[...STORE.keys()][0]'); const rec = key && JSON.parse(w.run('STORE.get([...STORE.keys()][0])'));
    if (!rec || !rec.end) { bad.push(`${i}: no record`); continue; }
    const size = JSON.stringify(rec).length; bytes += size; max = Math.max(max, size);
    rec.start.foes.forEach(k => seen.foes.add(k)); seen.how[rec.end.how] = (seen.how[rec.end.how] || 0) + 1;
    rec.acts.forEach(a => a.f.forEach(f => { seen.kinds[f[0]] = (seen.kinds[f[0]] || 0) + 1; }));
    const place = src.mission || 'camp ' + src.camp; if (args.out && !(kept[place] && kept[place].acts.length > rec.acts.length)) kept[place] = rec;
    // the replay, in the village
    c.EXP = null; c.UI.screen = 'hub'; const was = JSON.stringify(c.G); w.reseed(12345 + i); const set = Object.entries(args.set || {}), old = [];
    for (const [k, v] of set) { old.push([k, k.split('.').reduce((o, x) => o[x], w.run('TUNE'))]); setPath(w.run('TUNE'), k, v); }
    w.run('var WORDS="";modal=h=>{WORDS=h||"";};');
    c.__w = rec.w; c.__n = rec.n; w.run('replayOpen(__w,__n)');
    for (let k = 0; k < 400 && !w.run('RP&&RP.over'); k++) await w.settle();
    const end = w.run(`RP?{over:RP.over,lost:RP.lost,drift:RP.drift,left:RP.rec.acts.length-RP.i,round:EXP.combat.round,
      live:EXP.combat.heroes.filter(u=>!u.dead).map(u=>u.hero.name+':'+Math.round(u.hp)).join()}:null`);
    if (!end) { bad.push(`${i}: did not open (${src.mission || 'camp ' + src.camp})`); continue; }
    const fell = rec.start.heroes.map(h => h.name).filter(x => !end.live.includes(x + ':')).join();
    seen.lost += end.lost; seen.drift += end.drift;
    if (!end.over || end.left) bad.push(`${i}: stopped, ${end.left} left (${src.mission || 'camp ' + src.camp}) round ${end.round}/${rec.end.r}`);
    else if (end.round !== rec.end.r || !set.length && fell !== rec.end.fell.join()) bad.push(`${i}: round ${end.round}/${rec.end.r}, fell ${fell} / ${rec.end.fell.join()}`);
    else if (!set.length && (end.lost || end.drift)) bad.push(`${i}: lost ${end.lost}, drift ${end.drift} (${src.mission || 'camp ' + src.camp})`);
    w.run('replayClose()'); await w.settle();
    if (JSON.stringify(c.G) !== was) bad.push(`${i}: the campaign has changed`);
    for (const [k, v] of old) setPath(w.run('TUNE'), k, v);
  }
  if (args.out) writeFileSync(args.out, JSON.stringify(kept));
  const all = Object.keys(c.ENEMIES).filter(k => !seen.foes.has(k));
  return { bad, text: [`replays · ${n} fights · seed ${args.seed} · ${Object.entries(seen.how).map(([k, v]) => k + ' ' + v).join(', ')} · ${(bytes / n / 1024).toFixed(1)} kB a fight, most ${(max / 1024).toFixed(1)}`,
    `answers: ${Object.entries(seen.kinds).map(([k, v]) => k + ' ' + v).join(', ')}`, `foes never met: ${all.join() || 'none'}`, `lost ${seen.lost}, drift ${seen.drift}`,
    bad.length ? `BAD ${bad.length}\n ` + bad.slice(0, 25).join('\n ') : 'all played as written'].join('\n') };
}
