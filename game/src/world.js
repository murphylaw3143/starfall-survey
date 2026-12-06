// Starfall Survey — the star system and the survey simulation.
// One original system: the star Vela, home station Halo Gate, six planets
// to survey, three anomalies, and a drifting asteroid belt. Everything is
// derived from the seed, so the same seed always builds the same system.
import { CONFIG } from './config.js';
import { createRandom, pick } from './random.js';

const PLANET_DEFS = [
  { name: 'Emberis', color: '#e07840', radius: 46, orbit: 420, resource: 'Helium-3', yield: 12, note: 'burning deserts hide helium vents' },
  { name: 'Tidepool', color: '#3fa7c9', radius: 40, orbit: 640, resource: 'Water ice', yield: 9, note: 'frozen seas, warm currents below' },
  { name: 'Verdant', color: '#58b368', radius: 52, orbit: 880, resource: 'Bio samples', yield: 14, note: 'spore forests glow at dusk' },
  { name: 'Rustfall', color: '#b0523a', radius: 38, orbit: 1120, resource: 'Iron ore', yield: 10, note: 'red dunes over buried wrecks' },
  { name: 'Glimmer', color: '#c9a7e8', radius: 44, orbit: 1380, resource: 'Crystals', yield: 16, note: 'singing crystal caverns' },
  { name: 'Frostbite', color: '#a8c8e8', radius: 48, orbit: 1660, resource: 'Rare gas', yield: 13, note: 'methane storms, calm poles' },
];

const ANOMALY_DEFS = [
  { name: 'Derelict Ark', kind: 'derelict', note: 'an empty ark, its log intact' },
  { name: 'Comet Kestrel', kind: 'comet', note: 'a comet trailing gold dust' },
  { name: 'Whisper Nebula', kind: 'nebula', note: 'a signal that answers back' },
];

const LOG_FLAVOUR = [
  'Survey complete.',
  'Samples secured.',
  'Charts updated.',
  'Crew cheers in the cabin.',
];

export function createWorld(seed) {
  const rng = createRandom(seed);
  const planets = PLANET_DEFS.map((def, i) => ({
    ...def,
    angle: rng() * Math.PI * 2,
    speed: (0.02 + rng() * 0.02) * (i % 2 === 0 ? 1 : -1),
    surveyed: false,
    scan: 0,
    x: 0,
    y: 0,
  }));
  const anomalies = ANOMALY_DEFS.map((def, i) => {
    const angle = rng() * Math.PI * 2;
    const orbit = 560 + i * 520 + rng() * 160;
    return { ...def, angle, orbit, speed: 0.012 + rng() * 0.01, surveyed: false, scan: 0, x: 0, y: 0 };
  });
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    const angle = rng() * Math.PI * 2;
    const orbit = 480 + rng() * 1500;
    asteroids.push({
      angle,
      orbit,
      speed: (0.05 + rng() * 0.08) * (rng() < 0.5 ? 1 : -1),
      radius: 8 + rng() * 14,
      x: 0,
      y: 0,
      spin: rng() * Math.PI * 2,
    });
  }
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({ x: (rng() - 0.5) * 2 * CONFIG.worldRadius, y: (rng() - 0.5) * 2 * CONFIG.worldRadius, r: 0.6 + rng() * 1.6, tw: rng() * Math.PI * 2 });
  }
  const world = {
    seed,
    time: 0,
    planets,
    anomalies,
    asteroids,
    stars,
    station: { x: 0, y: -260 },
    ship: { x: 0, y: -190, vx: 0, vy: 0, angle: -Math.PI / 2, radius: CONFIG.shipRadius },
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    score: 0,
    helium: 0,
    crystals: 0,
    data: 0,
    surveyed: 0,
    anomaliesFound: 0,
    log: ['Halo Gate: survey run started. Six planets await.'],
    target: null,
    scanning: null,
    scanProgress: 0,
    flare: null,
    flareTimer: 26 + rng() * 20,
    shake: 0,
    flash: 0,
    state: 'title',
    message: '',
    messageTimer: 0,
    best: 0,
  };
  try { world.best = Number(localStorage.getItem('starfall-best') || 0) || 0; } catch { world.best = 0; }
  return world;
}

export function planetPosition(p, time) {
  const a = p.angle + p.speed * time;
  return { x: Math.cos(a) * p.orbit, y: Math.sin(a) * p.orbit };
}

