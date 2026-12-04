// Unified Desktop Keyboard + 3D Mobile Virtual Thumbstick & Multi-Touch Input
export class InputManager {
  constructor() {
    this.keys = {};
    this.justPressed = {};
    this.actionHeld = { jump: false, pulse: false, power: false, apex: false };
    this.actionJustPressed = { jump: false, pulse: false, power: false, apex: false };

    // Analog movement vector in camera-relative XZ plane (-1..1)
    this.joyX = 0;
    this.joyZ = 0;
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyMaxRadius = 42;

    this.activeActionPointers = new Map(); // pointerId -> { action, btn }
    this.onGlobalKey = null;

    this._bindKeyboard();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      const wasDown = !!this.keys[e.code];
      this.keys[e.code] = true;
      if (!wasDown) {
        this.justPressed[e.code] = true;
        this._syncKeyToAction(e.code, true);
        if (this.onGlobalKey) this.onGlobalKey(e.code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      this._syncKeyToAction(e.code, false);
    });

    window.addEventListener('blur', () => this.clearAll());
  }

  _syncKeyToAction(code, isDown) {
    const map = {
      Space: 'jump',
      KeyJ: 'pulse',
      KeyZ: 'pulse',
      KeyK: 'power',
      KeyX: 'power',
      ShiftLeft: 'power',
      ShiftRight: 'power',
      KeyL: 'apex',
      KeyC: 'apex',
    };
    const act = map[code];
    if (!act) return;
    if (isDown) {
      this.actionJustPressed[act] = true;
      this.actionHeld[act] = true;
    } else {
      this._recomputeActionHeld(act);
    }
  }

  _recomputeActionHeld(act) {
    const k = this.keys;
    let held = false;
    if (act === 'jump') held = !!k.Space;
    else if (act === 'pulse') held = !!(k.KeyJ || k.KeyZ);
    else if (act === 'power') held = !!(k.KeyK || k.KeyX || k.ShiftLeft || k.ShiftRight);
    else if (act === 'apex') held = !!(k.KeyL || k.KeyC);

    if (!held) {
      for (const entry of this.activeActionPointers.values()) {
        if (entry.action === act) {
          held = true;
          break;
        }
      }
    }
    this.actionHeld[act] = held;
  }

  bindTouchControls(joyZone, joyBase, joyKnob, actionButtons) {
    const vibe = (ms) => {
      try {
        if (navigator.vibrate) navigator.vibrate(ms);
      } catch {}
    };

    const updateStick = (clientX, clientY) => {
      const dx = clientX - this.joyOriginX;
      const dy = clientY - this.joyOriginY;
      const dist = Math.hypot(dx, dy);
      const maxR = this.joyMaxRadius;
      const clamped = Math.min(dist, maxR);
      const nx = dist > 0.001 ? (dx / dist) * (clamped / maxR) : 0;
      const ny = dist > 0.001 ? (dy / dist) * (clamped / maxR) : 0;

      // A small dead zone, then a curve that keeps the inner half of the throw for walking and
      // small corrections; a run needs the thumb most of the way out
      const mag = Math.hypot(nx, ny);
      if (mag < 0.1) {
        this.joyX = 0;
        this.joyZ = 0;
      } else {
        const scaled = Math.min(1, (mag - 0.1) / 0.75) ** 1.4;
        this.joyX = (nx / mag) * scaled;
        this.joyZ = (ny / mag) * scaled;
      }

      if (joyKnob) {
        joyKnob.style.transform = `translate(${(nx * maxR).toFixed(1)}px, ${(ny * maxR).toFixed(1)}px)`;
      }
    };

    const resetStick = () => {
      this.joyPointerId = null;
      this.joyX = 0;
      this.joyZ = 0;
      if (joyBase) {
        joyBase.classList.remove('active');
        joyBase.style.transform = 'translate(0px, 0px)';
      }
      if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    };

    if (joyZone && joyBase) {
      joyZone.addEventListener('pointerdown', (e) => {
        if (this.joyPointerId !== null) return;
        e.preventDefault();
        this.joyPointerId = e.pointerId;
        // The stick stays put: a touch anywhere in the zone steers from the stick's centre, so a
        // thumb that lands a little off is already moving that way instead of re-centring
        const restRect = joyBase.getBoundingClientRect();
        this.joyOriginX = restRect.left + restRect.width / 2;
        this.joyOriginY = restRect.top + restRect.height / 2;
        this.joyMaxRadius = Math.max(34, restRect.width * 0.4);
        joyBase.classList.add('active');
        try { joyZone.setPointerCapture(e.pointerId); } catch {}
        updateStick(e.clientX, e.clientY);
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        updateStick(e.clientX, e.clientY);
      });

      const endStick = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        resetStick();
      };
      joyZone.addEventListener('pointerup', endStick);
      joyZone.addEventListener('pointercancel', endStick);
    }

    const releaseActionPointer = (pointerId) => {
      const entry = this.activeActionPointers.get(pointerId);
      if (!entry) return;
      this.activeActionPointers.delete(pointerId);
      entry.btn.classList.remove('pressed');
      this._recomputeActionHeld(entry.action);
    };

    for (const btn of actionButtons) {
      if (!btn) continue;
      const action = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        this.activeActionPointers.set(e.pointerId, { action, btn });
        btn.classList.add('pressed');
        this.actionHeld[action] = true;
        this.actionJustPressed[action] = true;
        vibe(action === 'jump' ? 10 : 14);
      });

      const onUp = (e) => {
        e.preventDefault();
        releaseActionPointer(e.pointerId);
      };
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onUp);
    }
  }

  getMoveVector() {
    let x = this.joyX;
    let z = this.joyZ;

    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyW || this.keys.ArrowUp) z -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) z += 1;

    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z, mag: Math.min(1, len) };
  }

  getCameraNudge() {
    let n = 0;
    if (this.keys.KeyQ) n -= 1;
    if (this.keys.KeyO) n += 1;
    return n;
  }

  consumeAction(action) {
    const v = !!this.actionJustPressed[action];
    this.actionJustPressed[action] = false;
    return v;
  }

  isHeld(action) {
    return !!this.actionHeld[action];
  }

  endFrame() {
    this.justPressed = {};
    this.actionJustPressed.jump = false;
    this.actionJustPressed.pulse = false;
    this.actionJustPressed.power = false;
    this.actionJustPressed.apex = false;
  }

  clearAll() {
    for (const k of Object.keys(this.keys)) this.keys[k] = false;
    this.justPressed = {};
    this.joyX = 0;
    this.joyZ = 0;
    this.joyPointerId = null;
    for (const entry of this.activeActionPointers.values()) {
      entry.btn.classList.remove('pressed');
    }
    this.activeActionPointers.clear();
    this.actionHeld = { jump: false, pulse: false, power: false, apex: false };
    this.actionJustPressed = { jump: false, pulse: false, power: false, apex: false };
    const base = document.getElementById('joystick-base');
    const knob = document.getElementById('joystick-knob');
    if (base) base.classList.remove('active');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  }
}
