// LUU VAN 09: THE LAST SKYWAY - screenshot presets (v2).
// One clear job: put the plane, the camera and the world into a
// deterministic, beautiful pose for each named screenshot, so the
// maker can capture the exact frames the judge wants to see.
// Usage: game/index.html?shot=cover (or rings, runway, cockpit).
// Each preset returns { plane, camera } overrides plus the staged
// mission state; main.js applies them before the first frame and
// sets window.__shotReady. Every shot must show: chase/cockpit view
// with the LV-09 visible, recognisable terrain with depth, the lit
// console, a ring or the runway ahead, and HUD alt/speed/heading.
// v2 camera: pulled back to 21 m with a 3/4 right-side offset, so the
// poses sit a little further from their targets than in v1.
export const SHOTS = {
  // Cover: chase view, the LV-09 in 3/4 rear view centre-frame, the
  // first nav ring ahead, the river valley and terraced fields below,
  // the village and hazy ridges beyond, HUD and console lit. The hero.
  cover: {
    plane: { x: 375, y: 128, z: 800, heading: -0.02, pitch: 0.0, roll: -0.06, speed: 52, throttle: 0.62 },
    camera: 'chase',
    ringsPassed: 0,
    beaconsRestored: 0,
    score: 0,
    timeLeft: 210,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Rings: banking toward the bridge-gorge ring, limestone cliffs on
  // both sides, the river far below, two beacons already restored.
  // The plane sits ~170 m from the ring and near its height, so the
  // ring frames above the dashboard instead of hiding behind it.
  rings: {
    plane: { x: -500, y: 130, z: 120, heading: 0.55, pitch: -0.03, roll: -0.35, speed: 62, throttle: 0.75 },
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
  // Showcase: the hero composition for the visual check. On final
  // approach to the plateau runway with the last ring ahead, the
  // river winding below to the left, the lodge ridge to the right,
  // and the runway strip visible through the ring. HUD and console
  // lit, cinematic dawn light. Use ?showcase=1 or ?shot=showcase.
  showcase: {
    plane: { x: 95, y: 185, z: -300, heading: -0.06, pitch: -0.02, roll: -0.08, speed: 55, throttle: 0.6 },
    camera: 'chase',
    ringsPassed: 4,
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
