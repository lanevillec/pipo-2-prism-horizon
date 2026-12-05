// The save file and everything read from it: stats, evolutions, upgrades, experience and energy.
// These are methods of Game3D (see ../game3d.js): `this` is the game.
import { CONST } from '../constants.js';
import { EVOLUTIONS, ELEMENTS, UPGRADES, xpForLevel } from '../evolutions.js';
import { fxPalette } from '../pixel/fx.js';

export const progressMethods = {
  _createFreshProgress() {
    return {
      evoId: 'droplet',
      level: 1,
      xp: 0,
      dewdrops: 0,
      shards: 0,
      totalShards: 0,
      skillPoints: 0,
      upgrades: { vitality: 0, aether: 0, spring: 0, power: 0, fortune: 0, ward: 0 },
      tierPerks: { 1: null, 2: null, 3: null, 4: null, 5: null },
      maxUnlockedStage: 0,
      currentStage: 0,
      // Aether Shards are one-time finds: which stage shards and guardian rewards are banked
      foundShards: {},
      bossShards: {},
      // Prism Caches opened, by stage: each pays its skill point once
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
      return Object.assign(this._createFreshProgress(), parsed);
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

  getEvo() {
    return EVOLUTIONS[this.progress.evoId] || EVOLUTIONS.droplet;
  },

  hasPerk(perkId) {
    return Object.values(this.progress.tierPerks || {}).includes(perkId);
  },

  getMaxHp() {
    const evo = this.getEvo();
    return 5 + (evo.bonuses.hp || 0) + (this.progress.upgrades.vitality || 0);
  },

  getMaxEnergy() {
    return 100 + (this.progress.upgrades.aether || 0) * 15;
  },

  getBaseDamage() {
    const evo = this.getEvo();
    return 3 + (evo.bonuses.dmg || 0) + Math.ceil((this.progress.upgrades.power || 0) * 0.75);
  },

  getMoveSpeed() {
    const evo = this.getEvo();
    const spr = 1 + (this.progress.upgrades.spring || 0) * 0.03;
    const perk = this.hasPerk('swift_dew') ? 1.12 : 1;
    return (CONST.MOVE_SPEED + (evo.bonuses.speed || 0) * 0.14) * spr * perk;
  },

  getJumpVel() {
    const evo = this.getEvo();
    const spr = 1 + (this.progress.upgrades.spring || 0) * 0.025;
    const perk = this.hasPerk('sticky_grip') ? 1.1 : 1;
    return (CONST.JUMP_VEL + (evo.bonuses.jump || 0) * 0.14) * spr * perk;
  },

  hasEvoPower() {
    const a = this.getEvo().abilities;
    return !!(a.voltDash || a.crystalSlam || a.phaseBlink || a.cryoLance || a.nectarPop || a.aquaWave || a.galeGust || a.cometDash || a.holySmite || a.shadowRend);
  },

  hasApexSkill() {
    const a = this.getEvo().abilities;
    return !!(a.arcBolt || a.aegisShell || a.starNova || a.blizzardRing || a.sunburstBloom || a.maelstrom || a.tempestBlades || a.solarFlare || a.sanctuaryWave || a.abyssalRift);
  },

  getPowerLabel() {
    const a = this.getEvo().abilities;
    if (a.shadowRend) return 'Shadow Rend';
    if (a.holySmite) return 'Radiant Smite';
    if (a.cometDash) return 'Comet Dash';
    if (a.voltDash) return 'Volt Dash';
    if (a.crystalSlam) return a.quakeSlam ? 'Quake Slam' : 'Crystal Slam';
    if (a.phaseBlink) return 'Phase Blink';
    if (a.cryoLance) return 'Cryo Lance';
    if (a.nectarPop) return 'Nectar Pop';
    if (a.aquaWave) return 'Aqua Wave';
    if (a.galeGust) return 'Updraft Gust';
    return 'Power';
  },

  getApexLabel() {
    const a = this.getEvo().abilities;
    if (a.abyssalRift) return 'Abyssal Rift';
    if (a.sanctuaryWave) return 'Sanctuary';
    if (a.solarFlare) return 'Solar Flare';
    if (a.tripleBolt) return 'Triple Arc';
    if (a.arcBolt) return 'Arc Bolt';
    if (a.aegisShell) return 'Aegis Shell';
    if (a.starNova) return 'Star Nova';
    if (a.blizzardRing) return 'Blizzard';
    if (a.sunburstBloom) return 'Sunburst';
    if (a.maelstrom) return 'Maelstrom';
    if (a.tempestBlades) return 'Tempest';
    return 'Apex';
  },

  getPowerShortLabel() {
    const a = this.getEvo().abilities;
    if (a.shadowRend) return 'REND';
    if (a.holySmite) return 'SMITE';
    if (a.cometDash) return 'COMET';
    if (a.voltDash) return 'DASH';
    if (a.crystalSlam) return 'SLAM';
    if (a.phaseBlink) return 'BLINK';
    if (a.cryoLance) return 'LANCE';
    if (a.nectarPop) return 'POP';
    if (a.aquaWave) return 'WAVE';
    if (a.galeGust) return 'GUST';
    return 'POWER';
  },

  getApexShortLabel() {
    const a = this.getEvo().abilities;
    if (a.abyssalRift) return 'RIFT';
    if (a.sanctuaryWave) return 'SANCT';
    if (a.solarFlare) return 'FLARE';
    if (a.tripleBolt) return '3xBOLT';
    if (a.arcBolt) return 'BOLT';
    if (a.aegisShell) return 'AEGIS';
    if (a.starNova) return 'NOVA';
    if (a.blizzardRing) return 'FROST';
    if (a.sunburstBloom) return 'BLOOM';
    if (a.maelstrom) return 'VORTEX';
    if (a.tempestBlades) return 'STORM';
    return 'APEX';
  },

  canEvolveTo(targetId) {
    const cur = this.getEvo();
    const target = EVOLUTIONS[targetId];
    if (!target || target.id === cur.id) return false;
    if (!target.parents.includes(cur.id)) return false;
    if (this.progress.maxUnlockedStage < (target.unlockStage || 0)) return false;
    return this.progress.level >= target.reqLevel && this.progress.shards >= target.costShards;
  },

  hasAvailableEvolution() {
    return Object.keys(EVOLUTIONS).some((id) => this.canEvolveTo(id));
  },

  hasAvailablePerk() {
    const tier = this.getEvo().tier;
    for (let t = 1; t <= tier; t++) {
      if (!this.progress.tierPerks[t]) return true;
    }
    return false;
  },

  evolveTo(targetId) {
    if (!this.canEvolveTo(targetId)) return false;
    const target = EVOLUTIONS[targetId];
    this.progress.shards -= target.costShards;
    this.progress.evoId = target.id;
    this.player.hp = this.getMaxHp();
    this.player.energy = this.getMaxEnergy();
    this._rebuildPlayerRig();
    this.audio.play('evolve');
    // The new element announces itself
    const el = this.getElement();
    const pl = this.player;
    this.fx.pillar(el, pl.x, pl.y, pl.z - 0.05, { life: 0.9 });
    this.fx.burst(el, pl.x, pl.y + 0.8, pl.z, { size: 96, life: 0.55 });
    this.spawnShockwave(pl.x, pl.y + 0.05, pl.z, target.body, 4.5, false, el);
    this.spawnBurst(pl.x, pl.y + 0.8, pl.z, target.accent, 30, el);
    this.flashScreen(fxPalette(el).hi, 0.4);
    this.screenShake = Math.max(this.screenShake, 0.3);
    this.showToast(`Evolved into ${target.name}! Check Tier Perks & Rival Vex!`);
    this.saveGame();
    return true;
  },

  /** Skill Points the next rank of a skill costs: 1, 2, 3, then 4, so a skill takes ten to max. */
  getUpgradeCost(upgId) {
    return (this.progress.upgrades[upgId] || 0) + 1;
  },

  hasAffordableUpgrade() {
    return UPGRADES.some((u) => (this.progress.upgrades[u.id] || 0) < u.maxRank && this.getUpgradeCost(u.id) <= this.progress.skillPoints);
  },

  buyUpgrade(upgId) {
    const u = UPGRADES.find((x) => x.id === upgId);
    if (!u) return false;
    const rank = this.progress.upgrades[upgId] || 0;
    const cost = this.getUpgradeCost(upgId);
    if (rank >= u.maxRank || this.progress.skillPoints < cost) return false;
    this.progress.skillPoints -= cost;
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
    const hadEvo = this.hasAvailableEvolution();
    const mult = 1 + (this.progress.upgrades.fortune || 0) * 0.12;
    this.progress.xp += Math.round(amount * mult);
    let leveled = false;
    while (this.progress.xp >= xpForLevel(this.progress.level)) {
      this.progress.xp -= xpForLevel(this.progress.level);
      this.progress.level++;
      this.progress.skillPoints++;
      this.player.hp = this.getMaxHp();
      this.player.energy = this.getMaxEnergy();
      leveled = true;
    }
    if (leveled) {
      this.audio.play('levelUp');
      this.spawnBurst(this.player.x, this.player.y + 1, this.player.z, '#ffd452', 22);
      this.spawnPopup(this.player.x, this.player.y + 1.8, this.player.z, `★ LEVEL ${this.progress.level}!`, '#ffe875');
      this.showToast(`LEVEL UP! Lv ${this.progress.level} (+1 Skill Point) — Press [E] to Upgrade!`);
      this.saveGame();
    }
    if (!hadEvo && this.hasAvailableEvolution()) {
      this.spawnPopup(this.player.x, this.player.y + 2.3, this.player.z, '★ NEW FORM READY! [E]', '#ffe866');
      this.showToast('★ NEW EVOLUTION UNLOCKED! Tap ★ EVOLVE READY! (or press [E])!', 4800);
    }
  },

  gainEnergy(amount) {
    const aethMult = 1 + (this.progress.upgrades.aether || 0) * 0.15 + (this.hasPerk('harmonic_flow') ? 0.35 : 0);
    this.player.energy = Math.min(this.getMaxEnergy(), this.player.energy + amount * aethMult);
  },

  spendEnergy(baseCost) {
    this.player.castCount++;
    if (this.hasPerk('starlight_surge') && this.player.castCount % 3 === 0) return true;
    const cost = Math.max(4, Math.round(baseCost * (1 - (this.progress.upgrades.ward || 0) * 0.1)));
    if (this.player.energy < cost) return false;
    this.player.energy -= cost;
    return true;
  },

  rollDamage(mult = 1, isBoss = false) {
    let d = Math.round(this.getBaseDamage() * mult);
    if (isBoss && this.hasPerk('crown_radiance')) d = Math.round(d * 1.3);
    if ((this.progress.upgrades.power || 0) >= 4 && Math.random() < 0.2) d *= 2;
    return Math.max(1, d);
  },
};
