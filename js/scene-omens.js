/* The Hollow Estate · js/scene-omens.js
   The shadow of an announced attack on stage, and the sign on the plate of whoever is meant (rules: js/combat-foes.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Nothing slides or grows: the light sinks a little for a second while the shadow comes out of the dark. When the party breaks it
   the lantern swells once and the shadow washes out. Shapes: assets/shade-<foe>.webp (dev/make_shades.py). Bright and Dim light show
   shadow and sign, Flickering only that something stands behind the foe, Pitch Black nothing. */
/** Where a shade's feet are across its picture (printed by dev/make_shades.py). */
const SHADES={hulk:.601,miner:.614,revenant:.543,knight:.547,warden:.544,footman:.5,polednice:.66,cook:.6,mold:.576,wolf:.504,
 hound:.532,gnawer:.58,doll:.62,cert:.571,ghoul:.526,leech:.514,widow:.502,shade:.561,bride:.521,spinner:.613,dancer:.493,permonik:.561,
 vodnik:.546,marionette:.548,peddler:.531,ratcatcher:.476,herbwife:.521,
 'wolf-sup':.529,'ghoul-sup':.626,'vodnik-sup':.589,'footman-sup':.513,'polednice-sup':.61,
 'widow-sup':.531,'shade-sup':.595,'spinner-sup':.568,'peddler-sup':.551,'miner-sup':.57,'permonik-sup':.47,'ratcatcher-sup':.48,
 'cert-sup':.579,'hound-sup':.519,'leech-sup':.51,'doll-sup':.493,'cook-sup':.55,'gnawer-sup':.588,'bride-sup':.493,'marionette-sup':.558,
 'dancer-sup':.543,'mold-sup':.608,'herbwife-sup':.526};
/** The four-legged ones: where the eye is (share of the shade's width and height). Repainted = measure it again. */
const SHADE_EYE={wolf:[.135,.39],hound:[.135,.21],'wolf-sup':[.135,.51],'hound-sup':[.135,.3]};
const LIGHT_WARM='236,206,166',LIGHT_COOL='178,190,212',LIGHT_LAMP='255,206,140';
const omenEase=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const shadeOf=f=>foePic(f.key,f.sup);
/** A shade picture, loaded when the first fight needs it; null until it is there. */
const shadeImg=key=>picOf(`assets/shade-${key}.webp`);
/** Fetch the shades of this fight's foes (called as it begins). */
function omenWarm(units){ units.forEach(u=>{ const k=FOE_KIND[u.key]; if(k)shadeImg(shadeOf(u)); if(k==='drag')shadeImg('arm'); }); }
/** A soft pool of light or dark: one small white disc baked per colour, stretched (no gradient per frame). */
const OMEN_POOLS={}; onCanvasesLost(()=>{ for(const k in OMEN_POOLS)delete OMEN_POOLS[k]; });
function omenPool(ctx,x,y,rx,ry,col,a,mode){ if(a<.01)return; let c=OMEN_POOLS[col];
 if(!c){ c=OMEN_POOLS[col]=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d'),f=g.createRadialGradient(64,64,1,64,64,64);
  for(const [p,v] of [[0,1],[.35,.72],[.7,.22],[1,0]])f.addColorStop(p,`rgba(${col},${v})`); g.fillStyle=f; g.fillRect(0,0,128,128); }
 ctx.save(); ctx.globalCompositeOperation=mode; ctx.globalAlpha=a; ctx.drawImage(c,x-rx,y-ry,rx*2,ry*2); ctx.restore(); }
/** The lantern's own quiet light on the wall or floor, just enough for a shadow to show in it. */
function omenLight(ctx,x,y,rx,ry,col,a){ omenPool(ctx,x,y,rx,ry,col,.62*a,'soft-light'); omenPool(ctx,x,y,rx,ry,col,.165*a,'screen'); }
/** Out of doors there is no wall: a bank of moonlit mist stands there for the shadow to fall on, giant as shadows in mountain mist are. */
const omenOutside=()=>isExterior()||summitOn();
/** The light on the ground: the lantern's indoors, the moon's on the snow. */
const omenLamp=()=>omenOutside()?LIGHT_COOL:LIGHT_WARM;
function omenMist(ctx,x,y,rx,ry,a){ for(let i=0;i<9;i++)
 omenPool(ctx,x+rx*(-.8+i*.2),y+ry*.3*Math.sin(i*4.1),rx*.6,ry*(.72+.16*Math.sin(i*2.3)),LIGHT_COOL,.105*a,'screen'); }
