// Everything that helps the player read depth in the oblique view: drop shadows, deck shadows, the landing ring and arc, the lock-on frame, and walls that fade when Pipo is behind them.
// These are methods of Game3D (see ../game3d.js): `this` is the game.
import { CONST } from '../constants.js';
import { LOCK_INSET, createDeckShadow } from '../pixel/sprites.js';
import { isDeck } from './shared.js';

export const depthAidsMethods = {
  /**
   * Floating decks shade whatever is under them. In this view "higher up" and "further back"
   * look the same, and the patch of shade is what tells them apart.
   */
  _buildDeckShadows() {
    this.deckShadows = [];
    const grounds = this.blocks.filter((g) => !g.route && !g.blink && !g.barrier && !g.decor
      && g.kind !== 'hazard' && g.kind !== 'moving' && g.kind !== 'crumble' && g.kind !== 'cracked'
      && !g.kind.startsWith('gate_'));
    const add = () => {
      const mesh = createDeckShadow();
      this.worldGroup.add(mesh);
      return mesh;
    };
    for (const b of this.blocks) {
      if (!isDeck(b) || b.route || b.blink || b.decor) continue;
      // Everything the deck passes over on its travel
      let x0 = b.baseX - b.w / 2;
      let x1 = b.baseX + b.w / 2;
      let z0 = b.baseZ - b.d / 2;
      let z1 = b.baseZ + b.d / 2;
      if (b.orbit) {
        x0 -= b.orbit[0];
        x1 += b.orbit[0];
      } else if (b.kind === 'moving') {
        x0 += Math.min(0, b.dx || 0);
        x1 += Math.max(0, b.dx || 0);
        z0 += Math.min(0, b.dz || 0);
        z1 += Math.max(0, b.dz || 0);
      }
      const parts = [];
      for (const g of grounds) {
        if (g === b) continue;
        if (g.baseX + g.w / 2 <= x0 || g.baseX - g.w / 2 >= x1 || g.baseZ + g.d / 2 <= z0 || g.baseZ - g.d / 2 >= z1) continue;
        parts.push({ g, top: g.baseY + g.h / 2, mesh: add() });
      }
      if (this.seaY != null) parts.push({ g: null, top: this.seaY, mesh: add() });
      if (parts.length) this.deckShadows.push({ b, parts });
    }
    this._updateDeckShadows(true);
  },

  _updateDeckShadows(all) {
    for (const e of this.deckShadows) {
      const b = e.b;
      if (!all && b.kind === 'platform') continue;
      const there = !(b.kind === 'crumble' && b.crumbleState === 'gone');
      const bottom = b.curY - b.h / 2;
      for (const part of e.parts) {
        const g = part.g;
        let x0 = b.curX - b.w / 2;
        let x1 = b.curX + b.w / 2;
        let z0 = b.curZ - b.d / 2;
        let z1 = b.curZ + b.d / 2;
        if (g) {
          x0 = Math.max(x0, g.baseX - g.w / 2);
          x1 = Math.min(x1, g.baseX + g.w / 2);
          z0 = Math.max(z0, g.baseZ - g.d / 2);
          z1 = Math.min(z1, g.baseZ + g.d / 2);
        }
        const m = part.mesh;
        m.visible = there && bottom - part.top >= 0.5 && x1 - x0 > 0.15 && z1 - z0 > 0.15;
        if (m.visible) {
          m.position.set((x0 + x1) / 2, part.top + 0.03, (z0 + z1) / 2);
          m.scale.set(x1 - x0, 1, z1 - z0);
        }
      }
    }
  },

  /**
   * Tall walls go see-through while they hide Pipo, and gate walls also while they hide the
   * ground just past the door he is walking up to. In this view a wall of height h covers the
   * ground up to h/2 to its right and 2h behind it, which is exactly where a ledge would be.
   */
  _updateWallFade(dt) {
    const p = this.player;
    for (const b of this.blocks) {
      if ((b.kind !== 'solid_wall' && b.kind !== 'cracked' && b.kind !== 'kick') || b.broken || b.decor) continue;
      const tall = b.curY + b.h / 2 - p.y;
      let hide = false;
      if (tall > 1.3) {
        const ya = Math.max(0, (b.curZ - b.d / 2 - p.z) / 2);
        const yb = Math.min(tall, (b.curZ + b.d / 2 - p.z) / 2);
        if (yb >= ya) {
          const lo = p.x - 1.2 - 0.5 * yb;
          const hi = p.x + (b.barrier ? 3.2 : 0.5) - 0.5 * ya;
          hide = hi >= b.curX - b.w / 2 && lo <= b.curX + b.w / 2;
        }
      }
      const now = b.fade || 0;
      const target = hide ? 1 : 0;
      if (now === target) continue;
      b.fade = now + Math.sign(target - now) * Math.min(Math.abs(target - now), dt * 6);
      if (!b.mats) {
        b.mats = [];
        b.mesh.traverse((o) => { if (o.material) b.mats.push(o.material); });
      }
      for (const m of b.mats) {
        m.transparent = b.fade > 0;
        m.depthWrite = b.fade <= 0;
        m.opacity = 1 - 0.72 * b.fade;
        m.alphaTest = b.fade > 0 ? 0.05 : 0.5;
      }
    }
  },

  /**
   * In the air, a ring marks the spot Pipo is heading for (gold on solid ground or a bounce
   * bubble, red with a cross for the water or a hazard), and a dotted line ties him to his
   * shadow straight below.
   */
  _updateDepthAids(dt) {
    const p = this.player;
    const air = !p.onGround && this.mode === 'playing';
    p.airT = air ? (p.airT || 0) + dt : 0;
    // (over open water the line runs down to his shadow on the sea)
    const ground = air ? this._groundBelow(p.x, p.y, p.z) ?? this.seaY ?? null : null;
    const height = ground == null ? 0 : p.y - ground;
    const dots = height > 0.7 ? Math.min(this.plumbDots.length, Math.floor((height - 0.4) / 0.5)) : 0;
    for (let i = 0; i < this.plumbDots.length; i++) {
      const dot = this.plumbDots[i];
      dot.visible = i < dots;
      if (dot.visible) dot.position.set(p.x, ground + 0.35 + i * 0.5, p.z);
    }

    const land = air && p.airT > 0.07 ? this._predictLanding() : null;
    const show = !!land && land.t > 0.1;
    this.landMarker.visible = show && !land.danger;
    this.missMarker.visible = show && land.danger;
    if (show) (land.danger ? this.missMarker : this.landMarker).position.set(land.x, land.y + 0.03, land.z);

    // The path there, as a dotted arc: it is what ties a point in the air to a point on the
    // ground in this view. Dots are spread evenly along it and stop short of the ring.
    const n = show ? land.n : 0;
    const every = Math.max(1, Math.ceil(n / this.arcDots.length));
    for (let i = 0; i < this.arcDots.length; i++) {
      const dot = this.arcDots[i];
      const k = (i + 1) * every - 1;
      dot.visible = k < n - 1;
      if (!dot.visible) continue;
      dot.userData.setDanger(land.danger);
      dot.position.set(this._arc[k * 3], this._arc[k * 3 + 1], this._arc[k * 3 + 2]);
    }

    // Lock-on: when the landing is a platform (anything small enough to miss), a frame snaps
    // shut on its corners. No frame means no landing there, whatever the view suggests.
    const tb = show && !land.danger ? land.block : null;
    const framed = !!tb && tb.w <= CONST.LOCK_MAX_SIZE && tb.d <= CONST.LOCK_MAX_SIZE;
    if (tb !== this._lockBlock) {
      this._lockBlock = tb;
      this._lockT = 0;
    } else {
      this._lockT += dt;
    }
    const open = Math.max(0, 0.5 - this._lockT * 5);
    for (let i = 0; i < 4; i++) {
      const c = this.lockCorners[i];
      c.visible = framed;
      if (!framed) continue;
      const sx = i % 2 ? 1 : -1;
      const sz = i >= 2 ? 1 : -1;
      c.position.set(
        tb.curX + sx * (tb.w / 2 - LOCK_INSET.x + open),
        tb.curY + tb.h / 2 + 0.03,
        tb.curZ + sz * (tb.d / 2 - LOCK_INSET.z + open),
      );
    }
  },

  /**
   * Where Pipo comes down if the stick and the jump button stay as they are: the same steps the
   * real movement takes, run ahead of time (moving platforms included). Null when the arc ends
   * in open air with nothing to mark.
   */
  _predictLanding() {
    const p = this.player;
    if (p.dashTimer > 0 || p.slamActive) return null;
    const mv = this.input.getMoveVector();
    const held = this.input.isHeld('jump');
    const maxSpd = this.getMoveSpeed();
    const ab = this.getEvo().abilities;
    const canGlide = ab.glide || this.hasPerk('feather_glide');
    const r = CONST.PLAYER_RADIUS;
    const reach = Math.max(maxSpd, Math.hypot(p.vx, p.vz)) * 2.6 + 3;
    const near = this._nearBlocks;
    const lifts = this._nearLifts;
    near.length = 0;
    lifts.length = 0;
    for (const b of this.blocks) {
      if (Math.abs(b.curX - p.x) > b.w / 2 + reach + (b.kind === 'moving' ? 6 : 0)) continue;
      if (b.kind !== 'hazard' && !this._isBlockSolid(b, false)) continue;
      near.push(b);
    }
    // Things that catch Pipo in mid-air and throw him on
    for (const pr of this.props) {
      if (pr.collected || Math.abs(pr.x - p.x) > reach) continue;
      if (((pr.type === 'bubble' || pr.type === 'boost_ring') && pr.cooldown <= 0) || pr.type === 'updraft' || pr.type === 'bounce') lifts.push(pr);
    }

    const out = this._land;
    const dt = 1 / 60;
    let { x, y, z, vx, vy, vz } = p;
    let launched = !!p.launched;
    let kickLock = p.kickLock || 0;
    let found = false;
    out.danger = false;
    out.block = null;
    out.n = 0;

    sim: for (let i = 0; i < 160; i++) {
      out.t = i * dt;
      if (i % 4 === 3 && out.n < 40) {
        this._arc[out.n * 3] = x;
        this._arc[out.n * 3 + 1] = y + 0.5;
        this._arc[out.n * 3 + 2] = z;
        out.n++;
      }
      // (the world runs on real time while Pipo's steps are on his own slower clock)
      for (const b of near) if (b.kind === 'moving') this._placeMover(b, b.moveT + (((i + 1) * dt) / CONST.PLAYER_PACE) * (b.speed || 2.2) * 0.45);

      if (kickLock > 0) {
        kickLock -= dt;
      } else if (mv.mag > 0.05) {
        const gapX = mv.x * maxSpd - vx;
        const gapZ = mv.z * maxSpd - vz;
        const gap = Math.hypot(gapX, gapZ);
        if (gap > 1e-4) {
          const step = Math.min(gap, Math.max(gap * dt * (CONST.AIR_ACCEL / maxSpd), CONST.AIR_ACCEL * dt));
          vx += (gapX / gap) * step;
          vz += (gapZ / gap) * step;
        }
      } else {
        const sp = Math.hypot(vx, vz);
        if (sp > 0.01) {
          const drop = Math.min(sp, 6.0 * dt);
          vx -= (vx / sp) * drop;
          vz -= (vz / sp) * drop;
        }
      }

      let grav = CONST.GRAVITY;
      if (vy <= 0) launched = false;
      if (vy > 0 && !held && !launched) grav *= 1.55;
      if (vy < 0 && canGlide && held) {
        grav *= 0.28;
        vy = Math.max(vy, -3.4);
      }
      vy = Math.max(-CONST.MAX_FALL, vy - grav * dt);

      // The near-miss nudge in depth, as in the real movement
      if (vy < 0) {
        for (const b of near) {
          if (b.barrier || b.kind === 'hazard') continue;
          const top = b.curY + b.h / 2;
          if (top > y + 0.05 || top < y - 2.2) continue;
          if (Math.abs(x - b.curX) > b.w / 2 + r * 0.5) continue;
          const dz = z - b.curZ;
          const miss = Math.abs(dz) - (b.d / 2 + r * 0.85);
          if (miss <= 0 || miss > 0.4) continue;
          const away = Math.sign(dz);
          if (mv.z * away > 0.3) continue;
          z -= away * Math.min(miss + 0.04, 2.6 * dt);
          break;
        }
      }

      const prevY = y;
      const startX = x;
      x += vx * dt;
      for (const b of near) {
        if (b.kind === 'hazard' || Math.abs(x - b.curX) > b.w / 2 + 0.6) continue;
        if (!this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - y <= 0.24 && vy <= 1) {
          y = top;
        } else if (!isDeck(b)) {
          const side = startX < b.curX ? -1 : 1;
          x = b.curX + side * (b.w / 2 + r);
          if (vx * side < 0) vx = 0;
        }
      }
      const startZ = z;
      z += vz * dt;
      for (const b of near) {
        if (b.kind === 'hazard' || Math.abs(x - b.curX) > b.w / 2 + 0.6) continue;
        if (!this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - y <= 0.24 && vy <= 1) {
          y = top;
        } else if (!isDeck(b)) {
          const side = b.side ? -b.side : startZ < b.curZ ? -1 : 1;
          z = b.curZ + side * (b.d / 2 + r);
          if (vz * side < 0) vz = 0;
        }
      }

      y += vy * dt;
      for (const b of near) {
        if (Math.abs(x - b.curX) > b.w / 2 + 0.6 || !this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (b.kind === 'hazard') {
          out.x = x; out.y = top; out.z = z; out.danger = true;
          found = true;
          break sim;
        }
        if (b.barrier) continue;
        if (vy <= 0 && prevY >= top - 0.35) {
          out.x = x; out.y = top; out.z = z;
          out.block = b;
          found = true;
          break sim;
        }
        if (!isDeck(b) && vy > 0 && prevY + CONST.PLAYER_HEIGHT <= b.curY - b.h / 2 + 0.35) {
          y = b.curY - b.h / 2 - CONST.PLAYER_HEIGHT;
          vy = 0;
        }
      }

      for (const pr of lifts) {
        const dx = x - pr.x;
        const dz = z - pr.z;
        const dy = y + 0.5 - pr.y;
        const hit = pr.type === 'bubble' ? Math.hypot(dx, dz * 0.75) < 1.25 && dy > -1.8 && dy < 1.4
          : pr.type === 'boost_ring' ? Math.hypot(dx, dy, dz) < 1.65
          : pr.type === 'bounce' ? Math.hypot(dx, dz) < 1.15 && Math.abs(y - pr.y) < 1.5 && vy <= 2
          : Math.hypot(dx, dz) < 1.25 && y > pr.y - 0.3 && y < pr.y + 5.6;
        if (hit) {
          out.x = pr.x; out.z = pr.z;
          out.y = pr.type === 'bubble' || pr.type === 'boost_ring' ? pr.y - 0.5 : pr.y;
          found = true;
          break sim;
        }
      }

      if (y < this.killY) {
        if (this.seaY != null) {
          out.x = x; out.y = this.seaY; out.z = z; out.danger = true;
          found = true;
        }
        break;
      }
    }
    for (const b of near) if (b.kind === 'moving') this._placeMover(b, b.moveT);
    return found ? out : null;
  },

  _updateDropShadow(shadow, x, y, z) {
    let bestY = this.seaY != null ? this.seaY : -999;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, false)) continue;
      const top = b.curY + b.h / 2;
      if (top <= y + 0.15 && Math.abs(x - b.curX) <= b.w / 2 + 0.1 && Math.abs(z - b.curZ) <= b.d / 2 + 0.1) {
        if (top > bestY) bestY = top;
      }
    }
    if (bestY > -500 && y >= bestY - 0.2) {
      shadow.visible = true;
      shadow.position.set(x, bestY + 0.03, z);
      // Shrinks in whole steps with height so the pixels stay crisp
      const dist = Math.max(0, y - bestY);
      shadow.scale.setScalar(dist > 3.2 ? 0.5 : dist > 1.2 ? 0.75 : 1);
    } else {
      shadow.visible = false;
    }
  },
};
