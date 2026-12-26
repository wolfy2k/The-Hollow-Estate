/* The Hollow Estate · js/audio-sfx.js
   Every effect of the game: a recipe per sound (SND, rendered once by the bakery of audio.js, a few variants each) and SFX, what the
   game calls. SFX.hit(pan): pan -1..1 is where on the stage it happens (panAt, js/scene-fx.js). Pitched sounds are in D, like the
   music. How to add one and how to hear it: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- What things are made of: partials [ratio, loudness, share of the ring] ---- */
const P_BELL=[[.5,.5,1],[1,.8,.8],[1.183,.6,.6],[1.506,.4,.5],[2,1,.45],[2.51,.25,.3],[2.66,.2,.3],[3.01,.3,.25],[4.1,.15,.15]];
const P_IRON=[[1,1,1],[1.47,.7,.7],[2.09,.6,.6],[2.56,.5,.45],[3.39,.35,.3],[4.08,.25,.2]];
const P_GLASS=[[1,1,1],[2.32,.5,.6],[4.25,.3,.35],[6.6,.14,.2]];
const P_WOOD=[[1,1,1],[1.9,.5,.6],[2.8,.3,.4]];
const sndThud=(B,t,f,d,v)=>{ B.ton(t,f,d,{v,to:Math.max(28,f*.34),bend:d*.6}); B.hiss(t,d*.5,f*5,{type:'lowpass',to:f*1.5,v:v*.7}); };
/** Beaten metal: many crooked modes in pairs that beat against each other, the high ones gone first. */
const sndPlate=(B,t,f,d,v)=>[1,1.47,2.09,2.56,3.39,4.08,4.93,5.71,6.8,8.2].forEach((r,k)=>{ const hz=f*r*FR(.98,1.02),l=v*Math.pow(k+1,
 -.75)*FR(.5,1),long=d*Math.pow(r,-.65); 
 if(hz<9000)for(const x of [1,FR(1.002,1.006)])B.ton(t,hz*x,long,{v:l*.6,a:.0015}); });
/** n grains of noise within d seconds: crunching snow, grit, crumbling ice. */
const sndGrains=(B,t,d,n,lo,hi,v)=>{ for(let i=0;i<n;i++)B.hiss(t+d*Math.pow(fxRandom(),1.4),FR(.012,.035),FR(lo,hi),{q:1.6,v:v*FR(.4,
 1),a:.001}); };
const sndBubbles=(B,t,d,n,lo,hi,v)=>{ for(let i=0;i<n;i++){ const f=FR(lo,hi); B.ton(t+FR(0,d),f,FR(.05,.11),{to:f*FR(1.6,2.4),
 v:v*FR(.4,1),a:.008}); } };

/** name: {n variants, d length, v loudness, wet share of the reverb, r pitch spread, duck [music level, seconds], 
 *  make(bench,variant,parts), with(variant) = notes of measured players it is made of [instrument, pitch, hard, take] (INST)} */
