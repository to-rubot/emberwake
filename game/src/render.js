// render.js — draws the Ashwood, its creatures, the survivor, the built
// camp, the night itself, and the HUD (health / hunger / warmth, day and
// weather, the small inventory, and the build menu). Canvas only, no assets.

import { VIEW } from './config.js';
import { clamp } from './random.js';
import { inventoryLines } from './survival.js';

export function cameraFor(player) {
  return {
    x: clamp(player.x - VIEW.width / 2, 0, 2600 - VIEW.width),
    y: clamp(player.y - VIEW.height / 2, 0, 1800 - VIEW.height),
  };
}

function drawWorld(ctx, world, cam, time) {
  ctx.fillStyle = '#3d5a34';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Meadow patches give the ground a hand-made, patchy feel.
  ctx.fillStyle = '#46643a';
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % 2600) - cam.x;
    const py = ((i * 613) % 1800) - cam.y;
    if (px > -160 && px < VIEW.width + 160 && py > -120 && py < VIEW.height + 120) {
      ctx.beginPath(); ctx.ellipse(px, py, 130, 62, i, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The pond.
  const pondX = world.pond.x - cam.x;
  const pondY = world.pond.y - cam.y;
  ctx.fillStyle = '#31556b';
  ctx.beginPath(); ctx.ellipse(pondX, pondY, world.pond.radius, world.pond.radius * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(190,225,240,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(pondX, pondY, world.pond.radius - 12, (world.pond.radius - 12) * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawNode(ctx, node, cam, time) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  if (x < -90 || x > VIEW.width + 90 || y < -110 || y > VIEW.height + 90 || node.health <= 0) return;
  const sway = Math.sin(time * 1.4 + node.sway) * 2.2;
  if (node.kind === 'pine') {
    ctx.fillStyle = '#4a3826'; ctx.fillRect(x - 5, y - 6, 10, 18);
    ctx.fillStyle = '#24482a';
    for (let tier = 0; tier < 3; tier++) {
      const w = (44 - tier * 10) * node.scale;
      const ty = y - 8 - tier * 22;
      ctx.beginPath(); ctx.moveTo(x + sway * (tier + 1) * 0.4, ty - 30); ctx.lineTo(x - w, ty + 8); ctx.lineTo(x + w, ty + 8); ctx.closePath(); ctx.fill();
    }
  } else if (node.kind === 'rock') {
    ctx.fillStyle = '#7d838a';
    ctx.beginPath(); ctx.ellipse(x, y, 30 * node.scale, 21 * node.scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa1a8';
    ctx.beginPath(); ctx.ellipse(x - 8, y - 6, 15 * node.scale, 9 * node.scale, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (node.kind === 'berry') {
    ctx.fillStyle = '#2c5230';
    ctx.beginPath(); ctx.ellipse(x, y, 30, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c94f6d';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.4) * 17, y + Math.sin(i * 2.4) * 11, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (node.kind === 'reeds') {
    ctx.strokeStyle = '#6f9a52'; ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 7, y + 8);
      ctx.quadraticCurveTo(x + i * 7 + sway, y - 14, x + i * 7 + sway * 1.6, y - 30); ctx.stroke();
    }
  }
  if (node.health < node.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 20, y - 58, 40, 6);
    ctx.fillStyle = '#e8c85a'; ctx.fillRect(x - 20, y - 58, 40 * (node.health / node.maxHealth), 6);
  }
}

function drawBuilding(ctx, b, cam, time) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
  if (b.kind === 'campfire') {
    ctx.fillStyle = '#5b4632';
    ctx.beginPath(); ctx.ellipse(x, y + 8, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3c2c1e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 18, y + 10); ctx.lineTo(x + 16, y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 18, y + 10); ctx.lineTo(x - 16, y - 2); ctx.stroke();
    const flicker = 1 + Math.sin(time * 11 + b.x) * 0.16;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.ellipse(x, y - 10 * flicker, 11 * flicker, 18 * flicker, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.ellipse(x, y - 6, 6, 10 * flicker, 0, 0, Math.PI * 2); ctx.fill();
  } else if (b.kind === 'wall') {
    ctx.fillStyle = '#6d5136';
    for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 15 - 6, y - 26, 12, 46);
    ctx.fillStyle = '#82643f'; ctx.fillRect(x - 26, y - 12, 52, 8);
  } else if (b.kind === 'snare') {
    ctx.strokeStyle = '#a8875a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + 12, y - 34); ctx.stroke();
    if (b.ready) { ctx.fillStyle = '#d8cfc0'; ctx.beginPath(); ctx.ellipse(x, y, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawCreature(ctx, c, cam, time) {
  if (!c.alive) return;
  const x = c.x - cam.x;
  const y = c.y - cam.y;
  if (x < -70 || x > VIEW.width + 70 || y < -70 || y > VIEW.height + 70) return;
  const bob = Math.sin(time * 9 + c.x) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 13, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (c.kind === 'hare') {
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#cfc4b2';
    ctx.beginPath(); ctx.ellipse(x, y + bob * 0.4, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + 6, y - 18 + bob * 0.4, 4, 13); ctx.fillRect(x + 12, y - 18 + bob * 0.4, 4, 13);
  } else if (c.kind === 'boar') {
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#5d4a3a';
    ctx.beginPath(); ctx.ellipse(x, y, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.moveTo(x + 20, y + 4); ctx.lineTo(x + 29, y - 3); ctx.lineTo(x + 22, y - 6); ctx.closePath(); ctx.fill();
  } else { // ashwolf — pale eyes first, then the dark shape
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#23242c';
    ctx.beginPath(); ctx.ellipse(x, y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14, y - 12); ctx.lineTo(x + 20, y - 24); ctx.lineTo(x + 24, y - 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(x + 19, y - 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (c.hitFlash > 0) c.hitFlash -= 0.03;
}

function drawPlayer(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const step = p.moving ? Math.sin(time * 11) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 17, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hurtFlash > 0 ? '#ff6b5e' : '#8a4b2a'; // legs
  ctx.fillRect(x - 10, y + 6 + step, 8, 13); ctx.fillRect(x + 3, y + 6 - step, 8, 13);
  ctx.fillStyle = '#c96f35'; // ember-orange coat
  ctx.beginPath(); ctx.ellipse(x, y - 4, 15, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c39a'; // head
  ctx.beginPath(); ctx.arc(x, y - 25, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31456b'; // cap
  ctx.beginPath(); ctx.arc(x, y - 28, 9, Math.PI, Math.PI * 2); ctx.fill();
  if (p.swingTimer > 0) { // the swing arc reads instantly
    ctx.strokeStyle = p.hasSpear ? '#dfe6ea' : '#b9c0c7';
    ctx.lineWidth = 4;
    const a = p.facing;
    ctx.beginPath(); ctx.arc(x, y, p.hasSpear ? 46 : 36, a - 0.9, a + 0.7); ctx.stroke();
  }
  if (p.gatherTimer > 0) {
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 6, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.gatherTimer)); ctx.stroke();
  }
}

function bar(ctx, x, y, w, label, value, colour) {
  ctx.fillStyle = 'rgba(10,14,10,0.72)'; ctx.fillRect(x - 4, y - 4, w + 8, 24);
  ctx.fillStyle = '#e8e2d2'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 11);
  ctx.fillStyle = '#2a2d26'; ctx.fillRect(x + 58, y, w, 15);
  ctx.fillStyle = colour; ctx.fillRect(x + 58, y, w * clamp(value, 0, 100) / 100, 15);
}

export function drawScene(ctx, state, time) {
  const { world, player } = state;
  const cam = cameraFor(player);
  drawWorld(ctx, world, cam, time);
  for (const node of world.nodes) drawNode(ctx, node, cam, time);
  for (const b of world.buildings) drawBuilding(ctx, b, cam, time);
  for (const drop of world.droppedMeat) {
    ctx.fillStyle = '#b8563f';
    ctx.beginPath(); ctx.ellipse(drop.x - cam.x, drop.y - cam.y, 10, 7, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const c of world.creatures) drawCreature(ctx, c, cam, time);
  drawPlayer(ctx, player, cam, time);
  drawNightAndWeather(ctx, state, cam, time);
  drawHud(ctx, state, time);
}

function drawNightAndWeather(ctx, state, cam, time) {
  const { darkness, world, player, weather } = state;
  if (darkness > 0.02) {
    ctx.fillStyle = `rgba(8,10,26,${(darkness * 0.82).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Firelight and the player's small lantern glow back through the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of world.buildings) {
      if (b.kind !== 'campfire') continue;
      const x = b.x - cam.x; const y = b.y - cam.y;
      const g = ctx.createRadialGradient(x, y, 6, x, y, 150);
      g.addColorStop(0, `rgba(255,166,66,${0.34 * darkness})`); g.addColorStop(1, 'rgba(255,166,66,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 150, 0, Math.PI * 2); ctx.fill();
    }
    const px = player.x - cam.x; const py = player.y - cam.y;
    const g2 = ctx.createRadialGradient(px, py, 4, px, py, 92);
    g2.addColorStop(0, `rgba(255,214,140,${0.20 * darkness})`); g2.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(px, py, 92, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (weather === 'rain' || weather === 'storm') {
    ctx.strokeStyle = 'rgba(180,205,230,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 173 + time * 620) % VIEW.width;
      const y = (i * 269 + time * 880) % VIEW.height;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 18);
    }
    ctx.stroke();
  }
}

function drawHud(ctx, state, time) {
  const { player, day, phaseLabel, weather, message, buildMode } = state;
  bar(ctx, 18, 16, 170, 'HEALTH', player.health, '#d9534f');
  bar(ctx, 18, 46, 170, 'HUNGER', player.hunger, '#e8a13c');
  bar(ctx, 18, 76, 170, 'WARMTH', player.warmth, '#5aa7d9');
  ctx.fillStyle = 'rgba(10,14,10,0.72)'; ctx.fillRect(1020, 12, 242, 64);
  ctx.fillStyle = '#f2ead6'; ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`DAY ${day} — ${phaseLabel}`, 1141, 40);
  ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = '#c9d4bd';
  ctx.fillText(`Weather: ${weather}${player.hasSpear ? '  •  Flint Spear' : ''}`, 1141, 63);
  // Inventory — the small pack, bottom left.
  const lines = inventoryLines(player.inventory);
  ctx.fillStyle = 'rgba(10,14,10,0.72)'; ctx.fillRect(14, VIEW.height - 118, 252, 104);
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'left';
  ctx.fillText('PACK', 26, VIEW.height - 94);
  ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = '#e8e2d2';
  lines.forEach(([name, n], i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    ctx.fillText(`${name}: ${n}`, 26 + col * 122, VIEW.height - 70 + row * 22);
  });
  // Build menu — bottom right, affordable recipes glow.
  ctx.fillStyle = 'rgba(10,14,10,0.72)'; ctx.fillRect(918, VIEW.height - 118, 348, 104);
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(buildMode ? 'BUILD: click to place • B / Esc to cancel' : 'BUILD MENU  (press B)', 932, VIEW.height - 94);
  ctx.font = '12.5px system-ui, sans-serif';
  state.recipes.forEach((r, i) => {
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' ');
    ctx.fillStyle = state.canAfford[i] ? '#bfe3a8' : '#8d9284';
    ctx.fillText(`${r.key} ${r.name} — ${cost}`, 932, VIEW.height - 70 + i * 17);
  });
  if (message) {
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,14,10,0.66)';
    const w = ctx.measureText(message).width + 36;
    ctx.fillRect(VIEW.width / 2 - w / 2, 112, w, 36);
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(message, VIEW.width / 2, 137);
  }
  ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(240,238,220,0.85)'; ctx.textAlign = 'center';
  ctx.fillText('WASD move • Shift run • E gather • Space / Click swing • Q eat berries • R cook & eat meat • B build', VIEW.width / 2, VIEW.height - 10);
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = '#1d2b22'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#2c4a30';
  for (let i = 0; i < 22; i++) {
    const x = (i * 173) % VIEW.width;
    ctx.beginPath(); ctx.moveTo(x, VIEW.height); ctx.lineTo(x + 34, VIEW.height - 210 - (i % 5) * 36); ctx.lineTo(x + 68, VIEW.height); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.arc(VIEW.width / 2, 468, 34 + Math.sin(time * 3) * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(VIEW.width / 2, 468, 19, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText('EMBERWAKE', VIEW.width / 2, 190);
  ctx.fillStyle = '#e8e2d2'; ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Survive seven nights in the Ashwood', VIEW.width / 2, 238);
  ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#c9d4bd';
  ctx.fillText('Gather by day. Build before dusk. Eat, stay warm,', VIEW.width / 2, 292);
  ctx.fillText('and keep a fire between you and the Ashwolves.', VIEW.width / 2, 320);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to wake up', VIEW.width / 2, 560);
  ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#aebba4';
  ctx.fillText('WASD move • E gather • Space swing • Q berries • R cook & eat • B build (1-4, click to place)', VIEW.width / 2, 596);
}

export function drawEnd(ctx, state, won, time) {
  ctx.fillStyle = won ? '#20381f' : '#2b1d1d'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe9a8' : '#ff9a8a'; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(won ? 'YOU OUTLIVED THE ASHWOOD' : 'THE ASHWOOD KEEPS YOU', VIEW.width / 2, 220);
  ctx.fillStyle = '#e8e2d2'; ctx.font = '21px system-ui, sans-serif';
  const s = state.player.stats;
  ctx.fillText(won ? 'Seven nights survived. The rescue smoke answers at dawn.' : `You fell on day ${state.day}. The fire went out behind you.`, VIEW.width / 2, 276);
  ctx.font = '19px system-ui, sans-serif'; ctx.fillStyle = '#c9d4bd';
  ctx.fillText(`Days survived: ${won ? 7 : state.day - 1}   •   Gathered: ${s.gathered}   •   Built: ${s.built}`, VIEW.width / 2, 348);
  ctx.fillText(`Creatures felled: ${s.kills}   •   Meals eaten: ${s.meals}`, VIEW.width / 2, 384);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to try again', VIEW.width / 2, 480);
}