function addLog(world, text) {
  world.log.unshift(text);
  if (world.log.length > 7) world.log.length = 7;
}

function say(world, text, seconds) {
  world.message = text;
  world.messageTimer = seconds || 2.5;
}

export function nearestSurveyable(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y) - p.radius;
    if (d < bestD) { bestD = d; best = { kind: 'planet', ref: p, dist: d }; }
  }
  for (const a of world.anomalies) {
    if (a.surveyed) continue;
    const d = Math.hypot(a.x - world.ship.x, a.y - world.ship.y) - 26;
    if (d < bestD) { bestD = d; best = { kind: 'anomaly', ref: a, dist: d }; }
  }
  return best;
}

export function updateWorld(world, input, audio, dt) {
  if (world.state !== 'playing') return;
  world.time += dt;
  const ship = world.ship;
  for (const p of world.planets) {
    const pos = planetPosition(p, world.time);
    p.x = pos.x; p.y = pos.y;
  }
  for (const a of world.anomalies) {
    const ang = a.angle + a.speed * world.time;
    a.x = Math.cos(ang) * a.orbit;
    a.y = Math.sin(ang) * a.orbit;
  }
  for (const a of world.asteroids) {
    const ang = a.angle + a.speed * world.time;
    a.x = Math.cos(ang) * a.orbit;
    a.y = Math.sin(ang) * a.orbit;
    a.spin += dt * 0.4;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.5);
  if (world.messageTimer > 0) world.messageTimer -= dt;

  // Solar flare warning, then a short storm that shakes the ship.
  world.flareTimer -= dt;
  if (world.flareTimer <= 0 && !world.flare) {
    world.flare = { t: 4 };
    say(world, 'SOLAR FLARE — hold steady!', 3);
    audio.alarm();
  }
  if (world.flare) {
    world.flare.t -= dt;
    world.shake = Math.max(world.shake, 6);
    if (world.flare.t <= 0) { world.flare = null; world.flareTimer = 30 + Math.random() * 25; }
  }

  // Steering: keys thrust directly; a mouse click sets an autopilot target.
  const axis = input.axis();
  let thrusting = false;
  if (axis.x !== 0 || axis.y !== 0) {
    world.target = null;
    const len = Math.hypot(axis.x, axis.y) || 1;
    ship.vx += (axis.x / len) * CONFIG.thrust * dt;
    ship.vy += (axis.y / len) * CONFIG.thrust * dt;
    ship.angle = Math.atan2(axis.y, axis.x);
    thrusting = true;
  } else if (world.target) {
    const dx = world.target.x - ship.x;
    const dy = world.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) {
      world.target = null;
    } else {
      const sp = Math.min(CONFIG.maxSpeed * 0.8, d * 1.2);
      ship.vx += ((dx / d) * sp - ship.vx) * Math.min(1, dt * 2.2);
      ship.vy += ((dy / d) * sp - ship.vy) * Math.min(1, dt * 2.2);
      ship.angle = Math.atan2(dy, dx);
      thrusting = true;
    }
  }
  const drag = Math.exp(-CONFIG.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const r = Math.hypot(ship.x, ship.y);
  if (r > CONFIG.worldRadius) {
    ship.x = (ship.x / r) * CONFIG.worldRadius;
    ship.y = (ship.y / r) * CONFIG.worldRadius;
    ship.vx *= -0.4; ship.vy *= -0.4;
    say(world, 'Edge of the charted system — turning back.', 2);
  }

  // Fuel: thrust burns it, drifting sips it. Empty tank means stranded.
  world.fuel -= (thrusting ? CONFIG.fuelBurn : CONFIG.fuelIdle) * dt;
  if (world.fuel <= 0) {
    world.fuel = 0;
    endGame(world, audio, 'STRANDED — out of fuel among the stars.');
    return;
  }

  // Docking at Halo Gate refuels and repairs.
  const dockD = Math.hypot(world.station.x - ship.x, world.station.y - ship.y);
  if (dockD < CONFIG.dockRange) {
    const before = world.fuel;
    world.fuel = Math.min(CONFIG.fuelMax, world.fuel + CONFIG.refuelRate * dt);
    world.hull = Math.min(CONFIG.hullMax, world.hull + CONFIG.repairRate * dt);
    if (before < CONFIG.fuelMax && world.fuel >= CONFIG.fuelMax && world.hull >= CONFIG.hullMax) {
      say(world, 'Halo Gate: tanks full, hull patched. Fly safe!', 2.5);
    }
  }

  // Asteroid hits damage the hull.
  for (const a of world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.radius + ship.radius - 2) {
      const push = Math.hypot(ship.vx, ship.vy) + 60;
      const ang = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx += Math.cos(ang) * push * 0.6;
      ship.vy += Math.sin(ang) * push * 0.6;
      ship.x += Math.cos(ang) * (a.radius + ship.radius - d + 2);
      ship.y += Math.sin(ang) * (a.radius + ship.radius - d + 2);
      world.hull -= 12;
      world.shake = 10;
      world.flash = 0.7;
      audio.thud();
      say(world, 'Hull hit! -12 integrity.', 2);
      if (world.hull <= 0) {
        world.hull = 0;
        endGame(world, audio, 'SHIP LOST — the hull gave out in the belt.');
        return;
      }
      break;
    }
  }

  // Scanning: hold near an unsurveyed planet or anomaly and it resolves.
  const near = nearestSurveyable(world);
  if (near && near.dist < CONFIG.scanRange) {
    if (world.scanning !== near.ref) {
      world.scanning = near.ref;
      world.scanProgress = 0;
      audio.scan();
    }
    world.scanProgress += dt / CONFIG.scanTime;
    if (world.scanProgress >= 1) completeSurvey(world, near, audio);
  } else {
    world.scanning = null;
    world.scanProgress = 0;
  }

  // Mouse click: set a nav target in world space (handled by main via input).
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    world.target = { x: input.mouse.worldX, y: input.mouse.worldY };
    audio.blip();
  }
}

