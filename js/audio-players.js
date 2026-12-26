/* The Hollow Estate · js/audio-players.js
   Builds the notes of real players from numbers (assets/snd/players.js, measured by dev/measure_sound.py): several players at once, each
   with an own tuning, vibrato and unsteady hand, the noise of bow and breath, and drums as ringing modes. Pure arithmetic: it runs in a
   worker beside the game (or here, where there is none) and hands over samples; js/audio.js keeps and plays them. Guide: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Everything named pl* also runs inside the worker, which knows nothing else: only plain arithmetic there. */
/** A small dice of its own, so that a take can be made again. */
function plDice(seed){ let a=seed>>>0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a);
 t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
/** Fourier transform in place, size a power of two. */
function plFFT(re,im){ const n=re.length;
 for(let i=1,j=0;i<n;i++){ let b=n>>1; for(;j&b;b>>=1)j^=b; j^=b; if(i<j){ let t=re[i]; re[i]=re[j]; re[j]=t; t=im[i]; im[i]=im[j];
   im[j]=t; } }
 for(let len=2;len<=n;len<<=1){ const h=len>>1,wr=Math.cos(2*Math.PI/len),wi=Math.sin(2*Math.PI/len);
  for(let i=0;i<n;i+=len){ let cr=1,ci=0; for(let k=i;k<i+h;k++){ const l=k+h,xr=re[l]*cr-im[l]*ci,xi=re[l]*ci+im[l]*cr;
   re[l]=re[k]-xr; im[l]=im[k]-xi; re[k]+=xr; im[k]+=xi; const t=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=t; } } } }
const PL_CODE='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
/** The frames of a measured note as loudness (1 = its loudest harmonic). */
function plRead(v){ return typeof v!=='string'?v:v.split('|').map(f=>Float32Array.from(f,c=>{ const q=PL_CODE.indexOf(c);
  return q>62?0:Math.pow(10,-q*1.5/20); })); }
/** Loudness of harmonics 1..count of a frame: the first 20 were kept alone, the others in groups that grow. */
function plHarmonics(f,h,k,count){ const out=new Float32Array(count+1);
 for(let i=1;i<=count;i++){ if(i<=20||h===k){ out[i]=i<=h?f[i-1]:0; continue; }
  const x=20+(h-20)*Math.log(i/20)/Math.log(k/20),a=Math.min(h-1,Math.max(20,Math.floor(x))),b=Math.min(h-1,a+1),u=x-Math.floor(x);
  out[i]=i>k?0:f[a]*(1-u)+f[b]*u; }
 return out; }
/** When which frame sounds: [seconds, frame] in order. A held note goes on through its four held moments in changing order. */
function plTimes(J,dice){ const out=J.times.map((t,i)=>[t,i]); if(!J.held)return out;
 const n=J.times.length; let was=-1; for(let t=1.1;t<J.sec+.8;t+=.55+.3*dice()){ let i; do i=Math.floor(dice()*4); while(i===was);
   was=i; out.push([t,n+i]); }
 return out; }
