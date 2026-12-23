/* The Hollow Estate · js/ui-widgets.js
   Small UI pieces: toast, top bar, hero cards, bars, tags, portraits.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Spend feedback. popRes() flags resources that just changed so the next
   topbar() paints a one-shot pop on them; toast() is a short polite
   status line (aria-live) that never takes focus. */
function popRes(...keys){ UI.pop=UI.pop||{}; keys.forEach(k=>UI.pop[k]=1); }
let _toastT=0;
function toast(msg){ let el=$('#toast');
 // an expedition has its own panel for this
 if(UI.screen==='expedition'&&$('#msg')&&!scene().ended&&!$('#modal-root .modal')){ msgNote(esc(msg)); return; }
 if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast';
  el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
 el.classList.remove('show'); el.textContent=msg;
 void el.offsetWidth; el.classList.add('show');
 clearTimeout(_toastT); _toastT=setTimeout(()=>el.classList.remove('show'),clamp(1200+String(msg).length*50,2200,6500)); }
/** Take the message away at once (its page was closed or another opened). */
function toastHide(){ const el=$('#toast'); clearTimeout(_toastT); if(el)el.classList.remove('show'); }
/* Visible reason under a disabled spend button (touch has no tooltips). */
function needText(msg,cls=''){ return msg?`<span class="need ${cls}">${msg}</span>`:''; }
/* Framed bust: the sprite cropped to head and shoulders on a dimmed hall painting. */
function portraitHTML(cls,extra='',style=''){ const c=CLASSES[cls];
 return `<span class="portrait ${extra}"${style?` style="${style}"`:''}><img src="${c.img}" alt="${c.name}"></span>`; }
/* One-line role from the ranks each skill can be used from; `short` = only the ranks. */
function roleLine(cls,short=false){ const sk=CLASSES[cls].skills,cnt=[0,0,0,0];
 sk.forEach(s=>s.from.forEach(r=>cnt[r-1]++));
 const mx=Math.max(...cnt),best=cnt.map((n,i)=>n>=mx*.8?i+1:0).filter(Boolean);
 const lo=best[0],hi=best[best.length-1];
 const where=hi<=2?Tx('Front line'):lo>=3?Tx('Back line'):Tx('Middle ranks');
 return short?lo===hi?Tx('Best: rank {lo}',{lo}):Tx('Best: ranks {lo}–{hi}',{lo,hi})
  :where+' · '+(lo===hi?Tx('skills work best from rank {lo}',{lo}):Tx('skills work best from ranks {lo}–{hi}',{lo,hi})); }
/** THE button component. Props: label (HTML), act/a1/a2 (data-act and args), size 'bar'|'big'|'', tone 'primary'|'quiet'|'danger'|'',
 *  round (pill), pressed (true/false -> aria-pressed), on (looks pressed, no aria), disabled, id, cls (extra classes), title,
 *  aria (aria-label), attrs (raw extra attributes). Look lives in css/base.css (.btn*); this only maps props to classes. */
