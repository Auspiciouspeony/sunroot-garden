# sunroot-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Auspiciouspeony/sunroot-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Auspiciouspeony/sunroot-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunroot Garden** — a gardening game. Grow a garden through Spring, Summer and Autumn: 21 days to earn 1500 coins from your harvests. Plant five crops that pay off on different schedules, keep the soil watered, brush off aphids, and time your planting so each crop ripens in its own season — in-season crops pay double. A scarecrow stands guard in the garden and aphids strike half as often while it does. Every day brings a new quest that pays bonus coins, and a planted seed sometimes sprouts golden — worth triple at harvest.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — keyboard and mouse, desktop Chrome. No build step, no network requests, no libraries: plain static files under `game/`.

## How to play

- **Plant:** pick a seed (keys 1–5 or click a seed card), click a bed. An empty card buys one seed if you can afford it.
- **Water:** press Q (or click the can) and click a bed. Dry soil stops growth; two dry days in a row wilts a crop.
- **Harvest:** ripe crops glow gold — click them to sell. A crop pays double in its own season.
- **End the day:** press N (or the End Day button) to grow crops, dry the soil and roll the weather. Rain waters every bed for free.
- **Pests:** aphids sometimes strike overnight — click the crop to brush them off before they eat its growth. The scarecrow halves the odds.
- **Quests:** a new quest every day (plant, water, harvest, earn, or a named crop) pays bonus coins when finished — check the quest board in the garden.
- **Golden crops:** a planted seed sometimes sprouts golden, glowing with a star — a golden harvest pays triple.
- **Harvest streak:** from the third harvest of the day on, every harvest pays +3 bonus coins.
- **Win:** earn 1500 coins by the end of day 21.

`?seed=N` replays a deterministic run; `?shot=cover|growth|harvest|title&seed=7` stages the four screenshots in `screenshots/`.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the game and the frame loop.
- `game/src/config.js` — crops, seasons, economy and tuning.
- `game/src/state.js` — the garden's rules: planting, watering, growth, pests, harvest, the shop, the day end.
- `game/src/render.js` — the frame: HUD, seed and harvest inventories, the season calendar, the raised beds.
- `game/src/plants.js` — one crop per plot, drawn recognisable at every stage: bulb, leafy head, feathery tops, vine, pumpkin.
- `game/src/scenery.js` — the garden around the beds: sky, pond, stone path, flower border, butterflies and the scarecrow.
- `game/src/dimensions.js` — the 1280×720 playfield size, shared by the renderer and the scenery.
- `game/src/input.js` — mouse and keyboard input.
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files).
- `game/src/random.js` — deterministic random numbers.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wa0stw5e&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
