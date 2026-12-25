/* The light is knowledge (owner decision 2026-12-22): the darker the lantern, the less the road's signposts and the foes' intents
   tell, and in Pitch Black a will-o'-wisp can lead the party down another track than the one chosen. The light no longer changes
   damage, accuracy, crits or loot; not knowing costs nerve instead (TUNE.torch.walkStress, roundStress*). Bands: torchBand(). */

/** A board the light cannot read at all: one not visited nor seen before (boardLight), in Pitch Black. Camps, the village edge and
    location gates always read. */
function signHidden(r,band=boardLight(r)){
 if(!r||r.visited||r.type==='milestone'||r.type==='location'||r.type==='entrance')return false;
 return band===0; }

/** What Flickering light shows of a way ahead: only foes, a find or a way. Boards, doors, maps and spoken names all use it. */
function darkKind(r){
 if(r.type==='battle'||r.type==='boss')return {ic:'⚔',lbl:Tx('Foes'),short:Tx('Foes'),col:'#c8a890'};
 if(r.type==='curio'||r.type==='treasure')return {ic:'✧',lbl:Tx('Something glints'),short:Tx('Glint'),col:'#c8c0a8'};
 if(r.type==='person')return {ic:'♙',lbl:Tx('Somebody stands there'),short:Tx('Somebody'),col:'#c8b8a0'};
 const way=isExterior()?Tx('A track'):place().narr==='summit'?Tx('A way'):Tx('A room');
 return {ic:'·',lbl:way,short:isExterior()||place().narr==='summit'?way:Tx('Room'),col:'#b0bccb'}; }
/** A road signpost as the light lets it read: in full from Bright up; Dim drops the Fit word and the gold; Flickering shows the
    kind only (darkKind). */
function signVeil(r,info,band=boardLight(r)){
 if(band>=3||r.type==='milestone'||r.type==='location')return info;
 if(band<2)return darkKind(r);
 if(r.type!=='battle')return {...info,lbl:info.lbl.split(' · ')[0]};
 const th=r.threat||2; return {ic:'⚔'.repeat(th),lbl:[Tx('Weak foes'),Tx('Foes'),Tx('Hard foes')][th-1],col:'#d8b490'}; }

/** A foe's intent (shown only in bosses' rooms) as the light shows it: whole from Dim up; Flickering hides what it does but not whom it
    means; Pitch Black hides both. The shadows of big attacks follow the same bands (omenSay, combat-foes.js). */
function intentVeil(it,band=torchBand()){
 if(!it||band>=2)return it;
 if(band===1)return {...it,kind:'unseen',label:`? ${Tx('Unclear')}`,short:'',col:'#9aa6b8'};
 return {kind:'unseen',label:`? ${Tx('Unseen')}`,short:'',col:'#8a96a8',tgt:''}; }

/** Out in the open (the road, the Summit's clearings) in Pitch Black, a will-o'-wisp may lead the party to another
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
/** How much of a location room's door (or a Summit clearing's board) the light lets you read: 2 = what is behind it, 1 = only the
    kind (darkKind), 0 = nothing. A room walked through always reads; Radiant reads every door; Bright and Dim the scouted ones;
    Flickering only the kind of a scouted one; Pitch Black none but the rooms already walked. On the Summit the cross and
    Krakonoš's clearing, once scouted, stand out in any light. */
function doorSight(r,band=torchBand()){
 if(r.visited||band===4)return 2;
 if(!r.scouted)return 0;
 if((r.peak||r.type==='boss')&&place().narr==='summit')return 2;
 if(band===0)return 0;
 return band===1?1:2; }
