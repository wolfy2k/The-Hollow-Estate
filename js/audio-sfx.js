/* The Hollow Estate · js/audio-sfx.js
   Every effect of the game: a recipe per sound (SND, rendered once by the bakery of audio.js, a few variants each) and SFX, what the
   game calls. SFX.hit(pan): pan -1..1 is where on the stage it happens (panAt, js/scene-fx.js). Pitched sounds are in D, like the
   music. How to add one and how to hear it: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- What things are made of: partials [ratio, loudness, share of the ring] ---- */
const P_BELL=[[.5,.5,1],[1,.8,.8],[1.183,.6,.6],[1.506,.4,.5],[2,1,.45],[2.51,.25,.3],[2.66,.2,.3],[3.01,.3,.25],[4.1,.15,.15]];
/** n grains of noise within d seconds: crunching snow, grit, crumbling ice. */
const sndGrains=(B,t,d,n,lo,hi,v)=>{ for(let i=0;i<n;i++)B.hiss(t+d*Math.pow(fxRandom(),1.4),FR(.012,.035),FR(lo,hi),{q:1.6,v:v*FR(.4,
 1),a:.001}); };
const sndBubbles=(B,t,d,n,lo,hi,v)=>{ for(let i=0;i<n;i++){ const f=FR(lo,hi); B.ton(t+FR(0,d),f,FR(.05,.11),{to:f*FR(1.6,2.4),
 v:v*FR(.4,1),a:.008}); } };

/** name: {n variants, d length, v loudness, wet share of the reverb, r pitch spread, duck [music level, seconds], 
 *  make(bench,variant,parts), with(variant) = notes of measured players it is made of [instrument, pitch, hard, take] (INST)} */
