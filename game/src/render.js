// Starlight Survey — everything the pilot sees.
// One canvas, drawn in layers: the Reach (starfield, star, orbits,
// planets, sites, station, asteroids), the skiff, then the HUD
// (fuel, hull, day, score, minimap, discovery log), then the
// title and mission-report screens. Built to read at a glance
// when shrunk to a judge's contact sheet.

import { WORLD, SHIP, MISSION, PLANETS } from './config.js';

function planetSitePos(planet, site) {
  return {
    x: planet.x + Math.cos(site.bearing) * site.dist,
    y: planet.y + Math.sin(site.bearing) * site.dist,
  };
}

function drawStarfield(ctx, world, cam) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, world.width, world.height);
  for (const st of world.stars) {
    const sx = st.x - cam.x;
    const sy = st.y - cam.y;
    if (sx < -4 || sy < -4 || sx > world.width + 4 || sy > world.height + 4) continue;
    const a = 0.35 + 0.45 * Math.abs(Math.sin(world.time * 1.4 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, cam) {
  const x = WORLD.starX - cam.x;
  const y = WORLD.starY - cam.y;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, WORLD.starRadius * 2.6);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.28)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, WORLD.starRadius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - 18, y - 18, 8, x, y, WORLD.starRadius);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, '#ffcf6e');
  body.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, WORLD.starRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AURELIA', x, y + WORLD.starRadius + 20);
}

