import * as THREE from 'three';

// Shared GPU Material & Geometry Pool to prevent per-frame/per-prop allocations on mobile WebGL
const basicCache = new Map();
const stdCache = new Map();

export function getBasicMat(color, opacity = 1, side = THREE.FrontSide) {
  const key = `${color}_${opacity.toFixed(2)}_${side}`;
  let mat = basicCache.get(key);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      side,
      depthWrite: opacity >= 1,
    });
    mat.userData.shared = true;
    basicCache.set(key, mat);
  }
  return mat;
}

export function getStdMat(color, roughness = 0.5, metalness = 0.05, emissive = '#000000', emissiveIntensity = 0, opacity = 1) {
  const key = `${color}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}_${opacity}`;
  let mat = stdCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent: opacity < 1,
      opacity,
    });
    mat.userData.shared = true;
    stdCache.set(key, mat);
  }
  return mat;
}

/**
 * Safely disposes non-shared geometries and materials when unloading a stage
 * so mobile browser WebGL memory stays flat across all 18 stages!
 */
export function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.shared) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || m.userData?.shared) continue;
        // Per-object canvas textures (block faces, character sprites) go with their material
        if (m.userData?.ownsMap && m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
  while (root.children.length > 0) {
    root.remove(root.children[0]);
  }
}
