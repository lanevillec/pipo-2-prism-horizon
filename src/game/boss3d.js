import * as THREE from 'three';
import { EVOLUTIONS, ELEMENTS, getVexForm } from '../evolutions.js';
import { buildBlobSprite, buildGuardianSprite, createPixelShadow, applySnap } from '../pixel/sprites.js';

// --- Vex's signature attacks, one per element ---------------------------------------------------
// Built from three pieces: telegraphed ground strikes, shots, and shockwave rings to jump.
const TAU = Math.PI * 2;
const later = (boss, t, fn) => boss.pending.push({ t, fn });

function strike(boss, game, x, z, delay, radius = 1.2) {
  // Keep every strike on the arena floor
  const ox = x - boss.centerX;
  const oz = z - boss.centerZ;
  const d = Math.hypot(ox, oz);
  const max = boss.arenaRadius - 0.6;
  if (d > max) {
    x = boss.centerX + (ox / d) * max;
    z = boss.centerZ + (oz / d) * max;
  }
  game.spawnStrike(x, boss.floorY, z, radius, delay, boss.element, boss.accent);
}

function shot(boss, game, angle, speed, radius = 0.36) {
  game.spawnEnemyProjectile(
    boss.x, boss.y + 0.9, boss.z,
    Math.sin(angle) * speed, 0, Math.cos(angle) * speed,
    boss.accent, radius, boss.element
  );
}

