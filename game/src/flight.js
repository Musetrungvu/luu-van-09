// LUU VAN 09: THE LAST SKYWAY - flight physics.
// One clear job: turn throttle, pitch, roll and yaw into a moving
// aircraft with real inertia. The plane never changes direction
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

export function stepFlight(p, input, dt, world, wind = 0) {
  if (p.crashed) return null;
  const s = input.state;

  if (s.throttleUp) p.throttle = Math.min(1, p.throttle + 0.55 * dt);
  if (s.throttleDown) p.throttle = Math.max(0, p.throttle - 0.55 * dt);
  const airbrake = s.airbrake ? 1 : 0;

  const accel = CFG.throttleAccel * p.throttle - CFG.drag * p.speed * 0.06 - airbrake * 16;
  p.speed += accel * dt;
  p.speed = Math.max(0, Math.min(CFG.maxSpeed + 12, p.speed));

  p.stalled = p.speed < CFG.minSpeed && !p.onGround;
  const pitchAuthority = p.stalled ? 0.25 : 1;

  const targetPitch = s.pitch * 0.42 * pitchAuthority + (p.stalled ? -0.35 : 0);
  const targetRoll = s.roll * 0.95;
  const rollEase = s.roll !== 0 ? CFG.rollEase : CFG.levelEase;
  const pitchEase = s.pitch !== 0 ? CFG.pitchEase : CFG.levelEase;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, pitchEase * dt);
  p.roll += (targetRoll - p.roll) * Math.min(1, rollEase * dt);
  const yawRate = -s.yaw * CFG.yawRate - Math.sin(p.roll) * CFG.turnCoordination * (p.speed / CFG.cruiseSpeed);
  p.heading += yawRate * dt;

  const ch = Math.cos(p.heading);
  const sh = Math.sin(p.heading);
  const cp = Math.cos(p.pitch);
  const sp = Math.sin(p.pitch);
  const vx = -sh * cp * p.speed;
  const vz = -ch * cp * p.speed;
  let vy = sp * p.speed;
  const liftFactor = Math.min(1, p.speed / CFG.cruiseSpeed);
  vy -= CFG.gravity * (1 - liftFactor) * 0.9 * dt;
  if (p.throttle < 0.15) vy -= 2.0 * dt;
  const groundH0 = terrainHeight(p.pos.x, p.pos.z);
  const clearance0 = p.pos.y - groundH0;
  p.groundEffect = clearance0 < 12 && !p.onGround;
  if (p.groundEffect && vy < 0) {
    const cushion = 1 - Math.min(1, clearance0 / 12) * 0.55;
    vy *= cushion;
  }
  p.verticalSpeed += (vy - p.verticalSpeed) * Math.min(1, 6 * dt);

  p.pos.x += vx * dt;
  p.pos.y += vy * dt;
  p.pos.z += vz * dt;
  if (wind) p.pos.x += wind * dt;

  const m = Math.max(Math.abs(p.pos.x), Math.abs(p.pos.z));
  if (m > 1050) {
    const back = Math.atan2(p.pos.x, p.pos.z);
    let dh = back - p.heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    p.heading += dh * 2.0 * dt;
  }
  if (p.pos.y > 500) {
    p.pos.y = 500;
    if (p.pitch > 0) p.pitch = 0;
  }

  const burn = CFG.fuelBurnIdle + (CFG.fuelBurn - CFG.fuelBurnIdle) * p.throttle;
  p.fuel = Math.max(0, p.fuel - burn * dt);
  if (p.fuel <= 0 && p.throttle > 0) p.throttle = Math.max(0, p.throttle - 0.3 * dt);

  const groundH = terrainHeight(p.pos.x, p.pos.z);
  const clearance = p.pos.y - groundH;
  const runway = world.runway;
  const onRunway =
    runway &&
    Math.abs(p.pos.x - runway.position.x) < runway.width / 2 + 1 &&
    Math.abs(p.pos.z - runway.position.z) < runway.length / 2 + 1;
  if (p.onGround) {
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
