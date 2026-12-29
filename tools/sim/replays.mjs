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

/** The game closed in a fight and opened again: what the turn's own save holds is all that is left (snapshotCombat, continueGame). */
const RELOAD = `var SAVED=''; snapshotCombat=(q,x)=>{ const C=EXP.combat; EXP.combatState={...combatState(C,q,x),rec:recMark()};
  EXP.party=C.heroes.filter(u=>!u.dead).map(u=>u.hero.id); SAVED=JSON.stringify({g:G,e:serializeExp()}); };
 var reloadNow=()=>{ const o=JSON.parse(SAVED); REC=null; resolveQueue.length=0; G=o.g; EXP=deserializeExp(o.e); return resumeCombat(); };`;
/** What a round set right in a replay did not agree on: the paths of the values, for the report. */
const WHY = `var LOST=[],DIFF={},_same=(a,b,p)=>{ if(a&&b&&typeof a==='object'&&typeof b==='object'){ for(const k of new Set([...Object.keys(a),...Object.keys(b)]))
  if(!['order','queue','round'].includes(k))_same(a[k],b[k],p+'.'+(+k>=0?'#':k)); } else if(a!==b)DIFF[p]=(DIFF[p]||0)+1; };
 var _sync=replaySync; replaySync=C=>{ if(!recSame(recState(C,[]),RP.act.st))_same(recState(C,[]),RP.act.st,''); _sync(C); };
 var _read=fateRead; fateRead=(k,u,fn)=>{ const n=RP.lost,v=_read(k,u,fn); if(RP.lost>n)LOST.push(k+' of '+(u&&(u.key||u.hero.cls))+' r'+EXP.combat.round+' in '+JSON.stringify(RP.act)); return v; };`;

/** One world with the recorder and the replay in it. */
function world(seed) { const w = makeWorld({ seed });
  vm.runInContext(STUBS, w.ctx);
  vm.runInContext(readFileSync(join(ROOT, 'js', 'replay.js'), 'utf8'), w.ctx, { filename: 'js/replay.js' }); vm.runInContext(RELOAD + WHY, w.ctx);
  return w; }

/** Every preview of a skill (js/skill-show.js), for a fresh hero and for a strong one: it runs to its end by the rules of the fight, the skill
    does something, nobody dies who should not, and the campaign is untouched. text = what is seen, one line a skill (--shows). */
export async function runShows(seed) {
  const w = world(seed), c = w.ctx, bad = [], lines = [];
  vm.runInContext(readFileSync(join(ROOT, 'js', 'skill-show.js'), 'utf8'), w.ctx, { filename: 'js/skill-show.js' });
  w.run('var SAID=[]; floater=(x,y,t)=>{ SAID.push(t); scene().floaters=[{}]; };');
  for (const g of [0, 5]) for (const cls of Object.keys(c.CLASSES)) for (let i = 0; i < 6; i++) {
    const [id] = setupParty(w, parseParty(`L${g || 1}g${g}s${g}`), [cls], 20); c.EXP = null; c.UI.screen = 'hub'; c.__id = id; c.__i = i;
    const was = JSON.stringify(c.G), sk = c.CLASSES[cls].skills[i], at = `${cls} · ${sk.n} (gear ${g})`;
    w.run('SAID=[]; __o=skillShowRec(heroById(__id),__i); RP={rec:__o,w:0,mini:true,show:{id:__id,i:__i},i:0,f:[],lost:0,speed:1,G}; replayFrom(0)');
    for (let k = 0; k < 200 && !w.run('RP.over'); k++) await w.settle();
    const e = w.run('({over:RP.over,left:RP.rec.acts.length-RP.i,lost:RP.lost,said:SAID.join(" | "),fell:4-EXP.combat.heroes.length,slain:4-EXP.combat.enemies.length})');
    if (!e.over || e.left || e.lost) bad.push(`${at}: over ${e.over}, ${e.left} turns left, lost ${e.lost}`); if (!e.said) bad.push(`${at}: nothing is seen`);
    if (e.fell || e.slain > (sk.fx && sk.fx.killCalm ? 1 : 0)) bad.push(`${at}: ${e.fell} heroes and ${e.slain} foes die`);
    w.run('replayDrop()'); await w.settle(); if (JSON.stringify(c.G) !== was) bad.push(`${at}: the campaign has changed`);
    lines.push(`${at}: ${e.said}`);
  }
  return { bad, text: lines.join('\n') };
}

