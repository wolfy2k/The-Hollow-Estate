/* The Hollow Estate — Map village figures: the art of the people (and dogs) in the village, as small inline SVGs.
   Side view, facing right, in a 34x54 box with the feet at y 51. Every figure is built from the same parts: legs that step
   (.vlg, animated in css/village.css), a shaded cloak with folds, a ragged hem and snow on the shoulders, a swinging arm (.varm)
   or one that holds something, a head in profile (hood, scarf, hat or helm over a face with a skin tone), and breath steam.
   Villager kinds (VF_KIND) and hero classes (VHERO_ART) only pick parts and colours.
   Purely cosmetic. Classic script (not a module): loaded before village-life.js. */
'use strict';
const VF_INK='#161d29';
const VF_SKIN=['#d9b49a','#c89a7c','#e3c2a8','#a8775c'];
/** Villager kinds: (cloak colour c, variant v, skin s) -> the figure's SVG body. */
const VF_KIND={
 traveller:(c,v,s)=>vfFig({cloak:vfCloak(c),head:vfHood(c,s),arm:v%2?vfArm(c,s):vfArm(c,s,[25,30]),front:v%2?'':vfLamp(25,31.2),
  back:v%3===1?`<rect x="1.4" y="19" width="8.6" height="13" rx="3" fill="#5b4a38" ${vfInk(1.1)}/>`
   +'<path d="M2 23.4h7.8" stroke="#3b2a1c" stroke-width="1"/>':''}),
 wife:(c,v,s)=>{ const sc=['#a89a84','#7d6a73','#8f8270'][v%3],sh=['#8a6f55','#6f7f92','#8d5a4f'][v%3];
  const basket='<path d="M21 31.6q4.6-6.4 9 0" fill="none" stroke="#3b2a1a" stroke-width="1.4"/>'
   +`<path d="M20 31h10.8l-1.2 6.6h-8.4Z" fill="#8a6640" ${vfInk(1)}/>`
   +'<path d="M21 33.4h9M21.4 35.6h8" stroke="#5b4026" stroke-width=".8"/>'
   +(v%3===0?`<ellipse cx="25.4" cy="30.6" rx="3" ry="1.4" fill="#d9a35c" ${vfInk(.7)}/>`:'');
  return vfFig({cloak:vfCloak(c,{wide:1})+`<path d="M16.4 25.6L23.4 26C24 32.6 24.6 38.8 25.4 44.4L17.2 45.2Z" fill="#cbbfa9"`
    +` ${vfInk(.9)}/><path d="M8.6 18.8Q15 25.6 22.4 19.6L21.6 24.6Q15 29.4 9.4 24.6Z" fill="${sh}" ${vfInk(1)}/>`,
   head:vfHood(sc,s)+`<path d="M18.6 16.4l2.6 2.2-1.6.8Z" fill="${sc}" ${vfInk(.8)}/>`,
   arm:vfArm(c,s,[23.6,30]),front:v%2?vfLamp(23.6,31.2):basket}); },
 child:(c,v,s)=>{ const sf=['#a8423a','#c08a32','#3f6f8a'][v%3];
  return vfFig({cloak:vfCloak(c),head:vfHood(c,s),arm:vfArm(c,s),
   mid:`<path d="M10 16.6h11.4l-.8 3.6H10.6ZM10.8 18.4l-6 4.6 2.8 1.4Z" fill="${sf}" ${vfInk(1)}/>`}); },
 elder:(c,v,s)=>vfFig({legs:vfLegs('#2a2420'),
  cloak:`<g transform="rotate(8 15 46)">${vfCloak(c)}${vfSmallHead(vfHead(s,'#d8dde4','#e8ecf0'))}${vfArm(c,s,[25,29])}</g>`,
  front:'<path d="M27.3 30.6L30 51" stroke="#3b2a1a" stroke-width="2.2" stroke-linecap="round"/>',bx:26.8,by:16.4}),
 monk:(c,v,s)=>{ const r='#3e2f24';
  const candle='<circle cx="23.6" cy="23.4" r="5.6" fill="rgba(255,200,120,.3)"/>'
   +`<rect x="22.6" y="22.4" width="2.2" height="5" fill="#efe2c4" ${vfInk(.6)}/>`
    +`<ellipse cx="23.7" cy="21.2" rx="1" ry="1.7" fill="#ffc25e"/>`;
  return vfFig({legs:vfLegs('#2a1f17'),cloak:vfCloak(r,{long:1})+'<path d="M6.4 31h17.4" stroke="#b49a62" stroke-width="1.6"/>'
    +'<path d="M10.4 31l-1.6 9" stroke="#b49a62" stroke-width="1.2"/>',
   head:`<path d="M9.4 8.4L14.2 1.4L20 7Z" fill="${r}" ${vfInk(1.1)}/>`+vfHood(r,s),arm:vfArm(r,s,[23,27.6]),
   front:v%2?candle:'<path d="M22.4 28l3 5" stroke="#6b4a2c" stroke-width="1"/><circle cx="25.6" cy="33.6" r="1.2" fill="#b49a62"/>'}); },
 woodman:(c,v,s)=>{
  const logs='<g transform="rotate(-12 15 17)">'
   +`<rect x="1" y="13.4" width="27" height="4.4" rx="2.2" fill="#6b4a2c" ${vfInk(1.1)}/>`
   +`<rect x="2.6" y="17.6" width="24" height="4.4" rx="2.2" fill="#7d5834" ${vfInk(1.1)}/>`
   +'<circle cx="27" cy="15.6" r="1.4" fill="#c9a170"/></g>';
  const axe='<path d="M21 25L7 7" stroke="#4a3622" stroke-width="2"/>'
   +`<path d="M4.6 5.4l4.4-2.6 2.2 4.4-4.2 2.4Z" fill="#9aa4b0" ${vfInk(1)}/>`;
  const cap=`<path d="M8.6 9.6C8.8 5.6 11.6 3.6 15 3.6C18.4 3.6 20.6 5.6 20.8 8.8Z" fill="#6b5640" ${vfInk(1)}/>`
   +'<path d="M8.4 9.4h12.6" stroke="#8d7a62" stroke-width="2"/>';
  return vfFig({back:v%2?'':axe,cloak:vfCloak(c),mid:v%2?logs:'',head:vfHead(s,'#4a3524','#5e4128')+cap,
   arm:vfArm(c,s,v%2?[22,18.8]:[21,25])}); },
 watch:(c,v,s)=>vfFig({back:'<path d="M25 3V50" stroke="#3a2c1c" stroke-width="1.9"/>'
   +`<path d="M25-2l2.6 6h-5.2Z" fill="#b9c3cf" ${vfInk(1)}/>`,
  cloak:vfCloak(c)+`<path d="M10 21.4h11.4l.6 9.6H9.4Z" fill="#59626e" ${vfInk(1.1)}/>`
   +'<path d="M11 24h10" stroke="rgba(255,255,255,.25)" stroke-width="1"/>',
  head:vfHead(s,'#3a2c20')+`<path d="M7.6 9.2h14.8l-2.2-4.4h-10.4Z" fill="#6f7884" ${vfInk(1)}/>`
   +`<path d="M11.2 4.8C11.6 2.4 18.4 2.4 18.8 4.8Z" fill="#6f7884" ${vfInk(1)}/>`,
  arm:vfArm(c,s,[24.8,27])}),
 dog:(c,v)=>{ const f=['#6b5640','#3a3530','#a39c90'][v%3],d=vfShade(f,.7);
  const leg=(x,cls)=>`<g class="vlg ${cls}"><path d="M${x} 40.6v9.4" stroke="${VF_INK}" stroke-width="3.6" stroke-linecap="round"/>`
   +`<path d="M${x} 40.6v9.4" stroke="${d}" stroke-width="2.2" stroke-linecap="round"/></g>`;
  return '<ellipse cx="17" cy="50.6" rx="12" ry="1.8" fill="rgba(52,74,104,.38)"/><g filter="url(#vpaint)">'
   +'<path d="M6.4 37.6Q1.4 34 3.6 27.8" fill="none" stroke="'+VF_INK+'" stroke-width="3.4" stroke-linecap="round"/>'
   +`<path d="M6.4 37.6Q1.4 34 3.6 27.8" fill="none" stroke="${f}" stroke-width="2" stroke-linecap="round"/>`
   +leg(10.4,'vlg-b')+leg(21.6,'vlg-b')+leg(8,'vlg-f')+leg(24,'vlg-f')
   +`<path d="M5 37C5 33 9 31.6 15 31.8C20 32 23 32.4 24 34.4L25.6 31L28.6 30.2L31.4 33L31 35.6L27.4 36.6`
   +`C26.6 40 24 42.4 15 42.4C8 42.4 5 40.6 5 37Z" fill="${f}" ${vfInk(1.2)}/>`
   +'<path d="M6 39C10 42.6 20 42.8 25 40.4C20 41 12 41 6 39Z" fill="rgba(0,0,0,.3)"/>'
   +`<path d="M25.6 31l.4-3.6 2.6 2.8Z" fill="${d}" ${vfInk(.8)}/><circle cx="28.4" cy="32.4" r=".6" fill="${VF_INK}"/>`
   +`<circle cx="31.2" cy="34.4" r=".8" fill="${VF_INK}"/><path d="M23.6 33.6L25.2 38.2" stroke="#a8423a" stroke-width="1.4"/>`
   +'<path d="M9 32.6q6-1.8 12-.4" fill="none" stroke="#eef4fb" stroke-width="1" opacity=".7"/>'+vfBreath(33,34)+'</g>'; }};

