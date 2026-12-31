/* The Hollow Estate · js/scene-exterior-props.js
   Central weathered wooden crossroads signpost with adaptive boards & scrolled iron lantern, plus the outdoor props.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_SIGN_META={
 battle:{ic:'⚔',lbl:Tx('Foes'),col:'#ff9d8c'},
 curio:{ic:'✦',lbl:Tx('Curio'),col:'#8ce4d8'},
 treasure:{ic:'◆',lbl:Tx('Stash'),col:'#ffd76a'},
 rest:{ic:'☾',lbl:Tx('Lean-to'),col:'#ffc98c'},
 person:{ic:'♙',lbl:Tx('Somebody'),col:'#f0cfa0'},
 milestone:{ic:'⛺',lbl:Tx('Camp'),col:'#fff1bc'},
 empty:{ic:'·',lbl:`${Tx('Quiet track')} · ${Tx('calm')}`,col:'#c6d6e6'}
};
/** The one road board of a run's last camp: no way on, the carriage goes home (a tap asks, like the carriage). */
const ROAD_END_BOARD=/** @type {any} */({id:'end',type:'end',roadName:'Old Village Post-Road'});
function extSignInfo(r,at=EXP.room){ // at: the crossroads the board stands at
 if(r===ROAD_END_BOARD)return {ic:'⌂',lbl:Tx('The way home'),col:'#ffd76a'};
 if(summitOn())return summitSignInfo(r,at); // a trail up the summit
 if(r.type==='location'){ const n=gateQuests(locationById(r.id.slice(4))).length;
  return {ic:'✦',lbl:Tx('Go in')+(n?` · ${Txn(n,'{n} quest','{n} quests')}`:''),col:'#cdb8ff'}; }
 if(signHidden(r))return {ic:'?',col:'#b6d2ec',lbl:Tx('Unseen in the dark'),short:Tx('Unseen')};
 return signVeil(r,extSignFull(r)); }
/** A road board's signpost in full light: foes with their Fit and gold, finds with their hint (signVeil dims it). What somebody met on
    the road has changed says also what it was, crossed out before the new like an old price: `was` the Fit word, `wasPay` the gold;
    `bet`: the new gold is there only if the wager is won. */
function extSignFull(r){
 if(r.type==='battle'){ const th=r.threat||2,w=wagerPays(r),x=w?2*w.stake:0;
  // everything a win pays (loot + bonus purses)
  const g=roadBoardGold(r),r10=v=>Math.max(10,Math.round(v/10)*10),pay=n=>`+${numT(r10(g[0]+n))}–${gFmt(r10(g[1]+n))}`;
  const fit=roadBoardFit(r),old=roadBoardFit(r,true); // the party as it is now: the word and colour of the embark Fit chip
  return {short:fit?Tx('{label} fight',{label:fit.label}):'',
   was:old&&fit&&old.label!==fit.label?old.label:'',wasPay:w?pay(0):'',bet:!!w,ic:'⚔'.repeat(th),
   lbl:(fit?fit.label:[Tx('Weak foes'),Tx('Foes'),Tx('Hard foes')][th-1])+` · ${pay(x)}${w?w.prize==='crest'?' ◆':' ♟':''}`,
   col:fit?FIT_COL[FIT_LABELS.indexOf(fit.label)]:['#ffe08c','#ffb07a','#ff8a78'][th-1]}; }
 if(r.type==='milestone'&&r.camp){ const x=campPay(r.camp),e=EXP.escort; // the old messenger pays there too, and a crest
  return {...EXT_SIGN_META.milestone,wasPay:e?'+'+gFmt(x):'',
   lbl:`${Tx('Camp {camp}',{camp:r.camp})} · +${gFmt(x+(e?e.gold:0))}${e?' ◆':''}`}; }
 if(r.type==='person')return {...EXT_SIGN_META.person, // at a turning nobody can tell who, until there
  lbl:r.turning?`${Tx('Somebody')} · ${Tx('a turning')}`:PEOPLE[r.who].n};
 const hint=extSignHint(r); if(hint)return {...EXT_SIGN_META[r.type],lbl:EXT_SIGN_META[r.type].lbl+' · '+hint};
 return EXT_SIGN_META[r.type]||EXT_SIGN_META.empty;
}
/** A labelled Curio's hint, or that a board is a turning (one crossroads more); '' for any other board. */
function extSignHint(r){
 if(r.type==='curio')return EXT_SIGN_HINTS[r.curio||'']||'';
 return r.turning?Tx('a turning'):'';
}
/** Does this crossroads carry a roadside object (curio / strongbox / shelter / camp)? Deliberately ignores `cleared`:
    the signpost must not shift sideways when the party finishes with the object. */
