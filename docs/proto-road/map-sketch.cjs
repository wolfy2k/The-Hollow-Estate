const {chromium}=require('playwright');
const X=d=>30+d*53,CY=118,SY=212,N={c1:[X(0),165,'⌂'],s1:[X(1),CY,'✦'],s2:[X(2),CY,'·'],s3:[X(3),CY,'✦'],s4:[X(4),CY,'·'],s5:[X(5),CY,'✦'],f2:[X(2),SY,'⚔⚔'],f4:[X(4),SY,'⚔'],d1:[X(3.5),48,'◆'],d2:[X(3),284,'☾'],c2:[X(6),165,'⌂']};
const E=[['c1','s1'],['c1','f2'],['s1','s2'],['s2','s3'],['s2','f4'],['s3','s4'],['s3','d1',1],['d1','s4',1],['s4','s5'],['s5','c2'],['f2','f4'],['f2','s3'],['f2','d2',1],['d2','f4',1],['f4','c2'],['f4','s5']];
// steps ahead of a stop; trail = walked
const dist=from=>{const D={[from]:0},q=[from];while(q.length){const a=q.shift();for(const [x,y] of E)if(x===a&&D[y]==null){D[y]=D[a]+1;q.push(y);}}return D;};
const col=k=>(N[k][0]-30)/53;
function view(at,trail,see,read){const D=dist(at),lit=k=>D[k]!=null&&(D[k]<=1||col(k)<=col(at)+see);let svg='',btn='';
 const defs=[];let gi=0;
 for(const [a,b,side] of E){const [x1,y1]=N[a],[x2,y2]=N[b],w=trail.includes(a)&&trail.includes(b),d=D[a];if(!w&&d==null)continue;
  const m=(x2-x1)*.5,p=`M${x1} ${y1}C${x1+m} ${y1} ${x2-m} ${y2} ${x2} ${y2}`;
  if(w){svg+=`<path d="${p}" fill="none" stroke="#8a7a56" stroke-width="4" stroke-linecap="round"/>`;continue;}
  if(!lit(a)||(d>0&&!read&&d>1))continue; const last=!lit(b),op=[.95,.62,.46,.36][Math.min(d,3)];
  let st=`stroke="#e8c36a" stroke-opacity="${op}"`;
  if(last){const id='g'+gi+++at;defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset=".15" stop-color="#e8c36a" stop-opacity="${op*.7}"/><stop offset=".75" stop-color="#e8c36a" stop-opacity="0"/></linearGradient>`);st=`stroke="url(#${id})"`;}
  svg+=`<path d="${p}" fill="none" ${st} stroke-width="${d===0?4.5:3}" stroke-linecap="round" ${side?'stroke-dasharray="1 7"':''}/>`;}
 for(const k in N){const [x,y,ic]=N[k],here=k===at,v=trail.includes(k),d=D[k];if(!here&&!v&&!lit(k)&&k!=='c2')continue;
  const far=!here&&!v&&!lit(k),r=here?21:d===1?20:15,un=!here&&!v&&!far&&!read;
  const st=here?'background:#e6d9b8;color:#15110c;border:2px solid #fff3d0;box-shadow:0 0 12px rgba(232,207,148,.35)':v?'background:#17130e;color:#8f8268;border:1.5px solid #6f6248':far?'background:#0e0d0c;color:#6f6650;border:1.5px dashed #4e4636':d===1?'background:#231b12;color:#f3e6c4;border:2px solid #e8c36a':'background:#19140e;color:#c9b88f;border:1.5px solid rgba(201,164,92,.55)';
  const t=un?'?':ic; btn+=`<div style="position:absolute;left:${x-r}px;top:${y-r}px;width:${r*2}px;height:${r*2}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${t.length>1?11:here||d===1?17:13}px;letter-spacing:${t.length>1?'-1px':0};line-height:1;${st}">${t}</div>`;}
 return `<svg width="380" height="312" style="position:absolute;inset:0"><defs>${defs.join('')}</defs>${svg}</svg>${btn}`;}
const V=[['1. Hodně světla, na začátku cesty','Vidíš většinu cesty i kam vedou odbočky, ale ne její konec.',view('c1',['c1'],4,1),100],
 ['2. Méně světla, po dvou zastávkách','Vidíš jen kousek před sebe.',view('s2',['c1','s1','s2'],2,1),60],
 ['3. Skoro tma, na stejném místě','Víš, že se cesta dělí, ale ne, co tam čeká.',view('s2',['c1','s1','s2'],0,0),12]];
(async()=>{const b=await chromium.launch(),shots=[];
 await Promise.all(V.map(async([,,h,t],i)=>{const p=await b.newPage({viewport:{width:412,height:860},deviceScaleFactor:2});
  await p.goto('file:///home/user/The-Hollow-Estate/index.html?dev=1&seed=3&fixture=exterior&freeze=1');await p.waitForFunction(()=>{try{return !!EXP&&!!scene()&&!scene().busy}catch{return false}},{timeout:20000});await p.waitForTimeout(1200);
  await p.evaluate(([h,t])=>{EXP.torch=t;updateHUD();toggleMap();const w=document.querySelector('.map-wrap');w.style.cssText='position:relative;width:380px;height:312px;margin:0 auto';w.innerHTML=h;document.querySelector('.map-intro').style.display='none';},[h,t]);
  await p.waitForTimeout(500);shots[i]=(await p.screenshot({clip:{x:0,y:46,width:412,height:432}})).toString('base64');await p.close();}));
 const p=await b.newPage({viewport:{width:460,height:900},deviceScaleFactor:2});
 await p.setContent(`<body style="margin:0;background:#1b1a18;color:#eadfc4;font-family:Georgia,serif;padding:20px 24px 8px">${V.map((v,i)=>`<h3 style="margin:0 0 3px;font-size:19px">${v[0]}</h3><p style="margin:0 0 9px;font-size:15px;color:#b9ae94">${v[1]}</p><img src="data:image/png;base64,${shots[i]}" style="width:412px;display:block;margin-bottom:22px">`).join('')}<p style="font-size:15px;color:#b9ae94;margin:0 0 12px">✦ nález &nbsp; ⚔ boj &nbsp; ◆ skrýš &nbsp; ☾ přístřešek &nbsp; ⌂ tábor<br>Tečkovaná čára = odbočka</p></body>`);
 await p.screenshot({path:'navrh-mapy.png',fullPage:true});await b.close();})().catch(e=>{console.log(e);process.exit(1)});
