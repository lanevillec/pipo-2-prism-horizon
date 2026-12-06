// Note names, pitches and the small helpers the songs and the arranger share.

export const NOTE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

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

/** Splits a written pattern into its steps; bar lines are only for the eye. */
export const words = (str) => str.trim().split(/\s+/).filter((w) => w !== '|');
export const parseSeq = (str) => words(str).map(noteHz);

export const midiOf = (f) => Math.round(69 + 12 * Math.log2(f / 440));
export const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const mod12 = (n) => ((n % 12) + 12) % 12;
