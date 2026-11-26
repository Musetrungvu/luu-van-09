// LUU VAN 09: THE LAST SKYWAY - the world (v4).
// Build the plateau-and-valley world and hand back the handles the
// game needs (rings, beacons, runway, spawn points). Art direction:
// a mountain valley with real depth - craggy limestone ridges with
// green tops, a winding turquoise river, terraced fields on both
// slopes, a planned village, a canyon with a bridge and a waterfall,
// trails, a windmill and a sky lodge, layered haze, and a warm low
// sun so the chase camera sees the lit side of the aircraft. Light
// and shadow are baked into the terrain vertex colours, so the
// valley reads as lit without a shadow map.
import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';
import { mulberry32, range, int, fbm2, ridged2, sstep } from './random.js';

// --- Height field ---------------------------------------------------------
// The river winds down the valley; the land rises into steep limestone
// ridges away from it. Two plateaus are flattened: the village plateau
// and the runway bluff.
export function riverX(z) {
  return 260 * Math.sin(z * 0.0016 + 0.4) + 130 * Math.sin(z * 0.0042 - 1.1);
}

export function terrainHeight(x, z) {
  // Craggy limestone crests, stronger away from the valley. Cubed
  // ridges make steep, jagged crests rather than smooth rolling hills.
  const r = ridged2(x * 0.0016 + 7.3, z * 0.0016 - 2.9, 4);
  let h = 14 + Math.pow(r, 3) * 195;
  // Carve the river valley: low near the winding river.
  const dRiver = Math.abs(x - riverX(z));
  const valley = sstep(60, 420, dRiver);
  h = 6 + (h - 6) * valley;
  // A second, narrower gorge for the bridge (crosswind canyon): a
  // steep cut down toward a floor of 12 m, so the bridge spans a
  // real drop with cliff walls on both sides.
  const gorge = sstep(160, 30, Math.abs(x + 620));
  h = Math.max(12, h - 60 * gorge);
  // Flatten the village plateau (south-west) and the runway bluff (north).
  const dVillage = Math.hypot(x + 480, z - 520);
  const vil = sstep(150, 60, dVillage);
  h = h * (1 - vil) + 64 * vil;
  const dRunway = Math.hypot(x - 40, z + 760);
  const run = sstep(320, 140, dRunway);
  h = h * (1 - run) + 118 * run;
  // Clear the runway approach corridor: a smooth ramp from the valley
  // (30 m) up to the bluff (118 m), so no peak blocks the view of the
  // runway on final approach.
  const dApproach = Math.abs(x - 40);
  if (z > -820 && z < -280 && dApproach < 120) {
    const t = (-280 - z) / 480; // 0 at the valley end, 1 at the runway
    const approachH = 30 + t * 88;
    const mask = sstep(120, 50, dApproach);
    h = h * (1 - mask) + approachH * mask;
  }
  // Gentle rolling detail so nothing is a perfect cone.
  h += 2.0 * Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.019 - 0.6);
  // Fine craggy detail: small ridges that break the slopes into
  // rocky facets at close range (kept small so the broad shape, the
  // plateaus and the approach corridor all stay as designed).
  h += 5 * ridged2(x * 0.012 + 3.1, z * 0.012 - 1.4, 3);
  return h;
}

// --- Canvas textures -------------------------------------------------------
// A soft radial glow (sun, beacon halos, ring halos) drawn once and
// reused as sprite maps.
function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A thin high-cloud streak: soft white band fading at both ends.
function makeStreakTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The runway top: asphalt with speckle, edge lines, centreline dashes,
// threshold piano keys, touchdown zone bars and the big "09" numerals
// for the south (approach) end. Drawn so it reads from the south,
// looking north down the strip.
function makeRunwayTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#4b5763';
  g.fillRect(0, 0, 256, 1024);
  // Asphalt speckle.
  for (let i = 0; i < 2600; i++) {
    const v = 60 + Math.random() * 40;
    g.fillStyle = `rgba(${v},${v + 6},${v + 12},0.35)`;
    g.fillRect(Math.random() * 256, Math.random() * 1024, 2, 2);
  }
  g.fillStyle = '#f2efe4';
  // Edge lines.
  g.fillRect(10, 0, 5, 1024);
  g.fillRect(241, 0, 5, 1024);
  // Centreline dashes.
  for (let y = 30; y < 1024; y += 86) g.fillRect(124, y, 8, 48);
  // Threshold piano keys at both ends.
  for (const y0 of [14, 950]) {
    for (let i = 0; i < 6; i++) g.fillRect(28 + i * 38, y0, 22, 60);
  }
  // Touchdown zone bars.
  for (const y0 of [150, 210, 790, 850]) {
    g.fillRect(52, y0, 44, 14);
    g.fillRect(160, y0, 44, 14);
  }
  // Big "09" at the approach (south) end. Drawn upright: the canvas
  // top is the north end of the strip, so unrotated text at the south
  // end reads correctly to a pilot on final approach.
  g.save();
  g.translate(128, 700);
  g.font = '800 92px "Baloo 2", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('09', 0, 0);
  g.restore();
  // "27" at the far end.
  g.save();
  g.translate(128, 330);
  g.font = '800 92px "Baloo 2", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('27', 0, 0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// --- Sky --------------------------------------------------------------------
