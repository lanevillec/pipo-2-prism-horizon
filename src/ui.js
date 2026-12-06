import { hintText } from './hints.js';
import { ELEMENTS, UPGRADES, TIER_PERKS, getVexForm, getVexRoadmap, xpForLevel } from './evolutions.js';
import { LEVELS } from './levels/index.js';
import { hueCounts, TIER_AT } from './world.js';
import { BASE_SKILLS } from './game/progress.js';
import { MapScreen } from './mapScreen.js';
import { drawBlobAvatar, drawSpeakerPortrait, drawVictoryDuo } from './avatars.js';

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
      tabShardCount: id('tab-shard-count'),
      huesPanel: id('hues-panel'),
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
      btnOpenMap: id('btn-open-map'),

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
    this.activeTab = 'hues';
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
    this.map = new MapScreen(game);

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
    this.el.btnOpenMap.addEventListener('click', () => game.openMap());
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
    ['hues', 'perks', 'stats', 'rival'].forEach((t) => {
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

    if (g.relicsTotal > 0) {
      this.el.relicWrap.classList.remove('hidden');
      put('relics', this.el.relics, 'textContent', `${g.relicsGot}/${g.relicsTotal}`);
    } else {
      this.el.relicWrap.classList.add('hidden');
    }

    // At an altar the button opens it: re-attuning, upgrades and perks are all done there
    const atAltar = g.isAtAltar();
    this.el.btnEvo.classList.toggle('pulse-glow', atAltar && (g.hasAffordableUpgrade() || g.hasAvailablePerk()));
    put('evoBtn', this.el.btnEvo, 'textContent', atAltar ? '★ Altar' : 'Pipo');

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

  // ===== THE PIPO SCREEN: FORM AND HUES, PERKS, UPGRADES, RIVAL =====
  prepareEvoModalOpen() {
    const g = this.game;
    this.activeTab = g.isAtAltar() && g.hasAvailablePerk() ? 'perks' : 'hues';
    this._syncActiveTabDom();
    this.renderEvoModal();
  }

  renderEvoModal() {
    const g = this.game;
    this.el.tabTierCount.textContent = `T${g.getEvo().tier}/5`;
    this.el.tabShardCount.textContent = g.progress.shards;
    this._renderHues();
    this._renderPerks();
    this._renderUpgrades();
    this._renderRival();
  }

  /** The Hues tab: the form they make, every hue held, and (at an altar) which one leads. */
  _renderHues() {
    const g = this.game;
    const form = g.getEvo();
    const { cleared, attune } = g.progress;
    const counts = hueCounts(cleared);
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const next = TIER_AT.find((n) => n > total);
    const atAltar = g.isAtAltar();
    const lead = form.tier ? form.branch : null;

    const growth = next ? `${next - total} more essence${next - total > 1 ? 's' : ''} to Tier ${form.tier + 1}` : 'Apex tier reached';
    const skills = BASE_SKILLS.slice(0, g.guardiansBeaten());
    let html = `
      <div class="evo-card current">
        <div class="evo-card-top">
          <canvas class="evo-avatar-canvas" width="96" height="96" style="border-color:${form.body}"></canvas>
          <div class="evo-card-title-col">
            <div class="evo-name" style="color:${form.body}">${form.name}</div>
            <div class="evo-meta">${form.tier ? `${ELEMENTS[form.branch].name.toUpperCase()} · TIER ${form.tier}` : 'NO HUE YET'}${form.partner ? ` · PARTNER ${ELEMENTS[form.partner].name.toUpperCase()}` : ''}</div>
            <div class="evo-meta">${total} essence${total === 1 ? '' : 's'} · ${growth}</div>
          </div>
        </div>
        <div class="evo-desc">${form.desc}</div>
        <div class="evo-power">${hintText(form.powerSummary)}</div>
        <div class="evo-meta">Base skills: ${skills.length ? skills.join(', ') : 'beat a guardian to learn one'}</div>
      </div>
      <div class="evo-tier-heading">${atAltar ? 'At the altar: choose the hue that leads and the one that partners' : 'Hues held (re-attune at an altar)'}</div>
    `;
    for (const [hue, el] of Object.entries(ELEMENTS)) {
      const n = counts[hue] || 0;
      if (!n) continue;
      const isLead = hue === lead;
      const isPartner = hue === form.partner;
      html += `
        <div class="upgrade-row">
          <div class="evo-name" style="color:${el.c}">${el.name} <span class="evo-meta">(${n} essence${n === 1 ? '' : 's'})</span></div>
          <div>
            ${isLead ? '<span class="pill gold">LEADS</span>' : atAltar ? `<button class="ui-btn sm primary" data-lead="${hue}">Lead</button>` : ''}
            ${isPartner ? '<span class="pill cyan">PARTNER</span>' : atAltar && !isLead && n >= 2 ? `<button class="ui-btn sm" data-partner="${hue}">Partner</button>` : ''}
          </div>
        </div>
      `;
    }
    if (!total) html += '<div class="evo-desc">Clear a stage to take its hue: each stage on the map shows which.</div>';
    this.el.huesPanel.innerHTML = html;
    drawBlobAvatar(this.el.huesPanel.querySelector('canvas'), form, false);

    const choose = (newLead, newPartner) => {
      if (g.attuneTo(newLead, newPartner)) {
        this.renderEvoModal();
        this.updateHud();
      }
    };
    this.el.huesPanel.querySelectorAll('[data-lead]').forEach((btn) => {
      btn.addEventListener('click', () => choose(btn.dataset.lead, attune?.partner || form.partner));
    });
    this.el.huesPanel.querySelectorAll('[data-partner]').forEach((btn) => {
      btn.addEventListener('click', () => choose(lead, btn.dataset.partner));
    });
  }

  /** The Perks tab: one slot per tier reached, one perk equipped in each. */
  _renderPerks() {
    const g = this.game;
    const prog = g.progress;
    const curEvo = g.getEvo();
    const atAltar = g.isAtAltar();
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
      perksHtml += `<div class="evo-tier-heading">${slotNames[t]} ${unlocked ? (chosen ? '★ EQUIPPED (swap at any altar)' : '— UNLOCKED! PICK 1') : `— Reach Tier ${t}`}</div>`;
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
                : !unlocked
                ? '<span class="evo-meta">Locked</span>'
                : atAltar
                ? `<button class="ui-btn sm primary" data-perk-tier="${t}" data-perk-id="${pk.id}">Equip ${pk.name}</button>`
                : '<span class="evo-meta">Equip at an altar</span>'}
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

  /** The Stats tab: the six upgrades, bought with shards at an altar. */
  _renderUpgrades() {
    const g = this.game;
    const prog = g.progress;
    const atAltar = g.isAtAltar();
    this.el.statsSummary.innerHTML = `
      <span class="stat-pill">Max HP: ${g.getMaxHp()}</span>
      <span class="stat-pill">Max EN: ${g.getMaxEnergy()}</span>
      <span class="stat-pill">Power: ${g.getBaseDamage()}</span>
      <span class="stat-pill">Shards: ${prog.shards}</span>
      ${atAltar ? '' : '<span class="stat-pill">Buy at an altar</span>'}
    `;
    let upHtml = '';
    for (const u of UPGRADES) {
      const rank = prog.upgrades[u.id];
      const maxed = rank >= u.maxRank;
      const cost = g.getUpgradeCost(u.id);
      const canBuy = atAltar && !maxed && prog.shards >= cost;
      upHtml += `
        <div class="upgrade-row">
          <div class="evo-name">${u.name} <span class="evo-meta">(${rank}/${u.maxRank})</span></div>
          <div class="evo-desc">${u.desc}</div>
          <div class="evo-power">${u.effectText(rank)}</div>
          <div class="evo-meta">${u.perk2} · ${u.perk4}</div>
          <div>
            ${maxed
              ? '<span class="pill gold">MAXED ★</span>'
              : `<button class="ui-btn sm ${canBuy ? 'primary' : ''}" ${canBuy ? '' : 'disabled'} data-upgrade="${u.id}">Upgrade (${cost} Shard${cost > 1 ? 's' : ''})</button>`}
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

  /** The world map, over everything but the menus. */
  showMap(changed) {
    for (const el of [this.el.titleScreen, this.el.hud, this.el.bossHud, this.el.toast, this.el.evoModal, this.el.victoryModal]) el.classList.add('hidden');
    this.map.show(changed);
    this.updateTouchVisibility();
  }

  hideMap() {
    this.map.hide();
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
