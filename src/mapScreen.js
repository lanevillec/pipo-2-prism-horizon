// The world map: one painted landscape climbing from Sunpetal Forest to the Prism Citadel, every
// realm not yet reached hidden under cloud. Each stage is a stop on a road; Pipo stands on one, the
// arrows or a tap move him, and Play (or Enter) goes in. The landscape is painted in pixel art
// (src/pixel/worldMap.js); the stops and names are page elements laid over it, so they stay sharp
// and can be tapped.
import { LEVELS } from './levels/index.js';
import { ELEMENTS } from './evolutions.js';
import { MAP, realmOf, realmOpen, stageOpen, hueCounts } from './world.js';
import { paintWorldMap, MAP_W as W, MAP_H as H } from './pixel/worldMap.js';
import { BOSSES } from './game/boss.js';
import { drawBlobAvatar } from './avatars.js';

// Where a realm's three stages sit around its centre: up the realm toward its guardian
const STOPS = [[-38, 16], [0, 2], [38, -14]];

const centre = (realm) => ({ x: Math.round(30 + (realm.x / 100) * 340), y: Math.round(H - 92 - (realm.layer - 1) * 158) });

/** Where a stage's stop is on the map. */
function stopAt(stage) {
  const realm = MAP[realmOf(stage)];
  const c = centre(realm);
  const [dx, dy] = STOPS.at(realm.stages.indexOf(stage));
  return { x: c.x + dx, y: c.y + dy };
}

/** A realm Pipo can reach is out of the clouds; the others stay hidden, built or not. */
const seenFrom = (cleared) => (key) => realmOpen(key, cleared);

/** Paints the landscape for the stages cleared so far. */
function paint(canvas, cleared) {
  const seen = seenFrom(cleared);
  const place = (stage) => ({ ...stopAt(stage), realm: realmOf(stage) });
  const roads = [];
  const stops = [];
  for (const key of Object.keys(MAP).filter(seen)) {
    const realm = MAP[key];
    realm.stages.forEach((stage, i) => {
      stops.push(place(stage));
      if (i > 0) roads.push({ from: place(realm.stages.at(i - 1)), to: place(stage), walked: cleared.includes(realm.stages.at(i - 1)) });
    });
    // From a beaten guardian, a road to each realm it opens; one into the clouds is a promise
    if (cleared.includes(realm.stages.at(-1))) {
      for (const to of realm.exits) {
        const toRealm = MAP[to];
        const entry = toRealm.stages.length ? place(toRealm.stages.at(0)) : { ...centre(toRealm), realm: to };
        roads.push({ from: place(realm.stages.at(-1)), to: entry, walked: seen(to) });
      }
    }
  }
  // The secret realms are not painted at all, not even as clouds: nothing gives them away
  const realms = Object.keys(MAP).filter((key) => !MAP[key].hidden).map((key) => ({ key, ...centre(MAP[key]) }));
  paintWorldMap(canvas, { realms, seen, stops, roads });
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
    // The landscape only changes when a stage is cleared
    const key = p.cleared.join();
    if (this.paintedFor !== key) {
      paint(this.el.canvas, p.cleared);
      this.paintedFor = key;
    }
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
    const shown = Object.keys(MAP).filter(seenFrom(cleared));
    for (const key of shown) {
      const realm = MAP[key];
      const c = centre(realm);
      const label = document.createElement('div');
      const beside = shown.some((other) => other !== key && MAP[other].layer === realm.layer);
      label.className = `map-realm-name ${beside ? 'beside' : ''}`;
      label.textContent = realm.name;
      label.dataset.x = c.x;
      label.dataset.y = c.y + 64;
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
    let s = vh / 300;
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
