// config.js — every tunable number for EMBERWAKE in one place.
// The day is short on purpose: gather by daylight, build before dusk,
// and be standing in firelight when the Ashwolves come out.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800, tile: 64 };

export const DAY_LENGTH_SECONDS = 105;   // one full day + night cycle
export const DAYLIGHT_FRACTION = 0.58;    // share of the cycle that is day / dusk
export const DAYS_TO_WIN = 7;

export const PLAYER = {
  radius: 16,
  walkSpeed: 168,
  runSpeed: 262,
  swingRange: 58,
  swingArcDamage: 34,
  swingCooldown: 0.38,
  gatherRange: 74,
  gatherTime: 0.55,
};

export const NEEDS = {
  healthMax: 100,
  hungerMax: 100,
  warmthMax: 100,
  hungerPerSecond: 100 / 150,   // an empty belly in about two and a half days of play
  warmthLossAtNight: 100 / 55,  // freezing in under a minute far from a fire
  warmthLossInRain: 100 / 95,
  warmthGainNearFire: 26,
  starveDamagePerSecond: 4.5,
  freezeDamagePerSecond: 3.5,
  regenPerSecond: 2.2,          // only while fed, warm and near a fire
};

export const RECIPES = [
  { id: 'campfire', key: '1', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Light, warmth, cooking' },
  { id: 'wall', key: '2', name: 'Palisade Wall', cost: { wood: 3 }, blurb: 'Blocks Ashwolves' },
  { id: 'snare', key: '3', name: 'Berry Snare', cost: { wood: 2, fiber: 2 }, blurb: 'Catches a rabbit by morning' },
  { id: 'spear', key: '4', name: 'Flint Spear', cost: { wood: 2, stone: 2, fiber: 1 }, blurb: 'Real damage, longer reach' },
];

export const FOODS = {
  berry: { hunger: 16, health: 2, name: 'Ashberries' },
  rawMeat: { hunger: 10, health: -4, name: 'Raw hare meat' },
  cookedMeat: { hunger: 42, health: 10, name: 'Fire-cooked meat' },
};

export const CREATURES = {
  hare: { health: 22, speed: 132, damage: 0 },
  boar: { health: 64, speed: 118, damage: 11 },
  ashwolf: { health: 52, speed: 148, damage: 13 },
};

export const WEATHER_KINDS = ['clear', 'clear', 'breezy', 'rain', 'clear', 'storm', 'clear'];
