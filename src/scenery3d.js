import * as THREE from 'three';
import { getBiomeTopTexture, getBiomeSideTexture, getWaterfallTexture } from './textures3d.js';

// Deterministic pseudo-random helper so every island's decor is consistent & tasteful
function hash(x, z, i = 0) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + i * 43.12) * 43758.5453;
  return v - Math.floor(v);
}

// Create a smoothly rounded rectangle THREE.Shape centered at (0,0)
function makeRoundedRectShape(w, d, radius) {
  const r = Math.min(radius, w * 0.42, d * 0.42);
  const hw = w / 2;
  const hd = d / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

export function makeRoundedSlab(w, depthY, d, radius, bevel = 0.14) {
  const shape = makeRoundedRectShape(Math.max(0.4, w - bevel * 2), Math.max(0.4, d - bevel * 2), radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.1, depthY - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.rotateX(Math.PI / 2);
  // Center vertically around Y = 0
  geo.computeBoundingBox();
  const cy = (geo.boundingBox.min.y + geo.boundingBox.max.y) * 0.5;
  geo.translate(0, -cy, 0);

  // Normalize top/side UVs cleanly into world-unit tiling (~3m per repeat)
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, pos.getX(i) / 3.4 + 0.5, pos.getZ(i) / 3.4 + 0.5);
    } else {
      uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / 3.6, pos.getY(i) / 2.6 + 0.5);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds an organic, Kirby / Mario 3D World–style rounded floating island with:
 * - Plush overhanging beveled turf/snow/sandstone cap
 * - Sculpted stepped rocky/stone cliff walls
 * - Multi-lobe rocky floating island underbelly + hanging vines / icicles / glowing crystals
 * - Subtle sunlit cobblestone path stones & perimeter whimsy!
 */
export function buildWhimsicalIsland(cfg, biomeKey, biome, animatedList) {
  const group = new THREE.Group();
  const { x, z, w, h, d, kind } = cfg;
  const isIce = kind === 'ice';
  const effectiveKey = isIce ? 'glacier' : biomeKey;

  const capH = Math.min(0.58, h * 0.34);
  const baseH = Math.max(0.5, h - capH * 0.72);
  const cornerR = Math.min(1.15, Math.min(w, d) * 0.24);

  const topTex = getBiomeTopTexture(effectiveKey, biome, 3.4, 3.4);
  const sideTex = getBiomeSideTexture(biomeKey, biome, 3.6, 2.6);

  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    color: '#ffffff',
    emissive: isIce ? '#32a8e8' : biomeKey === 'moonbloom' ? '#3d1054' : '#000000',
    emissiveIntensity: isIce ? 0.24 : biomeKey === 'moonbloom' ? 0.22 : 0,
    roughness: isIce ? 0.12 : 0.44,
    metalness: isIce ? 0.14 : 0.02,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    color: '#ffffff',
    roughness: 0.76,
    metalness: 0.02,
  });

  // 1. Plush overhanging rounded-bevel grass/turf cap
  const capGeo = makeRoundedSlab(w + 0.32, capH, d + 0.32, cornerR, 0.15);
  const capMesh = new THREE.Mesh(capGeo, topMat);
  capMesh.position.y = h / 2 - capH / 2 + 0.03;
  capMesh.receiveShadow = true;
  capMesh.castShadow = true;
  group.add(capMesh);

  // 2. Sculpted rounded cliff body beneath the overhang
  const baseGeo = makeRoundedSlab(w * 0.94, baseH, d * 0.94, cornerR * 0.85, 0.12);
  const baseMesh = new THREE.Mesh(baseGeo, sideMat);
  baseMesh.position.y = -capH * 0.38;
  baseMesh.receiveShadow = true;
  baseMesh.castShadow = true;
  group.add(baseMesh);

  // 3. Organic tapered floating-island rock underbelly (clustered low-poly boulders, not one sharp cone!)
  const rockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(biome.groundSide).multiplyScalar(0.84),
    roughness: 0.85,
  });
  const subRockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(biome.groundSide).multiplyScalar(0.68),
    roughness: 0.9,
  });

  if (w >= 4.5 && d >= 4.5) {
    const midGeo = makeRoundedSlab(w * 0.72, 1.1, d * 0.72, cornerR * 0.7, 0.18);
    const midMesh = new THREE.Mesh(midGeo, rockMat);
    midMesh.position.y = -h / 2 - 0.45;
    group.add(midMesh);

    // Organic sculpted rock lobes underneath!
    const lobeGeo = new THREE.DodecahedronGeometry(1, 0);
    const lobes = [
      [0, -h / 2 - 1.55, 0, Math.min(w, d) * 0.28, 1.35, Math.min(w, d) * 0.25],
      [-w * 0.22, -h / 2 - 1.15, d * 0.12, w * 0.16, 0.95, d * 0.16],
      [w * 0.22, -h / 2 - 1.2, -d * 0.1, w * 0.15, 1.0, d * 0.15],
    ];
    for (const [lx, ly, lz, sx, sy, sz] of lobes) {
      const m = new THREE.Mesh(lobeGeo, subRockMat);
      m.position.set(lx, ly, lz);
      m.scale.set(sx, sy, sz);
      m.rotation.set(0.2, hash(x + lx, z + lz) * 3, 0.15);
      group.add(m);
    }

    // Hanging vines (Sunpetal/Sunken/Moonbloom) OR sparkling icicles (Glacier) OR fluffy cloud collar (Nimbus)
    if (biomeKey === 'nimbus') {
      const cloudMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.9, transparent: true, opacity: 0.88 });
      const puffGeo = new THREE.SphereGeometry(0.95, 9, 7);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.scale.set(1.25, 0.65, 1.1);
        puff.position.set(Math.cos(a) * w * 0.36, -h / 2 - 0.4, Math.sin(a) * d * 0.36);
        group.add(puff);
      }
    } else if (biomeKey === 'glacier' || isIce) {
      const iceMat = new THREE.MeshStandardMaterial({ color: '#b5f7ff', emissive: '#38a8e8', emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.85 });
      const icGeo = new THREE.ConeGeometry(0.22, 1.6, 6);
      for (let i = 0; i < 5; i++) {
        const vx = (hash(x, z, i) - 0.5) * w * 0.72;
        const vz = d * 0.44;
        const ic = new THREE.Mesh(icGeo, iceMat);
        ic.rotation.x = Math.PI;
        ic.scale.setScalar(0.7 + hash(x, z, i + 10) * 0.7);
        ic.position.set(vx, -h / 2 - 0.5, vz);
        group.add(ic);
      }
    } else if (biomeKey === 'sunpetal' || biomeKey === 'sunken' || biomeKey === 'moonbloom') {
      const vineCol = biomeKey === 'moonbloom' ? '#5effc8' : '#3eb85d';
      const vineMat = new THREE.MeshStandardMaterial({
        color: vineCol,
        emissive: biomeKey === 'moonbloom' ? '#1fa87a' : '#000000',
        emissiveIntensity: biomeKey === 'moonbloom' ? 0.4 : 0,
        roughness: 0.5,
      });
      const leafGeo = new THREE.SphereGeometry(0.16, 6, 5);
      for (let i = 0; i < 4; i++) {
        const vx = (hash(x, z, i + 3) - 0.5) * w * 0.72;
        const vz = d * 0.47;
        const len = 3 + Math.floor(hash(x, z, i + 9) * 3);
        for (let k = 0; k < len; k++) {
          const leaf = new THREE.Mesh(leafGeo, vineMat);
          leaf.scale.set(0.85, 1.35, 0.55);
          leaf.position.set(vx + Math.sin(k * 0.9) * 0.12, h / 2 - 0.45 - k * 0.42, vz);
          group.add(leaf);
        }
      }
    }
  }

  // 4. Whimsical Island Surface Dressing (cobblestone stepping path, fences, lanterns, trees, flowers, mushrooms!)
  const topY = h / 2;
  if (w >= 6 && d >= 6) {
    _dressIslandSurface(group, w, d, topY, x, z, biomeKey, biome, animatedList);
  } else if (w >= 3.5 && d >= 3.5) {
    // Small stepping islands get cute corner flowers/pebbles
    _addFlowerCluster(group, -w * 0.34, topY, -d * 0.34, biomeKey, biome);
    _addFlowerCluster(group, w * 0.34, topY, -d * 0.34, biomeKey, biome);
  }

  return group;
}

