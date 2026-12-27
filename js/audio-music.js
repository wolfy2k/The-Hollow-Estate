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
 return offline(sec,1,rate,B=>{ let out=B.gain(1,B.env(0,sec,{v:1,a:.003,hold:sec*.6}));
  for(const [hz,db,q] of eq){ const n=B.filt('peaking',hz,q,out); n.gain.value=db; out=n; }
  const s=B.c.createBufferSource(); s.buffer=raw; s.connect(out); s.start(0); }).then(b=>levelled(b,.24)); }
/** Players close in tune cancel each other for moments, and so does the seam of the loop: a held note would swim by up to 12 dB.
 *  Its slow ups and downs are mostly taken out, and the loop ends as loud as it began.
 *  While it is held every note is as loud as the next one (rms), whatever its attack. */
function steady(b,rms){ const r=b.sampleRate,w=Math.floor(r*.05),n=Math.floor(b.length/w),e=new Float32Array(n),X=[];
 for(let c=0;c<b.numberOfChannels;c++)X.push(b.getChannelData(c));
 for(const d of X)for(let i=0;i<n*w;i++)e[Math.floor(i/w)]+=d[i]*d[i]/w;
 const from=Math.round(LOOP[0]*r/w),to=Math.round(LOOP[1]*r/w),at=i=>e[clamp(i>=to?from+i-to:i,0,n-1)];
 let mean=0; for(let i=from;i<to;i++)mean+=e[i]/(to-from);
 const g=Array.from({length:n+1},(_,i)=>{ const l=(at(i-2)+at(i-1)+at(i)+at(i+1))/4; // two tenths of a second around this moment
  return Math.pow(clamp(mean/(l||1),.16,8),.4*clamp((i*w/r-.3)/.4,0,1)); }); // the attack stays as it is
 g[to]=g[from]; for(const d of X)for(let i=0;i<n*w;i++){ const k=Math.floor(i/w),u=i/w-k; d[i]*=g[k]*(1-u)+g[k+1]*u; }
 let peak=0; for(const d of X)for(const v of d)peak=Math.max(peak,Math.abs(v));
 const lift=Math.min(rms/Math.sqrt(mean/X.length||1),.95/(peak||1)); for(const d of X)for(let i=0;i<d.length;i++)d[i]*=lift;
 return b; }
/** A held note is repeated from LOOP[0] to LOOP[1] without a seam. */
const LOOP=[1.6,4.2],looped=b=>b&&steady(loopSeam(b,LOOP[0],LOOP[1],1.2),.125);
/** Held by measured players (js/audio-players.js): `who` = their name, or a function of the pitch that names them. */
const heldBy=(who,o={})=>(m,e,d)=>{ e.loop=LOOP; return playerAsk(playerJob(typeof who==='string'?who:who(m),m,{d,...o})).then(looped); };
/** Held, drawn from theory: `draw(bench, frequency, seconds)`. */
const held=draw=>(m,e)=>{ e.loop=LOOP; const d=LOOP[1]+.05; return offline(d,1,24000,B=>draw(B,noteHz(m),d)).then(looped); };
/** The strings of an orchestra by pitch; struck ones too. */
const strOf=m=>m<34?'bass':m<=58?'cello':m<=70?'viola':'violins';
/** Resonances of a body on the way to `out`: [Hz, dB, narrowness]. Returns where the sound goes in. */
function bodyEq(B,list,out){ for(const [hz,db,q] of list){ const n=B.filt('peaking',hz,q||1,out); n.gain.value=db; out=n; } return out; }
/** n bows, throats or pipes a little apart: `cents` wide, each with its own vibrato. */
function chorus(B,f,d,n,cents,out,o={}){ for(let i=0;i<n;i++)
 B.ton(FR(0,.03),f,d,{type:'sawtooth',v:1/n,a:o.a||.2,hold:d,det:(i/(n-1||1)-.5)*2*cents+FR(-2,2),vib:[FR(4.6,6.2),o.vib||6],out}); }
