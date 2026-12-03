import * as THREE from 'three';
import { getBiomeTopTexture, getBiomeSideTexture, getWaterfallTexture, getPaintedPanoramaTexture } from './textures3d.js';

function hash(x, z, i = 0) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + i * 43.12) * 43758.5453;
  return v - Math.floor(v);
}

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
 * Builds a grounded natural BIOME TERRACE / GRASSY KNOLL / TEMPLE DAIS / ICE POND
 * rising smoothly out of the continuous ground floor (never a detached floating box!).
 */
export function buildWhimsicalIsland(cfg, biomeKey, biome, animatedList) {
  const group = new THREE.Group();
  const { x, y, z, w, h, d, kind } = cfg;
  const isIce = kind === 'ice';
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

  // Ground-level clearing (topWorldY <= 0.15) merges seamlessly into the biome floor as a lush clearing!
  if (biomeKey !== 'nimbus' && topWorldY <= 0.2 && !isIce) {
    // Soft plush clearing rim barely raised above the continuous forest floor + natural border stones!
    const turfGeo = makeRoundedSlab(w + 0.4, 0.24, d + 0.4, cornerR, 0.08);
    const turfMesh = new THREE.Mesh(turfGeo, topMat);
    turfMesh.position.y = h / 2 - 0.12;
    turfMesh.receiveShadow = true;
    group.add(turfMesh);
  } else {
    // Elevated natural hillside terrace / stone plateau / raised ice mound rooted smoothly into y = 0!
    const capGeo = makeRoundedSlab(w + 0.26, capH, d + 0.26, cornerR, 0.14);
    const capMesh = new THREE.Mesh(capGeo, topMat);
    capMesh.position.y = h / 2 - capH / 2 + 0.02;
    capMesh.receiveShadow = true;
    capMesh.castShadow = true;
    group.add(capMesh);

    if (biomeKey === 'nimbus' || biomeKey === 'citadel' || biomeKey === 'summit') {
      // Cloud-cradled or dramatic sky-fortress terrace for true sky realms!
      const baseGeo = makeRoundedSlab(w * 0.92, Math.max(0.8, h), d * 0.92, cornerR * 0.85, 0.14);
      const baseMesh = new THREE.Mesh(baseGeo, sideMat);
      baseMesh.position.y = -capH * 0.35;
      group.add(baseMesh);
      if (biomeKey === 'nimbus') {
        const cloudMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.9, transparent: true, opacity: 0.9 });
        const puffGeo = new THREE.SphereGeometry(1.15, 9, 7);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(puffGeo, cloudMat);
          puff.scale.set(1.3, 0.65, 1.15);
          puff.position.set(Math.cos(a) * w * 0.36, -h / 2 - 0.4, Math.sin(a) * d * 0.36);
          group.add(puff);
        }
      }
    } else {
      // Sloped natural earthen/rocky terrace skirt anchoring seamlessly down into the ground floor (y = 0)!
      const skirtH = Math.max(1.2, topWorldY + 1.2);
      const skirtGeo = makeRoundedSlab(w * 1.02, skirtH, d * 1.02, cornerR * 0.9, 0.18);
      const skirtMesh = new THREE.Mesh(skirtGeo, sideMat);
      skirtMesh.position.y = h / 2 - capH * 0.6 - skirtH / 2;
      skirtMesh.receiveShadow = true;
      skirtMesh.castShadow = true;
      group.add(skirtMesh);

      // Natural mossy boulders / grass tufts tucked around the terrace base where it meets the ground!
      const rockMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(biome.groundSide).multiplyScalar(0.95),
        roughness: 0.85,
      });
      const bGeo = new THREE.DodecahedronGeometry(0.65, 0);
      for (let i = 0; i < 4; i++) {
        const bx = (i % 2 === 0 ? -1 : 1) * (w * 0.44);
        const bz = (i < 2 ? 1 : -1) * (d * 0.46);
        const b = new THREE.Mesh(bGeo, rockMat);
        b.scale.set(1.2, 0.75, 1.0);
        b.position.set(bx, h / 2 - topWorldY + 0.15, bz);
        group.add(b);
      }
    }
  }

  // Lush surface dressing (stepping stones, wildflowers, mini-toadstools, perimeter fences/lanterns/trees!)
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
  // Natural cobblestone / sandy stepping stones guiding Pipo along the trail!
  const stoneMat = new THREE.MeshStandardMaterial({
    color: biomeKey === 'sunpetal' ? '#eadab8' : biomeKey === 'glacier' ? '#d4fbff' : biomeKey === 'moonbloom' ? '#9e70cc' : '#d6c6a8',
    roughness: 0.62,
  });
  const stoneGeo = new THREE.CylinderGeometry(0.45, 0.52, 0.08, 8);
  const steps = Math.max(2, Math.floor(w / 2.4));
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    const sx = -w * 0.36 + t * w * 0.72;
    const sz = Math.sin(t * Math.PI * 1.3 + wx * 0.2) * Math.min(1.0, d * 0.14);
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.scale.set(1.2, 1, 0.85);
    st.position.set(sx, topY + 0.03, sz);
    st.receiveShadow = true;
    group.add(st);
  }

  // Rustic wooden trail fence along back edge
  if (w >= 8 && (biomeKey === 'sunpetal' || biomeKey === 'nimbus' || biomeKey === 'sunken')) {
    const postMat = new THREE.MeshStandardMaterial({
      color: biomeKey === 'sunpetal' ? '#9e683b' : biomeKey === 'nimbus' ? '#fff3d6' : '#a89b82',
      roughness: 0.65,
    });
    const fz = -d / 2 + 0.45;
    const span = Math.min(w * 0.42, 4.2);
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

  // Framing Trees / Pines / Toadstools / Columns on back corners
  const backCorners = [
    [-w / 2 + 1.0, -d / 2 + 1.0, 1.05],
    [w / 2 - 1.0, -d / 2 + 1.0, 0.92],
  ];
  backCorners.forEach(([cx, cz, sc], idx) => {
    const prop = _makeBiomeTreeOrPillar(biomeKey, biome, sc, idx);
    prop.position.set(cx, topY, cz);
    group.add(prop);
    if (biomeKey === 'sunpetal' && animatedList) {
      animatedList.push({ type: 'sway', mesh: prop, phase: wx + idx * 2 });
    }
  });

  // Cozy lantern post
  if (w >= 9) {
    const lantern = buildLanternPost(biomeKey === 'moonbloom' ? '#5effc8' : biomeKey === 'glacier' ? '#78f5ff' : '#ffe370');
    lantern.position.set(-w / 2 + 0.9, topY, d / 2 - 0.9);
    group.add(lantern);
  }

  // Stemmed wildflowers & mini-toadstools
  _addFlowerCluster(group, -w * 0.36, topY, d * 0.36, biomeKey, biome);
  _addFlowerCluster(group, w * 0.36, topY, d * 0.36, biomeKey, biome);
  if (w >= 9) _addFlowerCluster(group, 0, topY, -d * 0.36, biomeKey, biome);
}

