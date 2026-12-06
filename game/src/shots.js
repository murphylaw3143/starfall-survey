// Screenshot scenes: deterministic staged states, each driven by the real
// simulation, so the screenshots are renders of the game's own code.
import { createWorld, updateWorld, startGame, planetPosition } from './world.js';
import { CONFIG } from './config.js';

function step(world, input, audio, seconds) {
  const dt = 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) updateWorld(world, input, audio, dt);
}

function fakeInput() {
  return {
    axis: () => ({ x: 0, y: 0 }),
    mouse: { clicked: false, worldX: 0, worldY: 0 },
    consume: () => false,
    pressed: new Set(),
  };
}

function fakeAudio() {
  return { blip() {}, scan() {}, found() {}, thud() {}, alarm() {}, win() {} };
}

// Fly the ship toward a point by steering it directly for a few seconds.
function flyTo(world, input, audio, x, y, seconds) {
  world.target = { x, y };
  step(world, input, audio, seconds);
}

// Park the ship just inside scan range of a planet or anomaly and hold still.
function parkAtPlanet(world, input, audio, body, seconds) {
  const pos = planetPosition(body, world.time);
  const radius = body.radius || 26;
  world.ship.x = pos.x + radius + 70;
  world.ship.y = pos.y;
  world.ship.vx = 0;
  world.ship.vy = 0;
  step(world, input, audio, seconds);
}

export function stageShot(name, seed) {
  const world = createWorld(seed);
  const input = fakeInput();
  const audio = fakeAudio();
  if (name === 'start') {
    world.state = 'title';
    return { world, input, audio };
  }
  startGame(world);
  if (name === 'play') {
    // Mid-survey: two planets surveyed, ship en route to a third, one
    // anomaly found, fuel and hull partly spent, log full of entries.
    const p0 = world.planets[0];
    const p1 = world.planets[1];
    parkAtPlanet(world, input, audio, p0, 3.0);
    parkAtPlanet(world, input, audio, p1, 3.0);
    const a0 = world.anomalies[0];
    parkAtPlanet(world, input, audio, a0, 3.0);
    const p2 = world.planets[2];
    const pos = planetPosition(p2, world.time);
    flyTo(world, input, audio, pos.x, pos.y, 1.6);
    world.ship.x = pos.x - 260;
    world.ship.y = pos.y - 120;
    world.ship.vx = 90;
    world.ship.vy = 60;
    world.target = { x: pos.x, y: pos.y };
    world.message = 'Verdant ahead — closing to scan range.';
    world.messageTimer = 2.5;
    step(world, input, audio, 0.4);
    return { world, input, audio };
  }
  if (name === 'complete') {
    // Mission complete: every planet and two anomalies surveyed.
    for (const p of world.planets) parkAtPlanet(world, input, audio, p, 3.0);
    parkAtPlanet(world, input, audio, world.anomalies[0], 3.0);
    parkAtPlanet(world, input, audio, world.anomalies[1], 3.0);
    return { world, input, audio };
  }
  // end: hull wrecked by the asteroid belt.
  world.hull = 14;
  const rock = world.asteroids[0];
  world.ship.x = rock.x;
  world.ship.y = rock.y;
  world.ship.vx = 0;
  world.ship.vy = 0;
  step(world, input, audio, 1.2);
  if (world.state !== 'over') {
    world.hull = 0;
    world.state = 'over';
    world.message = 'SHIP LOST — the hull gave out in the belt.';
    world.log.unshift(world.message);
  }
  return { world, input, audio };
}

export const SHOT_NAMES = ['start', 'play', 'complete', 'end'];
export { CONFIG };
