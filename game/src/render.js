// render.js — ALL canvas drawing. No game logic, no input, no audio.
// draw(ctx, state, world, view) where view = { x, y, width, height }
// (world coords of the view's top-left corner). state carries screen,
// ship, log, days, target, scan progress, chart toggle and timing.

import {
  PALETTE, FONT, FONT_LARGE, WORLD_WIDTH, WORLD_HEIGHT, WORLD_SEED,
  STARFIELD_COUNT, SCAN_RANGE, DOCK_RANGE, WONDERS,
} from './config.js';
import { generateStarfield } from './random.js';
import { wondersFound, scoreOf } from './scan.js';

const starCache = new WeakMap();
function starsFor(world) {
  let stars = starCache.get(world);
  if (!stars) {
    stars = generateStarfield(WORLD_WIDTH, WORLD_HEIGHT, WORLD_SEED, STARFIELD_COUNT);
    starCache.set(world, stars);
  }
  return stars;
}

const NEBULAE = [
  { x: 900, y: 600, r: 620, color: '#1b2a52' },
  { x: 2800, y: 1900, r: 700, color: '#3a1f4d' },
  { x: 3800, y: 800, r: 520, color: '#123a4d' },
  { x: 1700, y: 2300, r: 560, color: '#2a1f4d' },
];

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, s, x, y, color, font) {
  ctx.font = font || FONT;
  ctx.fillStyle = color || PALETTE.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

function drawStars(ctx, world, view, time) {
  for (const s of starsFor(world)) {
    const par = s.layer === 0 ? 0.25 : s.layer === 1 ? 0.5 : 0.8;
    let sx = s.x - view.x * par;
    let sy = s.y - view.y * par;
    // Wrap the parallax field across the view.
    sx = ((sx % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
    sy = ((sy % WORLD_HEIGHT) + WORLD_HEIGHT) % WORLD_HEIGHT;
    if (sx < -4 || sx > view.width + 4 || sy < -4 || sy > view.height + 4) continue;
    let a = 0.55 + s.layer * 0.2;
    if (s.twinkle) a *= 0.7 + 0.3 * Math.sin(time * 2 + s.phase);
    ctx.globalAlpha = Math.max(0.15, Math.min(1, a));
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, view) {
  for (const n of NEBULAE) {
    const sx = n.x - view.x;
    const sy = n.y - view.y;
    if (sx < -n.r || sx > view.width + n.r || sy < -n.r || sy > view.height + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(3,6,15,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBody(ctx, body, view, time) {
  const sx = body.x - view.x;
  const sy = body.y - view.y;
  if (sx < -120 || sx > view.width + 120 || sy < -120 || sy > view.height + 120) return;
  // Glow for wonder bodies not yet scanned.
  if (body.wonderId && !body.scanned) {
    const pulse = 0.25 + 0.12 * Math.sin(time * 2.5 + body.x);
    const g = ctx.createRadialGradient(sx, sy, body.radius * 0.5, sx, sy, body.radius * 2.6);
    g.addColorStop(0, 'rgba(255,179,71,' + pulse.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, body.radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (body.ring) {
    ctx.strokeStyle = 'rgba(207,232,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, body.radius * 2.1, body.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(sx, sy, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = body.scanned ? PALETTE.good : 'rgba(242,246,255,0.35)';
  ctx.lineWidth = body.scanned ? 2 : 1;
  ctx.stroke();
  // Scan-range hint ring around the nearest unscanned body is drawn by main's state; here just the label.
  ctx.font = FONT;
  ctx.fillStyle = body.scanned ? PALETTE.good : PALETTE.white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(body.name + (body.scanned ? ' ✓' : ''), sx, sy + body.radius + 6);
  ctx.textAlign = 'left';
}

function drawWorld(ctx, world, view, state, time) {
  // Belts
  for (const belt of world.belts) {
    const sx = belt.x - view.x;
    const sy = belt.y - view.y;
    ctx.strokeStyle = 'rgba(157,180,214,0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, belt.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const a of belt.asteroids || []) {
      const ax = a.x - view.x;
      const ay = a.y - view.y;
      if (ax < -20 || ax > view.width + 20 || ay < -20 || ay > view.height + 20) continue;
      ctx.fillStyle = '#8a7a68';
      ctx.beginPath();
      ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,246,255,0.25)';
      ctx.stroke();
    }
    ctx.font = FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'center';
    ctx.fillText(belt.name, sx, sy - belt.radius - 16);
    ctx.textAlign = 'left';
  }
  // Flare stars
  for (const flare of world.flares) {
    const sx = flare.x - view.x;
    const sy = flare.y - view.y;
    const cycle = ((time + flare.phase) % flare.period) / flare.period;
    const flaring = cycle < 0.18;
    const r = flare.radius * (flaring ? 1.8 : 1);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.2);
    g.addColorStop(0, flaring ? 'rgba(255,107,94,0.85)' : 'rgba(255,179,71,0.5)');
    g.addColorStop(1, 'rgba(255,107,94,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flaring ? '#ff6b5e' : PALETTE.amber;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = FONT;
    ctx.fillStyle = PALETTE.danger;
    ctx.textAlign = 'center';
    ctx.fillText(flare.name + (flaring ? ' — FLARE!' : ''), sx, sy + r + 8);
    ctx.textAlign = 'left';
  }
  // Systems (stars)
  for (const sys of world.systems) {
    const sx = sys.star.x - view.x;
    const sy = sys.star.y - view.y;
    if (sx < -80 || sx > view.width + 80 || sy < -80 || sy > view.height + 80) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sys.starRadius * 2.4);
    g.addColorStop(0, sys.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sys.starRadius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sys.color;
    ctx.beginPath();
    ctx.arc(sx, sy, sys.starRadius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "16px 'Courier New', ui-monospace, Menlo, monospace";
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.fillText(sys.name, sx, sy - sys.starRadius - 22);
    ctx.textAlign = 'left';
  }
  // Home station
  const hx = world.home.x - view.x;
  const hy = world.home.y - view.y;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hx, hy, world.home.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(hx, hy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = FONT;
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'center';
  ctx.fillText(world.home.name + ' (dock)', hx, hy + world.home.radius + 6);
  ctx.textAlign = 'left';
  // Bodies
  for (const body of world.bodies) drawBody(ctx, body, view, time);
}

function drawShip(ctx, state, view) {
  const ship = state.ship;
  if (!ship) return;
  const sx = ship.x - view.x;
  const sy = ship.y - view.y;
  // Drift trail
  const trail = state.trail || [];
  if (trail.length > 1) {
    ctx.strokeStyle = 'rgba(127,231,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(trail[0].x - view.x, trail[0].y - view.y);
    for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x - view.x, trail[i].y - view.y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 8;
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.shipHull;
  ctx.strokeStyle = PALETTE.shipAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan progress ring around the ship / target body
  if (state.scanProgress > 0 && state.scanTarget) {
    const tx = state.scanTarget.x - view.x;
    const ty = state.scanTarget.y - view.y;
    ctx.strokeStyle = 'rgba(127,231,255,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tx, ty, SCAN_RANGE * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, ty, SCAN_RANGE * 0.45, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    ctx.stroke();
    text(ctx, 'SCANNING ' + Math.round(state.scanProgress * 100) + '%', tx - 52, ty - SCAN_RANGE * 0.45 - 22, PALETTE.cyan);
  }
  // Nav-target dotted line + distance
  if (state.target) {
    const tx = state.target.x - view.x;
    const ty = state.target.y - view.y;
    ctx.strokeStyle = 'rgba(255,179,71,0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    const d = Math.round(Math.hypot(state.target.x - ship.x, state.target.y - ship.y));
    text(ctx, state.target.name + '  ' + d + 'u', (sx + tx) / 2 + 8, (sy + ty) / 2 - 10, PALETTE.amber);
  }
}

function drawHUD(ctx, state, world) {
  const ship = state.ship;
  const fuel = ship ? Math.max(0, Math.floor(ship.fuel)) : 0;
  const days = typeof state.days === 'number' ? state.days : 0;
  const wonders = wondersFound(state, world);
  const score = scoreOf(state);
  panel(ctx, 12, 12, 300, 96);
  text(ctx, 'FUEL ' + fuel + ' / 100', 24, 22, fuel <= 20 ? PALETTE.danger : PALETTE.amber, FONT_LARGE);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(24, 44, 276, 10);
  ctx.fillStyle = fuel <= 20 ? PALETTE.danger : PALETTE.amber;
  ctx.fillRect(24, 44, Math.max(0, 276 * fuel / 100), 10);
  text(ctx, 'DAYS ' + days + '   WONDERS ' + wonders + '/12', 24, 62, PALETTE.white);
  text(ctx, 'SCORE ' + score, 24, 82, PALETTE.cyan);
  // Top-right: nav target
  const targetText = state.target
    ? 'TARGET ' + state.target.name + ' — ' + Math.round(Math.hypot(state.target.x - ship.x, state.target.y - ship.y)) + 'u'
    : 'TARGET — none (click a planet)';
  const tw = ctx.measureText(targetText).width + 24;
  panel(ctx, 1280 - 12 - Math.max(300, tw), 12, Math.max(300, tw), 34);
  text(ctx, targetText, 1280 - Math.max(300, tw), 21, PALETTE.amber);
  // Bottom-left: discovery log, last 4, newest on top
  const log = Array.isArray(state.log) ? state.log.slice(0, 4) : [];
  panel(ctx, 12, 800 - 24 - log.length * 20 - 34, 620, log.length * 20 + 34);
  text(ctx, 'DISCOVERY LOG', 24, 800 - 24 - log.length * 20 - 24, PALETTE.cyan);
  log.forEach((entry, i) => {
    text(ctx, entry.length > 72 ? entry.slice(0, 72) + '…' : entry, 24, 800 - 24 - log.length * 20 - 4 + i * 20, i === 0 ? PALETTE.white : PALETTE.muted);
  });
  // Bottom-centre context hint
  let hint = 'WASD thrust / rotate  •  E or Space scan  •  M chart  •  click a planet to set target';
  if (state.scanTarget) hint = 'E / click SCAN — in range of ' + state.scanTarget.name + ' (hold still, speed < 30)';
  else if (state.nearDock) hint = 'Docked at Lantern Dock — refuel when a new wonder is logged';
  else if (state.scanStatus === 'too-fast') hint = 'Too fast to scan — brake (S) until speed < 30';
  else if (state.scanStatus === 'out-of-range') hint = 'Fly closer to a planet to scan it (range 140)';
  ctx.font = FONT;
  const hw = ctx.measureText(hint).width;
  panel(ctx, (1280 - hw) / 2 - 12, 800 - 30, hw + 24, 24);
  text(ctx, hint, (1280 - hw) / 2, 800 - 25, PALETTE.amber);
  // Scan button (bottom-right, clickable; keep in sync with main.js rect)
  panel(ctx, 1280 - 162, 800 - 58, 150, 40);
  text(ctx, '[ SCAN ] (E)', 1280 - 150, 800 - 45, state.scanTarget ? PALETTE.cyan : PALETTE.muted, FONT_LARGE);
  if (state.showChart) drawChart(ctx, world, state);
}

function drawChart(ctx, world, state) {
  panel(ctx, 340, 110, 600, 580);
  text(ctx, 'STAR CHART — VELA REACH  (M to close)', 360, 126, PALETTE.cyan, FONT_LARGE);
  const scale = 560 / WORLD_WIDTH;
  const ox = 360;
  const oy = 160;
  ctx.strokeStyle = 'rgba(127,231,255,0.25)';
  ctx.strokeRect(ox, oy, WORLD_WIDTH * scale, WORLD_HEIGHT * scale);
  for (const sys of world.systems) {
    const x = ox + sys.star.x * scale;
    const y = oy + sys.star.y * scale;
    ctx.fillStyle = sys.color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, sys.name, x + 8, y - 6, PALETTE.white);
  }
  for (const body of world.bodies) {
    const x = ox + body.x * scale;
    const y = oy + body.y * scale;
    ctx.fillStyle = body.scanned ? PALETTE.good : body.color;
    ctx.beginPath();
    ctx.arc(x, y, body.wonderId ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.ship) {
    const x = ox + state.ship.x * scale;
    const y = oy + state.ship.y * scale;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'Lantern', x + 8, y - 6, PALETTE.amber);
  }
  text(ctx, 'Wonders: ' + wondersFound(state, world) + '/12   •   amber dot = you', 360, 660, PALETTE.muted);
}

function drawTitle(ctx, state, world, view, time) {
  // Full-chart overview: fit the whole Reach into the canvas.
  const scale = Math.min((1280 - 80) / WORLD_WIDTH, (800 - 260) / WORLD_HEIGHT);
  const ox = (1280 - WORLD_WIDTH * scale) / 2;
  const oy = 250;
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, 1280, 800);
  drawNebula(ctx, { x: 0, y: 0, width: 1280, height: 800 });
  // Stars across the title backdrop
  for (const s of starsFor(world)) {
    const sx = (s.x / WORLD_WIDTH) * 1280;
    const sy = (s.y / WORLD_HEIGHT) * 800;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const sys of world.systems) {
    const x = ox + sys.star.x * scale;
    const y = oy + sys.star.y * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
    g.addColorStop(0, sys.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sys.color;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = FONT;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.fillText(sys.name, x, y - 14);
    ctx.textAlign = 'left';
  }
  for (const body of world.bodies) {
    const x = ox + body.x * scale;
    const y = oy + body.y * scale;
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, body.radius * scale * 2.2), 0, Math.PI * 2);
    ctx.fill();
  }
  // Ship silhouette near Lantern Dock
  const shipX = ox + world.home.x * scale + 40;
  const shipY = oy + world.home.y * scale - 30;
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(0.3);
  ctx.fillStyle = PALETTE.shipHull;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, 12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, -12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Title block
  panel(ctx, 290, 28, 700, 150);
  ctx.font = "42px 'Courier New', ui-monospace, Menlo, monospace";
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.fillText('VELA REACH', 640, 52);
  ctx.font = "22px 'Courier New', ui-monospace, Menlo, monospace";
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('— STARLIGHT SURVEY —', 640, 104);
  ctx.font = FONT_LARGE;
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('Chart the nine systems. Find all 12 wonders.', 640, 140);
  ctx.textAlign = 'left';
  const blink = Math.sin(time * 3) > -0.2;
  if (blink) {
    ctx.font = "20px 'Courier New', ui-monospace, Menlo, monospace";
    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 700);
    ctx.textAlign = 'left';
  }
  text(ctx, 'FUEL 100  •  DAYS 30  •  WONDERS 0/12', 480, 730, PALETTE.white, FONT_LARGE);
  text(ctx, 'WASD fly  •  E / Space scan  •  M chart  •  click a planet to set target  •  P pause', 300, 762, PALETTE.muted);
}

function drawEnd(ctx, state, world, complete) {
  ctx.fillStyle = 'rgba(3,6,15,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 120, 600, 560);
  const wonders = wondersFound(state, world);
  const score = scoreOf(state);
  ctx.font = "30px 'Courier New', ui-monospace, Menlo, monospace";
  ctx.fillStyle = complete ? PALETTE.good : PALETTE.danger;
  ctx.textAlign = 'center';
  ctx.fillText(complete ? '★ SURVEY COMPLETE ★' : (state.endReason === 'days' ? 'RECALL ORDER — DAYS OUT' : 'STRANDED — OUT OF FUEL'), 640, 160);
  ctx.textAlign = 'left';
  ctx.font = FONT_LARGE;
  text(ctx, 'Wonders found: ' + wonders + ' / 12', 380, 220, PALETTE.white, FONT_LARGE);
  text(ctx, 'Fuel left: ' + Math.max(0, Math.floor(state.ship ? state.ship.fuel : 0)), 380, 250, PALETTE.white, FONT_LARGE);
  text(ctx, 'Days left: ' + (typeof state.days === 'number' ? state.days : 0), 380, 280, PALETTE.white, FONT_LARGE);
  text(ctx, 'SCORE: ' + score, 380, 320, PALETTE.cyan, "22px 'Courier New', ui-monospace, Menlo, monospace");
  text(ctx, 'Score = wonders x100 + fuel x5 + days x20', 380, 352, PALETTE.muted);
  text(ctx, 'CATALOGUE', 380, 388, PALETTE.cyan, FONT_LARGE);
  let y = 412;
  for (const w of WONDERS) {
    const found = world.bodies.some((b) => b.wonderId === w.id && b.scanned);
    text(ctx, (found ? '✓ ' : '· ') + w.name + ' — ' + w.system, 380, y, found ? PALETTE.good : PALETTE.muted);
    y += 18;
  }
  ctx.font = FONT_LARGE;
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'center';
  ctx.fillText('Press R to fly again', 640, 652);
  ctx.textAlign = 'left';
}

export function draw(ctx, state, world, view) {
  const time = (state && typeof state.time === 'number' ? state.time : 0);
  const screen = state ? state.screen : 'title';
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, view.width, view.height);
  if (screen === 'title') {
    drawTitle(ctx, state, world, view, time);
    return;
  }
  drawNebula(ctx, view);
  drawStars(ctx, world, view, time);
  drawWorld(ctx, world, view, state, time);
  drawShip(ctx, state, view);
  drawHUD(ctx, state, world);
  if (screen === 'complete' || screen === 'stranded') drawEnd(ctx, state, world, screen === 'complete');
  if (state.paused && screen === 'playing') {
    ctx.fillStyle = 'rgba(3,6,15,0.65)';
    ctx.fillRect(0, 0, 1280, 800);
    panel(ctx, 490, 340, 300, 120);
    ctx.font = "30px 'Courier New', ui-monospace, Menlo, monospace";
    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 380);
    ctx.font = FONT_LARGE;
    ctx.fillStyle = PALETTE.white;
    ctx.fillText('P / Esc to resume', 640, 420);
    ctx.textAlign = 'left';
  }
}

export default draw;
