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
/** The triplets of the danse macabre (12 steps): root, third, fifth. */
const gallop=(a,b,c)=>`!${a} ?${a} ?${a} !${b} ?${a} ?${a} !${a} ?${a} ${b} !${c} ?${a} ${b}`;
/** The march of a boss (16 steps). */
const march=(a,b,c)=>`!${a} ?${a} ?${a} ${a} !${b} ?${a} ?${a} ${a} !${a} ?${a} ${b} ?${a} !${c} ?${b} ${a} ?${b}`;
/** Bass and two chords of a waltz (6 steps). */
const oompah=(b,c)=>`${b}:2/5 ?${c}:2 ?${c}:2`;
/** Up and down a chord (6 or 8 steps). */
const arp6=(a,b,c,d)=>`${a}:1/5 ?${b}:1/4 ${c}:1/4 ${d}:1/4 ?${c}:1/3 ?${b}:1/2`;
const arp8=(a,b,c,d,e)=>`${a}:1/7 ?${b}:1/5 ${c}:1/5 ?${d}:1/5 ${e}:1/5 ?${d}:1/4 ${c}:1/3 ?${b}:1/2`;
const phrases=(...a)=>a.join(' | ');
const WALTZ_PAD='D3+A3+F4:6 | Bb2+F3+D4:6 | A2+E3+C#4:6 | D3+A3+D4:6 | F2+C3+A3:6 | C3+G3+E4:6 | Bb2+F3+D4:6 | A2+E3+C#4:6 | '
 +'D3+A3+F4:6 | G2+D3+Bb3:6 | A2+E3+G3:6 | Bb2+F3+D4:6 | G2+D3+Bb3:6 | A2+F3+D4:6 | A2+E3+C#4:6 | D3+A3+D4:6';
const WALTZ_HAND=phrases(...[['D3','A3+D4'],['Bb2','F3+D4'],['A2','G3+C#4'],['D3','A3+D4'],['F2','C3+A3'],['C3','G3+E4'],['Bb2','F3+D4'],
 ['A2','E3+C#4'],
 ['D3','A3+F4'],['G2','D3+Bb3'],['A2','G3+C#4'],['Bb2','F3+D4'],['G2','D3+Bb3'],['A2','F3+D4'],['A2','G3+C#4']].map(([b,c])=>oompah(b,
  c)),'D3:2/6 A3:2/4 D4:2');
const GREEN_HAND=phrases(...['D3 A3 D4 F4','G2 D3 B3 D4','D3 A3 D4 F4','C3 G3 C4 E4','D3 A3 D4 F4','G2 D3 B3 D4','C3 G3 C4 E4',
 'D3 A3 D4 F4'].map(c=>{ const [a,b,d,e]=c.split(' '); return arp6(a,b,d,e); }));

/** Theme: vol = loudness of the whole (measure it: npm run sound), bpm = beats a minute, sub = steps a beat, bar = steps a bar,
 *  form = the order of its sections, rest = seconds of silence after the form (null = never). P = its players: i instrument, v loudness,
 *  pan, wet = share of the reverb, p = how likely it joins in a section, when = only in this mood: 'dark' little light, 'danger'
 *  somebody is close to death, 'calm' nobody fell last week. S = the sections: a line of notes for each player. */
