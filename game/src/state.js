// Sunroot Garden — the garden's state and rules: planting, watering,
// compost, harvest, the shop, the day end and the season.
// One clear job: pure game logic, no drawing and no input. Every function
// returns a short message for the toast line, or null when nothing happened.
import { BEDS, COMPOST_COST, CROPS, CROP_ORDER, GOAL_COINS,
  GOLDEN_CAN_COST, GROW_MOISTURE, MOISTURE_DECAY, PLOTS_PER_BED,
  START_COINS, START_SEEDS, TOTAL_DAYS, WATER_PER_CAN, WILT_DAYS,
} from './config.js';
import { mulberry32 } from './random.js';
import { buySeed, comboBonus, fillOrder, refreshOrders, sellPrice, seasonOf, topUpOrders } from './economy.js';
import { applyWeather, nightPests, rollWeather } from './weather.js';

export { buySeed, fillOrder, seasonOf, sellPrice };

export function seasonBonusCrop(seasonId) {
  return CROP_ORDER.filter((id) => CROPS[id].season === seasonId);
}

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 30, dryDays: 0, pests: null, wilted: false, fertilized: false };
}

export function newGame(seed) {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push(plots);
  }
  const game = {
    seed,
    rand: mulberry32(seed),
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned from harvests and orders, ever (the win goal counts this)
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    orders: [],
    ordersFilled: 0,
    comboDay: 0, // ripe crops picked today, for the harvest combo
    compost: 1, // one bag to start: try it on a slow crop
    goldenCan: false,
    beds,
    selectedSeed: 'radish',
    tool: 'seed', // 'seed' | 'can' | 'shovel' | 'compost'
    scarecrow: true, // stands in the garden; pests strike half as often
    weather: 'sunny', // 'sunny' | 'cloudy' | 'rain' | 'storm'
    message: 'Pick a seed, click a bed to plant it.',
    over: false,
    won: false,
    best: 0,
  };
  topUpOrders(game);
  return game;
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
  cell.pests = null;
  cell.wilted = false;
  cell.fertilized = false;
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

// The golden can waters the clicked plot and its neighbours in the bed.
export function waterArea(game, bed, plot) {
  const targets = [plot];
  if (plot % 3 > 0) targets.push(plot - 1);
  if (plot % 3 < 2) targets.push(plot + 1);
  let watered = 0;
  for (const p of targets) {
    const cell = plotAt(game, bed, p);
    if (cell.moisture < 100) {
      cell.moisture = Math.min(100, cell.moisture + WATER_PER_CAN);
      cell.dryDays = 0;
      watered += 1;
    }
  }
  game.wateredCount += watered;
  return watered > 0 ? `Golden can watered ${watered} plot${watered > 1 ? 's' : ''}!` : 'Those plots are soaked already.';
}

// Compost: a plot grows twice as fast until its crop is harvested.
export function compost(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop) return 'Compost feeds a growing crop — plant one first.';
  if (cell.wilted) return 'That crop wilted — shovel it out first.';
  if (cell.fertilized) return 'This plot is already fed.';
  if (game.compost <= 0) {
    if (game.coins < COMPOST_COST) return `No compost left — a bag costs ${COMPOST_COST} coins.`;
    game.coins -= COMPOST_COST;
    game.compost += 1;
  }
  game.compost -= 1;
  cell.fertilized = true;
  return `Compost on the ${CROPS[cell.crop].name} — it grows twice as fast now!`;
}

export function buyCompost(game) {
  if (game.coins < COMPOST_COST) return `Need ${COMPOST_COST} coins for a bag of compost.`;
  game.coins -= COMPOST_COST;
  game.compost += 1;
  game.tool = 'compost';
  return 'Compost bought — click a growing crop to feed it.';
}

export function buyGoldenCan(game) {
  if (game.goldenCan) return 'The golden can is already yours.';
  if (game.coins < GOLDEN_CAN_COST) return `Need ${GOLDEN_CAN_COST} coins for the golden can.`;
  game.coins -= GOLDEN_CAN_COST;
  game.goldenCan = true;
  game.tool = 'can';
  return 'Golden can! It waters three plots at once.';
}

export function clearPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop && cell.moisture < 100) return 'Nothing to clear here.';
  const was = cell.crop ? CROPS[cell.crop].name : null;
  cell.crop = null;
  cell.growth = 0;
  cell.pests = null;
  cell.wilted = false;
  cell.fertilized = false;
  cell.dryDays = 0;
  return was ? `Cleared the ${was}.` : 'Soil turned over.';
}