function buildSky(scene, sunCfg) {
  const sunDir = new THREE.Vector3(sunCfg.x, 0, sunCfg.z).normalize();
  const geo = new THREE.SphereGeometry(3000, 32, 20);
  const top = new THREE.Color(CFG.skyTop);
  const mid = new THREE.Color(CFG.skyMid);
  const rose = new THREE.Color(CFG.skyRose);
  const hor = new THREE.Color(CFG.skyHorizon);
  const glow = new THREE.Color(CFG.skySunGlow);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 3000;
    if (y > 0.4) c.copy(mid).lerp(top, (y - 0.4) / 0.6);
    else if (y > 0.28) c.copy(rose).lerp(mid, (y - 0.28) / 0.12);
    else if (y > 0.06) c.copy(hor).lerp(rose, (y - 0.06) / 0.22);
    else c.copy(hor);
    // Warm the horizon near the sun's azimuth: the glow hangs in the
    // east where the morning sun sits.
    if (y < 0.45) {
      d.set(pos.getX(i), 0, pos.getZ(i)).normalize();
      const toward = Math.max(0, d.dot(sunDir));
      const w = Math.pow(toward, 3) * (1 - y / 0.45) * 0.75;
      c.lerp(glow, w);
    }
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

  // The sun: a crisp core plus a wide warm halo, both billboarded
  // sprites so they read from any angle. Big and low at dawn.
  const glowTex = makeGlowTexture('rgba(255,244,214,1)', 'rgba(255,178,94,0.55)');
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.95, fog: false, depthWrite: false }),
  );
  halo.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  halo.scale.set(880, 880, 1);
  scene.add(halo);
  const core = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 1, fog: false, depthWrite: false }),
  );
  core.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  core.scale.set(260, 260, 1);
  scene.add(core);

  // High cirrus streaks: thin, pale, almost horizontal.
  const streakTex = makeStreakTexture();
  const streaks = new THREE.Group();
  const rng = mulberry32(31);
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(range(rng, 500, 900), range(rng, 14, 30)),
      new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: range(rng, 0.25, 0.5), fog: false, depthWrite: false }),
    );
    s.rotation.x = -Math.PI / 2 + range(rng, -0.08, 0.08);
    s.rotation.z = rng() * Math.PI;
    s.position.set(range(rng, -1800, 1800), range(rng, 640, 820), range(rng, -1800, 1800));
    streaks.add(s);
  }
  scene.add(streaks);
  return { sun: halo, streaks };
}

// --- Far ridge silhouettes (depth layer 3) -----------------------------------
// Jagged skyline rings built from ridged noise, NOT cones: a triangle
// strip around the world whose peaks vary naturally, coloured pale
// blue-grey and fading into the fog at the base.
function buildRidgeRing(scene, radius, minH, maxH, seed, nearColor, farColor) {
  const N = 180;
  const positions = [];
  const colors = [];
  const idx = [];
  const near = new THREE.Color(nearColor);
  const far = new THREE.Color(farColor);
  const c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const nx = Math.cos(a) * 2.4 + seed;
    const nz = Math.sin(a) * 2.4 - seed * 0.7;
    const h = minH + Math.pow(ridged2(nx, nz, 4), 2.2) * (maxH - minH);
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    // Base vertex (sinks into the haze) and peak vertex.
    positions.push(x, -60, z);
    c.copy(far);
    colors.push(c.r, c.g, c.b);
    positions.push(x, h, z);
    const t = (h - minH) / (maxH - minH);
    c.copy(far).lerp(near, 0.35 + 0.65 * t);
    colors.push(c.r, c.g, c.b);
    if (i < N) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ring = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  scene.add(ring);
  return ring;
}

