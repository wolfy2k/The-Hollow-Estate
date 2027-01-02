/* The Hollow Estate · js/scene-ink.js
   The camp and the finds in ink: pictures painted in the heroes' own hand (assets/ink-<group>.webp, made by
   dev/make_ink_props.py, docs/ART-PROMPTS.md). Each lies exactly over the object the code used to draw, so flames, swings and labels
   keep their places. What the code draws itself stays as it was: it shows until the picture is there, and with ?ink=0 (to compare).
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
const INK_ON=DEV_PARAMS.get('ink')!=='0',INK_LIT=.35; // INK_LIT: how much of the party's light a painted object still takes
/** The groups in use, each on its canvas: held here, for picOf keeps only the last few pictures and a fight asks for many. */
const INK_PICS=/** @type {Record<string,HTMLCanvasElement|null>} */({}),INK_CAME=/** @type {Record<string,()=>void>} */({});
onCanvasesLost(()=>{ for(const g in INK_PICS)INK_PICS[g]=null; });
/** Forget the sprites of a group (they are painted again when they are next asked for). */
function inkDrop(group){ for(const k of [...CAMP_BAKE.keys()]){ const p=INK_PROPS[inkKey(k)]; if(p&&p[0]===group)CAMP_BAKE.delete(k); } }
/** The picture of a group, null while it is coming; once it is here, what was painted without it is painted again. */
function inkPic(group){ return INK_PICS[group]||(INK_PICS[group]=picOf(`assets/ink-${group}.webp`,
 INK_CAME[group]||(INK_CAME[group]=()=>{ inkDrop(group); stillsAgain(); }))); }
/** Which picture a sprite takes: the chest cut in two is the chest, five keys share two. */
function inkKey(key){ return /^chest-/.test(key)?'chest':/^room-key[0-4]$/.test(key)?'room-key'+(Number(key[8])%3===1?1:0):key; }
/** Is this object painted, and its picture here? */
function inkHas(key){ const p=INK_ON&&INK_PROPS[key]; return !!p&&!!inkPic(p[0]); }
/** Draw object `key`, its sprite's corner at (ox,oy), k times its size; false: there is no picture (yet). */
function inkPut(g,key,ox=0,oy=0,k=1){ if(!inkHas(key))return false; const [gr,sx,sy,sw,sh,x,y,w,h,shade]=INK_PROPS[key]; g.save();
 if(shade){ g.fillStyle='rgba(2,3,6,.55)'; g.beginPath();
  g.ellipse(ox+(x+w/2+3)*k,oy+(y+h-1)*k,w*.52*k,Math.min(9,2+w*.04)*k,0,0,6.283); g.fill(); }
 g.imageSmoothingQuality='high'; g.drawImage(inkPic(gr),sx,sy,sw,sh,ox+x*k,oy+y*k,w*k,h*k); g.restore(); return true; }
/** What paints sprite `key` from its picture; null: the code draws it (and may lay a picture into it itself: the halves of the chest). */
function inkDraw(key){ const k=inkKey(key); return !inkHas(k)||/^chest-/.test(key)?null:g=>{ inkPut(g,k); }; }
/** First of all that is made ready for a place: the pictures of its objects. Those of other places are let go with all that was painted
 *  from them (up to 30 MB a place). */
function inkAhead(){
 const own=['chest',...isExterior()?['camp','road','sign','fire']
  :mineOn()?['mine','kit','pit','fall','fire']:summitOn()?['summit','trail','fire']:['room','kit','hall','fall','fire']];
 if(prisonOn())own.push('prison'); own.push(blockKind()); // a blocked way may lie anywhere
 for(const g in INK_PICS)if(!own.includes(g)&&INK_PICS[g]){ INK_PICS[g]=null; PICS.delete(`assets/ink-${g}.webp`); inkDrop(g); }
 if(INK_ON)for(const g of own)picAhead('ink:'+g,()=>inkPic(g)); }
