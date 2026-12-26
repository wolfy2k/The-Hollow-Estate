/* The Hollow Estate · js/audio.js
   The sound engine: mixer (music / effects / ambience, each dry and through the place's reverb, one limiter), and the bakery that
   renders every note and effect once, beside the game, into a buffer. Procedural WebAudio, no audio files. Guide: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== AUDIO ============================== */
/** @type {AudioContext|null} */ let AC=null; let muted=false;
/** The mixer once there is a context: {music,sfx,amb: {dry,wet}, out, conv}. @type {any} */ let MIX=null;
/** Test sessions (?dev=1) are silent: no AudioContext is ever made. Add &sound=1 to hear them. */
const DEV_SILENT=DEV_PARAMS.get('dev')==='1'&&DEV_PARAMS.get('sound')!=='1';
/** How loud each part of the mix is at "Full" in Settings; the player's choice (0..1) multiplies it. */
const BUS_VOL={music:.95,sfx:.9,amb:.4};
/** Seconds of sound made ahead of the ear. Too few, and a busy phone does not keep up: the sound has holes and crackles like an old
 *  record. More, and every blow is heard later. A device that had holes gets the longer one from its next start on (soundGaps). */
const AHEAD_KEY='hollow-sound-holes',SOUND_AHEAD=[.04,.09];
function soundAhead(){ try{ return SOUND_AHEAD[localStorage.getItem(AHEAD_KEY)==='1'?1:0]; }catch(e){ return SOUND_AHEAD[0]; } }
/** The context, made or woken. Call it from a tap or a key: browsers start sound only then. null = no sound now. */
function audio(){ if(DEV_SILENT||muted||document.hidden)return null;
 if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:soundAhead()}); mixBuild();
   AC.addEventListener('statechange',soundGapsNew); }catch(e){ AC=null; } }
 if(AC&&AC.state!=='running'&&AC.resume){ const p=AC.resume(); if(p&&p.catch)p.catch(()=>{}); }
 return AC; }
/** Can something be heard now? */
const audible=()=>!!(AC&&MIX&&!muted&&!document.hidden);

/* ---- The mixer ---- */
function mixBuild(){ const g=v=>{ const n=AC.createGain(); n.gain.value=v; return n; };
 const lim=AC.createDynamicsCompressor(),out=g(1);
 lim.threshold.value=-9; lim.knee.value=6; lim.ratio.value=8; lim.attack.value=.004; lim.release.value=.2;
 const soft=AC.createWaveShaper(),curve=new Float32Array(1025); // what still gets past the limiter is rounded off, not cut
 for(let i=0;i<1025;i++){ const x=i/512-1,a=Math.abs(x); curve[i]=Math.sign(x)*(a<.7?a:.7+.27*Math.tanh((a-.7)/.27)); }
 soft.curve=curve; out.connect(lim).connect(soft).connect(AC.destination);
 MIX={out,lim,last:soft,send:g(1),conv:null,space:'',duck:g(1),duckWet:g(1)};
 for(const k in BUS_VOL){ const b=MIX[k]={dry:g(0),wet:g(0)};
  b.dry.connect(k==='music'?MIX.duck:out); b.wet.connect(k==='music'?MIX.duckWet:MIX.send); }
 MIX.duck.connect(out); MIX.duckWet.connect(MIX.send); mixLevels(); }
/** The player's levels (Settings): 0 off, .5 quiet, 1 full. Ambience goes with the effects. */
function soundLevel(k){ const st=settings(),v=st[k==='music'?'music':'sfx']; return v===undefined?1:clamp(+v||0,0,1); }
function mixLevels(){ if(!MIX)return; const t=AC.currentTime;
 for(const k in BUS_VOL){ const v=BUS_VOL[k]*soundLevel(k);
  MIX[k].dry.gain.setTargetAtTime(v,t,.08); MIX[k].wet.gain.setTargetAtTime(v,t,.08); } }
let _duck={v:1,to:0};
/** The music steps back for a moment, so that a blow of fate is heard: to `v` for `sec` seconds.
 *  A smaller blow meanwhile changes nothing. */
function mixDuck(v=.4,sec=1){ if(!audible())return; const t=AC.currentTime; if(t+sec<_duck.to&&v>=_duck.v)return;
 if(t<_duck.to)v=Math.min(v,_duck.v); _duck={v,to:t+sec};
 for(const n of [MIX.duck.gain,MIX.duckWet.gain]){ n.cancelScheduledValues(t);
  n.setTargetAtTime(v,t,.05); n.setTargetAtTime(1,t+sec,.5); } }
