/* The Hollow Estate · js/audio-music.js
   The band: the instruments (INST, each note rendered once by the bakery of audio.js) and the player that reads the score
   (js/audio-score.js) a little ahead of the ear, bar by bar, lets players in and out with the mood, and fades from theme to theme.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const noteHz=m=>440*Math.pow(2,(m-69)/12);
/* ---- Instruments ---- */
/** A plucked string, calculated sample by sample (Karplus-Strong): `bright` 0..1, `pick` where it is plucked, `ring` seconds. */
function pluckInto(d,rate,f,o){ const D=rate/f-.5,N=Math.floor(D),fr=D-N,c=(1-fr)/(1+fr),L=new Float32Array(N),rho=Math.pow(10,
 -3/(f*o.ring)); let lp=0,x1=0,y1=0;
 for(let i=0;i<N;i++){ lp+=(.12+.88*o.bright)*(fxRandom()*2-1-lp); L[i]=lp; }
 const q=Math.max(1,Math.floor(N*o.pick)),E=L.slice(); for(let i=0;i<N;i++)L[i]=E[i]-E[(i-q+N)%N]*.8;
 let last=0; for(let i=0,k=0;i<d.length;i++){ const x=L[k],
  a=(x+last)*.5*rho; last=x; const y=c*a+x1-c*y1; x1=a; y1=y; L[k]=y; d[i]+=x*o.v; if(++k===N)k=0; } }
/** Several strings struck together, then the wood of the body around them: eq = [Hz, dB, Q]. */
function plucked(m,sec,strings,eq){ const f=noteHz(m),rate=24000,raw=AC.createBuffer(1,Math.floor(sec*rate),rate),d=raw.getChannelData(0);
 for(const s of strings)pluckInto(d,rate,f*(s.oct||1)*Math.pow(2,(s.det||0)/1200),{bright:.5,pick:.2,ring:2.5,v:.4,...s});
 return offline(sec,1,rate,B=>{ let out=B.gain(1,B.env(0,sec,{v:1,a:.001,hold:sec*.6}));
  for(const [hz,db,q] of eq){ const n=B.filt('peaking',hz,q,out); n.gain.value=db; out=n; }
  const s=B.c.createBufferSource(); s.buffer=raw; s.connect(out); s.start(0); }).then(b=>levelled(b,.24)); }
/** A held note: `draw(bench, frequency, seconds, ear)`, repeated from LOOP[0] to LOOP[1] without a seam. `wide`: a whole section of
 *  players, rendered once for each ear. */
const LOOP=[1.6,4.2];
const held=(draw,wide=false)=>(m,e)=>{ e.loop=LOOP; const d=LOOP[1]+.05;
 return offline(d,wide?2:1,24000,B=>{ for(const x of wide?[-.85,.85]:[0])draw(B,noteHz(m),d,wide?B.side(x):B.c.destination); })
  .then(b=>levelled(b&&loopSeam(b,LOOP[0],LOOP[1],1.2),.17)); };
/** Resonances of a body on the way to `out`: [Hz, dB, narrowness]. Returns where the sound goes in. */
function bodyEq(B,list,out){ for(const [hz,db,q] of list){ const n=B.filt('peaking',hz,q||1,out); n.gain.value=db; out=n; } return out; }
/** n bows, throats or pipes a little apart: `cents` wide, each with its own vibrato. */
function chorus(B,f,d,n,cents,out,o={}){ for(let i=0;i<n;i++)
 B.ton(FR(0,.03),f,d,{type:'sawtooth',v:1/n,a:o.a||.2,hold:d,det:(i/(n-1||1)-.5)*2*cents+FR(-2,2),vib:[FR(4.6,6.2),o.vib||6],out}); }
