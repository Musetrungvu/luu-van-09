

import * as THREE from '../vendor/three.module.min.js';
import { CFG } from './config.js';
import { mulberry32, range, int, fbm2, ridged2, sstep } from './random.js';

export function riverX(z) {
  return 260 * Math.sin(z * 0.0016 + 0.4) + 130 * Math.sin(z * 0.0042 - 1.1);
}

export function terrainHeight(x, z) {

  const r = ridged2(x * 0.0016 + 7.3, z * 0.0016 - 2.9, 4);
  let h = 14 + Math.pow(r, 3) * 195;

  const dRiver = Math.abs(x - riverX(z));
  const valley = sstep(60, 420, dRiver);
  h = 6 + (h - 6) * valley;

  const gorge = sstep(160, 30, Math.abs(x + 620));
  h = Math.max(12, h - 60 * gorge);

  const dVillage = Math.hypot(x + 480, z - 520);
  const vil = sstep(150, 60, dVillage);
  h = h * (1 - vil) + 64 * vil;
  const dRunway = Math.hypot(x - 40, z + 760);
  const run = sstep(320, 140, dRunway);
  h = h * (1 - run) + 118 * run;

  const dApproach = Math.abs(x - 40);
  if (z > -820 && z < -280 && dApproach < 120) {
    const t = (-280 - z) / 480;
    const approachH = 30 + t * 88;
    const mask = sstep(120, 50, dApproach);
    h = h * (1 - mask) + approachH * mask;
  }

  h += 2.0 * Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.019 - 0.6);

  h += 5 * ridged2(x * 0.012 + 3.1, z * 0.012 - 1.4, 3);
  return h;
}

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

function makeDetailTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = 150 + Math.random() * 105;
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
  }
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = `rgba(90,90,90,${0.10 + Math.random() * 0.12})`;
    g.lineWidth = 1 + Math.random() * 1.6;
    g.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 22);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeRiverTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 60; i++) {
    const x = 8 + Math.random() * 112;
    const y = Math.random() * 256;
    const len = 20 + Math.random() * 60;
    const grad = g.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = grad;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 6, y + len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRunwayTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#4b5763';
  g.fillRect(0, 0, 256, 1024);

  for (let i = 0; i < 2600; i++) {
    const v = 60 + Math.random() * 40;
    g.fillStyle = `rgba(${v},${v + 6},${v + 12},0.35)`;
    g.fillRect(Math.random() * 256, Math.random() * 1024, 2, 2);
  }
  g.fillStyle = '#f2efe4';

  g.fillRect(10, 0, 5, 1024);
  g.fillRect(241, 0, 5, 1024);

  for (let y = 30; y < 1024; y += 86) g.fillRect(124, y, 8, 48);

  for (const y0 of [14, 950]) {
    for (let i = 0; i < 6; i++) g.fillRect(28 + i * 38, y0, 22, 60);
  }

  for (const y0 of [150, 210, 790, 850]) {
    g.fillRect(52, y0, 44, 14);
    g.fillRect(160, y0, 44, 14);
  }

  g.save();
  g.translate(128, 700);
  g.font = '800 92px "Baloo 2", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('09', 0, 0);
  g.restore();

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

function buildSky(scene, sunCfg) {
  const sunDir = new THREE.Vector3(sunCfg.x, sunCfg.y, sunCfg.z).normalize();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3000, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZen: { value: new THREE.Color(CFG.skyTop) },
        uMid: { value: new THREE.Color(CFG.skyMid) },
        uRose: { value: new THREE.Color(CFG.skyRose) },
        uHor: { value: new THREE.Color(CFG.skyHorizon) },
        uFog: { value: new THREE.Color(CFG.mistColor) },
        uSunDir: { value: sunDir },
        uSunCol: { value: new THREE.Color(0xffe9b8) },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 mv = modelViewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 vDir; uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uRose; uniform vec3 uHor; uniform vec3 uFog; uniform vec3 uSunDir; uniform vec3 uSunCol; void main(){ vec3 d = normalize(vDir); float y = max(d.y, 0.0); vec3 col = mix(uHor, uRose, smoothstep(0.02, 0.14, y)); col = mix(col, uMid, smoothstep(0.14, 0.32, y)); col = mix(col, uZen, smoothstep(0.32, 0.75, y)); float haze = exp(-abs(d.y) * 8.0); col = mix(col, uFog, haze * 0.7); float s = max(dot(d, uSunDir), 0.0); col = mix(col, vec3(1.0, 0.96, 0.85), smoothstep(0.9994, 0.9998, s)); col += uSunCol * (pow(s, 256.0) * 0.8 + pow(s, 32.0) * 0.25 + pow(s, 8.0) * 0.08); col += vec3(1.0, 0.6, 0.3) * pow(s, 4.0) * haze * 0.3; if (d.y < 0.0) col = mix(col, uFog, clamp(-d.y * 6.0, 0.0, 1.0)); gl_FragColor = vec4(col, 1.0); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  scene.add(dome);

  const streakTex = makeStreakTexture();
  const streaks = new THREE.Group();
  const rng = mulberry32(31);
  for (let i = 0; i < 12; i++) {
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
  return { sky: dome, streaks };
}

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

  buildRidgeRing(scene, 2150, 240, 640, 3.1, 0x7e9ab0, 0xd8cdb4);
  buildRidgeRing(scene, 2650, 320, 780, 8.7, 0x9db8c8, 0xe8dcc2);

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

function buildTerrain(scene, sunCfg) {
  const size = 2600;
  const seg = 220;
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

    const facing = Math.max(
      0,
      nrm.getX(i) * sunDir.x + nrm.getY(i) * sunDir.y + nrm.getZ(i) * sunDir.z,
    );
    const shade = 0.82 + 0.28 * facing;

    const patch = fbm2(x * 0.004 + 11, z * 0.004 - 4, 3);
    if (h < 14 && dRiver < 60) c.copy(sand);
    else if (h < 30) {
      if (patch < 0.38) c.copy(grass);
      else if (patch < 0.58) c.copy(meadow);
      else if (patch < 0.76) c.copy(fieldGold);
      else c.copy(fieldGreen);
    } else if (h < 62) {

      const rocky = sstep(0.78, 0.55, ny);
      c.copy(grass).lerp(rock, rocky);
      if (patch > 0.62) c.lerp(fieldGold, 0.35);
    } else if (h < 105) {
      c.copy(rock).lerp(rockSun, facing * 0.6);
    } else {
      c.copy(rock).lerp(rockDark, 0.55);
    }

    if (Math.hypot(x - 40, z + 760) < 150) c.copy(grass).lerp(meadow, 0.5);
    if (Math.hypot(x + 480, z - 520) < 110) c.copy(meadow).lerp(fieldGold, 0.25);

    const v = 0.94 + 0.09 * fbm2(x * 0.001 + 3, z * 0.001 + 9, 3);
    colors[i * 3] = Math.min(1, c.r * shade * v);
    colors[i * 3 + 1] = Math.min(1, c.g * shade * v);
    colors[i * 3 + 2] = Math.min(1, c.b * shade * v);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: makeDetailTexture(), roughness: 0.9, metalness: 0.15, flatShading: true, envMapIntensity: 0.45 }));
  terrain.receiveShadow = true;
  terrain.userData.isTerrain = true;
  scene.add(terrain);
  return terrain;
}

function buildRiver(scene) {

  const positions = [];
  const cols = [];
  const uvs = [];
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

    positions.push(cx - w - 5, y + 0.15, z, cx, y, z, cx + w + 5, y + 0.15, z);
    uvs.push(0, t * 8, 0.5, t * 8, 1, t * 8);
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
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sg.setIndex(idx);
  sg.computeVertexNormals();
  const riverTex = makeRiverTexture();
  const river = new THREE.Mesh(
    sg,
    new THREE.MeshPhongMaterial({ vertexColors: true, map: riverTex, shininess: 220, specular: 0xfff0c0, side: THREE.DoubleSide }),
  );
  river.userData.isRiver = true;
  river.userData.tex = riverTex;
  scene.add(river);
  return river;
}

