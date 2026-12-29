/* The Hollow Estate · js/data-room-art.js
   Where each painted thing of the estate lies on its sheet (assets/r-<sheet>.webp). Written by dev/blender/build.py: never by hand.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** By sheet: px = picture px per unit (a unit is 100 px of the stage), at = by name [x, y, w, h, and the thing's own origin in it:
 *  its middle, where it meets the floor]. @type {Record<string,{px:number,at:Record<string,number[]>}>} */
const ROOM_ART={
 chest:{px:200,at:{
  shut:[0,0,336,283,172,238],full:[0,286,331,246,169,201],bare:[0,535,331,214,169,169],
  lidout:[0,950,336,157,172,238],lidin:[0,752,291,195,111,332]}},
 door:{px:200,at:{
  frame:[0,0,340,660,170,628],left:[343,0,132,569,130,574],right:[478,0,132,569,2,574]}},
 rooms:{px:160,at:{
  shelf:[0,0,283,494,142,483],shelf2:[286,0,283,494,142,483],rack:[1112,0,265,425,132.6,413.2],
  rack2:[844,0,265,428,132.6,416.2],grille:[1112,428,263,412,131.6,402.2],dresser:[572,0,269,447,134.4,434.8],
  hearth:[285,497,282,276,141.2,260],fire:[0,497,282,302,141.2,286],clock:[570,730,123,504,61.4,494.2],
  casks:[572,450,324,277,162.2,264.8],banner:[899,431,179,356,89.6,372],pegs:[696,952,237,153,119.6,330.4],
  coats:[285,776,143,283,72.2,274],heap:[0,1008,269,113,133.8,95.6],heap2:[936,1034,267,106,137.8,89.6],
  chair:[0,1124,194,117,77.6,110],table:[696,790,332,159,130.2,140.2],books:[696,1143,274,87,134.2,71.2],
  books2:[973,1143,275,86,141.2,70.2],lectern:[1241,843,135,206,71.2,194.4],sacks:[272,1062,235,112,94.6,95.6],
  crate:[197,1177,169,116,69.8,102.8],stool:[369,1177,85,108,42.4,100.2],bucket:[457,1177,75,87,37.2,79.8],
  candles:[431,776,112,271,56,261.2],sheet:[0,802,193,203,95,184.2],sheet2:[1031,843,207,188,105,169.2],
  barrel:[1251,1052,123,145,61.4,132]}}};
