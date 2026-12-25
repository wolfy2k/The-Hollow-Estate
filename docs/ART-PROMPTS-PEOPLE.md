# Gemini prompts: people met on the Mountain Road

Owner 2026-12-25: "meeting people would be nice too". One at most between two camps, about every other stretch; each offers one thing, take it or walk on. What each does is a **proposal**
(`docs/PLAN-ROAD.md`), only the gambler (today's wager) is agreed. They stand on the right of the road scene, facing LEFT towards the party, about as tall as a hero.
They are living people, so they are painted like the **heroes** (clear ink outline, worn colours), never like the foes (black rags, teal glow). They only stand: one picture each, no parts sheet.

## How to work
1. One Gemini chat. Upload the style picture (four heroes on white: hunter, pilgrim, hussite, alchemist from `assets/h-*.webp`), paste the **first message**.
2. Then one message per person. 3-4 variants of each, pick the one closest to the heroes. When a figure starts to look like the one before it, open a new chat and begin again from 1.
3. PNG on white, named as in the heading. Cut with `python tools/cutout.py <png> assets/p-<name>.webp 640 900`.

## First message
```
I am making characters for a dark gothic RPG set in snowbound Bohemia around 1800, at night. The attached picture shows my heroes. Use it ONLY as the style reference: same
hand-painted ink-and-paint look, dark ink outlines, rough brushwork, worn muted colours. Do not copy these four people.
I will describe new characters one by one. Rules for every picture:
- exactly ONE person, full body from head to feet, completely inside the frame with space on all sides
- standing on the right side of a road and facing LEFT, three-quarter view, calm and waiting, not fighting
- an ordinary living human, tired, cold and a little strange: no monster, no skull face, no magic glow
- realistic adult proportions like the heroes, thick winter clothes, frost and a little snow on shoulders and hat
- muted palette with one stronger colour on each person; the only light is a small warm amber one, if I mention it; light falls from the left
- pure flat white background: no ground, no shadow on the ground, no scenery, no falling snow, no text, no frame
- portrait format 2:3, the figure fills about 85 % of the height
Answer only "ready". Then I will send the first character.
```

## 1. person-gambler.png
```
The gambler: a lean man of about fifty in a once elegant, now threadbare plum-coloured frock coat, a dented top hat, fingerless gloves and a long grey scarf. He holds out his left
hand, palm up, with two bone dice on it. The other hand rests on a small folding table board strapped to his hip. A thin, polite smile, one raised eyebrow, a gold tooth. He looks like
somebody who has been expecting you. Strong colour: plum.
```
## 2. person-charcoal.png
```
The charcoal burner: a broad, stooped woman of about sixty, face and hands black with soot, only the eyes and wrinkles clean. A heavy leather apron over a patched brown sheepskin coat, a
felt cap with ear flaps, thick mittens. On her back a tall wicker basket full of charcoal. In her left hand she holds up a small brass oil can with a long spout, on her belt hangs a tiny
lit lantern with a warm amber flame. Strong colour: ember orange, only in the kerchief round her neck.
```
## 3. person-wounded.png
```
The wounded traveller: a young man leaning heavily on a rough forked branch used as a crutch, one leg stiff and wrapped in a torn, blood-stained cloth. A long travelling coat of faded green
wool, a satchel with rolled maps sticking out, a tricorn hat pushed back, pale face, wet hair on the forehead. With his free hand he holds out a crumpled, hand-drawn map towards the left.
Exhausted but hopeful. No gore, the wound is covered. Strong colour: faded green.
```
## 4. person-postman.png
```
The old postman: a very old, thin, bent man with a big white moustache in a worn dark blue post uniform coat with brass buttons and a red collar, a flat peaked cap, a curled brass
post horn on a cord across his chest. A huge, overfull leather mail bag drags his shoulder down, letters stick out of it. Both hands on a walking stick in front of him, knees slightly bent, one
foot turned in: every step hurts, and he will still deliver. Dignified, stubborn. Strong colour: post-coat blue.
```
## 5. person-smuggler.png
```
The smuggler: a small, wiry woman of about thirty-five in a white-grey hooded winter cloak meant for hiding in snow, dark clothes under it, a scarf over her chin, snowshoes tied on her back
over a flat pack-frame of small tied-up barrels and bundles. One finger lies on her lips, the thumb of the other hand points back over her shoulder. Sharp, amused eyes. Strong colour: a mustard yellow scarf.
```
## 6. person-surgeon.png
```
The field surgeon: a tall, gaunt man of about forty-five with round wire glasses and a tired, unshaven face. A long bottle-green coat with rolled-up sleeves in spite of the cold, a stained white
linen apron over it, a wooden case with saws, needles and brown bottles hanging open in front of him on a strap, clean bandages over one forearm. He holds a curved needle with thread up to the
light and looks at it, not at you. Unsettling but honest. No blood dripping. Strong colour: bottle green.
```
## 7. person-soldier.png
```
The soldier without a regiment: a big man of about forty with a frostbitten nose and a grey-streaked beard, in the torn remains of a white Austrian infantry coat of the Napoleonic wars with brick-red
facings, a blanket rolled across the chest, a battered shako without its badge, rags wound round his boots. An old musket rests on his shoulder, muzzle up, he leans back slightly and holds out an empty
tin bowl. Hungry, ashamed, dependable. Strong colour: brick red.
```
## 8. person-organ.png
```
The organ grinder: a stout old man with a wooden leg and a crushed bowler hat, dark brown patched coat with too many scarves, eyes hidden behind small round smoked glasses. In front of him, on a
strap and a single wooden support pole, a painted barrel organ with peeling gold ornaments and a tiny lit candle on top with a warm amber flame. His right hand turns the crank. On top of the
organ sits a stuffed raven. A smile that is a little too wide. Strong colour: peeling gold and dark red on the organ.
```

## Fix lines
"He must face LEFT, towards the left edge" · "whole figure with both feet inside the frame, more white space around" · "pure white background, remove the shadow under the feet" · "less photo, less 3D: ink outlines
and flat painted shadows like my heroes" · "a normal human face, not a skull or a zombie" · "do not repeat the coat of the previous character".
