# Texts and languages

## Premise and tone (owner decision, 2026-12-22)
- **Never name the mountain** (owner, 2026-12-22): no "Ještěd" anywhere a player can read. It is the mountain, the summit, the tower,
  the Mountain Road; its picture stays. The code does not use the name either; `npm run check` enforces it for the texts.
- The player is the **reeve** (rychtář) of a ruined village beneath the mountain, elected because nobody else raised a hand. The village stood
  empty for thirty winters. The player **inherits nothing** and does not own the Hollow Estate: it belongs to the old lord's family,
  whose crests, busts, silver and portraits turn up in finds.
- Three places on the Mountain Road, each with a master who gives a seal: the Steward, the Perkmistr, Krakonoš. The bosses know the
  party's names; nobody has explained why. The final boss is not built, so no text may promise him yet.
- **The Hollow Estate is one of three places, not the whole game.** It was once the only level, and old texts treated it so. A text shown in the
  village, on the road, in the Mine or on the Summit (or in any of them: epitaphs, class descriptions, fleeing, warnings) must not speak as if
  the party were in the house: no "the estate provides", "the house", doors or corridors there. The family's things may turn up anywhere.
- A text says only what the game does: where a thing comes from, who joins whom (a freed hero joins the roster, not the party).
- Voice: gothic, dry, short. The narrator is polite and unhelpful. Rules texts are plain and read their numbers from `TUNE`.
- Class descriptions and texts about heroes avoid he/she: most classes can be of either sex. Four are always women (Grave Warden, Frost Witch, Censer Pilgrim, Hourglass Nun).
- A week passes with an expedition **or** a week at home: say "next week", not "after the next expedition".

## One thing, one name (owner, 2026-12-23)
Rules texts, buttons and labels use only the left column; narration may vary.

| Say | Not | What it is |
|---|---|---|
| crossroads (road), room (Estate, Mine, prisons), clearing (Summit) | step, leg, stretch, depth | one move on the map: costs light, and stress in the dark |
| signpost (road, Summit), door (Estate, Mine, prisons) | sign, board, trail sign | what you tap to move on (the Notice Board is a house) |
| curio | discovery, wayside find | an object to investigate; "finds" = curios and stashes together |
| stash | strongbox | loot on the road. A Locked/Snowbound Strongbox is a curio |
| lean-to | shelter | the road's one-time resting place |
| spare trinkets | trinket chest, strongbox | trinkets no hero wears (there is no chest to see in the village) |
| foe | enemy, battle (as a place label) | |
| pack, supplies | bag, provisions | what the party carries; the usable things in it |
| Supplies, the Supplies house | storehouse, store | the house where supplies are bought and kept (`G.store`); what lies there is "in stock" |
| Archive, the archivist | library, chronicler, scribe (a person on the road) | the house that sells the chronicle (a page a week) and the notes on foes |
| expedition | run, trip | from Embark to the summary |
| HP | health | |
| burn oil | pour oil | |
| shadow | omen, telegraph, intent | the warning of a foe's big attack; the foe "casts" it, a stun "breaks" it (intent = the small label in a boss's room) |
| open | exposed, vulnerable, staggered | a foe whose big attack was spoiled, or that a hero has dragged or shoved: the next hit on it is a sure critical |
| level | | how experienced a hero is, or how far a house is built up; a new house is level 1 (`shownHouseLevel`) |
| +5 accuracy, −20% protection, +15% damage, +2 speed | ACC, PROT, dmg, SPD, a bare −20 | every number that changes a figure, from `modWords` (js/data.js); a skill that costs its user something says "self:" |
| trinket | find, named find | what a hero wears; "finds" = curios and stashes together |
| +1, +2 (weapon, armour, skill training) | level 1 weapon | how far a hero's gear or training is improved |
| wager, stake | bet | the gambler's offer on the road, and the gold put down for it |
| recruit | arrival, volunteer, hero for hire | whoever steps off the coach (`newArrival`, `seatVolunteer` in the code) |
| spoils | loot (as a noun) | what an expedition brings home: gold, crests, busts, trinkets (the stash is still "looted") |
| quest | mission | `MISSIONS` in the code |
| fight | battle, combat | |
| demolish | pull down | a house or a worksite |
| Level 3 | level 3 | a capital before a number, for heroes and houses alike |

`check` refuses only a part of this list (`NAMES` in `tools/texts.mjs`: arrival, volunteer, for hire, mission, loot, battle, enemy, health, experience, a small "level 3"; and ACC, PROT, SPD, dmg). It does not look
into data tables, the Archive, the worksites and the visitors. The rest is kept by hand.

