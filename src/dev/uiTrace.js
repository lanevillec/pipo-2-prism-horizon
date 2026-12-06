// Dev tool: a record of how the interface is styled, for proving that a change to the stylesheet
// or the markup changed nothing.
//
// It puts the game in a fixed state, opens every screen in turn (title, play, dialogue, the four
// evolve tabs, pause, victory; with touch controls on and off) and notes, for every element on
// it, its text, its box and the value of every style property the stylesheet sets anywhere.
// Record before the change, compare after: each difference is listed by element and property.
// What it cannot see: :hover, :active and :focus styles, and media queries that do not match the
// window. Record and compare at each window size that matters (see docs/testing.md).

const LINES = [
  { speaker: 'vex', name: 'Vex', title: 'Rival', text: 'A line of dialogue [J], long enough to wrap onto a second row on a narrow phone.' },
];

/** The fixed state every snapshot is taken in. */
function stage(game) {
  const g = game;
  g.progress = g._createFreshProgress();
  // Realms 1 and 2 cleared and the glacier begun: water leads, bloom partners, tier 3, two skills
  Object.assign(g.progress, { cleared: [0, 1, 2, 3, 4, 5, 6], level: 12, dewdrops: 345, shards: 9, totalShards: 13, playSeconds: 754 });
  g.progress.foundShards = { '0:3': 1, '4:1': 1 };
  g.progress.upgrades.vitality = 2;
  g.progress.tierPerks[1] = 'swift_dew';
  g._followHues();
  g.time = 0;
  g._rebuildPlayerRig();
  g.loadStage(4, false);
  g.altarUntil = Infinity;
  g.player.hp = 2;
}

/** Each screen: its name, how to open it, and the elements that belong to it. */
function screens(game) {
  const g = game;
  const ui = g.ui;
  const real = Object.getPrototypeOf(ui);
  const show = (id) => document.getElementById(id).classList.remove('hidden');
  const tab = (name) => () => {
    g.closeModals();
    g.openEvoModal();
    ui.activeTab = name;
    ui._syncActiveTabDom();
    ui.renderEvoModal();
  };
  return [
    // (the install offer arrives from the browser whenever it likes, so it is pinned on)
    ['title', () => {
      ui.showTitle(true);
      show('install-card');
      show('install-steps');
      document.querySelector('.title-card').classList.add('has-install');
    }, ['#title-screen']],
    ['play', () => {
      g.mode = 'playing';
      ui.showPlaying();
      ui.updateHud();
      real.showToast.call(ui, 'A toast with a key hint [K/X]');
      delete g.spawnPopup;
      g.spawnPopup(g.player.x, g.player.y + 1, g.player.z, '+5 Dew');
      ['boss-hud', 'touch-controls', 'rotate-banner'].forEach(show);
      document.querySelector('.joystick-base').classList.add('active');
      document.querySelector('.touch-btn').classList.add('pressed');
    }, ['#hud', '#boss-hud', '#toast-banner', '#touch-controls', '#rotate-banner', '#popup-layer', '#stage-wipe']],
    ['dialogue', () => {
      real.startDialogue.call(ui, LINES, () => {});
      clearInterval(ui.dialogue.timer);
      ui.dialogue.timer = null;
      ui.el.dialogueText.textContent = LINES[0].text;
    }, ['#dialogue-overlay']],
    ['map', () => { g.closeModals(); g.openMap(); }, ['#map-screen']],
    ['evolve: hues', () => { ui.hideMap(); tab('hues')(); }, ['#evo-modal']],
    ['evolve: perks', tab('perks'), ['#evo-modal']],
    ['evolve: stats', tab('stats'), ['#evo-modal']],
    ['evolve: rival', tab('rival'), ['#evo-modal']],
    ['pause', () => { g.closeModals(); g.togglePauseModal(); }, ['#pause-modal']],
    ['victory', () => { g.closeModals(); ui.showVictory(); }, ['#victory-modal']],
  ];
}

