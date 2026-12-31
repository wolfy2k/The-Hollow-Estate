/* The Hollow Estate — Map village figures: hand-inked gothic watercolor miniatures for villagers, hounds, and heroes.
   3/4 side view facing right in a 38x56 box (feet at y 52). Built from articulated parts: counter-swinging back arm (.varm-b),
   booted legs (.vlg-b / .vlg-f), tailored coats/robes/dresses with folds, fur trim and snow dust, expressive heads/hoods/helms,
   swinging or item-bearing front arm (.varm), and cold breath steam (.vbreath). A limb's group carries its joint (data-o).
   Nothing inside an SVG is animated (the page would be styled, laid out and painted anew in every frame): breath is a layer of
   its own (vfAlive), and a walk is a strip of poses painted once and stepped through (villageStride): docs/PERFORMANCE.md.
   Purely cosmetic. Classic script (not a module): loaded before village-life.js. */
'use strict';
const VF_INK='#121824';
const VF_SKIN=['#ddb89e','#ca9c7e','#e6c6ae','#ad7c60'];
const vfInk=(w=1.05)=>`stroke="${VF_INK}" stroke-width="${w}" stroke-linejoin="round"`;
const vfBreath=(x=25.2,y=14.4)=>`<circle class="vbreath" cx="${x}" cy="${y}" r="1.9" fill="#e8f1fb"/>`;
const VHERO_LIGHT={knight:'255,188,92',warden:'92,224,198',witch:'136,210,255',alchemist:'126,226,104',hunter:'',cantor:'255,194,104',
 reaver:'',hussite:'',pilgrim:'255,214,150',nun:'255,70,80',zealot:'255,130,60',harpooner:'255,188,92'};
const VHERO_SKIN={knight:'#ddb89e',warden:'#d4ab8e',witch:'#dce4f0',alchemist:'#ddb89e',hunter:'#b8876a',cantor:'#c8cac0',
 reaver:'#c89a7c',hussite:'#d4a88a',pilgrim:'#e0c0a4',nun:'#f2eee6',zealot:'#b8b0ac',harpooner:'#c8a890'};

