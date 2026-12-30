/* The Hollow Estate · js/scene-fx-aura.js
   Combat effects as sources of light: a flying flask or orb and a landed spell light the wall, the floor and the figures round them
   (fxLights, fxSpot), what an element does to whoever it strikes (FXAURA: flames, frost, fumes, a shaft of light, shades, a cut), and
   what it leaves on the floor (fxStain). Everything is small baked pictures of the sheet; nothing here changes a rule of the game.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The light an element gives: colour, how strong, how far (figure heights). Steel only glints, blood gives none. */
const FX_LIT=/** @type {Record<string,{c:string,a:number,r:number}>} */({ice:{c:'110,185,255',a:.8,r:1.15},fire:{c:'255,132,44',a:1,r:1.45},
 poison:{c:'120,205,70',a:.6,r:1},holy:{c:'255,214,130',a:.95,r:1.35},dread:{c:'138,96,226',a:.6,r:1.05},
 steel:{c:'255,206,140',a:.4,r:.7}});
/** How long an element stays on whoever it struck, in seconds. */
const FX_LAST={ice:1.15,fire:1.25,poison:1.6,holy:1,dread:1.15,steel:.24,blood:.3};
const FX_STAIN={blood:9,fire:5,ice:3.2,poison:5}; // seconds a mark stays on the floor, fading
const fxEase=v=>{ v=clamp(v,0,1); return v*v*(3-2*v); };
/** An element takes hold of unit u. dir: 1 = struck from the left; k: how strong (a tick of blight is weaker than a flask). */
function fxAura(el,u,dir,k=1){ const s=scene(),h=UH(u); if(!FX_LAST[el])return;
 (s.auras=s.auras||[]).push({el,u,x:u.x,y:u.y,h,dir,k,t:0,max:FX_LAST[el]*(k<1?.8:1),seed:FR(0,6.28)});
 if(s.auras.length>8)s.auras.shift();
 if(FX_STAIN[el])fxStain(el,u.x+dir*h*(el==='blood'?.12:0),u.y+(el==='blood'?12:5),h*(el==='blood'?.24:.34)*Math.min(1,.6+k*.4)); }
/** What stays on the floor. A new one lies over the old; a dozen at most. */
function fxStain(el,x,y,r){ const s=scene(),L1=s.stains=s.stains||[];
 L1.push({el,x,y,r,t:0,n:Math.floor(fxRandom()*3),flip:fxRandom()<.5?-1:1}); if(L1.length>12)L1.shift(); }

/* ---------- light ---------- */
/** How strong an aura shines at its moment: at once full, then dying down; fire flickers. */
function fxAuraGlow(m){ const p=m.t/m.max,a=Math.min(1,m.t*16)*Math.pow(1-p,m.el==='fire'?1.1:1.7);
 return m.el==='fire'&&!reducedMotion()?a*(.86+.14*Math.sin(m.t*31+m.seed)*Math.sin(m.t*17)):a; }
/** This frame's lights, strongest first, three at most. In a bright room a spell shows less than in the dark. */
function fxLights(s){ const out=/** @type {{x:number,y:number,c:string,a:number,r:number}[]} */([]),H=L.sprite;
 const lit=.62+.38*(1-clamp(EXP.torch/100,0,1));
 for(const p of s.projectiles){ const q=FX_LIT[p.el]; if(p.done||!q||SHOT_PLAIN.includes(p.kind))continue;
  out.push({x:p.x,y:p.y,c:q.c,a:q.a*lit*.72,r:q.r*H*.8}); }
 for(const m of s.auras||[]){ const q=FX_LIT[m.el]; if(!q||m.t>=m.max)continue;
  out.push({x:m.u.x,y:m.y-m.h*.45,c:q.c,a:q.a*lit*fxAuraGlow(m)*Math.min(1,.4+m.k*.6),r:q.r*H}); }
 for(const u of EXP.combat.heroes.concat(EXP.combat.enemies))if(u.glowT>.05&&!u.dead) // somebody is healed
  out.push({x:u.x,y:cy(u),c:'140,240,170',a:.4*lit*Math.min(1,u.glowT),r:H*.8});
 return (s._fxL=out.filter(l=>l.a>.02).sort((a,b)=>b.a-a.a).slice(0,3)); }
