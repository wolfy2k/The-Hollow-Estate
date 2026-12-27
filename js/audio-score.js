/* The Hollow Estate · js/audio-score.js
   The music, written down: one waltz (D F A | Bb A | G E C# | D) that every place plays in its own way. Data only, played by
   js/audio-music.js. Notation and how to add a theme: docs/SOUND.md ("check" counts every bar).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* A bar is notes of so many steps: "D4:2 F4:2 A4:2 | Bb4:4 A4:2". "D3+A3:6" a chord, "." a rest, "!" loud, "?" soft, "%" the bar
   before again, ":6/12" goes on after 6 steps and rings for 12. Drums: x and o. */
const NOTE_AT=/** @type {Record<string,number>} */({C:0,D:2,E:4,F:5,G:7,A:9,B:11});
const noteMidi=s=>{ const m=/^([A-G])([#b]?)(\d)$/.exec(s); return m?NOTE_AT[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1):null; };
/* ---- Figures used again and again ---- */
/** The riff of a fight (12 steps, struck 3+3+2+2+2): it hammers one note and creeps down to it; and what the other side answers. */
const creep=(a,b,c,d)=>`!${a} . ?${a} ${a} . ?${a} !${b} . ${c} . !${d} .`;
const reply=(a,b)=>`. ${a} . . ${a} . . ?${b} . ${b} . ?${a}`;
/** The heavy steps of a boss (16 steps, struck 3+3+4+3+3), left and right. */
const stepL=(a,b)=>`!${a} . ?${a} ${a} . ?${a} ${a} . ?${a} . !${a} . ?${a} ${b} . ${b}`;
const stepR=(a,b)=>`. ${a} . . ${a} . . ${a} . !${a} . ${a} . . ${b} .`;
/** Up and down a chord (6 or 8 steps). */
const arp6=(a,b,c,d)=>`${a}:1/5 ?${b}:1/4 ${c}:1/4 ${d}:1/4 ?${c}:1/3 ?${b}:1/2`;
const arp8=(a,b,c,d,e)=>`${a}:1/7 ?${b}:1/5 ${c}:1/5 ?${d}:1/5 ${e}:1/5 ?${d}:1/4 ${c}:1/3 ?${b}:1/2`;
const phrases=(...a)=>a.join(' | ');
/** The drums under them, never in front: going, turning over, and the bar before something new. */
const BEAT='x . . ?x . . x . . . ?o .',BEAT2='x . . ?x . . x . ?o . ?x ?o',BEAT3='x . ?o ?x . ?o x . x . !x .';
const STORM='. o ?o . o ?o . o . o ?o o';
const STORM4='. o ?o . o ?o . o ?o . o ?o o . ?o o';
const STEP='x . . . . . ?x . . . x . . . ?o .',STEP2='x . . . . . ?x . . . x . . ?o ?x .',STEP3='x . . ?x . . x . . ?x x . !x . x .';

/** Theme: vol = loudness of the whole (measure it: npm run sound), bpm = beats a minute, sub = steps a beat, bar = steps a bar,
 *  form = the order of its sections, rest = seconds of silence after the form (null = never). P = its players: i instrument, v loudness,
 *  pan, wet = share of the reverb, p = how likely it joins in a section, when = only in this mood: 'dark' little light, 'danger'
 *  somebody is close to death, 'press1', 'press2' the fight goes on and on, 'calm' nobody fell last week. act = the share of its
 *  loudness a player keeps while a fight waits for the player's turn (musicHeat). S = the sections: a line of notes for each player;
 *  I = the opening: two bars that say at once where you are, played when you arrive from another place. */
const THEMES=/** @type {Record<string,any>} */({
 /* the title: the waltz as a memory, far away over the snow */
 title:{vol:.80,bpm:52,sub:2,bar:6,form:['A','C','B','C'],rest:[5,10],
  P:{box:{i:'box',v:.26,pan:.35,wet:1},horn:{i:'horn',v:.2,pan:-.3,wet:1},low:{i:'str',v:.19,wet:.6},choir:{i:'choir',v:.2,pan:-.1,
   wet:.9},toll:{i:'toll',v:.12,pan:.2,wet:1}},
  S:{I:{box:'D5:2 F5:2 A5:2 | !Bb5:4 A5:2',toll:'D3:6/18 | .:6',low:'D2+A2:6 | D2+Bb2:6',choir:'D4+A3:6 | D4+Bb3:6'},
   A:{toll:'D3:6/18 | .:6 | % | % | D3:6/18 | .:6 | % | %',
    box:'.:6 | .:6 | ?D5:2 .:4 | !Bb5:4 A5:2 | .:6 | .:6 | .:6 | G5:2 E5:2 C#5:2',
    low:'D2+A2:6 | .:6 | D2+Bb2:6 | D2+A2:6 | G2+D3:6 | D2+A2:6 | Bb2+F3:6 | A2+E3:6',
    choir:'.:6 | % | % | D4+A3:6 | D4+Bb3:6 | D4+A3:6 | F4+D4:6 | E4+C#4:6'},
   B:{horn:'D3:2 F3:2 A3:2 | Bb3:4 A3:2 | .:6 | .:6 | G3:2 E3:2 C#3:2 | D3:6 | .:6 | .:6',
    low:'Bb2+F3:6 | G2+D3:6 | Eb2+Bb2:6 | D2+A2:6 | A2+E3:6 | D2+A2:6 | C2+G2:6 | A2+E3:6',
    choir:'F4+D4:6 | D4+Bb3:6 | G4+Eb4:6 | F4+D4:6 | E4+C#4:6 | D4+A3:6 | E4+C4:6 | E4+C#4:6',
    box:'.:6 | .:6 | .:4 ?G5:2 | ?F5:6 | .:6 | .:6 | .:4 ?G5:2 | ?A5:6'},
   C:{low:'D2+A2:6 | .:6 | D2+Bb2:6 | .:6 | D2+A2:6 | .:6',choir:'D4:6 | .:6 | F4+Bb3:6 | .:6 | E4+A3:6 | .:6',
    box:'.:6 | .:2 ?A5:4 | .:6 | .:4 ?D5:2 | .:6 | .:6'}}},

 /* the village: smoke over the roofs, people humming behind the walls */
 village:{vol:.86,bpm:54,sub:2,bar:8,form:['A','C','B','C'],rest:[10,24],
  P:{low:{i:'str',v:.13,wet:.6},mid:{i:'str',v:.07,pan:.2,wet:.8},hum:{i:'choir',v:.2,pan:-.1,wet:.9},hand:{i:'lute',v:.27,
   pan:-.35,wet:.75},
   lead:{i:'viol',v:.17,pan:.35,wet:1,when:'calm'},toll:{i:'toll',v:.2,pan:.4,wet:1}},
  S:{I:{toll:'G3:8/16 | .:8 | %',low:'G2+D3:8 | Bb2+F3:8 | C3+G3:8',mid:'.:8 | D4:8 | G3:8',hum:'G4+D4:8 | Bb4+D4:8 | G4+E4:8',
    hand:'.:2 ?D4:2/6 ?A4:4/6 | .:8 | ?C3:2/8 ?G3:2/6 ?E4:4/8',lead:'.:8 | D5:4 C5:4 | Bb4:4 G4:4'},
   A:{low:'G2+D3:8 | .:8 | F2+C3:8 | C3+G3:8 | .:8 | Bb2+F3:8 | F2+C3:8 | G2+D3:8',
    mid:'.:8 | D4:8 | C4+A3:8 | .:8 | % | D4:8 | A3:8 | .:8',
    hum:'.:8 | Bb4+D4:8 | A4+C4:8 | G4+E4:8 | .:8 | F4+D4:8 | A4+C4:8 | G4+D4:8',
    hand:'G3:2/8 D4:2/6 A4:4/8 | .:8 | .:8 | C3:2/8 G3:2/6 E4:4/8 | .:8 | .:8 | .:4 ?C4:2/6 ?F4:2/6 | .:8',
    toll:'.:8 | % | % | % | G3:8/16 | .:8 | % | %'},
   B:{lead:'G4:4 Bb4:4 | D5:8 | E5:3 D5:1 C5:4 | .:8 | D5:4 C5:4 | Bb4:4 A4:4 | F4:4 A4:4 | G4:8',
    low:'G2+D3:8 | Bb2+F3:8 | C3+G3:8 | % | Bb2+F3:8 | G2+D3:8 | F2+C3:8 | G2+D3:8',
    mid:'.:8 | D4:8 | G3+E4:8 | .:8 | D4:8 | Bb3+D4:8 | A3+C4:8 | .:8',
    hum:'G4+D4:8 | F4+D4:8 | G4+E4:8 | % | F4+D4:8 | G4+D4:8 | A4+C4:8 | G4+D4:8',
    hand:'.:8 | % | % | C3:2/8 G3:2/6 E4:4/8 | .:8 | % | % | G3:2/8 D4:2/6 Bb4:4/8'},
   C:{low:'G2+D3:8 | .:8 | C3+G3:8 | .:8 | G2+D3:8 | .:8',hum:'G4+D4:8 | .:8 | G4+E4:8 | .:8 | A4+D4:8 | .:8',
    hand:'.:8 | .:2 ?D4:2/6 ?A4:4/6 | .:8 | .:4 ?G4:4/8 | .:8 | .:8',toll:'.:8 | % | G3:8/16 | .:8 | % | %'}}},

 /* the road: snow and distance; somebody plays, too far to say where */
 road:{vol:1.08,bpm:46,sub:2,bar:8,form:['A','C','B','C'],rest:[8,20],
  P:{low:{i:'str',v:.19,wet:.6},mid:{i:'str',v:.06,pan:-.3,wet:.9},call:{i:'flute',v:.23,pan:.4,wet:1},hum:{i:'choir',v:.14,pan:-.15,wet:1},
   gran:{i:'drum',v:.34,pan:-.3,wet:.9},fear:{i:'trem',v:.13,wet:.6,when:'dark'}},
  S:{I:{low:'D2+A2:8 | C2+G2:8 | Bb2+F3:8',hum:'.:8 | % | F4+D4:8',call:'A4:2 D5:6 | C5:2 A4:6 | .:8',
    gran:'x:8 | .:4 x:4 | .:8'},
   A:{low:'D2+A2:8 | .:8 | D2+Bb2:8 | % | C2+G2:8 | .:8 | D2+A2:8 | .:8',mid:'.:8 | A3+D4:8 | .:8 | F3+Bb3:8 | .:8 | E3+C4:8 | .:8 | %',
    hum:'.:8 | % | F4+D4:8 | % | E4+C4:8 | .:8 | D4+A3:8 | %',
    call:'.:8 | .:4 D4:2 F4:2 | A4:8 | .:8 | .:8 | .:2 G4:2 E4:4 | D4:8 | .:8',gran:'x:8 | .:8 | % | x:8 | .:4 x:4 | .:8 | % | x:8',
    fear:'.:8 | E4+Bb4:8 | .:8 | % | % | D#4+A4:8 | .:8 | %'},
   B:{low:'Bb2+F3:8 | .:8 | G2+D3:8 | D2+A2:8 | Eb2+Bb2:8 | % | A2+E3:8 | .:8',
    mid:'.:8 | A3+C4:8 | .:8 | % | G3+Eb4:8 | % | A3+C#4:8 | F3+A3:8',
    hum:'F4+D4:8 | C4+A3:8 | D4+Bb3:8 | .:8 | G4+Bb3:8 | % | E4+A3:8 | D4+A3:8',
    call:'.:8 | % | .:4 Bb4:4 | A4:8 | .:8 | .:4 ?G4:4 | ?E4:8 | .:8',
    gran:'x:8 | .:8 | % | x:8 | .:4 x:4 | .:8 | % | %',fear:'.:8 | % | E4+Bb4:8 | .:8 | % | % | D#4+A4:8 | .:8'},
   C:{low:'D2+A2:8 | .:8 | C2+G2:8 | D2+A2:8',hum:'.:8 | D4+A3:8 | E4+G3:8 | .:8',call:'.:8 | % | .:4 ?A4:4 | .:8',
    gran:'x:8 | .:8 | x:4 x:4 | .:8'}}},

 /* far up the road: the same walk, and something walks along */
 pass:{vol:.88,bpm:54,sub:2,bar:8,form:['A','B','A','C'],rest:[8,20],
  P:{horn:{i:'horn',v:.34,pan:.15,wet:.9},choir:{i:'choir',v:.24,pan:-.15,wet:.8},low:{i:'str',v:.22,wet:.5},hand:{i:'cimb',v:.2,
   pan:-.3,wet:.6},gran:{i:'drum',v:.3,wet:.5},fear:{i:'trem',v:.14,wet:.6,when:'dark'}},
  S:{I:{horn:'D3:2 Ab3:6 | .:4 ?Eb3:4',gran:'.:8 | !x:3 x:5',low:'D2+A2:8 | Eb2+Bb2:8',choir:'D4+F4:8 | Eb4+G4:8'},
   A:{horn:'D3:4 F3:4 | A3:8 | !Bb3:6 A3:2 | E3:8 | D3:4 F3:4 | Ab3:8 | G3:4 Eb3:4 | D3:8',
   low:'D2+A2:8 | % | D2+Bb2:8 | C#3+A2:8 | D2+A2:8 | F2+B2:8 | Eb2+Bb2:8 | D2+A2:8',
    gran:'x:8 | .:8 | x:8 | .:8 | x:8 | .:8 | x:4 x:4 | x:8',fear:'.:8 | E4+Bb4:8 | .:8 | % | % | D#4+A4:8 | .:8 | %'},
   B:{choir:'D4+A4:8 | D4+Bb4:8 | Eb4+G4:8 | D4+F4:8 | C4+E4:8 | C#4+E4:8',
    hand:'D4:1/6 ?A4 F4 ?D4 .:4 | D4:1/6 ?Bb4 G4 ?D4 .:4 | Eb4:1/6 ?Bb4 G4 ?Eb4 .:4 | D4:1/6 ?A4 F4 ?D4 .:4 | C4:1/6 ?G4 E4 ?C4 .:4 | '
    +'C#4:1/6 ?G4 E4 ?A3 .:4',
    low:'D2+A2:8 | G2+D3:8 | Eb2+Bb2:8 | D2+A2:8 | C2+G2:8 | A2+E3:8'},
   C:{low:'D2+A2:8 | Eb2+Bb2:8 | D2+A2:8 | E2+Bb2:8',gran:'x:8 | .:8 | x:8 | .:8'}}},

 /* by the fire: the waltz in the major, a few strings at a time, and the warmth around them */
 camp:{vol:1.13,bpm:52,sub:2,bar:6,form:['A','B','A'],rest:[12,24],
  P:{low:{i:'str',v:.17,wet:.6},mid:{i:'str',v:.13,pan:.2,wet:.8},hum:{i:'choir',v:.12,pan:-.1,wet:.9},tune:{i:'lute',v:.2,pan:.35,wet:.8},
   hand:{i:'lute',v:.17,pan:-.4,wet:.8}},
  S:{I:{low:'F2+C3:6 | Bb2+F3:6 | F2+C3:6',mid:'A3:6 | D4:6 | A3+C4:6',hum:'C4+A3:6 | D4+F3:6 | C4+A3:6',
    tune:'F4:1/6 A4:1/6 C5:2/6 ?A4:2/5 | G4:2/5 F4:4/9 | .:6'},
   A:{tune:'F4:2/6 A4:2/5 C5:2/6 | D5:4/6 C5:2/6 | .:6 | % | Bb4:2/5 G4:2/5 E4:2/5 | F4:6/9 | .:6 | %',
    low:'F2+C3:6 | Bb2+F3:6 | F2+C3:6 | .:6 | C3+G3:6 | F2+C3:6 | D2+A2:6 | .:6',
    mid:'.:6 | D4:6 | A3+C4:6 | % | Bb3+E4:6 | A3:6 | F3+D4:6 | .:6',
    hum:'.:6 | D4+F3:6 | C4+A3:6 | % | E4+G3:6 | C4+A3:6 | F4+A3:6 | %',
    hand:'.:6 | % | F2:2/6 C3:2/6 A3:2/6 | .:6 | % | % | D3:2/6 A3:2/6 E4:2/8 | .:6'},
   B:{low:'Bb2+F3:6 | F2+C3:6 | G2+D3:6 | D2+A2:6 | Bb2+F3:6 | F2+C3:6 | C3+G3:6 | %',
    mid:'D4:6 | A3:6 | Bb3:6 | F3:6 | D4:6 | A3+C4:6 | F3+C4:6 | E3+C4:6',
    hum:'F4+D4:6 | C4+A3:6 | D4+Bb3:6 | D4+A3:6 | F4+D4:6 | F4+C4:6 | F4+C4:6 | E4+C4:6',
    tune:'.:6 | .:4 A4:2/6 | .:6 | F4:2/6 A4:2/5 D5:2/6 | .:6 | C5:4/6 A4:2/5 | G4:6/9 | .:6',
    hand:'Bb2:2/6 F3:2/6 D4:2/8 | .:6 | G2:2/6 D3:2/6 Bb3:2/8 | .:6 | % | % | % | C3:2/6 G3:2/6 E4:2/8'}}},

 /* the manor: a music box somewhere upstairs still knows the waltz, most of it */
 estate:{vol:1.09,bpm:58,sub:2,bar:6,form:['A','C','B','C'],rest:[8,18],
  P:{box:{i:'box',v:.3,pan:.35,wet:.9},keys:{i:'harp',v:.24,pan:-.3,wet:.5},solo:{i:'viol',v:.26,pan:.1,wet:.7},low:{i:'str',v:.17,
   wet:.5},choir:{i:'choir',v:.17,pan:-.1,wet:.9},fear:{i:'trem',v:.14,wet:.6,when:'dark'}},
  S:{I:{keys:phrases(arp6('D3','A3','D4','F4'),arp6('D3','Ab3','D4','F4')),low:'D2+A2:6 | D2+Ab2:6',choir:'D4+A3:6 | D4+Ab3:6'},
   A:{box:'D5:2 F5:2 A5:2 | !Bb5:4 A5:2 | G5:2 E5:2 C#5:2 | D5:6 | .:6 | .:6 | .:2 A5:2 G#5:2 | A5:6',
   low:'D2+A2:6 | D2+Bb2:6 | A2+E3:6 | D2+A2:6 | D2+Ab2:6 | D2+A2:6 | E2+Bb2:6 | A2+E3:6',
    fear:'.:6 | % | % | % | E4+Bb4:6 | D#4+A4:6 | .:6 | %'},
   B:{keys:phrases(arp6('D3','A3','D4','F4'),arp6('D3','Bb3','D4','G4'),arp6('C#3','G3','Bb3','E4'),arp6('D3','A3','D4','F4'),arp6('Eb3',
    'Bb3','Eb4','G4'),arp6('D3','A3','D4','F4'),arp6('E3','Bb3','C#4','G4'),
     'A2:1/6 E3:1/5 A3:1/4 C#4:3'),solo:'A4:6 | G4:4 Bb4:2 | E4:6 | F4:4 A4:2 | Bb4:4 G4:2 | A4:4 F4:2 | E4:4 C#4:2 | E4:6',
    low:'D2+A2:6 | G2+D3:6 | A2+E3:6 | D2+A2:6 | Eb2+Bb2:6 | D2+A2:6 | E2+Bb2:6 | A2+E3:6'},
   C:{choir:'D4:6 | .:6 | Eb4+Bb3:6 | .:6 | D4+A3:6 | .:6',box:'.:6 | .:4 A5:2 | .:6 | .:2 ?Bb5:4 | .:6 | .:4 ?D5:2',
    low:'D2+A2:6 | .:6 | Eb2+Bb2:6 | .:6 | D2+A2:6 | .:6'}}},

 /* the drowned mine: strings struck in the dark, and the rock answers */
 mine:{vol:1.32,bpm:54,sub:2,bar:8,form:['A','C','B','C'],rest:[8,18],
  P:{cimb:{i:'cimb',v:.09,pan:-.25,wet:.9},far:{i:'cimb',v:.2,pan:.45,wet:1},low:{i:'str',v:.115,wet:.6},knock:{i:'drum',v:.24,pan:.3,
   wet:1,p:.7},choir:{i:'choir',v:.145,wet:1},fear:{i:'trem',v:.14,wet:.7,when:'dark'}},
  S:{I:{knock:'!o:2 o:2 ?o:4 | .:8',cimb:'.:3 E4:5/7 | F4:8',far:'.:6 ?B4:2 | .:4 ?C5:4',choir:'?E4+B3:8 | .:8',low:'E2+B2:8 | F2+C3:8'},
   A:{cimb:'E3:2/6 G3:2/6 B3:4/7 | !C4:6 B3:2/4 | A3:2/5 F3:2/5 D#3:4/6 | E3:8 | .:8 | G3:2/6 B3:2/6 D4:4/6 | C4:4/6 F3:4/6 | E3:8',
   low:'E2+B2:8 | .:8 | F2+C3:8 | E2+B2:8 | .:8 | G2+D3:8 | F2+C3:8 | E2+B2:8',
    far:'.:8 | .:8 | .:8 | .:4 ?G4:2 ?B4:2 | ?C5:4 ?B4:4 | .:8 | .:8 | .:8',
     knock:'x:8 | .:8 | x:4 o:2 o:2 | .:8 | x:8 | .:8 | x:4 o:2 o:2 | .:8',fear:'.:8 | A#3+E4:8 | .:8 | % | B3+F4:8 | .:8 | % | %'},
   B:{cimb:phrases(arp8('E3','B3','E4','G4','B4'),arp8('F3','C4','F4','A4','C5'),arp8('E3','B3','E4','G4','B4'),arp8('D3','A3','D4','F4',
    'A4'),arp8('C3','G3','C4','E4','G4'),arp8('E3','B3','E4','G4','B4')),
    choir:'E4+B3:8 | F4+C4:8 | E4+B3:8 | D4+A3:8 | E4+C4:8 | E4+B3:8',low:'E2+B2:8 | F2+C3:8 | .:8 | D2+A2:8 | C2+G2:8 | .:8'},
   C:{low:'E2+B2:8 | .:8 | F2+B2:8 | .:8',knock:'.:8 | o:3 o:3 x:2 | .:8 | o:2 o:2 x:4',far:'.:8 | .:8 | ?E5:2/6 ?D#5:6 | .:8'}}},

 /* the prisons: somebody taps the days on the bars, four strokes and one across, and hums the waltz to himself, in B */
 prison:{vol:1.2,bpm:50,sub:2,bar:8,form:['A','C','B','C'],rest:[8,18],
  P:{tap:{i:'iron',v:.21,pan:.4,wet:1},hum:{i:'choir',v:.115,pan:-.25,wet:.9},low:{i:'str',v:.14,wet:.6},gate:{i:'drum',v:.22,pan:-.4,
   wet:1,p:.7},fear:{i:'trem',v:.13,wet:.7,when:'dark'}},
  S:{I:{tap:'!o:1 o:1 o:1 o:1 !x:4 | .:8',low:'B2+F#3:8 | G2+D3:8',hum:'.:4 ?F#4:4 | D4+B3:8'},
   A:{tap:'o:2 o:2 o:2 o:2 | !x:8 | .:8 | % | ?o:2 ?o:2 .:4 | .:8 | % | %',
    hum:'.:8 | % | B3:2 D4:2 F#4:4 | G4:5 F#4:3 | .:8 | % | E4:3 C#4:2 A#3:3 | B3:8',
    low:'B2+F#3:8 | .:8 | B2+F#3:8 | G2+D3:8 | .:8 | E2+B2:8 | F#2+C#3:8 | B2+F#3:8',
    gate:'.:8 | % | % | % | x:8 | .:8 | % | %',fear:'.:8 | F3+B3:8 | .:8 | % | F3+B3:8 | .:8 | % | %'},
   B:{hum:'D4+B3:8 | D4+G3:8 | E4+C4:8 | C#4+A#3:8 | D4+B3:8 | .:8',low:'B2+F#3:8 | G2+D3:8 | C3+G3:8 | F#2+C#3:8 | .:8 | B2+F#3:8',
    tap:'.:8 | .:6 ?o:2 | .:8 | o:2 o:2 o:2 o:2 | !x:8 | .:8',gate:'.:8 | % | x:8 | .:8 | % | %'},
   C:{low:'B2+F#3:8 | .:8 | C3+F#3:8 | .:8',tap:'.:8 | o:2 o:2 .:4 | .:8 | .:4 ?o:4',hum:'.:8 | % | .:4 ?F#4:4 | .:8'}}},

 /* the summit: open sky, a horn, voices in the wind */
 summit:{vol:.74,bpm:50,sub:2,bar:8,form:['A','C','B','C'],rest:[6,16],
  P:{horn:{i:'horn',v:.36,pan:-.1,wet:1},choir:{i:'choir',v:.28,pan:.1,wet:1},low:{i:'str',v:.19,wet:.6},ice:{i:'box',v:.18,pan:.3,
   wet:1},gran:{i:'drum',v:.3,wet:.7},fear:{i:'trem',v:.13,wet:.7,when:'dark'}},
  S:{I:{choir:'E4+A4:8 | D4+G4:8',ice:'A5:2 E5:2 C6:4 | .:2 B5:6',low:'A2+E3:8 | G2+D3:8'},
   A:{horn:'A3:2 C4:2 E4:4 | !F4:6 E4:2 | .:8 | % | .:4 G4:4 | A4:6 G4:2 | .:8 | E4:8',
   low:'A2+E3:8 | F2+C3+A3:8 | E2+B2+G#3:8 | A2+E3:8 | C2+G2+E3:8 | F2+C3+A3:8 | G2+D3:8 | E2+B2:8',
    choir:'.:8 | % | E4+B3:8 | E4+A4:8 | E4+G4:8 | F4+A4:8 | D4+G4:8 | E4+G#4:8',gran:'x:8 | .:8 | x:8 | .:8 | x:8 | .:8 | x:8 | .:8',
     fear:'.:8 | % | Bb3+E4:8 | .:8 | % | % | A3+Eb4:8 | .:8'},
   B:{choir:'A3+E4:8 | A3+F4:8 | C4+E4:8 | B3+D4:8 | A3+C4:8 | G#3+B3:8 | A3+E4:8 | %',
    ice:'.:4 E5:2 A5:2 | .:4 F5:4 | .:2 E5:2 G5:4 | .:8 | .:4 C6:2 B5:2 | .:4 G#5:4 | A5:8 | .:8',
    low:'A2+E3:8 | F2+C3:8 | C2+G2:8 | G2+D3:8 | F2+C3:8 | E2+B2:8 | A2+E3:8 | %'},
   C:{low:'A2+E3:8 | % | Bb2+F3:8 | A2+E3:8',ice:'.:8 | .:4 ?E5:4 | .:8 | .:2 ?Bb5:2 ?A5:4'}}},

 /* a fight. It follows the turns (act: what is left of a player while the game waits for yours), and it closes in with the rounds
    (press1, press2) and with death near by (danger). A riff that creeps down, a horn, a fiddle, and a bass that climbs */
 battle:{vol:.64,bpm:112,sub:3,bar:12,form:['A','H','B','C','D'],rest:null,
  P:{riff:{i:'stac',v:.4,pan:-.75,wet:.6,act:.4},ans:{i:'stac',v:.44,pan:.8,wet:.6,act:.2},low:{i:'str',v:.27,wet:.8,hard:true,act:.7},
   deep:{i:'bass',v:.26,wet:.3,hard:true,act:.8},drum:{i:'drum',v:.36,wet:.55,act:.1},horn:{i:'horn',v:.24,pan:.45,wet:1,hard:true,act:.6},
   fiddle:{i:'viol',v:.15,pan:-.3,wet:1},choir:{i:'choir',v:.3,wet:.9,act:.6,when:'press1'},climb:{i:'choir',v:.3,wet:.9,act:.6},
   storm:{i:'drum',v:.26,pan:.3,wet:.6,act:0,when:'press2'},shiver:{i:'trem',v:.13,wet:.7,when:'press2'},
   toll:{i:'toll',v:.14,pan:-.3,wet:1},fear:{i:'trem',v:.17,pan:.1,wet:.5,when:'danger'}},
  S:{A:{riff:phrases(creep('D2','F2','E2','Eb2'),'%',creep('D2','A2','Ab2','F2'),creep('D2','F2','E2','Eb2'),creep('Bb1','Db2','C2','B1'),
     '%',creep('G2','Bb2','A2','Ab2'),creep('A2','C#3','C3','Bb2')),
    ans:phrases('.:12','.:12',reply('D3','F3'),'%',reply('D3','Bb2'),'%',reply('Bb2','D3'),reply('C#3','E3')),
    low:'D2+A2:12/24 | .:12 | D2+A2:12/24 | .:12 | F2+D3:12/24 | .:12 | G2+D3:12 | A2+E3:12',
    deep:'D2:12/24 | .:12 | D2:12/24 | .:12 | Bb1:12/24 | .:12 | G1:12 | A1:12',
    choir:'.:12 | .:12 | A3+D4:12/24 | .:12 | Bb3+D4:12/24 | .:12 | Bb3+D4:12 | A3+C#4:12',
    drum:phrases(BEAT,'%','%',BEAT2,BEAT,'%','%',BEAT3),storm:phrases('.:12','.:12',STORM,'%','%','%','%','%'),
    shiver:'D4+A4:12/24 | .:12 | D4+A4:12/24 | .:12 | D4+Bb4:12/24 | .:12 | D4+G4:12 | C#4+G4:12',
    fear:'A3+D4:12/24 | .:12 | A3+D4:12/24 | .:12 | Bb3+D4:12/24 | .:12 | Bb3+D4:12 | A3+C#4:12'},
   H:{horn:'A3:6 D4:6 | F4:9 E4:3 | D4:12/18 | .:12 | D4:6 F4:6 | E4:3 D4:9 | Bb3:6 D4:6 | C#4:12',
    riff:phrases(creep('D2','F2','E2','Eb2'),'%',creep('D2','A2','Ab2','F2'),creep('D2','F2','E2','Eb2'),creep('Bb1','Db2','C2','B1'),
     '%',creep('G2','Bb2','A2','Ab2'),creep('A2','C#3','C3','Bb2')),
    ans:phrases(reply('D3','F3'),'%','%','%',reply('D3','Bb2'),'%',reply('Bb2','D3'),reply('C#3','E3')),
    low:'D2+A2:12/24 | .:12 | D2+A2:12/24 | .:12 | F2+D3:12/24 | .:12 | G2+D3:12 | A2+E3:12',
    deep:'D2:12/24 | .:12 | D2:12/24 | .:12 | Bb1:12/24 | .:12 | G1:12 | A1:12',
    choir:'F3+D4:12/24 | .:12 | A3+D4:12/24 | .:12 | Bb3+D4:12/24 | .:12 | Bb3+D4:12 | A3+C#4:12',
    drum:phrases(BEAT,'%','%',BEAT2,BEAT,'%','%',BEAT3),storm:phrases(STORM,'%','%','%','%','%','%','%'),
    fear:'A3+D4:12/24 | .:12 | A3+D4:12/24 | .:12 | Bb3+D4:12/24 | .:12 | Bb3+D4:12 | A3+C#4:12'},
   B:{fiddle:'D5:3 Eb5:3 D5:3 Bb4:3 | G4:12 | A4:3 Bb4:3 A4:3 F4:3 | D4:12 | G4:3 Ab4:3 Bb4:3 G4:3 | Eb4:12 |'
     +' E4:3 G4:3 Bb4:3 A4:3 | C#5:12',
    riff:phrases(creep('G2','Bb2','A2','Ab2'),'%',creep('D2','F2','E2','Eb2'),'%',creep('Eb2','Gb2','F2','E2'),'%',
     creep('A2','C#3','C3','Bb2'),'%'),
    low:'G2+D3:12/24 | .:12 | D2+A2:12/24 | .:12 | Eb2+Bb2:12/24 | .:12 | A2+E3:12/24 | .:12',
    deep:'G1:12/24 | .:12 | D2:12/24 | .:12 | Eb2:12/24 | .:12 | A1:12/24 | .:12',
    choir:'Bb3+D4:12/24 | .:12 | A3+D4:12/24 | .:12 | Bb3+Eb4:12/24 | .:12 | C#4+E4:12/24 | .:12',
    drum:phrases(BEAT,BEAT2,BEAT,BEAT2,BEAT,BEAT2,BEAT,BEAT3),storm:phrases('.:12','.:12',STORM,'%',STORM,'%',STORM,'%'),
    fear:'Bb3+D4:12/24 | .:12 | A3+D4:12/24 | .:12 | Bb3+Eb4:12/24 | .:12 | G3+C#4:12/24 | .:12'},
   C:{riff:phrases(...['D2 F2 E2 Eb2','Eb2 Gb2 F2 E2','E2 G2 Gb2 F2','F2 Ab2 G2 Gb2','F#2 A2 Ab2 G2','G2 Bb2 A2 Ab2','G#2 B2 Bb2 A2',
     'A2 C#3 C3 Bb2'].map(c=>{ const [a,b,d,e]=c.split(' '); return creep(a,b,d,e); })),
    ans:phrases(reply('D3','F3'),reply('Eb3','Gb3'),reply('E3','G3'),reply('F3','Ab3'),reply('F#3','A3'),reply('G3','Bb3'),
     reply('G#3','B3'),reply('A3','C#4')),
    low:'D2+A2:12 | Eb2+Bb2:12 | E2+B2:12 | F2+C3:12 | F#2+C3:12 | G2+D3:12 | G#2+D3:12 | A2+E3:12',
    deep:'D2:12 | Eb2:12 | E2:12 | F2:12 | F#2:12 | G2:12 | G#2:12 | A2:12',
    climb:'A3+D4:12 | Bb3+Eb4:12 | B3+E4:12 | C4+F4:12 | C4+F#4:12 | D4+G4:12 | D4+G#4:12 | !E4+A4:12',
    drum:phrases(BEAT,'%',BEAT2,'%',BEAT2,'%',BEAT3,'%'),storm:phrases(STORM,'%','%','%','%','%','%','%'),
    fear:'A3+D4:12/24 | .:12 | B3+E4:12/24 | .:12 | C4+F#4:12/24 | .:12 | D4+G#4:12/24 | .:12'},
   D:{toll:'D3:12/36 | .:12 | .:12 | .:12',low:'D2+A2:12/24 | .:12 | D2+Ab2:12 | A2+E3:12',deep:'D2:12/24 | .:12 | D2:12 | A1:12',
    riff:phrases('.:12','.:12',creep('D2','F2','E2','Eb2'),creep('A2','C#3','C3','Bb2')),drum:phrases('x:12','.:12',BEAT,BEAT3),
    fear:'A3+D4:12/24 | .:12 | Ab3+D4:12 | A3+C#4:12'}}},

 /* a boss: an organ as wide as the hall, heavy steps, and the old chant of the day of wrath */
 boss:{vol:.55,bpm:94,sub:4,bar:16,form:['O','A','B','C'],rest:null,
  P:{organ:{i:'organ',v:.3,wet:.7,act:.7},low:{i:'str',v:.32,wet:.6,act:.8},horn:{i:'horn',v:.26,pan:.3,wet:.9,act:.6},
   choir:{i:'choir',v:.46,wet:.9,act:.75},
   left:{i:'stac',v:.36,pan:-.75,wet:.5,act:.4},right:{i:'stac',v:.33,pan:.75,wet:.5,act:.25},drum:{i:'drum',v:.31,wet:.65,act:.2},
   toll:{i:'toll',v:.24,pan:-.2,wet:1},dread:{i:'trem',v:.13,wet:.6},
   storm:{i:'drum',v:.24,pan:.3,wet:.7,act:0,when:'press2'},fear:{i:'trem',v:.17,wet:.4,when:'danger'}},
  S:{O:{organ:'!C2+G2+C3:16 | C2+Ab2+C3:16 | C2+G2+C3:16 | B1+F2+D3:16',toll:'!C3:16/32 | .:16 | C3:16/32 | .:16',
    left:phrases('.:16','.:16',stepL('C2','Db2'),stepL('B1','D2')),right:phrases('.:16','.:16',stepR('C2','G2'),stepR('B1','F2')),
    dread:'.:16 | C3+Ab3:16 | C3+G3:16 | B2+F3:16',
    drum:phrases('!x:16','!x:8 x:6 x:2',STEP,STEP3)},
   A:{organ:'C2+G2+Eb3:16 | C2+Ab2+Eb3:16 | B1+G2+D3:16 | C2+G2+C3:16 | Eb2+Bb2+G3:16 | Db2+Ab2+F3:16 | C2+Ab2+Eb3:16 | B1+G2+D3:16',
    left:phrases(stepL('C2','Eb2'),stepL('C2','Ab2'),stepL('B1','D2'),stepL('C2','Eb2'),stepL('Eb2','G2'),stepL('Db2','F2'),
     stepL('C2','Ab2'),stepL('B1','D2')),
    right:phrases(stepR('C2','G2'),stepR('C2','C3'),stepR('B1','G2'),stepR('C2','G2'),stepR('Eb2','Bb2'),stepR('Db2','Ab2'),
     stepR('C2','C3'),stepR('B1','F2')),
    horn:'C3:4 Eb3:4 G3:8 | !Ab3:12 G3:4 | .:16 | % | % | !Ab3:12 F3:4 | G3:4 Eb3:4 C3:8 | .:16',
    choir:'.:16 | % | F4+B3:16 | Eb4+C4:16 | G4+Bb3:16 | .:16 | % | D4+B3:16',
    drum:phrases(STEP,'%','%',STEP2,STEP,'%','%',STEP3),storm:phrases('.:16','.:16',STORM4,'%','.:16','.:16',STORM4,'%'),
    fear:'G3+C4:16 | % | % | % | % | % | % | F3+B3:16'},
   B:{choir:'!Eb4+Eb3:8 D4+D3:8 | Eb4+Eb3:8 C4+C3:8 | D4+D3:8 Bb3+Bb2:8 | C4+C3:16 | !Ab4+Ab3:8 G4+G3:8 | Ab4+Ab3:8 F4+F3:8 | '
     +'G4+G3:8 Eb4+Eb3:8 | F4+B3:16',
    organ:'C2+G2:16 | Ab2+Eb3:8 C2+G2:8 | G2+D3:16 | C2+G2+C3:16 | F2+C3:16 | Db2+Ab2:16 | Eb2+Bb2:8 C2+G2:8 | B1+G2+D3:16',
    low:'C2+G2:16 | Ab2+Eb3:8 C2+G2:8 | G2+D3:16 | C2+G2:16 | F2+C3:16 | Db2+Ab2:16 | Eb2+Bb2:8 C2+G2:8 | B1+G2:16',
    left:phrases(stepL('C2','Eb2'),stepL('C2','Ab2'),stepL('G2','Bb2'),stepL('C2','Eb2'),stepL('F2','Ab2'),stepL('Db2','F2'),
     stepL('C2','Eb2'),stepL('B1','D2')),
    right:phrases(stepR('C2','G2'),stepR('C2','Eb3'),stepR('G2','D3'),stepR('C2','G2'),stepR('F2','C3'),stepR('Db2','Ab2'),
     stepR('C2','G2'),stepR('B1','F2')),
    toll:'C3:16/32 | .:16 | G2:16 | .:16 | C3:16/32 | .:16 | % | G2:16',
    drum:phrases(STEP,'%','%',STEP2,STEP,'%',STEP2,STEP3),
    storm:phrases(STORM4,'%','.:16','%',STORM4,'%','.:16','%'),fear:'.:16 | % | % | % | G3+C4:16 | % | % | F3+B3:16'},
   C:{dread:'C3+G3:16 | C3+Ab3:16 | Db3+Ab3:16 | B2+F3:16',low:'C2+G2:16 | % | Db2+Ab2:16 | B1+F2:16',
    left:phrases(stepL('C2','Db2'),'%',stepL('Db2','F2'),stepL('B1','D2')),right:phrases('.:16',stepR('C2','Ab2'),stepR('Db2','Ab2'),
     stepR('B1','F2')),
    choir:'.:16 | % | F4+Db4:16 | !F4+D4+B3:16',horn:'.:16 | .:8 !Db4:8 | C4:16 | .:16',
    drum:phrases('x:16','%',STEP,STEP3)}}},

 /* the party is lost: once, then only the wind */
 elegy:{vol:.79,bpm:50,sub:2,bar:6,form:['A','B'],rest:[600,600],
  P:{solo:{i:'viol',v:.4,wet:.7},pad:{i:'str',v:.24,wet:.6},choir:{i:'choir',v:.26,wet:.9},toll:{i:'toll',v:.2,wet:.9}},
  S:{A:{toll:'D3:6 | .:6 | .:6 | .:6',choir:'D4+A3:6 | D4+Bb3:6 | C#4+G3:6 | D4+A3:6'},
   B:{solo:'D4:2 F4:2 A4:2 | D5:4 Bb4:2 | A4:2 G4:2 E4:2 | F4:4 D4:2 | G4:2 Bb4:2 D5:2 | A4:4 F4:2 | E4:2 G4:2 C#4:2 | D4:6',
    toll:'D3:6 | .:6 | % | % | % | % | % | D3:6',
    pad:'D3+A3+F4:6 | G2+D3+Bb3:6 | A2+E3+G3:6 | Bb2+F3+D4:6 | G2+D3+Bb3:6 | A2+F3+D4:6 | A2+E3+C#4:6 | D2+A2+D3:6'}}},

 /* a few bars at a turn of fate, laid over whatever plays (musicSting) */
 win:{vol:.71,bpm:104,sub:2,bar:8,form:['A'],rest:null,
  P:{horn:{i:'horn',v:.5,pan:.1,wet:.6},pad:{i:'str',v:.4,wet:.5},box:{i:'box',v:.3,pan:.2,
  wet:.7},drum:{i:'drum',v:.5,wet:.4}},
  S:{A:{horn:'D4:1 F4:1 E4:1 G4:1 !A4:4/10 | .:8',pad:'Bb2+F3+D4:2 C3+G3+E4:2 !D3+A3+F#4:4/11 | .:8',
   box:'.:4 A5:1/6 D6:1/6 F#6:1/6 A6:1/6 | .:8',drum:'!x . !x . !x . . . | .:8'}}},
 warn:{vol:.46,bpm:72,sub:2,bar:8,form:['A'],rest:null,
  P:{horn:{i:'horn',v:.5,wet:.6},pad:{i:'trem',v:.34,wet:.5},drum:{i:'drum',v:.6,wet:.5},
  toll:{i:'toll',v:.4,wet:.8}},
  S:{A:{horn:'!C3+G3:3 Db3+Ab3:5/7',pad:'C4+Db4+G4:8',drum:'!x . . !x . . . .',toll:'!C3:8/12'}}}});

/** A part as bars of {at, hold, notes (midi numbers, or 'x'/'o'), v}. Throws when a bar is not `bar` steps long. */
function scoreBars(text,bar){ const out=[];
 for(const b of text.split('|')){ const s=b.trim(); if(s==='%'){ out.push(out[out.length-1]); continue; }
  let at=0; const evs=[];
  for(const tok of s.split(/\s+/)){ const m=/^([!?]?)([^:]+?)(?::(\d+)(?:\/(\d+))?)?$/.exec(tok);
   if(!m)throw new Error('cannot read "'+tok+'"');
   const len=+(m[3]||1);
   if(m[2]!=='.'){ const notes=m[2].split('+').map(n=>/^[xo]$/.test(n)?n:noteMidi(n));
    if(notes.includes(null))throw new Error('no such note "'+tok+'"');
    evs.push({at,hold:+(m[4]||len),notes,v:m[1]==='!'?1.25:m[1]==='?'?.62:1}); }
   at+=len; }
  if(at!==bar)throw new Error('bar '+(out.length+1)+' has '+at+' of '+bar+' steps: "'+s+'"');
  out.push(evs); }
 return out; }