/** Villager kinds: (cloak colour c, variant v, skin s) -> rich layered SVG body. */
const VF_KIND={
 traveller:(c,v,s,o)=>{ const pack=v%2===0?`<rect x="4.8" y="18.4" width="7.4" height="12.2" rx="2.4" fill="#5c4632" ${vfInk(1.05)}/>`
   +`<ellipse cx="8.5" cy="17.8" rx="4" ry="2" fill="#8b7b65" ${vfInk(.9)}/><path d="M5.4 23.4h6.4" stroke="#2d2015" stroke-width="1"/>`:'';
  const staff='<path d="M27.6 13v39" stroke="#4b3520" stroke-width="2.1" stroke-linecap="round"/>';
  return vfFig({back:pack,backArm:vfBackArm(c,s),legs:vfLegs('#28242c','#1e1611'),
   cloak:vfCoat(c,{cape:1,fur:'#8c8275'}),head:vfHood(c,s,'#9b9184'),
   arm:vfArm(c,s,v%2?[27.2,27.6]:[27.4,30.6]),front:v%2?staff:vfLamp(27.4,31.6),...o}); },
 wife:(c,v,s,o)=>{ const sc=['#b9ab96','#8c6e78','#7c8b99'][v%3],sh=['#7d433b','#5f6f82','#7e664c'][v%3];
  const dress=vfCoat(c,{long:1,wide:1.4,belt:false})
   +`<path d="M18.2 28.4L25.2 28.8C26 35.8 26.8 42.6 27.4 48.6L18.4 49.2Z" fill="#dfd5c3" ${vfInk(.95)}/>`
   +'<path d="M18.4 28.6h6.8" stroke="#9e8e76" stroke-width="1.2"/>'
   +`<path d="M11.2 17.4Q17.6 25.4 24.4 18.2L23.4 24.6Q17.4 29.8 11.8 24.2Z" fill="${sh}" ${vfInk(1)}/>`
   +'<circle cx="19.6" cy="21.6" r="1.1" fill="#cfa85e" stroke="#121824" stroke-width=".6"/>';
  const basket='<path d="M23.2 32.2q4.5-6.2 8.8 0" fill="none" stroke="#3b2818" stroke-width="1.4"/>'
   +`<path d="M22.2 31.8h10.8l-1.3 6.6h-8.2Z" fill="#946d43" ${vfInk(1)}/>`
   +'<path d="M23.2 34.2h8.8M23.6 36.4h8" stroke="#5c4024" stroke-width=".8"/>'
   +`<ellipse cx="26.2" cy="31.2" rx="2.6" ry="1.4" fill="#dfa85c" ${vfInk(.7)}/>`
   +`<ellipse cx="29.4" cy="31.4" rx="2.1" ry="1.1" fill="#e8e0d0" ${vfInk(.7)}/>`;
  const kerchief=vfHood(sc,s)+`<path d="M19.8 16.6l2.8 2.6-1.8 1Z" fill="${sc}" ${vfInk(.8)}/>`;
  return vfFig({backArm:vfBackArm(sh,s),legs:vfLegs('#2a2326','#1e1713'),cloak:dress,head:kerchief,
   arm:vfArm(c,s,[26.2,30.8]),front:v%2?vfLamp(26.4,31.8):basket,...o}); },
 child:(c,v,s,o)=>{ const sf=['#b5443a','#c68f34','#3c7290'][v%3],cap=vfShade(sf,.82);
  const scarf=`<path d="M12.2 16.6h10.8l-.8 3.6h-9.6Z" fill="${sf}" ${vfInk(.95)}/>`;
  const twigs=`<g transform="rotate(-18 24 30)"><rect x="20" y="28.4" width="9.4" height="3.2" rx="1.2" fill="#6b4a2b" ${vfInk(.9)}/>`
   +'<path d="M24.6 28v3.8" stroke="#c8a468" stroke-width="1"/></g>';
  return vfFig({back:`<path d="M13 18.4L5.6 22.8L8 25.4L13.8 20.6Z" fill="${sf}" ${vfInk(.95)}/>`,
   backArm:vfBackArm(c,s),legs:vfLegs('#2a2630','#221913'),cloak:vfCoat(c,{belt:'#2c2018'}),
   mid:scarf,
   head:vfHead(s,'#4a3524')+`<path d="M11.2 10.2C11.4 6 14.2 4 17.4 4C20.8 4 22.8 6.2 23 9.8Z" fill="${cap}" ${vfInk(1)}/>`
    +`<circle cx="15.2" cy="3.4" r="1.7" fill="#eef4fb" ${vfInk(.8)}/>`,
   arm:vfArm(c,s,v%2?[24.6,30.2]:null),front:v%2?twigs:'',...o,...(o?{mid:scarf}:{})}); },
 elder:(c,v,s)=>vfFig({legs:vfLegs('#252124','#1a1410'),
  cloak:`<g transform="rotate(6 18 47)">${vfCoat(c,{long:1,fur:'#aeb6c2'})}`
   +`${vfHead(s,'#cfd6e0','#e4e9f0')}`
   +`<path d="M11.2 9.6C11.6 5.8 14.4 4.2 17.8 4.2C21 4.2 23.2 6 23.4 9.4Z" fill="#4f3d2e" ${vfInk(1)}/>`
   +`<path d="M11 9.4h12.6" stroke="#9aa2ae" stroke-width="2.2" stroke-linecap="round"/>`
   +`${vfArm(c,s,[27.6,29.8])}</g>`,
  front:'<path d="M29.4 30.8Q30.6 28.4 28 28.4M29.6 30.2L32 52" fill="none" stroke="#3d2a18" stroke-width="2.2" stroke-linecap="round"/>',
  bx:28.4,by:17}),
 monk:(c,v,s,o)=>{ const r='#3c2c20';
  const candle='<circle cx="26.4" cy="24" r="6.4" fill="rgba(255,202,118,.32)"/>'
   +`<rect x="25.3" y="23.4" width="2.2" height="5.6" fill="#f0e4c8" ${vfInk(.65)}/>`
   +'<ellipse cx="26.4" cy="21.8" rx="1.1" ry="1.9" fill="#ffc864"/>';
  const censer='<path d="M26 28.6l2.4 5.6" stroke="#8c7340" stroke-width="1"/>'
   +`<path d="M26.2 34.2h4.4l-.8 3.2h-2.8Z" fill="#c49e54" ${vfInk(.85)}/>`;
  return vfFig({backArm:vfBackArm(r,s),legs:vfLegs('#241a13','#18120e'),
   cloak:vfCoat(r,{long:1,wide:1,belt:'#c2a66a'})+'<path d="M15.4 17.2l-1 28h5.2l-.8-28Z" fill="#2b1f16" opacity=".65"/>'
    +'<path d="M13.8 29.8l-1.4 9.4" stroke="#c2a66a" stroke-width="1.2"/>',
   head:`<path d="M11.8 8.8L16.2 2L21.8 7.6Z" fill="${r}" ${vfInk(1.05)}/>`+vfHood(r,s),
   arm:vfArm(r,s,[25.8,28.2]),front:v%2?candle:censer,...o}); },
 woodman:(c,v,s,o)=>{
  const logs='<g transform="rotate(-11 18 18)">'
   +`<rect x="4" y="13.8" width="25" height="4.4" rx="2" fill="#6a492b" ${vfInk(1.05)}/>`
   +`<rect x="5.6" y="17.8" width="22.4" height="4.4" rx="2" fill="#805a36" ${vfInk(1.05)}/>`
   +'<circle cx="28" cy="16" r="1.4" fill="#cfa674"/><circle cx="27" cy="20" r="1.4" fill="#cfa674"/></g>';
  const axe='<path d="M23.8 26.2L9.4 6.6" stroke="#4d3722" stroke-width="2.2" stroke-linecap="round"/>'
   +`<path d="M6.8 5.4l4.8-2.8 2.4 4.6-4.6 2.6Z" fill="url(#vsteel)" ${vfInk(1)}/>`;
  const vest=`<path d="M12.6 17.2h9.2l.8 11.4h-11Z" fill="#9c8e7b" ${vfInk(.95)}/>`;
  const cap=`<path d="M11.2 9.8C11.4 5.8 14.2 3.8 17.6 3.8C21 3.8 23.2 5.8 23.4 9.2Z" fill="#68513b" ${vfInk(1)}/>`
   +'<path d="M10.8 9.6h13" stroke="#9e8b72" stroke-width="2.2" stroke-linecap="round"/>';
  return vfFig({back:v%2?'':axe,backArm:vfBackArm(c,s),legs:vfLegs('#2d2620','#1e1610'),
   cloak:vfCoat(c)+vest,mid:v%2?logs:'',head:vfHead(s,'#4a3422','#5c4028')+cap,
   arm:vfArm(c,s,v%2?[24.2,19.4]:[23.4,26]),...o}); },
 watch:(c,v,s)=>{
  const halberd='<path d="M27.8 2v50" stroke="#3d2c1b" stroke-width="2.1"/>'
   +`<path d="M27.8-2.4l2.2 6.4h-4.4ZM27.8 3.6l4.6 2.2-1.2 4.4-3.4-1.8Z" fill="url(#vsteel)" ${vfInk(.95)}/>`;
  const cuirass=`<path d="M12 18.2h10.8l.8 11.2H11.2Z" fill="url(#vsteel)" ${vfInk(1.05)}/>`
   +'<path d="M12.6 22.4h9.8M12.2 26h10.4" stroke="rgba(12,18,28,.55)" stroke-width=".9"/>';
  const helm=`<path d="M9.4 9.8h16.4l-2.6-4.6H12Z" fill="url(#vsteel)" ${vfInk(1)}/>`
   +`<path d="M13 5.4C13.6 2.6 21 2.6 21.6 5.4Z" fill="url(#vsteel)" ${vfInk(1)}/>`;
  return vfFig({back:halberd,backArm:vfBackArm(c,s),legs:vfLegs('#272b34','#1a1714'),
   cloak:vfCoat(c,{cape:1})+cuirass,head:vfHead(s,'#382a1e')+helm,
   arm:vfArm(c,s,[27.2,28]),front:vfLamp(22.4,31.2)}); },
 dog:(c,v)=>{ const f=['#725a42','#3b3632','#9c9488'][v%3],d=vfShade(f,.72),lt=vfShade(f,1.22);
  const leg=(x,y1,cls)=>`<g class="vlg ${cls}" data-o="${(x-.3).toFixed(1)} ${y1}">`
   +`<path d="M${x} ${y1}L${x-.6} 51.2" stroke="${VF_INK}" stroke-width="3.8"`
   +` stroke-linecap="round"/><path d="M${x} ${y1}L${x-.6} 51.2" stroke="${d}" stroke-width="2.3" stroke-linecap="round"/></g>`;
  return '<ellipse cx="19" cy="52" rx="13.2" ry="2" fill="rgba(12,22,36,.42)"/>'
   +`<path d="M7.6 38.2Q2.2 34.4 4.2 28.4" fill="none" stroke="${VF_INK}" stroke-width="4" stroke-linecap="round"/>`
   +`<path d="M7.6 38.2Q2.2 34.4 4.2 28.4" fill="none" stroke="${f}" stroke-width="2.4" stroke-linecap="round"/>`
   +leg(11.4,40.4,'vlg-b')+leg(24.2,40.4,'vlg-b')+leg(9.2,40.8,'vlg-f')+leg(26.6,40.8,'vlg-f')
   +`<path d="M6.8 37.6C6.8 33.4 10.6 31.8 16.6 32.2C21.4 32.5 24.4 31.4 26.8 29.4L28.8 25.8L30.8 29.2L35 31.2`
   +`L34.6 33.8L30.8 34.8C29.4 39.2 26.4 42.2 21.8 42.2C18.2 42.2 15.6 40.8 12.6 41.2C9.2 41.6 6.8 40.2 6.8 37.6Z"`
   +` fill="${f}" ${vfInk(1.15)}/>`
   +`<path d="M22.6 31.6C24.4 29.6 27 29.4 28.6 31.4C28.8 34.8 26.8 38.2 23.6 39.4Z" fill="${lt}" opacity=".35"/>`
   +'<path d="M7.8 39.4C12.4 42.4 22.2 42.4 28.2 39.4C22.4 40.6 13.8 40.6 7.8 39.4Z" fill="rgba(4,8,16,.32)"/>'
   +`<path d="M27 29.4l-.4-4.2 3 3.2ZM29.2 29l1-3.6 1.6 3.6Z" fill="${d}" ${vfInk(.85)}/>`
   +`<circle cx="31.2" cy="30.8" r=".7" fill="${VF_INK}"/><circle cx="34.6" cy="32" r=".9" fill="${VF_INK}"/>`
   +'<path d="M25.6 31.8L28.2 36.8" stroke="#9c3830" stroke-width="1.6" stroke-linecap="round"/>'
   +'<path d="M11 32.8q6.4-1.4 12.6-.2" fill="none" stroke="#eef5fd" stroke-width="1" opacity=".72"/>'+vfBreath(36.2,32.4); }};