/** Every longhand property that some rule in the page's stylesheets sets. */
function styledProperties() {
  const names = new Set();
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules) visit(rule.cssRules);
      if (rule.style) for (let i = 0; i < rule.style.length; i++) if (!rule.style[i].startsWith('--')) names.add(rule.style[i]);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet.cssRules);
  return [...names].sort();
}

function describe(el, props) {
  const out = {};
  const box = el.getBoundingClientRect();
  out.box = [box.x, box.y, box.width, box.height].map((v) => Math.round(v * 10) / 10).join(' ');
  out.text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('|');
  for (const [tag, pseudo] of [['', null], ['::before ', '::before'], ['::after ', '::after']]) {
    const cs = getComputedStyle(el, pseudo);
    if (pseudo && cs.content === 'none') continue;
    for (const p of props) out[tag + p] = cs.getPropertyValue(p);
  }
  return out;
}

/** Where an element sits: `#hud > div.hud-left[0] > ...`, the same from one run to the next. */
function pathOf(el, root) {
  const parts = [];
  for (let n = el; n !== root; n = n.parentElement) {
    parts.unshift(`${n.tagName.toLowerCase()}${n.id ? '#' + n.id : ''}${n.className && n.className.baseVal === undefined ? '.' + [...n.classList].join('.') : ''}[${[...n.parentElement.children].indexOf(n)}]`);
  }
  return parts.join(' > ');
}

/** Takes the snapshot: `{ props, screens: { name: { path: { property: value } } } }`. */
export function traceUi(game, props = styledProperties()) {
  const g = game;
  const ui = g.ui;
  const keepPref = ui.touchPref;
  const out = { props, screens: {} };
  for (const touch of ['on', 'off']) {
    ui.touchPref = touch;
    stage(g);
    for (const [name, open, roots] of screens(g)) {
      open();
      // Nothing may be caught mid-fade: transitions jump to their end, loops rewind and hold
      for (const a of document.getAnimations()) {
        if (a.effect && a.effect.getComputedTiming().iterations === Infinity) { a.currentTime = 0; a.pause(); } else a.finish();
      }
      const shot = {};
      for (const sel of roots) {
        const root = document.querySelector(sel);
        shot[sel] = describe(root, props);
        for (const el of root.querySelectorAll('*')) shot[`${sel} > ${pathOf(el, root)}`] = describe(el, props);
      }
      out.screens[`${name} (touch ${touch})`] = shot;
    }
    g.closeModals();
    ui.el.victoryModal.classList.add('hidden');
    ui.skipDialogue();
  }
  ui.touchPref = keepPref;
  return out;
}

/** The differences between two snapshots, as lines of text. */
export function compareUi(before, now) {
  const lines = [];
  for (const name of Object.keys(before.screens)) {
    const a = before.screens[name];
    const b = now.screens[name] || {};
    for (const path of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!a[path] || !b[path]) { lines.push(`${name}: ${path} ${a[path] ? 'is gone' : 'is new'}`); continue; }
      for (const key of Object.keys(a[path])) {
        if (a[path][key] !== b[path][key]) lines.push(`${name}: ${path} { ${key}: ${a[path][key]} -> ${b[path][key]} }`);
      }
    }
  }
  return lines;
}

// A snapshot is a few megabytes, too big for localStorage, so records are kept in the browser's
// cache storage, one per window size.
const recordUrl = () => `/pipo2-dev-ui-record-${innerWidth}x${innerHeight}`;

export async function saveUiRecord(shot) {
  const cache = await caches.open('pipo2-dev');
  await cache.put(recordUrl(), new Response(JSON.stringify(shot)));
}

export async function loadUiRecord() {
  const cache = await caches.open('pipo2-dev');
  const hit = await cache.match(recordUrl());
  return hit ? hit.json() : null;
}