const SND={
 /* the hand */
 click:{n:3,d:.12,v:.12,wet:.05,r:.05,make:B=>{ B.ring(0,1150,.05,.3,P_WOOD); B.hiss(0,.018,2600,{v:.4}); B.ton(.004,260,.05,{v:.35,
  to:170}); }},
 coin:{n:3,d:.5,v:.102,wet:.12,r:.04,make:B=>{ for(let i=0;i<5;i++)B.ring(i*.05+FR(0,.03),FR(2300,3500),.2,.2*(1-i*.12),P_IRON); }},
 hammer:{n:3,d:.3,v:.252,wet:.3,r:.05,make:B=>{ sndThud(B,0,240,.09,.6); B.ring(0,430,.12,.4,P_WOOD); B.ring(.002,2750,.12,.1,P_IRON); }},
 sparkle:{n:2,d:1.3,v:.088,wet:.4,r:0,make:B=>{ [880,1174.7,1480,1760].forEach((f,i)=>B.ring(i*.075,f,1-i*.1,.25,P_GLASS)); }},
 /* the fight */
 hit:{n:4,d:.55,v:.522,wet:.14,r:.08,with:i=>[['drum','o',1,i%2],['drum','x',0,i%2]],make:(B,i,[o,x])=>{
  B.play(o,0,.26,{v:.9,rate:1.05+i*.07,lp:2600}); B.play(x,0,.4,{v:.55,rate:1.5}); B.hiss(0,.05,1300+i*200,{q:.7,v:.4,a:.002});
  B.hiss(.008,.16,1500,{type:'lowpass',to:400,v:.3}); sndGrains(B,.02,.14,7,600,2000,.16); }},
 crit:{n:2,d:1.3,v:.698,wet:.28,r:.04,duck:[.55,.35],with:i=>[['drum','x',1,i],['drum','o',1,i],['stac',38,1,i]],make:(B,i,[x,o,s])=>{
  B.play(x,0,1.1,{v:1,rate:1.08}); B.play(o,.012,.3,{v:.6,rate:.95}); B.play(s,0,.8,{v:.5}); B.hiss(0,.08,2400,{q:.6,v:.4,to:800,a:.002});
  sndPlate(B,.004,760,.7,.09); sndGrains(B,.03,.3,14,800,3400,.18); }},
 miss:{n:3,d:.32,v:.116,wet:.1,r:.12,make:B=>{ B.hiss(0,.26,700,{to:2700,bend:.13,q:1.6,v:.5,a:.09}); B.hiss(.1,.18,2300,{to:700,q:1.4,
  v:.3,a:.03}); }},
 whoosh:{n:3,d:.4,v:.135,wet:.1,r:.12,make:B=>{ B.hiss(0,.34,380,{to:1900,bend:.2,q:1.2,v:.6,a:.13}); B.hiss(.06,.28,150,{type:'lowpass',
  to:500,v:.5,a:.1}); }},
 slash:{n:4,d:.5,v:.189,wet:.15,r:.1,make:(B,i)=>{ B.hiss(0,.13,900,{to:4200,bend:.08,q:.9,v:.7,a:.03});
  B.hiss(.05,.18,3800,{to:1100,q:.8,v:.32,a:.012}); B.hiss(.01,.14,320,{to:700,q:.9,v:.4,a:.04}); sndPlate(B,.05,1500+i*130,.34,.035); }},
 block:{n:3,d:.9,v:.440,wet:.2,r:.06,with:i=>[['drum','o',1,i%2]],make:(B,i,[o])=>{ sndPlate(B,0,372+i*24,.75,.2);
  B.play(o,0,.3,{v:.8,rate:1.15,lp:3000}); B.hiss(0,.03,2600,{v:.4,a:.0015}); sndGrains(B,.01,.08,4,1500,3500,.12); }},
 bolt:{n:3,d:.4,v:.336,wet:.15,r:.08,make:B=>{ B.ton(0,196,.16,{type:'triangle',to:118,v:.6}); B.hiss(0,.03,1800,{v:.7}); B.ring(0,300,
  .07,.4,P_WOOD);
  B.hiss(.02,.3,3300,{to:1700,q:3,v:.25,a:.04}); }},
 flask:{n:3,d:.6,v:.126,wet:.2,r:.1,make:B=>{ B.hiss(0,.32,500,{to:1700,bend:.2,q:1.2,v:.5,a:.1}); B.ring(.03,1900,.1,.08,
  P_GLASS); sndBubbles(B,.05,.3,6,300,700,.12); }},
 ice:{n:3,d:.9,v:.108,wet:.35,r:.08,make:B=>{ for(let i=0;i<7;i++)B.ring(i*.03,FR(1900,4600),.35,.1,P_GLASS); B.hiss(0,.5,5200,{to:2400,
  q:.8,v:.25,a:.05});
  sndGrains(B,.05,.3,9,3000,7000,.14); }},
 orb:{n:2,d:.8,v:.244,wet:.4,r:.08,make:B=>{ B.ton(0,110,.55,{type:'triangle',to:293,bend:.4,v:.4,a:.12}); B.ton(.02,220,.5,{to:554,
  bend:.4,v:.2,a:.1,vib:[17,60]});
  B.hiss(0,.5,500,{to:2200,q:2,v:.35,a:.16}); }},
 wave:{n:2,d:1.1,v:.157,wet:.6,r:.06,make:B=>{ sndVoice(B,0,466,.95,[[700,1,5],[1150,.7,6],[2700,.3,6]],{to:370,v:.4,a:.12,vib:[7,55],
  air:.3}); }},
 cast:{n:2,d:1.3,v:.124,wet:.5,r:0,make:B=>{ [440,587.3,880].forEach((f,i)=>B.ton(i*.05,f,1.1,{v:.2,a:.14,vib:[5,9]})); B.ring(.08,1760,
  .8,.06,P_GLASS);
  B.hiss(0,.9,5200,{q:.7,v:.1,a:.3}); }},
 heal:{n:2,d:1.8,v:.137,wet:.5,r:0,make:(B,i)=>{ [293.7,370,440,587.3,i?740:880].forEach((f,k)=>{ B.ring(k*.09,f,1.3,.22,[[1,1,1],[2,.3,
  .6],[3,.12,.4]]);
  B.ton(k*.09,f,1.4,{v:.05,a:.25,vib:[5,8]}); }); }},
 stun:{n:2,d:1.4,v:.354,wet:.3,r:.05,with:i=>[['drum','o',1,i],['drum','x',0,i]],make:(B,i,[o,x])=>{ B.play(o,0,.3,{v:.8,rate:.9,lp:1800});
  B.play(x,0,.9,{v:.7,rate:1.2}); sndPlate(B,.004,349,1.1,.07); }},
 blight:{n:2,d:.9,v:.138,wet:.2,r:.08,make:B=>{ sndBubbles(B,0,.6,14,170,520,.3); B.hiss(0,.7,2100,{to:900,q:1.4,v:.12,a:.12}); }},
 bleed:{n:3,d:.5,v:.238,wet:.1,r:.1,make:B=>{ sndThud(B,0,130,.12,.5); B.hiss(0,.14,1300,{to:420,q:1.8,v:.5}); sndBubbles(B,.05,.22,5,240,
  520,.25); }},
 fall:{n:3,d:1.6,v:.471,wet:.35,r:.06,with:i=>[['drum','x',1,i%2],['drum','x',0,i%2]],make:(B,i,[h,x])=>{
  B.play(h,.1,.8,{v:1,rate:1.25,lp:900});
  B.play(x,.27+i*.03,.7,{v:.6,rate:1.5,lp:700}); B.hiss(0,1,900,{to:240,q:.9,v:.22,a:.15}); sndGrains(B,.12,.7,16,700,3200,.13); }},
 death:{n:2,d:3.2,v:.553,wet:.5,r:.02,duck:[.25,1.8],with:i=>[['drum','x',1,i],['choir',50,0],['bass',38,1]],make:(B,i,[x,c,b])=>{
  B.play(x,0,2.2,{v:1,rate:.9}); B.play(c,.05,2.9,{v:.6,a:.4,hold:.5,to:.8,rate:1,lp:1800}); B.play(b,0,2.6,{v:.6,a:.05,hold:.4,to:.84});
  B.hiss(.1,1.5,700,{to:220,q:1,v:.1,a:.4}); }},
 heart:{n:1,d:.5,v:.42,wet:0,r:.02,make:B=>{ B.ton(0,72,.17,{v:.9,to:40}); B.ton(0,150,.1,{v:.35,to:80,type:'triangle'});
  B.hiss(0,.05,220,{type:'lowpass',v:.4}); B.ton(.2,62,.15,{v:.6,to:38}); B.ton(.2,128,.09,{v:.22,to:72,type:'triangle'}); }},
 /* the mind */
 stress:{n:3,d:1.7,v:.149,wet:.45,r:.03,with:i=>[['trem',57,0],['trem',[58,63,56][i],0]],
  make:(B,i,[a,b])=>{
  B.play(a,0,1.6,{v:.6,a:.5,from:.5,lp:2200}); B.play(b,.05,1.5,{v:.5,a:.6,from:.7,to:1.03,lp:2000});
  for(let k=0;k<3;k++)B.hiss(.1+k*.22,.3,FR(900,1700),{q:1.6,v:.12,a:.12}); }},
 sting:{n:2,d:2.6,v:.476,wet:.5,r:.02,duck:[.3,1.4],with:i=>[['drum','x',1,i],['stac',38,1,i],['trem',62,0],['trem',68,0],
  ['trem',57,0]],make:(B,i,[x,s,...t])=>{ B.play(x,0,2,{v:1}); B.play(s,0,.8,{v:.7}); 
  t.forEach((b,k)=>B.play(b,k*.02,2.4,{v:.42,a:.05,hold:.3,from:.6,lp:2800})); }},
 virtue:{n:1,d:3.6,v:.173,wet:.6,r:0,duck:[.35,1.8],with:()=>[['choir',62,0],['choir',66,0],['choir',69,0],['horn',62,0]],
  make:(B,i,[a,b,c,h])=>{ [a,b,c].forEach((x,k)=>B.play(x,k*.16,3.3-k*.16,{v:.5,a:.35,hold:1.2,from:.3}));
  B.play(h,.48,2.9,{v:.35,a:.1,hold:1.1});
  [587.3,740,880].forEach((f,k)=>B.ring(k*.16,f,1.6,.07,P_GLASS)); }},
 omen:{n:2,d:2.2,v:.189,wet:.55,r:.03,with:i=>[['trem',38,1],['trem',44,0],['drum','x',0,i]],make:(B,i,[a,b,x])=>{
  B.play(a,0,2.1,{v:.8,a:1.5,from:.4}); B.play(b,.1,2,{v:.6,a:1.5,from:.6,to:1.04}); 
  [0,.42,.76,1.04,1.26,1.43].forEach((t,k)=>B.play(x,t,.7,{v:.2+k*.1,rate:1+k*.03}));
  B.hiss(0,1.9,300,{to:1500,bend:1.5,q:1.2,v:.1,a:1.4}); }},
 roar:{n:2,d:2.4,v:.453,wet:.5,r:.05,duck:[.35,1.2],with:i=>[['drum','x',1,i]],make:(B,i,[x])=>{
  sndVoice(B,0,78,1.9,[[340,1,2.5,460],[760,.8,3,620],[1500,.35,3,1150]],{to:47,bend:1.7,v:.6,a:.12,rough:420,dets:[-14,0,11],air:.8});
  B.play(x,0,1.8,{v:.7,rate:.85}); B.hiss(0,1.4,500,{to:180,q:.7,v:.25,a:.12}); }},
 /* the foes: beasts, ghosts, things of wood, of water, and those who were people */
 growl:{n:3,d:.8,v:.241,wet:.2,r:.12,make:(B,i)=>{ sndVoice(B,0,88+i*9,.66,[[400,1,3,560],[1000,.7,4,850],[2200,.2,4]],{to:66,v:.5,a:.07,
  rough:520,dets:[-12,9],air:.8}); }},
 wail:{n:3,d:1.4,v:.137,wet:.7,r:.1,make:(B,i)=>{ sndVoice(B,0,[440,523,392][i],1.25,[[560,1,4,700],[1150,.5,5,1350],[2900,.2,5]],
  {to:[330,415,294][i],v:.35,a:.3,vib:[5.4,34],rough:45,dets:[-9,0,8],air:.9}); }},
 clack:{n:3,d:.5,v:.183,wet:.25,r:.1,make:B=>{ for(const t of [0,.07,.17])B.ring(t+FR(0,.02),FR(620,1100),.07,.5,P_WOOD); B.ring(.05,
  1480,.4,.05,P_GLASS); }},
 gurgle:{n:2,d:.9,v:.135,wet:.25,r:.1,make:B=>{ sndBubbles(B,0,.6,18,110,330,.35); sndVoice(B,0,70,.7,[[330,1,4],[700,.4,5]],{v:.25,a:.1,
  vib:[13,120]}); }},
 grunt:{n:4,d:.5,v:.277,wet:.2,r:.1,make:(B,i)=>{ sndVoice(B,0,112+i*7,.3+i*.03,[[430,1,3.5,600],[950,.6,4,1100],[2500,.15,5]],{to:78,v:.5,
  a:.025,rough:190,dets:[-5,6],air:1}); B.hiss(0,.08,700,{q:1,v:.25,a:.01}); }},
 /* the way */
 snow:{n:6,d:.24,v:.068,wet:.05,r:.12,make:B=>{ sndGrains(B,0,.12,15,1300,5200,.5); B.ton(0,92,.08,{v:.25,to:55}); B.hiss(.05,.12,2400,
  {q:.7,v:.12,a:.03}); }},
 board:{n:6,d:.3,v:.131,wet:.3,r:.1,make:(B,i)=>{ sndThud(B,0,105,.11,.6); B.ring(0,FR(190,240),.09,.35,P_WOOD); B.hiss(0,.02,1500,
  {v:.2}); if(i>3)sndCreak(B,.03,.18,40,60,.05); }},
 stone:{n:6,d:.26,v:.112,wet:.35,r:.1,make:B=>{ sndThud(B,0,120,.07,.45); B.hiss(0,.02,2300,{v:.4,q:1.5}); sndGrains(B,.01,.12,6,1800,
  5000,.22); }},
 creak:{n:4,d:1.1,v:.104,wet:.4,r:.12,make:(B,i)=>{ sndCreak(B,0,FR(.6,.95),i%2?24:44,i%2?62:22,.5); }},
 door:{n:2,d:1.6,v:.327,wet:.55,r:.06,make:B=>{ B.ring(0,900,.07,.25,P_IRON); sndCreak(B,.05,.75,21,48,.3); sndThud(B,.82,92,.42,
  .9); B.ring(.83,210,.2,.25,P_WOOD); }},
 trap:{n:2,d:1.2,v:.582,wet:.3,r:.05,duck:[.5,.5],make:B=>{ B.hiss(0,.03,3600,{v:.9}); sndPlate(B,0,640,.6,.2); sndThud(B,.01,150,
  .16,.8);
  for(let i=0;i<8;i++)B.ring(.14+i*.06+FR(0,.03),FR(1700,2700),.09,.12*(1-i*.1),P_IRON); }},
 flame:{n:2,d:1.1,v:.19,wet:.15,r:.08,make:B=>{ B.hiss(0,.9,180,{type:'lowpass',to:900,bend:.18,v:.8,a:.12}); B.hiss(.05,.7,1700,{to:500,
  q:.7,v:.22,a:.08});
  for(let i=0;i<7;i++)B.hiss(FR(.15,.8),.012,FR(1800,4200),{v:.3}); }},
 /* news */
 bell:{n:1,d:4.2,v:.152,wet:.5,r:0,make:B=>B.ring(0,587.3,4,.16,P_BELL)},
 toll:{n:1,d:6,v:.232,wet:.6,r:0,make:B=>{ B.ring(0,146.8,5.8,.2,P_BELL); B.hiss(0,.05,900,{v:.2}); }},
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
 crow:{n:3,d:1.1,v:.138,wet:.6,r:.08,make:B=>{ for(let i=0;i<FRI(2,3);i++)sndVoice(B,i*.32,520,.21,[[1150,1,3],[1900,.8,4],[3100,.4,5]],
  {to:400,v:.4,a:.02,vib:[70,260],air:.4}); }},
 owl:{n:2,d:2.2,v:.071,wet:.9,r:.05,make:B=>{ for(const [t,d] of [[0,.3],[.75,.18],[1,.7]])B.ton(t,372,d,{v:.4,a:.06,hold:d*.4,to:350,
  vib:[7,22]}); }},
 twig:{n:3,d:.4,v:.114,wet:.7,r:.15,make:B=>{ for(const t of [0,.05,.12])B.ring(t+FR(0,.03),FR(700,1500),.03,.4,P_WOOD); sndGrains(B,0,
  .2,7,1500,4500,.3); }},
 drip:{n:4,d:.4,v:.083,wet:1,r:.2,make:B=>{ const f=FR(900,1500); B.ton(0,f,.05,{to:f*1.9,v:.5,a:.002}); B.ton(.07,f*1.3,.09,{to:f*2.2,
  v:.22}); }},
 pick:{n:3,d:1,v:.085,wet:1,r:.06,make:B=>{ B.ring(0,1320,.5,.2,P_IRON); B.hiss(0,.02,2200,{v:.6}); sndGrains(B,.03,.2,6,900,2600,.2); }},
 rock:{n:2,d:1.4,v:.15,wet:.9,r:.12,make:B=>{ for(let i=0;i<6;i++)sndThud(B,i*FR(.12,.17),FR(130,260),.09,.5/(1+i*.4)); sndGrains(B,0,.9,
  14,700,2600,.2); }},
 crack:{n:3,d:1.6,v:.103,wet:1,r:.15,make:B=>{ B.ton(0,2300,.5,{to:170,bend:.16,v:.35}); B.ton(.03,1500,.7,{to:95,bend:.3,
  v:.4}); B.hiss(0,.04,3000,{v:.4}); }},
 tick:{n:2,d:1.2,v:.089,wet:.8,r:0,make:B=>{ for(const t of [0,.5,1])B.ring(t,t===.5?1050:1320,.04,.5,P_WOOD); }},
 chime:{n:1,d:5,v:.087,wet:1,r:0,make:B=>{ [440,370,329.6,220].forEach((f,i)=>B.ring(i*.8,f,2.4,.14,P_BELL)); }},
 whisper:{n:3,d:1.7,v:.036,wet:.9,r:.1,make:B=>{ for(let i=0;i<8;i++)B.hiss(i*.17+FR(0,.05),FR(.08,.2),FR(1300,4300),{q:5,v:FR(.2,.5),
  a:.04}); }},
 pop:{n:4,d:.1,v:.072,wet:.1,r:.3,make:B=>{ B.hiss(0,FR(.008,.03),FR(1400,3600),{v:.8,q:2}); B.ton(0,FR(200,420),.03,{v:.4,to:120}); }},
 /* the houses of the village */
 anvil:{n:2,d:1.6,v:.107,wet:.5,r:.02,make:B=>{ for(const t of [0,.42,.6]){ sndPlate(B,t,1480,1,.14); B.hiss(t,.02,3500,{v:.4}); } }},
 murmur:{n:2,d:3.4,v:.084,wet:.4,r:.06,make:B=>{ for(let i=0;i<16;i++)sndVoice(B,FR(0,2.8),FR(95,220),FR(.12,.34),[[FR(350,650),1,4],
  [FR(900,1500),.5,6]],{v:.1,a:.04,dets:[0]}); }},
 chant:{n:2,d:6.2,v:.132,wet:.9,r:0,make:(B,i)=>{ (i?[220,196,174.6,146.8]:[146.8,174.6,164.8,146.8]).forEach((f,k)=>{
  for(const m of [1,1.5])
  sndVoice(B,k*1.35,f*m,1.9,[[470,1,4],[860,.5,6],[2600,.12,7]],{v:.2,a:.3,vib:[4.6,16],dets:[-8,0,9]}); }); }},
 horse:{n:2,d:1.7,v:.166,wet:.3,r:.08,make:B=>{ const g=B.env(0,.5,{v:.7,a:.06}); B.hiss(0,.5,700,{q:1,v:.6,a:.05,out:g}); B.ton(0,24,.5,
  {type:'square',v:.35,out:B.filt('bandpass',500,2,g)});
  for(const t of [.8,1.02,1.4])B.ring(t,FR(380,460),.05,.5,P_WOOD); }}};

