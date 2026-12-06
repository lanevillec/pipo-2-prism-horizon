// The world map, composed by hand in pixel art. Each realm is a raised piece of land on a calm sea
// (a cliff side under a lit top, like the stage islands themselves), drawn as a designed scene:
// its shape, its water, its centrepiece buildings and its groves are placed one by one below, all
// as offsets from the realm's centre on the map. Realms Pipo cannot reach yet lie under clouds.
//
// Order of painting: the sea; each realm's land and water; the roads (bridges where they cross
// water or lava); the stops' plazas; the scenery, back to front; the clouds; a vignette.

export const MAP_W = 400;
export const MAP_H = 800;

const hash = (x, y, seed) => {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const C = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rgb(v)]));

// --- The canvas the scene is painted into --------------------------------------------------------
function makeCanvas() {
  const data = new Uint8ClampedArray(MAP_W * MAP_H * 4);
  // What lies under each pixel: 0 sea, 1 land, 2 water on land, 3 lava; roads read it to bridge
  const ground = new Uint8Array(MAP_W * MAP_H);
  // Pixels the roads and stops use, which scenery keeps clear of
  const keep = new Uint8Array(MAP_W * MAP_H);
  // Which realm's land or water a pixel is (index + 1; 0 for open sea), so clouds can spare it
  const owner = new Uint8Array(MAP_W * MAP_H);
  const inside = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  const px = (x, y, c) => {
    if (!inside(x, y)) return;
    const i = (y * MAP_W + x) * 4;
    data[i] = c[0];
    data[i + 1] = c[1];
    data[i + 2] = c[2];
    data[i + 3] = 255;
  };
  const rect = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(Math.round(x + i), Math.round(y + j), c);
  };
  const disc = (cx, cy, r, c) => {
    // A row at a time: the span of each row is worked out once
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= MAP_H) continue;
      const half = Math.floor(Math.sqrt(r * r + r * 0.6 - dy * dy));
      for (let x = Math.max(0, cx - half); x <= Math.min(MAP_W - 1, cx + half); x++) {
        const i = (y * MAP_W + x) * 4;
        data[i] = c[0];
        data[i + 1] = c[1];
        data[i + 2] = c[2];
        data[i + 3] = 255;
      }
    }
  };
  // The realm being painted: land, water and isles mark their pixels as its
  const mark = (x, y, kind) => {
    if (!inside(x, y)) return;
    ground[y * MAP_W + x] = kind;
    owner[y * MAP_W + x] = cv.realm + 1;
  };
  const cv = { data, ground, keep, owner, inside, px, rect, disc, mark, realm: -1 };
  return cv;
}

/**
 * The pixels inside a polygon (points as [x, y]), its edge roughened a pixel or two the same way
 * every time: `has(x, y)` tests one, `each(fn)` visits them all.
 */
function polygon(points, rough = 1.5) {
  const pts = [];
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 6));
    for (let s = 0; s < steps; s++) {
      const x = x1 + ((x2 - x1) * s) / steps;
      const y = y1 + ((y2 - y1) * s) / steps;
      const j = s === 0 ? 0 : rough;
      pts.push([x + (hash(Math.round(x), Math.round(y), 3) - 0.5) * 2 * j, y + (hash(Math.round(x), Math.round(y), 4) - 0.5) * 2 * j]);
    }
  });
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const bx = Math.floor(Math.min(...xs)) - 1;
  const by = Math.floor(Math.min(...ys)) - 1;
  const bw = Math.ceil(Math.max(...xs)) - bx + 2;
  const bh = Math.ceil(Math.max(...ys)) - by + 2;
  const mask = new Uint8Array(bw * bh);
  for (let y = by; y < by + bh; y++) {
    // Even-odd scanline: where the outline crosses this row, in order
    const cross = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) cross.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
    }
    cross.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cross.length; k += 2) {
      for (let x = Math.ceil(cross[k] - 0.5); x <= Math.floor(cross[k + 1] - 0.5); x++) mask[(y - by) * bw + x - bx] = 1;
    }
  }
  const has = (x, y) => x >= bx && y >= by && x < bx + bw && y < by + bh && mask[(y - by) * bw + x - bx] === 1;
  const each = (fn) => {
    for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) if (mask[(y - by) * bw + x - bx]) fn(x, y);
  };
  return { has, each };
}

/**
 * A raised piece of land: a cliff side `depth` pixels deep, a top lit along its upper edge and
 * shaded along its lower, a dark outline round the whole, a scatter of grain.
 */
function land(cv, points, pal, depth = 7) {
  const side = points.map(([x, y]) => [x, y + depth]);
  const sideShape = polygon(side);
  const topShape = polygon(points);
  const isSide = sideShape.has;
  const isTop = topShape.has;
  const solid = (x, y) => isTop(x, y) || isSide(x, y);
  sideShape.each((x, y) => {
    if (isTop(x, y)) return;
    cv.px(x, y, (y + Math.floor(x / 3)) % 4 === 0 || !isSide(x, y + 2) ? pal.sideLo : pal.side);
    cv.mark(x, y, 1);
  });
  topShape.each((x, y) => {
    const n = hash(x, y, 7);
    let c = pal.top;
    if (!isTop(x, y - 2)) c = pal.topHi;
    else if (!isTop(x, y + 2)) c = pal.topLo;
    else if (n < 0.015) c = pal.topHi;
    else if (n < 0.03) c = pal.topLo;
    cv.px(x, y, c);
    cv.mark(x, y, 1);
  });
  // The outline: solid pixels with open sea beside them
  const xs = points.map((p) => p[0]);
  const x0 = Math.floor(Math.min(...xs)) - 3;
  const x1 = Math.ceil(Math.max(...xs)) + 3;
  const y0 = Math.floor(Math.min(...points.map((p) => p[1]))) - 3;
  const y1 = Math.ceil(Math.max(...side.map((p) => p[1]))) + 3;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!solid(x, y)) continue;
      if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) cv.px(x, y, pal.outline);
    }
  }
  return isTop;
}

/** Water lying on land (or round it): a lake, a pond, a frozen sheet, lava; a rim and glints. */
function pool(cv, points, pal, kind = 2) {
  const shape = polygon(points);
  const isIn = shape.has;
  shape.each((x, y) => {
    let c = pal.water;
    if (!isIn(x, y - 1) || !isIn(x - 1, y) || !isIn(x + 1, y)) c = pal.rim;
    else if (!isIn(x, y - 3)) c = pal.shallow;
    else if (hash(x, y, 12) < 0.008) c = pal.glint;
    else if (pal.ripple && (y + Math.round(Math.sin(x / 4) * 1.2)) % 5 === 0) c = pal.ripple;
    cv.px(x, y, c);
    cv.mark(x, y, kind);
  });
}

/** A round outline for a pond or lake: `n` points round an oval, each a little in or out. */
function oval(cx, cy, rx, ry, seed, n = 14) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.86 + hash(i, seed, 5) * 0.24;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
}

