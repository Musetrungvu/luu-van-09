// LUU VAN 09: THE LAST SKYWAY - the LV-09 aircraft (v2 visual overhaul).
// One clear job: build the light transport so it reads as the hero of
// the game, not a bundle of bars. The fuselage is a sculpted lathe
// (bulbous nose, cabin swell, tapered tail cone) with a belly fairing
// and a dorsal fin; the wing and the T-tail stabiliser are extruded
// planforms with rounded tips; the engines are capsule nacelles with
// spinners, three-blade props and amber exhausts. Ivory-white body,
// dark teal wings, cyan trim, amber lights, LV-09 decals and a cloud
// logo. Forward is -Z; the chase camera sees the plane from a 3/4
// rear angle, so the fuselage side and its markings are visible.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function std(color, roughness = 0.4, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// A wing or stabiliser planform: span along X, chord along Z (leading
// edge forward), rounded tips, slight taper. Built once, used for the
// main wing and the T-tail stabiliser.
function planform(span, rootChord, tipChord, thickness, material) {
  const half = span / 2;
  const rc = rootChord / 2;
  const tc = tipChord / 2;
  const s = new THREE.Shape();
  s.moveTo(-half, -tc);
  s.quadraticCurveTo(-half - 0.22, 0, -half, tc); // rounded left tip
  s.lineTo(-0.4, rc); // leading edge to the root
  s.quadraticCurveTo(0, rc + 0.06, 0.4, rc);
  s.lineTo(half, tc); // leading edge to the right tip
  s.quadraticCurveTo(half + 0.22, 0, half, -tc); // rounded right tip
  s.lineTo(0.4, -rc); // trailing edge to the root
  s.quadraticCurveTo(0, -rc - 0.06, -0.4, -rc);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2); // planform y -> -z (leading edge forward), depth -> +y
  geo.translate(0, -thickness / 2, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = false;
  return mesh;
}

// A swept vertical fin: chord along Z, height along Y, thin in X.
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
  geo.rotateY(-Math.PI / 2); // shape x (chord) -> +z (aft), depth -> -x
  geo.translate(thickness / 2, 0, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = false;
  return mesh;
}

// The fuselage markings: big LV-09, the number 09 and a small
// stylised cloud logo, drawn once on a transparent canvas.
function makeMarkingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0e4d55';
  ctx.font = '800 118px "Baloo 2", sans-serif';
  ctx.fillText('LV-09', 30, 118);
  ctx.fillStyle = '#0891b2';
  ctx.font = '800 96px "Baloo 2", sans-serif';
  ctx.fillText('09', 560, 118);
  // Small stylised cloud logo.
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

