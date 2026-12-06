// Starlight Survey — the screenshot autopilot.
// Stages the ?shot= scenes from real play, so every screenshot is
// a render of the game's own code, never a mock-up.
//   ?shot=start&seed=1  title screen over the Reach
//   ?shot=play&seed=1   mid-survey: thrusting toward Thalassa, log filling
//   ?shot=scan&seed=1   a scan landing on a site, ring and progress visible
//   ?shot=end&seed=1    mission report after a full survey
// Each scene sets window.__shotReady once it has been painted.

import { createWorld, startGame, update } from './world.js';
import { SHIP } from './config.js';

function idleInput(w) {
  return {
    up: false, down: false, left: false, right: false,
    scan: false, pause: false, mute: false, restart: false, start: false,
    mouseX: 0, mouseY: 0, mouseClicked: false,
  };
}

// Steer the skiff at a target point with the same keys a player has.
function flyAt(w, tx, ty) {
  const s = w.ship;
  const input = idleInput(w);
  const dx = tx - s.x;
  const dy = ty - s.y;
  if (dx < -14) input.left = true;
  if (dx > 14) input.right = true;
  if (dy < -14) input.up = true;
  if (dy > 14) input.down = true;
  // brake hard when close, so the bot parks instead of orbiting
  const d = Math.hypot(dx, dy);
  const speed = Math.hypot(s.vx, s.vy);
  if (d < 120 && speed > 60) {
    input.left = s.vx > 0;
    input.right = s.vx < 0;
    input.up = s.vy > 0;
    input.down = s.vy < 0;
  }
  return input;
}

function nearestSitePos(w) {
  let best = null;
  let bd = Infinity;
  for (const p of w.planets) {
    for (const site of p.sites) {
      if (site.found) continue;
      const sx = p.x + Math.cos(site.bearing) * site.dist;
      const sy = p.y + Math.sin(site.bearing) * site.dist;
      const d = Math.hypot(sx - w.ship.x, sy - w.ship.y);
      if (d < bd) { bd = d; best = { x: sx, y: sy, site, planet: p }; }
    }
  }
  return best;
}

function runBot(w, seconds, stopWhen) {
  const dt = 1 / 60;
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    const target = nearestSitePos(w);
    const input = target ? flyAt(w, target.x, target.y) : idleInput(w);
    if (target && Math.hypot(target.x - w.ship.x, target.y - w.ship.y) < SHIP.scanRange * 0.8) {
      input.scan = true;
    }
    update(w, input, dt);
    if (stopWhen && stopWhen(w)) break;
    if (w.screen === 'over') break;
  }
}

export function stageShot(params) {
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? '1') || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const w = createWorld(width, height, seed);
  if (shot === 'start') {
    const dt = 1 / 60;
    for (let i = 0; i < 90; i++) update(w, idleInput(w), dt);
    w.screen = 'title';
    return { world: w, freeze: true };
  }
  if (shot === 'play') {
    startGame(w);
    // Fly until the frame is busy: a couple of sites charted, the log
    // showing finds, and the ship mid-thrust near a planet.
    runBot(w, 60, (world) => world.sitesFound >= 2 && world.score > 200);
    return { world: w, freeze: true };
  }
  if (shot === 'scan') {
    startGame(w);
    // Fly to the nearest site and hold the scan at ~60% so the ring,
    // the progress text and the site marker all read in one frame.
    runBot(w, 60, (world) => world.scan.site && world.scan.progress > 0.55);
    if (!w.scan.site) {
      // Fallback: park on the nearest site and scan by hand.
      const target = nearestSitePos(w);
      if (target) {
        w.ship.x = target.x - 40;
        w.ship.y = target.y;
        w.ship.vx = 0;
        w.ship.vy = 0;
        const dt = 1 / 60;
        for (let i = 0; i < 55; i++) {
          const input = idleInput(w);
          input.scan = true;
          update(w, input, dt);
        }
      }
    }
    return { world: w, freeze: true };
  }
  if (shot === 'end') {
    startGame(w);
    // Chart everything for real: the report then shows a full survey.
    runBot(w, 300, (world) => world.screen === 'over');
    if (w.screen !== 'over') {
      // The bot ran out of time: finish through the real clock.
      const dt = 1 / 60;
      let guard = 0;
      while (w.screen !== 'over' && guard < 60 * 320) {
        update(w, idleInput(w), dt);
        guard++;
      }
    }
    return { world: w, freeze: true };
  }
  return null;
}