/** Sound off: everything fades within a moment, then the context sleeps and costs nothing. */
function soundSleep(){ if(!AC||!MIX)return; soundGapsNew(); MIX.out.gain.setTargetAtTime(0,AC.currentTime,.03);
 setTimeout(()=>{ if(!audible()&&AC.state==='running')AC.suspend(); },180); }
function soundWake(){ if(!audio()||!MIX)return; soundGapsNew();
 MIX.out.gain.cancelScheduledValues(0); MIX.out.gain.setTargetAtTime(1,AC.currentTime,.06); }
document.addEventListener('visibilitychange',()=>{ if(!AC)return; if(document.hidden)soundSleep(); else soundWake(); });

/** Holes in the sound: while the device does not keep up, the clock of the sound falls behind the real one. lost = seconds in all,
 *  bad = lately (it fades within a minute), low = the smallest difference of the two so far. The clock of the sound moves on by a
 *  whole buffer at a time, so a look may find it behind by that much though nothing is lost: only more than a buffer is a hole
 *  (small ones add up, for low stays where it was). */
const GAPS={lost:0,bad:0,low:/** @type {number|null} */(null),win:/** @type {number[]} */([])};
function soundGaps(){ const w=GAPS.win; w.push(performance.now()/1000-AC.currentTime); if(w.length<5)return;
 const low=Math.min(...w),more=GAPS.low===null?0:low-GAPS.low,own=/** @type {any} */(AC).playbackStats; w.length=0; GAPS.bad*=.95;
 if(more>(AC.baseLatency||soundAhead())+.012){ GAPS.lost+=more; GAPS.bad+=more; GAPS.low=low; }
 else GAPS.low=GAPS.low===null||more<0?low:GAPS.low+.0002; // two clocks never run quite alike
 // where the browser counts holes itself, it must have seen some too
 if(GAPS.bad>.2&&(!own||own.underrunEvents>3))try{ localStorage.setItem(AHEAD_KEY,'1'); }catch(e){} }
/** The clock of the sound stood still (Android freezes a page that is left, so no tick sees it) or the player was away: compare anew. */
function soundGapsNew(){ GAPS.low=null; GAPS.win.length=0; }

/* ---- The bakery: a sound is rendered once and then only played ---- */
/** key -> {key, buf (null until it is ready), loop: [from,to] seconds or null}. @type {Map<string,any>} */
const BAKED=new Map();
/** @type {any[]} */ let bakeLine=[]; /** how many are being made */ let bakeBusy=0;
/** The baked sound `key`; not there yet: `make()` (AudioBuffer or a promise of one) joins the line. pri = who comes first: 0 it is wanted
 *  now, 1 the place (bed, room, the opening of its music), 2 one version of every near effect, 3 the rest of that
 *  music and the other versions, 4 what may be needed later. */
function bake(key,make,pri=4){ let e=BAKED.get(key);
 if(!e){ e={key,make,pri,buf:null,loop:null}; BAKED.set(key,e); bakeLine.push(e); bakeNext(); }
 else if(pri<e.pri)e.pri=pri;
 return e; }
/** A sound that could not be made (a phone may refuse while the game is in the background) may be asked for again, three times. */
function bakeAgain(e){ const n=(_failed.get(e.key)||0)+1; _failed.set(e.key,n); if(n<3&&BAKED.get(e.key)===e)BAKED.delete(e.key); }
const _failed=/** @type {Map<string,number>} */(new Map());
/** Four side by side while something is needed now, else two, for what sounds needs the processor too. A breath before each: the
 *  rendering runs beside the game, but its recipe is written in it, and on a slow phone every step of it waits for the next frame. */
function bakeNext(){ if(!bakeLine.length||!AC||bakeBusy>=(bakeLine.some(e=>e.pri<3)?4:2))return; bakeBusy++;
 setTimeout(async()=>{ let k=0; for(let i=1;i<bakeLine.length;i++)if(bakeLine[i].pri<bakeLine[k].pri)k=i;
  const e=bakeLine.splice(k,1)[0]; // real time: the bakery works beside the game
  try{ const r=e&&await Promise.race([e.make(e),new Promise(ok=>setTimeout(ok,15000,null))]); // one that hangs holds up nobody
   if(r)e.buf=r; if(r&&e.on){ const f=e.on; e.on=null; f(); } }
  catch(err){ console.warn('Hollow Estate: sound '+(e&&e.key),err); }
  if(e&&!e.buf)bakeAgain(e);
  bakeBusy--; bakeNext(); },4); }