// The fin number: ivory "09" on the teal tail fin.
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
  const ivory = std(CFG.fuselage, 0.32, 0.12);
  const teal = std(CFG.wingTeal, 0.42, 0.28);
  const tealLight = std(CFG.wingTealLight, 0.45, 0.25);
  const tealDark = lam(0x0a363c);
  const glass = new THREE.MeshPhongMaterial({
    color: CFG.glassColor,
    shininess: 200,
    specular: 0xaaccff,
    transparent: true,
    opacity: 0.82,
  });
  const cyan = new THREE.MeshBasicMaterial({ color: CFG.trimCyan });
  const amber = new THREE.MeshBasicMaterial({ color: CFG.amber });
  const dark = lam(0x4a5158); // prop blades: mid-grey so the spinning disc reads

  // Fuselage: a sculpted lathe - rounded nose, cabin swell, tapered
  // tail cone. Slightly flattened (wider than tall) for a modern
  // commuter look. Nose (y=0) sits at -Z, tail tip at +Z.
  const profile = [
    [0.0, 0.0], [0.28, 0.22], [0.52, 0.7], [0.7, 1.35], [0.8, 2.1],
    [0.85, 2.9], [0.83, 3.7], [0.74, 4.6], [0.6, 5.5], [0.44, 6.4],
    [0.26, 7.1], [0.0, 7.7],
  ];
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const fuselage = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), ivory);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.scale.set(1, 1, 0.88); // flatten vertically (local z -> world y)
  fuselage.position.z = -3.8;
  plane.add(fuselage);
  // Rounded nose cap, slightly proud.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), ivory);
  nose.scale.set(1, 0.88, 0.72);
  nose.position.set(0, 0.02, -3.92);
  plane.add(nose);
  // Belly fairing: a smooth teal keel under the cabin that breaks the
  // tube look from below and from the rear three-quarter view.
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), teal);
  belly.scale.set(0.62, 0.42, 2.1);
  belly.position.set(0, -0.72, -0.3);
  plane.add(belly);
  // Dark anti-glare panel under the cockpit glass.
  const glare = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), tealDark);
  glare.scale.set(0.9, 0.5, 1.3);
  glare.position.set(0, 0.18, -3.1);
  plane.add(glare);
  // Cockpit glass: a big glossy canopy, proud of the nose.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 14), glass);
  canopy.scale.set(0.95, 0.62, 1.5);
  canopy.position.set(0, 0.58, -2.4);
  plane.add(canopy);
  // Cabin windows: one long glossy strip per side, a modern commuter.
  const winMat = new THREE.MeshPhongMaterial({ color: 0x16303e, shininess: 160, specular: 0x88aacc });
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 2.7), winMat);
    strip.position.set(s * 0.84, 0.3, -0.55);
    plane.add(strip);
  }
  // Cyan cheatline: a thin bright stripe along the fuselage that
  // catches the eye from the side and the rear.
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 4.6, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: CFG.trimCyan, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 1);
  stripe.position.set(0, -0.28, -0.9);
  plane.add(stripe);

  // High wing: extruded planform, dark teal, mounted on the cabin roof.
  const wing = planform(11.5, 2.7, 1.5, 0.22, teal);
  wing.position.set(0, 0.98, -0.35);
  plane.add(wing);
  // Wingtip fences and cyan tip lights.
  for (const s of [-1, 1]) {
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.2), tealLight);
    fence.position.set(s * 5.72, 1.2, -0.35);
    plane.add(fence);
    const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), cyan);
    tipLight.position.set(s * 5.78, 0.98, -0.35);
    plane.add(tipLight);
    // Winglet: a small upturned fin at each tip, chord matching the tip.
    const winglet = sweptFin(0.85, 0.9, 0.5, 0.1, tealLight);
    winglet.position.set(s * 5.7, 0.95, -0.5);
    plane.add(winglet);
  }

  // Two engines under the wings: capsule nacelles, intake rings,
  // spinner cones, three-blade props with cyan tips, amber exhausts.
  const propellers = [];
  const engineGlow = [];
  for (const s of [-1, 1]) {
    const x = s * 3.4;
    // Pylon joining the nacelle to the wing.
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 1.4), teal);
    pylon.position.set(x, 0.72, -0.6);
    plane.add(pylon);
    // Nacelle: a capsule, ivory with a teal belly.
    const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 1.5, 6, 14), ivory);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(x, 0.35, -0.6);
    plane.add(nacelle);
    // Intake ring at the front.
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 18), tealDark);
    intake.position.set(x, 0.35, -1.62);
    plane.add(intake);
    // Spinner cone.
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), teal);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(x, 0.35, -1.8);
    plane.add(spinner);
    // Three-blade propeller with cyan tips.
    const blades = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.06), dark);
      shaft.position.y = 0.72;
      blade.add(shaft);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.07), cyan);
      tip.position.y = 1.35;
      blade.add(tip);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blades.add(blade);
    }
    blades.position.set(x, 0.35, -1.95);
    plane.add(blades);
    propellers.push(blades);
    // Translucent prop disc (the blur you see at speed).
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 28),
      new THREE.MeshBasicMaterial({ color: 0xdfe8ec, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    );
    disc.position.set(x, 0.35, -1.95);
    plane.add(disc);
    plane.userData['disc' + s] = disc;
    // Amber exhaust glow at the rear of the nacelle.
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 14),
      new THREE.MeshBasicMaterial({ color: CFG.amber, transparent: true, opacity: 0.55 }),
    );
    glow.position.set(x, 0.35, 0.5);
    plane.add(glow);
    engineGlow.push(glow);
  }

  // T-tail: a swept fin with the stabiliser on top, plus the fin number.
  const fin = sweptFin(2.7, 1.9, 1.0, 0.18, teal);
  fin.position.set(0, 0.55, 2.35);
  plane.add(fin);
  // Dorsal fin ahead of the tail fin.
  const dorsal = sweptFin(0.9, 1.5, 0.7, 0.12, teal);
  dorsal.position.set(0, 0.6, 1.3);
  plane.add(dorsal);
  const stab = planform(4.4, 1.2, 0.8, 0.16, teal);
  stab.position.set(0, 3.15, 3.35);
  plane.add(stab);
  // Fin number "09" on both sides of the tail fin.
  const finTex = makeFinTexture();
  const finMat = new THREE.MeshBasicMaterial({ map: finTex, transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), finMat);
    num.position.set(s * 0.12, 1.8, 3.4);
    num.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.add(num);
  }
  // Tail nav lights (amber) on the stabiliser tips, white strobe on
  // the tail cone.
  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), amber);
    tl.position.set(s * 2.2, 3.15, 3.35);
    plane.add(tl);
  }
  const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  strobeBulb.position.set(0, 0.15, 3.95);
  plane.add(strobeBulb);
  // Tail cone tip, ivory so the rear of the plane reads bright.
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 10), ivory);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.1, 3.85);
  plane.add(tailCone);

  // Landing gear with fairings (spats), visible when slow or landing.
  const gear = new THREE.Group();
  const gearMat = lam(0x333333);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), gearMat);
    leg.position.set(s * 1.1, -1.0, -0.9);
    gear.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), gearMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 1.1, -1.55, -0.9);
    gear.add(wheel);
    const spat = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), teal);
    spat.scale.set(0.5, 1.1, 1.3);
    spat.position.set(s * 1.1, -1.45, -0.9);
    gear.add(spat);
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
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.75), decalMat);
    decal.position.set(s * 0.94, 0.12, -0.55);
    // A slight yaw tucks the tail end in, following the fuselage taper.
    decal.rotation.y = s > 0 ? Math.PI / 2 + 0.025 : -Math.PI / 2 - 0.025;
    plane.add(decal);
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