function extRoomHasObj(rm){ return !!rm&&(roomHasThing(rm)||rm.type==='milestone'); }
/** Where a signpost stands on screen (x, party at rest); is there something beside it? */
function extPostX(rm){ const obj=extPostObj(rm); return PORTRAIT?VW*(obj?(summitOn()?.17:.22):.30):VW*(obj?.59:.68); }
function extPostObj(rm){ return extRoomHasObj(rm)||!!rm&&summitOn()&&(rm.type==='boss'||!!rm.peak); } // also his seat, the cross
/** Opacity of what the party leaves behind on a part of a split leg: gone just before the next thing enters the screen. */
function extPartFade(tr){ const to=tr.to!=null&&EXP.map.rooms[tr.to];
 const seen=tr.enterRoadObj?VW*(PORTRAIT?.5:.26)+130*clamp(L.sprite/272,.52,1.08):tr.enterRoom&&to?VW-extPostX(to)+50:0;
 return clamp(((tr.dist||0)-seen-(tr.travelled||0))/(VW*.2),0,1); }
/** How brightly a crossroads' signpost lantern burns, 0 (out) … 1: the party lights it from its own lantern, so it follows the
    light and fades between its bands. The camp fire keeps a camp's signpost bright. */
function signpostLight(room){ if(room&&room.type==='milestone')return 1;
 const B=TUNE.torch,v=clamp(EXP.torch,0,100),P=[[0,0],[1,.25],[B.dim,.45],[B.bright,.78],[B.radiant,1],[101,1]];
 const i=Math.max(1,P.findIndex(p=>v<p[0])),[a,x]=P[i-1],[b,y]=P[i]; return x+(y-x)*(v-a)/(b-a); }
/** Outline of a board: a notched hand-hewn plank with a split end, a wood chip and an arrow tip. */
function signPlankPath(ctx,x0,y0,bw,bh,tip){ const x1=x0+bw,y1=y0+bh,by=y0+bh/2; ctx.beginPath();
 ctx.moveTo(x0+3,y0); ctx.lineTo(x0+bw*.44,y0+.6); ctx.lineTo(x0+bw*.47,y0+2.6); ctx.lineTo(x0+bw*.5,y0+.3);
 ctx.lineTo(x1-tip,y0); ctx.lineTo(x1,by); ctx.lineTo(x1-tip,y1);
 ctx.lineTo(x0+2,y1); ctx.lineTo(x0,by+4.5); ctx.lineTo(x0+4.5,by+.5); ctx.lineTo(x0+1,by-3); ctx.closePath(); }
/** How wide the boards are: with an object beside them long, but never onto the well or a label. */
function signBoardW(hasObj){ return PORTRAIT?Math.min(VW*(!hasObj?.635:summitOn()?.42:.48),!hasObj?240:summitOn()?172:192)
 :hasObj?Math.min(VW*.272,(summitOn()?clamp(VW*.162,140,228):clamp(VW*.18,194,228))):clamp(VW*.214,236,284); }
function signBoardX(postX,bw){ return clamp(postX-15,10,VW-bw-10); } // their left end: a little behind the post, never off the screen
/* One arrow board bolted to the signpost (`lit`: signpostLight; boards that always read and the one pointed at stay bright). */
function drawSignBoard(ctx,r,postX,by,tilt,bh,bw,hover,rec,interactive,s,lit=1,at=EXP.room){
 const info=extSignInfo(r,at),hard=info.ic==='⚔⚔⚔',tip=18,isLoc=r.type==='location',isMs=isLoc||r.type==='milestone';
 const x0=interactive?signBoardX(postX,bw):postX-15,x1=x0+bw,y0=by-bh/2,y1=by+bh/2;
 if(interactive&&doorsLive(s))s.doors.push({id:r.id,x:x0-4,y:y0-5,w:bw+8,h:bh+10});
 const k=hover||isMs?1:lit; sceneLight(x0+bw/2,by,bw*(.62+.16*k),bh*(1.1+.5*k),ctx.globalAlpha*(.62+.38*k));
 const O={x0,x1,y0,y1,bw,bh,by,postX,tilt,tip,hover,k,isLoc,isMs,hard,info,title:rec<.85?signTitle(r):'',done:summitOn()&&roomDone(r)};
 const key=[bw,bh,tilt,x0-postX,hover?1:0,k.toFixed(2),r.type,info.ic,info.lbl,info.was||'',info.wasPay||'',info.col,O.title,O.done?1:0,
   summitOn()?1:0,PORTRAIT?1:0].join('|');
 still(ctx,`board|${r.id}|${r.type}`,key,x0-14,y0-16,bw+28,bh+36,g=>paintSignBoard(g,O));
}
/** What is written big on a board: where it leads. A path bought from the smuggler goes by her name. */
function signTitle(r){ if(isExterior()&&EXP.map.rooms[EXP.room].path===r.id)return Tx('Smuggler’s Path');
 return r.type==='location'?r.roadName:r.roadName?Tx(r.roadName):(summitOn()?summitTrail(r):Tx('Forest Track')); }
