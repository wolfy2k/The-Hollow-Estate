/* The Hollow Estate · js/embark-party.js
   Road Gate, step 3: the party of four, its ready-made choices and the heroes who stay behind.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== THE FOUR ============================== */
function normParty(){ const seen=new Set();
 UI.party=[0,1,2,3].map(i=>{ const id=UI.party&&UI.party[i],h=id?heroById(id):null;
  if(!h||!heroReady(h)||seen.has(id))return null; seen.add(id); return id; });
 return UI.party; }
function partyIds(){ return /** @type {string[]} */(normParty().filter(Boolean)); }
/* Count how many of a hero's equipped skills can be used from 1-based rank r (1..4). */
function rankFit(h,rank){ const sks=heroSkills(h);
 const usable=sks.filter(sk=>sk.from.includes(rank)).length,total=sks.length;
 return {usable,total,tone:usable>=Math.min(3,total)?'good':usable>=2?'warn':'bad'}; }
/** What a hero is worth in a rank: the skills that work there; a place where next to none do counts against the whole order. */
const rankWorth=(h,rank)=>{ const f=rankFit(h,rank); return f.usable-(f.tone==='bad'?4:0); };
function bestPartyOrder(slots){ const cur=[0,1,2,3].map(i=>slots[i]||null);
 if(!cur.some(Boolean))return cur;
 const score=arr=>arr.reduce((s,id,i)=>{ const h=id?heroById(id):null; return s+(h?rankWorth(h,i+1):0); },0);
 let best=cur,bestScore=score(cur);
 const perm=(arr,k)=>{ if(k===4){ const sc=score(arr); if(sc>bestScore){ bestScore=sc; best=[...arr]; } return; }
  for(let i=k;i<4;i++){ if(i!==k&&arr[i]===arr[k])continue;
   [arr[k],arr[i]]=[arr[i],arr[k]]; perm(arr,k+1); [arr[k],arr[i]]=[arr[i],arr[k]]; } };
 perm([...cur],0); return best; }
/** The player changed the line-up: it is kept in the save until they change it again (owner 2026-12). */
function keepParty(){ G.party=[...normParty()]; save(); }
/** The line-up the Road Gate opens with: the kept one (whoever is away leaves an empty place and is back in it next time),
    else the last party, else a rested one (also when nobody of the kept four is left). */
function openingParty(){ const p=G.party,ready=id=>{ const h=id&&heroById(id); return !!h&&heroReady(h); };
 return p&&(p.some(ready)||!p.some(Boolean))?[...p]:lastPartyValid()?[...G.last.party]:restedParty(); }
/* ---- ready-made parties (the strip beside the heading, like the pack's) ---- */
function lastPartyValid(){ if(!G.last||!Array.isArray(G.last.party))return false;
 const ids=G.last.party.filter(id=>{const h=heroById(id);return h&&heroReady(h);});
 return ids.length===4; }
/** How strong a hero is: the level first, then gear and skill. */
function heroPower(h){ return h.level*10+h.weapon+h.armor+h.skill-(h.affliction?5:0); }
/** A healer: heals others from the back line (the Lantern Knight's ward from the front does not make him one). */
function canHeal(h){ return heroSkills(h).some(sk=>(sk.to==='ally'||sk.to==='allA')&&!!(sk.fx&&sk.fx.healP)&&sk.from.includes(4)); }
const readyByPower=()=>G.roster.filter(heroReady).sort((a,b)=>heroPower(b)-heroPower(a));
/** All orders of four, for bestFour. */
const ORDERS=[0,1,2,3].flatMap(a=>[0,1,2,3].flatMap(b=>[0,1,2,3].flatMap(c=>new Set([a,b,c]).size===3?[[a,b,c,6-a-b-c]]:[])));
/** The best four of the ready heroes by `worth` (in points of heroPower, 10 = a level) in their best ranks. A rank that nobody there can
    fight from costs 60, no healer 21 (a healer may be 2 levels lower); how many skills work decides between equals, then the least stress
    (four at the full 200 weigh less than one skill: .096 against .1). */
