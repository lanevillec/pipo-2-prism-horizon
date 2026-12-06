// Crates and every interactive stage piece: pickups, switches, plates, launchers, checkpoints, the portal.
import { CONST } from '../constants.js';
import { ELEMENTS } from '../evolutions.js';
import { LEVELS } from '../levels/index.js';

// ---------------------------------------------------------------------------------------------
// Stage pieces, by the entity `type` used in the level data. Each entry may have:
//   update(g, pr, c)  every frame while the piece is in the stage. `c` is the frame's context:
//                     { p: player, evo, dt, magDist, dx, dy, dz: from the piece to Pipo's middle,
//                     dist: that distance, reach: the same but forgiving in depth }.
//                     Return STOP if it replaced the stage.
//   pulse(g, pr)      a Pulse reached it
//   shot(g, pr, shot) one of Pipo's shots reached it; return true if the shot is spent
//   rested(g, pr)     its cooldown just ran out
// A new piece needs an entry here, a sprite in pixel/sprites.js (PROP_SPECS), and, if Pipo can
// ride or bounce on it, a look from the route checker. See docs/how-to.md.
// ---------------------------------------------------------------------------------------------

const STOP = Symbol('stage replaced');

/** Takes a pickup out of the stage. */
function collect(pr) {
  pr.collected = true;
  pr.mesh.visible = false;
}

/** Marks Pipo as thrown by a stage piece: his jumps come back, and the throw is not cut short. */
function launch(p, evo) {
  p.launched = true;
  p.onGround = false;
  p.jumpsLeft = evo.abilities.maxJumps || 1;
}

