# Animace chůze hrdinů

> **Pozor:** knight, warden, hunter a cantor se už kreslí za běhu z vektorů a chodí na rigu (`docs/FIGURES.md`);
> jejich snímky `h-<třída>-w*.webp` hra nepoužívá. Tento postup platí jen pro ostatní třídy.

Každý hrdina má **jeden zdrojový soubor** `dev/walk/<třída>.webp`, ze kterého vzniká všechno: stojící a bojová postava
i všech 20 snímků chůze. Do Gemini se nahrává buď celý tenhle soubor, nebo jen jeho smyčka (řady 2–4).

## Zdrojový soubor

Průhledná mřížka **4 sloupce × 5 řad = 20 snímků**, čte se zleva doprava a shora dolů:

| Řada | Snímky | Co obsahuje |
|---|---|---|
| 1 | 1–4 | rozejití: snímek 1 je stoj (zároveň bojová postava), snímky 2–4 vykročení |
| 2–4 | 5–16 | smyčka chůze (12 snímků, jeden celý cyklus dvou kroků) |
| 5 | 17–20 | zastavení: z kroku zpátky do stoje (snímek 20 = stejný stoj jako snímek 1) |

Pohled z boku doprava, postava uprostřed buňky, nohy na stejné čáře, všude stejná velikost, žádný stín pod nohama.

## Co řeší skript a co Gemini

- **Velikost postavy a houpání srovná řezací skript.** Každý snímek změří podle horní poloviny těla (hlava, trup,
  výbava) a srovná na stejnou velikost, takže postava při chůzi nepulzuje. Ve snímcích smyčky, ve kterých je vyšší,
  zkrátí nohy pod boky (jako lehce pokrčená kolena), takže se hlava zvedá nejvýš o 2 % výšky jako u witch (`BOB`,
  `BOB_SQUASH`, `HIP` ve skriptu). Zmenšovat celé snímky se nesmí: postava pak pulzuje. Gemini houpání opravit
  neumí, není potřeba ho o to žádat.
- **Střídání nohou (kulhání) musí nakreslit Gemini.** Ve smyčce má být jednou vepředu bližší noha a jednou
  vzdálenější. Gemini to sám od sebe nedělá, proto dostane stojící postavu a jako vzor figurínu `dev/walk/guide.png`
  (bližší noha červená, vzdálená modrá, čísla snímků; kreslí ji `python dev/walk_guide.py`).
- Číselná kontrola střídání nohou není spolehlivá: posuďte to okem na smyčce, nebo ve hře.

## Postup A: nová smyčka (střídání nohou)

Gemini **nesmí dostat starou smyčku**: když ji má, vrátí ji skoro beze změny a figurínu ignoruje (vyzkoušeno).
Dostane jen stojící postavu a figurínu, nohy tak musí nakreslit podle figuríny.

1. **Stojící postava:** `assets/h-<třída>.webp` (nebo její PNG kopie `.tmp/gemini/<třída>-stand.png`).
2. **Gemini (nový chat):** nahrát stojící postavy jedné nebo více postav a jako **poslední** obrázek
   `dev/walk/guide.png`, vložit prompt A níže a pak psát `next`.
3. **Zkontrolovat** (`python dev/check_walk_loop.py <smyčka.png> 4 3`) a okem: vepředu se střídá bližší
   a vzdálenější noha, výbava drží stejně jako na stojící postavě.
4. **Vložit** smyčku do zdrojového souboru (velikost postavy se sladí se starou smyčkou, rozejití a zastavení
   zůstanou) a **nařezat**:

   ```powershell
   python dev/put_walk_loop.py <třída> C:\cesta\ke\smyčce.png
   python dev/make_walk_frames.py <třída>
   ```

### Prompt A (smyčka podle figuríny)

