// Sunroot Garden — the garden's state and rules: planting, watering,
// growth, pests, harvest, the shop, the day end and the season.
// One clear job: pure game logic, no drawing and no input. Every function
// returns a short message for the toast line, or null when nothing happened.
import {
  BEDS, CROPS, CROP_ORDER, GOAL_COINS, GROW_MOISTURE, MOISTURE_DECAY,
  PEST_CHANCE, PLOTS_PER_BED, RAIN_CHANCE, RAIN_MOISTURE, SEASONS,
  SCARECROW_PEST_FACTOR, SEASON_BONUS, START_COINS, START_SEEDS, TOTAL_DAYS, WATER_PER_CAN,
  WILT_DAYS,
} from './config.js';
import { chance, mulberry32 } from './random.js';

export function seasonOf(day) {
  return SEASONS.find((s) => s.days.includes(day)) ?? SEASONS[SEASONS.length - 1];
}

export function seasonBonusCrop(seasonId) {
  return CROP_ORDER.filter((id) => CROPS[id].season === seasonId);
}

export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  return crop.sellPrice * (crop.season === seasonOf(day).id ? SEASON_BONUS : 1);
}

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 30, dryDays: 0, pests: false, wilted: false };
}

export function newGame(seed) {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push(plots);
  }
  return {
    seed,
    rand: mulberry32(seed),
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned from harvests, ever (the win goal counts this)
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    beds,
    selectedSeed: 'radish',
    tool: 'seed', // 'seed' | 'can' | 'shovel'
    scarecrow: true, // stands in the garden; aphids strike half as often
    weather: 'sunny', // 'sunny' | 'rain'
    lastRain: false,
    message: 'Pick a seed, click a bed to plant it.',
    over: false,
    won: false,
    best: 0,
  };
}

export function plotAt(game, bed, plot) {
  return game.beds[bed][plot];
}

// Plant the selected seed in an empty plot. Buys the seed first when the
// player holds none (if they can afford it).
export function plant(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.crop) return cell.wilted ? 'That crop wilted — shovel it out first.' : 'Something already grows here.';
  const id = game.selectedSeed;
  if (game.seeds[id] <= 0) {
    if (game.coins < CROPS[id].seedCost) return `No ${CROPS[id].name} seeds — and only ${game.coins} coins.`;
    game.coins -= CROPS[id].seedCost;
    game.seeds[id] += 1;
  }
  game.seeds[id] -= 1;
  cell.crop = id;
  cell.growth = 0;
  cell.pests = false;
  cell.wilted = false;
  cell.dryDays = 0;
  game.plantedCount += 1;
  return `${CROPS[id].name} planted. Keep it watered!`;
}

export function water(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.moisture >= 100) return 'This soil is soaked already.';
  cell.moisture = Math.min(100, cell.moisture + WATER_PER_CAN);
  cell.dryDays = 0;
  game.wateredCount += 1;
  return cell.crop ? `Watered the ${CROPS[cell.crop].name}.` : 'Watered the soil.';
}

export function clearPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop && cell.moisture < 100) return 'Nothing to clear here.';
  const was = cell.crop ? CROPS[cell.crop].name : null;
  cell.crop = null;
  cell.growth = 0;
  cell.pests = false;
  cell.wilted = false;
  cell.dryDays = 0;
  return was ? `Cleared the ${was}.` : 'Soil turned over.';
}

export function clearPests(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.pests) return null;
  cell.pests = false;
  return 'Aphids brushed off — crop saved!';
}

export function isRipe(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  return !!cell.crop && !cell.wilted && cell.growth >= CROPS[cell.crop].growDays;
}

export function harvest(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop) return 'Nothing to harvest here.';
  if (cell.wilted) return 'It wilted — shovel it out.';
  if (!isRipe(game, bed, plot)) {
    return `${CROPS[cell.crop].name} is still growing (${cell.growth}/${CROPS[cell.crop].growDays} days).`;
  }
  const id = cell.crop;
  const price = sellPrice(id, game.day);
  const bonus = CROPS[id].season === seasonOf(game.day).id;
  game.coins += price;
  game.earned += price;
  game.harvest[id] += 1;
  game.harvestedCount += 1;
  cell.crop = null;
  cell.growth = 0;
  cell.pests = false;
  cell.dryDays = 0;
  return `Harvested ${CROPS[id].name} for ${price} coins${bonus ? ' — season bonus!' : '.'}`;
}

