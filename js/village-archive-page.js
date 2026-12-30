/* The Hollow Estate · js/village-archive-page.js
   The Archive's window: a list on the left (weeks or foes: what is there, what is read, what the rest costs), the open page on the right;
   phones show one at a time. Same frame as the Roster (.ros, css/village.css). The words of a week: village-archive.js, the records
   and prices: archive.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The two books. sel = UI field of the open page, ids = what is in it in the order of the list. */
const archFoes=()=>UI.archTab==='foes';
const archWhat=()=>archFoes()?'foe':'page';
const archPrice=id=>archFoes()?foePrice(id):pagePrice(id);
/** Foes met, in three groups by what their notes cost: bosses, big ones, the rest; by name inside a group. */
function archFoeGroups(){ const F=Object.keys(bookData().foes).sort((a,b)=>ENEMIES[a].name.localeCompare(ENEMIES[b].name));
 const kind=k=>ENEMIES[k].boss?0:ENEMIES[k].big?1:2;
 return [Tx('Bosses'),Tx('Big foes'),Tx('Foes')].map((t,i)=>({t,ids:F.filter(k=>kind(k)===i)})).filter(g=>g.ids.length); }
/** Weeks, the latest first, ten to a group once there are more than ten. */
function archWeekGroups(){ const all=bookPages(); if(all.length<11)return all.length?[{t:'',ids:all}]:[];
 const out=/** @type {any[]} */([]);
 all.forEach(w=>{ const d=Math.floor((w-1)/10),g=out[out.length-1]; if(g&&g.d===d)g.ids.push(w);
  else out.push({d,t:Tx('Weeks {a}–{b}',{a:d*10+1,b:d*10+10}),ids:[w]}); }); return out; }
const archGroups=()=>archFoes()?archFoeGroups():archWeekGroups();
const archIds=()=>archGroups().flatMap(g=>g.ids);
/** The page that is open now: the one picked last, else the first in the list. */
function archSel(){ const ids=archIds(),id=archFoes()?UI.archFoe:UI.archWeek; return ids.includes(id)?id:ids[0]; }

/* ---- the list ---- */
/** One row: a sign (the week's number or the foe's face), its name, a word about it, and the price while it is unread. */
function archRow(id,sel){ const has=bookHas(archWhat(),id),t=archFoes()?null:bookData().weeks[id].trip,e=ENEMIES[id];
 const name=archFoes()?e.name:t?bookPlace(t):Tx('At home'),price=archPrice(id);
 const say=!has?Tx('Not read'):archFoes()?Txn(bookData().foes[id].n,'{n} slain','{n} slain'):t?bookEndWord(t):Tx('Nobody marched');
 const aria=`${archFoes()?'':Tx('Week {week}',{week:id})+', '}${name}, ${has?say:Tx('not read, {n} gold',{n:price})}`;
 return `<div class="ros-row arch-row${id===sel?' sel':''}${has?' has':''}" tabindex="0" role="button"
  data-act="archivePick" data-a1="${id}" aria-current="${id===sel}" aria-label="${aria}">
  ${archFoes()?`<img class="arch-face" src="${e.img}" alt="">`:`<span class="arch-no">${id}</span>`}
  <div class="ros-txt"><b>${name}</b><span class="small">${say}</span></div>${
  has?'':`<span class="arch-g gold">${gFmt(price)}</span>`}</div>`; }
function archList(sel){ const tab=(id,label)=>({label,act:'archiveTab',a1:id,pressed:archFoes()===(id==='foes')});
 const gs=archGroups();
 return `<aside class="ros-list" aria-label="${archFoes()?Tx('Foes'):Tx('Weeks')}">
  ${uiPick([tab('weeks',Tx('Chronicle')),tab('foes',Tx('Foes'))],Tx('What to read'),'ros-sort')}
  ${gs.map(g=>(g.t?`<h4 class="arch-h">${g.t}</h4>`:'')+g.ids.map(id=>archRow(id,sel)).join('')).join('')}</aside>`; }

