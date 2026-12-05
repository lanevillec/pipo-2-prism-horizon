// Pipo 2: Prism Horizon: the synthesizer. Everything is made in the browser with Web Audio.
//
// Each song is written as four parts on a grid of eighth notes: melody, arpeggio, bass, drums.
// The engine arranges them into a fuller band: it reads the chords off the arpeggio and adds
// pads or off-beat stabs, answers the melody's rests with bells, swings the off-beats, ducks the
// chords under the kick, and sends it all through a tempo-timed echo and a small room. A song's
// settings:
//   swing    how late the off-beat steps fall, as a fraction of a step
//   voice    the melody's instrument: soft, mallet, bell, reed, chip or saw
//   pad      level of the sustained chords (padWave, padCut shape them)
//   stab     steps of the bar (0-7) that get a short chord, at stabVol
//   shaker   level of the shaker;  clap  doubles each snare with a hand clap
//   bells    answer the melody's rests every time round, not just on alternate passes
//   echo, room   how much goes to the echo and to the reverb;  pump  how far chords duck

const NOTE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteHz(tok) {
  if (!tok || tok === '-' || tok === '.') return 0;
  const m = /^([A-G])([#b]?)(\d)$/.exec(tok);
  if (!m) return 0;
  let semi = NOTE_SEMI[m[1]];
  if (m[2] === '#') semi += 1;
  else if (m[2] === 'b') semi -= 1;
  const midi = (parseInt(m[3], 10) + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Overall level of the music against the sound effects. */
const MUSIC_LEVEL = 0.34;

const parseSeq = (str) => str.trim().split(/\s+/).map(noteHz);
const parseDrums = (str) => str.trim().split(/\s+/);

export const SOUNDTRACKS = {
  // TITLE: Prism Horizon Dawn — Dreamy floating-island remix of Pipo's Meadow motif!
  title: {
    bpm: 112, swing: 0, voice: 'soft', leadVol: 0.14, arpWave: 'sine', arpVol: 0.08, bassVol: 0.16,
    pad: 0.05, bells: true, echo: 0.34, room: 0.5, pump: 0.25,
    lead: parseSeq(`
      E5 - G5 - C6 - B5 G5   A5 - G5 E5 D5 - E5 -
      F5 - A5 - G5 - E5 C5   D5 - - - - - - -
      E5 - G5 - C6 - D6 C6   B5 - G5 A5 G5 - E5 -
      F5 - A5 G5 E5 - D5 -   C5 - - - - - - -
    `),
    arp: parseSeq(`
      C5 E5 G5 C6 G5 E5 C5 E5  A4 C5 E5 A5 E5 C5 A4 C5
      F4 A4 C5 F5 C5 E5 G5 C6  G4 B4 D5 G5 D5 B4 G4 B4
      C5 E5 G5 C6 G5 E5 C5 E5  G4 B4 D5 G5 C5 E5 G5 C6
      F4 A4 C5 F5 G4 B4 D5 G5  C5 E5 G5 C6 - - - -
    `),
    bass: parseSeq(`
      C3 - - - G2 - - -  A2 - - - E2 - - -
      F2 - - - C3 - - -  G2 - - - D3 - - -
      C3 - - - G2 - - -  G2 - - - C3 - - -
      F2 - - - G2 - - -  C3 - - - - - - -
    `),
    drums: parseDrums(`
      k - - t - - h - k - - t - - - -
      k - - t - - h - k - - t - - h -
      k - - t - - h - k - - t - - - -
      k - - t - - h - k - - - - - - -
    `),
  },

  // AREA 1: Sunpetal Isles — Enhanced HD remix of Pipo 1's sunny Dewdrop Meadows!
  sunpetal: {
    bpm: 136, swing: 0.14, voice: 'mallet', leadVol: 0.15, arpWave: 'triangle', arpVol: 0.07, bassVol: 0.18,
    pad: 0.028, stab: [3, 6], stabVol: 0.03, stabWave: 'square', shaker: 1, clap: true, echo: 0.22, room: 0.28, pump: 0.4,
    lead: parseSeq(`
      E5 - G5 - C6 - B5 G5   A5 - G5 E5 D5 - E5 -
      F5 - A5 - G5 - E5 C5   D5 - E5 D5 C5 - - -
      E5 - G5 - C6 - D6 C6   B5 - G5 A5 G5 - E5 -
      F5 - A5 G5 E5 - D5 C5  D5 - G5 B5 C6 - - -
      A5 - C6 - B5 - G5 -    A5 - G5 F5 E5 - C5 -
      D5 - F5 - E5 - C5 -    D5 - E5 F5 G5 - - -
      A5 - C6 - D6 - B5 G5   C6 - B5 A5 G5 - E5 -
      F5 - E5 D5 E5 - G5 -   C6 - - - - - - -
    `),
    arp: parseSeq(`
      C5 E5 G5 E5 C5 E5 G5 E5  A4 C5 E5 C5 A4 C5 E5 C5
      F4 A4 C5 A4 C5 E5 G5 E5  G4 B4 D5 B4 C5 E5 G5 E5
      C5 E5 G5 E5 C5 E5 G5 E5  G4 B4 D5 B4 C5 E5 G5 E5
      F4 A4 C5 A4 C5 E5 G5 E5  G4 B4 D5 B4 C5 E5 G5 -
      F4 A4 C5 A4 G4 B4 D5 B4  F4 A4 C5 A4 C5 E5 G5 E5
      D4 F4 A4 F4 C5 E5 G5 E5  G4 B4 D5 F5 G5 D5 B4 G4
      F4 A4 C5 A4 G4 B4 D5 B4  A4 C5 E5 C5 E4 G4 C5 G4
      F4 A4 C5 A4 G4 B4 D5 B4  C5 E5 G5 C6 - - - -
    `),
    bass: parseSeq(`
      C3 - G2 - C3 - G2 -  A2 - E2 - A2 - E2 -
      F2 - C3 - C3 - G2 -  G2 - D3 - C3 - G2 -
      C3 - G2 - C3 - G2 -  G2 - D3 - C3 - G2 -
      F2 - C3 - C3 - G2 -  G2 - B2 - C3 - - -
      F2 - C3 - G2 - D3 -  F2 - C3 - C3 - G2 -
      D2 - A2 - C3 - G2 -  G2 - D3 - G2 - B2 -
      F2 - C3 - G2 - D3 -  A2 - E2 - C3 - G2 -
      F2 - C3 - G2 - D3 -  C3 - G2 - C3 - - -
    `),
    drums: parseDrums(`
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - h - s - h s
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - s - k - - -
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - h - s - h s
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - s s k - - -
    `),
  },

  // AREA 2: Sunken Temple Ruins — Enhanced A-Dorian Whispering Ruins groove!
  sunken: {
    bpm: 122, swing: 0.1, voice: 'reed', leadVol: 0.1, leadCut: 2600, arpWave: 'triangle', arpVol: 0.08, bassVol: 0.18,
    pad: 0.04, shaker: 0.6, echo: 0.3, room: 0.4, pump: 0.3,
    lead: parseSeq(`
      A4 - C5 - E5 - D5 C5   B4 - A4 G4 A4 - E4 -
      A4 - C5 - F#5 - E5 D5  E5 - - - - - - -
      G5 - F#5 E5 D5 - B4 -  C5 - D5 E5 A4 - - -
      B4 - C5 B4 A4 - G4 E4  A4 - - - - - - -
      E5 - G5 - F#5 - D5 -   E5 - D5 C5 B4 - G4 -
      A4 - B4 C5 D5 - F#5 -  E5 - - - B4 - - -
      E5 - G5 - A5 - G5 F#5  E5 - D5 C5 D5 - B4 -
      C5 - B4 A4 G4 - B4 -   A4 - - - - - - -
    `),
    arp: parseSeq(`
      A3 E4 A4 E4 A3 E4 A4 E4  G3 D4 G4 D4 A3 E4 A4 E4
      F#3 D4 A4 D4 F#3 D4 A4 D4 E3 B3 E4 G4 B4 G4 E4 B3
      G3 D4 G4 D4 B3 F#4 B4 F#4 A3 E4 A4 E4 A3 E4 A4 E4
      G3 D4 G4 D4 E3 B3 E4 B3  A3 E4 A4 E4 A3 - - -
      C4 E4 G4 E4 D4 F#4 A4 F#4 C4 E4 G4 E4 G3 B3 D4 B3
      A3 C4 E4 C4 D4 F#4 A4 F#4 E3 B3 E4 G4 B4 G4 E4 B3
      C4 E4 G4 E4 D4 F#4 A4 F#4 A3 C4 E4 C4 G3 B3 D4 B3
      F3 A3 C4 A3 G3 B3 D4 B3  A3 E4 A4 - - - - -
    `),
    bass: parseSeq(`
      A2 - - A2 E2 - G2 -  G2 - - G2 A2 - E2 -
      D2 - - D2 A2 - F#2 - E2 - B2 - E3 - B2 -
      G2 - - G2 B2 - F#2 - A2 - - A2 E2 - A2 -
      G2 - D2 - E2 - G2 -  A2 - E2 - A2 - - -
      C3 - - C3 D3 - - D3  C3 - - C3 G2 - - G2
      A2 - - A2 D2 - - D2  E2 - B2 - E2 - G2 -
      C3 - - C3 D3 - - D3  A2 - - A2 G2 - - G2
      F2 - - F2 G2 - - G2  A2 - E2 - A2 - - -
    `),
    drums: parseDrums(`
      k - h h s - h - k h - h s - h -
      k - h h s - h - k - h - s h s -
      k - h h s - h - k h - h s - h -
      k - h - s - h - k - s - k - - -
      k - h h s - h - k h - h s - h -
      k - h h s - h - k - h - s - s h
      k - h h s - h - k h - h s - h -
      k - h - s - h - k - s - k - - -
    `),
  },

  // AREA 3: Frostprism Glacier — Shimmering Crystal Caverns remix with bell echo!
  glacier: {
    bpm: 112, swing: 0, voice: 'bell', leadVol: 0.16, arpWave: 'triangle', arpVol: 0.075, bassVol: 0.18,
    pad: 0.024, padWave: 'sine', padCut: 2600, bells: true, echo: 0.42, room: 0.6, pump: 0.15,
    lead: parseSeq(`
      E5 - B5 - G5 - F#5 -   E5 - - - B4 - - -
      C5 - G5 - F#5 - D5 -   E5 - - - - - - -
      G5 - B5 - A5 - F#5 -   G5 - F#5 E5 D5 - B4 -
      C5 - D5 - B4 - F#4 -   E4 - - - - - - -
      B5 - A5 G5 F#5 - D5 -  E5 - F#5 G5 B4 - - -
      C5 - E5 G5 A5 - F#5 -  B5 - - - - - - -
      E6 - D6 B5 C6 - A5 -   B5 - A5 G5 F#5 - D5 -
      E5 - G5 F#5 D5 - B4 -  E5 - - - - - - -
    `),
    arp: parseSeq(`
      E5 - G5 B5 - G5 E5 -   E5 - G5 B5 - G5 E5 -
      C5 - E5 G5 D5 - F#5 A5 E5 - G5 B5 - - - -
      G5 - B5 D6 F#5 - A5 D6 E5 - G5 B5 D5 - F#5 B5
      C5 - E5 G5 B4 - D#5 F#5 E5 - G5 B5 - - - -
      G5 - B5 D6 D5 - F#5 A5 E5 - G5 B5 - G5 E5 -
      C5 - E5 G5 D5 - F#5 A5 B4 - D#5 F#5 B5 - - -
      E5 - G5 B5 C5 - E5 A5  G5 - B5 D6 D5 - F#5 A5
      C5 - E5 G5 B4 - D#5 F#5 E5 - B5 - E6 - - -
    `),
    bass: parseSeq(`
      E2 - - - B2 - - -  E2 - - - B2 - - -
      C2 - - - D2 - - -  E2 - - - B2 - - -
      G2 - - - D2 - - -  E2 - - - B2 - - -
      C2 - - - B1 - - -  E2 - - - - - - -
      G2 - - - D2 - - -  E2 - - - B2 - - -
      C2 - - - D2 - - -  B1 - - - F#2 - - -
      E2 - - - C2 - - -  G2 - - - D2 - - -
      C2 - - - B1 - - -  E2 - - - - - - -
    `),
    drums: parseDrums(`
      k - - t - - h - k - - t - - - -
      k - - t - - h - k - - t - - h -
      k - - t - - h - k - - t - - - -
      k - - t - - h - k - - - - - - -
      k - - t - - h - k - - t - - h -
      k - - t - - h - k - - t h - - -
      k - - t - - h - k - - t - - h -
      k - - t - - h - k - - - - - - -
    `),
  },

  // AREA 4: Nimbus Archipelago — Soaring Cloudspire Gardens G-Major anthem!
  nimbus: {
    bpm: 144, swing: 0.08, voice: 'soft', leadVol: 0.16, leadCut: 5200, arpWave: 'square', arpVol: 0.045, bassVol: 0.17,
    pad: 0.028, stab: [2, 6], stabVol: 0.028, stabWave: 'square', shaker: 0.8, clap: true, echo: 0.24, room: 0.3, pump: 0.35,
    lead: parseSeq(`
      G5 - B5 - D6 - B5 A5   G5 - E5 - D5 - B4 -
      C5 - E5 - G5 - F#5 E5  D5 - - - - - - -
      G5 - B5 - D6 - E6 D6   C6 - B5 A5 B5 - G5 -
      A5 - B5 C6 B5 - A5 F#5 G5 - - - - - - -
      E6 - D6 - C6 - B5 A5   B5 - G5 - D5 - G5 -
      A5 - C6 - B5 - G5 E5   F#5 - A5 - D6 - - -
      E6 - D6 C6 B5 - D6 -   C6 - B5 A5 G5 - E5 -
      D5 - G5 B5 A5 - F#5 -  G5 - - - - - - -
    `),
    arp: parseSeq(`
      G4 B4 D5 G5 D5 B4 G4 B4  E4 G4 B4 E5 B4 G4 E4 G4
      C4 E4 G4 C5 G4 E4 C4 E4  D4 F#4 A4 D5 A4 F#4 D4 F#4
      G4 B4 D5 G5 D5 B4 G4 B4  C4 E4 G4 C5 G4 E4 C4 E4
      A4 C5 E5 C5 D4 F#4 A4 D5 G4 B4 D5 G5 - - - -
      C4 E4 G4 C5 G4 E4 C4 E4  G4 B4 D5 G5 D5 B4 G4 B4
      A4 C5 E5 A5 E4 G4 B4 E5  D4 F#4 A4 D5 A4 F#4 D4 F#4
      C4 E4 G4 C5 G4 B4 D5 G5  A4 C5 E5 A5 E4 G4 B4 E5
      D4 F#4 A4 D5 D4 F#4 A4 D5 G4 B4 D5 G5 - - - -
    `),
    bass: parseSeq(`
      G2 - D3 - G2 - D3 -  E2 - B2 - E2 - B2 -
      C2 - G2 - C2 - G2 -  D2 - A2 - D2 - F#2 -
      G2 - D3 - G2 - B2 -  C2 - G2 - E2 - B2 -
      A2 - E2 - D2 - A2 -  G2 - D3 - G2 - - -
      C2 - G2 - C2 - G2 -  G2 - D3 - G2 - B2 -
      A2 - E2 - E2 - B2 -  D2 - A2 - D2 - F#2 -
      C2 - G2 - G2 - D3 -  A2 - E2 - E2 - B2 -
      D2 - A2 - D2 - F#2 - G2 - D3 - G2 - - -
    `),
    drums: parseDrums(`
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - h - s - h s
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - s - k - - -
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - h - s s h s
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - s - k - - -
    `),
  },

  // AREA 5: Moonbloom Canopy — Dreamy Starbloom Lydian shimmer synth!
  moonbloom: {
    bpm: 126, swing: 0.16, voice: 'soft', leadVol: 0.15, arpWave: 'triangle', arpVol: 0.08, bassVol: 0.18,
    pad: 0.045, bells: true, shaker: 0.7, echo: 0.36, room: 0.5, pump: 0.3,
    lead: parseSeq(`
      F#5 - A5 - C#6 - B5 A5  G#5 - F#5 E5 F#5 - D5 -
      E5 - G#5 - B5 - A5 G#5  A5 - - - - - - -
      D6 - C#6 B5 A5 - F#5 -  G#5 - A5 B5 C#6 - A5 -
      B5 - A5 G#5 F#5 - E5 -  D5 - - - - - - -
      A5 - B5 C#6 D6 - C#6 A5 B5 - A5 G#5 A5 - F#5 -
      G#5 - B5 - C#6 - B5 G#5 A5 - - - E5 - - -
      F#5 - A5 C#6 D6 - E6 -  C#6 - B5 A5 G#5 - E5 -
      F#5 - G#5 A5 B5 - C#6 - D6 - - - - - - -
    `),
    arp: parseSeq(`
      D5 F#5 A5 C#6 A5 F#5 D5 F#5 E5 G#5 B5 E6 B5 G#5 E5 G#5
      E5 G#5 B5 D6 B5 G#5 E5 G#5  A4 C#5 E5 A5 E5 C#5 A4 C#5
      B4 D5 F#5 B5 F#5 D5 B4 D5   E5 G#5 B5 E6 A4 C#5 E5 A5
      G#4 B4 E5 G#5 A4 C#5 E5 A5  D5 F#5 A5 D6 - - - -
      D5 F#5 A5 D6 F#5 A5 D6 A5   E5 G#5 B5 E6 F#5 A5 C#6 A5
      E5 G#5 B5 E6 E5 G#5 B5 E6   A4 C#5 E5 A5 C#5 E5 A5 E5
      D5 F#5 A5 D6 B4 D5 F#5 B5   A4 C#5 E5 A5 E5 G#5 B5 E6
      D5 F#5 A5 D6 E5 G#5 B5 E6   D5 F#5 A5 D6 - - - -
    `),
    bass: parseSeq(`
      D2 - A2 - D3 - A2 -  E2 - B2 - E3 - B2 -
      E2 - B2 - G#2 - B2 - A2 - E2 - A2 - C#3 -
      B2 - F#2 - B2 - D3 - E2 - B2 - A2 - E2 -
      G#2 - B2 - A2 - E2 - D2 - A2 - D2 - - -
      D2 - A2 - F#2 - A2 - E2 - B2 - F#2 - C#3 -
      E2 - B2 - G#2 - B2 - A2 - E2 - A2 - E2 -
      D2 - A2 - B2 - F#2 - A2 - E2 - E2 - B2 -
      D2 - A2 - E2 - B2 -  D2 - A2 - D2 - - -
    `),
    drums: parseDrums(`
      k - h - t - h h k - h - s - h -
      k - h - t - h h k - h - s - t -
      k - h - t - h h k - h - s - h -
      k - h - t - h - k - t s k - - -
      k - h - t - h h k - h - s - h -
      k - h - t - h h k - h - s - h t
      k - h - t - h h k - h - s - h -
      k - h - t - h - k - s - k - - -
    `),
  },

  // AREA 6: Prism Citadel — Driving E-minor fortress march!
  citadel: {
    bpm: 150, swing: 0, voice: 'saw', leadVol: 0.085, leadCut: 3400, arpWave: 'square', arpVol: 0.06, bassVol: 0.17,
    pad: 0.03, padWave: 'sawtooth', padCut: 1200, echo: 0.18, room: 0.25, pump: 0.45,
    lead: parseSeq(`
      E5 - E5 F#5 G5 - F#5 E5  D#5 - B4 - E5 - - -
      G5 - G5 A5 B5 - A5 G5    F#5 - - - B4 - - -
      C6 - B5 A5 B5 - A5 G5    A5 - G5 F#5 G5 - E5 -
      F#5 - G5 F#5 D#5 - B4 -  E5 - - - - - - -
      B5 - G5 E5 C6 - A5 F#5   B5 - G5 E5 D#5 - F#5 -
      E5 - G5 B5 C6 - B5 A5    B5 - - - - - - -
      E6 - D6 C6 B5 - A5 G5    A5 - G5 F#5 G5 - F#5 E5
      D#5 - F#5 A5 B5 - D#5 -  E5 - - - - - - -
    `),
    arp: parseSeq(`
      E4 B4 E5 B4 E4 B4 E5 B4  B3 F#4 B4 F#4 E4 B4 E5 B4
      G4 D5 G5 D5 G4 D5 G5 D5  B3 F#4 B4 D#5 F#5 D#5 B4 F#4
      C4 G4 C5 G4 E4 B4 E5 B4  A3 E4 A4 E4 E4 B4 E5 B4
      B3 F#4 B4 F#4 B3 F#4 B4 D#5 E4 B4 E5 B4 - - - -
      E4 G4 B4 G4 C4 E4 A4 E4  E4 G4 B4 G4 B3 D#4 F#4 D#4
      E4 G4 B4 G4 C4 E4 A4 E4  B3 D#4 F#4 B4 D#5 B4 F#4 D#4
      C4 E4 G4 C5 G4 B4 D5 G5  A3 C4 E4 A4 E4 G4 B4 E5
      B3 D#4 F#4 B4 B3 D#4 F#4 B4 E4 G4 B4 E5 - - - -
    `),
    bass: parseSeq(`
      E2 E2 E2 G2 E2 E2 E2 G2  B1 B1 B1 D#2 E2 E2 G2 B2
      G2 G2 G2 B2 G2 G2 G2 B2  B1 B1 B1 F#2 B2 B1 D#2 F#2
      C2 C2 C2 G2 E2 E2 E2 B2  A1 A1 A1 E2 E2 E2 E2 B2
      B1 B1 B1 F#2 B1 B1 D#2 F#2 E2 E2 B1 - E2 - - -
      E2 E2 B2 E2 C2 C2 G2 C2  E2 E2 B2 E2 B1 B1 F#2 B1
      E2 E2 B2 E2 C2 C2 G2 C2  B1 B1 F#2 B1 B1 D#2 F#2 B1
      C2 C2 G2 C2 G2 G2 D3 G2  A1 A1 E2 A1 E2 E2 B2 E2
      B1 B1 F#2 B1 B1 D#2 F#2 B1 E2 E2 B1 - E2 - - -
    `),
    drums: parseDrums(`
      k h k h s h k h k h k h s h k s
      k h k h s h k h k h k h s s s s
      k h k h s h k h k h k h s h k s
      k h s h k h s h k - s s k - - -
      k h k h s h k h k h k h s h k s
      k h k h s h k h k h s h s s s s
      k h k h s h k h k h k h s h k s
      k h s h k h s s k - s s k - - -
    `),
  },

  // BOSS: Rival Clash & Prism Horizon Showdown — Blazing 172 BPM D-minor anthem!
  boss: {
    bpm: 168, swing: 0, voice: 'chip', leadVol: 0.1, leadCut: 3800, arpWave: 'sawtooth', arpVol: 0.06, bassVol: 0.18,
    pad: 0.028, padWave: 'sawtooth', padCut: 1200, echo: 0.14, room: 0.2, pump: 0.5,
    lead: parseSeq(`
      D5 D5 F5 E5 D5 - A5 -    G5 F5 E5 F5 D5 - A4 -
      Bb4 Bb4 D5 C5 Bb4 - F5 - E5 D5 C#5 E5 A5 - - -
      D5 D5 F5 G5 A5 - G5 F5   G5 A5 Bb5 A5 G5 - E5 -
      F5 E5 D5 C#5 D5 E5 F5 G5 A5 - - - - - - -
      D6 - C6 Bb5 A5 - G5 F5   G5 - F5 E5 F5 - D5 -
      Bb5 - A5 G5 F5 - E5 D5   E5 - F5 G5 A5 - - -
      D6 - C6 Bb5 A5 - Bb5 C6  D6 - A5 F5 G5 - E5 -
      F5 - G5 A5 C#5 - E5 A5   D6 - - - - - - -
    `),
    arp: parseSeq(`
      D4 F4 A4 D5 D4 F4 A4 D5  C4 E4 G4 C5 D4 F4 A4 D5
      Bb3 D4 F4 Bb4 Bb3 D4 F4 Bb4 A3 C#4 E4 A4 A3 C#4 E4 A4
      D4 F4 A4 D5 D4 F4 A4 D5  G3 Bb3 D4 G4 C4 E4 G4 C5
      D4 F4 A4 D5 A3 C#4 E4 A4 A3 C#4 E4 A4 C#5 A4 E4 C#4
      D4 F4 A4 D5 A3 D4 F4 A4  G3 Bb3 D4 G4 D4 F4 A4 D5
      Bb3 D4 F4 Bb4 F3 A3 D4 F4 A3 C#4 E4 A4 C#5 A4 E4 C#4
      D4 F4 A4 D5 F4 A4 D5 F5  Bb3 D4 F4 Bb4 C4 E4 G4 C5
      D4 F4 A4 D5 A3 C#4 E4 A4 D4 F4 A4 D5 - - - -
    `),
    bass: parseSeq(`
      D2 D2 A2 D2 D2 D2 A2 D2  C2 C2 G2 C2 D2 D2 A2 D2
      Bb1 Bb1 F2 Bb1 Bb1 Bb1 F2 Bb1 A1 A1 E2 A1 A1 C#2 E2 A2
      D2 D2 A2 D2 F2 F2 C3 F2  G2 G2 D3 G2 C2 C2 G2 C2
      D2 D2 A2 D2 A1 A1 E2 A1  A1 A1 C#2 E2 A2 E2 C#2 A1
      D2 D3 D2 D3 D2 D3 D2 D3  G2 G3 G2 G3 D2 D3 D2 D3
      Bb1 Bb2 Bb1 Bb2 F2 F3 F2 F3 A1 A2 A1 A2 A1 C#2 E2 A2
      D2 D3 D2 D3 F2 F3 F2 F3  Bb1 Bb2 Bb1 Bb2 C2 C3 C2 C3
      D2 D3 A2 D3 A1 A2 E2 A2  D2 D2 A2 - D2 - - -
    `),
    drums: parseDrums(`
      k h k s k h s h k h k s k h s s
      k h k s k h s h k s k s s s s s
      k h k s k h s h k h k s k h s s
      k h s h k h s h k s s s k s s s
      k h k s k h s h k h k s k h s s
      k h k s k h s h k s k s s s s s
      k h k s k h s h k h k s k h s s
      k s k s k s s s k - s s k - - -
    `),
  },

  // VICTORY: Prism Horizon Restored — Triumphant golden fanfare!
  victory: {
    bpm: 134, swing: 0.1, voice: 'soft', leadVol: 0.16, leadCut: 5200, arpWave: 'square', arpVol: 0.055, bassVol: 0.18,
    pad: 0.03, stab: [2, 6], stabVol: 0.03, stabWave: 'square', shaker: 0.8, clap: true, bells: true, echo: 0.25, room: 0.35, pump: 0.3,
    lead: parseSeq(`
      C5 - E5 G5 C6 - - -    B5 - A5 G5 A5 - G5 -
      F5 - A5 C6 B5 - G5 -   C6 - - - - - - -
      G5 - C6 D6 E6 - D6 C6  D6 - B5 G5 C6 - - -
      A5 - C6 B5 G5 - B5 D6  C6 - - - - - - -
    `),
    arp: parseSeq(`
      C4 E4 G4 C5 E5 G5 C6 G5  G4 B4 D5 G5 F4 A4 C5 F5
      F4 A4 C5 F5 G4 B4 D5 G5  C4 E4 G4 C5 E5 G5 C6 -
      C4 E4 G4 C5 E5 G5 C6 G5  G4 B4 D5 G5 C4 E4 G4 C5
      F4 A4 C5 F5 G4 B4 D5 G5  C4 E4 G4 C5 C6 - - -
    `),
    bass: parseSeq(`
      C3 - G2 - C3 - E2 -  G2 - D3 - F2 - C3 -
      F2 - C3 - G2 - D3 -  C3 - G2 - C3 - - -
      C3 - G2 - E2 - C3 -  G2 - D3 - C3 - G2 -
      F2 - C3 - G2 - B2 -  C3 - G2 - C3 - - -
    `),
    drums: parseDrums(`
      k - h - s - h - k - h - s - h -
      k - h - s - h - k - s s k - - -
      k - h - s - h - k - h - s - h -
      k - h - s - h s k - s s k - - -
    `),
  },
};

// How far ahead of the audio clock notes are kept scheduled, and how often the queue is topped
// up. Notes are placed on the audio clock itself, so the beat stays steady however busy the
// frame loop is.
const LOOKAHEAD = 0.3;
const PUMP_MS = 40;

const midiOf = (f) => Math.round(69 + 12 * Math.log2(f / 440));
const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);

/**
 * Works out what the arrangement needs from a song's written parts: how long each lead and
 * bass note is held, the chord under every half bar (read off the arpeggio), and a short bell
 * phrase to answer the melody wherever it rests for most of a bar.
 */
function prepareSong(song) {
  if (song.len) return song;
  const len = song.lead.length;
  const holds = (seq) => seq.map((f, i) => {
    if (!(f > 0)) return 0;
    let n = 1;
    while (n < 8 && i + n < seq.length && seq[i + n] === 0) n++;
    return n;
  });
  song.len = len;
  song.stepSec = 60 / song.bpm / 2;
  song.leadHold = holds(song.lead);
  song.bassHold = holds(song.bass);

  song.chords = [];
  let cur = null;
  for (let w = 0; w * 4 < len; w++) {
    const pcs = [];
    for (let i = w * 4; i < w * 4 + 4; i++) {
      const f = song.arp[i % song.arp.length];
      if (f > 0 && !pcs.includes(midiOf(f) % 12)) pcs.push(midiOf(f) % 12);
    }
    let change = false;
    if (pcs.length >= 2 && !(cur && pcs.every((pc) => cur.pcs.includes(pc)))) {
      // Voiced close together between A3 and G#4
      const notes = pcs.slice(0, 4).map((pc) => hzOf(57 + ((pc + 3) % 12))).sort((a, b) => a - b);
      // (a semitone rub low in the chord is muddy: lift its lower note to the top)
      for (let k = 0; k + 1 < notes.length; k++) {
        if (notes[k + 1] / notes[k] < 1.09) {
          notes.push(notes.splice(k, 1)[0] * 2);
          break;
        }
      }
      cur = { pcs, notes };
      change = true;
    }
    song.chords.push(cur ? { notes: cur.notes, change } : null);
  }

  song.answers = {};
  for (let i = 0; i < len; i++) {
    if (!(song.lead[i] > 0)) continue;
    let rests = 0;
    while (i + 1 + rests < len && song.lead[i + 1 + rests] === 0) rests++;
    if (rests < 6) continue;
    const ch = song.chords[(i + 3) >> 2] || song.chords[i >> 2];
    if (!ch) continue;
    const n = ch.notes;
    [n[0], n[1 % n.length], n[2 % n.length]].forEach((f, k) => { song.answers[i + 3 + k] = f * 4; });
  }
  return song;
}

/** A short burst of decaying noise for the reverb: bright at first, duller as it dies away. */
function makeImpulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      low += (Math.random() * 2 - 1 - low) * (0.55 - 0.4 * p);
      data[i] = low * Math.pow(1 - p, 2.6) * (i < 400 ? i / 400 : 1);
    }
  }
  return buf;
}