/** Render `sec` seconds away from the ears: `draw(bench)` lays out the sources. */
function offline(sec,ch,rate,draw){ const W=/** @type {any} */(window),Off=W.OfflineAudioContext||W.webkitOfflineAudioContext;
 const make=r=>new Off(ch,Math.ceil(sec*r),r); let c; try{ c=make(rate); }catch(e){ c=make(AC.sampleRate); }
 draw(bench(c)); return new Promise(ok=>{ c.oncomplete=e=>ok(e.renderedBuffer);
  const p=c.startRendering(); if(p&&p.catch)p.catch(()=>ok(null)); }); }
/** Bring a buffer to a common loudness: its loudest 50 ms get the level `rms`, no sample goes above .95. */
function levelled(buf,rms=.2){ if(!buf)return buf; const w=Math.floor(buf.sampleRate*.05); let top=0,peak=0;
 for(let c=0;c<buf.numberOfChannels;c++){ const d=buf.getChannelData(c); let s=0;
  for(let i=0;i<d.length;i++){ const a=d[i]; s+=a*a; if(a>peak)peak=a; else if(-a>peak)peak=-a; if(i%w===w-1){ if(s>top)top=s; s=0; } } }
 const k=Math.min(rms/Math.sqrt(top/w||1),.95/(peak||1));
 for(let c=0;c<buf.numberOfChannels;c++){ const d=buf.getChannelData(c); for(let i=0;i<d.length;i++)d[i]*=k; }
 return buf; }
/** Make [from,to] (seconds) of a buffer repeat without a seam: its end fades into what comes before `from`. */
function loopSeam(buf,from,to,fade=.4){ const r=buf.sampleRate,b=Math.floor(to*r),n=Math.floor(Math.min(fade,from)*r),a=Math.floor(from*r);
 for(let c=0;c<buf.numberOfChannels;c++){ const d=buf.getChannelData(c);
  for(let i=0;i<n;i++){ const u=i/n; d[b-n+i]=d[b-n+i]*Math.sqrt(1-u)+d[a-n+i]*Math.sqrt(u); } }
 return buf; }
/** Five seconds of white noise, shared by all recipes. @type {AudioBuffer|null} */ let _noise=null;
function noiseBuf(){ if(!_noise){ _noise=AC.createBuffer(1,220500,44100); const d=_noise.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=fxRandom()*2-1; }
 return _noise; }

/** The tools of a recipe on the context `c`: every call lays out one source with its envelope. Times and lengths in seconds.
 *  o: v loudness, a attack, to = pitch at the end, bend = how long the pitch takes, type, vib [Hz, cents], out = where it goes. */
function bench(c){
 const env=(t,d,o)=>{ const g=c.createGain(),a=o.a||.003,v=o.v===undefined?.3:o.v; 
  g.gain.value=0; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+a);
  if(o.hold)g.gain.setValueAtTime(v,t+Math.min(a+o.hold,Math.max(a,d-.006)));
  g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a+.01,d)); g.connect(o.out||c.destination); return g; };
 const glide=(p,t,d,f,o)=>{ p.setValueAtTime(f,t); if(o.to)p.exponentialRampToValueAtTime(o.to,t+(o.bend||d)); };
 const B={c,env,
  /** A place left or right (stereo renderings only). */
  side(x){ if(!c.createStereoPanner)return B.gain(1); const n=c.createStereoPanner(); n.pan.value=x; n.connect(c.destination); return n; },
  /** Let a value drift between lo and hi, a new one every `every` seconds: gusts, flickering. */
  drift(p,d,lo,hi,every){ p.setValueAtTime(FR(lo,hi),0);
   for(let t=every*FR(.6,1);t<d;t+=every*FR(.6,1.4))p.linearRampToValueAtTime(FR(lo,hi),t); },
  filt(type,f,q=1,out=null){ const n=c.createBiquadFilter();
   n.type=type; n.frequency.value=f; n.Q.value=q; n.connect(out||c.destination); return n; },
  gain(v,out=null){ const n=c.createGain(); n.gain.value=v; n.connect(out||c.destination); return n; },
  ton(t,f,d,o={}){ const s=c.createOscillator(); s.type=o.type||'sine'; glide(s.frequency,t,d,f,o); if(o.det)s.detune.value=o.det;
   if(o.vib){ const l=c.createOscillator(),g=c.createGain(); l.frequency.value=o.vib[0]; g.gain.value=o.vib[1];
    l.connect(g).connect(s.detune); l.start(t); l.stop(t+d); }
   s.connect(env(t,d,o)); s.start(t); s.stop(t+d+.02); return s; },
  /** Filtered noise; f to `to` sweeps the filter. */
  hiss(t,d,f,o={}){ const s=c.createBufferSource(),n=c.createBiquadFilter(); s.buffer=noiseBuf(); s.loop=true;
   n.type=o.type||'bandpass'; n.Q.value=o.q===undefined?1:o.q; glide(n.frequency,t,d,f,o);
   s.connect(n).connect(env(t,d,o)); s.start(t,fxRandom()*4.9); s.stop(t+d+.02); return s; },
  /** A note the measured players made (a buffer): o.rate, to = rate at the end, lp = a filter over it, and an envelope. */
  play(buf,t,d,o={}){ if(!buf)return null; const s=c.createBufferSource(); s.buffer=buf; glide(s.playbackRate,t,d,o.rate||1,o);
   const e=env(t,d,o); s.connect(o.lp?B.filt('lowpass',o.lp,.6,e):e); s.start(t,o.from||0); s.stop(t+d+.02); return s; },
  /** A struck body: partials [ratio, loudness, share of the ring]. */
  ring(t,f,d,v,parts,o={}){ for(const [r,l,k] of parts)if(f*r<c.sampleRate*.45)B.ton(t,f*r*(1+FR(-.002,.002)),d*k,{v:v*l,a:.002,...o}); }};
 return B; }