/** A billowing outline for land made of cloud: an oval whose edge swells into `n` round bumps. */
function puffy(cx, cy, rx, ry, n) {
  return Array.from({ length: n * 6 }, (_, i) => {
    const a = (i / (n * 6)) * Math.PI * 2;
    const k = 0.88 + Math.abs(Math.sin((a * n) / 2)) * 0.14;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
}

// --- Pieces of scenery ----------------------------------------------------------------------------
// Each draws with its foot at (x, y).
const P = C({
  trunk: '#6a4028', leaf: '#2f9f4e', leafHi: '#6ad85c', leafLo: '#1f6f40', shadow: '#2a5a3a',
  petal: '#ff8cc6', gold: '#ffe14d', white: '#ffffff', honey: '#ffc23a', honeyLo: '#d88a1a',
  stone: '#aba2dc', stoneHi: '#e4dbff', stoneLo: '#716b92', stoneDark: '#3a3460', door: '#1c1838',
  pine: '#1f5a6a', pineLo: '#163e52', ice: '#9ee2ff', iceLo: '#5c92e4', outlineIce: '#1f2f5e',
  bloom: '#da4aa2', bloomHi: '#ffa2e2', bloomLo: '#922c6a', bark: '#3a2050', mint: '#5effc8', mintHi: '#d8fff4',
  lantern: '#ffd452', star: '#fff29e', cloud: '#fbf6ff', cloudLo: '#cfcbef',
  wall: '#6a5478', wallLo: '#3a2846', window: '#ff5775', roof: '#ac3c5e', lava: '#ff8a3c', lavaHi: '#ffd452',
  wood: '#b27a48', woodHi: '#e0aa6c', woodLo: '#744828', turf: '#ffd870', turfHi: '#fff7c4', rock: '#8c7ea4', rockLo: '#5c5076',
});

const PIECES = {
  tree(cv, x, y, big) {
    const s = big ? 5 : 4;
    cv.disc(x + 1, y + 1, s - 1, P.shadow);
    cv.rect(x - 1, y - 2, 2, 3, P.trunk);
    cv.disc(x, y - s - 1, s, P.leafLo);
    cv.disc(x - 1, y - s - 2, s - 1, P.leaf);
    cv.disc(x - 2, y - s - 3, Math.max(1, s - 3), P.leafHi);
  },
  flowers(cv, x, y) {
    cv.px(x, y, P.petal); cv.px(x + 3, y - 1, P.gold); cv.px(x - 2, y + 1, P.white); cv.px(x + 1, y + 2, P.petal);
  },
  windmill(cv, x, y) {
    // Breeze Terrace (1-1)
    // A tapering white tower under a red cap, its four sails crossed
    cv.disc(x + 1, y + 1, 7, P.shadow);
    for (let j = 0; j < 24; j++) {
      const half = 6 - Math.floor(j / 8);
      cv.rect(x - half, y - j, half * 2, 1, rgb('#ece4f6'));
      cv.rect(x + half - 3, y - j, 3, 1, rgb('#b8aed0'));
      cv.px(x - half - 1, y - j, P.stoneDark);
      cv.px(x + half, y - j, P.stoneDark);
    }
    for (let i = 0; i < 4; i++) cv.rect(x - 6 + i, y - 27 + i, 12 - i * 2, 1, i ? rgb('#d8385c') : rgb('#8a1c3a'));
    cv.rect(x - 2, y - 6, 4, 6, P.trunk);
    cv.rect(x - 1, y - 15, 2, 2, rgb('#5a6aa8'));
    // Each sail is cloth on the side its spar turns toward (the spar's direction turned a quarter)
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [tx, ty] = [-sy, sx];
      for (let i = 1; i <= 12; i++) {
        const [ax, ay] = [x + sx * i, y - 19 + sy * i];
        if (i > 3) for (const [cx, cy] of [[tx, 0], [0, ty], [tx, ty]]) cv.px(ax + cx, ay + cy, rgb('#fff4d8'));
        cv.px(ax, ay, P.woodLo);
      }
    }
    cv.disc(x, y - 19, 1, P.gold);
  },
  honeyTree(cv, x, y) {
    // Honeycrown Glade (1-3): the great tree with Queen Buzzy's hive
    cv.disc(x + 1, y + 1, 9, P.shadow);
    cv.rect(x - 3, y - 8, 6, 9, P.trunk);
    cv.rect(x - 5, y - 1, 10, 2, P.trunk);
    cv.disc(x, y - 18, 13, P.leafLo);
    cv.disc(x - 7, y - 14, 7, P.leafLo);
    cv.disc(x + 8, y - 14, 7, P.leafLo);
    cv.disc(x - 1, y - 20, 11, P.leaf);
    cv.disc(x - 7, y - 16, 5, P.leaf);
    cv.disc(x - 4, y - 25, 5, P.leafHi);
    // The hive hangs from a bough on the right: banded honey, a dark door
    cv.rect(x + 8, y - 12, 1, 3, P.trunk);
    for (let i = 0; i < 5; i++) {
      const w = [4, 7, 8, 7, 4][i];
      cv.rect(x + 9 - Math.floor(w / 2), y - 9 + i * 2, w, 2, i % 2 ? P.honeyLo : P.honey);
    }
    cv.px(x + 9, y - 3, P.door);
    cv.px(x + 9, y - 4, P.door);
  },
  stepStone(cv, x, y) {
    cv.rect(x - 2, y - 1, 5, 3, P.petal);
    cv.rect(x - 1, y - 1, 3, 1, P.white);
  },
  column(cv, x, y, tall) {
    const h = tall ? 10 : 6;
    cv.rect(x - 2, y - h, 4, h, P.stone);
    cv.rect(x - 2, y - h, 1, h, P.stoneHi);
    cv.rect(x + 1, y - h, 1, h, P.stoneLo);
    cv.rect(x - 3, y - h - 1, 6, 1, P.stoneHi);
    cv.rect(x - 3, y, 6, 1, P.stoneDark);
  },
  temple(cv, x, y) {
    // The Vault of Echoes (2-2): a stepped hall with a dark door
    // Steps, a colonnade, a dark doorway, a stepped pediment
    for (let i = 0; i < 3; i++) cv.rect(x - 19 + i * 2, y - 2 - i * 2, 38 - i * 4, 2, i % 2 ? P.stoneLo : P.stone);
    cv.rect(x - 19, y, 38, 1, P.stoneDark);
    cv.rect(x - 15, y - 20, 30, 14, P.stoneLo);
    for (let i = -14; i <= 12; i += 6) {
      cv.rect(x + i, y - 20, 3, 14, P.stone);
      cv.rect(x + i, y - 20, 1, 14, P.stoneHi);
    }
    cv.rect(x - 4, y - 16, 8, 10, P.door);
    cv.rect(x - 3, y - 17, 6, 1, P.door);
    cv.rect(x - 17, y - 22, 34, 2, P.stoneHi);
    for (let i = 0; i < 7; i++) cv.rect(x - 17 + i * 2, y - 23 - i, 34 - i * 4, 1, i % 2 ? P.stone : P.stoneHi);
    cv.px(x, y - 27, P.gold);
  },
  obelisk(cv, x, y) {
    // The Obelisk Courtyard (2-3)
    cv.rect(x - 5, y - 3, 10, 3, P.stoneLo);
    cv.rect(x - 2, y - 24, 4, 21, P.stone);
    cv.rect(x - 2, y - 24, 1, 21, P.stoneHi);
    cv.rect(x + 1, y - 24, 1, 21, P.stoneLo);
    cv.rect(x - 1, y - 27, 2, 3, P.gold);
    cv.px(x, y - 28, P.lantern);
  },
  aqueduct(cv, x, y, len) {
    // Aqueduct Walk (2-1): a deck on arches, from the shore out to the first court
    cv.rect(x, y - 9, len, 3, P.stoneHi);
    cv.rect(x, y - 6, len, 1, P.stoneLo);
    // Piers every ten pixels, a round arch between them (the water shows through)
    for (let i = 0; i < len; i++) {
      const a = i % 10;
      const archTop = a < 3 ? 1 : -4 + Math.round((a - 6.5) ** 2 / 4);
      for (let j = -5; j < Math.min(1, archTop); j++) cv.px(x + i, y + j, a === 2 ? P.stoneLo : P.stone);
    }
  },
  palm(cv, x, y) {
    cv.rect(x - 2, y, 6, 1, rgb('#d4b06c'));
    // A leaning trunk, then fronds arching out and drooping from its crown
    const lean = (j) => Math.round(Math.sin(j / 6) * 3);
    for (let j = 0; j < 14; j++) cv.rect(x + lean(j), y - j, 2, 1, j % 3 ? P.woodLo : P.trunk);
    const tx = x + lean(14);
    const ty = y - 14;
    for (const dx of [-1, 1]) {
      for (let i = 1; i <= 7; i++) {
        const droop = Math.floor((i * i) / 10);
        cv.px(tx + dx * i, ty - 1 + droop, i > 5 ? P.leafLo : P.leaf);
        cv.px(tx + dx * i, ty + droop, P.leafLo);
        if (i < 5) cv.px(tx + dx * Math.ceil(i / 2), ty - 1 - Math.ceil(i / 2) + Math.floor(i / 4), P.leafHi);
      }
    }
    cv.rect(tx - 1, ty - 2, 3, 2, P.leaf);
    cv.px(tx, ty + 1, P.honeyLo);
    cv.px(tx + 1, ty + 1, P.honeyLo);
  },
  lily(cv, x, y) {
    cv.disc(x, y, 2, rgb('#3e9a6a'));
    cv.px(x + 1, y - 1, rgb('#ff9ad0'));
  },
  pine(cv, x, y) {
    cv.rect(x, y - 1, 1, 2, P.trunk);
    for (let i = 0; i < 4; i++) {
      const w = 1 + i;
      cv.rect(x - w, y - 2 - (3 - i) * 2, w * 2 + 1, 2, i % 2 ? P.pine : P.pineLo);
      cv.px(x - w, y - 2 - (3 - i) * 2, P.white);
    }
    cv.px(x, y - 10, P.white);
  },
  mountain(cv, x, y, h) {
    // A snowy peak: lit on the left of its ridge, in shade on the right, bare rock low down
    const ridge = (j) => Math.round(Math.sin(j * 0.7) * 1.5);
    for (let j = 0; j <= h; j++) {
      const half = Math.round((h - j) * 0.85);
      const r = x + ridge(j) - Math.round(half * 0.15);
      for (let i = -half; i <= half; i++) {
        const lit = x + i < r;
        // The snow line dips and rises across the face, lower in the gullies
        const snow = j > h * 0.4 + Math.sin(i * 0.9 + x) * 3 + Math.abs(i) * 0.15;
        cv.px(x + i, y - j, snow ? (lit ? rgb('#ffffff') : rgb('#a8bce8')) : lit ? rgb('#8c9ac8') : rgb('#5c6a9a'));
      }
      cv.px(x - half - 1, y - j, P.outlineIce);
      cv.px(x + half + 1, y - j, P.outlineIce);
    }
    cv.px(x, y - h - 1, P.outlineIce);
  },
  drift(cv, x, y) {
    for (let i = -6; i <= 6; i++) cv.px(x + i, y + Math.round((i * i) / 14), LANDS.glacier.topLo);
    for (let i = -4; i <= 3; i++) cv.px(x + i, y - 1 + Math.round((i * i) / 14), LANDS.glacier.topHi);
  },
  crystal(cv, x, y, tall) {
    const h = tall ? 9 : 6;
    for (let i = 0; i < h; i++) {
      const w = i > h - 3 ? 0 : 1;
      cv.rect(x - w, y - i, w * 2 + 1, 1, i % 3 === 0 ? P.ice : P.iceLo);
    }
    cv.px(x, y - h, P.white);
  },
  geode(cv, x, y, tall) {
    // The amphitheater's crystals: a cluster of points, the middle one tallest, lit down one face
    const point = (px, h) => {
      for (let i = 0; i < h; i++) {
        const w = Math.max(0, Math.min(2, Math.floor((h - i) / 2)));
        cv.px(px - w - 1, y - i, P.outlineIce);
        cv.px(px + w + 1, y - i, P.outlineIce);
        cv.rect(px - w, y - i, w + 1, 1, i % 4 === 1 ? P.white : P.ice);
        cv.rect(px + 1, y - i, w, 1, rgb('#9a7cf0'));
      }
      cv.px(px, y - h, P.outlineIce);
    };
    const h = tall ? 13 : 9;
    point(x - 4, h - 5);
    point(x + 4, h - 3);
    point(x, h);
  },
  iceBridge(cv, x, y) {
    // The Prism Bridge (3-2) across the crevasse
    cv.rect(x - 7, y - 1, 15, 3, P.ice);
    cv.rect(x - 7, y - 2, 15, 1, P.white);
    cv.rect(x - 7, y - 5, 1, 3, P.ice);
    cv.rect(x + 7, y - 5, 1, 3, P.ice);
  },
  blossom(cv, x, y) {
    cv.rect(x - 1, y - 4, 2, 5, P.bark);
    cv.disc(x, y - 8, 5, P.bloomLo);
    cv.disc(x - 1, y - 9, 4, P.bloom);
    cv.disc(x - 2, y - 10, 2, P.bloomHi);
  },
  nightTree(cv, x, y, big) {
    // Moonbloom's canopy: deep violet crowns, lit faintly from above, a few blooms open
    const s = big ? 6 : 5;
    cv.rect(x - 1, y - 2, 2, 3, P.bark);
    cv.disc(x, y - s - 1, s, rgb('#3a1c5c'));
    cv.disc(x - 1, y - s - 2, s - 1, rgb('#62307e'));
    cv.disc(x - 2, y - s - 3, Math.max(1, s - 4), rgb('#9a4ca8'));
    for (let i = 0; i < 3; i++) cv.px(x - s + 2 + Math.floor(hash(x, y, i) * (s * 2 - 2)), y - s * 2 + 2 + Math.floor(hash(y, x, i) * s), P.bloomHi);
  },
  mushroom(cv, x, y) {
    cv.rect(x, y - 2, 1, 3, P.mintHi);
    cv.rect(x - 2, y - 4, 5, 2, P.mint);
    cv.px(x - 1, y - 5, P.mintHi);
  },
  lanternTree(cv, x, y) {
    // Lantern Boughs (5-1)
    PIECES.blossom(cv, x, y);
    cv.px(x - 4, y - 5, P.lantern); cv.px(x + 4, y - 6, P.lantern); cv.px(x, y - 3, P.lantern);
  },
  spire(cv, x, y) {
    // Starpetal Spire (5-2): a slim tower crowned with a star
    cv.rect(x - 3, y - 4, 6, 4, P.bark);
    for (let j = 0; j < 20; j++) cv.rect(x - 1, y - 4 - j, 3, 1, j % 4 === 0 ? P.bloomHi : P.bloomLo);
    for (const [dx, dy] of [[0, -26], [-1, -25], [1, -25], [0, -24], [0, -27], [-2, -25], [2, -25]]) cv.px(x + dx, y + dy, P.star);
  },
  pavilion(cv, x, y) {
    // Lumina Pavilion (5-3): a round-roofed shelter, lit within
    cv.rect(x - 9, y - 2, 18, 2, P.bark);
    cv.rect(x - 8, y - 9, 2, 7, P.bloomHi);
    cv.rect(x + 6, y - 9, 2, 7, P.bloomHi);
    cv.rect(x - 5, y - 8, 10, 6, P.mint);
    for (let i = 0; i < 5; i++) cv.rect(x - 11 + i * 2, y - 10 - i, 22 - i * 4, 1, i % 2 ? P.bloom : P.bloomLo);
    cv.px(x, y - 16, P.star);
  },
  isle(cv, x, y, w) {
    // A floating isle: turf on top, its rock hanging below in a point; marks it as land for roads
    for (let j = -2; j <= w; j++) {
      const half = j <= 0 ? w : w - j;
      for (let i = -half; i <= half; i++) {
        const c = j === -2 ? P.turfHi : j <= 0 ? P.turf : j % 2 ? P.rock : P.rockLo;
        cv.px(x + i, y + j, c);
        if (j <= 0) cv.mark(x + i, y + j, 1);
      }
    }
    for (let i = -w; i <= w; i++) cv.px(x + i, y - 3, rgb('#3a3050'));
  },
  observatory(cv, x, y) {
    // The Astral Observatory (4-2): a round tower under a dome, its telescope out of the slit
    cv.rect(x - 11, y - 12, 22, 12, rgb('#ecdfc2'));
    cv.rect(x + 4, y - 12, 7, 12, rgb('#b6a684'));
    cv.rect(x - 11, y - 13, 22, 1, rgb('#fff7e4'));
    cv.rect(x - 2, y - 7, 4, 7, P.door);
    for (const wx of [-8, 6]) cv.rect(x + wx, y - 9, 2, 3, rgb('#5a6aa8'));
    for (let j = 0; j <= 9; j++) {
      const half = Math.round(Math.sqrt(81 - j * j) * 1.15);
      cv.rect(x - half, y - 13 - j, half * 2 + 1, 1, j > 6 ? rgb('#c5b8ff') : rgb('#8a8cc8'));
      cv.rect(x - half, y - 13 - j, Math.max(1, Math.round(half * 0.5)), 1, rgb('#c5b8ff'));
    }
    cv.rect(x + 1, y - 22, 2, 9, rgb('#3a3460'));
    for (let i = 0; i < 7; i++) cv.rect(x + 3 + i, y - 22 - i, 2, 2, rgb('#fff7c4'));
  },
  arena(cv, x, y) {
    // Skycrown Arena (4-3): a ring of pillars, each tipped with a spark
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const ax = Math.round(x + Math.cos(ang) * 26);
      const ay = Math.round(y + Math.sin(ang) * 10);
      // The front of the ring is left open, so the plaza and the road stay in sight
      if (Math.sin(ang) > 0.5) continue;
      cv.rect(ax - 1, ay - 8, 3, 8, P.white);
      cv.rect(ax + 1, ay - 8, 1, 8, rgb('#b4ace0'));
      cv.rect(ax - 1, ay, 3, 1, rgb('#5e4a8c'));
      cv.px(ax, ay - 9, P.gold);
      cv.px(ax, ay - 10, P.lavaHi);
    }
  },
  sparkle(cv, x, y) {
    cv.px(x, y, P.star);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cv.px(x + dx, y + dy, rgb('#ffe9a8'));
  },
  puff(cv, x, y, r) {
    cv.disc(x, y + 1, r, P.cloudLo);
    cv.disc(x, y, r, P.cloud);
    cv.disc(x - r + 2, y + 1, Math.max(1, r - 2), P.cloud);
    cv.disc(x + r - 1, y + 1, Math.max(1, r - 2), P.cloud);
  },
  spireDark(cv, x, y, tall) {
    const h = tall ? 18 : 11;
    cv.rect(x - 2, y - h, 5, h, P.wall);
    cv.rect(x + 1, y - h, 2, h, P.wallLo);
    for (let i = 3; i < h - 2; i += 4) cv.px(x, y - h + i, P.window);
    for (let i = 0; i < 3; i++) cv.rect(x - 2 + i, y - h - 3 + i, 5 - i * 2, 1, P.roof);
    cv.px(x, y - h - 4, P.gold);
  },
  wall(cv, x, y, len) {
    // A curtain wall: crenellated along the top, its stones in courses, slit windows lit red
    cv.rect(x, y - 8, len, 8, P.wall);
    cv.rect(x, y - 1, len, 1, P.wallLo);
    for (let i = 0; i < len; i += 4) cv.rect(x + i, y - 10, 2, 2, P.wall);
    for (let i = 0; i < len; i++) cv.px(x + i, y - 8, rgb('#5e4a68'));
    for (let j = 2; j < 8; j += 3) for (let i = (j % 2) * 3; i < len; i += 6) cv.px(x + i, y - j, P.wallLo);
    for (let i = 5; i < len - 3; i += 12) cv.rect(x + i, y - 6, 1, 3, P.window);
  },
  brazier(cv, x, y) {
    cv.rect(x - 1, y - 2, 3, 3, P.wallLo);
    cv.px(x, y - 3, P.lava); cv.px(x, y - 4, P.lavaHi);
  },
  stairs(cv, x, y) {
    // Horizon Ascent (6-2): the steps up the peak
    for (let i = 0; i < 7; i++) cv.rect(x - 4 + i, y - i * 2, 8, 2, i % 2 ? rgb('#5e4668') : rgb('#8a6c94'));
  },
  prism(cv, x, y) {
    // The Prism Core atop the summit (6-3): a crystal in every hue inside a halo
    const hues = ['#ff5a2e', '#ffe14d', '#58cf5c', '#4de8ff', '#2f9bff', '#b07dff', '#ff7ad0'].map(rgb);
    for (let a = 0; a < 72; a += 3) {
      for (const r of [17, 15]) cv.px(Math.round(x + Math.cos((a / 72) * Math.PI * 2) * r), Math.round(y - 16 + Math.sin((a / 72) * Math.PI * 2) * r * 0.8), rgb('#ffe9a8'));
    }
    for (let j = 0; j < 24; j++) {
      const w = j < 12 ? j : 24 - j;
      for (let i = -w; i <= w; i++) cv.px(x + i, y - 28 + j, hues[Math.min(hues.length - 1, Math.floor(((i + w) / (2 * w + 1)) * hues.length))]);
    }
    cv.rect(x - 7, y - 3, 15, 3, P.wall);
  },
};

