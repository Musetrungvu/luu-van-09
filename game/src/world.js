// LUU VAN 09: THE LAST SKYWAY - the world.
// One clear job: build the plateau-and-valley world and hand back the
// handles the game needs (rings, beacons, runway, spawn points).
// The land is limestone cliffs and deep valleys, never a flat green
// plane: at least four depth layers - near peaks and clouds, the
// valley with river/fields/village, hazy distant mountains, sky.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';
import { mulberry32, range, int } from './random.js';

// --- Height field ---------------------------------------------------------
// The river winds down the valley; the land rises into steep limestone
// ridges away from it. Two plateaus are flattened: the village plateau
// and the runway bluff.
export function riverX(z) {
  return 260 * Math.sin(z * 0.0016 + 0.4) + 130 * Math.sin(z * 0.0042 - 1.1);
}

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function ridged(x, z) {
  // Ridged multifractal: sharp limestone crests.
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < 4; o++) {
    const n = valueNoise(x * freq, z * freq);
    sum += amp * (1 - Math.abs(2 * n - 1));
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm; // 0..1, spiky
}

function smoothstep(a, b, t) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

export function terrainHeight(x, z) {
  // Limestone ridges, stronger away from the valley. Cubed ridges make
  // steep, jagged crests rather than smooth rolling hills.
  const r = ridged(x * 0.0016 + 7.3, z * 0.0016 - 2.9);
  let h = 14 + Math.pow(r, 3) * 195;
  // Carve the river valley: low near the winding river.
  const dRiver = Math.abs(x - riverX(z));
  const valley = smoothstep(60, 420, dRiver);
  h = 6 + (h - 6) * valley;
  // A second, narrower gorge for the bridge (crosswind canyon).
  const gorge = smoothstep(30, 160, Math.abs(x + 620));
  h = Math.max(h, 26 * (1 - gorge) + h * gorge);
  // Flatten the village plateau (south-west) and the runway bluff (north).
  const dVillage = Math.hypot(x + 480, z - 520);
  const vil = smoothstep(150, 60, dVillage);
  h = h * (1 - vil) + 64 * vil;
  const dRunway = Math.hypot(x - 40, z + 760);
  const run = smoothstep(320, 140, dRunway);
  h = h * (1 - run) + 118 * run;
  // Clear the runway approach corridor: a smooth ramp from the valley
  // (30 m) up to the bluff (118 m), so no peak blocks the view of the
  // runway on final approach.
  const dApproach = Math.abs(x - 40);
  if (z > -820 && z < -280 && dApproach < 120) {
    const t = (-280 - z) / 480; // 0 at the valley end, 1 at the runway
    const approachH = 30 + t * 88;
    const mask = smoothstep(120, 50, dApproach);
    h = h * (1 - mask) + approachH * mask;
  }
  // Gentle rolling detail so nothing is a perfect cone.
  h += 2.0 * Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.019 - 0.6);
  return h;
}

// --- Sky --------------------------------------------------------------------
function buildSky(scene, sunCfg) {
  const geo = new THREE.SphereGeometry(3000, 24, 16);
  const top = new THREE.Color(CFG.skyTop);
  const mid = new THREE.Color(CFG.skyMid);
  const hor = new THREE.Color(CFG.skyHorizon);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 3000;
    if (y > 0.35) c.copy(mid).lerp(top, (y - 0.35) / 0.65);
    else if (y > 0.0) c.copy(hor).lerp(mid, y / 0.35);
    else c.copy(hor);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  // Sun disc + warm halo, low in the morning sky.
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(110, 32),
    new THREE.MeshBasicMaterial({ color: CFG.sunColor, fog: false }),
  );
  sun.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  sun.lookAt(0, 100, 0);
  scene.add(sun);
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(230, 32),
    new THREE.MeshBasicMaterial({ color: 0xff9e57, transparent: true, opacity: 0.25, fog: false }),
  );
  halo.position.copy(sun.position).multiplyScalar(1.001);
  halo.lookAt(0, 100, 0);
  scene.add(halo);
  return { sun };
}