/** The board itself: plank, straps, snow and lettering. O: see drawSignBoard. */
function paintSignBoard(ctx,{x0,x1,y0,y1,bw,bh,by,postX,tilt,tip,hover,k,isLoc,isMs,hard,info,title,done}){
 ctx.save();
 ctx.translate(postX,by); ctx.rotate(tilt*(PORTRAIT?.020:.036)); ctx.translate(-postX,-by);
 ctx.fillStyle='rgba(2,4,9,.7)';
 ctx.beginPath(); ctx.moveTo(x0-2,y0+4.5); ctx.lineTo(x1-tip,y0+4.5); ctx.lineTo(x1+1,by+4.5);
 ctx.lineTo(x1-tip,y1+4.5); ctx.lineTo(x0-2,y1+4.5); ctx.closePath(); ctx.fill();
 signPlankPath(ctx,x0,y0,bw,bh,tip);
 const pg=ctx.createLinearGradient(0,y0,0,y1);
 if(hover){ pg.addColorStop(0,'#72542b'); pg.addColorStop(.5,'#4c3518'); pg.addColorStop(1,'#281a0b'); }
 else if(summitOn()){ pg.addColorStop(0,'#5c6470'); pg.addColorStop(.5,'#3a414c'); pg.addColorStop(1,'#1d2129'); } // enamel trail plate
 else if(isLoc){ pg.addColorStop(0,'#413766'); pg.addColorStop(.5,'#272144'); pg.addColorStop(1,'#120f26'); }
 else if(isMs){ pg.addColorStop(0,'#5d4723'); pg.addColorStop(.5,'#3c2c14'); pg.addColorStop(1,'#1e1509'); }
 else if(hard){ pg.addColorStop(0,'#4d2c22'); pg.addColorStop(.5,'#311b15'); pg.addColorStop(1,'#180c09'); }
 else{ pg.addColorStop(0,'#493521'); pg.addColorStop(.5,'#2d1f13'); pg.addColorStop(1,'#150e08'); }
 ctx.fillStyle=pg; ctx.fill();
 const lg=ctx.createLinearGradient(x0,by,x0+bw*.58,by);
 lg.addColorStop(0,'rgba(255,206,116,.22)'); lg.addColorStop(1,'rgba(255,206,116,0)');
 ctx.fillStyle=lg; ctx.fill();
 ctx.strokeStyle=hover?'#ffd76a':isLoc?'rgba(202,182,255,.95)':isMs?'rgba(245,212,126,.88)':'#05080f';
 ctx.lineWidth=hover?2.6:2.3; ctx.lineJoin='round'; ctx.stroke();
 if(summitOn())for(const [k,c] of [[0,'#b8312f'],[1,'#e8ecf2'],[2,'#b8312f']]){ ctx.fillStyle=String(c); // the red-white-red mark
  ctx.fillRect(x0+6+Number(k)*3,y0+4,3,bh-8); }
 // wood grain furrows + claw/iron hazard marks on Hard Foes or brass trim on Curio/Stash
 ctx.strokeStyle='rgba(10,6,3,.48)'; ctx.lineWidth=1.1;
 ctx.beginPath(); ctx.moveTo(x0+22,y0+bh*.27); ctx.lineTo(x1-tip-8,y0+bh*.29);
 ctx.moveTo(x0+24,y0+bh*.75); ctx.lineTo(x1-tip-12,y0+bh*.73); ctx.stroke();
 if(hard){
  ctx.strokeStyle='rgba(255,120,96,.42)'; ctx.lineWidth=1.3;
  for(let c=0;c<3;c++){ ctx.beginPath(); ctx.moveTo(x1-tip-14+c*3.5,y0+5); ctx.lineTo(x1-tip-18+c*3.5,y0+14); ctx.stroke(); }
 }else if(isMs||'✦◆✧✺'.includes(info.ic)){
  ctx.fillStyle=isLoc?'#cdb8ff':'#c9a458';
  ctx.beginPath(); ctx.arc(x1-tip-4,by,2.1,0,6.283); ctx.fill();
 }
 // forged wrought-iron mounting strap & rivets clamping plank to post
 const nx=clamp(postX,x0+11,x1-24);
 ctx.fillStyle='#181e28'; ctx.strokeStyle='#05080f'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.roundRect(nx-4.5,y0+2.5,9,bh-5,1.5); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#5c6878';
 ctx.beginPath(); ctx.arc(nx,by-bh*.25,1.7,0,6.283); ctx.arc(nx,by+bh*.25,1.7,0,6.283); ctx.fill();
 // uneven drifted snow pillow along upper plank edge + icicles below
 ctx.fillStyle='rgba(222,239,254,.78)';
 ctx.beginPath(); ctx.moveTo(x0+4,y0+.5);
 ctx.quadraticCurveTo(x0+bw*.28,y0-3.8,x0+bw*.54,y0-.3);
 ctx.quadraticCurveTo(x0+bw*.76,y0-2.6,x1-tip-3,y0+.5);
 ctx.lineTo(x1-tip-3,y0+3.2); ctx.lineTo(x0+4,y0+3.2); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(190,224,252,.56)';
 for(const [ix,ih] of [[x0+bw*.26,7],[x0+bw*.64,5.5],[x0+bw*.71,8]]){
  ctx.beginPath(); ctx.moveTo(ix-2,y1); ctx.lineTo(ix,y1+ih); ctx.lineTo(ix+2,y1); ctx.closePath(); ctx.fill(); }
 if(k<1){ ctx.fillStyle=`rgba(3,6,13,${.5*(1-k)})`; signPlankPath(ctx,x0,y0-4,bw,bh+8,tip); ctx.fill(); } // dark wood, clear lettering
 if(title)drawSignBoardText(ctx,title,info,x0,by,bh,bw,tip,hover);
 if(done&&title)doneBadge(ctx,x1-tip+1,by,7.5); // in the arrow's tip, clear of the words
 ctx.restore();
}
/* Board typography: the road's name, under it what waits there (signRows: one line, or two when the gold needs its own). */
function drawSignBoardText(ctx,title,info,x0,by,bh,bw,tip,hover){
  const padL=20,padR=tip+8,maxTxt=bw-padL-padR,cxT=x0+padL+maxTxt/2,rows=signRows(ctx,info,maxTxt,bh),two=rows.length>1;
  let fs=two?10.5:bh<36?11:(PORTRAIT?11.5:12.5);
  ctx.font=`700 ${fs}px Cinzel,serif`; ctx.textAlign='center';
  while(ctx.measureText(title).width>maxTxt&&fs>9.2){ fs-=.5; ctx.font=`700 ${fs}px Cinzel,serif`; }
  if(ctx.measureText(title).width>maxTxt){
   while(title.length>5&&ctx.measureText(title+'…').width>maxTxt)title=title.slice(0,-1); title+='…'; }
  const ty=by-bh*(two?.15:.07);
  ctx.lineJoin='round'; ctx.lineWidth=2.6; ctx.strokeStyle='rgba(5,4,2,.85)'; ctx.strokeText(title,cxT,ty);
  ctx.fillStyle=hover?'#fff9e6':'#f4e8ce'; ctx.fillText(title,cxT,ty);
  rows.forEach((row,i)=>drawSignRow(ctx,row,cxT,by+bh*(!two?.31:i?.4:.125),maxTxt,two?10:bh<36?10.5:PORTRAIT?11:11.5,
   hover?'#ffd76a':info.col));
}
/** What a board says under its name, row by row: {t words, ic a mark, old crossed out, col}. An old value stands before the new one;
    where gold old and new find no room beside the rest they take a line of their own, on a low board the old gold gives way.
    \uFE0E: a crest or bust drawn as a sign, never as an emoji. */