function buildTrees(scene) {
  const group = new THREE.Group();
  const rng = mulberry32(55);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 1, 6);
  const coneGeo = new THREE.ConeGeometry(1, 1, 7);
  const blobGeo = new THREE.SphereGeometry(1, 10, 8);
  const tuftGeo = new THREE.ConeGeometry(0.45, 1, 5);
  const pineGreens = [0x2f6b3a, 0x357a40, 0x2a5f33, 0x3f7a44, 0x2e6b34];
  const broadGreens = [0x5d9c52, 0x6aa84f, 0x7fb35a, 0x4f8a48];
  const bushGreens = [0x4a6b35, 0x556b32, 0x3f5c2e, 0x5d7a3a];
  const grassGreens = [0x7fae4e, 0x8fbf5a, 0x6fae5e, 0x9cbf5a];
  const trunkBrowns = [0x6b4a2f, 0x5d3f28, 0x7a5540, 0x4f3a26];
  // Ring ground spots, all missions: keep a clear patch under each ring.
  const ringSpots = [
    [riverX(650), 650], [riverX(350), 350], [-430, 470], [-620, 0], [40, -600],
    [riverX(500), 500], [-620, 480], [-620, 200], [-620, -100], [-620, -420],
    [riverX(600), 600], [-300, 350], [-620, 100], [-200, -250], [300, -450],
    [riverX(700), 700], [riverX(300), 300], [-500, -100], [-200, -500],
    [300, -700], [700, -800], [600, -800], [300, -600], [-100, -500], [-400, -300],
  ];
  function clearOf(x, z) {
    if (Math.abs(x - riverX(z)) < 22) return false;
    if (Math.hypot(x - 40, z + 760) < 160) return false;
    if (Math.abs(x - 40) < 110 && z > -830 && z < -270) return false;
    if (Math.hypot(x + 480, z - 520) < 72) return false;
    if (x > -770 && x < -470 && Math.abs(z) < 20) return false;
    if (x > 260 && x < 400 && z > 280 && z < 470) return false;
    if (x > -290 && x < -130 && z > -180 && z < -60) return false;
    if (x > -640 && x < -480 && z > 660 && z < 790) return false;
    for (const [rx, rz] of ringSpots) if (Math.hypot(x - rx, z - rz) < 25) return false;
    return true;
  }
  // Forest cluster centres: small woods on the valley floor.
  const centres = [];
  let guard = 0;
  while (centres.length < 10 && guard++ < 500) {
    const x = range(rng, -950, 950), z = range(rng, -1000, 1050);
    const h = terrainHeight(x, z);
    if (h < 12 || h > 50 || !clearOf(x, z)) continue;
    if (centres.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 200)) continue;
    centres.push([x, z]);
  }
  function spot() {
    let x, z;
    if (rng() < 0.55 && centres.length) {
      const c = centres[Math.floor(rng() * centres.length)];
      const a = rng() * Math.PI * 2, r = 25 + Math.sqrt(rng()) * 60;
      x = c[0] + Math.cos(a) * r; z = c[1] + Math.sin(a) * r;
    } else {
      x = range(rng, -1000, 1000); z = range(rng, -1050, 1100);
    }
    const h = terrainHeight(x, z);
    if (h > 78 || !clearOf(x, z)) return null;
    const keep = h < 25 ? 1 : h < 45 ? 0.7 : h < 60 ? 0.45 : 0.2;
    if (rng() > keep) return null;
    return { x, z, h };
  }
  const pines = [], broads = [], bushes = [], tufts = [];
  function fill(list, n, tries) {
    for (let i = 0, got = 0; i < tries && got < n; i++) {
      const s = spot();
      if (!s) continue;
      list.push({ x: s.x, z: s.z, h: s.h, sc: range(rng, 0.9, 1.6), rot: rng() * Math.PI * 2 });
      got++;
    }
  }
  fill(pines, 230, 1200);
  fill(broads, 95, 600);
  fill(bushes, 170, 900);
  // River banks: trees and bushes hugging the water.
  for (let i = 0; i < 400 && pines.length < 260; i++) {
    const z = range(rng, -1000, 1100);
    const x = riverX(z) + (rng() < 0.5 ? -1 : 1) * range(rng, 26, 70);
    const h = terrainHeight(x, z);
    if (h > 60 || !clearOf(x, z)) continue;
    const t = { x, z, h, sc: range(rng, 0.9, 1.5), rot: rng() * Math.PI * 2 };
    if (rng() < 0.55) pines.push(t); else if (rng() < 0.5) broads.push(t); else bushes.push(t);
  }
  // Village edge: a loose ring of broadleafs and bushes around the houses.
  for (let i = 0; i < 160; i++) {
    const a = rng() * Math.PI * 2, r = 78 + rng() * 62;
    const x = -480 + Math.cos(a) * r, z = 520 + Math.sin(a) * r;
    const h = terrainHeight(x, z);
    if (h > 70 || !clearOf(x, z)) continue;
    const t = { x, z, h, sc: range(rng, 0.9, 1.4), rot: rng() * Math.PI * 2 };
    if (rng() < 0.6) broads.push(t); else bushes.push(t);
  }
  // Grass tufts: river banks and village meadows.
  for (let i = 0; i < 700 && tufts.length < 200; i++) {
    let x, z;
    if (rng() < 0.6) {
      const rz = range(rng, -1000, 1100);
      x = riverX(rz) + (rng() < 0.5 ? -1 : 1) * range(rng, 24, 48); z = rz;
    } else {
      const a = rng() * Math.PI * 2, r = 75 + rng() * 85;
      x = -480 + Math.cos(a) * r; z = 520 + Math.sin(a) * r;
    }
    const h = terrainHeight(x, z);
    if (h > 65 || !clearOf(x, z)) continue;
    tufts.push({ x, z, h, sc: range(rng, 0.8, 1.5), rot: rng() * Math.PI * 2 });
  }
  // Instance writer: each part is a local offset from the tree base,
  // rotated by the tree quaternion so the whole tree leans as one.
  const m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion(), qy = new THREE.Quaternion();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const nrm = new THREE.Vector3(), off = new THREE.Vector3(), col = new THREE.Color();
  function groundQuat(x, z, rotY) {
    const e = 6;
    const nx = (terrainHeight(x - e, z) - terrainHeight(x + e, z)) / (2 * e);
    const nz = (terrainHeight(x, z - e) - terrainHeight(x, z + e)) / (2 * e);
    nrm.set(nx, 1, nz).normalize();
    const horiz = Math.hypot(nrm.x, nrm.z), maxT = 0.213;
    if (horiz > maxT) { const k = maxT / horiz; nrm.x *= k; nrm.z *= k; nrm.normalize(); }
    q.setFromUnitVectors(up, nrm);
    qy.setFromAxisAngle(up, rotY);
    return qy.multiply(q);
  }
  function part(mesh, i, t, qq, dx, dy, dz, sx, sy, sz, hex) {
    off.set(dx, dy, dz).applyQuaternion(qq);
    pos.set(t.x + off.x, t.h + off.y, t.z + off.z);
    scl.set(sx, sy, sz);
    m4.compose(pos, qq, scl);
    mesh.setMatrixAt(i, m4);
    col.setHex(hex);
    col.offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.06);
    mesh.setColorAt(i, col);
  }
  function pickHex(arr) { return arr[Math.floor(rng() * arr.length)]; }
  const nP = pines.length, nB = broads.length, nU = bushes.length, nG = tufts.length;
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, mat, nP + nB);
  const coneMesh = new THREE.InstancedMesh(coneGeo, mat, nP * 3);
  const blobMesh = new THREE.InstancedMesh(blobGeo, mat, nB * 3 + nU);
  const grassMesh = new THREE.InstancedMesh(tuftGeo, mat, nG * 3);
  let ti = 0, ci = 0, bi = 0, gi = 0;
  for (const t of pines) {
    const qq = groundQuat(t.x, t.z, t.rot);
    const th = 3.5 * t.sc;
    part(trunkMesh, ti++, t, qq, 0, th / 2, 0, t.sc, th, t.sc, pickHex(trunkBrowns));
    const layers = [[2.7, 4.2, 2.6], [2.0, 3.6, 5.6], [1.35, 3.0, 8.2]];
    for (let L = 0; L < 3; L++) {
      const [r, hh, base] = layers[L];
      part(coneMesh, ci++, t, qq, 0, (base + hh / 2) * t.sc, 0, r * t.sc, hh * t.sc, r * t.sc, pickHex(pineGreens));
    }
  }
  for (const t of broads) {
    const qq = groundQuat(t.x, t.z, t.rot);
    const th = 3 * t.sc;
    part(trunkMesh, ti++, t, qq, 0, th / 2, 0, t.sc, th, t.sc, pickHex(trunkBrowns));
    part(blobMesh, bi++, t, qq, 0, 5.5 * t.sc, 0, 3.4 * t.sc, 2.7 * t.sc, 3.4 * t.sc, pickHex(broadGreens));
    part(blobMesh, bi++, t, qq, 1.6 * t.sc, 6.5 * t.sc, 0.9 * t.sc, 2.1 * t.sc, 1.7 * t.sc, 2.1 * t.sc, pickHex(broadGreens));
    part(blobMesh, bi++, t, qq, -1.5 * t.sc, 6.2 * t.sc, -1.0 * t.sc, 2.0 * t.sc, 1.6 * t.sc, 2.0 * t.sc, pickHex(broadGreens));
  }
  for (const t of bushes) {
    const qq = groundQuat(t.x, t.z, t.rot);
    part(blobMesh, bi++, t, qq, 0, 0.8 * t.sc, 0, 2.4 * t.sc, 1.4 * t.sc, 2.4 * t.sc, pickHex(bushGreens));
  }
  for (const t of tufts) {
    const qq = groundQuat(t.x, t.z, t.rot);
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.35 * t.sc, oz = (k % 2 ? 0.2 : -0.15) * t.sc;
      part(grassMesh, gi++, t, qq, ox, 0.55 * t.sc, oz, t.sc, 1.1 * t.sc, t.sc, pickHex(grassGreens));
    }
  }
  for (const m of [trunkMesh, coneMesh, blobMesh, grassMesh]) {
    m.castShadow = true;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    group.add(m);
  }
  scene.add(group);
  return group;
}

