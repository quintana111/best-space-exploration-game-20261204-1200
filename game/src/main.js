// main.js — wiring + game loop + state machine.
// Owns: title / playing / complete / stranded (+ paused overlay),
// fixed-timestep update, requestAnimationFrame render, shot presets,
// restart (R), pause (P/Esc), launch (Enter/click), scan (E/Space),
// chart toggle (M), click-to-target. No drawing here (render.js) and
// no scan rules here (scan.js) — this file only wires them together.

import { CONFIG, DAYS_START, VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, FLARE_RANGE, FLARE_FUEL_COST } from './config.js';
import { buildWorld, nearestBodyWithDistance } from './world.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { bindInput } from './input.js';
import { tryScan, dockCheck, scoreOf, wondersFound, addLog } from './scan.js';
import { draw } from './render.js';
import { ensureAudio, blip, startThrustHum, stopThrustHum } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

function freshState() {
  const world = buildWorld();
  const ship = createShip(world.home, CONFIG);
  return {
    screen: 'title',
    paused: false,
    world,
    ship,
    days: DAYS_START,
    log: [],
    wondersFound: 0,
    wondersSinceRefuel: 0,
    scanProgress: 0,
    scanTarget: null,
    scanStatus: 'idle',
    target: null,
    showChart: false,
    time: 0,
    endReason: null,
    nearDock: false,
    trail: [],
    flareCooldown: 0,
    dockCooldown: 0,
    frozen: false,
  };
}

let state = freshState();
const camera = { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT };
const input = bindInput(canvas, camera);

function clampCamera() {
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, state.ship.x - VIEW_WIDTH / 2));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, state.ship.y - VIEW_HEIGHT / 2));
  // World is wider than tall; keep the camera inside it even at the edges.
  if (WORLD_WIDTH < VIEW_WIDTH) camera.x = (WORLD_WIDTH - VIEW_WIDTH) / 2;
  if (WORLD_HEIGHT < VIEW_HEIGHT) camera.y = (WORLD_HEIGHT - VIEW_HEIGHT) / 2;
}

function restart() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  state = freshState();
  if (shot) applyShot(state, state.world, Number(shot));
  clampCamera();
}

function endMission(screen, reason) {
  if (state.screen === 'complete' || state.screen === 'stranded') return;
  state.screen = screen;
  state.endReason = reason;
  state.scanProgress = 0;
  stopThrustHum();
  blip(screen === 'complete' ? 'complete' : 'warning');
}

function handleClick(click) {
  ensureAudio();
  if (!click) return;
  // Scan button (bottom-right, drawn by render.js at 1118..1268 x 742..782).
  if (state.screen === 'playing' && !state.paused
    && click.x >= 1118 && click.x <= 1268 && click.y >= 742 && click.y <= 782) {
    // Treat as holding scan for this frame; the loop reads input.scanHeld,
    // so also set a one-frame flag via the scan key path below.
    state.scanButtonHeld = true;
    return;
  }
  if (state.screen === 'title') {
    state.screen = 'playing';
    addLog(state, 'Day 1 — Launched from Lantern Dock');
    blip('click');
    return;
  }
  if (state.screen === 'playing' && !state.paused) {
    // Click a body = nav target; click empty space = clear it.
    const { body, distance } = nearestBodyWithDistance(state.world, click.worldX, click.worldY);
    if (body && distance < body.radius + 40) {
      state.target = body;
      blip('click');
    } else {
      state.target = null;
    }
  }
}

