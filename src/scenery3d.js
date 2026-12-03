import * as THREE from 'three';
import { getBiomeTopTexture, getOuterGroundTexture, getBiomeSideTexture, getWaterfallTexture, getPaintedPanoramaTexture } from './textures3d.js';
import { getBasicMat, getStdMat } from './gpuPool.js';

function hash(x, z, i = 0) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + i * 43.12) * 43758.5453;
  return v - Math.floor(v);
}

function shared(geo) {
  geo.userData.shared = true;
  return geo;
}

// ===== SCULPTED ORGANIC SHARED GEOMETRIES (Zero Spheres-on-Sticks, Zero Per-Tree Allocations!) =====

// Organic wind-swept faceted leafy canopy bough (flared leafy skirt, gently ruffled crown — Nintendo/Zelda vibe!)
function createLeafBoughGeometry(seed = 1) {
  const g = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    // Organic lobed leaf clusters instead of a smooth ball!
    const lobe = 1 + 0.19 * Math.sin(ang * 5 + seed) + 0.12 * Math.cos(ang * 3 - y * 2.2 + seed);
    // Flatten underside slightly into a broad leafy skirt and crown slightly at top
    if (y < 0) {
      y *= 0.52;
      x *= 1.18 * lobe;
      z *= 1.18 * lobe;
    } else {
      y *= 0.86;
      const taper = 1 - y * 0.24;
      x *= taper * lobe;
      z *= taper * lobe;
    }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return shared(g);
}

// Tapered flared tree trunk with natural root flare & subtle storybook lean
function createFlaredTrunkGeometry() {
  const g = new THREE.CylinderGeometry(0.16, 0.44, 1.8, 7, 3);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = (y + 0.9) / 1.8; // 0 at base -> 1 at top
    // Root flare near bottom + gentle organic curve
    if (t < 0.25) {
      const flare = 1 + (0.25 - t) * 1.4;
      x *= flare;
      z *= flare;
    }
    x += Math.sin(t * Math.PI) * 0.09;
    pos.setXYZ(i, x, y + 0.9, z);
  }
  g.computeVertexNormals();
  return shared(g);
}

// Sculpted mossy boulder geometry
function createBoulderGeometry() {
  const g = new THREE.DodecahedronGeometry(0.75, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * 1.15, y * 0.72, z * 0.96);
  }
  g.computeVertexNormals();
  return shared(g);
}

// Sculpted leafy bush geometry (ruffled organic shrub, not round spheres)
function createBushGeometry() {
  const g = new THREE.IcosahedronGeometry(0.68, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const ruffle = 1 + 0.18 * Math.sin(a * 4 + y * 3);
    if (y < 0) y *= 0.4;
    else y *= 0.85;
    pos.setXYZ(i, x * 1.2 * ruffle, y + 0.28, z * 1.1 * ruffle);
  }
  g.computeVertexNormals();
  return shared(g);
}

