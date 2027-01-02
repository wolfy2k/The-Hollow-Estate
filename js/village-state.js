/* The Hollow Estate · js/village-state.js
   Map village (the village screen): which house stands where on the build grid,
   plans, build/demolish rules, subtitles on the houses. Pure state, no DOM.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Build grid in cells (houses are 2x2; keep it EVEN). Everything else (gate, road, clearings) derives from it. */
const VGRID=10, VMARGIN=1;
const VSIDE=VGRID+2*VMARGIN, VMID=VSIDE/2, VE=VMARGIN+VGRID; // world side, road centre line, east/south edge of the grid
/** Buildings of the map village. `tab` = which page the house opens (`villagePage`); `up` = its UPGRADES id;
    `cost` = gold to raise it the first time (DESIGN-ECONOMY.md); `d` = what it gives, shown in the Build tray. */
const VBUILD=[
 {id:'coach',img:'v-coach',n:Tx('Stagecoach'),tab:'coach',up:'coach',cost:0,d:Tx('New recruits every week'),
  about:Tx('Recruits arrive here by coach, new ones each week.')},
 {id:'shop',img:'v-shop',n:Tx('Supplies'),tab:'shop',cost:0,d:Tx('Food, oil and gear for the road'),
  about:Tx('Bought here, packed at the Road Gate. What the party brings home goes back on the shelves; a party that falls loses its '
   +'pack.')},
 {id:'graveyard',img:'v-graveyard',n:Tx('Graveyard'),tab:'graveyard',cost:150,d:Tx('New recruits arrive calm, with no bad quirks'),
  about:Tx('Where fallen heroes are remembered. Recruits who arrive while it stands come calm, with no stress and no bad quirks.')},
 {id:'board',img:'v-board',n:Tx('Notice Board'),tab:'board',cost:150,sz:[1,1],d:Tx('Advice and quests')},
 {id:'archive',img:'v-archive',n:Tx('Archive'),tab:'archive',cost:150,d:Tx('Read about your weeks and the foes you have met')},
 {id:'tavern',img:'v-tavern',n:Tx('Tavern'),tab:'tavern',up:'tavern',cost:300,d:Tx('−25 stress, and the hero can still march'),
  about:Tx('Cheap, quick relief: a hero sheds some stress and stays ready to march.')},
 {id:'smith',img:'v-smith',n:Tx('Blacksmith'),tab:'smith',up:'smith',cost:500,d:Tx('Better weapons and armour'),
  about:Tx('Pay gold to improve a hero’s weapon and armour so they hit harder and survive longer.')},
 {id:'guild',img:'v-guild',n:Tx('Guild Hall'),tab:'guild',up:'guild',cost:600,d:Tx('Stronger skills'),
  about:Tx('Training raises a hero’s damage, healing, bleed and blight.')},
 {id:'abbey',img:'v-abbey',n:Tx('Abbey'),tab:'abbey',up:'abbey',cost:750,d:Tx('−100 stress, but the hero rests a week'),
  about:Tx('Deep, costly relief for a hero close to breaking.')},
 {id:'sanitarium',img:'v-sanitarium',n:Tx('Sanitarium'),tab:'sanitarium',up:'sanitarium',cost:850,d:Tx('Cures afflictions and bad quirks'),
  about:Tx('Cures a hero’s affliction or removes one bad quirk. The hero rests until next week.')}];
/** Art of a location on the map (cut-out, high angle); falls back to the location's own picture. */
const VLOC_ART={estate:'v-estate',mine:'v-mine',summit:'v-summit',
 toll:'v-toll',bridewell:'v-bridewell',keep:'v-keep'};
/** Its size on the map in cells: a place, a prison (its picture has a twin, `-empty`), the peak, the estate (broad),
 *  the toll gaol (one small house painted close up: in the scale of the village houses). */