/* ---- What the game calls ---- */
/** @type {Record<string,number>} */ const _sndAt={};
/** Heard from far away: rendered when a place first has them, and they may come a little late. */
const SND_FAR=new Set(['howl','crow','owl','twig','drip','pick','rock','crack','tick','chime','whisper','anvil','murmur','horse','chant']);
/** 32 kHz is enough for all of them and saves a quarter of the memory. */
const sndBake=(name,i,soon=false)=>bake('sfx|'+name+i,async()=>{ const S=SND[name],parts=[]; // what measured players add to it
 for(const [id,n,d,t] of S.with?S.with(i):[])parts.push(await INST[id].make(n,{},d||0,t||0));
 const b=await offline(S.d,1,32000,B=>S.make(B,i,parts)); if(!b)return b;
 const x=b.getChannelData(0),n=480; for(let k=0;k<n;k++)x[x.length-1-k]*=k/n; return levelled(b); },soon); // it never ends in a click
/** Blows the music of a fight lunges with, and how far (0..1). */
const SND_PUSH=/** @type {Record<string,number>} */({slash:.8,hit:.85,crit:1,shoot:.7,block:.6,miss:.5,omen:.9,roar:1,
 death:1,fall:.9,sting:1,cast:.5});
/** Play an effect. o: pan -1..1, v and rate multiply. The same one twice within a blink (four heroes hit at once) sounds once. */
function sfxPlay(name,o={}){ if(muted||!audio()||!AC)return;
 const S=SND[name],t=AC.currentTime,far=SND_FAR.has(name); if(t-(_sndAt[name]||-1)<.035)return; _sndAt[name]=t;
 const e=sndBake(name,FRI(0,S.n-1),true),go=()=>{ if(AC.currentTime-t>(far?4:.3))return; // not ready in time: better none than late
  playBuf(e,'sfx',{pan:o.pan||0,v:S.v*2.2*(o.v===undefined?1:o.v)*FR(.9,1),wet:S.wet,rate:(o.rate||1)*FR(1-S.r,1+S.r)});
  if(S.duck)mixDuck(S.duck[0],S.duck[1]);
  if(SND_PUSH[name]&&EXP&&EXP.combat)musicPush(SND_PUSH[name]); };
 if(e.buf)go(); else e.on=go; }