const SGEO = {
  trunk: createFlaredTrunkGeometry(),
  boughA: createLeafBoughGeometry(1.1),
  boughB: createLeafBoughGeometry(2.7),
  bush: createBushGeometry(),
  boulder: createBoulderGeometry(),
  branch: shared(new THREE.CylinderGeometry(0.06, 0.11, 0.75, 5)),
  blossom: shared(new THREE.OctahedronGeometry(0.14, 0)),
  pineCone: shared(new THREE.ConeGeometry(1.0, 1.0, 7)),
  pineTrunk: shared(new THREE.CylinderGeometry(0.14, 0.28, 1.0, 6)),
  mushStem: shared(new THREE.CylinderGeometry(0.2, 0.34, 1.65, 9)),
  mushGills: shared(new THREE.CylinderGeometry(0.9, 0.22, 0.16, 12)),
  mushCap: shared(new THREE.SphereGeometry(0.98, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.54)),
  mushSpot: shared(new THREE.SphereGeometry(0.15, 6, 5)),
  miniStem: shared(new THREE.CylinderGeometry(0.045, 0.075, 0.28, 6)),
  miniCap: shared(new THREE.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.54)),
  flowerStem: shared(new THREE.CylinderGeometry(0.028, 0.038, 0.36, 5)),
  flowerHead: shared(new THREE.OctahedronGeometry(0.13, 0)),
  stepStone: shared(new THREE.CylinderGeometry(0.45, 0.52, 0.08, 8)),
  fencePost: shared(new THREE.CylinderGeometry(0.08, 0.1, 0.82, 6)),
  lanternPole: shared(new THREE.CylinderGeometry(0.06, 0.09, 1.55, 7)),
  lanternArm: shared(new THREE.BoxGeometry(0.5, 0.08, 0.08)),
  lanternOrb: shared(new THREE.SphereGeometry(0.2, 9, 7)),
  ruinBase: shared(new THREE.BoxGeometry(0.85, 0.28, 0.85)),
  ruinShaft: shared(new THREE.CylinderGeometry(0.28, 0.33, 2.0, 9)),
  ruinRing: shared(new THREE.TorusGeometry(0.35, 0.05, 6, 14)),
  spireCone: shared(new THREE.ConeGeometry(0.42, 2.4, 6)),
  spireGem: shared(new THREE.OctahedronGeometry(0.32, 0)),
};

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
  geo.computeBoundingBox();
  const cy = (geo.boundingBox.min.y + geo.boundingBox.max.y) * 0.5;
  geo.translate(0, -cy, 0);

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) uv.setXY(i, pos.getX(i) / 3.4 + 0.5, pos.getZ(i) / 3.4 + 0.5);
    else uv.setXY(i, (pos.getX(i) + pos.getZ(i)) / 3.6, pos.getY(i) / 2.6 + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds a grounded BIOME TERRACE / GRASSY KNOLL / TEMPLE DAIS / SKY-ISLAND
 */
export function buildWhimsicalIsland(cfg, biomeKey, biome, animatedList) {
  const group = new THREE.Group();
  const { x, y, z, w, h, d, kind } = cfg;
  const isIce = kind === 'ice';
  const isSkyRealm = biomeKey === 'nimbus' || biomeKey === 'citadel' || biomeKey === 'summit';
  const effectiveKey = isIce ? 'glacier' : biomeKey;
  const topWorldY = y + h / 2;

  const capH = Math.min(0.46, h * 0.3);
  const cornerR = Math.min(1.4, Math.min(w, d) * 0.28);

  const topTex = getBiomeTopTexture(effectiveKey, biome, 3.4, 3.4);
  const sideTex = getBiomeSideTexture(biomeKey, biome, 3.6, 2.6);

  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    color: '#ffffff',
    emissive: isIce ? '#32a8e8' : biomeKey === 'moonbloom' ? '#3d1054' : '#000000',
    emissiveIntensity: isIce ? 0.22 : biomeKey === 'moonbloom' ? 0.2 : 0,
    roughness: isIce ? 0.12 : 0.52,
    metalness: isIce ? 0.14 : 0.02,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    color: '#ffffff',
    roughness: 0.78,
  });

  if (!isSkyRealm && topWorldY <= 0.2 && !isIce) {
    // Distinct sunlit clearing bordered by a warm natural earthen/stone bevel lip so playable ground reads effortlessly!
    const rimGeo = makeRoundedSlab(w + 0.62, 0.14, d + 0.62, cornerR + 0.1, 0.06);
    const rimMesh = new THREE.Mesh(rimGeo, getStdMat(biome.groundSide, 0.82));
    rimMesh.position.y = h / 2 - 0.16;
    rimMesh.receiveShadow = true;
    group.add(rimMesh);

    const turfGeo = makeRoundedSlab(w + 0.36, 0.22, d + 0.36, cornerR, 0.08);
    const turfMesh = new THREE.Mesh(turfGeo, topMat);
    turfMesh.position.y = h / 2 - 0.1;
    turfMesh.receiveShadow = true;
    group.add(turfMesh);
  } else {
    const capGeo = makeRoundedSlab(w + 0.26, capH, d + 0.26, cornerR, 0.14);
    const capMesh = new THREE.Mesh(capGeo, topMat);
    capMesh.position.y = h / 2 - capH / 2 + 0.02;
    capMesh.receiveShadow = true;
    capMesh.castShadow = true;
    group.add(capMesh);

    if (isSkyRealm) {
      const baseGeo = makeRoundedSlab(w * 0.92, Math.max(0.8, h), d * 0.92, cornerR * 0.85, 0.14);
      const baseMesh = new THREE.Mesh(baseGeo, sideMat);
      baseMesh.position.y = -capH * 0.35;
      group.add(baseMesh);
      if (biomeKey === 'nimbus') {
        const cloudMat = getStdMat('#fff8ec', 0.9, 0, '#000000', 0, 0.9);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(SGEO.bush, cloudMat);
          puff.scale.set(1.7, 0.95, 1.5);
          puff.position.set(Math.cos(a) * w * 0.36, -h / 2 - 0.6, Math.sin(a) * d * 0.36);
          group.add(puff);
        }
      }
    } else {
      const skirtH = Math.max(1.2, topWorldY + 1.2);
      const skirtGeo = makeRoundedSlab(w * 1.02, skirtH, d * 1.02, cornerR * 0.9, 0.18);
      const skirtMesh = new THREE.Mesh(skirtGeo, sideMat);
      skirtMesh.position.y = h / 2 - capH * 0.6 - skirtH / 2;
      skirtMesh.receiveShadow = true;
      skirtMesh.castShadow = true;
      group.add(skirtMesh);

      const rockMat = getStdMat(biome.groundSide, 0.85, 0.02);
      for (let i = 0; i < 4; i++) {
        const bx = (i % 2 === 0 ? -1 : 1) * (w * 0.44);
        const bz = (i < 2 ? 1 : -1) * (d * 0.46);
        const b = new THREE.Mesh(SGEO.boulder, rockMat);
        b.position.set(bx, h / 2 - topWorldY + 0.18, bz);
        group.add(b);
      }
    }
  }

  const topY = h / 2;
  if (w >= 6 && d >= 6) {
    _dressTerraceSurface(group, w, d, topY, x, z, biomeKey, biome, animatedList);
  } else if (w >= 3.5 && d >= 3.5) {
    _addFlowerCluster(group, -w * 0.34, topY, -d * 0.34, biomeKey, biome);
    _addFlowerCluster(group, w * 0.34, topY, -d * 0.34, biomeKey, biome);
  }

  return group;
}

