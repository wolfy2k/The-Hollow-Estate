# Gemini prompts: weak foes, the same pictures in better quality

**All forty foe pictures in the game now come from the magenta route (2026-12-31, end of this file).** The two restoration prompts below made the ten pictures before them; they are kept as a pattern.
The owner wants **the originals, only better painted**. A first try with new designs was turned down: "I preferred the original ones, they looked darker, more gothic". Its prompt asked for lighter colours, soft light
and new shapes; never ask for that again. What works: attach the old picture and ask for a **restoration**.

Picked from all 32 foes, large and at their size in a fight:

| Foe | What was wrong with the old picture |
|---|---|
| Hollow Servant | faces the player; small, dirty coloured edges |
| Headless Revenant | faces the player; smallest picture of any big foe (559 px), purple fringe |
| Porcelain Doll | cartoon outline of another style, glows white, half turned to the player |
| Carnival Puppet | so dark that it is lost in a room; loose strings look like scratches |
| Orloj Dancer | too thin: at its size in a fight only a few lines are left |
| Estate Hound | cut off at the back (no tail, half a hind paw); neon outline |
| Cellar Leech | very small (205x422), square white blocks on its head and back |
| Mora | same outline as the Widow and the Spinner; hard white patches for smoke |
| Rime Spinner | the thread is torn white blots; same outline as Mora |
| Bludička | white rings round the flames, hard white patches for mist |

Second batch of five (2026-12-31), repainted from scratch as solid silhouettes: no mist or smoke, so no white fringe:
Frost Ghoul (brightest foe after the White Alpha, 640 px, traced outline — the trace is gone,
he is shown as painted), Hollow Steward (a boss at 640 px, purple smoke, faced the player),
Krakonoš (looked at the player), Widow Wraith (246 px wide, neon) and Plague Ratcatcher
(white smoke). All five stand in profile at about 900 px. The Steward stands on his feet now, so he walks into the fight like the others
instead of coming down from above (`enterRoomCombat`, `js/combat.js`; the Widow still does).

Gemini did not turn the Servant and the Revenant to the side; the owner took them as they are.

## The two prompts
A **new Gemini chat** for each. Attach the picture, paste the whole prompt. Five in a row and not ten: each figure comes out about twice as big.
The attached pictures were the old `assets/e-*.webp` on white, 2560x1440, the leech cleaned of its blocks (not in git).

### A. Attach `original-A.png`

```
This is a RESTORATION, not a new design. I love these pictures and their dark gothic mood. The only problem is that they are small, blurry and damaged. Paint them again as the same picture in much higher quality.

KEEP exactly: every character, its body shape, pose, face, clothes, weapons and size compared to the others, the order from left to right, and all the colours. Keep the DARKNESS: near-black clothes and bodies in deep shadow, pale faces, hands and metal coming out of the dark, ragged torn edges, heavy black ink, rough brushwork, thin cold blue-green light on the edges. Do not make anything lighter, cleaner, prettier or more colourful. No comic-book look.

IMPROVE: sharp fine lines instead of blur, real texture in cloth, skin, metal and fur, well-drawn hands and faces, clear folds inside the dark clothes.

REPAIR only this:
1. Butler: turn his face and body a little more to the left, so he looks at the left edge and not at the viewer. Remove the orange and purple fringe on his outline.
2. Headless knight: turn his body a little more to the left. Remove the blue and purple fringe on his outline.
3. Doll: paint her in the same realistic style as the other four, with thinner outlines, dirtier and darker porcelain. Same dress, bonnet, black broken eye and scissors.
4. Puppet: only four thin dark strings instead of many. Make the diamonds on his costume a little easier to see.
5. Clockwork dancer: slightly thicker arms and legs and a slightly fuller skirt. Both feet on the ground.

CANVAS: wide landscape 16:9, the highest resolution you can. Exactly FIVE separate figures in one row, all facing LEFT, every one whole, with a white gap between them. Pure flat white background: no ground, no shadows on the ground, no scenery, no text.
```

### B. Attach `original-B.png`

```
This is a RESTORATION, not a new design. I love these pictures and their dark gothic mood. The only problem is that they are small, blurry and damaged. Paint them again as the same picture in much higher quality.

KEEP exactly: every character, its body shape, pose, face, clothes, weapons and size compared to the others, the order from left to right, and all the colours. Keep the DARKNESS: near-black clothes and bodies in deep shadow, pale faces, hands and metal coming out of the dark, ragged torn edges, heavy black ink, rough brushwork, thin cold blue-green light on the edges. Do not make anything lighter, cleaner, prettier or more colourful. No comic-book look.

IMPROVE: sharp fine lines instead of blur, real texture in cloth, skin, metal and fur, well-drawn hands and faces, clear folds inside the dark clothes.

REPAIR only this:
1. Black dog: the picture is cut off on the right. Paint the missing part: the whole back leg and the tail. Finer fur, and thinner, weaker blue lines on it.
2. Leech: this one is badly damaged. Paint the same black-green ringed worm in the same S-shape on its coil, with clean wet skin, small spines along the back and a sharp round mouth full of teeth, turned to the left.
3. Hooded ghost woman: the smoke at her feet is dark teal, thin and close to the dress. No white smoke.
4. Hooded spinner: three clear ice-blue threads run between her hands and the spindle, instead of the pale tangle. A little more frost on her shoulders and hem.
5. Drowned bride: keep the flame in her hand and the small flames, without white rings around them. The mist at her feet is dark teal, thin and close to the dress. No white mist.

CANVAS: wide landscape 16:9, the highest resolution you can. Exactly FIVE separate figures in one row, all facing LEFT, every one whole, with a white gap between them. Pure flat white background: no ground, no shadows on the ground, no scenery, no text.
```