/** Hero classes: skin s -> the figure's SVG body, in class colours with the class's head gear and what they carry. */
const VHERO_ART={
 knight:s=>{ const c='#5b6574';
  const helm=`<path d="M15 4.2C10.8 4.2 8.4 7.4 8.6 11.4C8.8 14.6 10.8 16.6 14 17L19.4 16.6C21.4 15.4 22 13 21.8 10.4`
   +`C21.4 6.6 18.8 4.2 15 4.2Z" fill="#9aa4b0" ${vfInk()}/><path d="M16.4 10.4h5.4" stroke="${VF_INK}" stroke-width="1.6"/>`
   +'<path d="M11 5.6C12.4 4.6 14.2 4.2 16 4.4" fill="none" stroke="#e6ecf2" stroke-width="1"/>'
   +`<path d="M14 4.6C13 2 14.6.2 17 .4C16 1.4 15.6 2.8 16.2 4.4Z" fill="#a8423a" ${vfInk(.8)}/>`;
  return vfFig({cloak:vfCloak(c)+`<path d="M12.4 20.6h7.6l.8 14-4.6 2.2-4.4-2.2Z" fill="#7a2a30" ${vfInk(.9)}/>`
    +'<path d="M16.3 23v8M13.8 26.4h5" stroke="#c9a45c" stroke-width="1"/>',
   head:helm,arm:vfArm(c,s,[25,30]),front:vfLamp(25,31.2)}); },
 warden:s=>{ const c='#2f4a3a';
  return vfFig({back:'<path d="M4.6 34L21 4" stroke="#4a3622" stroke-width="1.8"/>'
    +`<path d="M1.6 32.2l4-4 3.4 3.6-4 4Z" fill="#8d96a2" ${vfInk(1)}/>`,
   cloak:vfCloak(c),arm:vfArm(c,s),
   head:vfHead(s,'#2a2420')+`<ellipse cx="15" cy="7.4" rx="10.6" ry="2.2" fill="#1d1a16" ${vfInk(1.1)}/>`
    +`<rect x="10" y="1.4" width="10" height="6" rx="1.6" fill="#1d1a16" ${vfInk(1.1)}/>`
    +'<path d="M10.4 6h9.2" stroke="#6b4a2c" stroke-width="1.2"/>'}); },
 witch:s=>{ const c='#4f7299';
  return vfFig({back:'<path d="M26 8V51" stroke="#6b4a2c" stroke-width="1.8"/>',cloak:vfCloak(c,{long:1}),
   head:vfHead(s,'#dfe6ee')+`<path d="M7.6 9.4L12.4-4.4L22.4 9.4Z" fill="#26344f" ${vfInk(1.1)}/>`
    +'<path d="M7 9.4h16" stroke="#26344f" stroke-width="2.4" stroke-linecap="round"/>',
   arm:vfArm(c,s,[25.6,26]),front:'<circle cx="26" cy="6" r="5.4" fill="rgba(170,220,255,.38)"/>'
    +`<path d="M26 1.6l2.6 4.4-2.6 4.4-2.6-4.4Z" fill="#cdeeff" ${vfInk(1)}/>`}); },
 alchemist:s=>{ const c='#4e4232';
  return vfFig({cloak:vfCloak(c),
   head:vfHood('#2c2620',s)+`<path d="M18 10.4C19.8 9.8 21 10.4 21.6 11.4L28.8 14.6L21 15.8C19.4 15.6 18.4 14.4 18 12.6Z"`
    +` fill="#c9b48a" ${vfInk(1)}/><circle cx="19.6" cy="11.6" r="1.2" fill="#7fd46a" ${vfInk(.6)}/>`
    +`<ellipse cx="15" cy="5.4" rx="8.4" ry="1.9" fill="#1d1a16" ${vfInk(1)}/>`,
   arm:vfArm(c,s,[24,29.6]),front:'<circle cx="24.4" cy="32.4" r="6" fill="rgba(140,230,110,.3)"/>'
    +`<circle cx="24.4" cy="33" r="3.2" fill="#7fd46a" ${vfInk(1)}/><rect x="23.3" y="28.6" width="2.2" height="2.6" fill="#cfc6b0"/>`,
   breath:false}); },
 hunter:s=>{ const c='#5e5446',pelt='#77705f';
  return vfFig({back:'<path d="M5 15Q-3 30 5 45" fill="none" stroke="#6b4a2c" stroke-width="1.7"/>'
    +'<path d="M5 15V45" stroke="#cfc6b0" stroke-width=".6"/>',
   cloak:vfCloak(c)+'<path d="M8.6 18.6q6.4 4.6 13 0" fill="none" stroke="#a39c90" stroke-width="2.6" stroke-linecap="round"/>',
   head:`<path d="M9.6 8l.6-6 3.6 4.2ZM16.4 5.4l3.4-4.6 1.2 6.6Z" fill="${pelt}" ${vfInk(1)}/>`+vfHood(pelt,s)
    +`<path d="M17 5.4C20 4.6 23.2 5.4 24.4 7.4L21.6 8.6C20 7.4 18.4 7 17 7.2Z" fill="${pelt}" ${vfInk(.9)}/>`,
   arm:vfArm(c,s)}); },
 cantor:s=>{ const c='#7a2a30';
  return vfFig({cloak:vfCloak(c,{long:1})+'<path d="M10 18.4h10" stroke="#e8dcc0" stroke-width="2"/>',
   head:vfHead(s,'#4a3524')+`<path d="M10 8.6C10.6 5.6 13 4.6 15.4 4.8C17.6 5 19.2 6.2 19.6 8Z" fill="#1d1a16" ${vfInk(.9)}/>`,
   arm:vfArm(c,s,[23.4,28.2]),front:`<rect x="20.4" y="25.6" width="8.6" height="6.4" rx="1" fill="#3a2418" ${vfInk(1)}/>`
    +'<path d="M24.7 25.6v6.4" stroke="#c9a45c" stroke-width="1"/>'}); }};
