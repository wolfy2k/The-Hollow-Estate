/* The Hollow Estate · js/data-narration.js
   Narrator lines, barks and non-repeating line picker.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const NARR={
 start:[
  'The estate has kept its table set for thirty winters. Tonight, you are expected.',
  'Snow, silence, and a house that remembers every footstep.',
  'Bring light. Bring nerve. Leave neither behind.',
  'The tower light turns above the ridge. Below it, another house keeps its own counsel.',
  'The gate closes with the soft finality of a ledger shutting.',
  'Four lanterns’ worth of courage, spent carefully, may yet buy the morning.'
 ],
 asleep:[
  'The staff is asleep on its feet. Nobody ever gave them leave to lie down.',
  'They sleep standing, as they were taught. One of them is still holding a tray.',
  'Slow breath, out of step. The night shift, thirty winters long.',
  'They dream of bells. Do not be the bell.'
 ],
 crit:[
  'A telling blow!',
  'The dark recoils — briefly.',
  'Precision, in a place that despises it.',
  'Steel finds the seam in the story.',
  'Even the portraits seem to approve.',
  'A blow the house will remember, and resent.'
 ],
 heroCritTaken:[
  'A grievous wound, and the mind frays with the flesh.',
  'Pain writes its own ledger.',
  'The estate’s hospitality, in full.',
  'Blood on the floorboards. The house takes note.'
 ],
 death:[
  'Another name for the churchyard ledger.',
  'The lantern dims. The house does not.',
  'Gone, as so many before. The snow keeps the secret.',
  'The village will ring the bell once, and mean it.',
  'What the estate takes, it keeps in good order.'
 ],
 afflict:[
  'The mind, that frail lantern, gutters.',
  'Reason abandons its post.',
  'Something in them now answers to the house.',
  'The frost gets in through the eyes first.'
 ],
 virtue:[
  'And yet — a spark refuses the dark.',
  'Resolve, kindled against all evidence.',
  'Some spines are made of sterner timber.',
  'The lantern flares. The dark blinks first.'
 ],
 victory:[
  'The house withdraws, for now. It is patient.',
  'Spoils in hand, souls intact enough to walk home.',
  'A room reclaimed. The estate will remember the insult.',
  'Quiet, of the kind that does not last.'
 ],
 done:[ // a quest finished (the summary); a boss, a rescue and the road have their own lines
  'Spoils in hand, souls intact enough to walk home.',
  'The task is done, and the lantern still burns. That is rarer than it sounds.',
  'They did what they were sent to do. The village will ask for more.'
 ],
 retreat:[
  'Discretion, too, is a kind of courage. The house disagrees.',
  'You leave by the door you entered. It watches you go.',
  'Out again, with whatever could be carried. That will do.',
  'The place keeps its secrets. You keep what is left of you.'
 ],
 boss:[
  'The Steward has kept this house for a century. He does not intend to retire.',
  'Every key in the estate turns at once.',
  'He has polished the silver for your arrival. All of it.',
  'Somewhere below, a bell counts the household. It counts you, too.'
 ],
 dd:[
  'Death’s Door — that thin, rattling threshold.',
  'One more blow may settle the account.',
  'The churchyard sexton looks up from his work.'
 ],
 room:[
  'The portraits have been rearranged. By whom?',
  'Frost on the inside of the glass. Breathing, somewhere.',
  'A place where warmth was once a habit.',
  'Dust, undisturbed for decades, in the shape of a recent argument.',
  'A child’s shoe by the skirting board. One shoe.',
  'The wallpaper pattern repeats. So does something else.'
 ],
 mineStart:[
  'The cage goes down for a long time. The rope above you does not move at all.',
  'Saint Barbara keeps the gate. She looks tired.',
  'Forty-one men went down on the last shift. The tally board says forty-two are still below.',
  'Silver built the estate. This is where they kept the bill.'
 ],
 mineRoom:[
  'Water stands ankle-deep and perfectly still. Then, one ring, from nowhere.',
  'Pick marks in the rock, fresh and patient, all from the other side.',
  'The props lean a little closer together than they did.',
  'A boot floats past. After a while, the other one.',
  'Three knocks. You count the party. Nobody knocked.'
 ],
 mineCrit:[
  'A telling blow!','The dark recoils — briefly.','Struck clean, like ore from a good seam.','The whole gallery rings with it.'
 ],
 mineHeroCritTaken:[
  'A grievous wound, and the mind frays with the flesh.','Blood in the water. It spreads a long way.','The mountain takes its share.'
 ],
 mineDeath:[
  'Another tag left out on the tally board.','The lamp rolls, gutters, and sinks.',
  'What the mine takes, it keeps below the water line.','The village will ring the bell once, and mean it.'
 ],
 mineAfflict:[
  'The mind, that frail lantern, gutters.','Something in them has started to count the drips.',
  'So much stone above. They have only now thought of it.'
 ],
 mineVictory:[
  'The knocking stops. It is only listening.','A gallery cleared. The water forgets them already.','Quiet, of the kind that does not last.'
 ],
 mineRetreat:[
  'Up, and up, and do not look at the rope.','Alive, wet, and laden enough. That will do.',
  'The mine keeps its shift. You have handed in your tags.'
 ],
 mineBoss:[
  'He was mine-master when there was a mine. The mountain kept him on.',
  'The wheel turns. Nothing turns it. He nods, as if you were late.',
  'He reads the names aloud. Yours are written in the same hand as all the others.'
 ],
 extStart:[
  'The village lanterns shrink behind the pines. Ahead, the Mountain Road climbs into white silence.',
  'Above the ridge, the tower’s beacon turns through the snow. Below it, the tracks divide.',
  'No walls out here — only spruce, wind, and signposts that point away from home.'
 ],
 extRoad:[
  'Wheel ruts vanish under fresh drift. Whatever passed here had no horses.',
  'The pines lean in as if listening for the lantern’s wick.',
  'Snow falls sideways across the signpost. The names on the boards are half-scoured.',
  'The tower’s light sweeps the high ridge and leaves the forest twice as dark.',
  'Fresh tracks cross the track ahead and end cleanly at a bare trunk.',
  'The cold out here is honest. The things walking in it are not.'
 ],
 extAmbush:[
  'Movement between the spruce trunks — the road closes in.',
  'Shapes step out of the drift before the lantern reaches them.',
  'The snowbank shifts. Something has been waiting by the verge.'
 ],
 extCamp:[
  'A camp at last: a fire kept alive, and the village carriage waiting with its lamp lit. The way home lies open.',
  'The post-road passes this clearing. Warm yourselves, take your spoils home — or press on up the ridge.',
  'Smoke curls from the ring of stones. Nothing hunts here; the road keeps its truce at the camp.'
 ],
 extFlare:[
  'A crimson star climbs above the pines. Somewhere below, the village bell answers.',
  'The flare burns bright against the mountain’s flank — a clean track back to the hearth.'
 ],
 extCrit:[
  'A telling blow!',
  'The dark recoils — briefly.',
  'Precision, in a place that despises it.',
  'Even the pines seem to approve.',
  'A blow the road will remember, and resent.'
 ],
 extHeroCritTaken:[
  'A grievous wound, and the mind frays with the flesh.',
  'Pain writes its own ledger.',
  'Blood on the frost. The road takes note.',
  'The ridge’s hospitality, in full.'
 ],
 extDeath:[
  'Another name for the churchyard ledger.',
  'Gone, as so many before. The snow keeps the secret.',
  'The village will ring the bell once, and mean it.',
  'What the road takes, the drift keeps in good order.'
 ],
 extAfflict:[
  'The mind, that frail lantern, gutters.',
  'Reason abandons its post.',
  'Something in them now answers to the mountain.',
  'The frost gets in through the eyes first.'
 ],
 extVictory:[
  'The road is quiet again. It is patient.',
  'Spoils in hand, souls intact enough to walk home.',
  'The crossroads yields. The ridge will remember the insult.',
  'Quiet, of the kind that does not last.'
 ],
 extStartCamp:[
  'The carriage lamp shrinks behind the pines. The road climbs on from here.',
  'Camp smoke behind you, white silence ahead. The ridge keeps its own counsel.',
  'From here the signposts point away from every home you know.'
 ],
 extCampHome:[
  'The carriage rolls home through the pines, spoils and souls aboard.',
  'Village lanterns ahead. The road lets you go — this time.',
  'Home by lamplight, with the ridge shrinking behind you.'
 ],
 extFlareHome:[
  'The flare’s crimson star fades; the village bell has already answered.',
  'A clean track back to the hearth, bought with fire.'
 ],
 extRetreat:[
  'Packs lightened in the snow, the party breaks back toward the village lights.',
  'You drop heavy coin into the drift and run for the treeline. Alive will do.'
 ]
};
const BARKS={
 crit:['“There!”','“For the village!”','“Stay down.”','“The light provides.”'],
 dd:['“Not… yet…”','“Hold the lantern… hold it…”','“I can hear the bell…”'],
 saved:['“I’m here. I’m still here.”','“Thank you. Thank you.”','“Not today, then.”'],
 flee:['“Run! Now!”','“Back — back!”']};
/** A location with its own lines (PLACES[].narr, e.g. 'mine') answers for the plain keys: room -> mineRoom. */
function narrKey(key){ const p=EXP&&!isExterior()?place().narr:'',k=p+key[0].toUpperCase()+key.slice(1); return p&&NARR[k]?k:key; }
/* Narrator lines never repeat within one expedition until the pool runs dry. */
function pickNarr(key){ key=narrKey(key); const pool=NARR[key]||NARR.room,sc=scene();
 sc.narrSeen=sc.narrSeen||{}; const seen=sc.narrSeen[key]=sc.narrSeen[key]||new Set();
 let fresh=pool.filter(l=>!seen.has(l));
 if(!fresh.length){seen.clear();fresh=pool;}
 const line=pick(fresh); seen.add(line); return line; }
