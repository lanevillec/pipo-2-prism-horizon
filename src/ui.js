import { hintText } from './hints.js';
import { EVOLUTIONS, ELEMENTS, UPGRADES, TIER_PERKS, getVexForm, getVexRoadmap, xpForLevel } from './evolutions.js';
import { CONST } from './constants.js';
import { LEVELS } from './levels/index.js';
import { drawBlobAvatar, drawSpeakerPortrait, drawVictoryDuo } from './avatars.js';

const TIER_TITLES = {
  1: 'ELEMENTAL PATHS',
  2: 'MASTERY & HYBRID FORMS',
  3: 'ASCENDED SOVEREIGNS & FUSIONS',
  4: 'RADIANT PARAGONS',
  5: 'ULTIMATE PRISM APEX FORMS',
};

export class UIManager {
  constructor() {
    const id = (x) => document.getElementById(x);
    this.el = {
      hud: id('hud'),
      hudAvatar: id('hud-avatar-canvas'),
      formBadge: id('hud-form-badge'),
      levelBadge: id('hud-level-badge'),
      stageName: id('hud-stage-name'),
      hearts: id('hud-hearts'),
      energyFill: id('hud-energy-fill'),
      xpFill: id('hud-xp-fill'),
      dew: id('hud-dew'),
      shards: id('hud-shards'),
      sp: id('hud-sp'),
      relicWrap: id('hud-relic-wrap'),
      relics: id('hud-relics'),
      abilities: id('hud-abilities'),
      btnEvo: id('btn-evo'),
      btnMute: id('btn-mute'),
      btnQuickReset: id('btn-quick-reset'),
      btnHudToggle: id('btn-hud-toggle'),
      btnPause: id('btn-pause'),

      bossHud: id('boss-hud'),
      bossName: id('boss-name'),
      bossPhase: id('boss-phase-tag'),
      bossHpFill: id('boss-hp-fill'),

      toast: id('toast-banner'),

      dialogueOverlay: id('dialogue-overlay'),
      portraitCanvas: id('portrait-canvas'),
      dialogueSpeaker: id('dialogue-speaker'),
      dialogueTitle: id('dialogue-title'),
      dialogueText: id('dialogue-text'),
      btnSkipDialogue: id('btn-skip-dialogue'),

      titleScreen: id('title-screen'),
      btnNewGame: id('btn-new-game'),
      btnContinue: id('btn-continue'),
      btnDiffTitle: id('btn-difficulty-title'),

      evoModal: id('evo-modal'),
      btnCloseEvo: id('btn-close-evo'),
      tabTierCount: id('tab-tier-count'),
      tabSpCount: id('tab-sp-count'),
      evoTreeGrid: id('evo-tree-grid'),
      tierPerksGrid: id('tier-perks-grid'),
      statsSummary: id('stats-summary'),
      upgradeList: id('upgrade-list'),
      rivalDossier: id('rival-dossier'),

      pauseModal: id('pause-modal'),
      btnResume: id('btn-resume'),
      btnRestartStage: id('btn-restart-stage'),
      btnOpenEvoFromPause: id('btn-open-evo-from-pause'),
      btnToggleMutePause: id('btn-toggle-mute-pause'),
      btnDiffPause: id('btn-difficulty-pause'),
      btnToggleTouch: id('btn-toggle-touch'),
      btnQuality: id('btn-quality'),
      btnFullscreen: id('btn-fullscreen'),
      btnReturnTitle: id('btn-return-title'),
      stageSelectList: id('stage-select-list'),

      victoryModal: id('victory-modal'),
      victoryCanvas: id('victory-canvas'),
      victoryHeading: id('victory-heading'),
      victoryEpilogue: id('victory-epilogue'),
      victoryStats: id('victory-stats'),
      btnReplayBoss: id('btn-replay-boss'),
      btnPlayAgain: id('btn-play-again'),

      stageWipe: id('stage-wipe'),
      touchControls: id('touch-controls'),
      joyZone: id('joystick-zone'),
      joyBase: id('joystick-base'),
      joyKnob: id('joystick-knob'),
      tbtnJump: id('tbtn-jump'),
      tbtnPulse: id('tbtn-pulse'),
      tbtnPower: id('tbtn-power'),
      tbtnApex: id('tbtn-apex'),
      rotateBanner: id('rotate-banner'),
      btnDismissRotate: id('btn-dismiss-rotate'),
    };

    this.game = null;
    this.touchPref = 'auto';
    this.rotateDismissed = false;
    this.hudCollapsed = false;
    this.toastTimer = null;
    this.activeTab = 'tree';
    this.evoTierFilter = 'next';
    this.lastHudEvoId = null;

    this.dialogue = {
      lines: [],
      idx: 0,
      charIdx: 0,
      timer: null,
      onDone: null,
      openedAt: 0,
    };
  }

