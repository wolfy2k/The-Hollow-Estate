/* The Hollow Estate · js/village-trinkets.js
   Trinkets on the hero page of the Roster: the two worn slots, the tiles of the spare ones, and the swap between them.
   A tile puts a trinket on; with both slots full it is picked first and the slots answer what each swap would change.
   The rules it calls (equipTrinket, unequipTrinket) stay in hub-roster.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The picture of each trinket: one stroke path in a 24x24 box, like BAR_ICONS. A new trinket needs one (smoke: roster). */
const TRINKET_ART={
 t1:'M9 5a3 3 0 0 1 6 0M8 7h8l1 3v8H7v-8zM6 20.5h12M12 11.5c1.6 1.9 1.4 4 0 4.5-1.5-.5-1.6-2.6 0-4.5',
 t2:'M7 3c1 4 3 5 5 6 2-1 4-2 5-6M12 9.5a5.5 5.5 0 1 0 .01 0'
  +'M12 17.5c-2-1.3-2.6-2.3-2.3-3.2.4-1 1.7-1 2.3 0 .6-1 1.9-1 2.3 0 .3.9-.3 1.9-2.3 3.2',
 t3:'M6 3c2 2.5 4 3 6 3s4-.5 6-3M9.5 6c-1 6 0 11 4.5 15 1.5-5 1.5-10 .5-15M10 9.5h5',
 t4:'M3 12c3-4.7 6-6.5 9-6.5s6 1.8 9 6.5c-3 4.7-6 6.5-9 6.5S6 16.7 3 12zM12 8.5a3.5 3.5 0 1 0 .01 0M12 11a1 1 0 1 0 .01 0',
 t5:'M7.5 3.5a4 4 0 1 0 .01 0M10.3 10.3L20 20M16 16l2.5-2.5M13.5 13.5l2-2',
 t6:'M12 13.2L8 11M12 13.2l4-2.2M6.5 9.8a1 1 0 1 0 .01 0M5 6.5a1 1 0 1 0 .01 0M7 3.3a1 1 0 1 0 .01 0M10.3 2a1 1 0 1 0 .01 0'
  +'M13.7 2a1 1 0 1 0 .01 0M17 3.3a1 1 0 1 0 .01 0M19 6.5a1 1 0 1 0 .01 0M17.5 9.8a1 1 0 1 0 .01 0M12 13.2V22M9.3 16h5.4',
 t7:'M4 6c1 8 6 12 14 12l2.5 2.5v-9L18 14c-5 0-8-3-9-9zM9.5 12.5l-2.8 2',
 t8:'M12 8.5a6 6 0 1 0 .01 0M12 11a3.5 3.5 0 1 0 .01 0M8.5 9.6L6.5 6.5 9 3h6l2.5 3.5-2 3.1M6.5 6.5h11M10.5 3L12 6.5 13.5 3',
 t9:'M12 3v2M7 16c0-7 1-11 5-11s5 4 5 11l1.5 2h-13zM10.5 20.5h3',
 t10:'M10 3h4v5c2 1.5 2.5 3 2.5 5v8h-9v-8c0-2 .5-3.5 2.5-5zM7.5 13h9M7.5 17.5h9M10 5h4',
 t11:'M4 6h16v12H4zM4 6l8 7 8-7M12 13.5a2 2 0 1 0 .01 0',
 t12:'M12 2.5v2M9.5 4.5h5v3h-5zM9.5 7.5c-.5 4-2 7-1.5 10.5.3 2.5 2 3.5 4 3.5s3.7-1 4-3.5c.5-3.5-1-6.5-1.5-10.5M10.7 21v-3M13.3 21v-3',
 t13:'M4 8.5h9.5V18H4zM4 8.5l4-4h9.5l-4 4M13.5 18l4-4V4.5M6.7 11.2v.01M10.8 15.3v.01M8.7 13.2v.01M15.5 11.2v.01M10.7 6.5v.01',
 t14:'M8 3h8M9 3v5l-3.5 9c-.6 2 .4 4 2.5 4h8c2.1 0 3.1-2 2.5-4L15 8V3M12 12v5M9.5 14.5h5',
 t15:'M12 11a4 3.5 0 1 0 .01 0M6 8.5a1.5 2 0 1 0 .01 0M10 4.5a1.5 2 0 1 0 .01 0M14.5 4.5a1.5 2 0 1 0 .01 0M18.5 8.5a1.5 2 0 1 0 .01 0',
 t16:'M12 4c5 0 8 2 8 5s-3 5-8 5-8-2-8-5 3-5 8-5zM12 14v2M12 16a2.3 2.3 0 1 0 .01 0M7 5.5l-.8-2M17 5.5l.8-2',
 t17:'M8 9h8l1.5 9h-11zM9 9a3 4 0 0 1 6 0M5.5 21h13M12 11.5v4',
 t18:'M9 21L14 7c1-4 5-4 5-1 0 2-2 2.5-3 1.5M10.5 14l4 1'};