// --- The realms, as designed scenes ----------------------------------------------------------------
// Shapes and places are offsets from the realm's centre. A realm's three stops sit at (-38, 16),
// (0, 2) and (38, -14), its guardian last; each scene leaves room for them and their roads.
const LANDS = {
  sunpetal: C({ top: '#58cf5c', topHi: '#b2f26c', topLo: '#3fae78', side: '#8a583c', sideLo: '#5c3828', outline: '#1d3a24' }),
  sand: C({ top: '#f0d896', topHi: '#fff4c8', topLo: '#d4b06c', side: '#a8784a', sideLo: '#74502e', outline: '#3a2a1c' }),
  sunken: C({ top: '#aba2dc', topHi: '#e4dbff', topLo: '#716b92', side: '#584f86', sideLo: '#3a3460', outline: '#241f40' }),
  glacier: C({ top: '#eef6ff', topHi: '#ffffff', topLo: '#bcd4f4', side: '#5c92e4', sideLo: '#34487e', outline: '#1f2f5e' }),
  nimbus: C({ top: '#fff2ee', topHi: '#ffffff', topLo: '#f0d2e2', side: '#d0b4e0', sideLo: '#a88cc8', outline: '#5e4a8c' }),
  moonbloom: C({ top: '#3d2668', topHi: '#5a3a8c', topLo: '#2a1a46', side: '#48326c', sideLo: '#2a1a46', outline: '#150a28' }),
  citadel: C({ top: '#42304c', topHi: '#6a5276', topLo: '#281a30', side: '#281a30', sideLo: '#1a1020', outline: '#0e0812' }),
  citadelHi: C({ top: '#54405e', topHi: '#7e6a8a', topLo: '#3a2844', side: '#2e1e36', sideLo: '#1a1020', outline: '#0e0812' }),
  citadelTop: C({ top: '#6a5476', topHi: '#a08cb0', topLo: '#4a3656', side: '#34243e', sideLo: '#1a1020', outline: '#0e0812' }),
};
const WATERS = {
  lake: C({ water: '#2a9cd8', shallow: '#48d2d2', rim: '#f0d896', glint: '#e6fdff' }),
  lagoon: C({ water: '#2aa6c4', shallow: '#6adcd4', rim: '#fff0c0', glint: '#ffffff', ripple: '#44bcd0' }),
  frozen: C({ water: '#9ee2ff', shallow: '#c8f2ff', rim: '#5c92e4', glint: '#ffffff' }),
  arenaFloor: C({ water: '#e2dcf6', shallow: '#cfc6ee', rim: '#8e7cc0', glint: '#fff7c4' }),
  geode: C({ water: '#a8b8f0', shallow: '#7c88d8', rim: '#5c62b0', glint: '#ffffff', ripple: '#b8c8f8' }),
  crevasse: C({ water: '#2c4c94', shallow: '#1f2f5e', rim: '#5c92e4', glint: '#9ee2ff' }),
  moonPond: C({ water: '#38208c', shallow: '#5c3cba', rim: '#150a28', glint: '#ffe9a8', ripple: '#4a30a8' }),
  lava: C({ water: '#ff8a3c', shallow: '#ffd452', rim: '#7a1a24', glint: '#fff2c0', ripple: '#ff5a2e' }),
};
const all = (kind, list) => list.map(([x, y, opt]) => [kind, x, y, opt]);

