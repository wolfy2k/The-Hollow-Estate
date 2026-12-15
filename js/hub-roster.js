/* The Hollow Estate — Ještěd · js/hub-roster.js
   Village roster and stagecoach tabs, hero detail and upgrades of a hero.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function hubRoster(){ if(!G.roster.length)return `<div class="panel"><p>No heroes remain. The stagecoach, mercifully, still runs.</p>
  <button style="margin-top:10px" data-act="hubTab" data-a1="coach">Recruit</button></div>`;
 const sorted=[...G.roster].sort((a,b)=>UI.sort==='stress'?b.stress-a.stress
  :UI.sort==='level'?b.level-a.level||b.xp-a.xp:a.name.localeCompare(b.name));
 return `<div class="row" style="margin-bottom:10px"><span class="small">Sort:</span>
  ${[['stress','Most stressed'],['level','Resolve'],['name','Name']].map(([k,n])=>
   `<button class="ghost ${UI.sort===k?'sel':''}" data-act="setSort" data-a1="${k}">${n}</button>`).join('')}</div>
  <div class="grid roster-grid">${sorted.map(h=>heroCard(h,{act:'heroDetail',arg:h.id})).join('')}</div>
  <p class="small" style="margin-top:10px">Tap a hero to upgrade equipment, equip trinkets, or dismiss them.</p>`; }
function heroDetail(id){ const h=heroById(id); if(!h)return; SFX.click(); UI.selHero=id;
 const c=CLASSES[h.cls],st=heroStats(h);
 const upCost=l=>150+l*150, maxUp=2+G.upgrades.smith, maxSkill=2+G.upgrades.guild;
 // next-level preview: the same heroStats the game uses, on a copy one level higher
 const nx=(k)=>heroStats({...h,[k]:h[k]+1});
 const prev={weapon:()=>{const n=nx('weapon');return `DMG ${st.dmg[0]}–${st.dmg[1]} → ${n.dmg[0]}–${n.dmg[1]}`;},
  armor:()=>{const n=nx('armor');return `HP ${st.maxHp} → ${n.maxHp} · Dodge ${st.dodge} → ${n.dodge} · PROT ${st.prot}% → ${n.prot}%`;},
  skill:()=>{const n=nx('skill');return `Skill damage ${st.dmgPct>=0?'+':''}${st.dmgPct}% → ${n.dmgPct>=0?'+':''}${n.dmgPct}%`;}};
 const upRow=(label,lvl,max,fn,key)=>{ const cost=upCost(lvl),poor=G.gold<cost;
  return `<div class="up-row"><div class="row"><span style="min-width:150px">${label} <b style="color:#fff">${levelPips(lvl,max)}</b></span>
  ${lvl<max?`<div class="act"><button data-act="${fn}" data-a1="${h.id}" ${poor?'disabled':''}>Upgrade · ${cost} gold</button>${needText(poor?`Need ${cost}g`:'')}</div>`:`<div class="act"><button disabled>Maxed</button>${needText('Max level — upgrade the village to go further')}</div>`}</div>
  ${lvl<max?`<div class="small up-prev">Next: ${prev[key]()}</div>`:''}</div>`; };
 const trinketOpts=G.trinkets.map(tid=>{const t=TRINKETS.find(x=>x.id===tid);
  const worn=G.roster.some(x=>x.trinkets.includes(tid));
  let cmp='';
  if(!h.trinkets.includes(tid)&&h.trinkets.length){
   cmp=h.trinkets.map(eid=>{const e=TRINKETS.find(x=>x.id===eid);
    const keys=new Set([...Object.keys(t.mod),...Object.keys(e.mod)]);
    const diffs=[...keys].map(k=>{const d=(t.mod[k]||0)-(e.mod[k]||0);
     return d?`${d>0?'+':''}${d} ${k}`:null;}).filter(Boolean).join(', ');
    return `<div class="small" style="flex-basis:100%">vs ${e.n}: ${diffs||'no stat difference'}</div>`;}).join(''); }
  return `<div class="row"><span style="flex:1"><b style="color:#fff">${t.n}</b> <span class="small">${t.d}</span></span>${cmp}
   ${h.trinkets.includes(tid)?`<button data-act="unequipTrinket" data-a1="${h.id}" data-a2="${tid}">Unequip</button>`
    :worn?'<span class="small">worn by another</span>'
    :`<div class="act"><button data-act="equipTrinket"
     data-a1="${h.id}" data-a2="${tid}" ${h.trinkets.length>=2?'disabled':''}>Equip</button>${needText(h.trinkets.length>=2?'Both slots full — unequip one first':'')}</div>`}</div>`;}).join('');
 modal(`<div class="row" style="align-items:flex-start">${portraitHTML(h.cls,'big')}
  <div style="flex:1;min-width:220px"><h2>${esc(h.name)}</h2><div class="hcls">${c.name} · Resolve ${h.level} (XP ${h.xp})</div>
  <p class="small" style="margin:6px 0">${c.desc}</p>${bars(h)}<div>${heroTags(h)}</div>
  <p class="small" style="margin-top:8px">DMG ${st.dmg[0]}–${st.dmg[1]} · SPD ${st.spd} · Dodge ${st.dodge} · PROT ${st.prot}% · Crit ${st.crit}%</p></div></div>
  ${kitHTML(h)}
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Equipment & Training</h3>
  <div class="grid" style="gap:8px">
   ${upRow('Weapon',h.weapon,maxUp,'upWeapon','weapon')}
   ${upRow('Armour',h.armor,maxUp,'upArmor','armor')}
   ${upRow('Skill training',h.skill,maxSkill,'upSkill','skill')}</div>
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Trinkets (${h.trinkets.length}/2)</h3>
  ${G.trinkets.length?trinketOpts:'<p class="small">None owned. The manor provides, eventually.</p>'}
  <div class="row" style="margin-top:18px"><button data-act="closeModalRender">Close</button><span class="spacer"></span>
  <button class="ghost" data-act="dismissHero" data-a1="${h.id}">Dismiss Hero</button></div>`); }
/** Hero detail "Skills" block: the class's five skills, TUNE.combat.kitSize of them taken into combat. */
function kitHTML(h){ const c=CLASSES[h.cls],kit=heroKit(h),full=kit.length>=TUNE.combat.kitSize;
 const busy=!!(G.expedition&&G.expedition.party.includes(h.id));
 return `<h3 class="cz" style="color:var(--gold2);margin:16px 0 4px">Skills <span class="small">(${kit.length}/${TUNE.combat.kitSize} taken into combat)</span></h3>
  <p class="small" style="margin-bottom:6px">${busy?'On an expedition: the kit is locked until the party returns.':'Choose which skills this hero brings. Match them to the rank you march them in.'}</p>
  ${c.skills.map((s,i)=>{ const on=kit.includes(i),dis=busy||(on?kit.length<=1:full);
   const why=busy?'':on&&kit.length<=1?'Keep at least one skill':!on&&full?`Kit full — take one out first`:'';
   return `<div class="row kit-row${on?' on':''}"><div class="act"><button class="${on?'sel':'ghost'}" aria-pressed="${on}" data-act="toggleKit" data-a1="${h.id}" data-a2="${i}"
    aria-label="${on?'Take out':'Bring'} ${esc(s.n)}" ${dis?'disabled':''}>${on?'✓ In kit':'Bring'}</button>${needText(why)}</div>
    <span class="small" style="flex:1;min-width:200px"><b style="color:#fff">${s.n}</b> <span class="gold">[from ${s.from.join('/')} → ${Array.isArray(s.to)?s.to.join('/'):s.to}]</span> ${s.desc}</span></div>`; }).join('')}`; }
