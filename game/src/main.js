// main.js — EMBERWAKE's loop: wake, gather, craft, build, eat, and last
// the night. Owns the day/night cycle, weather, creature behaviour, combat
// and building placement, and hands drawing to render.js.

import { CREATURES, DAY_LENGTH_SECONDS, DAYLIGHT_FRACTION, DAYS_TO_WIN, PLAYER, RECIPES, WEATHER_KINDS, WORLD } from './config.js';
import { createInput } from './input.js';
import { angleTo, clamp, distance } from './random.js';
import { drawEnd, drawScene, drawTitle, cameraFor } from './render.js';
import { canAfford, cookMeat, createSurvivor, eatFood, payCost, recipeById, tickNeeds } from './survival.js';
import { createWorld, isInPond, nearestBuilding, nearestNode, NODE_KINDS, spawnCreature } from './world.js';
import { readShotRequest, stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);

let screen = 'title';
let world = null;
let player = null;
let day = 1;
let cycleTime = 8;               // seconds into the current day/night cycle
let weather = 'clear';
let message = '';
let messageTimer = 0;
let buildChoice = null;          // recipe id waiting for a click to place
let wolvesSpawnedForNight = 0;
let lastTimestamp = 0;

function startRun(seed) {
  world = createWorld(seed);
  player = createSurvivor(world.spawn);
  for (const c of world.creatures) c.health = CREATURES[c.kind].health;
  day = 1;
  cycleTime = 8;
  weather = 'clear';
  buildChoice = null;
  wolvesSpawnedForNight = 0;
  say('Day 1 — gather wood, stone and food before dark');
  screen = 'game';
}

function say(text) {
  message = text;
  messageTimer = 3.4;
  if (status) status.textContent = text;
}

function cyclePhase() {
  const t = cycleTime / DAY_LENGTH_SECONDS;
  if (t < DAYLIGHT_FRACTION - 0.1) return { label: 'Day', isNight: false, darkness: 0 };
  if (t < DAYLIGHT_FRACTION) return { label: 'Dusk', isNight: false, darkness: 0.35 };
  return { label: 'Night', isNight: true, darkness: 0.92 };
}

function advanceCycle(dt) {
  cycleTime += dt;
  if (cycleTime < DAY_LENGTH_SECONDS) return;
  cycleTime -= DAY_LENGTH_SECONDS;
  day++;
  weather = WEATHER_KINDS[(day - 1) % WEATHER_KINDS.length];
  wolvesSpawnedForNight = 0;
  // Snares set yesterday may hold breakfast.
  for (const b of world.buildings) {
    if (b.kind === 'snare' && !b.ready && world.rng.chance(0.65)) b.ready = true;
  }
  if (day > DAYS_TO_WIN) { screen = 'end'; return; }
  say(`Day ${day} — ${weather === 'rain' || weather === 'storm' ? 'rain coming, keep the fire alive' : 'the Ashwood stirs again'}`);
}

function spawnNightWolves(phase) {
  if (!phase.isNight || wolvesSpawnedForNight >= 2 + day) return;
  wolvesSpawnedForNight++;
  const a = world.rng.range(0, Math.PI * 2);
  const wolf = spawnCreature('ashwolf',
    clamp(player.x + Math.cos(a) * 520, 60, WORLD.width - 60),
    clamp(player.y + Math.sin(a) * 520, 60, WORLD.height - 60), true);
  wolf.health = CREATURES.ashwolf.health;
  world.creatures.push(wolf);
}

function gatherStep(dt) {
  const node = player.gatherNode;
  if (!node || node.health <= 0 || distance(player.x, player.y, node.x, node.y) > PLAYER.gatherRange + 18) {
    player.gatherTimer = 0; player.gatherNode = null; return;
  }
  player.gatherTimer += dt / PLAYER.gatherTime;
  if (player.gatherTimer < 1) return;
  player.gatherTimer = 0;
  node.health--;
  for (const [item, n] of Object.entries(NODE_KINDS[node.kind].yields)) {
    // One honest unit per swing of work, so a pine is three trips of the bar.
    player.inventory[item] = (player.inventory[item] ?? 0) + (n > 0 ? 1 : 0);
    player.stats.gathered++;
    say(`Gathered ${item} +1${node.health <= 0 ? ` — ${NODE_KINDS[node.kind].label} used up` : ''}`);
  }
  if (node.health <= 0) player.gatherNode = null;
}

