// Starfall Survey — entry point: boot, fixed-step loop, screen wiring.
import { CONFIG } from './config.js';
import { createWorld, updateWorld, startGame } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const ctx = canvas.getContext('2d');

let world;
let input;
let audio;
let last = performance.now();

if (shot) {
  const staged = stageShot(shot, seed);
  world = staged.world;
  input = staged.input;
  audio = staged.audio;
  render(ctx, world, input);
  window.__shotReady = true;
} else {
  world = createWorld(seed);
  input = createInput(canvas);
  audio = createAudio();
  window.__shotReady = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (world.state === 'playing') {
      // Convert the mouse position to world space for click-to-fly.
      const camX = Math.max(-CONFIG.worldRadius, Math.min(CONFIG.worldRadius, world.ship.x)) - CONFIG.width / 2;
      const camY = Math.max(-CONFIG.worldRadius, Math.min(CONFIG.worldRadius, world.ship.y)) - CONFIG.height / 2;
      input.mouse.worldX = input.mouse.x + camX;
      input.mouse.worldY = input.mouse.y + camY;
      updateWorld(world, input, audio, dt);
    }
    if (input.consume(' ') || input.consume('Enter')) {
      if (world.state === 'title') { startGame(world); audio.blip(); }
      else if (world.state === 'paused') { world.state = 'playing'; }
    }
    if (input.consume('p') || input.consume('P')) {
      if (world.state === 'playing') world.state = 'paused';
      else if (world.state === 'paused') world.state = 'playing';
    }
    if (input.consume('m') || input.consume('M')) audio.toggleMute();
    if (input.consume('r') || input.consume('R')) {
      if (world.state === 'won' || world.state === 'over') {
        const best = world.best;
        world = createWorld(seed);
        world.best = best;
      }
    }
    if (input.mouse.clicked && world.state === 'title') {
      input.mouse.clicked = false;
      startGame(world);
      audio.blip();
    }
    render(ctx, world, input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__shotReady = true;
}
window.__world = world;