/* A held instrument nobody recorded for us. */
function drawGurdy(B,f,d){ const out=bodyEq(B,[[950,8,2],[2300,7,2]],B.filt('highpass',160,.5));
 chorus(B,f,d,3,5,out,{a:.04,vib:3}); B.ton(0,f*2,d,{type:'square',v:.08,a:.04,hold:d,out}); }
function comb(B,m){ const f=noteHz(m); B.ring(0,f,2.7,.4,[[1,1,1],[2.004,.13,.5],[3.01,.09,.32],[5.42,.07,.1]]);
 B.ring(0,f*1.003,2.2,.12,[[1,1,1]]); B.hiss(0,.012,3400,{v:.12}); }
/** Strings of the plucked instruments: a lute (pairs of strings), a harpsichord, a cimbalom. */
const luteStr=m=>[{det:-3,ring:3.2-m*.02,bright:.42,pick:.18},{det:4,ring:2.9-m*.02,bright:.36,pick:.23,v:.3}];
const harpStr=[{ring:2.4,bright:.95,pick:.09},{oct:2,ring:1.6,bright:.9,pick:.12,v:.2}];
const cimbStr=[{det:-5,ring:4,bright:.8,pick:.11},{ring:4.4,bright:.75,pick:.13},{det:6,ring:3.8,bright:.8,pick:.12}];
/** Struck things, made once and shared by all effects. */ const _things=/** @type {Record<string,Promise<any>>} */({});
/** Instruments: step = half tones between two rendered notes, make(midi, entry, strength, take), swell = seconds a note takes to come,
 *  rel = to end, breath = how much of a long note is left at its end (it swells and sinks), join = a note that follows at once is
 *  played on the same bow or breath, slack = how unevenly it is played (seconds), takes = how many versions of a stroke there are
 *  (then "!" is struck hard). */
const INST=/** @type {Record<string,any>} */({
 lute:{step:3,rel:.35,slack:.012,make:m=>plucked(m,3,luteStr(m),[[190,5,1.2],[430,2,1.4],[2600,-4,.8]])},
 harp:{step:3,rel:.12,slack:.006,make:m=>plucked(m,2.6,harpStr,[[320,-3,1],[2400,5,1],[4200,3,1]])},
 cimb:{step:3,rel:.6,slack:.01,make:m=>plucked(m,3.6,cimbStr,[[700,3,1],[2000,3,.9]])},
 box:{step:4,rel:1.2,slack:.014,make:m=>offline(2.8,1,24000,B=>comb(B,m)).then(b=>levelled(b,.2))},
 str:{step:4,rel:.9,swell:.4,slack:.03,breath:.35,make:heldBy(strOf,{wide:1})},
 bass:{step:4,rel:.7,swell:.25,slack:.03,breath:.35,make:heldBy('bass',{wide:.4})},
 trem:{step:4,rel:.6,swell:.6,slack:.02,breath:.3,make:heldBy(strOf,{wide:1,trem:.75})},
 viol:{step:3,rel:.2,swell:.04,slack:.016,breath:.7,join:true,make:heldBy('violin')},
 gurdy:{step:4,rel:.1,swell:.05,slack:.01,make:held(drawGurdy)},
 flute:{step:4,rel:.18,swell:.04,slack:.02,breath:.7,join:true,make:heldBy('flute')},
 horn:{step:3,rel:.26,swell:.03,slack:.014,breath:.65,join:true,make:heldBy('horn')},
 choir:{step:4,rel:1,swell:.5,slack:.04,breath:.3,make:heldBy('choir',{wide:1})},
 organ:{step:4,rel:.3,swell:.03,slack:.004,make:heldBy(m=>m<38?'pedal':'organ')},
 stac:{step:3,rel:.12,slack:.007,takes:2,
  make:(m,e,d,t)=>playerAsk(playerJob(m<36?'bassHit':'celloHit',m,{d,t,sec:.9})).then(b=>levelled(b,.24))},
 toll:{step:5,rel:3,slack:0,make:m=>offline(5,1,24000,B=>B.ring(0,noteHz(m),4.8,.2,P_BELL)).then(b=>levelled(b,.2))},
 /* only for the effects (SND.with): */ thing:{rel:1,slack:0,make:k=>_things[k]||(_things[k]=playerAsk(thingJob(k)).then(b=>levelled(b,
   .3)))},
 drum:{rel:1,slack:.006,takes:2,make:(k,e,d)=>playerAsk(drumJob(k==='x'?'big':'tenor',{d})).then(b=>levelled(b,.3))},
 /* knuckles of iron on the bars: o a stroke, x the heavy one across */ iron:{rel:1.2,slack:.03,takes:2,
  make:k=>playerAsk(thingJob(k==='x'?'anvil':'iron')).then(b=>levelled(b,.3))}});