const VHERO_SKIN={knight:'#d9b49a',warden:'#c89a7c',witch:'#e3c2a8',alchemist:'#d9b49a',hunter:'#a8775c',cantor:'#e3c2a8'};
const vfInk=(w=1)=>`stroke="${VF_INK}" stroke-width="${w}" stroke-linejoin="round"`;
/** #rrggbb times k (k < 1 darker, k > 1 lighter). */
function vfShade(hex,k){ const n=parseInt(hex.slice(1),16);
 return '#'+[n>>16,n>>8&255,n&255].map(c=>clamp(Math.round(c*k),0,255).toString(16).padStart(2,'0')).join(''); }
/** Two booted legs under the hem; they step while walking (back leg half a stride behind). */
function vfLegs(col='#1d1712'){ const leg=(x,cls)=>`<g class="vlg ${cls}"><path d="M${x} 39.5v8.4" stroke="${VF_INK}"`
  +` stroke-width="3.8" stroke-linecap="round"/><path d="M${x} 39.5v8.4" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`
  +`<path d="M${x-1.5} 47.4h4.2q1.7 0 1.7 1.6v1.2H${x-1.5}Z" fill="#241c16" ${vfInk(.8)}/>`
  +`<path d="M${x-.6} 48.2h2.4" stroke="#8a7a68" stroke-width=".6" opacity=".7"/></g>`;
 return leg(11.4,'vlg-b')+leg(17.4,'vlg-f'); }
