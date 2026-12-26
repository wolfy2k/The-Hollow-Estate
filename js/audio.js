/* The Hollow Estate · js/audio.js
   Procedural WebAudio sound effects and ambience drone (no audio files).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== AUDIO ============================== */
let AC=null,muted=false,droneNodes=null;
/** Test sessions (?dev=1) are silent: no AudioContext is ever made. Add &sound=1 to hear them. */
const DEV_SILENT=DEV_PARAMS.get('dev')==='1'&&DEV_PARAMS.get('sound')!=='1';
function audio(){ if(DEV_SILENT)return null; if(!AC){ try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){} } if(AC&&AC.state==='suspended'){ const p=AC.resume(); if(p&&p.catch)p.catch(()=>{}); } return AC; }
function tone(f,dur,type='sine',vol=.12,slide=0){ if(muted||!audio())return; const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t); if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);
 g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g).connect(AC.destination); o.start(t);o.stop(t+dur+.02); }
const _noiseCache={}; // reusable noise buffers by length|rate
function noise(dur=.18,vol=.2,freq=900){ if(muted||!audio())return; const t=AC.currentTime,len=Math.floor(AC.sampleRate*dur),key=len+'|'+AC.sampleRate;
 let buf=_noiseCache[key];
 if(!buf){ buf=AC.createBuffer(1,len,AC.sampleRate); const d=buf.getChannelData(0); for(let i=0;i<len;i++)d[i]=(fxRandom()*2-1)*(1-i/len); _noiseCache[key]=buf; }
 const s=AC.createBufferSource();s.buffer=buf;
 const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=freq; const g=AC.createGain();g.gain.value=vol;
 s.connect(f).connect(g).connect(AC.destination); s.start(t); }
const SFX={ click:()=>tone(620,.06,'triangle',.05),
 hammer:()=>{noise(.05,.16,2200);tone(240,.07,'triangle',.07,-90)}, hit:()=>{noise(.16,.25,700);tone(110,.18,'sawtooth',.1,-60)},
 crit:()=>{noise(.25,.3,1400);tone(880,.3,'triangle',.12,500);tone(1320,.35,'sine',.08)},
 miss:()=>noise(.14,.08,2400), heal:()=>{tone(523,.35,'sine',.08);setTimeout(()=>tone(784,.4,'sine',.07),110)},
 stress:()=>{tone(196,.7,'sawtooth',.05,-40);tone(208,.7,'sawtooth',.05,-40)},
 death:()=>{tone(98,1.4,'sawtooth',.14,-50);noise(.8,.12,300)},
 bell:()=>{tone(1568,1.1,'sine',.09);tone(2093,.8,'sine',.04)},
 coin:()=>{tone(1568,.09,'square',.04);setTimeout(()=>tone(2093,.14,'square',.04),70)},
 door:()=>{noise(.4,.14,240);tone(65,.5,'sine',.12,-15)} };
function startDrone(){ if(droneNodes||muted||!audio())return; const g=AC.createGain();g.gain.value=.028;
 const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=320; g.connect(f).connect(AC.destination);
 const os=[55,82.4,110.3].map(fr=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.connect(g);o.start();return o});
 const lfo=AC.createOscillator(),lg=AC.createGain(); lfo.frequency.value=.07; lg.gain.value=90; lfo.connect(lg).connect(f.frequency); lfo.start();
 droneNodes={g,os,lfo,f}; }
function stopDrone(){ if(!droneNodes)return; try{droneNodes.os.forEach(o=>o.stop());droneNodes.lfo.stop();droneNodes.g.disconnect()}catch(e){} droneNodes=null; }
function setDroneIntensity(combat){ if(!droneNodes||!AC)return; const t=AC.currentTime;
 droneNodes.g.gain.linearRampToValueAtTime(combat?.045:.028,t+1.2);
 if(droneNodes.f)droneNodes.f.frequency.linearRampToValueAtTime(combat?520:320,t+1.2); }