const FX_WASH=/** @type {Record<string,string>} */({});
function fxWash(c){ return FX_WASH[c]||(FX_WASH[c]=`0:${c}:1 .3:${c}:.55 .65:${c}:.16 1:${c}:0`); }
/** Behind the figures: the marks on the floor, then the light of the effects on wall and floor; it opens the dark as a lamp does. */
function fxBack(ctx,s){ if(s.stainsOf!==EXP.combat){ s.stainsOf=EXP.combat; s.stains=[]; s.auras=[]; }
 fxStains(ctx,s); const li=fxLights(s);
 if(li.length){ ctx.save(); ctx.globalCompositeOperation='screen';
  for(const l of li){ const fl=PORTRAIT&&l.y<EFLOOR?EFLOOR:FLOOR,near=clamp(1.25-(fl-l.y)/(L.sprite*1.3),.25,1);
   softGlow(ctx,fxWash(l.c),l.x,l.y,l.r*1.35,l.r*1.1,l.a*.62);
   softGlow(ctx,fxWash(l.c),l.x,fl+8,l.r*1.15,l.r*.22,l.a*.7*near); }
  ctx.restore(); for(const l of li)sceneLight(l.x,l.y,l.r*1.5,l.r*1.25,l.a*.9); }
 for(const m of s.auras||[])if(FXAURA_BACK[m.el]&&m.t<m.max){ ctx.save(); FXAURA_BACK[m.el](ctx,m); ctx.restore(); } }
/** The light that falls on a figure standing at x, feet at y, h tall: {c: 0..1 rgb + strength, at: where from, in figure heights from the
 *  middle of its feet, and how far it reaches}, or null. In steps, so a figure is posed anew only when the light visibly changed. */
function fxSpot(x,y,h,flip){ let best=null,b=0; const S=scene()._fxL||[];
 for(const l of S){ const d=Math.hypot(l.x-x,l.y-(y-h*.5)),v=l.a*clamp(1.15-d/(l.r*2),0,1); if(v>b){ b=v; best=l; } }
 const a=Math.round(Math.min(1,b*1.1)*8)/8; if(!best||a<=0)return null; const st=v=>Math.round(v*5)/5;
 return {c:[...best.c.split(',').map(v=>+v/255),a],at:[st((best.x-x)/h)*(flip?-1:1),st((best.y-y)/h),st(best.r*1.8/h)]}; }

/* ---------- on the floor ---------- */
/** A splash, a scorch or a sheet of frost, seen flat from above (it is laid down at a quarter of its height). */
function fxStainPic(el,n){ return sheetPic('stain'+el+n,128,128,g=>{ let q=n*17+el.length*5;
 const r=()=>{ const v=Math.sin(++q*12.9898)*43758.5; return v-Math.floor(v); };
 const dab=(x,y,z,c,a)=>{ const f=g.createRadialGradient(x,y,z*.35,x,y,z);
  f.addColorStop(0,`rgba(${c},${a})`); f.addColorStop(.7,`rgba(${c},${a*.8})`); 
  f.addColorStop(1,`rgba(${c},0)`); g.fillStyle=f; g.fillRect(x-z,y-z,z*2,z*2); };
 const c=el==='blood'?'108,10,14':el==='fire'?'8,6,6':el==='ice'?'190,225,250':'70,104,28';
 for(let i=0;i<(el==='blood'?16:20);i++){ const a=r()*6.28,d=Math.pow(r(),.8)*(el==='blood'?46:38);
  dab(64+Math.cos(a)*d,64+Math.sin(a)*d,(el==='blood'?15:22)*(1-d/70)+3,c,el==='blood'?.75:.3); }
 if(el==='ice'){ g.strokeStyle='rgba(235,248,255,.5)'; g.lineWidth=1.2; g.beginPath();
  for(let i=0;i<9;i++){ const a=i*.7+r()*.4,b=34+r()*24; g.moveTo(64,64); g.lineTo(64+Math.cos(a)*b*.5,64+Math.sin(a)*b*.5);
   g.lineTo(64+Math.cos(a+.18)*b,64+Math.sin(a+.18)*b); } g.stroke(); } }); }