/** The mist at its feet, over the shade: it rises out of it. */
function omenFeet(ctx,x,y,rx,ry,a){ for(let i=0;i<4;i++)
 omenPool(ctx,x+rx*(-.6+i*.4),y-ry*.2*(i%2),rx*.62,ry,'92,104,128',.3*a,'source-over'); }
/** What a shadow stands in: the lantern's light on the wall, or the mist. */
function omenGround(ctx,x,y,rx,ry,col,a){ if(omenOutside())omenMist(ctx,x,y,rx,ry,a); else omenLight(ctx,x,y,rx,ry,col,a); }
function omenDim(ctx,a){ if(a<.01)return; ctx.fillStyle=`rgba(2,3,9,${a})`; ctx.fillRect(-300,-300,VW+600,VH+600); }
/** A shade standing on x,y, h tall, leaning by sk, with a fainter second edge behind it (two flames throw two shadows). */
function omenShade(ctx,im,x,y,h,ax,a,sk=0,wide=1){ const w=h*im.width/im.height*wide;
 const one=(k,al,dx)=>{ ctx.save(); ctx.globalAlpha=a*al; ctx.translate(x+dx,y); ctx.transform(1,0,sk,1,0,0);
  ctx.drawImage(im,-w*k*ax,-h*k,w*k,h*k); ctx.restore(); };
 one(1.04,.24,8); one(1,1,0); }
/** Upright phones: the height a shade behind hero v needs to show its head and shoulders over the row of plates. */
function omenOverPlates(v,h){ return PORTRAIT?Math.max(h,v.homeY-omenPlateTop(v)+L.sprite*.62):h; }
function omenPlateTop(v){ return v._plate?v._plate.top:v.homeY-UH(v)*1.3; }
/** A shade standing behind hero v, kept on the screen of an upright phone. */
function omenStand(ctx,im,m,dx,h,a,sk,wide){ const ax=SHADES[shadeOf(m.f)]||.55,w=h*im.width/im.height*wide,x=m.v.homeX+dx;
 omenShade(ctx,im,PORTRAIT?clamp(x,w*ax*.88,Math.max(w*ax*.88,VW-w*(1-ax)*.88)):x,m.v.homeY+2,h,ax,a,sk,wide); }
/** The light a shade behind hero v stands in: on upright phones behind its head, over the plates. */
function omenLightBehind(ctx,x,v,k,rx,ry,col,a){ const vh=UH(v);
 if(PORTRAIT)omenGround(ctx,x,omenPlateTop(v)-L.sprite*.2,vh*1.5,vh*.72,col,(omenOutside()?1.25:1.7)*a);
 else omenGround(ctx,x,v.homeY-vh*k,vh*rx,vh*ry,col,a); }
/** What the drawing needs of the shadow now: ret = how far the light is back, on = 1..0 as it washes out, dip = how dark it is. */
function omenView(C,dt){ const o=C.omen||C.omenGone; if(!o)return null; const off=C.omen?0:C.omenGone.off;
 if(!C.omen){ C.omenGone.off+=dt; if(off>1.8){ C.omenGone=null; return null; } }
 o.age+=dt*(o.fast?1.9:1); const f=omenFoe(o)||C.omenF,v=C.heroes.find(h=>h.uid===o.to)||null; if(!f)return null;
 C.omenF=f; // a foe killed while its shadow stands: the shadow still washes out
 const band=torchBand(); if(band<1||(o.kind!=='wind'&&!v&&band>1))return null;
 const e=omenEase,rm=reducedMotion();
 return {o,f,v,see:band>1,off,on:(1-e(off/1.1))*(rm?1:e((o.age-.3)/.9)),
  how:C.omen?'':C.omenGone.how,dip:rm?0:e(o.age/.4)*(1-e((o.age-.45)/.9)),
  ret:rm?e(o.age/.8):e((o.age-.4)/1.3),there:rm||o.age>.3}; }