/**
 * A wood: `kind` pieces packed on a loose grid `gap` apart inside an outline (offsets from the
 * realm's centre), only where the realm's own dry land lies, so their crowns run together.
 */
function grove(cv, at, points, kind, gap, seed) {
  const shape = polygon(points, 0);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const out = [];
  for (let y = Math.min(...ys); y <= Math.max(...ys); y += gap[1]) {
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += gap[0]) {
      const dx = Math.round(x + (hash(x, y, seed) - 0.5) * gap[0] * 0.8 + ((y / gap[1]) % 2) * gap[0] * 0.5);
      const dy = Math.round(y + (hash(x, y, seed + 1) - 0.5) * gap[1] * 0.6);
      const [ax, ay] = at([dx, dy]);
      if (!shape.has(dx, dy) || !cv.inside(ax, ay) || cv.ground[ay * MAP_W + ax] !== 1 || cv.owner[ay * MAP_W + ax] !== cv.realm + 1) continue;
      out.push([kind, dx, dy, hash(x, y, seed + 2) < 0.4]);
    }
  }
  return out;
}

// Each scene paints its land and water, and returns its scenery as [kind, dx, dy, option]
const SCENES = {
  sunpetal(cv, at) {
    land(cv, [[-172, -66], [-120, -88], [-40, -96], [40, -98], [112, -88], [166, -66], [186, -26], [180, 30], [150, 70], [80, 90], [0, 96], [-92, 90], [-156, 66], [-186, 20], [-190, -28]].map(at), LANDS.sunpetal);
    pool(cv, oval(-114, 4, 42, 32, 1, 16).map(at), WATERS.lake);
    pool(cv, oval(-2, 44, 30, 17, 2).map(at), WATERS.lake);
    // Woods frame an open meadow: thick along the north and east, thinner to the south and west
    return [
      ['windmill', -66, -8], ['honeyTree', 76, -24],
      ...all('stepStone', [[-14, 48], [-2, 42], [10, 48], [2, 56]]),
      ...grove(cv, at, [[-176, -62], [-120, -86], [-40, -94], [40, -96], [110, -86], [164, -62], [150, -40], [104, -48], [50, -62], [-10, -60], [-70, -50], [-120, -40], [-156, -34]], 'tree', [9, 7], 1),
      ...grove(cv, at, [[-188, -30], [-160, -40], [-150, -30], [-164, 30], [-150, 62], [-176, 46], [-190, 10]], 'tree', [9, 7], 2),
      ...grove(cv, at, [[150, -46], [184, -26], [180, 30], [150, 68], [110, 86], [84, 66], [112, 40], [116, 4], [126, -30]], 'tree', [9, 7], 3),
      ...grove(cv, at, [[-150, 64], [-100, 88], [-44, 94], [-50, 74], [-96, 64], [-134, 50]], 'tree', [9, 7], 4),
      ...grove(cv, at, [[36, 90], [96, 86], [82, 66], [46, 72]], 'tree', [9, 7], 5),
      // Flowers in drifts by the start and round the honey tree's clearing
      ...grove(cv, at, [[-84, 22], [-56, 30], [-58, 58], [-82, 62], [-96, 44]], 'flowers', [7, 5], 6),
      ...grove(cv, at, [[58, -4], [104, -10], [108, 18], [66, 20]], 'flowers', [8, 6], 7),
      ...grove(cv, at, [[20, 10], [60, 14], [66, 40], [34, 50], [16, 30]], 'flowers', [9, 7], 8),
    ];
  },
  sunken(cv, at) {
    // An atoll: a ring of sand round a clear lagoon, where the old city's courts stand on islets
    land(cv, [[-128, -40], [-70, -66], [0, -72], [72, -66], [128, -44], [140, 0], [124, 40], [64, 62], [0, 66], [-70, 60], [-126, 38], [-142, 0]].map(at), LANDS.sand, 6);
    pool(cv, [[-112, -30], [-62, -52], [0, -58], [64, -52], [112, -32], [122, 0], [108, 30], [56, 48], [0, 52], [-62, 46], [-110, 28], [-124, 0]].map(at), WATERS.lagoon);
    // The courts: the Vault of Echoes in the middle, the Obelisk Courtyard to the east, a landing to the west
    const flags = (points) => {
      const top = land(cv, points.map(at), LANDS.sunken, 4);
      const [x0, y0] = at([-140, -80]);
      for (let y = y0; y < y0 + 160; y++) for (let x = x0; x < x0 + 280; x++) {
        if (!top(x, y) || !top(x, y - 2) || !top(x, y + 2)) continue;
        if ((y - y0) % 6 === 0 || (x + Math.floor((y - y0) / 6) * 5) % 10 === 0) cv.px(x, y, LANDS.sunken.topLo);
      }
    };
    flags([[-34, -48], [34, -48], [30, -14], [16, 12], [-16, 12], [-30, -14]]);
    flags([[22, -38], [76, -42], [84, -14], [62, 2], [26, -2]]);
    flags([[-58, 4], [-20, 6], [-18, 28], [-56, 30]]);
    return [
      ['temple', 0, -26], ['obelisk', 66, -24], ['aqueduct', -112, 16, 56],
      ...all('column', [[-26, -18, true], [24, -18, true], [32, -30, false], [78, -20, true], [-54, 10, false]]),
      // Fallen columns standing in the shallows
      ...all('column', [[-84, -30, false], [86, 22, false], [-20, 40, false], [100, -10, true], [-96, 34, false]]),
      ...all('lily', [[-74, -12], [-98, -8], [92, 6], [40, 34], [8, 42], [-40, 42], [56, 28], [-68, 36], [76, -34], [-48, -38]]),
      ...all('palm', [[-120, -26], [-100, -52], [-64, -62], [60, -62], [104, -50], [130, -20], [132, 20], [104, 44], [60, 58], [-54, 56], [-104, 44], [-134, 10], [20, 62], [-20, -66]]),
    ];
  },
  glacier(cv, at) {
    land(cv, [[-152, -48], [-92, -68], [0, -74], [92, -68], [152, -50], [166, -10], [150, 30], [92, 54], [0, 62], [-96, 54], [-156, 30], [-170, -10]].map(at), LANDS.glacier, 8);
    pool(cv, oval(-96, -14, 38, 24, 3, 16).map(at), WATERS.frozen);
    // Cracks wandering across the ice from a point near its middle
    for (const [ang, len] of [[0.3, 26], [2.2, 22], [3.6, 30], [5.0, 16]]) {
      let [x, y] = at([-100, -12]);
      for (let s = 0; s < len; s++) {
        x += Math.round(Math.cos(ang + (hash(s, len, 8) - 0.5) * 1.6));
        y += Math.round(Math.sin(ang + (hash(s, len, 9) - 0.5) * 1.6) * 0.7);
        if (cv.inside(x, y) && cv.ground[y * MAP_W + x] === 2) cv.px(x, y, WATERS.frozen.rim);
      }
    }
    // The crevasse the Prism Bridge crosses, between the first two stops
    pool(cv, [[-22, -36], [-15, -36], [-17, -20], [-12, -4], [-16, 10], [-11, 26], [-15, 42], [-21, 42], [-18, 26], [-23, 10], [-19, -4], [-24, -20]].map(at), WATERS.crevasse);
    // The Geode Amphitheater: a sunken bowl ringed with tall crystals, the guardian at its heart
    pool(cv, oval(38, -12, 30, 15, 9, 18).map(at), WATERS.geode, 1);
    // Clusters round the bowl, leaving its south-west open where the road comes in
    const geode = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return ['geode', Math.round(38 + Math.cos(a) * 34), Math.round(-11 + Math.sin(a) * 18), i % 2 === 0];
    }).filter(([, x, y]) => !(y > -4 && x < 30));
    // Wind-cut drifts across the snow
    const drifts = all('drift', [[-120, -20], [-40, -24], [70, 20], [110, -20], [-90, 50], [10, 40], [-20, -40], [130, 40], [-60, 30], [60, -40]]);
    return [
      // A range of peaks along the back, leaving a pass in the middle for the roads north
      ...all('mountain', [[-150, -46, 30], [-124, -56, 42], [-96, -50, 34], [-70, -60, 26], [84, -60, 30], [110, -52, 44], [138, -48, 34], [158, -36, 24]]),
      ['iceBridge', -18, 9], ...geode, ...drifts,
      ...grove(cv, at, [[-160, -30], [-130, -36], [-140, 10], [-110, 40], [-60, 50], [-90, 30], [-150, 30]], 'pine', [8, 6], 11),
      ...grove(cv, at, [[150, -30], [164, -8], [150, 30], [100, 50], [60, 54], [84, 26], [120, 0]], 'pine', [8, 6], 12),
      ...grove(cv, at, [[-56, -50], [-30, -60], [-8, -50], [-36, -40]], 'pine', [8, 6], 13),
      ...all('crystal', [[-152, -6, true], [0, -58, true], [-54, 20, false], [70, 34, true], [-130, 44, false]]),
    ];
  },
  moonbloom(cv, at) {
    land(cv, [[-110, -40], [-60, -58], [0, -62], [52, -50], [58, -26], [50, 0], [40, 30], [10, 50], [-50, 54], [-104, 36], [-120, 0]].map(at), LANDS.moonbloom, 7);
    pool(cv, oval(-70, -8, 26, 19, 4).map(at), WATERS.moonPond);
    // Glowing petals across the forest floor
    const [x0, y0] = at([-122, -64]);
    for (let y = y0; y < y0 + 124; y++) for (let x = x0; x < x0 + 184; x++) {
      if (!cv.inside(x, y) || cv.ground[y * MAP_W + x] !== 1 || cv.owner[y * MAP_W + x] !== cv.realm + 1) continue;
      const n = hash(x, y, 21);
      if (n < 0.012) cv.px(x, y, P.bloomHi);
      else if (n < 0.016) cv.px(x, y, P.mint);
    }
    // The moon, caught in the pond
    const [mx, my] = at([-62, -12]);
    cv.disc(mx, my, 5, rgb('#c8b8ff'));
    cv.disc(mx, my, 4, rgb('#fff2c8'));
    cv.disc(mx + 2, my - 1, 3, rgb('#c8b8ff'));
    // A canopy closes round a glade: the stops, the spire and the pavilion stand in the open
    return [
      ['spire', -10, -26], ['pavilion', 26, -36],
      ...all('lanternTree', [[-60, 36], [-20, 40], [-4, 22], [16, -2], [-50, 2]]),
      ...grove(cv, at, [[-112, -40], [-60, -58], [0, -60], [50, -48], [44, -44], [4, -44], [-30, -42], [-60, -36], [-104, -28]], 'nightTree', [9, 7], 21),
      ...grove(cv, at, [[-118, -8], [-104, -30], [-96, 30], [-50, 52], [-70, 54], [-108, 34]], 'nightTree', [9, 7], 22),
      ...grove(cv, at, [[-30, 52], [10, 50], [40, 30], [50, 0], [40, -6], [28, 26], [0, 38]], 'nightTree', [9, 7], 23),
      ...all('mushroom', [[-40, -4], [-12, 24], [18, 18], [-76, 22], [34, -14], [-30, -22], [-42, 22]]),
    ];
  },
  nimbus(cv, at) {
    // A plateau of sunlit cloud, firm enough to walk; a few small isles drift above it
    land(cv, puffy(14, 0, 74, 44, 11).map(at), LANDS.nimbus, 9);
    pool(cv, oval(38, -12, 26, 9, 7, 16).map(at), WATERS.arenaFloor, 1);
    return [
      ['observatory', 2, -22], ['arena', 38, -12],
      ...all('sparkle', [[-20, -30], [24, -40], [-30, -12], [12, -46], [-8, -40]]),
      ...all('puff', [[-44, -26, 6], [70, 20, 7], [-12, 38, 8], [36, 30, 6], [-52, 36, 5]]),
      // The isles keep to the east and north: Moonbloom lies close on the west
      ['isle', 100, -30, 10], ['isle', 86, 58, 8], ['isle', 24, -62, 8],
      ['tree', 98, -33, false], ['flowers', 86, 56], ['flowers', 24, -64],
    ];
  },
  citadel(cv, at) {
    // A moat of lava round the dark peak, the Prism Core at its summit
    pool(cv, [[-172, 10], [-132, -32], [-60, -58], [0, -72], [60, -58], [132, -32], [172, 10], [152, 58], [60, 74], [-60, 74], [-152, 58]].map(at), WATERS.lava, 3);
    land(cv, [[-148, 14], [-110, -12], [-60, -40], [0, -58], [60, -40], [110, -12], [148, 14], [128, 46], [60, 58], [-60, 58], [-128, 46]].map(at), LANDS.citadel, 8);
    // The peak climbs in terraces: the second holds the Ascent, the summit the Prism Core
    land(cv, [[-34, -26], [10, -46], [70, -44], [100, -22], [86, 4], [40, 10], [-10, 14], [-36, 2]].map(at), LANDS.citadelHi, 6);
    land(cv, [[14, -40], [36, -52], [62, -46], [66, -26], [40, -20], [16, -26]].map(at), LANDS.citadelTop, 5);
    // Glowing seams of lava in the rock
    for (const [sx, sy, ang, len] of [[-110, 20, 0.4, 30], [-80, -10, -0.3, 24], [80, 30, 2.8, 26], [120, 10, 2.4, 20], [-40, 40, 0.1, 22]]) {
      let [x, y] = at([sx, sy]);
      for (let s = 0; s < len; s++) {
        x += Math.round(Math.cos(ang + (hash(s, sx, 8) - 0.5) * 1.4));
        y += Math.round(Math.sin(ang + (hash(s, sy, 9) - 0.5) * 1.4) * 0.6);
        if (cv.inside(x, y) && cv.ground[y * MAP_W + x] === 1) cv.px(x, y, s % 4 ? P.lava : P.lavaHi);
      }
    }
    return [
      ['prism', 38, -30], ['stairs', 14, -2],
      // Walls along the outer terrace, broken where the causeways come in
      ['wall', -136, 34, 62], ['wall', 24, 48, 70],
      ...all('spireDark', [[-140, 36, true], [-74, 36, true], [22, 50, false], [94, 50, true], [-100, -6, false], [110, -4, true], [-30, -22, true], [96, -24, false]]),
      ...all('brazier', [[-52, 20], [-12, 22], [70, 16], [-16, -14], [86, -6]]),
    ];
  },
};
// Scenery drawn whatever lies under it: the landmarks, which the scenes place clear of the roads
const LANDMARK = new Set(['wall', 'geode', 'mountain', 'aqueduct', 'windmill', 'honeyTree', 'stepStone', 'temple', 'obelisk', 'iceBridge', 'spire', 'pavilion', 'lanternTree', 'isle', 'observatory', 'arena', 'puff', 'prism', 'stairs']);