export function clearPests(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.pests) return null;
  const what = cell.pests === 'slug' ? 'Slug shooed away — crop saved!' : 'Aphids brushed off — crop saved!';
  cell.pests = null;
  return what;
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
  const bonus = comboBonus(game);
  const total = price + bonus;
  game.coins += total;
  game.earned += total;
  game.harvest[id] += 1;
  game.harvestedCount += 1;
  game.comboDay += 1;
  cell.crop = null;
  cell.growth = 0;
  cell.pests = null;
  cell.dryDays = 0;
  cell.fertilized = false;
  const season = CROPS[id].season === seasonOf(game.day).id;
  return `Harvested ${CROPS[id].name} for ${total} coins${season ? ' — season bonus!' : '.'}${bonus > 0 ? ` (+${bonus} streak)` : ''}`;
}

// Click behaviour: ripe crops harvest on click whatever tool is held;
// infested crops get cleared on click; otherwise the held tool applies.
export function clickPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.pests && cell.crop) return clearPests(game, bed, plot);
  if (isRipe(game, bed, plot)) return harvest(game, bed, plot);
  if (game.tool === 'can') return game.goldenCan ? waterArea(game, bed, plot) : water(game, bed, plot);
  if (game.tool === 'shovel') return clearPlot(game, bed, plot);
  if (game.tool === 'compost') return compost(game, bed, plot);
  return plant(game, bed, plot);
}

// End the day: crops grow where the soil stayed wet, soil dries, the sky
// rolls, pests may arrive, orders refresh, and the season may turn.
export function endDay(game) {
  if (game.over) return 'The season is over.';
  const report = [];
  let grew = 0;
  let wilted = 0;
  let eaten = 0;
  for (const bed of game.beds) {
    for (const cell of bed) {
      if (!cell.crop) {
        cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
        continue;
      }
      if (cell.wilted) continue;
      if (cell.pests === 'slug') {
        // A slug left overnight eats the ripe crop whole.
        report.push(`A slug ate the ${CROPS[cell.crop].name}!`);
        eaten += 1;
        cell.crop = null;
        cell.growth = 0;
        cell.pests = null;
        cell.fertilized = false;
        cell.dryDays = 0;
        cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
        continue;
      }
      if (cell.moisture >= GROW_MOISTURE && cell.pests !== 'aphids') {
        cell.growth += cell.fertilized ? 2 : 1;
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
  // Tomorrow's weather, then what the sky does to the beds.
  game.weather = rollWeather(game.rand);
  report.push(...applyWeather(game));
  // Pests arrive on a random growing or ripe crop.
  report.push(...nightPests(game));
  if (grew > 0) report.push(`${grew} crop${grew > 1 ? 's' : ''} grew.`);
  if (wilted > 0) report.push(`${wilted} crop${wilted > 1 ? 's' : ''} wilted from thirst — shovel them out.`);
  if (eaten > 0) report.push(`${eaten} crop${eaten > 1 ? 's' : ''} lost to slugs.`);
  game.comboDay = 0;
  game.day += 1;
  if (game.day > TOTAL_DAYS) {
    game.over = true;
    game.won = game.earned >= GOAL_COINS;
    game.message = game.won
      ? `Season complete — ${game.earned} coins earned. The garden thrived!`
      : `Season complete — ${game.earned} of ${GOAL_COINS} coins. Plant smarter next season!`;
    return game.message;
  }
  // Fresh orders for the new day, then the season-change banner.
  refreshOrders(game);
  const season = seasonOf(game.day);
  const prevSeason = seasonOf(game.day - 1);
  if (season.id !== prevSeason.id) {
    report.unshift(`${season.id} has come — ${seasonBonusCrop(season.id).map((id) => CROPS[id].name).join(' and ')} pay double now!`);
  }
  game.message = report.length > 0 ? report.join(' ') : `Day ${game.day} — ${season.id}. Water what thirsts.`;
  return game.message;
}

export function score(game) {
  return game.earned + game.harvestedCount * 5 + game.ordersFilled * 15 + Math.min(game.day, TOTAL_DAYS) * 10;
}

// Visual growth stage: 0 sprout, 1 young, 2 nearly there, 3 ripe, 99 wilted.
export function growthStage(cell) {
  if (!cell.crop) return -1;
  if (cell.wilted) return 99;
  const crop = CROPS[cell.crop];
  if (cell.growth >= crop.growDays) return 3;
  if (cell.growth === 0) return 0;
  return cell.growth >= crop.growDays - 1 ? 2 : 1;
}

