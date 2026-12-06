// Enemies and the stage guardian: how they move, attack, take hits and fall.
// These are methods of Game (see game.js): `this` is the game.
import { CONST } from '../constants.js';
import { getBossDialogue, getFinalPhaseDialogue } from '../story.js';
import { PPU } from '../pixel/view.js';
import { BASE_SKILLS } from './progress.js';

// Every kind of enemy: its health before stage scaling, and how it moves and attacks each frame.
// `move(g, e, dt, slow)` gets the game, the enemy, the frame time and 1 (or 0.55 while chilled);
// `e.phase` is the enemy's own clock, which it may read to place itself around its home spot.
// Optional: `rate` (how fast that clock runs), `armoured` (a stomp only chips it), `fell` (what
// happens where it is defeated). To add a kind see docs/how-to.md.
const PHASE_RATE = 1.85;

/** Back and forth around home in a flattened loop: slimes, beetles, and hoppers between hops. */
function patrol(e) {
  e.x = e.homeX + Math.sin(e.phase) * e.range;
  e.z = e.homeZ + Math.cos(e.phase * 0.7) * (e.range * 0.5);
  e.faceX = Math.cos(e.phase) >= 0 ? 1 : -1;
}

export const ENEMIES = {
  slime: { hp: 5, move: (g, e) => patrol(e) },
  beetle: { hp: 10, armoured: true, move: (g, e) => patrol(e) },
  hopper: {
    hp: 5,
    rate: 2.8,
    move(g, e) {
      patrol(e);
      e.y = e.homeY + Math.abs(Math.sin(e.phase * 2.2)) * 1.45;
    },
  },
  jelly: {
    hp: 5,
    move(g, e, dt, slow) {
      e.x = e.homeX + Math.cos(e.phase) * e.range;
      e.y = e.homeY + Math.sin(e.phase * 1.8) * 0.75;
      e.z = e.homeZ + Math.sin(e.phase) * (e.range * 0.65);
      e.faceX = -Math.sin(e.phase) >= 0 ? 1 : -1;
    },
  },
  popper: {
    hp: 6,
    move(g, e, dt, slow) {
      const p = g.player;
      e.faceX = p.x >= e.x ? 1 : -1;
      e.shootCd -= dt * slow;
      const dP = Math.hypot(p.x - e.x, p.z - e.z);
      if (e.shootCd <= 0 && dP < 15.5) {
        e.shootCd = g.isHeroic() ? 1.5 : 2.05;
        const a = Math.atan2(p.x - e.x, p.z - e.z);
        g.spawnEnemyProjectile(e.x, e.y + 0.65, e.z, Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4, '#c57dff', 0.3);
        g.audio.play('shoot');
      }
    },
  },
  bumble: {
    hp: 5,
    move(g, e, dt, slow) {
      // Sunpetal: bumbles after Pipo while he is near, slowly enough to walk away from
      g._drift(e, dt * slow, 6, e.range + 0.5, 2.4);
      e.y = e.homeY + 0.35 + Math.sin(e.phase * 3) * 0.15;
    },
  },
  wisp_foe: {
    hp: 3,
    // An ember wisp goes out with a bang: get clear of where it fell
    fell: (g, e) => g.spawnStrike(e.x, e.homeY, e.z, 1.3, 0.65, 'flame', '#ff7a45'),
    move(g, e, dt, slow) {
      // Citadel: a fast ember that hunts Pipo, and bursts where it is put out
      g._drift(e, dt * slow, e.range + 5, e.range + 2, 4.2);
      e.y = e.homeY + 0.3 + Math.sin(e.phase * 4) * 0.12;
    },
  },
  crystal_crab: {
    hp: 7,
    move(g, e, dt, slow) {
      const p = g.player;
      // Glacier: scuttles across the lane in quick bursts, pausing at each end
      e.x = e.homeX;
      e.z = e.homeZ + Math.max(-1, Math.min(1, Math.sin(e.phase * 1.3) * 2.6)) * e.range;
      e.faceX = p.x >= e.x ? 1 : -1;
    },
  },
  golem_mini: {
    hp: 12,
    move(g, e, dt, slow) {
      const p = g.player;
      // Ruins: plods along, then stamps out a ring that has to be jumped
      e.shootCd -= dt * slow;
      if (e.state === 'windup') {
        e.timer -= dt;
        e.y = e.homeY + Math.sin((1 - Math.max(0, e.timer) / 0.55) * Math.PI) * 0.7;
        if (e.timer <= 0) {
          e.state = 'idle';
          e.y = e.homeY;
          g.audio.play('slam');
          g.screenShake = Math.max(g.screenShake, 0.18);
          g.spawnShockwave(e.x, e.homeY + 0.12, e.z, '#ffd452', 3.6, true, 'terra');
        }
      } else {
        e.walk += dt * 0.8 * slow;
        e.x = e.homeX + Math.sin(e.walk) * e.range;
        e.z = e.homeZ + Math.cos(e.walk * 0.7) * (e.range * 0.4);
        e.faceX = Math.cos(e.walk) >= 0 ? 1 : -1;
        if (e.shootCd <= 0 && Math.hypot(p.x - e.x, p.z - e.z) < 7 && Math.abs(p.y - e.homeY) < 3) {
          e.shootCd = g.isHeroic() ? 2.6 : 3.4;
          e.state = 'windup';
          e.timer = 0.55;
          g.spawnPopup(e.x, e.y + 1.5, e.z, '!', '#ffd452');
        }
      }
    },
  },
  drone: {
    hp: 5,
    move(g, e, dt, slow) {
      const p = g.player;
      // Nimbus: hovers out of reach, then dives at the spot Pipo was standing on
      const hoverY = e.homeY + 2.3;
      e.timer -= dt * slow;
      if (e.state === 'lock') {
        e.x = e.sx + (Math.random() - 0.5) * 0.1;
        if (e.timer <= 0) { e.state = 'dive'; e.timer = 0.32; }
      } else if (e.state === 'dive') {
        const k = 1 - Math.max(0, e.timer) / 0.32;
        e.x = e.sx + (e.tx - e.sx) * k;
        e.z = e.sz + (e.tz - e.sz) * k;
        e.y = hoverY + (e.homeY - hoverY) * k;
        if (e.timer <= 0) {
          e.state = 'grounded';
          e.timer = 0.9;
          g.spawnBurst(e.x, e.homeY + 0.2, e.z, '#ffd452', 6);
        }
      } else if (e.state === 'grounded') {
        e.y = e.homeY;
        if (e.timer <= 0) { e.state = 'rise'; e.timer = 0.8; e.sx = e.x; e.sz = e.z; }
      } else if (e.state === 'rise') {
        const k = 1 - Math.max(0, e.timer) / 0.8;
        e.x = e.sx + (e.homeX - e.sx) * k;
        e.z = e.sz + (e.homeZ - e.sz) * k;
        e.y = e.homeY + (hoverY - e.homeY) * k;
        if (e.timer <= 0) { e.state = 'idle'; e.shootCd = 1.4; e.walk = 0; }
      } else {
        e.walk += dt * 1.5 * slow;
        e.x = e.homeX + Math.sin(e.walk) * e.range * 0.6;
        e.z = e.homeZ;
        e.y = hoverY + Math.sin(e.walk * 2.3) * 0.2;
        e.shootCd -= dt * slow;
        const ddx = p.x - e.homeX;
        const ddz = p.z - e.homeZ;
        const dl = Math.hypot(ddx, ddz);
        if (e.shootCd <= 0 && dl < e.range + 2.5 && Math.abs(p.y - e.homeY) < 2.5) {
          const cl = dl > e.range + 1 ? (e.range + 1) / dl : 1;
          e.state = 'lock';
          e.timer = 0.5;
          e.sx = e.x;
          e.sz = e.z;
          e.tx = e.homeX + ddx * cl;
          e.tz = e.homeZ + ddz * cl;
          g.fx.warn(null, e.tx, e.homeY + 0.06, e.tz, 0.9, { color: '#ffd452', life: 0.82 });
        }
      }
      e.faceX = p.x >= e.x ? 1 : -1;
    },
  },
  moth: {
    hp: 5,
    move(g, e, dt, slow) {
      const p = g.player;
      // Moonbloom: flutters a figure of eight, shedding slow spores to weave between
      e.x = e.homeX + Math.sin(e.phase) * e.range;
      e.z = e.homeZ + Math.sin(e.phase * 2) * (e.range * 0.5);
      e.y = e.homeY + 1.0 + Math.sin(e.phase * 2.6) * 0.3;
      e.faceX = Math.cos(e.phase) >= 0 ? 1 : -1;
      e.shootCd -= dt * slow;
      if (e.shootCd <= 0 && Math.hypot(p.x - e.x, p.z - e.z) < 10) {
        e.shootCd = g.isHeroic() ? 2.4 : 3.2;
        for (let i = 0; i < 4; i++) {
          const a = e.phase + (i * Math.PI) / 2;
          g.spawnEnemyProjectile(e.x, e.homeY + 0.6, e.z, Math.sin(a) * 3.4, 0, Math.cos(a) * 3.4, '#5effc8', 0.28);
        }
        g.audio.play('shoot');
      }
    },
  },
};

