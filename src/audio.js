// Pipo 2: Prism Horizon: the synthesizer. Everything is made in the browser with Web Audio.
//
// The soundtrack is warm, straight-time techno: a kick on every beat, a clap on two and four,
// the band dipping under each kick, and the whole mix run through a tape machine (a few cents
// of pitch drift, gentle saturation, the top end rolled off, a little record dust).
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
//   keys, pad, seq, hats, kick   levels of the electric piano, the held wash, the synth line,
//             the closed hats that tick on every sixteenth, and the kick
//   seqWave, seqBase, seqCut     the synth line's wave, lowest note (MIDI) and filter
//   snare     'clap', 'snare' or 'rim';  fill  'roll' or 'drop' at the end of each eight bars
//   bells     answer the melody's rests every time round, not just on alternate passes
//   echo, echoSteps, room   level and length of the echo, and how much goes to the reverb
//   pump      how far the band ducks under the kick
//   tape      where the top end rolls off, in Hz;  dust  level of the record crackle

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

const words = (str) => str.trim().split(/\s+/).filter((w) => w !== '|');
const parseSeq = (str) => words(str).map(noteHz);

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

// How far ahead of the audio clock notes are kept scheduled, and how often the queue is topped
// up. Notes are placed on the audio clock itself, so the beat stays steady however busy the
// frame loop is.
const LOOKAHEAD = 0.3;
const PUMP_MS = 40;

const midiOf = (f) => Math.round(69 + 12 * Math.log2(f / 440));
const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const mod12 = (n) => ((n % 12) + 12) % 12;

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
function prepareSong(song) {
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
