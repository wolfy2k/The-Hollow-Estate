/* The Hollow Estate · js/expedition-block.js
   A blocked way: a snow slide lies across the road or the Summit's trail, the ceiling has come down before a door. The party stops,
   the player chooses: one hero clears it with a shovel, or all of them dig with bare hands. Only then
   they go on. Its picture: scene-block.js, its fall: scene-block-fall.js.
   On the road it is a stop of the leg (EXP.roadLeg, eventKind 'blocked'); in a place it lies before the door just chosen, up the
   Summit on the trail to the clearing just chosen (EXP.block).
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** Does something block the way, still to be cleared? */
function blockHere(){ const leg=EXP&&EXP.roadLeg; return !!EXP&&!EXP.over&&!EXP.combat
 &&(EXP.block?!EXP.block.done:!!leg&&leg.eventKind==='blocked'&&!leg.resolved); }
/** What bare hands cost, as it is told: % of max HP and stress for every hero, light for the lantern (a dead one has none to lose). */
function blockPrice(){ const B=TUNE.expedition.blocked;
 return{pct:Math.round(B.hp*100),n:stressRoad(B.stress),light:Math.min(B.light,Math.round(EXP.torch))}; }
/** The party stands before it: what it is, and the choice (blockCards). Nothing else can be done here but turn for home. */
function blockAsk(){ const s=scene(); s.blockFall=1; s.blockOpen=0; s.busy=false; s.hoverObj=false;
 narrate(isExterior()?Tx('A snow slide lies across the road.'):place().blocked,Infinity);
 hint(howTo(Tx('The way has to be cleared. Choose how')));
 tut('blocked',Tx('The way is blocked. A shovel clears it at no other cost. Without one the whole party digs with bare hands, '
  +'for hours in the cold: it costs every hero HP and nerve, and the lantern light.'),true);
 save(); updateHUD(); }
/** On the road the party has walked up to a slide. */
function startRoadBlock(leg){ const s=scene();
 s.extRoadObj={kind:'blocked',name:BLOCK_KEY,p:leg.splitP}; s.curioChoice=false; s.transit=null;
 s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0; blockAsk(); }
/** In a place the way to room `id` is blocked: under a roof it comes down now, out on the Summit it lies there already. */
function blockWay(id){ return summitOn()?summitToBlock(id):blockFalls(id); }
/** The party leaves the clearing and walks up to the slide that lies across the trail (the same as on the road). */
async function summitToBlock(id){ const s=scene(),exp=EXP; s.busy=true; s.blockFall=1; s.blockOpen=0; EXP.block={to:id};
 blockSprite('slide',0); SFX.leave(); save(); updateHUD(); await summitWalk(id,false,null,1); if(EXP!==exp)return;
 s.transit=null; s.doorOff=0; s.partyOff=0; s.partyOffT=0; blockAsk(); }
/** In a room the way to the next one comes down before the party's eyes. */
async function blockFalls(id){ const s=scene(),exp=EXP; s.busy=true; s.blockFall=0; s.blockOpen=0; EXP.block={to:id}; updateHUD();
 SFX.creak(); shake(.8); await blockTrickle(480); if(EXP!==exp)return;
 await tween(TUNE.expedition.blocked.fall,(_e,p)=>{ blockLands(s.blockFall,p); s.blockFall=p; }); if(EXP!==exp)return;
 SFX.rock(); shake(4); blockBillow(); await gsleep(320); if(EXP===exp)blockAsk(); }
/** The whole party closes up to the heap to dig by hand; they set off from there (walkExteriorLeg, walkToRoom, summitWalk). */
async function partyUp(){ const s=scene(),D=blockReach(),ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)}; if(D<1)return;
 s.walking=1; s.facing=1;
 await gaitTween(D,e=>{ s.partyOff=s.partyOffT=D*e/(PORTRAIT?.22:1); s.walkPhase=ph0+gaitPhase(D*e); stepTick(s,last); });
 s.walking=0; }
/** It is cleared: by one hero with a shovel (used up), or by all of them with bare hands (blockPrice); then the party walks on. */
async function clearBlock(shovel){ const s=scene(),exp=EXP; if(s.busy||!blockHere())return; const tool=!!shovel&&EXP.prov.shovel>0;
 s.busy=true; s.hoverObj=false; hint(''); narrRelease(); updateHUD();
 await(tool?errandOut():partyUp()); if(EXP!==exp)return;
 await digThrough(tool); if(EXP!==exp)return;
 const who=errandHero(),say=blockPay(tool,who?who.h:partyHeroes()[0]); msgNote(say); expLog(say);
 if(EXP.block){ EXP.block.done=true; EXP.map.rooms[EXP.block.to].dug=true; } else if(EXP.roadLeg)EXP.roadLeg.resolved=true;
 save(); updateHUD(); await gsleep(500); if(tool)await errandReturn(); if(EXP!==exp||EXP.over)return;
 s.busy=false; if(isExterior())await resumeExteriorLeg(); else if(EXP.block)await walkToRoom(EXP.block.to,''); }
/** The work itself: the heap goes down stage by stage. Bare hands take two goes for each, the heroes in turn. */
async function digThrough(tool){ const s=scene(),B=TUNE.expedition.blocked,who=errandHero(),hs=who?[who.h]:partyHeroes(),goes=tool?1:2;
 for(let i=1,n=0;i<BLOCK_STAGES;i++){ for(let g=0;g<goes;g++){
   await gsleep(B.dig); blockStroke(i+g,tool); s.recoilHero=hs[n++%hs.length].id; s.recoilT=.16; }
  s.blockOpen=i; blockDust(tool?12:9); } }
/** Takes what it costs; returns the sentence that says so. */
function blockPay(tool,h){ const t={h:h.name,g:heroG(h)};
 if(tool){ EXP.prov.shovel--; return Tx('{h} digs the way free. −1 shovel.',t); }
 const B=TUNE.expedition.blocked,P=blockPrice(); EXP.torch=Math.max(0,EXP.torch-B.light);
 partyHeroes().forEach((x,i)=>{ const at=errandSpot(i),hp=hurtHero(x,Math.round(maxHp(x)*B.hp)); addStress(x,B.stress,'a blocked way');
  if(hp>0)floater(at.x,at.y-L.sprite*at.sc-82,Tx('−{hp} HP',{hp}),'#ff8a7a',26); });
 SFX.stress(); flash('120,90,200',.16);
 const say=Tx('The whole party digs with bare hands, for hours in the cold. Every hero: −{pct}% HP and +{n} stress.',P);
 return P.light?`${say} ${Tx('The lantern: −{light} light.',P)}`:say; }
/** A tap on the heap itself takes the shovel; HP is never paid by a stray tap. */
function blockTap(){ if(EXP.prov.shovel>0)return clearBlock(true);
 SFX.deny(); msgNote(Tx('No shovel in the pack. Dig by hand, or turn back')); return Promise.resolve(); }
registerFns({clearBlock});