/** Cloak or robe: shadow on the back, fold lines, a light front edge, a ragged hem (lower for a long robe), snow on the shoulders. */
function vfCloak(c,o={}){ const h=o.long?48.6:45.2,w=o.wide?2.2:0;
 const back=`M15 14.6C9.6 16 7.2 24 6.2 31C5.4 37 ${4.8-w} ${h-4} ${4.2-w} ${h}L${7-w*.5} ${h-.9}L10 ${h+.3}`;
 const d=`${back}L11.4 ${h-1.8}L12.6 ${h+.7}L14.4 ${h-1.3}L16 ${h+1}L17.8 ${h-.9}L19.2 ${h+.5}L20.8 ${h-1.6}`
  +`L22.2 ${h+.3}L${23.6+w*.5} ${h-.8}L${24.6+w*.7} ${h+.6}L${26+w} ${h-1.1}C${25+w} 37 24.4 30 23 24C21.8 18.6 19 15 15 14.6Z`;
 return `<path d="${d}" fill="${c}" ${vfInk()}/><path d="${d}" fill="url(#vshade)"/>`
  +`<path d="${back}C9.6 36 10.6 24 15 14.6Z" fill="rgba(4,8,18,.26)"/>`
  +`<path d="M7.4 ${h-9}l3.2-3M6.8 ${h-6}l3.6-3.4M6.4 ${h-3}l3.8-3.6" stroke="${VF_INK}" stroke-width=".5" opacity=".55"/>`
  +'<path d="M14 15.2C9.8 16.8 7.8 23 7 30" fill="none" stroke="#bcd0ea" stroke-width=".8" opacity=".55"/>'
  +`<path d="M12.6 26Q11.8 36 12.4 ${h-1}M18.4 27Q19.6 36 19.8 ${h-.8}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width=".9"/>`
  +'<path d="M18.6 16.6C21.4 19 22.8 23.4 23.6 28.6" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1.3"'
  +' stroke-linecap="round"/><path d="M9.4 18.4q3-1.8 7.2-1.5" fill="none" stroke="#eef4fb" stroke-width="1.1"'
  +' stroke-linecap="round" opacity=".8"/>'; }
