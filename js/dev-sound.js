/* The Hollow Estate · js/dev-sound.js
   The sound part of the developer menu's report (js/dev-stats.js, on while "Stats on screen" is on): holes in the sound, ticks in
   what the game itself makes, and effects that came late. Nothing is recorded, nothing is sent: it is text, copied with "Copy
   report". How to read it: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** tap: the ear at the very end of the mixer, bed, sfx, mus: one at the beds, the effects and the music alone;
 *  fire, own: ticks that were the beds' and the effects'; asked: effect -> when it was asked for; past: the last effects [name, time];
 *  holes, ticks: [time, seconds or count, where]; tone: was the test tone played. */
const DSND={timer:0,tap:/** @type {any} */(null),bed:/** @type {any} */(null),sfx:/** @type {any} */(null),mus:/** @type {any} */(null),
 fire:0,own:0,of:/** @type {any} */(null),t0:0,lost:0,peak:0,press:0,n:0,late:0,worst:0,none:0,
 asked:/** @type {Record<string,number>} */({}),past:/** @type {[string,number][]} */([]),back:/** @type {Record<string,any>} */({}),
 holes:/** @type {any[]} */([]),ticks:/** @type {any[]} */([]),tone:0};
const dsndNow=()=>(performance.now()-DSND.t0)/1000;
/** The browser's own count of holes, where it keeps one: [how many, seconds]. */
function dsndCount(){ const s=AC&&/** @type {any} */(AC).playbackStats; return s?[s.underrunEvents||0,s.underrunDuration||0]:null; }
/** What sounds just now, in one line. */
function dsndScene(){ const M=MUS.now; return `${dstatPlace()} · music ${M?M.name:'-'}${MUS.mood.size?' ('+[...MUS.mood].join(' ')+')':''}`
 +` · beds ${Object.keys(_beds).join(' ')||'-'} · room ${MIX?MIX.space||'-':'-'} · making ${bakeBusy}, waiting ${bakeLine.length}`; }
/** Clicks in the signal itself: a jump that stands far above its neighbourhood (each stretch of 2 ms against the 80 around it).
 *  Where they are, in stretches. keen: also the faint ones, to know whose a tick was. */
function dsndTicks(x,keen=false){ const n=96,k=Math.floor((x.length-2)/n),e=new Float32Array(k),ticks=/** @type {number[]} */([]);
 for(let i=0;i<k;i++){ let m=0; for(let j=i*n;j<i*n+n;j++)m=Math.max(m,Math.abs(x[j]-2*x[j+1]+x[j+2])); e[i]=m; }
 for(let i=0;i<k;i++){ if(e[i]<(keen?.001:.004))continue; const near=[...e.slice(Math.max(0,i-20),i+21)].sort((a,b)=>a-b);
  if(e[i]>(keen?6:12)*near[near.length>>1]){ ticks.push(i); i+=12; } }
 return ticks; }
/** Twice a second. */
function dsndLook(){ const D=DSND; if(!AC||!MIX||AC.state!=='running')return;
 if(D.of!==MIX){ D.of=MIX; const ear=from=>{ const a=AC.createAnalyser(); a.fftSize=32768; from.connect(a); return a; };
  D.tap=ear(MIX.last); D.bed=ear(MIX.amb.dry); D.sfx=ear(MIX.sfx.dry); D.mus=ear(MIX.music.dry); D.lost=GAPS.lost; return; }
 const hear=ear=>{ const buf=new Float32Array(32768); ear.getFloatTimeDomainData(buf);
  return buf.subarray(32768-Math.floor(AC.sampleRate/2)); },x=hear(D.tap);
 for(const v of x)D.peak=Math.max(D.peak,Math.abs(v)); D.press=Math.min(D.press,MIX.lim.reduction);
 const all=dsndTicks(x),not=(l,ear)=>{ const m=l.length?dsndTicks(hear(ear),true):[]; return l.filter(i=>!m.some(j=>Math.abs(i-j)<=6)); };
 const a=not(all,D.bed),b=not(a,D.sfx),c=b.length; // a camp fire crackles, a coin rings: no fault (6 stretches: the limiter)
 D.fire+=all.length-a.length; D.own+=a.length-c;
 if(c)D.ticks.push([dsndNow(),c,(not(b,D.mus).length?'':'in the music: ')+D.past.slice(-3).map(p=>p[0]).join(' ')+' | '+dsndScene()]);
 if(GAPS.lost>D.lost+.004)D.holes.push([dsndNow(),GAPS.lost-D.lost,dsndScene()]); D.lost=GAPS.lost;
 for(const L of [D.ticks,D.holes])if(L.length>40)L.shift();
 for(const k in D.asked)if(performance.now()-D.asked[k]>1000){ D.none++; delete D.asked[k]; } }