function signRows(ctx,info,max,bh){ const cut=info.wasPay?info.lbl.lastIndexOf(' · '):-1,words=cut<0?info.lbl:info.lbl.slice(0,cut);
 const head=[{ic:info.ic},info.was&&{t:info.was,old:1},{t:words}].filter(Boolean); if(cut<0)return [head];
 const [sum,prize]=info.lbl.slice(cut+3).split(' '),col=info.bet?'#ffd76a':'',was={t:info.wasPay,old:1},
  pay=[info.bet&&{pic:'wager',col},{t:sum,col},prize&&{t:prize+'\uFE0E',col,k:prize==='◆'?.68:.9}].filter(Boolean);
 const one=[...head,{t:'·'},was,...pay]; if(signRowWidth(ctx,one,9.4)<=max)return [one];
 return bh>=33?[head,[was,...pay]]:[[...head,{t:'·'},...pay]]; }
/** Width of one part of a row (k = its share of the letter size), and of the row. */
function signPartWidth(ctx,p,sf){ if(p.t)ctx.font=`700 ${sf*(p.k||1)}px 'Crimson Pro',Georgia,serif`;
 return p.ic?wayMarkWidth(p.ic,sf*1.35):p.pic?sf*1.2:ctx.measureText(p.t).width; }
function signRowWidth(ctx,row,sf){ return row.reduce((a,p)=>a+signPartWidth(ctx,p,sf),(row.length-1)*sf*.32); }
function drawSignRow(ctx,row,cx,ty,max,sf,col){
 while(signRowWidth(ctx,row,sf)>max&&sf>8.6)sf-=.2;
 let x=cx-signRowWidth(ctx,row,sf)/2; ctx.textAlign='left';
 for(const p of row){ const w=signPartWidth(ctx,p,sf),ink=p.old?'#a89a80':p.col||col;
  if(p.ic)drawWayMark(ctx,p.ic,x,ty-sf*.32,sf*1.35,ink);
  else if(p.pic)ctx.drawImage(wayPic(p.pic,ink),x,ty-sf*.92,w,w);
  else{ const y=ty-(p.k?sf*(1-p.k)*.3:0);
   ctx.lineWidth=3; ctx.strokeStyle='rgba(6,4,2,.9)'; ctx.fillStyle=ink; inkText(ctx,p.t,x,y); }
  if(p.old){ ctx.strokeStyle='#e0694a'; ctx.lineWidth=1.5; ctx.beginPath();
   ctx.moveTo(x-1.5,ty-sf*.22); ctx.lineTo(x+w+1.5,ty-sf*.34); ctx.stroke(); }
  x+=w+sf*.32; }
 ctx.textAlign='center'; }
