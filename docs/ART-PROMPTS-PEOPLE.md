# Gemini prompts: people met on the Mountain Road

Owner 2026-12-25: "meeting people would be nice too". One at most between two camps, about every other stretch; each offers one thing, take it or walk on. What each does is a **proposal**
(`docs/PLAN-ROAD.md`), only the gambler (today's wager) is agreed. They stand on the right of the road scene, facing LEFT towards the party, about as tall as a hero.
They are living people, so they are painted like the **heroes** (clear ink outline, worn colours), never like the foes (black rags, teal glow). They only stand: one picture each, no parts sheet.

**Painted (2026-12-25).** Ten cut figures, darkened to the heroes' range of black, wait in `docs/proto-road/people/p-*.webp` with both sheets and `cut.py` (paths inside are the old scratch folder's).
Eight come from the second, harsher sheet; the surgeon and the soldier (mirrored) from the first, because the second sheet drew a freezing scribe and a woman with a boat hook in their place.
Left to clean: a few white slivers (surgeon's elbow, hurdy-gurdy strap). The second message that made them harsher: "about half of every figure must be solid black ink shadow, thick rough uneven outlines,
hard-edged light, gaunt faces partly hidden in shadow, grim gothic graphic novel, not a children's book".

## How to work
1. One Gemini chat. Upload the style picture (four heroes on white: hunter, pilgrim, hussite, alchemist from `assets/h-*.webp`), paste the **first message**.
2. Then one message per person. 3-4 variants of each, pick the one closest to the heroes. When a figure starts to look like the one before it, open a new chat and begin again from 1.
3. PNG on white, named as in the heading. Cut with `python tools/cutout.py <png> assets/p-<name>.webp 640 900`.

## All eight on one sheet (owner's wish; the separate messages below are the way to redo one of them)
Upload the style picture with it. Ask for the largest size; a figure needs about 900 px of height. I cut the sheet into eight pictures.
```
Create ONE wide character sheet (landscape 16:9, highest resolution you can make) with EIGHT different characters for my dark gothic RPG, in 2 rows of 4.

STYLE: the attached picture shows my heroes. Use it only as the style reference: the same hand-painted ink-and-paint look, dark ink outlines, rough brushwork, worn muted colours, realistic adult proportions. Do not copy these four people. The world is a snowbound old Bohemia between the late Middle Ages and the Thirty Years' War. No top hats, no modern clothes.

RULES FOR EVERY CHARACTER:
- full body from head to feet, all eight drawn at the same scale, both feet visible
- every one faces LEFT in three-quarter view, standing calmly and waiting, not fighting
- wide empty white space around each one: figures, tools and cloaks must never touch or overlap each other or the edge of the picture
- ordinary living humans, tired and cold and a little strange: no monsters, no skull faces, no magic glow
- thick winter clothes, a little snow and frost on shoulders and hats, light falling from the left
- pure flat white background: no ground, no shadows under the feet, no scenery, no falling snow, no text, no numbers, no frames or lines between them

TOP ROW, from left to right:
1. The gambler: lean man of fifty, threadbare plum-coloured doublet and short cape, wide-brimmed hat with a broken feather, long grey scarf. Holds out an open palm with two bone dice, a folding gaming board at his hip, a thin polite smile.
2. The charcoal burner: broad stooped woman of sixty, face black with soot, leather apron over a brown sheepskin coat, ember-orange kerchief, tall wicker basket of charcoal on her back. Holds up a small brass oil can with a long spout, a tiny lit amber lantern on her belt.
3. The wounded traveller: pale young man leaning on a forked branch as a crutch, one leg wrapped in torn cloth, faded green travelling cloak, satchel with rolled maps. Holds out a crumpled hand-drawn map. No gore.
4. The old messenger: very old, thin, bent man with a big white moustache, worn dark blue tabard with a faded coat of arms, brass post horn across his chest, a huge overfull leather mail bag with sealed letters. Both hands on a walking stick.

BOTTOM ROW, from left to right:
5. The smuggler: small wiry woman of thirty-five in a white-grey hooded cloak, mustard yellow scarf, a pack-frame with small barrels, bundles and snowshoes on her back. One finger on her lips, the other thumb pointing back over her shoulder, amused eyes.
6. The barber-surgeon: tall gaunt unshaven man of forty-five with small round spectacles, long bottle-green coat with rolled-up sleeves, stained linen apron, an open wooden case with tools and brown bottles hanging in front of him. Holds up a curved needle with thread and looks at it.
7. The soldier without a company: big man of forty with a grey-streaked beard, worn leather buff coat, dented breastplate, torn brick-red sash, rolled blanket over the shoulder, rags round his boots. Leans on a pike with a broken tip, no taller than one head above him, and holds out an empty tin bowl.
8. The blind hurdy-gurdy man: stout old man with a wooden leg, patched dark brown coat, too many scarves, fur cap, a cloth tied over his eyes, a tame raven on his shoulder. Plays a carved hurdy-gurdy with peeling gold and dark red ornaments, a smile a little too wide.

Eight people, eight clearly different silhouettes, no one repeated, nothing else in the picture.
```

## First message
```
I am making characters for a dark gothic RPG set in a snowbound old Bohemia, a dark fairy-tale time between the late Middle Ages and the Thirty Years' War, at night. No top hats, no bowler hats, no modern uniforms. The attached picture shows my heroes. Use it ONLY as the style reference: same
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
The gambler: a lean man of about fifty in a once elegant, now threadbare plum-coloured doublet and short cape, a wide-brimmed hat with a broken feather, fingerless gloves and a long grey scarf. He holds out his
left hand, palm up, with two bone dice on it. The other hand rests on a small folding gaming board hung at his hip. A thin, polite smile, one raised eyebrow, a gold tooth. He looks like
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
The wounded traveller: a young man leaning heavily on a rough forked branch used as a crutch, one leg stiff and wrapped in a torn, stained cloth. A long travelling cloak of faded green wool,
a satchel with rolled maps sticking out, a soft wide hat pushed back, pale face, wet hair on the forehead. With his free hand he holds out a crumpled, hand-drawn map towards the left.
Exhausted but hopeful. No gore, the wound is covered. Strong colour: faded green.
```
## 4. person-messenger.png
```
The old messenger: a very old, thin, bent man with a big white moustache in a worn dark blue courier's tabard with a faded coat of arms, over a thick coat with a red collar, a small felt cap with
ear flaps, a curled brass post horn on a cord across his chest. A huge, overfull leather mail bag drags his shoulder down, folded sealed letters stick out of it. Both hands on a walking stick in front
of him, knees slightly bent, one foot turned in: every step hurts, and he will still deliver. Dignified, stubborn. Strong colour: messenger blue.
```
## 5. person-smuggler.png
```
The smuggler: a small, wiry woman of about thirty-five in a white-grey hooded winter cloak meant for hiding in snow, dark clothes under it, a scarf over her chin, snowshoes tied on her back
over a flat pack-frame of small tied-up barrels and bundles. One finger lies on her lips, the thumb of the other hand points back over her shoulder. Sharp, amused eyes. Strong colour: a mustard yellow scarf.
```
## 6. person-surgeon.png
```
The barber-surgeon: a tall, gaunt man of about forty-five with small round spectacles pinched on his nose and a tired, unshaven face. A long bottle-green robe-like coat with rolled-up sleeves in spite of the
cold, a stained linen apron over it, a wooden case with saws, needles and brown bottles hanging open in front of him on a strap, clean bandages over one forearm. He holds a curved needle with
thread up and looks at it, not at you. Unsettling but honest. No blood dripping. Strong colour: bottle green.
```
## 7. person-soldier.png
```
The soldier without a company: a big man of about forty with a frostbitten nose and a grey-streaked beard, in the worn leather buff coat and dented breastplate of a mercenary of the Thirty Years' War, a
torn brick-red sash across it, a blanket rolled over the shoulder, a simple iron pot helmet hanging at his belt, rags wound round his boots. He leans on a long pike with a broken tip and
holds out an empty tin bowl. Hungry, ashamed, dependable. Strong colour: brick red.
```
## 8. person-hurdy.png
```
The hurdy-gurdy man: a stout old man with a wooden leg, a dark brown patched coat with too many scarves and a shapeless fur cap, a strip of cloth tied over his blind eyes. Across his belly hangs an
old, richly carved wooden hurdy-gurdy with peeling gold ornaments, his right hand turns its crank, his left lies on the keys. A tame raven sits on his shoulder. A smile that is a little too
wide. Strong colour: peeling gold and dark red on the instrument.
```

## Fix lines
"He must face LEFT, towards the left edge" · "whole figure with both feet inside the frame, more white space around" · "pure white background, remove the shadow under the feet" · "less photo, less 3D: ink outlines
and flat painted shadows like my heroes" · "a normal human face, not a skull or a zombie" · "do not repeat the coat of the previous character".
