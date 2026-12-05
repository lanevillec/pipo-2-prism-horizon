// All 64 Playable Evolutions across 10 Elemental Paths & 5 Tiers + Opposite-Element Vex AI

// The ten elements stand in five opposed pairs. Whatever Pipo becomes, Vex becomes the other
// half of that pair. `c` is the element's main colour, `hi` its light, `lo` its dark and `alt`
// a second accent; sprites and power effects are all painted from these.
export const ELEMENTS = {
  flame: { name: 'Flame', opposite: 'water', c: '#ff5a2e', hi: '#ffd24a', lo: '#b3221f', alt: '#fff5b8' },
  water: { name: 'Water', opposite: 'flame', c: '#2f9bff', hi: '#9aeaff', lo: '#1553a8', alt: '#e6fbff' },
  frost: { name: 'Frost', opposite: 'bloom', c: '#8cf2ff', hi: '#ffffff', lo: '#3d8fd6', alt: '#cfe8ff' },
  bloom: { name: 'Bloom', opposite: 'frost', c: '#ff8cd9', hi: '#ffe6f7', lo: '#3fbf6a', alt: '#ffe14d' },
  terra: { name: 'Terra', opposite: 'wind', c: '#b98044', hi: '#ffcf6b', lo: '#5b5f73', alt: '#8a8fa6' },
  wind: { name: 'Wind', opposite: 'terra', c: '#7dffd8', hi: '#ffffff', lo: '#39b89c', alt: '#d6fff4' },
  volt: { name: 'Volt', opposite: 'astral', c: '#ffe14d', hi: '#ffffff', lo: '#ff9b1f', alt: '#7ad7ff' },
  astral: { name: 'Astral', opposite: 'volt', c: '#b07dff', hi: '#fff29e', lo: '#4b2a9e', alt: '#ff9df0' },
  holy: { name: 'Holy', opposite: 'shadow', c: '#ffd452', hi: '#ffffff', lo: '#d18a1f', alt: '#75f7ff' },
  shadow: { name: 'Shadow', opposite: 'holy', c: '#7a34c9', hi: '#ff2957', lo: '#1c0a2e', alt: '#c880ff' },
};

export function oppositeOf(element) {
  return ELEMENTS[element] ? ELEMENTS[element].opposite : 'shadow';
}
function ab(overrides) {
  return Object.assign(
    {
      maxJumps: 1, glide: false, wallCling: false,
      voltDash: false, airDash: false, crystalSlam: false, quakeSlam: false,
      phaseBlink: false, cryoLance: false, nectarPop: false,
      aquaWave: false, galeGust: false, cometDash: false,
      holySmite: false, shadowRend: false,
      arcBolt: false, tripleBolt: false, aegisShell: false, starNova: false,
      blizzardRing: false, sunburstBloom: false, maelstrom: false, tempestBlades: false, solarFlare: false,
      sanctuaryWave: false, abyssalRift: false,
      regen: false, dewMagnet: false,
    },
    overrides
  );
}

