// What the action buttons do: the Pulse, the evolution Power, the ground slam, and the Apex Skill.
//
// Each Power and Apex Skill is one entry in a table below: the ability flag that grants it (set
// on a form in evolutions.js), its button labels, and what casting it does. To add or change
// one, edit its entry; nothing else needs to know about it. See docs/how-to.md.
import { CONST } from '../constants.js';
import { fxPalette } from '../pixel/fx.js';
import { PROPS } from './props.js';

// ---------------------------------------------------------------------------------------------
// Powers. `cast(g, c)` gets the game and the cast: { p: player, evo, ab: its abilities,
// el: element, fx, fz: the facing direction }. Energy and cooldown are already paid.
// ---------------------------------------------------------------------------------------------

/** The opening every dash Power shares; a form that can also blink passes through things. */
function startDash(g, { p, evo, ab, el, fx, fz }) {
  p.dashTimer = 0.24;
  p.dashDx = fx;
  p.dashDz = fz;
  if (ab.phaseBlink || ab.shadowRend) p.phaseTimer = 0.34;
  g.audio.play('dash');
  g.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
  g.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.4, false, el);
  g.spawnBurst(p.x, p.y + 0.5, p.z, evo.accent, 14, el);
}

/**
 * In priority order: a form holding several of these flags gets the first one listed.
 * `label` and `short` are text, or a function of the form's abilities.
 */
