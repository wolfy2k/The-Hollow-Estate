# TODO

Otevřené úkoly. Pravidla, která už platí, jsou v `docs/DESIGN-*.md`, naměřená čísla v `docs/BALANCE-DATA.md`, co se kdy udělalo v `git log`.

1. **Konec hry a otevřené vyvážení** (dole): finální lokace, pozdní zlato. Hlavní směr.
2. **Specializace domů:** nápad, zatím nerozhodnuto.
3. **Putující Lucerna, Teplo / Mráz:** starší námět, z větší části překonaný.
4. **Tempo kampaně:** čtyři návrhy, žádný nepostavený: `docs/PLAN-PACE.md`. Nová čísla (2026-12-30): `docs/BALANCE-DATA.md`.

---

# Námět — Putující Lucerna, sousedství a systém Tepla / Mrazu

Nahrazení klasického 4-rankového omezení schopností (styl *Darkest Dungeon*) vlastní mechanikou založenou na **Putující Lucerně**, sousedství v družině a kontrastu **Tepla a Mrazu**.

> **Pozn. 2026-12-22:** lucerna byla mezitím přestavěná jinak: **„světlo je informace“** (tma skrývá rozcestníky, dveře a úmysly nepřátel,
> zvedá stres za krok, bludičky; žádné násobiče poškození ani kořisti), viz `docs/DESIGN-ROAD.md`. Tento starší návrh Tepla/Mrazu je proto jen námět.

> **Pozn. ke stavu hry (2026-12-13):** hrdina má v boji **nejvýš 4 dovednosti**: tři od Levelu 1, čtyři od Levelu 3, z toho dvě si vybírá (`h.third`, `h.pick`), od Levelu 5 i mistrovskou (`docs/DESIGN-SKILLS.md`, od 2026-12-28) — bod „všechny dovednosti z jakékoli pozice“ v sekci 1 s tím počítej. Olej jde použít kdekoli, jídlo na Cestě jen v táboře; přístřešky *Hunter’s Lean-To* se už negenerují (staré savy je ještě načtou). Útěk na cestě stojí zlato a světlo (`fleeGoldDrop`, `fleeTorch`) a vrací družinu k předchozímu rozcestníku (nepřátelé zůstávají na svém rozcestí). Lucerna už ve hře existuje jako **ukazatel světla**: sklo o 4 tabulkách = 4 pásma světla (`lanternGlass`, `torchEffects(band)`), tlačítko Light vedle Map otevírá panel lucerny (`js/scene-lantern.js`, klávesa L); v táboře se lucerna postaví na zem (`lanternBody`). Na to Putující Lucerna v sekci 2 navazuje.

## 1. Zrušení rank-locku schopností
- [ ] Odstranit `from` omezení schopností (všechny dovednosti hrdiny lze použít z jakékoli pozice v družině).
- [ ] Zjednodušit nebo odstranit `to` omezení cílení (každý může mířit na kohokoli, případně zachovat jen jednoduché rozlišení blízko/kdokoli u nepřátel).
- [ ] Odstranit 4-tečkové ukazatele ranků ze skill karet (`pips()` v `js/scene-skillbar.js`) a číselné rank diamanty z podlahy bojiště (`js/scene-passes.js`).
- [ ] Upravit `usableSkills()` a `validTargets()` v `js/combat.js` tak, aby schopnosti nebyly blokovány pořadím v řadě.

## 2. Putující Lucerna a sousedství
- [ ] Zavést v družině jednu **hřejivou Lucernu**, kterou vždy drží právě jeden konkrétní hrdina.
- [ ] Lucerna hřeje **nositele a jeho bezprostřední sousedy** (hrdinu vlevo a vpravo v sestavě).
- [ ] Nahradit pohybová tlačítka `Back / Fwd` akcí **Předat Lucernu** (přesun teplého kuželu světla na jiného hrdinu během tahu, např. jako volnou vedlejší akci jednou za tah nebo za drobnou cenu).
- [ ] Přidat vizuální světelný kužel / teplou záři Lucerny na bojišti kolem nositele a jeho sousedů (`js/scene-passes.js`, `js/scene-figures.js`).
- [ ] Přizpůsobit obrazovku **Embark** (`js/embark.js`), aby pořadí družiny řešilo sousedství (kdo s kým tvoří „teplou trojici“) místo ranků `1–4`.