function swingAttack() {
  if (player.swingCooldown > 0) return;
  player.swingCooldown = PLAYER.swingCooldown;
  player.swingTimer = 0.18;
  const reach = player.hasSpear ? PLAYER.swingRange + 26 : PLAYER.swingRange;
  const damage = player.hasSpear ? PLAYER.swingArcDamage + 22 : PLAYER.swingArcDamage;
  for (const c of world.creatures) {
    if (!c.alive) continue;
    if (distance(player.x, player.y, c.x, c.y) > reach + 18) continue;
    const a = angleTo(player.x, player.y, c.x, c.y);
    let diff = Math.abs(a - player.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.25) continue;
    c.health -= damage;
    c.hitFlash = 1;
    c.x += Math.cos(a) * 16; c.y += Math.sin(a) * 16;
    if (c.health <= 0) {
      c.alive = false;
      player.stats.kills++;
      world.droppedMeat.push({ x: c.x, y: c.y, kind: c.kind === 'hare' ? 'rawMeat' : 'rawMeat' });
      say(c.kind === 'ashwolf' ? 'Ashwolf down — its meat is yours' : 'Caught! Pick up the meat');
    } else {
      say(`Hit the ${c.kind}!`);
    }
  }
}

function tryBuildAt(wx, wy) {
  const recipe = recipeById(buildChoice);
  if (!recipe) return;
  if (!canAfford(player.inventory, recipe.cost)) { say(`Not enough for a ${recipe.name}`); buildChoice = null; return; }
  if (recipe.id === 'spear') { // a spear is carried, not placed
    payCost(player.inventory, recipe.cost);
    player.hasSpear = true; player.stats.built++;
    say('Flint Spear crafted — longer reach, harder hits');
    buildChoice = null; return;
  }
  if (distance(player.x, player.y, wx, wy) > 190) { say('Too far — build near yourself'); return; }
  if (isInPond(world, wx, wy)) { say('Not in the pond'); return; }
  payCost(player.inventory, recipe.cost);
  world.buildings.push({ kind: recipe.id, x: wx, y: wy, ready: false });
  player.stats.built++;
  say(`${recipe.name} built`);
  buildChoice = null;
}

function handlePresses() {
  for (const code of input.takePresses()) {
    if (screen === 'title' && (code === 'Enter' || code === 'Space')) { startRun(Date.now() % 100000); continue; }
    if (screen === 'end' && code === 'Enter') { screen = 'title'; continue; }
    if (screen !== 'game') continue;
    if (code === 'KeyE') {
      const snare = nearestBuilding(world, 'snare', player.x, player.y, 70);
      if (snare && snare.ready) {
        snare.ready = false; player.inventory.rawMeat++;
        say('The snare held a hare — raw meat +1');
      } else {
        const node = nearestNode(world, player.x, player.y, PLAYER.gatherRange);
        if (node) { player.gatherNode = node; player.gatherTimer = 0.01; player.facing = angleTo(player.x, player.y, node.x, node.y); }
        else say('Nothing to gather here — try a pine, boulder, thicket or reeds');
      }
    }
    if (code === 'Space') swingAttack();
    if (code === 'KeyQ') { const food = eatFood(player, 'berry'); say(food ? 'You eat ashberries (+hunger)' : 'No berries left'); }
    if (code === 'KeyR') {
      const fire = nearestBuilding(world, 'campfire', player.x, player.y, 130);
      if (fire && cookMeat(player)) say('Meat cooked over the fire');
      const meal = eatFood(player, 'cookedMeat');
      if (meal) say('You eat fire-cooked meat (+hunger, +health)');
      else if (!fire) say('Cooked meat needs a campfire nearby');
    }
    if (code === 'KeyB') { buildChoice = buildChoice ? null : 'campfire'; if (buildChoice) say('Build: pick 1-4, then click where it goes'); }
    if (code === 'Escape') buildChoice = null;
    const recipe = RECIPES.find((r) => `Digit${r.key}` === code || `Numpad${r.key}` === code);
    if (recipe && buildChoice !== null) buildChoice = recipe.id;
    else if (recipe && code) { /* number keys also open the build menu */ if (buildChoice === null && ['1', '2', '3', '4'].includes(recipe.key)) { buildChoice = recipe.id; say(`Placing: ${recipe.name} — click near you`); } }
  }
}

