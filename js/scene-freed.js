/* The Hollow Estate · js/scene-freed.js
   A rescue is won: the one at the bars steps back, the gate of the last cell swings open and the hero who was held there walks
   out to the party (freePrisoner, called by combatVictory). scene().freed holds how far it is; the hero himself is freedHero
   (js/locations.js), the same one the summary shows and the roster gets. One tap runs it to its end (scene().skip).
   The cell is painted once in parts (cellParts) and laid over the painted wall, so nothing here is drawn anew in a frame.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const FREED_SHUT=.28; // share of the cell's width whose bars stay; the rest is the gate
const FREED_SWING=1.94; // rad the gate turns: past the wall's line, as the open cells of a prison stand
/** The rescue on stage now, or null. */
function freedNow(){ const F=scene().freed; return F&&EXP&&F.exp===EXP&&F.room===EXP.room&&!EXP.combat?F:null; }

/** How far what stands in his way (the key rack of an upright phone, the signs over the doors) has made room, 0..1. */
function freedRoom(){ const F=freedNow(); return F?F.hide:0; }

/* ---- the cell ---- */
/** The parts of the last cell, each a picture of the size of its hole: back (nobody in it), bars (those that stay), gate, who
 *  (the one held there), hands (his, on the bars). B: its box in the wall (prisonNiche). */
function cellParts(g,art){ return intPart('cell|'+[g.key,art.look,art.seed].join('|'),26,()=>{ const {it,pal,B}=art.guest,S=intRes();
 const n=prisonBarsN(B),f=Math.round(FREED_SHUT*n)/n;
 const part=draw=>{ const {c,q}=intCanvas(B.w,B.h+2,S); q.translate(B.w/2-B.x,-B.y); draw(q); intWallShade(q,g.xR-g.xL,g); return c; };
 return {f,back:part(q=>prisonNiche(q,g,it,pal,PRISON_CANDLE)),bars:part(q=>prisonBars(q,B,0,f,false)),
  gate:part(q=>prisonBars(q,B,f,1)),who:part(q=>prisonGuest(q,B)),hands:part(q=>prisonGuestHands(q,B))}; }); }
/** The last cell while it is opened, over the painted wall. */
function drawFreedCell(ctx,g,P,art){ const F=freedNow(); if(!F||!art.guest)return;
 const {B}=art.guest,C=cellParts(g,art),w=B.w,h=B.h+2,x=g.xL+B.x-w/2-P*g.wf,y=g.T+B.y,a=ctx.globalAlpha;
 ctx.drawImage(C.back,x,y,w,h);
 if(F.hide<1){ const k=1-.16*F.hide; ctx.globalAlpha=a*(1-F.hide); // he steps back into the dark
  ctx.drawImage(C.who,x+w*(1-k)*.4,y+h*(1-k)*.8,w*k,h*k); ctx.globalAlpha=a; }
 ctx.drawImage(C.bars,x,y,w,h);
 const t=F.gate*FREED_SWING; ctx.save(); ctx.translate(x+w,y); // the hinge
 ctx.transform(Math.cos(t),-Math.sin(t)*h*.05/w,0,1,0,0); ctx.drawImage(C.gate,-w,0,w,h); ctx.restore();
 if(F.hide<.3){ ctx.globalAlpha=a*(1-F.hide/.3); ctx.drawImage(C.hands,x,y,w,h); ctx.globalAlpha=a; } }
/** Ready the last cell and the figure of who is in it, as jobs of scene-ahead.js. id: the room, back: the way into it. */
function freedAhead(id,back){ const cls=heroOf(mission()); if(!cls)return;
 pressAhead(CLASSES[cls].img,()=>pressFH(L.sprite,true));
 aheadJob('cell:'+id,()=>{ const g=intGeo(),art=_intArt.get(intRoomKey(id,back).key); if(art&&art.guest)cellParts(g,art); return true; }); }

/* ---- the way out ---- */
/** Where he comes out (from) and where he stops (to), and how far left of its place the party waits (off). On a lying screen he
 *  comes down towards the party, facing it, and stops a little behind its line and clear of a raised sword; upright he stands on
 *  the upper row, above it. */
