/* The Hollow Estate — Ještěd · js/ui-widgets.js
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
 if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast';
  el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
 el.classList.remove('show'); el.textContent=msg;
 void el.offsetWidth; el.classList.add('show');
 clearTimeout(_toastT); _toastT=setTimeout(()=>el.classList.remove('show'),2200); }
/* Visible reason under a disabled spend button (touch has no tooltips). */
function needText(msg,cls=''){ return msg?`<span class="need ${cls}">${msg}</span>`:''; }
/* Framed bust: the sprite cropped to head and shoulders on a dimmed hall painting. */
function portraitHTML(cls,extra='',style=''){ const c=CLASSES[cls];
 return `<span class="portrait ${extra}"${style?` style="${style}"`:''}><img src="${c.img}" alt="${c.name}"></span>`; }
/* One-line role from the ranks each skill can be used from. */
function roleLine(cls){ const sk=CLASSES[cls].skills,cnt=[0,0,0,0];
 sk.forEach(s=>s.from.forEach(r=>cnt[r-1]++));
 const mx=Math.max(...cnt),best=cnt.map((n,i)=>n>=mx*.8?i+1:0).filter(Boolean);
 const lo=best[0],hi=best[best.length-1];
 const where=hi<=2?'Front line':lo>=3?'Back line':'Middle ranks';
 return `${where} · skills work best from rank${lo===hi?' '+lo:'s '+lo+'–'+hi}`; }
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
 menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>'};
/** @param {string} k */
function barIcon(k){ return `<svg class="bi bi-${k}" viewBox="0 0 24 24" aria-hidden="true">${BAR_ICONS[k]}</svg>`; }
/** A button: `icon` puts a BAR_ICONS icon before the label; compact screens show the icon alone (base.css .btn-ic). */
function uiBtn(o){ const c=['btn'];
 if(o.size)c.push('btn-'+o.size); if(o.tone)c.push(o.tone==='primary'?'primary':o.tone==='quiet'?'quiet':'btn-'+o.tone);
 if(o.round)c.push('btn-round'); if(o.icon)c.push('btn-ic'); if(o.on)c.push('btn-on'); if(o.cls)c.push(o.cls);
 const a=[`class="${c.join(' ')}"`];
 if(o.id)a.push(`id="${o.id}"`); if(o.act)a.push(`data-act="${o.act}"`);
 if(o.a1!=null)a.push(`data-a1="${o.a1}"`); if(o.a2!=null)a.push(`data-a2="${o.a2}"`);
 if(o.pressed!=null)a.push(`aria-pressed="${!!o.pressed}"`);
 if(o.aria)a.push(`aria-label="${o.aria}"`); if(o.title)a.push(`title="${o.title}"`);
 if(o.disabled)a.push('disabled'); if(o.attrs)a.push(o.attrs);
 const lbl=o.icon?barIcon(o.icon)+`<span class="btn-lbl">${o.label}</span>`:o.label;
 return `<button ${a.join(' ')}>${lbl}</button>`; }
function topbar(){ const pp=UI.pop||{}; UI.pop={};
 return `<div class="topbar"><span class="brand">THE HOLLOW ESTATE</span>
 <div class="tb-info"><span class="small">Week ${G.week}</span>
 <div class="res"><span class="coin${pp.gold?' pop':''}">● <b>${G.gold}</b><span class="rl"> gold</span></span>
 <span class="crest${pp.crests?' pop':''}">◆ <b>${G.crests}</b><span class="rl"> crest${G.crests===1?'':'s'}</span></span><span class="bust${pp.busts?' pop':''}">♟ <b>${G.busts}</b><span class="rl"> bust${G.busts===1?'':'s'}</span></span></div></div>
 <div class="tb-btns">${uiBtn({size:'bar',icon:'help',act:'showHelp',aria:'How to play',title:'How to play',label:'How to play'})}
 ${uiBtn({size:'bar',icon:'settings',act:'showSettings',aria:'Settings',title:'Settings',label:'Settings'})}
 ${uiBtn({size:'bar',act:'exitToTitle',aria:'Exit to title',title:'Exit to title',label:'Exit'})}
 ${fsBtn('btn btn-bar',false)}</div></div>`; }