/** The bare post of a signpost, with its iron, frost and the snow at its foot. */
function paintSignPost(ctx,postX,topY,baseY,postH){
 fxGroundShade(ctx,postX+10,baseY+3,52,9,summitOn()?.34:.6);
 // gnarled hand-hewn oak post (wider base flare, slight natural crook, heavy ink & bark splits)
 const trail=summitOn(),pw=trail?11:18,pg=ctx.createLinearGradient(postX-pw/2-2,0,postX+pw/2+2,0); // up the summit: a steel trail pole
 pg.addColorStop(0,trail?'#9aa4b4':'#5c4126'); pg.addColorStop(.46,trail?'#4e5664':'#332314'); pg.addColorStop(1,trail?'#1a1e26':'#120b06');
 ctx.fillStyle=pg; ctx.strokeStyle='#04070d'; ctx.lineWidth=2.6; ctx.lineJoin='round';
 ctx.beginPath();
 ctx.moveTo(postX-pw*.62,baseY+2); ctx.quadraticCurveTo(postX-pw*.52,baseY-postH*.5,postX-pw*.46-1.5,topY+3);
 ctx.lineTo(postX-1,topY-3); ctx.lineTo(postX+pw*.48-1,topY+2);
 ctx.quadraticCurveTo(postX+pw*.46,baseY-postH*.48,postX+pw*.64,baseY+2);
 ctx.closePath(); ctx.fill(); ctx.stroke();
 // vertical bark splits, windward frost crust & forged iron base/neck collars
 ctx.strokeStyle='rgba(8,5,2,.65)'; ctx.lineWidth=1.3;
 ctx.beginPath(); ctx.moveTo(postX-2,topY+18); ctx.lineTo(postX-3,topY+76);
 ctx.moveTo(postX+3,baseY-82); ctx.lineTo(postX+4,baseY-18); ctx.stroke();
 ctx.strokeStyle='rgba(214,234,254,.44)'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.moveTo(postX-pw*.46-.5,topY+6); ctx.quadraticCurveTo(postX-pw*.5,baseY-postH*.5,postX-pw*.58,baseY-8); ctx.stroke();
 ctx.fillStyle='#181f2a'; ctx.strokeStyle='#04070d'; ctx.lineWidth=1.8;
 ctx.fillRect(postX-pw*.52-1,topY+13,pw+1,6); ctx.strokeRect(postX-pw*.52-1,topY+13,pw+1,6);
 ctx.fillRect(postX-pw*.64,baseY-18,pw*1.28,8); ctx.strokeRect(postX-pw*.64,baseY-18,pw*1.28,8);
 extSnowBase(ctx,postX,baseY+2,44,15);
 ctx.fillStyle='rgba(228,242,255,.9)';
 ctx.beginPath(); ctx.ellipse(postX-1,topY,pw*.74,5.5,-.06,Math.PI,0); ctx.closePath(); ctx.fill();
}
/* Central hand-hewn crossroads signpost with forged iron fittings, frost crust & scrolled iron lantern. */
function drawSignpost(ctx,t,roomId,off,interactive,alpha=1){
 const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; s.signBox=null; }
 if(alpha<=.01)return; const adj=(EXP.map&&EXP.map.adj&&EXP.map.adj[roomId])||[],rm=EXP.map.rooms[roomId];
 if(!adj.length&&!(rm&&rm.type==='milestone'))return;
 const hasObj=extPostObj(rm),postX=extPostX(rm)+(off||0),baseY=vergeY(),rec=interactive?clamp(s.doorRec||0,0,1):0;
 const postH=clamp(PORTRAIT?(EFLOOR-L.stageTop)*.97:L.sprite*1.2,170,310);
 const topY=Math.max(L.stageTop+(PORTRAIT?18:24),baseY-postH);
 ctx.save(); ctx.globalAlpha*=alpha*(1-.62*rec);
 still(ctx,`post|${roomId}`,[baseY-topY,postH,summitOn()?1:0].join('|'),postX-62,topY-14,138,baseY-topY+40,
  g=>paintSignPost(g,postX,topY,baseY,postH)); const pw=summitOn()?11:18;
 if(rm&&rm.type==='milestone')extCampSignDressing(ctx,t,postX,topY,rm.camp||0);
 const lit=signpostLight(rm); drawSignpostLantern(ctx,t,postX,topY,pw,lit,rm&&rm.type==='milestone'?1:clamp(EXP.torch/100,0,1));
 const kids=adj.map(id=>EXP.map.rooms[id]).filter(Boolean)
  .sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const locB=locationBoardOf(rm); if(locB)kids.unshift(locB);
 if(!adj.length)kids.push(ROAD_END_BOARD);
 const back=summitBackOut(kids,roomId),availH=Math.max(106,(baseY-16)-(topY+24))-(back?SUMMIT_STUB.h+8:0),n=kids.length;
 let bh=PORTRAIT?Math.min(40,Math.floor((availH-6*(n-1))/n)):clamp(Math.floor((availH-8*(n-1))/Math.max(n,2.6)),33,39);
 if(n>=4)bh=Math.max(28,Math.min(bh,Math.floor((availH-6)/n)-2));
 const stepY=n>1?Math.min(54,Math.floor((availH-bh)/(n-1))):0,stackH=bh+(n-1)*stepY;
 const firstY=topY+22+bh/2+Math.max(0,Math.min(26,(availH-stackH)*.38));
 const bw=signBoardW(hasObj); if(interactive){ s.doorLabelBottom=topY-6;
  s.signBox={x:postX-(back?SUMMIT_STUB.left:12),r:signBoardX(postX,bw)+bw+2,y:firstY-bh/2-4}; } // to the tips of the boards
 kids.forEach((r,idx)=>{
  const tilt=n===1?0:n===2?(idx===0?-.65:.65):(idx-1);
  drawSignBoard(ctx,r,postX,firstY+idx*stepY,tilt,bh,bw,interactive&&s.hoverDoor===r.id,rec,interactive,s,lit,roomId);
 });
 if(back)summitBackBoard(ctx,back,postX,n?firstY+(n-1)*stepY+bh/2+10+SUMMIT_STUB.h/2:firstY,rec,interactive,s,lit);
 ctx.restore();
}
/* Scrolled wrought-iron bracket and peaked gothic crossroads lantern in black iron, with the party's own glass and flame in it
   (lanternGlass: `left` 0..1 = how full). `lit` 0 (out) … 1 is its glow on the night around; a weak flame gutters. */