/** One player: waves of the moments, faded into each other, read at a pitch that lives. Adds to L and R. */
function plTone(J,frames,times,dice,L,R,pan){ const N=2048,rate=J.rate,len=L.length,count=Math.min(J.k,Math.floor(rate*.47/J.hz),900);
 const gl=Math.cos((pan+1)*Math.PI/4),gr=Math.sin((pan+1)*Math.PI/4),phase=new Float32Array(count+1).map(()=>dice()*6.2832);
 const wave=i=>{ const re=new Float64Array(N),im=new Float64Array(N),a=plHarmonics(frames[i],J.h,J.k,count);
  for(let k=1;k<=count;k++){ const v=a[k]*Math.pow(10,(dice()+dice()-1)*J.wobble/20); re[k]=v*Math.cos(phase[k]);
    im[k]=v*Math.sin(phase[k]); }
  plFFT(re,im); return re; };
 const cents=(dice()+dice()-1)*J.cents,vr=5+1.3*dice(),depth=J.vib*(.6+.7*dice()),vp=dice()*6.2832,late=J.on*dice();
   let drift=0,aim=0,ph=dice();
 let s=0,A=wave(times[0][1]),step=J.hz/rate;
 for(let n=0;n<len;n++){ const t=n/rate-late;
  if(n%32===0){ if(n%4096===0)aim=(dice()+dice()-1)*J.drift; drift+=(aim-drift)*.012;
   const c=cents+drift+depth*Math.min(1,Math.max(0,(t-.1)/.4))*Math.sin(6.2832*vr*t+vp); step=J.hz*Math.pow(2,c/1200)/rate; }
  while(s<times.length-1&&t>=times[s+1][0]){ s++; A=plTone.next&&plTone.at===s?plTone.next:wave(times[s][1]); plTone.next=null; }
  let B=null,u=0; if(s<times.length-1){ if(plTone.at!==s+1||!plTone.next){ plTone.next=wave(times[s+1][1]); plTone.at=s+1; } B=plTone.next;
   u=Math.max(0,(t-times[s][0])/(times[s+1][0]-times[s][0])); }
  ph+=step; if(ph>=1)ph-=1; const x=ph*N,i=x|0,f=x-i,j=(i+1)&(N-1); let y=A[i]+(A[j]-A[i])*f; if(B){ const z=B[i]+(B[j]-B[i])*f;
    y+=(z-y)*u; }
  if(J.trem)y*=1-J.trem*(1-Math.pow(Math.abs(Math.sin(3.1416*(vr*2.3)*t+vp)),.6)); // the bow goes to and fro
  if(t<.004)y*=t<0?0:t/.004; L[n]+=y*gl; if(R)R[n]+=y*gr; }
 plTone.next=null; plTone.at=-1; }
plTone.next=/** @type {any} */(null); plTone.at=-1;
/** Noise coloured moment by moment: `at(t)` gives the loudness of each band (edges in Hz). */
function plNoise(out,rate,edges,at,dice,gain){ const W=1024,H=256,re=new Float64Array(W),im=new Float64Array(W),n=edges.length-1;
 const win=new Float32Array(W).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/W)),band=new Int16Array(W/2+1),bins=new Float32Array(n);
 for(let b=0;b<=W/2;b++){ const f=b*rate/W; let j=-1; for(let q=0;q<n;q++)if(f>=edges[q]&&f<edges[q+1])j=q; band[b]=j; if(j>=0)bins[j]++; }
 for(let q=0;q<n;q++)if(!bins[q]){ const b=Math.max(1,Math.round(Math.sqrt(edges[q]*edges[q+1])*W/rate)); if(b<W/2){ band[b]=q;
   bins[q]=1; } }
 for(let s=-W/2;s<out.length;s+=H){ const v=at(Math.max(0,(s+W/2)/rate)); re.fill(0); im.fill(0); let any=false;
  for(let b=1;b<W/2;b++){ const q=band[b]; if(q<0||!v[q])continue; any=true;
   // a band of loudness a (as a sine wave) spread over its bins, with the overlap of the windows taken off
   const a=v[q]*Math.sqrt(1/bins[q])*Math.sqrt(-Math.log(1-dice()*.9999))*.57,p=dice()*6.2832; re[b]=a*Math.cos(p); im[b]=a*Math.sin(p); }
  if(!any)continue; plFFT(re,im); for(let i=0;i<W;i++){ const k=s+i; if(k>=0&&k<out.length)out[k]+=re[i]*win[i]*gain; } } }