const SND={
 /* the hand */
 click:{n:3,d:.16,v:.108,wet:.05,r:.04,with:()=>[['thing','click'],['thing','log']],make:(B,i,[c,l])=>{
   B.play(c,0,.11,{v:.8,rate:.58+i*.05,lp:2400});
  B.play(l,0,.13,{v:.4,rate:2.1+i*.12,lp:1200}); }},
 coin:{n:3,d:.6,v:.128,wet:.12,r:.04,with:()=>[['thing','triangle'],['thing','cymbal']],make:(B,i,[t,c])=>{
   for(let k=0;k<5;k++){ const at=k*.055+FR(0,.03);
  B.play(t,at,FR(.12,.24),{v:.6-k*.08,rate:FR(.4,.62)}); B.play(c,at,.05,{v:.25,rate:1.3,from:.035}); } }},
 hammer:{n:3,d:.4,v:.252,wet:.3,r:.05,with:()=>[['thing','log'],['thing','iron'],['thing','click']],make:(B,i,[l,f,c])=>{
   B.play(l,0,.3,{v:1,rate:1.15+i*.06});
  B.play(c,0,.12,{v:.5,rate:.5}); B.play(f,.002,.12,{v:.22,rate:1.25}); }},
 sparkle:{n:2,d:1.6,v:.088,wet:.4,r:0,with:()=>[['thing','glock']],make:(B,i,[g])=>{
   [.561,.749,.944,1.122].forEach((r,k)=>B.play(g,k*.08,1.5-k*.09,
  {v:.6-k*.06,rate:r,a:.002})); }},
 /* the fight */
 hit:{n:4,d:.55,v:.564,wet:.14,r:.08,with:i=>[['drum','o',1,i%2],['drum','x',0,i%2]],make:(B,i,[o,x])=>{
  B.play(o,0,.26,{v:.9,rate:1.05+i*.07,lp:2600}); B.play(x,0,.4,{v:.55,rate:1.5}); B.hiss(0,.05,1300+i*200,{q:.7,v:.4,a:.002});
  B.hiss(.008,.16,1500,{type:'lowpass',to:400,v:.3}); sndGrains(B,.02,.14,7,600,2000,.16); }},
 crit:{n:2,d:1.3,v:.698,wet:.28,r:.04,duck:[.55,.35],with:i=>[['drum','x',1,i],['drum','o',1,i],['stac',38,1,i],
  ['thing','iron']],make:(B,i,[x,o,s,f])=>{
  B.play(x,0,1.1,{v:1,rate:1.08}); B.play(o,.012,.3,{v:.6,rate:.95}); B.play(s,0,.8,{v:.5}); B.hiss(0,.08,2400,{q:.6,v:.4,to:800,a:.002});
  B.play(f,.004,.8,{v:.28,rate:.8}); sndGrains(B,.03,.3,14,800,3400,.18); }},
 miss:{n:3,d:.32,v:.116,wet:.1,r:.12,make:B=>{ B.hiss(0,.26,700,{to:2700,bend:.13,q:1.6,v:.5,a:.09}); B.hiss(.1,.18,2300,{to:700,q:1.4,
  v:.3,a:.03}); }},
 whoosh:{n:3,d:.4,v:.135,wet:.1,r:.12,make:B=>{ B.hiss(0,.34,380,{to:1900,bend:.2,q:1.2,v:.6,a:.13}); B.hiss(.06,.28,150,{type:'lowpass',
  to:500,v:.5,a:.1}); }},
 slash:{n:4,d:.5,v:.189,wet:.15,r:.1,with:()=>[['thing','blade']],make:(B,i,[m])=>{ B.hiss(0,.13,900,{to:4200,bend:.08,q:.9,v:.7,a:.03});
  B.hiss(.05,.18,3800,{to:1100,q:.8,v:.32,a:.012}); B.hiss(.01,.14,320,{to:700,q:.9,v:.4,a:.04});
  B.play(m,.05,.4,{v:.16,rate:1.7+i*.14,a:.012}); }},
 block:{n:3,d:.9,v:.440,wet:.2,r:.06,with:i=>[['thing','blade'],['thing','iron'],['drum','o',1,i%2]],make:(B,i,[m,f,o])=>{
  B.play(m,0,.8,{v:.6,rate:.95+i*.08}); B.play(f,0,.5,{v:.5,rate:.85}); B.play(o,0,.3,{v:.7,rate:1.15,lp:2600});
  sndGrains(B,.01,.08,4,1500,3500,.1); }},
 bolt:{n:3,d:.5,v:.336,wet:.15,r:.08,with:i=>[['stac',45,1,i%2],['thing','click']],make:(B,i,[s,c])=>{ B.play(s,0,.2,{v:.9,rate:1.3});
  B.play(c,0,.12,{v:.6,rate:.6}); B.hiss(.02,.32,2600,{to:1300,q:1.6,v:.22,a:.05}); }},
 flask:{n:3,d:.8,v:.126,wet:.2,r:.1,with:()=>[['thing','glass']],make:(B,i,[g])=>{ B.hiss(0,.3,500,{to:1700,bend:.2,q:1.1,v:.4,a:.1});
  B.play(g,.02,.2,{v:.35,rate:1.25}); sndBubbles(B,.05,.4,9,280,700,.14); }},
 ice:{n:3,d:1.1,v:.205,wet:.35,r:.08,with:()=>[['thing','glass'],['thing','glock']],make:(B,i,[g,k])=>{
   B.play(g,0,.9,{v:.8,rate:.5+i*.06});
  B.play(g,.09,.6,{v:.3,rate:.8}); B.play(k,.01,.7,{v:.5,rate:1.1+i*.13}); sndGrains(B,.05,.35,14,1700,5000,.14); }},
 orb:{n:2,d:.9,v:.244,wet:.4,r:.08,with:()=>[['choir',50,0]],make:(B,i,[c])=>{
   B.play(c,0,.8,{v:.7,rate:1,to:1.9,bend:.6,a:.16,from:.5,lp:1800});
  B.ton(0,73,.6,{v:.4,to:110,a:.1}); B.hiss(0,.6,450,{to:1700,q:1.2,v:.3,a:.2}); }},
 wave:{n:2,d:1.1,v:.157,wet:.6,r:.06,make:B=>{ sndVoice(B,0,466,.95,[[700,1,5],[1150,.7,6],[2700,.3,6]],{to:370,v:.4,a:.12,vib:[7,55],
  air:.3}); }},
 cast:{n:2,d:1.6,v:.124,wet:.5,r:0,with:()=>[['choir',62,0],['choir',69,0],['thing','glock']],make:(B,i,[a,b,g])=>{
  B.play(a,0,1.5,{v:.55,a:.25,from:.4}); B.play(b,.04,1.5,{v:.45,a:.3,from:.4}); B.play(g,.1,1.3,{v:.16,rate:i?1.122:.749}); }},
 heal:{n:2,d:2.2,v:.137,wet:.5,r:0,with:()=>[['choir',62,0],['choir',66,0],['thing','glock']],make:(B,i,[a,b,g])=>{
  B.play(a,0,2.1,{v:.4,a:.5,from:.3,lp:2200}); B.play(b,.1,2,{v:.3,a:.6,from:.3,lp:2200});
  [.375,.472,.561,.749,i?.944:1.122].forEach((r,k)=>B.play(g,k*.1,1.6,{v:.5-k*.05,rate:r,a:.004})); }},
 stun:{n:2,d:1.4,v:.354,wet:.3,r:.05,with:i=>[['drum','o',1,i],['drum','x',0,i],['thing','iron']],make:(B,i,[o,x,f])=>{
   B.play(o,0,.3,{v:.8,rate:.9,lp:1800});
  B.play(x,0,.9,{v:.7,rate:1.2}); B.play(f,.004,1,{v:.25,rate:.5}); }},
 blight:{n:2,d:.9,v:.138,wet:.2,r:.08,make:B=>{ sndBubbles(B,0,.6,14,170,520,.3); B.hiss(0,.7,2100,{to:900,q:1.4,v:.12,a:.12}); }},
 bleed:{n:3,d:.5,v:.202,wet:.1,r:.1,with:i=>[['drum','o',0,i%2]],make:(B,i,[o])=>{ B.play(o,0,.16,{v:.6,rate:1.3,lp:900});
  B.hiss(0,.14,1300,{to:420,q:1.4,v:.45,a:.004}); sndBubbles(B,.05,.22,6,240,520,.25); }},
 fall:{n:3,d:1.6,v:.471,wet:.35,r:.06,with:i=>[['drum','x',1,i%2],['drum','x',0,i%2]],make:(B,i,[h,x])=>{
  B.play(h,.1,.8,{v:1,rate:1.25,lp:900});
  B.play(x,.27+i*.03,.7,{v:.6,rate:1.5,lp:700}); B.hiss(0,1,900,{to:240,q:.9,v:.22,a:.15}); sndGrains(B,.12,.7,16,700,3200,.13); }},
 death:{n:2,d:3.2,v:.553,wet:.5,r:.02,duck:[.25,1.8],with:i=>[['drum','x',1,i],['choir',50,0],['bass',38,1]],make:(B,i,[x,c,b])=>{
  B.play(x,0,2.2,{v:1,rate:.9}); B.play(c,.05,2.9,{v:.6,a:.4,hold:.5,to:.8,rate:1,lp:1800}); B.play(b,0,2.6,{v:.6,a:.05,hold:.4,to:.84});
  B.hiss(.1,1.5,700,{to:220,q:1,v:.1,a:.4}); }},
 heart:{n:1,d:.7,v:.42,wet:0,r:.02,with:()=>[['drum','x',0]],make:(B,i,[x])=>{ B.play(x,0,.26,{v:1,rate:1.05,lp:190});
  B.play(x,.21,.24,{v:.65,rate:.9,lp:160});
  for(const [t,v] of [[0,.3],[.21,.18]])B.play(x,t,.1,{v,rate:2.6,lp:900,a:.01}); // for small speakers, which have no lows
  B.ton(0,66,.16,{v:.35,to:42,a:.008}); B.ton(.21,58,.14,{v:.22,to:38,a:.008}); }},
 /* the mind */
 stress:{n:3,d:1.7,v:.149,wet:.45,r:.03,with:i=>[['trem',57,0],['trem',[58,63,56][i],0]],
  make:(B,i,[a,b])=>{
  B.play(a,0,1.6,{v:.6,a:.5,from:.5,lp:2200}); B.play(b,.05,1.5,{v:.5,a:.6,from:.7,to:1.03,lp:2000});
  for(let k=0;k<3;k++)B.hiss(.1+k*.22,.3,FR(900,1700),{q:1.6,v:.12,a:.12}); }},
 sting:{n:2,d:2.6,v:.476,wet:.5,r:.02,duck:[.3,1.4],with:i=>[['drum','x',1,i],['stac',38,1,i],['trem',62,0],['trem',68,0],
  ['trem',57,0]],make:(B,i,[x,s,...t])=>{ B.play(x,0,2,{v:1}); B.play(s,0,.8,{v:.7}); 
  t.forEach((b,k)=>B.play(b,k*.02,2.4,{v:.42,a:.05,hold:.3,from:.6,lp:2800})); }},
 virtue:{n:1,d:3.6,v:.173,wet:.6,r:0,duck:[.35,1.8],with:()=>[['choir',62,0],['choir',66,0],['choir',69,0],['horn',62,0],
  ['thing','glock']],make:(B,i,[a,b,c,h,g])=>{ [a,b,c].forEach((x,k)=>B.play(x,k*.16,3.3-k*.16,{v:.5,a:.35,hold:1.2,from:.3}));
  B.play(h,.48,2.9,{v:.35,a:.1,hold:1.1});
  [.375,.472,.561].forEach((r,k)=>B.play(g,k*.16,1.8,{v:.2,rate:r,a:.004})); }},
 omen:{n:2,d:2.2,v:.189,wet:.55,r:.03,with:i=>[['trem',38,1],['trem',44,0],['drum','x',0,i]],make:(B,i,[a,b,x])=>{
  B.play(a,0,2.1,{v:.8,a:1.5,from:.4}); B.play(b,.1,2,{v:.6,a:1.5,from:.6,to:1.04}); 
  [0,.42,.76,1.04,1.26,1.43].forEach((t,k)=>B.play(x,t,.7,{v:.2+k*.1,rate:1+k*.03}));
  B.hiss(0,1.9,300,{to:1500,bend:1.5,q:1.2,v:.1,a:1.4}); }},
 roar:{n:2,d:2.4,v:.36,wet:.5,r:.05,duck:[.35,1.2],with:i=>[['drum','x',1,i]],make:(B,i,[x])=>{
  sndVoice(B,0,78,1.9,[[340,1,2.5,460],[760,.8,3,620],[1500,.35,3,1150]],{to:47,bend:1.7,v:.6,a:.12,rough:420,dets:[-14,0,11],air:.8});
  B.play(x,0,1.8,{v:.7,rate:.85}); B.hiss(0,1.4,500,{to:180,q:.7,v:.25,a:.12}); }},
 /* the foes: beasts, ghosts, things of wood, of water, and those who were people */
 growl:{n:3,d:.8,v:.241,wet:.2,r:.12,make:(B,i)=>{ sndVoice(B,0,88+i*9,.66,[[400,1,3,560],[1000,.7,4,850],[2200,.2,4]],{to:66,v:.5,a:.07,
  rough:520,dets:[-12,9],air:.8}); }},
 wail:{n:3,d:1.4,v:.137,wet:.7,r:.1,make:(B,i)=>{ sndVoice(B,0,[440,523,392][i],1.25,[[560,1,4,700],[1150,.5,5,1350],[2900,.2,5]],
  {to:[330,415,294][i],v:.35,a:.3,vib:[5.4,34],rough:45,dets:[-9,0,8],air:.9}); }},
 clack:{n:3,d:.6,v:.137,wet:.25,r:.1,with:()=>[['thing','claves'],['thing','logHi']],make:(B,i,[c,l])=>{
   for(const t of [0,.07,.17,.24].slice(i%2)){ const at=t+FR(0,.02);
  B.play(c,at,.12,{v:.5,rate:FR(.42,.62)}); B.play(l,at,.12,{v:.4,rate:FR(1.5,2.2)}); } }},
 gurgle:{n:2,d:.9,v:.135,wet:.25,r:.1,make:B=>{ sndBubbles(B,0,.6,18,110,330,.35); sndVoice(B,0,70,.7,[[330,1,4],[700,.4,5]],{v:.25,a:.1,
  vib:[13,120]}); }},
 grunt:{n:4,d:.5,v:.277,wet:.2,r:.1,make:(B,i)=>{ sndVoice(B,0,112+i*7,.3+i*.03,[[430,1,3.5,600],[950,.6,4,1100],[2500,.15,5]],
   {to:78,v:.5,
  a:.025,rough:190,dets:[-5,6],air:1}); B.hiss(0,.08,700,{q:1,v:.25,a:.01}); }},
 /* the way */
 snow:{n:6,d:.32,v:.068,wet:.05,r:.12,make:B=>{ // heel, then toe: the crust breaks in many tiny cracks and is pressed together
  for(const [t,n,v] of [[0,26,.5],[.11,16,.32]]){ for(let i=0;i<n;i++)B.hiss(t+.09*Math.pow(fxRandom(),1.3),FR(.004,.016),FR(900,4200),
   {q:1.1,v:v*FR(.3,1),a:.0008}); B.hiss(t,.1,420,{to:260,q:.7,v:v*.5,a:.012}); } B.ton(0,84,.07,{v:.16,to:58,a:.006}); }},
 board:{n:6,d:.42,v:.131,wet:.3,r:.1,with:()=>[['thing','log'],['thing','click']],make:(B,i,[l,c])=>{
   B.play(l,0,.22,{v:1,rate:.62+i*.04,lp:900});
  B.play(l,.1,.16,{v:.35,rate:.85,lp:700}); B.play(c,0,.06,{v:.12,rate:.45,lp:1800}); if(i>3)sndCreak(B,.05,.22,38,58,.12,c,l); }},
 stone:{n:6,d:.3,v:.112,wet:.35,r:.1,with:()=>[['thing','click'],['thing','claves']],make:(B,i,[c,k])=>{
   B.play(c,0,.08,{v:.8,rate:.4+i*.03,lp:1900});
  B.play(k,.004,.05,{v:.18,rate:.5}); B.ton(0,105,.06,{v:.35,to:62,a:.003}); sndGrains(B,.01,.16,12,1500,4600,.16); }},
 creak:{n:4,d:1.2,v:.104,wet:.4,r:.12,with:()=>[['thing','click'],['thing','log']],make:(B,i,[c,l])=>{
   sndCreak(B,0,FR(.65,1),i%2?17:34,i%2?46:15,.8,c,l); }},
 door:{n:2,d:1.8,v:.327,wet:.55,r:.06,with:i=>[['thing','iron'],['thing','click'],['thing','log'],['drum','x',0,i]],
   make:(B,i,[f,c,l,x])=>{
  B.play(f,0,.14,{v:.3,rate:1.3,lp:3500}); B.play(c,.05,.1,{v:.4,rate:.5}); sndCreak(B,.12,.7,16,40,.45,c,l);
  B.play(x,.86,.8,{v:1,rate:1.5,lp:700}); B.play(l,.86,.4,{v:.8,rate:.55}); B.play(f,.88,.2,{v:.16,rate:1.1}); }},
 trap:{n:2,d:1.2,v:.582,wet:.3,r:.05,duck:[.5,.5],with:i=>[['thing','iron'],['thing','blade'],['drum','o',1,i],['thing','triangle']],
  make:(B,i,[f,m,o,t])=>{ B.play(m,0,.8,{v:.8,rate:1.2}); B.play(f,0,.5,{v:.8,rate:.95}); B.play(o,.01,.3,{v:.8});
  for(let k=0;k<8;k++)B.play(k%2?f:t,.14+k*.06+FR(0,.03),.1,{v:.22*(1-k*.1),rate:k%2?FR(1.6,2.1):FR(.4,.55)}); }},
 flame:{n:2,d:1.1,v:.19,wet:.15,r:.08,make:B=>{ B.hiss(0,.9,180,{type:'lowpass',to:900,bend:.18,v:.8,a:.12}); B.hiss(.05,.7,1700,{to:500,
  q:.7,v:.22,a:.08});
  for(let i=0;i<7;i++)B.hiss(FR(.15,.8),.012,FR(1800,4200),{v:.3}); }},
 /* what changes in a fight beside the blows, and in the hero whose turn it is */
 turn:{n:2,d:.5,v:.06,wet:.3,r:.02,with:()=>[['thing','log'],['thing','tube']],make:(B,i,[l,t])=>{
  B.play(l,0,.2,{v:.7,rate:.8+i*.05,lp:900});
  B.play(t,.01,.45,{v:.18,rate:.561,a:.01}); }},
 brace:{n:2,d:1,v:.2,wet:.25,r:.05,with:i=>[['thing','iron'],['drum','o',0,i],['thing','log']],make:(B,i,[f,o,l])=>{
  B.play(l,0,.25,{v:.8,rate:.7}); B.play(o,.05,.3,{v:.8,rate:1.1,lp:1600}); B.play(f,.05,.9,{v:.22,rate:.62+i*.05,lp:3000}); }},
 calm:{n:2,d:1.8,v:.1,wet:.5,r:0,with:()=>[['choir',57,0],['choir',62,0]],make:(B,i,[a,b])=>{ B.play(a,0,1.7,{v:.5,a:.45,from:.3,lp:1600});
  B.play(b,.15,1.5,{v:.3,a:.5,from:.3,lp:1600}); B.hiss(0,.9,900,{to:450,q:.8,v:.12,a:.3}); }},
 mark:{n:2,d:.9,v:.12,wet:.35,r:.03,with:i=>[['thing','triangle'],['drum','o',0,i]],make:(B,i,[t,o])=>{
  B.play(o,0,.2,{v:.7,rate:1.4,lp:1800}); for(const [at,v] of [[0,.4],[.11,.6]])B.play(t,at,.7,{v,rate:.5+i*.03,lp:5000}); }},
 hex:{n:2,d:1.3,v:.13,wet:.45,r:.04,with:()=>[['choir',50,0],['choir',56,0]],make:(B,i,[a,b])=>{
  B.play(a,0,1.2,{v:.5,a:.12,to:.79,from:.4,lp:1500}); B.play(b,.03,1.1,{v:.35,a:.14,to:.75,from:.4,lp:1500});
  B.hiss(0,.9,1400,{to:380,q:1.3,v:.16,a:.1}); }},
 drag:{n:3,d:.7,v:.16,wet:.15,r:.1,with:i=>[['drum','o',0,i%2]],make:(B,i,[o])=>{ B.play(o,.36,.25,{v:.6,rate:.95,lp:900});
  B.hiss(0,.42,480,{to:900,q:.8,v:.4,a:.06}); sndGrains(B,0,.45,26,700,2800,.2); }},
 open:{n:2,d:1.8,v:.28,wet:.4,r:0,duck:[.5,.6],with:i=>[['thing','blade'],['thing','tube'],['drum','x',0,i],['thing','glass']],
  make:(B,i,[m,t,x,g])=>{ B.play(x,0,.7,{v:.8,rate:1.2}); B.play(g,.01,.5,{v:.35,rate:.7}); B.play(m,.02,1,{v:.35,rate:1.1});
  B.play(t,.05,1.7,{v:.4,rate:1.122}); }},
 saved:{n:1,d:2.6,v:.15,wet:.55,r:0,duck:[.45,1],with:()=>[['choir',62,0],['choir',69,0],['thing','glock'],['drum','x',0]],
  make:(B,i,[a,b,g,x])=>{ B.play(x,0,.5,{v:.5,lp:260}); B.play(a,.05,2.4,{v:.5,a:.2,hold:.7,from:.3}); B.play(b,.2,2.3,{v:.45,a:.25,hold:.6,
  from:.3}); [.375,.561,.749].forEach((r,k)=>B.play(g,.1+k*.11,1.6,{v:.3,rate:r,a:.004})); }},
 /* the pack: linen, a cork, bread, paper, a rocket, and what cannot be done */
 cloth:{n:2,d:.8,v:.1,wet:.1,r:.06,make:B=>{ for(const [t,d] of [[0,.2],[.34,.13],[.54,.13]]){ B.hiss(t,d,1500,{to:2600,q:.9,v:.3,a:.03});
  for(let k=0;k<22;k++)B.hiss(t+d*k/22+FR(0,.004),FR(.004,.01),FR(1500,4200),{q:1.3,v:FR(.2,.6),a:.0008}); } }},
 drink:{n:2,d:1.1,v:.12,wet:.12,r:.06,with:()=>[['thing','glass'],['thing','log']],make:(B,i,[g,l])=>{ B.play(l,0,.08,{v:.8,rate:2.6});
  B.hiss(0,.05,900,{q:1.5,v:.3,a:.002}); for(const t of [.26,.47,.68])B.ton(t,FR(190,230),.12,{to:FR(330,390),v:.4,a:.015});
  sndBubbles(B,.24,.5,6,300,560,.1); B.play(g,.92,.12,{v:.2,rate:.8}); }},
 eat:{n:2,d:1.2,v:.19,wet:.12,r:.06,with:()=>[['thing','log']],make:(B,i,[l])=>{ for(const [t,v] of [[0,.55],[.34,.35],[.6,.28]])
  for(let k=0;k<16;k++)B.hiss(t+.13*Math.pow(fxRandom(),1.2),FR(.006,.02),FR(700,2600),{q:1.2,v:v*FR(.3,1),a:.001});
  B.play(l,.95,.2,{v:.7,rate:1.2,lp:1500}); }},
 page:{n:3,d:.6,v:.075,wet:.1,r:.08,make:B=>{ B.hiss(0,.26,1700,{to:3400,q:.8,v:.4,a:.09}); B.hiss(.25,.2,2700,{to:1300,q:.8,v:.3,a:.03});
  sndGrains(B,.02,.42,18,1600,4400,.22); B.hiss(.4,.08,420,{q:.8,v:.4,a:.006}); }},
 deny:{n:2,d:.3,v:.08,wet:.08,r:.03,with:()=>[['thing','log']],make:(B,i,[l])=>{ B.play(l,0,.13,{v:.9,rate:.95,lp:1300});
  B.play(l,.1,.16,{v:.7,rate:.8,lp:1100}); }},
 flare:{n:1,d:3,v:.24,wet:.6,r:.02,duck:[.5,1],with:()=>[['drum','x',0]],make:(B,i,[x])=>{ B.hiss(0,.25,1200,{q:.7,v:.5,a:.01});
  B.hiss(.05,1.1,900,{to:3400,bend:.9,q:1.8,v:.4,a:.08}); B.play(x,1.15,1.2,{v:1,rate:1.7,lp:1500}); B.hiss(1.15,.7,1300,{to:400,q:.6,v:.35,
  a:.004}); for(let k=0;k<40;k++)B.hiss(1.2+1.6*Math.pow(fxRandom(),1.5),FR(.006,.02),FR(1500,4600),{q:1.4,v:FR(.05,.22),a:.001}); }},
 find:{n:2,d:1.6,v:.11,wet:.4,r:0,with:()=>[['thing','tube'],['thing','triangle'],['thing','log']],make:(B,i,[t,k,l])=>{
  B.play(l,0,.15,{v:.4,rate:1.3,lp:1500}); B.play(t,.05,1.5,{v:.5,rate:1.122}); B.play(t,.22,1.3,{v:.4,rate:i?1.683:1.498});
  B.play(k,.05,.4,{v:.12,rate:.5}); }},
 /* the light sinks, the storm comes, the party runs, the carriage takes it home */
 gutter:{n:2,d:1.5,v:.13,wet:.3,r:.06,make:B=>{ for(const [t,v] of [[0,.5],[.23,.4],[.5,.28],[.7,.18]])
  B.hiss(t,.24,700,{type:'lowpass',to:220,v,a:.03}); B.hiss(.8,.6,2600,{to:1500,q:1,v:.1,a:.08}); sndGrains(B,0,.9,8,1800,4000,.16); }},
 gust:{n:2,d:2.8,v:.18,wet:.4,r:.06,duck:[.55,1],make:B=>{ B.hiss(0,2.7,220,{type:'lowpass',to:900,bend:1,v:.7,a:.9});
  B.hiss(.2,2.3,420,{to:1300,bend:.9,q:1.6,v:.4,a:.8}); B.hiss(.5,1.9,2200,{to:3200,q:.7,v:.1,a:.7}); }},
 run:{n:2,d:1.7,v:.17,wet:.25,r:.05,with:i=>[['drum','o',0,i]],make:(B,i,[o])=>{ for(let k=0;k<11;k++){ const t=k*.13+FR(0,.04),v=1-k*.075;
  B.play(o,t,.16,{v:.5*v,rate:FR(.8,1.05),lp:600}); sndGrains(B,t,.08,6,800,3200,.2*v); } }},
 coach:{n:1,d:3.4,v:.2,wet:.4,r:.03,with:()=>[['thing','logHi'],['thing','click'],['thing','log'],['thing','triangle']],
  make:(B,i,[h,c,l,t])=>{ B.hiss(0,.09,2400,{to:900,q:.8,v:.5,a:.002}); sndCreak(B,.15,.5,14,30,.3,c,l);
  for(let k=0;k<13;k++){ const at=.5+k*.215+(k%2?.05:0),v=1-k*.065; B.play(h,at,.12,{v:.7*v,rate:k%2?1.15:1,lp:1600});
   sndGrains(B,at,.06,4,700,2400,.12*v); if(k%2)B.play(t,at,.15,{v:.1*v,rate:.52}); }
  B.hiss(.5,2.8,260,{type:'lowpass',to:180,v:.35,a:.4}); }},
 /* news */
 bell:{n:1,d:4.4,v:.119,wet:.5,r:0,with:()=>[['thing','tube']],make:(B,i,[t])=>{ B.play(t,0,4.2,{v:1,rate:1.122,hold:1.5}); }},
 toll:{n:1,d:6,v:.232,wet:.6,r:0,with:()=>[['thing','tube'],['drum','x',0]],make:(B,i,[t,x])=>{ B.play(t,0,5.8,{v:1,rate:.561,hold:2.5});
  B.play(t,0,5,{v:.3,rate:.5625,hold:1}); B.play(x,0,1,{v:.2,lp:400}); }},
 fanfare:{n:1,d:3,v:.158,wet:.5,r:0,duck:[.35,1.8],with:()=>[['horn',50,1],['horn',57,1],['horn',62,1],['horn',54,1]],
  make:(B,i,[d,a,h,f])=>{ B.play(d,0,.3,{v:.7,a:.02,hold:.2}); B.play(a,.26,.3,{v:.7,a:.02,hold:.2});
  for(const [b,v] of [[h,.8],[a,.5],[f,.5]])B.play(b,.52,2.4,{v,a:.03,hold:.9}); }},
 /* around */
 howl:{n:2,d:3.4,v:.087,wet:1,r:.03,make:(B,i)=>{ const lp=B.filt('lowpass',900,.7,B.env(0,3.2,{v:.5,a:.5,hold:1.3}));
  for(const [type,v] of /** @type {[OscillatorType,number][]} */([['triangle',.7],['sawtooth',.12]])){ const s=B.ton(0,262,3.2,{type,v,
   a:.1,hold:3,vib:[5,16],out:lp}),p=s.frequency;
   p.cancelScheduledValues(0); p.setValueAtTime(262,0); p.exponentialRampToValueAtTime(i?430:455,
    .55); p.linearRampToValueAtTime(i?466:470,1.3);
   p.linearRampToValueAtTime(440,2); p.exponentialRampToValueAtTime(240,3.1); } }},
 crow:{n:3,d:1.1,v:.138,wet:.6,r:.08,make:B=>{
   for(let i=0;i<FRI(2,3);i++)sndVoice(B,i*.32,470,.21,[[1050,1,3,1350],[1900,.7,4],[3100,.3,5]],
  {to:370,v:.4,a:.02,rough:900,dets:[-20,0,16],air:.6}); }},
 owl:{n:2,d:2.2,v:.071,wet:.9,r:.05,make:B=>{ for(const [t,d] of [[0,.3],[.75,.18],[1,.7]])B.ton(t,372,d,{v:.4,a:.06,hold:d*.4,to:350,
  vib:[7,22]}); }},
 twig:{n:3,d:.4,v:.080,wet:.7,r:.15,with:()=>[['thing','click'],['thing','claves']],make:(B,i,[c,k])=>{
   for(const t of [0,.05,.12]){ const at=t+FR(0,.03);
  B.play(c,at,.06,{v:.7,rate:FR(.7,1.3)}); B.play(k,at+.004,.03,{v:.3,rate:FR(.6,1)}); } sndGrains(B,0,.2,9,1500,4500,.2); }},
 drip:{n:4,d:.4,v:.083,wet:1,r:.2,make:B=>{ const f=FR(900,1500); B.ton(0,f,.05,{to:f*1.9,v:.5,a:.002}); B.ton(.07,f*1.3,.09,{to:f*2.2,
  v:.22}); }},
 pick:{n:3,d:1.2,v:.085,wet:1,r:.06,with:()=>[['thing','anvil'],['thing','iron'],['thing','click']],make:(B,i,[a,f,c])=>{
   B.play(a,0,.6,{v:.35,rate:.55+i*.04}); B.play(f,0,.4,{v:.4,rate:1.5});
  B.play(c,0,.08,{v:.6,rate:.5}); sndGrains(B,.03,.3,9,900,2600,.16); }},
 rock:{n:2,d:1.6,v:.15,wet:.9,r:.12,with:i=>[['drum','x',0,i],['thing','click']],make:(B,i,[x,c])=>{
   for(let k=0,t=0;k<7;k++,t+=FR(.1,.19)){
  B.play(x,t,.35,{v:.6/(1+k*.35),rate:FR(1.6,2.8),lp:700}); B.play(c,t,.06,{v:.4/(1+k*.3),rate:FR(.3,.5),lp:1500}); }
  sndGrains(B,0,1.1,24,600,2600,.14); }},
 crack:{n:3,d:1.6,v:.103,wet:1,r:.15,make:B=>{ B.ton(0,2300,.5,{to:170,bend:.16,v:.35}); B.ton(.03,1500,.7,{to:95,bend:.3,
  v:.4}); B.hiss(0,.04,3000,{v:.4}); }},
 tick:{n:2,d:1.2,v:.062,wet:.8,r:0,with:()=>[['thing','click'],['thing','logHi']],make:(B,i,[c,l])=>{ [0,.5,1].forEach((t,k)=>{
   B.play(c,t,.05,{v:.7,rate:k===1?.72:.9});
  B.play(l,t,.06,{v:.3,rate:k===1?1.9:2.3}); }); }},
 chime:{n:1,d:6,v:.074,wet:1,r:0,with:()=>[['thing','tube']],make:(B,i,[t])=>{
   [.841,.707,.63,.42].forEach((r,k)=>B.play(t,k*.95,3,{v:.8,rate:r*2,hold:.6})); }},
 whisper:{n:3,d:1.7,v:.036,wet:.9,r:.1,make:B=>{ for(let i=0;i<8;i++)B.hiss(i*.17+FR(0,.05),FR(.08,.2),FR(1300,4300),{q:5,v:FR(.2,.5),
  a:.04}); }},
 pop:{n:4,d:.1,v:.072,wet:.1,r:.3,make:B=>{ B.hiss(0,FR(.008,.03),FR(1400,3600),{v:.8,q:2}); B.ton(0,FR(200,420),.03,{v:.4,to:120}); }},
 /* the houses of the village */
 anvil:{n:2,d:1.6,v:.107,wet:.5,r:.02,with:()=>[['thing','anvil'],['thing','iron']],make:(B,i,[a,f])=>{
   for(const t of [0,.42,.6]){ B.play(a,t,.95,{v:.6,rate:.8});
  B.play(f,t,.4,{v:.4,rate:1.1}); } }},
 murmur:{n:2,d:3.4,v:.084,wet:.4,r:.06,make:B=>{ for(let i=0;i<16;i++)sndVoice(B,FR(0,2.8),FR(95,220),FR(.12,.34),[[FR(350,650),1,4],
  [FR(900,1500),.5,6]],{v:.1,a:.04,dets:[0]}); }},
 chant:{n:2,d:6.4,v:.108,wet:.9,r:0,with:i=>(i?[57,55,53,50]:[50,53,52,50]).flatMap(n=>[['choir',n,0],['choir',n-12,0]]),make:(B,i,p)=>{
  for(let k=0;k<4;k++)for(const o of [0,1])B.play(p[k*2+o],k*1.35,2,{v:o?.35:.5,a:.35,hold:.7,from:.2}); }},
 horse:{n:2,d:1.8,v:.120,wet:.3,r:.08,with:()=>[['thing','logHi']],make:(B,i,[l])=>{ const g=B.env(0,.55,{v:.7,a:.06}),lip=B.gain(.5,g);
  B.ton(0,21,.55,{v:.5,a:.02,to:15,out:lip.gain}); B.hiss(0,.55,650,{q:.8,v:.7,a:.05,out:lip});
   B.hiss(0,.5,1700,{q:1,v:.2,a:.08,out:lip});
  for(const t of [.85,1.07,1.45])B.play(l,t,.12,{v:.6,rate:FR(1.1,1.4)}); }}};