export const PROPS = {
  dew: {
    update(g, pr, { p, dt, magDist, dx, dy, dz, dist, reach }) {
      // Dewdrop magnet pull!
      if (dist < magDist && dist > 0.1) {
        if (pr.shadow) pr.shadow.visible = false;
        pr.x += (dx / dist) * dt * 11;
        pr.baseY += (dy / dist) * dt * 11;
        pr.z += (dz / dist) * dt * 11;
        pr.mesh.position.set(pr.x, pr.baseY, pr.z);
      }
      if (reach >= 1.05) return;
      collect(pr);
      g.progress.dewdrops++;
      g.dewStreak++;
      g.gainXp(20);
      g.gainEnergy(8 + ((g.progress.upgrades.aether || 0) >= 2 ? 8 : 0));
      if (g.hasPerk('bloom_mend') && g.dewStreak % 5 === 0) {
        p.hp = Math.min(g.getMaxHp(), p.hp + 1);
      }
      g.audio.play('dew');
      g.spawnBurst(pr.x, pr.y, pr.z, '#5ef2ff', 5);
    },
  },

  shard: {
    update(g, pr, { reach }) {
      if (reach >= 1.25) return;
      const hadEvo = g.hasAvailableEvolution();
      collect(pr);
      g.progress.shards++;
      g.progress.totalShards++;
      if (pr.shardKey) g.progress.foundShards[pr.shardKey] = 1;
      g.gainXp(60);
      g.gainEnergy(25);
      g.audio.play('shard');
      g.spawnBurst(pr.x, pr.y, pr.z, '#d678ff', 14);
      g.spawnPopup(pr.x, pr.y + 0.9, pr.z, '+1 SHARD ★', '#e6a8ff');
      if (!hadEvo && g.hasAvailableEvolution()) {
        g.showToast('★ NEW EVOLUTION UNLOCKED! Tap ★ EVOLVE READY! (or press [E])!', 4800);
      } else {
        g.showToast(`+1 Aether Shard! (${g.progress.shards} Shards)`);
      }
    },
  },

  berry: {
    update(g, pr, { p, reach }) {
      if (reach >= 1.15) return;
      collect(pr);
      p.hp = Math.min(g.getMaxHp(), p.hp + 2);
      g.gainEnergy(20);
      g.audio.play('berry');
      g.spawnBurst(pr.x, pr.y, pr.z, '#ff5285', 10);
    },
  },

  relic: {
    update(g, pr, { reach }) {
      if (reach >= 1.3) return;
      collect(pr);
      g.relicsGot++;
      g.gainXp(85);
      g.audio.play('relic');
      g.spawnBurst(pr.x, pr.y, pr.z, '#ffe566', 18);
      g.showToast(`Horizon Relic ${g.relicsGot}/${g.relicsTotal} collected!`);
    },
  },

  switch: {
    // Levers flip when Pipo bumps into them, as well as from a Pulse or a shot at range
    update(g, pr, { dx, dy, dz }) {
      if (!pr.active && Math.hypot(dx, dz) < 1.35 && Math.abs(dy) < 1.3) g._activateProp(pr);
    },
    pulse(g, pr) {
      g._activateProp(pr);
    },
    shot(g, pr) {
      g._activateProp(pr);
      return true;
    },
  },

  conduit: {
    pulse(g, pr) {
      g._activateProp(pr);
    },
    // Only a charged shot (lightning, embers) wakes a conduit; others fly on through
    shot(g, pr, shot) {
      if (!shot.chargesConduit) return false;
      g._activateProp(pr);
      return true;
    },
  },

  checkpoint: {
    update(g, pr, { dist }) {
      if (pr.active || dist >= 1.7) return;
      pr.active = true;
      g.checkpointPos = { x: pr.x, y: pr.y, z: pr.z };
      pr.mesh.userData.setState('on');
      g.audio.play('switch');
      g.spawnBurst(pr.x, pr.y + 1.2, pr.z, '#5effb4', 12);
      g.showToast('Checkpoint Reached!');
    },
  },

  bubble: {
    update(g, pr, { p, evo, dx, dy, dz }) {
      // A popped bubble is gone for a moment, then swells back
      pr.mesh.visible = pr.cooldown <= 0;
      // It pops under Pipo and throws him on, from whichever side he reaches it. The catch is
      // tall and deep on purpose, so a line of them can be flown at any speed.
      if (pr.cooldown > 0 || Math.hypot(dx, dz * 0.75) >= 1.25 || dy <= -1.8 || dy >= 1.4) return;
      p.vy = 12.5;
      launch(p, evo);
      p.squashX = 0.75;
      p.squashY = 1.3;
      pr.cooldown = 1.4;
      g.audio.play('bounce');
      g.spawnBurst(pr.x, pr.y, pr.z, '#9aeaff', 10);
      g.gainEnergy(3);
      g._payAirChain(pr, pr.x, pr.y + 1.2, pr.z, '#9aeaff');
    },
  },

  bounce: {
    update(g, pr, { p, evo, dt, dx, dz }) {
      pr.squish = Math.max(0, pr.squish - dt * 3.8);
      pr.mesh.userData.setState(pr.squish > 0.45 ? 'squish' : 'off');
      if (Math.hypot(dx, dz) >= 1.15 || Math.abs(p.y - pr.y) >= 1.5 || p.vy > 2) return;
      const bMult = g.hasPerk('sticky_grip') ? 1.12 : 1;
      p.vy = CONST.BOUNCE_VEL * bMult;
      launch(p, evo);
      p.squashX = 0.7;
      p.squashY = 1.4;
      pr.squish = 1.0;
      g.audio.play('bounce');
      g.spawnBurst(pr.x, pr.y + 1.1, pr.z, '#ff78cb', 10);
    },
  },

  boost_ring: {
    update(g, pr, { p, evo, dist }) {
      if (dist >= 1.65 || pr.cooldown > 0) return;
      pr.cooldown = 0.6;
      p.vx = pr.vx ?? 12;
      p.vy = pr.vy ?? 9;
      p.vz = pr.vz ?? 0;
      launch(p, evo);
      g.audio.play('bounce');
      g.spawnShockwave(pr.x, pr.y, pr.z, '#ffd452', 2.8, false);
    },
  },

  plate: {
    // Standing on a plate only holds it down while Pipo is there; a Rune Crate pushed onto it
    // locks its gate open for good
    update(g, pr, { p, dx, dz }) {
      const playerOn = Math.hypot(dx, dz) < 1.05 && Math.abs(p.y - pr.y) < 0.85;
      let crateOn = false;
      for (const c of g.crates) {
        if (Math.hypot(c.x - pr.x, c.z - pr.z) < 1.15 && Math.abs(c.y - pr.y) < 0.95) {
          crateOn = true;
          if (!c.locked) {
            c.locked = true;
            c.x = pr.x;
            c.z = pr.z;
            c.vx = 0;
            c.vz = 0;
            c.mesh.position.set(c.x, c.y, c.z);
            g.audio.play('switch');
            g.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 16);
            g.spawnPopup(pr.x, pr.y + 1.5, pr.z, 'PLATE LOCKED!', '#5effb4');
          }
          break;
        }
      }
      if (crateOn && pr.channel) {
        g.channels[pr.channel] = true;
        g.latchedChannels[pr.channel] = true;
        pr.mesh.userData.setState('locked');
      } else if (playerOn && pr.channel) {
        g.channels[pr.channel] = true;
        pr.mesh.userData.setState('held');
        if (pr.cooldown <= 0 && !g.latchedChannels[pr.channel]) {
          pr.cooldown = 3.5;
          g.showToast('Push a heavy Rune Crate onto this Plate to lock the Gate open!');
        }
      } else if (!g.latchedChannels[pr.channel]) {
        pr.mesh.userData.setState('off');
      }
    },
  },

  resonator: {
    update(g, pr, { dx, dy, dz }) {
      if (!pr.active && Math.hypot(dx, dz) < 1.4 && Math.abs(dy) < 1.3) g._tryResonator(pr);
    },
    pulse(g, pr) {
      if (!pr.active) g._tryResonator(pr);
    },
  },

  crown: {
    update(g, pr, { p, reach }) {
      if (reach >= 1.3) return;
      collect(pr);
      g.progress.crowns[g.stageIndex] = 1;
      g.progress.skillPoints++;
      g.gainXp(120);
      p.hp = g.getMaxHp();
      g.audio.play('shard');
      g.spawnBurst(pr.x, pr.y, pr.z, '#ffc93c', 24);
      g.fx.burst(g.getElement(), pr.x, pr.y, pr.z, { size: 64 });
      g.spawnPopup(pr.x, pr.y + 1.0, pr.z, '+1 SKILL POINT ★', '#fff29e');
      g.showToast(`Sky Crown! Air course cleared: +1 Skill Point (${Object.keys(g.progress.crowns).length} of 6 found)`, 4200);
      g.saveGame();
    },
  },

  cache: {
    update(g, pr, { reach }) {
      if (reach >= 1.35) return;
      if (pr.ready) {
        collect(pr);
        g.progress.caches[g.stageIndex] = 1;
        g.progress.skillPoints++;
        g.gainXp(100);
        g.gainEnergy(40);
        g.audio.play('shard');
        g.spawnBurst(pr.x, pr.y + 0.6, pr.z, '#e6a8ff', 22);
        g.fx.burst(g.getElement(), pr.x, pr.y + 0.8, pr.z, { size: 64 });
        g.spawnPopup(pr.x, pr.y + 1.6, pr.z, '+1 SKILL POINT ★', '#fff29e');
        g.showToast(`Prism Cache opened! +1 Skill Point (${Object.keys(g.progress.caches).length} of 17 found)`, 4200);
        g.saveGame();
      } else if (pr.cooldown <= 0) {
        pr.cooldown = 3.5;
        g.showToast('A sealed Prism Cache. Wake the Element Bridge at its resonator to open it.');
      }
    },
  },

  altar: {
    // A rest stop before the portal or the guardian: hearts and energy refilled, once a visit
    update(g, pr, { p, dist }) {
      if (dist >= 1.8 || pr.active) return;
      pr.active = true;
      const hurt = p.hp < g.getMaxHp();
      p.hp = g.getMaxHp();
      p.energy = g.getMaxEnergy();
      if (hurt) {
        g.audio.play('berry');
        g.spawnBurst(pr.x, pr.y + 1.4, pr.z, '#ff8cb0', 14);
        g.spawnPopup(pr.x, pr.y + 2.4, pr.z, '♥ RESTORED', '#ff8cb0');
      }
      if (g.hasAvailableEvolution()) g.showToast('Evolution Altar Resonating! Press [E] or tap Evolve!');
      else if (hurt) g.showToast('The altar restores your hearts and energy.');
    },
  },

  portal: {
    update(g, pr, { dist }) {
      pr.mesh.userData.setState(g.portalLockedByBoss ? 'locked' : 'open');
      if (dist >= 1.85) return undefined;
      if (g.portalLockedByBoss) {
        if (pr.cooldown <= 0) {
          pr.cooldown = 2.0;
          g.showToast('Defeat the Guardian to unlock the Horizon Portal!');
        }
        return undefined;
      }
      g.audio.play('portal');
      g.saveGame();
      g.loadStage(Math.min(LEVELS.length - 1, g.stageIndex + 1), true);
      return STOP;
    },
  },

  pylon: {
    pulse(g, pr) {
      if (pr.cooldown <= 0) g._activatePylon(pr);
    },
    shot(g, pr) {
      if (pr.cooldown > 0) return false;
      g._activatePylon(pr);
      return true;
    },
    rested(g, pr) {
      pr.mesh.userData.setState('on');
    },
  },

  // The realm pieces below only wake when Pipo is within 16 units along the stage

  updraft: {
    // Carries Pipo up the column and tosses him out of the top
    update(g, pr, { p, evo, dt, dx, dz }) {
      if (Math.abs(dx) > 16) return;
      if (Math.hypot(dx, dz) < 1.25 && p.y > pr.y - 0.3 && p.y < pr.y + 5.6) {
        p.vy = Math.min(8.5, p.vy + 75 * dt);
        p.launched = true;
        if (p.vy > 0) p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
      }
    },
  },

  vent: {
    // A flame vent fires on its own clock (`offset` in the level data staggers neighbours)
    update(g, pr, { dt, dx }) {
      if (Math.abs(dx) > 16) return;
      pr.clock = (pr.clock ?? (pr.offset || 0)) + dt;
      if (pr.clock >= 3.2) {
        pr.clock = 0;
        g.spawnStrike(pr.x, pr.y, pr.z, 1.1, 0.75, 'flame', '#ff6a2a');
      }
    },
  },

  geyser: {
    // Rest, rumble, then a column of water that throws Pipo skyward. Every geyser reads the one
    // stage clock (plus its `offset`), so a row of them keeps its rhythm however Pipo arrives.
    update(g, pr, { p, evo, dx, dz }) {
      if (Math.abs(dx) > 16) return;
      const t = (g.time + (pr.offset || 0)) % CONST.GEYSER_PERIOD;
      pr.mesh.userData.setState(t > CONST.GEYSER_RUMBLE && t < CONST.GEYSER_ERUPT ? 'rumble' : 'off');
      const erupting = t >= CONST.GEYSER_ERUPT;
      if (erupting && !pr.erupting) {
        g.fx.pillar('water', pr.x, pr.y, pr.z, { life: 0.8 });
        g.spawnBurst(pr.x, pr.y + 0.4, pr.z, '#9aeaff', 8, 'water');
      }
      pr.erupting = erupting;
      if (erupting && Math.hypot(dx, dz) < 1.0 && Math.abs(p.y - pr.y) < 1.4 && p.vy <= 2) {
        p.vy = 16.5;
        launch(p, evo);
        p.squashX = 0.7;
        p.squashY = 1.4;
        g.audio.play('bounce');
      }
    },
  },
};