function freedWay(){ const g=intGeo(),art=intRoomArt(EXP.room,intBackId(EXP.room)),B=art.guest&&art.guest.B;
 const x=B?g.xL+B.x+B.w*FREED_SHUT/2:VW*.54,y=g.J+3,sc=g.spr(1)*.82;
 if(PORTRAIT)return {from:{x,y,sc},to:{x:x+L.spacing*.32,y:L.efloor||EFLOOR,sc:1},off:0};
 const s=scene(),lead=partyPos(0).x-s.partyOff,rear=lead-3*L.spacing*.94,room=L.sprite*.24; // the last of them stays on the screen
 const off=Math.min(0,Math.max(x-L.spacing*1.9-lead,room-rear));
 return {from:{x:x+L.spacing*.2,y,sc},to:{x:Math.max(x-L.spacing*.12,partyPos(0).x+L.spacing*1.42),y:y+(FLOOR-y)*.78,sc:.97},off}; }
/** He and his plate. */
function drawFreed(ctx,t,s){ const F=freedNow(); if(!F||!F.out)return;
 const h=F.hero,W=freedWay(),u=F.u,l=(a,b)=>a+(b-a)*u,x=l(W.from.x,W.to.x),y=l(W.from.y,W.to.y),sprH=L.sprite*l(W.from.sc,W.to.sc);
 const an=s.heroAnim[h.id]||(s.heroAnim[h.id]={phase:FR(0,6.28)}),cx=PK_NL[h.cls]||h.cls,A=pressOn()?WALK_ANIM[h.cls]:null;
 an.puff=false; const pose=standPose(an,h,t,s,F.gait,cx)||(F.gait&&A?walkPose(an,A,F.gait,0):null);
 if(an.puff){ footPuff(s,x,y,PORTRAIT?1:-1); s.stepAlt=!s.stepAlt; SFX.step(s.stepAlt); }
 sceneFigureLight(2,x,y,sprH);
 drawSprites(ctx,[[x,y,sprH,cx===h.cls?CLASSES[h.cls].img:`assets/h-${cx}.webp`,
  {flip:!PORTRAIT,sway:0,alpha:Math.min(1,F.out),...figureRim(1),pose,slot:'h'+h.id}]]);
 if(F.plate>.02)drawPlate(ctx,{x,headY:y-sprH,label:h.name.split(' ')[0],
  unit:{side:'hero',hero:h,hp:h.hp,dispHp:h.hp,maxHp:maxHp(h)},chips:[],alpha:F.plate}); }

/* ---- the scene ---- */
/** The rescue from the last blow to the summary: the party comes to the cell, the gate opens, he walks out, they salute him.
 *  s.busy stays on; whoever calls it asks afterwards whether the expedition is still the same. */
async function freePrisoner(hero){ const s=scene(),exp=EXP; summaryArtAhead(hero.cls); await walkIn(freedWay().off); if(EXP!==exp)return;
 try{ await freedScene(s,exp,hero); }finally{ s.skip=false; } }
async function freedScene(s,exp,hero){ const T=TUNE.ms.freed,gone=()=>EXP!==exp,still=reducedMotion();
 const F=s.freed={hero,exp,room:EXP.room,hide:0,gate:0,out:0,u:0,plate:0,gait:null};
 SFX.creak(); await tween(T.back,e=>{ F.hide=e; }); if(gone())return;
 SFX.door(); await tween(T.gate,e=>{ F.gate=e; }); if(gone())return;
 const {from,to}=freedWay(),D=Math.hypot(to.x-from.x,to.y-from.y),ms=gaitDur(D)*T.slow;
 if(still){ F.u=1; await tween(T.back,e=>{ F.out=e; }); }
 else{ let heard=false; await tween(ms,(_e,p)=>{ const e=gaitEase(p,ms); F.out=Math.min(1,p*6); F.u=e; F.gait={d:D*e,D};
  if(p>.45&&!heard){ heard=true; SFX.step(false); } }); } // so short a way is one step
 F.gait=null; F.out=1; if(gone())return;
 SFX.sparkle(); showEvent(Tx('{h} is free',heroTF(hero)),CLASSES[hero.cls].name,{icon:'sign',ms:T.read,now:true});
 tween(T.back,e=>{ F.plate=e; });
 await partyWins(); if(gone())return; await gsleep(T.rest); }
