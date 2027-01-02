# TODO

Otevřené úkoly. Pravidla, která už platí, jsou v `docs/RULES.md`, proč jsou taková, v `docs/DESIGN-*.md`, naměřená čísla v `docs/BALANCE-DATA.md`, co se kdy udělalo v `git log`.

1. **Konec hry a otevřené vyvážení** (dole): finální lokace, pozdní zlato. Hlavní směr.
2. **Specializace domů:** nápad, zatím nerozhodnuto.
3. **Putující Lucerna, Teplo / Mráz:** starší námět, z větší části překonaný (dole jen zkráceně).
4. **Tempo kampaně:** čtyři návrhy, žádný není postavený: `docs/PLAN-PACE.md`. Nová čísla (2027-01-01): `docs/BALANCE-DATA.md`.
5. **Přepady a nudné boje** (přepady hotové 2027-01-01, zbytek dole).

---

# TODO — Přepady a příliš lehké boje (owner 2027-01-01: vrátit se k tomu později)

- [x] **Přepad ve tmě zaskočí partu v přeházeném pořadí** (pod Bright, `exterior.ambushMix`): hotovo 2027-01-01, čísla v `docs/BALANCE-DATA.md`. Častější přepady ne: ubíraly výpravy.
- [x] **Lehké boje dělaly hlavně ⚔ rozcestníky a místnosti v lokacích**: od 2027-01-01 méně bojů a těžších (`docs/BALANCE-DATA.md`).
- [ ] **Opravdu těsných bojů je pořád málo** (asi 5 %). Dlouhé questy mají teď 3 až 4 prázdné místnosti.
- [ ] **Celé měření je starší než tyhle změny** a `sim fun` v něm počítal lehkých bojů víc, než jich bylo (62 % místo 48 %, opraveno 2027-01-01): `npm run sim -- report`, až bude hotový celý blok změn.

---

# Námět — Putující Lucerna, sousedství, Teplo a Mráz (starší, jen námět)

Místo ranků by v boji rozhodovalo, kdo stojí vedle lucerny:
- dovednosti by šly použít z každé pozice a na kohokoli;
- lucernu drží jeden hrdina a hřeje sebe a oba sousedy; místo Back / Fwd se lucerna předává;
- kdo stojí mimo, nabírá Mráz (pomalejší, nakonec zmrzne); Frost Witch a Wolf Hunter jsou v mrazu silnější; komba mezi teplem a mrazem.

**Proč se nedělá:** hra šla jinudy. Světlo je dnes informace (`docs/RULES.md` 12) a dovednosti, komba, stráž i přitahování nepřátel stojí na rancích
(`docs/DESIGN-SKILLS.md`, `docs/DESIGN-FOES.md`). Přestavělo by to celý boj. Původní podrobný návrh je v historii gitu tohoto souboru (do 2026-12-30).

---

# Námět — Specializace domů (strategie ve stavbě vesnice)

> **Pozn. 2026-12-24:** domy, upgrady i pracoviště za vesnicí se od teď staví týden, vždy jen jedna věc (`docs/RULES.md` 3). Nejdřív si to zahrát.
> Od stejného dne chodí do vesnice i **návštěvy** s volbou ze dvou možností (`docs/RULES.md` 6).
> Pokud bude dál chybět důvod přemýšlet, **kam** dům postavit, jsou připravené dva odložené nápady (změřené na kopii hry, 2026-12-24):
> **malá stavení** na 1 políčko místo upgradů (studna, stáj…; přidají úroveň každému vhodnému domu, kterého se dotýkají; cena o 25 % nižší než
> součet obou upgradů, jinak kampaň zpomalí) a **plány z cesty** (některá stavení jen za první splnění questu nebo za bosse).

**Proč:** stavba dnes nenutí k volbě. Všech 10 domů zabere 37 ze 100 polí, přesun je zdarma, šest domů má jednu cestu vylepšení, čtyři žádnou, a hráč nakonec vlastní všechno.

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

- [ ] Sepsat přesné účinky a ceny do `docs/RULES.md` 4 (dnes má šest domů jednu cestu vylepšení).
- [ ] Nejdřív vyzkoušet **Blacksmith a Stagecoach**, ostatní domy až podle toho, jestli volba baví.
- [ ] Volba verze na liště vylepšení domu (`pgUpgrade` v `js/village-pages.js`, pravidla v `js/hub-town.js`); uložit do savu (staré savy stačí výchozí hodnota).
- [ ] Pozdější změna verze: znovu zaplatit cenu vylepšení (zbourání a znovupostavení volbu nesmí obejít).
- [ ] Každá verze i úroveň domu je **vidět na mapě** (komín, okna, prapory, přístavek).

---

# TODO — Vesnice: co zbývá

- [ ] **Animace týdne doma** (owner 2026-12-22): když parta zůstane týden doma (`stayHome`, `js/village-works.js`), přehrát ve vesnici pěknou animaci; dnes jen potvrzení, zvuk a toast. Podoba zatím neurčená. Musí jít přeskočit a respektovat `reduce-motion`.
- **Později, jen nápady:** další parcely dál po cestě; svíčkař, kameník, strážní věž (nejvýš tři pracoviště); plány s trvalým účinkem (železo pro Kovárnu, kůže pro Tavernu); nestvůry občas obsadí pracoviště (vesnice se nikdy nenapadá).

