# Sound and music

Everything is made by the browser (WebAudio): no audio files, nothing to load, works from `file://`. Read this before touching `js/audio*.js`.

A rebuild from the ground up is proposed in `docs/SOUND-PLAN.md`.

| File | What is in it |
|---|---|
| `js/audio.js` | the engine: mixer, the bakery (`bake`, `offline`, `bench`), `playBuf`, the reverbs (`SPACES`) |
| `js/audio-sfx.js` | the effects: a recipe each (`SND`), `SFX.x(pan)` for the game, voices of the foes (`FOE_VOICE`) |
| `js/audio-score.js` | the music as text (`THEMES`), data only |
| `js/audio-music.js` | the instruments (`INST`) and the player (`musicTo`, `musicTick`, `musicSting`) |
| `js/audio-scene.js` | what is heard where (`AIR`, `soundWhere`, `soundTick`), beds, moods, the first tap |
| `js/village-sound.js` | the houses of the village map |

## Rules
1. **A sound is rendered once and then only played** (the "painted once" rule of `docs/PERFORMANCE.md`). `bake(key, make)` renders it beside the
   game in an `OfflineAudioContext`; what plays is one buffer. No live oscillators in the game.
2. **No screen says "play this music".** `soundTick` (every 0.4 s) asks `soundWhere()` and changes theme, bed, reverb and ground by itself. A new
   screen or place needs an entry there, not calls all over. Only two moments are called: `SFX.fight(boss)` and `SFX.win()`.
3. **One sound, one meaning.** Bell = news, `stun` = stunned, `cast` = somebody helps, `omen` = a big attack is coming, `toll` = somebody died.
4. On the stage a sound comes from where it happens: `SFX.hit(panAt(t.x))`.
5. Cosmetic code: `fxRandom`/`FR`/`FRI` only.
6. Silent when muted, when the tab is hidden (the context sleeps and costs nothing) and in `?dev=1` without `&sound=1`.

## The mix
`music`, `sfx` and `amb` each go dry and through the reverb of the place, then a limiter, then a soft curve that keeps peaks from being cut. Blows of
fate push the music back (`duck` of an effect, `mixDuck`). Settings: Sound on/off, Music and Effects off / quiet / full (`settings().music`, `.sfx`;
ambience goes with the effects).

**Check with numbers: `npm run sound`** (about 25 s for everything; `npm run sound -- battle hit` for some; `--air` adds the bed, `--mood=danger,dark`
the mood). It renders through the real mixer into `.tmp/sound/*.wav` and prints loudness. Targets: exploring -21 to -23 LUFS, a fight -20, a boss -19;
effects by their *loudest* column: a hit -19, a crit or a death -14 to -16, a click -31, a step -30 to -32, voices -21 to -23. A new effect: listen,
then move its `v` by the difference (6 dB = twice). To hear a theme in the game: `?devmenu=1`, Dev, Music.

## The music
**Owner's taste: atmosphere before melody.** Pass, manor and mine were liked at once; the first title, village and road ("just melodies") were not
and were rewritten. What makes the difference, for every piece outside a fight:
- long low strings (`str`) and voices (`choir`) carry it, one chord a bar or slower, 48 to 58 beats a minute;
- the tune is a few notes, far away (`v` under .3, `wet` .7 to 1, to one side), then bars of nothing; never a whole melody up front;
- plucked notes fall alone and ring out; no accompaniment figure that goes round (no oom-pah-pah) under a tune;
- a short section `C` of almost nothing between the others;
- measured with `npm run sound -- --secs=60`: *side* over 30 %, *centre* under about 750 Hz.

A fight keeps a pulse but follows the same taste (the first one, a galloping tune in the middle, was disliked): deep drums with room around them, low
strings that never stop, split between far left and far right (`beatL`/`beatR`, a boss `stepL`/`stepR`), voices and organ wide behind, the tune only as a
short far horn call. *Side* over 20 %. A version at 88 beats with sparse strings was
too calm: keep about five strokes a second (112 beats, a boss 94) and accents off the beat (3+3+2+2+2).
Then the drums were too dominant: the strings carry the speed, the drums stay under them (`v` about .25, much reverb, hardly any `!`).

One tune, a waltz (**D F A | Bb A | G E C# | D**), is remembered in pieces everywhere: a music box over the snow (title) and upstairs in the manor,
voices behind the walls of the village, a flute far off on the road, a horn under dread higher up, a lute in the major by the fire, a cimbalom in the
mine, horn and voices on the summit, a horn call in fights. Bosses have organ, choir and the opening of the medieval *Dies irae*. Everything is
in D or close to it (camp F, mine E, summit A, boss C), and pitched effects are in D, so nothing clashes.

Between two passes of a theme there is silence (`rest`): the wind and the house need room too. Fights have none. A theme that comes back goes on where
it was left. After a fight the world is silent for a few seconds first. Players with `p` do not always join in; with `when` only in a mood: `dark`
(little light), `danger` (somebody close to death), `calm` (nobody fell).

**Notation**: `D4:2 F4:2 A4:2 | Bb4:4 A4:2`. Pitch and steps; `D3+A3:6` a chord; `.:2` a rest; `!` loud, `?` soft; `%` the bar before again; `:6/12`
moves on after 6 steps but rings for 12. Drums: `x` deep, `o` light. All lines of a section have the same number of bars. `npm run check` counts every
bar and names the wrong one.

## Recipes
- **A new effect**: a line in `SND` (`n` variants, `d` seconds, `v` loudness, `wet`, `r` spread of the pitch, `make(bench, variant)`), then
  `SFX.name(pan)`. Tools: `B.ton` (a tone), `B.hiss` (filtered noise), `B.ring` (something struck: `P_BELL`, `P_IRON`, `P_GLASS`, `P_WOOD`),
  `sndThud`, `sndGrains`, `sndBubbles`, `sndVoice`, `sndCreak`. Heard only from afar: add it to `SND_FAR`. `check` fails on an `SFX.x` that is not there.
- **A new foe**: its voice in `FOE_VOICE` (none = a human grunt).
- **A new place**: an entry in `AIR` (beds, reverb, ground, what is heard now and then), a theme in `THEMES` with the same key, the key in
  `soundWhere`. The smoke step `sound:` checks the way there.
- **Memory**: the notes of one theme are 5 to 16 MB, the effects about 15 MB; `musicForget` throws the notes of left places away above `NOTE_MB`.