## Fix lines (paste in the same chat)
- Too light, too clean or too different → `Too different. Go back to the attached picture: the same figures, the same darkness, the same colours. Only sharper and with finer detail.`
- One is wrong → `Same picture, but change only number 4, the puppet: ... Keep the others exactly as they are.`
- Somebody looks at the player → `Same picture, but turn number 1 fully into profile, facing left, only one eye visible. Change nothing else.`
- They touch → `Same picture, but with a wide empty white gap between the figures. Change nothing else.`
- Too dark → `Same picture, but lighten the dark clothes a little so that folds and details can be read. Change nothing else.`
- Too smooth → `Same picture, but with rougher ink lines and brushwork, like the attached picture.`
- Smoke, ground or a shadow → `Same picture on a pure flat white background, with no smoke, no ground and no shadow.`

## After Gemini (Claude)
1. Two figures that touch (the hound's tail lay over the leech) are parted by hand first. Then `python dev/make_foes.py <sheet> servant,revenant,doll,marionette,dancer` (keys in the order of the picture, rows parted by `/`)
   writes `assets/e-<key>.webp`. It keeps the painting's colours. New mist needs a line in `MIST`, a pale figure one in `PAPER` and `HOLE`. Look at them large, on a dark ground: holes, white specks, fringe.
2. `python dev/make_shades.py <key> ...`, its numbers into `SHADES` (`js/scene-omens.js`), a four-legged one's eye into `SHADE_EYE`. The Servant has no shade. Superiors with no picture of their own follow by themselves.
   The eye's place is measured on `assets/shade-<key>.webp`, not on the painting; a wrong one glows beside the head.
3. Its head for the small portraits (turn order, Archive): a line in `FOE_FACE` (`js/data-enemies.js`), measured on the new picture. `npm run smoke -- foes` says only when it is missing, not when it is old.
4. A wider picture makes a foe smaller on stage: `maxW` in `js/data-enemies.js` (the Hound, since he has a tail); `tall` sets the height (the Orloj Dancer, thin, stands taller than the other small foes).
5. `npm run verify`, then old and new side by side in a fight for the owner: `npm run shot -- "?fixture=combat&enemies=servant,doll,leech,hound"`.

## Magenta route (2026-12-31, all forty foes)
White paper leaves white dry-brush streaks and fringe that show as artifacts on the dark
ground. Painting gaunt figures on flat magenta (#FF00FF) and keying it out with
`python dev/make_foes_chroma.py <sheet> key,key,key` avoids them entirely; the tool unmixes
the colour, despills the magenta cast and shaves the 1px rim. Ask for fully opaque paint, no
dry-brush gaps, no smoke or mist, no bright outline, profile facing left, gaunt and slim —
"broad" or "solid" wording makes them fat. Done this way: all forty enemy sprites, in three batches
(ghoul, steward, krakonos, widow, ratcatcher; then doll, ghoul-sup, permonik, knight, cook,
bride, shade, widow-sup, revenant, vodnik, footman-sup, spinner-sup; then the remaining
twenty-three). White Alpha stays white and Polednice keeps her sun-bleached dress.
Where the magenta mixed into the paint itself (veil, beard, loose strands), `despill` gives it the colour of the clean paint around it; finished pictures
take it with `python dev/make_foes_chroma.py --despill key,key`. A foe with nothing warm on it belongs in `COLD`, a cold lamp in `LAMP`. Only a short piece of
the Puppet's strings stays above his head (`headroom`): empty air on top makes a foe small. After cutting: steps 2 to 5 above.

## After the magenta route: contrast, and four to paint again (2026-12-31)
The owner likes Muse's figures and keeps them; they only looked flat beside the heroes. 33 of them got more light and dark with `dev/foe_contrast.py`
(tones only; it always starts from the pictures of the commit named in it). Four are to be painted again **in the same style**, only bigger and heavier:
the Perkmistr, the Hollow Steward, Krakonoš, the Headless Revenant (his helmet is missing). A first try was turned down: its prompt pointed at the pictures from
before Muse, and what came back was a copy of them. So never show those as a model; attach the pictures that are in the game now.