function fxStains(ctx,s){ const L1=s.stains||[]; if(!L1.length)return; const out=1-clamp((s.celebrate||s.flight||0)*3,0,1); ctx.save();
 for(const m of L1){ const p=m.t/FX_STAIN[m.el],grow=.55+.45*fxEase(m.t*5),r=m.r*grow,a=Math.min(1,m.t*12)*(1-fxEase((p-.45)/.55))*out;
  if(a<=.01)continue; ctx.globalAlpha=a*(m.el==='blood'?.85:.7); const w=r*m.flip;
  if(w<0){ ctx.save(); ctx.translate(m.x,m.y); ctx.scale(-1,1); sheetDraw(ctx,fxStainPic(m.el,m.n),-r,-r*.26,r*2,r*.52); ctx.restore(); }
  else sheetDraw(ctx,fxStainPic(m.el,m.n),m.x-r,m.y-r*.26,r*2,r*.52); }
 ctx.restore(); }

/* ---------- on the figure ---------- */
/** A tongue of flame, its foot at the bottom middle; hot: the bright heart of it. */
function fxTongue(hot){ return sheetPic(hot?'tongueH':'tongue',48,96,g=>{ const C=hot?'255,214,120':'255,104,26';
 for(let i=0;i<9;i++){ const k=1-i*.095,w=22*k,y=94-i*2.4,h=88*k; g.fillStyle=`rgba(${C},${hot?.13:.12})`; g.beginPath(); g.moveTo(24,y-h);
  g.bezierCurveTo(24+w*.25,y-h*.62,24+w,y-h*.45,24+w*.8,y-h*.16); g.bezierCurveTo(24+w*.6,y,24-w*.6,y,24-w*.8,y-h*.16);
  g.bezierCurveTo(24-w,y-h*.42,24-w*.1,y-h*.55,24,y-h); g.fill(); } }); }
/** A crystal of ice standing on its foot, two facets. */
function fxCrystal(){ return sheetPic('crystal',32,96,g=>{ const f=(c,P)=>{ g.fillStyle=c; intPoly(g,P); g.fill(); };
 f('rgba(120,178,220,.92)',[[17,2],[27,34],[23,95],[16,95]]); f('rgba(222,243,255,.95)',[[17,2],[6,40],[9,95],[16,95]]);
 f('rgba(255,255,255,.75)',[[17,2],[11,40],[12,80],[15,60]]); }); }
/** A shaft of light: soft at both sides, thinning upward and at the foot. */
function fxShaft(){ return sheetPic('shaft',64,128,g=>{ const a=g.createLinearGradient(0,0,64,0);
 for(const [at,v] of [[0,0],[.3,.35],[.5,1],[.7,.35],[1,0]])a.addColorStop(at,`rgba(255,226,160,${v})`);
 g.fillStyle=a; g.fillRect(0,0,64,128);
 g.globalCompositeOperation='destination-in'; const b=g.createLinearGradient(0,0,0,128);
 for(const [at,v] of [[0,0],[.35,.6],[.9,1],[1,0]])b.addColorStop(at,`rgba(0,0,0,${v})`);
 g.fillStyle=b; g.fillRect(0,0,64,128); }); }
/** The line of a cut: a lens of light, sharp at both ends. */
function fxCut(c){ return sheetPic('cut'+c,128,24,g=>{
 const lens=(h,f)=>{ g.fillStyle=f; g.beginPath(); g.moveTo(1,12); g.quadraticCurveTo(64,12-h*2,127,12);
  g.quadraticCurveTo(64,12+h*2,1,12); g.fill(); };
 lens(5.6,`rgba(${c},.25)`); lens(3.4,`rgba(${c},.55)`); lens(1.5,'rgba(255,252,244,1)'); }); }
