/* The Hollow Estate · js/village-stride.js
   How the map village's little people move without costing a repaint: the breath of a figure (js/village-figures.js) is a layer over
   it, and its walk a strip of poses painted once from the same parts and stepped through by the compositor (.vwk-step).
   Purely cosmetic. Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A figure's breath taken out of its SVG (box w x h) into layers of their own over it, so a puff costs no painting. */
function vfAlive(svg,w=38,h=56){ let puffs='';
 return svg.replace(/<circle class="vbreath" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"\/>/g,(_,x,y,r,f)=>{
  puffs+=`<i class="vbreath" style="left:${((x-r)/w*100).toFixed(1)}%;top:${((y-r)/h*100).toFixed(1)}%;width:${(r*200/w).toFixed(1)}%;`
   +`background:${f}"></i>`; return ''; })+puffs; }
const VF_POSES=16,VF_CELL=[56,68]; // poses in one full stride; a pose's box, 9 and 6 wider than the figure's at each side
const _vfWalks=/** @type {Map<string,string>} */(new Map());
/** The figure in every pose of its stride side by side, as a CSS picture ('' when it has no limbs to swing): legs and arms
 *  turned about their joints, the parts between them painted once and reused. */
function villageStride(svg){ let url=_vfWalks.get(svg); if(url!=null)return url;
 const body=svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'));
 const limb=/<g class="([\w -]+)" data-o="([\d.]+) ([\d.]+)">(.*?)<\/g>/g;
 const parts=[]; let at=0,m; while((m=limb.exec(body))){ parts.push([body.slice(at,m.index)],[m[4],m[1],m[2],m[3]]); at=limb.lastIndex; }
 parts.push([body.slice(at)]); const [cw,ch]=VF_CELL,n=VF_POSES;
 const turn=(cls,k)=>{ const c=Math.cos(k/n*6.283)*(/-b$/.test(cls)?-1:1); return (/varm/.test(cls)?-.5-15.5*c:18*c).toFixed(1); };
 const pose=k=>`<svg x="${k*cw}" width="${cw}" height="${ch}" viewBox="-9 -6 ${cw} ${ch}"><g filter="url(#sh)">`+parts.map(([,cls,x,y],i)=>
  `<use href="#p${i}"${cls?` transform="rotate(${turn(cls,k)} ${x} ${y})"`:''}/>`).join('')+'</g></svg>';
 const shade=VF_DEFS+'<filter id="sh" x="-.3" y="-.2" width="1.6" height="1.5">'
  +'<feDropShadow dx="0" dy="2.8" stdDeviation="1.9" flood-color="#02050c" flood-opacity=".68"/></filter>';
 const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="${cw*n}" height="${ch}"><defs>${shade}`
  +`${parts.map(([d],i)=>`<g id="p${i}">${d}</g>`).join('')}</defs>${Array.from({length:n},(_,k)=>pose(k)).join('')}</svg>`;
 url=parts.length<2?'':`url("data:image/svg+xml,${encodeURIComponent(sheet)}")`;
 if(_vfWalks.size>60)_vfWalks.clear(); _vfWalks.set(svg,url); return url; }
/** A figure's art (villageWalkerSVG, villageHeroSVG ...) as it walks: its strip of poses, its breath over it. */
function villageStrideHTML(art){ if(!art.startsWith('<svg'))return art; // it brings its own strip (.vwolf)
 const k=art.indexOf('</svg>')+6,url=villageStride(art.slice(0,k)); if(!url)return art;
 return `<i class="vwk-step"><i style='background-image:${url}'></i></i>${art.slice(k)}`; }
