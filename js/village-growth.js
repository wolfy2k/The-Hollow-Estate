// Village growth: the Hamlet -> Village -> Town stage is visual only (docs/PLAN-VILLAGE-GROWTH.md).
/** The stage as a heading word (Notice Board). */
const VSTAGE_LABEL=[Tx('Hamlet'),Tx('Village'),Tx('Town')];
/** Announce a stage reached since the last check (once per stage, never on load: an old save takes its stage silently). */
function villageGrowthCheck(){ const s=villageStage();
 if(G.stageSeen===undefined){ G.stageSeen=s; return; }
 if(s<=G.stageSeen)return;
 G.stageSeen=s; bookNote('stage',{n:s}); SFX.bell();
 toast(s===1?Tx('The hamlet has grown into a village.'):Tx('The village has grown into a town.')); }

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
/** A light by the lane: torches and fire baskets in turn in the Hamlet, later street lamps with the arm to either side. */
function vLight(c,d){ if(d.torch)return (d.v?vBrazier:vTorch)(c,d.x,d.y); if(!d.v)return vLamp(c,d.x,d.y);
 c.save(); c.translate(2*d.x,0); c.scale(-1,1); vLamp(c,d.x,d.y); c.restore(); }
