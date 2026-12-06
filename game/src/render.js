// Starfall Survey — all canvas drawing: the star map, the ship, the HUD,
// the discovery log, the minimap, and the title / pause / end screens.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(8,12,24,0.75)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) { roundRect(ctx, x + 2, y + 2, fw, h - 4, 4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 4);
  ctx.textAlign = 'left';
}

export function render(ctx, world, input) {
  const W = CONFIG.width;
  const H = CONFIG.height;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);

  // Camera follows the ship, clamped so the map edges stay in view.
  const camX = Math.max(-CONFIG.worldRadius, Math.min(CONFIG.worldRadius, world.ship.x)) - W / 2;
  const camY = Math.max(-CONFIG.worldRadius, Math.min(CONFIG.worldRadius, world.ship.y)) - H / 2;
  const shX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(-camX + shX, -camY + shY);

  // Parallax starfield.
  for (const s of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + s.tw);
    ctx.fillStyle = `rgba(220,230,255,${0.25 + 0.55 * tw})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The star Vela, glowing at the centre of the system.
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(0.35, 'rgba(255,170,60,0.45)');
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  // Orbit rings, faint, so the map reads at a glance.
  ctx.strokeStyle = 'rgba(140,170,255,0.14)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(0, 0, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Halo Gate home station.
  ctx.save();
  ctx.translate(world.station.x, world.station.y);
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#12344d';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HALO GATE', 0, -38);
  ctx.fillText('dock: fuel + repair', 0, 44);
  ctx.restore();

  // Anomalies: pulsing markers worth reaching.
  for (const a of world.anomalies) {
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3 + a.angle);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.strokeStyle = a.surveyed ? 'rgba(150,255,180,0.8)' : `rgba(255,214,90,${0.5 + 0.5 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = a.surveyed ? '#96ffb4' : '#ffd65a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.surveyed ? '✓' : '?', 0, 6);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(a.name, 0, -30);
    ctx.restore();
  }

  // Asteroids.
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5d534a';
  ctx.lineWidth = 1.5;
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.spin);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.radius * (0.8 + 0.25 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Planets.
  for (const p of world.planets) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const g = ctx.createRadialGradient(-p.radius * 0.35, -p.radius * 0.35, 2, 0, 0, p.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, p.color);
    g.addColorStop(1, '#0a0d18');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.surveyed ? 'rgba(150,255,180,0.9)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = p.surveyed ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.surveyed ? `✓ ${p.name}` : p.name, 0, -p.radius - 10);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#bcd0ff';
    ctx.fillText(p.surveyed ? p.resource : 'unsurveyed', 0, p.radius + 18);
    ctx.restore();
  }

  // Nav target marker.
  if (world.target) {
    ctx.strokeStyle = 'rgba(127,212,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(world.target.x, world.target.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(world.target.x - 20, world.target.y);
    ctx.lineTo(world.target.x + 20, world.target.y);
    ctx.moveTo(world.target.x, world.target.y - 20);
    ctx.lineTo(world.target.x, world.target.y + 20);
    ctx.stroke();
  }

  // Scan ring on the body being scanned.
  if (world.scanning) {
    const s = world.scanning;
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, (s.radius || 26) + 16, -Math.PI / 2, -Math.PI / 2 + world.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.round(world.scanProgress * 100)}%`, s.x, s.y - (s.radius || 26) - 26);
  }

  // The survey ship.
  const ship = world.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (world.flare) {
    ctx.fillStyle = 'rgba(255,180,60,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff9d45';
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-24 - Math.random() * 8, 0);
  ctx.lineTo(-14, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // ---- HUD (screen space) ----
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  roundRect(ctx, 12, 12, 300, 132, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('STARFALL SURVEY', 24, 36);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6e8';
  ctx.fillText('Vela Reach  ·  seed ' + world.seed, 24, 54);
  bar(ctx, 24, 62, 276, 20, world.fuel / CONFIG.fuelMax, '#f5a623', 'FUEL', Math.round(world.fuel) + '%');
  bar(ctx, 24, 88, 276, 20, world.hull / CONFIG.hullMax, '#4fc46a', 'HULL', Math.round(world.hull) + '%');
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}   BEST ${world.best}`, 24, 130);

  // Resources panel.
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  roundRect(ctx, 12, 152, 300, 108, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('RESOURCES', 24, 174);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd65a';
  ctx.fillText(`◆ Helium-3 / gas   ${world.helium}`, 24, 196);
  ctx.fillStyle = '#c9a7e8';
  ctx.fillText(`◆ Crystals         ${world.crystals}`, 24, 216);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText(`◆ Survey data      ${world.data}`, 24, 236);
  ctx.fillStyle = '#9fb6e8';
  ctx.fillText(`Planets ${world.surveyed}/6   Anomalies ${world.anomaliesFound}/3`, 24, 254);

  // Discovery log.
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  roundRect(ctx, 12, 452, 420, 256, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', 24, 474);
  ctx.font = '12.5px system-ui, sans-serif';
  world.log.slice(0, 7).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : '#a9bce0';
    const wrapped = wrapLine(ctx, line, 396);
    ctx.fillText(wrapped, 24, 496 + i * 28);
  });

  // Minimap.
  const mmX = W - 172;
  const mmY = 12;
  const mmS = 160;
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  roundRect(ctx, mmX, mmY, mmS, mmS, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(mmX, mmY, mmS, mmS);
  const toMap = (x, y) => [mmX + mmS / 2 + (x / CONFIG.worldRadius) * (mmS / 2 - 6), mmY + mmS / 2 + (y / CONFIG.worldRadius) * (mmS / 2 - 6)];
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(mmX + mmS / 2, mmY + mmS / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    const [mx, my] = toMap(p.x, p.y);
    ctx.fillStyle = p.surveyed ? '#4fc46a' : p.color;
    ctx.beginPath();
    ctx.arc(mx, my, p.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of world.anomalies) {
    const [mx, my] = toMap(a.x, a.y);
    ctx.fillStyle = a.surveyed ? '#4fc46a' : '#ffd65a';
    ctx.fillRect(mx - 2, my - 2, 4, 4);
  }
  const [sx, sy] = toMap(ship.x, ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fb6e8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('MAP — click to set course', mmX + 4, mmY + mmS + 14);

  // Centre message.
  if (world.messageTimer > 0 && world.message) {
    ctx.fillStyle = 'rgba(4,8,18,0.8)';
    const mw = ctx.measureText(world.message).width + 36;
    roundRect(ctx, W / 2 - mw / 2, 84, mw, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, 107);
    ctx.textAlign = 'left';
  }
  if (world.flare) {
    ctx.fillStyle = '#ffb43c';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☀ SOLAR FLARE — hold steady!', W / 2, 136);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#9fb6e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD / arrows: thrust   ·   Click: set course   ·   P: pause   ·   M: mute', 12, H - 14);

  // Red flash on damage.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,40,40,${world.flash * 0.25})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPaused(ctx, world);
  if (world.state === 'won') drawEnd(ctx, world, true);
  if (world.state === 'over') drawEnd(ctx, world, false);
}

function wrapLine(ctx, line, maxWidth) {
  if (ctx.measureText(line).width <= maxWidth) return line;
  let out = line;
  while (out.length > 4 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out + '…';
}

function panel(ctx, title) {
  const W = CONFIG.width;
  const H = CONFIG.height;
  ctx.fillStyle = 'rgba(2,4,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(8,14,30,0.95)';
  roundRect(ctx, W / 2 - 330, H / 2 - 210, 660, 420, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,212,255,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - 330, H / 2 - 210, 660, 420, 14);
  ctx.stroke();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, H / 2 - 158);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world) {
  panel(ctx, 'STARFALL SURVEY');
  const cx = CONFIG.width / 2;
  const cy = CONFIG.height / 2;
  ctx.fillStyle = '#9fb6e8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const lines = [
    'Chart the Vela Reach system in your survey ship.',
    'Fly to all six planets and scan them — hold close and let the scan ring finish.',
    'Hunt down at least two anomalies: a derelict, a comet, a whispering nebula.',
    'Thrust burns fuel. Dock at Halo Gate to refuel and patch your hull.',
    'Dodge the asteroid belt. Mind the solar flares. Log every discovery.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, cx, cy - 108 + i * 26));
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust      Click — set course      P — pause      M — mute', cx, cy + 48);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to launch', cx, cy + 96);
  ctx.fillStyle = '#9fb6e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Best score: ${world.best}`, cx, cy + 128);
  ctx.textAlign = 'left';
}

function drawPaused(ctx, world) {
  panel(ctx, 'PAUSED');
  const cx = CONFIG.width / 2;
  const cy = CONFIG.height / 2;
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The stars will wait. Press P or SPACE to resume.', cx, cy - 40);
  ctx.fillText(`Score ${world.score}  ·  Planets ${world.surveyed}/6  ·  Anomalies ${world.anomaliesFound}/3`, cx, cy + 4);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, won) {
  panel(ctx, won ? 'MISSION COMPLETE' : 'MISSION FAILED');
  const cx = CONFIG.width / 2;
  const cy = CONFIG.height / 2;
  ctx.fillStyle = won ? '#7dffb0' : '#ff8a7a';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'Every planet charted. The Vela Reach is yours.' : (world.message || 'The survey ends here.'), cx, cy - 96);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Final score: ${world.score}    Best: ${world.best}`, cx, cy - 56);
  ctx.fillText(`Planets surveyed ${world.surveyed}/6   ·   Anomalies ${world.anomaliesFound}/3`, cx, cy - 26);
  ctx.fillText(`Helium-3 / gas ${world.helium}   ·   Crystals ${world.crystals}   ·   Data ${world.data}`, cx, cy + 4);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', cx, cy + 64);
  ctx.textAlign = 'left';
}