// These are methods of Game3D (see game3d.js): `this` is the game.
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

  _updateProps(dt) {
    const p = this.player;
    const evo = this.getEvo();
    const c = {
      p, evo, dt,
      magDist: 1.4 + (evo.abilities.dewMagnet ? 2.4 : 0) + ((this.progress.upgrades.fortune || 0) >= 2 ? 1.5 : 0),
      dx: 0, dy: 0, dz: 0, dist: 0, reach: 0,
    };

    if (p.onGround) p.airChain = 0;

    // Reset live pressure-plate channels each tick (latchedChannels keeps switches/conduits open)
    this.channels.a = false;
    this.channels.b = false;

    for (const pr of this.props) {
      if (pr.collected) {
        if (pr.shadow) pr.shadow.visible = false;
        continue;
      }
      c.dx = p.x - pr.x;
      c.dy = (p.y + 0.5) - pr.y;
      c.dz = p.z - pr.z;
      c.dist = Math.hypot(c.dx, c.dy, c.dz);
      // Pickups are forgiving in depth, the axis that is hardest to line up by eye
      c.reach = Math.hypot(c.dx, c.dy, c.dz * 0.7);

      const piece = PROPS[pr.type];
      if (piece && piece.update && piece.update(this, pr, c) === STOP) return;

      if (pr.cooldown > 0) {
        pr.cooldown -= dt;
        if (pr.cooldown <= 0 && piece && piece.rested) piece.rested(this, pr);
      }
    }
  },
};
