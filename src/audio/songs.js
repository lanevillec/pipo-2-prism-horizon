// The soundtrack as written: one entry per track. The engine (engine.js) plays them and the
// arranger (arrange.js) works out the band's parts. To add or change a song see docs/how-to.md.
//
// A song is written on a grid of eighth notes, eight steps to the bar:
//   lead      the melody, one note or rest per step
//   chords    one chord name per half bar ('.' holds the last one), or
//   arp       an older written arpeggio, used only to read the chords from
// The rest of the band plays patterns over those chords, one bar long unless written longer:
//   bassPat   sixteenths: r root, R root an octave up, 5 fifth, - rest
//   seqPat    sixteenths: the synth line, as steps up the chord's notes (0 is the root)
//   keysPat   eighths: X a held electric-piano chord, x a short stab
//   drums     eighths: k kick, s clap or snare, h open hat, t rim (several may share a step)
// The engine colours the chords with sevenths and ninths that suit the melody. Other settings:
//   bpm       beats a minute (two steps to a beat)
//   voice     the melody's instrument: soft, mallet, bell, flute, keys, warm or chip
//   leadVol, leadCut   the melody's level, and where its filter rolls off in Hz (3000 if not given)
//   bassVol, bassSaw   the bass's level, and how much of a sawtooth edge it has (none if not given)
//   keysEcho  how much of the electric piano goes to the echo (0.25 if not given)
//   keys, pad, seq, hats, kick   levels of the electric piano, the held wash, the synth line,
//             the closed hats that tick on every sixteenth, and the kick
//   seqWave, seqBase, seqCut     the synth line's wave, lowest note (MIDI) and filter
//   snare     'clap', 'snare' or 'rim';  fill  'roll' or 'drop' at the end of each eight bars
//   bells     answer the melody's rests every time round, not just on alternate passes
//   echo, echoSteps, room   level and length of the echo, and how much goes to the reverb
//   pump      how far the band ducks under the kick
//   tape      where the top end rolls off, in Hz;  dust  level of the record crackle
import { parseSeq } from './notes.js';