  bind(game) {
    this.game = game;

    this.el.btnNewGame.addEventListener('click', () => {
      game.audio.init();
      game.startNewGame();
    });
    this.el.btnContinue.addEventListener('click', () => {
      game.audio.init();
      game.continueGame();
    });
    const toggleDiff = () => {
      game.toggleDifficulty();
      this.syncDifficultyButtons();
      this.showToast(
        game.isHeroic()
          ? 'HEROIC MODE ON: Tougher foes & faster Vex!'
          : 'STANDARD MODE ON: Balanced whimsical adventure!'
      );
    };
    this.el.btnDiffTitle.addEventListener('click', toggleDiff);
    this.el.btnDiffPause.addEventListener('click', toggleDiff);

    this.el.btnEvo.addEventListener('click', () => game.toggleEvoModal());
    this.el.btnCloseEvo.addEventListener('click', () => game.closeModals());
    this.el.btnPause.addEventListener('click', () => game.togglePauseModal());
    this.el.btnResume.addEventListener('click', () => game.closeModals());
    this.el.btnRestartStage.addEventListener('click', () => {
      game.closeModals();
      game.loadStage(game.stageIndex, false);
    });
    this.el.btnQuickReset.addEventListener('click', () => {
      if (game.mode !== 'playing') return;
      if (game.crates.length > 0) {
        game.resetCrates();
        this.showToast('Puzzle crates reset! (Menu → Restart Stage to reset whole level)');
      } else {
        game.loadStage(game.stageIndex, false);
      }
    });
    this.el.btnOpenEvoFromPause.addEventListener('click', () => {
      this.el.pauseModal.classList.add('hidden');
      game.openEvoModal();
    });

    this.el.btnMute.addEventListener('click', () => this.toggleMute());
    this.el.btnToggleMutePause.addEventListener('click', () => this.toggleMute());

    // A message can be tapped away
    this.el.toast.addEventListener('pointerdown', () => this.hideToast());

    this.el.btnHudToggle.addEventListener('click', () => {
      this.hudCollapsed = !this.hudCollapsed;
      this.el.hud.classList.toggle('hud-collapsed', this.hudCollapsed);
      this.el.btnHudToggle.textContent = this.hudCollapsed ? '▼' : '▲';
    });

    this.el.btnToggleTouch.addEventListener('click', () => {
      this.touchPref = this.touchPref === 'auto' ? 'on' : this.touchPref === 'on' ? 'off' : 'auto';
      this.el.btnToggleTouch.textContent = `Touch Pad: ${this.touchPref.toUpperCase()}`;
      this.updateTouchVisibility();
    });

    this.el.btnQuality.addEventListener('click', () => {
      const q = game.cycleQuality();
      this.el.btnQuality.textContent = `Pixels: ${q === 'high' ? 'FINE' : q === 'eco' ? 'CHUNKY' : 'AUTO'}`;
    });

    this.el.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    this.el.btnDismissRotate.addEventListener('click', () => {
      this.rotateDismissed = true;
      this.el.rotateBanner.classList.add('hidden');
    });
    window.addEventListener('resize', () => this.updateTouchVisibility());
    window.addEventListener('orientationchange', () => setTimeout(() => this.updateTouchVisibility(), 160));

    this.el.btnReturnTitle.addEventListener('click', () => game.returnToTitle());

    this.el.btnReplayBoss.addEventListener('click', () => {
      this.el.victoryModal.classList.add('hidden');
      game.loadStage(LEVELS.length - 1, false);
    });
    this.el.btnPlayAgain.addEventListener('click', () => {
      this.el.victoryModal.classList.add('hidden');
      game.startNewGame();
    });

    this.el.dialogueOverlay.addEventListener('click', (e) => {
      if (e.target === this.el.btnSkipDialogue) return;
      this.advanceDialogue();
    });
    this.el.btnSkipDialogue.addEventListener('click', (e) => {
      e.stopPropagation();
      this.skipDialogue();
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this._syncActiveTabDom();
        this.renderEvoModal();
      });
    });

    this.syncDifficultyButtons();
  }

  toggleMute() {
    const muted = this.game.audio.toggleMute();
    this.el.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    this.el.btnToggleMutePause.textContent = hintText(muted ? 'Audio: OFF [M]' : 'Audio: ON [M]');
  }

  _syncActiveTabDom() {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === this.activeTab));
    ['tree', 'perks', 'stats', 'rival'].forEach((t) => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== this.activeTab);
    });
  }

  isTouchActive() {
    if (this.touchPref === 'on') return true;
    if (this.touchPref === 'off') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  updateTouchVisibility() {
    const active = this.isTouchActive();
    document.body.classList.toggle('touch-mode', active);
    const showControls = active && this.game && this.game.mode === 'playing';
    this.el.touchControls.classList.toggle('hidden', !showControls);
    const portraitPhone = active && !this.rotateDismissed && window.innerHeight > window.innerWidth && window.innerWidth <= 700;
    this.el.rotateBanner.classList.toggle('hidden', !portraitPhone);
  }

  syncDifficultyButtons() {
    if (!this.game) return;
    const label = this.game.isHeroic() ? 'Mode: Heroic ★' : 'Mode: Standard';
    this.el.btnDiffTitle.textContent = label;
    this.el.btnDiffPause.textContent = label;
  }

  showTitle(hasSave) {
    this.el.titleScreen.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.bossHud.classList.add('hidden');
    this.el.evoModal.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.victoryModal.classList.add('hidden');
    this.el.dialogueOverlay.classList.add('hidden');
    this.el.btnContinue.classList.toggle('hidden', !hasSave);
    this.syncDifficultyButtons();
    this.updateTouchVisibility();
  }

  showPlaying() {
    this.el.titleScreen.classList.add('hidden');
    this.el.evoModal.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.victoryModal.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.updateTouchVisibility();
  }

  showToast(text, durationMs = 3400) {
    this.el.toast.textContent = hintText(text);
    // Just under the HUD, whatever its height: clear of Pipo, the ground ahead and both thumbs
    this.el.toast.style.top = `${Math.round(this.el.hud.getBoundingClientRect().bottom) + 8}px`;
    this.el.toast.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.el.toast.classList.add('hidden'), durationMs);
    this.toastText = text;
  }

  /** Takes the toast down early; with `ifText`, only if that is still the one showing. */
  hideToast(ifText = null) {
    if (ifText != null && this.toastText !== ifText) return;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.el.toast.classList.add('hidden');
  }

  // ===== TYPEWRITER DIALOGUE + CUSTOM PORTRAITS + VOICE BLIPS =====
  startDialogue(lines, onDone) {
    if (!lines || !lines.length) {
      if (onDone) onDone();
      return;
    }
    if (this.dialogue.timer) clearInterval(this.dialogue.timer);
    this.dialogue = {
      lines: lines.slice(),
      idx: 0,
      charIdx: 0,
      timer: null,
      onDone,
      openedAt: Date.now(),
    };
    this.game.mode = 'dialogue';
    this.game.input.clearAll();
    this.el.dialogueOverlay.classList.remove('hidden');
    this.updateTouchVisibility();
    this._renderDialogueLine();
  }

  _renderDialogueLine() {
    const d = this.dialogue;
    if (d.timer) clearInterval(d.timer);
    const line = d.lines[d.idx];
    if (!line) {
      this.skipDialogue();
      return;
    }

    const speakerColors = {
      vex: '#ff6b98',
      elder: '#ffd452',
      queen_buzzy: '#ffe052',
      king_clack: '#78f5ff',
      empress_lumina: '#ff8cd9',
      pipo: '#4de8ff',
    };
    this.el.dialogueSpeaker.textContent = line.name;
    this.el.dialogueSpeaker.style.color = speakerColors[line.speaker] || '#4de8ff';
    this.el.dialogueTitle.textContent = line.title || '';
    this.el.dialogueText.textContent = '';
    d.charIdx = 0;

    drawSpeakerPortrait(this.el.portraitCanvas, line.speaker, this.game.progress.evoId, this.game.stageIndex);

    const fullText = line.text;
    d.timer = setInterval(() => {
      d.charIdx += 2;
      this.el.dialogueText.textContent = fullText.slice(0, d.charIdx);
      if (d.charIdx % 6 === 0 && this.game) {
        this.game.audio.play(line.speaker === 'vex' ? 'blipVex' : 'blip');
      }
      if (d.charIdx >= fullText.length) {
        clearInterval(d.timer);
        d.timer = null;
      }
    }, 22);
  }

  advanceDialogue() {
    if (this.game.mode !== 'dialogue') return;
    const d = this.dialogue;
    if (Date.now() - d.openedAt < 160) return;
    const line = d.lines[d.idx];
    if (!line) {
      this.skipDialogue();
      return;
    }
    if (d.timer) {
      clearInterval(d.timer);
      d.timer = null;
      this.el.dialogueText.textContent = line.text;
      return;
    }
    d.idx++;
    if (d.idx >= d.lines.length) this.skipDialogue();
    else this._renderDialogueLine();
  }

  skipDialogue() {
    if (this.dialogue.timer) clearInterval(this.dialogue.timer);
    this.dialogue.timer = null;
    this.dialogue.lines = [];
    this.el.dialogueOverlay.classList.add('hidden');
    this.game.mode = 'playing';
    this.updateTouchVisibility();
    const cb = this.dialogue.onDone;
    this.dialogue.onDone = null;
    if (cb) cb();
  }

  // ===== HUD =====
  updateHud() {
    const g = this.game;
    if (!g) return;
    const evo = g.getEvo();
    const p = g.player;
    const prog = g.progress;

    if (this.lastHudEvoId !== evo.id && this.el.hudAvatar) {
      this.lastHudEvoId = evo.id;
      drawBlobAvatar(this.el.hudAvatar, evo, false);
    }

    // This runs every frame: only touch the page when a value has really changed
    const seen = this._hudSeen || (this._hudSeen = {});
    const put = (k, el, prop, v) => {
      if (seen[k] === v) return;
      seen[k] = v;
      el[prop] = v;
    };
    const putWidth = (k, el, frac) => {
      const v = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
      if (seen[k] === v) return;
      seen[k] = v;
      el.style.width = v;
    };

    put('form', this.el.formBadge, 'textContent', evo.name);
    put('formCls', this.el.formBadge, 'className', `pill ${evo.badgeClass || 'cyan'}`);
    put('lv', this.el.levelBadge, 'textContent', `LV ${prog.level}`);
    put('stage', this.el.stageName, 'textContent', LEVELS[g.stageIndex]?.name || 'Prism Horizon');

    // Hearts and ability chips are only rebuilt when they actually change
    const maxHp = g.getMaxHp();
    const heartsKey = `${maxHp}|${p.hp}`;
    if (heartsKey !== this.lastHeartsKey) {
      this.lastHeartsKey = heartsKey;
      let heartsHtml = '';
      for (let i = 0; i < maxHp; i++) heartsHtml += `<i class="heart ${i < p.hp ? 'full' : ''}"></i>`;
      this.el.hearts.innerHTML = heartsHtml;
    }

    const maxEn = g.getMaxEnergy();
    putWidth('en', this.el.energyFill, p.energy / maxEn);
    const needXp = xpForLevel(prog.level);
    putWidth('xp', this.el.xpFill, prog.xp / needXp);

    put('dew', this.el.dew, 'textContent', String(prog.dewdrops));
    put('shards', this.el.shards, 'textContent', String(prog.shards));
    put('sp', this.el.sp, 'textContent', String(prog.skillPoints));

    if (g.relicsTotal > 0) {
      this.el.relicWrap.classList.remove('hidden');
      put('relics', this.el.relics, 'textContent', `${g.relicsGot}/${g.relicsTotal}`);
    } else {
      this.el.relicWrap.classList.add('hidden');
    }

    const canEvo = g.hasAvailableEvolution();
    const canUpgrade = g.hasAffordableUpgrade();
    const hasUnspent = canUpgrade || g.hasAvailablePerk();
    this.el.btnEvo.classList.toggle('evo-ready', canEvo);
    this.el.btnEvo.classList.toggle('pulse-glow', !canEvo && hasUnspent);
    put('evoBtn', this.el.btnEvo, 'textContent', canEvo ? '★ EVOLVE READY!' : canUpgrade ? `Evolve (+${prog.skillPoints} SP)` : hasUnspent ? '★ Pick Perk!' : 'Evolve');

    // Dynamic mobile button labels & cooldown states (just like Pipo 1!)
    const hasPower = g.hasEvoPower();
    const hasApex = g.hasApexSkill();
    this.el.tbtnPower.classList.toggle('hidden', !hasPower);
    this.el.tbtnApex.classList.toggle('hidden', !hasApex);
    if (hasPower) {
      put('pw', this.el.tbtnPower, 'textContent', g.getPowerShortLabel());
      this.el.tbtnPower.classList.toggle('cooling', p.powerCd > 0 || p.energy < 14);
    }
    if (hasApex) {
      put('ax', this.el.tbtnApex, 'textContent', g.getApexShortLabel());
      this.el.tbtnApex.classList.toggle('cooling', p.apexCd > 0 || p.energy < 24);
    }

    let abHtml = `<span class="ab-chip ${p.pulseCd <= 0 ? 'ready' : ''}">[J] Pulse</span>`;
    if (hasPower) abHtml += `<span class="ab-chip ${p.powerCd <= 0 ? 'ready' : ''}">[K] ${g.getPowerLabel()}</span>`;
    if (hasApex) abHtml += `<span class="ab-chip ${p.apexCd <= 0 ? 'ready' : ''}">[L] ${g.getApexLabel()}</span>`;
    if (abHtml !== this.lastAbHtml) {
      this.lastAbHtml = abHtml;
      this.el.abilities.innerHTML = abHtml;
    }

    if (g.boss?.active) {
      this.el.bossHud.classList.remove('hidden');
      put('bossName', this.el.bossName, 'textContent', g.boss.name);
      put('bossPhase', this.el.bossPhase, 'textContent', g.boss.getPhaseLabel());
      putWidth('bossHp', this.el.bossHpFill, g.boss.hp / g.boss.maxHp);
    } else {
      this.el.bossHud.classList.add('hidden');
    }
  }

  // ===== EVOLUTION, PERKS, STATS & RIVAL MODAL (WITH CUSTOM AVATARS + TIER FILTERS!) =====
  prepareEvoModalOpen() {
    const g = this.game;
    const hasNext = Object.values(EVOLUTIONS).some((e) => e.parents.includes(g.progress.evoId));
    this.evoTierFilter = hasNext ? 'next' : '5';
    this.activeTab = g.hasAvailableEvolution() ? 'tree' : g.hasAffordableUpgrade() ? 'stats' : 'tree';
    this._syncActiveTabDom();
    this.renderEvoModal();
  }

  renderEvoModal() {
    const g = this.game;
    this.el.tabTierCount.textContent = `T${g.getEvo().tier}/5`;
    this.el.tabSpCount.textContent = g.progress.skillPoints;
    this._renderEvoTree();
    this._renderPerks();
    this._renderUpgrades();
    this._renderRival();
  }

  /** The Evolve tab: a filter bar, then a card for each form in the chosen tier. */
  _renderEvoTree() {
    const g = this.game;
    const prog = g.progress;
    const curEvo = g.getEvo();
    const nextList = Object.values(EVOLUTIONS).filter((e) => e.parents.includes(curEvo.id));
    if (this.evoTierFilter === 'next' && nextList.length === 0) this.evoTierFilter = '5';

    const byTier = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const e of Object.values(EVOLUTIONS)) {
      if (byTier[e.tier]) byTier[e.tier].push(e);
    }

    const filterDefs = [];
    if (nextList.length > 0) filterDefs.push({ key: 'next', label: `★ Next (${nextList.length})` });
    for (let t = 1; t <= 5; t++) filterDefs.push({ key: String(t), label: `T${t} (${byTier[t].length})` });
    filterDefs.push({ key: 'all', label: `All (${Object.keys(EVOLUTIONS).length - 1})` });

    // The count, level and price come from the forms themselves, so they cannot drift from them
    const tierHeadings = {};
    for (let t = 1; t <= 5; t++) {
      const { reqLevel, costShards } = byTier[t][0];
      tierHeadings[t] = `TIER ${t} — ${byTier[t].length} ${TIER_TITLES[t]} (LV ${reqLevel} · ${costShards} SHARDS)`;
    }

    const sections = [];
    if (this.evoTierFilter === 'next' && nextList.length > 0) {
      sections.push({
        heading: `★ NEXT EVOLUTIONS FOR ${curEvo.name.toUpperCase()} (LV ${prog.level} · ${prog.shards} SHARDS)`,
        list: nextList,
      });
    } else if (this.evoTierFilter === 'all') {
      if (nextList.length > 0) {
        sections.push({ heading: `★ NEXT EVOLUTIONS FOR ${curEvo.name.toUpperCase()}`, list: nextList });
      }
      for (let t = 1; t <= 5; t++) sections.push({ heading: tierHeadings[t], list: byTier[t] });
    } else {
      const t = parseInt(this.evoTierFilter, 10);
      if (byTier[t]) sections.push({ heading: tierHeadings[t], list: byTier[t] });
    }

    this.el.evoTreeGrid.innerHTML = '';

    // Filter Bar + Current Form Summary Banner
    const topBar = document.createElement('div');
    topBar.className = 'evo-filter-bar';
    for (const fd of filterDefs) {
      const fb = document.createElement('button');
      fb.className = `ui-btn xs evo-filter-btn ${this.evoTierFilter === fd.key ? 'active' : ''}`;
      fb.textContent = fd.label;
      fb.addEventListener('click', () => {
        this.evoTierFilter = fd.key;
        this.renderEvoModal();
      });
      topBar.appendChild(fb);
    }
    this.el.evoTreeGrid.appendChild(topBar);

    for (const sec of sections) {
      const h = document.createElement('div');
      h.className = 'evo-tier-heading';
      h.textContent = sec.heading;
      this.el.evoTreeGrid.appendChild(h);

      for (const e of sec.list) {
        const isCurrent = e.id === curEvo.id;
        const canEvolve = g.canEvolveTo(e.id);
        const parentMatch = e.parents.includes(curEvo.id);
        const cls = isCurrent ? 'current' : canEvolve ? 'available' : parentMatch ? '' : 'locked';
        const pNames = e.parents.slice(0, 2).map((pid) => EVOLUTIONS[pid]?.name || pid).join(' / ');

        const card = document.createElement('div');
        card.className = `evo-card ${cls}`;
        card.innerHTML = `
          <div class="evo-card-top">
            <canvas class="evo-avatar-canvas" width="96" height="96" style="border-color:${isCurrent || canEvolve ? e.body : 'rgba(130,210,255,0.35)'}"></canvas>
            <div class="evo-card-title-col">
              <div class="evo-name" style="color:${e.body}">${e.name}</div>
              <div class="evo-meta">${e.branch.toUpperCase()} · TIER ${e.tier}${ELEMENTS[e.branch] ? ` · VEX TURNS ${ELEMENTS[e.branch].opposite.toUpperCase()}` : ''}</div>
              <div class="evo-bonus-row">
                ${e.bonuses.hp ? `<span>+${e.bonuses.hp} HP</span>` : ''}
                ${e.bonuses.dmg ? `<span>+${e.bonuses.dmg} DMG</span>` : ''}
                ${e.bonuses.speed ? `<span>+${e.bonuses.speed} SPD</span>` : ''}
              </div>
            </div>
            <span class="pill ${e.badgeClass}">${isCurrent ? 'ACTIVE' : `T${e.tier}`}</span>
          </div>
          <div class="evo-desc">${e.desc}</div>
          <div class="evo-power">${hintText(e.powerSummary)}</div>
          <div class="evo-card-foot">
            <span class="evo-meta">From: ${pNames || 'Origin'} · Lv.${e.reqLevel} · ${e.costShards} Shards${g.progress.maxUnlockedStage < (e.unlockStage || 0) ? ` · <b style="color:#ffd452">Opens in Realm ${Math.floor(e.unlockStage / 3) + 1}</b>` : ''}</span>
            <div class="evo-action-slot"></div>
          </div>
        `;

        drawBlobAvatar(card.querySelector('.evo-avatar-canvas'), e, false);

        const slot = card.querySelector('.evo-action-slot');
        if (isCurrent) {
          slot.innerHTML = `<span class="pill ${e.badgeClass}">EQUIPPED</span>`;
        } else if (canEvolve) {
          const btn = document.createElement('button');
          btn.className = 'ui-btn sm gold';
          btn.textContent = `Evolve! (${e.costShards} Shards)`;
          btn.addEventListener('click', () => {
            if (g.evolveTo(e.id)) {
              const moreNext = Object.values(EVOLUTIONS).some((x) => x.parents.includes(e.id));
              this.evoTierFilter = moreNext ? 'next' : '5';
              this.renderEvoModal();
              this.updateHud();
            }
          });
          slot.appendChild(btn);
        } else if (parentMatch) {
          const need = [];
          if (prog.level < e.reqLevel) need.push(`Lv.${e.reqLevel}`);
          if (prog.shards < e.costShards) need.push(`${e.costShards} Shards`);
          slot.innerHTML = `<span class="evo-need">Need ${need.join(' & ')}</span>`;
        }

        this.el.evoTreeGrid.appendChild(card);
      }
    }
  }

  /** The Perks tab: one slot per tier reached, one perk equipped in each. */
  _renderPerks() {
    const g = this.game;
    const prog = g.progress;
    const curEvo = g.getEvo();
    let perksHtml = '';
    const slotNames = {
      1: 'Tier 1 Slot — Movement Style',
      2: 'Tier 2 Slot — Combat Augmentor',
      3: 'Tier 3 Slot — Elemental Resonance',
      4: 'Tier 4 Slot — Defensive Mastery',
      5: 'Tier 5 Slot — Apex Capstone',
    };
    for (let t = 1; t <= 5; t++) {
      const unlocked = curEvo.tier >= t;
      const chosen = prog.tierPerks[t];
      perksHtml += `<div class="evo-tier-heading">${slotNames[t]} ${unlocked ? (chosen ? '★ EQUIPPED (swap anytime)' : '— UNLOCKED! PICK 1') : `— Reach Tier ${t}`}</div>`;
      for (const pk of TIER_PERKS[t]) {
        const isPicked = unlocked && chosen === pk.id;
        perksHtml += `
          <div class="evo-card ${isPicked ? 'current' : unlocked ? 'available' : 'locked'}">
            <div class="evo-card-top">
              <div class="evo-name" style="color:${isPicked ? '#4de8ff' : '#ffffff'}">${pk.name}</div>
              <span class="pill ${isPicked ? 'cyan' : unlocked ? 'gold' : 'violet'}">${isPicked ? 'EQUIPPED' : `T${t}`}</span>
            </div>
            <div class="evo-desc">${pk.desc}</div>
            <div>
              ${isPicked
                ? ''
                : unlocked
                ? `<button class="ui-btn sm primary" data-perk-tier="${t}" data-perk-id="${pk.id}">Equip ${pk.name}</button>`
                : '<span class="evo-meta">Locked</span>'}
            </div>
          </div>
        `;
      }
    }
    this.el.tierPerksGrid.innerHTML = perksHtml;
    this.el.tierPerksGrid.querySelectorAll('[data-perk-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = parseInt(btn.dataset.perkTier, 10);
        prog.tierPerks[tier] = btn.dataset.perkId;
        g.audio.play('switch');
        g.saveGame();
        this.renderEvoModal();
        this.updateHud();
      });
    });
  }

  /** The Stats tab: the six upgrades bought with skill points. */
  _renderUpgrades() {
    const g = this.game;
    const prog = g.progress;
    this.el.statsSummary.innerHTML = `
      <span class="stat-pill">Max HP: ${g.getMaxHp()}</span>
      <span class="stat-pill">Max EN: ${g.getMaxEnergy()}</span>
      <span class="stat-pill">Power: ${g.getBaseDamage()}</span>
      <span class="stat-pill">Unspent SP: ${prog.skillPoints}</span>
    `;
    let upHtml = '';
    for (const u of UPGRADES) {
      const rank = prog.upgrades[u.id];
      const maxed = rank >= u.maxRank;
      const cost = g.getUpgradeCost(u.id);
      const canBuy = !maxed && prog.skillPoints >= cost;
      upHtml += `
        <div class="upgrade-row">
          <div class="evo-name">${u.name} <span class="evo-meta">(${rank}/${u.maxRank})</span></div>
          <div class="evo-desc">${u.desc}</div>
          <div class="evo-power">${u.effectText(rank)}</div>
          <div class="evo-meta">${u.perk2} · ${u.perk4}</div>
          <div>
            ${maxed
              ? '<span class="pill gold">MAXED ★</span>'
              : `<button class="ui-btn sm ${canBuy ? 'primary' : ''}" ${canBuy ? '' : 'disabled'} data-upgrade="${u.id}">Upgrade (${cost} SP)</button>`}
          </div>
        </div>
      `;
    }
    this.el.upgradeList.innerHTML = upHtml;
    this.el.upgradeList.querySelectorAll('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (g.buyUpgrade(btn.dataset.upgrade)) {
          this.renderEvoModal();
          this.updateHud();
        }
      });
    });
  }

  /** The Rival tab: Vex in the element opposite Pipo's, and what Vex becomes at each tier. */
  _renderRival() {
    const g = this.game;
    const curEvo = g.getEvo();
    const vex = getVexForm(curEvo.id, g.stageIndex);
    const road = getVexRoadmap(curEvo.id, g.stageIndex);
    this.el.rivalDossier.innerHTML = `
      <div class="rival-hero">
        <div class="evo-card-top">
          <canvas id="rival-hero-canvas" class="evo-avatar-canvas lg" width="144" height="144" style="border-color:${vex.accent}"></canvas>
          <div>
            <div class="evo-name" style="font-size:18px;color:${vex.hi}">${vex.name}</div>
            <div class="evo-meta" style="color:#ffd452">${vex.title} · Counter Element: ${vex.oppositeElement}</div>
            <p class="evo-desc" style="margin:6px 0 6px">${vex.lore}</p>
            <div class="evo-power">Signature Attack: <b>${vex.signatureName}</b> ${vex.visual === 'holy' ? '★ Role Reversal: You chose Shadow, so Vex became Dawn’s Archangel!' : ''}</div>
          </div>
        </div>
      </div>
      <div class="rival-roadmap" id="rival-roadmap-grid"></div>
    `;
    drawBlobAvatar(this.el.rivalDossier.querySelector('#rival-hero-canvas'), vex, true);

    const rmGrid = this.el.rivalDossier.querySelector('#rival-roadmap-grid');
    for (const rt of road.tiers) {
      const card = document.createElement('div');
      card.className = `evo-card ${rt.active ? 'current' : rt.passed ? 'available' : 'locked'}`;
      card.innerHTML = `
        <div class="evo-card-top">
          <canvas class="evo-avatar-canvas" width="96" height="96" style="border-color:${vex.accent}"></canvas>
          <div>
            <div class="evo-name">T${rt.tier}: ${rt.name}</div>
            <div class="evo-meta">${rt.title}</div>
          </div>
        </div>
        <div class="evo-desc">${rt.lore}</div>
      `;
      drawBlobAvatar(card.querySelector('canvas'), { ...vex, tier: rt.tier }, true);
      rmGrid.appendChild(card);
    }
  }

  renderStageSelect() {
    const g = this.game;
    let html = '';
    for (const lvl of LEVELS) {
      const unlocked = lvl.id <= g.progress.maxUnlockedStage;
      const isCur = lvl.id === g.stageIndex;
      html += `
        <button class="ui-btn stage-btn ${isCur ? 'current-stage' : ''}" data-stage="${lvl.id}" ${unlocked ? '' : 'disabled style="opacity:0.42"'}>
          <span>${unlocked ? '★ ' : '🔒 '}${lvl.name}</span>
          <small>${CONST.REALMS[lvl.realm].title}</small>
        </button>
      `;
    }
    this.el.stageSelectList.innerHTML = html;
    this.el.stageSelectList.querySelectorAll('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.stage, 10);
        g.closeModals();
        g.loadStage(idx, false);
      });
    });
  }

  showVictory() {
    const g = this.game;
    const evo = g.getEvo();
    const vex = getVexForm(evo.id, LEVELS.length - 1);
    const isShadow = vex.visual === 'holy';

    g.audio.playMusic('victory');
    drawVictoryDuo(this.el.victoryCanvas, evo, vex);

    this.el.victoryHeading.textContent = isShadow ? 'ABYSS & DAWN IN HARMONY' : 'THE PRISM HORIZON RESTORED';
    this.el.victoryEpilogue.textContent = isShadow
      ? `As ${evo.name}, you out-bounced even Six-Winged Archangel Vex atop the Prism Horizon! Together, your Shadow and Dawnlight rekindled the Prism Core across all six floating realms.`
      : `As ${evo.name}, you triumphed over ${vex.name} across all six floating realms! Your opposite elements merged into a radiant rainbow crown, uniting the Prism Horizon forever.`;

    const mins = Math.floor(g.progress.playSeconds / 60);
    const secs = Math.floor(g.progress.playSeconds % 60);
    this.el.victoryStats.innerHTML = `
      <span class="stat-pill">Final Form: ${evo.name} (T${evo.tier})</span>
      <span class="stat-pill">Level: ${g.progress.level}</span>
      <span class="stat-pill">Dewdrops: ${g.progress.dewdrops}</span>
      <span class="stat-pill">Shards Found: ${g.progress.totalShards}</span>
      <span class="stat-pill">Time: ${mins}m ${secs}s</span>
    `;
    this.el.victoryModal.classList.remove('hidden');
    this.updateTouchVisibility();
  }
}