function buildDistantMountains(scene) {
  const group = new THREE.Group();
  // Near ridge ring: craggy, blue-grey. Far ring: taller, paler.
  buildRidgeRing(scene, 2150, 240, 640, 3.1, 0x7e9ab0, 0xc3d2dc);
  buildRidgeRing(scene, 2650, 320, 780, 8.7, 0x9db8c8, 0xd3dde4);
  // A ground skirt so the horizon never shows void between the
  // terrain edge and the ridges.
  const skirt = new THREE.Mesh(
    new THREE.CircleGeometry(3100, 48),
    new THREE.MeshLambertMaterial({ color: 0x9fb4a8 }),
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = 1.5;
  group.add(skirt);
  scene.add(group);
  return group;
}

// --- Terrain mesh ---------------------------------------------------------------
function buildTerrain(scene, sunCfg) {
  const size = 2600;
  const seg = 220; // finer mesh so the craggy detail actually shows
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color(CFG.grassColor);
  const meadow = new THREE.Color(CFG.meadowColor);
  const fieldGold = new THREE.Color(CFG.fieldGold);
  const fieldGreen = new THREE.Color(CFG.fieldGreen);
  const rock = new THREE.Color(CFG.rockColor);
  const rockDark = new THREE.Color(CFG.rockDark);
  const rockSun = new THREE.Color(CFG.rockSun);
  const sand = new THREE.Color(CFG.sandColor);
  const c = new THREE.Color();
  const sunDir = new THREE.Vector3(sunCfg.x, sunCfg.y, sunCfg.z).normalize();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = pos.getY(i);
    const ny = nrm.getY(i);
    const dRiver = Math.abs(x - riverX(z));
    // Sun-facing shading baked in: warm light on slopes that face
    // the sun, cool shade on the rest. This is the light/shadow
    // layering the valley needs without a shadow map. The base is
    // kept high so shaded slopes read as cool rock, never black.
    const facing = Math.max(
      0,
      nrm.getX(i) * sunDir.x + nrm.getY(i) * sunDir.y + nrm.getZ(i) * sunDir.z,
    );
    const shade = 0.82 + 0.28 * facing;
    // Patchwork for the valley floor: fbm decides meadow, field gold
    // or field green, so the green is never one flat colour.
    const patch = fbm2(x * 0.004 + 11, z * 0.004 - 4, 3);
    if (h < 14 && dRiver < 60) c.copy(sand);
    else if (h < 30) {
      if (patch < 0.38) c.copy(grass);
      else if (patch < 0.58) c.copy(meadow);
      else if (patch < 0.76) c.copy(fieldGold);
      else c.copy(fieldGreen);
    } else if (h < 62) {
      // Grass fading to rock as the slope steepens.
      const rocky = sstep(0.78, 0.55, ny);
      c.copy(grass).lerp(rock, rocky);
      if (patch > 0.62) c.lerp(fieldGold, 0.35);
    } else if (h < 105) {
      c.copy(rock).lerp(rockSun, facing * 0.6);
    } else {
      c.copy(rock).lerp(rockDark, 0.55);
    }
    // The runway bluff and the village plateau are grass, not rock:
    // an airfield and a village read as settled ground.
    if (Math.hypot(x - 40, z + 760) < 150) c.copy(grass).lerp(meadow, 0.5);
    if (Math.hypot(x + 480, z - 520) < 110) c.copy(meadow).lerp(fieldGold, 0.25);
    // Large-scale variation so no two slopes match exactly.
    const v = 0.94 + 0.09 * fbm2(x * 0.001 + 3, z * 0.001 + 9, 3);
    colors[i * 3] = Math.min(1, c.r * shade * v);
    colors[i * 3 + 1] = Math.min(1, c.g * shade * v);
    colors[i * 3 + 2] = Math.min(1, c.b * shade * v);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  terrain.userData.isTerrain = true;
  scene.add(terrain);
  return terrain;
}

// --- River ----------------------------------------------------------------------
function buildRiver(scene) {
  // A winding ribbon with sandy banks: three vertices across the
  // width (sand, deep turquoise, sand) so the river has edges.
  const positions = [];
  const cols = [];
  const deep = new THREE.Color(CFG.riverColor);
  const shallow = new THREE.Color(CFG.riverShallow);
  const sand = new THREE.Color(CFG.sandColor);
  const c = new THREE.Color();
  const N = 110;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const z = -1300 + t * 2600;
    const cx = riverX(z);
    const y = terrainHeight(cx, z) + 0.9;
    const w = 21 + 8 * Math.sin(t * 9) + 4 * Math.sin(t * 23);
    // Left bank, centre, right bank.
    positions.push(cx - w - 5, y + 0.15, z, cx, y, z, cx + w + 5, y + 0.15, z);
    c.copy(sand);
    cols.push(c.r, c.g, c.b);
    c.copy(deep).lerp(shallow, 0.4 + 0.4 * Math.sin(t * 12));
    cols.push(c.r, c.g, c.b);
    c.copy(sand);
    cols.push(c.r, c.g, c.b);
  }
  const idx = [];
  for (let i = 0; i < N; i++) {
    const a = i * 3;
    idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    idx.push(a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  sg.setIndex(idx);
  sg.computeVertexNormals();
  const river = new THREE.Mesh(
    sg,
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 160, specular: 0xffe0b2, side: THREE.DoubleSide }),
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
  const broadMat = new THREE.MeshLambertMaterial({ color: 0x6aa84f });
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3, 6);
  const leafGeo = new THREE.ConeGeometry(2.6, 7, 7);
  const broadGeo = new THREE.SphereGeometry(3.4, 10, 8);
  const bushGeo = new THREE.SphereGeometry(2.2, 8, 6);
  for (let i = 0; i < 120; i++) {
    const x = range(rng, -900, 900);
    const z = range(rng, -900, 1000);
    const h = terrainHeight(x, z);
    if (h > 60) continue; // trees stay in the valley and on low slopes
    if (Math.abs(x - riverX(z)) < 24) continue; // not in the river
    if (Math.hypot(x - 40, z + 760) < 130) continue; // not on the runway bluff
    if (Math.hypot(x + 480, z - 520) < 100) continue; // not in the village
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.5;
    tree.add(trunk);
    // Mix pine cones and broadleaf canopies so the valley is not one tree.
    if (rng() < 0.55) {
      const leaf = new THREE.Mesh(leafGeo, rng() < 0.5 ? leafMat : leafMat2);
      leaf.position.y = 6;
      tree.add(leaf);
    } else {
      const canopy = new THREE.Mesh(broadGeo, broadMat);
      canopy.position.y = 5.2;
      canopy.scale.y = 0.8;
      tree.add(canopy);
    }
    const s = range(rng, 0.8, 1.7);
    tree.scale.set(s, s, s);
    tree.position.set(x, h, z);
    tree.rotation.y = rng() * Math.PI;
    group.add(tree);
  }
  // Bushes along the riverbank.
  for (let i = 0; i < 44; i++) {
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
// Steps that hug the hillside: each row is sunk into the slope at the
// height the terrain actually has there, with a darker retaining wall
// under its front edge.
function buildTerraces(scene) {
  const group = new THREE.Group();
  const greens = [0x6fae5e, 0x8fbf5a, 0xd9b36a, 0x5d9c52];
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x7a6a55 });
  // Hillside steps south-east of the valley, following the slope up.
  for (let row = 0; row < 8; row++) {
    const cx = 330 + row * 6;
    const cz = 300 + row * 22;
    const y = terrainHeight(cx, cz);
    const w = 130 - row * 9;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w, 2.4, 15),
      new THREE.MeshLambertMaterial({ color: greens[row % greens.length] }),
    );
    slab.position.set(cx, y + 0.6, cz);
    slab.rotation.y = -0.12;
    group.add(slab);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, 1.2), wallMat);
    wall.position.set(cx, y - 0.6, cz + 7.6);
    wall.rotation.y = -0.12;
    group.add(wall);
  }
  // A second smaller set on the opposite bank.
  for (let row = 0; row < 5; row++) {
    const cx = riverX(-160) - 120 - row * 4;
    const cz = -160 + row * 18;
    const y = terrainHeight(cx, cz);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(72 - row * 6, 2.2, 12),
      new THREE.MeshLambertMaterial({ color: greens[(row + 2) % greens.length] }),
    );
    slab.position.set(cx, y + 0.6, cz);
    slab.rotation.y = 0.2;
    group.add(slab);
  }
  // A third set climbing the south-west slope above the village, so
  // both sides of the valley are terraced.
  for (let row = 0; row < 5; row++) {
    const cx = -560 - row * 4;
    const cz = 680 + row * 20;
    const y = terrainHeight(cx, cz);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(66 - row * 5, 2.2, 12),
      new THREE.MeshLambertMaterial({ color: greens[(row + 1) % greens.length] }),
    );
    slab.position.set(cx, y + 0.6, cz);
    slab.rotation.y = -0.25;
    group.add(slab);
  }
  // Hay bales in the valley fields.
  const baleMat = new THREE.MeshLambertMaterial({ color: 0xd9b36a });
  for (const [bx, bz] of [[180, 420], [220, 380], [150, 300], [-200, 600], [60, -120], [300, 100]]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 10), baleMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(bx, terrainHeight(bx, bz) + 2.2, bz);
    group.add(bale);
  }
  scene.add(group);
  return group;
}

