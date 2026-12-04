// config.js — every tuning number, the palette, the 12 wonder definitions,
// and the fixed (hand-designed, NOT random) placement data for the Reach.
// world.js builds live objects from SYSTEMS / BODIES / BELTS / FLARES / HOME
// below; ship.js / scan.js / render.js read the tuning numbers from here.
// All coordinates are in world units. The Reach is WORLD_WIDTH x WORLD_HEIGHT.

export const WORLD_WIDTH = 4200;
export const WORLD_HEIGHT = 2600;

// --- Mission resources -------------------------------------------------------
export const FUEL_START = 100;
export const DAYS_START = 30;
export const FUEL_MAX = 100;

// Fuel costs (per second while the control is held, unless noted otherwise)
export const THRUST_FUEL_PER_SEC = 0.35;
export const BOOST_FUEL_PER_SEC = 1.2; // extra burn on top of thrust burn
export const SCAN_FUEL_COST = 4; // flat, per completed scan
export const SCAN_DAY_COST = 1; // flat, per completed scan
export const ASTEROID_FUEL_COST = 3; // flat, per asteroid collision
export const FLARE_FUEL_COST = 2; // flat, per flare pulse in range
export const DOCK_REFUEL = 25; // flat, once per visit (see DOCK_RULE)

// --- Ship physics ------------------------------------------------------------
export const THRUST_ACCEL = 140; // units / s^2
export const BOOST_MULTIPLIER = 1.8; // thrust accel multiplier while boosting
export const MAX_SPEED = 320; // units / s (boost included)
export const DRAG_PER_FRAME = 0.995; // velocity factor per frame at 60 fps
export const ROTATION_SPEED = 3.2; // rad / s
export const ASTEROID_HIT_COOLDOWN = 1.0; // s of immunity after a scrape

// --- Scanning ----------------------------------------------------------------
export const SCAN_RANGE = 140; // units from a body's centre
export const SCAN_TIME = 1.2; // s of holding still to complete a scan
export const SCAN_MAX_SPEED = 30; // ship must be slower than this to scan
export const DOCK_RANGE = 120; // units from Lantern Dock to dock / refuel
// Refuel rule: docking refuels only if at least one NEW wonder was logged
// since the last refuel.
export const DOCK_RULE = 'refuel-only-after-new-wonder';

// --- Win / lose / score -------------------------------------------------------
export const WIN_WONDERS = 12; // all wonders scanned
export const DOCK_WIN_WONDERS = 8; // dock home with this many wonders: complete
export const SCORE_PER_WONDER = 100;
export const SCORE_PER_FUEL = 5;
export const SCORE_PER_DAY = 20;

// --- Hazards ------------------------------------------------------------------
export const FLARE_RANGE = 220; // flare pulse drains fuel inside this radius
export const BELT_SLOW_FACTOR = 0.55; // speed multiplier while inside a belt

// --- Camera / view -------------------------------------------------------------
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// --- Palette (amber / cyan on deep space blue) ---------------------------------
export const PALETTE = {
  space: '#060d1f',
  spaceDeep: '#03060f',
  nebulaA: '#1b2a52',
  nebulaB: '#3a1f4d',
  star: '#e8f2ff',
  amber: '#ffb347',
  amberDim: '#c98a2e',
  cyan: '#7fe7ff',
  cyanDim: '#4aa8c2',
  white: '#f2f6ff',
  muted: '#9db4d6',
  danger: '#ff6b5e',
  good: '#8dff9e',
  hudPanel: 'rgba(6, 16, 36, 0.72)',
  hudBorder: 'rgba(127, 231, 255, 0.35)',
  shipHull: '#dfe9f5',
  shipAccent: '#ffb347',
  flame: '#ffcf6e',
};

export const FONT = "13px 'Courier New', ui-monospace, Menlo, monospace";
export const FONT_LARGE = "16px 'Courier New', ui-monospace, Menlo, monospace";