/** Where player p sits, -1 left to 1 right: a section fills both sides, few sit in the middle. */
function plChair(p,J){ if(!J.wide||J.n<2)return 0; const x=p/(J.n-1)*2-1; return Math.sign(x)*Math.sqrt(Math.abs(x))*J.wide; }
/** Noise begins at full strength: without this a stroke starts with a click. */
function plSoft(x,rate){ const n=Math.floor(rate*.0025); for(let i=0;i<n;i++)x[i]*=.5-.5*Math.cos(Math.PI*i/n); }
/** A whole note of a tone player. J: see playerJob. Returns one or two channels. */
function plNote(J){ const dice=plDice(J.seed),frames=plRead(J.v),len=Math.ceil(J.sec*J.rate),L=new Float32Array(len),
  R=J.wide?new Float32Array(len):null;
 for(let p=0;p<J.n;p++)plTone(J,frames,plTimes(J,dice),dice,L,R,plChair(p,J));
 const g=1/Math.sqrt(J.n),k=R?1:Math.SQRT2; for(let i=0;i<len;i++){ L[i]*=g*k; if(R)R[i]*=g; }
 const edges=[]; for(let i=0;i<=20;i++)edges.push(70*Math.pow(12000/70,i/20));
 const T=plTimes(J,dice),now=new Float32Array(20),at=t=>{ let s=0; while(s<T.length-1&&t>=T[s+1][0])s++;
  const a=frames[T[s][1]],b=s<T.length-1?frames[T[s+1][1]]:a,u=s<T.length-1?(t-T[s][0])/(T[s+1][0]-T[s][0]):0;
  for(let i=0;i<20;i++)now[i]=(a[J.h+i]*(1-u)+b[J.h+i]*u)*(J.wide?.71:1); return now; };
 plNoise(L,J.rate,edges,at,dice,J.air); if(R)plNoise(R,J.rate,edges,at,dice,J.air);
 plSoft(L,J.rate); if(R)plSoft(R,J.rate);
 return R?[L,R]:[L]; }
/** The boom of a drum as loud at each moment as it was measured (J.b dB at J.bt seconds): modes alone would fade too early. */
function plBody(J,out){ const h=Math.floor(J.rate*.0125),g=J.bt.map((t,i)=>{ const c=Math.floor(t*J.rate); let e=0,w=0;
  for(let k=-h;k<h;k++){ const q=.5+.5*Math.cos(Math.PI*k/h); w+=q; if(c+k>=0&&c+k<out.length)e+=out[c+k]*out[c+k]*q; }
  return Math.max(-18,Math.min(22,J.b[i]-10*Math.log10(e/w+1e-9))); });
 for(let n=0,i=0;n<out.length;n++){ const t=n/J.rate; while(i<g.length-2&&t>=J.bt[i+1])i++;
  const u=Math.min(1,(t-J.bt[i])/(J.bt[i+1]-J.bt[i])); out[n]*=Math.pow(10,(g[i]+(g[i+1]-g[i])*u)/20); } }
/** A drum: its modes ring out, the noise of stick and skin on top. Each take is struck a little elsewhere. */
function plDrum(J){ const dice=plDice(J.seed),len=Math.ceil(J.sec*J.rate),out=new Float32Array(len);
 for(const [hz,db,tau] of J.m){ const f=hz*J.pitch,a=Math.pow(10,(db+(dice()-.5)*J.wobble)/20),w=2*Math.PI*f/J.rate,p=dice()*.6,
   fall=Math.exp(-1/(tau*J.rate));
  let v=a; for(let n=0;n<len;n++){ const t=n/J.rate; out[n]+=v*Math.sin(w*n+p+f*J.skin*(1-Math.exp(-t/.03)))*(n<90?n/90:1); v*=fall;
    if(v<1e-5)break; } }
 plBody(J,out); const frames=plRead(J.v),edges=[]; for(let i=0;i<=16;i++)edges.push(150*Math.pow(80,i/16));
 const T=J.times,now=new Float32Array(16); plNoise(out,J.rate,edges,t=>{ let s=0; while(s<T.length-1&&t>=T[s+1])s++;
  const b=Math.min(s+1,T.length-1),u=b>s?(t-T[s])/(T[b]-T[s]):1; for(let i=0;i<16;i++)now[i]=frames[s][i]*(1-u)+(b>s?frames[b][i]*u:0);
    return now; },dice,J.air);
 plSoft(out,J.rate); const end=Math.min(len,Math.floor(.3*J.rate)); for(let i=0;i<end;i++)out[len-1-i]*=i/end; return [out]; }
/** A room, for the reverb: first the walls one by one, then a tail in which the highs die before the lows. Below 250 Hz both ears hear
 *  the same, above it each its own. J: sec, rt = seconds until [lows, middle, highs] are gone, walls = [seconds, loudness]. */
