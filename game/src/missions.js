// LUU VAN 09: THE LAST SKYWAY - missions, beacons and the flight report.
// One clear job: run one mission at a time - fly the rings, wake the
// beacons, land on the runway - and score the flight honestly from
// what the plane actually did.
import { CFG, MISSIONS } from './config.js';
import { terrainHeight, riverX, restoreBeacon } from './world.js';

// --- Courses --------------------------------------------------------------------
// Each course is a list of ring spots: [x, z, height above terrain,
// radius]. The world places the ring meshes from these.
function ringAt(x, z, above, radius) {
  return { x, y: terrainHeight(x, z) + above, z, radius };
}

function courseFor(missionIndex) {
  switch (missionIndex) {
    case 0: // FIRST LIGHT - morning valley, tutorial, easy.
      return [
        ringAt(riverX(650), 650, 95, 16),
        ringAt(riverX(350), 350, 90, 16),
        ringAt(-430, 470, 85, 16),
        ringAt(-620, 0, 85, 16),
        ringAt(40, -600, 95, 16),
      ];
    case 1: // THE WIND PASS - narrow canyon, crosswind.
      return [
        ringAt(riverX(500), 500, 55, 15),
        ringAt(-620, 480, 50, 14),
        ringAt(-620, 200, 50, 14),
        ringAt(-620, -100, 50, 14),
        ringAt(-620, -420, 55, 14),
        ringAt(40, -600, 70, 16),
      ];
    case 2: // CLOUD SIGNAL - thick cloud, rely on the HUD and rings.
      return [
        ringAt(riverX(600), 600, 120, 16),
        ringAt(-300, 350, 140, 16),
        ringAt(-620, 100, 130, 15),
        ringAt(-200, -250, 150, 16),
        ringAt(300, -450, 140, 15),
        ringAt(40, -600, 110, 16),
      ];
    case 3: // LAST BEACON - the far plateau, the longest course.
      return [
        ringAt(riverX(700), 700, 60, 16),
        ringAt(riverX(300), 300, 65, 15),
        ringAt(-500, -100, 70, 15),
        ringAt(-200, -500, 80, 15),
        ringAt(300, -700, 90, 15),
        ringAt(700, -800, 90, 15),
        ringAt(40, -600, 70, 16),
      ];
    case 4: // HOMEWARD - sunset return to the runway.
      return [
        ringAt(600, -800, 90, 16),
        ringAt(300, -600, 80, 16),
        ringAt(-100, -500, 70, 16),
        ringAt(-400, -300, 70, 16),
        ringAt(40, -600, 70, 16),
      ];
    default:
      return [ringAt(riverX(650), 650, 60, 16), ringAt(40, -600, 70, 16)];
  }
}

export function getCourse(missionIndex) {
  return courseFor(missionIndex);
}

// --- Mission state ------------------------------------------------------------------
export function createMission(missionIndex, unlocked) {
  const def = MISSIONS[missionIndex];
  return {
    index: missionIndex,
    def,
    unlocked: missionIndex < unlocked,
    state: 'title', // title | flying | paused | complete | failed
    ringIndex: 0,
    ringsPassed: 0,
    beaconsRestored: 0,
    score: 0,
    timeLeft: def.timeLimit,
    flightTime: 0,
    closest: [], // closest approach per ring, for nav accuracy
    landingStatus: '',
    report: null,
    objective: def.blurb,
  };
}

export function startMission(m, world, plane) {
  m.state = 'flying';
  m.ringIndex = 0;
  m.ringsPassed = 0;
  m.beaconsRestored = 0;
  m.score = 0;
  m.timeLeft = m.def.timeLimit;
  m.flightTime = 0;
  m.closest = m.def.rings ? courseFor(m.index).map(() => Infinity) : [];
  m.landingStatus = '';
  m.report = null;
  m.objective = m.def.blurb;
  for (const r of world.rings) r.passed = false;
  for (const b of world.beacons) {
    b.restored = false;
    b.orb.material.color.set(CFG.beaconAmber);
    b.light.color.set(CFG.beaconAmber);
    b.light.intensity = 14;
    b.beam.visible = false;
  }
}

function dist3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// Nav accuracy: how close to each ring centre the plane flew, as a
// percentage (100 = dead centre on every ring).
function navAccuracy(m) {
  const course = courseFor(m.index);
  let sum = 0;
  let n = 0;
  for (let i = 0; i < m.ringsPassed; i++) {
    const c = Math.min(1, m.closest[i] / course[i].radius);
    sum += 1 - c;
    n++;
  }
  if (n === 0) return 0;
  return Math.round((sum / n) * 100);
}

