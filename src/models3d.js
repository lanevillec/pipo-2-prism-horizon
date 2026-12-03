import * as THREE from 'three';
import { getSpecialBlockTexture } from './textures3d.js';

// Shared geometries for smooth mobile WebGL performance
function shared(geo) {
  geo.userData.shared = true;
  return geo;
}

const GEO = {
  sphereHi: shared(new THREE.SphereGeometry(0.5, 24, 18)),
  sphereMed: shared(new THREE.SphereGeometry(0.5, 14, 12)),
  sphereSm: shared(new THREE.SphereGeometry(0.12, 10, 8)),
  cone: shared(new THREE.ConeGeometry(0.16, 0.44, 8)),
  octa: shared(new THREE.OctahedronGeometry(0.24, 0)),
  torus: shared(new THREE.TorusGeometry(0.42, 0.055, 8, 22)),
  torusThin: shared(new THREE.TorusGeometry(0.68, 0.032, 8, 24)),
  box: shared(new THREE.BoxGeometry(1, 1, 1)),
  cyl: shared(new THREE.CylinderGeometry(0.5, 0.5, 1, 16)),
  shadowDisc: shared(new THREE.CircleGeometry(0.55, 20)),
  shadowRing: shared(new THREE.RingGeometry(0.42, 0.54, 24)),
  // Dedicated shared geometries for Toadstool Mushroom & Boost Ring
  mushStem: shared(new THREE.CylinderGeometry(0.23, 0.39, 0.86, 12)),
  mushCollar: shared(new THREE.TorusGeometry(0.26, 0.065, 6, 14)),
  mushGills: shared(new THREE.CylinderGeometry(0.76, 0.24, 0.14, 16)),
  mushCap: shared(new THREE.SphereGeometry(0.84, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
  boostOuter: shared(new THREE.TorusGeometry(1.18, 0.14, 10, 28)),
  boostInner: shared(new THREE.TorusGeometry(0.92, 0.055, 8, 24)),
};

// Gently sculpt a plump, lovable droplet silhouette!
function createDropletGeometry() {
  const g = new THREE.SphereGeometry(0.53, 28, 20);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (y < 0) {
      y *= 0.8;
      const widen = 1 + Math.abs(y) * 0.26;
      x *= widen;
      z *= widen;
    } else {
      const taper = 1 - y * 0.2;
      x *= taper;
      z *= taper;
      y *= 1.1;
    }
    pos.setXYZ(i, x, y + 0.43, z);
  }
  g.computeVertexNormals();
  return g;
}

const DROPLET_GEO = shared(createDropletGeometry());

function makeGlossMat(color, emissive = '#000000', emissiveIntensity = 0.14, roughness = 0.18) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    roughness,
    metalness: 0.08,
  });
}

function makeGlowMat(color, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.15,
    transparent: opacity < 1,
    opacity,
  });
}

function buildWingPair(color, accent, scale = 1, style = 'angel', yOffset = 0.52, zOffset = -0.36) {
  const group = new THREE.Group();
  const mat = makeGlowMat(color, style === 'angel' ? 0.94 : 0.96);
  const tipMat = makeGlowMat(accent, 0.92);

  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34 * scale, yOffset, zOffset);

    if (style === 'angel') {
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(GEO.sphereMed, f === 0 ? mat : tipMat);
        feather.scale.set(0.58 * scale, 0.23 * scale, 0.12 * scale);
        feather.position.set(side * (0.28 + f * 0.17) * scale, (0.13 - f * 0.11) * scale, -0.04 * f);
        feather.rotation.z = side * (0.26 - f * 0.18);
        pivot.add(feather);
      }
    } else {
      const wingMain = new THREE.Mesh(GEO.cone, mat);
      wingMain.scale.set(1.55 * scale, 1.35 * scale, 0.36 * scale);
      wingMain.rotation.z = side * -1.15;
      wingMain.position.set(side * 0.4 * scale, 0.15 * scale, -0.05);
      pivot.add(wingMain);

      const wingSub = new THREE.Mesh(GEO.cone, tipMat);
      wingSub.scale.set(1.05 * scale, 0.95 * scale, 0.3 * scale);
      wingSub.rotation.z = side * -1.7;
      wingSub.position.set(side * 0.35 * scale, -0.06 * scale, -0.03);
      pivot.add(wingSub);
    }

    pivot.userData.side = side;
    group.add(pivot);
  }
  return group;
}

/**
 * Builds an expressive, toy-glossy 3D Pipo or Vex character rig with cute bounce-feet,
 * smiling mouth / mischievous Vex smirk, animated eyes, and distinct elemental 3D accessories!
 */
