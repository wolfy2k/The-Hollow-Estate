// Village growth: the Hamlet -> Village -> Town stage is visual only (docs/PLAN-VILLAGE-GROWTH.md).
/** The stage as a heading word (Notice Board). */
const VSTAGE_LABEL=[Tx('Hamlet'),Tx('Village'),Tx('Town')];
/** Announce a stage reached since the last check (once per stage, never on load: an old save takes its stage silently). */
function villageGrowthCheck(){ const s=villageStage();
 if(G.stageSeen===undefined){ G.stageSeen=s; return; }
 if(s<=G.stageSeen)return;
 G.stageSeen=s; SFX.bell(); toast(s===1?Tx('The hamlet has grown into a village.'):Tx('The village has grown into a town.')); }

/** Picture key of a house as shown now: '<id>-<n>' for the highest delivered level picture n <= its upgrade level, else the id.
    `back` = that many levels ago. A worksite has one picture. */
function vPicKey(id,back=0){ if(WORKSITES[id])return WORKSITES[id].img.slice(2);
 const b=vBuildOf(id),lv=b&&b.up?Math.min((G.upgrades[b.up]||0)-back,3):0;
 const n=Math.max(0,...(VLEVEL_ART[id]||[]).filter(l=>l<=lv)); return n?id+'-'+n:id; }
/** Asset name of the picture a house shows on the map and its page. */
function vHouseImg(id,back=0){ const k=vPicKey(id,back),b=vBuildOf(id); return b&&k===id?b.img:'v-'+k; }
/** Door and chimney positions: a level picture may override them (key '<id>-<n>'), else the house's own. */
function vDoorX(id){ return VDOOR_X[vPicKey(id)]??VDOOR_X[id]??.5; }
function vSmokeX(id){ return VSMOKE[vPicKey(id)]??VSMOKE[id]; }
/** A Hamlet torch: a wooden post, an iron basket and a flame; the same footprint as vLamp (js/village-art.js). */
function vTorch(c,x,y){
 c.fillStyle='rgba(196,216,238,.5)'; c.beginPath(); c.ellipse(x-.04,y+.01,.14,.055,0,0,6.283); c.fill();
 c.fillStyle='rgba(3,7,14,.46)'; c.beginPath(); c.ellipse(x+.07,y+.025,.2,.065,0,0,6.283); c.fill();
 const px=x-.055; c.lineCap='round'; c.strokeStyle='#060a12'; c.lineWidth=.062;
 c.beginPath(); c.moveTo(px,y); c.lineTo(px,y-.62); c.stroke();
 c.strokeStyle='#4a3422'; c.lineWidth=.04; c.beginPath(); c.moveTo(px,y); c.lineTo(px,y-.62); c.stroke();
 c.strokeStyle='rgba(222,238,254,.7)'; c.lineWidth=.012; c.beginPath(); c.moveTo(px-.014,y-.05); c.lineTo(px-.014,y-.6); c.stroke();
 vGlow(c,x,y-.74,.58,'255,170,80',VSTYLE.torchGlow);
 c.fillStyle='#161e2b'; c.strokeStyle='#060a12'; c.lineWidth=.018;
 c.beginPath(); c.moveTo(px-.09,y-.66); c.lineTo(px-.06,y-.57); c.lineTo(px+.06,y-.57); c.lineTo(px+.09,y-.66);
 c.closePath(); c.fill(); c.stroke();
 const fg=c.createRadialGradient(px,y-.73,0,px,y-.73,.13);
 fg.addColorStop(0,'#fff4c8'); fg.addColorStop(.5,'#ffa23c'); fg.addColorStop(1,'#c4561a');
 c.fillStyle=fg; c.beginPath(); c.moveTo(px-.075,y-.66); c.quadraticCurveTo(px-.085,y-.74,px-.01,y-.86);
 c.quadraticCurveTo(px+.02,y-.76,px+.075,y-.8); c.quadraticCurveTo(px+.1,y-.72,px+.075,y-.66); c.closePath(); c.fill(); }