/** Hero classes matched to assets/h-*.webp: Lantern Knight, Grave Warden, Frost Witch, Plague Alchemist, Wolf Hunter, Cantor,
    Antler Reaver, Hussite Flailman, Censer Pilgrim, Hourglass Nun, Ember Zealot, Chain Harpooner. */
const VHERO_ART={
 knight:s=>{ const c='#294c5e';
  const shield=`<path d="M10.4 21.4h8.6v8.2c0 4.6-4.3 7.2-4.3 7.2s-4.3-2.6-4.3-7.2Z" fill="url(#vsteel)" ${vfInk(1.1)}/>`
   +'<path d="M14.7 23.2v9.8M12.6 26.2h4.2" stroke="#141b26" stroke-width="1.3"/>';
  const helm=`<path d="M17.4 4.4C13 4.4 10.8 7.4 11 11.6C11.2 15 13.4 17 16.8 17.4L22.4 16.8C24.2 15.4 24.8 12.8 24.4 10`
   +`C23.8 6.4 21.2 4.4 17.4 4.4Z" fill="url(#vsteel)" ${vfInk(1.1)}/>`
   +'<path d="M18.6 10.8h5.8M21.6 8.4v5.8" stroke="#0c111a" stroke-width="1.5"/>'
   +'<path d="M13.2 6C15 4.9 17.4 4.6 19.6 5" fill="none" stroke="#eef5fd" stroke-width="1"/>';
  const sword='<path d="M11.6 32.4L5.2 42.6" stroke="#36404e" stroke-width="2.2" stroke-linecap="round"/>';
  return vfFig({back:sword,backArm:vfBackArm('#465262',s),legs:vfLegs('#3b4654','#262e3a'),
   cloak:vfCoat(c,{cape:1})+`<path d="M14.4 17.4h7.8l.8 11.4h-9.2Z" fill="url(#vsteel)" ${vfInk(1)}/>`,
   mid:shield,head:helm,arm:vfArm('#566374','#3a4452',[28,30.2]),front:vfLamp(28,31.2),breath:false}); },
 warden:s=>{ const coat='#4b3221',cape='#7e2628';
  const pole='<path d="M6.4 36.4L25.4 2.4" stroke="#422d1b" stroke-width="2.1" stroke-linecap="round"/>'
   +`<path d="M25.4 2.4l3.2-3.8-.8 5.2ZM23.4 5.8l-4.2-1.8 2.2-3.6 3.6 2.8Z" fill="url(#vsteel)" ${vfInk(.95)}/>`;
  const hat=`<ellipse cx="17.6" cy="8.2" rx="11.2" ry="2.3" fill="#18171c" ${vfInk(1.05)}/>`
   +`<path d="M12.4 8.2L13.6 2.2h8L22.8 8.2Z" fill="#1e1d24" ${vfInk(1.05)}/>`
   +'<path d="M13 6.8h9.2" stroke="#6a4b2e" stroke-width="1.3"/>';
  return vfFig({back:pole,backArm:vfBackArm(coat,s),legs:vfLegs('#322218','#1c140f'),
   cloak:vfCoat(coat,{cape}),head:vfHead(s,'#2b211a')+hat,
   arm:vfArm(coat,'#38261a',[26.8,29.8]),front:vfLamp(26.8,30.8,'#66ebd2','rgba(92,228,200,.3)')}); },
 witch:s=>{ const c='#1e2c4e',fur='#e4edf8';
  const hair=`<path d="M17.2 5.2C12.2 5.2 9.2 9.4 7.4 16.4C9.8 16.8 12.2 16 14.4 14.8Z" fill="#dce6f4" ${vfInk(.9)}/>`;
  const staff='<path d="M28.2 7v45" stroke="#8cb6dc" stroke-width="2" stroke-linecap="round"/>'
   +'<circle cx="28.2" cy="5.8" r="6" fill="rgba(148,216,255,.36)"/>'
   +`<path d="M28.2-.8l2.8 5.6-1.2 4.2-1.6-1.8-1.6 1.8-1.2-4.2Z" fill="#d8f3ff" ${vfInk(.95)}/>`;
  return vfFig({back:hair,backArm:vfBackArm(c,s),legs:vfLegs('#162038','#121828'),
   cloak:vfCoat(c,{long:1,wide:1.6,fur,furTrim:fur,belt:false}),
   head:vfHead('#dce4f0','#eef4fc'),arm:vfArm(c,'#dce4f0',[27.8,25.6],fur),front:staff}); },
 alchemist:s=>{ const c='#2e372c';
  const vials='<path d="M13 18.6L22.8 29.4" stroke="#4f3922" stroke-width="2"/>'
   +'<circle cx="15.8" cy="21.6" r="1.4" fill="#7be068" stroke="#121824" stroke-width=".6"/>'
   +'<circle cx="18.6" cy="24.6" r="1.4" fill="#ffba52" stroke="#121824" stroke-width=".6"/>'
   +'<circle cx="21.2" cy="27.4" r="1.4" fill="#7be068" stroke="#121824" stroke-width=".6"/>';
  const mask=vfHood('#232a22',s)
   +`<path d="M19.8 9.8C21.8 9.4 23.2 10.2 24 11.4L30.6 14.8L22.8 15.8C20.8 15.5 19.8 14.2 19.8 12Z" fill="#5e6454" ${vfInk(1)}/>`
   +'<circle cx="21.6" cy="11.4" r="1.45" fill="#82eb6c" stroke="#b99752" stroke-width=".8"/>';
  const flask='<circle cx="27.2" cy="26.8" r="6.2" fill="rgba(126,230,104,.3)"/>'
   +`<circle cx="27.2" cy="27.4" r="3.1" fill="#7be068" ${vfInk(.95)}/>`
   +'<rect x="26.2" y="22.8" width="2" height="2.4" fill="#d6ceb8" stroke="#121824" stroke-width=".6"/>'
   +'<circle class="vbreath" cx="27.4" cy="20.6" r="1.7" fill="#a8f596"/>';
  return vfFig({backArm:vfBackArm(c,'#2c241d'),legs:vfLegs('#21261f','#181510'),
   cloak:vfCoat(c,{long:1,cape:1})+vials,head:mask,arm:vfArm(c,'#2c241d',[26.6,25.8]),front:flask,breath:false}); },
 hunter:s=>{ const c='#2b5870',pelt='#7c786c',fur='#a8a498';
  const quiver=`<g transform="rotate(-14 9 20)"><rect x="6.4" y="14.6" width="4" height="12" rx="1.2" fill="#5a3d26" ${vfInk(.95)}/>`
   +'<path d="M7.2 14.6l-1.2-4.2M8.6 14.6l-.4-4.6M9.8 14.6l.8-4.2" stroke="#d8d0c0" stroke-width="1.1"/></g>';
  const wolf=`<path d="M11.6 8.6l.6-5.8 3.6 4ZM17.6 5.6l3-4.6 1.4 5.4Z" fill="${pelt}" ${vfInk(1)}/>`
   +vfHood(pelt,s,fur)
   +`<path d="M17.8 5C21.6 4.4 25.4 5.4 27.4 7.8L26.6 9.4L22.4 9C20.6 7.8 19 7.4 17.8 7.6Z" fill="${pelt}" ${vfInk(.95)}/>`
   +'<path d="M24.4 9l.6 1.3M25.8 9.1l.5 1.2" stroke="#eef4fb" stroke-width=".8"/><circle cx="22.8" cy="6.8" r=".55" fill="#e8cf94"/>';
  const xbow='<path d="M21.4 28.6L32.8 32.8" stroke="#5c3e24" stroke-width="2.3" stroke-linecap="round"/>'
   +'<path d="M30.4 27.4Q34.8 32.8 29.2 37.2" fill="none" stroke="#8a7660" stroke-width="1.6"/>'
   +'<path d="M30.4 27.4L26.2 31L29.2 37.2" fill="none" stroke="#d6ceb8" stroke-width=".6"/>';
  return vfFig({back:quiver,backArm:vfBackArm(c,s),legs:vfLegs('#3a3128','#231b14'),
   cloak:vfCoat(c,{fur,furTrim:fur}),head:wolf+'<path d="M20.4 14.2l1.8 2.4-2.2.6Z" fill="#4a3c32"/>',
   arm:vfArm(c,'#3d2e22',[25.4,30.2],fur),front:xbow}); },
 cantor:s=>{ const robe='#1e1b24',stole='#662330',gold='#c8a45a';
  const crown='<path d="M13 6.2h9.4l-.6-2.2-2 1.2-2.1-1.6-2.1 1.6-2-1.2Z" fill="#2c2830" stroke="#121824" stroke-width=".7"/>'
   +'<rect x="14.2" y="1.6" width="1.4" height="3.2" fill="#efe2c4"/><rect x="17" y=".8" width="1.4" height="4" fill="#efe2c4"/>'
   +'<rect x="19.8" y="1.8" width="1.4" height="3" fill="#efe2c4"/>'
   +'<circle cx="14.9" cy=".6" r="1" fill="#ffc45e"/><circle cx="17.7" cy="-.3" r="1.1" fill="#ffc45e"/>'
   +'<circle cx="20.5" cy=".8" r="1" fill="#ffc45e"/><circle cx="17.7" cy="1" r="4.6" fill="rgba(255,198,110,.26)"/>';
  const tome='<path d="M18.6 30.8v5.4" stroke="#8f98a6" stroke-width="1"/>'
   +`<rect x="15.4" y="35.6" width="6.4" height="7.6" rx=".8" fill="#4a1e26" ${vfInk(.95)}/>`
   +`<path d="M15.4 37.4h6.4M18.6 35.6v7.6" stroke="${gold}" stroke-width=".8"/>`;
  const bell='<path d="M27.8 22.8l1.6-2.8" stroke="#3b2818" stroke-width="1.5" stroke-linecap="round"/>'
   +`<path d="M26.6 19.8l3.6-1.2 1.2 4.2-4.8 1.4Z" fill="${gold}" ${vfInk(.9)}/>`;
  return vfFig({backArm:vfBackArm(robe,s),legs:vfLegs('#16141c','#111015'),
   cloak:vfCoat(robe,{long:1,wide:1.2,cape:stole,belt:gold})
    +`<path d="M17.4 17.6l-1.2 29h2.6l.6-29ZM20.2 17.6l.8 28.6h2.2l-1.2-28.6Z" fill="${stole}" stroke="${gold}" stroke-width=".7"/>`,
   mid:tome,head:vfHead('#c8cac0','#1e1c22')+crown,arm:vfArm(robe,'#c8cac0',[27.6,23.2]),front:bell}); },
 reaver:s=>{ const c='#2c3640',fur='#5d6e7c',bone='#e6dcc4';
  const antlers=`<path d="M14.6 6.4L12.4 1.6L10.2 .4M12.4 1.6L13.6-.8M19.4 5.8L21.2.8L23.8-.4M21.2.8L20.4-1.4"`
   +' fill="none" stroke="#5a4a38" stroke-width="1.3" stroke-linecap="round"/>';
  const skull=`<path d="M14.2 5.6C17.4 4.6 20.6 5.2 22 7.4L27 12.2L24.6 14L20.4 13.6C17 13.4 14.2 11.4 14.2 8.4Z" fill="${bone}"`
   +` ${vfInk(1)}/><circle cx="19.6" cy="9" r="1.1" fill="#7ff0e4"/><circle cx="19.6" cy="9" r="2.6" fill="rgba(127,240,228,.3)"/>`;
  const axe='<path d="M18.4 36.4L31.4 22.4" stroke="#4a3626" stroke-width="2" stroke-linecap="round"/>'
   +`<path d="M29.4 21.2C31.6 18.2 35.6 18.8 36.6 21.2C35.2 21.6 34.6 24.8 35.6 27.2C33 27.4 31 25.4 30.6 23.6Z"`
   +` fill="url(#vsteel)" ${vfInk(.95)}/>`;
  return vfFig({backArm:vfBackArm(c,s),legs:vfLegs('#3a3530','#1d1814'),
   cloak:vfCoat(c,{cape:1,fur,furTrim:fur}),head:vfHood('#1a1f26',s)+antlers+skull,
   arm:vfArm('#4a3a2c',s,[27.4,28.6]),front:axe,breath:false}); },
 hussite:s=>{ const c='#8a7a5c',wood='#6e4a2c';
  const pavise=`<path d="M8.6 18.6h9.6l.6 20.6-5.4 3-5.4-3Z" fill="${wood}" ${vfInk(1.1)}/>`
   +'<path d="M11 21.6h5M11 36.4h5" stroke="#3a2a1c" stroke-width="1"/>'
   +'<path d="M11.6 25.2h4.4l-1.4 3.6v4.2h1.6M13.4 25.2v7.8" fill="none" stroke="#a8322a" stroke-width="1.4"/>';
  const helm=`<path d="M11.6 9.8C11.6 5.6 14.4 3.6 17.6 3.6S23.6 5.6 23.6 9.8Z" fill="url(#vsteel)" ${vfInk(1)}/>`
   +`<path d="M9.8 10.2h15.8" stroke="${VF_INK}" stroke-width="2.6" stroke-linecap="round"/>`
   +'<path d="M9.8 10.2h15.8" stroke="#8c98a8" stroke-width="1.4" stroke-linecap="round"/>'
   +'<path d="M14.4 4.6Q11.2.2 7.8 1.2" fill="none" stroke="#d8cdb4" stroke-width="1.4" stroke-linecap="round"/>';
  const flail='<path d="M26.6 29.4L31.6 33.6" stroke="#5a3e26" stroke-width="2" stroke-linecap="round"/>'
   +'<path d="M31.6 33.6Q33.4 37.4 31.8 40.2" fill="none" stroke="#6c7684" stroke-width="1" stroke-dasharray="1 .8"/>'
   +`<circle cx="31.6" cy="41.6" r="2.2" fill="#4c4a4a" ${vfInk(.9)}/>`;
  return vfFig({backArm:vfBackArm(c,s),legs:vfLegs('#4a4030','#4a3020'),
   cloak:vfCoat(c,{fur:'#b8a888'})+`<path d="M14.4 17.6h7.6l.6 10.6h-8.8Z" fill="url(#vsteel)" ${vfInk(.9)}/>`,
   mid:pavise,head:vfHead(s,'#4a3420','#4a3420')+helm,arm:vfArm(c,s,[26.4,29.4]),front:flail}); },
 pilgrim:s=>{ const c='#b8ab92',tab='#8a3430',brass='#c8a050';
  const staff='<path d="M29.4 8v44" stroke="#5a3e26" stroke-width="1.6" stroke-linecap="round"/>'
   +`<path d="M29.4 1.6v7.4M26.6 4.4h5.6" stroke="${brass}" stroke-width="1.6" stroke-linecap="round"/>`;
  const censer=`<path d="M12.6 30.4v4.6" stroke="#8f98a6" stroke-width=".8"/>`
   +`<path d="M10.4 35.2h4.4l-.6 3.6h-3.2Z" fill="${brass}" ${vfInk(.9)}/>`
   +'<circle class="vbreath" cx="9.6" cy="33.2" r="2" fill="#e8e2d4"/>';
  return vfFig({back:censer,backArm:vfBackArm(c,s),legs:vfLegs('#3a3430','#2a2018'),
   cloak:vfCoat(c,{long:1,wide:1.2,belt:'#4a3020'})+`<path d="M16.4 18l-.8 30h4.6l-.4-30Z" fill="${tab}" ${vfInk(.8)}/>`,
   head:vfHood('#d4c8b0',s,'#e4dac6'),arm:vfArm(c,s,[28.6,27.4]),front:staff}); },
 nun:s=>{ const robe='#e0d6c4',blood='#7a1e22';
  const veil=`<path d="M17.2 4.4C12.4 4.4 9.6 8 9.8 12.4C10 18 8.6 22.4 7 26.4L13.6 24.2C15 21.4 15.8 18.6 16 17.4L21.8 17`
   +`C23.8 15.6 24.4 13 24 10.2C23.4 6.6 20.8 4.4 17.2 4.4Z" fill="#16141a" ${vfInk(1.05)}/>`
   +'<path d="M19.6 8.4C21.8 8.6 23.4 10.4 23.6 12.8C23.6 14.6 22.8 15.8 21.2 16.3L19 15.8C18.2 13.6 18.4 10.6 19.6 8.4Z"'
   +' fill="#f2eee6" stroke="#121824" stroke-width=".6"/><path d="M20.8 11.2h1.6" stroke="#121824" stroke-width=".7"/>';
  const staff='<path d="M28.4 9v43" stroke="#3a3440" stroke-width="1.5" stroke-linecap="round"/>'
   +vfLamp(28.4,1.6,'#e0303c','rgba(255,60,70,.3)');
  return vfFig({backArm:vfBackArm(robe,'#f2eee6'),legs:vfLegs('#2a1e1e','#1c1414'),
   cloak:vfCoat(robe,{long:1,wide:1.4,belt:'#4a2a20'})+`<path d="M15.6 30Q19 38 17.4 49.6L24.6 49C23.4 42 22 35 21 29.6Z"`
    +` fill="${blood}" opacity=".7"/>`,
   head:veil,arm:vfArm(robe,'#f2eee6',[27.8,26.6]),front:staff,breath:false}); },
 zealot:s=>{ const c='#2e2236',ember='#ff7a3a';
  const thorns='<path d="M12.6 7.6l-1.4-2.4M15 6.2l-.6-2.8M17.8 5.8l.4-2.8M20.6 6.4l1.2-2.6M22.6 8l2-1.8"'
   +' stroke="#2a2420" stroke-width="1" stroke-linecap="round"/>';
  const blind='<path d="M12.2 11.2Q17.6 9.6 23.4 11.4L23.4 13.2Q17.6 11.6 12.2 13.2Z" fill="#8a2a24" stroke="#121824" stroke-width=".6"/>';
  const torch='<path d="M28.4 13v39" stroke="#3a2a22" stroke-width="1.8" stroke-linecap="round"/>'
   +'<circle cx="28.4" cy="8.2" r="6.4" fill="rgba(255,120,50,.3)"/>'
   +`<path d="M28.4 1.2C31.8 4.6 31.6 9 30.4 11.6h-4C25 9 25.6 5.6 28.4 1.2Z" fill="${ember}" ${vfInk(.9)}/>`
   +'<path d="M28.4 5.6c1.2 1.6 1.2 3.4.6 5h-1.4c-.6-1.6-.4-3.4.8-5Z" fill="#ffd27a"/>';
  return vfFig({backArm:vfBackArm(c,'#a8a0a0'),legs:vfLegs('#241c26','#1a1418'),
   cloak:vfCoat(c,{long:1,wide:1.2,cape:'#4a2a24',furTrim:'#8a3a20'}),
   head:vfHead('#b8b0ac','#2a2428')+blind+thorns,arm:vfArm(c,'#b8b0ac',[27.6,26.4]),front:torch,breath:false}); },
 harpooner:s=>{ const c='#1e2228';
  const pole='<path d="M6.8 40.6L33.6 18.2" stroke="#4a3626" stroke-width="1.8" stroke-linecap="round"/>'
   +`<path d="M33.6 18.2l3.4-3.6-1.2 4.8ZM32 17.4l1.8-2.4.8 1.6Z" fill="url(#vsteel)" ${vfInk(.8)}/>`
   +'<path d="M25.4 25.6Q28.6 31 26.4 34.2" fill="none" stroke="#7c8490" stroke-width="1" stroke-dasharray="1.2 .8"/>';
  const mask='<path d="M19.6 8.6C21.6 8.8 23.2 10.4 23.4 12.6C23.4 14.4 22.6 15.6 21 16L19.2 15.6C18.4 13.4 18.6 10.6 19.6 8.6Z"'
   +' fill="#a8b4c0" stroke="#121824" stroke-width=".6"/><path d="M20.6 11.4h1.8" stroke="#121824" stroke-width=".8"/>';
  return vfFig({back:pole,backArm:vfBackArm(c,s),legs:vfLegs('#2a2420','#1c1612'),
   cloak:vfCoat(c,{long:1,cape:1,belt:'#3a2a1c'}),head:vfHood('#14181e',s)+mask,
   arm:vfArm(c,'#2e2620',[24.4,29.4]),front:vfLamp(24.4,30.4),breath:false}); }};

