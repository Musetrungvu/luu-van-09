// LUU VAN 09: THE LAST SKYWAY - screenshot presets (v3).
// One clear job: put the plane, the camera and the world into a
// deterministic, beautiful pose for each named screenshot, so the
// maker can capture the exact frames the judge wants to see.
// Usage: game/index.html?shot=cover (or rings, runway, cockpit).
// Each preset returns { plane, camera } overrides plus the staged
// mission state; main.js applies them before the first frame and
// sets window.__shotReady. Every shot must show: chase/cockpit view
// with the LV-09 visible, recognisable terrain with depth, the lit
// console, a ring or the runway ahead, and HUD alt/speed/heading.
// v3 framing: rule of thirds with leading space toward the target,
// the aircraft off-centre, one large ring ahead, a landmark beyond.
export const SHOTS = {
  // Cover: the destination in one frame. The LV-09 flies north up
  // the approach corridor toward final ring 5, the runway strip and
  // its approach lights on the bluff beyond it, hazy ridges behind.
  // Rule of thirds: the plane sits left, the ring centre-right, the
  // runway past the ring, the valley floor below for depth.
  cover: {
    plane: { x: 52, y: 168, z: -395, heading: -0.02, pitch: -0.02, roll: -0.08, speed: 55, throttle: 0.6 },
    camera: 'chase',
    ringsPassed: 4,
    beaconsRestored: 2,
    score: 1200,
    timeLeft: 100,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Rings: the plane flies east of the gorge line and banks right
  // toward the bridge-gorge ring, so the ring sits clear in the
  // right third, off the wing and the tail, with the bridge spanning
  // the gorge below it and the river far below. Two beacons already
  // restored. The plane stays high (y 130) so the chase camera
  // clears the hilltop and stays out of the low cloud puffs.
  rings: {
    plane: { x: -560, y: 130, z: 120, heading: 0.55, pitch: -0.02, roll: 0.22, speed: 62, throttle: 0.75 },
    camera: 'chase',
    ringsPassed: 3,
    beaconsRestored: 2,
    score: 650,
    timeLeft: 150,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Runway: short final to the bluff runway, gear down, the textured
  // strip with its centreline and approach lights ahead, low altitude
  // and speed on the HUD. The plane sits left of the centreline so
  // the strip reads beside it instead of hiding behind it.
  runway: {
    plane: { x: 24, y: 142, z: -620, heading: 0, pitch: -0.05, roll: 0, speed: 36, throttle: 0.28 },
    camera: 'chase',
    ringsPassed: 5,
    beaconsRestored: 3,
    score: 1400,
    timeLeft: 80,
    objective: 'All rings cleared. Land on the runway.',
  },
  // Cockpit: first-person view over the glareshield, a nav ring
  // framed ahead, the valley and morning mist beyond.
  cockpit: {
    plane: { x: 351, y: 110, z: 500, heading: 0.55, pitch: -0.05, roll: 0.1, speed: 56, throttle: 0.66 },
    camera: 'cockpit',
    ringsPassed: 1,
    beaconsRestored: 1,
    score: 350,
    timeLeft: 170,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Showcase: the hero frame. The plane banks gently toward ring 4
  // with the nose eased a touch west, so the ring sits right of
  // centre with leading space from the plane, the bridge spans the
  // gorge below it, the river winds through the cliffs, the
  // waterfall just past the ring. HUD compact, console lit.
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

// The order the dossier lists them; the first is the cover.
export const SHOT_ORDER = ['cover', 'rings', 'runway', 'cockpit'];

export function getShot(name) {
  return SHOTS[name] || SHOTS.cover;
}
