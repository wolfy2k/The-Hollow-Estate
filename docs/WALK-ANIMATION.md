# Animace chůze hrdinů: jak přidat nebo vylepšit

Návod, jak do hry dostat nový list chůze od Gemini. Platí pro stávající i nové postavy.

## Stav (18. 12. 2026)

| Třída | Velký list 4×4 (`<třída>-sheet.webp`) | Nová 12snímková smyčka (`<třída>-loop.webp`) |
|---|---|---|
| knight | ano | **ano** |
| alchemist | ano | **ano** |
| cantor | ano | **ano** (smyčka má 3 kroky, viz `steps:3`) |
| harpooner | ano | **ano** |
| hunter | ano | ne (zatím 8 snímků; dva pokusy zamítnuty: kuše se měnila, nestejné kroky) |
| warden | ano | ne (8 snímků) |
| witch | ano | ne (8 snímků) |
| reaver, hussite, pilgrim, nun, zealot | ano | ne (8 snímků) |

## Jak to ve hře funguje (stručně)

- **Velký list 4×4** = 16 snímků: řada 1 rozejití (4), řady 2–3 smyčka chůze (8), řada 4 zastavení (4).
- **Smyčka 4×3** (volitelná) = 12 snímků jedné plynulé chůze. Nahradí 8snímkovou smyčku z velkého listu. Rozejití a zastavení zůstanou z velkého listu.
- První snímek velkého listu je zároveň stojící postava při průzkumu (soubor `assets/h-<třída>-w0.webp`). V boji se dál používá `assets/h-<třída>.webp`.
- Celá animace je řízená ušlou vzdáleností, ne časem. Rozejití pokryje první ~půlkrok, zastavení poslední ~půlkrok a smyčka střed, takže nohy neklouzou (`walkFrame` v `js/scene-sprites.js`).
- Tempo a délky cest: `TUNE.expedition` v `js/data-tuning.js` (`cadence` = kroky za sekundu, teď 2; `walkSteps` = délka úseku v krocích).

## Postup: nová smyčka pro existující postavu

1. **Do Gemini nahrát** `dev/walk/<třída>-sheet.webp` jako referenci. Je v něm i první figura, nic dalšího netřeba.
2. **Zadání** (anglicky, celé):

   > Use the attached image as the exact character reference: same design, proportions, weapon, shield/cloak orientation as in the attached sheet. Draw only a new walk loop.
   > Sprite sheet, 4 columns × 3 rows, 12 frames, **transparent background (PNG, no black or white fill), no ground shadow**. One seamless **walk loop only**: frame 12 must flow directly back into frame 1, **no standing, starting or stopping poses anywhere, frame 1 included**. Side view facing right, character stays in place, same scale, feet always on the same ground line, the character's height stays the same in every frame.
   > Exactly two steps, **6 frames per step**: frames 1 and 7 are the contacts (feet widest), frames 4 and 10 the passing poses (feet together). Every frame must be a **different** pose: no two frames alike.
   > **Keep the design identical in every frame**: the weapon stays in the same hand and position, same shield side, same cloak direction, same lantern hand; only the legs, the free arm and the cloth sway change.

3. **Zkontrolovat výsledek** (nejčastější vady, kvůli kterým se list zamítá):
   - neprůhledné pozadí (JPG, černé nebo bílé pozadí): **zamítnout**;
   - ve smyčce schovaný stoj (postava vyšší, nohy u sebe): **zamítnout**;
   - zbraň nebo štít se mezi snímky mění: **zamítnout**;
   - kroky nestejně dlouhé (např. 4 a 2 snímky), což vypadá jako kulhání: **zamítnout**;
   - jiná kresba než ve velkém listu (plášť na druhou stranu apod.): přechody z rozejití a do zastavení pak cuknou.

   Rychlá kontrola čísly (vypíše výšku postavy, rozkročení a změnu mezi snímky; rozkročení by se mělo pravidelně střídat široké → úzké → široké a změna mezi snímky by neměla padat pod ~10):

   ```powershell
   python dev/check_walk_loop.py C:\cesta\k\listu.webp
   ```

4. **Uložit** jako `dev/walk/<třída>-loop.webp` (WebP nebo PNG přejmenované na `.webp` nevadí, PIL to přečte).
5. **Rozřezat:**

   ```powershell
   python dev/make_walk_frames.py <třída>
   ```

   Skript smaže staré snímky `assets/h-<třída>-w*.webp`, vyřízne nové (rozejití 4 + smyčka 12 + zastavení 4 = 20 souborů), barevně je sladí se stojící postavou, srovná velikost a výšku nohou a vypíše řádek pro `WALK_ANIM`.
6. **Vložit vypsaný řádek** do `WALK_ANIM` v `js/data-classes.js` (nahradit řádek té třídy).
   - `step` = délka kroku jako podíl výšky postavy. Výchozí hodnoty jsou v `SHEETS` ve skriptu. Pokud nohy ve hře kloužou dopředu nebo dozadu, upravte `step` v obou místech: menší číslo = rychlejší kroky.
   - Pokud smyčka obsahuje jiný počet kroků než 2 (pozná se z rozkročení, viz bod 3), přidejte `steps:N` (jako má cantor).
7. **Ověřit:**

   ```powershell
   npm run check
   ```

   Ve hře: `index.html?fixture=explore&dev=1` (chůze chodbou), `index.html?fixture=stash&dev=1` (jeden hrdina jde k truhle), `index.html?fixture=exterior&dev=1` (silnice).

## Nová postava (úplně nový hrdina)

1. Gemini: velký list 4×4 (rozejití 4 / smyčka 8 / zastavení 4), průhledné pozadí, pohled z boku doprava. Uložit jako `dev/walk/<třída>-sheet.webp`.
2. Přidat třídu do `SHEETS` v `dev/make_walk_frames.py`: `'<třída>': (4, 4, 4, 4, .42)`.
3. Pokud `assets/h-<třída>.webp` (bojová postava) neexistuje, skript ji vyrobí z prvního snímku.
4. `python dev/make_walk_frames.py <třída>` a vypsaný řádek dát do `WALK_ANIM`. Třídu samotnou (`CLASSES` v `js/data-classes.js`) je potřeba přidat zvlášť.
5. Volitelně pak přidat 12snímkovou smyčku podle postupu výše.

## Potřebné nástroje

- Python 3 s balíčky `numpy`, `scipy`, `Pillow`:

  ```powershell
  pip install numpy scipy pillow
  ```

- Node 22+ jen pro `npm run check` / `npm run smoke` (hra sama Node nepotřebuje).

## Kde co je

| Co | Kde |
|---|---|
| Zdrojové listy | `dev/walk/<třída>-sheet.webp`, `dev/walk/<třída>-loop.webp` |
| Řezací skript | `dev/make_walk_frames.py` (`--timing` jen přepočítá časování z hotových snímků) |
| Kontrola listu | `dev/check_walk_loop.py` |
| Vyřezané snímky | `assets/h-<třída>-w0.webp` … |
| Nastavení animace | `WALK_ANIM` v `js/data-classes.js` |
| Výběr snímku podle vzdálenosti | `walkFrame` / `heroWalk` v `js/scene-sprites.js` |
| Délka a průběh chůze | `gaitTween` a spol. v `js/expedition-walk.js`, `TUNE.expedition` v `js/data-tuning.js` |
| Pochůzka jednoho hrdiny k objektu | `js/expedition-errand.js` |
