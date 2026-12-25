// Two pictures over the real map window: one stretch in five lights, and four different stretches
const {chromium}=require('playwright');
const PX=k=>k; let N,E;
function stretch(n,at,cross,turns,calm){const st=318/(n+1),X=d=>30+d*st,CY=112,SY=204;N={c1:[X(0),158,'⌂',0]};E=[];
 for(let d=1;d<=n;d++)N['s'+d]=[X(d),CY,calm[d-1]==='c'?'✦':'·',d];
 at.forEach(([d,t])=>N['f'+d]=[X(d),SY,'⚔'.repeat(t),d]); N.c2=[X(n+1),158,'⌂',n+1];
 E.push(['c1','s1'],['c1','f'+at[0][0]]);for(let d=1;d<n;d++)E.push(['s'+d,'s'+(d+1)]);E.push(['s'+n,'c2']);
 at.forEach(([d],i)=>E.push(['f'+d,at[i+1]?'f'+at[i+1][0]:'c2']));cross.forEach(c=>E.push(c));
 turns.forEach(([a,b,ic],i)=>{const up=a[0]==='s',x=(N[a][0]+N[b][0])/2;N['t'+i]=[x,up?44:272,ic,(N[a][3]+N[b][3])/2];E.push([a,'t'+i,1],['t'+i,b,1]);});}