export function buildBlobCharacter(form, isVex = false, scaleMult = 1) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(scaleMult);
  root.add(bodyGroup);

  const branch = isVex ? (form.visual || 'shadow') : (form.branch || 'base');
  const tier = form.tier || 0;

  // Plush candy-glossy translucent-sheen droplet body!
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(form.body || '#4de8ff'),
    emissive: new THREE.Color(form.shade || '#1ba3cc'),
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const bodyMesh = new THREE.Mesh(DROPLET_GEO, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Cute stubby plush feet that paddle happily as Pipo runs & jumps!
  const footMat = makeGlossMat(form.shade || '#1ba3cc', form.body || '#4de8ff', 0.15, 0.25);
  const feet = [];
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(GEO.sphereSm, footMat);
    foot.scale.set(1.3, 0.72, 1.6);
    foot.position.set(side * 0.22, 0.09, 0.16);
    bodyGroup.add(foot);
    feet.push({ mesh: foot, side });
  }

  // Glossy candy forehead highlight
  const hiMat = new THREE.MeshBasicMaterial({ color: form.hi || '#ffffff', transparent: true, opacity: 0.58 });
  const hiDot = new THREE.Mesh(GEO.sphereSm, hiMat);
  hiDot.scale.set(1.5, 0.72, 0.55);
  hiDot.position.set(-0.18, 0.78, 0.34);
  hiDot.rotation.z = 0.42;
  bodyGroup.add(hiDot);

  // Expressive Eyes + Catchlights
  const eyeColor = form.eye || '#0e1b33';
  const eyeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(eyeColor),
    emissive: isVex || branch === 'shadow' ? new THREE.Color(eyeColor) : new THREE.Color('#000000'),
    emissiveIntensity: isVex || branch === 'shadow' ? 0.85 : 0,
    roughness: 0.1,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [];

  for (const side of [-1, 1]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.18, 0.54, 0.46);

    const eye = new THREE.Mesh(GEO.sphereSm, eyeMat);
    eye.scale.set(0.82, 1.12, 0.52);
    eyePivot.add(eye);

    const shine = new THREE.Mesh(GEO.sphereSm, shineMat);
    shine.scale.set(0.36, 0.36, 0.36);
    shine.position.set(-0.025, 0.045, 0.055);
    eyePivot.add(shine);

    const shine2 = new THREE.Mesh(GEO.sphereSm, shineMat);
    shine2.scale.set(0.18, 0.18, 0.18);
    shine2.position.set(0.03, -0.04, 0.052);
    eyePivot.add(shine2);

    if (isVex) {
      const brow = new THREE.Mesh(GEO.box, makeGlossMat(form.shade || '#1b0f29'));
      brow.scale.set(0.18, 0.048, 0.055);
      brow.position.set(0, 0.13, 0.035);
      brow.rotation.z = side * -0.38;
      eyePivot.add(brow);
    } else {
      const cheekMat = new THREE.MeshBasicMaterial({
        color: branch === 'shadow' ? '#ff4275' : '#ff7ec2',
        transparent: true,
        opacity: 0.62,
      });
      const cheek = new THREE.Mesh(GEO.sphereSm, cheekMat);
      cheek.scale.set(0.95, 0.48, 0.32);
      cheek.position.set(side * 0.13, -0.1, -0.035);
      eyePivot.add(cheek);
    }

    bodyGroup.add(eyePivot);
    eyes.push(eyePivot);
  }

  // Cute expressive smile (Pipo) or mischievous smirk (Vex)!
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: isVex && branch !== 'holy' ? '#ffe866' : '#121c38' })
  );
  mouth.position.set(0, 0.42, 0.5);
  mouth.rotation.z = Math.PI;
  if (isVex) mouth.rotation.z = Math.PI + 0.25;
  bodyGroup.add(mouth);

  // Element-specific 3D silhouette accessories
  const accentMat = makeGlowMat(form.accent || '#ffd452');
  const shadeMat = makeGlossMat(form.shade || '#224488');
  const hiGlowMat = makeGlowMat(form.hi || '#ffffff');
  const orbitGroup = new THREE.Group();
  orbitGroup.position.y = 0.56;
  bodyGroup.add(orbitGroup);

  const wingsGroup = new THREE.Group();
  bodyGroup.add(wingsGroup);

  if (branch === 'base') {
    const drop = new THREE.Mesh(GEO.cone, hiGlowMat);
    drop.scale.set(0.62, 0.72, 0.62);
    drop.position.set(0, 1.06, 0);
    bodyGroup.add(drop);
  } else if (branch === 'volt') {
    for (let i = -1; i <= 1; i++) {
      const bolt = new THREE.Mesh(GEO.cone, accentMat);
      bolt.scale.set(0.65, 1.12 - Math.abs(i) * 0.2, 0.5);
      bolt.position.set(i * 0.19, 1.04 - Math.abs(i) * 0.08, 0);
      bolt.rotation.z = i * -0.44;
      bodyGroup.add(bolt);
    }
    for (let i = 0; i < 2 + Math.min(3, tier); i++) {
      const spark = new THREE.Mesh(GEO.octa, accentMat);
      spark.scale.setScalar(0.48);
      const a = (i / (2 + Math.min(3, tier))) * Math.PI * 2;
      spark.position.set(Math.cos(a) * 0.74, 0.1, Math.sin(a) * 0.74);
      orbitGroup.add(spark);
    }
  } else if (branch === 'terra') {
    for (const side of [-1, 1]) {
      const crag = new THREE.Mesh(GEO.octa, shadeMat);
      crag.scale.set(0.8, 1.2, 0.8);
      crag.position.set(side * 0.35, 0.88, -0.05);
      crag.rotation.z = side * -0.45;
      bodyGroup.add(crag);
    }
    const gem = new THREE.Mesh(GEO.octa, accentMat);
    gem.scale.set(0.7, 1.3, 0.7);
    gem.position.set(0, 1.07, 0.04);
    bodyGroup.add(gem);
    for (let i = 0; i < 3; i++) {
      const rock = new THREE.Mesh(GEO.octa, shadeMat);
      rock.scale.setScalar(0.52);
      const a = (i / 3) * Math.PI * 2;
      rock.position.set(Math.cos(a) * 0.8, -0.05, Math.sin(a) * 0.8);
      orbitGroup.add(rock);
    }
  } else if (branch === 'astral') {
    const ring = new THREE.Mesh(GEO.torusThin, accentMat);
    ring.rotation.x = Math.PI * 0.38;
    ring.rotation.y = 0.25;
    orbitGroup.add(ring);
    for (let i = 0; i < 3 + tier; i++) {
      const star = new THREE.Mesh(GEO.octa, hiGlowMat);
      star.scale.setScalar(0.45);
      const a = (i / (3 + tier)) * Math.PI * 2;
      star.position.set(Math.cos(a) * 0.78, Math.sin(a * 2) * 0.15, Math.sin(a) * 0.78);
      orbitGroup.add(star);
    }
  } else if (branch === 'frost') {
    for (let i = -2; i <= 2; i++) {
      const icicle = new THREE.Mesh(GEO.cone, i === 0 ? hiGlowMat : accentMat);
      icicle.scale.set(0.44, 1.08 - Math.abs(i) * 0.16, 0.44);
      icicle.position.set(i * 0.13, 1.04 - Math.abs(i) * 0.07, 0.05);
      icicle.rotation.z = i * -0.22;
      bodyGroup.add(icicle);
    }
    for (let i = 0; i < 4; i++) {
      const flake = new THREE.Mesh(GEO.octa, hiGlowMat);
      flake.scale.set(0.48, 0.16, 0.48);
      const a = (i / 4) * Math.PI * 2;
      flake.position.set(Math.cos(a) * 0.76, 0.08, Math.sin(a) * 0.76);
      orbitGroup.add(flake);
    }
  } else if (branch === 'bloom') {
    const flower = new THREE.Group();
    flower.position.set(0, 1.0, 0.06);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(GEO.sphereSm, makeGlowMat(form.hi || '#ffe0f2'));
      petal.scale.set(1.3, 0.48, 0.88);
      petal.position.set(Math.cos(a) * 0.2, 0.03, Math.sin(a) * 0.2);
      petal.rotation.y = -a;
      flower.add(petal);
    }
    const bud = new THREE.Mesh(GEO.sphereSm, accentMat);
    bud.scale.setScalar(1.0);
    flower.add(bud);
    bodyGroup.add(flower);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(GEO.sphereSm, makeGlowMat(form.body));
      p.scale.set(0.85, 0.32, 0.58);
      const a = (i / 3) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.74, 0.1, Math.sin(a) * 0.74);
      orbitGroup.add(p);
    }
  } else if (branch === 'water') {
    const fin = new THREE.Mesh(GEO.cone, accentMat);
    fin.scale.set(0.35, 1.2, 1.15);
    fin.position.set(0, 0.98, -0.1);
    fin.rotation.x = -0.45;
    bodyGroup.add(fin);
    for (let i = 0; i < 4; i++) {
      const bub = new THREE.Mesh(GEO.sphereSm, makeGlowMat('#aaf7ff', 0.75));
      bub.scale.setScalar(0.68 + (i % 2) * 0.35);
      const a = (i / 4) * Math.PI * 2;
      bub.position.set(Math.cos(a) * 0.74, (i % 2) * 0.18, Math.sin(a) * 0.74);
      orbitGroup.add(bub);
    }
  } else if (branch === 'wind') {
    for (let i = -1; i <= 1; i++) {
      const puff = new THREE.Mesh(GEO.sphereSm, hiGlowMat);
      puff.scale.setScalar(1.35 - Math.abs(i) * 0.25);
      puff.position.set(i * 0.19, 1.0 - Math.abs(i) * 0.05, -0.02);
      bodyGroup.add(puff);
    }
    const swirl = new THREE.Mesh(GEO.torusThin, makeGlowMat(form.accent || '#8cf2ff', 0.78));
    swirl.rotation.x = Math.PI / 2;
    swirl.position.y = -0.14;
    orbitGroup.add(swirl);
    if (tier >= 2) wingsGroup.add(buildWingPair('#e6fff8', form.accent || '#5effd8', 0.88 + tier * 0.08, 'angel'));
  } else if (branch === 'flame') {
    const f1 = new THREE.Mesh(GEO.cone, makeGlowMat('#ff5c29'));
    f1.scale.set(1.0, 1.4, 1.0);
    f1.position.set(0, 1.07, -0.02);
    bodyGroup.add(f1);
    const f2 = new THREE.Mesh(GEO.cone, makeGlowMat('#ffe55c'));
    f2.scale.set(0.58, 0.98, 0.58);
    f2.position.set(0, 1.06, 0.08);
    bodyGroup.add(f2);
    for (let i = 0; i < 4; i++) {
      const emb = new THREE.Mesh(GEO.octa, accentMat);
      emb.scale.setScalar(0.42);
      const a = (i / 4) * Math.PI * 2;
      emb.position.set(Math.cos(a) * 0.74, 0.12, Math.sin(a) * 0.74);
      orbitGroup.add(emb);
    }
    if (tier >= 3) wingsGroup.add(buildWingPair('#ff7838', '#ffe45c', 0.98, 'angel'));
  } else if (branch === 'holy') {
    const halo = new THREE.Mesh(GEO.torus, makeGlowMat('#ffe866'));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.2, 0);
    halo.scale.setScalar(0.92);
    bodyGroup.add(halo);
    wingsGroup.add(buildWingPair('#fffdf0', '#ffd452', 0.92 + tier * 0.08, 'angel', 0.56, -0.34));
    if (tier >= 3) wingsGroup.add(buildWingPair('#fff6c4', '#78f5ff', 0.8, 'angel', 0.34, -0.38));
    if (tier >= 5) wingsGroup.add(buildWingPair('#ffffff', '#ffe866', 0.7, 'angel', 0.78, -0.38));
  } else if (branch === 'shadow') {
    const hornMat = makeGlossMat('#190729', form.accent || '#ff2957', 0.5, 0.22);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(GEO.cone, hornMat);
      horn.scale.set(0.78, 1.3 + tier * 0.12, 0.78);
      horn.position.set(side * 0.28, 1.0, 0.04);
      horn.rotation.z = side * -0.48;
      horn.rotation.x = 0.22;
      bodyGroup.add(horn);
    }
    if (tier >= 1) wingsGroup.add(buildWingPair('#361059', form.accent || '#ff2957', 0.88 + tier * 0.1, 'bat', 0.52, -0.35));
    if (tier >= 4) wingsGroup.add(buildWingPair('#1d0636', '#c978ff', 0.74, 'bat', 0.3, -0.4));
  }

  let auraRing = null;
  if (tier >= 3) {
    const crown = new THREE.Group();
    crown.position.set(0, 1.28, 0);
    const cMat = makeGlowMat(branch === 'shadow' ? '#ff3868' : '#ffd452');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(GEO.cone, cMat);
      spike.scale.set(0.34, 0.58, 0.34);
      spike.position.set(Math.cos(a) * 0.19, 0.05, Math.sin(a) * 0.19);
      crown.add(spike);
    }
    bodyGroup.add(crown);

    auraRing = new THREE.Mesh(GEO.torusThin, makeGlowMat(form.accent || '#ffd452', 0.58));
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.06;
    auraRing.scale.setScalar(1.12 + (tier - 3) * 0.14);
    bodyGroup.add(auraRing);
  }

  const origColor = new THREE.Color(form.body || '#4de8ff');
  const origEmissive = new THREE.Color(form.shade || '#1ba3cc');

  return {
    root,
    bodyGroup,
    orbitGroup,
    wingsGroup,
    auraRing,
    eyes,
    setFlash(active) {
      if (active) {
        bodyMat.color.set('#ffffff');
        bodyMat.emissive.set('#ffffff');
        bodyMat.emissiveIntensity = 0.85;
      } else {
        bodyMat.color.copy(origColor);
        bodyMat.emissive.copy(origEmissive);
        bodyMat.emissiveIntensity = 0.24;
      }
    },
    updateAnim(dt, t, squashX = 1, squashY = 1, speed = 0, isAirborne = false) {
      const running = !isAirborne && speed > 0.3;
      const bob = running ? Math.abs(Math.sin(t * 12)) * 0.11 : Math.sin(t * 3.4) * 0.03;
      const wSquash = running ? Math.sin(t * 12) * 0.07 : Math.sin(t * 3.4) * 0.025;
      bodyGroup.position.y = bob;
      bodyGroup.scale.set(
        scaleMult * squashX * (1 - wSquash),
        scaleMult * squashY * (1 + wSquash),
        scaleMult * squashX * (1 - wSquash)
      );

      // Cute paddling feet!
      for (const f of feet) {
        if (running) {
          f.mesh.position.z = 0.16 + Math.sin(t * 14 + f.side * Math.PI) * 0.14;
          f.mesh.position.y = 0.09 + Math.max(0, Math.cos(t * 14 + f.side * Math.PI)) * 0.07;
        } else if (isAirborne) {
          f.mesh.position.z = 0.08;
          f.mesh.position.y = 0.04;
        } else {
          f.mesh.position.z = 0.16;
          f.mesh.position.y = 0.09;
        }
      }

      orbitGroup.rotation.y += dt * (1.8 + tier * 0.35);

      const flapSpeed = isAirborne ? 14 : 5.5;
      const flapAmp = isAirborne ? 0.55 : 0.22;
      for (const pair of wingsGroup.children) {
        for (const pivot of pair.children) {
          const s = pivot.userData.side || 1;
          pivot.rotation.y = s * Math.sin(t * flapSpeed) * flapAmp;
        }
      }

      if (auraRing) auraRing.rotation.z -= dt * 1.4;

      const blink = Math.sin(t * 1.9) > 0.985 ? 0.15 : 1;
      for (const ep of eyes) ep.scale.y = blink;
    },
  };
}

