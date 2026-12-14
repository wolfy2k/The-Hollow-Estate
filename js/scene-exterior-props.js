/* The Hollow Estate — Ještěd · js/scene-exterior-props.js
   Central weathered wooden crossroads signpost with adaptive forward boards
   & scrolled iron lantern, plus 6 richly detailed gothic outdoor props.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_SIGN_META={
 battle:{ic:'⚔',lbl:'Foes',col:'#ff9d8c'},
 curio:{ic:'✦',lbl:'Discovery',col:'#8ce4d8'},
 treasure:{ic:'◆',lbl:'Stash',col:'#ffd76a'},
 rest:{ic:'☾',lbl:'Shelter',col:'#ffc98c'},
 milestone:{ic:'⛺',lbl:'Camp',col:'#fff1bc'},
 empty:{ic:'·',lbl:'Quiet Track',col:'#c6d6e6'}
};
function extSignInfo(r){
 if(r.type==='location')return {ic:'❄',lbl:'New Discovery',col:'#cdb8ff'};
 if(r.uncharted)return {ic:'?',lbl:'Uncharted',col:'#b6d2ec'};
 if(r.type==='battle'){ const th=r.threat||2;
  // bonus gold for winning: bl extra purses of 25–60g each, scaled by this crossroads' depth (darkness can add more)
  const bl=TUNE.exterior.threat.bonusLoot[th-1],lm=extScale(r.depth||0).loot,r10=v=>Math.max(10,Math.round(v/10)*10);
  return {ic:'⚔'.repeat(th),lbl:['Weak foes','Foes','Hard foes'][th-1]+(bl?` · +${r10(bl*25*lm)}–${r10(bl*60*lm)}g`:''),col:['#ffe08c','#ffb07a','#ff8a78'][th-1]}; }
 if(r.type==='milestone'&&r.camp)return {...EXT_SIGN_META.milestone,lbl:'Camp '+r.camp};
 return EXT_SIGN_META[r.type]||EXT_SIGN_META.empty;
}

/** Does this crossroads carry a roadside object (curio / strongbox / shelter / camp)? Deliberately ignores `cleared`:
    the signpost must not shift sideways when the party finishes with the object. */
function extRoomHasObj(rm){ return !!rm&&(rm.type==='curio'||rm.type==='treasure'||rm.type==='rest'||rm.type==='milestone'); }

