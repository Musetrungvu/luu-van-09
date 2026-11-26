// LUU VAN 09: THE LAST SKYWAY - main loop, camera, states and rendering.
// One clear job: own the frame: step input, physics and missions,
// move the camera, draw the world, and keep the HUD honest.
// The title screen is not a flat menu: the world is live behind it,
// the LV-09 flying through cloud and mountain, and START FLIGHT zooms
// the camera to the aircraft and enters gameplay fast.
import * as THREE from '../vendor/three.module.min.js';
import { CFG, TEXT, MISSIONS } from './config.js';
import { buildWorld, terrainHeight, restoreBeacon, rebuildCourse } from './world.js';
import { buildAircraft, updatePropeller, updateLights, setGear } from './aircraft.js';
import { createInput } from './input.js';
import { createPlaneState, stepFlight, resetPlane } from './flight.js';
import { createHud } from './hud.js';
import { createMission, startMission, stepMission, failMission, getCourse as missionCourse } from './missions.js';
import { createAudio } from './audio.js';
import { getShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot') || (params.get('showcase') ? 'showcase' : null);
const shotMode = !!shotName;
const missionParam = Math.max(0, Math.min(4, parseInt(params.get('mission') || '0', 10)));

// --- Renderer ---------------------------------------------------------------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CFG.camFov, window.innerWidth / window.innerHeight, 0.5, 7000);

// A warm fill light that rides with the camera: it lifts the rear
// and the right flank of the LV-09, so the plane never reads as a
// dark silhouette from the chase view, whatever the sun does. Strong
// enough in v4 that the ivory body catches the dawn and glows.
const fillLight = new THREE.DirectionalLight(0xfff2dd, 1.3);
scene.add(fillLight);
scene.add(fillLight.target);

// --- Persistence (unlocked missions) -------------------------------------------
let unlocked = 1;
try {
  unlocked = Math.max(1, parseInt(localStorage.getItem('lv09-unlocked') || '1', 10));
} catch (e) {
  unlocked = 1;
}
function saveUnlocked() {
  try {
    localStorage.setItem('lv09-unlocked', String(unlocked));
  } catch (e) {
    /* file:// or private mode - unlocks live in memory only */
  }
}

// --- World, plane, systems ------------------------------------------------------
let missionIndex = shotMode ? 0 : missionParam;
let missionDef = MISSIONS[missionIndex];
let course = missionCourse(missionIndex);
let world = buildWorld(scene, missionDef, course);
const plane = buildAircraft(scene);
const input = createInput(canvas);
const hud = createHud();
const audio = createAudio();
const mission = createMission(missionIndex, unlocked);
const planeState = createPlaneState(world.spawn);

// --- Camera ---------------------------------------------------------------------
// Three modes: CHASE (default), WIDE, COCKPIT. Smooth motion: tilt on
// bank, pull back on speed, slight shake in wind, close in on landing.
let camMode = 'chase'; // chase | wide | cockpit
const camPos = new THREE.Vector3();
const camTarget = new THREE.Vector3();
const camLook = new THREE.Vector3();
let camShake = 0;

function updateCamera(dt, t) {
  const p = planeState.pos;
  const ch = Math.cos(planeState.heading);
  const sh = Math.sin(planeState.heading);
  const cp = Math.cos(planeState.pitch);
  const sp = Math.sin(planeState.pitch);
  const fwd = new THREE.Vector3(-sh * cp, sp, -ch * cp);
  const right = new THREE.Vector3(ch, 0, -sh);
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

  // Wind shake: a little tremble when the wind is up.
  const wind = missionDef.wind || 0;
  camShake = Math.max(0, camShake - dt * 2);
  const shakeAmp = wind * 0.12 + (planeState.speed > 70 ? 0.06 : 0);
  const shake = new THREE.Vector3(
    (Math.random() - 0.5) * shakeAmp,
    (Math.random() - 0.5) * shakeAmp,
    (Math.random() - 0.5) * shakeAmp,
  );

  if (camMode === 'cockpit') {
    // Sit in the cockpit: above the canopy and just behind the nose,
    // looking forward over it. The offset is in the plane's local
    // frame (via its quaternion) so banking and pitch cannot push the
    // camera inside the fuselage. The dashboard panel is DOM, so it
    // stays visible at the bottom. Offset sized for the v4 plane
    // (25% larger, longer nose).
    const localOffset = new THREE.Vector3(0, 1.5, -3.4);
    camPos.copy(p).add(localOffset.applyQuaternion(plane.quaternion));
    const localTarget = new THREE.Vector3(0, 0.9, -60);
    camTarget.copy(p).add(localTarget.applyQuaternion(plane.quaternion));
    camera.position.lerp(camPos, Math.min(1, 18 * dt));
    camLook.lerp(camTarget, Math.min(1, 18 * dt));
    camera.lookAt(camLook);
    camera.rotation.z += planeState.roll * 0.3;
  } else {
    // Chase / Wide (v2): pulled back and offset to the plane's right,
    // a 3/4 rear view. The fuselage reads as a body with its LV-09
    // markings, the wing spans the frame, and the ring or runway ahead
    // stays in view. Slower easing gives the camera real inertia.
    const dist = camMode === 'wide' ? CFG.wideDistance : CFG.chaseDistance;
    const height = camMode === 'wide' ? CFG.wideHeight : CFG.chaseHeight;
    const side = camMode === 'wide' ? CFG.chaseSide * 1.4 : CFG.chaseSide;
    // Pull back a little more at high speed.
    const speedPull = (planeState.speed / CFG.maxSpeed) * 3;
    const back = new THREE.Vector3().copy(fwd).multiplyScalar(-(dist + speedPull));
    // Close in when landing (low and slow over the runway).
    const landingClose = planeState.onGround ? 0.55 : 1;
    // Mouse look orbits the camera around the plane (view only).
    const look = input.state.lookX;
    const orbit = new THREE.Vector3().copy(right).multiplyScalar(Math.sin(look) * dist * 0.55);
    const lift = Math.cos(look) * 1;
    const desired = new THREE.Vector3()
      .copy(p)
      .add(back.multiplyScalar(lift * landingClose))
      .addScaledVector(right, side)
      .add(orbit)
      .addScaledVector(up, height + input.state.lookY * 4)
      .add(shake);
    // Keep the camera out of the terrain.
    const minY = terrainHeight(desired.x, desired.z) + 3;
    if (desired.y < minY) desired.y = minY;
    camera.position.lerp(desired, Math.min(1, 5 * dt));
    camTarget.copy(p).addScaledVector(fwd, CFG.chaseLookAhead);
    camLook.lerp(camTarget, Math.min(1, 9 * dt));
    camera.lookAt(camLook);
    camera.rotation.z += planeState.roll * CFG.camBankTilt;
  }

  // The fill light rides just behind and above the camera, aimed at
  // the plane, so the chase view is always readable.
  fillLight.position.copy(camera.position).add(new THREE.Vector3(0, 14, 0));
  fillLight.target.position.copy(p);
}

// --- Plane mesh pose --------------------------------------------------------------
const planeQuat = new THREE.Quaternion();
const euler = new THREE.Euler();
function updatePlaneMesh(dt, t) {
  plane.position.copy(planeState.pos);
  // Heading 0 = north (-Z). Three.js yaw: rotate around Y.
  euler.set(-planeState.pitch, planeState.heading, planeState.roll, 'YXZ');
  planeQuat.setFromEuler(euler);
  plane.quaternion.slerp(planeQuat, Math.min(1, 14 * dt));
  updatePropeller(plane, dt, planeState.throttle);
  updateLights(plane, t);
  // Gear down when slow or on the ground.
  setGear(plane, planeState.onGround || planeState.speed < 32);
}

// --- Weather ------------------------------------------------------------------------
// CLEAR: bright morning. MIST: pale fog, softer light. STORM: dark
// clouds, stronger fog, wind shake. Weather changes colour, contrast
// and particles - no complex simulation.
function applyWeather() {
  const w = missionDef.weather;
  if (w === 'MIST') {
    scene.fog = new THREE.Fog(0xc7d3dd, 160, 1400);
    renderer.toneMappingExposure = 1.0;
  } else if (w === 'STORM') {
    scene.fog = new THREE.Fog(0x8a97a3, 120, 1000);
    renderer.toneMappingExposure = 0.9;
  } else {
    scene.fog = new THREE.Fog(CFG.mistColor, 450, 2800);
    renderer.toneMappingExposure = 1.05;
  }
}
applyWeather();

// --- Title attract mode ---------------------------------------------------------------
// The world is live behind the title: the LV-09 flies a gentle circle
// over the valley on autopilot while the player reads the title. High
// enough to stay above the peaks, centred on the valley.
let titleT = 0;
let prevTitleHeading = 0;
function updateTitleFlight(dt) {
  titleT += dt * 0.04;
  const a = titleT;
  const cx = 200;
  const cz = 300;
  const r = 420;
  const x = cx + r * Math.cos(a);
  const z = cz + r * Math.sin(a);
  const y = 260 + 10 * Math.sin(a * 2);
  planeState.pos.set(x, y, z);
  // Heading from the path tangent.
  const tx = -r * Math.sin(a);
  const tz = r * Math.cos(a);
  const heading = Math.atan2(-tx, -tz);
  let dh = heading - prevTitleHeading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  prevTitleHeading = heading;
  planeState.heading = heading;
  // Gentle bank into the turn, from the turn rate.
  planeState.roll += (Math.max(-0.4, Math.min(0.4, dh * 8)) - planeState.roll) * Math.min(1, 2 * dt);
  planeState.pitch = 0;
  planeState.speed = 48;
  planeState.throttle = 0.55;
}

// --- Title / states ---------------------------------------------------------------------
const titleEl = document.getElementById('title');
const hudEl = document.getElementById('hud');
const overlayEl = document.getElementById('overlay');
const pauseEl = document.getElementById('pause');
const reportEl = document.getElementById('report');
const settingsEl = document.getElementById('settings');
const missionListEl = document.getElementById('mission-list');
let state = shotMode ? 'flying' : 'title'; // title | flying | paused | complete | failed
let crashTimer = 0;
let endTimer = 0;
let shotReadyFired = false;
let startZoom = 0; // a short camera zoom when START FLIGHT is pressed

function buildMissionList() {
  if (!missionListEl) return;
  missionListEl.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const btn = document.createElement('button');
    btn.className = 'mission-btn' + (i === missionIndex ? ' selected' : '') + (i < unlocked ? '' : ' locked');
    btn.textContent = `${m.num}  ${m.name}`;
    btn.title = `${m.name} - ${m.area}`;
    btn.addEventListener('click', () => selectMission(i));
    missionListEl.appendChild(btn);
  });
}