## 3. Mechanika Tepla a Mrazu (místo generické pochodně)
- [ ] Přidat hrdinům (a případně i nepřátelům) stav **Teplo / Mráz (Chill)** sledovaný na štítcích (`js/scene-plates.js`).
- [ ] **V dosahu Lucerny (V teple):** hrdinové neztrácejí tělesné teplo, pomaleji nabírají Stres a mohou využívat „teplé“ bonusy (léčení, ochrana, silnější světlo).
- [ ] **Mimo Lucernu (V mrazu / Ve stínu):** hrdinové každé kolo nabírají **Mráz (Chill)** — snižuje se jim `SPD` a při plném promrznutí **Zmrznou (Frozen)** (vynechají tah / berou bonusové poškození).
- [ ] Přidat vybraným třídám (`Frost Witch`, `Wolf Hunter`) schopnosti, které jsou **silnější ze stínu a mrazu**, aby mělo smysl nechávat je mimo Lucernu na hraně chladu.
- [ ] Navrhnout **tepelná komba** napříč třídami (`Frost Witch`, `Plague Alchemist` / `Incendiary`, `Lantern Knight`, `Wolf Hunter`): např. *Prochladlý* nepřítel se při fyzickém zásahu tříští za bonusový kritický zásah, *Zahřátý* hrdina shazuje Stres a odolává omrzlinám.

## 4. Napojení na průzkum panství a exteriéru
- [ ] Provázat současnou `EXP.torch` / olej (`oil`) v `js/expedition.js` s palivem a dosahem Lucerny mimo souboj (udržování tepla při průchodu chodbami zamrzlého panství).
- [ ] Promítnout mechaniku Tepla/Mrazu a Putující Lucerny i do nekonečného exteriéru *The Mountain Road* (`js/expedition-exterior.js`, `js/scene-exterior.js` — např. zrychlené prochladnutí v hlubších pásmech/vánici a zahřívání v přístřešcích *Hunter’s Lean-To*).

## Dotčené soubory (orientační přehled)
- `js/data-classes.js` — úprava definic dovedností (bez `from` rank-locku, teplé/mrazivé efekty a komba)
- `js/data-enemies.js` — úprava cílení a mrazivých efektů nepřátel
- `js/combat.js` — `usableSkills()`, `validTargets()`, stav nositele Lucerny, logika předání Lucerny a nabíhání Mrazu
- `js/scene-skillbar.js` — karty dovedností bez rank teček, ovládání pro předání Lucerny (`combatBelt`)
- `js/scene-passes.js` & `js/scene-figures.js` — odstranění rank diamantů, vykreslení světelného/teplého kuželu Lucerny
- `js/scene-plates.js` — ukazatel Tepla / Mrazu a označení nositele Lucerny
- `js/embark.js` — sestavení družiny podle sousedství kolem Lucerny
- `js/expedition.js` & `js/expedition-exterior.js` — provázání paliva Lucerny a chladu při průzkumu panství i na cestě pod horou
- `js/scene-exterior.js` — vizuální světlo a teplo Lucerny v exteriéru (včetně odrazu ve zmrzlém potoce)

---

# Námět — Specializace domů (strategie ve stavbě vesnice)

> **Pozn. 2026-12-24:** domy, upgrady i pracoviště za vesnicí se od teď staví týden, vždy jen jedna věc (`docs/DESIGN-ECONOMY.md`, sekce 3). Nejdřív si to zahrát.
> Od stejného dne chodí do vesnice i **návštěvy** s volbou ze dvou možností (`docs/DESIGN-ECONOMY.md`, 4b).
> Pokud bude dál chybět důvod přemýšlet, **kam** dům postavit, jsou připravené dva odložené nápady (změřené na kopii hry, 2026-12-24):
> **malá stavení** na 1 políčko místo upgradů (studna, stáj…; přidají úroveň každému vhodnému domu, kterého se dotýkají; cena o 25 % nižší než
> součet obou upgradů, jinak kampaň zpomalí) a **plány z cesty** (některá stavení jen za první splnění questu nebo za bosse).

