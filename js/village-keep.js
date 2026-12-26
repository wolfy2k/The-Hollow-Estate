/* The Hollow Estate · js/village-keep.js
   The village page stays on screen: a render asks what each piece of it is made of and draws anew only what is another now.
   (Before, every tap in a window over the map threw the whole village away and built it again, with nothing on it changed.)
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The page as it was drawn last: its element, what decides the frame, the text of its bars, and each piece of the map with the text
 *  it was made of. Build mode goes on on the same page, so nobody on the map is disturbed by it.
 *  @typedef {{html:string,nodes:Element[]}} VPiece
 *  @type {null|{el:Element,key:string,top:string,bar:string,geo:string,hud:string,life:string,pieces:Map<string,VPiece>}} */
let _vPage=null;
/** @param {string} html @returns {Element[]} */
function vNodes(html){ const t=document.createElement('template'); t.innerHTML=html; return [...t.content.children]; }
/** The two bars. A new page when what the whole of it stands on is another (size, text size). */
function vKeepBars(S){ const key=[S.cls.replace(/ v(build|placing)/g,''),S.box,settings().text||1].join('|'),P=_vPage;
 if(!P||P.key!==key||!P.el.isConnected){ $('#app').innerHTML=villageShellHTML(S);
  return _vPage={el:$('#app').firstElementChild,key,top:S.top,bar:S.bar,geo:'',hud:'',life:'',pieces:new Map()}; }
 P.el.classList.toggle('vbuild',!!UI.vBuild); P.el.classList.toggle('vplacing',!!UI.vPlace);
 if(!UI.vPlace)vHideGhost(); // a plan in hand stays where it stands (vGhostBack)
 if(P.top!==S.top){ P.el.querySelector('.topbar').outerHTML=S.top; P.top=S.top; }
 if(P.bar!==S.bar){ $('#vdock').innerHTML=S.bar; P.bar=S.bar; }
 return P; }
/** The pieces of the map, [name, html] from back to front. True when any of them was drawn. */
function vKeepPieces(list){ const w=$('#vworld'),was=_vPage.pieces,now=new Map(); let at=/** @type {Element} */($('#vghost')),drawn=false;
 for(const [name,html] of [...list].reverse()){ let p=was.get(name); // front to back: each is put before the one in front of it
  if(!p||p.html!==html){ const nodes=vNodes(html); nodes.forEach(n=>w.insertBefore(n,at)); if(p)p.nodes.forEach(n=>n.remove());
   p={html,nodes}; drawn=true; }
  now.set(name,p); if(p.nodes.length)at=p.nodes[0]; }
 was.forEach((p,name)=>{ if(!now.has(name)){ p.nodes.forEach(n=>n.remove()); drawn=true; } });
 _vPage.pieces=now; return drawn; }
/** One piece again, between two renders. */
function vKeepRedo(name,html){ const p=_vPage&&_vPage.pieces.get(name); if(!p||!p.nodes[0]||!p.nodes[0].isConnected)return;
 const nodes=vNodes(html); p.nodes[0].before(...nodes); p.nodes.forEach(n=>n.remove()); Object.assign(p,{html,nodes}); }
/** Who walks, waits and works on the map, as far as a render decides it. The same as last time: everybody goes on with what they do. */
function vLifeKey(waiting){ return [UI.vReturn||UI.visitGo?'sets out':'',villageStill(),!!G.stats.expeditions,
  G.roster.map(h=>h.id+(h.work||'')).join(),
  worksWalkList().map(r=>r.id+r.out).join(),waiting,villageMoodKey()].join('|'); }
/** They all leave the map, for villageWalkers to put them there anew. */
function vLifeOff(){ $$('#vworld > .vwk').forEach(e=>e.remove()); for(const k of ['waiting','workers','feast'])_vPage.pieces.delete(k); }