function toggleKit(id,i){ const h=heroById(id); if(!h||(G.expedition&&G.expedition.party.includes(id)))return;
 const kit=heroKit(h),n=+i,on=kit.includes(n);
 if(on&&kit.length<=1)return; if(!on&&kit.length>=TUNE.combat.kitSize)return;
 h.kit=on?kit.filter(x=>x!==n):[...kit,n].sort((a,b)=>a-b); SFX.click(); save(); heroDetail(id); }
/* The topbar sits behind the modal: re-render it too so the gold is current. */
function spentGold(){ popRes('gold'); render(); }
function upWeapon(id){const h=heroById(id),cost=150+h.weapon*150;if(G.gold<cost)return;G.gold-=cost;h.weapon++;SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]}’s weapon reaches level ${h.weapon}`);}
function upArmor(id){const h=heroById(id),cost=150+h.armor*150;if(G.gold<cost)return;G.gold-=cost;h.armor++;h.hp=Math.min(maxHp(h),h.hp+3);SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]}’s armour reaches level ${h.armor}`);}
function upSkill(id){const h=heroById(id),cost=150+h.skill*150;if(G.gold<cost)return;G.gold-=cost;h.skill++;SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]} trains to level ${h.skill}`);}
function equipTrinket(id,tid){const h=heroById(id);if(h.trinkets.length>=2)return;SFX.sparkle();h.trinkets.push(tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id);const t=TRINKETS.find(x=>x.id===tid);toast(`${h.name.split(' ')[0]} equips ${t?t.n:'a trinket'}`);}
function unequipTrinket(id,tid){const h=heroById(id);SFX.click();h.trinkets=h.trinkets.filter(x=>x!==tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id);}
function dismissHero(id){const h=heroById(id);
 confirmModal('Dismiss '+esc(h.name)+'? They will leave the village for good.',()=>{
 G.roster=G.roster.filter(x=>x.id!==id);SFX.creak();save();render();});}
function rosterLine(){ const names={};
 G.roster.forEach(h=>{ const n=CLASSES[h.cls].name; names[n]=(names[n]||0)+1; });
 const have=Object.entries(names).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
 const missing=Object.values(CLASSES).map(c=>c.name).filter(n=>!names[n]);
 return `Roster ${G.roster.length}/${rosterCap()}${have?': '+have:''}.${missing.length?' No '+missing.join(' or ')+' yet.':' Every class is represented.'}`; }
function hubCoach(){ const full=G.roster.length>=rosterCap();
 return `<div class="panel place-head" style="margin-bottom:14px"><img src="assets/place-coach.webp"
  alt="The stagecoach"><div><h3>Stagecoach Arrivals</h3>
  <p class="small">Recruiting is free. Keeping them alive is the expensive part.</p>
  <p class="small" style="margin-top:4px">${rosterLine()}</p></div></div>
  <div class="grid roster-grid">${G.coach.map((h,i)=>heroCard(h,{cond:['arrival','Arrival'],extra:`<p class="role-line">${roleLine(h.cls)}</p>
   <p class="small" style="margin-top:4px">${CLASSES[h.cls].desc}</p>
   <div class="act block" style="margin-top:10px"><button class="btn-block" data-act="recruit"
    data-a1="${i}" aria-label="Recruit ${esc(h.name)}, ${CLASSES[h.cls].name}" ${full?'disabled':''}>Recruit ${esc(h.name.split(' ')[0])}</button>
   ${needText(full?`Roster full (${G.roster.length}/${rosterCap()})`:'')}</div>`})).join('')||'<p class="panel">No arrivals this week.</p>'}</div>`; }
function recruit(i){ if(G.roster.length>=rosterCap())return; const h=G.coach.splice(i,1)[0];
 G.roster.push(h); SFX.bell(); save(); render(); toast(`${h.name.split(' ')[0]} joins the roster (${G.roster.length}/${rosterCap()})`); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({dismissHero, equipTrinket, heroDetail, recruit, toggleKit, unequipTrinket, upArmor, upSkill, upWeapon});