const VLOC_SIZE=[{bw:3.25,bh:3.65},{bw:2.8,bh:2.8},{bw:3.25,bh:4},{bw:4.1,bh:3.25},{bw:2.1,bh:2}];
const vLocSize=l=>VLOC_SIZE[l.id==='toll'?4:l.prison?1:l.id==='summit'?2:l.id==='estate'?3:0];
/** Its gate stands low in the picture, so its name plate hangs lower (`.vloc.gated`). */
const vLocGated=l=>!!l.prison||l.id==='estate';
/** Upgrade levels (1-3) that have their own picture, assets/v-<id>-<n>.webp; a missing level shows the highest delivered below it. */
const VLEVEL_ART={tavern:[1,2,3],smith:[1,2,3],coach:[1,2,3],guild:[1,2,3],abbey:[1,2,3],sanitarium:[1,2,3]};
/** Doorway horizontal position across each 2x2 house (0..1, matched to the painted door/gate in assets/v-*.webp). */
const VDOOR_X={archive:.38,'sanitarium-3':.36,abbey:.36,sanitarium:.41,tavern:.39,guild:.48,
 smith:.5,coach:.52,shop:.48,graveyard:.36,board:.48};
/** Central visual & layout tuning for the map village (edit here instead of hunting through canvas loops in village-deco.js). */
const VSTYLE={
 campStart:2.9, campGap:3.4,
 landSide:2.35, landClearR:1.05, landFree:2.7, campClearR:1.75, roadHalfClear:1.25,
 laneHW:.245, spurHW:.245, roadHW:.345,
 snowBase:'#9db0c4', roadBed:'#5d6b7d', roadInner:'#6b7686', cobbles:['#8797a9','#718296','#9aaaba','#657588'],
 lampGlow:['255,186,88',.31,1.42], gateGlow:['255,184,94',.27,2.5],
 forestStep:.56, forestDark:[-.52,.14], maxFences:4, torchGlow:.4, // forestDark: openness (vClearing) where the ground is black, and snow
 // per village stage (0 Hamlet, 1 Village = the look before stages, 2 Town): caps and kinds only; fences: 0 stone, 1 iron, 2 split-rail
 // (the lamps in between come one by one: villageGrowth; the lanes: village-streets.js; the wall: village-wall.js)
 stage:[{lamps:4,props:1,walkers:5,fences:[2]},{lamps:7,props:2,walkers:8,fences:[0,1,2]},{lamps:10,props:3,walkers:10,fences:[0,1]}],
 // worksite plots (docs/RULES.md 5): two 2x2 squares in the forest; u = a camp's road position + du, v = across the road
 // (+ south/right, - north/left); an unbuilt plot is plain forest; a built one gets a small
 // clearing, plotClearR, so the site stays among the trees
 plots:[{camp:1,du:-1.1,v:4.1},{camp:1,du:-1.1,v:-4.3}], plotW:2, plotH:2, plotClearR:1.15, plotNeckR:.45,
 compactBelow:560, compactMargin:.4, // phones (shorter side < compactBelow px): snow kept round the grid, in cells (desktop keeps VMARGIN)
 // open ground along the wall beside the Road Gate (village-wall.js), sideways / upright: middle and depth along the road, half length
 wallClear:[{u:VE+.6,deep:.45,half:3.1},{u:VE+1.2,deep:.75,half:3.2}],
 // terrain dusk: edge darkening (alpha, px) + darkening away from the village + past the furthest camp reached (over `wildCells`)
 dusk:{edge:.32, edgePx:148, far:.36, farCells:11, wild:.38, wildCells:2.6}
};
/** Starting layout [x,y] of each 2x2 house's top-left cell, centred on the grid (written for 8x8, shifted for any VGRID). */
const VDEFAULT=(()=>{ const o=(VGRID-8)>>1,b={abbey:[0,0],sanitarium:[3,0],tavern:[6,0],archive:[-1,3],guild:[1,3],smith:[4,3],board:[7,3],
  coach:[-1,6],shop:[3,6],graveyard:[6,6]};
 for(const k in b)b[k]=[b[k][0]+o,b[k][1]+o];
 return b; })();
