// LUU VAN 09: THE LAST SKYWAY - flight physics.
// One clear job: turn throttle, pitch, roll and yaw into a moving
// aircraft with real inertia. The plane never changes direction
// instantly like a 2D sprite: banking starts a turn, the nose follows
// gradually, the camera tilts, and releasing the keys slowly returns
// the plane to level flight. Speed is m/s, altitude is metres, and the
// HUD shows km/h and metres.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';
import { terrainHeight } from './world.js';

export function createPlaneState(spawn) {
  return {
    pos: new THREE.Vector3(spawn.position.x, spawn.position.y, spawn.position.z),
    heading: spawn.heading ?? 0, // radians, 0 = north (-Z)
    pitch: 0, // radians, positive = nose up
    roll: 0, // radians, positive = right wing down
    speed: spawn.speed ?? 48, // m/s
    throttle: 0.55,
    verticalSpeed: 0,
    fuel: CFG.fuelMax,
    damage: 0,
    onGround: false,
    stalled: false,
    crashed: false,
    landed: false,
    groundEffect: false,
  };
}

// Advance the plane by dt seconds. Returns an event string when
// something notable happened ('crash', 'landed', 'stall', 'ground',
// 'takeoff') or null. `runway` is the world runway handle (or null).
export function stepFlight(p, input, dt, world, wind = 0) {
  if (p.crashed) return null;
  const s = input.state;

  // Throttle: Shift up, Ctrl down. Airbrake (Space) adds heavy drag.
  if (s.throttleUp) p.throttle = Math.min(1, p.throttle + 0.55 * dt);
  if (s.throttleDown) p.throttle = Math.max(0, p.throttle - 0.55 * dt);
  const airbrake = s.airbrake ? 1 : 0;

  // Speed: throttle pushes forward, drag pulls back, airbrake brakes hard.
  const accel = CFG.throttleAccel * p.throttle - CFG.drag * p.speed * 0.06 - airbrake * 16;
  p.speed += accel * dt;
  p.speed = Math.max(0, Math.min(CFG.maxSpeed + 12, p.speed));

  // Stall: below min speed the wing stops flying and the nose drops.
  p.stalled = p.speed < CFG.minSpeed && !p.onGround;
  const pitchAuthority = p.stalled ? 0.25 : 1;

  // Attitude with inertia: ease toward the target roll/pitch, and when
  // the stick is released, ease slowly back to level (never instantly).
  const targetPitch = s.pitch * 0.42 * pitchAuthority + (p.stalled ? -0.35 : 0);
  const targetRoll = s.roll * 0.95;
  const rollEase = s.roll !== 0 ? CFG.rollEase : CFG.levelEase;
  const pitchEase = s.pitch !== 0 ? CFG.pitchEase : CFG.levelEase;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, pitchEase * dt);
  p.roll += (targetRoll - p.roll) * Math.min(1, rollEase * dt);
  // Yaw: rudder plus a coordinated turn from bank - the nose follows
  // the bank gradually, which is what makes a turn feel like flying.
  // Note the sign: the math heading is the negative of the compass
  // heading, so a right bank (roll > 0) must DECREASE the heading to
  // turn right, and ArrowRight must do the same.
  const yawRate = -s.yaw * CFG.yawRate - Math.sin(p.roll) * CFG.turnCoordination * (p.speed / CFG.cruiseSpeed);
  p.heading += yawRate * dt;

  // Velocity from heading, pitch and speed.
  const ch = Math.cos(p.heading);
  const sh = Math.sin(p.heading);
  const cp = Math.cos(p.pitch);
  const sp = Math.sin(p.pitch);
  const vx = -sh * cp * p.speed;
  const vz = -ch * cp * p.speed;
  let vy = sp * p.speed;
  // Gravity pulls down when slow; lift holds the plane up when fast.
  const liftFactor = Math.min(1, p.speed / CFG.cruiseSpeed);
  vy -= CFG.gravity * (1 - liftFactor) * 0.9 * dt;
  if (p.throttle < 0.15) vy -= 2.0 * dt;
  // Ground effect: close to the ground the wing rides on a cushion
  // of air, so the sink rate softens and a landing flares instead of
  // dropping. Strongest over the runway approach, gentle elsewhere.
  const groundH0 = terrainHeight(p.pos.x, p.pos.z);
  const clearance0 = p.pos.y - groundH0;
  p.groundEffect = clearance0 < 12 && !p.onGround;
  if (p.groundEffect && vy < 0) {
    const cushion = 1 - Math.min(1, clearance0 / 12) * 0.55;
    vy *= cushion;
  }
  // Smooth the vertical-speed readout so the V/S gauge and the HUD
  // do not jitter frame to frame.
  p.verticalSpeed += (vy - p.verticalSpeed) * Math.min(1, 6 * dt);

  p.pos.x += vx * dt;
  p.pos.y += vy * dt;
  p.pos.z += vz * dt;
  // Crosswind pushes the plane sideways (mission 02).
  if (wind) p.pos.x += wind * dt;

  // Firm world bounds: the terrain is a 2600x2600 square, so its edge
  // is max(|x|,|z|)=1300. The farthest ring sits at max(|x|,|z|)=800,
  // so the boundary starts at 1050 (well beyond every ring) and steers
  // the plane back hard enough to beat counter-steering. A circular
  // r>1000 bound would block the far rings, so the square edge is used.
  // Note the sign: the return heading is atan2(x, z) - the old code
  // used atan2(-x, -z), which points AWAY from the valley, so the old
  // bound did nothing when flying straight out (and that is why the
  // plane could leave the map).
  const m = Math.max(Math.abs(p.pos.x), Math.abs(p.pos.z));
  if (m > 1050) {
    const back = Math.atan2(p.pos.x, p.pos.z);
    let dh = back - p.heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    p.heading += dh * 2.0 * dt;
  }
  // Ceiling.
  if (p.pos.y > 500) {
    p.pos.y = 500;
    if (p.pitch > 0) p.pitch = 0;
  }

  // Fuel burn.
  const burn = CFG.fuelBurnIdle + (CFG.fuelBurn - CFG.fuelBurnIdle) * p.throttle;
  p.fuel = Math.max(0, p.fuel - burn * dt);
  if (p.fuel <= 0 && p.throttle > 0) p.throttle = Math.max(0, p.throttle - 0.3 * dt);

  // Ground contact.
  const groundH = terrainHeight(p.pos.x, p.pos.z);
  const clearance = p.pos.y - groundH;
  const runway = world.runway;
  const onRunway =
    runway &&
    Math.abs(p.pos.x - runway.position.x) < runway.width / 2 + 1 &&
    Math.abs(p.pos.z - runway.position.z) < runway.length / 2 + 1;
  if (p.onGround) {
    // Rolling on the runway: brake or roll out, or take off again.
    p.pos.y = groundH + 1.2;
    p.pitch += (0 - p.pitch) * Math.min(1, 2 * dt);
    p.roll += (0 - p.roll) * Math.min(1, 2 * dt);
    p.speed = Math.max(0, p.speed - (airbrake ? 26 : 8) * dt);
    if (p.throttle > 0.75 && p.speed > CFG.minSpeed * 1.15) {
      p.onGround = false;
      p.landed = false;
      return 'takeoff';
    }
    return null;
  }
  if (clearance <= 1.2) {
    const gentle = Math.abs(vy) < 5 && Math.abs(p.roll) < 0.3 && Math.abs(p.pitch) < 0.25;
    if (onRunway && gentle && p.speed < 60) {
      p.pos.y = groundH + 1.2;
      p.speed = Math.max(0, p.speed - (airbrake ? 26 : 10) * dt);
      p.onGround = true;
      p.landed = true;
      return 'landed';
    }
    if (clearance <= 0.4) {
      p.crashed = true;
      p.damage = CFG.damageMax;
      return 'crash';
    }
    p.pos.y = groundH + 1.2;
    return 'ground';
  }
  return null;
}

// Reset the plane to a spawn point after a crash or a restart.
export function resetPlane(p, spawn) {
  p.pos.set(spawn.position.x, spawn.position.y, spawn.position.z);
  p.heading = spawn.heading ?? 0;
  p.pitch = 0;
  p.roll = 0;
  p.speed = spawn.speed ?? 48;
  p.throttle = 0.55;
  p.fuel = CFG.fuelMax;
  p.damage = 0;
  p.onGround = false;
  p.stalled = false;
  p.crashed = false;
  p.landed = false;
  p.groundEffect = false;
}
