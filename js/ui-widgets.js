/* The Hollow Estate · js/ui-widgets.js
   Small UI pieces: toast, top bar, hero cards, bars, tags, portraits.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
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
 wager:'<circle cx="9" cy="14.5" r="5.8"/><path d="M10.6 7.1a5.8 5.8 0 1 1 5.6 9.9M9 11.7l1.9 2.8L9 17.3l-1.9-2.8z"/>',
 coach:'<path d="M3 5.5h18M5 5.5l1 9h12l1-9M8.5 8.5H11v3H8.5zM13.5 8.5H16v3h-2.5z"/>'
  +'<circle cx="8" cy="18" r="3"/><circle cx="16.5" cy="18" r="3"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2'
  +'c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
 search:'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>',
 trash:'<path d="M4 7h16M10 7V4.5h4V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
 bug:'<path d="M9 8.5V7a3 3 0 0 1 6 0v1.5M7 8.5h10V14a5 5 0 0 1-10 0zM12 8.5V19M7 11.5H3.5M17 11.5h3.5M7.5 16L4.5 19M16.5 16l3 3'
  +'M7.5 8.5L4.5 5.5M16.5 8.5l3-3"/>',
 skull:'<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM12 14v2M10 20v-2M14 20v-2"/><circle cx="9" cy="11" r="1.6"/>'
  +'<circle cx="15" cy="11" r="1.6"/>',
 tip:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2.2h5.4c0-1 .3-1.7.9-2.2A6 6 0 0 0 12 3z"/>',
 stop:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
 tent:'<path d="M12 5L3 20h18zM12 5l-1.5-2M12 5l1.5-2M12 12l-4 8M12 12l4 8"/>',
 chest:'<path d="M3.5 11c0-3.5 1.8-5.5 4.5-5.5h8c2.7 0 4.5 2 4.5 5.5v8.5h-17zM3.5 11.5H10M14 11.5h6.5M10 10h4v4h-4z"/>',
 swords:'<path d="M5 3.5l12 13M19 3.5L7 16.5M13.5 18l5-4.5M10.5 18l-5-4.5M16.8 16.3l3.7 4.2M7.2 16.3l-3.7 4.2"/>',
 bag:'<path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2M5.5 8h13l1.5 12.5H4zM9 12.5h6"/>',
 // fight actions (pouches of the combat belt) and the three skill roles (medallion of a skill card)
 swap:'<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4"/>',
 play:'<path d="M7.5 4.5l11 7.5-11 7.5z"/>',pause:'<path d="M8.5 5v14M15.5 5v14"/>',
 back:'<path d="M19.5 12h-14M11 6l-6 6 6 6"/>',fwd:'<path d="M4.5 12h14M13 6l6 6-6 6"/>',
 // the same arrow, up and down (jumps along the village road in portrait)
 north:'<path d="M12 19.5v-14M6 11l6-6 6 6"/>',south:'<path d="M12 4.5v14M6 13l6 6 6-6"/>',
 unfold:'<path d="M6 9.5l6 6 6-6"/>',
 pass:'<path d="M6.5 3h11M6.5 21h11M8 3c0 5 3 6.5 4 9 1-2.5 4-4 4-9M8 21c0-5 3-6.5 4-9 1 2.5 4 4 4 9"/>',
 flee:'<path d="M13 3.5h6.5v17H13M3.5 12h11M10.5 7.5L15 12l-4.5 4.5"/>',
 atk:'<path d="M5 3.5l12 13M19 3.5L7 16.5M13.5 18l5-4.5M10.5 18l-5-4.5M16.8 16.3l3.7 4.2M7.2 16.3l-3.7 4.2"/>',
 sup:'<path d="M12 20.5C7 17 3.5 13.5 3.5 9.3A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8.5 1.8c0 4.2-3.5 7.7-8.5 11.2z"/>',
 ctl:'<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v6M12 15.5v6M2.5 12h6M15.5 12h6"/>',
 lock:'<rect x="5" y="11" width="14" height="9.5" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 sign:'<path d="M12 3v2M12 13v8M9 21h6M5 5h11l4 4-4 4H5z"/>',
 flame:'<path d="M12 3c.7 4.3 5.7 6.2 5.7 11.5a5.7 5.7 0 0 1-11.4 0c0-3 1.9-4.2 2.2-6.7 1.3.7 2 1.8 2.3 3 .9-1.9 1.5-4.3 1.2-7.8z"/>',
 // the village bar
 roster:'<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20c0-4 2.7-6.5 6.5-6.5s6.5 2.5 6.5 6.5'
  +'M15.5 4.6a3.6 3.6 0 0 1 0 6.8M18 14.2c2.2.9 3.5 3 3.5 5.8"/>',
 hammer:'<path d="M3.5 20.5l9-9M8.5 7.5l4-4 8 8-4 4z"/>',plus:'<path d="M12 4.5v15M4.5 12h15"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',
 notice:'<path d="M5 5h14v12l-3.5 3.5H5zM15.5 20.5V17H19M8.5 9.5h7M8.5 13h5"/>',check:'<path d="M4.5 12.5l5 5 10-11"/>',
 ruin:'<path d="M4.5 20.5V11L12 4.5l2.5 2.2-1.5 3.8 3 1.8-1.5 3.2 1.5 5M19.5 20.5v-6.5M2.5 20.5h19"/>',
 // where a way leads (pouches of the walking belt)
 spark:'<path d="M12 3c.9 5.4 3.6 8.1 9 9-5.4.9-8.1 3.6-9 9-.9-5.4-3.6-8.1-9-9 5.4-.9 8.1-3.6 9-9z"/>',
 moon:'<path d="M19.8 14.6A8.6 8.6 0 1 1 9.4 4.2a7 7 0 0 0 10.4 10.4z"/>',
 traveller:'<path d="M2.8 11.8c1.7-1.9 5.2-2.9 9.2-2.9s7.5 1 9.2 2.9M7 9.6c.3-2.6 1.5-5.9 5.3-6.9 1.7-.4 3.3.6 3 1.9 1.2 1.3 1.6 3 1.7 5"/>'
  +'<path d="M8 11.7c0 2.9 1.5 4.6 4 4.6s4-1.7 4-4.6M4.3 21c.4-2.9 2.2-4.6 5-5.4M19.7 21c-.4-2.9-2.2-4.6-5-5.4"/>',
 glint:'<path d="M12 3.5v17M3.5 12h17M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
 ask:'<path d="M7.8 8.4a4.2 4.2 0 1 1 6.2 3.7c-1.4.8-2 1.6-2 3.3M12 19.4v.4"/>',
 trail:'<path d="M5 21c0-5.5 7.5-5 7.5-9.5S8.5 8 9 3M13 21c0-4.5 6.5-4.5 6.5-9S15 8 15.5 3"/>',
 door:'<path d="M5.5 20.5V10.5a6.5 6.5 0 0 1 13 0v10M3.5 20.5h17M12 4v16.5M9.8 13v1.6M14.2 13v1.6"/>',
 gate:'<path d="M3.5 20.5V7.5L6 4l2.5 3.5v13M15.5 20.5V7.5L18 4l2.5 3.5v13M8.5 20.5V13a3.5 3.5 0 0 1 7 0v7.5M2 20.5h20"/>',
 cross:'<path d="M12 3v18M7 8.5h10M9 21h6"/>',flag:'<path d="M6 21V4h12l-3.5 4 3.5 4H6"/>'};
/* Spend feedback. popRes() flags resources that just changed so the next
   topbar() paints a one-shot pop on them; toast() is a short polite
   status line (aria-live) that never takes focus. */