export const POWERS = [
  {
    id: 'shadowRend', label: 'Shadow Rend', short: 'REND',
    cast(g, c) {
      const { p, fx, fz } = c;
      startDash(g, c);
      g.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 15, 0, fz * 15, '#ff3868', g.rollDamage(1.4, true), { homing: true });
      g.gainEnergy(10);
    },
  },
  {
    id: 'cometDash', label: 'Comet Dash', short: 'COMET',
    cast(g, c) {
      const { p } = c;
      startDash(g, c);
      for (let i = -1; i <= 1; i++) {
        const a = p.yaw + i * 0.35;
        g.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, Math.sin(a) * 11, 4.5, Math.cos(a) * 11, '#ff7e38', g.rollDamage(1.0), { gravity: 16, chargesConduit: true });
      }
    },
  },
  {
    id: 'voltDash', label: 'Volt Dash', short: 'DASH',
    cast(g, c) {
      const { p, fx, fz } = c;
      startDash(g, c);
      // Volt Dash charges nearby conduits!
      g.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 14, 0, fz * 14, '#ffe14d', g.rollDamage(1.2), { chargesConduit: true, life: 0.45 });
    },
  },
  {
    // The leap; the landing is `_finishSlam`
    id: 'crystalSlam', label: (ab) => (ab.quakeSlam ? 'Quake Slam' : 'Crystal Slam'), short: 'SLAM',
    cast(g, { p, evo, el }) {
      if (p.onGround) {
        p.vy = 11.5;
        p.onGround = false;
      }
      p.slamActive = true;
      g.audio.play('dash');
      g.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.0, false, el);
      g.spawnBurst(p.x, p.y + 0.3, p.z, evo.accent, 10, el);
    },
  },
  {
    id: 'phaseBlink', label: 'Phase Blink', short: 'BLINK',
    cast(g, { p, el, fx, fz }) {
      p.phaseTimer = 0.42;
      p.dashTimer = 0.16;
      p.dashDx = fx;
      p.dashDz = fz;
      g.audio.play('dash');
      g.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
      g.spawnBurst(p.x, p.y + 0.5, p.z, '#c57dff', 14, el);
    },
  },
  {
    id: 'cryoLance', label: 'Cryo Lance', short: 'LANCE',
    cast(g, { p, el, fx, fz }) {
      g.audio.play('shoot');
      g.fx.burst(el, p.x + fx * 0.9, p.y + 0.65, p.z + fz * 0.9, { size: 48, life: 0.28 });
      g.spawnBurst(p.x + fx * 0.6, p.y + 0.6, p.z + fz * 0.6, '#8cf2ff', 10, el);
      g.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.65, p.z + fz * 0.6, fx * 16, 0, fz * 16, '#8cf2ff', g.rollDamage(1.35, true), { chill: true, splits: true });
    },
  },
  {
    id: 'nectarPop', label: 'Nectar Pop', short: 'POP',
    cast(g, { p, el }) {
      p.vy = g.getJumpVel() * 1.18;
      p.onGround = false;
      g.audio.play('bounce');
      g.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.75 });
      g.spawnBurst(p.x, p.y + 0.3, p.z, '#ff96c5', 18, el);
      g.spawnShockwave(p.x, p.y + 0.05, p.z, '#ff96c5', 3.4, false, el);
    },
  },
  {
    id: 'aquaWave', label: 'Aqua Wave', short: 'WAVE',
    cast(g, { p, el, fx, fz }) {
      g.audio.play('pulse');
      g.fx.burst(el, p.x + fx * 0.9, p.y + 0.5, p.z + fz * 0.9, { size: 48, life: 0.3 });
      g.spawnShockwave(p.x, p.y + 0.05, p.z, '#33b8ff', 2.2, false, el);
      g.spawnBurst(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, '#33b8ff', 12, el);
      g.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, fx * 13, 0, fz * 13, '#33b8ff', g.rollDamage(1.25), { radius: 0.55 });
      p.vx += fx * 5;
      p.vz += fz * 5;
    },
  },
  {
    // A fan of wind tears out ahead of Pipo along the ground, cutting through everything in
    // its path, while the updraft under him throws him skyward
    id: 'galeGust', label: 'Updraft Gust', short: 'GUST',
    cast(g, { p, el, fx, fz }) {
      const gy = p.y + 0.6;
      const struck = new Set();
      for (const s of [-0.34, 0, 0.34]) {
        const a = p.yaw + s;
        g.spawnPlayerProjectile(p.x + Math.sin(a) * 0.5, gy, p.z + Math.cos(a) * 0.5, Math.sin(a) * 15, 0, Math.cos(a) * 15, '#8cf2ff',
          g.rollDamage(1.3, true), { radius: 0.8, life: 0.6, pierce: true, hitSet: struck, slow: 2.0 });
      }
      for (let i = 1; i <= 3; i++) {
        g.fx.pillar(el, p.x + fx * i * 2.6, p.y, p.z + fz * i * 2.6, { life: 0.5, delay: 0.03 + i * 0.07 });
      }
      p.vy = g.getJumpVel() * 1.15;
      p.onGround = false;
      g.audio.play('bounce');
      g.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.7 });
      g.spawnBurst(p.x, p.y + 0.4, p.z, '#8cf2ff', 16, el);
      g.spawnShockwave(p.x, p.y + 0.05, p.z, '#8cf2ff', 4.2, false, el);
      // Clear nearby enemy projectiles!
      for (const ep of g.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < 5.0) ep.life = 0;
      }
    },
  },
  {
    id: 'holySmite', label: 'Radiant Smite', short: 'SMITE',
    cast(g, { p, el, fx, fz }) {
      g.audio.play('pylon');
      const tx = p.x + fx * 4.2;
      const tz = p.z + fz * 4.2;
      g.fx.pillar(el, tx, p.y, tz, { life: 0.75 });
      g.spawnShockwave(tx, p.y + 0.05, tz, '#ffe866', 3.6, false, el);
      g.spawnBurst(tx, p.y + 1.2, tz, '#fff6c4', 18, el);
      g.screenShake = Math.max(g.screenShake, 0.2);
      g.hitStop = 0.04;
      let hit = false;
      for (const e of g.enemies) {
        if (!e.dead && Math.hypot(e.x - tx, e.z - tz) < 3.6) {
          g._hitEnemy(e, g.rollDamage(1.5));
          hit = true;
        }
      }
      if (g.boss && g.boss.active && Math.hypot(g.boss.x - tx, g.boss.z - tz) < 3.6 + g.boss.radius) {
        g.boss.takeDamage(g.rollDamage(1.5, true), g);
        hit = true;
      }
      if (hit) g.gainEnergy(10);
    },
  },
];

