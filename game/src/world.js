// Starlight Survey — the world: generation, flight, scanning, and
// the mission clock. One update() step moves everything: the skiff's
// thrust and drift, the planets on their orbits, the survey scan,
// fuel, hull, days, and the discovery log.

import { WORLD, SHIP, MISSION, PLANETS, SITE_KINDS, RANKS } from './config.js';
import { mulberry32, pick, range } from './random.js';
import {
  soundScanTick, soundDiscovered, soundDocked, soundHit, soundAlarm, setThrustHum,
} from './audio.js';

export function createWorld(width, height, seed) {
  const random = mulberry32(seed);
  const planets = PLANETS.map((def, i) => {
    const angle = random() * Math.PI * 2;
    const sites = [];
    const siteCount = [1, 1, 2, 1, 2, 1][i]; // 8 sites in all: the outer worlds hide two each
    for (let s = 0; s < siteCount; s++) {
      const kind = pick(random, SITE_KINDS);
      sites.push({
        id: `P${i + 1}S${s + 1}`,
        kind: kind.kind,
        label: kind.label,
        points: kind.points,
        blurb: kind.blurb,
        // fixed bearing off the planet, so the site rides its orbit
        bearing: random() * Math.PI * 2,
        dist: def.size + 26,
        found: false,
      });
    }
    return {
      ...def,
      angle,
      x: WORLD.starX + Math.cos(angle) * def.orbit,
      y: WORLD.starY + Math.sin(angle) * def.orbit,
      sites,
    };
  });

  // The refuelling station parks in a slow orbit of its own, midway out.
  const station = {
    name: 'Relay Station Halcyon',
    orbit: 640,
    angle: random() * Math.PI * 2,
    speed: 0.009,
    x: 0, y: 0,
  };

  // An asteroid belt between Kargath and Ilyria, and a few strays.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const a = random() * Math.PI * 2;
    const r = range(random, 760, 940);
    asteroids.push({
      x: WORLD.starX + Math.cos(a) * r,
      y: WORLD.starY + Math.sin(a) * r,
      vx: range(random, -14, 14),
      vy: range(random, -14, 14),
      radius: range(random, 9, 22),
      spin: range(random, -0.6, 0.6),
      rot: random() * Math.PI * 2,
    });
  }

  // Background stars, fixed to the world so the map reads as a place.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: range(random, 0.6, 2.1),
      tw: random() * Math.PI * 2,
    });
  }

  return {
    width, height, seed,
    screen: 'title', // title | playing | paused | over
    time: 0,
    day: 1,
    dayFrac: 0,
    score: 0,
    sitesFound: 0,
    sitesTotal: planets.reduce((n, p) => n + p.sites.length, 0),
    ship: {
      x: WORLD.starX + 380, y: WORLD.starY - 380,
      vx: 0, vy: 0, angle: -Math.PI / 4,
      fuel: MISSION.fuelMax, hull: MISSION.hullMax,
      invuln: 0, thrusting: false,
    },
    planets, station, asteroids, stars,
    scan: { site: null, progress: 0, pulse: 0 },
    log: [],
    endReason: '',
    endRank: '',
    flash: 0, // red vignette timer after a hit
    docked: false,
    alarmAt: 0,
    audio: null,
  };
}

export function startGame(world) {
  world.screen = 'playing';
  world.time = 0;
  world.day = 1;
  world.dayFrac = 0;
  world.score = 0;
  world.sitesFound = 0;
  world.log = [];
  world.endReason = '';
  world.endRank = '';
  world.ship.fuel = MISSION.fuelMax;
  world.ship.hull = MISSION.hullMax;
  world.ship.x = WORLD.starX + 380;
  world.ship.y = WORLD.starY - 380;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.invuln = 0;
  for (const p of world.planets) for (const s of p.sites) s.found = false;
  addLog(world, 'Survey launched. 60 days, 8 sites, one skiff.');
  addLog(world, 'Thrust with WASD. Hold E near a site to scan it.');
}

export function addLog(world, text) {
  world.log.push({ day: world.day, text });
  if (world.log.length > 6) world.log.shift();
}

function nearestUnfoundSite(world) {
  const s = world.ship;
  let best = null;
  let bd = Infinity;
  for (const p of world.planets) {
    for (const site of p.sites) {
      if (site.found) continue;
      const sx = p.x + Math.cos(site.bearing) * site.dist;
      const sy = p.y + Math.sin(site.bearing) * site.dist;
      const d = Math.hypot(sx - s.x, sy - s.y);
      if (d < bd) { bd = d; best = { site, planet: p, x: sx, y: sy, d }; }
    }
  }
  return best;
}

function finishRun(world, reason) {
  world.screen = 'over';
  world.endReason = reason;
  const surveyBonus = world.sitesFound === world.sitesTotal ? 400 : 0;
  const speedBonus = Math.max(0, (MISSION.days - world.day)) * 10;
  const bonus = surveyBonus + speedBonus;
  world.score += bonus;
  const rank = RANKS.find((r) => world.score >= r.min);
  world.endRank = rank ? rank.title : 'Drifter';
  if (bonus > 0) addLog(world, `All sites charted — survey bonus +${bonus}.`);
  addLog(world, `Mission over: ${reason}`);
  setThrustHum(world.audio, false);
}