/** All near effects, once the player has touched the game. */
function sfxWarm(){ for(const n in SND)if(!SND_FAR.has(n))for(let i=0;i<SND[n].n;i++)sndBake(n,i); }
/** What the party walks on, set by the place (soundTick, js/audio-scene.js). */
let sndGround='snow';
/** Who a foe is, for the ear. */
const FOE_VOICE=/** @type {Record<string,string>} */({hound:'growl',wolf:'growl',alpha:'growl',gnawer:'growl',ghoul:'growl',
 cert:'growl',widow:'wail',bride:'wail',shade:'wail',polednice:'wail',spinner:'wail',doll:'clack',marionette:'clack',dancer:'clack',
 peddler:'clack',leech:'gurgle',vodnik:'gurgle',mold:'gurgle',hulk:'gurgle'});
/** @type {Record<string,(...a:any[])=>void>} */
const SFX={};
for(const n in SND)SFX[n]=(pan=0)=>sfxPlay(n,{pan:+pan||0});
Object.assign(SFX,{
 step:(alt,pan=-.25)=>sfxPlay(sndGround,{pan:pan+(alt?.07:-.07),rate:alt?1.06:.97}),
 /** A wolf far away: v = how near, k = the voice. */ howl:(v=1,k=1)=>sfxPlay('howl',{v,rate:k,pan:FR(-.7,.7)}),
 /** Something leaves the hand: 'bolt','flask','ice','wave','orb' (projKind). */
 shoot:(kind='orb',pan=0)=>sfxPlay(SND[kind]?kind:'orb',{pan}),
 /** The party sets out: through a door of the manor, else a lantern swings on its handle. */
 leave:()=>sfxPlay(sndGround==='board'?'door':'creak',{v:sndGround==='board'?.8:.5}),
 /** The voice of a foe as it strikes. */
 foe:(key,pan=.4)=>sfxPlay(BOSS_ACTS[key]?'roar':FOE_VOICE[key]||'grunt',{pan,v:BOSS_ACTS[key]?.6:1})});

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
/** Wood that gives way in jerks. */
function sndCreak(B,t,d,f0,f1,v){ const g=B.env(t,d,{v,a:.05,hold:d*.5});
 for(const [hz,q,l] of [[640,9,1],[1180,11,.8],[2050,9,.4]])
  B.ton(t,f0,d,{type:'sawtooth',v:l,a:.02,hold:d*.8,to:f1,out:B.filt('bandpass',hz*FR(.92,1.08),q,g)});
 B.hiss(t,d,900,{q:.8,v:.05,a:.1,out:g}); }