/** What each drum of the battery is: 'x' the deep one, 'o' the light one. */
const DRUMS={x:B=>{ B.ton(0,98,.55,{v:.9,to:47,bend:.16}); B.ton(0,176,.16,{v:.3,to:110}); B.hiss(0,.05,900,{v:.5,q:.7});
  B.hiss(0,.3,220,{type:'lowpass',v:.35}); },
 o:B=>{ B.ton(0,196,.2,{v:.6,to:130}); B.hiss(0,.07,1700,{v:.5,q:.8}); B.hiss(0,.02,4200,{v:.25}); }};
/* The held instruments, one drawing each. */
function drawStr(B,f,d,ear){ const out=bodyEq(B,[[290,4],[1100,2]],B.filt('lowpass',clamp(f*5,700,3000),.4,ear));
 chorus(B,f,d,5,11,out,{a:.3,vib:7}); B.hiss(0,d,clamp(f*6,800,3000),{q:.8,v:.012,a:.4,hold:d,out:ear}); }
function drawTrem(B,f,d,ear){ const am=B.gain(.55,ear),l=B.c.createOscillator(),g=B.gain(.45,/** @type {any} */(am.gain));
 l.frequency.value=100/13; l.connect(g); l.start(0); // whole beats in the loop
 chorus(B,f,d,4,9,B.filt('lowpass',clamp(f*4,900,2600),.5,am),{a:.05}); }
function drawViol(B,f,d){ const out=bodyEq(B,[[290,5,2],[480,4,2],[1150,4,1.6],[2700,5,1.4]],B.filt('lowpass',4200,.4));
 const s=B.ton(0,f,d,{type:'sawtooth',v:.5,a:.05,hold:d,out}),l=B.c.createOscillator(),g=B.c.createGain(); l.frequency.value=5.4;
 g.gain.setValueAtTime(0,.22); g.gain.linearRampToValueAtTime(17,.8); l.connect(g).connect(s.detune); l.start(0); // vibrato comes late
 B.hiss(0,.09,f*5,{q:.9,v:.09,a:.02,out}); B.hiss(0,d,2600,{q:.7,v:.012,a:.1,hold:d,out}); }
function drawGurdy(B,f,d){ const out=bodyEq(B,[[950,8,2],[2300,7,2]],B.filt('highpass',160,.5));
 chorus(B,f,d,3,5,out,{a:.04,vib:3}); B.ton(0,f*2,d,{type:'square',v:.08,a:.04,hold:d,out}); }
function drawFlute(B,f,d){ [[1,1],[2,.22],[3,.1],[4,.03]].forEach(([k,v])=>B.ton(0,f*k,d,{v:v*.5,a:.06,hold:d,vib:[4.9,9]}));
 B.hiss(0,d,f*2,{q:3,v:.05,a:.05,hold:d}); B.hiss(0,.08,f*3,{q:1.5,v:.12,a:.015}); }
function drawHorn(B,f,d){ const lp=B.filt('lowpass',f*2,.8),p=lp.frequency; p.setValueAtTime(f*1.5,0);
 p.linearRampToValueAtTime(f*5.5,.14); p.linearRampToValueAtTime(f*3.4,.6); chorus(B,f,d,3,5,bodyEq(B,[[460,4,1.2]],lp),{a:.045,vib:4}); }
function drawChoir(B,f,d,ear){ for(const [hz,v,q] of [[480,1,4],[860,.6,6],[2550,.16,7],[3300,.08,8]])
  chorus(B,f,d,4,13,B.filt('bandpass',hz,q,B.gain(v*2,ear)),{a:.35,vib:18});
 chorus(B,f,d,3,9,B.filt('lowpass',f*1.4,.5,B.gain(.5,ear)),{a:.35,vib:14}); B.hiss(0,d,1500,{q:.7,v:.012,a:.4,hold:d,out:ear}); }
function drawOrgan(B,f,d,ear){ for(const [k,v] of [[1,1],[2,.7],[3,.35],[4,.4],[6,.16],[8,.16]])for(const c of [-3,3])
  if(f*k<9000)B.ton(0,f*k,d,{v:v*.16,a:.05,hold:d,det:c+FR(-1,1),out:ear});
 chorus(B,f,d,2,4,B.filt('lowpass',1100,.5,B.gain(.35,ear)),{a:.05,vib:1}); }
