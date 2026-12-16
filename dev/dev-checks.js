/* The Hollow Estate: locations, quests, saves & responsive control regressions (run inside smoke()).
   Verifies manor discovery/quests, save recovery, target cycling, Escape isolation, Supplies and portrait scaling. */
'use strict';
(function (DEV) {
  const { sleep, waitFor, pageErrors, toHub, toCombat, toExterior } = DEV;

  async function smokeLocationsAndQuests(step, embarkOffer) {
    await step('locations: new game hides the manor in embark and on the map; embark shows a rumour', async () => {
      await toHub({}); if (G.locations.manor !== 'hidden') return 'manor not hidden: ' + JSON.stringify(G.locations);
      if ($('.vloc')) return 'a location shows on the map before it is in reach';
      const gate = $('.vgate'); if (!gate) return 'no Road Gate'; gate.click(); await sleep(40);
      if (UI.screen !== 'embark') return 'Road Gate did not open embark';
      if (!/Rumours of a manor/.test($('#app').innerHTML) || !$('.dest-unknown')) return 'no rumour card in embark';
      if ($('[data-act="pickDest"][data-a1="manor"]')) return 'manor offered before discovery';
      const ids = embarkOffer();
      return (ids === 'exterior' && UI.mission === 'exterior') || 'embark lists ' + ids;
    });
    await step('locations: the manor camp shows a board, tapping discovers the manor, embark lists its missions', async () => {
      await toExterior({ camp: String(TUNE.exterior.manorCamp) }); await sleep(250); const s = scene(), room = EXP.map.rooms[EXP.room];
      const d = s.doors.find(x => String(x.id) === 'loc:manor');
      if (room.loc !== 'manor' || !d) return 'no location board at the manor camp: ' + room.loc + ' doors=' + s.doors.map(x => x.id);
      const n = s.doors.length; await discoverLocation('manor');
      if (G.locations.manor !== 'discovered' || EXP.room !== room.id) return 'not discovered / party moved';
      await sleep(250); if (s.doors.some(x => String(x.id) === 'loc:manor') || s.doors.length !== n - 1) return 'board still drawn';
      if (JSON.parse(localStorage.getItem(SAVE_KEY)).locations.manor !== 'discovered') return 'not saved';
      finishExpedition(true); await sleep(200); UI.screen = 'hub'; gotoEmbark(); await sleep(60);
      const ids = embarkOffer();
      return (ids === 'short,gather,exterior' && G.quests.revealed.join() === 'short,gather')
        || 'embark lists ' + ids + ' / ' + G.quests.revealed;
    });
    await step('quests: discovery posts exactly 2; the board marks them NEW until embark is viewed', async () => {
      await toHub({ manor: 1 }); villageJournal(true); const h = () => $('#modal-root').innerHTML;
      if (G.quests.revealed.join() !== 'short,gather') return 'revealed ' + G.quests.revealed;
      if ((h().match(/nb-new/g) || []).length < 2 || !/More notices will be pinned/.test(h())) return 'board lacks NEW markers / teaser';
      gotoEmbark(); await sleep(40); UI.screen = 'hub'; render(); villageJournal(true); if (/class="nb-new"/.test(h())) return 'NEW not cleared after viewing embark';
      return unseenQuests().length === 0 || 'unseen left';
    });
    await step('quests: every 2 finished expeditions post one (medium, long); boss needs all + 3 manor missions', async () => {
      await toHub({ manor: 1 }); const rev = () => G.quests.revealed.join();
      questExpeditionDone(false); if (rev() !== 'short,gather') return 'revealed after 1: ' + rev();
      questExpeditionDone(false); if (rev() !== 'short,gather,medium') return 'after 2: ' + rev();
      gotoEmbark(); await sleep(40);
      const ids = embarkOffer(); if (ids !== 'short,gather,medium,exterior') return 'embark lists ' + ids;
      questExpeditionDone(false); questExpeditionDone(false); if (rev() !== 'short,gather,medium,long') return 'after 4: ' + rev();
      if (G.bossUnlocked || G.quests.manorDone !== 0) return 'boss open without manor missions';
      questExpeditionDone(true); questExpeditionDone(true); if (G.bossUnlocked) return 'boss open at 2 manor missions';
      const out = questExpeditionDone(true);
      if (!G.bossUnlocked || !out.includes('Dismiss the Steward')) return 'boss not opened at 3: ' + out;
      return questRevealed('boss') || 'boss not posted';
    });
    await step('quests: summary announces a newly posted quest; old saves load; unknown ids dropped', async () => {
      await toHub({ manor: 1 }); G.quests.sinceReveal = 1; gotoEmbark(); UI.mission = 'short'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      finishExpedition(true); await sleep(200);
      if (!/New quest posted: The Servants/.test($('#summary').innerHTML)) return 'no announcement';
      const old = JSON.parse(JSON.stringify(G)); old.quests = undefined; old.bossUnlocked = true;
      const g = normalizeSave(old);
      if (g.quests.revealed.join() !== 'short,gather' || g.bossUnlocked) return 'old save: ' + JSON.stringify(g.quests);
      return defaultQuests({ revealed: ['x', 'long'], sinceReveal: -3 }).revealed.join() === 'long' || 'unknown id kept';
    });
    await step('locations: no board on replayed camps', async () => {
      await toExterior({ start: '5' }); await sleep(150);
      return (!EXP.map.rooms[EXP.room].loc && !scene().doors.some(x => String(x.id) === 'loc:manor')) || 'board on a replayed camp';
    });
    await step('endless scaling: one step per camp, larger groups deeper, lower camps easier', async () => {
      await toExterior({}); const hp = d => { EXP.foeDepth = d; return makeEnemyUnit('ghoul', 0, 1).maxHp; };
      const lo = [1, 2, 3, 4, 5].map(() => hp(5)).reduce((a, b) => a + b);
      const hi = [1, 2, 3, 4, 5].map(() => hp(60)).reduce((a, b) => a + b);
      if (!(hi > lo * 2.5)) return 'hp does not scale: ' + lo + ' vs ' + hi;
      if (!(extScale(80).dmg > extScale(10).dmg && extScale(10).dmg > extScale(1).dmg)) return 'dmg not monotonic';
      const c3 = campDepthOf(3), c4 = campDepthOf(4);
      if (extScale(c3).hp !== extScale(c4 - 1).hp || !(extScale(c4).hp > extScale(c4 - 1).hp)) return 'strength must step once per camp';
      const sz = (d, th) => {
        EXP.foeDepth = d;
        return Math.max(...Array.from({ length: 30 }, () => enemyComposition({ type: 'battle', threat: th }).length));
      };
      if (sz(1, 1) > 2 || sz(1, 2) > 3 || sz(25, 2) < 4) return 'group sizes: ' + [sz(1, 1), sz(1, 2), sz(25, 2)];
      EXP.foeDepth = 25; const all = new Set();
      for (let i = 0; i < 80; i++) enemyComposition({ type: 'battle', threat: 3 }).forEach(k => all.add(k));
      return (all.has('widow') && !all.has('steward')) || 'deep pool lacks widows: ' + [...all];
    });
  }

  async function smokeSaves(step) {
    await step('save round-trip', async () => {
      await toHub({}); G.gold = 777; save(); const g = load();
      return (g && g.gold === 777 && g.roster.length === G.roster.length) || 'mismatch';
    });
    await step('corrupt save recovers from backup', async () => {
      save(); save(); localStorage.setItem(SAVE_KEY, '{not json'); const g = load();
      return (g && g.roster.length > 0 && saveCorrupt === true) || 'no recovery from backup';
    });
    await step('corrupt save + corrupt backup falls back to null', async () => {
      localStorage.setItem(SAVE_KEY, '{not json'); localStorage.setItem(SAVE_KEY + '-backup', '{also bad');
      const g = load(); localStorage.clear(); return g === null || 'returned a game';
    });
    await step('no page errors overall', () => pageErrors.length === 0 || pageErrors.join(' / ').slice(0, 300));
  }

  async function controlChecks(step) {
    await step('combat: Enter confirms the previewed target', async () => {
      const C = await toCombat({ enemies: 'servant', hp: '.6,.3,1,1' });
      const cantor = C.heroes.find(u => u.hero.cls === 'cantor');
      if (!cantor) return 'no cantor';
      C.activeUid = cantor.uid; updateHUD();
      const i = skillsOf(cantor).findIndex(sk => sk.to === 'ally' && sk.fx && sk.fx.heal);
      selectSkill(i);
      const target = C.heroes[0], hp = target.hp, s = scene();
      if (s.selTargetUid === target.uid) return 'fixture needs two different targets';
      s.hoverUid = target.uid; renderPreview();
      if (!$('#preview').textContent.includes(target.name.split(' ')[0])) return 'hover absent from preview';
      cycleTarget(-1);
      const targets = validTargets(cantor, curSkill());
      if (s.selTargetUid !== targets[targets.length - 1].uid) return 'cycling ignored the hovered target';
      cycleTarget(1);
      if (s.selTargetUid !== target.uid) return 'target cycling did not wrap';
      s.selTargetUid = targets[1].uid; s.hoverUid = target.uid; renderPreview();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await waitFor(() => target.hp > hp || C.phase === 'player');
      const healed = target.hp > hp;
      await waitFor(() => C.phase === 'player');
      return healed || 'Enter healed a different hero from the preview';
    });
    await step('combat: unavailable skill cancels the previous selection', async () => {
      const C = await toCombat({ enemies: 'servant' });
      const u = C.heroes.find(h => h.hero.cls === 'cantor'); C.activeUid = u.uid;
      const sks = skillsOf(u), good = sks.findIndex(sk => !skillDisabledReason(u, sk));
      const bad = sks.findIndex(sk => !!skillDisabledReason(u, sk));
      if (good < 0 || bad < 0) return 'fixture needs usable and unavailable skills';
      selectSkill(good); selectSkill(bad);
      const clear = C.selSkill == null && scene().selTargetUid == null;
      confirmSkill();
      await waitFor(() => C.phase === 'player');
      return (clear && C.activeUid === u.uid) || 'unavailable preview leaves a hidden actionable skill';
    });
    await step('modal: Escape closes help without cancelling the combat choice', () => {
      const C = EXP.combat, u = activeUnit(), i = skillsOf(u).findIndex(sk => !skillDisabledReason(u, sk));
      selectSkill(i); showHelp();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const ok = !$('#modal-root').innerHTML && C.selSkill === i;
      closeModal(); cancelTargeting();
      return ok || 'Escape leaked through the modal to combat';
    });
    await step('combat: portrait controls and rows fit every text size', portraitControlsCheck);
    await step('combat: Items dialog preserves provision rules and focus', combatItemsCheck);
    await step('expedition: menu at every screen size and portrait staging', expeditionLayoutCheck);
  }

  async function combatItemsCheck() {
    const C = await toCombat({ enemies: 'servant', hp: '.5,.5,.5,.5' }), u = activeUnit(), mode = EXP.mode;
    const button = k => $('#modal-root [data-act="useCombatItem"][data-a1="' + k + '"]');
    Object.assign(EXP.prov, { bandage: 2, antivenom: 0, food: 2, oil: 2 }); C.provUsed = false;
    updateHUD();
    const opener = $('#action-bar [data-act="showCombatItems"]');
    if (!opener) return 'no Items button';
    opener.focus(); opener.click();
    try {
      if ($$('#modal-root [data-act="useCombatItem"]').length !== 4) return 'missing combat items';
      if (!button('antivenom').disabled || !button('antivenom').textContent.includes('none left'))
        return 'empty item has no visible disabled reason';
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if ($('#modal-root').innerHTML || document.activeElement !== opener) return 'Items did not restore focus';
      opener.click();
      const hp = u.hp, uid = C.activeUid;
      u.dots.bleed = { dmg: 2, rounds: 3 };
      button('bandage').click();
      if (EXP.prov.bandage !== 1 || !C.provUsed || u.hp <= hp || u.dots.bleed) return 'bandage did not apply once';
      if (C.phase !== 'player' || C.activeUid !== uid) return 'item consumed the combat turn';
      if ($('#modal-root').innerHTML || document.activeElement !== $('#action-bar [data-act="showCombatItems"]'))
        return 'using an item did not return focus to Items';
      showCombatItems();
      if ($$('#modal-root [data-act="useCombatItem"]').some(b => !b.disabled)) return 'second provision still available';
      if (!button('bandage').textContent.includes('already used')) return 'missing once-per-turn explanation';
      if (document.activeElement !== $('.combat-items [data-act="closeModal"]')) return 'empty Items has no keyboard focus';
      useCombatItem('bandage');
      if (EXP.prov.bandage !== 1) return 'second provision consumed';
      C.provUsed = false; EXP.mode = 'exterior'; showCombatItems();
      for (const k of ['food', 'oil']) {
        if (!button(k).disabled || !button(k).textContent.includes('camps only')) return k + ' not camp-only';
      }
      useCombatItem('food');
      if (EXP.prov.food !== 2 || C.provUsed) return 'road combat allowed food';
      showCombatItems(); C.phase = 'anim'; useCombatItem('bandage');
      if (EXP.prov.bandage !== 1) return 'stale dialog consumed an item outside the player turn';
      showCombatItems();
      return !$('#modal-root').innerHTML || 'Items opened outside the player turn';
    } finally { closeModal(); C.phase = 'player'; EXP.mode = mode; updateHUD(); }
  }

  async function expeditionLayoutCheck() {
    await toExterior({}); await sleep(400);
    const visible = el => el && el.getClientRects().length > 0;
    const menu = $('#btn-menu');
    if (!visible(menu)) return 'no expedition menu';
    if ($$('.hud-utility').some(visible)) return 'utility buttons still occupy the toolbar';
    for (const id of ['btn-menu', 'btn-map', 'btn-retreat']) {
      const b = $('#' + id), r = b.getBoundingClientRect();
      if (!visible(b) || r.left < 0 || r.right > innerWidth) return id + ' is off-screen';
      if (PORTRAIT && (r.width < 44 || r.height < 44)) return id + ' has a small touch target';
    }
    menu.focus(); menu.click();
    try {
      const acts = ['showHelp', 'showSettings', 'toggleMuteScene', 'closeModal'];
      if (fsAvailable()) acts.push('toggleFullscreen');
      for (const act of acts) {
        if (!visible($('#modal-root [data-act="' + act + '"]'))) return 'menu missing ' + act;
      }
      const sound = $('#modal-root [data-act="toggleMuteScene"]'), oldMuted = muted;
      sound.click();
      const toggled = muted !== oldMuted && sound.getAttribute('aria-pressed') === String(muted);
      sound.click();
      if (!toggled) return 'menu sound toggle does not stay in sync';
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if ($('#modal-root').innerHTML || document.activeElement !== menu) return 'menu did not restore focus';
    } finally { closeModal(); }
    if (!PORTRAIT) return true;
    const st = settings(), oldText = st.text;
    try {
      for (const text of [1, 1.28]) {
        st.text = text; applySettings(); updateHUD(); await sleep(400);
        const foreground = VH - L.dockRef - FLOOR;
        if (foreground > 60 || foreground < 20) return 'unused foreground=' + foreground + ', text=' + text;
        if (VH - L.dock < FLOOR) return "the dock covers the party's feet: text=" + text;
        if (L.top > 140 * text) return 'toolbar is too tall: ' + L.top;
        if (FLOOR - L.sprite - 68 < EFLOOR + 54) return 'party plates crowd the upper row';
      }
      return true;
    } finally { st.text = oldText; applySettings(); updateHUD(); }
  }

  async function portraitControlsCheck() {
    if (!matchMedia('(orientation:portrait)').matches) return true;
    const C = EXP.combat, st = settings(), oldText = st.text, oldActive = C.activeUid;
    try {
      for (const text of [.92, 1, 1.14, 1.28]) {
        st.text = text; applySettings();
        for (const u of C.heroes) {
          C.activeUid = u.uid; updateHUD(); await sleep(350);
          if ($$('.skill-card').length !== 4) return 'not all four skills are available';
          for (const card of $$('.skill-card')) {
            const r = card.getBoundingClientRect();
            if (r.height < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight)
              return 'skill touch target clipped or under 44px at text size ' + text;
            for (const child of card.querySelectorAll('.sk-name,.sk-tags,.sk-pips')) {
              const c = child.getBoundingClientRect();
              if (c.top < r.top || c.bottom > r.bottom) return 'clipped ' + child.textContent + ' at text size ' + text;
            }
          }
          const enemyBottom = Math.max(...C.enemies.map(e => combatBadgeY(e) + 14));
          if (C.heroes.some(h => !h._plate || h._plate.top - enemyBottom < 31.9))
            return `formation gap under 32px: text=${text}, top=${L.top}`;
          const tops = C.heroes.map(h => h._plate.top);
          if (Math.max(...tops) - Math.min(...tops) > 1) return 'hero nameplates are not aligned';
          if (C.enemies.some(e => !e._plate || e._plate.bot + (compactCombatRanks() ? 7 : 10) > e.homeY - UH(e)))
            return 'enemy nameplate covers its figure';
          if (C.heroes.some(h => combatBadgeY(h) + 14 > VH - L.dock + 2)) return 'hero rank badges overlap the dock';
          for (const id of ['btn-map', 'btn-retreat', 'loot-tray'])
            if ($('#' + id).getClientRects().length) return id + ' still occupies the combat header';
          const actions = $$('#action-bar button'), row = actions[0].getBoundingClientRect().top;
          if (actions.length !== 5) return 'combat needs movement, Pass, Flee and Items';
          for (const b of actions) {
            const r = b.getBoundingClientRect();
            if (Math.abs(r.top - row) > 1 || r.width < 44 || r.height < 44 || r.right > innerWidth)
              return 'combat actions do not fit one accessible row';
          }
        }
        const floor = FLOOR, enemyFloor = L.efloor;
        C.phase = 'anim'; updateHUD(); await sleep(350);
        const stable = Math.abs(FLOOR - floor) < 1 && Math.abs(L.efloor - enemyFloor) < 1;
        C.phase = 'player'; updateHUD();
        if (!stable) return 'floor moves when the skill bar collapses';
      }
      return true;
    } finally {
      st.text = oldText; C.activeUid = oldActive; C.phase = 'player';
      applySettings(); updateHUD();
    }
  }

  Object.assign(DEV, {
    smokeLocationsAndQuests, smokeSaves,
    controlChecks, combatItemsCheck, expeditionLayoutCheck, portraitControlsCheck
  });
})(window.DEV);
