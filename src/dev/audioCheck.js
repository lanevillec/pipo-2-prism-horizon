// Dev tool: renders a soundtrack offline (faster than real time, no speakers needed) and
// reports its levels, so the mix can be checked without listening.
//   const a = await import('/src/dev/audioCheck.js'); await a.checkAll()
import { AudioEngine } from '../audio/engine.js';
import { SOUNDTRACKS } from '../audio/songs.js';
import { prepareSong } from '../audio/arrange.js';
import { SFX } from '../audio/sfx.js';
import { seeded } from './trace.js';

const db = (v) => +(20 * Math.log10(Math.max(v, 1e-9))).toFixed(1);

/** Renders `seconds` of a track through the whole mixer. opts.solo keeps one bus only. */
export async function renderTrack(name, seconds = 30, opts = {}) {
  const rate = 44100;
  const ctx = new OfflineAudioContext(2, Math.floor(seconds * rate), rate);
  const eng = new AudioEngine();
  eng.ctx = ctx;
  eng._build();
  const song = prepareSong(SOUNDTRACKS[name]);
  eng._openTrack(song);
  if (opts.solo) {
    for (const bus of ['lead', 'seq', 'keys', 'pad', 'bass', 'kit', 'perc']) {
      if (bus !== opts.solo) eng.track[bus].gain.value = 0;
    }
    eng.track.dust.disconnect();
  }
  let steps = 0;
  for (let t = 0.05; t < seconds - 1.5; t += song.stepSec, steps++) {
    eng._scheduleStep(song, steps + (opts.from || 0), t);
  }
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  let lo = 0;
  let hiSum = 0;
  let loSum = 0;
  let side = 0;
  // Tone balance: how the energy divides between five bands (split at 150, 500, 2000, 6000 Hz)
  const edges = [150, 500, 2000, 6000].map((hz) => 1 - Math.exp((-2 * Math.PI * hz) / rate));
  const lp = edges.map(() => [0, 0]);
  const bandSum = [0, 0, 0, 0, 0];
  const win = Math.floor(rate * 0.4);
  let wsum = 0;
  let quiet = Infinity;
  let loud = 0;
  for (let i = 0; i < L.length; i++) {
    const m = (L[i] + R[i]) / 2;
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    if (a > peak) peak = a;
    if (a >= 0.999) clipped++;
    sum += m * m;
    side += ((L[i] - R[i]) / 2) ** 2;
    // one-pole split near 300 Hz: how much of the energy is bass
    lo += (m - lo) * 0.042;
    loSum += lo * lo;
    hiSum += (m - lo) * (m - lo);
    let below = 0;
    for (let b = 0; b < edges.length; b++) {
      lp[b][0] += (m - lp[b][0]) * edges[b];
      lp[b][1] += (lp[b][0] - lp[b][1]) * edges[b];
      bandSum[b] += (lp[b][1] - below) ** 2;
      below = lp[b][1];
    }
    bandSum[4] += (m - below) ** 2;
    wsum += m * m;
    if ((i + 1) % win === 0) {
      const r = Math.sqrt(wsum / win);
      if (i > rate && i < L.length - rate * 2) {
        quiet = Math.min(quiet, r);
        loud = Math.max(loud, r);
      }
      wsum = 0;
    }
  }
  return {
    name, steps,
    peakDb: db(peak), rmsDb: db(Math.sqrt(sum / L.length)), clipped,
    quietDb: db(quiet), loudDb: db(loud),
    bassShare: +(loSum / (loSum + hiSum)).toFixed(2),
    width: +(Math.sqrt(side / Math.max(sum, 1e-12))).toFixed(2),
    bandsDb: bandSum.map((v) => db(Math.sqrt(v / L.length))),
  };
}

/**
 * Renders one sound effect through the mixer: its peak level, and a fingerprint of its samples
 * for proving that a change to the engine left the effects sounding exactly as they did.
 */
export async function renderEffect(name) {
  const rate = 44100;
  const ctx = new OfflineAudioContext(1, rate * 3, rate);
  // The engine only plays into a running context; an offline one is 'suspended' until rendered
  Object.defineProperty(ctx, 'state', { value: 'running' });
  // Seeded through the effect itself: the two dialogue blips pick their pitch at random
  const realRandom = Math.random;
  Math.random = seeded(7);
  const eng = new AudioEngine();
  eng.ctx = ctx;
  eng._build();
  SFX[name](eng);
  Math.random = realRandom;
  const data = (await ctx.startRendering()).getChannelData(0);
  let peak = 0;
  let hash = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    peak = Math.max(peak, Math.abs(data[i]));
    hash ^= Math.round(data[i] * 32767) & 0xffff;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return { name, peakDb: db(peak), print: hash.toString(16).padStart(8, '0') };
}

export async function checkAll(seconds = 30) {
  const rows = [];
  for (const name of Object.keys(SOUNDTRACKS)) rows.push(await renderTrack(name, seconds));
  return rows;
}

export async function soloLevels(name, seconds = 20) {
  const out = {};
  for (const bus of ['lead', 'seq', 'keys', 'pad', 'bass', 'kit', 'perc']) {
    out[bus] = (await renderTrack(name, seconds, { solo: bus })).rmsDb;
  }
  return out;
}