// --- The 12 wonders ------------------------------------------------------------
// id, name, system, body, flavour (one original line each), points.
export const WONDERS = [
  {
    id: 'w-ash-gardens',
    name: 'Ash Gardens',
    system: 'ember',
    body: 'ember-i',
    flavour: 'Charred spires bloom with slow orange light, as if the ground were still remembering fire.',
    points: 100,
  },
  {
    id: 'w-singing-crystals',
    name: 'Singing Crystal Fields',
    system: 'tessell',
    body: 'tessell-ii',
    flavour: 'The crystals hum a low chord when the wind turns, and the chord has never repeated.',
    points: 100,
  },
  {
    id: 'w-frozen-ocean',
    name: 'Frozen Ocean',
    system: 'blue-hour',
    body: 'blue-hour-i',
    flavour: 'A whole sea asleep under blue ice, its waves caught mid-break a thousand winters ago.',
    points: 100,
  },
  {
    id: 'w-choir-spires',
    name: 'Choir Spires',
    system: 'choir',
    body: 'choir-i',
    flavour: 'Tall stone needles ring like struck glass whenever a ship passes overhead.',
    points: 100,
  },
  {
    id: 'w-echo-hollow',
    name: 'Echo Hollow',
    system: 'choir',
    body: 'choir-ii',
    flavour: 'Every sound made in the hollow comes back a minute later, wearing a stranger voice.',
    points: 100,
  },
  {
    id: 'w-derelict-relay',
    name: 'Derelict Relay',
    system: 'marrow',
    body: 'marrow-ii',
    flavour: 'An old listening post, dead for decades, still blinking one patient green light.',
    points: 100,
  },
  {
    id: 'w-glass-dunes',
    name: 'Glass Dunes',
    system: 'glassfall',
    body: 'glassfall-i',
    flavour: 'Wind-polished dunes of black glass, sharp as knives and bright as a held mirror.',
    points: 100,
  },
  {
    id: 'w-shard-rain',
    name: 'Shard Rain',
    system: 'glassfall',
    body: 'glassfall-ii',
    flavour: 'Tiny glass shards fall like slow snow and never once touch the ground.',
    points: 100,
  },
  {
    id: 'w-black-monolith',
    name: 'Black Monolith',
    system: 'hollow-star',
    body: 'hollow-star-i',
    flavour: 'A perfect black slab in orbit, drinking the starlight and giving nothing back.',
    points: 100,
  },
  {
    id: 'w-void-garden',
    name: 'Void Garden',
    system: 'hollow-star',
    body: 'hollow-star-ii',
    flavour: 'Pale flowers grow in the dark here, opening only when no light is watching.',
    points: 100,
  },
  {
    id: 'w-long-light-beacon',
    name: 'Long Light Beacon',
    system: 'long-light',
    body: 'long-light-i',
    flavour: 'A lighthouse at the edge of the chart, still sweeping its beam into the empty east.',
    points: 100,
  },
  {
    id: 'w-first-dawn',
    name: 'First Dawn Ridge',
    system: 'long-light',
    body: 'long-light-ii',
    flavour: 'The ridge where the Reach catches its first light each cycle, gold on untouched rock.',
    points: 100,
  },
];

// --- Fixed systems (hand-placed; farther east = rarer wonders) -----------------
// starRadius is the drawn star size; colour is the star / system tint.
export const SYSTEMS = [
  { id: 'lantern', name: 'Lantern', star: { x: 200, y: 1300 }, starRadius: 34, color: '#ffd9a0' },
  { id: 'ember', name: 'Ember', star: { x: 700, y: 700 }, starRadius: 30, color: '#ff8a4d' },
  { id: 'tessell', name: 'Tessell', star: { x: 1100, y: 1700 }, starRadius: 28, color: '#b78cff' },
  { id: 'blue-hour', name: 'Blue Hour', star: { x: 1600, y: 800 }, starRadius: 32, color: '#7fb7ff' },
  { id: 'choir', name: 'The Choir', star: { x: 2000, y: 1900 }, starRadius: 26, color: '#8dffd9' },
  { id: 'marrow', name: 'Marrow', star: { x: 2500, y: 1000 }, starRadius: 30, color: '#ff9d7a' },
  { id: 'glassfall', name: 'Glassfall', star: { x: 3000, y: 1700 }, starRadius: 28, color: '#cfe8ff' },
  { id: 'hollow-star', name: 'Hollow Star', star: { x: 3500, y: 700 }, starRadius: 24, color: '#e6e6f2' },
  { id: 'long-light', name: 'The Long Light', star: { x: 3950, y: 1400 }, starRadius: 36, color: '#ffe9b0' },
];