function popRes(...keys){ UI.pop=UI.pop||{}; keys.forEach(k=>UI.pop[k]=1); }
let _toastT=0;
/** What the message strip says ends like a sentence, whoever wrote it: a full stop where there is no mark yet. */
const endStop=s=>/[\p{L}\p{N}%)]$/u.test(String(s).replace(/(<[^>]+>|\s)+$/,''))?s+'.':s;
function toast(msg){ let el=$('#toast'); msg=endStop(msg);
 // an expedition has its own panel for this
 if(UI.screen==='expedition'&&$('#msg')&&!scene().ended&&!$('#modal-root .modal')){ msgNote(gems(esc(msg))); return; }
 if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast';
  el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
 el.classList.remove('show'); el.innerHTML=gems(esc(msg));
 // where the strip belongs: under the top bar; in a window between the village's bars at its lower edge (on its foot, if it has
 // one), where it does not hide the facts it has just changed (a visitor's low sheet: under its header); while building on a
 // phone, on the dock
 const win=$('#modal-root .modal'),head=$('#modal-root .over-bar .win-head')||(!boardBeside()&&$('.vboard-panel:not([hidden]) .win-head'));
 const low=head&&!$('#modal-root .person-win')&&
  ([...head.parentElement.querySelectorAll('.foot')].find(f=>f.getClientRects().length)||$('#vdock'));
 const bar=win?$('#modal-root .over-bar')&&head:head||$('.topbar'),dock=low||!win&&PORTRAIT&&$('.vport.vbuild')&&$('#vdock');
 el.classList.toggle('on-dock',!!dock); if(dock)el.style.setProperty('--toast-bottom',innerHeight-dock.getBoundingClientRect().top+'px');
 // and no wider than what it stands on: over a window or the board it keeps to its width
 // (the board pinned beside the map keeps its header)
 const on=head&&(!win||bar)?head.getBoundingClientRect():null,page=document.documentElement.clientWidth;
 const side=!win&&boardBeside()&&/** @type {HTMLElement|null} */($('#vboard-panel:not([hidden])'));
 el.style.setProperty('--toast-l',(on?on.left:0)+'px'); el.style.setProperty('--toast-r',(on?page-on.right:side?side.offsetWidth:0)+'px');
 el.style.setProperty('--toast-top',(bar?Math.round(bar.getBoundingClientRect().bottom):0)+'px');
 void el.offsetWidth; el.classList.add('show');
 clearTimeout(_toastT); _toastT=setTimeout(()=>el.classList.remove('show'),clamp(1200+String(msg).length*50,2200,9500)); }
