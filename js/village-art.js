/* The Hollow Estate — Ještěd · js/village-art.js
   Hand-drawn SVG for the map village pieces that have no painted asset: the Road Gate (high angle, like the houses:
   1x2 strip east of the grid on desktop, 2x1 below it in portrait), the camp markers and the veiled rumour.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The Road Gate seen from above: two slate-roofed stone towers joined by a timbered, snow-roofed gatehouse, doors flung open,
    lanterns lit, the road passing through. Drawn 200x100 (passage runs top = village to bottom = road); the desktop strip
    rotates it a quarter turn. */
function villageGateSVG(portrait){
 const tower=x=>`<g transform="translate(${x} 0)"><rect x="0" y="26" width="50" height="52" rx="4" fill="#2c3547"/>
  <rect x="0" y="26" width="50" height="38" rx="4" fill="#4a566f"/><path d="M6 44h14M26 36h16M10 54h18M32 52h12" stroke="#38435a"
 stroke-width="2" stroke-linecap="round"/>
  <rect x="3" y="8" width="44" height="42" rx="3" fill="#3d4962"/><path d="M3 8l44 42M47 8L3 50" stroke="#2a3347" stroke-width="2"/>
  <path d="M3 10h44v9q-8-3-14 1t-14-1-16 2z" fill="#dfe8f4"/><path d="M3 38q12 6 22 2t22 2v8H3z" fill="#cfdae9" opacity=".9"/>
  <circle cx="25" cy="68" r="16" fill="url(#vg-glow)"/><rect x="21" y="63" width="8" height="10" rx="2" fill="#ffd48a"/></g>`;
 return `<svg class="vgate-art" viewBox="${portrait?'0 0 200 100':'0 0 100 200'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
 focusable="false"><defs><radialGradient id="vg-glow"><stop offset="0" stop-color="#ffc476" stop-opacity=".8"/>
 <stop offset="1" stop-color="#ffc476" stop-opacity="0"/></radialGradient></defs>
 <g${portrait?'':' transform="translate(0 200) rotate(-90)"'}>
  <ellipse cx="100" cy="58" rx="99" ry="42" fill="#a9b9d0" opacity=".55"/>
  <rect x="76" y="0" width="48" height="100" fill="#5e6c86" opacity=".5"/>
  ${tower(0)}${tower(150)}
  <path d="M46 26h108v34H46z" fill="#5a4129"/><path d="M46 36h108M46 47h108" stroke="#3e2c1b" stroke-width="2"/>
  <path d="M46 26h108v9q-12-4-22 0t-22-1-22 2-22-2-20 1z" fill="#dfe8f4"/><rect x="46" y="42" width="108" height="4" fill="#3a2815"/>
  <rect x="80" y="60" width="40" height="14" rx="9" fill="#11151c"/>
  <path d="M82 62l-18 8 3 9 17-8z" fill="#6b4a2c"/><path d="M118 62l18 8-3 9-17-8z" fill="#6b4a2c"/>
  <path d="M68 71l11-5M132 71l-11-5" stroke="#3a2815" stroke-width="1.6"/><path d="M96 26h8v10l-4 4-4-4z" fill="#b8892f"/>
 </g></svg>`; }
/** A camp on the road: a tent, a crackling fire, a lit snow pool. */
function villageCampSVG(){
 return `<svg class="vcamp-art" viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
 <defs><radialGradient id="vc-fire"><stop offset="0" stop-color="#ffb55c" stop-opacity=".8"/><stop offset="1" stop-color="#ffb55c"
 stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="60" cy="62" rx="58" ry="26" fill="#aebdd3" opacity=".5"/><circle cx="76" cy="58" r="30" fill="url(#vc-fire)"/>
 <path d="M14 66L40 22l26 44z" fill="#6a5a45"/><path d="M40 22l26 44H40z" fill="#4e4130"/><path d="M33 66l7-24 7 24z" fill="#1b1510"/>
 <path d="M40 22l7 14-4-2-3 4-3-4-4 2z" fill="#dfe8f4"/><path d="M40 16v8" stroke="#33281c" stroke-width="2"/>
 <path d="M68 66l16-6M84 66l-16-6" stroke="#3a2815" stroke-width="4" stroke-linecap="round"/>
 <path d="M76 60q-8-8-2-16 2 6 6 4 4 4 0 12z" fill="#ff9a3c"/><path d="M76 58q-4-4-1-8 2 3 3 2 2 3-2 6z" fill="#ffe08a"/></svg>`; }
function villageRumourSVG(){
 return `<svg class="vrumour-art" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
 <circle cx="50" cy="50" r="36" fill="rgba(10,16,26,.55)" stroke="#c9a45c" stroke-width="2" stroke-dasharray="4 6"/>
 <text x="50" y="64" text-anchor="middle" font-family="Cinzel,serif" font-size="42" fill="#e8cf94">?</text></svg>`; }
