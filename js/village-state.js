/* The Hollow Estate — Ještěd · js/village-state.js
   Map village (alternative to the classic hub, Settings → Village): which house stands where on the 8x8 grid,
   plans, build/demolish rules, subtitles on the houses. Pure state, no DOM.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const VGRID=8, VMARGIN=1;
/** Buildings of the map village. `tab` = the classic hub page the house opens; `up` = its UPGRADES id. */
const VBUILD=[
 {id:'coach',img:'v-coach',n:'Stagecoach',tab:'coach',up:'coach'},
 {id:'tavern',img:'v-tavern',n:'Tavern',tab:'relief',up:'tavern'},
 {id:'abbey',img:'v-abbey',n:'Abbey',tab:'relief',up:'abbey'},
 {id:'sanitarium',img:'v-sanitarium',n:'Sanitarium',tab:'relief'},
 {id:'smith',img:'v-smith',n:'Blacksmith',tab:'upgrades',up:'smith'},
 {id:'guild',img:'v-guild',n:'Guild Hall',tab:'upgrades',up:'guild'},
 {id:'shop',img:'v-shop',n:'Supplies',tab:'shop'},
 {id:'graveyard',img:'v-graveyard',n:'Graveyard',tab:'graveyard'}];
/** Art of a location on the map (cut-out, high angle); falls back to the location's own picture. */
const VLOC_ART={manor:'v-manor'};
/** Starting layout [x,y] of the top-left cell of each 2x2 house. */
const VDEFAULT={abbey:[0,0],sanitarium:[3,0],tavern:[6,0],guild:[1,3],smith:[4,3],coach:[0,6],shop:[3,6],graveyard:[6,6]};
/** Is the map village the chosen one (Settings)? */
function villageOn(){ return settings().village!=='classic'; }
function vBuildOf(id){ return VBUILD.find(b=>b.id===id)||null; }
/** Free to place at (x,y) (2x2, inside the grid, not touching another house; `skip` = the house being moved)? */
function vFits(houses,x,y,skip){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>VGRID-2||y>VGRID-2)return false;
 return Object.keys(houses).every(id=>id===skip||Math.abs(houses[id][0]-x)>=2||Math.abs(houses[id][1]-y)>=2); }
/** G.village, repaired (old saves, hand-edited data): valid ids, whole cells, no overlaps. A fresh save gets the default layout. */
function villageData(){
 const raw=G.village&&G.village.houses?G.village.houses:VDEFAULT, houses=/** @type {Record<string,number[]>} */({});
 for(const b of VBUILD){ const p=raw[b.id]; if(!p)continue; const x=Math.floor(+p[0]),y=Math.floor(+p[1]);
  if(vFits(houses,x,y))houses[b.id]=[x,y]; }
 G.village={houses}; return G.village; }
function villageHouses(){ return villageData().houses; }
/** Plans: every building that is not standing. TEMP (owner): all plans unlocked for testing, until plan drops on the road exist. */
function villagePlans(){ const h=villageHouses(); return VBUILD.filter(b=>!h[b.id]); }
function villagePlace(id,x,y){ const h=villageHouses(); if(!vBuildOf(id)||!vFits(h,x,y,id))return false;
 h[id]=[x,y]; save(); return true; }
function villageDemolish(id){ const h=villageHouses(); if(!h[id])return false; delete h[id]; save(); return true; }
/** First free spot for a new house, nearest the middle (so "add" always has somewhere to start). */
function vFirstSpot(){ const h=villageHouses(); let best=null,bd=1e9;
 for(let y=0;y<=VGRID-2;y++)for(let x=0;x<=VGRID-2;x++)if(vFits(h,x,y)){ const d=Math.hypot(x-3,y-3); if(d<bd){bd=d;best=[x,y];} }
 return best; }
/** How lively the village is: houses standing plus every upgrade level. Drives the decoration. */
function villageRichness(){ return Object.keys(villageHouses()).length+Object.values(G.upgrades).reduce((a,b)=>a+b,0); }
/** Layout signature: the decoration seed (same layout and richness = same decoration). */
function villageSig(){ const h=villageHouses();
 return Object.keys(h).sort().map(id=>id+'@'+h[id][0]+','+h[id][1]).join(';')+'#'+villageRichness(); }
/** Small text on a house ("3 ARRIVALS"): what needs attention there, or ''. */
function villageSub(id){
 const stressed=G.roster.filter(h=>!h.resting&&(h.stress>=70||h.affliction)).length;
 const ready=UPGRADES.filter(u=>G.upgrades[u.id]<3&&canAfford(u.cost(G.upgrades[u.id]))).length;
 const s={coach:G.coach.length?G.coach.length+' arrivals':'',tavern:stressed?stressed+' strained':'',
  sanitarium:G.roster.some(h=>h.affliction)?'affliction!':'',guild:ready?ready+' ready':'',
  shop:'pack',graveyard:G.graveyard.length?G.graveyard.length+' fallen':''};
 return s[id]||''; }