/** Take the message away at once (its page was closed or another opened). */
function toastHide(){ const el=$('#toast'); clearTimeout(_toastT); if(el)el.classList.remove('show'); }
/* Visible reason under a disabled spend button (touch has no tooltips). */
function needText(msg,cls=''){ return msg?`<span class="need ${cls}">${msg}</span>`:''; }
/** A foe's picture framed on its head (FOE_FACE), for a small box that hides what sticks out; img = 'assets/e-<name>.webp'. */
function foeFace(img){ const [x,y,w]=FOE_FACE[img.slice(9,-5)]||[.5,.12,.6];
 return `<img class="foe-face" src="${img}" alt="" style="--x:${x};--y:${y};--w:${w}">`; }
/* Framed bust: the sprite cropped to head and shoulders on a dimmed hall painting. Both are small copies (dev/make_portraits.py): a
   phone unpacks a picture whole, and four portraits of the full size kept it busy for 100 ms whenever a window opened. */
function portraitHTML(cls,extra='',style=''){ const c=CLASSES[cls];
 return `<span class="portrait ${extra}"${style?` style="${style}"`:''}><img
  decoding="sync" src="assets/pt-${cls}.webp" alt="${c.name}"></span>`; }
/* One-line role from the ranks each skill can be used from; `short` = only the ranks. */
function roleLine(cls,short=false){ const sk=CLASSES[cls].skills,cnt=[0,0,0,0];
 sk.forEach(s=>s.from.forEach(r=>cnt[r-1]++));
 const mx=Math.max(...cnt),best=cnt.map((n,i)=>n>=mx*.8?i+1:0).filter(Boolean);
 const lo=best[0],hi=best[best.length-1];
 const where=hi<=2?Tx('Front line'):lo>=3?Tx('Back line'):Tx('Middle ranks');
 return short?lo===hi?Tx('Best: rank {lo}',{lo}):Tx('Best: ranks {lo}–{hi}',{lo,hi})
  :where+' · '+(lo===hi?Tx('skills work best from rank {lo}',{lo}):Tx('skills work best from ranks {lo}–{hi}',{lo,hi})); }
/** THE button component. Props: label (HTML), act/a1/a2 (data-act and args), size 'sm' (inside a row)|'bar'|'offer' (uiOffer)|'',
 *  tone 'primary'|'quiet'|'danger'|'', flat (on a bar), round (pill), pressed (true/false -> aria-pressed), on (looks pressed,
 *  no aria), disabled, id, cls (extra classes), title, aria (aria-label), attrs (raw extra attributes).
 *  Look lives in css/base.css (.btn*); this only maps props to classes. */
