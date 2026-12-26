# Plan: the sound made again from the ground up

Status: stage 0 passed (the owner could not tell prototype and recording apart). Stage 1 passed ("much better"; choir and plucked
instruments still open). Stage 2 is built (the mine's cimbalom was still
too loud and is lowered). **Stage 3, the fight that follows the turns, is built and waits for the owner's ear**; the boss comes after it.
Stages 4 to 6 are not begun. What the game does today: `docs/SOUND.md`. Owner's wish: everything synthesized, no audio files,
and as good as it can get. The owner is the ear: every stage ends with listening, and the next one starts only after a yes.

## What is wrong today (measured, not guessed)
The same notes, my instruments against real players (VSCO 2 Community Edition, public domain, CC0). Loudness per band against the whole, dB:

| | 250-500 Hz | 1-2 kHz | 2-4 kHz | 4-8 kHz | other |
|---|---|---|---|---|---|
| cello section, real / ours | -6 / -4 | -17 / -21 | **-21 / -39** | **-37 / -53** | |
| horn, real / ours | -1 / -3 | -36 / -28 | -66 / -45 | -70 / -63 | breath between the harmonics **-26 / -73** |
| big drum, real / ours | **-18 / -44** | -29 / -58 | -36 / -64 | -47 / -68 | the recording lasts 5.4 s, ours 0.7 s |

1. **The instruments are drawn from theory** (a saw wave and a filter). No bow on the string, no breath, no body.
2. **Every note is rendered once and repeated exactly**, at one strength made louder or softer. Players never repeat a stroke exactly, and a harder
   stroke is brighter, not only louder.
3. **Notes do not know of each other**: each swells and stops alone. Players lead one note into the next and shape its end.
4. **The room is one noise tail** for everything. Real rooms have early walls, and highs that die before the lows.
5. **The fight is a loop with one energy.** That is why it was first too calm, then too much: no single level is right for a turn-based fight.

## The way: measure real players, build the sound from the numbers
The figures of the game are traced from paintings and drawn at runtime. The same for sound: read *numbers* out of a public-domain recording (how loud
each harmonic is over time, the noise between them, how a drum's modes ring) and let the game build the sound from them (spectral modelling: sines
plus noise). No recording ships. Several players are added up, each with an own tuning, vibrato and unsteady hand, so no two notes are the same.

Tried outside the game: cello, strokes and horn came within 1 to 4 dB of the recording in nearly every band (ours today: up to 20 off). The big drum
came close except 250-500 Hz, still 11 dB short.

## How game music and sound work, and what we take from it
- **Layers and sections**: music is written in layers that come and go, and in sections that change at a bar line. Ours has it in a simple form.
- **The fight follows the turns**: quiet pulse while the player thinks, a push when somebody acts, more pressure as rounds go by, a crisis layer near
  death, a breath after a kill. Changes on the beat.
- **Low notes make a fight powerful**, and they choose the key. Ours ends at D2; a real double bass goes an octave deeper.
- **Repetition tires**: other starting points, other orders, silence. An effect heard often needs 3 to 6 variants.
- **An effect is layers**: attack (what hit), body (weight), detail (steel, cloth, bone), tail (the room). Common ones are mixed ahead into one.
- **A hierarchy**: at each moment one thing is most important, and the rest steps back.
- **An identity**: a mountain village, not Hollywood. Low strings, hurdy-gurdy, cimbalom, a bell, a lone horn, voices.
- **Loudness**: published targets are about -24 LUFS for consoles and -16 to -18 for phones; ours, around -20, sits between.

## Stages
**0. The listening test.** One phrase three ways: now, prototype, real recording. If the prototype is not clearly better, stop and think again.

**1. The players.** Cello, double bass, high strings, horn, organ, big drum, bell from measurements; lute, cimbalom and hurdy-gurdy reworked. Choir is
the hardest: the library has none, so another free source or a voice model is needed. Each at two or three strengths and with several takes.
*Gate:* within 3 dB of the recording per band, and the owner cannot easily tell which is which, or likes ours.

**2. Playing and the room.** Notes that lead into each other, shaped endings, stronger = brighter, no exact repeats, small unevenness in time; new rooms.
*Gate:* the same phrase again, now as music.

**3. One piece until it is loved: the fight.** Written new for the new players, following the turns. No other piece before a clear yes. Then the boss.

**4. The effects,** the most heard first: click, step, hit, crit, block, miss, bow and spells, death, stress, coin, heal, bell. In layers, from the same
measurements (wood, metal, skin). Voices of foes last: like the choir, the hardest.

**5. The other pieces,** one by one, starting from pass, manor and mine, which are liked and must stay what they are.

**6. The mix and the test in the game**: phone speaker, headphones, laptop; an hour of play without tiring; then `main`.

## Limits to hold
- Start of a fight under 1 s; no stutter; notes in memory within today's order (24 MB for notes); the numbers of all instruments under 200 kB.
  Better notes cost more to render: measure on a slow phone in stage 1, before anything is built on it.
- Works from `file://`, no libraries. Today's sound stays in the game until the new one is better.
- Numbers show that a sound is *like* the real one, never that music is good. That is decided by listening.