function _dressTerraceSurface(group, w, d, topY, wx, wz, biomeKey, biome, animatedList) {
  const stoneCol = biomeKey === 'sunpetal' ? '#eadab8' : biomeKey === 'glacier' ? '#d4fbff' : biomeKey === 'moonbloom' ? '#9e70cc' : '#d6c6a8';
  const stoneMat = getStdMat(stoneCol, 0.62, 0.02);
  const steps = Math.max(2, Math.floor(w / 2.4));
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    const sx = -w * 0.36 + t * w * 0.72;
    const sz = Math.sin(t * Math.PI * 1.3 + wx * 0.2) * Math.min(1.0, d * 0.14);
    const st = new THREE.Mesh(SGEO.stepStone, stoneMat);
    st.scale.set(1.2, 1, 0.85);
    st.position.set(sx, topY + 0.03, sz);
    st.receiveShadow = true;
    group.add(st);
  }

  if (w >= 8 && (biomeKey === 'sunpetal' || biomeKey === 'nimbus' || biomeKey === 'sunken')) {
    const postMat = getStdMat(biomeKey === 'sunpetal' ? '#9e683b' : biomeKey === 'nimbus' ? '#fff3d6' : '#a89b82', 0.65);
    const fz = -d / 2 + 0.45;
    const span = Math.min(w * 0.42, 4.2);
    for (let px = -span / 2; px <= span / 2 + 0.01; px += span / 3) {
      const post = new THREE.Mesh(SGEO.fencePost, postMat);
      post.position.set(px, topY + 0.41, fz);
      post.castShadow = true;
      group.add(post);
    }
    const railGeo = new THREE.BoxGeometry(span + 0.12, 0.1, 0.08);
    const rail = new THREE.Mesh(railGeo, postMat);
    rail.position.set(0, topY + 0.62, fz);
    group.add(rail);
    const rail2 = new THREE.Mesh(railGeo, postMat);
    rail2.position.set(0, topY + 0.36, fz);
    group.add(rail2);
  }

  const backCorners = [
    [-w / 2 + 1.0, -d / 2 + 1.0, 1.08],
    [w / 2 - 1.0, -d / 2 + 1.0, 0.94],
  ];
  backCorners.forEach(([cx, cz, sc], idx) => {
    const prop = _makeBiomeTreeOrPillar(biomeKey, biome, sc, Math.abs(Math.round(wx)) + idx);
    prop.position.set(cx, topY, cz);
    group.add(prop);
    if (biomeKey === 'sunpetal' && animatedList) {
      animatedList.push({ type: 'sway', mesh: prop, phase: wx + idx * 2 });
    }
  });

  if (w >= 9) {
    const lantern = buildLanternPost(biomeKey === 'moonbloom' ? '#5effc8' : biomeKey === 'glacier' ? '#78f5ff' : '#ffe370');
    lantern.position.set(-w / 2 + 0.9, topY, d / 2 - 0.9);
    group.add(lantern);
  }

  _addFlowerCluster(group, -w * 0.36, topY, d * 0.36, biomeKey, biome);
  _addFlowerCluster(group, w * 0.36, topY, d * 0.36, biomeKey, biome);
  if (w >= 9) _addFlowerCluster(group, 0, topY, -d * 0.36, biomeKey, biome);
}

function _makeBiomeTreeOrPillar(biomeKey, biome, scale = 1, variant = 0) {
  if (biomeKey === 'sunpetal') {
    const palettes = [
      ['#4cd96e', '#76f284', '#ff85c4', 'oak'],
      ['#3ec464', '#65e878', '#ffe55c', 'tall'],
      ['#63e67c', '#98fc94', '#ffa6d8', 'oak'],
      ['#ff9cd4', '#ffc7e6', '#fff4a3', 'sakura'], // Occasional whimsical sakura tree!
    ];
    const p = palettes[variant % palettes.length];
    return buildStylizedTree(p[0], p[1], '#82502c', p[2], scale, p[3]);
  }
  if (biomeKey === 'glacier') return buildSnowyPine(scale * 1.1);
  if (biomeKey === 'moonbloom') return buildGiantToadstool(variant % 2 === 0 ? '#ff6ec7' : '#80f5ff', '#ffe875', scale * 1.15);
  if (biomeKey === 'sunken') {
    return variant % 2 === 0 ? buildRuinColumn(scale) : buildStylizedTree('#3da862', '#64cc78', '#6b4528', '#ffd452', scale * 0.95, 'oak');
  }
  if (biomeKey === 'nimbus') return buildNimbusPillar(scale);
  return buildCitadelSpire(biome.groundAccent, scale);
}

/**
 * Non-spherical, sculpted storybook tree with flared trunk, side branch,
 * tiered organic leafy boughs (not balls!), and delicate blossoms!
 */