/** @param {string} k */
function barIcon(k){ return `<svg class="bi bi-${k}" viewBox="0 0 24 24" aria-hidden="true">${BAR_ICONS[k]}</svg>`; }
/** The emblem of each class's special skill (CLASSES[cls].special), drawn like BAR_ICONS. */
const EMBLEM={
 knight:'<path d="M12 3l7.5 2.5v6c0 5-3.2 8-7.5 9.5-4.3-1.5-7.5-4.5-7.5-9.5v-6z"/><path d="M12 7.5v8.5M8.5 11h7"/>',
 warden:'<path d="M7 21.5L16 4C10 2 4.8 4.5 2.5 10 7 7.2 11 7 14.2 7.6M8.8 13.2l4 2"/>',
 witch:'<path d="M12 2.5v7M12 14.5v7M3.8 7.2l5.4 3.2M14.8 13.6l5.4 3.2M20.2 7.2l-5.4 3.2M9.2 13.6l-5.4 3.2M9.5 4L12 6.5'
  +' 14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>',
 alchemist:'<path d="M9 9.5V6M15 9.5V6M8 6h8M9 9.5a6.3 6.3 0 1 0 6 0M6.5 14.5h11"/><path d="M12 3.5V1.5M7.5 3L6 1.5M16.5 3L18 1.5"/>',
 hunter:'<path d="M12 12c-3 0-5.4 3-5.4 5.6 0 1.6 1.2 2.5 2.7 2.5 1 0 1.7-.5 2.7-.5s1.7.5 2.7.5c1.5 0 2.7-.9 2.7-2.5C17.4'
  +' 15 15 12 12 12z"/><ellipse cx="4.6" cy="11.5" rx="1.6" ry="2.3"/><ellipse cx="9" cy="6.3" rx="1.7" ry="2.6"/><ellipse cx="15" cy="6.3" rx="1.7" ry="2.6"/><ellipse cx="19.4" cy="11.5" rx="1.6" ry="2.3"/>',
 cantor:'<path d="M9 18V5l10-2v13M9 8.5l10-2"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
 reaver:'<path d="M12 21.5V14C7 13 4.5 9 4.5 3M12 14c5-1 7.5-5 7.5-11M5.3 8.5L2 7M18.7 8.5L22 7M8.3 11.8V6M15.7 11.8V6"/>',
 hussite:'<path d="M2 12h6M5.5 9L8.5 12l-3 3M22 12h-6M18.5 9l-3 3 3 3M12 2v6M9 5.5l3 3 3-3M12 22v-6M9 18.5l3-3 3 3"/>',
 pilgrim:'<path d="M12 2v3.5M12 5.5L6 12M12 5.5L18 12M12 5.5V12M4.5 12h15c0 4.2-3.3 7-7.5 7s-7.5-2.8-7.5-7zM9 22h6"/>',
 nun:'<path d="M8.7 7h6.6M8.7 17h6.6M9.5 7c0 3 1.8 3.7 2.5 5 .7-1.3 2.5-2 2.5-5M9.5 17c0-3 1.8-3.7 2.5-5 .7 1.3 2.5 2'
  +' 2.5 5"/><path d="M20.3 8A9.2 9.2 0 1 0 21.2 12M21 3.5V8.3h-4.8"/>',
 zealot:'<path d="M12 2.5c.7 4 5.5 5.8 5.5 10.8a5.5 5.5 0 0 1-11 0c0-2.9 1.8-4 2.2-6.4 1.3.7 2 1.8 2.2 2.9.9-1.8 1.5-4'
  +' 1.1-7.3z"/><path d="M12 21.5v-4M10 19.5h4"/>',
 harpooner:'<circle cx="15" cy="4.5" r="2"/><path d="M15 6.5V15a4.7 4.7 0 0 1-9.4 0v-3.5M2.8 14.3l2.8-3.3 3 3"/>'};
/** The gold medallion of a class's special. */
const emblem=cls=>`<span class="sp-med" aria-hidden="true"><svg class="bi" viewBox="0 0 24 24">${EMBLEM[cls]}</svg></span>`;
/** The line icon of a provision (PROVISIONS): the same drawing in the storehouse, the pack, the supply belt and in a fight.
 *  @param {string} k */
function provIcon(k){ return `<svg class="bi bi-${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PROVISIONS[k].p}"/></svg>`; }
/** A button: `icon` puts a BAR_ICONS icon before the label (no label = icon only: give `aria` and `title`);
 *  compact screens show the icon alone (base.css .btn-ic). `flat` = it lies on a quiet bar: no plate, no frame.
 *  `gauge` = a meter runs along its bottom (the lantern): when pressed it gets the plate without the amber line. */