// --- Bridge between two cliffs ----------------------------------------------------
function buildBridge(scene) {
  const group = new THREE.Group();
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x9c8a76 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x4a3f35 });
  const lampMat = new THREE.MeshBasicMaterial({ color: CFG.amber });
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
    // Small amber lamps along the deck edge.
    if (i % 4 === 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), lampMat);
      lamp.position.set(x, y + 2.2, 3.4);
      group.add(lamp);
    }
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

// --- Trails and landmarks -----------------------------------------------------
// A dirt trail hugging the terrain: one ribbon per stretch, built
// from a Catmull-Rom path so the world has roads to follow.
function buildTrail(scene, points) {
  const pts = points.map(([x, z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.5, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const N = 90;
  const positions = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N);
    const t = curve.getTangent(i / N);
    const len = Math.hypot(t.x, t.z) || 1;
    const ox = (-t.z / len) * 2.6;
    const oz = (t.x / len) * 2.6;
    positions.push(p.x - ox, terrainHeight(p.x - ox, p.z - oz) + 0.5, p.z - oz);
    positions.push(p.x + ox, terrainHeight(p.x + ox, p.z + oz) + 0.5, p.z + oz);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xc9b18a })));
}

// A waterfall on the gorge wall south of the bridge: a pale ribbon
// falling from the rim to the canyon floor, with foam at its base.
function buildWaterfall(scene) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.55, 'rgba(190,230,240,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0.95)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const fall = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 52),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
  );
  fall.position.set(-598, 52, -140);
  fall.rotation.y = Math.PI / 2; // face east, toward the valley
  scene.add(fall);
  const foam = new THREE.Mesh(
    new THREE.CircleGeometry(7, 16),
    new THREE.MeshBasicMaterial({ color: 0xeef8fa, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(-598, terrainHeight(-598, -140) + 1.2, -140);
  scene.add(foam);
  return fall;
}

// A windmill on the hill above the village (Ref: landmark-rich
// world): a stone tower with four turning sails, facing the valley.
function buildWindmill(scene) {
  const group = new THREE.Group();
  const x = -360;
  const z = 430;
  const y = terrainHeight(x, z);
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 4.5, 16, 8),
    new THREE.MeshLambertMaterial({ color: 0xd8cdb8 }),
  );
  tower.position.set(x, y + 8, z);
  group.add(tower);
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(3.6, 4, 8),
    new THREE.MeshLambertMaterial({ color: 0x8a4a3a }),
  );
  cap.position.set(x, y + 18, z);
  group.add(cap);
  // Two crossed sail boards make the four sails; the hub turns.
  const sails = new THREE.Group();
  const sailMat = new THREE.MeshLambertMaterial({ color: 0xf2e8d5 });
  for (const r of [Math.PI / 4, -Math.PI / 4]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 0.2), sailMat);
    board.rotation.z = r;
    sails.add(board);
  }
  sails.position.set(x, y + 15, z + 4.6);
  group.add(sails);
  scene.add(group);
  return { group, sails };
}