const SIGNATURES = {
  // Eruption Line: fire columns march from Vex to Pipo, then embers fan out
  flame(b, g, yaw, m) {
    const p = g.player;
    const dx = p.x - b.x;
    const dz = p.z - b.z;
    const d = Math.hypot(dx, dz) || 1;
    for (let i = 1; i <= 4 + b.phase; i++) strike(b, g, b.x + (dx / d) * i * 1.9, b.z + (dz / d) * i * 1.9, 0.45 + i * 0.16);
    later(b, 0.5, () => { for (const o of [-0.35, 0, 0.35]) shot(b, g, yaw + o, 9.5 * m); });
  },
  // Tidal Rings: two waves to jump, with a geyser wherever Pipo comes down
  water(b, g) {
    g.spawnShockwave(b.x, b.floorY + 0.16, b.z, b.accent, 7.5, true, b.element);
    later(b, 0.7, () => g.spawnShockwave(b.x, b.floorY + 0.16, b.z, b.accent, 7.5, true, b.element));
    for (let i = 0; i < 1 + b.phase; i++) later(b, 0.35 + i * 0.5, () => strike(b, g, g.player.x, g.player.z, 0.7, 1.3));
  },
  // Icicle Rain: spires scatter around Pipo, the first one right on him
  frost(b, g) {
    const p = g.player;
    for (let i = 0; i < 5 + b.phase * 2; i++) {
      const a = Math.random() * TAU;
      const r = i === 0 ? 0 : 1.2 + Math.random() * 3.2;
      strike(b, g, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.55 + i * 0.13, 1.15);
    }
  },
  // Thorn Garden: a ring of briars closes round Pipo, then the middle blooms
  bloom(b, g) {
    const cx = g.player.x;
    const cz = g.player.z;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      strike(b, g, cx + Math.cos(a) * 2.7, cz + Math.sin(a) * 2.7, 0.6 + i * 0.03, 1.0);
    }
    later(b, 0.75, () => strike(b, g, cx, cz, 0.75, 1.5));
  },
  // Seismic Cross: the ground splits along lines from Vex, behind a shockwave
  terra(b, g, yaw) {
    g.spawnShockwave(b.x, b.floorY + 0.16, b.z, b.accent, 5.5, true, b.element);
    const arms = b.phase >= 2 ? 8 : 4;
    for (let k = 0; k < arms; k++) {
      const a = yaw + (k / arms) * TAU;
      for (let i = 1; i <= 4; i++) strike(b, g, b.x + Math.sin(a) * i * 1.8, b.z + Math.cos(a) * i * 1.8, 0.5 + i * 0.14, 1.05);
    }
  },
  // Cyclone: two spiral arms of gusts unwind from Vex
  wind(b, g, yaw, m) {
    for (let i = 0; i < 8 + b.phase * 2; i++) {
      later(b, i * 0.07, () => {
        shot(b, g, yaw + i * 0.5, 8.2 * m, 0.34);
        shot(b, g, yaw + i * 0.5 + Math.PI, 8.2 * m, 0.34);
      });
    }
  },
  // Thunderclap Cage: bolt after bolt lands wherever Pipo is standing
  volt(b, g) {
    for (let i = 0; i < 3 + b.phase; i++) later(b, i * 0.42, () => strike(b, g, g.player.x, g.player.z, 0.5, 1.1));
  },
  // Starfall: stars fall where Pipo is heading while slow orbs drift in
  astral(b, g, yaw, m) {
    for (let i = 0; i < 4 + b.phase; i++) {
      later(b, i * 0.3, () => {
        const p = g.player;
        strike(b, g, p.x + p.vx * 0.45, p.z + p.vz * 0.45, 0.6, 1.2);
      });
    }
    for (const o of [-0.9, -0.3, 0.3, 0.9]) shot(b, g, yaw + o, 5.2 * m, 0.46);
  },
  // Judgement: rows of light sweep across the arena, each with one safe gap
  holy(b, g) {
    const dir = g.player.x >= b.x ? 1 : -1;
    for (let row = 0; row < 2 + b.phase; row++) {
      const gap = Math.floor(Math.random() * 5);
      for (let j = 0; j < 5; j++) {
        if (j === gap) continue;
        strike(b, g, b.x + dir * (2.2 + row * 2.3), b.centerZ + (j - 2) * 1.9, 0.6 + row * 0.3, 1.0);
      }
    }
  },
  // Eclipse Step: Vex vanishes, reappears behind Pipo and bursts
  shadow(b, g, yaw, m) {
    const p = g.player;
    g.spawnBurst(b.x, b.y + 0.8, b.z, b.accent, 14, b.element);
    strike(b, g, b.x, b.z, 0.5, 1.2);
    let nx = p.x + (p.facing >= 0 ? -2.6 : 2.6);
    let nz = p.z;
    const d = Math.hypot(nx - b.centerX, nz - b.centerZ);
    const max = b.arenaRadius - 1.2;
    if (d > max) {
      nx = b.centerX + ((nx - b.centerX) / d) * max;
      nz = b.centerZ + ((nz - b.centerZ) / d) * max;
    }
    b.x = nx;
    b.z = nz;
    b.vx = 0;
    b.vz = 0;
    g.fx.burst(b.element, b.x, b.y + 0.9, b.z, { size: 64 });
    later(b, 0.5, () => {
      const n = 8 + b.phase * 2;
      for (let i = 0; i < n; i++) shot(b, g, (i / n) * TAU, 7.5 * m);
    });
  },
};