function _dressIslandSurface(group, w, d, topY, wx, wz, biomeKey, biome, animatedList) {
  // Subtle cobbled stepping-stone trail running across the island!
  const stoneMat = new THREE.MeshStandardMaterial({
    color: biomeKey === 'sunpetal' ? '#e8d8b8' : biomeKey === 'glacier' ? '#d4fbff' : biomeKey === 'moonbloom' ? '#9e70cc' : '#d6c6a8',
    roughness: 0.6,
  });
  const stoneGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.08, 8);
  const steps = Math.max(2, Math.floor(w / 2.6));
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    const sx = -w * 0.35 + t * w * 0.7;
    const sz = Math.sin(t * Math.PI * 1.4 + wx * 0.2) * Math.min(1.1, d * 0.16);
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.scale.set(1.15, 1, 0.82);
    st.position.set(sx, topY + 0.03, sz);
    st.receiveShadow = true;
    group.add(st);
  }

  // Back-edge charming wooden fence / stone balustrade (leaves gameplay lane 100% open!)
  if (w >= 8 && (biomeKey === 'sunpetal' || biomeKey === 'nimbus' || biomeKey === 'sunken')) {
    const postMat = new THREE.MeshStandardMaterial({
      color: biomeKey === 'sunpetal' ? '#9e683b' : biomeKey === 'nimbus' ? '#fff3d6' : '#a89b82',
      roughness: 0.62,
    });
    const fz = -d / 2 + 0.42;
    const span = Math.min(w * 0.44, 4.2);
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.82, 7);
    for (let px = -span / 2; px <= span / 2 + 0.01; px += span / 3) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, topY + 0.41, fz);
      post.castShadow = true;
      group.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span + 0.12, 0.1, 0.08), postMat);
    rail.position.set(0, topY + 0.62, fz);
    group.add(rail);
    const rail2 = rail.clone();
    rail2.position.y = topY + 0.36;
    group.add(rail2);
  }

  // Left & Right back-corner signature Biome Trees / Lanterns / Crystal Spires / Toadstools!
  const backCorners = [
    [-w / 2 + 1.05, -d / 2 + 1.05, 1.05],
    [w / 2 - 1.05, -d / 2 + 1.05, 0.9],
  ];
  backCorners.forEach(([cx, cz, sc], idx) => {
    if (biomeKey === 'sunpetal') {
      const tree = buildStylizedTree(biome.groundAccent, '#8f5830', idx === 0 ? '#ff85c4' : '#ffe45c', sc);
      tree.position.set(cx, topY, cz);
      group.add(tree);
      if (animatedList) animatedList.push({ type: 'sway', mesh: tree, phase: wx + idx * 2 });
    } else if (biomeKey === 'moonbloom') {
      const shroom = buildGiantToadstool(idx === 0 ? '#ff6ec7' : '#80f5ff', '#ffe875', sc * 1.15);
      shroom.position.set(cx, topY, cz);
      group.add(shroom);
    } else if (biomeKey === 'glacier') {
      const pine = buildSnowyPine(sc * 1.05);
      pine.position.set(cx, topY, cz);
      group.add(pine);
    } else if (biomeKey === 'sunken') {
      const col = buildRuinColumn(sc * (idx === 0 ? 1.1 : 0.85));
      col.position.set(cx, topY, cz);
      group.add(col);
    } else if (biomeKey === 'nimbus') {
      const col = buildNimbusPillar(sc);
      col.position.set(cx, topY, cz);
      group.add(col);
    } else {
      const spire = buildCitadelSpire(biome.groundAccent, sc);
      spire.position.set(cx, topY, cz);
      group.add(spire);
    }
  });

  // Cozy warm glowing Lantern Post near front-left edge on wider islands!
  if (w >= 9) {
    const lantern = buildLanternPost(biomeKey === 'moonbloom' ? '#5effc8' : biomeKey === 'glacier' ? '#78f5ff' : '#ffe370');
    lantern.position.set(-w / 2 + 0.9, topY, d / 2 - 0.9);
    group.add(lantern);
  }

  // Lush foreground & corner wildflower / tiny mushroom / crystal pebble tufts!
  _addFlowerCluster(group, -w * 0.36, topY, d * 0.36, biomeKey, biome);
  _addFlowerCluster(group, w * 0.36, topY, d * 0.36, biomeKey, biome);
  if (w >= 9) {
    _addFlowerCluster(group, 0, topY, -d * 0.36, biomeKey, biome);
  }
}

