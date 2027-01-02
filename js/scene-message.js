/* The Hollow Estate · js/scene-message.js
   The one message panel of an expedition (#msg): enemy attacks, story, hints, events, rewards and tips, one at a time.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* One rule: one panel, one message at a time. Every sentence the game says goes through it: a strip from edge to edge that
   hangs from the top bar on wide screens and stands on the dock on an upright phone (msgPlace);
   the dock holds only controls and the figures carry only numbers and states.
   line  - quiet, centred, no icon: an enemy's attack, story, a hint. Leaves when it is read or no longer true.
   event - Death's Door, a death, a breakdown, a boss's turn, a camp. Nothing overwrites it; a fight waits for it (msgHold).
   gain  - what a won fight, a chest or a find gave, as one total. Stays until the party moves on.
   tip   - first steps, with "Got it".
   What is due next: event, a gain nobody has read yet, in a fight the line (who attacks whom), tip, gain, line, hint. An event or a
   fresh gain keeps the panel for its reading time first, so a tip never hides what a find gave. */
/** @type {{cur:Msg|null, events:Msg[], tips:Msg[], gain:Msg|null, line:Msg|null, hint:Msg|null, t:any, dock:number, lowAt:number}} */
const MSG={cur:null,events:[],tips:[],gain:null,line:null,hint:null,t:0,dock:0,lowAt:0};
/** Reading time of a text in ms: grows with its length. */
function msgRead(text){ return clamp(1500+String(text).replace(/<[^>]*>/g,'').length*55,2600,8500); }
/** How long a message of a fight stays: shorter with Quick fights, never under ms.quickRead. */
const fightRead=ms=>quickFight()?Math.min(ms,Math.max(TUNE.ms.quickRead,ms/TUNE.ms.quick)):ms;
/** What the panel shows now. */
function msgPick(now){ const M=MSG,c=M.cur,note=M.events.find(m=>m.note); if(note)return note; // an answer to a tap comes at once
 if(c&&c.until!=null&&c.until>now&&(M.events.includes(c)||M.gain===c))return c; // being read
 const g=M.gain,fresh=g&&(g.until==null||g.until>now)?g:null;
 const blow=EXP&&EXP.combat&&M.line&&M.line.ms<Infinity?M.line:null; // a tip never hides a foe's attack
 return M.events[0]||fresh||blow||M.tips[0]||g||M.line||M.hint; }
/** Drop what has been read, show what is due, wake up when that changes. */
function msgSync(){ const el=$('#msg'); if(!el)return; const M=MSG,now=performance.now(),C=EXP&&EXP.combat;
 const over=m=>!!m&&m.until!=null&&m.until<=now;
 const blink=m=>m&&m!==M.cur&&m.until!=null&&m.until-now<1500; // was read before something covered it: it does not flash back
 M.events=M.events.filter(m=>!over(m)); for(const k of ['line','hint'])if(over(M[k])||blink(M[k]))M[k]=null;
 const n=msgPick(now);
 if(n&&n.until==null)n.until=now+n.ms;
 // more news waiting in a fight: the event being read makes way sooner
 if(C&&n&&n.kind==='event'&&M.events.some(m=>m!==n&&m.kind==='event'))
  n.until=Math.min(n.until,(n===M.cur?n.at||now:now)+fightRead(TUNE.ms.eventQueue));
 if(n!==M.cur){ tipRead(now); const low=el.classList.contains('low'); if(low)M.lowAt=now; M.cur=n;
  if(n){ n.at=now; el.innerHTML=n.html; el.className=`show m-${n.kind}${n.tone?' '+n.tone:''}${low?' low':''}`; }
  else el.classList.remove('show'); msgPlace(); } // the old text stays while it fades
 clearTimeout(M.t);
 const next=[...M.events,M.line,M.hint,M.gain].filter(m=>m&&m.until!=null&&m.until>now&&m.until<Infinity).map(m=>m.until-now);
 if(next.length)M.t=setTimeout(msgSync,Math.min(...next)+8); } // check-ok: reading time is real time
/** Upright phones: the panel stands at the bottom, right above the dock (on the very bottom when the dock is empty), and rides up
    when buttons come (slide: the same message moves, a new one just appears). Where the dock leaves no room for it under the
    party's feet it goes between the two rows in a fight; on the way it covers boots rather than the signpost it speaks of.
    In a fight the type is large when there is room.
    Called for a new message and by setLayout when the dock changes. */
