// Pipo: movement, jumping, collision with blocks, taking damage and respawning.
// These are methods of Game (see game.js): `this` is the game.
import { CONST } from '../constants.js';
import { buildBlobSprite } from '../pixel/sprites.js';
import { isDeck } from './shared.js';

export const playerMethods = {
  _createPlayerState(x, y, z) {
    return {
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      yaw: Math.PI / 2,
      onGround: false,
      onIce: false,
      coyote: 0,
      jumpBuf: 0,
      jumpsLeft: 1,
      hp: this.getMaxHp(),
      energy: this.getMaxEnergy(),
      invuln: 0,
      flash: 0,
      squashX: 1,
      squashY: 1,
      pulseCd: 0,
      powerCd: 0,
      apexCd: 0,
      dashTimer: 0,
      dashDx: 1,
      dashDz: 0,
      phaseTimer: 0,
      slamActive: false,
      aegisTimer: 0,
      poiseCd: 0,
      regenTimer: 0,
      castCount: 0,
      // Jump feel: time left to kick off a wall (and which side and block it is), steering lock
      // after a kick, time spent held at a ledge's edge, and whether a spring or kick launched
      // this rise (a launch is not cut short by letting go of jump)
      wallT: 0,
      wallSide: 0,
      wallBlock: null,
      kickLock: 0,
      edgeT: 0,
      launched: false,
      airT: 0, // time in the air, for the landing marker
      airChain: 0, // wall kicks and bubble bounces since last standing
      safe: null, // the last firm ground stood on: { x, y, z, rawX, rawZ, block }
      // (`facing` is set by the first sideways step: until then the sprite code picks its default)
    };
  },

  _rebuildPlayerRig() {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig.dispose();
    }
    this.playerRig = buildBlobSprite(this.getEvo(), false, 1.0);
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.update(this.time, { facing: 1, partner: this.getEvo().partner });
    this.scene.add(this.playerRig.root);
  },

  /** Returns true if the hit knocked Pipo out and sent him back to the checkpoint. */
  damagePlayer(amount = 1, knockX = 0, knockZ = 0) {
    const p = this.player;
    if (p.invuln > 0 || p.aegisTimer > 0 || p.phaseTimer > 0) return false;

    // Titan Poise auto-barrier!
    if (this.hasPerk('titan_poise') && p.poiseCd <= 0) {
      p.poiseCd = 14;
      p.invuln = 0.8;
      this.spawnShockwave(p.x, p.y + 0.5, p.z, '#78f5ff', 3.2, false);
      this.audio.play('switch');
      this.showToast('Titan Poise absorbed the hit!');
      return false;
    }

    p.hp = Math.max(0, p.hp - amount);
    const invBonus = this.progress.upgrades.ward * 0.15
      + (this.progress.upgrades.vitality >= 2 ? 0.35 : 0)
      + (this.hasPerk('phase_step') ? 0.6 : 0);
    p.invuln = 1.05 + invBonus;
    p.flash = 0.28;
    p.vy = 7.5;
    p.vx = knockX;
    p.vz = knockZ;
    this.screenShake = Math.max(this.screenShake, 0.28);
    this.audio.play('hurt');
    this.spawnBurst(p.x, p.y + 0.6, p.z, '#ff5285', 14);

    if (this.progress.upgrades.ward >= 4) {
      this._doPulse(true);
    }

    if (p.hp <= 0) {
      if (this.progress.upgrades.vitality >= 4 && !this.reviveUsed) {
        this.reviveUsed = true;
        p.hp = Math.max(2, Math.ceil(this.getMaxHp() * 0.5));
        p.invuln = 2.0;
        this.spawnBurst(p.x, p.y + 0.8, p.z, '#5effc8', 24);
        this.showToast('★ Dew Revival saved Pipo!');
      } else {
        this._respawnAtCheckpoint(true);
        return true;
      }
    }
    return false;
  },

  /**
   * A wall kick or bubble bounce without touching the ground in between is a link in an air
   * chain. Every link after the first pays energy, and a dewdrop the first time this wall or
   * bubble is part of a chain on this visit (so a line cannot be farmed).
   */
  _payAirChain(piece, x, y, z, color) {
    const p = this.player;
    p.airChain++;
    if (p.airChain < 2) return;
    this.gainEnergy(5);
    let bonus = '';
    if (piece && !piece.chainPaid) {
      piece.chainPaid = true;
      this.progress.dewdrops++;
      this.gainXp(10);
      bonus = ' +1';
    }
    this.spawnPopup(x, y, z, `AIR x${p.airChain}!${bonus}`, color);
  },

  /** After a fall that did not knock Pipo out: back onto the last firm ground he stood on. */
  _returnToSafeSpot() {
    const p = this.player;
    const s = p.safe;
    if (!s || !this._isBlockSolid(s.block, false)) {
      this._respawnAtCheckpoint(false);
      return;
    }
    // The step in from the edge must not put him inside something that stands there
    const blocked = this.blocks.some((b) => b !== s.block && !isDeck(b) && this._isBlockSolid(b, false)
      && this._overlapsBlock(s.x, s.y + 0.3, s.z, CONST.PLAYER_RADIUS, b));
    this._setDown(blocked ? s.rawX : s.x, s.y + 0.6, blocked ? s.rawZ : s.z, 1.6);
    this.spawnBurst(p.x, p.y + 0.4, p.z, '#d8fcff', 12);
  },

  /** `revive` refills HP and energy (used after a knockout); a plain fall keeps what Pipo had. */
  _respawnAtCheckpoint(revive = false) {
    const cp = this.checkpointPos;
    const p = this.player;
    this._setDown(cp.x, cp.y + 0.8, cp.z, 1.5);
    if (revive) {
      p.hp = this.getMaxHp();
      p.energy = this.getMaxEnergy();
    }
    this.showToast(revive ? 'Respawned at Checkpoint!' : 'Back to the Checkpoint!');
  },

  /** Puts Pipo somewhere at rest, briefly untouchable. */
  _setDown(x, y, z, invuln) {
    const p = this.player;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.dashTimer = 0;
    p.slamActive = false;
    p.invuln = invuln;
  },

  _drawPlayerSprite() {
    const p = this.player;
    this.playerRig.update(this.time, {
      facing: p.facing || 1,
      squashX: p.squashX,
      squashY: p.squashY,
      onGround: p.onGround,
      invuln: p.invuln,
      flash: p.flash,
      dashTimer: Math.max(0, p.dashTimer),
      phaseTimer: p.phaseTimer,
      shieldTimer: p.aegisTimer,
    });
  },

  _updatePlayer(realDt) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    // Movement runs on Pipo's own, slower clock (see PLAYER_PACE); cooldowns, shields and
    // recharge keep real time
    const dt = realDt * CONST.PLAYER_PACE;

    this._tickPlayerClocks(realDt, dt);

    // The view is fixed, so stick directions map straight onto the world: right is +x, up is away
    const mv = this.input.getMoveVector();
    if (Math.abs(mv.x) > 0.2) p.facing = mv.x > 0 ? 1 : -1;

    const maxSpd = this.getMoveSpeed();
    this._steer(mv, maxSpd, dt);
    this._tryJump(evo, maxSpd);

    // Variable jump height & Feather Glide
    const canGlide = ab.glide || this.hasPerk('feather_glide');
    let grav = CONST.GRAVITY;
    if (p.vy <= 0 || p.onGround) p.launched = false;
    if (p.vy > 0 && !this.input.isHeld('jump') && !p.slamActive && !p.launched) {
      grav *= 1.55;
    }
    if (p.vy < 0 && canGlide && this.input.isHeld('jump') && !p.slamActive) {
      grav *= 0.28;
      p.vy = Math.max(p.vy, -3.4);
    }

    if (p.dashTimer <= 0 && !p.slamActive) {
      p.vy = Math.max(-CONST.MAX_FALL, p.vy - grav * dt);
    }

    // The three action buttons
    const cdMult = this.progress.upgrades.aether >= 4 ? 0.85 : 1;
    if (this.input.consumeAction('pulse') && p.pulseCd <= 0) {
      p.pulseCd = 0.42 * cdMult;
      this._doPulse(false);
    }
    if (this.input.consumeAction('power') && p.powerCd <= 0 && this.hasEvoPower()) {
      this._doEvoPower(cdMult);
    }
    if (this.input.consumeAction('apex') && p.apexCd <= 0 && this.hasApexSkill()) {
      this._doApexSkill(cdMult);
    }

    // Move, one axis at a time, stopping at whatever is solid
    const ignorePhantom = p.phaseTimer > 0;
    const prevY = p.y;
    this._easeOntoLedge(mv, dt, ignorePhantom);
    const startX = p.x;
    const startZ = p.z;
    this._moveSideways(dt, ignorePhantom, startX, startZ);
    this._pushCrates();
    this._stayBehindBarriers(ignorePhantom, startX);
    this._holdAtEdge(dt, startX, startZ);
    this._touchKickWalls(dt);
    const standingBlock = this._moveVertically(evo, dt, prevY, ignorePhantom);
    this._rememberSafeSpot(standingBlock);

    // Carry Pipo with moving platforms!
    if (standingBlock && standingBlock.kind === 'moving') {
      p.x += standingBlock.curX - standingBlock.prevX;
      p.y += standingBlock.curY - standingBlock.prevY;
      p.z += standingBlock.curZ - standingBlock.prevZ;
    }

    // Missing a jump: a splash (or a long fall) costs one heart
    if (p.y < this.killY) {
      p.slamActive = false;
      if (this.seaY != null) {
        this.spawnBurst(p.x, this.seaY + 0.2, p.z, '#d8fcff', 14);
        this.audio.play('hurt');
      }
      p.invuln = 0;
      // A knockout sends Pipo back to the checkpoint (with a full heal); otherwise the fall
      // costs its heart and he is set down where he last stood on firm ground
      if (!this.damagePlayer(1)) this._returnToSafeSpot();
    }

    // Relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 11);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 11);

    this.playerRig.root.position.set(p.x, p.y, p.z);
    this._drawPlayerSprite();

    this._leaveFootsteps(evo, dt);

    if (this._hint) {
      this._hint.t += realDt;
      if (this._hint.t > 3) this._hint = null;
      else if (this._hint.t > 0.8 && Math.hypot(p.x - this._hint.x, p.z - this._hint.z) > 1.5) {
        this.ui.hideToast(this._hint.text);
        this._hint = null;
      }
    }

    this._updateDropShadow(this.playerShadow, p.x, p.y, p.z);
    this._updateDepthAids(dt);
    this._updateWallFade(dt);
  },

  /** Cooldowns, shields and recharge run on real time; jump timing on Pipo's own clock. */
  _tickPlayerClocks(realDt, dt) {
    const p = this.player;
    const ab = this.getEvo().abilities;
    p.invuln = Math.max(0, p.invuln - realDt);
    p.flash = Math.max(0, p.flash - realDt);
    p.pulseCd = Math.max(0, p.pulseCd - realDt);
    p.powerCd = Math.max(0, p.powerCd - realDt);
    p.apexCd = Math.max(0, p.apexCd - realDt);
    p.coyote = Math.max(0, p.coyote - dt);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    p.phaseTimer = Math.max(0, p.phaseTimer - dt);
    p.aegisTimer = Math.max(0, p.aegisTimer - realDt);
    p.poiseCd = Math.max(0, p.poiseCd - realDt);

    // Passive Regen on Tier 3+ forms
    if (ab.regen && p.hp < this.getMaxHp()) {
      p.regenTimer += realDt;
      if (p.regenTimer >= 18) {
        p.regenTimer = 0;
        p.hp = Math.min(this.getMaxHp(), p.hp + 1);
        this.spawnBurst(p.x, p.y + 0.8, p.z, '#5effb4', 10);
      }
    }

    // Gentle passive energy recharge
    p.energy = Math.min(this.getMaxEnergy(), p.energy + realDt * 5.2);
  },

  /** Sideways speed: a dash, a slam and a fresh wall kick carry Pipo; otherwise the stick does. */
  _steer(mv, maxSpd, dt) {
    const p = this.player;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      if (p.dashTimer <= 0) this.fx.burst(this.getElement(), p.x, p.y + 0.5, p.z, { size: 48, life: 0.3 });
      p.vx = p.dashDx * (maxSpd * 2.35);
      p.vz = p.dashDz * (maxSpd * 2.35);
      p.vy = Math.max(0, p.vy * 0.8);
    } else if (p.slamActive) {
      p.vx *= 0.9;
      p.vz *= 0.9;
      p.vy = -22;
    } else if (p.kickLock > 0) {
      // Just kicked off a wall: the kick carries him for a moment before the stick takes over
      p.kickLock -= dt;
    } else {
      const accel = p.onGround ? (p.onIce ? 18 : CONST.GROUND_ACCEL) : CONST.AIR_ACCEL;
      const fric = p.onGround ? (p.onIce ? CONST.ICE_FRICTION : CONST.FRICTION) : 6.0;

      if (mv.mag > 0.05) {
        // Ease toward the stick's speed, but never slower than a firm push, so a start or a
        // turn-around is felt at once instead of building up (ice stays slippery)
        const gapX = mv.x * maxSpd - p.vx;
        const gapZ = mv.z * maxSpd - p.vz;
        const gap = Math.hypot(gapX, gapZ);
        if (gap > 1e-4) {
          const push = p.onGround ? (p.onIce ? 0 : accel * 1.5) : accel;
          const step = Math.min(gap, Math.max(gap * dt * (accel / maxSpd), push * dt));
          p.vx += (gapX / gap) * step;
          p.vz += (gapZ / gap) * step;
        }
        const targetYaw = Math.atan2(mv.x, mv.z);
        let dYaw = targetYaw - p.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        p.yaw += dYaw * Math.min(1, dt * 14);
      } else {
        const sp = Math.hypot(p.vx, p.vz);
        if (sp > 0.01) {
          const drop = Math.min(sp, fric * dt);
          p.vx -= (p.vx / sp) * drop;
          p.vz -= (p.vz / sp) * drop;
        }
      }
    }
  },

  /** A jump pressed a moment early still counts; it is a ground jump, a wall kick or an air jump. */
  _tryJump(evo, maxSpd) {
    const p = this.player;
    if (this.input.consumeAction('jump')) {
      p.jumpBuf = CONST.JUMP_BUFFER;
    }
    if (p.jumpBuf > 0) {
      if (p.coyote > 0) {
        p.vy = this.getJumpVel();
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuf = 0;
        p.jumpsLeft = evo.abilities.maxJumps - 1;
        p.squashX = 0.74;
        p.squashY = 1.32;
        this.audio.play('jump');
        this.spawnBurst(p.x, p.y + 0.1, p.z, evo.hi || '#ffffff', 6 + evo.tier * 2, evo.tier >= 2 ? this.getElement() : null);
      } else if (p.wallT > 0 && !p.onGround) {
        // Wall kick: up and away from the wall, full height however briefly the button is pressed
        p.vy = this.getJumpVel();
        p.vx = p.wallSide * maxSpd * 1.05;
        p.vz *= 0.4;
        p.kickLock = 0.2;
        p.wallT = 0;
        p.jumpBuf = 0;
        p.launched = true;
        p.facing = p.wallSide;
        p.squashX = 0.72;
        p.squashY = 1.34;
        this.audio.play('doubleJump');
        this.spawnBurst(p.x - p.wallSide * 0.5, p.y + 0.5, p.z, '#7dffd8', 9);
        this._payAirChain(p.wallBlock, p.x, p.y + 1.6, p.z, '#7dffd8');
      } else if (p.jumpsLeft > 0) {
        p.vy = this.getJumpVel() * 0.94;
        p.jumpsLeft--;
        p.jumpBuf = 0;
        p.squashX = 0.78;
        p.squashY = 1.28;
        this.audio.play('doubleJump');
        this.spawnBurst(p.x, p.y + 0.1, p.z, evo.accent || '#8cf2ff', 9);
      }
    }
  },

  /**
   * Depth is the hard axis to judge in this view: a fall that would miss a ledge by a whisker in
   * depth is eased onto it, unless the stick is steering away from it.
   */
  _easeOntoLedge(mv, dt, ignorePhantom) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    if (!p.onGround && p.vy < 0 && !p.slamActive && p.dashTimer <= 0) {
      for (const b of this.blocks) {
        if (b.barrier || b.kind === 'hazard' || !this._isBlockSolid(b, ignorePhantom)) continue;
        const top = b.curY + b.h / 2;
        if (top > p.y + 0.05 || top < p.y - 2.2) continue;
        if (Math.abs(p.x - b.curX) > b.w / 2 + r * 0.5) continue;
        const dz = p.z - b.curZ;
        const miss = Math.abs(dz) - (b.d / 2 + r * 0.85);
        if (miss <= 0 || miss > 0.4) continue;
        const away = Math.sign(dz);
        if (mv.z * away > 0.3) continue;
        p.z -= away * Math.min(miss + 0.04, 2.6 * dt);
        break;
      }
    }
  },

  /** Moves along x, then along z, stopping at walls and stepping up small ledges. */
  _moveSideways(dt, ignorePhantom, startX, startZ) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    p.x += p.vx * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        // Allow smooth step-up onto small ledges
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else if (isDeck(b) && !(p.onGround && top - p.y <= 1.0 && !this._overlapsBlock(startX, p.y, p.z, r, b))) {
          // Decks only stop Pipo from above: walk under them, jump up through them. The one
          // exception is a deck no higher than his head that he walks into along the ground:
          // that is a kerb to hop onto, not something to slip beneath (and off the ledge)
          continue;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          // Out through the face Pipo was nearer when the frame began: the one he walked into,
          // or, if a moving platform carried him inside, the one he can step back out of.
          // (Going by his direction of travel instead could throw him out of the far side.)
          const side = startX < b.curX ? -1 : 1;
          p.x = b.curX + side * (b.w / 2 + r);
          if (p.vx * side < 0) p.vx = 0;
        }
      }
    }

    p.z += p.vz * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else if (isDeck(b) && !(p.onGround && top - p.y <= 1.0 && !this._overlapsBlock(p.x, p.y, startZ, r, b))) {
          continue;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          // A gate's flank wall only ends at the gateway; anything else, the nearer face
          const side = b.side ? -b.side : startZ < b.curZ ? -1 : 1;
          p.z = b.curZ + side * (b.d / 2 + r);
          if (p.vz * side < 0) p.vz = 0;
        }
      }
    }
  },

  /** Walking into a crate shoves it (one locked onto its plate stays put). */
  _pushCrates() {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    for (const c of this.crates) {
      if (c.locked) continue;
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const minD = r + c.half;
      if (Math.abs(dx) < minD && Math.abs(dz) < minD && Math.abs(p.y - c.y) < 1.1) {
        if (Math.abs(dx) > Math.abs(dz)) {
          const s = dx > 0 ? 1 : -1;
          c.vx -= s * 4.5;
          p.x = c.x + s * minD;
        } else {
          const s = dz > 0 ? 1 : -1;
          c.vz -= s * 4.5;
          p.z = c.z + s * minD;
        }
      }
    }
  },

  /**
   * Gate barriers are absolute: whatever shoved Pipo this frame (a crate, a knock, a gate
   * closing on him), he ends it on the side of the wall he started on.
   */
  _stayBehindBarriers(ignorePhantom, startX) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    for (const b of this.blocks) {
      if (!b.barrier || !this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const side = startX < b.curX ? -1 : 1;
        p.x = b.curX + side * (b.w / 2 + r);
        if (p.vx * side < 0) p.vx = 0;
      }
    }
  },

  /**
   * Edge hold: about to run off a ledge with only a long fall beyond it, Pipo teeters on the
   * brink for a moment instead. A stick still held after that walks him off, and a jump from the
   * brink leaves at full speed, so nothing deliberate is taken away.
   */
  _holdAtEdge(dt, startX, startZ) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    if (p.onGround && p.vy <= 0 && p.dashTimer <= 0 && !p.slamActive && (p.x !== startX || p.z !== startZ)
      && !this._hasFooting(p.x, p.y, p.z, r) && this._overLongDrop(p.x, p.y, p.z, p.x - startX, p.z - startZ)) {
      if (p.edgeT < CONST.EDGE_HOLD) {
        if (!p.edgeT) {
          p.squashX = 1.14;
          p.squashY = 0.9;
          this.spawnBurst(p.x, p.y + 0.1, p.z, '#ffffff', 3);
        }
        p.edgeT += dt;
        // Slide along the brink if one axis on its own keeps him on it
        if (this._hasFooting(startX, p.y, p.z, r)) p.x = startX;
        else if (this._hasFooting(p.x, p.y, startZ, r)) p.z = startZ;
        else {
          p.x = startX;
          p.z = startZ;
        }
      }
    } else if (!p.onGround) {
      p.edgeT = 0;
    } else if (p.edgeT > 0) {
      p.edgeT = Math.max(0, p.edgeT - dt);
    }
  },

  /**
   * Kick walls: in the air against one, Pipo slides down it slowly and a jump springs him off it
   * (see _tryJump).
   */
  _touchKickWalls(dt) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    p.wallT = Math.max(0, p.wallT - dt);
    if (!p.onGround && p.dashTimer <= 0 && !p.slamActive) {
      for (const b of this.blocks) {
        if (b.kind !== 'kick') continue;
        if (p.y >= b.curY + b.h / 2 - 0.05 || p.y + CONST.PLAYER_HEIGHT <= b.curY - b.h / 2) continue;
        if (Math.abs(p.z - b.curZ) > b.d / 2 + r * 0.9) continue;
        const side = p.x < b.curX ? -1 : 1;
        if (Math.abs(p.x - (b.curX + side * (b.w / 2 + r))) > 0.1) continue;
        p.wallT = 0.14;
        p.wallSide = side;
        p.wallBlock = b;
        if (p.vy < -2.6) p.vy = -2.6;
        if (!this._kickHint) {
          this._kickHint = true;
          this.showToast('Kick Wall! Jump again while touching it to spring off.', 3600);
        }
      }
    }
  },

  /**
   * Rises or falls, landing on tops and bumping undersides. Returns the block Pipo ends up
   * standing on, if any.
   */
  _moveVertically(evo, dt, prevY, ignorePhantom) {
    const p = this.player;
    const r = CONST.PLAYER_RADIUS;
    p.y += p.vy * dt;
    const wasOnGround = p.onGround;
    p.onGround = false;
    p.onIce = false;
    let standingBlock = null;

    for (const b of this.blocks) {
      if (b.kind === 'hazard') {
        if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
          this.damagePlayer(1, -p.vx * 0.4, -p.vz * 0.4);
          p.vy = 11.5;
        }
        continue;
      }
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const top = b.curY + b.h / 2;
        const bot = b.curY - b.h / 2;
        if (b.barrier) continue;
        if (p.vy <= 0 && prevY >= top - 0.35) {
          p.y = top;
          if (!wasOnGround && p.vy < -5) {
            p.squashX = 1.28;
            p.squashY = 0.72;
            if (p.slamActive) this._finishSlam();
            else if (evo.tier >= 3 && p.vy < -9) {
              // The higher forms come down with weight: a ring of their element rolls out
              this.spawnShockwave(p.x, top + 0.05, p.z, evo.accent, 1.1 + evo.tier * 0.25, false, this.getElement());
              if (evo.tier >= 4) this.screenShake = Math.max(this.screenShake, 0.06);
            }
          }
          p.vy = 0;
          p.onGround = true;
          p.coyote = CONST.COYOTE_TIME;
          p.jumpsLeft = evo.abilities.maxJumps;
          standingBlock = b;
          if (b.kind === 'ice') p.onIce = true;
          if (b.kind === 'crumble' && b.crumbleState === 'solid') {
            b.crumbleState = 'shaking';
            b.crumbleTimer = 0.75 * (this.progress.upgrades.spring >= 4 ? 1.5 : 1); // Featherfoot
          }
        } else if (!isDeck(b) && p.vy > 0 && prevY + CONST.PLAYER_HEIGHT <= bot + 0.35) {
          p.y = bot - CONST.PLAYER_HEIGHT;
          p.vy = 0;
        }
      }
    }
    return standingBlock;
  },

  /**
   * Remembers firm ground (not a lift, a crumbling log or a blinking petal), a step in from its
   * edge: this is where a fall puts Pipo back.
   */
  _rememberSafeSpot(standingBlock) {
    const p = this.player;
    if (standingBlock && !standingBlock.blink && (standingBlock.kind !== 'moving' && standingBlock.kind !== 'crumble' && standingBlock.kind !== 'cracked')) {
      const b = standingBlock;
      const inX = Math.max(0, b.w / 2 - 0.8);
      const inZ = Math.max(0, b.d / 2 - 0.8);
      const s = p.safe || (p.safe = { x: 0, y: 0, z: 0, rawX: 0, rawZ: 0, block: null });
      s.rawX = p.x;
      s.rawZ = p.z;
      s.x = Math.max(b.curX - inX, Math.min(b.curX + inX, p.x));
      s.z = Math.max(b.curZ - inZ, Math.min(b.curZ + inZ, p.z));
      s.y = b.curY + b.h / 2;
      s.block = b;
    }
  },

  /** Dust underfoot; the evolved forms leave their element, and a dash leaves afterimages. */
  _leaveFootsteps(evo, dt) {
    const p = this.player;
    this.footstepCd = Math.max(0, this.footstepCd - dt);
    const moveSpd = Math.hypot(p.vx, p.vz);
    if ((p.onGround && moveSpd > 3.2 && this.footstepCd <= 0) || (p.dashTimer > 0 && this.footstepCd <= 0)) {
      this.footstepCd = p.dashTimer > 0 ? 0.045 : 0.17;
      if (p.dashTimer > 0) {
        // Afterimages and a wake of the element
        this.fx.ghost(p.x, p.y, p.z, evo.body);
        this.spawnBurst(p.x, p.y + 0.4, p.z, evo.accent, 3, this.getElement());
      } else if (evo.tier >= 2) {
        // Evolved forms leave their element in their footsteps
        this.spawnBurst(p.x, p.y + 0.12, p.z, evo.accent, 2 + (evo.tier >> 1), this.getElement());
      } else {
        this.spawnBurst(p.x, p.y + 0.12, p.z, evo.hi || '#e8fcff', 2);
      }
    }
  },

  /** Whether something solid is under Pipo's feet at (x, y, z), by the same reach a landing uses. */
  _hasFooting(x, y, z, r) {
    for (const b of this.blocks) {
      if (b.barrier || b.kind === 'hazard' || !this._isBlockSolid(b, false)) continue;
      const top = b.curY + b.h / 2;
      if (top > y + 0.25 || top < y - 0.35) continue;
      if (Math.abs(x - b.curX) < b.w / 2 + r * 0.85 && Math.abs(z - b.curZ) < b.d / 2 + r * 0.85) return true;
    }
    return false;
  },

  /** True when stepping off at (x, z) heading (dx, dz) meets no ground within a short drop. */
  _overLongDrop(x, y, z, dx, dz) {
    const len = Math.hypot(dx, dz) || 1;
    for (const ahead of [0, 0.7, 1.4]) {
      const g = this._groundBelow(x + (dx / len) * ahead, y, z + (dz / len) * ahead);
      if (g != null && y - g <= 2.4) return false;
    }
    return true;
  },

  /** Top of the highest solid block at or below y under (x, z); null over open air or the sea. */
  _groundBelow(x, y, z, staticOnly = false) {
    let best = null;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, false)) continue;
      if (staticOnly && (b.kind === 'moving' || b.kind === 'crumble')) continue;
      const top = b.curY + b.h / 2;
      if (top <= y + 0.15 && Math.abs(x - b.curX) <= b.w / 2 + 0.1 && Math.abs(z - b.curZ) <= b.d / 2 + 0.1) {
        if (best == null || top > best) best = top;
      }
    }
    return best;
  },

  _overlapsBlock(x, y, z, r, b) {
    const hw = b.w / 2 + r * 0.85;
    const hd = b.d / 2 + r * 0.85;
    // Gate barriers block all the way up: a puzzle gate is never something to bounce over
    const top = b.curY + b.h / 2 + (b.barrier ? 40 : 0);
    const bot = b.curY - b.h / 2;
    // ...and its flanking walls carry on past the island's edge, so it cannot be jumped around
    const dz = z - b.curZ;
    const inZ = b.side ? (b.side < 0 ? dz < hd : dz > -hd) : Math.abs(dz) < hd;
    return (
      Math.abs(x - b.curX) < hw &&
      inZ &&
      y < top &&
      y + CONST.PLAYER_HEIGHT > bot
    );
  },
};