export async function runReplays(args) {
  const w = world(args.seed), c = w.ctx, n = args.n, classes = Object.keys(c.CLASSES), bad = [], seen = { foes: new Set(), how: {}, lost: 0, drift: 0, kinds: {}, reloads: 0 };
  let bytes = 0, max = 0;
  const kept = {}, missions = c.MISSIONS.filter(m => m.id !== 'exterior').map(m => m.id);
  for (let i = 0; i < n; i++) {
    w.reseed(args.seed * 7919 + i); const r = w.rand, lv = 1 + Math.floor(r() * 5), g = Math.min(5, lv);
    const party = Array.from({ length: 4 }, (_, k) => classes[(i * 5 + k * 3 + Math.floor(r() * 3)) % classes.length]);
    const ids = setupParty(w, parseParty(`L${lv}g${g}s${g}`), party, Math.floor(r() * 90));
    ids.forEach(id => { const h = c.heroById(id); h.pick = 3 + Math.floor(r() * 3); h.third = [c.CLASSES[h.cls].swap, 3, 4, 5][Math.floor(r() * 4)]; h.hp = Math.max(1, Math.round(h.hp * (.4 + r() * .6))); });
    const src = r() < .5 ? { camp: 1 + Math.floor(r() * 24), threat: 1 + Math.floor(r() * 3), key: 'r' } : { mission: missions[Math.floor(r() * missions.length)], best: 5 + Math.floor(r() * 25), key: 'm' };
    c.UI.screen = 'expedition'; w.run('STORE.clear();');
    startFight(w, ids, src, Math.floor(r() * 100)); w.can = new Set(['tactics', 'items']); w.sloppy = .3; w.srand = w.rand;
    Object.assign(c.EXP.prov, { bandage: 3, antivenom: 3, oil: 3 });
    const res = await playFight(w, 'smart', { flee: r() < .3, reload: () => !!args.reload && w.srand() < args.reload && ++seen.reloads && w.run('reloadNow()') }); if (res.stalemate) continue;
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
    // back to some round and on from there to the end: the same again
    c.__r = 1 + Math.floor(r() * rec.end.r); w.run('replayFrom(__r)'); for (let k = 0; k < 400 && !w.run('RP.over'); k++) await w.settle();
    const again = w.run('({over:RP.over,lost:RP.lost,drift:RP.drift,round:EXP.combat.round})');
    if (!again.over || again.round !== rec.end.r || !set.length && (again.lost > end.lost || again.drift > end.drift)) bad.push(`${i}: from round ${c.__r}: ${JSON.stringify(again)}`);
    w.run('replayClose()'); await w.settle();
    if (JSON.stringify(c.G) !== was) bad.push(`${i}: the campaign has changed`);
    for (const [k, v] of old) setPath(w.run('TUNE'), k, v);
  }
  if (args.out) writeFileSync(args.out, JSON.stringify(kept));
  const all = Object.keys(c.ENEMIES).filter(k => !seen.foes.has(k));
  return { bad, text: [`replays · ${n} fights · seed ${args.seed} · ${Object.entries(seen.how).map(([k, v]) => k + ' ' + v).join(', ')} · ${(bytes / n / 1024).toFixed(1)} kB a fight, most ${(max / 1024).toFixed(1)}`,
    `answers: ${Object.entries(seen.kinds).map(([k, v]) => k + ' ' + v).join(', ')}`, `foes never met: ${all.join() || 'none'}`, `lost ${seen.lost}, drift ${seen.drift}${args.reload ? `, closed in a fight ${seen.reloads}×` : ''}`,
    ...(seen.lost ? ['missing: ' + w.run('LOST').slice(0, 6).join('\n         ')] : []), ...(seen.drift ? ['set right: ' + JSON.stringify(w.run('DIFF'))] : []),
    bad.length ? `BAD ${bad.length}\n ` + bad.slice(0, 25).join('\n ') : 'all played as written'].join('\n') };
}