**Proč:** stavba dnes nenutí k volbě. Všech 10 domů zabere 37 ze 100 polí, přesun je zdarma, každý dům má jednu cestu vylepšení a hráč nakonec vlastní všechno.

**Nápad:** na úrovni 2 si hráč u každého ze 6 vylepšitelných domů vybere **jednu ze dvou verzí**. Vzniká tak plán kampaně: pár elitních hrdinů, nebo velký a nahraditelný roster. Žádná nová měna, obrazovka ani týdenní povinnost.

První návrh (čísla a účinky určí až ladění):

| Dům | Buď | Nebo |
|---|---|---|
| **Blacksmith** | *Weaponsmith*: limit zbraní o 1 výš | *Armourer*: limit zbroje o 1 výš |
| **Guild Hall** | *Masters*: limit dovedností o 1 výš | *Drill yard*: rekruti přicházejí už vycvičení (pozor: hrdiny už cvičí Tábor veteránů) |
| **Stagecoach** | *Open road*: víc rekrutů a míst v rosteru | *Veterans' line*: méně rekrutů, ale jeden je vždy zkušený |
| **Tavern** | *Quiet hearth*: silnější úleva pro méně hrdinů | *Long tables*: slabší úleva pro více hrdinů |
| **Abbey** | *Cloister*: odstraní všechen stres | *Pilgrims*: menší úleva, ale na další výpravě hrdina nabírá méně stresu |
| **Sanitarium** | *Surgery*: levnější léčba Afflictions | *Study*: umí natrvalo upevnit dobrý quirk |

- [ ] Sepsat přesné účinky a ceny do `docs/DESIGN-ECONOMY.md` (dnes je to uzamčená specifikace s jednou cestou vylepšení).
- [ ] Nejdřív vyzkoušet **Blacksmith a Stagecoach**, ostatní domy až podle toho, jestli volba baví.
- [ ] Volba verze na liště vylepšení domu (`pgUpgrade` v `js/village-pages.js`, pravidla v `js/hub-town.js`); uložit do savu a doplnit starým savům, které už mají úroveň 2+.
- [ ] Pozdější změna verze: znovu zaplatit cenu vylepšení (zbourání a znovupostavení volbu nesmí obejít).
- [ ] Každá verze i úroveň domu je **vidět na mapě** (komín, okna, prapory, přístavek).

---

# TODO — Vesnice: co zbývá

- [ ] **Animace týdne doma** (owner 2026-12-22): když parta zůstane týden doma (`stayHome`, `js/village-works.js`), přehrát ve vesnici pěknou animaci; dnes jen potvrzení, zvuk a toast. Podoba zatím neurčená. Musí jít přeskočit a respektovat `reduce-motion`.
- [ ] **Hradba** (owner 2026-12-30, "keep wall on the list"): na počítači a na telefonu naležato vypadá koruna zdi jako řada plochých bílých kostek (`vWallAlong`, `js/village-wall.js`).
  Zeď z Blenderu owner odmítl: nechat dnešní kresbu a jen ji zlepšit (jako stromy), nejdřív obrázek vedle dnešní.
- **Později, jen nápady:** další parcely dál po cestě; svíčkař, kameník, strážní věž (nejvýš tři pracoviště); plány s trvalým účinkem (železo pro Kovárnu, kůže pro Tavernu); nestvůry občas obsadí pracoviště (vesnice se nikdy nenapadá).

---

# TODO — Konec hry: tři pečetě a finální boss na konci Cesty