export function buildStylizedTree(leafCol = '#7bf586', trunkCol = '#8f5830', blossomCol = '#ff85c4', scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, 1.45, 8),
    new THREE.MeshStandardMaterial({ color: trunkCol, roughness: 0.72 })
  );
  trunk.position.y = 0.72;
  trunk.castShadow = true;
  g.add(trunk);

  const lMat = new THREE.MeshStandardMaterial({ color: leafCol, emissive: '#144d24', emissiveIntensity: 0.14, roughness: 0.34 });
  const lMatHi = new THREE.MeshStandardMaterial({ color: new THREE.Color(leafCol).offsetHSL(0.03, 0, 0.1), roughness: 0.3 });
  const puffs = [
    [0, 1.72, 0, 0.86, lMat],
    [-0.48, 1.44, 0.25, 0.56, lMatHi],
    [0.46, 1.48, -0.22, 0.6, lMat],
    [0.12, 1.56, 0.44, 0.48, lMatHi],
    [-0.18, 2.08, -0.1, 0.52, lMatHi],
  ];
  for (const [px, py, pz, pr, mat] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 11, 9), mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  }

  // Cute glowing fruit/blossom dots!
  const bMat = new THREE.MeshStandardMaterial({ color: blossomCol, emissive: blossomCol, emissiveIntensity: 0.5 });
  const bGeo = new THREE.SphereGeometry(0.14, 7, 6);
  for (const [bx, by, bz] of [[0.35, 1.78, 0.52], [-0.45, 1.62, 0.48], [0.1, 2.25, 0.3]]) {
    const b = new THREE.Mesh(bGeo, bMat);
    b.position.set(bx, by, bz);
    g.add(b);
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildSnowyPine(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.9, 7), new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.8 }));
  trunk.position.y = 0.45;
  g.add(trunk);
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2b8a82', roughness: 0.45 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#eefaff', emissive: '#6ec8f0', emissiveIntensity: 0.16, roughness: 0.25 });
  for (let i = 0; i < 3; i++) {
    const r = 0.92 - i * 0.24;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, 0.95, 8), pineMat);
    c.position.y = 1.05 + i * 0.58;
    c.castShadow = true;
    g.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.84, 0.38, 8), snowMat);
    cap.position.y = 1.38 + i * 0.58;
    g.add(cap);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildGiantToadstool(capCol = '#ff6ec7', spotCol = '#ffe875', scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 1.45, 10),
    new THREE.MeshStandardMaterial({ color: '#f5e8ff', emissive: '#6e3ba8', emissiveIntensity: 0.18, roughness: 0.38 })
  );
  stem.position.y = 0.72;
  g.add(stem);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: capCol, emissive: capCol, emissiveIntensity: 0.42, roughness: 0.22 })
  );
  cap.position.y = 1.25;
  g.add(cap);
  const sMat = new THREE.MeshStandardMaterial({ color: spotCol, emissive: spotCol, emissiveIntensity: 0.8 });
  const sGeo = new THREE.SphereGeometry(0.16, 7, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = new THREE.Mesh(sGeo, sMat);
    sp.scale.set(1, 0.5, 1);
    sp.position.set(Math.cos(a) * 0.52, 1.85, Math.sin(a) * 0.52);
    g.add(sp);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildRuinColumn(scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#c9b79c', roughness: 0.65 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.85), mat);
  base.position.y = 0.14;
  g.add(base);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 2.0, 10), mat);
  shaft.position.y = 1.15;
  shaft.castShadow = true;
  g.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 16), new THREE.MeshStandardMaterial({ color: '#ffd452', emissive: '#ffd452', emissiveIntensity: 0.7 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.5;
  g.add(ring);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.82), mat);
  top.position.y = 2.22;
  g.add(top);
  g.scale.setScalar(scale);
  return g;
}

