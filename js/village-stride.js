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
/** The figure in every pose of its stride side by side, as an SVG file ('' when it has no limbs to swing): legs and arms
 *  turned about their joints, the parts between them written once and reused. */
function villageStrideSVG(svg,w=VF_CELL[0],h=VF_CELL[1]){
 const body=svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'));
 const limb=/<g class="([\w -]+)" data-o="([\d.]+) ([\d.]+)">(.*?)<\/g>/g;
 const parts=[]; let at=0,m; while((m=limb.exec(body))){ parts.push([body.slice(at,m.index)],[m[4],m[1],m[2],m[3]]); at=limb.lastIndex; }
 parts.push([body.slice(at)]); const [cw,ch]=VF_CELL,n=VF_POSES;
 const turn=(cls,k)=>{ const c=Math.cos(k/n*6.283)*(/-b$/.test(cls)?-1:1); return (/varm/.test(cls)?-.5-15.5*c:18*c).toFixed(1); };
 const pose=k=>`<svg x="${k*cw}" width="${cw}" height="${ch}" viewBox="-9 -6 ${cw} ${ch}"><g filter="url(#sh)">`+parts.map(([,cls,x,y],i)=>
  `<use href="#p${i}"${cls?` transform="rotate(${turn(cls,k)} ${x} ${y})"`:''}/>`).join('')+'</g></svg>';
 const shade=VF_DEFS+'<filter id="sh" x="-.3" y="-.2" width="1.6" height="1.5">'
  +'<feDropShadow dx="0" dy="2.8" stdDeviation="1.9" flood-color="#02050c" flood-opacity=".68"/></filter>';
 const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*n}" height="${h}" viewBox="0 0 ${cw*n} ${ch}"><defs>${shade}`
  +`${parts.map(([d],i)=>`<g id="p${i}">${d}</g>`).join('')}</defs>${Array.from({length:n},(_,k)=>pose(k)).join('')}</svg>`;
 return parts.length<2?'':'data:image/svg+xml,'+encodeURIComponent(sheet); }
/** The strips by size and figure: id, url: the painted picture ('' while it is coming, null: no limbs). Shown as the drawing it is,
 *  a strip had the graphics chip draw 700 shapes and 16 soft shadows for everybody who set out (a phone froze for 100 to 200 ms). */
const _vfWalks=/** @type {Map<string,{id:number,url:string|null}>} */(new Map());
let _vfWalkN=0,_vfLine=Promise.resolve();
/** The strip of a figure for a map with cells of `cs` px. Asking for it is what paints it, one by one, in the pauses of the page. */
function villageStride(svg,cs){ const px=cs*.44/38*Math.min(3,devicePixelRatio||1);
 const k=clamp(Math.ceil(px*ZOOM.most*2)/2,2.5,3.5),key=k+'|'+svg;
 let W=_vfWalks.get(key); if(W)return W; const [cw,ch]=VF_CELL,w=Math.round(cw*k),h=Math.round(ch*k),file=villageStrideSVG(svg,w,h);
 W={id:++_vfWalkN,url:file?'':null}; _vfWalks.set(key,W);
 if(_vfWalks.size>60){ const [old,O]=_vfWalks.entries().next().value; if(O.url)URL.revokeObjectURL(O.url); _vfWalks.delete(old); }
 const it=W; if(file)_vfLine=_vfLine.then(()=>villageStridePaint(it,file,w,h)); return W; }
/** Paint it pose by pose and hand it to those who wait for it on the map. If that fails they get the drawing. */
async function villageStridePaint(W,file,w,h){ const n=VF_POSES; let url=file;
 const wait=ms=>new Promise(r=>{ setTimeout(r,ms); }),idle=window.requestIdleCallback; // check-ok: cosmetic
 const pause=async()=>{ while(UI.screen==='expedition'&&EXP&&!EXP.over)await wait(400); // the road has better things to do
  await (idle?new Promise(r=>idle(r,{timeout:60})):wait(8)); };
 try{ const im=new Image(),c=document.createElement('canvas'); im.src=file; await im.decode(); c.width=w*n; c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true}); // painted by the processor: the graphics chip is what this spares
  for(let i=0;i<n;i++){ await pause(); g.drawImage(im,i*w,0,w,h,i*w,0,w,h); g.getImageData(0,0,1,1); } // now, not all at the end
  const b=await new Promise(r=>c.toBlob(r)); if(b)url=URL.createObjectURL(/** @type {Blob} */(b)); }
 catch(e){ console.warn('Hollow Estate:',e); }
 W.url=url; $$(`#vworld [data-walk="${W.id}"]`).forEach(e=>{ e.style.backgroundImage=`url("${url}")`; }); }
/** A figure's art (villageWalkerSVG, villageHeroSVG ...) as it walks: its strip of poses, its breath over it. */
function villageStrideHTML(art,cs){ if(!art.startsWith('<svg'))return art; // it brings its own strip (.vwolf)
 const k=art.indexOf('</svg>')+6,W=villageStride(art.slice(0,k),cs); if(W.url===null)return art;
 return `<i class="vwk-step"><i data-walk="${W.id}"${W.url?` style='background-image:url("${W.url}")'`:''}></i></i>${art.slice(k)}`; }
/** Have the strips of these heroes painted before they walk in from the road. */
function villageStrideAhead(heroes,cs){ heroes.forEach(h=>villageStrideHTML(villageHeroSVG(h.cls),cs)); }