const THEMES=/** @type {Record<string,any>} */({
 title:{vol:1.14,bpm:78,sub:2,bar:6,form:['A','B','A2'],rest:[4,8],
  P:{box:{i:'box',v:.5,pan:.12,wet:.5},hand:{i:'lute',v:.36,pan:-.25,wet:.3},pad:{i:'str',v:.3,wet:.5},choir:{i:'choir',v:.3,pan:.1,
   wet:.7},solo:{i:'viol',v:.36,pan:-.1,wet:.5}},
  S:{A:{box:'D5:2 F5:2 A5:2 | !Bb5:4 A5:2 | G5:2 E5:2 C#5:2 | D5:6 | F5:2 A5:2 C6:2 | G5:4 E5:2 | A5:2 F5:2 D5:2 | E5:6 | '
    +'D5:2 F5:2 A5:2 | !D6:4 Bb5:2 | A5:2 G5:2 E5:2 | F5:4 D5:2 | G5:2 Bb5:2 D6:2 | A5:4 F5:2 | E5:2 G5:2 C#5:2 | D5:6',hand:WALTZ_HAND},
   B:{solo:'D5:4 F5:2 | C5:4 A4:2 | Bb4:4 D5:2 | A4:6 | G4:4 Bb4:2 | F4:4 A4:2 | E4:4 G4:2 | C#4:4 E4:2',
    pad:'Bb2+F3+D4:6 | F2+C3+A3:6 | G2+D3+Bb3:6 | D3+A3+F4:6 | Eb3+Bb3+G4:6 | D3+A3+F4:6 | A2+E3+C#4:6 | A2+E3+G3:6',
    hand:phrases(arp6('Bb2','F3','D4','F4'),arp6('F2','C3','A3','C4'),arp6('G2','D3','Bb3','D4'),arp6('D3','A3','D4','F4'),arp6('Eb3',
     'Bb3','Eb4','G4'),
     arp6('D3','A3','D4','F4'),arp6('A2','E3','A3','C#4'),arp6('A2','G3','C#4','E4'))},
   A2:{box:'D5:2 F5:2 A5:2 | !Bb5:4 A5:2 | G5:2 E5:2 C#5:2 | D5:6 | F5:2 A5:2 C6:2 | G5:4 E5:2 | A5:2 F5:2 D5:2 | E5:6 | '
    +'D5:2 F5:2 A5:2 | !D6:4 Bb5:2 | A5:2 G5:2 E5:2 | F5:4 D5:2 | G5:2 Bb5:2 D6:2 | A5:4 F5:2 | E5:2 G5:2 C#5:2 | D5:6/9',
     hand:WALTZ_HAND,pad:WALTZ_PAD,
    choir:'A4:6 | Bb4:6 | G4:6 | F4:6 | A4:6 | G4:6 | F4:6 | E4:6 | F4:6 | G4:6 | E4:6 | F4:6 | D4:6 | F4:6 | E4:6 | D4:6'}}},

 /* the waltz in a warm mode, as people hum it at work */
 village:{vol:.89,bpm:62,sub:3,bar:6,form:['A','B','A2','C'],rest:[14,30],
  P:{lead:{i:'viol',v:.3,pan:.2,wet:.35,when:'calm'},reed:{i:'flute',v:.26,pan:-.15,wet:.45,p:.7},hand:{i:'lute',v:.42,pan:-.2,wet:.25},
   drone:{i:'gurdy',v:.11,pan:.3,wet:.3,when:'calm'},
   pad:{i:'str',v:.17,wet:.4},drum:{i:'drum',v:.16,wet:.2,p:.6,when:'calm'}},
  S:{A:{lead:'D4:2 F4 A4:3 | B4:2 A4 G4:3 | A4:2 G4 F4:2 G4 | E4:3 C4:3 | D4:2 F4 A4:3 | B4:2 C5 D5:3 | C5:2 A4 G4:2 E4 | D4:6',
    hand:GREEN_HAND,drone:'D3+A3:6/7 | % | % | . . . . . . | D3+A3:6/7 | % | . . . . . . | D3+A3:6',
    drum:'x . o x . o | % | % | x . o x o o | x . o x . o | % | % | x . . . . .'},
   B:{reed:'C5:2 A4 F4 G4 A4 | G4:2 E4 C4:3 | F4:2 E4 D4 E4 F4 | G4:3 B4:3 | C5:2 A4 C5:3 | D5:2 B4 G4:3 | A4:2 E4 F4 E4 C4 | D4:6',
    hand:phrases(arp6('F2','C3','A3','C4'),arp6('C3','G3','C4','E4'),arp6('D3','A3','D4','F4'),arp6('G2','D3','B3','D4'),arp6('F2','C3',
     'A3','C4'),arp6('G2','D3','B3','D4'),
     arp6('A2','E3','A3','C4'),arp6('D3','A3','D4','F4')),pad:'F3+C4:6 | E3+C4:6 | F3+D4:6 | D3+B3:6 | F3+C4:6 | G3+B3:6 | E3+C4:6 | '
      +'D3+A3:6'},
   A2:{lead:'A4:2 D5 F5:3 | D5:2 C5 B4:3 | A4:2 B4 C5:2 A4 | G4:3 E4:3 | F4:2 A4 D5:3 | E5:2 D5 B4:3 | C5:2 A4 G4:2 E4 | D4:6',
    reed:'D4:3 F4:3 | G4:3 D4:3 | F4:6 | E4:3 G4:3 | A4:3 F4:3 | G4:6 | E4:3 C4:3 | D4:6',
    hand:GREEN_HAND,drone:'D3+A3:6/7 | % | % | . . . . . . | D3+A3:6/7 | % | . . . . . . | D3+A3:6',
    drum:'x . o x . o | % | % | x . o x o o | x . o x . o | % | % | x . . . . .'},
   C:{hand:'D3:1/6 A3 D4 F4 A4:2 | G2:1/6 D3 B3 D4 G4:2 | F2:1/6 C3 A3 C4 F4:2 | C3:1/6 G3 C4 E4 G4:2 | D3:1/6 A3 D4 F4 A4:2 | '
    +'D3+A3+D4:6',pad:'A3+F4:6 | B3+G4:6 | A3+C4:6 | G3+E4:6 | A3+D4:6 | A3+D4:6'}}},

 /* walking: few notes, much air */
 road:{vol:.97,bpm:60,sub:2,bar:8,form:['A','C','B','C'],rest:[10,24],
  P:{call:{i:'flute',v:.32,pan:.25,wet:.8},solo:{i:'viol',v:.3,pan:-.2,wet:.6},hand:{i:'lute',v:.34,pan:-.25,wet:.35},low:{i:'str',
   v:.22,wet:.5},fear:{i:'trem',v:.12,wet:.6,when:'dark'}},
  S:{A:{call:'.:8 | D4:2 F4:2 A4:4 | !Bb4:3 A4:1 G4:4 | .:8 | E4:2 G4:2 A4:4 | C5:3 Bb4:1 A4:4 | G4:2 E4:2 D4:4 | .:8',
    hand:phrases(arp8('D3','A3','D4','E4','F4'),'%',arp8('G2','D3','Bb3','D4','G4'),arp8('D3','A3','D4','E4','F4'),arp8('C3','G3','C4',
     'D4','E4'),arp8('F2','C3','A3','C4','F4'),
     'C3 ?G3 C4 ?E4 D3 ?A3 D4 ?A3',arp8('D3','A3','D4','E4','F4')),
    low:'D2+A2:8 | % | D2+Bb2:8 | D2+A2:8 | C2+G2:8 | F2+C3:8 | C2+G2:4 D2+A2:4 | D2+A2:8',
     fear:'.:8 | A4+Bb4:8 | .:8 | .:8 | .:8 | G#4+A4:8 | .:8 | .:8'},
   B:{solo:'D5:6 C5:2 | C5:4 A4:4 | Bb4:6 A4:2 | A4:4 F4:4 | G4:6 F4:2 | F4:4 D4:4 | E4:4 C#4:4 | D4:8',
    low:'Bb2+F3+D4:8 | F2+C3+A3:8 | G2+D3+Bb3:8 | D3+A3+D4:8 | Eb3+Bb3:8 | Bb2+F3:8 | A2+E3:8 | D3+A3:8',
    hand:phrases(arp8('Bb2','F3','Bb3','D4','F4'),arp8('F2','C3','F3','A3','C4'),arp8('G2','D3','G3','Bb3','D4'),arp8('D3','A3','D4','E4',
     'F4'),arp8('Eb3','Bb3','Eb4','F4','G4'),
     arp8('Bb2','F3','Bb3','D4','F4'),arp8('A2','E3','A3','C#4','E4'),'D3:1/8 A3:1/7 D4:6'),
      fear:'.:8 | % | A4+Bb4:8 | .:8 | .:8 | % | G#4+A4:8 | .:8'},
   C:{hand:'D3:2/8 A3:2/6 E4:4 | .:8 | G2:2/8 D3:2/6 Bb3:4 | .:8 | D3:2/8 A3:2/6 F4:4 | .:8',
    low:'D2+A2:8 | % | G2+D3:8 | % | D2+A2:8 | %'}}},

 /* far up the road: the same walk, and something walks along */
 pass:{vol:.90,bpm:54,sub:2,bar:8,form:['A','B','A','C'],rest:[8,20],
  P:{horn:{i:'horn',v:.34,pan:.15,wet:.9},choir:{i:'choir',v:.24,pan:-.15,wet:.8},low:{i:'str',v:.27,wet:.5},hand:{i:'cimb',v:.2,
   pan:-.3,wet:.6},gran:{i:'drum',v:.3,wet:.5},fear:{i:'trem',v:.14,wet:.6,when:'dark'}},
  S:{A:{horn:'D3:4 F3:4 | A3:8 | !Bb3:6 A3:2 | E3:8 | D3:4 F3:4 | Ab3:8 | G3:4 Eb3:4 | D3:8',
   low:'D2+A2:8 | % | D2+Bb2:8 | C#3+A2:8 | D2+A2:8 | F2+B2:8 | Eb2+Bb2:8 | D2+A2:8',
    gran:'x:8 | .:8 | x:8 | .:8 | x:8 | .:8 | x:4 x:4 | x:8',fear:'.:8 | A4+Bb4:8 | .:8 | % | % | G#4+A4:8 | .:8 | %'},
   B:{choir:'D4+A4:8 | D4+Bb4:8 | Eb4+G4:8 | D4+F4:8 | C4+E4:8 | C#4+E4:8',
    hand:'D4:1/6 ?A4 F4 ?D4 .:4 | D4:1/6 ?Bb4 G4 ?D4 .:4 | Eb4:1/6 ?Bb4 G4 ?Eb4 .:4 | D4:1/6 ?A4 F4 ?D4 .:4 | C4:1/6 ?G4 E4 ?C4 .:4 | '
    +'C#4:1/6 ?G4 E4 ?A3 .:4',
    low:'D2+A2:8 | G2+D3:8 | Eb2+Bb2:8 | D2+A2:8 | C2+G2:8 | A2+E3:8'},
   C:{low:'D2+A2:8 | Eb2+Bb2:8 | D2+A2:8 | E2+Bb2:8',gran:'x:8 | .:8 | x:8 | .:8'}}},

 /* by the fire: the waltz in the major, one lute */
 camp:{vol:1.00,bpm:70,sub:2,bar:6,form:['A','B','A'],rest:[12,24],
  P:{hand:{i:'lute',v:.5,pan:-.1,wet:.25},tune:{i:'lute',v:.5,pan:.15,wet:.3},reed:{i:'flute',v:.2,pan:.25,wet:.5,p:.6},pad:{i:'str',
   v:.15,wet:.5,p:.7}},
  S:{A:{tune:'F4:2 A4:2 C5:2 | D5:4 C5:2 | Bb4:2 G4:2 E4:2 | F4:6 | A4:2 D5:2 F5:2 | E5:4 C5:2 | D5:2 Bb4:2 G4:2 | C5:6 | '
   +'F4:2 A4:2 C5:2 | F5:4 D5:2 | C5:2 A4:2 F4:2 | G4:4 E4:2 | '
     +'F4:2 A4:2 D5:2 | Bb4:4 G4:2 | E4:2 G4:2 E4:2 | F4:6',
    hand:phrases(...[['F2','C3+A3'],['Bb2','F3+D4'],['C3','G3+Bb3'],['F2','C3+A3'],['D3','A3+D4'],['A2','E3+C4'],['G2','D3+Bb3'],['C3',
     'G3+E4'],['F2','C3+A3'],['Bb2','F3+D4'],['F2','C3+A3'],
     ['C3','G3+Bb3'],['D3','A3+D4'],['G2','D3+Bb3'],['C3','G3+Bb3']].map(([b,c])=>oompah(b,c)),'F2:2/6 C3:2/4 A3:2')},
   B:{reed:'A4:4 C5:2 | Bb4:4 A4:2 | G4:4 Bb4:2 | A4:6 | F4:4 A4:2 | G4:4 F4:2 | E4:4 G4:2 | C4:6',
    hand:phrases(arp6('F2','C3','A3','C4'),arp6('G2','D3','Bb3','D4'),arp6('C3','G3','Bb3','E4'),arp6('F2','C3','A3','C4'),arp6('D3','A3',
     'D4','F4'),arp6('Bb2','F3','Bb3','D4'),arp6('C3','G3','C4','E4'),
     'C3:1/6 G3:1/5 Bb3:1/4 C4:3'),pad:'C3+A3:6 | D3+Bb3:6 | E3+Bb3:6 | F3+A3:6 | F3+D4:6 | D3+Bb3:6 | E3+C4:6 | E3+Bb3:6'}}},

 /* the manor: a music box somewhere upstairs still knows the waltz, most of it */
 estate:{vol:1.01,bpm:58,sub:2,bar:6,form:['A','C','B','C'],rest:[8,18],
  P:{box:{i:'box',v:.3,pan:.35,wet:.9},keys:{i:'harp',v:.24,pan:-.3,wet:.5},solo:{i:'viol',v:.26,pan:.1,wet:.7},low:{i:'str',v:.24,
   wet:.5},choir:{i:'choir',v:.17,pan:-.1,wet:.9},fear:{i:'trem',v:.14,wet:.6,when:'dark'}},
  S:{A:{box:'D5:2 F5:2 A5:2 | !Bb5:4 A5:2 | G5:2 E5:2 C#5:2 | D5:6 | .:6 | .:6 | .:2 A5:2 G#5:2 | A5:6',
   low:'D2+A2:6 | D2+Bb2:6 | A2+E3:6 | D2+A2:6 | D2+Ab2:6 | D2+A2:6 | E2+Bb2:6 | A2+E3:6',
    fear:'.:6 | % | % | % | A4+Bb4:6 | G#4+A4:6 | .:6 | %'},
   B:{keys:phrases(arp6('D3','A3','D4','F4'),arp6('D3','Bb3','D4','G4'),arp6('C#3','G3','Bb3','E4'),arp6('D3','A3','D4','F4'),arp6('Eb3',
    'Bb3','Eb4','G4'),arp6('D3','A3','D4','F4'),arp6('E3','Bb3','C#4','G4'),
     'A2:1/6 E3:1/5 A3:1/4 C#4:3'),solo:'A4:6 | G4:4 Bb4:2 | E4:6 | F4:4 A4:2 | Bb4:4 G4:2 | A4:4 F4:2 | E4:4 C#4:2 | E4:6',
    low:'D2+A2:6 | G2+D3:6 | A2+E3:6 | D2+A2:6 | Eb2+Bb2:6 | D2+A2:6 | E2+Bb2:6 | A2+E3:6'},
   C:{choir:'D4:6 | .:6 | Eb4+Bb3:6 | .:6 | D4+A3:6 | .:6',box:'.:6 | .:4 A5:2 | .:6 | .:2 ?Bb5:4 | .:6 | .:4 ?D5:2',
    low:'D2+A2:6 | % | Eb2+Bb2:6 | % | D2+A2:6 | %'}}},

 /* the drowned mine: strings struck in the dark, and the rock answers */
 mine:{vol:.82,bpm:54,sub:2,bar:8,form:['A','C','B','C'],rest:[8,18],
  P:{cimb:{i:'cimb',v:.34,pan:-.2,wet:.8},far:{i:'cimb',v:.14,pan:.45,wet:1},low:{i:'str',v:.27,wet:.6},knock:{i:'drum',v:.22,pan:.3,
   wet:1,p:.7},choir:{i:'choir',v:.15,wet:1},fear:{i:'trem',v:.14,wet:.7,when:'dark'}},
  S:{A:{cimb:'E3:2/6 G3:2/6 B3:4/7 | !C4:6 B3:2/4 | A3:2/5 F3:2/5 D#3:4/6 | E3:8 | .:8 | G3:2/6 B3:2/6 D4:4/6 | C4:4/6 F3:4/6 | E3:8',
   low:'E2+B2:8 | E2+C3:8 | F2+C3:8 | E2+B2:8 | % | G2+D3:8 | F2+C3:8 | E2+B2:8',
    far:'.:8 | .:8 | .:8 | .:4 ?G4:2 ?B4:2 | ?C5:4 ?B4:4 | .:8 | .:8 | .:8',
     knock:'x:8 | .:8 | x:4 o:2 o:2 | .:8 | x:8 | .:8 | x:4 o:2 o:2 | .:8',fear:'.:8 | B4+C5:8 | .:8 | % | A#4+B4:8 | .:8 | % | %'},
   B:{cimb:phrases(arp8('E3','B3','E4','G4','B4'),arp8('F3','C4','F4','A4','C5'),arp8('E3','B3','E4','G4','B4'),arp8('D3','A3','D4','F4',
    'A4'),arp8('C3','G3','C4','E4','G4'),arp8('E3','B3','E4','G4','B4')),
    choir:'E4+B3:8 | F4+C4:8 | E4+B3:8 | D4+A3:8 | E4+C4:8 | E4+B3:8',low:'E2+B2:8 | F2+C3:8 | E2+B2:8 | D2+A2:8 | C2+G2:8 | E2+B2:8'},
   C:{low:'E2+B2:8 | F2+B2:8 | E2+B2:8 | %',knock:'.:8 | o:3 o:3 x:2 | .:8 | o:2 o:2 x:4',far:'.:8 | .:8 | ?E5:2/6 ?D#5:6 | .:8'}}},

 /* the summit: open sky, a horn, voices in the wind */
 summit:{vol:.77,bpm:50,sub:2,bar:8,form:['A','C','B','C'],rest:[6,16],
  P:{horn:{i:'horn',v:.36,pan:-.1,wet:1},choir:{i:'choir',v:.28,pan:.1,wet:1},low:{i:'str',v:.25,wet:.6},ice:{i:'box',v:.14,pan:.3,
   wet:1},gran:{i:'drum',v:.3,wet:.7},fear:{i:'trem',v:.13,wet:.7,when:'dark'}},
  S:{A:{horn:'A3:2 C4:2 E4:4 | !F4:6 E4:2 | D4:2 B3:2 G#3:4 | A3:8 | C4:2 E4:2 G4:4 | A4:6 G4:2 | F4:2 D4:2 B3:4 | E4:8',
   low:'A2+E3:8 | F2+C3+A3:8 | E2+B2+G#3:8 | A2+E3:8 | C2+G2+E3:8 | F2+C3+A3:8 | G2+D3:8 | E2+B2:8',
    choir:'.:8 | % | % | E4+A4:8 | E4+G4:8 | F4+A4:8 | D4+G4:8 | E4+G#4:8',gran:'x:8 | .:8 | x:8 | .:8 | x:8 | .:8 | x:8 | .:8',
     fear:'.:8 | % | E4+F4:8 | .:8 | % | % | D#4+E4:8 | .:8'},
   B:{choir:'A3+E4:8 | A3+F4:8 | C4+E4:8 | B3+D4:8 | A3+C4:8 | G#3+B3:8 | A3+E4:8 | %',
    ice:'.:4 E5:2 A5:2 | .:4 F5:4 | .:2 E5:2 G5:4 | .:8 | .:4 C6:2 B5:2 | .:4 G#5:4 | A5:8 | .:8',
    low:'A2+E3:8 | F2+C3:8 | C2+G2:8 | G2+D3:8 | F2+C3:8 | E2+B2:8 | A2+E3:8 | %'},
   C:{low:'A2+E3:8 | % | Bb2+F3:8 | A2+E3:8',ice:'.:8 | .:4 ?E5:4 | .:8 | .:2 ?Bb5:2 ?A5:4'}}},

 /* a fight: the waltz as a danse macabre */
 battle:{vol:.73,bpm:104,sub:3,bar:12,form:['O','A','B','A','C','B2'],rest:null,
  P:{stac:{i:'stac',v:.4,pan:-.15,wet:.25},horn:{i:'horn',v:.36,pan:.2,wet:.5},high:{i:'viol',v:.27,pan:-.3,wet:.45},pad:{i:'str',v:.19,
   wet:.4},choir:{i:'choir',v:.24,wet:.6},drum:{i:'drum',v:.42,wet:.25},
   fear:{i:'trem',v:.16,pan:.1,wet:.4,when:'danger'}},
  S:{O:{stac:phrases(gallop('D2','F2','A2'),'%',gallop('D2','F2','Bb2'),gallop('D2','E2','A2')),
   drum:'!x . . x . . !x . . x . . | % | !x . . x . o !x . . x o o | !x . o x . o !x o o x o o',pad:'D3+A3:12 | % | D3+Bb3:12 | C#3+A3:12'},
   A:{horn:'D4:3 F4:3 A4:6 | !Bb4:9 A4:3 | G4:3 E4:3 C#4:6 | D4:12 | F4:3 A4:3 C5:6 | !Bb4:9 G4:3 | A4:3 F4:3 D4:6 | E4:12',
    stac:phrases(gallop('D2','F2','A2'),gallop('G2','Bb2','D3'),gallop('A2','C#3','E3'),gallop('D2','F2','A2'),gallop('F2','A2','C3'),
     gallop('G2','Bb2','D3'),gallop('Bb2','D3','F3'),gallop('A2','C#3','G3')),
    pad:'D3+A3:12 | D3+Bb3:12 | E3+G3:12 | F3+A3:12 | F3+C4:12 | G3+D4:12 | F3+D4:12 | E3+C#4:12',
     drum:'!x . o x . o !x . o x . o | % | % | !x . o x . o !x o o x o o | !x . o x . o !x . o x . o | % | % | '
     +'!x . o x . o !x o o !x !x !x',
    fear:'A4+Bb4:12 | % | A4+G4:12 | A4+Bb4:12 | % | % | % | G#4+A4:12'},
   B:{high:'A4:6 D5:6 | C5:6 E5:6 | D5:6 F5:6 | E5:9 C#5:3 | F5:3 E5:3 D5:3 F5:3 | E5:3 D5:3 C5:3 E5:3 | D5:3 C5:3 Bb4:3 D5:3 | C#5:6 E5:6',
    stac:phrases(gallop('D3','F3','A3'),gallop('C3','E3','G3'),gallop('Bb2','D3','F3'),gallop('A2','C#3','E3'),gallop('D3','F3','A3'),
     gallop('C3','E3','G3'),gallop('Bb2','D3','F3'),gallop('A2','C#3','E3')),
    pad:'D3+F4:12 | C3+E4:12 | Bb2+D4:12 | A2+C#4:12 | D3+A3:12 | C3+G3:12 | Bb2+F3:12 | A2+E3:12',
     drum:'!x . . o . o x . . o . o | % | % | !x . o x . o !x o o x o o | !x . . o . o x . . o . o | % | % | !x . o x . o !x !x o !x !x o',
    fear:'.:12 | % | % | G#4+A4:12 | A4+Bb4:12 | % | % | G#4+A4:12'},
   C:{choir:'!D4+F4+A4:9 .:3 | !Eb4+G4+Bb4:9 .:3 | !D4+F4+A4:9 .:3 | !C#4+E4+G4:12',
    stac:'!D2 . . . . . !D2 . ?D2 D2 . . | !Eb2 . . . . . !Eb2 . ?Eb2 Eb2 . . | !D2 . . . . . !D2 . ?D2 D2 . . | '
    +'!A2 ?A2 ?A2 !A2 ?A2 ?A2 !A2 A2 A2 !A2 A2 A2',
    drum:'!x . . . . . x . o x . . | % | % | !x o o x o o !x o o !x !x !x',fear:'A4+Bb4:12 | % | % | %'},
   B2:{high:'D5:3 C5:3 Bb4:3 A4:3 | G4:6 Bb4:6 | A4:3 G4:3 F4:3 E4:3 | F4:6 A4:6 | Bb4:3 A4:3 G4:3 F4:3 | E4:6 G4:6 | '
    +'F4:3 E4:3 D4:3 C#4:3 | D4:12',
    stac:phrases(gallop('Bb2','D3','F3'),gallop('G2','Bb2','D3'),gallop('F2','A2','C3'),gallop('D2','F2','A2'),gallop('G2','Bb2','D3'),
     gallop('C3','E3','G3'),gallop('A2','C#3','E3'),gallop('D2','F2','A2')),
    pad:'Bb2+F3:12 | D3+Bb3:12 | C3+A3:12 | D3+A3:12 | D3+Bb3:12 | E3+C4:12 | E3+C#4:12 | D3+A3:12',
     drum:'!x . o x . o !x . o x . o | % | % | % | % | % | !x . o x . o !x o o x o o | !x . . !x . . !x . . !x !x !x'}}},

 /* a boss: organ, choir and the old chant of the day of wrath under it */
 boss:{vol:.75,bpm:88,sub:4,bar:16,form:['O','A','B','A','C'],rest:null,
  P:{organ:{i:'organ',v:.3,wet:.6},horn:{i:'horn',v:.38,pan:.2,wet:.5},choir:{i:'choir',v:.38,pan:-.1,wet:.7},stac:{i:'stac',v:.36,
   pan:-.2,wet:.2},drum:{i:'drum',v:.46,wet:.3},toll:{i:'toll',v:.3,wet:.7},
   fear:{i:'trem',v:.17,wet:.4,when:'danger'}},
  S:{O:{organ:'!C2+G2+C3:16 | C2+Ab2+C3:16 | C2+G2+C3:16 | B1+F2+D3:16',toll:'!C3:16 | .:16 | C3:16 | .:16',
   drum:'!x:8 x:8 | x:8 x:4 x:4 | !x:8 x:8 | x:4 x:4 !x:2 !x:2 !x:2 !x:2'},
   A:{horn:'C4:4 Eb4:4 G4:8 | !Ab4:12 G4:4 | F4:4 D4:4 B3:8 | C4:16 | Eb4:4 G4:4 Bb4:8 | !Ab4:12 F4:4 | G4:4 Eb4:4 C4:8 | D4:16',
    organ:'C3+G3:16 | C3+Ab3:16 | B2+G3:16 | C3+G3:16 | Eb3+Bb3:16 | Db3+Ab3:16 | C3+Ab3:16 | B2+G3:16',
    stac:phrases(march('C2','Eb2','G2'),march('F2','Ab2','C3'),march('G2','B2','D3'),march('C2','Eb2','G2'),march('Eb2','G2','Bb2'),
     march('Db2','F2','Ab2'),march('Ab2','C3','Eb3'),march('G2','B2','F3')),
    drum:'!x . . . o . . . !x . o . o . . . | % | % | !x . . . o . . . !x . o o x . x . | !x . . . o . . . !x . o . o . . . | % | % | '
     +'!x . . . o . x . !x . x . !x x !x x',fear:'G4+Ab4:16 | % | % | % | % | % | % | F#4+G4:16'},
   B:{choir:'!Eb4+Eb3:4 D4+D3:4 Eb4+Eb3:4 C4+C3:4 | D4+D3:4 Bb3+Bb2:4 C4+C3:8 | !Ab4+Ab3:4 G4+G3:4 Ab4+Ab3:4 F4+F3:4 | '
    +'G4+G3:4 Eb4+Eb3:4 F4+F3:8 | !Eb4+Eb3:4 D4+D3:4 Eb4+Eb3:4 C4+C3:4 | D4+D3:4 B3+B2:4 G3+G2:8 | '
      +'!F4+Ab3:8 Ab4+Db4:8 | G4+D4+B3:16',organ:'C3+G3:16 | Bb2+F3:8 C3+G3:8 | F2+C3:16 | Eb3+Bb3:8 F3+C4:8 | C3+G3:16 | G2+D3:16 | '
       +'Db3+Ab3:16 | G2+D3+B3:16',
    stac:phrases(march('C2','G2','C3'),'%',march('F2','C3','F3'),'%',march('C2','G2','C3'),march('G2','B2','D3'),march('Db2','Ab2','Db3'),
     march('G2','B2','F3')),toll:'C3:16 | .:16 | .:16 | .:16 | C3:16 | .:16 | .:16 | G2:16',
    drum:'!x . . . x . . . !x . . . x . . . | !x . . . x . . . !x . . . x . x . | !x . . . x . . . !x . . . x . . . | '
     +'!x . . . x . . . !x . . . x . x . | !x . . . x . . . !x . . . x . . . | !x . . . x . . . !x . . . x . x . | '
      +'!x . o . x . o . !x . o . x . o . | !x x x x !x x x x !x . !x . !x . !x .',fear:'.:16 | % | % | % | G4+Ab4:16 | % | % | F#4+G4:16'},
   C:{stac:phrases(march('C2','Db2','G2'),march('C2','Db2','Ab2'),march('C2','Db2','G2'),march('B1','D2','F2')),
    organ:'C2+C3:16 | % | % | B1+B2:16',drum:'!x:8 . . o . !x . . . | % | % | !x . x . !x . x . !x x x x !x x x x',
    horn:'.:16 | .:8 !Db4:8 | C4:16 | .:8 !F4:4 D4:4'}}},

 /* the party is lost: once, then only the wind */
 elegy:{vol:.79,bpm:50,sub:2,bar:6,form:['A','B'],rest:[600,600],
  P:{solo:{i:'viol',v:.4,wet:.7},pad:{i:'str',v:.24,wet:.6},choir:{i:'choir',v:.26,wet:.9},toll:{i:'toll',v:.2,wet:.9}},
  S:{A:{toll:'D3:6 | .:6 | .:6 | .:6',choir:'D4+A3:6 | D4+Bb3:6 | C#4+G3:6 | D4+A3:6'},
   B:{solo:'D4:2 F4:2 A4:2 | D5:4 Bb4:2 | A4:2 G4:2 E4:2 | F4:4 D4:2 | G4:2 Bb4:2 D5:2 | A4:4 F4:2 | E4:2 G4:2 C#4:2 | D4:6',
    toll:'D3:6 | .:6 | % | % | % | % | % | D3:6',
    pad:'D3+A3+F4:6 | G2+D3+Bb3:6 | A2+E3+G3:6 | Bb2+F3+D4:6 | G2+D3+Bb3:6 | A2+F3+D4:6 | A2+E3+C#4:6 | D2+A2+D3:6'}}},

 /* a few bars at a turn of fate, laid over whatever plays (musicSting) */
 win:{vol:.89,bpm:104,sub:2,bar:8,form:['A'],rest:null,
  P:{horn:{i:'horn',v:.5,pan:.1,wet:.6},pad:{i:'str',v:.4,wet:.5},box:{i:'box',v:.3,pan:.2,
  wet:.7},drum:{i:'drum',v:.5,wet:.4}},
  S:{A:{horn:'D4:1 F4:1 E4:1 G4:1 !A4:4/10 | .:8',pad:'Bb2+F3+D4:2 C3+G3+E4:2 !D3+A3+F#4:4/11 | .:8',
   box:'.:4 A5:1/6 D6:1/6 F#6:1/6 A6:1/6 | .:8',drum:'!x . !x . !x . . . | .:8'}}},
 warn:{vol:.82,bpm:72,sub:2,bar:8,form:['A'],rest:null,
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
