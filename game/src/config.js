// LUU VAN 09: THE LAST SKYWAY - tuning, palette and missions (v2 art direction).
// One clear job: every number the game balances on lives here.
// v2 art direction: warm morning sun from the east so the chase camera
// (a 3/4 rear view from the plane's right side) sees the sunlit side of
// the LV-09. Sky is a deep teal-blue zenith fading to a warm peach
// horizon near the sun; mist is pale blue-grey. Teal/cyan/amber are
// used on purpose: cyan for HUD and guidance, amber for sun and
// warnings, teal for the wings and the console.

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
  // Camera (v5): closer chase, plane larger on screen, more centred.
  // The lateral offset keeps the 3/4 rear view; the longer look-ahead
  // keeps the waypoint ring ahead in frame. Height kept LOW so the
  // chase sees the fuselage side and the LV-09 markings, not just
  // the wing top.
  chaseDistance: 22,
  chaseHeight: 3.5,
  chaseSide: 10, // metres to the right of the tail line
  chaseLookAhead: 34,
  wideDistance: 32,
  wideHeight: 9,
  camFov: 56,
  camBankTilt: 0.25, // how much the camera rolls with the plane
  // Colours (v4 art direction)
  skyTop: 0x1e5a94, // deep dawn blue zenith
  skyMid: 0x7fb6d6, // pale cyan middle
  skyRose: 0xea9a7a, // warmer rose band above the horizon at dawn
  skyHorizon: 0xf7c98a, // deeper gold horizon
  skySunGlow: 0xffa04e, // warm glow around the sun
  sunColor: 0xffe9b8, // pale gold sun disc
  mistColor: 0xd3dde4, // pale blue-grey mist / fog
  rockColor: 0x8b9096, // cool grey limestone, green tops above
  rockDark: 0x5c666e,
  rockSun: 0xc0a878, // sunlit limestone
  grassColor: 0x55a04a, // valley meadow green, saturated
  meadowColor: 0x7fb069,
  fieldGold: 0xd9b36a,
  fieldGreen: 0x4e8a4a,
  sandColor: 0xdcc9a0,
  riverColor: 0x35a8c8, // turquoise river
  riverShallow: 0x8fd8c8,
  fuselage: 0xf7f1e2, // ivory white
  wingTeal: 0x1a7580, // dark teal (light enough to read in shadow)
  wingTealLight: 0x228a97,
  trimCyan: 0x22d3ee, // cyan trim / nav lights
  amber: 0xffb300, // amber sun / engine / warnings
  glassColor: 0x0f2f3d, // dark blue cockpit glass
  ringColor: 0x22d3ee,
  beaconAmber: 0xffb300,
  beaconCyan: 0x22d3ee,
  runwayColor: 0x4a5560,
};

// The five missions. Mission 01 is the tutorial (morning valley,
// CLEAR weather, easy). Later missions change weather, wind and the
// course. The engine runs them all from the same loop. The sun sits
// in the east (positive X, ahead-right of a northbound plane) so the
// chase camera sees the lit side of the aircraft.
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
    sun: { x: 1500, y: 460, z: -500, color: 0xffd9a0, intensity: 3.0 },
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
    sun: { x: 1400, y: 700, z: -700, color: 0xffe8c0, intensity: 2.5 },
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
    sun: { x: 1300, y: 540, z: -600, color: 0xf6d9a0, intensity: 1.9 },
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
    sun: { x: 1500, y: 480, z: -800, color: 0xf2c184, intensity: 2.0 },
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
    sun: { x: 1600, y: 260, z: -1400, color: 0xff9e57, intensity: 2.4 },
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