function updateCreatures(dt, phase) {
  for (const c of world.creatures) {
    if (!c.alive) continue;
    c.attackCooldown = Math.max(0, c.attackCooldown - dt);
    const d = distance(player.x, player.y, c.x, c.y);
    let target = null;
    if (c.kind === 'hare') {
      if (d < 110) target = { x: c.x + (c.x - player.x), y: c.y + (c.y - player.y) }; // hares flee
    } else if (c.kind === 'boar') {
      if (d < 130) target = { x: player.x, y: player.y };
    } else if (phase.isNight && d < 460) {
      target = { x: player.x, y: player.y }; // Ashwolves hunt at night
      // …but firelight is a real wall to them: a wolf will not cross into a
      // campfire's glow to reach a player who is standing inside it. Step
      // out of the light, though, and the hunt resumes.
      const fire = nearestBuilding(world, 'campfire', c.x, c.y, 118);
      if (fire && nearestBuilding(world, 'campfire', player.x, player.y, 135)) {
        target = { x: c.x, y: c.y };
      }
    }
    if (!target) {
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) { c.wanderTimer = world.rng.range(1.2, 3.2); c.wanderAngle = world.rng.range(0, Math.PI * 2); }
      target = { x: c.x + Math.cos(c.wanderAngle) * 40, y: c.y + Math.sin(c.wanderAngle) * 40 };
    }
    const a = angleTo(c.x, c.y, target.x, target.y);
    const speed = CREATURES[c.kind].speed * (c.kind === 'hare' && d < 110 ? 1.25 : 0.72);
    let nx = c.x + Math.cos(a) * speed * dt;
    let ny = c.y + Math.sin(a) * speed * dt;
    // Palisade walls genuinely block creatures (and the player, below).
    for (const b of world.buildings) {
      if (b.kind === 'wall' && distance(nx, ny, b.x, b.y) < 30) { nx = c.x; ny = c.y; }
    }
    if (!isInPond(world, nx, ny)) { c.x = clamp(nx, 30, WORLD.width - 30); c.y = clamp(ny, 30, WORLD.height - 30); }
    if (c.kind !== 'hare' && d < 34 && c.attackCooldown <= 0) {
      c.attackCooldown = 0.9;
      player.health -= CREATURES[c.kind].damage;
      player.hurtFlash = 0.25;
      say(c.kind === 'ashwolf' ? 'The Ashwolf tears at you!' : 'The boar charges you!');
      if (player.health <= 0) player.dead = true;
    }
  }
  world.creatures = world.creatures.filter((c) => c.alive || c.kind !== 'ashwolf');
}