/** #rrggbb times k (k < 1 darker, k > 1 lighter). */
function vfShade(hex,k){ const n=parseInt(hex.slice(1),16);
 return '#'+[n>>16,n>>8&255,n&255].map(c=>clamp(Math.round(c*k),0,255).toString(16).padStart(2,'0')).join(''); }
/** Ground-light RGB cast onto snow by a villager kind/variant ('' if unlit). */
function villageWalkerLight(kind,v){
 if(kind==='traveller')return v%2===0?'255,188,92':'';
 if(kind==='wife'||kind==='monk')return v%2?'255,190,96':'';
 return kind==='watch'?'255,184,88':''; }
/** Ground-light RGB cast onto snow by a hero class. */
function villageHeroLight(cls){ return VHERO_LIGHT[cls]||''; }
/** Articulated booted legs under the coat hem; back leg slightly darker and half a stride out of phase. */
function vfLegs(pants='#232026',boot='#1d1612'){
 const leg=(x,cls,dk)=>`<g class="vlg ${cls}" data-o="${(x+.6).toFixed(1)} 39.2">`
  +`<path d="M${x-1.6} 39.2L${x-1.2} 45.6L${x+1.5} 45.6L${x+1.7} 39.2Z" fill="${vfShade(pants,dk)}" ${vfInk(1)}/>`
  +`<path d="M${x-1.7} 45.2L${x-1.9} 51.6L${x+3.1} 51.6C${x+3.3} 50 ${x+2.2} 49.3 ${x+1.3} 48.8L${x+1.5} 45.2Z"`
  +` fill="${vfShade(boot,dk)}" ${vfInk(1)}/>`
  +`<path d="M${x-1.7} 45.5h3.3" stroke="${vfShade(boot,1.35)}" stroke-width=".9"/></g>`;
 return leg(15.2,'vlg-b',.82)+leg(20.6,'vlg-f',1); }
