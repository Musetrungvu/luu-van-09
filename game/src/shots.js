// LUU VAN 09: THE LAST SKYWAY - screenshot presets (v3).
// One clear job: put the plane, the camera and the world into a
// deterministic, beautiful pose for each named screenshot, so the
export const SHOTS = {
  cover: {
    plane: { x: 52, y: 168, z: -395, heading: -0.02, pitch: -0.02, roll: -0.08, speed: 55, throttle: 0.6 },
    camera: 'chase',
    ringsPassed: 4,
    beaconsRestored: 2,
    score: 1200,
    timeLeft: 100,
    objective: 'Thread the rings, wake the beacons.',
  },
  rings: {
    plane: { x: -560, y: 130, z: 120, heading: 0.55, pitch: -0.02, roll: 0.22, speed: 62, throttle: 0.75 },
    camera: 'chase',
    ringsPassed: 3,
    beaconsRestored: 2,
    score: 650,
    timeLeft: 150,
    objective: 'Thread the rings, wake the beacons.',
  },
  runway: {
    plane: { x: 24, y: 142, z: -620, heading: 0, pitch: -0.05, roll: 0, speed: 36, throttle: 0.28 },
    camera: 'chase',
    ringsPassed: 5,
    beaconsRestored: 3,
    score: 1400,
    timeLeft: 80,
    objective: 'All rings cleared. Land on the runway.',
  },
  cockpit: {
    plane: { x: 351, y: 110, z: 500, heading: 0.55, pitch: -0.05, roll: 0.1, speed: 56, throttle: 0.66 },
    camera: 'cockpit',
    ringsPassed: 1,
    beaconsRestored: 1,
    score: 350,
    timeLeft: 170,
    objective: 'Thread the rings, wake the beacons.',
  },
  showcase: {
    plane: { x: -620, y: 144, z: 185, heading: 0.06, pitch: -0.02, roll: -0.18, speed: 55, throttle: 0.6 },
    camera: 'chase',
    ringsPassed: 3,
    beaconsRestored: 2,
    score: 900,
    timeLeft: 120,
    objective: 'Thread the rings, wake the beacons.',
  },
};

export const SHOT_ORDER = ['cover', 'rings', 'runway', 'cockpit'];

export function getShot(name) {
  return SHOTS[name] || SHOTS.cover;
}