/* ---- What the game calls ---- */
/** @type {Record<string,number>} */ const _sndAt={};
/** How many effects were asked for, heard or muted: a button whose action asked for none clicks (js/core.js). */ let sndAsked=0;
/** Heard from far away: rendered when a place first has them, and they may come a little late. */
const SND_FAR=new Set(['howl','crow','owl','twig','drip','pick','rock','crack','tick','chime','whisper','anvil','murmur','horse',
   'chant']);
/** Notes of measured players that several effects share, kept while effects are being made. @type {Map<string,Promise<any>>} */
const _parts=new Map();
function sndPart(id,n,d,t){ const k=[id,n,d,t].join(); let p=_parts.get(k); if(!p)_parts.set(k,p=INST[id].make(n,{},d,t)); return p; }
/** 32 kHz is enough for all of them and saves a quarter of the memory. */
const sndBake=(name,i,pri=4)=>bake('sfx|'+name+i,async e=>{ e.name=name; const S=SND[name],parts=[]; // what measured players add to it
 parts.push(...await Promise.all((S.with?S.with(i):[]).map(([id,n,d,t])=>sndPart(id,n,d||0,t||0))));
 const b=await offline(S.d,1,32000,B=>S.make(B,i,parts)); if(!b)return b;
 const x=b.getChannelData(0),n=480; for(let k=0;k<n;k++)x[x.length-1-k]*=k/n; // it never ends in a click
 if(!bakeLine.some(x=>x.key.startsWith('sfx|')))_parts.clear(); return levelled(sndTrim(b)); },pri);