/** Counter-swinging far arm behind the torso for natural 3D gait. */
function vfBackArm(c,skin){
 return '<g class="varm-b" data-o="22.9 20.9">'
  +`<path d="M21 19.6C23 23.2 24.2 26.8 24.8 30.4" fill="none" stroke="${VF_INK}" stroke-width="4.2"`
  +` stroke-linecap="round"/><path d="M21 19.6C23 23.2 24.2 26.8 24.8 30.4" fill="none" stroke="${vfShade(c,.66)}"`
  +` stroke-width="2.5" stroke-linecap="round"/><circle cx="25" cy="31.2" r="1.45" fill="${vfShade(skin,.85)}" ${vfInk(.85)}/></g>`; }
/** Near arm: swings while walking, or reaches to hold=[hx,hy] to carry a lantern, basket, weapon or staff. */
function vfArm(c,skin,hold,cuff){ const [hx,hy]=hold||[17.4,32.6];
 const mx=hold?(16.2+hx)*.5-1.1:15.4,my=hold?(20+hy)*.5+1.4:26.4;
 const d=`M16.4 19.8Q${mx.toFixed(1)} ${my.toFixed(1)} ${(hx-.3).toFixed(1)} ${(hy-.5).toFixed(1)}`;
 return `<g${hold?'':' class="varm" data-o="17.1 21.2"'}>`
  +`<path d="${d}" fill="none" stroke="${VF_INK}" stroke-width="4.8" stroke-linecap="round"/>`
  +`<path d="${d}" fill="none" stroke="${vfShade(c,.88)}" stroke-width="3.1" stroke-linecap="round"/>`
  +(cuff?`<circle cx="${(hx-.2).toFixed(1)}" cy="${(hy-.4).toFixed(1)}" r="2.2" fill="${cuff}" ${vfInk(.8)}/>`:'')
  +`<circle cx="${hx}" cy="${hy}" r="1.65" fill="${skin}" ${vfInk(.9)}/></g>`; }