const trinketOf=id=>TRINKETS.find(t=>t.id===id);
const trinketPic=id=>`<svg class="trk-pic" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRINKET_ART[id]||''}"/></svg>`;
/** One effect in words, as the trinkets' own texts say it: stress resistance reads as stress taken. */
function modWords(k,n){ const v=(k==='stressRes'?-n:n),s=`${v>0?'+':'−'}${Math.abs(v)}`;
 return {stressRes:Tx('{v}% stress taken',{v:s}),bleedRes:Tx('{v}% bleed resist',{v:s}),blightRes:Tx('{v}% blight resist',{v:s}),
  hpPct:Tx('{v}% max HP',{v:s}),healPct:Tx('{v}% healing done',{v:s}),dmg:Tx('{v}% dmg',{v:s}),crit:Tx('{v}% crit',{v:s}),
  acc:Tx('{v} ACC',{v:s}),dodge:Tx('{v} dodge',{v:s}),prot:Tx('{v} PROT',{v:s}),spd:Tx('{v} SPD',{v:s})}[k]||`${s} ${statName(k)}`; }
/** The effects one under another: what helps first, what harms after it in red. */
function modLines(mod){ const e=Object.entries(mod).filter(([,v])=>v).sort((a,b)=>+(b[1]>0)-+(a[1]>0));
 return `<span class="trk-fx">${e.map(([k,v])=>`<span${v<0?' class="bad"':''}>${modWords(k,v)}</span>`).join('')
  ||`<span>${Tx('no stat difference')}</span>`}</span>`; }
/** What a hero gains and loses with trinket `a` on in place of `b`. */
function trinketNet(a,b){ /** @type {Record<string,number>} */ const m={};
 for(const k of [...Object.keys(a.mod),...Object.keys(b.mod)])m[k]=(a.mod[k]||0)-(b.mod[k]||0);
 return m; }
/** The inside of a tile: picture, name, an optional small line, effects. */
const trinketFace=(t,mod,note='')=>
 `${trinketPic(t.id)}<b>${t.n}</b><span class="trk-in">${note?`<small>${note}</small>`:''}${modLines(mod)}</span>`;
/** A worn slot: takes the trinket off, or (while one is picked) swaps the picked one in; null = an empty slot. */
function trinketSlot(h,t,pick){
 if(!t)return `<div class="trk-empty">${Tx('Empty slot')}</div>`;
 return pick?uiBtn({size:'tile',on:true,act:'swapTrinket',a1:h.id,a2:t.id,
   label:trinketFace(t,trinketNet(pick,t),Tx('What changes'))})
  :uiBtn({size:'tile',cls:'trk-worn',act:'unequipTrinket',a1:h.id,a2:t.id,title:Tx('Take off {x}',{x:t.n}),
   label:trinketFace(t,t.mod)+barIcon('close')}); }
/** The line over the slots: what a tap does now. Always one line high, so a pick does not move the page. */
function trinketSay(h,pick,spare){ const tap=tapVerb();
 return `<div class="trk-say">${pick?`<span class="pick">${Tx('Wear {x} instead of:',{x:pick.n})}</span>${
   uiBtn({size:'sm',flat:true,label:Tx('Cancel'),act:'pickTrinket',a1:h.id,a2:pick.id})}`
  :`<span>${!spare?'':h.trinkets.length<2
   ?Tx('{tap} a trinket below to wear it.',{tap})
   :Tx('{tap} a trinket below to swap it in.',{tap})}</span>`}</div>`; }
