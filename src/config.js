// All gameplay tunables live here. Distances are in "meters", speeds in m/s.
export const CFG = {
  W: 360,
  H: 640,
  GROUND_Y: 455, // feet line on the track
  PLAYER_X: 90,

  SCROLL_PX_PER_M: 40, // how fast the world scrolls visually
  GAP_PX_PER_M: 4.5, // how far Dziad is drawn per meter of gap
  GAP_MAX_DRAWN: 62, // gap (m) at which Dziad hits the right screen edge

  // --- interval training: 4 fast, 4 slow, repeat ---
  FAST_SPEED: 7.2,
  SLOW_SPEED: 4.4,
  INTERVAL_M: 25, // length of ONE interval
  FAST_COUNT: 4,
  SLOW_COUNT: 4,
  LAP_M: 150, // length of one "kółko"

  // --- chase ---
  START_GAP: 55,
  DZIAD_SPEED: 5.7,
  DZIAD_FATIGUE: 0.2, // Dziad loses this fraction of speed over RACE_M
  RACE_M: 480, // nominal race length; events are scheduled relative to it
  MIN_CATCH_PROGRESS: 0.65, // can't be caught before this share of RACE_M
  EARLY_MIN_GAP: 8, // Dziad stays at least this far ahead until then
  CATCH_GAP: 1.5,

  // --- items ---
  EGGS: 3,
  EGG_MAX: 9,
  RELAY_YES_BONUS: 1, // answer TAK to the relay question: extra eggs
  RELAY_NO_PENALTY: 3, // answer NIE: lose eggs (the counter may go negative)
  EGG_PICKUP_EVERY_M: [45, 70],
  CLOUD_EVERY_M: [150, 230], // speech-cloud pickups (club member quotes)
  EGG_SLOW: 0.35, // Dziad speed multiplier while slowed
  EGG_SLOW_S: 3.2,
  SHOES_BOOST: 1.45,
  SHOES_S: 3.5,
  SHOES_EVERY_M: [70, 95],
  STUMBLE_MULT: 0.4,
  STUMBLE_S: 0.9,
  BANANA_GAP_BONUS: 0.6, // meters closer per banana

  // --- story events (share of RACE_M) ---
  LIGHTS_OUT_AT: 0.35,
  LIGHTS_ON_AT: 0.6, // lights come back
  RELAY_AT: 0.5,

  // --- player jump ---
  JUMP_V: 480,
  GRAVITY: 1500,
};