export function createDropShadow(radius = 0.52, accentColor = '#4de8ff') {
  const group = new THREE.Group();
  const discMat = new THREE.MeshBasicMaterial({
    color: '#050914',
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(GEO.shadowDisc, discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.scale.setScalar(radius / 0.55);
  group.add(disc);

  const ringMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(GEO.shadowRing, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  ring.scale.setScalar(radius / 0.5);
  group.add(ring);

  group.userData = { discMat, ringMat };
  return group;
}

export function buildEnemyModel(kind) {
  const group = new THREE.Group();
  const configs = {
    slime: { body: '#ff5e8a', shade: '#9e1945', accent: '#ffe169', scale: 0.94 },
    hopper: { body: '#52e88a', shade: '#177542', accent: '#ffd452', scale: 1.0 },
    popper: { body: '#c26eff', shade: '#591c99', accent: '#6effea', scale: 1.02 },
    jelly: { body: '#4de8ff', shade: '#164d9e', accent: '#ffe866', scale: 0.98 },
    beetle: { body: '#4f5d7a', shade: '#1c2338', accent: '#ff5268', scale: 1.14 },
  };
  const cfg = configs[kind] || configs.slime;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cfg.body),
    emissive: new THREE.Color(cfg.shade),
    emissiveIntensity: 0.25,
    roughness: 0.18,
    clearcoat: 0.85,
  });

  if (kind === 'beetle') {
    const shell = new THREE.Mesh(GEO.sphereMed, mat);
    shell.scale.set(1.2, 0.82, 1.32);
    shell.position.y = 0.44;
    shell.castShadow = true;
    group.add(shell);

    const rim = new THREE.Mesh(GEO.torus, makeGlowMat(cfg.accent));
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.35, 1.45, 0.8);
    rim.position.y = 0.34;
    group.add(rim);

    const horn = new THREE.Mesh(GEO.cone, makeGlowMat(cfg.accent));
    horn.scale.set(0.75, 1.2, 0.75);
    horn.position.set(0, 0.62, 0.58);
    horn.rotation.x = 0.92;
    group.add(horn);
  } else if (kind === 'jelly') {
    const dome = new THREE.Mesh(GEO.sphereMed, makeGlowMat(cfg.body, 0.86));
    dome.scale.set(1.08, 0.88, 1.08);
    dome.position.y = 0.62;
    group.add(dome);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tent = new THREE.Mesh(GEO.cone, makeGlowMat(cfg.accent));
      tent.scale.set(0.38, 0.95, 0.38);
      tent.rotation.x = Math.PI;
      tent.position.set(Math.cos(a) * 0.25, 0.24, Math.sin(a) * 0.25);
      group.add(tent);
    }
  } else {
    const body = new THREE.Mesh(DROPLET_GEO, mat);
    body.scale.setScalar(cfg.scale);
    body.castShadow = true;
    group.add(body);

    if (kind === 'slime') {
      // Cute bouncy antenna sprout on slimes!
      const sprout = new THREE.Mesh(GEO.sphereSm, makeGlowMat(cfg.accent));
      sprout.position.set(0, 1.0, 0);
      group.add(sprout);
    } else if (kind === 'hopper') {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(GEO.cone, makeGlowMat(cfg.accent));
        ear.scale.set(0.48, 1.05, 0.48);
        ear.position.set(side * 0.24, 0.94, 0);
        ear.rotation.z = side * -0.25;
        group.add(ear);
      }
    } else if (kind === 'popper') {
      const nozzle = new THREE.Mesh(GEO.cyl, makeGlowMat(cfg.accent));
      nozzle.scale.set(0.38, 0.38, 0.38);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.5, 0.48);
      group.add(nozzle);
    }
  }

  // Cute furrowed-brow cartoon eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#11162b' });
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(GEO.sphereSm, eyeMat);
    eye.scale.set(0.7, 0.9, 0.45);
    eye.position.set(side * 0.17, 0.52, 0.44);
    group.add(eye);
    const sh = new THREE.Mesh(GEO.sphereSm, shineMat);
    sh.scale.setScalar(0.26);
    sh.position.set(side * 0.17 - 0.02, 0.56, 0.49);
    group.add(sh);
  }

  group.userData = { mat, baseColor: new THREE.Color(cfg.body) };
  return group;
}

