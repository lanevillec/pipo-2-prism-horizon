// Crates and every interactive stage piece: pickups, switches, plates, launchers, checkpoints, the portal.
// These are methods of Game3D (see ../game3d.js): `this` is the game.
import { CONST } from '../constants.js';
import { ELEMENTS } from '../evolutions.js';
import { LEVELS } from '../levels3d.js';

export const propsMethods = {
  resetCrates() {
    for (const c of this.crates) {
      if (c.locked) continue;
      c.x = c.homeX;
      c.y = c.homeY + 0.2;
      c.z = c.homeZ;
      c.vx = 0;
      c.vy = 0;
      c.vz = 0;
      c.mesh.position.set(c.x, c.y, c.z);
      this.spawnBurst(c.x, c.y + 0.6, c.z, '#ffd452', 8);
    }
    this.audio.play('switch');
  },

  _updateCrates(dt) {
    for (const c of this.crates) {
      if (c.locked) {
        c.mesh.position.set(c.x, c.y, c.z);
        continue;
      }
      c.vx *= Math.max(0, 1 - dt * 8);
      c.vz *= Math.max(0, 1 - dt * 8);
      c.vy -= 24 * dt;

      // A crate that gets near its plate is drawn the rest of the way, so lining it up by eye
      // in depth is never what the puzzle is about
      for (const pr of this.props) {
        if (pr.type !== 'plate' || Math.abs(c.y - pr.y) > 0.95) continue;
        const px = pr.x - c.x;
        const pz = pr.z - c.z;
        const pd = Math.hypot(px, pz);
        if (pd < 3.0 && pd > 0.01) {
          const pull = (pd < 1.7 ? 30 : 16) * dt;
          c.vx += (px / pd) * pull;
          c.vz += (pz / pd) * pull;
        }
      }

      // Crates are solid: they stop at walls and ledges instead of sliding through them
      const blocked = (x, z) => {
        for (const b of this.blocks) {
          if (!this._isBlockSolid(b, false)) continue;
          const top = b.curY + b.h / 2;
          const bot = b.curY - b.h / 2;
          if (top - c.y <= 0.2 || bot >= c.y + c.size) continue;
          if (Math.abs(x - b.curX) < b.w / 2 + c.half && Math.abs(z - b.curZ) < b.d / 2 + c.half) return true;
        }
        return false;
      };
      const nx = c.x + c.vx * dt;
      if (blocked(nx, c.z)) c.vx = 0;
      else c.x = nx;
      const nz = c.z + c.vz * dt;
      if (blocked(c.x, nz)) c.vz = 0;
      else c.z = nz;

      const prevY = c.y;
      c.y += c.vy * dt;
      for (const b of this.blocks) {
        if (!this._isBlockSolid(b, false)) continue;
        const top = b.curY + b.h / 2;
        if (Math.abs(c.x - b.curX) < b.w / 2 + c.half * 0.7 && Math.abs(c.z - b.curZ) < b.d / 2 + c.half * 0.7) {
          if (c.vy <= 0 && c.y <= top && prevY >= top - 0.3) {
            c.y = top;
            c.vy = 0;
          }
        }
      }

      // Pulsed but wedged (in a corner, against a wall): it hops back to where it started
      if (c.nudge) {
        c.nudge.t -= dt;
        if (c.nudge.t <= 0) {
          const moved = Math.hypot(c.x - c.nudge.x, c.z - c.nudge.z);
          c.nudge = null;
          if (moved < 0.35) {
            this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
            c.x = c.homeX;
            c.y = c.homeY + 0.4;
            c.z = c.homeZ;
            c.vx = 0;
            c.vy = 0;
            c.vz = 0;
            this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
            this.audio.play('switch');
            this.showToast('The stuck crate hopped back to its spot.');
          }
        }
      }

      // Pushed into the water or off the edge: it reappears where it started
      if (c.y < this.killY - 0.4) {
        if (this.seaY != null) this.spawnBurst(c.x, this.seaY + 0.2, c.z, '#d8fcff', 10);
        c.x = c.homeX;
        c.y = c.homeY + 0.6;
        c.z = c.homeZ;
        c.vx = 0;
        c.vy = 0;
        c.vz = 0;
        this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
        this.showToast('The crate drifted back to its spot.');
      }
      c.mesh.position.set(c.x, c.y, c.z);
    }
  },

  /** An Element Bridge wakes only for a form of one of its elements (a hybrid's second element counts). */
  _tryResonator(pr) {
    const evo = this.getEvo();
    const el = pr.elements.find((e) => e === evo.branch || e === evo.secondary);
    if (!el) {
      if (pr.cooldown > 0) return;
      pr.cooldown = 3.5;
      const names = pr.elements.map((e) => ELEMENTS[e].name);
      const list = `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
      this.audio.play('switch');
      this.showToast(
        evo.branch === 'base'
          ? `A sleeping Element Bridge. It wakes for ${list}: evolve, then come back!`
          : `This Element Bridge wakes only for ${list}.`,
        4200
      );
      return;
    }
    pr.active = true;
    pr.mesh.userData.setState('on');
    for (const b of this.blocks) {
      if (!b.route) continue;
      b.passable = false;
      b.mesh.visible = true;
      if (b.ghost) b.ghost.visible = false;
      // The bridge arrives plank by plank, in the element that woke it; the islet in one burst
      const top = b.curY + b.h / 2;
      if (b.kind !== 'platform') {
        this.fx.ring(el, b.curX, top + 0.05, b.curZ, 3.2, { delay: 0.4, life: 0.6 });
        this.fx.burst(el, b.curX, top + 0.8, b.curZ, { size: 96, delay: 0.4, life: 0.5 });
        continue;
      }
      const steps = 5;
      for (let i = 0; i < steps; i++) {
        const z = b.curZ + (i / (steps - 1) - 0.5) * (b.d - 1) * Math.sign(b.curZ - pr.z || 1);
        this.fx.pillar(el, b.curX, top, z, { delay: i * 0.09, life: 0.55 });
        this.fx.burst(el, b.curX, top + 0.4, z, { size: 48, delay: i * 0.09 + 0.05 });
      }
    }
    for (const q of this.props) {
      if (q.type !== 'cache') continue;
      q.ready = true;
      q.mesh.userData.setState('ready');
    }
    this.audio.play('relic');
    this.screenShake = Math.max(this.screenShake, 0.3);
    this.flashScreen(ELEMENTS[el].c, 0.3);
    this.spawnShockwave(pr.x, pr.y + 0.05, pr.z, ELEMENTS[el].c, 3.4, false, el);
    this.spawnPopup(pr.x, pr.y + 2.3, pr.z, 'BRIDGE AWAKE!', ELEMENTS[el].hi);
    this.showToast(`Your ${ELEMENTS[el].name} form woke the Element Bridge!`);
  },

  _activateProp(pr) {
    if (pr.active) return;
    pr.active = true;
    if (pr.channel) {
      this.channels[pr.channel] = true;
      this.latchedChannels[pr.channel] = true;
    }
    pr.mesh.userData.setState('on');
    this.audio.play('switch');
    this.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 12);
    if (pr.channel) this.spawnPopup(pr.x, pr.y + 1.6, pr.z, 'GATE OPEN!', '#5effb4');
  },

  _activatePylon(pr) {
    pr.cooldown = 12;
    pr.mesh.userData.setState('off');
    if (this.boss && this.boss.active && !this.boss.defeated) {
      this.boss.stun(3.8, this);
    }
  },

  /** Geysers and flame vents run on a fixed cycle (offset so neighbours differ); updrafts just blow. */
  _tickRealmProp(pr, dt) {
    const p = this.player;
    if (Math.abs(p.x - pr.x) > 16) return;
    const flat = Math.hypot(p.x - pr.x, p.z - pr.z);

    if (pr.type === 'updraft') {
      // Carries Pipo up the column and tosses him out of the top
      if (flat < 1.25 && p.y > pr.y - 0.3 && p.y < pr.y + 5.6) {
        p.vy = Math.min(8.5, p.vy + 75 * dt);
        p.launched = true;
        if (p.vy > 0) p.onGround = false;
        p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
      }
      return;
    }

    pr.clock = (pr.clock ?? (pr.offset || 0)) + dt;
    if (pr.type === 'vent') {
      if (pr.clock >= 3.2) {
        pr.clock = 0;
        this.spawnStrike(pr.x, pr.y, pr.z, 1.1, 0.75, 'flame', '#ff6a2a');
      }
      return;
    }

    // Geyser: rest, rumble, then a column of water that throws Pipo skyward
    const t = (this.time + (pr.offset || 0)) % CONST.GEYSER_PERIOD;
    pr.mesh.userData.setState(t > CONST.GEYSER_RUMBLE && t < CONST.GEYSER_ERUPT ? 'rumble' : 'off');
    const erupting = t >= CONST.GEYSER_ERUPT;
    if (erupting && !pr.erupting) {
      this.fx.pillar('water', pr.x, pr.y, pr.z, { life: 0.8 });
      this.spawnBurst(pr.x, pr.y + 0.4, pr.z, '#9aeaff', 8, 'water');
    }
    pr.erupting = erupting;
    if (erupting && flat < 1.0 && Math.abs(p.y - pr.y) < 1.4 && p.vy <= 2) {
      p.vy = 16.5;
      p.launched = true;
      p.onGround = false;
      p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
      p.squashX = 0.7;
      p.squashY = 1.4;
      this.audio.play('bounce');
    }
  },

  _updateProps(dt) {
    const p = this.player;
    const evo = this.getEvo();
    const magDist = 1.4 + (evo.abilities.dewMagnet ? 2.4 : 0) + ((this.progress.upgrades.fortune || 0) >= 2 ? 1.5 : 0);

    if (p.onGround) p.airChain = 0;

    // Reset live pressure-plate channels each tick (latchedChannels keeps switches/conduits open)
    this.channels.a = false;
    this.channels.b = false;

    for (const pr of this.props) {
      if (pr.collected) {
        if (pr.shadow) pr.shadow.visible = false;
        continue;
      }

      // State-driven sprite changes (the sprites animate themselves)
      if (pr.type === 'portal') {
        pr.mesh.userData.setState(this.portalLockedByBoss ? 'locked' : 'open');
      } else if (pr.type === 'geyser' || pr.type === 'updraft' || pr.type === 'vent') {
        this._tickRealmProp(pr, dt);
      } else if (pr.type === 'bubble') {
        // A popped bubble is gone for a moment, then swells back
        pr.mesh.visible = pr.cooldown <= 0;
      } else if (pr.type === 'bounce') {
        pr.squish = Math.max(0, pr.squish - dt * 3.8);
        pr.mesh.userData.setState(pr.squish > 0.45 ? 'squish' : 'off');
      } else if (pr.type === 'pylon' && pr.cooldown > 0) {
        pr.cooldown -= dt;
        if (pr.cooldown <= 0) pr.mesh.userData.setState('on');
      }

      const dx = p.x - pr.x;
      const dy = (p.y + 0.5) - pr.y;
      const dz = p.z - pr.z;
      const dist = Math.hypot(dx, dy, dz);
      // Pickups are forgiving in depth, the axis that is hardest to line up by eye
      const reach = Math.hypot(dx, dy, dz * 0.7);

      // Dewdrop magnet pull!
      if (pr.type === 'dew' && dist < magDist && dist > 0.1) {
        if (pr.shadow) pr.shadow.visible = false;
        pr.x += (dx / dist) * dt * 11;
        pr.baseY += (dy / dist) * dt * 11;
        pr.z += (dz / dist) * dt * 11;
        pr.mesh.position.set(pr.x, pr.baseY, pr.z);
      }

      if (pr.type === 'dew' && reach < 1.05) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.dewdrops++;
        this.dewStreak++;
        this.gainXp(20);
        this.gainEnergy(8 + ((this.progress.upgrades.aether || 0) >= 2 ? 8 : 0));
        if (this.hasPerk('bloom_mend') && this.dewStreak % 5 === 0) {
          p.hp = Math.min(this.getMaxHp(), p.hp + 1);
        }
        this.audio.play('dew');
        this.spawnBurst(pr.x, pr.y, pr.z, '#5ef2ff', 5);
      } else if (pr.type === 'shard' && reach < 1.25) {
        const hadEvo = this.hasAvailableEvolution();
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.shards++;
        this.progress.totalShards++;
        if (pr.shardKey) this.progress.foundShards[pr.shardKey] = 1;
        this.gainXp(60);
        this.gainEnergy(25);
        this.audio.play('shard');
        this.spawnBurst(pr.x, pr.y, pr.z, '#d678ff', 14);
        this.spawnPopup(pr.x, pr.y + 0.9, pr.z, '+1 SHARD ★', '#e6a8ff');
        if (!hadEvo && this.hasAvailableEvolution()) {
          this.showToast('★ NEW EVOLUTION UNLOCKED! Tap ★ EVOLVE READY! (or press [E])!', 4800);
        } else {
          this.showToast(`+1 Aether Shard! (${this.progress.shards} Shards)`);
        }
      } else if (pr.type === 'berry' && reach < 1.15) {
        pr.collected = true;
        pr.mesh.visible = false;
        p.hp = Math.min(this.getMaxHp(), p.hp + 2);
        this.gainEnergy(20);
        this.audio.play('berry');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ff5285', 10);
      } else if (pr.type === 'relic' && reach < 1.3) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.relicsGot++;
        this.gainXp(85);
        this.audio.play('relic');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ffe566', 18);
        this.showToast(`Horizon Relic ${this.relicsGot}/${this.relicsTotal} collected!`);
      } else if (pr.type === 'switch' && !pr.active && Math.hypot(dx, dz) < 1.35 && Math.abs(dy) < 1.3) {
        // Levers flip when Pipo bumps into them, as well as from a Pulse at range
        this._activateProp(pr);
      } else if (pr.type === 'checkpoint' && !pr.active && dist < 1.7) {
        pr.active = true;
        this.checkpointPos = { x: pr.x, y: pr.y, z: pr.z };
        pr.mesh.userData.setState('on');
        this.audio.play('switch');
        this.spawnBurst(pr.x, pr.y + 1.2, pr.z, '#5effb4', 12);
        this.showToast('Checkpoint Reached!');
      } else if (pr.type === 'bubble' && pr.cooldown <= 0 && Math.hypot(dx, dz * 0.75) < 1.25 && dy > -1.8 && dy < 1.4) {
        // Bounce bubble: pops under Pipo and throws him on, from whichever side he reaches it.
        // The catch is tall and deep on purpose, so a line of them can be flown at any speed.
        p.vy = 12.5;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        p.squashX = 0.75;
        p.squashY = 1.3;
        pr.cooldown = 1.4;
        this.audio.play('bounce');
        this.spawnBurst(pr.x, pr.y, pr.z, '#9aeaff', 10);
        this.gainEnergy(3);
        this._payAirChain(pr, pr.x, pr.y + 1.2, pr.z, '#9aeaff');
      } else if (pr.type === 'bounce' && Math.hypot(dx, dz) < 1.15 && Math.abs(p.y - pr.y) < 1.5 && p.vy <= 2) {
        const bMult = this.hasPerk('sticky_grip') ? 1.12 : 1;
        p.vy = CONST.BOUNCE_VEL * bMult;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        p.squashX = 0.7;
        p.squashY = 1.4;
        pr.squish = 1.0;
        this.audio.play('bounce');
        this.spawnBurst(pr.x, pr.y + 1.1, pr.z, '#ff78cb', 10);
      } else if (pr.type === 'boost_ring' && dist < 1.65 && pr.cooldown <= 0) {
        pr.cooldown = 0.6;
        p.vx = pr.vx ?? 12;
        p.vy = pr.vy ?? 9;
        p.vz = pr.vz ?? 0;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        this.audio.play('bounce');
        this.spawnShockwave(pr.x, pr.y, pr.z, '#ffd452', 2.8, false);
      } else if (pr.type === 'plate') {
        // TRUE 3D PUZZLE RULE: Stepping on a Plate with Pipo only holds it down temporarily —
        // you MUST push a heavy Rune Crate onto the Plate to lock it permanently open!
        const playerOn = Math.hypot(dx, dz) < 1.05 && Math.abs(p.y - pr.y) < 0.85;
        let crateOn = false;
        for (const c of this.crates) {
          if (Math.hypot(c.x - pr.x, c.z - pr.z) < 1.15 && Math.abs(c.y - pr.y) < 0.95) {
            crateOn = true;
            if (!c.locked) {
              c.locked = true;
              c.x = pr.x;
              c.z = pr.z;
              c.vx = 0;
              c.vz = 0;
              c.mesh.position.set(c.x, c.y, c.z);
              this.audio.play('switch');
              this.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 16);
              this.spawnPopup(pr.x, pr.y + 1.5, pr.z, 'PLATE LOCKED!', '#5effb4');
            }
            break;
          }
        }
        if (crateOn && pr.channel) {
          this.channels[pr.channel] = true;
          this.latchedChannels[pr.channel] = true;
          pr.mesh.userData.setState('locked');
        } else if (playerOn && pr.channel) {
          this.channels[pr.channel] = true;
          pr.mesh.userData.setState('held');
          if (pr.cooldown <= 0 && !this.latchedChannels[pr.channel]) {
            pr.cooldown = 3.5;
            this.showToast('Push a heavy Rune Crate onto this Plate to lock the Gate open!');
          }
        } else if (!this.latchedChannels[pr.channel]) {
          pr.mesh.userData.setState('off');
        }
      } else if (pr.type === 'resonator' && !pr.active && Math.hypot(dx, dz) < 1.4 && Math.abs(dy) < 1.3) {
        this._tryResonator(pr);
      } else if (pr.type === 'crown' && reach < 1.3) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.crowns[this.stageIndex] = 1;
        this.progress.skillPoints++;
        this.gainXp(120);
        p.hp = this.getMaxHp();
        this.audio.play('shard');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ffc93c', 24);
        this.fx.burst(this.getElement(), pr.x, pr.y, pr.z, { size: 64 });
        this.spawnPopup(pr.x, pr.y + 1.0, pr.z, '+1 SKILL POINT ★', '#fff29e');
        this.showToast(`Sky Crown! Air course cleared: +1 Skill Point (${Object.keys(this.progress.crowns).length} of 6 found)`, 4200);
        this.saveGame();
      } else if (pr.type === 'cache' && reach < 1.35) {
        if (pr.ready) {
          pr.collected = true;
          pr.mesh.visible = false;
          this.progress.caches[this.stageIndex] = 1;
          this.progress.skillPoints++;
          this.gainXp(100);
          this.gainEnergy(40);
          this.audio.play('shard');
          this.spawnBurst(pr.x, pr.y + 0.6, pr.z, '#e6a8ff', 22);
          this.fx.burst(this.getElement(), pr.x, pr.y + 0.8, pr.z, { size: 64 });
          this.spawnPopup(pr.x, pr.y + 1.6, pr.z, '+1 SKILL POINT ★', '#fff29e');
          this.showToast(`Prism Cache opened! +1 Skill Point (${Object.keys(this.progress.caches).length} of 17 found)`, 4200);
          this.saveGame();
        } else if (pr.cooldown <= 0) {
          pr.cooldown = 3.5;
          this.showToast('A sealed Prism Cache. Wake the Element Bridge at its resonator to open it.');
        }
      } else if (pr.type === 'altar' && dist < 1.8 && !pr.active) {
        // A rest stop before the portal or the guardian: hearts and energy refilled, once a visit
        pr.active = true;
        const hurt = p.hp < this.getMaxHp();
        p.hp = this.getMaxHp();
        p.energy = this.getMaxEnergy();
        if (hurt) {
          this.audio.play('berry');
          this.spawnBurst(pr.x, pr.y + 1.4, pr.z, '#ff8cb0', 14);
          this.spawnPopup(pr.x, pr.y + 2.4, pr.z, '♥ RESTORED', '#ff8cb0');
        }
        if (this.hasAvailableEvolution()) this.showToast('Evolution Altar Resonating! Press [E] or tap Evolve!');
        else if (hurt) this.showToast('The altar restores your hearts and energy.');
      } else if (pr.type === 'portal' && dist < 1.85) {
        if (this.portalLockedByBoss) {
          if (pr.cooldown <= 0) {
            pr.cooldown = 2.0;
            this.showToast('Defeat the Guardian to unlock the Horizon Portal!');
          }
        } else {
          this.audio.play('portal');
          this.saveGame();
          const next = Math.min(LEVELS.length - 1, this.stageIndex + 1);
          this.loadStage(next, true);
          return;
        }
      }

      if (pr.cooldown > 0 && pr.type !== 'pylon') pr.cooldown -= dt;
    }
  },
};