// ---------------------------------------------------------------------------------------------
// Apex Skills. The cast also carries `crown(count, radius, delay)`: a ring of element pillars
// around Pipo. The shared opening (freeze, flash, shake, burst) has already played.
// ---------------------------------------------------------------------------------------------

/** A ring of shots thrown outward from Pipo. */
function shotRing(g, { p }, count, speed, color, mult, opts, height = 0.8, turn = p.yaw) {
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * Math.PI * 2;
    g.spawnPlayerProjectile(p.x, p.y + height, p.z, Math.sin(a) * speed, 0, Math.cos(a) * speed, color, g.rollDamage(mult, true), opts);
  }
}

/** The eight-shot burst the frost, water and flame lines share. */
function burstRing(g, c, color, chill) {
  g.audio.play('shoot');
  c.crown(8, 3.0);
  shotRing(g, c, 8, 12, color, 1.2, { chill }, 0.75);
}

export const APEX_SKILLS = [
  {
    id: 'aegisShell', label: 'Aegis Shell', short: 'AEGIS',
    cast(g, { p, crown }) {
      p.aegisTimer = 4.2;
      g.audio.play('evolve');
      crown(6, 1.7);
    },
  },
  {
    id: 'sanctuaryWave', label: 'Sanctuary', short: 'SANCT',
    cast(g, { p, crown }) {
      p.hp = Math.min(g.getMaxHp(), p.hp + 1);
      g.audio.play('evolve');
      crown(5, 2.6);
      crown(7, 5.2, 0.22);
      for (const ep of g.enemyProjectiles) ep.life = 0;
      g.strikes.length = 0;
      for (const e of g.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 6.0) g._hitEnemy(e, g.rollDamage(1.5));
      }
      if (g.boss && g.boss.active && Math.hypot(g.boss.x - p.x, g.boss.z - p.z) < 6.5) {
        g.boss.takeDamage(g.rollDamage(1.6, true), g);
      }
    },
  },
  {
    id: 'sunburstBloom', label: 'Sunburst', short: 'BLOOM',
    cast(g, c) {
      const { p, crown } = c;
      p.hp = Math.min(g.getMaxHp(), p.hp + 1);
      g.audio.play('berry');
      crown(5, 2.4);
      shotRing(g, c, 5, 11, '#ff96d5', 1.15, { homing: true }, 0.8, 0);
    },
  },
  {
    id: 'starNova', label: 'Star Nova', short: 'NOVA',
    cast(g, c) {
      g.audio.play('shoot');
      c.crown(5, 2.8);
      shotRing(g, c, 5, 12, '#c57dff', 1.25, { homing: true }, 0.8, 0);
    },
  },
  {
    id: 'abyssalRift', label: 'Abyssal Rift', short: 'RIFT',
    cast(g, c) {
      g.audio.play('bossRoar');
      c.crown(6, 2.6);
      shotRing(g, c, 6, 13, '#ff2e63', 1.35, { homing: true });
    },
  },
  {
    id: 'arcBolt',
    label: (ab) => (ab.tripleBolt ? 'Triple Arc' : 'Arc Bolt'),
    short: (ab) => (ab.tripleBolt ? '3xBOLT' : 'BOLT'),
    cast(g, { p, ab, el, fx, fz, crown }) {
      g.audio.play('shoot');
      crown(5, 2.2);
      // Lightning walks out ahead of the bolts
      for (let i = 1; i <= 4; i++) {
        g.fx.pillar(el, p.x + fx * i * 1.9, p.y, p.z + fz * i * 1.9, { life: 0.55, delay: 0.04 + i * 0.05 });
      }
      const spread = ab.tripleBolt ? [-0.28, 0, 0.28] : [0];
      for (const s of spread) {
        const a = p.yaw + s;
        g.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, Math.sin(a) * 18, 0, Math.cos(a) * 18, '#ffe14d', g.rollDamage(1.45, true), { chargesConduit: true });
      }
    },
  },
  {
    // The storm stays with Pipo: cyclones circle him, sweeping in and out, and everything they
    // touch is cut again and again until they blow out. Enemy shots that meet one are gone.
    id: 'tempestBlades', label: 'Tempest', short: 'STORM',
    cast(g, { p, evo, crown }) {
      g.audio.play('shoot');
      crown(6, 2.6);
      const count = evo.tier >= 4 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        g.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, 0, 0, 0, '#8cf2d8', g.rollDamage(0.7, true), {
          radius: 0.75, life: CONST.STORM_TIME, pierce: true,
          orbit: { a: p.yaw + (i / count) * Math.PI * 2, spin: 5.2, t: 0 },
        });
      }
    },
  },
  { id: 'blizzardRing', label: 'Blizzard', short: 'FROST', cast: (g, c) => burstRing(g, c, '#8cf2ff', true) },
  { id: 'maelstrom', label: 'Maelstrom', short: 'VORTEX', cast: (g, c) => burstRing(g, c, '#33b8ff', false) },
  { id: 'solarFlare', label: 'Solar Flare', short: 'FLARE', cast: (g, c) => burstRing(g, c, '#ff6e42', false) },
];

