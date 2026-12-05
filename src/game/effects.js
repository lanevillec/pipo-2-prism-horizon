// Shots, strikes, particles, shockwaves, popups and screen flashes: spawning them and moving them each frame.
// These are methods of Game3D (see ../game3d.js): `this` is the game.
import * as THREE from 'three';
import { CONST } from '../constants.js';
import { hintText } from '../hints.js';
import { buildElementShot, particleMotion, particleColors } from '../pixel/fx.js';
import { getBasicMat } from '../gpuPool.js';
import { createPixelShadow, buildProjectileSprite, particleGeometry } from '../pixel/sprites.js';

const PARTICLE_GEO = particleGeometry();

export const effectsMethods = {
  spawnPopup(x, y, z, text, color = '#ffe875') {
    if (!this.popupLayer) return;
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = hintText(text);
    el.style.color = color;
    this.popupLayer.appendChild(el);
    this.popups.push({ el, x, y, z, vy: 2.0, life: 0.85, maxLife: 0.85 });
  },

  /**
   * Loose particles. Give an element and they take its colours and move the way it does
   * (embers rise, snow drifts, rock drops); without one they are plain sparks of `color`.
   */
  spawnBurst(x, y, z, color = '#4de8ff', count = 12, el = null) {
    const cols = el ? particleColors(el, color) : null;
    const mo = el ? particleMotion(el) : null;
    const plain = el ? null : getBasicMat(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(PARTICLE_GEO, plain || getBasicMat(cols[i % cols.length]));
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      this.vfxGroup.add(mesh);
      if (mo) {
        const spd = mo[2] * (0.35 + Math.random());
        const life = mo[3] * (0.6 + Math.random() * 0.6);
        this.particles.push({
          mesh, g: mo[0], life, maxLife: life,
          vx: Math.cos(a) * spd,
          vy: mo[1] * (0.4 + Math.random() * 1.4),
          vz: Math.sin(a) * spd,
        });
      } else {
        const spd = 2.2 + Math.random() * 5.2;
        this.particles.push({
          mesh, g: 14,
          vx: Math.cos(a) * spd,
          vy: 2.5 + Math.random() * 5.5,
          vz: Math.sin(a) * spd,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
        });
      }
    }
  },

  /** A ring racing out across the ground. One that hurts the player travels at a steady, readable speed. */
  spawnShockwave(x, y, z, color, maxRadius, hurtsPlayer = false, el = null) {
    const life = hurtsPlayer ? 0.62 : 0.48;
    this.fx.ring(el, x, y, z, maxRadius, { color, life, linear: hurtsPlayer });
    this.shockwaves.push({ x, y, z, r: 0, maxR: maxRadius, hurtsPlayer, hitPlayer: false, life, maxLife: life });
  },

  /** Brief tint over the whole screen for the biggest moments. */
  flashScreen(color, amount = 0.3) {
    if (!this.flashEl) {
      this.flashEl = document.createElement('div');
      this.flashEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;z-index:2;';
      this.mountEl.appendChild(this.flashEl);
    }
    this.flashEl.style.background = color;
    this.flashAmt = Math.max(this.flashAmt, amount);
  },

  spawnPlayerProjectile(x, y, z, vx, vy, vz, color, dmg, opts = {}) {
    const el = opts.el || this.getElement();
    const mesh = buildElementShot(el, color, false);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    this.projectiles.push({
      mesh, x, y, z, vx, vy, vz, color, dmg, el, trail: 0,
      radius: opts.radius || 0.35,
      life: opts.life || 1.6,
      homing: !!opts.homing,
      gravity: opts.gravity || 0,
      chill: !!opts.chill || this.hasPerk('frostbite_chill'),
      chargesConduit: !!opts.chargesConduit,
      splits: !!opts.splits,
      // Wind cuts through: a piercing shot carries on after a hit. With a `hitSet` (shared by
      // every shot of one cast) each enemy is struck once; without one, as often as STORM_TICK
      pierce: !!opts.pierce,
      hitSet: opts.hitSet || null,
      slow: opts.slow || 0,
      // A storm cyclone circles Pipo instead of flying off: { a, spin, t }
      orbit: opts.orbit || null,
    });
  },

  spawnEnemyProjectile(x, y, z, vx, vy, vz, color, radius = 0.34, el = null) {
    const mesh = el ? buildElementShot(el, color, true) : buildProjectileSprite(color, true);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    // A shot's shadow shows which depth lane it is flying down
    const shadow = createPixelShadow(0.25);
    shadow.visible = false;
    this.vfxGroup.add(shadow);
    this.enemyProjectiles.push({ mesh, shadow, x, y, z, vx, vy, vz, color, radius, el, trail: 0, life: 2.8 });
  },

  /**
   * A telegraphed ground strike: a warning ring closes over `delay` seconds, then the element
   * erupts there and hurts Pipo if he is still standing in it.
   */
  spawnStrike(x, y, z, radius, delay, el, color) {
    this.fx.warn(el, x, y + 0.06, z, radius, { color, life: delay });
    this.strikes.push({ x, y, z, radius, t: delay, el, color });
  },

  _updateStrikes(dt) {
    const p = this.player;
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      s.t -= dt;
      if (s.t > 0) continue;
      this.strikes.splice(i, 1);
      this.fx.pillar(s.el || 'holy', s.x, s.y, s.z, { life: 0.5 });
      this.spawnBurst(s.x, s.y + 0.4, s.z, s.color, 6, s.el);
      if (Math.hypot(p.x - s.x, p.z - s.z) < s.radius + 0.2 && Math.abs(p.y - s.y) < 1.5) {
        this.damagePlayer(1, (p.x - s.x) * 2.5, (p.z - s.z) * 2.5);
      }
    }
  },

  /** May this piercing shot strike this target now? Once a cast, or once every STORM_TICK. */
  _pierceHit(pr, target) {
    if (pr.hitSet) {
      if (pr.hitSet.has(target)) return false;
      pr.hitSet.add(target);
      return true;
    }
    if ((target.stormAt || 0) > this.time) return false;
    target.stormAt = this.time + CONST.STORM_TICK;
    return true;
  },

  _updateProjectiles(dt) {
    const p = this.player;

    // Player projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.gravity) pr.vy -= pr.gravity * dt;

      if (pr.homing) {
        let tx = null;
        let ty = null;
        let tz = null;
        let bestD = 14;
        if (this.boss && this.boss.active && !this.boss.defeated) {
          const d = Math.hypot(this.boss.x - pr.x, this.boss.z - pr.z);
          if (d < bestD) { bestD = d; tx = this.boss.x; ty = this.boss.y + 0.9; tz = this.boss.z; }
        }
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - pr.x, e.z - pr.z);
          if (d < bestD) { bestD = d; tx = e.x; ty = e.y + 0.6; tz = e.z; }
        }
        if (tx !== null) {
          const spd = Math.hypot(pr.vx, pr.vz) || 12;
          const dx = tx - pr.x;
          const dy = ty - pr.y;
          const dz = tz - pr.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          pr.vx += ((dx / len) * spd - pr.vx) * Math.min(1, dt * 6);
          pr.vy += ((dy / len) * spd - pr.vy) * Math.min(1, dt * 6);
          pr.vz += ((dz / len) * spd - pr.vz) * Math.min(1, dt * 6);
        }
      }

      if (pr.orbit) {
        const o = pr.orbit;
        const pl = this.player;
        o.t += dt;
        o.a += o.spin * dt;
        // Out fast, then breathing between 1.7 and 3.5 so the ring sweeps the ground around him
        const rad = Math.min(1, o.t / 0.25) * (2.6 - Math.sin(o.t * 3.1) * 0.9);
        pr.x = pl.x + Math.sin(o.a) * rad;
        pr.y = pl.y + 0.7;
        pr.z = pl.z + Math.cos(o.a) * rad;
        for (const ep of this.enemyProjectiles) {
          if (Math.hypot(ep.x - pr.x, ep.z - pr.z) < 1.0 && Math.abs(ep.y - pr.y) < 1.6) ep.life = 0;
        }
      } else {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.z += pr.vz * dt;
      }
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      pr.trail -= dt;
      if (pr.trail <= 0) {
        pr.trail = 0.045;
        this.spawnBurst(pr.x, pr.y, pr.z, pr.color, 1, pr.el);
      }

      let hit = false;
      // Trigger switches / conduits / pylons!
      for (const wp of this.props) {
        if (pr.orbit) break;
        if (Math.hypot(wp.x - pr.x, wp.z - pr.z) < 1.2 && Math.abs(wp.y + 0.8 - pr.y) < 1.5) {
          if (wp.type === 'switch' || (wp.type === 'conduit' && pr.chargesConduit)) {
            this._activateProp(wp);
            hit = true;
          } else if (wp.type === 'pylon' && wp.cooldown <= 0) {
            this._activatePylon(wp);
            hit = true;
          }
        }
      }

      // Hit enemies
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - pr.x, e.z - pr.z) < pr.radius + 0.7 && Math.abs(e.y + 0.5 - pr.y) < (pr.orbit ? 2.4 : 1.2)) {
          if (pr.pierce && !this._pierceHit(pr, e)) continue;
          if (pr.chill) e.chill = 3.0;
          else if (pr.slow) e.chill = Math.max(e.chill, pr.slow);
          this._hitEnemy(e, pr.dmg);
          if (pr.pierce) continue;
          hit = true;
          break;
        }
      }

      // Hit boss
      if (!hit && this.boss && this.boss.active && !this.boss.defeated) {
        if (Math.hypot(this.boss.x - pr.x, this.boss.z - pr.z) < pr.radius + this.boss.radius && Math.abs(this.boss.y + 0.9 - pr.y) < (pr.orbit ? 2.6 : 1.8)) {
          if (!pr.pierce) {
            this.boss.takeDamage(pr.dmg, this);
            hit = true;
          } else if (this._pierceHit(pr, this.boss)) {
            this.boss.takeDamage(pr.dmg, this);
          }
        }
      }

      if (hit || pr.life <= 0) {
        this.fx.burst(pr.el, pr.x, pr.y, pr.z, { size: hit ? 64 : 48, life: hit ? 0.32 : 0.22 });
        if (hit && pr.splits) {
          for (const s of [-0.5, 0.5]) {
            const a = Math.atan2(pr.vx, pr.vz) + s;
            this.spawnPlayerProjectile(pr.x, pr.y, pr.z, Math.sin(a) * 11, 0, Math.cos(a) * 11, pr.color, Math.ceil(pr.dmg * 0.6), { life: 0.6 });
          }
        }
        this.vfxGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Enemy projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.z += ep.vz * dt;
      ep.mesh.position.set(ep.x, ep.y, ep.z);
      if (ep.shadow) this._updateDropShadow(ep.shadow, ep.x, ep.y, ep.z);
      if (ep.el) {
        ep.trail -= dt;
        if (ep.trail <= 0) {
          ep.trail = 0.07;
          this.spawnBurst(ep.x, ep.y, ep.z, ep.color, 1, ep.el);
        }
      }

      const d = Math.hypot(ep.x - p.x, ep.z - p.z);
      if (d < ep.radius + CONST.PLAYER_RADIUS && Math.abs(ep.y - (p.y + 0.55)) < 1.0) {
        if (p.aegisTimer > 0) {
          ep.life = 0;
          this.spawnPlayerProjectile(ep.x, ep.y, ep.z, -ep.vx * 1.3, 0, -ep.vz * 1.3, '#ffd452', this.rollDamage(1.3, true), { homing: true });
        } else {
          this.damagePlayer(1, ep.vx * 0.4, ep.vz * 0.4);
          ep.life = 0;
        }
      }

      if (ep.life <= 0) {
        this.vfxGroup.remove(ep.mesh);
        if (ep.shadow) this.vfxGroup.remove(ep.shadow);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  },

  _updateVfx(dt) {
    const p = this.player;
    this.fx.update(dt, this.time);
    if (this.flashEl) {
      this.flashAmt = Math.max(0, this.flashAmt - dt * 1.8);
      this.flashEl.style.opacity = this.flashAmt.toFixed(2);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= pt.g * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      // Chunky 2px sparks that shrink to 1px before vanishing
      pt.mesh.scale.setScalar(pt.life / pt.maxLife > 0.4 ? 1 : 0.5);
      if (pt.life <= 0) {
        this.vfxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = prog * sw.maxR;

      // Jumpable boss shockwave ring!
      if (sw.hurtsPlayer && !sw.hitPlayer) {
        const d = Math.hypot(p.x - sw.x, p.z - sw.z);
        if (Math.abs(d - sw.r) < 0.7 && Math.abs(p.y - sw.y) < 0.85) {
          sw.hitPlayer = true;
          this.damagePlayer(1);
        }
      }

      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    // Update screen-projected floating 3D popups
    const vw = this.mountEl.clientWidth || window.innerWidth;
    const vh = this.mountEl.clientHeight || window.innerHeight;
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      if (pop.life <= 0) {
        pop.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      this._projVec.set(pop.x, pop.y, pop.z).project(this.camera);
      if (this._projVec.z < 1) {
        const sx = (this._projVec.x * 0.5 + 0.5) * vw;
        const sy = (-this._projVec.y * 0.5 + 0.5) * vh;
        pop.el.style.left = `${sx.toFixed(1)}px`;
        pop.el.style.top = `${sy.toFixed(1)}px`;
        pop.el.style.opacity = `${Math.min(1, (pop.life / pop.maxLife) * 1.4).toFixed(2)}`;
      }
    }
  },
};