export const EVOLUTIONS = {
  droplet: {
    id: 'droplet', name: 'Droplet Pipo', tier: 0, branch: 'base', badgeClass: 'cyan',
    parents: [], costShards: 0, reqLevel: 1,
    body: '#4de8ff', shade: '#1ba3cc', hi: '#d8fcff', accent: '#ffffff', eye: '#0e1b33',
    desc: 'A cheerful primordial dewdrop ready to leap across the Prism Horizon!',
    powerSummary: 'Squish Pulse [J/Z] pushes crates, rings switches & bonks slimes.',
    abilities: ab({}),
    bonuses: { hp: 0, speed: 0, jump: 0, dmg: 0 },
  },

  // ======================== TIER 1 (10 DISTINCT ELEMENTAL PATHS) ========================
  spark: {
    id: 'spark', name: 'Spark Pipo', tier: 1, branch: 'volt', badgeClass: 'gold',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#ffdd4a', shade: '#d98a16', hi: '#fff9c4', accent: '#4de8ff', eye: '#1c172b',
    desc: 'Charged with golden lightning. Blazingly fast and able to energize ancient conduits.',
    powerSummary: 'Volt Dash [K/X]: Lightning burst crosses gaps, shatters cracked blocks & charges Conduits.',
    abilities: ab({ voltDash: true }),
    bonuses: { hp: 0, speed: 14, jump: 6, dmg: 1 },
  },
  bramble: {
    id: 'bramble', name: 'Crag Pipo', tier: 1, branch: 'terra', badgeClass: 'emerald',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#9fa8ba', shade: '#555d73', hi: '#e6ecfa', accent: '#ffb84d', eye: '#1a1510',
    desc: 'Forged from granite bedrock and glowing amber quartz. Sturdy, grippy, and seismic!',
    powerSummary: 'Crystal Slam [K/X]: ground-pound shatters cracked stone & sends seismic shockwaves!',
    abilities: ab({ wallCling: true, crystalSlam: true }),
    bonuses: { hp: 2, speed: 0, jump: 4, dmg: 1 },
  },
  wisp: {
    id: 'wisp', name: 'Wisp Pipo', tier: 1, branch: 'astral', badgeClass: 'violet',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#c57dff', shade: '#793bbf', hi: '#f2dcff', accent: '#82f5ff', eye: '#150d29',
    desc: 'Touched by starlight. Slips right through Phantom Walls and dances through the sky.',
    powerSummary: 'Phase Blink [K/X]: Warp through Phantom Walls & attacks! Passive: Double Jump.',
    abilities: ab({ maxJumps: 2, glide: true, phaseBlink: true }),
    bonuses: { hp: 0, speed: 8, jump: 8, dmg: 1 },
  },
  frost: {
    id: 'frost', name: 'Frosty Pipo', tier: 1, branch: 'frost', badgeClass: 'cyan',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#8cf2ff', shade: '#2f9bc9', hi: '#ffffff', accent: '#c9e8ff', eye: '#102442',
    desc: 'Crystallized with glacier magic. Snappy speed and shattering freezing icicles!',
    powerSummary: 'Cryo Lance [K/X]: Diamond icicle chills foes, splinters on hit & triggers distant switches!',
    abilities: ab({ cryoLance: true }),
    bonuses: { hp: 1, speed: 12, jump: 6, dmg: 1 },
  },
  bloom: {
    id: 'bloom', name: 'Dewbloom Pipo', tier: 1, branch: 'bloom', badgeClass: 'crimson',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#ff96c5', shade: '#cc4b89', hi: '#ffe8f3', accent: '#ffe14d', eye: '#291020',
    desc: 'Blossoming sakura island spirit! Bouncy, joyful, and bursts with spring petals.',
    powerSummary: 'Nectar Pop [K/X]: Spring-burst pops Pipo skyward in sakura petals! Passive: Double Jump.',
    abilities: ab({ maxJumps: 2, nectarPop: true, dewMagnet: true }),
    bonuses: { hp: 1, speed: 8, jump: 8, dmg: 1 },
  },
  tide: {
    id: 'tide', name: 'Ripple Pipo', tier: 1, branch: 'water', badgeClass: 'cyan',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#33b8ff', shade: '#125ea8', hi: '#ccf2ff', accent: '#6effe8', eye: '#081b38',
    desc: 'Pure ocean-spring blob with glossy bubble-fins! Rolls crashing surf waves.',
    powerSummary: 'Aqua Wave [K/X]: Rolling seafoam wave pushes foes & crates, splashes switches & boosts Pipo!',
    abilities: ab({ aquaWave: true, dewMagnet: true }),
    bonuses: { hp: 1, speed: 12, jump: 6, dmg: 1 },
  },
  gale: {
    id: 'gale', name: 'Zephyr Pipo', tier: 1, branch: 'wind', badgeClass: 'emerald',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#d4fff0', shade: '#4db89c', hi: '#ffffff', accent: '#8cf2ff', eye: '#102924',
    desc: 'Airy sky-breeze sprite with swirling cloud curls! Effortless aerial grace.',
    powerSummary: 'Updraft Gust [K/X]: A fan of wind cuts through every foe ahead and slows them, while the updraft lifts Pipo skyward & blows away enemy shots! Passive: Double Jump.',
    abilities: ab({ maxJumps: 2, glide: true, galeGust: true }),
    bonuses: { hp: 0, speed: 14, jump: 10, dmg: 1 },
  },
  ember: {
    id: 'ember', name: 'Cinder Pipo', tier: 1, branch: 'flame', badgeClass: 'crimson',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#ff8547', shade: '#b83228', hi: '#fff0b8', accent: '#ffe14d', eye: '#240b08',
    desc: 'Crackling campfire-spark blob! Fiery, daring, and packed with explosive punch.',
    powerSummary: 'Comet Dash [K/X]: Blazing fire-dash charges Conduits & scatters 3 bouncing flame embers!',
    abilities: ab({ cometDash: true }),
    bonuses: { hp: 1, speed: 12, jump: 6, dmg: 2 },
  },
  holy: {
    id: 'holy', name: 'Halo Pipo', tier: 1, branch: 'holy', badgeClass: 'gold',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#fff6d6', shade: '#d4a644', hi: '#ffffff', accent: '#ffe570', eye: '#36240c',
    desc: 'Blessed with pure Dawnlight and a floating golden halo! Calls down radiant sunbeams.',
    powerSummary: 'Radiant Smite [K/X]: Calls a golden Sunbeam Pillar down onto foes ahead & restores +8 EN!',
    abilities: ab({ maxJumps: 2, glide: true, holySmite: true }),
    bonuses: { hp: 1, speed: 10, jump: 8, dmg: 2 },
  },
  shadow: {
    id: 'shadow', name: 'Imp Pipo', tier: 1, branch: 'shadow', badgeClass: 'violet',
    parents: ['droplet'], costShards: 4, reqLevel: 2,
    body: '#592978', shade: '#240a38', hi: '#c98aff', accent: '#ff3868', eye: '#ffe04d',
    desc: 'Mischievous Eclipse-touched blob with curved imp horns! Forces Vex to become Dawn’s hero!',
    powerSummary: 'Shadow Rend [K/X]: Phantom claw-dash slices foes & Phantom Walls, launching a void scythe!',
    abilities: ab({ shadowRend: true, phaseBlink: true }),
    bonuses: { hp: 0, speed: 14, jump: 8, dmg: 2 },
  },

  // ======================== TIER 2 (20 MASTERY & HYBRIDS) ========================
  storm_sovereign: {
    id: 'storm_sovereign', name: 'Storm Sovereign', tier: 2, branch: 'volt', badgeClass: 'gold',
    parents: ['spark'], costShards: 7, reqLevel: 4,
    body: '#48c6ff', shade: '#1a5ec4', hi: '#e6fbff', accent: '#ffe14d', eye: '#0d1430',
    desc: 'Pure Volt Mastery. Commands thunder dashes and chain-lightning bolts.',
    powerSummary: 'Volt Dash [K/X] + Arc Bolt [L/C]: Fires lightning bolts that zap distant Conduits & bosses!',
    abilities: ab({ maxJumps: 2, voltDash: true, airDash: true, arcBolt: true }),
    bonuses: { hp: 1, speed: 18, jump: 8, dmg: 2 },
  },
  plasma_wisp: {
    id: 'plasma_wisp', name: 'Plasma Wisp', tier: 2, branch: 'volt', badgeClass: 'violet',
    parents: ['spark', 'wisp'], costShards: 7, reqLevel: 4,
    body: '#7cf2ff', shade: '#7c3aed', hi: '#ffffff', accent: '#ff6be6', eye: '#160d2e',
    desc: 'Volt + Astral Hybrid. Crackles through barriers as living star-lightning.',
    powerSummary: 'Phase Volt Dash [K/X] (passes Phantom Walls!) + Double Jump/Glide + Starlight Nova [L/C]!',
    abilities: ab({ maxJumps: 2, glide: true, voltDash: true, airDash: true, phaseBlink: true, starNova: true }),
    bonuses: { hp: 1, speed: 16, jump: 10, dmg: 2 },
  },
  titan_golem: {
    id: 'titan_golem', name: 'Titan Golem', tier: 2, branch: 'terra', badgeClass: 'emerald',
    parents: ['bramble'], costShards: 7, reqLevel: 4,
    body: '#8b96ab', shade: '#3c4559', hi: '#e8effa', accent: '#ffd452', eye: '#17110b',
    desc: 'Pure Rock Mastery. Armored crystal-granite juggernaut with seismic force.',
    powerSummary: 'Seismic Quake Slam [K/X] + Aegis Shell [L/C] (crystal shield that reflects projectiles)!',
    abilities: ab({ wallCling: true, crystalSlam: true, quakeSlam: true, aegisShell: true, regen: true }),
    bonuses: { hp: 3, speed: 6, jump: 6, dmg: 3 },
  },
  magma_bramble: {
    id: 'magma_bramble', name: 'Magma Crag', tier: 2, branch: 'terra', badgeClass: 'crimson',
    parents: ['bramble', 'ember'], costShards: 7, reqLevel: 4,
    body: '#b85a46', shade: '#592024', hi: '#ffe3a8', accent: '#ff9638', eye: '#1c0b0e',
    desc: 'Rock + Flame Hybrid. Superheated basalt core with explosive slams and dashes.',
    powerSummary: 'Quake Slam [K/X] + Comet Dash [L/C] (charges Conduits & pierces foes)!',
    abilities: ab({ wallCling: true, crystalSlam: true, quakeSlam: true, cometDash: true }),
    bonuses: { hp: 2, speed: 12, jump: 8, dmg: 3 },
  },
  astral_phantom: {
    id: 'astral_phantom', name: 'Astral Phantom', tier: 2, branch: 'astral', badgeClass: 'violet',
    parents: ['wisp'], costShards: 7, reqLevel: 4,
    body: '#9b72ff', shade: '#462199', hi: '#e8dcff', accent: '#5ef2ff', eye: '#0e0721',
    desc: 'Pure Astral Mastery. Sovereign of constellations who dances past hazards.',
    powerSummary: 'Double Jump & Glide + Phase Blink [K/X] + Starlight Nova [L/C] (homing star motes)!',
    abilities: ab({ maxJumps: 2, glide: true, phaseBlink: true, starNova: true }),
    bonuses: { hp: 1, speed: 14, jump: 10, dmg: 2 },
  },
  celestial_bloom: {
    id: 'celestial_bloom', name: 'Celestial Bloom', tier: 2, branch: 'astral', badgeClass: 'crimson',
    parents: ['wisp', 'bloom'], costShards: 7, reqLevel: 4,
    body: '#ff8cd9', shade: '#9c2d7c', hi: '#ffe6f7', accent: '#59f2a6', eye: '#210b1c',
    desc: 'Astral + Bloom Hybrid. Star-lotus sprite with healing blossoms and blinking grace.',
    powerSummary: 'Double Jump & Phase Blink [K/X] + Sunburst Bloom [L/C] (Heal + homing stars!).',
    abilities: ab({ maxJumps: 2, glide: true, phaseBlink: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 12, jump: 10, dmg: 2 },
  },
  glacier_monarch: {
    id: 'glacier_monarch', name: 'Glacier Monarch', tier: 2, branch: 'frost', badgeClass: 'cyan',
    parents: ['frost'], costShards: 7, reqLevel: 4,
    body: '#6ce6ff', shade: '#1e6fa8', hi: '#ffffff', accent: '#a8d8ff', eye: '#0c1c36',
    desc: 'Pure Frost Mastery. Surrounds Pipo with spinning crystalline snowflake rings!',
    powerSummary: 'Cryo Lance [K/X] + Frost Orbit [L/C]: Unleashes a freezing crystal blizzard burst!',
    abilities: ab({ maxJumps: 2, cryoLance: true, blizzardRing: true }),
    bonuses: { hp: 2, speed: 14, jump: 8, dmg: 3 },
  },
  aurora_surge: {
    id: 'aurora_surge', name: 'Aurora Surge', tier: 2, branch: 'frost', badgeClass: 'violet',
    parents: ['frost', 'spark'], costShards: 7, reqLevel: 4,
    body: '#5effd8', shade: '#2c68c4', hi: '#f2ffff', accent: '#ff70e0', eye: '#111636',
    desc: 'Frost + Volt Hybrid. Rides shimmering northern lights across the floating isles.',
    powerSummary: 'Volt Dash [K/X] + Cryo Lance [L/C] + Double Jump & Glide!',
    abilities: ab({ maxJumps: 2, glide: true, voltDash: true, airDash: true, cryoLance: true }),
    bonuses: { hp: 1, speed: 18, jump: 10, dmg: 2 },
  },
  flora_empress: {
    id: 'flora_empress', name: 'Flora Empress', tier: 2, branch: 'bloom', badgeClass: 'crimson',
    parents: ['bloom'], costShards: 7, reqLevel: 4,
    body: '#ff7eb8', shade: '#b52b6f', hi: '#fff0f7', accent: '#6effb0', eye: '#260c1d',
    desc: 'Pure Bloom Mastery. Radiant blossom guardian who heals and rains star-pollen.',
    powerSummary: 'Nectar Pop [K/X] + Sunburst Bloom [L/C] (Restores +1 HP & 5 homing stars!) + Wide Magnet.',
    abilities: ab({ maxJumps: 2, glide: true, nectarPop: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 12, jump: 10, dmg: 2 },
  },
  thornweaver: {
    id: 'thornweaver', name: 'Crystal Flora', tier: 2, branch: 'bloom', badgeClass: 'emerald',
    parents: ['bloom', 'bramble'], costShards: 7, reqLevel: 4,
    body: '#48d984', shade: '#1c6e4b', hi: '#d4ffe6', accent: '#ff66a6', eye: '#1a0c14',
    desc: 'Bloom + Rock Hybrid. Geode-blossom powerhouse combining slams and nectar pops.',
    powerSummary: 'Quake Slam [K/X] + Nectar Pop [L/C] + Wide Dew Magnet!',
    abilities: ab({ maxJumps: 2, wallCling: true, crystalSlam: true, quakeSlam: true, nectarPop: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 10, jump: 8, dmg: 3 },
  },
  tidecaller: {
    id: 'tidecaller', name: 'Tidecaller', tier: 2, branch: 'water', badgeClass: 'cyan',
    parents: ['tide'], costShards: 7, reqLevel: 4,
    body: '#22a6ff', shade: '#0e478c', hi: '#d6f5ff', accent: '#5effea', eye: '#081730',
    desc: 'Pure Water Mastery. Rolls crashing surf waves and bouncy ocean bubble fountains!',
    powerSummary: 'Aqua Wave [K/X] + Bubble Surge [L/C]: Fires 6 bouncy ocean orbs across the arena!',
    abilities: ab({ maxJumps: 2, aquaWave: true, maelstrom: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 16, jump: 8, dmg: 2 },
  },
  coral_reef: {
    id: 'coral_reef', name: 'Coral Reef', tier: 2, branch: 'water', badgeClass: 'crimson',
    parents: ['tide', 'bloom'], costShards: 7, reqLevel: 4,
    body: '#ff8a80', shade: '#1c6ea8', hi: '#fff0eb', accent: '#5effd8', eye: '#141730',
    desc: 'Water + Bloom Hybrid. Vibrant coral-garden spirit uniting healing petals and waves.',
    powerSummary: 'Aqua Wave [K/X] + Sunburst Bloom [L/C] (Heal + homing stars!) + Dew Magnet!',
    abilities: ab({ maxJumps: 2, aquaWave: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 14, jump: 8, dmg: 2 },
  },
  sky_dancer: {
    id: 'sky_dancer', name: 'Sky Dancer', tier: 2, branch: 'wind', badgeClass: 'emerald',
    parents: ['gale'], costShards: 7, reqLevel: 4,
    body: '#c4fff2', shade: '#2f9982', hi: '#ffffff', accent: '#ffd452', eye: '#0e2421',
    desc: 'Pure Wind Mastery. Dances on thermals and hurls razor gale-sickles!',
    powerSummary: 'Updraft Gust [K/X] + Tempest [L/C]: Cyclones circle Pipo for 3.6s, cutting everything they touch again and again!',
    abilities: ab({ maxJumps: 2, glide: true, galeGust: true, tempestBlades: true }),
    bonuses: { hp: 1, speed: 18, jump: 12, dmg: 2 },
  },
  stormwing: {
    id: 'stormwing', name: 'Stormwing', tier: 2, branch: 'wind', badgeClass: 'gold',
    parents: ['gale', 'spark'], costShards: 7, reqLevel: 4,
    body: '#8cf2d8', shade: '#2a61b8', hi: '#ffffff', accent: '#ffe14d', eye: '#0e172e',
    desc: 'Wind + Volt Hybrid. Swoops across thunderclouds firing arcs of lightning!',
    powerSummary: 'Updraft Gust [K/X] + Arc Bolt [L/C] (zaps Conduits & bosses!) + Glide!',
    abilities: ab({ maxJumps: 2, glide: true, galeGust: true, arcBolt: true }),
    bonuses: { hp: 1, speed: 18, jump: 10, dmg: 2 },
  },
  pyro_knight: {
    id: 'pyro_knight', name: 'Pyro Knight', tier: 2, branch: 'flame', badgeClass: 'crimson',
    parents: ['ember'], costShards: 7, reqLevel: 4,
    body: '#ff6b3d', shade: '#991b22', hi: '#fff0ad', accent: '#ffd452', eye: '#1f0808',
    desc: 'Pure Flame Mastery. Blazing comet-fighter who rains exploding volcanic meteors!',
    powerSummary: 'Comet Dash [K/X] + Meteor Flare [L/C]: Lobs 5 blazing fireballs around Pipo!',
    abilities: ab({ maxJumps: 2, cometDash: true, solarFlare: true }),
    bonuses: { hp: 2, speed: 16, jump: 8, dmg: 3 },
  },
  frost_tide: {
    id: 'frost_tide', name: 'Glacier Tide', tier: 2, branch: 'water', badgeClass: 'cyan',
    parents: ['tide', 'frost'], costShards: 7, reqLevel: 4,
    body: '#5ce8ff', shade: '#17549e', hi: '#ffffff', accent: '#c4f7ff', eye: '#0a1936',
    desc: 'Water + Frost Hybrid. Freezing ocean currents that chill and crush enemies!',
    powerSummary: 'Aqua Wave [K/X] + Blizzard Ring [L/C] (6 freezing crystals!) + Double Jump.',
    abilities: ab({ maxJumps: 2, aquaWave: true, blizzardRing: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 14, jump: 8, dmg: 3 },
  },
  seraph_pipo: {
    id: 'seraph_pipo', name: 'Seraph Pipo', tier: 2, branch: 'holy', badgeClass: 'gold',
    parents: ['holy'], costShards: 7, reqLevel: 4,
    body: '#fff9e6', shade: '#d49e35', hi: '#ffffff', accent: '#7cf5ff', eye: '#2e1d08',
    desc: 'Pure Holy Mastery. Winged dawn-angel radiating healing light and reflective grace!',
    powerSummary: 'Radiant Smite [K/X] + Sanctuary Wave [L/C]: Golden burst blasts foes & heals +1 HP!',
    abilities: ab({ maxJumps: 2, glide: true, holySmite: true, sanctuaryWave: true, regen: true }),
    bonuses: { hp: 2, speed: 14, jump: 10, dmg: 3 },
  },
  dawn_paladin: {
    id: 'dawn_paladin', name: 'Dawn Paladin', tier: 2, branch: 'holy', badgeClass: 'gold',
    parents: ['holy', 'bramble'], costShards: 7, reqLevel: 4,
    body: '#f2e4c4', shade: '#7a6c58', hi: '#ffffff', accent: '#ffd452', eye: '#261b0b',
    desc: 'Holy + Rock Hybrid. Armored radiant sentinel crushing darkness with golden quakes!',
    powerSummary: 'Quake Slam [K/X] + Sanctuary Wave [L/C] (Reflect + Heal!) + Armor!',
    abilities: ab({ maxJumps: 2, wallCling: true, crystalSlam: true, quakeSlam: true, sanctuaryWave: true, regen: true }),
    bonuses: { hp: 3, speed: 10, jump: 8, dmg: 3 },
  },
  dread_lord: {
    id: 'dread_lord', name: 'Dread Lord', tier: 2, branch: 'shadow', badgeClass: 'violet',
    parents: ['shadow'], costShards: 7, reqLevel: 4,
    body: '#4b1f6e', shade: '#180629', hi: '#ba78ff', accent: '#ff2e63', eye: '#ffe14d',
    desc: 'Pure Shadow Mastery. Tears open void rifts firing homing shadow-scythes!',
    powerSummary: 'Shadow Rend [K/X] + Abyssal Rift [L/C]: Fires a flurry of 5 homing void-scythes!',
    abilities: ab({ maxJumps: 2, glide: true, shadowRend: true, phaseBlink: true, abyssalRift: true }),
    bonuses: { hp: 1, speed: 18, jump: 10, dmg: 3 },
  },
  hellfire_imp: {
    id: 'hellfire_imp', name: 'Hellfire Imp', tier: 2, branch: 'shadow', badgeClass: 'crimson',
    parents: ['shadow', 'ember'], costShards: 7, reqLevel: 4,
    body: '#6e1d3a', shade: '#240512', hi: '#ff8a66', accent: '#ff5233', eye: '#ffe85c',
    desc: 'Shadow + Flame Hybrid. Cackling demon-ember tearing through islands in hellfire!',
    powerSummary: 'Shadow Rend [K/X] (Phases walls!) + Solar Flare [L/C] (6 blazing fireballs!)',
    abilities: ab({ maxJumps: 2, shadowRend: true, phaseBlink: true, solarFlare: true }),
    bonuses: { hp: 2, speed: 16, jump: 8, dmg: 4 },
  },

  // ======================== TIER 3 (13 ASCENDED SOVEREIGNS & FUSIONS) ========================
  thunder_emperor: {
    id: 'thunder_emperor', name: 'Thunder Emperor', tier: 3, branch: 'volt', badgeClass: 'gold',
    parents: ['storm_sovereign', 'plasma_wisp', 'stormwing'], costShards: 9, reqLevel: 6,
    body: '#ffe966', shade: '#2466e0', hi: '#ffffff', accent: '#5ef2ff', eye: '#0c122e',
    desc: 'Tier 3 Volt Sovereign. Living lightning crowned in golden plasma.',
    powerSummary: 'Phase Volt Dash [K/X] + Triple Arc Bolt [L/C] (3-way storm volley!) + Double Jump & Glide.',
    abilities: ab({ maxJumps: 2, glide: true, voltDash: true, airDash: true, phaseBlink: true, arcBolt: true, tripleBolt: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 18, jump: 10, dmg: 3 },
  },
  world_titan: {
    id: 'world_titan', name: 'World Titan', tier: 3, branch: 'terra', badgeClass: 'emerald',
    parents: ['titan_golem', 'magma_bramble'], costShards: 9, reqLevel: 6,
    body: '#75859e', shade: '#2c3547', hi: '#e6f0ff', accent: '#ffba38', eye: '#140c06',
    desc: 'Tier 3 Rock Sovereign. An unbreakable living granite citadel crowned in gold.',
    powerSummary: 'Mega Quake Slam [K/X] + Reflective Aegis Shell [L/C] + Double Jump & Regen!',
    abilities: ab({ maxJumps: 2, wallCling: true, crystalSlam: true, quakeSlam: true, aegisShell: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 10, jump: 8, dmg: 4 },
  },
  cosmic_sovereign: {
    id: 'cosmic_sovereign', name: 'Cosmic Sovereign', tier: 3, branch: 'astral', badgeClass: 'violet',
    parents: ['astral_phantom', 'celestial_bloom', 'plasma_wisp'], costShards: 9, reqLevel: 6,
    body: '#b48cff', shade: '#361480', hi: '#ffffff', accent: '#ffd452', eye: '#0b051c',
    desc: 'Tier 3 Astral Sovereign. Commands constellations in weightless grace.',
    powerSummary: 'Double Jump & Glide + Phase Blink [K/X] + 5-Star Astral Nova [L/C] + Regen!',
    abilities: ab({ maxJumps: 2, glide: true, phaseBlink: true, starNova: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 16, jump: 10, dmg: 3 },
  },
  frost_seraph: {
    id: 'frost_seraph', name: 'Frost Seraph', tier: 3, branch: 'frost', badgeClass: 'cyan',
    parents: ['glacier_monarch', 'aurora_surge', 'frost_tide'], costShards: 9, reqLevel: 6,
    body: '#9cf7ff', shade: '#1f64b5', hi: '#ffffff', accent: '#ff9ce6', eye: '#0b1936',
    desc: 'Tier 3 Frost Sovereign. Diamond-winged ruler of the northern aurora.',
    powerSummary: 'Aurora Volt Dash [K/X] + 8-Crystal Blizzard Nova [L/C] + Double Jump & Glide!',
    abilities: ab({ maxJumps: 2, glide: true, voltDash: true, airDash: true, cryoLance: true, blizzardRing: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 18, jump: 10, dmg: 3 },
  },
  primordial_garden: {
    id: 'primordial_garden', name: 'Primordial Garden', tier: 3, branch: 'bloom', badgeClass: 'crimson',
    parents: ['flora_empress', 'thornweaver', 'coral_reef'], costShards: 9, reqLevel: 6,
    body: '#ff8cd9', shade: '#9e266d', hi: '#fff5fb', accent: '#5effb4', eye: '#210a1a',
    desc: 'Tier 3 Bloom Sovereign. Living spring incarnate surrounded by glowing petals.',
    powerSummary: 'Petal Quake Slam [K/X] + Sunburst Bloom [L/C] (Heal + 5 stars!) + Regen!',
    abilities: ab({ maxJumps: 2, glide: true, wallCling: true, crystalSlam: true, quakeSlam: true, nectarPop: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 14, jump: 10, dmg: 3 },
  },
  abyssal_leviathan: {
    id: 'abyssal_leviathan', name: 'Abyssal Leviathan', tier: 3, branch: 'water', badgeClass: 'cyan',
    parents: ['tidecaller', 'coral_reef', 'frost_tide'], costShards: 9, reqLevel: 6,
    body: '#1c96f5', shade: '#0a2f70', hi: '#ccf7ff', accent: '#5effd8', eye: '#061329',
    desc: 'Tier 3 Water Sovereign. Deep-sea dragon-blob commanding crashing maelstroms!',
    powerSummary: 'Aqua Wave [K/X] + 8-Orb Maelstrom [L/C] + Double Jump & Passive Regen!',
    abilities: ab({ maxJumps: 2, aquaWave: true, maelstrom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 16, jump: 10, dmg: 4 },
  },
  cyclone_archon: {
    id: 'cyclone_archon', name: 'Cyclone Archon', tier: 3, branch: 'wind', badgeClass: 'emerald',
    parents: ['sky_dancer', 'stormwing', 'astral_phantom'], costShards: 9, reqLevel: 6,
    body: '#b8ffea', shade: '#247d78', hi: '#ffffff', accent: '#ffd452', eye: '#0c2120',
    desc: 'Tier 3 Wind Sovereign. Master of sky currents and razor wind-sickles!',
    powerSummary: 'Updraft Gust [K/X] + Tempest [L/C]: a storm that circles Pipo + Double Jump & Extended Glide!',
    abilities: ab({ maxJumps: 2, glide: true, galeGust: true, tempestBlades: true, dewMagnet: true }),
    bonuses: { hp: 2, speed: 20, jump: 12, dmg: 3 },
  },
  phoenix_nova: {
    id: 'phoenix_nova', name: 'Phoenix Nova', tier: 3, branch: 'flame', badgeClass: 'crimson',
    parents: ['pyro_knight', 'magma_bramble', 'flora_empress'], costShards: 9, reqLevel: 6,
    body: '#ff7040', shade: '#8f1928', hi: '#fff3b8', accent: '#ffd452', eye: '#1f070a',
    desc: 'Tier 3 Flame Sovereign. Winged firebird-blob reborn in radiant golden embers!',
    powerSummary: 'Comet Dash [K/X] + 8-Fireball Solar Flare [L/C] + Double Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 2, glide: true, cometDash: true, solarFlare: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 18, jump: 10, dmg: 4 },
  },
  glacial_lotus: {
    id: 'glacial_lotus', name: 'Glacial Lotus', tier: 3, branch: 'frost', badgeClass: 'cyan',
    parents: ['glacier_monarch', 'aurora_surge', 'flora_empress', 'celestial_bloom'], costShards: 9, reqLevel: 6,
    body: '#a3f7ff', shade: '#b53a8a', hi: '#ffffff', accent: '#ff96d5', eye: '#181036',
    desc: 'Cross-Branch Frost + Bloom Fusion! Frozen sakura petals that heal and shatter foes.',
    powerSummary: 'Cryo Lance [K/X] + Sunburst Bloom [L/C] (Heal + 5 homing stars!) + Regen!',
    abilities: ab({ maxJumps: 2, glide: true, cryoLance: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 16, jump: 10, dmg: 3 },
  },
  magma_tempest: {
    id: 'magma_tempest', name: 'Magma Tempest', tier: 3, branch: 'terra', badgeClass: 'crimson',
    parents: ['storm_sovereign', 'magma_bramble', 'titan_golem', 'pyro_knight'], costShards: 9, reqLevel: 6,
    body: '#ff8547', shade: '#9e1c2b', hi: '#fff0b8', accent: '#ffe14d', eye: '#1c0a0d',
    desc: 'Cross-Branch Volt + Rock + Flame Fusion! Thunder-forged volcanic juggernaut.',
    powerSummary: 'Seismic Quake Slam [K/X] + Triple Arc Bolt [L/C] (3-way storm volley!) + Regen!',
    abilities: ab({ maxJumps: 2, wallCling: true, crystalSlam: true, quakeSlam: true, arcBolt: true, tripleBolt: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 14, jump: 8, dmg: 4 },
  },
  eclipse_aurora: {
    id: 'eclipse_aurora', name: 'Eclipse Aurora', tier: 3, branch: 'astral', badgeClass: 'violet',
    parents: ['astral_phantom', 'plasma_wisp', 'aurora_surge', 'sky_dancer'], costShards: 9, reqLevel: 6,
    body: '#7ae8ff', shade: '#481c9e', hi: '#ffffff', accent: '#ff70e0', eye: '#0f0826',
    desc: 'Cross-Branch Astral + Frost + Wind Fusion! Shimmers through walls and rains frost starlight.',
    powerSummary: 'Phase Frost Dash [K/X] (passes Phantom Walls!) + Blizzard Nova [L/C] + Glide!',
    abilities: ab({ maxJumps: 2, glide: true, voltDash: true, airDash: true, phaseBlink: true, blizzardRing: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 16, jump: 10, dmg: 3 },
  },
  archangel_pipo: {
    id: 'archangel_pipo', name: 'Archangel Pipo', tier: 3, branch: 'holy', badgeClass: 'gold',
    parents: ['seraph_pipo', 'dawn_paladin', 'celestial_bloom', 'flora_empress'], costShards: 9, reqLevel: 6,
    body: '#fffbe8', shade: '#cf962b', hi: '#ffffff', accent: '#6ef7ff', eye: '#291a06',
    desc: 'Tier 3 Holy Sovereign. Four-winged Dawn Guardian wrapped in luminous gold!',
    powerSummary: 'Radiant Smite [K/X] + Sanctuary Wave [L/C] (Reflect + Heal!) + Double Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 2, glide: true, holySmite: true, sanctuaryWave: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 16, jump: 10, dmg: 4 },
  },
  eclipse_overlord: {
    id: 'eclipse_overlord', name: 'Eclipse Overlord', tier: 3, branch: 'shadow', badgeClass: 'violet',
    parents: ['dread_lord', 'hellfire_imp', 'astral_phantom', 'pyro_knight'], costShards: 9, reqLevel: 6,
    body: '#3e1463', shade: '#120421', hi: '#c880ff', accent: '#ff2b5e', eye: '#ffe64d',
    desc: 'Tier 3 Shadow Sovereign. Crowned dark ruler whose void claws tear through reality!',
    powerSummary: 'Shadow Rend [K/X] + 5-Scythe Abyssal Rift [L/C] + Double Jump, Glide & Phantom Phase!',
    abilities: ab({ maxJumps: 2, glide: true, shadowRend: true, phaseBlink: true, abyssalRift: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 18, jump: 10, dmg: 5 },
  },

  // ======================== TIER 4 (10 RADIANT PARAGONS) ========================
  astral_tempest: {
    id: 'astral_tempest', name: 'Astral Tempest', tier: 4, branch: 'volt', badgeClass: 'gold',
    parents: ['thunder_emperor', 'magma_tempest', 'cyclone_archon'], costShards: 10, reqLevel: 8,
    body: '#fff078', shade: '#3c4be0', hi: '#ffffff', accent: '#6cf5ff', eye: '#0c102e',
    desc: 'Tier 4 Volt Paragon. Woven from stormlight and constellations.',
    powerSummary: 'Phase Volt Dash [K/X] + Triple Arc Bolt [L/C] + Triple Jump!',
    abilities: ab({ maxJumps: 3, glide: true, voltDash: true, airDash: true, phaseBlink: true, arcBolt: true, tripleBolt: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 20, jump: 11, dmg: 4 },
  },
  emerald_colossus: {
    id: 'emerald_colossus', name: 'Obsidian Colossus', tier: 4, branch: 'terra', badgeClass: 'emerald',
    parents: ['world_titan', 'magma_tempest', 'abyssal_leviathan'], costShards: 10, reqLevel: 8,
    body: '#889ec2', shade: '#2c3852', hi: '#eef5ff', accent: '#ffd452', eye: '#140c06',
    desc: 'Tier 4 Rock Paragon. Crowned in runic quartz crystals with seismic mastery.',
    powerSummary: 'Mega Quake Slam [K/X] + Reflective Aegis Shell [L/C] + Regen!',
    abilities: ab({ maxJumps: 2, wallCling: true, crystalSlam: true, quakeSlam: true, aegisShell: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 12, jump: 9, dmg: 5 },
  },
  nebula_seraph: {
    id: 'nebula_seraph', name: 'Nebula Seraph', tier: 4, branch: 'astral', badgeClass: 'violet',
    parents: ['cosmic_sovereign', 'eclipse_aurora', 'cyclone_archon'], costShards: 10, reqLevel: 8,
    body: '#c79eff', shade: '#43199e', hi: '#ffffff', accent: '#ffd452', eye: '#0c0521',
    desc: 'Tier 4 Astral Paragon. Angelic star-blob drifting across galaxies.',
    powerSummary: 'Phase Blink [K/X] + 5-Star Astral Nova [L/C] + Triple Jump & Glide!',
    abilities: ab({ maxJumps: 3, glide: true, phaseBlink: true, starNova: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 18, jump: 11, dmg: 4 },
  },
  borealis_crown: {
    id: 'borealis_crown', name: 'Borealis Crown', tier: 4, branch: 'frost', badgeClass: 'cyan',
    parents: ['frost_seraph', 'glacial_lotus', 'eclipse_aurora'], costShards: 10, reqLevel: 8,
    body: '#9efaff', shade: '#2466bf', hi: '#ffffff', accent: '#ff96eb', eye: '#0b1838',
    desc: 'Tier 4 Frost Paragon. Shimmers with northern-lights wings and diamond frost.',
    powerSummary: 'Aurora Frost Dash [K/X] + 8-Crystal Blizzard Nova [L/C] + Triple Jump!',
    abilities: ab({ maxJumps: 3, glide: true, voltDash: true, airDash: true, cryoLance: true, blizzardRing: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 20, jump: 11, dmg: 4 },
  },
  sakura_sovereign: {
    id: 'sakura_sovereign', name: 'Sakura Sovereign', tier: 4, branch: 'bloom', badgeClass: 'crimson',
    parents: ['primordial_garden', 'glacial_lotus', 'phoenix_nova'], costShards: 10, reqLevel: 8,
    body: '#ff96d5', shade: '#a62674', hi: '#fff5fb', accent: '#6effb8', eye: '#210a1a',
    desc: 'Tier 4 Bloom Paragon. Surrounded by luminous spring petals and butterflies.',
    powerSummary: 'Petal Quake Slam [K/X] + Sunburst Bloom [L/C] (Heal + 5 stars!) + Triple Jump!',
    abilities: ab({ maxJumps: 3, glide: true, wallCling: true, crystalSlam: true, quakeSlam: true, nectarPop: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 16, jump: 11, dmg: 4 },
  },
  oceanic_monarch: {
    id: 'oceanic_monarch', name: 'Oceanic Monarch', tier: 4, branch: 'water', badgeClass: 'cyan',
    parents: ['abyssal_leviathan', 'frost_seraph', 'primordial_garden'], costShards: 10, reqLevel: 8,
    body: '#2ec4ff', shade: '#0e3c8c', hi: '#e6fbff', accent: '#75ffea', eye: '#07142e',
    desc: 'Tier 4 Water Paragon. Crowned sea-sovereign wielding tidal surges and whirlpools!',
    powerSummary: 'Aqua Wave [K/X] + 8-Orb Maelstrom [L/C] + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, aquaWave: true, maelstrom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 18, jump: 11, dmg: 4 },
  },
  zephyr_seraph: {
    id: 'zephyr_seraph', name: 'Zephyr Seraph', tier: 4, branch: 'wind', badgeClass: 'emerald',
    parents: ['cyclone_archon', 'thunder_emperor', 'cosmic_sovereign'], costShards: 10, reqLevel: 8,
    body: '#d6fff4', shade: '#1f8a7a', hi: '#ffffff', accent: '#ffe14d', eye: '#0b211e',
    desc: 'Tier 4 Wind Paragon. Four-winged sky guardian commanding razor gale cyclones!',
    powerSummary: 'Updraft Gust [K/X] + Tempest [L/C]: five cyclones circle Pipo + Triple Jump & Extended Glide!',
    abilities: ab({ maxJumps: 3, glide: true, galeGust: true, tempestBlades: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 22, jump: 12, dmg: 4 },
  },
  solaris_ignis: {
    id: 'solaris_ignis', name: 'Solaris Ignis', tier: 4, branch: 'flame', badgeClass: 'crimson',
    parents: ['phoenix_nova', 'magma_tempest', 'world_titan'], costShards: 10, reqLevel: 8,
    body: '#ff7e38', shade: '#991820', hi: '#fff8c4', accent: '#ffe14d', eye: '#1c0606',
    desc: 'Tier 4 Flame Paragon. Radiant phoenix-star blazing across the Horizon!',
    powerSummary: 'Comet Dash [K/X] + 8-Fireball Solar Flare [L/C] + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, cometDash: true, solarFlare: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 20, jump: 11, dmg: 5 },
  },
  aurelia_seraph: {
    id: 'aurelia_seraph', name: 'Aurelia Seraph', tier: 4, branch: 'holy', badgeClass: 'gold',
    parents: ['archangel_pipo', 'cosmic_sovereign', 'primordial_garden'], costShards: 10, reqLevel: 8,
    body: '#fffdf0', shade: '#d49a2a', hi: '#ffffff', accent: '#80f8ff', eye: '#291a06',
    desc: 'Tier 4 Holy Paragon. Blinding dawn-seraph radiating pure sanctuary light!',
    powerSummary: 'Radiant Smite [K/X] + Sanctuary Wave [L/C] (Reflect + Heal!) + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, holySmite: true, sanctuaryWave: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 18, jump: 11, dmg: 4 },
  },
  nyx_sovereign: {
    id: 'nyx_sovereign', name: 'Nyx Sovereign', tier: 4, branch: 'shadow', badgeClass: 'violet',
    parents: ['eclipse_overlord', 'cosmic_sovereign', 'phoenix_nova'], costShards: 10, reqLevel: 8,
    body: '#331059', shade: '#0d031a', hi: '#d48cff', accent: '#ff295e', eye: '#ffea54',
    desc: 'Tier 4 Shadow Paragon. Winged Abyssal Sovereign whose dread aura makes Vex turn to Light!',
    powerSummary: 'Shadow Rend [K/X] + Abyssal Rift [L/C] + Triple Jump, Glide & Lethal Damage!',
    abilities: ab({ maxJumps: 3, glide: true, shadowRend: true, phaseBlink: true, abyssalRift: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 22, jump: 11, dmg: 6 },
  },

  // ======================== TIER 5 (8 ULTIMATE PRISM APEX FORMS) ========================
  solaris_apex: {
    id: 'solaris_apex', name: 'Solaris Apex', tier: 5, branch: 'volt', badgeClass: 'gold',
    parents: ['astral_tempest', 'solaris_ignis', 'sakura_sovereign'], costShards: 10, reqLevel: 10,
    body: '#ffe875', shade: '#d45a1e', hi: '#ffffff', accent: '#5effd8', eye: '#1a0c06',
    desc: 'Tier 5 Prism Apex! Radiant Dawn-Crown sovereign uniting Storm, Sun & Sky.',
    powerSummary: 'Phase Solar Dash [K/X] + Triple Arc Bolt [L/C] + Triple Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, wallCling: true, voltDash: true, airDash: true, phaseBlink: true, arcBolt: true, tripleBolt: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 22, jump: 12, dmg: 5 },
  },
  aetheris_apex: {
    id: 'aetheris_apex', name: 'Aetheris Apex', tier: 5, branch: 'astral', badgeClass: 'violet',
    parents: ['nebula_seraph', 'borealis_crown', 'astral_tempest'], costShards: 10, reqLevel: 10,
    body: '#b8a3ff', shade: '#2c2294', hi: '#ffffff', accent: '#7cf7ff', eye: '#08051f',
    desc: 'Tier 5 Prism Apex! Sovereign of starlight and glacial auroras.',
    powerSummary: 'Phase Frost Dash [K/X] + 5-Star Astral Nova [L/C] + Triple Jump & Glide!',
    abilities: ab({ maxJumps: 3, glide: true, voltDash: true, airDash: true, phaseBlink: true, starNova: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 22, jump: 12, dmg: 5 },
  },
  terranova_apex: {
    id: 'terranova_apex', name: 'Terranova Apex', tier: 5, branch: 'terra', badgeClass: 'emerald',
    parents: ['emerald_colossus', 'solaris_ignis', 'oceanic_monarch'], costShards: 10, reqLevel: 10,
    body: '#d9b26a', shade: '#5c4320', hi: '#fff3cf', accent: '#4dffb0', eye: '#1a0f05',
    desc: 'Tier 5 Prism Apex! A living mountain crowned in amber, unshaken by any storm!',
    powerSummary: 'World-Quake Slam [K/X] + Reflective Aegis Shell [L/C] + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, wallCling: true, crystalSlam: true, quakeSlam: true, aegisShell: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 6, speed: 16, jump: 10, dmg: 6 },
  },
  glacius_apex: {
    id: 'glacius_apex', name: 'Glacius Apex', tier: 5, branch: 'frost', badgeClass: 'cyan',
    parents: ['borealis_crown', 'oceanic_monarch', 'nebula_seraph'], costShards: 10, reqLevel: 10,
    body: '#d6fbff', shade: '#3f7fd6', hi: '#ffffff', accent: '#b48cff', eye: '#0b1838',
    desc: 'Tier 5 Prism Apex! The heart of the eternal glacier, wreathed in diamond dust!',
    powerSummary: 'Splitting Cryo Lance [K/X] + 8-Crystal Blizzard Nova [L/C] + Triple Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, airDash: true, cryoLance: true, blizzardRing: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 22, jump: 12, dmg: 5 },
  },
  gaianova_apex: {
    id: 'gaianova_apex', name: 'Gaia-Nova Apex', tier: 5, branch: 'bloom', badgeClass: 'emerald',
    parents: ['sakura_sovereign', 'emerald_colossus', 'oceanic_monarch'], costShards: 10, reqLevel: 10,
    body: '#6effc2', shade: '#8c2476', hi: '#ffffff', accent: '#ffd452', eye: '#140b21',
    desc: 'Tier 5 Prism Apex! Living heart of the Archipelago uniting Bloom, Rock & Spring.',
    powerSummary: 'Petal Quake Slam [K/X] + Sunburst Bloom [L/C] (Heal + 5 stars!) + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, wallCling: true, crystalSlam: true, quakeSlam: true, nectarPop: true, sunburstBloom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 20, jump: 12, dmg: 5 },
  },
  poseidon_apex: {
    id: 'poseidon_apex', name: 'Poseidon Apex', tier: 5, branch: 'water', badgeClass: 'cyan',
    parents: ['oceanic_monarch', 'borealis_crown', 'zephyr_seraph'], costShards: 10, reqLevel: 10,
    body: '#38d4ff', shade: '#0b2d7a', hi: '#ffffff', accent: '#75ffea', eye: '#051026',
    desc: 'Tier 5 Prism Apex! Eternal Ocean-Crown sovereign commanding seas and frost!',
    powerSummary: 'Aqua Wave [K/X] + 8-Orb Maelstrom [L/C] + Triple Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, aquaWave: true, maelstrom: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 22, jump: 12, dmg: 5 },
  },
  tempestus_apex: {
    id: 'tempestus_apex', name: 'Tempestus Apex', tier: 5, branch: 'wind', badgeClass: 'emerald',
    parents: ['zephyr_seraph', 'astral_tempest', 'nebula_seraph'], costShards: 10, reqLevel: 10,
    body: '#d8fff5', shade: '#247399', hi: '#ffffff', accent: '#ffe14d', eye: '#091b24',
    desc: 'Tier 5 Prism Apex! Sovereign of the Stratosphere uniting Wind, Lightning & Stars!',
    powerSummary: 'Updraft Gust [K/X] + Tempest [L/C]: five cyclones circle Pipo + Triple Jump, Glide & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, galeGust: true, tempestBlades: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 4, speed: 24, jump: 12, dmg: 5 },
  },
  supernova_apex: {
    id: 'supernova_apex', name: 'Supernova Apex', tier: 5, branch: 'flame', badgeClass: 'crimson',
    parents: ['solaris_ignis', 'emerald_colossus', 'sakura_sovereign'], costShards: 10, reqLevel: 10,
    body: '#ff6e42', shade: '#871124', hi: '#fff7cc', accent: '#ffd452', eye: '#1a0508',
    desc: 'Tier 5 Prism Apex! Star-forged Phoenix Titan radiating solar fire and volcanic might!',
    powerSummary: 'Comet Dash [K/X] + 8-Fireball Solar Flare [L/C] + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, wallCling: true, cometDash: true, solarFlare: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 5, speed: 22, jump: 12, dmg: 6 },
  },
  celestia_apex: {
    id: 'celestia_apex', name: 'Celestia Apex', tier: 5, branch: 'holy', badgeClass: 'gold',
    parents: ['aurelia_seraph', 'zephyr_seraph', 'solaris_ignis'], costShards: 10, reqLevel: 10,
    body: '#fffef2', shade: '#db9f24', hi: '#ffffff', accent: '#75f7ff', eye: '#291904',
    desc: 'Tier 5 Prism Apex! Six-winged Archangel of the Prism Horizon!',
    powerSummary: 'Radiant Smite [K/X] + Sanctuary Wave [L/C] (Reflect + Heal!) + Triple Jump & Regen!',
    abilities: ab({ maxJumps: 3, glide: true, wallCling: true, holySmite: true, sanctuaryWave: true, regen: true, dewMagnet: true }),
    bonuses: { hp: 6, speed: 22, jump: 12, dmg: 5 },
  },
  oblivion_apex: {
    id: 'oblivion_apex', name: 'Oblivion Apex', tier: 5, branch: 'shadow', badgeClass: 'violet',
    parents: ['nyx_sovereign', 'astral_tempest', 'solaris_ignis'], costShards: 10, reqLevel: 10,
    body: '#2a094d', shade: '#090214', hi: '#d68fff', accent: '#ff2457', eye: '#ffeb4d',
    desc: 'Tier 5 Prism Apex! Horned Sovereign of the Abyssal Horizon—feared across all six realms!',
    powerSummary: 'Shadow Rend [K/X] (Phases Walls!) + 7-Scythe Abyssal Rift [L/C] + Triple Jump & Supreme DMG!',
    abilities: ab({ maxJumps: 3, glide: true, shadowRend: true, phaseBlink: true, abyssalRift: true, dewMagnet: true }),
    bonuses: { hp: 3, speed: 20, jump: 10, dmg: 5 },
  },
};

// One tier per realm. The first evolution is cheap enough to earn by the end of the very first
// stage; after that each tier opens when its realm is reached (`unlockStage` is the first stage of
// that realm), so nobody outruns the story by hoarding and nobody is locked out by a slow start.
// Realm 6 is played at full Apex power.
export const TIER_PACING = {
  1: { reqLevel: 2, costShards: 2, unlockStage: 0, maxHp: 1, maxDmg: 1, maxSpeed: 10, maxJump: 6 },
  2: { reqLevel: 4, costShards: 8, unlockStage: 3, maxHp: 2, maxDmg: 2, maxSpeed: 14, maxJump: 8 },
  3: { reqLevel: 6, costShards: 10, unlockStage: 6, maxHp: 2, maxDmg: 2, maxSpeed: 16, maxJump: 9 },
  4: { reqLevel: 8, costShards: 10, unlockStage: 9, maxHp: 3, maxDmg: 3, maxSpeed: 18, maxJump: 10 },
  5: { reqLevel: 10, costShards: 10, unlockStage: 12, maxHp: 4, maxDmg: 4, maxSpeed: 20, maxJump: 11 },
};

for (const evo of Object.values(EVOLUTIONS)) {
  const cfg = TIER_PACING[evo.tier];
  if (!cfg) continue;
  evo.reqLevel = cfg.reqLevel;
  evo.costShards = cfg.costShards;
  evo.unlockStage = cfg.unlockStage;
  // A form bred from two paths carries a trace of the other parent's element
  const pars = (evo.parents || []).map((pid) => EVOLUTIONS[pid]).filter(Boolean);
  const cross = pars.find((par) => par.branch !== evo.branch && ELEMENTS[par.branch]);
  const inherit = pars.find((par) => par.secondary && par.secondary !== evo.branch);
  evo.secondary = cross ? cross.branch : inherit ? inherit.secondary : null;
  evo.bonuses.hp = Math.min(cfg.maxHp, Math.max(0, Math.round((evo.bonuses.hp || 0) * 0.65)));
  evo.bonuses.dmg = Math.min(cfg.maxDmg, Math.max(0, Math.round((evo.bonuses.dmg || 0) * 0.55)));
  evo.bonuses.speed = Math.min(cfg.maxSpeed, evo.bonuses.speed || 0);
  evo.bonuses.jump = Math.min(cfg.maxJump, evo.bonuses.jump || 0);
  if (evo.tier === 1) {
    evo.abilities.glide = false;
    evo.abilities.dewMagnet = false;
    evo.abilities.regen = false;
    if (evo.branch !== 'wind' && evo.branch !== 'astral' && evo.branch !== 'bloom') {
      evo.abilities.maxJumps = 1;
    }
  } else if (evo.tier === 2) {
    evo.abilities.regen = false;
    evo.abilities.maxJumps = Math.min(2, evo.abilities.maxJumps || 1);
  } else if (evo.tier === 3) {
    evo.abilities.maxJumps = Math.min(2, evo.abilities.maxJumps || 2);
  }
}

// ===== FULL 5-TIER OPPOSITE-ELEMENT VEX PROGRESSION ENGINE =====
const VEX_OPPOSITE_PATHS = {
  water: {
    oppositeElement: 'Flame', visual: 'flame', signatureAttack: 'flame_rain', signatureName: 'Solar Eruption',
    palette: { body: '#731d25', shade: '#2b070c', hi: '#ff9052', accent: '#ff6629', eye: '#ffe866' },
    tiers: [
      { name: 'Vex, Cinder Core', title: 'Opposite T1: Flame Counter', lore: 'Seeing your ocean waves, Vex swallowed volcanic prism embers to boil your tides away!' },
      { name: 'Vex, Pyre Knight', title: 'Opposite T2: Blaze Striker', lore: 'Forged in magma armor—Vex dashes across arenas in superheated steam!' },
      { name: 'Vex, Inferno Sovereign', title: 'Opposite T3: Solar Crucible', lore: 'Horizon-fed starfire turns Vex into a blazing volcano countering Leviathans!' },
      { name: 'Vex, Magma Paragon', title: 'Opposite T4: Molten Monarch', lore: 'Radiating searing fireballs and magma waves to evaporate your ocean power!' },
      { name: 'Vex, Solar Cataclysm', title: 'Opposite T5: Primordial Inferno', lore: 'A blazing supernova rival—pure primordial fire opposing your Ocean Horizon!' },
    ],
  },
  flame: {
    oppositeElement: 'Water', visual: 'water', signatureAttack: 'tidal_surge', signatureName: 'Abyssal Surge',
    palette: { body: '#123d78', shade: '#071433', hi: '#78e2ff', accent: '#33d6ff', eye: '#ffeb66' },
    tiers: [
      { name: 'Vex, Riptide Silt', title: 'Opposite T1: Water Counter', lore: 'To douse your Cinder flames, Vex condensed sky-sea tides into a pressurized shell!' },
      { name: 'Vex, Tidebreaker', title: 'Opposite T2: Abyssal Quencher', lore: 'Crashing waves and swirling vortices quench your Comet Dashes on contact!' },
      { name: 'Vex, Trench Leviathan', title: 'Opposite T3: Deep-Sea Sovereign', lore: 'Armored in abyssal sea-fins, Vex floods the floating arena with tidal surges!' },
      { name: 'Vex, Maelstrom Paragon', title: 'Opposite T4: Ocean Usurper', lore: 'Commanding relentless whirlpools, Vex turns your fiery momentum into steam!' },
      { name: 'Vex, Abyssal Deluge', title: 'Opposite T5: Primordial Ocean', lore: 'An unstoppable dark-ocean Leviathan crowned in sea-gold to extinguish your Supernova!' },
    ],
  },
  frost: {
    oppositeElement: 'Bloom', visual: 'bloom', signatureAttack: 'thorn_garden', signatureName: 'Wildroot Surge',
    palette: { body: '#1e5a3a', shade: '#0b2417', hi: '#9dffb0', accent: '#ff6fb5', eye: '#fff06a' },
    tiers: [
      { name: 'Vex, Briar Bud', title: 'Opposite T1: Bloom Counter', lore: 'Sensing your winter chill, Vex swallowed a spring seed that cracks ice wherever it roots!' },
      { name: 'Vex, Thorn Runner', title: 'Opposite T2: Thaw Bringer', lore: 'Creeping vines split your ice lances apart before they land!' },
      { name: 'Vex, Wildroot Archon', title: 'Opposite T3: Spring Sovereign', lore: 'Crowned in black roses, Vex floods the arena with overgrowth to thaw your Blizzard!' },
      { name: 'Vex, Overgrowth Paragon', title: 'Opposite T4: Jungle Crown', lore: 'Living bark armour shrugs off frostbite and blooms right through the snow!' },
      { name: 'Vex, Verdant Apex', title: 'Opposite T5: Primordial Spring', lore: 'An unstoppable wild garden grown specifically to burst the Borealis Crown!' },
    ],
  },
  wind: {
    oppositeElement: 'Terra', visual: 'terra', signatureAttack: 'gravity_crush', signatureName: 'Gravity Quake',
    palette: { body: '#4a4259', shade: '#1c1826', hi: '#a399b8', accent: '#ffb347', eye: '#ff4268' },
    tiers: [
      { name: 'Vex, Iron Crag', title: 'Opposite T1: Gravity Counter', lore: 'Unmoved by your Zephyr gusts, Vex plated themselves in heavy meteor-iron!' },
      { name: 'Vex, Gravity Bastion', title: 'Opposite T2: Stone Anchor', lore: 'Crushing rock slams pin down sky-dancers and shake the floating island!' },
      { name: 'Vex, Obsidian Monolith', title: 'Opposite T3: Living Mountain', lore: 'A towering granite-obsidian juggernaut that laughs off razor wind-blades!' },
      { name: 'Vex, Bedrock Paragon', title: 'Opposite T4: Tectonic Titan', lore: 'Heavy gravity shockwaves drag airborne rivals right out of the clouds!' },
      { name: 'Vex, Gravity Singularity', title: 'Opposite T5: Primordial Monolith', lore: 'An immovable fortress of star-stone built to ground even Tempestus Apex!' },
    ],
  },
  terra: {
    oppositeElement: 'Wind', visual: 'wind', signatureAttack: 'wind_blades', signatureName: 'Cyclone Sickles',
    palette: { body: '#245d63', shade: '#0d262b', hi: '#a8ffea', accent: '#5effd8', eye: '#ffe066' },
    tiers: [
      { name: 'Vex, Gale Wisp', title: 'Opposite T1: Wind Counter', lore: 'To dance right over your heavy Rock Slams, Vex took to the skies on sharp gale-wings!' },
      { name: 'Vex, Cyclone Wraith', title: 'Opposite T2: Sky Skirmisher', lore: 'Hovering beyond your slam radius, Vex slices granite armor with wind-sickles!' },
      { name: 'Vex, Tempest Archon', title: 'Opposite T3: Storm Sovereign', lore: 'Whipped by emerald tornadoes, Vex strikes from every angle in weightless speed!' },
      { name: 'Vex, Hurricane Paragon', title: 'Opposite T4: Stratosphere Hunter', lore: 'Razor air currents erode even the toughest Obsidian Colossus!' },
      { name: 'Vex, Maelstrom Gale', title: 'Opposite T5: Primordial Cyclone', lore: 'Untouchable lord of the upper sky—carving mountains down to dust!' },
    ],
  },
  volt: {
    oppositeElement: 'Astral', visual: 'astral', signatureAttack: 'star_fall', signatureName: 'Starfall Hush',
    palette: { body: '#2c1c66', shade: '#0e0828', hi: '#b79cff', accent: '#c79bff', eye: '#fff29e' },
    tiers: [
      { name: 'Vex, Still Star', title: 'Opposite T1: Astral Counter', lore: 'Seeing your lightning speed, Vex drank the quiet between the stars, where no spark can catch!' },
      { name: 'Vex, Orbit Stalker', title: 'Opposite T2: Storm Silencer', lore: 'Blinking between moons, Vex is never where your Volt Dash lands!' },
      { name: 'Vex, Constellation Archon', title: 'Opposite T3: Night-Sky Sovereign', lore: 'Wrapped in slow turning constellations, Vex meets Thunder Emperors with falling stars!' },
      { name: 'Vex, Nebula Paragon', title: 'Opposite T4: Cosmic Warden', lore: 'A drifting nebula swallows your thunder before it can echo!' },
      { name: 'Vex, Zodiac Apex', title: 'Opposite T5: Primordial Cosmos', lore: 'The whole patient night sky, come to outlast the Solaris storm!' },
    ],
  },
  bloom: {
    oppositeElement: 'Frost', visual: 'frost', signatureAttack: 'frost_barrage', signatureName: 'Permafrost Nova',
    palette: { body: '#244b7d', shade: '#0e1b38', hi: '#b5f3ff', accent: '#75e8ff', eye: '#ff5775' },
    tiers: [
      { name: 'Vex, Rime Shard', title: 'Opposite T1: Frost Counter', lore: 'Jealous of your spring petals, Vex froze their core into biting winter rime!' },
      { name: 'Vex, Permafrost Briar', title: 'Opposite T2: Winter Blight', lore: 'Freezing ice-fans chill your bouncy Nectar Pops and frost over the island!' },
      { name: 'Vex, Glacial Blight', title: 'Opposite T3: Eternal Winter', lore: 'Crowned in dark icicles, Vex brings a blizzard to wither your Primordial Garden!' },
      { name: 'Vex, Winter Sovereign', title: 'Opposite T4: Frost Paragon', lore: 'Razor diamond blizzards freeze blossoms mid-bloom!' },
      { name: 'Vex, Absolute Zero', title: 'Opposite T5: Primordial Winter', lore: 'A chilling glacier sovereign sworn to lock Gaia-Nova in eternal ice!' },
    ],
  },
  astral: {
    oppositeElement: 'Volt', visual: 'volt', signatureAttack: 'thunder_strike', signatureName: 'Thunderclap Cage',
    palette: { body: '#2b3160', shade: '#0f1126', hi: '#fff07a', accent: '#ffe14d', eye: '#ffffff' },
    tiers: [
      { name: 'Vex, Static Fang', title: 'Opposite T1: Volt Counter', lore: 'To catch your starlight gliding, Vex bottled a thunderhead and learned to strike first!' },
      { name: 'Vex, Storm Chaser', title: 'Opposite T2: Star-Shocker', lore: 'Crackling across the arena, Vex is already there when your Phase Blink ends!' },
      { name: 'Vex, Thunderhead Archon', title: 'Opposite T3: Tempest Sovereign', lore: 'A roaring stormfront blots out your constellations with forked lightning!' },
      { name: 'Vex, Plasma Paragon', title: 'Opposite T4: Lightning Crown', lore: 'Raw voltage matching your Triple Jump bolt-for-blink!' },
      { name: 'Vex, Voltaic Apex', title: 'Opposite T5: Primordial Storm', lore: 'The loudest storm in the sky, sworn to drown out Aetheris Apex!' },
    ],
  },
  holy: {
    oppositeElement: 'Shadow', visual: 'shadow', signatureAttack: 'void_rift', signatureName: 'Eclipse Scythes',
    palette: { body: '#300e45', shade: '#0c0214', hi: '#b84dff', accent: '#ff2957', eye: '#ffe84d' },
    tiers: [
      { name: 'Vex, Fallen Shade', title: 'Opposite T1: Shadow Counter', lore: 'Blinded by your golden halo, Vex embraced deep Eclipse darkness to rival your light!' },
      { name: 'Vex, Dread Heretic', title: 'Opposite T2: Abyssal Rival', lore: 'Horned in crimson shadow-fire, Vex answers your Sanctuary with piercing dark rifts!' },
      { name: 'Vex, Abyssal Overlord', title: 'Opposite T3: Fallen Sovereign', lore: 'Dark bat-wings unfurl as Vex challenges Archangel Pipo across the Horizon!' },
      { name: 'Vex, Nyx Calamity', title: 'Opposite T4: Night Paragon', lore: 'A terrifying storm of void-scythes opposing your Aurelia glow!' },
      { name: 'Vex, Oblivion Sovereign', title: 'Opposite T5: Primordial Abyss', lore: 'The ultimate Horned Sovereign of Shadow—locked in eternal duel with Celestia Apex!' },
    ],
  },
  shadow: {
    oppositeElement: 'Holy', visual: 'holy', signatureAttack: 'holy_beams', signatureName: 'Radiant Judgment',
    palette: { body: '#fff7db', shade: '#cc9329', hi: '#ffffff', accent: '#6ef7ff', eye: '#291a04' },
    tiers: [
      { name: 'Vex, Dawn Templar', title: 'Opposite T1: Holy Hero?!', lore: 'Shocked that YOU embraced Shadow again, Vex claimed the Prism Light to stop "evil" Pipo!' },
      { name: 'Vex, Radiant Paladin', title: 'Opposite T2: Light Champion', lore: 'Clad in shining angel-wings and a golden halo, Vex vows to purify your darkness!' },
      { name: 'Vex, Seraph Inquisitor', title: 'Opposite T3: Dawn Sovereign', lore: 'Calling down golden pillars of light, Vex fights as the unlikely hero of the Horizon!' },
      { name: 'Vex, Aurelia Paragon', title: 'Opposite T4: Radiant Seraph', lore: 'Four golden wings blaze behind Vex—determined to protect the Prism Core from Nyx Pipo!' },
      { name: 'Vex, Celestia Archon', title: 'Opposite T5: Primordial Dawn', lore: 'Six-winged Archangel of the Horizon! The roles have flipped—Dark Pipo vs. Holy Vex!' },
    ],
  },
  base: {
    oppositeElement: 'Shadow', visual: 'shadow', signatureAttack: 'void_rift', signatureName: 'Eclipse Surge',
    palette: { body: '#432c54', shade: '#1e1029', hi: '#9c66c4', accent: '#ff4268', eye: '#ffd452' },
    tiers: [
      { name: 'Vex, Eclipse Rival', title: 'Tier 1: Horizon Challenger', lore: 'Vex raced ahead into the Prism Horizon, eager for a rematch!' },
      { name: 'Vex, Eclipse Knight', title: 'Tier 2: Shadow Striker', lore: 'Empowered by Sunken Temple conduits, Vex strikes with relentless speed!' },
      { name: 'Vex, Eclipse Ascendant', title: 'Tier 3: Sky Sovereign', lore: 'Crowned in dark prism shards, Vex dominates the Nimbus Archipelago!' },
      { name: 'Vex, Eclipse Paragon', title: 'Tier 4: Citadel Usurper', lore: 'Towering with dark aura, Vex dares you to evolve further!' },
      { name: 'Vex, Eclipse Sovereign', title: 'Tier 5: Prism Challenger', lore: 'Vex awaits atop the Prism Horizon Summit!' },
    ],
  },
};

export function getVexTierForContext(pipoTier, stageIndex) {
  const stageTier = stageIndex <= 2 ? 0 : stageIndex <= 5 ? 1 : stageIndex <= 8 ? 2 : stageIndex <= 11 ? 3 : stageIndex <= 14 ? 4 : 5;
  if (stageIndex <= 2 && pipoTier === 0) return 0;
  return Math.max(1, Math.min(5, Math.max(pipoTier, stageTier)));
}

export function getVexForm(pipoEvoId, stageIndex = 0) {
  const pipo = EVOLUTIONS[pipoEvoId] || EVOLUTIONS.droplet;
  const tier = getVexTierForContext(pipo.tier, stageIndex);
  if (tier === 0) {
    return {
      id: 'vex_base', name: 'Vex, Eclipse Droplet', tier: 0,
      oppositeElement: 'Eclipse', visual: 'shadow',
      signatureAttack: 'void_rift', signatureName: 'Eclipse Bolt',
      body: '#432c54', shade: '#1e1029', hi: '#9c66c4', accent: '#ff4268', eye: '#ffd452',
      title: 'Primordial Rival',
      lore: 'Your friendly-fierce rival from the Shattered Spire! Once you evolve, Vex will counter-evolve into your exact opposite element!',
    };
  }
  const cfg = VEX_OPPOSITE_PATHS[pipo.branch] || VEX_OPPOSITE_PATHS.base;
  const td = cfg.tiers[tier - 1] || cfg.tiers[cfg.tiers.length - 1];
  return {
    id: `vex_${cfg.visual}_t${tier}`,
    name: td.name,
    tier,
    oppositeElement: cfg.oppositeElement,
    visual: cfg.visual,
    signatureAttack: cfg.signatureAttack,
    signatureName: td.signatureName || cfg.signatureName,
    body: cfg.palette.body,
    shade: cfg.palette.shade,
    hi: cfg.palette.hi,
    accent: cfg.palette.accent,
    eye: cfg.palette.eye,
    title: td.title,
    lore: td.lore,
  };
}

export function getVexRoadmap(pipoEvoId, stageIndex = 0) {
  const pipo = EVOLUTIONS[pipoEvoId] || EVOLUTIONS.droplet;
  const cfg = VEX_OPPOSITE_PATHS[pipo.branch] || VEX_OPPOSITE_PATHS.base;
  const activeTier = getVexTierForContext(pipo.tier, stageIndex);
  return {
    pipoBranch: pipo.branch,
    oppositeElement: cfg.oppositeElement,
    visual: cfg.visual,
    signatureName: cfg.signatureName,
    activeTier,
    tiers: cfg.tiers.map((t, idx) => ({
      tier: idx + 1,
      name: t.name,
      title: t.title,
      lore: t.lore,
      active: activeTier === idx + 1,
      passed: activeTier > idx + 1,
    })),
  };
}

export const UPGRADES = [
  { id: 'vitality', name: 'Dew Vitality', maxRank: 4, desc: '+1 Max Heart & +1 instant Heart heal.', perk2: 'R2: Second Wind (+0.35s invuln)', perk4: 'R4: Dew Revival (survive 1 lethal hit/stage!)', effectText: (r) => `+${r} Hearts${r >= 4 ? ' · Dew Revival ★' : r >= 2 ? ' · Second Wind' : ''}` },
  { id: 'aether', name: 'Aether Reservoir', maxRank: 4, desc: '+15 Max Energy & +15% more Energy from pickups.', perk2: 'R2: Flow State (+8 EN per Dewdrop)', perk4: 'R4: Overcharge (-15% cooldowns!)', effectText: (r) => `+${r * 15} EN / +${r * 15}% Gain${r >= 4 ? ' · Overcharge ★' : r >= 2 ? ' · Flow State' : ''}` },
  { id: 'spring', name: 'Elastic Bounce', maxRank: 4, desc: '+3% Speed & +2.5% Jump per rank.', perk2: 'R2: Spring Stomp (shockwave burst)', perk4: 'R4: Featherfoot (Crumbles last +50% longer!)', effectText: (r) => `+${r * 3}% Agi / +${(r * 2.5).toFixed(1)}% Jmp${r >= 4 ? ' · Featherfoot ★' : r >= 2 ? ' · Spring Stomp' : ''}` },
  { id: 'power', name: 'Primordial Might', maxRank: 4, desc: 'Boosts Pulse & Evolution skill damage.', perk2: 'R2: Heavy Pulse (+25% Pulse wave radius)', perk4: 'R4: Critical Spark (20% chance for 2x CRIT!)', effectText: (r) => `+${Math.ceil(r * 0.75)} Power${r >= 4 ? ' · 2x Crits ★' : r >= 2 ? ' · Heavy Pulse' : ''}` },
  { id: 'fortune', name: 'Lucky Dewdrop', maxRank: 4, desc: '+12% Bonus XP & wider Dewdrop Magnet.', perk2: 'R2: Dew Magnet (+1.5m pull)', perk4: 'R4: Aether Echo (foes drop bonus Dew!)', effectText: (r) => `+${r * 12}% XP${r >= 4 ? ' · Aether Echo ★' : r >= 2 ? ' · Dew Magnet' : ''}` },
  { id: 'ward', name: 'Catalyst Ward', maxRank: 4, desc: '-10% skill Energy cost & +0.15s invuln.', perk2: 'R2: Swift Recovery', perk4: 'R4: Counter-Pulse (taking damage blasts foes!)', effectText: (r) => `-${r * 10}% Cost${r >= 4 ? ' · Counter-Pulse ★' : ''}` },
];

export const TIER_PERKS = {
  1: [
    { id: 'swift_dew', name: 'Swift Dew', desc: '+12% ground move speed & snappier turns.' },
    { id: 'feather_glide', name: 'Feather Glide', desc: 'Hold JUMP in mid-air to float-glide gently across gaps!' },
    { id: 'sticky_grip', name: 'Prism Boost', desc: '+10% Jump height & higher bounce off spring mushrooms!' },
  ],
  2: [
    { id: 'twin_pulse', name: 'Twin Pulse', desc: 'Squish Pulse unleashes a +25% wider shockwave & extra damage.' },
    { id: 'siphon_spark', name: 'Siphon Spark', desc: 'Every Pulse or Stomp hit steals +6 bonus Energy!' },
    { id: 'bouncy_stomp', name: 'Bouncy Stomp', desc: 'Enemy stomps bounce higher & splash nearby foes!' },
  ],
  3: [
    { id: 'frostbite_chill', name: 'Frostbite Chill', desc: 'Your projectiles & slams chill enemies (45% slower for 3s).' },
    { id: 'volt_chain', name: 'Volt Chain', desc: 'Defeating an enemy arcs lightning to the nearest foe!' },
    { id: 'bloom_mend', name: 'Bloom Mend', desc: 'Collecting every 5th Dewdrop restores +1 Heart!' },
  ],
  4: [
    { id: 'mirror_shell', name: 'Mirror Shell', desc: 'Squish Pulse destroys & reflects enemy projectiles right back!' },
    { id: 'phase_step', name: 'Phase Step', desc: 'Taking damage grants +0.6s ghostly Phase invulnerability.' },
    { id: 'titan_poise', name: 'Titan Poise', desc: 'Crystal barrier absorbs 1 hit every 14 seconds!' },
  ],
  5: [
    { id: 'starlight_surge', name: 'Starlight Surge', desc: 'Every 3rd Evolution or Apex skill cast costs 0 Energy!' },
    { id: 'crown_radiance', name: 'Crown Radiance', desc: '+30% damage against Bosses & Armored Beetles!' },
    { id: 'harmonic_flow', name: 'Harmonic Flow', desc: '+35% Energy gained from all Dewdrops, Shards & hits!' },
  ],
};

// The first level comes quickly (it gates the first evolution); a player who picks up about two
// thirds of what a stage offers reaches level 10 as Realm 5 ends.
export function xpForLevel(lv) {
  return Math.floor(300 + (lv - 1) * 75);
}