export function buildGuardianModel(kind) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const wingsGroup = new THREE.Group();
  bodyGroup.add(wingsGroup);

  let mainMat;
  if (kind === 'queen_buzzy') {
    mainMat = new THREE.MeshPhysicalMaterial({ color: '#ffd84a', emissive: '#b56e0c', emissiveIntensity: 0.26, roughness: 0.16, clearcoat: 0.9 });
    const body = new THREE.Mesh(GEO.sphereHi, mainMat);
    body.scale.set(1.95, 1.55, 2.25);
    body.position.y = 1.05;
    body.castShadow = true;
    bodyGroup.add(body);

    const stripeMat = makeGlossMat('#261830', '#12081a', 0.1, 0.3);
    for (const z of [-0.35, 0.15]) {
      const stripe = new THREE.Mesh(GEO.torus, stripeMat);
      stripe.scale.set(2.18, 1.68, 1.62);
      stripe.position.set(0, 1.05, z);
      bodyGroup.add(stripe);
    }

    const crown = new THREE.Mesh(GEO.cone, makeGlowMat('#ffe870'));
    crown.scale.set(1.65, 1.25, 1.65);
    crown.position.set(0, 1.98, 0.2);
    bodyGroup.add(crown);

    wingsGroup.add(buildWingPair('#e6faff', '#8cf2ff', 2.25, 'angel', 1.35, -0.15));
  } else if (kind === 'king_clack') {
    mainMat = new THREE.MeshPhysicalMaterial({ color: '#3cc8ff', emissive: '#164d9e', emissiveIntensity: 0.3, roughness: 0.14, clearcoat: 0.95 });
    const shell = new THREE.Mesh(GEO.sphereHi, mainMat);
    shell.scale.set(2.45, 1.52, 2.15);
    shell.position.y = 0.92;
    shell.castShadow = true;
    bodyGroup.add(shell);

    const clawMat = makeGlowMat('#7cf7ff');
    for (const side of [-1, 1]) {
      const claw = new THREE.Mesh(GEO.octa, clawMat);
      claw.scale.set(1.95, 1.55, 2.25);
      claw.position.set(side * 1.48, 0.85, 0.88);
      bodyGroup.add(claw);
    }
    const crown = new THREE.Mesh(GEO.octa, makeGlowMat('#ffd452'));
    crown.scale.set(1.55, 1.65, 1.55);
    crown.position.set(0, 1.98, 0);
    bodyGroup.add(crown);
  } else {
    mainMat = new THREE.MeshPhysicalMaterial({ color: '#ff8cd9', emissive: '#6e2087', emissiveIntensity: 0.35, roughness: 0.16, clearcoat: 0.9 });
    const body = new THREE.Mesh(DROPLET_GEO, mainMat);
    body.scale.setScalar(2.15);
    body.castShadow = true;
    bodyGroup.add(body);

    const halo = new THREE.Mesh(GEO.torus, makeGlowMat('#5effd8'));
    halo.rotation.x = Math.PI / 2;
    halo.scale.setScalar(1.95);
    halo.position.y = 2.28;
    bodyGroup.add(halo);

    wingsGroup.add(buildWingPair('#ff78cb', '#5effd8', 2.65, 'angel', 1.35, -0.45));
    wingsGroup.add(buildWingPair('#c57dff', '#ffe875', 2.05, 'angel', 0.85, -0.5));
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#140c24' });
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(GEO.sphereSm, eyeMat);
    eye.scale.set(1.45, 1.75, 0.82);
    eye.position.set(side * 0.44, 1.16, 1.0);
    bodyGroup.add(eye);
    const sh = new THREE.Mesh(GEO.sphereSm, shineMat);
    sh.scale.setScalar(0.5);
    sh.position.set(side * 0.44 - 0.05, 1.24, 1.08);
    bodyGroup.add(sh);
  }

  const baseColor = mainMat.color.clone();
  return {
    root,
    bodyGroup,
    wingsGroup,
    setFlash(active) {
      mainMat.color.set(active ? '#ffffff' : baseColor);
      mainMat.emissiveIntensity = active ? 0.9 : 0.28;
    },
    updateAnim(dt, t, squashX = 1, squashY = 1) {
      bodyGroup.scale.set(squashX, squashY, squashX);
      for (const pair of wingsGroup.children) {
        for (const pivot of pair.children) {
          const s = pivot.userData.side || 1;
          pivot.rotation.y = s * Math.sin(t * 10) * 0.48;
        }
      }
    },
  };
}

