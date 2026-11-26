// LUU VAN 09: THE LAST SKYWAY - seeded random numbers.
// One clear job: deterministic randomness so every screenshot and
// every run of the same seed builds the same valley.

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