/** Is the map village the chosen one (Settings)? */
function vBuildOf(id){ return VBUILD.find(b=>b.id===id)||null; }
function vSize(id){ const b=vBuildOf(id); return (b&&b.sz)||[2,2]; }
/** Free to place at (x,y) (inside the grid, not touching another house; `skip` = the house being moved or plan being placed)? */
function vFits(houses,x,y,skip){
 const [sw,sh]=skip?vSize(skip):[2,2];
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>VGRID-sw||y>VGRID-sh)return false;
 return Object.keys(houses).every(id=>{ if(id===skip)return true;
  const [ow,oh]=vSize(id); return houses[id][0]+ow<=x||x+sw<=houses[id][0]||houses[id][1]+oh<=y||y+sh<=houses[id][1]; }); }
/** G.village, repaired (old saves, hand-edited data): valid ids, whole cells, no overlaps. A save made on a smaller grid is
    re-centred on the current one; a save without a village gets the default layout. Charters (`owned`) are carried over;
    a save without them owns every house that stands. The builders' job (village-job.js) is carried over too. */
function villageData(){
 const gv=G.village,has=!!(gv&&gv.houses),raw=has?gv.houses:VDEFAULT,sh=has?(VGRID-(gv.grid||8))>>1:0;
 const houses=/** @type {Record<string,number[]>} */({});
 for(const b of VBUILD){ const p=raw[b.id]; if(!p)continue; const x=Math.floor(+p[0])+sh,y=Math.floor(+p[1])+sh;
  if(vFits(houses,x,y,b.id))houses[b.id]=[x,y]; }
 const own=gv&&Array.isArray(gv.owned)?gv.owned.filter(id=>vBuildOf(id)):[];
 for(const id in houses)if(!own.includes(id))own.push(id);
 const job=vJobClean(gv&&gv.job,houses,sh),done=gv&&gv.done&&(houses[gv.done.id]||worksData().sites[gv.done.id])?gv.done:null;
 G.village={houses,grid:VGRID,owned:own,...(job?{job}:{}),...(done?{done}:{})}; return G.village; }
/** What the stages count: charters ever paid (`own`) and upgrade levels of all houses together (`lv`, at most 3 of each house). */
const villageBuilt=()=>({own:villageData().owned.length,lv:Object.values(G.upgrades).reduce((a,n)=>a+Math.min(n,3),0)});
/** Village stage 0 Hamlet / 1 Village / 2 Town: the highest whose charters and (capped) upgrade levels are reached.
 *  It goes back only when Death takes a house. */
/** Dev fixtures only (?fixture=village&stage=N): show a stage whatever the campaign has built. */
let _vStageForce=null;
function villageStage(){ if(_vStageForce!==null)return _vStageForce;
 const {own,lv}=villageBuilt(); let s=0; TUNE.growth.stages.forEach((st,i)=>{ if(own>=st.charters&&lv>=st.levels)s=i; }); return s; }
/** How far the village has come without jumps, 0 to 2 (1 = just a Village, 2 = the Town): every house and level moves it on.
 *  The lamps, the lanes, the props and the people about follow it. In the Hamlet most of it comes from the buildings (from the third to
 *  the ninth, about one a week), because the upgrades come late (owner 2026-12-30: the start was dull). */
function villageGrowth(){ const s=villageStage(); if(_vStageForce!==null||s>1)return s;
 const {own,lv}=villageBuilt(),[,V,T]=TUNE.growth.stages;
 if(s)return s+Math.min(.99,(lv-V.levels)/(T.levels-V.levels));
 return .6*clamp((own-2)/7,0,1)+.4*Math.min(1,lv/V.levels)*.99; }