function drawSignpostLantern(ctx,t,postX,topY,pw,lit=1,left=1){
 const lx=postX-28,cy=topY+28,rm=reducedMotion(),gutter=rm||lit>=.6?1:1+(.6-lit)*Math.sin(t*9.7)*Math.sin(t*4.3);
 const glow=lit>0?(.76+.18*(rm?0:Math.sin(t*2.1))+.1*(flameFlicker(t,postX*.01)-.9))*gutter*(.8+.2*lit):0,R=22+52*lit;
 ctx.save(); ctx.translate(lx,topY); sheetLay(ctx,'post.bracket|'+pw,-3,2,33,29,g=>{ // its middle at 0, the post 28 to the right
  g.strokeStyle='#0d121a'; g.lineWidth=3; g.lineCap='round'; g.beginPath();
  g.moveTo(28-pw*.5,10); g.quadraticCurveTo(10,5,0,11); g.lineTo(0,13);
  g.moveTo(28-pw*.5,27); g.quadraticCurveTo(9,14,7,10); g.stroke(); }); ctx.restore();
 sceneLight(lx,cy,8+96*lit,10+90*lit,ctx.globalAlpha*(.3+.7*lit)); // a dying lamp clears little of the dark
 const q=Math.round(lit*8)/8; ctx.save(); ctx.globalCompositeOperation='screen'; // its colour in 9 steps, so 9 pictures at most
 softGlow(ctx,`0:255,${Math.round(190+22*q)},${Math.round(90+32*q)}:1 .55:255,168,72:.345 1:255,156,60:0`,lx,cy,R,R,.58*glow); ctx.restore();
 ctx.save(); ctx.translate(lx,topY+11); ctx.rotate(extSway(t,postX*.01)*.05); ctx.translate(0,17); // it swings from the bracket
 sheetLay(ctx,'post.lamp',-14,-20,28,35,postLampArt);
 ctx.translate(0,1.6); ctx.scale(.8,.8); lanternGlass(ctx,0,0,left,t,rm); ctx.restore(); }