let ambientTimer=null;
function startAmbient(){ if(ambientTimer)return;
 const tick=()=>{ ambientTimer=setTimeout(tick,FR(26000,52000));
  if(muted)return;
  if(UI.screen==='hub'){ if(fxRandom()<.7)SFX.bell(); return; }
  if(UI.screen!=='expedition')return;
  if(fxRandom()<.55){ tone(FR(620,880),2.4,'sine',.018); tone(FR(930,1320),1.8,'sine',.008); }
  else SFX.creak(); };
 ambientTimer=setTimeout(tick,FR(14000,24000)); }
function stopAmbient(){ if(ambientTimer){clearTimeout(ambientTimer);ambientTimer=null;} }

Object.assign(SFX,{
 step:alt=>{noise(.07,.10,alt?320:260);tone(alt?72:64,.07,'sine',.05,-18)},
 creak:()=>{tone(140,.7,'sawtooth',.035,90);noise(.5,.05,500)},
 whoosh:()=>noise(.16,.14,1800),
 slash:()=>{noise(.13,.22,2600*FR(.85,1.2));tone(240*FR(.85,1.25),.12,'sawtooth',.06,-140)},
 shoot:()=>{noise(.09,.2,3200*FR(.85,1.2));tone(980*FR(.9,1.15),.14,'triangle',.07,-620)},
 cast:()=>{const k=FR(.92,1.12);tone(660*k,.5,'sine',.06,440*k);tone(990*k,.6,'sine',.04,330*k)},
 sting:()=>{tone(185,.9,'sawtooth',.09,-30);tone(196,.9,'sawtooth',.09,-30);tone(92,1.1,'triangle',.1,-20)},
 virtue:()=>{tone(523,.6,'sine',.09);setTimeout(()=>tone(784,.8,'sine',.09),140);setTimeout(()=>tone(1046,1,'sine',.07),300)},
 heart:()=>{tone(58,.16,'sine',.22,-12);setTimeout(()=>tone(52,.13,'sine',.16,-10),190)},
 trap:()=>{noise(.2,.3,900);tone(1200,.25,'square',.06,-700)},
 /** A wolf far away: rises, holds, sinks; v = how near, k = the voice. */
 howl:(v=1,k=1)=>{ if(muted||!audio())return; const t=AC.currentTime,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();
  o.type='triangle'; f.type='lowpass'; f.frequency.value=780; const p=o.frequency;
  p.setValueAtTime(265*k,t); p.exponentialRampToValueAtTime(455*k,t+.55); p.linearRampToValueAtTime(470*k,t+1.2);
  p.linearRampToValueAtTime(440*k,t+1.9); p.exponentialRampToValueAtTime(250*k,t+2.9);
  g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.035*v,t+.5); g.gain.setValueAtTime(.035*v,t+1.8);
  g.gain.exponentialRampToValueAtTime(.0001,t+3); o.connect(f).connect(g).connect(AC.destination); o.start(t); o.stop(t+3.05); },
 fanfare:()=>{tone(784,.5,'triangle',.08);setTimeout(()=>tone(1047,.5,'triangle',.08),160);setTimeout(()=>tone(1568,1.2,'triangle',.09),330)},
 sparkle:()=>{tone(1568,.18,'sine',.06);setTimeout(()=>tone(2093,.24,'sine',.05),80);setTimeout(()=>tone(2637,.3,'sine',.04),170)}
});
let windNodes=null;
function startWind(){ if(windNodes||muted||!audio())return;
 const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
 let last=0; for(let i=0;i<len;i++){const w=fxRandom()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.2;}
 const s=AC.createBufferSource();s.buffer=buf;s.loop=true;
 const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.6;
 const g=AC.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.05,AC.currentTime+1.6);
 const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.09;lg.gain.value=190;
 lfo.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(AC.destination);
 s.start();lfo.start(); windNodes={s,lfo,g}; }
function stopWind(){ if(!windNodes)return; const w=windNodes; windNodes=null; try{const t=AC.currentTime;w.g.gain.cancelScheduledValues(t);w.g.gain.setValueAtTime(w.g.gain.value,t);w.g.gain.linearRampToValueAtTime(0,t+.9);setTimeout(()=>{try{w.s.stop();w.lfo.stop();w.g.disconnect()}catch(e){}},1000);}catch(e){} }