const omenBreath=(t,k)=>reducedMotion()?1:1+.0045*Math.sin(t*.95+k);
/* ---- behind the figures ---- */
/** Winds up, or anything in light too poor to say more: the shade rises behind the foe and leans over the party. */
function omenBehindFoe(ctx,m,t){ const im=shadeImg(shadeOf(m.f)),H=Math.max(UH(m.f),L.sprite),h=H*(m.see?1.98:1.6)*omenBreath(t,0);
 if(PORTRAIT&&m.see){ omenOverFoe(ctx,m,t,im,UH(m.f)); return; }
 const x=m.f.homeX-H*.3,a=m.ret*m.on;
 omenDim(ctx,.2*a); omenGround(ctx,x-H*.1,m.f.homeY-H*1.15,H*1.7,H*1.3,LIGHT_WARM,a);
 if(im&&m.there)omenShade(ctx,im,x,m.f.homeY+4,h,SHADES[shadeOf(m.f)]||.55,(m.see?.9:.6)*m.on,.15);
 if(omenOutside())omenFeet(ctx,x,m.f.homeY-H*.08,H*1.1,H*.36,a);
 if(m.see&&!m.off)omenTargets(m.o).forEach(u=>omenPool(ctx,u.homeX,u.homeY+4,L.spacing*.72,17,'5,5,10',.62*a,'source-over')); }
/** The heavy blow on upright phones: its own shade rises beside and over the foe that will strike, against moonlit mist, on the side
 *  where nobody stands. (Thrown over the ground between the two lines it was a torn smudge hanging in the sky. Owner, 2026-12-28.) */
function omenOverFoe(ctx,m,t,im,H){ const f=m.f,C=EXP.combat,a=m.ret*m.on,n=C.enemies.filter(u=>!u.dead),i=n.indexOf(f);
 const side=i>0&&(i===n.length-1||f.homeX>VW/2)?1:-1,h=Math.min(H*1.5,f.homeY-L.stageTop-6)*omenBreath(t,0),ax=SHADES[shadeOf(f)]||.55;
 const w=im?h*im.width/im.height:h*.6,x=clamp(f.homeX+side*H*.34,w*ax*.94,VW-w*(1-ax)*.94);
 omenDim(ctx,.14*a); omenPool(ctx,x,f.homeY-h*.58,h*.95,h*.78,LIGHT_COOL,.34*a,'screen');
 if(im&&m.there)omenShade(ctx,im,x,f.homeY+3,h,ax,.92*m.on,.04);
 if(omenOutside())omenFeet(ctx,x,f.homeY-H*.04,H*.8,H*.2,.8*a);
 omenTargets(m.o).forEach(u=>omenPool(ctx,u.homeX,u.homeY+4,L.spacing*.72,17,'5,5,10',.62*a,'source-over')); }
/** Frightens: it stands behind the hero. */
function omenBehindHero(ctx,m,t){ const v=m.v,vh=UH(v),im=shadeImg(shadeOf(m.f)),a=m.ret*m.on;
 omenDim(ctx,.24*a); omenLightBehind(ctx,v.homeX,v,1.4,1.35,1.2,LIGHT_COOL,a);
 if(im&&m.there)omenStand(ctx,im,m,4,omenOverPlates(v,vh*2.09)*omenBreath(t,1),.84*m.on,-.07,1.06); }
