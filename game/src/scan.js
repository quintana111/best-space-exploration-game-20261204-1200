// scan.js — scanning rules, discovery log, catalogue progress, docking.
// No rendering, no DOM. Pure rules over (state, world, ship).
//
// State shape (owned by main.js):
//   state.days            number, mission days left
//   state.log             string[] (newest first is NOT assumed; we unshift)
//   state.wondersFound    number of wonder bodies scanned
//   state.wondersSinceRefuel number of new wonders since last refuel
//   state.scanProgress    0..1 progress on the current scan
//   state.scanTarget      body object currently being scanned, or null
//   state.ship            the ship object (also passed explicitly)
// Ship fuel lives on ship.fuel (ship.js owns it).

import {
  SCAN_RANGE,
  SCAN_TIME,
  SCAN_MAX_SPEED,
  SCAN_FUEL_COST,
  SCAN_DAY_COST,
  DOCK_RANGE,
  DOCK_REFUEL,
  FUEL_MAX,
  SCORE_PER_WONDER,
  SCORE_PER_FUEL,
  SCORE_PER_DAY,
  WONDERS,
  WIN_WONDERS,
} from './config.js';
import { nearestBodyWithDistance } from './world.js';
import { shipSpeed } from './ship.js';

export function wonderById(id) {
  return WONDERS.find((w) => w.id === id) || null;
}

export function wondersFound(state, world) {
  if (state && typeof state.wondersFound === 'number') return state.wondersFound;
  if (!world || !world.bodies) return 0;
  return world.bodies.filter((b) => b.wonderId && b.scanned).length;
}

export function addLog(state, text) {
  if (!state) return;
  if (!Array.isArray(state.log)) state.log = [];
  state.log.unshift(text);
  if (state.log.length > 40) state.log.length = 40;
}

export function scoreOf(state) {
  const wonders = wondersFound(state, state && state.world);
  const fuel = state && state.ship ? Math.max(0, Math.floor(state.ship.fuel))
    : (state && typeof state.fuel === 'number' ? Math.max(0, Math.floor(state.fuel)) : 0);
  const days = state && typeof state.days === 'number' ? Math.max(0, state.days) : 0;
  return wonders * SCORE_PER_WONDER + fuel * SCORE_PER_FUEL + days * SCORE_PER_DAY;
}

// Nearest unscanned body within scan range of the ship.
export function nearestScannable(state, world, ship) {
  if (!world || !ship) return { body: null, distance: Infinity };
  const { body, distance } = nearestBodyWithDistance(world, ship.x, ship.y);
  if (!body) return { body: null, distance: Infinity };
  if (body.scanned) return { body: null, distance, nearest: body };
  return { body, distance };
}

/**
 * Advance / attempt a scan. Call every frame while playing.
 * @param {object} state
 * @param {object} world
 * @param {object} ship
 * @param {number} [dt=1/60] seconds since last call
 * @param {boolean} [held=true] is the scan key/button held this frame?
 * @returns {{status:string, progress:number, body:object|null, wonder:object|null}}
 *   status: 'complete' | 'scanning' | 'too-fast' | 'out-of-range' |
 *           'already-scanned' | 'no-target' | 'idle'
 */
export function tryScan(state, world, ship, dt = 1 / 60, held = true) {
  if (!state) return { status: 'idle', progress: 0, body: null, wonder: null };
  if (typeof state.scanProgress !== 'number') state.scanProgress = 0;

  const { body, distance } = nearestScannable(state, world, ship);
  // Keep the renderer's progress ring anchored to the body being scanned.
  state.scanTarget = body;

  if (!body) {
    state.scanProgress = 0;
    state.scanTarget = null;
    const nearest = world ? nearestBodyWithDistance(world, ship.x, ship.y).body : null;
    if (nearest && nearest.scanned) return { status: 'already-scanned', progress: 0, body: nearest, wonder: null };
    return { status: distance === Infinity ? 'no-target' : 'out-of-range', progress: 0, body: null, wonder: null };
  }
  if (distance > SCAN_RANGE) {
    state.scanProgress = 0;
    return { status: 'out-of-range', progress: 0, body, wonder: null };
  }
  if (shipSpeed(ship) >= SCAN_MAX_SPEED) {
    state.scanProgress = 0;
    return { status: 'too-fast', progress: 0, body, wonder: null };
  }
  if (!held) {
    state.scanProgress = 0;
    return { status: 'idle', progress: 0, body, wonder: null };
  }

  state.scanProgress += dt / SCAN_TIME;
  if (state.scanProgress < 1) {
    return { status: 'scanning', progress: state.scanProgress, body, wonder: null };
  }

  // --- Scan completes -------------------------------------------------------
  state.scanProgress = 0;
  state.scanTarget = null;
  body.scanned = true;
  ship.fuel = Math.max(0, ship.fuel - SCAN_FUEL_COST);
  state.days = Math.max(0, (typeof state.days === 'number' ? state.days : 0) - SCAN_DAY_COST);
  const dayUsed = 30 - state.days;
  const wonder = body.wonderId ? wonderById(body.wonderId) : null;
  if (wonder) {
    state.wondersFound = (typeof state.wondersFound === 'number' ? state.wondersFound : 0) + 1;
    state.wondersSinceRefuel = (typeof state.wondersSinceRefuel === 'number' ? state.wondersSinceRefuel : 0) + 1;
    addLog(state, `Day ${dayUsed} — ${wonder.name}, ${body.name} (+100)`);
  } else {
    addLog(state, `Day ${dayUsed} — Surveyed ${body.name}, no wonder found`);
  }
  return { status: 'complete', progress: 1, body, wonder };
}

/**
 * Docking / refuel at Lantern Dock.
 * Refuels +25 (capped at FUEL_MAX) only if at least one new wonder was
 * logged since the last refuel. Does not itself end the mission; main.js
 * checks the 8+ wonders dock win after calling this.
 * @returns {{docked:boolean, refueled:boolean, reason:string, fuel:number}}
 */
export function dockCheck(state, world, ship) {
  const home = world && world.home;
  if (!state || !home || !ship) return { docked: false, refueled: false, reason: 'no-home', fuel: ship ? ship.fuel : 0 };
  const d = Math.hypot(ship.x - home.x, ship.y - home.y);
  if (d > DOCK_RANGE) return { docked: false, refueled: false, reason: 'too-far', fuel: ship.fuel };
  const since = typeof state.wondersSinceRefuel === 'number' ? state.wondersSinceRefuel : 0;
  if (since <= 0) {
    return { docked: true, refueled: false, reason: 'no-new-wonder', fuel: ship.fuel };
  }
  const before = ship.fuel;
  ship.fuel = Math.min(FUEL_MAX, ship.fuel + DOCK_REFUEL);
  state.wondersSinceRefuel = 0;
  state.lastRefuelAt = (typeof state.wondersFound === 'number' ? state.wondersFound : 0);
  addLog(state, `Docked at Lantern Dock — refuelled +${Math.round(ship.fuel - before)} fuel`);
  return { docked: true, refueled: true, reason: 'refuelled', fuel: ship.fuel };
}

export function isWin(state, world) {
  return wondersFound(state, world) >= WIN_WONDERS;
}

export { SCAN_RANGE, SCAN_TIME, SCAN_MAX_SPEED };
export default tryScan;
