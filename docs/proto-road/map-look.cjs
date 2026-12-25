const {chromium}=require('playwright');
const S=[['land',1,100,0,'1'],['land',1,60,1,'2'],['land',1,30,1,'3'],['land',1,0,1,'4'],['ink',1,100,0,'5'],['ink',1,60,1,'6']];
(async()=>{const b=await chromium.launch();const run=async([k,seed,t,d,n])=>{const p=await b.newPage({viewport:{width:412,height:860},deviceScaleFactor:2});p.on('pageerror',e=>console.log(n,e.message));
 await p.goto(`file:///home/user/The-Hollow-Estate/index.html?dev=1&seed=${process.env.SEED||8}&fixture=exterior&start=2`);await p.waitForFunction(()=>{try{return !!EXP&&!!scene()&&!scene().busy&&UI.screen==='expedition'}catch{return false}},{timeout:20000});await p.waitForTimeout(1200);
 await p.addScriptTag({path:'look.js'});await p.evaluate(async([k,t,d])=>{vSnowReady();villageCampArt();const i=new Image();i.src='assets/v-snow.webp';await i.decode().catch(()=>{});window.LKCAMP=new Image();LKCAMP.src='assets/v-camp.webp';await LKCAMP.decode();EXP.map.rooms.forEach(r=>{r.known=0});
  if(d){EXP.torch=t;for(let q=0;q<2;q++){const n=EXP.map.rooms[EXP.map.adj[EXP.room][0]];n.visited=true;n.cleared=true;n.parent=EXP.room;EXP.room=n.id;EXP.depth=n.depth;}EXP.map.rooms.forEach(r=>{r.known=0});}EXP.torch=t;updateHUD();toggleMap();await new Promise(r=>setTimeout(r,900));lookShow(k);},[k,t,d]);
 await p.waitForTimeout(700);await p.screenshot({path:`look${n}.png`,clip:{x:0,y:46,width:412,height:452}});await p.close();};
for(let i=0;i<S.length;i+=3)await Promise.all(S.slice(i,i+3).map(run));await b.close();})().catch(e=>{console.log(e);process.exit(1)})
