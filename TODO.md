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

# TODO — Pracoviště a růst vesnice (osada → vesnice → městečko)

**Nápad:** vesnice roste **ven**. Hráč kácí les kolem ní; každá mýtina je **parcela** pro jedno **pracoviště**, kam pošle jednoho hrdinu. Pracoviště vyrábějí to, co hra už používá (zlato, příděly, olej, ◆) — žádná nová měna. Nic neběží v reálném čase. Všechna čísla jsou první návrh pro ladění.

**Stupně vesnice:**

| Stupeň | Podmínka (návrh) | Co otevře |
|---|---|---|
| **Osada** (dnešní stav) | start | 9 domů jako dnes |
| **Vesnice** | dosažen camp 3, stojí 5 domů, vymýcení ~600g | mapa o jeden prstenec větší, **2 parcely** |
| **Městečko** | dosažen camp 7, stojí všech 9 domů, vymýcení ~1 200g | další prstenec, **3. parcela** |

**Kde je tlačítko „Vymýtit les“ (žádné nové tlačítko v rozích mapy):**

- **Build mód, lišta `＋ Add building` (`.vtray`):** poslední řádek „Vymýtit les — 600g“ s podmínkami jako fact chips (`Camp 3 ✓`, `Houses 4/5`, `600g`). Dokud nejsou splněné, je zamčený s důvodem, stejně jako dnes `Need Ng`.
- **Na mapě:** na okraji lesa, kudy vesnice poroste, stojí kreslený kolík s páskou a pařezy (kresba za běhu). Klepnutí otevře stejnou nabídku; po vymýcení je tam nová mýtina s parcelami.
- **Nástěnka / Journal:** řádek „Vesnice může růst“ v `villageNeeds()`, jakmile jsou podmínky splněné; klepnutí otevře Build mód s lištou (jako dnes u nepostavených domů).
- Stavba pracoviště na parcele pak funguje jako stavba domu: Build mód, výběr z lišty, umístění na volnou parcelu.

**Pracoviště (5 druhů, ve hře nejvýš 3):** místo odhalí Cesta při prvním dosažení tábora.

| Pracoviště | Od tábora | Týdenní výnos (dělník Lv 2) | Proč ho vzít |
|---|---|---|---|
| **Zlatý důl** | 3 | ~120g | čistý příjem |
| **Lovecká chata** | 1 | 3 příděly rovnou do skladiště | nepodléhá pozdnímu zdražení zásob (×1,5) |
| **Svíčkař** | 2 | 8 oleje do skladiště | totéž pro světlo |
| **Kameník** | 5 | 1 ◆ každý druhý týden | rychlejší upgrady budov (◆ = 170g u brokera) |
| **Strážní věž** | 7 | žádné zboží: výhoda na Cestě (např. vidět záměry nepřátel v prvním boji) | bezpečí místo příjmu |

- Pracoviště se zbožím mají hodnotu ~100–170g týdně; všechna tři dohromady ≈ polovina výdělku jedné výpravy. Pomáhají, nenahrazují pochod.
- **Volba je strategie:** 5 míst, 3 parcely. Pracoviště **nemá trvalou listinu** jako domy: zbourat a postavit jiné stojí znovu plnou cenu.

**Dělník:**

- Jeden hrdina na pracoviště; musí být **aspoň Level 2** (v kódu `h.level>=1`) **a aspoň jednou byl s družinou na výpravě** (zavře mezeru „koupím veterána za 100g“).
- Výnos roste s úrovní: Lv 2 ×1, Lv 3 ×1,5, Lv 4 ×2. Nejlepší hrdina doma vydělá nejvíc, ale nejvíc chybí na Cestě.
- Dělník **dál zabírá místo v rosteru** (kapacita Dostavníku 10): tři dělníci + čtyři na výpravě = zbývají tři. Upgrady Dostavníku tím získají váhu.
- Stres ~+8 za týden; levná Taverna ho udrží v práci. Při 100 stresu práci opustí.
- Odvolání kdykoli a zdarma, hrdina je připravený ještě tentýž týden. Nejde poslat, kdyby nezbyli čtyři připravení (`restLeavesShort`, jako u Abbey).
- **Vyplácí se jen při posunu týdne** (výprava s bojem nebo kořistí). „Turned back“ nevyplatí nic.

**Vzhled stupňů (kreslený za běhu, ne nové malby):** lampy, zídky a stromy už kreslí kód (`vLamp`, zídky 0/1/2 v `js/village-art.js`, rozmístění v `js/village-deco.js`), takže stupeň mění hlavně kresbu kolem domů:

- **Osada:** louče na kůlech místo lamp, plaňkový plot (split-rail), víc lesa až k domům, užší vyšlapané cesty, méně lidí.
- **Vesnice:** dnešní kované lampy, kamenné zídky, palisáda kolem nové mýtiny, víc lidí a světel.
- **Městečko:** víc lamp a hustší světlo v oknech, kovaný plot u náměstí, dlážděná hlavní cesta, nejvíc lidí.
- Domy zůstávají malované (`assets/v-*.webp`); budoucí stupně domů jsou samostatný nápad. Pracoviště: buď malované výřezy jako domy, nebo kreslené v kódu jako lampy — rozhodnout u prvního pracoviště.
- Stupeň přidat do `VSTYLE`/`VGRID` (`js/village-state.js`, viz `docs/VILLAGE.md`) a ověřit `npm run smoke -- village` + `npm run shot -- village`.

**První krok:**

- [ ] Jen stupeň **Vesnice**: jedno rozšíření mapy a 2 parcely.
- [ ] Jen **zlatý důl** a **lovecká chata**.
- [ ] Jednoduchá stránka pracoviště (poslat / odvolat dělníka), dělník je vidět na mapě; výplata v `finishExpedition`.
- [ ] Louče/plot pro Osadu, lampy/zídky pro Vesnici (kreslené za běhu).
- [ ] Nový stav (`G.village.stage`, pracoviště a dělníci) nejdřív do `dev/types.d.ts`. Staré savy začínají jako Osada, nic se nerozbije.
- [ ] Sepsat do `docs/DESIGN-ECONOMY.md` (teď tam stojí „nové budovy se nepřidávají“) a simulací ověřit, že pracoviště nenahrazují výpravy.

**Později, jen když to baví:**

- [ ] Stupeň **Městečko**, zbylá tři pracoviště.
- [ ] Nestvůry občas obsadí pracoviště za palisádou: nevyplácí, dokud ho družina nevybojuje, dělník přijde domů se stresem. Strážní věž šanci snižuje. Samotná vesnice se nikdy nenapadá.