export const enemiesMethods = {
  _hitEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.18;
    this.audio.play('hitEnemy');
    const hitEl = this.getElement();
    this.fx.burst(hitEl, e.x, e.y + 0.6, e.z + 0.05, { size: 48, life: 0.26 });
    this.spawnBurst(e.x, e.y + 0.6, e.z, '#ffd452', 8, hitEl);
    this.spawnPopup(e.x, e.y + 1.2, e.z, `-${dmg}`, '#ffe566');

    if (e.hp <= 0) {
      e.dead = true;
      e.mesh.visible = false;
      e.shadow.visible = false;
      this.gainXp(45);
      this.gainEnergy(14);
      if (this.progress.upgrades.fortune >= 4) {
        this.progress.dewdrops += 2;
      }
      this.spawnBurst(e.x, e.y + 0.6, e.z, '#ff85d4', 16);
      ENEMIES[e.kind].fell?.(this, e);

      // Volt Chain perk arcs to nearest living foe!
      if (this.hasPerk('volt_chain')) {
        let best = null;
        let bestD = 7.0;
        for (const o of this.enemies) {
          if (o.dead || o === e) continue;
          const d = Math.hypot(o.x - e.x, o.z - e.z);
          if (d < bestD) { bestD = d; best = o; }
        }
        if (best) this._hitEnemy(best, Math.ceil(dmg * 0.7));
      }
    }
  },

  /** Eases a hovering enemy toward Pipo while he is near its patch, on a leash from its home. */
  _drift(e, dt, sense, leash, speed) {
    const p = this.player;
    const near = Math.hypot(p.x - e.homeX, p.z - e.homeZ) < sense && Math.abs(p.y - e.homeY) < 3;
    let tx = near ? p.x - e.homeX : Math.sin(e.phase) * e.range * 0.5;
    let tz = near ? p.z - e.homeZ : Math.cos(e.phase * 0.7) * e.range * 0.4;
    const tl = Math.hypot(tx, tz);
    if (tl > leash) {
      tx *= leash / tl;
      tz *= leash / tl;
    }
    const gx = tx - e.ox;
    const gz = tz - e.oz;
    const gl = Math.hypot(gx, gz);
    if (gl > 0.001) {
      const step = Math.min(gl, (near ? speed : speed * 0.5) * dt);
      e.ox += (gx / gl) * step;
      e.oz += (gz / gl) * step;
    }
    e.x = e.homeX + e.ox;
    e.z = e.homeZ + e.oz;
    if (Math.abs(gx) > 0.05) e.faceX = gx > 0 ? 1 : -1;
  },

  _updateEnemies(dt) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.chill = Math.max(0, e.chill - dt);
      const slow = e.chill > 0 ? 0.55 : 1.0;

      const kind = ENEMIES[e.kind];
      e.phase += dt * (kind.rate || PHASE_RATE) * slow;
      kind.move(this, e, dt, slow);

      const riseSpeed = (e.y - e.mesh.position.y) / Math.max(dt, 0.001);
      e.mesh.position.set(e.x, e.y, e.z);
      e.shadow.position.set(e.x, e.homeY + 0.03, e.z);
      e.mesh.userData.update(this.time, e, -riseSpeed * PPU);

      this._touchEnemy(e);
    }
  },

  /** Pipo against one enemy: a stomp from above, a dash through it, or a hit taken. */
  _touchEnemy(e) {
    const p = this.player;
    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const hd = Math.hypot(dx, dz);
    if (hd < 1.05 && Math.abs(p.y - e.y) < 1.1) {
      if (p.vy < -1.0 && p.y > e.y + 0.35) {
        const bounceBoost = this.hasPerk('bouncy_stomp') ? 1.18 : 1.0;
        p.vy = this.getJumpVel() * 0.92 * bounceBoost;
        p.jumpsLeft = this.getEvo().abilities.maxJumps;
        if (ENEMIES[e.kind].armoured) {
          this.audio.play('switch');
          this.spawnPopup(e.x, e.y + 1.2, e.z, 'ARMORED!', '#a6bce0');
          this._hitEnemy(e, 1);
        } else {
          this._hitEnemy(e, this.rollDamage(1.15));
        }
        if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
        if (this.progress.upgrades.spring >= 2 || this.hasPerk('bouncy_stomp')) {
          this.spawnShockwave(e.x, e.y + 0.2, e.z, '#ffd452', 2.8, false);
        }
      } else if (p.dashTimer > 0) {
        this._hitEnemy(e, this.rollDamage(1.4));
      } else {
        const nx = hd > 0.01 ? dx / hd : 1;
        const nz = hd > 0.01 ? dz / hd : 0;
        this.damagePlayer(1, nx * 8, nz * 8);
      }
    }
  },

  _updateBoss(dt) {
    if (!this.boss) return;
    const p = this.player;

    // Trigger boss fight when Pipo enters arena!
    if (!this.boss.active && !this.boss.defeated) {
      const d = Math.hypot(p.x - this.boss.centerX, p.z - this.boss.centerZ);
      if (d < this.boss.arenaRadius + 1.2) {
        this.boss.active = true;
        this.audio.playMusic('boss');
        const dlg = getBossDialogue(this.boss.kind, 'start', this.progress.evoId, this.stageIndex);
        if (dlg) this.ui.startDialogue(dlg);
      }
    }

    this.boss.update(dt, this.time, this);

    if (this.boss.active) {
      const dx = p.x - this.boss.x;
      const dz = p.z - this.boss.z;
      const hd = Math.hypot(dx, dz);
      const hitR = this.boss.radius + CONST.PLAYER_RADIUS;
      if (hd < hitR && Math.abs(p.y - this.boss.y) < 1.65) {
        if (p.vy < -1.0 && p.y > this.boss.y + 0.6) {
          p.vy = this.getJumpVel() * 0.95;
          p.jumpsLeft = this.getEvo().abilities.maxJumps;
          this.boss.takeDamage(this.rollDamage(1.2, true), this);
          if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
        } else if (p.dashTimer > 0) {
          this.boss.takeDamage(this.rollDamage(1.35, true), this);
        } else if (this.boss.state !== 'stunned') {
          const nx = hd > 0.01 ? dx / hd : 1;
          const nz = hd > 0.01 ? dz / hd : 0;
          this.damagePlayer(1, nx * 9, nz * 9);
        }
      }
    }
  },

  onFinalBossPhase(phase) {
    const dlg = getFinalPhaseDialogue(phase, this.progress.evoId);
    if (dlg) this.ui.startDialogue(dlg);
  },

  onBossDefeated(boss) {
    this.portalLockedByBoss = false;
    if (!this.progress.bossShards[this.stageIndex]) {
      this.progress.bossShards[this.stageIndex] = 1;
      this.progress.shards += 3;
      this.progress.totalShards += 3;
      this.spawnPopup(boss.x, boss.y + 2.4, boss.z, '+3 SHARDS ★', '#e6a8ff');
    }
    this.gainXp(180);
    // The guardian's stage counts as cleared now: its essence, and the skill it teaches
    const skillsBefore = this.guardiansBeaten();
    const changed = this._clearStage(this.stageIndex);
    const skill = this.guardiansBeaten() > skillsBefore ? BASE_SKILLS.at(skillsBefore) : null;

    if (boss.isFinal) {
      const dlg = getFinalPhaseDialogue(4, this.progress.evoId);
      this.ui.startDialogue(dlg, () => {
        this.mode = 'victory';
        this.ui.showVictory();
      });
    } else {
      const dlg = getBossDialogue(boss.kind, 'victory', this.progress.evoId, this.stageIndex);
      this.ui.startDialogue(dlg, () => {
        // The arena becomes an altar for the rest of the visit
        this.altarUntil = Infinity;
        this._rebuildPlayerRig();
        if (changed) this._celebrateForm();
        this.showToast(skill ? `Learned ${skill}! The portal is open.` : 'The portal is open! +3 Royal Aether Shards!', 4200);
      });
    }
  },
};