// --- Distant mountains (depth layer 3) ---------------------------------------
function buildDistantMountains(scene) {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x9db8c8 });
  const mat2 = new THREE.MeshLambertMaterial({ color: 0x7e9ab0 });
  const rng = mulberry32(99);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + range(rng, -0.1, 0.1);
    const dist = range(rng, 2100, 2700);
    const h = range(rng, 260, 620);
    const w = range(rng, 420, 800);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(w / 2, h, 5), i % 2 ? mat : mat2);
    peak.position.set(Math.cos(a) * dist, h / 2 - 40, Math.sin(a) * dist);
    peak.rotation.y = rng() * Math.PI;
    group.add(peak);
  }
  scene.add(group);
  return group;
}

// --- Terrain mesh ---------------------------------------------------------------
function buildTerrain(scene) {
  const size = 2600;
  const seg = 170;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color(CFG.grassColor);
  const field = new THREE.Color(CFG.fieldGold);
  const rock = new THREE.Color(CFG.rockColor);
  const rockDark = new THREE.Color(CFG.rockDark);
  const sand = new THREE.Color(0xd9c9a8);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    // Colour by height and steepness: river sand low, grass and gold
    // fields mid, grey limestone high.
    const dRiver = Math.abs(x - riverX(z));
    if (h < 12 && dRiver < 70) c.copy(sand);
    else if (h < 30) c.copy(grass);
    else if (h < 55) c.copy(grass).lerp(field, 0.45);
    else if (h < 95) c.copy(rock);
    else c.copy(rock).lerp(rockDark, 0.5);
    const v = 0.9 + 0.1 * Math.sin(x * 0.09 + z * 0.11);
    colors[i * 3] = c.r * v;
    colors[i * 3 + 1] = c.g * v;
    colors[i * 3 + 2] = c.b * v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  terrain.userData.isTerrain = true;
  scene.add(terrain);
  return terrain;
}

// --- River ----------------------------------------------------------------------
function buildRiver(scene) {
  // A winding ribbon following the valley floor.
  const strip = [];
  const stripColors = [];
  const deep = new THREE.Color(CFG.riverColor);
  const shallow = new THREE.Color(0x7fd4c0);
  const c = new THREE.Color();
  const N = 90;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const z = -1300 + t * 2600;
    const cx = riverX(z);
    const y = terrainHeight(cx, z) + 0.8;
    const w = 15 + 6 * Math.sin(t * 9);
    strip.push(cx - w, y, z, cx + w, y, z);
    c.copy(deep).lerp(shallow, 0.5 + 0.5 * Math.sin(t * 12));
    stripColors.push(c.r, c.g, c.b, c.r, c.g, c.b);
  }
  const idx = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(stripColors, 3));
  sg.setIndex(idx);
  sg.computeVertexNormals();
  const river = new THREE.Mesh(
    sg,
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xffe0b2, side: THREE.DoubleSide }),
  );
  river.userData.isRiver = true;
  scene.add(river);
  return river;
}

