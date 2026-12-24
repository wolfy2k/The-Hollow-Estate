// Drawings for the construction sequence (js/village-construct.js): the scaffolding in the houses' 3/4 view, and a builder with a hammer.
/** Scaffolding round a 2x2 house seen from the front corner: poles at the four corners, rails, braces, a ladder, a tarp, material piles.
    Drawn in a 200x130 box that is stretched over the house picture, so the ground diamond follows the picture's own footprint. */
function vcScaffoldSVG(){
 const L=[14,86],F=[100,118],R=[186,86],B=[100,54],up=(p,h)=>[p[0],p[1]-h],pt=p=>p[0]+' '+p[1];
 const line=(a,b)=>`M${pt(a)}L${pt(b)}`,rail=h=>line(up(L,h),up(F,h))+line(up(F,h),up(R,h));
 const back=line(up(L,40),up(B,40))+line(up(B,40),up(R,40))+line(up(B,0),up(B,40));
 const poles=[L,F,R].map(p=>line(p,up(p,48))).join('');
 const braces=line(L,up(F,22))+line(up(L,22),F)+line(F,up(R,22))+line(up(F,22),R);
 const ladder=`<path class="lad" d="${line([72,112],[62,66])+line([80,115],[70,69])}"/><path class="rung" d="`
  +[0,1,2,3,4].map(i=>{ const t=.12+i*.2; return line([72-10*t,112-46*t],[80-10*t,115-46*t]); }).join('')+'"/>';
 const at=(t,h)=>[F[0]+(R[0]-F[0])*t,F[1]+(R[1]-F[1])*t-h];
 const tarp=`<path class="tarp" d="M${pt(at(.42,40))}L${pt(at(.86,40))}L${pt(at(.86,20))}Q${pt(at(.64,13))} ${pt(at(.42,21))}Z"/>`;
 const piles='<path class="mat" d="M2 112h24M4 107h20M6 102h16"/><ellipse class="rock" cx="176" cy="116" rx="9" ry="4"/>'
  +'<ellipse class="rock" cx="188" cy="112" rx="6" ry="3.2"/>';
 return `<svg class="vscaf" viewBox="0 0 200 130" preserveAspectRatio="none"><path class="bk" d="${back}"/>${piles}`
  +`<path class="pole" d="${poles}"/><path class="pl" d="${rail(22)+rail(42)}"/><path class="br" d="${braces}"/>${ladder}${tarp}</svg>`; }
/** A builder swinging a hammer, in the village's figure style (38x56 box facing right); `v` picks coat and skin. */
function vcBuilderSVG(v){ const c=['#7a5a3c','#566a7c','#8a4b3a'][v%3],skin=VF_SKIN[v%VF_SKIN.length];
 const arm=vfArm(c,skin,[26.4,23.6])+'<path d="M26.4 23.6L31.6 14.4" stroke="#4b3520" stroke-width="1.7" stroke-linecap="round"/>'
  +`<rect x="28.6" y="11.2" width="6.6" height="3.4" rx=".8" transform="rotate(28 31.6 14.4)" fill="#7e8794" ${vfInk(.9)}/>`;
 const box='viewBox="0 0 38 56" aria-hidden="true"'; // the arm is a layer of its own: it hammers without a repaint
 return `<svg ${box}>`+vfFig({legs:vfLegs('#3a3228','#1e1611'),cloak:vfCoat(c,{belt:'#3a2a1c'}),
  head:vfHead(skin,'#5a3c28',v%2?'#6b5038':''),breath:false})+`</svg><svg class="vc-arm" ${box}>${arm}</svg>`; }