/** One picture standing on x,y, w wide and h tall, leaning by ang. */
function fxStand(ctx,pic,x,y,w,h,ang){ ctx.save(); ctx.translate(x,y); ctx.rotate(ang); sheetDraw(ctx,pic,-w/2,-h,w,h); ctx.restore(); }
/** Frost: crystals shoot up round the feet, stand a moment and sink. back: the ones behind the figure. */
function fxFrost(ctx,m,back){ const up=fxEase(m.t*10),down=fxEase((m.t/m.max-.62)/.38),pic=fxCrystal();
 for(let i=0;i<11;i++){ const a=i*.571+m.seed,z=Math.sin(a); if((z<0)!==back)continue; const c=Math.cos(a),v=.6+.4*Math.sin(i*2.9+m.seed);
  const h=m.h*(.13+.17*v)*up*(1-down)*m.k; if(h<2)continue; ctx.globalAlpha=(back?.75:.95)*(1-down*.6);
  fxStand(ctx,pic,m.u.x+c*m.h*.21,m.y+4+z*m.h*.035,h*.3,h,c*.5); } }
/** Flames licking up the figure: they start at the feet, thin out and break off. */
function fxFlames(ctx,m,back){ ctx.globalCompositeOperation='lighter';
 const p=m.t/m.max,still=reducedMotion(),live=Math.min(1,m.t*9)*(1-fxEase((p-.45)/.55));
 for(let i=0;i<16;i++){ if((i%3===0)!==back)continue;
  const u=still?.35+(i%5)*.1:(m.t*(1.7+(i%4)*.24)+i*.31)%1,z=Math.sin(i*2.4+m.seed);
  const a=Math.sin(Math.min(1,u*1.15)*Math.PI)*live; if(a<=.02)continue; const H=m.h*(.52-.16*u)*(.7+.3*Math.cos(i*1.7))*m.k;
  const x=m.u.x+z*m.h*.2*(1-u*.35),y=m.y+4-m.h*.6*u*Math.abs(Math.cos(i*1.3));
  const lean=Math.sin(m.t*9+i)*.16-z*.12;
  ctx.globalAlpha=a*.85; fxStand(ctx,fxTongue(false),x,y,H*.46,H,lean);
  ctx.globalAlpha=a*.9; fxStand(ctx,fxTongue(true),x,y,H*.25,H*.56,lean); } }
const FXAURA_BACK=/** @type {Record<string,(ctx:CanvasRenderingContext2D,m:any)=>void>} */({ice:(c,m)=>fxFrost(c,m,true),
 fire:(c,m)=>fxFlames(c,m,true),
 holy(ctx,m){ const a=Math.min(1,m.t*10)*Math.pow(1-m.t/m.max,1.3)*m.k,w=m.h*(.62-.16*m.t/m.max),top=L.stageTop-40; // from above
  ctx.globalCompositeOperation='screen'; ctx.globalAlpha=a*.6; sheetDraw(ctx,fxShaft(),m.u.x-w/2,top,w,m.y+14-top); }});