// --- Trees and bushes in the valley ----------------------------------------------------
function buildTrees(scene) {
  const group = new THREE.Group();
  const rng = mulberry32(55);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x3f7a44 });
  const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x5d9c52 });
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3, 6);
  const leafGeo = new THREE.ConeGeometry(2.6, 7, 7);
  const bushGeo = new THREE.SphereGeometry(2.2, 8, 6);
  for (let i = 0; i < 110; i++) {
    const x = range(rng, -900, 900);
    const z = range(rng, -900, 1000);
    const h = terrainHeight(x, z);
    if (h > 60) continue; // trees stay in the valley and on low slopes
    if (Math.abs(x - riverX(z)) < 22) continue; // not in the river
    if (Math.hypot(x - 40, z + 760) < 120) continue; // not on the runway bluff
    if (Math.hypot(x + 480, z - 520) < 90) continue; // not in the village
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.5;
    tree.add(trunk);
    const leaf = new THREE.Mesh(leafGeo, rng() < 0.5 ? leafMat : leafMat2);
    leaf.position.y = 6;
    tree.add(leaf);
    const s = range(rng, 0.8, 1.6);
    tree.scale.set(s, s, s);
    tree.position.set(x, h, z);
    tree.rotation.y = rng() * Math.PI;
    group.add(tree);
  }
  // Bushes along the riverbank.
  for (let i = 0; i < 40; i++) {
    const z = range(rng, -1000, 1100);
    const x = riverX(z) + (rng() < 0.5 ? -1 : 1) * range(rng, 26, 60);
    const h = terrainHeight(x, z);
    const bush = new THREE.Mesh(bushGeo, rng() < 0.5 ? leafMat : leafMat2);
    bush.scale.set(1, 0.7, 1);
    bush.position.set(x, h + 1, z);
    group.add(bush);
  }
  scene.add(group);
  return group;
}

// --- Terraced fields ------------------------------------------------------------
function buildTerraces(scene) {
  const group = new THREE.Group();
  const greens = [0x6fae5e, 0x8fbf5a, 0xd9b36a, 0x5d9c52];
  const rng = mulberry32(7);
  // A hillside of steps near the river, south-east of the valley.
  for (let row = 0; row < 7; row++) {
    const y = 22 + row * 5.5;
    const w = 120 - row * 8;
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(w, 2.2, 16),
      new THREE.MeshLambertMaterial({ color: greens[row % greens.length] }),
    );
    terrace.position.set(330 + row * 4, y, 300 + row * 20);
    terrace.rotation.y = -0.12;
    group.add(terrace);
  }
  // A second smaller set on the opposite bank.
  for (let row = 0; row < 5; row++) {
    const y = 20 + row * 5;
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(70 - row * 6, 2, 12),
      new THREE.MeshLambertMaterial({ color: greens[(row + 2) % greens.length] }),
    );
    terrace.position.set(riverX(-160) - 120 - row * 3, y, -160 + row * 16);
    terrace.rotation.y = 0.2;
    group.add(terrace);
  }
  scene.add(group);
  return group;
}

// --- Bridge between two cliffs ----------------------------------------------------
function buildBridge(scene) {
  const group = new THREE.Group();
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x9c8a76 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x4a3f35 });
  // Deck: a gentle arc across the gorge at x = -620, z ~ 0.
  const N = 24;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const x = -740 + t * 240;
    const y = 78 - 14 * Math.sin(t * Math.PI);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(11, 2, 7), deckMat);
    seg.position.set(x, y, 0);
    seg.rotation.z = Math.cos(t * Math.PI) * 0.18;
    group.add(seg);
  }
  // Two towers and cables.
  for (const tx of [-690, -550]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 34, 6), deckMat);
    tower.position.set(tx, 86, 0);
    group.add(tower);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 120, 4), cableMat);
    cable.rotation.z = Math.PI / 2;
    cable.position.set(tx, 100, 0);
    group.add(cable);
  }
  scene.add(group);
  return group;
}

// --- Village on the plateau ---------------------------------------------------------
function buildVillage(scene) {
  const group = new THREE.Group();
  const rng = mulberry32(21);
  const baseY = 64;
  const walls = [0xf2e8d5, 0xe8d9b8, 0xd9e4e0, 0xf6d9a8];
  const roofs = [0xb85c38, 0x8a4a3a, 0x5d7a52, 0x3f6a7a];
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const r = 18 + rng() * 70;
    const x = -480 + Math.cos(a) * r;
    const z = 520 + Math.sin(a) * r;
    const w = range(rng, 7, 12);
    const d = range(rng, 7, 11);
    const h = range(rng, 5, 8);
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ color: walls[int(rng, 0, walls.length)] }),
    );
    house.position.set(x, baseY + h / 2, z);
    house.rotation.y = rng() * Math.PI;
    group.add(house);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.5, 4),
      new THREE.MeshLambertMaterial({ color: roofs[int(rng, 0, roofs.length)] }),
    );
    roof.position.set(x, baseY + h + 1.7, z);
    roof.rotation.y = Math.PI / 4 + house.rotation.y;
    group.add(roof);
    // A warm window that glows at dawn.
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({ color: CFG.amber }),
    );
    win.position.set(x, baseY + h * 0.55, z + d / 2 + 0.06);
    win.rotation.y = house.rotation.y;
    group.add(win);
  }
  // A small beacon tower in the village (beacon 1).
  scene.add(group);
  return group;
}