function applyMute(v){ muted=v; if(G){G.muted=muted;save();}
 settings().muted=muted; try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(muted){stopDrone();stopWind();} else {audio();startDrone(); if(UI.screen==='expedition')startWind();}
 const b=$('#btn-mute'); if(b)b.textContent=muted?'♪̸':'♪';
 $$('[data-act="toggleMuteScene"]').forEach(x=>{ x.setAttribute('aria-pressed',String(muted));
  if(x.closest('.expedition-menu'))x.textContent='Sound: '+(muted?'off':'on');
  else x.setAttribute('aria-label',muted?'Sound is off. Turn sound on':'Sound is on. Mute sound'); }); }
function bars(h){ const mh=maxHp(h);
 return `<div class="bar-label"><span>♥ HP</span><span>${Math.max(0,h.hp)}/${mh}</span></div>
 <div class="bar hpbar"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></div>
 <div class="bar-label"><span>↯ Stress</span><span>${Math.round(h.stress)}/200</span></div>
 <div class="bar stressbar ${h.stress>=100?'hot':''}"><i style="width:${clamp(h.stress/2,0,100)}%"></i></div>`; }
function heroTags(h){ let s='';
 if(h.affliction)s+=`<span class="tag aff">${h.affliction}</span>`;
 if(h.virtue)s+=`<span class="tag vir">${h.virtue}</span>`;
 if(h.resting)s+=`<span class="tag">Resting</span>`;
 h.quirks.forEach(n=>{const q=quirkObj(n);const pos=QUIRKS_POS.some(x=>x.n===n);
  s+=`<span class="tag ${pos?'pos':'neg'}" title="${q?q.d:''}">${n}</span>`;});
 return s; }
/* Level / danger pips. Glyph hygiene: ◆ means crests only, so levels use ●○. */
function levelPips(lvl,max,label='Level'){ return `<span class="lvl-pips" role="img" aria-label="${label} ${lvl} of ${max}">${'●'.repeat(lvl)}<span class="off">${'○'.repeat(Math.max(0,max-lvl))}</span></span>`; }
const CLASS_ICON={knight:'♜',warden:'⚔',witch:'❄',alchemist:'⚗',hunter:'➶',cantor:'♪',
 reaver:'⚒',hussite:'⛨',pilgrim:'☩',nun:'⧗',zealot:'✹',harpooner:'⇞'};
function conditionOf(h){
 if(h.affliction)return['bad','✶ '+h.affliction];
 if(h.resting)return['rest','☾ Resting'];
 if(h.stress>=85)return['bad','↯ Near breaking'];
 if(h.stress>=60)return['warn','↯ Strained'];
 if(h.hp<maxHp(h)*.5)return['warn','♥ Wounded'];
 if(h.virtue)return['ready','✦ '+h.virtue];
 return['ready','● Ready']; }
function heroCard(h,opts={}){ const c=CLASSES[h.cls],cond=opts.cond||conditionOf(h);
 return `<div class="panel hero-card ${opts.picked?'picked':''} ${opts.cls||''}" ${opts.act?`tabindex="0" role="button" data-act="${opts.act}" data-a1="${opts.arg}"${opts.label?` aria-label="${esc(opts.label)}"`:''}`:''}>
  ${portraitHTML(h.cls)}
  <div style="flex:1;min-width:0"><div class="hname">${esc(h.name)}<span class="cond ${cond[0]}">${cond[1]}</span></div>
  <div class="hcls"><span class="class-ico">${CLASS_ICON[h.cls]||''}</span>${c.name} · Level ${shownLevel(h)} ${levelPips(shownLevel(h),4)}${levelReady(h)
   ?` <span class="lvl-ready" title="Ready for Level ${h.level+2}: raise it in the Roster">↑</span>`:''}</div>
  ${bars(h)}<div>${heroTags(h)}</div>
  ${opts.extra||''}</div></div>`; }
