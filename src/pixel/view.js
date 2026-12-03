import * as THREE from 'three';

// The world is drawn in an oblique ("cabinet") projection so pixel art stays exact:
//   - anything facing the camera (block fronts, every sprite) is drawn 1:1, PPU pixels per unit
//   - depth (world z) slides things up the screen and a little to the left, which shows the
//     top and left faces of blocks without rotating or scaling any artwork
export const PPU = 16;
export const KX = 0.25; // screen-left shift per unit of depth, in world units of x
export const KY = 0.5; // screen-up shift per unit of depth, in world units of y
export const TOP_PPU = PPU * KY; // pixels per unit of depth on top faces
export const SIDE_PPU = PPU * KX; // pixels per unit of depth on left faces
export const CAM_DIST = 60;

/** Screen position, in pixels from the world origin, of a world point. */
export const screenX = (x, z) => PPU * (x + KX * z);
export const screenY = (y, z) => PPU * (y - KY * z);

/**
 * How far to nudge something in x/y so the given world point lands exactly on a screen pixel.
 * The camera is snapped the same way, so snapped art never shimmers as the view scrolls.
 */
export function snapDelta(x, y, z, out) {
  out.x = Math.round(screenX(x, z)) / PPU - KX * z - x;
  out.y = Math.round(screenY(y, z)) / PPU + KY * z - y;
  return out;
}

/**
 * Picks an internal resolution close to targetH rows that upscales by a whole number of
 * device pixels, so every game pixel is the same size on screen.
 */
export function computeInternalSize(cssW, cssH, dpr, targetH) {
  const devW = Math.max(1, Math.round(cssW * dpr));
  const devH = Math.max(1, Math.round(cssH * dpr));
  const targetW = (targetH * 16) / 9;
  const scale = Math.max(1, Math.round(Math.min(devH / targetH, devW / targetW)));
  const even = (n) => n + (n % 2);
  const w = even(Math.ceil(devW / scale));
  const h = even(Math.ceil(devH / scale));
  return { w, h, scale, cssW: (w * scale) / dpr, cssH: (h * scale) / dpr };
}

const _shear = new THREE.Matrix4();

/** Sizes the orthographic frustum to the internal resolution and applies the oblique shear. */
export function applyOblique(camera, internalW, internalH) {
  camera.left = -internalW / (2 * PPU);
  camera.right = internalW / (2 * PPU);
  camera.top = internalH / (2 * PPU);
  camera.bottom = -internalH / (2 * PPU);
  camera.near = 1;
  camera.far = CAM_DIST * 2;
  camera.updateProjectionMatrix();
  // View-space shear: a point CAM_DIST in front of the camera (the follow target) stays centred.
  _shear.set(
    1, 0, KX, KX * CAM_DIST,
    0, 1, -KY, -KY * CAM_DIST,
    0, 0, 1, 0,
    0, 0, 0, 1
  );
  camera.projectionMatrix.multiply(_shear);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Places the camera so the (already pixel-snapped) target sits at the screen centre. */
export function aimCamera(camera, tx, ty, tz) {
  camera.position.set(tx, ty, tz + CAM_DIST);
  camera.rotation.set(0, 0, 0);
  camera.updateMatrixWorld();
}

const _d = { x: 0, y: 0 };

/** Snaps a camera target to the pixel grid (z is left alone). */
export function snapTarget(x, y, z, out) {
  snapDelta(x, y, z, _d);
  out.x = x + _d.x;
  out.y = y + _d.y;
  out.z = z;
  return out;
}