// --- Runway on the high bluff --------------------------------------------------------
function buildRunway(scene) {
  const group = new THREE.Group();
  const bx = 40;
  const bz = -760;
  const by = 118;
  const heading = 0; // runway runs north-south; approach from the south
  // Paved strip (light enough to read against the dark bluff).
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.2, 150),
    new THREE.MeshLambertMaterial({ color: 0x556270 }),
  );
  strip.position.set(bx, by + 0.6, bz);
  group.add(strip);
  // White threshold bars at both ends.
  const threshMat = new THREE.MeshBasicMaterial({ color: 0xf5f2e8 });
  for (const tz of [-70, 70]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(14, 0.25, 4), threshMat);
    bar.position.set(bx, by + 1.3, bz + tz);
    group.add(bar);
  }
  // Centreline dashes.
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f2e8 });
  for (let i = -6; i <= 6; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 6), dashMat);
    dash.position.set(bx, by + 1.3, bz + i * 11);
    group.add(dash);
  }
  // Amber edge lights and cyan approach lights.
  const edgeMat = new THREE.MeshBasicMaterial({ color: CFG.amber });
  const approachMat = new THREE.MeshBasicMaterial({ color: CFG.trimCyan });
  const edgeLights = [];
  for (let i = -7; i <= 7; i++) {
    for (const sx of [-8, 8]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), edgeMat);
      l.position.set(bx + sx, by + 1.6, bz + i * 10);
      group.add(l);
      edgeLights.push(l);
    }
  }
  // Approach lights fanning out to the south (the landing direction).
  const approachLights = [];
  for (let i = 1; i <= 5; i++) {
    for (const sx of [-6, 0, 6]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), approachMat);
      l.position.set(bx + sx, by + 1.2, bz + 78 + i * 14);
      group.add(l);
      approachLights.push(l);
    }
  }
  // Windsock.
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 9, 6),
    new THREE.MeshLambertMaterial({ color: 0xcccccc }),
  );
  pole.position.set(bx + 14, by + 4.5, bz + 40);
  group.add(pole);
  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 5, 8),
    new THREE.MeshLambertMaterial({ color: 0xff7a3c }),
  );
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(bx + 16.5, by + 8.6, bz + 40);
  group.add(sock);
  scene.add(group);
  return {
    group,
    position: new THREE.Vector3(bx, by, bz),
    heading,
    length: 150,
    width: 16,
    edgeLights,
    approachLights,
  };
}

// --- Beacons -------------------------------------------------------------------------
// A beacon is a small tower with a glowing orb. Amber and weak while the
// skyway is down; cyan and beaming once restored.
function buildBeacon(scene, x, z, name) {
  const y = terrainHeight(x, z);
  const group = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.2, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0x5a6a72 }),
  );
  tower.position.y = 6;
  group.add(tower);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 16, 12),
    new THREE.MeshBasicMaterial({ color: CFG.beaconAmber, transparent: true, opacity: 0.85 }),
  );
  orb.position.y = 13.5;
  group.add(orb);
  const light = new THREE.PointLight(CFG.beaconAmber, 14, 90);
  light.position.y = 13.5;
  group.add(light);
  // Beam to the runway (hidden until restored). Thin and subtle so
  // it reads as a light thread, not a line across the screen.
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: CFG.beaconCyan,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.visible = false;
  group.add(beam);
  group.position.set(x, y, z);
  scene.add(group);
  return { name, group, orb, light, beam, position: new THREE.Vector3(x, y + 13.5, z), restored: false };
}