/* Draw one weathered forward-pointing wooden arrow board nailed to the crossroads signpost. */
function drawSignBoard(ctx,r,postX,by,tilt,bh,bw,hover,rec,interactive,s){
 const tip=17,isMs=r.type==='milestone'||r.type==='location',isLoc=r.type==='location';
 const bx=postX-14;
 const x0=interactive?clamp(bx,10,VW-bw-10):bx,x1=x0+bw;
 const y0=by-bh/2,y1=by+bh/2;
 if(interactive)s.doors.push({id:r.id,x:x0-4,y:y0-3,w:bw+8,h:bh+6});
 sceneLight(x0+bw/2,by,bw*.78,bh*1.6,ctx.globalAlpha); // a board you can pick never sinks into the dark
 ctx.save();
 ctx.translate(postX,by); ctx.rotate(tilt*(PORTRAIT?.020:.036)); ctx.translate(-postX,-by);
 // grounded drop shadow behind plank
 ctx.fillStyle='rgba(3,5,10,.62)';
 ctx.beginPath();
 ctx.moveTo(x0-2,y0+4); ctx.lineTo(x1-tip,y0+4); ctx.lineTo(x1,by+4);
 ctx.lineTo(x1-tip,y1+4); ctx.lineTo(x0-2,y1+4); ctx.closePath(); ctx.fill();
 // notched arrow-shaped timber plank pointing forward along the road
 ctx.beginPath();
 ctx.moveTo(x0+3,y0); ctx.lineTo(x1-tip,y0); ctx.lineTo(x1,by);
 ctx.lineTo(x1-tip,y1); ctx.lineTo(x0+2,y1); ctx.lineTo(x0,by+4); ctx.lineTo(x0+3,by-2); ctx.closePath();
 const pg=ctx.createLinearGradient(0,y0,0,y1);
 if(hover){ pg.addColorStop(0,'#6a4f2a'); pg.addColorStop(.5,'#483318'); pg.addColorStop(1,'#291b0c'); }
 else if(isLoc){ pg.addColorStop(0,'#3d3560'); pg.addColorStop(.5,'#272244'); pg.addColorStop(1,'#14112a'); }
 else if(isMs){ pg.addColorStop(0,'#574322'); pg.addColorStop(.5,'#3a2b14'); pg.addColorStop(1,'#21170a'); }
 else{ pg.addColorStop(0,'#453220'); pg.addColorStop(.5,'#2c1f13'); pg.addColorStop(1,'#170f09'); }
 ctx.fillStyle=pg; ctx.fill();
 // warm lantern light catching the left side of the board near the post
 const lg=ctx.createLinearGradient(x0,by,x0+bw*.55,by);
 lg.addColorStop(0,'rgba(255,204,114,.16)'); lg.addColorStop(1,'rgba(255,204,114,0)');
 ctx.fillStyle=lg; ctx.fill();
 ctx.strokeStyle=hover?'#ffd76a':isLoc?'rgba(196,176,255,.95)':isMs?'rgba(245,212,126,.85)':'rgba(8,10,14,.94)';
 ctx.lineWidth=hover?2.5:isMs?2.0:1.8; ctx.stroke();
 // weathered wood grain bevel lines
 ctx.strokeStyle='rgba(255,222,168,.11)'; ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(x0+14,y0+bh*.28); ctx.lineTo(x1-tip-8,y0+bh*.28);
 ctx.moveTo(x0+20,y0+bh*.74); ctx.lineTo(x1-tip-14,y0+bh*.74); ctx.stroke();
 // uneven drifted snow cap along top plank edge + tiny icicles underneath
 ctx.fillStyle='rgba(218,236,252,.66)';
 ctx.beginPath(); ctx.moveTo(x0+4,y0+.5);
 ctx.quadraticCurveTo(x0+bw*.32,y0-3.2,x0+bw*.58,y0-.2);
 ctx.quadraticCurveTo(x0+bw*.76,y0-2.0,x1-tip-4,y0+.5);
 ctx.lineTo(x1-tip-4,y0+3.0); ctx.lineTo(x0+4,y0+3.0); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(186,222,250,.48)';
 for(const ix of [x0+bw*.28,x0+bw*.66]){
  ctx.beginPath(); ctx.moveTo(ix-2,y1); ctx.lineTo(ix,y1+6); ctx.lineTo(ix+2,y1); ctx.closePath(); ctx.fill();
 }
 // wrought-iron nails where plank meets post
 const nx=clamp(postX,x0+12,x1-22);
 ctx.fillStyle='#151a22';
 ctx.beginPath(); ctx.arc(nx,by-bh*.22,2.3,0,6.283); ctx.arc(nx,by+bh*.22,2.3,0,6.283); ctx.fill();
 // crisp two-line typography (road name + destination type)
 if(rec<.85){
  const info=extSignInfo(r),padL=18,padR=tip+8;
  const maxTxt=bw-padL-padR,cxT=x0+padL+maxTxt/2;
  let title=r.roadName||'Forest Track';
  let fs=bh<40?11:(PORTRAIT?11.5:12.5);
  ctx.font=`700 ${fs}px Cinzel,serif`; ctx.textAlign='center';
  while(ctx.measureText(title).width>maxTxt&&fs>9.2){ fs-=.5; ctx.font=`700 ${fs}px Cinzel,serif`; }
  if(ctx.measureText(title).width>maxTxt){
   while(title.length>5&&ctx.measureText(title+'…').width>maxTxt)title=title.slice(0,-1);
   title+='…';
  }
  ctx.fillStyle=hover?'#fff9e6':'#f2e6cc';
  ctx.fillText(title,cxT,by-bh*.07);
  let sf=bh<40?10.5:(PORTRAIT?11:11.5),sub2=`${info.ic} ${info.lbl}`;
  ctx.font=`700 ${sf}px 'Crimson Pro',Georgia,serif`;
  while(ctx.measureText(sub2).width>maxTxt&&sf>8.6){ sf-=.5; ctx.font=`700 ${sf}px 'Crimson Pro',Georgia,serif`; }
  // dark outline under the type line: the graded colours stay legible on the dark wood
  ctx.lineJoin='round'; ctx.lineWidth=3; ctx.strokeStyle='rgba(6,4,2,.88)'; ctx.strokeText(sub2,cxT,by+bh*.31);
  ctx.fillStyle=hover?'#ffd76a':info.col;
  ctx.fillText(sub2,cxT,by+bh*.31);
 }
 ctx.restore();
}