// --- The painting ----------------------------------------------------------------------------------
const SEA_TOP = rgb('#241c5a');
const SEA_BOT = rgb('#1f7fc6');
const CLOUD = C({ outline: '#8e96d6', shade: '#c3c8ee', body: '#eef0ff', light: '#ffffff' });

/**
 * A bank of cartoon clouds over a rectangle: round billows, outlined, shaded below, lit above.
 * A billow that would touch a realm already reached (`spare(x, y)`) is left out.
 */
function cloudBank(cv, x0, y0, x1, y1, seed, spare) {
  for (let y = y0; y <= y1; y += 18) {
    for (let x = x0; x <= x1; x += 22) {
      const bx = x + Math.round((hash(x, y, seed) - 0.5) * 10);
      const by = y + Math.round((hash(x, y, seed + 1) - 0.5) * 8);
      const r = 18 + Math.round(hash(x, y, seed + 2) * 9);
      if (bx + r < 0 || bx - r >= MAP_W || by + r < 0 || by - r >= MAP_H) continue;
      let touches = false;
      for (let a = 0; a < 12 && !touches; a++) {
        for (const k of [0, 0.5, 1.05]) if (spare(Math.round(bx + Math.cos(a / 1.91) * r * k), Math.round(by + Math.sin(a / 1.91) * r * k))) touches = true;
      }
      if (touches) continue;
      cv.disc(bx, by, r + 1, CLOUD.outline);
      cv.disc(bx, by + 1, r, CLOUD.shade);
      cv.disc(bx, by - 1, r - 1, CLOUD.body);
      cv.disc(bx - Math.round(r / 3), by - Math.round(r / 2.5), Math.max(2, Math.round(r / 3)), CLOUD.light);
    }
  }
}

