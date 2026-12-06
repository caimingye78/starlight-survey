// Starlight Survey — boot and the main loop.
// Owns the canvas, the clock and the screen transitions; the world
// owns the rules, render owns the picture. ?shot= hands the loop a
// staged scene instead of live play (see shots.js).

import { VIEW } from './config.js';
import { createWorld, startGame, update } from './world.js';
import { render } from './render.js';
import { createInput, bindInput, clearEdgeTriggers } from './input.js';
import { createAudio, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const staged = stageShot(params);

const world = staged ? staged.world : createWorld(VIEW.width, VIEW.height, seed);
const input = createInput();
bindInput(input, canvas);
world.audio = createAudio();

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!staged) {
    if (input.mute) setMuted(world.audio, !world.audio.muted);
    if (input.restart && world.screen !== 'title') {
      const fresh = createWorld(VIEW.width, VIEW.height, world.seed);
      fresh.audio = world.audio;
      Object.assign(world, fresh);
      startGame(world);
    }
    if (world.screen === 'title' && input.start) {
      startGame(world);
    } else if (world.screen === 'playing' && input.pause) {
      world.screen = 'paused';
    } else if (world.screen === 'paused' && input.pause) {
      world.screen = 'playing';
    } else if (world.screen === 'over' && input.restart) {
      const fresh = createWorld(VIEW.width, VIEW.height, world.seed);
      fresh.audio = world.audio;
      Object.assign(world, fresh);
      startGame(world);
    }
    if (world.screen === 'playing') update(world, input, dt);
    world.time += dt;
  }

  render(ctx, world);
  clearEdgeTriggers(input);
  if (staged) {
    window.__shotReady = true;
  } else {
    requestAnimationFrame(frame);
  }
}

if (staged) {
  // One frozen frame, painted for the screenshot.
  render(ctx, world);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