function msgPlace(slide=false){ const el=$('#msg'),M=MSG; if(!el)return; const C=EXP&&EXP.combat,now=performance.now();
 const dk=!slide&&!replayMini()&&$('#dock'); if(dk&&dk.offsetHeight!==L.dock){ L.dock=dk.offsetHeight; barSizes(); } // the dock now
 const grew=L.dock>M.dock+20; M.dock=L.dock;
 if(!PORTRAIT){ el.classList.remove('low','big','slide'); el.style.top=''; return; }
 const was=el.classList.contains('low');
 if(grew&&was&&(M.cur||now-M.lowAt<700))dockHold(); // buttons rise where the panel was just read: a late tap must not press one
 if(!M.cur)return;
 const last=!$('#dock :is(.on,.skill-card)'); // no buttons below: the panel itself reaches the edge of the screen
 const feet=FLOOR+(C?(compactCombatRanks()?14:BADGE_DY+16):14),bottom=last?VH:VH-L.dock;
 el.classList.toggle('last',last);
 el.classList.add('low'); el.classList.toggle('big',!!C&&M.cur.kind!=='gain'); // loot and the road stay small
 if(el.offsetHeight+6>bottom-feet)el.classList.remove('big');
 const h=el.offsetHeight,fits=!C||h<=bottom-feet;
 el.classList.toggle('slide',slide&&fits===was); el.classList.toggle('low',fits); // never a flight across the party
 el.style.top=Math.round((fits?bottom:L.msgY)-h)+'px';
 if(!fits&&was&&C&&M.cur===M.line){ M.line=null; msgSync(); } } // the blow has landed: its line does not jump up
/** The dock takes no taps for a quarter of a second. */
function dockHold(){ tapHold($('#dock')); }
function tapHold(el){ if(!el)return; el.classList.add('hold');
 setTimeout(()=>el.classList.remove('hold'),250); } // check-ok: real time, a finger's
/** Forget everything (a new or left expedition). */
function msgReset(){ Object.assign(MSG,{cur:null,events:[],tips:[],gain:null,line:null,hint:null});
 const el=$('#msg'); if(el){ el.className=''; el.innerHTML=''; } msgSync(); }
/** Medallion, title and body of a message. */
function msgCard(icon,title,body){
 return `<span class="m-med">${barIcon(icon)}</span><div class="m-body"><div class="m-title">${title}</div>${body}</div>`; }
/** An event: never overwritten. o: icon (BAR_ICONS), bad (red), ms, chips (what it gave: gainTake), now (the answer to a tap: what was
    still being read makes way).
    In a fight it stays TUNE.ms.eventHold; follow it with `await msgHold()` so the fight waits. */
function showEvent(title,sub='',o={}){ if(!$('#msg'))return; const C=EXP&&EXP.combat,chips=o.chips||[];
 srSay([title,...chips.map(c=>c.t),...(sub?[sub]:[])].join('. '));
 const ms=o.ms||(C?TUNE.ms.eventHold:Math.max(3600,msgRead(title+sub)));
 if(o.now)MSG.events=[];
 MSG.events.push({kind:'event',tone:o.bad?'bad':'',ms:fightRead(ms)/scene().speed,
  html:msgCard(o.icon||'sign',title,gainRow(chips)+(sub?`<div class="m-sub">${sub}</div>`:''))});
 msgSync(); }
/** The fight waits until the last event is read or tapped away. */
function msgHold(){ const e=MSG.events.filter(m=>m.kind==='event').pop(),t0=performance.now(),on=stageNow(); if(!e)return Promise.resolve();
 e.hold=true;
 return new Promise(r=>{ (function chk(){ if(on!==stageNow()){ e.hold=false; return; }
  if(!MSG.events.includes(e)||!$('#msg')||performance.now()-t0>12000){ e.hold=false; r(); }
  else setTimeout(chk,24); })(); }); } // check-ok: waits for reading time, already speed-scaled
/** A short answer to a tap that did nothing ("The lantern is full"): a quiet line that comes at once. */
function msgNote(say){ const M=MSG,text=endStop(say),html=`<p>${text}</p>`,was=M.events.find(m=>m.html===html); srSay(text);
 if(was){ was.until=performance.now()+was.ms; msgSync(); return; }
 M.events=M.events.filter(m=>!m.note); M.events.push({kind:'line',tone:'',note:true,ms:msgRead(text)*.8,html}); msgSync(); }
/** What was won or found. chips: gainTake() (expedition-curio.js); story: one line of prose; note: a plain line when there are no chips. */
function showGain(title,chips,o={}){ if(EXP&&chips.length)EXP.lastGain={title,chips}; // the Pack keeps it
 if(!$('#msg'))return;
 srSay([title,...chips.map(c=>c.t)].join('. ')+(o.note?'. '+o.note:''));
 const body=(o.story?`<div class="m-story">${o.story}</div>`:'')+(o.note?`<div class="m-sub">${o.note}</div>`:'')
  +gainRow(chips);
 MSG.gain={kind:'gain',tone:o.bad?'bad':'',ms:o.story?5200:4200,html:msgCard(o.icon||'chest',title,body)};
 msgSync(); }