// Sky Lodge: a tiny mountain lodge on the ridge east of the approach,
// two huts and a lookout tower with warm windows - a landmark the
// pilot can spot from the valley.
function buildLodge(scene) {
  const group = new THREE.Group();
  const y = terrainHeight(300, -350);
  const hutMat = new THREE.MeshLambertMaterial({ color: 0x8a6a4a });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x5d3a2a });
  const winMat = new THREE.MeshBasicMaterial({ color: CFG.amber });
  for (const [dx, dz, w] of [[-10, 6, 9], [8, -4, 7]]) {
    const hut = new THREE.Mesh(new THREE.BoxGeometry(w, 5, 7), hutMat);
    hut.position.set(300 + dx, y + 2.5, -350 + dz);
    hut.rotation.y = 0.5;
    group.add(hut);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 3, 4), roofMat);
    roof.position.set(300 + dx, y + 6.5, -350 + dz);
    roof.rotation.y = Math.PI / 4 + 0.5;
    group.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), winMat);
    win.position.set(300 + dx, y + 2.8, -350 + dz + 3.6);
    group.add(win);
  }
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.8, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0x9a8d7c }),
  );
  tower.position.set(300, y + 6, -350);
  group.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3, 4, 8), roofMat);
  cap.position.set(300, y + 14, -350);
  group.add(cap);
  scene.add(group);
  return group;
}

// --- Village on the plateau ---------------------------------------------------------
// A planned village, not a scatter: a main street east-west with
// houses in rows on both sides, a cross street north-south, and an
// open square in the middle with the watchtower and the church.
function buildVillage(scene) {
  const group = new THREE.Group();
  const rng = mulberry32(21);
  const baseY = 64;
  const walls = [0xf2e8d5, 0xe8d9b8, 0xd9e4e0, 0xf6d9a8];
  const roofs = [0xb85c38, 0x8a4a3a, 0x5d7a52, 0x3f6a7a];
  // [x, z, facing]: main street rows (face the street) and cross
  // street rows. i = 0 is the square, left open.
  const spots = [];
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    spots.push([-480 + i * 16, 520 - 13, 0]);
    spots.push([-480 + i * 16, 520 + 13, Math.PI]);
  }
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    spots.push([-480 - 13, 520 + i * 16, Math.PI / 2]);
    spots.push([-480 + 13, 520 + i * 16, -Math.PI / 2]);
  }
  for (const [x, z, rot] of spots) {
    const w = range(rng, 7, 11);
    const d = range(rng, 7, 10);
    const h = range(rng, 5, 8);
    const jx = x + range(rng, -2, 2);
    const jz = z + range(rng, -2, 2);
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ color: walls[int(rng, 0, walls.length)] }),
    );
    house.position.set(jx, baseY + h / 2, jz);
    house.rotation.y = rot;
    group.add(house);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.5, 4),
      new THREE.MeshLambertMaterial({ color: roofs[int(rng, 0, roofs.length)] }),
    );
    roof.position.set(jx, baseY + h + 1.7, jz);
    roof.rotation.y = Math.PI / 4 + rot;
    group.add(roof);
    // A warm window on the front face, glowing at dawn.
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({ color: CFG.amber }),
    );
    win.position.set(jx + Math.sin(rot) * (d / 2 + 0.06), baseY + h * 0.55, jz + Math.cos(rot) * (d / 2 + 0.06));
    win.rotation.y = rot;
    group.add(win);
  }
  // Watchtower with a pointed roof, and a small church with a spire,
  // both on the square.
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 4.2, 16, 8),
    new THREE.MeshLambertMaterial({ color: 0xe8d9b8 }),
  );
  tower.position.set(-448, baseY + 8, 520);
  group.add(tower);
  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.6, 6, 8),
    new THREE.MeshLambertMaterial({ color: 0x8a4a3a }),
  );
  towerRoof.position.set(-448, baseY + 19, 520);
  group.add(towerRoof);
  const church = new THREE.Mesh(
    new THREE.BoxGeometry(10, 9, 16),
    new THREE.MeshLambertMaterial({ color: 0xf2e8d5 }),
  );
  church.position.set(-512, baseY + 4.5, 520);
  church.rotation.y = 0.4;
  group.add(church);
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 9, 4),
    new THREE.MeshLambertMaterial({ color: 0x3f6a7a }),
  );
  spire.position.set(-512, baseY + 13.5, 520);
  spire.rotation.y = Math.PI / 4 + 0.4;
  group.add(spire);
  scene.add(group);
  return group;
}