/* ---- Playing ---- */
/** Play a baked sound now (or at `t`) on a bus. o: v, rate, pan -1..1, wet 0..1, t. */
function playBuf(e,bus,o={}){ if(!e||!e.buf||!audible())return null;
 const B=MIX[bus],t=o.t||AC.currentTime,s=AC.createBufferSource(),g=AC.createGain();
 s.buffer=e.buf; s.playbackRate.value=o.rate||1; g.gain.value=o.v===undefined?1:o.v; s.connect(g); let end=/** @type {AudioNode} */(g);
 if(o.pan&&AC.createStereoPanner){ const p=AC.createStereoPanner(); p.pan.value=clamp(o.pan,-1,1); g.connect(p); end=p; }
 end.connect(B.dry); if(o.wet){ const w=AC.createGain(); w.gain.value=o.wet; end.connect(w).connect(B.wet); }
 s.start(t); return s; }

/* ---- The room around it ---- */
/** The reverbs: sec long; rt = seconds until the lows, the middle and the highs are gone; walls = the first echoes [seconds, loudness];
 *  v = level. Built by plRoom (js/audio-players.js). */
const SPACES=/** @type {Record<string,any>} */({
 open:{sec:2.2,rt:[1.5,1.5,.8],v:.95,walls:[[.028,.5],[.19,.5],[.37,.34],[.61,.2]]},                // snow swallows it, the ridge answers
 vale:{sec:3.2,rt:[2.2,2.5,1.2],v:1.15,walls:[[.031,.6],[.047,.5],[.16,.4],[.34,.25]]},             // a valley with houses, snow all around
 hall:{sec:3.4,rt:[2.4,2.7,1.3],v:1.25,walls:[[.013,.8],[.021,.7],[.029,.6],[.037,.55],[.052,.45],[.071,.35]]},   // the manor
 cave:{sec:4.4,rt:[3.2,3.7,1.3],v:1.35,walls:[[.024,.7],[.05,.7],[.083,.6],[.13,.55],[.27,.4],[.45,.28]]}});
/** Stand in another room: its reverb is rendered once, then takes over from the last one. */
function soundSpace(name){ if(!MIX||MIX.space===name)return;
 const S=SPACES[name],e=bake('space|'+name,()=>playerAsk({...S,rate:AC.sampleRate,seed:7}),1);
 if(!e.buf)return; // asked again by the next look around (soundTick)
 const t=AC.currentTime,c=AC.createConvolver(),g=AC.createGain(),old=MIX.conv; c.buffer=e.buf; MIX.space=name;
 g.gain.value=0; g.gain.setTargetAtTime(S.v,t,.3); MIX.send.connect(c); c.connect(g).connect(MIX.out); MIX.conv={c,g};
 if(old){ old.g.gain.setTargetAtTime(0,t,.4); setTimeout(()=>{ MIX.send.disconnect(old.c); old.g.disconnect(); },2600); } }