export function buildPropModel(type, accent = '#4de8ff') {
  const group = new THREE.Group();

  if (type === 'dew') {
    const drop = new THREE.Mesh(GEO.octa, makeGlowMat('#5ef2ff'));
    drop.scale.set(0.95, 1.35, 0.95);
    group.add(drop);
    const halo = new THREE.Mesh(GEO.torus, makeGlowMat('#ffffff', 0.45));
    halo.scale.setScalar(0.68);
    group.add(halo);
  } else if (type === 'shard') {
    const crystal = new THREE.Mesh(GEO.octa, makeGlowMat('#d678ff'));
    crystal.scale.set(1.35, 2.1, 1.35);
    group.add(crystal);
    const ring = new THREE.Mesh(GEO.torus, makeGlowMat('#ffd452', 0.88));
    ring.rotation.x = Math.PI / 2;
    ring.scale.setScalar(0.92);
    group.add(ring);
  } else if (type === 'berry') {
    const berry = new THREE.Mesh(GEO.sphereMed, makeGlowMat('#ff5285'));
    berry.scale.setScalar(0.62);
    group.add(berry);
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(GEO.cone, makeGlowMat('#5eff9c'));
      leaf.scale.set(0.5, 0.48, 0.5);
      const a = (i / 3) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14);
      leaf.rotation.z = -Math.cos(a) * 0.5;
      group.add(leaf);
    }
  } else if (type === 'relic') {
    const core = new THREE.Mesh(GEO.octa, makeGlowMat('#ffe566'));
    core.scale.set(1.65, 2.25, 1.65);
    group.add(core);
    const halo = new THREE.Mesh(GEO.torus, makeGlowMat('#5ef2ff'));
    halo.scale.setScalar(1.32);
    group.add(halo);
  } else if (type === 'boost_ring') {
    // Flight-aligned golden Boost Ring (local +Z points along launch trajectory so Pipo flies straight THROUGH it!)
    const ring = new THREE.Mesh(GEO.boostOuter, makeGlowMat('#ffd452'));
    group.add(ring);
    const inner = new THREE.Mesh(GEO.boostInner, makeGlowMat('#6effea', 0.85));
    inner.name = 'inner';
    group.add(inner);
    // Cute golden forward-pointing chevron fins on top & bottom showing flight direction (+Z)!
    const finMat = makeGlowMat('#fff4a3');
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(GEO.cone, finMat);
      fin.scale.set(0.75, 1.0, 0.75);
      fin.rotation.x = Math.PI / 2;
      fin.position.set(0, side * 1.24, 0.14);
      group.add(fin);
    }
  } else if (type === 'altar') {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.22, 16), makeGlossMat('#c9b8f5', '#422099', 0.25));
    step.position.y = 0.11;
    group.add(step);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.28, 0.35, 16), makeGlossMat('#f0e6ff', '#6c3dd6', 0.3));
    base.position.y = 0.38;
    group.add(base);
    const crystal = new THREE.Mesh(GEO.octa, makeGlowMat('#c978ff'));
    crystal.scale.set(1.65, 2.7, 1.65);
    crystal.position.y = 1.62;
    crystal.name = 'spin';
    group.add(crystal);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.085, 8, 26), makeGlowMat('#ffd452'));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.72;
    group.add(halo);
  } else if (type === 'portal') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.35, 1.3), makeGlossMat('#d6dfff', '#2c428c', 0.2));
    plinth.position.y = 0.18;
    group.add(plinth);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.2, 12, 30), makeGlowMat('#5ef2ff'));
    frame.position.y = 1.65;
    group.add(frame);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.07, 8, 28), makeGlowMat('#ffd452'));
    outer.position.y = 1.65;
    group.add(outer);
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.25, 24), new THREE.MeshBasicMaterial({
      color: '#a86eff',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }));
    swirl.position.y = 1.65;
    swirl.name = 'swirl';
    group.add(swirl);
  } else if (type === 'checkpoint') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.24, 12), makeGlossMat('#8ea2cc'));
    base.position.y = 0.12;
    group.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.9, 10), makeGlossMat('#e6eeff'));
    pole.position.y = 1.05;
    group.add(pole);
    const orb = new THREE.Mesh(GEO.octa, makeGlowMat('#5c6f94'));
    orb.scale.setScalar(1.3);
    orb.position.y = 2.15;
    orb.name = 'orb';
    group.add(orb);
  } else if (type === 'crate') {
    const tex = getSpecialBlockTexture('crate');
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 1.26, 1.26),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.06 })
    );
    box.position.y = 0.63;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  } else if (type === 'plate') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.14, 18), makeGlossMat('#525e80'));
    rim.position.y = 0.07;
    group.add(rim);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.2, 18), makeGlowMat('#ff6b8b'));
    pad.position.y = 0.12;
    pad.name = 'pad';
    group.add(pad);
  } else if (type === 'switch') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.6, 12), makeGlossMat('#626d8a'));
    stand.position.y = 0.3;
    group.add(stand);
    const gem = new THREE.Mesh(GEO.octa, makeGlowMat('#ff6b8b'));
    gem.scale.setScalar(1.35);
    gem.position.y = 1.02;
    gem.name = 'gem';
    group.add(gem);
  } else if (type === 'conduit') {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 1.45, 12), makeGlossMat('#3a486e'));
    coil.position.y = 0.72;
    group.add(coil);
    const ring = new THREE.Mesh(GEO.torus, makeGlowMat('#4de8ff'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.1;
    ring.scale.setScalar(0.95);
    group.add(ring);
    const orb = new THREE.Mesh(GEO.sphereMed, makeGlowMat('#ffe14d'));
    orb.scale.setScalar(0.8);
    orb.position.y = 1.72;
    orb.name = 'orb';
    group.add(orb);
  } else if (type === 'pylon') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.85, 8), makeGlossMat('#493373', '#231345', 0.28));
    col.position.y = 0.92;
    group.add(col);
    const orb = new THREE.Mesh(GEO.octa, makeGlowMat('#5ef2ff'));
    orb.scale.set(1.45, 1.9, 1.45);
    orb.position.y = 2.22;
    orb.name = 'orb';
    group.add(orb);
  } else if (type === 'bounce') {
    // Unmistakable Super Mario / Kirby Toadstool Bounce Mushroom: tall tapered cream stalk, ruffled collar, underside gills & overhanging polka-dot umbrella cap!
    const stem = new THREE.Mesh(GEO.mushStem, makeGlossMat('#fff3dc', '#7a5a32', 0.08, 0.42));
    stem.position.y = 0.43;
    stem.castShadow = true;
    group.add(stem);

    const collar = new THREE.Mesh(GEO.mushCollar, makeGlossMat('#f7e4be', '#7a5a32', 0.06, 0.45));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.62;
    group.add(collar);

    const gills = new THREE.Mesh(GEO.mushGills, makeGlossMat('#f2dbb3', '#6b4d24', 0.08, 0.5));
    gills.position.y = 0.82;
    group.add(gills);

    const cap = new THREE.Mesh(
      GEO.mushCap,
      new THREE.MeshPhysicalMaterial({ color: '#ff477e', emissive: '#8c143d', emissiveIntensity: 0.22, roughness: 0.16, clearcoat: 0.9 })
    );
    cap.scale.set(1.06, 0.68, 1.06);
    cap.position.y = 0.8;
    cap.castShadow = true;
    group.add(cap);

    // Crisp raised cream polka-dots across the umbrella cap!
    const spotMat = makeGlowMat('#fff8d6');
    const topSpot = new THREE.Mesh(GEO.sphereSm, spotMat);
    topSpot.scale.set(1.65, 0.42, 1.65);
    topSpot.position.y = 1.38;
    group.add(topSpot);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(GEO.sphereSm, spotMat);
      sp.scale.set(1.15, 0.48, 1.15);
      sp.position.set(Math.cos(a) * 0.56, 1.14, Math.sin(a) * 0.56);
      group.add(sp);
    }
  } else {
    group.add(new THREE.Mesh(GEO.octa, makeGlowMat(accent)));
  }

  return group;
}