// --- Runway on the high bluff --------------------------------------------------------
// A real runway with perspective: a textured strip (centreline,
// threshold keys, touchdown bars, big "09"), amber edge lights on
// posts, a cyan approach-light chase, PAPI lights, a hangar, a
// windsock and fuel drums, all on a grass bluff.
function buildRunway(scene) {
  const group = new THREE.Group();
  const bx = 40;
  const bz = -760;
  const by = 118;
  // Paved strip: a textured top plane over a darker base slab.
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(20, 1.4, 160),
    new THREE.MeshLambertMaterial({ color: 0x39424c }),
  );
  base.position.set(bx, by + 0.4, bz);
  group.add(base);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 150),
    new THREE.MeshStandardMaterial({ map: makeRunwayTexture(), roughness: 0.9, metalness: 0.05 }),
  );
  top.rotation.x = -Math.PI / 2;
  top.position.set(bx, by + 1.15, bz);
  group.add(top);
  // Amber edge lights on short posts, both sides.
  const edgeMat = new THREE.MeshBasicMaterial({ color: CFG.amber });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const edgeLights = [];
  for (let i = -7; i <= 7; i++) {
    for (const sx of [-9.5, 9.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.4, 6), postMat);
      post.position.set(bx + sx, by + 1.8, bz + i * 10);
      group.add(post);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6), edgeMat);
      l.position.set(bx + sx, by + 2.7, bz + i * 10);
      group.add(l);
      edgeLights.push(l);
    }
  }
  // Approach lights fanning out to the south (the landing direction):
  // five crossbars of three cyan lights, chased in sequence.
  const approachMat = new THREE.MeshBasicMaterial({ color: CFG.trimCyan });
  const approachLights = [];
  for (let i = 1; i <= 5; i++) {
    for (const sx of [-6, 0, 6]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), approachMat);
      l.position.set(bx + sx, by + 1.4, bz + 82 + i * 15);
      group.add(l);
      approachLights.push(l);
    }
  }
  // PAPI: four lights beside the threshold (two white, two red from
  // the approach side - here amber/white for the palette).
  const papiLights = [];
  const papiWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const papiAmber = new THREE.MeshBasicMaterial({ color: CFG.amber });
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.4, 1.4),
      i < 2 ? papiWhite : papiAmber,
    );
    l.position.set(bx + 16, by + 1.8, bz + 58 + i * 3);
    group.add(l);
    papiLights.push(l);
  }
  // Hangar: an arched roof with a teal door, east of the strip.
  const hangarMat = new THREE.MeshLambertMaterial({ color: 0x7d8b96 });
  const hangar = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 22, 14, 1, false, 0, Math.PI), hangarMat);
  hangar.rotation.z = Math.PI / 2;
  hangar.rotation.y = Math.PI / 2;
  hangar.position.set(bx + 34, by + 1.2, bz - 30);
  group.add(hangar);
  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 8),
    new THREE.MeshLambertMaterial({ color: CFG.wingTeal }),
  );
  door.position.set(bx + 25.2, by + 5.2, bz - 30);
  door.rotation.y = -Math.PI / 2;
  group.add(door);
  // Small terminal building with a lit window strip.
  const terminal = new THREE.Mesh(
    new THREE.BoxGeometry(14, 6, 10),
    new THREE.MeshLambertMaterial({ color: 0xf2e8d5 }),
  );
  terminal.position.set(bx - 24, by + 4.2, bz + 20);
  group.add(terminal);
  const termWin = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xffd166 }),
  );
  termWin.position.set(bx - 24, by + 5, bz + 25.1);
  group.add(termWin);
  // Windsock and fuel drums.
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
  const drumMat = new THREE.MeshLambertMaterial({ color: 0x8a4a3a });
  for (let i = 0; i < 3; i++) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.4, 10), drumMat);
    drum.position.set(bx + 22 + i * 2.6, by + 2.4, bz + 55);
    group.add(drum);
  }
  scene.add(group);
  return {
    group,
    position: new THREE.Vector3(bx, by, bz),
    heading: 0,
    length: 150,
    width: 16,
    edgeLights,
    approachLights,
    papiLights,
  };
}