/* ---- the open page ---- */
const archSays=()=>[Tx('Previous page'),Tx('Next page')];
/** Title of the page with the arrows to the ones beside it (upright phones have them in the foot); `pic` stands at its left. */
function archHead(title,sub,pic='',more=''){ const many=archIds().length>1;
 return `<div class="arch-top${pic?' pic':''}">${pic}<div class="arch-name"><h3>${title}</h3>${
   sub?`<span class="small">${sub}</span>`:''}${more}</div>
  ${many?`<span class="arch-nav arch-turn">${rosArrows('archiveStep',archSays())}</span>`:''}</div>`; }
/** A row of numbers, each over its word. */
const archTiles=(list,cls='')=>`<div class="hp-tiles arch-tiles ${cls}">${list.filter(Boolean).map(([k,v])=>
 `<div class="hp-tile"><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
const archPart=(title,html)=>html?`<h4 class="arch-h">${title}</h4>${html}`:'';
/** A page that is not paid for: what stands in it, what it costs now (and next week), one button. */
function archShut(id,lines){ const price=archPrice(id),poor=G.gold<price;
 return `<div class="arch-shut"><p class="small">${Tx('What you will read:')}</p><ul>${lines.map(l=>`<li>${l}</li>`).join('')}</ul>
  ${uiBtn({label:`${Tx('Buy and read')} · ${gFmt(price)}`,act:'archiveBuy',a1:id,tone:'primary',disabled:poor})}${pgPoor(false,price)}
  <p class="small">${archFoes()?Tx('You pay once. The notes stay yours.')
   :Tx('You pay once. Next week this page costs {n}g.',{n:price+TUNE.archive.pageStep})}</p></div>`; }
/** Who marched: faces and names, the fallen in grey. */
function archParty(t,fell){ return `<div class="arch-party">${t.who.map(h=>{ const dead=fell.some(d=>d.name===h.n);
 return `<span${dead?' class="dead"':''}>${portraitHTML(h.c,'pg-pt')}<span class="small">${
  dead?'† ':''}${bookFirst(h.n)}</span></span>`; }).join('')}</div>`; }
/** The fights of a week worth seeing first: bosses, those where somebody fell, those lost, and the closest win. */
function bookBestFights(list){ const won=list.filter(f=>f.how==='won'),close=won.sort((a,b)=>a.left-b.left)[0];
 return list.filter(f=>f.boss||f.fell||f.how==='lost'||f===close); }
/** Foes of a fight in words: “2 Hollow Wolves and …” is glued grammar, so a count stands beside the name: Wolf ×2. */
function fightFoes(f){ const n={}; f.foes.forEach(k=>{ if(ENEMIES[k])n[k]=(n[k]||0)+1; });
 return Object.keys(n).map(k=>ENEMIES[k].name+(n[k]>1?` ×${n[k]}`:'')).join(', '); }
/** One fight: against whom, how it went, and the way to see it again (if this browser still has it: archHave). */
function archFightRow(w,f){ const there=archHave(w).includes(f.n);
 const say=[{won:Tx('Won'),fled:Tx('The party fled'),lost:Tx('Lost')}[f.how]||'',Txn(f.r,'{n} round','{n} rounds'),
  f.fell?Tx('fallen: {x}',{x:listAnd(f.fell.map(n=>esc(bookFirst(n))))})
  :f.how==='won'?Tx('{n}% of HP left',{n:f.left}):''].filter(Boolean).join(' · '),foes=fightFoes(f);
 return `<div class="arch-fight${f.boss?' boss':''}"><div class="ros-txt"><b>${foes}</b><span class="small">${say}</span></div>${
  there?uiBtn({label:Tx('Watch'),icon:'play',size:'sm',act:'replayOpen',a1:w,a2:f.n,aria:Tx('Watch the fight: {x}',{x:foes})}):''}</div>`; }
