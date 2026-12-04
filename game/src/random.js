// random.js — seeded RNG (mulberry32) + starfield generation.
// Pure functions only: no DOM, no Math.random, no network, no side effects.
// Every run with the same seed produces the same stars, so screenshots and
// replays are deterministic.

/**
 * mulberry32 — small fast seeded PRNG.
 * @param {number} seed any integer seed
 * @returns {() => number} function returning a float in [0, 1)
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Alias with a clearer name for builders that prefer it.
 * @param {number} seed
 * @returns {() => number}
 */
export function createRNG(seed) {
  return mulberry32(seed);
}

/**
 * Pick an integer in [min, max] (inclusive) from a seeded rng.
 * @param {() => number} rng
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Pick a float in [min, max) from a seeded rng.
 * @param {() => number} rng
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/**
 * Generate the background starfield for a world of the given size.
 * Stars sit in 3 parallax layers (0 = farthest / slowest, 2 = nearest):
 * render.js moves each layer by a different fraction of the camera offset.
 *
 * @param {number} width world width in units
 * @param {number} height world height in units
 * @param {number} seed fixed seed (use WORLD_SEED from config.js)
 * @param {number} [count=400] how many stars to generate
 * @returns {Array<{x:number,y:number,layer:number,size:number,twinkle:number,phase:number}>}
 */
export function generateStarfield(width, height, seed, count = 400) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    // Layer weighting: more stars far away, fewer close up.
    const roll = rng();
    const layer = roll < 0.55 ? 0 : roll < 0.85 ? 1 : 2;
    const size = layer === 0 ? randomRange(rng, 0.6, 1.2) : layer === 1 ? randomRange(rng, 1.0, 1.8) : randomRange(rng, 1.5, 2.6);
    stars.push({
      x: rng() * width,
      y: rng() * height,
      layer,
      size,
      // twinkle: 0 = steady, up to 1 = strong shimmer; phase offsets the cycle.
      twinkle: rng() < 0.3 ? randomRange(rng, 0.3, 1.0) : 0,
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
}

/**
 * Generate asteroid positions inside one belt.
 * Asteroids are scattered in an annulus (inner 35% kept clear so the belt
 * reads as a ring, not a solid disc) and never closer than `minGap` to the
 * belt centre. Deterministic for a given belt + seed.
 *
 * @param {{x:number,y:number,radius:number,count:number}} belt
 * @param {number} seed
 * @returns {Array<{x:number,y:number,r:number}>}
 */
export function generateBeltAsteroids(belt, seed) {
  const rng = mulberry32(seed + belt.x * 7 + belt.y * 13 + belt.count);
  const asteroids = [];
  for (let i = 0; i < belt.count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = belt.radius * (0.35 + rng() * 0.65);
    asteroids.push({
      x: belt.x + Math.cos(angle) * dist,
      y: belt.y + Math.sin(angle) * dist,
      r: randomRange(rng, 5, 13),
    });
  }
  return asteroids;
}

export default mulberry32;