function buildTerraces(scene) {
  const group = new THREE.Group();
  const greens = [0x6fae5e, 0x8fbf5a, 0xd9b36a, 0x5d9c52];
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x7a6a55 });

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

function buildBridge(scene) {
  const group = new THREE.Group();
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x9c8a76 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x4a3f35 });
  const lampMat = new THREE.MeshBasicMaterial({ color: CFG.amber });

  const N = 24;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const x = -740 + t * 240;
    const y = 78 - 14 * Math.sin(t * Math.PI);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(11, 2, 7), deckMat);
    seg.position.set(x, y, 0);
    seg.rotation.z = Math.cos(t * Math.PI) * 0.18;
    group.add(seg);

    if (i % 4 === 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), lampMat);
      lamp.position.set(x, y + 2.2, 3.4);
      group.add(lamp);
    }
  }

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
  fall.rotation.y = Math.PI / 2;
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

function buildVillage(scene) {
  const group = new THREE.Group();
  const rng = mulberry32(21);
  const baseY = 64;
  const walls = [0xf2e8d5, 0xe8d9b8, 0xd9e4e0, 0xf6d9a8];
  const roofs = [0xb85c38, 0x8a4a3a, 0x5d7a52, 0x3f6a7a];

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

    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({ color: CFG.amber }),
    );
    win.position.set(jx + Math.sin(rot) * (d / 2 + 0.06), baseY + h * 0.55, jz + Math.cos(rot) * (d / 2 + 0.06));
    win.rotation.y = rot;
    group.add(win);
  }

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