function archFightsHTML(w,t){ const all=(t.fights||[]).filter(f=>f.foes&&fightFoes(f)); if(!all.length)return '';
 const top=bookBestFights(all),open=all.length-top.length<2||UI.archFights===w,none=!archHave(w).length&&archHave.w===w;
 return `<div class="arch-fights">${(open?all:top).map(f=>archFightRow(w,f)).join('')}${open?''
  :uiBtn({label:Tx('All fights ({n})',{n:all.length}),size:'sm',flat:true,act:'archiveFights',a1:w})}${
  none?`<p class="small arch-hint">${Tx('This browser keeps no pictures of these fights, only the words.')}</p>`:''}</div>`; }
/** Which fights of week w can be watched. Asked once a page is opened; the answer comes a moment later and the page is drawn again. */
function archHave(w){ if(archHave.w===w)return archHave.list; if(archHave.ask===w)return []; archHave.ask=w;
 Promise.all([recHave(w),recGet(recKey(w,0))]).then(([list,way])=>{ Object.assign(archHave,{w,list,ask:0,way:wayFits(way)?way:null});
  UI.archStop=way&&way.stops?way.stops.length-1:0; if($('#modal-root .arch')&&!archFoes()&&archSel()===w)archiveDialog(); });
 return []; }
/** Can this way still be drawn? */
const wayFits=o=>!!o&&o.v<=REC_V&&!!missionById(o.m)&&o.stops.length>1&&o.stops.every(s=>o.rooms.some(r=>r.no===s.r));
archHave.w=0; archHave.ask=0; archHave.way=/** @type {WayRecord|null} */(null); archHave.list=/** @type {number[]} */([]);
/** The map of the way, where it was kept (asking for it is archHave's work). */
function archWay(w,t){ archHave(w); return wayOf(w)?archPart(Tx('The way they took'),wayHTML(w,t)):''; }
function archiveFights(w){ SFX.click(); UI.archFights=+w; archiveDialog(); }
function archWeekHTML(w){ const p=bookData().weeks[w],t=p.trip,title=Tx('Week {week}',{week:w});
 const sub=t?bookPlace(t)+(t.at?` · ${missionById(t.m).n}`:''):Tx('At home');
 if(!bookHas('page',w))return archHead(title,sub)+archShut(w,[...(t?[Tx('who marched and how it ended'),
  Tx('what they found and what they brought home'),
  t.fights?Txn(t.fights.length,'{n} fight, to watch again','{n} fights, to watch again'):'']:[]),
  Tx('what happened in the village')].filter(Boolean));
 const fell=G.graveyard.filter(d=>d.week===w),line=x=>`<p>${x}</p>`,home=bookVillageLines(w,p);
 return `${archHead(title,sub)}${t?archParty(t,fell)+archTiles([
   t.camp?[Tx('camp'),t.camp]:null,...(t.how==='lost'?[]:[[Tx('gold'),t.gold||0],
   [Tx('crests'),t.crests||0],[Tx('busts'),t.busts||0]]),[Tx('fallen'),fell.length]])+archWay(w,t):''}<div class="arch-text">${
  t?archPart(t.at?t.how==='lost'?Tx('The last anybody heard'):Tx('The quest'):Tx('On the road'),line(bookRoadText(w,p))):''}${
  t&&wayOf(w)?'':archPart(Tx('Fights'),t?archFightsHTML(w,t):'')}${
  archPart(Tx('The fallen'),fell.map(d=>line(`<b>${esc(d.name)}</b>, ${CLASSES[d.cls].name}. ${
   esc(d.cause||Tx('Nobody saw how.'))}`)).join(''))}${
  archPart(Tx('In the village'),(home.length?home:[Tx('Snow. Nothing else to report.')]).map(line).join(''))}</div>`; }