function completeSurvey(world, near, audio) {
  const ref = near.ref;
  ref.surveyed = true;
  world.scanning = null;
  world.scanProgress = 0;
  audio.found();
  if (near.kind === 'planet') {
    world.surveyed += 1;
    world.score += CONFIG.surveyScore;
    world.data += 1;
    if (ref.resource === 'Helium-3' || ref.resource === 'Rare gas') world.helium += ref.yield;
    else if (ref.resource === 'Crystals') world.crystals += ref.yield;
    else world.helium += Math.floor(ref.yield / 2);
    world.score += ref.yield * CONFIG.resourceScore;
    const flavour = pick(createRandom(world.seed + world.surveyed * 7), LOG_FLAVOUR);
    addLog(world, `${ref.name} surveyed: ${ref.resource} +${ref.yield}. ${ref.note}. ${flavour}`);
    say(world, `${ref.name} surveyed! +${CONFIG.surveyScore + ref.yield * CONFIG.resourceScore} pts`, 2.5);
    if (world.surveyed >= CONFIG.winPlanets && world.anomaliesFound >= 2) {
      winGame(world, audio);
    } else if (world.surveyed >= CONFIG.winPlanets) {
      say(world, 'All planets charted! Find 2 anomalies to finish.', 3.5);
      addLog(world, 'All six planets charted. Two anomalies remain.');
    }
  } else {
    world.anomaliesFound += 1;
    world.score += CONFIG.anomalyScore;
    world.data += 2;
    addLog(world, `Anomaly found: ${ref.name} — ${ref.note}. +${CONFIG.anomalyScore} pts`);
    say(world, `Anomaly: ${ref.name}! +${CONFIG.anomalyScore} pts`, 2.5);
    if (world.surveyed >= CONFIG.winPlanets && world.anomaliesFound >= 2) winGame(world, audio);
  }
}

function winGame(world, audio) {
  world.state = 'won';
  audio.win();
  addLog(world, `Mission complete! Final score ${world.score}.`);
  saveBest(world);
}

function endGame(world, audio, reason) {
  world.state = 'over';
  world.message = reason;
  audio.alarm();
  addLog(world, reason);
  saveBest(world);
}

function saveBest(world) {
  try {
    if (world.score > world.best) {
      world.best = world.score;
      localStorage.setItem('starfall-best', String(world.score));
    }
  } catch { /* storage unavailable */ }
}

export function startGame(world) {
  world.state = 'playing';
  world.message = '';
  world.messageTimer = 0;
}
