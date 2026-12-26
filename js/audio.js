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
/** The context, made or woken. Call it from a tap or a key: browsers start sound only then. null = no sound now. */
function audio(){ if(DEV_SILENT||muted||document.hidden)return null;
 if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}); mixBuild(); }catch(e){ AC=null; } }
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
 MIX={out,send:g(1),conv:null,space:'',duck:g(1),duckWet:g(1)};
 for(const k in BUS_VOL){ const b=MIX[k]={dry:g(0),wet:g(0)};
  b.dry.connect(k==='music'?MIX.duck:out); b.wet.connect(k==='music'?MIX.duckWet:MIX.send); }
 MIX.duck.connect(out); MIX.duckWet.connect(MIX.send); mixLevels(); }
/** The player's levels (Settings): 0 off, .5 quiet, 1 full. Ambience goes with the effects. */
function soundLevel(k){ const st=settings(),v=st[k==='music'?'music':'sfx']; return v===undefined?1:clamp(+v||0,0,1); }
function mixLevels(){ if(!MIX)return; const t=AC.currentTime;
 for(const k in BUS_VOL){ const v=BUS_VOL[k]*soundLevel(k);
  MIX[k].dry.gain.setTargetAtTime(v,t,.08); MIX[k].wet.gain.setTargetAtTime(v,t,.08); } }
/** The music steps back for a moment, so that a blow of fate is heard: to `v` for `sec` seconds. */
function mixDuck(v=.4,sec=1){ if(!audible())return; const t=AC.currentTime;
 for(const n of [MIX.duck.gain,MIX.duckWet.gain]){ n.cancelScheduledValues(t);
  n.setTargetAtTime(v,t,.05); n.setTargetAtTime(1,t+sec,.5); } }
/** Sound off: everything fades within a moment, then the context sleeps and costs nothing. */
function soundSleep(){ if(!AC||!MIX)return; MIX.out.gain.setTargetAtTime(0,AC.currentTime,.03);
 setTimeout(()=>{ if(!audible()&&AC.state==='running')AC.suspend(); },180); }
function soundWake(){ if(!audio()||!MIX)return; MIX.out.gain.cancelScheduledValues(0); MIX.out.gain.setTargetAtTime(1,AC.currentTime,.06); }
document.addEventListener('visibilitychange',()=>{ if(!AC)return; if(document.hidden)soundSleep(); else soundWake(); });

/* ---- The bakery: a sound is rendered once and then only played ---- */
/** key -> {key, buf (null until it is ready), loop: [from,to] seconds or null}. @type {Map<string,any>} */
const BAKED=new Map();
/** @type {any[]} */ let bakeLine=[]; let bakeBusy=false;
/** The baked sound `key`; not there yet: `make()` (AudioBuffer or a promise of one) joins the line, at its head when `soon`. */
function bake(key,make,soon=false){ let e=BAKED.get(key);
 if(!e){ e={key,make,buf:null,loop:null}; BAKED.set(key,e); if(soon)bakeLine.unshift(e); else bakeLine.push(e); bakeNext(); }
 else if(soon&&!e.buf){ const i=bakeLine.indexOf(e); if(i>0){ bakeLine.splice(i,1); bakeLine.unshift(e); } }
 return e; }
/** One at a time, with a breath between two: the rendering runs beside the game, but its recipe is written in it. */
function bakeNext(){ if(bakeBusy||!bakeLine.length||!AC)return; bakeBusy=true;
 setTimeout(async()=>{ const e=bakeLine.shift(); // real time: the bakery works beside the game
  try{ const r=e&&await e.make(e); if(r)e.buf=r; if(r&&e.on){ const f=e.on; e.on=null; f(); } }
  catch(err){ console.warn('Hollow Estate: sound '+(e&&e.key),err); }
  bakeBusy=false; bakeNext(); },4); }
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
/** Two seconds of white noise, shared by all recipes. @type {AudioBuffer|null} */ let _noise=null;
function noiseBuf(){ if(!_noise){ _noise=AC.createBuffer(1,88200,44100); const d=_noise.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=fxRandom()*2-1; }
 return _noise; }

/** The tools of a recipe on the context `c`: every call lays out one source with its envelope. Times and lengths in seconds.
 *  o: v loudness, a attack, to = pitch at the end, bend = how long the pitch takes, type, vib [Hz, cents], out = where it goes. */
function bench(c){
 const env=(t,d,o)=>{ const g=c.createGain(),a=o.a||.003,v=o.v===undefined?.3:o.v; 
  g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+a);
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
   s.connect(n).connect(env(t,d,o)); s.start(t,fxRandom()*1.9); s.stop(t+d+.02); return s; },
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
/** The reverbs: length, how dark they are (Hz at the start and the end of the tail), level, first echoes [seconds, loudness]. */
const SPACES={
 open:{sec:1.8,lp:[2600,500],v:.9,echo:[[.19,.5],[.37,.34],[.61,.2]]},   // snow swallows it, the ridge answers
 vale:{sec:2.8,lp:[2800,480],v:1.2,echo:[[.045,.5],[.16,.45],[.34,.3]]}, // a valley with houses, snow all around
 hall:{sec:3,lp:[4200,700],v:1.3,echo:[[.021,.7],[.034,.6],[.055,.5]]},  // the manor
 cave:{sec:3.8,lp:[3000,420],v:1.5,echo:[[.05,.7],[.13,.6],[.27,.42],[.45,.3]]}};
/** The tail of a room: hissing that dies away and darkens, and the first echoes before it; the two sides differ. */
function spaceTail(S,B){ const m=B.c.createChannelMerger(2); m.connect(B.c.destination);
 for(const side of [0,1]){ const lp=B.c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=.3; lp.connect(m,0,side);
  lp.frequency.setValueAtTime(S.lp[0],0); lp.frequency.exponentialRampToValueAtTime(S.lp[1],S.sec*.7);
  B.hiss(.012,S.sec-.05,300,{type:'highpass',q:.3,v:.5,a:.02,out:lp});
  for(const [t,v] of S.echo)B.hiss(t*(1+side*.09),.03,500,{type:'highpass',q:.3,v:v*1.6,a:.001,out:lp}); } }
/** Stand in another room: its reverb is rendered once, then takes over from the last one. */
function soundSpace(name){ if(!MIX||MIX.space===name)return;
 const S=SPACES[name],e=bake('space|'+name,()=>offline(S.sec,2,AC.sampleRate,B=>spaceTail(S,B)),true);
 if(!e.buf)return; // asked again by the next look around (soundTick)
 const t=AC.currentTime,c=AC.createConvolver(),g=AC.createGain(),old=MIX.conv; c.buffer=e.buf; MIX.space=name;
 g.gain.value=0; g.gain.setTargetAtTime(S.v,t,.3); MIX.send.connect(c); c.connect(g).connect(MIX.out); MIX.conv={c,g};
 if(old){ old.g.gain.setTargetAtTime(0,t,.4); setTimeout(()=>{ MIX.send.disconnect(old.c); old.g.disconnect(); },2600); } }
