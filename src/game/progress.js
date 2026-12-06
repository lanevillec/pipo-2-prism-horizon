// The save file and everything read from it: the stages cleared and the form their hues make,
// stats, upgrades, experience and energy. Upgrades, perks and re-attuning happen only at an altar.
// These are methods of Game (see game.js): `this` is the game.
import { CONST } from '../constants.js';
import { EVOLUTIONS, ELEMENTS, UPGRADES, xpForLevel, pairWord } from '../evolutions.js';
import { formOf, guardiansBeaten, strongestHues } from '../world.js';
import { fxPalette } from '../pixel/fx.js';

// What each guardian beaten teaches, in order, whatever the route
export const BASE_SKILLS = ['Double Jump', 'Glide'];

export const progressMethods = {
  _createFreshProgress() {
    return {
      // Stages cleared, in the order they were first cleared: Pipo's hues and form follow from them
      cleared: [],
      // The lead and partner hue chosen at an altar, or null to follow the strongest
      attune: null,
      // The form those make (kept here so the story and the rival can read it)
      evoId: 'droplet',
      partner: null,
      level: 1,
      xp: 0,
      dewdrops: 0,
      shards: 0,
      totalShards: 0,
      upgrades: { vitality: 0, aether: 0, spring: 0, power: 0, fortune: 0, ward: 0 },
      tierPerks: { 1: null, 2: null, 3: null, 4: null, 5: null },
      // Where Pipo stands on the map
      currentStage: 0,
      // Aether Shards are one-time finds: which stage shards and guardian rewards are banked
      foundShards: {},
      bossShards: {},
      // Prism Caches opened, by stage: each pays its shard once
      caches: {},
      crowns: {},
      playSeconds: 0,
      difficulty: 'standard',
      seenStageIntros: {},
    };
  },

  _loadSave() {
    try {
      const raw = localStorage.getItem(CONST.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.level !== 'number') return null;
      // A save from before a field existed gets that field's default, one level down too
      const fresh = this._createFreshProgress();
      // From before shards bought upgrades: skill points become shards. From before the map: the
      // stages short of the furthest reached were cleared in order, and a beaten guardian's too
      const { skillPoints = 0, maxUnlockedStage = 0, ...rest } = parsed;
      const cleared = rest.cleared || Array.from({ length: maxUnlockedStage + 1 }, (_, i) => i)
        .filter((i) => i < maxUnlockedStage || rest.bossShards[i]);
      return {
        ...fresh,
        ...rest,
        cleared,
        shards: rest.shards + skillPoints,
        upgrades: { ...fresh.upgrades, ...parsed.upgrades },
        tierPerks: { ...fresh.tierPerks, ...parsed.tierPerks },
      };
    } catch {
      return null;
    }
  },

  hasSave() {
    return !!this._loadSave();
  },

  saveGame() {
    try {
      this.progress.currentStage = this.stageIndex;
      localStorage.setItem(CONST.SAVE_KEY, JSON.stringify(this.progress));
    } catch {}
  },

  isHeroic() {
    return this.progress.difficulty === 'heroic';
  },

  toggleDifficulty() {
    this.progress.difficulty = this.isHeroic() ? 'standard' : 'heroic';
    this.saveGame();
  },

  /** Pipo's form: his lead hue's line at his tier, a partner hue's word, the skills guardians taught. */
  getEvo() {
    const key = `${this.progress.evoId}|${this.progress.partner}|${this.guardiansBeaten()}`;
    if (this._formKey !== key) {
      this._formKey = key;
      const base = EVOLUTIONS[this.progress.evoId];
      const { partner } = this.progress;
      const skills = this.guardiansBeaten();
      const ab = base.abilities;
      this._form = {
        ...base,
        name: partner ? `${pairWord(base.branch, partner)} ${base.name}` : base.name,
        partner,
        abilities: { ...ab, maxJumps: Math.max(ab.maxJumps, skills >= 1 ? 2 : 1), glide: ab.glide || skills >= 2 },
      };
    }
    return this._form;
  },

  guardiansBeaten() {
    return guardiansBeaten(this.progress.cleared);
  },

  /** Sets the form from the hues held and the altar's choice (see formOf in src/world.js). */
  _followHues() {
    const f = formOf(this.progress.cleared, this.progress.attune);
    this.progress.evoId = f.id;
    this.progress.partner = f.partner;
  },

  /** A first clear banks the stage's essence; a replay changes nothing. Returns true if Pipo changed. */
  _clearStage(stage) {
    const p = this.progress;
    if (p.cleared.includes(stage)) return false;
    const leadBefore = strongestHues(p.cleared)[0];
    const formBefore = `${p.evoId}|${p.partner}`;
    p.cleared.push(stage);
    // A hue that overtakes the lead takes over at once; an altar can switch Pipo back
    if (strongestHues(p.cleared)[0] !== leadBefore) p.attune = null;
    this._followHues();
    this.saveGame();
    return `${p.evoId}|${p.partner}` !== formBefore;
  },

  /** True while Pipo stands at an altar (or in a beaten guardian's arena). */
  isAtAltar() {
    return this.time < this.altarUntil;
  },

  /** At an altar: choose which held hue leads and which partners. */
  attuneTo(lead, partner) {
    if (!this.isAtAltar()) return false;
    const before = this.progress.evoId;
    this.progress.attune = { lead, partner };
    this._followHues();
    this._rebuildPlayerRig();
    if (this.progress.evoId !== before) this._celebrateForm();
    this.saveGame();
    return true;
  },

  /** The new form announces itself where Pipo stands. */
  _celebrateForm() {
    const form = this.getEvo();
    const el = this.getElement();
    const pl = this.player;
    this.audio.play('evolve');
    this.fx.pillar(el, pl.x, pl.y, pl.z - 0.05, { life: 0.9 });
    this.fx.burst(el, pl.x, pl.y + 0.8, pl.z, { size: 96, life: 0.55 });
    this.spawnShockwave(pl.x, pl.y + 0.05, pl.z, form.body, 4.5, false, el);
    this.spawnBurst(pl.x, pl.y + 0.8, pl.z, form.accent, 30, el);
    this.flashScreen(fxPalette(el).hi, 0.4);
  },

  hasPerk(perkId) {
    return Object.values(this.progress.tierPerks).includes(perkId);
  },

  getMaxHp() {
    const evo = this.getEvo();
    return 5 + (evo.bonuses.hp || 0) + this.progress.upgrades.vitality;
  },

  getMaxEnergy() {
    return 100 + this.progress.upgrades.aether * 15;
  },

  getBaseDamage() {
    const evo = this.getEvo();
    return 3 + (evo.bonuses.dmg || 0) + Math.ceil(this.progress.upgrades.power * 0.75);
  },

  getMoveSpeed() {
    const evo = this.getEvo();
    const spr = 1 + this.progress.upgrades.spring * 0.03;
    const perk = this.hasPerk('swift_dew') ? 1.12 : 1;
    return (CONST.MOVE_SPEED + (evo.bonuses.speed || 0) * 0.14) * spr * perk;
  },

  getJumpVel() {
    const evo = this.getEvo();
    const spr = 1 + this.progress.upgrades.spring * 0.025;
    const perk = this.hasPerk('sticky_grip') ? 1.1 : 1;
    return (CONST.JUMP_VEL + (evo.bonuses.jump || 0) * 0.14) * spr * perk;
  },

  hasAvailablePerk() {
    const tier = this.getEvo().tier;
    for (let t = 1; t <= tier; t++) {
      if (!this.progress.tierPerks[t]) return true;
    }
    return false;
  },

  /** Shards the next rank of an upgrade costs: 1, 2, 3, then 4, so an upgrade takes ten to max. */
  getUpgradeCost(upgId) {
    return this.progress.upgrades[upgId] + 1;
  },

  hasAffordableUpgrade() {
    return UPGRADES.some((u) => this.progress.upgrades[u.id] < u.maxRank && this.getUpgradeCost(u.id) <= this.progress.shards);
  },

  buyUpgrade(upgId) {
    const u = UPGRADES.find((x) => x.id === upgId);
    if (!u) return false;
    const rank = this.progress.upgrades[upgId];
    const cost = this.getUpgradeCost(upgId);
    if (!this.isAtAltar() || rank >= u.maxRank || this.progress.shards < cost) return false;
    this.progress.shards -= cost;
    this.progress.upgrades[upgId] = rank + 1;
    if (upgId === 'vitality') this.player.hp = Math.min(this.getMaxHp(), this.player.hp + 1);
    this.audio.play('levelUp');
    this.saveGame();
    return true;
  },

  /** The element Pipo's powers are drawn in: the current form's path, or plain dew before evolving. */
  getElement() {
    const b = this.getEvo().branch;
    return ELEMENTS[b] ? b : 'base';
  },

  gainXp(amount) {
    const mult = 1 + this.progress.upgrades.fortune * 0.12;
    this.progress.xp += Math.round(amount * mult);
    let leveled = false;
    while (this.progress.xp >= xpForLevel(this.progress.level)) {
      this.progress.xp -= xpForLevel(this.progress.level);
      this.progress.level++;
      this.progress.shards++;
      this.player.hp = this.getMaxHp();
      this.player.energy = this.getMaxEnergy();
      leveled = true;
    }
    if (leveled) {
      this.audio.play('levelUp');
      this.spawnBurst(this.player.x, this.player.y + 1, this.player.z, '#ffd452', 22);
      this.spawnPopup(this.player.x, this.player.y + 1.8, this.player.z, `★ LEVEL ${this.progress.level}!`, '#ffe875');
      this.showToast(`LEVEL UP! Lv ${this.progress.level}: +1 Aether Shard`);
      this.saveGame();
    }
  },

  gainEnergy(amount) {
    const aethMult = 1 + this.progress.upgrades.aether * 0.15 + (this.hasPerk('harmonic_flow') ? 0.35 : 0);
    this.player.energy = Math.min(this.getMaxEnergy(), this.player.energy + amount * aethMult);
  },

  spendEnergy(baseCost) {
    this.player.castCount++;
    if (this.hasPerk('starlight_surge') && this.player.castCount % 3 === 0) return true;
    const cost = Math.max(4, Math.round(baseCost * (1 - this.progress.upgrades.ward * 0.1)));
    if (this.player.energy < cost) return false;
    this.player.energy -= cost;
    return true;
  },

  rollDamage(mult = 1, isBoss = false) {
    let d = Math.round(this.getBaseDamage() * mult);
    if (isBoss && this.hasPerk('crown_radiance')) d = Math.round(d * 1.3);
    if (this.progress.upgrades.power >= 4 && Math.random() < 0.2) d *= 2;
    return Math.max(1, d);
  },
};
