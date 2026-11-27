// LUU VAN 09 - LV-09 light transport, rebuilt (v6). Real modeling:
// lathe fuselage with the canopy hump in the profile, flush
// lathe-segment glass, a lofted airfoil wing, lathe nacelles,
// shaped extruded prop blades. Ivory body, teal wing and tail,
// cyan trim, amber lights, LV-09 decals. Forward is -Z; the chase
// camera sees the plane from a 3/4 rear angle.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}
function std(color, roughness = 0.4, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// Lofted wing: NACA-style airfoil sections lofted root to tip, with
// taper, sweep and dihedral. One BufferGeometry per half; the halves
// meet at the centreline so the span reads as one wing.
function loftWing(span, rc, tc, rt, tt, zLE, sweep, yBase, dih, mat, side) {
  const half = span / 2;
  const us = [0, 0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95, 1];
  const pos = [], idx = [];
  const NP = us.length * 2 - 2;
  [0, 0.55, 1].forEach((f, si) => {
    const x = side * f * half, c = rc + (tc - rc) * f;
    const t = rt + (tt - rt) * f, z0 = zLE + sweep * f * half;
    const y0 = yBase + dih * f * half;
    const th = u => 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u);
    const cb = u => 0.08 * c * u * (1 - u);
    for (const u of us) pos.push(x, y0 + cb(u) + th(u), z0 + u * c);
    for (let i = us.length - 2; i >= 1; i--) pos.push(x, y0 + cb(us[i]) - th(us[i]), z0 + us[i] * c);
    if (si > 0) for (let j = 0; j < NP; j++) {
      const k = (j + 1) % NP, a = (si - 1) * NP + j, b = (si - 1) * NP + k;
      const d = si * NP + j, e = si * NP + k;
      idx.push(a, b, e, a, e, d);
    }
  });
  let cx = 0, cy = 0, cz = 0;
  for (let j = 0; j < NP; j++) {
    cx += pos[(2 * NP + j) * 3]; cy += pos[(2 * NP + j) * 3 + 1]; cz += pos[(2 * NP + j) * 3 + 2];
  }
  pos.push(cx / NP, cy / NP, cz / NP);
  const ci = pos.length / 3 - 1;
  for (let j = 0; j < NP; j++) idx.push(ci, 2 * NP + j, 2 * NP + (j + 1) % NP);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const normals = new Float32Array(pos.length);
  for (let si = 0; si < 3; si++) for (let j = 0; j < NP; j++) {
    const vi = si * NP + j;
    normals[vi * 3 + 1] = j < us.length ? 1 : -1;
  }
  normals[ci * 3] = side;
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

// A swept vertical plate: chord along Z, height along Y, thin in X.
// Used for the fin, the dorsal and the engine pylons.
function sweptFin(height, baseChord, tipChord, thickness, material) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(baseChord, 0);
  s.lineTo(baseChord - 0.55, height);
  s.lineTo(baseChord - tipChord - 0.15, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness / 2, 0, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

// Fuselage profile (radius, length): rounded nose, a gentle canopy
// hump at y 2.4-3.3, long cabin, smooth taper to the tail tip.
const PROF = [
  [0.02, 0], [0.3, 0.18], [0.52, 0.55], [0.66, 1], [0.74, 1.5],
  [0.78, 2], [0.8, 2.4], [0.84, 2.9], [0.82, 3.3], [0.78, 3.8],
  [0.74, 4.4], [0.68, 5], [0.6, 5.7], [0.5, 6.4], [0.4, 7.1],
  [0.28, 7.7], [0.14, 8.15], [0.02, 8.4],
];
const profPts = (a, b, off) => PROF.filter(p => p[1] >= a && p[1] <= b)
  .map(([r, y]) => new THREE.Vector2(r + off, y));

// A lathe part sharing the fuselage transform (local y is the length
// axis, nose 0, tail 8.4; rotation puts the nose at -Z). A phi range
// carves a band out of the full revolution: top for the canopy,
// upper sides for the windows, a thin side stripe for the cheatline.
function lathePart(pts, seg, mat, phiStart = 0, phiLen = Math.PI * 2, shadow = true) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg, phiStart, phiLen), mat);
  m.rotation.x = Math.PI / 2;
  m.scale.set(1, 1, 0.88);
  m.position.z = -4.2;
  m.castShadow = shadow;
  return m;
}