function plRoom(J){ const len=Math.ceil(J.sec*J.rate),out=[new Float32Array(len),new Float32Array(len)],dice=plDice(J.seed);
 const part=(to,edges)=>{ const n=edges.length-1,now=new Float32Array(n),f=edges.slice(1).map((e,i)=>Math.sqrt(e*edges[i]));
  const rt=f.map(x=>{ const u=Math.log(x/180)/Math.log(6000/180),q=Math.min(1,Math.max(0,u))*2,[a,b,c]=J.rt;
   return q<1?a+(b-a)*q:b+(c-b)*(q-1); });
  const base=f.map((x,i)=>Math.sqrt(edges[i+1]-edges[i])*Math.pow(x/500,-.35)*.02);
  plNoise(to,J.rate,edges,t=>{ for(let i=0;i<n;i++)
    now[i]=t<.012?0:base[i]*Math.pow(10,-3*t/rt[i])*Math.min(1,(t-.01)/.05); return now; },dice,1); };
 part(out[0],[45,90,160,250]); out[1].set(out[0]);
 for(const o of out)part(o,[250,400,640,1000,1600,2500,4000,6300,10000,14000]);
 for(const [t,v] of J.walls)for(const o of out){ // the further the wall, the duller
  const at=Math.floor(t*(1+(dice()-.5)*.12)*J.rate),s=(dice()<.5?-1:1)*v,n=Math.floor(J.rate*(.0004+t*.004));
  for(let i=0;i<n*2;i++)if(at+i<len)o[at+i]+=s*Math.sin(Math.PI*(i+.5)/(2*n))/Math.sqrt(n)*(.6+.8*dice()); }
 return out; }
/** The vowel of a choir as frames: a voice is a buzz shaped by the mouth. Formants [Hz, dB, width] as published for singers. */
function plVoice(hz,low,dice){ const F=low?[[400,0,55],[780,-9,90],[2500,-17,130],[2750,-17,150],[3000,-30,150]]
  :[[450,0,60],[810,-8,95],[2830,-17,140],[3500,-27,160],[4900,-46,200]],k=Math.min(110,Math.floor(9000/hz)),out=[];
 for(let q=0;q<12;q++){ const open=1+(dice()-.5)*.09,f=new Float32Array(k+20),amp=x=>{ let a=0;
   for(const [c,db,w] of F)a+=Math.pow(10,db/20)/Math.sqrt(1+Math.pow((x-c*open)/w,2)); return a; };
  let top=0; for(let i=0;i<k;i++){ f[i]=amp(hz*(i+1))*Math.pow(i+1,-.55)+(i<2?.12/(i+1):0); top=Math.max(top,f[i]); }
  for(let i=0;i<k;i++)f[i]/=top;
  for(let i=0;i<20;i++){ const x=70*Math.pow(12000/70,(i+.5)/20); f[k+i]=x<300?0:.02*amp(x)+.0035; } // breath
  out.push(f); }
 return {k,h:k,v:out}; }

/* ---- From here on: the game's side ---- */
/** Which measured player takes a note, by its pitch, and how many of them there are. n players, cents and drift = how far apart they
 *  tune, vib = depth of the vibrato, on = seconds between the first and the last to begin, air = bow or breath. */
const PLAYER=/** @type {Record<string,any>} */({
 cello:{n:7,cents:9,drift:7,vib:10,on:.03,air:1},viola:{n:6,cents:9,drift:7,vib:10,on:.03,air:1},
 violins:{n:8,cents:9,drift:7,vib:12,on:.03,air:1},bass:{n:3,cents:5,drift:4,vib:5,on:.03,air:1},
 violin:{n:1,cents:2,drift:5,vib:14,on:0,air:1},horn:{n:1,cents:2,drift:5,vib:2,on:0,air:1},
 flute:{n:1,cents:2,drift:4,vib:5,on:0,air:1},organ:{n:1,cents:1,drift:.5,vib:0,on:0,air:1},pedal:{n:1,cents:1,drift:.5,vib:0,on:0,air:1},
 celloHit:{n:7,cents:9,drift:4,vib:0,on:.012,air:1},bassHit:{n:2,cents:4,drift:3,vib:0,on:.01,air:1},
 choir:{n:12,cents:14,drift:16,vib:38,on:.06,air:1}});