export const SOUNDTRACKS = {
  // TITLE: Prism Horizon Dawn. The main theme, slow and wide, before the day starts.
  title: {
    bpm: 104, voice: 'soft', leadVol: 0.13, leadCut: 2600, bells: true,
    keys: 0.11, keysPat: 'X - - - - - - -', pad: 0.035,
    seq: 0.03, seqPat: '0 - 2 - 4 - 2 - 3 - 2 - 4 - 2 -', seqWave: 'triangle', seqBase: 60, seqCut: 1800,
    bassVol: 0.16, bassPat: 'r - - - - - - - - - - - - - - -',
    drums: 'k - - - kt - - -', hats: 0.3, kick: 0.7,
    echo: 0.36, echoSteps: 2, room: 0.55, pump: 0.3, tape: 6000, dust: 0.6,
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
  },

  // AREA 1: Sunpetal Isles. Home: the main theme at a sunny bounce, bass on the off-beats.
  sunpetal: {
    bpm: 122, voice: 'mallet', leadVol: 0.15, leadCut: 3400,
    keys: 0.11, keysPat: '- x - - - x - -', pad: 0.03,
    seq: 0.034, seqPat: '0 - 2 3 - 2 4 - 0 - 2 3 - 2 5 -', seqWave: 'sawtooth', seqBase: 60, seqCut: 1500,
    bassVol: 0.18, bassPat: '- - r - - - r - - - r - - - R -',
    drums: 'k h ks h k h ks h', hats: 0.8, fill: 'roll',
    echo: 0.26, echoSteps: 2, room: 0.34, pump: 0.45, tape: 7000, dust: 0.5,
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
  },

  // AREA 2: Sunken Ruins. Dub techno in A Dorian: one long flute note at a time, answered
  // from far off, chord stabs trailing echoes down the halls.
  sunken: {
    bpm: 112, voice: 'flute', leadVol: 0.12, leadCut: 2400,
    keys: 0.12, keysPat: '- x - - - - - x', keysEcho: 0.8, pad: 0.035,
    seq: 0.026, seqPat: '0 - - 2 - - 3 - 0 - - 2 - 4 - -', seqWave: 'triangle', seqBase: 57, seqCut: 1300,
    bassVol: 0.17, bassPat: 'r - - - - - - - r - - - - - r -',
    drums: 'k - kt h k - kt h', hats: 0.6, snare: 'rim', fill: 'drop',
    echo: 0.4, echoSteps: 2, room: 0.55, pump: 0.4, tape: 6000, dust: 0.7,
    chords: `
      Am . Am . | D . Am . | Am . G . | D . Em .
      C . D . | Am . Am . | C . D . | Em . Em .
    `,
    lead: parseSeq(`
      A4 - - - - - - -       - - - - C5 D5 E5 -
      F#5 - - - - - E5 D5    E5 - - - - - - -
      A4 - - - - - - -       - - - - B4 D5 G5 -
      F#5 - - - E5 - D5 -    B4 - - - - - - -
      E5 - G5 - E5 - C5 -    D5 - F#5 - A5 - - -
      G5 - E5 - C5 - A4 -    - - - - - - E5 G5
      A5 - - - G5 - E5 -     F#5 - - - D5 - - -
      E5 - - - - - B4 -      E5 - - - - - - -
    `),
  },

  // AREA 3: Frostprism Glacier. Slow and glassy in E minor: a music box in half notes with
  // wide leaps, a half-time beat, sixteenths ticking like ice.
  glacier: {
    bpm: 108, voice: 'bell', leadVol: 0.14, leadCut: 4200, bells: true,
    keys: 0.09, keysPat: 'X - - - - - - -', pad: 0.045,
    seq: 0.03, seqPat: '0 2 4 2 3 2 4 2 0 2 4 2 5 2 4 2', seqWave: 'triangle', seqBase: 64, seqCut: 2400,
    bassVol: 0.18, bassPat: 'r - - - - - - - - - - - - - - -',
    drums: 'k - - - t - - -', hats: 0.45, kick: 0.8,
    echo: 0.44, echoSteps: 2, room: 0.65, pump: 0.25, tape: 7500, dust: 0.5,
    chords: `
      Em . Em . | C . D . | Em . Em . | C . B .
      G . D . | Em . C . | G . D . | C . B .
    `,
    lead: parseSeq(`
      B5 - - - E5 - - -      G5 - - - - - - -
      E6 - - - C6 - - -      D6 - A5 - F#5 - D5 -
      B5 - - - E5 - - -      G5 - - - B5 - - -
      C6 - - - G5 - E5 -     F#5 - - - D#5 - - -
      D6 - - - B5 - G5 -     A5 - - - F#5 - - -
      G5 - - - E5 - B4 -     C5 - E5 - G5 - C6 -
      D6 - - - B5 - - -      A5 - F#5 - D5 - A5 -
      G5 - - - E5 - - -      F#5 - - - B5 - - -
    `),
  },

  // AREA 4: Nimbus Archipelago. Uplifting in G major: long notes that climb and hang in the
  // air, then runs up through the chords, over a rushing synth line.
  nimbus: {
    bpm: 128, voice: 'soft', leadVol: 0.125, leadCut: 3000,
    keys: 0.085, keysPat: '- x - x - x - x', pad: 0.04,
    seq: 0.036, seqPat: '0 3 2 3 1 3 2 3 0 3 2 3 1 3 2 4', seqWave: 'sawtooth', seqBase: 62, seqCut: 1700,
    bassVol: 0.17, bassPat: '- - r - - - R - - - r - - - R -',
    drums: 'k h ks h k h ks h', hats: 0.9, fill: 'roll',
    echo: 0.3, echoSteps: 2, room: 0.4, pump: 0.5, tape: 7200, dust: 0.4,
    chords: `
      G . D . | Em . C . | G . D . | C . D .
      Em . C . | G . D . | Em . C . | D . D .
    `,
    lead: parseSeq(`
      B5 - - - - - - -       A5 - - - - - F#5 A5
      B5 - - - - - - -       G5 - - - - - E5 G5
      D6 - - - - - - -       A5 - - - - - D6 -
      E6 - - - D6 - C6 -     D6 - - - - - - -
      E5 G5 B5 G5 E6 - D6 -  C6 - G5 - E5 - G5 -
      D5 G5 B5 G5 D6 - B5 -  A5 - F#5 - D5 - - -
      E5 G5 B5 E6 D6 - B5 -  C6 - E6 - D6 - C6 -
      B5 - A5 - F#5 - A5 -   D6 - - - - - - -
    `),
  },

  // AREA 5: Moonbloom Canopy. Deep house in D Lydian: the electric piano takes the tune and
  // plays it between the beats, landing only at the ends of its phrases.
  moonbloom: {
    bpm: 118, voice: 'keys', leadVol: 0.15, leadCut: 3000, bells: true,
    keys: 0.1, keysPat: 'X - - - - - - -', pad: 0.045,
    seq: 0.026, seqPat: '0 - 2 - 3 - 2 - 4 - 2 - 3 - 2 -', seqWave: 'triangle', seqBase: 62, seqCut: 1600,
    bassVol: 0.18, bassPat: 'r - - - - - r - R - - - - - 5 -',
    drums: 'k h kt h k h ks h', hats: 0.7, fill: 'drop',
    echo: 0.36, echoSteps: 2, room: 0.5, pump: 0.4, tape: 6200, dust: 0.7,
    chords: `
      D . E . | D . E . | Bm . E . | A . A .
      D . E . | F#m . F#m . | Bm . E . | D . D .
    `,
    lead: parseSeq(`
      - F#5 - A5 - C#6 - -   - B5 - G#5 - E5 - -
      - F#5 - A5 - C#6 - E6  - D6 - B5 - G#5 - -
      - F#5 - B5 - D6 - -    - E6 - D6 - B5 - G#5
      A5 - - - - - - -       - - - - E5 - A5 -
      - A5 - F#5 - D5 - -    - G#5 - B5 - E6 - -
      - C#6 - A5 - F#5 - A5  C#6 - - - - - - -
      - D6 - B5 - F#5 - -    - E6 - D6 - B5 - G#5
      - F#5 - A5 - D6 - -    C#6 - - - A5 - - -
    `),
  },

  // AREA 6: Prism Citadel. Dark and driving in E minor: a machine line in straight eighths
  // over a rolling bass, then long warning notes held above it.
  citadel: {
    bpm: 132, voice: 'warm', leadVol: 0.13, leadCut: 1900,
    keys: 0.11, keysPat: 'X - - - - - - -', pad: 0.028,
    seq: 0.024, seqPat: '0 - 0 2 - 0 3 - 0 - 0 2 - 3 2 -', seqWave: 'square', seqBase: 52, seqCut: 1100,
    bassVol: 0.13, bassPat: '- r r r - r r r - r r r - r r R', bassSaw: 0.25,
    drums: 'k h ks h k h ks h', hats: 0.9, snare: 'snare', kick: 1.1, fill: 'roll',
    echo: 0.22, echoSteps: 2, room: 0.34, pump: 0.5, tape: 5400, dust: 0.6,
    chords: `
      Em . Em . | Em . Em . | C . C . | B . B .
      Em . Em . | G . G . | C . C . | B . B .
    `,
    lead: parseSeq(`
      E5 B4 E5 G5 F#5 B4 E5 -   E5 B4 E5 G5 A5 G5 F#5 -
      E5 B4 E5 G5 F#5 B4 E5 -   B5 A5 G5 F#5 E5 - - -
      E5 C5 E5 G5 F#5 C5 E5 -   E5 C5 E5 G5 A5 G5 E5 -
      D#5 B4 D#5 F#5 A5 F#5 D#5 -  B5 - A5 - F#5 - D#5 -
      B5 - - - - - - -          G5 - - - E5 - - -
      D6 - - - - - - -          B5 - - - G5 - A5 -
      C6 - - - - - - -          G5 - - - E5 - G5 -
      F#5 - - - - - - -         D#5 - F#5 - B5 - D#6 -
    `),
  },

  // BOSS: Rival Clash and the Prism Horizon Showdown. D minor at full tilt, an acid bass line.
  boss: {
    bpm: 140, voice: 'chip', leadVol: 0.1, leadCut: 2300,
    keys: 0.09, keysPat: '- x - x - x - x', pad: 0.03,
    seq: 0.022, seqPat: '0 2 3 2 0 2 4 2 0 2 3 2 0 3 4 3', seqWave: 'square', seqBase: 62, seqCut: 1300,
    bassVol: 0.14, bassPat: 'r r R r r r R r r r R r r 5 R r', bassSaw: 0.35,
    drums: 'k h ks h k h ks h', hats: 0.9, snare: 'snare', kick: 1.1, fill: 'roll',
    echo: 0.16, echoSteps: 2, room: 0.26, pump: 0.5, tape: 5800, dust: 0.4,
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
  },

  // VICTORY: Prism Horizon Restored. The fanfare, with the whole band behind it.
  victory: {
    bpm: 124, voice: 'mallet', leadVol: 0.15, leadCut: 3600, bells: true,
    keys: 0.11, keysPat: '- x - x - x - x', pad: 0.035,
    seq: 0.034, seqPat: '0 2 3 2 4 2 3 2 0 2 3 2 5 2 3 2', seqWave: 'sawtooth', seqBase: 60, seqCut: 1700,
    bassVol: 0.18, bassPat: '- - r - - - r - - - r - - - R -',
    drums: 'k h ks h k h ks h', hats: 0.8, fill: 'roll',
    echo: 0.28, echoSteps: 2, room: 0.4, pump: 0.45, tape: 7200, dust: 0.4,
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
  },
};