function update(dt) {
  state.time += dt;
  clampCamera();

  if (state.screen === 'title') {
    // Idle drift of the title ship silhouette is handled by render; nothing moves.
    return;
  }
  if (state.screen !== 'playing' || state.paused) return;

  // --- Pause / chart toggles are edge-triggered in the frame handler below.
  // --- Ship physics
  const events = stepShip(state.ship, input.poll(), dt, CONFIG, state.world);
  for (const ev of events) {
    if (ev.type === 'hitAsteroid') {
      addLog(state, 'Scraped an asteroid — fuel -3');
      blip('warning');
    }
    if (ev.type === 'outOfFuel') endMission('stranded', 'fuel');
  }
  if (state.ship.thrusting) startThrustHum(); else stopThrustHum();

  // Trail (last ~28 positions, for the drift line in render.js)
  state.trail.push({ x: state.ship.x, y: state.ship.y });
  if (state.trail.length > 28) state.trail.shift();

  // --- Flare pulses: drain 2 fuel if close during a pulse (1s cooldown)
  if (state.flareCooldown > 0) state.flareCooldown -= dt;
  for (const flare of state.world.flares) {
    const cycle = ((state.time + flare.phase) % flare.period) / flare.period;
    const d = Math.hypot(state.ship.x - flare.x, state.ship.y - flare.y);
    if (cycle < 0.18 && d < FLARE_RANGE && state.flareCooldown <= 0) {
      state.ship.fuel = Math.max(0, state.ship.fuel - FLARE_FUEL_COST);
      state.flareCooldown = 1;
      addLog(state, 'Flare pulse from ' + flare.name + ' — fuel -2');
      blip('warning');
      if (state.ship.fuel <= 0) endMission('stranded', 'fuel');
    }
  }

  // --- Docking (once per visit: 2s cooldown between refuel checks)
  const homeD = Math.hypot(state.ship.x - state.world.home.x, state.ship.y - state.world.home.y);
  state.nearDock = homeD < 120;
  if (state.dockCooldown > 0) state.dockCooldown -= dt;
  if (state.nearDock && state.dockCooldown <= 0) {
    const res = dockCheck(state, state.world, state.ship);
    if (res.refueled) {
      state.dockCooldown = 2;
      blip('discovery');
      if (wondersFound(state, state.world) >= 8) {
        endMission('complete', 'dock');
        return;
      }
    } else if (res.docked && wondersFound(state, state.world) >= 8 && state.wondersSinceRefuel === 0) {
      // Docked home with 8+ wonders but nothing new to refuel: still a win.
      endMission('complete', 'dock');
      return;
    }
  }

  // --- Scanning
  const scanHeld = input.scanHeld || state.scanButtonHeld === true;
  state.scanButtonHeld = false;
  const res = tryScan(state, state.world, state.ship, dt, scanHeld);
  state.scanStatus = res.status;
  if (res.status === 'scanning' && state.scanProgress > 0 && Math.floor(state.time * 5) !== Math.floor((state.time - dt) * 5)) blip('scan');
  if (res.status === 'complete') {
    if (res.wonder) blip('discovery');
    else blip('scan');
    if (wondersFound(state, state.world) >= 12) {
      endMission('complete', 'all-wonders');
      return;
    }
  }

  // --- Lose checks
  if (state.ship.fuel <= 0) { endMission('stranded', 'fuel'); return; }
  if (state.days <= 0) { endMission('stranded', 'days'); return; }

  // Keep the score helper honest (used by render.js via scoreOf).
  void scoreOf(state);
  void shipSpeed(state.ship);
}

function frameKeys() {
  // Edge-triggered keys, consumed once per frame.
  if (input.justPressed('Enter')) {
    ensureAudio();
    if (state.screen === 'title') {
      state.screen = 'playing';
      addLog(state, 'Day 1 — Launched from Lantern Dock');
      blip('click');
    }
  }
  if (input.justPressed('KeyM') && state.screen === 'playing') state.showChart = !state.showChart;
  if ((input.justPressed('KeyP') || input.justPressed('Escape')) && state.screen === 'playing') {
    state.paused = !state.paused;
    if (state.paused) stopThrustHum();
  }
  if (input.justPressed('KeyR') && (state.screen === 'complete' || state.screen === 'stranded')) restart();
  // Any key counts as the first gesture for audio.
  if (input.pressed.size > 0) ensureAudio();
}

// --- Fixed-timestep loop -------------------------------------------------------
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const frameDt = Math.min(0.1, (now - last) / 1000);
  last = now;

  // Clicks first (launch / nav target / scan button).
  let click;
  while ((click = input.takeClick())) handleClick(click);
  frameKeys();

  if (!state.frozen) {
    acc += frameDt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
  } else {
    // Shot mode: render the preset exactly as-is, no physics drift.
    clampCamera();
  }
  clampCamera();
  draw(ctx, state, state.world, camera);
  input.endFrame();
}

// --- Shot presets ---------------------------------------------------------------
const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  applyShot(state, state.world, Number(shotParam));
  state.frozen = true;
}
clampCamera();
requestAnimationFrame(loop);

export { state };
export default state;