function selectMission(i) {
  if (i >= unlocked) return;
  if (i === missionIndex) return;
  missionIndex = i;
  missionDef = MISSIONS[i];
  course = missionCourse(i);
  // Rebuild the rings for the new course and re-apply the weather.
  // Reuse the world's glow texture so the new rings match the old ones.
  world.rings = rebuildCourse(scene, world.rings, course, world.glowTex);
  applyWeather();
  mission.index = i;
  mission.def = missionDef;
  mission.unlocked = true;
  buildMissionList();
  resetPlane(planeState, world.spawn);
  startMission(mission, world, planeState);
  mission.state = 'title';
}

function showTitle() {
  state = 'title';
  mission.state = 'title';
  if (titleEl) titleEl.style.display = 'flex';
  if (hudEl) hudEl.style.display = 'none';
  if (overlayEl) overlayEl.style.display = 'none';
  if (pauseEl) pauseEl.style.display = 'none';
  if (reportEl) reportEl.style.display = 'none';
  buildMissionList();
  resetPlane(planeState, world.spawn);
  startMission(mission, world, planeState);
  mission.state = 'title';
}

function startFlying() {
  audio.ensure();
  state = 'flying';
  startZoom = 1.2; // zoom the camera to the aircraft
  if (titleEl) titleEl.style.display = 'none';
  if (hudEl) hudEl.style.display = 'block';
  if (overlayEl) overlayEl.style.display = 'none';
  if (pauseEl) pauseEl.style.display = 'none';
  if (reportEl) reportEl.style.display = 'none';
  resetPlane(planeState, world.spawn);
  startMission(mission, world, planeState);
  hud.showMessage(`Mission ${missionDef.num}: ${missionDef.name} - ${missionDef.blurb}`, 4);
}