/* ---- a foe ---- */
/** Where it may be met, only as far as the village has got: camps of the road, places already found. */
function foeHaunts(k){ const best=pathBest(),R=TUNE.exterior.regions,out=[];
 const camps=R.map((r,i)=>r.pool.includes(k)&&r.from<=best?`${r.from}${R[i+1]?'–'+(R[i+1].from-1):'+'}`:'').filter(Boolean);
 if(camps.length)out.push(Tx('Most often by the Mountain Road, Camps {x}.',{x:camps.join(', ')}));
 const lives=l=>[...Object.values(l.foes||(l.id==='estate'?[1,2,3].map(estateFoes):{})).flat(),
  ...l.missions.flatMap(id=>[missionById(id).foes||[],missionById(id).foeMix||[]].flat(2))].includes(k);
 const x=listAnd(questLocations().filter(lives).map(l=>l.n));
 if(x)out.push(out.length?Tx('Also here: {x}.',{x}):Tx('Off the road: {x}.',{x}));
 return out.join(' ')||Tx('Nobody can say for certain.'); }
/** How it behaves: its big attack, or that it has none. */
function foeWays(k){ return foeHabit({key:k})||(ENEMIES[k].boss||k==='alpha'?Tx('A small sign under its name says what it does next.')
 :Tx('It never casts a shadow: no big attack to wait for.')); }
/** What helps against its big attack ('' = it has none). */
function foeAnswer(k){ return {wind:WIND_ALL.includes(k)?Tx('When its shadow falls, heal and block, or stun it.')
  :Tx('When its shadow falls, step back or block, or stun it.'),
 hunt:Tx('When its shadow falls, heal the hero it wants, let a guard catch the blow, or stun it.'),
 dread:Tx('When its shadow falls, calm the hero it wants, let a guard catch the blow, or stun it.'),
 drag:Tx('When its shadow falls, let a guard catch the blow, or stun it.')}[FOE_KIND[k]]||''; }
/** One attack as a card. The dots stand as the lines do in a fight: our ranks 4·3·2·1, then its ranks 1·2·3·4. */
function foeSkillHTML(sk,st){ const on=ranks=>r=>ranks.includes(r)?'on':'',hit=skillDmg(sk,st);
 const to=Array.isArray(sk.to)?rankMarks(on(sk.to),{say:Tx('Hits our rank {x}',{x:sk.to.join(', ')})})
  :`<span class="rk-word">${Tx('Whole party')}</span>`;
 return `<div class="hp-skill lock"><div class="hs-top"><b>${sk.n}</b></div><span class="rk-line">${to}<span class="rk-sep">‹</span>${
  rankMarks(on(sk.from),{foe:true,say:Tx('Usable from its rank {x}',{x:sk.from.join(', ')})})}</span>
  <span class="hs-rules">${[hit?Tx('{x} damage',{x:hit[0]+'–'+hit[1]}):'',...skillFacts(sk,st)].filter(Boolean).join(' · ')
  }</span></div>`; }
function archFoeHTML(k){ const e=ENEMIES[k],f=bookData().foes[k],st={dmg:e.dmg,dmgPct:0,healPct:0},hit=hitRange(st);
 const head=archHead(e.name,e.gloss||'',`<img class="arch-fig" src="${e.img}" alt="">`,`<span class="small">${
  Tx('First met in week {week}',{week:f.w})} · ${Txn(f.n,'{n} slain','{n} slain')}</span>`);
 if(!bookHas('foe',k))return head+archShut(k,[Tx('how it fights and what helps against it'),
  Tx('its attacks: from where, at whom, how hard'),Tx('its numbers, and where it lives')]);
 const row=(t,x)=>x?`<div class="arch-fact"><b>${t}</b><span>${x}</span></div>`:'';
 return `${head}${archTiles([[Tx('HP'),e.hp],[Tx('Damage'),`${hit[0]}–${hit[1]}`],[Tx('Speed'),e.spd],[Tx('Dodge'),e.dodge],
   [Tx('Protection'),e.prot+'%'],[Tx('Resists stuns'),(e.stunRes||0)+'%']],'six')}
  <p class="small arch-hint">${Tx('Its numbers when it is weakest. HP and damage grow the further from the village you meet it.')}</p>
  ${row(Tx('Habit'),foeWays(k))}${row(Tx('What helps'),foeAnswer(k))}${row(Tx('Where'),foeHaunts(k))}
  <h4 class="arch-h">${Tx('Attacks')}</h4><p class="small arch-hint">${Tx('Dots: your ranks 4·3·2·1 ‹ its ranks 1·2·3·4.')}</p>
  <div class="hs-grid">${e.skills.map(sk=>foeSkillHTML(sk,st)).join('')}</div>`; }