/** Short strokes of low strings. */
function stroke(B,m){ const f=noteHz(m),lp=B.filt('lowpass',f*12,.8,B.env(0,.62,{v:1,a:.008,hold:.07})),p=lp.frequency;
 p.setValueAtTime(clamp(f*14,900,3600),0); p.exponentialRampToValueAtTime(clamp(f*4,320,1200),.35);
 chorus(B,f,.7,5,12,lp,{a:.008}); chorus(B,f*2,.7,3,9,lp,{a:.008}); B.hiss(0,.04,1500,{v:.5,q:.8}); }
function comb(B,m){ const f=noteHz(m); B.ring(0,f,2.7,.4,[[1,1,1],[2.004,.13,.5],[3.01,.09,.32],[5.42,.07,.1]]);
 B.ring(0,f*1.003,2.2,.12,[[1,1,1]]); B.hiss(0,.012,3400,{v:.12}); }
/** Strings of the plucked instruments: a lute (pairs of strings), a harpsichord, a cimbalom. */
const luteStr=m=>[{det:-3,ring:3.2-m*.02,bright:.42,pick:.18},{det:4,ring:2.9-m*.02,bright:.36,pick:.23,v:.3}];
const harpStr=[{ring:2.4,bright:.95,pick:.09},{oct:2,ring:1.6,bright:.9,pick:.12,v:.2}];
const cimbStr=[{det:-5,ring:4,bright:.8,pick:.11},{ring:4.4,bright:.75,pick:.13},{det:6,ring:3.8,bright:.8,pick:.12}];
/** Instruments: step = half tones between two rendered notes, make(midi, entry), swell = seconds a note takes to come, rel = to end,
 *  slack = how unevenly it is played (seconds). */
const INST=/** @type {Record<string,any>} */({
 lute:{step:3,rel:.35,slack:.012,make:m=>plucked(m,3,luteStr(m),[[190,5,1.2],[430,2,1.4],[2600,-4,.8]])},
 harp:{step:3,rel:.12,slack:.006,make:m=>plucked(m,2.6,harpStr,[[320,-3,1],[2400,5,1],[4200,3,1]])},
 cimb:{step:3,rel:.6,slack:.01,make:m=>plucked(m,3.6,cimbStr,[[700,3,1],[2000,3,.9]])},
 box:{step:4,rel:1.2,slack:.014,make:m=>offline(2.8,1,24000,B=>comb(B,m)).then(b=>levelled(b,.2))},
 str:{step:4,rel:.7,swell:.35,slack:.02,make:held(drawStr,true)},
 trem:{step:4,rel:.5,swell:.6,slack:.02,make:held(drawTrem,true)},
 viol:{step:3,rel:.16,swell:.09,slack:.016,make:held(drawViol)},
 gurdy:{step:4,rel:.1,swell:.05,slack:.01,make:held(drawGurdy)},
 flute:{step:4,rel:.14,swell:.07,slack:.02,make:held(drawFlute)},
 horn:{step:4,rel:.22,swell:.06,slack:.014,make:held(drawHorn)},
 choir:{step:4,rel:.8,swell:.4,slack:.03,make:held(drawChoir,true)},
 organ:{step:4,rel:.3,swell:.05,slack:.004,make:held(drawOrgan,true)},
 stac:{step:4,rel:.12,slack:.007,make:m=>offline(.75,1,24000,B=>stroke(B,m)).then(b=>levelled(b,.24))},
 toll:{step:5,rel:3,slack:0,make:m=>offline(5,1,24000,B=>B.ring(0,noteHz(m),4.8,.2,P_BELL)).then(b=>levelled(b,.2))},
 drum:{rel:1,slack:.006,make:k=>offline(.7,1,32000,DRUMS[k]).then(b=>levelled(b,.3))}});