// --- Fixed bodies ---------------------------------------------------------------
// wonderId is null for ordinary (non-wonder) bodies. ring draws a ring.
// Bodies are NOT random: these exact positions are the map.
export const BODIES = [
  { id: 'lantern-i', name: 'Lantern I', system: 'lantern', x: 430, y: 1120, radius: 26, color: '#8fa8c8', ring: false, wonderId: null },
  { id: 'ember-i', name: 'Ember I', system: 'ember', x: 820, y: 560, radius: 30, color: '#c85a2e', ring: false, wonderId: 'w-ash-gardens' },
  { id: 'ember-ii', name: 'Ember II', system: 'ember', x: 560, y: 900, radius: 18, color: '#7a4a3a', ring: false, wonderId: null },
  { id: 'tessell-i', name: 'Tessell I', system: 'tessell', x: 1250, y: 1550, radius: 22, color: '#9a7fd0', ring: false, wonderId: null },
  { id: 'tessell-ii', name: 'Tessell II', system: 'tessell', x: 980, y: 1880, radius: 32, color: '#7fd0ff', ring: false, wonderId: 'w-singing-crystals' },
  { id: 'blue-hour-i', name: 'Blue Hour I', system: 'blue-hour', x: 1750, y: 640, radius: 34, color: '#a8d8f0', ring: false, wonderId: 'w-frozen-ocean' },
  { id: 'blue-hour-ii', name: 'Blue Hour II', system: 'blue-hour', x: 1450, y: 980, radius: 20, color: '#5a7fa8', ring: false, wonderId: null },
  { id: 'choir-i', name: 'The Choir I', system: 'choir', x: 2150, y: 1750, radius: 30, color: '#7fd0a8', ring: false, wonderId: 'w-choir-spires' },
  { id: 'choir-ii', name: 'The Choir II', system: 'choir', x: 1850, y: 2080, radius: 24, color: '#a8c8a0', ring: false, wonderId: 'w-echo-hollow' },
  { id: 'marrow-i', name: 'Marrow I', system: 'marrow', x: 2650, y: 850, radius: 24, color: '#b08a6a', ring: false, wonderId: null },
  { id: 'marrow-ii', name: 'Marrow II', system: 'marrow', x: 2380, y: 1180, radius: 28, color: '#d0a080', ring: false, wonderId: 'w-derelict-relay' },
  { id: 'glassfall-i', name: 'Glassfall I', system: 'glassfall', x: 3150, y: 1550, radius: 44, color: '#d8c8a0', ring: true, wonderId: 'w-glass-dunes' },
  { id: 'glassfall-ii', name: 'Glassfall II', system: 'glassfall', x: 2850, y: 1900, radius: 20, color: '#e8e0c8', ring: false, wonderId: 'w-shard-rain' },
  { id: 'hollow-star-i', name: 'Hollow Star I', system: 'hollow-star', x: 3650, y: 550, radius: 30, color: '#2a2a3a', ring: false, wonderId: 'w-black-monolith' },
  { id: 'hollow-star-ii', name: 'Hollow Star II', system: 'hollow-star', x: 3350, y: 900, radius: 18, color: '#6a6a8a', ring: false, wonderId: 'w-void-garden' },
  { id: 'long-light-i', name: 'The Long Light I', system: 'long-light', x: 3800, y: 1580, radius: 36, color: '#e8c88a', ring: false, wonderId: 'w-long-light-beacon' },
  { id: 'long-light-ii', name: 'The Long Light II', system: 'long-light', x: 4050, y: 1150, radius: 22, color: '#c8a060', ring: false, wonderId: 'w-first-dawn' },
];

// --- Fixed hazards --------------------------------------------------------------
// Belts: circles of drifting rock. count = how many asteroids world.js places
// inside the belt (seeded, so the same every run). radius = belt outer radius.
export const BELTS = [
  { id: 'belt-ember-tessell', name: 'Ember Drift', x: 900, y: 1250, radius: 230, count: 26 },
  { id: 'belt-marrow-glassfall', name: 'Marrow Drift', x: 2750, y: 1350, radius: 250, count: 30 },
  { id: 'belt-hollow', name: 'Hollow Drift', x: 3300, y: 1150, radius: 210, count: 24 },
];

// Flare stars: periodic pulses that drain fuel if the ship is close.
export const FLARES = [
  { id: 'flare-blue-choir', name: 'Blue Flare', x: 1800, y: 1350, radius: 26, period: 6, phase: 0 },
  { id: 'flare-long', name: 'Long Flare', x: 3600, y: 1750, radius: 24, period: 8, phase: 3 },
];

// --- Home station ----------------------------------------------------------------
export const HOME = {
  id: 'lantern-dock',
  name: 'Lantern Dock',
  x: 300,
  y: 1300,
  radius: 40,
};

// Seeded starfield / asteroid placement seed (fixed so every run matches).
export const WORLD_SEED = 20261204;
export const STARFIELD_COUNT = 400;

// Default export: one object holding everything, for builders that prefer it.
export const CONFIG = {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FUEL_START,
  DAYS_START,
  FUEL_MAX,
  THRUST_FUEL_PER_SEC,
  BOOST_FUEL_PER_SEC,
  SCAN_FUEL_COST,
  SCAN_DAY_COST,
  ASTEROID_FUEL_COST,
  FLARE_FUEL_COST,
  DOCK_REFUEL,
  THRUST_ACCEL,
  BOOST_MULTIPLIER,
  MAX_SPEED,
  DRAG_PER_FRAME,
  ROTATION_SPEED,
  ASTEROID_HIT_COOLDOWN,
  SCAN_RANGE,
  SCAN_TIME,
  SCAN_MAX_SPEED,
  DOCK_RANGE,
  DOCK_RULE,
  WIN_WONDERS,
  DOCK_WIN_WONDERS,
  SCORE_PER_WONDER,
  SCORE_PER_FUEL,
  SCORE_PER_DAY,
  FLARE_RANGE,
  BELT_SLOW_FACTOR,
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PALETTE,
  FONT,
  FONT_LARGE,
  WONDERS,
  SYSTEMS,
  BODIES,
  BELTS,
  FLARES,
  HOME,
  WORLD_SEED,
  STARFIELD_COUNT,
};

export default CONFIG;