/** The rendered note nearest to `n`, and how much faster it must run: [entry, rate]. d = strength (0 soft, 1 hard), t = take. */
function instNote(id,n,pri=4,d=0,t=0){ const I=INST[id],z=I.step?Math.round(n/I.step)*I.step:n;
 return [bake('note|'+id+z+(d?'!':'')+(t?'~'+t:''),e=>I.make(z,e,d,t),pri),I.step?Math.pow(2,(n-z)/12):1]; }
/** How hard a player strikes this note: held ones as their chair says (THEMES: hard), struck ones as it is written ("!"). */
const noteForce=(P,ev)=>INST[P.i].takes?+(ev.v>1.1):+!!P.hard;

/* ---- The player ---- */
/** now = the theme that sounds, wait = the one that will once its notes are rendered, at = where each theme was left, mood = see
 *  THEMES.when, force = the theme the dev menu asks for,
 *  place = whose opening was heard last: after a fight the place goes on where it was, without it.
 *  @type {{now:any, wait:any, want:string, at:Record<string,number>, mood:Set<string>, force:string, place:string,
 *  push:number, pushT:number}} */
const MUS={now:null,wait:null,want:'',place:'',at:{},mood:new Set(),force:'',push:0,pushT:0};
/** Sections of a theme as bars of events, read once. */
const _read=/** @type {Record<string,any>} */({});
function scoreRead(name){ if(_read[name])return _read[name]; const T=THEMES[name],S={};
 for(const s in T.S){ S[s]={n:0,parts:{}}; for(const p in T.S[s]){ const b=scoreBars(T.S[s][p],
  T.bar); S[s].parts[p]=b; S[s].n=Math.max(S[s].n,b.length); } }
 return _read[name]=S; }
/** Every note a theme needs lined up in the bakery. Returns the entries.
 *  pri: see bake; only = what must be there to begin with this section: its first four bars, and of them
 *  only who plays in the mood of now. */
function musicWarm(name,pri=4,only=''){ const T=THEMES[name],S=scoreRead(name),out=new Set();
 const idle=p=>!!only&&!!T.P[p].when&&!MUS.mood.has(T.P[p].when);
 for(const s of only?[only]:Object.keys(S))for(const p in S[s].parts)if(!idle(p))
  for(const ev of S[s].parts[p].slice(0,only?4:99).flat())for(const n of ev.notes)
  for(let t=0;t<(INST[T.P[p].i].takes||1);t++)out.add(instNote(T.P[p].i,n,pri,noteForce(T.P[p],ev),t)[0]);
 return [...out]; }
/** What belongs to places long left (notes, beds, rooms, far sounds) is thrown away once all of it fills more than KEEP_MB: it is quickly
 *  rendered again. What sounds just now plays on. */
const KEEP_MB=28;
/** The themes that stay when room is made: what is wanted, the two stings, and on an expedition the fight's and the place's own. */
const musicKept=name=>[name,'win','warn',...(UI.screen==='expedition'?['battle',soundWhere().air]:[])].filter(n=>THEMES[n]);
function musicForget(name){ let mb=0; const old=[...BAKED.values()].filter(e=>e.buf&&(!e.key.startsWith('sfx|')||SND_FAR.has(e.name)));
 for(const e of old)mb+=e.buf.length*e.buf.numberOfChannels*4/1e6;
 if(mb<KEEP_MB)return; const A=AIR[soundWhere().air];
 const keep=new Set(musicKept(name).flatMap(n=>musicWarm(n)));
 const here=new Set(['space|'+A.space,...Object.keys(A.beds).map(k=>'bed|'+k)]);
 for(const e of old)if(!keep.has(e)&&!here.has(e.key))BAKED.delete(e.key); }