function buildRunway(scene) {
  const group = new THREE.Group();
  const bx = 40;
  const bz = -760;
  const by = 118;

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

  const tickMat = new THREE.MeshBasicMaterial({ color: CFG.ringColor });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), tickMat);
    tick.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    tick.rotation.z = a - Math.PI / 2;
    group.add(tick);
  }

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

const HG_GLSL = 'float hg(float d, float g){ float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * d, 1.5); } float phase(float d){ return mix(hg(d, 0.65), hg(d, -0.15), 0.4); }';

function makeBlobTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.7)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCloudSeaTexture(rng) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 12; i++) {
    const cx = range(rng, 40, 472);
    const cy = range(rng, 40, 472);
    const n = int(rng, 4, 8);
    for (let j = 0; j < n; j++) {
      const x = cx + range(rng, -70, 70);
      const y = cy + range(rng, -36, 36);
      const r = range(rng, 28, 70);
      const grad = g.createRadialGradient(x, y, 2, x, y, r);
      const warm = rng() < 0.35;
      grad.addColorStop(0, warm ? 'rgba(255,244,224,0.92)' : 'rgba(255,255,255,0.92)');
      grad.addColorStop(0.6, 'rgba(255,255,255,0.4)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildClouds(scene, rng, sunCfg) {
  const group = new THREE.Group();
  const sunDir = new THREE.Vector3(sunCfg.x, sunCfg.y, sunCfg.z).normalize();
  const puffGeo = shadePuff(new THREE.SphereGeometry(1, 12, 9), 0xffffff, 0xb7c6d4);
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0.2 });
  const clouds = [];
  const nearMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uMap: { value: makeBlobTexture() },
      uSunDir: { value: sunDir },
      uOpacity: { value: 0.4 },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vCol; varying vec3 vWorld; void main(){ vUv = uv; vec3 c = vec3(instanceMatrix[3]); vec2 sc = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec3 wp = c + right * position.x * sc.x + up * position.y * sc.y; vWorld = wp;
#ifdef USE_INSTANCING_COLOR
 vCol = instanceColor;
#else
 vCol = vec3(1.0);
#endif
 gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
    fragmentShader: 'uniform sampler2D uMap; uniform vec3 uSunDir; uniform float uOpacity; varying vec2 vUv; varying vec3 vCol; varying vec3 vWorld; ' + HG_GLSL + ` void main(){ float a = texture2D(uMap, vUv).a; if (a < 0.02) discard; vec3 vd = normalize(vWorld - cameraPosition); float d = dot(vd, uSunDir); float lit = 0.62 + 0.5 * clamp(phase(d) * 0.35, 0.0, 1.0); vec3 col = vCol * lit * (0.92 + 0.16 * vUv.y); col = mix(col, col * vec3(1.0, 0.97, 0.88), 0.35 * clamp(d * 0.5 + 0.5, 0.0, 1.0)); gl_FragColor = vec4(col, a * uOpacity); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const COUNT = 110;
  const near = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), nearMat, COUNT);
  near.frustumCulled = false;
  near.renderOrder = 2;
  const m4 = new THREE.Matrix4();
  const q0 = new THREE.Quaternion();
  const sc3 = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const cc = new THREE.Color();
  let idx = 0;
  for (let i = 0; i < 26 && idx < COUNT; i++) {
    const cx = range(rng, -1300, 1300);
    const cy = range(rng, 150, 420);
    const cz = range(rng, -1300, 1300);
    const n = int(rng, 3, 6);
    for (let j = 0; j < n && idx < COUNT; j++) {
      pv.set(cx + range(rng, -60, 60), cy + range(rng, -14, 14), cz + range(rng, -36, 36));
      const w = range(rng, 70, 170);
      sc3.set(w, w * range(rng, 0.32, 0.5), 1);
      m4.compose(pv, q0, sc3);
      near.setMatrixAt(idx, m4);
      const warm = rng();
      if (warm < 0.3) cc.setRGB(1.0, 0.93, 0.82);
      else if (warm < 0.6) cc.setRGB(0.85, 0.9, 0.96);
      else cc.setRGB(1.0, 1.0, 1.0);
      near.setColorAt(idx, cc);
      idx++;
    }
  }
  near.count = idx;
  near.instanceMatrix.needsUpdate = true;
  if (near.instanceColor) near.instanceColor.needsUpdate = true;
  group.add(near);
  const farTex = makeCloudSeaTexture(rng);
  const farMat = new THREE.MeshBasicMaterial({ map: farTex, transparent: true, opacity: 0.75, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const farMesh = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), farMat);
  farMesh.rotation.x = -Math.PI / 2;
  farMesh.position.y = 520;
  farMesh.renderOrder = 1;
  farMesh.frustumCulled = false;
  group.add(farMesh);
  for (let i = 0; i < 22; i++) {
    const sheet = new THREE.Mesh(puffGeo, mistMat);
    sheet.position.set(range(rng, -800, 800), range(rng, 6, 24), range(rng, -900, 900));
    sheet.scale.set(range(rng, 70, 140), range(rng, 3.5, 7), range(rng, 40, 90));
    group.add(sheet);
    clouds.push({ group: sheet, speed: range(rng, 1, 2.5) });
  }
  scene.add(group);
  return { group, clouds, farMesh, farTex };
}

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

export function rebuildCourse(scene, oldRings, course, glowTex) {
  for (const r of oldRings) scene.remove(r.group);
  const tex = glowTex || makeGlowTexture('rgba(255,255,255,1)', 'rgba(34,211,238,0.5)');
  return course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i, tex));
}

export function buildWorld(scene, mission, course) {
  const rng = mulberry32(20261126);
  const sunCfg = mission.sun;
  const glowTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(34,211,238,0.5)');
  const sky = buildSky(scene, sunCfg);
  buildDistantMountains(scene);
  const terrain = buildTerrain(scene, sunCfg);
  const river = buildRiver(scene);
  const terraces = buildTerraces(scene);
  const trees = buildTrees(scene);
  const bridge = buildBridge(scene);
  buildTrail(scene, [[-480, 520], [-540, 350], [-590, 180], [-660, 60], [-730, 10]]);
  buildTrail(scene, [[-500, -10], [-460, -150], [-360, -260], [-260, -300]]);
  buildWaterfall(scene);
  const lodge = buildLodge(scene);
  const windmill = buildWindmill(scene);
  const village = buildVillage(scene);
  const runway = buildRunway(scene);
  const clouds = buildClouds(scene, rng, sunCfg);
  const particles = createParticles(scene);
  for (const g of [terraces, trees, bridge, lodge, windmill.group, village]) {
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  runway.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const sunDir = new THREE.Vector3(sunCfg.x, sunCfg.y, sunCfg.z).normalize();
  const sun = new THREE.DirectionalLight(sunCfg.color, sunCfg.intensity);
  sun.position.set(sunCfg.x, sunCfg.y, sunCfg.z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -280;
  sun.shadow.camera.right = 280;
  sun.shadow.camera.top = 280;
  sun.shadow.camera.bottom = -280;
  sun.shadow.camera.near = 100;
  sun.shadow.camera.far = 4000;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 1.5;
  scene.add(sun);
  scene.add(sun.target);
  const bounce = new THREE.DirectionalLight(0x9fb8cc, 0.35);
  bounce.position.set(-1200, 300, 600);
  scene.add(bounce);
  scene.add(new THREE.AmbientLight(0xbfd4e0, 0.45));
  const hemi = new THREE.HemisphereLight(0xcfe0ee, 0x5a6a5a, 0.65);
  scene.add(hemi);

  scene.fog = new THREE.Fog(CFG.mistColor, 380, 2600);

  const rings = course.map((c, i) => buildRing(scene, c.x, c.y, c.z, c.radius, i, glowTex));
  const beacons = [
    buildBeacon(scene, -430, 470, 'VILLAGE BEACON', glowTex),
    buildBeacon(scene, riverX(120) + 90, 120, 'VALLEY BEACON', glowTex),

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
    sun,
    sunDir,

    spawn: {
      position: new THREE.Vector3(riverX(950), terrainHeight(riverX(950), 950) + 130, 950),
      heading: 0,
      speed: 48,
    },
    update(dt, t) {
      windmill.sails.rotation.z += dt * 0.5;
      river.userData.tex.offset.y -= dt * 0.03;
      clouds.farTex.offset.x += dt * 0.002; clouds.farTex.offset.y += dt * 0.0007;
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
