// LUU VAN 09: THE LAST SKYWAY - the LV-09 aircraft (v4).
// Build the light transport so it reads as the hero: a long sleek
// lathe fuselage, ONE high wing with dihedral, two slim engines
// under the wing, a T-tail, a wide flat canopy. Ivory body, light
// teal wing, dark navy tail, cyan trim, amber lights, LV-09 decals.
// Forward is -Z; the chase camera sees the plane from a 3/4 rear
// angle, so the fuselage side and its markings are visible.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function std(color, roughness = 0.4, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// A half wing: root at x=0, tip at x=side*half, for a wing with a
// real dihedral. Two mirrored halves meet at the centreline, so the
// wing reads as one elegant span, not a flat bar. Also used for the
// T-tail stabiliser (two halves, no dihedral).
function halfWing(span, rootChord, tipChord, thickness, material, side) {
  const half = span / 2;
  const rc = rootChord / 2;
  const tc = tipChord / 2;
  const s = new THREE.Shape();
  s.moveTo(0, -rc);
  s.lineTo(side * half, -tc); // trailing edge to the tip
  s.quadraticCurveTo(side * (half + 0.22), 0, side * half, tc); // rounded tip
  s.lineTo(0, rc); // leading edge back to the root
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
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
  ctx.font = '800 140px "Baloo 2", sans-serif';
  ctx.fillText('LV-09', 24, 118);
  ctx.fillStyle = '#0891b2';
  ctx.font = '800 112px "Baloo 2", sans-serif';
  ctx.fillText('09', 600, 118);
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

  // Fuselage: a long sculpted lathe - rounded nose, cabin swell,
  // tapered tail cone. Longer and slimmer than v2 (8.4 m, max radius
  // 0.78) for a sleek commuter silhouette, slightly flattened.
  // Nose (y=0) sits at -Z, tail tip at +Z.
  const profile = [
    [0.0, 0.0], [0.26, 0.22], [0.48, 0.7], [0.64, 1.35], [0.74, 2.1],
    [0.78, 2.9], [0.76, 3.7], [0.68, 4.6], [0.56, 5.6], [0.42, 6.6],
    [0.26, 7.6], [0.0, 8.4],
  ];
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const fuselage = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), ivory);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.scale.set(1, 1, 0.88); // flatten vertically (local z -> world y)
  fuselage.position.z = -4.2;
  plane.add(fuselage);
  // Rounded nose cap, slightly proud.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 14), ivory);
  nose.scale.set(1, 0.88, 0.72);
  nose.position.set(0, 0.02, -4.32);
  plane.add(nose);
  // Belly fairing: a smooth teal keel under the cabin that breaks the
  // tube look from below and from the rear three-quarter view.
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 12), teal);
  belly.scale.set(0.62, 0.42, 2.1);
  belly.position.set(0, -0.7, -0.3);
  plane.add(belly);
  // Dark anti-glare panel under the cockpit glass.
  const glare = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10), tealDark);
  glare.scale.set(0.9, 0.5, 1.3);
  glare.position.set(0, 0.18, -3.5);
  plane.add(glare);
  // Cockpit glass: a big wide glossy canopy, proud of the nose, so
  // the flight deck reads from the side and the rear. Flat and wide
  // like the EV-55 windshield, not a bubble.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 14), glass);
  canopy.scale.set(1.12, 0.6, 1.6);
  canopy.position.set(0, 0.6, -2.9);
  plane.add(canopy);
  // Cabin windows: one long glossy strip per side, a modern commuter.
  const winMat = new THREE.MeshPhongMaterial({ color: 0x16303e, shininess: 160, specular: 0x88aacc });
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 2.9), winMat);
    strip.position.set(s * 0.79, 0.3, -0.55);
    plane.add(strip);
  }
  // Cyan cheatline: a thin bright stripe along the fuselage that
  // catches the eye from the side and the rear.
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.79, 4.8, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: CFG.trimCyan, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 1);
  stripe.position.set(0, 0.05, -0.9);
  plane.add(stripe);

  // ONE main wing: two mirrored halves with a gentle dihedral, so the
  // span reads as a single elegant wing, never a biplane. Shorter
  // than v4 (11.5 m span for an 8.4 m fuselage, closer to a real
  // commuter's length-to-span ratio) with more taper toward the
  // tips. The wing is a LIGHT teal (bright enough to read in shadow
  // from above); the dark teal stays on the belly and winglets.
  const wingMat = std(0x35a3b0, 0.45, 0.2);
  const dihedral = 0.07; // about 4 degrees
  for (const s of [-1, 1]) {
    const half = halfWing(11.5, 2.6, 1.2, 0.18, wingMat, s);
    half.position.set(0, 0.98, -0.35);
    half.rotation.z = s * dihedral; // tip rises on both sides
    plane.add(half);
    // Wingtip fence, cyan tip light and upturned winglet, following
    // the dihedral rise at the tip.
    const tipY = 0.98 + 5.75 * Math.sin(dihedral);
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.1), tealLight);
    fence.position.set(s * 5.72, tipY + 0.2, -0.35);
    plane.add(fence);
    const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), cyan);
    tipLight.position.set(s * 5.78, tipY, -0.35);
    plane.add(tipLight);
    const winglet = sweptFin(0.85, 0.9, 0.5, 0.1, tealLight);
    winglet.position.set(s * 5.7, tipY - 0.05, -0.5);
    plane.add(winglet);
  }

  // Two engines under the wings: slim capsule nacelles, intake rings,
  // spinner cones, three-blade props with cyan tips, amber exhausts.
  // They hang from the wing on short pylons, clearly below the span.
  const propellers = [];
  const engineGlow = [];
  for (const s of [-1, 1]) {
    const x = s * 3.6;
    // Pylon joining the nacelle to the wing underside.
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 1.4), teal);
    pylon.position.set(x, 0.78, -0.6);
    plane.add(pylon);
    // Nacelle: a slim capsule, ivory with a teal belly.
    const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.9, 6, 14), ivory);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(x, 0.42, -0.6);
    plane.add(nacelle);
    // Intake ring at the front.
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 18), tealDark);
    intake.position.set(x, 0.42, -1.85);
    plane.add(intake);
    // Spinner cone.
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 12), teal);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(x, 0.42, -2.0);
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
    blades.position.set(x, 0.42, -2.12);
    plane.add(blades);
    propellers.push(blades);
    // Translucent prop disc (the blur you see at speed).
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 28),
      new THREE.MeshBasicMaterial({ color: 0xdfe8ec, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    );
    disc.position.set(x, 0.42, -2.12);
    plane.add(disc);
    plane.userData['disc' + s] = disc;
    // Amber exhaust glow at the rear of the nacelle.
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 14),
      new THREE.MeshBasicMaterial({ color: CFG.amber, transparent: true, opacity: 0.55 }),
    );
    glow.position.set(x, 0.42, 0.7);
    plane.add(glow);
    engineGlow.push(glow);
  }

  // T-tail: a swept fin with the stabiliser on top, plus the fin
  // number. v5: the fin is SHORTER and NARROWER than v4 (2.3 m tall,
  // 1.6 m base chord) and MID TEAL, not near-black navy - the v4 fin
  // read as a big dark slab from the rear and swamped the fuselage.
  // The stabiliser is smaller too, so the tail reads as a fin, not
  // a second wing. The ivory body, teal wing and teal tail now read
  // as one livery with the fuselage first.
  const finDark = std(0x1a7580, 0.5, 0.2);
  const fin = sweptFin(2.3, 1.6, 0.7, 0.18, finDark);
  fin.position.set(0, 0.55, 2.6);
  plane.add(fin);
  // Dorsal fin ahead of the tail fin.
  const dorsal = sweptFin(0.9, 1.5, 0.7, 0.12, finDark);
  dorsal.position.set(0, 0.6, 1.5);
  plane.add(dorsal);
  const stab = new THREE.Group();
  for (const s of [-1, 1]) stab.add(halfWing(3.6, 1.0, 0.6, 0.14, finDark, s));
  stab.position.set(0, 2.85, 3.6);
  plane.add(stab);
  // Fin number "09" on both sides of the tail fin.
  const finTex = makeFinTexture();
  const finMat = new THREE.MeshBasicMaterial({ map: finTex, transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), finMat);
    num.position.set(s * 0.12, 1.6, 3.5);
    num.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.add(num);
  }
  // Tail nav lights (amber) on the stabiliser tips, white strobe on
  // the tail cone.
  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), amber);
    tl.position.set(s * 1.8, 2.85, 3.6);
    plane.add(tl);
  }
  const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  strobeBulb.position.set(0, 0.15, 4.25);
  plane.add(strobeBulb);
  // Tail cone tip, ivory so the rear of the plane reads bright.
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 10), ivory);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.1, 4.15);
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

  // Fuselage markings: LV-09 + 09 + cloud logo on both sides, large
  // enough to read from the chase camera at 20 m.
  const tex = makeMarkingTexture();
  const decalMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), decalMat);
    decal.position.set(s * 0.88, 0.12, -0.55);
    // A slight yaw tucks the tail end in, following the fuselage taper.
    decal.rotation.y = s > 0 ? Math.PI / 2 + 0.025 : -Math.PI / 2 - 0.025;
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