/** The rendered note nearest to `n`, and how much faster it must run: [entry, rate]. */
function instNote(id,n,soon=false){ const I=INST[id],z=I.step?Math.round(n/I.step)*I.step:n;
 return [bake('note|'+id+z,e=>I.make(z,e),soon),I.step?Math.pow(2,(n-z)/12):1]; }

/* ---- The player ---- */
/** now = the theme that sounds, wait = the one that will once its notes are rendered, at = where each theme was left, mood = see
 *  THEMES.when, force = the theme the dev menu asks for.
 *  @type {{now:any, wait:any, want:string, at:Record<string,number>, mood:Set<string>, force:string}} */
const MUS={now:null,wait:null,want:'',at:{},mood:new Set(),force:''};
/** Sections of a theme as bars of events, read once. */
const _read=/** @type {Record<string,any>} */({});
function scoreRead(name){ if(_read[name])return _read[name]; const T=THEMES[name],S={};
 for(const s in T.S){ S[s]={n:0,parts:{}}; for(const p in T.S[s]){ const b=scoreBars(T.S[s][p],
  T.bar); S[s].parts[p]=b; S[s].n=Math.max(S[s].n,b.length); } }
 return _read[name]=S; }
/** Every note a theme needs, lined up in the bakery. Returns the entries. */
function musicWarm(name,soon=false){ const T=THEMES[name],S=scoreRead(name),out=new Set(),inst=p=>T.P[p].i;
 for(const s in S)for(const p in S[s].parts)for(const ev of S[s].parts[p].flat())for(const n of ev.notes)out.add(instNote(inst(p),n)[0]);
 const all=[...out]; if(soon){ const w=all.filter(e=>!e.buf&&bakeLine.includes(e)); bakeLine=[...w,...bakeLine.filter(e=>!w.includes(e))]; }
 return all; }
/** Notes of places long left are thrown away once all fill more than NOTE_MB: they are quickly rendered again. */
const NOTE_MB=24;
function musicForget(name){ let mb=0; const notes=[...BAKED.values()].filter(e=>e.buf&&e.key.startsWith('note|'));
 for(const e of notes)mb+=e.buf.length*e.buf.numberOfChannels*4/1e6;
 if(mb<NOTE_MB)return;
 const keep=new Set([name,'win','warn',UI.screen==='expedition'?'battle':''].filter(Boolean).flatMap(n=>musicWarm(n)));
 for(const e of notes)if(!keep.has(e))BAKED.delete(e.key); }
/** A theme on stage: every player gets a chair (loudness, place in the stereo picture, share of the reverb). */
function musicSeat(name){ const T=THEMES[name],out=AC.createGain(),wet=AC.createGain(),
 seats={}; out.connect(MIX.music.dry); wet.connect(MIX.music.wet);
 out.gain.value=wet.gain.value=T.vol||1;
 for(const p in T.P){ const P=T.P[p],g=AC.createGain(),
  w=AC.createGain(); g.gain.value=P.v; w.gain.value=P.wet||0; let end=/** @type {AudioNode} */(g);
  if(P.pan&&AC.createStereoPanner){ const n=AC.createStereoPanner(); n.pan.value=P.pan; g.connect(n); end=n; }
  end.connect(out); end.connect(w).connect(wet); seats[p]=g; }
 return {name,T,S:scoreRead(name),out,wet,seats,sec:MUS.at[name]||0,bar:0,t:0,cast:null,over:false}; }
