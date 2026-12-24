/* node cap.cjs still|video [kinds] : drives the scene clock by hand, so every frame is exact */
const {chromium}=require('playwright'),fs=require('fs');
const mode=process.argv[2],only=(process.argv[3]||'wind,hunt,dread,drag').split(','),port=process.argv[4]==='phone';
const K={wind:{q:'fixture=combat&mission=adit&enemies=hulk,leech,permonik',o:{foe:0,to:0,reach:[0,1],stun:1,say:'STUNNED'},m:'The <b class="foe">Bog Hulk</b> draws itself up. Something heavy is coming.'},
 hunt:{q:'fixture=exterior&depth=9&road=ambush&foes=wolf,ghoul,cert',o:{foe:0,to:2,guard:0,say:'GUARDED',eye:[-.42,.74]},m:'The <b class="foe">Stalker</b> has chosen. Its shadow is already there.'},
 dread:{q:'fixture=combat&mission=short&enemies=servant,doll,widow',o:{foe:2,to:1,say:'STANDS FIRM'},m:'The <b class="foe">Widow</b> casts no shadow. Look behind Milada.'},
 drag:{q:'fixture=combat&mission=pumps&enemies=miner,vodnik,permonik',o:{foe:1,to:2,stun:1,say:'STUNNED'},m:'Something cold closes round Eliška’s ankle.'}};
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
await Promise.all(only.map(async n=>{ const c=K[n],p=await b.newPage({viewport:port?{width:390,height:844}:{width:1280,height:800},deviceScaleFactor:mode==='still'?(port?2:1.5):1}); p.on('pageerror',e=>console.log(n,e.message));
 await p.goto('file://'+__dirname+'/index.html?dev=1&speed=4&seed=1&'+c.q); await p.waitForFunction('window.__fixtureReady',null,{timeout:40000}); await p.waitForTimeout(1200);
 await p.evaluate(o=>{ const s=scene(); cancelAnimationFrame(s.raf); s.raf=1; s.particles=[]; s.floaters=[]; EXP.combat.heroes.forEach(u=>{u.hero.stress=0;u.dispStress=0;u.dots={};u.buffs=[];});
  guideReset(); G.tut=new Proxy({}, {get:()=>true}); hideGuide(); narrRelease(); OMEN={...o,at:1.0,end:5.9}; const st=document.createElement('style'); st.textContent='#msg,#msg *{transition:none!important;animation:none!important}'; document.head.append(st); }, {...c.o,kind:n});
 const frame=(t,dt)=>p.evaluate(([t,dt,m])=>{ OT=t; if(m&&t>=2.3&&!window.__said){ window.__said=1; msgLine(m); MSG.line.until=Infinity; } { const e=document.querySelector('#msg'),z=x=>x<=0?0:x>=1?1:x*x*(3-2*x); if(e)e.style.opacity=z((t-2.3)/.7)*(1-z((t-6.0)/.6)); } drawScene(100+t,dt); },[t,dt,c.m]);
 const step=1/30,shots=mode==='still'?[+(process.env.T||(n==='hunt'?3.5:4.6))]:null; let i=0; if(mode==='video')fs.mkdirSync('fr/'+n,{recursive:true});
 for(let t=0;t<7.9;t+=step){ try{ await frame(t,step); }catch(e){ console.log(n,e.message.split('\n').slice(0,2).join(' ')); return; } if(mode==='video')await p.screenshot({path:`fr/${n}/${String(i++).padStart(4,'0')}.jpg`,type:'jpeg',quality:88}); else if(t>=shots[0]){ await p.waitForTimeout(250); await p.screenshot({path:`st-${n}${port?'-phone':''}.png`}); break; } } }));
await b.close();})();