/**
 * Paints the map into `canvas`. `realms` are `{ key, x, y }`, each realm's centre on the map;
 * `seen(key)` says which are out of the clouds; `stops` are the stages' places `{ x, y, realm }`;
 * `roads` are `{ from, to, walked }` between places (a place may carry its `realm`).
 */
export function paintWorldMap(canvas, { realms, seen, stops, roads }) {
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const cv = makeCanvas();

  // The sea: turquoise at the start, darkening to dusk at the summit, with a few wave marks
  const bands = Array.from({ length: 8 }, (_, b) => SEA_BOT.map((v, i) => Math.round(v + (SEA_TOP[i] - v) * (b / 7))));
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const b = Math.round((1 - y / MAP_H + (dither(x, y) - 0.5) * 0.1) * 7);
      cv.px(x, y, bands[Math.max(0, Math.min(7, b))]);
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i, 1, 31) * MAP_W);
    const y = Math.floor(hash(i, 2, 31) * MAP_H);
    const c = SEA_BOT.map((v, k) => Math.min(255, Math.round(v + (SEA_TOP[k] - v) * (1 - y / MAP_H)) + 40));
    cv.px(x, y, c); cv.px(x + 1, y - 1, c); cv.px(x + 2, y, c); cv.px(x + 3, y - 1, c);
  }

  // Each realm's land and water; its scenery comes after the roads, so trees can keep clear of them
  const placed = [];
  realms.forEach((r, i) => {
    const scene = SCENES[r.key];
    // A realm still under cloud would never be seen: its scene is not painted
    if (!scene || !seen(r.key)) return;
    cv.realm = i;
    const at = ([dx, dy]) => [r.x + dx, r.y + dy];
    for (const [kind, dx, dy, opt] of scene(cv, at)) placed.push({ kind, x: r.x + dx, y: r.y + dy, opt, realm: i });
  });
  // Nimbus's isles are scenery, but they are ground too: place them first so roads see them
  placed.sort((a, b) => a.y - b.y);
  for (const p of placed) {
    if (p.kind !== 'isle' && p.kind !== 'puff') continue;
    cv.realm = p.realm;
    PIECES[p.kind](cv, p.x, p.y, p.opt);
  }

  // Roads: a worn track on land, a plank bridge over water and lava; stepping stones until walked
  const road = (a, b, walked, bendBy, endsAt) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const bend = (hash(Math.round(a.x), Math.round(b.y), 17) - 0.5) * bendBy * len;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const cx = (a.x + b.x) / 2 + nx * bend;
    const cy = (a.y + b.y) / 2 + ny * bend;
    const steps = Math.ceil(len * 1.6);
    const bed = walked ? rgb('#f4e2a8') : rgb('#d8cdb0');
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = Math.round((1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x);
      const y = Math.round((1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y);
      if (endsAt(x, y)) return;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (cv.inside(x + dx, y + dy)) cv.keep[(y + dy) * MAP_W + x + dx] = 1;
      if (cv.inside(x, y) && cv.ground[y * MAP_W + x] === 1) {
        if (walked || s % 5 < 3) {
          cv.px(x - 1, y + 1, rgb('#5a4430'));
          cv.px(x, y, bed);
          cv.px(x + 1, y, bed);
        }
      } else if (s % 3 === 0) {
        for (let k = -2; k <= 2; k++) cv.px(Math.round(x + nx * k), Math.round(y + ny * k), walked ? P.woodHi : P.wood);
        cv.px(Math.round(x + nx * 3), Math.round(y + ny * 3) + 1, P.woodLo);
        cv.px(Math.round(x - nx * 3), Math.round(y - ny * 3) + 1, P.woodLo);
      }
    }
  };
  // A road toward a realm still under cloud ends where it reaches another realm's shore: the realm it
  // leads to may lie behind that one, and the road must not seem to lead there instead
  const realmAt = (x, y) => (cv.inside(x, y) ? cv.owner[y * MAP_W + x] - 1 : -1);
  for (const { from, to, walked } of roads) {
    const source = realms.findIndex((r) => r.key === from.realm);
    const promise = !seen(to.realm);
    road(from, to, walked, from.realm === to.realm ? 0.12 : 0.3, (x, y) => promise && realmAt(x, y) >= 0 && realmAt(x, y) !== source);
  }

  // Each stop stands on a small plaza
  for (const s of stops) {
    for (let dy = -9; dy <= 9; dy++) for (let dx = -12; dx <= 12; dx++) {
      const e = (dx / 12) ** 2 + (dy / 8) ** 2;
      if (e > 1) continue;
      const x = s.x + dx;
      const y = s.y + dy + 2;
      if (cv.inside(x, y)) cv.keep[y * MAP_W + x] = 1;
      cv.px(x, y, e > 0.72 ? rgb('#5a4430') : e > 0.5 && dy < 0 ? rgb('#fff2c8') : (x + y) % 4 === 0 ? rgb('#d8c890') : rgb('#efe2b0'));
    }
  }

  // The scenery, back to front; trees and the like skip a spot a road or stop has taken
  for (const p of placed) {
    if (p.kind === 'isle' || p.kind === 'puff') continue;
    if (!LANDMARK.has(p.kind)) {
      let clear = true;
      for (let dy = -10; dy <= 2 && clear; dy += 2) for (let dx = -5; dx <= 5; dx += 2) if (cv.inside(p.x + dx, p.y + dy) && cv.keep[(p.y + dy) * MAP_W + p.x + dx]) clear = false;
      if (!clear) continue;
    }
    PIECES[p.kind](cv, p.x, p.y, p.opt);
  }

  // Clouds over every realm not yet reached, built or still to come
  const reached = realms.map((r) => seen(r.key));
  const spare = (x, y) => {
    if (!cv.inside(x, y)) return false;
    const o = cv.owner[y * MAP_W + x];
    return o > 0 && reached[o - 1];
  };
  realms.forEach((r, i) => {
    if (!seen(r.key)) cloudBank(cv, r.x - 80, r.y - 60, r.x + 80, r.y + 60, i * 7 + 50, spare);
  });

  // A soft vignette: the sides fall away to deep violet
  const edge = rgb('#20184a');
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const d = Math.min(x, MAP_W - 1 - x) / 22;
    if (d >= 1 || dither(x, y) <= d) continue;
    const i = (y * MAP_W + x) * 4;
    cv.px(x, y, [0, 1, 2].map((k) => Math.round(cv.data[i + k] + (edge[k] - cv.data[i + k]) * 0.45)));
  }

  canvas.getContext('2d').putImageData(new ImageData(cv.data, MAP_W, MAP_H), 0, 0);
}