const dist=from=>{const D={[from]:0},q=[from];while(q.length){const a=q.shift();for(const [x,y] of E)if(x===a&&D[y]==null){D[y]=D[a]+1;q.push(y);}}return D;};
function view(at,trail,see,read,uid){const D=dist(at),lit=k=>D[k]!=null&&(D[k]===0||(see>=0&&(D[k]===1||N[k][3]<=N[at][3]+see)));let svg='',btn='';const defs=[];let gi=0;
 for(const [a,b,side] of E){const [x1,y1]=N[a],[x2,y2]=N[b],w=trail.includes(a)&&trail.includes(b),d=D[a];if(!w&&(d==null||!lit(a)||(d>0&&read<2)))continue;
  const m=(x2-x1)*.5,p=`M${x1} ${y1}C${x1+m} ${y1} ${x2-m} ${y2} ${x2} ${y2}`;
  if(w){svg+=`<path d="${p}" fill="none" stroke="#8a7a56" stroke-width="4" stroke-linecap="round"/>`;continue;}
  const op=[.95,.62,.46,.4][Math.min(d,3)];let s=`stroke="#e8c36a" stroke-opacity="${op}"`;
  if(!lit(b)){const id='g'+uid+(gi++);defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset=".15" stop-color="#e8c36a" stop-opacity="${op*.7}"/><stop offset=".7" stop-color="#e8c36a" stop-opacity="0"/></linearGradient>`);s=`stroke="url(#${id})"`;}
  svg+=`<path d="${p}" fill="none" ${s} stroke-width="${d===0?4.5:3}" stroke-linecap="round" ${side?'stroke-dasharray="1 7"':''}/>`;}
 for(const k in N){const [x,y,ic]=N[k],here=k===at,v=trail.includes(k),d=D[k],far=!here&&!v&&!lit(k);if(far&&k!=='c2')continue;
  const r=here?20:d===1&&!far?19:15,t=here||v||far||read>1||ic==='⌂'?ic:ic[0]==='⚔'?'⚔':ic==='·'?'·':'✧';
  const st=here?'background:#e6d9b8;color:#15110c;border:2px solid #fff3d0;box-shadow:0 0 12px rgba(232,207,148,.35)':v?'background:#17130e;color:#8f8268;border:1.5px solid #6f6248':far?'background:#0e0d0c;color:#6f6650;border:1.5px dashed #4e4636':d===1?'background:#231b12;color:#f3e6c4;border:2px solid #e8c36a':'background:#19140e;color:#c9b88f;border:1.5px solid rgba(201,164,92,.55)';
  btn+=`<div style="position:absolute;left:${x-r}px;top:${y-r}px;width:${r*2}px;height:${r*2}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${t.length>2?8:t.length>1?10.5:here||d===1?16:13}px;letter-spacing:${t.length>1?'-1px':0};line-height:1;${st}">${t}</div>`;}
 return `<svg width="380" height="300" style="position:absolute;inset:0"><defs>${defs.join('')}</defs>${svg}</svg>${btn}`;}
const A=()=>stretch(5,[[2,2],[4,1]],[['s2','f4'],['f2','s3'],['f4','s5']],[['s3','s4','◆'],['f2','f4','☾']],'c.c.c');
const L=[['Radiant · plné světlo','Asi čtyři zastávky dopředu, se vším.',4,2,95],['Bright · jasno','Dvě zastávky dopředu, se vším.',2,2,60],['Dim · šero','Jen nejbližší zastávky. Dál se cesty ztrácejí.',0,2,35],['Flickering · skoro tma','Nejbližší zastávky, jen druh: boj, něco se leskne, nebo cesta.',0,1,12],['Pitch Black · tma','Jen to, že odtud vedou dvě cesty.',-1,0,0]];
const S=[['Klidná obchůzka proti jednomu velkému boji',()=>stretch(5,[[3,2]],[['s1','f3'],['f3','s4']],[['s2','s3','◆']],'c.cc.')],['Krátký úsek, cesty se křižují',()=>stretch(4,[[2,1],[4,1]],[['f2','s3'],['s2','f4']],[],'.c.c')],['Dlouhý úsek, dvě odbočky',()=>stretch(6,[[2,1],[5,3]],[['s3','f5'],['f2','s3']],[['s4','s5','☾'],['f2','f5','◆']],'c.c..c')],['Dvě téměř oddělené cesty',()=>stretch(5,[[3,1],[5,1]],[['f3','s4']],[['f3','f5','☾']],'.c.c.')]];
(async()=>{const b=await chromium.launch();
 async function sheet(rows,out,leg,ch){const shots=[];
  await Promise.all([0,1].map(async w=>{const p=await b.newPage({viewport:{width:412,height:860},deviceScaleFactor:2});
   await p.goto('file:///home/user/The-Hollow-Estate/index.html?dev=1&seed=3&fixture=exterior&freeze=1');await p.waitForFunction(()=>{try{return !!EXP&&!!scene()&&!scene().busy}catch{return false}},{timeout:20000});await p.waitForTimeout(1000);await p.evaluate(()=>toggleMap());
   for(let i=w;i<rows.length;i+=2){await p.evaluate(([h,t])=>{EXP.torch=t;updateHUD();const w=document.querySelector('.map-wrap');w.style.cssText='position:relative;width:380px;height:300px;margin:0 auto';w.innerHTML=h;document.querySelector('.map-intro').style.display='none';},[rows[i][2],rows[i][3]]);
    await p.waitForTimeout(500);shots[i]=[ch.bar?(await p.screenshot({clip:{x:0,y:46,width:412,height:49}})).toString('base64'):'',(await p.screenshot({clip:{x:0,y:150,width:412,height:ch.h}})).toString('base64')];}
   await p.close();}));
  const p=await b.newPage({viewport:{width:460,height:900},deviceScaleFactor:2});
  await p.setContent(`<body style="margin:0;background:#1b1a18;color:#eadfc4;font-family:Georgia,serif;padding:18px 24px 6px">${rows.map((v,i)=>`<h3 style="margin:0 0 2px;font-size:18px">${v[0]}</h3>${v[1]?`<p style="margin:0 0 8px;font-size:15px;color:#b9ae94">${v[1]}</p>`:'<div style="height:6px"></div>'}<div style="margin-bottom:20px">${shots[i].filter(Boolean).map(s=>`<img src="data:image/png;base64,${s}" style="width:412px;display:block">`).join('')}</div>`).join('')}<p style="font-size:15px;color:#b9ae94;margin:0 0 12px">${leg}</p></body>`);
  await p.screenshot({path:out,fullPage:true});}
 const lr=L.map(([t,d,see,read,torch],i)=>{A();return [t,d,view('c1',['c1'],see,read,'l'+i),torch];});
 const sr=S.map(([t,f],i)=>{f();return [t,'',view('c1',['c1'],9,2,'s'+i),95];});
 const leg='✦ nález &nbsp; ⚔ boj &nbsp; ◆ skrýš &nbsp; ☾ přístřešek &nbsp; ⌂ tábor<br>Tečkovaná čára = odbočka';
 await sheet(lr,'mapa-a-lucerna.png',leg.replace('⌂ tábor','⌂ tábor<br>✧ něco se leskne'),{bar:1,h:304});await sheet(sr,'ruzne-cesty.png','Tady je pro přehled vidět všechno, ve hře bys konec neviděl.<br>'+leg,{bar:0,h:304});await b.close();})().catch(e=>{console.log(e);process.exit(1)});
