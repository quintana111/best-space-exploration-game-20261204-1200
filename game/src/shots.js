// shots.js — deterministic screenshot presets for ?shot=1|2|3.
// Presets state only; they never change real gameplay rules. main.js
// freezes updates while a shot preset is active, so the screenshot is
// exactly the state set here.

import { WONDERS } from './config.js';

function bodyById(world, id) {
  return world.bodies.find((b) => b.id === id) || null;
}

function markScanned(world, bodyIds) {
  let n = 0;
  for (const id of bodyIds) {
    const b = bodyById(world, id);
    if (b && !b.scanned) { b.scanned = true; n += 1; }
  }
  return n;
}

// Shot 1: title, full chart (render.js draws the whole Reach on title).
export function shotTitle(state, world) {
  state.screen = 'title';
  state.paused = false;
  state.days = 30;
  state.ship.x = world.home.x;
  state.ship.y = world.home.y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = 0;
  state.ship.fuel = 100;
  state.ship.thrusting = false;
  state.wondersFound = 0;
  state.wondersSinceRefuel = 0;
  state.log = [];
  state.target = null;
  state.showChart = false;
  state.scanProgress = 0;
  state.scanTarget = null;
  state.trail = [];
}

// Shot 2: playing mid-flight near the ringed Glassfall planet, thrust on.
export function shotPlay(state, world) {
  state.screen = 'playing';
  state.paused = false;
  state.days = 21;
  const glassfall = bodyById(world, 'glassfall-i'); // ringed, radius 44
  state.ship.x = glassfall.x - 190;
  state.ship.y = glassfall.y + 55;
  state.ship.vx = 40;
  state.ship.vy = 8;
  // Face the planet (east-north-east from the ship).
  state.ship.angle = Math.atan2(glassfall.y - state.ship.y, glassfall.x - state.ship.x);
  state.ship.fuel = 64;
  state.ship.thrusting = true;
  state.ship.boosting = false;
  // 5 wonders found: the first five catalogue entries.
  const foundIds = WONDERS.slice(0, 5).map((w) => w.body);
  state.wondersFound = markScanned(world, foundIds);
  state.wondersSinceRefuel = 5;
  state.target = glassfall;
  state.showChart = false;
  state.scanProgress = 0;
  state.scanTarget = null;
  state.log = [
    'Day 9 — Singing Crystal Fields, Tessell II (+100)',
    'Day 7 — Frozen Ocean, Blue Hour I (+100)',
    'Day 4 — Ash Gardens, Ember I (+100)',
  ];
  state.trail = [
    { x: state.ship.x - 120, y: state.ship.y - 30 },
    { x: state.ship.x - 80, y: state.ship.y - 18 },
    { x: state.ship.x - 40, y: state.ship.y - 8 },
  ];
}

// Shot 3: complete — 12/12 wonders, score shown, banner over the chart.
export function shotComplete(state, world) {
  state.screen = 'complete';
  state.paused = false;
  state.endReason = 'all-wonders';
  state.days = 12;
  state.ship.x = world.home.x + 120;
  state.ship.y = world.home.y - 40;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = 0;
  state.ship.fuel = 48;
  state.ship.thrusting = false;
  for (const b of world.bodies) {
    if (b.wonderId) b.scanned = true;
  }
  state.wondersFound = 12;
  state.wondersSinceRefuel = 0;
  state.target = null;
  state.showChart = false;
  state.scanProgress = 0;
  state.scanTarget = null;
  state.trail = [];
  state.log = [
    'Day 18 — First Dawn Ridge, Long Light II (+100)',
    'Day 17 — Long Light Beacon, Long Light I (+100)',
    'Day 15 — Void Garden, Hollow Star II (+100)',
    'Day 14 — Black Monolith, Hollow Star I (+100)',
  ];
}

export function applyShot(state, world, n) {
  if (!state || !world) return;
  if (n === 1) shotTitle(state, world);
  else if (n === 2) shotPlay(state, world);
  else if (n === 3) shotComplete(state, world);
}

export default applyShot;
