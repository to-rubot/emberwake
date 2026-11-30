// shots.js — staged scenes for the screenshots, and only for them.
// Opening the game with ?shot=play (or night, or end) builds a real run and
// arranges it mid-action, so every screenshot is an honest render of the
// game's own code: the same world, HUD, creatures and buildings as play.

import { createWorld, spawnCreature } from './world.js';
import { createSurvivor } from './survival.js';

export function readShotRequest() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(params.get('seed') ?? 7) || 7 };
}

// Give the staged survivor a pack that tells the survival story at a glance.
function stockPack(player, items) {
  Object.assign(player.inventory, items);
}

export function stageShotScene(shot, seed) {
  const world = createWorld(seed);
  const player = createSurvivor(world.spawn);
  const base = {
    world, player, day: 3, cycleTime: 22, weather: 'clear',
    message: '', buildMode: null, won: false,
  };

  if (shot === 'play') {
    // Mid-gather in daylight: axe raised on a pine, pack filling up, and a
    // camp already built nearby — fire, palisade and a snare with a hare.
    stockPack(player, { wood: 7, stone: 4, fiber: 3, berry: 5, rawMeat: 1, cookedMeat: 1 });
    player.hunger = 64; player.warmth = 88;
    // Keep the player in the home clearing and bring one of each resource
    // into frame, so the cover shot shows camp and gathering together.
    const pine = world.nodes.find((n) => n.kind === 'pine');
    if (pine) {
      pine.x = player.x + 58; pine.y = player.y - 14; pine.health = 2;
      player.facing = 0; player.gatherTimer = 0.6; player.gatherNode = pine;
    }
    const berryBush = world.nodes.find((n) => n.kind === 'berry');
    if (berryBush) { berryBush.x = player.x - 190; berryBush.y = player.y - 120; }
    const boulder = world.nodes.find((n) => n.kind === 'rock');
    if (boulder) { boulder.x = player.x + 230; boulder.y = player.y + 130; }
    world.buildings.push(
      { kind: 'campfire', x: world.spawn.x + 92, y: world.spawn.y + 64 },
      { kind: 'wall', x: world.spawn.x + 148, y: world.spawn.y + 6 },
      { kind: 'wall', x: world.spawn.x + 148, y: world.spawn.y + 52 },
      { kind: 'snare', x: world.spawn.x - 118, y: world.spawn.y + 96, ready: true },
    );
    world.creatures.push(spawnCreature('hare', player.x + 210, player.y + 90));
    world.creatures.at(-1).health = 22;
    base.message = 'Gathered wood +1';
    return { ...base, screen: 'game' };
  }

  if (shot === 'night') {
    // Night two energy: firelight, a palisade at your back, hunger dropping,
    // and an Ashwolf stepping out of the dark straight ahead.
    stockPack(player, { wood: 2, stone: 1, fiber: 0, berry: 1, rawMeat: 2, cookedMeat: 1 });
    player.health = 71; player.hunger = 38; player.warmth = 57; player.hasSpear = true;
    player.swingTimer = 0.2; player.facing = 0;
    base.cycleTime = 86; base.day = 4; base.weather = 'rain';
    world.buildings.push(
      { kind: 'campfire', x: player.x - 74, y: player.y + 30 },
      { kind: 'wall', x: player.x - 128, y: player.y - 22 },
      { kind: 'wall', x: player.x - 128, y: player.y + 24 },
      { kind: 'wall', x: player.x - 128, y: player.y + 70 },
    );
    const wolf = spawnCreature('ashwolf', player.x + 196, player.y - 26, true);
    wolf.health = 52;
    world.creatures.push(wolf);
    base.message = 'Night 4 — the Ashwolves are hunting';
    return { ...base, screen: 'game' };
  }

  if (shot === 'end') {
    stockPack(player, { wood: 9, stone: 6, fiber: 4, berry: 3, rawMeat: 0, cookedMeat: 2 });
    player.stats = { gathered: 86, built: 11, kills: 9, meals: 14 };
    base.day = 7; base.won = true;
    return { ...base, screen: 'end' };
  }

  // 'start' and anything unknown: the title screen.
  return { ...base, screen: 'title' };
}