export { prepareSong };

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

  /** Builds the mixer on this.ctx: music and effects into a master level, then a soft limiter. */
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

    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // One room shared by every track
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = makeImpulse(ctx, 1.5);
    this.reverb.connect(this.musicGain);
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
        const swing = this.step % 2 === 1 ? song.swing * song.stepSec : 0;
        this._scheduleStep(song, this.step, this.nextTime + swing);
        this.step++;
        this.nextTime += song.stepSec;
      }
    } catch {}
  }

  /**
   * A track's own corner of the mixer: a bus per instrument, an echo timed to the tempo, a send
   * to the room, and a slow wobble for held lead notes. The outgoing track fades out under it.
   */
  _openTrack(song) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (this.track) this._closeTrack(this.track, now);

    const out = ctx.createGain();
    out.connect(this.musicGain);
    const wet = ctx.createGain();
    wet.gain.value = song.room;
    wet.connect(this.reverb);

    const delay = ctx.createDelay(1);
    delay.delayTime.value = Math.min(0.95, song.stepSec * 1.5);
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2600;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(out);
    const echo = ctx.createGain();
    echo.gain.value = song.echo;
    echo.connect(delay);

    const bus = (cut, toEcho, toRoom) => {
      const g = ctx.createGain();
      let tail = g;
      if (cut) {
        tail = ctx.createBiquadFilter();
        tail.type = 'lowpass';
        tail.frequency.value = cut;
        tail.Q.value = 0.6;
        g.connect(tail);
      }
      tail.connect(out);
      for (const [level, to] of [[toEcho, echo], [toRoom, wet]]) {
        if (!level) continue;
        const send = ctx.createGain();
        send.gain.value = level;
        tail.connect(send);
        send.connect(to);
      }
      return g;
    };
    const arp = bus(5200, 0.7, 0.5);
    const side = (p) => {
      if (!ctx.createStereoPanner) return arp;
      const n = ctx.createStereoPanner();
      n.pan.value = p;
      n.connect(arp);
      return n;
    };

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.4;
    const vib = ctx.createGain();
    vib.gain.value = 7; // cents
    lfo.connect(vib);
    lfo.start();

    this.track = {
      song, out, wet, lfo, vib, arp,
      arpL: side(-0.45),
      arpR: side(0.45),
      lead: bus(song.leadCut || 4200, 1, 0.8),
      pad: bus(song.padCut || 1900, 0, 1),
      bass: bus(1100, 0, 0),
      kit: bus(0, 0, 0),
      perc: bus(0, 0, 0.45),
    };
  }

  _closeTrack(tr, now) {
    tr.out.gain.setTargetAtTime(0, now, 0.07);
    tr.wet.gain.setTargetAtTime(0, now, 0.07);
    setTimeout(() => {
      try {
        tr.lfo.stop();
        tr.out.disconnect();
        tr.wet.disconnect();
      } catch {}
    }, 1200);
  }

  /** Everything that sounds on step n of the song, placed at time t on the audio clock. */
  _scheduleStep(song, n, t) {
    const tr = this.track;
    const S = song.stepSec;
    const i = n % song.len;
    const pass = Math.floor(n / song.len);
    // Each time round the tune is dressed a little differently: every second pass adds sparkle
    // and lifts the arpeggio; every fourth opens with the drums and bass dropped out
    const vary = pass % 2 === 1;
    const long = song.len >= 64;
    const dropLen = song.len >> 2;
    const drop = long && pass % 4 === 2 && i < dropLen;

    const lead = song.lead[i];
    if (lead > 0) this._lead(song, tr, lead, t, Math.min(song.leadHold[i], 3.5) * S * 0.94, vary);

    const answer = song.answers[i];
    if (answer && (song.bells || vary)) this._bell(tr, answer, t, S * 2.6, song.leadVol * 0.42);

    const arp = song.arp[i % song.arp.length];
    if (arp > 0) {
      const lift = vary && (i >> 3) % 2 === 1 ? 2 : 1;
      this._osc(i % 2 ? tr.arpL : tr.arpR, song.arpWave, arp * lift, t, S * 1.15, song.arpVol * (lift > 1 ? 1.3 : 1.9), 'pluck');
    }

    const chord = song.chords[i >> 2];
    if (chord) {
      if (song.stab && song.stab.includes(i % 8) && !drop) {
        for (const f of chord.notes) this._osc(tr.arp, song.stabWave || 'square', f * 2, t, S * 0.6, song.stabVol * 1.5, 'pluck');
      }
      if (song.pad && (i % 8 === 0 || (i % 4 === 0 && chord.change))) {
        const next = song.chords[(i >> 2) + 1];
        const steps = i % 8 === 0 && !(next && next.change) ? 8 : 4;
        const vol = song.pad * (drop ? 1.5 : 1);
        for (const f of chord.notes) {
          this._osc(tr.pad, song.padWave || 'triangle', f, t, steps * S, vol, 'swell', -7);
          this._osc(tr.pad, song.padWave || 'triangle', f, t, steps * S, vol, 'swell', 7);
        }
      }
    }

    const bass = song.bass[i % song.bass.length];
    if (bass > 0 && !drop) {
      const dur = Math.min(song.bassHold[i], 4) * S * 0.9;
      // (a little saw on the attack lets small speakers, which have no real bass, still hear it)
      this._osc(tr.bass, 'triangle', bass, t, dur, song.bassVol * 0.8, 'hold');
      this._osc(tr.bass, 'sine', bass, t, dur, song.bassVol * 0.3, 'hold');
      this._osc(tr.bass, 'sawtooth', bass, t, Math.min(dur, 0.2), song.bassVol * 0.3, 'pluck');
    }

    const hit = song.drums[i % song.drums.length];
    if (hit && hit !== '-' && !(drop && (hit === 'k' || hit === 's'))) this._hit(tr, hit, t, song);
    if (long && pass % 4 === 2 && i === dropLen) this._noiseAt(tr.perc, t, 0.7, 0.1, 6000, 'highpass');

    if (song.shaker) {
      const odd = i % 2 === 1;
      this._noiseAt(tr.perc, t, 0.04, song.shaker * (odd ? 0.11 : 0.065), 5600, 'bandpass', 1.2);
      const half = S * (0.5 + (odd ? -0.5 : 0.5) * song.swing);
      this._noiseAt(tr.perc, t + half, 0.03, song.shaker * 0.04, 5600, 'bandpass', 1.2);
    }
  }

  /**
   * One oscillator with a shaped level. 'hold': struck, then sustained to the end of the note.
   * 'pluck': struck, then dying away over the note. 'swell': faded in and out.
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

  /** The melody, in the song's own voice. */
  _lead(song, tr, f, t, dur, sparkle) {
    const v = song.leadVol;
    const b = tr.lead;
    const vib = dur > 0.3 ? tr.vib : null;
    switch (song.voice) {
      case 'mallet': // a wooden bar: a round strike with a bright tick on top
        this._osc(b, 'sine', f, t, Math.max(dur * 1.3, 0.4), v * 1.2, 'pluck');
        this._osc(b, 'sine', f * 4, t, 0.07, v * 0.3, 'pluck');
        this._osc(b, 'triangle', f, t, dur, v * 0.5, 'hold', 5, vib);
        break;
      case 'bell':
        this._osc(b, 'sine', f, t, Math.max(dur * 1.6, 0.7), v, 'pluck');
        this._osc(b, 'sine', f * 2, t, Math.max(dur, 0.4), v * 0.3, 'pluck', 4);
        this._osc(b, 'sine', f * 3.01, t, 0.25, v * 0.14, 'pluck');
        this._osc(b, 'triangle', f, t, dur, v * 0.3, 'hold', -5, vib);
        break;
      case 'reed':
        this._osc(b, 'square', f, t, dur, v * 0.8, 'hold', 0, vib);
        this._osc(b, 'triangle', f, t, dur, v * 0.7, 'hold', 7, vib);
        break;
      case 'saw':
        this._osc(b, 'sawtooth', f, t, dur, v * 0.8, 'hold', -6, vib);
        this._osc(b, 'sawtooth', f, t, dur, v * 0.6, 'hold', 7, vib);
        break;
      case 'chip':
        this._osc(b, 'square', f, t, dur, v * 0.85, 'hold', 0, vib);
        this._osc(b, 'triangle', f, t, dur, v * 0.5, 'hold', 6, vib);
        break;
      default: // 'soft'
        this._osc(b, 'triangle', f, t, dur, v, 'hold', 0, vib);
        this._osc(b, 'sine', f, t, dur, v * 0.5, 'hold', 6, vib);
        this._osc(b, 'sine', f * 2, t, 0.3, v * 0.18, 'pluck');
    }
    if (sparkle) this._osc(b, 'sine', f * 2, t, Math.max(dur, 0.3), v * 0.22, 'pluck');
  }

  _bell(tr, f, t, dur, vol) {
    this._osc(tr.lead, 'sine', f, t, dur, vol, 'pluck');
    this._osc(tr.lead, 'sine', f * 2, t, dur * 0.5, vol * 0.25, 'pluck', 5);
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

  _hit(tr, kind, t, song) {
    if (kind === 'k') {
      this._sweep(tr.kit, 'sine', 150, 46, t, 0.17, 0.5);
      this._sweep(tr.kit, 'triangle', 900, 180, t, 0.02, 0.12);
      // The chords duck under each kick and swell back: the whole band breathes with the beat
      if (song.pump) {
        tr.pad.gain.setValueAtTime(1 - song.pump, t);
        tr.pad.gain.linearRampToValueAtTime(1, t + song.stepSec * 0.9);
      }
    } else if (kind === 's') {
      this._noiseAt(tr.perc, t, 0.13, 0.34, 1900, 'bandpass');
      this._noiseAt(tr.perc, t, 0.07, 0.15, 4500, 'highpass');
      this._sweep(tr.perc, 'triangle', 210, 110, t, 0.07, 0.2);
      if (song.clap) {
        for (const d of [0, 0.011, 0.022]) this._noiseAt(tr.perc, t + d, 0.02, 0.18, 1300, 'bandpass', 1.4);
        this._noiseAt(tr.perc, t + 0.03, 0.11, 0.16, 1300, 'bandpass', 1.1);
      }
    } else if (kind === 'h') {
      this._noiseAt(tr.perc, t, 0.035, 0.11, 7200, 'highpass');
    } else if (kind === 't') {
      this._sweep(tr.perc, 'sine', 1320, 1760, t, 0.06, 0.12);
      this._sweep(tr.perc, 'sine', 2640, 2640, t, 0.03, 0.05);
    }
  }

  _tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, dest = 'sfx', delay = 0) {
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

  _noise(dur, vol = 0.14, delay = 0, freq = 1400, dest = 'sfx', filterType = 'bandpass') {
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

  play(sfx) {
    this.init();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    switch (sfx) {
      case 'jump':
        this._tone(260, 0.13, 'triangle', 0.22, 580);
        this._tone(390, 0.09, 'sine', 0.12, 720, 'sfx', 0.02);
        break;
      case 'doubleJump':
        this._tone(380, 0.12, 'triangle', 0.22, 820);
        this._tone(580, 0.12, 'sine', 0.16, 1040, 'sfx', 0.04);
        break;
      case 'bounce':
        this._tone(200, 0.2, 'sine', 0.28, 720);
        this._tone(340, 0.14, 'triangle', 0.18, 860, 'sfx', 0.03);
        break;
      case 'pulse':
        this._tone(360, 0.12, 'triangle', 0.24, 150);
        this._tone(540, 0.09, 'sine', 0.16, 260, 'sfx', 0.02);
        break;
      case 'dash':
        this._tone(780, 0.15, 'sawtooth', 0.14, 220);
        this._noise(0.1, 0.14, 0, 1400);
        break;
      case 'slam':
        this._tone(155, 0.24, 'sawtooth', 0.26, 42);
        this._noise(0.18, 0.22, 0, 650);
        break;
      case 'shoot':
        this._tone(760, 0.12, 'triangle', 0.16, 400);
        break;
      case 'dew':
        this._tone(680, 0.07, 'triangle', 0.18, 920);
        this._tone(1020, 0.09, 'sine', 0.16, 1240, 'sfx', 0.04);
        break;
      case 'shard':
        [523, 659, 784, 1046].forEach((f, i) => this._tone(f, i === 3 ? 0.24 : 0.1, 'triangle', 0.2, null, 'sfx', i * 0.07));
        break;
      case 'berry':
        this._tone(460, 0.09, 'sine', 0.2, 700);
        this._tone(680, 0.15, 'triangle', 0.2, 960, 'sfx', 0.07);
        break;
      case 'relic':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.2, null, 'sfx', i * 0.08));
        break;
      case 'switch':
        this._tone(440, 0.08, 'square', 0.12);
        this._tone(660, 0.12, 'triangle', 0.2, null, 'sfx', 0.06);
        break;
      case 'gateOpen':
        this._tone(240, 0.18, 'triangle', 0.22, 480);
        this._tone(360, 0.2, 'sine', 0.18, 720, 'sfx', 0.08);
        break;
      case 'hitEnemy':
        this._tone(320, 0.09, 'square', 0.16, 140);
        this._noise(0.06, 0.12, 0, 1200);
        break;
      case 'hurt':
        this._tone(210, 0.22, 'sawtooth', 0.22, 82);
        this._noise(0.12, 0.16, 0, 700);
        break;
      case 'levelUp':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.15, 'triangle', 0.2, null, 'sfx', i * 0.07));
        break;
      case 'evolve':
        [330, 440, 554, 659, 880, 1108, 1318].forEach((f, i) => {
          this._tone(f, 0.18, 'triangle', 0.22, null, 'sfx', i * 0.075);
          this._tone(f * 0.5, 0.18, 'sine', 0.14, null, 'sfx', i * 0.075);
        });
        break;
      case 'pylon':
        this._tone(880, 0.25, 'sine', 0.2, 1760);
        break;
      case 'bossTelegraph':
        this._tone(260, 0.35, 'sawtooth', 0.1, 520);
        break;
      case 'bossRoar':
        this._tone(165, 0.44, 'sawtooth', 0.24, 55);
        this._noise(0.32, 0.2, 0, 500);
        break;
      case 'bossDefeat':
        [440, 554, 659, 880, 1108, 1318].forEach((f, i) => this._tone(f, 0.26, 'triangle', 0.2, null, 'sfx', i * 0.085));
        break;
      case 'portal':
        [440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.16, 'sine', 0.2, f * 1.15, 'sfx', i * 0.07));
        break;
      case 'blip':
        this._tone(560 + Math.random() * 140, 0.036, 'triangle', 0.1);
        break;
      case 'blipVex':
        this._tone(250 + Math.random() * 70, 0.042, 'sawtooth', 0.08);
        break;
    }
  }
}