/** Hunts: out of doors it looms in the mist, indoors on the wall, bent over its prey. */
function omenOverPrey(ctx,m,t){ const v=m.v,vh=UH(v),im=shadeImg(shadeOf(m.f)),a=m.ret*m.on,eye=SHADE_EYE[shadeOf(m.f)];
 const side=PORTRAIT&&v.homeX>VW/2?-1:1; // upright phones: its body lies towards the middle of the screen
 omenDim(ctx,.16*a);
 omenLightBehind(ctx,v.homeX+vh*(PORTRAIT&&eye?.3*side:.3),v,1.35,1.5,1.2,PORTRAIT?LIGHT_COOL:LIGHT_WARM,a);
 if(!im||!m.there)return;
 if(!eye){ omenStand(ctx,im,m,vh*(PORTRAIT?.1:.34),omenOverPlates(v,vh*2.02)*omenBreath(t,2),.86*m.on,.13,1.04); return; }
 const h=vh*1.92*omenBreath(t,2),w=h*im.width/im.height,x=v.homeX-side*w*.13;
 const y=v.homeY-vh*.18-(PORTRAIT?L.sprite*.42:0)-h*Math.max(0,eye[1]-.28); // a head held low is lifted over the plates
 ctx.save(); ctx.translate(x,0); ctx.scale(side,1); omenShade(ctx,im,0,y,h,0,.84*m.on); ctx.restore();
 const open=omenEase((m.o.age-2.3)/.9)*(1-Math.max(0,1-Math.abs((t*.21)%1-.5)/.012)); if(open<.02)return; // it blinks
 const ex=x+side*w*eye[0],ey=y-h*(1-eye[1]);
 omenPool(ctx,ex,ey,17,11,'255,186,104',.36*open*m.on,'screen');
 ctx.save(); ctx.globalAlpha=.85*m.on; ctx.fillStyle='#f0c27a'; ctx.beginPath();
 ctx.ellipse(ex,ey,3.8,1.7*open,.32*side,0,6.283); ctx.fill(); ctx.restore(); }
/** Drags: a long arm over the floor, the fingers slowly closing round the feet. */
function omenArm(ctx,m){ const {f,v,o}=m,im=shadeImg('arm'),a=m.ret*m.on,grip=omenEase((o.age-2.2)/2.4),fs=L.sprite/230;
 const x1=v.homeX-(98-7*grip)*fs,x0=PORTRAIT?Math.max(v.homeX+L.spacing*2.4,VW+20):f.homeX+34;
 const w=Math.max(L.spacing*2.4,x0-x1),y=v.homeY+17*fs,col=omenLamp();
 omenDim(ctx,.16*a); omenLight(ctx,x1+w*.42,y+4,w*.74,66*fs,col,2*a); omenLight(ctx,x1+96*fs,y+4,215*fs,58*fs,col,1.9*a);
 if(!im||!m.there)return; const h=(138-10*grip)*fs; ctx.save(); ctx.globalAlpha=.92*m.on; ctx.drawImage(im,x1,y-h*.55,w,h); ctx.restore(); }
/** The shadow itself, drawn before the figures. Returns the view for what comes after them. */
function drawOmen(ctx,C,t,dt){ const m=omenView(C,dt); if(!m)return null; const kind=m.see?m.o.kind:'';
 if(kind==='drag')omenArm(ctx,m); else if(kind==='dread')omenBehindHero(ctx,m,t);
 else if(kind==='hunt')omenOverPrey(ctx,m,t); else omenBehindFoe(ctx,m,t);
 omenDim(ctx,.24*m.dip);
 // the figures sink with the light and whoever is meant stands in the shadow; the plates stay readable
 const s=scene(); (s._plateQ=s._plateQ||[]).unshift(()=>{ omenDim(ctx,.09*m.dip);
  if(m.see&&!m.off&&kind!=='drag')omenTargets(m.o).forEach(u=>{ const h=UH(u);
   omenPool(ctx,u.homeX,u.homeY-h*.45,h*.5,h*.6,'3,3,9',.3*m.ret*m.on,'source-over'); }); });
 return m; }
/** The lantern swells once when the party has broken the shadow. */
function omenGlow(ctx,C,m){ if(!m||m.how!=='broken')return; const u=C.heroes[0]; if(!u)return; const e=omenEase,h=UH(u);
 omenPool(ctx,u.homeX-h*.16,u.homeY-h*.24,VW*.46,VH*.6,LIGHT_LAMP,.3*e(m.off/.5)*(1-e((m.off-.5)/1.3)),'screen'); }