/** A theme on stage: every player gets a chair (loudness, place in the stereo picture, share of the reverb). */
function musicSeat(name,open=true){ const T=THEMES[name],out=AC.createGain(),wet=AC.createGain(),
 seats={}; out.connect(MIX.music.dry); wet.connect(MIX.music.wet);
 out.gain.value=wet.gain.value=T.vol||1;
 for(const p in T.P){ const P=T.P[p],g=AC.createGain(),
  w=AC.createGain(); g.gain.value=P.v; w.gain.value=P.wet||0; let end=/** @type {AudioNode} */(g);
  if(P.pan&&AC.createStereoPanner){ const n=AC.createStereoPanner(); n.pan.value=P.pan; g.connect(n); end=n; }
  end.connect(out); end.connect(w).connect(wet); seats[p]=g; }
 return {name,T,S:scoreRead(name),out,wet,seats,last:{},sec:MUS.at[name]||0,bar:0,t:0,cast:null,over:false,open:!!(open&&T.S.I)}; }
/** The life of a held note: it comes, swells to its middle and sinks again, as long as the bow or the breath lasts. */
function noteShape(p,I,v,at,end,joined){ const d=end-at,a=Math.min(joined?.09:I.swell,d*.5),b=I.breath||1,out=Math.max(at+a,end-I.rel*.3);
 p.setValueAtTime(0,at);
 if(d<1.2||b===1){ p.linearRampToValueAtTime(v,at+a); p.setValueAtTime(v,out); }
 else { p.linearRampToValueAtTime(v*(.45+.5*b),at+a); p.linearRampToValueAtTime(v,at+Math.max(a+.1,d*FR(.36,.52)));
  p.linearRampToValueAtTime(v*b,out); }
 p.setTargetAtTime(0,out,I.rel*.4); }
/** One note of the player `who`; loud = where in the phrase it lies. */
function musicNote(M,who,ev,n,t,step,loud){ const P=M.T.P[who],I=INST[P.i],t0=I.takes?(M.take=(M.take||0)+1)%I.takes:0;
 const [e,rate]=instNote(P.i,n,0,noteForce(P,ev),t0); if(!e.buf)return;
 const s=AC.createBufferSource(),g=AC.createGain(),at=Math.max(AC.currentTime,t+FR(-1,1)*I.slack),end=at+ev.hold*step,p=g.gain;
 const v=ev.v*loud*FR(.86,1.04),joined=I.join&&Math.abs(t-(M.last[who]||-9))<.06; M.last[who]=t+ev.hold*step;
 p.value=0; // a source may begin a sample before its first event: that would be a click
 s.buffer=e.buf; s.playbackRate.value=rate; if(e.loop){ s.loop=true; s.loopStart=e.loop[0]; s.loopEnd=e.loop[1]; }
 if(I.swell)noteShape(p,I,v,at,end,joined);
 else { p.setValueAtTime(v,at); p.setValueAtTime(v,end); p.setTargetAtTime(0,Math.max(at+.01,end),I.rel*.4); }
 s.connect(g).connect(M.seats[who]); s.start(at,joined?.3:0); s.stop(end+I.rel*2.4); }
/** The next bar, from its time on. */
function musicBar(M){ const T=M.T,S=M.S[M.open?'I':T.form[M.sec%T.form.length]],step=60/T.bpm/T.sub;
 if(!M.cast){ M.cast={}; for(const p in S.parts)M.cast[p]=M.open||T.P[p].p===undefined||fxRandom()<T.P[p].p; }
 // outside a fight time is not a machine's, and the last bar of a section takes its time; a section rises to its middle and sinks
 const slow=T.rest?(M.bar===S.n-1?1.06:FR(.985,1.015)):1,loud=.84+.24*Math.sin(Math.PI*(M.bar+.7)/(S.n+.4));
 for(const p in S.parts){ const P=T.P[p]; if(!M.cast[p]||(P.when&&!MUS.mood.has(P.when)))continue;
  for(const ev of S.parts[p][M.bar]||[])for(const n of ev.notes)musicNote(M,p,ev,n,M.t+ev.at*step*slow,step*slow,loud); }
 M.t+=T.bar*step*slow;
 if(++M.bar<S.n)return; M.bar=0; M.cast=null; if(M.open){ M.open=false; return; } M.sec++; if(!M.once)MUS.at[M.name]=M.sec%T.form.length;
 if(M.sec%T.form.length===0){ if(M.once)M.over=true; else if(T.rest)M.t+=FR(T.rest[0],T.rest[1]); } }
