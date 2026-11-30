// world.js — grows the Ashwood for one run: pine forest, boulders, berry
// thickets, a pond, and the creatures that live here. Everything is placed
// with the seeded generator, away from the clearing where the player wakes.

import { WORLD } from './config.js';
import { createRandom, distance } from './random.js';

export const NODE_KINDS = {
  pine: { yields: { wood: 3 }, health: 3, label: 'Pine' },
  rock: { yields: { stone: 3 }, health: 3, label: 'Boulder' },
  berry: { yields: { berry: 2 }, health: 1, label: 'Berry thicket' },
  reeds: { yields: { fiber: 2 }, health: 1, label: 'Pond reeds' },
};

export function createWorld(seed) {
  const rng = createRandom(seed);
  const spawn = { x: WORLD.width / 2, y: WORLD.height / 2 };
  const nodes = [];
  const clearOfSpawn = (x, y, r) => distance(x, y, spawn.x, spawn.y) > r;

  const scatter = (kind, count, minGap) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = rng.range(70, WORLD.width - 70);
      const y = rng.range(70, WORLD.height - 70);
      if (!clearOfSpawn(x, y, 170)) continue;
      if (nodes.some((n) => distance(x, y, n.x, n.y) < minGap)) continue;
      nodes.push({
        id: `${kind}-${placed}`, kind, x, y,
        health: NODE_KINDS[kind].health, maxHealth: NODE_KINDS[kind].health,
        sway: rng.range(0, Math.PI * 2), scale: rng.range(0.85, 1.2),
      });
      placed++;
    }
  };

  scatter('pine', 120, 54);
  scatter('rock', 46, 80);
  scatter('berry', 34, 90);
  // The pond sits south-west of the clearing; reeds ring its shore.
  const pond = { x: spawn.x - 520, y: spawn.y + 330, radius: 150 };
  for (let i = 0; i < 16; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = pond.radius + rng.range(6, 42);
    nodes.push({
      id: `reeds-${i}`, kind: 'reeds',
      x: pond.x + Math.cos(a) * r, y: pond.y + Math.sin(a) * r,
      health: 1, maxHealth: 1, sway: rng.range(0, Math.PI * 2), scale: rng.range(0.85, 1.15),
    });
  }

  const creatures = [];
  const addCreature = (kind, count, nightOnly) => {
    for (let i = 0; i < count; i++) {
      const x = rng.range(120, WORLD.width - 120);
      const y = rng.range(120, WORLD.height - 120);
      if (clearOfSpawn(x, y, 260)) {
        creatures.push(spawnCreature(kind, x, y, nightOnly));
      }
    }
  };
  addCreature('hare', 14, false);
  addCreature('boar', 6, false);

  return {
    seed, spawn, pond, nodes, creatures,
    buildings: [],          // campfires, walls and snares the player builds
    droppedMeat: [],        // meat waiting to be picked up
    rng,
  };
}

export function spawnCreature(kind, x, y, nightOnly = false) {
  return {
    kind, x, y, nightOnly,
    health: 1, // set from CREATURES by the simulation when it spawns
    homeX: x, homeY: y,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 0, hitFlash: 0, attackCooldown: 0, alive: true,
  };
}

export function nearestNode(world, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const node of world.nodes) {
    if (node.health <= 0) continue;
    const d = distance(x, y, node.x, node.y);
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}

export function nearestBuilding(world, kind, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const b of world.buildings) {
    if (b.kind !== kind) continue;
    const d = distance(x, y, b.x, b.y);
    if (d < bestDist) { best = b; bestDist = d; }
  }
  return best;
}

export function isInPond(world, x, y) {
  return distance(x, y, world.pond.x, world.pond.y) < world.pond.radius - 8;
}
