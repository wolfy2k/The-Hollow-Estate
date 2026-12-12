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
function topbar(){ const pp=UI.pop||{}; UI.pop={};
 return `<div class="topbar"><span class="brand">THE HOLLOW ESTATE</span>
 <div class="tb-info"><span class="small">Week ${G.week}</span>
 <div class="res"><span class="coin${pp.gold?' pop':''}">● <b>${G.gold}</b><span class="rl"> gold</span></span>
 <span class="crest${pp.crests?' pop':''}">◆ <b>${G.crests}</b><span class="rl"> crests</span></span><span class="bust${pp.busts?' pop':''}">♟ <b>${G.busts}</b><span class="rl"> busts</span></span>
 <span class="small">Roster ${G.roster.length}/${rosterCap()}</span></div></div>
 <div class="tb-btns"><button class="ghost tb-mute" data-act="toggleMute" aria-pressed="${muted}" aria-label="Mute sound">${muted?'Sound: off':'Sound: on'}</button>
 <button class="ghost tb-ic" data-act="showHelp" aria-label="How to play" title="How to play"><span class="tb-t">How to play</span><span class="tb-i" aria-hidden="true">?</span></button>
 <button class="ghost tb-ic" data-act="showSettings" aria-label="Settings" title="Settings"><span class="tb-t">Settings</span><span class="tb-i" aria-hidden="true">⚙︎</span></button>
 ${fsBtn('ghost',false)}</div></div>`; }
function applyMute(v){ muted=v; if(G){G.muted=muted;save();}
 if(muted){stopDrone();stopWind();} else {audio();startDrone(); if(UI.screen==='expedition')startWind();}
 const b=$('#btn-mute'); if(b)b.textContent=muted?'♪̸':'♪';
 $$('[data-act="toggleMute"],[data-act="toggleMuteScene"]').forEach(x=>x.setAttribute('aria-pressed',String(muted))); }
function toggleMute(){ applyMute(!muted); render(); }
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
const CLASS_ICON={knight:'♜',warden:'⚔',witch:'❄',alchemist:'⚗',hunter:'➶',cantor:'♪'};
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
  <div class="hcls"><span class="class-ico">${CLASS_ICON[h.cls]||''}</span>${c.name} · Resolve ${h.level} ${'★'.repeat(h.level)}</div>
  ${bars(h)}<div>${heroTags(h)}</div>
  ${opts.extra||''}</div></div>`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleMute});