/* ---- the window ---- */
/** Upright phones: on an open page the foot has the arrows and the way back to the list, as in the Roster. */
function archFoot(){ return !UI.archOpen?''
 :rosFoot({label:archFoes()?Tx('All foes'):Tx('All weeks'),act:'archiveBack'},archIds().length,'archiveStep',archSays()); }
function archiveDialog(){ const b=bookData(),sel=archSel(),ids=archIds();
 const key=`${archWhat()}:${sel===undefined?'':sel}`,old=$('#modal-root .arch');
 if(sel===undefined)UI.archOpen=false;
 const same=!!old&&old.dataset.page===key,tab=!!old&&old.dataset.page.split(':')[0]===archWhat();
 const ls=tab?old.querySelector('.ros-list').scrollTop:0,ds=same?old.querySelector('.ros-detail').scrollTop:0;
 const anim=!same||old.classList.contains('open')!==!!UI.archOpen,read=ids.filter(id=>bookHas(archWhat(),id)).length;
 const cls=(UI.archOpen?' open':'')+(sel===undefined?' none':'')+(anim?' ros-anim':'');
 modal(`<div class="vmodal ros arch${cls}" data-vh="archive" data-page="${key}">
  ${uiHead(vBuildOf('archive').n,{art:vHouseImg('archive'),more:pgChips([ids.length?Tx('{n}/{all} read',{n:read,all:ids.length}):''])})}
  <div class="ros-split">${archList(sel)}<section class="ros-detail">${sel===undefined?`<p class="narrator pg-empty">${archFoes()
    ?Tx('“No party has met a foe yet. I have sharpened the quill.”'):Tx('“The first page is still wet. Come back next week.”')}</p>`
   :archFoes()?archFoeHTML(sel):archWeekHTML(sel)}</section></div>${archFoot()}</div>`);
 const n=$('#modal-root .arch'); if(!n)return; if(n.querySelector('.way-land'))wayPaint();
 const list=n.querySelector('.ros-list'); list.scrollTop=ls; n.querySelector('.ros-detail').scrollTop=ds;
 if(!same){ const r=list.querySelector('.sel'); if(r)r.scrollIntoView({block:'nearest'}); } }
/** Open a page from the list (a phone turns to it). */
function archivePick(id,quiet){ UI.archWalk=false; if(!quiet)sfxPlay('page'); if(archFoes())UI.archFoe=id; else UI.archWeek=+id;
 UI.archOpen=true; archiveDialog(); }
function archiveBack(){ SFX.click(); UI.archOpen=false; archiveDialog(); }
function archiveTab(id){ SFX.click(); UI.archTab=id; UI.archOpen=false; archiveDialog(); }
/** The page before (-1) or after (+1) this one in the list, wrapping around. */
function archiveStep(d){ const ids=archIds(),i=ids.indexOf(archSel());
 if(ids.length>1)archivePick(ids[(i+(+d||1)+ids.length)%ids.length]); }
/** Pay for the open page: the purse shows it and the page opens. */
function archiveBuy(id){ const what=archWhat(); if(!bookBuy(what,what==='page'?+id:id))return;
 archivePick(id,true); sfxPlay('page'); SFX.coin(); save(); popRes('gold'); render(); }
/** The house on the map was tapped: the list first, at the latest page. */
function archiveFresh(){ UI.archOpen=false; UI.archFights=0; UI.archWalk=false; archHave.w=0; UI.archWeek=undefined;
 UI.archTab=UI.archTab||'weeks'; }
registerFns({archivePick,archiveBack,archiveTab,archiveStep,archiveBuy,archiveFights});