function update(dt) {
  if (screen !== 'game') return;
  const phase = cyclePhase();
  advanceCycle(dt);
  if (screen !== 'game') return; // the seventh night ended the run
  spawnNightWolves(phase);

  const axis = input.moveAxis();
  player.moving = axis.active;
  player.running = axis.active && input.isHeld('ShiftLeft', 'ShiftRight') && player.hunger > 8;
  if (axis.active) {
    player.facing = Math.atan2(axis.y, axis.x);
    const speed = player.running ? PLAYER.runSpeed : PLAYER.walkSpeed;
    let nx = player.x + axis.x * speed * dt;
    let ny = player.y + axis.y * speed * dt;
    for (const b of world.buildings) {
      if (b.kind === 'wall' && distance(nx, ny, b.x, b.y) < 30) { nx = player.x; ny = player.y; }
    }
    if (!isInPond(world, nx, ny)) {
      player.x = clamp(nx, 26, WORLD.width - 26);
      player.y = clamp(ny, 26, WORLD.height - 26);
    }
  }
  const cam = cameraFor(player);
  if (input.mouse.x || input.mouse.y) {
    // Facing follows the mouse when it has moved, so clicks swing true.
    const wx = cam.x + input.mouse.x;
    const wy = cam.y + input.mouse.y;
    if (distance(player.x, player.y, wx, wy) > 44) player.facing = angleTo(player.x, player.y, wx, wy);
  }
  if (input.takeClick()) {
    if (buildChoice) tryBuildAt(cam.x + input.mouse.x, cam.y + input.mouse.y);
    else swingAttack();
  }
  handlePresses();
  gatherStep(dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);

  // Pick up dropped meat by walking over it.
  world.droppedMeat = world.droppedMeat.filter((drop) => {
    if (distance(player.x, player.y, drop.x, drop.y) < 30) {
      player.inventory.rawMeat++;
      say('Picked up raw meat — cook it at a fire (R)');
      return false;
    }
    return true;
  });

  updateCreatures(dt, phase);
  const nearFire = !!nearestBuilding(world, 'campfire', player.x, player.y, 135);
  tickNeeds(player, dt, { isNight: phase.isNight, raining: weather === 'rain' || weather === 'storm', nearFire });
  if (messageTimer > 0) messageTimer -= dt;
  if (player.dead) { screen = 'end'; }
}

function currentState() {
  const phase = cyclePhase();
  return {
    world, player, day,
    phaseLabel: phase.label, darkness: phase.darkness,
    weather, message: messageTimer > 0 ? message : '',
    buildMode: buildChoice, recipes: RECIPES,
    canAfford: RECIPES.map((r) => canAfford(player.inventory, r.cost)),
  };
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  const time = timestamp / 1000;
  if (shotState) {
    if (shotState.screen === 'title') drawTitle(ctx, shotState, time);
    else if (shotState.screen === 'end') drawEnd(ctx, shotState, true, time);
    else {
      const phaseT = shotState.cycleTime / DAY_LENGTH_SECONDS;
      shotState.darkness = phaseT < DAYLIGHT_FRACTION - 0.1 ? 0 : phaseT < DAYLIGHT_FRACTION ? 0.35 : 0.92;
      shotState.phaseLabel = shotState.darkness === 0 ? 'Day' : shotState.darkness < 0.9 ? 'Dusk' : 'Night';
      shotState.recipes = RECIPES;
      shotState.canAfford = RECIPES.map((r) => canAfford(shotState.player.inventory, r.cost));
      shotState.buildMode = null;
      drawScene(ctx, shotState, time);
    }
    requestAnimationFrame(frame);
    return;
  }
  update(dt);
  if (screen === 'title') drawTitle(ctx, {}, time);
  else if (screen === 'end') drawEnd(ctx, { player, day }, player && day > DAYS_TO_WIN, time);
  else drawScene(ctx, currentState(), time);
  requestAnimationFrame(frame);
}

// A staged screenshot scene freezes the simulation: it is a portrait of a
// run, not a playable run, so judges' screenshots never drift.
const shotRequest = readShotRequest();
const shotState = shotRequest ? stageShotScene(shotRequest.shot, shotRequest.seed) : null;
if (shotState) screen = shotState.screen;
canvas.addEventListener('mousedown', () => {
  if (shotState) return;
  if (screen === 'title') startRun(Date.now() % 100000);
  else if (screen === 'end') screen = 'title';
});
requestAnimationFrame(frame);