function uiBtn(o){ const c=['btn'];
 if(o.size)c.push('btn-'+o.size); if(o.tone)c.push('btn-'+o.tone);
 if(o.round)c.push('btn-round'); if(o.flat)c.push('btn-flat'); if(o.gauge)c.push('btn-gauge');
 if(o.icon)c.push('btn-ic'); if(o.on)c.push('btn-on'); if(o.cls)c.push(o.cls);
 const a=[`class="${c.join(' ')}"`];
 if(o.id)a.push(`id="${o.id}"`); if(o.act)a.push(`data-act="${o.act}"`);
 if(o.a1!=null)a.push(`data-a1="${o.a1}"`); if(o.a2!=null)a.push(`data-a2="${o.a2}"`);
 if(o.pressed!=null)a.push(`aria-pressed="${!!o.pressed}"`);
 if(o.aria)a.push(`aria-label="${o.aria}"`); if(o.title)a.push(`title="${o.title}"`);
 if(o.disabled)a.push('disabled'); if(o.attrs)a.push(o.attrs);
 const lbl=o.icon?barIcon(o.icon)+(o.label?`<span class="btn-lbl">${o.label}</span>`:''):o.label;
 return `<button ${a.join(' ')}>${lbl}</button>`; }
/** A price that no longer counts because of somebody met (a visitor's discount): the old one crossed out, beside it the one that counts now
 *  (`worse`: in red instead of green). The same value twice is written once. Amounts (oil, HP, stress, heirlooms) use `fromTo`, regular
 *  changes (upgrades, levels, relief) a plain arrow, "38 → 41": docs/DESIGN-SYSTEM.md. */
function wasNow(a,b,worse=false){ return String(a)===String(b)?String(b):`<s>${a}</s> <ins${worse?' class="worse"':''}>${b}</ins>`; }
/** What the party or the village has, before and after a deal: "8 → 2", the new amount green, or red when there is less of a good thing
 *  (`worse`). An amount you own is not a price that no longer counts, so nothing is crossed out: docs/DESIGN-SYSTEM.md. */
function fromTo(a,b,worse=false){ return String(a)===String(b)?String(b):`${a} → <ins${worse?' class="worse"':''}>${b}</ins>`; }
/** Crests ◆ and busts ♟ named in a text are drawn like the ones in the purse, in their own colours; a screen reader still gets
 *  the sign. For HTML on screen, never for a title or an aria. */
function gems(t){ return t.replace(/[◆♟]/g,c=>{ const k=c==='◆'?'crest':'bust';
 return `<span class="gem ${k}" role="img" aria-label="${c}">${resIcon(k)}</span>`; }); }
/** An offer that is its own button: its name over what it gives and costs. t: what the party does; fx: [kind '+' (gain) | '-' (cost) |
 *  '' (a note), words, how much of it the party has]; why: the reason it cannot be taken, under the button and never dimmed;
 *  brief: it cannot be taken and another one can: only its name, its price and the reason, on a quiet line, no button. */
function uiOffer({t,fx,why='',act,a1,brief=false}){
 if(brief)return `<p class="offer-off"><b>${t}</b> <span>${
  gems(fx.filter(f=>f[0]==='-').map(f=>f[1]).join(' · '))}</span> ${needText(why)}</p>`;
 const kind={'+':['pos','+',Tx('Gain')],'-':['neg','−',Tx('Cost')],'':['inf','','']};
 const line=([k,x,own])=>{ const [cls,mark,word]=kind[k]; return `<span class="${cls}"><i aria-hidden="true">${mark}</i><span>${
  word?`<span class="sr-only">${word}: </span>`:''}${gems(x)}${own&&!why?` <small>${k?'':'· '}${gems(own)}</small>`:''}</span></span>`; };
 const label=`<b>${t}</b>${fx.map(line).join('')}`;
 return `<div class="offer-row">${uiBtn({size:'offer',act,a1,disabled:!!why,label})}${needText(why)}</div>`; }
/** Somebody with a deal (a traveller on the road, a visitor of the village): one low sheet for both, so they always look the same.
 *  Name, their words, `about` in plain words, the offers (or `body`: what to pick from), the foot. `pic`: a small
 *  picture beside the words, for who does not stand in sight above the sheet. */
function uiPerson({n,say='',about='',pic='',offers=[],body='',foot='',vh=''}){
 const words=`${say?`<p class="person-say">${say}</p>`:''}${about?`<p class="person-ask">${about}</p>`:''}`;
 return `<div class="vmodal person-win"${vh?` data-vh="${vh}"`:''}>${uiHead(n)}${
  pic?`<div class="person-top"><span class="person-pic" aria-hidden="true">${pic}</span><div>${words}</div></div>`:words}${
  offers.length?`<div class="offers" style="--n:${offers.length}">${offers.map(uiOffer).join('')}</div>`:''}${body}${foot}</div>`; }
