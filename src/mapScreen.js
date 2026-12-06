// The world map: realms as islands climbing from Sunpetal Forest to the Prism Citadel, each stage
// a stop on a dotted path. Pipo stands on one stop; the arrows or a tap move him, and Play (or
// Enter) goes in. The islands are painted once in pixel art on a canvas; the stops and names are
// page elements laid over it, so they stay sharp and can be tapped.
import { LEVELS } from './levels/index.js';
import { ELEMENTS } from './evolutions.js';
import { MAP, realmOf, realmOpen, stageOpen, hueCounts } from './world.js';
import { REALM_ART } from './pixel/palette.js';
import { BOSSES } from './game/boss.js';
import { drawBlobAvatar } from './avatars.js';

// The map in its own pixels; it is scaled up whole to the screen
const W = 320;
const H = 640;
// Where a realm's three stages sit around its centre: up the island toward its guardian
const STOPS = [[-28, 12], [0, 2], [28, -10]];
// The sea darkens from a bright lagoon at the start to violet dusk at the summit
const SEA = ['#3b2a7a', '#3a3f9a', '#2d5bb8', '#2474c4', '#1f8acb', '#2a9cd8'];
const UNCHARTED = { tileTop: '#6c7896', tileTopHi: '#8f9bb8', tileMain: '#46506a', tileDark: '#323a50' };

const centre = (realm) => ({ x: Math.round(24 + (realm.x / 100) * 272), y: Math.round(H - 64 - (realm.layer - 1) * 126) });
const shown = (key) => !MAP[key].hidden;

/** Where a stage's stop is on the map. */
function stopAt(stage) {
  const realm = MAP[realmOf(stage)];
  const c = centre(realm);
  const [dx, dy] = STOPS.at(realm.stages.indexOf(stage));
  return { x: c.x + dx, y: c.y + dy };
}

/** A realm with no stages yet is drawn where it will be, as an uncharted island; its centre stands in for its first stop. */
const entryOf = (key) => (MAP[key].stages.length ? stopAt(MAP[key].stages.at(0)) : centre(MAP[key]));
const exitOf = (key) => (MAP[key].stages.length ? stopAt(MAP[key].stages.at(-1)) : centre(MAP[key]));

/** A little seeded noise, so the islands' coasts are ragged but the same every time. */
const noise = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function paint(canvas, cleared) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const put = (x, y, rgb) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    img.data[i] = rgb[0];
    img.data[i + 1] = rgb[1];
    img.data[i + 2] = rgb[2];
    img.data[i + 3] = 255;
  };

  // The sea, in dithered bands, with a scatter of glints
  const sea = SEA.map(hex);
  for (let y = 0; y < H; y++) {
    const f = (y / H) * (sea.length - 1);
    const band = Math.floor(f);
    const frac = f - band;
    for (let x = 0; x < W; x++) {
      const next = frac > 0.66 || (frac > 0.33 && (x + y) % 2 === 0);
      put(x, y, sea.at(Math.min(sea.length - 1, band + (next ? 1 : 0))));
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(noise(i) * W);
    const y = Math.floor(noise(i + 900) * H);
    put(x, y, [214, 236, 255]);
    if (i % 3 === 0) put(x + 1, y, [140, 190, 240]);
  }

  // The islands: an earth rim under a turf top, coloured as the realm, grey while uncharted
  Object.keys(MAP).filter(shown).forEach((key, n) => {
    const realm = MAP[key];
    const art = realm.stages.length ? REALM_ART[key] : UNCHARTED;
    const { x: cx, y: cy } = centre(realm);
    const rx = 44;
    const ry = 26;
    const inside = (dx, dy) => {
      const a = Math.atan2(dy, dx);
      const wobble = 1 + 0.1 * Math.sin(a * 3 + n * 1.7) + 0.06 * Math.sin(a * 7 + n);
      return (dx / rx) ** 2 + (dy / ry) ** 2 < wobble * wobble;
    };
    const [main, dark, top, topHi] = [art.tileMain, art.tileDark, art.tileTop, art.tileTopHi].map(hex);
    for (let dy = -ry - 4; dy <= ry + 12; dy++) {
      for (let dx = -rx - 6; dx <= rx + 6; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (inside(dx, dy)) {
          // Lit from the top left
          const lit = dx / rx + dy / ry < -0.9 && (x + y) % 2 === 0;
          put(x, y, lit ? topHi : top);
        } else if (inside(dx, dy - 7)) {
          put(x, y, dy > ry + 2 || (x + y) % 3 === 0 ? dark : main);
        }
      }
    }
    // Tufts on the turf
    for (let i = 0; i < 14; i++) {
      const dx = Math.round((noise(n * 31 + i) - 0.5) * rx * 1.6);
      const dy = Math.round((noise(n * 57 + i) - 0.5) * ry * 1.4);
      if (inside(dx, dy) && inside(dx, dy + 3)) {
        put(cx + dx, cy + dy, topHi);
        put(cx + dx + 1, cy + dy - 1, topHi);
      }
    }
  });

  // The paths: from stop to stop in a realm, and from a guardian to the realms it opens
  const dots = (a, b, rgb) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 6; d < len - 5; d += 5) {
      const x = Math.round(a.x + ((b.x - a.x) * d) / len);
      const y = Math.round(a.y + ((b.y - a.y) * d) / len);
      put(x, y, rgb);
      put(x + 1, y, rgb);
      put(x, y + 1, rgb);
      put(x + 1, y + 1, rgb);
    }
  };
  const bright = [255, 240, 176];
  const dim = [150, 160, 196];
  for (const key of Object.keys(MAP).filter(shown)) {
    const realm = MAP[key];
    realm.stages.slice(1).forEach((stage, i) => {
      dots(stopAt(realm.stages.at(i)), stopAt(stage), cleared.includes(realm.stages.at(i)) ? bright : dim);
    });
    // An exit is lit once its guardian is beaten and the realm it leads to is built
    const beaten = realm.stages.length > 0 && cleared.includes(realm.stages.at(-1));
    for (const to of realm.exits.filter(shown)) dots(exitOf(key), entryOf(to), beaten && realmOpen(to, cleared) ? bright : dim);
  }

  ctx.putImageData(img, 0, 0);
}

