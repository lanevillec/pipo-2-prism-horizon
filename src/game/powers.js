// What the action buttons do: the Pulse, the evolution Power, the ground slam, and the Apex Skill.
// These are methods of Game3D (see ../game3d.js): `this` is the game.
import { CONST } from '../constants.js';
import { fxPalette } from '../pixel/fx.js';

export const powersMethods = {
  _doPulse(isFree = false) {
    const p = this.player;
    const evo = this.getEvo();
    const radius = 3.1 * ((this.progress.upgrades.power || 0) >= 2 ? 1.25 : 1) * (this.hasPerk('twin_pulse') ? 1.25 : 1);
    // A higher form's Pulse is a bigger blast: it reaches further against enemies (switches,
    // crates and cracked blocks keep the plain radius, so no puzzle can be pulsed from afar)
    const tier = evo.tier || 0;
    const blast = radius * (1 + tier * 0.09);
    p.squashX = 1.35;
    p.squashY = 0.72;
    if (!isFree) this.audio.play('pulse');
    const el = this.getElement();
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent || '#4de8ff', blast, false, el);
    this.fx.burst(el, p.x, p.y + 0.5, p.z, { size: 48 + tier * 10, life: 0.3 + tier * 0.03 });
    this.spawnBurst(p.x, p.y + 0.4, p.z, evo.accent, 8 + tier * 3, el);
    if (tier >= 3 && !isFree) this.screenShake = Math.max(this.screenShake, 0.05 + tier * 0.03);

    // Push unlocked crates smoothly!
    for (const c of this.crates) {
      if (c.locked) continue;
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < radius + 0.8 && Math.abs(c.y - p.y) < 1.5) {
        const nx = d > 0.01 ? dx / d : Math.sin(p.yaw);
        const nz = d > 0.01 ? dz / d : Math.cos(p.yaw);
        c.vx += nx * 11;
        c.vz += nz * 11;
        if (!c.nudge) c.nudge = { x: c.x, z: c.z, t: 0.5 };
      }
    }

    // Break cracked blocks!
    for (const b of this.blocks) {
      if (b.kind === 'cracked' && !b.broken) {
        const d = Math.hypot(b.curX - p.x, b.curZ - p.z);
        if (d < radius + Math.max(b.w, b.d) * 0.5 && Math.abs(b.curY - p.y) < 2.2) {
          this._shatterBlock(b);
        }
      }
    }

    // Activate switches, conduits, and boss pylons!
    for (const pr of this.props) {
      const d = Math.hypot(pr.x - p.x, pr.z - p.z);
      if (d < radius + 0.9 && Math.abs(pr.y - p.y) < 2.2) {
        if (pr.type === 'switch' || pr.type === 'conduit') this._activateProp(pr);
        if (pr.type === 'resonator' && !pr.active) this._tryResonator(pr);
        if (pr.type === 'pylon' && pr.cooldown <= 0) this._activatePylon(pr);
      }
    }

    // Damage enemies!
    const dmg = this.rollDamage(this.hasPerk('twin_pulse') ? 1.25 : 1.0, false);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < blast + 0.5 && Math.abs(e.y - p.y) < 1.8) {
        this._hitEnemy(e, dmg);
        if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
      }
    }

    // Damage boss!
    if (this.boss && this.boss.active && !this.boss.defeated) {
      if (Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < radius + this.boss.radius && Math.abs(this.boss.y - p.y) < 2.4) {
        this.boss.takeDamage(this.rollDamage(1.0, true), this);
        if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
      }
    }

    // Mirror Shell reflects enemy projectiles!
    if (this.hasPerk('mirror_shell')) {
      for (const ep of this.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < radius + 0.6) {
          ep.life = 0;
          this.spawnPlayerProjectile(ep.x, ep.y, ep.z, -ep.vx * 1.4, 0, -ep.vz * 1.4, '#78f5ff', this.rollDamage(1.2, true), { homing: true });
        }
      }
    }
  },

  _doEvoPower(cdMult) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    if (!this.spendEnergy(16)) {
      this.showToast('Not enough Energy!');
      return;
    }

    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);
    p.powerCd = 0.72 * cdMult;
    const el = this.getElement();
    p.squashX = 1.25;
    p.squashY = 0.8;

    if (ab.shadowRend || ab.voltDash || ab.cometDash) {
      p.dashTimer = 0.24;
      p.dashDx = fx;
      p.dashDz = fz;
      if (ab.phaseBlink || ab.shadowRend) p.phaseTimer = 0.34;
      this.audio.play('dash');
      this.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
      this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.4, false, el);
      this.spawnBurst(p.x, p.y + 0.5, p.z, evo.accent, 14, el);

      if (ab.shadowRend) {
        this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 15, 0, fz * 15, '#ff3868', this.rollDamage(1.4, true), { homing: true });
        this.gainEnergy(10);
      } else if (ab.cometDash) {
        for (let i = -1; i <= 1; i++) {
          const a = p.yaw + i * 0.35;
          this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, Math.sin(a) * 11, 4.5, Math.cos(a) * 11, '#ff7e38', this.rollDamage(1.0), { gravity: 16, chargesConduit: true });
        }
      } else {
        // Volt Dash charges nearby conduits!
        this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 14, 0, fz * 14, '#ffe14d', this.rollDamage(1.2), { chargesConduit: true, life: 0.45 });
      }
    } else if (ab.crystalSlam) {
      if (p.onGround) {
        p.vy = 11.5;
        p.onGround = false;
      }
      p.slamActive = true;
      this.audio.play('dash');
      this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.0, false, el);
      this.spawnBurst(p.x, p.y + 0.3, p.z, evo.accent, 10, el);
    } else if (ab.phaseBlink) {
      p.phaseTimer = 0.42;
      p.dashTimer = 0.16;
      p.dashDx = fx;
      p.dashDz = fz;
      this.audio.play('dash');
      this.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
      this.spawnBurst(p.x, p.y + 0.5, p.z, '#c57dff', 14, el);
    } else if (ab.cryoLance) {
      this.audio.play('shoot');
      this.fx.burst(el, p.x + fx * 0.9, p.y + 0.65, p.z + fz * 0.9, { size: 48, life: 0.28 });
      this.spawnBurst(p.x + fx * 0.6, p.y + 0.6, p.z + fz * 0.6, '#8cf2ff', 10, el);
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.65, p.z + fz * 0.6, fx * 16, 0, fz * 16, '#8cf2ff', this.rollDamage(1.35, true), { chill: true, splits: true });
    } else if (ab.nectarPop) {
      p.vy = this.getJumpVel() * 1.18;
      p.onGround = false;
      this.audio.play('bounce');
      this.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.75 });
      this.spawnBurst(p.x, p.y + 0.3, p.z, '#ff96c5', 18, el);
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#ff96c5', 3.4, false, el);
    } else if (ab.aquaWave) {
      this.audio.play('pulse');
      this.fx.burst(el, p.x + fx * 0.9, p.y + 0.5, p.z + fz * 0.9, { size: 48, life: 0.3 });
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#33b8ff', 2.2, false, el);
      this.spawnBurst(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, '#33b8ff', 12, el);
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, fx * 13, 0, fz * 13, '#33b8ff', this.rollDamage(1.25), { radius: 0.55 });
      p.vx += fx * 5;
      p.vz += fz * 5;
    } else if (ab.galeGust) {
      // A fan of wind tears out ahead of Pipo along the ground, cutting through everything in
      // its path, while the updraft under him throws him skyward
      const gy = p.y + 0.6;
      const struck = new Set();
      for (const s of [-0.34, 0, 0.34]) {
        const a = p.yaw + s;
        this.spawnPlayerProjectile(p.x + Math.sin(a) * 0.5, gy, p.z + Math.cos(a) * 0.5, Math.sin(a) * 15, 0, Math.cos(a) * 15, '#8cf2ff',
          this.rollDamage(1.3, true), { radius: 0.8, life: 0.6, pierce: true, hitSet: struck, slow: 2.0 });
      }
      for (let i = 1; i <= 3; i++) {
        this.fx.pillar(el, p.x + fx * i * 2.6, p.y, p.z + fz * i * 2.6, { life: 0.5, delay: 0.03 + i * 0.07 });
      }
      p.vy = this.getJumpVel() * 1.15;
      p.onGround = false;
      this.audio.play('bounce');
      this.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.7 });
      this.spawnBurst(p.x, p.y + 0.4, p.z, '#8cf2ff', 16, el);
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#8cf2ff', 4.2, false, el);
      // Clear nearby enemy projectiles!
      for (const ep of this.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < 5.0) ep.life = 0;
      }
    } else if (ab.holySmite) {
      this.audio.play('pylon');
      const tx = p.x + fx * 4.2;
      const tz = p.z + fz * 4.2;
      this.fx.pillar(el, tx, p.y, tz, { life: 0.75 });
      this.spawnShockwave(tx, p.y + 0.05, tz, '#ffe866', 3.6, false, el);
      this.spawnBurst(tx, p.y + 1.2, tz, '#fff6c4', 18, el);
      this.screenShake = Math.max(this.screenShake, 0.2);
      this.hitStop = 0.04;
      let hit = false;
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - tx, e.z - tz) < 3.6) {
          this._hitEnemy(e, this.rollDamage(1.5));
          hit = true;
        }
      }
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - tx, this.boss.z - tz) < 3.6 + this.boss.radius) {
        this.boss.takeDamage(this.rollDamage(1.5, true), this);
        hit = true;
      }
      if (hit) this.gainEnergy(10);
    }
  },

  _finishSlam() {
    const p = this.player;
    p.slamActive = false;
    const evo = this.getEvo();
    const rad = evo.abilities.quakeSlam ? 5.2 : 3.8;
    this.audio.play('slam');
    const el = this.getElement();
    const big = !!evo.abilities.quakeSlam;
    this.screenShake = Math.max(this.screenShake, big ? 0.5 : 0.36);
    this.hitStop = big ? 0.09 : 0.06;
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent || '#ffb84d', rad, false, el);
    this.fx.burst(el, p.x, p.y + 0.5, p.z, { size: 96, life: 0.4 });
    // The ground answers: strikes erupt in a ring around the impact
    const n = big ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      this.fx.pillar(el, p.x + Math.cos(a) * rad * 0.55, p.y, p.z + Math.sin(a) * rad * 0.55, { life: 0.7, delay: 0.03 + i * 0.025 });
    }
    this.spawnBurst(p.x, p.y + 0.2, p.z, evo.body, 24, el);

    for (const b of this.blocks) {
      if (b.kind === 'cracked' && !b.broken && Math.hypot(b.curX - p.x, b.curZ - p.z) < rad + 1.0) {
        this._shatterBlock(b);
      }
    }
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < rad) {
        this._hitEnemy(e, this.rollDamage(1.65));
      }
    }
    if (this.boss && this.boss.active && Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < rad + this.boss.radius) {
      this.boss.takeDamage(this.rollDamage(1.65, true), this);
    }
  },

  _doApexSkill(cdMult) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    if (!this.spendEnergy(28)) {
      this.showToast('Not enough Energy for Apex Skill!');
      return;
    }
    p.apexCd = 1.6 * cdMult;
    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);

    // Every Apex Skill opens the same way: the world holds its breath, then the element erupts
    const el = this.getElement();
    const pal = fxPalette(el);
    this.hitStop = 0.1;
    this.flashScreen(pal.hi, 0.34);
    this.screenShake = Math.max(this.screenShake, 0.42);
    p.squashX = 0.72;
    p.squashY = 1.38;
    this.fx.burst(el, p.x, p.y + 0.7, p.z, { size: 96, life: 0.5 });
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 6.2, false, el);
    this.spawnBurst(p.x, p.y + 0.7, p.z, evo.accent, 28, el);
    const crown = (count, radius, delay0 = 0.05) => {
      for (let i = 0; i < count; i++) {
        const a = p.yaw + (i / count) * Math.PI * 2;
        this.fx.pillar(el, p.x + Math.sin(a) * radius, p.y, p.z + Math.cos(a) * radius, { life: 0.8, delay: delay0 + i * 0.03 });
      }
    };

    if (ab.aegisShell) {
      p.aegisTimer = 4.2;
      this.audio.play('evolve');
      crown(6, 1.7);
    } else if (ab.sanctuaryWave) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('evolve');
      crown(5, 2.6);
      crown(7, 5.2, 0.22);
      for (const ep of this.enemyProjectiles) ep.life = 0;
      this.strikes.length = 0;
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 6.0) this._hitEnemy(e, this.rollDamage(1.5));
      }
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < 6.5) {
        this.boss.takeDamage(this.rollDamage(1.6, true), this);
      }
    } else if (ab.sunburstBloom) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('berry');
      crown(5, 2.4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 11, 0, Math.cos(a) * 11, '#ff96d5', this.rollDamage(1.15, true), { homing: true });
      }
    } else if (ab.starNova) {
      this.audio.play('shoot');
      crown(5, 2.8);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 12, 0, Math.cos(a) * 12, '#c57dff', this.rollDamage(1.25, true), { homing: true });
      }
    } else if (ab.abyssalRift) {
      this.audio.play('bossRoar');
      crown(6, 2.6);
      for (let i = 0; i < 6; i++) {
        const a = p.yaw + (i / 6) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 13, 0, Math.cos(a) * 13, '#ff2e63', this.rollDamage(1.35, true), { homing: true });
      }
    } else if (ab.arcBolt || ab.tripleBolt) {
      this.audio.play('shoot');
      crown(5, 2.2);
      // Lightning walks out ahead of the bolts
      for (let i = 1; i <= 4; i++) {
        this.fx.pillar(el, p.x + fx * i * 1.9, p.y, p.z + fz * i * 1.9, { life: 0.55, delay: 0.04 + i * 0.05 });
      }
      const spread = ab.tripleBolt ? [-0.28, 0, 0.28] : [0];
      for (const s of spread) {
        const a = p.yaw + s;
        this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, Math.sin(a) * 18, 0, Math.cos(a) * 18, '#ffe14d', this.rollDamage(1.45, true), { chargesConduit: true });
      }
    } else if (ab.tempestBlades) {
      // The storm stays with Pipo: cyclones circle him, sweeping in and out, and everything they
      // touch is cut again and again until they blow out. Enemy shots that meet one are gone.
      this.audio.play('shoot');
      crown(6, 2.6);
      const count = evo.tier >= 4 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, 0, 0, 0, '#8cf2d8', this.rollDamage(0.7, true), {
          radius: 0.75, life: CONST.STORM_TIME, pierce: true,
          orbit: { a: p.yaw + (i / count) * Math.PI * 2, spin: 5.2, t: 0 },
        });
      }
    } else if (ab.blizzardRing || ab.maelstrom || ab.solarFlare) {
      this.audio.play('shoot');
      crown(8, 3.0);
      const count = 8;
      const col = ab.blizzardRing ? '#8cf2ff' : ab.maelstrom ? '#33b8ff' : '#ff6e42';
      for (let i = 0; i < count; i++) {
        const a = p.yaw + (i / count) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.75, p.z, Math.sin(a) * 12, 0, Math.cos(a) * 12, col, this.rollDamage(1.2, true), { chill: !!ab.blizzardRing });
      }
    } else {
      this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, fx * 15, 0, fz * 15, evo.accent, this.rollDamage(1.4, true), { homing: true });
    }
  },
};