/** One note. */
function musicNote(M,P,seat,ev,n,t,step){ const I=INST[P.i],[e,rate]=instNote(P.i,n,true); if(!e.buf)return;
 const s=AC.createBufferSource(),g=AC.createGain(),at=Math.max(AC.currentTime,t+FR(-1,1)*I.slack),end=at+ev.hold*step,v=ev.v*FR(.86,
  1.04),p=g.gain;
 s.buffer=e.buf; s.playbackRate.value=rate; if(e.loop){ s.loop=true; s.loopStart=e.loop[0]; s.loopEnd=e.loop[1]; }
 if(I.swell){ const a=Math.min(I.swell,ev.hold*step*.5); p.setValueAtTime(0,at); p.linearRampToValueAtTime(v,at+a); p.setValueAtTime(v,
  Math.max(at+a,end-I.rel*.3)); }
 else { p.setValueAtTime(v,at); p.setValueAtTime(v,end); }
 p.setTargetAtTime(0,Math.max(at+.01,end-(I.swell?I.rel*.3:0)),I.rel*.4); s.connect(g).connect(seat); s.start(at); s.stop(end+I.rel*2.2); }
/** The next bar, from its time on. */
function musicBar(M){ const T=M.T,S=M.S[T.form[M.sec%T.form.length]],step=60/T.bpm/T.sub;
 if(!M.cast){ M.cast={}; for(const p in S.parts)M.cast[p]=T.P[p].p===undefined||fxRandom()<T.P[p].p; }
 const slow=M.bar===S.n-1&&T.rest?1.05:1; // the last bar of a section takes its time
 for(const p in S.parts){ const P=T.P[p]; if(!M.cast[p]||(P.when&&!MUS.mood.has(P.when)))continue;
  for(const ev of S.parts[p][M.bar]||[])for(const n of ev.notes)musicNote(M,P,M.seats[p],ev,n,M.t+ev.at*step*slow,step*slow); }
 M.t+=T.bar*step*slow;
 if(++M.bar<S.n)return; M.bar=0; M.cast=null; M.sec++; if(!M.once)MUS.at[M.name]=M.sec%T.form.length;
 if(M.sec%T.form.length===0){ if(M.once)M.over=true; else if(T.rest)M.t+=FR(T.rest[0],T.rest[1]); } }
/** Leave the stage within `sec` seconds. */
function musicEnd(M,sec=1.6){ if(!M)return; const t=AC.currentTime; for(const g of [M.out.gain,
 M.wet.gain]){ g.cancelScheduledValues(t); g.setTargetAtTime(0,t,sec/3); }
 setTimeout(()=>{ M.out.disconnect(); M.wet.disconnect(); },(sec+2.5)*1000); }
/** Play a theme ('' = silence). It starts once its notes are there; the same theme plays on. o: fade seconds, gap silence before it. */
function musicTo(name,o={}){ if(MUS.want===name)return; MUS.want=name; musicForget(name);
 const fade=o.fade===undefined?1.8:o.fade; musicEnd(MUS.now,
 fade); MUS.now=null; MUS.wait=null;
 if(!name)return; if(o.fresh)delete MUS.at[name];
 MUS.wait={name,need:musicWarm(name,true),from:AC.currentTime+(o.gap||0),late:AC.currentTime+(o.gap||0)+6}; }
/** Called a few times a second: writes the bars of the next moment, brings on the theme that waited. */
function musicTick(){ if(!audible())return; const t=AC.currentTime,w=MUS.wait;
 if(w&&t>=w.from&&(t>w.late||w.need.every(e=>e.buf))){ MUS.wait=null; MUS.now=musicSeat(w.name); MUS.now.t=t+.12; }
 const M=MUS.now; if(M){ if(M.t<t-.3)M.t=t+.1; while(M.t<t+1.3)musicBar(M); } }
/** A few bars over everything at a turn of fate: 'win', 'warn'. */
function musicSting(name,duck=.25){ if(!audible()||!musicWarm(name,true).every(e=>e.buf))return;
 const M=/** @type {any} */(musicSeat(name)); M.sec=0; M.once=true; M.t=AC.currentTime+.05;
 const from=M.t; while(!M.over)musicBar(M);
 mixDuck(duck,Math.max(1,M.t-from-2)); setTimeout(()=>{ M.out.disconnect(); M.wet.disconnect(); },(M.t-from+6)*1000); }