// Fuselage markings: big LV-09, the number 09 and a small cloud logo.
function makeMarkingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0e4d55';
  ctx.font = '800 140px "Baloo 2", sans-serif';
  ctx.fillText('LV-09', 24, 118);
  ctx.fillStyle = '#0891b2';
  ctx.font = '800 112px "Baloo 2", sans-serif';
  ctx.fillText('09', 600, 118);
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(830, 100, 42, 0, Math.PI * 2);
  ctx.arc(890, 118, 32, 0, Math.PI * 2);
  ctx.arc(775, 122, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(745, 112, 178, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fin number: ivory "09" on the teal tail fin.
function makeFinTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#f7f1e2';
  ctx.font = '800 150px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('09', 128, 132);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAircraft(scene) {
  const plane = new THREE.Group();
  const ivory = new THREE.MeshPhysicalMaterial({ color: CFG.fuselage, roughness: 0.35, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  const teal = std(CFG.wingTeal, 0.42, 0.28);
  const tealLight = std(CFG.wingTealLight, 0.45, 0.25);
  const tealDark = lam(0x0a363c);
  const glass = new THREE.MeshPhysicalMaterial({ color: CFG.glassColor, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9 });
  const cyan = new THREE.MeshBasicMaterial({ color: CFG.trimCyan });
  const amber = new THREE.MeshBasicMaterial({ color: CFG.amber });
  const dark = lam(0x4a5158);

  // Fuselage: one sculpted lathe, nose to tail tip. The canopy hump
  // is in the profile, so the glass sits flush on the body.
  plane.add(lathePart(profPts(0, 8.4, 0), 28, ivory));
  // Cockpit glass: a lathe band over the hump, flush with the skin.
  plane.add(lathePart(profPts(1.9, 3.4, 0.012), 12, glass, Math.PI - 0.95, 1.9, false));
  // Cabin windows and cyan cheatline: glossy bands on both sides
  // that follow the fuselage taper.
  for (const s of [-1, 1]) {
    plane.add(lathePart(profPts(3.6, 5.8, 0.012), 8, glass, s > 0 ? 1.8 : Math.PI * 2 - 2.3, 0.5, false));
    plane.add(lathePart(profPts(3.5, 5.9, 0.015), 8, cyan, s > 0 ? 1.1 : Math.PI * 2 - 1.25, 0.15, false));
  }
  // Teal keel under the cabin, following the fuselage curve.
  plane.add(lathePart(profPts(2.0, 6.0, 0.01), 8, teal, -0.5, 1.0, false));

  // ONE lofted wing: real airfoil sections, taper, sweep, dihedral.
  // The root is sunk INTO the fuselage crown (yBase 0.60, below the
  // crown at ~0.70) so the wing grows out of the body instead of
  // resting on top of it; the tips rise 4 deg.
  const wingMat = std(0x2a9db5, 0.45, 0.2);
  wingMat.emissive = new THREE.Color(0x0a3a42);
  wingMat.emissiveIntensity = 0.35;
  wingMat.side = THREE.DoubleSide;
  const dihedral = 0.07;
  for (const s of [-1, 1]) {
    plane.add(loftWing(11.5, 2.6, 1.2, 0.22, 0.08, -1.65, 0.13, 0.60, dihedral, wingMat, s));
    const tipY = 0.60 + 5.75 * dihedral;
    const winglet = sweptFin(0.85, 0.9, 0.5, 0.1, tealLight);
    winglet.position.set(s * 5.7, tipY - 0.05, -0.65);
    plane.add(winglet);
    const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), cyan);
    tipLight.position.set(s * 5.78, tipY, -0.35);
    plane.add(tipLight);
  }

  // Wing-root fairing: a low, wide ivory ellipsoid that fills the
  // crease where the wing meets the fuselage crown, so the joint
  // reads as one smooth blend. It stays below the wing top surface.
  const fairing = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), ivory);
  fairing.scale.set(0.75, 0.20, 1.35);
  fairing.position.set(0, 0.52, -0.35);
  fairing.castShadow = true;
  plane.add(fairing);

  // Two engines under the wing: lathe nacelles on swept pylons,
  // torus intakes, spinner cones, shaped twisted prop blades.
  const propellers = [];
  const engineGlow = [];
  const nacProf = [[0.3, 0], [0.4, 0.15], [0.46, 0.5], [0.48, 1], [0.44, 1.6], [0.36, 2.1], [0.28, 2.45], [0.22, 2.6]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.08, 0.1);
  bladeShape.lineTo(0.08, 0.1);
  bladeShape.quadraticCurveTo(0.11, 0.7, 0.07, 1.15);
  bladeShape.quadraticCurveTo(0.05, 1.32, 0, 1.33);
  bladeShape.quadraticCurveTo(-0.05, 1.32, -0.07, 1.15);
  bladeShape.quadraticCurveTo(-0.11, 0.7, -0.08, 0.1);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
  bladeGeo.translate(0, 0, -0.0225);
  const tipShape = new THREE.Shape();
  tipShape.moveTo(-0.075, 0);
  tipShape.lineTo(0.075, 0);
  tipShape.lineTo(0.06, 0.3);
  tipShape.quadraticCurveTo(0, 0.36, -0.06, 0.3);
  tipShape.closePath();
  const tipGeo = new THREE.ExtrudeGeometry(tipShape, { depth: 0.05, bevelEnabled: false });
  tipGeo.translate(0, 0, -0.025);
  for (const s of [-1, 1]) {
    const x = s * 3.6;
    const pylon = sweptFin(0.35, 1.2, 0.85, 0.12, teal);
    pylon.position.set(x, 0.78, -1.15);
    plane.add(pylon);
    const nacelle = new THREE.Mesh(new THREE.LatheGeometry(nacProf, 18), ivory);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(x, 0.42, -1.85);
    nacelle.castShadow = true;
    plane.add(nacelle);
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 18), tealDark);
    intake.position.set(x, 0.42, -1.85);
    plane.add(intake);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), tealDark);
    face.position.set(x, 0.42, -1.86);
    plane.add(face);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 12), teal);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(x, 0.42, -2.0);
    plane.add(spinner);
    const blades = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Group();
      const bm = new THREE.Mesh(bladeGeo, dark);
      bm.rotation.y = 0.35;
      blade.add(bm);
      const tm = new THREE.Mesh(tipGeo, cyan);
      tm.rotation.y = 0.35;
      tm.position.y = 1.02;
      blade.add(tm);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blades.add(blade);
    }
    blades.position.set(x, 0.42, -2.12);
    plane.add(blades);
    propellers.push(blades);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 28),
      new THREE.MeshBasicMaterial({ color: 0xdfe8ec, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    );
    disc.position.set(x, 0.42, -2.12);
    plane.add(disc);
    plane.userData['disc' + s] = disc;
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 14),
      new THREE.MeshBasicMaterial({ color: CFG.amber, transparent: true, opacity: 0.55 }),
    );
    glow.position.set(x, 0.42, 0.76);
    plane.add(glow);
    engineGlow.push(glow);
  }

  // T-tail: swept fin with a dorsal extension ahead of it, a small
  // lofted stabiliser on top, mid-teal so the tail never swamps
  // the fuselage from the rear. The fin and dorsal roots are sunk
  // to the fuselage centreline (y -0.1) so they grow out of the
  // tail cone instead of floating above it; their tops stay where
  // they were, and the stabiliser overlaps the fin top.
  const finDark = std(0x1a7580, 0.5, 0.2);
  finDark.side = THREE.DoubleSide;
  const fin = sweptFin(2.95, 1.6, 0.7, 0.18, finDark);
  fin.position.set(0, -0.1, 2.6);
  plane.add(fin);
  const dorsal = sweptFin(1.6, 1.5, 0.7, 0.12, finDark);
  dorsal.position.set(0, -0.1, 1.5);
  plane.add(dorsal);
  const stab = new THREE.Group();
  for (const s of [-1, 1]) stab.add(loftWing(3.6, 1.0, 0.6, 0.1, 0.06, -0.5, 0.1, 0, 0, finDark, s));
  stab.position.set(0, 2.85, 3.6);
  plane.add(stab);
  const finTex = makeFinTexture();
  const finMat = new THREE.MeshBasicMaterial({ map: finTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  for (const s of [-1, 1]) {
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), finMat);
    num.position.set(s * 0.12, 1.6, 3.5);
    num.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.add(num);
  }
  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), amber);
    tl.position.set(s * 1.8, 2.85, 3.6);
    plane.add(tl);
  }
  const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  strobeBulb.position.set(0, 0.15, 4.25);
  plane.add(strobeBulb);

  // Landing gear with teardrop fairings that flow into the fuselage.
  const gear = new THREE.Group();
  const gearMat = lam(0x333333);
  const spatShape = new THREE.Shape();
  spatShape.moveTo(0, -0.5);
  spatShape.quadraticCurveTo(0.34, -0.28, 0.3, 0.12);
  spatShape.quadraticCurveTo(0.26, 0.5, 0, 0.55);
  spatShape.quadraticCurveTo(-0.26, 0.5, -0.3, 0.12);
  spatShape.quadraticCurveTo(-0.34, -0.28, 0, -0.5);
  const spatGeo = new THREE.ExtrudeGeometry(spatShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  spatGeo.rotateY(Math.PI / 2);
  spatGeo.translate(-0.11, 0, 0);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.1, 8), gearMat);
    leg.position.set(s * 1.1, -1.0, -0.9);
    gear.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), gearMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 1.1, -1.55, -0.9);
    gear.add(wheel);
    const spat = new THREE.Mesh(spatGeo, teal);
    spat.position.set(s * 1.1, -1.45, -0.9);
    gear.add(spat);
  }
  const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 8), gearMat);
  noseLeg.position.set(0, -1.0, -2.0);
  gear.add(noseLeg);
  const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), gearMat);
  noseWheel.rotation.z = Math.PI / 2;
  noseWheel.position.set(0, -1.5, -2.0);
  gear.add(noseWheel);
  const noseSpat = new THREE.Mesh(spatGeo, teal);
  noseSpat.scale.setScalar(0.8);
  noseSpat.position.set(0, -1.42, -2.0);
  gear.add(noseSpat);
  gear.visible = false;
  plane.add(gear);

  // Fuselage markings: LV-09 + 09 + cloud logo on both sides.
  const tex = makeMarkingTexture();
  const decalMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), decalMat);
    decal.position.set(s * 0.84, -0.12, -0.55);
    decal.rotation.y = s * (Math.PI / 2 - 0.02);
    plane.add(decal);
  }

  // The LV-09 is the hero: scale the whole aircraft up 25% so it
  // fills the frame from the chase camera (see CFG chaseDistance).
  plane.scale.setScalar(1.25);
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
    if (d) d.material.opacity = 0.06 + throttle * 0.08;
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