export function buildNimbusPillar(scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#fff4dc', roughness: 0.32 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd452', emissive: '#c48312', emissiveIntensity: 0.45, roughness: 0.2 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.9, 10), mat);
  shaft.position.y = 0.95;
  g.add(shaft);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), gold);
  orb.position.y = 2.35;
  g.add(orb);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 20), gold);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.95;
  g.add(halo);
  g.scale.setScalar(scale);
  return g;
}

export function buildCitadelSpire(accent = '#ff5775', scale = 1) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#2b1c3d', roughness: 0.45, metalness: 0.2 });
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.8 });
  const ob = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 6), dark);
  ob.position.y = 1.2;
  g.add(ob);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glow);
  gem.position.y = 2.65;
  g.add(gem);
  g.scale.setScalar(scale);
  return g;
}

export function buildLanternPost(glowColor = '#ffe370') {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#6b472e', roughness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.55, 7), wood);
  pole.position.y = 0.78;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), wood);
  arm.position.set(0.2, 1.5, 0);
  g.add(arm);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: glowColor, emissiveIntensity: 1.0 })
  );
  lamp.position.set(0.42, 1.32, 0);
  g.add(lamp);
  return g;
}

function _addFlowerCluster(group, x, topY, z, biomeKey, biome) {
  const fCols = biomeKey === 'sunpetal'
    ? ['#ff85c4', '#ffe55c', '#ffffff']
    : biomeKey === 'glacier'
    ? ['#ffffff', '#8cf2ff', '#c9e8ff']
    : biomeKey === 'moonbloom'
    ? ['#5effc8', '#ff8cd9', '#ffe875']
    : [biome.groundAccent, '#ffffff', '#ffd452'];

  const stemMat = new THREE.MeshStandardMaterial({
    color: biomeKey === 'glacier' ? '#7be3ff' : biomeKey === 'moonbloom' ? '#5effc8' : '#32a852',
    roughness: 0.5,
  });
  const stemGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.34, 5);
  const headGeo = new THREE.SphereGeometry(0.14, 7, 6);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + x * 0.4;
    const fx = x + Math.cos(a) * 0.28;
    const fz = z + Math.sin(a) * 0.28;
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(fx, topY + 0.16, fz);
    stem.rotation.z = (i - 1) * 0.16;
    group.add(stem);

    const m = new THREE.Mesh(
      headGeo,
      new THREE.MeshStandardMaterial({ color: fCols[i % fCols.length], emissive: fCols[i % fCols.length], emissiveIntensity: 0.38, roughness: 0.28 })
    );
    m.scale.set(1.15, 0.72, 1.15);
    m.position.set(fx, topY + 0.34, fz);
    group.add(m);
  }

  // Cute tiny mossy stone / spotted mini-toadstool beside flowerbed!
  if (biomeKey === 'sunpetal' || biomeKey === 'moonbloom') {
    const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#fff4df', roughness: 0.5 }));
    mStem.position.set(x + 0.36, topY + 0.09, z - 0.18);
    group.add(mStem);
    const mCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: biomeKey === 'moonbloom' ? '#78f5ff' : '#ff578c', emissive: '#6e1435', emissiveIntensity: 0.25 })
    );
    mCap.position.set(x + 0.36, topY + 0.16, z - 0.18);
    group.add(mCap);
  }
}