/** Tailored winter coat or robe: shaped shoulders, waist taper, optional belt, shoulder cape/fur collar, folds & snow dust. */
function vfCoat(c,o={}){
 const h=o.long?49.4:44.4,w=o.wide||0,dk=vfShade(c,.72),lt=vfShade(c,1.22);
 const body=`M14.2 16.4C11.2 18.2 10.2 23.4 9.8 28.4C9.1 34.4 ${8-w} ${h-4} ${7.4-w} ${h}`
  +`L11.2 ${h-.9}L14.2 ${h+.6}L17.4 ${h-1.4}L19.6 ${h+.7}L22.8 ${h-.8}L${26.8+w} ${h-.3}`
  +`C${26+w} ${h-6} 24.8 33.4 23.8 27.6C23.1 22.8 22.2 18.2 19.8 16.4Z`;
 const cape=o.cape?`<path d="M12.2 16.2C9.8 18.6 8.8 22.4 8.6 25.8L14.8 27.2L20.4 25.8L24.4 24.4C23.8 20.6 22.2 17.4 19.8 16.2Z"`
  +` fill="${o.cape===1?vfShade(c,.84):o.cape}" ${vfInk(1)}/>`:'';
 const fur=o.fur?`<path d="M11.8 16.8Q17.2 20.6 22.8 17.2C23.4 19.2 22.2 21 17.4 21.2C12.8 21.2 11.2 19.2 11.8 16.8Z"`
  +` fill="${o.fur}" ${vfInk(.95)}/>`:'';
 const trim=o.furTrim?`<path d="M${7.8-w} ${h-.4}Q17 ${h+1.4} ${26.6+w} ${h-.2}" fill="none" stroke="${o.furTrim}" stroke-width="2.4"`
  +` stroke-linecap="round"/><path d="M18.6 20.4L19.8 ${h}" stroke="${o.furTrim}" stroke-width="2"/>`:'';
 const belt=o.belt===false?'':`<path d="M10.4 29.2Q17.2 30.8 23.6 29" fill="none" stroke="${o.belt||'#261b13'}" stroke-width="2.2"/>`
  +'<rect x="18.2" y="28.1" width="2.4" height="2.4" rx=".4" fill="#b99752" stroke="#121824" stroke-width=".6"/>';
 return `<path d="${body}" fill="${c}" ${vfInk(1.1)}/><path d="${body}" fill="url(#vshade)"/><path d="${body}" fill="url(#vwarm)"/>`
  +`<path d="M14.2 16.4C11.2 18.2 10.2 23.4 9.8 28.4L9 43L13.8 43.4C13.6 34 14 24 15.6 16.6Z" fill="${dk}" opacity=".55"/>`
  +`<path d="M15 25.6Q14.2 35 14.4 ${h-1.2}M19.8 24.8Q20.8 35 21.4 ${h-1}" fill="none" stroke="rgba(6,10,18,.38)" stroke-width="1"/>`
  +`<path d="M20.4 18.2C22.4 21.2 23.4 26 24.4 33" fill="none" stroke="${lt}" stroke-width="1.1" opacity=".45" stroke-linecap="round"/>`
  +belt+trim+cape+fur
  +'<path d="M12.4 17.2q3.8-1.5 7.8-.6" fill="none" stroke="#eef5fd" stroke-width="1.15" stroke-linecap="round" opacity=".82"/>'; }
