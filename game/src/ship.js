// ship.js — ship state + physics step. No rendering, no input reading.
// The loop (main.js) polls input.js and passes a plain input object here.
//
// Input contract for stepShip(ship, input, dt, config, world?):
//   input = {
//     thrust: boolean,   // W / Up — thrust forward along the nose
//     brake: boolean,    // S / Down — brake (damps velocity hard)
//     boost: boolean,    // Shift — extra accel + extra fuel burn
//     rotate: number,    // -1 (left) / 0 / +1 (right); OR use left/right below
//     left: boolean,     // A / Left — rotate counter-clockwise
//     right: boolean,    // D / Right — rotate clockwise
//   }
// Any of rotate / left / right may be omitted; rotate wins when present.
// dt is seconds (fixed timestep from main.js, e.g. 1/60).
// config is the CONFIG object (or the named exports) from config.js; when
// omitted, the imported defaults are used.
// world is OPTIONAL: pass the buildWorld() result to enable asteroid
// collision events (and belt slowdown). Without it, physics still runs
// and no collision events are produced.
//
// stepShip returns an array of events, each { type, ... }:
//   { type: 'hitAsteroid', asteroid, fuelLost }
//   { type: 'inBelt', belt }            // emitted while inside a belt
//   { type: 'outOfFuel' }               // emitted once when fuel hits 0
// The caller (main.js / scan.js) applies fuel-loss consequences; stepShip
// itself already subtracts the fuel so the numbers stay in one place.
// Ship speed is clamped to MAX_SPEED; the ship keeps drifting (drag only)
// when thrust stops. Position is clamped inside the world bounds.

import {
  CONFIG,
  FUEL_START,
  THRUST_ACCEL,
  BOOST_MULTIPLIER,
  MAX_SPEED,
  DRAG_PER_FRAME,
  ROTATION_SPEED,
  THRUST_FUEL_PER_SEC,
  BOOST_FUEL_PER_SEC,
  ASTEROID_FUEL_COST,
  ASTEROID_HIT_COOLDOWN,
  BELT_SLOW_FACTOR,
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from './config.js';

const DEFAULTS = {
  FUEL_START,
  THRUST_ACCEL,
  BOOST_MULTIPLIER,
  MAX_SPEED,
  DRAG_PER_FRAME,
  ROTATION_SPEED,
  THRUST_FUEL_PER_SEC,
  BOOST_FUEL_PER_SEC,
  ASTEROID_FUEL_COST,
  ASTEROID_HIT_COOLDOWN,
  BELT_SLOW_FACTOR,
  WORLD_WIDTH,
  WORLD_HEIGHT,
};

/**
 * Create the survey skiff Lantern at the home station.
 * @param {{x:number,y:number}} home home station (world.home from buildWorld())
 * @param {object} [config] optional tuning overrides; defaults from config.js
 * @returns {{x:number,y:number,vx:number,vy:number,angle:number,fuel:number,thrusting:boolean,boosting:boolean,asteroidCooldown:number,inBelt:boolean}}
 */
export function createShip(home, config) {
  const cfg = { ...DEFAULTS, ...(config || {}) };
  const startX = home && typeof home.x === 'number' ? home.x : 300;
  const startY = home && typeof home.y === 'number' ? home.y : 1300;
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    // Angle 0 faces east (+x), the direction of the Reach. -PI/2 would be north.
    angle: 0,
    fuel: cfg.FUEL_START,
    thrusting: false,
    boosting: false,
    asteroidCooldown: 0,
    inBelt: false,
  };
}

/**
 * Advance the ship one step.
 * @param {object} ship state from createShip()
 * @param {object} input see the input contract at the top of this file
 * @param {number} dt seconds since the last step
 * @param {object} [config] tuning (CONFIG from config.js); defaults imported
 * @param {object} [world] optional buildWorld() result for collisions
 * @returns {Array<{type:string}>} events produced this step (may be empty)
 */
