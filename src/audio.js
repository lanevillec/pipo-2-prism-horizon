// Pipo 2: Prism Horizon: the synthesizer. Everything is made in the browser with Web Audio.
//
// Each song is written as four parts on a grid of eighth notes: melody, arpeggio, bass, drums.
// The engine plays them as a lofi band. It reads the chords off the arpeggio, colours them with
// sevenths and ninths that suit the melody, and gives them to an electric piano. The melody goes
// to a mellow voice, the arpeggio becomes a quiet pluck, and the drums become a soft, swung kit.
// The band dips under each kick, and the whole mix runs through a tape machine: a few cents of
// pitch drift, gentle saturation, the top end rolled off, record dust underneath. A song's
// settings:
//   bpm      written beats a minute (two steps to a beat)
//   swing    how late the off-beat steps fall, as a fraction of a step
//   voice    the melody's instrument: soft, mallet, bell, flute, keys, warm or chip
//   keys     level of the electric piano;  comp  steps of the bar (0-7) that get a soft re-strike
//   pad      level of the held wash under the chords
//   hats     level of the hi-hat that ticks on every step
//   groove   'boom' turns plain kick-snare bars into a boom-bap pattern;  thin  ghosts extra kicks
//   bells    answer the melody's rests every time round, not just on alternate passes
//   echo, room   how much goes to the echo and to the reverb;  pump  how far the band ducks
//   tape     where the top end rolls off, in Hz;  dust  level of the record crackle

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
    bpm: 100, swing: 0.12, voice: 'soft', leadVol: 0.13, leadCut: 2600, arpVol: 0.05, bassVol: 0.17,
    keys: 0.116, pad: 0.03, hats: 0.4, bells: true, echo: 0.36, room: 0.55, pump: 0.3, tape: 6000, dust: 1,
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
    bpm: 124, swing: 0.2, voice: 'mallet', leadVol: 0.15, leadCut: 3400, arpVol: 0.045, bassVol: 0.18,
    keys: 0.124, comp: [6], pad: 0.02, hats: 0.9, groove: 'boom', echo: 0.26, room: 0.34, pump: 0.4, tape: 7000, dust: 0.8,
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
    bpm: 114, swing: 0.18, voice: 'flute', leadVol: 0.12, leadCut: 2400, arpVol: 0.05, bassVol: 0.18,
    keys: 0.116, comp: [3], pad: 0.03, hats: 0.7, groove: 'boom', echo: 0.32, room: 0.5, pump: 0.35, tape: 6000, dust: 1,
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
    bpm: 104, swing: 0.1, voice: 'bell', leadVol: 0.14, leadCut: 4200, arpVol: 0.05, bassVol: 0.18,
    keys: 0.093, pad: 0.035, hats: 0.35, bells: true, echo: 0.44, room: 0.65, pump: 0.2, tape: 7500, dust: 0.7,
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
    bpm: 130, swing: 0.16, voice: 'soft', leadVol: 0.15, leadCut: 3000, arpVol: 0.045, bassVol: 0.17,
    keys: 0.124, comp: [6], pad: 0.025, hats: 0.9, groove: 'boom', echo: 0.28, room: 0.38, pump: 0.4, tape: 7200, dust: 0.7,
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
    bpm: 116, swing: 0.22, voice: 'keys', leadVol: 0.15, leadCut: 3000, arpVol: 0.05, bassVol: 0.18,
    keys: 0.109, comp: [3], pad: 0.035, hats: 0.7, groove: 'boom', bells: true, echo: 0.36, room: 0.5, pump: 0.35, tape: 6200, dust: 1,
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
    bpm: 136, swing: 0.1, voice: 'warm', leadVol: 0.1, leadCut: 1700, arpVol: 0.045, bassVol: 0.17,
    keys: 0.109, pad: 0.03, hats: 0.5, thin: true, echo: 0.22, room: 0.34, pump: 0.45, tape: 5200, dust: 0.9,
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
    bpm: 150, swing: 0.06, voice: 'chip', leadVol: 0.1, leadCut: 2100, arpVol: 0.045, bassVol: 0.18,
    keys: 0.101, pad: 0.025, hats: 0.5, echo: 0.16, room: 0.26, pump: 0.5, tape: 5600, dust: 0.6,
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
    bpm: 122, swing: 0.18, voice: 'mallet', leadVol: 0.15, leadCut: 3600, arpVol: 0.045, bassVol: 0.18,
    keys: 0.124, comp: [6], pad: 0.025, hats: 0.8, groove: 'boom', bells: true, echo: 0.28, room: 0.4, pump: 0.35, tape: 7200, dust: 0.7,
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
const mod12 = (n) => ((n % 12) + 12) % 12;