export function buildStylizedTree(leafCol = '#4cd96e', hiLeafCol = '#76f284', trunkCol = '#82502c', blossomCol = '#ff85c4', scale = 1, style = 'oak') {
  const g = new THREE.Group();
  const trunkMat = getStdMat(trunkCol, 0.78, 0.02);
  const lowMat = getStdMat(leafCol, 0.42, 0.02, '#103d1d', 0.12);
  const hiMat = getStdMat(hiLeafCol, 0.36, 0.02, '#184d26', 0.1);

  const trunk = new THREE.Mesh(SGEO.trunk, trunkMat);
  trunk.scale.set(1, style === 'tall' ? 1.25 : 1.0, 1);
  trunk.castShadow = true;
  g.add(trunk);

  // Cute forked side branch
  const branch = new THREE.Mesh(SGEO.branch, trunkMat);
  branch.position.set(0.28, 1.15, 0.06);
  branch.rotation.z = -0.68;
  g.add(branch);

  if (style === 'tall') {
    // Tapered 3-tier woodland canopy
    const t1 = new THREE.Mesh(SGEO.boughA, lowMat);
    t1.position.set(0, 2.0, 0);
    t1.scale.set(1.05, 0.72, 1.02);
    t1.castShadow = true;
    g.add(t1);

    const t2 = new THREE.Mesh(SGEO.boughB, hiMat);
    t2.position.set(0.08, 2.68, -0.05);
    t2.rotation.y = 1.1;
    t2.scale.set(0.82, 0.68, 0.8);
    t2.castShadow = true;
    g.add(t2);

    const t3 = new THREE.Mesh(SGEO.boughA, hiMat);
    t3.position.set(-0.04, 3.24, 0.04);
    t3.rotation.y = 2.2;
    t3.scale.set(0.52, 0.56, 0.52);
    g.add(t3);
  } else {
    // Broad sculpted meadow oak / sakura canopy (3 offset faceted leafy tiers!)
    const main = new THREE.Mesh(SGEO.boughA, lowMat);
    main.position.set(0, 1.92, 0);
    main.scale.set(1.25, 0.74, 1.18);
    main.castShadow = true;
    g.add(main);

    const side = new THREE.Mesh(SGEO.boughB, hiMat);
    side.position.set(0.54, 1.72, 0.2);
    side.rotation.y = 0.85;
    side.scale.set(0.76, 0.56, 0.72);
    side.castShadow = true;
    g.add(side);

    const crown = new THREE.Mesh(SGEO.boughB, hiMat);
    crown.position.set(-0.18, 2.48, -0.08);
    crown.rotation.y = 2.05;
    crown.scale.set(0.86, 0.62, 0.82);
    crown.castShadow = true;
    g.add(crown);
  }

  // Subtle glowing blossoms / fruit gems
  const bMat = getStdMat(blossomCol, 0.3, 0.05, blossomCol, 0.45);
  for (const [bx, by, bz] of [[0.52, 1.98, 0.58], [-0.48, 2.15, 0.48], [0.12, 2.68, 0.42]]) {
    const b = new THREE.Mesh(SGEO.blossom, bMat);
    b.position.set(bx, by, bz);
    g.add(b);
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildSnowyPine(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(SGEO.pineTrunk, getStdMat('#6b4730', 0.8));
  trunk.position.y = 0.5;
  g.add(trunk);
  const pineMat = getStdMat('#247d7a', 0.48);
  const snowMat = getStdMat('#eefaff', 0.25, 0.05, '#6ec8f0', 0.16);
  for (let i = 0; i < 3; i++) {
    const r = 0.96 - i * 0.24;
    const c = new THREE.Mesh(SGEO.pineCone, pineMat);
    c.scale.set(r, 1.02, r);
    c.position.y = 1.12 + i * 0.6;
    c.rotation.y = i * 0.6;
    c.castShadow = true;
    g.add(c);
    const cap = new THREE.Mesh(SGEO.pineCone, snowMat);
    cap.scale.set(r * 0.82, 0.38, r * 0.82);
    cap.position.y = 1.46 + i * 0.6;
    cap.rotation.y = i * 0.6;
    g.add(cap);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Unmistakable Giant Storybook Toadstool (tall visible cream stalk + underside gills + spotted umbrella cap!)
 */
export function buildGiantToadstool(capCol = '#ff6ec7', spotCol = '#ffe875', scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(SGEO.mushStem, getStdMat('#fff2df', 0.42, 0.02, '#6e3ba8', 0.12));
  stem.position.y = 0.82;
  stem.castShadow = true;
  g.add(stem);

  const gills = new THREE.Mesh(SGEO.mushGills, getStdMat('#f2dcbe', 0.5));
  gills.position.y = 1.62;
  g.add(gills);

  const cap = new THREE.Mesh(SGEO.mushCap, getStdMat(capCol, 0.22, 0.05, capCol, 0.38));
  cap.scale.set(1.05, 0.64, 1.05);
  cap.position.y = 1.6;
  cap.castShadow = true;
  g.add(cap);

  const sMat = getStdMat(spotCol, 0.25, 0.05, spotCol, 0.72);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(SGEO.mushSpot, sMat);
    sp.scale.set(1.1, 0.48, 1.1);
    sp.position.set(Math.cos(a) * 0.6, 2.02, Math.sin(a) * 0.6);
    g.add(sp);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildRuinColumn(scale = 1) {
  const g = new THREE.Group();
  const mat = getStdMat('#c9b79c', 0.65);
  const base = new THREE.Mesh(SGEO.ruinBase, mat);
  base.position.y = 0.14;
  g.add(base);
  const shaft = new THREE.Mesh(SGEO.ruinShaft, mat);
  shaft.position.y = 1.15;
  shaft.castShadow = true;
  g.add(shaft);
  const ring = new THREE.Mesh(SGEO.ruinRing, getStdMat('#ffd452', 0.25, 0.2, '#ffd452', 0.65));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.5;
  g.add(ring);
  const top = new THREE.Mesh(SGEO.ruinBase, mat);
  top.position.y = 2.22;
  g.add(top);
  g.scale.setScalar(scale);
  return g;
}

export function buildNimbusPillar(scale = 1) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(SGEO.ruinShaft, getStdMat('#fff4dc', 0.32));
  shaft.position.y = 0.98;
  g.add(shaft);
  const gold = getStdMat('#ffd452', 0.2, 0.2, '#c48312', 0.45);
  const orb = new THREE.Mesh(SGEO.spireGem, gold);
  orb.position.y = 2.38;
  g.add(orb);
  const halo = new THREE.Mesh(SGEO.ruinRing, gold);
  halo.rotation.x = Math.PI / 2;
  halo.scale.setScalar(1.25);
  halo.position.y = 1.98;
  g.add(halo);
  g.scale.setScalar(scale);
  return g;
}

export function buildCitadelSpire(accent = '#ff5775', scale = 1) {
  const g = new THREE.Group();
  const ob = new THREE.Mesh(SGEO.spireCone, getStdMat('#2b1c3d', 0.45, 0.2));
  ob.position.y = 1.2;
  g.add(ob);
  const gem = new THREE.Mesh(SGEO.spireGem, getStdMat(accent, 0.2, 0.15, accent, 0.78));
  gem.position.y = 2.65;
  g.add(gem);
  g.scale.setScalar(scale);
  return g;
}

export function buildLanternPost(glowColor = '#ffe370') {
  const g = new THREE.Group();
  const wood = getStdMat('#6b472e', 0.72);
  const pole = new THREE.Mesh(SGEO.lanternPole, wood);
  pole.position.y = 0.78;
  g.add(pole);
  const arm = new THREE.Mesh(SGEO.lanternArm, wood);
  arm.position.set(0.2, 1.5, 0);
  g.add(arm);
  const lamp = new THREE.Mesh(SGEO.lanternOrb, getStdMat('#ffffff', 0.2, 0, glowColor, 1.0));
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

  const stemMat = getStdMat(biomeKey === 'glacier' ? '#7be3ff' : biomeKey === 'moonbloom' ? '#5effc8' : '#32a852', 0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + x * 0.4;
    const fx = x + Math.cos(a) * 0.28;
    const fz = z + Math.sin(a) * 0.28;
    const stem = new THREE.Mesh(SGEO.flowerStem, stemMat);
    stem.position.set(fx, topY + 0.17, fz);
    stem.rotation.z = (i - 1) * 0.16;
    group.add(stem);

    const col = fCols[i % fCols.length];
    const m = new THREE.Mesh(SGEO.flowerHead, getStdMat(col, 0.3, 0, col, 0.35));
    m.scale.set(1.2, 0.72, 1.2);
    m.position.set(fx, topY + 0.36, fz);
    group.add(m);
  }

  // Cute stemmed mini-toadstool beside flowerbeds (clear cream stem + wide spotted cap!)
  if (biomeKey === 'sunpetal' || biomeKey === 'moonbloom') {
    const mStem = new THREE.Mesh(SGEO.miniStem, getStdMat('#fff4df', 0.5));
    mStem.position.set(x + 0.38, topY + 0.14, z - 0.18);
    group.add(mStem);
    const mCap = new THREE.Mesh(
      SGEO.miniCap,
      getStdMat(biomeKey === 'moonbloom' ? '#78f5ff' : '#ff4d82', 0.24, 0.05, '#6e1435', 0.25)
    );
    mCap.scale.set(1.1, 0.65, 1.1);
    mCap.position.set(x + 0.38, topY + 0.26, z - 0.18);
    group.add(mCap);
  }
}

export function buildLandmarkProp(cfg, biome, animatedList) {
  const g = new THREE.Group();
  const kind = cfg.kind;

  if (kind === 'arch') {
    const mat = getStdMat(biome.platformColor, 0.38);
    const trimMat = getStdMat('#ffe570', 0.25, 0.15, '#a86e10', 0.35);
    const glow = getStdMat(biome.groundAccent, 0.2, 0.1, biome.groundAccent, 0.72);
    const span = cfg.span || 3.8;
    const height = cfg.height || 3.4;
    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(SGEO.ruinBase, mat);
      base.scale.set(1.1, 1.5, 1.1);
      base.position.set(0, 0.22, side * (span / 2));
      g.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, height, 10), mat);
      col.position.set(0, height / 2, side * (span / 2));
      col.castShadow = true;
      g.add(col);
      const collar = new THREE.Mesh(SGEO.ruinRing, trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, height - 0.15, side * (span / 2));
      g.add(collar);
    }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(span / 2, 0.26, 10, 24, Math.PI), mat);
    arc.rotation.y = Math.PI / 2;
    arc.position.y = height;
    g.add(arc);
    const keystone = new THREE.Mesh(SGEO.spireGem, glow);
    keystone.scale.setScalar(1.45);
    keystone.position.y = height + span / 2;
    g.add(keystone);
  } else if (kind === 'waterfall') {
    const height = Math.max(1.2, cfg.y > 0.3 ? cfg.y + 0.1 : 1.4);
    const width = cfg.width || 2.0;
    const wfTex = getWaterfallTexture().clone();
    wfTex.needsUpdate = true;
    const waterMat = new THREE.MeshStandardMaterial({
      map: wfTex,
      color: '#a8fbff',
      emissive: '#1fa8e8',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.86,
      roughness: 0.1,
    });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.26), waterMat);
    sheet.position.y = -height / 2;
    g.add(sheet);

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(width * 0.95, 16),
      getStdMat('#4ee8ff', 0.1, 0.1, '#1484c4', 0.45, 0.84)
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, -height + 0.05, 0.7);
    g.add(pool);

    const mistMat = getBasicMat('#f0feff', 0.65);
    const mistGroup = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(SGEO.lanternOrb, mistMat);
      puff.scale.setScalar(1.5 + (i % 2) * 0.5);
      puff.position.set((i - 2) * (width * 0.22), -height + 0.22, 0.3);
      mistGroup.add(puff);
    }
    g.add(mistGroup);
    if (animatedList) animatedList.push({ type: 'waterfall', mesh: mistGroup, sheet, tex: wfTex, phase: cfg.x });
  } else if (kind === 'windmill') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 0.7, 10), getStdMat('#9c8c7c', 0.75));
    base.position.y = 0.35;
    g.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.78, 3.2, 10), getStdMat('#fff5e0', 0.42));
    tower.position.y = 2.0;
    tower.castShadow = true;
    g.add(tower);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.14), getStdMat('#8f552e', 0.7));
    door.position.set(0, 0.92, 0.72);
    g.add(door);
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), getBasicMat('#ffe878'));
    win.position.set(0, 2.15, 0.62);
    g.add(win);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.05, 10), getStdMat('#ff6b98', 0.32));
    roof.position.y = 4.05;
    g.add(roof);
    const blades = new THREE.Group();
    blades.position.set(0, 3.05, 0.62);
    const sailMat = getStdMat('#ffe570', 0.3, 0.05, '#c48312', 0.35);
    const sailGeo = new THREE.BoxGeometry(0.32, 1.85, 0.08);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0);
      sail.rotation.z = -a;
      blades.add(sail);
    }
    blades.add(new THREE.Mesh(SGEO.lanternOrb, getStdMat('#ffd452', 0.25)));
    g.add(blades);
    if (animatedList) animatedList.push({ type: 'spinZ', mesh: blades, speed: 1.25 });
  } else if (kind === 'signpost') {
    const wood = getStdMat('#8f5830', 0.72);
    const post = new THREE.Mesh(SGEO.fencePost, wood);
    post.scale.set(1, 1.4, 1);
    post.position.y = 0.58;
    g.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.1), getStdMat('#e8c488', 0.6));
    board.position.set(0.12, 0.95, 0.06);
    board.rotation.z = -0.06;
    g.add(board);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 4), getStdMat('#ffd452', 0.3, 0.05, '#c48312', 0.4));
    arrow.rotation.z = -Math.PI / 2;
    arrow.position.set(0.62, 0.95, 0.06);
    g.add(arrow);
  } else if (kind === 'butterfly') {
    const bGroup = new THREE.Group();
    const wingMat = getBasicMat(cfg.color || '#ff9ce6', 1, THREE.DoubleSide);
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
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  g.position.set(cfg.x, cfg.y, cfg.z);
  if (cfg.rotY) g.rotation.y = cfg.rotY;
  return g;
}

