// survival.js — the survivor: needs (health, hunger, warmth), the small
// inventory, eating and cooking, and the crafting / building recipes.
// The loop in one file: gather -> craft -> build -> eat -> last the night.

import { FOODS, NEEDS, RECIPES } from './config.js';
import { clamp } from './random.js';

export function createSurvivor(spawn) {
  return {
    x: spawn.x, y: spawn.y, facing: 0, moving: false, running: false,
    health: NEEDS.healthMax, hunger: 78, warmth: 92,
    swingTimer: 0, swingCooldown: 0, gatherTimer: 0, gatherNode: null,
    hurtFlash: 0, dead: false, hasSpear: false,
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 2, rawMeat: 0, cookedMeat: 0 },
    stats: { gathered: 0, built: 0, kills: 0, meals: 0 },
  };
}

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([item, n]) => (inventory[item] ?? 0) >= n);
}

export function payCost(inventory, cost) {
  for (const [item, n] of Object.entries(cost)) inventory[item] -= n;
}

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id) ?? null;
}

// One second of being alive. Warmth is the night stat: it drains in the
// dark and in rain, and only a campfire (or daylight) brings it back.
export function tickNeeds(survivor, dt, context) {
  const { isNight, raining, nearFire } = context;
  survivor.hunger = clamp(survivor.hunger - NEEDS.hungerPerSecond * dt * (survivor.running ? 1.5 : 1), 0, NEEDS.hungerMax);

  if (nearFire) survivor.warmth = clamp(survivor.warmth + NEEDS.warmthGainNearFire * dt, 0, NEEDS.warmthMax);
  else if (isNight) survivor.warmth = clamp(survivor.warmth - NEEDS.warmthLossAtNight * dt, 0, NEEDS.warmthMax);
  else if (raining) survivor.warmth = clamp(survivor.warmth - NEEDS.warmthLossInRain * dt, 0, NEEDS.warmthMax);
  else survivor.warmth = clamp(survivor.warmth + 4 * dt, 0, NEEDS.warmthMax);

  if (survivor.hunger <= 0) survivor.health -= NEEDS.starveDamagePerSecond * dt;
  if (survivor.warmth <= 0) survivor.health -= NEEDS.freezeDamagePerSecond * dt;
  if (survivor.hunger > 35 && survivor.warmth > 25 && nearFire) {
    survivor.health = clamp(survivor.health + NEEDS.regenPerSecond * dt, 0, NEEDS.healthMax);
  }
  survivor.health = clamp(survivor.health, 0, NEEDS.healthMax);
  if (survivor.health <= 0) survivor.dead = true;
}

export function eatFood(survivor, foodId) {
  const food = FOODS[foodId];
  if (!food || (survivor.inventory[foodId] ?? 0) <= 0) return null;
  survivor.inventory[foodId]--;
  survivor.hunger = clamp(survivor.hunger + food.hunger, 0, NEEDS.hungerMax);
  survivor.health = clamp(survivor.health + food.health, 0, NEEDS.healthMax);
  survivor.stats.meals++;
  return food;
}

// Raw meat becomes a cooked meal after a few seconds beside a campfire.
export function cookMeat(survivor) {
  if ((survivor.inventory.rawMeat ?? 0) <= 0) return false;
  survivor.inventory.rawMeat--;
  survivor.inventory.cookedMeat++;
  return true;
}

export function inventoryLines(inventory) {
  return [
    ['Wood', inventory.wood], ['Stone', inventory.stone], ['Fiber', inventory.fiber],
    ['Berries', inventory.berry], ['Raw meat', inventory.rawMeat], ['Cooked meat', inventory.cookedMeat],
  ];
}