/** The lamp's black iron with snow on its roof, round the middle of the glass's place. */
function postLampArt(g){ g.lineCap='round'; g.fillStyle='#171e28'; g.strokeStyle='#04070d'; g.lineWidth=1.8;
 g.beginPath(); g.moveTo(-10.5,-8); g.lineTo(0,-17); g.lineTo(10.5,-8); g.closePath(); g.fill(); g.stroke(); // roof
 g.fillStyle='rgba(224,240,255,.85)'; // snow on it
 g.beginPath(); g.moveTo(-8.5,-8.5); g.lineTo(0,-16.5); g.lineTo(5,-11.5); g.closePath(); g.fill();
 g.fillStyle='#141a23'; g.beginPath(); g.rect(-7.6,-8,15.2,19.5); g.fill(); g.stroke(); // frame and foot
 g.fillRect(-9,11,18,2.4); }
/* Outdoor curio / shelter / milestone / roadside-find renderer. */
const RAMP_OBJSHADE='0:0,0,0:1 .068:0,0,0:1 1:0,0,0:0'; // the soft shadow under an object, darkest in the middle
function drawExteriorObject(ctx,t,roomId,off,interactive,alpha=1,roadObjName=null){
 const s=scene();
 if(interactive){ s.objectRect=null; s.objFoot=null; }
 if(alpha<=.01)return;
 const roadObj=roadObjName?{name:roadObjName}:(interactive?s.extRoadObj:null);
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let kind='',label='',active=false,spent=false;
 if(roadObj){
  kind=extPropKind(roadObj.name); label=findCurio(roadObj.name).n; active=true;
 }else if(room){
  if(room.type==='milestone'){ kind='milestone'; active=true;
   // portrait: a longer plate runs under the boards; the flag there names the camp
   label=PORTRAIT||SHORT?Tx('Ride home'):Tx('Camp {x}{x2}',{x:(room.camp||''),x2:(SHORT?` · ${Tx('Ride home')}`:` · ${
     Tx('Ride home (safe return)')}`)}); }
  else if(room.type==='person'){ spent=!!room.cleared; kind='person'; label=PEOPLE[room.who].n; active=!spent; }
  else if(roomHasThing(room)){
   spent=!!room.cleared; kind=room.type==='treasure'?'chest':room.type==='rest'?'shelter':extPropKind(room.curio||'');
   label=room.type==='treasure'?Tx('Roadside Stash'):room.type==='rest'?Tx('Hunter’s Lean-To'):findCurio(room.curio).n;
   active=!spent;
  }
 }
 if(!active&&!spent)return; // a finished object stays, spent: no halo, label or tap
 const x=(PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+(off||0),y=vergeY();
 if(x<-240||x>VW+240)return;
 const fit=kind==='person'?(y-L.stageTop-58)/personTop(room.who):9; // room for his name over him
 const k=Math.min(clamp(L.sprite/272,.52,1.08),Math.max(.2,fit));
 const rise=kind==='person'?personTop(room.who)+22:250; // a name hangs over a hat, not on it
 const lyTop=Math.max(L.stageTop+28,y-rise*k);
 sceneLight(x,y-125*k,150*k,175*k,ctx.globalAlpha*alpha);
 if(interactive&&!spent){
  const hw=(roadObj?114:98)*k,rx=Math.max(0,x-hw),ry=Math.min(y-235*k,lyTop-24);
  const rw=Math.min(VW-rx,hw*2);
  s.objectRect={x:rx,y:ry,w:rw,h:(y+18)-ry};
  if(FOOT_EXT[kind]!=null)setObjFoot(x,objFeetY(y),k,FOOT_EXT[kind]);
 }
 const hover=interactive&&!spent&&!!s.hoverObj;
 ctx.save(); ctx.globalAlpha*=alpha;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(interactive&&!spent){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const col=kind==='milestone'?'255,218,128':'255,190,100',r=(hover?215:185)*k;
  softGlow(ctx,`0:${col}:1 1:${col}:0`,x,y-96*k,r,r,(hover?.34:.18)+.08*pulse); ctx.restore();
 }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(interactive&&!spent){
  ctx.strokeStyle=hover?'#ffd76a':kind==='milestone'?`rgba(255,224,132,${.42*pulse+.22})`:`rgba(255,200,90,${.30*pulse+.16})`;
  ctx.lineWidth=(hover?3.4:2.4)/k; ctx.beginPath(); ctx.ellipse(x,y+6,hover?94:86,hover?18:16,0,0,6.283); ctx.stroke();
 }
 softGlow(ctx,RAMP_OBJSHADE,x,y+8,118,118*.18,.74);
 drawExteriorPropByKind(ctx,t,kind,x,y,k,room,spent);
 ctx.restore();
 if(interactive&&!spent)extObjectLabel(ctx,t,label,x,y,k,kind==='milestone',hover,s,rise);
 ctx.restore();
}
/* Dispatch to the specific outdoor curio, shelter or camp art renderer. */
function drawExteriorPropByKind(ctx,t,kind,x,y,k,room,spent=false){
 if(kind==='coach')extPropCoach(ctx,t,x,y);
 else if(kind==='shrine')extPropShrine(ctx,t,x,y);
 else if(kind==='well')extPropWell(ctx,t,x,y);
 else if(kind==='shelter')extPropShelter(ctx,t,x,y);
 else if(kind==='person')extPropPerson(ctx,t,x,y,k,room.who);
 else if(kind==='milestone'){ sceneLight(x-160*k,y-50*k,240*k,125*k,ctx.globalAlpha); extPropCamp(ctx,t,x,y,room.camp||1);
  } // camp fires light the tents
 else if(kind==='cairn')extPropCairn(ctx,t,x,y);
 else if(kind==='cart')extPropCart(ctx,t,x,y);
 else if(kind==='gibbet')extPropGibbet(ctx,t,x,y);
 else if(kind==='kiln')extPropKiln(ctx,t,x,y);
 else if(kind==='woodpile')extPropWoodpile(ctx,t,x,y);
 else if(kind==='highseat')extPropHighSeat(ctx,t,x,y);
 else if(kind==='bell')extPropBell(ctx,t,x,y);
 else if(kind==='scarecrow')extPropScarecrow(ctx,t,x,y);
 else if(kind==='icehole')extPropIceHole(ctx,t,x,y);
 else { propChest(ctx,x,y,t,spent); extSnowBase(ctx,x,y,88); }
}
function extPropKind(name){
 if(/Coach/.test(name))return 'coach';
 if(/Shrine/.test(name))return 'shrine';
 if(/Well/.test(name))return 'well';
 if(/Cairn/.test(name))return 'cairn';
 if(/Cart/.test(name))return 'cart';
 if(/Gibbet/.test(name))return 'gibbet';
 if(/Kiln/.test(name))return 'kiln';
 if(/Woodcutter/.test(name))return 'woodpile';
 if(/High Seat/.test(name))return 'highseat';
 if(/Bell/.test(name))return 'bell';
 if(/Scarecrow/.test(name))return 'scarecrow';
 if(/Ice-Fisher/.test(name))return 'icehole';
 return 'chest';
}
