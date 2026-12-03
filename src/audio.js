// Pipo 2: Prism Horizon — HD 4-Channel Remixed Web Audio Synthesizer!
// Faithful to all 8 iconic 64-step Pipo 1 soundtracks, enhanced with warm dual-oscillator
// shimmer leads, low-pass warmth, musical echo tails, sub-bass, and crisp synthesized percussion.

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

const parseSeq = (str) => str.trim().split(/\s+/).map(noteHz);
const parseDrums = (str) => str.trim().split(/\s+/);

const SOUNDTRACKS = {
  // TITLE: Prism Horizon Dawn — Dreamy floating-island remix of Pipo's Meadow motif!
  title: {
    bpm: 118, leadWave: 'triangle', leadVol: 0.14, shimmer: 0.35, arpWave: 'sine', arpVol: 0.08, bassWave: 'triangle', bassVol: 0.16, echo: 0.34,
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
    bpm: 140, leadWave: 'square', leadVol: 0.095, shimmer: 0.45, arpWave: 'triangle', arpVol: 0.085, bassWave: 'triangle', bassVol: 0.18, echo: 0.22,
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
    bpm: 126, leadWave: 'square', leadVol: 0.095, shimmer: 0.4, arpWave: 'triangle', arpVol: 0.09, bassWave: 'triangle', bassVol: 0.18, echo: 0.3,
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
    bpm: 114, leadWave: 'sine', leadVol: 0.15, shimmer: 0.55, arpWave: 'triangle', arpVol: 0.085, bassWave: 'triangle', bassVol: 0.18, echo: 0.44,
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
    bpm: 146, leadWave: 'triangle', leadVol: 0.16, shimmer: 0.45, arpWave: 'square', arpVol: 0.055, bassWave: 'triangle', bassVol: 0.17, echo: 0.24,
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
    bpm: 130, leadWave: 'sine', leadVol: 0.15, shimmer: 0.5, arpWave: 'triangle', arpVol: 0.09, bassWave: 'triangle', bassVol: 0.18, echo: 0.36,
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
    bpm: 152, leadWave: 'sawtooth', leadVol: 0.08, shimmer: 0.35, arpWave: 'square', arpVol: 0.06, bassWave: 'triangle', bassVol: 0.2, echo: 0.18,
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
    bpm: 172, leadWave: 'square', leadVol: 0.1, shimmer: 0.42, arpWave: 'sawtooth', arpVol: 0.055, bassWave: 'triangle', bassVol: 0.21, echo: 0.14,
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
    bpm: 134, leadWave: 'triangle', leadVol: 0.16, shimmer: 0.55, arpWave: 'square', arpVol: 0.07, bassWave: 'triangle', bassVol: 0.18, echo: 0.25,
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

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.currentTrack = null;
    this.step = 0;
    this.timer = null;
    this.masterGain = null;
    this.musicGain = null;
    this.musicFilter = null;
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

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.4;
      this.masterGain.connect(this.ctx.destination);

      // Warm musical low-pass shelf so Pipo 1's iconic square/saw leads sound glossy & HD!
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 3800;
      this.musicFilter.Q.value = 0.7;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.58;
      this.sfxGain.connect(this.masterGain);

      const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.25));
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {}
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
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.currentTrack = name;
    this.step = 0;

    const song = SOUNDTRACKS[name] || SOUNDTRACKS.sunpetal;
    const stepSec = 60 / song.bpm / 2;
    this.timer = setInterval(() => this._tickMusic(song, stepSec), stepSec * 1000);
  }

  _tickMusic(song, stepSec) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const len = song.lead.length;
    const idx = this.step % len;

    const leadNote = song.lead[idx];
    const arpNote = song.arp ? song.arp[idx % song.arp.length] : 0;
    const bassNote = song.bass ? song.bass[idx % song.bass.length] : 0;
    const drumHit = song.drums ? song.drums[idx % song.drums.length] : '-';

    if (leadNote > 0) {
      const nextRest = song.lead[(idx + 1) % len] === 0;
      const dur = stepSec * (nextRest ? 1.6 : 0.88);
      this._tone(leadNote, dur, song.leadWave || 'square', song.leadVol || 0.1, null, 'music', 0);
      // HD 3D Shimmer Layer: warm detuned sine/triangle octave harmonic!
      if (song.shimmer) {
        this._tone(leadNote * 1.003, dur * 1.05, 'triangle', (song.leadVol || 0.1) * song.shimmer, null, 'music', 0);
      }
      if (song.echo > 0) {
        this._tone(leadNote, dur * 0.85, 'sine', (song.leadVol || 0.1) * song.echo, null, 'music', stepSec * 1.5);
      }
    }

    if (arpNote > 0) {
      this._tone(arpNote, stepSec * 0.68, song.arpWave || 'triangle', song.arpVol || 0.08, null, 'music', 0);
    }

    if (bassNote > 0) {
      this._tone(bassNote, stepSec * 0.92, song.bassWave || 'triangle', song.bassVol || 0.18, null, 'music', 0);
      // Subtle warm sub-sine reinforcement for modern richness
      this._tone(bassNote, stepSec * 0.85, 'sine', (song.bassVol || 0.18) * 0.45, null, 'music', 0);
    }

    if (drumHit && drumHit !== '-') {
      this._drum(drumHit);
    }

    this.step++;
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
      gain.connect(dest === 'music' ? this.musicFilter : this.sfxGain);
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

  _drum(kind) {
    if (kind === 'k') {
      this._tone(152, 0.095, 'triangle', 0.28, 42, 'music');
    } else if (kind === 's') {
      this._noise(0.085, 0.14, 0, 1900, 'music', 'bandpass');
      this._tone(215, 0.055, 'triangle', 0.13, 92, 'music');
    } else if (kind === 'h') {
      this._noise(0.032, 0.06, 0, 6500, 'music', 'highpass');
    } else if (kind === 't') {
      this._tone(1320, 0.05, 'sine', 0.075, 1760, 'music');
    }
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
