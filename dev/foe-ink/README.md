# Hand-over: the foes in the heroes' ink (written 2026-12-31)

**Goal.** The 40 foe pictures (`assets/e-*.webp`) shall look as if the artist of the heroes had drawn them. The figures, their poses and faces stay; lines, light and colour change.
Ten are done (sheets 1 and 2). **Thirty are left: sheets 3 to 8.** When all are in and the owner has said yes, delete this folder (`dev/foe-ink/`); what stays true is in `docs/ART-PROMPTS.md`.

## Rules of the work
- Read `CLAUDE.md` first: it is the guide of this project for every AI, not only for Claude.
- Work on a **new branch** `foes-ink`, made from `claude/vigilant-keller-k2510a` (the ten foes and the tools are only there). **Never push or merge to `main`: every push there puts the game online.** The owner decides that.
- Change pictures and their measures only. No rules, numbers, texts, heroes, houses, rooms.
- The owner likes these figures. Do not design new ones, and do not bring back the pictures from before Muse.
- One commit per sheet. After the first sheet (3) stop and show the owner a fight; go on when they like it.
- Do not run `dev/foe_contrast.py` on the new pictures: they have their contrast already.

## What is here
| File | What |
|---|---|
| `heroes-style.jpg` | picture 1 for the painter: the style |
| `in/sheet-3.jpg` ... `in/sheet-8.jpg` | picture 2: the foes to draw again |
| `prompt.txt` | the prompt, the same for every sheet, unchanged |
| `good-example-sheet-2.jpg` | what a good result looks like |
| `faces.mjs` | shows all small portraits on one picture |

## The sheets, keys from left to right
| Sheet | Keys (this order, for the cutter) | Frozen: the ice must stay | Look out for |
|---|---|---|---|
| 3 | `bride,spinner,shade,mold,herbwife` | spinner (frost on hood and shoulders) | the bride's little green flame stays |
| 4 | `cert,marionette,dancer,doll,polednice` | - | the marionette's strings: at most short thin ones; the cert's tail near the marionette |
| 5 | `perkmistr,steward,krakonos,revenant,knight` | perkmistr (ice crystals on the back) | bosses: keep them heavy. The steward's arm hangs down. The revenant has no head, carries his helmet with two pale lights, ONE sword. The knight's sword must not touch the revenant's cape |
| 6 | `hulk,warden,leech,gnawer,ghoul-sup` | gnawer, ghoul-sup (ice spikes) | - |
| 7 | `footman-sup,vodnik-sup,widow-sup,shade-sup,spinner-sup,polednice-sup` | footman-sup, spinner-sup | six figures; shade-sup has four hands and a small blue flame |
| 8 | `alpha,wolf,wolf-sup,hound` | alpha, wolf (icicles in the fur) | animals; alpha stays white |

## One sheet, step by step
Once: Node 22 or newer, `npm install`, Python with `pip install pillow numpy scipy`.

1. **Paint.** A new chat or a fresh call for every sheet. Attach `heroes-style.jpg` first, then `in/sheet-N.jpg`; the prompt is `prompt.txt`, word for word. Ask for the largest size (sheets 1 and 2 came as 2576 x 1449). Keep the result as `.tmp/sheet-N.png`, never shrink it.
2. **Look at it before anything else.** All figures there, same order, facing left, nobody touching, flat magenta, thin ones still thin, ice still there? If not: `Same picture, but change only figure [n]: [what]. Keep the others exactly as they are.`
   If two figures overlap, ask for a wider gap instead of cutting by hand.
3. **Cut:** `python dev/make_foes_chroma.py .tmp/sheet-N.png bride,spinner,shade,mold,herbwife --ink` writes `assets/e-<key>.webp`.
   Look at each cut picture large on a dark ground: no holes, no pink or violet edge, no loose piece of a neighbour. Too little cold on a frozen foe: a line in `FROST` (same file; the ghoul has .8, the footman .6), then cut again.
4. **Shadows of the big attacks:** `python dev/make_shades.py bride spinner shade mold herbwife`. It prints a number for each; put it into `SHADES` in `js/scene-omens.js`. Only keys that are in `SHADES` need one (not `servant`, `alpha`, `steward`, `perkmistr`, `krakonos`).
   Sheet 8: the eye of `wolf`, `hound` and `wolf-sup` also goes into `SHADE_EYE`, measured on the new `assets/shade-<key>.webp` (share of its width and height), not on the painting.
5. **Small portraits:** `FOE_FACE` in `js/data-enemies.js`: middle of the head across, middle of the head down (shares of the picture), width of the portrait (share of the picture's width). Measure on the new picture, then `node dev/foe-ink/faces.mjs` and look at `.tmp/faces.webp`: every head in the middle of its box.
   No test notices an old measure, only a missing one.
6. **In a fight**, up to four at a time: `npm run shot -- "?fixture=combat&enemies=bride,spinner,shade,mold&freeze=1" --size=1600x900 --max=1600 --out=.tmp/fight-3a.webp`. A boss alone. A superior, one per fight: `&enemies=ghoul,vodnik&sup=0` (foe 0 is one; the key without `-sup`).
   Feet on the ground, height as before beside the heroes, readable when small. A foe that shrank became wider: raise its `maxW` in `js/data-enemies.js`.
7. **`npm run verify`** (3 to 4 minutes, every line must say `ok`). If `check` names a rule, read its chapter in `docs/RULES.md` first; pictures alone never cause that.
8. In `docs/ART-PROMPTS.md`, "The same figures in the heroes' ink", add the new names to the line "Done". Commit, push the branch, show the owner the fight pictures.

## Known and left as it is
- Vodník came out as an old beggar more than a water spirit, the Widow as a lady more than a ghost. The owner has seen it and likes the figures. A green tint on Vodník was offered, not decided.
- Until all sheets are in, inked foes and Muse's blue ones stand side by side in a fight. That is why the branch is not online.
