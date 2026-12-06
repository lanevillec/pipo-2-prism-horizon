// Pipo 2: Prism Horizon: the synthesizer. Everything is made in the browser with Web Audio.
//
// The soundtrack is warm, straight-time techno: a kick on every beat, a clap on two and four,
// the band dipping under each kick, and the whole mix run through a tape machine (a few cents
// of pitch drift, gentle saturation, the top end rolled off, a little record dust).
//
import { SOUNDTRACKS } from './songs.js';
import { prepareSong } from './arrange.js';
import { hzOf, mod12 } from './notes.js';
import { SFX } from './sfx.js';

/** Overall level of the music against the sound effects. */
const MUSIC_LEVEL = 0.34;

// How far ahead of the audio clock notes are kept scheduled, and how often the queue is topped
// up. Notes are placed on the audio clock itself, so the beat stays steady however busy the
// frame loop is.
const LOOKAHEAD = 0.3;
const PUMP_MS = 40;

/** A burst of decaying noise for the reverb: a soft, dark room that grows duller as it dies away. */
function makeImpulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      low += (Math.random() * 2 - 1 - low) * (0.42 - 0.32 * p);
      data[i] = low * Math.pow(1 - p, 2.4) * (i < 600 ? i / 600 : 1);
    }
  }
  return buf;
}

/** A few seconds of record surface to loop under the music: faint hiss, ticks and the odd pop. */
function makeDust(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      low += (Math.random() * 2 - 1 - low) * 0.3;
      data[i] = low * 0.01;
    }
    const pops = Math.floor(seconds * 6);
    for (let p = 0; p < pops; p++) {
      const at = Math.floor(Math.random() * (len - 200));
      const big = Math.random() < 0.15;
      const amp = big ? 0.22 + Math.random() * 0.25 : 0.04 + Math.random() * 0.12;
      const tau = big ? 14 : 2 + Math.random() * 5;
      let s = 0;
      for (let k = 0; k < tau * 6; k++) {
        s += (Math.random() * 2 - 1 - s) * (big ? 0.35 : 0.8);
        data[at + k] += s * amp * Math.exp(-k / tau);
      }
    }
  }
  return buf;
}