export class MapScreen {
  constructor(game) {
    this.game = game;
    const id = (name) => document.getElementById(name);
    this.el = {
      screen: id('map-screen'),
      scroll: id('map-scroll'),
      world: id('map-world'),
      canvas: id('map-canvas'),
      marks: id('map-marks'),
      pipo: id('map-pipo'),
      avatar: id('map-avatar'),
      formName: id('map-form-name'),
      hues: id('map-hues'),
      stageName: id('map-stage-name'),
      stageInfo: id('map-stage-info'),
      play: id('btn-map-play'),
      banner: id('map-banner'),
    };
    this.selected = 0;
    this.el.play.addEventListener('click', () => this._play());
    id('btn-map-title').addEventListener('click', () => game.returnToTitle());
    id('btn-map-pipo').addEventListener('click', () => game.openEvoModal());
    window.addEventListener('resize', () => this.visible && this._layout());
    window.addEventListener('keydown', (e) => {
      if (!this.visible || this.game.mode !== 'map') return;
      const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
      if (dir) {
        e.preventDefault();
        this._step(dir);
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') {
        e.preventDefault();
        this._play();
      }
    });
  }

  /** Shows the map with Pipo on his current stage; `changed` announces his new form. */
  show(changed) {
    const p = this.game.progress;
    this.visible = true;
    this.el.screen.classList.remove('hidden');
    paint(this.el.canvas, p.cleared);
    this._buildMarks();
    this._layout();
    this._select(this._reachable(p.currentStage) ? p.currentStage : 0);
    this._showPipo();
    if (changed) {
      const form = this.game.getEvo();
      this.el.banner.textContent = `Pipo became ${form.name}!`;
      this.el.banner.classList.remove('hidden');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => this.el.banner.classList.add('hidden'), 4200);
      this.game.audio.play('evolve');
    }
  }

  hide() {
    this.visible = false;
    this.el.screen.classList.add('hidden');
    this.el.banner.classList.add('hidden');
  }

  _reachable(stage) {
    const { cleared } = this.game.progress;
    return cleared.includes(stage) || stageOpen(stage, cleared);
  }

  /** The stops and the realm names, as buttons and labels over the painting. */
  _buildMarks() {
    const { cleared } = this.game.progress;
    this.el.marks.innerHTML = '';
    for (const key of Object.keys(MAP).filter(shown)) {
      const realm = MAP[key];
      const c = centre(realm);
      const label = document.createElement('div');
      label.className = `map-realm-name ${realm.stages.length ? '' : 'uncharted'}`;
      label.textContent = realm.name;
      if (!realm.stages.length) label.title = 'Uncharted: still to come';
      label.dataset.x = c.x;
      label.dataset.y = c.y + 34;
      this.el.marks.appendChild(label);
      realm.stages.forEach((stage, i) => {
        const { hue, boss } = LEVELS[stage];
        const stop = stopAt(stage);
        const btn = document.createElement('button');
        const done = cleared.includes(stage);
        btn.className = `map-stop ${done ? 'cleared' : ''} ${this._reachable(stage) ? '' : 'locked'} ${boss ? 'guardian' : ''}`;
        btn.style.setProperty('--hue', hue ? ELEMENTS[hue].c : '#ffd452');
        btn.textContent = boss ? '♛' : done ? '★' : String(i + 1);
        btn.setAttribute('aria-label', LEVELS[stage].name);
        btn.dataset.x = stop.x;
        btn.dataset.y = stop.y;
        btn.dataset.stage = stage;
        btn.addEventListener('click', () => {
          if (!this._reachable(stage)) return;
          if (this.selected === stage) this._play();
          else this._select(stage);
        });
        this.el.marks.appendChild(btn);
      });
    }
  }

  /** Fits the map to the screen: tall enough to show about two realms, never wider than the screen. */
  _layout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let s = vh / 250;
    if (W * s > vw - 16) s = (vw - 16) / W;
    this.scale = s;
    // The stops, names and Pipo grow with the map (see --s in style.css)
    this.el.world.style.setProperty('--s', s);
    Object.assign(this.el.world.style, { width: `${W * s}px`, height: `${H * s}px` });
    Object.assign(this.el.canvas.style, { width: `${W * s}px`, height: `${H * s}px` });
    for (const mark of this.el.marks.children) {
      mark.style.left = `${mark.dataset.x * s}px`;
      mark.style.top = `${mark.dataset.y * s}px`;
    }
    this._placePipo();
  }

  _select(stage) {
    this.selected = stage;
    const p = this.game.progress;
    p.currentStage = stage;
    for (const btn of this.el.marks.querySelectorAll('.map-stop')) btn.classList.toggle('selected', Number(btn.dataset.stage) === stage);
    const lvl = LEVELS[stage];
    const shards = lvl.entities.filter((e) => e.type === 'shard').length;
    const found = Object.keys(p.foundShards).filter((k) => k.startsWith(`${stage}:`)).length;
    const parts = [MAP[realmOf(stage)].name];
    if (lvl.hue) parts.push(p.cleared.includes(stage) ? `${ELEMENTS[lvl.hue].name} essence taken` : `Gives a ${ELEMENTS[lvl.hue].name} essence`);
    if (lvl.boss) parts.push(`Guardian: ${BOSSES[lvl.boss.kind].name || 'Vex'}`);
    parts.push(`Shards ${found}/${shards}`);
    this.el.stageName.textContent = lvl.name;
    this.el.stageInfo.textContent = parts.join(' · ');
    this._placePipo();
    // Keep the stop in view
    const { y } = stopAt(stage);
    this.el.scroll.scrollTo({ top: this.el.world.offsetTop + y * this.scale - this.el.scroll.clientHeight / 2, behavior: 'smooth' });
  }

  _placePipo() {
    const { x, y } = stopAt(this.selected);
    this.el.pipo.style.left = `${x * this.scale}px`;
    this.el.pipo.style.top = `${(y - 6) * this.scale}px`;
  }

  /** Pipo's form and hues at the top of the map. */
  _showPipo() {
    const form = this.game.getEvo();
    drawBlobAvatar(this.el.avatar, form, false);
    drawBlobAvatar(this.el.pipo, form, false);
    this.el.formName.textContent = form.name;
    const counts = hueCounts(this.game.progress.cleared);
    this.el.hues.innerHTML = Object.entries(counts)
      .map(([hue, n]) => `<span class="map-hue" style="--hue:${ELEMENTS[hue].c}">${ELEMENTS[hue].name} ${n}</span>`)
      .join('');
  }

  /** Moves to the nearest open stop in a direction. */
  _step([dx, dy]) {
    const from = stopAt(this.selected);
    let best = null;
    let bestCost = Infinity;
    for (const lvl of LEVELS) {
      if (lvl.id === this.selected || !this._reachable(lvl.id)) continue;
      const to = stopAt(lvl.id);
      const vx = to.x - from.x;
      const vy = to.y - from.y;
      const dist = Math.hypot(vx, vy);
      const along = (vx * dx + vy * dy) / dist;
      if (along < 0.3) continue;
      const cost = dist * (2 - along);
      if (cost < bestCost) {
        bestCost = cost;
        best = lvl.id;
      }
    }
    if (best !== null) {
      this._select(best);
      this.game.audio.play('blip');
    }
  }

  _play() {
    if (this._reachable(this.selected)) this.game.playStage(this.selected);
  }
}
