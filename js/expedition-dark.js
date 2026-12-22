/* The light is knowledge (owner decision 2026-12-22): the darker the lantern, the less the road's signposts and the foes' intents
   tell, and in Pitch Black a will-o'-wisp can lead the party down another track than the one chosen. The light no longer changes
   damage, accuracy, crits or loot; not knowing costs nerve instead (TUNE.torch.walkStress, roundStress*). Bands: torchBand(). */

/** A board the light cannot read at all: every unvisited board in Pitch Black, and an Uncharted one below Radiant. Camps, the
    village edge and location gates always read. */
function signHidden(r,band=torchBand()){
 if(!r||r.visited||r.type==='milestone'||r.type==='location'||r.type==='entrance')return false;
 return band===0||(!!r.uncharted&&band<4); }

/** A signpost as the light lets it read: in full from Bright up; Dim drops the Fit word and the gold; Flickering shows the kind
    only (foes, a find, a track). */
/** A Ještěd Summit clearing's signpost in the dark: Flickering shows only foes, a find or a way, Pitch Black nothing; the way
    back, the summit cross and the boss's clearing always read. */
function summitVeil(r,info,back,band=torchBand()){
 if(band>=2||r.visited||back||r.peak||r.type==='boss'||r.type==='entrance')return info;
 if(band===0)return {ic:'?',lbl:Tx('Unseen in the dark'),col:'#b6d2ec'};
 if(r.type==='battle')return {ic:'⚔',lbl:Tx('Foes'),col:'#c8a890'};
 return r.type==='curio'||r.type==='treasure'?{ic:'✧',lbl:Tx('Something glints'),col:'#c8c0a8'}:{ic:'·',lbl:Tx('A way'),col:'#b0bccb'}; }
function signVeil(r,info,band=torchBand()){
 if(band>=3||r.type==='milestone'||r.type==='location')return info;
 if(r.type==='battle'){ const th=r.threat||2;
  return band===2?{ic:'⚔'.repeat(th),lbl:[Tx('Weak foes'),Tx('Foes'),Tx('Hard foes')][th-1],col:'#d8b490'}:{ic:'⚔',lbl:
    Tx('Foes'),col:'#c8a890'}; }
 if(band===2)return {...info,lbl:info.lbl.split(' · ')[0]};
 if(r.type==='curio'||r.type==='treasure')return {ic:'✧',lbl:Tx('Something glints'),col:'#c8c0a8'};
 return {ic:'·',lbl:Tx('A track'),col:'#b0bccb'}; }

/** A foe's intent as the light shows it: whole from Dim up; Flickering hides what it does but not whom it means; Pitch Black
    hides both. */
function intentVeil(it,band=torchBand()){
 if(!it||band>=2)return it;
 if(band===1)return {...it,kind:'unseen',label:`? ${Tx('Unclear')}`,short:'',col:'#9aa6b8'};
 return {kind:'unseen',label:`? ${Tx('Unseen')}`,short:'',col:'#8a96a8',tgt:''}; }

/** Out in the open (the road, the Ještěd Summit's clearings) in Pitch Black, a will-o'-wisp may lead the party to another
    unvisited way than the one chosen (strayChance): never into a camp, a gate, the summit cross or a boss, never back. */
function strayTarget(nextId){
 const M=EXP.map,open=isExterior()||place().narr==='summit',back=isExterior()?-1:EXP.prevRoom;
 const alt=(M.adj[EXP.room]||[]).filter(i=>i!==nextId&&i!==back&&!M.rooms[i].visited&&!M.rooms[i].peak
  &&!['milestone','location','boss','entrance'].includes(M.rooms[i].type));
 if(!open||torchBand()>0||!alt.length||Math.random()>=TUNE.torch.strayChance)return nextId;
 narrate(Tx('A pale light bobs between the spruce. You follow it — and the track underfoot is not the one you chose.'),4200);
 return pick(alt); }

/** Inside a location the dark also hides what lies in the rooms ahead: the chance to scout them shrinks with the light. */
function darkScout(chance,band=torchBand()){ return chance*[0,.5,.75,1,1][band]; }
/** How much of a location room's door the light lets you read: 2 = what is behind it, 1 = only the kind (foes, a find, a room),
    0 = nothing. A room walked through always reads; Radiant reads every door; Bright and Dim read the scouted ones; Flickering
    only the kind of a scouted one; Pitch Black none but the rooms already walked. */
function doorSight(r,band=torchBand()){
 if(r.visited||band===4)return 2;
 if(!r.scouted||band===0)return 0;
 return band===1?1:2; }
