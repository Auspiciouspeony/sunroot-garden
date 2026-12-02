# sunroot-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Auspiciouspeony/sunroot-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Auspiciouspeony/sunroot-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunroot Garden** — a gardening game. Grow a garden through Spring, Summer and Autumn: 21 days to earn 2200 coins from harvests and market orders. Four raised beds, 24 plots, seven crops that pay off on different schedules — keep the soil watered, feed slow crops with compost, brush off aphids, shoo away slugs, and time your planting so each crop ripens in its own season: in-season crops pay double, and the market orders pay 1.5× on top. A scarecrow stands guard in the garden and pests strike half as often while it does.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — keyboard and mouse, desktop Chrome. No build step, no network requests, no libraries: plain static files under `game/`.

## How to play

- **Plant:** pick a seed (keys 1–7 or click a seed card), click a bed. An empty card buys one seed if you can afford it.
- **Water:** press Q (or click the can) and click a bed. Dry soil stops growth; two dry days in a row wilts a crop. Rain waters every bed for free; storms soak them too, but may flatten a crop.
- **Compost:** press C to feed a growing crop — it grows twice as fast until harvest. A bag costs 8 coins.
- **Golden can:** 50 coins, waters three plots at once.
- **Harvest:** ripe crops glow gold — click them to sell. A crop pays double in its own season, and every harvest after the first in a day adds a streak bonus.
- **Market orders:** fill them from your harvest basket for 1.5× the sell price plus a bonus.
- **Pests:** aphids stop a crop growing, slugs eat ripe crops overnight — click the crop to clear them. The scarecrow halves the odds.
- **End the day:** press N (or the End Day button) to grow crops, dry the soil and roll the weather.
- **Win:** earn 2200 coins by the end of day 21.

`?seed=N` replays a deterministic run; `?shot=cover|growth|harvest|title&seed=7` stages the four screenshots in `screenshots/`.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the game and the frame loop.
- `game/src/config.js` — crops, seasons, economy, weather and pests: every number the rules use.
- `game/src/state.js` — the garden's rules: planting, watering, compost, harvest, the shop, the day end.
- `game/src/economy.js` — the market: orders, prices and the harvest combo.
- `game/src/weather.js` — the night: weather, rain, storms and pests.
- `game/src/layout.js` — the 1280×720 playfield geometry every rect comes from.
- `game/src/render.js` — the frame: HUD, seed shop, market orders, season calendar, harvest basket, the four beds.
- `game/src/plants.js` — one crop per plot, drawn recognisable at every stage: bulb, leafy head, berries, feathery tops, vine, corn cob, pumpkin.
- `game/src/scenery.js` — the garden around the beds: sky, pond, stone path, flowers, butterflies and the scarecrow.
- `game/src/particles.js` — harvest sparkles, water droplets, floating coin text, bees.
- `game/src/input.js` — mouse and keyboard input.
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files).
- `game/src/random.js` — deterministic random numbers.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wa0stw5e&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