export class Boss3D {
  constructor(cfg, evoId, stageIndex, isHeroic = false) {
    this.kind = cfg.kind; // queen_buzzy, king_clack, empress_lumina, vex_mid1, vex_mid2, vex_final
    this.isVex = cfg.kind.startsWith('vex');
    this.isFinal = cfg.kind === 'vex_final';
    this.stageIndex = stageIndex;
    this.isHeroic = isHeroic;

    this.x = cfg.x;
    this.y = cfg.y;
    this.z = cfg.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facingYaw = -Math.PI / 2;

    this.centerX = cfg.center[0];
    this.floorY = cfg.center[1];
    this.centerZ = cfg.center[2];
    this.arenaRadius = cfg.radius || 7.5;
    this.radius = this.isFinal ? 1.05 : this.isVex ? 0.85 : 1.15;

    this.form = this.isVex ? getVexForm(evoId, stageIndex) : null;
    // Vex fights in the element opposite Pipo's; guardians have none
    this.element = this.form && ELEMENTS[this.form.visual] ? this.form.visual : null;
    this.pending = [];
    const pipo = EVOLUTIONS[evoId] || EVOLUTIONS.droplet;
    const tier = Math.max(pipo.tier || 0, this.form ? this.form.tier : 0);

    let baseHp = 36;
    if (this.kind === 'queen_buzzy') baseHp = 30;
    else if (this.kind === 'king_clack') baseHp = 52;
    else if (this.kind === 'empress_lumina') baseHp = 74;
    else if (this.kind === 'vex_mid1') baseHp = 40 + tier * 6;
    else if (this.kind === 'vex_mid2') baseHp = 64 + tier * 8;
    else if (this.kind === 'vex_final') baseHp = 108 + tier * 12;

    this.maxHp = Math.round(baseHp * (isHeroic ? 1.35 : 1));
    this.hp = this.maxHp;
    this.phase = this.kind === 'vex_mid2' ? 2 : 1;
    this.phase2Triggered = this.phase >= 2;
    this.phase3Triggered = false;
    this.defeated = false;
    this.active = false;

    this.state = 'idle'; // idle, hop, dash, slam_rise, slam_drop, barrage, telegraph, signature, stunned
    this.stateTimer = 0.8;
    this.telegraphTimer = 0;
    this.flash = 0;
    this.invuln = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.onGround = false;
    this.stunTimer = 0;
    this.sigCounter = 0;

    // Build the sprite
    if (this.isVex) {
      this.rig = buildBlobSprite(this.form, true, this.isFinal ? 1.55 : 1.28);
      this.name = this.form.name.toUpperCase();
      this.accent = this.form.accent || '#ff4268';
    } else {
      this.rig = buildGuardianSprite(this.kind);
      this.name =
        this.kind === 'queen_buzzy' ? 'QUEEN BUZZY II' :
        this.kind === 'king_clack' ? 'KING CLACK' : 'EMPRESS LUMINA';
      this.accent =
        this.kind === 'queen_buzzy' ? '#ffd452' :
        this.kind === 'king_clack' ? '#78f5ff' : '#ff78cb';
    }

    this.shadow = createPixelShadow(this.radius * 1.15);
    this.rig.root.position.set(this.x, this.y, this.z);
    this.shadow.position.set(this.x, this.floorY + 0.03, this.z);
    this.faceX = -1;
    this.fade = 0;
    this._draw(0);

    // Glowing 3D telegraph ring on arena floor!
    const teleGeo = new THREE.RingGeometry(0.8, 1.35, 28);
    const teleMat = new THREE.MeshBasicMaterial({
      color: this.accent,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.telegraphRing = new THREE.Mesh(teleGeo, teleMat);
    this.telegraphRing.rotation.x = -Math.PI / 2;
    this.telegraphRing.position.set(this.x, this.floorY + 0.08, this.z);
  }

  addToScene(scene) {
    scene.add(this.rig.root);
    scene.add(this.shadow);
    scene.add(this.telegraphRing);
  }

  removeFromScene(scene) {
    scene.remove(this.rig.root);
    scene.remove(this.shadow);
    scene.remove(this.telegraphRing);
    this.rig.dispose();
    this.telegraphRing.geometry.dispose();
    this.telegraphRing.material.dispose();
  }

  _draw(t) {
    this.rig.update(t, {
      facing: this.faceX,
      squashX: this.squashX,
      squashY: this.squashY,
      phase: this.phase,
      flash: this.flash,
      telegraph: this.state === 'telegraph' ? this.telegraphTimer : 0,
      onGround: this.onGround,
    });
  }

  /** Keeps the sprite animating while the game is paused or in dialogue. */
  idle(t) {
    if (!this.defeated) this._draw(t);
  }

  /** Lands the sprite and its shadow on whole screen pixels. */
  snap() {
    applySnap(this.rig.root);
    applySnap(this.shadow);
  }

  getPhaseLabel() {
    if (this.state === 'stunned') return 'STUNNED!';
    if (this.isFinal) return `PHASE ${this.phase === 1 ? 'I' : this.phase === 2 ? 'II' : 'III'}`;
    if (this.isVex) return `${this.form.oppositeElement.toUpperCase()} COUNTER`;
    return 'AREA GUARDIAN';
  }

  stun(duration, game) {
    if (this.defeated) return;
    this.state = 'stunned';
    this.stunTimer = duration;
    this.stateTimer = duration;
    this.telegraphTimer = 0;
    this.vx = 0;
    this.vz = 0;
    this.flash = 0.35;
    game.audio.play('pylon');
    game.spawnBurst(this.x, this.y + 1.0, this.z, '#5ef2ff', 16);
    game.showToast(`${this.name} stunned! Unleash everything!`);
  }

  takeDamage(dmg, game) {
    if (this.invuln > 0 || this.defeated || !this.active) return false;
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 0.2;
    this.invuln = 0.22;
    this.squashX = 1.32;
    this.squashY = 0.72;
    game.audio.play('hitEnemy');
    game.spawnBurst(this.x, this.y + 0.9, this.z, this.accent, 10, this.element);
    game.spawnPopup?.(this.x, this.y + 1.8, this.z, `-${dmg}`, '#ffe566');
    game.screenShake = Math.max(game.screenShake, 0.24);

    if (this.isFinal) {
      const ratio = this.hp / this.maxHp;
      if (ratio <= 0.66 && !this.phase2Triggered && this.hp > 0) {
        this.phase2Triggered = true;
        this.phase = 2;
        this.state = 'idle';
        this.stateTimer = 0.7;
        this.invuln = 0.9;
        game.audio.play('bossRoar');
        game.screenShake = 0.45;
        game.spawnShockwave(this.x, this.floorY + 0.15, this.z, this.accent, 6.5, false, this.element);
        game.fx.burst(this.element, this.x, this.y + 0.9, this.z, { color: this.accent, size: 96, life: 0.5 });
        game.onFinalBossPhase(2);
      } else if (ratio <= 0.33 && !this.phase3Triggered && this.hp > 0) {
        this.phase3Triggered = true;
        this.phase = 3;
        this.state = 'idle';
        this.stateTimer = 0.65;
        this.invuln = 1.0;
        game.audio.play('bossRoar');
        game.screenShake = 0.55;
        game.spawnShockwave(this.x, this.floorY + 0.15, this.z, '#ffd452', 8.0, false, this.element);
        game.fx.burst(this.element, this.x, this.y + 0.9, this.z, { color: this.accent, size: 96, life: 0.5 });
        game.fx.pillar(this.element || 'holy', this.x, this.floorY, this.z - 0.05, { life: 0.9 });
        game.onFinalBossPhase(3);
      }
    }

    if (this.hp <= 0) {
      this.defeated = true;
      this.active = false;
      game.audio.play('bossDefeat');
      game.spawnBurst(this.x, this.y + 1.0, this.z, '#ffd452', 32);
      game.screenShake = 0.55;
      game.onBossDefeated(this);
    }
    return true;
  }

  update(dt, t, game) {
    if (this.defeated) {
      // Blink out while drifting upward
      this.fade += dt;
      this.rig.root.position.y += dt * 3;
      this.rig.root.visible = this.fade < 1.1 && Math.floor(this.fade * 16) % 2 === 0;
      this.shadow.visible = false;
      this.telegraphRing.visible = false;
      return;
    }

    // Timed parts of a signature attack
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const job = this.pending[i];
      job.t -= dt;
      if (job.t > 0) continue;
      this.pending.splice(i, 1);
      job.fn();
    }

    this.flash = Math.max(0, this.flash - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 10);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 10);

    const p = game.player;
    const dx = p.x - this.x;
    const dz = p.z - this.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const targetYaw = Math.atan2(dx, dz);

    // Smoothly turn toward Pipo
    let dYaw = targetYaw - this.facingYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    this.facingYaw += dYaw * Math.min(1, dt * 6);
    if (Math.abs(dx) > 0.3) this.faceX = dx > 0 ? 1 : -1;
    if (this.state === 'telegraph') this.telegraphTimer = Math.max(0, this.telegraphTimer - dt);

    if (!this.active) {
      // Idle hover until Pipo steps onto arena
      this.rig.root.position.set(this.x, this.y + Math.sin(t * 2.5) * 0.22, this.z);
      this._draw(t);
      return;
    }

    const speedMult = (this.isHeroic ? 1.18 : 1) * (1 + (this.phase - 1) * 0.16);
    const isFlier = this.kind === 'queen_buzzy' || this.kind === 'empress_lumina';
    this.stateTimer -= dt;

    if (this.state === 'stunned') {
      this.stunTimer -= dt;
      this.vx *= Math.max(0, 1 - dt * 8);
      this.vz *= Math.max(0, 1 - dt * 8);
      this.vy -= 26 * dt;
      this.telegraphRing.material.opacity = 0;
      if (this.stunTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.5;
      }
    } else if (this.state === 'idle') {
      this.vx *= Math.max(0, 1 - dt * 6);
      this.vz *= Math.max(0, 1 - dt * 6);
      if (isFlier) {
        const hoverY = this.floorY + 1.55 + Math.sin(t * 3.5) * 0.35;
        this.y += (hoverY - this.y) * Math.min(1, dt * 4);
      } else {
        this.vy -= 28 * dt;
      }
      this.telegraphRing.material.opacity = 0;

      if (this.stateTimer <= 0) {
        this.sigCounter++;
        if (this.sigCounter % 3 === 0) {
          this.state = 'telegraph';
          this.telegraphTimer = 0.85;
          this.stateTimer = 0.85;
          game.audio.play('bossTelegraph');
        } else {
          const r = Math.random();
          if (r < 0.36) {
            // Lunging 3D dash toward Pipo!
            this.state = 'dash';
            this.stateTimer = 0.65;
            const spd = (isFlier ? 10.5 : 11.5) * speedMult;
            this.vx = (dx / dist) * spd;
            this.vz = (dz / dist) * spd;
            this.squashX = 0.78;
            this.squashY = 1.25;
            game.audio.play('dash');
          } else if (r < 0.7) {
            // Sky-Slam Shockwave!
            this.state = 'slam_rise';
            this.stateTimer = 0.55;
            this.vy = 13.5;
            this.vx = (dx / dist) * 4.5;
            this.vz = (dz / dist) * 4.5;
          } else {
            // Radial 3D Orb Barrage!
            this.state = 'barrage';
            this.stateTimer = 0.7;
            const count = this.isFinal ? 6 + this.phase * 2 : 5 + this.phase;
            for (let i = 0; i < count; i++) {
              const a = targetYaw + (i / count) * Math.PI * 2;
              game.spawnEnemyProjectile(
                this.x, this.y + 0.9, this.z,
                Math.sin(a) * 8.5 * speedMult, 0, Math.cos(a) * 8.5 * speedMult,
                this.accent, 0.34, this.element
              );
            }
            game.audio.play('shoot');
          }
        }
      }
    } else if (this.state === 'dash') {
      if (!isFlier) this.vy -= 28 * dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.65 / speedMult;
      }
    } else if (this.state === 'slam_rise') {
      this.vy -= 22 * dt;
      if (this.stateTimer <= 0) {
        this.state = 'slam_drop';
        this.stateTimer = 1.0;
        this.vx = 0;
        this.vz = 0;
        this.vy = -21;
      }
    } else if (this.state === 'slam_drop') {
      this.vy -= 30 * dt;
      if (this.y <= this.floorY + 0.05) {
        this.y = this.floorY;
        this.vy = 0;
        this.squashX = 1.45;
        this.squashY = 0.58;
        game.audio.play('slam');
        game.screenShake = Math.max(game.screenShake, 0.35);
        // Expanding glowing 3D shockwave ring!
        game.spawnShockwave(this.x, this.floorY + 0.16, this.z, this.accent, this.isFinal ? 8.5 : 6.2, true, this.element);
        game.spawnBurst(this.x, this.floorY + 0.3, this.z, this.accent, 16, this.element);
        this.state = 'idle';
        this.stateTimer = 0.85 / speedMult;
      }
    } else if (this.state === 'barrage') {
      this.vx *= 0.9;
      this.vz *= 0.9;
      if (!isFlier) this.vy -= 28 * dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.7 / speedMult;
      }
    } else if (this.state === 'telegraph') {
      this.vx *= 0.85;
      this.vz *= 0.85;
      if (!isFlier) this.vy -= 28 * dt;
      this.telegraphRing.position.set(this.x, this.floorY + 0.08, this.z);
      const pulse = 1.2 + Math.sin(t * 24) * 0.28;
      this.telegraphRing.scale.setScalar(pulse);
      this.telegraphRing.material.opacity = 0.78;

      if (this.stateTimer <= 0) {
        this.telegraphRing.material.opacity = 0;
        this._fireSignature(game, targetYaw, speedMult);
        this.state = 'idle';
        this.stateTimer = 1.05 / speedMult;
      }
    }

    // Integrate 3D position & clamp inside floating Boss Arena
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;

    if (this.y < this.floorY) {
      this.y = this.floorY;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    const ox = this.x - this.centerX;
    const oz = this.z - this.centerZ;
    const od = Math.hypot(ox, oz);
    if (od > this.arenaRadius - 1.0) {
      const clamp = (this.arenaRadius - 1.0) / od;
      this.x = this.centerX + ox * clamp;
      this.z = this.centerZ + oz * clamp;
      this.vx *= -0.5;
      this.vz *= -0.5;
    }

    // Update 3D Rig & Shadow
    this.rig.root.position.set(this.x, this.y, this.z);
    this._draw(t);

    this.shadow.position.set(this.x, this.floorY + 0.03, this.z);
    const lift = this.y - this.floorY;
    this.shadow.scale.setScalar(lift > 3.2 ? 0.5 : lift > 1.2 ? 0.75 : 1);
  }

  _fireSignature(game, targetYaw, speedMult) {
    game.audio.play('bossRoar');
    game.screenShake = Math.max(game.screenShake, 0.3);

    // Vex fights in their element: each has its own pattern to learn
    const signature = this.element && SIGNATURES[this.element];
    if (signature) {
      if (this.form.signatureName) game.spawnPopup(this.x, this.y + 2.6, this.z, this.form.signatureName.toUpperCase() + '!', this.accent);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        game.fx.pillar(this.element, this.x + Math.cos(a) * 1.6, this.floorY, this.z + Math.sin(a) * 1.6, { life: 0.5, delay: i * 0.03 });
      }
      signature(this, game, targetYaw, speedMult);
      return;
    }

    const count = this.isFinal ? 8 + this.phase * 2 : 7;
    // Spiral / aimed elemental signature burst + shockwave!
    for (let i = 0; i < count; i++) {
      const spread = ((i / (count - 1)) - 0.5) * Math.PI * 1.4;
      const a = targetYaw + spread;
      const spd = (9.5 + (i % 2) * 2.2) * speedMult;
      game.spawnEnemyProjectile(
        this.x, this.y + 1.0, this.z,
        Math.sin(a) * spd, 0, Math.cos(a) * spd,
        this.accent, 0.42, this.element
      );
    }
    game.spawnShockwave(this.x, this.floorY + 0.16, this.z, this.accent, 7.5, true, this.element);
    // Vex's signature: their element erupts around them
    if (this.element) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        game.fx.pillar(this.element, this.x + Math.cos(a) * 2.2, this.floorY, this.z + Math.sin(a) * 2.2, { life: 0.8, delay: i * 0.04 });
      }
    }
  }
}