function showReport() {
  const r = mission.report;
  if (!r || !reportEl) return;
  reportEl.style.display = 'flex';
  const set = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  set('rep-time', `${Math.floor(r.flightTime / 60)}:${String(r.flightTime % 60).padStart(2, '0')}`);
  set('rep-nav', `${r.navAccuracy}%`);
  set('rep-landing', r.landingStatus);
  set('rep-rings', `${r.rings}/${r.ringsTotal}`);
  set('rep-beacons', `${r.beacons}/${world.beacons.length}`);
  set('rep-score', String(r.score));
  set('rep-rating', r.rating);
  set('rep-msg', r.message);
  const nextBtn = document.getElementById('btn-next');
  if (nextBtn) {
    const hasNext = mission.state === 'complete' && missionIndex + 1 < MISSIONS.length;
    nextBtn.style.display = hasNext ? 'inline-block' : 'none';
    nextBtn.textContent = hasNext ? `NEXT MISSION - ${MISSIONS[missionIndex + 1].num} ${MISSIONS[missionIndex + 1].name}` : '';
  }
}

// --- Shot mode ----------------------------------------------------------------------------
// Deterministic poses for the screenshots. The plane is placed, the
// mission is staged, a few frames render, then window.__shotReady = true.
function applyShot() {
  const s = getShot(shotName);
  planeState.pos.set(s.plane.x, s.plane.y, s.plane.z);
  planeState.heading = s.plane.heading;
  planeState.pitch = s.plane.pitch;
  planeState.roll = s.plane.roll;
  planeState.speed = s.plane.speed;
  planeState.throttle = s.plane.throttle;
  planeState.fuel = 78;
  camMode = s.camera;
  document.body.dataset.cam = camMode;
  mission.state = 'flying';
  mission.score = s.score;
  mission.timeLeft = s.timeLeft;
  mission.ringIndex = s.ringsPassed;
  mission.ringsPassed = s.ringsPassed;
  mission.objective = s.objective;
  for (let i = 0; i < world.rings.length; i++) {
    world.rings[i].passed = i < s.ringsPassed;
  }
  for (let i = 0; i < world.beacons.length; i++) {
    if (i < s.beaconsRestored) restoreBeacon(world.beacons[i], world.runway.position);
  }
  mission.beaconsRestored = s.beaconsRestored;
  // Snap the camera so the first frame is already composed.
  updatePlaneMesh(0.016, 0);
  updateCamera(1, 0);
  hud.update(planeState, mission, world, 0.016);
  if (titleEl) titleEl.style.display = 'none';
  if (hudEl) hudEl.style.display = 'block'; // shots show the HUD
}