/** Know every effect: when it was asked for and when it began. */
function dsndWrap(on){ const D=DSND,w=/** @type {any} */(window);
 if(!on){ for(const n in D.back)w[n]=D.back[n]; D.back={}; return; }
 const ask=D.back.sfxPlay=w.sfxPlay,play=D.back.playBuf=w.playBuf;
 w.sfxPlay=(name,o)=>{ D.n++; D.asked[name]=performance.now(); D.past.push([name,dsndNow()]); if(D.past.length>30)D.past.shift();
  const was=_sndAt[name]; ask(name,o); if(muted||!AC||_sndAt[name]===was||SND_FAR.has(name))delete D.asked[name]; };
 w.playBuf=(e,bus,o)=>{ const t=e&&D.asked[e.name]; if(bus==='sfx'&&t){ const ms=performance.now()-t; delete D.asked[e.name];
  if(ms>30){ D.late++; D.worst=Math.max(D.worst,ms); } } return play(e,bus,o); }; }
function dsndReset(){ Object.assign(DSND,{t0:performance.now(),lost:GAPS.lost,peak:0,press:0,n:0,late:0,worst:0,none:0,fire:0,own:0,
 asked:{},past:[],holes:[],ticks:[],tone:0}); }
function dsndOn(on){ const D=DSND; clearInterval(D.timer); D.timer=0; if(on===!!D.back.sfxPlay)return; dsndWrap(on);
 if(D.tap){ try{ MIX.last.disconnect(D.tap); MIX.amb.dry.disconnect(D.bed); MIX.sfx.dry.disconnect(D.sfx);
  MIX.music.dry.disconnect(D.mus); }catch(e){} } D.tap=D.bed=D.sfx=D.mus=D.of=null; if(!on)return; dsndReset();
 D.timer=window.setInterval(dsndLook,500); }
/** A plain tone through the same way out: if even this crackles, the device does not keep up, whatever the game plays. */
function dsndTone(){ if(!audio()||!MIX)return; DSND.tone++;
 const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(); o.frequency.value=330;
 g.gain.value=0; g.gain.setTargetAtTime(.16,t,.1); g.gain.setTargetAtTime(0,t+6,.1); o.connect(g).connect(MIX.out); o.start(t); o.stop(t+7);
 toast('DEV · six seconds of a plain tone'); }
/** The lines of the report. */
function dsndReport(){ const D=DSND,A=/** @type {any} */(AC),ms=v=>v===undefined?'?':(v*1000).toFixed(0)+' ms',c=dsndCount();
 if(!A)return ['','SOUND: none yet (no tap so far, or it is off)'];
 const out=['',`SOUND: ${muted?'off':A.state} · ${A.sampleRate} Hz · made ahead ${ms(A.baseLatency)} · on the way to the ear ${
  ms(A.outputLatency)} · music ${soundLevel('music')}, effects ${soundLevel('sfx')} · longer buffer ${
  soundAhead()===SOUND_AHEAD[1]?'yes':'no'}`,
  `holes: ${(D.holes.reduce((s,h)=>s+h[1],0)*1000).toFixed(0)} ms since measuring, ${(GAPS.lost*1000).toFixed(0)} ms since the start${
   c?` (the browser counts ${c[0]}, ${ms(c[1])})`:''} · ticks to look into: ${D.ticks.reduce((s,h)=>s+h[1],0)} (besides ${
   D.fire} of the fire and the wind and ${D.own} of single effects, as they should be)`,
  `loudest ${D.peak.toFixed(2)} · limiter pressed ${D.press.toFixed(1)} dB · worker ${_plWorker?'yes':'no'} · failed ${_failed.size}`
   +` · test tone ${D.tone}x`,
  `effects: ${D.n} asked for, ${D.late} came late (worst ${D.worst.toFixed(0)} ms), ${D.none} never came`];
 const list=(n,L,f)=>{ if(L.length)out.push(n+' (at | how much | where)',
  ...L.slice(-14).map(h=>`${h[0].toFixed(0)} s | ${f(h[1])} | ${h[2]}`)); };
 list('HOLES',D.holes,ms); list('TICKS',D.ticks,v=>v+'x');
 return out; }
Object.assign(DEV_ACTS,{sndTone:dsndTone});
