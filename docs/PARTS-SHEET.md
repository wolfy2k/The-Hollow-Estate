# Parts sheets: animated heroes from separate painted parts

Why: a walk cut from one standing painting has to invent the paint hidden behind every moving part (inner thighs, the
space under a skirt), and that always shows. A **parts sheet** gives every body part complete, so nothing is invented.
Until a hero has one, he uses his painted sprite and old walk frames (`PK_RIGGED` in `js/scene-paint-heroes.js` is empty).

## Plan (knight first, then the others the same way)

1. **Owner: make the sheet.** In Muse (or Gemini), upload `dev/parts/<class>-brief.md` and
   `dev/parts/<class>-reference-white.png` and ask: "Create the image described in the brief." Try 2-3 times, keep the
   best. Upload it in the chat.
2. **Check the sheet** against the list below before anything else. A bad part is redone on its own:
   "Redraw only part N (<name>) from the brief, complete, on white."
3. **Claude: cut and assemble.** Parts are cut out by their white gaps, matched to their names, scaled to the hero's
   game height and placed on the painting's joints (`dev/figures.json` gets `sheet` parts instead of cut polygons).
4. **Trace** (`python dev/trace_figure.py <class>`) and **rig**: the walk rig as it is (motion-capture gait, `reach`,
   `sway`, cloth lag, lantern pendulum) moves whole parts, so no `fill`/`template`/`under` patches are needed.
5. **Review:** all walk frames on magenta (the gap checker) and the white-background video. Legs and hips first.
6. **Switch on:** add the class to `PK_RIGGED`; the standing/combat sprite is the assembled sheet.

## Sheet checklist

- [ ] All parts present (knight: 15, see the brief), none touching another, plain white or transparent background.
- [ ] Every part complete: no cut-off edges, nothing missing where it was hidden in the reference.
- [ ] Same style, colours and lighting as the reference; no new armour pieces or emblem changes.
- [ ] Legs drawn straight; thigh, shin and foot separate; the thigh starts at the hip joint, not at the skirt's hem.
- [ ] Consistent scale (the near and far leg parts the same size).

## Other heroes

Copy `dev/parts/knight-brief.md` to `<class>-brief.md`, change the part table (e.g. the warden: hat with head, red
cape, halberd arm, lantern and spade on the belt; the cantor: robe in front/back halves, censer on its chain) and
export the reference with the snippet in the git history of this file (`assets/h-<class>.webp` -> PNG on white, 2x).