/** Without the silence it begins with: a blow must be heard when it is seen. */
function sndTrim(b){ const x=b.getChannelData(0),w=160; let top=0,at=0; const e=[];
 for(let i=0;i+w<x.length;i+=w){ let s=0; for(let j=i;j<i+w;j++)s+=x[j]*x[j]; e.push(s); top=Math.max(top,s); }
 while(at<e.length-1&&e[at]<top*.006)at++; const cut=(at-1)*w; if(cut<w)return b;
 const o=AC.createBuffer(1,x.length-cut,b.sampleRate),d=o.getChannelData(0); d.set(x.subarray(cut));
 for(let k=0;k<64;k++)d[k]*=k/64; return o; }
/** Blows the music of a fight lunges with, and how far (0..1). */
const SND_PUSH=/** @type {Record<string,number>} */({slash:.8,hit:.85,crit:1,bolt:.7,flask:.6,ice:.7,wave:.6,orb:.6,block:.6,
 miss:.5,omen:.9,roar:1,
 death:1,fall:.9,sting:1,cast:.5,open:.9});
/** Play an effect. o: pan -1..1, v and rate multiply. The same one twice within a blink (four heroes hit at once) sounds once. */
function sfxPlay(name,o={}){ sndAsked++; if(muted||!audio()||!AC)return;
 const S=SND[name],t=AC.currentTime,far=SND_FAR.has(name); if(t-(_sndAt[name]||-1)<.035)return; _sndAt[name]=t;
 const all=Array.from({length:S.n},(_,i)=>BAKED.get('sfx|'+name+i)),ready=all.filter(e=>e&&e.buf); // any version that is there
 const e=ready.length?ready[FRI(0,ready.length-1)]:sndBake(name,FRI(0,S.n-1),0),go=()=>{
  if(AC.currentTime-t>(far?4:.12))return; // not ready in time: better none than late
  playBuf(e,'sfx',{pan:o.pan||0,v:S.v*2.2*(o.v===undefined?1:o.v)*FR(.9,1),wet:S.wet,rate:(o.rate||1)*FR(1-S.r,1+S.r)});
  if(S.duck)mixDuck(S.duck[0],S.duck[1]);
  if(SND_PUSH[name]&&EXP&&EXP.combat)musicPush(SND_PUSH[name]); };
 if(e.buf)go(); else e.on=go; }
