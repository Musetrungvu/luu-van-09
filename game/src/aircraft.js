// LUU VAN 09: THE LAST SKYWAY - the LV-09 aircraft.
// One clear job: build the light transport from primitives, exactly to
// the brief silhouette: short rounded ivory fuselage, high dark-teal
// wing, two small engines under the wings, T-tail, dark blue-green
// cockpit glass, amber engine glow, LV-09 markings and a cloud logo.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';

function roundedBox(w, h, d, color, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, ...opts }));
  mesh.castShadow = false;
  return mesh;
}

// A canvas texture for the fuselage markings: LV-09, the number 09 and
// a small stylised cloud logo. Drawn once, used as decals on both sides.
function makeMarkingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = '#0f5257';
  ctx.font = '800 64px "Baloo 2", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LV-09', 24, 62);
  ctx.font = '800 44px "Baloo 2", sans-serif';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('09', 330, 62);
  // Small stylised cloud logo.
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(452, 52, 18, 0, Math.PI * 2);
  ctx.arc(472, 60, 14, 0, Math.PI * 2);
  ctx.arc(432, 62, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(420, 58, 66, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAircraft(scene) {
  const plane = new THREE.Group();
  const ivory = new THREE.MeshLambertMaterial({ color: CFG.fuselage });
  const teal = new THREE.MeshLambertMaterial({ color: CFG.wingTeal });
  const tealDark = new THREE.MeshLambertMaterial({ color: 0x0b3d40 });
  const glass = new THREE.MeshPhongMaterial({ color: CFG.glassColor, shininess: 120, specular: 0x99ccff, transparent: true, opacity: 0.55 });
  const cyan = new THREE.MeshBasicMaterial({ color: CFG.trimCyan });
  const amber = new THREE.MeshBasicMaterial({ color: CFG.amber });

  // Fuselage: short and slightly rounded. A lathe gives the barrel
  // profile (rounded nose, tapered tail). Forward is -Z. Slim and
  // long enough to read as a body from the chase view, not a ball.
  const pts = [];
  const profile = [
    [0.0, 0.0], [0.35, 0.4], [0.65, 0.9], [0.8, 1.6], [0.85, 2.5],
    [0.8, 3.5], [0.68, 4.6], [0.5, 5.6], [0.3, 6.6], [0.0, 7.5],
  ];
  for (const [r, y] of profile) pts.push(new THREE.Vector2(r, y));
  const fuselage = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), ivory);
  // Lathe axis +Y maps to +Z, so the nose (y=0) sits at -Z and the
  // tapered tail (y=7.5) at +Z.
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -3.8;
  plane.add(fuselage);
  // Rounded nose cap.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 14), ivory);
  nose.scale.set(1, 1, 0.7);
  nose.position.set(0, 0.05, -3.95);
  plane.add(nose);
  // Cyan trim stripe along the fuselage.
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 5.2, 20, 1, true), new THREE.MeshBasicMaterial({ color: CFG.trimCyan, transparent: true, opacity: 0.9 }));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, -0.12, -0.8);
  plane.add(stripe);
  // Cockpit glass: dark blue-green canopy on the nose.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 12), glass);
  canopy.scale.set(0.92, 0.68, 1.45);
  canopy.position.set(0, 0.55, -2.4);
  plane.add(canopy);
  // High wing: dark teal, mounted on top of the fuselage.
  const wing = roundedBox(11.5, 0.22, 2.1, CFG.wingTeal);
  wing.position.set(0, 0.95, -0.35);
  plane.add(wing);
  // Wingtip nav lights (cyan) and small tip fences.
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), cyan);
    tip.position.set(s * 5.75, 0.95, -0.35);
    plane.add(tip);
    const fence = roundedBox(0.08, 0.55, 1.1, CFG.wingTeal);
    fence.position.set(s * 5.7, 1.15, -0.35);
    plane.add(fence);
  }
  // Two small engines under the wings, with propellers and amber glow.
  const propellers = [];
  const engineGlow = [];
  for (const s of [-1, 1]) {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 2.2, 14), ivory);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(s * 3.4, 0.35, -0.6);
    plane.add(nacelle);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14), tealDark);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(s * 3.4, 0.35, -1.75);
    plane.add(intake);
    // Propeller hub + two blades + blur disc.
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 10), tealDark);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(s * 3.4, 0.35, -1.85);
    plane.add(hub);
    const blades = new THREE.Group();
    const b1 = roundedBox(0.16, 3.0, 0.08, 0x2a2a2a);
    const b2 = roundedBox(3.0, 0.16, 0.08, 0x2a2a2a);
    blades.add(b1, b2);
    blades.position.set(s * 3.4, 0.35, -1.95);
    plane.add(blades);
    propellers.push(blades);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04, side: THREE.DoubleSide, depthWrite: false }),
    );
    disc.position.set(s * 3.4, 0.35, -1.95);
    plane.add(disc);
    plane.userData['disc' + s] = disc;
    // Amber engine glow at the rear of the nacelle (a small disc; no
    // point light here - a light that close would blast the nacelle
    // yellow and read as two bright circles from the chase view).
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), new THREE.MeshBasicMaterial({ color: CFG.amber, transparent: true, opacity: 0.5 }));
    glow.position.set(s * 3.4, 0.35, 0.55);
    plane.add(glow);
    engineGlow.push(glow);
  }
  // T-tail: tall fin with the horizontal stabiliser on top.
  const fin = roundedBox(0.22, 2.6, 1.7, CFG.wingTeal);
  fin.position.set(0, 1.3, 3.2);
  plane.add(fin);
  const stab = roundedBox(4.2, 0.16, 1.1, CFG.wingTeal);
  stab.position.set(0, 2.55, 3.2);
  plane.add(stab);
  // Two tail nav lights (amber) on the stabiliser tips.
  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), amber);
    tl.position.set(s * 2.1, 2.55, 3.2);
    plane.add(tl);
  }
  // Strobe bulb on the tail cone.
  const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  strobeBulb.position.set(0, 0.1, 3.75);
  plane.add(strobeBulb);
  // Landing gear: visible when slow or landing (toggled by the game).
  const gear = new THREE.Group();
  const gearMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), gearMat);
    leg.position.set(s * 1.1, -1.0, -0.9);
    gear.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), gearMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 1.1, -1.55, -0.9);
    gear.add(wheel);
  }
  const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8), gearMat);
  noseLeg.position.set(0, -1.0, -2.0);
  gear.add(noseLeg);
  const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), gearMat);
  noseWheel.rotation.z = Math.PI / 2;
  noseWheel.position.set(0, -1.5, -2.0);
  gear.add(noseWheel);
  gear.visible = false;
  plane.add(gear);

  // Fuselage markings: LV-09 + 09 + cloud logo on both sides.
  const tex = makeMarkingTexture();
  const decalMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), decalMat);
    decal.position.set(s * 1.02, 0.15, -0.4);
    decal.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.add(decal);
  }
  // Side windows: small dark panes along the cabin, so the fuselage
  // reads as a passenger cabin and not a blank tube.
  const winMat = new THREE.MeshPhongMaterial({ color: 0x1a2e38, shininess: 90, specular: 0x88aacc });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.7), winMat);
      win.position.set(s * 0.86, 0.25, -1.4 + i * 0.95);
      plane.add(win);
    }
  }

  plane.userData = { ...plane.userData, propellers, engineGlow, strobeBulb, gear };
  scene.add(plane);
  return plane;
}

// Spin the propellers and scale the engine glow with throttle.
export function updatePropeller(plane, dt, throttle) {
  const spin = 6 + throttle * 34;
  for (const p of plane.userData.propellers) p.rotation.z += spin * dt;
  const glow = 0.35 + throttle * 0.35;
  for (const g of plane.userData.engineGlow) g.material.opacity = glow;
  for (const s of [-1, 1]) {
    const d = plane.userData['disc' + s];
    if (d) d.material.opacity = 0.02 + throttle * 0.04;
  }
}

// Blink the tail strobe; keep the nav lights steady.
export function updateLights(plane, t) {
  const on = (t % 1.1) < 0.12;
  plane.userData.strobeBulb.material.color.set(on ? 0xffffff : 0x555555);
}

// Show or hide the landing gear (down when slow or on the ground).
export function setGear(plane, down) {
  plane.userData.gear.visible = down;
}