/**
 * Handcrafted World Set-Pieces & Landmarks placed in levels3d.js!
 */
export function buildLandmarkProp(cfg, biome, animatedList) {
  const g = new THREE.Group();
  const kind = cfg.kind;

  if (kind === 'arch') {
    // Grand Gateway Arch with carved pedestals, accent rings, and hanging fairy lanterns!
    const mat = new THREE.MeshStandardMaterial({ color: biome.platformColor, roughness: 0.38 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#ffe570', emissive: '#a86e10', emissiveIntensity: 0.35, roughness: 0.25 });
    const glow = new THREE.MeshStandardMaterial({ color: biome.groundAccent, emissive: biome.groundAccent, emissiveIntensity: 0.72 });
    const span = cfg.span || 3.8;
    const height = cfg.height || 3.4;
    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), mat);
      base.position.set(0, 0.22, side * (span / 2));
      g.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, height, 10), mat);
      col.position.set(0, height / 2, side * (span / 2));
      col.castShadow = true;
      g.add(col);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, height - 0.15, side * (span / 2));
      g.add(collar);
    }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(span / 2, 0.26, 10, 24, Math.PI), mat);
    arc.rotation.y = Math.PI / 2;
    arc.position.y = height;
    g.add(arc);
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), glow);
    keystone.position.y = height + span / 2;
    g.add(keystone);
  } else if (kind === 'waterfall') {
    // Sparkling animated scrolling-foam waterfall with cliff-lip crest & soft mist puffs!
    const height = cfg.height || 7.5;
    const width = cfg.width || 2.0;
    const wfTex = getWaterfallTexture().clone();
    wfTex.needsUpdate = true;
    const waterMat = new THREE.MeshStandardMaterial({
      map: wfTex,
      color: '#a8fbff',
      emissive: '#1fa8e8',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.84,
      roughness: 0.1,
    });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.26), waterMat);
    sheet.position.y = -height / 2;
    g.add(sheet);

    // Smooth curved waterfall lip at cliff edge
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, width, 10), waterMat);
    lip.rotation.z = Math.PI / 2;
    lip.position.set(0, -0.05, -0.05);
    g.add(lip);

    const mistMat = new THREE.MeshBasicMaterial({ color: '#f0feff', transparent: true, opacity: 0.62 });
    const mistGroup = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.36 + (i % 2) * 0.16, 8, 7), mistMat);
      puff.position.set((i - 2) * (width * 0.24), -0.08 + (i % 2) * 0.12, 0.18);
      mistGroup.add(puff);
    }
    g.add(mistGroup);
    if (animatedList) animatedList.push({ type: 'waterfall', mesh: mistGroup, sheet, tex: wfTex, phase: cfg.x });
  } else if (kind === 'windmill') {
    // Charming cottage sky-windmill with stone base, cozy round window, doorway & spinning sails!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 0.7, 10), new THREE.MeshStandardMaterial({ color: '#9c8c7c', roughness: 0.75 }));
    base.position.y = 0.35;
    g.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.78, 3.2, 10), new THREE.MeshStandardMaterial({ color: '#fff5e0', roughness: 0.42 }));
    tower.position.y = 2.0;
    tower.castShadow = true;
    g.add(tower);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.14), new THREE.MeshStandardMaterial({ color: '#8f552e', roughness: 0.7 }));
    door.position.set(0, 0.92, 0.72);
    g.add(door);
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ color: '#ffe878' }));
    win.position.set(0, 2.15, 0.62);
    g.add(win);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.05, 10), new THREE.MeshStandardMaterial({ color: '#ff6b98', roughness: 0.32 }));
    roof.position.y = 4.05;
    g.add(roof);
    const blades = new THREE.Group();
    blades.position.set(0, 3.05, 0.62);
    const sailMat = new THREE.MeshStandardMaterial({ color: '#ffe570', emissive: '#c48312', emissiveIntensity: 0.35, roughness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.08), sailMat);
      sail.position.set(Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0);
      sail.rotation.z = -a;
      blades.add(sail);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: '#ffd452', roughness: 0.25 }));
    blades.add(hub);
    g.add(blades);
    if (animatedList) animatedList.push({ type: 'spinZ', mesh: blades, speed: 1.25 });
  } else if (kind === 'signpost') {
    const wood = new THREE.MeshStandardMaterial({ color: '#8f5830', roughness: 0.72 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 7), wood);
    post.position.y = 0.58;
    g.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.1), new THREE.MeshStandardMaterial({ color: '#e8c488', roughness: 0.6 }));
    board.position.set(0.12, 0.95, 0.06);
    board.rotation.z = -0.06;
    g.add(board);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 4), new THREE.MeshStandardMaterial({ color: '#ffd452', emissive: '#c48312', emissiveIntensity: 0.4 }));
    arrow.rotation.z = -Math.PI / 2;
    arrow.position.set(0.62, 0.95, 0.06);
    g.add(arrow);
  } else if (kind === 'butterfly') {
    const bGroup = new THREE.Group();
    const wingMat = new THREE.MeshBasicMaterial({ color: cfg.color || '#ff9ce6', side: THREE.DoubleSide });
    const wGeo = new THREE.CircleGeometry(0.22, 8);
    const lw = new THREE.Mesh(wGeo, wingMat);
    lw.position.x = -0.14;
    const rw = new THREE.Mesh(wGeo, wingMat);
    rw.position.x = 0.14;
    bGroup.add(lw, rw);
    g.add(bGroup);
    if (animatedList) {
      animatedList.push({
        type: 'butterfly',
        mesh: bGroup,
        lw, rw,
        homeX: cfg.x, homeY: cfg.y, homeZ: cfg.z,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  g.position.set(cfg.x, cfg.y, cfg.z);
  if (cfg.rotY) g.rotation.y = cfg.rotY;
  return g;
}

/**
 * Builds a radiant Sun / Crescent Moon & glowing Sky Horizon Rings + Aurora!
 */
export function buildSkyCelestials(biomeKey, biome) {
  const g = new THREE.Group();

  // Radiant Sun or Enchanted Moon high in the vista!
  const isNight = biomeKey === 'glacier' || biomeKey === 'moonbloom' || biomeKey === 'citadel' || biomeKey === 'summit';
  const sunCol = isNight ? '#d8f6ff' : '#fff8c9';
  const haloCol = isNight ? biome.groundAccent : '#ffd452';

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: sunCol })
  );
  orb.position.set(42, 34, -74);
  g.add(orb);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(6.4, 9.5, 28),
    new THREE.MeshBasicMaterial({ color: haloCol, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.position.copy(orb.position);
  g.add(halo);

  // Shimmering Rainbow / Aurora Ribbon arching across the sky!
  const ribbonCols = biomeKey === 'glacier' || biomeKey === 'moonbloom'
    ? ['#5effc8', '#78f5ff', '#c57dff']
    : ['#ff85c4', '#ffd452', '#78f5ff'];
  ribbonCols.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(58 + i * 2.4, 0.65, 8, 48, Math.PI),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22 - i * 0.04, depthWrite: false })
    );
    arc.position.set(28, -8, -68);
    arc.rotation.z = 0.08;
    g.add(arc);
  });

  return g;
}
