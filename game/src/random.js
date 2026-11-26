// LUU VAN 09: THE LAST SKYWAY - seeded random numbers and value noise.
// One clear job: deterministic randomness so every screenshot and
// every run of the same seed builds the same valley. The noise helpers
// here are shared by the terrain, the colour patchwork and the far
// ridge silhouettes, so the whole world agrees on one set of hills.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a seeded rng.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick an integer in [min, max] from a seeded rng.
export function int(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

// Pick one element from an array using a seeded rng.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// --- 2D value noise (deterministic, no tables) --------------------------
// A smooth pseudo-random field in [0, 1]. The hash is a plain sine
// hash, good enough for terrain; the seed comes from the world.
export function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function valueNoise2(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = smooth01(xf);
  const v = smooth01(zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Fractal Brownian motion: several octaves of value noise, [0, 1].
export function fbm2(x, z, octaves = 4) {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise2(x * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.13;
  }
  return sum / norm;
}

// Ridged multifractal: sharp crests, [0, 1]. Limestone karst ridges
// are ridged, not rolling - this is what keeps the peaks craggy
// instead of smooth hills.
export function ridged2(x, z, octaves = 4) {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = valueNoise2(x * freq, z * freq);
    sum += amp * (1 - Math.abs(2 * n - 1));
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

// Clamped smoothstep helper shared by terrain carving.
export function sstep(a, b, t) {
  return smooth01((t - a) / (b - a));
}