/** The heat of a fight, 0 it waits for you .. 1 a blow falls: players with `act` in the score come forward and step back with it. */
function musicHeat(M,e,t,sec){ const P=M.T.P; for(const p in P)if(P[p].act!==undefined)
 M.seats[p].gain.setTargetAtTime(P[p].v*(P[p].act+(1-P[p].act)*e),t,sec); }
/** A few times a second: base = the heat of the moment; what the last blow left of its own dies away in seconds. */
function musicCool(base){ const t=AC.currentTime; if(MUS.now)musicHeat(MUS.now,Math.max(base,MUS.push*Math.exp(-(t-MUS.pushT)/2.4)),t,.5); }
/** A blow: the music lunges with it (sfxPlay). */
function musicPush(v){ const t=AC.currentTime; MUS.push=Math.max(v,MUS.push*Math.exp(-(t-MUS.pushT)/2.4)); MUS.pushT=t;
 if(MUS.now)musicHeat(MUS.now,MUS.push,t,.12); }
/** Leave the stage within `sec` seconds. */
function musicEnd(M,sec=1.6){ if(!M)return; const t=AC.currentTime; for(const g of [M.out.gain,
 M.wet.gain]){ g.cancelScheduledValues(t); g.setTargetAtTime(0,t,sec/3); }
 setTimeout(()=>{ M.out.disconnect(); M.wet.disconnect(); },(sec+2.5)*1000); }
/** Play a theme ('' = silence). It starts once its notes are there; the same theme plays on. o: fade seconds, gap silence before it,
 *  next = the theme that may cut in any moment: its opening is made right after this one's. */
function musicTo(name,o={}){ if(MUS.want===name)return; MUS.want=name; musicForget(name);
 const fade=o.fade===undefined?1.8:o.fade; musicEnd(MUS.now,
 fade); MUS.now=null; MUS.wait=null;
 if(!name)return; if(o.fresh)delete MUS.at[name];
 for(const e of bakeLine)if(e.key.startsWith('note|'))e.pri=4; // the music of the last place can wait
 musicWarm(name,3); // its first section must be there, the rest follows
 const T=THEMES[name],first=T.form[(MUS.at[name]||0)%T.form.length],open=!!T.S.I&&MUS.place!==name;
 if(T.S.I)MUS.place=name; if(open)musicWarm(name,1,first);
 if(o.next)musicWarm(o.next,3,THEMES[o.next].form[0]);
 MUS.wait={name,open,need:musicWarm(name,1,open?'I':first),from:AC.currentTime+(o.gap||0),late:AC.currentTime+(o.gap||0)+6}; }
/** Called a few times a second: writes the bars of the next moment, brings on the theme that waited. */
function musicTick(){ if(!audible())return; const t=AC.currentTime,w=MUS.wait;
 if(w&&t>=w.from&&(t>w.late||w.need.every(e=>e.buf))){ MUS.wait=null; MUS.now=musicSeat(w.name,w.open); MUS.now.t=t+.12; }
 const M=MUS.now; if(M){ if(M.t<t-.3)M.t=t+.1; while(M.t<t+1.3)musicBar(M); } }
/** A few bars over everything at a turn of fate: 'win', 'warn'. */
function musicSting(name,duck=.25){ if(!audible()||!soundLevel('music')||!musicWarm(name,2).every(e=>e.buf))return;
 const M=/** @type {any} */(musicSeat(name)); M.sec=0; M.once=true; M.t=AC.currentTime+.05;
 const from=M.t; while(!M.over)musicBar(M);
 mixDuck(duck,Math.max(1,M.t-from-2)); setTimeout(()=>{ M.out.disconnect(); M.wet.disconnect(); },(M.t-from+6)*1000); }