/** Tape saturation: straight for quiet sound, rounding off the peaks. */
function tapeCurve() {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) curve[i] = Math.tanh(1.8 * ((i / (n - 1)) * 2 - 1)) / 0.9;
  return curve;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.currentTrack = null;
    this.song = null;
    this.track = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.masterGain = null;
    this.musicGain = null;
    this.musicIn = null;
    this.sfxGain = null;
    this.noiseBuf = null;
  }

  init() {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._build();
    } catch {}
  }

  /**
   * Builds the mixer on this.ctx: music and effects into a master level, then a soft limiter.
   * The music alone runs through a tape machine first (the effects stay crisp on top of it).
   */
  _build() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.4;
    // Catches the peaks when a busy bar and a burst of effects land together
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 10;
    limiter.ratio.value = 4;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.16;
    this.masterGain.connect(limiter);
    limiter.connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = MUSIC_LEVEL;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.58;
    this.sfxGain.connect(this.masterGain);

    // The tape: a very short delay whose length drifts (slow wow, a trace of flutter), so the
    // pitch of everything wanders by a few cents together, then gentle saturation.
    this.musicIn = ctx.createGain();
    const wow = ctx.createDelay(0.05);
    wow.delayTime.value = 0.012;
    for (const [hz, depth] of [[0.47, 0.0006], [5.9, 0.00002]]) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = hz;
      const amount = ctx.createGain();
      amount.gain.value = depth;
      lfo.connect(amount);
      amount.connect(wow.delayTime);
      lfo.start();
    }
    const pre = ctx.createGain();
    pre.gain.value = 0.5;
    const drive = ctx.createWaveShaper();
    drive.curve = tapeCurve();
    drive.oversample = '2x';
    this.musicIn.connect(wow);
    wow.connect(pre);
    pre.connect(drive);
    drive.connect(this.musicGain);

    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.dustBuf = makeDust(ctx, 5);

    // One room shared by every track
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = makeImpulse(ctx, 2.0);
    this.reverb.connect(this.musicIn);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.4, this.ctx.currentTime);
    }
    return this.muted;
  }

  playMusic(name) {
    if (this.currentTrack === name && this.timer) return;
    this.currentTrack = name;
    this.song = prepareSong(SOUNDTRACKS[name] || SOUNDTRACKS.sunpetal);
    this.step = 0;
    this.nextTime = 0;
    if (!this.timer) this.timer = setInterval(() => this._pump(), PUMP_MS);
  }

  /** Tops up the queue of scheduled notes. */
  _pump() {
    const ctx = this.ctx;
    const song = this.song;
    if (this.muted || !ctx || ctx.state !== 'running' || !song) {
      this.nextTime = 0;
      return;
    }
    try {
      const now = ctx.currentTime;
      if (!this.track || this.track.song !== song) this._openTrack(song);
      // Just started, or the timer was held up (a stage loading, the tab in the background):
      // carry on from now rather than rushing to catch up
      if (!this.nextTime || this.nextTime < now) this.nextTime = now + 0.06;
      while (this.nextTime < now + LOOKAHEAD) {
        this._scheduleStep(song, this.step, this.nextTime);
        this.step++;
        this.nextTime += song.stepSec;
      }
    } catch {}
  }

  /**
   * A track's own corner of the mixer: a bus per instrument, an echo timed to the beat, a send
   * to the room, the tone filter the whole band plays through, and the record dust underneath.
   * The chords, synth line and bass share a level that dips under each kick. The synth line
   * has its own filter, which opens and closes slowly over sixteen bars. The outgoing track
   * fades out under the new one.
   */
  _openTrack(song) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (this.track) this._closeTrack(this.track, now);

    const out = ctx.createGain();
    out.connect(this.musicIn);
    const lowpass = (hz, q = 0.6) => {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = hz;
      f.Q.value = q;
      return f;
    };
    const level = (amount, to) => {
      const g = ctx.createGain();
      g.gain.value = amount;
      g.connect(to);
      return g;
    };
    const tone = lowpass(song.tape, 0.5);
    tone.connect(out);
    const duck = level(1, tone);

    const wetCut = lowpass(3200);
    wetCut.connect(this.reverb);
    const wet = level(song.room, wetCut);

    const delay = ctx.createDelay(1);
    delay.delayTime.value = Math.min(0.95, song.stepSec * (song.echoSteps || 2));
    const damp = lowpass(1900);
    delay.connect(damp);
    damp.connect(level(0.36, delay));
    damp.connect(tone);
    const echo = level(song.echo, delay);

    const lfos = [];
    const lfo = (hz, depth, param) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = hz;
      const amount = ctx.createGain();
      amount.gain.value = depth;
      osc.connect(amount);
      if (param) amount.connect(param);
      osc.start();
      lfos.push(osc);
      return amount;
    };
    const panner = (pan, to) => {
      if (!ctx.createStereoPanner) return to;
      const n = ctx.createStereoPanner();
      n.pan.value = pan;
      n.connect(to);
      return n;
    };

    const bus = (cut, toEcho, toRoom, to = tone) => {
      const g = ctx.createGain();
      let tail = g;
      if (cut) {
        tail = typeof cut === 'number' ? lowpass(cut) : cut;
        g.connect(tail);
      }
      tail.connect(to);
      if (toEcho) tail.connect(level(toEcho, echo));
      if (toRoom) tail.connect(level(toRoom, wet));
      return g;
    };

    // The electric piano drifts slowly from side to side, as the old stereo ones do
    const keysPan = panner(0, duck);
    if (keysPan !== duck) lfo(0.19, 0.38, keysPan.pan);
    const seqTone = lowpass(song.seqCut || 1500, 3);
    lfo(1 / (128 * song.stepSec), 1300, seqTone.detune); // cents
    const seq = bus(seqTone, 0.5, 0.3, duck);
    const perc = bus(0, 0, 0.3);

    const dust = ctx.createBufferSource();
    dust.buffer = this.dustBuf;
    dust.loop = true;
    dust.connect(level(0.3 * (song.dust || 0), out));
    dust.start(now);

    this.track = {
      song, out, wet, lfos, dust, tone, duck, seq, perc,
      vib: lfo(4.8, 6, null), // cents, for held lead notes
      seqL: panner(-0.4, seq),
      seqR: panner(0.4, seq),
      hat: panner(0.22, perc),
      lead: bus(song.leadCut || 3000, 1, 0.8),
      keys: bus(2600, song.keysEcho ?? 0.25, 0.6, keysPan),
      pad: bus(1400, 0, 1, duck),
      bass: bus(900, 0, 0, duck),
      kit: bus(0, 0, 0),
    };
  }

  _closeTrack(tr, now) {
    tr.out.gain.setTargetAtTime(0, now, 0.07);
    tr.wet.gain.setTargetAtTime(0, now, 0.07);
    setTimeout(() => {
      try {
        for (const osc of tr.lfos) osc.stop();
        tr.dust.stop();
        tr.out.disconnect();
        tr.wet.disconnect();
      } catch {}
    }, 1200);
  }

  /**
   * Everything that sounds on step n of the song (an eighth note, and the sixteenth after it),
   * placed at time t on the audio clock.
   */
  _scheduleStep(song, n, t) {
    const tr = this.track;
    const S = song.stepSec;
    const half = S / 2;
    const i = n % song.len;
    const pass = Math.floor(n / song.len);
    // Each time round the tune is dressed a little differently. Every second pass adds a glint
    // to the melody and an octave to the synth line. Every fourth opens as a breakdown: the
    // kick, clap and bass drop out and the tone filter closes, opening again as the beat
    // comes back. Each eight bars end with the song's fill.
    const full = pass % 2 === 1;
    const long = song.len >= 64;
    const dropLen = song.len >> 2;
    const drop = long && pass % 4 === 2 && i < dropLen;
    if (drop && i === 0) {
      const cut = tr.tone.frequency;
      cut.setValueAtTime(song.tape, t);
      cut.exponentialRampToValueAtTime(640, t + 0.15);
      cut.exponentialRampToValueAtTime(song.tape, t + dropLen * S);
    }
    const beat = i % 8;
    const fill = (i >> 3) % 8 === 7 && !drop ? song.fill : null;

    const lead = song.lead[i];
    if (lead > 0) this._lead(song, tr, lead, t, song.leadHold[i] * S * 0.96, full);

    const answer = song.answers[i];
    if (answer && (song.bells || full)) this._bell(tr, answer, t, S * 3, song.leadVol * 0.38);

    const chord = song.harmony[i >> 2];
    if (chord) {
      // The synth line climbs the chord's own notes
      if (song.seq) {
        const low = song.seqBase || 60;
        const root = low + mod12(chord.root - low);
        for (let sub = 0; sub < 2; sub++) {
          const k = song.seqSteps[(i * 2 + sub) % song.seqSteps.length];
          if (!(k >= 0)) continue;
          const m = root + chord.steps[k % chord.steps.length] + 12 * Math.floor(k / chord.steps.length);
          const at = t + sub * half;
          this._osc(sub ? tr.seqL : tr.seqR, song.seqWave || 'sawtooth', hzOf(m), at, half * 1.7, song.seq * 5, 'pluck');
          if (full) this._osc(tr.seq, 'triangle', hzOf(m + 12), at, half * 1.2, song.seq * 1.6, 'pluck');
        }
      }

      const key = song.keysSteps[i % song.keysSteps.length];
      const held = key === 'X' || (key === '-' && i % 4 === 0 && chord.change && song.keysSteps.includes('X'));
      if (held || key === 'x') {
        const next = song.harmony[(i >> 2) + 1];
        let steps = key === 'X' ? song.keysGate[i % song.keysSteps.length] : 4;
        if (i % 4 === 0 && next && next.change) steps = Math.min(steps, 4);
        const dur = held ? steps * S * 0.97 : S * 0.85;
        chord.notes.forEach((f, k) => {
          this._ep(tr.keys, f, t + k * 0.008, dur, song.keys * (held ? 1 : 1.6) * (drop ? 1.15 : 1) * (k ? 0.85 : 1));
        });
      }
      if (song.pad && (beat === 0 || (i % 4 === 0 && chord.change))) {
        const next = song.harmony[(i >> 2) + 1];
        const steps = beat === 0 && !(next && next.change) ? 8 : 4;
        for (const f of chord.notes) this._osc(tr.pad, 'sine', f, t, steps * S, song.pad, 'wash');
      }

      if (!drop) {
        const low = 38 + mod12(chord.root - 38);
        for (let sub = 0; sub < 2; sub++) {
          const q = (i * 2 + sub) % song.bassSteps.length;
          const tok = song.bassSteps[q];
          if (tok === '-') continue;
          const f = hzOf(low + (tok === 'R' ? 12 : tok === '5' ? 7 : 0));
          const at = t + sub * half;
          const dur = Math.min(song.bassGate[q], 12) * half * 0.9;
          // (the triangles let small speakers, which have no real bass, still hear the line)
          this._osc(tr.bass, 'sine', f, at, dur, song.bassVol * 0.65, 'hold');
          this._osc(tr.bass, 'triangle', f, at, dur, song.bassVol * 0.4, 'hold');
          this._osc(tr.bass, 'triangle', f * 2, at, Math.min(dur, 0.3), song.bassVol * 0.18, 'pluck');
          if (song.bassSaw) this._osc(tr.bass, 'sawtooth', f, at, Math.min(dur, 0.22), song.bassVol * song.bassSaw, 'pluck');
        }
      }
    }

    const kit = song.kit[i % song.kit.length];
    if (kit) {
      if (kit.k && !drop && !(fill === 'drop' && beat >= 2)) this._kick(tr, t, song.kick || 1, song);
      if (kit.s && !drop) this._snare(tr, t, 1, song.snare);
      if (kit.h) this._noiseAt(tr.hat, t, 0.11, 0.15, 7000, 'highpass');
      if (kit.t) this._rim(tr, t, 1);
    }
    if (fill === 'roll' && beat >= 4) {
      for (let sub = 0; sub < 2; sub++) {
        this._snare(tr, t + sub * half, 0.2 + 0.06 * ((beat - 4) * 2 + sub), song.snare, true);
      }
    }
    if (fill === 'drop' && beat === 2) this._riser(tr, t, 6 * S);
    if (long && pass % 4 === 2 && i === dropLen - 8) this._riser(tr, t, 8 * S);
    if (long && pass % 4 === 2 && i === dropLen) this._noiseAt(tr.perc, t, 0.8, 0.06, 3200, 'bandpass', 0.5);

    if (song.hats) {
      const soft = drop ? 0.6 : 1;
      if (!(kit && kit.h)) this._noiseAt(tr.hat, t, 0.028, song.hats * 0.13 * soft, 7800, 'highpass');
      this._noiseAt(tr.hat, t + half, 0.024, song.hats * 0.08 * soft, 7800, 'highpass');
    }
  }

  /**
   * One oscillator with a shaped level. 'hold': struck, then sustained to the end of the note.
   * 'pluck': struck, then dying away over the note. 'swell': faded in and out. 'soft': eased
   * in and let go slowly, so notes run into each other. 'wash': a slow rise and a slow fall.
   */
  _osc(dest, type, freq, t, dur, vol, shape = 'hold', detune = 0, vib = null) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    if (detune) osc.detune.value = detune;
    if (vib) vib.connect(osc.detune);
    const gain = g.gain;
    let end = t + dur;
    gain.setValueAtTime(0.0001, t);
    if (shape === 'pluck') {
      gain.linearRampToValueAtTime(vol, t + 0.004);
      gain.exponentialRampToValueAtTime(vol * 0.03, end);
      end += 0.03;
      gain.linearRampToValueAtTime(0.0001, end);
    } else if (shape === 'swell') {
      gain.linearRampToValueAtTime(vol, t + Math.min(0.09, dur * 0.3));
      gain.setValueAtTime(vol, end);
      end += 0.22;
      gain.linearRampToValueAtTime(0.0001, end);
    } else if (shape === 'soft' || shape === 'wash') {
      const rise = t + (shape === 'wash' ? Math.min(0.35, dur * 0.4) : Math.min(0.03, dur * 0.3));
      gain.linearRampToValueAtTime(vol, rise);
      gain.setValueAtTime(vol, Math.max(rise, end - 0.02));
      end = Math.max(rise, end - 0.02) + (shape === 'wash' ? 0.4 : 0.14);
      gain.linearRampToValueAtTime(0.0001, end);
    } else {
      const settle = t + 0.008 + Math.min(0.14, dur * 0.5);
      const release = Math.max(settle, end - 0.05);
      end = Math.max(end, release + 0.02);
      gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.exponentialRampToValueAtTime(vol * 0.62, settle);
      gain.setValueAtTime(vol * 0.62, release);
      gain.linearRampToValueAtTime(0.0001, end);
    }
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(end + 0.03);
  }

  /**
   * One electric-piano note: a sine whose pitch is shaken by a second sine at the same pitch.
   * The shake is strong as the note is struck and fades fast, which gives the soft bark at the
   * front and the round, bell-like body after it. `bright` scales the bark.
   */
  _ep(dest, f, t, dur, vol, bright = 1) {
    const ctx = this.ctx;
    const tone = ctx.createOscillator();
    const shaker = ctx.createOscillator();
    const depth = ctx.createGain();
    const g = ctx.createGain();
    tone.frequency.value = f;
    tone.detune.value = (Math.random() - 0.5) * 6;
    shaker.frequency.value = f;
    depth.gain.setValueAtTime(f * 1.1 * bright, t);
    depth.gain.exponentialRampToValueAtTime(f * 0.16 * bright, t + 0.32);
    const length = Math.max(dur, 0.2);
    const settle = t + Math.min(0.45, length * 0.6);
    const end = t + length;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(vol * 0.42, settle);
    g.gain.exponentialRampToValueAtTime(vol * 0.14, end);
    g.gain.linearRampToValueAtTime(0.0001, end + 0.1);
    shaker.connect(depth);
    depth.connect(tone.frequency);
    tone.connect(g);
    g.connect(dest);
    tone.start(t);
    shaker.start(t);
    tone.stop(end + 0.13);
    shaker.stop(end + 0.13);
  }

  /** The melody, in the song's own voice. */
  _lead(song, tr, f, t, dur, glint) {
    const v = song.leadVol;
    const b = tr.lead;
    const vib = dur > 0.3 ? tr.vib : null;
    switch (song.voice) {
      case 'mallet': // a vibraphone bar: a round strike that rings on, a tick on top
        this._osc(b, 'sine', f, t, Math.max(dur * 1.6, 0.7), v * 1.15, 'pluck');
        this._osc(b, 'sine', f * 4, t, 0.09, v * 0.18, 'pluck');
        this._osc(b, 'triangle', f, t, dur, v * 0.3, 'soft', 4, vib);
        break;
      case 'bell': // a music box
        this._osc(b, 'sine', f, t, Math.max(dur * 1.7, 0.8), v, 'pluck');
        this._osc(b, 'sine', f * 2, t, Math.max(dur, 0.4), v * 0.24, 'pluck', 4);
        this._osc(b, 'sine', f * 3.01, t, 0.22, v * 0.1, 'pluck');
        this._osc(b, 'triangle', f, t, dur, v * 0.25, 'soft', -5, vib);
        break;
      case 'flute': // breathy: a puff of air at the front of each note
        this._osc(b, 'triangle', f, t, dur, v * 0.9, 'soft', 0, vib);
        this._osc(b, 'sine', f * 2, t, dur, v * 0.16, 'soft', 3, vib);
        this._noiseAt(b, t, 0.09, v * 0.25, f * 2, 'bandpass', 2);
        break;
      case 'warm': // an old analogue lead with the filter mostly closed
        this._osc(b, 'sawtooth', f, t, dur, v * 0.55, 'soft', -7, vib);
        this._osc(b, 'sawtooth', f, t, dur, v * 0.55, 'soft', 7, vib);
        this._osc(b, 'sine', f, t, dur, v * 0.45, 'soft');
        break;
      case 'chip': // a nod to the first game: a square wave, rounded off
        this._osc(b, 'square', f, t, dur, v * 0.6, 'hold', 0, vib);
        this._osc(b, 'triangle', f, t, dur, v * 0.65, 'soft', 6, vib);
        break;
      case 'keys': // the electric piano takes the tune
        this._ep(b, f, t, Math.max(dur * 1.3, 0.5), v * 1.3, 1.7);
        this._osc(b, 'sine', f * 2, t, 0.25, v * 0.12, 'pluck');
        break;
      default: // 'soft'
        this._osc(b, 'triangle', f, t, dur, v, 'soft', 0, vib);
        this._osc(b, 'sine', f, t, dur, v * 0.5, 'soft', 6, vib);
        this._osc(b, 'sine', f / 2, t, dur, v * 0.22, 'soft');
    }
    if (glint) this._osc(b, 'sine', f * 2, t, Math.max(Math.min(dur, 0.6), 0.3), v * 0.16, 'pluck');
  }

  _bell(tr, f, t, dur, vol) {
    this._osc(tr.lead, 'sine', f, t, dur, vol, 'pluck');
    this._osc(tr.lead, 'sine', f * 2, t, dur * 0.5, vol * 0.2, 'pluck', 5);
  }

  /** A tone that slides from f0 to f1 as it dies away (drum bodies, ticks). */
  _sweep(dest, type, f0, f1, t, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noiseAt(dest, t, dur, vol, freq, filterType = 'bandpass', q = 0.8) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.02);
  }

  /** A swell of noise that rises in pitch and level up to the moment the beat comes back. */
  _riser(tr, t, dur) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.exponentialRampToValueAtTime(5200, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
    src.connect(filter);
    filter.connect(g);
    g.connect(tr.perc);
    src.start(t);
    src.stop(t + dur + 0.06);
  }

  /** A round, firm kick: the pitch drops at once and the body rings on underneath. */
  _kick(tr, t, vel, song) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.setTargetAtTime(48, t, 0.022);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.25 * vel, t + 0.004);
    g.gain.setTargetAtTime(0.0001, t + 0.05, 0.07);
    osc.connect(g);
    g.connect(tr.kit);
    osc.start(t);
    osc.stop(t + 0.45);
    // (what a phone speaker makes of it: the knock an octave or two up)
    this._sweep(tr.kit, 'triangle', 190, 80, t, 0.09, 0.12 * vel);
    this._sweep(tr.kit, 'triangle', 800, 200, t, 0.012, 0.04 * vel);
    // The chords, synth line and bass dip under each kick and swell back: the band breathes
    if (song.pump) {
      const level = tr.duck.gain;
      level.setTargetAtTime(1 - song.pump * Math.min(1, vel), t, 0.008);
      level.setTargetAtTime(1, t + 0.05, song.stepSec * 0.5);
    }
  }

  /**
   * The backbeat, dead on the beat. 'clap': three quick slaps and a short tail. 'snare': a
   * short tone under a bright burst of noise. 'rim': a stick on the rim. A ghost (used for
   * rolls) is the tail alone.
   */
  _snare(tr, t, vel, style = 'clap', ghost = false) {
    if (style === 'rim') {
      this._rim(tr, t, vel);
    } else if (style === 'snare') {
      this._sweep(tr.perc, 'sine', 230, 175, t, 0.1, 0.32 * vel);
      this._noiseAt(tr.perc, t, 0.13, 0.38 * vel, 2400, 'highpass');
      this._noiseAt(tr.perc, t, 0.06, 0.23 * vel, 1100, 'bandpass', 1);
    } else {
      if (!ghost) {
        for (const d of [0, 0.008]) this._noiseAt(tr.perc, t + d, 0.012, 0.7 * vel, 1500, 'bandpass', 1.6);
      }
      this._noiseAt(tr.perc, t + (ghost ? 0 : 0.016), 0.15, 0.65 * vel, 1500, 'bandpass', 1.1);
      this._noiseAt(tr.perc, t, 0.07, 0.14 * vel, 4500, 'highpass');
    }
  }

  /** A stick on the rim. */
  _rim(tr, t, vel) {
    this._sweep(tr.perc, 'triangle', 1700, 900, t, 0.025, 0.26 * vel);
    this._noiseAt(tr.perc, t, 0.02, 0.14 * vel, 2600, 'bandpass', 1.5);
  }

  /** One note of a sound effect: an oscillator with a fast attack that dies away, optionally sliding in pitch. */
  tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, dest = 'sfx', delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || freq <= 0) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(dest === 'music' ? this.musicGain : this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    } catch {}
  }

  /** A burst of filtered noise for a sound effect. */
  noise(dur, vol = 0.14, delay = 0, freq = 1400, dest = 'sfx', filterType = 'bandpass') {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuf) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest === 'music' ? this.musicGain : this.sfxGain);
      src.start(t0);
      src.stop(t0 + dur + 0.015);
    } catch {}
  }

  /** Plays a sound effect by name (see sfx.js). */
  play(name) {
    this.init();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const effect = SFX[name];
    if (effect) effect(this);
  }
}