---

# TODO — Konec hry: tři pečetě a finální boss na konci Cesty

**Rozhodnuto (owner, 2026-12-20/21):** hra má konec na **konci Cesty**. Hráč musí porazit **všechny tři bosse lokací**; každý dá pečeť. Teprve se všemi třemi lze
porazit **finálního bosse** v nové závěrečné úrovni, ne dřív. Smí přibýt nové úrovně, nepřátelé, třídy hrdinů a vyšší stropy hrdinů i budov. **Nové mechaniky ne**
(výjimka, owner 2027-01-02: dva zvláštní questy, spící služebnictvo v The Servants’ Wing je hotové, klepáči v The Thirteenth Level níže; jinak poslední byly Pracoviště a typy questů Vrcholu). Cesta zůstává otevřená (kouzlo průzkumu). Na staré savy se nehledí (hra nevyšla, žádný převod savů).

| | Místo | Boss | Stav |
|---|---|---|---|
| 1 | Hollow Estate (camp 6) | Steward → pečeť 1 | hotovo |
| 2 | Drowned Mine (camp 14) | Perkmistr → pečeť 2 | hotovo |
| 3 | Summit (camp 22) | Krakonoš → pečeť 3 | hotovo |
| **Finále** | **konec Cesty**, nová úroveň (jméno a téma zatím ne) | **finální boss, potřebuje 3 pečetě** | **udělat** |

## Otevřené
- [ ] **The Thirteenth Level: klepáči chtějí svůj díl** (owner 2027-01-02: nejdřív si zahraje The Servants’ Wing). Prozkoumat 9 místností místo 11; u každé skupiny boj o kořist, nebo jim nechat jídlo či olej a projít. Vyzkoušeno v simulátoru: nepřátelé ×1,2, `foeRooms` .45.
- [ ] **Finální úroveň** za Vrcholem: jméno a téma, mise (méně než 6, poslední je finální boss), ~6–8 vlastních nepřátel, 1 nová třída hrdiny (vězeň), trinkety. Postup: `docs/DESIGN-LOCATIONS.md`. Parta přijde na stropu: Level 6, výbava 7, 8 trinketů.
- [ ] **Výhra:** finální boss nastaví `G.campaignWon` (dnes to nedělá nic). Závěrečné okno s rekapitulací a volbou nová kampaň / jít dál už je hotové (`villageVictoryCheck`), jen dostane text k finále. Pečeti a jejich okna už fungují (`sealsHeld`, `villageSealCheck`).
- [ ] **Po výhře:** Cesta za finále jako nekonečný režim na skóre.
- [ ] **Pozdní zlato** (owner 2026-12-22: zatím ne, „uvidíme“): po Krakonošovi se hromadí, není za co utrácet. Možnosti: příprava finální výpravy jako velká útrata; opakování questů (dnes platí zlato, musely by platit jinak nebo něco stát); `lootPerCamp` .09 → .05 (změřené). Čísla: `docs/BALANCE-DATA.md`.
- [ ] **Slabší hráč v pozdní hře** ztrácí hodně hrdinů a ke Krakonošovi se často nedostane (`docs/BALANCE-DATA.md`, „Známá slabá místa“). Ověřit hraním, než se cokoli změní.
- [ ] **Vlastní nepřátelé Vrcholu:** 2–4 noví, ať poslední lokace nepůsobí jako Cesta (dnes má jen Alfu a Krakonoše).
- [ ] **Regionální nepřátelé na Cestě** (odloženo k finále): úsek k finále. Kraje už cestu obměňují od campu 3 (`TUNE.exterior.regions`), poměry skupin (`TUNE.exterior.comp`) se od campu 6 nemění. Potom znovu nafitovat `TUNE.locations.fit.road` (`npm run sim -- fights --camps=...`).
- [ ] **Změřit skutečnou délku hry** s lidmi: délka výpravy, počet týdnů, kde to nudí nebo trestá. Všechna dnešní čísla jsou od bota.
- [ ] **Uklidit kód pro staré savy** a do `CLAUDE.md` dopsat: žádná kompatibilita savů.

## Cíle tempa (owner)
Pečeti kolem týdne 15–20 / 35–40 / 55–60, finále ~70, 4–8 mrtvých za hru, vesnice hotová až v poslední čtvrtině, první Level 6 kolem 45–50. Jak si hra stojí: `docs/BALANCE-DATA.md`.
U každého velkého rozhodnutí nejdřív čísla a otázka, ne hotová věc. Neléčit symptomy (Death's Door zůstává).

## Nápady na změny mechanik (owner: „teď nechme být“, na později)
Padlý hrdina se nese místo Death's Door; zlom ze stresu podle povahy třídy; kuriozity jako pravidla pověstí. (Reakce na ohlášené útoky už ve hře je: stíny, `docs/DESIGN-FOES.md`.)
