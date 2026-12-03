import './style.css';
import { InputManager } from './input.js';
import { AudioEngine } from './audio.js';
import { UIManager } from './ui.js';
import { Game3D } from './game3d.js';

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

  const btnInstall = document.getElementById('btn-install-app');
  const iosTip = document.getElementById('ios-install-tip');
  let deferredPrompt = null;

  if (!isStandalone) {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS && iosTip) iosTip.classList.remove('hidden');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      btnInstall?.classList.remove('hidden');
    });

    btnInstall?.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        const res = await deferredPrompt.userChoice;
        if (res?.outcome === 'accepted') btnInstall.classList.add('hidden');
      } catch {}
      deferredPrompt = null;
    });

    window.addEventListener('appinstalled', () => {
      btnInstall?.classList.add('hidden');
      iosTip?.classList.add('hidden');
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
