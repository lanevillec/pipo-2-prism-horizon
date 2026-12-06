import './style.css';
import { InputManager } from './input.js';
import { AudioEngine } from './audio/engine.js';
import { UIManager } from './ui.js';
import { Game3D } from './game/game3d.js';

window.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('canvas-mount');
  const input = new InputManager();
  const audio = new AudioEngine();
  const ui = new UIManager();
  const game = new Game3D(mount, input, audio, ui);

  ui.bind(game);
  input.bindTouchControls(
    ui.el.joyZone,
    ui.el.joyBase,
    ui.el.joyKnob,
    [ui.el.tbtnJump, ui.el.tbtnPulse, ui.el.tbtnPower, ui.el.tbtnApex]
  );

  ui.showTitle(game.hasSave());

  // Expose for quick testing/inspection
  window.__PIPO2_GAME__ = game;

  // Dev server only: ?dev=<check> runs one of the checks in src/dev (see docs/testing.md)
  if (import.meta.env.DEV) {
    const check = new URLSearchParams(location.search).get('dev');
    if (check) import('./dev/harness.js').then((h) => h.run(game, check));
  }

  // Unlock Web Audio cleanly on first pointer/touch (iOS Safari + Android Chrome)
  const unlock = () => audio.init();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  // Auto-save & clear inputs when tab hides
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      input.clearAll();
      if (game.mode !== 'title') game.saveGame();
    } else {
      audio.init();
    }
  });
  window.addEventListener('pagehide', () => {
    if (game.mode !== 'title') game.saveGame();
  });

  // PWA Service Worker + Install App button / iOS Home Screen tip
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  const isStandalone =
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // "Add to Home Screen": the game still runs in the browser, but from its own icon, fullscreen
  const btnInstall = document.getElementById('btn-install-app');
  const installCard = document.getElementById('install-card');
  const steps = document.getElementById('install-steps');
  const stepsList = document.getElementById('install-steps-list');
  let deferredPrompt = null;

  if (!isStandalone && btnInstall && installCard && steps) {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const showCard = (on) => {
      installCard.classList.toggle('hidden', !on);
      installCard.parentElement.classList.toggle('has-install', on);
    };

    // Phones always get the card. Where the browser can install on request it does; where it
    // cannot (Safari, Firefox, in-app browsers), the button shows how to do it by hand.
    if (isTouchDevice) showCard(true);
    else {
      document.getElementById('install-card-title').textContent = 'Install Pipo 2 as an app';
      btnInstall.textContent = 'Install';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showCard(true);
    });

    const showSteps = () => {
      const lines = isIOS
        ? ['Tap the <b>Share</b> button (the square with an arrow) in the browser toolbar.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.']
        : ['Open the browser menu (<b>⋮</b> or <b>☰</b>).', 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Confirm with <b>Add</b> or <b>Install</b>.'];
      stepsList.innerHTML = lines.map((l) => `<li>${l}</li>`).join('');
      steps.classList.remove('hidden');
    };

    btnInstall.addEventListener('click', async () => {
      if (!deferredPrompt) {
        showSteps();
        return;
      }
      deferredPrompt.prompt();
      try {
        const res = await deferredPrompt.userChoice;
        if (res?.outcome === 'accepted') showCard(false);
      } catch {}
      deferredPrompt = null;
    });
    document.getElementById('btn-install-close')?.addEventListener('click', () => steps.classList.add('hidden'));

    window.addEventListener('appinstalled', () => {
      showCard(false);
      steps.classList.add('hidden');
    });
  }

  // Smooth 60fps RAF loop
  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000;
    last = now;
    game.update(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});
