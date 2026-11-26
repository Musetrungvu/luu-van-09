// LUU VAN 09: THE LAST SKYWAY - screenshot presets.
// One clear job: put the plane, the camera and the world into a
// deterministic, beautiful pose for each named screenshot, so the
// maker can capture the exact frames the judge wants to see.
// Usage: game/index.html?shot=cover (or rings, runway, cockpit).
// Each preset returns { plane, camera } overrides plus the staged
// mission state; main.js applies them before the first frame and
// sets window.__shotReady. Every shot must show: chase/cockpit view
// with the LV-09 visible, recognisable terrain with depth, the lit
// dashboard, a ring or the runway ahead, and HUD alt/speed/heading.
export const SHOTS = {
  // Cover: chase view, the LV-09 centre-frame, the first nav ring
  // ahead, the river valley and terraced fields below, the village
  // and hazy mountains beyond, HUD and dashboard lit. The hero shot.
  cover: {
    plane: { x: 375, y: 130, z: 780, heading: -0.05, pitch: 0.0, roll: -0.08, speed: 52, throttle: 0.62 },
    camera: 'chase',
    ringsPassed: 0,
    beaconsRestored: 0,
    score: 0,
    timeLeft: 210,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Rings: banking hard toward the bridge gorge ring, limestone
  // cliffs on both sides, the river far below.
  rings: {
    plane: { x: -500, y: 150, z: 120, heading: 0.8, pitch: -0.03, roll: -0.5, speed: 62, throttle: 0.75 },
    camera: 'chase',
    ringsPassed: 3,
    beaconsRestored: 2,
    score: 650,
    timeLeft: 150,
    objective: 'Thread the rings, wake the beacons.',
  },
  // Runway: short final to the bluff runway, gear down, the runway
  // and its amber edge lights dead ahead, low altitude and speed on
  // the HUD. Close in, low over the approach ramp, so the strip reads.
  runway: {
    plane: { x: 40, y: 132, z: -640, heading: 0, pitch: -0.05, roll: 0, speed: 38, throttle: 0.3 },
    camera: 'chase',
    ringsPassed: 5,
    beaconsRestored: 3,
    score: 1400,
    timeLeft: 80,
    objective: 'All rings cleared. Land on the runway.',
  },
  // Cockpit: first-person view over the lit dashboard, a nav ring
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
};

// The order the dossier lists them; the first is the cover.
export const SHOT_ORDER = ['cover', 'rings', 'runway', 'cockpit'];

export function getShot(name) {
  return SHOTS[name] || SHOTS.cover;
}