/**
 * GPU-INSTANCED ENDLESS DEEP FOREST + GROUND-LEVEL LIVING BIOME + 2048px PAINTED PANORAMA!
 * Uses THREE.InstancedMesh so ~280 sculpted trees + ~150 bushes/boulders stretch seamlessly
 * from beside the trail (z = -7) all the way into the distant misty horizon (z = -62)
 * in ONLY 5 GPU draw calls total — zero abrupt tree cutoff AND silky 60fps on mobile!
 */
export function buildBiomeWorldBackdrop(biomeKey, biome, animatedList, blocks = []) {
  const world = new THREE.Group();
  const isSkyRealm = biomeKey === 'nimbus' || biomeKey === 'citadel' || biomeKey === 'summit';
  const groundY = isSkyRealm ? -7.5 : -0.04;

  let maxStageX = 56;
  for (const b of blocks) {
    if (b.kind === 'solid_wall') continue;
    maxStageX = Math.max(maxStageX, b.x + b.w / 2);
  }
  const midStageX = Math.max(26, maxStageX * 0.5);

  // 1. 2048x512 Painted Storybook Panorama Backdrop curving cleanly behind the distant treeline!
  const panoTex = getPaintedPanoramaTexture(biomeKey, biome);
  const panoMat = new THREE.MeshBasicMaterial({
    map: panoTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const panoCyl = new THREE.Mesh(new THREE.CylinderGeometry(98, 98, 36, 48, 1, true), panoMat);
  panoCyl.position.set(midStageX, isSkyRealm ? 6.5 : 8.8, -2);
  world.add(panoCyl);

  // 2. Continuous Outer Biome Floor (softly shaded so sunlit playable clearings & trails stand out cleanly!)
  if (isSkyRealm) {
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 160),
      getStdMat(biomeKey === 'nimbus' ? '#fff3e0' : '#2a1230', 0.9, 0, biomeKey === 'nimbus' ? '#e8a88a' : '#ff4733', 0.25)
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(midStageX, groundY, -8);
    world.add(sea);

    // Distinct 3D Background Architecture for Sky Realms (Nimbus golden marble sky-spires / Citadel obsidian monoliths!)
    const spireCount = 38;
    const dummy = new THREE.Object3D();
    const isNimbus = biomeKey === 'nimbus';
    const baseGeo = isNimbus ? SGEO.ruinShaft : SGEO.spireCone;
    const gemGeo = SGEO.spireGem;
    const baseMesh = new THREE.InstancedMesh(baseGeo, getStdMat(isNimbus ? '#fff4dc' : '#261438', 0.42, 0.15), spireCount);
    const gemMesh = new THREE.InstancedMesh(gemGeo, getStdMat(biome.groundAccent, 0.18, 0.15, biome.groundAccent, 0.8), spireCount);
    for (let i = 0; i < spireCount; i++) {
      const sx = -20 + (i % 19) * 6.8 + (hash(i, 1) - 0.5) * 3;
      const sz = -14 - Math.floor(i / 19) * 18 + (hash(i, 2) - 0.5) * 6;
      const sc = 1.6 + hash(i, 3) * 1.8;
      dummy.position.set(sx, groundY + 1.8 * sc, sz);
      dummy.rotation.set(0, hash(i, 4) * 6, 0);
      dummy.scale.set(sc * 0.9, sc * 1.4, sc * 0.9);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sx, groundY + 3.8 * sc, sz);
      dummy.scale.setScalar(sc * 0.85);
      dummy.updateMatrix();
      gemMesh.setMatrixAt(i, dummy.matrix);
    }
    baseMesh.instanceMatrix.needsUpdate = true;
    gemMesh.instanceMatrix.needsUpdate = true;
    world.add(baseMesh, gemMesh);
    return world;
  }

  const floorTex = getOuterGroundTexture(biomeKey, biome, 24, 16);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(280, 170),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: '#ffffff',
      roughness: biomeKey === 'glacier' ? 0.25 : 0.78,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(midStageX, groundY, -16);
  floor.receiveShadow = true;
  world.add(floor);

  // Winding sunlit sandy/stone trail
  const pathCol =
    biomeKey === 'sunpetal' ? '#e0c088' :
    biomeKey === 'sunken' ? '#d9c49e' :
    biomeKey === 'glacier' ? '#b8f4ff' : '#7a4ca8';
  const pathMat = getStdMat(pathCol, 0.82);
  const patchGeo = new THREE.CircleGeometry(2.3, 12);
  for (let x = -4; x <= maxStageX + 6; x += 2.2) {
    const p = new THREE.Mesh(patchGeo, pathMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(1.25, 0.9, 1);
    p.position.set(x, groundY + 0.03, Math.sin(x * 0.14) * 1.4);
    p.receiveShadow = true;
    world.add(p);
  }

  // Sparkling meandering brook behind the clearing
  if (biomeKey === 'sunpetal' || biomeKey === 'sunken' || biomeKey === 'moonbloom') {
    const streamMat = getStdMat(biomeKey === 'moonbloom' ? '#5ef2ff' : '#3ad6f5', 0.12, 0.1, '#147eb8', 0.4, 0.82);
    const segGeo = new THREE.CircleGeometry(1.75, 10);
    for (let x = -22; x <= maxStageX + 28; x += 2.1) {
      const seg = new THREE.Mesh(segGeo, streamMat);
      seg.rotation.x = -Math.PI / 2;
      seg.scale.set(1.3, 0.95, 1);
      seg.position.set(x, groundY + 0.04, -8.8 + Math.sin(x * 0.16) * 1.6);
      world.add(seg);
    }
  }

  const isClearOfPlayable = (tx, tz, pad = 2.5) => {
    for (const b of blocks) {
      if (Math.abs(tx - b.x) < b.w / 2 + pad && Math.abs(tz - b.z) < b.d / 2 + pad) return false;
    }
    return true;
  };

  // 3. INSTANCED ENDLESS DEEP FOREST (z = -7 all the way out to z = -62 — melts seamlessly into horizon fog & painted panorama!)
  const treeSpots = [];
  const bushSpots = [];
  const boulderSpots = [];

  // 11 progressive depth rows stretching deep to the distant horizon!
  const depthRows = [-7.2, -11.4, -15.8, -20.5, -25.6, -31.2, -37.2, -43.6, -50.2, -57.0, -64.0];
  depthRows.forEach((baseZ, rIdx) => {
    const xMin = -28 - rIdx * 3;
    const xMax = maxStageX + 34 + rIdx * 3;
    const stepX = rIdx < 3 ? 4.4 : rIdx < 7 ? 5.2 : 6.2;
    for (let x = xMin; x <= xMax; x += stepX) {
      const jx = x + (hash(x, rIdx, 1) - 0.5) * stepX * 0.72;
      const jz = baseZ + (hash(x, rIdx, 2) - 0.5) * 2.8;
      if (rIdx <= 2 && !isClearOfPlayable(jx, jz, 2.2)) continue;

      // Trees grow gradually lusher/taller in deeper forest rows so they form a rich endless canopy!
      const sc = 0.92 + rIdx * 0.14 + hash(x, rIdx, 3) * 0.55;
      treeSpots.push({ x: jx, y: groundY, z: jz, sc, rot: hash(x, rIdx, 4) * Math.PI * 2, variant: Math.abs(Math.round(x + rIdx * 3)) });

      if (rIdx <= 2 && hash(x, rIdx, 7) > 0.35) {
        bushSpots.push({ x: jx + 1.35, y: groundY, z: jz + 1.15, sc: 0.75 + hash(x, rIdx, 8) * 0.55, rot: hash(x, rIdx, 9) * 6 });
      }
      if (rIdx <= 1 && hash(x, rIdx, 11) > 0.55) {
        boulderSpots.push({ x: jx - 1.35, y: groundY + 0.3, z: jz + 0.9, sc: 0.75 + hash(x, rIdx, 12) * 0.5, rot: hash(x, rIdx, 13) * 6 });
      }
    }
  });

  // Left, right & foreground edge framing (nested right inside the biome!)
  for (const sideX of [-11.5, -16.5, maxStageX + 5.5, maxStageX + 10.5]) {
    for (let z = -5.5; z <= 6.5; z += 4.2) {
      if (!isClearOfPlayable(sideX, z, 2.4)) continue;
      treeSpots.push({ x: sideX, y: groundY, z, sc: 1.2 + hash(sideX, z) * 0.35, rot: hash(sideX, z, 2) * 6, variant: Math.abs(Math.round(sideX + z)) });
    }
  }
  for (let x = -14; x <= maxStageX + 14; x += 6.2) {
    const fx = x + (hash(x, 99, 1) - 0.5) * 2.4;
    const fz = 9.4 + hash(x, 99, 2) * 3.8;
    if (!isClearOfPlayable(fx, fz, 2.5)) continue;
    bushSpots.push({ x: fx, y: groundY, z: fz, sc: 0.85 + hash(x, 99, 3) * 0.45, rot: hash(x, 99, 4) * 6 });
  }

  // Batch ALL forest / ruin / crystal / toadstool scenery into ultra-fast InstancedMeshes!
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  if (treeSpots.length > 0) {
    const n = treeSpots.length;
    const isPine = biomeKey === 'glacier';
    const isShroom = biomeKey === 'moonbloom';
    const isRuin = biomeKey === 'sunken';

    const trunkGeo = isPine ? SGEO.pineTrunk : isShroom ? SGEO.mushStem : isRuin ? SGEO.ruinShaft : SGEO.trunk;
    const trunkCol = isShroom ? '#fff0dc' : isRuin ? '#baa88f' : '#7d4d2a';
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, getStdMat(trunkCol, isRuin ? 0.62 : 0.75), n);
    trunkMesh.receiveShadow = true;

    const canopyGeo1 = isPine ? SGEO.pineCone : isShroom ? SGEO.mushCap : isRuin ? SGEO.ruinBase : SGEO.boughA;
    const canopyGeo2 = isPine ? SGEO.spireGem : isShroom ? SGEO.mushGills : isRuin ? SGEO.ruinRing : SGEO.boughB;

    const canopyMat1 = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: isShroom ? 0.26 : isRuin ? 0.6 : 0.44,
      emissive: isShroom ? '#541470' : '#0c2e16',
      emissiveIntensity: isShroom ? 0.38 : 0.1,
    });
    const canopyMat2 = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: isPine || isRuin ? 0.22 : isShroom ? 0.45 : 0.38,
      emissive: isPine ? '#4de8ff' : isRuin ? '#ffd452' : isShroom ? '#241442' : '#143d1f',
      emissiveIntensity: isPine || isRuin ? 0.65 : 0.1,
    });

    const canopyMesh1 = new THREE.InstancedMesh(canopyGeo1, canopyMat1, n);
    const canopyMesh2 = new THREE.InstancedMesh(canopyGeo2, canopyMat2, n);

    const sunpetalPal = ['#49d46b', '#3bc25f', '#60e677', '#52cf66', '#ff9cd4'];
    const sunpetalHi = ['#75f286', '#5fe078', '#8cf792', '#70e37e', '#ffc7e6'];
    const sunkenPal = ['#c9b79c', '#b3a188', '#68a86f'];
    const glacierPal = ['#227a78', '#2b8f8c', '#1e6b6e'];
    const moonPal = ['#ff6ec7', '#78f5ff', '#c26eff', '#ff94d6'];

    treeSpots.forEach((sp, i) => {
      if (isRuin) {
        // Ancient Temple Columns + Capital Stones + Glowing Golden Rune Halos (NOT plain trees!)
        const hM = 0.8 + (sp.variant % 3) * 0.35;
        dummy.position.set(sp.x, sp.y + 1.0 * sp.sc * hM, sp.z);
        dummy.rotation.set(0, sp.rot, 0);
        dummy.scale.set(sp.sc, sp.sc * hM, sp.sc);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x, sp.y + 2.05 * sp.sc * hM, sp.z);
        dummy.scale.set(sp.sc * 1.1, sp.sc, sp.sc * 1.1);
        dummy.updateMatrix();
        canopyMesh1.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x, sp.y + 1.45 * sp.sc * hM, sp.z);
        dummy.rotation.set(Math.PI / 2, 0, sp.rot);
        dummy.scale.setScalar(sp.sc * 1.15);
        dummy.updateMatrix();
        canopyMesh2.setMatrixAt(i, dummy.matrix);

        canopyMesh1.setColorAt(i, tmpCol.set(sunkenPal[sp.variant % sunkenPal.length]));
        canopyMesh2.setColorAt(i, tmpCol.set('#ffd452'));
      } else if (isPine) {
        // Frosted Alpine Pines interleaved with Towering Glowing Sapphire Prism Crystals!
        const isCrystal = sp.variant % 3 === 0;
        dummy.position.set(sp.x, sp.y + 0.5 * sp.sc, sp.z);
        dummy.rotation.set(0, sp.rot, 0);
        dummy.scale.set(isCrystal ? 0.01 : sp.sc, isCrystal ? 0.01 : sp.sc, isCrystal ? 0.01 : sp.sc);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x, sp.y + 1.35 * sp.sc, sp.z);
        dummy.scale.set(isCrystal ? 0.01 : 0.95 * sp.sc, isCrystal ? 0.01 : 1.35 * sp.sc, isCrystal ? 0.01 : 0.95 * sp.sc);
        dummy.updateMatrix();
        canopyMesh1.setMatrixAt(i, dummy.matrix);

        // Glowing towering sapphire prism crystal spire!
        dummy.position.set(sp.x, sp.y + (isCrystal ? 1.55 : 2.25) * sp.sc, sp.z);
        dummy.scale.set(isCrystal ? 1.45 * sp.sc : 0.55 * sp.sc, isCrystal ? 3.4 * sp.sc : 0.65 * sp.sc, isCrystal ? 1.45 * sp.sc : 0.55 * sp.sc);
        dummy.updateMatrix();
        canopyMesh2.setMatrixAt(i, dummy.matrix);

        canopyMesh1.setColorAt(i, tmpCol.set(glacierPal[sp.variant % glacierPal.length]));
        canopyMesh2.setColorAt(i, tmpCol.set(isCrystal ? '#78f5ff' : '#eefaff'));
      } else if (isShroom) {
        // Colossal Glowing Moonbloom Toadstools with visible tall cream stalks & luminous gills!
        dummy.position.set(sp.x, sp.y + 0.82 * sp.sc, sp.z);
        dummy.rotation.set(0, sp.rot, 0);
        dummy.scale.set(sp.sc, sp.sc, sp.sc);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x, sp.y + 1.6 * sp.sc, sp.z);
        dummy.scale.set(1.05 * sp.sc, 0.64 * sp.sc, 1.05 * sp.sc);
        dummy.updateMatrix();
        canopyMesh1.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x, sp.y + 1.62 * sp.sc, sp.z);
        dummy.scale.set(sp.sc, sp.sc, sp.sc);
        dummy.updateMatrix();
        canopyMesh2.setMatrixAt(i, dummy.matrix);

        canopyMesh1.setColorAt(i, tmpCol.set(moonPal[sp.variant % moonPal.length]));
        canopyMesh2.setColorAt(i, tmpCol.set('#f2dcbe'));
      } else {
        // Sunpetal Forest — sculpted non-spherical oak, tall woodland & sakura blossom trees!
        dummy.position.set(sp.x, sp.y, sp.z);
        dummy.rotation.set(0, sp.rot, 0);
        dummy.scale.set(sp.sc, sp.sc, sp.sc);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        const tall = sp.variant % 3 === 0;
        dummy.position.set(sp.x, sp.y + 1.95 * sp.sc, sp.z);
        dummy.scale.set((tall ? 1.05 : 1.26) * sp.sc, 0.74 * sp.sc, (tall ? 1.02 : 1.18) * sp.sc);
        dummy.updateMatrix();
        canopyMesh1.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sp.x + Math.cos(sp.rot) * 0.22 * sp.sc, sp.y + (tall ? 2.68 : 2.52) * sp.sc, sp.z + Math.sin(sp.rot) * 0.2 * sp.sc);
        dummy.rotation.set(0, sp.rot + 1.3, 0);
        dummy.scale.set((tall ? 0.78 : 0.88) * sp.sc, 0.65 * sp.sc, (tall ? 0.76 : 0.84) * sp.sc);
        dummy.updateMatrix();
        canopyMesh2.setMatrixAt(i, dummy.matrix);

        const pIdx = sp.variant % 9 === 0 ? 4 : sp.variant % 4;
        canopyMesh1.setColorAt(i, tmpCol.set(sunpetalPal[pIdx]));
        canopyMesh2.setColorAt(i, tmpCol.set(sunpetalHi[pIdx]));
      }
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh1.instanceMatrix.needsUpdate = true;
    canopyMesh2.instanceMatrix.needsUpdate = true;
    if (canopyMesh1.instanceColor) canopyMesh1.instanceColor.needsUpdate = true;
    if (canopyMesh2.instanceColor) canopyMesh2.instanceColor.needsUpdate = true;
    world.add(trunkMesh, canopyMesh1, canopyMesh2);
  }

  // Batch ALL sculpted bushes into 1 GPU InstancedMesh!
  if (bushSpots.length > 0) {
    const bushCol =
      biomeKey === 'sunpetal' ? '#3ec462' :
      biomeKey === 'glacier' ? '#62c4d9' :
      biomeKey === 'moonbloom' ? '#8c32a8' : '#52a866';
    const bushMesh = new THREE.InstancedMesh(SGEO.bush, getStdMat(bushCol, 0.52), bushSpots.length);
    bushSpots.forEach((sp, i) => {
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0, sp.rot, 0);
      dummy.scale.setScalar(sp.sc);
      dummy.updateMatrix();
      bushMesh.setMatrixAt(i, dummy.matrix);
    });
    bushMesh.instanceMatrix.needsUpdate = true;
    world.add(bushMesh);
  }

  // Batch ALL mossy boulders into 1 GPU InstancedMesh!
  if (boulderSpots.length > 0) {
    const bMesh = new THREE.InstancedMesh(SGEO.boulder, getStdMat(biome.groundSide, 0.85), boulderSpots.length);
    boulderSpots.forEach((sp, i) => {
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0.1, sp.rot, 0.1);
      dummy.scale.setScalar(sp.sc);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
    });
    bMesh.instanceMatrix.needsUpdate = true;
    world.add(bMesh);
  }

  return world;
}