/** Wealth icons (gold / crest / bust) as one-em SVGs: font glyphs (esp. ♟) fall back to other fonts and sit off the baseline. */
const RES_ICON={gold:'M5 1.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 0 0 0-7.6z',crest:'M5 .8L9 5L5 9.2L1 5z',
 bust:'M5 .5a1.9 1.9 0 0 0-1.2 3.4H2.9v1h1.2c0 1.5-.5 2.4-1.5 3.1H2v1.5h6V8h-.6c-1-.7-1.5-1.6-1.5-3.1h1.2v-1h-.9A1.9 1.9 0 0 0 5 .5z'};
const resIcon=k=>`<svg class="res-i" viewBox="0 0 10 10" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="${RES_ICON[k]}"/></svg>`;
/** Gold, crests and busts as the top bar shows them; `pp` = the ones that just changed (they pop). */
function resHTML(pp){ const one=(cls,k,pop,n,word)=>
  `<span class="${cls}${pop?' pop':''}">${resIcon(k)}<b>${numT(n)}</b><span class="rl"> ${word}</span></span>`;
 return `<div class="res">${one('coin','gold',pp.gold,G.gold,Tx('gold'))}
 ${one('crest','crest',pp.crests,G.crests,Txn(G.crests,'crest','crests'))}${
   one('bust','bust',pp.busts,G.busts,Txn(G.busts,'bust','busts'))}</div>`; }
/** A cell of a quiet bar's belt (road, fight and village alike): a line icon over one word. o: art (the icon's HTML), name (the word),
 *  n (a small count beside the icon), main (what this place is about: gold lettering, nothing louder), plus uiBtn props. */
function pouchBtn(o){ return uiBtn({...o,flat:true,cls:`pouch${o.main?' main':''}${o.cls?' '+o.cls:''}`,
 label:`${o.art}${o.n!=null?`<b class="dock-n">${o.n}</b>`:''}<span class="pouch-l">${o.name}</span>`}); }
/** The bar at the foot of a window (the twin of the screen's bottom bar): one row of framed buttons, the main one in gold letters. Every
 *  window that asks something ends with it. btns: uiBtn props (falsy = left out); info: what to know, left of them (two short lines);
 *  lead: the first cell gets a row of its own on phones.
 *  @param {any[]} btns @param {{info?:string,lead?:boolean,cls?:string}} [o] */
function uiFoot(btns,o={}){ const cls=`foot${o.lead?' foot-lead':''}${o.cls?' '+o.cls:''}`;
 return `<div class="${cls}">${o.info?`<div class="foot-info">${o.info}</div>`:''}
 <div class="foot-cells">${
  btns.filter(Boolean).map(b=>uiBtn(b)).join('')}</div></div>`; }
/** The foot of a page that asks nothing and also opens away from the village (Settings, help): the way out under the thumb.
 *  Between the village's bars it is hidden, Close is in the bar there. */
function uiPageFoot(label){ return uiFoot([{label,act:'closeModal',tone:'primary'}],{cls:'foot-page'}); }
/** A choice of one: joined cells, the chosen one lit (settings, sorting, plans). btns: uiBtn props with `pressed`.
 *  @param {any[]} btns @param {string} [label] @param {string} [cls] */
function uiPick(btns,label='',cls=''){ return `<div class="btn-group${cls?' '+cls:''}" role="group"${label?` aria-label="${label}"`:''}>${
 btns.map(b=>uiBtn(b)).join('')}</div>`; }
/** The cross that closes a window or a panel; `tip` names its key as well. */
function uiX(act,cls='',tip=Tx('Close')){
 return uiBtn({act,flat:true,cls:`x-btn${cls?' '+cls:''}`,aria:Tx('Close'),title:tip,label:barIcon('close')}); }
/** THE header of every window and panel: an optional picture, the title, the close cross; it stays put while the page scrolls.
 *  o: art (asset name), x (action of the cross, '' = none: the title is centred), tip.
 *  @param {string} title @param {{art?:string,x?:string,tip?:string}} [o] */
function uiHead(title,o={}){ const x=o.x===undefined?'closeModal':o.x;
 return `<header class="win-head${x?'':' plain'}">${o.art?`<img
  decoding="sync" class="vm-art" src="assets/${o.art}.webp" alt="">`:''}<h2>${title}</h2>${
  x?uiX(x,x==='closeModal'?'modal-x':'',o.tip):''}</header>`; }