/* Central snow-dusted crossroads signpost with scrolled iron lantern & adaptive 2–3 forward boards. */
function drawSignpost(ctx,t,roomId,off,interactive,alpha=1){
 const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; }
 if(alpha<=.01)return;
 const adj=(EXP.map&&EXP.map.adj&&EXP.map.adj[roomId])||[];
 if(!adj.length)return;
 const rm=EXP.map.rooms[roomId];
 const hasObj=extRoomHasObj(rm);
 const postX=(PORTRAIT?VW*(hasObj?.22:.30):VW*(hasObj?.59:.68))+(off||0);
 const baseY=PORTRAIT?L.doorFloor+10:FLOOR;
 const rec=interactive?clamp(s.doorRec||0,0,1):0;
 const postH=clamp(PORTRAIT?(EFLOOR-L.stageTop)*.88:L.sprite*1.08,162,282);
 const topY=Math.max(L.stageTop+(PORTRAIT?18:24),baseY-postH);
 if(interactive)s.doorLabelBottom=topY-6;
 ctx.save(); ctx.globalAlpha*=alpha*(1-.62*rec);
 // contact shadow + sculpted snowdrift mound anchoring the post
 ctx.fillStyle='rgba(3,6,12,.58)';
 ctx.beginPath(); ctx.ellipse(postX,baseY+5,44,9,0,0,6.283); ctx.fill();
 extSnowBase(ctx,postX,baseY,42,13);
 // hewn timber vertical post with grain & iron bands
 const pw=16,pg=ctx.createLinearGradient(postX-pw/2,0,postX+pw/2,0);
 pg.addColorStop(0,'#4e3822'); pg.addColorStop(.5,'#2f2113'); pg.addColorStop(1,'#150e08');
 ctx.fillStyle=pg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.roundRect(postX-pw/2,topY,pw,baseY-topY+2,3); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#191f2a'; ctx.fillRect(postX-pw/2-1,topY+14,pw+2,5);
 ctx.fillStyle='rgba(224,240,255,.86)';
 ctx.beginPath(); ctx.ellipse(postX,topY,pw*.76,5,0,Math.PI,0); ctx.closePath(); ctx.fill();
 if(rm&&rm.type==='milestone')extCampSignDressing(ctx,t,postX,topY,rm.camp||0);
 // scrolled wrought-iron bracket & peaked crossroads lantern on party-facing side
 const lx=postX-25,ly=topY+22,glow=.74+.18*(reducedMotion()?0:Math.sin(t*2.1));
 ctx.strokeStyle='#141922'; ctx.lineWidth=2.6; ctx.lineCap='round';
 ctx.beginPath();
 ctx.moveTo(postX-pw/2+1,topY+9); ctx.lineTo(lx-3,topY+9); ctx.lineTo(lx,ly-9);
 ctx.moveTo(postX-pw/2+1,topY+24); ctx.quadraticCurveTo(postX-18,topY+14,lx+5,topY+9); ctx.stroke();
 sceneLight(lx,ly+3,92,92,ctx.globalAlpha);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+3,2,lx,ly+3,64);
 lg.addColorStop(0,`rgba(255,208,118,${.52*glow})`); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+3,64,0,6.283); ctx.fill(); ctx.restore();
 // lantern cap, glass cage & warm flame
 ctx.fillStyle='#191f28';
 ctx.beginPath(); ctx.moveTo(lx-9,ly-6); ctx.lineTo(lx,ly-13); ctx.lineTo(lx+9,ly-6); ctx.closePath(); ctx.fill();
 ctx.fillRect(lx-7,ly-6,14,19);
 ctx.fillStyle=`rgba(255,220,134,${.90*glow})`; ctx.fillRect(lx-4.2,ly-3.5,8.4,13);
 ctx.strokeStyle='#151a22'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(lx,ly-4); ctx.lineTo(lx,ly+10); ctx.stroke();
 // adaptive board sizing so 3 boards ALWAYS fit cleanly above the road even on Short Landscape (900x460)
 const kids=adj.map(id=>EXP.map.rooms[id]).filter(Boolean)
  .sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const locB=locationBoardOf(rm); if(locB)kids.unshift(locB);   // camp: one extra discovery board, on top (the tents cover the lowest board)
 const availH=Math.max(106,(baseY-16)-(topY+24));
 const n=kids.length;
 let bh=PORTRAIT?Math.min(46,Math.floor((availH-6*(n-1))/n)):clamp(Math.floor((availH-8*(n-1))/Math.max(n,2.6)),36,44);
 if(n>=4)bh=Math.max(28,Math.min(bh,Math.floor((availH-6)/n)-2));   // 3 forward boards + the discovery board
 const stepY=n>1?Math.min(PORTRAIT?51:53,Math.floor((availH-bh)/(n-1))):0;
 const stackH=bh+(n-1)*stepY;
 const firstY=topY+22+bh/2+Math.max(0,Math.min(20,(availH-stackH)*.38));
 const bw=PORTRAIT?Math.min(VW*(hasObj?.45:.58),hasObj?172:216):(hasObj?clamp(VW*.165,182,208):clamp(VW*.195,214,258));
 kids.forEach((r,idx)=>{
  const tilt=n===1?0:n===2?(idx===0?-.65:.65):(idx-1);
  const by=firstY+idx*stepY;
  const hover=interactive&&s.hoverDoor===r.id;
  drawSignBoard(ctx,r,postX,by,tilt,bh,bw,hover,rec,interactive,s);
 });
 ctx.restore();
}