/** All near effects, once the player has touched the game. */
function sfxWarm(){ for(let i=0;i<6;i++)for(const n in SND)if(!SND_FAR.has(n)&&i<SND[n].n)sndBake(n,i,i?3:2); } // first one version of each
/** What the party walks on, set by the place (soundTick, js/audio-scene.js). */
let sndGround='snow';
/** Who a foe is, for the ear. */
const FOE_VOICE=/** @type {Record<string,string>} */({hound:'growl',wolf:'growl',alpha:'growl',gnawer:'growl',ghoul:'growl',
 cert:'growl',widow:'wail',bride:'wail',shade:'wail',polednice:'wail',spinner:'wail',doll:'clack',marionette:'clack',dancer:'clack',
 peddler:'clack',leech:'gurgle',vodnik:'gurgle',mold:'gurgle',hulk:'gurgle'});
/** @type {Record<string,(...a:any[])=>void>} */
const SFX={};
/** How each `look` of a throw (FXSHOT) sounds. */
const SHOT_SND=/** @type {Record<string,string>} */({bolt:'bolt',flask:'flask',ice:'ice',wave:'wave',orb:'orb',stone:'whoosh',net:'cloth',
 thread:'whoosh',glob:'gurgle',cloud:'whoosh'});
for(const n in SND)SFX[n]=(pan=0)=>sfxPlay(n,{pan:+pan||0});
Object.assign(SFX,{
 step:(alt,pan=-.25)=>sfxPlay(sndGround,{pan:pan+(alt?.07:-.07),rate:alt?1.06:.97}),
 /** A wolf far away: v = how near, k = the voice. */ howl:(v=1,k=1)=>sfxPlay('howl',{v,rate:k,pan:FR(-.7,.7)}),
 /** Something leaves the hand: a skill's `look`. */
 shoot:(look='orb',pan=0)=>sfxPlay(SHOT_SND[look]||'orb',{pan}),
 /** The party sets out: through a door of the manor, else a lantern swings on its handle. */
 leave:()=>sfxPlay(sndGround==='board'?'door':'creak',{v:sndGround==='board'?.8:.5}),
 /** The voice of a foe as it strikes. */
 foe:(key,pan=.4)=>sfxPlay(BOSS_ACTS[key]?'roar':FOE_VOICE[key]||'grunt',{pan,v:BOSS_ACTS[key]?.6:1})});