function topbar(){ const pp=UI.pop||{}; UI.pop={};
 // a phone has room for a short purse beside the buttons; larger text or a long purse gets its own row (.tb-wide)
 const T=settings().text||1,room=(UI.vBox?UI.vBox[0]:innerWidth)-186;
 const wide=T>1.15||(92+6.5*`${G.week}${numT(G.gold)}${G.crests}${G.busts}`.length)*T>room;
 return `<div class="topbar${wide?' tb-wide':''}"><span class="brand">${Tx('THE HOLLOW ESTATE')}</span>
 <div class="tb-info"><span class="small">${Tx('Week {week}',{week:G.week})}</span>
 ${resHTML(pp)}</div>
 <div class="tb-btns">${uiBtn({size:'bar',flat:true,icon:'help',act:'showHelp',attrs:'data-win',
  aria:Tx('How to play'),title:Tx('How to play'),label:Tx('How to play')})}
 ${uiBtn({size:'bar',flat:true,icon:'settings',act:'showSettings',attrs:'data-win',
  aria:Tx('Settings'),title:Tx('Settings'),label:Tx('Settings')})}
 ${uiBtn({size:'bar',flat:true,icon:'flee',act:'exitToTitle',aria:Tx('Exit to title'),title:Tx('Exit to title'),label:Tx('Exit')})}
 ${fsBtn({size:'bar',flat:true},false)}</div></div>`; }
function applyMute(v){ muted=v; if(G){G.muted=muted;saveAside();}
 settings().muted=muted; try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(muted)soundSleep(); else { soundWake(); soundStart(); }
 const b=$('#btn-mute'); if(b)b.textContent=muted?'♪̸':'♪';
 $$('[data-act="toggleMuteScene"]').forEach(x=>{ x.setAttribute('aria-pressed',String(muted));
  if(x.closest('.expedition-menu'))x.textContent=Tx('Sound: {x}',{x:(muted?Tx('off'):Tx('on'))});
  else x.setAttribute('aria-label',muted?Tx('Sound is off. Turn sound on'):Tx('Sound is on. Mute sound')); }); }
function bars(h){ const mh=maxHp(h);
 return `<div class="bar-label"><span>♥ ${Tx('HP')}</span><span>${Math.max(0,h.hp)}/${mh}</span></div>
 <div class="bar hpbar"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></div>
 <div class="bar-label"><span>↯ ${Tx('Stress')}</span><span>${Math.round(h.stress)}/200</span></div>
 <div class="bar stressbar ${h.stress>=100?'hot':''}"><i style="width:${clamp(h.stress/2,0,100)}%"></i></div>`; }
/** Attributes of a fact that explains itself: with a mouse or the keyboard a tooltip at the word (tipShow), on a touch screen a tap and the
 *  notice strip, which says `say` after `name:` if given.
 *  Only for what the player decides by, never inside something that is itself a button (docs/DESIGN-SYSTEM.md, Tell). */
function tellAttrs(say,name=''){ return `data-say="${say}" tabindex="0" role="button" data-act="tellIt" data-a1="${name}"`; }
function tellIt(name,_,el){ const say=el.dataset.say; if(hasHover())tipShow(el); else toast(name?`${name}: ${say}`:say); }
/** Is the main pointer a mouse? */
const hasHover=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
let _tipAt=/** @type {HTMLElement|null} */(null);
/** THE tooltip: what the word `el` has to say, over it (under it where there is no room), never past the edge of the screen. */
function tipShow(el){ let t=$('#tip');
 if(!t){ t=document.createElement('div'); t.id='tip'; t.setAttribute('role','tooltip'); document.body.appendChild(t); }
 if(_tipAt!==el)tipHide(); _tipAt=el; el.setAttribute('aria-describedby','tip');
 t.innerHTML=gems(esc(endStop(el.dataset.say)));
 const words=document.createRange(); words.selectNodeContents(el); const r=words.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
 t.style.left=clamp(r.left+r.width/2-w/2,8,Math.max(8,innerWidth-w-8))+'px';
 t.style.top=(r.top-h-8<8?r.bottom+8:r.top-h-8)+'px';
 t.classList.add('show'); }
function tipHide(){ if(!_tipAt)return; _tipAt.removeAttribute('aria-describedby'); _tipAt=null; $('#tip').classList.remove('show'); }
const tellOf=e=>/** @type {HTMLElement|null} */(e.target.closest?e.target.closest('[data-say]'):null);
document.addEventListener('pointerover',e=>{ if(e.pointerType==='touch')return;
 const el=tellOf(e); if(!el)tipHide(); else if(el!==_tipAt)tipShow(el); });