// --- Events -----------------------------------------------------------------------------------
function onFlightEvent(ev) {
  if (ev === 'crash') {
    audio.crash();
    failMission(mission, 'CRASHED');
    state = 'failed';
    endTimer = 2.4;
    hud.showMessage('Crashed! The skyway is still dark.', 3);
  } else if (ev === 'landed') {
    audio.land();
    hud.showMessage('Touchdown!', 2);
  } else if (ev === 'takeoff') {
    hud.showMessage('Airborne again!', 2);
  }
}

function onMissionEvent(ev) {
  if (ev === 'ring') {
    audio.ring();
    hud.showMessage(`Ring ${mission.ringIndex}/${world.rings.length} - nice flying!`, 1.8);
  } else if (ev === 'beacon') {
    audio.beacon();
    hud.showMessage('BEACON RESTORED', 2.5);
  } else if (ev === 'complete') {
    audio.finish();
    state = 'complete';
    endTimer = 1.6;
    if (missionIndex + 1 > unlocked && missionIndex + 1 < MISSIONS.length) {
      unlocked = missionIndex + 1;
      saveUnlocked();
    }
    hud.showMessage('Mission complete!', 2);
  } else if (ev === 'timeUp') {
    state = 'failed';
    endTimer = 2.4;
    hud.showMessage('Out of time! The skyway is still dark.', 3);
  }
}