/**
 * Voices one chord for the electric piano. `pcs` are the pitch classes the arpeggio spells out.
 * Where they make a plain triad it is coloured the way a lofi player would: a seventh and a
 * ninth from the song's own scale, each left out if it would grate against a melody note that
 * sounds over the chord. The notes sit between F3 and E4 with the ninth an octave above.
 */
function voiceChord(pcs, scale, melody) {
  const has = (pc) => pcs.includes(mod12(pc));
  const root = pcs.find((r) => has(r + 7) && (has(r + 4) || has(r + 3))) ?? pcs.find((r) => has(r + 7));
  const slot = (pc) => 53 + mod12(pc - 5);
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
  return notes.map(hzOf);
}

/**
 * Works out what the arrangement needs from a song's written parts: how long each lead and
 * bass note is held, the chord under every half bar (read off the arpeggio), the drum kit's
 * hits with their strengths, and a short bell phrase to answer the melody wherever it rests
 * for most of a bar.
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

  const scale = new Set();
  for (const seq of [song.lead, song.arp, song.bass]) {
    for (const f of seq) if (f > 0) scale.add(midiOf(f) % 12);
  }
  const wins = [];
  for (let w = 0; w * 4 < len; w++) {
    const pcs = [];
    for (let i = w * 4; i < w * 4 + 4; i++) {
      const f = song.arp[i % song.arp.length];
      if (f > 0 && !pcs.includes(midiOf(f) % 12)) pcs.push(midiOf(f) % 12);
    }
    wins.push(pcs);
  }
  song.chords = [];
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
      cur = { pcs, notes: voiceChord(pcs, scale, melody) };
      change = true;
    }
    song.chords.push(cur ? { notes: cur.notes, change } : null);
  }

  // The kit. Hits on the main beats land at full strength, the rest are ghosted. With
  // groove 'boom' a plain bar of kick-snare-kick-snare gets the lazy boom-bap push instead:
  // the second kick splits into a soft one just before the beat and a firm one just after.
  const d = song.drums;
  song.kit = d.map((tok, i) => {
    if (tok === 'k') return { k: i % 8 === 0 ? 1 : song.thin ? 0.5 : 0.72 };
    if (tok === 's') return { s: i % 8 === 4 ? 1 : 0.55 };
    if (tok === 'h') return { h: 1 };
    if (tok === 't') return { t: 1 };
    return null;
  });
  if (song.groove === 'boom') {
    const beat = (i) => d[i] === 'k' || d[i] === 's';
    for (let w = 0; w + 16 <= d.length; w += 16) {
      if (d[w] !== 'k' || d[w + 4] !== 's' || d[w + 8] !== 'k' || d[w + 12] !== 's') continue;
      if ([7, 9, 10, 11].some((o) => beat(w + o))) continue;
      song.kit[w + 8] = null;
      song.kit[w + 7] = { ...(song.kit[w + 7] || {}), k: 0.5 };
      song.kit[w + 10] = { ...(song.kit[w + 10] || {}), k: 0.85 };
    }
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

    // The tape: a very short delay whose length drifts (slow wow, a trace of flutter), so the
    // pitch of everything wanders by a few cents together, then gentle saturation.
    this.musicIn = ctx.createGain();
    const wow = ctx.createDelay(0.05);
    wow.delayTime.value = 0.012;
    for (const [hz, depth] of [[0.47, 0.0009], [5.9, 0.00002]]) {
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
        const swing = this.step % 2 === 1 ? song.swing * song.stepSec : 0;
        this._scheduleStep(song, this.step, this.nextTime + swing);
        this.step++;
        this.nextTime += song.stepSec;
      }
    } catch {}
  }

  /**
   * A track's own corner of the mixer: a bus per instrument, an echo timed to the tempo, a send
   * to the room, the tone filter the whole band plays through, and the record dust underneath.
   * The chords, arpeggio and bass share a level that dips under each kick. The outgoing track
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
    const tone = lowpass(song.tape, 0.5);
    tone.connect(out);
    const duck = ctx.createGain();
    duck.connect(tone);

    const wet = ctx.createGain();
    wet.gain.value = song.room;
    const wetCut = lowpass(3200);
    wet.connect(wetCut);
    wetCut.connect(this.reverb);

    const delay = ctx.createDelay(1);
    delay.delayTime.value = Math.min(0.95, song.stepSec * 1.5);
    const damp = lowpass(1900);
    const feedback = ctx.createGain();
    feedback.gain.value = 0.36;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(tone);
    const echo = ctx.createGain();
    echo.gain.value = song.echo;
    echo.connect(delay);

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
        tail = lowpass(cut);
        g.connect(tail);
      }
      tail.connect(to);
      for (const [level, send] of [[toEcho, echo], [toRoom, wet]]) {
        if (!level) continue;
        const amount = ctx.createGain();
        amount.gain.value = level;
        tail.connect(amount);
        amount.connect(send);
      }
      return g;
    };

    // The electric piano drifts slowly from side to side, as the old stereo ones do
    const keysPan = panner(0, duck);
    if (keysPan !== duck) lfo(0.19, 0.38, keysPan.pan);
    const arp = bus(2400, 0.8, 0.5, duck);
    const perc = bus(0, 0, 0.3);

    const dust = ctx.createBufferSource();
    dust.buffer = this.dustBuf;
    dust.loop = true;
    const dustLevel = ctx.createGain();
    dustLevel.gain.value = 0.3 * (song.dust || 0);
    dust.connect(dustLevel);
    dustLevel.connect(out);
    dust.start(now);

    this.track = {
      song, out, wet, lfos, dust, dustLevel, tone, duck, arp, perc,
      vib: lfo(4.8, 6, null), // cents, for held lead notes
      arpL: panner(-0.45, arp),
      arpR: panner(0.45, arp),
      hat: panner(0.22, perc),
      lead: bus(song.leadCut || 3000, 1, 0.8),
      keys: bus(2600, 0.25, 0.6, keysPan),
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

  /** Everything that sounds on step n of the song, placed at time t on the audio clock. */
  _scheduleStep(song, n, t) {
    const tr = this.track;
    const S = song.stepSec;
    const i = n % song.len;
    const pass = Math.floor(n / song.len);
    // Each time round the tune is dressed a little differently. The first pass is spare: the
    // arpeggio plays every other note. The second fills it in and adds a glint to the melody.
    // Every fourth opens with the drums and bass dropped out and the tone filter closed down,
    // opening again as the beat comes back.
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

    const lead = song.lead[i];
    if (lead > 0) this._lead(song, tr, lead, t, Math.min(song.leadHold[i], 4) * S * 0.96, full);

    const answer = song.answers[i];
    if (answer && (song.bells || full)) this._bell(tr, answer, t, S * 3, song.leadVol * 0.38);

    const arp = song.arp[i % song.arp.length];
    if (arp > 0 && (full || drop || i % 2 === 0)) {
      this._osc(i % 4 < 2 ? tr.arpL : tr.arpR, 'sine', arp, t, S * 1.9, song.arpVol * 2, 'pluck');
      this._osc(tr.arp, 'triangle', arp, t, S * 0.5, song.arpVol * 0.5, 'pluck');
    }

    const chord = song.chords[i >> 2];
    if (chord) {
      if (i % 8 === 0 || (i % 4 === 0 && chord.change)) {
        const next = song.chords[(i >> 2) + 1];
        const steps = i % 8 === 0 && !(next && next.change) ? 8 : 4;
        // (rolled from the bottom note up, a touch unevenly, the way a hand lands)
        chord.notes.forEach((f, k) => {
          const at = t + k * 0.016 + Math.random() * 0.006;
          this._ep(tr.keys, f, at, steps * S * 0.97, song.keys * (drop ? 1.2 : 1) * (k ? 0.85 : 1));
        });
        if (song.pad) {
          for (const f of chord.notes) this._osc(tr.pad, 'sine', f, t, steps * S, song.pad, 'wash');
        }
      } else if (song.comp && song.comp.includes(i % 8) && !drop) {
        chord.notes.forEach((f, k) => this._ep(tr.keys, f, t + k * 0.012, S * 1.7, song.keys * 0.5));
      }
    }

    const bass = song.bass[i % song.bass.length];
    if (bass > 0 && !drop) {
      const dur = Math.min(song.bassHold[i], 4) * S * 0.92;
      // (the triangles let small speakers, which have no real bass, still hear the line)
      this._osc(tr.bass, 'sine', bass, t, dur, song.bassVol * 0.65, 'hold');
      this._osc(tr.bass, 'triangle', bass, t, dur, song.bassVol * 0.4, 'hold');
      this._osc(tr.bass, 'triangle', bass * 2, t, Math.min(dur, 0.3), song.bassVol * 0.18, 'pluck');
    }

    const kit = song.kit[i % song.kit.length];
    if (kit) {
      if (kit.k && !drop) this._kick(tr, t, kit.k, song);
      // (the snare sits a hair behind the beat)
      if (kit.s && !drop) this._snare(tr, t + 0.012, kit.s);
      if (kit.h) this._noiseAt(tr.hat, t, 0.07, 0.11, 7200, 'highpass');
      if (kit.t) this._rim(tr, t);
    }
    if (long && pass % 4 === 2 && i === dropLen) this._noiseAt(tr.perc, t, 0.8, 0.06, 3200, 'bandpass', 0.5);

    if (song.hats) {
      const level = song.hats * (i % 2 ? 0.07 : 0.1) * (0.8 + Math.random() * 0.35) * (drop ? 0.6 : 1);
      this._noiseAt(tr.hat, t + (Math.random() - 0.5) * 0.008, 0.028, level, 7600, 'highpass');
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
    if (glint) this._osc(b, 'sine', f * 2, t, Math.max(dur, 0.3), v * 0.16, 'pluck');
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

  /** A soft, round kick: the pitch drops at once and the body rings on underneath. */
  _kick(tr, t, vel, song) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.setTargetAtTime(47, t, 0.028);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.32 * vel, t + 0.004);
    g.gain.setTargetAtTime(0.0001, t + 0.06, 0.075);
    osc.connect(g);
    g.connect(tr.kit);
    osc.start(t);
    osc.stop(t + 0.5);
    // (what a phone speaker makes of it: the knock an octave or two up)
    this._sweep(tr.kit, 'triangle', 190, 80, t, 0.09, 0.14 * vel);
    this._sweep(tr.kit, 'triangle', 800, 200, t, 0.012, 0.04 * vel);
    // The chords, arpeggio and bass dip under each kick and swell back: the band breathes
    if (song.pump) {
      const level = tr.duck.gain;
      level.setTargetAtTime(1 - song.pump * vel, t, 0.008);
      level.setTargetAtTime(1, t + 0.05, song.stepSec * 0.5);
    }
  }

  /** A dusty snare: mostly a low wash of noise, with a hand-clap smear on the main beats. */
  _snare(tr, t, vel) {
    this._noiseAt(tr.perc, t, 0.17, 0.4 * vel, 1500, 'bandpass', 0.7);
    this._noiseAt(tr.perc, t, 0.08, 0.11 * vel, 3800, 'highpass');
    this._sweep(tr.perc, 'triangle', 200, 135, t, 0.09, 0.24 * vel);
    if (vel > 0.9) {
      for (const d of [0.012, 0.024]) this._noiseAt(tr.perc, t + d, 0.02, 0.1, 1100, 'bandpass', 1.4);
    }
  }

  /** A stick on the rim. */
  _rim(tr, t) {
    this._sweep(tr.perc, 'triangle', 1700, 900, t, 0.025, 0.16);
    this._noiseAt(tr.perc, t, 0.02, 0.09, 2600, 'bandpass', 1.5);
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