function bestFour(worth){ const all=readyByPower(),n=all.length; if(n<=4)return bestPartyOrder(all.map(h=>h.id));
 const val=all.map(h=>worth(h)-h.stress*.00012),heal=all.map(canHeal),fit=all.map(h=>[1,2,3,4].map(r=>rankWorth(h,r))),
  bad=all.map(h=>[1,2,3,4].map(r=>rankFit(h,r).tone==='bad'));
 let top=-Infinity,four=[0,1,2,3];
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){ const p=[a,b,c,d]; let f=-Infinity,o=ORDERS[0];
  for(const x of ORDERS){ const s=fit[p[x[0]]][0]+fit[p[x[1]]][1]+fit[p[x[2]]][2]+fit[p[x[3]]][3]; if(s>f){ f=s; o=x; } }
  const miss=o.filter((k,r)=>bad[p[k]][r]).length,v=val[a]+val[b]+val[c]+val[d]-60*miss-(p.some(i=>heal[i])?0:21)+f*.1;
  if(v>top){ top=v; four=p; } }
 return bestPartyOrder(four.map(i=>all[i].id)); }
const strongestParty=()=>bestFour(heroPower);
/** Calm heroes: every 25 stress weighs as much as 2.5 levels, so one a little tired still fills a rank nobody else can;
    the afflicted stay home. */
const restedParty=()=>bestFour(h=>heroPower(h)-25*(h.affliction?9:Math.floor(h.stress/25)));
const sameFour=(a,b)=>a.filter(Boolean).length===b.filter(Boolean).length&&a.every(x=>!x||b.includes(x));
/** The parties on offer, always the same three in the same places (owner 2026-12-26); `ids` null = the last party cannot march now. */
function partyPresets(){ return [
 {id:'last',label:Tx('Last'),title:Tx('The party of the last expedition, in the same ranks'),ids:lastPartyValid()?[...G.last.party]:null},
 {id:'strong',label:Tx('Strongest'),title:Tx('The highest levels and the best gear, with a healer when one is ready'),ids:strongestParty()},
 {id:'rested',label:Tx('Rested'),title:Tx('The heroes with the least stress, the stronger ones first'),ids:restedParty()}]; }
function partyPreset(id){ const p=partyPresets().find(x=>x.id===id); if(!p||!p.ids)return;
 UI.party=[...p.ids]; UI.embPreset=id; keepParty(); embDone(); SFX.click(); render(); }
function clearParty(){ if(!partyIds().length)return; UI.party=[null,null,null,null]; keepParty(); embDone(); SFX.click(); render(); }
/** Does the line-up already stand as well as it can? */
const ranksBest=slots=>bestPartyOrder(slots).every((x,i)=>x===slots[i]);
/** The strip lights one choice: when two of them mean the same four, the one tapped last. */
function partyPickHTML(slots,cnt){ const all=partyPresets();
 const is=p=>!!cnt&&!!p.ids&&(p.id==='last'?p.ids.every((x,i)=>x===slots[i]):sameFour(p.ids,slots)&&ranksBest(slots));
 const fits=all.filter(is),on=fits.find(p=>p.id===UI.embPreset)||fits[0];
 return uiPick([...all.map(p=>({label:p.label,act:'partyPreset',a1:p.id,pressed:p===on,title:p.title,disabled:!p.ids,size:'sm'})),
  {label:Tx('None'),act:'clearParty',pressed:!cnt,title:Tx('Send everybody back and choose one by one'),size:'sm'}],
  Tx('Party'),'pack-pick party-pick'); }
/* ---- choosing: first who (or which place), then where ---- */
/** The chosen place (0 = front), -1 = none. */
function embSlot(){ const i=UI.embSlot; return i!=null&&i>=0&&i<4?i:-1; }
/** The chosen hero who is not in the party yet and waits for a place. */
function embHero(){ const h=UI.embHero?heroById(UI.embHero):null; return h&&heroReady(h)&&!normParty().includes(h.id)?h:null; }
function embDone(){ UI.embSlot=null; UI.embHero=null; }
/** The empty place where most of a hero's skills work (a tie: the front for a front fighter, else the back); -1 = the party is full. */
function embFreeRank(h){ const slots=normParty(),fit=i=>rankFit(h,i+1).usable;
 const free=[3,2,1,0].filter(i=>!slots[i]); if(!free.length)return -1;
 const top=Math.max(...free.map(fit)),best=free.filter(i=>fit(i)===top); return best.includes(0)?0:best[0]; }
/** A tap on a place: the waiting hero steps in, or it changes places with the one chosen before, or it is chosen itself. */
function pickSlot(at){ const i=+at,h=embHero(),was=embSlot(),slots=normParty(); // last: every call of normParty makes a new list
 if(h){ slots[i]=h.id; keepParty(); embDone(); }
 else if(was===i)embDone();
 else if(was>=0&&(slots[was]||slots[i])){ [slots[was],slots[i]]=[slots[i],slots[was]]; keepParty(); embDone(); }
 else UI.embSlot=i;
 SFX.click(); render(); }
