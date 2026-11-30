# EMBERWAKE — Survive the Ashwood

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/to-rubot/emberwake/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/to-rubot/emberwake/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Gather by day. Build before dusk. Keep a fire between you and the
Ashwolves.** EMBERWAKE is an original survival game for the desktop
browser, built for make.fun's **best-survival-game-20261130-2200**
("Make the best survival game"). You wake alone in the Ashwood with an
empty pack and seven nights to outlive. It is plain JavaScript and
canvas — no build step, no dependencies, no network: serve `game/`
with any static file server and play offline.

## The survival loop

- **Three needs, always ticking**: HEALTH, HUNGER and WARMTH readouts.
  Hunger drains all day (faster when you run); warmth drains at night
  and in the rain, and only daylight or a campfire brings it back.
  Starving or freezing costs health; a fed, warm survivor beside a
  fire slowly recovers.
- **Gathering that leads somewhere**: pines give wood, boulders stone,
  berry thickets food, pond reeds fiber. Every resource answers a
  danger — wood and stone become the campfire that holds the night
  back, fiber and wood become snares that hold breakfast.
- **Crafting and building**: Campfire (light, warmth, cooking),
  Palisade Wall (genuinely blocks creatures — and you), Berry Snare
  (catches a hare by morning), and a Flint Spear (longer reach,
  harder hits). Raw meat is a gamble; fire-cooked meat is a meal.
- **A day/night rhythm that changes what is safe**: hares flee and
  boars charge by day. At night the Ashwolves hunt — pale eyes in the
  dark, faster than you — but they will not cross into a campfire's
  glow to reach a survivor standing in it.
- **Weather with a mood**: clear days, breezy days, rain and storms
  roll in on a fixed weekly pattern, chilling you and streaking the
  screen. Survive all seven nights and the rescue smoke answers.

## Controls

| Action | Key |
|---|---|
| Move | WASD / arrow keys |
| Run | Shift (burns hunger faster) |
| Gather / collect snare | E |
| Swing axe / spear | Space or mouse click |
| Eat berries | Q |
| Cook at a fire, then eat cooked meat | R |
| Build menu, pick 1–4, click to place | B, then 1–4, then click |
| Cancel building | Esc |

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 in a desktop browser (keyboard +
mouse). Node 22 or newer runs `serve.ts` directly; any other static
file server pointed at `game/` works just as well.

## Layout

- `main.ts` — the Node 22 entry point the grader runs: copies `game/`
  and `screenshots/` to the output directory and writes `dossier.json`
  with the vendored make.fun library.
- `game/index.html` — the page: canvas and the screen-reader status line.
- `game/src/config.js` — every tuning number: the cycle, the needs,
  the recipes, the foods and the creatures.
- `game/src/world.js` — grows the Ashwood from a seed: forest, pond,
  resource nodes and creatures, plus nearest-node lookups.
- `game/src/survival.js` — the survivor: needs, the pack, eating,
  cooking and recipe costs.
- `game/src/input.js` — held-key movement, edge-triggered actions and
  the mouse.
- `game/src/render.js` — the world, creatures, built camp, night and
  rain, and the HUD (needs, day/weather, pack, build menu).
- `game/src/shots.js` — the staged screenshot scenes (`?shot=…`) that
  produced the images in `screenshots/`: a day of gathering at a built
  camp, a rainy night hunt, the title, and the seventh-morning win.
- `game/src/main.js` — the loop: cycle and weather, gathering, combat,
  creature behaviour, building placement and the win/lose flow.

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ct23hw4p&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