/** Hooded head in profile with nose, chin, eye, inner shadow and snow crown. */
function vfHood(c,skin,fur){
 return `<path d="M17.2 4.6C12.6 4.6 10.2 7.8 10.4 12C10.6 15.2 12.6 17.2 15.6 17.8L21.8 17C23.8 15.6 24.4 13 24 10.2`
  +`C23.4 6.8 20.8 4.6 17.2 4.6Z" fill="${c}" ${vfInk(1.08)}/><path d="M17.2 4.6C12.6 4.6 10.2 7.8 10.4 12`
  +'C10.6 15.2 12.6 17.2 15.6 17.8L21.8 17Z" fill="url(#vshade)"/>'
  +'<path d="M19.2 8.2C21.8 8.4 23.6 10.3 23.8 12.8C23.9 14.6 22.9 16 21.2 16.5L18.5 16C17.6 13.8 17.8 10.6 19.2 8.2Z" fill="#0b1019"/>'
  +`<path d="M19.8 9.6C21.4 9.9 22.4 11 22.7 12.1L23.6 12.8L22.6 13.5C22.6 14.9 21.7 15.7 20.3 15.7C19.4 14.2 19.3 11.6 19.8 9.6Z"`
  +` fill="${skin}"/><circle cx="21.4" cy="11.6" r=".65" fill="#080c14"/>`
  +(fur?`<path d="M18.6 7.8C21.4 7.8 23.8 9.8 24 12.8C24 14.8 23 16.3 21.4 16.8" fill="none" stroke="${fur}" stroke-width="1.9"`
   +' stroke-linecap="round"/>':'')
  +'<path d="M12.2 7.4C13.8 5.3 16.4 4.6 19.2 5C16.6 5.7 14.2 6.6 12.2 7.4Z" fill="#eef5fd" opacity=".88"/>'; }