/** Stroke icons for bar buttons (they take the button's colour). ONE set for the village and the road bars. */
const BAR_ICONS={
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.2v.3"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M21.3 9.9L21.3 14.1L18.6 14.5L18.4 14.9L20.0 17.1'
  +'L17.1 20.0L14.9 18.4L14.5 18.6L14.1 21.3L9.9 21.3L9.5 18.6L9.1 18.4'
  +'L6.9 20.0L4.0 17.1L5.6 14.9L5.4 14.5L2.7 14.1L2.7 9.9L5.4 9.5L5.6 9.1'
  +'L4.0 6.9L6.9 4.0L9.1 5.6L9.5 5.4L9.9 2.7L14.1 2.7L14.5 5.4L14.9 5.6L17.1 4.0L20.0 6.9L18.4 9.1L18.6 9.5z"/>',
 fullscreen:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
 map:'<path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13"/>',
 home:'<path d="M0.5 20.5h23M1.5 12.5l3.5-3.5 3.5 3.5M2.5 12v8.5M7.5 12v8.5M9.5 10l4-5 4 5M10.5 9.5v11M16.5 9.5v11M16 8V5.5'
  +'M18 13.5l3-3 3 3M19 13v7.5M23 13v7.5"/>',
 menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
 // what the party can do (choice cards of the walking dock)
 fire:'<path d="M12 2.5c.6 3.6 5 5.2 5 9.8a5 5 0 0 1-10 0c0-2.6 1.6-3.6 2-5.8 1.2.6 1.8 1.6 2 2.6.8-1.6 1.4-3.6 1-6.6z'
  +'M4.5 21.5l15-2.5M4.5 19l15 2.5"/>',
 coach:'<path d="M3 5.5h18M5 5.5l1 9h12l1-9M8.5 8.5H11v3H8.5zM13.5 8.5H16v3h-2.5z"/>'
  +'<circle cx="8" cy="18" r="3"/><circle cx="16.5" cy="18" r="3"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2'
  +'c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
 search:'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>',
 skull:'<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM12 14v2M10 20v-2M14 20v-2"/><circle cx="9" cy="11" r="1.6"/>'
  +'<circle cx="15" cy="11" r="1.6"/>',
 tip:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2.2h5.4c0-1 .3-1.7.9-2.2A6 6 0 0 0 12 3z"/>',
 stop:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
 tent:'<path d="M12 5L3 20h18zM12 5l-1.5-2M12 5l1.5-2M12 12l-4 8M12 12l4 8"/>',
 down:'<path d="M6 9l6 6 6-6"/>',up:'<path d="M6 15l6-6 6 6"/>',
 chest:'<path d="M3.5 11c0-3.5 1.8-5.5 4.5-5.5h8c2.7 0 4.5 2 4.5 5.5v8.5h-17zM3.5 11.5H10M14 11.5h6.5M10 10h4v4h-4z"/>',
 swords:'<path d="M5 3.5l12 13M19 3.5L7 16.5M13.5 18l5-4.5M10.5 18l-5-4.5M16.8 16.3l3.7 4.2M7.2 16.3l-3.7 4.2"/>',
 bag:'<path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2M5.5 8h13l1.5 12.5H4zM9 12.5h6"/>',
 // fight actions (pouches of the combat belt) and the three skill roles (medallion of a skill card)
 back:'<path d="M19.5 12h-14M11 6l-6 6 6 6"/>',
 fwd:'<path d="M4.5 12h14M13 6l6 6-6 6"/>',
 // the same arrow, up and down (jumps along the village road in portrait)
 north:'<path d="M12 19.5v-14M6 11l6-6 6 6"/>',
 south:'<path d="M12 4.5v14M6 13l6 6 6-6"/>',
 pass:'<path d="M6.5 3h11M6.5 21h11M8 3c0 5 3 6.5 4 9 1-2.5 4-4 4-9M8 21c0-5 3-6.5 4-9 1 2.5 4 4 4 9"/>',
 flee:'<path d="M13 3.5h6.5v17H13M3.5 12h11M10.5 7.5L15 12l-4.5 4.5"/>',
 atk:'<path d="M5 3.5l12 13M19 3.5L7 16.5M13.5 18l5-4.5M10.5 18l-5-4.5M16.8 16.3l3.7 4.2M7.2 16.3l-3.7 4.2"/>',
 sup:'<path d="M12 20.5C7 17 3.5 13.5 3.5 9.3A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8.5 1.8c0 4.2-3.5 7.7-8.5 11.2z"/>',
 ctl:'<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v6M12 15.5v6M2.5 12h6M15.5 12h6"/>',
 sign:'<path d="M12 3v2M12 13v8M9 21h6M5 5h11l4 4-4 4H5z"/>',
 // where a way leads (pouches of the walking belt)
 spark:'<path d="M12 3c.9 5.4 3.6 8.1 9 9-5.4.9-8.1 3.6-9 9-.9-5.4-3.6-8.1-9-9 5.4-.9 8.1-3.6 9-9z"/>',
 moon:'<path d="M19.8 14.6A8.6 8.6 0 1 1 9.4 4.2a7 7 0 0 0 10.4 10.4z"/>',
 ask:'<path d="M7.8 8.4a4.2 4.2 0 1 1 6.2 3.7c-1.4.8-2 1.6-2 3.3M12 19.4v.4"/>',
 trail:'<path d="M5 21c0-5.5 7.5-5 7.5-9.5S8.5 8 9 3M13 21c0-4.5 6.5-4.5 6.5-9S15 8 15.5 3"/>',
 door:'<path d="M5.5 20.5V10.5a6.5 6.5 0 0 1 13 0v10M3.5 20.5h17M12 4v16.5M9.8 13v1.6M14.2 13v1.6"/>',
 gate:'<path d="M3.5 20.5V7.5L6 4l2.5 3.5v13M15.5 20.5V7.5L18 4l2.5 3.5v13M8.5 20.5V13a3.5 3.5 0 0 1 7 0v7.5M2 20.5h20"/>',
 cross:'<path d="M12 3v18M7 8.5h10M9 21h6"/>',flag:'<path d="M6 21V4h12l-3.5 4 3.5 4H6"/>'};
