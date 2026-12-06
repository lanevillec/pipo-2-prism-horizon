// The sound effects, by the name the game plays them with: `audio.play('jump')`.
// Each is a few notes on the engine's two instruments:
//   a.tone(freq, seconds, wave, level, slideToFreq, 'sfx', delaySeconds)
//   a.noise(seconds, level, delaySeconds, filterFreq)
export const SFX = {
  jump(a) {
    a.tone(260, 0.13, 'triangle', 0.22, 580);
    a.tone(390, 0.09, 'sine', 0.12, 720, 'sfx', 0.02);
  },
  doubleJump(a) {
    a.tone(380, 0.12, 'triangle', 0.22, 820);
    a.tone(580, 0.12, 'sine', 0.16, 1040, 'sfx', 0.04);
  },
  bounce(a) {
    a.tone(200, 0.2, 'sine', 0.28, 720);
    a.tone(340, 0.14, 'triangle', 0.18, 860, 'sfx', 0.03);
  },
  pulse(a) {
    a.tone(360, 0.12, 'triangle', 0.24, 150);
    a.tone(540, 0.09, 'sine', 0.16, 260, 'sfx', 0.02);
  },
  dash(a) {
    a.tone(780, 0.15, 'sawtooth', 0.14, 220);
    a.noise(0.1, 0.14, 0, 1400);
  },
  slam(a) {
    a.tone(155, 0.24, 'sawtooth', 0.26, 42);
    a.noise(0.18, 0.22, 0, 650);
  },
  shoot(a) {
    a.tone(760, 0.12, 'triangle', 0.16, 400);
  },
  dew(a) {
    a.tone(680, 0.07, 'triangle', 0.18, 920);
    a.tone(1020, 0.09, 'sine', 0.16, 1240, 'sfx', 0.04);
  },
  shard(a) {
    [523, 659, 784, 1046].forEach((f, i) => a.tone(f, i === 3 ? 0.24 : 0.1, 'triangle', 0.2, null, 'sfx', i * 0.07));
  },
  berry(a) {
    a.tone(460, 0.09, 'sine', 0.2, 700);
    a.tone(680, 0.15, 'triangle', 0.2, 960, 'sfx', 0.07);
  },
  relic(a) {
    [523, 659, 784, 1046, 1318].forEach((f, i) => a.tone(f, 0.18, 'triangle', 0.2, null, 'sfx', i * 0.08));
  },
  switch(a) {
    a.tone(440, 0.08, 'square', 0.12);
    a.tone(660, 0.12, 'triangle', 0.2, null, 'sfx', 0.06);
  },
  gateOpen(a) {
    a.tone(240, 0.18, 'triangle', 0.22, 480);
    a.tone(360, 0.2, 'sine', 0.18, 720, 'sfx', 0.08);
  },
  hitEnemy(a) {
    a.tone(320, 0.09, 'square', 0.16, 140);
    a.noise(0.06, 0.12, 0, 1200);
  },
  hurt(a) {
    a.tone(210, 0.22, 'sawtooth', 0.22, 82);
    a.noise(0.12, 0.16, 0, 700);
  },
  levelUp(a) {
    [523, 659, 784, 1046, 1318].forEach((f, i) => a.tone(f, 0.15, 'triangle', 0.2, null, 'sfx', i * 0.07));
  },
  evolve(a) {
    [330, 440, 554, 659, 880, 1108, 1318].forEach((f, i) => {
      a.tone(f, 0.18, 'triangle', 0.22, null, 'sfx', i * 0.075);
      a.tone(f * 0.5, 0.18, 'sine', 0.14, null, 'sfx', i * 0.075);
    });
  },
  pylon(a) {
    a.tone(880, 0.25, 'sine', 0.2, 1760);
  },
  bossTelegraph(a) {
    a.tone(260, 0.35, 'sawtooth', 0.1, 520);
  },
  bossRoar(a) {
    a.tone(165, 0.44, 'sawtooth', 0.24, 55);
    a.noise(0.32, 0.2, 0, 500);
  },
  bossDefeat(a) {
    [440, 554, 659, 880, 1108, 1318].forEach((f, i) => a.tone(f, 0.26, 'triangle', 0.2, null, 'sfx', i * 0.085));
  },
  portal(a) {
    [440, 554, 659, 880].forEach((f, i) => a.tone(f, 0.16, 'sine', 0.2, f * 1.15, 'sfx', i * 0.07));
  },
  blip(a) {
    a.tone(560 + Math.random() * 140, 0.036, 'triangle', 0.1);
  },
  blipVex(a) {
    a.tone(250 + Math.random() * 70, 0.042, 'sawtooth', 0.08);
  },
};