// --- Beacons -------------------------------------------------------------------------
// A beacon is a small tower with a glowing orb and a soft halo sprite.
// Amber and weak while the skyway is down; cyan and beaming once restored.
function buildBeacon(scene, x, z, name, glowTex) {
  const y = terrainHeight(x, z);
  const group = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.4, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0x5a6a72 }),
  );
  tower.position.y = 6;
  group.add(tower);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 16, 12),
    new THREE.MeshBasicMaterial({ color: CFG.beaconAmber, transparent: true, opacity: 0.9 }),
  );
  orb.position.y = 13.5;
  group.add(orb);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: CFG.beaconAmber, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  halo.position.y = 13.5;
  halo.scale.set(22, 22, 1);
  group.add(halo);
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
  return { name, group, orb, halo, light, beam, position: new THREE.Vector3(x, y + 13.5, z), restored: false };
}

export function restoreBeacon(beacon, runwayPos) {
  beacon.restored = true;
  beacon.orb.material.color.set(CFG.beaconCyan);
  beacon.halo.material.color.set(CFG.beaconCyan);
  beacon.light.color.set(CFG.beaconCyan);
  beacon.light.intensity = 26;
  // Aim the beam from the beacon toward the runway.
  const a = beacon.position;
  const b = runwayPos.clone().setY(runwayPos.y + 4);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  beacon.beam.position.copy(mid).sub(beacon.group.position);
  beacon.beam.scale.set(1, len, 1);
  const dir = b.clone().sub(a).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  beacon.beam.quaternion.copy(quat);
  beacon.beam.visible = true;
}

// Navigation rings: thick glowing metal hoops with tick marks,
// inward chevrons and a soft halo. They rotate as you approach,
// light up as you near, and burst into light particles when flown
// through. The ring is a visual focal point, not a line.
function buildRing(scene, x, y, z, radius, index, glowTex) {
  const group = new THREE.Group();
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.95, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0xd8e4ea,
      metalness: 0.85,
      roughness: 0.25,
      emissive: CFG.ringColor,
      emissiveIntensity: 0.3,
    }),
  );
  group.add(torus);
  const glow = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 2.4, 8, 48),
    new THREE.MeshBasicMaterial({
      color: CFG.ringColor,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(glow);
  // Twelve tick marks around the ring, like a clock face.
  const tickMat = new THREE.MeshBasicMaterial({ color: CFG.ringColor });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), tickMat);
    tick.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    tick.rotation.z = a - Math.PI / 2;
    group.add(tick);
  }
  // Four chevrons pointing into the ring, marking the flight line.
  const chevGeo = new THREE.ConeGeometry(1.7, 3.4, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const chev = new THREE.Mesh(chevGeo, tickMat);
    chev.position.set(Math.cos(a) * radius * 0.92, Math.sin(a) * radius * 0.92, 0);
    chev.rotation.z = a + Math.PI / 2;
    group.add(chev);
  }
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: CFG.ringColor, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  halo.scale.set(radius * 4.2, radius * 4.2, 1);
  group.add(halo);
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

// --- Clouds (depth layers 1 and 4) --------------------------------------------------------
// Puffs shaded by vertex colour (white tops, cool grey-blue bellies),
// mist sheets hugging the valley floor, big high clouds, and the sky
// streaks from buildSky.
function shadePuff(geo, topColor, bottomColor) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(topColor);
  const bot = new THREE.Color(bottomColor);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) + 1) / 2));
    c.copy(bot).lerp(top, t);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildClouds(scene, rng) {
  const group = new THREE.Group();
  const puffGeo = shadePuff(new THREE.SphereGeometry(1, 12, 9), 0xffffff, 0xb7c6d4);
  const puffMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 });
  const warmGeo = shadePuff(new THREE.SphereGeometry(1, 12, 9), 0xfff2d8, 0xe8b48c);
  const warmMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 });
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0.32 });
  const clouds = [];
  // Mid clouds: fewer, BIGGER clusters of shaded puffs drifting
  // over the valley, so they read as real cumulus masses with
  // volume instead of scattered cotton balls.
  for (let i = 0; i < 22; i++) {
    const cluster = new THREE.Group();
    const n = int(rng, 3, 6);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(puffGeo, puffMat);
      puff.position.set(range(rng, -34, 34), range(rng, -5, 6), range(rng, -18, 18));
      const s = range(rng, 20, 42);
      puff.scale.set(s, s * 0.5, s * 0.7);
      cluster.add(puff);
    }
    cluster.position.set(range(rng, -1200, 1200), range(rng, 150, 420), range(rng, -1200, 1200));
    group.add(cluster);
    clouds.push({ group: cluster, speed: range(rng, 1.5, 4) });
  }
  // Golden dawn bank: wide flat clusters low on the eastern horizon,
  // bellies lit warm by the rising sun.
  for (let i = 0; i < 7; i++) {
    const cluster = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(warmGeo, warmMat);
      puff.position.set(range(rng, -50, 50), range(rng, -3, 4), range(rng, -14, 14));
      const s = range(rng, 30, 55);
      puff.scale.set(s, s * 0.32, s * 0.5);
      cluster.add(puff);
    }
    cluster.position.set(range(rng, 900, 1900), range(rng, 130, 260), range(rng, -1200, 600));
    group.add(cluster);
    clouds.push({ group: cluster, speed: range(rng, 0.6, 1.4) });
  }
  // Low mist: wide soft sheets hugging the valley floor, denser and
  // lower than v2 so the river winds through haze at dawn.
  for (let i = 0; i < 22; i++) {
    const sheet = new THREE.Mesh(puffGeo, mistMat);
    sheet.position.set(range(rng, -800, 800), range(rng, 8, 38), range(rng, -900, 900));
    sheet.scale.set(range(rng, 70, 140), range(rng, 6, 12), range(rng, 40, 90));
    group.add(sheet);
    clouds.push({ group: sheet, speed: range(rng, 1, 2.5) });
  }
  // Big high clouds for the sky layer, larger than v4 so the sky
  // has real depth above the valley.
  for (let i = 0; i < 8; i++) {
    const cluster = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(puffGeo, puffMat);
      puff.position.set(range(rng, -40, 40), range(rng, -4, 6), range(rng, -20, 20));
      const s = range(rng, 42, 72);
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
export function rebuildCourse(scene, oldRings, course, glowTex) {
  for (const r of oldRings) scene.remove(r.group);
  const tex = glowTex || makeGlowTexture('rgba(255,255,255,1)', 'rgba(34,211,238,0.5)');
  return course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i, tex));
}