function _makeBiomeTreeOrPillar(biomeKey, biome, scale = 1, variant = 0) {
  if (biomeKey === 'sunpetal') {
    const leafCols = ['#5ce67e', '#47cc6b', '#7bf586', '#3eb85d'];
    const blosCols = ['#ff85c4', '#ffe55c', '#ffffff'];
    return buildStylizedTree(leafCols[variant % leafCols.length], '#8c5630', blosCols[variant % blosCols.length], scale);
  }
  if (biomeKey === 'glacier') return buildSnowyPine(scale * 1.08);
  if (biomeKey === 'moonbloom') return buildGiantToadstool(variant % 2 === 0 ? '#ff6ec7' : '#80f5ff', '#ffe875', scale * 1.15);
  if (biomeKey === 'sunken') {
    return variant % 2 === 0 ? buildRuinColumn(scale) : buildStylizedTree('#49b86c', '#70492b', '#ffd452', scale * 0.95);
  }
  if (biomeKey === 'nimbus') return buildNimbusPillar(scale);
  return buildCitadelSpire(biome.groundAccent, scale);
}

export function buildStylizedTree(leafCol = '#7bf586', trunkCol = '#8f5830', blossomCol = '#ff85c4', scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: trunkCol, roughness: 0.75 })
  );
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  g.add(trunk);

  const lMat = new THREE.MeshStandardMaterial({ color: leafCol, emissive: '#144d24', emissiveIntensity: 0.14, roughness: 0.36 });
  const lMatHi = new THREE.MeshStandardMaterial({ color: new THREE.Color(leafCol).offsetHSL(0.03, 0, 0.1), roughness: 0.32 });
  const puffs = [
    [0, 1.78, 0, 0.88, lMat],
    [-0.48, 1.48, 0.25, 0.58, lMatHi],
    [0.46, 1.52, -0.22, 0.62, lMat],
    [0.12, 1.6, 0.44, 0.5, lMatHi],
    [-0.18, 2.15, -0.1, 0.54, lMatHi],
  ];
  for (const [px, py, pz, pr, mat] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  }

  const bMat = new THREE.MeshStandardMaterial({ color: blossomCol, emissive: blossomCol, emissiveIntensity: 0.45 });
  const bGeo = new THREE.SphereGeometry(0.14, 6, 6);
  for (const [bx, by, bz] of [[0.35, 1.82, 0.52], [-0.45, 1.66, 0.48], [0.1, 2.3, 0.3]]) {
    const b = new THREE.Mesh(bGeo, bMat);
    b.position.set(bx, by, bz);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildBush(col = '#49c969', berryCol = '#ff85c4', scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 });
  const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 9, 7), mat);
  m1.position.y = 0.4;
  m1.scale.set(1.2, 0.85, 1.1);
  g.add(m1);
  const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mat);
  m2.position.set(0.44, 0.32, 0.14);
  g.add(m2);
  const m3 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), mat);
  m3.position.set(-0.42, 0.3, -0.1);
  g.add(m3);
  const bm = new THREE.MeshStandardMaterial({ color: berryCol, emissive: berryCol, emissiveIntensity: 0.45 });
  const bg = new THREE.SphereGeometry(0.1, 6, 5);
  for (const [bx, by, bz] of [[0.18, 0.65, 0.42], [-0.25, 0.55, 0.35], [0.42, 0.48, 0.38]]) {
    const d = new THREE.Mesh(bg, bm);
    d.position.set(bx, by, bz);
    g.add(d);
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

export function buildLandmarkProp(cfg, biome, animatedList) {
  const g = new THREE.Group();
  const kind = cfg.kind;

  if (kind === 'arch') {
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
    // Sparkling terraced hillside waterfall splashing into a sunlit pond right on the ground floor!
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

    // Sparkling splash pond right where the waterfall meets the ground!
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(width * 0.95, 18),
      new THREE.MeshStandardMaterial({ color: '#4ee8ff', emissive: '#1484c4', emissiveIntensity: 0.45, roughness: 0.1, transparent: true, opacity: 0.84 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, -height + 0.05, 0.7);
    g.add(pool);

    const mistMat = new THREE.MeshBasicMaterial({ color: '#f0feff', transparent: true, opacity: 0.65 });
    const mistGroup = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (i % 2) * 0.12, 8, 7), mistMat);
      puff.position.set((i - 2) * (width * 0.22), -height + 0.22, 0.3);
      mistGroup.add(puff);
    }
    g.add(mistGroup);
    if (animatedList) animatedList.push({ type: 'waterfall', mesh: mistGroup, sheet, tex: wfTex, phase: cfg.x });
  } else if (kind === 'windmill') {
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

export function buildSkyCelestials(biomeKey, biome) {
  const g = new THREE.Group();
  const isNight = biomeKey === 'glacier' || biomeKey === 'moonbloom' || biomeKey === 'citadel' || biomeKey === 'summit';
  const sunCol = isNight ? '#d8f6ff' : '#fff8c9';
  const haloCol = isNight ? biome.groundAccent : '#ffd452';

  const orb = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 12), new THREE.MeshBasicMaterial({ color: sunCol }));
  orb.position.set(42, 34, -74);
  g.add(orb);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(6.4, 9.5, 28),
    new THREE.MeshBasicMaterial({ color: haloCol, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.position.copy(orb.position);
  g.add(halo);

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

/**
 * CONTINUOUS GROUND-LEVEL LIVING BIOME WORLD!
 * Pipo traverses a true lush forest floor, overgrown temple courtyard, snowy pine valley,
 * twilight mushroom woodland, or obsidian citadel road — surrounded by dense trees, bushes,
 * mossy boulders, winding dirt/stone paths, streams, hills, mountains, and sunlit clouds!
 * (Nimbus Archipelago remains the one dreamy sunset sky-cloud kingdom.)
 */
export function buildBiomeWorldBackdrop(biomeKey, biome, animatedList, blocks = []) {
  const world = new THREE.Group();
  const isSkyRealm = biomeKey === 'nimbus' || biomeKey === 'citadel' || biomeKey === 'summit';
  const groundY = isSkyRealm ? -7.5 : -0.04;

  // 0. GORGEOUS 2048x512 HAND-PAINTED STORYBOOK PANORAMA BACKDROP CURVING AROUND THE HORIZON!
  const panoTex = getPaintedPanoramaTexture(biomeKey, biome);
  const panoMat = new THREE.MeshBasicMaterial({
    map: panoTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  // Wide curved panorama cylinder positioned so painted mountains, sunbeams & watercolor clouds shine right above the 3D treeline!
  const panoCyl = new THREE.Mesh(new THREE.CylinderGeometry(86, 86, 32, 48, 1, true), panoMat);
  panoCyl.position.set(26, isSkyRealm ? 6.5 : 8.5, -2);
  world.add(panoCyl);

  // 1. CONTINUOUS GROUND-LEVEL TERRAIN FLOOR SPANNING THE ENTIRE HORIZON!
  if (isSkyRealm) {
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 160),
      new THREE.MeshStandardMaterial({ color: '#fff3e0', emissive: '#e8a88a', emissiveIntensity: 0.25, roughness: 0.9 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(28, groundY, -8);
    world.add(sea);
  } else {
    const floorTex = getBiomeTopTexture(biomeKey, biome, 46, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: new THREE.Color('#ffffff').lerp(new THREE.Color(biome.groundTop), 0.12),
      roughness: biomeKey === 'glacier' ? 0.25 : 0.68,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 150), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(28, groundY, -10);
    floor.receiveShadow = true;
    world.add(floor);

    // Winding sunlit dirt / sandstone / frost path along the ground-level trail!
    const pathCol =
      biomeKey === 'sunpetal' ? '#e0c088' :
      biomeKey === 'sunken' ? '#d9c49e' :
      biomeKey === 'glacier' ? '#b8f4ff' :
      biomeKey === 'moonbloom' ? '#7a4ca8' : '#5e385c';
    const pathMat = new THREE.MeshStandardMaterial({ color: pathCol, roughness: 0.8 });
    const patchGeo = new THREE.CircleGeometry(2.3, 14);
    for (let x = -4; x <= 62; x += 2.2) {
      const z = Math.sin(x * 0.14) * 1.4;
      const p = new THREE.Mesh(patchGeo, pathMat);
      p.rotation.x = -Math.PI / 2;
      p.scale.set(1.25, 0.9, 1);
      p.position.set(x, groundY + 0.03, z);
      p.receiveShadow = true;
      world.add(p);
    }

    // Sparkling shallow forest stream / brook meandering gently across the valley floor behind/between clearings!
    if (biomeKey === 'sunpetal' || biomeKey === 'sunken' || biomeKey === 'moonbloom') {
      const streamCol = biomeKey === 'moonbloom' ? '#5ef2ff' : '#3ad6f5';
      const streamMat = new THREE.MeshStandardMaterial({
        color: streamCol,
        emissive: '#147eb8',
        emissiveIntensity: 0.4,
        roughness: 0.12,
        transparent: true,
        opacity: 0.82,
      });
      const segGeo = new THREE.CircleGeometry(1.7, 12);
      for (let x = -22; x <= 84; x += 2.1) {
        const sz = -8.8 + Math.sin(x * 0.16) * 1.6;
        const seg = new THREE.Mesh(segGeo, streamMat);
        seg.rotation.x = -Math.PI / 2;
        seg.scale.set(1.3, 0.95, 1);
        seg.position.set(x, groundY + 0.04, sz);
        world.add(seg);
      }
    }
  }

  // Helper to check if a spot (x, z) is safely outside playable islands/arenas so dense forest wraps RIGHT up to the trail!
  const isClearOfPlayable = (tx, tz, pad = 2.6) => {
    for (const b of blocks) {
      if (Math.abs(tx - b.x) < b.w / 2 + pad && Math.abs(tz - b.z) < b.d / 2 + pad) return false;
    }
    return true;
  };

  // 2. DENSE LIVING FOREST / RUIN / PINE / MUSHROOM WOODLAND SURROUNDING THE TRAIL AT GROUND LEVEL!
  const bushCol =
    biomeKey === 'sunpetal' ? '#3ec462' :
    biomeKey === 'glacier' ? '#62c4d9' :
    biomeKey === 'moonbloom' ? '#8c32a8' :
    biomeKey === 'sunken' ? '#52a866' : '#5c2445';
  const rockMat = new THREE.MeshStandardMaterial({ color: biome.groundSide, roughness: 0.85 });
  const boulderGeo = new THREE.DodecahedronGeometry(0.85, 0);

  if (!isSkyRealm) {
    // Rich multi-row ground-level forest wrapping behind the trail (z = -7..-26)
    for (let row = 0; row < 4; row++) {
      const baseZ = -7.2 - row * 4.4;
      const stepX = row === 0 ? 4.4 : 5.2;
      for (let x = -22; x <= 82; x += stepX) {
        const jx = x + (hash(x, row, 1) - 0.5) * 2.6;
        const jz = baseZ + (hash(x, row, 2) - 0.5) * 2.2;
        if (!isClearOfPlayable(jx, jz, 2.2)) continue;

        const sc = 0.95 + row * 0.2 + hash(x, row, 3) * 0.55;
        const tree = _makeBiomeTreeOrPillar(biomeKey, biome, sc, Math.floor(Math.abs(x + row)));
        tree.position.set(jx, groundY, jz);
        world.add(tree);
        if (biomeKey === 'sunpetal' && animatedList && (Math.round(x) + row) % 3 === 0) {
          animatedList.push({ type: 'sway', mesh: tree, phase: jx * 0.5 });
        }

        // Tuck lush bushes, boulders & wildflowers right around the base of trees!
        if (row <= 1 && hash(x, row, 7) > 0.35) {
          const bush = buildBush(bushCol, biome.groundAccent, 0.75 + hash(x, row, 8) * 0.55);
          bush.position.set(jx + 1.3, groundY, jz + 1.1);
          world.add(bush);
        }
        if (row === 0 && hash(x, row, 11) > 0.55) {
          const boulder = new THREE.Mesh(boulderGeo, rockMat);
          boulder.scale.set(1.1, 0.7, 0.95);
          boulder.position.set(jx - 1.4, groundY + 0.35, jz + 0.9);
          world.add(boulder);
        }
      }
    }

    // Subtle foreground greenery & bushes framing the bottom edge (z = +8.5..+14) without blocking Pipo!
    for (let x = -14; x <= 74; x += 6.5) {
      const fx = x + (hash(x, 99, 1) - 0.5) * 2.5;
      const fz = 9.2 + (hash(x, 99, 2)) * 4.0;
      if (!isClearOfPlayable(fx, fz, 2.5)) continue;
      const bush = buildBush(bushCol, biome.groundAccent, 0.85 + hash(x, 99, 3) * 0.45);
      bush.position.set(fx, groundY, fz);
      world.add(bush);
      if (hash(x, 99, 4) > 0.58) {
        const fgTree = _makeBiomeTreeOrPillar(biomeKey, biome, 0.85, Math.floor(Math.abs(x)));
        fgTree.position.set(fx + 1.6, groundY, fz + 2.2);
        world.add(fgTree);
      }
    }

    // Left & Right forest-edge framing trees so the glade feels cozy and continuous!
    for (const sideX of [-11, -15, 64, 69]) {
      for (let z = -6; z <= 6; z += 4.2) {
        if (!isClearOfPlayable(sideX, z, 2.5)) continue;
        const t = _makeBiomeTreeOrPillar(biomeKey, biome, 1.25, Math.abs(Math.round(sideX + z)));
        t.position.set(sideX, groundY, z);
        world.add(t);
      }
    }
  }

  // 3. No clunky low-poly distant cones/spheres needed—the 2048px painted storybook panorama renders
  //    crisp watercolor mountains, sunlit clouds, aurora, and distant treelines right behind our 3D forest!
  return world;
}