// --- Main loop ----------------------------------------------------------------------------------
let last = performance.now();
let elapsed = 0;
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  frames++;

  input.update();

  // One-shot keys.
  if (input.wasPressed('Enter')) {
    if (state === 'title') startFlying();
    else if (state === 'complete' || state === 'failed') {
      if (reportEl) reportEl.style.display = 'none';
      showTitle();
    }
  }
  if (input.wasPressed('r') || input.wasPressed('R')) {
    if (state === 'crashed' || state === 'failed' || state === 'complete' || state === 'paused') {
      if (reportEl) reportEl.style.display = 'none';
      startFlying();
    } else if (state === 'flying') {
      startFlying(); // quick restart
    }
  }
  if (input.wasPressed('c') || input.wasPressed('C')) {
    camMode = camMode === 'chase' ? 'wide' : camMode === 'wide' ? 'cockpit' : 'chase';
    document.body.dataset.cam = camMode;
    hud.showMessage(camMode === 'cockpit' ? 'Cockpit view' : camMode === 'wide' ? 'Wide view' : 'Chase view', 1.2);
  }
  if (input.wasPressed('m') || input.wasPressed('M')) {
    audio.setMuted(!audio.isMuted());
    hud.showMessage(audio.isMuted() ? 'Sound off' : 'Sound on', 1.2);
  }
  if (input.wasPressed('Escape')) {
    if (state === 'flying') {
      state = 'paused';
      if (pauseEl) pauseEl.style.display = 'flex';
    } else if (state === 'paused') {
      state = 'flying';
      if (pauseEl) pauseEl.style.display = 'none';
    }
  }

  if (state === 'title') {
    updateTitleFlight(dt);
  } else if (state === 'flying' && !shotMode) {
    const fev = stepFlight(planeState, input, dt, world, missionDef.wind || 0);
    if (fev) onFlightEvent(fev);
    const mev = stepMission(mission, world, planeState, dt);
    if (mev) onMissionEvent(mev);
  } else if (state === 'failed' || state === 'complete') {
    endTimer -= dt;
    if (state === 'complete') planeState.speed = Math.max(0, planeState.speed - 20 * dt);
    if (endTimer <= 0) {
      showReport();
      state = state === 'complete' ? 'complete' : 'failed';
      endTimer = 9999; // wait on the report screen
    }
  }

  // World animation: clouds drift, rings pulse, particles fly.
  world.update(dt, elapsed);
  updatePlaneMesh(dt, elapsed);
  updateCamera(dt, elapsed);
  hud.update(planeState, mission, world, dt);
  audio.update(planeState.throttle, planeState.speed, planeState.stalled);
  renderer.render(scene, camera);
  input.endFrame();

  // Screenshot mode: signal readiness after a few settled frames.
  if (shotMode && !shotReadyFired && frames >= 6) {
    shotReadyFired = true;
    window.__shotReady = true;
    document.title = `shot:${shotName}`;
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Buttons on the title and report screens.
const btnStart = document.getElementById('btn-start');
if (btnStart) btnStart.addEventListener('click', startFlying);
const btnMenu = document.getElementById('btn-menu');
if (btnMenu) btnMenu.addEventListener('click', showTitle);
const btnAgain = document.getElementById('btn-again');
if (btnAgain) btnAgain.addEventListener('click', () => { if (reportEl) reportEl.style.display = 'none'; startFlying(); });
const btnNext = document.getElementById('btn-next');
if (btnNext) btnNext.addEventListener('click', () => {
  if (reportEl) reportEl.style.display = 'none';
  if (missionIndex + 1 < MISSIONS.length) selectMission(missionIndex + 1);
  startFlying();
});
const btnSettings = document.getElementById('btn-settings');
if (btnSettings) btnSettings.addEventListener('click', () => {
  if (settingsEl) settingsEl.style.display = settingsEl.style.display === 'flex' ? 'none' : 'flex';
});
const btnSettingsClose = document.getElementById('btn-settings-close');
if (btnSettingsClose) btnSettingsClose.addEventListener('click', () => {
  if (settingsEl) settingsEl.style.display = 'none';
});
const btnLog = document.getElementById('btn-log');
if (btnLog) btnLog.addEventListener('click', () => {
  hud.showMessage(`Flight log: ${unlocked} of ${MISSIONS.length} missions unlocked. Best score ${mission.score}.`, 4);
});
const volSlider = document.getElementById('vol');
if (volSlider) volSlider.addEventListener('input', (e) => audio.setVolume(e.target.value / 100));
const muteBtn = document.getElementById('btn-mute');
if (muteBtn) muteBtn.addEventListener('click', () => audio.setMuted(!audio.isMuted()));
const mouseToggle = document.getElementById('mouse-heading');
if (mouseToggle) mouseToggle.addEventListener('change', (e) => { input.state.mouseHeading = e.target.checked; });

// Debug handle for automated play-testing (not part of the game UI).
window.__lv09 = { planeState, mission, world, input };

// Boot.
if (shotMode) {
  applyShot();
  state = 'flying';
} else {
  showTitle();
  // Snap the camera to the attract-mode plane on load, so the title
  // opens on the aircraft instead of converging from far away.
  updateTitleFlight(0.016);
  updatePlaneMesh(0.016, 0);
  updateCamera(1, 0);
}
requestAnimationFrame(frame);