function gainRow(chips){ return chips.length?`<div class="m-chips">${chips.map(gainChipHTML).join('')}</div>`:''; }
function gainChipHTML(c){ const ic=c.k==='trinket'?c.id?trinketPic(c.id):'✦':c.k==='relic'?'◈':resIcon(c.k);
 return `<span class="m-chip ${c.k}"><i aria-hidden="true">${ic}</i>${c.t}</span>`; }
/** A quiet line of story. In a fight only when `fight` says it matters (its start, a boss): the rest is in the numbers and the log.
    dur is the least it stays; 0 keeps it until the party moves on. */
function narrate(text,dur=0,fight=false){ if(!$('#msg')||(EXP&&EXP.combat&&!fight))return; srSay(text);
 if(settings().narration===false)return;
 const said=text.includes('“')?text:`“${text}”`; // somebody speaks in it: quoted already
 MSG.line={kind:'line',tone:'story',ms:dur===Infinity?dur:Math.max(dur,msgRead(text)),html:`<p>${said}</p>`}; msgSync(); }
/** A quiet line of fact in a fight: who attacks whom. A new one replaces it. */
function msgLine(html,tone=''){ MSG.line={kind:'line',tone,ms:fightRead(TUNE.ms.lineRead)/scene().speed,html:`<p>${html}</p>`}; msgSync(); }
/** The place is left behind: its line, its gain and the tips about it go. */
function narrRelease(){ MSG.tips=MSG.tips.filter(m=>!m.here); MSG.line=null; MSG.gain=null; msgSync(); }
/** The party walks on: a line that waited for that goes, the gain stays. */
function narrLeave(){ if(MSG.line&&MSG.line.until===Infinity)MSG.line=null; }
/** What to do next. Fights have none: the glowing targets and the cards say it. The same hint is not started again. */
function hint(text){ const M=MSG,html=text&&!(EXP&&EXP.combat)?`<p>${text}</p>`:'';
 if(html&&M.hint&&M.hint.html===html)return;
 M.hint=html?{kind:'line',tone:'hint',ms:msgRead(text)+1200,html}:null; msgSync(); }
/** How to walk and what to tap is said on the first expeditions only; after that the panel stays quiet. */
function howTo(text){ return G&&G.missionsDone>=TUNE.expedition.hintRuns?'':text; }
/** A tap: read. Answers whether there was something to dismiss (then the tap does nothing else). */
function msgTap(){ const M=MSG,c=M.cur; if(!c||c.kind==='tip')return false;
 if(M.events.includes(c))M.events=M.events.filter(m=>m!==c); else if(M.gain===c)M.gain=null; else return false;
 msgSync(); return true; }
/** True while a fight or scene is paused in msgHold() waiting for an event to be read or dismissed. */
function msgHolding(){ return MSG.events.some(m=>m.hold); }
/** End the event being read (hurry taps yield to this only while msgHolding() is true). */
function msgSkip(){ return MSG.events.includes(/** @type {Msg} */(MSG.cur))&&msgTap(); }
/* ---- tips ---- */
/** A first-run tip: waits for its turn and stays until "Got it", a tap on the scene or the player's next move (tipDone).
 *  here 'pick': about the skill in hand, so it comes at once and goes with it. @param {string} text @param {boolean|'pick'} here */
function guide(text,here=false){ if(!$('#msg')||MSG.tips.length>3)return; srSay(text);
 const ok=uiBtn({label:Tx('Got it'),act:'hideGuide',size:'sm'});
 MSG.tips[here==='pick'?'unshift':'push']({kind:'tip',tone:'',ms:0,here,html:`<span class="m-med">${barIcon('tip')}</span>
  <div class="m-body"><div class="m-sub">${gems(text)}</div></div>${ok}`}); msgSync(); }
function hideGuide(){ if(MSG.cur&&MSG.cur.kind==='tip'){ MSG.tips.shift(); msgSync(); } }
/** The tip on the panel counts as seen once it has stood there a moment, also when something covers it afterwards. */
function tipRead(now){ const c=MSG.cur; if(c&&c.kind==='tip'&&now-(c.at||0)>1200/scene().speed)c.read=true; }
/** The player went on (a button, a card, a key): a tip already seen goes, one that came only this moment stays.
 *  acted: the turn is used, so a tip about the skill in hand is over too. */
function tipDone(acted=false){ tipRead(performance.now()); MSG.tips=MSG.tips.filter(m=>m.here==='pick'?!acted:!m.read); msgSync(); }
function guideReset(){ MSG.tips=[]; msgSync(); }
registerFns({msgTap});