export function restoreBeacon(beacon, runwayPos) {
  beacon.restored = true;
  beacon.orb.material.color.set(CFG.beaconCyan);
  beacon.light.color.set(CFG.beaconCyan);
  beacon.light.intensity = 26;
  // Aim the beam from the beacon toward the runway.
  const a = beacon.position;
  const b = runwayPos.clone().setY(runwayPos.y + 4);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  beacon.beam.position.copy(mid).sub(beacon.group.position);
  beacon.beam.scale.set(1, len, 1);
  beacon.beam.lookAt(0, 0, 0);
  beacon.beam.rotateX(Math.PI / 2);
  // Orient the cylinder along the a->b direction.
  const dir = b.clone().sub(a).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  beacon.beam.quaternion.copy(quat);
  beacon.beam.visible = true;
}

// --- Navigation rings ------------------------------------------------------------------
// Thin glowing metal rings that slowly rotate as you approach, light up
// as you near, and burst into light particles when flown through.
function buildRing(scene, x, y, z, radius, index) {
  const group = new THREE.Group();
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.55, 10, 40),
    new THREE.MeshStandardMaterial({
      color: 0xd8e4ea,
      metalness: 0.85,
      roughness: 0.25,
      emissive: CFG.ringColor,
      emissiveIntensity: 0.25,
    }),
  );
  group.add(torus);
  const glow = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 1.4, 8, 40),
    new THREE.MeshBasicMaterial({
      color: CFG.ringColor,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(glow);
  const light = new THREE.PointLight(CFG.ringColor, 10, 90);
  group.add(light);
  group.position.set(x, y, z);
  scene.add(group);
  return {
    index,
    group,
    torus,
    glow,
    light,
    position: new THREE.Vector3(x, y, z),
    radius,
    passed: false,
  };
}

// --- Clouds (depth layer 1 and 4) --------------------------------------------------------
function buildClouds(scene, rng) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0.45 });
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const clouds = [];
  // Mid clouds: clusters of puffs drifting over the valley.
  for (let i = 0; i < 26; i++) {
    const cluster = new THREE.Group();
    const n = int(rng, 3, 6);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(puffGeo, mat);
      puff.position.set(range(rng, -18, 18), range(rng, -3, 4), range(rng, -10, 10));
      const s = range(rng, 8, 20);
      puff.scale.set(s, s * 0.5, s * 0.7);
      cluster.add(puff);
    }
    cluster.position.set(range(rng, -1200, 1200), range(rng, 150, 420), range(rng, -1200, 1200));
    group.add(cluster);
    clouds.push({ group: cluster, speed: range(rng, 1.5, 4) });
  }
  // Low mist: wide soft sheets hugging the valley floor.
  for (let i = 0; i < 14; i++) {
    const sheet = new THREE.Mesh(puffGeo, mistMat);
    sheet.position.set(range(rng, -800, 800), range(rng, 12, 45), range(rng, -900, 900));
    sheet.scale.set(range(rng, 90, 180), range(rng, 6, 12), range(rng, 40, 90));
    group.add(sheet);
    clouds.push({ group: sheet, speed: range(rng, 1, 2.5) });
  }
  // Big high clouds for the sky layer.
  for (let i = 0; i < 8; i++) {
    const cluster = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(puffGeo, mat);
      puff.position.set(range(rng, -40, 40), range(rng, -4, 6), range(rng, -20, 20));
      const s = range(rng, 26, 48);
      puff.scale.set(s, s * 0.4, s * 0.6);
      cluster.add(puff);
    }
    cluster.position.set(range(rng, -1800, 1800), range(rng, 520, 720), range(rng, -1800, 1800));
    group.add(cluster);
    clouds.push({ group: cluster, speed: range(rng, 0.8, 2) });
  }
  scene.add(group);
  return { group, clouds };
}