/* Outdoor curio / shelter / milestone / roadside-find renderer. */
function drawExteriorObject(ctx,t,roomId,off,interactive,alpha=1,roadObjName=null){
 const s=scene();
 if(interactive)s.objectRect=null;
 if(alpha<=.01)return;
 const roadObj=roadObjName?{name:roadObjName}:(interactive?s.extRoadObj:null);
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let kind='',label='',active=false;
 if(roadObj){
  kind=extPropKind(roadObj.name); label=roadObj.name; active=true;
 }else if(room){
  if(room.type==='milestone'){ kind='milestone'; label='Camp '+(room.camp||'')+(PORTRAIT||SHORT?' · Ride Home':' · Ride Home (safe return)'); active=true; }
  else if((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared){
   kind=room.type==='treasure'?'chest':room.type==='rest'?'shelter':extPropKind(room.curio||'');
   label=room.type==='treasure'?'Snowbound Strongbox':room.type==='rest'?'Hunter’s Lean-To':room.curio;
   active=true;
  }
 }
 if(!active)return;
 const x=(PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+(off||0);
 const y=PORTRAIT?EFLOOR+42:FLOOR;
 if(x<-240||x>VW+240)return;
 const k=clamp(L.sprite/272,.52,1.08);
 const lyTop=Math.max(L.stageTop+28,y-250*k);
 sceneLight(x,y-125*k,150*k,175*k,ctx.globalAlpha*alpha);
 if(interactive){
  const hw=(roadObj?114:98)*k,rx=Math.max(0,x-hw),ry=Math.min(y-235*k,lyTop-24);
  const rw=Math.min(VW-rx,hw*2);
  s.objectRect={x:rx,y:ry,w:rw,h:(y+18)-ry};
 }
 const hover=interactive&&!!s.hoverObj;
 ctx.save(); ctx.globalAlpha*=alpha;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(interactive){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-96*k,8,x,y-96*k,(hover?215:185)*k);
  const col=kind==='milestone'?'255,218,128':'255,190,100';
  og.addColorStop(0,`rgba(${col},${(hover?.34:.18)+.08*pulse})`); og.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(x,y-96*k,(hover?215:185)*k,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(interactive){
  ctx.strokeStyle=hover?'#ffd76a':kind==='milestone'?`rgba(255,224,132,${.42*pulse+.22})`:`rgba(255,200,90,${.30*pulse+.16})`;
  ctx.lineWidth=(hover?3.4:2.4)/k; ctx.beginPath(); ctx.ellipse(x,y+6,hover?94:86,hover?18:16,0,0,6.283); ctx.stroke();
 }
 ctx.save(); ctx.translate(x,y+8); ctx.scale(1,.18);
 const osh=ctx.createRadialGradient(0,0,8,0,0,118);
 osh.addColorStop(0,'rgba(0,0,0,.74)'); osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh; ctx.beginPath(); ctx.arc(0,0,118,0,6.283); ctx.fill(); ctx.restore();
 if(kind==='coach')extPropCoach(ctx,x,y);
 else if(kind==='shrine')extPropShrine(ctx,t,x,y);
 else if(kind==='well')extPropWell(ctx,x,y);
 else if(kind==='shelter')extPropShelter(ctx,t,x,y);
 else if(kind==='milestone'){ sceneLight(x-160*k,y-50*k,240*k,125*k,ctx.globalAlpha); extPropCamp(ctx,t,x,y,room.camp||1); } // camp fires light the tents
 else if(kind==='cairn')extPropCairn(ctx,x,y);
 else if(kind==='cart')extPropCart(ctx,x,y);
 else if(kind==='gibbet')extPropGibbet(ctx,t,x,y);
 else if(kind==='kiln')extPropKiln(ctx,t,x,y);
 else if(kind==='woodpile')extPropWoodpile(ctx,x,y);
 else if(kind==='highseat')extPropHighSeat(ctx,x,y);
 else { propChest(ctx,x,y); extSnowBase(ctx,x,y,88); }
 ctx.restore();
 if(interactive)extObjectLabel(ctx,t,label,x,y,k,kind==='milestone',hover,s);
 ctx.restore();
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
 return 'chest';
}

/* Sculpted multi-lobe snowdrift that melts naturally into the road surface (never a flat oval). */
function extSnowBase(ctx,x,y,rx,ry=15){
 ctx.save();
 const g=ctx.createLinearGradient(0,y-ry*1.4,0,y+7);
 g.addColorStop(0,'#d4e7f8'); g.addColorStop(.48,'#6c8aa8');
 g.addColorStop(.82,'rgba(30,46,66,.85)'); g.addColorStop(1,'rgba(18,30,46,0)');
 ctx.fillStyle=g;
 ctx.beginPath();
 ctx.moveTo(x-rx,y+5);
 ctx.quadraticCurveTo(x-rx*.62,y-ry*.85,x-rx*.22,y-ry*.62);
 ctx.quadraticCurveTo(x+rx*.12,y-ry*1.12,x+rx*.52,y-ry*.58);
 ctx.quadraticCurveTo(x+rx*.82,y-ry*.42,x+rx,y+5);
 ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(226,242,255,.45)'; ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.moveTo(x-rx*.86,y); ctx.quadraticCurveTo(x-rx*.34,y-ry*.82,x+rx*.14,y-ry*.86);
 ctx.quadraticCurveTo(x+rx*.56,y-ry*.64,x+rx*.86,y+1); ctx.stroke();
 ctx.restore();
}

function extObjectLabel(ctx,t,label,x,y,k,isMs,hover,s){
 ctx.save(); ctx.textAlign='center';
 let txt=label;
 if(s&&s.curioChoice){
  const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
  if(hover)txt=hasItem?`Click · Use ${PROVISIONS[curio.item].n}`:'Click · Search Bare-handed';
 }
 let fs=13.5; ctx.font=`700 ${fs}px Cinzel,serif`;
 let tw=ctx.measureText(txt).width;
 if(tw>VW-44){ fs=Math.max(10.5,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`; tw=ctx.measureText(txt).width; }
 const ly=Math.max(L.stageTop+28,y-250*k);
 const lx=clamp(x,tw/2+14,Math.max(tw/2+14,VW-tw/2-14));
 ctx.fillStyle=hover?'rgba(74,56,24,.95)':isMs?'rgba(42,32,14,.90)':'rgba(4,7,12,.84)';
 ctx.beginPath(); ctx.roundRect(lx-tw/2-9,ly-17,tw+18,24,5); ctx.fill();
 if(s&&s.objectRect){ // the plate is wider than the object: tapping the label itself must work too
  const r=s.objectRect,x0=Math.min(r.x,lx-tw/2-9),y0=Math.min(r.y,ly-17);
  r.w=Math.max(r.x+r.w,lx+tw/2+9)-x0; r.h=Math.max(r.y+r.h,ly+7)-y0; r.x=x0; r.y=y0; }
 ctx.strokeStyle=hover?'#ffd76a':isMs?'#ffd76a':'rgba(201,164,92,.65)'; ctx.lineWidth=hover?2.2:1.5; ctx.stroke();
 ctx.fillStyle=hover?'#fffdf2':isMs?'#fff4cf':'#ffe9b8'; ctx.fillText(txt,lx,ly);
 ctx.fillStyle=hover?'#fff4c2':'#ffd76a'; ctx.font='900 16px Cinzel,serif';
 ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.8)';
 const my=ly+22+Math.sin(t*3)*2.5;
 ctx.strokeText('▼',x,my); ctx.fillText('▼',x,my);
 ctx.restore();
}

/* Helper: draw a detailed spoked iron-rimmed carriage wheel. */
function extWheel(ctx,cx,cy,r,spokes=10){
 ctx.save(); ctx.translate(cx,cy);
 ctx.strokeStyle='#12161d'; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.6; ctx.beginPath(); ctx.arc(0,0,r-1,0,6.283); ctx.stroke();
 ctx.strokeStyle='rgba(205,228,248,.32)'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(0,0,r+2.5,-Math.PI*.85,-Math.PI*.15); ctx.stroke();
 ctx.strokeStyle='#2f1f10'; ctx.lineWidth=2.3;
 for(let i=0;i<spokes;i++){
  const a=i*Math.PI*2/spokes;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke();
 }
 ctx.fillStyle='#24180c'; ctx.strokeStyle='#b4904a'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.arc(0,0,r*.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}

/* 1. Overturned Manor Coach: the village carriage body (baked, campCarriageSprite) pitched into the drift on a
   broken front wheel, rear wheel in the air, a dark cracked window, the spilled trunk and the snapped shaft. */
function extPropCoach(ctx,x,y){
 extCoachTrunk(ctx,x-108,y-9);
 ctx.save(); ctx.lineCap='round'; // snapped shaft lying in front of the coach
 ctx.strokeStyle='#120c07'; ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(x-148,y+2); ctx.lineTo(x-74,y-18); ctx.stroke();
 ctx.strokeStyle='#4a321d'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(x-147,y); ctx.lineTo(x-75,y-20); ctx.stroke();
 ctx.restore();
 ctx.save(); ctx.translate(x+8,y-4); ctx.rotate(-.3);
 ctx.strokeStyle='#100c08'; ctx.lineWidth=5; ctx.lineCap='round';          // undercarriage: perch and leaf springs
 ctx.beginPath(); ctx.moveTo(-58,-26); ctx.lineTo(60,-26); ctx.stroke();
 ctx.strokeStyle='#2a2b2e'; ctx.lineWidth=2.4;
 for(const sx of [-44,46]){ ctx.beginPath(); ctx.moveTo(sx-20,-31); ctx.quadraticCurveTo(sx,-21,sx+20,-31); ctx.stroke(); }
 const sp=campCarriageSprite(); ctx.drawImage(sp,-130,-172,sp.width/CAMP_PX,sp.height/CAMP_PX);
 ctx.fillStyle='#0a1019'; ctx.strokeStyle='#8a7040'; ctx.lineWidth=2;      // dark, cracked window
 ctx.beginPath(); ctx.roundRect(-22,-98,44,30,4); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(176,214,244,.42)'; ctx.lineWidth=1; ctx.beginPath();
 for(const [ex,ey] of [[-20,-95],[4,-97],[-14,-70],[19,-77]]){ ctx.moveTo(-8,-84); ctx.lineTo(ex,ey); }
 ctx.stroke();
 ctx.fillStyle='rgba(92,26,30,.82)'; ctx.beginPath(); ctx.moveTo(10,-97); ctx.lineTo(21,-97); ctx.lineTo(21,-62);
 ctx.lineTo(17,-68); ctx.lineTo(13,-60); ctx.quadraticCurveTo(12,-80,10,-97); ctx.fill();   // torn curtain
 ctx.fillStyle='#242a34'; ctx.fillRect(55,-102,10,14);                     // the coach lamp, long dark
 ctx.fillStyle='rgba(120,140,160,.3)'; ctx.fillRect(57,-99,6,9);
 extWheel(ctx,46,-24,30,10);
 extBrokenWheel(ctx,-44,-24,30);
 ctx.restore();
 extSnowBase(ctx,x,y,118,18);
}
/** A wheel with a smashed arc: rim and spokes missing on one side, splinters at the break. */
function extBrokenWheel(ctx,cx,cy,r){
 ctx.save(); ctx.translate(cx,cy); ctx.lineCap='round';
 const a0=Math.PI*.35,a1=Math.PI*1.75;
 ctx.strokeStyle='#12161d'; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(0,0,r,a0,a1); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.6; ctx.beginPath(); ctx.arc(0,0,r-1,a0,a1); ctx.stroke();
 ctx.strokeStyle='#2f1f10'; ctx.lineWidth=2.3;
 for(let i=0;i<10;i++){ const a=i*Math.PI/5; if(a<a0-.1||a>a1+.1)continue;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke(); }
 ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(.2)*r*.55,Math.sin(.2)*r*.55);
 ctx.lineTo(Math.cos(.28)*r*.62,Math.sin(.28)*r*.5); ctx.stroke();                           // snapped spoke
 ctx.fillStyle='#24180c'; ctx.strokeStyle='#8a7040'; ctx.lineWidth=1.6;
 ctx.beginPath(); ctx.arc(0,0,r*.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}
/** The spilled luggage trunk: iron-bound lid, brass corners, grain and a cap of snow. */
function extCoachTrunk(ctx,x,y){
 ctx.save(); ctx.translate(x,y); ctx.rotate(.14);
 const tk=ctx.createLinearGradient(-24,-18,24,12); tk.addColorStop(0,'#4d331e'); tk.addColorStop(1,'#1a1009');
 ctx.fillStyle=tk; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.roundRect(-24,-17,48,29,3); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(12,7,3,.5)'; ctx.lineWidth=.9;
 for(const gy of [-10,-2,6]){ ctx.beginPath(); ctx.moveTo(-22,gy); ctx.quadraticCurveTo(0,gy+1.5,22,gy-.5); ctx.stroke(); }
 ctx.strokeStyle='#14171d'; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(-24,-7); ctx.lineTo(24,-7);
 ctx.moveTo(-13,-17); ctx.lineTo(-13,12); ctx.moveTo(13,-17); ctx.lineTo(13,12); ctx.stroke();
 ctx.fillStyle='#8a7040'; for(const [cx0,cy0] of [[-24,-17],[20,-17],[-24,8],[20,8]])ctx.fillRect(cx0,cy0,4,4);
 ctx.fillStyle='#1a1d24'; ctx.fillRect(-3,-9,6,5);
 ctx.fillStyle='rgba(226,238,252,.85)'; ctx.beginPath(); ctx.moveTo(-25,-16);
 ctx.quadraticCurveTo(-6,-23,25,-17); ctx.quadraticCurveTo(4,-14,-25,-16); ctx.fill();
 ctx.restore();
}