**Rozhodnuto (owner, 2026-12-20/21):** hra má konec na **konci Cesty**. Hráč musí porazit **všechny tři bosse lokací**; každý dá pečeť. Teprve se všemi třemi lze
porazit **finálního bosse** v nové závěrečné úrovni, ne dřív. Smí přibýt nové úrovně, nepřátelé, třídy hrdinů a vyšší stropy hrdinů i budov. **Nové mechaniky ne**
(poslední byly Pracoviště a typy questů Vrcholu). Cesta zůstává otevřená (kouzlo průzkumu). Na staré savy se nehledí (hra nevyšla, žádný převod savů).

| | Místo | Boss | Stav |
|---|---|---|---|
| 1 | Hollow Estate (camp 6) | Steward → pečeť 1 | hotovo |
| 2 | Drowned Mine (camp 14) | Perkmistr → pečeť 2 | hotovo |
| 3 | Summit (camp 22) | Krakonoš → pečeť 3 | hotovo |
| **Finále** | **konec Cesty**, nová úroveň (jméno a téma zatím ne) | **finální boss, potřebuje 3 pečetě** | **udělat** |

## Otevřené
- [ ] **Finální úroveň** za Vrcholem: jméno a téma, mise (méně než 6, poslední je finální boss), ~6–8 vlastních nepřátel, 1 nová třída hrdiny (vězeň), trinkety. Postup: `docs/DESIGN-LOCATIONS.md`. Parta přijde na stropu: Level 6, výbava 7, 8 trinketů.
- [ ] **Výhra:** finální boss nastaví `G.campaignWon` a nový text `villageVictoryCheck` (dnes mluví o Stewardovi). Pečeti a jejich okna už fungují (`sealsHeld`, `villageSealCheck`).
- [ ] **Po výhře:** závěrečná obrazovka a rekapitulace, Nová kampaň / jít dál (Cesta za finále jako nekonečný režim na skóre).
- [ ] **Pozdní zlato** (owner 2026-12-22: zatím ne, „uvidíme“): po Krakonošovi se hromadí, není za co utrácet. Možnosti: příprava finální výpravy jako velká útrata; opakování questů (dnes platí zlato, musely by platit jinak nebo něco stát); `lootPerCamp` .09 → .05 (změřené). Čísla: `docs/BALANCE-DATA.md`.
- [ ] **Slabší hráč v pozdní hře** ztrácí hodně hrdinů a ke Krakonošovi se často nedostane (`docs/BALANCE-DATA.md`, „Známá slabá místa“). Ověřit hraním, než se cokoli změní.
- [ ] **Vlastní nepřátelé Vrcholu:** 2–4 noví, ať poslední lokace nepůsobí jako Cesta (dnes má jen Alfu a Krakonoše).
- [ ] **Regionální nepřátelé na Cestě** (odloženo k finále): další řádky `TUNE.exterior.comp` pro campy 10+, 15+ a úsek k finále; od campu 6 se dnes nemění. Potom znovu nafitovat `TUNE.locations.fit.road` (`npm run sim -- fights --camps=...`).
- [ ] **Změřit skutečnou délku hry** s lidmi: délka výpravy, počet týdnů, kde to nudí nebo trestá. Všechna dnešní čísla jsou od bota.
- [ ] **Uklidit kód pro staré savy** a do `CLAUDE.md` dopsat: žádná kompatibilita savů.

## Cíle tempa (owner)
Pečeti kolem týdne 15–20 / 35–40 / 55–60, finále ~70, 4–8 mrtvých za hru, vesnice hotová až v poslední čtvrtině, první Level 6 kolem 45–50. Jak si hra stojí: `docs/BALANCE-DATA.md`.
U každého velkého rozhodnutí nejdřív čísla a otázka, ne hotová věc. Neléčit symptomy (Death's Door zůstává).

## Nápady na změny mechanik (owner: „teď nechme být“, na později)
Padlý hrdina se nese místo Death's Door; zlom ze stresu podle povahy třídy; kuriozity jako pravidla pověstí; reakce na ohlášené úmysly nepřátel (krýt, uhnout, přerušit).