const pick = (table, ab) => table.find((s) => ab[s.id]) || null;
const text = (v, ab) => (typeof v === 'function' ? v(ab) : v);

// These are methods of Game3D (see ../game3d.js): `this` is the game.
export const powersMethods = {
  /** The Power and Apex Skill of the current form, or null if it has none. */
  getPower() {
    return pick(POWERS, this.getEvo().abilities);
  },

  getApex() {
    return pick(APEX_SKILLS, this.getEvo().abilities);
  },

  hasEvoPower() {
    return !!this.getPower();
  },

  hasApexSkill() {
    return !!this.getApex();
  },

  getPowerLabel() {
    const s = this.getPower();
    return s ? text(s.label, this.getEvo().abilities) : 'Power';
  },

  getApexLabel() {
    const s = this.getApex();
    return s ? text(s.label, this.getEvo().abilities) : 'Apex';
  },

  getPowerShortLabel() {
    const s = this.getPower();
    return s ? text(s.short, this.getEvo().abilities) : 'POWER';
  },

  getApexShortLabel() {
    const s = this.getApex();
    return s ? text(s.short, this.getEvo().abilities) : 'APEX';
  },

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
        const piece = PROPS[pr.type];
        if (piece && piece.pulse) piece.pulse(this, pr);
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
    const power = this.getPower();
    if (!power) return;
    const p = this.player;
    const evo = this.getEvo();
    if (!this.spendEnergy(16)) {
      this.showToast('Not enough Energy!');
      return;
    }
    p.powerCd = 0.72 * cdMult;
    p.squashX = 1.25;
    p.squashY = 0.8;
    power.cast(this, { p, evo, ab: evo.abilities, el: this.getElement(), fx: Math.sin(p.yaw), fz: Math.cos(p.yaw) });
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
    const apex = this.getApex();
    if (!apex) return;
    const p = this.player;
    const evo = this.getEvo();
    if (!this.spendEnergy(28)) {
      this.showToast('Not enough Energy for Apex Skill!');
      return;
    }
    p.apexCd = 1.6 * cdMult;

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
    apex.cast(this, { p, evo, ab: evo.abilities, el, fx: Math.sin(p.yaw), fz: Math.cos(p.yaw), crown });
  },
};
