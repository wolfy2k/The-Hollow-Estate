/* The Hollow Estate · js/expedition-gate.js
   A place's sign at its own camp (TUNE.exterior.estateCamp / mineCamp / summitCamp) is its door: tapping it opens a chooser of the
   place's posted quests; going in banks the road run exactly like Ride Home (its summary, a week passes), then the same
   party walks in with the pack it carries. An idle trip (no fight, nothing carried) goes straight in.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The place whose sign stands at the party's camp now, or null. */
function gateLocation(){ const b=EXP&&locationBoardOf(EXP.map.rooms[EXP.room]); return b?locationById(b.id.slice(4)):null; }
/** The posted quests of a place. */
function gateQuests(l){ return availableMissions().filter(m=>missionLocation(m)===l); }
/** Open the chooser at the sign (moveToRoom('loc:<id>')). */
function openLocationGate(id){ const s=scene(),l=locationById(id);
 if(!l||l!==gateLocation()||EXP.over||s.busy||s.ended||!extAtCamp())return;
 const qs=gateQuests(l); if(!qs.length)return;
 if(!qs.some(m=>m.id===UI.gateMission))UI.gateMission=qs[0].id;
 SFX.click(); modal(gateHTML(l)); }
function gateHTML(l){ const qs=gateQuests(l),k=campStakes(),four=partyHeroes().length===4;
 const m=qs.find(x=>x.id===UI.gateMission)||qs[0],fit=four?partyFit(m,EXP.party):null,spoils=k.total>0||!!k.other;
 const fi=fit?FIT_LABELS.indexOf(fit.label):-1;
 return `<h2>${l.n}</h2><p class="small gate-sub">${l.d}</p>
 <div class="grid mission-grid gate-grid">${qs.map(q=>missionCardHTML(q,q.id===m.id,'pickGate',four?EXP.party:null)).join('')}</div>
 <div class="gate-foot"><p>${Tx('{x}The party goes in as it stands, with the pack it carries.',{x:spoils?`${
   Tx('The carriage takes your road spoils home first: <b class="gold">+{gFmt}</b>{x}.',
     {gFmt:gFmt(k.total),x:k.other?' · '+k.other:''})} `:''})}</p>
 ${fit?`<p class="gate-fit">${Tx('Fit for <b>{quest}</b>:',{quest:m.n})} <b class="fit-${fi}">${fit.label}</b></p>`:''}
 ${four?'':`<p class="warn">${Tx('Only a party of four can go in. Ride home for fresh heroes.')}</p>`}</div>
 ${uiFoot([{label:Tx('Stay at camp'),act:'closeModal'},
  {label:Tx('Enter {place}',{place:l.n.replace(/^The /,'the ')}),act:'enterGate',tone:'primary',disabled:!four}])}`; }
function pickGate(id){ const l=gateLocation(); if(!l)return; UI.gateMission=id; SFX.click(); modal(gateHTML(l)); }
/** Go in: bank the road run (its summary offers the way in), or walk straight in after an idle trip. */
function enterGate(){ const l=gateLocation(),m=MISSIONS.find(x=>x.id===UI.gateMission),s=scene();
 if(!l||!m||!missionAvailable(m)||missionLocation(m)!==l||partyHeroes().length!==4||s.busy||EXP.over)return;
 closeModal(); UI.gateGo={mission:m.id,party:[...EXP.party],prov:{...EXP.prov}};
 if(tripWasIdle()){ finishIdleTrip(true); goThroughGate(); return; }
 EXP.extractedBy='milestone'; finishExpedition(true); }
/** The road summary when the party is about to go in: title, line and the way in ('' = an ordinary summary). */
function gateSumTitle(){ return UI.gateGo?Tx('SPOILS SENT HOME'):''; }
function gateSumLine(){ const m=UI.gateGo&&MISSIONS.find(x=>x.id===UI.gateGo.mission);
 return m?Tx('The carriage rattles down to the village with the spoils. The party turns off the road toward {n}.',
  {n:missionLocation(m).n}):''; }
function gateSumBtn(){ const go=UI.gateGo,m=go&&MISSIONS.find(x=>x.id===go.mission); if(!m||gateParty(go).length!==4)return null;
 return {label:Tx('Enter {place}',{place:missionLocation(m).n.replace(/^The /,'the ')}),act:'goThroughGate',tone:'primary'}; }
/** Why the way in is missing from that summary ('' when it is there, or was never meant to be). */
function gateSumWarn(){ return UI.gateGo&&!gateSumBtn()?`<span class="small warn">${
 Tx('The party is no longer four: it rides home instead.')}</span>`:''; }
function gateParty(go){ return go.party.filter(id=>G.roster.some(h=>h.id===id)); }
/** From the camp into the chosen quest: the same heroes, the pack they carried (it went back to the storehouse and comes out again). */
function goThroughGate(){ const go=UI.gateGo; UI.gateGo=null; const m=go&&MISSIONS.find(x=>x.id===go.mission),party=go?gateParty(go):[];
 if(!m||party.length!==4||!missionAvailable(m))return returnToVillage();
 resetSceneAfterRun(); EXP=null; UI.party=party; UI.mission=m.id; UI.prov=fitProv(go.prov); startExpedition(); }
registerFns({enterGate,pickGate,goThroughGate});