function buildReport(m, landingStatus, message) {
  const acc = navAccuracy(m);
  const timeBonus = Math.max(0, Math.round(m.timeLeft)) * CFG.timeBonusPerSec;
  const landingBonus =
    landingStatus === 'PERFECT' ? CFG.landingPerfect : landingStatus === 'GOOD' ? CFG.landingGood : 0;
  const total = m.score + timeBonus + landingBonus;
  const rating =
    acc >= 85 && landingStatus === 'PERFECT' ? 'S'
    : acc >= 70 && (landingStatus === 'PERFECT' || landingStatus === 'GOOD') ? 'A'
    : acc >= 50 ? 'B'
    : 'C';
  return {
    flightTime: Math.round(m.flightTime),
    navAccuracy: acc,
    landingStatus,
    rings: m.ringsPassed,
    ringsTotal: courseFor(m.index).length,
    beacons: m.beaconsRestored,
    timeBonus,
    landingBonus,
    score: total,
    rating,
    message,
  };
}

// Advance the mission by dt. Returns an event string ('ring',
// 'beacon', 'landed', 'timeUp', 'complete', 'failed') or null.
export function stepMission(m, world, plane, dt) {
  if (m.state !== 'flying') return null;
  m.timeLeft -= dt;
  m.flightTime += dt;
  if (m.timeLeft <= 0) {
    m.timeLeft = 0;
    m.state = 'failed';
    m.report = buildReport(m, 'TIME UP', 'THE SKYWAY IS STILL DARK. TRY AGAIN.');
    return 'timeUp';
  }

  const p = plane.pos;
  // Ring check: the current ring is the active one.
  const ring = world.rings[m.ringIndex];
  if (ring && !ring.passed) {
    const d = dist3(p, ring.position);
    if (d < m.closest[m.ringIndex]) m.closest[m.ringIndex] = d;
    // Light the ring up as the plane nears it: brighter metal, a
    // stronger glow, a brighter beacon light and a slight pulse.
    const near = Math.max(0, 1 - d / 220);
    ring.torus.material.emissiveIntensity = 0.25 + near * 1.6;
    ring.glow.material.opacity = 0.25 + near * 0.5;
    ring.light.intensity = 10 + near * 40;
    const pulse = 1 + near * 0.05;
    ring.group.scale.set(pulse, pulse, pulse);
    ring.group.rotation.z += dt * (0.2 + near * 0.8);
    if (d < ring.radius) {
      ring.passed = true;
      m.ringsPassed++;
      m.score += CFG.ringScore;
      // Completion: a big particle burst, and the ring stays lit
      // bright cyan so the pilot can see the course behind them.
      world.particles.spawn(ring.position, CFG.ringColor, 120, 42);
      ring.glow.material.opacity = 0.9;
      ring.torus.material.emissiveIntensity = 2.2;
      // Restore the next beacon in sequence, if one is still down.
      const beacon = world.beacons.find((b) => !b.restored);
      let beaconRestored = false;
      if (beacon) {
        restoreBeacon(beacon, world.runway.position);
        m.beaconsRestored++;
        m.score += CFG.beaconScore;
        beaconRestored = true;
      }
      m.ringIndex++;
      if (m.ringIndex >= world.rings.length) {
        m.objective = 'All rings cleared. Land on the runway.';
        // The runway answers: its approach lights go into a fast
        // chase so the pilot can find the strip from far away.
        for (const l of world.runway.approachLights) l.material.opacity = 1;
      }
      return beaconRestored ? 'beacon' : 'ring';
    }
  }
  // Landing: the plane touched down gently on the runway.
  if (plane.landed && plane.onGround && plane.speed < 8) {
    const perfect = plane.speed < 5 && Math.abs(plane.verticalSpeed) < 3;
    m.landingStatus = perfect ? 'PERFECT' : 'GOOD';
    m.state = 'complete';
    const allBeacons = m.beaconsRestored >= world.beacons.length;
    m.report = buildReport(
      m,
      m.landingStatus,
      allBeacons ? 'THE SKYWAY IS RESTORED.' : 'LANDED SAFELY. THE SKYWAY STILL NEEDS YOU.',
    );
    m.score = m.report.score;
    return 'complete';
  }
  return null;
}

// Mission progress for the HUD strip: rings passed, beacons lit,
// and whether the course is cleared and the runway is the target.
export function missionProgress(m, world) {
  const ringsTotal = world ? world.rings.length : 0;
  const beaconsTotal = world ? world.beacons.length : 0;
  return {
    rings: m.ringsPassed,
    ringsTotal,
    beacons: m.beaconsRestored,
    beaconsTotal,
    cleared: m.ringIndex >= ringsTotal,
  };
}

// The plane crashed or stalled into the terrain.
export function failMission(m, reason) {
  if (m.state !== 'flying') return;
  m.state = 'failed';
  m.report = buildReport(m, reason, 'THE SKYWAY IS STILL DARK. TRY AGAIN.');
}

// Reset the whole mission (R key / quick restart).
export function resetMission(m, world, plane) {
  startMission(m, world, plane);
}