/** Bare/hatted profile head: crisp brow, nose bridge, eye, hair cap, optional beard. */
function vfHead(skin,hair,beard){
 return `<path d="M17.4 5.8C14 5.8 11.8 8.2 11.8 11.4C11.8 14.4 13.5 16.5 16.3 17L20.4 16.9C22 16.5 22.7 15.5 22.8 14.3`
  +`L24 13.4L22.8 12.4C23 8.4 20.8 5.8 17.4 5.8Z" fill="${skin}" ${vfInk(1.05)}/>`
  +`<path d="M17.4 5.8C13.8 5.8 11.6 8.2 11.6 11.5C11.6 13.4 12.2 14.9 13.4 16C13.8 12.8 15.2 10.4 18.4 9.6`
  +`C20.2 9.2 21.8 9.6 22.8 10.6C22.2 7.4 20.2 5.8 17.4 5.8Z" fill="${hair}" ${vfInk(.85)}/>`
  +'<circle cx="20.7" cy="11.7" r=".72" fill="#070b12"/>'
  +(beard?`<path d="M22.4 14.4C22.8 17.2 21.4 19.8 18.8 20.6C17 19.2 16.4 17 17.2 15.4Z" fill="${beard}" ${vfInk(.85)}/>`:''); }
/** Four-pane glowing lantern hanging from hand (x,y), optional tint col (default warm amber). */
function vfLamp(x,y,col='#ffb84d',halo='rgba(255,192,102,.3)'){
 return `<circle cx="${x}" cy="${y+6.2}" r="8.4" fill="${halo}"/>`
  +`<path d="M${x} ${y}v2.4" stroke="${VF_INK}" stroke-width="1.1"/>`
  +`<path d="M${x-2.8} ${y+2.6}L${x} ${y+1.1}L${x+2.8} ${y+2.6}Z" fill="#232c3a" ${vfInk(.9)}/>`
  +`<path d="M${x-2.5} ${y+2.6}h5l-.6 6.2h-3.8Z" fill="${col}" ${vfInk(.95)}/>`
  +`<circle cx="${x}" cy="${y+5.6}" r="1.3" fill="#fff8dc"/>`
  +`<path d="M${x} ${y+2.6}v6.2M${x-2.3} ${y+9}h4.6" stroke="${VF_INK}" stroke-width="1"/>`; }
function vfFig(p){
 return '<ellipse cx="18.6" cy="52.4" rx="10.2" ry="2.1" fill="rgba(12,22,36,.44)"/>'
  +(p.back||'')+(p.backArm||'')+(p.legs??vfLegs())+(p.cloak||'')+(p.mid||'')+(p.head||'')+(p.arm||'')+(p.front||'')
  +(p.breath===false?'':vfBreath(p.bx,p.by)); }
/** Shared SVG gradients for moonlit top-left highlights, warm lantern snow-bounce, and burnished steel. */
function villageFigureDefs(){
 return `<svg class="vfdefs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${VF_DEFS}</defs></svg>`; }
const VF_DEFS='<clipPath id="vkneel"><path d="M-12-12h64V53h-64Z"/></clipPath>'
 +'<linearGradient id="vshade" x1="0" y1="0" x2=".88" y2="1"><stop offset="0" stop-color="#dcebff" stop-opacity=".32"/>'
  +'<stop offset=".44" stop-color="#dcebff" stop-opacity="0"/><stop offset="1" stop-color="#030710" stop-opacity=".5"/></linearGradient>'
  +'<linearGradient id="vwarm" x1=".5" y1="1" x2=".5" y2=".35"><stop offset="0" stop-color="#ffbe68" stop-opacity=".2"/>'
  +'<stop offset="1" stop-color="#ffbe68" stop-opacity="0"/></linearGradient>'
  +'<linearGradient id="vsteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d6e4"/>'
  +'<stop offset=".48" stop-color="#6c798a"/><stop offset="1" stop-color="#222b38"/></linearGradient>';
/** One villager as SVG markup: kind (VF_KIND), cloak colour, variant number (also picks the skin tone). */
function villageWalkerSVG(kind,c,v){ const f=VF_KIND[kind]||VF_KIND.traveller;
 return vfAlive(`<svg viewBox="0 0 38 56" aria-hidden="true">${f(c,v,VF_SKIN[v%VF_SKIN.length])}</svg>`); }
/** One of your heroes: the class figure matched to their portrait, plus a subtle warm ring at the feet. */
function villageHeroSVG(cls){ const f=VHERO_ART[cls]||VHERO_ART.knight;
 return vfAlive('<svg viewBox="0 0 38 56" aria-hidden="true"><ellipse cx="18.6" cy="52.4" rx="11.8" ry="2.8" fill="rgba(255,208,122,.4)"/>'
  +`${f(VHERO_SKIN[cls]||VF_SKIN[0])}</svg>`); }