/** Trinkets: the two slots (they stay in view while the page scrolls), the spare ones, and those other heroes wear, folded away. */
function heroTrinketsHTML(h){ const worn=h.trinkets.map(trinketOf).filter(Boolean),mine=new Set(h.trinkets);
 const owner=id=>G.roster.find(x=>x!==h&&x.trinkets.includes(id)),rest=G.trinkets.filter(id=>!mine.has(id)&&trinketOf(id));
 const spare=rest.filter(id=>!owner(id)),away=rest.filter(owner);
 const pick=worn.length>1&&spare.includes(UI.trkPick||'')?trinketOf(UI.trkPick):null;
 const head=`<h3 class="cz hp-h">${Tx('Trinkets')} <span class="small">${Tx('{length}/2 worn',{length:worn.length})}</span></h3>`;
 if(!worn.length&&!rest.length)return head+pgList([],
  Tx('None yet. The party may find one on an expedition, and the Supplies house sells them for {price}g.',{price:TUNE.shop.trinketPrice}));
 const box=spare.map(id=>{ const t=trinketOf(id); return uiBtn({size:'tile',act:'pickTrinket',a1:h.id,a2:id,
  pressed:worn.length>1?pick===t:undefined,label:trinketFace(t,t.mod)}); });
 const others=away.map(id=>{ const t=trinketOf(id); return `<div class="btn-tile trk-away">${
  trinketFace(t,t.mod,Tx('Worn by {h}',{h:esc(owner(id).name.split(' ')[0])}))}</div>`; });
 return `${head}<div class="trk-top">${trinketSay(h,pick,spare.length)}<div class="trk-slots">${
   [0,1].map(i=>trinketSlot(h,worn[i],pick)).join('')}</div></div>
  <p class="small trk-spare">${spare.length?Tx('Spare trinkets'):Tx('No spare trinkets.')}</p>
  <div class="trk-box">${box.join('')}</div>
  ${away.length?uiBtn({flat:true,cls:'trk-fold',act:'foldTrinkets',a1:h.id,attrs:`aria-expanded="${!!UI.trkAway}"`,
   label:`<span>${Tx('Worn by others ({n})',{n:away.length})}</span>${barIcon('unfold')}`})
   +(UI.trkAway?`<div class="trk-box">${others.join('')}</div>`:''):''}`; }
/** Redraw the page with the spare trinkets where they were on the screen: the slots above it change height with what they say. */
function trinketRedraw(id,change){ const at=()=>{ const e=$('#modal-root .trk-spare'); return e?e.getBoundingClientRect().top:0; };
 const was=at(); change(); heroDetail(id,'again');
 const box=$('#modal-root .ros-detail'); if(box&&was)box.scrollTop+=at()-was; }
/** A spare trinket: on at once while a slot is free, else picked (again: put back) and the slots ask which one it replaces. */
function pickTrinket(id,tid){ const h=heroById(id); if(!h||h.trinkets.includes(tid))return;
 if(h.trinkets.length<2){ trinketRedraw(id,()=>{ UI.trkPick=null; equipTrinket(id,tid); }); return; }
 SFX.click(); trinketRedraw(id,()=>{ UI.trkPick=UI.trkPick===tid?null:tid; }); }
/** The picked trinket takes the slot of `old`, which becomes a spare one. */
function swapTrinket(id,old){ const h=heroById(id),t=trinketOf(UI.trkPick); if(!h||!t||!h.trinkets.includes(old))return;
 trinketRedraw(id,()=>{ UI.trkPick=null; h.trinkets=h.trinkets.map(x=>x===old?t.id:x);
  h.hp=Math.min(h.hp,maxHp(h)); SFX.sparkle(); save(); });
 toast(Tx('{h} equips {x}',{...heroT(h),x:t.n})); }
function foldTrinkets(id){ SFX.click(); UI.trkAway=!UI.trkAway; heroDetail(id,'again'); }
registerFns({pickTrinket, swapTrinket, foldTrinkets});