/** The near arm: swings while walking, or (hold = [x, y]) reaches forward with the hand at x,y to carry something. */
function vfArm(c,skin,hold){ const [hx,hy]=hold||[20.2,32];
 const d=hold?`M17.6 19.4C19.6 21.6 ${(17.6+hx)/2+1.6} ${(19.4+hy)/2} ${hx-.6} ${hy-.8}`:'M17.6 19.4C19.8 23 20.6 27 20.2 31.2';
 return `<g${hold?'':' class="varm"'}><path d="${d}" fill="none" stroke="${VF_INK}" stroke-width="4.4" stroke-linecap="round"/>`
  +`<path d="${d}" fill="none" stroke="${vfShade(c,.8)}" stroke-width="2.8" stroke-linecap="round"/>`
  +`<circle cx="${hx}" cy="${hy}" r="1.7" fill="${skin}" ${vfInk(.9)}/></g>`; }
/** Hood with the face in profile in its opening (nose to the right) and snow on the crown. */
function vfHood(c,skin){
 return `<path d="M15 4.2C10.6 4.2 8 7.6 8.2 11.6C8.4 14.6 10.4 16.6 13.4 17.2L19.6 16.4C21.6 15 22.4 12.6 22 10`
  +`C21.4 6.4 18.6 4.2 15 4.2Z" fill="${c}" ${vfInk()}/><path d="M17 8.2C19.6 8.4 21.5 10.3 21.7 12.6`
  +'C21.8 14.3 20.8 15.7 19.1 16.1L16.6 15.6C15.8 13.6 15.8 10.5 17 8.2Z" fill="#0c121c"/>'
  +`<path d="M18.3 10C19.6 10.4 20.5 11.5 20.9 12.6L20.2 13L20.6 14.2C20.1 15 19.3 15.3 18.4 15.2C17.7 13.6 17.6 11.5 18.3 10Z"`
  +` fill="${skin}"/><path d="M10 7.4C11.4 5.1 14 4.2 16.8 4.6C14.2 5.3 12 6.4 10 7.4Z" fill="#eef4fb" opacity=".9"/>`; }