```
Attached are several images. The LAST image is a pose guide: a 12-frame walk-cycle mannequin, 4 columns × 3 rows, frames numbered. Its RED leg is the near leg (closer to the viewer), its BLUE leg is the far leg. Every other image shows one character standing.
For each character, one per answer, draw a NEW 12-frame walk loop as a sprite sheet: 4 columns × 3 rows, the same layout as the pose guide.
1. The character's legs copy the pose guide frame by frame: the near leg takes the pose of the RED leg, the far leg the pose of the BLUE leg. So in frame 1 the near leg is in front, in frame 7 the far leg is in front, frames 4 and 10 are the passing poses, and frame 12 flows back into frame 1.
2. Frames 7–12 are NOT a copy of frames 1–6: in them the other leg leads.
3. Keep the character's design exactly as in its standing image: the same face, clothes, colours, proportions, and every weapon and item in the same hand, held the same way in all 12 frames. Only the legs, the free arm and the cloth sway change.
4. Side view facing right, the head faces forward in the walking direction and stays at the same height in every frame; the feet stay on the same ground line; each figure centred in its cell, the same size in every cell.
Transparent background (PNG, no black or white fill), no ground shadow, nothing below the soles. Never draw the mannequin's colours or numbers on the character.
Start with the first character now. When I write "next", do the next one.
```

## Postup C: stoj, rozejití a zastavení k nové smyčce

Po nové smyčce (postup A) se stoj a rozejití/zastavení kresbou liší od chůze. Gemini je dokreslí podle nové smyčky.

1. **Nová smyčka:** řady 2–4 zdrojového souboru, vyříznuté do `.tmp/gemini/<třída>-newloop.png`.
2. **Gemini (nový chat):** nahrát nové smyčky (nejvýš 10 na zprávu), vložit prompt C, psát `next`.
3. **Vložit a nařezat** (pruh 4×2: nahoře rozejití do řady 1, dole zastavení do řady 5; velikost se sladí podle
   kroků, které navazují na smyčku):

   ```powershell
   python dev/put_walk_loop.py <třída> C:\cesta\k\pruhu.png --ends
   python dev/make_walk_frames.py <třída>
   ```

   Stoj (rozejití, snímek 1) je zároveň nová bojová postava.

### Prompt C (rozejití a zastavení)

```
Every attached image is a 12-frame walk loop of one character: 4 columns × 3 rows, read left to right, top to bottom.
For each character, one per answer, draw a strip of 8 new frames in the same style: 4 columns × 2 rows.
Row 1 = WALK START: frame 1 standing at rest, upright, feet together side by side, weight on both feet; frames 2–4 step off into the walk, and frame 4 is the same pose as frame 1 of the loop.
Row 2 = WALK STOP: frame 1 continues directly from frame 12 of the loop (a stride); frames 2–3 slow down and bring the feet together; frame 4 is exactly the same standing pose as row 1, frame 1.
Keep the character exactly as in its loop: the same design, colours, proportions and scale, every weapon and item in the same hand, held the same way. Side view facing right, the head faces forward; feet on the same ground line; each figure centred in its cell, the same size in every cell.
Transparent background (PNG, no black or white fill), no ground shadow, nothing below the soles.
Start with the first character now. When I write "next", do the next one.
```

## Postup B: celý list znovu (jiný vzhled, rozejití, zastavení)

Pro změny kresby (plášť, štít, výbava) nebo nové rozejití a zastavení: nahrát `dev/walk/<třída>.webp`
a prompt B, výsledek uložit jako `dev/walk/<třída>.webp` a spustit `python dev/make_walk_frames.py <třída>`.
Smyčku pak případně dodělat postupem A.

### Prompt B (celý list)

```
The attached image is a walk animation sprite sheet of one character: 4 columns × 5 rows, 20 frames, read left to right, top to bottom. Row 1 (frames 1–4): walk start, frame 1 standing at rest, frames 2–4 stepping off. Rows 2–4 (frames 5–16): one seamless 12-frame walk loop. Row 5 (frames 17–20): walk stop, ending in exactly the same standing pose as frame 1.
Redraw the whole sheet with the same layout and the same scale, with these changes: <popište změnu>.
Keep the poses of every frame; keep weapons and items in the same hands and positions in all 20 frames. The head faces forward, in the walking direction.
Transparent background (PNG, no black or white fill), no ground shadow, nothing below the soles. Side view facing right, each figure centred in its cell with the feet on the same ground line, the same size in every cell.
```