export function update(world, input, dt) {
  if (world.screen === 'title' || world.screen === 'over') return;
  if (world.screen === 'paused') return;
  const s = world.ship;
  world.time += dt;

  // --- mission clock: a day passes every few seconds of flight ---
  world.dayFrac += dt / MISSION.secondsPerDay;
  if (world.dayFrac >= 1) {
    world.dayFrac -= 1;
    world.day += 1;
    if (world.day > MISSION.days) {
      finishRun(world, 'Day 60 — the survey window closed.');
      return;
    }
  }

  // --- planets and station drift on their orbits ---
  for (const p of world.planets) {
    p.angle += p.speed * dt;
    p.x = WORLD.starX + Math.cos(p.angle) * p.orbit;
    p.y = WORLD.starY + Math.sin(p.angle) * p.orbit;
  }
  const st = world.station;
  st.angle += st.speed * dt;
  st.x = WORLD.starX + Math.cos(st.angle) * st.orbit;
  st.y = WORLD.starY + Math.sin(st.angle) * st.orbit;

  // --- asteroids drift and spin ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 0) a.x += WORLD.width;
    if (a.x > WORLD.width) a.x -= WORLD.width;
    if (a.y < 0) a.y += WORLD.height;
    if (a.y > WORLD.height) a.y -= WORLD.height;
  }

  // --- thrust: accelerate, drag, clamp; fuel is the price of speed ---
  const thrusting = (input.up || input.down || input.left || input.right) && s.fuel > 0;
  s.thrusting = thrusting;
  if (thrusting) {
    if (input.up) s.vy -= SHIP.thrust * dt;
    if (input.down) s.vy += SHIP.thrust * dt;
    if (input.left) s.vx -= SHIP.thrust * dt;
    if (input.right) s.vx += SHIP.thrust * dt;
    s.fuel = Math.max(0, s.fuel - MISSION.fuelDrainPerSecond * dt);
  } else {
    s.fuel = Math.max(0, s.fuel - MISSION.fuelIdleDrain * dt);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  s.vx *= drag;
  s.vy *= drag;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx = (s.vx / speed) * SHIP.maxSpeed;
    s.vy = (s.vy / speed) * SHIP.maxSpeed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(20, Math.min(WORLD.width - 20, s.x));
  s.y = Math.max(20, Math.min(WORLD.height - 20, s.y));
  if (speed > 40) s.angle = Math.atan2(s.vy, s.vx);
  if (s.invuln > 0) s.invuln -= dt;
  if (world.flash > 0) world.flash -= dt;
  setThrustHum(world.audio, thrusting);

  // --- the star cooks anything that flies too close ---
  const dStar = Math.hypot(s.x - WORLD.starX, s.y - WORLD.starY);
  if (dStar < WORLD.starHeatRadius) {
    s.hull -= MISSION.heatDamagePerSecond * dt;
    if (world.time - world.alarmAt > 2) {
      world.alarmAt = world.time;
      soundAlarm(world.audio);
    }
  }

  // --- asteroids: a hit costs hull and knocks the skiff off course ---
  if (s.invuln <= 0) {
    for (const a of world.asteroids) {
      const d = Math.hypot(a.x - s.x, a.y - s.y);
      if (d < a.radius + SHIP.radius) {
        s.hull -= MISSION.asteroidHit;
        s.invuln = 1.2;
        world.flash = 0.5;
        const push = Math.atan2(s.y - a.y, s.x - a.x);
        s.vx += Math.cos(push) * 220;
        s.vy += Math.sin(push) * 220;
        soundHit(world.audio);
        addLog(world, `Hull strike in the belt — ${MISSION.asteroidHit}% hull lost.`);
        break;
      }
    }
  }

  // --- docking at Halcyon refuels; the station is the only fuel out here ---
  const dStation = Math.hypot(st.x - s.x, st.y - s.y);
  const wasDocked = world.docked;
  world.docked = dStation < MISSION.dockRange;
  if (world.docked && s.fuel < MISSION.fuelMax) {
    s.fuel = Math.min(MISSION.fuelMax, s.fuel + MISSION.refuelRate * dt);
    if (!wasDocked) {
      soundDocked(world.audio);
      addLog(world, 'Docked at Relay Station Halcyon — refuelling.');
    }
  }

  // --- scanning: hold E near an unfound site; the pulse answers ---
  const near = nearestUnfoundSite(world);
  const scan = world.scan;
  if (near && near.d < SHIP.scanRange && (input.scan || input.mouseClicked)) {
    if (scan.site !== near.site) {
      scan.site = near.site;
      scan.progress = 0;
    }
    scan.progress += dt / SHIP.scanTime;
    scan.pulse += dt;
    if (Math.floor(scan.pulse * 6) !== Math.floor((scan.pulse - dt) * 6)) soundScanTick(world.audio);
    if (scan.progress >= 1) {
      near.site.found = true;
      world.sitesFound += 1;
      world.score += near.site.points;
      soundDiscovered(world.audio);
      addLog(world, `${near.planet.name} — ${near.site.label} (+${near.site.points}). ${near.site.blurb}.`);
      scan.site = null;
      scan.progress = 0;
      if (world.sitesFound === world.sitesTotal) {
        finishRun(world, 'Every site charted. The Reach is mapped.');
        return;
      }
    }
  } else {
    scan.site = null;
    scan.progress = 0;
  }

  // --- running out of fuel or hull ends the survey ---
  if (s.fuel <= 0) {
    finishRun(world, 'Fuel exhausted — the skiff drifts, dark and silent.');
    return;
  }
  if (s.hull <= 0) {
    s.hull = 0;
    finishRun(world, 'Hull breach — Kestrel is lost to the Reach.');
  }
}