/* ---- A button is heard when it is touched ---- */
/** When the finger went down on a button that clicked then (0 = none): the click its action asks for is that one. */ let _pressAt=0;
/** Could this touch be the start of a scroll or a drag? Then the button clicks when it is let go, as ever. */
function pressMayMove(el){ if(el.closest('.foot,.x-btn'))return false; // these stand still
 if(el.closest('#vmap,.vembark .slot,.vembark .emb-row'))return true;
 for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement)
  if((n.scrollHeight>n.clientHeight+4||n.scrollWidth>n.clientWidth+4)&&/auto|scroll/.test(getComputedStyle(n).overflow))return true;
 return false; }
document.addEventListener('pointerdown',e=>{ _pressAt=0; const t=/** @type {HTMLElement} */(e.target);
 const el=/** @type {HTMLElement|null} */(t.closest&&t.closest('[data-act]'));
 if(!el||e.button>0||!el.matches('button:not([disabled]),[role="button"]')||el.dataset.act==='modalBackdrop')return;
 if(!audible()||AC.state!=='running'||pressMayMove(el))return; // the first touch of all only wakes the sound
 sfxPlay('click'); _pressAt=performance.now(); },{capture:true,passive:true});
window.addEventListener('click',()=>{ _pressAt=0; }); // after the action
SFX.click=(pan=0)=>{ if(performance.now()-_pressAt<1500&&_pressAt)sndAsked++; else sfxPlay('click',{pan:+pan||0}); };

