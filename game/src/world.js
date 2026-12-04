// world.js — builds the Reach from config.js.
// Exports buildWorld() returning { systems, bodies, belts, flares, home }
// and the helper nearestBody(world, x, y).
// Placement is FIXED (hand-designed in config.js); only the asteroid
// positions inside each belt are generated, seeded, so they are identical
// on every run. No DOM, no network.

import { SYSTEMS, BODIES, BELTS, FLARES, HOME, WORLD_SEED } from './config.js';
import { generateBeltAsteroids } from './random.js';

/**
 * Build the world. Returns fresh objects every call (bodies carry mutable
 * `scanned` state, so callers must not share one world across restarts
 * without rebuilding).
 *
 * @returns {{
 *   systems: Array<{id:string,name:string,star:{x:number,y:number},starRadius:number,color:string}>,
 *   bodies: Array<{id:string,name:string,system:string,x:number,y:number,radius:number,color:string,ring:boolean,wonderId:string|null,scanned:boolean}>,
 *   belts: Array<{id:string,name:string,x:number,y:number,radius:number,asteroids:Array<{x:number,y:number,r:number}>}>,
 *   flares: Array<{id:string,name:string,x:number,y:number,radius:number,period:number,phase:number}>,
 *   home: {id:string,name:string,x:number,y:number,radius:number}
 * }}
 */
export function buildWorld() {
  const systems = SYSTEMS.map((s) => ({
    id: s.id,
    name: s.name,
    star: { x: s.star.x, y: s.star.y },
    starRadius: s.starRadius,
    color: s.color,
  }));

  const bodies = BODIES.map((b) => ({
    id: b.id,
    name: b.name,
    system: b.system,
    x: b.x,
    y: b.y,
    radius: b.radius,
    color: b.color,
    ring: b.ring,
    wonderId: b.wonderId,
    scanned: false,
  }));

  const belts = BELTS.map((belt, i) => ({
    id: belt.id,
    name: belt.name,
    x: belt.x,
    y: belt.y,
    radius: belt.radius,
    asteroids: generateBeltAsteroids(belt, WORLD_SEED + i * 101),
  }));

  const flares = FLARES.map((f) => ({
    id: f.id,
    name: f.name,
    x: f.x,
    y: f.y,
    radius: f.radius,
    period: f.period,
    phase: f.phase,
  }));

  const home = { id: HOME.id, name: HOME.name, x: HOME.x, y: HOME.y, radius: HOME.radius };

  return { systems, bodies, belts, flares, home };
}

/**
 * Find the body nearest to a point.
 * Returns the body object itself (or null when the world has no bodies).
 * Distance is NOT attached to the returned object — compute it with
 * Math.hypot(body.x - x, body.y - y) when needed (scan.js does this).
 *
 * @param {{bodies: Array}} world object returned by buildWorld()
 * @param {number} x
 * @param {number} y
 * @returns {object|null} the nearest body, or null
 */
export function nearestBody(world, x, y) {
  if (!world || !world.bodies || world.bodies.length === 0) return null;
  let best = null;
  let bestDistSq = Infinity;
  for (const body of world.bodies) {
    const dx = body.x - x;
    const dy = body.y - y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = body;
    }
  }
  return best;
}

/**
 * Distance from a point to the nearest body, with the body.
 * Convenience for scan.js / render.js; same nearest-body rule as above.
 *
 * @param {{bodies: Array}} world
 * @param {number} x
 * @param {number} y
 * @returns {{body: object|null, distance: number}}
 */
export function nearestBodyWithDistance(world, x, y) {
  const body = nearestBody(world, x, y);
  if (!body) return { body: null, distance: Infinity };
  return { body, distance: Math.hypot(body.x - x, body.y - y) };
}

export default buildWorld;