/** @param {string} k */
function barIcon(k){ return `<svg class="bi bi-${k}" viewBox="0 0 24 24" aria-hidden="true">${BAR_ICONS[k]}</svg>`; }
/** The line icon of a provision (PROVISIONS): the same drawing in the storehouse, the pack, the supply belt and in a fight.
 *  @param {string} k */
function provIcon(k){ return `<svg class="bi bi-${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PROVISIONS[k].p}"/></svg>`; }
/** A button: `icon` puts a BAR_ICONS icon before the label (no label = icon only: give `aria` and `title`);
 *  compact screens show the icon alone (base.css .btn-ic). */
function uiBtn(o){ const c=['btn'];
 if(o.size)c.push('btn-'+o.size); if(o.tone)c.push(o.tone==='primary'?'primary':o.tone==='quiet'?'quiet':'btn-'+o.tone);
 if(o.round)c.push('btn-round'); if(o.icon)c.push('btn-ic'); if(o.on)c.push('btn-on'); if(o.cls)c.push(o.cls);
 const a=[`class="${c.join(' ')}"`];
 if(o.id)a.push(`id="${o.id}"`); if(o.act)a.push(`data-act="${o.act}"`);
 if(o.a1!=null)a.push(`data-a1="${o.a1}"`); if(o.a2!=null)a.push(`data-a2="${o.a2}"`);
 if(o.pressed!=null)a.push(`aria-pressed="${!!o.pressed}"`);
 if(o.aria)a.push(`aria-label="${o.aria}"`); if(o.title)a.push(`title="${o.title}"`);
 if(o.disabled)a.push('disabled'); if(o.attrs)a.push(o.attrs);
 const lbl=o.icon?barIcon(o.icon)+(o.label?`<span class="btn-lbl">${o.label}</span>`:''):o.label;
 return `<button ${a.join(' ')}>${lbl}</button>`; }
/** Wealth icons (gold / crest / bust) as one-em SVGs: font glyphs (esp. ♟) fall back to other fonts and sit off the baseline. */
const RES_ICON={gold:'M5 1.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 0 0 0-7.6z',crest:'M5 .8L9 5L5 9.2L1 5z',
 bust:'M5 .5a1.9 1.9 0 0 0-1.2 3.4H2.9v1h1.2c0 1.5-.5 2.4-1.5 3.1H2v1.5h6V8h-.6c-1-.7-1.5-1.6-1.5-3.1h1.2v-1h-.9A1.9 1.9 0 0 0 5 .5z'};
const resIcon=k=>`<svg class="res-i" viewBox="0 0 10 10" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="${RES_ICON[k]}"/></svg>`;
/** Gold, crests and busts as the top bar shows them; `pp` = the ones that just changed (they pop). */
function resHTML(pp){ const one=(cls,k,pop,n,word)=>
  `<span class="${cls}${pop?' pop':''}">${resIcon(k)}<b>${n}</b><span class="rl"> ${word}</span></span>`;
 return `<div class="res">${one('coin','gold',pp.gold,G.gold,Tx('gold'))}
 ${one('crest','crest',pp.crests,G.crests,Txn(G.crests,'crest','crests'))}${
   one('bust','bust',pp.busts,G.busts,Txn(G.busts,'bust','busts'))}</div>`; }
/** What popped in the last top bar: an open house page is redrawn right after it and pops its own purse too. */
let _popNow={};
function topbar(){ const pp=UI.pop||{}; UI.pop={}; _popNow=pp; queueMicrotask(()=>{ _popNow={}; });
 // a phone has room for a short purse beside the buttons; larger text or a long purse gets its own row (.tb-wide)
 const wide=(settings().text||1)>1.15||`${G.week}${G.gold}${G.crests}${G.busts}`.length*(settings().text||1)>10.5;
 return `<div class="topbar${wide?' tb-wide':''}"><span class="brand">${Tx('THE HOLLOW ESTATE')}</span>
 <div class="tb-info"><span class="small">${Tx('Week {week}',{week:G.week})}</span>
 ${resHTML(pp)}</div>
 <div class="tb-btns">${uiBtn({size:'bar',icon:'help',act:'showHelp',aria:Tx('How to play'),title:Tx('How to play'),label:
   Tx('How to play')})}
 ${uiBtn({size:'bar',icon:'settings',act:'showSettings',aria:Tx('Settings'),title:Tx('Settings'),label:Tx('Settings')})}
 ${uiBtn({size:'bar',act:'exitToTitle',aria:Tx('Exit to title'),title:Tx('Exit to title'),label:Tx('Exit')})}
 ${fsBtn('btn btn-bar',false)}</div></div>`; }