/* ---- Parts of the recipes ---- */
/** A voice from throat and mouth: a buzz (or several) through vowels [Hz, loudness, narrowness, Hz at its end]. rough = how far a
 *  hoarse throat throws the pitch about (cents). */
function sndVoice(B,t,f,d,vowels,o={}){ const g=B.env(t,d,o); let raw=null;
 if(o.rough){ raw=B.gain(o.rough*9); raw.disconnect(); const lp=B.filt('lowpass',55,.7,raw),n=B.c.createBufferSource();
  n.buffer=noiseBuf(); n.loop=true; n.connect(lp); n.start(t,fxRandom()*1.9); n.stop(t+d+.1); }
 for(const [hz,v,q,to] of vowels){ const n=B.filt('bandpass',hz,q||7,B.gain(v*2.2,g));
  if(to){ n.frequency.setValueAtTime(hz,t); n.frequency.linearRampToValueAtTime(to,t+d*.4);
   n.frequency.linearRampToValueAtTime(hz*.9,t+d); }
  for(const det of o.dets||[-6,7]){ const s=B.ton(t,f,d+.1,{type:'sawtooth',v:.5,a:.01,hold:d,to:o.to,bend:o.bend,det,
    vib:o.vib,out:n});
   if(raw)raw.connect(s.detune); } }
 if(o.air)for(const [hz,v] of vowels)B.hiss(t,d,hz,{q:3,v:v*o.air,a:o.a,out:g});
 return g; }
/** Wood that gives way in jerks: it sticks and slips, f0 to f1 times a second, and every slip knocks on the panel (c a click,
   l a log). */
function sndCreak(B,t,d,f0,f1,v,c,l){ for(let x=0;x<d;){ const u=x/d,f=f0+(f1-f0)*u,w=v*Math.sin(Math.PI*Math.min(1,u*1.1+.08))*FR(.5,1);
  B.play(c,t+x,.05,{v:Math.max(.01,w*.7),rate:.42+u*.12+FR(-.02,.02),lp:2600});
   B.play(l,t+x,.07,{v:Math.max(.01,w*.5),rate:1.5+u*.5,lp:1400});
  x+=FR(.75,1.3)/f; } }