/** A cap of VSTYLE.stage (lamps, props, walkers) on its way to the next stage's. */
function villageCap(k){ const s=villageStage(),S=VSTYLE.stage,a=S[s][k];
 return Math.round(a+(S[Math.min(2,s+1)][k]-a)*(villageGrowth()%1)); }
/** How much of the next wall stands, 0 to 1, from the Road Gate outwards. The Hamlet leaves its ruin alone at first (owner 2026-12-30),
 *  then closes the gaps with stakes (villageStakes); the masons start with the second upgrade. In the Village they raise the wall. */
function villageWallWork(){ const s=villageStage(); if(_vStageForce!==null||s>1)return 0; if(s)return villageGrowth()-1;
 const {own,lv}=villageBuilt(),V=TUNE.growth.stages[1]; return own<V.charters?0:clamp((lv-1)/(V.levels-1),0,1); }
/** The Hamlet's own work on the ruin, a step with every building: 1 = the third, the fallen stones are gathered; then a gap is
 *  staked with each (VGAPS). */
function villageStakes(){ return _vStageForce!==null||villageStage()?0:clamp(villageBuilt().own-2,0,1+VGAPS.length); }
/** Has this building been paid for once (its charter survives demolition)? */
function villageOwned(id){ return villageData().owned.includes(id); }
/** Gold to raise a building now: free once owned, else its VBUILD cost. */
function villageCost(id){ const b=vBuildOf(id); return !b||villageOwned(id)?0:jobPrice(b.cost); }
/** Raise a building from its plan at (x,y). A free one (the first two, or a kept charter) stands at once; a paid one is paid now and
    handed to the builders: it stands next week. False if there is no room, too little gold, or the builders are busy. */
function villageRaise(id,x,y){ const cost=villageCost(id); if(villageSites()[id]||G.gold<cost||(cost&&villageBusyWhy()))return false;
 if(cost){ if(!vFits(villageSites(),x,y,id))return false; G.gold-=cost; villageJobStart({id,x,y}); save(); return true; }
 if(!villagePlace(id,x,y))return false;
 const v=villageData(); if(!v.owned.includes(id)){ v.owned.push(id); bookNote('house',{id}); }
 // raising the Stagecoach brings this week's arrivals at once (once a week: a rebuild does not reroll them)
 if(id==='coach'&&G.coachWeek!==G.week)refreshCoach();
 save(); return true; }
function villageHouses(){ return villageData().houses; }
/** Plans: every building that is not standing (each can be raised for gold, DESIGN-ECONOMY.md). */
function villagePlans(){ const h=villageHouses(); return VBUILD.filter(b=>!h[b.id]); }
/** Put a house (or move it, or its building site) to (x,y). False if it does not fit there. */
function villagePlace(id,x,y){ if(!vBuildOf(id)||!vFits(villageSites(),x,y,id))return false;
 const v=villageData(),j=v.job; if(j&&!j.up&&j.id===id){ j.x=x; j.y=y; } else v.houses[id]=[x,y];
 save(); return true; }
/** Pull a standing house down; the builders working on it are called off and what they cost comes back. */
function villageDemolish(id){ if(!villageHouses()[id])return false; if(villageJobAt(id))villageJobRefund();
 delete villageHouses()[id]; save(); return true; }
/** First free spot for a new house, nearest the middle (so "add" always has somewhere to start). */
function vFirstSpot(id){ const h=villageSites(),[sw,sh]=id?vSize(id):[2,2]; let best=null,bd=1e9;
 for(let y=0;y<=VGRID-sh;y++)for(let x=0;x<=VGRID-sw;x++)if(vFits(h,x,y,id)){
  const d=Math.hypot(x-(VGRID/2-sw/2),y-(VGRID/2-sh/2)); if(d<bd){bd=d;best=[x,y];} }
 return best; }