// --- Assemble -------------------------------------------------------------------------------
export function buildWorld(scene, mission, course) {
  const rng = mulberry32(20261126);
  const sunCfg = mission.sun;
  const glowTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(34,211,238,0.5)');
  const sky = buildSky(scene, sunCfg);
  buildDistantMountains(scene);
  const terrain = buildTerrain(scene, sunCfg);
  const river = buildRiver(scene);
  buildTerraces(scene);
  buildTrees(scene);
  buildBridge(scene);
  buildTrail(scene, [[-480, 520], [-540, 350], [-590, 180], [-660, 60], [-730, 10]]);
  buildTrail(scene, [[-500, -10], [-460, -150], [-360, -260], [-260, -300]]);
  buildWaterfall(scene);
  buildLodge(scene);
  const windmill = buildWindmill(scene);
  buildVillage(scene);
  const runway = buildRunway(scene);
  const clouds = buildClouds(scene, rng);
  const particles = createParticles(scene);

  // Lights: a warm eastern sun, a soft sky fill, and a faint cool
  // bounce from the west so shaded slopes are never pitch black.
  const sun = new THREE.DirectionalLight(sunCfg.color, sunCfg.intensity);
  sun.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  scene.add(sun);
  const bounce = new THREE.DirectionalLight(0x9fb8cc, 0.35);
  bounce.position.set(-1200, 300, 600);
  scene.add(bounce);
  scene.add(new THREE.AmbientLight(0xbfd4e0, 0.45));
  const hemi = new THREE.HemisphereLight(0xcfe0ee, 0x5a6a5a, 0.65);
  scene.add(hemi);
  // Mist: pale blue-grey fog for atmospheric depth. Nearer and
  // denser than v2, so distant ridges fade into haze.
  scene.fog = new THREE.Fog(CFG.mistColor, 450, 2800);

  // Rings from the mission course; beacons sit near the course.
  const rings = course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i, glowTex));
  const beacons = [
    buildBeacon(scene, -430, 470, 'VILLAGE BEACON', glowTex),
    buildBeacon(scene, riverX(120) + 90, 120, 'VALLEY BEACON', glowTex),
    // The runway beacon sits well east of the strip so it never
    // crowds the runway in the landing shot.
    buildBeacon(scene, 175, -600, 'RUNWAY BEACON', glowTex),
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
    glowTex,
    // Spawn: airborne at the south end of the valley, heading north.
    spawn: {
      position: new THREE.Vector3(riverX(950), terrainHeight(riverX(950), 950) + 130, 950),
      heading: 0,
      speed: 48,
    },
    update(dt, t) {
      // Clouds drift slowly; the windmill sails turn; the approach
      // lights chase toward the runway; unrestored beacons breathe.
      windmill.sails.rotation.z += dt * 0.5;
      for (const c of clouds.clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 1400) c.group.position.x = -1400;
      }
      for (let i = 0; i < runway.approachLights.length; i++) {
        const phase = (t * 1.6 - Math.floor(i / 3) * 0.28) % 1;
        const m = runway.approachLights[i].material;
        m.opacity = 1;
        const s = 0.75 + 0.45 * Math.max(0, Math.sin(phase * Math.PI));
        runway.approachLights[i].scale.set(s, s, s);
      }
      for (let i = 0; i < beacons.length; i++) {
        const b = beacons[i];
        if (!b.restored) {
          const pulse = 1 + 0.07 * Math.sin(t * 2 + i * 1.7);
          b.orb.scale.set(pulse, pulse, pulse);
        }
      }
      particles.update(dt);
    },
  };
}
