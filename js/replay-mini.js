/* The Hollow Estate · js/replay-mini.js
   The small view of a recorded fight: it plays inside the Archive's window, on the page of its week (and on a hero's page the preview of a
   skill, js/skill-show.js). The figures and blows are those of the
   real stage (js/replay.js), without the place around them, without the dock, and with a plain bar over every head. The village stays where
   it is behind the window: whatever is pressed outside the view puts the replay away first (replayDrop).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The small stage is always laid out this large and then drawn to the size of the page. */
const MINI={w:540,h:246,top:2,dock:14,spacing:60,gap:92,sprite:128};
const replayMini=()=>!!RP&&RP.mini;
/** Page px to one px of the stage's layout: 1, but on the small stage. */
const stageK=cv=>replayMini()?Math.max(.2,cv.clientWidth/MINI.w):1;
/** Line up the figures of the small view: the party, and the foes {key, sup} it meets. */
function miniAhead(foes){ partyAhead(partyHeroes());
 new Set(foes.map(f=>foePic(f.key,f.sup))).forEach(k=>pressAhead(`assets/e-${k}.webp`,()=>pressFH(MINI.sprite,false))); }
/** Is the page of week w open? */
const miniPage=w=>!!$('#modal-root .arch')&&!archFoes()&&archSel()===w;
/** Put the view on the open page, in place of its text. */
function miniMount(){ const box=RP.show?showBox(RP.show.id):$('#modal-root .arch .ros-detail');
 if(!box||box.querySelector('.rp-mini'))return !!box;
 RP.top=RP.top??box.scrollTop; RP.at=innerWidth+'x'+innerHeight;
 box.innerHTML=RP.show?skillShowHTML():`<div class="rp-mini"><div class="arch-top"><div class="arch-name"><h3>${
  fightFoes({foes:RP.rec.start.foes})}</h3>
   <span class="small" id="rp-round"></span></div><span class="arch-nav">${uiBtn({label:barIcon('close'),flat:true,act:'replayClose',
    cls:'ros-nav',
    aria:Tx('Back to the page')})}</span></div>
  <canvas id="game" role="img"></canvas><div id="msg"></div><div id="rp-bar"></div></div>`;
 if(RP.show)showSee(box); else box.scrollTop=0;
 $('#game').addEventListener('pointerdown',replayTap); _layoutKey=''; UI.screen='expedition'; msgReset(); startLoop();
  return true; }
/** The HUD of the small view: the round and the bar. */
function miniHUD(){ if(RP.show){ setHTML($('#rp-bar'),skillShowBar()); sceneLabel(); return; }
 const r=$('#rp-round'),C=EXP.combat; if(!r||!C)return;
 r.textContent=[Tx('Week {week}',{week:RP.w}),Tx('Round {x} of {n}',{x:Math.max(1,C.round),n:RP.rec.end.r})].join(' · ');
 setHTML($('#rp-bar'),replayBarHTML()); sceneLabel(); }
/** Nothing but the figures: a dark floor that fades into the page. */
function miniGround(ctx){ ctx.fillStyle='#100e0c'; ctx.fillRect(-VW,-VH,VW*3,VH*3);
 ctx.save(); ctx.translate(VW/2,FLOOR+2); ctx.scale(1,.085); const g=ctx.createRadialGradient(0,0,20,0,0,VW*.52);
 g.addColorStop(0,'rgba(126,98,58,.5)'); g.addColorStop(.6,'rgba(84,64,40,.3)'); g.addColorStop(1,'rgba(60,46,30,0)');
 ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,VW*.52,0,6.283); ctx.fill(); ctx.restore(); }
/** The plate of the small view: life, a hero's stress under it, and who acts or is meant. The name only where it can be read. */
function miniPlate(ctx,u,x,head,mark){ const k=stageK($('#game')),w=L.spacing-14,h=clamp(4.5/k,5,8),y=head-8-h-(u.side==='hero'?h*.7+1:0);
 const bar=(by,bh,f,col)=>{ ctx.fillStyle='rgba(0,0,0,.8)'; ctx.fillRect(x-w/2-1,by-1,w+2,bh+2); ctx.fillStyle='rgba(120,96,80,.35)';
  ctx.fillRect(x-w/2,by,w,bh); ctx.fillStyle=col; ctx.fillRect(x-w/2,by,w*clamp(f,0,1),bh); };
 const f=u.dispHp/u.maxHp; ctx.globalAlpha=u.plateA;
 if(u.trailHp>u.dispHp)bar(y,h,u.trailHp/u.maxHp,'#f0e2c8');
 if(u.trailHp>u.dispHp){ ctx.fillStyle='#c93a3a'; ctx.fillRect(x-w/2,y,w*clamp(f,0,1),h); }
 else bar(y,h,f,u.dd?'#ff2e2e':f>.5?'#c93a3a':f>.25?'#e07a2e':'#ff4030');
 if(u.side==='hero')bar(y+h+2,h*.55,(u.dispStress??u.hero.stress)/200,u.hero.stress>=100?'#ff8a3a':'#9db8ff');
 if(mark){ ctx.strokeStyle=mark; ctx.lineWidth=1.6/Math.min(1,k); ctx.strokeRect(x-w/2-2.5,y-2.5,w+5,h+5+(u.side==='hero'?h*.55+2:0)); }
 if(k>=.85||u.dd){ ctx.textAlign='center'; ctx.font=`700 ${k>=.85?11:11/k}px Cinzel,serif`; ctx.fillStyle=u.dd?'#ff8b7a':'#e6d8b4';
  ctx.fillText((k>=.85?plateName(unitLabel(u),w+14,u.side).label:'')+(u.dd?' ☠':''),x,y-5); }
 ctx.globalAlpha=1; }
/** The replay goes without a word and the village is itself again; what stands in the window is no longer current. */
function replayDrop(){ if(!RP)return; const s=scene(),turned=RP.at&&RP.at!==innerWidth+'x'+innerHeight;
 G=RP.G; RP=null; EXP=null; resolveQueue.length=0;
 AHEAD.q=AHEAD.q.filter(j=>!/^(prop|room|map|mountains|burn)/.test(j.key)); // nothing more to paint for its stage
 msgReset(); resetSceneAfterRun();
 Object.assign(s,{speed:stageSpeed(),particles:[],floaters:[],projectiles:[],flight:0,winded:false,hitStop:0,vig:0,flash:0}); _layoutKey='';
  UI.screen='hub'; if(turned)requestAnimationFrame(()=>{ if(UI.screen==='hub')render(); }); } // the village did not hear of the new size
/* Before anything else hears of it: a press outside the small view ends it, and the keys lead through it. */
window.addEventListener('click',e=>{ if(!replayMini())return; const t=/** @type {HTMLElement} */(e.target),
 b=/** @type {HTMLElement|null} */(t.closest&&t.closest('[data-act]'));
 if(b&&!t.closest('.rp-mini')&&!(b.dataset.act==='modalBackdrop'&&t!==b))replayDrop(); },true);
window.addEventListener('keydown',e=>{ if(!replayMini())return; const t=/** @type {HTMLElement} */(e.target),
 on=/** @type {HTMLElement|null} */(t.closest&&t.closest('button,[data-act]'));
 if(on&&(e.key===' '||e.key==='Enter')&&!(on.dataset.act==='modalBackdrop'))return;
 if(replayKey(e))e.stopImmediatePropagation(); },true);
window.addEventListener('resize',()=>{ if(replayMini())barMark(); }); // the rest of the village follows once the replay is closed