/** What to build for the note m (midi) of `who`: strength d (0 soft, 1 hard), take t; sec, wide = how far the players sit apart. */
function playerJob(who,m,o={}){ const hz=440*Math.pow(2,(m-69)/12),seed=Math.floor(fxRandom()*1e9),P=PLAYER[who],T=PLAYERS.tones[who];
 const base={hz,seed,rate:24000,sec:4.25,wide:0,wobble:2.5,held:true,times:PLAYERS.held,...P,...o};
 if(who==='choir')return {...base,...plVoice(hz,m<57,plDice(seed)),times:[0,.1,.2,.3,.45,.6,.8,1]};
 const most=Math.max(...T.notes.map(e=>e.d)),near=e=>Math.abs(e.m-m)+(e.d===Math.min(most,o.d||0)?0:40)+(e.t===(o.t||0)?0:20);
 const e=T.notes.reduce((a,b)=>near(b)<near(a)?b:a);
 return {...base,held:T.held,times:T.held?PLAYERS.held:PLAYERS.struck.slice(0,e.v.split('|').length),k:e.k,h:e.h,v:e.v}; }
function drumJob(kind,o={}){ const e=PLAYERS.drums[kind][o.d||0];
 return {drum:true,m:e.m,v:e.v,b:e.b,bt:PLAYERS.body,times:[0,.006,.012,.02,.03,.045,.065,.1,.15,.22,.35,.6,1],
  sec:2.8,rate:24000,seed:Math.floor(fxRandom()*1e9),
  pitch:1,wobble:3,air:1,skin:.0026,...o}; }
/** A struck thing (bell, iron, wood, glass: PLAYERS.things), another take each time. */
function thingJob(kind){ const e=PLAYERS.things[kind]; return {drum:true,m:e.m,v:e.v,b:e.b,bt:PLAYERS.body,
 times:[0,.006,.012,.02,.03,.045,.065,.1,.15,.22,.35,.6,1],sec:e.s,rate:24000,seed:Math.floor(fxRandom()*1e9),pitch:1,wobble:4,air:1,
   skin:0}; }
/** The worker with everything named pl*; null = none can be had here, then the game does it itself. @type {any} */ let _plWorker;
/** @type {Map<number,(r:any)=>void>} */ const _plWait=new Map(); let _plId=0;
function playerWorker(){ if(_plWorker!==undefined)return _plWorker; _plWorker=null;
 try{ const tools=[plDice,plFFT,plRead,plHarmonics,plTimes,plTone,plNoise,plChair,plSoft,plNote,
   plBody,plDrum,plRoom].join('\n');
  const src=`${tools}\nplTone.next=null; plTone.at=-1; const PL_CODE='${PL_CODE}';
   onmessage=e=>{ const J=e.data.J,r=J.drum?plDrum(J):J.walls?plRoom(J):plNote(J); postMessage({id:e.data.id,r},r.map(x=>x.buffer)); };`;
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),w=new Worker(url); _plWorker=w;
  w.onmessage=e=>{ const f=_plWait.get(e.data.id); _plWait.delete(e.data.id); if(f)f(e.data.r); };
  w.onerror=()=>{ _plWorker=null; for(const f of _plWait.values())f(null); _plWait.clear(); }; // what waited is made here instead
 }catch(e){ _plWorker=null; }
 return _plWorker; }
/** Have it built: a promise of an AudioBuffer. */
async function playerAsk(J){ const w=playerWorker(); let r=null;
 if(w)r=await new Promise(ok=>{ const id=++_plId; _plWait.set(id,ok); w.postMessage({id,J}); });
 if(!r)r=J.drum?plDrum(J):J.walls?plRoom(J):plNote(J);
 const b=AC.createBuffer(r.length,r[0].length,J.rate); r.forEach((x,c)=>b.copyToChannel(x,c)); return b; }