document.documentElement.addEventListener('pointerleave',tipHide);
document.addEventListener('pointerdown',e=>{ if(tellOf(e)!==_tipAt)tipHide(); });
document.addEventListener('focusin',e=>{ const el=tellOf(e); if(el&&hasHover()&&movesByKey())tipShow(el); });
document.addEventListener('focusout',e=>{ if(tellOf(e)===_tipAt)tipHide(); });
document.addEventListener('keydown',tipHide,true);
document.addEventListener('scroll',()=>{ // the keyboard brought the word into view: the tooltip goes with it
 if(_tipAt&&_tipAt===document.activeElement&&movesByKey())tipShow(_tipAt); else tipHide(); },true);
function tellTagHTML(cls,name,d){ return d?`<span class="tag tell ${cls}" ${tellAttrs(d,name)}>${name}</span>`
 :`<span class="tag ${cls}">${name}</span>`; }
function heroTags(h){ let s='';
 const mood=(k,cls)=>{ const m=byKey(AFFLICTIONS,k)||byKey(VIRTUES,k),g=cls==='aff'?'✶ ':'✦ ';
  return tellTagHTML(cls,g+moodName(k),m?m.d:''); };
 if(h.affliction)s+=mood(h.affliction,'aff');
 if(h.virtue)s+=mood(h.virtue,'vir');
 if(h.resting)s+=restTag(h);
 if(h.work)s+=workTag(h);
 h.quirks.forEach(n=>{const q=quirkObj(n);const pos=byKey(QUIRKS_POS,n);
  s+=tellTagHTML(pos?'pos':'neg',quirkName(n),q?q.d:'');});
 return s; }
/** An amount out of a few (hero, gear and house levels, danger): short bars. A place in the line is never drawn like this: `rankMarks`. */
function levelBars(lvl,max,label=Tx('Level')){ return `<span class="lvl-bars" role="img" aria-label="${
  Tx('{label} {lvl} of {max}',{label,lvl,max})}">${
  Array.from({length:Math.max(lvl,max)},(_,i)=>`<i${i<lvl?' class="on"':''}></i>`).join('')}</span>`; }
/** THE sign of ranks on every screen: four dots in battle order, the party's 4·3·2·1 (gold) or the foes' 1·2·3·4 (`foe`, red).
 *  `fill(rank)`: 'on' = works there, 'half' = so-so, '' = not. `at` = the rank in question, ringed. */
function rankMarks(fill,{foe=false,at=0,say=''}={}){
 const mark=r=>`<i class="${[fill(r),r===at&&'at'].filter(Boolean).join(' ')}"></i>`;
 return `<span class="rk-marks${foe?' foe':''}" role="img" title="${say}" aria-label="${say}">${
  (foe?[1,2,3,4]:[4,3,2,1]).map(mark).join('')}</span>`; }
/** Where a skill works, drawn like the battle line: the ranks it can be used from, then the foes' ranks it reaches, or a word for self,
 *  an ally, the whole party or every foe. `at` = the rank its hero stands in now. */
function skillRanksHTML(s,at=0){ const on=ranks=>r=>ranks.includes(r)?'on':'';
 const word={self:Tx('Self'),ally:Tx('Ally'),allA:Tx('Party'),allE:Tx('All foes')};
 const to=Array.isArray(s.to)?rankMarks(on(s.to),{foe:true,say:Tx('Hits foe rank {x}',{x:s.to.join(', ')})})
  :`<span class="rk-word${s.to==='allE'?' foe':''}">${word[s.to]||s.to}</span>`;
 const from=rankMarks(on(s.from),{at,say:Tx('Usable from rank {x}',{x:s.from.join(', ')})});
 return `<span class="rk-line">${from}<span class="rk-sep">›</span>${to}</span>`; }
const CLASS_ICON={knight:'♜',warden:'⚔',witch:'❄',alchemist:'⚗',hunter:'➶',cantor:'♪',
 reaver:'⚒',hussite:'⛨',pilgrim:'☩',nun:'⧗',zealot:'✹',harpooner:'⇞'};
function conditionOf(h){
 if(h.affliction)return['bad','✶ '+moodName(h.affliction)];
 if(h.work)return['rest',`⚒ ${Tx('At the {workName}',{workName:workName(h.work)})}`];
 if(h.resting)return['rest',`☾ ${restWord(h)}`];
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
    Tx('Level {level} {levelBars}{levelReady}',{level:shownLevel(h),levelBars:levelBars(shownLevel(h),maxHeroLevel()+1),levelReady:levelReady(h)?` <span class="lvl-ready" title="${Tx('Ready for Level {x}: raise it in the Roster',{x:h.level+2})}">↑</span>`:''})}</div>
  ${bars(h)}<div>${heroTags(h)}</div>
  ${opts.extra||''}</div></div>`; }
registerFns({tellIt});
