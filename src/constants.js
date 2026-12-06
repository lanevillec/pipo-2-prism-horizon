export const CONST = {
  SAVE_KEY: 'pipo2_prism_horizon_save_v1',

  // 3D Physics (units in meters / world units, Y is up!)
  GRAVITY: 29.0,
  MAX_FALL: 22.0,
  MOVE_SPEED: 7.4,
  GROUND_ACCEL: 54.0,
  AIR_ACCEL: 30.0,
  FRICTION: 42.0,
  ICE_FRICTION: 7.5,
  JUMP_VEL: 12.2,
  BOUNCE_VEL: 17.8,
  COYOTE_TIME: 0.16,
  JUMP_BUFFER: 0.17,
  PLAYER_RADIUS: 0.52,
  PLAYER_HEIGHT: 1.05,
  // Pipo's own clock: all of his movement runs at this fraction of real time. Every jump covers
  // exactly the ground it did at 1.0 (so no stage has to be re-measured); it just takes longer,
  // which leaves time to read a landing and steer onto it.
  PLAYER_PACE: 0.86,
  // How long Pipo teeters on a ledge over a long fall before a held stick walks him off it
  EDGE_HOLD: 0.3,
  // The lock-on frame is drawn on platforms up to this size; bigger ground needs no frame
  LOCK_MAX_SIZE: 7.5,
  // Tempest: how long the cyclones circle Pipo, and how often they may cut the same target
  STORM_TIME: 3.6,
  STORM_TICK: 0.35,
  // Geysers: the whole cycle, and when in it the basin starts to rumble and then erupts. Every
  // geyser reads the same clock, so their offsets from one another never drift.
  GEYSER_PERIOD: 2.6,
  GEYSER_RUMBLE: 1.2,
  GEYSER_ERUPT: 1.8,

  // The six realms, and the summit the last stage stands on: the song that plays there, and
  // whether its islands stand in water (the others float in open sky). Its name and place on the
  // map are in MAP (src/world.js). A stage names its realm by key; so do its colours (REALM_ART in
  // pixel/palette.js), scenery (DECOR_SETS in pixel/decor.js) and backdrop (pixel/backdrop.js).
  REALMS: {
    sunpetal: { music: 'sunpetal', water: true },
    sunken: { music: 'sunken', water: true },
    glacier: { music: 'glacier', water: true },
    nimbus: { music: 'nimbus' },
    moonbloom: { music: 'moonbloom', water: true },
    citadel: { music: 'citadel' },
    summit: { music: 'boss' },
  },
};
