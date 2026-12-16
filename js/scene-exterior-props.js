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
 empty:{ic:'·',lbl:'Quiet Track · long, calm',col:'#c6d6e6'}
};
function extSignInfo(r){
 if(r.type==='location')return {ic:'❄',lbl:'New Discovery',col:'#cdb8ff'};
 if(r.uncharted)return {ic:'?',lbl:'Uncharted',col:'#b6d2ec'};
 if(r.type==='battle'){ const th=r.threat||2;
  // bonus gold for winning: bl extra purses of 25–60g each, scaled by this crossroads' depth (darkness can add more)
  const bl=TUNE.exterior.threat.bonusLoot[th-1],lm=extScale(r.depth||0).loot,r10=v=>Math.max(10,Math.round(v/10)*10);
  return {ic:'⚔'.repeat(th),lbl:['Weak foes','Foes','Hard foes'][th-1]+(bl?` · +${r10(bl*25*lm)}–${r10(bl*60*lm)}g`:''),col:['#ffe08c','#ffb07a','#ff8a78'][th-1]}; }
 if(r.type==='milestone'&&r.camp)return {...EXT_SIGN_META.milestone,lbl:'Camp '+r.camp};
 const hint=extSignHint(r); if(hint)return {...EXT_SIGN_META[r.type],lbl:EXT_SIGN_META[r.type].lbl+' · '+hint};
 return EXT_SIGN_META[r.type]||EXT_SIGN_META.empty;
}
/** A labelled Discovery / Stash board's hint (stable per crossroads), or '' for any other board. */
function extSignHint(r){
 if(r.type==='curio')return EXT_SIGN_HINTS[r.curio||'']||'';
 return r.type==='treasure'?EXT_STASH_HINTS[(r.id||0)%EXT_STASH_HINTS.length]:'';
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
 drawSignBoardText(ctx,r,x0,by,bh,bw,tip,hover,rec);
 ctx.restore();
}
/* Two-line board typography (road name and destination type). */
function drawSignBoardText(ctx,r,x0,by,bh,bw,tip,hover,rec){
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
 drawSignpostLantern(ctx,t,postX,topY,pw);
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
/* Scrolled wrought-iron bracket and peaked crossroads lantern. */
function drawSignpostLantern(ctx,t,postX,topY,pw){
 // scrolled wrought-iron bracket & peaked crossroads lantern on party-facing side
 const lx=postX-25,ly=topY+22,glow=.74+.18*(reducedMotion()?0:Math.sin(t*2.1))+.1*(flameFlicker(t,postX*.01)-.9),
  swing=extSway(t,postX*.01)*.05;
 ctx.strokeStyle='#141922'; ctx.lineWidth=2.6; ctx.lineCap='round';
 ctx.beginPath();
 ctx.moveTo(postX-pw/2+1,topY+9); ctx.lineTo(lx-3,topY+9); ctx.lineTo(lx,ly-9);
 ctx.moveTo(postX-pw/2+1,topY+24); ctx.quadraticCurveTo(postX-18,topY+14,lx+5,topY+9); ctx.stroke();
 sceneLight(lx,ly+3,92,92,ctx.globalAlpha);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+3,2,lx,ly+3,64);
 lg.addColorStop(0,`rgba(255,208,118,${.52*glow})`); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+3,64,0,6.283); ctx.fill(); ctx.restore();
 // lantern cap, glass cage & warm flame; it swings a little on its bracket
 ctx.save(); ctx.translate(lx,ly-9); ctx.rotate(swing); ctx.translate(-lx,-(ly-9));
 ctx.fillStyle='#191f28';
 ctx.beginPath(); ctx.moveTo(lx-9,ly-6); ctx.lineTo(lx,ly-13); ctx.lineTo(lx+9,ly-6); ctx.closePath(); ctx.fill();
 ctx.fillRect(lx-7,ly-6,14,19);
 ctx.fillStyle=`rgba(255,220,134,${.90*glow})`; ctx.fillRect(lx-4.2,ly-3.5,8.4,13);
 ctx.strokeStyle='#151a22'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(lx,ly-4); ctx.lineTo(lx,ly+10); ctx.stroke(); ctx.restore();
}
/* Outdoor curio / shelter / milestone / roadside-find renderer. */
function drawExteriorObject(ctx,t,roomId,off,interactive,alpha=1,roadObjName=null){
 const s=scene();
 if(interactive){ s.objectRect=null; s.objFoot=null; }
 if(alpha<=.01)return;
 const roadObj=roadObjName?{name:roadObjName}:(interactive?s.extRoadObj:null);
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let kind='',label='',active=false,spent=false;
 if(roadObj){
  kind=extPropKind(roadObj.name); label=roadObj.name; active=true;
 }else if(room){
  if(room.type==='milestone'){ kind='milestone'; label='Camp '+(room.camp||'')+(PORTRAIT||SHORT?' · Ride Home':' · Ride Home (safe return)'); active=true; }
  else if((room.type==='curio'||room.type==='treasure'||room.type==='rest')){
   spent=!!room.cleared; kind=room.type==='treasure'?'chest':room.type==='rest'?'shelter':extPropKind(room.curio||'');
   label=room.type==='treasure'?'Snowbound Strongbox':room.type==='rest'?'Hunter’s Lean-To':room.curio;
   active=!spent;
  }
 }
 if(!active&&!spent)return; // a finished object stays, spent: no halo, label or tap
 const x=(PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+(off||0);
 const y=PORTRAIT?EFLOOR+42:FLOOR;
 if(x<-240||x>VW+240)return;
 const k=clamp(L.sprite/272,.52,1.08);
 const lyTop=Math.max(L.stageTop+28,y-250*k);
 sceneLight(x,y-125*k,150*k,175*k,ctx.globalAlpha*alpha);
 if(interactive&&!spent){
  const hw=(roadObj?114:98)*k,rx=Math.max(0,x-hw),ry=Math.min(y-235*k,lyTop-24);
  const rw=Math.min(VW-rx,hw*2);
  s.objectRect={x:rx,y:ry,w:rw,h:(y+18)-ry};
  if(FOOT_EXT[kind]!=null)setObjFoot(x,y,k,FOOT_EXT[kind]);
 }
 const hover=interactive&&!spent&&!!s.hoverObj;
 ctx.save(); ctx.globalAlpha*=alpha;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(interactive&&!spent){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-96*k,8,x,y-96*k,(hover?215:185)*k);
  const col=kind==='milestone'?'255,218,128':'255,190,100';
  og.addColorStop(0,`rgba(${col},${(hover?.34:.18)+.08*pulse})`); og.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(x,y-96*k,(hover?215:185)*k,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(interactive&&!spent){
  ctx.strokeStyle=hover?'#ffd76a':kind==='milestone'?`rgba(255,224,132,${.42*pulse+.22})`:`rgba(255,200,90,${.30*pulse+.16})`;
  ctx.lineWidth=(hover?3.4:2.4)/k; ctx.beginPath(); ctx.ellipse(x,y+6,hover?94:86,hover?18:16,0,0,6.283); ctx.stroke();
 }
 ctx.save(); ctx.translate(x,y+8); ctx.scale(1,.18);
 const osh=ctx.createRadialGradient(0,0,8,0,0,118);
 osh.addColorStop(0,'rgba(0,0,0,.74)'); osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh; ctx.beginPath(); ctx.arc(0,0,118,0,6.283); ctx.fill(); ctx.restore();
 drawExteriorPropByKind(ctx,t,kind,x,y,k,room,spent);
 ctx.restore();
 if(interactive&&!spent)extObjectLabel(ctx,t,label,x,y,k,kind==='milestone',hover,s);
 ctx.restore();
}
/* Dispatch to the specific outdoor curio, shelter or camp art renderer. */
function drawExteriorPropByKind(ctx,t,kind,x,y,k,room,spent=false){
 if(kind==='coach')extPropCoach(ctx,t,x,y);
 else if(kind==='shrine')extPropShrine(ctx,t,x,y);
 else if(kind==='well')extPropWell(ctx,t,x,y);
 else if(kind==='shelter')extPropShelter(ctx,t,x,y);
 else if(kind==='milestone'){ sceneLight(x-160*k,y-50*k,240*k,125*k,ctx.globalAlpha); extPropCamp(ctx,t,x,y,room.camp||1); } // camp fires light the tents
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