function applyMute(v){ muted=v; if(G){G.muted=muted;save();}
 settings().muted=muted; try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(muted){stopDrone();stopWind();} else {audio();startDrone(); if(UI.screen==='expedition')startWind();}
 const b=$('#btn-mute'); if(b)b.textContent=muted?'♪̸':'♪';
 $$('[data-act="toggleMuteScene"]').forEach(x=>{ x.setAttribute('aria-pressed',String(muted));
  if(x.closest('.expedition-menu'))x.textContent=Tx('Sound: {x}',{x:(muted?Tx('off'):Tx('on'))});
  else x.setAttribute('aria-label',muted?Tx('Sound is off. Turn sound on'):Tx('Sound is on. Mute sound')); }); }
function bars(h){ const mh=maxHp(h);
 return `<div class="bar-label"><span>♥ ${Tx('HP')}</span><span>${Math.max(0,h.hp)}/${mh}</span></div>
 <div class="bar hpbar"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></div>
 <div class="bar-label"><span>↯ ${Tx('Stress')}</span><span>${Math.round(h.stress)}/200</span></div>
 <div class="bar stressbar ${h.stress>=100?'hot':''}"><i style="width:${clamp(h.stress/2,0,100)}%"></i></div>`; }
function heroTags(h){ let s='';
 if(h.affliction)s+=`<span class="tag aff">${moodName(h.affliction)}</span>`;
 if(h.virtue)s+=`<span class="tag vir">${moodName(h.virtue)}</span>`;
 if(h.resting)s+=`<span class="tag">${Tx('Resting')}</span>`;
 if(h.work)s+=workTag(h);
 h.quirks.forEach(n=>{const q=quirkObj(n);const pos=byKey(QUIRKS_POS,n);
  s+=`<span class="tag ${pos?'pos':'neg'}" title="${q?q.d:''}">${quirkName(n)}</span>`;});
 return s; }
/* Level / danger pips. Glyph hygiene: ◆ means crests only, so levels use ●○. */
function levelPips(lvl,max,label=Tx('Level')){ return `<span class="lvl-pips" role="img" aria-label="${
  Tx('{label} {lvl} of {max}',{label,lvl,max})}">${'●'.repeat(lvl)}<span class="off">${'○'.repeat(Math.max(0,max-lvl))}</span></span>`; }
const CLASS_ICON={knight:'♜',warden:'⚔',witch:'❄',alchemist:'⚗',hunter:'➶',cantor:'♪',
 reaver:'⚒',hussite:'⛨',pilgrim:'☩',nun:'⧗',zealot:'✹',harpooner:'⇞'};
function conditionOf(h){
 if(h.affliction)return['bad','✶ '+moodName(h.affliction)];
 if(h.work)return['rest',`⚒ ${Tx('At the {workName}',{workName:workName(h.work)})}`];
 if(h.resting)return['rest',`☾ ${Tx('Resting')}`];
 if(h.stress>=TUNE.stress.near)return['bad',`↯ ${Tx('Near breaking')}`];
 if(h.stress>=TUNE.stress.strained)return['warn',`↯ ${Tx('Strained')}`];
 if(h.hp<maxHp(h)*.5)return['warn',`♥ ${Tx('Wounded')}`];
 if(h.virtue)return['ready','✦ '+moodName(h.virtue)];
 return['ready',`● ${Tx('Ready')}`]; }
function heroCard(h,opts={}){ const c=CLASSES[h.cls],cond=opts.cond||conditionOf(h);
 return `<div class="panel hero-card ${opts.picked?'picked':''} ${opts.cls||''}" ${opts.act?`tabindex="0" role="button" data-act="${opts.act}" data-a1="${opts.arg}"${opts.label?` aria-label="${esc(opts.label)}"`:''}`:''}>
  ${portraitHTML(h.cls)}
  <div style="flex:1;min-width:0"><div class="hname">${esc(h.name)}<span class="cond ${cond[0]}">${cond[1]}</span></div>
  <div class="hcls"><span class="class-ico">${CLASS_ICON[h.cls]||''}</span>${c.name} · ${
    Tx('Level {level} {levelPips}{levelReady}',{level:shownLevel(h),levelPips:levelPips(shownLevel(h),maxHeroLevel()+1),levelReady:levelReady(h)?` <span class="lvl-ready" title="${Tx('Ready for Level {x}: raise it in the Roster',{x:h.level+2})}">↑</span>`:''})}</div>
  ${bars(h)}<div>${heroTags(h)}</div>
  ${opts.extra||''}</div></div>`; }