export function buySeed(game, id) {
  const crop = CROPS[id];
  if (game.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  game.coins -= crop.seedCost;
  game.seeds[id] += 1;
  game.selectedSeed = id;
  game.tool = 'seed';
  return `${crop.name} seed bought — click a bed to plant it.`;
}

// Click behaviour: ripe crops harvest on click whatever tool is held;
// infested crops get cleared on click; otherwise the held tool applies.
export function clickPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.pests && cell.crop) return clearPests(game, bed, plot);
  if (isRipe(game, bed, plot)) return harvest(game, bed, plot);
  if (game.tool === 'can') return water(game, bed, plot);
  if (game.tool === 'shovel') return clearPlot(game, bed, plot);
  return plant(game, bed, plot);
}

// End the day: crops grow where the soil stayed wet, soil dries, weather
// rolls, pests may arrive, and the season may turn. Returns the day report.
export function endDay(game) {
  if (game.over) return 'The season is over.';
  const report = [];
  let grew = 0;
  let wilted = 0;
  for (const bed of game.beds) {
    for (const cell of bed) {
      if (!cell.crop) {
        cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
        continue;
      }
      if (cell.wilted) continue;
      if (cell.moisture >= GROW_MOISTURE && !cell.pests) {
        cell.growth += 1;
        grew += 1;
      } else if (cell.moisture < GROW_MOISTURE) {
        cell.dryDays += 1;
        if (cell.dryDays >= WILT_DAYS) {
          cell.wilted = true;
          wilted += 1;
        }
      }
      cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
    }
  }
  // Weather for the new day.
  game.lastRain = chance(game.rand, RAIN_CHANCE);
  game.weather = game.lastRain ? 'rain' : 'sunny';
  if (game.lastRain) {
    for (const bed of game.beds) {
      for (const cell of bed) cell.moisture = Math.min(100, cell.moisture + RAIN_MOISTURE);
    }
    report.push('Rain fell overnight — every bed is watered.');
  }
  // Pests arrive on a random growing crop; the scarecrow halves the odds.
  if (chance(game.rand, PEST_CHANCE * (game.scarecrow ? SCARECROW_PEST_FACTOR : 1))) {
    const growing = [];
    game.beds.forEach((bed, b) => bed.forEach((cell, p) => {
      if (cell.crop && !cell.wilted && !cell.pests) growing.push([b, p]);
    }));
    if (growing.length > 0) {
      const [b, p] = growing[Math.floor(game.rand() * growing.length)];
      game.beds[b][p].pests = true;
      report.push(`Aphids on a ${CROPS[game.beds[b][p].crop].name}! Click it to brush them off.`);
    }
  }
  if (grew > 0) report.push(`${grew} crop${grew > 1 ? 's' : ''} grew.`);
  if (wilted > 0) report.push(`${wilted} crop${wilted > 1 ? 's' : ''} wilted from thirst — shovel them out.`);
  game.day += 1;
  if (game.day > TOTAL_DAYS) {
    game.over = true;
    game.won = game.earned >= GOAL_COINS;
    game.message = game.won
      ? `Season complete — ${game.earned} coins earned. The garden thrived!`
      : `Season complete — ${game.earned} of ${GOAL_COINS} coins. Plant smarter next season!`;
    return game.message;
  }
  const season = seasonOf(game.day);
  const prevSeason = seasonOf(game.day - 1);
  if (season.id !== prevSeason.id) {
    report.unshift(`🍂 ${season.id} has come — ${seasonBonusCrop(season.id).map((id) => CROPS[id].name).join(' and ')} pay double now!`);
  }
  game.message = report.length > 0 ? report.join(' ') : `Day ${game.day} — ${season.id}. Water what thirsts.`;
  return game.message;
}

export function score(game) {
  return game.earned + game.harvestedCount * 5 + Math.min(game.day, TOTAL_DAYS) * 10;
}

export function growthStage(cell) {
  if (!cell.crop) return -1;
  if (cell.wilted) return 99;
  const crop = CROPS[cell.crop];
  if (cell.growth >= crop.growDays) return 3; // ripe
  if (cell.growth === 0) return 0; // sprout
  return cell.growth >= crop.growDays - 1 ? 2 : 1; // growing / nearly there
}