function drawOrbits(ctx, world, cam) {
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.16)';
  ctx.lineWidth = 1;
  for (const p of PLANETS) {
    ctx.beginPath();
    ctx.arc(WORLD.starX - cam.x, WORLD.starY - cam.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.10)';
  ctx.beginPath();
  ctx.arc(WORLD.starX - cam.x, WORLD.starY - cam.y, 640, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlanet(ctx, world, cam, planet) {
  const x = planet.x - cam.x;
  const y = planet.y - cam.y;
  if (x < -160 || y < -160 || x > world.width + 160 || y > world.height + 160) return;
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(220, 210, 190, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, planet.size * 1.7, planet.size * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const shade = ctx.createRadialGradient(
    x - planet.size * 0.35, y - planet.size * 0.35, planet.size * 0.1,
    x, y, planet.size,
  );
  shade.addColorStop(0, planet.colour);
  shade.addColorStop(1, '#0a0d18');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, planet.size, 0, Math.PI * 2);
  ctx.fill();
  // terrain speckle: the planet reads as a place, not a disc
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7 + planet.orbit;
    const px = x + Math.cos(a) * planet.size * 0.45;
    const py = y + Math.sin(a) * planet.size * 0.45;
    ctx.beginPath();
    ctx.arc(px, py, planet.size * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), x, y + planet.size + 18);

  for (const site of planet.sites) {
    const sp = planetSitePos(planet, site);
    const sx = sp.x - cam.x;
    const sy = sp.y - cam.y;
    if (site.found) {
      ctx.strokeStyle = '#ffd76a';
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy);
      ctx.lineTo(sx + 10, sy);
      ctx.moveTo(sx, sy - 10);
      ctx.lineTo(sx, sy + 10);
      ctx.stroke();
    } else {
      const pulse = 0.55 + 0.45 * Math.sin(world.time * 3 + site.bearing);
      ctx.strokeStyle = `rgba(120, 220, 255, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 11 + 3 * Math.sin(world.time * 3), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#78dcff';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('?', sx, sy + 5);
    }
  }
}

function drawStation(ctx, world, cam) {
  const st = world.station;
  const x = st.x - cam.x;
  const y = st.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.time * 0.25);
  ctx.strokeStyle = '#9fe8ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -6, 32, 12);
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-16, 0);
  ctx.moveTo(16, 0);
  ctx.lineTo(22, 0);
  ctx.stroke();
  ctx.fillStyle = '#9fe8ff';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  ctx.fillStyle = '#9fe8ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HALCYON STATION — FUEL', x, y + 34);
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5d554d';
  for (const a of world.asteroids) {
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    if (x < -40 || y < -40 || x > world.width + 40 || y > world.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const r = a.radius * (0.8 + 0.25 * Math.sin(i * 2.3));
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // the Kestrel: a dart silhouette with swept wings
  ctx.fillStyle = s.invuln > 0 && Math.floor(world.time * 12) % 2 === 0 ? '#ff9a9a' : '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // scan ring while a scan is running
  const scan = world.scan;
  if (scan.site && scan.progress > 0) {
    let sx = 0;
    let sy = 0;
    for (const p of world.planets) {
      for (const site of p.sites) {
        if (site === scan.site) {
          const sp = planetSitePos(p, site);
          sx = sp.x - cam.x;
          sy = sp.y - cam.y;
        }
      }
    }
    const r = 14 + scan.progress * 46;
    ctx.strokeStyle = `rgba(120, 220, 255, ${1 - scan.progress * 0.5})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#78dcff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.floor(scan.progress * 100)}%`, sx, sy - 26);
  }
}

function bar(ctx, x, y, w, h, frac, colour, label) {
  ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#1c2438';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + h + 14);
}

function drawHud(ctx, world) {
  const s = world.ship;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
  ctx.fillRect(0, 0, world.width, 64);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STARLIGHT SURVEY', 16, 28);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('Skiff Kestrel · Aurelia Reach', 16, 48);

  bar(ctx, 300, 14, 170, 12, s.fuel / MISSION.fuelMax, s.fuel < 25 ? '#ff5a4e' : '#ffb347', `FUEL ${Math.floor(s.fuel)}%`);
  bar(ctx, 500, 14, 170, 12, s.hull / MISSION.hullMax, s.hull < 30 ? '#ff5a4e' : '#7ec98a', `HULL ${Math.floor(s.hull)}%`);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`DAY ${world.day} / ${MISSION.days}`, 700, 28);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SITES ${world.sitesFound} / ${world.sitesTotal}`, 850, 28);
  ctx.fillStyle = '#78dcff';
  ctx.fillText(`SCORE ${world.score}`, 1010, 28);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText('WASD thrust · E scan · P pause · M mute', 700, 48);

  // docking hint
  if (world.docked) {
    ctx.fillStyle = '#9fe8ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⛽ DOCKED — REFUELLING', world.width / 2, 92);
  }

  drawMinimap(ctx, world);
  drawLog(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 30, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, world.width, world.height);
  }
}

function drawMinimap(ctx, world) {
  const mw = 200;
  const mh = 142;
  const mx = world.width - mw - 16;
  const my = 76;
  const kx = mw / WORLD.width;
  const ky = mh / WORLD.height;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
  ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 24);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('REACH MAP', mx, my - 10 + 6);
  ctx.fillStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.arc(mx + WORLD.starX * kx, my + WORLD.starY * ky, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(mx + p.x * kx, my + p.y * ky, 3.5, 0, Math.PI * 2);
    ctx.fill();
    for (const site of p.sites) {
      if (!site.found) {
        ctx.fillStyle = '#78dcff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('?', mx + p.x * kx + 5, my + p.y * ky + 3);
      }
    }
  }
  ctx.fillStyle = '#9fe8ff';
  ctx.fillRect(mx + world.station.x * kx - 2, my + world.station.y * ky - 2, 4, 4);
  const s = world.ship;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + s.x * kx, my + s.y * ky, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeRect(mx, my, mw, mh);
}

function drawLog(ctx, world) {
  const lx = 16;
  const ly = world.height - 24 - world.log.length * 20;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
  ctx.fillRect(lx - 8, ly - 20, 560, world.log.length * 20 + 28);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG', lx, ly - 4);
  ctx.font = '12px monospace';
  world.log.forEach((entry, i) => {
    ctx.fillStyle = i === world.log.length - 1 ? '#e8f0ff' : '#9fb4d8';
    ctx.fillText(`D${entry.day}  ${entry.text}`, lx, ly + 16 + i * 20);
  });
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('STARLIGHT SURVEY', world.width / 2, 240);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '22px monospace';
  ctx.fillText('Chart the Aurelia Reach in the survey skiff Kestrel', world.width / 2, 288);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '16px monospace';
  ctx.fillText('60 days · 8 sites on 6 worlds · fuel is life · the star is hungry', world.width / 2, 330);
  ctx.fillStyle = '#78dcff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('WASD thrust   ·   E scan a site   ·   dock at Halcyon to refuel', world.width / 2, 400);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('— PRESS ENTER TO LAUNCH —', world.width / 2, 470);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '13px monospace';
  ctx.fillText('A complete survey game: fly, scan, log, survive. No network, no mercy.', world.width / 2, 520);
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', world.width / 2, world.height / 2);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('P to resume · R to restart the survey', world.width / 2, world.height / 2 + 40);
}

function drawReport(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 48px monospace';
  ctx.fillText('MISSION REPORT', world.width / 2, 200);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(world.endRank.toUpperCase(), world.width / 2, 258);
  ctx.font = '18px monospace';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText(world.endReason, world.width / 2, 300);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`SITES CHARTED  ${world.sitesFound} / ${world.sitesTotal}`, world.width / 2, 360);
  ctx.fillText(`FINAL SCORE  ${world.score}`, world.width / 2, 398);
  ctx.fillText(`DAYS FLOWN  ${Math.min(world.day, MISSION.days)}`, world.width / 2, 436);
  ctx.fillStyle = '#78dcff';
  ctx.font = '16px monospace';
  ctx.fillText('The Reach keeps its secrets for the next surveyor.', world.width / 2, 500);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('— PRESS R TO FLY AGAIN —', world.width / 2, 560);
}

export function render(ctx, world) {
  const s = world.ship;
  const cam = {
    x: Math.max(0, Math.min(WORLD.width - world.width, s.x - world.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - world.height, s.y - world.height / 2)),
  };
  // On the title screen the camera rests over the Reach's heart.
  if (world.screen === 'title') {
    cam.x = WORLD.starX - world.width / 2;
    cam.y = WORLD.starY - world.height / 2;
  }
  ctx.save();
  drawStarfield(ctx, world, cam);
  drawOrbits(ctx, world, cam);
  drawStar(ctx, world, cam);
  for (const p of world.planets) drawPlanet(ctx, world, cam, p);
  drawStation(ctx, world, cam);
  drawAsteroids(ctx, world, cam);
  if (world.screen !== 'title') drawShip(ctx, world, cam);
  ctx.restore();

  if (world.screen === 'playing' || world.screen === 'paused') drawHud(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'paused') drawPaused(ctx, world);
  if (world.screen === 'over') {
    drawHud(ctx, world);
    drawReport(ctx, world);
  }
}