/* ---- the sign on the plate ---- */
/** One small drawing per kind: hammer, claws, eye, hook. */
const OMEN_SIGNS={
 wind(g){ g.beginPath(); g.moveTo(-6.4,-2.2); g.lineTo(-1.2,-7.4); g.lineTo(5,-1.2); g.lineTo(-.2,4); g.closePath(); g.fill();
  g.lineWidth=2.6; g.beginPath(); g.moveTo(2.2,1.4); g.lineTo(7.4,6.6); g.stroke(); },
 hunt(g){ for(const [x,l] of [[-4.6,.86],[0,1],[4.6,.86]]){ 
  g.beginPath(); g.moveTo(x+2.6,-7.4*l); g.quadraticCurveTo(x+2.2,1.2,x-2.6,7.6*l);
  g.quadraticCurveTo(x-1.4,-.4,x+2.6,-7.4*l); g.fill(); } },
 dread(g){ g.lineWidth=1.9; g.beginPath(); g.moveTo(-8,0); g.quadraticCurveTo(0,-8.6,8,0); g.quadraticCurveTo(0,8.6,-8,0);
  g.closePath(); g.stroke(); g.beginPath(); g.ellipse(0,0,2,3.9,0,0,6.283); g.fill(); },
 drag(g){ g.lineWidth=2.4; g.beginPath(); g.moveTo(2.6,-7.2); g.lineTo(2.6,2.2); g.arc(-1.4,2.2,4,0,2.9); g.stroke();
  g.beginPath(); g.moveTo(-8,3.4); g.lineTo(-5.4,-1.8); g.lineTo(-2.7,3.4); g.closePath(); g.fill();
  g.beginPath(); g.arc(2.6,-7.2,1.9,0,6.283); g.fill(); },
 /** Not a threat but a chance: the cracked shield of a foe that stands open. */
 open(g){ g.beginPath(); g.moveTo(0,-8); g.quadraticCurveTo(3.2,-6,6.8,-6); g.quadraticCurveTo(7.4,3.4,0,8.6);
  g.quadraticCurveTo(-7.4,3.4,-6.8,-6); g.quadraticCurveTo(-3.2,-6,0,-8); g.fill();
  g.strokeStyle='#5a4012'; g.lineWidth=2; g.lineJoin='miter'; g.beginPath(); g.moveTo(1.6,-8.6); g.lineTo(-1.7,-3.4); g.lineTo(2,-.4);
  g.lineTo(-1.2,3.2); g.lineTo(.8,9); g.stroke(); }};
/** A sign on a plate: its corner, or on phones, where the plates touch each other or the top bar, hanging from its lower edge (under
    the status chips). */
function plateSign(ctx,q,kind,a,col,rim){ const low=PORTRAIT||SHORT,r=low?12:14.5; ctx.save();
 const disc=(y,rad,c)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(0,y,rad,0,6.283); ctx.fill(); };
 ctx.globalAlpha=a; ctx.translate(low?q.x:q.x-q.w/2+1,low?q.bot+5:q.top);
 disc(1.5,r+2,'rgba(0,0,0,.45)'); disc(0,r,col); ctx.lineWidth=1.6; ctx.strokeStyle=rim; ctx.stroke();
 ctx.scale(r/14.2,r/14.2); ctx.fillStyle=ctx.strokeStyle='#fbe9cf'; ctx.lineCap=ctx.lineJoin='round';
 OMEN_SIGNS[kind](ctx); ctx.restore(); }
/** The gold sign on every foe that stands open. */
function drawOpenSigns(ctx,C){ for(const u of C.enemies)if(u.open&&!u.dead&&u._plate)
 plateSign(ctx,u._plate,'open',u.alpha==null?1:u.alpha,'#7a5a1c','#ffd76a'); }
/** A dull red edge and the kind's sign on the plate of everyone who is meant; drawn after the plates. */
function drawOmenSigns(ctx,m,t){ if(!m||!m.see||m.off)return; const a=omenEase((m.o.age-1.1)/.6); if(a<=0)return;
 const breath=a*(reducedMotion()?1:.72+.28*Math.sin(t*1.7));
 for(const u of omenTargets(m.o)){ const q=u._plate; if(!q)continue; ctx.save();
  const edge=(w,col,e)=>{ ctx.lineWidth=w; ctx.strokeStyle=col; ctx.beginPath();
   ctx.roundRect(q.x-q.w/2-e,q.top-e,q.w+2*e,q.bot-q.top+2*e,3+e); ctx.stroke(); };
  edge(5,`rgba(190,58,44,${.2*breath})`,2); edge(1.8,`rgba(222,92,70,${.85*breath})`,1);
  ctx.restore(); plateSign(ctx,q,m.o.kind,a,'#6d211b','#d98a68'); } }