/** In front of the figure, by element. */
const FXAURA=/** @type {Record<string,(ctx:CanvasRenderingContext2D,m:any)=>void>} */({
 ice(ctx,m){ fxFrost(ctx,m,false); const p=m.t/m.max; // cold breath along the floor
  for(let i=0;i<5;i++)
   fxStamp(ctx,'196,226,246',m.u.x+(i-2)*m.h*.13*(1+p),m.y-2-Math.sin(i*2)*6,m.h*(.12+.08*p),.3*Math.sin(p*Math.PI),true); },
 fire:(ctx,m)=>fxFlames(ctx,m,false),
 poison(ctx,m){ const p=m.t/m.max,a=Math.min(1,m.t*5)*(1-fxEase((p-.4)/.6))*m.k; // fumes that coil round it and rise
  for(let i=0;i<9;i++){ const q=i*.7+m.seed+m.t*(i%2?1.1:-.9),r=m.h*(.13+.05*Math.sin(i*2.2)+.06*p);
   fxStamp(ctx,i%3?'96,150,52':'150,206,84',m.u.x+Math.cos(q)*m.h*(.15+.1*p),m.y-m.h*(.1+.075*i+.12*p)+Math.sin(q)*6,r,a*.42,true); } },
 holy(ctx,m){ const p=m.t/m.max,a=Math.min(1,m.t*12)*Math.pow(1-p,1.6)*m.k; ctx.globalCompositeOperation='screen'; const w=m.h*.3;
  ctx.globalAlpha=a*.55; sheetDraw(ctx,fxShaft(),m.u.x-w/2,m.y-m.h*1.25,w,m.h*1.3); },
 dread(ctx,m){ const p=m.t/m.max,a=Math.min(1,m.t*7)*(1-fxEase((p-.5)/.5))*m.k; // shades climb the body and close over it
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){ const v=j/5*Math.min(1,m.t*2.6),q=i*1.047+m.seed+v*2.4+m.t*.8,k=1-v*.45;
   fxStamp(ctx,j>3?'128,88,200':'26,14,46',m.u.x+Math.cos(q)*m.h*.23*k,m.y-v*m.h*.82+Math.sin(q)*m.h*.03,
    m.h*(.115-.045*v),a*(.85-.35*v),true); } },
 steel:(ctx,m)=>fxCutLine(ctx,m,'255,206,140'),blood:(ctx,m)=>fxCutLine(ctx,m,'226,40,36')});
/** The blade went through here: a line that opens across the body along the blow and closes to nothing. */
function fxCutLine(ctx,m,c){ const p=m.t/m.max,len=m.h*(.5+.4*fxEase(p*2.4))*m.k,th=m.h*.075*Math.pow(1-p,1.4);
 ctx.globalCompositeOperation='lighter'; ctx.translate(m.u.x,m.y-m.h*.5);
 ctx.rotate(m.dir*(.5+.12*Math.sin(m.seed))); ctx.globalAlpha=Math.min(1,(1-p)*2);
 sheetDraw(ctx,fxCut(c),-len/2,-th/2,len,th); }
function fxAuras(ctx,s,dt){ for(const m of s.stains||[])m.t+=dt; s.stains=(s.stains||[]).filter(m=>m.t<FX_STAIN[m.el]);
 for(const m of s.auras||[]){ if(!EXP.combat||m.u.deathP>.5)m.t=m.max; m.t+=dt;
  if(m.t<m.max){ ctx.save(); FXAURA[m.el](ctx,m); ctx.restore(); } }
 s.auras=(s.auras||[]).filter(m=>m.t<m.max); }
/** A critical blow: for a blink the world behind the figures goes dark, so the two of them stand alone. */
function fxCritDark(ctx,s,dt){ if(!(s.critT>0))return; s.critT=Math.max(0,s.critT-dt*2.6); const a=Math.min(1,s.critT*1.6)*.58;
 ctx.fillStyle=`rgba(4,5,10,${a})`; ctx.fillRect(s.focusX-VW,-240,VW*2,VH+480); }
/** The pictures of the effects, painted before the first blow needs them: one a step (stageAhead). True when all are there. */
const FX_PICS=[()=>fxTongue(false),()=>fxTongue(true),fxCrystal,fxShaft,()=>fxCut('255,206,140'),()=>fxCut('226,40,36'),
 ...Object.keys(FX_STAIN).flatMap(el=>[0,1,2].map(n=>()=>fxStainPic(el,n))),
 ...[...Object.values(FX_LIT).map(q=>q.c),'140,240,170'].map(c=>()=>glowPic(fxWash(c))),
 ...[...Object.values(FX_COL),'255,250,236','255,120,90','255,176,80','255,232,170','186,140,255','255,226,176'].map(c=>()=>fxGlow(c)),
 ...['190,225,245','70,56,50','116,176,70','92,62,140','176,186,196','196,226,246','96,150,52','150,206,84','128,88,200','26,14,46']
  .map(c=>()=>fxGlow(c,true))];
function fxAheadStep(){ for(const f of FX_PICS){ const n=SHEET.pics.size; f(); if(SHEET.pics.size!==n)return null; } return true; }