export function stepShip(ship, input, dt, config, world) {
  const cfg = { ...DEFAULTS, ...(config || {}) };
  const events = [];
  if (!ship || dt <= 0) return events;
  const inp = input || {};

  // --- Rotation ---------------------------------------------------------------
  let rotate = 0;
  if (typeof inp.rotate === 'number' && inp.rotate !== 0) {
    rotate = inp.rotate > 0 ? 1 : -1;
  } else {
    if (inp.left) rotate -= 1;
    if (inp.right) rotate += 1;
  }
  ship.angle += rotate * cfg.ROTATION_SPEED * dt;

  // --- Thrust / brake -----------------------------------------------------------
  const wantThrust = Boolean(inp.thrust);
  const wantBoost = Boolean(inp.boost) && wantThrust;
  const hasFuel = ship.fuel > 0;
  ship.thrusting = wantThrust && hasFuel;
  ship.boosting = wantBoost && hasFuel;

  if (ship.thrusting) {
    const accel = cfg.THRUST_ACCEL * (ship.boosting ? cfg.BOOST_MULTIPLIER : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    let burn = cfg.THRUST_FUEL_PER_SEC * dt;
    if (ship.boosting) burn += cfg.BOOST_FUEL_PER_SEC * dt;
    ship.fuel = Math.max(0, ship.fuel - burn);
    if (ship.fuel === 0) events.push({ type: 'outOfFuel' });
  }

  if (inp.brake) {
    // Brake damps velocity much faster than drag alone.
    const brakeFactor = Math.pow(0.02, dt);
    ship.vx *= brakeFactor;
    ship.vy *= brakeFactor;
  }

  // --- Drag (0.995 per frame at 60 fps, scaled to dt) --------------------------
  const dragFactor = Math.pow(cfg.DRAG_PER_FRAME, dt * 60);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  // --- Belt slowdown ------------------------------------------------------------
  // NOTE: this must NOT multiply velocity by BELT_SLOW_FACTOR every step
  // (that would pin the ship near zero — a per-frame 0.55 factor is a
  // ~45%/frame drag). Instead a belt caps top speed: the ship can still
  // thrust through, just slower. The cap is applied in the clamp below.
  ship.inBelt = false;
  if (world && world.belts) {
    for (const belt of world.belts) {
      const dx = ship.x - belt.x;
      const dy = ship.y - belt.y;
      if (dx * dx + dy * dy < belt.radius * belt.radius) {
        ship.inBelt = true;
        events.push({ type: 'inBelt', belt });
        break;
      }
    }
  }

  // --- Clamp speed ---------------------------------------------------------------
  // In a belt the cap is MAX_SPEED * BELT_SLOW_FACTOR, otherwise MAX_SPEED.
  const speedCap = ship.inBelt ? cfg.MAX_SPEED * cfg.BELT_SLOW_FACTOR : cfg.MAX_SPEED;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > speedCap) {
    const scale = speedCap / speed;
    ship.vx *= scale;
    ship.vy *= scale;
  }

  // --- Integrate position, clamp inside the world --------------------------------
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 0) { ship.x = 0; ship.vx = Math.max(0, ship.vx); }
  if (ship.x > cfg.WORLD_WIDTH) { ship.x = cfg.WORLD_WIDTH; ship.vx = Math.min(0, ship.vx); }
  if (ship.y < 0) { ship.y = 0; ship.vy = Math.max(0, ship.vy); }
  if (ship.y > cfg.WORLD_HEIGHT) { ship.y = cfg.WORLD_HEIGHT; ship.vy = Math.min(0, ship.vy); }

  // --- Asteroid collisions ---------------------------------------------------------
  if (ship.asteroidCooldown > 0) ship.asteroidCooldown -= dt;
  if (world && world.belts && ship.asteroidCooldown <= 0) {
    outer: for (const belt of world.belts) {
      if (!belt.asteroids) continue;
      for (const asteroid of belt.asteroids) {
        const dx = ship.x - asteroid.x;
        const dy = ship.y - asteroid.y;
        const hitDist = asteroid.r + 10; // ship nose radius ~10
        if (dx * dx + dy * dy < hitDist * hitDist) {
          ship.fuel = Math.max(0, ship.fuel - cfg.ASTEROID_FUEL_COST);
          ship.asteroidCooldown = cfg.ASTEROID_HIT_COOLDOWN;
          // Scrape: bounce the ship off the rock so it does not stick.
          const d = Math.hypot(dx, dy) || 1;
          ship.vx = (dx / d) * 60;
          ship.vy = (dy / d) * 60;
          events.push({ type: 'hitAsteroid', asteroid, fuelLost: cfg.ASTEROID_FUEL_COST });
          if (ship.fuel === 0) events.push({ type: 'outOfFuel' });
          break outer;
        }
      }
    }
  }

  return events;
}

/** Current speed (units/s) — convenience for scan.js (must be < SCAN_MAX_SPEED). */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export default createShip;
