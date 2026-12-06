// The arranger: turns a song as written (songs.js) into what the band plays.
import { NOTE_SEMI, words, midiOf, hzOf, mod12 } from './notes.js';

/** 'Am', 'F#m', 'Bb': the pitch classes of a major or minor triad, root first. */
function triadOf(name) {
  const m = /^([A-G])([#b]?)(m?)$/.exec(name);
  if (!m) return null;
  const root = mod12(NOTE_SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0));
  return [root, mod12(root + (m[3] ? 3 : 4)), mod12(root + 7)];
}

/**
 * Voices one chord for the electric piano. `pcs` are the chord's pitch classes. Where they
 * make a plain triad it is coloured: a seventh and a ninth from the song's own scale, each
 * left out if it would grate against a melody note that sounds over the chord. The notes sit
 * between F3 and E4 with the ninth an octave above. Also returns the chord's root and the
 * steps above it that the bass and the synth line climb.
 */
function voiceChord(pcs, scale, melody) {
  const has = (pc) => pcs.includes(mod12(pc));
  const root = pcs.find((r) => has(r + 7) && (has(r + 4) || has(r + 3))) ?? pcs.find((r) => has(r + 7));
  const slot = (pc) => 53 + mod12(pc - 5);
  const base = root ?? pcs[0];
  const steps = new Set(pcs.map((pc) => mod12(pc - base)));
  let notes = pcs.slice(0, 4).map(slot);
  if (root !== undefined) {
    const rubs = (c) => [...melody].some((m) => {
      const d = mod12(m - c);
      return d === 1 || d === 11;
    });
    // An arpeggio of bare fifths leaves the third open: the scale fills it in where it can
    let third = has(root + 4) ? root + 4 : has(root + 3) ? root + 3 : null;
    if (third === null && scale.has(mod12(root + 4)) !== scale.has(mod12(root + 3))) {
      const c = root + (scale.has(mod12(root + 4)) ? 4 : 3);
      if (!rubs(c)) third = c;
    }
    if (third !== null) steps.add(third - root);
    const minor = third !== root + 4;
    const fits = (c) => has(c) || (scale.has(mod12(c)) && !rubs(c));
    const seventh = (minor ? [root + 10] : [root + 11, root + 10]).find((c) => scale.has(mod12(c)));
    const withSeventh = seventh !== undefined && fits(seventh);
    const withNinth = fits(root + 2);
    notes = third === null ? [slot(root + 7)] : [slot(third), slot(root + 7)];
    if (withSeventh) notes.push(slot(seventh));
    if (withNinth) notes.push(slot(root + 2) + 12);
    // The bass has the root. The keys double it only where the chord would otherwise be thin,
    // and never right above a major seventh.
    if (notes.length < 4 && !(withSeventh && seventh === root + 11)) notes.push(slot(root));
  }
  notes.sort((a, b) => a - b);
  // (a semitone rub low in the chord is muddy: lift its lower note an octave)
  for (let pass = 0; pass < 2; pass++) {
    const k = notes.findIndex((n, j) => j + 1 < notes.length && notes[j + 1] - n === 1);
    if (k < 0) break;
    notes.push(notes.splice(k, 1)[0] + 12);
    notes.sort((a, b) => a - b);
  }
  return { notes: notes.map(hzOf), root: base, steps: [...steps].sort((a, b) => a - b) };
}

/**
 * Works out what the band needs from a song as written: how long each melody note is held,
 * the voiced chord under every half bar, the patterns as lists with their note lengths, and
 * a short bell phrase to answer the melody wherever it rests for most of a bar.
 */
export function prepareSong(song) {
  if (song.len) return song;
  const len = song.lead.length;
  song.len = len;
  song.stepSec = 60 / song.bpm / 2;
  song.leadHold = song.lead.map((f, i) => {
    if (!(f > 0)) return 0;
    let n = 1;
    while (n < 8 && i + n < len && song.lead[i + n] === 0) n++;
    return n;
  });

  // The chord under each half bar: as named, or read off the written arpeggio
  const wins = [];
  if (song.chords) {
    const names = words(song.chords);
    let last = [];
    for (let w = 0; w * 4 < len; w++) {
      const name = names[w % names.length];
      if (name !== '.') last = triadOf(name) || last;
      wins.push(last);
    }
  } else {
    for (let w = 0; w * 4 < len; w++) {
      const pcs = [];
      for (let i = w * 4; i < w * 4 + 4; i++) {
        const f = song.arp[i % song.arp.length];
        if (f > 0 && !pcs.includes(midiOf(f) % 12)) pcs.push(midiOf(f) % 12);
      }
      wins.push(pcs);
    }
  }
  const scale = new Set(wins.flat());
  for (const f of song.lead) if (f > 0) scale.add(midiOf(f) % 12);

  song.harmony = [];
  let cur = null;
  for (let w = 0; w < wins.length; w++) {
    const pcs = wins[w];
    const stays = (p) => p.length < 2 || p.every((pc) => pcs.includes(pc));
    let change = false;
    if (pcs.length >= 2 && !(cur && pcs.every((pc) => cur.pcs.includes(pc)))) {
      let end = w + 1;
      while (end < wins.length && stays(wins[end])) end++;
      const melody = new Set();
      for (let i = w * 4; i < end * 4 && i < len; i++) {
        if (song.lead[i] > 0) melody.add(midiOf(song.lead[i]) % 12);
      }
      cur = { pcs, ...voiceChord(pcs, scale, melody) };
      change = true;
    }
    song.harmony.push(cur ? { notes: cur.notes, root: cur.root, steps: cur.steps, change } : null);
  }

  // Patterns, and how long each of their notes lasts before the next one
  const gates = (list, max) => list.map((tok, q) => {
    if (tok === '-') return 0;
    let n = 1;
    while (n < max && list[(q + n) % list.length] === '-') n++;
    return n;
  });
  song.bassSteps = words(song.bassPat || '-');
  song.bassGate = gates(song.bassSteps, 16);
  song.seqSteps = words(song.seqPat || '-').map((tok) => (tok === '-' ? -1 : parseInt(tok, 10)));
  song.keysSteps = words(song.keysPat || 'X - - - - - - -');
  song.keysGate = gates(song.keysSteps, 8);
  song.kit = words(song.drums || 'k - k - k - k -').map((tok) => (tok === '-' ? null : {
    k: tok.includes('k'), s: tok.includes('s'), h: tok.includes('h'), t: tok.includes('t'),
  }));

  song.answers = {};
  for (let i = 0; i < len; i++) {
    if (!(song.lead[i] > 0)) continue;
    let rests = 0;
    while (i + 1 + rests < len && song.lead[i + 1 + rests] === 0) rests++;
    if (rests < 6) continue;
    const ch = song.harmony[(i + 3) >> 2] || song.harmony[i >> 2];
    if (!ch) continue;
    const n = ch.notes;
    [n[0], n[1 % n.length], n[2 % n.length]].forEach((f, k) => { song.answers[i + 3 + k] = f * 4; });
  }
  return song;
}