/** Bare head in profile: face, hair (cap of colour `hair`), an eye; `beard` adds one in that colour. */
function vfHead(skin,hair,beard){
 return `<path d="M14.6 5.4C11.4 5.4 9.2 7.8 9.2 11C9.2 13.8 10.8 16 13.6 16.4L17.4 16.4C19 16 19.8 15 19.9 14L20.9 13.3`
  +`L19.9 12.4C20.2 8.2 18 5.4 14.6 5.4Z" fill="${skin}" ${vfInk(1.1)}/><path d="M14.6 5.4C11.4 5.4 9.2 7.8 9.2 11`
  +`C9.2 12.6 9.6 13.8 10.4 14.8C11 12 12.4 9.8 15.6 9.2C17.4 8.9 19 9.4 19.9 10.4C19.4 7.2 17.4 5.4 14.6 5.4Z" fill="${hair}"/>`
  +'<circle cx="17.6" cy="11.4" r=".75" fill="#05080e"/>'
  +(beard?`<path d="M19.4 14.4C19.6 17 18.4 19.4 16 20.2C14.4 18.8 13.8 16.8 14.4 15.4Z" fill="${beard}" ${vfInk(.8)}/>`:''); }
/** A lantern hanging from the hand at x,y, with its glow. */
const vfLamp=(x,y)=>`<circle cx="${x}" cy="${y+6}" r="8" fill="rgba(255,190,100,.26)"/><path d="M${x} ${y}v2.4" stroke="${VF_INK}"`
 +` stroke-width="1"/><path d="M${x-2.4} ${y+2.6}h4.8l-.6 6.4h-3.6Z" fill="#ffb347" ${vfInk(1)}/>`
 +`<path d="M${x-2.8} ${y+2.6}h5.6M${x-2.2} ${y+9}h4.4" stroke="${VF_INK}" stroke-width="1.3"/>`;
/** Breath steam in front of the face (fades in and out, css). */
const vfBreath=(x=21.8,y=14.2)=>`<circle class="vbreath" cx="${x}" cy="${y}" r="1.9" fill="#e6eef8"/>`;
/** Put the parts together in drawing order. */
function vfFig(p){ return '<ellipse cx="15.4" cy="50.8" rx="9.4" ry="1.9" fill="rgba(52,74,104,.38)"/>'
 +'<g filter="url(#vpaint)" transform="translate(15 0) scale(.9 1) translate(-15 0)">'
 +(p.back||'')+(p.legs??vfLegs())+(p.cloak||'')+(p.mid||'')+(p.head?vfSmallHead(p.head):'')+(p.arm||'')+(p.front||'')
 +(p.breath===false?'':vfBreath(p.bx,p.by))+'</g>'; }
/** Heads are drawn at the old, larger size; this sets them on the shoulders at the slimmer proportions of the painted art. */
const vfSmallHead=h=>`<g transform="translate(15 12.4) scale(.8) translate(-15 -11)">${h}</g>`;
/** Shared paint for every figure (put once in the page): the moonlit-to-shadow wash over cloaks (#vshade) and the
 *  watercolour treatment (#vpaint: slightly wobbly ink edges and paper grain), so the figures sit with the painted houses. */
function villageFigureDefs(){ return '<svg class="vfdefs" width="0" height="0" aria-hidden="true" focusable="false"><defs>'
 +'<linearGradient id="vshade" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#d6e4fa" stop-opacity=".34"/>'
 +'<stop offset=".45" stop-color="#d6e4fa" stop-opacity="0"/><stop offset="1" stop-color="#03070f" stop-opacity=".5"/>'
 +'</linearGradient><filter id="vpaint" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">'
 +'<feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="4" result="w"/>'
 +'<feDisplacementMap in="SourceGraphic" in2="w" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="d"/>'
 +'<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="9" result="n"/>'
 +'<feColorMatrix in="n" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="g"/>'
 +'<feComposite in="d" in2="g" operator="arithmetic" k1=".62" k2=".6" k3="0" k4="0"/></filter></defs></svg>'; }

/** One villager as SVG markup: kind (VF_KIND), cloak colour, variant number (also picks the skin tone). */
function villageWalkerSVG(kind,c,v){ const f=VF_KIND[kind]||VF_KIND.traveller;
 return `<svg viewBox="0 0 34 54" aria-hidden="true">${f(c,v,VF_SKIN[v%VF_SKIN.length])}</svg>`; }
/** One of your heroes: the class figure, plus a faint warm ring at the feet that tells heroes from villagers. */
function villageHeroSVG(cls){ const f=VHERO_ART[cls]||VHERO_ART.knight;
 return '<svg viewBox="0 0 34 54" aria-hidden="true"><ellipse cx="15" cy="51" rx="11" ry="2.8" fill="rgba(255,206,120,.42)"/>'
  +`${f(VHERO_SKIN[cls]||VF_SKIN[0])}</svg>`; }