// --- Light particles (ring bursts) ---------------------------------------------------------
function createParticles(scene, capacity = 600) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(capacity * 3);
  const colors = new Float32Array(capacity * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ size: 2.6, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }),
  );
  points.frustumCulled = false;
  scene.add(points);
  const parts = [];
  for (let i = 0; i < capacity; i++) parts.push({ alive: false, life: 0, vel: new THREE.Vector3() });
  let cursor = 0;
  return {
    spawn(pos, color, count = 60, speed = 26) {
      const c = new THREE.Color(color);
      for (let n = 0; n < count; n++) {
        const p = parts[cursor];
        p.alive = true;
        p.life = 1;
        p.vel.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).multiplyScalar(speed);
        positions[cursor * 3] = pos.x;
        positions[cursor * 3 + 1] = pos.y;
        positions[cursor * 3 + 2] = pos.z;
        colors[cursor * 3] = c.r;
        colors[cursor * 3 + 1] = c.g;
        colors[cursor * 3 + 2] = c.b;
        cursor = (cursor + 1) % capacity;
      }
      geo.attributes.color.needsUpdate = true;
    },
    update(dt) {
      for (let i = 0; i < capacity; i++) {
        const p = parts[i];
        if (!p.alive) continue;
        p.life -= dt * 0.8;
        if (p.life <= 0) {
          p.alive = false;
          positions[i * 3 + 1] = -9999;
          continue;
        }
        positions[i * 3] += p.vel.x * dt;
        positions[i * 3 + 1] += p.vel.y * dt;
        positions[i * 3 + 2] += p.vel.z * dt;
        p.vel.multiplyScalar(1 - dt * 1.6);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// Rebuild the nav rings for a new course (mission switch): remove the
// old ring meshes and build fresh ones from the new course.
export function rebuildCourse(scene, oldRings, course) {
  for (const r of oldRings) scene.remove(r.group);
  return course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i));
}

// --- Assemble -------------------------------------------------------------------------------
export function buildWorld(scene, mission, course) {
  const rng = mulberry32(20261126);
  const sunCfg = mission.sun;
  const sky = buildSky(scene, sunCfg);
  buildDistantMountains(scene);
  const terrain = buildTerrain(scene);
  const river = buildRiver(scene);
  buildTerraces(scene);
  buildTrees(scene);
  buildBridge(scene);
  buildVillage(scene);
  const runway = buildRunway(scene);
  const clouds = buildClouds(scene, rng);
  const particles = createParticles(scene);

  // Lights: a warm sun and a soft sky fill (morning light for FIRST LIGHT).
  const sun = new THREE.DirectionalLight(sunCfg.color, sunCfg.intensity);
  sun.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xbfd4e0, 0.9));
  const hemi = new THREE.HemisphereLight(0xcfe0ee, 0x5a6a5a, 0.55);
  scene.add(hemi);
  // Mist: pale blue-grey fog for atmospheric depth.
  scene.fog = new THREE.Fog(0xc7d3dd, 320, 2400);

  // Rings from the mission course; beacons sit near the course.
  const rings = course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i));
  const beacons = [
    buildBeacon(scene, -430, 470, 'VILLAGE BEACON'),
    buildBeacon(scene, riverX(120) + 90, 120, 'VALLEY BEACON'),
    buildBeacon(scene, 110, -690, 'RUNWAY BEACON'),
  ];

  return {
    sky,
    terrain,
    river,
    runway,
    rings,
    beacons,
    clouds,
    particles,
    // Spawn: airborne at the south end of the valley, heading north.
    spawn: {
      position: new THREE.Vector3(riverX(950), terrainHeight(riverX(950), 950) + 130, 950),
      heading: 0,
      speed: 48,
    },
    update(dt, t) {
      // Clouds drift slowly; rings rotate and pulse as the player nears.
      for (const c of clouds.clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 1400) c.group.position.x = -1400;
      }
      particles.update(dt);
    },
  };
}
