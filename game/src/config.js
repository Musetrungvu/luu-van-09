// LUU VAN 09: THE LAST SKYWAY - tuning, palette and missions.
// One clear job: every number the game balances on lives here.
// Palette (from the brief): ivory fuselage, dark teal wings, cyan HUD
// and checkpoints, amber sun/engine/warnings, pale blue-grey mist.

export const CFG = {
  // World scale (metres)
  worldSize: 2600,
  seaLevel: 0,
  // Flight model (metric: speed in m/s, shown as km/h; alt in metres)
  maxSpeed: 78, // m/s ~ 280 km/h at full throttle, level
  minSpeed: 20, // m/s ~ 72 km/h; below this the wing stalls
  cruiseSpeed: 48, // m/s ~ 173 km/h
  throttleAccel: 22,
  drag: 0.30,
  pitchRate: 0.7, // rad/s at full elevator
  rollRate: 1.6, // rad/s at full aileron
  yawRate: 0.4, // rad/s at full rudder
  turnCoordination: 0.6, // how much bank turns the nose
  gravity: 9.8,
  // Inertia: how fast the plane answers and settles (brief: never
  // instant 2D-style changes; releasing keys slowly returns to level).
  pitchEase: 2.6,
  rollEase: 3.4,
  levelEase: 1.1, // slow return to level when the stick is released
  // Fuel and damage
  fuelMax: 100,
  fuelBurn: 0.22, // per second at full throttle; a 2-4 min mission never runs dry
  fuelBurnIdle: 0.05,
  damageMax: 100,
  // Scoring
  ringScore: 150,
  beaconScore: 200,
  landingPerfect: 500,
  landingGood: 250,
  timeBonusPerSec: 10,
  // Camera
  chaseDistance: 14,
  chaseHeight: 2.4,
  wideDistance: 26,
  wideHeight: 8,
  // Colours (brief palette)
  skyTop: 0x7fb2d9,
  skyMid: 0xa8c8e0,
  skyHorizon: 0xf6c98a,
  sunColor: 0xffd166,
  mistColor: 0xc7d3dd,
  rockColor: 0x8a7f72,
  rockDark: 0x6b5f55,
  grassColor: 0x6fae5e,
  fieldGold: 0xd9b36a,
  riverColor: 0x3fa7c4,
  fuselage: 0xf5efe0, // ivory white
  wingTeal: 0x0f5257, // dark teal
  trimCyan: 0x22d3ee, // cyan trim / nav lights
  amber: 0xffb300, // amber sun / engine / warnings
  glassColor: 0x14343d, // dark blue-green cockpit glass
  ringColor: 0x22d3ee,
  beaconAmber: 0xffb300,
  beaconCyan: 0x22d3ee,
  runwayColor: 0x3a4550,
};

// The five missions. Mission 01 is the tutorial (morning valley,
// CLEAR weather, easy). Later missions change weather, wind and the
// course. The engine runs them all from the same loop.
export const MISSIONS = [
  {
    id: 'first-light',
    num: '01',
    name: 'FIRST LIGHT',
    area: 'Morning Valley',
    blurb: 'Fly the valley at dawn. Thread the rings, wake the beacons.',
    weather: 'CLEAR',
    wind: 0,
    rings: 5,
    timeLimit: 240,
    sun: { x: -900, y: 520, z: -1100, color: 0xffe0b2, intensity: 2.0 },
  },
  {
    id: 'wind-pass',
    num: '02',
    name: 'THE WIND PASS',
    area: 'Narrow Canyon',
    blurb: 'Crosswind pushes you sideways. Hold the line through the pass.',
    weather: 'CLEAR',
    wind: 6,
    rings: 6,
    timeLimit: 240,
    sun: { x: -800, y: 640, z: -1000, color: 0xffe8c0, intensity: 2.1 },
  },
  {
    id: 'cloud-signal',
    num: '03',
    name: 'CLOUD SIGNAL',
    area: 'Cloud Sea',
    blurb: 'Thick cloud. Trust the HUD and the rings to find the way.',
    weather: 'MIST',
    wind: 2,
    rings: 6,
    timeLimit: 260,
    sun: { x: -700, y: 480, z: -900, color: 0xf6d9a0, intensity: 1.6 },
  },
  {
    id: 'last-beacon',
    num: '04',
    name: 'LAST BEACON',
    area: 'Far Plateau',
    blurb: 'Restore the last beacon on the far plateau. The skyway depends on it.',
    weather: 'MIST',
    wind: 4,
    rings: 7,
    timeLimit: 280,
    sun: { x: -900, y: 420, z: -1000, color: 0xf2c184, intensity: 1.7 },
  },
  {
    id: 'homeward',
    num: '05',
    name: 'HOMEWARD',
    area: 'Sunset Return',
    blurb: 'Fly home at sunset and land safely. The lights come on one by one.',
    weather: 'CLEAR',
    wind: 1,
    rings: 5,
    timeLimit: 260,
    sun: { x: -1400, y: 220, z: -1600, color: 0xff9e57, intensity: 2.2 },
  },
];

// HUD text (English only, per the bounty language rule).
export const TEXT = {
  system: 'FLIGHT SYSTEM LV-09',
  title: 'LƯU VÂN 09',
  subtitle: 'THE LAST SKYWAY',
  pressStart: 'START FLIGHT',
  controls:
    'W/S pitch  •  A/D bank  •  Arrows pitch / heading  •  Shift throttle up  •  Ctrl throttle down  •  Space airbrake  •  C camera  •  R restart  •  Esc pause',
};
