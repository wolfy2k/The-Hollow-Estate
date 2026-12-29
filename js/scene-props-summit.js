/* The Hollow Estate · js/scene-props-summit.js
   What the party meets on the Summit: the seven curios (the weather cross beacon, the horn sledge, the travellers' cairn, the herbs
   under the snow, the surveyor's iron box, the hay rack, the wayside shrine), the weather hut with its strongbox, the hermit's shelter
   (rest), the summit cross and Krakonoš's seat. Painted pictures (sheet `summit`, docs/ROOM-ART.md) on their ground point (x,y);
   fire, light, ribbons and the vane are drawn live.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** A find of the summit, or a part of one. */
const sumPart=(ctx,name,x,y)=>propPic(ctx,'summit',name,x,y);
/* ---- curios ---- */
/** The weather cross, its fire basket on a tripod beside it: cold under snow until lit (spent = lit), then it burns
 *  for the rest of the run. */
function propBeacon(ctx,t,x,y,spent){ sumPart(ctx,'beacon',x,y);
 if(spent)campFireArt(ctx,t,x-52,y-126,1.3); else sumPart(ctx,'beacon.cold',x,y);
 extSnowBase(ctx,x+2,y+6,104,14); extGlints(ctx,t,x,y,[[6,-232,.2],[74,-230,.6],[36,-294,.9]]); }
/** A horn sledge (rohačky, the Krkonoše hay sledge), its load lashed under a tarp; dug out, the tarp is thrown back. */
function propSledge(ctx,t,x,y,spent){ sumPart(ctx,'sledge',x,y); sumPart(ctx,spent?'sledge.open':'sledge.load',x,y);
 extSnowBase(ctx,x-8,y+8,112,13); }
/** A cairn of travellers' stones, a couple of them carved with a cross. */
function propCairn(ctx,t,x,y){ sumPart(ctx,'cairn2',x,y); extSnowBase(ctx,x,y+6,74,12);
 extGlints(ctx,t,x,y,[[-8,-134,.2],[-22,-38,.6],[14,-96,.85]]); }
/** Bilberry and juniper that stay green under a bank of snow; dug, the bank lies open round them. */
function propHerbs(ctx,t,x,y,spent){ sumPart(ctx,spent?'herbs1':'herbs',x,y+4); }
/** A granite boundary stone with an iron box bolted to it; opened, the lid hangs down. */
function propIronBox(ctx,t,x,y,spent){ sumPart(ctx,'ironbox',x,y); sumPart(ctx,spent?'ironbox.open':'ironbox.shut',x,y);
 extSnowBase(ctx,x,y+7,62,13); }
/** The weather hut: a surveyors' plank cabin, a vane on its ridge. Its door stands open on the strongbox left there. */
function propWeatherHut(ctx,t,x,y,spent){ sumPart(ctx,'hut',x,y);
 ctx.save(); ctx.translate(x,0); ctx.scale(.8+.2*extSway(t,1.1),1); sumPart(ctx,'hut.vane',0,y); ctx.restore(); // it swings with the wind
 ctx.save(); ctx.translate(x,y-3); ctx.scale(.54,.54); propChest(ctx,0,0,t,spent); ctx.restore(); extSnowBase(ctx,x,y+9,118,13); }
/** A hunters' hay rack under a shingled gable, a salt trough below. */
function propEchoStone(ctx,t,x,y){ roomPiece(ctx,'summit','rack2',x,y,94); extSnowBase(ctx,x,y+6,110,13); }
/** A wayside shrine (boží muka); with oil in its lamp (spent) the niche glows. */
function propShrine(ctx,t,x,y,spent){ roomPiece(ctx,'summit','bozi',x,y,92); extSnowBase(ctx,x,y+6,56,13); if(!spent)return;
 const f=flameFlicker(t); ctx.save(); ctx.globalCompositeOperation='screen';
 softGlow(ctx,'0:255,190,100:1 .25:255,150,60:.4 1:255,130,40:0',x,y-184,60*f,60*f,.85); ctx.restore(); pFlame(ctx,t,x,y-172,.6,0,8); }

/* ---- rest and boss ---- */
/** The hermit's shelter: a horseshoe of drystone against the wind round a live fire. */
function propShelterFire(ctx,t,x,y){ sumPart(ctx,'windwall',x,y); for(const s of [-1,1])extSnowBase(ctx,x+s*106,y+6,31,11);
 ctx.save(); ctx.globalCompositeOperation='screen'; const f=.5*flameFlicker(t,1),R='0:255,158,76:1 1:255,130,50:0';
 softGlow(ctx,R,x,y-34,128,84,f); softGlow(ctx,R,x,y+8,130,20,f); ctx.restore(); // it lights the stones round it
 campFireArt(ctx,t,x,y-7,1.15); }
/** The summit cross, the goal of the climb, hung with what pilgrims left; the wind plays with the ribbons. */
function propSummitCross(ctx,t,x,y){ sumPart(ctx,'peak',x,y);
 ctx.save(); ctx.translate(x,y-262); ctx.transform(1,0,-(.1+.12*extSway(t,.4)),1,0,0); sumPart(ctx,'peak.ribbons',0,262); ctx.restore();
 extSnowBase(ctx,x,y+8,86,15); extGlints(ctx,t,x,y,[[-56,-266,.1],[58,-266,.5],[0,-346,.8],[20,-72,.3]]); }
/** A lightning-struck spruce, dead and split, a red rag tied to it: where Krakonoš waits. */
function propSeat(ctx,t,x,y){ sumPart(ctx,'ghost2',x+120,y-4); roomPiece(ctx,'summit','ghost',x-122,y-4,82); sumPart(ctx,'struck',x,y);
 extSnowBase(ctx,x-118,y+2,44,10); extSnowBase(ctx,x+118,y+2,48,10); extSnowBase(ctx,x,y+7,66,14); }