/** How lively the village is: houses standing plus every upgrade level. Drives the decoration. */
function villageRichness(){ return Object.keys(villageHouses()).length+Object.values(G.upgrades).reduce((a,b)=>a+b,0); }
/** Layout signature: the decoration seed (same layout and richness = same decoration). */
function villageSig(){ const h=villageSites();
 const {own,lv}=villageBuilt(),at=Object.keys(h).sort().map(id=>id+'@'+h[id][0]+','+h[id][1]).join(';');
 return `${at}#${villageRichness()}#g${villageStage()}.${own}.${lv}`; }
/** Small text on a map label: one count of what can be done in THAT house now (t '' = nothing); `warn` = urgent (red).
    The Road Gate uses id 'gate'. Affordable house upgrades are a separate ◆ mark (villageUpMark). */
function villageSub(id){ const S=(t,warn=false)=>({t,warn}),f=(n,t)=>S(n?n+' '+t:'');
 const ready=G.roster.filter(heroReady),fell=G.graveyard.filter(d=>d.week===G.week-1).length;
 const aff=ready.filter(h=>h.affliction).length;
 switch(id){
  case 'coach': return !G.coach.length?S(''):G.roster.length>=rosterCap()?S(Tx('roster full'),true)
   :S(Txn(G.coach.length,'{n} recruit','{n} recruits'),ready.length<4); // no party without them: said over the builders' label too
  case 'shop': return storeLow()?S(Tx('low stock'),true):S('');
  case 'smith': return f(forgeCan('smith').length,Tx('can upgrade'));
  case 'guild': return f(forgeCan('guild').length,Tx('can train'));
  case 'tavern': return f(reliefCan('tavern').length,Tx('can drink'));
  case 'abbey': return f(reliefCan('abbey').length,Tx('strained'));
  case 'sanitarium': return aff?S(Tx('{aff} afflicted',{aff}),true):f(quirkCan().length,Tx('to treat'));
  case 'graveyard': return S(fell?Txn(fell,'{n} new grave','{n} new graves'):'');
  case 'archive': { const w=bookPages()[0]; return S(w===G.week-1&&!bookHas('page',w)?Tx('new page'):''); }
  case 'board': {
   // what waits inside, like every house (what is new: Notices in the bar); a visitor has a plate of their own
   const news=unseenQuests().length,quests=boardQuests().length,needs=villageNeeds();
   const todo=needs.tiles.filter(g=>g.k!=='visit').length+needs.ups.length;
   return S([news?Txn(news,'{n} new quest','{n} new quests'):quests?Txn(quests,'{n} quest','{n} quests'):'',
    todo?Tx('{n} to do',{n:todo}):''].filter(Boolean).join(' · '),needs.hot);
  }
  case 'gate': return ready.length<4?S(Tx('{length}/4 ready',{length:ready.length}),true):S(Tx('Embark'));
 }
 return S(''); }
/** Is there a light in this house? Only where the player can do something now, which its label may not say: a full roster, a cure
 *  without the gold. An upgrade alone lights nothing (owner): its mark ◆ is enough. Lit too while the builders are at it. */
function villageLit(id,sub=villageSub(id)){ if(villageJobAt(id)||villageConstructing(id))return true;
 switch(id){
  case 'coach': return G.roster.length<rosterCap()&&G.coach.some(h=>recruitCost(h)<=G.gold);
  case 'sanitarium': return !!(cureCan().length||quirkCan().length);
  case 'shop': return !!sub.t||G.gold>=TUNE.shop.trinketPrice&&shopOffer().length>0;
  case 'archive': return !!sub.t&&G.gold>=pagePrice(G.week-1);
  case 'board': return sub.warn||!!visitNow()||unseenQuests().length>0;
 }
 return !!sub.t; }
/** ◆ before a house name when its own upgrade (crests/busts) can be bought now. */
function villageUpMark(id){ return upgradesReady().some(u=>u.id===id)?'<i class="vup" aria-hidden="true">◆</i>':''; }