/** A tap on a hero below: into the chosen place, else the empty one that suits best; with a full party the hero waits for a place. */
function putHero(id){ const h=heroById(id); if(!h||!heroReady(h)||partyIds().includes(id))return;
 const i=embSlot()>=0?embSlot():embFreeRank(h),waits=UI.embHero===id,slots=normParty(); embDone();
 if(i>=0){ slots[i]=id; keepParty(); } else if(!waits)UI.embHero=id;
 SFX.click(); render(); }
/** Take a hero out (the place stays chosen for the next one) or put them in the first empty place. */
function toggleParty(id){ const slots=normParty(),i=slots.indexOf(id); embDone();
 if(i>=0){ slots[i]=null; UI.embSlot=i; }
 else{ const e=slots.findIndex(x=>!x);
  if(e>=0)slots[e]=id; else{ SFX.deny(); toast(Tx('The party is full — remove or drag-replace a hero first.')); return; } }
 keepParty(); SFX.click(); render(); }
function bestRanks(){ if(!partyIds().length)return; UI.party=bestPartyOrder(normParty()); keepParty(); embDone(); SFX.click(); render(); }
/* ---- what it looks like ---- */
const fitText=f=>Tx('{usable}/{total} skills',{usable:f.usable,total:f.total});
/** The four ranks as the party marches: filled where a hero fights well, half where so-so. `at` = the place in question, ringed. */
function heroRanksHTML(h,at=0){ return rankMarks(r=>({good:'on',warn:'half'})[rankFit(h,r).tone]||'',{at,say:roleLine(h.cls,true)}); }
const stressBarHTML=h=>`<span class="ros-bars"><span class="pg-bar stress${h.stress>=100?' hot':''}"><i style="width:${
 clamp(Math.round(h.stress)/2,0,100)}%"></i></span></span>`;
const levelTag=h=>`<span class="small emb-lv">${Tx('Level {level}',{level:shownLevel(h)})}</span>`;
const embSay=h=>`${esc(h.name)}, ${heroClassLine(h)}, ${roleLine(h.cls,true)}`;
/** One place of the line-up. While a hero waits for a place, each one says how many of their skills would work there. */
function embarkSlotHTML(i){ const id=normParty()[i],h=id?heroById(id):null,sel=embSlot()===i,fit=h?rankFit(h,i+1):null;
 const rank=i===0?Tx('1 · Front'):i===3?Tx('4 · Back'):String(i+1),off=fit&&fit.tone!=='good'?fit.tone:'';
 const w=embHero(),wf=w?rankFit(w,i+1):null;
 return `<div class="slot${h?' filled':''}${sel?' picked':''}" data-rank="${i}"${h?` data-hero="${h.id}"`:''} tabindex="0" role="button"
  data-act="pickSlot" data-a1="${i}" aria-pressed="${sel}" aria-label="${Tx('Rank {x}',{x:i+1})}: ${h?embSay(h):Tx('empty')}">
  ${h?portraitHTML(h.cls,'slot-pt'):`<span class="slot-pt slot-none">${barIcon('plus')}</span>`}
  <b>${h?esc(h.name.split(' ')[0]):Tx('Empty')}</b>${h?levelTag(h)+heroRanksHTML(h,i+1)+stressBarHTML(h):''}
  <span class="slot-rk${off?` rank-fit ${off}`:''}">${rank}${off?' ⚠':''}</span>
  <span class="rank-fit slot-fit-prev${wf?' '+wf.tone:''}" aria-hidden="true">${wf?fitText(wf):''}</span></div>`; }
/** The line about the party: who is chosen and what the next tap does, or how to choose. */
function embarkSlotInfoHTML(slots,cnt){ const i=embSlot(),at=i>=0?heroById(slots[i]||''):null,h=at||embHero();
 const line=(txt,act='')=>`<div class="slot-info"><div class="si-txt">${txt}</div>${act}</div>`,
  say=(b,t)=>line(`<b>${b}</b><span class="small">${t}</span>`);
 if(h)return line(`<b>${esc(h.name)}</b>
   <span class="small si-num">${heroClassLine(h)} · ${Tx('Stress <b>{s}</b>',{s:Math.round(h.stress)})}</span>
   <span class="si-fit"><span class="small">${roleLine(h.cls,true)}</span>${heroTags(h)}</span>
   <span class="si-next">${at?Tx('Tap another hero to swap them.'):Tx('Tap the place this hero should take.')}</span>`,
  at?uiBtn({label:Tx('Remove'),act:'toggleParty',a1:h.id,size:'sm',title:Tx('Remove from party')}):'');
 const none=cnt<4&&!readyByPower().some(x=>!slots.includes(x.id)); // nobody left to add: the line under the party says why
 if(i>=0&&!none)return say(Tx('Rank {x} is empty',{x:i+1}),Tx('Tap the hero who should stand here.'));
 if(cnt&&!ranksBest(slots))return line(`<b>${Tx('They could stand better')}</b><span class="small">${
   Tx('In other ranks these heroes could use more of their skills.')}</span>`,uiBtn({label:Tx('Best ranks'),act:'bestRanks',size:'sm'}));
 const weak=slots.findIndex((id,r)=>{ const w=heroById(id||''); return !!w&&rankFit(w,r+1).tone==='bad'; });
 if(weak>=0)return say(Tx('Rank {x} is weak',{x:weak+1}),
  Tx('The hero there can use next to no skills from it. Tap them, then somebody who fights well there.'));
 if(none)return '';
 return say(cnt<4?Tx('Tap a hero to add them'):Tx('Tap two heroes to swap them'),
  Tx('The dots are the four ranks, the front on the right: filled where a hero fights well.')); }