## One way to write it (2026-12)

- **Capitals** belong to names (places, houses, worksites, items, skills, quests, people). Every other button, title and label is a
  sentence: "Ride home", "Begin a new campaign".
- **Numbers**: 12,840 and −5, with a real minus. The slots of `Tx`/`Txn` do it by themselves; elsewhere `numT(n)`, and gold is always `gFmt(n)`.
  Only the purse on an expedition shortens (12.8k from 10,000 on). Counts of a whole are `4/6`.
- **Messages** (`toast`, `msgNote`) end with a full stop: `endStop` adds it. A prompt (`hint`) and the reason under a button have none.
- **Questions**: `confirmModal(question, act, 'Flee')`: the button names what it does, never "Yes"; the way back stands first and holds the focus.
  The same order everywhere: way back left, deed right (also Dismiss on the hero page and the end of the campaign).
- **What you cannot pay**: the button is off and under it stands what is missing, "Need 130g more" (`pgBuy`, `goldShort`), never the whole
  price again; when nothing on the page can be paid, one amber line on top says so (`pgWhy`). Nothing may send the player to upgrade a house
  at its last level (`houseAtTop`).
- **What a payment did**: `−100g · New recruits step off the coach.`: the price, then a sentence with a capital.
- **Closing**: whatever is open goes by its cross, Esc and the phone's Back alike.
- `dev/dev-same.js` (smoke steps "same: ...") checks numbers, messages, title faces, the colour of gold, closing, missing gold,
  the order of choices and one thing shown in two places on the real screens.

## How a text reaches the screen (`js/i18n.js`)
English in the code is the key; a pack maps it to another language, and anything missing falls back to English.

| Use | For |
|---|---|
| `Tx('Need {cost}g more',{cost})` | one text; slots in braces, values are raw HTML (escape names with `esc`) |
| `Txn(n,'{n} hero','{n} heroes')` | a count; packs give every plural form of their language |
| `Tx('length::short')` | the same English word with two meanings: the part before `::` is never shown |
| `heroT(h)` / `heroTF(h)` / `unitT(u)` | slots `{h}` first / full name, `{who}` a fighter, each with `{g}` = the gender |
| `TxList([..])` | texts kept in English in a save and shown later with `Tx(value)` (road names) |
| `localize(TABLE,'n d')` | texts of a data table; all calls are at the end of `js/data-summit.js` |

Write **whole sentences**, never pieces glued together: word order differs between languages. `Tx()` takes only literals
(`'a '+'b'` over two lines and `cond?'a':'b'` are fine); `npm run check` fails otherwise.

**Names and rules.** Quirks, afflictions, virtues, trinkets, skills and curios have a `key` (`stableKeys`): the English name they were first
written with. Saves, rules and picture choices use the `key`, so renaming or translating `n` is safe and old saves work.
To reword one in English, put the old name in the table as `key:'..'`.

## Adding a language
1. Create `js/lang/<code>.js`. `npm run texts -- --todo=cs` prints every missing entry to fill in:
   ```js
   LANG_PACK={plurals:['one','few','many','other'],words:{   // Intl.PluralRules categories, in the order the forms are listed
    'Need {cost}g more':'Chybí {cost} zl.',
    '{n} hero|{n} heroes':['{n} hrdina','{n} hrdinové','{n} hrdiny','{n} hrdinů'],
    '{h} is cured of {moodName}':'{h} {g:byl vyléčen|byla vyléčena}: {moodName}',
    '{who}’s {skill} misses {target}.':'{who}: {skill} míjí {target.acc}.'},
    forms:{'Mrazivý ghúl':{acc:'Mrazivého ghúla'}}};          // other cases of a name as it is shown, for {slot.acc}
   ```
2. Add it to `LANGS` in `js/i18n.js`. Settings then shows the language choice; on first start the game follows the device's language.
3. `npm run texts` counts what is translated and lists what is no longer used, `npm run texts -- --todo=cs` lists what is missing; `check` fails on wrong slots or a wrong number of plural forms.
4. Look at it with `?lang=cs`. Fonts cover Latin scripts with Central European letters, not Cyrillic, Greek or Asian scripts.

Agreed for Czech: keep the game title, hero names and folklore names (Krakonoš, Perkmistr, Vodník ...); translate classes, skills, items,
places and English-named enemies.

**Testing without a language:** `?lang=xx` stretches every text and puts it in ⟦ ⟧. Text without brackets is not wrapped; a label that breaks
is too tight for a longer language.
