# TODO — Putující Lucerna, sousedství a systém Tepla / Mrazu

Nahrazení klasického 4-rankového omezení schopností (styl *Darkest Dungeon*) vlastní mechanikou založenou na **Putující Lucerně**, sousedství v družině a kontrastu **Tepla a Mrazu**.

> **Pozn. ke stavu hry (2026-12-13):** hrdina si do boje bere **4 z 5 dovedností** (`h.kit`, `TUNE.combat.kitSize`, volba na stránce hrdiny v Rosteru) — bod „všech 5 dovedností z jakékoli pozice“ v sekci 1 s tím počítej. Na cestě se olej a jídlo dají použít jen v táboře a pochodeň ubývá rychleji (`TUNE.exterior.torchStep`); přístřešky *Hunter’s Lean-To* se už negenerují (staré savy je ještě načtou). Útěk na cestě stojí zlato a světlo (`fleeGoldDrop`, `fleeTorch`) a vrací družinu k předchozímu rozcestníku (nepřátelé zůstávají na svém rozcestí). Lucerna už ve hře existuje jako **ukazatel světla**: sklo o 4 tabulkách = 4 pásma světla (`lanternGlass`, `torchEffects(band)`), tlačítko Light vedle Map otevírá panel lucerny (`js/scene-lantern.js`, klávesa L); v táboře se lucerna postaví na zem (`lanternBody`). Na to Putující Lucerna v sekci 2 navazuje.

## 1. Zrušení rank-locku schopností
- [ ] Odstranit `from` omezení schopností (všech 5 dovedností hrdiny lze použít z jakékoli pozice v družině).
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
- [ ] Promítnout mechaniku Tepla/Mrazu a Putující Lucerny i do nekonečného exteriéru *The Ještěd Road* (`js/expedition-exterior.js`, `js/scene-exterior.js` — např. zrychlené prochladnutí v hlubších pásmech/vánici a zahřívání v přístřešcích *Hunter’s Lean-To*).

## Dotčené soubory (orientační přehled)
- `js/data-classes.js` — úprava definic dovedností (bez `from` rank-locku, teplé/mrazivé efekty a komba)
- `js/data-enemies.js` — úprava cílení a mrazivých efektů nepřátel
- `js/combat.js` — `usableSkills()`, `validTargets()`, stav nositele Lucerny, logika předání Lucerny a nabíhání Mrazu
- `js/scene-skillbar.js` — karty dovedností bez rank teček, ovládání pro předání Lucerny (`combatBelt`)
- `js/scene-passes.js` & `js/scene-figures.js` — odstranění rank diamantů, vykreslení světelného/teplého kuželu Lucerny
- `js/scene-plates.js` — ukazatel Tepla / Mrazu a označení nositele Lucerny
- `js/embark.js` — sestavení družiny podle sousedství kolem Lucerny
- `js/expedition.js` & `js/expedition-exterior.js` — provázání paliva Lucerny a chladu při průzkumu panství i na cestě pod Ještědem
- `js/scene-exterior.js` — vizuální světlo a teplo Lucerny v exteriéru (včetně odrazu ve zmrzlém potoce)

---

# TODO — Specializace domů (strategie ve stavbě vesnice)

**Proč:** stavba dnes nenutí k volbě. Všech 9 domů zabere 33 ze 100 polí, přesun je zdarma, každý dům má jednu cestu vylepšení a hráč nakonec vlastní všechno.

**Nápad:** na úrovni 2 si hráč u každého ze 6 vylepšitelných domů vybere **jednu ze dvou verzí**. Vzniká tak plán kampaně: pár elitních hrdinů, nebo velký a nahraditelný roster. Žádná nová měna, obrazovka ani týdenní povinnost.

První návrh (čísla a účinky určí až ladění):

| Dům | Buď | Nebo |
|---|---|---|
| **Blacksmith** | *Weaponsmith*: limit zbraní o 1 výš | *Armourer*: limit zbroje o 1 výš |
| **Guild Hall** | *Masters*: limit dovedností o 1 výš | *Drill yard*: rekruti přicházejí už vycvičení |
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

# TODO — Zlatý důl (místo u cesty, kde pracuje jeden hrdina)

**Nápad:** hráč na Ještěd Road najde důl, vybojuje ho, otevře za zlato a pošle do něj **jednoho hrdinu**. Z RTS si bereme jen „zaber místo, pošli dělníka, sleduj, jak území roste“; nic neběží v reálném čase.

První návrh (čísla určí až ladění):

- **Získání:** důl leží u cesty (např. u kempu 3); vyhrát tam boj a zaplatit otevření.
- **Kdo smí kopat:** jen hrdina **aspoň na Level 2** (zobrazená úroveň, v kódu `h.level>=1`). Rekruti na Level 1 jsou zdarma, takže by důl jinak nic nestál.
- **Výnos:** cca 100–150g po každé výpravě, která posune týden („Turned back“ nic nevyplatí). Stejný pro všechny hrdiny.
- **Cena:** hrdina nesmí na výpravu, dál zabírá místo v rosteru a pomalu nabírá stres; při 100 stresu z dolu odejde domů.
- **Bez týdenního klikání:** hrdina kope, dokud ho hráč neodvolá (kdykoli a zdarma).

- [ ] Rozhodnout o najatých veteránech: po 4 dokončených misích přijíždí asi 40 % rekrutů rovnou na Level 2 za 100g, takže by se zaplatili zhruba za jednu výpravu. Možnosti: kopat smí jen hrdina, který už s družinou byl na výpravě, nebo zvednout hranici na Level 3.
- [ ] Pojistka jako u Abbey: do dolu nejde poslat hrdinu, když by nezbyli čtyři připravení (`restLeavesShort`).
- [ ] Nejdřív postavit **jen zlatý důl**: jeden obrázek na mapě, jeden boj a jednoduchá stránka s výběrem hrdiny. Hrdina je u dolu vidět.
- [ ] Sepsat výnos a cenu do `docs/DESIGN-ECONOMY.md` a ověřit, že důl nenahrazuje výpravy.
- [ ] Později, když to baví: další místa (lovecká chata → příděly, zřícená kaple → erby), nejvýš tři celkem.
- [ ] Později: nestvůry občas důl obsadí. Nevyplácí, dokud ho družina znovu nevybojuje, a hrdina uteče domů se stresem. Samotná vesnice se nikdy nenapadá.