/** Step 3: the line-up as the party marches (rank 4 on the left, the front on the right, like in a fight), then one line about it. */
function partyStepHTML(slots,cnt){
 return `<div class="store-head emb-sec"><h3 class="cz">3 · ${Tx('Party')} <span class="small">${cnt}/4</span></h3>
  <span class="spacer"></span>${partyPickHTML(slots,cnt)}</div>
 <div class="emb-party${embHero()?' emb-placing':''}"><div class="party-slots">${[3,2,1,0].map(embarkSlotHTML).join('')}</div>${
  embarkSlotInfoHTML(slots,cnt)}</div>`; }
/** A hero who is not in the party: the whole card is the button. */
function embarkCardHTML(h){ const on=UI.embHero===h.id;
 return `<div class="emb-row emb-drag${on?' picked':''}" data-hero="${h.id}" tabindex="0" role="button" data-act="putHero" data-a1="${h.id}"
  aria-pressed="${on}" aria-label="${embSay(h)}">${portraitHTML(h.cls,'pg-pt')}
  <div class="ros-txt"><b>${esc(h.name.split(' ')[0])}</b><span class="small">${CLASSES[h.cls].name}</span>
   <span class="emb-meta">${heroRanksHTML(h,embSlot()+1)}${levelTag(h)}</span>${stressBarHTML(h)}${heroStateTag(h)}</div></div>`; }
/** A hero who is away this week: only to be read. */
function embarkAwayHTML(h){ return `<div class="emb-away">${portraitHTML(h.cls,'pg-pt','filter:grayscale(1) brightness(.72)')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>${heroStateTag(h)}</div></div>`; }
/** Everybody else, under the line-up: ready heroes to tap, the strongest first, then those who are away as one line. */
function embarkRosterHTML(){ const used=new Set(partyIds()),avail=readyByPower(),free=avail.filter(h=>!used.has(h.id)),at=embSlot();
 const rest=G.roster.filter(h=>!heroReady(h));
 return embarkRecruitHTML(avail.length)+`<div class="emb-list"${at>=0?` data-at="${at}"`:''}>${free.map(embarkCardHTML).join('')}</div>`
  +(used.size?`<div class="emb-drop-empty small">${Tx('Drop a hero here to remove from party')}</div>`:'')
  +pgIdle('embark',Txn(rest.length,'{n} hero is resting or at work','{n} heroes are resting or at work'),rest.map(embarkAwayHTML)); }
/** Fewer than four ready heroes (`n`): say so, with the way to more of them. */
function embarkRecruitHTML(n){ if(n>=4)return ''; const coach=!!villageHouses().coach,full=G.roster.length>=rosterCap();
 const rest=full?0:G.roster.filter(h=>h.resting).length;
 return `<div class="pg-full">${pgWhy((full?Tx('Too few heroes are ready. Those resting are back next week.')
   :n?Txn(n,'Only {n} hero is ready, and a party needs four. The Stagecoach brings more.',
    'Only {n} heroes are ready, and a party needs four. The Stagecoach brings more.')
   :Tx('Nobody is ready, and a party needs four. The Stagecoach brings more heroes.'))
   +(rest?' '+Txn(rest,'{n} hero is resting and back next week.','{n} heroes are resting and back next week.'):''))}${full?''
  :uiBtn(coach?{label:Tx('Open the Stagecoach'),act:'hubTab',a1:'coach'}:{label:Tx('Raise the Stagecoach'),act:'hubBuild'})}</div>`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({bestRanks, clearParty, partyPreset, pickSlot, putHero, toggleParty});