## Kontrola listu

`python dev/check_walk_loop.py <soubor>` (zdrojový soubor 4×5; samotná smyčka s parametry `4 3`) vypíše výšku,
rozkročení a změnu mezi snímky a verdikt. Zamítá: neprůhledné pozadí, houpání nad 6 % (víc skript neutlumí),
jiný počet poloh s nohama u sebe než 2 a duplicitní snímky. Hlášku „contacts look alike“ berte jen jako tip.

## Stav (18. 12. 2026)

Všichni kromě witch mají novou smyčku podle figuríny (postup A) a k ní nový stoj, rozejití a zastavení (postup C);
bojová postava je ze stejného stoje. Houpání je po utlumení kolem 2 %. Zbývá posoudit ve hře, jestli se nohy
opravdu střídají.

## Nastavení ve skriptu

`HEROES` v `dev/make_walk_frames.py`, pro každou třídu `(step, steps)`:

- `step` = délka kroku jako podíl výšky postavy. Když nohy ve hře kloužou dopředu nebo dozadu, upravte ho
  (menší číslo = kratší kroky) a skript spusťte znovu, nebo jen `python dev/make_walk_frames.py <třída> --timing`.
- `steps` = počet kroků ve smyčce (2; smyčka podle figuríny má vždy 2).

**Nový hrdina:** přidat třídu do `HEROES`, uložit `dev/walk/<třída>.webp`, přidat řádek do `WALK_ANIM` (stačí
kopie jiného, skript ho přepíše) a třídu do `CLASSES` v `js/data-classes.js`, pak spustit skript.

## Jak to ve hře funguje

- Animace je řízená ušlou vzdáleností, ne časem. Rozejití pokryje první ~půlkrok, zastavení poslední ~půlkrok
  a smyčka střed, takže nohy neklouzou (`walkFrame` v `js/scene-sprites.js`).
- Stoj při průzkumu ukazuje snímek `w0`, v boji `h-<třída>.webp`. Obojí je snímek 1 zdrojového souboru.
- Časování snímků ve smyčce (`loop` ve `WALK_ANIM`) skript odvodí z toho, jak moc se mezi snímky mění nohy.
- Tempo a délky cest: `TUNE.expedition` v `js/data-tuning.js` (`cadence` = kroky za sekundu, `walkSteps`).

## Potřebné nástroje

- Python 3 s balíčky `numpy`, `scipy`, `Pillow` (`py -m pip install numpy scipy pillow`).
- Node 22+ jen pro `npm run check` / `npm run smoke` (hra sama Node nepotřebuje).

## Kde co je

| Co | Kde |
|---|---|
| Zdrojové soubory | `dev/walk/<třída>.webp` |
| Řezací skript | `dev/make_walk_frames.py` |
| Kontrola listu | `dev/check_walk_loop.py` |
| Vložení nové smyčky / rozejití a zastavení do zdroje | `dev/put_walk_loop.py` (`--ends`) |
| Figurína (vzor nohou) | `dev/walk/guide.png`, kreslí `dev/walk_guide.py` |
| Bojová postava a snímky | `assets/h-<třída>.webp`, `assets/h-<třída>-w0.webp` … `w19.webp` |
| Nastavení animace | `WALK_ANIM` v `js/data-classes.js` |
| Výběr snímku podle vzdálenosti | `walkFrame` / `heroWalk` v `js/scene-sprites.js` |
| Délka a průběh chůze | `gaitTween` a spol. v `js/expedition-walk.js`, `TUNE.expedition` v `js/data-tuning.js` |
| Pochůzka jednoho hrdiny k objektu | `js/expedition-errand.js` |
